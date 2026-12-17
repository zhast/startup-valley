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

async function holdKey(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(80);
}

async function readNav(page) {
  return page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    return {
      scene: app.getScene(),
      founder: app.founder ? { x: Math.round(app.founder.x), y: Math.round(app.founder.y) } : null,
      activePortalId: app.widgets?.getActivePortalId?.() ?? null,
      nearbyStationId: app.getNearbyStationId(),
    };
  });
}

test(
  "real Chromium: player on Bamboo Hill Shrine can walk down the southwest stone stairs back to Coastal Lane & Studio via keyboard and narrow 390x844 touch, including after returning from another scene",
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

    // 1. Desktop keyboard (1280x720): Studio -> Coastal Lane -> Bamboo Hill Shrine -> wander -> walk down southwest stone stairs -> Coastal Lane -> Studio
    const dCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const dPage = await dCtx.newPage();
    await dPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(dPage);
    await dismissAll(dPage);
    await dPage.evaluate(async () => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      const b = await worker.bootstrap();
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = [1];
      st.highestChapter = 1;
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true, true);
    });
    await dPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(dPage);
    await dismissAll(dPage);
    await dPage.evaluate(() => {
      window.__SV_DIORAMA__.app.setClockSpeed(0);
      window.__SV_DIORAMA__.app.setMinuteOfDay(600, true);
    });

    // Travel Studio -> Coastal Lane -> Bamboo Hill Shrine via real walk-off portals
    for (let i = 0; i < 20; i++) {
      const s = await readNav(dPage);
      if (s.scene === "town") break;
      if (s.activePortalId === "studio-to-town") {
        await dPage.keyboard.press("KeyE");
        await dPage.waitForTimeout(550);
        break;
      }
      if (s.founder.x < 460 && s.founder.y < 262) await holdKey(dPage, "KeyS", 280);
      await holdKey(dPage, "KeyD", 420);
    }
    for (let i = 0; i < 20; i++) {
      const s = await readNav(dPage);
      if (s.scene === "shrine") break;
      if (s.activePortalId === "town-to-shrine") {
        await dPage.keyboard.press("KeyE");
        await dPage.waitForTimeout(550);
        break;
      }
      if (s.founder.x < 465) await holdKey(dPage, "KeyD", 340);
      if (s.founder.y > 188) await holdKey(dPage, "KeyW", 280);
    }
    assert.equal((await readNav(dPage)).scene, "shrine");

    // Walk southwest from Shrine courtyard straight onto the stone exit stairs (x~210..240, y>=252)
    for (let i = 0; i < 16; i++) {
      const s = await readNav(dPage);
      if (s.activePortalId === "shrine-to-town") break;
      if (s.founder.x > 224) await holdKey(dPage, "KeyA", 280);
      if (s.founder.y < 260) await holdKey(dPage, "KeyS", 280);
    }
    const atStairs = await readNav(dPage);
    assert.equal(atStairs.scene, "shrine");
    assert.equal(
      atStairs.activePortalId,
      "shrine-to-town",
      `Walking southwest toward Shrine stone stairs must activate shrine-to-town portal (got founder=${JSON.stringify(atStairs.founder)})`,
    );

    // Press [E] on the stone stairs portal -> returns cleanly to Kamakura Coastal Lane!
    await dPage.keyboard.press("KeyE");
    await dPage.waitForTimeout(600);
    assert.equal((await readNav(dPage)).scene, "town", "shrine-to-town stairs exit must land in Kamakura Coastal Lane");

    // Returning visit from another scene (Expo Pier -> Shrine via World Map) also reaches the stairs cleanly
    await dPage.locator("#btn-map").click();
    await dPage.waitForSelector("#world-map-modal");
    await dPage.locator('#world-map-modal button.btn-travel-scene[data-scene="expo"]').click();
    await dPage.waitForTimeout(500);
    await dPage.locator("#btn-map").click();
    await dPage.waitForSelector("#world-map-modal");
    await dPage.locator('#world-map-modal button.btn-travel-scene[data-scene="shrine"]').click();
    await dPage.waitForTimeout(500);
    for (let i = 0; i < 16; i++) {
      const s = await readNav(dPage);
      if (s.activePortalId === "shrine-to-town") break;
      if (s.founder.x > 224) await holdKey(dPage, "KeyA", 280);
      if (s.founder.y < 260) await holdKey(dPage, "KeyS", 280);
    }
    assert.equal((await readNav(dPage)).activePortalId, "shrine-to-town");
    await dCtx.close();

    // 2. Narrow emulated touch (390x844): tapping the visible stone stairs walks across the courtyard seam into shrine-to-town!
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mPage = await mCtx.newPage();
    await mPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mPage);
    await dismissAll(mPage);
    await mPage.locator("#btn-map").tap();
    await mPage.waitForSelector("#world-map-modal");
    await mPage.locator('#world-map-modal button.btn-travel-scene[data-scene="shrine"]').tap();
    await mPage.waitForTimeout(550);
    await mPage.evaluate(() => {
      window.__SV_DIORAMA__.app.setClockSpeed(0);
      window.__SV_DIORAMA__.app.setMinuteOfDay(600, true);
    });

    const stairsTap = await mPage.evaluate(() => {
      const app = window.__SV_DIORAMA__.app;
      const rect = app.app.canvas.getBoundingClientRect();
      const scale = Math.max(rect.width / 640, rect.height / 360);
      const offX = (rect.width - 640 * scale) / 2;
      const offY = (rect.height - 360 * scale) / 2;
      // Target world (224, 260) right at the top of the southwest stone stairs (visible inside 390x844!)
      return {
        x: Math.round(rect.left + offX + (app.cameraRoot.x + 224 * app.cameraRoot.scale.x) * scale),
        y: Math.round(rect.top + offY + (app.cameraRoot.y + 260 * app.cameraRoot.scale.y) * scale),
      };
    });
    await mPage.touchscreen.tap(Math.max(16, Math.min(374, stairsTap.x)), Math.max(150, Math.min(760, stairsTap.y)));
    await mPage.waitForTimeout(1800);
    const mobNav = await readNav(mPage);
    assert.equal(
      mobNav.activePortalId,
      "shrine-to-town",
      `Narrow 390x844 tap on stone stairs must cross into shrine-to-town (got founder=${JSON.stringify(mobNav.founder)})`,
    );
    await mCtx.close();
  },
);
