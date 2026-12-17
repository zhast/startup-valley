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

/**
 * Seeds a first-time studio owner after Game #1:
 * - "just_enough": 4 RP (solo 1d short Pixel Puzzle -> exact 4 RP for a 4 RP Theme, 2 RP short of a 6 RP Genre)
 * - "just_short": 3 RP (7 RP after Mira 1d short -> unlock Street Skate 4 RP -> 3 RP remaining, 1 RP short of Shrine Romance 4 RP!)
 * - "already_unlocked": Shrine Romance already unlocked -> 3 RP remaining
 */
async function seedLabSave(page, mode) {
  await page.evaluate(async (armMode) => {
    const { worker, hud } = window.__SV_DIORAMA__;
    let b = await worker.bootstrap();
    if (armMode === "just_enough") {
      await worker.startProject({ topicId: "gaming", typeId: "template_pack", size: "short", staffIds: ["founder"] });
      b = await worker.bootstrap();
      const p1 = b.journey?.tycoon?.developing?.id;
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      if (p1 && b.journey?.tycoon?.developing?.ready) {
        await worker.releaseProject(p1);
        b = await worker.bootstrap();
      }
    } else {
      await worker.hire("mira");
      b = await worker.bootstrap();
      await worker.startProject({ topicId: "gaming", typeId: "template_pack", size: "short", staffIds: ["founder", "mira"] });
      b = await worker.bootstrap();
      const p1 = b.journey?.tycoon?.developing?.id;
      await worker.endDay(Number(b.clock?.day ?? 1));
      b = await worker.bootstrap();
      if (p1 && b.journey?.tycoon?.developing?.ready) {
        await worker.releaseProject(p1);
        b = await worker.bootstrap();
      }
      if (armMode === "just_short") {
        // Spend 4 of 7 RP on Street Skate -> leaves exactly 3 RP (1 RP short of 4 RP Shrine Romance!)
        await worker.research("topic", "sneakers");
        b = await worker.bootstrap();
      } else if (armMode === "already_unlocked") {
        await worker.research("topic", "dating");
        b = await worker.bootstrap();
      }
    }
    localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
    const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
    st.seenChapters = [1, 2];
    st.highestChapter = 2;
    st.annualAwardYearsSeen = [1, 2, 3];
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
  "real Chromium: Research Lab explains permanent Pitch unlock & +6% fit bonus, contrasts 4 RP Theme vs 6 RP Genre, gates 3 RP shortfall, guides to Pitch, and persists Researched (+6% fit) across reload",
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

    // 1. Just-short control (3 RP, 1 RP short of 4 RP Shrine Romance): disabled, 0 RP spent, not in Pitch
    const shortCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const shortPage = await shortCtx.newPage();
    await shortPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(shortPage);
    await seedLabSave(shortPage, "just_short");
    await openTab(shortPage, "story", false);
    const shortSnap = await shortPage.evaluate(() => {
      const btn = document.querySelector('#board-rd-details button[data-research-id="dating"]');
      return {
        rp: Number(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.researchPoints ?? 0),
        benefit: document.querySelector("#board-rd-benefit")?.textContent?.trim() || "",
        guidance: document.querySelector("#board-rd-guidance")?.textContent?.trim() || "",
        disabled: Boolean(btn?.disabled),
        title: btn?.getAttribute("title") || "",
      };
    });
    assert.equal(shortSnap.rp, 3);
    assert.equal(shortSnap.disabled, true);
    assert.match(shortSnap.guidance, /3 RP on hand.*need 1 more RP/i);
    assert.match(shortSnap.benefit, /Permanent Pitch unlocks.*\+6%/i);
    assert.match(shortSnap.title, /Need 1 more RP \(3\/4 RP\)/i);
    await openTab(shortPage, "projects", false);
    assert.equal(await shortPage.locator('#pitch-topic-chips .pitch-chip[data-topic="dating"]').count(), 0);
    await shortCtx.close();

    // 2. Just-enough (4 RP) on 1280x720 desktop: contrasts 4 RP Theme vs 6 RP Genre, unlocks Shrine Romance -> toast points to Projects -> Pitch -> start build -> reload shows Researched (+6% fit)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(page);
    await seedLabSave(page, "just_enough");
    await openTab(page, "story", false);

    const beforeUnlock = await page.evaluate(() => ({
      rp: Number(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.researchPoints ?? 0),
      guidance: document.querySelector("#board-rd-guidance")?.textContent?.trim() || "",
      benefit: document.querySelector("#board-rd-benefit")?.textContent?.trim() || "",
      genreDisabled: Boolean(document.querySelector('#board-rd-details button[data-research-id="coaching"]')?.disabled),
    }));
    assert.equal(beforeUnlock.rp, 4);
    assert.equal(beforeUnlock.genreDisabled, true, "6 RP Genre must remain gated at 4 RP");
    assert.match(beforeUnlock.guidance, /4 RP ready.*save 2 more RP for a 6 RP genre/i);
    assert.match(beforeUnlock.benefit, /Permanent Pitch unlocks.*\+6%.*\+12%/i);

    await page.locator('#board-rd-details button[data-research-id="dating"]').click();
    await page.waitForTimeout(260);
    const afterUnlock = await page.evaluate(() => ({
      rp: Number(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.researchPoints ?? 0),
      toast: document.querySelector("#hud-toast")?.textContent?.trim() || "",
      stillInLab: Boolean(document.querySelector('#board-rd-details button[data-research-id="dating"]')),
    }));
    assert.equal(afterUnlock.rp, 0, "Unlocking 4 RP theme must spend exactly 4 RP");
    assert.equal(afterUnlock.stillInLab, false, "Unlocked theme must leave locked Research Lab list");
    assert.match(afterUnlock.toast, /Shrine Romance.*Projects → Pitch.*\+6% review fit/i);

    // Use the unlock in Projects -> Pitch -> Start Development -> Day 1 -> OPFS reload
    await openTab(page, "projects", false);
    const chip = page.locator('#pitch-topic-chips .pitch-chip[data-topic="dating"]');
    assert.equal(await chip.count(), 1, "Unlocked Shrine Romance must appear in Pitch");
    await chip.click();
    await page.waitForTimeout(140);
    await page.locator("#btn-start-dev").click();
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
    await openTab(page, "projects", false);
    const reloaded = await page.evaluate(() => ({
      datingUnlocked: Boolean((window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.topics ?? []).find((t) => t.id === "dating")?.unlocked),
      devTopicId: window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.topicId ?? null,
      devResearchBonus: Number(window.__SV_DIORAMA__.hud.state?.journey?.tycoon?.developing?.researchBonus ?? 0),
      researchTag: document.querySelector('#active-build-direction .build-dir-tag[data-dir-tag="research"]')?.textContent?.trim() || null,
    }));
    assert.equal(reloaded.datingUnlocked, true);
    assert.equal(reloaded.devTopicId, "dating");
    assert.equal(reloaded.devResearchBonus, 6);
    assert.match(reloaded.researchTag || "", /Researched \(\+6% fit\)/i);
    await ctx.close();

    // 3. Already-unlocked control on narrow emulated touch (390x844): Shrine Romance absent from Lab, immediately selectable in Pitch
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(mobPage);
    await seedLabSave(mobPage, "already_unlocked");
    await openTab(mobPage, "story", true);
    assert.equal(await mobPage.locator('#board-rd-details button[data-research-id="dating"]').count(), 0);
    await openTab(mobPage, "projects", true);
    const mobChip = mobPage.locator('#pitch-topic-chips .pitch-chip[data-topic="dating"]');
    assert.equal(await mobChip.count(), 1);
    await mobChip.tap();
    await mobPage.waitForTimeout(140);
    assert.equal(await mobChip.evaluate((el) => el.classList.contains("selected")), true);
    await mobCtx.close();
  },
);
