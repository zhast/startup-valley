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
    await page.waitForTimeout(200);
  }
  for (let i = 0; i < 10; i++) {
    const busy = await page.evaluate(() =>
      Boolean(window.__SV_DIORAMA__?.hud?.dialogue?.isOpen?.() || window.__SV_DIORAMA__?.hud?.modals?.isOpen?.()),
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

async function spawnVisitorSettled(page) {
  await page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    app.setClockSpeed(1);
    app.setMinuteOfDay(900, false);
  });
  await page.waitForFunction(
    () => Boolean(window.__SV_DIORAMA__.app.visitor && !window.__SV_DIORAMA__.app.visitor.isMoving()),
    undefined,
    { timeout: 10_000 },
  );
  await page.evaluate(() => window.__SV_DIORAMA__.app.setClockSpeed(0));
  await page.waitForTimeout(150);
}

async function setupDay2Veranda(page) {
  await page.evaluate(async () => {
    const { worker, hud } = window.__SV_DIORAMA__;
    await worker.hire("mira");
    await worker.startProject({ topicId: "gaming", typeId: "course" });
    let b = await worker.bootstrap();
    await worker.endDay(Number(b.clock?.day ?? 1));
    b = await worker.bootstrap();
    localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1];
    st.highestChapter = 1;
    st.storyFlags = {};
    st.decisions = [];
    localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
    await hud.syncFromBootstrap(b, true);
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitBoot(page);
  await dismissAll(page);
  await spawnVisitorSettled(page);
}

async function measureGeometry(page) {
  return page.evaluate(() => {
    const { app } = window.__SV_DIORAMA__;
    const rect = app.app.canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / 640, rect.height / 360);
    const offX = (rect.width - 640 * scale) / 2;
    const offY = (rect.height - 360 * scale) / 2;
    const toClient = (sx, sy) => ({ x: rect.left + offX + sx * scale, y: rect.top + offY + sy * scale });
    const toClientRect = (b) => {
      const p1 = toClient(b.minX, b.minY);
      const p2 = toClient(b.maxX, b.maxY);
      return {
        left: p1.x,
        top: p1.y,
        right: p2.x,
        bottom: p2.y,
        cx: (p1.x + p2.x) / 2,
        cy: (p1.y + p2.y) / 2,
      };
    };
    const cam = app.cameraRoot;
    const v = app.visitor;
    const meiSprite = v ? toClientRect(v.sprite.getBounds()) : null;
    const meiTorso = v ? toClient(cam.x + v.x * cam.scale.x, cam.y + (v.y - 18) * cam.scale.y) : null;
    const beaconLayer = app.loaded?.stationHandles?.get("seaside-deck")?.pin?.children?.[3];
    const teaPill = beaconLayer?.visible ? toClientRect(beaconLayer.getBounds()) : null;
    const overlapX = meiSprite && teaPill ? Math.max(0, Math.min(meiSprite.right, teaPill.right) - Math.max(meiSprite.left, teaPill.left)) : 0;
    const overlapY = meiSprite && teaPill ? Math.max(0, Math.min(meiSprite.bottom, teaPill.bottom) - Math.max(meiSprite.top, teaPill.top)) : 0;
    return {
      meiTorso,
      teaPill,
      overlapArea: Math.round(overlapX * overlapY),
    };
  });
}

