import { Container, Graphics } from "pixi.js";
import { getThemeMonitorPalette } from "./sceneDirector";
import type { AmbientSpec, CatSpotSpec, FestivalAtmosphereId, LightingMood, SceneId, SeasonId, WeatherKind } from "./types";

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
}

interface SteamPuff {
  originX: number;
  originY: number;
  age: number;
  life: number;
  drift: number;
  size: number;
}

interface WaterGlint {
  x: number;
  y: number;
  len: number;
  phase: number;
  speed: number;
}

interface PixelKoi {
  basin: "left" | "right";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle: number;
  speed: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bodyColor: number;
  spotColor: number;
  tailPhase: number;
}

interface PondRipple {
  x: number;
  y: number;
  age: number;
  life: number;
}

interface CoastalBird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  flapPhase: number;
  shadowOffsetY: number;
  kind: "gull" | "swallow";
  active: boolean;
  cooldown: number;
}

interface CloudShadow {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
}

interface CatHeart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

interface SkyLantern {
  x: number;
  y: number;
  vy: number;
  phase: number;
  color: number;
}

interface FireworkBurst {
  cx: number;
  cy: number;
  age: number;
  life: number;
  color: number;
  accent: number;
  rays: number;
}

interface SummerFirefly {
  baseX: number;
  baseY: number;
  rx: number;
  ry: number;
  phase: number;
  speed: number;
}

const MOOD_OVERLAY: Record<LightingMood, { color: number; alpha: number; lanternBoost: number }> = {
  morning:   { color: 0xfff5e0, alpha: 0.04, lanternBoost: 0.45 },
  afternoon: { color: 0xffe4b5, alpha: 0.06, lanternBoost: 0.55 },
  golden:    { color: 0xff8c3a, alpha: 0.16, lanternBoost: 0.98 },
  dusk:      { color: 0x162244, alpha: 0.34, lanternBoost: 1.50 },
};

const SEASON_PARTICLES: Record<SeasonId, number[]> = {
  spring: [0xf7b7cc, 0xfce0ea, 0xf29bb8, 0xfff5f8], // Sakura petals
  summer: [0xf7e7a1, 0xd8f0d8, 0xfef5d4, 0xc9e6e0], // Warm coastal motes
  fall:   [0xe88b3a, 0xd45b2c, 0xf2b857, 0xc24822], // Autumn maple leaves
  winter: [0xf4f8fc, 0xdcebf7, 0xffffff, 0xcfe2f2], // Gentle coastal snow flurries
};

const CODE_COLORS = [0x7ce8ff, 0xf6c96c, 0x9cf0a6, 0xf59bb4, 0xfff3d6];

export class AmbientEffects {
  readonly waterLayer = new Container();
  readonly fxLayer = new Container();
  readonly moodOverlay = new Graphics();

