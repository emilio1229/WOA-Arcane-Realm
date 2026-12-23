import Phaser from "phaser";
import "./idle.css";

type Side = "ally" | "enemy";
type Unit = {
  side: Side;
  sprite: Phaser.GameObjects.Sprite;
  healthBar: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  range: number;
  cooldown: number;
  nextAttack: number;
  boss: boolean;
  enraged: boolean;
};

type SaveData = {
  coins: number;
  wave: number;
  fortressLevel: number;
  troopLevel: number;
  lastSaved: number;
};

const SAVE_KEY = "woa.riseWizard.idle.v1";
const money = (value: number) => Math.floor(value).toLocaleString();
const safeNumber = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

class RiseOfTheWizardScene extends Phaser.Scene {
  private allies: Unit[] = [];
  private enemies: Unit[] = [];
  private coins = 100;
  private wave = 1;
  private fortressLevel = 1;
  private troopLevel = 1;
  private nextWaveAt = 0;
  private nextSaveAt = 0;
  private nextAllyAt = 0;
  private allySpawnCount = 0;
  private fortressArt!: Phaser.GameObjects.Container;
  private waveLabel!: Phaser.GameObjects.Text;
  private coinsLabel!: Phaser.GameObjects.Text;
  private fortressLabel!: Phaser.GameObjects.Text;
  private troopLabel!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private offlineSummary = "";

  constructor() {
    super("RiseOfTheWizard");
  }

