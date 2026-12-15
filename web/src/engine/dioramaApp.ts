import { Application, Container, Graphics, Rectangle, Text, TextStyle, TextureStyle } from "pixi.js";
import { AmbientEffects } from "./ambientEffects";
import { StudioAudio } from "./audio";
import { CharacterActor } from "./characterActor";
import { loadDiorama, type LoadedDiorama } from "./dioramaLoader";
import { clampToWalkable, findWalkPath } from "./isoNav";
import { computeWindGust } from "./livingWorldFilter";
import { TycoonBubbles, type BubbleKind } from "./tycoonBubbles";
import {
  getDiscoveredFieldNotes,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
  WORLD_BANTER_EXCHANGES,
  type FieldNoteSpec,
} from "../ui/storyEngine";
import type { DioramaManifest, LightingMood, SceneId, SeasonId, StationSpec, UpgradeSpec, WeatherKind } from "./types";

export const VIRTUAL_W = 640;
export const VIRTUAL_H = 360;

export type DayPhase = "morning" | "lunch" | "afternoon" | "evening";

export interface DioramaCallbacks {
  onStationClick: (station: StationSpec) => void;
  onCharacterClick: (charId: string) => void;
  onUpgradeClick?: (upgrade: UpgradeSpec) => void;
  onClockTick?: (minuteOfDay: number, mood: LightingMood, phase: DayPhase) => void;
  onDayReadyToEnd?: () => void;
  onSparkClick?: () => void;
  onBugSwat?: () => void;
  onVisitorClick?: (visitorId: string) => void;
  onPortalTravel?: (targetScene: SceneId) => void;
  onFieldNoteClick?: (note: FieldNoteSpec) => void;
}

interface WalkOffPortal {
  id: string;
  targetScene: SceneId;
  label: string;
  promptX: number;
  promptY: number;
  check: (x: number, y: number) => boolean;
  autoEdge: (x: number, y: number) => boolean;
}

export function moodForMinute(minuteOfDay: number): LightingMood {
  if (minuteOfDay < 690) return "morning";     // 08:00 - 11:30
  if (minuteOfDay < 930) return "afternoon";   // 11:30 - 15:30
  if (minuteOfDay < 1065) return "golden";     // 15:30 - 17:45
  return "dusk";                               // 17:45+
}

export function phaseForMinute(minuteOfDay: number): DayPhase {
  if (minuteOfDay < 750) return "morning";     // 08:00 - 12:30
  if (minuteOfDay < 810) return "lunch";       // 12:30 - 13:30
  if (minuteOfDay < 1050) return "afternoon";  // 13:30 - 17:30
  return "evening";                            // 17:30+
}

export class DioramaApp {
  readonly app = new Application();
  readonly audio = new StudioAudio();
  private readonly cameraRoot = new Container();
  private readonly worldLayer = new Container();
  private readonly ambient = new AmbientEffects();
  private readonly bubbles = new TycoonBubbles();
  private readonly interactiveFxLayer = new Container();
  private readonly fieldNoteLayer = new Container();
  private readonly deskBugLayer = new Container();
  private readonly barkLayer = new Container();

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
  private sparkTimer = 0;
  private activeSparkNode: Container | null = null;
  private fieldNoteNodes: Array<{ spec: FieldNoteSpec; node: Container; diamond: Graphics; phase: number }> = [];
  private deskBugNodes: Array<{ node: Container; baseX: number; baseY: number; phase: number }> = [];
  private bugSwatCombo = 0;
  private keys = new Set<string>();

  private camX = VIRTUAL_W / 2;
  private camY = VIRTUAL_H / 2;
  private panOffsetX = 0;
  private panOffsetY = 0;
  private draggingPan = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private zoomTarget = 1.0;
  private zoomCurrent = 1.0;
  private activeProjectWorking = false;
  private activeBugsCount = 0;
  private activeDayPlan = "even";
  private bubbleTimer = 0;
  private bubbleCycle = 0;
  private hiredIds = new Set<string>();
  private ownedUpgradeIds = new Set<string>();
  private lastCatPetAt = 0;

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
  private banterTimer = 11;
  private banterIdx = 0;
  private pendingBanterReply: {
    actorId: string;
    line: string;
    fromX: number;
    fromY: number;
    offsetX: number;
    offsetY: number;
    delay: number;
  } | null = null;
  private activePortal: WalkOffPortal | null = null;
  private portalPromptNode: Container | null = null;
  private portalHoldSec = 0;
  private portalCooldownSec = 0;

  private callbacks: DioramaCallbacks;

  constructor(callbacks: DioramaCallbacks) {
    this.callbacks = callbacks;
    this.bubbles.onSpawn = (kind) => this.audio.playBubble(kind);
  }

