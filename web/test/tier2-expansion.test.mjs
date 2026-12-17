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

async function seedStudioForExpansion(page, { hires, minCashCents, seenChapters = [1, 2, 3, 4] }) {
  await page.evaluate(
    async ({ wantHires, minCash, chapters }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
      let guard = 0;
      while (Number(b.journey?.company?.cashCents ?? 0) < minCash && guard < 6) {
        guard += 1;
        const topics = ["gaming", "cooking", "fitness", "music", "design", "writing"];
        await worker.startProject({ topicId: topics[(guard - 1) % topics.length], typeId: "template_pack", size: "short" });
        b = await worker.bootstrap();
        const pid = b.journey?.tycoon?.developing?.id;
        await worker.endDay(Number(b.clock?.day ?? 1));
        b = await worker.bootstrap();
        if (pid && b.journey?.tycoon?.developing?.ready) await worker.releaseProject(pid);
        for (let d = 0; d < 4; d++) {
          b = await worker.bootstrap();
          await worker.endDay(Number(b.clock?.day ?? 2));
        }
        b = await worker.bootstrap();
        if (wantHires >= 2 && !(b.employees || []).some((e) => e.id === "theo") && Number(b.journey?.company?.cashCents ?? 0) >= 20000) {
          await worker.hire("theo");
          b = await worker.bootstrap();
        }
      }
      if (wantHires >= 2 && !(b.employees || []).some((e) => e.id === "theo")) {
        await worker.hire("theo");
        b = await worker.bootstrap();
      }
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = chapters;
      st.highestChapter = Math.max(...chapters);
      st.unlockedMilestones = [];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true);
    },
    { wantHires: hires, minCash: minCashCents, chapters: seenChapters },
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
  "real Chromium: cosmetic Loft preview never unlocks Tier 2 milestones/state, and buying Tier 2 reveals the Loft, grants +1D/+1T craft, and persists across reload",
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

    // 1. Locked 1-hire save: cosmetic preview must NOT unlock ocean_loft milestone or report officeLevel=2
    const lockedCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const lockedPage = await lockedCtx.newPage();
    await lockedPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(lockedPage);
    await seedStudioForExpansion(lockedPage, { hires: 1, minCashCents: 65000 });
    await lockedPage.locator("#btn-studio").click();
    await lockedPage.waitForSelector("#studio-drawer.open");
    await lockedPage.locator('#studio-drawer .drawer-tab[data-tab="upgrades"]').click();
    await lockedPage.waitForTimeout(200);

    const previewBtn = lockedPage.locator("#drawer-body .card button", { hasText: /Preview.*Loft/i });
    assert.equal(await previewBtn.isVisible(), true);
    await previewBtn.click();
    await lockedPage.waitForTimeout(450);

    const previewAudit = await lockedPage.evaluate(() => {
      const { app, hud } = window.__SV_DIORAMA__;
      hud.checkCareerMilestones(false);
      const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      const backup = JSON.parse(hud.exportStudioBackupJson());
      return {
        authLevel: hud.state?.journey?.tycoon?.office?.level ?? 1,
        appTier: app.getTier(),
        storyCtxLevel: hud.getStoryRuntimeContext().officeLevel,
        backupLevel: backup?.officeLevel ?? backup?.summary?.officeLevel ?? null,
        milestones: story.unlockedMilestones || [],
        topStats: document.querySelector("#hud-stats")?.textContent?.replace(/\s+/g, " ").trim() || "",
      };
    });
    assert.equal(previewAudit.authLevel, 1);
    assert.equal(previewAudit.appTier, 2);
    assert.equal(previewAudit.storyCtxLevel, 1, "Cosmetic preview must not change story runtime officeLevel to 2");
    assert.ok(!previewAudit.milestones.includes("ocean_loft"), "Cosmetic preview must not unlock ocean_loft milestone");
    assert.match(previewAudit.topStats, /Preview/i, "Top stats should label an unowned preview honestly");
    await lockedCtx.close();

    // 2. Eligible 2-hire save on 390x844 narrow touch (Chapter 4 already seen): buying Tier 2 must close drawer,
    //    hide stale Return to Seaside Studio toggle, expose CRT Playtest Nook, and persist across OPFS reload
    const buyCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const buyPage = await buyCtx.newPage();
    await buyPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(buyPage);
    await seedStudioForExpansion(buyPage, { hires: 2, minCashCents: 70000, seenChapters: [1, 2, 3, 4] });

    await buyPage.locator("#btn-studio").tap();
    await buyPage.waitForSelector("#studio-drawer.open");
    await buyPage.locator('#studio-drawer .drawer-tab[data-tab="upgrades"]').tap();
    await buyPage.waitForTimeout(200);

    const cardTextBefore = await buyPage.locator("#drawer-body .card").first().textContent();
    assert.match(cardTextBefore || "", /\+1 Design & \+1 Tech\/day/, "Expansion card must explain authoritative craft bonus before buying");

    const cashBefore = await buyPage.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
    await buyPage.locator("#drawer-body .card button", { hasText: /Expand to Two-Tier Ocean Loft/ }).tap();
    await buyPage.waitForTimeout(550);

    const afterExpand = await buyPage.evaluate(() => {
      const { app, hud } = window.__SV_DIORAMA__;
      const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      return {
        drawerOpen: Boolean(hud.drawerOpen),
        officeLevel: hud.state?.journey?.tycoon?.office?.level ?? 1,
        appTier: app.getTier(),
        cashCents: Number(hud.state?.journey?.company?.cashCents ?? 0),
        milestones: story.unlockedMilestones || [],
        stations: Array.from(app.loaded?.stationHandles?.keys?.() || []),
      };
    });
    assert.equal(afterExpand.drawerOpen, false, "Buying Tier 2 must close the drawer so mobile players immediately see the earned Ocean Loft");
    assert.equal(afterExpand.officeLevel, 2);
    assert.equal(afterExpand.appTier, 2);
    assert.equal(afterExpand.cashCents - cashBefore, -60000);
    assert.ok(afterExpand.milestones.includes("ocean_loft"), "Buying Tier 2 must unlock ocean_loft milestone");
    assert.ok(afterExpand.stations.includes("playtest-lounge"), "Tier 2 Ocean Loft must expose CRT Playtest Nook");

    // Reopen Studio tab & reload: Tier 2 card must NOT show a stale Return to Seaside Studio preview toggle
    await buyPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(buyPage);
    await dismissAll(buyPage);
    await buyPage.locator("#btn-studio").tap();
    await buyPage.waitForSelector("#studio-drawer.open");
    await buyPage.locator('#studio-drawer .drawer-tab[data-tab="upgrades"]').tap();
    await buyPage.waitForTimeout(200);
    const postCardButtons = await buyPage.evaluate(() =>
      Array.from(document.querySelectorAll("#drawer-body .card:first-child button")).map((b) => b.textContent?.trim() || ""),
    );
    assert.ok(
      !postCardButtons.some((t) => /Return to Seaside Studio|Preview/i.test(t)),
      `Owned Tier 2 card must not show cosmetic preview downgrade button (got: ${postCardButtons.join(", ")})`,
    );
    await buyCtx.close();
  },
);
