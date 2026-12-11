#!/usr/bin/env node
/**
 * Automated Playwright visual QA & live tycoon playtest for the PixiJS 8 web diorama app.
 * Starts Vite preview on 127.0.0.1:4174 (with COOP/COEP for OPFS SQLite WASM),
 * exercises real offline tycoon gameplay, verifies SQLite reload persistence,
 * captures 6 1280x720 screenshots + 30 animated walkthrough frames.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "../web/node_modules/playwright-core/index.mjs";

const executablePath = process.env.CHROME_PATH || (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome");

const REPO = resolve(import.meta.dirname, "..");
const WEB_DIR = resolve(REPO, "web");
const OUT_DIR = resolve(REPO, "docs/web-diorama/screenshots");
const GIF_FRAMES = "/Users/zhast/.gemini/antigravity/brain/6f95e166-4be1-4e24-b7f7-ed448d72ae3b/scratch/web_gif_frames";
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
const profileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-"));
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
  await page.waitForTimeout(600);

  // 1. Hire Mina through real offline SQLite worker + verify UI updates
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    const boot = await worker.hire("mira");
    await hud.syncFromBootstrap(boot);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(OUT_DIR, "01_tier1_seaside_studio.png") });
  console.log("SAVED 01_tier1_seaside_studio.png");

  // 2. Walk-behind diagonal foreground railing occlusion + in-context upgrades + Haru bark!
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setUnlockedUpgrades(2); // Show sleeping cat + arcade cabinet seamlessly!
    // Place Founder right behind the carved foreground cedar railing (foot_y=302 behind railing zY=316!)
    app.moveFounderTo(324, 304, true);
    app.triggerNpcBark("haru");
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(OUT_DIR, "02_tier1_railing_occlusion_upgrades.png") });
  console.log("SAVED 02_tier1_railing_occlusion_upgrades.png");

  // 3. Start a real tycoon project (picking first unlocked topic & type from bootstrap!) + spawn bubbles + open drawer
  await page.evaluate(async () => {
    const { worker, hud, app } = window.__SV_DIORAMA__;
    app.moveFounderTo(392, 234, true);
    const cur = await worker.bootstrap();
    const tyc = cur.journey?.tycoon ?? {};
    const topic = (tyc.topics ?? []).find((t) => t.unlocked !== false)?.id ?? "fitness";
    const type = (tyc.types ?? []).find((t) => t.unlocked !== false)?.id ?? "course";
    await worker.startProject(topic, type, ["founder", "mira"]);
    await worker.endDay(1);
    const boot = await worker.bootstrap();
    await hud.syncFromBootstrap(boot);
    app.spawnWorkBubblesNow();
    hud.openDrawer("projects");
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(OUT_DIR, "03_tier1_active_dev_bubbles.png") });
  console.log("SAVED 03_tier1_active_dev_bubbles.png");

  // 4. Cozy Lantern Dusk lighting showcase (close drawer so full diorama shines!)
  await page.evaluate(() => {
    const { hud, app } = window.__SV_DIORAMA__;
    hud.toggleDrawer(false);
    app.setMood("dusk");
    hud.refreshChrome();
    app.spawnWorkBubblesNow();
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(OUT_DIR, "04_tier1_golden_dusk.png") });
  console.log("SAVED 04_tier1_golden_dusk.png");

  // 5. Tier 2 Expanded Kamakura Studio Loft + all 3 hires + all upgrades + morning sunlight!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    app.setMood("morning");
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setUnlockedUpgrades(2);
    app.setProjectActive(true);
    app.moveFounderTo(342, 206, true);
    hud.refreshChrome(["mira", "theo", "creative"]);
    app.spawnWorkBubblesNow();
  });
  await page.waitForTimeout(550);
  await page.screenshot({ path: resolve(OUT_DIR, "05_tier2_expanded_loft.png") });
  console.log("SAVED 05_tier2_expanded_loft.png");

  // 6. Tier 2 1.5x Cozy Close-Up camera zoom + Golden Hour sunlight!
  await page.evaluate(() => {
    const { app, hud } = window.__SV_DIORAMA__;
    app.setMood("golden");
    app.setZoom(1.5);
    app.moveFounderTo(342, 206, true);
    hud.refreshChrome(["mira", "theo", "creative"]);
    app.spawnWorkBubblesNow();
  });
  await page.waitForTimeout(550);
  await page.screenshot({ path: resolve(OUT_DIR, "06_tier2_cozy_closeup.png") });
  console.log("SAVED 06_tier2_cozy_closeup.png");

  // 7. Capture 30 animated walkthrough frames (15 in Tier 1 walking through shoji doors onto veranda behind railing, 15 in Tier 2 loft with bubbles & strolling NPCs!)
  await page.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    app.setZoom(1.0);
    app.setMood("morning");
    await app.loadTier(1);
    app.setUnlockedUpgrades(2);
    app.setProjectActive(true);
    app.moveFounderTo(410, 210, true);
    app.moveFounderTo(230, 250, false);
  });
  for (let i = 0; i < 15; i++) {
    if (i === 5) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
    if (i === 10) await page.evaluate(() => window.__SV_DIORAMA__.app.triggerNpcBark("haru"));
    await page.waitForTimeout(140);
    await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(i).padStart(3, "0")}.png`) });
  }
  await page.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setUnlockedUpgrades(2);
    app.setProjectActive(true);
    app.moveFounderTo(410, 215, true);
    app.moveFounderTo(210, 195, false);
  });
  for (let i = 15; i < 30; i++) {
    if (i === 19) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
    if (i === 24) await page.evaluate(() => window.__SV_DIORAMA__.app.setMood("golden"));
    await page.waitForTimeout(140);
    await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(i).padStart(3, "0")}.png`) });
  }
  console.log("CAPTURED 30 animated walkthrough frames!");

  // 8. Verify real OPFS SQLite persistence across full page reload!
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  const persisted = await page.evaluate(() => {
    const stats = document.getElementById("hud-stats")?.textContent || "";
    const avatars = [...document.querySelectorAll(".avatar-card .name")].map((el) => el.textContent);
    return { stats, avatars };
  });
  console.log("PERSISTENCE_CHECK:", JSON.stringify(persisted));
  if (!persisted.stats.includes("Day2") && !persisted.stats.includes("Day 2")) {
    throw new Error(`Expected persisted Day 2 after reload, got: ${persisted.stats}`);
  }
  if (!persisted.avatars.includes("Mina")) {
    throw new Error(`Expected persisted hired Mina after reload, got: ${persisted.avatars}`);
  }
  if (errors.length > 0) {
    throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
  }
  console.log("PLAYTEST_WEB_DIORAMA_PASS: 0 errors, OPFS SQLite persistence verified!");
} finally {
  if (context) await context.close();
  rmSync(profileDir, { recursive: true, force: true });
  server.kill("SIGTERM");
}
