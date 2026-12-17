/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../engine/dioramaApp";
import type { SeasonId, WeatherKind } from "../engine/types";
import { buildMorningMail, displayProductName, extractFavoredTopicIds, sanitizeText } from "./japaneseTheme";
import type { StudioModals } from "./modals";
import {
  buildDayHighlights,
  formatBackCatalogPaydayNotice,
  getActiveLaunchProduct,
  hasMatchaInspiredToday,
  loadStoryState,
  shouldDeferEarlyMidBuildSpark,
} from "./storyEngine";
import type { OfflineWorkerClient } from "./workerClient";

export interface HudLifecycleHost {
  state: any;
  studioName: string;
  app: DioramaApp;
  worker: OfflineWorkerClient;
  modals: StudioModals;
  weatherForDay: (day: number, season: SeasonId) => WeatherKind;
  isAnyModalOpen: () => boolean;
  isDialogueOpen: () => boolean;
  toggleDrawer: (open: boolean) => void;
  returnToStudioForNewDay?: () => Promise<void>;
  syncFromBootstrap: (boot: any, resetDayClock?: boolean, skipStoryAutoTrigger?: boolean) => Promise<void>;
  maybeTriggerStoryChapter: () => boolean;
  announcePendingStoryChapter?: () => number | null;
  checkCareerMilestones: (showToast?: boolean) => number;
  openAwardsCeremony: (product?: any, markYearSeen?: boolean) => boolean;
  openMidBuildSparkCard: (force?: boolean) => boolean;
  offerDeferredMidBuildSpark?: (productId: string) => boolean;
  openMorningGazette: () => void;
  onPostWakeExecuted?: (info: { day: number; outcome: "awards" | "story" | "spark" | "spark_deferred" | "none" }) => void;
  toast: (msg: string) => void;
}

export async function executeEarlyAccess(host: HudLifecycleHost, productId: string): Promise<void> {
  host.app.audio.playUiClick();
  try {
    await host.worker.earlyAccess();
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot, false, true);
    host.toggleDrawer(false);
    const history: any[] = boot?.journey?.tycoon?.history ?? [];
    const shipped = history.find((p: any) => p.id === productId) ?? history[0];
    if (shipped) {
      const tyc = boot?.journey?.tycoon ?? {};
      const shippedType = (tyc.types ?? []).find((t: any) => t.id === shipped.typeId) ?? null;
      const market = {
        trendTopicIds: extractFavoredTopicIds(tyc.calendar),
        rivalTopicId: tyc.rival?.topicId ?? null,
        typeWeights: shippedType
          ? {
              design: Number(shippedType.design ?? 0),
              tech: Number(shippedType.tech ?? 0),
              hype: Number(shippedType.hype ?? 0),
              devDays: Number(shippedType.devDays ?? 0),
            }
          : null,
        currentDay: Number(boot?.clock?.day ?? 0) || null,
      };
      const shippedTitle = displayProductName(shipped);
      const isFirstLaunch = history.length === 1;
      host.modals.showReviewCeremony(
        shipped,
        () => {
          host.app.burstShipCelebration({
            title: shippedTitle,
            score: Number(shipped.review?.score ?? 0),
            isFirstLaunch,
          });
          const pendingCh = host.announcePendingStoryChapter?.() ?? null;
          if (pendingCh !== null) {
            host.toast(`Shipped "${shippedTitle}"! Celebrate, or click 📖 Ch. ${pendingCh} when ready.`);
          } else {
            host.toast(`Shipped "${shippedTitle}" in Early Access!`);
          }
        },
        market,
      );
    } else {
      host.app.burstShipCelebration();
    }
  } catch (e: any) {
    host.toast(sanitizeText(e.message || "Early Access unavailable"));
  }
}

