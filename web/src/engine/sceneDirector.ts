import type { BubbleKind } from "./tycoonBubbles";
import { WORLD_BANTER_EXCHANGES, type FieldNoteSpec, KAMAKURA_FIELD_NOTES } from "../ui/storyEngine";
import type { LightingMood, SceneId } from "./types";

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
    target: studioTier === 2 ? [250, 210] : [312, 226],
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
    ];
  }
  if (scene === "shrine") {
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

export function findActivePortal(scene: SceneId, studioTier: 1 | 2, x: number, y: number): WalkOffPortal | null {
  return getScenePortals(scene, studioTier).find((p) => p.check(x, y)) ?? null;
}

export function computeWorkBubbleKind(
  actorId: string,
  bugsCount: number,
  dayPlan: string,
  cycle: number,
): BubbleKind {
  if (bugsCount > 0 && cycle % 4 === 0) return "bug";
  if (dayPlan === "design") return "design";
  if (dayPlan === "tech") return "code";
  if (dayPlan === "hype") return "hype";
  if (actorId === "mira") return cycle % 2 === 0 ? "design" : "hype";
  if (actorId === "theo") return "code";
  if (actorId === "creative") return cycle % 2 === 0 ? "art" : "design";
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
