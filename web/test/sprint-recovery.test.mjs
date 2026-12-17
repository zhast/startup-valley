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
      await page.waitForTimeout(240);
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
  for (let i = 0; i < 10; i++) {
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

async function seedSave(page, mode) {
  await page.evaluate(async (armMode) => {
    const { worker, hud } = window.__SV_DIORAMA__;
    await worker.hire("mira");
    let b = await worker.bootstrap();
    await worker.startProject({ topicId: "gaming", typeId: "course", size: "catalog", staffIds: ["founder", "mira"] });
    b = await worker.bootstrap();
    if (armMode === "resting_mid" || armMode === "resting_old_armed") {
      await worker.endDay(Number(b.clock?.day ?? 1)); // Day 1 -> Day 2 (1/3d)
      b = await worker.bootstrap();
      await worker.crunch();
      b = await worker.bootstrap();
      await worker.endDay(Number(b.clock?.day ?? 2)); // Day 2 -> Day 3 (2/3d, crunch="resting", bugs=2)
      b = await worker.bootstrap();
      if (armMode === "resting_old_armed") {
        // Simulates a pre-fix save that already had fixBugs armed on a resting day
        await worker.fixBugs();
        b = await worker.bootstrap();
      }
    } else if (armMode === "resting_ready") {
      await worker.endDay(Number(b.clock?.day ?? 1)); // 1/3d
      b = await worker.bootstrap();
      await worker.endDay(Number(b.clock?.day ?? 2)); // 2/3d
      b = await worker.bootstrap();
      await worker.crunch();
      b = await worker.bootstrap();
      await worker.endDay(Number(b.clock?.day ?? 3)); // 3/3d ready=true, crunch="resting", bugs>=1
      b = await worker.bootstrap();
    } else if (armMode === "ordinary_idle_bugs") {
      // Day 1 balanced + Day 2 focused on Design -> creates 2 spread bugs with crunch="idle" (matched to resting_mid!)
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      await worker.setDayPlan("design");
      await worker.endDay(Number(b.clock?.day ?? 2));
      b = await worker.bootstrap();
    }
    localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1, 2];
    st.highestChapter = 2;
    st.annualAwardYearsSeen = [1, 2, 3];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    await hud.syncFromBootstrap(b, true, true);
  }, mode);
  await page.waitForTimeout(140);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitBoot(page);
  await dismissAll(page);
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setClockSpeed(0);
    window.__SV_DIORAMA__.app.setMinuteOfDay(540, true);
  });
}