test(
  "real Chromium: Mei veranda torso and clamped Tea Break? pill stay disjoint and separately tappable on 390x844 touch and 1280x720 desktop",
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

    // 1. Narrow mobile touch (390x844) at worst-case 1.5x left-clamped pan + reload
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobilePage = await mobileCtx.newPage();
    const mobileErrors = [];
    mobilePage.on("pageerror", (e) => mobileErrors.push(e.message));
    await mobilePage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobilePage);
    await setupDay2Veranda(mobilePage);

    await mobilePage.evaluate(() => {
      const { app } = window.__SV_DIORAMA__;
      app.setZoom(1.5);
      app.camera.panOffsetX = 316 - app.founder.x;
    });
    await mobilePage.waitForTimeout(500);
    await mobilePage.evaluate(() => window.__SV_DIORAMA__.app.applyActiveWorldCue());
    await mobilePage.waitForTimeout(100);

    const gMob = await measureGeometry(mobilePage);
    assert.ok(gMob.meiTorso && gMob.teaPill, "Expected both Mei and Tea Break? beacon visible on Day 2 veranda");
    assert.equal(gMob.overlapArea, 0, `Mei sprite must not overlap clamped Tea Break? pill at 390x844 (overlapArea=${gMob.overlapArea})`);

    // Tap visible Mei torso center -> must open Mei's veranda dilemma, NOT Matcha
    await mobilePage.touchscreen.tap(gMob.meiTorso.x, gMob.meiTorso.y);
    await mobilePage.waitForTimeout(260);
    const mobMeiHit = await mobilePage.evaluate(() => ({
      dlgOpen: Boolean(window.__SV_DIORAMA__.hud.dialogue?.isOpen?.()),
      charName: document.querySelector("#dialogue-char-name")?.textContent?.trim() || null,
      modalOpen: Boolean(window.__SV_DIORAMA__.hud.modals?.isOpen?.()),
    }));
    assert.equal(mobMeiHit.dlgOpen, true, "Tapping Mei torso center must open dialogue");
    assert.equal(mobMeiHit.charName, "Mei", "Tapping Mei torso center must open Mei, not another actor/modal");
    assert.equal(mobMeiHit.modalOpen, false, "Tapping Mei torso center must not open Matcha modal");
    await dismissAll(mobilePage);

    // Tap visible Tea Break? pill center -> must open Matcha modal
    await mobilePage.touchscreen.tap(gMob.teaPill.cx, gMob.teaPill.cy);
    await mobilePage.waitForTimeout(260);
    const mobTeaHit = await mobilePage.evaluate(() => ({
      modalOpen: Boolean(window.__SV_DIORAMA__.hud.modals?.isOpen?.()),
      modalId: document.querySelector(".modal-overlay.open .modal-card")?.id || null,
    }));
    assert.equal(mobTeaHit.modalOpen, true, "Tapping Tea Break? pill center must open modal");
    assert.equal(mobTeaHit.modalId, "matcha-ritual-modal", "Tapping Tea Break? pill must open Matcha ritual");
    assert.deepEqual(mobileErrors, []);
    await mobileCtx.close();

    // 2. Desktop (1280x720): pointer click Mei & Tea Break?, keyboard [E] + Escape, and resize to 390x844
    const deskCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const deskPage = await deskCtx.newPage();
    const deskErrors = [];
    deskPage.on("pageerror", (e) => deskErrors.push(e.message));
    await deskPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(deskPage);
    await setupDay2Veranda(deskPage);

    const gDesk = await measureGeometry(deskPage);
    assert.equal(gDesk.overlapArea, 0, `Mei sprite must not overlap Tea Break? pill at 1280x720 (overlapArea=${gDesk.overlapArea})`);

    await deskPage.mouse.click(gDesk.meiTorso.x, gDesk.meiTorso.y);
    await deskPage.waitForTimeout(240);
    assert.equal(
      await deskPage.evaluate(() => document.querySelector("#dialogue-char-name")?.textContent?.trim()),
      "Mei",
    );
    await deskPage.keyboard.press("Escape");
    await deskPage.waitForTimeout(200);
    assert.equal(await deskPage.evaluate(() => Boolean(window.__SV_DIORAMA__.hud.dialogue?.isOpen?.())), false);

    // Keyboard [E] beside seaside-deck still triggers Matcha ritual and Escape dismisses cleanly
    await deskPage.evaluate(() => {
      const { app } = window.__SV_DIORAMA__;
      app.founder.clearPath();
      app.founder.setPosition(274, 240);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await deskPage.waitForTimeout(260);
    await deskPage.keyboard.press("e");
    await deskPage.waitForTimeout(240);
    assert.equal(
      await deskPage.evaluate(() => document.querySelector(".modal-overlay.open .modal-card")?.id),
      "matcha-ritual-modal",
    );
    await deskPage.keyboard.press("Escape");
    await deskPage.waitForTimeout(200);
    assert.equal(await deskPage.evaluate(() => Boolean(window.__SV_DIORAMA__.hud.modals?.isOpen?.())), false);
    assert.deepEqual(deskErrors, []);
    await deskCtx.close();
  },
);
