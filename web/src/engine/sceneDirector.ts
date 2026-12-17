import type { BubbleKind } from "./tycoonBubbles";
import { WORLD_BANTER_EXCHANGES, type FieldNoteSpec, KAMAKURA_FIELD_NOTES } from "../ui/storyEngine";
import type { LightingMood, SceneId, StationSpec } from "./types";

export type DayPhase = "morning" | "lunch" | "afternoon" | "evening";

export interface WalkOffPortal {
  id: string;
  targetScene: SceneId;
  label: string;
  promptX: number;
  promptY: number;
  check: (x: number, y: number) => boolean;
  autoEdge: (x: number, y: number) => boolean;
}

export interface FestivalGuestSpec {
  id: string;
  name: string;
  file: string;
  x: number;
  y: number;
  facing: "SE" | "SW" | "NW" | "NE";
}

export interface AfternoonVisitorPlan {
  id: "aoi" | "kenji" | "mei";
  name: string;
  spritePath: string;
  start: [number, number];
  target: [number, number];
}

export interface BanterSelection {
  speakerA: string;
  speakerB: string;
  lineA: string;
  lineB: string;
  offAX: number;
  offAY: number;
  offBX: number;
  offBY: number;
  nextIdx: number;
}

export const EMPLOYEE_SPRITE_META: Record<string, { file: string; name: string }> = {
  mira:     { file: "mina.png", name: "Mina" },
  theo:     { file: "theo.png", name: "Theo" },
  creative: { file: "sora.png", name: "Sora" },
};

export const UPGRADE_DEFAULT_MAP: Record<string, string> = {
  studio_cat:      "standing_desk",
  devkit_rig:      "second_monitor",
  retro_arcade:    "ring_light",
  deck_arcade:     "ring_light",
  collector_shelf: "checkout_page",
  award_pedestal:  "checkout_page",
};

export const FESTIVAL_FINALE_FOUNDER_POS: { x: number; y: number; facing: "SE" } = {
  x: 286,
  y: 214,
  facing: "SE",
};

export const FESTIVAL_FINALE_GUESTS: FestivalGuestSpec[] = [
  { id: "mira",     name: "Mina", file: "mina.png", x: 302, y: 174, facing: "SE" },
  { id: "theo",     name: "Theo", file: "theo.png", x: 342, y: 164, facing: "SW" },
  { id: "creative", name: "Sora", file: "sora.png", x: 214, y: 212, facing: "SE" },
  { id: "haru",     name: "Haru", file: "haru.png", x: 256, y: 244, facing: "NE" },
  { id: "ren",      name: "Ren",  file: "ren.png",  x: 368, y: 254, facing: "NW" },
  { id: "aoi",      name: "Aoi",  file: "aoi.png",  x: 416, y: 228, facing: "SW" },
];

export const FESTIVAL_CELEBRATION_EMOTES: Array<{ kind: BubbleKind; txt: string }> = [
  { kind: "heart", txt: "♥" },
  { kind: "hype", txt: "✨" },
  { kind: "art", txt: "♪" },
];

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

export function dioramaSlugFor(scene: SceneId, studioTier: 1 | 2): string {
  if (scene === "town") return "kamakura-town";
  if (scene === "shrine") return "kamakura-shrine";
  if (scene === "expo") return "enoshima-expo";
  return studioTier === 2 ? "tier2-studio-loft" : "tier1-seaside-studio";
}

export function getUndiscoveredFieldNotesForDiorama(dioramaId: string, discoveredIds: Set<string>): FieldNoteSpec[] {
  return KAMAKURA_FIELD_NOTES.filter((n) => n.dioramaId === dioramaId && !discoveredIds.has(n.id));
}

