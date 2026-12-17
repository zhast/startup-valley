import type { StudioAudio } from "../engine/audio";
import { isGoldBoxArt, renderBoxArtDataUrl } from "./boxArt";
import { topicName, typeName } from "./japaneseTheme";
import {
  getCrtGenreMode,
  getCrtHighScore,
  getCrtMedalTier,
  recordCrtHighScore,
  type CrtGenreModeId,
  type CrtMedalTier,
} from "./storyEngine";

export interface CrtCartridgeSpec {
  id: string;
  title: string;
  topicId: string;
  typeId: string;
  score?: number | null;
  isSequel?: boolean;
  isPrototype?: boolean;
  isDevBuild?: boolean;
  buildNote?: string | null;
  shellId?: string | null;
  stickerId?: string | null;
  onClose?: (finalScore: number) => void;
}

interface CrtEntity {
  x: number;
  y: number;
  vx: number;
  kind: "obstacle" | "bonus";
  collected?: boolean;
  seed: number;
}

interface CrtSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  label?: string;
}

interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  horizon: string;
  groundTop: string;
  groundBot: string;
  accent: string;
  heroA: string;
  heroB: string;
  obstacle: string;
  bonus: string;
  actionVerb: string;
  tagline: string;
}

const THEME_PALETTES: Record<string, ThemePalette> = {
  gaming: {
    skyTop: "#1a1326",
    skyMid: "#291e3a",
    skyBot: "#3b2c4c",
    horizon: "#4a3856",
    groundTop: "#6d586e",
    groundBot: "#433447",
    accent: "#ffae42",
    heroA: "#68c7ff",
    heroB: "#eef6ff",
    obstacle: "#59cf6a",
    bonus: "#ffd94a",
    actionVerb: "JUMP SLIME",
    tagline: "Torchlit Pixel Dungeon · Leap slimes & grab gold!",
  },
  fitness: {
    skyTop: "#3694d6",
    skyMid: "#62bce8",
    skyBot: "#b3e5f8",
    horizon: "#2b949c",
    groundTop: "#1f7e8a",
    groundBot: "#155a66",
    accent: "#fff0a8",
    heroA: "#ff6b52",
    heroB: "#fff7e6",
    obstacle: "#ffffff",
    bonus: "#ffe159",
    actionVerb: "CARVE WAVE",
    tagline: "Kamakura Bay Surf · Ride turquoise swells & leap gulls!",
  },
  cooking: {
    skyTop: "#42271b",
    skyMid: "#5c3624",
    skyBot: "#7d4d31",
    horizon: "#b57442",
    groundTop: "#d99e62",
    groundBot: "#a86b38",
    accent: "#ff8c42",
    heroA: "#fff6e5",
    heroB: "#d44a38",
    obstacle: "#6e4b34",
    bonus: "#ffe066",
    actionVerb: "SLIDE BOWL",
    tagline: "Kamakura Ramen Counter · Slide hot bowls to hungry regulars!",
  },
  trading: {
    skyTop: "#5289c7",
    skyMid: "#89b7e3",
    skyBot: "#f5d8ce",
    horizon: "#6a7ea8",
    groundTop: "#4d5966",
    groundBot: "#323b45",
    accent: "#f7b3c9",
    heroA: "#f7fbff",
    heroB: "#2566b8",
    obstacle: "#f288a8",
    bonus: "#ffe066",
    actionVerb: "TURBO CHIME",
    tagline: "Shinkansen Express · Race past Mt. Fuji & cherry blossoms!",
  },
  crypto: {
    skyTop: "#120c26",
    skyMid: "#221242",
    skyBot: "#3d185e",
    horizon: "#ff3b9a",
    groundTop: "#1c2242",
    groundBot: "#0e1226",
    accent: "#40f2ff",
    heroA: "#40f2ff",
    heroB: "#ff4db8",
    obstacle: "#ff425b",
    bonus: "#ffe95c",
    actionVerb: "NEON DASH",
    tagline: "Cyber Tokyo Rooftops · Dash over synth beams & grab shards!",
  },
  study_notes: {
    skyTop: "#589ad6",
    skyMid: "#94c7eb",
    skyBot: "#fce3d2",
    horizon: "#4a8e8a",
    groundTop: "#b89f7d",
    groundBot: "#877153",
    accent: "#f7a8c4",
    heroA: "#2a3e66",
    heroB: "#fff8eb",
    obstacle: "#4c8a56",
    bonus: "#ffdf6b",
    actionVerb: "PEDAL HOP",
    tagline: "Kamakura After-School · Pedal by the Enoden sea track!",
  },
  reselling: {
    skyTop: "#425978",
    skyMid: "#7c8ea8",
    skyBot: "#f0c999",
    horizon: "#9c6c47",
    groundTop: "#c4a374",
    groundBot: "#8f7047",
    accent: "#f2a93b",
    heroA: "#d95b38",
    heroB: "#fff4d9",
    obstacle: "#6e4e35",
    bonus: "#ffe159",
    actionVerb: "GRAB CURIO",
    tagline: "Shrine Flea Market · Snag sparkling vintage treasures!",
  },
  sneakers: {
    skyTop: "#365694",
    skyMid: "#6286bf",
    skyBot: "#f2a979",
    horizon: "#545b75",
    groundTop: "#7c818f",
    groundBot: "#515563",
    accent: "#ff7847",
    heroA: "#ff6933",
    heroB: "#f7f7ff",
    obstacle: "#ff9b30",
    bonus: "#52f0c8",
    actionVerb: "KICKFLIP",
    tagline: "Shibuya Street Skate · Pop kickflips over rails & cones!",
  },
  dating: {
    skyTop: "#20234d",
    skyMid: "#3e376b",
    skyBot: "#874f72",
    horizon: "#d98268",
    groundTop: "#6b5469",
    groundBot: "#453447",
    accent: "#ffb8c9",
    heroA: "#f285a2",
    heroB: "#fff2f6",
    obstacle: "#d94e4e",
    bonus: "#ffe478",
    actionVerb: "CATCH WISH",
    tagline: "Enoshima Festival Night · Catch glowing lanterns & hearts!",
  },
  sports_betting: {
    skyTop: "#3d271c",
    skyMid: "#5e3d2a",
    skyBot: "#875a3c",
    horizon: "#c99653",
    groundTop: "#e3c58f",
    groundBot: "#b3915a",
    accent: "#e34f3b",
    heroA: "#f2c399",
    heroB: "#2b4d78",
    obstacle: "#c93b2b",
    bonus: "#ffd94a",
    actionVerb: "STOMP RING",
    tagline: "Kamakura Dojo Ring · Stomp salt bursts & claim gold banners!",
  },
};

