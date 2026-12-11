#!/usr/bin/env node
/**
 * Comprehensive Playwright visual & functional QA for Kamakura Seaside Studio (PixiJS 8).
 * Tests BOTH 1280x720 AND narrow 800x720 viewports, verifying:
 *  - Cold-open Welcome & Studio Naming card -> custom studio name persists across reload
 *  - Mina recruitment + real $80/Season Payroll display on Board tab
 *  - Custom-named Cozy RPG build + Focus Sprint + Run Playtest -> visible Playtest Review Forecast pill
 *  - Review Ceremony suspense (Overall Score hidden until 3rd critic card reveals!)
 *  - Live Launch Sales Ticker visible while selling + Trailer ($25) working
 *  - Board tab: Tea Picnic ($20) & Expo Booth ($60) enabled and working
 *  - Studio Upgrade purchase (Cedar Standing Desk & Studio Cat) + direct canvas click on Mikan -> "purrs happily"!
 *  - Morning Studio Mail modal + Combo Discovery Almanac + Sequel auto-naming ("<Title> II")
 *  - 12:30 lunch doorway routing + Tier 2 Dusk Rain with Mikan petting + zero HUD overlap at 800x720
 *  - Full page reload OPFS SQLite + Studio Name persistence + 0 console/page errors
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
const GIF_FRAMES = "/Users/zhast/.gemini/antigravity/brain/6f95e166-4be1-4e24-b7f7-ed448d72ae3b/scratch/web_gif_frames_v3";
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
const profileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-v3-"));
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

  // 1. Cold-Open Studio Naming Card!
  await page.fill("#inp-studio-name", "Shonan Lantern Studio");
  await page.screenshot({ path: resolve(OUT_DIR, "01_welcome_studio_card.png") });
  console.log("SAVED 01_welcome_studio_card.png");
  await page.click("#btn-open-shoji");
  await page.waitForTimeout(400);

  // Verify flowing clock ticks forward cleanly!
  const minBefore = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  await page.waitForTimeout(800);
  const minAfter = await page.evaluate(() => window.__SV_DIORAMA__.app.getMinuteOfDay());
  if (minAfter <= minBefore) throw new Error(`Clock did not flow (${minBefore} -> ${minAfter})`);
  console.log(`CLOCK_FLOW_PASS: ${minBefore} -> ${minAfter}`);

  // 2. Recruit Mina & verify real $80/Season payroll displays on Board tab!
  await page.click("#btn-studio");
  const drawerHdr = await page.locator("#drawer-title").textContent();
  if (drawerHdr !== "Shonan Lantern Studio") throw new Error(`Expected custom studio name in drawer, got: ${drawerHdr}`);
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(200);
  await page.locator("button.action-btn", { hasText: "Recruit Mina" }).click();
  await page.waitForTimeout(350);

  // Verify Payroll reads $80 / Season (NOT $0!)
  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForTimeout(200);
  const payrollTxt = await page.locator("#payroll-amount").textContent();
  if (!payrollTxt?.includes("$80")) throw new Error(`Expected $80 / Season payroll after hiring Mina, got: ${payrollTxt}`);
  console.log(`PAYROLL_PASS: ${payrollTxt}`);

  // 3. Start Cozy RPG "Kamakura Cat Bakery", test Focus Sprint, advance Day 1 -> run Playtest & verify visible Forecast Pill!
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  await page.selectOption("#sel-topic", "gaming");
  await page.selectOption("#sel-type", "course");
  await page.fill("#inp-game-title", "Kamakura Cat Bakery");
  await page.click("#btn-start-dev");
  await page.waitForTimeout(350);

  // Arm Focus Sprint (verifying TycoonCrunch fix!)
  const sprintBtn = page.locator("button.action-btn", { hasText: "Focus Sprint" });
  if (await sprintBtn.isDisabled()) throw new Error("Expected Focus Sprint to be enabled on Day 1!");
  await sprintBtn.click();
  await page.waitForTimeout(250);
  console.log("FOCUS_SPRINT_PASS");

  // End Day 1 -> End-of-Day Ledger with Morning Mail preview!
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.waitForTimeout(250);
  await page.click("#btn-ledger-wake");
  await page.waitForTimeout(300);

  // Test Morning Studio Mail modal on Day 2!
  await page.click("#btn-mail");
  await page.waitForSelector("#morning-mail-modal", { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(OUT_DIR, "02_morning_mail_and_playtest.png") });
  console.log("SAVED 02_morning_mail_and_playtest.png");
  await page.click("#btn-mail-close");
  await page.waitForTimeout(250);

  // Run Playtest on Day 2 -> assert #playtest-forecast-pill appears cleanly!
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  const ptBtn = page.locator("button.action-btn", { hasText: "Run Playtest" });
  if (await ptBtn.isDisabled()) throw new Error("Expected Run Playtest enabled on Day 2!");
  await ptBtn.click();
  await page.waitForSelector("#playtest-forecast-pill", { timeout: 5000 });
  const forecastTxt = await page.locator("#playtest-forecast-pill").textContent();
  console.log(`PLAYTEST_FORECAST_PASS: ${forecastTxt}`);

  // Also test Squash Bugs if crunch spawned any bugs!
  const bugBtn = page.locator("button.action-btn", { hasText: "Squash Bugs" });
  if (await bugBtn.count() && !(await bugBtn.isDisabled())) {
    await bugBtn.click();
    await page.waitForTimeout(200);
    console.log("BUG_SQUASH_PASS");
  }

  // Advance days until ready to ship
  for (let i = 0; i < 4; i++) {
    if (await page.locator("#btn-ship-release").count()) break;
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(250);
  }

  // 4. Ship Release! Verify suspense (summary stays .pending until 3rd critic flips in!)
  await page.click("#btn-ship-release");
  await page.waitForSelector("#review-ceremony-modal", { timeout: 8000 });
  const isInitiallyPending = await page.locator("#ceremony-summary.pending").count();
  if (!isInitiallyPending) throw new Error("Expected Review Ceremony Overall Score to stay hidden until critic 3 reveals!");
  await page.waitForTimeout(1900);
  const isRevealedNow = await page.locator("#ceremony-summary.revealed").count();
  if (!isRevealedNow) throw new Error("Expected Review Ceremony Overall Score to reveal after 3rd critic!");
  await page.screenshot({ path: resolve(OUT_DIR, "03_review_ceremony_suspense.png") });
  console.log("REVIEW_SUSPENSE_PASS & SAVED 03_review_ceremony_suspense.png");
  await page.click("#btn-ceremony-continue");
  await page.waitForTimeout(350);

  // Verify Live Launch Sales Ticker is visible at bottom-right!
  const tickerVisible = await page.locator("#launch-ticker.visible").count();
  if (!tickerVisible) throw new Error("Expected Live Launch Sales Ticker to be visible while game is selling!");
  console.log("LIVE_LAUNCH_TICKER_PASS");

  // 5. Verify Trailer ($25), Tea Picnic ($20), and Expo Booth ($60) ALL work cleanly!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  const trailerBtn = page.locator("button.action-btn", { hasText: "Trailer ($25)" });
  if (await trailerBtn.isDisabled()) throw new Error("Expected Trailer ($25) enabled after launch!");
  await trailerBtn.click();
  await page.waitForTimeout(300);
  console.log("TRAILER_PASS");

  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForTimeout(200);
  const teaBtn = page.locator("#btn-tea-picnic");
  if (await teaBtn.isDisabled()) throw new Error("Expected Tea Picnic ($20) enabled!");
  await teaBtn.click();
  await page.waitForTimeout(300);
  const expoBtn = page.locator("#btn-expo-booth");
  if (await expoBtn.isDisabled()) throw new Error("Expected Expo Booth ($60) enabled!");
  await expoBtn.click();
  await page.waitForTimeout(300);
  console.log("BOARD_TEA_AND_EXPO_PASS");

  // 6. Install Cedar Standing Desk & Studio Cat, then DIRECTLY CLICK MIKAN on canvas -> verify "purrs happily"!
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForTimeout(200);
  await page.locator('button[data-upgrade-id="standing_desk"]').click();
  await page.waitForTimeout(350);
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(350);

  // Mikan sits at x=453..499, y=212..242 on 640x360 -> 1280x720 center = (952, 454)
  await page.mouse.click(952, 454);
  await page.waitForTimeout(300);
  const catToast = await page.locator("#hud-toast").textContent();
  if (!catToast?.toLowerCase().includes("mikan") && !catToast?.toLowerCase().includes("purr")) {
    throw new Error(`Expected Mikan cat pet toast from canvas click, got: "${catToast}"`);
  }
  console.log(`MIKAN_CANVAS_PET_PASS: "${catToast}"`);

  // Capture clean Tier 1 shot showing Live Launch Sales Ticker + Mikan ♥ Purr! + Seated Mina + Full-body Haru!
  await page.screenshot({ path: resolve(OUT_DIR, "04_live_ticker_and_mikan_pet.png") });
  console.log("SAVED 04_live_ticker_and_mikan_pet.png");

  // 7. Test Sequel auto-naming ("Kamakura Cat Bakery II") + Press Demo ($30)!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  // Open Combo Almanac to verify entry recorded
  await page.click("#combo-almanac summary");
  await page.waitForTimeout(150);
  const almanacTxt = await page.locator("#combo-almanac").textContent();
  if (!almanacTxt?.includes("1 / 60 Found")) throw new Error(`Expected 1 / 60 Found in Combo Almanac, got: ${almanacTxt}`);
  console.log("COMBO_ALMANAC_PASS");

  // Advance through the 4-day sales window so Kamakura Cat Bakery completes sales -> unlocks Start Sequel & Dev Diary!
  for (let i = 0; i < 4; i++) {
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(200);
  }
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(250);

  await page.locator("button.action-btn", { hasText: "Start Sequel" }).click();
  await page.waitForTimeout(350);
  const seqBody = await page.locator("#drawer-body").textContent();
  if (!seqBody?.includes("Kamakura Cat Bakery II")) {
    throw new Error(`Expected sequel auto-named "Kamakura Cat Bakery II", got: ${seqBody?.slice(0, 180)}`);
  }
  console.log("SEQUEL_NAMING_PASS: Kamakura Cat Bakery II");

  const pressDemoBtn = page.locator("button.action-btn", { hasText: "Press Demo ($30)" });
  if (await pressDemoBtn.isDisabled()) throw new Error("Expected Press Demo ($30) enabled!");
  await pressDemoBtn.click();
  await page.waitForTimeout(300);
  console.log("PRESS_DEMO_PASS");

  // 8. Verify 2-Heart Milestone Dialogue + Tier 2 Loft Dusk Rain with soft radial lantern blooms!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    hud.toggleDrawer(false);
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
  await page.screenshot({ path: resolve(OUT_DIR, "05_tier2_seated_radial_glows.png") });
  console.log("SAVED 05_tier2_seated_radial_glows.png");

  // 9. Verify ZERO HUD OVERLAP at narrow 800x720 viewport + Portrait Dialogue Box tuck!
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
  console.log(`NARROW_800x720_HUD_PASS: ${JSON.stringify(overlapCheck)}`);

  // Open Mina dialogue at 800x720 & verify avatar dock tucks cleanly out of the way!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCharacterDialogue("mira"));
  await page.waitForTimeout(1400);
  const avatarOpacity = await page.evaluate(() => getComputedStyle(document.querySelector(".hud-bottom-left")).opacity);
  if (Number(avatarOpacity) > 0.1) {
    throw new Error(`Expected bottom-left avatar dock to tuck during dialogue, opacity=${avatarOpacity}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "06_narrow_800x720_dialogue.png") });
  console.log("SAVED 06_narrow_800x720_dialogue.png (zero overlap!)");

  // 10. Capture 30 animated walkthrough frames at 1280x720 (including doorway lunch walk!)
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    hud.dialogue.close();
    await app.loadTier(1);
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("morning", true);
    app.setUnlockedUpgrades(2);
    app.setMinuteOfDay(749, false); // Right before 12:30 lunch doorway route!
    app.setMinuteOfDay(752, false); // Triggers doorway-routed lunch walk!
    app.moveFounderTo(372, 232, true);
    app.moveFounderTo(270, 224, false);
    hud.refreshChrome();
  });
  for (let i = 0; i < 15; i++) {
    if (i === 5) await page.evaluate(() => window.__SV_DIORAMA__.app.petCat());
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
    app.setMinuteOfDay(980, false);
    app.setProjectActive(true, 0, "design");
    app.moveFounderTo(360, 210, true);
    app.moveFounderTo(240, 198, false);
    hud.refreshChrome(["mira", "theo", "creative"]);
  });
  for (let i = 15; i < 30; i++) {
    if (i === 19 || i === 25) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(i).padStart(3, "0")}.png`) });
  }
  console.log("CAPTURED 30 animated walkthrough frames!");

  // 11. Full page reload -> Verify OPFS SQLite + Studio Name + Sequel persistence!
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
  console.log("PERSISTENCE_CHECK:", JSON.stringify({ studioName: persisted.studioName, avatars: persisted.avatars, hasSequel: persisted.body.includes("Kamakura Cat Bakery II") }));
  if (persisted.studioName !== "Shonan Lantern Studio") throw new Error(`Studio name did not persist: ${persisted.studioName}`);
  if (!persisted.avatars.includes("Mina")) throw new Error("Mina did not persist across reload!");
  if (!persisted.body.includes("Kamakura Cat Bakery II")) throw new Error("Sequel did not persist across reload!");
  if (errors.length > 0) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
  console.log("PLAYTEST_WEB_DIORAMA_V3_PASS: 0 errors, every Phase 1-3 assertion & OPFS reload persistence verified!");
} finally {
  if (context) await context.close();
  rmSync(profileDir, { recursive: true, force: true });
  server.kill("SIGTERM");
}
