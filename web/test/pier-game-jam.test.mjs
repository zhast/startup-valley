import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { once } from "node:events";
import test from "node:test";
import { chromium } from "playwright-core";

const distApp = resolve(import.meta.dirname, "../dist-app");
const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
};

async function startDistAppServer() {
  const server = createServer(async (req, res) => {
    const cleanPath = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    let filePath = join(distApp, cleanPath === "/" ? "index.html" : cleanPath);
    if (!existsSync(filePath)) filePath = join(distApp, "index.html");
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    });
    res.end(await readFile(filePath));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}/` };
}

async function waitBoot(page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.waitForFunction(
      () => {
        const st = window.StartupValleyWorker?.diagnostics?.().state;
        return st === "failed" || Boolean(st === "ready" && window.__SV_DIORAMA__?.app?.getScene?.() && window.__SV_DIORAMA__?.hud?.state);
      },
      undefined,
      { timeout: 25_000 },
    );
    const diag = await page.evaluate(() => window.StartupValleyWorker?.diagnostics?.() ?? null);
    if (diag?.state === "ready") {
      await page.waitForTimeout(250);
      return;
    }
    if (attempt < 2) {
      await page.waitForTimeout(350);
      await page.reload({ waitUntil: "domcontentloaded" });
    } else {
      throw new Error(`Worker failed to boot: ${JSON.stringify(diag)}`);
    }
  }
}

async function dismissAll(page) {
  await page.locator("#btn-open-shoji").waitFor({ state: "visible", timeout: 1200 }).catch(() => {});
  if (await page.locator("#btn-open-shoji").isVisible().catch(() => false)) {
    await page.locator("#btn-open-shoji").click();
    await page.waitForTimeout(180);
  }
  for (let i = 0; i < 12; i++) {
    const busy = await page.evaluate(() =>
      Boolean(
        window.__SV_DIORAMA__?.hud?.dialogue?.isOpen?.() ||
          window.__SV_DIORAMA__?.hud?.modals?.isOpen?.() ||
          window.__SV_DIORAMA__?.hud?.crt?.isOpen?.(),
      ),
    );
    if (!busy) break;
    if (await page.locator("#dialogue-close").isVisible().catch(() => false)) {
      await page.locator("#dialogue-close").click();
      await page.waitForTimeout(120);
      continue;
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(120);
  }
}

async function seedJamSave(page, { unlockedCh7, withActiveBuild }) {
  await page.evaluate(
    async ({ ch7, activeBuild }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
      await worker.startProject({ topicId: "gaming", typeId: "template_pack", size: "short" });
      b = await worker.bootstrap();
      const p1 = b.journey?.tycoon?.developing?.id;
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      if (p1 && b.journey?.tycoon?.developing?.ready) await worker.releaseProject(p1);
      for (let d = 0; d < 4; d++) {
        b = await worker.bootstrap();
        await worker.endDay(Number(b.clock?.day ?? 2));
      }
      if (activeBuild) {
        await worker.startProject({ topicId: "cooking", typeId: "course" });
      }
      b = await worker.bootstrap();
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = ch7 ? [1, 2, 3, 4, 5, 6, 7] : [1, 2];
      st.highestChapter = ch7 ? 7 : 2;
      st.jamCartridges = [];
      st.unlockedMilestones = [];
      st.annualAwardYearsSeen = [1, 2, 3];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true);
    },
    { ch7: unlockedCh7, activeBuild: withActiveBuild },
  );
  await page.waitForTimeout(150);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitBoot(page);
  await dismissAll(page);
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setClockSpeed(0);
    window.__SV_DIORAMA__.app.setMinuteOfDay(540, true);
  });
}

async function openExpoBooth(page) {
  await page.keyboard.press("m");
  await page.waitForSelector("#world-map-modal");
  await page.locator('#world-map-modal .btn-travel-scene[data-scene="expo"]').click();
  await page.waitForFunction(() => window.__SV_DIORAMA__.app.getScene() === "expo", undefined, { timeout: 6000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    const booth = app.loaded?.manifest?.stations?.find((s) => s.id === "expo-booth");
    if (booth && app.founder) {
      app.founder.clearPath();
      app.founder.setPosition(booth.x, booth.y + 10);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }
  });
  await page.waitForTimeout(250);
  await page.keyboard.press("e");
  await page.waitForSelector("#expo-booth-modal");
}

test(
  "real Chromium: Pier Game Jam stays gated before Ch. 7 on Expo Pier, maintains modal keyboard focus across all 3 steps, states zero cost/day, and persists on reload",
  { timeout: 120_000 },
  async (t) => {
    if (!existsSync(join(distApp, "index.html"))) {
      t.skip("dist-app not built; run npm run build:app before browser regression");
      return;
    }
    const { server, url } = await startDistAppServer();
    const browser = await chromium.launch({ executablePath, headless: true });
    t.after(async () => {
      await browser.close();
      server.close();
    });

    // 1. Pre-Chapter 7 locked control: Expo Pier Booth must NOT expose Year 2 Pier Game Jam yet
    const lockedCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const lockedPage = await lockedCtx.newPage();
    await lockedPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(lockedPage);
    await seedJamSave(lockedPage, { unlockedCh7: false, withActiveBuild: false });
    await openExpoBooth(lockedPage);
    assert.equal(
      await lockedPage.locator("#btn-expo-pier-jam").isVisible().catch(() => false),
      false,
      "Expo Pier Booth must not expose the Year 2 Pier Game Jam before Chapter 7 unlock",
    );
    await lockedCtx.close();

    // 2. Unlocked Chapter 7 engage flow (keyboard focus across Steps 0 -> 1 -> 2, free/0-day clarity, opt-out check & reload persistence)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await seedJamSave(page, { unlockedCh7: true, withActiveBuild: true });

    const before = await page.evaluate(() => ({
      day: Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0),
      cash: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
      devId: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.id ?? null,
    }));

    await openExpoBooth(page);
    const jamBtn = page.locator("#btn-expo-pier-jam");
    assert.equal(await jamBtn.isVisible(), true);
    await jamBtn.click();
    await page.waitForSelector("#pier-game-jam-modal");
    await page.waitForTimeout(150);

    // Step 0: focus must land inside modal and copy must clarify free / 0 office days spent
    const step0 = await page.evaluate(() => ({
      inModal: Boolean(document.activeElement?.closest?.("#pier-game-jam-modal")),
      text: document.querySelector("#pier-game-jam-modal")?.textContent?.replace(/\s+/g, " ") || "",
    }));
    assert.equal(step0.inModal, true, "Step 0 must place keyboard focus inside #pier-game-jam-modal");
    assert.match(step0.text, /free.*0 office days|0 office days.*free|\$0.*0 office days/i, "Step 0 must clearly state free / 0 office days cost");

    // Advance Step 0 -> Step 1 via keyboard Enter on focused modifier card
    await page.keyboard.press("Enter");
    await page.waitForSelector("#pier-game-jam-modal .jam-crisis-btn");
    await page.waitForTimeout(150);
    const step1FocusInModal = await page.evaluate(() => Boolean(document.activeElement?.closest?.("#pier-game-jam-modal")));
    assert.equal(step1FocusInModal, true, "Step 1 must keep keyboard focus inside #pier-game-jam-modal");

    // Finish Step 1 -> Step 2 via keyboard Enter on focused crisis card
    await page.keyboard.press("Enter");
    await page.waitForSelector("#btn-jam-play-crt");
    await page.waitForTimeout(150);
    const step2 = await page.evaluate(() => ({
      inModal: Boolean(document.activeElement?.closest?.("#pier-game-jam-modal")),
      toast: document.querySelector("#hud-toast")?.textContent?.trim() || "",
    }));
    assert.equal(step2.inModal, true, "Step 2 must keep keyboard focus inside #pier-game-jam-modal");
    assert.match(step2.toast, /48-Hour Pier Jammer/i, "Completion toast must preserve the newly unlocked milestone celebration");

    const after = await page.evaluate(() => {
      const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      return {
        day: Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0),
        cash: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
        devId: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.id ?? null,
        jams: story.jamCartridges || [],
        milestones: story.unlockedMilestones || [],
      };
    });
    assert.equal(after.day, before.day, "Pier Game Jam must not spend an office day");
    assert.equal(after.cash, before.cash, "Pier Game Jam must not spend studio cash");
    assert.equal(after.devId, before.devId, "Pier Game Jam must leave active build untouched");
    assert.equal(after.jams.length, 1);
    assert.ok(after.milestones.includes("pier_game_jam"));

    // Reload persistence
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);
    const reloadedJams = await page.evaluate(() => JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").jamCartridges || []);
    assert.equal(reloadedJams.length, 1, "Minted Jam Cartridge must persist across OPFS reload");
    await ctx.close();

    // 3. Opt-out mid-jam (Step 1 Escape) on narrow emulated touch (390x844) must leave state clean
    const mobCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await seedJamSave(mobPage, { unlockedCh7: true, withActiveBuild: true });
    const mobBefore = await mobPage.evaluate(() => ({
      day: Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0),
      cash: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
      devId: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.id ?? null,
    }));
    await openExpoBooth(mobPage);
    await mobPage.locator("#btn-expo-pier-jam").tap();
    await mobPage.waitForSelector("#pier-game-jam-modal .jam-choice-card");
    await mobPage.locator("#pier-game-jam-modal .jam-choice-card").first().tap();
    await mobPage.waitForSelector("#pier-game-jam-modal .jam-crisis-btn");
    await mobPage.locator("#btn-jam-close").tap();
    await mobPage.waitForTimeout(150);
    const mobAfterOptOut = await mobPage.evaluate(() => ({
      modalOpen: Boolean(document.querySelector("#pier-game-jam-modal")),
      day: Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0),
      cash: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
      devId: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.id ?? null,
      jams: JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").jamCartridges || [],
    }));
    assert.equal(mobAfterOptOut.modalOpen, false);
    assert.equal(mobAfterOptOut.day, mobBefore.day);
    assert.equal(mobAfterOptOut.cash, mobBefore.cash);
    assert.equal(mobAfterOptOut.devId, mobBefore.devId);
    assert.equal(mobAfterOptOut.jams.length, 0, "Opting out mid-jam must not mint a cartridge");
    await mobCtx.close();
  },
);