const CRT_W = 160;
const CRT_H = 100;
const GROUND_Y = 76;

/**
 * Pure offline 160x100 nearest-neighbor 16-bit Retro CRT Game Playtest Preview!
 * Renders theme-specific animated pixel worlds for all 10 Themes with a tactile
 * 1-button playable loop (Space / Click / Tap), synthesized 8-bit chiptune loop,
 * and persistent HI-SCORE tracking.
 */
export class RetroCrtModal {
  private readonly overlay: HTMLElement;
  private readonly audio: StudioAudio;
  private readonly onPauseChange: (paused: boolean) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private activeSpec: CrtCartridgeSpec | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private scoreEl: HTMLElement | null = null;
  private hiScoreEl: HTMLElement | null = null;
  private medalEl: HTMLElement | null = null;
  private bgmBtn: HTMLButtonElement | null = null;
  private bgmOn = true;

  // Playable mini-loop state across 3 distinct 16-bit Genre Mechanics
  private genreMode: CrtGenreModeId = "action";
  private score = 0;
  private hiScore = 0;
  private startingHiScore = 0;
  private brokeRecordThisRun = false;
  private newRecordBannerTimer = 0;
  private combo = 1;
  private hitStopTimer = 0;
  private heroY = 0; // Action mode: height above ground
  private heroVy = 0;
  private actionFlash = 0;
  private entities: CrtEntity[] = [];
  private sparks: CrtSpark[] = [];
  private spawnTimer = 0.6;
  // Puzzle mode: 5-column gliding rune & stack heights
  private puzzleCursor = 0;
  private puzzleDir = 1;
  private puzzleTargetCol = 2;
  private puzzleCols: number[] = [1, 0, 1, 2, 0];
  private puzzleRuneIdx = 0;
  // Cozy Rhythm mode: gliding tea/note/heart icons through golden ring
  private rhythmItems: Array<{ x: number; kind: "tea" | "note" | "heart"; hit?: boolean }> = [];
  private rhythmSpawnTimer = 0.35;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private lastFocused: HTMLElement | null = null;

  constructor(mount: HTMLElement, audio: StudioAudio, onPauseChange: (paused: boolean) => void) {
    this.audio = audio;
    this.onPauseChange = onPauseChange;
    this.overlay = document.createElement("div");
    this.overlay.className = "modal-overlay crt-modal-overlay";
    this.overlay.addEventListener("click", (ev) => {
      if (ev.target === this.overlay) this.close();
    });
    mount.appendChild(this.overlay);
  }

  isOpen(): boolean {
    return this.overlay.classList.contains("open");
  }

  getScore(): number {
    return this.score;
  }

  getHighScore(): number {
    return this.hiScore;
  }

  getGenreMode(): CrtGenreModeId {
    return this.genreMode;
  }

  getMedalTier(): CrtMedalTier | null {
    return getCrtMedalTier(Math.max(this.score, this.hiScore));
  }

  private getWaveSpeedMult(): number {
    return this.score >= 40 ? 1 + Math.min(0.65, (this.score - 40) * 0.0045) : 1;
  }