  preload() {
    this.load.spritesheet("wizard", "/assets/idle/wizard.png", { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet("knight", "/assets/idle/knight.png", { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet("goblin", "/assets/idle/goblin.png", { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet("brute", "/assets/idle/brute.png", { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet("boss", "/assets/idle/boss.png", { frameWidth: 32, frameHeight: 40 });
    this.load.image("frontier", "/assets/idle/shattered_frontier.png");
    this.load.image("fortress-1", "/assets/idle/fortress_stage_1.png");
    this.load.image("fortress-2", "/assets/idle/fortress_stage_2.png");
    this.load.image("fortress-3", "/assets/idle/fortress_stage_3.png");
    this.load.image("fortress-4", "/assets/idle/fortress_stage_4.png");
    this.load.image("fortress-5", "/assets/idle/fortress_stage_5.png");
  }

  create() {
    this.loadSave();
    this.add.image(700, 350, "frontier").setDisplaySize(1400, 700).setDepth(-20);
    this.add.rectangle(700, 583, 1400, 4, 0xb48a69, 0.55).setDepth(-10);
    this.createAnimations();

    this.fortressArt = this.add.container(190, 583).setDepth(520);
    this.drawFortress();

    this.waveLabel = this.add.text(700, 38, "", {
      fontFamily: "Cinzel,serif", fontSize: "20px", color: "#f4dfb5",
      stroke: "#21152e", strokeThickness: 4,
    }).setOrigin(0.5).setDepth(1000);
    this.coinsLabel = this.add.text(24, 24, "", {
      fontFamily: "Manrope,sans-serif", fontSize: "14px", color: "#ffe0a0",
      stroke: "#21152e", strokeThickness: 3,
    }).setDepth(1000);
    this.fortressLabel = this.add.text(24, 78, "", {
      fontFamily: "Manrope,sans-serif", fontSize: "11px", color: "#f3e8ff",
      stroke: "#21152e", strokeThickness: 3,
    }).setDepth(1000);
    this.troopLabel = this.add.text(24, 97, "", {
      fontFamily: "Manrope,sans-serif", fontSize: "11px", color: "#f3e8ff",
      stroke: "#21152e", strokeThickness: 3,
    }).setDepth(1000);
    this.notice = this.add.text(700, 625, "", {
      fontFamily: "Cinzel,serif", fontSize: "15px", color: "#f5d8ff",
      stroke: "#24172f", strokeThickness: 5,
    }).setOrigin(0.5).setAlpha(0).setDepth(1200);

    this.spawnWave();
    if (this.offlineSummary) this.showNotice(this.offlineSummary);
    this.refreshHud();
    this.refreshUpgradeButtons();

    window.addEventListener("beforeunload", this.persist);
    window.addEventListener("pagehide", this.persist);
    this.events.once("shutdown", () => {
      window.removeEventListener("beforeunload", this.persist);
      window.removeEventListener("pagehide", this.persist);
    });
  }

  private createAnimations() {
    for (const key of ["wizard", "knight", "goblin", "brute", "boss"]) {
      this.anims.create({
        key: `${key}-walk`,
        frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<SaveData>;
      this.coins = Math.max(0, Math.min(1e12, safeNumber(data.coins, 100)));
      this.wave = Math.max(1, Math.min(1e7, Math.floor(safeNumber(data.wave, 1))));
      this.fortressLevel = Math.max(1, Math.min(1000, Math.floor(safeNumber(data.fortressLevel, 1))));
      this.troopLevel = Math.max(1, Math.min(1000, Math.floor(safeNumber(data.troopLevel, 1))));
      const lastSaved = safeNumber(data.lastSaved, Date.now());
      const elapsed = Math.max(0, Math.min(Date.now() - lastSaved, 8 * 60 * 60 * 1000));
      let offlineKills = Math.floor(elapsed / 45000);
      let wavesCleared = 0;
      let reward = 0;
      while (offlineKills > 0) {
        const bossWave = this.wave % 5 === 0;
        const enemiesInWave = bossWave ? 1 : Math.min(5 + Math.floor(this.wave * 0.9), 18);
        const waveReward = bossWave ? 220 + this.wave * 35 : this.rewardForWave();
        const killsThisWave = Math.min(offlineKills, enemiesInWave);
        reward += killsThisWave * waveReward;
        offlineKills -= killsThisWave;
        if (killsThisWave === enemiesInWave) {
          this.wave += 1;
          wavesCleared += 1;
        }
      }
      if (reward > 0) {
        this.coins = Math.min(1e12, this.coins + reward);
        this.offlineSummary = wavesCleared > 0
          ? `WHILE YOU WERE AWAY · ${wavesCleared} WAVES CLEARED · +${money(reward)} GOLD`
          : `WHILE YOU WERE AWAY · +${money(reward)} GOLD`;
      }
    } catch {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* Storage may be disabled. */ }
    }
  }

  private persist = () => {
    const data: SaveData = {
      coins: this.coins,
      wave: this.wave,
      fortressLevel: this.fortressLevel,
      troopLevel: this.troopLevel,
      lastSaved: Date.now(),
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // The game remains playable if browser storage is unavailable or full.
    }
  };

  private fortressStage(level = this.fortressLevel) {
    return level >= 12 ? 5 : level >= 8 ? 4 : level >= 5 ? 3 : level >= 3 ? 2 : 1;
  }

  private drawFortress() {
    this.fortressArt.removeAll(true);
    const stage = this.fortressStage();
    const fortress = this.add.image(0, 0, `fortress-${stage}`).setOrigin(0.5, 1).setScale(2.55);
    this.fortressArt.add(fortress);
    const label = this.add.text(0, 10, `FORTRESS · LV ${this.fortressLevel}`, {
      fontFamily: "Cinzel,serif", fontSize: "12px", color: "#f4dfb5",
      stroke: "#21152e", strokeThickness: 4,
    }).setOrigin(0.5, 0);
    this.fortressArt.add(label);
  }

  private makeUnit(side: Side, x: number, boss = false, spawnY?: number): Unit {
    const y = spawnY ?? 580 + Phaser.Math.Between(-8, 8);
    let key: string;
    if (side === "ally") {
      key = this.allySpawnCount++ % 3 === 2 ? "knight" : "wizard";
    } else if (boss) {
      key = "boss";
    } else {
      key = this.wave >= 3 && Phaser.Math.Between(0, 3) === 0 ? "brute" : "goblin";
    }

    const sprite = this.add.sprite(x, y, key).setOrigin(0.5, 1);
    sprite.setScale(boss ? 3.15 : side === "ally" ? 2.45 + Math.min(0.3, (this.troopLevel - 1) * 0.035) : 2.45);
    sprite.play(`${key}-walk`);
    sprite.setDepth(y + 20);
    if (side === "ally" && this.troopLevel > 1) {
      const rankBadge = this.add.text(x, y - 58, "R" + this.troopLevel, {
        fontFamily: "Cinzel,serif", fontSize: "9px", color: "#ffe0a0",
        stroke: "#21152e", strokeThickness: 3,
      }).setOrigin(0.5).setDepth(y + 45);
      sprite.setData("rankBadge", rankBadge);
      if (this.troopLevel >= 5) sprite.setTint(0xffe3a3);
      else if (this.troopLevel >= 3) sprite.setTint(0xe3c4ff);
    }

    const fortressVitality = Math.max(0, this.fortressLevel - 1) * 2;
    const fortressAttack = Math.max(0, this.fortressLevel - 1) * 0.5;
    const maxHp = boss ? 110 + this.wave * 12 : side === "ally" ? 12 + this.troopLevel * 4 + fortressVitality : key === "brute" ? 13 + this.wave * 2 : 7 + this.wave * 1.5;
    const barWidth = boss ? 62 : 34;
    const healthBar = this.add.graphics().setDepth(1000);
    const unit: Unit = {
      side,
      sprite,
      healthBar,
      x,
      y,
      hp: maxHp,
      maxHp,
      speed: boss ? 13 : side === "ally" ? 36 + this.troopLevel * 2 : key === "brute" ? 17 : 23 + Math.min(this.wave, 18),
      damage: boss ? 8 + this.wave * 0.65 : side === "ally" ? 2.5 + this.troopLevel * 1.5 + fortressAttack : key === "brute" ? 2 + this.wave * 0.3 : 1 + this.wave * 0.2,
      range: boss ? 68 : 36,
      cooldown: boss ? 1350 : key === "brute" ? 1100 : 900,
      nextAttack: 0,
      boss,
      enraged: false,
    };
    this.drawHealthBar(unit, barWidth);

    if (boss) {
      const name = this.add.text(x, y - 168, "REALM BREAKER", {
        fontFamily: "Cinzel,serif", fontSize: "11px", color: "#ffb4cb",
        stroke: "#21152e", strokeThickness: 4,
      }).setOrigin(0.5).setDepth(1100);
      name.setPosition(x, y - 168);
      sprite.setData("bossName", name);
    }
    return unit;
  }

  private drawHealthBar(unit: Unit, width = unit.boss ? 62 : 34) {
    const top = unit.boss ? 145 : 104;
    unit.healthBar.setPosition(unit.x - width / 2, unit.y - top);
    unit.healthBar.clear();
    unit.healthBar.fillStyle(0x21172c, 0.9);
    unit.healthBar.fillRect(-1, -1, width + 2, 5);
    unit.healthBar.fillStyle(0x9e3d5b, 1);
    unit.healthBar.fillRect(0, 0, width, 3);
    unit.healthBar.fillStyle(unit.boss && unit.enraged ? 0xff718e : 0x8ed5a8, 1);
    unit.healthBar.fillRect(0, 0, width * Math.max(0, unit.hp / unit.maxHp), 3);
  }

  private spawnWave() {
    const bossWave = this.wave % 5 === 0;
    const count = bossWave ? 1 : Math.min(5 + Math.floor(this.wave * 0.9), 18);
    for (let i = 0; i < count; i++) {
      const x = bossWave ? 1120 : 1010 + (i % 6) * 48;
      const y = bossWave ? 580 : 530 + Math.floor(i / 6) * 25 + Phaser.Math.Between(-5, 5);
      this.enemies.push(this.makeUnit("enemy", x, bossWave, y));
    }
    this.showNotice(bossWave ? `BOSS WAVE ${this.wave} · A REALM BREAKER APPROACHES` : `WAVE ${this.wave}`);
    this.refreshHud();
  }

  private armyRankName(level = this.troopLevel) {
    if (level >= 25) return "REALM SOVEREIGN";
    if (level >= 20) return "GRAND ARCHMAGE";
    if (level >= 15) return "HIGH WIZARD";
    if (level >= 10) return "ARCHMAGE";
    if (level >= 5) return "ARCANIST";
    if (level >= 3) return "ADEPT";
    return "INITIATE";
  }

  private allyCapacity() {
    return Math.min(16, 4 + this.troopLevel * 2);
  }

  private spawnAlly() {
    if (this.allies.length >= this.allyCapacity()) return;
    this.allies.push(this.makeUnit("ally", 390 + Phaser.Math.Between(-15, 25)));
    this.refreshBattleHud();
  }

  private nearestTarget(unit: Unit, targets: Unit[]) {
    let nearest: Unit | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const target of targets) {
      if (target.hp <= 0) continue;
      const distance = Phaser.Math.Distance.Between(unit.x, unit.y, target.x, target.y);
      if (distance < nearestDistance) {
        nearest = target;
        nearestDistance = distance;
      }
    }
    return nearest ? { unit: nearest, distance: nearestDistance } : undefined;
  }

  private updateUnit(unit: Unit, delta: number, targets: Unit[]) {
    if (unit.hp <= 0) return;
    const nearest = this.nearestTarget(unit, targets);
    if (!nearest) return;
    const target = nearest.unit;
    const distance = nearest.distance;
    if (distance > unit.range) {
      const step = Math.min(distance - unit.range, unit.speed * delta / 1000);
      unit.x += ((target.x - unit.x) / distance) * step;
      unit.y += ((target.y - unit.y) / distance) * step;
      unit.sprite.setPosition(unit.x, unit.y).setDepth(unit.y + 20);
      const rankBadge = unit.sprite.getData("rankBadge") as Phaser.GameObjects.Text | undefined;
      rankBadge?.setPosition(unit.x, unit.y - 58).setDepth(unit.y + 45);
      if (unit.boss) {
        const bossName = unit.sprite.getData("bossName") as Phaser.GameObjects.Text | undefined;
        bossName?.setPosition(unit.x, unit.y - 168);
      }
      unit.healthBar.setPosition(unit.x - (unit.boss ? 31 : 17), unit.y - (unit.boss ? 145 : 104));
    } else if (this.time.now >= unit.nextAttack) {
      unit.nextAttack = this.time.now + unit.cooldown;
      target.hp -= unit.damage;
      this.attackEffect(unit, target);
      if (target.boss && !target.enraged && target.hp <= target.maxHp * 0.5) {
        target.enraged = true;
        target.cooldown = 850;
        target.damage *= 1.4;
        target.sprite.setTint(0xff829b);
        const bossName = target.sprite.getData("bossName") as Phaser.GameObjects.Text | undefined;
        bossName?.setText("REALM BREAKER · ENRAGED").setColor("#ff718e");
        this.tweens.add({ targets: target.sprite, scale: 3.45, yoyo: true, duration: 260, repeat: 1 });
        this.showNotice("THE REALM BREAKER IS ENRAGED");
        this.refreshBattleHud();
      }
      this.drawHealthBar(target);
      if (target.boss) this.refreshBossHealth(target);
      if (target.hp <= 0) this.defeat(target);
    }
  }

  private attackEffect(attacker: Unit, target: Unit) {
    const sprite = attacker.sprite;
    if (sprite.active && !attacker.boss) {
      const homeX = sprite.x;
      const homeY = sprite.y;
      const direction = Math.sign(target.x - homeX) || (attacker.side === "ally" ? 1 : -1);
      this.tweens.killTweensOf(sprite);
      this.tweens.add({ targets: sprite, x: homeX + direction * 13, y: homeY - 3, duration: 85, yoyo: true, ease: "Quad.Out" });
    } else if (sprite.active) {
      this.tweens.add({ targets: sprite, angle: attacker.side === "ally" ? -4 : 4, duration: 75, yoyo: true, repeat: 1 });
    }
    this.hitEffect(target.x, target.y - 28, attacker.side === "ally" ? 0xd9a5f3 : 0xff9877);
  }

  private hitEffect(x: number, y: number, color: number) {
    const burst = this.add.container(x, y).setDepth(2000);
    const core = this.add.circle(0, 0, 4, color, 0.95);
    const sparks = [-1, 0, 1].map((direction, index) => this.add.circle(direction * 5, index === 1 ? -5 : 4, 2, 0xffedc4, 0.95));
    burst.add([core, ...sparks]);
    this.tweens.add({ targets: burst, scale: 2.3, alpha: 0, angle: Phaser.Math.Between(-35, 35), duration: 240, ease: "Cubic.Out", onComplete: () => burst.destroy() });
  }

  private defeatEffect(unit: Unit) {
    const burst = this.add.container(unit.x, unit.y - 20).setDepth(2100);
    const puff = this.add.circle(0, 0, unit.boss ? 13 : 7, unit.side === "enemy" ? 0xb98bd4 : 0xe7c28b, 0.65);
    const count = unit.boss ? 8 : 5;
    const motes = Array.from({ length: count }, (_, index) => {
      const angle = index / count * Math.PI * 2;
      const mote = this.add.circle(Math.cos(angle) * 5, Math.sin(angle) * 5, unit.boss ? 4 : 2.5, 0xf3d9ff, 0.9);
      return { mote, x: Math.cos(angle) * (unit.boss ? 34 : 20), y: Math.sin(angle) * (unit.boss ? 28 : 18) - 8 };
    });
    burst.add([puff, ...motes.map(item => item.mote)]);
    const duration = unit.boss ? 520 : 320;
    for (const item of motes) {
      this.tweens.add({ targets: item.mote, x: item.x, y: item.y, duration, ease: "Cubic.Out" });
    }
    this.tweens.add({ targets: burst, alpha: 0, scale: 1.8, duration, ease: "Cubic.Out", onComplete: () => burst.destroy() });
  }


  private defeat(unit: Unit) {
    if (unit.hp <= 0 && !unit.sprite.active) return;
    unit.hp = 0;
    const bossName = unit.sprite.getData("bossName") as Phaser.GameObjects.Text | undefined;
    const rankBadge = unit.sprite.getData("rankBadge") as Phaser.GameObjects.Text | undefined;
    this.defeatEffect(unit);
    bossName?.destroy();
    rankBadge?.destroy();
    unit.sprite.destroy();
    unit.healthBar.destroy();

    if (unit.side === "enemy") {
      const reward = unit.boss ? 220 + this.wave * 35 : this.rewardForWave();
      this.coins = Math.min(1e12, this.coins + reward);
      this.enemies = this.enemies.filter(item => item !== unit);
      this.refreshHud();
      this.refreshUpgradeButtons();
      if (unit.boss) this.showNotice(`REALM BREAKER DEFEATED · +${money(reward)} GOLD`);
      if (this.enemies.length === 0) {
        this.nextWaveAt = this.time.now + 1800;
        if (!unit.boss) this.showNotice("VICTORY · NEXT WAVE INCOMING");
      }
    } else {
      this.allies = this.allies.filter(item => item !== unit);
      this.refreshBattleHud();
    }
  }

  private rewardForWave() {
    return 8 + this.wave * 2;
  }

  update(_time: number, delta: number) {
    for (const ally of [...this.allies]) this.updateUnit(ally, delta, this.enemies);
    for (const enemy of [...this.enemies]) this.updateUnit(enemy, delta, this.allies);

    if (this.time.now >= this.nextAllyAt) {
      this.spawnAlly();
      this.nextAllyAt = this.time.now + Math.max(1100, 2600 - this.troopLevel * 75);
    }
    if (this.enemies.length === 0 && this.nextWaveAt > 0 && this.time.now >= this.nextWaveAt) {
      this.wave += 1;
      this.nextWaveAt = 0;
      this.spawnWave();
    }
    if (this.time.now >= this.nextSaveAt) {
      this.persist();
      this.nextSaveAt = this.time.now + 5000;
    }
  }

  private showNotice(message: string) {
    this.notice.setText(message).setAlpha(1).setScale(0.92);
    this.tweens.killTweensOf(this.notice);
    this.tweens.add({
      targets: this.notice,
      alpha: 0,
      scale: 1.05,
      delay: 1600,
      duration: 650,
    });
  }

  private refreshHud() {
    this.coinsLabel.setText(`✦ ${money(this.coins)} GOLD`);
    this.waveLabel.setText(`WAVE ${this.wave}${this.wave % 5 === 0 ? " · BOSS" : ""}`);
    this.refreshBattleHud();
    this.fortressLabel.setText(`FORTRESS LEVEL ${this.fortressLevel}`);
    this.troopLabel.setText(`ARMY RANK ${this.troopLevel}`);
    const fortressAura = document.querySelector<HTMLElement>("#fortress-aura");
    if (fortressAura) fortressAura.textContent = `CITADEL AURA · +${(this.fortressLevel - 1) * 2} ALLY VITALITY · +${((this.fortressLevel - 1) * 0.5).toFixed(1)} ATTACK`;
    const armyAura = document.querySelector<HTMLElement>("#army-aura");
    if (armyAura) armyAura.textContent = `ORDER BONUS · +${(this.troopLevel - 1) * 4} ALLY VITALITY · +${((this.troopLevel - 1) * 1.5).toFixed(1)} ATTACK · ${this.allyCapacity()} ALLY CAPACITY`;
    const armyRank = document.querySelector<HTMLElement>("#army-rank-name");
    if (armyRank) armyRank.textContent = this.armyRankName();

    const values: Array<[string, string]> = [
      ["#gold-value", money(this.coins)],
      ["#wave-value", String(this.wave)],
      ["#fortress-level", String(this.fortressLevel)],
      ["#troop-level", String(this.troopLevel)],
    ];
    for (const [selector, value] of values) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) element.textContent = value;
    }
  }

  private refreshBattleHud() {
    const state = document.querySelector<HTMLElement>("#battle-state");
    const counts = document.querySelector<HTMLElement>("#battle-counts");
    if (state) {
      const boss = this.enemies.find(enemy => enemy.boss);
      state.textContent = this.enemies.length === 0
        ? "WAVE CLEARED · NEXT WAVE SOON"
        : boss?.enraged ? "REALM BREAKER ENRAGED"
          : boss ? "REALM BREAKER BATTLE" : "ALLIES ADVANCING";
    }
    if (counts) counts.textContent = `ALLIES ${this.allies.length}/${this.allyCapacity()} · ENEMIES ${this.enemies.length}`;
    this.refreshBossHealth(this.enemies.find(enemy => enemy.boss));
    const progress = this.wave % 5 === 0 ? 5 : this.wave % 5;
    const label = document.querySelector<HTMLElement>("#realm-progress-label");
    const fill = document.querySelector<HTMLElement>("#realm-progress-fill");
    const value = document.querySelector<HTMLElement>("#realm-progress-value");
    if (label) label.textContent = this.wave % 5 === 0 ? "REALM BREAKER · CURRENT WAVE" : `NEXT REALM BREAKER · WAVE ${this.wave + (5 - this.wave % 5)}`;
    if (fill) fill.style.width = `${progress / 5 * 100}%`;
    if (value) value.textContent = this.wave % 5 === 0 ? "BOSS" : `${progress} / 5`;
  }

  private refreshBossHealth(boss?: Unit) {
    const panel = document.querySelector<HTMLElement>("#boss-health-panel");
    const fill = document.querySelector<HTMLElement>("#boss-health-fill");
    const value = document.querySelector<HTMLElement>("#boss-health-value");
    if (panel) panel.hidden = !boss;
    if (!boss) return;
    const percent = Math.max(0, Math.min(100, boss.hp / boss.maxHp * 100));
    if (fill) fill.style.width = `${percent}%`;
    if (value) value.textContent = `${Math.ceil(percent)}%`;
  }

  private refreshUpgradeButtons() {
    const fortCost = Math.floor(60 * Math.pow(1.72, this.fortressLevel - 1));
    const troopCost = Math.floor(45 * Math.pow(1.58, this.troopLevel - 1));
    const fortButton = document.querySelector<HTMLButtonElement>("#upgrade-fortress");
    const troopButton = document.querySelector<HTMLButtonElement>("#upgrade-army");
    const fortPrice = document.querySelector<HTMLElement>(".fortress-card [data-cost]");
    const troopPrice = document.querySelector<HTMLElement>(".army-card [data-cost]");
    if (fortButton) fortButton.disabled = this.coins < fortCost;
    if (troopButton) troopButton.disabled = this.coins < troopCost;
    if (fortPrice) fortPrice.textContent = money(fortCost);
    if (troopPrice) troopPrice.textContent = money(troopCost);
    const fortPreview = document.querySelector<HTMLElement>("#fortress-preview");
    const troopPreview = document.querySelector<HTMLElement>("#army-preview");
    const nextFortressStage = this.fortressStage(this.fortressLevel + 1);
    if (fortPreview) {
      const unlock = nextFortressStage > this.fortressStage() ? ` · FORM ${nextFortressStage} UNLOCKS` : "";
      fortPreview.textContent = `NEXT LEVEL · +2 ALLY VITALITY · +0.5 ATTACK${unlock}`;
    }
    if (troopPreview) {
      troopPreview.textContent = `NEXT RANK · +4 VITALITY · +1.5 ATTACK · +${Math.min(16, this.allyCapacity() + 2) - this.allyCapacity()} CAPACITY`;
    }
  }

  saveNow() {
    this.persist();
    this.showNotice("PROGRESS SAVED");
  }

  upgradeFortress() {
    const cost = Math.floor(60 * Math.pow(1.72, this.fortressLevel - 1));
    if (this.coins < cost) return;
    const previousStage = this.fortressStage();
    this.coins -= cost;
    this.fortressLevel += 1;
    for (const ally of this.allies) {
      ally.maxHp += 2;
      ally.hp += 2;
      ally.damage += 0.5;
      this.drawHealthBar(ally);
    }
    const newStage = this.fortressStage();
    this.drawFortress();
    this.tweens.killTweensOf(this.fortressArt);
    this.fortressArt.setScale(0.88).setAlpha(0.65);
    this.tweens.add({ targets: this.fortressArt, scale: 1, alpha: 1, duration: 520, ease: "Back.Out" });
    if (newStage > previousStage) {
      const glow = this.add.rectangle(190, 430, 250, 300, 0xc18be8, 0.16).setDepth(510);
      this.tweens.add({ targets: glow, alpha: 0, scale: 1.35, duration: 650, onComplete: () => glow.destroy() });
      this.showNotice("FORTRESS ASCENDED · FORM " + newStage + " UNLOCKED");
    } else {
      this.showNotice("THE FORTRESS GROWS STRONGER");
    }
    this.refreshHud();
    this.refreshUpgradeButtons();
    this.persist();
  }

  upgradeArmy() {
    const cost = Math.floor(45 * Math.pow(1.58, this.troopLevel - 1));
    if (this.coins < cost) return;
    const previousRank = this.armyRankName();
    this.coins -= cost;
    this.troopLevel += 1;
    const newRank = this.armyRankName();
    const rankAscended = newRank !== previousRank;
    for (const ally of this.allies) {
      ally.maxHp += 4;
      ally.hp += 4;
      ally.damage += 1.5;
      const badge = ally.sprite.getData("rankBadge") as Phaser.GameObjects.Text | undefined;
      if (badge) badge.setText("R" + this.troopLevel);
      else {
        const rankBadge = this.add.text(ally.x, ally.y - 58, "R" + this.troopLevel, {
          fontFamily: "Cinzel,serif", fontSize: "9px", color: "#ffe0a0",
          stroke: "#21152e", strokeThickness: 3,
        }).setOrigin(0.5).setDepth(ally.y + 45);
        ally.sprite.setData("rankBadge", rankBadge);
      }
      if (this.troopLevel >= 10) ally.sprite.setTint(0xffd27a);
      else if (this.troopLevel >= 5) ally.sprite.setTint(0xffe3a3);
      else if (this.troopLevel >= 3) ally.sprite.setTint(0xe3c4ff);
      this.drawHealthBar(ally);
      if (rankAscended) {
        this.tweens.killTweensOf(ally.sprite);
        this.tweens.add({ targets: ally.sprite, scale: ally.sprite.scaleX * 1.16, alpha: 0.55, yoyo: true, duration: 180, repeat: 1 });
      }
    }
    this.showNotice(rankAscended ? `ORDER ASCENDED · ${newRank}` : "YOUR ALLIES GROW STRONGER");
    this.refreshHud();
    this.refreshUpgradeButtons();
    this.persist();
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#21172f",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1400,
    height: 700,
  },
  render: { antialias: false, pixelArt: true, roundPixels: true },
  scene: [RiseOfTheWizardScene],
});

document.querySelector("#upgrade-fortress")?.addEventListener("click", () => {
  (game.scene.getScene("RiseOfTheWizard") as RiseOfTheWizardScene).upgradeFortress();
});
document.querySelector("#upgrade-army")?.addEventListener("click", () => {
  (game.scene.getScene("RiseOfTheWizard") as RiseOfTheWizardScene).upgradeArmy();
});
document.querySelector("#save-game")?.addEventListener("click", () => {
  (game.scene.getScene("RiseOfTheWizard") as RiseOfTheWizardScene).saveNow();
});
