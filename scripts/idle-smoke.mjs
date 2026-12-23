import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const origin = "http://127.0.0.1:5173";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1"], {
  stdio: "ignore",
  shell: process.platform === "win32",
});
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(origin);
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error("Vite development server did not become ready");
}

try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN,
    args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
  });

  const idle = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const idleErrors = [];
  const assetFailures = [];
  idle.on("pageerror", error => idleErrors.push(error.message));
  idle.on("requestfailed", request => {
    if (request.url().includes("/assets/idle/")) assetFailures.push(request.url());
  });

  await idle.goto(origin, { waitUntil: "domcontentloaded" });
  await idle.waitForSelector("#game canvas", { state: "visible", timeout: 15000 });
  await idle.waitForFunction(() => document.querySelector("#upgrade-fortress")?.disabled === false, null, { timeout: 15000, polling: 50 });
  assert.match(await idle.locator("#battle-counts").textContent(), /ALLIES \d+\/\d+ · ENEMIES \d+/);
  assert.equal(await idle.title(), "WoA: Rise of the Wizard");
  assert.equal(await idle.locator("#gold-value").textContent(), "100");
  assert.equal(await idle.locator("#fortress-level").textContent(), "1");
  assert.equal(await idle.locator("#fortress-aura").textContent(), "CITADEL AURA · +0 ALLY VITALITY · +0.0 ATTACK");
  assert.equal(await idle.locator("#army-aura").textContent(), "ORDER BONUS · +0 ALLY VITALITY · +0.0 ATTACK · 6 ALLY CAPACITY");
  assert.equal(await idle.locator("#army-rank-name").textContent(), "INITIATE");
  assert.equal(await idle.locator("#fortress-preview").textContent(), "NEXT LEVEL · +2 ALLY VITALITY · +0.5 ATTACK · FORM 2 UNLOCKS");
  assert.equal(await idle.locator("#army-preview").textContent(), "NEXT RANK · +4 VITALITY · +1.5 ATTACK · +2 CAPACITY");
  assert.equal(await idle.locator("#realm-progress-label").textContent(), "NEXT REALM BREAKER · WAVE 5");
  assert.equal(await idle.locator("#realm-progress-value").textContent(), "1 / 5");

  await idle.locator("#upgrade-fortress").click();
  await idle.waitForFunction(() => document.querySelector("#fortress-level")?.textContent === "2", null, { timeout: 5000, polling: 50 });
  assert.equal(await idle.locator("#gold-value").textContent(), "40", "fortress upgrade should spend the displayed gold cost");
  assert.equal(await idle.locator("#fortress-aura").textContent(), "CITADEL AURA · +2 ALLY VITALITY · +0.5 ATTACK", "fortress level should improve the citadel aura");
  assert.equal(await idle.locator("#fortress-preview").textContent(), "NEXT LEVEL · +2 ALLY VITALITY · +0.5 ATTACK");

  await idle.reload({ waitUntil: "domcontentloaded" });
  await idle.waitForSelector("#game canvas", { state: "visible", timeout: 15000 });
  await idle.waitForFunction(() => document.querySelector("#fortress-level")?.textContent === "2", null, { timeout: 15000, polling: 50 });
  assert.equal(await idle.locator("#gold-value").textContent(), "40", "idle progress should restore after reload");
  assert.equal(await idle.locator("#fortress-aura").textContent(), "CITADEL AURA · +2 ALLY VITALITY · +0.5 ATTACK", "fortress aura should restore from saved levels");
  assert.equal(await idle.locator("#army-aura").textContent(), "ORDER BONUS · +0 ALLY VITALITY · +0.0 ATTACK · 6 ALLY CAPACITY", "army bonuses should restore from saved ranks");

  await idle.locator("#save-game").click();

  const offlinePage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await offlinePage.addInitScript(() => localStorage.setItem("woa.riseWizard.idle.v1", JSON.stringify({
    coins: 500, wave: 5, fortressLevel: 1, troopLevel: 1, lastSaved: Date.now() - 90000,
  })));
  await offlinePage.goto(origin, { waitUntil: "domcontentloaded" });
  await offlinePage.waitForSelector("#game canvas", { state: "visible", timeout: 15000 });
  await offlinePage.waitForFunction(() => document.querySelector("#wave-value")?.textContent === "6", null, { timeout: 5000, polling: 50 });
  assert.equal(await offlinePage.locator("#gold-value").textContent(), "915", "offline progress should clear a boss wave and reward the next wave's defeated enemy");
  assert.match(await offlinePage.locator("#battle-state").textContent(), /ALLIES ADVANCING|REALM BREAKER BATTLE/);
  await offlinePage.close();

  const bossPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await bossPage.addInitScript(() => localStorage.setItem("woa.riseWizard.idle.v1", JSON.stringify({
    coins: 500, wave: 5, fortressLevel: 1, troopLevel: 1, lastSaved: Date.now(),
  })));
  await bossPage.goto(origin, { waitUntil: "domcontentloaded" });
  await bossPage.waitForSelector("#game canvas", { state: "visible", timeout: 15000 });
  await bossPage.waitForFunction(() => document.querySelector("#battle-state")?.textContent === "REALM BREAKER BATTLE", null, { timeout: 15000, polling: 50 });
  assert.equal(await bossPage.locator("#wave-value").textContent(), "5");
  assert.equal(await bossPage.locator("#realm-progress-value").textContent(), "BOSS");
  assert.equal(await bossPage.locator("#boss-health-panel").isVisible(), true);
  assert.equal(await bossPage.locator("#boss-health-value").textContent(), "100%");
  assert.match(await bossPage.locator("#battle-counts").textContent(), /ALLIES \d+\/\d+ · ENEMIES 1/);
  await bossPage.locator("#upgrade-army").click();
  await bossPage.waitForFunction(() => document.querySelector("#troop-level")?.textContent === "2", null, { timeout: 5000, polling: 50 });
  await bossPage.waitForFunction(() => (document.querySelector("#battle-counts")?.textContent ?? "").includes("/8 · ENEMIES 1"), null, { timeout: 5000, polling: 50 });
  assert.equal(await bossPage.locator("#army-aura").textContent(), "ORDER BONUS · +4 ALLY VITALITY · +1.5 ATTACK · 8 ALLY CAPACITY", "army rank should improve stats and capacity");
  assert.equal(await bossPage.locator("#army-rank-name").textContent(), "INITIATE", "rank two should remain Initiate");
  assert.equal(await bossPage.locator("#army-preview").textContent(), "NEXT RANK · +4 VITALITY · +1.5 ATTACK · +2 CAPACITY");
  await bossPage.locator("#upgrade-army").click();
  await bossPage.waitForFunction(() => document.querySelector("#troop-level")?.textContent === "3", null, { timeout: 5000, polling: 50 });
  assert.equal(await bossPage.locator("#army-rank-name").textContent(), "ADEPT", "rank three should ascend to Adept");
  assert.equal(await bossPage.locator("#army-aura").textContent(), "ORDER BONUS · +8 ALLY VITALITY · +3.0 ATTACK · 10 ALLY CAPACITY");
  await bossPage.close();

  await idle.setViewportSize({ width: 390, height: 844 });
  await delay(250);
  const mobileCanvas = await idle.locator("#game canvas").boundingBox();
  assert.ok(mobileCanvas && mobileCanvas.width > 0 && mobileCanvas.height > 0, "idle battle canvas should fit a mobile viewport");
  assert.deepEqual(idleErrors, [], "idle game should not throw browser errors");
  assert.deepEqual(assetFailures, [], "all idle pixel-art assets should load");

  const legacy = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const legacyErrors = [];
  legacy.on("pageerror", error => legacyErrors.push(error.message));
  await legacy.goto(`${origin}/arcane-realm.html`, { waitUntil: "domcontentloaded" });
  await legacy.waitForSelector("#game canvas", { state: "visible", timeout: 15000 });
  await legacy.waitForFunction(() => Boolean(window.arcaneTest), null, { timeout: 15000, polling: 50 });
  assert.deepEqual(legacyErrors, [], "the preserved Arcane Realm page should still load without browser errors");

  console.log("Idle smoke passed: pixel-art assets, automatic scene boot, upgrade spending, save restore, mobile canvas, and preserved legacy entry.");
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
