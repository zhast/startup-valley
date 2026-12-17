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

async function freezeStudio(page) {
  await page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    app.setClockSpeed(0);
    app.setMinuteOfDay(600, true);
    for (const npc of app.npcs.values()) npc.setPatrol([], []);
    app.founder.setPosition(388, 236);
    app.founder.setPath([]);
  });
  await page.waitForTimeout(180);
}

async function openStudioTab(page, isTouch = false) {
  const open = await page.evaluate(() => Boolean(window.__SV_DIORAMA__?.hud?.drawerOpen));
  if (!open) {
    const btn = page.locator("#btn-studio");
    if (isTouch) await btn.tap(); else await btn.click();
    await page.waitForTimeout(200);
  }
  const tab = page.locator('.drawer-tab[data-tab="upgrades"]');
  if (isTouch) await tab.tap(); else await tab.click();
  await page.waitForSelector("#studio-decor-card", { timeout: 5000 });
  await page.waitForTimeout(150);
}

async function holdKey(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(80);
}

/**
 * Samples the rendered WebGL canvas pixels across the open studio floor beside Mikan's cushion
 * (x: 452..470, y: 198..220) and returns bright-warm washi pixel count (R>=220, G>=195, B>=110)
 * plus raw RGBA bytes for exact before/after diffing.
 */
async function sampleMikanCornerPixels(page) {
  return page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    const canvas = app.captureLiveCanvas();
    const c2d = document.createElement("canvas");
    c2d.width = canvas.width;
    c2d.height = canvas.height;
    const ctx = c2d.getContext("2d");
    ctx.drawImage(canvas, 0, 0);
    const sx = canvas.width / 640;
    const sy = canvas.height / 360;
    const x0 = Math.floor(452 * sx);
    const y0 = Math.floor(198 * sy);
    const w = Math.ceil(18 * sx);
    const h = Math.ceil(22 * sy);
    const data = ctx.getImageData(x0, y0, w, h).data;
    let warmWashiPixels = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    const pixels = [];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      sumR += r;
      sumG += g;
      sumB += b;
      pixels.push(r, g, b);
      if (r >= 220 && g >= 195 && b >= 110) warmWashiPixels++;
    }
    const n = data.length / 4;
    return {
      warmWashiPixels,
      avgRgb: [Math.round(sumR / n), Math.round(sumG / n), Math.round(sumB / n)],
      pixels,
      placedIds: app.getPlacedStudioDecorIds(),
    };
  });
}

function countDiffPixels(a, b, threshold = 24) {
  let diff = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 3) {
    const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    if (d >= threshold) diff++;
  }
  return diff;
}

