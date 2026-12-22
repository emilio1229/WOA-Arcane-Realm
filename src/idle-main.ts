import Phaser from "phaser";
import "./idle.css";

type Side = "ally" | "enemy";
type Unit = {
  side: Side;
  art: Phaser.GameObjects.Container;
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
};

type SaveData = {
  coins: number;
  essence: number;
  wave: number;
  fortressLevel: number;
  troopLevel: number;
  lastSaved: number;
};

const SAVE_KEY = "woa.riseWizard.idle.v1";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const money = (value: number) => Math.floor(value).toLocaleString();

class RiseOfTheWizardScene extends Phaser.Scene {
  private allies: Unit[] = [];
  private enemies: Unit[] = [];
  private coins = 100;
  private essence = 0;
  private wave = 1;
  private fortressLevel = 1;
  private troopLevel = 1;
  private nextWaveAt = 0;
  private nextSaveAt = 0;
  private nextAllyAt = 0;
  private fortressArt!: Phaser.GameObjects.Container;
  private waveLabel!: Phaser.GameObjects.Text;
  private coinsLabel!: Phaser.GameObjects.Text;
  private essenceLabel!: Phaser.GameObjects.Text;
  private fortressLabel!: Phaser.GameObjects.Text;
  private troopLabel!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private save!: SaveData;

  constructor() { super("RiseOfTheWizard"); }

  create() {
    this.loadSave();
    this.drawRealm();
    this.fortressArt = this.add.container(190, 470).setDepth(20);
    this.drawFortress();
    this.waveLabel = this.add.text(700, 42, "", { fontFamily: "Cinzel,serif", fontSize: "20px", color: "#f4dfb5", stroke: "#21152e", strokeThickness: 4 }).setOrigin(0.5).setDepth(100);
    this.coinsLabel = this.add.text(24, 26, "", { fontFamily: "Manrope,sans-serif", fontSize: "14px", color: "#ffe0a0", stroke: "#21152e", strokeThickness: 3 }).setDepth(100);
    this.essenceLabel = this.add.text(24, 50, "", { fontFamily: "Manrope,sans-serif", fontSize: "12px", color: "#dcb5ff", stroke: "#21152e", strokeThickness: 3 }).setDepth(100);
    this.fortressLabel = this.add.text(24, 82, "", { fontFamily: "Manrope,sans-serif", fontSize: "11px", color: "#f3e8ff", stroke: "#21152e", strokeThickness: 3 }).setDepth(100);
    this.troopLabel = this.add.text(24, 101, "", { fontFamily: "Manrope,sans-serif", fontSize: "11px", color: "#f3e8ff", stroke: "#21152e", strokeThickness: 3 }).setDepth(100);
    this.notice = this.add.text(700, 620, "", { fontFamily: "Cinzel,serif", fontSize: "15px", color: "#f5d8ff", stroke: "#24172f", strokeThickness: 5 }).setOrigin(0.5).setAlpha(0).setDepth(120);
    this.spawnWave();
    this.refreshHud();
    this.refreshUpgradeButtons();
    window.addEventListener("beforeunload", this.persist);
    window.addEventListener("pagehide", this.persist);
    this.events.once("shutdown", () => {
      window.removeEventListener("beforeunload", this.persist);
      window.removeEventListener("pagehide", this.persist);
    });
  }