export async function executeRelease(host: HudLifecycleHost, productId: string): Promise<void> {
  host.app.audio.playUiClick();
  try {
    await host.worker.releaseProject(productId);
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot, false, true);
    host.toggleDrawer(false);
    const history: any[] = boot?.journey?.tycoon?.history ?? [];
    const shipped = history.find((p: any) => p.id === productId) ?? history[0];
    if (shipped) {
      const tyc = boot?.journey?.tycoon ?? {};
      const shippedType = (tyc.types ?? []).find((t: any) => t.id === shipped.typeId) ?? null;
      const market = {
        trendTopicIds: extractFavoredTopicIds(tyc.calendar),
        rivalTopicId: tyc.rival?.topicId ?? null,
        typeWeights: shippedType
          ? {
              design: Number(shippedType.design ?? 0),
              tech: Number(shippedType.tech ?? 0),
              hype: Number(shippedType.hype ?? 0),
              devDays: Number(shippedType.devDays ?? 0),
            }
          : null,
        currentDay: Number(boot?.clock?.day ?? 0) || null,
      };
      const shippedTitle = displayProductName(shipped);
      const isFirstLaunch = history.length === 1;
      host.modals.showReviewCeremony(
        shipped,
        () => {
          host.app.burstShipCelebration({
            title: shippedTitle,
            score: Number(shipped.review?.score ?? 0),
            isFirstLaunch,
          });
          const pendingCh = host.announcePendingStoryChapter?.() ?? null;
          if (pendingCh !== null) {
            host.toast(`"${shippedTitle}" is selling! Celebrate on the veranda, or click 📖 Ch. ${pendingCh} when ready.`);
          } else {
            host.toast(`"${shippedTitle}" is now selling! Check the Games Shelf for patches & sequels.`);
          }
        },
        market,
      );
    } else {
      host.app.burstShipCelebration();
      host.toast("Game shipped! Launch sales are rolling in!");
      host.announcePendingStoryChapter?.();
    }
  } catch (e: any) {
    host.toast(sanitizeText(e.message || "Release failed"));
  }
}

export interface PostWakeOrchestratorInput {
  nextDay: number;
  studioName: string;
  tycoon: any;
  cashDelta: number;
  liveLaunchTitle: string | null;
  host: {
    state: any;
    app: { burstDailySalesCelebration: (deltaCents: number, title?: string) => void };
    modals: { scheduleAfterAllClosed: (fn: () => void) => void };
    isAnyModalOpen: () => boolean;
    isDialogueOpen: () => boolean;
    checkCareerMilestones: (showToast?: boolean) => number;
    openAwardsCeremony: (product?: any, markYearSeen?: boolean) => boolean;
    maybeTriggerStoryChapter: () => boolean | void;
    openMidBuildSparkCard: (force?: boolean) => boolean;
    offerDeferredMidBuildSpark?: (productId: string) => boolean;
    openMorningGazette: () => void;
    onPostWakeExecuted?: (info: { day: number; outcome: "awards" | "story" | "spark" | "spark_deferred" | "none" }) => void;
    toast: (msg: string) => void;
  };
  schedule?: (fn: () => void, delayMs: number) => void;
  getStoryState?: () => { annualAwardYearsSeen: number[] };
}

/**
 * Coordinates both End-of-Day wake paths ("Wake Up — Start Day X" and "Wake Up & Read Gazette 📰")
 * so daily sales sparkles, career milestones, year-end awards, story chapters, and mid-build sparks
 * execute with exact-once parity and sensible modal sequencing (never lost and never duplicated).
 */
/**
 * Pure check for whether the Annual Golden Cartridge Awards Ceremony is due on this day
 * and has not yet been recorded for the current year. Shared by uninterrupted morning wake
 * and fresh-reload bootstrap so closing/reloading across a season rollover never drops awards.
 */
export function isAnnualAwardsDue(
  day: number,
  tycoon: any,
  annualAwardYearsSeen: number[],
): boolean {
  const curYear = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(day / 28)));
  return (
    day > 1 &&
    (day % 28 === 1 || tycoon?.calendar?.nextEvent?.id === "festival") &&
    (tycoon?.history ?? []).length > 0 &&
    !annualAwardYearsSeen.includes(curYear)
  );
}