export function findNearestFieldNote(
  founderX: number,
  founderY: number,
  notes: readonly FieldNoteSpec[],
  maxDist = 74,
): FieldNoteSpec | null {
  let best: FieldNoteSpec | null = null;
  let bestD = maxDist;
  for (const n of notes) {
    const d = Math.hypot(founderX - n.x, founderY - n.y);
    if (d <= bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export type WorldInteractTarget =
  | { kind: "portal"; id: string }
  | { kind: "station"; id: string }
  | { kind: "field_note"; id: string }
  | null;

/**
 * Strict open-world `[E]` priority arbitration:
 * Walk-off exit portals > nearby stations > nearby undiscovered Field Note.
 * Guarantees optional Field Notes never hijack scene exits or ordinary station controls.
 */
export function resolveWorldInteractTarget(input: {
  activePortalId?: string | null;
  nearbyStationId?: string | null;
  nearbyFieldNoteId?: string | null;
}): WorldInteractTarget {
  if (input.activePortalId) return { kind: "portal", id: input.activePortalId };
  if (input.nearbyStationId) return { kind: "station", id: input.nearbyStationId };
  if (input.nearbyFieldNoteId) return { kind: "field_note", id: input.nearbyFieldNoteId };
  return null;
}

export function getDeskBugSpots(studioTier: 1 | 2, bugsCount: number): Array<[number, number]> {
  if (bugsCount <= 0) return [];
  const spots: Array<[number, number]> =
    studioTier === 2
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
  return spots.slice(0, Math.min(3, bugsCount));
}

export function selectAfternoonVisitor(
  day: number,
  studioTier: 1 | 2,
  forceVisitorId?: "aoi" | "kenji" | "mei",
): AfternoonVisitorPlan {
  const pool: Array<"aoi" | "kenji" | "mei"> = ["kenji", "aoi", "mei"];
  const id = forceVisitorId ?? pool[Math.abs(day) % pool.length];
  const names: Record<"aoi" | "kenji" | "mei", string> = { aoi: "Aoi", kenji: "Kenji", mei: "Mei" };
  return {
    id,
    name: names[id],
    spritePath: `./sprites/characters/${id}.png`,
    start: studioTier === 2 ? [178, 280] : [206, 214],
    target: studioTier === 2 ? [250, 210] : [350, 264],
  };
}

/**
 * Picks the next valid 2-person world banter exchange for the active scene and computes
 * collision-avoidance bubble offsets so neither speaker's head/face is ever occluded.
 */
export function selectWorldBanter(
  scene: SceneId,
  actorPositions: Map<string, { x: number; y: number }>,
  banterIdx: number,
): BanterSelection | null {
  const candidates = WORLD_BANTER_EXCHANGES.filter(
    (ex) => ex.scene === scene && actorPositions.has(ex.speakerA) && actorPositions.has(ex.speakerB),
  );
  if (candidates.length === 0) return null;

  const ex = candidates[Math.abs(banterIdx) % candidates.length];
  const posA = actorPositions.get(ex.speakerA)!;
  const posB = actorPositions.get(ex.speakerB)!;

  const dx = Math.abs(posA.x - posB.x);
  const dy = Math.abs(posA.y - posB.y);
  const closeX = dx < 120;
  const closeY = dy < 58;
  const stackedVertically = dx < 56 && dy < 58;
  const aIsHigher = posA.y <= posB.y;
  const spreadX = stackedVertically ? 46 : closeX ? 24 : 0;

  return {
    speakerA: ex.speakerA,
    speakerB: ex.speakerB,
    lineA: ex.lineA,
    lineB: ex.lineB,
    offAX: posA.x <= posB.x ? -spreadX : spreadX,
    offBX: posB.x < posA.x ? -spreadX : spreadX,
    offAY: closeX && closeY ? (aIsHigher ? -14 : 4) : -4,
    offBY: closeX && closeY ? (aIsHigher ? 4 : -14) : -4,
    nextIdx: banterIdx + 1,
  };
}

export function getScenePortals(scene: SceneId, studioTier: 1 | 2): WalkOffPortal[] {
  if (scene === "studio") {
    if (studioTier === 2) {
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
  if (scene === "town") {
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
      {
        id: "town-to-expo",
        targetScene: "expo",
        label: "→ Walk to Enoshima Lantern Pier",
        promptX: 214,
        promptY: 228,
        check: (x, y) => x >= 148 && x <= 232 && y >= 234 && y <= 286,
        autoEdge: (x, y) => x >= 148 && x <= 198 && y >= 246 && y <= 284,
      },
    ];
  }
  if (scene === "shrine") {
    return [
      {
        id: "shrine-to-town",
        targetScene: "town",
        label: "→ Walk to Kamakura Coastal Lane",
        promptX: 224,
        promptY: 254,
        check: (x, y) => x >= 158 && x <= 310 && y >= 252,
        autoEdge: (x, y) => x >= 162 && x <= 216 && y >= 278,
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

export function findActivePortal(scene: SceneId, studioTier: 1 | 2, x: number, y: number): WalkOffPortal | null {
  return getScenePortals(scene, studioTier).find((p) => p.check(x, y)) ?? null;
}

export function computeWorkBubbleKind(
  actorId: string,
  bugsCount: number,
  dayPlan: string,
  cycle: number,
  buildLeadStat?: "design" | "tech" | "hype" | null,
): BubbleKind {
  if (bugsCount > 0 && cycle % 4 === 0) return "bug";
  if (dayPlan === "design") return "design";
  if (dayPlan === "tech") return "code";
  if (dayPlan === "hype") return "hype";
  if (actorId === "mira") return cycle % 2 === 0 ? "design" : "hype";
  if (actorId === "theo") return "code";
  if (actorId === "creative") return cycle % 2 === 0 ? "art" : "design";
  if (buildLeadStat && cycle % 2 === 0) {
    return buildLeadStat === "tech" ? "code" : buildLeadStat;
  }
  const fKinds: BubbleKind[] = ["design", "code", "hype"];
  return fKinds[cycle % fKinds.length];
}

export interface BanterActorLike {
  x: number;
  y: number;
  faceToward(tx: number, ty: number): void;
  triggerBark(custom?: string, offsetX?: number, offsetY?: number): string;
}

/** Coordinates ambient 2-beat world banter exchanges and delayed replies without PixiJS coupling. */
export class WorldBanterController {
  private timer = 11;
  private idx = 0;
  private pending: {
    actorId: string;
    line: string;
    fromX: number;
    fromY: number;
    offsetX: number;
    offsetY: number;
    delay: number;
  } | null = null;

  resetForScene(): void {
    this.pending = null;
    this.timer = 10;
  }

  triggerNow(
    scene: SceneId,
    actors: Map<string, BanterActorLike>,
    immediateReply: boolean,
    onBlip?: (pitch: number) => void,
  ): { speakerA: string; speakerB: string; lineA: string; lineB: string } | null {
    const posMap = new Map<string, { x: number; y: number }>();
    for (const [id, a] of actors) posMap.set(id, { x: a.x, y: a.y });
    const sel = selectWorldBanter(scene, posMap, this.idx);
    if (!sel) return null;
    this.idx = sel.nextIdx;

    const actorA = actors.get(sel.speakerA)!;
    const actorB = actors.get(sel.speakerB)!;
    actorA.faceToward(actorB.x, actorB.y);
    actorA.triggerBark(sel.lineA, sel.offAX, sel.offAY);
    onBlip?.(360);

    if (immediateReply) {
      actorB.faceToward(actorA.x, actorA.y);
      actorB.triggerBark(sel.lineB, sel.offBX, sel.offBY);
      this.pending = null;
    } else {
      this.pending = {
        actorId: sel.speakerB,
        line: sel.lineB,
        fromX: actorA.x,
        fromY: actorA.y,
        offsetX: sel.offBX,
        offsetY: sel.offBY,
        delay: 2.1,
      };
    }
    return { speakerA: sel.speakerA, speakerB: sel.speakerB, lineA: sel.lineA, lineB: sel.lineB };
  }

  update(dt: number, scene: SceneId, actors: Map<string, BanterActorLike>, onBlip?: (pitch: number) => void): void {
    if (this.pending) {
      this.pending.delay -= dt;
      if (this.pending.delay <= 0) {
        const rep = this.pending;
        this.pending = null;
        const actorB = actors.get(rep.actorId);
        if (actorB) {
          actorB.faceToward(rep.fromX, rep.fromY);
          actorB.triggerBark(rep.line, rep.offsetX, rep.offsetY);
          onBlip?.(410);
        }
      }
      return;
    }
    this.timer += dt;
    if (this.timer >= 20.0) {
      this.timer = 0;
      this.triggerNow(scene, actors, false, onBlip);
    }
  }
}

// ---------------------------------------------------------------------------
// Interactive 4-Stop Studio Decor Showcase Tour
// ---------------------------------------------------------------------------
export interface StudioTourStop {
  id: "desks" | "posters" | "mikan" | "veranda";
  title: string;
  caption: string;
  x: number;
  y: number;
  zoom: number;
}

export interface StudioTourContext {
  studioName: string;
  topGameTitle?: string | null;
  topGameScore?: number;
  placedDecorIds: string[];
  niboshiOwned?: boolean;
}

export function buildStudioTourStops(tier: 1 | 2, ctx: StudioTourContext): StudioTourStop[] {
  const isT2 = tier === 2;
  const decor = new Set(ctx.placedDecorIds);
  const topLabel = ctx.topGameTitle
    ? `"${ctx.topGameTitle}"${ctx.topGameScore && ctx.topGameScore >= 9 ? " (★ Gold Seal!)" : ""}`
    : "your debut cartridge";
  const posterText = decor.has("wall_posters")
    ? `Wall of Fame showcases ${topLabel} framed right on the cedar wall${decor.has("kitsune_pennant") ? " beside the Kitsune pennant" : ""}.`
    : `Ship Game #1 to frame ${topLabel} right here above the corkboard!`;
  const mikanBits = [
    decor.has("desk_bonsai") ? "Sakura Desk Bonsai" : null,
    decor.has("enoden_tram") ? "Enoden Tram Trophy" : null,
    decor.has("mikan_lantern") ? "Mikan's Hearth Lantern" : null,
  ].filter(Boolean);
  const mikanText =
    mikanBits.length > 0
      ? `Cozy corner glowing with ${mikanBits.join(" & ")}${ctx.niboshiOwned ? " plus Niboshi treats for Mikan" : ""}.`
      : "Haru's simmering iron kettle and Mikan's warm zabuton corner.";

  return [
    {
      id: "desks",
      title: "1/4 · Dev Desks",
      caption: `${ctx.studioName}'s workstations — live code monitors & handmade pixel craft${decor.has("lantern_garland") ? " beneath the glowing lantern garland" : ""}.`,
      x: isT2 ? 334 : 338,
      y: isT2 ? 128 : 138,
      zoom: 1.48,
    },
    {
      id: "posters",
      title: "2/4 · Wall of Fame & Corkboard",
      caption: posterText,
      x: isT2 ? 436 : 532,
      y: isT2 ? 84 : 114,
      zoom: 1.55,
    },
    {
      id: "mikan",
      title: "3/4 · Mikan & Tea Counter",
      caption: mikanText,
      x: isT2 ? 496 : 458,
      y: isT2 ? 182 : 206,
      zoom: 1.5,
    },
    {
      id: "veranda",
      title: "4/4 · Seaside Veranda & Bay",
      caption: isT2
        ? "Two-Tier Ocean Loft veranda overlooking Kamakura surf, coastal pines, and bobbing boats."
        : "Cedar veranda breeze, turquoise Shonan surf, and bobbing wooden fishing boats.",
      x: isT2 ? 194 : 236,
      y: isT2 ? 214 : 206,
      zoom: 1.38,
    },
  ];
}

// ---------------------------------------------------------------------------
// Active Build 3-Stage Phase & Theme-Painted Dev Monitor Palettes
// ---------------------------------------------------------------------------
export interface ActiveBuildPhaseInfo {
  stageIndex: 0 | 1 | 2;
  stageLabel: "Pre-Prod" | "Build" | "Polish";
  steps: ["Pre-Prod", "Build", "Polish"];
  pct: number;
}

export function computeActiveBuildPhase(
  devDays: number,
  devDaysRequired: number,
  ready = false,
): ActiveBuildPhaseInfo {
  const req = Math.max(1, Number(devDaysRequired) || 1);
  const days = Math.max(0, Number(devDays) || 0);
  const ratio = ready ? 1 : Math.min(1, days / req);
  const pct = Math.round(ratio * 100);
  const stageIndex: 0 | 1 | 2 = ready || ratio >= 0.72 ? 2 : days >= 1 ? 1 : 0;
  const steps: ["Pre-Prod", "Build", "Polish"] = ["Pre-Prod", "Build", "Polish"];
  return { stageIndex, stageLabel: steps[stageIndex], steps, pct };
}

export interface ThemeMonitorPalette {
  topicId: string;
  glow: number;
  bars: [number, number, number, number];
  accent: number;
  motif: "wave" | "torch" | "bowl" | "rail" | "neon" | "petal" | "grid";
}

const THEME_MONITOR_PALETTES: Record<string, Omit<ThemeMonitorPalette, "topicId">> = {
  fitness:  { glow: 0x3ce8d5, bars: [0x2ec4b6, 0x80ffea, 0x48bfe3, 0xfff8e7], accent: 0x9ef7ee, motif: "wave" },
  gaming:   { glow: 0xffa94d, bars: [0xff922b, 0xffd43b, 0xe8590c, 0x9c89b8], accent: 0xffd43b, motif: "torch" },
  cooking:  { glow: 0xffc078, bars: [0xf76707, 0xffd8a8, 0x74c69d, 0xfff4e6], accent: 0xfff4e6, motif: "bowl" },
  transit:  { glow: 0x74c0fc, bars: [0x339af0, 0xfff5f5, 0xf03e3e, 0x74c0fc], accent: 0xf03e3e, motif: "rail" },
  cyber:    { glow: 0xf06595, bars: [0xf06595, 0x3bc9db, 0xcc5de8, 0x66d9e8], accent: 0xf783ac, motif: "neon" },
  dating:   { glow: 0xffb3c6, bars: [0xff8fab, 0xffccd5, 0xffe5ec, 0x95d5b2], accent: 0xffccd5, motif: "petal" },
  school:   { glow: 0x95d5b2, bars: [0x52b788, 0xffd166, 0xf4a261, 0xfff8e7], accent: 0xffd166, motif: "grid" },
  market:   { glow: 0xe9c46a, bars: [0x457b9d, 0xe9c46a, 0xf4a261, 0xa8dadc], accent: 0xe9c46a, motif: "grid" },
  skate:    { glow: 0x94d82d, bars: [0x94d82d, 0x4dabf7, 0xffd43b, 0xdee2e6], accent: 0xa9e34b, motif: "wave" },
  tactics:  { glow: 0xff8787, bars: [0xe03131, 0xfcc419, 0x495057, 0xfff3bf], accent: 0xfcc419, motif: "torch" },
};

export function getThemeMonitorPalette(topicId?: string | null): ThemeMonitorPalette {
  const key = String(topicId || "gaming");
  const found = THEME_MONITOR_PALETTES[key] ?? THEME_MONITOR_PALETTES.gaming;
  return { topicId: key, ...found };
}

// ---------------------------------------------------------------------------
// Bubble & Emote Anti-Stacking Lane Stagger
// ---------------------------------------------------------------------------
export function computeStaggeredBubblePos(
  x: number,
  y: number,
  existing: ReadonlyArray<{ x: number; y: number }>,
  radius = 32,
): { x: number; y: number; slot: number } {
  let nearby = 0;
  for (const b of existing) {
    if (Math.hypot(b.x - x, b.y - y) < radius) nearby += 1;
  }
  if (nearby === 0) {
    return { x: Math.round(Math.max(26, Math.min(614, x))), y: Math.round(Math.max(18, Math.min(344, y))), slot: 0 };
  }
  const dxPattern = [0, -18, 18, -10, 10, -24, 24];
  const slot = nearby;
  const dx = dxPattern[slot % dxPattern.length];
  const dy = -Math.min(4, slot) * 12;
  return {
    x: Math.round(Math.max(26, Math.min(614, x + dx))),
    y: Math.round(Math.max(18, Math.min(344, y + dy))),
    slot,
  };
}

/**
 * Computes the spawn Y for the Founder's "LAUNCHED!" celebration bubble so it
 * always sits cleanly above all employee "We shipped! ♥" bubbles and clears
 * the studio desk station pin (pill height 11px + clearance = 32px) on both
 * desktop and mobile.
 */
export function computeShipLaunchBubbleY(
  founderY: number,
  employeeBubbleYs: readonly number[],
): number {
  const baseY = founderY - 54;
  if (employeeBubbleYs.length === 0) return Math.max(24, baseY);
  const minEmpY = Math.min(...employeeBubbleYs);
  return Math.max(24, Math.min(baseY, minEmpY - 32));
}

// ---------------------------------------------------------------------------
// Diegetic World Next-Action Beacon & Walk-Up Station Proximity (Stardew-feel)
// ---------------------------------------------------------------------------
export type WorldNextActionIntent =
  | "recruit"
  | "pitch"
  | "bugs"
  | "ship"
  | "matcha"
  | "upgrades"
  | "shop"
  | "shrine"
  | "expo"
  | "encore";

export type WorldNextActionTone = "amber" | "great" | "danger" | "teal";

export interface WorldNextActionCue {
  stationId: string;
  label: string;
  intent: WorldNextActionIntent;
  tone: WorldNextActionTone;
  optional?: boolean;
}

export interface WorldNextActionInput {
  scene: SceneId;
  tier: 1 | 2;
  day: number;
  hiredCount: number;
  shippedCount: number;
  isDeveloping: boolean;
  isReady: boolean;
  bugsCount: number;
  bugsFixing: boolean;
  crunchResting?: boolean;
  hasPendingSpark: boolean;
  hasAcceptedContract?: boolean;
  ownedUpgrades: number;
  hasAffordableUpgrade: boolean;
  matchaDoneToday: boolean;
  matchaDismissedToday?: boolean;
  giftTokensRemaining: number;
  devCapsulePulledToday: boolean;
}

/**
 * Selects AT MOST ONE diegetic in-world station beacon for the current scene so players
 * discover and act on the next meaningful studio/world beat directly in the diorama
 * without adding persistent HUD buttons or tutorial nags.
 */
export function computeWorldNextActionCue(input: WorldNextActionInput): WorldNextActionCue | null {
  if (input.scene === "studio") {
    if (input.hiredCount === 0) {
      return { stationId: "dev-desks", label: "Recruit Mina", intent: "recruit", tone: "amber" };
    }
    if (!input.isDeveloping && input.shippedCount === 0) {
      return { stationId: "dev-desks", label: "Pitch Game #1", intent: "pitch", tone: "amber" };
    }
    if (input.isDeveloping) {
      if (!input.isReady && input.hasPendingSpark) {
        // Desk's own "Idea!" spark widget is already on screen — never double-beacon on dev-desks.
        return null;
      }
      if (input.crunchResting) {
        if (input.isReady) {
          return { stationId: "dev-desks", label: "Ship Game!", intent: "ship", tone: "great" };
        }
        return { stationId: "dev-desks", label: "Rest Day", intent: "bugs", tone: "amber" };
      }
      if (input.bugsCount > 0 && !input.bugsFixing) {
        return {
          stationId: "dev-desks",
          label: input.bugsCount === 1 ? "1 Bug Left" : `${input.bugsCount} Bugs`,
          intent: "bugs",
          tone: "danger",
        };
      }
      if (input.bugsCount > 0 && input.bugsFixing && input.isReady) {
        return { stationId: "dev-desks", label: "Fix Today", intent: "bugs", tone: "amber" };
      }
      if (input.isReady) {
        return { stationId: "dev-desks", label: "Ship Game!", intent: "ship", tone: "great" };
      }
      if (input.day >= 2 && !input.matchaDoneToday && !input.matchaDismissedToday) {
        return {
          stationId: input.tier === 2 ? "coffee-bar" : "seaside-deck",
          label: "Tea Break?",
          intent: "matcha",
          tone: "teal",
          optional: true,
        };
      }
      return null;
    }
    if (input.hasAcceptedContract) {
      return { stationId: "dev-desks", label: "Commission", intent: "pitch", tone: "amber" };
    }
    if (input.ownedUpgrades === 0 && input.hasAffordableUpgrade) {
      return { stationId: "coffee-bar", label: "Adopt Mikan?", intent: "upgrades", tone: "amber", optional: true };
    }
    if (input.shippedCount > 0) {
      return { stationId: "dev-desks", label: "Pitch Next Game", intent: "pitch", tone: "teal" };
    }
    return null;
  }

  if (input.scene === "town") {
    if (input.giftTokensRemaining > 0) {
      return { stationId: "town-shop", label: "Free Gift!", intent: "shop", tone: "amber", optional: true };
    }
    if (!input.devCapsulePulledToday) {
      return { stationId: "town-shop", label: "Dev Capsule", intent: "shop", tone: "teal", optional: true };
    }
    return null;
  }

  if (input.scene === "shrine") {
    return { stationId: "shrine-omikuji", label: "Draw Omikuji", intent: "shrine", tone: "teal", optional: true };
  }

  if (input.scene === "expo") {
    if (input.shippedCount > 0) {
      return { stationId: "expo-booth", label: "Play CRT", intent: "expo", tone: "amber", optional: true };
    }
    return { stationId: "expo-stage", label: "Live Encore", intent: "encore", tone: "teal", optional: true };
  }

  return null;
}

/**
 * Finds the nearest interactive station within `maxDist` virtual pixels of Founder
 * for Stardew-style walk-up proximity labels and `[E]` keyboard interaction.
 */
export function findNearestStation(
  x: number,
  y: number,
  stations: ReadonlyArray<StationSpec>,
  maxDist = 58,
): StationSpec | null {
  let best: StationSpec | null = null;
  let bestDist = maxDist;
  for (const st of stations) {
    const d = Math.hypot(st.x - x, st.y - y);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Consistent CSS `object-fit: cover` Stage <-> Client Coordinate Projection
// ---------------------------------------------------------------------------
export interface CoverRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CoverProjection {
  scale: number;
  offsetX: number;
  offsetY: number;
  visibleStageMinX: number;
  visibleStageMaxX: number;
  visibleStageMinY: number;
  visibleStageMaxY: number;
}

/**
 * Computes the exact CSS `object-fit: cover` transform for a fixed virtual stage
 * (`640x360`) inside any viewport aspect ratio (16:9, portrait phone, tablet, ultrawide).
 */
export function computeCoverProjection(rect: CoverRect, stageW: number, stageH: number): CoverProjection {
  if (rect.width <= 0 || rect.height <= 0 || stageW <= 0 || stageH <= 0) {
    return {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      visibleStageMinX: 0,
      visibleStageMaxX: stageW,
      visibleStageMinY: 0,
      visibleStageMaxY: stageH,
    };
  }
  const scale = Math.max(rect.width / stageW, rect.height / stageH);
  const offsetX = (rect.width - stageW * scale) / 2;
  const offsetY = (rect.height - stageH * scale) / 2;
  const cropStageX = Math.max(0, -offsetX / scale);
  const cropStageY = Math.max(0, -offsetY / scale);
  return {
    scale,
    offsetX,
    offsetY,
    visibleStageMinX: cropStageX,
    visibleStageMaxX: stageW - cropStageX,
    visibleStageMinY: cropStageY,
    visibleStageMaxY: stageH - cropStageY,
  };
}

export function clientToCoverStagePoint(
  clientX: number,
  clientY: number,
  rect: CoverRect,
  stageW: number,
  stageH: number,
): { x: number; y: number } {
  const p = computeCoverProjection(rect, stageW, stageH);
  return {
    x: (clientX - rect.left - p.offsetX) / p.scale,
    y: (clientY - rect.top - p.offsetY) / p.scale,
  };
}

export function coverStageToClientPoint(
  stageX: number,
  stageY: number,
  rect: CoverRect,
  stageW: number,
  stageH: number,
): { x: number; y: number } {
  const p = computeCoverProjection(rect, stageW, stageH);
  return {
    x: rect.left + p.offsetX + stageX * p.scale,
    y: rect.top + p.offsetY + stageY * p.scale,
  };
}

export interface CameraClampInput {
  rect?: CoverRect | null;
  virtualW: number;
  virtualH: number;
  zoom: number;
  targetX: number;
  targetY: number;
  panOffsetX: number;
  panOffsetY: number;
  tourTarget?: { x: number; y: number } | null;
}

export interface CameraClampResult {
  tx: number;
  ty: number;
  maxPanX: number;
  maxPanY: number;
}

/**
 * Computes cover-aware clamped camera target bounds so narrow/cropped touch viewports
 * can drag-pan cleanly across the full virtual diorama without showing out-of-bounds void,
 * while preserving exact default centered framing at `panOffset = 0` and zero change on 16:9 desktop.
 */
export function computeClampedCameraTarget(input: CameraClampInput): CameraClampResult {
  const zoom = Math.max(1, input.zoom || 1);
  const proj =
    input.rect && input.rect.width > 0 && input.rect.height > 0
      ? computeCoverProjection(input.rect, input.virtualW, input.virtualH)
      : null;
  const visStageW = proj ? proj.visibleStageMaxX - proj.visibleStageMinX : input.virtualW;
  const visStageH = proj ? proj.visibleStageMaxY - proj.visibleStageMinY : input.virtualH;
  const visHalfW = Math.min(input.virtualW / 2, visStageW / 2 / zoom);
  const visHalfH = Math.min(input.virtualH / 2, visStageH / 2 / zoom);
  const maxPanX = Math.max(0, input.virtualW / 2 - visHalfW);
  const maxPanY = Math.max(0, input.virtualH / 2 - visHalfH);

  let desiredX: number;
  let desiredY: number;
  if (input.tourTarget) {
    desiredX = input.tourTarget.x;
    desiredY = input.tourTarget.y;
  } else if (zoom <= 1.01) {
    desiredX = input.virtualW / 2 + input.panOffsetX;
    desiredY = input.virtualH / 2 + input.panOffsetY;
  } else {
    desiredX = input.targetX + input.panOffsetX;
    desiredY = input.targetY - 16 + input.panOffsetY;
  }

  const tx = Math.max(visHalfW, Math.min(input.virtualW - visHalfW, desiredX));
  const ty = Math.max(visHalfH, Math.min(input.virtualH - visHalfH, desiredY));
  return { tx, ty, maxPanX, maxPanY };
}
