import { Container, Graphics } from "pixi.js";
import type { AmbientSpec, LightingMood, SeasonId, WeatherKind } from "./types";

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
}

interface WaterGlint {
  x: number;
  y: number;
  len: number;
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
  private spec: AmbientSpec | null = null;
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

  configure(spec: AmbientSpec, width: number, height: number): void {
    this.spec = spec;
    this.width = width;
    this.height = height;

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

    this.puffs = [];
    for (const s of spec.steam) {
      for (let i = 0; i < 3; i++) {
        this.puffs.push({
          originX: s.x,
          originY: s.y,
          age: i * 0.9,
          life: 2.7,
          drift: (i - 1) * 1.6,
        });
      }
    }

    this.redrawMoodOverlay();
  }

  private rebuildParticles(): void {
    if (!this.spec) return;
    const pz = this.spec.petalZone;
    const colors = SEASON_PARTICLES[this.season] ?? SEASON_PARTICLES.spring;
    this.petals = [];
    const count = this.season === "summer" ? 8 : 14;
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
      // Soft cool coastal rain veil
      this.moodOverlay.rect(0, 0, this.width, this.height).fill({ color: 0x22384c, alpha: 0.14 });
    }
  }

  update(dt: number): void {
    if (!this.spec) return;
    this.elapsed += dt;
    const cfg = MOOD_OVERLAY[this.mood];
    const rainBoost = this.weather === "rain" ? 1.35 : 1.0;

    // 1. Crisp horizontal pixel ocean water shimmers + rain ripples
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

    // 2. Soft multi-stop feathered radial lantern glows + monitor glow + coffee steam + seasonal petals / rain
    this.fxGfx.clear();
    const lanternStrength = cfg.lanternBoost * rainBoost;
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

    for (let i = 0; i < this.spec.monitors.length; i++) {
      const m = this.spec.monitors[i];
      const flick = 0.05 + (Math.sin(this.elapsed * 5.2 + i * 2.1) * 0.5 + 0.5) * 0.07;
      this.fxGfx.rect(m.x, m.y, m.w, m.h).fill({ color: 0x8be9fd, alpha: flick * lanternStrength });
    }

    for (const p of this.puffs) {
      p.age = (p.age + dt) % p.life;
      const t = p.age / p.life;
      const sx = Math.round(p.originX + Math.sin(t * 5.5 + p.drift) * 2.2);
      const sy = Math.round(p.originY - t * 14);
      const a = Math.sin(t * Math.PI) * 0.44;
      if (a > 0.05) {
        this.fxGfx.rect(sx, sy, 2, 1).fill({ color: 0xf7f1e3, alpha: a });
        this.fxGfx.rect(sx + 1, sy - 1, 2, 1).fill({ color: 0xf7f1e3, alpha: a * 0.7 });
      }
    }

    if (this.weather === "rain") {
      for (const r of this.raindrops) {
        r.x -= r.speed * 0.28 * dt;
        r.y += r.speed * dt;
        if (r.y > this.height + 8 || r.x < -8) {
          r.x = (r.x + this.width + 64) % (this.width + 40);
          r.y = -8 - (r.len * 2);
        }
        const rx = Math.round(r.x);
        const ry = Math.round(r.y);
        this.fxGfx.moveTo(rx, ry).lineTo(rx - 2, ry + r.len).stroke({ color: 0xd4eaf7, width: 1, alpha: 0.46 });
      }
    } else {
      for (const pt of this.petals) {
        pt.x += (pt.vx + Math.sin(this.elapsed * 1.9 + pt.phase) * 4) * dt;
        pt.y += pt.vy * dt;
        if (pt.x < -20 || pt.y > this.height + 20) {
          pt.x = this.width * 0.25 + ((pt.phase * 97 + this.elapsed * 13) % (this.width * 0.8));
          pt.y = -6;
        }
        this.fxGfx.rect(Math.round(pt.x), Math.round(pt.y), 2, 2).fill({ color: pt.color, alpha: 0.88 });
      }
    }
  }
}
