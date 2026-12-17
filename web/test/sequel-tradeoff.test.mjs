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

async function openProjects(page, isTouch) {
  const isOpen = await page.evaluate(() => Boolean(window.__SV_DIORAMA__?.hud?.drawerOpen));
  if (!isOpen) {
    if (isTouch) await page.locator("#btn-studio").tap();
    else await page.locator("#btn-studio").click();
    await page.waitForTimeout(240);
  }
  const tabBtn = page.locator('.drawer-tab[data-tab="projects"]');
  if (isTouch) await tabBtn.tap();
  else await tabBtn.click();
  await page.waitForTimeout(200);
}

async function seedCompletedGameSave(page, { salesComplete }) {
  await page.evaluate(
    async ({ complete }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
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
      const salesDays = complete ? 4 : 1;
      for (let i = 0; i < salesDays; i++) {
        await worker.endDay(Number(b.clock?.day ?? 4));
        b = await worker.bootstrap();
      }
      if (complete && b.journey?.tycoon?.engine?.enabled) {
        await worker.buyEngine("whop_kit").catch(() => {});
        b = await worker.bootstrap();
      }
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = [1, 2, 3];
      st.highestChapter = 3;
      st.annualAwardYearsSeen = [1, 2, 3];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true);
    },
    { complete: salesComplete },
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

test(
  "real Chromium: Sequel button states build days & +1 score carry, scrolls active build into view, persists carryover across reload, cancels cleanly, and avoids sequel-on-sequel advice",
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

    // 1. Ineligible while still selling control
    const sellCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const sellPage = await sellCtx.newPage();
    await sellPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(sellPage);
    await seedCompletedGameSave(sellPage, { salesComplete: false });
    await openProjects(sellPage, false);
    const hasSeqWhileSelling = await sellPage.locator("[data-product-id] button", { hasText: /Sequel/i }).count();
    assert.equal(hasSeqWhileSelling, 0, "Still-selling original must not expose Sequel action yet");
    await sellCtx.close();

    // 2. Desktop Sequel start -> scroll-to-top -> cancel -> restart -> reload -> launch post-mortem check
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await seedCompletedGameSave(page, { salesComplete: true });
    await openProjects(page, false);

    await page.evaluate(() => document.querySelector("[data-product-id]")?.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(120);
    const seqBtn = page.locator("[data-product-id] button", { hasText: /Sequel/i }).first();
    const btnText = (await seqBtn.textContent())?.trim() || "";
    assert.match(btnText, /Sequel.*2d.*\+1 score/i, `Sequel button must state exact 2d & +1 score carry upfront, got: ${btnText}`);

    await seqBtn.click();
    await page.waitForTimeout(260);
    const afterStart = await page.evaluate(() => {
      const body = document.querySelector("#drawer-body");
      const card = document.querySelector(".active-build-card");
      const cRect = card?.getBoundingClientRect();
      const bRect = body?.getBoundingClientRect();
      return {
        scrollTop: body ? Math.round(body.scrollTop) : -1,
        activeHeaderVisible: Boolean(cRect && bRect && cRect.top >= bRect.top - 4 && cRect.top < bRect.bottom),
        seqTag: document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="sequel"]')?.textContent?.trim() || null,
        devDaysRequired: Number(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.devDaysRequired ?? 0),
        devEngine: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.engine ?? null,
      };
    });
    assert.equal(afterStart.scrollTop, 0, "Starting a sequel must scroll drawer to the top active build");
    assert.equal(afterStart.activeHeaderVisible, true);
    assert.equal(afterStart.devDaysRequired, 2, "3d Cozy RPG sequel must take 2d (-1d)");
    assert.equal(afterStart.devEngine, null, "Sequel does not inherit Kuma2D engine");
    assert.match(afterStart.seqTag || "", /Sequel.*−1d.*\+1 score/i);

    // Cancel build -> verify original re-enables Sequel button
    await page.locator("#build-tactics-details summary").click();
    await page.waitForTimeout(120);
    await page.locator("#build-tactics-details button", { hasText: /Cancel Build/i }).click();
    await page.waitForTimeout(120);
    await page.locator("#build-tactics-details button", { hasText: /Confirm Cancel/i }).click();
    await page.waitForTimeout(260);
    const reEnabledCount = await page.locator("[data-product-id] button", { hasText: /Sequel/i }).count();
    assert.equal(reEnabledCount, 1, "Canceling a sequel must restore eligibility on the original release");

    // Start sequel again, complete Day 1, reload OPFS, finish & ship to verify Review Post-Mortem
    await page.evaluate(() => document.querySelector("[data-product-id]")?.scrollIntoView({ block: "center" }));
    await page.locator("[data-product-id] button", { hasText: /Sequel/i }).first().click();
    await page.waitForTimeout(260);
    await page.evaluate(() => window.__SV_DIORAMA__.hud.toggleDrawer(false));
    await page.locator("#btn-end-day").click();
    await page.waitForSelector("#day-ledger-modal");
    await page.locator("#btn-ledger-wake").click();
    await page.waitForTimeout(240);
    await dismissAll(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);
    await openProjects(page, false);
    const reloadedTag = await page.locator('#active-build-direction .build-dir-tag[data-dir-tag="sequel"]').textContent();
    assert.match(reloadedTag || "", /Sequel.*−1d.*\+1 score/i, "Reloaded sequel build must preserve Sequel carry tag");

    // Finish & ship sequel
    await page.evaluate(async () => {
      const { worker, hud } = window.__SV_DIORAMA__;
      let b = await worker.bootstrap();
      while (b.journey?.tycoon?.developing && !b.journey.tycoon.developing.ready) {
        await worker.endDay(Number(b.clock?.day ?? 1));
        b = await worker.bootstrap();
      }
      await hud.syncFromBootstrap(b, false, true);
    });
    await dismissAll(page);
    await openProjects(page, false);
    await page.locator(".active-build-card button", { hasText: /Ship/i }).first().click();
    await page.waitForSelector("#review-ceremony-modal");
    await page.waitForTimeout(2100);
    const review = await page.evaluate(() => ({
      pills: [...document.querySelectorAll("#review-postmortem .postmortem-pill")].map((el) => el.textContent?.replace(/\s+/g, " ").trim()),
      tip: document.querySelector("#review-postmortem .postmortem-tip")?.textContent?.trim() || "",
    }));
    assert.ok(
      review.pills.some((p) => /Sequel.*\+1 score/i.test(p)),
      `Sequel launch post-mortem must show Sequel (+1 score carry) pill, got: ${JSON.stringify(review.pills)}`,
    );
    assert.doesNotMatch(review.tip, /Spin up a Sequel/i, "Sequel review must not advise spinning up a sequel from a sequel");
    await ctx.close();

    // 3. Narrow emulated touch (390x844): tapping Sequel scrolls active build cleanly into view
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await seedCompletedGameSave(mobPage, { salesComplete: true });
    await openProjects(mobPage, true);
    await mobPage.evaluate(() => document.querySelector("[data-product-id]")?.scrollIntoView({ block: "center" }));
    await mobPage.waitForTimeout(120);
    const mobSeqBtn = mobPage.locator("[data-product-id] button", { hasText: /Sequel/i }).first();
    assert.match((await mobSeqBtn.textContent())?.trim() || "", /Sequel.*2d.*\+1 score/i);
    await mobSeqBtn.tap();
    await mobPage.waitForTimeout(260);
    const mobAfter = await mobPage.evaluate(() => ({
      scrollTop: Math.round(document.querySelector("#drawer-body")?.scrollTop ?? -1),
      seqTag: document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="sequel"]')?.textContent?.trim() || null,
    }));
    assert.equal(mobAfter.scrollTop, 0, "Mobile Sequel tap must scroll active build into view");
    assert.match(mobAfter.seqTag || "", /Sequel.*−1d.*\+1 score/i);
    await mobCtx.close();
  },
);
