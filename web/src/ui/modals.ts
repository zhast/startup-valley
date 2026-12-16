/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StudioAudio } from "../engine/audio";
import type { FestivalAtmosphereId, SceneId, SeasonId } from "../engine/types";
import type { MorningMailItem, PostMortemMarketContext } from "./japaneseTheme";
import type {
  AwardTrophyRecord,
  ChapterNum,
  CutsceneBeat,
  GazetteActionId,
  JamCartridgeRecord,
  MatchaRitualGrade,
  MorningGazetteData,
  StoryRuntimeContext,
  YearAlmanacData,
} from "./storyEngine";
import { renderMorningGazette } from "./modals/gazetteModal";
import { renderEnodenShowcaseModal } from "./modals/enodenShowcaseModal";
import { renderMatchaRitualModal } from "./modals/matchaRitualModal";
import type { EnodenPosterInput } from "./postcard";
import {
  renderAwardsCeremony,
  renderDayLedger,
  renderMorningMail,
  renderReviewCeremony,
  renderWelcomeCard,
  renderYearAlmanacModal,
} from "./modals/ceremonyModals";
import {
  renderJukebox,
  renderPierGameJam,
  renderStoryJournal,
} from "./modals/chronicleAndJamModals";
import { renderTrophyHall } from "./modals/hallOfFameModal";
import type { DayLedgerData, ModalHost } from "./modals/modalShell";
import {
  renderExpoBooth,
  renderGameShop,
  renderPostcardPreview,
  renderShrineModal,
  renderStudioGuide,
  renderWorldMap,
} from "./modals/worldModals";

export type { DayLedgerData };

/**
 * Clean facade managing the shared modal overlay, ARIA dialog attributes,
 * keyboard focus capture/restore, lifecycle timers, and EQ animation frame,
 * delegating rendering to cohesive submodules under `web/src/ui/modals/`.
 */
export class StudioModals {
  private readonly overlay: HTMLElement;
  private readonly audio: StudioAudio;
  private timers: number[] = [];
  private cleanups: Array<() => void> = [];
  private onDismissCallbacks: Array<() => void> = [];
  private eqRafId: number | null = null;
  private lastFocused: HTMLElement | null = null;
  private asyncChainFocus: HTMLElement | null = null;
  private pendingAsyncChains = 0;
  private isChaining = false;
  private afterAllClosed: Array<() => void> = [];
  private onPauseChange: (paused: boolean) => void;
  private readonly host: ModalHost;

  constructor(parent: HTMLElement, audio: StudioAudio, onPauseChange: (paused: boolean) => void) {
    this.audio = audio;
    this.onPauseChange = onPauseChange;
    this.overlay = document.createElement("div");
    this.overlay.className = "modal-overlay";
    this.overlay.id = "studio-modal-overlay";
    parent.appendChild(this.overlay);

    this.host = {
      overlay: this.overlay,
      audio: this.audio,
      isOpen: () => this.isOpen(),
      beginOpen: () => {
        const preservedFocus = this.isOpen()
          ? this.lastFocused
          : this.pendingAsyncChains > 0
          ? this.asyncChainFocus
          : null;
        this.isChaining = true;
        this.close();
        this.isChaining = false;
        if (preservedFocus && preservedFocus.isConnected) {
          this.lastFocused = preservedFocus;
        }
        this.asyncChainFocus = null;
        this.onPauseChange(true);
      },
      present: (label) => this.presentModal(label),
      applyDialogAttrs: (label) => this.applyDialogAttrs(label),
      addTimer: (id) => this.timers.push(id),
      setEqRaf: (id) => {
        this.eqRafId = id;
      },
      clearEqRaf: () => {
        if (this.eqRafId !== null) {
          window.cancelAnimationFrame(this.eqRafId);
          this.eqRafId = null;
        }
      },
      registerCleanup: (fn) => this.cleanups.push(fn),
      registerOnDismiss: (fn) => this.onDismissCallbacks.push(fn),
      beginAsyncChain: () => this.beginAsyncChain(),
      close: () => this.close(),
    };
  }

  isOpen(): boolean {
    return this.overlay.classList.contains("open");
  }

  /** True when a modal is currently visible OR an async modal transition (e.g. Gazette -> Shrine) is in flight. */
  isBusy(): boolean {
    return this.isOpen() || this.pendingAsyncChains > 0;
  }

