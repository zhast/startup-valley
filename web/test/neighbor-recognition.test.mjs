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

async function travelToTown(page, isTouch) {
  if (isTouch) await page.locator("#btn-map").tap();
  else await page.locator("#btn-map").click();
  await page.waitForSelector("#world-map-modal");
  const townBtn = page.locator('#world-map-modal button.btn-travel-scene[data-scene="town"]');
  if (isTouch) await townBtn.tap();
  else await townBtn.click();
  await page.waitForTimeout(550);
  await page.evaluate(() => {
    window.__SV_DIORAMA__.app.setClockSpeed(0);
    window.__SV_DIORAMA__.app.setMinuteOfDay(570, true);
  });
  await page.waitForTimeout(160);
}

async function clickAoiOnTown(page, isTouch) {
  const pt = await page.evaluate(() => {
    const app = window.__SV_DIORAMA__.app;
    const npc = app.npcs.get("aoi");
    const rect = app.app.canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / 640, rect.height / 360);
    const offX = (rect.width - 640 * scale) / 2;
    const offY = (rect.height - 360 * scale) / 2;
    const cam = app.cameraRoot;
    return {
      x: Math.round(rect.left + offX + (cam.x + npc.x * cam.scale.x) * scale),
      y: Math.round(rect.top + offY + (cam.y + (npc.y - 16) * cam.scale.y) * scale),
    };
  });
  if (isTouch) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  // Wait for typewriter to reveal the full sentence (or skip via clicking text)
  await page.waitForTimeout(150);
  await page.locator("#dialogue-text").click({ force: true }).catch(() => {});
  await page.waitForTimeout(120);
}

async function readAoiState(page) {
  return page.evaluate(() => {
    const heartsMap = JSON.parse(localStorage.getItem("sv_kamakura_hearts_v1") || "{}");
    const eventsMap = JSON.parse(localStorage.getItem("sv_kamakura_heart_events_v1") || "{}");
    const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    return {
      day: Number(window.__SV_DIORAMA__.hud.state?.clock?.day ?? 0),
      dialogueOpen: Boolean(window.__SV_DIORAMA__.hud.dialogue?.isOpen?.()),
      banner: document.querySelector("#dialogue-banner")?.textContent?.trim() || "",
      heartsDisplay: document.querySelector("#dialogue-hearts")?.textContent?.trim() || "",
      text: document.querySelector("#dialogue-text")?.textContent?.trim() || "",
      actions: [...document.querySelectorAll("#dialogue-actions button")].map((b) => b.textContent?.trim()),
      friendship: heartsMap.aoi ?? null,
      aoiHeartEvents: Object.keys(eventsMap).filter((k) => k.startsWith("aoi:") && eventsMap[k]),
      lovedGiftChars: story.lovedGiftChars ?? [],
      giftTokensRemaining: story.giftTokensRemaining ?? null,
    };
  });
}

