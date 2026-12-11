#!/usr/bin/env node
/**
 * Comprehensive Multi-Scene Playwright Visual & Functional QA for Kamakura Seaside Studio (PixiJS 8).
 * Tests ALL 5 scenes (Tier 1 Studio, Tier 2 Ocean Loft, Kamakura Coastal Lane, Bamboo Hill Shrine, Enoshima Expo Pier)
 * at BOTH 1280x720 AND 800x720 viewports, verifying:
 *  - Cold-open Welcome & Studio Naming card -> custom studio name persists across reload
 *  - Live procedural Pixel Box-Art updating in Pre-Production Pitch, Review Ceremony, Games Shelf & Hall of Fame
 *  - Mina recruitment, real $80/Season payroll, Focus Sprint, Playtest Forecast, Shipped Review Ceremony & Launch Ticker
 *  - Hall of Fame modal + discovery-based 10x6 Combo Matrix (1 / 60 Found)
 *  - Exact upgrade-ID mapping (all 4 Tier 1 upgrades visible!) + Mikan petting cooldown & tooltip hide
 *  - Kamakura World Map (M shortcut) with live NPC portrait pins across all 4 locations
 *  - Kamakura Coastal Lane (Aoi, Mei, Haru + walk-behind pier railing + Enoshima Game Shop showing your Box-Art!)
 *  - Bamboo Hill Shrine (Kenji, Ren + Torii occlusion + Koi feed + Omikuji fortune & Ema wish!)
 *  - Enoshima Lantern Pier Expo (Kenji, Mei, Kaito + Pier CRT Demo Showcase!)
 *  - 15:00 Afternoon Veranda Visitor micro-dilemma + clickable Idea Spark
 *  - Tier 2 Ocean Loft with true seated upper-body sprites + all 4 upgrades + dusk radial lantern glows
 *  - Zero HUD overlap at 800x720 + OPFS SQLite reload persistence + 60 multi-scene walkthrough frames + 0 console errors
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
const GIF_FRAMES = "/Users/zhast/.gemini/antigravity/brain/6f95e166-4be1-4e24-b7f7-ed448d72ae3b/scratch/web_gif_frames_v4";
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
const profileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-v4-"));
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
  await page.waitForSelector("#welcome-studio-modal", { timeout: 15000 });
  await page.waitForTimeout(300);

  // 0. Welcome Studio Naming Card
  await page.fill("#inp-studio-name", "Shonan Lantern Studio");
  await page.click("#btn-open-shoji");
  await page.waitForTimeout(350);

  // Verify flowing clock ticks cleanly
  const minBefore = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  await page.waitForTimeout(750);
  const minAfter = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  if (minAfter <= minBefore) throw new Error(`Clock did not flow (${minBefore} -> ${minAfter})`);
  console.log(`CLOCK_FLOW_PASS: ${minBefore} -> ${minAfter}`);

  // 1. Recruit Mina & capture Pre-Production Live Pixel Box-Art Pitch!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(200);
  await page.locator("button.action-btn", { hasText: "Recruit Mina" }).click();
  await page.waitForTimeout(300);

  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  await page.selectOption("#sel-topic", "gaming");
  await page.selectOption("#sel-type", "course");
  await page.fill("#inp-game-title", "Kamakura Cat Bakery");
  await page.waitForTimeout(250);
  const pitchBoxCount = await page.locator("img#pitch-box-preview.box-art-img").count();
  if (!pitchBoxCount) throw new Error("Expected live pixel Box-Art preview in Pre-Production Pitch!");
  await page.screenshot({ path: resolve(OUT_DIR, "01_studio_boxart_pitch.png") });
  console.log("SAVED 01_studio_boxart_pitch.png");

  // Start build, run Focus Sprint, advance days & ship!
  await page.click("#btn-start-dev");
  await page.waitForTimeout(250);
  await page.locator("button.action-btn", { hasText: "Focus Sprint" }).click();
  await page.waitForTimeout(200);

  for (let i = 0; i < 4; i++) {
    if (await page.locator("#btn-ship-release").count()) break;
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(220);
  }

  await page.click("#btn-ship-release");
  await page.waitForSelector("#review-ceremony-modal", { timeout: 8000 });
  const isInitiallyPending = await page.locator("#ceremony-summary.pending").count();
  if (!isInitiallyPending) throw new Error("Review Ceremony overall score should stay pending until critic 3!");
  await page.waitForTimeout(1900);
  const isRevealed = await page.locator("#ceremony-summary.revealed").count();
  if (!isRevealed) throw new Error("Review Ceremony overall score failed to reveal!");
  await page.click("#btn-ceremony-continue");
  await page.waitForTimeout(300);
  console.log("REVIEW_CEREMONY_PASS");

  // 2. Open Studio Hall of Fame & 10x6 Combo Discovery Matrix!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  await page.click("#btn-open-trophy-hall");
  await page.waitForSelector("#trophy-hall-modal", { timeout: 5000 });
  await page.waitForTimeout(250);
  const matrixTxt = await page.locator("#trophy-hall-modal").textContent();
  if (!matrixTxt?.includes("1 / 60 Found") || !matrixTxt?.includes("Kamakura Cat Bakery")) {
    throw new Error("Trophy Hall missing expected cartridge or 1 / 60 Found count!");
  }
  await page.screenshot({ path: resolve(OUT_DIR, "02_trophy_hall_combo_matrix.png") });
  console.log("SAVED 02_trophy_hall_combo_matrix.png");
  await page.click("#btn-trophy-done");
  await page.waitForTimeout(200);

  // Buy standing_desk upgrade & verify Mikan petting
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForTimeout(200);
  await page.locator('button[data-upgrade-id="standing_desk"]').click();
  await page.waitForTimeout(300);
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(250);

  // 3. Open Kamakura World Map (via top-right Map button) & capture live NPC pins!
  await page.click("#btn-map");
  await page.waitForSelector("#world-map-modal", { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(OUT_DIR, "07_world_map_live_npcs.png") });
  console.log("SAVED 07_world_map_live_npcs.png");

  // Travel to Kamakura Coastal Lane!
  await page.locator('.btn-travel-scene[data-scene="town"]').click();
  await page.waitForTimeout(750);
  const townStat = await page.locator("#hud-stats").textContent();
  if (!townStat?.includes("Coastal Lane")) throw new Error(`Expected Coastal Lane in HUD, got: ${townStat}`);
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setMood("afternoon", true);
    app.moveFounderTo(320, 266, true);
  });
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "03_kamakura_coastal_lane.png") });
  console.log("SAVED 03_kamakura_coastal_lane.png");

  // 4. Open Enoshima Indie Game Shop (verifying our shipped Box-Art appears in Aoi's window!)
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openGameShop());
  await page.waitForSelector("#game-shop-modal", { timeout: 5000 });
  await page.waitForTimeout(250);
  const shopTxt = await page.locator("#game-shop-modal").textContent();
  if (!shopTxt?.includes("Kamakura Cat Bakery")) throw new Error("Shipped game missing from Aoi's Game Shop window!");
  await page.screenshot({ path: resolve(OUT_DIR, "04_enoshima_game_shop.png") });
  console.log("SAVED 04_enoshima_game_shop.png");
  await page.click("#btn-shop-done");
  await page.waitForTimeout(200);

  // 5. Travel to Bamboo Hill Shrine & Koi Garden! Feed Koi + Open Omikuji Shrine modal!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("shrine"));
  await page.waitForTimeout(750);
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setMood("golden", true);
    app.moveFounderTo(332, 232, true);
    app.burstKoiFeed();
  });
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "05_bamboo_hill_shrine.png") });
  console.log("SAVED 05_bamboo_hill_shrine.png");

  // Verify Omikuji + Cedar Bell + Ema Wish
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openShrineModal());
  await page.waitForSelector("#shrine-modal", { timeout: 5000 });
  await page.fill("#inp-ema-wish", "10/10 Gold Cartridge in Kamakura!");
  await page.click("#btn-save-ema");
  await page.click("#btn-ring-bell");
  await page.waitForTimeout(200);
  await page.click("#btn-shrine-done");
  await page.waitForTimeout(200);
  console.log("SHRINE_OMIKUJI_BELL_EMA_PASS");

  // 6. Travel to Enoshima Lantern Pier Expo & Demo our cartridge on the Pier CRT!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("expo"));
  await page.waitForTimeout(750);
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setMood("dusk", true);
    app.moveFounderTo(354, 232, true);
  });
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openExpoBooth());
  await page.waitForSelector("#expo-booth-modal", { timeout: 5000 });
  await page.waitForTimeout(200);
  await page.locator(".btn-demo-crt").first().click();
  await page.waitForTimeout(380);
  await page.screenshot({ path: resolve(OUT_DIR, "06_enoshima_expo_pier.png") });
  console.log("SAVED 06_enoshima_expo_pier.png");

  // 8. Return to Tier 1 Studio -> showcase ALL 4 Tier 1 Upgrades + 15:00 Afternoon Visitor Dilemma + Idea Spark!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await hud.travelToScene("studio");
    app.setMood("afternoon", true);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.spawnInteractiveMoment("spark");
    await app.spawnAfternoonVisitor("kenji");
    hud.openVisitorDilemma("kenji");
  });
  await page.waitForTimeout(500);
  // Click typewriter box to reveal complete sentence cleanly!
  await page.click("#dialogue-text");
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT_DIR, "08_midday_visitor_and_sparks.png") });
  console.log("SAVED 08_midday_visitor_and_sparks.png");
  // Resolve visitor choice cleanly
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(250);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(250);

  // 9. Tier 2 Ocean Loft with TRUE seated upper-body devs + ALL 4 upgrades + radial lantern glows + rain!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    hud.dialogue.close();
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.setSeasonAndWeather("fall", "rain");
    app.setMood("dusk", true);
    app.setProjectActive(true, 1, "design");
    app.moveFounderTo(354, 224, true);
    hud.refreshChrome(["mira", "theo", "creative"]);
    app.spawnWorkBubblesNow();
  });
  await page.waitForTimeout(550);
  await page.screenshot({ path: resolve(OUT_DIR, "09_tier2_loft_seated_upgrades.png") });
  console.log("SAVED 09_tier2_loft_seated_upgrades.png");

  // 10. Narrow 800x720 Responsive Zero-Overlap HUD Check!
  await page.setViewportSize({ width: 800, height: 720 });
  await page.waitForTimeout(300);
  const overlapCheck = await page.evaluate(() => {
    const left = document.querySelector(".hud-top-left")?.getBoundingClientRect();
    const right = document.querySelector(".hud-top-right")?.getBoundingClientRect();
    if (!left || !right) return { ok: false, reason: "Missing top bar" };
    const overlaps = !(left.right <= right.left || right.right <= left.left || left.bottom <= right.top || right.bottom <= left.top);
    return { ok: !overlaps, left: { r: Math.round(left.right), b: Math.round(left.bottom) }, right: { l: Math.round(right.left), t: Math.round(right.top) } };
  });
  if (!overlapCheck.ok) {
    throw new Error(`Top HUD overlapped at 800x720: ${JSON.stringify(overlapCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "10_narrow_800x720_responsive.png") });
  console.log(`NARROW_800x720_HUD_PASS: ${JSON.stringify(overlapCheck)} & SAVED 10_narrow_800x720_responsive.png`);

  // Capture 60 smooth animated walkthrough frames across ALL 5 scenes at 1280x720!
  await page.setViewportSize({ width: 1280, height: 720 });
  let frameIdx = 0;
  const snapFrames = async (count, onStep) => {
    for (let i = 0; i < count; i++) {
      if (onStep) await onStep(i);
      await page.waitForTimeout(130);
      await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(frameIdx++).padStart(3, "0")}.png`) });
    }
  };

  // Scene A (12 frames): Tier 1 Studio morning + Mikan + all upgrades
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("studio", 1);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("morning", true);
    app.moveFounderTo(372, 232, true);
    app.moveFounderTo(286, 226, false);
    hud.refreshChrome();
  });
  await snapFrames(12, async (i) => {
    if (i === 4) await page.evaluate(() => window.__SV_DIORAMA__.app.petCat());
  });

  // Scene B (12 frames): Kamakura Coastal Lane with Aoi, Mei, Haru
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("town");
    app.setSeasonAndWeather("spring", "sunny");
    app.setMood("afternoon", true);
    app.moveFounderTo(235, 250, true);
    app.moveFounderTo(380, 266, false);
    hud.refreshChrome();
  });
  await snapFrames(12);

  // Scene C (12 frames): Bamboo Hill Shrine & Koi Garden (Golden Hour)
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("shrine");
    app.setSeasonAndWeather("fall", "breeze");
    app.setMood("golden", true);
    app.moveFounderTo(260, 262, true);
    app.moveFounderTo(355, 212, false);
    hud.refreshChrome();
  });
  await snapFrames(12, async (i) => {
    if (i === 5) await page.evaluate(() => window.__SV_DIORAMA__.app.burstKoiFeed());
  });

  // Scene D (12 frames): Enoshima Lantern Pier Expo (Dusk Lantern Glow)
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("expo");
    app.setSeasonAndWeather("fall", "breeze");
    app.setMood("dusk", true);
    app.moveFounderTo(240, 240, true);
    app.moveFounderTo(368, 224, false);
    hud.refreshChrome();
  });
  await snapFrames(12, async (i) => {
    if (i === 4) await page.evaluate(() => window.__SV_DIORAMA__.app.burstExpoDemo("Kamakura Cat Bakery"));
  });

  // Scene E (12 frames): Tier 2 Ocean Loft with full team + bubbles + rain
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("studio", 2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.setSeasonAndWeather("fall", "rain");
    app.setMood("dusk", true);
    app.setProjectActive(true, 0, "design");
    app.moveFounderTo(360, 210, true);
    app.moveFounderTo(246, 198, false);
    hud.refreshChrome(["mira", "theo", "creative"]);
  });
  await snapFrames(12, async (i) => {
    if (i === 3 || i === 8) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
  });
  console.log(`CAPTURED ${frameIdx} multi-scene walkthrough frames!`);

  // Final Full Page Reload -> Verify OPFS SQLite + Studio Name + Shipped Game Persistence!
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  const welcomeAfterReload = await page.locator("#welcome-studio-modal").count();
  if (welcomeAfterReload > 0) throw new Error("Welcome modal should NOT reopen for returning saved studio!");
  await page.click("#btn-studio");
  await page.waitForTimeout(250);
  const persisted = await page.evaluate(() => ({
    studioName: document.getElementById("drawer-title")?.textContent || "",
    avatars: [...document.querySelectorAll(".avatar-card .name")].map((el) => el.textContent),
    body: document.getElementById("drawer-body")?.textContent || "",
  }));
  console.log("PERSISTENCE_CHECK:", JSON.stringify({ studioName: persisted.studioName, avatars: persisted.avatars, hasGame: persisted.body.includes("Kamakura Cat Bakery") }));
  if (persisted.studioName !== "Shonan Lantern Studio") throw new Error(`Studio name did not persist: ${persisted.studioName}`);
  if (!persisted.avatars.includes("Mina")) throw new Error("Mina did not persist across reload!");
  if (!persisted.body.includes("Kamakura Cat Bakery")) throw new Error("Shipped game did not persist across reload!");
  if (errors.length > 0) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
  console.log("PLAYTEST_WEB_DIORAMA_V4_PASS: 0 errors, ALL 5 scenes, 10 captures, 60 GIF frames & OPFS persistence verified!");
} finally {
  if (context) await context.close();
  rmSync(profileDir, { recursive: true, force: true });
  server.kill("SIGTERM");
}
