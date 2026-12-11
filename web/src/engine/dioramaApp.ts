import { Application, Container, TextureStyle } from "pixi.js";
import { AmbientEffects } from "./ambientEffects";
import { CharacterActor } from "./characterActor";
import { loadDiorama, type LoadedDiorama } from "./dioramaLoader";
import { clampToWalkable, findWalkPath } from "./isoNav";
import { TycoonBubbles, type BubbleKind } from "./tycoonBubbles";
import type { DioramaManifest, LightingMood, StationSpec } from "./types";

export const VIRTUAL_W = 640;
export const VIRTUAL_H = 360;

export interface DioramaCallbacks {
  onStationClick: (station: StationSpec) => void;
  onEmployeeClick: (employeeId: string) => void;
  onNpcBark?: (npcId: string, line: string) => void;
}

export class DioramaApp {
  readonly app = new Application();
  private readonly cameraRoot = new Container();
  private readonly worldLayer = new Container();
  private readonly ambient = new AmbientEffects();
  private readonly bubbles = new TycoonBubbles();
  private readonly barkLayer = new Container();

  private loaded: LoadedDiorama | null = null;
  private founder: CharacterActor | null = null;
  private employees = new Map<string, CharacterActor>();
  private npcs = new Map<string, CharacterActor>();
  private keys = new Set<string>();

  private camX = VIRTUAL_W / 2;
  private camY = VIRTUAL_H / 2;
  private zoomTarget = 1.0;
  private zoomCurrent = 1.0;
  private activeProjectWorking = false;
  private bubbleTimer = 0;
  private hiredIds = new Set<string>();
  private unlockedUpgradeCount = 0;
  private callbacks: DioramaCallbacks;

