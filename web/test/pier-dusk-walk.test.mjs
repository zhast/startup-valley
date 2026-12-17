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

async function seedStudioSave(page, minuteOfDay) {
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    await worker.hire("mira");
    let b = await worker.bootstrap();
    await worker.startProject({ topicId: "gaming", typeId: "course", size: "catalog", staffIds: ["founder", "mira"] });
    b = await worker.bootstrap();
    await worker.endDay(Number(b.clock?.day ?? 1));
    b = await worker.bootstrap();
    localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1, 2];
    st.highestChapter = 2;
    st.annualAwardYearsSeen = [1, 2, 3];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    await hud.syncFromBootstrap(b, true, true);
  });
  await page.waitForTimeout(140);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitBoot(page);
  await dismissAll(page);
  await page.evaluate((mins) => {
    window.__SV_DIORAMA__.app.setClockSpeed(0);
    window.__SV_DIORAMA__.app.setMinuteOfDay(mins, true);
  }, minuteOfDay);
}

async function holdKey(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(80);
}

async function walkStudioToPierKeyboard(page) {
  for (let i = 0; i < 20; i++) {
    const s = await page.evaluate(() => ({
      scene: window.__SV_DIORAMA__.app.getScene(),
      x: window.__SV_DIORAMA__.app.founder?.x ?? 0,
      y: window.__SV_DIORAMA__.app.founder?.y ?? 0,
      portal: window.__SV_DIORAMA__.app.widgets?.getActivePortalId?.() ?? null,
    }));
    if (s.scene === "town") break;
    if (s.portal === "studio-to-town") {
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(600);
      break;
    }
    if (s.x < 460 && s.y < 262) await holdKey(page, "KeyS", 280);
    await holdKey(page, "KeyD", 420);
  }
  await page.waitForTimeout(350);
  for (let i = 0; i < 20; i++) {
    const s = await page.evaluate(() => ({
      scene: window.__SV_DIORAMA__.app.getScene(),
      x: window.__SV_DIORAMA__.app.founder?.x ?? 0,
      y: window.__SV_DIORAMA__.app.founder?.y ?? 0,
      portal: window.__SV_DIORAMA__.app.widgets?.getActivePortalId?.() ?? null,
    }));
    if (s.scene === "expo") break;
    if (s.portal === "town-to-expo") {
      await page.keyboard.press("KeyE");
      await page.waitForTimeout(600);
      break;
    }
    if (s.x > 205) await holdKey(page, "KeyA", 360);
    if (s.y < 252) await holdKey(page, "KeyS", 260);
  }
  await page.waitForTimeout(400);
}

async function walkToTaiyakiStallKeyboard(page) {
  for (let i = 0; i < 16; i++) {
    const s = await page.evaluate(() => ({
      x: window.__SV_DIORAMA__.app.founder?.x ?? 0,
      y: window.__SV_DIORAMA__.app.founder?.y ?? 0,
      near: window.__SV_DIORAMA__.app.getNearbyStationId(),
    }));
    if (s.near === "expo-stall") break;
    if (s.x > 224) await holdKey(page, "KeyA", 300);
    if (s.y > 172) await holdKey(page, "KeyW", 300);
  }
  await page.waitForTimeout(180);
}

async function inspectFounderOcclusionAndState(page) {
  return page.evaluate(() => {
    const { app, hud } = window.__SV_DIORAMA__;
    const f = app.founder;
    const loaded = app.loaded;
    const fx = Number(f?.x ?? 0);
    const fy = Number(f?.y ?? 0);
    const blockingOccluders = (loaded?.manifest?.occluders ?? [])
      .filter((o) => o.zY > fy && fx >= o.x && fx <= o.x + o.w && fy >= o.y && fy - 24 <= o.y + o.h)
      .map((o) => o.id);
    const ty = hud.state?.journey?.tycoon ?? {};
    const comp = hud.state?.journey?.company ?? {};
    return {
      scene: app.getScene(),
      mood: app.getMood(),
      founder: { x: Math.round(fx), y: Math.round(fy) },
      nearbyStationId: app.getNearbyStationId(),
      blockingOccluders,
      toast: document.querySelector("#hud-toast")?.classList.contains("visible")
        ? document.querySelector("#hud-toast")?.textContent?.trim()
        : "",
      progress: {
        day: Number(hud.state?.clock?.day ?? 0),
        cashCents: Number(comp.cashCents ?? 0),
        fans: Number(comp.reputation ?? 0),
        rp: Number(ty.researchPoints ?? 0),
        devId: ty.developing?.id ?? null,
        devDays: Number(ty.developing?.devDays ?? 0),
      },
    };
  });
}