test(
  "real Chromium: Sprint Recovery distinguishes resting today from Fix & End Day, guards Squash/Spike tactics, handles already-armed and ready saves, and preserves ordinary bug-fix control on narrow touch",
  { timeout: 150_000 },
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

    // 1. Desktop keyboard (1280x720): reloaded Sprint Recovery mid-build (2/3d, 2 bugs, crunch="resting")
    const restCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const restPage = await restCtx.newPage();
    await restPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(restPage);
    await seedSave(restPage, "resting_mid");

    const restWorld = await restPage.evaluate(() => ({
      crunch: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.crunch?.state,
      bugs: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.count,
      worldCue: window.__SV_DIORAMA__.app.getActiveWorldCue(),
      endDayBtn: document.querySelector("#btn-end-day")?.textContent?.trim(),
      pillRestBadge: document.querySelector("#pill-crunch-resting")?.textContent?.trim() || null,
    }));
    assert.equal(restWorld.crunch, "resting");
    assert.ok(restWorld.bugs >= 1);
    assert.equal(restWorld.worldCue?.label, "Rest Day");
    assert.equal(restWorld.endDayBtn, "Rest & End Day");
    assert.match(restWorld.pillRestBadge || "", /Resting/i);

    await restPage.keyboard.press("1");
    await restPage.waitForTimeout(220);
    const restCard = await restPage.evaluate(() => ({
      restTag: document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="crunch-resting"]')?.textContent?.trim() || null,
      banner: document.querySelector("#build-guidance-note")?.textContent?.trim() || "",
      primaryBtn: document.querySelector("#btn-work-end-day")?.textContent?.trim() || "",
      squashDisabled: Boolean(document.querySelector("#btn-squash-bugs")?.disabled),
      squashLabel: document.querySelector("#btn-squash-bugs")?.textContent?.trim() || "",
      spikeDisabled: Boolean(document.querySelector("#btn-research-spike")?.disabled),
      spikeLabel: document.querySelector("#btn-research-spike")?.textContent?.trim() || "",
      tacticsSummary: document.querySelector("#build-tactics-summary")?.textContent?.replace(/\s+/g, " ").trim() || "",
      crunchLabel: [...document.querySelectorAll("#build-tactics-details button")].find((b) => /resting|sprint/i.test(b.textContent || ""))?.textContent?.trim() || "",
    }));
    assert.match(restCard.restTag || "", /Resting Today \(0 craft\)/i);
    assert.match(restCard.banner, /resting from Focus Sprint today.*0 personal craft/i);
    assert.match(restCard.primaryBtn, /Rest & End Day/i);
    assert.equal(restCard.squashDisabled, true, "Squash Bugs must be disabled on a 0-craft resting day");
    assert.match(restCard.squashLabel, /Resting/i);
    assert.equal(restCard.spikeDisabled, true, "Research Spike must be disabled on a 0-craft resting day");
    assert.match(restCard.tacticsSummary, /Resting Today/i);
    assert.match(restCard.crunchLabel, /Resting Today/i);
    assert.doesNotMatch(restCard.crunchLabel, /Tomorrow/i);

    // End the recovery day cleanly, wake up on Day 4 (crunch="idle", ready=true, bugs=2), then squash bugs -> clears to 0!
    await restPage.locator("#btn-work-end-day").click();
    await restPage.waitForSelector("#day-ledger-modal");
    await restPage.locator("#btn-ledger-wake").click();
    await restPage.waitForTimeout(260);
    await dismissAll(restPage);
    await restPage.keyboard.press("1");
    await restPage.waitForTimeout(220);

    const day4AfterRest = await restPage.evaluate(() => ({
      crunch: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.crunch?.state,
      bugs: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.count,
      squashDisabled: Boolean(document.querySelector("#btn-squash-bugs")?.disabled),
    }));
    assert.equal(day4AfterRest.crunch, "idle");
    assert.ok(day4AfterRest.bugs >= 1);
    assert.equal(day4AfterRest.squashDisabled, false, "Squash Bugs must re-enable after recovery day finishes");
    await restPage.locator("#btn-squash-bugs").click();
    await restPage.waitForTimeout(220);
    await restPage.locator("#btn-work-end-day").click();
    await restPage.waitForSelector("#day-ledger-modal");
    const day5Cleared = await restPage.evaluate(() => ({
      bugs: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.count,
    }));
    assert.equal(day5Cleared.bugs, 0, "Bug-squash pass run after recovery day must actually clear bugs");
    await restCtx.close();

    // 2. Pre-fix already-armed old save (resting + bugsFixing=true) AND Ready+Resting save (sequential, 1 context at a time)
    const oldCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const oldPage = await oldCtx.newPage();
    await oldPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(oldPage);
    await seedSave(oldPage, "resting_old_armed");
    await oldPage.keyboard.press("1");
    await oldPage.waitForTimeout(220);
    const oldSnap = await oldPage.evaluate(() => ({
      endDayBtn: document.querySelector("#btn-end-day")?.textContent?.trim() || "",
      cardBtn: document.querySelector("#btn-work-end-day")?.textContent?.trim() || "",
      banner: document.querySelector("#build-guidance-note")?.textContent?.trim() || "",
      squashLabel: document.querySelector("#btn-squash-bugs")?.textContent?.trim() || "",
    }));
    assert.equal(oldSnap.endDayBtn, "Rest & End Day", "Already-armed old save on resting day must not claim Fix & End Day");
    assert.match(oldSnap.cardBtn, /Rest & End Day/i);
    assert.match(oldSnap.banner, /already-armed bug pass clears 0 bugs/i);
    assert.match(oldSnap.squashLabel, /0 Today/i);
    await oldCtx.close();

    const readyCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const readyPage = await readyCtx.newPage();
    await readyPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(readyPage);
    await seedSave(readyPage, "resting_ready");
    await readyPage.keyboard.press("1");
    await readyPage.waitForTimeout(220);
    const readySnap = await readyPage.evaluate(() => ({
      ready: Boolean(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.ready),
      crunch: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.crunch?.state,
      shipBtnVisible: Boolean(document.querySelector("#btn-ship-release")),
      banner: document.querySelector("#build-guidance-note")?.textContent?.trim() || "",
    }));
    assert.equal(readySnap.ready, true);
    assert.equal(readySnap.crunch, "resting");
    assert.equal(readySnap.shipBtnVisible, true, "Ready+resting build must keep Ship Release available");
    assert.doesNotMatch(readySnap.banner, /work.*resumes tomorrow/i);
    await readyCtx.close();

    // 3. Ordinary control (crunch="idle", bugs>=1) on narrow emulated touch (390x844): Squash Bugs works immediately!
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await seedSave(mobPage, "ordinary_idle_bugs");
    await mobPage.locator("#btn-studio").tap();
    await mobPage.waitForTimeout(240);
    const ctrlBefore = await mobPage.evaluate(() => ({
      crunch: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.crunch?.state,
      bugs: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.count,
      squashDisabled: Boolean(document.querySelector("#btn-squash-bugs")?.disabled),
      restTagPresent: Boolean(document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="crunch-resting"]')),
    }));
    assert.equal(ctrlBefore.crunch, "idle");
    assert.ok(ctrlBefore.bugs >= 1, "Ordinary control must have at least 1 spread bug");
    assert.equal(ctrlBefore.squashDisabled, false, "Ordinary idle build must allow immediate Squash Bugs");
    assert.equal(ctrlBefore.restTagPresent, false);

    await mobPage.locator("#btn-squash-bugs").tap();
    await mobPage.waitForTimeout(220);
    assert.equal(await mobPage.locator("#btn-end-day").textContent(), "Fix & End Day");
    await mobPage.locator("#btn-work-end-day").tap();
    await mobPage.waitForSelector("#day-ledger-modal");
    const ctrlAfter = await mobPage.evaluate(() => ({
      bugs: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.count,
      cleared: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.bugs?.cleared,
    }));
    assert.ok(ctrlAfter.cleared >= 2, `Ordinary control Fix & End Day must clear bugs (cleared=${ctrlAfter.cleared})`);
    assert.ok(ctrlAfter.bugs < ctrlBefore.bugs, `Ordinary control bug count must drop (${ctrlBefore.bugs} -> ${ctrlAfter.bugs})`);
    await mobCtx.close();
  },
);
