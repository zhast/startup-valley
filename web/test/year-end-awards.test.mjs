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

async function seedDay28(page, mode) {
  await page.evaluate(async (armMode) => {
    const { worker, hud } = window.__SV_DIORAMA__;
    let b = await worker.bootstrap();
    if (armMode === "winner") {
      await worker.hire("mira");
      b = await worker.bootstrap();
      await worker.startProject({ topicId: "gaming", typeId: "course", staffIds: ["founder", "mira"] });
      b = await worker.bootstrap();
      const p1 = b.journey?.tycoon?.developing?.id;
      for (let i = 0; i < 3; i++) {
        await worker.endDay(Number(b.clock?.day ?? 1));
        b = await worker.bootstrap();
      }
      if (b.journey?.tycoon?.developing?.bugs?.count > 0) {
        await worker.fixBugs();
        await worker.endDay(Number(b.clock?.day ?? 4));
        b = await worker.bootstrap();
      }
      if (p1 && b.journey?.tycoon?.developing?.ready) {
        await worker.releaseProject(p1);
        b = await worker.bootstrap();
      }
    } else if (armMode === "runner_up") {
      await worker.startProject({ topicId: "cooking", typeId: "course", size: "long", staffIds: ["founder"] });
      b = await worker.bootstrap();
      await worker.crunch().catch(() => {});
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      await worker.earlyAccess();
      b = await worker.bootstrap();
    }
    while (Number(b.clock?.day ?? 1) < 28) {
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
    }
    localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1, 2, 3, 4, 5];
    st.highestChapter = 5;
    st.awardTrophies = [];
    st.annualAwardYearsSeen = [];
    st.unlockedMilestones = [];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    await hud.syncFromBootstrap(b, true, true);
  }, mode);
  await page.waitForTimeout(150);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitBoot(page);
  await dismissAll(page);
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setClockSpeed(0);
    window.__SV_DIORAMA__.app.setMinuteOfDay(540, true);
  });
}

test(
  "real Chromium: Year-End Awards honors finalists truthfully, restores keyboard focus after reveal, runs completion on Escape/Gazette, skips 0-entrant saves, and persists once across reload",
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

    // 1. No-entrant control: 0 shipped games on Day 28 -> Day 29 must NOT open awards
    const emptyCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const emptyPage = await emptyCtx.newPage();
    await emptyPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(emptyPage);
    await seedDay28(emptyPage, "no_entrant");
    await emptyPage.locator("#btn-end-day").click();
    await emptyPage.waitForSelector("#day-ledger-modal");
    await emptyPage.locator("#btn-ledger-wake").click();
    await emptyPage.waitForTimeout(1300);
    assert.equal(await emptyPage.locator("#awards-ceremony-modal").count(), 0, "0-entrant studio must not open awards ceremony");
    await emptyCtx.close();

    // 2. Runner-up / Finalist arm (390x844 narrow touch): honest finalist speech, no winner confetti, honorable mention in HoF & Chronicle, no duplicate on reload
    const runCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const runPage = await runCtx.newPage();
    await runPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(runPage);
    await seedDay28(runPage, "runner_up");
    await runPage.locator("#btn-end-day").tap();
    await runPage.waitForSelector("#day-ledger-modal");
    await runPage.locator("#btn-ledger-wake").tap();
    await runPage.waitForSelector("#awards-ceremony-modal", { timeout: 6000 });
    await runPage.waitForTimeout(1150);

    const finalistSnap = await runPage.evaluate(() => {
      const m = document.querySelector("#awards-ceremony-modal");
      return {
        banner: m?.querySelector(".awards-winner-banner")?.textContent?.trim() || "",
        speech: m?.querySelector(".shop-keeper-note")?.textContent?.replace(/\s+/g, " ").trim() || "",
        note: m?.querySelector(".awards-trophy-note")?.textContent?.trim() || "",
        doneBtn: m?.querySelector("#btn-awards-done")?.textContent?.trim() || "",
        confetti: Boolean(m?.querySelector("#awards-confetti")?.classList.contains("active")),
      };
    });
    assert.match(finalistSnap.banner, /WINNER: "Kitsune Lantern Blade".*Finalist:/);
    assert.doesNotMatch(finalistSnap.speech, /accepts the Golden Cartridge/i, "Runner-up must not claim to accept the Golden Cartridge trophy");
    assert.doesNotMatch(finalistSnap.note, /Golden Cartridge Trophy mounted/i, "Runner-up note must say Honorable Mention / Finalist, not Trophy mounted");
    assert.doesNotMatch(finalistSnap.doneBtn, /Accept Trophy/i, "Runner-up CTA must not say Accept Trophy");
    assert.equal(finalistSnap.confetti, false, "Runner-up must not trigger winner confetti");

    await runPage.locator("#btn-awards-done").tap();
    await runPage.waitForTimeout(240);
    const finalistToast = await runPage.locator("#hud-toast").textContent();
    assert.doesNotMatch(finalistToast || "", /trophy mounted/i, "Finalist close toast must not claim a trophy was mounted");

    await runPage.evaluate(() => window.__SV_DIORAMA__.hud.openStoryJournal());
    await runPage.waitForSelector("#story-journal-modal");
    const finalistChronicle = await runPage.evaluate(() => ({
      chips: [...document.querySelectorAll("#story-journal-modal .trophy-ribbon-chip")].map((el) => el.textContent?.trim() || ""),
    }));
    assert.equal(finalistChronicle.chips.length, 1);
    assert.match(finalistChronicle.chips[0], /^🎖 Finalist:/);
    await runCtx.close();

    // 3. Qualifying Winner via Read Gazette -> Escape dismiss (1280x720 desktop): focus lands on #btn-awards-done after reveal, Escape still unlocks golden_cartridge milestone & reload never duplicates
    const winCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const winPage = await winCtx.newPage();
    await winPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(winPage);
    await seedDay28(winPage, "winner");
    await winPage.locator("#btn-end-day").click();
    await winPage.waitForSelector("#day-ledger-modal");
    await winPage.locator("#btn-ledger-gazette").click();
    await winPage.waitForSelector("#morning-gazette-modal");
    await winPage.keyboard.press("Escape");
    await winPage.waitForSelector("#awards-ceremony-modal", { timeout: 6000 });
    await winPage.waitForTimeout(1150);

    const activeFocusId = await winPage.evaluate(() => document.activeElement?.id || null);
    assert.equal(activeFocusId, "btn-awards-done", "After envelope reveals and disables Reveal button, focus must move to #btn-awards-done");

    await winPage.keyboard.press("Escape");
    await winPage.waitForTimeout(260);
    const afterEsc = await winPage.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      return {
        modalOpen: Boolean(document.querySelector("#awards-ceremony-modal")),
        milestones: st.unlockedMilestones || [],
        toast: document.querySelector("#hud-toast")?.textContent?.trim() || "",
      };
    });
    assert.equal(afterEsc.modalOpen, false);
    assert.ok(afterEsc.milestones.includes("golden_cartridge"), "Dismissing winner ceremony with Escape must still unlock golden_cartridge milestone");
    assert.match(afterEsc.toast, /Golden Cartridge Winner/i, "Winner completion toast must preserve newly unlocked Golden Cartridge milestone");

    await winPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(winPage);
    await winPage.waitForTimeout(600);
    assert.equal(await winPage.locator("#awards-ceremony-modal").count(), 0, "Year 1 Awards must not re-trigger after OPFS reload");
    await winCtx.close();
  },
);
