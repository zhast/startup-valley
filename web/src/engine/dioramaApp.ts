import { Application, Container, TextureStyle } from "pixi.js";
import { AmbientEffects } from "./ambientEffects";
import { StudioAudio } from "./audio";
import { CharacterActor } from "./characterActor";
import { DioramaCamera } from "./dioramaCamera";
import { loadDiorama, type LoadedDiorama } from "./dioramaLoader";
import { clampToWalkable, findWalkPath } from "./isoNav";
import { computeWindGust } from "./livingWorldFilter";
import {
  clientToCoverStagePoint,
  computeCoverProjection,
  computeShipLaunchBubbleY,
  computeWorkBubbleKind,
  coverStageToClientPoint,
  dioramaSlugFor,
  EMPLOYEE_SPRITE_META,
  FESTIVAL_CELEBRATION_EMOTES,
  FESTIVAL_FINALE_FOUNDER_POS,
  FESTIVAL_FINALE_GUESTS,
  findNearestStation,
  moodForMinute,
  phaseForMinute,
  resolveWorldInteractTarget,
  selectAfternoonVisitor,
  UPGRADE_DEFAULT_MAP,
  WorldBanterController,
  type BanterActorLike,
  type DayPhase,
  type WorldNextActionCue,
  type WorldNextActionIntent,
} from "./sceneDirector";
import { StudioDecorLayer, type StudioPosterSpec } from "./studioDecor";
import { TycoonBubbles, type BubbleKind } from "./tycoonBubbles";
import { WorldWidgetsController } from "./worldWidgets";
import {
  getDiscoveredFieldNotes,
  getFounderOutfit,
  loadStoryState,
  type FieldNoteSpec,
  type StudioDecorId,
} from "../ui/storyEngine";
import type { FounderOutfitId } from "../ui/studioCrest";
import type { DioramaManifest, FestivalAtmosphereId, LightingMood, SceneId, SeasonId, StationSpec, UpgradeSpec, WeatherKind } from "./types";

export const VIRTUAL_W = 640;
export const VIRTUAL_H = 360;

export { moodForMinute, phaseForMinute, type DayPhase };

export interface DioramaCallbacks {
  onStationClick: (station: StationSpec, activeIntent?: WorldNextActionIntent | null) => void;
  onCharacterClick: (charId: string) => void;
  onUpgradeClick?: (upgrade: UpgradeSpec) => void;
  onClockTick?: (minuteOfDay: number, mood: LightingMood, phase: DayPhase) => void;
  onDayReadyToEnd?: () => void;
  onSparkClick?: () => void;
  onBugSwat?: () => void;
  onVisitorClick?: (visitorId: string) => void;
  onPortalTravel?: (targetScene: SceneId) => void;
  onFieldNoteClick?: (note: FieldNoteSpec) => void;
  onLaunchCartridgeClick?: (poster: StudioPosterSpec) => void;
}

export class DioramaApp {
  readonly app = new Application();
  readonly audio = new StudioAudio();
  private readonly cameraRoot = new Container();
  private readonly worldLayer = new Container();
  private readonly ambient = new AmbientEffects();
  private readonly decor = new StudioDecorLayer();
  private readonly bubbles = new TycoonBubbles();
  private readonly stationUiLayer = new Container();
  private readonly widgets: WorldWidgetsController;
  private readonly barkLayer = new Container();
  private lastDecorIds: StudioDecorId[] = [];
  private lastDecorPosters: StudioPosterSpec[] = [];
  private lastLaunchDayActive = false;
  private lastLaunchPoster: StudioPosterSpec | null = null;
  private dailySalesCelebrationCount = 0;
  private lastSalesCelebrationCents = 0;

  private loaded: LoadedDiorama | null = null;
  private founder: CharacterActor | null = null;
  private employees = new Map<string, CharacterActor>();
  private npcs = new Map<string, CharacterActor>();
  private festivalGuests = new Map<string, CharacterActor>();
  private visitor: CharacterActor | null = null;
  private visitorDaySpawned = 0;
  private currentDay = 1;
  private currentScene: SceneId = "studio";
  private studioTier: 1 | 2 = 1;
  private keys = new Set<string>();

  private readonly camera = new DioramaCamera(VIRTUAL_W, VIRTUAL_H);
  private activeProjectWorking = false;
  private activeBugsCount = 0;
  private activeDayPlan = "even";
  private activeTopicId: string | null = null;
  private activeBuildLeadStat: "design" | "tech" | "hype" | null = null;
  private bubbleTimer = 0;
  private bubbleCycle = 0;
  private hiredIds = new Set<string>();
  private ownedUpgradeIds = new Set<string>();
  private lastCatPetAt = 0;
  private catInteractCount = 0;
  private niboshiOwned = false;

  // Flowing Stardew-style clock
  private minuteOfDay = 480; // 08:00
  private clockSpeed: 0 | 1 | 2 = 1;
  private manualMoodOverride = false;
  private manualSeasonOverride: SeasonId | null = null;
  private currentPhase: DayPhase = "morning";
  private lastReportedMinute = -1;
  private endDayNotified = false;
  private modalPaused = false;
  private worldAnimTime = 0;
  private windGust = 0.25;
  private calmMotion = false;
  private charactersPaused = false;
  private activeWorldCue: WorldNextActionCue | null = null;
  private nearbyStationId: string | null = null;
  private readonly banter = new WorldBanterController();

  private callbacks: DioramaCallbacks;

  constructor(callbacks: DioramaCallbacks) {
    this.callbacks = callbacks;
    this.bubbles.onSpawn = (kind) => this.audio.playBubble(kind);
    this.decor.onLaunchCartridgeClick = (spec) => {
      if (this.modalPaused || this.currentScene !== "studio") return;
      this.audio.playUiClick();
      this.callbacks.onLaunchCartridgeClick?.(spec);
    };
    this.widgets = new WorldWidgetsController(this.audio, this.bubbles, VIRTUAL_W, {
      onFieldNoteClick: (spec) => this.callbacks.onFieldNoteClick?.(spec),
      onSparkClick: () => this.callbacks.onSparkClick?.(),
      onBugSwat: () => this.callbacks.onBugSwat?.(),
      onPortalTravel: (target) => this.callbacks.onPortalTravel?.(target),
    });
  }