  private loadSave() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw) as Partial<SaveData>;
        this.coins = clamp(Number(data.coins) || 100, 0, 1e12);
        this.essence = clamp(Number(data.essence) || 0, 0, 1e12);
        this.wave = clamp(Math.floor(Number(data.wave) || 1), 1, 1e7);
        this.fortressLevel = clamp(Math.floor(Number(data.fortressLevel) || 1), 1, 1000);
        this.troopLevel = clamp(Math.floor(Number(data.troopLevel) || 1), 1, 1000);
        const elapsed = clamp(Date.now() - (Number(data.lastSaved) || Date.now()), 0, 8 * 60 * 60 * 1000);
        const offlineKills = Math.floor(elapsed / 45000);
        if (offlineKills > 0) {
          this.coins += offlineKills * this.rewardForWave();
          this.essence += Math.floor(offlineKills / 5);
          window.setTimeout(() => this.showNotice(`While you were away: +${money(offlineKills * this.rewardForWave())} gold`), 500);
        }
      } catch {
        localStorage.removeItem(SAVE_KEY);
      }
    }
    this.save = { coins: this.coins, essence: this.essence, wave: this.wave, fortressLevel: this.fortressLevel, troopLevel: this.troopLevel, lastSaved: Date.now() };
  }

  private persist = () => {
    const data: SaveData = { coins: this.coins, essence: this.essence, wave: this.wave, fortressLevel: this.fortressLevel, troopLevel: this.troopLevel, lastSaved: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  };

  private drawRealm() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x21172f, 0x21172f, 0x4a3155, 0x4a3155, 1);
    g.fillRect(0, 0, 1400, 700);
    g.fillStyle(0x302343, 0.9);
    for (let i = 0; i < 8; i++) {
      const x = i * 210 - 50;
      g.fillTriangle(x, 420, x + 150, 170 + (i % 3) * 45, x + 330, 420);
    }
    g.fillStyle(0x4b3858, 0.65);
    for (let i = 0; i < 7; i++) {
      const x = i * 240 - 80;
      g.fillTriangle(x, 480, x + 150, 285 + (i % 2) * 35, x + 340, 480);
    }
    g.fillStyle(0x171522, 1);
    g.fillRect(0, 470, 1400, 230);
    g.fillStyle(0x80634f, 1);
    g.fillRect(0, 525, 1400, 175);
    g.fillStyle(0x9b7b60, 0.45);
    for (let i = 0; i < 20; i++) g.fillRect(i * 74, 530 + (i % 3) * 42, 38, 3);
    g.fillStyle(0xc29a70, 0.35);
    g.fillRect(0, 520, 1400, 4);
    g.fillStyle(0x251c30, 0.6);
    g.fillEllipse(700, 535, 1380, 75);
    for (let i = 0; i < 24; i++) {
      const x = (i * 137 + 47) % 1380;
      const y = 90 + ((i * 71) % 340);
      g.fillStyle(i % 3 === 0 ? 0xf2c77d : 0xc99cf1, 0.45);
      g.fillCircle(x, y, i % 4 === 0 ? 2 : 1.2);
    }
    const moon = this.add.circle(1170, 130, 62, 0xe3c8f5, 0.08);
    this.tweens.add({ targets: moon, alpha: 0.16, scale: 1.08, duration: 2800, yoyo: true, repeat: -1 });
    const title = this.add.text(700, 105, "THE FRONTIER OF THE ARCANE", { fontFamily: "Cinzel,serif", fontSize: "12px", color: "#e7c9ef", letterSpacing: 5 }).setOrigin(0.5).setAlpha(0.72);
    title.setDepth(2);
  }

  private drawFortress() {
    this.fortressArt.removeAll(true);
    const level = this.fortressLevel;
    const g = this.add.graphics();
    const width = 190 + Math.min(level - 1, 8) * 17;
    const wallHeight = 90 + Math.min(level - 1, 8) * 9;
    const left = -width / 2;
    g.fillStyle(0x211b2c, 0.42);
    g.fillEllipse(0, 10, width + 100, 48);
    g.fillStyle(0x5a5265, 1);
    g.fillRect(left, -wallHeight, width, wallHeight);
    g.fillStyle(0x9a8ca1, 1);
    g.fillRect(left + 7, -wallHeight + 8, width - 14, wallHeight - 12);
    g.fillStyle(0x55445f, 1);
    g.fillRect(left + 10, -wallHeight + 14, width - 20, wallHeight - 18);
    g.fillStyle(0x33283f, 1);
    g.fillRect(-25, -65, 50, 65);
    g.fillStyle(0xc59a62, 1);
    g.fillRect(-18, -55, 36, 55);
    g.fillStyle(0x382641, 1);
    g.fillTriangle(-25, -65, 0, -105 - Math.min(level, 10) * 4, 25, -65);
    g.fillStyle(0x8d5ea8, 1);
    g.fillTriangle(-19, -68, 0, -99 - Math.min(level, 10) * 4, 19, -68);
    const towers = 2 + Math.min(5, Math.floor(level / 2));
    for (let i = 0; i < towers; i++) {
      const x = left + 18 + i * ((width - 36) / Math.max(1, towers - 1));
      const towerH = 54 + (i % 2) * 16 + Math.min(level - 1, 10) * 5;
      g.fillStyle(0x756b80, 1);
      g.fillRect(x - 13, -towerH, 26, towerH);
      g.fillStyle(0xb7a4bd, 1);
      g.fillRect(x - 9, -towerH + 6, 18, towerH - 8);
      g.fillStyle(0x3d2b50, 1);
      g.fillTriangle(x - 17, -towerH, x, -towerH - 28 - Math.min(level, 8) * 3, x + 17, -towerH);
      g.fillStyle(0xd5a9ed, 0.9);
      g.fillTriangle(x - 12, -towerH - 3, x, -towerH - 23 - Math.min(level, 8) * 3, x + 12, -towerH - 3);
      g.fillStyle(0xf3d69c, 0.85);
      g.fillRect(x - 2, -towerH + 17, 4, 10);
    }
    if (level >= 3) {
      g.fillStyle(0x493458, 1);
      g.fillRect(left - 28, -wallHeight + 22, 28, wallHeight - 22);
      g.fillRect(left + width, -wallHeight + 22, 28, wallHeight - 22);
      g.fillStyle(0xb18acb, 0.9);
      g.fillRect(left - 22, -wallHeight + 32, 5, wallHeight - 44);
      g.fillRect(left + width + 17, -wallHeight + 32, 5, wallHeight - 44);
    }
    if (level >= 5) {
      g.lineStyle(4, 0xd7b2ef, 0.75);
      g.strokeCircle(0, -wallHeight - 95, 28 + Math.min(level - 5, 5) * 4);
      g.fillStyle(0xe9c5ff, 0.9);
      g.fillCircle(0, -wallHeight - 95, 8 + Math.min(level - 5, 5));
      g.lineStyle(2, 0xf0cf91, 0.9);
      g.lineBetween(left - 30, -wallHeight + 3, left + width + 30, -wallHeight + 3);
    }
    this.fortressArt.add(g);
    this.fortressArt.add(this.add.text(0, 25, `FORTRESS · LV ${level}`, { fontFamily: "Cinzel,serif", fontSize: "12px", color: "#f4dfb5", stroke: "#21152e", strokeThickness: 4 }).setOrigin(0.5));
    this.fortressArt.setDepth(500);
  }

  private makeUnit(side: Side, x: number, boss = false): Unit {
    const y = 492 + Phaser.Math.Between(-12, 10);
    const art = this.add.container(x, y);
    const g = this.add.graphics();
    if (side === "ally") {
      const robe = Phaser.Utils.Array.GetRandom([0x7650a4, 0x9a5c91, 0x4d6d8c, 0x64866b, 0x9b774c]);
      g.fillStyle(0x1f1929, 0.35); g.fillEllipse(0, 18, 42, 10);
      g.fillStyle(0x4a335f, 1); g.fillTriangle(-13, -2, 0, 24, 13, -2);
      g.fillStyle(robe, 1); g.fillTriangle(-11, -4, 0, 17, 11, -4);
      g.fillStyle(0xe9cba9, 1); g.fillCircle(0, -15, 8);
      g.fillStyle(0x332541, 1); g.fillTriangle(-11, -18, 0, -37, 11, -18);
      g.fillStyle(0xd4b071, 1); g.fillRect(-1, -4, 2, 22);
      g.fillStyle(0xe3b9f6, 0.9); g.fillCircle(8, -6, 3);
    } else {
      const color = boss ? 0x8d315f : Phaser.Utils.Array.GetRandom([0x9e4c54, 0x557b83, 0x78618e, 0x87683f]);
      g.fillStyle(0x1c1723, 0.4); g.fillEllipse(0, 18, boss ? 90 : 44, 12);
      g.fillStyle(color, 1);
      if (boss) {
        g.fillTriangle(-35, -16, 0, 45, 35, -16);
        g.fillCircle(0, -22, 26);
        g.fillStyle(0xd8a1a7, 1); g.fillTriangle(-25, -38, -40, -69, -12, -48); g.fillTriangle(25, -38, 40, -69, 12, -48);
        g.fillStyle(0xf3c0a0, 1); g.fillCircle(-9, -25, 4); g.fillCircle(9, -25, 4);
      } else {
        g.fillTriangle(-14, -5, 0, 22, 14, -5);
        g.fillCircle(0, -13, 11);
        g.fillStyle(0xe3bd9c, 1); g.fillCircle(-4, -15, 2); g.fillCircle(4, -15, 2);
      }
    }
    art.add(g);
    const maxHp = boss ? 90 + this.wave * 9 : side === "ally" ? 8 + this.troopLevel * 3 : 6 + this.wave * 1.4;
    const unit: Unit = {
      side, art, x, y, hp: maxHp, maxHp,
      speed: boss ? 14 : side === "ally" ? 34 + this.troopLevel * 2 : 20 + Math.min(this.wave, 20),
      damage: boss ? 7 + this.wave * 0.6 : side === "ally" ? 2 + this.troopLevel * 1.4 : 1 + this.wave * 0.22,
      range: boss ? 66 : 34, cooldown: boss ? 1250 : 900, nextAttack: 0, boss,
    };
    if (boss) {
      const name = this.add.text(0, -88, "REALM BREAKER", { fontFamily: "Cinzel,serif", fontSize: "11px", color: "#ffb4cb", stroke: "#21152e", strokeThickness: 4 }).setOrigin(0.5);
      art.add(name);
    }
    this.add.existing(art);
    art.setDepth(y + 20);
    return unit;
  }

  private spawnWave() {
    const bossWave = this.wave % 5 === 0;
    const count = bossWave ? 1 : Math.min(4 + Math.floor(this.wave * 0.7), 12);
    for (let i = 0; i < count; i++) this.enemies.push(this.makeUnit("enemy", 1130 + i * 38, bossWave));
    this.showNotice(bossWave ? `BOSS WAVE ${this.wave} · A REALM BREAKER APPROACHES` : `WAVE ${this.wave}`);
    this.refreshHud();
  }

  private spawnAlly() {
    if (this.allies.length >= Math.min(16, 4 + this.troopLevel * 2)) return;
    this.allies.push(this.makeUnit("ally", 330 + Phaser.Math.Between(-25, 40)));
  }

  private updateUnit(unit: Unit, delta: number, targets: Unit[]) {
    const target = targets.filter(t => t.hp > 0).sort((a, b) => Phaser.Math.Distance.Between(unit.x, unit.y, a.x, a.y) - Phaser.Math.Distance.Between(unit.x, unit.y, b.x, b.y))[0];
    if (!target) return;
    const distance = Phaser.Math.Distance.Between(unit.x, unit.y, target.x, target.y);
    if (distance > unit.range) {
      const step = Math.min(distance - unit.range, unit.speed * delta / 1000);
      unit.x += (target.x - unit.x) / distance * step;
      unit.y += (target.y - unit.y) / distance * step;
      unit.art.setPosition(unit.x, unit.y);
      unit.art.setDepth(unit.y + 20);
    } else if (this.time.now >= unit.nextAttack) {
      unit.nextAttack = this.time.now + unit.cooldown;
      target.hp -= unit.damage;
      this.hitEffect(target.x, target.y, unit.side === "ally" ? 0xd9a5f3 : 0xff9877);
      if (target.hp <= 0) this.defeat(target);
    }
  }

  private hitEffect(x: number, y: number, color: number) {
    const flash = this.add.circle(x, y - 10, 10, color, 0.85).setDepth(2000);
    this.tweens.add({ targets: flash, scale: 2.6, alpha: 0, duration: 220, onComplete: () => flash.destroy() });
  }

  private defeat(unit: Unit) {
    unit.hp = 0;
    unit.art.destroy();
    if (unit.side === "enemy") {
      this.coins += unit.boss ? 180 + this.wave * 30 : this.rewardForWave();
      this.essence += unit.boss ? 12 : Phaser.Math.Between(0, 1);
      this.enemies = this.enemies.filter(item => item !== unit);
      this.refreshHud();
      this.refreshUpgradeButtons();
      if (this.enemies.length === 0) {
        this.nextWaveAt = this.time.now + 1800;
        this.showNotice("VICTORY · NEXT WAVE INCOMING");
      }
    } else {
      this.allies = this.allies.filter(item => item !== unit);
    }
  }

  private rewardForWave() { return 8 + this.wave * 2; }

  update(_time: number, delta: number) {
    this.allies.forEach(unit => this.updateUnit(unit, delta, this.enemies));
    this.enemies.forEach(unit => this.updateUnit(unit, delta, this.allies));
    if (this.time.now >= this.nextAllyAt) {
      this.spawnAlly();
      this.nextAllyAt = this.time.now + Math.max(1100, 2600 - this.troopLevel * 75);
    }
    if (this.enemies.length === 0 && this.nextWaveAt && this.time.now >= this.nextWaveAt) {
      this.wave += 1;
      this.nextWaveAt = 0;
      this.spawnWave();
    }
    if (this.time.now >= this.nextSaveAt) {
      this.persist();
      this.nextSaveAt = this.time.now + 5000;
    }
    this.refreshHud();
  }

  private showNotice(message: string) {
    this.notice.setText(message).setAlpha(1).setScale(0.92);
    this.tweens.killTweensOf(this.notice);
    this.tweens.add({ targets: this.notice, alpha: 0, scale: 1.05, delay: 1600, duration: 650 });
  }

  private refreshHud() {
    this.coinsLabel.setText(`✦ ${money(this.coins)} GOLD`);
    this.essenceLabel.setText(`✧ ${money(this.essence)} ARCANE ESSENCE`);
    this.waveLabel.setText(`WAVE ${this.wave}  ${this.wave % 5 === 0 ? "· BOSS" : ""}`);
    this.fortressLabel.setText(`FORTRESS LEVEL ${this.fortressLevel}`);
    this.troopLabel.setText(`ARMY RANK ${this.troopLevel}`);
    const gold = document.querySelector<HTMLElement>("#gold-value");
    const essence = document.querySelector<HTMLElement>("#essence-value");
    const wave = document.querySelector<HTMLElement>("#wave-value");
    const fort = document.querySelector<HTMLElement>("#fortress-level");
    const troops = document.querySelector<HTMLElement>("#troop-level");
    if (gold) gold.textContent = money(this.coins);
    if (essence) essence.textContent = money(this.essence);
    if (wave) wave.textContent = String(this.wave);
    if (fort) fort.textContent = String(this.fortressLevel);
    if (troops) troops.textContent = String(this.troopLevel);
  }

  private refreshUpgradeButtons() {
    const fortCost = Math.floor(60 * Math.pow(1.72, this.fortressLevel - 1));
    const troopCost = Math.floor(45 * Math.pow(1.58, this.troopLevel - 1));
    const fort = document.querySelector<HTMLButtonElement>("#upgrade-fortress");
    const troop = document.querySelector<HTMLButtonElement>("#upgrade-army");
    if (fort) { fort.disabled = this.coins < fortCost; const price = fort.querySelector("[data-cost]"); if (price) price.textContent = money(fortCost); }
    if (troop) { troop.disabled = this.coins < troopCost; const price = troop.querySelector("[data-cost]"); if (price) price.textContent = money(troopCost); }
  }

  upgradeFortress() {
    const cost = Math.floor(60 * Math.pow(1.72, this.fortressLevel - 1));
    if (this.coins < cost) return;
    this.coins -= cost;
    this.fortressLevel += 1;
    this.drawFortress();
    this.showNotice("THE FORTRESS GROWS STRONGER");
    this.refreshHud();
    this.refreshUpgradeButtons();
    this.persist();
  }

  upgradeArmy() {
    const cost = Math.floor(45 * Math.pow(1.58, this.troopLevel - 1));
    if (this.coins < cost) return;
    this.coins -= cost;
    this.troopLevel += 1;
    this.showNotice("YOUR ALLIES GROW STRONGER");
    this.refreshHud();
    this.refreshUpgradeButtons();
    this.persist();
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#21172f",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 1400, height: 700 },
  render: { antialias: true, pixelArt: false, roundPixels: false },
  scene: [RiseOfTheWizardScene],
});

document.querySelector("#upgrade-fortress")?.addEventListener("click", () => (game.scene.getScene("RiseOfTheWizard") as RiseOfTheWizardScene).upgradeFortress());
document.querySelector("#upgrade-army")?.addEventListener("click", () => (game.scene.getScene("RiseOfTheWizard") as RiseOfTheWizardScene).upgradeArmy());
document.querySelector("#save-game")?.addEventListener("click", () => window.dispatchEvent(new Event("pagehide")));
