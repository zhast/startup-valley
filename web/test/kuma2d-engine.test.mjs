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

async function openTab(page, tab, isTouch) {
  const isOpen = await page.evaluate(() => Boolean(window.__SV_DIORAMA__?.hud?.drawerOpen));
  if (!isOpen) {
    if (isTouch) await page.locator("#btn-studio").tap();
    else await page.locator("#btn-studio").click();
    await page.waitForTimeout(240);
  }
  const tabBtn = page.locator(`.drawer-tab[data-tab="${tab}"]`);
  if (isTouch) await tabBtn.tap();
  else await tabBtn.click();
  await page.waitForTimeout(200);
}

async function seedReturningSave(page, { affordable }) {
  await page.evaluate(
    async ({ canAfford }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
      if (canAfford) {
        await worker.startProject({ topicId: "gaming", typeId: "template_pack", size: "short" });
        b = await worker.bootstrap();
        const p1 = b.journey?.tycoon?.developing?.id;
        await worker.endDay(Number(b.clock?.day ?? 1));
        b = await worker.bootstrap();
        if (p1 && b.journey?.tycoon?.developing?.ready) await worker.releaseProject(p1);
        for (let i = 0; i < 2; i++) {
          b = await worker.bootstrap();
          await worker.endDay(Number(b.clock?.day ?? 2));
        }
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
    { canAfford: affordable },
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
  "real Chromium: Kuma2D Engine clarifies one-time $120 / +1 Score effect, stays gated when unaffordable, persists visibly into active build & launch review vs Hand-Rolled defer",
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

    // 1. Unaffordable control ($0 cash on Day 1)
    const unCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const unPage = await unCtx.newPage();
    await unPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(unPage);
    await seedReturningSave(unPage, { affordable: false });
    await openTab(unPage, "story", false);
    await unPage.evaluate(() => {
      const d = document.querySelector("#board-rd-details");
      if (d && !d.hasAttribute("open")) d.querySelector("summary")?.click();
    });
    const unState = await unPage.evaluate(() => {
      const box = document.querySelector(".board-engine-box");
      const btn = box?.querySelector("button");
      return {
        cash: Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0),
        owned: Boolean(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.engine?.owned),
        btnDisabled: Boolean(btn?.disabled),
        btnText: btn?.textContent?.trim() || "",
        boxText: box?.textContent?.replace(/\s+/g, " ").trim() || "",
      };
    });
    assert.equal(unState.owned, false);
    assert.equal(unState.btnDisabled, true);
    assert.match(unState.btnText, /Need \$120/);
    assert.match(unState.boxText, /one-time|0 days/i);
    await unCtx.close();

    // 2. Buy arm (1280x720 desktop) vs Defer arm (390x844 narrow touch) on identical Day 4 saves
    const runBuildArm = async ({ buy, vp }) => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.touch,
        isMobile: vp.touch,
      });
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await waitBoot(page);
      await seedReturningSave(page, { affordable: true });

      const startCash = await page.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
      let afterBuyCash = startCash;
      if (buy) {
        await openTab(page, "story", vp.touch);
        const btn = page.locator(".board-engine-box button");
        if (vp.touch) await btn.tap();
        else await btn.click();
        await page.waitForTimeout(260);
        afterBuyCash = await page.evaluate(() => Number(window.__SV_DIORAMA__.hud.state?.journey?.company?.cashCents ?? 0));
        assert.equal(startCash - afterBuyCash, 12000, "Buying Kuma2D must deduct exactly $120 (12000 cents)");
      }

      await openTab(page, "projects", vp.touch);
      const cookingChip = page.locator('#pitch-topic-chips .pitch-chip[data-topic="cooking"]');
      const puzzleChip = page.locator('#pitch-type-chips .pitch-chip[data-type="template_pack"]');
      if (vp.touch) {
        await cookingChip.tap();
        await page.waitForTimeout(140);
        await puzzleChip.tap();
      } else {
        await cookingChip.click();
        await page.waitForTimeout(140);
        await puzzleChip.click();
      }
      await page.waitForTimeout(160);

      const pitchEnginePill = await page.locator(".readiness-pill.engine").textContent();
      if (buy) {
        assert.equal(pitchEnginePill?.trim(), "Kuma2D (+1 Score)", "Pitch readiness pill must label +1 Score (not +1★ fan icon)");
      } else {
        assert.equal(pitchEnginePill?.trim(), "Hand-Rolled");
      }

      if (vp.touch) await page.locator("#btn-start-dev").tap();
      else await page.locator("#btn-start-dev").click();
      await page.waitForTimeout(260);

      // Run 1 development beat and reload OPFS
      await page.evaluate(() => window.__SV_DIORAMA__.hud.toggleDrawer(false));
      await page.waitForTimeout(120);
      if (vp.touch) await page.locator("#btn-end-day").tap();
      else await page.locator("#btn-end-day").click();
      await page.waitForSelector("#day-ledger-modal");
      if (vp.touch) await page.locator("#btn-ledger-wake").tap();
      else await page.locator("#btn-ledger-wake").click();
      await page.waitForTimeout(260);
      await dismissAll(page);

      await page.reload({ waitUntil: "domcontentloaded" });
      await waitBoot(page);
      await dismissAll(page);
      await openTab(page, "projects", vp.touch);

      const reloaded = await page.evaluate(() => ({
        devEngine: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.engine ?? null,
        engineTagText: document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="engine"]')?.textContent?.trim() || null,
      }));
      if (buy) {
        assert.equal(reloaded.devEngine?.id, "whop_kit");
        assert.match(reloaded.engineTagText || "", /Kuma2D.*\+1/i, "Reloaded active build must display Kuma2D engine tag");
      } else {
        assert.equal(reloaded.devEngine, null);
        assert.equal(reloaded.engineTagText, null);
      }

      // Finish build and ship to verify authoritative +1 review score & post-mortem pill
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
      await openTab(page, "projects", vp.touch);
      const shipBtn = page.locator(".active-build-card button", { hasText: /Ship/i }).first();
      if (vp.touch) await shipBtn.tap();
      else await shipBtn.click();
      await page.waitForSelector("#review-ceremony-modal");
      await page.waitForTimeout(1600);

      const launched = await page.evaluate(() => {
        const latest = window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.history?.[0] ?? null;
        return {
          score: Number(latest?.review?.score ?? 0),
          salesCents: Number(latest?.salesCents ?? 0),
          pills: [...document.querySelectorAll("#review-postmortem .postmortem-pill")].map((el) => el.textContent?.replace(/\s+/g, " ").trim()),
        };
      });
      await ctx.close();
      return launched;
    };

    const buyDesktop = await runBuildArm({ buy: true, vp: { width: 1280, height: 720, touch: false } });
    const deferMobile = await runBuildArm({ buy: false, vp: { width: 390, height: 844, touch: true } });

    assert.equal(buyDesktop.score, deferMobile.score + 1, "Kuma2D must deliver authoritative +1 review score vs identical Hand-Rolled build");
    assert.ok(buyDesktop.salesCents > deferMobile.salesCents, "Higher review score from Kuma2D must lift opening launch sales");
    assert.ok(
      buyDesktop.pills.some((p) => /Engine.*Kuma2D.*\+1/i.test(p)),
      `Launch post-mortem must show Kuma2D Engine pill, got: ${JSON.stringify(buyDesktop.pills)}`,
    );
    assert.equal(
      deferMobile.pills.some((p) => /Engine.*Kuma2D/i.test(p)),
      false,
      "Hand-Rolled release must not show Kuma2D Engine pill",
    );
  },
);
