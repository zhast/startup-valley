/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DayPhase, DioramaApp } from "../engine/dioramaApp";
import type { LightingMood, SceneId, SeasonId, WeatherKind } from "../engine/types";
import { isGoldBoxArt, renderBoxArtDataUrl } from "./boxArt";
import { RetroCrtModal } from "./crtDemo";
import { PortraitDialogueBox } from "./dialogueBox";
import {
  buildCharacterDialogue,
  buildKamakuraFanPosts,
  buildMorningMail,
  buildVisitorDilemma,
  clearStudioLocalMeta,
  consumeHeartMilestone,
  contractClientName,
  displayProductName,
  eventDisplay,
  generateCozyGameTitle,
  getFriendship,
  getLastReadMailDay,
  getNpcSceneLocations,
  getSavedStudioName,
  getUnlockedKeepsakes,
  markMailRead,
  officeBlurb,
  officeName,
  recordFriendlyChat,
  rivalName,
  sanitizeText,
  saveCustomGameTitle,
  saveStudioName,
  staffName,
  staffPortrait,
  staffRole,
  topicIcon,
  topicName,
  typeIcon,
  typeName,
  upgradeView,
  type MorningMailItem,
} from "./japaneseTheme";
import { StudioModals } from "./modals";
import {
  buildChapterScene,
  CAREER_MILESTONES,
  claimRegionalGift,
  computeStudioMotto,
  evaluateCareerMilestones,
  evaluatePendingChapter,
  getActiveChapterProgress,
  getDiscoveredFieldNotes,
  getRumoredCombos,
  getTotalGiftsInPouch,
  giveRegionalGift,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
  markChapterSeen,
  recordFieldNoteDiscovery,
  recordStoryFlag,
  REGIONAL_GIFTS,
  syncDailyGiftToken,
  type ChapterNum,
  type CutsceneBeat,
  type StoryRuntimeContext,
} from "./storyEngine";
import type { OfflineWorkerClient } from "./workerClient";

export type DrawerTab = "projects" | "team" | "upgrades" | "story";

const MOOD_ORDER: LightingMood[] = ["morning", "afternoon", "golden", "dusk"];
const MOOD_LABEL: Record<LightingMood, string> = {
  morning: "Morning",
  afternoon: "Sunny",
  golden: "Golden",
  dusk: "Dusk",
};

const SEASON_ICON: Record<SeasonId, string> = {
  spring: "🌸",
  summer: "☀",
  fall: "🍁",
  winter: "❄",
};

function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `${dollars < 0 ? "-" : ""}$${Math.abs(dollars).toLocaleString()}`;
}