export function createPostWakeOrchestrator(input: PostWakeOrchestratorInput): {
  wakeNormal: () => void;
  wakeAndReadGazette: () => void;
  hasRunPostWakeChecks: () => boolean;
} {
  const { nextDay, studioName, tycoon, cashDelta, liveLaunchTitle, host } = input;
  const defer = input.schedule ?? ((fn: () => void, ms: number) => {
    window.setTimeout(fn, ms);
  });
  const readStory = input.getStoryState ?? (() => loadStoryState());

  let salesCelebrated = false;
  let postWakeScheduled = false;
  let postWakeExecuted = false;

  const celebrateDailySalesOnce = () => {
    if (salesCelebrated) return;
    salesCelebrated = true;
    if (cashDelta > 0 && liveLaunchTitle) {
      host.app.burstDailySalesCelebration(cashDelta, liveLaunchTitle);
    }
  };

  const executePostWakeChecksOnce = () => {
    if (postWakeExecuted) return;
    // If another modal or async transition opened during the brief wake delay, re-queue instead of dropping checks!
    if (host.isAnyModalOpen() || host.isDialogueOpen()) {
      postWakeScheduled = false;
      host.modals.scheduleAfterAllClosed(() => {
        schedulePostWakeOnce();
      });
      return;
    }
    postWakeExecuted = true;
    host.checkCareerMilestones(true);
    const curStory = readStory();
    const isYearEndAwards = isAnnualAwardsDue(nextDay, tycoon, curStory.annualAwardYearsSeen);
    if (isYearEndAwards) {
      host.openAwardsCeremony(undefined, true);
      host.onPostWakeExecuted?.({ day: nextDay, outcome: "awards" });
      return;
    }
    const storyTriggered = Boolean(host.maybeTriggerStoryChapter());
    if (storyTriggered) {
      host.onPostWakeExecuted?.({ day: nextDay, outcome: "story" });
      return;
    }
    let sparkOutcome: "spark" | "spark_deferred" | "none" = "none";
    if (!host.isAnyModalOpen() && !host.isDialogueOpen()) {
      const activeDev = host.state?.journey?.tycoon?.developing;
      if (activeDev && !activeDev.ready && Number(activeDev.devDays ?? 0) >= 1) {
        const shippedCount = (tycoon?.history ?? host.state?.journey?.tycoon?.history ?? []).length;
        if (shouldDeferEarlyMidBuildSpark({ day: nextDay, shippedCount }) && host.offerDeferredMidBuildSpark) {
          sparkOutcome = host.offerDeferredMidBuildSpark(String(activeDev.id || "")) ? "spark_deferred" : "none";
        } else {
          sparkOutcome = host.openMidBuildSparkCard(false) ? "spark" : "none";
        }
      }
    }
    host.onPostWakeExecuted?.({ day: nextDay, outcome: sparkOutcome });
  };

  const schedulePostWakeOnce = () => {
    if (postWakeScheduled) return;
    postWakeScheduled = true;
    defer(executePostWakeChecksOnce, 220);
  };

  return {
    wakeNormal: () => {
      celebrateDailySalesOnce();
      host.toast(`Day ${nextDay} begins at ${studioName}.`);
      schedulePostWakeOnce();
    },
    wakeAndReadGazette: () => {
      celebrateDailySalesOnce();
      host.openMorningGazette();
      // Run the exact same post-wake checks once the Gazette (and any chained modal) closes back to the studio!
      host.modals.scheduleAfterAllClosed(() => {
        host.toast(`Day ${nextDay} begins at ${studioName}.`);
        schedulePostWakeOnce();
      });
    },
    hasRunPostWakeChecks: () => postWakeExecuted,
  };
}

export function formatDayLedgerDevSummary(opts: {
  dev: any;
  bugsClearedToday: number;
  bugsAfter: number;
  shippedToday?: any;
}): string {
  const { dev, bugsClearedToday, bugsAfter, shippedToday } = opts;
  if (dev) {
    if (bugsClearedToday > 0) {
      if (dev.ready && bugsAfter === 0) {
        return `"${displayProductName(dev)}" — Squashed ${bugsClearedToday} bug${bugsClearedToday === 1 ? "" : "s"}! ✓ Clean & READY TO SHIP!`;
      }
      if (dev.ready) {
        return `"${displayProductName(dev)}" — Squashed ${bugsClearedToday} bug${bugsClearedToday === 1 ? "" : "s"} (${bugsAfter} left) · READY TO SHIP!`;
      }
      return `"${displayProductName(dev)}" — Squashed ${bugsClearedToday} bug${bugsClearedToday === 1 ? "" : "s"} (${dev.devDays}/${dev.devDaysRequired}d · D${dev.design} C${dev.tech} H${dev.hype})`;
    }
    if (dev.ready) return `"${displayProductName(dev)}" is READY TO SHIP!`;
    return `"${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d · D${dev.design} C${dev.tech} H${dev.hype})`;
  }
  if (shippedToday) {
    const score = Number(shippedToday.review?.score ?? 0);
    const dollars = Math.round(Number(shippedToday.salesCents ?? 0) / 100);
    const fans = Number(shippedToday.fans ?? 0);
    return `🚀 Shipped "${displayProductName(shippedToday)}" (★ ${score}/10 · $${dollars.toLocaleString("en-US")} · +${fans}★)!`;
  }
  return "Studio rested & refreshed";
}