test(
  "real Chromium: Hearth Tea Lantern decor visibly renders beside Mikan's corner on equip, clears on Stored with keyboard focus intact, survives leave/return and OPFS reload on desktop & 390x844 touch",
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

    // 1. Desktop (1280x720) keyboard + pointer lifecycle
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
    await freezeStudio(dPage);

    const beforePx = await sampleMikanCornerPixels(dPage);
    assert.deepEqual(beforePx.placedIds, []);
    const cashBefore = await dPage.evaluate(() => window.__SV_DIORAMA__.hud.state.journey.company.cashCents);

    // Obtain Hearth Tea Lantern via real Day 1 Coastal Lane -> Aoi's Shop -> Niboshi Treats
    await dPage.locator("#btn-map").click();
    await dPage.waitForSelector("#world-map-modal");
    await dPage.locator('#world-map-modal button.btn-travel-scene[data-scene="town"]').click();
    await dPage.waitForTimeout(550);
    await dPage.evaluate(() => window.__SV_DIORAMA__.hud.openGameShop());
    await dPage.waitForSelector("#btn-get-niboshi");
    await dPage.locator("#btn-get-niboshi").click();
    await dPage.waitForTimeout(260);
    await dPage.locator("#btn-map").click();
    await dPage.waitForSelector("#world-map-modal");
    await dPage.locator('#world-map-modal button.btn-travel-scene[data-scene="studio"]').click();
    await dPage.waitForTimeout(550);
    await freezeStudio(dPage);

    const equippedPx = await sampleMikanCornerPixels(dPage);
    assert.ok(equippedPx.placedIds.includes("mikan_lantern"), "mikan_lantern must be placed after obtaining Niboshi Treats");
    const equipDiff = countDiffPixels(beforePx.pixels, equippedPx.pixels);
    assert.ok(
      equippedPx.warmWashiPixels >= beforePx.warmWashiPixels + 20 && equipDiff >= 40,
      `Hearth Tea Lantern must visibly render unoccluded warm washi pixels beside Mikan's corner (beforeWarm=${beforePx.warmWashiPixels}, equippedWarm=${equippedPx.warmWashiPixels}, diffPx=${equipDiff})`,
    );

    // Open Studio tab & toggle Stored <-> Placed via keyboard (focus must stay on toggle button!)
    await openStudioTab(dPage, false);
    const toggleBtn = dPage.locator('button[data-decor-id="mikan_lantern"]');
    assert.equal((await toggleBtn.textContent())?.trim(), "Placed ✓");
    assert.equal(await toggleBtn.getAttribute("aria-pressed"), "true");
    assert.equal((await dPage.locator("#decor-placed-badge").textContent())?.trim(), "Decor: 1 / 6 Placed");

    await toggleBtn.focus();
    await dPage.keyboard.press("Enter");
    await dPage.waitForTimeout(220);
    assert.equal((await toggleBtn.textContent())?.trim(), "Stored");
    assert.equal(await toggleBtn.getAttribute("aria-pressed"), "false");
    assert.equal((await dPage.locator("#decor-placed-badge").textContent())?.trim(), "Decor: 0 / 6 Placed");
    const focusedAfterStore = await dPage.evaluate(() => document.activeElement?.getAttribute?.("data-decor-id") ?? null);
    assert.equal(focusedAfterStore, "mikan_lantern", "Keyboard toggling decor must preserve focus on the toggle button");

    await dPage.keyboard.press("Escape");
    await dPage.waitForTimeout(180);
    const storedPx = await sampleMikanCornerPixels(dPage);
    assert.deepEqual(storedPx.placedIds, []);
    assert.equal(
      countDiffPixels(beforePx.pixels, storedPx.pixels),
      0,
      "Switching mikan_lantern back to Stored must restore the exact baseline studio floor pixels",
    );

    // Re-equip via keyboard, verify rewards/cash untouched & studio walking/exit unblocked
    await openStudioTab(dPage, false);
    await dPage.locator('button[data-decor-id="mikan_lantern"]').focus();
    await dPage.keyboard.press("Enter");
    await dPage.waitForTimeout(220);
    assert.equal((await dPage.locator('button[data-decor-id="mikan_lantern"]').textContent())?.trim(), "Placed ✓");
    assert.equal(await dPage.evaluate(() => window.__SV_DIORAMA__.hud.state.journey.company.cashCents), cashBefore);
    await dPage.keyboard.press("Escape");
    await dPage.waitForTimeout(180);

    // Walk out of Studio to Coastal Lane via normal boardwalk exit, return, and reload
    for (let i = 0; i < 20; i++) {
      const s = await dPage.evaluate(() => ({
        scene: window.__SV_DIORAMA__.app.getScene(),
        x: Math.round(window.__SV_DIORAMA__.app.founder.x),
        y: Math.round(window.__SV_DIORAMA__.app.founder.y),
        portal: window.__SV_DIORAMA__.app.widgets?.getActivePortalId?.() ?? null,
      }));
      if (s.scene === "town" || s.portal === "studio-to-town") break;
      if (s.x < 460 && s.y < 262) await holdKey(dPage, "KeyS", 280);
      await holdKey(dPage, "KeyD", 420);
    }
    const atExit = await dPage.evaluate(() => ({
      scene: window.__SV_DIORAMA__.app.getScene(),
      portal: window.__SV_DIORAMA__.app.widgets?.getActivePortalId?.() ?? null,
    }));
    if (atExit.scene === "studio") {
      assert.equal(atExit.portal, "studio-to-town", "Equipped decor must not block normal studio walk to town exit");
      await dPage.keyboard.press("KeyE");
      await dPage.waitForTimeout(550);
    }
    assert.equal(await dPage.evaluate(() => window.__SV_DIORAMA__.app.getScene()), "town");

    await dPage.locator("#btn-map").click();
    await dPage.waitForSelector("#world-map-modal");
    await dPage.locator('#world-map-modal button.btn-travel-scene[data-scene="studio"]').click();
    await dPage.waitForTimeout(550);

    // Full reload persistence check
    await dPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(dPage);
    await dismissAll(dPage);
    await freezeStudio(dPage);
    const reloadedPx = await sampleMikanCornerPixels(dPage);
    assert.ok(reloadedPx.placedIds.includes("mikan_lantern"));
    assert.ok(
      reloadedPx.warmWashiPixels >= beforePx.warmWashiPixels + 20,
      `Hearth Tea Lantern must stay visibly rendered after leave/return and reload (reloadedWarm=${reloadedPx.warmWashiPixels})`,
    );
    await openStudioTab(dPage, false);
    assert.equal((await dPage.locator('button[data-decor-id="mikan_lantern"]').textContent())?.trim(), "Placed ✓");
    await dCtx.close();

    // 2. Narrow emulated touch (390x844): obtain, toggle Stored <-> Placed, reload
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mPage = await mCtx.newPage();
    await mPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mPage);
    await dismissAll(mPage);
    await mPage.locator("#btn-map").tap();
    await mPage.waitForSelector("#world-map-modal");
    await mPage.locator('#world-map-modal button.btn-travel-scene[data-scene="town"]').tap();
    await mPage.waitForTimeout(550);
    await mPage.evaluate(() => window.__SV_DIORAMA__.hud.openGameShop());
    await mPage.waitForSelector("#btn-get-niboshi");
    await mPage.locator("#btn-get-niboshi").scrollIntoViewIfNeeded();
    await mPage.locator("#btn-get-niboshi").tap();
    await mPage.waitForTimeout(260);
    await mPage.locator("#btn-map").tap();
    await mPage.waitForSelector("#world-map-modal");
    await mPage.locator('#world-map-modal button.btn-travel-scene[data-scene="studio"]').tap();
    await mPage.waitForTimeout(550);
    await freezeStudio(mPage);

    const mobEquippedPx = await sampleMikanCornerPixels(mPage);
    assert.ok(mobEquippedPx.placedIds.includes("mikan_lantern"));
    assert.ok(mobEquippedPx.warmWashiPixels >= 20, "Narrow touch studio canvas must also render unoccluded Hearth Tea Lantern");

    await openStudioTab(mPage, true);
    const mobToggle = mPage.locator('button[data-decor-id="mikan_lantern"]');
    await mobToggle.scrollIntoViewIfNeeded();
    assert.equal((await mobToggle.textContent())?.trim(), "Placed ✓");
    await mobToggle.tap();
    await mPage.waitForTimeout(220);
    assert.equal((await mobToggle.textContent())?.trim(), "Stored");
    await mobToggle.tap();
    await mPage.waitForTimeout(220);
    assert.equal((await mobToggle.textContent())?.trim(), "Placed ✓");

    await mPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(mPage);
    await dismissAll(mPage);
    await freezeStudio(mPage);
    const mobReloadedPx = await sampleMikanCornerPixels(mPage);
    assert.ok(mobReloadedPx.placedIds.includes("mikan_lantern"));
    assert.ok(mobReloadedPx.warmWashiPixels >= 20);
    await mCtx.close();
  },
);