  open(spec: CrtCartridgeSpec): void {
    const prevFocus = document.activeElement instanceof HTMLElement && !this.overlay.contains(document.activeElement)
      ? document.activeElement
      : null;
    this.close();
    this.lastFocused = prevFocus;
    this.onPauseChange(true);
    this.activeSpec = spec;

    const pal = THEME_PALETTES[spec.topicId] ?? THEME_PALETTES.gaming;
    const modeSpec = getCrtGenreMode(spec.typeId);
    this.genreMode = modeSpec.id;
    const scoreKey = spec.id || `${spec.topicId}:${spec.typeId}`;
    this.score = 0;
    this.hiScore = getCrtHighScore(scoreKey);
    this.startingHiScore = this.hiScore;
    this.brokeRecordThisRun = false;
    this.newRecordBannerTimer = 0;
    this.combo = 1;
    this.hitStopTimer = 0;
    this.heroY = 0;
    this.heroVy = 0;
    this.actionFlash = 0;
    this.elapsed = 0;
    this.spawnTimer = 0.4;
    this.entities = [
      { x: 112, y: GROUND_Y - 12, vx: -42, kind: "bonus", seed: 1 },
      { x: 152, y: GROUND_Y, vx: -46, kind: "obstacle", seed: 2 },
    ];
    this.puzzleCursor = 0;
    this.puzzleDir = 1;
    this.puzzleTargetCol = 2;
    this.puzzleCols = [1, 0, 1, 2, 0];
    this.puzzleRuneIdx = 0;
    this.rhythmItems = [
      { x: 46, kind: "tea" },
      { x: 94, kind: "note" },
      { x: 138, kind: "heart" },
    ];
    this.rhythmSpawnTimer = 0.7;
    this.sparks = [];

    const boxUrl = renderBoxArtDataUrl({
      productId: spec.id,
      topicId: spec.topicId,
      typeId: spec.typeId,
      title: spec.title,
      score: spec.score ?? undefined,
      isSequel: spec.isSequel,
      shellId: spec.shellId,
      stickerId: spec.stickerId,
    });
    const scoreBadge =
      spec.isDevBuild
        ? `<span class="badge amber" id="crt-dev-stamp">🛠 DEV BUILD</span>`
        : spec.score != null
        ? `<span class="badge ${spec.score >= 8 ? "great" : "amber"}">★ ${spec.score}/10 Critic Seal</span>`
        : `<span class="badge amber">🧪 Live Playtest Build</span>`;
    const modeBadgeHtml = `<span class="crt-mode-pill mode-${modeSpec.id}" id="crt-mode-badge">${modeSpec.badge}</span>`;

    this.overlay.innerHTML = `
      <div class="crt-cabinet" id="crt-demo-modal" role="dialog" aria-modal="true" aria-label="16-Bit Retro CRT Playtest">
        <div class="crt-top-bar">
          <div class="crt-cart-meta">
            <span class="box-art-wrap ${spec.score != null && isGoldBoxArt(spec.score) ? "gold-foil" : ""}">
              <img class="box-art-img" style="width:36px;height:45px" src="${boxUrl}" alt="${spec.title}" />
            </span>
            <div>
              <div class="crt-title">${spec.title}</div>
              <div class="crt-sub">${topicName(spec.topicId)} · ${typeName(spec.typeId)} ${modeBadgeHtml} ${scoreBadge}</div>
            </div>
          </div>
          <button class="drawer-close" id="btn-crt-close" aria-label="Eject Cartridge">×</button>
        </div>

        <div class="crt-bezel">
          <div class="crt-screen-frame">
            <canvas id="crt-demo-canvas" width="${CRT_W}" height="${CRT_H}"></canvas>
            <div class="crt-scanlines" aria-hidden="true"></div>
            <div class="crt-vignette" aria-hidden="true"></div>
            <div class="crt-hud-overlay">
              <span>SCORE <strong id="crt-score-val">0000</strong></span>
              <span id="crt-combo-val" style="color:#ffe478">×1</span>
              <span>HI <strong id="crt-hiscore-val">${String(this.hiScore).padStart(4, "0")}</strong></span>
            </div>
          </div>
          <div class="crt-bezel-foot">
            <span class="crt-brand-plate">SHONAN TRINITRON · ${modeSpec.badge} MODE</span>
            <span class="crt-medal-pill${getCrtMedalTier(this.hiScore) ? ` tier-${getCrtMedalTier(this.hiScore)!.id}` : ""}" id="crt-medal-badge">${this.formatMedalLabel(this.hiScore)}</span>
            <span class="crt-led-dot" title="Power On"></span>
          </div>
        </div>

        <div class="crt-tagline">
          <div>${modeSpec.hint}</div>
          ${spec.buildNote ? `<div id="crt-build-note" style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,228,120,0.22);color:#f3e2bc;font-size:11px;line-height:1.35">${spec.buildNote}</div>` : ""}
        </div>