export function weatherForDay(day: number, season: SeasonId): WeatherKind {
  // Cozy Kamakura coastal weather cadence (~25% soft coastal rain, never on Day 1)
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
  private toastTimer: number | null = null;
  private lastClockSyncMinute = 480;
  private playtestedIds = new Set<string>();
  private sparkCardShownIds = new Set<string>();
  private tickerPosts: string[] = [];
  private tickerPostIdx = 0;
  private tickerRotateTimer: number | null = null;
  private renamingProductId: string | null = null;
  private studioName = getSavedStudioName() || "Kamakura Lantern Works";
  private welcomeShown = false;
  private currentMail: MorningMailItem | null = null;
  private confirmNewStudio = false;
  private confirmCancelBuild = false;
  private pivotOpen = false;
  private photoMode = false;
  private prevCashCents: number | null = null;
  private prevFans: number | null = null;

  // Pre-production selections
  private customTitle = "";
  private selectedTopic = "gaming";
  private selectedType = "course";
  private selectedSize = "catalog";
  private selectedFocus = "balanced";
  private selectedAudience = "everyone";
  private selectedPrice = 100;
  private selectedMarketing = "none";
  private selectedEngine = "";

  private hudLayerEl!: HTMLElement;
  private topStatsEl!: HTMLElement;
  private deltasEl!: HTMLElement;
  private goalEl!: HTMLElement;
  private chapterPillBtn!: HTMLButtonElement;
  private speedBtn!: HTMLButtonElement;
  private zoomBtn!: HTMLButtonElement;
  private moodBtn!: HTMLButtonElement;
  private audioBtn!: HTMLButtonElement;
  private guideBtn!: HTMLButtonElement;
  private mailBtn!: HTMLButtonElement;
  private mapBtn!: HTMLButtonElement;
  private studioBtn!: HTMLButtonElement;
  private endDayBtn!: HTMLButtonElement;
  private avatarDockEl!: HTMLElement;
  private tickerEl!: HTMLElement;
  private drawerEl!: HTMLElement;
  private drawerTitleEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private sceneFadeEl!: HTMLElement;

  constructor(root: HTMLElement, app: DioramaApp, worker: OfflineWorkerClient) {
    this.root = root;
    this.app = app;
    this.worker = worker;
    this.buildDom();
    this.dialogue = new PortraitDialogueBox(this.hudLayerEl, this.app.audio, () => {
      this.hudLayerEl.classList.remove("dialogue-open");
    });
    this.modals = new StudioModals(this.hudLayerEl, this.app.audio, (paused) => {
      this.app.setModalPaused(paused);
    });
    this.crt = new RetroCrtModal(this.hudLayerEl, this.app.audio, (paused) => {
      this.app.setModalPaused(paused);
    });
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="hud-layer" id="hud-layer">
        <div class="hud-top-bar">
          <div class="hud-top-left">
            <div class="hud-pill" id="hud-stats">Loading Kamakura Studio…</div>
            <div class="hud-deltas" id="hud-deltas"></div>
            <div class="hud-goal">
              <button class="hud-chapter-pill" id="btn-story-journal" title="Open Kamakura Studio Chronicle (J)">📖 Ch. 1</button>
              <span class="hud-goal-dot"></span>
              <span id="hud-goal-text">Opening seaside studio…</span>
            </div>
          </div>
          <div class="hud-top-right">
            <button class="hud-btn" id="btn-speed" title="Clock speed (Pause / 1× / 2×)">1×</button>
            <button class="hud-btn" id="btn-zoom" title="Toggle camera zoom (Z)">1× View</button>
            <button class="hud-btn" id="btn-mood" title="Cycle seaside lighting">Morning</button>
            <button class="hud-btn" id="btn-audio" title="Toggle studio soundscape">${this.app.audio.isMuted() ? "🔇" : "🔊"}</button>
            <button class="hud-btn" id="btn-guide" title="Studio Guide & Controls (?)">?</button>
            <button class="hud-btn" id="btn-mail" title="Read Morning Studio Mail" style="display:none">✉ Mail</button>
            <button class="hud-btn" id="btn-map" title="Kamakura World Map (M)">🗺 Map</button>
            <button class="hud-btn primary" id="btn-end-day">End Day</button>
            <button class="hud-btn teal" id="btn-studio">Studio</button>
          </div>
        </div>
        <div class="scene-fade" id="scene-fade"></div>
        <div class="hud-bottom-left" id="avatar-dock"></div>
        <div class="launch-ticker" id="launch-ticker" title="Click to inspect active launch sales"></div>
        <div class="photo-mode-bar" id="photo-mode-bar">
          <button class="photo-mode-pill" id="btn-photo-season">🌸 Spring · Cycle Season</button>
          <button class="photo-mode-pill" id="btn-exit-photo">📷 Photo Mode — Press P or click to show HUD</button>
        </div>
        <div class="hud-toast" id="hud-toast"></div>
        <aside class="studio-drawer" id="studio-drawer">
          <div class="drawer-header">
            <h2 id="drawer-title">${this.studioName}</h2>
            <button class="drawer-close" id="btn-drawer-close" aria-label="Close">×</button>
          </div>
          <div class="drawer-tabs">
            <button class="drawer-tab active" data-tab="projects">Projects</button>
            <button class="drawer-tab" data-tab="team">Team</button>
            <button class="drawer-tab" data-tab="upgrades">Studio</button>
            <button class="drawer-tab" data-tab="story">Board</button>
          </div>
          <div class="drawer-body" id="drawer-body"></div>
        </aside>
      </div>
    `;

    this.hudLayerEl = this.root.querySelector("#hud-layer")!;
    this.topStatsEl = this.root.querySelector("#hud-stats")!;
    this.deltasEl = this.root.querySelector("#hud-deltas")!;
    this.goalEl = this.root.querySelector("#hud-goal-text")!;
    this.chapterPillBtn = this.root.querySelector("#btn-story-journal")!;
    this.speedBtn = this.root.querySelector("#btn-speed")!;
    this.zoomBtn = this.root.querySelector("#btn-zoom")!;
    this.moodBtn = this.root.querySelector("#btn-mood")!;
    this.audioBtn = this.root.querySelector("#btn-audio")!;
    this.guideBtn = this.root.querySelector("#btn-guide")!;
    this.mailBtn = this.root.querySelector("#btn-mail")!;
    this.mapBtn = this.root.querySelector("#btn-map")!;
    this.studioBtn = this.root.querySelector("#btn-studio")!;
    this.endDayBtn = this.root.querySelector("#btn-end-day")!;
    this.avatarDockEl = this.root.querySelector("#avatar-dock")!;
    this.tickerEl = this.root.querySelector("#launch-ticker")!;
    this.drawerEl = this.root.querySelector("#studio-drawer")!;
    this.drawerTitleEl = this.root.querySelector("#drawer-title")!;
    this.drawerBodyEl = this.root.querySelector("#drawer-body")!;
    this.toastEl = this.root.querySelector("#hud-toast")!;
    this.sceneFadeEl = this.root.querySelector("#scene-fade")!;

    this.speedBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const cur = this.app.getClockSpeed();
      const next: 0 | 1 | 2 = cur === 1 ? 2 : cur === 2 ? 0 : 1;
      this.app.setClockSpeed(next);
      this.speedBtn.textContent = next === 0 ? "⏸" : `${next}×`;
    });

    this.zoomBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const z = this.app.toggleZoom();
      this.zoomBtn.textContent = z > 1.05 ? "1.5× Close" : "1× View";
    });

    this.moodBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const cur = this.app.getMood();
      const next = MOOD_ORDER[(MOOD_ORDER.indexOf(cur) + 1) % MOOD_ORDER.length];
      this.app.setMood(next, true);
      this.moodBtn.textContent = MOOD_LABEL[next];
    });

    this.audioBtn.addEventListener("click", () => {
      const muted = this.app.audio.toggleMute();
      this.audioBtn.textContent = muted ? "🔇" : "🔊";
      if (!muted) this.app.audio.playUiClick();
    });

    this.guideBtn.addEventListener("click", () => {
      this.modals.showStudioGuide();
    });

    this.mailBtn.addEventListener("click", () => {
      if (!this.currentMail) return;
      const mail = this.currentMail;
      markMailRead(mail.day);
      this.mailBtn.classList.remove("mail-unread");
      this.modals.showMorningMail(mail);
    });

    this.mapBtn.addEventListener("click", () => {
      this.openWorldMap();
    });

    this.chapterPillBtn.addEventListener("click", () => {
      this.openStoryJournal();
    });

    this.tickerEl.addEventListener("click", () => {
      this.app.audio.playUiClick();
      this.openDrawer("projects");
    });

    this.root.querySelector("#btn-studio")!.addEventListener("click", () => {
      this.toggleDrawer(!this.drawerOpen);
    });
    this.root.querySelector("#btn-drawer-close")!.addEventListener("click", () => {
      this.toggleDrawer(false);
    });
    this.endDayBtn.addEventListener("click", () => {
      this.app.audio.playUiClick();
      void this.handleEndDay();
    });

    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.app.audio.playUiClick();
        this.openDrawer((btn.dataset.tab as DrawerTab) || "projects");
      });
    });

    this.root.querySelector("#btn-exit-photo")!.addEventListener("click", () => {
      this.togglePhotoMode(false);
    });
    this.root.querySelector("#btn-photo-season")!.addEventListener("click", () => {
      this.app.audio.playUiClick();
      const next = this.app.cycleSeasonPreview();
      this.updatePhotoSeasonBtn(next);
      this.refreshChrome();
    });

    // Global keyboard shortcuts: Space (pause/play), 1-4 (drawer tabs), P (Photo Mode), Esc (close)
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (k === " ") {
        e.preventDefault();
        const cur = this.app.getClockSpeed();
        const next: 0 | 1 | 2 = cur === 0 ? 1 : 0;
        this.app.setClockSpeed(next);
        this.speedBtn.textContent = next === 0 ? "⏸" : `${next}×`;
        this.app.audio.playUiClick();
      } else if (k === "p") {
        this.togglePhotoMode(!this.photoMode);
      } else if (k === "m") {
        this.openWorldMap();
      } else if (k === "j") {
        this.openStoryJournal();
      } else if (e.key === "?" || k === "h") {
        this.modals.showStudioGuide();
      } else if (k === "1") {
        this.openDrawer("projects");
      } else if (k === "2") {
        this.openDrawer("team");
      } else if (k === "3") {
        this.openDrawer("upgrades");
      } else if (k === "4") {
        this.openDrawer("story");
      } else if (k === "escape") {
        if (this.crt.isOpen()) this.crt.close();
        else if (this.photoMode) this.togglePhotoMode(false);
        else if (this.drawerOpen) this.toggleDrawer(false);
        else {
          this.modals.close();
          this.dialogue.close();
        }
      }
    });
  }

  togglePhotoMode(on: boolean): void {
    this.photoMode = on;
    this.hudLayerEl.classList.toggle("photo-mode", on);
    if (on) {
      this.updatePhotoSeasonBtn(this.app.getSeason());
      this.app.audio.playShutter();
    } else {
      this.app.audio.playUiClick();
    }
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
    this.activeTab = tab;
    this.dialogue.close();
    this.toggleDrawer(true);
    this.renderDrawer();
  }

  toggleDrawer(open: boolean): void {
    if (this.drawerOpen !== open) this.app.audio.playDrawer(open);
    this.drawerOpen = open;
    this.drawerEl.classList.toggle("open", open);
    this.hudLayerEl.classList.toggle("drawer-open", open);
    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === this.activeTab);
    });
    if (open) this.renderDrawer();
  }

  onClockTick(minuteOfDay: number, mood: LightingMood, phase: DayPhase): void {
    this.moodBtn.textContent = MOOD_LABEL[mood];
    if (this.state) {
      const clock = { ...(this.state.clock ?? { day: 1 }), minuteOfDay };
      this.state.clock = clock;
      const journey = this.state.journey ?? {};
      const tycoon = journey.tycoon ?? {};
      const company = journey.company ?? {};
      const hiredIds = (this.state.employees ?? []).map((e: any) => e.id);
      this.renderTopBar(clock, company, tycoon, hiredIds);

      // Periodically persist flowing clock minute to SQLite (every 30 in-game minutes)
      if (Math.abs(minuteOfDay - this.lastClockSyncMinute) >= 30) {
        this.lastClockSyncMinute = minuteOfDay;
        void this.worker.setClock(Number(clock.day ?? 1), minuteOfDay, this.app.getClockSpeed()).catch(() => {});
      }
      if (phase === "lunch" && minuteOfDay === 750) {
        this.toast("12:30 — Team stepped out onto the seaside veranda for lunch & matcha!");
      }
    }
  }

  onDayReadyToEnd(): void {
    this.endDayBtn.classList.add("pulse");
    this.toast("Evening lanterns are glowing by the bay — click End Day when ready!");
  }

  refreshChrome(overrideHired?: string[]): void {
    const sp = this.app.getClockSpeed();
    this.speedBtn.textContent = sp === 0 ? "⏸" : `${sp}×`;
    this.zoomBtn.textContent = this.app.getZoom() > 1.05 ? "1.5× Close" : "1× View";
    this.moodBtn.textContent = MOOD_LABEL[this.app.getMood()];
    this.audioBtn.textContent = this.app.audio.isMuted() ? "🔇" : "🔊";
    if (this.state) {
      const journey = this.state.journey ?? {};
      const tycoon = journey.tycoon ?? {};
      const company = journey.company ?? {};
      const clock = { ...(this.state.clock ?? { day: 1 }), minuteOfDay: this.app.getMinuteOfDay() };
      const hiredIds = overrideHired ?? (this.state.employees ?? []).map((e: any) => e.id);
      this.renderTopBar(clock, company, tycoon, hiredIds);
      this.renderAvatarDock(hiredIds);
    }
  }

  async syncFromBootstrap(boot: any, resetDayClock = false): Promise<void> {
    this.state = boot;
    const journey = boot?.journey ?? {};
    const tycoon = journey?.tycoon ?? {};
    const company = journey?.company ?? {};
    const clock = boot?.clock ?? { day: 1, minuteOfDay: 480 };

    const officeLevel: 1 | 2 = (tycoon?.office?.level ?? 1) >= 2 ? 2 : 1;
    if (this.app.getTier() !== officeLevel) {
      await this.app.loadTier(officeLevel);
    }

    const season = (tycoon?.calendar?.season ?? "spring") as SeasonId;
    const weather = weatherForDay(Number(clock.day ?? 1), season);
    this.app.setSeasonAndWeather(season, weather);
    this.app.setCurrentDay(Number(clock.day ?? 1));

    if (resetDayClock) {
      this.endDayBtn.classList.remove("pulse");
      this.app.setMinuteOfDay(480, true);
      this.lastClockSyncMinute = 480;
    } else if (typeof clock.minuteOfDay === "number" && this.lastClockSyncMinute === 480 && clock.minuteOfDay > 480) {
      this.app.setMinuteOfDay(clock.minuteOfDay, false);
      this.lastClockSyncMinute = clock.minuteOfDay;
    }

    const hiredIds: string[] = (boot?.employees ?? []).map((e: any) => e.id);
    await this.app.syncHiredEmployees(hiredIds);

    const ownedIds: string[] = (tycoon?.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
    this.app.setOwnedUpgradeIds(ownedIds);

    // Floating +$XXX / +X ★ HUD delta popups on real balance/fan changes
    const curCash = Number(company?.cashCents ?? 0);
    const curFans = Number(company?.reputation ?? 0);
    if (this.prevCashCents !== null && curCash !== this.prevCashCents) {
      const diff = curCash - this.prevCashCents;
      this.spawnDeltaPopup(`${diff > 0 ? "+" : ""}${fmtMoney(diff)}`, diff > 0 ? "cash-pos" : "cash-neg");
    }
    if (this.prevFans !== null && curFans > this.prevFans) {
      this.spawnDeltaPopup(`+${curFans - this.prevFans} ★`, "fans-pos");
    }
    this.prevCashCents = curCash;
    this.prevFans = curFans;

    const dev = tycoon?.developing ?? null;
    const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    const dayPlan = dev?.dayPlan?.stat ?? "even";
    this.app.setProjectActive(Boolean(dev), bugsRem, dayPlan);

    const liveClock = { ...clock, minuteOfDay: this.app.getMinuteOfDay() };
    this.drawerTitleEl.textContent = this.studioName;
    this.renderTopBar(liveClock, company, tycoon, hiredIds);
    this.renderAvatarDock(hiredIds);
    this.renderLaunchTicker(tycoon);
    this.refreshMorningMail(Number(clock.day ?? 1), tycoon, weather);
    syncDailyGiftToken(Number(clock.day ?? 1));
    this.checkCareerMilestones(false);
    if (this.drawerOpen) this.renderDrawer();

    // Cold-open Welcome & Studio Naming Card on a fresh Day 1 studio!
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
        this.drawerTitleEl.textContent = this.studioName;
        this.toast(`Welcome to ${this.studioName}! Opening the shoji doors…`);
        // Trigger Chapter 1 Opening the Shoji right after naming the studio!
        window.setTimeout(() => this.maybeTriggerStoryChapter(), 180);
      });
    } else if (!this.modals.isOpen() && !this.dialogue.isOpen()) {
      this.maybeTriggerStoryChapter();
    }
  }

  getStoryRuntimeContext(): StoryRuntimeContext {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const hiredIds: string[] = (this.state?.employees ?? []).map((e: any) => e.id);
    return {
      studioName: this.studioName,
      day: Number(clock.day ?? 1),
      hiredIds,
      history: tycoon?.history ?? [],
      officeLevel: this.app.getTier(),
      weather: this.app.getWeather(),
      mood: this.app.getMood(),
      season: tycoon?.calendar?.season ?? "spring",
    };
  }

  maybeTriggerStoryChapter(): void {
    if (!this.state || this.modals.isOpen() || this.dialogue.isOpen()) return;
    const ctx = this.getStoryRuntimeContext();
    const st = loadStoryState();
    const nextCh = evaluatePendingChapter(ctx, st);
    if (nextCh !== null) {
      void this.playChapterCutscene(nextCh, false);
    }
  }

  async playChapterCutscene(chapter: ChapterNum, isReplay = false): Promise<void> {
    if (!this.state) return;
    const ctx = this.getStoryRuntimeContext();
    const st = loadStoryState();
    const scene = buildChapterScene(chapter, ctx, st.storyFlags);

    // Chapter 5 stages the full 10-character festival finale with sky lanterns & fireworks on Enoshima Pier!
    if (scene.stageScene && this.app.getScene() !== scene.stageScene) {
      await this.travelToScene(scene.stageScene);
    }
    if (chapter === 5) {
      await this.app.stageFestivalFinaleCast();
      this.refreshChrome();
    }

    const onBeat = (beat: CutsceneBeat) => {
      if (beat.emote) this.app.spawnEmoteAt(beat.speakerId, beat.emote);
    };

    const actions = scene.choices
      ? scene.choices.map((choice) => ({
          label: choice.label,
          variant: choice.variant ?? ("amber" as const),
          onClick: () => {
            recordStoryFlag(choice.flagKey, choice.flagValue, choice.label, choice.journalSummary, ctx.day);
            markChapterSeen(chapter, Boolean(scene.unlocksKeepsake));
            this.app.audio.playCoin();
            this.refreshChrome();
            const day = Number(this.state?.clock?.day ?? 1);
            this.refreshMorningMail(day, this.state?.journey?.tycoon ?? {}, this.app.getWeather());
            this.dialogue.open({
              charId: choice.followUpBeats[0]?.speakerId ?? "founder",
              text: choice.followUpBeats[0]?.text ?? "",
              richBeats: choice.followUpBeats,
              chapterBanner: scene.title,
              hearts: 0,
              getHearts: (id) => getFriendship(id).hearts,
              onBeatStart: onBeat,
              actions: [
                {
                  label: isReplay ? "Close Replay" : "Onward! ▸",
                  variant: "primary",
                  onClick: () => {
                    this.dialogue.close();
                    this.toast(choice.toast);
                    this.refreshChrome();
                  },
                },
              ],
            });
          },
        }))
      : [
          {
            label:
              chapter === 1
                ? "Open the Shoji! ☀"
                : chapter === 3
                ? "Dream of the Ocean Loft ✨"
                : chapter === 5
                ? "Keep Year 1 Scrapbook 📖"
                : "Continue ▸",
            variant: "primary" as const,
            onClick: () => {
              markChapterSeen(chapter, Boolean(scene.unlocksKeepsake));
              this.checkCareerMilestones(false);
              this.dialogue.close();
              if (scene.unlocksKeepsake) {
                this.app.audio.playBubble("ship");
                this.toast(`📖 Unlocked ${scene.unlocksKeepsake}! Endless Kamakura play continues!`);
              } else {
                this.toast(`📖 ${scene.title} recorded in your Studio Chronicle!`);
              }
              this.refreshChrome();
            },
          },
        ];

    if (!isReplay && !scene.choices) {
      // Mark non-choice chapters seen immediately so closing with Esc never loops or blocks sandbox play
      markChapterSeen(chapter, Boolean(scene.unlocksKeepsake));
    }

    this.toggleDrawer(false);
    this.toastEl.classList.remove("visible");
    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId: scene.beats[0]?.speakerId ?? "haru",
      text: scene.beats[0]?.text ?? "",
      richBeats: scene.beats,
      chapterBanner: scene.title,
      hearts: 0,
      getHearts: (id) => getFriendship(id).hearts,
      onBeatStart: onBeat,
      actions,
    });
  }

  replayHeartCutscene(charId: string, level: 2 | 4, title: string, richBeats: CutsceneBeat[]): void {
    this.toggleDrawer(false);
    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId,
      text: richBeats[0]?.text ?? "",
      richBeats,
      chapterBanner: `${staffName(charId)} · ${level}♥ ${title}`,
      hearts: getFriendship(charId).hearts,
      getHearts: (id) => getFriendship(id).hearts,
      milestoneLevel: level,
      onBeatStart: (beat) => {
        if (beat.emote) this.app.spawnEmoteAt(beat.speakerId, beat.emote);
      },
      actions: [
        {
          label: "Close Memory ♥",
          variant: "primary",
          onClick: () => this.dialogue.close(),
        },
      ],
    });
  }

  private refreshMorningMail(day: number, tycoon: any, weather: WeatherKind): void {
    this.currentMail = buildMorningMail(day, this.studioName, tycoon, weather);
    if (!this.currentMail) {
      this.mailBtn.style.display = "none";
      return;
    }
    this.mailBtn.style.display = "inline-flex";
    const unread = getLastReadMailDay() < day;
    this.mailBtn.classList.toggle("mail-unread", unread);
    this.mailBtn.textContent = unread ? "✉ New Mail" : "✉ Mail";
  }

  private renderLaunchTicker(tycoon: any): void {
    const selling = (tycoon?.history ?? []).find((p: any) => p.status === "released");
    if (!selling) {
      this.tickerEl.classList.remove("visible");
      if (this.tickerRotateTimer !== null) {
        window.clearInterval(this.tickerRotateTimer);
        this.tickerRotateTimer = null;
      }
      return;
    }
    const day = Math.max(1, Number(selling.salesDays ?? 1));
    const total = Math.max(1, Number(selling.salesDaysTotal ?? 4));
    const score = Number(selling.review?.score ?? 7);
    const curve = score >= 8 ? [12, 22, 18, 14] : score >= 6 ? [10, 18, 14, 9] : [8, 13, 9, 6];
    const bars = curve
      .slice(0, total)
      .map(
        (h, i) =>
          `<span class="${i < day ? "active" : ""} ${i === day - 1 ? "current" : ""}" style="height:${i < day ? h : 4}px" title="Day ${i + 1}"></span>`,
      )
      .join("");
    this.tickerPosts = buildKamakuraFanPosts(selling);
    const quote = this.tickerPosts[this.tickerPostIdx % this.tickerPosts.length];
    this.tickerEl.innerHTML = `
      <div class="ticker-bars">${bars}</div>
      <div class="ticker-info">
        <div class="ticker-title">📈 ${displayProductName(selling)} · ★ ${score}/10</div>
        <div class="ticker-meta">Sales Day ${day}/${total} · ${fmtMoney(selling.salesCents ?? 0)} · +${selling.fans ?? 0}★</div>
        <div class="ticker-fan-quote" id="ticker-fan-quote">${quote}</div>
      </div>
    `;
    this.tickerEl.classList.add("visible");

    if (this.tickerRotateTimer === null) {
      this.tickerRotateTimer = window.setInterval(() => {
        if (!this.tickerPosts.length) return;
        this.tickerPostIdx = (this.tickerPostIdx + 1) % this.tickerPosts.length;
        const el = this.tickerEl.querySelector<HTMLElement>("#ticker-fan-quote");
        if (el) el.textContent = this.tickerPosts[this.tickerPostIdx];
      }, 4500);
    }
  }

  getStudioName(): string {
    return this.studioName;
  }

  openCharacterDialogue(charId: string): void {
    const journey = this.state?.journey ?? {};
    const tycoon = journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    const dev = tycoon?.developing ?? null;
    const history: any[] = tycoon?.history ?? [];
    const lastShipped = history[0] ?? null;

    const { record, heartGained } = recordFriendlyChat(charId, day, 1);
    if (heartGained) this.app.spawnHeartAt(charId);
    const milestone = consumeHeartMilestone(charId, record.hearts);

    const text = milestone
      ? milestone.text
      : buildCharacterDialogue(charId, {
          activeGameName: dev ? displayProductName(dev) : null,
          bugsRemaining: typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0,
          lastScore: lastShipped?.review?.score ?? null,
          lastGameName: lastShipped ? displayProductName(lastShipped) : null,
          season: tycoon?.calendar?.season ?? "spring",
          weather: this.app.getWeather(),
          mood: this.app.getMood(),
          isLunch: this.app.getDayPhase() === "lunch",
          hearts: record.hearts,
        });

    if (milestone) {
      this.app.spawnHeartAt(charId);
      this.app.audio.playCoin();
      this.toast(milestone.giftToast);
    }

    const isTeammate = ["mira", "theo", "creative"].includes(charId);
    const actions: Array<{ label: string; variant?: "primary" | "amber" | "soft"; onClick: () => void }> = [];

    const pouchCount = getTotalGiftsInPouch();
    actions.push({
      label: pouchCount > 0 ? `🎁 Give Gift (${pouchCount})` : "🎁 Give Gift",
      variant: "amber",
      onClick: () => this.openGiftPickerForCharacter(charId),
    });

    actions.push({
      label: "Share Matcha ♥",
      variant: "soft",
      onClick: () => {
        const res = recordFriendlyChat(charId, day + 1000, 1);
        this.app.audio.playTeaPour();
        this.app.spawnHeartAt(charId);
        this.toast(`Shared warm Uji matcha with ${staffName(charId)}! (${"♥".repeat(Math.max(1, res.record.hearts))})`);
        this.dialogue.close();
      },
    });

    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    if (charId === "haru" && tycoon?.townDay && !tycoon.townDay.taken && cashCents >= Number(tycoon.townDay.costCents ?? 2000)) {
      actions.push({
        label: `Host Tea Picnic (${fmtMoney(tycoon.townDay.costCents)})`,
        variant: "amber",
        onClick: () => {
          this.dialogue.close();
          void this.handleTownDay();
        },
      });
    }

    if (isTeammate) {
      actions.push({
        label: "Train / Stats",
        variant: "primary",
        onClick: () => {
          this.dialogue.close();
          this.openDrawer("team");
        },
      });
    } else {
      actions.push({
        label: "Close",
        variant: "primary",
        onClick: () => this.dialogue.close(),
      });
    }

    this.toggleDrawer(false);
    this.toastEl.classList.remove("visible");
    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId,
      text,
      beats: milestone?.beats,
      richBeats: milestone?.richBeats,
      hearts: record.hearts,
      getHearts: (id) => getFriendship(id).hearts,
      heartGained,
      milestoneLevel: milestone?.level ?? null,
      onBeatStart: (beat) => {
        if (beat.emote) this.app.spawnEmoteAt(beat.speakerId, beat.emote);
      },
      actions,
    });
  }

  async travelToScene(scene: SceneId): Promise<void> {
    if (scene === this.app.getScene()) return;
    this.dialogue.close();
    this.toggleDrawer(false);
    this.sceneFadeEl.classList.add("active");
    await new Promise((r) => window.setTimeout(r, 210));
    await this.app.loadScene(scene);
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

  openGiftPickerForCharacter(charId: string): void {
    const day = Number(this.state?.clock?.day ?? 1);
    const { tokens, pouch } = syncDailyGiftToken(day);
    const held = REGIONAL_GIFTS.filter((g) => Number(pouch[g.id] ?? 0) > 0);
    const rec = getFriendship(charId);

    const giftActions: Array<{ label: string; variant?: "primary" | "amber" | "soft"; onClick: () => void }> = [];
    if (held.length > 0) {
      for (const g of held) {
        const qty = Number(pouch[g.id] ?? 0);
        giftActions.push({
          label: `${g.icon} ${g.name} (×${qty})`,
          variant: "amber",
          onClick: () => this.giveGiftToCharacter(charId, g.id),
        });
      }
    } else if (tokens > 0) {
      // Cozy convenience: let player spend their daily Coastal Gift Token directly or browse Aoi's stall!
      for (const g of REGIONAL_GIFTS.slice(0, 3)) {
        giftActions.push({
          label: `${g.icon} ${g.name} (Use Token)`,
          variant: "amber",
          onClick: () => {
            claimRegionalGift(g.id, day);
            this.giveGiftToCharacter(charId, g.id);
          },
        });
      }
    }

    giftActions.push({
      label: "Visit Gift Stall 🏮",
      variant: "soft",
      onClick: () => {
        this.dialogue.close();
        this.openGameShop();
      },
    });
    giftActions.push({
      label: "← Back",
      variant: "soft",
      onClick: () => this.openCharacterDialogue(charId),
    });

    this.dialogue.open({
      charId,
      chapterBanner: `🎁 Kamakura Gift Pouch · ${tokens} Daily Token${tokens === 1 ? "" : "s"}`,
      text:
        held.length > 0
          ? `Choose a Kamakura regional gift from your pouch to share with ${staffName(charId)}! (Loved gifts award ♥♥!)`
          : tokens > 0
          ? `Your gift pouch is empty, but you have ${tokens} Daily Coastal Gift Token${tokens === 1 ? "" : "s"}! Pick a gift now or browse all 5 at Aoi's Kamakura Gift Stall.`
          : `Your gift pouch is empty for today! Visit Aoi's Kamakura Gift Stall tomorrow morning for a fresh Daily Coastal Gift Token.`,
      hearts: rec.hearts,
      actions: giftActions,
    });
  }

  giveGiftToCharacter(charId: string, giftId: string): { ok: boolean; loved: boolean; hearts: number } {
    const day = Number(this.state?.clock?.day ?? 1);
    const res = giveRegionalGift(giftId, charId);
    if (!res.ok || !res.gift) {
      return { ok: false, loved: false, hearts: getFriendship(charId).hearts };
    }
    // Award +2 hearts for Loved gifts, +1 for Liked gifts (unique gift day key so it always boosts!)
    const uniqueKey = day * 10000 + Math.floor(Math.random() * 9000) + 77;
    const chatRes = recordFriendlyChat(charId, uniqueKey, res.heartDelta);
    const milestone = consumeHeartMilestone(charId, chatRes.record.hearts);

    this.app.spawnHeartAt(charId);
    if (res.loved) {
      this.app.spawnEmoteAt(charId, "✨");
      this.app.audio.playMilestoneFanfare();
    } else {
      this.app.audio.playCoin();
    }
    this.checkCareerMilestones(false);

    const badgeTitle = res.loved
      ? `🎁 LOVED GIFT! ${res.gift.icon} ${res.gift.name} (+2 ♥♥)`
      : `🎁 Liked Gift · ${res.gift.icon} ${res.gift.name} (+1 ♥)`;

    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId,
      chapterBanner: badgeTitle,
      text: res.reactionText,
      richBeats: [{ speakerId: charId, text: res.reactionText, emote: res.loved ? "♥" : "✨" }],
      hearts: chatRes.record.hearts,
      heartGained: true,
      milestoneLevel: milestone?.level ?? null,
      actions: [
        {
          label: milestone ? `View ${milestone.level}♥ Cutscene ♥` : "Warm Smile ♥",
          variant: "primary",
          onClick: () => {
            if (milestone) {
              this.replayHeartCutscene(charId, milestone.level, milestone.title, milestone.richBeats);
            } else {
              this.dialogue.close();
            }
          },
        },
      ],
    });
    this.toast(
      res.loved
        ? `♥♥ ${staffName(charId)} LOVED your ${res.gift.icon} ${res.gift.name}!`
        : `♥ ${staffName(charId)} liked your ${res.gift.icon} ${res.gift.name}!`,
    );
    return { ok: true, loved: res.loved, hearts: chatRes.record.hearts };
  }

  private updatePhotoSeasonBtn(season: SeasonId): void {
    const btn = this.root.querySelector<HTMLButtonElement>("#btn-photo-season");
    if (!btn) return;
    const names: Record<SeasonId, string> = {
      spring: "🌸 Spring",
      summer: "☀ Summer",
      fall: "🍁 Fall",
      winter: "❄ Winter",
    };
    btn.textContent = `${names[season]} · Cycle Season`;
  }

  openStoryJournal(): void {
    if (!this.state) return;
    this.toggleDrawer(false);
    const ctx = this.getStoryRuntimeContext();
    this.modals.showStoryJournal(
      ctx,
      (ch) => void this.playChapterCutscene(ch, true),
      (charId, level, title, beats) => this.replayHeartCutscene(charId, level, title, beats),
      this.app.getSeason(),
      (season) => {
        this.app.setSeasonPreview(season);
        this.updatePhotoSeasonBtn(season);
        this.refreshChrome();
        this.toast(`Previewing Kamakura in ${SEASON_ICON[season]} ${season.charAt(0).toUpperCase() + season.slice(1)}!`);
      },
    );
  }

  openWorldMap(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const hiredIds = (this.state?.employees ?? []).map((e: any) => e.id);
    const locations = getNpcSceneLocations(
      this.app.getMinuteOfDay(),
      hiredIds,
      Boolean(tycoon?.expo?.booked),
    );
    this.modals.showWorldMap(
      this.app.getScene(),
      this.app.getTier(),
      this.studioName,
      locations,
      (scene) => void this.travelToScene(scene),
    );
  }

  openCrtPlaytest(product?: any): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const target = product ?? tycoon.history?.[0] ?? tycoon.developing ?? null;
    this.toggleDrawer(false);
    if (target) {
      const isPrototype = target === tycoon.developing;
      this.crt.open({
        id: String(target.id || `${target.topicId}:${target.typeId}`),
        title: displayProductName(target),
        topicId: String(target.topicId || this.selectedTopic),
        typeId: String(target.typeId || this.selectedType),
        score: isPrototype ? null : target.review?.score ?? null,
        isSequel: Boolean(target.sequel?.isSequel),
        isPrototype,
      });
    } else {
      const title = this.customTitle || generateCozyGameTitle(this.selectedTopic, this.selectedType);
      this.crt.open({
        id: `proto:${this.selectedTopic}:${this.selectedType}`,
        title,
        topicId: this.selectedTopic,
        typeId: this.selectedType,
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
        this.toast("🐟 Picked up Dried Niboshi Treats for Mikan! She'll greet you with extra hearts at the studio!");
      },
      (prod) => this.openCrtPlaytest(prod),
      (giftName) => {
        this.toast(`🎁 Added ${giftName} to your Kamakura Gift Pouch! Talk to a neighbor to gift it!`);
      },
    );
  }

  /**
   * Records a discovered Kamakura Inspiration Field Note and unlocks one authentic `great`
   * Theme × Genre Combo Rumor (💡) read directly from authoritative `tycoon.fits`!
   */
  discoverFieldNote(noteId: string): { noteTitle: string; comboKey: string | null; count: number } | null {
    const spec = KAMAKURA_FIELD_NOTES.find((n) => n.id === noteId);
    if (!spec) return null;

    const tycoon = this.state?.journey?.tycoon ?? {};
    const history: any[] = tycoon.history ?? [];
    const shippedKeys = new Set(history.map((p: any) => `${p.topicId}:${p.typeId}`));
    const alreadyRumored = getRumoredCombos();

    // Read genuine `great` Theme x Genre pairs from authoritative harness `tycoon.fits`!
    const greatFits: any[] = (tycoon.fits ?? []).filter((f: any) => f.fit === "great");
    const candidate =
      greatFits.find((f) => {
        const k = `${f.topicId}:${f.typeId}`;
        return !shippedKeys.has(k) && !alreadyRumored.has(k);
      }) ?? greatFits[0] ?? null;
    const comboKey = candidate ? `${candidate.topicId}:${candidate.typeId}` : null;

    const { state } = recordFieldNoteDiscovery(spec.id, comboKey);
    this.app.audio.playBubble("art");
    this.app.refreshFieldNotes(getDiscoveredFieldNotes());
    if (this.drawerOpen) this.renderDrawer();
    this.checkCareerMilestones(false);

    const hintMsg = candidate
      ? ` — 💡 Combo Rumor: ${topicName(candidate.topicId)} × ${typeName(candidate.typeId)}!`
      : "";
    this.toast(`✦ Field Note (${state.discoveredFieldNotes.length}/12): "${spec.caption}"${hintMsg}`);
    return { noteTitle: spec.title, comboKey, count: state.discoveredFieldNotes.length };
  }

  /** Evaluates all 10 Studio Career Milestones and fires a celebratory toast + fanfare for newly earned ones! */
  checkCareerMilestones(showToast = true): number {
    if (!this.state) return 0;
    const tycoon = this.state?.journey?.tycoon ?? {};
    const hiredIds = (this.state?.employees ?? []).map((e: any) => String(e.id));
    const { state, newlyUnlocked } = evaluateCareerMilestones({
      history: tycoon.history ?? [],
      hiredIds,
      officeLevel: this.app.getTier(),
      keepsakesCount: getUnlockedKeepsakes().length,
    });
    if (newlyUnlocked.length > 0 && showToast) {
      this.app.audio.playMilestoneFanfare();
      const first = newlyUnlocked[0];
      this.toast(`🏅 Milestone Unlocked (${state.unlockedMilestones.length}/${CAREER_MILESTONES.length}): ${first.icon} ${first.title}!`);
    }
    return state.unlockedMilestones.length;
  }

  /** Stages the animated Annual Kamakura Golden Cartridge Awards Ceremony for a shipped game! */
  openAwardsCeremony(product?: any, markYearSeen = false): boolean {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const history: any[] = tycoon.history ?? [];
    const best =
      product ??
      history.reduce<any | null>((b, p) => (!b || (p.review?.score ?? 0) > (b.review?.score ?? 0) ? p : b), null);
    if (!best) {
      this.toast("Ship your first indie game to be nominated for the Kamakura Golden Cartridge Awards!");
      return false;
    }
    const day = Number(this.state?.clock?.day ?? 1);
    const year = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(day / 28)));
    const hiredIds = (this.state?.employees ?? []).map((e: any) => String(e.id));
    this.toggleDrawer(false);
    this.modals.showAwardsCeremony(
      {
        studioName: this.studioName,
        product: best,
        hiredIds,
        year,
        day,
        markYearSeen,
      },
      (rec) => {
        this.checkCareerMilestones(true);
        this.toast(`🏆 "${rec.gameTitle}" trophy mounted in ${this.studioName}'s Hall of Fame!`);
      },
    );
    return true;
  }

  openShrineModal(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const day = Number(this.state?.clock?.day ?? 1);
    const favoredIds: string[] = tycoon?.calendar?.favoredTopics ?? [];
    const favoredNames = favoredIds.map((id) => topicName(id));
    this.modals.showShrineModal(
      day,
      favoredNames,
      () => {
        this.app.burstShrineBell();
        this.toast("🔔 The cedar shrine bell resonates softly over Kamakura Bay!");
      },
      (wish) => {
        this.toast(`🪵 Hung your ema launch wish: "${wish}"`);
      },
    );
  }

  openExpoBooth(): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    this.modals.showExpoBooth(
      tycoon,
      cashCents,
      () =>
        void this.runAction(
          () => this.worker.bookBooth(),
          "Booked your Enoshima Pixel Expo lantern booth! (+4 Fans)",
        ),
      (prod) => {
        const title = displayProductName(prod);
        this.app.burstExpoDemo(title);
        this.toast(`🎪 Demoing "${title}" on the Enoshima Pier CRT! Visitors are gathering!`);
        this.openCrtPlaytest(prod);
      },
    );
  }

  openVisitorDilemma(visitorId: "aoi" | "kenji" | "mei"): void {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const dev = tycoon?.developing ?? null;
    const day = Number(this.state?.clock?.day ?? 1);
    const dilemma = buildVisitorDilemma(visitorId, this.studioName, dev ? displayProductName(dev) : null);
    const rec = getFriendship(visitorId);

    const resolveChoice = (choice: { label: string; flagValue: string; summary: string; reply: string; toast: string }) => {
      recordStoryFlag(dilemma.flagKey, choice.flagValue, choice.label, choice.summary, day);
      const gained = recordFriendlyChat(visitorId, day + 5000, 1);
      this.app.spawnHeartAt(visitorId);
      this.app.audio.playCoin();
      this.dialogue.open({
        charId: visitorId,
        text: choice.reply,
        hearts: gained.record.hearts,
        heartGained: gained.heartGained,
        actions: [
          {
            label: "Thanks for stopping by!",
            variant: "primary",
            onClick: () => {
              this.dialogue.close();
              this.toast(choice.toast);
            },
          },
        ],
      });
    };

    this.toggleDrawer(false);
    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId: visitorId,
      text: dilemma.prompt,
      hearts: rec.hearts,
      actions: [
        {
          label: dilemma.choiceA.label,
          variant: "amber",
          onClick: () => resolveChoice(dilemma.choiceA),
        },
        {
          label: dilemma.choiceB.label,
          variant: "soft",
          onClick: () => resolveChoice(dilemma.choiceB),
        },
      ],
    });
  }

  handleSparkClick(): void {
    this.openMidBuildSparkCard(true);
  }

  /**
   * Interactive Mid-Build Creative Direction Spark Card:
   * Features Mina, Theo, or Sora with 2 tactile studio choices wired directly to real harness actions!
   */
  openMidBuildSparkCard(force = false): boolean {
    const tycoon = this.state?.journey?.tycoon;
    const dev = tycoon?.developing;
    if (!dev) {
      if (force) this.toast("💡 Start a game build in Studio → Projects to spark Creative Direction cards!");
      return false;
    }
    if (!force && (this.sparkCardShownIds.has(dev.id) || this.modals.isOpen() || this.dialogue.isOpen())) {
      return false;
    }
    this.sparkCardShownIds.add(dev.id);

    const hiredIds: string[] = (this.state?.employees ?? []).map((e: any) => e.id);
    const title = displayProductName(dev);
    const bugsRem = typeof dev.bugs === "object" && dev.bugs ? Number(dev.bugs.count ?? 0) : 0;
    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    const pressCost = Number(dev.pressDemo?.costCents ?? 3000);
    const canSideQuest = Boolean(dev.feature && !dev.feature.added);
    const canPressDemo = Boolean(dev.pressDemo && !dev.pressDemo.shown && cashCents >= pressCost);
    const canCrunch = Boolean(dev.crunch && dev.crunch.state === "idle");

    // Pick a distinct Creative Direction Spark tailored to who's on the team & build state
    let speakerId: string = hiredIds.includes("theo") && bugsRem > 0 ? "theo" : hiredIds.includes("creative") && canPressDemo ? "creative" : hiredIds.includes("mira") ? "mira" : "haru";
    let prompt = "";
    let choiceA: { label: string; run: () => Promise<void> };
    let choiceB: { label: string; run: () => Promise<void> };

    if (speakerId === "theo") {
      prompt = `Captain! While profiling "${title}", I spotted a slick tile-batching trick that locks us to 60fps—want me to switch today's plan to Code & squash those bugs, or arm a Focus Sprint?`;
      choiceA = {
        label: bugsRem > 0 ? "Focus Tech & Squash Bugs 🐞" : "Focus Today on Code 💻",
        run: async () => {
          if (bugsRem > 0 && !dev.bugs?.fixing) await this.worker.fixBugs();
          await this.worker.setDayPlan("tech");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast("💻 Theo locked in Tech Focus & bug squashing!");
        },
      };
      choiceB = {
        label: canCrunch ? "Arm Focus Sprint ⚡" : "Keep Balanced Pace ⚖",
        run: async () => {
          if (canCrunch) await this.worker.crunch();
          else await this.worker.setDayPlan("even");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast(canCrunch ? "⚡ Focus Sprint armed for extra craft burst!" : "⚖ Kept a steady balanced studio rhythm!");
        },
      };
    } else if (speakerId === "creative") {
      prompt = `Look at this alternate sunset pixel cover I painted for "${title}"! Should we preview it in a Press Demo for Famitsu Indie, or channel today's plan straight into Hype?`;
      choiceA = {
        label: canPressDemo ? `Show Press Demo (${fmtMoney(pressCost)}, +4★) 📸` : "Push Today's Hype 📣",
        run: async () => {
          if (canPressDemo) await this.worker.showPressDemo();
          else await this.worker.setDayPlan("hype");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast(canPressDemo ? "📸 Sora's cover dazzled the Press Demo! (+4 Fans)" : "📣 Shifted today's craft focus to Hype!");
        },
      };
      choiceB = {
        label: "Refine Design & Visual Feel ✨",
        run: async () => {
          await this.worker.setDayPlan("design");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast("🎨 Focused today's studio sprint on Design polish!");
        },
      };
    } else {
      speakerId = hiredIds.includes("mira") ? "mira" : "founder";
      prompt = `Spark of inspiration on "${title}"! I sketched a cozy seaside side-quest featuring a lost harbor cat—want to weave it in for +10% launch demand, or stay razor-focused on Design?`;
      choiceA = {
        label: canSideQuest ? "Add Cozy Side-Quest (+1d, +10%) ✨" : "Focus Today on Design 🎨",
        run: async () => {
          if (canSideQuest) await this.worker.addFeature();
          else await this.worker.setDayPlan("design");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast(canSideQuest ? "✨ Added Mina's Cozy Side-Quest! (+10% launch demand)" : "🎨 Focused today's build on Design!");
        },
      };
      choiceB = {
        label: canCrunch ? "Arm Focus Sprint ⚡" : "Keep Balanced Craft ⚖",
        run: async () => {
          if (canCrunch) await this.worker.crunch();
          else await this.worker.setDayPlan("even");
          const boot = await this.worker.bootstrap();
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast(canCrunch ? "⚡ Armed Focus Sprint for tomorrow's craft burst!" : "⚖ Kept a cozy balanced schedule!");
        },
      };
    }

    this.toggleDrawer(false);
    this.toastEl.classList.remove("visible");
    this.hudLayerEl.classList.add("dialogue-open");
    this.dialogue.open({
      charId: speakerId,
      text: prompt,
      richBeats: [{ speakerId, emote: "✨", text: prompt }],
      chapterBanner: "💡 Creative Direction Spark",
      hearts: getFriendship(speakerId).hearts,
      getHearts: (id) => getFriendship(id).hearts,
      onBeatStart: (b) => {
        if (b.emote) this.app.spawnEmoteAt(b.speakerId, b.emote);
      },
      actions: [
        {
          label: choiceA.label,
          variant: "amber",
          onClick: () => {
            this.dialogue.close();
            void choiceA.run().catch((e: any) => this.toast(sanitizeText(e.message || "Action unavailable")));
          },
        },
        {
          label: choiceB.label,
          variant: "soft",
          onClick: () => {
            this.dialogue.close();
            void choiceB.run().catch((e: any) => this.toast(sanitizeText(e.message || "Action unavailable")));
          },
        },
      ],
    });
    return true;
  }

  handleBugSwat(): void {
    const dev = this.state?.journey?.tycoon?.developing;
    const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    if (dev && bugsRem > 0 && !dev.bugs?.fixing) {
      void this.runAction(
        () => this.worker.fixBugs(),
        "🐞 Swatted! Team armed Squash Bugs for today's sprint!",
      );
    } else {
      this.toast("🐞 Bug spotted! Open Projects to check build polish before shipping.");
      this.openDrawer("projects");
    }
  }

  private renderTopBar(clock: any, company: any, tycoon: any, hiredIds: string[]): void {
    const mins = Number(clock.minuteOfDay ?? 480);
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    const fans = Number(company?.reputation ?? 0);
    const rp = Number(tycoon?.researchPoints ?? 0);
    const cal = tycoon?.calendar;
    const season = (cal?.season ?? "spring") as SeasonId;
    const sIcon = SEASON_ICON[season] ?? "🌸";
    const wIcon = this.app.getWeather() === "rain" ? "🌧" : this.app.getWeather() === "sunny" ? "☀" : "🍃";
    const calShort = cal ? `${cal.seasonName} ${cal.dayOfSeason} · Y${cal.year}` : `Spring ${clock.day ?? 1}`;
    const sceneId = this.app.getScene();
    const tierTxt =
      sceneId === "town"
        ? "Coastal Lane"
        : sceneId === "shrine"
        ? "Shrine Hill"
        : sceneId === "expo"
        ? "Expo Pier"
        : this.app.getTier() === 2
        ? "Ocean Loft"
        : "Seaside Studio";

    this.topStatsEl.innerHTML = `
      <span class="hud-stat"><span class="lbl">Day</span><span class="val">${clock.day ?? 1}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="val">${sIcon} ${calShort}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="val">${wIcon} ${hh}:${mm}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">Cash</span><span class="val">${fmtMoney(company.cashCents ?? 0)}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">Fans</span><span class="val">★ ${fans}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">RP</span><span class="val">${rp}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">${tierTxt}</span></span>
    `;

    // Progressive single tutorial goal (FIXED: reads tycoon.history & bugs.count!)
    const dev = tycoon?.developing;
    const history: any[] = tycoon?.history ?? [];
    const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
    const ownedUpgrades = (tycoon?.upgrades ?? []).filter((u: any) => u.owned).length;

    const storyState = loadStoryState();
    const chapProg = getActiveChapterProgress(this.getStoryRuntimeContext(), storyState);
    this.chapterPillBtn.textContent = `📖 Ch. ${chapProg.chapter}`;
    this.chapterPillBtn.title = `${chapProg.title} — Click to open Kamakura Studio Chronicle (J)`;

    const needsFirstRecruit = hiredIds.length === 0;
    this.studioBtn.classList.toggle("onboard-pulse", needsFirstRecruit && !this.drawerOpen);

    let goal = `${chapProg.shortGoal} · Explore the veranda or open Studio!`;
    if (hiredIds.length === 0) {
      goal = "Open Studio → Team to recruit Mina & save the cedar pier!";
    } else if (!dev && history.length === 0) {
      goal = "Pitch & start Game #1 in Projects to win Haru & Aoi's blessing!";
    } else if (dev?.ready) {
      goal = bugsRem > 0
        ? `"${displayProductName(dev)}" is ready (${bugsRem} bugs left)—squash bugs or Ship Release!`
        : `"${displayProductName(dev)}" is ready—open Projects to launch & see critic reviews!`;
    } else if (dev) {
      goal = `Building "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d · D${dev.design} C${dev.tech} H${dev.hype}) — tune Day Plan or End Day!`;
    } else if (ownedUpgrades === 0 && (tycoon?.upgrades ?? []).some((u: any) => u.affordable)) {
      goal = "You can afford a Studio Upgrade! Open Studio → Studio to adopt Mikan the studio cat!";
    } else if (this.app.getTier() === 1) {
      goal = `${chapProg.shortGoal} (${history.length} shipped)`;
    }
    this.goalEl.textContent = goal;
  }

  private renderAvatarDock(hiredIds: string[]): void {
    const people: { id: string; name: string; img: string }[] = [
      { id: "founder", name: "Founder", img: staffPortrait("founder") },
    ];
    if (hiredIds.includes("mira")) people.push({ id: "mira", name: "Mina", img: staffPortrait("mira") });
    if (hiredIds.includes("theo")) people.push({ id: "theo", name: "Theo", img: staffPortrait("theo") });
    if (hiredIds.includes("creative")) people.push({ id: "creative", name: "Sora", img: staffPortrait("creative") });

    this.avatarDockEl.innerHTML = "";
    for (const p of people) {
      const card = document.createElement("button");
      card.className = "avatar-card";
      card.innerHTML = `<span class="avatar-status"></span><img src="${p.img}" alt="${p.name}" /><span class="name">${p.name}</span>`;
      card.addEventListener("click", () => {
        this.app.audio.playUiClick();
        this.app.focusActor(p.id);
        this.zoomBtn.textContent = "1.5× Close";
        if (p.id !== "founder") this.openCharacterDialogue(p.id);
      });
      this.avatarDockEl.appendChild(card);
    }
  }

  private renderDrawer(): void {
    if (!this.state) return;
    const journey = this.state.journey ?? {};
    const tycoon = journey.tycoon ?? {};
    const body = this.drawerBodyEl;
    body.innerHTML = "";

    if (this.activeTab === "projects") {
      this.renderProjectsTab(body, tycoon);
    } else if (this.activeTab === "team") {
      this.renderTeamTab(body, journey, tycoon);
    } else if (this.activeTab === "upgrades") {
      this.renderStudioTab(body, tycoon);
    } else {
      this.renderBoardTab(body, tycoon);
    }
  }

  private renderProjectsTab(body: HTMLElement, tycoon: any): void {
    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    const active = tycoon.developing;
    if (active) {
      const pct = Math.min(100, Math.round((active.devDays / Math.max(1, active.devDaysRequired)) * 100));
      const bugs = typeof active.bugs === "object" && active.bugs ? active.bugs : null;
      const bugsRem = bugs ? Number(bugs.count ?? 0) : 0;
      const curPlan = active.dayPlan?.stat ?? "even";
      const playtest = active.playtest;
      const playtestBand = playtest?.band as "high" | "mid" | "low" | null;
      const showForecast = Boolean(playtestBand && (this.playtestedIds.has(active.id) || playtestBand));
      const forecastText =
        playtestBand === "high"
          ? "High (8–10/10)"
          : playtestBand === "mid"
          ? "Mid (5–7/10)"
          : playtestBand === "low"
          ? "Low (1–4/10)"
          : "";
      const prodTitle = displayProductName(active);
      const isRenaming = this.renamingProductId === active.id;

      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="card-title">
          ${
            isRenaming
              ? `<div class="inline-rename-row" style="flex:1"><input type="text" id="inp-inline-rename" maxlength="40" value="${prodTitle.replace(/"/g, "&quot;")}" /><button type="button" class="icon-mini-btn" id="btn-save-rename">✓</button></div>`
              : `<span style="display:inline-flex;align-items:center;gap:5px">${prodTitle} <button type="button" class="icon-mini-btn" id="btn-edit-title" title="Rename build" style="padding:2px 5px;font-size:11px">✏️</button></span>`
          }
          <span class="badge">${active.devDays}/${active.devDaysRequired} days</span>
        </div>
        <div class="card-sub">${topicName(active.topicId, active.topicName)} · ${typeName(active.typeId, active.typeName)}${active.sequel?.isSequel ? " · Sequel" : ""}${active.publisher?.signed ? " · Published" : ""}</div>
        <div class="stat-chips">
          <span class="stat-chip">Design ${active.design ?? 0}</span>
          <span class="stat-chip">Code ${active.tech ?? 0}</span>
          <span class="stat-chip">Hype ${active.hype ?? 0}</span>
          ${bugsRem > 0 ? `<span class="badge danger">🐞 ${bugsRem} Bug${bugsRem === 1 ? "" : "s"}</span>` : `<span class="badge great">✓ Clean Build</span>`}
        </div>
        <div class="progress-bar"><span style="width:${pct}%"></span></div>
        ${
          showForecast && playtestBand && this.playtestedIds.has(active.id)
            ? `<div class="forecast-pill ${playtestBand}" id="playtest-forecast-pill"><span>Playtest Review Forecast</span><span>${forecastText}</span></div>`
            : ""
        }
      `;

      // Wire inline build title rename!
      const editTitleBtn = card.querySelector("#btn-edit-title");
      if (editTitleBtn) {
        editTitleBtn.addEventListener("click", () => {
          this.app.audio.playUiClick();
          this.renamingProductId = active.id;
          this.renderDrawer();
        });
      }
      const saveRenameBtn = card.querySelector("#btn-save-rename");
      const renameInput = card.querySelector<HTMLInputElement>("#inp-inline-rename");
      if (saveRenameBtn && renameInput) {
        const commitRename = () => {
          const v = renameInput.value.trim();
          if (v) saveCustomGameTitle(active.id, v);
          this.renamingProductId = null;
          this.refreshChrome();
          this.renderDrawer();
        };
        saveRenameBtn.addEventListener("click", commitRename);
        renameInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") commitRename();
          if (e.key === "Escape") {
            this.renamingProductId = null;
            this.renderDrawer();
          }
        });
      }

      // Daily Focus Plan 4-pill selector (Game Dev Tycoon phase steering!)
      const planLabel = document.createElement("div");
      planLabel.className = "section-label";
      planLabel.textContent = "Today's Focus Plan";
      card.appendChild(planLabel);

      const pillGroup = document.createElement("div");
      pillGroup.className = "pill-group";
      for (const opt of [
        { id: "even", label: "Balanced" },
        { id: "design", label: "Design" },
        { id: "tech", label: "Code" },
        { id: "hype", label: "Hype" },
      ]) {
        const b = document.createElement("button");
        b.className = `pill-opt ${curPlan === opt.id ? "active" : ""}`;
        b.textContent = opt.label;
        b.addEventListener("click", () => void this.runAction(() => this.worker.setDayPlan(opt.id), `Today's studio focus: ${opt.label}`));
        pillGroup.appendChild(b);
      }
      card.appendChild(pillGroup);

      // Tactical Dev Actions Grid (ALL wired to exact harness/src/tycoon.ts schemas!)
      const tactGrid = document.createElement("div");
      tactGrid.className = "btn-grid-2";

      if (bugs && (bugsRem > 0 || bugs.fixing)) {
        const bugBtn = document.createElement("button");
        bugBtn.className = "action-btn danger";
        bugBtn.textContent = bugs.fixing ? "Bug Pass Armed ✓" : `Squash Bugs (${bugsRem})`;
        bugBtn.disabled = Boolean(bugs.fixing);
        bugBtn.title = bugs.fixing ? "Tomorrow's work pass will squash bugs." : "Spend next work day clearing bugs for a cleaner review.";
        bugBtn.addEventListener("click", () =>
          void this.runAction(
            () => this.worker.fixBugs(),
            "Bug-squash pass scheduled! Team is hunting glitches.",
            () => this.app.burstBugSquash(),
          ),
        );
        tactGrid.appendChild(bugBtn);
      }

      if (playtest) {
        const alreadyRan = this.playtestedIds.has(active.id) && Boolean(playtestBand);
        const ptBtn = document.createElement("button");
        ptBtn.className = "action-btn soft";
        ptBtn.textContent = alreadyRan ? `Forecast: ${playtestBand?.toUpperCase()}` : playtest.enabled ? "Run Playtest" : "Playtest (Day 1+)";
        ptBtn.disabled = !playtest.enabled;
        ptBtn.title = playtest.enabled
          ? "Preview your likely critic review band before launch."
          : sanitizeText(playtest.reason || "Complete at least 1 dev day first.");
        ptBtn.addEventListener("click", () =>
          void this.runAction(
            () => this.worker.playtest(),
            `Playtest complete! Forecast: ${playtestBand === "high" ? "High (8–10)" : playtestBand === "mid" ? "Mid (5–7)" : "Low (1–4)"}`,
            () => {
              this.playtestedIds.add(active.id);
              this.renderDrawer();
            },
          ),
        );
        tactGrid.appendChild(ptBtn);
      }

      if (active.feature) {
        const ftBtn = document.createElement("button");
        ftBtn.className = "action-btn soft";
        const added = Boolean(active.feature.added);
        ftBtn.textContent = added ? "Side-Quest Added ✓" : "+Side-Quest (+1d, +10%)";
        ftBtn.disabled = added;
        ftBtn.title = added ? "Bonus Side-Quest DLC already added." : "Adds 1 build day and +10% launch demand (free).";
        ftBtn.addEventListener("click", () => void this.runAction(() => this.worker.addFeature(), "Added Bonus Side-Quest! (+10% launch demand)"));
        tactGrid.appendChild(ftBtn);
      }

      if (active.pressDemo) {
        const shown = Boolean(active.pressDemo.shown);
        const cost = Number(active.pressDemo.costCents ?? 3000);
        const canAfford = cashCents >= cost;
        const pdBtn = document.createElement("button");
        pdBtn.className = "action-btn soft";
        pdBtn.textContent = shown ? "Press Demo Shown ✓" : `Press Demo (${fmtMoney(cost)})`;
        pdBtn.disabled = shown || !canAfford;
        pdBtn.title = shown ? "Already previewed for press." : canAfford ? "Show early build to press for +4 Fans." : `Need ${fmtMoney(cost)} cash.`;
        pdBtn.addEventListener("click", () => void this.runAction(() => this.worker.showPressDemo(), "Press Demo impressed reviewers! (+4 Fans)"));
        tactGrid.appendChild(pdBtn);
      }

      if (active.crunch) {
        const st = active.crunch.state as "idle" | "armed" | "resting";
        const crBtn = document.createElement("button");
        crBtn.className = "action-btn soft";
        crBtn.textContent = st === "armed" ? "Sprint Armed ✓" : st === "resting" ? "Resting Tomorrow" : "Focus Sprint";
        crBtn.disabled = st !== "idle";
        crBtn.title = st === "idle" ? "Push an extra craft burst on the next dev day (+1 bug risk, then 1 rest day)." : st === "armed" ? "Focus sprint armed for next dev day." : "Team is recovering from a sprint.";
        crBtn.addEventListener("click", () => void this.runAction(() => this.worker.crunch(), "Evening sprint armed—extra craft points today!"));
        tactGrid.appendChild(crBtn);
      }

      if (active.publisher) {
        const signed = Boolean(active.publisher.signed);
        const pubBtn = document.createElement("button");
        pubBtn.className = "action-btn soft";
        pubBtn.textContent = signed ? "Publisher Signed ✓" : `Publisher (+${fmtMoney(active.publisher.advanceCents)})`;
        pubBtn.disabled = signed;
        pubBtn.title = signed
          ? `Indie Collective takes ${active.publisher.cutPercent}% of sales.`
          : `Receive +${fmtMoney(active.publisher.advanceCents)} advance cash now (${active.publisher.cutPercent}% launch sales cut).`;
        pubBtn.addEventListener("click", () =>
          void this.runAction(
            () => this.worker.signPublisher(),
            `Signed with Indie Collective! (+${fmtMoney(active.publisher.advanceCents)} advance)`,
            () => this.app.audio.playCoin(),
          ),
        );
        tactGrid.appendChild(pubBtn);
      }

      if (active.researchSpike) {
        const rs = active.researchSpike;
        const rsBtn = document.createElement("button");
        rsBtn.className = "action-btn soft";
        rsBtn.id = "btn-research-spike";
        rsBtn.textContent = rs.used
          ? `Spike (+${rs.points} RP ✓)`
          : rs.pending
          ? "Research Spike Armed ✓"
          : "Research Spike (+RP)";
        rsBtn.disabled = !rs.enabled || rs.pending || rs.used;
        rsBtn.title = sanitizeText(rs.reason || "Convert next dev day's personal craft into Research Points.");
        rsBtn.addEventListener("click", () =>
          void this.runAction(() => this.worker.researchSpike(), "Research Spike armed! Tomorrow's craft converts to RP."),
        );
        tactGrid.appendChild(rsBtn);
      }

      if (active.slip) {
        const sl = active.slip;
        const slBtn = document.createElement("button");
        slBtn.className = "action-btn soft";
        slBtn.textContent = sl.pending ? "Day Held ✓" : "Hold Day (+1d Buffer)";
        slBtn.disabled = !sl.enabled || sl.pending;
        slBtn.title = sanitizeText(sl.reason || "Pause crafting tomorrow to keep cash/schedule flexible.");
        slBtn.addEventListener("click", () =>
          void this.runAction(() => this.worker.slipDay(), "Held tomorrow's dev day."),
        );
        tactGrid.appendChild(slBtn);
      }

      if (active.pivot && !active.pivot.used) {
        const pv = active.pivot;
        const pvBtn = document.createElement("button");
        pvBtn.className = "action-btn soft";
        pvBtn.id = "btn-toggle-pivot";
        pvBtn.textContent = this.pivotOpen ? "Hide Pivot" : "Creative Pivot";
        pvBtn.disabled = !pv.enabled;
        pvBtn.title = sanitizeText(pv.reason || "Change Theme or Genre mid-build once if playtest looks rough.");
        pvBtn.addEventListener("click", () => {
          this.app.audio.playUiClick();
          this.pivotOpen = !this.pivotOpen;
          this.renderDrawer();
        });
        tactGrid.appendChild(pvBtn);
      }

      if (active.earlyAccess && !active.ready) {
        const ea = active.earlyAccess;
        const eaBtn = document.createElement("button");
        eaBtn.className = "action-btn soft";
        eaBtn.textContent = ea.enabled ? `Early Access (-${ea.penalty}★)` : "Early Access";
        eaBtn.disabled = !ea.enabled;
        eaBtn.title = ea.enabled
          ? `Ship ${ea.daysLeft}d early for immediate cash (-${ea.penalty} review score penalty).`
          : sanitizeText(ea.reason || "Work at least 1 day before shipping Early Access.");
        eaBtn.addEventListener("click", () => void this.handleEarlyAccess(active.id));
        tactGrid.appendChild(eaBtn);
      }

      if (tactGrid.children.length > 0) card.appendChild(tactGrid);

      // Optional inline Creative Pivot panel
      if (this.pivotOpen && active.pivot?.enabled) {
        const pvTopics = (active.pivot.options?.topics ?? []).filter((t: any) => t.unlocked !== false);
        const pvTypes = (active.pivot.options?.types ?? []).filter((t: any) => t.unlocked !== false);
        const pvBox = document.createElement("div");
        pvBox.className = "card";
        pvBox.style.background = "#f5ebda";
        pvBox.innerHTML = `
          <div class="card-title"><span>Pivot Theme / Genre (Once)</span></div>
          <div class="field-grid-2">
            <div class="field-row"><label>New Theme</label><select id="sel-pivot-topic">${pvTopics.map((t: any) => `<option value="${t.id}" ${t.id === active.topicId ? "selected" : ""}>${topicName(t.id, t.name)}</option>`).join("")}</select></div>
            <div class="field-row"><label>New Genre</label><select id="sel-pivot-type">${pvTypes.map((t: any) => `<option value="${t.id}" ${t.id === active.typeId ? "selected" : ""}>${typeName(t.id, t.name)}</option>`).join("")}</select></div>
          </div>
          <button class="action-btn amber" id="btn-confirm-pivot">Confirm Creative Pivot</button>
        `;
        pvBox.querySelector("#btn-confirm-pivot")!.addEventListener("click", () => {
          const nt = (pvBox.querySelector("#sel-pivot-topic") as HTMLSelectElement).value;
          const ng = (pvBox.querySelector("#sel-pivot-type") as HTMLSelectElement).value;
          this.pivotOpen = false;
          void this.runAction(() => this.worker.pivot(nt, ng), `Pivoted build to ${topicName(nt)} ${typeName(ng)}!`);
        });
        card.appendChild(pvBox);
      }

      if (active.ready) {
        const btn = document.createElement("button");
        btn.className = "action-btn amber";
        btn.id = "btn-ship-release";
        btn.textContent = "🚀 Ship Release & View Critic Reviews!";
        btn.addEventListener("click", () => void this.handleRelease(active.id));
        card.appendChild(btn);
      } else {
        const btn = document.createElement("button");
        btn.className = "action-btn";
        btn.textContent = "Work & End Day";
        btn.addEventListener("click", () => void this.handleEndDay());
        card.appendChild(btn);
      }

      if (active.cancel?.enabled) {
        const cancelBtn = document.createElement("button");
        cancelBtn.className = "action-btn soft compact";
        cancelBtn.style.alignSelf = "flex-end";
        cancelBtn.textContent = this.confirmCancelBuild ? "Confirm Cancel Build?" : "Cancel Build";
        cancelBtn.addEventListener("click", () => {
          if (!this.confirmCancelBuild) {
            this.confirmCancelBuild = true;
            this.renderDrawer();
            return;
          }
          this.confirmCancelBuild = false;
          void this.runAction(() => this.worker.cancelBuild(), "Shelved current prototype.");
        });
        card.appendChild(cancelBtn);
      }
      body.appendChild(card);
    } else {
      // Pre-Production Game Pitch Card
      const topics: any[] = (tycoon.topics ?? []).filter((t: any) => t.unlocked !== false);
      const types: any[] = (tycoon.types ?? []).filter((t: any) => t.unlocked !== false);
      if (topics.length && !topics.some((t) => t.id === this.selectedTopic)) this.selectedTopic = topics[0].id;
      if (types.length && !types.some((t) => t.id === this.selectedType)) this.selectedType = types[0].id;
      if (!this.customTitle) this.customTitle = generateCozyGameTitle(this.selectedTopic, this.selectedType);

      // Look up DISCOVERED Combo Fit + Field Note Rumors + Seasonal Trend + Rival Clash!
      const discoveredKey = `${this.selectedTopic}:${this.selectedType}`;
      const shippedHistory: any[] = tycoon.history ?? [];
      const discoveredByKey = new Map<string, string>();
      for (const p of shippedHistory) {
        if (p.fit) discoveredByKey.set(`${p.topicId}:${p.typeId}`, p.fit);
      }
      const rumoredSet = getRumoredCombos();
      const favoredIds = new Set<string>((tycoon.calendar?.favoredTopics ?? []).map((ft: any) => ft.id));
      const rivalTopicId: string | null = tycoon.rival?.topicId ?? null;

      const discoveredFit = discoveredByKey.get(discoveredKey) ?? null;
      const isRumored = !discoveredFit && rumoredSet.has(discoveredKey);
      const isFavored = favoredIds.has(this.selectedTopic);
      const isRivalTopic = rivalTopicId === this.selectedTopic;

      let fitBadge = `<span class="badge">New Combo — Discover on Launch</span>`;
      if (discoveredFit === "great") fitBadge = `<span class="badge great">★ Discovered Great Combo!</span>`;
      else if (discoveredFit === "good") fitBadge = `<span class="badge">✓ Good Fit</span>`;
      else if (discoveredFit === "okay") fitBadge = `<span class="badge amber">Okay Fit</span>`;
      else if (discoveredFit === "bad") fitBadge = `<span class="badge danger">Tough Match</span>`;
      else if (isRumored) fitBadge = `<span class="badge rumor">💡 Rumored Great Fit! (Field Note)</span>`;

      const sizes: any[] = tycoon.sizeOptions ?? [{ id: "catalog", label: "Standard" }, { id: "short", label: "Mini (-1d)" }, { id: "long", label: "Epic (+1d)" }];
      const focuses: any[] = tycoon.focusOptions ?? [{ id: "balanced", label: "Balanced" }, { id: "design", label: "Design" }, { id: "tech", label: "Code" }, { id: "hype", label: "Hype" }];
      const audiences: any[] = tycoon.audienceOptions ?? [{ id: "everyone", label: "Everyone" }, { id: "regulars", label: "Series Fans" }, { id: "newcomers", label: "New Players" }];
      const prices: any[] = tycoon.priceSteps ?? [{ percent: 80, label: "-20% Indie" }, { percent: 100, label: "Standard" }, { percent: 120, label: "+20% Deluxe" }];
      const mktOpts: any[] = tycoon.marketingOptions ?? [{ id: "none", label: "Word of Mouth", costCents: 0, enabled: true }];
      const engineOwned = Boolean(tycoon.engine?.owned);

      const selTypeObj = types.find((t) => t.id === this.selectedType) ?? types[0];
      const baseDays = Number(selTypeObj?.devDays ?? 3);
      const estDays = Math.max(2, baseDays + (this.selectedSize === "short" ? -1 : this.selectedSize === "long" ? 1 : 0));
      const teamCount = 1 + (this.state?.employees?.length ?? 0);

      const pitchBoxUrl = renderBoxArtDataUrl({
        topicId: this.selectedTopic,
        typeId: this.selectedType,
        title: this.customTitle,
      });

      const topicChipsHtml = topics
        .map((t) => {
          const active = t.id === this.selectedTopic;
          const trendTag = favoredIds.has(t.id) ? `<span class="chip-tag trend" title="Season Trend +20%">🔥</span>` : "";
          const rivalTag = rivalTopicId === t.id ? `<span class="chip-tag rival" title="Rival Clash -10%">⚠</span>` : "";
          const hasRumor = types.some((g) => !discoveredByKey.has(`${t.id}:${g.id}`) && rumoredSet.has(`${t.id}:${g.id}`));
          const rumorTag = hasRumor ? `<span class="chip-tag rumor" title="Field Note Rumor">💡</span>` : "";
          return `<button type="button" class="pitch-chip ${active ? "selected" : ""}" data-topic="${t.id}">
            <span class="chip-ico">${topicIcon(t.id)}</span>
            <span class="chip-lbl">${topicName(t.id, t.name)}</span>
            ${trendTag}${rivalTag}${rumorTag}
          </button>`;
        })
        .join("");

      const typeChipsHtml = types
        .map((g) => {
          const active = g.id === this.selectedType;
          const pairKey = `${this.selectedTopic}:${g.id}`;
          const knownFit = discoveredByKey.get(pairKey);
          const pairRumored = !knownFit && rumoredSet.has(pairKey);
          const fitTag =
            knownFit === "great"
              ? `<span class="chip-tag great" title="Discovered Great Fit">★</span>`
              : pairRumored
              ? `<span class="chip-tag rumor" title="Rumored Great Fit">💡</span>`
              : "";
          return `<button type="button" class="pitch-chip ${active ? "selected" : ""}" data-type="${g.id}">
            <span class="chip-ico">${typeIcon(g.id)}</span>
            <span class="chip-lbl">${typeName(g.id, g.name)}</span>
            <span class="chip-days">${g.devDays}d</span>
            ${fitTag}
          </button>`;
        })
        .join("");

      const card = document.createElement("div");
      card.className = "card pitch-card";
      card.innerHTML = `
        <div class="card-title"><span>Pitch Next Indie Game</span><span class="badge amber">Pre-Production</span></div>
        <div class="pitch-header-row">
          <span class="box-art-wrap"><img class="box-art-img" id="pitch-box-preview" src="${pitchBoxUrl}" alt="Game Box Art" /></span>
          <div class="field-row" style="flex:1">
            <label for="inp-game-title">Game Title</label>
            <div class="title-input-wrap">
              <input type="text" id="inp-game-title" maxlength="40" value="${this.customTitle.replace(/"/g, "&quot;")}" placeholder="Name your game…" />
              <button type="button" class="icon-mini-btn" id="btn-roll-title" title="Generate cozy Japanese indie title">🎲</button>
            </div>
            <div class="pitch-rhythm-strip">
              <span>⏱ ${estDays}d Build</span>
              <span>👥 ${teamCount} Dev${teamCount === 1 ? "" : "s"}</span>
              <span>${isFavored ? "🔥 +20% Trend" : isRivalTopic ? "⚠ -10% Rival" : "🌊 Cozy Indie"}</span>
            </div>
          </div>
        </div>
        <div class="field-row">
          <label>Theme <span style="opacity:0.7;font-weight:500">(🔥 Trend +20% · ⚠ Rival -10% · 💡 Rumor)</span></label>
          <div class="pitch-chip-grid" id="pitch-topic-chips">${topicChipsHtml}</div>
        </div>
        <div class="field-row">
          <label>Genre <span style="opacity:0.7;font-weight:500">(★ Discovered Great · 💡 Field Note Hint)</span></label>
          <div class="pitch-chip-grid" id="pitch-type-chips">${typeChipsHtml}</div>
        </div>
        <div class="btn-row-wrap">
          ${fitBadge}
          ${isFavored ? `<span class="badge great">🔥 Season Trend +20%</span>` : ""}
          ${isRivalTopic ? `<span class="badge danger">⚠ Rival Clash (-10%)</span>` : ""}
        </div>
        <div class="field-grid-2">
          <div class="field-row">
            <label for="sel-size">Scope</label>
            <select id="sel-size">${sizes.map((s) => `<option value="${s.id}" ${s.id === this.selectedSize ? "selected" : ""}>${s.label}</option>`).join("")}</select>
          </div>
          <div class="field-row">
            <label for="sel-focus">Craft Focus</label>
            <select id="sel-focus">${focuses.map((f) => `<option value="${f.id}" ${f.id === this.selectedFocus ? "selected" : ""}>${f.label}</option>`).join("")}</select>
          </div>
          <div class="field-row">
            <label for="sel-audience">Audience</label>
            <select id="sel-audience">${audiences.map((a) => `<option value="${a.id}" ${a.id === this.selectedAudience ? "selected" : ""}>${a.label}</option>`).join("")}</select>
          </div>
          <div class="field-row">
            <label for="sel-price">Launch Price</label>
            <select id="sel-price">${prices.map((p) => `<option value="${p.percent}" ${Number(p.percent) === this.selectedPrice ? "selected" : ""}>${p.label}</option>`).join("")}</select>
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field-row">
            <label for="sel-mkt">Launch Promo</label>
            <select id="sel-mkt">${mktOpts.map((m) => `<option value="${m.id}" ${m.id === this.selectedMarketing ? "selected" : ""} ${m.enabled === false ? "disabled" : ""}>${m.label}${m.costCents ? ` (${fmtMoney(m.costCents)})` : ""}</option>`).join("")}</select>
          </div>
          <div class="field-row">
            <label for="sel-engine">Game Engine</label>
            <select id="sel-engine">
              <option value="" ${this.selectedEngine === "" ? "selected" : ""}>Hand-Rolled</option>
              ${engineOwned ? `<option value="${tycoon.engine.id}" ${this.selectedEngine === tycoon.engine.id ? "selected" : ""}>Kuma2D (+1 Score)</option>` : `<option value="" disabled>Kuma2D (Unlock in Studio)</option>`}
            </select>
          </div>
        </div>
      `;

      const titleInput = card.querySelector<HTMLInputElement>("#inp-game-title")!;
      const previewImg = card.querySelector<HTMLImageElement>("#pitch-box-preview");
      const updatePitchArt = () => {
        if (!previewImg) return;
        previewImg.src = renderBoxArtDataUrl({
          topicId: this.selectedTopic,
          typeId: this.selectedType,
          title: this.customTitle || "Untitled",
        });
      };
      titleInput.addEventListener("input", () => {
        this.customTitle = titleInput.value;
        updatePitchArt();
      });
      card.querySelector("#btn-roll-title")!.addEventListener("click", () => {
        this.app.audio.playUiClick();
        this.customTitle = generateCozyGameTitle(this.selectedTopic, this.selectedType);
        titleInput.value = this.customTitle;
        updatePitchArt();
      });
      card.querySelectorAll<HTMLButtonElement>("#pitch-topic-chips .pitch-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.app.audio.playUiClick();
          this.selectedTopic = btn.dataset.topic || this.selectedTopic;
          this.customTitle = generateCozyGameTitle(this.selectedTopic, this.selectedType);
          this.renderDrawer();
        });
      });
      card.querySelectorAll<HTMLButtonElement>("#pitch-type-chips .pitch-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.app.audio.playUiClick();
          this.selectedType = btn.dataset.type || this.selectedType;
          this.customTitle = generateCozyGameTitle(this.selectedTopic, this.selectedType);
          this.renderDrawer();
        });
      });
      card.querySelector<HTMLSelectElement>("#sel-size")!.addEventListener("change", (e) => {
        this.selectedSize = (e.target as HTMLSelectElement).value;
        this.renderDrawer();
      });

      const startBtn = document.createElement("button");
      startBtn.className = shippedHistory.length === 0 ? "action-btn onboard-pulse" : "action-btn";
      startBtn.id = "btn-start-dev";
      startBtn.textContent = "Start Development";
      startBtn.addEventListener("click", async () => {
        this.app.audio.playUiClick();
        this.selectedSize = (card.querySelector("#sel-size") as HTMLSelectElement).value;
        this.selectedFocus = (card.querySelector("#sel-focus") as HTMLSelectElement).value;
        this.selectedAudience = (card.querySelector("#sel-audience") as HTMLSelectElement).value;
        this.selectedPrice = Number((card.querySelector("#sel-price") as HTMLSelectElement).value || 100);
        this.selectedMarketing = (card.querySelector("#sel-mkt") as HTMLSelectElement).value;
        this.selectedEngine = (card.querySelector("#sel-engine") as HTMLSelectElement).value;
        const chosenTitle = titleInput.value.trim() || generateCozyGameTitle(this.selectedTopic, this.selectedType);
        const staffIds = ["founder", ...(this.state.employees ?? []).map((e: any) => e.id)];
        try {
          await this.worker.startProject({
            topicId: this.selectedTopic,
            typeId: this.selectedType,
            staffIds,
            size: this.selectedSize,
            focus: this.selectedFocus,
            audience: this.selectedAudience,
            pricePercent: this.selectedPrice,
            marketing: this.selectedMarketing,
            engine: this.selectedEngine || undefined,
          });
          const boot = await this.worker.bootstrap();
          const newId = boot?.journey?.tycoon?.developing?.id;
          if (newId) saveCustomGameTitle(newId, chosenTitle);
          this.customTitle = "";
          await this.syncFromBootstrap(boot);
          this.app.spawnWorkBubblesNow();
          this.toast(`Development started on "${chosenTitle}"!`);
        } catch (e: any) {
          this.toast(sanitizeText(e.message || "Could not start game build"));
        }
      });
      card.appendChild(startBtn);
      body.appendChild(card);
    }

    // Combo Discovery Almanac (collapsible — strictly shows combos discovered by shipping games!)
    const discoveredMap = new Map<string, { topicId: string; typeId: string; fit: string }>();
    for (const p of (tycoon.history ?? []) as any[]) {
      const k = `${p.topicId}:${p.typeId}`;
      if (!discoveredMap.has(k) && p.fit) {
        discoveredMap.set(k, { topicId: p.topicId, typeId: p.typeId, fit: p.fit });
      }
    }
    const discoveredFits = [...discoveredMap.values()];
    const alm = document.createElement("details");
    alm.className = "almanac-card";
    alm.id = "combo-almanac";
    const fitBadgeCls = (f: string) => (f === "great" ? "great" : f === "bad" ? "danger" : f === "okay" ? "amber" : "");
    alm.innerHTML = `
      <summary><span>📖 Combo Discovery Almanac</span><span class="badge">${discoveredFits.length} / 60 Found</span></summary>
      <div class="almanac-list">
        ${
          discoveredFits.length === 0
            ? `<div class="card-sub">Ship games to discover Theme × Genre synergies (Great / Good / Okay / Tough) and hunt for 10/10 hits!</div>`
            : discoveredFits
                .map(
                  (f) =>
                    `<span class="badge ${fitBadgeCls(f.fit)}">${topicName(f.topicId)} × ${typeName(f.typeId)}: ${f.fit}</span>`,
                )
                .join("")
        }
      </div>
    `;
    body.appendChild(alm);

    // Hall of Fame & 10x6 Combo Matrix Showcase launcher
    const trophyBtn = document.createElement("button");
    trophyBtn.className = "action-btn soft";
    trophyBtn.id = "btn-open-trophy-hall";
    trophyBtn.textContent = `🏆 Studio Hall of Fame & 10×6 Combo Matrix (${discoveredFits.length}/60)`;
    trophyBtn.addEventListener("click", () => {
      this.toggleDrawer(false);
      this.modals.showTrophyHall(
        this.studioName,
        tycoon,
        this.state?.journey?.company ?? {},
        undefined,
        (prod) => this.openCrtPlaytest(prod),
        (prod) => this.openAwardsCeremony(prod),
      );
    });
    body.appendChild(trophyBtn);

    // Released Games Shelf (FIXED: reads tycoon.history!)
    const shipped: any[] = tycoon.history ?? [];
    if (shipped.length > 0) {
      const hdr = document.createElement("div");
      hdr.className = "section-label";
      hdr.textContent = `Released Games Shelf (${shipped.length})`;
      body.appendChild(hdr);

      for (const prod of shipped.slice(0, 8)) {
        const pCard = document.createElement("div");
        pCard.className = "card";
        const origName = displayProductName(prod);
        const baseScore = Number(prod.review?.score ?? 0);
        const patched = Boolean(prod.patch?.applied);
        const score = baseScore ? `${baseScore}/10` : "Released";
        const scoreCls = baseScore >= 8 ? "great" : "amber";
        const salesTxt =
          prod.status === "released"
            ? `Selling Day ${prod.salesDays}/${prod.salesDaysTotal}`
            : "Sales Complete";

        const boxUrl = renderBoxArtDataUrl({
          topicId: prod.topicId,
          typeId: prod.typeId,
          title: origName,
          score: baseScore,
          isSequel: Boolean(prod.sequel?.isSequel),
        });
        const sDays = Math.max(1, Number(prod.salesDays ?? 1));
        const sTot = Math.max(1, Number(prod.salesDaysTotal ?? 4));
        const sparkBars = [8, 13, 10, 6]
          .slice(0, sTot)
          .map((h, i) => `<span style="height:${i < sDays ? h : 3}px;opacity:${i < sDays ? 1 : 0.3}"></span>`)
          .join("");

        const fanQuote = buildKamakuraFanPosts(prod)[0] ?? "";
        pCard.innerHTML = `
          <div class="shelf-card-row">
            <span class="box-art-wrap ${isGoldBoxArt(baseScore) ? "gold-foil" : ""}">
              <img class="box-art-img" src="${boxUrl}" alt="${origName}" />
            </span>
            <div style="flex:1;display:flex;flex-direction:column;gap:5px">
              <div class="card-title">
                <span>${origName}</span>
                <span class="badge ${scoreCls}">★ ${score}</span>
              </div>
              <div class="card-sub">${topicName(prod.topicId, prod.topicName)} ${typeName(prod.typeId, prod.typeName)} · ${salesTxt}</div>
              <div class="stat-chips" style="align-items:center">
                <span class="mini-spark" title="4-day launch sales curve">${sparkBars}</span>
                <span class="stat-chip">Sales ${fmtMoney(prod.salesCents ?? 0)}</span>
                <span class="stat-chip">+${prod.fans ?? 0} Fans</span>
                ${prod.fit ? `<span class="stat-chip">Fit: ${prod.fit}</span>` : ""}
                ${patched ? `<span class="badge great">Patched (+1 sales)</span>` : ""}
              </div>
              ${fanQuote ? `<div class="card-sub" style="font-style:italic;margin:0">💬 ${fanQuote}</div>` : ""}
            </div>
          </div>
        `;

        // Post-launch lifecycle actions (ALL wired to exact harness/src/tycoon.ts schemas!)
        const actionsRow = document.createElement("div");
        actionsRow.className = "btn-row-wrap";

        const addPostBtn = (label: string, enabled: boolean, reason: string, fn: () => Promise<any>, msg: string) => {
          const b = document.createElement("button");
          b.className = "action-btn soft compact";
          b.textContent = label;
          b.disabled = !enabled;
          if (reason) b.title = sanitizeText(reason);
          b.addEventListener("click", () => void this.runAction(fn, msg));
          actionsRow.appendChild(b);
        };

        if (prod.patch && !prod.patch.applied && prod.status === "released") {
          const atMax = baseScore >= 10;
          addPostBtn(
            atMax ? "Patch (10/10 Max)" : `Patch (${fmtMoney(prod.patch.costCents)})`,
            !atMax && Boolean(prod.patch.enabled),
            atMax ? "Already a 10/10 masterpiece!" : prod.patch.reason || `Spend ${fmtMoney(prod.patch.costCents)} for +1 sales score on remaining days.`,
            () => this.worker.patch(prod.id),
            "Shipped day-one quality patch! (+1 sales score on remaining days)",
          );
        }
        if (prod.trailer && !prod.trailer.made && prod.status === "released") {
          const cost = Number(prod.trailer.costCents ?? 2500);
          const ok = cashCents >= cost;
          addPostBtn(
            `Trailer (${fmtMoney(cost)})`,
            ok,
            ok ? `Cut launch gameplay trailer (+${prod.trailer.fans ?? 6} Fans).` : `Need ${fmtMoney(cost)} cash.`,
            () => this.worker.makeTrailer(prod.id),
            "Released launch gameplay trailer! (+6 Fans)",
          );
        }
        if (prod.salePrice && prod.salePrice.enabled && !prod.salePrice.used && prod.status === "released") {
          const nextPct = Number(prod.salePrice.currentPercent) === 80 ? 120 : 80;
          const lbl = nextPct === 80 ? "Flash Sale (−20%)" : "Deluxe Price (+20%)";
          addPostBtn(
            lbl,
            true,
            nextPct === 80 ? "Cut price 20% for +20% unit volume on remaining sales days." : "Raise price 20% for higher revenue per copy.",
            () => this.worker.salePrice(prod.id, nextPct),
            `Updated launch pricing (${nextPct === 80 ? "−20% Flash Sale" : "+20% Deluxe"})!`,
          );
        }
        if (prod.diary && !prod.diary.written && prod.status === "complete") {
          const cost = Number(prod.diary.costCents ?? 1500);
          const ok = cashCents >= cost;
          addPostBtn(
            `Dev Diary (${fmtMoney(cost)})`,
            ok,
            ok ? `Publish studio post-mortem (+${prod.diary.fans ?? 1} Fan).` : `Need ${fmtMoney(cost)} cash.`,
            () => this.worker.writeDiary(prod.id),
            "Published behind-the-scenes dev diary! (+1 Fan)",
          );
        }
        if (prod.port && prod.port.phase === "" && prod.status === "complete") {
          addPostBtn(
            `Handheld Port (${fmtMoney(prod.port.costCents)})`,
            Boolean(prod.port.enabled),
            prod.port.reason || "Ship handheld console port for an extra sales day.",
            () => this.worker.port(prod.id),
            "Launched Handheld Console Port!",
          );
        }
        if (prod.localization && prod.localization.phase === "" && prod.status === "complete") {
          addPostBtn(
            `Localize (${fmtMoney(prod.localization.costCents)})`,
            Boolean(prod.localization.enabled),
            prod.localization.reason || "Ship Global EN + JP Edition.",
            () => this.worker.localize(prod.id),
            "Shipped Global EN + JP Edition!",
          );
        }
        if (prod.award && !prod.award.entered && prod.status === "complete") {
          const awBtn = document.createElement("button");
          awBtn.className = "action-btn amber compact";
          awBtn.textContent = `🏆 Enter Awards (${fmtMoney(prod.award.costCents)})`;
          awBtn.disabled = !prod.award.enabled;
          awBtn.title = sanitizeText(prod.award.reason || "Enter Kamakura Golden Cartridge Awards for bonus fans & trophy!");
          awBtn.addEventListener("click", () =>
            void this.runAction(
              () => this.worker.award(prod.id),
              "Entered Kamakura Golden Cartridge Awards!",
              () => this.openAwardsCeremony(prod),
            ),
          );
          actionsRow.appendChild(awBtn);
        }
        if (prod.sequel && prod.sequel.enabled && !tycoon.developing) {
          const seqBtn = document.createElement("button");
          seqBtn.className = "action-btn soft compact";
          seqBtn.textContent = "Start Sequel";
          seqBtn.title = "Start a sequel (-1 build day, +1 score if original scored 6+).";
          seqBtn.addEventListener("click", async () => {
            this.app.audio.playUiClick();
            const seqTitle = origName.endsWith(" II") ? `${origName.slice(0, -3)} III` : `${origName} II`;
            try {
              await this.worker.sequel(prod.id);
              const boot = await this.worker.bootstrap();
              const newId = boot?.journey?.tycoon?.developing?.id;
              if (newId) saveCustomGameTitle(newId, seqTitle);
              await this.syncFromBootstrap(boot);
              this.app.spawnWorkBubblesNow();
              this.toast(`Started sequel "${seqTitle}"! (Click ✏️ to rename anytime)`);
            } catch (e: any) {
              this.toast(sanitizeText(e.message || "Could not start sequel"));
            }
          });
          actionsRow.appendChild(seqBtn);
        }
        if (tycoon.catalog && prod.status === "complete") {
          const isListed = tycoon.catalog.productId === prod.id;
          if (isListed) {
            const b = document.createElement("button");
            b.className = "action-btn soft compact";
            b.textContent = `Back-Catalog (${fmtMoney(tycoon.catalog.checkCents)}/season) ×`;
            b.title = "Remove from seasonal back-catalog shelf.";
            b.addEventListener("click", () => void this.runAction(() => this.worker.delistCatalog(), "Removed from back-catalog shelf."));
            actionsRow.appendChild(b);
          } else if (tycoon.catalog.list?.enabled && !tycoon.catalog.productId) {
            addPostBtn(
              "List Back-Catalog",
              true,
              "Earn passive royalties every season payday based on review score.",
              () => this.worker.listCatalog(prod.id),
              `Listed "${origName}" in your seasonal Back-Catalog!`,
            );
          }
        }

        // Playable 16-bit Retro CRT preview + Critic Review replay!
        const crtBtn = document.createElement("button");
        crtBtn.className = "action-btn amber compact";
        crtBtn.textContent = "▶ Play on CRT";
        crtBtn.title = "Boot this cartridge on the 16-bit Kamakura CRT playtest monitor!";
        crtBtn.addEventListener("click", () => {
          this.app.audio.playUiClick();
          this.openCrtPlaytest(prod);
        });
        actionsRow.appendChild(crtBtn);

        if (prod.review) {
          const revBtn = document.createElement("button");
          revBtn.className = "action-btn soft compact";
          revBtn.textContent = "Reviews";
          revBtn.addEventListener("click", () => {
            this.app.audio.playUiClick();
            this.modals.showReviewCeremony(prod);
          });
          actionsRow.appendChild(revBtn);
        }

        if (actionsRow.children.length > 0) pCard.appendChild(actionsRow);
        body.appendChild(pCard);
      }
    }
  }

  private renderTeamTab(body: HTMLElement, journey: any, tycoon: any): void {
    const staffList: any[] = tycoon.staff ?? [];
    const candidates: any[] = journey.candidates ?? [];

    const hiredSection = document.createElement("div");
    hiredSection.className = "section-label";
    hiredSection.textContent = "Kamakura Studio Roster";
    body.appendChild(hiredSection);

    for (const s of staffList.filter((st: any) => st.hired)) {
      const card = document.createElement("div");
      card.className = "card";
      const hearts = s.id === "founder" ? "" : "♥".repeat(getFriendship(s.id).hearts) + "♡".repeat(5 - getFriendship(s.id).hearts);
      card.innerHTML = `
        <div class="staff-row">
          <img src="${staffPortrait(s.id)}" alt="${staffName(s.id, s.name)}" />
          <div style="flex:1">
            <div class="card-title">
              <span>${staffName(s.id, s.name)}</span>
              ${hearts ? `<span class="hearts-row">${hearts}</span>` : `<span class="badge">Director</span>`}
            </div>
            <div class="card-sub">${staffRole(s.id)}</div>
            <div class="stat-chips" style="margin-top:4px">
              <span class="stat-chip">Des ${s.design}</span>
              <span class="stat-chip">Code ${s.tech}</span>
              <span class="stat-chip">Hype ${s.hype}</span>
            </div>
          </div>
        </div>
      `;

      const row = document.createElement("div");
      row.className = "btn-row-wrap";
      if (s.id !== "founder") {
        const talkBtn = document.createElement("button");
        talkBtn.className = "action-btn soft compact";
        talkBtn.textContent = "Talk";
        talkBtn.addEventListener("click", () => this.openCharacterDialogue(s.id));
        row.appendChild(talkBtn);
      }

      // Training buttons (+Design / +Code / +Hype)
      for (const stat of ["design", "tech", "hype"] as const) {
        const offer = s.training?.[stat];
        if (!offer) continue;
        const lbl = stat === "tech" ? "Code" : stat === "design" ? "Design" : "Hype";
        const tb = document.createElement("button");
        tb.className = "action-btn soft compact";
        tb.textContent = `+${lbl} (${fmtMoney(offer.costCents)})`;
        tb.disabled = !offer.enabled;
        tb.title = sanitizeText(offer.reason || `Train ${lbl}`);
        tb.addEventListener("click", () =>
          void this.runAction(() => this.worker.train(s.id, stat), `${staffName(s.id)} trained +1 ${lbl}!`),
        );
        row.appendChild(tb);
      }

      // Team Pace, Raise, and Profit Share levers (for hired teammates!)
      if (s.id !== "founder") {
        if (s.pace) {
          const nextPace: "full" | "part" = s.pace.value === "full" ? "part" : "full";
          const pb = document.createElement("button");
          pb.className = "action-btn soft compact";
          pb.textContent = s.pace.value === "full" ? "Full-Time → Part-Time" : "Part-Time → Full-Time";
          pb.disabled = !s.pace.enabled;
          pb.title = sanitizeText(s.pace.reason || "Switch between Full-Time and Part-Time (half salary & lighter workload).");
          pb.addEventListener("click", () =>
            void this.runAction(() => this.worker.setPace(s.id, nextPace), `${staffName(s.id)} switched to ${nextPace === "part" ? "Part-Time" : "Full-Time"}!`),
          );
          row.appendChild(pb);
        }
        if (s.raise && !s.raise.raised) {
          const statLbl = s.raise.stat === "tech" ? "Code" : s.raise.stat === "design" ? "Design" : "Hype";
          const rb = document.createElement("button");
          rb.className = "action-btn soft compact";
          rb.textContent = `Give Raise (+1 ${statLbl})`;
          rb.disabled = !s.raise.enabled;
          rb.title = sanitizeText(s.raise.reason || `Raise seasonal salary to ${fmtMoney(s.raise.salaryCents)} for +1 permanent ${statLbl}.`);
          rb.addEventListener("click", () =>
            void this.runAction(() => this.worker.giveRaise(s.id), `Gave ${staffName(s.id)} a raise (+1 ${statLbl})!`),
          );
          row.appendChild(rb);
        }
        if (s.profitShare && !s.profitShare.shared) {
          const ps = document.createElement("button");
          ps.className = "action-btn soft compact";
          ps.textContent = `Profit Share (${s.profitShare.percent}%)`;
          ps.disabled = !s.profitShare.enabled;
          ps.title = sanitizeText(s.profitShare.reason || `Lower fixed salary to ${fmtMoney(s.profitShare.salaryCents)} in exchange for ${s.profitShare.percent}% sales share.`);
          ps.addEventListener("click", () =>
            void this.runAction(() => this.worker.offerProfitShare(s.id), `${staffName(s.id)} accepted ${s.profitShare.percent}% studio profit share!`),
          );
          row.appendChild(ps);
        }
      }
      card.appendChild(row);
      body.appendChild(card);
    }

    const recruits = candidates.filter((c: any) => !c.hired);
    if (recruits.length > 0) {
      const recHdr = document.createElement("div");
      recHdr.className = "section-label";
      recHdr.textContent = "Available Indie Recruits";
      body.appendChild(recHdr);

      for (const c of recruits) {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="staff-row">
            <img src="${staffPortrait(c.id)}" alt="${staffName(c.id, c.name)}" />
            <div style="flex:1">
              <div class="card-title">
                <span>${staffName(c.id, c.name)}</span>
                <span class="badge amber">${c.costCents ? fmtMoney(c.costCents) : "Co-Founder"}</span>
              </div>
              <div class="card-sub">${staffRole(c.id, sanitizeText(c.role || ""))}</div>
            </div>
          </div>
        `;
        const btn = document.createElement("button");
        btn.className = c.id === "mira" && (this.state?.employees?.length ?? 0) === 0 ? "action-btn onboard-pulse" : "action-btn";
        const shippedCount = (tycoon.history ?? []).length;
        const lockReason =
          c.id === "theo"
            ? `Ship 1 game to unlock Theo (${shippedCount}/1)`
            : c.id === "creative"
            ? `Ship 3 games to unlock Sora (${shippedCount}/3)`
            : sanitizeText(c.reason || "Locked");
        const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
        const canAffordHire = cashCents >= Number(c.costCents ?? 0);
        btn.textContent = !c.available
          ? lockReason
          : !canAffordHire
          ? `Need ${fmtMoney(c.costCents)} to Recruit`
          : `Recruit ${staffName(c.id, c.name)}`;
        btn.disabled = !c.available || !canAffordHire;
        btn.title = btn.textContent;
        btn.addEventListener("click", async () => {
          this.app.audio.playUiClick();
          try {
            const boot = await this.worker.hire(c.id);
            await this.syncFromBootstrap(boot);
            this.app.audio.playCoin();
            this.toast(`${staffName(c.id, c.name)} joined your Kamakura studio!`);
          } catch (e: any) {
            this.toast(sanitizeText(e.message || "Hire failed"));
          }
        });
        card.appendChild(btn);
        body.appendChild(card);
      }
    }
  }

  private renderStudioTab(body: HTMLElement, tycoon: any): void {
    // 1. Studio Tier Expansion Card
    const office = tycoon.office ?? { level: 1, next: null };
    const expCard = document.createElement("div");
    expCard.className = "card";
    expCard.innerHTML = `
      <div class="card-title"><span>${officeName(office.level)}</span><span class="badge">Tier ${office.level}</span></div>
      <div class="card-sub">${officeBlurb(office.level)}</div>
      ${office.next ? `<div class="card-sub"><strong>Next Tier:</strong> ${officeName(2)} (${fmtMoney(office.next.costCents)})</div>` : ""}
    `;
    if (office.next) {
      const btn = document.createElement("button");
      btn.className = "action-btn amber";
      btn.textContent = office.next.enabled ? `Expand to ${officeName(2)} (${fmtMoney(office.next.costCents)})` : sanitizeText(office.next.reason);
      btn.disabled = !office.next.enabled;
      btn.addEventListener("click", () =>
        void this.runAction(() => this.worker.expandOffice(), `Expanded to the ${officeName(2)}!`),
      );
      expCard.appendChild(btn);
    }
    const previewBtn = document.createElement("button");
    previewBtn.className = "action-btn soft";
    previewBtn.textContent = this.app.getTier() === 1 ? "Preview Two-Tier Ocean Loft" : "Return to Seaside Studio";
    previewBtn.addEventListener("click", async () => {
      this.app.audio.playUiClick();
      const nextTier: 1 | 2 = this.app.getTier() === 1 ? 2 : 1;
      await this.app.loadTier(nextTier);
      this.refreshChrome();
      this.renderDrawer();
      this.toast(`Viewing ${officeName(nextTier)}`);
    });
    expCard.appendChild(previewBtn);
    body.appendChild(expCard);

    // 2. Custom In-House Engine Card (Kuma2D)
    if (tycoon.engine) {
      const eng = tycoon.engine;
      const eCard = document.createElement("div");
      eCard.className = "card";
      eCard.innerHTML = `
        <div class="card-title">
          <span>Kuma2D Custom Engine</span>
          <span class="badge ${eng.owned ? "great" : "amber"}">${eng.owned ? "Owned" : fmtMoney(eng.priceCents ?? eng.costCents ?? 12000)}</span>
        </div>
        <div class="card-sub">In-house pixel renderer & dialogue scripting kit. (+1 review score on games built with it)</div>
      `;
      if (!eng.owned) {
        const eb = document.createElement("button");
        eb.className = "action-btn";
        const canBuy = Boolean(eng.enabled ?? eng.affordable);
        eb.textContent = canBuy ? `Build Engine (${fmtMoney(eng.priceCents ?? eng.costCents ?? 12000)})` : sanitizeText(eng.reason || "Need more cash");
        eb.disabled = !canBuy;
        eb.addEventListener("click", () => void this.runAction(() => this.worker.buyEngine(eng.id), "Built Kuma2D Custom Engine!"));
        eCard.appendChild(eb);
      }
      body.appendChild(eCard);
    }

    // 3. Studio Upgrades (FIXED: uses u.affordable!)
    const upHdr = document.createElement("div");
    upHdr.className = "section-label";
    upHdr.textContent = "Studio Upgrades & Furnishings";
    body.appendChild(upHdr);

    const upgrades: any[] = tycoon.upgrades ?? [];
    for (const u of upgrades) {
      const view = upgradeView(u);
      const canBuy = Boolean(u.affordable);
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="card-title">
          <span>${view.name}</span>
          <span class="badge ${u.owned ? "great" : "amber"}">${u.owned ? "Installed ✓" : fmtMoney(u.priceCents)}</span>
        </div>
        <div class="card-sub">${view.blurb}</div>
        <div class="stat-chips"><span class="stat-chip">${view.effect}</span></div>
      `;
      if (!u.owned) {
        const btn = document.createElement("button");
        btn.className = "action-btn";
        btn.dataset.upgradeId = u.id;
        btn.textContent = canBuy ? `Install (${fmtMoney(u.priceCents)})` : `Need ${fmtMoney(u.priceCents)}`;
        btn.disabled = !canBuy;
        btn.addEventListener("click", () =>
          void this.runAction(
            () => this.worker.buyUpgrade(u.id),
            `Installed ${view.name}! Look around the studio!`,
            () => {
              this.app.audio.playCoin();
              if (u.id === "standing_desk") this.app.petCat();
            },
          ),
        );
        card.appendChild(btn);
      }
      body.appendChild(card);
    }
  }

  private renderBoardTab(body: HTMLElement, tycoon: any): void {
    const cashCents = Number(this.state?.journey?.company?.cashCents ?? 0);
    // 1. Season Calendar, Trends & Events
    // 0. Kamakura Studio Chronicle / Story Journal Card
    const stStory = loadStoryState();
    const chapInfo = getActiveChapterProgress(this.getStoryRuntimeContext(), stStory);
    const storyCard = document.createElement("div");
    storyCard.className = "card";
    storyCard.innerHTML = `
      <div class="card-title"><span>📖 Kamakura Studio Chronicle</span><span class="badge story-chapter-badge">Ch. ${chapInfo.chapter} / 5</span></div>
      <div class="card-sub"><strong>${chapInfo.title}:</strong> ${chapInfo.shortGoal}</div>
      <div class="card-sub" style="font-style:italic">${computeStudioMotto(stStory.storyFlags)}</div>
    `;
    const journalBtn = document.createElement("button");
    journalBtn.className = "action-btn amber";
    journalBtn.id = "btn-open-story-journal";
    journalBtn.textContent = `📖 Open Story Journal (${stStory.seenChapters.length}/5 Chapters · ${stStory.decisions.length} Choices)`;
    journalBtn.addEventListener("click", () => this.openStoryJournal());
    storyCard.appendChild(journalBtn);
    body.appendChild(storyCard);

    const cal = tycoon.calendar;
    if (cal) {
      const favNames = (cal.favoredTopics ?? []).map((t: any) => topicName(t.id, t.name)).join(", ");
      const nextEv = cal.nextEvent ? eventDisplay(cal.nextEvent) : null;
      const calCard = document.createElement("div");
      calCard.className = "card";
      calCard.innerHTML = `
        <div class="card-title"><span>${SEASON_ICON[cal.season as SeasonId] ?? "🌸"} ${cal.label}</span><span class="badge">Season Trends</span></div>
        <div class="card-sub"><strong>Trending Themes (+20% sales):</strong> ${favNames || "All genres"}</div>
        ${nextEv ? `<div class="card-sub"><strong>Next Festival:</strong> ${nextEv.name} in ${cal.nextEvent.daysUntil}d — ${nextEv.blurb}</div>` : ""}
      `;
      const row = document.createElement("div");
      row.className = "btn-grid-2";
      if (tycoon.townDay) {
        const taken = Boolean(tycoon.townDay.taken);
        const cost = Number(tycoon.townDay.costCents ?? 2000);
        const ok = !taken && cashCents >= cost;
        const tdBtn = document.createElement("button");
        tdBtn.className = "action-btn soft";
        tdBtn.id = "btn-tea-picnic";
        tdBtn.textContent = taken
          ? "Tea Picnic Done ✓"
          : ok
          ? `Tea Picnic (${fmtMoney(cost)}, +${tycoon.townDay.fans ?? 2}★)`
          : `Tea Picnic (Need ${fmtMoney(cost)})`;
        tdBtn.disabled = !ok;
        tdBtn.title = taken ? "Already hosted this season's matcha picnic." : ok ? "Host a cozy Kamakura veranda picnic (+2 Fans)." : `Need ${fmtMoney(cost)} cash.`;
        tdBtn.addEventListener("click", () => void this.handleTownDay());
        row.appendChild(tdBtn);
      }
      if (tycoon.expo) {
        const booked = Boolean(tycoon.expo.booked);
        const cost = Number(tycoon.expo.costCents ?? 6000);
        const ok = !booked && cashCents >= cost;
        const exBtn = document.createElement("button");
        exBtn.className = "action-btn soft";
        exBtn.id = "btn-expo-booth";
        exBtn.textContent = booked
          ? `Expo Booked ✓ (${tycoon.expo.when})`
          : ok
          ? `Expo Booth (${fmtMoney(cost)}, +${tycoon.expo.fans ?? 3}★)`
          : `Expo Booth (Need ${fmtMoney(cost)})`;
        exBtn.disabled = !ok;
        exBtn.title = booked ? `Booth reserved for ${tycoon.expo.when}.` : ok ? `Reserve a booth at Enoshima Pixel Expo (${tycoon.expo.when}) for +3 Fans.` : `Need ${fmtMoney(cost)} cash.`;
        exBtn.addEventListener("click", () => void this.runAction(() => this.worker.bookBooth(), "Booked booth at Enoshima Pixel Expo!"));
        row.appendChild(exBtn);
      }
      if (row.children.length > 0) calCard.appendChild(row);
      body.appendChild(calCard);
    }

    // 2. Freelance Contract Card
    if (tycoon.contract) {
      const ct = tycoon.contract;
      const isAccepted = ct.status === "accepted" || ct.status === "building";
      const ctCard = document.createElement("div");
      ctCard.className = "card";
      ctCard.innerHTML = `
        <div class="card-title"><span>Freelance Commission</span><span class="badge amber">+${fmtMoney(ct.bonusCents)} Bonus</span></div>
        <div class="card-sub"><strong>${contractClientName(ct.client)}</strong> wants a <strong>${topicName(ct.topicId)} ${typeName(ct.typeId)}</strong>. Bonus pays on launch!</div>
      `;
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.textContent = ct.status === "building"
        ? "Commission Building ✓"
        : isAccepted
        ? "Commission Active ✓"
        : ct.enabled
        ? "Accept Commission"
        : sanitizeText(ct.reason || "Unavailable");
      btn.disabled = isAccepted || !ct.enabled;
      btn.title = sanitizeText(ct.reason || "Accept client commission.");
      btn.addEventListener("click", () => void this.runAction(() => this.worker.acceptContract(), "Accepted client commission! Build & launch it for the bonus."));
      ctCard.appendChild(btn);
      body.appendChild(ctCard);
    }

    // 3. Coastal Rival Watch
    if (tycoon.rival) {
      const rCard = document.createElement("div");
      rCard.className = "card";
      rCard.innerHTML = `
        <div class="card-title"><span>⚔ Rival Studio Watch</span><span class="badge danger">${rivalName(tycoon.rival.shop)}</span></div>
        <div class="card-sub">Launching a <strong>${topicName(tycoon.rival.topicId)}</strong> title this season—expect −10% demand if you compete head-to-head.</div>
      `;
      body.appendChild(rCard);
    }

    // 4. Research Lab (Unlock new Themes & Genres with RP!)
    const lockedTopics = (tycoon.topics ?? []).filter((t: any) => t.unlocked === false);
    const lockedTypes = (tycoon.types ?? []).filter((t: any) => t.unlocked === false);
    const rp = Number(tycoon.researchPoints ?? 0);
    if (lockedTopics.length > 0 || lockedTypes.length > 0) {
      const rLab = document.createElement("div");
      rLab.className = "card";
      rLab.innerHTML = `
        <div class="card-title"><span>Research Lab</span><span class="badge">${rp} RP Available</span></div>
        <div class="card-sub">Spend Research Points earned from shipping games to unlock fresh genres & themes (+6 combo fit bonus!).</div>
      `;
      const rRow = document.createElement("div");
      rRow.className = "btn-row-wrap";
      for (const t of lockedTopics.slice(0, 4)) {
        const b = document.createElement("button");
        b.className = "action-btn soft compact";
        b.textContent = `Theme: ${topicName(t.id, t.name)} (${t.researchCost} RP)`;
        b.disabled = rp < t.researchCost;
        b.addEventListener("click", () => void this.runAction(() => this.worker.research("topic", t.id), `Unlocked theme: ${topicName(t.id)}!`));
        rRow.appendChild(b);
      }
      for (const g of lockedTypes.slice(0, 3)) {
        const b = document.createElement("button");
        b.className = "action-btn soft compact";
        b.textContent = `Genre: ${typeName(g.id, g.name)} (${g.researchCost} RP)`;
        b.disabled = rp < g.researchCost;
        b.addEventListener("click", () => void this.runAction(() => this.worker.research("type", g.id), `Unlocked genre: ${typeName(g.id)}!`));
        rRow.appendChild(b);
      }
      rLab.appendChild(rRow);
      body.appendChild(rLab);
    }

    // 5. Payroll & Studio Credit Union (FIXED: reads pay.cents, pay.payday, loan.outstanding!)
    if (tycoon.payroll) {
      const pay = tycoon.payroll;
      const pCard = document.createElement("div");
      pCard.className = "card";
      pCard.innerHTML = `
        <div class="card-title"><span>Studio Finances</span><span class="badge" id="payroll-amount">${fmtMoney(pay.cents ?? 0)} / Season</span></div>
        <div class="card-sub">Next payday: <strong>${pay.payday || "Season Day 28"}</strong>. Keep a cash cushion for team salaries & patches!</div>
        ${pay.notice ? `<div class="card-sub" style="color:#8a2626"><strong>Recent:</strong> ${sanitizeText(pay.notice)}</div>` : ""}
      `;
      if (tycoon.loan) {
        const out = Boolean(tycoon.loan.outstanding);
        const lb = document.createElement("button");
        lb.className = "action-btn soft";
        lb.textContent = out
          ? `Loan Outstanding (${fmtMoney(tycoon.loan.repayCents)} due ${tycoon.loan.due})`
          : `Credit Union Loan (+${fmtMoney(tycoon.loan.amountCents)}, repay ${fmtMoney(tycoon.loan.repayCents)})`;
        lb.disabled = out;
        lb.title = out ? `Repays automatically on ${tycoon.loan.due}.` : `Borrow ${fmtMoney(tycoon.loan.amountCents)} now; repay ${fmtMoney(tycoon.loan.repayCents)} on ${tycoon.loan.due}.`;
        lb.addEventListener("click", () =>
          void this.runAction(
            () => this.worker.takeLoan(),
            "Received Kamakura Credit Union bridge loan.",
            () => this.app.audio.playCoin(),
          ),
        );
        pCard.appendChild(lb);
      }

      // One-Click Studio Backup Export & Import (.json)
      const backupRow = document.createElement("div");
      backupRow.className = "btn-grid-2";
      const exportBtn = document.createElement("button");
      exportBtn.className = "action-btn soft";
      exportBtn.id = "btn-export-backup";
      exportBtn.textContent = "💾 Export Backup (.json)";
      exportBtn.addEventListener("click", () => {
        this.app.audio.playUiClick();
        const json = this.exportStudioBackupJson();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${this.studioName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "kamakura-studio"}-backup.json`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.toast("💾 Exported Kamakura Studio Chronicle & metadata backup (.json)!");
      });

      const importBtn = document.createElement("button");
      importBtn.className = "action-btn soft";
      importBtn.id = "btn-import-backup";
      importBtn.textContent = "📂 Import Backup (.json)";
      const fileInp = document.createElement("input");
      fileInp.type = "file";
      fileInp.accept = "application/json,.json";
      fileInp.style.display = "none";
      fileInp.addEventListener("change", async () => {
        const f = fileInp.files?.[0];
        if (!f) return;
        try {
          const text = await f.text();
          this.importStudioBackupJson(text);
        } catch (err: any) {
          this.toast(`Could not import backup: ${err?.message || "Invalid file"}`);
        }
        fileInp.value = "";
      });
      importBtn.addEventListener("click", () => {
        this.app.audio.playUiClick();
        fileInp.click();
      });
      backupRow.append(exportBtn, importBtn, fileInp);
      pCard.appendChild(backupRow);

      // Subtle Start New Studio reset control
      const resetBtn = document.createElement("button");
      resetBtn.className = "action-btn soft";
      resetBtn.id = "btn-new-studio";
      resetBtn.textContent = this.confirmNewStudio ? "Confirm: Erase & Start New Studio" : "Start New Studio";
      resetBtn.title = "Start a brand-new Kamakura studio from Day 1.";
      resetBtn.addEventListener("click", async () => {
        if (!this.confirmNewStudio) {
          this.confirmNewStudio = true;
          this.renderDrawer();
          return;
        }
        this.confirmNewStudio = false;
        this.app.audio.playUiClick();
        try {
          clearStudioLocalMeta();
          this.playtestedIds.clear();
          this.welcomeShown = false;
          this.studioName = "Kamakura Lantern Works";
          const boot = await this.worker.newCompany();
          this.toggleDrawer(false);
          await this.syncFromBootstrap(boot, true);
        } catch (e: any) {
          this.toast(sanitizeText(e.message || "Could not start new studio"));
        }
      });
      pCard.appendChild(resetBtn);
      body.appendChild(pCard);
    }
  }

  exportStudioBackupJson(): string {
    const tycoon = this.state?.journey?.tycoon ?? {};
    const company = this.state?.journey?.company ?? {};
    const clock = this.state?.clock ?? { day: 1 };
    const readJson = (k: string) => {
      try {
        const raw = window.localStorage.getItem(k);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };
    const payload = {
      schema: "kamakura-studio-backup-v1",
      exportedAt: new Date().toISOString(),
      studioName: this.studioName,
      studioSummary: {
        day: Number(clock.day ?? 1),
        cashCents: Number(company.cashCents ?? 0),
        fans: Number(company.reputation ?? 0),
        shippedGames: (tycoon.history ?? []).length,
        officeLevel: this.app.getTier(),
      },
      localMeta: {
        storyState: readJson("sv_kamakura_story_v1"),
        hearts: readJson("sv_kamakura_hearts_v1"),
        heartEvents: readJson("sv_kamakura_heart_events_v1"),
        gameTitles: readJson("sv_kamakura_game_titles_v1"),
        emaWish: window.localStorage.getItem("sv_kamakura_ema_wish_v1") || "",
      },
    };
    return JSON.stringify(payload, null, 2);
  }

  importStudioBackupJson(rawJson: string): void {
    const parsed = JSON.parse(rawJson);
    if (!parsed || parsed.schema !== "kamakura-studio-backup-v1") {
      throw new Error("Unrecognized Kamakura studio backup format.");
    }
    if (typeof parsed.studioName === "string" && parsed.studioName.trim()) {
      this.studioName = saveStudioName(parsed.studioName);
      this.drawerTitleEl.textContent = this.studioName;
    }
    const meta = parsed.localMeta ?? {};
    if (meta.storyState) window.localStorage.setItem("sv_kamakura_story_v1", JSON.stringify(meta.storyState));
    if (meta.hearts) window.localStorage.setItem("sv_kamakura_hearts_v1", JSON.stringify(meta.hearts));
    if (meta.heartEvents) window.localStorage.setItem("sv_kamakura_heart_events_v1", JSON.stringify(meta.heartEvents));
    if (meta.gameTitles) window.localStorage.setItem("sv_kamakura_game_titles_v1", JSON.stringify(meta.gameTitles));
    if (typeof meta.emaWish === "string") window.localStorage.setItem("sv_kamakura_ema_wish_v1", meta.emaWish);

    this.app.refreshFieldNotes(getDiscoveredFieldNotes());
    this.app.setNiboshiTreatsOwned(loadStoryState().niboshiTreatsOwned);
    this.refreshChrome();
    if (this.drawerOpen) this.renderDrawer();
    this.app.audio.playCoin();
    this.toast(`📂 Restored Chronicle & Studio backup for "${this.studioName}"!`);
  }

  private async runAction(fn: () => Promise<any>, successMsg: string, after?: () => void): Promise<void> {
    this.app.audio.playUiClick();
    try {
      await fn();
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      after?.();
      this.toast(successMsg);
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Action unavailable"));
    }
  }

  private async handleTownDay(): Promise<void> {
    await this.runAction(
      () => this.worker.takeTownDay(),
      "Hosted a Kamakura Matcha Tea Picnic on the veranda! (+2 Fans)",
      () => this.app.hostTeaBreakVisual(),
    );
  }

  private async handleEarlyAccess(productId: string): Promise<void> {
    this.app.audio.playUiClick();
    try {
      await this.worker.earlyAccess();
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      this.app.burstShipCelebration();
      this.toggleDrawer(false);
      const shipped = (boot?.journey?.tycoon?.history ?? []).find((p: any) => p.id === productId) ?? boot?.journey?.tycoon?.history?.[0];
      if (shipped) {
        this.modals.showReviewCeremony(shipped, () => {
          this.toast(`Shipped "${displayProductName(shipped)}" in Early Access!`);
          window.setTimeout(() => this.maybeTriggerStoryChapter(), 180);
        });
      }
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Early Access unavailable"));
    }
  }

  private async handleRelease(productId: string): Promise<void> {
    this.app.audio.playUiClick();
    try {
      await this.worker.releaseProject(productId);
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      this.app.burstShipCelebration();
      this.toggleDrawer(false);
      const shipped = (boot?.journey?.tycoon?.history ?? []).find((p: any) => p.id === productId) ?? boot?.journey?.tycoon?.history?.[0];
      if (shipped) {
        this.modals.showReviewCeremony(shipped, () => {
          this.toast(`"${displayProductName(shipped)}" is now selling! Check the Games Shelf for patches & sequels.`);
          window.setTimeout(() => this.maybeTriggerStoryChapter(), 180);
        });
      } else {
        this.toast("Game shipped! Launch sales are rolling in!");
        window.setTimeout(() => this.maybeTriggerStoryChapter(), 180);
      }
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Release failed"));
    }
  }

  private async handleEndDay(): Promise<void> {
    if (!this.state) return;
    try {
      const prevDay = Number(this.state.clock?.day ?? 1);
      const cashBefore = Number(this.state.journey?.company?.cashCents ?? 0);
      const fansBefore = Number(this.state.journey?.company?.reputation ?? 0);

      await this.worker.endDay(prevDay);
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot, true);

      const tycoon = boot?.journey?.tycoon ?? {};
      const company = boot?.journey?.company ?? {};
      const nextDay = Number(boot?.clock?.day ?? prevDay + 1);
      const dev = tycoon.developing;
      const devSummary = dev
        ? dev.ready
          ? `"${displayProductName(dev)}" is READY TO SHIP!`
          : `"${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d · D${dev.design} C${dev.tech} H${dev.hype})`
        : "Studio rested & refreshed";

      if (dev) this.app.spawnWorkBubblesNow();

      const nextSeason = (tycoon.calendar?.season ?? "spring") as SeasonId;
      const nextWeather = weatherForDay(nextDay, nextSeason);
      const nextMail = buildMorningMail(nextDay, this.studioName, tycoon, nextWeather);
      this.modals.showDayLedger(
        {
          studioName: this.studioName,
          finishedDay: prevDay,
          nextDay,
          calendarLabel: tycoon.calendar?.label ?? `Spring ${nextDay} · Year 1`,
          nextWeather,
          cashBeforeCents: cashBefore,
          cashAfterCents: Number(company.cashCents ?? cashBefore),
          fansBefore,
          fansAfter: Number(company.reputation ?? fansBefore),
          devSummary,
          payrollNotice: tycoon.payroll?.notice || "",
          nextEvent: tycoon.calendar?.nextEvent ?? null,
          morningMailPreview: nextMail ? { from: nextMail.from, subject: nextMail.subject } : null,
        },
        () => {
          this.toast(`Day ${nextDay} begins at ${this.studioName}.`);
          window.setTimeout(() => {
            this.checkCareerMilestones(true);
            const curStory = loadStoryState();
            const curYear = Math.max(1, Number(tycoon?.calendar?.year ?? Math.ceil(nextDay / 28)));
            const isYearEndAwards =
              nextDay > 1 &&
              (nextDay % 28 === 1 || tycoon?.calendar?.nextEvent?.id === "festival") &&
              (tycoon?.history ?? []).length > 0 &&
              !curStory.annualAwardYearsSeen.includes(curYear);
            if (isYearEndAwards && !this.modals.isOpen() && !this.dialogue.isOpen()) {
              this.openAwardsCeremony(undefined, true);
              return;
            }
            this.maybeTriggerStoryChapter();
            // Naturally surface a Mid-Build Creative Direction Spark on Day 2 of an active build!
            const activeDev = this.state?.journey?.tycoon?.developing;
            if (activeDev && !activeDev.ready && Number(activeDev.devDays ?? 0) >= 1) {
              this.openMidBuildSparkCard(false);
            }
          }, 220);
        },
      );
    } catch (e: any) {
      this.toast(sanitizeText(e.message || "Could not advance day"));
    }
  }
}