  private readonly waterGfx = new Graphics();
  private readonly fxGfx = new Graphics();
  private glints: WaterGlint[] = [];
  private petals: Petal[] = [];
  private raindrops: RainDrop[] = [];
  private puffs: SteamPuff[] = [];
  private koi: PixelKoi[] = [];
  private pondRipples: PondRipple[] = [];
  private koiFeedTarget: { x: number; y: number; timer: number } | null = null;
  private birds: CoastalBird[] = [];
  private cloudShadows: CloudShadow[] = [];
  private catHearts: CatHeart[] = [];
  private catPounceSparks: Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; color: number }> = [];
  private catPounceTimer = 0;
  private bellRipples: Array<{ x: number; y: number; age: number; life: number }> = [];
  private encoreNotes: Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; color: number }> = [];
  private encoreTimer = 0;
  private encoreStagePos: { x: number; y: number } = { x: 278, y: 204 };
  private encoreSpawnAcc = 0;
  private skyLanterns: SkyLantern[] = [];
  private fireworks: FireworkBurst[] = [];
  private fireflies: SummerFirefly[] = [];
  private festivalActive = false;
  private festivalAtmosphere: FestivalAtmosphereId = "none";
  private skyFwTimer = 0.6;
  private skyFireworks: FireworkBurst[] = [];
  private fireworkTimer = 0;
  private fireworkIdx = 0;
  private onFireworkPop?: () => void;

  private spec: AmbientSpec | null = null;
  private sceneId: SceneId = "studio";
  private studioTier: 1 | 2 = 1;
  private catSpot: CatSpotSpec | null = null;
  private catVisible = false;
  private niboshiOwned = false;
  private calmMotion = false;
  private projectActive = false;
  private activeTopicId: string | null = null;
  private launchShowcaseTopicId: string | null = null;
  private onTramBell: (() => void) | null = null;
  private skiffX = 28;
  private tramTimer = 8;
  private tramX = -52;
  private tramActive = false;

  private elapsed = 0;
  private mood: LightingMood = "morning";
  private season: SeasonId = "spring";
  private weather: WeatherKind = "breeze";
  private width = 640;
  private height = 360;

  constructor() {
    this.waterLayer.addChild(this.waterGfx);
    this.fxLayer.addChild(this.fxGfx);
  }

  configure(
    spec: AmbientSpec,
    width: number,
    height: number,
    sceneId: SceneId = "studio",
    studioTier: 1 | 2 = 1,
    catSpot: CatSpotSpec | null = null,
  ): void {
    this.spec = spec;
    this.width = width;
    this.height = height;
    this.sceneId = sceneId;
    this.studioTier = studioTier;
    this.catSpot = catSpot;
    this.catVisible = Boolean(catSpot && !catSpot.requiresUpgrade);
    this.catHearts = [];
    this.catPounceSparks = [];
    this.catPounceTimer = 0;
    this.bellRipples = [];
    this.encoreNotes = [];
    this.encoreTimer = 0;
    this.pondRipples = [];
    this.koiFeedTarget = null;
    this.skyLanterns = [];
    this.fireworks = [];
    this.festivalActive = false;
    this.fireworkTimer = 0;

    this.glints = [];
    for (const z of spec.waterZones) {
      const count = Math.max(5, Math.floor((z.w * z.h) / 1400));
      for (let i = 0; i < count; i++) {
        this.glints.push({
          x: z.x + ((i * 73 + 17) % Math.max(8, z.w - 10)),
          y: z.y + ((i * 41 + 11) % Math.max(8, z.h - 6)),
          len: 3 + (i % 4),
          phase: i * 0.9,
          speed: 1.3 + (i % 3) * 0.4,
        });
      }
    }

    this.rebuildParticles();

    this.raindrops = [];
    for (let i = 0; i < 48; i++) {
      this.raindrops.push({
        x: (i * 53 + 11) % width,
        y: (i * 37 + 19) % height,
        speed: 155 + (i % 4) * 26,
        len: 5 + (i % 3) * 2,
      });
    }

    // Warmer multi-puff rising steam (5 staggered pixel puffs per kettle / coffee / taiyaki emitter)
    this.puffs = [];
    for (const s of spec.steam) {
      for (let i = 0; i < 5; i++) {
        this.puffs.push({
          originX: s.x,
          originY: s.y,
          age: i * 0.56,
          life: 2.8,
          drift: (i - 2) * 1.15,
          size: i % 2 === 0 ? 2 : 1,
        });
      }
    }

    // 4 distinct calico/gold/crimson pixel koi inside Bamboo Hill Shrine pond
    this.koi = [];
    if (sceneId === "shrine") {
      this.koi = [
        {
          basin: "left", cx: 432, cy: 254, rx: 32, ry: 14, angle: 0.2, speed: 0.72,
          x: 464, y: 254, vx: 0, vy: 1, bodyColor: 0xf46835, spotColor: 0xfff6e8, tailPhase: 0,
        },
        {
          basin: "left", cx: 438, cy: 250, rx: 24, ry: 11, angle: 2.4, speed: -0.64,
          x: 420, y: 258, vx: 1, vy: 0, bodyColor: 0xf7c948, spotColor: 0xd94826, tailPhase: 1.7,
        },
        {
          basin: "left", cx: 428, cy: 258, rx: 28, ry: 12, angle: 4.5, speed: 0.56,
          x: 422, y: 246, vx: 1, vy: 0, bodyColor: 0xfff4e0, spotColor: 0xd6392c, tailPhase: 3.1,
        },
        {
          basin: "right", cx: 548, cy: 202, rx: 20, ry: 9, angle: 1.1, speed: 0.78,
          x: 556, y: 210, vx: -1, vy: 0, bodyColor: 0xf0a630, spotColor: 0xfff8eb, tailPhase: 4.4,
        },
      ];
    }

    // Occasional coastal seagulls & harbor swallows gliding across the bay
    this.birds = [
      { x: 40, y: 34, vx: 21, vy: 4.5, flapPhase: 0, shadowOffsetY: 24, kind: "gull", active: true, cooldown: 0 },
      { x: -30, y: 66, vx: 26, vy: -3.2, flapPhase: 2.1, shadowOffsetY: 20, kind: "swallow", active: false, cooldown: 5.5 },
    ];

    // Soft coastal cloud shadows drifting across ocean & beach
    this.cloudShadows = [
      { x: -40, y: 22, w: 96, h: 34, speed: 5.5 },
      { x: 180, y: 74, w: 78, h: 28, speed: 4.2 },
    ];

    // Warm summer dusk fireflies along studio pines, shrine pond, coastal lane & expo pier
    const ffAnchors: Array<[number, number]> =
      sceneId === "shrine"
        ? [[418, 242], [452, 256], [536, 198], [322, 232], [268, 206], [190, 224], [486, 218], [380, 268]]
        : sceneId === "expo"
        ? [[172, 196], [248, 228], [338, 184], [426, 212], [506, 236], [286, 262], [194, 246], [462, 178]]
        : [[142, 212], [214, 268], [308, 246], [428, 252], [516, 216], [568, 266], [254, 198], [386, 286]];
    this.fireflies = ffAnchors.map(([bx, by], idx) => ({
      baseX: bx,
      baseY: by,
      rx: 10 + (idx % 3) * 6,
      ry: 5 + (idx % 2) * 4,
      phase: idx * 1.37,
      speed: 0.72 + (idx % 4) * 0.22,
    }));

    this.redrawMoodOverlay();
  }

  setCatVisible(visible: boolean): void {
    this.catVisible = visible;
  }

  setNiboshiTreatsOwned(owned: boolean): void {
    this.niboshiOwned = owned;
  }

  setCalmMotion(on: boolean): void {
    this.calmMotion = on;
  }

  isCalmMotion(): boolean {
    return this.calmMotion;
  }

  setFestivalAtmosphere(mode: FestivalAtmosphereId): void {
    this.festivalAtmosphere = mode;
    if (mode === "summer_fireworks") {
      this.skyFireworks = [
        { cx: 74, cy: 36, age: 0.2, life: 1.8, color: 0xffdf6b, accent: 0xfff8dc, rays: 10 },
        { cx: 146, cy: 48, age: 0.55, life: 1.8, color: 0xff82a6, accent: 0xffe4ee, rays: 10 },
      ];
      this.skyFwTimer = 0.7;
    } else {
      this.skyFireworks = [];
    }
  }

  getFestivalAtmosphere(): FestivalAtmosphereId {
    return this.festivalAtmosphere;
  }

  setProjectActive(active: boolean, topicId?: string | null): void {
    this.projectActive = active;
    this.activeTopicId = active ? (topicId ?? this.activeTopicId ?? "gaming") : null;
  }

  setLaunchShowcaseTopic(topicId: string | null): void {
    this.launchShowcaseTopicId = topicId;
  }

  getLaunchShowcaseTopic(): string | null {
    return this.launchShowcaseTopicId;
  }

  /** Enables rising pixel sky lanterns & harbor fireworks for the Chapter 5 Enoshima Finale! */
  setTramBellCallback(fn: (() => void) | null): void {
    this.onTramBell = fn;
  }

  setFestivalFinaleActive(active: boolean, onFireworkPop?: () => void): void {
    this.festivalActive = active;
    this.onFireworkPop = onFireworkPop;
    if (!active) {
      this.skyLanterns = [];
      this.fireworks = [];
      return;
    }
    this.skyLanterns = [];
    const cols = [0xffb84d, 0xff9442, 0xffd278, 0xffa654];
    for (let i = 0; i < 12; i++) {
      this.skyLanterns.push({
        x: 24 + ((i * 53 + 17) % (this.width - 48)),
        y: 30 + ((i * 31) % 210),
        vy: 7.5 + (i % 4) * 2.1,
        phase: i * 1.15,
        color: cols[i % cols.length],
      });
    }
    // Immediate opening pair of crisp pixel fireworks over the harbor bay!
    this.fireworks = [];
    this.fireworkTimer = 0.55;
    this.spawnHarborFirework();
    this.spawnHarborFirework();
  }

  private spawnHarborFirework(): void {
    const spots: Array<[number, number, number, number]> = [
      [76, 48, 0xffdf6b, 0xfff8dc],
      [148, 38, 0xff82a6, 0xffe0ec],
      [48, 92, 0x7ce8ff, 0xe8fbff],
      [188, 52, 0xffa654, 0xffe8c2],
      [108, 32, 0xd4b0ff, 0xf5ecff],
    ];
    const [cx, cy, color, accent] = spots[this.fireworkIdx++ % spots.length];
    this.fireworks.push({ cx, cy, age: 0, life: 1.75, color, accent, rays: 12 });
    this.onFireworkPop?.();
  }

  private drawFestivalLanternsAndFireworks(dt: number, windGust: number): void {
    if (!this.festivalActive) return;

    // 1. Rising floating pixel sky lanterns with warm radial glow
    for (const l of this.skyLanterns) {
      l.y -= l.vy * dt;
      l.x += (Math.sin(this.elapsed * 1.2 + l.phase) * 3.8 + windGust * 3.5) * dt;
      if (l.y < -14) {
        l.y = this.height - 80 + ((l.phase * 23) % 60);
        l.x = 22 + ((l.phase * 89 + this.elapsed * 11) % (this.width - 44));
      }
      const lx = Math.round(l.x);
      const ly = Math.round(l.y);
      this.fxGfx.circle(lx + 1, ly + 2, 11).fill({ color: 0xffa842, alpha: 0.18 });
      this.fxGfx.circle(lx + 1, ly + 2, 6).fill({ color: 0xffd682, alpha: 0.30 });
      // Crisp 3x4 pixel paper sky lantern + bright flame core
      this.fxGfx.rect(lx, ly, 3, 4).fill({ color: l.color, alpha: 0.98 });
      this.fxGfx.rect(lx + 1, ly + 1, 1, 2).fill({ color: 0xfff8de, alpha: 1.0 });
    }

    // 2. Periodic crisp pixel harbor fireworks over Kamakura Bay
    this.fireworkTimer -= dt;
    if (this.fireworkTimer <= 0) {
      this.fireworkTimer = 1.05;
      this.spawnHarborFirework();
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += dt;
      if (fw.age >= fw.life) {
        this.fireworks.splice(i, 1);
        continue;
      }
      const t = fw.age / fw.life;
      const radius = 4 + Math.pow(t, 0.58) * 28;
      const gravity = t * t * 10;
      const alpha = Math.max(0, 1 - Math.pow(t, 1.8));

      // Warm bloom & center flash on burst frames
      if (t < 0.35) {
        this.fxGfx.circle(fw.cx, fw.cy, 12 * (1 - t * 2.2)).fill({ color: fw.accent, alpha: 0.42 });
      }
      for (let r = 0; r < fw.rays; r++) {
        const ang = (r / fw.rays) * Math.PI * 2 + (fw.cx % 3) * 0.2;
        const px = Math.round(fw.cx + Math.cos(ang) * radius);
        const py = Math.round(fw.cy + Math.sin(ang) * radius + gravity);
        const tx = Math.round(fw.cx + Math.cos(ang) * (radius * 0.68));
        const ty = Math.round(fw.cy + Math.sin(ang) * (radius * 0.68) + gravity * 0.55);
        const ix = Math.round(fw.cx + Math.cos(ang) * (radius * 0.42));
        const iy = Math.round(fw.cy + Math.sin(ang) * (radius * 0.42) + gravity * 0.3);
        this.fxGfx.rect(px, py, 2, 2).fill({ color: fw.color, alpha });
        this.fxGfx.rect(tx, ty, 2, 1).fill({ color: fw.accent, alpha: alpha * 0.88 });
        this.fxGfx.rect(ix, iy, 1, 1).fill({ color: 0xffffff, alpha: alpha * 0.7 });
      }
    }
  }

  triggerCatHeartBurst(): void {
    if (!this.catSpot) return;
    const cx = this.catSpot.x + this.catSpot.w * 0.5;
    const cy = this.catSpot.y + 4;
    for (let i = 0; i < 6; i++) {
      this.catHearts.push({
        x: cx + (i - 2.5) * 4,
        y: cy - (i % 2) * 3,
        vx: (i - 2.5) * 5.2,
        vy: -14 - (i % 3) * 4,
        age: 0,
        life: 1.25 + (i % 2) * 0.25,
      });
    }
  }

  /** Joyful Feather-Toy Pounce Sparkle when Niboshi Treats are owned (strictly clear of StaticBox!). */
  triggerCatPounceBurst(): void {
    if (!this.catSpot) return;
    const cx = this.catSpot.x + this.catSpot.w * 0.5;
    const cy = this.catSpot.y + 4;
    this.catPounceTimer = 0.9;
    const colors = [0xffe066, 0xff8a7a, 0xfff7e0, 0x8ef2d4];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      this.catPounceSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * (16 + (i % 3) * 6),
        vy: Math.sin(ang) * 10 - 12,
        age: 0,
        life: 0.72 + (i % 2) * 0.18,
        color: colors[i % colors.length],
      });
    }
    for (let i = 0; i < 4; i++) {
      this.catHearts.push({
        x: cx + (i - 1.5) * 5,
        y: cy - 3,
        vx: (i - 1.5) * 6,
        vy: -18 - (i % 2) * 4,
        age: 0,
        life: 1.15,
      });
    }
  }

  triggerKoiFeeding(targetX = 434, targetY = 250): void {
    this.koiFeedTarget = { x: targetX, y: targetY, timer: 4.6 };
    for (let i = 0; i < 3; i++) {
      this.pondRipples.push({
        x: targetX + (i - 1) * 7,
        y: targetY + (i % 2) * 4 - 2,
        age: i * 0.22,
        life: 1.45,
      });
    }
  }

  /** Concentric golden pixel acoustic rings radiating from Bamboo Hill Shrine's cedar bell! */
  triggerShrineBellRipple(x = 342, y = 148): void {
    for (let i = 0; i < 3; i++) {
      this.bellRipples.push({ x, y, age: -i * 0.28, life: 1.55 });
    }
  }

  /** 6-second Enoshima Pier Live Synth Encore with floating pixel musical notes! */
  triggerPierEncore(stageX = 278, stageY = 204): void {
    this.encoreStagePos = { x: stageX, y: stageY };
    this.encoreTimer = 6.0;
    this.encoreSpawnAcc = 0;
    const palette = [0xffcf56, 0x53d8c4, 0xff8da1, 0xfff5d6];
    for (let i = 0; i < 5; i++) {
      this.encoreNotes.push({
        x: stageX + (i - 2) * 7,
        y: stageY - 4 - (i % 2) * 4,
        vx: (i - 2) * 5.5,
        vy: -17 - (i % 3) * 3,
        age: 0,
        life: 1.45,
        color: palette[i % palette.length],
      });
    }
  }

  isPierEncoreActive(): boolean {
    return this.encoreTimer > 0 || this.encoreNotes.length > 0;
  }

  hasActiveBellRipple(): boolean {
    return this.bellRipples.length > 0;
  }

  private rebuildParticles(): void {
    if (!this.spec) return;
    const pz = this.spec.petalZone;
    const colors = SEASON_PARTICLES[this.season] ?? SEASON_PARTICLES.spring;
    this.petals = [];
    const count = this.season === "winter" ? 18 : this.season === "summer" ? 8 : 14;
    for (let i = 0; i < count; i++) {
      this.petals.push({
        x: (i * 47) % this.width,
        y: (i * 29) % Math.max(120, pz.h + 120),
        vx: this.season === "winter" ? -4 - (i % 3) * 1.5 : -9 - (i % 4) * 2.5,
        vy: this.season === "winter" ? 8 + (i % 3) * 2 : 5 + (i % 3) * 2.2,
        phase: i * 1.1,
        color: colors[i % colors.length],
      });
    }
  }

  setSeason(season: SeasonId): void {
    if (this.season === season) return;
    this.season = season;
    this.rebuildParticles();
  }

  getSeason(): SeasonId {
    return this.season;
  }

  setWeather(weather: WeatherKind): void {
    if (this.weather === weather) return;
    this.weather = weather;
    this.redrawMoodOverlay();
  }

  getWeather(): WeatherKind {
    return this.weather;
  }

  setMood(mood: LightingMood, width = this.width, height = this.height): void {
    this.mood = mood;
    this.width = width;
    this.height = height;
    this.redrawMoodOverlay();
  }

  getMood(): LightingMood {
    return this.mood;
  }

  private redrawMoodOverlay(): void {
    const cfg = MOOD_OVERLAY[this.mood];
    this.moodOverlay.clear();
    this.moodOverlay.rect(0, 0, this.width, this.height).fill({ color: cfg.color, alpha: cfg.alpha });
    if (this.weather === "rain") {
      this.moodOverlay.rect(0, 0, this.width, this.height).fill({ color: 0x22384c, alpha: 0.14 });
    }
  }

  private drawPixelHeart(gfx: Graphics, cx: number, cy: number, color: number, alpha: number): void {
    const x = Math.round(cx);
    const y = Math.round(cy);
    gfx
      .rect(x - 2, y - 1, 2, 1)
      .rect(x + 1, y - 1, 2, 1)
      .rect(x - 2, y, 5, 1)
      .rect(x - 1, y + 1, 3, 1)
      .rect(x, y + 2, 1, 1)
      .fill({ color, alpha });
  }

  private drawPixelZ(gfx: Graphics, x: number, y: number, small: boolean, alpha: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (small) {
      gfx
        .rect(rx, ry, 3, 1)
        .rect(rx + 1, ry + 1, 1, 1)
        .rect(rx, ry + 2, 3, 1)
        .fill({ color: 0xfff8eb, alpha });
    } else {
      gfx
        .rect(rx, ry, 4, 1)
        .rect(rx + 2, ry + 1, 1, 1)
        .rect(rx + 1, ry + 2, 1, 1)
        .rect(rx, ry + 3, 4, 1)
        .fill({ color: 0xfff4d6, alpha });
    }
  }

  private drawKoiAndRipples(dt: number): void {
    if (this.koiFeedTarget) {
      this.koiFeedTarget.timer -= dt;
      if (this.koiFeedTarget.timer <= 0) this.koiFeedTarget = null;
    }

    // Concentric pixel pond ripples
    for (let i = this.pondRipples.length - 1; i >= 0; i--) {
      const rp = this.pondRipples[i];
      rp.age += dt;
      if (rp.age >= rp.life) {
        this.pondRipples.splice(i, 1);
        continue;
      }
      const t = rp.age / rp.life;
      const radX = Math.round(2 + t * 11);
      const radY = Math.max(1, Math.round(radX * 0.5));
      const a = (1 - t) * 0.55;
      const rx = Math.round(rp.x);
      const ry = Math.round(rp.y);
      this.waterGfx
        .rect(rx - radX, ry, 2, 1)
        .rect(rx + radX - 2, ry, 2, 1)
        .rect(rx - Math.round(radX * 0.5), ry - radY, radX, 1)
        .rect(rx - Math.round(radX * 0.5), ry + radY, radX, 1)
        .fill({ color: 0xeaf8fc, alpha: a });
    }

    // 4 swimming pixel koi turning naturally with velocity
    for (const k of this.koi) {
      const prevX = k.x;
      const prevY = k.y;
      const feedingHere = this.koiFeedTarget && k.basin === "left";
      if (feedingHere && this.koiFeedTarget) {
        const dx = this.koiFeedTarget.x - k.x;
        const dy = this.koiFeedTarget.y - k.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          k.x += (dx / dist) * 24 * dt;
          k.y += (dy / dist) * 14 * dt;
        } else {
          k.angle += dt * 3.4;
          k.x = this.koiFeedTarget.x + Math.cos(k.angle) * 6;
          k.y = this.koiFeedTarget.y + Math.sin(k.angle) * 3.5;
        }
      } else {
        k.angle += k.speed * dt;
        // Smooth figure-8 / elliptical pond glide
        const targetX = k.cx + Math.cos(k.angle) * k.rx;
        const targetY = k.cy + Math.sin(k.angle * (k.basin === "left" ? 1.5 : 1.0)) * k.ry;
        k.x += (targetX - k.x) * Math.min(1, dt * 3.2);
        k.y += (targetY - k.y) * Math.min(1, dt * 3.2);
      }

      const dvx = k.x - prevX;
      const dvy = k.y - prevY;
      if (Math.hypot(dvx, dvy) > 0.01) {
        k.vx = dvx;
        k.vy = dvy;
      }

      const dir = Math.atan2(k.vy, k.vx);
      const fx = Math.round(Math.cos(dir));
      const fy = Math.round(Math.sin(dir));
      const px = Math.round(k.x);
      const py = Math.round(k.y);
      const wag = Math.round(Math.sin(this.elapsed * (feedingHere ? 14 : 7.5) + k.tailPhase));

      // Subtle underwater shadow 2px beneath koi
      this.waterGfx.rect(px - 2, py + 2, 5, 2).fill({ color: 0x0e2c33, alpha: 0.30 });
      // Koi head + torso + spotted saddle (1px nearest-neighbor primitives)
      this.waterGfx.rect(px + fx * 2 - 1, py + fy - 1, 2, 2).fill({ color: k.bodyColor, alpha: 0.94 });
      this.waterGfx.rect(px - 1, py - 1, 3, 2).fill({ color: k.bodyColor, alpha: 0.95 });
      this.waterGfx.rect(px, py - 1, 2, 1).fill({ color: k.spotColor, alpha: 0.96 });
      // Swishing tail fin behind velocity vector
      const tx = px - fx * 3 + (fy !== 0 ? wag : 0);
      const ty = py - fy * 2 + (fy === 0 ? wag : 0);
      this.waterGfx.rect(tx, ty, 2, 1).fill({ color: k.spotColor, alpha: 0.85 });
    }
  }

  private drawHorizonLife(dt: number): void {
    // 1. Distant passing wooden fishing skiff gliding slowly across the upper-left bay horizon (clear of StaticBox!)
    if (this.sceneId === "studio" || this.sceneId === "expo") {
      const speed = this.calmMotion ? 2.4 : 6.2;
      this.skiffX += dt * speed;
      const maxSpan = this.sceneId === "expo" ? 190 : 158;
      if (this.skiffX > maxSpan) this.skiffX = -16;
      const sx = Math.round(this.skiffX);
      const sy = Math.round((this.sceneId === "expo" ? 28 : 18) + Math.sin(this.elapsed * 2.1) * 1);
      if (sx > 2 && sx < maxSpan - 8) {
        this.waterGfx.rect(sx - 4, sy + 3, 4, 1).fill({ color: 0xeafbf7, alpha: 0.52 });
        this.waterGfx.rect(sx, sy + 2, 9, 2).fill({ color: 0x6e4326, alpha: 0.92 });
        this.waterGfx.rect(sx + 1, sy + 1, 7, 1).fill({ color: 0x8f5b36, alpha: 0.92 });
        this.waterGfx.rect(sx + 4, sy - 3, 1, 4).fill({ color: 0x3f2414, alpha: 0.9 });
        this.waterGfx.rect(sx + 5, sy - 2, 3, 3).fill({ color: 0xfff6e3, alpha: 0.92 });
      }
    }

    // 2. Occasional green-and-cream Enoden coastal tram gliding softly along far upper-left Kamakura Town edge!
    if (this.sceneId === "town") {
      if (!this.tramActive) {
        this.tramTimer -= dt * (this.calmMotion ? 0.5 : 1.0);
        if (this.tramTimer <= 0) {
          this.tramActive = true;
          this.tramX = -46;
          this.onTramBell?.();
        }
      } else {
        this.tramX += dt * (this.calmMotion ? 16 : 32);
        const tx = Math.round(this.tramX);
        const ty = 8;
        if (tx > -42 && tx < 142) {
          this.waterGfx.rect(tx, ty + 6, 30, 1).fill({ color: 0x261d17, alpha: 0.45 });
          this.waterGfx.rect(tx, ty, 14, 6).fill({ color: 0x2b6e49, alpha: 0.95 });
          this.waterGfx.rect(tx, ty + 2, 14, 2).fill({ color: 0xf6ebd2, alpha: 0.96 });
          this.waterGfx.rect(tx + 16, ty, 14, 6).fill({ color: 0x2b6e49, alpha: 0.95 });
          this.waterGfx.rect(tx + 16, ty + 2, 14, 2).fill({ color: 0xf6ebd2, alpha: 0.96 });
          for (const wx of [2, 6, 10, 18, 22, 26]) {
            this.waterGfx.rect(tx + wx, ty + 2, 2, 2).fill({ color: 0xffe89e, alpha: 0.92 });
          }
        }
        if (this.tramX > 148) {
          this.tramActive = false;
          this.tramTimer = 20;
        }
      }
    }
  }

  private drawCloudShadowsAndSunbeams(dt: number): void {
    // Soft coastal cloud shadows drifting gently over the bay water (organic stepped pixel oval, never a hard box on sand)
    if (this.weather !== "rain" && this.mood !== "dusk") {
      const shadowAlpha = this.mood === "golden" ? 0.032 : 0.038;
      for (const c of this.cloudShadows) {
        c.x += c.speed * dt;
        if (c.x > 250) c.x = -c.w - 30;
        const rx = Math.round(c.x);
        const ry = Math.round(c.y);
        if (rx < 170 && ry < 64) {
          this.waterGfx.rect(rx + 18, ry, c.w - 36, 4).fill({ color: 0x102836, alpha: shadowAlpha * 0.7 });
          this.waterGfx.rect(rx + 10, ry + 4, c.w - 20, 6).fill({ color: 0x102836, alpha: shadowAlpha });
          this.waterGfx.rect(rx + 4, ry + 10, c.w - 8, 8).fill({ color: 0x102836, alpha: shadowAlpha });
          this.waterGfx.rect(rx + 14, ry + 18, c.w - 28, 5).fill({ color: 0x102836, alpha: shadowAlpha * 0.7 });
        }
      }
    }

    // Golden-hour diagonal warm sunbeams through open shoji doors on studio scenes
    if (this.sceneId === "studio" && this.mood === "golden" && this.weather !== "rain") {
      const pulse = 0.075 + Math.sin(this.elapsed * 0.85) * 0.015;
      const sx = this.studioTier === 2 ? 256 : 318;
      const sy = this.studioTier === 2 ? 174 : 186;
      this.fxGfx
        .poly([sx, sy, sx + 56, sy - 26, sx + 128, sy + 28, sx + 64, sy + 56])
        .fill({ color: 0xffd27a, alpha: pulse });
      this.fxGfx
        .poly([sx + 16, sy + 6, sx + 52, sy - 10, sx + 106, sy + 30, sx + 68, sy + 44])
        .fill({ color: 0xfff0be, alpha: pulse * 0.75 });
    }
  }

  private drawCoastalBirds(dt: number, windGust: number): void {
    const allowBirds = this.weather !== "rain" && (this.mood === "morning" || this.mood === "afternoon" || this.mood === "golden");
    for (const b of this.birds) {
      if (!b.active) {
        if (!allowBirds) continue;
        b.cooldown -= dt;
        if (b.cooldown <= 0) {
          b.active = true;
          b.x = -16;
          b.y = b.kind === "gull" ? 20 + ((this.elapsed * 19) % 58) : 44 + ((this.elapsed * 29) % 64);
          b.vx = b.kind === "gull" ? 19 + windGust * 6 : 27 + windGust * 8;
          b.vy = b.kind === "gull" ? 2.5 : -2.2;
        }
        continue;
      }

      b.x += (b.vx + windGust * 4) * dt;
      b.y += (b.vy + Math.sin(this.elapsed * 1.6 + b.flapPhase) * 2.5) * dt;
      b.flapPhase += dt * (b.kind === "gull" ? 5.2 : 8.5);

      if (b.x > this.width + 24 || b.y < -12 || b.y > 165) {
        b.active = false;
        b.cooldown = b.kind === "gull" ? 8.5 : 11.5;
        continue;
      }

      const bx = Math.round(b.x);
      const by = Math.round(b.y);
      const wingsUp = Math.sin(b.flapPhase) > 0;
      const bodyCol = b.kind === "gull" ? 0xfff8f0 : 0x3b4d63;
      const tipCol = b.kind === "gull" ? 0x6b7c8c : 0xeef4f8;

      // Tiny soft ground/water shadow below bird
      this.fxGfx.rect(bx - 1, by + b.shadowOffsetY, 4, 1).fill({ color: 0x162630, alpha: 0.22 });

      // Crisp 2-frame flapping pixel bird
      if (wingsUp) {
        this.fxGfx
          .rect(bx - 3, by - 1, 2, 1)
          .rect(bx - 1, by, 3, 1)
          .rect(bx + 2, by - 1, 2, 1)
          .fill({ color: bodyCol, alpha: 0.95 });
        this.fxGfx.rect(bx - 3, by - 2, 1, 1).rect(bx + 3, by - 2, 1, 1).fill({ color: tipCol, alpha: 0.9 });
      } else {
        this.fxGfx
          .rect(bx - 3, by + 1, 2, 1)
          .rect(bx - 1, by, 3, 1)
          .rect(bx + 2, by + 1, 2, 1)
          .fill({ color: bodyCol, alpha: 0.95 });
        this.fxGfx.rect(bx, by, 1, 1).fill({ color: tipCol, alpha: 0.9 });
      }
    }
  }

  private drawMonitors(lanternStrength: number): void {
    if (!this.spec) return;
    for (let i = 0; i < this.spec.monitors.length; i++) {
      const m = this.spec.monitors[i];
      const mx = Math.round(m.x);
      const my = Math.round(m.y);
      const mw = Math.max(8, Math.round(m.w));
      const mh = Math.max(6, Math.round(m.h));

      if (this.sceneId === "studio" && this.projectActive) {
        // Theme-painted live dev monitor activity: scrolling theme-palette bars, mini motif & blinking cursor!
        const pal = getThemeMonitorPalette(this.activeTopicId);
        const innerX = mx + 2;
        const innerY = my + 2;
        const innerW = Math.max(4, mw - 4);
        const innerH = Math.max(4, mh - 4);
        // Subtle theme-tinted screen glow halo
        this.fxGfx.rect(mx, my, mw, mh).fill({ color: pal.glow, alpha: 0.11 * lanternStrength });

        const scrollRow = Math.floor(this.elapsed * 3.8 + i * 2);
        const rows = Math.min(4, Math.floor(innerH / 2));
        for (let r = 0; r < rows; r++) {
          const lineSeed = (scrollRow + r + i * 3) % 7;
          const lineLen = Math.max(3, Math.min(innerW - 3, Math.floor(innerW * (0.30 + ((lineSeed * 19) % 48) / 100))));
          const col = pal.bars[(scrollRow + r + i) % pal.bars.length];
          this.fxGfx.rect(innerX, innerY + r * 2, lineLen, 1).fill({ color: col, alpha: 0.56 });
        }

        // Tiny theme-matched 3x3 micro-pixel scene motif on right edge of monitor
        const rx = innerX + Math.max(2, innerW - 3);
        const phase = Math.floor(this.elapsed * 3 + i) % 2;
        if (pal.motif === "wave") {
          this.fxGfx.rect(rx, innerY + phase, 3, 1).fill({ color: pal.accent, alpha: 0.72 });
          this.fxGfx.rect(rx, innerY + 2, 3, 1).fill({ color: pal.bars[0], alpha: 0.65 });
        } else if (pal.motif === "torch" || pal.motif === "petal") {
          this.fxGfx.rect(rx + 1, innerY + (phase === 0 ? 0 : 1), 1, 2).fill({ color: pal.accent, alpha: 0.78 });
          this.fxGfx.rect(rx, innerY + 2, 3, 1).fill({ color: pal.bars[0], alpha: 0.65 });
        } else if (pal.motif === "neon") {
          this.fxGfx.rect(rx, innerY, 1, 3).fill({ color: pal.bars[0], alpha: 0.75 });
          this.fxGfx.rect(rx + 2, innerY + 1, 1, 2).fill({ color: pal.bars[1], alpha: 0.75 });
        } else {
          this.fxGfx.rect(rx, innerY, 2, 2).fill({ color: pal.accent, alpha: 0.68 });
        }

        // Blinking 1px terminal cursor
        if (Math.floor(this.elapsed * 4.2 + i) % 2 === 0) {
          this.fxGfx.rect(innerX + 2, innerY + rows * 2, 2, 1).fill({ color: 0xffffff, alpha: 0.74 });
        }
      } else if (this.sceneId === "studio" && this.launchShowcaseTopicId) {
        // Launch-week subtle theme-tinted monitor showcase confined cleanly to the screen rows (never covering desk/keyboard)
        const pal = getThemeMonitorPalette(this.launchShowcaseTopicId);
        const innerX = mx + 2;
        const innerY = my + 2;
        const innerW = Math.max(4, mw - 4);
        const screenH = Math.min(8, Math.max(4, Math.floor(mh * 0.45)));
        this.fxGfx.rect(mx, my, mw, screenH + 2).fill({ color: pal.glow, alpha: 0.08 * lanternStrength });
        const rows = Math.min(3, Math.floor(screenH / 2));
        const animTick = this.calmMotion ? 0 : Math.floor(this.elapsed * 2.2 + i);
        for (let r = 0; r < rows; r++) {
          const lineLen = Math.max(4, Math.min(innerW - 4, Math.floor(innerW * (0.45 + ((r + animTick) % 3) * 0.14))));
          const col = pal.bars[(r + i) % pal.bars.length];
          this.fxGfx.rect(innerX, innerY + r * 2, lineLen, 1).fill({ color: col, alpha: 0.48 });
        }
        const rx = innerX + Math.max(2, innerW - 3);
        const phase = animTick % 2;
        this.fxGfx.rect(rx, innerY + phase, 3, 1).fill({ color: pal.accent, alpha: 0.72 });
        this.fxGfx.rect(rx, innerY + 2, 3, 1).fill({ color: pal.bars[0], alpha: 0.60 });
      } else {
        // Gentle ambient CRT / idle screen shimmer
        const flick = 0.05 + (Math.sin(this.elapsed * 4.4 + i * 2.1) * 0.5 + 0.5) * 0.06;
        this.fxGfx.rect(mx, my, mw, mh).fill({ color: 0x8be9fd, alpha: flick * lanternStrength });
        // Crisp 1px CRT scanbar drifting slowly on arcade/shop/expo monitors
        const scanY = my + (Math.floor(this.elapsed * 6 + i * 5) % mh);
        this.fxGfx.rect(mx + 1, scanY, Math.max(2, mw - 2), 1).fill({ color: 0xe6fbff, alpha: 0.16 });
      }
    }
  }

  private drawStudioCatMicroLife(dt: number): void {
    // Update & render floating pixel hearts burst when Mikan is petted
    for (let i = this.catHearts.length - 1; i >= 0; i--) {
      const h = this.catHearts[i];
      h.age += dt;
      if (h.age >= h.life) {
        this.catHearts.splice(i, 1);
        continue;
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vx *= 0.94;
      const a = Math.sin((1 - h.age / h.life) * Math.PI * 0.85);
      this.drawPixelHeart(this.fxGfx, h.x, h.y, 0xe85d75, Math.min(0.95, a));
    }

    // Render playful Feather-Toy Pounce Sparkles
    for (let i = this.catPounceSparks.length - 1; i >= 0; i--) {
      const sp = this.catPounceSparks[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.catPounceSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 26 * dt;
      const a = Math.max(0, 1 - sp.age / sp.life);
      this.fxGfx.rect(Math.round(sp.x), Math.round(sp.y), 2, 2).fill({ color: sp.color, alpha: a });
    }
    if (this.catPounceTimer > 0) this.catPounceTimer = Math.max(0, this.catPounceTimer - dt);

    if (this.sceneId !== "studio" || !this.catSpot || !this.catVisible) return;

    const cx = Math.round(this.catSpot.x + this.catSpot.w * 0.5);
    const cy = Math.round(this.catSpot.y + 4);

    // Subtle periodic ear-twitch pixel frame every ~4.6s while resting
    const earCycle = this.elapsed % 4.6;
    if (earCycle < 0.34 && this.catPounceTimer <= 0) {
      const lift = earCycle < 0.17 ? 1 : 0;
      this.fxGfx.rect(cx - 4, cy - 2 - lift, 2, 1).fill({ color: 0xe38f3d, alpha: 0.92 });
      this.fxGfx.rect(cx + 1, cy - 2 - lift, 2, 1).fill({ color: 0xe38f3d, alpha: 0.92 });
      this.fxGfx.rect(cx - 3, cy - 1 - lift, 1, 1).fill({ color: 0xf7b2a8, alpha: 0.85 });
    }

    // Playful feather-toy wand & happy paw-hop burst during Niboshi pounce
    if (this.catPounceTimer > 0) {
      const p = 1 - this.catPounceTimer / 0.9;
      const hop = Math.round(Math.sin(p * Math.PI * 2) * 3);
      const wandX = cx - 9 + Math.round(Math.sin(p * Math.PI * 3) * 4);
      const wandY = cy - 6 - Math.abs(hop);
      this.fxGfx.rect(wandX, wandY, 4, 1).fill({ color: 0xff8c69, alpha: 0.95 });
      this.fxGfx.rect(wandX + 1, wandY - 1, 2, 1).fill({ color: 0xffe478, alpha: 0.95 });
      this.fxGfx.rect(cx - 2, cy + 2 - Math.abs(hop), 4, 2).fill({ color: 0xf7cf86, alpha: 0.92 });
    }

    // Gentle rhythmic sleeping pixel Zzz rising softly from Mikan while resting
    for (let i = 0; i < 2; i++) {
      const cycle = (this.elapsed * 0.42 + i * 0.5) % 1.0;
      const zx = cx + 6 + Math.round(Math.sin(cycle * Math.PI * 2) * 2.2) + i * 3;
      const zy = cy - 4 - Math.round(cycle * 13);
      const alpha = Math.sin(cycle * Math.PI) * 0.78;
      if (alpha > 0.12) {
        this.drawPixelZ(this.fxGfx, zx, zy, i === 0, alpha);
      }
    }

    // Subtle periodic ginger tail-flick cue every ~3.4s
    const tailCycle = this.elapsed % 3.4;
    if (tailCycle < 0.55) {
      const flick = Math.round(Math.sin((tailCycle / 0.55) * Math.PI) * 2);
      const tx = cx + 8;
      const ty = cy + 8 - flick;
      this.fxGfx.rect(tx, ty, 3, 1).fill({ color: 0xe38f3d, alpha: 0.9 });
      this.fxGfx.rect(tx + 2, ty - 1, 1, 1).fill({ color: 0xf7cf86, alpha: 0.85 });
    }

    // Mikan's Dried Niboshi Treat perk: happy little ginger bounce & floating heart glow!
    if (this.niboshiOwned) {
      const heartPulse = (this.elapsed * 0.55) % 1.0;
      if (heartPulse < 0.48) {
        const hy = cy - 6 - Math.round(heartPulse * 14);
        const hx = cx - 7 + Math.round(Math.sin(this.elapsed * 3.0) * 2);
        this.drawPixelHeart(this.fxGfx, hx, hy, 0xf28b9f, 0.72 * (1 - heartPulse * 1.4));
      }
    }
  }

  /** Renders pixel-crisp Shrine Bell acoustic waves & Enoshima Pier Live Synth Encore notes. */
  private drawBellRipplesAndEncore(dt: number): void {
    for (let i = this.bellRipples.length - 1; i >= 0; i--) {
      const r = this.bellRipples[i];
      r.age += dt;
      if (r.age < 0) continue;
      if (r.age >= r.life) {
        this.bellRipples.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const rx = Math.round(6 + t * 44);
      const ry = Math.max(3, Math.round(rx * 0.5));
      const alpha = (1 - t) * 0.78;
      const cx = Math.round(r.x);
      const cy = Math.round(r.y);
      const pts = 20;
      for (let k = 0; k < pts; k++) {
        const ang = (k / pts) * Math.PI * 2;
        const px = cx + Math.round(Math.cos(ang) * rx);
        const py = cy + Math.round(Math.sin(ang) * ry);
        this.fxGfx.rect(px, py, 2, 1).fill({ color: k % 2 === 0 ? 0xffe484 : 0xfff7d6, alpha });
      }
    }

    if (this.encoreTimer > 0) {
      this.encoreTimer = Math.max(0, this.encoreTimer - dt);
      this.encoreSpawnAcc += dt;
      if (this.encoreSpawnAcc >= 0.42) {
        this.encoreSpawnAcc = 0;
        const palette = [0xffcf56, 0x53d8c4, 0xff8da1, 0xfff5d6];
        const idx = Math.floor(this.elapsed * 7) % palette.length;
        const spread = ((Math.floor(this.elapsed * 13) % 5) - 2) * 6;
        this.encoreNotes.push({
          x: this.encoreStagePos.x + spread,
          y: this.encoreStagePos.y - 6,
          vx: spread * 0.6,
          vy: -16 - (idx % 2) * 4,
          age: 0,
          life: 1.35,
          color: palette[idx],
        });
      }
    }

    for (let i = this.encoreNotes.length - 1; i >= 0; i--) {
      const n = this.encoreNotes[i];
      n.age += dt;
      if (n.age >= n.life) {
        this.encoreNotes.splice(i, 1);
        continue;
      }
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const a = Math.sin((1 - n.age / n.life) * Math.PI * 0.85);
      const nx = Math.round(n.x + Math.sin(n.age * 6) * 2);
      const ny = Math.round(n.y);
      // Crisp 4x5 pixel eighth-note (♪) silhouette
      this.fxGfx
        .rect(nx, ny + 3, 2, 2)
        .rect(nx + 1, ny, 1, 4)
        .rect(nx + 2, ny, 2, 1)
        .rect(nx + 3, ny + 1, 1, 1)
        .fill({ color: n.color, alpha: Math.min(0.95, a) });
    }
  }

  update(dt: number, windGust = 0.25): void {
    if (!this.spec) return;
    const effDt = this.calmMotion ? dt * 0.48 : dt;
    const effGust = this.calmMotion ? windGust * 0.35 : windGust;
    this.elapsed += effDt;
    const cfg = MOOD_OVERLAY[this.mood];
    const rainBoost = this.weather === "rain" ? 1.35 : 1.0;

    // 1. Water layer: crisp pixel ocean shimmers + cloud shadows + Bamboo Hill swimming pixel koi
    this.waterGfx.clear();
    for (const g of this.glints) {
      const wave = Math.sin(this.elapsed * g.speed + g.phase);
      if (wave > 0.15) {
        const a = (0.22 + (wave - 0.15) * 0.45) * (this.weather === "rain" ? 0.65 : 1.0);
        const gx = Math.round(g.x + Math.sin(this.elapsed * 0.8 + g.phase) * 2);
        const gy = Math.round(g.y);
        this.waterGfx.rect(gx, gy, g.len, 1).fill({ color: 0xf6f0df, alpha: a });
      }
      if (this.weather === "rain" && wave > 0.65) {
        this.waterGfx.rect(Math.round(g.x) - 1, Math.round(g.y) - 1, 3, 1).fill({ color: 0xd6ecfa, alpha: 0.35 });
      }
    }
    this.drawKoiAndRipples(effDt);
    this.drawHorizonLife(effDt);
    this.drawCloudShadowsAndSunbeams(effDt);

    // 2. FX layer: radial lantern glows + live monitors + multi-puff steam + Mikan micro-life + coastal birds + wind-synced petals/rain
    this.fxGfx.clear();
    const winterLanternBoost = this.season === "winter" || this.festivalAtmosphere === "winter_lanterns" ? 1.42 : 1.0;
    const lanternStrength = cfg.lanternBoost * rainBoost * winterLanternBoost;
    const bloomStops: Array<[number, number, number]> = [
      [26, 0xff9f38, 0.025],
      [20, 0xffad42, 0.04],
      [15, 0xffbe59, 0.055],
      [11, 0xffd27a, 0.075],
      [7,  0xffe4a3, 0.10],
      [3.5, 0xfff3cf, 0.14],
    ];
    for (let i = 0; i < this.spec.lanterns.length; i++) {
      const l = this.spec.lanterns[i];
      const pulse = 0.88 + Math.sin(this.elapsed * 2.2 + i * 1.3) * 0.12;
      for (const [rad, col, baseA] of bloomStops) {
        this.fxGfx.circle(l.x, l.y, rad * Math.min(1.45, lanternStrength) * pulse).fill({
          color: col,
          alpha: Math.min(0.32, baseA * lanternStrength),
        });
      }
    }

    this.drawMonitors(lanternStrength);
    this.drawStudioCatMicroLife(effDt);
    this.drawBellRipplesAndEncore(effDt);

    // Warmer multi-puff rising steam synced subtly with sea breeze
    for (const p of this.puffs) {
      p.age = (p.age + effDt) % p.life;
      const t = p.age / p.life;
      const breezePush = effGust * t * 4.5;
      const sx = Math.round(p.originX + Math.sin(t * 5.2 + p.drift) * 2.4 + breezePush);
      const sy = Math.round(p.originY - t * 16);
      const a = Math.sin(t * Math.PI) * 0.48;
      if (a > 0.05) {
        this.fxGfx.rect(sx, sy, p.size + 1, 1).fill({ color: 0xfbf4e4, alpha: a });
        this.fxGfx.rect(sx + 1, sy - 1, p.size + 1, 1).fill({ color: 0xfff8ec, alpha: a * 0.72 });
      }
    }

    this.drawCoastalBirds(effDt, effGust);
    this.drawFestivalLanternsAndFireworks(effDt, effGust);
    this.drawFestivalSkyAtmosphere(effDt, effGust);

    // Warm pulsing Summer fireflies over grass, pines, pond & pier at golden hour / dusk
    if (this.season === "summer" && this.weather !== "rain" && (this.mood === "golden" || this.mood === "dusk")) {
      for (let i = 0; i < this.fireflies.length; i++) {
        if (this.calmMotion && i % 2 === 1) continue;
        const ff = this.fireflies[i];
        const pulse = Math.sin(this.elapsed * 2.6 + ff.phase) * 0.5 + 0.5;
        if (pulse < 0.16) continue;
        const fx = Math.round(ff.baseX + Math.sin(this.elapsed * ff.speed + ff.phase) * ff.rx);
        const fy = Math.round(ff.baseY + Math.cos(this.elapsed * ff.speed * 1.25 + ff.phase) * ff.ry);
        this.fxGfx.circle(fx, fy, 4).fill({ color: 0xffe478, alpha: pulse * 0.22 });
        this.fxGfx.rect(fx, fy, 2, 2).fill({ color: 0xfff5a8, alpha: Math.min(1, pulse * 0.95) });
      }
    }

    if (this.weather === "rain") {
      for (let i = 0; i < this.raindrops.length; i++) {
        const r = this.raindrops[i];
        r.x -= r.speed * (0.28 + effGust * 0.12) * effDt;
        r.y += r.speed * effDt;
        if (r.y > this.height + 8 || r.x < -8) {
          r.x = (r.x + this.width + 64) % (this.width + 40);
          r.y = -8 - (r.len * 2);
        }
        if (this.calmMotion && i % 2 === 1) continue;
        const rx = Math.round(r.x);
        const ry = Math.round(r.y);
        this.fxGfx.moveTo(rx, ry).lineTo(rx - 2, ry + r.len).stroke({ color: 0xd4eaf7, width: 1, alpha: 0.46 });
      }
    } else {
      const gustAccel = 1.0 + effGust * 1.15;
      for (let i = 0; i < this.petals.length; i++) {
        const pt = this.petals[i];
        pt.x += (pt.vx * gustAccel + Math.sin(this.elapsed * 1.9 + pt.phase) * 4) * effDt;
        pt.y += (pt.vy + effGust * 1.8) * effDt;
        if (pt.x < -20 || pt.y > this.height + 20) {
          pt.x = this.width * 0.25 + ((pt.phase * 97 + this.elapsed * 13) % (this.width * 0.8));
          pt.y = -6;
        }
        if (this.calmMotion && i % 2 === 1) continue;
        this.fxGfx.rect(Math.round(pt.x), Math.round(pt.y), 2, 2).fill({ color: pt.color, alpha: 0.88 });
      }
    }
  }

  /** Renders the 4 seasonal Festival Sky atmospheres cleanly over the coastal bay & sky, respecting Calm Motion! */
  private drawFestivalSkyAtmosphere(dt: number, windGust: number): void {
    const mode = this.festivalAtmosphere;
    if (mode === "none") return;

    if (mode === "sakura_night") {
      // Soft backlit pink-gold blossom gusts drifting over the bay & veranda (kept clear of static wall box!)
      const count = this.calmMotion ? 10 : 20;
      for (let i = 0; i < count; i++) {
        const speed = 14 + (i % 4) * 5;
        const px = Math.round(((i * 39 + 280 - this.elapsed * speed * (1 + windGust * 0.5)) % 360 + 360) % 360);
        const py = Math.round((i * 23 + this.elapsed * (6 + (i % 3) * 2) + Math.sin(this.elapsed * 2 + i) * 5) % 280);
        this.fxGfx.circle(px, py, 3).fill({ color: 0xffb3cf, alpha: 0.16 });
        this.fxGfx.rect(px, py, 2, 1).fill({ color: i % 2 === 0 ? 0xffd2e4 : 0xffdf99, alpha: 0.92 });
      }
      return;
    }

    if (mode === "summer_fireworks") {
      // Distant crisp pixel starburst fireworks blooming over the upper-left bay horizon + water shimmer reflections!
      this.skyFwTimer -= dt;
      if (this.skyFwTimer <= 0) {
        this.skyFwTimer = this.calmMotion ? 2.1 : 1.15;
        const spots: Array<[number, number, number, number]> = [
          [66, 32, 0xffdf6b, 0xfff8dc],
          [138, 42, 0xff82a6, 0xffe0ec],
          [98, 24, 0x7ce8ff, 0xe8fbff],
          [176, 36, 0xffa654, 0xffe8c2],
        ];
        const [cx, cy, color, accent] = spots[this.fireworkIdx++ % spots.length];
        this.skyFireworks.push({ cx, cy, age: 0, life: 1.85, color, accent, rays: this.calmMotion ? 8 : 12 });
      }
      for (let i = this.skyFireworks.length - 1; i >= 0; i--) {
        const fw = this.skyFireworks[i];
        fw.age += dt;
        if (fw.age >= fw.life) {
          this.skyFireworks.splice(i, 1);
          continue;
        }
        const t = fw.age / fw.life;
        const radius = 5 + Math.pow(t, 0.52) * 28;
        const alpha = Math.max(0, 1 - Math.pow(t, 1.85));
        if (t < 0.45) {
          this.fxGfx.circle(fw.cx, fw.cy, 15 * (1 - t * 1.6)).fill({ color: fw.color, alpha: 0.30 });
          this.fxGfx.circle(fw.cx, fw.cy, 8 * (1 - t * 1.8)).fill({ color: fw.accent, alpha: 0.48 });
        }
        for (let r = 0; r < fw.rays; r++) {
          const ang = (r / fw.rays) * Math.PI * 2;
          const px = Math.round(fw.cx + Math.cos(ang) * radius);
          const py = Math.round(fw.cy + Math.sin(ang) * radius + t * t * 7);
          this.fxGfx.rect(px, py, 2, 2).fill({ color: fw.color, alpha });
          const tx = Math.round(fw.cx + Math.cos(ang) * radius * 0.65);
          const ty = Math.round(fw.cy + Math.sin(ang) * radius * 0.65 + t * t * 4);
          this.fxGfx.rect(tx, ty, 2, 1).fill({ color: fw.accent, alpha: alpha * 0.92 });
        }
        // Reflected fireworks shimmer on the Kamakura bay water below!
        this.waterGfx.rect(Math.round(fw.cx - 10), Math.round(fw.cy + 46), 20, 2).fill({ color: fw.color, alpha: alpha * 0.55 });
        this.waterGfx.rect(Math.round(fw.cx - 6), Math.round(fw.cy + 52), 12, 1).fill({ color: fw.accent, alpha: alpha * 0.45 });
      }
      return;
    }

    if (mode === "tsukimi_moon") {
      // Luminous golden harvest moon + stepped shimmering coastal sea reflection!
      const mx = 74;
      const my = 32;
      const pulse = 0.92 + Math.sin(this.elapsed * 1.4) * 0.08;
      this.fxGfx.circle(mx, my, 24 * pulse).fill({ color: 0xffd26a, alpha: 0.14 });
      this.fxGfx.circle(mx, my, 15 * pulse).fill({ color: 0xffe89e, alpha: 0.24 });
      // Crisp pixel full harvest moon disc
      this.fxGfx.rect(mx - 6, my - 8, 13, 17).fill({ color: 0xfff3c4, alpha: 0.96 });
      this.fxGfx.rect(mx - 8, my - 6, 17, 13).fill({ color: 0xfff3c4, alpha: 0.96 });
      this.fxGfx.rect(mx - 4, my - 5, 4, 3).fill({ color: 0xf2d282, alpha: 0.55 });
      this.fxGfx.rect(mx + 2, my + 1, 3, 4).fill({ color: 0xf2d282, alpha: 0.45 });
      // Stepped moonbeam shimmer dancing across the coastal sea below
      for (let b = 0; b < 7; b++) {
        const w = Math.max(4, 22 - b * 2);
        const shimmerX = Math.round(mx - w / 2 + Math.sin(this.elapsed * 1.8 + b * 1.1) * (this.calmMotion ? 1 : 3));
        const shimmerY = my + 24 + b * 8;
        this.waterGfx.rect(shimmerX, shimmerY, w, 2).fill({ color: 0xffe89e, alpha: 0.48 - b * 0.04 });
      }
      return;
    }

    if (mode === "winter_lanterns") {
      // Crystalline snow flurries across the coastal bay & warm amber snow-globe atmosphere
      const count = this.calmMotion ? 12 : 26;
      for (let i = 0; i < count; i++) {
        const sx = Math.round(((i * 47 + Math.sin(this.elapsed * 1.4 + i) * 10 - this.elapsed * 7) % 360 + 360) % 360);
        const sy = Math.round((i * 29 + this.elapsed * (12 + (i % 3) * 4)) % this.height);
        const sz = i % 3 === 0 ? 2 : 1;
        this.fxGfx.rect(sx, sy, sz, sz).fill({ color: 0xf0f8ff, alpha: 0.88 });
      }
    }
  }
}
