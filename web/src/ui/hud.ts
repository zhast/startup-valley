/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DayPhase, DioramaApp } from "../engine/dioramaApp";
import { computeWorldNextActionCue } from "../engine/sceneDirector";
import { buildStudioTourStops, type StudioTourStop } from "../engine/sceneDirector";
import type { FestivalAtmosphereId, LightingMood, SceneId, SeasonId, WeatherKind } from "../engine/types";
import { applyStudioBackup, parseAndValidateBackup, serializeStudioBackup } from "./backupCodec";
import { RetroCrtModal } from "./crtDemo";
import { PortraitDialogueBox } from "./dialogueBox";
import { renderKamakuraPostcardDataUrl } from "./postcard";
import { compressPostcardThumbnail, loadScrapbookPhotos, MAX_SCRAPBOOK_PHOTOS, pinScrapbookPhoto } from "./scrapbook";
import {
  formatTeaPicnicToast,
  giveGiftFlow,
  openCharacterDialogueFlow,
  openGiftPickerFlow,
  openMidBuildSparkFlow,
  openVisitorDilemmaFlow,
  playChapterCutsceneFlow,
  replayHeartCutsceneFlow,
  type DialogueFlowHost,
} from "./dialogueFlows";
import { executeEarlyAccess, executeEndDay, executeRelease, isAnnualAwardsDue, type HudLifecycleHost } from "./hudActions";
import {
  bindHudKeyboardShortcuts,
  buildHudDom,
  renderHudActiveBuildPill,
  renderHudAvatarDock,
  renderHudLaunchTicker,
  renderHudTopBar,
  type HudDomRefs,
} from "./hudChrome";
import {
  buildMorningMail,
  clearStudioLocalMeta,
  displayProductName,
  extractFavoredTopicIds,
  extractFavoredTopicNames,
  generateCozyGameTitle,
  getFriendship,
  getLastReadMailDay,
  getNpcSceneLocations,
  getSavedStudioName,
  getUnlockedKeepsakes,
  markMailRead,
  sanitizeText,
  saveStudioName,
  staffName,
  topicName,
  typeName,
  type MorningMailItem,
} from "./japaneseTheme";
import { StudioModals } from "./modals";
import {
  buildActiveBuildDirection,
  buildDevCrtTakeaway,
  buildMorningGazetteData,
  buildYearAlmanacData,
  CAREER_MILESTONES,
  computeStudioMotto,
  computeTeamMemberMood,
  evaluateCareerMilestones,
  evaluatePendingChapter,
  evaluateSeasonalChallenges,
  evaluateStudioDecor,
  formatExpoBoothCopy,
  getActiveLaunchProduct,
  getDiscoveredFieldNotes,
  getFounderOutfit,
  getRumoredCombos,
  getStudioCrest,
  hasMatchaInspiredToday,
  isPierGameJamUnlocked,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
  markSparkCardResolved,
  recordFieldNoteDiscovery,
  resolveAuthoritativeOfficeLevel,
  resolveEscapeDismissTarget,
  resolveLaunchTickerTargetId,
  SEASONAL_SEALS,
  setFounderOutfit,
  setPendingSparkProductId,
  setStudioCrest,
  syncDailyGiftToken,
  type ChapterNum,
  type CutsceneBeat,
  type StoryRuntimeContext,
} from "./storyEngine";
import {
  ensureFounderPortraitUrl,
  FOUNDER_OUTFITS,
  renderStudioCrestDataUrl,
  STUDIO_CRESTS,
  type FounderOutfitId,
  type StudioCrestId,
} from "./studioCrest";
import { renderBoardTab } from "./tabs/boardTab";
import { renderProjectsTab } from "./tabs/projectsTab";
import { renderStudioTab } from "./tabs/studioTab";
import { fmtMoney, SEASON_ICON, type DrawerTabContext, type PitchSelectionState } from "./tabs/tabContext";
import { renderTeamTab } from "./tabs/teamTab";
import type { OfflineWorkerClient } from "./workerClient";

export type DrawerTab = "projects" | "team" | "upgrades" | "story";

const MOOD_ORDER: LightingMood[] = ["morning", "afternoon", "golden", "dusk"];
const MOOD_LABEL: Record<LightingMood, string> = {
  morning: "Morning",
  afternoon: "Sunny",
  golden: "Golden",
  dusk: "Dusk",
};

export function weatherForDay(day: number, season: SeasonId): WeatherKind {
  if (day <= 1) return "breeze";
  const hash = (day * 17 + season.charCodeAt(0) * 7) % 10;
  if (hash === 2 || hash === 7) return "rain";
  if (hash % 2 === 0) return "sunny";
  return "breeze";
}

export class StudioHud {
  private readonly root: HTMLElement;
  private readonly app: DioramaApp;
  private readonly worker: OfflineWorkerClient;
  readonly dialogue: PortraitDialogueBox;
  readonly modals: StudioModals;
  readonly crt: RetroCrtModal;

  private state: any = null;
  private drawerOpen = false;
  private activeTab: DrawerTab = "projects";
  private drawerReturnFocusEl: HTMLElement | null = null;
  private shelfHighlightTimer: number | null = null;
  private toastTimer: number | null = null;
  private lastClockSyncMinute = 480;
  private playtestedIds = new Set<string>();
  private sparkCardShownIds = new Set<string>();
  private pendingSparkProductId: string | null = null;
  private dismissedMatchaBeaconDay = 0;
  private lastNewlyEarnedSeal: SeasonId | null = null;
  private consumeNewlyEarnedSeal(): SeasonId | null {
    const s = this.lastNewlyEarnedSeal;
    this.lastNewlyEarnedSeal = null;
    return s;
  }

  private storyTransitionPending = false;
  private toolsMenuOpen = false;
  private postWakeExecutions: Array<{ day: number; outcome: "awards" | "story" | "spark" | "spark_deferred" | "none" }> = [];
  private tickerState: { posts: string[]; idx: number; timer: number | null } = { posts: [], idx: 0, timer: null };
  private renamingProductId: string | null = null;
  private studioName = getSavedStudioName() || "Kamakura Lantern Works";
  private welcomeShown = false;
  private currentMail: MorningMailItem | null = null;
  private confirmNewStudio = false;
  private confirmCancelBuild = false;
  private pivotOpen = false;
  private pitchAdvancedOpen: boolean | null = null;
  private buildTacticsOpen: boolean | null = null;
  private photoMode = false;
  private prevCashCents: number | null = null;
  private prevFans: number | null = null;

  private readonly pitch: PitchSelectionState = {
    customTitle: "",
    selectedTopic: "gaming",
    selectedType: "course",
    selectedSize: "catalog",
    selectedFocus: "balanced",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedMarketing: "none",
    selectedEngine: "",
    userSelectedEngine: null,
    selectedShellId: "classic",
    selectedStickerId: "none",
  };

  private dom!: HudDomRefs;
  private tourStops: StudioTourStop[] = [];
  private tourIndex = -1;
  private tourTimer: number | null = null;
  private tourPrevZoom = 1.0;

  constructor(root: HTMLElement, app: DioramaApp, worker: OfflineWorkerClient) {
    this.root = root;
    this.app = app;
    this.worker = worker;
    this.dom = buildHudDom(this.root, this.studioName, this.app.audio.isMuted());
    this.hydrateSparkStateFromStory();
    this.wireChromeEvents();
    this.dialogue = new PortraitDialogueBox(this.dom.hudLayerEl, this.app.audio, () => {
      this.dom.hudLayerEl.classList.remove("dialogue-open");
      this.refreshChrome();
    });
    this.modals = new StudioModals(this.dom.hudLayerEl, this.app.audio, (paused) => {
      if (paused) this.toggleToolsPopover(false);
      this.app.setModalPaused(paused);
      if (!paused) this.syncWorldCue();
    });
    this.crt = new RetroCrtModal(this.dom.hudLayerEl, this.app.audio, (paused) => {
      if (paused) this.toggleToolsPopover(false);
      this.app.setModalPaused(paused);
    });
  }

  private hydrateSparkStateFromStory(): void {
    const st = loadStoryState();
    this.sparkCardShownIds.clear();
    for (const id of st.sparkCardShownIds) {
      this.sparkCardShownIds.add(id);
    }
    this.pendingSparkProductId = st.pendingSparkProductId;
  }

  private get hudLayerEl() { return this.dom.hudLayerEl; }
  private get topStatsEl() { return this.dom.topStatsEl; }
  private get deltasEl() { return this.dom.deltasEl; }
  private get goalEl() { return this.dom.goalEl; }
  private get chapterPillBtn() { return this.dom.chapterPillBtn; }
  private get goalActionBtn() { return this.dom.goalActionBtn; }
  private get hudToolsBtn() { return this.dom.hudToolsBtn; }
  private get hudToolsPopoverEl() { return this.dom.hudToolsPopoverEl; }
  private get speedBtn() { return this.dom.speedBtn; }
  private get zoomBtn() { return this.dom.zoomBtn; }
  private get moodBtn() { return this.dom.moodBtn; }
  private get audioBtn() { return this.dom.audioBtn; }
  private get guideBtn() { return this.dom.guideBtn; }
  private get photoModeBtn() { return this.dom.photoModeBtn; }
  private get studioTourBtn() { return this.dom.studioTourBtn; }
  private get mailBtn() { return this.dom.mailBtn; }
  private get mapBtn() { return this.dom.mapBtn; }
  private get studioBtn() { return this.dom.studioBtn; }
  private get endDayBtn() { return this.dom.endDayBtn; }
  private get avatarDockEl() { return this.dom.avatarDockEl; }
  private get tickerEl() { return this.dom.tickerEl; }
  private get drawerEl() { return this.dom.drawerEl; }
  private get drawerTitleEl() { return this.dom.drawerTitleEl; }
  private get drawerBodyEl() { return this.dom.drawerBodyEl; }
  private get toastEl() { return this.dom.toastEl; }
  private get sceneFadeEl() { return this.dom.sceneFadeEl; }

  toggleToolsPopover(open?: boolean, restoreFocus = false): void {
    const next = open ?? !this.toolsMenuOpen;
    this.toolsMenuOpen = next;
    this.hudToolsPopoverEl.hidden = !next;
    this.hudToolsBtn.setAttribute("aria-expanded", String(next));
    this.hudLayerEl.classList.toggle("tools-open", next);
    if (!next && restoreFocus) {
      this.hudToolsBtn.focus();
    }
  }

  private getPendingStoryChapter(): number | null {
    if (!this.state) return null;
    return evaluatePendingChapter(this.getStoryRuntimeContext(), loadStoryState());
  }

  private hasPendingSparkForActiveBuild(): boolean {
    const dev = this.state?.journey?.tycoon?.developing;
    if (!dev || dev.ready) return false;
    const id = String(dev.id || "");
    if (!id || this.sparkCardShownIds.has(id)) return false;
    return this.pendingSparkProductId === id;
  }