  async init(mount: HTMLElement): Promise<void> {
    TextureStyle.defaultOptions.scaleMode = "nearest";
    await this.app.init({
      width: VIRTUAL_W,
      height: VIRTUAL_H,
      resolution: 1,
      antialias: false,
      roundPixels: true,
      preserveDrawingBuffer: true,
      backgroundColor: 0x1a1512,
    });

    const canvas = this.app.canvas;
    canvas.style.imageRendering = "pixelated";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.objectFit = "cover";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    mount.appendChild(canvas);
    this.camera.attachPointerPan(canvas, () => this.modalPaused);

    // Align PixiJS 8 native pointer/touch hit-testing with CSS `object-fit: cover`
    // so mouse clicks & touch taps hit the exact pixels rendered on EVERY aspect ratio!
    const eventsSys = this.app.renderer.events;
    eventsSys.mapPositionToPoint = (point, x, y) => {
      const domEl = eventsSys.domElement as HTMLCanvasElement;
      const rect = domEl.isConnected
        ? domEl.getBoundingClientRect()
        : { left: 0, top: 0, width: VIRTUAL_W, height: VIRTUAL_H };
      const stagePt = clientToCoverStagePoint(x, y, rect, VIRTUAL_W, VIRTUAL_H);
      point.x = stagePt.x;
      point.y = stagePt.y;
    };
    window.addEventListener("resize", () => this.applyActiveWorldCue());

    this.worldLayer.sortableChildren = true;
    this.ambient.waterLayer.eventMode = "none";
    this.ambient.fxLayer.eventMode = "none";
    this.bubbles.layer.eventMode = "none";
    this.barkLayer.eventMode = "none";
    this.ambient.moodOverlay.eventMode = "none";

    this.cameraRoot.addChild(
      this.worldLayer,
      this.ambient.waterLayer,
      this.ambient.moodOverlay,
      this.ambient.fxLayer,
      this.bubbles.layer,
      this.stationUiLayer,
      this.widgets.layer,
      this.barkLayer,
    );
    this.cameraRoot.sortableChildren = false;
    this.app.stage.addChild(this.cameraRoot);

    // Keyboard WASD + Z zoom toggle (E world/portal interact is gated in HUD shortcuts)
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "z") this.toggleZoom();
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    await this.loadTier(1);
    this.initCalmMotionPreference();
    this.app.ticker.add((ticker) => this.tick(ticker.deltaMS / 1000));
  }

  private initCalmMotionPreference(): void {
    try {
      const saved = window.localStorage.getItem("sv_kamakura_calm_motion_v1");
      if (saved === "1" || saved === "0") {
        this.setCalmMotion(saved === "1", false);
      } else {
        const prefersReduced = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
        this.setCalmMotion(prefersReduced, false);
      }
    } catch {
      this.calmMotion = false;
    }
  }

  isCalmMotion(): boolean {
    return this.calmMotion;
  }

  setCalmMotion(on: boolean, persist = true): void {
    this.calmMotion = Boolean(on);
    this.ambient.setCalmMotion(this.calmMotion);
    document.documentElement.classList.toggle("calm-motion", this.calmMotion);
    if (persist) {
      try {
        window.localStorage.setItem("sv_kamakura_calm_motion_v1", this.calmMotion ? "1" : "0");
      } catch {
        // ignore
      }
    }
    this.loaded?.livingFilter?.setAnimationState(
      this.worldAnimTime,
      this.windGust,
      this.ambient.getWeather(),
      this.ambient.getSeason(),
      this.calmMotion ? 0.28 : 1.0,
    );
    if (this.calmMotion && this.loaded) {
      for (const handle of this.loaded.stationHandles.values()) {
        handle.setBeaconBobOffset(0);
      }
    }
  }

  async loadTier(tier: 1 | 2): Promise<DioramaManifest> {
    this.studioTier = tier;
    return this.loadScene("studio", tier);
  }

  getScene(): SceneId {
    return this.currentScene;
  }

  setCurrentDay(day: number): void {
    this.currentDay = day;
  }

  async loadScene(scene: SceneId, forceStudioTier?: 1 | 2): Promise<DioramaManifest> {
    const tier = forceStudioTier ?? this.studioTier;
    if (forceStudioTier) this.studioTier = forceStudioTier;
    const slug = dioramaSlugFor(scene, tier);

    if (this.loaded?.manifest.id === slug) {
      this.currentScene = scene;
      this.audio.setScene(scene);
      return this.loaded.manifest;
    }

    this.currentScene = scene;
    this.audio.setScene(scene);
    this.camera.resetPan();

    this.worldLayer.removeChildren();
    this.stationUiLayer.removeChildren();
    this.barkLayer.removeChildren();
    this.widgets.resetForScene();
    this.banter.resetForScene();
    this.employees.clear();
    this.npcs.clear();
    this.festivalGuests.clear();
    this.visitor = null;
    this.nearbyStationId = null;
    this.bubbles.clear();

    const loaded = await loadDiorama(
      slug,
      (st) => {
        this.audio.playUiClick();
        const activeIntent = this.activeWorldCue?.stationId === st.id ? this.activeWorldCue.intent : null;
        this.callbacks.onStationClick(st, activeIntent);
      },
      (up) => {
        this.callbacks.onUpgradeClick?.(up);
      },
      () => {
        if (this.petCat()) {
          this.callbacks.onUpgradeClick?.({ id: "studio_cat", file: "", x: 0, y: 0, w: 0, h: 0, zY: 0 });
        }
      },
    );
    this.loaded = loaded;
    loaded.livingFilter?.setAnimationState(
      this.worldAnimTime,
      this.windGust,
      this.ambient.getWeather(),
      this.ambient.getSeason(),
    );

    loaded.baseSprite.on("pointertap", (ev) => {
      if (!this.loaded || !this.founder || this.modalPaused || this.camera.dragMoved) return;
      if (this.camera.zoomCurrent > 1.05) this.camera.resetPan();
      const worldPt = this.cameraRoot.toLocal(ev.global);
      const path = findWalkPath([this.founder.x, this.founder.y], [worldPt.x, worldPt.y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path);
    });

    if (loaded.maskSprite) this.worldLayer.addChild(loaded.maskSprite);
    this.worldLayer.addChild(loaded.baseSprite);
    for (const occ of loaded.occluderSprites) this.worldLayer.addChild(occ);
    for (const up of loaded.upgradeSprites.values()) this.worldLayer.addChild(up);
    if (loaded.catHitbox) this.worldLayer.addChild(loaded.catHitbox);
    if (scene === "studio") {
      this.decor.sync(tier, this.lastDecorIds, this.lastDecorPosters, this.lastLaunchDayActive, this.lastLaunchPoster);
      this.decor.wallLayer.zIndex = 120;
      this.decor.propLayer.zIndex = 235;
      this.decor.tabletopLayer.zIndex = 278;
      this.worldLayer.addChild(this.decor.wallLayer, this.decor.propLayer, this.decor.tabletopLayer);
    }
    this.stationUiLayer.addChild(loaded.stationPins);

    this.ambient.setTramBellCallback(() => this.audio.playTramBell());
    this.ambient.configure(
      loaded.manifest.ambient,
      loaded.manifest.width,
      loaded.manifest.height,
      scene,
      loaded.manifest.tier,
      loaded.manifest.catSpot ?? null,
    );

    // Spawn Founder
    this.founder = await CharacterActor.load("founder", "Founder", "./sprites/characters/founder.png");
    await this.founder.applyOutfitPalette(getFounderOutfit());
    this.founder.setPosition(loaded.manifest.spawn.x, loaded.manifest.spawn.y);
    this.founder.facing = "SW";
    this.worldLayer.addChild(this.founder.root);

    // Spawn scene townsfolk NPCs
    for (const np of loaded.manifest.npcPatrols) {
      const actor = await CharacterActor.load(np.id, np.name, `./sprites/characters/${np.id}.png`, () => {
        this.faceEachOther(actor);
        actor.triggerBark();
        this.audio.playUiClick();
        this.callbacks.onCharacterClick(np.id);
      });
      actor.setPosition(np.points[0][0], np.points[0][1]);
      actor.setPatrol(np.points, np.barks);
      this.npcs.set(np.id, actor);
      this.worldLayer.addChild(actor.root);
      this.barkLayer.addChild(actor.barkBox);
    }

    this.camera.snapTo(this.cameraRoot, this.founder.x, this.founder.y);

    if (scene === "studio") {
      await this.syncHiredEmployees([...this.hiredIds]);
      this.setOwnedUpgradeIds([...this.ownedUpgradeIds]);
      this.setProjectActive(this.activeProjectWorking, this.activeBugsCount, this.activeDayPlan, this.activeTopicId, this.activeBuildLeadStat);
      this.niboshiOwned = loadStoryState().niboshiTreatsOwned;
      this.ambient.setNiboshiTreatsOwned(this.niboshiOwned);
    }
    this.refreshFieldNotes(getDiscoveredFieldNotes());
    this.applyActiveWorldCue();
    return loaded.manifest;
  }

  private getVisibleWorldXBounds(): [number, number] {
    const rect = this.app.canvas?.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return [0, VIRTUAL_W];
    const proj = computeCoverProjection(rect, VIRTUAL_W, VIRTUAL_H);
    const camScale = Math.max(0.01, this.cameraRoot.scale.x || 1);
    const minX = (proj.visibleStageMinX - this.cameraRoot.x) / camScale;
    const maxX = (proj.visibleStageMaxX - this.cameraRoot.x) / camScale;
    return [minX, maxX];
  }

  private applyActiveWorldCue(): void {
    if (!this.loaded) return;
    const [minX, maxX] = this.getVisibleWorldXBounds();
    for (const [id, handle] of this.loaded.stationHandles) {
      const match = this.activeWorldCue && this.activeWorldCue.stationId === id ? this.activeWorldCue : null;
      handle.setBeacon(match);
      handle.setViewportXBounds(minX, maxX);
      if (!match || this.calmMotion || this.charactersPaused) {
        handle.setBeaconBobOffset(0);
      }
    }
  }

  setWorldNextActionCue(cue: WorldNextActionCue | null): void {
    this.activeWorldCue = cue ? { ...cue } : null;
    this.applyActiveWorldCue();
  }

  getActiveWorldCue(): WorldNextActionCue | null {
    return this.activeWorldCue ? { ...this.activeWorldCue } : null;
  }

  getNearbyStationId(): string | null {
    return this.nearbyStationId;
  }

  interactNearestStation(): boolean {
    if (!this.loaded || this.modalPaused || !this.nearbyStationId) return false;
    const handle = this.loaded.stationHandles.get(this.nearbyStationId);
    if (!handle) return false;
    this.audio.playUiClick();
    const activeIntent = this.activeWorldCue?.stationId === handle.station.id ? this.activeWorldCue.intent : null;
    this.callbacks.onStationClick(handle.station, activeIntent);
    return true;
  }

  /** Triggered by `[E]` in the open world: walk-off portal > nearest station > nearest undiscovered Field Note. */
  interactWorldKey(): boolean {
    if (this.modalPaused) return false;
    const target = resolveWorldInteractTarget({
      activePortalId: this.widgets.getActivePortalId(),
      nearbyStationId: this.nearbyStationId,
      nearbyFieldNoteId: this.widgets.getNearbyFieldNoteId(),
    });
    if (!target) return false;
    if (target.kind === "portal") return this.widgets.tryTriggerActivePortalKey(this.modalPaused);
    if (target.kind === "station") return this.interactNearestStation();
    return this.widgets.tryTriggerNearbyFieldNoteKey(this.modalPaused);
  }

  setNiboshiTreatsOwned(owned: boolean): void {
    this.niboshiOwned = owned;
    this.ambient.setNiboshiTreatsOwned(owned);
    if (owned && this.currentScene === "studio" && this.loaded?.manifest.catSpot) {
      this.ambient.triggerCatHeartBurst();
      const cs = this.loaded.manifest.catSpot;
      this.bubbles.spawn(cs.x + cs.w * 0.5, cs.y - 4, "heart", "🐟 Niboshi ♥", true);
    }
  }

  /** Renders subtle glinting golden pixel sparkles for undiscovered Kamakura Field Notes in this diorama. */
  refreshFieldNotes(discoveredIds: Set<string>): void { if (this.loaded) this.widgets.refreshFieldNotes(this.loaded.manifest.id, discoveredIds); }
  getActiveFieldNoteIds(): string[] { return this.widgets.getActiveFieldNoteIds(); }
  private syncDeskBugs(): void { this.widgets.syncDeskBugs(this.currentScene, this.studioTier, this.activeProjectWorking, this.activeBugsCount); }
  getActiveDeskBugCount(): number { return this.widgets.getActiveDeskBugCount(); }
  swatFirstDeskBug(): boolean { return this.widgets.swatFirstDeskBug(); }
  private faceEachOther(actor: CharacterActor): void {
    if (!this.founder) return;
    actor.faceToward(this.founder.x, this.founder.y);
    this.founder.faceToward(actor.x, actor.y);
  }

  async syncHiredEmployees(ids: string[]): Promise<void> {
    this.hiredIds = new Set(ids);
    if (!this.loaded || this.currentScene !== "studio") return;

    for (const [eid, actor] of this.employees) {
      if (!this.hiredIds.has(eid)) {
        this.worldLayer.removeChild(actor.root);
        this.barkLayer.removeChild(actor.barkBox);
        this.employees.delete(eid);
      }
    }

    for (const eid of ids) {
      if (this.employees.has(eid) || !EMPLOYEE_SPRITE_META[eid]) continue;
      const seat = this.loaded.manifest.seats.find((s) => s.employee === eid) ?? this.loaded.manifest.seats[0];
      const info = EMPLOYEE_SPRITE_META[eid];
      const actor = await CharacterActor.load(eid, info.name, `./sprites/characters/${info.file}`, () => {
        this.faceEachOther(actor);
        this.audio.playUiClick();
        this.callbacks.onCharacterClick(eid);
      });
      actor.setPosition(seat.x, seat.y);
      actor.facing = seat.facing;
      this.employees.set(eid, actor);
      this.worldLayer.addChild(actor.root);
      this.barkLayer.addChild(actor.barkBox);
    }

    this.applyRoutineForPhase(this.currentPhase, true);
  }

  setOwnedUpgradeIds(ids: string[]): void {
    this.ownedUpgradeIds = new Set(ids);
    if (!this.loaded) return;
    for (const u of this.loaded.manifest.upgrades) {
      const sp = this.loaded.upgradeSprites.get(u.id);
      if (!sp) continue;
      const requiredKey = u.upgradeId ?? UPGRADE_DEFAULT_MAP[u.id] ?? u.id;
      sp.visible = this.ownedUpgradeIds.has(requiredKey) || this.ownedUpgradeIds.has(u.id);
    }
    if (this.loaded.catHitbox && this.loaded.manifest.catSpot) {
      const catVis = !this.loaded.manifest.catSpot.requiresUpgrade || this.ownedUpgradeIds.has("standing_desk");
      this.loaded.catHitbox.visible = catVis;
      this.ambient.setCatVisible(catVis);
    }
  }

  /** Legacy helper retained for playtest scripts */
  setUnlockedUpgrades(count: number): void {
    const order = ["standing_desk", "ring_light", "second_monitor", "checkout_page"];
    this.setOwnedUpgradeIds(order.slice(0, Math.max(0, count)));
  }

  setProjectActive(
    active: boolean,
    bugsCount = 0,
    dayPlan = "even",
    topicId?: string | null,
    buildLeadStat?: "design" | "tech" | "hype" | null,
  ): void {
    const justStarted = active && !this.activeProjectWorking;
    this.activeProjectWorking = active;
    this.activeBugsCount = bugsCount;
    this.activeDayPlan = dayPlan || "even";
    this.activeTopicId = active ? (topicId ?? this.activeTopicId ?? "gaming") : null;
    this.activeBuildLeadStat = active ? (buildLeadStat ?? null) : null;
    this.ambient.setProjectActive(active, this.activeTopicId);
    this.applyEmployeeCues();
    this.syncDeskBugs();

    // Seat Founder at studio workstation when a build begins (user can still move freely!)
    if (justStarted && this.founder && this.loaded?.manifest.founderSeat && this.currentPhase !== "lunch") {
      const fs = this.loaded.manifest.founderSeat;
      const path = findWalkPath([this.founder.x, this.founder.y], [fs.x, fs.y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path, fs.facing, true, this.loaded.manifest.tier === 2);
    } else if (!active && this.founder) {
      this.founder.working = false;
      this.founder.setSeated(false);
    }
  }

  private applyEmployeeCues(): void {
    const isLunch = this.currentPhase === "lunch";
    const isEvening = this.currentPhase === "evening";
    let bugMarked = false;
    for (const [eid, emp] of this.employees) {
      if (isLunch) {
        emp.working = false;
        emp.setMiniCue("tea");
      } else if (isEvening) {
        emp.working = false;
        emp.setMiniCue(null);
      } else if (this.activeProjectWorking) {
        if (!emp.isMoving()) emp.working = true;
        // De-cluttered cues: only surface red Bug! indicator when bugs exist (no stacked white squares!)
        if (this.activeBugsCount > 0 && (eid === "theo" || (!this.employees.has("theo") && !bugMarked))) {
          emp.setMiniCue("bug");
          bugMarked = true;
        } else {
          emp.setMiniCue(null);
        }
      } else {
        emp.working = false;
        emp.setMiniCue(null);
      }
    }
  }

  private routeThroughDoorway(from: [number, number], to: [number, number]): [number, number][] {
    if (!this.loaded) return [to];
    const door = this.loaded.manifest.doorwayWaypoint;
    if (!door) return findWalkPath(from, to, this.loaded.manifest.walkablePolygons);
    const leg1 = findWalkPath(from, door, this.loaded.manifest.walkablePolygons);
    const leg2 = findWalkPath(door, to, this.loaded.manifest.walkablePolygons);
    return [...leg1, ...leg2];
  }

  private applyRoutineForPhase(phase: DayPhase, instant = false): void {
    if (!this.loaded) return;
    const lunchSpots = this.loaded.manifest.lunchSpots ?? [];
    let idx = 0;

    for (const [eid, emp] of this.employees) {
      if (phase === "lunch" && lunchSpots.length > 0) {
        const spot = lunchSpots[idx % lunchSpots.length];
        if (instant) {
          emp.clearPath();
          emp.setPosition(spot.x, spot.y);
          emp.facing = spot.facing;
          emp.working = false;
          emp.setSeated(false);
        } else {
          const path = this.routeThroughDoorway([emp.x, emp.y], [spot.x, spot.y]);
          emp.setPath(path, spot.facing, false, false);
        }
      } else {
        const seat = this.loaded.manifest.seats.find((s) => s.employee === eid) ?? this.loaded.manifest.seats[0];
        const shouldWork = this.activeProjectWorking && phase !== "evening";
        if (instant) {
          emp.clearPath();
          emp.setPosition(seat.x, seat.y);
          emp.facing = seat.facing;
          emp.working = shouldWork;
          emp.setSeated(true);
        } else {
          const path = this.routeThroughDoorway([emp.x, emp.y], [seat.x, seat.y]);
          emp.setPath(path, seat.facing, shouldWork, true);
        }
      }
      idx += 1;
    }

    if (this.founder) {
      if (phase === "lunch" || phase === "evening") {
        this.founder.working = false;
        this.founder.setSeated(false);
      }
    }

    this.applyEmployeeCues();
  }

  // Flowing clock API
  setMinuteOfDay(mins: number, resetManualMood = false): void {
    this.minuteOfDay = Math.max(480, Math.min(1170, mins));
    if (resetManualMood) {
      this.manualMoodOverride = false;
      this.endDayNotified = false;
    }
    const nextPhase = phaseForMinute(this.minuteOfDay);
    if (nextPhase !== this.currentPhase) {
      this.currentPhase = nextPhase;
      this.applyRoutineForPhase(nextPhase, false);
    }
    if (!this.manualMoodOverride) {
      const m = moodForMinute(this.minuteOfDay);
      if (m !== this.ambient.getMood()) {
        this.ambient.setMood(m, VIRTUAL_W, VIRTUAL_H);
        this.audio.setAmbientContext(m, this.ambient.getWeather());
      }
    }
    const rounded = Math.floor(this.minuteOfDay);
    this.lastReportedMinute = rounded;
    this.callbacks.onClockTick?.(rounded, this.ambient.getMood(), this.currentPhase);
  }

  getMinuteOfDay(): number { return Math.floor(this.minuteOfDay); }
  getDayPhase(): DayPhase { return this.currentPhase; }
  setClockSpeed(speed: 0 | 1 | 2): void { this.clockSpeed = speed; }
  getClockSpeed(): 0 | 1 | 2 { return this.clockSpeed; }
  setModalPaused(paused: boolean): void { this.modalPaused = paused; }
  setCharactersPaused(paused: boolean): void { this.charactersPaused = paused; }
  getWindGust(): number { return this.windGust; }
  getWeather(): WeatherKind { return this.ambient.getWeather(); }
  getSeason(): SeasonId { return this.ambient.getSeason(); }
  getMood(): LightingMood { return this.ambient.getMood(); }
  getFestivalAtmosphere(): FestivalAtmosphereId { return this.ambient.getFestivalAtmosphere(); }
  setFestivalAtmosphere(mode: FestivalAtmosphereId): void { this.ambient.setFestivalAtmosphere(mode); }
  cycleFestivalAtmosphere(): FestivalAtmosphereId {
    const order: FestivalAtmosphereId[] = ["none", "sakura_night", "summer_fireworks", "tsukimi_moon", "winter_lanterns"];
    const next = order[(order.indexOf(this.ambient.getFestivalAtmosphere()) + 1) % order.length];
    this.ambient.setFestivalAtmosphere(next);
    return next;
  }
  captureLiveCanvas(): HTMLCanvasElement {
    this.app.renderer.render(this.app.stage);
    return this.app.canvas;
  }
  toggleZoom(): number { return this.camera.toggleZoom(); }
  setZoom(z: number): void { this.camera.setZoom(z); }
  getZoom(): number { return this.camera.zoomTarget; }
  setCameraTourTarget(x: number, y: number, zoom = 1.48): void { this.camera.setTourTarget(x, y, zoom); }
  clearCameraTourTarget(restoreZoom = 1.0): void { this.camera.clearTourTarget(restoreZoom); }
  isCameraTourActive(): boolean { return this.camera.isTourActive(); }
  getActivePortalLabel(): string | null { return this.widgets.getActivePortalLabel(); }
  getTier(): 1 | 2 { return this.studioTier; }
  syncStudioDecor(
    placedIds: StudioDecorId[],
    posters: StudioPosterSpec[],
    launchDayActive = false,
    launchPoster: StudioPosterSpec | null = null,
  ): void {
    this.lastDecorIds = [...placedIds];
    this.lastDecorPosters = posters.slice(0, 3);
    this.lastLaunchDayActive = launchDayActive;
    this.lastLaunchPoster = launchPoster;
    const showcaseTopic = launchDayActive ? (launchPoster?.topicId ?? posters[0]?.topicId ?? null) : null;
    this.ambient.setLaunchShowcaseTopic(showcaseTopic);
    if (this.currentScene === "studio") {
      this.decor.sync(this.studioTier, this.lastDecorIds, this.lastDecorPosters, this.lastLaunchDayActive, this.lastLaunchPoster);
    }
  }
  getPlacedStudioDecorIds(): StudioDecorId[] { return this.decor.getPlacedIds(); }
  isLaunchDayBuntingVisible(): boolean { return this.currentScene === "studio" && this.decor.isLaunchDayBuntingVisible(); }
  getLaunchShowcaseState(): {
    verandaBox: boolean;
    monitorTopicId: string | null;
    launchTitle: string | null;
    launchProductId: string | null;
    verandaBoxBounds: { x: number; y: number; w: number; h: number } | null;
  } {
    const inStudio = this.currentScene === "studio";
    const spec = inStudio ? this.decor.getVerandaLaunchSpec() : null;
    return {
      verandaBox: inStudio && this.decor.hasVerandaLaunchBox(),
      monitorTopicId: inStudio ? this.ambient.getLaunchShowcaseTopic() : null,
      launchTitle: spec?.title ?? null,
      launchProductId: spec?.productId ?? null,
      verandaBoxBounds: inStudio ? this.decor.getVerandaLaunchBoxBounds() : null,
    };
  }

  getDailySalesCelebrationStats(): { count: number; lastCents: number } {
    return { count: this.dailySalesCelebrationCount, lastCents: this.lastSalesCelebrationCents };
  }

  /** Cleanly resets all studio-run visual state on Start New Studio while keeping global user prefs (calmMotion, audio). */
  async resetRunVisualState(): Promise<void> {
    this.manualSeasonOverride = null;
    this.ambient.setFestivalAtmosphere("none");
    this.niboshiOwned = false;
    this.ambient.setNiboshiTreatsOwned(false);
    this.dailySalesCelebrationCount = 0;
    this.lastSalesCelebrationCents = 0;
    this.lastDecorIds = [];
    this.lastDecorPosters = [];
    this.lastLaunchDayActive = false;
    this.lastLaunchPoster = null;
    this.ambient.setLaunchShowcaseTopic(null);
    this.activeWorldCue = null;
    this.nearbyStationId = null;
    this.visitorDaySpawned = 0;
    this.setProjectActive(false, 0, "even", null);
    this.setOwnedUpgradeIds([]);
    this.refreshFieldNotes(new Set());
    this.setZoom(1.0);
    await this.loadScene("studio", 1);
    this.decor.sync(1, [], [], false, null);
    this.setSeasonAndWeather("spring", "breeze");
    this.setMood("morning", true);
    this.setClockSpeed(1);
    this.setMinuteOfDay(480, true);
  }

  /** Floating golden +$ and ★ sales sparkles over the studio veranda when daily launch sales land! */
  burstDailySalesCelebration(deltaCents: number, title?: string): void {
    if (deltaCents <= 0) return;
    this.dailySalesCelebrationCount += 1;
    this.lastSalesCelebrationCents = deltaCents;
    this.audio.playCoin();
    const dollars = Math.round(deltaCents / 100);
    const fx = this.founder?.x ?? 320;
    const fy = (this.founder?.y ?? 220) - 42;
    this.bubbles.spawn(fx, fy, "ship", `+$${dollars.toLocaleString()} ★`, true);
    if (title) {
      this.bubbles.spawn(fx + 26, fy - 8, "ship", `★ ${title.slice(0, 14)}!`, true);
    }
  }
  async setFounderOutfit(outfitId: FounderOutfitId): Promise<void> {
    if (this.founder) await this.founder.applyOutfitPalette(outfitId);
  }

  setSeasonAndWeather(season: SeasonId, weather: WeatherKind): void {
    const effectiveSeason = this.manualSeasonOverride ?? season;
    this.ambient.setSeason(effectiveSeason);
    this.ambient.setWeather(weather);
    this.audio.setRaining(weather === "rain");
    this.audio.setAmbientContext(this.ambient.getMood(), weather);
    this.loaded?.livingFilter?.setAnimationState(this.worldAnimTime, this.windGust, weather, effectiveSeason, this.calmMotion ? 0.28 : 1.0);
  }

  /** Lets the player (or Photo Mode / Chronicle) preview Spring/Summer/Fall/Winter live! Pass null to restore calendar season. */
  setSeasonPreview(season: SeasonId | null): SeasonId {
    this.manualSeasonOverride = season;
    const next = season ?? this.ambient.getSeason();
    this.ambient.setSeason(next);
    this.loaded?.livingFilter?.setAnimationState(this.worldAnimTime, this.windGust, this.ambient.getWeather(), next, this.calmMotion ? 0.28 : 1.0);
    return next;
  }

  cycleSeasonPreview(): SeasonId {
    const order: SeasonId[] = ["spring", "summer", "fall", "winter"];
    const next = order[(order.indexOf(this.ambient.getSeason()) + 1) % order.length];
    return this.setSeasonPreview(next);
  }

  petCat(): boolean {
    if (!this.loaded) return false;
    const now = performance.now();
    if (now - this.lastCatPetAt < 1000) return false;
    this.lastCatPetAt = now;
    const cs = this.loaded.manifest.catSpot;
    const cx = cs ? cs.x + cs.w * 0.5 : 476;
    const cy = cs ? cs.y + 4 : 216;
    const step = this.catInteractCount++;
    if (this.niboshiOwned && step % 2 === 1) {
      this.audio.playCatPlayChirp();
      this.ambient.triggerCatPounceBurst();
      this.bubbles.spawn(cx, cy, "heart", "Mrrp! Pounce! ✨", true);
    } else {
      this.audio.playPurr();
      this.ambient.triggerCatHeartBurst();
      this.bubbles.spawn(cx, cy, "heart", step % 2 === 0 ? "Purr~ ♥" : "Mrrp! ♥", true);
    }
    return true;
  }

  hostTeaBreakVisual(): void {
    this.audio.playTeaPour();
    if (this.loaded) {
      const spots = this.loaded.manifest.lunchSpots ?? [];
      let idx = 0;
      for (const emp of this.employees.values()) {
        if (spots.length > 0) {
          const s = spots[idx % spots.length];
          const path = this.routeThroughDoorway([emp.x, emp.y], [s.x, s.y]);
          emp.setPath(path, s.facing, false, false);
        }
        this.bubbles.spawn(emp.x, emp.y - 40, "heart", "Matcha ♥", true);
        idx++;
      }
      if (this.employees.size === 0) {
        const haru = this.npcs.get("haru");
        if (haru) this.bubbles.spawn(haru.x, haru.y - 40, "heart", "Matcha ♥", true);
      }
      if (this.founder) {
        this.bubbles.spawn(this.founder.x, this.founder.y - 42, "heart", "Tea Break ♥", true);
      }
    }
  }

  spawnHeartAt(charId: string): void {
    const actor = this.employees.get(charId) ?? this.npcs.get(charId) ?? this.founder;
    if (!actor) return;
    this.bubbles.spawn(actor.x, actor.y - 42, "heart", "♥");
  }

  spawnEmoteAt(charId: string, emote: string): void {
    const actor =
      charId === "founder"
        ? this.founder
        : this.employees.get(charId) ??
          this.npcs.get(charId) ??
          this.festivalGuests.get(charId) ??
          (this.visitor?.id === charId ? this.visitor : null);
    if (!actor) return;
    const kind: BubbleKind = emote === "♥" ? "heart" : emote === "!" ? "hype" : emote === "♪" ? "art" : "design";
    this.bubbles.spawn(actor.x, actor.y - 46, kind, emote, true);
  }

  burstFestivalCelebration(): void {
    this.audio.playBubble("ship");
    let idx = 0;
    for (const actor of [...this.npcs.values(), ...this.festivalGuests.values()]) {
      const em = FESTIVAL_CELEBRATION_EMOTES[idx++ % FESTIVAL_CELEBRATION_EMOTES.length];
      this.bubbles.spawn(actor.x, actor.y - 44, em.kind, em.txt, true);
    }
    if (this.founder) {
      this.bubbles.spawn(this.founder.x, this.founder.y - 46, "hype", "Kamakura Year 1! ✨", true);
    }
  }

  /**
   * Physically gathers ALL 10 Kamakura characters onto the lantern-lit Enoshima Pier
   * with rising floating sky lanterns, pixel harbor fireworks, and celebratory emotes!
   */
  async stageFestivalFinaleCast(): Promise<number> {
    if (this.currentScene !== "expo") await this.loadScene("expo");
    this.setMood("dusk", true);
    this.ambient.setFestivalFinaleActive(true, () => this.audio.playFireworkPop());

    if (this.founder) {
      this.founder.clearPath();
      this.founder.setPosition(FESTIVAL_FINALE_FOUNDER_POS.x, FESTIVAL_FINALE_FOUNDER_POS.y);
      this.founder.facing = FESTIVAL_FINALE_FOUNDER_POS.facing;
    }

    for (const g of FESTIVAL_FINALE_GUESTS) {
      if (this.festivalGuests.has(g.id) || this.npcs.has(g.id)) continue;
      const actor = await CharacterActor.load(g.id, g.name, `./sprites/characters/${g.file}`, () => {
        this.faceEachOther(actor);
        this.audio.playUiClick();
        this.callbacks.onCharacterClick(g.id);
      });
      actor.setPosition(g.x, g.y);
      actor.facing = g.facing;
      this.festivalGuests.set(g.id, actor);
      this.worldLayer.addChild(actor.root);
      this.barkLayer.addChild(actor.barkBox);
    }

    this.burstFestivalCelebration();
    return (this.founder ? 1 : 0) + this.npcs.size + this.festivalGuests.size;
  }

  getVisibleCharacterCount(): number {
    return (this.founder ? 1 : 0) + this.employees.size + this.npcs.size + this.festivalGuests.size + (this.visitor ? 1 : 0);
  }
  clearInteractiveSpark(): void { this.widgets.clearSpark(); }

  spawnInteractiveMoment(kind: "spark" | "bug"): void {
    if (this.currentScene !== "studio" || !this.loaded) return;
    const actors = [...this.employees.values()];
    const anchor = actors.length > 0 ? actors[Math.floor(Math.random() * actors.length)] : this.founder;
    if (anchor) this.widgets.spawnMoment(anchor.x, anchor.y, kind);
  }

  clearVisitorMiniCue(visitorId?: string): void {
    if (this.visitor && (!visitorId || this.visitor.id === visitorId)) {
      this.visitor.setMiniCue(null);
    }
  }

  async spawnAfternoonVisitor(forceVisitorId?: "aoi" | "kenji" | "mei"): Promise<string | null> {
    if (this.currentScene !== "studio" || !this.loaded || this.visitor) return null;
    const plan = selectAfternoonVisitor(this.currentDay, this.studioTier, forceVisitorId);
    const hasPendingDilemma = !loadStoryState().storyFlags[`visitor_${plan.id}`];
    const actor = await CharacterActor.load(plan.id, plan.name, plan.spritePath, () => {
      this.faceEachOther(actor);
      this.audio.playUiClick();
      this.callbacks.onVisitorClick?.(plan.id);
    });
    actor.setPosition(plan.start[0], plan.start[1]);
    actor.setMiniCue(hasPendingDilemma ? "visit" : null);
    actor.setPath([plan.target], "NE", false, false);
    this.visitor = actor;
    this.worldLayer.addChild(actor.root);
    this.barkLayer.addChild(actor.barkBox);
    this.bubbles.spawn(plan.target[0], plan.target[1] - 42, "heart", `${plan.name} visited!`, true);
    return plan.id;
  }

  burstKoiFeed(): void {
    this.audio.playKoiPlop();
    this.ambient.triggerKoiFeeding(434, 250);
    this.bubbles.spawn(418, 240, "heart", "Koi ♥", true);
    this.bubbles.spawn(438, 248, "design", "Splash!", true);
  }

  burstShrineBell(): void {
    this.audio.playShrineBell();
    this.ambient.triggerShrineBellRipple(342, 148);
    if (this.founder) this.bubbles.spawn(this.founder.x, this.founder.y - 44, "hype", "Wish Made! ★", true);
  }

  /** Triggers Enoshima Pier's 6-second Live Synth Encore with floating pixel ♪ notes & crowd emotes! */
  triggerPierEncore(switchToExpoTrack = false): void {
    this.audio.playEncoreChord();
    if (switchToExpoTrack) this.audio.setJukeboxTrack("expo");
    this.ambient.triggerPierEncore(286, 206);
    this.bubbles.spawn(292, 168, "hype", "Encore! ♪", true);
    for (const id of ["ren", "mei", "kaito", "kenji", "founder"]) {
      this.spawnEmoteAt(id, id === "ren" || id === "mei" ? "♪" : "♥");
    }
  }

  isPierEncoreActive(): boolean {
    return this.ambient.isPierEncoreActive();
  }

  hasActiveShrineBellRipple(): boolean {
    return this.ambient.hasActiveBellRipple();
  }

  /** Returns the current live viewport coordinates of a station pin hotspot (read-only helper for QA/a11y). */
  getStationScreenPoint(stationId: string): { x: number; y: number } | null {
    if (!this.loaded) return null;
    const st = this.loaded.manifest.stations.find((s) => s.id === stationId);
    if (!st) return null;
    const globalPt = this.loaded.stationPins.toGlobal({ x: st.x, y: st.y - 6 });
    const rect = this.app.canvas.getBoundingClientRect();
    return coverStageToClientPoint(globalPt.x, globalPt.y, rect, VIRTUAL_W, VIRTUAL_H);
  }

  burstExpoDemo(gameTitle: string): void {
    this.audio.playCoin();
    this.bubbles.spawn(430, 152, "hype", `Demo: ${gameTitle.slice(0, 14)}`, true);
    this.bubbles.spawn(392, 166, "heart", "Fans ♥", true);
  }

  burstBugSquash(resolved = false): void {
    if (resolved) {
      for (const emp of this.employees.values()) this.bubbles.spawn(emp.x, emp.y - 40, "code", "Fixed!");
      if (this.founder) this.bubbles.spawn(this.founder.x, this.founder.y - 42, "code", "✓ Clean!");
      return;
    }
    for (const emp of this.employees.values()) this.bubbles.spawn(emp.x, emp.y - 40, "code", "Bug Pass!");
    if (this.founder) this.bubbles.spawn(this.founder.x, this.founder.y - 42, "code", "Hunting 🐞");
  }

  burstShipCelebration(opts?: { title?: string; score?: number; isFirstLaunch?: boolean }): void {
    if (!this.loaded) return;
    this.audio.playCoin();
    const [viewMinX, viewMaxX] = this.getVisibleWorldXBounds();
    const clampBubbleX = (x: number) => Math.max(viewMinX + 46, Math.min(viewMaxX - 46, x));
    const empBubbleYs: number[] = [];
    for (const emp of this.employees.values()) {
      const empY = emp.y - 38;
      empBubbleYs.push(empY);
      this.bubbles.spawn(clampBubbleX(emp.x), empY, "ship", opts?.isFirstLaunch ? "We shipped! ♥" : "Shipped! ★", true);
    }
    if (this.founder) {
      const launchY = computeShipLaunchBubbleY(this.founder.y, empBubbleYs);
      this.bubbles.spawn(clampBubbleX(this.founder.x), launchY, "hype", "LAUNCHED!", true);
    }
    const shortTitle = opts?.title ? (opts.title.length > 24 ? `${opts.title.slice(0, 23)}…` : opts.title) : null;
    const cheerLine = shortTitle
      ? opts?.isFirstLaunch
        ? `We did it! "${shortTitle}" is out! ♥`
        : opts?.score
        ? `"${shortTitle}" (★${opts.score}/10) is out! ♥`
        : `"${shortTitle}" just launched! ♥`
      : "Our newest cartridge is out! ♥";
    const greeter = this.npcs.get("haru") ?? this.employees.get("mira") ?? [...this.npcs.values()][0] ?? null;
    if (greeter) {
      greeter.setBarkViewportXBounds(viewMinX, viewMaxX);
      this.faceEachOther(greeter);
      greeter.triggerBark(cheerLine, -12, -2);
      this.bubbles.spawn(clampBubbleX(greeter.x), greeter.y - 44, "heart", "♥", true);
    }
  }

  spawnWorkBubblesNow(): void {
    if (this.currentScene !== "studio") return;
    let idx = 0;
    for (const [eid, emp] of this.employees) {
      const kind = computeWorkBubbleKind(eid, this.activeBugsCount, this.activeDayPlan, this.bubbleCycle + idx, this.activeBuildLeadStat);
      this.bubbles.spawn(emp.x + ((idx % 2) * 8 - 4), emp.y - 38, kind);
      idx++;
    }
    if (this.founder) {
      const kind = computeWorkBubbleKind("founder", 0, this.activeDayPlan, this.bubbleCycle, this.activeBuildLeadStat);
      this.bubbles.spawn(this.founder.x, this.founder.y - 40, kind);
    }
    this.bubbleCycle += 1;
  }

  setMood(mood: LightingMood, isManual = true): void {
    if (isManual) this.manualMoodOverride = true;
    this.ambient.setMood(mood, VIRTUAL_W, VIRTUAL_H);
    this.audio.setAmbientContext(mood, this.ambient.getWeather());
    this.callbacks.onClockTick?.(Math.floor(this.minuteOfDay), this.ambient.getMood(), this.currentPhase);
  }

  focusActor(id: string): void {
    const target = id === "founder" ? this.founder : this.employees.get(id) ?? this.npcs.get(id);
    if (target) this.camera.focusPoint(target.x, target.y, 1.5);
  }

  moveFounderTo(x: number, y: number, instant = false): void {
    if (!this.founder || !this.loaded) return;
    if (instant) {
      this.founder.clearPath();
      this.founder.setPosition(x, y);
      this.camera.camX = x;
      this.camera.camY = y;
    } else {
      const path = findWalkPath([this.founder.x, this.founder.y], [x, y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path);
    }
  }

  triggerNpcBark(npcId: string, customLine?: string): string {
    const npc = this.npcs.get(npcId) ?? this.employees.get(npcId);
    return npc ? npc.triggerBark(customLine) : "";
  }

  private collectBanterActors(): Map<string, BanterActorLike> {
    const map = new Map<string, BanterActorLike>();
    for (const [id, a] of this.employees) map.set(id, a);
    for (const [id, a] of this.npcs) if (!map.has(id)) map.set(id, a);
    return map;
  }

  triggerWorldBanterNow(immediateReply = false): { speakerA: string; speakerB: string; lineA: string; lineB: string } | null {
    return this.banter.triggerNow(this.currentScene, this.collectBanterActors(), immediateReply, (p) => this.audio.playBlip(p));
  }

  private tick(rawDt: number): void {
    const dt = Math.min(0.05, rawDt);
    if (!this.loaded || !this.founder) return;

    // 1. Flowing Stardew-style clock
    if (!this.modalPaused && this.clockSpeed > 0) {
      const rate = this.clockSpeed === 2 ? 22 : 9; // in-game minutes per real second
      this.minuteOfDay = Math.min(1170, this.minuteOfDay + dt * rate);

      const nextPhase = phaseForMinute(this.minuteOfDay);
      if (nextPhase !== this.currentPhase) {
        this.currentPhase = nextPhase;
        this.applyRoutineForPhase(nextPhase, false);
      }

      if (!this.manualMoodOverride) {
        const autoMood = moodForMinute(this.minuteOfDay);
        if (autoMood !== this.ambient.getMood()) {
          this.ambient.setMood(autoMood, VIRTUAL_W, VIRTUAL_H);
          this.audio.setAmbientContext(autoMood, this.ambient.getWeather());
        }
      }

      const wholeMin = Math.floor(this.minuteOfDay);
      if (wholeMin !== this.lastReportedMinute && wholeMin % 5 === 0) {
        this.lastReportedMinute = wholeMin;
        this.callbacks.onClockTick?.(wholeMin, this.ambient.getMood(), this.currentPhase);
      }

      if (this.minuteOfDay >= 1140 && !this.endDayNotified) {
        this.endDayNotified = true;
        this.callbacks.onDayReadyToEnd?.();
      }
    }

    // 2. Founder keyboard movement & character updates
    if (!this.charactersPaused) {
      if (!this.modalPaused) {
        let dx = 0;
        let dy = 0;
        if (this.keys.has("w") || this.keys.has("arrowup")) dy -= 1;
        if (this.keys.has("s") || this.keys.has("arrowdown")) dy += 1;
        if (this.keys.has("a") || this.keys.has("arrowleft")) dx -= 1;
        if (this.keys.has("d") || this.keys.has("arrowright")) dx += 1;
        if (dx !== 0 || dy !== 0) {
          this.camera.dampPan();
          this.founder.moveDirect(dx, dy, dt, (nx, ny) => clampToWalkable(nx, ny, this.loaded!.manifest.walkablePolygons));
        } else {
          this.founder.update(dt);
        }
      }

      for (const emp of this.employees.values()) emp.update(dt);
      for (const npc of this.npcs.values()) npc.update(dt);
      for (const g of this.festivalGuests.values()) g.update(dt);
      if (this.visitor) this.visitor.update(dt);
    }

    // 2b. 15:00 Afternoon Veranda Visitor Drop-In (Day 2+ in Studio)
    if (
      this.currentScene === "studio" &&
      this.currentDay >= 2 &&
      this.minuteOfDay >= 900 &&
      this.visitorDaySpawned !== this.currentDay &&
      !this.visitor
    ) {
      this.visitorDaySpawned = this.currentDay;
      void this.spawnAfternoonVisitor();
    }

    // 2c. Ambient 2-Beat Character-to-Character World Banter (~18-24s while unpaused)
    if (!this.modalPaused && !this.charactersPaused && this.clockSpeed > 0) {
      this.banter.update(dt, this.currentScene, this.collectBanterActors(), (p) => this.audio.playBlip(p));
    }

    // 3. Periodic Game Dev Tycoon floating bubbles during active work blocks (studio only)
    if (this.currentScene === "studio" && this.activeProjectWorking && !this.modalPaused && this.clockSpeed > 0 && this.currentPhase !== "lunch" && this.currentPhase !== "evening") {
      this.bubbleTimer += dt;
      const interval = this.clockSpeed === 2 ? 0.95 : 1.55;
      if (this.bubbleTimer >= interval) {
        this.bubbleTimer = 0;
        const actors = [...this.employees.values()].filter((a) => !a.isMoving());
        if (this.founder.working) actors.push(this.founder);
        if (actors.length > 0) {
          const pick = actors[this.bubbleCycle % actors.length];
          this.bubbleCycle += 1;
          const kind = computeWorkBubbleKind(pick.id, this.activeBugsCount, this.activeDayPlan, this.bubbleCycle, this.activeBuildLeadStat);
          this.bubbles.spawn(pick.x + (Math.random() * 10 - 5), pick.y - 38, kind);
        }
      }
    }

    // 3b. Living coastal world GLSL shader & interactive world widgets
    this.worldAnimTime += dt;
    this.windGust = computeWindGust(this.worldAnimTime, this.ambient.getWeather());
    this.loaded.livingFilter?.setAnimationState(
      this.worldAnimTime,
      this.windGust,
      this.ambient.getWeather(),
      this.ambient.getSeason(),
      this.calmMotion ? 0.28 : 1.0,
    );
    this.audio.setWindGust(this.windGust);

    const [viewMinX, viewMaxX] = this.getVisibleWorldXBounds();
    this.widgets.update(dt, this.worldAnimTime, this.calmMotion, {
      scene: this.currentScene,
      tier: this.studioTier,
      founderX: this.founder.x,
      founderY: this.founder.y,
      modalPaused: this.modalPaused,
      charactersPaused: this.charactersPaused,
      canSpawnSpark:
        this.currentScene === "studio" &&
        this.activeProjectWorking &&
        !this.modalPaused &&
        this.clockSpeed > 0 &&
        this.currentPhase !== "lunch" &&
        this.currentPhase !== "evening",
      hasBugs: this.activeBugsCount > 0,
      viewBounds: [viewMinX, viewMaxX],
      onAutoSpawnSpark: (k) => this.spawnInteractiveMoment(k),
    });

    this.ambient.update(dt, this.windGust);
    if (this.currentScene === "studio") this.decor.update(this.worldAnimTime, this.ambient.getMood(), this.calmMotion);

    // Update Stardew-style walk-up station proximity label & subtle integer-pixel beacon bob
    const nearStation =
      !this.modalPaused && !this.charactersPaused
        ? findNearestStation(this.founder.x, this.founder.y, this.loaded.manifest.stations, 58)
        : null;
    this.nearbyStationId = nearStation?.id ?? null;
    this.widgets.updateNearbyFieldNote(
      this.founder.x,
      this.founder.y,
      this.modalPaused || this.charactersPaused || Boolean(this.widgets.getActivePortalId()) || Boolean(this.nearbyStationId),
      [viewMinX, viewMaxX],
    );
    const bobDy = this.calmMotion || this.charactersPaused ? 0 : Math.round(Math.sin(this.worldAnimTime * 3.0));
    for (const actor of [this.founder, ...this.employees.values(), ...this.npcs.values(), ...this.festivalGuests.values()]) {
      if (actor.barkBox.visible) actor.setBarkViewportXBounds(viewMinX, viewMaxX);
    }
    if (this.visitor?.barkBox.visible) this.visitor.setBarkViewportXBounds(viewMinX, viewMaxX);
    for (const [id, handle] of this.loaded.stationHandles) {
      const isNear = id === this.nearbyStationId;
      handle.setProximityVisible(isNear);
      if (handle.hasBeacon() || isNear) {
        handle.setViewportXBounds(viewMinX, viewMaxX);
      }
      if (handle.hasBeacon()) {
        handle.setBeaconBobOffset(bobDy);
      }
    }

    this.bubbles.update(dt);
    this.camera.update(this.cameraRoot, this.founder.x, this.founder.y, dt);
  }
}
