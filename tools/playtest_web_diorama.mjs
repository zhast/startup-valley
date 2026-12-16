#!/usr/bin/env node
/**
 * Comprehensive 3-Viewport (1280x720, 800x720, 390x844), Motion-Diff, Tactile Craft,
 * Field Notes & 5-Chapter Story QA Suite for Kamakura Seaside Studio.
 *
 * Verifies:
 *  1. Animated Motion Diff Proof on ALL 5 scenes (studio, town, shrine, expo, tier2):
 *     all 4 coastal boats (`B > 0`), organic water shimmer, koi pond, foliage/cloth, AND `StaticBox: 0px`!
 *  2. Cold-open Welcome Naming Card -> automatic Chapter 1 (Opening the Shoji).
 *  3. Recruit Mina (with onboarding pulse) -> Tactile Visual Theme/Genre Chip Pitch Grid
 *     with Trend/Rival/Rumor badges + build rhythm + live Pixel Box-Art.
 *  4. Mid-Build Creative Direction Spark Card wired to real harness action + Playable Desk Bug-Swat.
 *  5. Ship Game #1 -> Review Ceremony -> Launch Week Fan Review Ticker -> auto Chapter 2 choice.
 *  6. Bespoke 2-Heart multi-speaker cutscene + Walk-Off Portal prompt.
 *  7. Kamakura Coastal Lane with collision-free 2-person banter + Aoi's Shop Dried Niboshi Treats.
 *  8. Bamboo Hill Shrine: swimming pixel koi + discovering a Kamakura Field Note (`fn_shrine_koi`)
 *     -> verifies `💡` Combo Rumor cell appears on the 10x6 Combo Discovery Matrix!
 *  9. Chapter 3 -> Chapter 4 (Director Takeda wax-seal crest + buyout choice) -> Full 10-Character
 *     Chapter 5 Enoshima Lantern Festival Finale (verifying 10 visible characters, sky lanterns & fireworks!).
 * 10. Story Journal Chronicle, Studio Guide (`?`), JSON Backup Export/Import round-trip.
 * 11. 3-Viewport Zero-Overlap HUD verification (`1280x720`, `800x720`, AND mobile `390x844` bottom-sheet!).
 * 12. 80-frame animated `playtest_walkthrough.gif` + 12-tile `CONTACT_SHEET.png` + `MOTION_DIFF_PROOF.png`
 *     + full OPFS SQLite + Chronicle + Field Notes reload persistence + 0 browser errors!
 */
import { execFileSync, spawn } from "node:child_process";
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
const SCRATCH_BASE = "/Users/zhast/.gemini/antigravity/brain/71d77b6b-efb4-4b5a-891f-d7bd5bdb2dc2/scratch/qa_v7";
const MOTION_DIR = resolve(SCRATCH_BASE, "motion_frames");
const SEASONS_DIR = resolve(SCRATCH_BASE, "seasons_frames");
const MOTION_PREVIEW = resolve(REPO, "docs/web-diorama/MOTION_DIFF_PROOF.png");
const SEASONS_PREVIEW = resolve(REPO, "docs/web-diorama/SEASONS_PROOF.png");
const GIF_FRAMES = resolve(SCRATCH_BASE, "gif_frames_90");

rmSync(SCRATCH_BASE, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(MOTION_DIR, { recursive: true });
mkdirSync(SEASONS_DIR, { recursive: true });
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
const profileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-v6-"));
const touchProfileDir = mkdtempSync(join(tmpdir(), "sv-pixi-qa-touch-"));
let context;
let touchContext;

async function advanceMultiSpeakerCutscene(page, expectedMinBeats = 2, captureAtBeat = -1, capturePath = null) {
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 6000 });
  const speakers = [];
  let beatCount = 0;
  while (true) {
    await page.click("#dialogue-text");
    await page.waitForTimeout(140);
    const sp = await page.locator("#dialogue-char-name").textContent();
    speakers.push((sp || "").trim());
    if (beatCount === captureAtBeat && capturePath) {
      await page.screenshot({ path: capturePath });
    }
    const nextBtn = page.locator("#btn-dialogue-next");
    if ((await nextBtn.count()) > 0) {
      await nextBtn.click();
      await page.waitForTimeout(160);
      beatCount += 1;
    } else {
      break;
    }
  }
  if (speakers.length < expectedMinBeats) {
    throw new Error(`Expected >= ${expectedMinBeats} beats, got ${speakers.length}: ${JSON.stringify(speakers)}`);
  }
  return speakers;
}

async function assertZeroHudOverlap(page, label) {
  const check = await page.evaluate(() => {
    const left = document.querySelector(".hud-top-left")?.getBoundingClientRect();
    const right = document.querySelector(".hud-top-right")?.getBoundingClientRect();
    if (!left || !right) return { ok: false, reason: "Missing top bar" };
    const topOverlaps = !(left.right <= right.left || right.right <= left.left || left.bottom <= right.top || right.bottom <= left.top);
    const rightOverflow = right.right > window.innerWidth + 2;
    const leftOverflow = left.right > window.innerWidth + 2;
    return {
      ok: !topOverlaps && !rightOverflow && !leftOverflow,
      vw: window.innerWidth,
      left: { r: Math.round(left.right), b: Math.round(left.bottom) },
      right: { l: Math.round(right.left), r: Math.round(right.right), t: Math.round(right.top), b: Math.round(right.bottom) },
    };
  });
  if (!check.ok) throw new Error(`HUD overlap/overflow at ${label}: ${JSON.stringify(check)}`);
  console.log(`HUD_LAYOUT_PASS_${label}:`, JSON.stringify(check));
}