        <div class="crt-controls-row">
          <button type="button" class="action-btn amber" id="btn-crt-action">🕹 ${modeSpec.id === "action" ? pal.actionVerb : modeSpec.actionLabel} (Space / Tap)</button>
          <button type="button" class="action-btn soft compact" id="btn-crt-bgm">♪ 8-Bit BGM: On</button>
          <button type="button" class="action-btn soft compact" id="btn-crt-eject">Eject</button>
        </div>
      </div>
    `;

    this.canvas = this.overlay.querySelector<HTMLCanvasElement>("#crt-demo-canvas");
    this.ctx = this.canvas?.getContext("2d") ?? null;
    if (this.ctx) this.ctx.imageSmoothingEnabled = false;
    this.scoreEl = this.overlay.querySelector<HTMLElement>("#crt-score-val");
    this.hiScoreEl = this.overlay.querySelector<HTMLElement>("#crt-hiscore-val");
    this.medalEl = this.overlay.querySelector<HTMLElement>("#crt-medal-badge");
    this.bgmBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-crt-bgm");

    this.overlay.querySelector("#btn-crt-close")!.addEventListener("click", () => this.close());
    this.overlay.querySelector("#btn-crt-eject")!.addEventListener("click", () => this.close());
    this.overlay.querySelector("#btn-crt-action")!.addEventListener("click", () => this.triggerAction());
    this.canvas?.addEventListener("pointerdown", () => this.triggerAction());
    this.bgmBtn?.addEventListener("click", () => {
      this.bgmOn = !this.bgmOn;
      if (this.bgmBtn) this.bgmBtn.textContent = this.bgmOn ? "♪ 8-Bit BGM: On" : "🔇 8-Bit BGM: Off";
      if (this.bgmOn) this.audio.startCrtChiptune(spec.topicId);
      else this.audio.stopCrtChiptune();
    });

    this.keyHandler = (e: KeyboardEvent) => {
      if (!this.isOpen()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      } else if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        this.triggerAction();
      }
    };
    window.addEventListener("keydown", this.keyHandler);

    this.overlay.classList.add("open");
    this.overlay.querySelector<HTMLButtonElement>("#btn-crt-action")?.focus({ preventScroll: true });
    // Re-assert focus on the next frame so canvas pointer/touch settlement cannot blur the CRT primary control
    window.requestAnimationFrame(() => {
      if (this.isOpen()) {
        this.overlay.querySelector<HTMLButtonElement>("#btn-crt-action")?.focus({ preventScroll: true });
      }
    });
    this.audio.playUiClick();
    if (this.bgmOn) this.audio.startCrtChiptune(spec.topicId);

    this.lastTs = performance.now();
    this.drawFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  close(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.keyHandler) {
      window.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
    this.audio.stopCrtChiptune();
    const wasOpen = this.overlay.classList.contains("open");
    const closingSpec = this.activeSpec;
    const closingScore = this.score;
    this.overlay.classList.remove("open");
    this.overlay.innerHTML = "";
    this.canvas = null;
    this.ctx = null;
    this.activeSpec = null;
    const restore = this.lastFocused;
    this.lastFocused = null;
    if (wasOpen) {
      const hiddenInsideClosedUi = Boolean(
        restore?.closest?.(".studio-drawer:not(.open), .modal-overlay:not(.open), #portrait-dialogue:not(.open)"),
      );
      if (restore && restore.isConnected && !hiddenInsideClosedUi && (restore.getClientRects?.().length ?? 0) > 0) {
        restore.focus({ preventScroll: true });
      } else if (restore?.closest?.(".studio-drawer")) {
        document.getElementById("btn-studio")?.focus({ preventScroll: true });
      } else {
        (document.activeElement as HTMLElement | null)?.blur?.();
      }
      this.onPauseChange(false);
      closingSpec?.onClose?.(closingScore);
    }
  }

  /** Interactive 1-button mechanic dispatched cleanly by Genre Mode (Action / Puzzle / Cozy Rhythm). */
  triggerAction(): void {
    if (!this.activeSpec) return;
    const pal = THEME_PALETTES[this.activeSpec.topicId] ?? THEME_PALETTES.gaming;
    this.actionFlash = 0.28;

    if (this.genreMode === "puzzle") {
      const col = Math.max(0, Math.min(4, Math.round(this.puzzleCursor)));
      const bx = 46 + col * 17;
      const by = 66 - this.puzzleCols[col] * 7;
      if (col === this.puzzleTargetCol) {
        this.combo = Math.min(4, this.combo + 1);
        const pts = 30 * this.combo;
        this.puzzleCols[col] = Math.max(0, this.puzzleCols[col] - 1);
        this.puzzleTargetCol = (this.puzzleTargetCol + 2 + (this.puzzleRuneIdx % 2)) % 5;
        this.puzzleRuneIdx += 1;
        this.hitStopTimer = 0.045;
        this.audio.playRetroCoin();
        this.addScore(pts);
        this.sparks.push({ x: bx, y: by - 4, vx: 0, vy: -18, age: 0, life: 0.7, color: "#ffe966", label: `CHAIN +${pts}` });
      } else {
        this.combo = 1;
        this.puzzleCols[col] = (this.puzzleCols[col] + 1) % 4;
        this.puzzleRuneIdx += 1;
        this.audio.playRetroJump();
        this.addScore(15);
        this.sparks.push({ x: bx, y: by - 2, vx: 0, vy: -14, age: 0, life: 0.55, color: "#9cf0e6", label: "+15" });
      }
      this.syncComboBadge();
      return;
    }

    if (this.genreMode === "rhythm") {
      const ringX = 44;
      let bestItem: { x: number; kind: "tea" | "note" | "heart"; hit?: boolean } | null = null;
      let bestDist = 999;
      for (const it of this.rhythmItems) {
        if (it.hit) continue;
        const d = Math.abs(it.x - ringX);
        if (d < bestDist) {
          bestDist = d;
          bestItem = it;
        }
      }
      if (bestItem && bestDist <= 14) {
        bestItem.hit = true;
        this.combo = Math.min(4, this.combo + 1);
        const perfect = bestDist <= 7;
        const pts = (perfect ? 40 : 20) * this.combo;
        this.hitStopTimer = perfect ? 0.04 : 0;
        this.audio.playRetroCoin();
        this.addScore(pts);
        this.sparks.push({
          x: ringX,
          y: 42,
          vx: 0,
          vy: -16,
          age: 0,
          life: 0.65,
          color: perfect ? "#ffe966" : "#9cf0a6",
          label: perfect ? `PERFECT! +${pts}` : `GOOD +${pts}`,
        });
      } else {
        this.combo = 1;
        this.audio.playRetroJump();
        this.addScore(10);
        this.sparks.push({ x: ringX, y: 46, vx: 0, vy: -14, age: 0, life: 0.5, color: "#ffd2e0", label: "♪ +10" });
      }
      this.syncComboBadge();
      return;
    }

    // ACTION mode: crisp jump + double-spark dash + Combo Streak multiplier!
    if (this.heroY <= 4) {
      this.heroVy = 108;
    } else if (this.heroVy < 35) {
      this.heroVy = 76;
    }
    this.audio.playRetroJump();
    this.addScore(10);

    const hx = 34;
    const hy = GROUND_Y - Math.round(this.heroY) - 6;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      this.sparks.push({
        x: hx,
        y: hy,
        vx: Math.cos(ang) * 28,
        vy: Math.sin(ang) * 22 - 12,
        age: 0,
        life: 0.42,
        color: i % 2 === 0 ? pal.accent : "#ffffff",
      });
    }
    for (const ent of this.entities) {
      if (!ent.collected && ent.kind === "bonus" && Math.abs(ent.x - hx) < 28) {
        ent.collected = true;
        this.combo = Math.min(4, this.combo + 1);
        this.hitStopTimer = 0.04;
        const pts = 50 * this.combo;
        this.audio.playRetroCoin();
        this.addScore(pts);
        this.sparks.push({
          x: ent.x,
          y: ent.y - 6,
          vx: 0,
          vy: -18,
          age: 0,
          life: 0.65,
          color: "#ffe866",
          label: `×${this.combo} +${pts}`,
        });
      }
    }
    this.syncComboBadge();
  }

  private syncComboBadge(): void {
    const el = this.overlay.querySelector<HTMLElement>("#crt-combo-val");
    if (el) el.textContent = `×${this.combo}`;
  }

  private formatMedalLabel(bestScore: number): string {
    const tier = getCrtMedalTier(bestScore);
    if (tier) return `${tier.icon} ${tier.id.toUpperCase()} (${tier.minScore}+)`;
    return "🥉 30 · 🥈 60 · 🥇 100";
  }

  private addScore(points: number): void {
    if (!this.activeSpec) return;
    this.score += points;
    const key = this.activeSpec.id || `${this.activeSpec.topicId}:${this.activeSpec.typeId}`;
    if (this.score > this.hiScore) {
      this.hiScore = recordCrtHighScore(key, this.score);
      if (!this.brokeRecordThisRun && (this.startingHiScore > 0 || this.score >= 30)) {
        this.brokeRecordThisRun = true;
        this.newRecordBannerTimer = 2.6;
        this.audio.playMilestoneFanfare();
      }
    }
    if (this.scoreEl) this.scoreEl.textContent = String(this.score).padStart(4, "0");
    if (this.hiScoreEl) this.hiScoreEl.textContent = String(this.hiScore).padStart(4, "0");
    if (this.medalEl) {
      const tier = getCrtMedalTier(this.hiScore);
      this.medalEl.textContent = this.formatMedalLabel(this.hiScore);
      this.medalEl.className = `crt-medal-pill${tier ? ` tier-${tier.id}` : ""}`;
    }
  }

  private readonly loop = (ts: number): void => {
    if (!this.isOpen() || !this.activeSpec) return;
    const dt = Math.min(0.05, Math.max(0.004, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.update(dt);
    this.drawFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.actionFlash > 0) this.actionFlash = Math.max(0, this.actionFlash - dt);
    if (this.newRecordBannerTimer > 0) this.newRecordBannerTimer = Math.max(0, this.newRecordBannerTimer - dt);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    const waveMult = this.getWaveSpeedMult();

    if (this.genreMode === "puzzle") {
      const speed = (3.2 + Math.min(2.2, this.score * 0.004)) * waveMult;
      this.puzzleCursor += this.puzzleDir * speed * dt;
      if (this.puzzleCursor >= 4) {
        this.puzzleCursor = 4;
        this.puzzleDir = -1;
      } else if (this.puzzleCursor <= 0) {
        this.puzzleCursor = 0;
        this.puzzleDir = 1;
      }
    } else if (this.genreMode === "rhythm") {
      this.rhythmSpawnTimer -= dt * waveMult;
      if (this.rhythmSpawnTimer <= 0) {
        this.rhythmSpawnTimer = 0.85;
        const kinds: Array<"tea" | "note" | "heart"> = ["tea", "note", "heart"];
        this.rhythmItems.push({ x: CRT_W + 10, kind: kinds[Math.floor(this.elapsed * 3) % 3] });
      }
      for (let i = this.rhythmItems.length - 1; i >= 0; i--) {
        const it = this.rhythmItems[i];
        it.x -= 48 * waveMult * dt;
        if (it.x < -12 || it.hit) this.rhythmItems.splice(i, 1);
      }
    } else {
      // Action Jump gravity arc + scrolling hazards/coins
      if (this.heroY > 0 || this.heroVy > 0) {
        this.heroY += this.heroVy * dt;
        this.heroVy -= 310 * dt;
        if (this.heroY <= 0) {
          this.heroY = 0;
          this.heroVy = 0;
        }
      }

      this.spawnTimer -= dt * waveMult;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 1.05 + (Math.sin(this.elapsed * 3.1) * 0.25 + 0.25);
        const isBonus = Math.floor(this.elapsed * 2.7) % 2 === 0;
        this.entities.push({
          x: CRT_W + 12,
          y: isBonus ? GROUND_Y - 12 - (Math.floor(this.elapsed * 7) % 14) : GROUND_Y,
          vx: (-44 - Math.min(22, this.score * 0.04)) * waveMult,
          kind: isBonus ? "bonus" : "obstacle",
          seed: Math.floor(this.elapsed * 100),
        });
      }

      const hx = 34;
      const hy = GROUND_Y - this.heroY;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        e.x += e.vx * dt;
        if (e.x < -20 || e.collected) {
          this.entities.splice(i, 1);
          continue;
        }
        if (e.kind === "bonus") {
          if (Math.abs(e.x - hx) < 11 && Math.abs(e.y - (hy - 6)) < 14) {
            e.collected = true;
            this.combo = Math.min(4, this.combo + 1);
            const pts = 50 * this.combo;
            this.audio.playRetroCoin();
            this.addScore(pts);
            this.syncComboBadge();
            this.sparks.push({ x: e.x, y: e.y - 4, vx: 0, vy: -16, age: 0, life: 0.6, color: "#ffe966", label: `×${this.combo} +${pts}` });
          }
        } else if (e.kind === "obstacle" && !e.collected && e.x < hx - 8) {
          e.collected = true;
          if (this.heroY > 6) {
            this.combo = Math.min(4, this.combo + 1);
            const pts = 25 * this.combo;
            this.addScore(pts);
            this.syncComboBadge();
            this.audio.playRetroCoin();
            this.sparks.push({ x: hx, y: hy - 14, vx: 0, vy: -16, age: 0, life: 0.55, color: "#9cf0a6", label: `+${pts}` });
          } else {
            this.combo = 1;
            this.syncComboBadge();
          }
        }
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  private drawFrame(): void {
    const ctx = this.ctx;
    const spec = this.activeSpec;
    if (!ctx || !spec) return;
    const pal = THEME_PALETTES[spec.topicId] ?? THEME_PALETTES.gaming;
    const t = this.elapsed;
    const scrollFar = Math.floor(t * 14);
    const scrollMid = Math.floor(t * 32);
    const scrollNear = Math.floor(t * 52);

    // 1. Crisp 3-band 16-bit sky gradient
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, CRT_W, 28);
    ctx.fillStyle = pal.skyMid;
    ctx.fillRect(0, 28, CRT_W, 24);
    ctx.fillStyle = pal.skyBot;
    ctx.fillRect(0, 52, CRT_W, GROUND_Y - 52);

    // 2. Theme-specific scenic parallax backdrop!
    this.drawThemeBackdrop(ctx, spec.topicId, pal, t, scrollFar, scrollMid);

    // 3. Scrolling ground / water / counter / rooftop track
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(0, GROUND_Y, CRT_W, 8);
    ctx.fillStyle = pal.groundBot;
    ctx.fillRect(0, GROUND_Y + 8, CRT_W, CRT_H - (GROUND_Y + 8));

    // Pixel tile stripes / wave crests along ground
    ctx.fillStyle = pal.accent;
    for (let x = -(scrollNear % 16); x < CRT_W; x += 16) {
      if (spec.topicId === "fitness") {
        const wy = GROUND_Y + 1 + ((x + Math.floor(t * 10)) % 3 === 0 ? 1 : 0);
        ctx.fillRect(x, wy, 8, 1);
        ctx.fillRect(x + 4, wy + 5, 6, 1);
      } else {
        ctx.fillRect(x, GROUND_Y + 2, 7, 1);
      }
    }

    // 4 & 5. Genre-specific interactive 16-bit foreground!
    if (this.genreMode === "puzzle") {
      this.drawPuzzleBoard(ctx, pal, t);
    } else if (this.genreMode === "rhythm") {
      this.drawCozyRhythmTrack(ctx, pal, t);
    } else {
      for (const e of this.entities) {
        const ex = Math.round(e.x);
        const ey = Math.round(e.y);
        if (e.kind === "bonus") {
          const bob = Math.round(Math.sin(t * 7 + e.seed) * 2);
          ctx.fillStyle = pal.bonus;
          ctx.fillRect(ex - 2, ey - 3 + bob, 5, 5);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(ex - 1, ey - 2 + bob, 2, 2);
        } else {
          this.drawThemeObstacle(ctx, spec.topicId, pal, ex, ey, t, e.seed);
        }
      }
      this.drawThemeHero(ctx, spec.topicId, pal, 34, Math.round(GROUND_Y - this.heroY), t);
    }
    if (this.hitStopTimer > 0) {
      ctx.fillStyle = "rgba(255, 250, 224, 0.24)";
      ctx.fillRect(0, 0, CRT_W, CRT_H);
    }

    // 6. Sparks & floating score popups
    ctx.font = "bold 7px monospace";
    for (const s of this.sparks) {
      ctx.fillStyle = s.color;
      if (s.label) {
        ctx.fillText(s.label, Math.round(s.x) - 6, Math.round(s.y));
      } else {
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
    }

    // 7. Celebratory "★ NEW HI-SCORE!" pixel banner + wave speed badge
    if (this.newRecordBannerTimer > 0 && Math.floor(this.elapsed * 9) % 2 === 0) {
      ctx.fillStyle = "#5c2e04";
      ctx.fillRect(32, 16, 96, 12);
      ctx.strokeStyle = "#ffd95e";
      ctx.lineWidth = 1;
      ctx.strokeRect(32.5, 16.5, 95, 11);
      ctx.fillStyle = "#ffe978";
      ctx.font = "bold 7px monospace";
      ctx.fillText("★ NEW HI-SCORE! ★", 41, 24);
    } else if (this.score >= 40) {
      const mult = this.getWaveSpeedMult().toFixed(1);
      ctx.fillStyle = "rgba(18, 12, 24, 0.7)";
      ctx.fillRect(CRT_W - 44, 15, 40, 10);
      ctx.fillStyle = "#8ff5d4";
      ctx.font = "bold 6px monospace";
      ctx.fillText(`SPD ×${mult}`, CRT_W - 41, 22);
    }

    // 8. Bottom pixel banner strip with Game Title
    ctx.fillStyle = "rgba(12, 8, 18, 0.72)";
    ctx.fillRect(0, CRT_H - 11, CRT_W, 11);
    ctx.fillStyle = "#fff6e0";
    ctx.font = "bold 7px monospace";
    const banner = `${spec.title.toUpperCase().slice(0, 22)} · [SPACE]`;
    ctx.fillText(banner, 5, CRT_H - 3);
  }

  private drawThemeBackdrop(
    ctx: CanvasRenderingContext2D,
    topicId: string,
    pal: ThemePalette,
    t: number,
    scrollFar: number,
    scrollMid: number,
  ): void {
    if (topicId === "gaming") {
      // Torchlit pixel dungeon masonry & flickering wall sconces
      ctx.fillStyle = "#241933";
      for (let x = -(scrollFar % 24); x < CRT_W; x += 24) {
        ctx.fillRect(x, 28, 22, 10);
        ctx.fillRect(x + 10, 40, 22, 10);
        ctx.fillRect(x, 52, 22, 12);
      }
      for (let x = -(scrollMid % 48) + 16; x < CRT_W; x += 48) {
        ctx.fillStyle = "#5c3d28";
        ctx.fillRect(x, 42, 3, 9);
        const flick = Math.floor(t * 10 + x) % 2;
        ctx.fillStyle = "#ff852b";
        ctx.fillRect(x - 1, 37 - flick, 5, 5);
        ctx.fillStyle = "#fff099";
        ctx.fillRect(x, 38 - flick, 3, 3);
      }
    } else if (topicId === "fitness") {
      // Sunlit Kamakura bay: golden sun, Enoshima island silhouette & gliding pixel gulls
      ctx.fillStyle = "#fff3a6";
      ctx.fillRect(126, 14, 14, 14);
      ctx.fillStyle = "#ffe070";
      ctx.fillRect(128, 16, 10, 10);
      // Distant Enoshima headland
      ctx.fillStyle = "#2d7a78";
      ctx.fillRect(92, 56, 46, 20);
      ctx.fillRect(102, 50, 24, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(113, 44, 2, 6); // Sea Candle lighthouse!
      // Flapping pixel seagulls
      for (let i = 0; i < 3; i++) {
        const gx = ((150 - scrollMid + i * 54) % 180 + 180) % 180 - 10;
        const gy = 22 + i * 9 + Math.round(Math.sin(t * 4 + i) * 2);
        const flap = Math.sin(t * 9 + i * 2) > 0 ? -1 : 1;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(gx - 2, gy + flap, 2, 1);
        ctx.fillRect(gx, gy, 2, 1);
        ctx.fillRect(gx + 2, gy + flap, 2, 1);
      }
    } else if (topicId === "cooking") {
      // Cozy Kamakura Ramen Shop wooden shelves, hanging red noren curtains & glowing lanterns
      for (let x = -(scrollFar % 32); x < CRT_W; x += 32) {
        ctx.fillStyle = "#a63029";
        ctx.fillRect(x + 2, 12, 26, 15);
        ctx.fillStyle = "#fff3d6";
        ctx.fillRect(x + 11, 16, 8, 7);
        ctx.fillStyle = "#a63029";
        ctx.fillRect(x + 13, 18, 4, 3);
      }
      // Rising kitchen steam plumes
      for (let i = 0; i < 4; i++) {
        const sx = 24 + i * 38;
        const sy = 44 - (Math.floor(t * 14 + i * 7) % 16);
        ctx.fillStyle = "rgba(255,248,235,0.45)";
        ctx.fillRect(sx, sy, 3, 2);
        ctx.fillRect(sx + 2, sy - 3, 3, 2);
      }
    } else if (topicId === "trading") {
      // Majestic snow-capped Mt. Fuji & passing cherry blossom trees!
      ctx.fillStyle = "#5b72a6";
      for (let row = 0; row < 28; row++) {
        const w = 12 + row * 2;
        ctx.fillRect(108 - Math.floor(w / 2), 34 + row, w, 1);
      }
      ctx.fillStyle = "#f7fbff";
      for (let row = 0; row < 10; row++) {
        const w = 10 + row * 2;
        ctx.fillRect(108 - Math.floor(w / 2), 34 + row, w, 1);
      }
      // Passing cherry trees
      for (let x = -(scrollMid % 44); x < CRT_W + 16; x += 44) {
        ctx.fillStyle = "#5c3b28";
        ctx.fillRect(x + 6, 62, 3, 14);
        ctx.fillStyle = "#f5a6c2";
        ctx.fillRect(x, 52, 15, 11);
        ctx.fillStyle = "#ffd9e8";
        ctx.fillRect(x + 3, 50, 9, 4);
      }
    } else if (topicId === "crypto") {
      // Neon Cyber Tokyo skyline + synthwave sun & blinking magenta windows
      ctx.fillStyle = "#ff4d94";
      ctx.fillRect(114, 16, 20, 20);
      ctx.fillStyle = "#221242";
      ctx.fillRect(114, 24, 20, 2);
      ctx.fillRect(114, 29, 20, 2);
      for (let x = -(scrollFar % 28); x < CRT_W + 24; x += 28) {
        const h = 24 + ((Math.abs(x) * 7) % 24);
        ctx.fillStyle = "#14102b";
        ctx.fillRect(x, GROUND_Y - h, 20, h);
        ctx.fillStyle = x % 56 === 0 ? "#40f2ff" : "#ff4db8";
        ctx.fillRect(x + 3, GROUND_Y - h + 4, 4, 2);
        ctx.fillRect(x + 11, GROUND_Y - h + 10, 4, 2);
        ctx.fillRect(x + 5, GROUND_Y - h + 16, 4, 2);
      }
    } else {
      // Coastal Kamakura hills, vermilion torii / town lanterns & twinkling stars/petals
      ctx.fillStyle = pal.horizon;
      for (let x = -(scrollFar % 40); x < CRT_W + 30; x += 40) {
        ctx.fillRect(x, 58, 36, 18);
        ctx.fillRect(x + 6, 52, 24, 6);
      }
      // Periodic vermilion torii / hanging lantern silhouette
      for (let x = -(scrollMid % 64) + 20; x < CRT_W + 20; x += 64) {
        ctx.fillStyle = "#b8382c";
        ctx.fillRect(x, 48, 22, 3);
        ctx.fillRect(x + 3, 51, 3, 25);
        ctx.fillRect(x + 16, 51, 3, 25);
        ctx.fillStyle = "#ffe078";
        ctx.fillRect(x + 9, 53, 4, 5);
      }
    }
  }

  private drawThemeHero(
    ctx: CanvasRenderingContext2D,
    topicId: string,
    pal: ThemePalette,
    x: number,
    y: number,
    t: number,
  ): void {
    const step = Math.floor(t * 10) % 2;
    if (topicId === "trading") {
      // Sleek Shinkansen bullet train nose & lit passenger windows
      ctx.fillStyle = pal.heroA;
      ctx.fillRect(x - 16, y - 10, 28, 9);
      ctx.fillRect(x + 12, y - 7, 6, 6);
      ctx.fillStyle = pal.heroB;
      ctx.fillRect(x - 16, y - 4, 32, 2);
      ctx.fillStyle = "#25406b";
      ctx.fillRect(x - 12, y - 8, 5, 3);
      ctx.fillRect(x - 4, y - 8, 5, 3);
      ctx.fillRect(x + 4, y - 8, 6, 3);
      return;
    }
    if (topicId === "cooking") {
      // Sliding steaming pixel ramen bowl!
      ctx.fillStyle = pal.heroB;
      ctx.fillRect(x - 7, y - 7, 14, 6);
      ctx.fillStyle = pal.heroA;
      ctx.fillRect(x - 6, y - 9, 12, 3);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(x - 4, y - 10, 8, 2); // noodles & egg!
      ctx.fillStyle = "#52b85e";
      ctx.fillRect(x + 1, y - 10, 3, 1); // scallion
      return;
    }
    // Classic 16-bit pixel hero (knight / surfer / runner / skater / festival walker)
    // Shadow on ground
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.fillRect(x - 4, GROUND_Y + 1, 9, 2);
    // Surfboard or skateboard under feet for fitness/sneakers
    if (topicId === "fitness" || topicId === "sneakers") {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(x - 7, y - 2, 15, 2);
    }
    // Legs
    ctx.fillStyle = "#261c2e";
    ctx.fillRect(x - 3, y - 4 - (this.heroY > 0 ? 1 : step), 2, 4);
    ctx.fillRect(x + 1, y - 4 - (this.heroY > 0 ? 0 : 1 - step), 2, 4);
    // Tunic / jacket body
    ctx.fillStyle = pal.heroA;
    ctx.fillRect(x - 4, y - 11, 8, 7);
    // Cape / scarf fluttering behind
    ctx.fillStyle = pal.accent;
    ctx.fillRect(x - 7 - step, y - 10, 3, 4);
    // Head & visor/hair
    ctx.fillStyle = "#ffe0bd";
    ctx.fillRect(x - 3, y - 16, 6, 5);
    ctx.fillStyle = pal.heroB;
    ctx.fillRect(x - 4, y - 17, 8, 2);
    // Action flash glint
    if (this.actionFlash > 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 5, y - 13, 3, 3);
    }
  }

  private drawThemeObstacle(
    ctx: CanvasRenderingContext2D,
    topicId: string,
    pal: ThemePalette,
    x: number,
    y: number,
    t: number,
    seed: number,
  ): void {
    const bounce = Math.abs(Math.round(Math.sin(t * 6 + seed) * 3));
    if (topicId === "gaming") {
      // Bouncing pixel dungeon slime with cute eyes!
      ctx.fillStyle = pal.obstacle;
      ctx.fillRect(x - 4, y - 6 - bounce, 9, 6);
      ctx.fillRect(x - 3, y - 8 - bounce, 7, 2);
      ctx.fillStyle = "#162618";
      ctx.fillRect(x - 2, y - 5 - bounce, 1, 2);
      ctx.fillRect(x + 2, y - 5 - bounce, 1, 2);
    } else if (topicId === "fitness") {
      // Foaming wave crest obstacle
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - 4, y - 5, 9, 5);
      ctx.fillRect(x - 2, y - 7, 5, 2);
      ctx.fillStyle = "#62d6e0";
      ctx.fillRect(x - 3, y - 3, 7, 3);
    } else {
      // Crisp 16-bit hazard crate / barrier / lantern post
      ctx.fillStyle = pal.obstacle;
      ctx.fillRect(x - 4, y - 8, 8, 8);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(x - 3, y - 7, 6, 2);
    }
  }

  /** PUZZLE / STRATEGY genre mechanic: 5-column gliding rune & golden target chain board! */
  private drawPuzzleBoard(ctx: CanvasRenderingContext2D, pal: ThemePalette, t: number): void {
    const bx = 36;
    const by = 22;
    const colW = 17;
    const bw = colW * 5 + 4;
    const bh = 54;
    ctx.fillStyle = "rgba(18, 14, 28, 0.84)";
    ctx.fillRect(bx - 2, by - 2, bw, bh);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw - 1, bh - 1);

    const runeCols = ["#ffcf56", "#53e0cb", "#ff7c98", "#8cb6ff", "#a4eb7c"];
    for (let c = 0; c < 5; c++) {
      const cx = bx + 2 + c * colW;
      const isTarget = c === this.puzzleTargetCol;
      ctx.fillStyle = isTarget ? "rgba(255, 224, 102, 0.25)" : "rgba(255, 255, 255, 0.05)";
      ctx.fillRect(cx, by + 10, colW - 3, 40);
      if (isTarget) {
        ctx.strokeStyle = Math.floor(t * 6) % 2 === 0 ? "#ffe966" : "#ffae42";
        ctx.strokeRect(cx + 0.5, by + 10.5, colW - 4, 39);
      }
      // Stacked locked runes
      const h = this.puzzleCols[c];
      for (let r = 0; r < h; r++) {
        const ry = by + 43 - r * 7;
        ctx.fillStyle = runeCols[(c + r) % runeCols.length];
        ctx.fillRect(cx + 2, ry, colW - 7, 5);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx + 3, ry + 1, 3, 1);
      }
    }

    // Gliding active pixel rune along top rail
    const curX = Math.round(bx + 2 + this.puzzleCursor * colW);
    ctx.fillStyle = runeCols[this.puzzleRuneIdx % runeCols.length];
    ctx.fillRect(curX + 1, by + 1, colW - 5, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(curX + 3, by + 2, 4, 2);
  }

  /** COZY SIM / NARRATIVE genre mechanic: Kamakura Tea, Music & Heart Rhythm Catch! */
  private drawCozyRhythmTrack(ctx: CanvasRenderingContext2D, pal: ThemePalette, t: number): void {
    const laneY = 52;
    ctx.fillStyle = "rgba(24, 16, 26, 0.78)";
    ctx.fillRect(10, laneY - 11, CRT_W - 20, 22);
    ctx.fillStyle = "rgba(255, 232, 168, 0.22)";
    ctx.fillRect(12, laneY, CRT_W - 24, 1);

    // Pulsing golden Catch Target Ring at x=44
    const ringX = 44;
    const pulse = this.actionFlash > 0 ? 1 : Math.floor(t * 5) % 2;
    ctx.strokeStyle = this.actionFlash > 0 ? "#ffffff" : "#ffe26a";
    ctx.lineWidth = 1;
    ctx.strokeRect(ringX - 6.5 - pulse, laneY - 6.5 - pulse, 13 + pulse * 2, 13 + pulse * 2);

    // Gliding pixel matcha cups, notes & hearts
    for (const it of this.rhythmItems) {
      const ix = Math.round(it.x);
      if (it.kind === "tea") {
        ctx.fillStyle = "#f7eed4";
        ctx.fillRect(ix - 3, laneY - 3, 7, 6);
        ctx.fillStyle = "#4eb862";
        ctx.fillRect(ix - 2, laneY - 2, 5, 2);
      } else if (it.kind === "note") {
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(ix - 2, laneY + 1, 3, 3);
        ctx.fillRect(ix, laneY - 5, 1, 7);
        ctx.fillRect(ix + 1, laneY - 5, 3, 2);
      } else {
        ctx.fillStyle = "#ff7c98";
        ctx.fillRect(ix - 3, laneY - 3, 2, 2);
        ctx.fillRect(ix + 1, laneY - 3, 2, 2);
        ctx.fillRect(ix - 3, laneY - 1, 6, 2);
        ctx.fillRect(ix - 1, laneY + 1, 2, 2);
      }
    }

    // Mini hero cheering gently on left edge of rhythm lane
    this.drawThemeHero(ctx, this.activeSpec?.topicId || "dating", pal, 22, GROUND_Y, t);
  }
}