  /**
   * Holds focus restoration and `afterAllClosed` callbacks across an asynchronous
   * modal-to-modal transition (such as Gazette -> travelToScene("shrine") -> Shrine modal).
   * Returns an idempotent release handle to call in `.finally(...)`.
   */
  beginAsyncChain(): () => void {
    const savedFocus = this.lastFocused ?? this.asyncChainFocus;
    if (savedFocus && savedFocus.isConnected) {
      this.asyncChainFocus = savedFocus;
    }
    this.pendingAsyncChains += 1;
    if (this.isOpen()) {
      this.isChaining = true;
      this.close();
      this.isChaining = false;
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.pendingAsyncChains = Math.max(0, this.pendingAsyncChains - 1);
      if (this.pendingAsyncChains === 0 && !this.isOpen()) {
        const restore = this.asyncChainFocus;
        this.asyncChainFocus = null;
        if (restore && restore.isConnected) {
          restore.focus({ preventScroll: true });
        }
        this.onPauseChange(false);
        this.drainAfterAllClosed();
      }
    };
  }

  /** Runs `fn` once the modal overlay (and any async modal chain) truly returns to the closed world state. */
  scheduleAfterAllClosed(fn: () => void): void {
    if (!this.isOpen() && this.pendingAsyncChains === 0) {
      fn();
      return;
    }
    this.afterAllClosed.push(fn);
  }

  private drainAfterAllClosed(): void {
    if (this.isOpen() || this.pendingAsyncChains > 0 || this.afterAllClosed.length === 0) return;
    const callbacks = this.afterAllClosed.splice(0, this.afterAllClosed.length);
    for (const cb of callbacks) {
      try {
        cb();
      } catch {
        /* ignore */
      }
    }
  }

  private applyDialogAttrs(explicitLabel?: string): HTMLElement | null {
    const card = this.overlay.querySelector<HTMLElement>(".modal-card");
    if (card) {
      const heading = card.querySelector("h3")?.textContent?.trim();
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-modal", "true");
      card.setAttribute("aria-label", explicitLabel || heading || "Studio Dialog");
      card.setAttribute("tabindex", "-1");
    }
    return card;
  }

