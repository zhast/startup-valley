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

async function seedWinterStudio(page, { fieldNoteCount, awardWon }) {
  await page.evaluate(
    async ({ notes, won }) => {
      const { worker, hud } = window.__SV_DIORAMA__;
      await worker.hire("mira");
      let b = await worker.bootstrap();
      for (let g = 0; g < 3; g++) {
        const topics = ["gaming", "cooking", "fitness"];
        await worker.startProject({ topicId: topics[g], typeId: "template_pack", size: "short" });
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
        if (!(b.employees || []).some((e) => e.id === "theo") && Number(b.journey?.company?.cashCents ?? 0) >= 20000) {
          await worker.hire("theo");
          b = await worker.bootstrap();
        }
        if ((b.journey?.tycoon?.office?.level ?? 1) < 2 && b.journey?.tycoon?.office?.next?.enabled) {
          await worker.expandOffice();
          b = await worker.bootstrap();
        }
      }
      let curDay = Number(b.clock?.day ?? 1);
      while (curDay < 85) {
        await worker.endDay(curDay);
        curDay += 1;
      }
      b = await worker.bootstrap();

      localStorage.setItem("sv_kamakura_studio_name_v1", "Kamakura Cove");
      const allNotes = ["fn_studio_boat", "fn_studio_pine", "fn_town_enoden", "fn_town_lantern", "fn_shrine_koi", "fn_shrine_torii"];
      const st = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      st.seenChapters = [1, 2, 3, 4, 5, 6, 7];
      st.highestChapter = 7;
      st.annualAwardYearsSeen = [1, 2, 3, 4];
      st.discoveredFieldNotes = allNotes.slice(0, notes);
      st.completedSeasonalChallenges = [];
      st.earnedSeasonalSeals = [];
      st.jamCartridges = [];
      st.awardTrophies = [
        {
          id: "award_p1_y1",
          productId: "p1",
          gameTitle: "Tidebound",
          topicId: "gaming",
          typeId: "template_pack",
          score: won ? 8 : 5,
          category: "Best Seaside Indie",
          year: 1,
          day: 29,
          won,
        },
      ];
      localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(st));
      await hud.syncFromBootstrap(b, true);
    },
    { notes: fieldNoteCount, won: awardWon },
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
  "real Chromium: Winter Challenge rejects lost awards, shows Winter Gazette/Board payoff clarity, and celebrates Winter Seal on 6th Field Note discovery",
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

    // 1. Control: lost award (won: false) with 6 Field Notes & Ocean Loft must NOT earn Winter Seal
    const lostCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const lostPage = await lostCtx.newPage();
    await lostPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(lostPage);
    await seedWinterStudio(lostPage, { fieldNoteCount: 6, awardWon: false });
    await lostPage.locator("#btn-studio").click();
    await lostPage.waitForSelector("#studio-drawer.open");
    await lostPage.locator('#studio-drawer .drawer-tab[data-tab="story"]').click();
    await lostPage.waitForSelector("#seasonal-challenge-card");

    const lostState = await lostPage.evaluate(() => {
      const card = document.querySelector("#seasonal-challenge-card");
      const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      const legendRow = Array.from(card?.querySelectorAll(".seasonal-challenge-row") || []).find((r) =>
        /Year-End Legend/.test(r.textContent || ""),
      );
      return {
        badge: card?.querySelector(".card-title .badge")?.textContent?.trim() || "",
        legendDone: Boolean(legendRow?.classList.contains("done")),
        seals: story.earnedSeasonalSeals || [],
      };
    });
    assert.equal(lostState.legendDone, false, "Lost award (won: false) must not mark Year-End Legend complete");
    assert.equal(lostState.badge, "2 / 3");
    assert.ok(!lostState.seals.includes("winter"), "Lost award must not grant Winter Seal");
    await lostCtx.close();

    // 2. Engage on 390x844 narrow touch: Winter Gazette -> Board payoff & 5/6 progress -> tap 6th Field Note -> visible Winter Seal toast & reload persistence
    const engCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const engPage = await engCtx.newPage();
    await engPage.goto(url, { waitUntil: "domcontentloaded" });
    await waitBoot(engPage);
    await seedWinterStudio(engPage, { fieldNoteCount: 5, awardWon: true });

    await engPage.locator("#btn-mail").tap();
    await engPage.waitForSelector("#morning-gazette-modal");
    const gazetteRow = await engPage.evaluate(() => {
      const row = document.querySelector('#gazette-checklist [data-gazette-item="seasonal"]');
      return {
        icon: row?.querySelector(".gazette-check-ico")?.textContent?.trim() || "",
        title: row?.querySelector("strong")?.textContent?.trim() || "",
      };
    });
    assert.equal(gazetteRow.icon, "❄", "Winter Gazette must display ❄ icon");
    assert.match(gazetteRow.title, /Winter Challenges/i);

    await engPage.locator('#gazette-checklist [data-gazette-item="seasonal"] button').tap();
    await engPage.waitForSelector("#seasonal-challenge-card");
    const boardText = (await engPage.locator("#seasonal-challenge-card").textContent()) || "";
    assert.match(boardText, /5\/6/, "Board must show live Field Note progress (5/6)");
    assert.match(boardText, /Winter Seal.*YUKI/i, "Board must visibly explain Winter Seal payoff on touch");

    await engPage.locator("#btn-drawer-close").tap();
    await engPage.waitForTimeout(200);

    // Record toasts and tap the 6th Field Note on the Ocean Loft pier
    await engPage.evaluate(() => {
      const hud = window.__SV_DIORAMA__.hud;
      const orig = hud.toast.bind(hud);
      window.__TOASTS__ = [];
      hud.toast = (m) => {
        window.__TOASTS__.push(String(m));
        return orig(m);
      };
    });
    const notePt = await engPage.evaluate(() => {
      const { app } = window.__SV_DIORAMA__;
      const entry = app.widgets.fieldNoteNodes?.[0];
      if (!entry) return null;
      app.setZoom(1.0);
      app.camera.panOffsetX = entry.spec.x - 320;
      return { x: entry.spec.x, y: entry.spec.y };
    });
    assert.ok(notePt, "Expected an undiscovered Field Note in Tier 2 Ocean Loft");
    await engPage.waitForTimeout(350);
    const tapPt = await engPage.evaluate((p) => {
      const { app } = window.__SV_DIORAMA__;
      const rect = app.app.canvas.getBoundingClientRect();
      const scale = Math.max(rect.width / 640, rect.height / 360);
      const offX = (rect.width - 640 * scale) / 2;
      const offY = (rect.height - 360 * scale) / 2;
      const cam = app.cameraRoot;
      return {
        x: rect.left + offX + (cam.x + p.x * cam.scale.x) * scale,
        y: rect.top + offY + (cam.y + p.y * cam.scale.y) * scale,
      };
    }, notePt);
    await engPage.touchscreen.tap(tapPt.x, tapPt.y);
    await engPage.waitForTimeout(350);

    const afterNote = await engPage.evaluate(() => {
      const story = JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}");
      return {
        toasts: window.__TOASTS__ || [],
        seals: story.earnedSeasonalSeals || [],
        notes: (story.discoveredFieldNotes || []).length,
      };
    });
    assert.equal(afterNote.notes, 6);
    assert.ok(afterNote.seals.includes("winter"), "6th Field Note must unlock Winter Seal");
    assert.ok(
      afterNote.toasts.some((msg) => /Winter Seal/i.test(msg)),
      `Completing Winter Seal via 6th Field Note must visibly notify the player (got toasts: ${afterNote.toasts.join(" | ")})`,
    );

    // Reload persistence
    await engPage.reload({ waitUntil: "domcontentloaded" });
    await waitBoot(engPage);
    await dismissAll(engPage);
    const reloadedSeals = await engPage.evaluate(
      () => JSON.parse(localStorage.getItem("sv_kamakura_story_v1") || "{}").earnedSeasonalSeals || [],
    );
    assert.ok(reloadedSeals.includes("winter"), "Winter Seal must persist across OPFS reload");
    await engCtx.close();
  },
);