  private wireChromeEvents(): void {
    this.hudToolsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.app.audio.playUiClick();
      this.toggleToolsPopover();
    });
    document.addEventListener("pointerdown", (e) => {
      if (!this.toolsMenuOpen) return;
      const target = e.target as Node | null;
      if (target && !this.hudToolsPopoverEl.contains(target) && !this.hudToolsBtn.contains(target)) {
        this.toggleToolsPopover(false);
      }
    });
    this.speedBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const cur = this.app.getClockSpeed();
      const next: 0 | 1 | 2 = cur === 1 ? 2 : cur === 2 ? 0 : 1;
      this.app.setClockSpeed(next);
      this.speedBtn.textContent = next === 0 ? "⏱ Paused" : `⏱ ${next}×`;
    });
    this.zoomBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const z = this.app.toggleZoom();
      this.zoomBtn.textContent = z > 1.05 ? "🔍 1.5× Close" : "🔍 1× View";
    });
    this.moodBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const cur = this.app.getMood();
      const next = MOOD_ORDER[(MOOD_ORDER.indexOf(cur) + 1) % MOOD_ORDER.length];
      this.app.setMood(next, true);
      this.moodBtn.textContent = `☀ ${MOOD_LABEL[next]}`;
    });
    this.audioBtn.addEventListener("click", () => {
      const muted = this.app.audio.toggleMute();
      this.audioBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
      if (!muted) this.app.audio.playUiClick();
    });
    this.dom.jukeboxBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.modals.showJukebox((label) => {
        this.audioBtn.textContent = this.app.audio.isMuted() ? "🔇 Muted" : "🔊 Sound";
        this.toast(`♪ Now playing: ${label}`);
      });
    });
    this.guideBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.openStudioGuide();
    });
    this.photoModeBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.togglePhotoMode(!this.photoMode);
    });
    this.studioTourBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.startStudioTour();
    });
    this.mailBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.openMorningGazette();
    });
    this.mapBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.openWorldMap();
    });
    this.chapterPillBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      const pendingCh = this.getPendingStoryChapter();
      if (pendingCh !== null && !this.modals.isBusy() && !this.dialogue.isOpen() && !this.storyTransitionPending) {
        this.maybeTriggerStoryChapter();
      } else {
        this.openStoryJournal();
      }
    });
    this.goalActionBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      this.toggleToolsPopover(false);
      const act = this.goalActionBtn.dataset.goalAction || "projects";
      if (act === "story_pending") {
        if (!this.maybeTriggerStoryChapter()) this.openStoryJournal();
      } else if (act === "spark") {
        if (!this.openMidBuildSparkCard(false)) this.openDrawer("projects");
      } else if (act === "team" || act === "projects" || act === "upgrades" || act === "story") {
        this.openDrawer(act);
      } else {
        this.openWorldMap();
      }
    });
    this.tickerEl.addEventListener("click", () => {
      this.app.audio.playUiClick();
      this.openActiveLaunchInDrawer(this.tickerEl);
    });
    this.tickerEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.app.audio.playUiClick();
        this.openActiveLaunchInDrawer(this.tickerEl);
      }
    });
    this.root.querySelector("#btn-studio")!.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.toggleDrawer(!this.drawerOpen);
    });
    this.root.querySelector("#btn-drawer-close")!.addEventListener("click", () => this.toggleDrawer(false, true));
    this.endDayBtn.addEventListener("click", () => {
      this.toggleToolsPopover(false);
      this.app.audio.playUiClick();
      void this.handleEndDay();
    });
    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.app.audio.playUiClick();
        this.openDrawer((btn.dataset.tab as DrawerTab) || "projects");
      });
    });
    this.root.querySelector("#btn-exit-photo")!.addEventListener("click", () => this.togglePhotoMode(false));
    this.root.querySelector("#btn-photo-lighting")!.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const idx = (MOOD_ORDER.indexOf(this.app.getMood()) + 1) % MOOD_ORDER.length;
      const nextMood = MOOD_ORDER[idx];
      this.app.setMood(nextMood, true);
      this.moodBtn.textContent = `☀ ${MOOD_LABEL[nextMood]}`;
      this.updatePhotoModeBtns(this.app.getSeason(), this.app.getFestivalAtmosphere());
    });
    this.root.querySelector("#btn-photo-season")!.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const next = this.app.cycleSeasonPreview();
      this.updatePhotoModeBtns(next, this.app.getFestivalAtmosphere());
      this.refreshChrome();
    });
    this.root.querySelector("#btn-photo-festival")!.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const nextFest = this.app.cycleFestivalAtmosphere();
      if (nextFest === "summer_fireworks" || nextFest === "tsukimi_moon" || nextFest === "sakura_night") {
        this.app.setMood("dusk", true);
      }
      this.updatePhotoModeBtns(this.app.getSeason(), nextFest);
    });
    this.root.querySelector("#btn-photo-postcard")!.addEventListener("click", () => {
      void this.captureAndPreviewPostcard();
    });
    this.root.querySelector("#btn-tour-next")!.addEventListener("click", () => this.advanceStudioTour());
    this.root.querySelector("#btn-tour-stop")!.addEventListener("click", () => this.stopStudioTour());

    bindHudKeyboardShortcuts({
      isModalOpen: () => this.modals.isBusy(),
      isDialogueOpen: () => this.dialogue.isOpen() || this.storyTransitionPending,
      isCrtOpen: () => this.crt.isOpen(),
      isPhotoMode: () => this.photoMode,
      isDrawerOpen: () => this.drawerOpen,
      togglePauseClock: () => {
        const next: 0 | 1 | 2 = this.app.getClockSpeed() === 0 ? 1 : 0;
        this.app.setClockSpeed(next);
        this.speedBtn.textContent = next === 0 ? "⏱ Paused" : `⏱ ${next}×`;
      },
      openDrawer: (t) => this.openDrawer(t),
      toggleZoom: () => {
        const z = this.app.toggleZoom();
        this.zoomBtn.textContent = z > 1.05 ? "🔍 1.5× Close" : "🔍 1× View";
      },
      openWorldMap: () => this.openWorldMap(),
      openStoryJournal: () => this.openStoryJournal(),
      openGazette: () => this.openMorningGazette(),
      openGuide: () => this.openStudioGuide(),
      togglePhotoMode: (on) => this.togglePhotoMode(Boolean(on)),
      startStudioTour: () => this.startStudioTour(),
      interactWorld: () => {
        this.app.interactWorldKey();
      },
      closeTopmost: () => {
        const target = resolveEscapeDismissTarget({
          crtOpen: this.crt.isOpen(),
          modalOpen: this.modals.isOpen(),
          dialogueOpen: this.dialogue.isOpen(),
          toolsMenuOpen: this.toolsMenuOpen,
          tourActive: this.tourIndex >= 0,
          photoMode: this.photoMode,
          drawerOpen: this.drawerOpen,
        });
        if (target === "crt") this.crt.close();
        else if (target === "modal") this.modals.close();
        else if (target === "dialogue") this.dialogue.close();
        else if (target === "tools") this.toggleToolsPopover(false, true);
        else if (target === "tour") this.stopStudioTour();
        else if (target === "photo") this.togglePhotoMode(false);
        else if (target === "drawer") this.toggleDrawer(false, true);
      },
    });
  }

  togglePhotoMode(on: boolean): void {
    if (on) this.toggleToolsPopover(false);
    this.photoMode = on;
    this.hudLayerEl.classList.toggle("photo-mode", on);
    if (on) {
      this.updatePhotoModeBtns(this.app.getSeason(), this.app.getFestivalAtmosphere());
      this.app.audio.playShutter();
    } else {
      this.app.audio.playUiClick();
    }
  }

  async captureAndPreviewPostcard(): Promise<{ dataUrl: string; filename: string }> {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const history: any[] = tycoon.history ?? [];
    const top = history.reduce<any | null>((b, p) => (!b || (p.review?.score ?? 0) > (b.review?.score ?? 0) ? p : b), null);
    const canvas = this.app.captureLiveCanvas();
    const storyState = loadStoryState();
    const activeSeason = this.app.getSeason();
    const activeFest = this.app.getFestivalAtmosphere();
    const activeYear = Number(tycoon?.calendar?.year ?? Math.max(1, Math.ceil(Number(clock.day ?? 1) / 28)));
    const activeDay = Number(clock.day ?? 1);
    const activeMotto = computeStudioMotto(storyState.storyFlags);
    const { dataUrl, meta } = await renderKamakuraPostcardDataUrl(canvas, {
      studioName: this.studioName,
      season: activeSeason,
      year: activeYear,
      day: activeDay,
      scene: this.app.getScene(),
      tier: this.app.getTier(),
      motto: activeMotto,
      festivalAtmosphere: activeFest,
      earnedSeasonalSeals: storyState.earnedSeasonalSeals,
      studioCrest: getStudioCrest(),
      topGame: top
        ? {
            id: String(top.id || ""),
            title: displayProductName(top),
            topicId: String(top.topicId || "gaming"),
            typeId: String(top.typeId || "course"),
            score: Number(top.review?.score ?? 0),
          }
        : null,
    });
    this.modals.showPostcardPreview(dataUrl, meta, async () => {
      const thumbDataUrl = await compressPostcardThumbnail(dataUrl);
      const { photos } = pinScrapbookPhoto({
        thumbDataUrl,
        studioName: this.studioName,
        season: activeSeason,
        year: activeYear,
        day: activeDay,
        locationName: meta.locationName,
        festivalAtmosphere: activeFest,
        motto: activeMotto,
        filename: meta.filename,
        earnedSeals: storyState.earnedSeasonalSeals,
      });
      this.toast(`📌 Pinned "${meta.locationName}" to Kamakura Photo Scrapbook (${photos.length}/${MAX_SCRAPBOOK_PHOTOS})!`);
      return { count: photos.length, max: MAX_SCRAPBOOK_PHOTOS };
    });
    return { dataUrl, filename: meta.filename };
  }

  private spawnDeltaPopup(text: string, kind: "cash-pos" | "cash-neg" | "fans-pos"): void {
    if (!this.deltasEl) return;
    const el = document.createElement("div");
    el.className = `hud-delta-float ${kind}`;
    el.textContent = text;
    this.deltasEl.appendChild(el);
    window.setTimeout(() => el.remove(), 1700);
  }

  toast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("visible");
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove("visible"), 3400);
  }

  openDrawer(tab: DrawerTab): void {
    this.drawerReturnFocusEl = null;
    this.toggleToolsPopover(false);
    this.activeTab = tab;
    this.dialogue.close();
    this.toggleDrawer(true);
    this.drawerBodyEl.scrollTop = 0;
  }

  openActiveLaunchInDrawer(restoreFocusEl?: HTMLElement | null): boolean {
    const targetId = resolveLaunchTickerTargetId(
      this.tickerEl.dataset.productId,
      this.state?.journey?.tycoon?.history,
    );
    this.openDrawer("projects");
    this.drawerReturnFocusEl = restoreFocusEl ?? this.tickerEl;
    if (!targetId) return false;
    const cards = Array.from(this.drawerBodyEl.querySelectorAll<HTMLElement>(".card[data-product-id]"));
    const targetCard = cards.find((el) => el.dataset.productId === targetId) ?? null;
    if (!targetCard) return false;

    const bodyRect = this.drawerBodyEl.getBoundingClientRect();
    const cardRect = targetCard.getBoundingClientRect();
    const maxScroll = Math.max(0, this.drawerBodyEl.scrollHeight - this.drawerBodyEl.clientHeight);
    const desiredTop = Math.max(0, Math.min(maxScroll, this.drawerBodyEl.scrollTop + (cardRect.top - bodyRect.top) - 12));
    const reduced = this.app.isCalmMotion() || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    this.drawerBodyEl.scrollTo({ top: desiredTop, behavior: reduced ? "auto" : "smooth" });

    for (const c of cards) c.classList.remove("shelf-card-highlight");
    targetCard.classList.add("shelf-card-highlight");
    if (this.shelfHighlightTimer !== null) window.clearTimeout(this.shelfHighlightTimer);
    this.shelfHighlightTimer = window.setTimeout(() => {
      targetCard.classList.remove("shelf-card-highlight");
      this.shelfHighlightTimer = null;
    }, 2600);

    targetCard.focus({ preventScroll: true });
    return true;
  }

  toggleDrawer(open: boolean, restoreFocus = false): void {
    if (open) this.toggleToolsPopover(false);
    if (this.drawerOpen !== open) this.app.audio.playDrawer(open);
    this.drawerOpen = open;
    this.drawerEl.classList.toggle("open", open);
    this.hudLayerEl.classList.toggle("drawer-open", open);
    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === this.activeTab);
    });
    if (open) {
      this.renderDrawer();
      this.drawerBodyEl.scrollTop = 0;
    } else {
      const returnEl = this.drawerReturnFocusEl;
      this.drawerReturnFocusEl = null;
      if (restoreFocus && returnEl) {
        const usable =
          returnEl.isConnected &&
          returnEl.tabIndex >= 0 &&
          (returnEl !== this.tickerEl || this.tickerEl.classList.contains("visible"));
        if (usable) returnEl.focus({ preventScroll: true });
        else this.root.querySelector<HTMLElement>("#btn-studio")?.focus({ preventScroll: true });
      }
    }
  }

  onClockTick(minuteOfDay: number, mood: LightingMood, phase: DayPhase): void {
    this.moodBtn.textContent = `☀ ${MOOD_LABEL[mood]}`;
    if (!this.state) return;
    const clock = { ...(this.state.clock ?? { day: 1 }), minuteOfDay };
    this.state.clock = clock;
    this.renderTopBarNow(clock);
    if (Math.abs(minuteOfDay - this.lastClockSyncMinute) >= 30) {
      this.lastClockSyncMinute = minuteOfDay;
      void this.worker.setClock(Number(clock.day ?? 1), minuteOfDay, this.app.getClockSpeed()).catch(() => {});
    }
    if (phase === "lunch" && minuteOfDay === 750) {
      this.toast("12:30 — Team stepped out onto the seaside veranda for lunch & matcha!");
    }
  }

  onDayReadyToEnd(): void {
    this.endDayBtn.classList.add("pulse");
    this.toast("Evening lanterns are glowing by the bay — click End Day when ready!");
  }

  refreshChrome(overrideHired?: string[]): void {
    const sp = this.app.getClockSpeed();
    this.speedBtn.textContent = sp === 0 ? "⏱ Paused" : `⏱ ${sp}×`;
    this.zoomBtn.textContent = this.app.getZoom() > 1.05 ? "🔍 1.5× Close" : "🔍 1× View";
    this.moodBtn.textContent = `☀ ${MOOD_LABEL[this.app.getMood()]}`;
    this.audioBtn.textContent = this.app.audio.isMuted() ? "🔇 Muted" : "🔊 Sound";
    if (!this.state) return;
    const clock = { ...(this.state.clock ?? { day: 1 }), minuteOfDay: this.app.getMinuteOfDay() };
    const hiredIds = overrideHired ?? (this.state.employees ?? []).map((e: any) => e.id);
    this.renderTopBarNow(clock, hiredIds);
    renderHudAvatarDock({
      avatarDockEl: this.avatarDockEl,
      zoomBtn: this.zoomBtn,
      app: this.app,
      hiredIds,
      tycoon: this.state?.journey?.tycoon,
      day: Number(this.state?.clock?.day ?? 1),
      minuteOfDay: this.app.getMinuteOfDay(),
      onOpenDialogue: (id) => this.openCharacterDialogue(id),
    });
    renderHudActiveBuildPill(
      this.dom.buildPillEl,
      this.state?.journey?.tycoon,
      this.tickerEl.classList.contains("visible"),
      () => {
        this.app.audio.playUiClick();
        this.openDrawer("projects");
      },
      (pid) => void this.handleRelease(pid),
      this.hasPendingSparkForActiveBuild(),
      () => {
        this.app.audio.playUiClick();
        this.openMidBuildSparkCard(false);
      },
    );
    this.syncWorldCue();
  }

  private syncWorldCue(): void {
    if (!this.state) {
      this.app.setWorldNextActionCue(null);
      return;
    }
    const tycoon = this.state?.journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    const hiredIds: string[] = (this.state?.employees ?? []).map((e: any) => String(e.id));
    const dev = tycoon?.developing ?? null;
    const bugsObj = typeof dev?.bugs === "object" && dev?.bugs ? dev.bugs : null;
    const bugsCount = bugsObj ? Number(bugsObj.count ?? 0) : 0;
    const bugsFixing = Boolean(bugsObj?.fixing);
    const upgrades: any[] = tycoon?.upgrades ?? [];
    const ownedUpgrades = upgrades.filter((u) => u.owned).length;
    const hasAffordableUpgrade = upgrades.some((u) => !u.owned && u.affordable);
    const story = loadStoryState();
    const cue = computeWorldNextActionCue({
      scene: this.app.getScene(),
      tier: this.app.getTier(),
      day,
      hiredCount: hiredIds.length,
      shippedCount: (tycoon?.history ?? []).length,
      isDeveloping: Boolean(dev),
      isReady: Boolean(dev?.ready),
      bugsCount,
      bugsFixing,
      crunchResting: dev?.crunch?.state === "resting",
      hasPendingSpark: this.hasPendingSparkForActiveBuild(),
      hasAcceptedContract: tycoon?.contract?.status === "accepted",
      ownedUpgrades,
      hasAffordableUpgrade,
      matchaDoneToday: hasMatchaInspiredToday(day),
      matchaDismissedToday: this.dismissedMatchaBeaconDay === day,
      giftTokensRemaining: Number(story.giftTokensRemaining ?? 0),
      devCapsulePulledToday: Number(story.lastCapsuleDay ?? 0) === day,
    });
    this.app.setWorldNextActionCue(cue);
  }

  private renderTopBarNow(clock: any, overrideHired?: string[]): void {
    const journey = this.state?.journey ?? {};
    const hiredIds = overrideHired ?? (this.state?.employees ?? []).map((e: any) => e.id);
    renderHudTopBar({
      topStatsEl: this.topStatsEl,
      chapterPillBtn: this.chapterPillBtn,
      studioBtn: this.studioBtn,
      endDayBtn: this.endDayBtn,
      goalEl: this.goalEl,
      goalActionBtn: this.goalActionBtn,
      drawerOpen: this.drawerOpen,
      app: this.app,
      clock,
      company: journey.company ?? {},
      tycoon: journey.tycoon ?? {},
      hiredIds,
      storyCtx: this.getStoryRuntimeContext(),
      pendingStoryChapter: this.getPendingStoryChapter(),
      hasPendingSpark: this.hasPendingSparkForActiveBuild(),
    });
  }

  async syncFromBootstrap(boot: any, resetDayClock = false, skipStoryAutoTrigger = false): Promise<void> {
    this.state = boot;
    const journey = boot?.journey ?? {};
    const tycoon = journey?.tycoon ?? {};
    const company = journey?.company ?? {};
    const clock = boot?.clock ?? { day: 1, minuteOfDay: 480 };

    const officeLevel: 1 | 2 = (tycoon?.office?.level ?? 1) >= 2 ? 2 : 1;
    if (this.app.getTier() !== officeLevel) await this.app.loadTier(officeLevel);

    const season = (tycoon?.calendar?.season ?? "spring") as SeasonId;
    const weather = weatherForDay(Number(clock.day ?? 1), season);
    this.app.setSeasonAndWeather(season, weather);
    if (tycoon?.calendar?.event && this.app.getFestivalAtmosphere() === "none") {
      const bySeason: Record<SeasonId, FestivalAtmosphereId> = {
        spring: "sakura_night",
        summer: "summer_fireworks",
        fall: "tsukimi_moon",
        winter: "winter_lanterns",
      };
      this.app.setFestivalAtmosphere(bySeason[season] ?? "sakura_night");
    }
    this.app.setCurrentDay(Number(clock.day ?? 1));
    this.app.refreshFieldNotes(getDiscoveredFieldNotes());
    this.app.setNiboshiTreatsOwned(loadStoryState().niboshiTreatsOwned);

    if (resetDayClock) {
      this.app.setMinuteOfDay(480, true);
      this.lastClockSyncMinute = 480;
    } else if (typeof clock.minuteOfDay === "number" && clock.minuteOfDay > this.app.getMinuteOfDay()) {
      this.app.setMinuteOfDay(clock.minuteOfDay, false);
      this.lastClockSyncMinute = clock.minuteOfDay;
    }

    const hiredIds: string[] = (boot?.employees ?? []).map((e: any) => e.id);
    await this.app.syncHiredEmployees(hiredIds);
    this.app.setOwnedUpgradeIds((tycoon?.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => u.id));

    const dev = tycoon?.developing ?? null;
    const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    let devLeadStat: "design" | "tech" | "hype" | null = null;
    if (dev) {
      const focusStat = typeof dev.focus === "object" && dev.focus ? String(dev.focus.stat ?? "") : "";
      if (focusStat === "design" || focusStat === "tech" || focusStat === "hype") {
        devLeadStat = focusStat;
      } else {
        const typeObj = (tycoon?.types ?? []).find((t: any) => t.id === dev.typeId) ?? null;
        devLeadStat = buildActiveBuildDirection({ dev, typeWeights: typeObj }).leadStat;
      }
    }
    this.app.setProjectActive(Boolean(dev), bugsRem, dev?.dayPlan?.stat ?? "even", dev?.topicId ?? null, devLeadStat);

    // Reconcile persisted pending Mid-Build Spark against authoritative dev state:
    // clear stale spark & desk 💡 when build becomes ready / ships / cancels, or re-spawn 💡 after page reload!
    const activeDevId = dev && !dev.ready && dev.id ? String(dev.id) : null;
    if (this.pendingSparkProductId) {
      if (!activeDevId || activeDevId !== this.pendingSparkProductId || this.sparkCardShownIds.has(this.pendingSparkProductId)) {
        this.pendingSparkProductId = null;
        setPendingSparkProductId(null);
        this.app.clearInteractiveSpark();
      } else {
        this.app.spawnInteractiveMoment("spark");
      }
    }

    const curCash = Number(company.cashCents ?? 0);
    const curFans = Number(company.reputation ?? 0);
    if (this.prevCashCents !== null && curCash !== this.prevCashCents) {
      const diff = curCash - this.prevCashCents;
      this.spawnDeltaPopup(`${diff > 0 ? "+" : ""}${fmtMoney(diff)}`, diff > 0 ? "cash-pos" : "cash-neg");
    }
    if (this.prevFans !== null && curFans > this.prevFans) {
      this.spawnDeltaPopup(`+${curFans - this.prevFans} ★ Fans`, "fans-pos");
    }
    this.prevCashCents = curCash;
    this.prevFans = curFans;

    this.endDayBtn.classList.remove("pulse");
    await ensureFounderPortraitUrl(getFounderOutfit());
    await this.app.setFounderOutfit(getFounderOutfit());
    const crestImg = this.root.querySelector<HTMLImageElement>("#drawer-crest-img");
    if (crestImg) crestImg.src = renderStudioCrestDataUrl(getStudioCrest());
    this.drawerTitleEl.textContent = this.studioName;
    this.renderTopBarNow({ ...clock, minuteOfDay: this.app.getMinuteOfDay() }, hiredIds);
    renderHudAvatarDock({
      avatarDockEl: this.avatarDockEl,
      zoomBtn: this.zoomBtn,
      app: this.app,
      hiredIds,
      tycoon,
      day: Number(clock.day ?? 1),
      minuteOfDay: this.app.getMinuteOfDay(),
      onOpenDialogue: (id) => this.openCharacterDialogue(id),
    });
    renderHudLaunchTicker(this.tickerEl, tycoon, this.tickerState);
    renderHudActiveBuildPill(
      this.dom.buildPillEl,
      tycoon,
      this.tickerEl.classList.contains("visible"),
      () => {
        this.app.audio.playUiClick();
        this.openDrawer("projects");
      },
      (pid) => void this.handleRelease(pid),
      this.hasPendingSparkForActiveBuild(),
      () => {
        this.app.audio.playUiClick();
        this.openMidBuildSparkCard(false);
      },
    );
    this.refreshMorningMail(Number(clock.day ?? 1), tycoon, weather);
    syncDailyGiftToken(Number(clock.day ?? 1));
    this.checkCareerMilestones(false);
    this.syncStudioDecor();
    this.syncWorldCue();
    if (this.drawerOpen) this.renderDrawer();

    const isFreshStudio =
      Number(clock.day ?? 1) === 1 &&
      hiredIds.length === 0 &&
      (tycoon?.history ?? []).length === 0 &&
      !tycoon?.developing &&
      !getSavedStudioName();
    if (isFreshStudio && !this.welcomeShown) {
      this.welcomeShown = true;
      this.modals.showWelcomeCard(this.studioName, (chosen) => {
        this.studioName = saveStudioName(chosen);
        void this.syncIdentityVisuals();
        this.drawerTitleEl.textContent = this.studioName;
        this.toast(`Welcome to ${this.studioName}! Opening the shoji doors…`);
        window.setTimeout(() => this.maybeTriggerStoryChapter(), 180);
      });
    } else if (!skipStoryAutoTrigger && !this.modals.isBusy() && !this.dialogue.isOpen() && !this.storyTransitionPending) {
      const bootDay = Number(clock.day ?? 1);
      if (isAnnualAwardsDue(bootDay, tycoon, loadStoryState().annualAwardYearsSeen)) {
        this.openAwardsCeremony(undefined, true);
      } else {
        this.maybeTriggerStoryChapter();
      }
    }
  }

  private getAuthoritativeOfficeLevel(): 1 | 2 {
    return resolveAuthoritativeOfficeLevel(this.state?.journey?.tycoon);
  }

  getStoryRuntimeContext(): StoryRuntimeContext {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    return {
      studioName: this.studioName,
      day: Number(clock.day ?? 1),
      hiredIds: (this.state?.employees ?? []).map((e: any) => e.id),
      history: tycoon?.history ?? [],
      officeLevel: this.getAuthoritativeOfficeLevel(),
      weather: this.app.getWeather(),
      mood: this.app.getMood(),
      season: tycoon?.calendar?.season ?? "spring",
    };
  }

  maybeTriggerStoryChapter(): boolean {
    if (!this.state || this.modals.isBusy() || this.dialogue.isOpen() || this.storyTransitionPending) return false;
    const nextCh = evaluatePendingChapter(this.getStoryRuntimeContext(), loadStoryState());
    if (nextCh === null) return false;
    this.storyTransitionPending = true;
    void this.playChapterCutscene(nextCh, false).finally(() => {
      this.storyTransitionPending = false;
      this.refreshChrome();
    });
    return true;
  }

  private refreshMorningMail(day: number, tycoon: any, weather: WeatherKind): void {
    this.currentMail = buildMorningMail(day, this.studioName, tycoon, weather);
    this.mailBtn.style.display = "inline-flex";
    const unread = day >= 2 && Boolean(this.currentMail) && getLastReadMailDay() < day;
    this.mailBtn.classList.toggle("mail-unread", unread);
    this.mailBtn.textContent = unread ? "📰 Gazette •" : "📰 Gazette";
  }

  openMorningGazette(): void {
    if (!this.state) return;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const day = Number(clock.day ?? 1);
    const season = (tycoon?.calendar?.season as SeasonId) || this.app.getSeason() || "spring";
    const weather = this.app.getWeather();
    if (!this.currentMail) this.currentMail = buildMorningMail(day, this.studioName, tycoon, weather);
    if (this.currentMail) {
      markMailRead(this.currentMail.day);
      this.mailBtn.classList.remove("mail-unread");
      this.mailBtn.textContent = "📰 Gazette";
    }

    const historyList: any[] = tycoon.history ?? [];
    const ownedIds = (tycoon.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
    const keepsakeCount = getUnlockedKeepsakes().length;
    const decorEval = evaluateStudioDecor({
      shippedCount: historyList.length,
      keepsakeCount,
      ownedUpgradeIds: ownedIds,
    });
    const bestScore = historyList.reduce((m, g) => Math.max(m, Number(g.review?.score ?? 0)), 0);
    const hasZeroBugShip = historyList.some((g) => Number(g.bugs ?? g.bugsLeft ?? 0) === 0);
    const seasonal = evaluateSeasonalChallenges({
      season,
      shippedCount: historyList.length,
      hasZeroBugShip,
      discoveredCombos: (tycoon.fits ?? []).filter((f: any) => f.discovered).length,
      bestScore,
      townDayTaken: Boolean(tycoon.townDay?.taken),
      expoBooked: Boolean(tycoon.expo?.booked),
      officeLevel: this.getAuthoritativeOfficeLevel(),
      engineOwned: Boolean(tycoon.engine?.owned),
      heartKeepsakes: keepsakeCount,
      placedDecorCount: decorEval.placed.length,
    });

    const latest = historyList[historyList.length - 1];
    const lockedTopicIds = new Set(
      (tycoon?.topics ?? []).filter((t: any) => t.unlocked === false).map((t: any) => String(t.id)),
    );
    const favIds = extractFavoredTopicIds(tycoon?.calendar);
    const gazetteTopics =
      favIds.length > 0
        ? favIds.map((id) => `${topicName(id)}${lockedTopicIds.has(id) ? " (🔒 R&D)" : ""}`)
        : extractFavoredTopicNames(tycoon?.calendar);
    const dayOfSeason = Math.floor(Number(tycoon?.calendar?.dayOfSeason ?? 0) || 0);
    if (gazetteTopics.length > 0 && dayOfSeason >= 26 && dayOfSeason <= 28) {
      gazetteTopics.push(dayOfSeason === 28 ? "⏳ Last day!" : `⏳ Flips in ${29 - dayOfSeason}d`);
    }
    const data = buildMorningGazetteData({
      studioName: this.studioName,
      day,
      season,
      seasonLabel: tycoon?.calendar?.label ?? `Spring ${day} · Year 1`,
      weather,
      trendingTopics: gazetteTopics,
      rivalTopicName: tycoon?.rival?.topicId ? topicName(tycoon.rival.topicId) : null,
      nextEvent: tycoon?.calendar?.nextEvent
        ? { name: String(tycoon.calendar.nextEvent.name || "Kamakura Festival"), daysUntil: Number(tycoon.calendar.nextEvent.daysUntil ?? 9) }
        : null,
      latestLaunch: latest ? { title: displayProductName(latest), score: Number(latest.review?.score ?? 0) } : null,
      seasonalDone: seasonal.completedCount,
      seasonalTotal: seasonal.totalCount,
      seasonalSealEarned: seasonal.sealEarned,
      mail: this.currentMail
        ? { from: this.currentMail.from, subject: this.currentMail.subject, body: this.currentMail.body, day: this.currentMail.day }
        : null,
    });

    this.toggleDrawer(false);
    this.modals.showMorningGazette(
      data,
      (action) => {
        if (action === "matcha") this.openMatchaRitual();
        else if (action === "gift") this.openGameShop();
        else if (action === "shrine") {
          const releaseChain = this.modals.beginAsyncChain();
          void this.travelToScene("shrine")
            .then(() => {
              this.openShrineModal();
            })
            .finally(() => releaseChain());
        } else if (action === "field_notes") this.openWorldMap();
        else if (action === "seasonal") this.openDrawer("story");
      },
      () => this.openEnodenShowcase(),
    );
  }

  openEnodenShowcase(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const day = Number(clock.day ?? 1);
    const year = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(day / 28)));
    const season = (tycoon?.calendar?.season as SeasonId) || this.app.getSeason() || "spring";
    const storyState = loadStoryState();
    const motto = computeStudioMotto(storyState.storyFlags);
    const history: any[] = tycoon.history ?? [];
    const top = history.reduce<any | null>((b, p) => (!b || (p.review?.score ?? 0) > (b.review?.score ?? 0) ? p : b), null);
    this.toggleDrawer(false);
    this.modals.showEnodenShowcase(
      {
        studioName: this.studioName,
        year,
        day,
        season,
        motto,
        studioCrest: getStudioCrest(),
        earnedSeasonalSeals: storyState.earnedSeasonalSeals,
        topGame: top
          ? {
              id: String(top.id || ""),
              title: displayProductName(top),
              topicId: String(top.topicId || "gaming"),
              typeId: String(top.typeId || "course"),
              score: Number(top.review?.score ?? 0),
            }
          : null,
      },
      async (posterDataUrl, caption, filename) => {
        const thumbDataUrl = await compressPostcardThumbnail(posterDataUrl);
        const { photos } = pinScrapbookPhoto({
          thumbDataUrl,
          caption,
          studioName: this.studioName,
          season,
          year,
          day,
          locationName: "Enoden Coastal Line",
          festivalAtmosphere: "none",
          motto,
          filename,
          earnedSeals: storyState.earnedSeasonalSeals,
        });
        this.toast(`📌 Pinned Enoden Commemorative Poster to Scrapbook (${photos.length}/${MAX_SCRAPBOOK_PHOTOS})!`);
        return { ok: true, count: photos.length, max: MAX_SCRAPBOOK_PHOTOS };
      },
    );
  }

  getStudioName(): string {
    return this.studioName;
  }

  getPostWakeExecutions(): Array<{ day: number; outcome: "awards" | "story" | "spark" | "spark_deferred" | "none" }> {
    return [...this.postWakeExecutions];
  }

  hasShownMidBuildSpark(productId: string): boolean {
    return this.sparkCardShownIds.has(productId);
  }

  getSparkCardShownCount(): number {
    return this.sparkCardShownIds.size;
  }

  isStoryTransitionPending(): boolean {
    return this.storyTransitionPending;
  }

  private getDialogueFlowHost(): DialogueFlowHost {
    return {
      state: this.state,
      studioName: this.studioName,
      app: this.app,
      worker: this.worker,
      dialogue: this.dialogue,
      hudLayerEl: this.hudLayerEl,
      toastEl: this.toastEl,
      sceneFadeEl: this.sceneFadeEl,
      sparkCardShownIds: this.sparkCardShownIds,
      onSparkResolved: (productId) => this.resolveMidBuildSpark(productId),
      isAnyModalOpen: () => this.modals.isBusy() || this.crt.isOpen(),
      isStoryTransitionPending: () => this.storyTransitionPending,
      onStoryTransitionState: (pending) => {
        this.storyTransitionPending = pending;
      },
      toggleDrawer: (open) => this.toggleDrawer(open),
      openDrawer: (tab) => this.openDrawer(tab),
      openGameShop: () => this.openGameShop(),
      openMatchaRitual: () => this.openMatchaRitual(),
      openCrtPlaytest: (p) => this.openCrtPlaytest(p),
      travelToScene: (scene) => this.travelToScene(scene),
      refreshChrome: () => this.refreshChrome(),
      refreshMorningMail: () => {
        const day = Number(this.state?.clock?.day ?? 1);
        this.refreshMorningMail(day, this.state?.journey?.tycoon ?? {}, this.app.getWeather());
      },
      getStoryRuntimeContext: () => this.getStoryRuntimeContext(),
      handleTownDay: () => this.handleTownDay(),
      syncFromBootstrap: (boot, reset) => this.syncFromBootstrap(boot, reset),
      checkCareerMilestones: (show) => this.checkCareerMilestones(show),
      replayHeartCutscene: (c, l, t, b) => this.replayHeartCutscene(c, l, t, b),
      toast: (msg) => this.toast(msg),
    };
  }

  async playChapterCutscene(chapter: ChapterNum, isReplay = false): Promise<void> {
    this.toggleToolsPopover(false);
    await playChapterCutsceneFlow(this.getDialogueFlowHost(), chapter, isReplay);
  }
  replayHeartCutscene(charId: string, level: 2 | 4, title: string, richBeats: CutsceneBeat[]): void {
    this.toggleToolsPopover(false);
    replayHeartCutsceneFlow(this.getDialogueFlowHost(), charId, level, title, richBeats);
  }
  openCharacterDialogue(charId: string): void {
    this.toggleToolsPopover(false);
    openCharacterDialogueFlow(this.getDialogueFlowHost(), charId);
  }
  openGiftPickerForCharacter(charId: string): void {
    this.toggleToolsPopover(false);
    openGiftPickerFlow(this.getDialogueFlowHost(), charId);
  }
  giveGiftToCharacter(charId: string, giftId: string): { ok: boolean; loved: boolean; hearts: number } {
    return giveGiftFlow(this.getDialogueFlowHost(), charId, giftId);
  }
  openVisitorDilemma(visitorId: "aoi" | "kenji" | "mei"): void {
    this.toggleToolsPopover(false);
    openVisitorDilemmaFlow(this.getDialogueFlowHost(), visitorId);
  }
  handleSparkClick(): void {
    this.openMidBuildSparkCard(true);
  }
  offerDeferredMidBuildSpark(productId: string): boolean {
    const pid = String(productId || "").trim();
    if (!pid || this.sparkCardShownIds.has(pid)) return false;
    this.pendingSparkProductId = pid;
    setPendingSparkProductId(pid);
    this.app.spawnInteractiveMoment("spark");
    const dev = this.state?.journey?.tycoon?.developing;
    const title = dev ? displayProductName(dev) : "your game";
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
    this.toast(`💡 Your team has a creative idea for "${title}" — click 💡 on their desk or Projects anytime!`);
    return true;
  }
  private resolveMidBuildSpark(productId: string): void {
    const pid = String(productId || "").trim();
    if (pid) {
      this.sparkCardShownIds.add(pid);
      markSparkCardResolved(pid);
    }
    this.pendingSparkProductId = null;
    this.app.clearInteractiveSpark();
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
  }
  announcePendingStoryChapter(): number | null {
    const pending = this.getPendingStoryChapter();
    this.refreshChrome();
    return pending;
  }
  openMidBuildSparkCard(force = false): boolean {
    this.toggleToolsPopover(false);
    const dev = this.state?.journey?.tycoon?.developing;
    const opened = openMidBuildSparkFlow(this.getDialogueFlowHost(), force);
    if (opened && dev && !dev.ready && dev.id && !this.sparkCardShownIds.has(String(dev.id))) {
      // Keep spark pending until the player chooses Choice A or B so Escape / × never loses it
      const pid = String(dev.id);
      if (this.pendingSparkProductId !== pid) {
        this.pendingSparkProductId = pid;
        setPendingSparkProductId(pid);
        this.app.spawnInteractiveMoment("spark");
        this.refreshChrome();
        if (this.drawerOpen) this.renderDrawer();
      }
    }
    return opened;
  }

  async travelToScene(scene: SceneId): Promise<void> {
    if (scene === this.app.getScene()) return;
    this.toggleToolsPopover(false);
    this.stopStudioTour();
    this.dialogue.close();
    this.toggleDrawer(false);
    this.sceneFadeEl.classList.add("active");
    await new Promise((r) => window.setTimeout(r, 210));
    await this.app.loadScene(scene);
    if (scene === "studio" && this.hasPendingSparkForActiveBuild()) {
      this.app.spawnInteractiveMoment("spark");
    }
    this.refreshChrome();
    this.sceneFadeEl.classList.remove("active");
    const names: Record<SceneId, string> = {
      studio: this.app.getTier() === 2 ? `${this.studioName} (Ocean Loft)` : `${this.studioName} (Seaside Studio)`,
      town: "Kamakura Coastal Lane",
      shrine: "Bamboo Hill Shrine & Koi Garden",
      expo: "Enoshima Lantern Pier Expo",
    };
    this.toast(`Arrived at ${names[scene]}.`);
  }

  private updatePhotoModeBtns(season: SeasonId, fest: FestivalAtmosphereId): void {
    const lBtn = this.root.querySelector<HTMLButtonElement>("#btn-photo-lighting");
    if (lBtn) lBtn.textContent = MOOD_LABEL[this.app.getMood()] ?? "☀ Sunny";
    const sBtn = this.root.querySelector<HTMLButtonElement>("#btn-photo-season");
    const names: Record<SeasonId, string> = { spring: "🌸 Spring", summer: "☀ Summer", fall: "🍁 Fall", winter: "❄ Winter" };
    if (sBtn) sBtn.textContent = `${names[season]} · Season`;
    const fBtn = this.root.querySelector<HTMLButtonElement>("#btn-photo-festival");
    const fNames: Record<FestivalAtmosphereId, string> = {
      none: "🌤 Sky: Clear",
      sakura_night: "🌸 Sakura Night",
      summer_fireworks: "🎆 Hanabi Sky",
      tsukimi_moon: "🌕 Tsukimi Moon",
      winter_lanterns: "❄ Snow Lanterns",
    };
    if (fBtn) fBtn.textContent = fNames[fest];
  }

  openStoryJournal(): void {
    if (!this.state) return;
    this.toggleDrawer(false);
    this.modals.showStoryJournal(
      this.getStoryRuntimeContext(),
      (ch) => void this.playChapterCutscene(ch, true),
      (charId, level, title, beats) => this.replayHeartCutscene(charId, level, title, beats),
      this.app.getSeason(),
      (season) => {
        this.app.setSeasonPreview(season);
        this.updatePhotoModeBtns(season, this.app.getFestivalAtmosphere());
        this.refreshChrome();
        this.toast(`Previewing Kamakura in ${SEASON_ICON[season]} ${season.charAt(0).toUpperCase() + season.slice(1)}!`);
      },
      isPierGameJamUnlocked() ? () => this.openPierGameJam() : undefined,
      this.app.getFestivalAtmosphere(),
      (fest) => {
        this.app.setFestivalAtmosphere(fest);
        if (fest === "summer_fireworks" || fest === "tsukimi_moon" || fest === "sakura_night") this.app.setMood("dusk", true);
        this.updatePhotoModeBtns(this.app.getSeason(), fest);
      },
      () => this.openYearAlmanac(),
      () => this.openEnodenShowcase(),
    );
  }

  openYearAlmanac(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const company = this.state?.journey?.company ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const day = Number(clock.day ?? 1);
    const year = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(day / 28)));
    const friendIds = ["mira", "theo", "creative", "haru", "ren", "kaito", "aoi", "kenji", "mei"];
    const friends = friendIds.map((id) => ({ id, name: staffName(id), hearts: getFriendship(id).hearts }));
    const pinned = loadScrapbookPhotos()[0] ?? null;
    const data = buildYearAlmanacData({
      studioName: this.studioName,
      year,
      day,
      fans: Number(company.reputation ?? 0),
      history: tycoon.history ?? [],
      friends,
      featuredPhoto: pinned
        ? {
            thumbDataUrl: pinned.thumbDataUrl,
            caption: pinned.caption,
            locationName: pinned.locationName,
            year: pinned.year,
            day: pinned.day,
          }
        : null,
    });
    this.toggleDrawer(false);
    this.modals.showYearAlmanac(data);
  }

  openPierGameJam(): void {
    const day = Number(this.state?.clock?.day ?? 1);
    this.toggleDrawer(false);
    this.modals.showPierGameJam(
      { studioName: this.studioName, day },
      (jam) => {
        const prevMs = new Set(loadStoryState().unlockedMilestones);
        this.lastNewlyEarnedSeal = null;
        this.checkCareerMilestones(false);
        const newlyEarnedSeal = this.consumeNewlyEarnedSeal();
        const afterMs = loadStoryState().unlockedMilestones;
        const unlockedPierMs = !prevMs.has("pier_game_jam") && afterMs.includes("pier_game_jam");
        this.syncStudioDecor();
        this.refreshChrome();
        const extras: string[] = [];
        if (unlockedPierMs) extras.push("🏅 Milestone: 48-Hour Pier Jammer");
        if (newlyEarnedSeal) {
          const def = SEASONAL_SEALS[newlyEarnedSeal];
          extras.push(`📮 ${def.icon} ${def.name} (${def.postmarkWord}) earned`);
        }
        const suffix = extras.length > 0 ? ` · ${extras.join(" · ")}!` : " Mounted in Hall of Fame!";
        this.toast(`⚡ Shipped Pier Jam Cartridge "${jam.title}" (★ ${jam.score}/10)!${suffix}`);
      },
      (jam) => {
        this.openCrtPlaytest({
          id: jam.id,
          name: jam.title,
          topicId: jam.topicId,
          typeId: jam.typeId,
          review: { score: jam.score },
          shellId: jam.shellId,
          stickerId: jam.stickerId,
        });
      },
    );
  }

  openWorldMap(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const hiredIds = (this.state?.employees ?? []).map((e: any) => e.id);
    const minuteOfDay = this.app.getMinuteOfDay();
    const currentScene = this.app.getScene();
    const locations = getNpcSceneLocations(minuteOfDay, hiredIds, Boolean(tycoon?.expo?.booked), currentScene);
    this.modals.showWorldMap(
      currentScene,
      this.app.getTier(),
      this.studioName,
      locations,
      (scene) => void this.travelToScene(scene),
      {
        minuteOfDay,
        isDeveloping: Boolean(tycoon?.developing),
        onGoAndTalk: (scene, charId) => void this.goAndTalkToNpc(scene, charId),
        onOpenEnodenShowcase: () => this.openEnodenShowcase(),
      },
    );
  }

  async goAndTalkToNpc(scene: SceneId, charId: string): Promise<void> {
    if (scene !== this.app.getScene()) {
      await this.travelToScene(scene);
    }
    this.app.focusActor(charId);
    this.openCharacterDialogue(charId);
  }

  openActiveLaunchCrt(): boolean {
    const active = getActiveLaunchProduct(this.state?.journey?.tycoon?.history);
    if (!active) return false;
    this.openCrtPlaytest(active);
    return true;
  }

  openCrtPlaytest(product?: any): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const target = product ?? getActiveLaunchProduct(tycoon.history) ?? tycoon.history?.[0] ?? tycoon.developing ?? null;
    this.toggleDrawer(false);
    if (target) {
      const isDevBuild = Boolean(target.isDevBuild || target === tycoon.developing);
      const isPrototype = isDevBuild;
      const crtTitle =
        target.name && (String(target.id || "").startsWith("jam_") || String(target.id || "").startsWith("crt_"))
          ? target.name
          : displayProductName(target);
      const hiredIds: string[] = (this.state?.employees ?? []).map((e: any) => String(e.id));
      const reactor = hiredIds.includes("mira")
        ? { id: "mira", name: "Mina" }
        : hiredIds.includes("theo")
        ? { id: "theo", name: "Theo" }
        : { id: "haru", name: "Haru" };
      let devBuildNote: string | null = null;
      let devTakeawayBase: {
        reactorName: string;
        title: string;
        playtestBand: "low" | "mid" | "high" | null;
        bugsCount: number;
        leadStatLabel: string | null;
        ready: boolean;
        devDays: number;
        devDaysRequired: number;
      } | null = null;
      if (isDevBuild) {
        const bugsObj = typeof target.bugs === "object" && target.bugs ? target.bugs : null;
        const bugsCount = bugsObj ? Number(bugsObj.count ?? 0) : Number(target.bugs ?? 0);
        const typeObj = (tycoon.types ?? []).find((t: any) => t.id === target.typeId) ?? null;
        const dir = buildActiveBuildDirection({ dev: target, typeWeights: typeObj });
        const rawBand = target.playtest?.enabled ? target.playtest.band : null;
        const playtestBand = rawBand === "high" || rawBand === "mid" || rawBand === "low" ? rawBand : null;
        devTakeawayBase = {
          reactorName: reactor.name,
          title: crtTitle,
          playtestBand,
          bugsCount,
          leadStatLabel: dir.leadStat === "tech" ? "Code" : dir.leadStat === "design" ? "Design" : dir.leadStat === "hype" ? "Hype" : null,
          ready: Boolean(target.ready),
          devDays: Number(target.devDays ?? 0),
          devDaysRequired: Number(target.devDaysRequired ?? 3),
        };
        devBuildNote = buildDevCrtTakeaway({ ...devTakeawayBase, crtScore: 0 }).inModalNote;
      }
      this.crt.open({
        id: String(target.id || `${target.topicId}:${target.typeId}`),
        title: crtTitle,
        topicId: String(target.topicId || this.pitch.selectedTopic),
        typeId: String(target.typeId || this.pitch.selectedType),
        score: isPrototype ? null : target.review?.score ?? null,
        isSequel: Boolean(target.sequel?.isSequel),
        isPrototype,
        isDevBuild,
        buildNote: devBuildNote,
        shellId: target.shellId ?? null,
        stickerId: target.stickerId ?? null,
        onClose:
          isDevBuild && devTakeawayBase
            ? (finalScore) => {
                const takeaway = buildDevCrtTakeaway({ ...devTakeawayBase!, crtScore: finalScore });
                this.app.spawnEmoteAt(reactor.id, takeaway.emote);
                this.toast(takeaway.closeToast);
              }
            : undefined,
      });
    } else {
      const title = this.pitch.customTitle || generateCozyGameTitle(this.pitch.selectedTopic, this.pitch.selectedType);
      this.crt.open({
        id: `proto:${this.pitch.selectedTopic}:${this.pitch.selectedType}`,
        title,
        topicId: this.pitch.selectedTopic,
        typeId: this.pitch.selectedType,
        score: null,
        isPrototype: true,
      });
    }
  }

  openGameShop(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    this.modals.showGameShop(
      this.studioName,
      tycoon,
      day,
      () => this.openDrawer("story"),
      () => {
        this.app.setNiboshiTreatsOwned(true);
        this.syncStudioDecor();
        this.toast("🐟 Picked up Dried Niboshi Treats for Mikan! She'll greet you with extra hearts at the studio!");
      },
      (prod) => this.openCrtPlaytest(prod),
      (giftName) => this.toast(`🎁 Added ${giftName} to your Kamakura Gift Pouch! Talk to a neighbor to gift it!`),
    );
  }

  discoverFieldNote(noteId: string): { noteTitle: string; comboKey: string | null; count: number } | null {
    const spec = KAMAKURA_FIELD_NOTES.find((n) => n.id === noteId);
    if (!spec) return null;
    if (getDiscoveredFieldNotes().has(spec.id)) return null;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const shippedKeys = new Set((tycoon.history ?? []).map((p: any) => `${p.topicId}:${p.typeId}`));
    const alreadyRumored = getRumoredCombos();
    const greatFits: any[] = (tycoon.fits ?? []).filter((f: any) => f.fit === "great");
    const candidate =
      greatFits.find((f) => {
        const k = `${f.topicId}:${f.typeId}`;
        return !shippedKeys.has(k) && !alreadyRumored.has(k);
      }) ?? greatFits[0] ?? null;
    const comboKey = candidate ? `${candidate.topicId}:${candidate.typeId}` : null;

    const { state, isNew } = recordFieldNoteDiscovery(spec.id, comboKey);
    if (!isNew) return null;
    this.app.audio.playBubble("art");
    this.app.refreshFieldNotes(getDiscoveredFieldNotes());
    if (this.drawerOpen) this.renderDrawer();
    this.lastNewlyEarnedSeal = null;
    this.checkCareerMilestones(false);
    const newlyEarnedSeal = this.consumeNewlyEarnedSeal();
    this.syncStudioDecor();

    const hintMsg = candidate ? ` — 💡 Combo Rumor: ${topicName(candidate.topicId)} × ${typeName(candidate.typeId)}!` : "";
    let sealSuffix = "";
    if (newlyEarnedSeal) {
      const def = SEASONAL_SEALS[newlyEarnedSeal];
      this.app.audio.playMilestoneFanfare();
      sealSuffix = ` · 📮 ${def.icon} ${def.name} (${def.postmarkWord}) earned!`;
    }
    this.toast(`✦ ${spec.title} (${state.discoveredFieldNotes.length}/12): "${spec.caption}"${hintMsg}${sealSuffix}`);
    return { noteTitle: spec.title, comboKey, count: state.discoveredFieldNotes.length };
  }

  checkCareerMilestones(showToast = true): number {
    if (!this.state) return 0;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const { state, newlyUnlocked } = evaluateCareerMilestones({
      history: tycoon.history ?? [],
      hiredIds: (this.state?.employees ?? []).map((e: any) => String(e.id)),
      officeLevel: this.getAuthoritativeOfficeLevel(),
      keepsakesCount: getUnlockedKeepsakes().length,
    });
    if (newlyUnlocked.length > 0 && showToast) {
      this.app.audio.playMilestoneFanfare();
      const first = newlyUnlocked[0];
      this.toast(`🏅 Milestone Unlocked (${state.unlockedMilestones.length}/${CAREER_MILESTONES.length}): ${first.icon} ${first.title}!`);
    }

    // Evaluate Seasonal Kamakura Challenges & Postmark Seals alongside milestones
    const historyList: any[] = tycoon.history ?? [];
    const ownedIds = (tycoon.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
    const keepsakeCount = getUnlockedKeepsakes().length;
    const decorEval = evaluateStudioDecor({
      shippedCount: historyList.length,
      keepsakeCount,
      ownedUpgradeIds: ownedIds,
    });
    const bestScore = historyList.reduce((m, g) => Math.max(m, Number(g.review?.score ?? 0)), 0);
    const hasZeroBugShip = historyList.some((g) => Number(g.bugs ?? g.bugsLeft ?? 0) === 0);
    const seasonal = evaluateSeasonalChallenges({
      season: (tycoon.calendar?.season as SeasonId) || this.app.getSeason() || "spring",
      shippedCount: historyList.length,
      hasZeroBugShip,
      discoveredCombos: (tycoon.fits ?? []).filter((f: any) => f.discovered).length,
      bestScore,
      townDayTaken: Boolean(tycoon.townDay?.taken),
      expoBooked: Boolean(tycoon.expo?.booked),
      officeLevel: this.getAuthoritativeOfficeLevel(),
      engineOwned: Boolean(tycoon.engine?.owned),
      heartKeepsakes: keepsakeCount,
      placedDecorCount: decorEval.placed.length,
    });
    if (seasonal.newlyEarnedSeal) {
      this.lastNewlyEarnedSeal = seasonal.newlyEarnedSeal;
      if (showToast) {
        const def = SEASONAL_SEALS[seasonal.newlyEarnedSeal];
        this.app.audio.playMilestoneFanfare();
        this.toast(`📮 ${def.icon} ${def.name} Unlocked! Stamped in your Chronicle & Kamakura Postcards!`);
      }
    }
    return state.unlockedMilestones.length;
  }

  syncStudioDecor(): void {
    if (!this.state) return;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const history: any[] = tycoon.history ?? [];
    const ownedIds = (tycoon.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
    const { placed } = evaluateStudioDecor({
      shippedCount: history.length,
      keepsakeCount: getUnlockedKeepsakes().length,
      ownedUpgradeIds: ownedIds,
    });
    const jamCarts = loadStoryState().jamCartridges ?? [];
    const posters = [
      ...[...history]
        .sort((a, b) => Number(b.review?.score ?? 0) - Number(a.review?.score ?? 0))
        .map((p) => ({
          productId: String(p.id || ""),
          topicId: String(p.topicId || "gaming"),
          title: displayProductName(p),
          score: Number(p.review?.score ?? 0),
        })),
      ...jamCarts.map((j) => ({
        productId: j.id,
        topicId: j.topicId,
        title: j.title,
        shellId: j.shellId,
        score: j.score,
      })),
    ].slice(0, 3);
    const activeLaunch = getActiveLaunchProduct(history);
    const launchDayActive = Boolean(activeLaunch);
    const activeLaunchPoster = activeLaunch
      ? {
          productId: String(activeLaunch.id || ""),
          topicId: String(activeLaunch.topicId || "gaming"),
          title: displayProductName(activeLaunch),
          score: Number(activeLaunch.review?.score ?? 0),
        }
      : null;
    this.app.syncStudioDecor(placed, posters, launchDayActive, activeLaunchPoster);
  }

  openAwardsCeremony(product?: any, markYearSeen = false): boolean {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const history: any[] = tycoon.history ?? [];
    const best = product ?? history.reduce<any | null>((b, p) => (!b || (p.review?.score ?? 0) > (b.review?.score ?? 0) ? p : b), null);
    if (!best) {
      this.toast("Ship your first indie game to be nominated for the Kamakura Golden Cartridge Awards!");
      return false;
    }
    const day = Number(this.state?.clock?.day ?? 1);
    const year = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(day / 28)));
    this.toggleDrawer(false);
    this.modals.showAwardsCeremony(
      { studioName: this.studioName, product: best, hiredIds: (this.state?.employees ?? []).map((e: any) => String(e.id)), year, day, markYearSeen },
      (rec) => {
        const prevMs = new Set(loadStoryState().unlockedMilestones);
        this.lastNewlyEarnedSeal = null;
        this.checkCareerMilestones(false);
        const newlyEarnedSeal = this.consumeNewlyEarnedSeal();
        const afterMs = loadStoryState().unlockedMilestones;
        const unlockedAwardMs = !prevMs.has("golden_cartridge") && afterMs.includes("golden_cartridge");
        this.syncStudioDecor();
        this.refreshChrome();
        const extras: string[] = [];
        if (unlockedAwardMs) extras.push("🏅 Milestone: Golden Cartridge Winner");
        if (newlyEarnedSeal) {
          const def = SEASONAL_SEALS[newlyEarnedSeal];
          extras.push(`📮 ${def.icon} ${def.name} (${def.postmarkWord}) earned`);
        }
        const extraSuffix = extras.length > 0 ? ` · ${extras.join(" · ")}!` : "";
        if (rec.won) {
          this.toast(`🏆 "${rec.gameTitle}" trophy mounted in ${this.studioName}'s Hall of Fame!${extraSuffix}`);
        } else {
          this.toast(`🎖 "${rec.gameTitle}" Finalist honorable mention recorded in ${this.studioName}'s Chronicle & Hall of Fame!${extraSuffix}`);
        }
      },
    );
    return true;
  }

  openShrineModal(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    const favoredNames = extractFavoredTopicNames(tycoon?.calendar);
    const favIds = extractFavoredTopicIds(tycoon?.calendar);
    const lockedTopicIds = new Set(
      (tycoon?.topics ?? []).filter((t: any) => t.unlocked === false).map((t: any) => String(t.id)),
    );
    const allFavoredLocked = favIds.length > 0 && favIds.every((id) => lockedTopicIds.has(id));
    this.modals.showShrineModal(
      day,
      favoredNames,
      () => {
        this.app.burstShrineBell();
        this.toast("🔔 The cedar shrine bell resonates softly over Kamakura Bay!");
      },
      (wish) => this.toast(`🪵 Hung your ema launch wish: "${wish}"`),
      {
        dayOfSeason: Number(tycoon?.calendar?.dayOfSeason ?? 0) || null,
        allFavoredLocked,
      },
    );
  }

  openExpoBooth(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    const expoCopy = formatExpoBoothCopy(tycoon?.expo, cashCents);
    this.modals.showExpoBooth(
      tycoon,
      cashCents,
      () => void this.runAction(() => this.worker.bookBooth(), expoCopy.bookedToast),
      (prod) => {
        const title = displayProductName(prod);
        this.app.burstExpoDemo(title);
        this.toast(`🎪 Demoing "${title}" on the Enoshima Pier CRT! Visitors are gathering!`);
        this.openCrtPlaytest(prod);
      },
      isPierGameJamUnlocked() ? () => this.openPierGameJam() : undefined,
    );
  }

  handleBugSwat(): void {
    const dev = this.state?.journey?.tycoon?.developing;
    const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    if (dev && bugsRem > 0 && !dev.bugs?.fixing) {
      if (dev.crunch?.state === "resting") {
        this.toast("☕ Team is resting from Focus Sprint today (0 personal craft) — end this rest day before squashing bugs.");
        this.openDrawer("projects");
        return;
      }
      void this.runAction(() => this.worker.fixBugs(), "🐞 Swatted! Team armed Squash Bugs for today's sprint!");
    } else {
      this.toast("🐞 Bug spotted! Open Projects to check build polish before shipping.");
      this.openDrawer("projects");
    }
  }

  private getTabContext(): DrawerTabContext {
    return {
      state: this.state,
      studioName: this.studioName,
      app: this.app,
      worker: this.worker,
      modals: this.modals,
      pitch: this.pitch,
      playtestedIds: this.playtestedIds,
      getRenamingProductId: () => this.renamingProductId,
      setRenamingProductId: (id) => { this.renamingProductId = id; },
      getPivotOpen: () => this.pivotOpen,
      setPivotOpen: (open) => { this.pivotOpen = open; },
      getPitchAdvancedOpen: () => this.pitchAdvancedOpen,
      setPitchAdvancedOpen: (open) => { this.pitchAdvancedOpen = open; },
      getBuildTacticsOpen: () => this.buildTacticsOpen,
      setBuildTacticsOpen: (open) => { this.buildTacticsOpen = open; },
      hasPendingSparkForActiveBuild: () => this.hasPendingSparkForActiveBuild(),
      openMidBuildSparkCard: (force) => this.openMidBuildSparkCard(force),
      getConfirmCancelBuild: () => this.confirmCancelBuild,
      setConfirmCancelBuild: (c) => { this.confirmCancelBuild = c; },
      getConfirmNewStudio: () => this.confirmNewStudio,
      setConfirmNewStudio: (c) => { this.confirmNewStudio = c; },
      getStoryRuntimeContext: () => this.getStoryRuntimeContext(),
      runAction: (fn, msg, after) => this.runAction(fn, msg, after),
      syncFromBootstrap: (boot, reset) => this.syncFromBootstrap(boot, reset),
      renderDrawer: () => this.renderDrawer(),
      refreshChrome: (h) => this.refreshChrome(h),
      toggleDrawer: (open) => this.toggleDrawer(open),
      toast: (msg) => this.toast(msg),
      openCharacterDialogue: (id) => this.openCharacterDialogue(id),
      openCrtPlaytest: (p) => this.openCrtPlaytest(p),
      openAwardsCeremony: (p, m) => this.openAwardsCeremony(p, m),
      openStoryJournal: () => this.openStoryJournal(),
      handleRelease: (id) => this.handleRelease(id),
      handleEarlyAccess: (id) => this.handleEarlyAccess(id),
      handleEndDay: () => this.handleEndDay(),
      handleTownDay: () => this.handleTownDay(),
      syncStudioDecor: () => this.syncStudioDecor(),
      startStudioTour: () => this.startStudioTour(),
      applyFounderOutfit: (id) => this.applyFounderOutfit(id),
      applyStudioCrest: (id) => this.applyStudioCrest(id),
      exportStudioBackupJson: () => this.exportStudioBackupJson(),
      importStudioBackupJson: (raw) => this.importStudioBackupJson(raw),
      resetStudio: () => this.resetStudio(),
    };
  }

  private renderDrawer(): void {
    if (!this.state) return;
    const journey = this.state.journey ?? {};
    const tycoon = journey.tycoon ?? {};
    const body = this.drawerBodyEl;
    body.innerHTML = "";
    const ctx = this.getTabContext();
    if (this.activeTab === "projects") renderProjectsTab(body, tycoon, ctx);
    else if (this.activeTab === "team") renderTeamTab(body, journey, tycoon, ctx);
    else if (this.activeTab === "upgrades") renderStudioTab(body, tycoon, ctx);
    else renderBoardTab(body, tycoon, ctx);
  }

  async applyFounderOutfit(outfitId: FounderOutfitId): Promise<void> {
    setFounderOutfit(outfitId);
    this.app.audio.playUiClick();
    await ensureFounderPortraitUrl(outfitId);
    await this.app.setFounderOutfit(outfitId);
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
    const def = FOUNDER_OUTFITS.find((o) => o.id === outfitId);
    this.toast(`🧥 Changed Founder outfit to ${def?.name ?? outfitId}!`);
  }

  applyStudioCrest(crestId: StudioCrestId): void {
    setStudioCrest(crestId);
    this.app.audio.playUiClick();
    const crestImg = this.root.querySelector<HTMLImageElement>("#drawer-crest-img");
    if (crestImg) crestImg.src = renderStudioCrestDataUrl(crestId);
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
    const def = STUDIO_CRESTS.find((c) => c.id === crestId);
    this.toast(`${def?.icon ?? "🏮"} Set Studio Crest to ${def?.name ?? crestId}!`);
  }

  exportStudioBackupJson(): string {
    return serializeStudioBackup({ studioName: this.studioName, state: this.state, officeLevel: this.getAuthoritativeOfficeLevel() });
  }

  private async syncIdentityVisuals(): Promise<void> {
    await ensureFounderPortraitUrl(getFounderOutfit());
    await this.app.setFounderOutfit(getFounderOutfit());
    const crestImg = this.root.querySelector<HTMLImageElement>("#drawer-crest-img");
    if (crestImg) crestImg.src = renderStudioCrestDataUrl(getStudioCrest());
    this.refreshChrome();
  }

  importStudioBackupJson(rawJson: string): void {
    const payload = parseAndValidateBackup(rawJson);
    // Clear studio-scoped keys before restoring so older v1-v4 backups never bleed stale Studio B metadata (global audio/motion prefs untouched)
    clearStudioLocalMeta();
    const { studioName } = applyStudioBackup(payload);
    this.studioName = saveStudioName(studioName);
    this.hydrateSparkStateFromStory();
    void this.syncIdentityVisuals();
    this.drawerTitleEl.textContent = this.studioName;
    this.app.refreshFieldNotes(getDiscoveredFieldNotes());
    this.app.setNiboshiTreatsOwned(loadStoryState().niboshiTreatsOwned);
    this.syncStudioDecor();
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
    this.app.audio.playCoin();
    this.toast(`📂 Restored Chronicle & Studio backup for "${this.studioName}"!`);
  }

  /** Full multi-run lifecycle reset: clears all in-memory & studio localStorage state while preserving global user prefs. */
  async resetStudio(): Promise<void> {
    this.app.audio.playUiClick();
    try {
      // Tear down any active overlays, tours, photo mode, and timers before resetting state
      this.stopStudioTour();
      if (this.photoMode) this.togglePhotoMode(false);
      this.crt.close();
      this.dialogue.close();
      this.modals.close();
      this.drawerReturnFocusEl = null;
      if (this.shelfHighlightTimer !== null) {
        window.clearTimeout(this.shelfHighlightTimer);
        this.shelfHighlightTimer = null;
      }
      this.toggleDrawer(false);
      if (this.tickerState.timer !== null) {
        window.clearInterval(this.tickerState.timer);
        this.tickerState.timer = null;
      }
      this.tickerState.posts = [];
      this.tickerState.idx = 0;
      if (this.deltasEl) this.deltasEl.innerHTML = "";
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      this.toastEl.classList.remove("visible");
      this.toastEl.textContent = "";

      // Wipe all studio-scoped localStorage keys (preserving calmMotion & audio prefs)
      clearStudioLocalMeta();

      // Reset all in-memory studio lifecycle & UI state
      this.playtestedIds.clear();
      this.sparkCardShownIds.clear();
      this.pendingSparkProductId = null;
      this.dismissedMatchaBeaconDay = 0;
      this.toggleToolsPopover(false);
      this.postWakeExecutions.length = 0;
      this.storyTransitionPending = false;
      this.prevCashCents = null;
      this.prevFans = null;
      this.lastClockSyncMinute = 480;
      this.currentMail = null;
      this.renamingProductId = null;
      this.pivotOpen = false;
      this.pitchAdvancedOpen = null;
      this.buildTacticsOpen = null;
      this.confirmCancelBuild = false;
      this.confirmNewStudio = false;
      this.activeTab = "projects";
      this.welcomeShown = false;
      this.studioName = "Kamakura Lantern Works";
      Object.assign(this.pitch, {
        customTitle: "",
        selectedTopic: "gaming",
        selectedType: "course",
        selectedSize: "catalog",
        selectedFocus: "balanced",
        selectedAudience: "everyone",
        selectedPrice: 100,
        selectedMarketing: "none",
        selectedEngine: "",
        userSelectedEngine: null,
        selectedShellId: "classic",
        selectedStickerId: "none",
      });

      await this.app.resetRunVisualState();
      await this.syncIdentityVisuals();
      const boot = await this.worker.newCompany();
      await this.syncFromBootstrap(boot, true);
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Could not start new studio"));
    }
  }

  private async runAction(fn: () => Promise<any>, successMsg: string, after?: () => void): Promise<void> {
    this.app.audio.playUiClick();
    try {
      this.lastNewlyEarnedSeal = null;
      await fn();
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      const earnedSeal = this.consumeNewlyEarnedSeal();
      after?.();
      if (earnedSeal) {
        const def = SEASONAL_SEALS[earnedSeal];
        this.app.audio.playMilestoneFanfare();
        this.toast(`${successMsg} · 📮 ${def.icon} ${def.name} (${def.postmarkWord}) earned!`);
      } else {
        this.toast(successMsg);
      }
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Action unavailable"));
    }
  }

  private async handleTownDay(): Promise<void> {
    const toastMsg = formatTeaPicnicToast(this.state?.journey?.tycoon?.townDay, this.app.getScene());
    await this.runAction(
      () => this.worker.takeTownDay(),
      toastMsg,
      () => this.app.hostTeaBreakVisual(),
    );
  }

  private getLifecycleHost(): HudLifecycleHost {
    const self = this;
    return {
      get state() { return self.state; },
      get studioName() { return self.studioName; },
      app: this.app,
      worker: this.worker,
      modals: this.modals,
      weatherForDay,
      isAnyModalOpen: () => this.modals.isBusy() || this.crt.isOpen(),
      isDialogueOpen: () => this.dialogue.isOpen() || this.storyTransitionPending,
      toggleDrawer: (open) => this.toggleDrawer(open),
      returnToStudioForNewDay: async () => {
        if (this.app.getScene() === "studio") return;
        this.toggleToolsPopover(false);
        this.stopStudioTour();
        this.dialogue.close();
        await this.app.loadScene("studio");
        if (this.hasPendingSparkForActiveBuild()) {
          this.app.spawnInteractiveMoment("spark");
        }
        this.refreshChrome();
      },
      syncFromBootstrap: (boot, reset, skipStory) => this.syncFromBootstrap(boot, reset, skipStory),
      maybeTriggerStoryChapter: () => this.maybeTriggerStoryChapter(),
      announcePendingStoryChapter: () => this.announcePendingStoryChapter(),
      checkCareerMilestones: (show) => this.checkCareerMilestones(show),
      openAwardsCeremony: (p, m) => this.openAwardsCeremony(p, m),
      openMidBuildSparkCard: (force) => this.openMidBuildSparkCard(force),
      offerDeferredMidBuildSpark: (pid) => this.offerDeferredMidBuildSpark(pid),
      openMorningGazette: () => this.openMorningGazette(),
      onPostWakeExecuted: (info) => {
        this.postWakeExecutions.push(info);
      },
      toast: (msg) => this.toast(msg),
    };
  }

  private openStudioGuide(): void {
    this.modals.showStudioGuide({
      calmMotion: this.app.isCalmMotion(),
      onToggleCalmMotion: () => {
        const next = !this.app.isCalmMotion();
        this.app.setCalmMotion(next);
        this.toast(next ? "🌿 Calm Motion enabled (reduced shader sway & particles)" : "🌊 Living Motion restored");
        return next;
      },
    });
  }

  private async handleEarlyAccess(productId: string): Promise<void> {
    await executeEarlyAccess(this.getLifecycleHost(), productId);
  }

  private async handleRelease(productId: string): Promise<void> {
    await executeRelease(this.getLifecycleHost(), productId);
  }

  private async handleEndDay(): Promise<void> {
    await executeEndDay(this.getLifecycleHost());
    this.emitTeamMoodEmotes();
  }

  openMatchaRitual(): void {
    const day = Number(this.state?.clock?.day ?? 1);
    this.toggleDrawer(false);
    this.modals.showMatchaRitual(
      { studioName: this.studioName, day },
      (grade) => {
        this.app.hostTeaBreakVisual();
        this.emitTeamMoodEmotes();
        this.refreshChrome();
        if (this.drawerOpen) this.renderDrawer();
        this.toast(`🍵 ${grade.gradeTitle} Studio team is ✨ Inspired today!`);
      },
      () => {
        this.dismissedMatchaBeaconDay = day;
        this.syncWorldCue();
        this.toast("Haru: No rush — the veranda kettle stays warm whenever you want tea!");
      },
    );
  }

  emitTeamMoodEmotes(): void {
    if (!this.state || this.app.getScene() !== "studio") return;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    const matchaInspiredToday = hasMatchaInspiredToday(day);
    const dev = tycoon.developing;
    const bugsCount = Number(dev?.bugs?.count ?? 0);
    const townDayTaken = Boolean(tycoon.townDay?.taken);
    const recentHitScore = (tycoon.history ?? []).reduce((m: number, g: any) => Math.max(m, Number(g.review?.score ?? 0)), 0);
    const storyState = loadStoryState();
    for (const emp of this.state?.employees ?? []) {
      const id = String(emp.id);
      const mood = computeTeamMemberMood({
        charId: id,
        isDeveloping: Boolean(dev && !dev.ready),
        bugsCount,
        crunchActive: dev?.crunch?.state === "armed" || dev?.crunch?.state === "resting",
        townDayTaken,
        recentHitScore,
        lovedGiftReceived: storyState.lovedGiftChars.includes(id),
        hearts: getFriendship(id).hearts,
        matchaInspiredToday,
      });
      this.app.spawnEmoteAt(id, mood.emote);
    }
  }

  startStudioTour(startStopIndex = 0): boolean {
    this.toggleToolsPopover(false);
    if (this.app.getScene() !== "studio") {
      this.toast("Return to Kamakura Seaside Studio to launch the 🎬 Studio Showcase Tour!");
      return false;
    }
    const tycoon = this.state?.journey?.tycoon ?? {};
    const history: any[] = tycoon.history ?? [];
    const st = loadStoryState();
    const bestHist = history.reduce<any | null>((b, p) => (!b || (p.review?.score ?? 0) > (b.review?.score ?? 0) ? p : b), null);
    const bestJam = (st.jamCartridges ?? []).reduce<any | null>((b, j) => (!b || (j.score ?? 0) > (b.score ?? 0) ? j : b), null);
    const topTitle =
      bestJam && (!bestHist || Number(bestJam.score ?? 0) > Number(bestHist.review?.score ?? 0))
        ? bestJam.title
        : bestHist
        ? displayProductName(bestHist)
        : null;
    const topScore = Math.max(Number(bestHist?.review?.score ?? 0), Number(bestJam?.score ?? 0));

    this.toggleDrawer(false);
    this.hudLayerEl.classList.add("tour-active");
    this.tourPrevZoom = this.app.getZoom();
    this.tourStops = buildStudioTourStops(this.app.getTier(), {
      studioName: this.studioName,
      topGameTitle: topTitle,
      topGameScore: topScore,
      placedDecorIds: this.app.getPlacedStudioDecorIds(),
      niboshiOwned: st.niboshiTreatsOwned,
    });
    this.tourIndex = Math.max(0, Math.min(this.tourStops.length - 1, startStopIndex));
    this.showCurrentTourStop();
    return true;
  }

  private showCurrentTourStop(): void {
    const stop = this.tourStops[this.tourIndex];
    if (!stop) {
      this.stopStudioTour();
      return;
    }
    if (this.tourTimer !== null) {
      window.clearTimeout(this.tourTimer);
      this.tourTimer = null;
    }
    this.app.setCameraTourTarget(stop.x, stop.y, stop.zoom);
    this.app.audio.playUiClick();
    const bar = this.root.querySelector<HTMLElement>("#studio-tour-bar");
    const titleEl = this.root.querySelector<HTMLElement>("#studio-tour-title");
    const capEl = this.root.querySelector<HTMLElement>("#studio-tour-caption");
    const nextBtn = this.root.querySelector<HTMLButtonElement>("#btn-tour-next");
    if (titleEl) titleEl.textContent = `🎬 ${stop.title}`;
    if (capEl) capEl.textContent = stop.caption;
    if (nextBtn) nextBtn.textContent = this.tourIndex >= this.tourStops.length - 1 ? "Finish Tour ✓" : "Next Stop →";
    bar?.classList.add("visible");
    this.tourTimer = window.setTimeout(() => this.advanceStudioTour(), 5200);
  }

  advanceStudioTour(): void {
    if (this.tourIndex < 0) return;
    if (this.tourIndex + 1 >= this.tourStops.length) {
      this.stopStudioTour();
      return;
    }
    this.tourIndex += 1;
    this.showCurrentTourStop();
  }

  stopStudioTour(): void {
    if (this.tourTimer !== null) {
      window.clearTimeout(this.tourTimer);
      this.tourTimer = null;
    }
    if (this.tourIndex < 0 && !this.app.isCameraTourActive()) return;
    this.tourIndex = -1;
    this.tourStops = [];
    this.app.clearCameraTourTarget(this.tourPrevZoom || 1.0);
    this.hudLayerEl.classList.remove("tour-active");
    this.root.querySelector<HTMLElement>("#studio-tour-bar")?.classList.remove("visible");
  }
}