  private presentModal(explicitLabel?: string): void {
    if (!this.lastFocused && document.activeElement instanceof HTMLElement && !this.overlay.contains(document.activeElement)) {
      this.lastFocused = document.activeElement;
    }
    const card = this.applyDialogAttrs(explicitLabel);
    this.overlay.classList.add("open");
    const focusTarget =
      card?.querySelector<HTMLElement>("[data-initial-focus]:not([disabled])") ??
      card?.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled]):not(.drawer-close), select:not([disabled])") ??
      card;
    focusTarget?.focus({ preventScroll: true });
  }

  close(): void {
    for (const fn of this.cleanups) {
      try { fn(); } catch { /* ignore */ }
    }
    this.cleanups = [];
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    if (this.eqRafId !== null) {
      window.cancelAnimationFrame(this.eqRafId);
      this.eqRafId = null;
    }
    const dismissCbs = this.onDismissCallbacks.splice(0, this.onDismissCallbacks.length);
    const wasOpen = this.overlay.classList.contains("open");
    this.overlay.classList.remove("open");
    this.overlay.innerHTML = "";
    const restore = this.lastFocused;
    this.lastFocused = null;
    if (!this.isChaining) {
      if (wasOpen && dismissCbs.length > 0) {
        for (const cb of dismissCbs) {
          try {
            cb();
          } catch {
            /* ignore */
          }
        }
      }
      if (!this.isOpen() && this.pendingAsyncChains === 0) {
        this.asyncChainFocus = null;
        if (wasOpen && restore && restore.isConnected) {
          restore.focus({ preventScroll: true });
        }
        this.onPauseChange(false);
        if (wasOpen) {
          this.drainAfterAllClosed();
        }
      }
    }
  }

  showReviewCeremony(product: any, onDone?: () => void, market?: PostMortemMarketContext): void {
    renderReviewCeremony(this.host, product, onDone, market);
  }

  showDayLedger(data: DayLedgerData, onWakeUp?: () => void, onWakeAndReadGazette?: () => void): void {
    renderDayLedger(this.host, data, onWakeUp, onWakeAndReadGazette);
  }

  showWelcomeCard(initialName: string, onStart: (studioName: string) => void): void {
    renderWelcomeCard(this.host, initialName, onStart);
  }

  showMorningMail(mail: MorningMailItem, onClose?: () => void): void {
    renderMorningMail(this.host, mail, onClose);
  }

  showTrophyHall(
    studioName: string,
    tycoon: any,
    company: any,
    onClose?: () => void,
    onPlayCrt?: (product: any) => void,
    onHostAwards?: (product: any) => void,
  ): void {
    renderTrophyHall(this.host, studioName, tycoon, company, onClose, onPlayCrt, onHostAwards);
  }

  showWorldMap(
    currentScene: SceneId,
    tier: 1 | 2,
    studioName: string,
    npcLocations: Record<SceneId, string[]>,
    onTravel: (scene: SceneId) => void,
    opts?: {
      minuteOfDay?: number;
      isDeveloping?: boolean;
      onGoAndTalk?: (scene: SceneId, charId: string) => void;
      onOpenEnodenShowcase?: () => void;
    },
  ): void {
    renderWorldMap(this.host, currentScene, tier, studioName, npcLocations, onTravel, opts);
  }

  showGameShop(
    studioName: string,
    tycoon: any,
    day: number,
    onOpenResearch: () => void,
    onBuyNiboshi?: () => void,
    onPlayCrt?: (product: any) => void,
    onClaimGift?: (giftName: string) => void,
  ): void {
    renderGameShop(this.host, studioName, tycoon, day, onOpenResearch, onBuyNiboshi, onPlayCrt, onClaimGift);
  }

  showShrineModal(
    day: number,
    favoredTopicNames: string[],
    onRingBell: () => void,
    onSaveWish: (wish: string) => void,
    shrineOpts?: { dayOfSeason?: number | null; allFavoredLocked?: boolean },
  ): void {
    renderShrineModal(this.host, day, favoredTopicNames, onRingBell, onSaveWish, shrineOpts);
  }

  showExpoBooth(
    tycoon: any,
    cashCents: number,
    onBookBooth: () => void,
    onDemoGame: (product: any) => void,
    onLaunchPierJam?: () => void,
  ): void {
    renderExpoBooth(this.host, tycoon, cashCents, onBookBooth, onDemoGame, onLaunchPierJam);
  }

  showStoryJournal(
    ctx: StoryRuntimeContext,
    onReplayChapter: (chapter: ChapterNum) => void,
    onReplayHeart: (charId: string, level: 2 | 4, title: string, beats: CutsceneBeat[]) => void,
    activeSeason?: SeasonId,
    onPreviewSeason?: (season: SeasonId) => void,
    onLaunchPierJam?: () => void,
    activeFestival?: FestivalAtmosphereId,
    onSelectFestival?: (mode: FestivalAtmosphereId) => void,
    onOpenYearAlmanac?: () => void,
    onOpenEnodenShowcase?: () => void,
  ): void {
    renderStoryJournal(this.host, ctx, onReplayChapter, onReplayHeart, activeSeason, onPreviewSeason, onLaunchPierJam, activeFestival, onSelectFestival, onOpenYearAlmanac, onOpenEnodenShowcase);
  }

  showPostcardPreview(
    dataUrl: string,
    meta: { headerLine: string; subLine: string; filename: string },
    onPinToScrapbook?: () => Promise<{ count: number; max: number }>,
  ): void {
    renderPostcardPreview(this.host, dataUrl, meta, onPinToScrapbook);
  }

  showStudioGuide(opts?: { calmMotion?: boolean; onToggleCalmMotion?: () => boolean }): void {
    renderStudioGuide(this.host, opts);
  }

  showAwardsCeremony(
    opts: {
      studioName: string;
      product: any;
      hiredIds: string[];
      year: number;
      day: number;
      markYearSeen?: boolean;
    },
    onComplete?: (record: AwardTrophyRecord) => void,
  ): void {
    renderAwardsCeremony(this.host, opts, onComplete);
  }

  showPierGameJam(
    opts: { studioName: string; day: number },
    onComplete?: (jam: JamCartridgeRecord) => void,
    onPlayJamCrt?: (jam: JamCartridgeRecord) => void,
  ): void {
    renderPierGameJam(this.host, opts, onComplete, onPlayJamCrt);
  }

  showJukebox(onTrackChange?: (label: string) => void): void {
    renderJukebox(this.host, onTrackChange);
  }

  showMatchaRitual(
    opts: { studioName: string; day: number },
    onComplete: (grade: MatchaRitualGrade) => void,
    onDismiss?: () => void,
  ): void {
    renderMatchaRitualModal(this.host, opts, onComplete, onDismiss);
  }

  showYearAlmanac(data: YearAlmanacData): void {
    renderYearAlmanacModal(this.host, data);
  }

  showMorningGazette(
    data: MorningGazetteData,
    onJumpAction: (action: GazetteActionId) => void,
    onOpenEnodenShowcase?: () => void,
  ): void {
    renderMorningGazette(this.host, data, onJumpAction, onOpenEnodenShowcase);
  }

  showEnodenShowcase(
    input: EnodenPosterInput,
    onPinToScrapbook?: (
      posterDataUrl: string,
      caption: string,
      filename: string,
    ) => Promise<{ ok: boolean; count: number; max: number }> | { ok: boolean; count: number; max: number },
  ): void {
    renderEnodenShowcaseModal(this.host, input, onPinToScrapbook);
  }
}