test(
  "real Chromium: Studio->Pier walk to Taiyaki & Matcha keeps Founder unoccluded at dusk & morning, supports walk-past without progress loss, persists across reload, and works on 390x844 touch",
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

    // 1. Desktop keyboard Dusk (18:15) walk -> Taiyaki & Matcha -> walk past -> interact -> OPFS reload -> return visit
    const deskCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await deskCtx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await seedStudioSave(page, 1095);
    const startSnap = await inspectFounderOcclusionAndState(page);

    await walkStudioToPierKeyboard(page);
    await page.evaluate(() => window.__SV_DIORAMA__.app.setMinuteOfDay(1095, true));
    await walkToTaiyakiStallKeyboard(page);
    const duskArrival = await inspectFounderOcclusionAndState(page);
    assert.equal(duskArrival.scene, "expo");
    assert.equal(duskArrival.mood, "dusk");
    assert.equal(duskArrival.nearbyStationId, "expo-stall");
    assert.deepEqual(duskArrival.blockingOccluders, [], "Founder at Taiyaki & Matcha must not be occluded by floor-plank slices");

    // Walk past without interacting: no toast, no progress loss
    await holdKey(page, "KeyS", 420);
    await holdKey(page, "KeyD", 420);
    const walkedPast = await inspectFounderOcclusionAndState(page);
    assert.equal(walkedPast.nearbyStationId, null);
    assert.deepEqual(walkedPast.progress, startSnap.progress);

    // Return to stall and interact via [E]
    await walkToTaiyakiStallKeyboard(page);
    await page.keyboard.press("KeyE");
    await page.waitForTimeout(260);
    const interacted = await inspectFounderOcclusionAndState(page);
    assert.match(interacted.toast, /Hot taiyaki & iced matcha/i);
    assert.deepEqual(interacted.progress, startSnap.progress);
    assert.deepEqual(interacted.blockingOccluders, []);

    // Switch lighting to Morning (09:30) at the exact same spot
    await page.evaluate(() => window.__SV_DIORAMA__.app.setMinuteOfDay(570, true));
    await page.waitForTimeout(160);
    const morningSnap = await inspectFounderOcclusionAndState(page);
    assert.equal(morningSnap.mood, "morning");
    assert.equal(morningSnap.nearbyStationId, "expo-stall");
    assert.deepEqual(morningSnap.blockingOccluders, []);

    // Return to Studio, reload OPFS save, confirm progress intact, and revisit Pier at dusk
    await page.locator("#btn-map").click();
    await page.waitForSelector("#world-map-modal");
    await page.locator('#world-map-modal button.btn-travel-scene[data-scene="studio"]').click();
    await page.waitForTimeout(450);
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);
    await page.evaluate(() => {
      window.__SV_DIORAMA__.app.setClockSpeed(0);
      window.__SV_DIORAMA__.app.setMinuteOfDay(1095, true);
    });
    const afterReload = await inspectFounderOcclusionAndState(page);
    assert.equal(afterReload.scene, "studio");
    assert.deepEqual(afterReload.progress, startSnap.progress);
    await deskCtx.close();

    // 2. Narrow emulated touch (390x844) at Dusk: Map -> Pier -> touch drag-pan -> tap walkable front -> tap Taiyaki pin
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await dismissAll(mobPage);
    await mobPage.locator("#btn-map").tap();
    await mobPage.waitForSelector("#world-map-modal");
    await mobPage.locator('#world-map-modal button.btn-travel-scene[data-scene="expo"]').tap();
    await mobPage.waitForTimeout(550);
    await mobPage.evaluate(() => {
      window.__SV_DIORAMA__.app.setClockSpeed(0);
      window.__SV_DIORAMA__.app.setMinuteOfDay(1095, true);
    });
    await mobPage.waitForTimeout(180);

    const cdp = await mobCtx.newCDPSession(mobPage);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 80, y: 420 }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 80 + (320 - 80) * i / 10, y: 420 }] });
      await mobPage.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await mobPage.waitForTimeout(240);

    const mobPts = await mobPage.evaluate(() => {
      const app = window.__SV_DIORAMA__.app;
      const rect = app.app.canvas.getBoundingClientRect();
      const scale = Math.max(rect.width / 640, rect.height / 360);
      const offX = (rect.width - 640 * scale) / 2;
      const offY = (rect.height - 360 * scale) / 2;
      const toClient = (wx, wy) => ({
        x: Math.round(rect.left + offX + (app.cameraRoot.x + wx * app.cameraRoot.scale.x) * scale),
        y: Math.round(rect.top + offY + (app.cameraRoot.y + wy * app.cameraRoot.scale.y) * scale),
      });
      return { walkSpot: toClient(224, 168), stallPin: toClient(196, 120) };
    });
    await mobPage.touchscreen.tap(mobPts.walkSpot.x, mobPts.walkSpot.y);
    await mobPage.waitForTimeout(2100);
    await mobPage.touchscreen.tap(mobPts.stallPin.x, mobPts.stallPin.y);
    await mobPage.waitForTimeout(260);
    const mobSnap = await inspectFounderOcclusionAndState(mobPage);
    assert.equal(mobSnap.mood, "dusk");
    assert.match(mobSnap.toast, /Hot taiyaki & iced matcha/i);
    assert.deepEqual(mobSnap.blockingOccluders, [], "Founder must remain unoccluded on 390x844 touch at Taiyaki & Matcha");
    await mobCtx.close();
  },
);