test(
  "real Chromium: befriended Aoi recognizes bond/loved gift after reload without replaying 2-Heart Story, gift/matcha preserves same-day chat guard, next-day chat works, and 390x844 touch matches",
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

    // 1. Desktop (1280x720): Untouched -> Give Loved Gift -> Same-day re-click (must NOT double-count chat!) -> Share Matcha -> 2-Heart Story -> End Day + Reload -> Day 2 Return recognizes bond & preserves seasonal variety!
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);
    await page.evaluate(async () => {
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
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);

    await travelToTown(page, false);
    await clickAoiOnTown(page, false);
    const untouched = await readAoiState(page);
    assert.equal(untouched.friendship?.talkCount, 1);
    assert.equal(untouched.friendship?.lastTalkDay, 1);
    assert.equal(untouched.heartsDisplay, "♡♡♡♡♡");
    assert.match(untouched.text, /Polished the storefront glass/i);

    // Give Aoi her loved Vintage Famicom Cartridge (consumes daily token, grants +2 -> talkCount 3, hearts 1)
    await page.locator("#dialogue-actions button", { hasText: "Give Gift" }).click();
    await page.waitForTimeout(180);
    await page.locator("#dialogue-actions button", { hasText: /Famicom|Cartridge/i }).click();
    await page.waitForTimeout(240);
    const afterGift = await readAoiState(page);
    assert.equal(afterGift.friendship?.talkCount, 3);
    assert.equal(afterGift.friendship?.hearts, 1);
    assert.equal(afterGift.friendship?.lastTalkDay, 1, "Gift must preserve clean lastTalkDay=1 (not synthetic 14056)");
    assert.equal(afterGift.giftTokensRemaining, 0, "Gift token gating must remain intact");
    assert.ok(afterGift.lovedGiftChars.includes("aoi"));
    await page.locator("#dialogue-actions button").first().click();
    await page.waitForTimeout(180);

    // Same-day re-click on Aoi: MUST NOT award duplicate friendly chat!
    await clickAoiOnTown(page, false);
    const sameDayAfterGift = await readAoiState(page);
    assert.equal(sameDayAfterGift.friendship?.talkCount, 3, "Same-day click after gift must NOT award duplicate friendly chat");
    assert.equal(sameDayAfterGift.friendship?.hearts, 1);

    // Deepen with Share Matcha -> reaches 2 hearts; verify lastTalkDay still stays 1 (no day+1000 corruption)
    await page.locator("#dialogue-actions button", { hasText: "Share Matcha" }).click();
    await page.waitForTimeout(200);
    const afterMatcha = await readAoiState(page);
    assert.equal(afterMatcha.friendship?.talkCount, 4);
    assert.equal(afterMatcha.friendship?.hearts, 2);
    assert.equal(afterMatcha.friendship?.lastTalkDay, 1, "Share Matcha must preserve clean lastTalkDay=1");

    // Re-click on Day 1 triggers Aoi's 2-Heart Story once without awarding duplicate talkCount!
    await clickAoiOnTown(page, false);
    const milestoneTalk = await readAoiState(page);
    assert.equal(milestoneTalk.friendship?.talkCount, 4, "Same-day click after Share Matcha must NOT award duplicate friendly chat");
    assert.deepEqual(milestoneTalk.aoiHeartEvents, ["aoi:2"]);
    for (let i = 0; i < 6; i++) {
      const open = await page.evaluate(() => Boolean(window.__SV_DIORAMA__.hud.dialogue?.isOpen?.()));
      if (!open) break;
      const nextBtn = page.locator("#dialogue-actions button", { hasText: /Next|Close/i }).first();
      if (await nextBtn.isVisible().catch(() => false)) await nextBtn.click();
      else await page.locator("#dialogue-close").click();
      await page.waitForTimeout(150);
    }

    // Leave to Studio, advance to Day 2, and RELOAD (OPFS + localStorage)
    await page.locator("#btn-map").click();
    await page.waitForSelector("#world-map-modal");
    await page.locator('#world-map-modal button.btn-travel-scene[data-scene="studio"]').click();
    await page.waitForTimeout(450);
    await page.locator("#btn-end-day").click();
    await page.waitForSelector("#day-ledger-modal");
    await page.locator("#btn-ledger-wake").click();
    await page.waitForTimeout(280);
    await dismissAll(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await dismissAll(page);

    // Day 2 return after reload: Aoi must recognize the saved bond/loved gift (NOT replay stranger line!), advance next-day chat cleanly (4 -> 5), and NOT replay 2-Heart Story!
    await travelToTown(page, false);
    await clickAoiOnTown(page, false);
    const day2Return = await readAoiState(page);
    assert.equal(day2Return.day, 2);
    assert.equal(day2Return.friendship?.talkCount, 5, "Next-day chat on Day 2 must advance talkCount cleanly");
    assert.equal(day2Return.friendship?.lastTalkDay, 2);
    assert.deepEqual(day2Return.aoiHeartEvents, ["aoi:2"]);
    assert.equal(day2Return.heartsDisplay, "♥♥♡♡♡");
    assert.doesNotMatch(day2Return.text, /Polished the storefront glass/i, "Befriended Aoi must not replay the untouched stranger line on reload");
    assert.match(day2Return.text, /vintage cartridge|personal case|back at the shop/i, "Befriended Aoi must surface contextual recognition");
    assert.doesNotMatch(day2Return.text, /Before you opened your/i, "Completed 2-Heart Story must never replay");

    // Second click on Day 2 rotates to seasonal line (preserving seasonal variety!) without adding duplicate Day 2 chat
    await page.keyboard.press("Escape");
    await page.waitForTimeout(160);
    await clickAoiOnTown(page, false);
    const day2SecondClick = await readAoiState(page);
    assert.equal(day2SecondClick.friendship?.talkCount, 5, "Second click on Day 2 must keep talkCount=5");
    assert.match(day2SecondClick.text, /Polished the storefront glass|cozy RPGs/i, "Seasonal line variety must stay reachable");
    await ctx.close();

    // 2. Narrow emulated touch (390x844): pre-fix legacy save (lastTalkDay=14056, hearts=2, aoi:2, lovedGift) reloads & recognizes Aoi cleanly on touch!
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await dismissAll(mobPage);
    await mobPage.evaluate(async () => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      const b = await worker.bootstrap();
      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      localStorage.setItem("sv_kamakura_hearts_v1", JSON.stringify({ aoi: { hearts: 2, lastTalkDay: 14056, talkCount: 4 } }));
      localStorage.setItem("sv_kamakura_heart_events_v1", JSON.stringify({ "aoi:2": true }));
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = [1];
      st.highestChapter = 1;
      st.lovedGiftChars = ["aoi"];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true, true);
    });
    await mobPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await dismissAll(mobPage);

    await travelToTown(mobPage, true);
    await clickAoiOnTown(mobPage, true);
    const mobReturn = await readAoiState(mobPage);
    assert.equal(mobReturn.friendship?.talkCount, 4, "Pre-fix lastTalkDay=14056 must not award duplicate Day 1 chat on touch");
    assert.equal(mobReturn.friendship?.lastTalkDay, 1);
    assert.equal(mobReturn.heartsDisplay, "♥♥♡♡♡");
    assert.match(mobReturn.text, /vintage cartridge|personal case|back at the shop/i);
    await mobCtx.close();
  },
);
