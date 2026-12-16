/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../engine/dioramaApp";
import type { SeasonId, WeatherKind } from "../engine/types";
import { buildMorningMail, displayProductName, sanitizeText } from "./japaneseTheme";
import type { StudioModals } from "./modals";
import { buildDayHighlights, getActiveLaunchProduct, hasMatchaInspiredToday, loadStoryState } from "./storyEngine";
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
  syncFromBootstrap: (boot: any, resetDayClock?: boolean) => Promise<void>;
  maybeTriggerStoryChapter: () => void;
  checkCareerMilestones: (showToast?: boolean) => number;
  openAwardsCeremony: (product?: any, markYearSeen?: boolean) => boolean;
  openMidBuildSparkCard: (force?: boolean) => boolean;
  openMorningGazette: () => void;
  toast: (msg: string) => void;
}

export async function executeEarlyAccess(host: HudLifecycleHost, productId: string): Promise<void> {
  host.app.audio.playUiClick();
  try {
    await host.worker.earlyAccess();
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot);
    host.app.burstShipCelebration();
    host.toggleDrawer(false);
    const shipped =
      (boot?.journey?.tycoon?.history ?? []).find((p: any) => p.id === productId) ??
      boot?.journey?.tycoon?.history?.[0];
    if (shipped) {
      const tyc = boot?.journey?.tycoon ?? {};
      const market = {
        trendTopicIds: (tyc.calendar?.trendTopicIds ?? []) as string[],
        rivalTopicId: tyc.rival?.topicId ?? null,
      };
      host.modals.showReviewCeremony(
        shipped,
        () => {
          host.toast(`Shipped "${displayProductName(shipped)}" in Early Access!`);
          window.setTimeout(() => host.maybeTriggerStoryChapter(), 180);
        },
        market,
      );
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
    await host.syncFromBootstrap(boot);
    host.app.burstShipCelebration();
    host.toggleDrawer(false);
    const shipped =
      (boot?.journey?.tycoon?.history ?? []).find((p: any) => p.id === productId) ??
      boot?.journey?.tycoon?.history?.[0];
    if (shipped) {
      const tyc = boot?.journey?.tycoon ?? {};
      const market = {
        trendTopicIds: (tyc.calendar?.trendTopicIds ?? []) as string[],
        rivalTopicId: tyc.rival?.topicId ?? null,
      };
      host.modals.showReviewCeremony(
        shipped,
        () => {
          host.toast(`"${displayProductName(shipped)}" is now selling! Check the Games Shelf for patches & sequels.`);
          window.setTimeout(() => host.maybeTriggerStoryChapter(), 180);
        },
        market,
      );
    } else {
      host.toast("Game shipped! Launch sales are rolling in!");
      window.setTimeout(() => host.maybeTriggerStoryChapter(), 180);
    }
  } catch (e: any) {
    host.toast(sanitizeText(e.message || "Release failed"));
  }
}

export async function executeEndDay(host: HudLifecycleHost): Promise<void> {
  if (!host.state) return;
  try {
    const prevDay = Number(host.state.clock?.day ?? 1);
    const cashBefore = Number(host.state.journey?.company?.cashCents ?? 0);
    const fansBefore = Number(host.state.journey?.company?.reputation ?? 0);

    await host.worker.endDay(prevDay);
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot, true);

    const tycoon = boot?.journey?.tycoon ?? {};
    const company = boot?.journey?.company ?? {};
    const nextDay = Number(boot?.clock?.day ?? prevDay + 1);
    const dev = tycoon.developing;
    const devSummary = dev
      ? dev.ready
        ? `"${displayProductName(dev)}" is READY TO SHIP!`
        : `"${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d · D${dev.design} C${dev.tech} H${dev.hype})`
      : "Studio rested & refreshed";

    if (dev) host.app.spawnWorkBubblesNow();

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
      giftGivenToday: storySnap.giftTokenDay === prevDay && storySnap.giftTokensRemaining === 0,
      fieldNotesTotal: storySnap.discoveredFieldNotes.length,
      earnedSealsCount: storySnap.earnedSeasonalSeals.length,
      activeLaunchTitle: liveLaunchTitle,
    });

    const runPostWakeEvents = (openGazetteImmediately: boolean) => {
      if (cashDelta > 0 && liveLaunchTitle) {
        host.app.burstDailySalesCelebration(cashDelta, liveLaunchTitle);
      }
      if (openGazetteImmediately) {
        host.openMorningGazette();
        return;
      }
      host.toast(`Day ${nextDay} begins at ${host.studioName}.`);
      window.setTimeout(() => {
        host.checkCareerMilestones(true);
        const curStory = loadStoryState();
        const curYear = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(nextDay / 28)));
        const isYearEndAwards =
          nextDay > 1 &&
          (nextDay % 28 === 1 || tycoon?.calendar?.nextEvent?.id === "festival") &&
          (tycoon?.history ?? []).length > 0 &&
          !curStory.annualAwardYearsSeen.includes(curYear);
        if (isYearEndAwards && !host.isAnyModalOpen() && !host.isDialogueOpen()) {
          host.openAwardsCeremony(undefined, true);
          return;
        }
        host.maybeTriggerStoryChapter();
        const activeDev = host.state?.journey?.tycoon?.developing;
        if (activeDev && !activeDev.ready && Number(activeDev.devDays ?? 0) >= 1) {
          host.openMidBuildSparkCard(false);
        }
      }, 220);
    };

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
        nextEvent: tycoon.calendar?.nextEvent ?? null,
        morningMailPreview: nextMail ? { from: nextMail.from, subject: nextMail.subject } : null,
        highlights,
        canOpenGazette: nextDay >= 2,
      },
      () => runPostWakeEvents(false),
      () => runPostWakeEvents(true),
    );
  } catch (e: any) {
    host.toast(sanitizeText(e.message || "Could not advance day"));
  }
}
