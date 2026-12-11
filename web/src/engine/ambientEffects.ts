import { Container, Graphics } from "pixi.js";
import type { AmbientSpec, LightingMood } from "./types";

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: number;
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
  golden:    { color: 0xff8c3a, alpha: 0.16, lanternBoost: 0.95 },
  dusk:      { color: 0x162244, alpha: 0.34, lanternBoost: 1.45 },
};

export class AmbientEffects {
  readonly waterLayer = new Container();
  readonly fxLayer = new Container();
  readonly moodOverlay = new Graphics();

  private readonly waterGfx = new Graphics();
  private readonly fxGfx = new Graphics();
  private glints: WaterGlint[] = [];
  private petals: Petal[] = [];
  private puffs: SteamPuff[] = [];
  private spec: AmbientSpec | null = null;
  private elapsed = 0;
  private mood: LightingMood = "morning";

  constructor() {
    this.waterLayer.addChild(this.waterGfx);
    this.fxLayer.addChild(this.fxGfx);
  }

  configure(spec: AmbientSpec, width: number, height: number): void {
    this.spec = spec;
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

    this.petals = [];
    const pz = spec.petalZone;
    const petalColors = [0xe88b3a, 0xd45b2c, 0xf2b857, 0xf4d8b8];
    for (let i = 0; i < 12; i++) {
      this.petals.push({
        x: pz.x + ((i * 37) % pz.w),
        y: pz.y + ((i * 29) % pz.h),
        vx: -8 - (i % 4) * 2.5,
        vy: 5 + (i % 3) * 2.0,
        phase: i * 1.1,
        color: petalColors[i % petalColors.length],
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

    this.redrawMoodOverlay(width, height);
  }

  setMood(mood: LightingMood, width = 640, height = 360): void {
    this.mood = mood;
    this.redrawMoodOverlay(width, height);
  }

  getMood(): LightingMood {
    return this.mood;
  }

  private redrawMoodOverlay(width: number, height: number): void {
    const cfg = MOOD_OVERLAY[this.mood];
    this.moodOverlay.clear();
    this.moodOverlay.rect(0, 0, width, height).fill({ color: cfg.color, alpha: cfg.alpha });
  }

  update(dt: number): void {
    if (!this.spec) return;
    this.elapsed += dt;
    const cfg = MOOD_OVERLAY[this.mood];

    // 1. Crisp horizontal pixel ocean water shimmers
    this.waterGfx.clear();
    for (const g of this.glints) {
      const wave = Math.sin(this.elapsed * g.speed + g.phase);
      if (wave > 0.15) {
        const a = 0.22 + (wave - 0.15) * 0.45;
        const gx = Math.round(g.x + Math.sin(this.elapsed * 0.8 + g.phase) * 2);
        const gy = Math.round(g.y);
        this.waterGfx.rect(gx, gy, g.len, 1).fill({ color: 0xf6f0df, alpha: a });
      }
    }

    // 2. Lantern warm halos + monitor glow + coffee steam + drifting autumn petals
    this.fxGfx.clear();
    for (let i = 0; i < this.spec.lanterns.length; i++) {
      const l = this.spec.lanterns[i];
      const pulse = 0.86 + Math.sin(this.elapsed * 2.4 + i * 1.3) * 0.14;
      const rOuter = 18 * cfg.lanternBoost * pulse;
      const rInner = 8 * cfg.lanternBoost * pulse;
      this.fxGfx.circle(l.x, l.y, rOuter).fill({ color: 0xffb347, alpha: 0.11 * cfg.lanternBoost });
      this.fxGfx.circle(l.x, l.y, rInner).fill({ color: 0xffe6a3, alpha: 0.20 * cfg.lanternBoost });
    }

    for (let i = 0; i < this.spec.monitors.length; i++) {
      const m = this.spec.monitors[i];
      const flick = 0.05 + (Math.sin(this.elapsed * 5.2 + i * 2.1) * 0.5 + 0.5) * 0.07;
      this.fxGfx.rect(m.x, m.y, m.w, m.h).fill({ color: 0x8be9fd, alpha: flick * cfg.lanternBoost });
    }

    for (const p of this.puffs) {
      p.age = (p.age + dt) % p.life;
      const t = p.age / p.life;
      const sx = Math.round(p.originX + Math.sin(t * 5.5 + p.drift) * 2.2);
      const sy = Math.round(p.originY - t * 14);
      const a = Math.sin(t * Math.PI) * 0.42;
      if (a > 0.05) {
        this.fxGfx.rect(sx, sy, 2, 1).fill({ color: 0xf7f1e3, alpha: a });
        this.fxGfx.rect(sx + 1, sy - 1, 2, 1).fill({ color: 0xf7f1e3, alpha: a * 0.7 });
      }
    }

    const pz = this.spec.petalZone;
    for (const pt of this.petals) {
      pt.x += (pt.vx + Math.sin(this.elapsed * 1.9 + pt.phase) * 4) * dt;
      pt.y += pt.vy * dt;
      if (pt.x < pz.x - 40 || pt.y > pz.y + pz.h + 40) {
        pt.x = pz.x + pz.w * 0.5 + ((pt.phase * 53) % (pz.w * 0.6));
        pt.y = pz.y;
      }
      this.fxGfx.rect(Math.round(pt.x), Math.round(pt.y), 2, 2).fill({ color: pt.color, alpha: 0.88 });
    }
  }
}