export async function executeEndDay(host: HudLifecycleHost): Promise<void> {
  if (!host.state) return;
  try {
    const prevDay = Number(host.state.clock?.day ?? 1);
    const cashBefore = Number(host.state.journey?.company?.cashCents ?? 0);
    const fansBefore = Number(host.state.journey?.company?.reputation ?? 0);
    const prevDev = host.state.journey?.tycoon?.developing ?? null;
    const prevCatalog = host.state.journey?.tycoon?.catalog ?? null;
    const bugsBefore = typeof prevDev?.bugs === "object" && prevDev?.bugs ? Number(prevDev.bugs.count ?? 0) : 0;
    const wasFixingBugs = Boolean(typeof prevDev?.bugs === "object" && prevDev?.bugs?.fixing);

    await host.worker.endDay(prevDay);
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot, true, true);
    if (host.app.getScene?.() && host.app.getScene() !== "studio" && host.returnToStudioForNewDay) {
      await host.returnToStudioForNewDay();
    }

    const tycoon = boot?.journey?.tycoon ?? {};
    const company = boot?.journey?.company ?? {};
    const nextDay = Number(boot?.clock?.day ?? prevDay + 1);
    const dev = tycoon.developing;
    const bugsAfter = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    const bugsClearedToday = dev && wasFixingBugs && bugsBefore > bugsAfter ? bugsBefore - bugsAfter : 0;
    const shippedToday = !dev
      ? (tycoon.history ?? []).find((p: any) => Number(p.releasedDay) === prevDay) ?? null
      : null;
    const devSummary = formatDayLedgerDevSummary({ dev, bugsClearedToday, bugsAfter, shippedToday });

    if (bugsClearedToday > 0) host.app.burstBugSquash(true);
    else if (dev) host.app.spawnWorkBubblesNow();

    const nextSeason = (tycoon.calendar?.season ?? "spring") as SeasonId;
    const nextWeather = host.weatherForDay(nextDay, nextSeason);
    const nextMail = buildMorningMail(nextDay, host.studioName, tycoon, nextWeather);
    const cashAfterCents = Number(company.cashCents ?? cashBefore);
    const cashDelta = cashAfterCents - cashBefore;
    const liveLaunch = getActiveLaunchProduct(tycoon.history ?? []);
    const liveLaunchTitle = liveLaunch ? displayProductName(liveLaunch) : null;
    const storySnap = loadStoryState();
    const highlights = buildDayHighlights({
      day: prevDay,
      matchaDone: hasMatchaInspiredToday(prevDay),
      giftGivenToday: Number(storySnap.lastGiftDay ?? 0) === prevDay,
      devCapsulePulledToday: Number(storySnap.lastCapsuleDay ?? 0) === prevDay,
      fieldNotesTotal: storySnap.discoveredFieldNotes.length,
      earnedSealsCount: storySnap.earnedSeasonalSeals.length,
      activeLaunchTitle: liveLaunchTitle,
    });

    const wake = createPostWakeOrchestrator({
      nextDay,
      studioName: host.studioName,
      tycoon,
      cashDelta,
      liveLaunchTitle,
      host,
    });

    const listedProd = prevCatalog?.productId
      ? (tycoon.history ?? []).find((p: any) => p.id === prevCatalog.productId) ?? null
      : null;
    const catalogNotice = formatBackCatalogPaydayNotice({
      finishedDay: prevDay,
      prevCatalog,
      nextCatalog: tycoon.catalog ?? null,
      productTitle: listedProd ? displayProductName(listedProd) : prevCatalog?.name ?? null,
    });

    host.modals.showDayLedger(
      {
        studioName: host.studioName,
        finishedDay: prevDay,
        nextDay,
        calendarLabel: tycoon.calendar?.label ?? `Spring ${nextDay} · Year 1`,
        nextWeather,
        cashBeforeCents: cashBefore,
        cashAfterCents,
        fansBefore,
        fansAfter: Number(company.reputation ?? fansBefore),
        devSummary,
        payrollNotice: tycoon.payroll?.notice || "",
        catalogNotice,
        nextEvent: tycoon.calendar?.nextEvent ?? null,
        morningMailPreview: nextMail ? { from: nextMail.from, subject: nextMail.subject } : null,
        highlights,
        canOpenGazette: nextDay >= 2,
      },
      () => wake.wakeNormal(),
      () => wake.wakeAndReadGazette(),
    );
  } catch (e: any) {
    host.toast(sanitizeText(e.message || "Could not advance day"));
  }
}