  async init(mount: HTMLElement): Promise<void> {
    TextureStyle.defaultOptions.scaleMode = "nearest";
    await this.app.init({
      width: VIRTUAL_W,
      height: VIRTUAL_H,
      resolution: 1,
      antialias: false,
      roundPixels: true,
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

    // Smooth mouse/touch camera pan across full diorama (touch tap < 12px walks/interacts cleanly!)
    canvas.addEventListener("pointerdown", (e) => {
      if (this.modalPaused) return;
      this.draggingPan = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.draggingPan || this.modalPaused) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      const dragThreshold = e.pointerType === "touch" ? 12 : 6;
      if (!this.dragMoved && Math.hypot(dx, dy) > dragThreshold) this.dragMoved = true;
      if (this.dragMoved) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = VIRTUAL_W / Math.max(1, rect.width);
        const scaleY = VIRTUAL_H / Math.max(1, rect.height);
        this.panOffsetX -= (dx * scaleX) / Math.max(1, this.zoomCurrent);
        this.panOffsetY -= (dy * scaleY) / Math.max(1, this.zoomCurrent);
        this.panOffsetX = Math.max(-240, Math.min(240, this.panOffsetX));
        this.panOffsetY = Math.max(-140, Math.min(140, this.panOffsetY));
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
      }
    });
    window.addEventListener("pointerup", () => {
      this.draggingPan = false;
    });

    this.worldLayer.sortableChildren = true;
    this.ambient.waterLayer.eventMode = "none";
    this.ambient.fxLayer.eventMode = "none";
    this.bubbles.layer.eventMode = "none";
    this.barkLayer.eventMode = "none";
    this.ambient.moodOverlay.eventMode = "none";
    this.interactiveFxLayer.eventMode = "passive";
    this.fieldNoteLayer.eventMode = "passive";
    this.deskBugLayer.eventMode = "passive";
    this.interactiveFxLayer.addChild(this.fieldNoteLayer, this.deskBugLayer);

    this.cameraRoot.addChild(
      this.worldLayer,
      this.ambient.waterLayer,
      this.ambient.fxLayer,
      this.bubbles.layer,
      this.interactiveFxLayer,
      this.barkLayer,
      this.ambient.moodOverlay,
    );
    this.cameraRoot.sortableChildren = false;
    this.app.stage.addChild(this.cameraRoot);

    // Keyboard WASD + Z zoom toggle + E walk-off portal interact
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "z") this.toggleZoom();
      if (k === "e" && this.activePortal && !this.modalPaused && this.portalCooldownSec <= 0) {
        const target = this.activePortal.targetScene;
        this.clearPortalPrompt();
        this.portalCooldownSec = 1.6;
        this.audio.playUiClick();
        this.callbacks.onPortalTravel?.(target);
      }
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
    const slug =
      scene === "town"
        ? "kamakura-town"
        : scene === "shrine"
        ? "kamakura-shrine"
        : scene === "expo"
        ? "enoshima-expo"
        : tier === 2
        ? "tier2-studio-loft"
        : "tier1-seaside-studio";

    if (this.loaded?.manifest.id === slug) {
      this.currentScene = scene;
      this.audio.setScene(scene);
      return this.loaded.manifest;
    }

    this.currentScene = scene;
    this.audio.setScene(scene);
    this.panOffsetX = 0;
    this.panOffsetY = 0;

    this.worldLayer.removeChildren();
    this.barkLayer.removeChildren();
    this.clearInteractiveSpark();
    this.clearPortalPrompt();
    this.clearDeskBugs();
    this.pendingBanterReply = null;
    this.banterTimer = 10;
    this.portalCooldownSec = 1.4;
    this.employees.clear();
    this.npcs.clear();
    this.festivalGuests.clear();
    this.visitor = null;
    this.bubbles.clear();

