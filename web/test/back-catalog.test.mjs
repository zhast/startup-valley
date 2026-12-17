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

async function seedTwoGamesAtDay(page, { targetDay, stillSelling }) {
  await page.evaluate(
    async ({ dayGoal, sellingOnly }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
      await worker.startProject({ topicId: "gaming", typeId: "template_pack", size: "short" });
      b = await worker.bootstrap();
      const p1 = b.journey?.tycoon?.developing?.id;
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      if (p1 && b.journey?.tycoon?.developing?.ready) {
        await worker.releaseProject(p1);
        b = await worker.bootstrap();
      }
      if (sellingOnly) {
        await worker.endDay(Number(b.clock?.day ?? 2));
        b = await worker.bootstrap();
      } else {
        await worker.startProject({ topicId: "gaming", typeId: "course" });
        b = await worker.bootstrap();
        const p2 = b.journey?.tycoon?.developing?.id;
        for (let i = 0; i < 3; i++) {
          await worker.endDay(Number(b.clock?.day ?? 2));
          b = await worker.bootstrap();
        }
        if (b.journey?.tycoon?.developing?.bugs?.count > 0) {
          await worker.fixBugs();
          await worker.endDay(Number(b.clock?.day ?? 5));
          b = await worker.bootstrap();
        }
        if (p2 && b.journey?.tycoon?.developing?.ready) {
          await worker.releaseProject(p2);
          b = await worker.bootstrap();
        }
        while (Number(b.clock?.day ?? 1) < dayGoal) {
          await worker.endDay(Number(b.clock?.day ?? 1));
          b = await worker.bootstrap();
        }
      }
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = [1, 2, 3, 4, 5];
      st.highestChapter = 5;
      st.annualAwardYearsSeen = [1, 2, 3];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true);
    },
    { dayGoal: targetDay, sellingOnly: stillSelling },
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
  "real Chromium: Back-Catalog shows per-game seasonal payout & next payday, persists across reload, reconciles Day 28 payday ledger, and handles Day-28 listing & still-selling controls",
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
    await seedTwoGamesAtDay(sellPage, { targetDay: 3, stillSelling: true });
    await openProjects(sellPage, false);
    assert.equal(await sellPage.locator("[data-product-id] button", { hasText: /Back-Catalog/i }).count(), 0);
    await sellCtx.close();

    // 2. Day 27 List Back-Catalog (1280x720 desktop) -> reload -> Day 28 Payday Ledger -> Delist
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await seedTwoGamesAtDay(page, { targetDay: 27, stillSelling: false });
    await openProjects(page, false);

    const beforeBtns = await page.evaluate(() =>
      [...document.querySelectorAll("[data-product-id]")].map((c) => {
        const b = [...c.querySelectorAll("button")].find((x) => /back-catalog/i.test(x.textContent || ""));
        return { pid: c.getAttribute("data-product-id"), text: b?.textContent?.trim() || null };
      }),
    );
    assert.equal(beforeBtns.length, 2);
    assert.match(beforeBtns[0].text || "", /Back-Catalog.*\+\$10\/season/i);
    assert.match(beforeBtns[1].text || "", /Back-Catalog.*\+\$12\/season/i);

    const cashBeforeList = await page.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
    // Pick the higher-paying 6/10 game (p1 -> +$12/season)!
    await page.locator('[data-product-id="p1"] button', { hasText: /Back-Catalog/i }).click();
    await page.waitForTimeout(240);
    const cashAfterList = await page.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
    assert.equal(cashAfterList, cashBeforeList, "Listing Back-Catalog must cost $0");

    // Reload OPFS and verify listed game shows next payday (Spring 28) while other game shows 1 slot full
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);
    await openProjects(page, false);
    const reloadedBtns = await page.evaluate(() =>
      [...document.querySelectorAll("[data-product-id]")].map((c) => {
        const b = [...c.querySelectorAll("button")].find((x) => /back-catalog/i.test(x.textContent || ""));
        return { pid: c.getAttribute("data-product-id"), text: b?.textContent?.trim() || null, disabled: Boolean(b?.disabled) };
      }),
    );
    const p1Btn = reloadedBtns.find((b) => b.pid === "p1");
    const p2Btn = reloadedBtns.find((b) => b.pid === "p2");
    assert.match(p1Btn?.text || "", /Back-Catalog.*\+\$12.*Spring 28.*×/i);
    assert.equal(p1Btn?.disabled, false);
    assert.match(p2Btn?.text || "", /1 slot full/i);
    assert.equal(p2Btn?.disabled, true);

    // Advance Day 27 -> Day 28 (no catalog payout yet), then Day 28 -> Day 29 (Payday: -$80 payroll + $12 catalog = -$68!)
    await page.evaluate(() => window.__SV_DIORAMA__.hud.toggleDrawer(false));
    await page.locator("#btn-end-day").click();
    await page.waitForSelector("#day-ledger-modal");
    assert.equal(await page.locator("#ledger-catalog-row").count(), 0, "Day 27 must not show Back-Catalog royalty row");
    await page.locator("#btn-ledger-wake").click();
    await page.waitForTimeout(240);
    await dismissAll(page);

    await page.locator("#btn-end-day").click();
    await page.waitForSelector("#day-ledger-modal");
    const paydayLedger = await page.evaluate(() => ({
      cashAfter: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
      catalogRow: document.querySelector("#ledger-catalog-row")?.textContent?.replace(/\s+/g, " ").trim() || null,
    }));
    assert.equal(paydayLedger.cashAfter, cashBeforeList - 8000 + 1200, "Day 28 payday must pay -$80 payroll + $12 Back-Catalog");
    assert.match(paydayLedger.catalogRow || "", /Back-Catalog Royalty.*\+\$12.*next Summer 28/i);
    await page.locator("#btn-ledger-wake").click();
    await page.waitForTimeout(240);
    await dismissAll(page);

    // Delist cleanly on Summer 1 and confirm both games reopen for listing
    await openProjects(page, false);
    await page.locator('[data-product-id="p1"] button', { hasText: /Back-Catalog/i }).click();
    await page.waitForTimeout(240);
    const afterDelist = await page.evaluate(() => window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.catalog?.productId ?? null);
    assert.equal(afterDelist, null);
    await ctx.close();

    // 3. Narrow touch (390x844): Listing ON Day 28 itself shows Summer 28 and pays $0 on Spring 28 payday
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await seedTwoGamesAtDay(mobPage, { targetDay: 28, stillSelling: false });
    await openProjects(mobPage, true);
    const mobStartCash = await mobPage.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
    await mobPage.locator('[data-product-id="p2"] button', { hasText: /Back-Catalog/i }).tap();
    await mobPage.waitForTimeout(240);
    const mobListedTxt = await mobPage.locator('[data-product-id="p2"] button', { hasText: /Back-Catalog/i }).textContent();
    assert.match(mobListedTxt || "", /Summer 28/i, "Listing ON Day 28 must clearly show Summer 28 as next payday");
    await mobPage.evaluate(() => window.__SV_DIORAMA__.hud.toggleDrawer(false));
    await mobPage.locator("#btn-end-day").tap();
    await mobPage.waitForSelector("#day-ledger-modal");
    const mobLedger = await mobPage.evaluate(() => ({
      cashAfter: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
      hasCatalogRow: Boolean(document.querySelector("#ledger-catalog-row")),
    }));
    assert.equal(mobLedger.cashAfter, mobStartCash - 8000, "Listing on Day 28 waits until Summer 28 (no Spring 28 check)");
    assert.equal(mobLedger.hasCatalogRow, false, "Day 28 ledger must NOT claim a payout when listed on Day 28");
    await mobCtx.close();
  },
);