try {
  await waitForServer(url);
  context = await chromium.launchPersistentContext(profileDir, {
    executablePath,
    headless: true,
    viewport: { width: 1280, height: 720 },
  });
  const page = context.pages()[0] || (await context.newPage());

  const errors = [];
  let allowExpectedEnoden404 = false;
  let enoden404InterceptCount = 0;
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (allowExpectedEnoden404 && /404|Failed to load resource/i.test(txt)) return;
      errors.push(`console.error: ${txt}`);
    }
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__), { timeout: 20000 });
  await page.waitForSelector("#welcome-studio-modal", { timeout: 15000 });
  await page.waitForTimeout(240);

  // =========================================================================
  // 0. Welcome Studio Naming Card -> Automatic Chapter 1 (Opening the Shoji)!
  // =========================================================================
  await page.fill("#inp-studio-name", "Shonan Lantern Studio");
  await page.click("#btn-open-shoji");
  const ch1Speakers = await advanceMultiSpeakerCutscene(
    page,
    4,
    2,
    resolve(OUT_DIR, "01_chapter1_opening_shoji.png"),
  );
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(240);
  console.log("CHAPTER_1_PASS:", ch1Speakers.join(" -> "));

  // Verify Calm 5-Button Top-Right HUD + Utility Popover keyboard Escape/focus restore + Studio Guide!
  const calmHudCheck = await page.evaluate(() => {
    const topRightBtns = document.querySelectorAll(".hud-top-right > button, .hud-top-right > .hud-tools-wrap > button");
    const statsTxt = document.getElementById("hud-stats")?.textContent || "";
    const popoverHidden = document.getElementById("hud-tools-popover")?.hasAttribute("hidden") ?? false;
    return { topRightCount: topRightBtns.length, hidesRpOnDay1: !statsTxt.includes("RP"), popoverHidden };
  });
  if (calmHudCheck.topRightCount !== 5 || !calmHudCheck.hidesRpOnDay1 || !calmHudCheck.popoverHidden) {
    throw new Error(`Calm 5-button HUD check failed: ${JSON.stringify(calmHudCheck)}`);
  }
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(100);
  const popOpened = await page.evaluate(() => ({
    expanded: document.getElementById("btn-hud-tools")?.getAttribute("aria-expanded"),
    visible: !document.getElementById("hud-tools-popover")?.hasAttribute("hidden"),
  }));
  if (popOpened.expanded !== "true" || !popOpened.visible) {
    throw new Error(`Utility popover did not open cleanly: ${JSON.stringify(popOpened)}`);
  }
  // Escape closes popover and restores focus to #btn-hud-tools
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  const popClosedFocus = await page.evaluate(() => ({
    hidden: document.getElementById("hud-tools-popover")?.hasAttribute("hidden") ?? false,
    activeId: document.activeElement?.id || "",
  }));
  if (!popClosedFocus.hidden || popClosedFocus.activeId !== "btn-hud-tools") {
    throw new Error(`Utility popover Escape focus restore failed: ${JSON.stringify(popClosedFocus)}`);
  }
  // Shortcut M while #hud-tools-popover is open must auto-close popover so Escape closes #world-map-modal (not popover focus hijack!)
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(80);
  await page.keyboard.press("m");
  await page.waitForSelector("#world-map-modal", { timeout: 5000 });
  const shortcutClosePopCheck = await page.evaluate(() => ({
    popoverHidden: document.getElementById("hud-tools-popover")?.hasAttribute("hidden") ?? false,
    mapOpen: Boolean(document.getElementById("world-map-modal")),
  }));
  if (!shortcutClosePopCheck.popoverHidden || !shortcutClosePopCheck.mapOpen) {
    throw new Error(`Pressing M with tools popover open must close popover & open Map: ${JSON.stringify(shortcutClosePopCheck)}`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  const escAfterShortcut = await page.evaluate(() => ({
    mapClosed: !document.getElementById("world-map-modal"),
    activeId: document.activeElement?.id || "",
  }));
  if (!escAfterShortcut.mapClosed) {
    throw new Error(`Escape failed to close #world-map-modal opened via M while tools popover was open: ${JSON.stringify(escAfterShortcut)}`);
  }

  // Stacking check (desktop 1280x720): #hud-tools-popover must paint & click cleanly ABOVE open .studio-drawer!
  await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 4000 });
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(140);
  const desktopStackCheck = await page.evaluate(() => {
    const pop = document.getElementById("hud-tools-popover");
    const speedBtn = document.getElementById("btn-speed");
    const tourBtn = document.getElementById("btn-hud-tour");
    const hitInside = (el) => {
      if (!el || !pop) return false;
      const r = el.getBoundingClientRect();
      const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(topEl && pop.contains(topEl));
    };
    return {
      speedClickable: hitInside(speedBtn),
      tourClickable: hitInside(tourBtn),
    };
  });
  if (!desktopStackCheck.speedClickable || !desktopStackCheck.tourClickable) {
    throw new Error(`Desktop #hud-tools-popover occluded behind .studio-drawer: ${JSON.stringify(desktopStackCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "45_tools_popover_above_drawer.png") });
  await page.click("#btn-speed");
  await page.waitForTimeout(80);
  const speedAfterClick = await page.locator("#btn-speed").textContent();
  if (!speedAfterClick?.includes("2×")) {
    throw new Error(`Expected #btn-speed click above open drawer to switch to 2×, got: "${speedAfterClick}"`);
  }
  // Reset speed back to 1× and close popover + drawer
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setClockSpeed(1);
    window.__SV_DIORAMA__.hud.refreshChrome();
  });
  await page.click("#btn-hud-tools");
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(140);

  // Open Guide cleanly via Utility Popover!
  await page.click("#btn-hud-tools");
  await page.click("#btn-guide");
  await page.waitForSelector("#studio-guide-modal", { timeout: 5000 });
  const guideTxt = await page.locator("#studio-guide-modal").textContent();
  if (!guideTxt?.includes("How to Hit a 10/10") || !guideTxt?.includes("Field Notes")) {
    throw new Error("Studio Guide modal missing expected sections!");
  }
  await page.click("#btn-guide-done");
  await page.waitForTimeout(180);
  console.log("CALM_HUD_AND_STUDIO_GUIDE_PASS:", JSON.stringify({ ...calmHudCheck, popClosedFocus, shortcutClosePopCheck, escAfterShortcut, desktopStackCheck }));

  // =========================================================================
  // 1. ANIMATED MOTION DIFF PROOF ON ALL 5 SCENES (4 BOATS + ORGANIC SURF + 0px STATIC!)
  // =========================================================================
  await page.setViewportSize({ width: 640, height: 360 });
  await page.evaluate(() => {
    const hud = document.getElementById("hud-mount");
    if (hud) hud.style.visibility = "hidden";
    window.__SV_DIORAMA__.app.setCharactersPaused(true);
    window.__SV_DIORAMA__.app.setClockSpeed(0);
  });

  const motionScenes = [
    { slug: "tier1-seaside-studio", scene: "studio", tier: 1, weather: "breeze", mood: "morning" },
    { slug: "tier2-studio-loft", scene: "studio", tier: 2, weather: "breeze", mood: "afternoon" },
    { slug: "kamakura-town", scene: "town", tier: 1, weather: "breeze", mood: "afternoon" },
    { slug: "kamakura-shrine", scene: "shrine", tier: 1, weather: "breeze", mood: "morning" },
    { slug: "enoshima-expo", scene: "expo", tier: 1, weather: "breeze", mood: "afternoon" },
  ];

  for (const ms of motionScenes) {
    await page.evaluate(async (m) => {
      const { app } = window.__SV_DIORAMA__;
      await app.loadScene(m.scene, m.tier);
      app.setSeasonAndWeather("summer", m.weather);
      app.setMood(m.mood, true);
      app.setZoom(1.0);
    }, ms);
    await page.waitForTimeout(260);
    await page.screenshot({ path: resolve(MOTION_DIR, `${ms.slug}_t0.png`) });
    await page.waitForTimeout(900);
    await page.screenshot({ path: resolve(MOTION_DIR, `${ms.slug}_t1.png`) });
  }

  // 1b. GPU 4-SEASON VISUAL TRANSFORMATION PROOF (Spring / Summer / Fall / Winter on Tier 1 Studio!)
  await page.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    await app.loadScene("studio", 1);
    app.setMood("afternoon", true);
    app.setZoom(1.0);
  });
  for (const sid of ["spring", "summer", "fall", "winter"]) {
    await page.evaluate((s) => {
      const { app } = window.__SV_DIORAMA__;
      app.setSeasonPreview(s);
      app.setSeasonAndWeather(s, "breeze");
    }, sid);
    await page.waitForTimeout(260);
    await page.screenshot({ path: resolve(SEASONS_DIR, `season_${sid}.png`) });
  }
  await page.evaluate(() => window.__SV_DIORAMA__.app.setSeasonPreview(null));

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(async () => {
    const hud = document.getElementById("hud-mount");
    if (hud) hud.style.visibility = "";
    const { app, hud: h } = window.__SV_DIORAMA__;
    await app.loadScene("studio", 1);
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("morning", true);
    app.setCharactersPaused(false);
    app.setClockSpeed(1);
    h.refreshChrome();
  });
  await page.waitForTimeout(280);
  await assertZeroHudOverlap(page, "1280x720");

  // =========================================================================
  // 2. Recruit Mina -> Tactile Visual Theme/Genre Chip Pitch -> Mid-Build Spark -> Ship!
  // =========================================================================
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(180);
  await page.locator("button.action-btn", { hasText: "Recruit Mina" }).click();
  await page.waitForTimeout(260);

  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(200);
  // Click visual Theme & Genre chips!
  await page.locator('#pitch-topic-chips .pitch-chip[data-topic="gaming"]').click();
  await page.waitForTimeout(140);
  await page.locator('#pitch-type-chips .pitch-chip[data-type="course"]').click();
  await page.waitForTimeout(140);
  await page.fill("#inp-game-title", "Kamakura Cat Bakery");
  await page.waitForTimeout(200);
  if (!(await page.locator("img#pitch-box-preview.box-art-img").count())) {
    throw new Error("Expected live pixel Box-Art preview in Tactile Chip Pitch!");
  }
  // Verify Game #1 streamlined progressive pitch starts collapsed with #btn-start-dev comfortably above fold!
  const calmPitchFold = await page.evaluate(() => {
    const db = document.getElementById("drawer-body");
    if (db) db.scrollTop = 0;
    const adv = document.getElementById("pitch-advanced-details");
    const btn = document.getElementById("btn-start-dev")?.getBoundingClientRect();
    return {
      advOpenDefault: Boolean(adv?.hasAttribute("open")),
      top: btn ? Math.round(btn.top) : -1,
      bottom: btn ? Math.round(btn.bottom) : 9999,
      vh: window.innerHeight,
    };
  });
  if (calmPitchFold.advOpenDefault || calmPitchFold.bottom > calmPitchFold.vh) {
    throw new Error(`Streamlined Game #1 pitch should start collapsed & above fold: ${JSON.stringify(calmPitchFold)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "42_calm_day1_pitch_and_hud.png") });
  // Expand Fine-Tune Strategy & Box Art drawer, pick Custom Cartridge Shell (Enoden), Sticker (60FPS) & Craft Focus (Design)!
  await page.click("#pitch-advanced-summary");
  await page.waitForTimeout(140);
  await page.locator('.cart-shell-dot[data-shell="enoden"]').click();
  await page.locator('.cart-sticker-pill[data-sticker="fps60"]').click();
  await page.locator('#pitch-focus-pills .craft-focus-pill[data-focus="design"]').click();
  await page.waitForTimeout(120);

  // Verify Audience survives Theme re-render AND surfaces on collapsed summaryLine on Day 1
  // (Paid Launch Promo requires >= $50 cash and is verified below on Game #2 when cash > $50!)
  await page.selectOption("#sel-audience", "regulars");
  await page.waitForTimeout(100);
  // Click another Theme chip (forces full ctx.renderDrawer()) and switch back
  await page.locator('#pitch-topic-chips .pitch-chip[data-topic="cooking"]').click();
  await page.waitForTimeout(120);
  await page.locator('#pitch-topic-chips .pitch-chip[data-topic="gaming"]').click();
  await page.waitForTimeout(120);
  await page.fill("#inp-game-title", "Kamakura Cat Bakery");
  // Collapse Strategy & Box to verify summaryLine surfaces non-default Audience
  await page.click("#pitch-advanced-summary");
  await page.waitForTimeout(100);
  const audienceCheckDay1 = await page.evaluate(() => ({
    audienceVal: document.getElementById("sel-audience")?.value || "",
    collapsedSummary: document.querySelector(".pitch-advanced-meta")?.textContent?.trim() || "",
  }));
  if (
    audienceCheckDay1.audienceVal !== "regulars" ||
    !audienceCheckDay1.collapsedSummary.includes("Regulars")
  ) {
    throw new Error(`Day-1 Pitch Audience persistence/summary check failed: ${JSON.stringify(audienceCheckDay1)}`);
  }
  console.log("PITCH_AUDIENCE_DAY1_PERSISTENCE_PASS:", JSON.stringify(audienceCheckDay1));
  // Re-open Strategy & Box and reset Audience to default for consistent Game #1 walkthrough
  await page.click("#pitch-advanced-summary");
  await page.waitForTimeout(100);
  await page.selectOption("#sel-audience", "everyone");
  await page.waitForTimeout(120);
  const pitchFold = await page.evaluate(() => {
    const btn = document.getElementById("btn-start-dev")?.getBoundingClientRect();
    const boxImg = document.getElementById("pitch-box-preview")?.getAttribute("src") || "";
    const readinessTxt = document.getElementById("team-readiness-strip")?.textContent?.trim() || "";
    const focusPillsCount = document.querySelectorAll("#pitch-focus-pills .craft-focus-pill").length;
    const designPressed =
      document.querySelector('#pitch-focus-pills .craft-focus-pill[data-focus="design"]')?.getAttribute("aria-pressed") === "true";
    const metaTxt = document.querySelector(".pitch-advanced-meta")?.textContent?.trim() || "";
    return {
      calmBottom: 0,
      top: btn ? Math.round(btn.top) : -1,
      bottom: btn ? Math.round(btn.bottom) : 9999,
      vh: window.innerHeight,
      hasBoxArt: boxImg.startsWith("data:image/png"),
      readinessTxt,
      focusPillsCount,
      designPressed,
      metaTxt,
    };
  });
  if (!pitchFold.hasBoxArt || pitchFold.focusPillsCount !== 4 || !pitchFold.designPressed || !pitchFold.readinessTxt.includes("Des") || !pitchFold.metaTxt.includes("Design")) {
    throw new Error(`Expected 4 Craft Focus pills, summary update & Team Craft Readiness strip in Pitch: ${JSON.stringify(pitchFold)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "02_studio_boxart_pitch.png") });
  await page.screenshot({ path: resolve(OUT_DIR, "19_custom_cartridge_designer.png") });
  await page.screenshot({ path: resolve(OUT_DIR, "35_pitch_readiness_and_focus_pills.png") });
  console.log("PITCH_READINESS_AND_FOCUS_PILLS_PASS:", JSON.stringify({ calmPitchFold, ...pitchFold }));

  await page.click("#btn-start-dev");
  await page.waitForTimeout(240);
  // Verify Contextual Active Build Card starts calm with Producer Tactics collapsed, scrolled to top, and carrying chosen direction cues!
  const buildCardCheck = await page.evaluate(() => ({
    tacticsOpenDefault: Boolean(document.getElementById("build-tactics-details")?.hasAttribute("open")),
    hasPrimaryWorkBtn: Boolean(document.getElementById("btn-work-end-day")),
    endDayTopLabel: document.getElementById("btn-end-day")?.textContent?.trim() || "",
    drawerScrollTop: document.getElementById("drawer-body")?.scrollTop ?? -1,
    dirTags: [...document.querySelectorAll("#active-build-direction .build-dir-tag")].map((el) => el.textContent?.trim() || ""),
    focusLabel: document.getElementById("active-build-focus-label")?.textContent?.trim() || "",
  }));
  if (
    buildCardCheck.tacticsOpenDefault ||
    !buildCardCheck.hasPrimaryWorkBtn ||
    buildCardCheck.endDayTopLabel !== "Work & End Day" ||
    buildCardCheck.drawerScrollTop !== 0 ||
    !buildCardCheck.dirTags.some((t) => t.includes("Design-led") && t.includes("$49")) ||
    !buildCardCheck.dirTags.some((t) => t.includes("Start +1 Design")) ||
    !buildCardCheck.focusLabel.includes("Genre favors Design")
  ) {
    throw new Error(`Contextual Active Build Card check failed: ${JSON.stringify(buildCardCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "43_contextual_build_card.png") });
  // Verify chosen Craft Focus ("design") genuinely persisted into authoritative worker developing state!
  const workerFocusCheck = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    const dev = boot?.journey?.tycoon?.developing;
    return {
      developingId: dev?.id || null,
      focusId: dev?.focus?.id || null,
      focusStat: dev?.focus?.stat || null,
    };
  });
  if (!workerFocusCheck.developingId || workerFocusCheck.focusId !== "design") {
    throw new Error(`Expected chosen Craft Focus "design" to reach authoritative worker state, got: ${JSON.stringify(workerFocusCheck)}`);
  }
  console.log("AUTHORITATIVE_CRAFT_FOCUS_PASS:", JSON.stringify(workerFocusCheck));

  // Verify Mid-Build Creative Direction Spark Card + real harness action!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openMidBuildSparkCard(true));
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  await page.click("#dialogue-text");
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve(OUT_DIR, "13_midbuild_creative_spark.png") });
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(260);
  console.log("MIDBUILD_CREATIVE_SPARK_PASS");

  // Verify Playable Desk Bug-Swat mini-juice!
  const bugSwatRes = await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setProjectActive(true, 2, "even");
    const before = app.getActiveDeskBugCount();
    const swatted = app.swatFirstDeskBug();
    const after = app.getActiveDeskBugCount();
    return { before, swatted, after };
  });
  if (bugSwatRes.before < 2 || !bugSwatRes.swatted || bugSwatRes.after !== bugSwatRes.before - 1) {
    throw new Error(`Desk bug swat failed: ${JSON.stringify(bugSwatRes)}`);
  }
  console.log("DESK_BUG_SWAT_PASS:", JSON.stringify(bugSwatRes));

  // Verify 7-Day Kamakura Seasonal Timeline & Release Planner + Live Avatar Dock Status Tooltips!
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 4000 });
  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForSelector("#season-timeline-planner .planner-day", { timeout: 5000 });
  await page.evaluate(() => {
    document.getElementById("season-timeline-card")?.scrollIntoView({ block: "center" });
  });
  await page.hover('#avatar-dock .avatar-card[data-char-id="mira"]');
  await page.waitForTimeout(220);
  const timelineCheck = await page.evaluate(() => {
    const cells = [...document.querySelectorAll("#season-timeline-planner .planner-day")];
    const tooltips = [...document.querySelectorAll("#avatar-dock .avatar-card")].map((el) => ({
      char: el.getAttribute("data-char-id"),
      tip: el.getAttribute("data-status-tooltip") || "",
    }));
    return {
      dayCount: cells.length,
      hasToday: cells.some((c) => c.classList.contains("is-today")),
      hasLaunch: cells.some((c) => c.classList.contains("is-launch")),
      hint: document.getElementById("season-planner-hint")?.textContent?.trim() || "",
      tooltips,
    };
  });
  if (
    timelineCheck.dayCount !== 7 ||
    !timelineCheck.hasToday ||
    !timelineCheck.hasLaunch ||
    !timelineCheck.hint ||
    !timelineCheck.tooltips.some((t) => t.char === "mira" && t.tip.includes("Mina"))
  ) {
    throw new Error(`Seasonal Timeline & Avatar Tooltips check failed: ${JSON.stringify(timelineCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "38_seasonal_timeline_planner.png") });
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(140);
  console.log("SEASONAL_TIMELINE_AND_AVATAR_TOOLTIPS_PASS:", JSON.stringify(timelineCheck));

  // Advance days & ship Game #1
  for (let i = 0; i < 6; i++) {
    if (await page.locator("#btn-ship-release").count()) break;
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(240);
    // Dismiss any auto-triggered mid-build spark card cleanly
    if (await page.locator("#portrait-dialogue.open").count()) {
      // Pick Choice B (non-scope-extending focus choice) so devDaysRequired stays 2 for the exact Summer-1 rollover check
      await page.locator(".dialogue-actions button").last().click();
      await page.waitForTimeout(180);
    }
  }

  // Squash any remaining bugs cleanly so Game #1 ships with 0 bugs (earning Spring Debut Craft!)
  const fixBtn = page.locator("#btn-squash-bugs");
  if ((await fixBtn.count()) > 0 && !(await fixBtn.first().isDisabled())) {
    await fixBtn.first().click();
    await page.waitForTimeout(180);
    const armedCheck = await page.evaluate(() => ({
      endDayTxt: document.getElementById("btn-end-day")?.textContent?.trim() || "",
      cardFixDayTxt: document.getElementById("btn-work-end-day")?.textContent?.trim() || "",
      shipAnywayTxt: document.getElementById("btn-ship-release")?.textContent?.trim() || "",
      cueLabel: window.__SV_DIORAMA__.app.getActiveWorldCue()?.label || null,
    }));
    if (armedCheck.endDayTxt !== "Fix & End Day" || !armedCheck.cardFixDayTxt.includes("Run Bug-Squash Pass") || !armedCheck.shipAnywayTxt.includes("Ship Now Anyway") || armedCheck.cueLabel !== "Fix Today") {
      throw new Error(`Expected honest armed bug-squash cues on ready build, got: ${JSON.stringify(armedCheck)}`);
    }
    await page.click("#btn-work-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    const ledgerProgress = await page.evaluate(() =>
      document.querySelector("#day-ledger-modal .ledger-row")?.textContent?.replace(/\s+/g, " ").trim() || "",
    );
    if (!ledgerProgress.includes("Squashed") || !ledgerProgress.includes("Clean & READY TO SHIP")) {
      throw new Error(`Expected Day Ledger to confirm squashed bugs on ready build, got: ${ledgerProgress}`);
    }
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(240);
    if (await page.locator("#portrait-dialogue.open").count()) {
      // Pick Choice B (non-scope-extending focus choice) so devDaysRequired stays 2 for the exact Summer-1 rollover check
      await page.locator(".dialogue-actions button").last().click();
      await page.waitForTimeout(180);
    }
  }

  // Verify Live Active-Build HUD Pill (bottom-right) & Pre-Launch DEV BUILD CRT Playtest!
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(220);
  const buildPillCheck = await page.evaluate(() => {
    const el = document.getElementById("active-build-pill");
    const rect = el?.getBoundingClientRect();
    return {
      visible: el?.classList.contains("visible") ?? false,
      ready: el?.classList.contains("ready") ?? false,
      hasShipBtn: Boolean(document.getElementById("btn-pill-ship")),
      text: el?.textContent?.replace(/\s+/g, " ").trim() || "",
      w: Math.round(rect?.width ?? 0),
    };
  });
  if (!buildPillCheck.visible || !buildPillCheck.ready || !buildPillCheck.hasShipBtn || !buildPillCheck.text.includes("Polish")) {
    throw new Error(`Active-Build HUD Pill check failed: ${JSON.stringify(buildPillCheck)}`);
  }
  await page.click("#btn-studio");
  await page.waitForSelector("#btn-playtest-dev-crt", { timeout: 5000 });
  await page.click("#btn-playtest-dev-crt");
  await page.waitForSelector("#crt-dev-stamp", { timeout: 5000 });
  await page.keyboard.press("Space");
  await page.waitForTimeout(160);
  await page.click("#btn-crt-action");
  await page.waitForTimeout(180);
  const devCrtCheck = await page.evaluate(() => ({
    stamp: document.getElementById("crt-dev-stamp")?.textContent?.trim() || "",
    score: window.__SV_DIORAMA__.hud.crt.getScore(),
  }));
  if (!devCrtCheck.stamp.includes("DEV BUILD") || devCrtCheck.score < 20) {
    throw new Error(`Pre-Launch DEV BUILD CRT check failed: ${JSON.stringify(devCrtCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "29_active_build_pill_and_crt_dev.png") });
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(180);
  const devReactionToast = await page.locator("#hud-toast").textContent();
  if (!devReactionToast || !devReactionToast.includes("CRT")) {
    throw new Error(`Expected dev playtest reaction toast after closing DEV BUILD CRT, got: ${devReactionToast}`);
  }
  console.log("ACTIVE_BUILD_PILL_AND_DEV_CRT_PASS:", JSON.stringify({ buildPillReady: buildPillCheck.ready, devCrt: devCrtCheck }));

  await page.click("#btn-studio");
  await page.waitForSelector("#btn-ship-release", { timeout: 5000 });
  await page.click("#btn-ship-release");
  await page.waitForSelector("#review-ceremony-modal", { timeout: 8000 });
  await page.waitForTimeout(1900);
  const pmCheck = await page.evaluate(() => {
    const pm = document.getElementById("review-postmortem");
    const activeId = document.activeElement?.id || null;
    return {
      pills: pm ? pm.querySelectorAll(".postmortem-pill").length : 0,
      tip: pm?.querySelector(".postmortem-tip")?.textContent?.trim() || "",
      activeId,
    };
  });
  if (pmCheck.pills !== 4 || !pmCheck.tip.includes("Mina's Studio Note") || pmCheck.activeId !== "btn-ceremony-continue") {
    throw new Error(`Expected 4 Post-Mortem Craft Pills, Mina's Studio Note, and focused #btn-ceremony-continue, got: ${JSON.stringify(pmCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "34_review_postmortem_and_crt_medals.png") });
  console.log("LAUNCH_POSTMORTEM_PASS:", JSON.stringify(pmCheck));
  await page.click("#btn-ceremony-continue");
  await page.waitForTimeout(280);
  const liveCelebrationCheck = await page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    const bubbleNodes = app?.bubbles?.layer?.children ?? [];
    const bubbles = bubbleNodes.length;
    const bubbleRects = bubbleNodes.map((node) => {
      const b = node.getBounds();
      const txtChild = node.children?.find((c) => typeof c.text === "string");
      return { text: txtChild?.text ?? "", x: b.x, y: b.y, right: b.x + b.width, bottom: b.y + b.height };
    });
    const launchedRect = bubbleRects.find((r) => r.text === "LAUNCHED!");
    const shippedRect = bubbleRects.find((r) => r.text.includes("shipped") || r.text.includes("Shipped"));
    const celebrationBubbleOverlap = Boolean(
      launchedRect &&
      shippedRect &&
      launchedRect.x < shippedRect.right &&
      launchedRect.right > shippedRect.x &&
      launchedRect.y < shippedRect.bottom &&
      launchedRect.bottom > shippedRect.y,
    );
    const haru = app?.npcs?.get?.("haru");
    return {
      bunting: app.isLaunchDayBuntingVisible(),
      launchShowcase: app.getLaunchShowcaseState(),
      bubbles,
      launchedRect,
      shippedRect,
      celebrationBubbleOverlap,
      haruBarkVisible: Boolean(haru?.barkBox?.visible),
    };
  });
  if (
    !liveCelebrationCheck.bunting ||
    !liveCelebrationCheck.launchShowcase?.verandaBox ||
    !liveCelebrationCheck.launchShowcase?.monitorTopicId ||
    liveCelebrationCheck.bubbles <= 0 ||
    !liveCelebrationCheck.launchedRect ||
    !liveCelebrationCheck.shippedRect ||
    liveCelebrationCheck.celebrationBubbleOverlap ||
    !liveCelebrationCheck.haruBarkVisible
  ) {
    throw new Error(`Expected live post-ceremony studio celebration (bunting + veranda box + demo monitor + non-overlapping bubbles + Haru cheer), got: ${JSON.stringify(liveCelebrationCheck)}`);
  }

  // Verify Direct Studio-World Entry to Playable CRT (Physical Veranda Cartridge 1-Click + Veranda Station Haru Matcha/CRT)!
  const verandaCartridgePt = await page.evaluate(() => {
    const canvas = document.querySelector("#stage-mount canvas");
    const rect = canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / 640, rect.height / 360);
    const offX = (rect.width - 640 * scale) / 2;
    const offY = (rect.height - 360 * scale) / 2;
    return {
      cartX: Math.round(rect.left + offX + 293.5 * scale),
      cartY: Math.round(rect.top + offY + 238 * scale),
      pinX: Math.round(rect.left + offX + 274 * scale),
      pinY: Math.round(rect.top + offY + 228 * scale),
      expectedTitle: window.__SV_DIORAMA__.app.getLaunchShowcaseState().launchTitle || "",
    };
  });
  await page.mouse.click(verandaCartridgePt.cartX, verandaCartridgePt.cartY);
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  await page.waitForTimeout(120);
  const directCrtCheck = await page.evaluate(() => ({
    title: document.querySelector(".crt-title")?.textContent?.trim() || "",
    activeElId: document.activeElement?.id || "",
  }));
  if (directCrtCheck.title !== verandaCartridgePt.expectedTitle || directCrtCheck.activeElId !== "btn-crt-action") {
    throw new Error(`Direct veranda cartridge CRT check failed: ${JSON.stringify({ verandaCartridgePt, directCrtCheck })}`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(160);
  // Click adjacent Veranda Tea Table pin and confirm Matcha stays available alongside contextual Play CRT!
  await page.mouse.click(verandaCartridgePt.pinX, verandaCartridgePt.pinY);
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  const haruVerandaCheck = await page.evaluate(() => {
    const btns = [...document.querySelectorAll("#dialogue-actions button")].map((b) => b.textContent?.trim() || "");
    return {
      btns,
      hasMatcha: btns.some((t) => t.includes("Whisk Studio Matcha")),
      hasPlayCrt: btns.some((t) => t.includes("Play") && t.includes("CRT")),
    };
  });
  if (!haruVerandaCheck.hasMatcha || !haruVerandaCheck.hasPlayCrt) {
    throw new Error(`Expected Haru veranda dialogue to expose both Matcha and Play CRT during Launch Week: ${JSON.stringify(haruVerandaCheck)}`);
  }
  await page.click('#dialogue-actions button:has-text("CRT")');
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  await page.waitForTimeout(100);
  const haruCrtTitle = await page.locator(".crt-title").textContent();
  if ((haruCrtTitle || "").trim() !== verandaCartridgePt.expectedTitle) {
    throw new Error(`Expected Haru CRT action to open "${verandaCartridgePt.expectedTitle}", got "${haruCrtTitle}"`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(160);
  console.log("VERANDA_LAUNCH_CRT_ENTRY_PASS:", JSON.stringify({ expectedTitle: verandaCartridgePt.expectedTitle, directCrtCheck, haruVerandaCheck }));

  // Verify Launch Sales Ticker contextual navigation: keyboard focus + Enter lands directly on the exact visible
  // selling release card in Released Games Shelf, and Escape returns focus cleanly to #launch-ticker!
  const tickerNavCheck = await page.evaluate(() => {
    const el = document.getElementById("launch-ticker");
    el?.focus();
    return {
      visible: el?.classList.contains("visible") ?? false,
      role: el?.getAttribute("role"),
      tabIndex: el?.tabIndex ?? -1,
      productId: el?.dataset?.productId ?? null,
      focused: document.activeElement?.id === "launch-ticker",
    };
  });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(360);
  const tickerLanding = await page.evaluate((pid) => {
    const body = document.getElementById("drawer-body");
    const br = body?.getBoundingClientRect();
    const card = [...document.querySelectorAll("#drawer-body .card[data-product-id]")].find((c) => c.dataset.productId === pid);
    const cr = card?.getBoundingClientRect();
    const crtBtn = card ? [...card.querySelectorAll("button")].find((b) => (b.textContent || "").includes("Play on CRT")) : null;
    const crtRect = crtBtn?.getBoundingClientRect();
    return {
      drawerOpen: document.querySelector(".studio-drawer")?.classList.contains("open") ?? false,
      scrollTop: Math.round(body?.scrollTop ?? 0),
      cardFound: Boolean(card),
      cardVisible: Boolean(br && cr && cr.top >= br.top - 4 && cr.bottom <= br.bottom + 4),
      crtBtnVisible: Boolean(br && crtRect && crtRect.top >= br.top - 4 && crtRect.bottom <= br.bottom + 4),
      highlighted: Boolean(card?.classList.contains("shelf-card-highlight")),
      focusedOnCard: Boolean(card && document.activeElement === card),
    };
  }, tickerNavCheck.productId);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(180);
  const tickerEscFocus = await page.evaluate(() => ({
    drawerOpen: document.querySelector(".studio-drawer")?.classList.contains("open") ?? false,
    activeElId: document.activeElement?.id || "",
  }));
  if (
    !tickerNavCheck.visible ||
    tickerNavCheck.role !== "button" ||
    tickerNavCheck.tabIndex !== 0 ||
    !tickerNavCheck.productId ||
    !tickerNavCheck.focused ||
    !tickerLanding.drawerOpen ||
    !tickerLanding.cardFound ||
    !tickerLanding.cardVisible ||
    !tickerLanding.crtBtnVisible ||
    !tickerLanding.highlighted ||
    !tickerLanding.focusedOnCard ||
    tickerEscFocus.drawerOpen ||
    tickerEscFocus.activeElId !== "launch-ticker"
  ) {
    throw new Error(`Launch ticker contextual navigation check failed: ${JSON.stringify({ tickerNavCheck, tickerLanding, tickerEscFocus })}`);
  }
  console.log("LAUNCH_TICKER_CONTEXTUAL_SCROLL_PASS:", JSON.stringify({ tickerNavCheck, tickerLanding, tickerEscFocus }));

  // Verify Calm Post-Launch Breathing Room: NO modal hijack right after Review Ceremony,
  // and #btn-story-journal pulses cleanly with @keyframes gentle-pulse (suppressed under Calm Motion)!
  const postLaunchCheck = await page.evaluate(() => {
    const pill = document.getElementById("btn-story-journal");
    const livingAnim = pill ? getComputedStyle(pill).animationName : "";
    window.__SV_DIORAMA__.app.setCalmMotion(true);
    const calmAnim = pill ? getComputedStyle(pill).animationName : "";
    window.__SV_DIORAMA__.app.setCalmMotion(false);
    return {
      dialogueHijacked: Boolean(document.querySelector("#portrait-dialogue.open")),
      pendingClass: pill?.classList.contains("story-pending") ?? false,
      pillTxt: pill?.textContent?.trim() || "",
      livingAnim,
      calmAnim,
    };
  });
  if (
    postLaunchCheck.dialogueHijacked ||
    !postLaunchCheck.pendingClass ||
    !postLaunchCheck.pillTxt.includes("Ch. 2") ||
    postLaunchCheck.livingAnim !== "gentle-pulse" ||
    postLaunchCheck.calmAnim !== "none"
  ) {
    throw new Error(`Post-launch lossless Chapter 2 deferral / gentle-pulse check failed: ${JSON.stringify(postLaunchCheck)}`);
  }
  console.log("GENTLE_PULSE_AND_CALM_MOTION_PASS:", JSON.stringify(postLaunchCheck));
  // Click pulsing 📖 Ch. 2 • pill to play Chapter 2 (Coastal Rivalry Choice) cleanly!
  await page.click("#btn-story-journal");
  const ch2Speakers = await advanceMultiSpeakerCutscene(
    page,
    4,
    3,
    resolve(OUT_DIR, "03_chapter2_coastal_rivalry.png"),
  );
  await page.locator(".dialogue-actions button", { hasText: "Accept Friendly Challenge" }).click();
  await page.waitForTimeout(200);
  await advanceMultiSpeakerCutscene(page, 3);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(240);
  console.log("CHAPTER_2_PASS:", ch2Speakers.join(" -> "));

  // Verify Launch-Day Celebration Bunting + Launch Week Fan Review Ticker + Positive Daily Sales Celebration + Seamless Ledger -> Gazette!
  const buntingActive = await page.evaluate(() => window.__SV_DIORAMA__.app.isLaunchDayBuntingVisible());
  if (!buntingActive) {
    throw new Error("Expected Launch-Day Celebration Bunting on studio doorway during Launch Week!");
  }
  const fanQuoteTxt = await page.locator("#ticker-fan-quote").textContent();
  if (!fanQuoteTxt || !fanQuoteTxt.includes("@")) {
    throw new Error(`Expected Launch Week Fan Review Ticker quote, got: ${fanQuoteTxt}`);
  }
  // End release day (Day 6 -> Day 7) and verify Day Ledger Escape dismiss runs required wake checks ONCE & restores focus!
  const wakeCountBeforeEsc = await page.evaluate(() => window.__SV_DIORAMA__.hud.getPostWakeExecutions().length);
  await page.focus("#btn-end-day");
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.waitForTimeout(140);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("day-ledger-modal"), { timeout: 5000 });
  await page.waitForTimeout(320);
  const escWakeCheck = await page.evaluate((prevLen) => {
    const execs = window.__SV_DIORAMA__.hud.getPostWakeExecutions();
    return {
      ledgerStillOpen: Boolean(document.getElementById("day-ledger-modal")),
      activeElId: document.activeElement?.id || "",
      addedCount: execs.length - prevLen,
      latest: execs[execs.length - 1] || null,
      toast: document.getElementById("hud-toast")?.textContent?.trim() || "",
    };
  }, wakeCountBeforeEsc);
  if (
    escWakeCheck.ledgerStillOpen ||
    escWakeCheck.activeElId !== "btn-end-day" ||
    escWakeCheck.addedCount !== 1 ||
    escWakeCheck.latest?.day !== 7 ||
    !escWakeCheck.toast.includes("Day 7 begins")
  ) {
    throw new Error(`Day Ledger Escape wake check failed: ${JSON.stringify(escWakeCheck)}`);
  }
  console.log("DAY_LEDGER_ESCAPE_WAKE_PASS:", JSON.stringify(escWakeCheck));
  if (await page.locator("#portrait-dialogue.open").count()) {
    await page.locator(".dialogue-actions button").first().click();
    await page.waitForTimeout(180);
  }
  // Now End Day 7 -> Day 8 to book real positive Day 2 tail sales!
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.waitForTimeout(220);
  const ledgerCheck = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("#day-ledger-modal .ledger-row")].map((r) => r.textContent?.trim() || "");
    const cashRow = rows.find((r) => r.includes("Daily Sales")) || "";
    const m = cashRow.match(/\+\$([0-9,]+)/);
    const positiveDollars = m ? Number(m[1].replace(/,/g, "")) : 0;
    return {
      highlights: document.getElementById("ledger-highlights")?.textContent?.trim() || "",
      hasGazetteBtn: Boolean(document.getElementById("btn-ledger-gazette")),
      cashRow,
      positiveDollars,
    };
  });
  if (!ledgerCheck.highlights.includes("Launch Week") || !ledgerCheck.hasGazetteBtn || ledgerCheck.positiveDollars <= 0) {
    throw new Error(`Expected Launch Week Highlights, positive Day-2 sales & Wake-Up-and-Read-Gazette CTA on Day Ledger: ${JSON.stringify(ledgerCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "36_launch_day_bunting_and_ledger.png") });
  // Seamless 1-click Sleep Ledger -> Morning Gazette + positive daily-sales burst + multi-key shortcut suppression + post-wake parity!
  await page.click("#btn-ledger-gazette");
  await page.waitForSelector("#morning-gazette-modal", { timeout: 5000 });
  await page.waitForTimeout(180);
  const gazetteTrendText = await page.evaluate(() => document.querySelector("#morning-gazette-modal .gazette-trend-bar")?.textContent?.trim() || "");
  if (!gazetteTrendText || gazetteTrendText.includes("[object Object]") || gazetteTrendText.includes("undefined")) {
    throw new Error(`Invalid Day-2 Gazette trend bar text: ${JSON.stringify(gazetteTrendText)}`);
  }
  const salesBurst = await page.evaluate(() => window.__SV_DIORAMA__.app.getDailySalesCelebrationStats());
  if (salesBurst.count < 1 || salesBurst.lastCents <= 0) {
    throw new Error(`Expected positive daily-sales celebration to trigger on wake, got: ${JSON.stringify(salesBurst)}`);
  }
  // Focus the dialog surface (tabindex="-1") so native Space-on-button click doesn't trigger a modal CTA,
  // then press global hotkeys (1, g, m, p, Space) and assert every single one is suppressed!
  const speedBefore = await page.evaluate(() => {
    document.getElementById("morning-gazette-modal")?.focus();
    return window.__SV_DIORAMA__.app.getClockSpeed();
  });
  for (const key of ["1", "g", "m", "p", "Space"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(60);
  }
  const suppressionCheck = await page.evaluate(() => ({
    gazetteStillOpen: Boolean(document.getElementById("morning-gazette-modal")),
    drawerOpened: document.getElementById("studio-drawer")?.classList.contains("open") ?? false,
    worldMapOpened: Boolean(document.getElementById("world-map-modal")),
    photoModeOn: document.getElementById("hud-layer")?.classList.contains("photo-mode") ?? false,
    speedAfter: window.__SV_DIORAMA__.app.getClockSpeed(),
  }));
  if (
    !suppressionCheck.gazetteStillOpen ||
    suppressionCheck.drawerOpened ||
    suppressionCheck.worldMapOpened ||
    suppressionCheck.photoModeOn ||
    suppressionCheck.speedAfter !== speedBefore
  ) {
    throw new Error(`Browser shortcut suppression failed while Gazette open: ${JSON.stringify({ speedBefore, ...suppressionCheck })}`);
  }
  await page.click("#btn-gazette-done");
  await page.waitForTimeout(320);
  const postWakeToast = await page.locator("#hud-toast").textContent();
  if (!postWakeToast || !postWakeToast.includes("begins at")) {
    throw new Error(`Expected post-wake lifecycle toast after closing Gazette, got: ${postWakeToast}`);
  }
  console.log("LAUNCH_DAY_BUNTING_SALES_AND_LEDGER_GAZETTE_PASS:", JSON.stringify({ buntingActive, salesBurst, positiveDollars: ledgerCheck.positiveDollars, suppressionCheck, postWakeToast }));

  // =========================================================================
  // 2b. PLAYABLE 16-BIT RETRO CRT MINI-PREVIEW (Animated Canvas + Space/Click Score!)
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCrtPlaytest());
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  await page.waitForTimeout(220);
  const crtFrame0 = await page.evaluate(() => document.getElementById("crt-demo-canvas").toDataURL());
  await page.waitForTimeout(350);
  const crtFrame1 = await page.evaluate(() => document.getElementById("crt-demo-canvas").toDataURL());
  if (crtFrame0 === crtFrame1) {
    throw new Error("Expected live animated pixel frames on #crt-demo-canvas!");
  }
  await page.keyboard.press("Space");
  await page.waitForTimeout(160);
  await page.click("#btn-crt-action");
  await page.waitForTimeout(180);
  await page.click("#btn-crt-action");
  await page.waitForTimeout(180);
  const crtScores = await page.evaluate(() => ({
    score: window.__SV_DIORAMA__.hud.crt.getScore(),
    hiScore: window.__SV_DIORAMA__.hud.crt.getHighScore(),
    scoreTxt: document.getElementById("crt-score-val")?.textContent || "",
    medalBadge: document.getElementById("crt-medal-badge")?.textContent?.trim() || "",
    medalTier: window.__SV_DIORAMA__.hud.crt.getMedalTier()?.id || null,
  }));
  if (crtScores.score < 30 || crtScores.hiScore < 30 || !crtScores.medalTier) {
    throw new Error(`Expected playable CRT score >= 30 & Arcade Medal Tier after Space + clicks, got: ${JSON.stringify(crtScores)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "16_playable_crt_preview.png") });
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(180);
  console.log("PLAYABLE_CRT_PREVIEW_AND_MEDALS_PASS:", JSON.stringify(crtScores));

  // =========================================================================
  // 2c. ANNUAL KAMAKURA GOLDEN CARTRIDGE AWARDS CEREMONY (Honest Bracket + ARIA)!
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openAwardsCeremony());
  await page.waitForSelector("#awards-ceremony-modal", { timeout: 5000 });
  await page.waitForTimeout(1150); // wait for drumroll -> Golden Envelope reveal & confetti!
  const awardCheck = await page.evaluate(() => {
    const modal = document.getElementById("awards-ceremony-modal");
    const parseScore = (sel) => {
      const m = document.querySelector(sel)?.textContent?.match(/(\d+)\s*\/\s*10/);
      return m ? Number(m[1]) : 0;
    };
    const pScore = parseScore("#nominee-player .badge");
    const mScore = parseScore("#nominee-mei .badge");
    const kScore = parseScore("#nominee-kurogane .badge");
    const revealed = Boolean(document.querySelector("#awards-winner-reveal.revealed"));
    const playerWon = document.getElementById("nominee-player")?.classList.contains("winner") ?? false;
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      revealed,
      pScore,
      mScore,
      kScore,
      playerWon,
    };
  });
  if (!awardCheck.revealed || awardCheck.role !== "dialog" || awardCheck.ariaModal !== "true") {
    throw new Error(`Awards ceremony ARIA/reveal failed: ${JSON.stringify(awardCheck)}`);
  }
  if (awardCheck.playerWon && (awardCheck.pScore <= awardCheck.mScore || awardCheck.pScore <= awardCheck.kScore)) {
    throw new Error(`Awards bracket dishonesty detected: ${JSON.stringify(awardCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "17_golden_cartridge_awards.png") });
  await page.click("#btn-awards-done");
  await page.waitForTimeout(220);
  console.log("GOLDEN_CARTRIDGE_AWARDS_HONEST_PASS:", JSON.stringify(awardCheck));

  // Bespoke 2-Heart Multi-Speaker Cutscene + Walk-Off Portal
  await page.evaluate(() => {
    const map = JSON.parse(localStorage.getItem("sv_kamakura_hearts_v1") || "{}");
    map.mira = { hearts: 2, lastTalkDay: 0, talkCount: 4 };
    localStorage.setItem("sv_kamakura_hearts_v1", JSON.stringify(map));
    window.__SV_DIORAMA__.hud.openCharacterDialogue("mira");
  });
  await advanceMultiSpeakerCutscene(page, 3, 1, resolve(OUT_DIR, "11_heart_cutscene_mina.png"));
  await page.locator(".dialogue-actions button").last().click();
  await page.waitForTimeout(200);

  const portalLabel = await page.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    app.setCharactersPaused(true);
    app.moveFounderTo(602, 250, true);
    await new Promise((r) => setTimeout(r, 220));
    const lbl = app.getActivePortalLabel();
    app.moveFounderTo(372, 232, true);
    app.setCharactersPaused(false);
    return lbl;
  });
  if (!portalLabel || !portalLabel.includes("Kamakura Coastal Lane")) {
    throw new Error(`Expected walk-off portal prompt, got: ${portalLabel}`);
  }
  console.log("WALK_OFF_PORTAL_PASS:", portalLabel);

  // Verify Post-Launch Investment Tradeoffs: Mikan beacon is optional (not mandatory),
  // Team tab surfaces Theo's real stats & +$100/season salary + Training dev-shift tradeoff,
  // Studio tab shows $0/season, and buying standing_desk immediately updates Pitch Readiness Des 5 -> 7!
  const preMikanSignal = await page.evaluate(() => ({
    cue: window.__SV_DIORAMA__.app.getActiveWorldCue(),
    goalText: document.getElementById("hud-goal-text")?.textContent?.trim() || "",
    goalAction: document.getElementById("hud-goal-btn")?.dataset?.goalAction || "",
  }));
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 4000 });
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(160);
  const teamTradeoffCheck = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("#drawer-body .card")].map((c) => c.textContent?.replace(/\s+/g, " ").trim() || "");
    const theoCard = cards.find((t) => t.includes("Recruit Theo")) || "";
    const minaCard = cards.find((t) => t.includes("Mina") && t.includes("Lead Game Designer")) || "";
    return { theoCard, minaCard };
  });
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForTimeout(180);
  const mikanZeroPayroll = await page.evaluate(() => {
    const btn = document.querySelector('button[data-upgrade-id="standing_desk"]');
    return Boolean(btn?.closest(".card")?.textContent?.includes("$0/season"));
  });
  await page.locator('button[data-upgrade-id="standing_desk"]').click();
  await page.waitForTimeout(240);
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(160);
  const postMikanReadiness = await page.evaluate(() => document.getElementById("team-readiness-strip")?.textContent?.replace(/\s+/g, " ").trim() || "");
  if (
    !preMikanSignal.cue?.optional ||
    preMikanSignal.cue?.label !== "Adopt Mikan?" ||
    preMikanSignal.goalAction !== "projects" ||
    !teamTradeoffCheck.theoCard.includes("Des 1") ||
    !teamTradeoffCheck.theoCard.includes("Code 2") ||
    !teamTradeoffCheck.theoCard.includes("Hype 3") ||
    !teamTradeoffCheck.theoCard.includes("+$100/season") ||
    !teamTradeoffCheck.minaCard.includes("using today's dev shift") ||
    !mikanZeroPayroll ||
    !postMikanReadiness.includes("Des 7")
  ) {
    throw new Error(`Post-launch investment tradeoff check failed: ${JSON.stringify({ preMikanSignal, teamTradeoffCheck, mikanZeroPayroll, postMikanReadiness })}`);
  }
  console.log("POST_LAUNCH_INVESTMENTS_TRADEOFF_PASS:", JSON.stringify({ cue: preMikanSignal.cue, goalText: preMikanSignal.goalText, postMikanReadiness }));
  await page.click("#btn-drawer-close");

  // =========================================================================
  // 3. Kamakura Coastal Lane -> Collision-Free 2-NPC Banter + Aoi's Niboshi Treats!
  // =========================================================================
  await page.click("#btn-map");
  await page.waitForSelector("#world-map-modal", { timeout: 5000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT_DIR, "12_world_map_live_npcs.png") });
  await page.locator('.btn-travel-scene[data-scene="town"]').click();
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setMood("afternoon", true);
    app.moveFounderTo(320, 266, true);
    app.triggerWorldBanterNow(true);
  });
  await page.waitForTimeout(280);
  await page.screenshot({ path: resolve(OUT_DIR, "04_kamakura_coastal_lane_banter.png") });

  // Verify Kamakura Coastal Lane wooden pier walk-off portal reaches Enoshima Lantern Pier!
  const townPierPortalLbl = await page.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    await new Promise((r) => setTimeout(r, 950));
    app.setCharactersPaused(true);
    app.moveFounderTo(206, 256, true);
    await new Promise((r) => setTimeout(r, 180));
    const lbl = app.getActivePortalLabel();
    app.moveFounderTo(320, 266, true);
    app.setCharactersPaused(false);
    return lbl;
  });
  if (!townPierPortalLbl || !townPierPortalLbl.includes("Enoshima Lantern Pier")) {
    throw new Error(`Expected town-to-expo wooden pier portal prompt, got: ${townPierPortalLbl}`);
  }

  // Pick up Dried Niboshi Cat Treats + Claim Regional Gift (Uji Matcha) at Aoi's Game Shop!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openGameShop());
  await page.waitForSelector("#game-shop-modal", { timeout: 5000 });
  const giftCardsCount = await page.locator("#gift-stall-grid .gift-stall-card").count();
  if (giftCardsCount !== 5) throw new Error(`Expected 5 regional gifts at Kamakura Gift Stall, got ${giftCardsCount}`);
  await page.locator('.btn-claim-gift[data-gift-id="uji_matcha"]').click();
  await page.waitForTimeout(200);
  // Pull free Daily Retro Dev Capsule trivia from Aoi's counter gachapon!
  await page.click("#btn-pull-dev-capsule");
  await page.waitForTimeout(200);
  const capsuleCheck = await page.evaluate(() => ({
    countTxt: document.getElementById("dev-capsule-count")?.textContent?.trim() || "",
    copyTxt: document.getElementById("dev-capsule-copy")?.textContent?.trim() || "",
    btnDisabled: Boolean(document.getElementById("btn-pull-dev-capsule")?.hasAttribute("disabled")),
    btnTxt: document.getElementById("btn-pull-dev-capsule")?.textContent?.trim() || "",
  }));
  if (
    !capsuleCheck.countTxt.includes("1 / 12") ||
    !capsuleCheck.btnDisabled ||
    !capsuleCheck.btnTxt.includes("Pulled Today") ||
    capsuleCheck.copyTxt.length < 20
  ) {
    throw new Error(`Daily Retro Dev Capsule check failed: ${JSON.stringify(capsuleCheck)}`);
  }
  await page.click("#btn-get-niboshi");
  await page.waitForTimeout(220);
  const niboshiOk = await page.evaluate(() => Boolean(JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").niboshiTreatsOwned));
  if (!niboshiOk) throw new Error("Expected Niboshi cat treats to persist!");
  console.log("NIBOSHI_GIFT_STALL_AND_DEV_CAPSULE_PASS:", JSON.stringify(capsuleCheck));

  // Stardew-style Regional Gifting -> Loved (♥♥) reaction with Haru in Coastal Lane!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCharacterDialogue("haru"));
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  await page.click("#dialogue-text");
  await page.locator(".dialogue-actions button", { hasText: "Give Gift" }).click();
  await page.waitForTimeout(180);
  await page.locator(".dialogue-actions button", { hasText: "First-Flush Uji Matcha" }).click();
  await page.waitForTimeout(220);
  await page.click("#dialogue-text");
  await page.waitForTimeout(180);
  const giftBanner = await page.locator("#dialogue-chapter-banner").textContent();
  if (!giftBanner || !giftBanner.includes("LOVED GIFT")) {
    throw new Error(`Expected LOVED GIFT reaction from Haru for Uji Matcha, got: ${giftBanner}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "18_regional_gift_reaction.png") });
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(220);
  console.log("REGIONAL_GIFT_LOVED_PASS:", giftBanner);

  // =========================================================================
  // 4. Bamboo Hill Shrine -> Koi + Discover Field Note (`fn_shrine_koi`) -> 💡 Rumor on 10x6 Matrix!
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("shrine"));
  await page.waitForTimeout(600);
  // Ring Bamboo Hill Shrine cedar bell & verify golden pixel acoustic ripples!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openShrineModal());
  await page.waitForSelector("#btn-ring-bell", { timeout: 5000 });
  await page.click("#btn-ring-bell");
  await page.waitForTimeout(140);
  const shrineBellRipple = await page.evaluate(() => window.__SV_DIORAMA__.app.hasActiveShrineBellRipple());
  if (!shrineBellRipple) throw new Error("Expected golden Shrine Bell acoustic ripples after ringing bell!");
  await page.click("#btn-shrine-done");
  await page.waitForTimeout(160);
  console.log("SHRINE_BELL_RIPPLE_PASS:", shrineBellRipple);
  const noteRes = await page.evaluate(() => {
    const { app, hud } = window.__SV_DIORAMA__;
    app.setMood("golden", true);
    app.moveFounderTo(332, 232, true);
    app.burstKoiFeed();
    app.triggerWorldBanterNow(true);
    return hud.discoverFieldNote("fn_shrine_koi");
  });
  if (!noteRes || !noteRes.comboKey) {
    throw new Error(`Field Note discovery failed to unlock Combo Rumor: ${JSON.stringify(noteRes)}`);
  }
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(OUT_DIR, "05_bamboo_hill_shrine_koi.png") });
  console.log("FIELD_NOTE_RUMOR_PASS:", JSON.stringify(noteRes));

  // Verify Career Analytics Canvas + 12 Milestones + `💡` Rumor cell + 10 Matrix Rows!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(180);
  await page.click("#btn-open-trophy-hall");
  await page.waitForSelector("#trophy-hall-modal", { timeout: 5000 });
  await page.waitForTimeout(220);
  const hallChecks = await page.evaluate(() => {
    const tbl = document.getElementById("combo-matrix-table");
    const rect = tbl?.getBoundingClientRect();
    const chart = document.getElementById("career-analytics-canvas");
    const chartUrl = chart ? chart.toDataURL() : "";
    return {
      rumorCells: document.querySelectorAll("#combo-matrix-table td.combo-cell-rumor").length,
      matrixRows: document.querySelectorAll("#combo-matrix-table tbody tr").length,
      matrixHeight: rect ? Math.round(rect.height) : 0,
      milestonesTotal: document.querySelectorAll("#career-milestone-grid .milestone-chip").length,
      milestonesUnlocked: document.querySelectorAll("#career-milestone-grid .milestone-chip.unlocked").length,
      trophyChips: document.querySelectorAll(".trophy-ribbon-chip").length,
      analyticsChips: document.querySelectorAll("#career-analytics-chips .analytics-chip").length,
      chartBytes: chartUrl.length,
    };
  });
  if (
    hallChecks.rumorCells < 1 ||
    hallChecks.matrixRows !== 10 ||
    hallChecks.matrixHeight < 180 ||
    hallChecks.milestonesTotal !== 12 ||
    hallChecks.milestonesUnlocked < 2 ||
    hallChecks.trophyChips < 1 ||
    hallChecks.analyticsChips !== 6 ||
    hallChecks.chartBytes < 2000
  ) {
    throw new Error(`Hall of Fame checks failed: ${JSON.stringify(hallChecks)}`);
  }
  // Capture top of Hall of Fame: Trophies + Career Analytics Trajectory Chart + Custom Box-Art!
  await page.evaluate(() => {
    const mb = document.querySelector("#trophy-hall-modal .modal-body");
    if (mb) mb.scrollTop = 0;
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve(OUT_DIR, "22_career_analytics_dashboard.png") });
  // Scroll trophy hall cleanly to show 12 Milestones + 10x6 Combo Matrix together
  await page.evaluate(() => {
    const mb = document.querySelector("#trophy-hall-modal .modal-body");
    if (mb) mb.scrollTop = mb.scrollHeight;
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve(OUT_DIR, "14_trophy_hall_rumor_matrix.png") });
  await page.click("#btn-trophy-done");
  await page.waitForTimeout(180);
  console.log("HALL_OF_FAME_ANALYTICS_12_MILESTONES_PASS:", JSON.stringify(hallChecks));

  // =========================================================================
  // 5. Chapter 3 -> Chapter 4 (Takeda Crest) -> Full 10-Character Chapter 5 Lantern Finale!
  // =========================================================================
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await hud.travelToScene("studio");
    app.setSeasonAndWeather("fall", "rain");
    app.setMood("dusk", true);
    await hud.playChapterCutscene(3, false);
  });
  await advanceMultiSpeakerCutscene(page, 5);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(200);

  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("golden", true);
    await hud.playChapterCutscene(4, false);
  });
  await advanceMultiSpeakerCutscene(page, 5, 1, resolve(OUT_DIR, "06_chapter4_kurogane_buyout.png"));
  await page.locator(".dialogue-actions button", { hasText: "Stay Proudly Independent" }).click();
  await page.waitForTimeout(180);
  await advanceMultiSpeakerCutscene(page, 3);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(220);

  // Full 10-Character Chapter 5 Enoshima Lantern Festival Finale (sky lanterns + pixel fireworks!)
  await page.evaluate(() => window.__SV_DIORAMA__.hud.playChapterCutscene(5, false));
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 8000 });
  const finaleCastCount = await page.evaluate(() => window.__SV_DIORAMA__.app.getVisibleCharacterCount());
  if (finaleCastCount !== 10) {
    throw new Error(`Expected ALL 10 characters gathered on Enoshima Pier for Ch. 5 Finale, got: ${finaleCastCount}`);
  }
  await page.waitForTimeout(450); // let sky lanterns & harbor fireworks blossom!
  await advanceMultiSpeakerCutscene(page, 6, 2, resolve(OUT_DIR, "07_chapter5_enoshima_finale.png"));
  await page.locator(".dialogue-actions button", { hasText: "Keep Year 1 Scrapbook" }).click();
  await page.waitForTimeout(240);
  console.log("CHAPTER_5_10_CHAR_FINALE_PASS: castCount =", finaleCastCount);

  // =========================================================================
  // 5b. YEAR 2 EXPANSION: Chapter 6 Enoden Crossover + Chapter 7 + 48-Hour Pier Game Jam!
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.playChapterCutscene(6, false));
  await advanceMultiSpeakerCutscene(page, 4);
  await page.locator(".dialogue-actions button", { hasText: "Hand-Painted Retro Poster" }).click();
  await page.waitForTimeout(180);
  await advanceMultiSpeakerCutscene(page, 2);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(200);

  await page.evaluate(() => window.__SV_DIORAMA__.hud.playChapterCutscene(7, false));
  await advanceMultiSpeakerCutscene(page, 4);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(220);

  // Playable 48-Hour Enoshima Pier Game Jam sprint -> mints permanent CRT-playable Jam Cartridge!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openPierGameJam());
  await page.waitForSelector("#pier-game-jam-modal", { timeout: 5000 });
  await page.locator(".jam-choice-card").first().click();
  await page.waitForTimeout(180);
  await page.locator('.jam-crisis-btn[data-crisis="synth"]').click();
  await page.waitForTimeout(240);
  await page.screenshot({ path: resolve(OUT_DIR, "20_pier_game_jam_event.png") });
  // Launch the minted Jam Edition Cartridge directly on the 16-Bit CRT!
  await page.click("#btn-jam-play-crt");
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  const jamCrtTitle = await page.locator(".crt-title").textContent();
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(180);
  console.log("YEAR2_CH6_CH7_PIER_JAM_PASS: minted CRT cart =", jamCrtTitle);

  // Re-open Hall of Fame to capture the full Year 2 Career Analytics + Custom & Jam Cartridges together!
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(160);
  await page.click("#btn-open-trophy-hall");
  await page.waitForSelector("#trophy-hall-modal", { timeout: 5000 });
  const arcadeRows = await page.locator("#arcade-leaderboard-grid .arcade-row").count();
  const arcadeMedals = await page.locator("#arcade-leaderboard-grid .arcade-medal-chip").count();
  const franchiseCount = await page.locator("#franchise-lineage-strip .franchise-chip").count();
  if (arcadeRows < 1 || arcadeMedals < 1 || franchiseCount < 1) {
    throw new Error(`Expected Arcade Leaderboard, Medals & Studio Franchises strip in Hall of Fame, got arcade=${arcadeRows}, medals=${arcadeMedals}, franchises=${franchiseCount}`);
  }
  await page.evaluate(() => {
    const mb = document.querySelector("#trophy-hall-modal .modal-body");
    if (mb) mb.scrollTop = 0;
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve(OUT_DIR, "22_career_analytics_dashboard.png") });
  await page.click("#btn-trophy-done");
  await page.waitForTimeout(160);
  console.log("ARCADE_LEADERBOARD_PASS: rows =", arcadeRows);

  // =========================================================================
  // 5d. 3 DISTINCT 16-BIT CRT GENRE MECHANICS (ACTION / PUZZLE / COZY RHYTHM)!
  // =========================================================================
  await page.evaluate(() => {
    window.__SV_DIORAMA__.hud.openCrtPlaytest({
      id: "crt_puzzle_demo",
      name: "Enoden Bento Blocks",
      topicId: "cooking",
      typeId: "template_pack",
      review: { score: 9 },
      shellId: "sunset",
      stickerId: "indie",
    });
  });
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  await page.waitForTimeout(200);
  const puzzleBadge = await page.locator("#crt-mode-badge").textContent();
  await page.keyboard.press("Space");
  await page.waitForTimeout(160);
  await page.click("#btn-crt-action");
  await page.waitForTimeout(180);
  const puzzleScore = await page.evaluate(() => window.__SV_DIORAMA__.hud.crt.getScore());
  if (puzzleBadge !== "PUZZLE" || puzzleScore < 30) {
    throw new Error(`Expected PUZZLE CRT mode with score >= 30, got badge=${puzzleBadge}, score=${puzzleScore}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "24_crt_genre_modes_and_leaderboard.png") });
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(160);

  await page.evaluate(() => {
    window.__SV_DIORAMA__.hud.openCrtPlaytest({
      id: "crt_rhythm_demo",
      name: "Shrine Matcha Beat",
      topicId: "dating",
      typeId: "community",
      review: { score: 8 },
      shellId: "sakura",
      stickerId: "cozy",
    });
  });
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  const rhythmBadge = await page.locator("#crt-mode-badge").textContent();
  await page.keyboard.press("Space");
  await page.waitForTimeout(140);
  const rhythmScore = await page.evaluate(() => window.__SV_DIORAMA__.hud.crt.getScore());
  if (rhythmBadge !== "COZY RHYTHM" || rhythmScore < 10) {
    throw new Error(`Expected COZY RHYTHM CRT mode with score >= 10, got badge=${rhythmBadge}, score=${rhythmScore}`);
  }
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(160);
  console.log("CRT_3_GENRE_MODES_PASS:", JSON.stringify({ puzzleBadge, puzzleScore, rhythmBadge, rhythmScore }));

  // =========================================================================
  // 5e. EARNABLE IN-WORLD STUDIO DECOR & SHIPPED-GAME WALL POSTERS!
  // =========================================================================
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    // Seed 3 Field Notes so all 6 Studio Decor items unlock cleanly for visual verification!
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    const notes = new Set(st.discoveredFieldNotes || []);
    notes.add("fn_studio_boat");
    notes.add("fn_town_records");
    notes.add("fn_shrine_koi");
    st.discoveredFieldNotes = [...notes];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    await app.loadScene("studio", 1);
    app.setMood("golden", true);
    app.setSeasonAndWeather("spring", "breeze");
    app.moveFounderTo(366, 224, true);
    hud.syncStudioDecor();
    hud.refreshChrome();
  });
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForTimeout(200);
  const decorBadgeTxt = await page.locator("#decor-placed-badge").textContent();
  if (!decorBadgeTxt || !decorBadgeTxt.includes("6 / 6")) {
    throw new Error(`Expected all 6/6 Studio Decor placed, got: ${decorBadgeTxt}`);
  }
  // Toggle Wall of Fame Mini Posters OFF and back ON to prove live reactivity!
  await page.locator('.decor-toggle-btn[data-decor-id="wall_posters"]').click();
  await page.waitForTimeout(120);
  const afterOffCount = await page.evaluate(() => window.__SV_DIORAMA__.app.getPlacedStudioDecorIds().length);
  await page.locator('.decor-toggle-btn[data-decor-id="wall_posters"]').click();
  await page.waitForTimeout(180);
  const afterOnCount = await page.evaluate(() => window.__SV_DIORAMA__.app.getPlacedStudioDecorIds().length);
  if (afterOffCount !== 5 || afterOnCount !== 6) {
    throw new Error(`Studio Decor live toggle failed: off=${afterOffCount}, on=${afterOnCount}`);
  }
  // Close drawer so ALL 6 mounted pixel decor items (posters, garland, bonsai, tram, pennant, Mikan lantern) shine in full view!
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(240);
  await page.screenshot({ path: resolve(OUT_DIR, "23_studio_decor_wall_posters.png") });
  console.log("STUDIO_DECOR_6_OF_6_PASS:", decorBadgeTxt);

  // =========================================================================
  // 5e-2. SEASONAL KAMAKURA CHALLENGES & DYNAMIC POSTMARK SEALS (Board Tab)!
  // =========================================================================
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForSelector("#seasonal-challenge-card", { timeout: 5000 });
  await page.waitForTimeout(180);
  const seasonalCheck = await page.evaluate(() => {
    const card = document.getElementById("seasonal-challenge-card");
    const doneRows = card ? card.querySelectorAll(".seasonal-challenge-row.done").length : 0;
    const earnedSeals = card ? [...card.querySelectorAll(".seasonal-seal-chip.earned")].map((el) => el.textContent?.trim()) : [];
    return { doneRows, earnedSeals, text: card?.textContent || "" };
  });
  if (seasonalCheck.doneRows < 3 || !seasonalCheck.earnedSeals.some((s) => s?.includes("SAKURA"))) {
    throw new Error(`Expected Spring Seasonal Seal (3/3 challenges) on Board tab, got: ${JSON.stringify(seasonalCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "26_seasonal_challenges_and_seals.png") });
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(160);
  console.log("SEASONAL_CHALLENGES_AND_SEALS_PASS:", JSON.stringify({ doneRows: seasonalCheck.doneRows, earnedSeals: seasonalCheck.earnedSeals }));

  // =========================================================================
  // 5f. 4 SEASONAL FESTIVAL SKIES + PHOTO MODE LIGHTING + POSTCARD & SCRAPBOOK!
  // =========================================================================
  await page.keyboard.press("p");
  await page.waitForTimeout(180);
  // Test 1-click Photo Mode Lighting toggle (#btn-photo-lighting)!
  const lightBefore = await page.locator("#btn-photo-lighting").textContent();
  await page.click("#btn-photo-lighting");
  await page.waitForTimeout(120);
  const lightAfter = await page.locator("#btn-photo-lighting").textContent();
  if (!lightBefore || !lightAfter || lightBefore === lightAfter) {
    throw new Error(`Photo Mode 1-click Lighting toggle did not cycle: before=${lightBefore}, after=${lightAfter}`);
  }
  // Cycle Festival Sky -> Sakura Night -> Summer Hanabi Fireworks (captured mid-burst at Dusk!)
  await page.click("#btn-photo-festival");
  await page.waitForTimeout(140);
  await page.click("#btn-photo-festival");
  await page.waitForTimeout(180);
  await page.click("#btn-photo-postcard");
  await page.waitForSelector("#postcard-preview-modal", { timeout: 6000 });
  await page.waitForTimeout(220);
  const postcardCheck = await page.evaluate(() => {
    const modal = document.getElementById("postcard-preview-modal");
    const img = document.getElementById("postcard-preview-img");
    const src = img?.getAttribute("src") || "";
    const dl = document.getElementById("btn-postcard-download")?.getAttribute("download") || "";
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      srcBytes: src.length,
      isPng: src.startsWith("data:image/png"),
      downloadName: dl,
    };
  });
  if (
    postcardCheck.role !== "dialog" ||
    postcardCheck.ariaModal !== "true" ||
    !postcardCheck.isPng ||
    postcardCheck.srcBytes < 25000 ||
    !postcardCheck.downloadName.endsWith("-postcard.png")
  ) {
    throw new Error(`Kamakura Postcard Exporter check failed: ${JSON.stringify(postcardCheck)}`);
  }
  // Pin this Dusk Hanabi Fireworks Postcard (with Spring Seasonal Seal!) into Kamakura Photo Scrapbook!
  await page.click("#btn-postcard-pin");
  await page.waitForTimeout(260);
  const pinLabel = await page.locator("#btn-postcard-pin").textContent();
  if (!pinLabel || !pinLabel.includes("Pinned")) {
    throw new Error(`Expected postcard pin confirmation, got: ${pinLabel}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "25_festival_sky_and_postcard.png") });
  await page.click("#btn-postcard-done");
  await page.waitForTimeout(140);
  // Exit Photo Mode & restore clear sky cleanly
  await page.keyboard.press("p");
  await page.evaluate(() => window.__SV_DIORAMA__.app.setFestivalAtmosphere("none"));
  await page.waitForTimeout(160);
  console.log("FESTIVAL_SKY_AND_POSTCARD_PASS:", JSON.stringify({ ...postcardCheck, lightBefore, lightAfter, pinLabel }));

  // =========================================================================
  // 5f-2. KAMAKURA PHOTO SCRAPBOOK ALBUM & CAPTION EDITING (in Chronicle)!
  // =========================================================================
  await page.click("#btn-story-journal");
  await page.waitForSelector("#scrapbook-gallery .scrapbook-polaroid", { timeout: 5000 });
  await page.locator("#scrapbook-gallery .scrapbook-polaroid").first().click();
  await page.waitForSelector("#scrapbook-lightbox-modal", { timeout: 5000 });
  await page.fill("#scrapbook-caption-input", "Hanabi fireworks over Shonan Lantern Studio!");
  await page.click("#btn-scrapbook-save-caption");
  await page.waitForSelector("#scrapbook-gallery .scrapbook-polaroid", { timeout: 5000 });
  await page.waitForTimeout(180);
  const scrapbookCaption = await page.locator("#scrapbook-gallery .scrapbook-caption").first().textContent();
  const chronicleSeals = await page.locator(".chronicle-seal-pill").count();
  if (!scrapbookCaption?.includes("Hanabi fireworks") || chronicleSeals < 1) {
    throw new Error(`Scrapbook caption or Chronicle seals check failed: caption=${scrapbookCaption}, seals=${chronicleSeals}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "27_scrapbook_photo_album.png") });
  // Open Year-in-Review Kamakura Almanac right from Chronicle!
  await page.click("#btn-open-year-almanac");
  await page.waitForSelector("#year-almanac-modal", { timeout: 5000 });
  await page.waitForTimeout(220);
  const almanacCheck = await page.evaluate(() => {
    const modal = document.getElementById("year-almanac-modal");
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      hasPhoto: Boolean(modal?.querySelector(".almanac-photo-frame img")),
      earnedSeals: modal?.querySelectorAll(".almanac-seal-pill.earned").length ?? 0,
      text: modal?.textContent || "",
    };
  });
  if (
    almanacCheck.role !== "dialog" ||
    almanacCheck.ariaModal !== "true" ||
    !almanacCheck.hasPhoto ||
    almanacCheck.earnedSeals < 1
  ) {
    throw new Error(`Year-in-Review Almanac check failed: ${JSON.stringify(almanacCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "31_world_map_go_talk_and_almanac.png") });
  await page.click("#btn-almanac-done");
  await page.waitForTimeout(160);
  console.log("SCRAPBOOK_AND_ALMANAC_PASS:", JSON.stringify({ scrapbookCaption, chronicleSeals, almanacSeals: almanacCheck.earnedSeals }));

  // =========================================================================
  // 5f-2b. WORLD MAP LIVE ACTIVITY STATUS & 1-CLICK "GO & TALK"!
  // =========================================================================
  await page.click("#btn-map");
  await page.waitForSelector("#world-map-modal .map-npc-btn", { timeout: 5000 });
  const aoiChipText = await page.locator('.map-npc-btn[data-npc-id="aoi"]').first().textContent();
  if (!aoiChipText?.includes("Curating Cartridges")) {
    throw new Error(`Expected live activity label for Aoi in World Map, got: ${aoiChipText}`);
  }
  await page.locator('.map-npc-btn[data-npc-id="aoi"]').first().click();
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 6000 });
  const goTalkRes = await page.evaluate(() => ({
    scene: window.__SV_DIORAMA__.app.getScene(),
    speaker: document.getElementById("dialogue-char-name")?.textContent?.trim() || "",
  }));
  if (goTalkRes.scene !== "town" || !goTalkRes.speaker.includes("Aoi")) {
    throw new Error(`World Map Go & Talk failed: ${JSON.stringify(goTalkRes)}`);
  }
  await page.locator(".dialogue-actions button").last().click();
  await page.waitForTimeout(180);
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("studio"));
  await page.waitForTimeout(240);
  console.log("WORLD_MAP_GO_AND_TALK_PASS:", JSON.stringify(goTalkRes));

  // =========================================================================
  // 5f-2c. VERANDA MATCHA WHISK MINI-RITUAL (Haru Dialogue -> Daily Boost)!
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCharacterDialogue("haru"));
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  // If Haru's 2-Heart multi-beat scene triggers, advance through its beats first!
  for (let b = 0; b < 6; b++) {
    if ((await page.locator("#btn-dialogue-next").count()) === 0) break;
    await page.click("#btn-dialogue-next");
    await page.waitForTimeout(140);
  }
  await page.locator(".dialogue-actions button", { hasText: /Whisk Studio Matcha/i }).click();
  await page.waitForSelector("#matcha-ritual-modal", { timeout: 5000 });
  // Time the 3 whisks near the golden center (sin(elapsed*3.1)=0 at t=0, pi/3.1≈1.01s) for Silky Uji Microfoam!
  await page.click("#btn-matcha-whisk");
  await page.waitForTimeout(980);
  await page.keyboard.press("Space");
  await page.waitForTimeout(980);
  await page.click("#btn-matcha-whisk");
  await page.waitForTimeout(220);
  const matchaCheck = await page.evaluate(() => {
    const modal = document.getElementById("matcha-ritual-modal");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      feedback: document.getElementById("matcha-feedback")?.textContent?.trim() || "",
      matchaRitualDay: Number(st.matchaRitualDay || 0),
    };
  });
  if (matchaCheck.role !== "dialog" || matchaCheck.ariaModal !== "true" || matchaCheck.matchaRitualDay < 1) {
    throw new Error(`Matcha Whisk Ritual check failed: ${JSON.stringify(matchaCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "30_veranda_matcha_whisk_ritual.png") });
  await page.click("#btn-matcha-whisk"); // "Serve Matcha to Team!"
  await page.waitForTimeout(240);
  console.log("MATCHA_WHISK_RITUAL_PASS:", JSON.stringify(matchaCheck));

  // =========================================================================
  // 5f-3. TEAM MOOD SYNERGY BADGES & UNOBSTRUCTED 4-STOP STUDIO TOUR!
  // =========================================================================
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setMood("golden", true);
    window.__SV_DIORAMA__.hud.emitTeamMoodEmotes();
  });
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForSelector(".mood-synergy-chip", { timeout: 5000 });
  const moodChips = await page.evaluate(() =>
    [...document.querySelectorAll(".mood-synergy-chip")].map((el) => ({
      char: el.getAttribute("data-mood-char"),
      text: el.textContent?.trim(),
    })),
  );
  if (!moodChips.some((m) => m.text?.includes("Inspired"))) {
    throw new Error(`Expected ✨ Inspired mood synergy badge in Team tab, got: ${JSON.stringify(moodChips)}`);
  }
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForSelector("#btn-studio-tour", { timeout: 5000 });
  await page.click("#btn-studio-tour");
  await page.waitForSelector("#studio-tour-bar.visible", { timeout: 5000 });
  // Advance to Stop 2 (Wall of Fame & Corkboard with gold-star mini posters 100% unobstructed!)
  await page.click("#btn-tour-next");
  await page.waitForTimeout(560);
  const tourFraming = await page.evaluate(() => {
    const hud = document.getElementById("hud-layer");
    const drawer = document.getElementById("studio-drawer");
    const dock = document.getElementById("avatar-dock");
    return {
      title: document.getElementById("studio-tour-title")?.textContent?.trim() || "",
      caption: document.getElementById("studio-tour-caption")?.textContent?.trim() || "",
      tourActiveClass: hud?.classList.contains("tour-active") ?? false,
      drawerClosed: !(drawer?.classList.contains("open") ?? true),
      avatarOpacity: dock ? getComputedStyle(dock).opacity : "1",
    };
  });
  if (
    !tourFraming.title.includes("2/4") ||
    !tourFraming.caption.includes("Wall of Fame") ||
    !tourFraming.tourActiveClass ||
    !tourFraming.drawerClosed
  ) {
    throw new Error(`Studio Tour unobstructed framing check failed: ${JSON.stringify(tourFraming)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "28_team_mood_and_studio_tour.png") });
  // Verify Esc cleanly stops Studio Tour and restores camera zoom + avatar dock
  await page.keyboard.press("Escape");
  await page.waitForTimeout(180);
  const tourEnded = await page.evaluate(
    () => !window.__SV_DIORAMA__.app.isCameraTourActive() && !document.getElementById("hud-layer")?.classList.contains("tour-active"),
  );
  if (!tourEnded) throw new Error("Esc did not stop Studio Tour cleanly!");
  console.log("TEAM_MOOD_AND_STUDIO_TOUR_PASS:", JSON.stringify({ tourTitle: tourFraming.title, moodChips }));

  // =========================================================================
  // 5f-4. MORNING KAMAKURA GAZETTE + FOUNDER WARDROBE & 16x16 STUDIO CRESTS!
  // =========================================================================
  // Open Morning Kamakura Gazette via hotkey G!
  await page.keyboard.press("g");
  await page.waitForSelector("#morning-gazette-modal", { timeout: 5000 });
  await page.waitForTimeout(180);
  const gazetteCheck = await page.evaluate(() => {
    const m = document.getElementById("morning-gazette-modal");
    return {
      role: m?.getAttribute("role"),
      ariaModal: m?.getAttribute("aria-modal"),
      headline: m?.querySelector(".gazette-headline")?.textContent?.trim() || "",
      checklistCount: m ? m.querySelectorAll(".gazette-check-row").length : 0,
      hasMailCol: Boolean(m?.querySelector(".gazette-mail-column")),
    };
  });
  if (
    gazetteCheck.role !== "dialog" ||
    gazetteCheck.ariaModal !== "true" ||
    !gazetteCheck.headline ||
    gazetteCheck.checklistCount !== 5 ||
    !gazetteCheck.hasMailCol
  ) {
    throw new Error(`Morning Kamakura Gazette check failed: ${JSON.stringify(gazetteCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "32_morning_kamakura_gazette.png") });
  await page.click("#btn-gazette-done");
  await page.waitForTimeout(180);
  console.log("MORNING_KAMAKURA_GAZETTE_PASS:", JSON.stringify(gazetteCheck));

  // Swap Founder Wardrobe Palette (Enoden Matcha) & 16x16 Studio Crest (Shonan Wave) + Mikan Pounce!
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setMood("afternoon", true);
    app.moveFounderTo(298, 228, true);
    app.petCat(); // Trigger Mikan petting/pounce burst
  });
  await page.click("#btn-studio");
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForSelector("#studio-identity-card", { timeout: 5000 });
  const beforePortrait = await page.evaluate(
    () => document.querySelector('#avatar-dock .avatar-card[data-char-id="founder"] img')?.getAttribute("src") || "",
  );
  await page.locator('.identity-outfit-btn[data-outfit="matcha"]').click();
  await page.waitForTimeout(260);
  await page.locator('.identity-crest-btn[data-crest="wave"]').click();
  await page.waitForTimeout(220);
  await page.evaluate(() => {
    document.getElementById("studio-identity-card")?.scrollIntoView({ block: "center" });
  });
  await page.waitForTimeout(180);
  const identityCheck = await page.evaluate((prevSrc) => {
    const afterPortrait =
      document.querySelector('#avatar-dock .avatar-card[data-char-id="founder"] img')?.getAttribute("src") || "";
    const crestSrc = document.getElementById("drawer-crest-img")?.getAttribute("src") || "";
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      outfit: st.founderOutfit,
      crest: st.studioCrest,
      portraitSwapped: afterPortrait.startsWith("data:image/png") && afterPortrait !== prevSrc,
      crestDataUrl: crestSrc.startsWith("data:image/"),
    };
  }, beforePortrait);
  if (
    identityCheck.outfit !== "matcha" ||
    identityCheck.crest !== "wave" ||
    !identityCheck.portraitSwapped ||
    !identityCheck.crestDataUrl
  ) {
    throw new Error(`Founder Wardrobe & Studio Crest check failed: ${JSON.stringify(identityCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "33_founder_wardrobe_and_crest.png") });
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(180);
  console.log("FOUNDER_WARDROBE_AND_CREST_PASS:", JSON.stringify(identityCheck));

  // =========================================================================
  // 5f-5. ENODEN COASTAL LINE SHOWCASE (ALL 3 ENTRY POINTS, REAL ARTWORK LOAD,
  //       DIORAMA PLATE TOGGLE & CHAINED-MODAL FOCUS RESTORATION)!
  // =========================================================================
  // Entry Point 1: World Map (#btn-map -> #btn-map-enoden-showcase)
  await page.focus("#btn-map");
  await page.click("#btn-map");
  await page.waitForSelector("#btn-map-enoden-showcase", { timeout: 5000 });
  await page.click("#btn-map-enoden-showcase");
  await page.waitForSelector("#enoden-showcase-modal", { timeout: 5000 });
  await page.waitForFunction(
    () => {
      const btn = document.getElementById("btn-enoden-pin");
      const img = document.getElementById("enoden-preview-img");
      return btn && !btn.hasAttribute("disabled") && img?.dataset.artworkLoaded === "true";
    },
    { timeout: 10000 },
  );
  await page.waitForTimeout(220);
  const enodenCheck = await page.evaluate(() => {
    const modal = document.getElementById("enoden-showcase-modal");
    const img = document.getElementById("enoden-preview-img");
    const src = img?.getAttribute("src") || "";
    const dl = document.getElementById("btn-enoden-download")?.getAttribute("download") || "";
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      isPng: src.startsWith("data:image/png"),
      srcBytes: src.length,
      artworkLoaded: img?.dataset.artworkLoaded === "true",
      artworkWidth: Number(img?.dataset.artworkWidth || 0),
      artworkHeight: Number(img?.dataset.artworkHeight || 0),
      downloadName: dl,
    };
  });
  if (
    enodenCheck.role !== "dialog" ||
    enodenCheck.ariaModal !== "true" ||
    !enodenCheck.isPng ||
    enodenCheck.srcBytes < 20000 ||
    !enodenCheck.artworkLoaded ||
    enodenCheck.artworkWidth !== 960 ||
    enodenCheck.artworkHeight !== 540 ||
    !enodenCheck.downloadName.includes("enoden-poster")
  ) {
    throw new Error(`Enoden Coastal Line Showcase check failed: ${JSON.stringify(enodenCheck)}`);
  }
  // Toggle Station Diorama Plate tab -> verify direct JPEG naturalWidth === 960, then switch back to Train Poster!
  await page.click("#btn-enoden-view-diorama");
  await page.waitForFunction(
    () => {
      const img = document.getElementById("enoden-preview-img");
      return img && img.complete && img.naturalWidth === 960 && img.naturalHeight === 540;
    },
    { timeout: 5000 },
  );
  const dioramaPlateOk = await page.evaluate(() => {
    const img = document.getElementById("enoden-preview-img");
    return Boolean(img?.getAttribute("src")?.includes("enoden-station-diorama.jpg") && img.naturalWidth === 960);
  });
  if (!dioramaPlateOk) throw new Error("Enoden Station Diorama Plate toggle did not load 960x540 JPEG!");
  await page.click("#btn-enoden-view-poster");
  await page.waitForTimeout(160);
  // Pin Commemorative Enoden Train Poster straight into Kamakura Photo Scrapbook!
  await page.click("#btn-enoden-pin");
  await page.waitForFunction(
    () => (document.getElementById("btn-enoden-pin")?.textContent || "").includes("Pinned"),
    { timeout: 6000 },
  );
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve(OUT_DIR, "37_enoden_coastal_showcase.png") });
  await page.click("#btn-enoden-done");
  await page.waitForTimeout(180);
  const focusAfterMapChain = await page.evaluate(() => document.activeElement?.id || "");
  if (focusAfterMapChain !== "btn-map") {
    throw new Error(`Expected chained modal focus restoration back to #btn-map, got: "${focusAfterMapChain}"`);
  }

  // Entry Point 2: Studio Chronicle (#btn-story-journal -> #btn-chronicle-enoden -> Escape -> focus restored!)
  await page.focus("#btn-story-journal");
  await page.click("#btn-story-journal");
  await page.waitForSelector("#btn-chronicle-enoden", { timeout: 5000 });
  await page.click("#btn-chronicle-enoden");
  await page.waitForFunction(
    () => document.getElementById("enoden-preview-img")?.dataset.artworkLoaded === "true",
    { timeout: 8000 },
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(180);
  const focusAfterChronicleChain = await page.evaluate(() => document.activeElement?.id || "");
  if (focusAfterChronicleChain !== "btn-story-journal") {
    throw new Error(`Expected chained modal focus restoration back to #btn-story-journal, got: "${focusAfterChronicleChain}"`);
  }

  // Entry Point 3: Morning Gazette (#btn-mail -> #btn-gazette-enoden -> Close -> focus restored!)
  await page.focus("#btn-mail");
  await page.click("#btn-mail");
  await page.waitForSelector("#btn-gazette-enoden", { timeout: 5000 });
  await page.click("#btn-gazette-enoden");
  await page.waitForFunction(
    () => document.getElementById("enoden-preview-img")?.dataset.artworkLoaded === "true",
    { timeout: 8000 },
  );
  await page.click("#btn-enoden-done");
  await page.waitForTimeout(180);
  const focusAfterGazetteChain = await page.evaluate(() => document.activeElement?.id || "");
  if (focusAfterGazetteChain !== "btn-mail") {
    throw new Error(`Expected chained modal focus restoration back to #btn-mail, got: "${focusAfterGazetteChain}"`);
  }
  console.log("ENODEN_ALL_3_ENTRIES_AND_CHAINED_FOCUS_PASS:", JSON.stringify({ ...enodenCheck, dioramaPlateOk, focusAfterMapChain, focusAfterChronicleChain, focusAfterGazetteChain }));

  // Intercepted 404 Enoden Artwork Failure Regression (Poster, Plate, Pin, Download + Clean Recovery)!
  allowExpectedEnoden404 = true;
  enoden404InterceptCount = 0;
  await page.route("**/art/enoden-station-diorama.jpg", async (route) => {
    enoden404InterceptCount += 1;
    await route.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" });
  });
  await page.focus("#btn-map");
  await page.click("#btn-map");
  await page.waitForSelector("#btn-map-enoden-showcase", { timeout: 5000 });
  await page.click("#btn-map-enoden-showcase");
  await page.waitForSelector('#enoden-artwork-frame[data-artwork-error="true"]', { timeout: 8000 });
  const enodenFailPoster = await page.evaluate(() => {
    const img = document.getElementById("enoden-preview-img");
    const fb = document.getElementById("enoden-artwork-fallback");
    const pin = document.getElementById("btn-enoden-pin");
    const dl = document.getElementById("btn-enoden-download");
    return {
      imgHidden: Boolean(img?.hidden),
      artworkLoaded: img?.dataset.artworkLoaded,
      fallbackVisible: Boolean(fb && !fb.hidden),
      fallbackText: fb?.textContent?.trim() || "",
      pinDisabled: Boolean(pin?.hasAttribute("disabled")),
      pinText: pin?.textContent?.trim() || "",
      dlAriaDisabled: dl?.getAttribute("aria-disabled"),
      dlHasHref: Boolean(dl?.getAttribute("href")),
      dlHasDownload: Boolean(dl?.getAttribute("download")),
      dlText: dl?.textContent?.trim() || "",
    };
  });
  // Switch to Station Diorama Plate tab and verify consistent fallback (no broken img!)
  await page.click("#btn-enoden-view-diorama");
  await page.waitForTimeout(120);
  const enodenFailPlate = await page.evaluate(() => {
    const img = document.getElementById("enoden-preview-img");
    const fb = document.getElementById("enoden-artwork-fallback");
    return { imgHidden: Boolean(img?.hidden), fallbackVisible: Boolean(fb && !fb.hidden) };
  });
  if (
    enoden404InterceptCount < 1 ||
    !enodenFailPoster.imgHidden ||
    enodenFailPoster.artworkLoaded !== "false" ||
    !enodenFailPoster.fallbackVisible ||
    !enodenFailPoster.fallbackText.includes("Unavailable") ||
    !enodenFailPoster.pinDisabled ||
    enodenFailPoster.dlAriaDisabled !== "true" ||
    enodenFailPoster.dlHasHref ||
    enodenFailPoster.dlHasDownload ||
    !enodenFailPlate.imgHidden ||
    !enodenFailPlate.fallbackVisible
  ) {
    throw new Error(`Enoden 404 fallback check failed: ${JSON.stringify({ enoden404InterceptCount, enodenFailPoster, enodenFailPlate })}`);
  }
  await page.click("#btn-enoden-done");
  await page.waitForTimeout(160);
  const focusAfter404Chain = await page.evaluate(() => document.activeElement?.id || "");
  if (focusAfter404Chain !== "btn-map") {
    throw new Error(`Expected focus restored to #btn-map after Enoden 404 close, got: "${focusAfter404Chain}"`);
  }
  await page.unroute("**/art/enoden-station-diorama.jpg");
  allowExpectedEnoden404 = false;
  // Verify normal Enoden recovery after unrouting 404!
  await page.click("#btn-map");
  await page.waitForSelector("#btn-map-enoden-showcase", { timeout: 5000 });
  await page.click("#btn-map-enoden-showcase");
  await page.waitForFunction(
    () => {
      const img = document.getElementById("enoden-preview-img");
      const dl = document.getElementById("btn-enoden-download");
      return img && !img.hidden && img.dataset.artworkLoaded === "true" && Boolean(dl?.getAttribute("href"));
    },
    { timeout: 8000 },
  );
  await page.click("#btn-enoden-done");
  await page.waitForTimeout(160);
  console.log("ENODEN_404_FALLBACK_AND_RECOVERY_PASS:", JSON.stringify({ intercepted: enoden404InterceptCount, focusAfter404Chain }));

  // =========================================================================
  // 5c. ENOSHIMA PIER LIVE SYNTH ENCORE (REAL HOTSPOT CLICK + REN DIALOGUE!)
  //     + REN'S COASTAL JUKEBOX MASTER VOLUME + CALM MOTION & ARIA!
  // =========================================================================
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("expo"));
  await page.waitForTimeout(420);
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setZoom(1.0);
    app.setMood("golden", true);
  });
  await page.waitForTimeout(240);
  // Path 1: Click the real `expo-stage` station pin hotspot on the live PixiJS canvas!
  const stagePt = await page.evaluate(() => window.__SV_DIORAMA__.app.getStationScreenPoint("expo-stage"));
  if (!stagePt) throw new Error("Could not resolve live viewport coordinates for expo-stage station pin!");
  const canvasBeforeEncore = await page.evaluate(() => window.__SV_DIORAMA__.app.captureLiveCanvas().toDataURL());
  await page.mouse.click(stagePt.x, stagePt.y);
  await page.waitForTimeout(260);
  const hotspotEncore = await page.evaluate((beforeUrl) => {
    const afterUrl = window.__SV_DIORAMA__.app.captureLiveCanvas().toDataURL();
    return {
      encoreActive: window.__SV_DIORAMA__.app.isPierEncoreActive(),
      toast: document.getElementById("hud-toast")?.textContent?.trim() || "",
      canvasChanged: afterUrl !== beforeUrl,
    };
  }, canvasBeforeEncore);
  if (
    !hotspotEncore.encoreActive ||
    !hotspotEncore.toast.includes("harbor synth encore") ||
    !hotspotEncore.canvasChanged
  ) {
    throw new Error(`Real expo-stage hotspot click Pier Encore failed: ${JSON.stringify(hotspotEncore)}`);
  }
  await page.click("#btn-hud-tools");
  await page.click("#btn-jukebox");
  await page.waitForSelector("#jukebox-modal", { timeout: 5000 });
  await page.locator('.jukebox-track-btn[data-track="lofi_rain"]').click();
  await page.waitForTimeout(150);
  await page.locator('.jukebox-track-btn[data-track="midnight_boss"]').click();
  await page.waitForTimeout(180);
  // Adjust Master Volume slider to 65% and verify persistence!
  await page.evaluate(() => {
    const sl = document.getElementById("jukebox-volume-slider");
    if (sl) {
      sl.value = "65";
      sl.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await page.waitForTimeout(160);
  const jukeboxCheck = await page.evaluate(async () => {
    const modal = document.getElementById("jukebox-modal");
    const title = document.getElementById("jukebox-np-title")?.textContent || "";
    const volPct = document.getElementById("jukebox-volume-pct")?.textContent?.trim() || "";
    const eq = document.getElementById("jukebox-eq-canvas");
    const f0 = eq ? eq.toDataURL() : "";
    await new Promise((r) => setTimeout(r, 220));
    const f1 = eq ? eq.toDataURL() : "";
    return {
      role: modal?.getAttribute("role"),
      ariaModal: modal?.getAttribute("aria-modal"),
      title,
      volPct,
      volNum: window.__SV_DIORAMA__.app.audio.getMasterVolume(),
      volStored: localStorage.getItem("sv_kamakura_volume_v1"),
      eqChanged: f0.length > 100 && f0 !== f1,
    };
  });
  if (
    jukeboxCheck.role !== "dialog" ||
    jukeboxCheck.ariaModal !== "true" ||
    !jukeboxCheck.title.includes("Midnight Pixel Boss") ||
    jukeboxCheck.volPct !== "65%" ||
    jukeboxCheck.volNum !== 0.65 ||
    jukeboxCheck.volStored !== "0.65" ||
    !jukeboxCheck.eqChanged
  ) {
    throw new Error(`Ren's Coastal Jukebox & Volume check failed: ${JSON.stringify(jukeboxCheck)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "21_rens_coastal_jukebox.png") });
  await page.click("#btn-jukebox-close");
  await page.waitForTimeout(160);
  // Path 2: Exercise Ren's real pier dialogue button ("🎹 Jam Pier Encore! ♪")!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCharacterDialogue("ren"));
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  for (let b = 0; b < 6; b++) {
    if ((await page.locator("#btn-dialogue-next").count()) === 0) break;
    await page.click("#btn-dialogue-next");
    await page.waitForTimeout(120);
  }
  const renEncoreBtn = page.locator(".dialogue-actions button", { hasText: /Jam Pier Encore/i });
  if ((await renEncoreBtn.count()) === 0) {
    throw new Error('Expected "🎹 Jam Pier Encore! ♪" action button in Ren pier dialogue!');
  }
  await renEncoreBtn.first().click();
  await page.waitForTimeout(260);
  const dialogueEncore = await page.evaluate(() => ({
    dialogueOpen: Boolean(document.querySelector("#portrait-dialogue.open")),
    encoreActive: window.__SV_DIORAMA__.app.isPierEncoreActive(),
    trackId: window.__SV_DIORAMA__.app.audio.getEffectiveTrackId(),
    toast: document.getElementById("hud-toast")?.textContent?.trim() || "",
  }));
  if (
    dialogueEncore.dialogueOpen ||
    !dialogueEncore.encoreActive ||
    dialogueEncore.trackId !== "expo" ||
    !dialogueEncore.toast.includes("harbor synth encore")
  ) {
    throw new Error(`Ren dialogue Jam Pier Encore check failed: ${JSON.stringify(dialogueEncore)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "39_pier_encore_and_dev_capsule.png") });
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("studio"));
  await page.waitForTimeout(360);
  console.log("RENS_JUKEBOX_VOLUME_AND_PIER_ENCORE_PASS:", JSON.stringify({ hotspotEncore, dialogueEncore, ...jukeboxCheck }));

  // Verify Calm Motion Mode toggle + ARIA attributes via keyboard `?` shortcut (works even when popover closed)!
  await page.keyboard.press("?");
  await page.waitForSelector("#studio-guide-modal", { timeout: 5000 });
  await page.click("#btn-toggle-calm-motion");
  await page.waitForTimeout(140);
  const calmCheck = await page.evaluate(() => ({
    role: document.getElementById("studio-guide-modal")?.getAttribute("role"),
    ariaModal: document.getElementById("studio-guide-modal")?.getAttribute("aria-modal"),
    dialogueRole: document.getElementById("portrait-dialogue")?.getAttribute("role"),
    dialogueAriaModal: document.getElementById("portrait-dialogue")?.getAttribute("aria-modal"),
    htmlClass: document.documentElement.classList.contains("calm-motion"),
    engineCalm: window.__SV_DIORAMA__.app.isCalmMotion(),
    persisted: localStorage.getItem("sv_kamakura_calm_motion_v1"),
  }));
  if (
    calmCheck.role !== "dialog" ||
    calmCheck.ariaModal !== "true" ||
    calmCheck.dialogueRole !== "dialog" ||
    calmCheck.dialogueAriaModal !== "true" ||
    !calmCheck.htmlClass ||
    !calmCheck.engineCalm ||
    calmCheck.persisted !== "1"
  ) {
    throw new Error(`Calm Motion & ARIA checks failed: ${JSON.stringify(calmCheck)}`);
  }
  // Restore Living Motion for visual GIF/screenshots
  await page.click("#btn-toggle-calm-motion");
  await page.click("#btn-guide-done");
  await page.waitForTimeout(160);
  console.log("CALM_MOTION_AND_ARIA_PASS:", JSON.stringify(calmCheck));

  // Story Journal Chronicle + JSON Backup Export/Import Round-Trip!
  await page.click("#btn-story-journal");
  await page.waitForSelector("#story-journal-modal", { timeout: 5000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(OUT_DIR, "08_story_journal_chronicle.png") });
  await page.click("#btn-journal-done");
  await page.waitForTimeout(180);

  const backupOk = await page.evaluate(() => {
    const { hud } = window.__SV_DIORAMA__;
    const exported = hud.exportStudioBackupJson();
    const parsed = JSON.parse(exported);
    hud.importStudioBackupJson(exported);
    return (
      parsed.schema === "kamakura-studio-backup-v5" &&
      parsed.localMeta?.storyState?.discoveredFieldNotes?.includes("fn_shrine_koi") &&
      parsed.localMeta?.storyState?.earnedSeasonalSeals?.includes("spring") &&
      parsed.localMeta?.storyState?.founderOutfit === "matcha" &&
      parsed.localMeta?.storyState?.studioCrest === "wave" &&
      (parsed.localMeta?.storyState?.collectedDevCapsules || []).length >= 1 &&
      Array.isArray(parsed.localMeta?.scrapbook) &&
      parsed.localMeta.scrapbook.length >= 1
    );
  });
  if (!backupOk) throw new Error("Studio JSON Backup v5 export/import round-trip failed!");
  console.log("BACKUP_EXPORT_IMPORT_V5_PASS");

  // =========================================================================
  // 6. Tier 2 Ocean Loft Living World + 800x720 Tablet + 390x844 Mobile Zero-Overlap!
  // =========================================================================
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadTier(2);
    await app.syncHiredEmployees(["mira", "theo", "creative"]);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.setSeasonAndWeather("fall", "rain");
    app.setMood("dusk", true);
    app.setProjectActive(true, 1, "design");
    app.moveFounderTo(354, 224, true);
    hud.refreshChrome(["mira", "theo", "creative"]);
    app.spawnWorkBubblesNow();
    app.triggerWorldBanterNow(true);
  });
  await page.waitForTimeout(420);
  await page.screenshot({ path: resolve(OUT_DIR, "09_tier2_loft_living_world.png") });

  await page.setViewportSize({ width: 800, height: 720 });
  await page.waitForTimeout(240);
  await assertZeroHudOverlap(page, "800x720");
  await page.screenshot({ path: resolve(OUT_DIR, "10_narrow_800x720_responsive.png") });

  // Mobile 390x844 responsive + touch utility popover + bottom-sheet Studio Drawer verification!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(280);
  await assertZeroHudOverlap(page, "390x844");
  // Verify utility popover opens cleanly inside 390px viewport without horizontal clipping!
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(140);
  const mobilePopRect = await page.evaluate(() => {
    const r = document.getElementById("hud-tools-popover")?.getBoundingClientRect();
    return r ? { left: Math.round(r.left), right: Math.round(r.right), vw: window.innerWidth } : null;
  });
  if (!mobilePopRect || mobilePopRect.left < 0 || mobilePopRect.right > mobilePopRect.vw) {
    throw new Error(`Mobile 390x844 utility popover clipped horizontally: ${JSON.stringify(mobilePopRect)}`);
  }
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(120);
  await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 4000 });
  // Mobile 390x844 stacking check: #hud-tools-popover MUST paint & hit-test ABOVE open mobile bottom-sheet .studio-drawer (z-index 48)!
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(140);
  const mobileDrawerPopStack = await page.evaluate(() => {
    const pop = document.getElementById("hud-tools-popover");
    const speedBtn = document.getElementById("btn-speed");
    const tourBtn = document.getElementById("btn-hud-tour");
    const hitInside = (el) => {
      if (!el || !pop) return false;
      const r = el.getBoundingClientRect();
      const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(topEl && pop.contains(topEl));
    };
    return {
      speedClickable: hitInside(speedBtn),
      tourClickable: hitInside(tourBtn),
    };
  });
  if (!mobileDrawerPopStack.speedClickable || !mobileDrawerPopStack.tourClickable) {
    throw new Error(`Mobile 390x844 #hud-tools-popover occluded behind .studio-drawer: ${JSON.stringify(mobileDrawerPopStack)}`);
  }
  await page.click("#btn-hud-tools");
  await page.waitForTimeout(120);
  await page.click('.drawer-tab[data-tab="projects"]');
  // Collapse advanced drawer so we test the streamlined mobile pitch above fold
  await page.evaluate(() => {
    const adv = document.getElementById("pitch-advanced-details");
    if (adv) adv.removeAttribute("open");
    const db = document.getElementById("drawer-body");
    if (db) db.scrollTop = 0;
  });
  await page.waitForTimeout(260);
  const mobilePitchFold = await page.evaluate(() => {
    const btn = document.getElementById("btn-start-dev")?.getBoundingClientRect();
    return { top: btn ? Math.round(btn.top) : -1, bottom: btn ? Math.round(btn.bottom) : 9999, vh: window.innerHeight };
  });
  if (mobilePitchFold.bottom > mobilePitchFold.vh) {
    throw new Error(`#btn-start-dev clipped below fold on 390x844 mobile bottom-sheet: ${JSON.stringify(mobilePitchFold)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "15_mobile_390x844_responsive.png") });
  console.log("MOBILE_390x844_PITCH_ABOVE_FOLD_PASS:", JSON.stringify(mobilePitchFold));
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(180);

  // =========================================================================
  // 7. Capture 90 Smooth Animated Walkthrough Frames (4 Seasons + CRT + All 5 Scenes!)
  // =========================================================================
  await page.setViewportSize({ width: 1280, height: 720 });
  let frameIdx = 0;
  const snapFrames = async (count, onStep) => {
    for (let i = 0; i < count; i++) {
      if (onStep) await onStep(i);
      await page.waitForTimeout(125);
      await page.screenshot({ path: resolve(GIF_FRAMES, `frame_${String(frameIdx++).padStart(3, "0")}.png`) });
    }
  };

  // A (20 frames): Tier 1 Studio — live 4-Season GPU transformation (Spring -> Summer -> Fall -> Winter!)
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("studio", 1);
    app.setOwnedUpgradeIds(["standing_desk", "second_monitor", "ring_light", "checkout_page"]);
    app.setSeasonPreview("spring");
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("afternoon", true);
    app.setProjectActive(true, 0, "design");
    app.moveFounderTo(372, 232, true);
    app.moveFounderTo(286, 226, false);
    hud.refreshChrome();
  });
  await snapFrames(20, async (i) => {
    if (i === 5) await page.evaluate(() => { const { app } = window.__SV_DIORAMA__; app.setSeasonPreview("summer"); app.setMood("golden", true); });
    if (i === 10) await page.evaluate(() => { const { app } = window.__SV_DIORAMA__; app.setSeasonPreview("fall"); app.setMood("afternoon", true); });
    if (i === 15) await page.evaluate(() => { const { app } = window.__SV_DIORAMA__; app.setSeasonPreview("winter"); app.setMood("dusk", true); });
  });
  await page.evaluate(() => window.__SV_DIORAMA__.app.setSeasonPreview(null));

  // B (10 frames): Playable 16-Bit Retro CRT Mini-Preview in motion!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.openCrtPlaytest());
  await page.waitForSelector("#crt-demo-modal", { timeout: 5000 });
  await snapFrames(10, async (i) => {
    if (i === 2 || i === 6) await page.keyboard.press("Space");
  });
  await page.click("#btn-crt-eject");
  await page.waitForTimeout(140);

  // C (15 frames): Kamakura Coastal Lane — bobbing boat, swaying noren/awning/maples & framed banter!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("town");
    app.setSeasonAndWeather("spring", "breeze");
    app.setMood("afternoon", true);
    app.moveFounderTo(235, 250, true);
    app.moveFounderTo(380, 266, false);
    hud.refreshChrome();
  });
  await snapFrames(15, async (i) => {
    if (i === 4) await page.evaluate(() => window.__SV_DIORAMA__.app.triggerWorldBanterNow(true));
  });

  // D (15 frames): Bamboo Hill Shrine — 4 swimming pixel koi darting to ripples & swaying bamboo!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.loadScene("shrine");
    app.setSeasonAndWeather("fall", "breeze");
    app.setMood("golden", true);
    app.moveFounderTo(260, 262, true);
    app.moveFounderTo(355, 212, false);
    hud.refreshChrome();
  });
  await snapFrames(15, async (i) => {
    if (i === 4) await page.evaluate(() => window.__SV_DIORAMA__.app.burstKoiFeed());
  });

  // E (15 frames): Enoshima Lantern Pier — ALL 10 characters, floating sky lanterns & pixel fireworks!
  await page.evaluate(async () => {
    const { app, hud } = window.__SV_DIORAMA__;
    await app.stageFestivalFinaleCast();
    hud.refreshChrome();
  });
  await snapFrames(15, async (i) => {
    if (i === 6) await page.evaluate(() => window.__SV_DIORAMA__.hud.playChapterCutscene(5, true));
    if (i === 11) await page.click("#btn-dialogue-next");
  });
  await page.evaluate(() => window.__SV_DIORAMA__.hud.dialogue.close());

  // F (15 frames): Tier 2 Ocean Loft — bobbing boat, swaying golden maple, live dev monitors & rain!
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
  await snapFrames(15, async (i) => {
    if (i === 3 || i === 10) await page.evaluate(() => window.__SV_DIORAMA__.app.spawnWorkBubblesNow());
  });
  console.log(`CAPTURED ${frameIdx} multi-scene animated frames!`);

  // =========================================================================
  // 8. FULL OPFS SQLITE + CHRONICLE + FIELD NOTES + RUMORS RELOAD PERSISTENCE!
  // =========================================================================
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  if ((await page.locator("#welcome-studio-modal").count()) > 0) {
    throw new Error("Welcome modal should NOT reopen for returning saved studio!");
  }
  await page.click("#btn-story-journal");
  await page.waitForSelector("#story-journal-modal", { timeout: 5000 });
  const reloadedJournal = await page.locator("#story-journal-modal").textContent();
  if (
    !reloadedJournal?.includes("Kamakura Year 1 Scrapbook Keepsake") ||
    !reloadedJournal?.includes("3 / 12 Field Notes") ||
    !reloadedJournal?.includes("Golden Cartridge Trophies") ||
    !reloadedJournal?.includes("Milestones") ||
    !reloadedJournal?.includes("Enoden")
  ) {
    throw new Error(`Reloaded Story Journal missing Year 2 Chronicle/Field Notes/Trophies/Milestones: ${reloadedJournal?.slice(0, 480)}`);
  }
  const reloadedMeta = await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    const sb = JSON.parse(localStorage.getItem("sv_kamakura_scrapbook_v1") || "[]");
    return {
      jams: (st.jamCartridges || []).length,
      decor: (st.unlockedDecor || []).length,
      crtScores: Object.keys(st.crtHighScores || {}).length,
      seals: (st.earnedSeasonalSeals || []).length,
      matchaDay: Number(st.matchaRitualDay || 0),
      founderOutfit: st.founderOutfit || "",
      studioCrest: st.studioCrest || "",
      scrapbook: Array.isArray(sb) ? sb.length : 0,
      hasEnodenPoster: Array.isArray(sb) && sb.some((p) => p.locationName === "Enoden Coastal Line"),
    };
  });
  if (
    reloadedMeta.jams < 1 ||
    reloadedMeta.decor < 6 ||
    reloadedMeta.crtScores < 2 ||
    reloadedMeta.seals < 1 ||
    reloadedMeta.matchaDay < 1 ||
    reloadedMeta.founderOutfit !== "matcha" ||
    reloadedMeta.studioCrest !== "wave" ||
    reloadedMeta.scrapbook < 2 ||
    !reloadedMeta.hasEnodenPoster
  ) {
    throw new Error(`Expected Jam Carts, 6 Decor, Arcade Scores, Seals, Matcha Ritual, Wardrobe/Crest, Scrapbook & Enoden Poster to persist across reload: ${JSON.stringify(reloadedMeta)}`);
  }
  await page.click("#btn-journal-done");

  await page.click("#btn-studio");
  await page.waitForTimeout(220);
  const persisted = await page.evaluate(() => ({
    studioName: document.getElementById("drawer-title")?.textContent || "",
    avatars: [...document.querySelectorAll(".avatar-card .name")].map((el) => el.textContent),
    body: document.getElementById("drawer-body")?.textContent || "",
  }));
  if (persisted.studioName !== "Shonan Lantern Studio") throw new Error(`Studio name did not persist: ${persisted.studioName}`);
  if (!persisted.avatars.includes("Mina")) throw new Error("Mina did not persist across reload!");
  if (!persisted.body.includes("Kamakura Cat Bakery")) throw new Error("Shipped game did not persist across reload!");
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(160);

  // =========================================================================
  // 8b. REAL CHROMIUM TIMING REGRESSIONS:
  //     (1) Async Chapter 5 Transition vs Mid-Build Spark Overlap (no clobber / no lost spark!)
  //     (2) Wake via Gazette -> Visit Shrine Async Chain preserving pending Spark + Focus!
  // =========================================================================
  // Start real Game #2 in Projects (3-day Cozy RPG so Day 9 = 1/3d, Day 10 = 2/3d, both !ready!)
  await page.click("#btn-studio");
  await page.waitForSelector("#btn-start-dev", { timeout: 5000 });
  // Now that studio has earned launch cash (>= $50), verify BOTH Audience & paid Launch Promo survive Theme click + appear in collapsed summary!
  if (!(await page.evaluate(() => Boolean(document.getElementById("pitch-advanced-details")?.hasAttribute("open"))))) {
    await page.click("#pitch-advanced-summary");
    await page.waitForTimeout(120);
  }
  await page.selectOption("#sel-audience", "regulars");
  await page.waitForTimeout(100);
  await page.selectOption("#sel-mkt", "small");
  await page.waitForTimeout(100);
  await page.locator('#pitch-topic-chips .pitch-chip[data-topic="cooking"]').click();
  await page.waitForTimeout(120);
  const cookingTradeoffWarn = await page.evaluate(() => document.getElementById("pitch-tradeoff-main")?.textContent?.trim() || "");
  await page.locator('#pitch-topic-chips .pitch-chip[data-topic="gaming"]').click();
  await page.waitForTimeout(120);
  await page.click("#pitch-advanced-summary");
  await page.waitForTimeout(100);
  const game2AudiencePromoCheck = await page.evaluate(() => ({
    audienceVal: document.getElementById("sel-audience")?.value || "",
    mktVal: document.getElementById("sel-mkt")?.value || "",
    collapsedSummary: document.querySelector(".pitch-advanced-meta")?.textContent?.trim() || "",
    tradeoffMain: document.getElementById("pitch-tradeoff-main")?.textContent?.trim() || "",
    tradeoffLast: document.getElementById("pitch-tradeoff-last")?.textContent?.trim() || "",
    courseDiscoveredTag: document.querySelector('#pitch-type-chips .pitch-chip[data-type="course"] .chip-tag')?.textContent?.trim() || "",
  }));
  if (
    game2AudiencePromoCheck.audienceVal !== "regulars" ||
    game2AudiencePromoCheck.mktVal !== "small" ||
    !game2AudiencePromoCheck.collapsedSummary.includes("Regulars") ||
    !game2AudiencePromoCheck.collapsedSummary.includes("Small ad ($50)") ||
    !cookingTradeoffWarn.includes("needs a past") ||
    !game2AudiencePromoCheck.tradeoffMain.includes("+2★ on returning") ||
    !game2AudiencePromoCheck.tradeoffLast.startsWith("Last (") ||
    !game2AudiencePromoCheck.courseDiscoveredTag
  ) {
    throw new Error(`Game #2 Pitch Audience/Tradeoff/Discovery check failed: ${JSON.stringify({ cookingTradeoffWarn, ...game2AudiencePromoCheck })}`);
  }
  console.log("PITCH_AUDIENCE_AND_PROMO_PERSISTENCE_PASS:", JSON.stringify(game2AudiencePromoCheck));
  await page.click("#btn-start-dev");
  await page.waitForFunction(
    () => Boolean(window.__SV_DIORAMA__.hud.getWorkerState?.()?.journey?.tycoon?.developing?.id) ||
      Boolean(document.getElementById("active-build-pill")?.classList.contains("visible")),
    { timeout: 8000 },
  );
  await page.waitForTimeout(220);
  const dev2Id = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    return boot?.journey?.tycoon?.developing?.id || "";
  });
  if (!dev2Id) throw new Error("Failed to start Game #2 for async Chapter 5 & Gazette->Shrine regressions!");

  // (1) Temporarily clear Chapter 5 from seenChapters so Day 8 -> Day 9 wake triggers async Chapter 5 fade + stageFestivalFinaleCast()!
  await page.evaluate(() => {
    const raw = localStorage.getItem("sv_kamakura_story_v1");
    if (raw) {
      const st = JSON.parse(raw);
      st.seenChapters = (st.seenChapters || []).filter((c) => c !== 5);
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    }
  });
  const execsBeforeCh5 = await page.evaluate(() => window.__SV_DIORAMA__.hud.getPostWakeExecutions().length);
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.click("#btn-ledger-wake");
  // Wait for Chapter 5's async fade + festival cast staging -> portrait dialogue open!
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 8000 });
  await page.waitForTimeout(260);
  const ch5OverlapCheck = await page.evaluate(({ id, prevLen }) => {
    const execs = window.__SV_DIORAMA__.hud.getPostWakeExecutions();
    const banner = document.getElementById("dialogue-chapter-banner")?.textContent?.trim() || "";
    return {
      banner,
      scene: window.__SV_DIORAMA__.app.getScene(),
      sparkMarkedShown: window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(id),
      addedCount: execs.length - prevLen,
      latest: execs[execs.length - 1] || null,
    };
  }, { id: dev2Id, prevLen: execsBeforeCh5 });
  if (
    !ch5OverlapCheck.banner.includes("Chapter 5") ||
    ch5OverlapCheck.scene !== "expo" ||
    ch5OverlapCheck.sparkMarkedShown !== false ||
    ch5OverlapCheck.addedCount !== 1 ||
    ch5OverlapCheck.latest?.outcome !== "story"
  ) {
    throw new Error(`Async Chapter 5 vs Mid-Build Spark overlap check failed: ${JSON.stringify(ch5OverlapCheck)}`);
  }
  await advanceMultiSpeakerCutscene(page, 4);
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(220);
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("studio"));
  await page.waitForTimeout(280);
  console.log("ASYNC_CH5_SPARK_PROTECTION_PASS:", JSON.stringify(ch5OverlapCheck));

  // (2) Day 9 -> Day 10: Wake via Gazette -> Visit Shrine async chain preserves dev2's unshown Mid-Build Spark!
  const execsBeforeShrine = await page.evaluate(() => window.__SV_DIORAMA__.hud.getPostWakeExecutions().length);
  await page.focus("#btn-end-day");
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.click("#btn-ledger-gazette");
  await page.waitForSelector("#morning-gazette-modal", { timeout: 5000 });
  // Click Visit Shrine inside Gazette -> async travelToScene("shrine") -> #shrine-modal
  await page.click('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]');
  // Check mid-transition (100ms in): spark dialogue & Day 10 post-wake MUST NOT have fired prematurely!
  await page.waitForTimeout(100);
  const midTravelState = await page.evaluate((prevLen) => ({
    dialogueOpen: Boolean(document.querySelector("#portrait-dialogue.open")),
    addedCount: window.__SV_DIORAMA__.hud.getPostWakeExecutions().length - prevLen,
  }), execsBeforeShrine);
  if (midTravelState.dialogueOpen || midTravelState.addedCount !== 0) {
    throw new Error(`Post-wake fired prematurely during Gazette -> Shrine travel: ${JSON.stringify(midTravelState)}`);
  }
  await page.waitForSelector("#shrine-modal", { timeout: 8000 });
  await page.waitForTimeout(260);
  const duringShrineState = await page.evaluate((prevLen) => ({
    scene: window.__SV_DIORAMA__.app.getScene(),
    dialogueOpen: Boolean(document.querySelector("#portrait-dialogue.open")),
    addedCount: window.__SV_DIORAMA__.hud.getPostWakeExecutions().length - prevLen,
    whisperText: document.querySelector("#shrine-modal .omikuji-hint")?.textContent?.trim() || "",
  }), execsBeforeShrine);
  if (
    duringShrineState.scene !== "shrine" ||
    duringShrineState.dialogueOpen ||
    duringShrineState.addedCount !== 0 ||
    !duringShrineState.whisperText.includes("Shrine Whisper:") ||
    duringShrineState.whisperText.includes("[object Object]") ||
    duringShrineState.whisperText.includes("undefined")
  ) {
    throw new Error(`Post-wake fired prematurely or Shrine Whisper malformed while #shrine-modal was open: ${JSON.stringify(duringShrineState)}`);
  }
  // Close #shrine-modal -> preserved Mid-Build Spark for dev2 MUST now fire automatically ONCE!
  await page.click("#btn-shrine-done");
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 6000 });
  await page.waitForTimeout(240);
  const afterShrineSpark = await page.evaluate(({ id, prevLen }) => {
    const execs = window.__SV_DIORAMA__.hud.getPostWakeExecutions();
    return {
      banner: document.getElementById("dialogue-chapter-banner")?.textContent?.trim() || "",
      sparkMarkedShown: window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(id),
      addedCount: execs.length - prevLen,
      latest: execs[execs.length - 1] || null,
    };
  }, { id: dev2Id, prevLen: execsBeforeShrine });
  if (
    !afterShrineSpark.banner.includes("Creative Direction Spark") ||
    afterShrineSpark.sparkMarkedShown !== false ||
    afterShrineSpark.addedCount !== 1 ||
    afterShrineSpark.latest?.outcome !== "spark"
  ) {
    throw new Error(`Preserved Mid-Build Spark did not open cleanly (unmarked before choice) after Gazette -> Shrine close: ${JSON.stringify(afterShrineSpark)}`);
  }
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(300);
  const sparkMarkedAfterChoice = await page.evaluate((id) => window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(id), dev2Id);
  if (!sparkMarkedAfterChoice) {
    throw new Error("Expected hasShownMidBuildSpark(dev2Id) === true AFTER clicking Spark choice!");
  }
  const finalShrineExecCount = await page.evaluate((prevLen) => window.__SV_DIORAMA__.hud.getPostWakeExecutions().length - prevLen, execsBeforeShrine);
  if (finalShrineExecCount !== 1) {
    throw new Error(`Expected exact-once post-wake execution after Gazette -> Shrine, got ${finalShrineExecCount}`);
  }

  // (3) Also verify focus restoration on direct Gazette (#btn-mail) -> Visit Shrine -> Close Shrine!
  await page.evaluate(() => window.__SV_DIORAMA__.hud.travelToScene("studio"));
  await page.waitForTimeout(240);
  await page.focus("#btn-mail");
  await page.click("#btn-mail");
  await page.waitForSelector('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]', { timeout: 5000 });
  await page.click('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]');
  await page.waitForSelector("#shrine-modal", { timeout: 8000 });
  await page.click("#btn-shrine-done");
  await page.waitForTimeout(180);
  const focusAfterGazetteShrine = await page.evaluate(() => document.activeElement?.id || "");
  if (focusAfterGazetteShrine !== "btn-mail") {
    throw new Error(`Expected focus restored to #btn-mail after Gazette -> Shrine async chain, got: "${focusAfterGazetteShrine}"`);
  }
  console.log("GAZETTE_TO_SHRINE_ASYNC_CHAIN_AND_SPARK_PASS:", JSON.stringify({ ...afterShrineSpark, focusAfterGazetteShrine }));

  // =========================================================================
  // 8c. REAL CHROMIUM SEASONAL PLANNER AUTHORITATIVE COMPARISON (COINCIDENT
  //     READY+PAYDAY + ARMED SLIP + SEASON ROLLOVER Spring 26..28 -> Summer 1)
  //     + DAY-29 YEAR-END AWARDS VIA GAZETTE -> VISIT SHRINE!
  // =========================================================================
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    let boot = await worker.bootstrap();
    // Finish/clear p2 cleanly so we can start a fresh 2-day build on Spring 26!
    if (boot?.journey?.tycoon?.developing) {
      await worker.cancelBuild();
      boot = await worker.bootstrap();
    }
    while (Number(boot?.clock?.day ?? 1) < 26) {
      await worker.endDay(Number(boot.clock.day));
      boot = await worker.bootstrap();
    }
    // Start a fresh 2-day build (Pixel Puzzle: devDaysRequired = 2) on Spring 26
    const twoDayType = (boot?.journey?.tycoon?.types ?? []).find((t) => Number(t.devDays) === 2)?.id || "plugin";
    const staffIds = (boot?.employees ?? []).map((e) => e.id);
    await worker.startProject({ topicId: "gaming", typeId: twoDayType, staffIds, size: "catalog", focus: "balanced" });
    boot = await worker.bootstrap();
    // Ensure Year 1 annual awards hasn't been marked seen yet so Day 29 triggers it naturally!
    const raw = localStorage.getItem("sv_kamakura_story_v1");
    if (raw) {
      const st = JSON.parse(raw);
      st.annualAwardYearsSeen = [];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    }
    await hud.syncFromBootstrap(boot, true, true);
  });
  await page.waitForTimeout(200);

  const readPlannerCells = async () => {
    if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
    await page.waitForSelector("#studio-drawer.open", { timeout: 4000 });
    await page.click('.drawer-tab[data-tab="story"]');
    await page.waitForSelector("#season-timeline-planner .planner-day", { timeout: 5000 });
    return page.evaluate(() =>
      [...document.querySelectorAll("#season-timeline-planner .planner-day")].map((el) => ({
        offset: Number(el.getAttribute("data-offset")),
        season: el.getAttribute("data-season"),
        dayOfSeason: Number(el.getAttribute("data-day-of-season")),
        isLaunch: el.getAttribute("data-is-launch") === "true",
        isPayday: el.getAttribute("data-is-payday") === "true",
        isFlip: el.getAttribute("data-is-flip") === "true",
        icon: el.querySelector(".planner-day-ico")?.textContent?.trim() || "",
        tag: el.querySelector(".planner-day-tag")?.textContent?.trim() || "",
        title: el.getAttribute("title") || "",
      })),
    );
  };

  // (A) Spring 26 BEFORE slip: 2d build => offset +2 (Spring 28) is COINCIDENT Ready + Payday!
  const day26BeforeSlip = await readPlannerCells();
  if (
    day26BeforeSlip[2]?.season !== "spring" ||
    day26BeforeSlip[2]?.dayOfSeason !== 28 ||
    !day26BeforeSlip[2]?.isLaunch ||
    !day26BeforeSlip[2]?.isPayday ||
    day26BeforeSlip[2]?.icon !== "🚀💴" ||
    day26BeforeSlip[2]?.tag !== "Rdy+Pay"
  ) {
    throw new Error(`Expected coincident Ready+Payday on Spring 28 before slip, got: ${JSON.stringify(day26BeforeSlip[2])}`);
  }

  // (B) Arm real slip via Projects UI ("Hold Day (+1d Buffer)" inside collapsible Producer Tactics -> tycoon.slipDay())!
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(160);
  if (!(await page.evaluate(() => Boolean(document.getElementById("build-tactics-details")?.hasAttribute("open"))))) {
    await page.click("#build-tactics-summary");
    await page.waitForTimeout(120);
  }
  const slipBtn = page.locator("button", { hasText: /Hold Day/i });
  if ((await slipBtn.count()) === 0) throw new Error('Expected "Hold Day (+1d Buffer)" button inside Producer Tactics!');
  await slipBtn.first().click();
  await page.waitForTimeout(220);
  const tacticsSummaryAfterSlip = await page.evaluate(() => document.getElementById("build-tactics-summary")?.textContent?.trim() || "");
  if (!tacticsSummaryAfterSlip.includes("Day Held ✓")) {
    throw new Error(`Expected armed Day Held ✓ badge on Producer Tactics summary, got: "${tacticsSummaryAfterSlip}"`);
  }
  const slipArmedState = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    return {
      day: boot?.clock?.day,
      devDays: boot?.journey?.tycoon?.developing?.devDays,
      req: boot?.journey?.tycoon?.developing?.devDaysRequired,
      slipPending: Boolean(boot?.journey?.tycoon?.developing?.slip?.pending),
    };
  });
  if (!slipArmedState.slipPending || slipArmedState.devDays !== 0 || slipArmedState.req !== 2) {
    throw new Error(`Expected authoritative slip.pending=true on Spring 26 (0/2d), got: ${JSON.stringify(slipArmedState)}`);
  }
  const day26AfterSlip = await readPlannerCells();
  if (
    day26AfterSlip[2]?.isLaunch !== false ||
    day26AfterSlip[2]?.isPayday !== true ||
    day26AfterSlip[3]?.season !== "summer" ||
    day26AfterSlip[3]?.dayOfSeason !== 1 ||
    !day26AfterSlip[3]?.isLaunch ||
    !day26AfterSlip[3]?.isFlip ||
    day26AfterSlip[3]?.icon !== "🚀☀" ||
    day26AfterSlip[3]?.tag !== "Rdy+Sum"
  ) {
    throw new Error(`Expected armed slip to shift launch from Spring 28 to Summer 1 (Rdy+Sum), got: ${JSON.stringify({ d2: day26AfterSlip[2], d3: day26AfterSlip[3] })}`);
  }
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(140);

  // (C) Advance real End Day 26 -> 27 (held slip day: devDays stays 0!) and 27 -> 28 (devDays becomes 1!)
  for (const expected of [
    { targetDay: 27, expectedDevDays: 0, expectedReady: false, expectedLaunchOffset: 2 },
    { targetDay: 28, expectedDevDays: 1, expectedReady: false, expectedLaunchOffset: 1 },
  ]) {
    await page.click("#btn-end-day");
    await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
    await page.click("#btn-ledger-wake");
    await page.waitForTimeout(260);
    if (await page.locator("#portrait-dialogue.open").count()) {
      // Pick Choice B (non-scope-extending focus choice) so devDaysRequired stays 2 for the exact Summer-1 rollover check
      await page.locator(".dialogue-actions button").last().click();
      await page.waitForTimeout(180);
    }
    const authSnap = await page.evaluate(async () => {
      const boot = await window.__SV_DIORAMA__.worker.bootstrap();
      return {
        day: boot?.clock?.day,
        devDays: boot?.journey?.tycoon?.developing?.devDays,
        ready: Boolean(boot?.journey?.tycoon?.developing?.ready),
        slipPending: Boolean(boot?.journey?.tycoon?.developing?.slip?.pending),
      };
    });
    const cells = await readPlannerCells();
    const launchCell = cells.find((c) => c.isLaunch);
    if (
      authSnap.day !== expected.targetDay ||
      authSnap.devDays !== expected.expectedDevDays ||
      authSnap.ready !== expected.expectedReady ||
      authSnap.slipPending !== false ||
      launchCell?.offset !== expected.expectedLaunchOffset ||
      launchCell?.season !== "summer" ||
      launchCell?.dayOfSeason !== 1
    ) {
      throw new Error(`Planner vs authoritative mismatch on Day ${expected.targetDay}: auth=${JSON.stringify(authSnap)}, launchCell=${JSON.stringify(launchCell)}`);
    }
    await page.click("#btn-drawer-close");
    await page.waitForTimeout(120);
  }

  // (D) Real End Day 28 -> Day 29 (Summer 1 rollover!) via Gazette -> Visit Shrine -> Year-End Awards!
  const execsBeforeDay29 = await page.evaluate(() => window.__SV_DIORAMA__.hud.getPostWakeExecutions().length);
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.click("#btn-ledger-gazette");
  await page.waitForSelector('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]', { timeout: 5000 });
  await page.click('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]');
  await page.waitForSelector("#shrine-modal", { timeout: 8000 });
  await page.waitForTimeout(260);
  const summerShrineWhisper = await page.evaluate(() => document.querySelector("#shrine-modal .omikuji-hint")?.textContent?.trim() || "");
  if (
    !summerShrineWhisper.includes("Shrine Whisper: Players are craving") ||
    summerShrineWhisper.includes("[object Object]") ||
    summerShrineWhisper.includes("undefined")
  ) {
    throw new Error(`Summer-1 Shrine Whisper malformed after Gazette -> Shrine rollover: ${JSON.stringify(summerShrineWhisper)}`);
  }
  const day29DuringShrine = await page.evaluate((prevLen) => ({
    awardsOpen: Boolean(document.getElementById("awards-ceremony-modal")),
    addedCount: window.__SV_DIORAMA__.hud.getPostWakeExecutions().length - prevLen,
    initialFocusId: document.activeElement?.id || "",
    savedWishBefore: window.localStorage.getItem("sv_kamakura_ema_wish_v1") || "",
  }), execsBeforeDay29);
  if (day29DuringShrine.awardsOpen || day29DuringShrine.addedCount !== 0) {
    throw new Error(`Day-29 Year-End Awards fired prematurely while Shrine was open: ${JSON.stringify(day29DuringShrine)}`);
  }
  if (day29DuringShrine.initialFocusId !== "btn-shrine-done") {
    throw new Error(`Expected #shrine-modal initial focus on #btn-shrine-done (not #inp-ema-wish): ${JSON.stringify(day29DuringShrine)}`);
  }
  // Verify IME composing Escape inside #inp-ema-wish does NOT dismiss, then real Escape dismisses
  // without submitting the unsent draft and triggers chained Day-29 Year-End Awards EXACTLY ONCE!
  await page.focus("#inp-ema-wish");
  await page.fill("#inp-ema-wish", "Unsent Day 29 draft");
  await page.evaluate(() => {
    const inp = document.getElementById("inp-ema-wish");
    inp?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, isComposing: true }));
  });
  await page.waitForTimeout(120);
  if (!(await page.locator("#shrine-modal").count())) {
    throw new Error("IME composing Escape inside #inp-ema-wish unexpectedly closed #shrine-modal");
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector("#awards-ceremony-modal", { timeout: 8000 });
  await page.waitForTimeout(1100);
  const day29AwardsCheck = await page.evaluate((prevLen) => {
    const execs = window.__SV_DIORAMA__.hud.getPostWakeExecutions();
    return {
      awardsOpen: Boolean(document.getElementById("awards-ceremony-modal")),
      addedCount: execs.length - prevLen,
      latest: execs[execs.length - 1] || null,
      savedWishAfterEsc: window.localStorage.getItem("sv_kamakura_ema_wish_v1") || "",
    };
  }, execsBeforeDay29);
  if (
    !day29AwardsCheck.awardsOpen ||
    day29AwardsCheck.addedCount !== 1 ||
    day29AwardsCheck.latest?.day !== 29 ||
    day29AwardsCheck.latest?.outcome !== "awards" ||
    day29AwardsCheck.savedWishAfterEsc !== day29DuringShrine.savedWishBefore
  ) {
    throw new Error(`Real Day-29 Year-End Awards via Gazette -> Shrine Escape failed: ${JSON.stringify(day29AwardsCheck)}`);
  }
  await page.click("#btn-awards-done");
  await page.waitForTimeout(200);

  // Verify authoritative Summer 1 matches Day-26 armed-slip projection to the EXACT day (ready === true, offset 0 = Ship!)
  const summer1Auth = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    return {
      day: boot?.clock?.day,
      season: boot?.journey?.tycoon?.calendar?.season,
      dayOfSeason: boot?.journey?.tycoon?.calendar?.dayOfSeason,
      devDays: boot?.journey?.tycoon?.developing?.devDays,
      ready: Boolean(boot?.journey?.tycoon?.developing?.ready),
    };
  });
  const summer1Cells = await readPlannerCells();
  if (
    summer1Auth.day !== 29 ||
    summer1Auth.season !== "summer" ||
    summer1Auth.dayOfSeason !== 1 ||
    summer1Auth.devDays !== 2 ||
    !summer1Auth.ready ||
    !summer1Cells[0]?.isLaunch ||
    summer1Cells[0]?.tag !== "Ship!"
  ) {
    throw new Error(`Summer 1 rollover ready-day verification failed: auth=${JSON.stringify(summer1Auth)}, cell0=${JSON.stringify(summer1Cells[0])}`);
  }
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(140);
  console.log("PLANNER_ARMED_SLIP_ROLLOVER_AND_DAY29_AWARDS_PASS:", JSON.stringify({ day26Coincident: day26BeforeSlip[2].tag, day26SlippedTo: `${day26AfterSlip[3].season} ${day26AfterSlip[3].dayOfSeason} (${day26AfterSlip[3].tag})`, summer1Auth, summer1Tag: summer1Cells[0].tag, day29AwardsCheck }));

  // =========================================================================
  // 8d. FULL MID-SESSION `Start New Studio` RESET REGRESSION (REAL CHROMIUM)!
  //     Verifies all 9 studio localStorage keys, in-memory spark/wake state,
  //     decor/bunting, scene/tier, zero phantom delta popups & preserved global prefs!
  // =========================================================================
  // Turn ON global Calm Motion (while Master Volume is already 0.65) to verify global prefs survive reset!
  await page.evaluate(() => window.__SV_DIORAMA__.app.setCalmMotion(true));
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await page.click('.drawer-tab[data-tab="upgrades"]');
  await page.waitForSelector("#btn-new-studio", { timeout: 5000 });
  await page.click("#btn-new-studio"); // Step 1: arm confirmation
  await page.waitForTimeout(140);
  await page.click("#btn-new-studio"); // Step 2: confirm erase & start new studio
  await page.waitForSelector("#welcome-studio-modal", { timeout: 10000 });
  await page.waitForTimeout(260);
  const resetAudit = await page.evaluate(() => {
    const { app, hud } = window.__SV_DIORAMA__;
    const strictNullKeys = [
      "sv_kamakura_studio_name_v1",
      "sv_kamakura_game_titles_v1",
      "sv_kamakura_hearts_v1",
      "sv_kamakura_mail_read_day_v1",
      "sv_kamakura_heart_events_v1",
      "sv_kamakura_scrapbook_v1",
      "sv_kamakura_ema_wish_v1",
      "sv_kamakura_cart_designs_v1",
    ];
    const leftoverStudioKeys = strictNullKeys.filter((k) => localStorage.getItem(k) !== null);
    // syncFromBootstrap(boot, true) calls syncDailyGiftToken(1) which may initialize a fresh Day-1 default story record;
    // assert that EVERY story progression field is strictly back to pristine Day-1 defaults!
    const stRaw = localStorage.getItem("sv_kamakura_story_v1");
    const st = stRaw ? JSON.parse(stRaw) : null;
    const storyPristine =
      !st ||
      ((st.seenChapters || []).length === 0 &&
        (st.decisions || []).length === 0 &&
        (st.discoveredFieldNotes || []).length === 0 &&
        (st.earnedSeasonalSeals || []).length === 0 &&
        (st.unlockedDecor || []).length === 0 &&
        (st.collectedDevCapsules || []).length === 0 &&
        (st.awardTrophies || []).length === 0 &&
        st.founderOutfit === "indigo" &&
        st.studioCrest === "lantern" &&
        st.niboshiTreatsOwned === false);
    return {
      welcomeOpen: Boolean(document.getElementById("welcome-studio-modal")),
      scene: app.getScene(),
      tier: app.getTier(),
      placedDecor: app.getPlacedStudioDecorIds().length,
      buntingVisible: app.isLaunchDayBuntingVisible(),
      launchBoxVisible: app.getLaunchShowcaseState().verandaBox,
      launchMonitorTopic: app.getLaunchShowcaseState().monitorTopicId,
      sparkShownCount: hud.getSparkCardShownCount(),
      postWakeCount: hud.getPostWakeExecutions().length,
      deltaPopupCount: document.querySelectorAll("#hud-deltas .hud-delta-float").length,
      toastVisible: document.getElementById("hud-toast")?.classList.contains("visible") ?? false,
      leftoverStudioKeys,
      storyPristine,
      calmMotionPreserved: localStorage.getItem("sv_kamakura_calm_motion_v1") === "1" && app.isCalmMotion(),
      volumePreserved: localStorage.getItem("sv_kamakura_volume_v1") === "0.65" && app.audio.getMasterVolume() === 0.65,
    };
  });
  if (
    !resetAudit.welcomeOpen ||
    resetAudit.scene !== "studio" ||
    resetAudit.tier !== 1 ||
    resetAudit.placedDecor !== 0 ||
    resetAudit.buntingVisible ||
    resetAudit.launchBoxVisible ||
    resetAudit.launchMonitorTopic !== null ||
    resetAudit.sparkShownCount !== 0 ||
    resetAudit.postWakeCount !== 0 ||
    resetAudit.deltaPopupCount !== 0 ||
    resetAudit.toastVisible ||
    resetAudit.leftoverStudioKeys.length > 0 ||
    !resetAudit.storyPristine ||
    !resetAudit.calmMotionPreserved ||
    !resetAudit.volumePreserved
  ) {
    throw new Error(`Mid-session Start New Studio reset audit failed: ${JSON.stringify(resetAudit)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "40_clean_new_studio_reset.png") });
  console.log("CLEAN_NEW_STUDIO_RESET_PASS:", JSON.stringify(resetAudit));

  // =========================================================================
  // 8e. EXACT USER REPRODUCTION: FRESH STUDIO DAY 1 -> RECRUIT MINA ->
  //     DEFAULT PIXEL DUNGEON / COZY RPG -> WORK & END DAY ->
  //     WAKE UP & READ GAZETTE -> VISIT SHRINE ON DAY 2!
  //     Asserts Shrine Whisper, Gazette Trend Bar & Board Hot Trends show real
  //     authoritative Kamakura theme names and NEVER "[object Object]".
  // =========================================================================
  const dismissAnyDialogue = async () => {
    for (let i = 0; i < 8; i++) {
      if (!(await page.locator("#portrait-dialogue.open").count())) break;
      const actBtn = page.locator("#portrait-dialogue.open .dialogue-actions button").first();
      if (await actBtn.count()) await actBtn.click();
      else await page.click("#portrait-dialogue.open");
      await page.waitForTimeout(160);
    }
  };
  await page.click("#btn-open-shoji");
  await page.waitForTimeout(380);
  await dismissAnyDialogue();
  // Open Studio Drawer -> Team tab -> Recruit Mina
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(180);
  await page.locator("button.action-btn", { hasText: "Recruit Mina" }).click();
  await page.waitForTimeout(320);
  await dismissAnyDialogue();
  // Projects tab -> Start default Pixel Dungeon / Cozy RPG
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForSelector("#btn-start-dev", { timeout: 5000 });
  await page.click("#btn-start-dev");
  await page.waitForTimeout(320);
  await dismissAnyDialogue();
  // Close drawer if open, click Work & End Day -> Wake Up & Read Gazette -> Visit Shrine on Day 2
  if (await page.locator("#studio-drawer.open").count()) {
    await page.click("#btn-drawer-close");
    await page.waitForTimeout(140);
  }
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 8000 });
  await page.waitForSelector("#btn-ledger-gazette", { timeout: 5000 });
  await page.click("#btn-ledger-gazette");
  await page.waitForSelector("#morning-gazette-modal", { timeout: 5000 });
  await page.waitForTimeout(180);

  const day2GazetteAndAuth = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    const favored = boot?.journey?.tycoon?.calendar?.favoredTopics ?? [];
    const trendBar = document.querySelector("#morning-gazette-modal .gazette-trend-bar")?.textContent?.trim() || "";
    return {
      day: boot?.clock?.day,
      season: boot?.journey?.tycoon?.calendar?.season,
      favoredIds: favored.map((t) => t.id),
      favoredRawNames: favored.map((t) => t.name),
      trendBar,
    };
  });
  const TOPIC_LABELS = {
    gaming: "Pixel Dungeon",
    cooking: "Ramen & Café",
    study_notes: "Kamakura School",
    fitness: "Coastal Surfing",
    trading: "Shinkansen Rail",
    crypto: "Cyber Tokyo",
    reselling: "Flea Market",
    sneakers: "Street Skate",
    dating: "Shrine Romance",
    sports_betting: "Sumo & Tactics",
  };
  const expectedDay2ThemeNames = day2GazetteAndAuth.favoredIds.map(
    (id, idx) => TOPIC_LABELS[id] || day2GazetteAndAuth.favoredRawNames[idx] || id,
  );
  if (
    day2GazetteAndAuth.day !== 2 ||
    expectedDay2ThemeNames.length === 0 ||
    day2GazetteAndAuth.trendBar.includes("[object Object]") ||
    !expectedDay2ThemeNames.every((nm) => day2GazetteAndAuth.trendBar.includes(nm))
  ) {
    throw new Error(`Day-2 Gazette trend bar mismatch: ${JSON.stringify({ day2GazetteAndAuth, expectedDay2ThemeNames })}`);
  }

  // Click Visit Shrine inside Morning Gazette -> wait for #shrine-modal -> verify Shrine Whisper!
  await page.click('#morning-gazette-modal .btn-gazette-jump[data-action="shrine"]');
  await page.waitForSelector("#shrine-modal", { timeout: 8000 });
  await page.waitForTimeout(240);
  const day2ShrineWhisper = await page.evaluate(() => document.querySelector("#shrine-modal .omikuji-hint")?.textContent?.trim() || "");
  const expectedWhisperFragment = `Shrine Whisper: Players are craving ${expectedDay2ThemeNames.join(" & ")} themes (+20% sales) this season!`;
  if (
    day2ShrineWhisper.includes("[object Object]") ||
    day2ShrineWhisper.includes("undefined") ||
    !day2ShrineWhisper.includes(expectedWhisperFragment)
  ) {
    throw new Error(`Day-2 Shrine Whisper regression FAILED! Expected "${expectedWhisperFragment}", got "${day2ShrineWhisper}"`);
  }
  const day2ShrineFocusId = await page.evaluate(() => document.activeElement?.id || "");
  if (day2ShrineFocusId !== "btn-shrine-done") {
    throw new Error(`Day-2 Shrine initial focus expected #btn-shrine-done, got "${day2ShrineFocusId}"`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "41_day2_gazette_to_shrine_whisper.png") });
  await page.click("#btn-shrine-done");
  await page.waitForTimeout(420);
  // Verify Days 1-3 Breathing Room: after closing Day 2 Shrine, NO forced Mid-Build Spark dialogue hijacked the screen;
  // instead the lossless clickable 💡 Idea! pill & Projects button appeared!
  const day2CalmSparkCheck = await page.evaluate(() => {
    const execs = window.__SV_DIORAMA__.hud.getPostWakeExecutions();
    return {
      dialogueAutoHijacked: Boolean(document.querySelector("#portrait-dialogue.open")),
      hasPillSparkBtn: Boolean(document.getElementById("btn-pill-spark")),
      latestOutcome: execs[execs.length - 1]?.outcome || null,
    };
  });
  if (day2CalmSparkCheck.dialogueAutoHijacked || !day2CalmSparkCheck.hasPillSparkBtn || day2CalmSparkCheck.latestOutcome !== "spark_deferred") {
    throw new Error(`Day-2 Game #1 lossless spark deferral failed in real Chromium: ${JSON.stringify(day2CalmSparkCheck)}`);
  }
  // Click the lossless 💡 Idea! chip on the bottom-right pill -> verify Creative Direction Spark opens,
  // SURVIVES Escape dismissal AND full page.reload(), then clears & never duplicates once a choice is clicked!
  const day2DevId = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    return String(boot?.journey?.tycoon?.developing?.id || "");
  });
  await page.click("#btn-pill-spark");
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  await page.waitForTimeout(180);
  const deferredSparkBanner = await page.evaluate(() => document.getElementById("dialogue-chapter-banner")?.textContent?.trim() || "");
  if (!deferredSparkBanner.includes("Creative Direction Spark")) {
    throw new Error(`Clicking deferred #btn-pill-spark did not open Creative Direction Spark: "${deferredSparkBanner}"`);
  }
  // Dismiss with Escape -> spark MUST NOT be lost!
  await page.keyboard.press("Escape");
  await page.waitForTimeout(180);
  const afterEscapeSpark = await page.evaluate((pid) => ({
    dialogueOpen: Boolean(document.querySelector("#portrait-dialogue.open")),
    hasPillSparkBtn: Boolean(document.getElementById("btn-pill-spark")),
    sparkShown: window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(pid),
    persistedPending: JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").pendingSparkProductId || null,
  }), day2DevId);
  if (
    afterEscapeSpark.dialogueOpen ||
    !afterEscapeSpark.hasPillSparkBtn ||
    afterEscapeSpark.sparkShown ||
    afterEscapeSpark.persistedPending !== day2DevId
  ) {
    throw new Error(`Pending Spark did NOT survive Escape dismissal on Day 2: ${JSON.stringify(afterEscapeSpark)}`);
  }
  // Full page reload on Day 2 -> pending spark MUST survive reload cleanly!
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(
    () => !document.getElementById("hud-stats")?.textContent?.includes("Loading"),
    { timeout: 20000 },
  );
  await page.waitForTimeout(260);
  const afterReloadSpark = await page.evaluate((pid) => ({
    hasPillSparkBtn: Boolean(document.getElementById("btn-pill-spark")),
    sparkShown: window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(pid),
    persistedPending: JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").pendingSparkProductId || null,
  }), day2DevId);
  if (!afterReloadSpark.hasPillSparkBtn || afterReloadSpark.sparkShown || afterReloadSpark.persistedPending !== day2DevId) {
    throw new Error(`Pending Spark did NOT survive full page.reload() on Day 2: ${JSON.stringify(afterReloadSpark)}`);
  }
  // Verify #btn-build-spark also appears in Projects after reload, then open and pick a choice!
  await page.click("#btn-studio");
  await page.waitForSelector("#btn-build-spark", { timeout: 5000 });
  await page.click("#btn-build-spark");
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
  await page.locator(".dialogue-actions button").first().click();
  await page.waitForTimeout(280);
  await dismissAnyDialogue();
  const afterChoiceSpark = await page.evaluate((pid) => {
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      hasPillSparkBtn: Boolean(document.getElementById("btn-pill-spark")),
      sparkShown: window.__SV_DIORAMA__.hud.hasShownMidBuildSpark(pid),
      persistedPending: st.pendingSparkProductId ?? null,
      persistedShownIncludes: Array.isArray(st.sparkCardShownIds) && st.sparkCardShownIds.includes(pid),
      duplicateBlocked: window.__SV_DIORAMA__.hud.offerDeferredMidBuildSpark(pid) === false,
    };
  }, day2DevId);
  if (
    afterChoiceSpark.hasPillSparkBtn ||
    !afterChoiceSpark.sparkShown ||
    afterChoiceSpark.persistedPending !== null ||
    !afterChoiceSpark.persistedShownIncludes ||
    !afterChoiceSpark.duplicateBlocked
  ) {
    throw new Error(`Spark choice resolution / non-duplication failed on Day 2: ${JSON.stringify(afterChoiceSpark)}`);
  }
  console.log("SPARK_ESCAPE_RELOAD_AND_NON_DUP_PASS:", JSON.stringify({ afterEscapeSpark, afterReloadSpark, afterChoiceSpark }));
  // Also verify Board tab Hot Trends text matches exact theme names without [object Object] AND R&D drawer starts cleanly collapsed on Day 2!
  if (!(await page.locator("#studio-drawer.open").count())) await page.click("#btn-studio");
  await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForTimeout(180);
  const boardCheck = await page.evaluate(() => ({
    text: document.getElementById("drawer-body")?.textContent || "",
    rdOpenDefault: Boolean(document.getElementById("board-rd-details")?.hasAttribute("open")),
  }));
  if (
    boardCheck.text.includes("[object Object]") ||
    !expectedDay2ThemeNames.every((nm) => boardCheck.text.includes(nm)) ||
    boardCheck.rdOpenDefault
  ) {
    throw new Error(`Board tab Day-2 check failed: expected=${JSON.stringify(expectedDay2ThemeNames)}, rdOpen=${boardCheck.rdOpenDefault}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "44_decluttered_day2_board.png") });
  console.log("DAY2_GAZETTE_TO_SHRINE_WHISPER_AND_CALM_LOOP_PASS:", JSON.stringify({
    day: day2GazetteAndAuth.day,
    season: day2GazetteAndAuth.season,
    expectedDay2ThemeNames,
    trendBar: day2GazetteAndAuth.trendBar,
    day2ShrineWhisper,
    day2CalmSparkCheck,
    rdCollapsedOnDay2: !boardCheck.rdOpenDefault,
  }));

  // =========================================================================
  // 8f. REAL CHROMIUM v1..v5 BACKUP MIGRATION OVER POPULATED STUDIO B!
  //     Verifies field-level restoration, zero stale-key bleed (scrapbook,
  //     cartridgeDesigns, emaWish, hearts, heartEvents, gameTitles, mailReadDay),
  //     AND all 6 global user preferences preserved verbatim!
  // =========================================================================
  const migrationAudit = await page.evaluate(() => {
    const { hud, app } = window.__SV_DIORAMA__;
    const GLOBAL_PREFS = {
      sv_kamakura_calm_motion_v1: "1",
      sv_kamakura_audio_muted_v1: "1",
      sv_kamakura_music_on_v1: "0",
      sv_kamakura_sfx_on_v1: "1",
      sv_kamakura_jukebox_track_v1: "evening_tide",
      sv_kamakura_volume_v1: "0.65",
    };
    for (const [k, v] of Object.entries(GLOBAL_PREFS)) localStorage.setItem(k, v);

    const seedStudioB = () => {
      localStorage.setItem("sv_kamakura_studio_name_v1", "Populated Studio B");
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify({ seenChapters: [1, 2, 3, 4, 5], founderOutfit: "sakura", pendingSparkProductId: "stale_p" }));
      localStorage.setItem("sv_kamakura_hearts_v1", JSON.stringify({ mira: 5, theo: 4 }));
      localStorage.setItem("sv_kamakura_heart_events_v1", JSON.stringify({ mira: [2, 4] }));
      localStorage.setItem("sv_kamakura_game_titles_v1", JSON.stringify({ stale_p: "Stale Studio B Hit" }));
      localStorage.setItem("sv_kamakura_cart_designs_v1", JSON.stringify({ stale_p: { shellId: "gold", stickerId: "goty" } }));
      localStorage.setItem("sv_kamakura_scrapbook_v1", JSON.stringify([{ id: "stale_photo", caption: "Studio B Photo" }]));
      localStorage.setItem("sv_kamakura_ema_wish_v1", "Stale Studio B Wish");
      localStorage.setItem("sv_kamakura_mail_read_day_v1", "19");
    };

    const verifyGlobalPrefs = () =>
      Object.entries(GLOBAL_PREFS).every(([k, v]) => localStorage.getItem(k) === v);

    const samples = [
      {
        schema: "kamakura-studio-backup-v1",
        exportedAt: "2026-01-01T00:00:00Z",
        studioName: "V1 Pier Studio",
        studioSummary: { day: 3, cashCents: 18000, fans: 4, shippedGames: 1, officeLevel: 1 },
        localMeta: { storyState: { seenChapters: [1] }, hearts: { haru: 2 } },
      },
      {
        schema: "kamakura-studio-backup-v2",
        exportedAt: "2026-02-01T00:00:00Z",
        studioName: "V2 Lantern Loft",
        studioSummary: { day: 8, cashCents: 42000, fans: 14, shippedGames: 2, officeLevel: 1 },
        localMeta: { storyState: { seenChapters: [1, 2], discoveredFieldNotes: ["fn_studio_boat"] }, gameTitles: { p1: "Wave Runner" } },
      },
      {
        schema: "kamakura-studio-backup-v3",
        exportedAt: "2026-03-01T00:00:00Z",
        studioName: "V3 Sakura Postcard",
        studioSummary: { day: 14, cashCents: 65000, fans: 28, shippedGames: 3, officeLevel: 2 },
        localMeta: {
          storyState: { seenChapters: [1, 2, 3], earnedSeasonalSeals: ["spring"], matchaRitualDay: 6 },
          scrapbook: [{ id: "ph1", caption: "Sunset Pier", thumbDataUrl: "data:image/jpeg;base64,aa", locationName: "Studio", year: 1, day: 6 }],
        },
      },
      {
        schema: "kamakura-studio-backup-v4",
        exportedAt: "2026-04-01T00:00:00Z",
        studioName: "V4 Matcha Identity",
        studioSummary: { day: 20, cashCents: 91000, fans: 45, shippedGames: 4, officeLevel: 2 },
        localMeta: {
          storyState: { seenChapters: [1, 2, 3, 4], founderOutfit: "matcha", studioCrest: "wave" },
          cartridgeDesigns: { p1: { shellId: "enoden", stickerId: "indie" } },
        },
      },
      {
        schema: "kamakura-studio-backup-v5",
        exportedAt: "2026-05-01T00:00:00Z",
        studioName: "V5 Trivia Archive",
        studioSummary: { day: 29, cashCents: 140000, fans: 72, shippedGames: 5, officeLevel: 2 },
        localMeta: {
          storyState: { seenChapters: [1, 2, 3, 4, 5], collectedDevCapsules: ["cap_01"] },
          emaWish: "Ship a 10/10 classic!",
        },
      },
    ];

    const checks = [];
    for (const s of samples) {
      seedStudioB();
      hud.importStudioBackupJson(JSON.stringify(s));
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      const staleChecks = {
        scrapbook: localStorage.getItem("sv_kamakura_scrapbook_v1"),
        cartDesigns: localStorage.getItem("sv_kamakura_cart_designs_v1"),
        hearts: localStorage.getItem("sv_kamakura_hearts_v1"),
        heartEvents: localStorage.getItem("sv_kamakura_heart_events_v1"),
        gameTitles: localStorage.getItem("sv_kamakura_game_titles_v1"),
        emaWish: localStorage.getItem("sv_kamakura_ema_wish_v1"),
        mailReadDay: localStorage.getItem("sv_kamakura_mail_read_day_v1"),
      };
      checks.push({
        schema: s.schema,
        studioName: hud.getStudioName(),
        seenChapters: st.seenChapters,
        staleChecks,
        globalPrefsOk: verifyGlobalPrefs(),
      });
    }
    return {
      checks,
      calmPreserved: app.isCalmMotion() && verifyGlobalPrefs(),
      volumePreserved: app.audio.getMasterVolume() === 0.65,
    };
  });
  const [c1, c2, c3, c4, c5] = migrationAudit.checks;
  const migrationPassed =
    migrationAudit.checks.length === 5 &&
    migrationAudit.checks.every((c) => c.globalPrefsOk && c.staleChecks.mailReadDay === null) &&
    c1.studioName === "V1 Pier Studio" &&
    JSON.parse(c1.staleChecks.hearts || "{}").haru === 2 &&
    c1.staleChecks.scrapbook === null &&
    c1.staleChecks.cartDesigns === null &&
    c1.staleChecks.gameTitles === null &&
    c1.staleChecks.emaWish === null &&
    c2.studioName === "V2 Lantern Loft" &&
    JSON.parse(c2.staleChecks.gameTitles || "{}").p1 === "Wave Runner" &&
    c2.staleChecks.scrapbook === null &&
    c2.staleChecks.cartDesigns === null &&
    c3.studioName === "V3 Sakura Postcard" &&
    JSON.parse(c3.staleChecks.scrapbook || "[]")[0]?.caption === "Sunset Pier" &&
    c3.staleChecks.hearts === null &&
    c3.staleChecks.cartDesigns === null &&
    c4.studioName === "V4 Matcha Identity" &&
    JSON.parse(c4.staleChecks.cartDesigns || "{}").p1?.shellId === "enoden" &&
    c4.staleChecks.scrapbook === null &&
    c5.studioName === "V5 Trivia Archive" &&
    c5.staleChecks.emaWish === "Ship a 10/10 classic!" &&
    c5.staleChecks.scrapbook === null &&
    c5.staleChecks.cartDesigns === null &&
    migrationAudit.calmPreserved &&
    migrationAudit.volumePreserved;
  if (!migrationPassed) {
    throw new Error(`Real Chromium v1..v5 backup migration + stale-key cleanup audit failed: ${JSON.stringify(migrationAudit)}`);
  }
  console.log("CHROMIUM_BACKUP_V1_TO_V5_MIGRATION_PASS:", JSON.stringify({ versions: migrationAudit.checks.map((c) => c.studioName), all6GlobalPrefsPreserved: true, staleKeyBleed: 0 }));

  // =========================================================================
  // 8g. REAL PLAYWRIGHT TOUCH CONTEXT (hasTouch: true, isMobile: true, 390x844)!
  //     Verifies real page.tap() mobile ergonomics & #hud-tools-popover ABOVE open bottom-sheet drawer!
  // =========================================================================
  touchContext = await chromium.launchPersistentContext(touchProfileDir, {
    executablePath,
    headless: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const touchPage = touchContext.pages()[0] || (await touchContext.newPage());
  const touchErrors = [];
  touchPage.on("pageerror", (e) => touchErrors.push(`touch pageerror: ${e.message}`));
  touchPage.on("console", (msg) => {
    if (msg.type() === "error") touchErrors.push(`touch console.error: ${msg.text()}`);
  });
  await touchPage.goto(url, { waitUntil: "networkidle" });
  await touchPage.waitForSelector("#welcome-studio-modal", { timeout: 15000 });
  await touchPage.tap("#btn-open-shoji");
  await touchPage.waitForSelector("#portrait-dialogue.open", { timeout: 6000 });
  for (let i = 0; i < 8; i++) {
    if (!(await touchPage.locator("#portrait-dialogue.open").count())) break;
    const nextBtn = touchPage.locator("#btn-dialogue-next");
    if (await nextBtn.count()) {
      await nextBtn.tap();
    } else {
      const actBtn = touchPage.locator("#portrait-dialogue.open .dialogue-actions button").first();
      if (await actBtn.count()) await actBtn.tap();
      else await touchPage.tap("#dialogue-text");
    }
    await touchPage.waitForTimeout(150);
  }
  await touchPage.tap("#btn-studio");
  await touchPage.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await touchPage.tap('.drawer-tab[data-tab="projects"]');
  await touchPage.waitForSelector("#pitch-topic-chips .pitch-chip", { timeout: 5000 });
  await touchPage.tap('#pitch-topic-chips .pitch-chip[data-topic="cooking"]');
  await touchPage.waitForTimeout(140);
  // Tap ⚙ tools button WHILE bottom-sheet Studio Drawer is open!
  await touchPage.tap("#btn-hud-tools");
  await touchPage.waitForTimeout(160);
  const touchPopCheck = await touchPage.evaluate(() => {
    const pop = document.getElementById("hud-tools-popover");
    const speedBtn = document.getElementById("btn-speed");
    const r = speedBtn?.getBoundingClientRect();
    const popRect = pop?.getBoundingClientRect();
    const topEl = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    return {
      isTouchDevice: navigator.maxTouchPoints > 0,
      visible: Boolean(pop && !pop.hasAttribute("hidden")),
      withinViewport: Boolean(popRect && popRect.left >= 0 && popRect.right <= window.innerWidth),
      speedTopmostInPopover: Boolean(topEl && pop && pop.contains(topEl)),
    };
  });
  await touchPage.screenshot({ path: resolve(OUT_DIR, "46_mobile_touch_popover_above_drawer.png") });
  await touchPage.tap("#btn-speed");
  await touchPage.waitForTimeout(100);
  const touchSpeedText = await touchPage.locator("#btn-speed").textContent();
  if (
    touchErrors.length > 0 ||
    !touchPopCheck.visible ||
    !touchPopCheck.withinViewport ||
    !touchPopCheck.speedTopmostInPopover ||
    !touchSpeedText?.includes("2×")
  ) {
    throw new Error(`Real Playwright touch context (390x844 hasTouch) failed: ${JSON.stringify({ touchPopCheck, touchSpeedText, touchErrors })}`);
  }
  console.log("MOBILE_TOUCH_CONTEXT_390x844_PASS:", JSON.stringify({ ...touchPopCheck, touchSpeedText }));

  // =========================================================================
  // 8h. DIEGETIC WORLD NEXT-ACTION BEACON, COVER PROJECTION & WALK-UP [E]!
  //     Uses INDEPENDENT CSS object-fit:cover visual coordinates (NOT app.getStationScreenPoint)
  //     across 390x844 touch portrait, 1280x720 desktop, AND 1440x540 ultrawide resize!
  //     Verifies:
  //     1) Visible beacon pill center clicks/taps work (with zero double-firing)
  //     2) Original visual station pin icon clicks/taps work
  //     3) Former phantom linear hit points & quiet non-beacon empty space remain inert
  //     4) Dynamic viewport resize updates hit-testing & beacon clamping cleanly
  //     5) Walk-up [E] + modal/drawer suppression + Day-2 1-click Matcha beacon pill
  // =========================================================================
  const independentCoverTarget = async (targetPage, stageX, stageY, beaconWidth = 64) => {
    return targetPage.evaluate(({ sx, sy, bw }) => {
      const r = document.querySelector("#stage-mount canvas").getBoundingClientRect();
      const scale = Math.max(r.width / 640, r.height / 360);
      const offX = (r.width - 640 * scale) / 2;
      const offY = (r.height - 360 * scale) / 2;
      const proj = (px, py) => ({ x: r.left + offX + px * scale, y: r.top + offY + py * scale });
      const cropX = Math.max(0, -offX / scale);
      const visMinX = cropX;
      const visMaxX = 640 - cropX;
      const onScreen = sx >= visMinX - 14 && sx <= visMaxX + 14;
      const bMin = onScreen ? Math.max(8, visMinX + 5) : 8;
      const bMax = onScreen ? Math.min(632, visMaxX - 5) : 632;
      const beaconStageX = Math.max(bMin + bw / 2, Math.min(bMax - bw / 2, sx));
      const beaconStageY = sy - 20; // beaconBaseY (-14) - half pill height (6)
      return {
        beaconVis: proj(beaconStageX, beaconStageY),
        pinVis: proj(sx, sy - 6),
        phantomLinear: {
          x: r.left + (sx / 640) * r.width,
          y: r.top + ((sy - 6) / 360) * r.height,
        },
        quietAboveDeck: proj(274, 228 - 20), // empty space above non-beacon seaside-deck on Day 1
      };
    }, { sx: stageX, sy: stageY, bw: beaconWidth });
  };

  await touchPage.tap("#btn-hud-tools");
  await touchPage.tap("#btn-drawer-close");
  await touchPage.waitForTimeout(300);
  const mobileBeaconDay1 = await touchPage.evaluate(() => window.__SV_DIORAMA__.app.getActiveWorldCue());
  if (mobileBeaconDay1?.stationId !== "dev-desks" || mobileBeaconDay1?.intent !== "recruit") {
    throw new Error(`Expected Day 1 Recruit Mina world beacon on mobile, got: ${JSON.stringify(mobileBeaconDay1)}`);
  }
  const mobTargets = await independentCoverTarget(touchPage, 392, 144, 64);

  // 1) Former phantom linear point (238.9, 323.5) and quiet non-beacon air above seaside-deck must stay inert!
  await touchPage.touchscreen.tap(mobTargets.phantomLinear.x, mobTargets.phantomLinear.y);
  await touchPage.waitForTimeout(180);
  const mobPhantomOpened = (await touchPage.locator("#studio-drawer.open").count()) > 0;
  await touchPage.touchscreen.tap(mobTargets.quietAboveDeck.x, mobTargets.quietAboveDeck.y);
  await touchPage.waitForTimeout(180);
  const mobQuietOpened =
    (await touchPage.locator("#studio-drawer.open").count()) > 0 ||
    (await touchPage.locator("#portrait-dialogue.open").count()) > 0;
  if (mobPhantomOpened || mobQuietOpened) {
    throw new Error(`Mobile empty/phantom tap falsely fired: ${JSON.stringify({ mobPhantomOpened, mobQuietOpened, mobTargets })}`);
  }

  // 2) Tap ACTUAL visual center of "Recruit Mina" beacon pill -> must fire openDrawer ONCE (no double-firing)!
  await touchPage.evaluate(() => {
    const hud = window.__SV_DIORAMA__.hud;
    window.__svOpenDrawerCount = 0;
    const orig = hud.openDrawer.bind(hud);
    hud.openDrawer = (tab) => {
      window.__svOpenDrawerCount += 1;
      return orig(tab);
    };
  });
  await touchPage.touchscreen.tap(mobTargets.beaconVis.x, mobTargets.beaconVis.y);
  await touchPage.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  const mobBeaconOpenCount = await touchPage.evaluate(() => window.__svOpenDrawerCount);
  if (mobBeaconOpenCount !== 1) {
    throw new Error(`Expected exactly 1 openDrawer fire on mobile beacon tap, got ${mobBeaconOpenCount}`);
  }

  // 3) Close drawer, let slide-out finish, then tap ACTUAL visual center of original dev-desks pin icon!
  await touchPage.tap("#btn-drawer-close");
  await touchPage.waitForTimeout(320);
  await touchPage.touchscreen.tap(mobTargets.pinVis.x, mobTargets.pinVis.y);
  await touchPage.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  const mobPinOpenCount = await touchPage.evaluate(() => window.__svOpenDrawerCount);
  if (mobPinOpenCount !== 2) {
    throw new Error(`Expected exactly 1 additional openDrawer fire on mobile pin tap, got total ${mobPinOpenCount}`);
  }

  await touchPage.locator("#studio-drawer.open button", { hasText: /Recruit Mina/i }).tap();
  await touchPage.waitForTimeout(260);
  await touchPage.tap("#btn-drawer-close");
  await touchPage.waitForTimeout(320);

  const mobileBeaconPitch = await touchPage.evaluate(() => window.__SV_DIORAMA__.app.getActiveWorldCue());
  if (mobileBeaconPitch?.stationId !== "dev-desks" || mobileBeaconPitch?.intent !== "pitch") {
    throw new Error(`Expected post-hire Pitch Game #1 beacon, got: ${JSON.stringify(mobileBeaconPitch)}`);
  }
  const mobPitchTargets = await independentCoverTarget(touchPage, 392, 144, 68);
  await touchPage.touchscreen.tap(mobPitchTargets.beaconVis.x, mobPitchTargets.beaconVis.y);
  await touchPage.waitForSelector('#studio-drawer.open #btn-start-dev', { timeout: 5000 });
  await touchPage.tap("#btn-start-dev");
  await touchPage.waitForTimeout(260);
  await touchPage.tap("#btn-drawer-close");
  await touchPage.waitForTimeout(300);
  const mobileOverlapCheck = await touchPage.evaluate(() => {
    const pill = document.getElementById("active-build-pill");
    const dock = document.getElementById("avatar-dock");
    const pr = pill?.getBoundingClientRect();
    const dr = dock?.getBoundingClientRect();
    const overlaps = Boolean(
      pr && dr && pr.width > 0 && dr.width > 0 &&
      !(pr.right <= dr.left || pr.left >= dr.right || pr.bottom <= dr.top || pr.top >= dr.bottom),
    );
    return { pillVisible: Boolean(pill?.classList.contains("visible")), pr, dr, overlaps };
  });
  await touchPage.screenshot({ path: resolve(OUT_DIR, "47_mobile_world_beacon_no_overlap.png") });
  if (!mobileOverlapCheck.pillVisible || mobileOverlapCheck.overlaps) {
    throw new Error(`Mobile 390x844 active-build-pill overlapped avatar-dock: ${JSON.stringify(mobileOverlapCheck)}`);
  }

  // Verify 390x844 touch drag-pan moves the cropped portrait camera smoothly across the diorama
  // without causing accidental scene transitions or opening drawers!
  const mobileTouchPanCheck = await touchPage.evaluate(async () => {
    const { app } = window.__SV_DIORAMA__;
    const canvas = document.querySelector("#stage-mount canvas");
    const beforeX = Math.round(app.cameraRoot?.x ?? 0);
    const mk = (type, x, y) =>
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        pointerType: "touch",
        isPrimary: true,
        clientX: x,
        clientY: y,
        buttons: type === "pointerup" ? 0 : 1,
      });
    canvas.dispatchEvent(mk("pointerdown", 320, 420));
    for (let i = 1; i <= 8; i++) {
      window.dispatchEvent(mk("pointermove", 320 - i * 32, 420));
      await new Promise((r) => setTimeout(r, 18));
    }
    window.dispatchEvent(mk("pointerup", 64, 420));
    await new Promise((r) => setTimeout(r, 260));
    return {
      beforeX,
      afterX: Math.round(app.cameraRoot?.x ?? 0),
      scene: app.getScene(),
      drawerOpen: Boolean(document.getElementById("studio-drawer")?.classList.contains("open")),
    };
  });
  if (
    mobileTouchPanCheck.afterX >= mobileTouchPanCheck.beforeX - 40 ||
    mobileTouchPanCheck.scene !== "studio" ||
    mobileTouchPanCheck.drawerOpen
  ) {
    throw new Error(`Mobile 390x844 touch drag-pan failed: ${JSON.stringify(mobileTouchPanCheck)}`);
  }

  // Desktop 1280x720 + contrasting 1440x540 ultrawide resize + walk-up [E] + Day-2 Matcha beacon pill click!
  await page.evaluate(async () => {
    await window.__SV_DIORAMA__.hud.resetStudio();
  });
  await page.waitForSelector("#welcome-studio-modal", { timeout: 8000 });
  await page.click("#btn-open-shoji");
  await page.waitForSelector("#portrait-dialogue.open", { timeout: 6000 });
  for (let i = 0; i < 8; i++) {
    if (!(await page.locator("#portrait-dialogue.open").count())) break;
    const nextBtn = page.locator("#btn-dialogue-next");
    if (await nextBtn.count()) await nextBtn.click();
    else await page.locator("#portrait-dialogue.open .dialogue-actions button").first().click();
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(220);

  // Desktop 1280x720: click ACTUAL visual center of "Recruit Mina" beacon pill + assert no double-firing!
  await page.evaluate(() => {
    const hud = window.__SV_DIORAMA__.hud;
    window.__svDeskOpenCount = 0;
    const orig = hud.openDrawer.bind(hud);
    hud.openDrawer = (tab) => {
      window.__svDeskOpenCount += 1;
      return orig(tab);
    };
  });
  const deskTargets = await independentCoverTarget(page, 392, 144, 64);
  await page.mouse.click(deskTargets.beaconVis.x, deskTargets.beaconVis.y);
  await page.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  const deskBeaconOpenCount = await page.evaluate(() => window.__svDeskOpenCount);
  if (deskBeaconOpenCount !== 1) {
    throw new Error(`Expected exactly 1 openDrawer fire on desktop beacon click, got ${deskBeaconOpenCount}`);
  }
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(220);

  // Dynamic resize to contrasting 1440x540 ultrawide (vertical object-fit:cover crop!):
  await page.setViewportSize({ width: 1440, height: 540 });
  await page.waitForTimeout(220);
  const wideTargets = await independentCoverTarget(page, 392, 144, 64);
  // Former phantom linear coordinate (882, 207) must NOT open Team!
  await page.mouse.click(wideTargets.phantomLinear.x, wideTargets.phantomLinear.y);
  await page.waitForTimeout(180);
  if ((await page.locator("#studio-drawer.open").count()) > 0) {
    throw new Error(`Ultrawide 1440x540 phantom linear click falsely opened drawer: ${JSON.stringify(wideTargets)}`);
  }
  // Visual center of beacon pill (882, 144) AND original visual pin (882, 175.5) must BOTH work!
  await page.mouse.click(wideTargets.beaconVis.x, wideTargets.beaconVis.y);
  await page.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(220);
  await page.mouse.click(wideTargets.pinVis.x, wideTargets.pinVis.y);
  await page.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(200);

  // Restore 1280x720 and verify walk-up [E] + modal/drawer suppression!
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.moveFounderTo(396, 178, true);
  });
  await page.waitForTimeout(220);
  const nearId = await page.evaluate(() => window.__SV_DIORAMA__.app.getNearbyStationId());
  if (nearId !== "dev-desks") {
    throw new Error(`Expected walk-up nearbyStationId === "dev-desks", got: ${nearId}`);
  }
  await page.keyboard.press("e");
  await page.waitForSelector('#studio-drawer.open .drawer-tab.active[data-tab="team"]', { timeout: 5000 });
  // While drawer is open, pressing [E] must NOT re-trigger world interaction!
  const beforeDrawerE = await page.evaluate(() => window.__svDeskOpenCount);
  await page.keyboard.press("e");
  await page.waitForTimeout(100);
  const afterDrawerE = await page.evaluate(() => window.__svDeskOpenCount);
  if (afterDrawerE !== beforeDrawerE) {
    throw new Error(`Expected [E] to be suppressed while Studio Drawer is open (${beforeDrawerE} -> ${afterDrawerE})`);
  }
  await page.locator("#studio-drawer.open button", { hasText: /Recruit Mina/i }).click();
  await page.waitForTimeout(220);
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(180);
  // Press [E] near dev-desks again -> opens Projects tab to Pitch Game #1!
  await page.keyboard.press("e");
  await page.waitForSelector('#studio-drawer.open #btn-start-dev', { timeout: 5000 });
  await page.click("#btn-start-dev");
  await page.waitForTimeout(220);
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(180);
  // Trigger a long toast while #active-build-pill is visible on 1280x720 desktop and assert zero overlap!
  const desktopToastOverlap = await page.evaluate(() => {
    window.__SV_DIORAMA__.hud.toast("Evening lanterns are glowing by the bay — click End Day when ready!");
    const toast = document.getElementById("hud-toast");
    const pill = document.getElementById("active-build-pill");
    const tr = toast?.getBoundingClientRect();
    const pr = pill?.getBoundingClientRect();
    const overlaps = Boolean(
      tr && pr && tr.width > 0 && pr.width > 0 &&
      !(tr.right <= pr.left || tr.left >= pr.right || tr.bottom <= pr.top || tr.top >= pr.bottom),
    );
    return { tr, pr, overlaps };
  });
  if (desktopToastOverlap.overlaps) {
    throw new Error(`Desktop toast overlapped active-build-pill: ${JSON.stringify(desktopToastOverlap)}`);
  }
  // End Day 1 -> Day 2, verify Spark Escape restores focus to #btn-pill-spark, then resolve Spark so optional "Tea Break?" appears!
  await page.click("#btn-end-day");
  await page.waitForSelector("#btn-ledger-wake", { timeout: 6000 });
  await page.click("#btn-ledger-wake");
  await page.waitForTimeout(360);
  const day2SparkVisible = await page.locator("#btn-pill-spark").count();
  let sparkEscapeFocusId = null;
  if (day2SparkVisible > 0) {
    await page.click("#btn-pill-spark");
    await page.waitForSelector("#portrait-dialogue.open", { timeout: 5000 });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(180);
    sparkEscapeFocusId = await page.evaluate(() => document.activeElement?.id || null);
    if (sparkEscapeFocusId !== "btn-pill-spark") {
      throw new Error(`Expected Spark Escape deferral to restore focus to #btn-pill-spark, got: ${sparkEscapeFocusId}`);
    }
    await page.click("#btn-pill-spark");
    await page.waitForSelector("#portrait-dialogue.open .dialogue-actions button", { timeout: 5000 });
    await page.locator("#portrait-dialogue.open .dialogue-actions button").first().click();
    await page.waitForTimeout(260);
  }
  const day2MatchaCue = await page.evaluate(() => window.__SV_DIORAMA__.app.getActiveWorldCue());
  if (
    day2MatchaCue?.stationId !== "seaside-deck" ||
    day2MatchaCue?.intent !== "matcha" ||
    day2MatchaCue?.optional !== true
  ) {
    throw new Error(`Expected optional Day 2 Tea Break? beacon on seaside-deck, got: ${JSON.stringify(day2MatchaCue)}`);
  }
  await page.screenshot({ path: resolve(OUT_DIR, "48_desktop_world_beacon_matcha.png") });
  const matchaTargets = await independentCoverTarget(page, 274, 228, 56);
  await page.mouse.click(matchaTargets.beaconVis.x, matchaTargets.beaconVis.y);
  await page.waitForSelector("#matcha-ritual-modal", { timeout: 5000 });
  // While modal is open, [E] must remain strictly suppressed!
  await page.keyboard.press("e");
  await page.waitForTimeout(100);
  if ((await page.locator("#matcha-ritual-modal").count()) !== 1) {
    throw new Error("Expected Matcha modal to remain undisturbed on [E]");
  }
  // Clicking "Maybe Later" must quiet the optional Tea Break? beacon for today without blocking recall!
  await page.click("#btn-matcha-skip");
  await page.waitForTimeout(180);
  const cueAfterMatchaDismiss = await page.evaluate(() => window.__SV_DIORAMA__.app.getActiveWorldCue());
  if (cueAfterMatchaDismiss !== null) {
    throw new Error(`Expected Maybe Later to quiet optional Tea Break? beacon for today, got: ${JSON.stringify(cueAfterMatchaDismiss)}`);
  }
  // Recall Matcha via veranda tea table (Haru dialogue) -> complete 3 whisks -> verify live HUD Avatar Dock updates to ✨ Inspired!
  await page.mouse.click(matchaTargets.pinVis.x, matchaTargets.pinVis.y);
  await page.waitForSelector("#portrait-dialogue.open .dialogue-actions button", { timeout: 5000 });
  await page.locator("#portrait-dialogue.open .dialogue-actions button", { hasText: /Whisk Studio Matcha/i }).click();
  await page.waitForSelector("#matcha-ritual-modal", { timeout: 5000 });
  await page.click("#btn-matcha-whisk");
  await page.waitForTimeout(220);
  await page.click("#btn-matcha-whisk");
  await page.waitForTimeout(220);
  await page.click("#btn-matcha-whisk");
  await page.waitForTimeout(220);
  await page.click("#btn-matcha-whisk"); // Serve Matcha to Team!
  await page.waitForTimeout(220);
  const dockTipsAfterMatcha = await page.evaluate(() =>
    [...document.querySelectorAll("#avatar-dock .avatar-card")].map((el) => el.getAttribute("data-status-tooltip")),
  );
  if (!dockTipsAfterMatcha.some((t) => t?.includes("✨"))) {
    throw new Error(`Expected Avatar Dock to immediately reflect ✨ Inspired after Matcha completion, got: ${JSON.stringify(dockTipsAfterMatcha)}`);
  }
  console.log("WORLD_BEACON_AND_PROXIMITY_PASS:", JSON.stringify({
    mobileRecruitCue: mobileBeaconDay1.label,
    mobilePitchCue: mobileBeaconPitch.label,
    mobilePhantomInert: !mobPhantomOpened,
    mobileQuietInert: !mobQuietOpened,
    mobileBeaconAndPinSingleFire: mobBeaconOpenCount === 1 && mobPinOpenCount === 2,
    mobileOverlap: mobileOverlapCheck.overlaps,
    desktopBeaconSingleFire: deskBeaconOpenCount === 1,
    ultrawide1440x540CoverVerified: true,
    desktopWalkUpNear: nearId,
    desktopToastOverlap: desktopToastOverlap.overlaps,
    sparkEscapeFocusId,
    day2MatchaLabel: day2MatchaCue.label,
    day2MatchaOptional: day2MatchaCue.optional,
    matchaDismissQuieted: cueAfterMatchaDismiss === null,
    matchaLiveHudInspired: dockTipsAfterMatcha,
  }));

  // =========================================================================
  // 5j. TOWN WALK -> OVERNIGHT RETURN HOME, WORK-BUBBLE GUARD & DAY HIGHLIGHTS
  // =========================================================================
  await page.click("#btn-map");
  await page.waitForSelector('button.action-btn[data-scene="town"]', { timeout: 5000 });
  await page.locator('button.action-btn[data-scene="town"]').first().click();
  await page.waitForFunction(() => window.__SV_DIORAMA__.app.getScene() === "town", { timeout: 8000 });
  await page.waitForTimeout(260);
  // Trigger work bubbles explicitly while away in Town -> must stay strictly suppressed!
  const awayBubbleCount = await page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    const before = app.bubbles?.layer?.children?.length ?? 0;
    app.spawnWorkBubblesNow();
    const after = app.bubbles?.layer?.children?.length ?? 0;
    return { before, after };
  });
  if (awayBubbleCount.after > awayBubbleCount.before) {
    throw new Error(`Studio work bubbles leaked while away in Town: ${JSON.stringify(awayBubbleCount)}`);
  }
  // Click real Enoshima Game Shop beacon (356, 146) -> pull 1 Retro Dev Capsule & pick up 1 Coastal Gift!
  const shopTargets = await independentCoverTarget(page, 356, 146, 56);
  await page.mouse.click(shopTargets.beaconVis.x, shopTargets.beaconVis.y);
  await page.waitForSelector("#game-shop-modal", { timeout: 5000 });
  await page.click("#btn-pull-dev-capsule");
  await page.waitForTimeout(160);
  await page.locator("#game-shop-modal .btn-claim-gift").first().click();
  await page.waitForTimeout(160);
  await page.click("#btn-shop-done");
  await page.waitForTimeout(200);
  // End Day 2 while still in Town -> must return home to Studio, surface both Town highlights, and wake cleanly in Studio!
  await page.click("#btn-end-day");
  await page.waitForSelector("#day-ledger-modal", { timeout: 6000 });
  await page.waitForTimeout(220);
  const townEndLedger = await page.evaluate(() => ({
    scene: window.__SV_DIORAMA__.app.getScene(),
    highlights: [...document.querySelectorAll("#day-ledger-modal .ledger-highlight-chip")].map((el) => el.textContent?.trim() || ""),
  }));
  if (
    townEndLedger.scene !== "studio" ||
    !townEndLedger.highlights.some((h) => h.includes("Coastal Gift Shared")) ||
    !townEndLedger.highlights.some((h) => h.includes("Retro Dev Capsule"))
  ) {
    throw new Error(`End-day from Town failed return-home or relaxed highlights check: ${JSON.stringify(townEndLedger)}`);
  }
  await page.click("#btn-ledger-wake");
  await page.waitForTimeout(320);
  const wokeStudio = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    return {
      scene: window.__SV_DIORAMA__.app.getScene(),
      day: boot?.clock?.day ?? 0,
    };
  });
  if (wokeStudio.scene !== "studio" || wokeStudio.day !== 3) {
    throw new Error(`Expected Day 3 morning wake in Studio after Town walk, got: ${JSON.stringify(wokeStudio)}`);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__?.worker && window.__SV_DIORAMA__?.app), { timeout: 15000 });
  await page.waitForTimeout(320);
  const afterTownReload = await page.evaluate(async () => {
    const boot = await window.__SV_DIORAMA__.worker.bootstrap();
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      scene: window.__SV_DIORAMA__.app.getScene(),
      day: boot?.clock?.day ?? 0,
      lastGiftDay: st.lastGiftDay ?? 0,
      lastCapsuleDay: st.lastCapsuleDay ?? 0,
      capsuleCount: Array.isArray(st.collectedDevCapsules) ? st.collectedDevCapsules.length : 0,
    };
  });
  if (
    afterTownReload.scene !== "studio" ||
    afterTownReload.day !== 3 ||
    afterTownReload.lastGiftDay !== 2 ||
    afterTownReload.lastCapsuleDay !== 2 ||
    afterTownReload.capsuleCount < 1
  ) {
    throw new Error(`OPFS/Story persistence check after Town Walk failed: ${JSON.stringify(afterTownReload)}`);
  }
  console.log("TOWN_WALK_RETURN_HOME_PASS:", JSON.stringify({ townEndLedger, wokeStudio, afterTownReload }));

  // =========================================================================
  // 5k. CROSS-DAY RELOAD CONTINUITY: ACCEPTED COMMISSION, ARMED SLIP & DAY-29 AWARDS
  // =========================================================================
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1, 2, 3, 4, 5];
    st.highestChapter = 5;
    st.annualAwardYearsSeen = [];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    for (let i = 0; i < 4; i++) {
      const b = await worker.bootstrap();
      if (b.journey.tycoon.developing?.ready) break;
      await worker.endDay(b.clock.day);
    }
    const bReady = await worker.bootstrap();
    if (bReady.journey.tycoon.developing?.id) {
      await worker.releaseProject(bReady.journey.tycoon.developing.id);
    }
    const bPost = await worker.bootstrap();
    const firstUp = (bPost.journey?.tycoon?.upgrades ?? []).find((u) => !u.owned && u.affordable);
    if (firstUp) await worker.buyUpgrade(firstUp.id);
    await worker.acceptContract();
    const bAfter = await worker.bootstrap();
    await hud.syncFromBootstrap(bAfter, true, true);
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__?.worker && window.__SV_DIORAMA__?.app), { timeout: 15000 });
  await page.waitForTimeout(320);
  const commissionReload = await page.evaluate(() => ({
    cue: window.__SV_DIORAMA__.app.getActiveWorldCue(),
    goalText: document.getElementById("hud-goal-text")?.textContent?.trim() || "",
    goalAction: document.getElementById("hud-goal-btn")?.dataset.goalAction || "",
  }));
  if (
    commissionReload.cue?.label !== "Commission" ||
    !commissionReload.goalText.includes("Commission waiting:") ||
    commissionReload.goalAction !== "projects"
  ) {
    throw new Error(`Accepted commission not surfaced after reload: ${JSON.stringify(commissionReload)}`);
  }
  await page.click("#hud-goal-btn");
  await page.waitForSelector("#studio-drawer.open #pitch-contract-banner", { timeout: 5000 });
  await page.click("#btn-start-dev");
  await page.waitForTimeout(260);
  const startedCommission = await page.evaluate(async () => {
    const b = await window.__SV_DIORAMA__.worker.bootstrap();
    return { contractStatus: b.journey?.tycoon?.contract?.status, hasDev: Boolean(b.journey?.tycoon?.developing) };
  });
  if (startedCommission.contractStatus !== "building" || !startedCommission.hasDev) {
    throw new Error(`Starting pre-aligned commission build failed: ${JSON.stringify(startedCommission)}`);
  }
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(160);

  // Arm Hold +1d (slipDay) -> reload -> verify Hold & End Day + ⏳ Hold +1d pill + Goal Bar!
  await page.evaluate(async () => {
    await window.__SV_DIORAMA__.worker.slipDay();
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__?.worker && window.__SV_DIORAMA__?.app), { timeout: 15000 });
  await page.waitForTimeout(320);
  const slipReload = await page.evaluate(() => ({
    endDayText: document.getElementById("btn-end-day")?.textContent?.trim() || "",
    goalText: document.getElementById("hud-goal-text")?.textContent?.trim() || "",
    pillSlipText: document.getElementById("pill-slip-armed")?.textContent?.trim() || "",
  }));
  if (
    slipReload.endDayText !== "Hold & End Day" ||
    !slipReload.goalText.includes("Hold +1d armed") ||
    !slipReload.pillSlipText.includes("Hold")
  ) {
    throw new Error(`Armed Hold +1d plan invisible after reload: ${JSON.stringify(slipReload)}`);
  }

  // Advance to Day 29 (Summer 1) with unseen Year-1 Awards -> reload -> verify Awards fires once and never duplicates!
  await page.evaluate(async () => {
    const { worker } = window.__SV_DIORAMA__;
    while (true) {
      const b = await worker.bootstrap();
      if ((b.clock?.day ?? 1) >= 29) break;
      await worker.endDay(b.clock.day);
    }
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("#awards-ceremony-modal", { timeout: 8000 });
  await page.waitForTimeout(260);
  await page.click("#btn-awards-done");
  await page.waitForTimeout(220);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__SV_DIORAMA__?.worker && window.__SV_DIORAMA__?.app), { timeout: 15000 });
  await page.waitForTimeout(420);
  const awardsReloadCheck = await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      modalOpen: Boolean(document.getElementById("awards-ceremony-modal")),
      yearsSeen: st.annualAwardYearsSeen || [],
      trophies: (st.awardTrophies || []).length,
    };
  });
  if (awardsReloadCheck.modalOpen || !awardsReloadCheck.yearsSeen.includes(1) || awardsReloadCheck.trophies !== 1) {
    throw new Error(`Day-29 reload Awards must fire once and not duplicate: ${JSON.stringify(awardsReloadCheck)}`);
  }
  console.log("CROSS_DAY_RELOAD_CONTINUITY_PASS:", JSON.stringify({ commissionReload, startedCommission, slipReload, awardsReloadCheck }));

  // =========================================================================
  // 5l. MOBILE 390x844 & 360x640 LONG-HEADING STORY DIALOGUE WRAP & CLOSE BOUNDS
  // =========================================================================
  const mobileDialogueChecks = [];
  for (const vp of [
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(180);
    await page.evaluate(() => {
      window.__SV_DIORAMA__.hud.playChapterCutscene(5, true);
    });
    await page.waitForSelector("#portrait-dialogue.open #dialogue-chapter-banner", { timeout: 6000 });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(220);
    const bounds = await page.evaluate(() => {
      const box = document.querySelector("#portrait-dialogue .dialogue-box")?.getBoundingClientRect();
      const text = document.getElementById("dialogue-text")?.getBoundingClientRect();
      const closeBtn = document.getElementById("dialogue-close")?.getBoundingClientRect();
      const bannerEl = document.getElementById("dialogue-chapter-banner");
      const banner = bannerEl?.getBoundingClientRect();
      const nextBtn = document.getElementById("btn-dialogue-next")?.getBoundingClientRect();
      const vw = window.innerWidth;
      return {
        vw,
        bannerText: bannerEl?.textContent?.trim() || "",
        bannerScrollOverflow: bannerEl ? bannerEl.scrollWidth - bannerEl.clientWidth : 999,
        bannerInsideBox: Boolean(box && banner && banner.right <= box.right - 2 && banner.right <= vw),
        textInsideBox: Boolean(box && text && text.right <= box.right - 2 && text.right <= vw),
        closeInsideBox: Boolean(box && closeBtn && closeBtn.right <= box.right - 2 && closeBtn.right <= vw),
        nextInsideBox: Boolean(box && nextBtn && nextBtn.right <= box.right - 2 && nextBtn.right <= vw),
        bannerWrapped: Boolean(banner && banner.height >= 28),
      };
    });
    if (
      !bounds.bannerText.includes("Chapter 5 · The Enoshima Lantern Expo Finale") ||
      bounds.bannerScrollOverflow > 1 ||
      !bounds.bannerInsideBox ||
      !bounds.textInsideBox ||
      !bounds.closeInsideBox ||
      !bounds.nextInsideBox ||
      !bounds.bannerWrapped
    ) {
      throw new Error(`Mobile long-heading dialogue wrap/bounds check failed at ${vp.width}x${vp.height}: ${JSON.stringify(bounds)}`);
    }
    // Verify Next advances cleanly and Close button is genuinely clickable in viewport!
    await page.click("#btn-dialogue-next");
    await page.waitForTimeout(160);
    await page.click("#dialogue-close");
    await page.waitForTimeout(160);
    const closedOk = (await page.locator("#portrait-dialogue.open").count()) === 0;
    if (!closedOk) throw new Error(`#dialogue-close click failed to close Chapter 5 dialogue at ${vp.width}x${vp.height}`);
    mobileDialogueChecks.push({ viewport: `${vp.width}x${vp.height}`, ...bounds, closedOk });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(140);
  console.log("MOBILE_LONG_DIALOGUE_WRAP_PASS:", JSON.stringify(mobileDialogueChecks));

  // =========================================================================
  // 5m. PAYROLL TRADEOFF LEGIBILITY & EFFECTIVE CRAFT AGREEMENT (DESKTOP + 390x844)
  // =========================================================================
  // Ensure any ready build from 5k is shipped so we can also verify Projects Pitch Readiness!
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    let b = await worker.bootstrap();
    if (b.journey?.tycoon?.developing?.ready) {
      await worker.releaseProject(b.journey.tycoon.developing.id);
      b = await worker.bootstrap();
      await hud.syncFromBootstrap(b, true);
    }
  });
  await page.waitForTimeout(180);
  // Open Studio -> Team tab
  if (!(await page.locator("#studio-drawer.open").count())) {
    await page.click("#btn-studio");
  }
  await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(160);
  const payrollBeforeToggle = await page.evaluate(() => {
    const st = window.__SV_DIORAMA__.hud.state;
    const tycoon = st?.journey?.tycoon;
    const hired = (tycoon?.staff || []).filter((s) => s.hired && s.id !== "founder");
    const target = hired.find((s) => s.pace?.enabled) || null;
    const banner = document.getElementById("team-payroll-banner")?.textContent?.trim() || "";
    const salaryChip = target ? document.querySelector(`[data-salary-char="${target.id}"]`)?.textContent?.trim() || "" : "";
    return {
      payrollCents: Number(tycoon?.payroll?.cents ?? 0),
      targetId: target?.id || null,
      targetPace: target?.pace?.value || null,
      targetRaw: target ? { d: target.design, t: target.tech, h: target.hype } : null,
      banner,
      salaryChip,
    };
  });
  if (
    payrollBeforeToggle.payrollCents <= 0 ||
    !payrollBeforeToggle.targetId ||
    !payrollBeforeToggle.banner.includes("Payroll:") ||
    !payrollBeforeToggle.salaryChip.includes("/s")
  ) {
    throw new Error(`Payroll Team banner/salary chip missing: ${JSON.stringify(payrollBeforeToggle)}`);
  }
  // Click the target staff member's Part-Time/Full-Time toggle button with visible $/s tradeoff
  const targetCardName = payrollBeforeToggle.targetId === "mira" ? "Mina" : payrollBeforeToggle.targetId === "theo" ? "Theo" : "Sora";
  const paceBtnSel = `#drawer-body .card:has-text("${targetCardName}") button:has-text("craft")`;
  const paceBtnTextBefore = (await page.locator(paceBtnSel).first().textContent())?.trim() || "";
  if (!paceBtnTextBefore.includes("/s")) {
    throw new Error(`Expected visible $/s tradeoff on pace button, got: "${paceBtnTextBefore}"`);
  }
  await page.locator(paceBtnSel).first().click();
  await page.waitForTimeout(220);
  // Dismiss any story dialogue triggered by action if applicable, then re-verify Team card & Projects readiness
  if (await page.locator("#portrait-dialogue.open").count()) {
    await page.click("#dialogue-close");
    await page.waitForTimeout(140);
  }
  if (!(await page.locator("#studio-drawer.open").count())) {
    await page.click("#btn-studio");
    await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  }
  await page.click('.drawer-tab[data-tab="team"]');
  await page.waitForTimeout(160);
  const payrollAfterToggle = await page.evaluate((tid) => {
    const tycoon = window.__SV_DIORAMA__.hud.state?.journey?.tycoon;
    const person = (tycoon?.staff || []).find((s) => s.id === tid);
    const modNote = document.querySelector(`[data-craft-mod-char="${tid}"]`)?.textContent?.trim() || "";
    const salaryChip = document.querySelector(`[data-salary-char="${tid}"]`)?.textContent?.trim() || "";
    return {
      payrollCents: Number(tycoon?.payroll?.cents ?? 0),
      pace: person?.pace?.value,
      modNote,
      salaryChip,
    };
  }, payrollBeforeToggle.targetId);
  if (payrollAfterToggle.pace === payrollBeforeToggle.targetPace) {
    throw new Error(`Pace toggle did not update authoritative staff pace: ${JSON.stringify({ payrollBeforeToggle, payrollAfterToggle })}`);
  }
  if (payrollAfterToggle.pace === "part" && (!payrollAfterToggle.modNote.includes("Part-Time") || !payrollAfterToggle.salaryChip.includes("Part-Time"))) {
    throw new Error(`Part-Time effective craft/salary badge missing after toggle: ${JSON.stringify(payrollAfterToggle)}`);
  }
  // Switch to Projects tab and verify Pitch Readiness matches authoritative effective craft (if no active build)!
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(160);
  const pitchMatchCheck = await page.evaluate(() => {
    const tycoon = window.__SV_DIORAMA__.hud.state?.journey?.tycoon;
    if (tycoon?.developing) return { skipped: "developing" };
    const strip = document.getElementById("team-readiness-strip")?.textContent?.replace(/\s+/g, " ").trim() || "";
    const hired = (tycoon?.staff || []).filter((s) => s.hired);
    let expD = 0, expT = 0, expH = 0;
    for (const s of hired) {
      const part = s.id !== "founder" && s.pace?.value === "part";
      let d = part ? Math.floor(s.design / 2) : s.design;
      let t = part ? Math.floor(s.tech / 2) : s.tech;
      let h = part ? Math.floor(s.hype / 2) : s.hype;
      if (s.id !== "founder" && s.raise?.raised) {
        if (s.raise.stat === "design") d += 1;
        else if (s.raise.stat === "tech") t += 1;
        else h += 1;
      }
      expD += d; expT += t; expH += h;
    }
    const owned = (tycoon?.upgrades || []).filter((u) => u.owned);
    const tc = Math.max(1, hired.length);
    const officeBonus = Number(tycoon?.office?.level ?? 1) >= 2 ? 1 : 0;
    expD += owned.filter((u) => u.kind === "design" || u.id === "standing_desk").length * tc + officeBonus;
    expT += owned.filter((u) => u.kind === "tech" || u.id === "second_monitor").length * tc + officeBonus;
    expH += owned.filter((u) => u.kind === "hype" || u.id === "ring_light").length * tc;
    return { strip, expected: `Des ${expD} · Code ${expT} · Hype ${expH}` };
  });
  if (!pitchMatchCheck.skipped && !pitchMatchCheck.strip.includes(pitchMatchCheck.expected)) {
    throw new Error(`Pitch Readiness strip disagreed with authoritative effective craft: ${JSON.stringify(pitchMatchCheck)}`);
  }
  // Check narrow mobile 390x844 Team drawer overflow === 0
  await page.click('.drawer-tab[data-tab="team"]');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(160);
  const mobileTeamOverflow = await page.evaluate(() => {
    const el = document.getElementById("drawer-body");
    return el ? el.scrollWidth - el.clientWidth : 999;
  });
  if (mobileTeamOverflow > 1) {
    throw new Error(`Team drawer overflowed horizontally at 390x844: ${mobileTeamOverflow}px`);
  }
  // Restore viewport & toggle pace back cleanly
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(120);
  await page.locator(paceBtnSel).first().click();
  await page.waitForTimeout(180);
  if (await page.locator("#studio-drawer.open").count()) {
    await page.click("#btn-drawer-close");
  }
  console.log("PAYROLL_TRADEOFF_LEGIBILITY_PASS:", JSON.stringify({ payrollBeforeToggle, payrollAfterToggle, pitchMatchCheck, mobileTeamOverflow }));

  // =========================================================================
  // 5n. REVIEW POST-MORTEM CROSS-SEASON ROLLOVER GUARD & SHELF RE-OPEN FOCUS
  // =========================================================================
  // At Day 29 (Summer 1), Game #1 (p1) shipped in Spring (releasedDay <= 28):
  // verify Shelf Post-Mortem & re-opened Review Ceremony display "Past Season"
  // instead of stamping Summer's trends/rival onto a Spring launch, and Escape restores focus!
  if (!(await page.locator("#studio-drawer.open").count())) {
    await page.click("#btn-studio");
    await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  }
  await page.click('.drawer-tab[data-tab="projects"]');
  await page.waitForTimeout(160);
  const p1ShelfPm = page.locator('.card[data-product-id="p1"] .shelf-postmortem summary').first();
  if (await p1ShelfPm.count()) {
    await p1ShelfPm.scrollIntoViewIfNeeded();
    await p1ShelfPm.click();
    await page.waitForTimeout(120);
  }
  const rolloverShelfCheck = await page.evaluate(() => {
    const p1 = (window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.history || []).find((p) => p.id === "p1");
    const day = Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0);
    const card = document.querySelector('.card[data-product-id="p1"]');
    const pills = card ? [...card.querySelectorAll(".shelf-postmortem .postmortem-pill")].map((x) => x.textContent?.replace(/\s+/g, " ").trim()) : [];
    return { day, releasedDay: p1?.releasedDay ?? null, pills };
  });
  if (
    !(rolloverShelfCheck.day >= 29 && rolloverShelfCheck.releasedDay !== null && rolloverShelfCheck.releasedDay <= 28) ||
    !rolloverShelfCheck.pills.some((p) => p.includes("Past Season"))
  ) {
    throw new Error(`Expected Spring p1 shelf post-mortem on Day 29+ to show Past Season: ${JSON.stringify(rolloverShelfCheck)}`);
  }
  // Re-open Reviews modal from p1 shelf button, verify Past Season + Escape focus return
  const p1RevBtn = page.locator('.card[data-product-id="p1"] button:has-text("Reviews")').first();
  await p1RevBtn.scrollIntoViewIfNeeded();
  await p1RevBtn.click();
  await page.waitForSelector("#review-ceremony-modal", { timeout: 5000 });
  await page.waitForSelector("#ceremony-summary.revealed", { timeout: 6000 });
  const reopenedReviewCheck = await page.evaluate(() => ({
    pills: [...document.querySelectorAll("#review-postmortem .postmortem-pill")].map((x) => x.textContent?.replace(/\s+/g, " ").trim()),
    minaNote: document.querySelector("#review-postmortem .postmortem-tip")?.textContent?.replace(/\s+/g, " ").trim() || "",
  }));
  if (!reopenedReviewCheck.pills.some((p) => p.includes("Past Season"))) {
    throw new Error(`Expected re-opened Spring p1 review modal on Day 29+ to show Past Season: ${JSON.stringify(reopenedReviewCheck)}`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(180);
  const reviewEscClosed = (await page.locator("#review-ceremony-modal").count()) === 0;
  if (!reviewEscClosed) throw new Error("Escape failed to close re-opened Review Ceremony modal");
  if (await page.locator("#studio-drawer.open").count()) {
    await page.click("#btn-drawer-close");
  }
  console.log("REVIEW_CRAFT_DIAGNOSIS_AND_ROLLOVER_PASS:", JSON.stringify({ rolloverShelfCheck, reopenedReviewCheck, reviewEscClosed }));

  // =========================================================================
  // 5o. SEASONAL OPPORTUNITY LOCKED-TREND CUES (SUMMER 1 BOARD + GAZETTE + SHRINE)
  // =========================================================================
  // On Day 29 (Summer 1), verify Board & Gazette explicitly mark locked Summer
  // trending themes so players know to unlock them in Research Lab instead of hunting Pitch!
  if (!(await page.locator("#studio-drawer.open").count())) {
    await page.click("#btn-studio");
    await page.waitForSelector("#studio-drawer.open", { timeout: 5000 });
  }
  await page.click('.drawer-tab[data-tab="story"]');
  await page.waitForTimeout(150);
  const summerBoardLockCheck = await page.evaluate(() => {
    const tyc = window.__SV_DIORAMA__.hud.state?.journey?.tycoon;
    const lockedIds = new Set((tyc?.topics || []).filter((t) => t.unlocked === false).map((t) => String(t.id)));
    const favIds = (tyc?.calendar?.favoredTopics || []).map((t) => String(t.id || t));
    const hasLockedFav = favIds.some((id) => lockedIds.has(id));
    const trendLine = document.querySelector("#season-timeline-card .card-sub")?.textContent?.replace(/\s+/g, " ").trim() || "";
    return { season: tyc?.calendar?.season, favIds, hasLockedFav, trendLine };
  });
  if (summerBoardLockCheck.hasLockedFav && !summerBoardLockCheck.trendLine.includes("🔒 Research")) {
    throw new Error(`Expected Board trend line to flag locked Summer trend with 🔒 Research: ${JSON.stringify(summerBoardLockCheck)}`);
  }
  if (summerBoardLockCheck.hasLockedFav) {
    const jumpBtnExists = await page.locator("#btn-board-jump-rd").count();
    if (!jumpBtnExists) {
      throw new Error("Expected #btn-board-jump-rd waypoint button when a Summer trending theme is research-locked");
    }
    await page.click("#btn-board-jump-rd");
    await page.waitForTimeout(180);
    const rdJumpCheck = await page.evaluate(() => {
      const rd = document.getElementById("board-rd-details");
      const body = document.getElementById("drawer-body");
      const rdRect = rd?.getBoundingClientRect();
      const bodyRect = body?.getBoundingClientRect();
      const btns = [...(rd?.querySelectorAll(".btn-row-wrap button") || [])].map((b) => ({
        text: b.textContent?.trim() || "",
        title: b.title || "",
        disabled: b.disabled,
        kind: b.dataset.researchKind || "",
        trending: b.dataset.trending || "",
      }));
      return {
        rdOpen: Boolean(rd?.open),
        rdVisible: Boolean(rdRect && bodyRect && rdRect.top < bodyRect.bottom - 10 && rdRect.bottom > bodyRect.top + 10),
        focusedInRd: Boolean(document.activeElement?.closest("#board-rd-details")),
        guidance: document.getElementById("board-rd-guidance")?.textContent?.trim() || "",
        firstBtn: btns[0] || null,
        allHaveTitles: btns.every((b) => b.title.length > 0),
        genreSpecVisible: btns.filter((b) => b.kind === "type").every((b) => /\dd\/\$/.test(b.text)),
      };
    });
    if (!rdJumpCheck.rdOpen || !rdJumpCheck.rdVisible || !rdJumpCheck.focusedInRd) {
      throw new Error(`Expected #btn-board-jump-rd to open, scroll to, and focus Research Lab: ${JSON.stringify(rdJumpCheck)}`);
    }
    if (rdJumpCheck.firstBtn?.trending !== "true" || !rdJumpCheck.firstBtn?.text.includes("🔥")) {
      throw new Error(`Expected trending locked theme to sort first with 🔥 badge in Research Lab: ${JSON.stringify(rdJumpCheck)}`);
    }
    if (!rdJumpCheck.allHaveTitles || !rdJumpCheck.genreSpecVisible || !rdJumpCheck.guidance.includes("Pitching needs no research.")) {
      throw new Error(`Expected Research Lab guidance, titles, and genre specs: ${JSON.stringify(rdJumpCheck)}`);
    }
  }
  await page.click("#btn-drawer-close");
  await page.waitForTimeout(120);
  await page.click("#btn-mail");
  await page.waitForSelector("#morning-gazette-modal", { timeout: 5000 });
  const summerGazetteLockCheck = await page.evaluate(() => ({
    trendBar: document.querySelector(".gazette-trend-bar")?.textContent?.replace(/\s+/g, " ").trim() || "",
  }));
  if (summerBoardLockCheck.hasLockedFav && !summerGazetteLockCheck.trendBar.includes("🔒 R&D")) {
    throw new Error(`Expected Gazette trend bar to flag locked Summer trend with 🔒 R&D: ${JSON.stringify(summerGazetteLockCheck)}`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(140);
  console.log("SEASONAL_LAUNCH_WINDOW_AND_LOCKED_TRENDS_PASS:", JSON.stringify({ summerBoardLockCheck, summerGazetteLockCheck }));

  if (errors.length > 0) throw new Error(`Browser errors detected:\n${errors.join("\n")}`);

  const pyOut = execFileSync(
    "/usr/bin/python3",
    [
      resolve(REPO, "tools/analyze_motion_and_gif.py"),
      "--motion-dir",
      MOTION_DIR,
      "--motion-preview",
      MOTION_PREVIEW,
      "--seasons-dir",
      SEASONS_DIR,
      "--seasons-preview",
      SEASONS_PREVIEW,
      "--gif-frames",
      GIF_FRAMES,
    ],
    { encoding: "utf8" },
  );
  console.log(pyOut.trim());
  console.log("PLAYTEST_WEB_DIORAMA_V13_PASS: 0 errors, Craft Focus Pills & Readiness Bar, Launch-Day Bunting & Ledger->Gazette Flow, Enoden Coastal Showcase & Commemorative Train Poster, Shortcut Hygiene, Morning Gazette, Wardrobe/Crest, Post-Mortem, CRT Medals, 4-Season GPU proof, 3 viewports, ALL 5 walkable scenes motion-verified & OPFS reload verified!");
} finally {
  if (touchContext) await touchContext.close();
  if (context) await context.close();
  rmSync(touchProfileDir, { recursive: true, force: true });
  rmSync(profileDir, { recursive: true, force: true });
  server.kill("SIGTERM");
}