  constructor(callbacks: DioramaCallbacks) {
    this.callbacks = callbacks;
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
    canvas.style.objectFit = "contain";
    canvas.style.display = "block";
    mount.appendChild(canvas);

    this.worldLayer.sortableChildren = true;
    this.cameraRoot.addChild(
      this.worldLayer,
      this.ambient.waterLayer,
      this.ambient.fxLayer,
      this.bubbles.layer,
      this.barkLayer,
      this.ambient.moodOverlay,
    );
    this.ambient.waterLayer.zIndex = -900;
    this.ambient.fxLayer.zIndex = 920;
    this.bubbles.layer.zIndex = 960;
    this.ambient.moodOverlay.zIndex = 980;
    this.cameraRoot.sortableChildren = false;
    this.app.stage.addChild(this.cameraRoot);

    // Click-to-walk on the diorama canvas
    this.app.stage.eventMode = "static";
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on("pointerdown", (ev) => {
      if (!this.loaded || !this.founder) return;
      const worldPt = this.cameraRoot.toLocal(ev.global);
      const path = findWalkPath([this.founder.x, this.founder.y], [worldPt.x, worldPt.y], this.loaded.manifest.walkablePolygons);
      this.founder.setPath(path);
    });

    // Keyboard WASD + Z zoom toggle
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      this.keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === "z") this.toggleZoom();
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    await this.loadTier(1);
    this.app.ticker.add((ticker) => this.tick(ticker.deltaMS / 1000));
  }

  async loadTier(tier: 1 | 2): Promise<DioramaManifest> {
    const slug = tier === 2 ? "tier2-studio-loft" : "tier1-seaside-studio";
    if (this.loaded?.manifest.id === slug) return this.loaded.manifest;

    this.worldLayer.removeChildren();
    this.barkLayer.removeChildren();
    this.employees.clear();
    this.npcs.clear();
    this.bubbles.clear();

    const loaded = await loadDiorama(slug, this.callbacks.onStationClick);
    this.loaded = loaded;
    this.worldLayer.addChild(loaded.baseSprite);
    for (const occ of loaded.occluderSprites) this.worldLayer.addChild(occ);
    for (const up of loaded.upgradeSprites.values()) this.worldLayer.addChild(up);
    this.worldLayer.addChild(loaded.stationPins);

    this.ambient.configure(loaded.manifest.ambient, loaded.manifest.width, loaded.manifest.height);

    // Spawn Founder
    this.founder = await CharacterActor.load("founder", "Founder", "./sprites/characters/founder.png");
    this.founder.setPosition(loaded.manifest.spawn.x, loaded.manifest.spawn.y);
    this.founder.facing = "SW";
    this.worldLayer.addChild(this.founder.root);

    // Spawn neighborhood seaside deck NPCs
    for (const np of loaded.manifest.npcPatrols) {
      const actor = await CharacterActor.load(np.id, np.name, `./sprites/characters/${np.id}.png`, () => {
        const line = actor.triggerBark();
        this.callbacks.onNpcBark?.(np.id, line);
      });
      actor.setPosition(np.points[0][0], np.points[0][1]);
      actor.setPatrol(np.points, np.barks);
      this.npcs.set(np.id, actor);
      this.worldLayer.addChild(actor.root);
      this.barkLayer.addChild(actor.barkBox);
    }

    this.camX = this.founder.x;
    this.camY = this.founder.y;

    await this.syncHiredEmployees([...this.hiredIds]);
    this.setUnlockedUpgrades(this.unlockedUpgradeCount);
    this.setProjectActive(this.activeProjectWorking);
    return loaded.manifest;
  }

  async syncHiredEmployees(ids: string[]): Promise<void> {
    this.hiredIds = new Set(ids);
    if (!this.loaded) return;

    const spriteMap: Record<string, { file: string; name: string }> = {
      mira:     { file: "mina.png", name: "Mina" },
      theo:     { file: "theo.png", name: "Theo" },
      creative: { file: "sora.png", name: "Sora" },
    };

    // Remove unhired
    for (const [eid, actor] of this.employees) {
      if (!this.hiredIds.has(eid)) {
        this.worldLayer.removeChild(actor.root);
        this.employees.delete(eid);
      }
    }

    // Add newly hired at their isometric desks
    for (const eid of ids) {
      if (this.employees.has(eid) || !spriteMap[eid]) continue;
      const seat = this.loaded.manifest.seats.find((s) => s.employee === eid) ?? this.loaded.manifest.seats[0];
      const info = spriteMap[eid];
      const actor = await CharacterActor.load(eid, info.name, `./sprites/characters/${info.file}`, () => {
        this.callbacks.onEmployeeClick(eid);
      });
      actor.setPosition(seat.x, seat.y);
      actor.facing = seat.facing;
      actor.working = this.activeProjectWorking;
      if (this.activeProjectWorking) {
        actor.setMiniCue("code", eid === "mira" ? 0x3b7a75 : eid === "theo" ? 0x3f6594 : 0xc97b3a);
      }
      this.employees.set(eid, actor);
      this.worldLayer.addChild(actor.root);
    }
  }

  setUnlockedUpgrades(count: number): void {
    this.unlockedUpgradeCount = count;
    if (!this.loaded) return;
    let i = 0;
    for (const sp of this.loaded.upgradeSprites.values()) {
      sp.visible = i < count;
      i++;
    }
  }

  setProjectActive(active: boolean): void {
    this.activeProjectWorking = active;
    for (const [eid, emp] of this.employees) {
      emp.working = active;
      emp.setMiniCue(active ? "code" : null, eid === "mira" ? 0x3b7a75 : eid === "theo" ? 0x3f6594 : 0xc97b3a);
    }
  }

  burstShipCelebration(): void {
    if (!this.loaded) return;
    for (const seat of this.loaded.manifest.seats) {
      this.bubbles.spawn(seat.x, seat.y - 40, "ship");
    }
    if (this.founder) {
      this.bubbles.spawn(this.founder.x, this.founder.y - 42, "hype", "LAUNCHED!");
    }
  }

  spawnWorkBubblesNow(): void {
    const kinds: BubbleKind[] = ["design", "code", "art", "hype"];
    let idx = 0;
    for (const emp of this.employees.values()) {
      this.bubbles.spawn(emp.x + ((idx % 2) * 8 - 4), emp.y - 38, kinds[idx % kinds.length]);
      idx++;
    }
    if (this.founder) {
      this.bubbles.spawn(this.founder.x, this.founder.y - 40, "design");
    }
  }

  setMood(mood: LightingMood): void {
    this.ambient.setMood(mood, VIRTUAL_W, VIRTUAL_H);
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

  triggerNpcBark(npcId: string): string {
    const npc = this.npcs.get(npcId);
    return npc ? npc.triggerBark() : "";
  }

  getTier(): 1 | 2 {
    return this.loaded?.manifest.tier ?? 1;
  }

  private tick(rawDt: number): void {
    const dt = Math.min(0.05, rawDt);
    if (!this.loaded || !this.founder) return;

    // Founder keyboard movement
    let dx = 0;
    let dy = 0;
    if (this.keys.has("w") || this.keys.has("arrowup")) dy -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) dy += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) dx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) dx += 1;
    if (dx !== 0 || dy !== 0) {
      this.founder.moveDirect(dx, dy, dt, (nx, ny) => clampToWalkable(nx, ny, this.loaded!.manifest.walkablePolygons));
    } else {
      this.founder.update(dt);
    }

    for (const emp of this.employees.values()) emp.update(dt);
    for (const npc of this.npcs.values()) npc.update(dt);

    // Periodic Game Dev Tycoon floating bubbles during active builds
    if (this.activeProjectWorking) {
      this.bubbleTimer += dt;
      if (this.bubbleTimer >= 1.35) {
        this.bubbleTimer = 0;
        const actors = [...this.employees.values()];
        if (actors.length > 0) {
          const pick = actors[Math.floor(Math.random() * actors.length)];
          const pool: BubbleKind[] = pick.id === "mira" ? ["design", "hype"] : pick.id === "theo" ? ["code", "bug"] : ["art", "design"];
          const kind = pool[Math.floor(Math.random() * pool.length)];
          this.bubbles.spawn(pick.x + (Math.random() * 10 - 5), pick.y - 38, kind);
        }
      }
    }

    this.ambient.update(dt);
    this.bubbles.update(dt);

    // Smooth camera follow + clamping inside the 640x360 diorama bounds
    this.zoomCurrent += (this.zoomTarget - this.zoomCurrent) * Math.min(1, dt * 8);
    const halfW = (VIRTUAL_W / 2) / this.zoomCurrent;
    const halfH = (VIRTUAL_H / 2) / this.zoomCurrent;
    const targetX = Math.max(halfW, Math.min(VIRTUAL_W - halfW, this.founder.x));
    const targetY = Math.max(halfH, Math.min(VIRTUAL_H - halfH, this.founder.y - 16));
    this.camX += (targetX - this.camX) * Math.min(1, dt * 7);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 7);

    this.cameraRoot.scale.set(this.zoomCurrent);
    this.cameraRoot.x = Math.round(VIRTUAL_W / 2 - this.camX * this.zoomCurrent);
    this.cameraRoot.y = Math.round(VIRTUAL_H / 2 - this.camY * this.zoomCurrent);
  }
}