    const loaded = await loadDiorama(
      slug,
      (st) => {
        this.audio.playUiClick();
        this.callbacks.onStationClick(st);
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

    loaded.baseSprite.on("pointerdown", (ev) => {
      if (!this.loaded || !this.founder || this.modalPaused || this.dragMoved) return;
      this.panOffsetX = 0;
      this.panOffsetY = 0;
      const worldPt = this.cameraRoot.toLocal(ev.global);
      const path = findWalkPath([this.founder.x, this.founder.y], [worldPt.x, worldPt.y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path);
    });

    if (loaded.maskSprite) this.worldLayer.addChild(loaded.maskSprite);
    this.worldLayer.addChild(loaded.baseSprite);
    for (const occ of loaded.occluderSprites) this.worldLayer.addChild(occ);
    for (const up of loaded.upgradeSprites.values()) this.worldLayer.addChild(up);
    if (loaded.catHitbox) this.worldLayer.addChild(loaded.catHitbox);
    this.worldLayer.addChild(loaded.stationPins);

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
    this.founder.setPosition(loaded.manifest.spawn.x, loaded.manifest.spawn.y);
    this.founder.facing = "SW";
    this.worldLayer.addChild(this.founder.root);

    // Spawn scene townsfolk NPCs
    for (const np of loaded.manifest.npcPatrols) {
      const actor = await CharacterActor.load(np.id, np.name, `./sprites/characters/${np.id}.png`, () => {
        if (this.founder) {
          actor.faceToward(this.founder.x, this.founder.y);
          this.founder.faceToward(actor.x, actor.y);
        }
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

    const halfW = (VIRTUAL_W / 2) / this.zoomCurrent;
    const halfH = (VIRTUAL_H / 2) / this.zoomCurrent;
    this.camX = Math.max(halfW, Math.min(VIRTUAL_W - halfW, this.founder.x));
    this.camY = Math.max(halfH, Math.min(VIRTUAL_H - halfH, this.founder.y - 16));
    this.cameraRoot.scale.set(this.zoomCurrent);
    this.cameraRoot.x = Math.round(VIRTUAL_W / 2 - this.camX * this.zoomCurrent);
    this.cameraRoot.y = Math.round(VIRTUAL_H / 2 - this.camY * this.zoomCurrent);

    if (scene === "studio") {
      await this.syncHiredEmployees([...this.hiredIds]);
      this.setOwnedUpgradeIds([...this.ownedUpgradeIds]);
      this.setProjectActive(this.activeProjectWorking, this.activeBugsCount, this.activeDayPlan);
      this.ambient.setNiboshiTreatsOwned(loadStoryState().niboshiTreatsOwned);
    }
    this.refreshFieldNotes(getDiscoveredFieldNotes());
    return loaded.manifest;
  }

  setNiboshiTreatsOwned(owned: boolean): void {
    this.ambient.setNiboshiTreatsOwned(owned);
    if (owned && this.currentScene === "studio" && this.loaded?.manifest.catSpot) {
      this.ambient.triggerCatHeartBurst();
      const cs = this.loaded.manifest.catSpot;
      this.bubbles.spawn(cs.x + cs.w * 0.5, cs.y - 4, "heart", "🐟 Niboshi ♥", true);
    }
  }

  /** Renders subtle glinting golden pixel sparkles for undiscovered Kamakura Field Notes in this diorama. */
  refreshFieldNotes(discoveredIds: Set<string>): void {
    this.fieldNoteLayer.removeChildren();
    this.fieldNoteNodes = [];
    if (!this.loaded) return;
    const slug = this.loaded.manifest.id;
    const notes = KAMAKURA_FIELD_NOTES.filter((n) => n.dioramaId === slug && !discoveredIds.has(n.id));
    for (let i = 0; i < notes.length; i++) {
      const spec = notes[i];
      const node = new Container();
      node.x = Math.round(spec.x);
      node.y = Math.round(spec.y);

      const diamond = new Graphics();
      // Crisp 1px nearest-neighbor glinting 4-point golden star sparkle
      diamond
        .rect(0, -3, 1, 7)
        .rect(-3, 0, 7, 1)
        .rect(-1, -1, 3, 3)
        .fill({ color: 0xffdf7a, alpha: 0.96 });
      diamond.rect(0, 0, 1, 1).fill({ color: 0xffffff, alpha: 1.0 });

      const tip = new Container();
      const tipTxt = new Text({
        text: `✦ ${spec.title}`,
        style: new TextStyle({
          fontFamily: '"Courier New", monospace',
          fontSize: 7,
          fontWeight: "bold",
          fill: 0xfff8eb,
        }),
      });
      tipTxt.resolution = 2;
      const tw = Math.ceil(tipTxt.width) + 10;
      const tipBg = new Graphics();
      tipBg.roundRect(-tw / 2, -18, tw, 11, 2).fill({ color: 0x2b1c12, alpha: 0.94 }).stroke({ color: 0xf2c94c, width: 1 });
      tipTxt.x = Math.round(-tipTxt.width / 2);
      tipTxt.y = -17;
      tip.addChild(tipBg, tipTxt);
      tip.visible = false;

      node.addChild(diamond, tip);
      node.eventMode = "static";
      node.cursor = "pointer";
      node.hitArea = new Rectangle(-10, -10, 20, 20);
      node.on("pointerover", () => {
        tip.visible = true;
        diamond.scale.set(1.25);
      });
      node.on("pointerout", () => {
        tip.visible = false;
        diamond.scale.set(1.0);
      });
      node.on("pointerdown", (ev) => {
        ev.stopPropagation();
        this.bubbles.spawn(spec.x, spec.y - 8, "art", "✦ Field Note!", true);
        this.callbacks.onFieldNoteClick?.(spec);
      });

      this.fieldNoteLayer.addChild(node);
      this.fieldNoteNodes.push({ spec, node, diamond, phase: i * 1.4 });
    }
  }

  getActiveFieldNoteIds(): string[] {
    return this.fieldNoteNodes.map((n) => n.spec.id);
  }

  private clearDeskBugs(): void {
    this.deskBugLayer.removeChildren();
    this.deskBugNodes = [];
  }

  private syncDeskBugs(): void {
    this.clearDeskBugs();
    if (this.currentScene !== "studio" || !this.activeProjectWorking || this.activeBugsCount <= 0) return;
    const spots: Array<[number, number]> =
      this.studioTier === 2
        ? [
            [292, 134],
            [344, 114],
            [396, 94],
          ]
        : [
            [356, 152],
            [418, 122],
            [384, 168],
          ];
    const count = Math.min(3, this.activeBugsCount);
    for (let i = 0; i < count; i++) {
      const [bx, by] = spots[i];
      const node = new Container();
      node.x = bx;
      node.y = by;
      const g = new Graphics();
      // Cute 7x6 pixel studio beetle (dark carapace, crimson shell, twin antennae)
      g.rect(-2, -3, 1, 1).rect(1, -3, 1, 1).fill({ color: 0x261412 });
      g.rect(-2, -2, 4, 4).fill({ color: 0xb83232 });
      g.rect(-1, -1, 2, 2).fill({ color: 0xf26444 });
      g.rect(-3, -1, 1, 1).rect(2, -1, 1, 1).rect(-3, 1, 1, 1).rect(2, 1, 1, 1).fill({ color: 0x261412 });
      node.addChild(g);
      node.eventMode = "static";
      node.cursor = "pointer";
      node.hitArea = new Rectangle(-9, -9, 18, 18);
      node.on("pointerdown", (ev) => {
        ev.stopPropagation();
        this.swatDeskBugNode(node);
      });
      this.deskBugLayer.addChild(node);
      this.deskBugNodes.push({ node, baseX: bx, baseY: by, phase: i * 1.9 });
    }
  }

  private swatDeskBugNode(target: Container): void {
    const idx = this.deskBugNodes.findIndex((b) => b.node === target);
    if (idx < 0) return;
    const { baseX, baseY } = this.deskBugNodes[idx];
    this.deskBugNodes.splice(idx, 1);
    this.deskBugLayer.removeChild(target);
    target.destroy({ children: true });
    this.audio.playBugSplat(this.bugSwatCombo++);
    this.bubbles.spawn(baseX, baseY - 6, "code", "Swatted! 🐞", true);
    this.callbacks.onBugSwat?.();
  }

  getActiveDeskBugCount(): number {
    return this.deskBugNodes.length;
  }

  swatFirstDeskBug(): boolean {
    if (this.deskBugNodes.length === 0) return false;
    this.swatDeskBugNode(this.deskBugNodes[0].node);
    return true;
  }

  async syncHiredEmployees(ids: string[]): Promise<void> {
    this.hiredIds = new Set(ids);
    if (!this.loaded || this.currentScene !== "studio") return;

    const spriteMap: Record<string, { file: string; name: string }> = {
      mira:     { file: "mina.png", name: "Mina" },
      theo:     { file: "theo.png", name: "Theo" },
      creative: { file: "sora.png", name: "Sora" },
    };

    for (const [eid, actor] of this.employees) {
      if (!this.hiredIds.has(eid)) {
        this.worldLayer.removeChild(actor.root);
        this.barkLayer.removeChild(actor.barkBox);
        this.employees.delete(eid);
      }
    }

    for (const eid of ids) {
      if (this.employees.has(eid) || !spriteMap[eid]) continue;
      const seat = this.loaded.manifest.seats.find((s) => s.employee === eid) ?? this.loaded.manifest.seats[0];
      const info = spriteMap[eid];
      const actor = await CharacterActor.load(eid, info.name, `./sprites/characters/${info.file}`, () => {
        if (this.founder) {
          actor.faceToward(this.founder.x, this.founder.y);
          this.founder.faceToward(actor.x, actor.y);
        }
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
    const defaultMapping: Record<string, string> = {
      studio_cat:      "standing_desk",
      devkit_rig:      "second_monitor",
      retro_arcade:    "ring_light",
      deck_arcade:     "ring_light",
      collector_shelf: "checkout_page",
      award_pedestal:  "checkout_page",
    };
    for (const u of this.loaded.manifest.upgrades) {
      const sp = this.loaded.upgradeSprites.get(u.id);
      if (!sp) continue;
      const requiredKey = u.upgradeId ?? defaultMapping[u.id] ?? u.id;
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

  setProjectActive(active: boolean, bugsCount = 0, dayPlan = "even"): void {
    const justStarted = active && !this.activeProjectWorking;
    this.activeProjectWorking = active;
    this.activeBugsCount = bugsCount;
    this.activeDayPlan = dayPlan || "even";
    this.ambient.setProjectActive(active);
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

  getMinuteOfDay(): number {
    return Math.floor(this.minuteOfDay);
  }

  getDayPhase(): DayPhase {
    return this.currentPhase;
  }

  setClockSpeed(speed: 0 | 1 | 2): void {
    this.clockSpeed = speed;
  }

  getClockSpeed(): 0 | 1 | 2 {
    return this.clockSpeed;
  }

  setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
  }

  setCharactersPaused(paused: boolean): void {
    this.charactersPaused = paused;
  }

  getWindGust(): number {
    return this.windGust;
  }

  setSeasonAndWeather(season: SeasonId, weather: WeatherKind): void {
    const effectiveSeason = this.manualSeasonOverride ?? season;
    this.ambient.setSeason(effectiveSeason);
    this.ambient.setWeather(weather);
    this.audio.setRaining(weather === "rain");
    this.audio.setAmbientContext(this.ambient.getMood(), weather);
    this.loaded?.livingFilter?.setAnimationState(this.worldAnimTime, this.windGust, weather, effectiveSeason);
  }

  /** Lets the player (or Photo Mode / Chronicle) preview Spring/Summer/Fall/Winter live! Pass null to restore calendar season. */
  setSeasonPreview(season: SeasonId | null): SeasonId {
    this.manualSeasonOverride = season;
    const next = season ?? this.ambient.getSeason();
    this.ambient.setSeason(next);
    this.loaded?.livingFilter?.setAnimationState(this.worldAnimTime, this.windGust, this.ambient.getWeather(), next);
    return next;
  }

  cycleSeasonPreview(): SeasonId {
    const order: SeasonId[] = ["spring", "summer", "fall", "winter"];
    const cur = this.ambient.getSeason();
    const next = order[(order.indexOf(cur) + 1) % order.length];
    return this.setSeasonPreview(next);
  }

  getWeather(): WeatherKind {
    return this.ambient.getWeather();
  }

  getSeason(): SeasonId {
    return this.ambient.getSeason();
  }

  petCat(): boolean {
    if (!this.loaded) return false;
    const now = performance.now();
    if (now - this.lastCatPetAt < 1200) return false;
    this.lastCatPetAt = now;
    const cs = this.loaded.manifest.catSpot;
    const cx = cs ? cs.x + cs.w * 0.5 : 476;
    const cy = cs ? cs.y + 4 : 216;
    this.audio.playPurr();
    this.ambient.triggerCatHeartBurst();
    this.bubbles.spawn(cx, cy, "heart", "♥ Purr!", true);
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
    const emotes: Array<{ kind: BubbleKind; txt: string }> = [
      { kind: "heart", txt: "♥" },
      { kind: "hype", txt: "✨" },
      { kind: "art", txt: "♪" },
    ];
    let idx = 0;
    for (const actor of [...this.npcs.values(), ...this.festivalGuests.values()]) {
      const em = emotes[idx++ % emotes.length];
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
    if (this.currentScene !== "expo") {
      await this.loadScene("expo");
    }
    this.setMood("dusk", true);
    this.ambient.setFestivalFinaleActive(true, () => this.audio.playFireworkPop());

    // Position Founder cleanly on open central pier deck clear of the synth stage pin!
    if (this.founder) {
      this.founder.clearPath();
      this.founder.setPosition(286, 214);
      this.founder.facing = "SE";
    }

    // Spawn the 6 additional Kamakura characters alongside Founder, Kenji, Mei & Kaito (10 total!)
    const guestSpecs: Array<{ id: string; name: string; file: string; x: number; y: number; facing: "SE" | "SW" | "NW" | "NE" }> = [
      { id: "mira",     name: "Mina", file: "mina.png", x: 302, y: 174, facing: "SE" },
      { id: "theo",     name: "Theo", file: "theo.png", x: 342, y: 164, facing: "SW" },
      { id: "creative", name: "Sora", file: "sora.png", x: 214, y: 212, facing: "SE" },
      { id: "haru",     name: "Haru", file: "haru.png", x: 256, y: 244, facing: "NE" },
      { id: "ren",      name: "Ren",  file: "ren.png",  x: 368, y: 254, facing: "NW" },
      { id: "aoi",      name: "Aoi",  file: "aoi.png",  x: 416, y: 228, facing: "SW" },
    ];

    for (const g of guestSpecs) {
      if (this.festivalGuests.has(g.id) || this.npcs.has(g.id)) continue;
      const actor = await CharacterActor.load(g.id, g.name, `./sprites/characters/${g.file}`, () => {
        if (this.founder) {
          actor.faceToward(this.founder.x, this.founder.y);
          this.founder.faceToward(actor.x, actor.y);
        }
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

  clearInteractiveSpark(): void {
    if (this.activeSparkNode) {
      this.interactiveFxLayer.removeChild(this.activeSparkNode);
      this.activeSparkNode.destroy({ children: true });
      this.activeSparkNode = null;
    }
  }

  spawnInteractiveMoment(kind: "spark" | "bug"): void {
    if (this.currentScene !== "studio" || !this.loaded) return;
    this.clearInteractiveSpark();
    const actors = [...this.employees.values()];
    const anchor = actors.length > 0 ? actors[Math.floor(Math.random() * actors.length)] : this.founder;
    if (!anchor) return;

    const node = new Container();
    node.x = Math.round(anchor.x + 12);
    node.y = Math.round(anchor.y - 46);
    const isBug = kind === "bug";
    const bg = new Graphics();
    bg.roundRect(-14, -12, 28, 13, 4)
      .fill({ color: isBug ? 0xa63232 : 0xf2c14e, alpha: 0.96 })
      .stroke({ color: 0x2b1c12, width: 1 });
    const txt = new Text({
      text: isBug ? "Bug!" : "Idea!",
      style: new TextStyle({
        fontFamily: '"Courier New", monospace',
        fontSize: 7,
        fontWeight: "bold",
        fill: isBug ? 0xfff8eb : 0x2b1c12,
      }),
    });
    txt.resolution = 2;
    txt.x = Math.round(-txt.width / 2);
    txt.y = -10;
    node.addChild(bg, txt);
    node.eventMode = "static";
    node.cursor = "pointer";
    node.hitArea = new Rectangle(-18, -16, 36, 22);
    node.on("pointerdown", (ev) => {
      ev.stopPropagation();
      const px = node.x;
      const py = node.y;
      this.clearInteractiveSpark();
      if (isBug) {
        this.bubbles.spawn(px, py, "code", "Swatted!");
        this.callbacks.onBugSwat?.();
      } else {
        this.bubbles.spawn(px, py, "hype", "Spark! ★");
        this.callbacks.onSparkClick?.();
      }
    });
    this.interactiveFxLayer.addChild(node);
    this.activeSparkNode = node;
  }

  async spawnAfternoonVisitor(forceVisitorId?: "aoi" | "kenji" | "mei"): Promise<string | null> {
    if (this.currentScene !== "studio" || !this.loaded || this.visitor) return null;
    const pool: Array<"aoi" | "kenji" | "mei"> = ["kenji", "aoi", "mei"];
    const vid = forceVisitorId ?? pool[this.currentDay % pool.length];
    const names: Record<string, string> = { aoi: "Aoi", kenji: "Kenji", mei: "Mei" };
    const startPt: [number, number] = this.studioTier === 2 ? [178, 280] : [206, 214];
    const targetPt: [number, number] = this.studioTier === 2 ? [250, 210] : [312, 226];
    const actor = await CharacterActor.load(vid, names[vid], `./sprites/characters/${vid}.png`, () => {
      if (this.founder) {
        actor.faceToward(this.founder.x, this.founder.y);
        this.founder.faceToward(actor.x, actor.y);
      }
      actor.setMiniCue(null);
      this.audio.playUiClick();
      this.callbacks.onVisitorClick?.(vid);
    });
    actor.setPosition(startPt[0], startPt[1]);
    actor.setMiniCue("visit");
    actor.setPath([targetPt], "NE", false, false);
    this.visitor = actor;
    this.worldLayer.addChild(actor.root);
    this.barkLayer.addChild(actor.barkBox);
    this.bubbles.spawn(targetPt[0], targetPt[1] - 42, "heart", `${names[vid]} visited!`, true);
    return vid;
  }

  burstKoiFeed(): void {
    this.audio.playKoiPlop();
    this.ambient.triggerKoiFeeding(434, 250);
    this.bubbles.spawn(418, 240, "heart", "Koi ♥", true);
    this.bubbles.spawn(438, 248, "design", "Splash!", true);
  }

  burstShrineBell(): void {
    this.audio.playShrineBell();
    if (this.founder) this.bubbles.spawn(this.founder.x, this.founder.y - 44, "hype", "Wish Made! ★", true);
  }

  burstExpoDemo(gameTitle: string): void {
    this.audio.playCoin();
    this.bubbles.spawn(430, 152, "hype", `Demo: ${gameTitle.slice(0, 14)}`, true);
    this.bubbles.spawn(392, 166, "heart", "Fans ♥", true);
  }

  burstBugSquash(): void {
    for (const emp of this.employees.values()) {
      this.bubbles.spawn(emp.x, emp.y - 40, "code", "Fixed!");
    }
    if (this.founder) {
      this.bubbles.spawn(this.founder.x, this.founder.y - 42, "code", "0 Bugs!");
    }
  }

  burstShipCelebration(): void {
    if (!this.loaded) return;
    // Only spawn SHIPPED! over occupied employee desks + Founder (never empty desks!)
    for (const emp of this.employees.values()) {
      this.bubbles.spawn(emp.x, emp.y - 40, "ship");
    }
    if (this.founder) {
      this.bubbles.spawn(this.founder.x, this.founder.y - 42, "hype", "LAUNCHED!");
    }
  }

  spawnWorkBubblesNow(): void {
    const byId: Record<string, BubbleKind[]> = {
      mira:     ["design", "hype"],
      theo:     ["code", "code", "bug"],
      creative: ["art", "design"],
    };
    let idx = 0;
    for (const [eid, emp] of this.employees) {
      const pool = byId[eid] ?? ["design", "code", "hype"];
      const kind = this.activeBugsCount > 0 && eid === "theo" && idx % 2 === 1 ? "bug" : pool[(this.bubbleCycle + idx) % pool.length];
      this.bubbles.spawn(emp.x + ((idx % 2) * 8 - 4), emp.y - 38, kind);
      idx++;
    }
    if (this.founder) {
      const fPool: BubbleKind[] = this.activeDayPlan === "tech" ? ["code"] : this.activeDayPlan === "hype" ? ["hype"] : ["design", "code", "hype"];
      this.bubbles.spawn(this.founder.x, this.founder.y - 40, fPool[this.bubbleCycle % fPool.length]);
    }
    this.bubbleCycle += 1;
  }

  setMood(mood: LightingMood, isManual = true): void {
    if (isManual) this.manualMoodOverride = true;
    this.ambient.setMood(mood, VIRTUAL_W, VIRTUAL_H);
    this.audio.setAmbientContext(mood, this.ambient.getWeather());
    this.callbacks.onClockTick?.(Math.floor(this.minuteOfDay), this.ambient.getMood(), this.currentPhase);
  }

  getMood(): LightingMood {
    return this.ambient.getMood();
  }

  toggleZoom(): number {
    this.zoomTarget = this.zoomTarget > 1.05 ? 1.0 : 1.5;
    return this.zoomTarget;
  }

  setZoom(z: number): void {
    this.zoomTarget = Math.max(1.0, Math.min(2.0, z));
  }

  getZoom(): number {
    return this.zoomTarget;
  }

  focusActor(id: string): void {
    const target = id === "founder" ? this.founder : this.employees.get(id) ?? this.npcs.get(id);
    if (!target) return;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    this.camX = target.x;
    this.camY = target.y;
    this.zoomTarget = 1.5;
  }

  moveFounderTo(x: number, y: number, instant = false): void {
    if (!this.founder || !this.loaded) return;
    if (instant) {
      this.founder.clearPath();
      this.founder.setPosition(x, y);
      this.camX = x;
      this.camY = y;
    } else {
      const path = findWalkPath([this.founder.x, this.founder.y], [x, y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path);
    }
  }

  triggerNpcBark(npcId: string, customLine?: string): string {
    const npc = this.npcs.get(npcId) ?? this.employees.get(npcId);
    return npc ? npc.triggerBark(customLine) : "";
  }

  /**
   * Fires a charming 2-beat ambient banter exchange between two characters present in the active scene.
   * Pass `immediateReply = true` when testing or capturing both floating bubbles simultaneously.
   */
  triggerWorldBanterNow(immediateReply = false): { speakerA: string; speakerB: string; lineA: string; lineB: string } | null {
    const findActor = (id: string) => this.employees.get(id) ?? this.npcs.get(id) ?? null;
    const candidates = WORLD_BANTER_EXCHANGES.filter(
      (ex) => ex.scene === this.currentScene && findActor(ex.speakerA) && findActor(ex.speakerB),
    );
    if (candidates.length === 0) return null;

    const ex = candidates[this.banterIdx++ % candidates.length];
    const actorA = findActor(ex.speakerA)!;
    const actorB = findActor(ex.speakerB)!;

    // Collision-avoidance offsets so 2-person banter bubbles sit cleanly above heads & never cover faces!
    const dx = Math.abs(actorA.x - actorB.x);
    const dy = Math.abs(actorA.y - actorB.y);
    const closeX = dx < 120;
    const closeY = dy < 58;
    const stackedVertically = dx < 56 && dy < 58;
    const aIsHigher = actorA.y <= actorB.y;
    const spreadX = stackedVertically ? 46 : closeX ? 24 : 0;
    const offAX = actorA.x <= actorB.x ? -spreadX : spreadX;
    const offBX = actorB.x < actorA.x ? -spreadX : spreadX;
    const offAY = closeX && closeY ? (aIsHigher ? -14 : 4) : -4;
    const offBY = closeX && closeY ? (aIsHigher ? 4 : -14) : -4;

    actorA.faceToward(actorB.x, actorB.y);
    actorA.triggerBark(ex.lineA, offAX, offAY);
    this.audio.playBlip(360);

    if (immediateReply) {
      actorB.faceToward(actorA.x, actorA.y);
      actorB.triggerBark(ex.lineB, offBX, offBY);
      this.pendingBanterReply = null;
    } else {
      this.pendingBanterReply = {
        actorId: ex.speakerB,
        line: ex.lineB,
        fromX: actorA.x,
        fromY: actorA.y,
        offsetX: offBX,
        offsetY: offBY,
        delay: 2.1,
      };
    }
    return { speakerA: ex.speakerA, speakerB: ex.speakerB, lineA: ex.lineA, lineB: ex.lineB };
  }

  private getScenePortals(): WalkOffPortal[] {
    if (this.currentScene === "studio") {
      if (this.studioTier === 2) {
        return [
          {
            id: "loft-to-town",
            targetScene: "town",
            label: "→ Walk to Kamakura Coastal Lane",
            promptX: 176,
            promptY: 262,
            check: (x, y) => x >= 122 && x <= 232 && y >= 274,
            autoEdge: (x, y) => x >= 128 && x <= 228 && y >= 294,
          },
        ];
      }
      return [
        {
          id: "studio-to-town",
          targetScene: "town",
          label: "→ Walk to Kamakura Coastal Lane",
          promptX: 546,
          promptY: 222,
          check: (x, y) => x >= 588 && y >= 210 && y <= 306,
          autoEdge: (x, y) => x >= 610 && y >= 210 && y <= 306,
        },
      ];
    }
    if (this.currentScene === "town") {
      return [
        {
          id: "town-to-studio",
          targetScene: "studio",
          label: "→ Return to Seaside Studio",
          promptX: 552,
          promptY: 274,
          check: (x, y) => x >= 592 && y >= 225 && y <= 354,
          autoEdge: (x, y) => x >= 616 && y >= 225 && y <= 354,
        },
        {
          id: "town-to-shrine",
          targetScene: "shrine",
          label: "→ Walk to Bamboo Hill Shrine",
          promptX: 468,
          promptY: 164,
          check: (x, y) => x >= 440 && x <= 520 && y <= 190,
          autoEdge: (x, y) => x >= 445 && x <= 515 && y <= 180,
        },
      ];
    }
    if (this.currentScene === "shrine") {
      return [
        {
          id: "shrine-to-town",
          targetScene: "town",
          label: "→ Walk to Kamakura Coastal Lane",
          promptX: 256,
          promptY: 254,
          check: (x, y) => x >= 192 && x <= 310 && y >= 266,
          autoEdge: (x, y) => x >= 196 && x <= 304 && y >= 286,
        },
      ];
    }
    return [
      {
        id: "expo-to-town",
        targetScene: "town",
        label: "→ Return to Kamakura Coastal Lane",
        promptX: 542,
        promptY: 256,
        check: (x, y) => x >= 586 && y >= 226 && y <= 332,
        autoEdge: (x, y) => x >= 608 && y >= 226 && y <= 332,
      },
    ];
  }

  private clearPortalPrompt(): void {
    if (this.portalPromptNode) {
      this.interactiveFxLayer.removeChild(this.portalPromptNode);
      this.portalPromptNode.destroy({ children: true });
      this.portalPromptNode = null;
    }
    this.activePortal = null;
    this.portalHoldSec = 0;
  }

  private showPortalPrompt(portal: WalkOffPortal): void {
    if (this.activePortal?.id === portal.id && this.portalPromptNode) return;
    this.clearPortalPrompt();
    this.activePortal = portal;

    const node = new Container();
    node.x = Math.round(portal.promptX);
    node.y = Math.round(portal.promptY);
    const txt = new Text({
      text: `${portal.label} [E]`,
      style: new TextStyle({
        fontFamily: '"Courier New", monospace',
        fontSize: 7,
        fontWeight: "bold",
        fill: 0xfff8eb,
      }),
    });
    txt.resolution = 2;
    const w = Math.ceil(txt.width) + 12;
    const clampedX = Math.max(w / 2 + 8, Math.min(VIRTUAL_W - w / 2 - 8, node.x));
    node.x = Math.round(clampedX);
    const bg = new Graphics();
    bg.roundRect(-w / 2, -13, w, 13, 3)
      .fill({ color: 0x264b48, alpha: 0.96 })
      .stroke({ color: 0xf0c26b, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 3]).fill({ color: 0xf0c26b });
    txt.x = Math.round(-txt.width / 2);
    txt.y = -11;
    node.addChild(bg, txt);
    node.eventMode = "static";
    node.cursor = "pointer";
    node.hitArea = new Rectangle(-w / 2 - 4, -17, w + 8, 22);
    node.on("pointerdown", (ev) => {
      ev.stopPropagation();
      const target = portal.targetScene;
      this.clearPortalPrompt();
      this.portalCooldownSec = 1.6;
      this.audio.playUiClick();
      this.callbacks.onPortalTravel?.(target);
    });
    this.interactiveFxLayer.addChild(node);
    this.portalPromptNode = node;
  }

  getActivePortalLabel(): string | null {
    return this.activePortal?.label ?? null;
  }

  getTier(): 1 | 2 {
    return this.studioTier;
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
          this.panOffsetX *= 0.85;
          this.panOffsetY *= 0.85;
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

    // 2c. Occasional clickable mid-day Inspiration Spark or Swattable Bug over active desks
    if (this.activeSparkNode) {
      this.activeSparkNode.y += Math.sin(performance.now() * 0.006) * 0.08;
    } else if (
      this.currentScene === "studio" &&
      this.activeProjectWorking &&
      !this.modalPaused &&
      this.clockSpeed > 0 &&
      this.currentPhase !== "lunch" &&
      this.currentPhase !== "evening"
    ) {
      this.sparkTimer += dt;
      if (this.sparkTimer >= 8.5) {
        this.sparkTimer = 0;
        this.spawnInteractiveMoment(this.activeBugsCount > 0 ? "bug" : "spark");
      }
    }

    // 2d. Ambient 2-Beat Character-to-Character World Banter (~18-24s while unpaused)
    if (!this.modalPaused && !this.charactersPaused && this.clockSpeed > 0) {
      if (this.pendingBanterReply) {
        this.pendingBanterReply.delay -= dt;
        if (this.pendingBanterReply.delay <= 0) {
          const rep = this.pendingBanterReply;
          this.pendingBanterReply = null;
          const actorB = this.employees.get(rep.actorId) ?? this.npcs.get(rep.actorId);
          if (actorB) {
            actorB.faceToward(rep.fromX, rep.fromY);
            actorB.triggerBark(rep.line, rep.offsetX, rep.offsetY);
            this.audio.playBlip(410);
          }
        }
      } else {
        this.banterTimer += dt;
        if (this.banterTimer >= 20.0) {
          this.banterTimer = 0;
          this.triggerWorldBanterNow(false);
        }
      }
    }

    // 2e. Seamless Walk-Off Scene Portals
    if (this.portalCooldownSec > 0) this.portalCooldownSec = Math.max(0, this.portalCooldownSec - dt);
    if (!this.modalPaused && this.portalCooldownSec <= 0) {
      const portals = this.getScenePortals();
      const hit = portals.find((p) => p.check(this.founder!.x, this.founder!.y)) ?? null;
      if (hit) {
        this.showPortalPrompt(hit);
        if (hit.autoEdge(this.founder.x, this.founder.y) && !this.charactersPaused) {
          this.portalHoldSec += dt;
          if (this.portalHoldSec >= 0.45) {
            const target = hit.targetScene;
            this.clearPortalPrompt();
            this.portalCooldownSec = 1.6;
            this.audio.playUiClick();
            this.callbacks.onPortalTravel?.(target);
          }
        } else {
          this.portalHoldSec = 0;
        }
      } else if (this.activePortal) {
        this.clearPortalPrompt();
      }
    }

    // 3. Periodic Game Dev Tycoon floating bubbles during active work blocks
    if (this.activeProjectWorking && !this.modalPaused && this.clockSpeed > 0 && this.currentPhase !== "lunch" && this.currentPhase !== "evening") {
      this.bubbleTimer += dt;
      const interval = this.clockSpeed === 2 ? 0.95 : 1.55;
      if (this.bubbleTimer >= interval) {
        this.bubbleTimer = 0;
        const actors = [...this.employees.values()].filter((a) => !a.isMoving());
        if (this.founder.working) actors.push(this.founder);
        if (actors.length > 0) {
          const pick = actors[this.bubbleCycle % actors.length];
          this.bubbleCycle += 1;
          let kind: BubbleKind = "design";
          if (this.activeBugsCount > 0 && this.bubbleCycle % 4 === 0) {
            kind = "bug";
          } else if (this.activeDayPlan === "design") {
            kind = "design";
          } else if (this.activeDayPlan === "tech") {
            kind = "code";
          } else if (this.activeDayPlan === "hype") {
            kind = "hype";
          } else if (pick.id === "mira") {
            kind = this.bubbleCycle % 2 === 0 ? "design" : "hype";
          } else if (pick.id === "theo") {
            kind = "code";
          } else if (pick.id === "creative") {
            kind = this.bubbleCycle % 2 === 0 ? "art" : "design";
          } else {
            const fKinds: BubbleKind[] = ["design", "code", "hype"];
            kind = fKinds[this.bubbleCycle % fKinds.length];
          }
          this.bubbles.spawn(pick.x + (Math.random() * 10 - 5), pick.y - 38, kind);
        }
      }
    }

    // 3b. Living coastal world GLSL shader (pixel-quantized wind sway, surf crawl, boat bob, lantern swing, 4-season grading)
    this.worldAnimTime += dt;
    this.windGust = computeWindGust(this.worldAnimTime, this.ambient.getWeather());
    const motionScale = this.calmMotion ? 0.28 : 1.0;
    this.loaded.livingFilter?.setAnimationState(
      this.worldAnimTime,
      this.windGust,
      this.ambient.getWeather(),
      this.ambient.getSeason(),
      motionScale,
    );
    this.audio.setWindGust(this.windGust);

    // Subtle glint pulse on undiscovered Field Notes & playful jitter on active desk bugs
    for (const fn of this.fieldNoteNodes) {
      const pulse = this.calmMotion ? 0.85 : 0.65 + Math.sin(this.worldAnimTime * 3.4 + fn.phase) * 0.35;
      fn.diamond.alpha = pulse;
      fn.node.y = Math.round(fn.spec.y + Math.sin(this.worldAnimTime * 2.2 + fn.phase) * (this.calmMotion ? 0.4 : 1.5));
    }
    for (const bug of this.deskBugNodes) {
      const ampX = this.calmMotion ? 0.7 : 2.5;
      const ampY = this.calmMotion ? 0.4 : 1.5;
      bug.node.x = Math.round(bug.baseX + Math.sin(this.worldAnimTime * 7.5 + bug.phase) * ampX);
      bug.node.y = Math.round(bug.baseY + Math.cos(this.worldAnimTime * 9.2 + bug.phase) * ampY);
    }

    this.ambient.update(dt, this.windGust);
    this.bubbles.update(dt);

    // 4. Smooth camera follow + mouse-drag pan + clamping inside the 640x360 diorama bounds
    this.zoomCurrent += (this.zoomTarget - this.zoomCurrent) * Math.min(1, dt * 8);
    const halfW = (VIRTUAL_W / 2) / this.zoomCurrent;
    const halfH = (VIRTUAL_H / 2) / this.zoomCurrent;
    const desiredX = this.founder.x + this.panOffsetX;
    const desiredY = this.founder.y - 16 + this.panOffsetY;
    const targetX = Math.max(halfW, Math.min(VIRTUAL_W - halfW, desiredX));
    const targetY = Math.max(halfH, Math.min(VIRTUAL_H - halfH, desiredY));
    this.camX += (targetX - this.camX) * Math.min(1, dt * 7);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 7);

    this.cameraRoot.scale.set(this.zoomCurrent);
    this.cameraRoot.x = Math.round(VIRTUAL_W / 2 - this.camX * this.zoomCurrent);
    this.cameraRoot.y = Math.round(VIRTUAL_H / 2 - this.camY * this.zoomCurrent);
  }
}
