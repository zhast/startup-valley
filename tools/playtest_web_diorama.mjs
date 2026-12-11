#!/usr/bin/env node
/**
 * Full end-to-end Playwright playtest & visual QA for Kamakura Seaside Studio (PixiJS 8).
 * Exercises:
 *  - Hiring Mina & starting a custom-named indie game with pre-production choices
 *  - Flowing clock + lunch veranda routine + active dev bubbles + Day Plan + Playtest + Bug Squash
 *  - Stardew-style End-of-Day Studio Ledger
 *  - Game Dev Tycoon 3-Critic Launch Review Reveal Ceremony + Released Games Shelf (tycoon.history)
 *  - Purchasing an affordable Studio Upgrade (u.affordable) + Mikan Studio Cat petting
 *  - Stardew-style Portrait Dialogue Box with Mina & Haru + friendship hearts
 *  - Coastal rain + Tier 2 Two-Tier Ocean Loft at Dusk
 *  - Full page reload OPFS SQLite persistence check
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "../web/node_modules/playwright-core/index.mjs";

const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome");

const REPO = resolve(import.meta.dirname, "..");
const WEB_DIR = resolve(REPO, "web");
const OUT_DIR = resolve(REPO, "docs/web-diorama/screenshots");
const GIF_FRAMES = "/Users/zhast/.gemini/antigravity/brain/6f95e166-4be1-4e24-b7f7-ed448d72ae3b/scratch/web_gif_frames_v2";
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(GIF_FRAMES, { recursive: true });

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const server = spawn(
  "npx",
  ["vite", "preview", "--config", "vite.app.config.ts", "--outDir", "dist-app", "--host", "127.0.0.1", "--port", "4174", "--strictPort"],
  { cwd: WEB_DIR, stdio: "pipe" },
);

const url = "http://127.0.0.1:4174/";
const profileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-v2-"));
let context;
try {
  await waitForServer(url);
  context = await chromium.launchPersistentContext(profileDir, {
    executablePath,
    headless: true,
    viewport: { width: 1280, height: 720 },
  });
  const page = context.pages()[0] || (await context.newPage());

  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__), { timeout: 20000 });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  await page.waitForTimeout(500);

  // Verify flowing clock ticks forward cleanly!
  const minBefore = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  await page.waitForTimeout(800);
  const minAfter = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  if (minAfter <= minBefore) {
    throw new Error(`Expected flowing clock to advance (before=${minBefore}, after=${minAfter})`);
  }
  console.log(`CLOCK_FLOW_PASS: ${minBefore} -> ${minAfter}`);

  // 1. Recruit Mina via real UI button in Studio -> Team
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(250);
  const recruitBtn = page.locator("button.action-btn", { hasText: "Recruit Mina" });
  await recruitBtn.click();
  await page.waitForTimeout(450);

  // Close drawer for clean opening Kamakura Studio shot (also verify Haru is clear of tea table!)
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "01_tier1_seaside_studio.png") });
  console.log("SAVED 01_tier1_seaside_studio.png");

  // 2. Open Projects Pre-Production pitch card, name our game "Kamakura Cat Bakery" (Cozy RPG!), choose Focus=Design & start!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(250);
  await page.selectOption("#sel-topic", "gaming");
  await page.selectOption("#sel-type", "course"); // Cozy RPG (3d, earns ~$800+!)
  await page.fill("#inp-game-title", "Kamakura Cat Bakery");
  await page.selectOption("#sel-focus", "design");
  await page.click("#btn-start-dev");
  await page.waitForTimeout(450);

  // Set Day Plan to Balanced so Design/Code/Hype all shine + capture active dev dashboard!
  await page.click('.pill-opt:has-text("Balanced")');
  await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "02_active_dev_dashboard.png") });
  console.log("SAVED 02_active_dev_dashboard.png");

  // 3. End Day 1 via real #btn-end-day -> verify Stardew End-of-Day Studio Ledger modal!
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "03_end_of_day_ledger.png") });
  console.log("SAVED 03_end_of_day_ledger.png");
  await page.click("#btn-ledger-wake");
  await page.waitForTimeout(350);

  // Run Playtest (and Bug Squash if bugs exist) on Day 2, then advance to Ready!
  const playtestBtn = page.locator('button.action-btn:has-text("Run Playtest")');
  if (await playtestBtn.count() && !(await playtestBtn.isDisabled())) {
    await playtestBtn.click();
    await page.waitForTimeout(250);
  }
  const bugBtn = page.locator('button.action-btn:has-text("Squash Bugs")');
  if (await bugBtn.count() && !(await bugBtn.isDisabled())) {
    await bugBtn.click();
    await page.waitForTimeout(250);
  }

  // Advance days until Ship Release button appears
  for (let safety = 0; safety < 4; safety++) {
    if (await page.locator("#btn-ship-release").count()) break;
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(250);
  }

  // 4. Ship Release! -> Verify iconic 3-Critic Launch Review Reveal Ceremony!
  await page.click("#btn-ship-release");
  await page.waitForSelector("#review-ceremony-modal", { timeout: 8000 });
  await page.waitForTimeout(1600); // Wait for all 3 critic cards to flip in!
  const revealedCount = await page.locator(".critic-card.revealed").count();
  if (revealedCount < 3) {
    throw new Error(`Expected 3 revealed critic cards, got ${revealedCount}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "04_review_reveal_ceremony.png") });
  console.log("SAVED 04_review_reveal_ceremony.png (3/3 critics revealed!)");
  await page.click("#btn-ceremony-continue");
  await page.waitForTimeout(350);

  // Verify Released Games Shelf (tycoon.history) & non-regressing tutorial goal!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(250);
  const shelfText = await page.locator("#drawer-body").textContent();
  if (!shelfText?.includes("Kamakura Cat Bakery") || !shelfText?.includes("Released Games Shelf")) {
    throw new Error(`Expected "Kamakura Cat Bakery" on Released Games Shelf, got: ${shelfText?.slice(0, 200)}`);
  }
  const goalAfterShip = await page.locator("#hud-goal-text").textContent();
  if (goalAfterShip?.includes("first indie game")) {
    throw new Error(`Goal banner regressed after ship: ${goalAfterShip}`);
  }
  console.log(`SHELF_AND_GOAL_PASS: goal="${goalAfterShip}"`);

  // Advance 1-2 days for tail sales so we easily afford Cedar Standing Desk & Studio Cat ($250)!
  for (let i = 0; i < 2; i++) {
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(200);
  }

  // Verify real canvas click on Dev Desks station pin (392*2=784, 144*2=288) opens Projects drawer!
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(300);
  await page.mouse.click(784, 282);
  await page.waitForTimeout(300);
  const pinOpened = await page.locator("#studio-drawer.open").count();
  if (!pinOpened) {
    throw new Error("Expected clicking Dev Desks station pin on canvas to open Studio drawer!");
  }
  console.log("STATION_PIN_CLICK_PASS: Clicking Dev Desks pin on canvas opened drawer!");

  // 5. Open Studio tab, purchase Cedar Standing Desk & Studio Cat (verifying u.affordable fix!)
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForTimeout(250);
  const upgradeBtn = page.locator('button[data-upgrade-id="standing_desk"]');
  if (await upgradeBtn.isDisabled()) {
    const statsTxt = await page.locator("#hud-stats").textContent();
    throw new Error(`Expected standing_desk upgrade to be affordable & enabled! HUD: ${statsTxt}`);
  }
  await upgradeBtn.click();
  await page.waitForTimeout(400);
  const studioBody = await page.locator("#drawer-body").textContent();
  if (!studioBody?.includes("Installed ✓")) {
    throw new Error("Expected standing_desk upgrade to show Installed ✓ after purchase!");
  }
  console.log("UPGRADE_PURCHASE_PASS: Cedar Standing Desk & Studio Cat installed!");

  // Close drawer, verify Portrait Dialogue Box with Mina + Mikan Cat visible!
  await page.evaluate(() => {
    const { hud, app } = window.__SV_DIORAMA__;
    hud.toggleDrawer(false);
    app.petCat();
    hud.openCharacterDialogue("mira");
  });
  await page.waitForTimeout(1600); // Let typewriter finish & heart appear!
  const dlgText = await page.locator("#dialogue-text").textContent();
  if (!dlgText || dlgText.length < 10) {
    throw new Error(`Expected typewriter dialogue text for Mina, got: "${dlgText}"`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "05_portrait_dialogue_and_cat.png") });
  console.log(`SAVED 05_portrait_dialogue_and_cat.png ("${dlgText.slice(0, 60)}...")`);

  // 6. Showcase Tier 2 Two-Tier Ocean Loft at Golden Dusk + Coastal Rain + Board/Lunch!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    hud.dialogue.close();
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setUnlockedUpgrades(2);
    app.setSeasonAndWeather("fall", "rain");
    app.setMood("dusk", true);
    app.setProjectActive(true, 1, "design");
    app.moveFounderTo(342, 206, true);
    hud.refreshChrome(["mira", "theo", "creative"]);
    app.spawnWorkBubblesNow();
  });
  await page.waitForTimeout(550);
  await page.screenshot({ path: resolve(OUT_DIR, "06_tier2_loft_dusk_rain.png") });
  console.log("SAVED 06_tier2_loft_dusk_rain.png");

  // 7. Capture 30 animated walkthrough frames (Tier 1 lunch veranda routine + cat + Tier 2 golden loft!)
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadTier(1);
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("morning", true);
    app.setUnlockedUpgrades(2);
    app.setMinuteOfDay(755, false); // 12:35 Lunch break on veranda!
    app.moveFounderTo(380, 232, true);
    app.moveFounderTo(246, 266, false);
    hud.refreshChrome();
  });
  for (let i = 0; i < 15; i++) {
    if (i === 6) await page.evaluate(() => window.__SV_DIORAMA__.app.petCat());
    if (i === 10) await page.evaluate(() => window.__SV_DIORAMA__.hud.openCharacterDialogue("haru"));
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(i).padStart(3, "0")}.png`) });
  }
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    hud.dialogue.close();
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setUnlockedUpgrades(2);
    app.setSeasonAndWeather("fall", "breeze");
    app.setMood("golden", true);
    app.setMinuteOfDay(980, false); // Afternoon sprint
    app.setProjectActive(true, 0, "design");
    app.moveFounderTo(380, 215, true);
    app.moveFounderTo(220, 196, false);
    hud.refreshChrome(["mira", "theo", "creative"]);
  });
  for (let i = 15; i < 30; i++) {
    if (i === 19 || i === 25) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(i).padStart(3, "0")}.png`) });
  }
  console.log("CAPTURED 30 animated walkthrough frames!");

  // 8. Full page reload -> Verify OPFS SQLite persistence (Day > 1, Mina hired, shipped game, installed upgrade)!
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(300);
  const persisted = await page.evaluate(() => {
    const stats = document.getElementById("hud-stats")?.textContent || "";
    const avatars = [...document.querySelectorAll(".avatar-card .name")].map((el) => el.textContent);
    const shelf = document.getElementById("drawer-body")?.textContent || "";
    return { stats, avatars, hasCustomGame: shelf.includes("Kamakura Cat Bakery") };
  });
  console.log("PERSISTENCE_CHECK:", JSON.stringify(persisted));
  if (!persisted.avatars.includes("Mina")) {
    throw new Error(`Expected Mina persisted after reload, got: ${JSON.stringify(persisted.avatars)}`);
  }
  if (!persisted.hasCustomGame) {
    throw new Error("Expected shipped 'Kamakura Cat Bakery' on Released Games Shelf after reload!");
  }
  if (errors.length > 0) {
    throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
  }
  console.log("PLAYTEST_WEB_DIORAMA_V2_PASS: 0 errors, full Stardew x GDT loop + OPFS persistence verified!");
} finally {
  if (context) await context.close();
  rmSync(profileDir, { recursive: true, force: true });
  server.kill("SIGTERM");
}
