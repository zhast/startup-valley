/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SceneId, SeasonId } from "../../engine/types";
import { displayProductName } from "../japaneseTheme";
import type { FounderOutfitId, StudioCrestId } from "../studioCrest";
import {
  KAMAKURA_FIELD_NOTES,
  REGIONAL_GIFTS,
  RETRO_DEV_CAPSULES,
  STUDIO_DECOR_CATALOG,
  type RegionalGiftDef,
  type RetroDevCapsule,
  type StudioDecorId,
} from "./kamakuraWorldData";

export type ChapterNum = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type StoryEmote = "!" | "♥" | "♪" | "…" | "✨";

export interface CutsceneBeat {
  speakerId: string;
  speakerName?: string;
  speakerRole?: string;
  text: string;
  emote?: StoryEmote;
  cameraFocus?: string;
}

export interface StoryChoiceOption {
  id: string;
  label: string;
  flagKey: string;
  flagValue: string;
  variant?: "primary" | "amber" | "soft";
  followUpBeats: CutsceneBeat[];
  toast: string;
  journalSummary: string;
}

export interface ChapterScene {
  chapter: ChapterNum;
  title: string;
  subtitle: string;
  milestoneHint: string;
  beats: CutsceneBeat[];
  choices?: [StoryChoiceOption, StoryChoiceOption];
  unlocksKeepsake?: string;
  stageScene?: SceneId;
}

export interface StoryDecisionLog {
  key: string;
  label: string;
  summary: string;
  day: number;
}

export interface AwardTrophyRecord {
  id: string;
  productId: string;
  gameTitle: string;
  topicId: string;
  typeId: string;
  score: number;
  category: string;
  year: number;
  day: number;
  won: boolean;
}

export interface CareerMilestoneDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
}

export interface JamCartridgeRecord {
  id: string;
  title: string;
  topicId: string;
  typeId: string;
  modifierLabel: string;
  crisisLabel: string;
  score: number;
  shellId: string;
  stickerId: string;
  day: number;
}

export const CAREER_MILESTONES: CareerMilestoneDef[] = [
  { id: "first_cartridge",   icon: "💿", title: "First Cartridge Shipped",  desc: "Ship your debut indie game from Kamakura" },
  { id: "gold_seal",         icon: "🌟", title: "Gold Seal Masterpiece",    desc: "Ship a 9+ / 10 Gold-Foil hit" },
  { id: "naturalist_6",      icon: "🌿", title: "Kamakura Naturalist",      desc: "Sketch 6 Kamakura Field Notes" },
  { id: "explorer_12",       icon: "🧭", title: "Shonan Explorer",          desc: "Sketch all 12 Kamakura Field Notes" },
  { id: "combo_alchemist",   icon: "⚗️", title: "Combo Alchemist",          desc: "Discover 10 Theme × Genre combos" },
  { id: "ocean_loft",        icon: "🏡", title: "Two-Tier Dreamer",         desc: "Expand to the Two-Tier Ocean Loft" },
  { id: "found_family",      icon: "🤝", title: "Found Family",             desc: "Recruit Mina, Theo & Sora" },
  { id: "heart_of_kamakura", icon: "♥",  title: "Heart of Kamakura",        desc: "Unlock 4 Character Heart Keepsakes" },
  { id: "golden_cartridge",  icon: "🏆", title: "Golden Cartridge Winner",  desc: "Earn a Kamakura Golden Cartridge Award" },
  { id: "kamakura_legend",   icon: "🏮", title: "Kamakura Legend",          desc: "Complete the Chapter 5 Finale" },
  { id: "enoden_crossover",  icon: "🚃", title: "Enoden Artist",            desc: "Complete Ch. 6 Enoden Coastal Crossover" },
  { id: "pier_game_jam",     icon: "⚡", title: "48-Hour Pier Jammer",      desc: "Complete the 48-Hour Pier Game Jam" },
];

export interface StoryState {
  seenChapters: number[];
  storyFlags: Record<string, string>;
  decisions: StoryDecisionLog[];
  scrapbookUnlocked: boolean;
  highestChapter: ChapterNum;
  discoveredFieldNotes: string[];
  rumoredCombos: string[]; // "topicId:typeId" keys revealed by Field Notes!
  niboshiTreatsOwned: boolean;
  crtHighScores: Record<string, number>;
  awardTrophies: AwardTrophyRecord[];
  unlockedMilestones: string[];
  annualAwardYearsSeen: number[];
  giftPouch: Record<string, number>;
  giftTokenDay: number;
  giftTokensRemaining: number;
  lastGiftDay: number;
  customCartridgeUnlocked: boolean;
  jamCartridges: JamCartridgeRecord[];
  unlockedDecor: StudioDecorId[];
  disabledDecor: StudioDecorId[];
  lovedGiftsGiven: number;
  lovedGiftChars: string[];
  completedSeasonalChallenges: string[];
  earnedSeasonalSeals: SeasonId[];
  matchaRitualDay: number;
  founderOutfit: FounderOutfitId;
  studioCrest: StudioCrestId;
  collectedDevCapsules: string[];
  lastCapsuleDay: number;
  pendingSparkProductId: string | null;
  sparkCardShownIds: string[];
}

const STORY_STORAGE_KEY = "sv_kamakura_story_v1";


function defaultStoryState(): StoryState {
  return {
    seenChapters: [],
    storyFlags: {},
    decisions: [],
    scrapbookUnlocked: false,
    highestChapter: 1,
    discoveredFieldNotes: [],
    rumoredCombos: [],
    niboshiTreatsOwned: false,
    crtHighScores: {},
    awardTrophies: [],
    unlockedMilestones: [],
    annualAwardYearsSeen: [],
    giftPouch: {},
    giftTokenDay: 0,
    giftTokensRemaining: 1,
    lastGiftDay: 0,
    customCartridgeUnlocked: false,
    jamCartridges: [],
    unlockedDecor: [],
    disabledDecor: [],
    lovedGiftsGiven: 0,
    lovedGiftChars: [],
    completedSeasonalChallenges: [],
    earnedSeasonalSeals: [],
    matchaRitualDay: 0,
    founderOutfit: "indigo",
    studioCrest: "lantern",
    collectedDevCapsules: [],
    lastCapsuleDay: 0,
    pendingSparkProductId: null,
    sparkCardShownIds: [],
  };
}

export function loadStoryState(): StoryState {
  try {
    const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return defaultStoryState();
    const parsed = JSON.parse(raw) as Partial<StoryState>;
    return {
      seenChapters: Array.isArray(parsed.seenChapters) ? parsed.seenChapters.map(Number) : [],
      storyFlags: parsed.storyFlags && typeof parsed.storyFlags === "object" ? parsed.storyFlags : {},
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      scrapbookUnlocked: Boolean(parsed.scrapbookUnlocked),
      highestChapter: (Number(parsed.highestChapter) >= 1 && Number(parsed.highestChapter) <= 7
        ? Number(parsed.highestChapter)
        : 1) as ChapterNum,
      discoveredFieldNotes: Array.isArray(parsed.discoveredFieldNotes) ? parsed.discoveredFieldNotes.map(String) : [],
      rumoredCombos: Array.isArray(parsed.rumoredCombos) ? parsed.rumoredCombos.map(String) : [],
      niboshiTreatsOwned: Boolean(parsed.niboshiTreatsOwned),
      crtHighScores: parsed.crtHighScores && typeof parsed.crtHighScores === "object" ? parsed.crtHighScores : {},
      awardTrophies: Array.isArray(parsed.awardTrophies) ? parsed.awardTrophies : [],
      unlockedMilestones: Array.isArray(parsed.unlockedMilestones) ? parsed.unlockedMilestones.map(String) : [],
      annualAwardYearsSeen: Array.isArray(parsed.annualAwardYearsSeen) ? parsed.annualAwardYearsSeen.map(Number) : [],
      giftPouch: parsed.giftPouch && typeof parsed.giftPouch === "object" ? parsed.giftPouch : {},
      giftTokenDay: Number(parsed.giftTokenDay ?? 0),
      giftTokensRemaining: Number.isFinite(Number(parsed.giftTokensRemaining)) ? Number(parsed.giftTokensRemaining) : 1,
      lastGiftDay: Math.max(0, Number(parsed.lastGiftDay ?? 0) || 0),
      customCartridgeUnlocked: Boolean(parsed.customCartridgeUnlocked),
      jamCartridges: Array.isArray(parsed.jamCartridges) ? parsed.jamCartridges : [],
      unlockedDecor: Array.isArray(parsed.unlockedDecor) ? (parsed.unlockedDecor as StudioDecorId[]) : [],
      disabledDecor: Array.isArray(parsed.disabledDecor) ? (parsed.disabledDecor as StudioDecorId[]) : [],
      lovedGiftsGiven: Math.max(0, Number(parsed.lovedGiftsGiven ?? 0) || 0),
      lovedGiftChars: Array.isArray(parsed.lovedGiftChars) ? parsed.lovedGiftChars.map(String) : [],
      completedSeasonalChallenges: Array.isArray(parsed.completedSeasonalChallenges)
        ? parsed.completedSeasonalChallenges.map(String)
        : [],
      earnedSeasonalSeals: Array.isArray(parsed.earnedSeasonalSeals)
        ? (parsed.earnedSeasonalSeals.filter((s) => s === "spring" || s === "summer" || s === "fall" || s === "winter") as SeasonId[])
        : [],
      matchaRitualDay: Math.max(0, Number(parsed.matchaRitualDay ?? 0) || 0),
      founderOutfit:
        parsed.founderOutfit === "matcha" || parsed.founderOutfit === "persimmon" || parsed.founderOutfit === "sakura"
          ? parsed.founderOutfit
          : "indigo",
      studioCrest:
        parsed.studioCrest === "wave" ||
        parsed.studioCrest === "mikan" ||
        parsed.studioCrest === "blade" ||
        parsed.studioCrest === "torii" ||
        parsed.studioCrest === "matcha"
          ? parsed.studioCrest
          : "lantern",
      collectedDevCapsules: Array.isArray(parsed.collectedDevCapsules)
        ? parsed.collectedDevCapsules.map(String)
        : [],
      lastCapsuleDay: Math.max(0, Number(parsed.lastCapsuleDay ?? 0) || 0),
      pendingSparkProductId:
        typeof parsed.pendingSparkProductId === "string" && parsed.pendingSparkProductId.trim()
          ? parsed.pendingSparkProductId.trim()
          : null,
      sparkCardShownIds: Array.isArray(parsed.sparkCardShownIds)
        ? [...new Set(parsed.sparkCardShownIds.map((x) => String(x || "").trim()).filter(Boolean))]
        : [],
    };
  } catch {
    return defaultStoryState();
  }
}

export function getRumoredCombos(): Set<string> {
  return new Set(loadStoryState().rumoredCombos);
}

export function getDiscoveredFieldNotes(): Set<string> {
  return new Set(loadStoryState().discoveredFieldNotes);
}

export interface DiscoveredFieldNoteMemento {
  id: string;
  title: string;
  caption: string;
  placeLabel: string;
}

const FIELD_NOTE_PLACE_LABELS: Record<string, string> = {
  "tier1-seaside-studio": "Seaside Studio",
  "tier2-studio-loft": "Ocean Loft",
  "kamakura-town": "Kamakura Coastal Lane",
  "kamakura-shrine": "Bamboo Hill Shrine",
  "enoshima-expo": "Enoshima Pier",
};

/**
 * Returns only discovered Field Notes in discovery order so the Chronicle can show
 * quiet sketch mementos without spoiling undiscovered spots as a locked checklist.
 */
export function buildDiscoveredFieldNoteMementos(discoveredIds: string[]): DiscoveredFieldNoteMemento[] {
  const byId = new Map(KAMAKURA_FIELD_NOTES.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const out: DiscoveredFieldNoteMemento[] = [];
  for (const rawId of discoveredIds) {
    const id = String(rawId || "");
    if (!id || seen.has(id)) continue;
    const spec = byId.get(id);
    if (!spec) continue;
    seen.add(id);
    out.push({
      id: spec.id,
      title: spec.title,
      caption: spec.caption,
      placeLabel: FIELD_NOTE_PLACE_LABELS[spec.dioramaId] ?? "Kamakura",
    });
  }
  return out;
}

export function recordFieldNoteDiscovery(noteId: string, comboKey?: string | null): { state: StoryState; isNew: boolean } {
  const st = loadStoryState();
  const isNew = !st.discoveredFieldNotes.includes(noteId);
  if (!isNew) {
    return { state: st, isNew: false };
  }
  st.discoveredFieldNotes.push(noteId);
  if (comboKey && !st.rumoredCombos.includes(comboKey)) {
    st.rumoredCombos.push(comboKey);
  }
  saveStoryState(st);
  return { state: st, isNew: true };
}

export function setNiboshiTreatsOwned(owned: boolean): StoryState {
  const st = loadStoryState();
  st.niboshiTreatsOwned = owned;
  saveStoryState(st);
  return st;
}

export function getCrtHighScore(key: string): number {
  return Number(loadStoryState().crtHighScores[key] ?? 0);
}

export function recordCrtHighScore(key: string, score: number): number {
  const st = loadStoryState();
  const prev = Number(st.crtHighScores[key] ?? 0);
  const best = Math.max(prev, Math.floor(score));
  if (best > prev) {
    st.crtHighScores[key] = best;
    saveStoryState(st);
  }
  return best;
}

export function recordAwardCeremony(record: AwardTrophyRecord, markYearSeen = false): StoryState {
  const st = loadStoryState();
  const existsIdx = st.awardTrophies.findIndex((t) => t.id === record.id);
  if (existsIdx >= 0) st.awardTrophies[existsIdx] = record;
  else st.awardTrophies.unshift(record);
  if (markYearSeen && !st.annualAwardYearsSeen.includes(record.year)) {
    st.annualAwardYearsSeen.push(record.year);
  }
  saveStoryState(st);
  return st;
}

export interface CareerMilestoneMetrics {
  history: any[];
  hiredIds: string[];
  officeLevel: 1 | 2;
  keepsakesCount: number;
}

export function evaluateCareerMilestones(metrics: CareerMilestoneMetrics): {
  state: StoryState;
  newlyUnlocked: CareerMilestoneDef[];
} {
  const st = loadStoryState();
  const unlocked = new Set(st.unlockedMilestones);
  const newlyUnlocked: CareerMilestoneDef[] = [];

  const history = metrics.history ?? [];
  const bestScore = history.reduce((m, p) => Math.max(m, Number(p?.review?.score ?? 0)), 0);
  const comboKeys = new Set<string>();
  for (const p of history) {
    if (p?.fit) comboKeys.add(`${p.topicId}:${p.typeId}`);
  }
  const hired = new Set(metrics.hiredIds ?? []);
  const hasAwardWin =
    st.awardTrophies.some((t) => t.won) || history.some((p) => Boolean(p?.award?.entered));

  const checks: Record<string, boolean> = {
    first_cartridge: history.length >= 1,
    gold_seal: bestScore >= 9,
    naturalist_6: st.discoveredFieldNotes.length >= 6,
    explorer_12: st.discoveredFieldNotes.length >= KAMAKURA_FIELD_NOTES.length,
    combo_alchemist: comboKeys.size >= 10,
    ocean_loft: metrics.officeLevel >= 2,
    found_family: hired.has("mira") && hired.has("theo") && hired.has("creative"),
    heart_of_kamakura: metrics.keepsakesCount >= 4,
    golden_cartridge: hasAwardWin,
    kamakura_legend: st.seenChapters.includes(5) || st.scrapbookUnlocked,
    enoden_crossover: st.seenChapters.includes(6) || st.customCartridgeUnlocked,
    pier_game_jam: st.jamCartridges.length > 0,
  };

  for (const def of CAREER_MILESTONES) {
    if (checks[def.id] && !unlocked.has(def.id)) {
      unlocked.add(def.id);
      st.unlockedMilestones.push(def.id);
      newlyUnlocked.push(def);
    }
  }
  if (newlyUnlocked.length > 0) saveStoryState(st);
  return { state: st, newlyUnlocked };
}

/** Refreshes the player's cozy Daily Coastal Gift Token (1 per morning, capped at 3—never touches authoritative harness cash). */
export function syncDailyGiftToken(day: number): { tokens: number; pouch: Record<string, number> } {
  const st = loadStoryState();
  const safeDay = Math.max(1, Math.floor(day));
  if (st.giftTokenDay === 0) {
    st.giftTokenDay = safeDay;
    st.giftTokensRemaining = Math.max(1, st.giftTokensRemaining);
    saveStoryState(st);
  } else if (safeDay > st.giftTokenDay) {
    st.giftTokenDay = safeDay;
    st.giftTokensRemaining = Math.min(3, st.giftTokensRemaining + 1);
    saveStoryState(st);
  }
  return { tokens: st.giftTokensRemaining, pouch: st.giftPouch };
}

export function getTotalGiftsInPouch(): number {
  const pouch = loadStoryState().giftPouch;
  return Object.values(pouch).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
}

/** Concise inline guidance & confirmation copy for Aoi's Kamakura Regional Gift Stall (costs $0, optional). */
export function formatGiftStallHint(opts: {
  tokens: number;
  pouchCount: number;
  lastClaimedName?: string | null;
}): string {
  const tokens = Math.max(0, Math.floor(Number(opts.tokens) || 0));
  const pouch = Math.max(0, Math.floor(Number(opts.pouchCount) || 0));
  const claimed = opts.lastClaimedName?.trim();
  if (claimed) {
    const pouchNote = pouch > 0 ? ` (${pouch} in Gift Pouch)` : "";
    const nextNote = tokens > 0 ? ` ${tokens} free token${tokens === 1 ? "" : "s"} left today.` : " Fresh token arrives tomorrow morning.";
    return `✓ Added ${claimed}${pouchNote} — talk to any neighbor or teammate and choose 🎁 Give Gift for ♥ (♥♥ if loved).${nextNote}`;
  }
  if (pouch > 0 && tokens > 0) {
    return `Free ($0) · ${pouch} in your Gift Pouch — talk to any neighbor or teammate and choose 🎁 Give Gift to earn ♥ (♥♥ if loved).`;
  }
  if (pouch > 0) {
    return `${pouch} in your Gift Pouch — talk to any neighbor or teammate and choose 🎁 Give Gift for ♥ (♥♥ if loved). Fresh free ($0) token arrives tomorrow morning.`;
  }
  if (tokens > 0) {
    return "Free ($0) — 1 token/day (up to 3). Pick one for your Gift Pouch, then talk to any neighbor or teammate → 🎁 Give Gift for ♥ (♥♥ if loved).";
  }
  return "Your Gift Pouch is empty for today — a fresh free ($0) token arrives tomorrow morning.";
}

export function claimRegionalGift(
  giftId: string,
  day: number,
): { ok: boolean; gift?: RegionalGiftDef; tokensLeft: number; pouch: Record<string, number> } {
  syncDailyGiftToken(day);
  const st = loadStoryState();
  const gift = REGIONAL_GIFTS.find((g) => g.id === giftId);
  if (!gift || st.giftTokensRemaining <= 0) {
    return { ok: false, tokensLeft: st.giftTokensRemaining, pouch: st.giftPouch };
  }
  st.giftTokensRemaining -= 1;
  st.giftPouch[giftId] = (Number(st.giftPouch[giftId]) || 0) + 1;
  st.lastGiftDay = Math.max(1, Math.floor(day));
  saveStoryState(st);
  return { ok: true, gift, tokensLeft: st.giftTokensRemaining, pouch: st.giftPouch };
}

export function giveRegionalGift(
  giftId: string,
  charId: string,
  day?: number,
): { ok: boolean; gift?: RegionalGiftDef; loved: boolean; reactionText: string; heartDelta: number } {
  const st = loadStoryState();
  const gift = REGIONAL_GIFTS.find((g) => g.id === giftId);
  const qty = Number(st.giftPouch[giftId] ?? 0);
  if (!gift || qty <= 0) {
    return { ok: false, loved: false, reactionText: "", heartDelta: 0 };
  }
  st.giftPouch[giftId] = qty - 1;
  if (st.giftPouch[giftId] <= 0) delete st.giftPouch[giftId];
  if (typeof day === "number" && day > 0) {
    st.lastGiftDay = Math.max(1, Math.floor(day));
  }
  const loved = gift.lovedBy.includes(charId);
  if (loved) {
    st.lovedGiftsGiven += 1;
    if (!st.lovedGiftChars.includes(charId)) st.lovedGiftChars.push(charId);
  }
  saveStoryState(st);

  const reactionText = loved ? gift.lovedQuotes[charId] || gift.likedQuote : gift.likedQuote;
  return {
    ok: true,
    gift,
    loved,
    reactionText,
    heartDelta: loved ? 2 : 1,
  };
}

export function saveStoryState(state: StoryState): void {
  try {
    window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearStoryState(): void {
  try {
    window.localStorage.removeItem(STORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getStoryFlags(): Record<string, string> {
  return loadStoryState().storyFlags;
}

export function recordStoryFlag(
  key: string,
  value: string,
  label: string,
  summary: string,
  day: number,
): StoryState {
  const st = loadStoryState();
  st.storyFlags[key] = value;
  const idx = st.decisions.findIndex((d) => d.key === key);
  const entry: StoryDecisionLog = { key, label, summary, day };
  if (idx >= 0) st.decisions[idx] = entry;
  else st.decisions.push(entry);
  saveStoryState(st);
  return st;
}

export function markChapterSeen(chapter: ChapterNum, unlockScrapbook = false): StoryState {
  const st = loadStoryState();
  if (!st.seenChapters.includes(chapter)) st.seenChapters.push(chapter);
  st.seenChapters.sort((a, b) => a - b);
  if (chapter > st.highestChapter) st.highestChapter = chapter;
  if (unlockScrapbook) st.scrapbookUnlocked = true;
  if (chapter >= 6) st.customCartridgeUnlocked = true;
  saveStoryState(st);
  return st;
}

export function isPierGameJamUnlocked(
  story?: Pick<StoryState, "seenChapters" | "jamCartridges">,
): boolean {
  const st = story ?? loadStoryState();
  return st.seenChapters.includes(7) || st.jamCartridges.length > 0;
}

export function recordJamCartridge(record: JamCartridgeRecord): StoryState {
  const st = loadStoryState();
  const idx = st.jamCartridges.findIndex((j) => j.id === record.id);
  if (idx >= 0) st.jamCartridges[idx] = record;
  else st.jamCartridges.unshift(record);
  if (st.jamCartridges.length > 12) st.jamCartridges.length = 12;
  saveStoryState(st);
  return st;
}

export function computeStudioMotto(flags: Record<string, string>): string {
  const rival = flags.rivalryPact;
  const buyout = flags.kuroganeDecision;
  if (buyout === "stay_independent" && rival === "coop_showcase") {
    return "“All Coast, Zero Crunch — Kamakura Indie Together.”";
  }
  if (buyout === "stay_independent" && rival === "friendly_challenge") {
    return "“Unbought, Unrushed, Unbeatable on the Bay.”";
  }
  if (buyout === "indie_distribution" && rival === "coop_showcase") {
    return "“From Kamakura Verandas to Players Everywhere.”";
  }
  if (buyout === "indie_distribution") {
    return "“Global Cartridges, Kamakura Heart Locked in Ink.”";
  }
  if (rival === "coop_showcase") {
    return "“Rising Tides Lift Every Kamakura Cartridge.”";
  }
  if (rival === "friendly_challenge") {
    return "“Friendly Rivals, Golden-Seal Craftsmanship.”";
  }
  return "“Handmade Pixel Worlds by the Kamakura Tide.”";
}

export interface AwardBracket {
  category: string;
  playerScore: number;
  meiScore: number;
  kuroScore: number;
  playerWins: boolean;
}

/**
 * Scales the Golden Cartridge Awards category & rival nominee scores honestly around
 * the player's actual critic score so a winning cartridge genuinely outscores its rivals
 * and never contradicts a higher-scoring nominee!
 */
export function computeAwardBracket(rawScore: number): AwardBracket {
  const score = Math.max(1, Math.min(10, Math.round(Number(rawScore) || 5)));
  if (score >= 9) {
    return {
      category: "Golden Cartridge · Kamakura Game of the Year",
      playerScore: score,
      meiScore: 8,
      kuroScore: 7,
      playerWins: true,
    };
  }
  if (score >= 7) {
    return {
      category: "Best Cozy Pixel Craft",
      playerScore: score,
      meiScore: score - 1,
      kuroScore: Math.max(5, score - 2),
      playerWins: true,
    };
  }
  if (score >= 5) {
    return {
      category: "Kamakura Rising Indie Award",
      playerScore: score,
      meiScore: score - 1,
      kuroScore: Math.max(3, score - 1),
      playerWins: true,
    };
  }
  return {
    category: "Kamakura Indie Finalist",
    playerScore: score,
    meiScore: 7,
    kuroScore: 6,
    playerWins: false,
  };
}

/** Formats a single Golden Cartridge trophy or Finalist honorable mention chip for Chronicle & Hall of Fame. */
export function formatAwardHonorChip(record: AwardTrophyRecord, includeYear = false): string {
  const yr = includeYear ? ` (Yr ${record.year})` : "";
  if (record.won) {
    return `🏆 ${record.category}: "${record.gameTitle}"${yr}`;
  }
  return `🎖 Finalist: "${record.gameTitle}" (★ ${record.score}/10)${yr}`;
}

/** Formats an honest section heading matching actual wins vs Finalist honorable mentions. */
export function formatAwardsSectionHeading(records: AwardTrophyRecord[]): string {
  const wins = records.filter((r) => r.won).length;
  const finalists = records.length - wins;
  if (wins > 0 && finalists === 0) {
    return `🏆 Golden Cartridge Trophies (${wins})`;
  }
  if (wins === 0 && finalists > 0) {
    return `🎖 Golden Cartridge Honors (${finalists} Finalist${finalists === 1 ? "" : "s"})`;
  }
  return `🏆 Golden Cartridge Trophies & Honors (${wins} Won · ${finalists} Finalist${finalists === 1 ? "" : "s"})`;
}

export interface StudioDecorContext {
  shippedCount: number;
  keepsakeCount: number;
  ownedUpgradeIds: string[];
}

/**
 * Evaluates and persists newly unlocked Studio Decor items based on studio milestones,
 * returning unlocked IDs, currently placed (active) IDs, and any newly unlocked IDs.
 */
export function evaluateStudioDecor(ctx: StudioDecorContext): {
  unlocked: StudioDecorId[];
  placed: StudioDecorId[];
  newlyUnlocked: StudioDecorId[];
} {
  const st = loadStoryState();
  const seen = new Set(st.seenChapters);
  const ownedSet = new Set(ctx.ownedUpgradeIds);
  const unlockedSet = new Set<StudioDecorId>(st.unlockedDecor);
  const newlyUnlocked: StudioDecorId[] = [];

  const grant = (id: StudioDecorId, cond: boolean) => {
    if (cond && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  grant("wall_posters", ctx.shippedCount >= 1);
  grant("lantern_garland", seen.has(2) || ctx.keepsakeCount >= 2);
  grant("desk_bonsai", st.discoveredFieldNotes.length >= 3);
  grant("enoden_tram", seen.has(6) || st.awardTrophies.some((t) => t.won));
  grant("kitsune_pennant", seen.has(2) || seen.has(7) || st.jamCartridges.length >= 1);
  grant("mikan_lantern", st.niboshiTreatsOwned || ownedSet.has("standing_desk") || ownedSet.has("studio_cat"));

  if (newlyUnlocked.length > 0) {
    st.unlockedDecor = [...unlockedSet];
    saveStoryState(st);
  }
  const disabledSet = new Set<StudioDecorId>(st.disabledDecor);
  const unlocked = [...unlockedSet];
  const placed = unlocked.filter((id) => !disabledSet.has(id));
  return { unlocked, placed, newlyUnlocked };
}

export function toggleStudioDecor(id: StudioDecorId): boolean {
  const st = loadStoryState();
  const idx = st.disabledDecor.indexOf(id);
  let placedNow: boolean;
  if (idx >= 0) {
    st.disabledDecor.splice(idx, 1);
    placedNow = true;
  } else {
    st.disabledDecor.push(id);
    placedNow = false;
  }
  saveStoryState(st);
  return placedNow;
}

export type CrtGenreModeId = "action" | "puzzle" | "rhythm";

export interface CrtGenreModeSpec {
  id: CrtGenreModeId;
  badge: string;
  actionLabel: string;
  hint: string;
}

export function getCrtGenreMode(typeId: string): CrtGenreModeSpec {
  if (typeId === "template_pack" || typeId === "coaching") {
    return {
      id: "puzzle",
      badge: "PUZZLE",
      actionLabel: "DROP & LOCK",
      hint: "Tap Space / Click when the gliding pixel rune aligns with the glowing target column for Chain Clears!",
    };
  }
  if (typeId === "community" || typeId === "newsletter") {
    return {
      id: "rhythm",
      badge: "COZY RHYTHM",
      actionLabel: "CATCH ON BEAT",
      hint: "Tap Space / Click as matcha cups, notes & hearts pass through the golden ring for PERFECT! streaks!",
    };
  }
  return {
    id: "action",
    badge: "ACTION",
    actionLabel: "JUMP & DASH",
    hint: "Tap Space / Click to leap hazards & chain coin pickups for ×2 / ×3 Action Combo multipliers!",
  };
}

export interface ArcadeLeaderboardEntry {
  id: string;
  title: string;
  topicId: string;
  typeId: string;
  modeBadge: string;
  hiScore: number;
  isJam: boolean;
  product: any;
}

/** Builds a sorted Studio Arcade High-Score Leaderboard across all shipped & Pier Jam cartridges. */
export function getArcadeLeaderboard(history: any[], jamCarts?: JamCartridgeRecord[]): ArcadeLeaderboardEntry[] {
  const st = loadStoryState();
  const scores = st.crtHighScores ?? {};
  const jams = jamCarts ?? st.jamCartridges ?? [];
  const entries: ArcadeLeaderboardEntry[] = [];

  for (const p of history) {
    const id = String(p.id || `${p.topicId}:${p.typeId}`);
    const fallbackKey = `${p.topicId}:${p.typeId}`;
    const hi = Math.max(Number(scores[id] ?? 0), Number(scores[fallbackKey] ?? 0));
    if (hi <= 0) continue;
    entries.push({
      id,
      title: displayProductName(p),
      topicId: String(p.topicId || "gaming"),
      typeId: String(p.typeId || "course"),
      modeBadge: getCrtGenreMode(String(p.typeId || "course")).badge,
      hiScore: hi,
      isJam: false,
      product: p,
    });
  }
  for (const j of jams) {
    const hi = Number(scores[j.id] ?? 0);
    if (hi <= 0) continue;
    entries.push({
      id: j.id,
      title: j.title,
      topicId: j.topicId,
      typeId: j.typeId,
      modeBadge: getCrtGenreMode(j.typeId).badge,
      hiScore: hi,
      isJam: true,
      product: {
        id: j.id,
        name: j.title,
        topicId: j.topicId,
        typeId: j.typeId,
        review: { score: j.score },
        shellId: j.shellId,
        stickerId: j.stickerId,
      },
    });
  }
  return entries.sort((a, b) => b.hiScore - a.hiScore).slice(0, 6);
}

// ---------------------------------------------------------------------------
// Live Team Mood & Synergy Presentation Cues
// ---------------------------------------------------------------------------
export type TeamMoodId = "inspired" | "in_zone" | "needs_tea" | "cozy";

export interface TeamMoodInput {
  charId: string;
  isDeveloping: boolean;
  bugsCount: number;
  crunchActive: boolean;
  townDayTaken: boolean;
  recentHitScore: number;
  lovedGiftReceived: boolean;
  hearts: number;
  matchaInspiredToday?: boolean;
}

export interface TeamMoodSpec {
  id: TeamMoodId;
  icon: string;
  label: string;
  emote: string;
  tip: string;
}

export function computeTeamMemberMood(input: TeamMoodInput): TeamMoodSpec {
  if (input.crunchActive || input.bugsCount >= 2) {
    return {
      id: "needs_tea",
      icon: "☕",
      label: "Needs Tea",
      emote: "☕",
      tip: "Squash bugs or whisk Veranda Matcha to spark ✨ Inspired!",
    };
  }
  if (
    input.matchaInspiredToday ||
    input.lovedGiftReceived ||
    input.townDayTaken ||
    input.recentHitScore >= 8 ||
    input.hearts >= 4
  ) {
    return {
      id: "inspired",
      icon: "✨",
      label: "Inspired",
      emote: "✨",
      tip: input.matchaInspiredToday
        ? "Glowing with silky Uji matcha warmth & Kamakura creative flow!"
        : "Glowing with Kamakura creative flow from recent warmth & hits!",
    };
  }
  if (input.isDeveloping) {
    return {
      id: "in_zone",
      icon: "⚡",
      label: "In the Zone",
      emote: "⚡",
      tip: "Clean build rhythm — share a Loved Gift or Tea Picnic to spark ✨ Inspired!",
    };
  }
  return {
    id: "cozy",
    icon: "🌿",
    label: "Cozy",
    emote: "♪",
    tip: "Give a Loved Regional Gift, host a Tea Picnic, or ship an 8+ hit to spark ✨ Inspired!",
  };
}

// ---------------------------------------------------------------------------
// Veranda Matcha Whisk Mini-Ritual Scoring & Daily Inspired Boost
// ---------------------------------------------------------------------------
export interface WhiskTapResult {
  points: 1 | 2 | 3;
  tier: "perfect" | "good" | "gentle";
  label: string;
}

export function evaluateWhiskTap(ringPos: number): WhiskTapResult {
  const dist = Math.abs(Math.max(0, Math.min(1, ringPos)) - 0.5);
  if (dist <= 0.16) return { points: 3, tier: "perfect", label: "✨ Silky Sweet Spot!" };
  if (dist <= 0.30) return { points: 2, tier: "good", label: "🍵 Smooth Whisk!" };
  return { points: 1, tier: "gentle", label: "🌿 Gentle Swirl" };
}

export interface MatchaRitualGrade {
  totalPoints: number;
  gradeTitle: string;
  blurb: string;
  grantsInspired: boolean;
}

export function gradeMatchaRitual(tapPoints: number[]): MatchaRitualGrade {
  const total = tapPoints.reduce((s, n) => s + (Number(n) || 0), 0);
  if (total >= 7) {
    return {
      totalPoints: total,
      gradeTitle: "Silky Uji Microfoam!",
      blurb: "Haru grins — glossy emerald foam! Everyone on the veranda feels ✨ Inspired today.",
      grantsInspired: true,
    };
  }
  if (total >= 5) {
    return {
      totalPoints: total,
      gradeTitle: "Warm Fragrant Matcha!",
      blurb: "Fragrant Uji matcha fills the cedar workshop — your team feels ✨ Inspired today.",
      grantsInspired: true,
    };
  }
  return {
    totalPoints: total,
    gradeTitle: "Cozy Rustic Brew!",
    blurb: "Warm and earthy by the sea breeze — Haru serves cups to everyone for an ✨ Inspired studio glow.",
    grantsInspired: true,
  };
}

export function recordMatchaRitualCompleted(day: number): StoryState {
  const st = loadStoryState();
  st.matchaRitualDay = Math.max(st.matchaRitualDay, Math.max(1, Number(day) || 1));
  saveStoryState(st);
  return st;
}

export function hasMatchaInspiredToday(day: number): boolean {
  const st = loadStoryState();
  return st.matchaRitualDay >= Math.max(1, Number(day) || 1);
}

// ---------------------------------------------------------------------------
// Franchise / Sequel Lineage Grouping & Year-in-Review Kamakura Almanac
// ---------------------------------------------------------------------------
export interface FranchiseLineage {
  baseTitle: string;
  titleCount: number;
  totalRevenueCents: number;
  peakScore: number;
  latestTitle: string;
  isSeries: boolean;
}

export function normalizeFranchiseBaseTitle(title: string): string {
  return String(title || "Untitled Cartridge")
    .trim()
    .replace(/\s+(?:DX|II|III|IV|V|VI|[2-9])$/i, "")
    .trim();
}

export function groupFranchiseLineages(history: any[]): FranchiseLineage[] {
  const groups = new Map<string, FranchiseLineage>();
  for (const p of history ?? []) {
    const fullTitle = displayProductName(p);
    const base = normalizeFranchiseBaseTitle(fullTitle);
    const key = base.toLowerCase();
    const rev = Math.max(0, Number(p?.salesCents ?? 0));
    const score = Math.max(0, Number(p?.review?.score ?? 0));
    const cur = groups.get(key);
    if (!cur) {
      groups.set(key, {
        baseTitle: base,
        titleCount: 1,
        totalRevenueCents: rev,
        peakScore: score,
        latestTitle: fullTitle,
        isSeries: false,
      });
    } else {
      cur.titleCount += 1;
      cur.totalRevenueCents += rev;
      cur.peakScore = Math.max(cur.peakScore, score);
      cur.latestTitle = fullTitle;
      cur.isSeries = cur.titleCount >= 2;
    }
  }
  return [...groups.values()].sort((a, b) => {
    if (a.isSeries !== b.isSeries) return a.isSeries ? -1 : 1;
    return b.totalRevenueCents - a.totalRevenueCents || b.peakScore - a.peakScore;
  });
}

export interface YearAlmanacFriend {
  id: string;
  name: string;
  hearts: number;
}

export interface YearAlmanacTopGame {
  id: string;
  title: string;
  topicId: string;
  typeId: string;
  score: number;
  shellId?: string | null;
  stickerId?: string | null;
}

export interface YearAlmanacData {
  studioName: string;
  year: number;
  day: number;
  motto: string;
  lifetimeRevenueCents: number;
  fans: number;
  shippedCount: number;
  topGame: YearAlmanacTopGame | null;
  closestFriend: YearAlmanacFriend | null;
  earnedSeals: SeasonId[];
  milestonesUnlocked: number;
  milestonesTotal: number;
  fieldNotesCount: number;
  franchises: FranchiseLineage[];
  featuredPhoto: { thumbDataUrl: string; caption: string; locationName: string; year: number; day: number } | null;
}

export function buildYearAlmanacData(input: {
  studioName: string;
  year: number;
  day: number;
  fans: number;
  history: any[];
  friends: YearAlmanacFriend[];
  featuredPhoto?: { thumbDataUrl: string; caption: string; locationName: string; year: number; day: number } | null;
}): YearAlmanacData {
  const st = loadStoryState();
  const history = input.history ?? [];
  const lifetimeRevenueCents = history.reduce((sum, p) => sum + Math.max(0, Number(p?.salesCents ?? 0)), 0);
  const topHist = history.reduce<any | null>(
    (b, p) => (!b || Number(p?.review?.score ?? 0) > Number(b?.review?.score ?? 0) ? p : b),
    null,
  );
  const topJam = (st.jamCartridges ?? []).reduce<JamCartridgeRecord | null>(
    (b, j) => (!b || Number(j.score ?? 0) > Number(b.score ?? 0) ? j : b),
    null,
  );
  let topGame: YearAlmanacTopGame | null = null;
  if (topHist) {
    topGame = {
      id: String(topHist.id || ""),
      title: displayProductName(topHist),
      topicId: String(topHist.topicId || "gaming"),
      typeId: String(topHist.typeId || "course"),
      score: Number(topHist.review?.score ?? 0),
    };
  } else if (topJam) {
    topGame = {
      id: topJam.id,
      title: topJam.title,
      topicId: topJam.topicId,
      typeId: topJam.typeId,
      score: topJam.score,
      shellId: topJam.shellId,
      stickerId: topJam.stickerId,
    };
  }

  const closestFriend =
    [...(input.friends ?? [])].sort((a, b) => b.hearts - a.hearts)[0] ?? null;

  return {
    studioName: input.studioName || "Kamakura Lantern Works",
    year: Math.max(1, Number(input.year ?? 1) || 1),
    day: Math.max(1, Number(input.day ?? 1) || 1),
    motto: computeStudioMotto(st.storyFlags),
    lifetimeRevenueCents,
    fans: Math.max(0, Number(input.fans ?? 0) || 0),
    shippedCount: history.length,
    topGame,
    closestFriend,
    earnedSeals: [...st.earnedSeasonalSeals],
    milestonesUnlocked: st.unlockedMilestones.length,
    milestonesTotal: CAREER_MILESTONES.length,
    fieldNotesCount: st.discoveredFieldNotes.length,
    franchises: groupFranchiseLineages(history),
    featuredPhoto: input.featuredPhoto ?? null,
  };
}

// ---------------------------------------------------------------------------
// Morning Kamakura Gazette & Daily Routine Hub Data Builder
// ---------------------------------------------------------------------------
export type GazetteActionId = "matcha" | "gift" | "shrine" | "field_notes" | "seasonal";

export interface GazetteChecklistItem {
  id: GazetteActionId;
  icon: string;
  title: string;
  status: string;
  done: boolean;
  ctaLabel: string;
}

export interface GazetteMailColumn {
  from: string;
  subject: string;
  body: string;
  day: number;
}

export interface MorningGazetteData {
  editionNum: number;
  day: number;
  season: SeasonId;
  seasonLabel: string;
  weatherLabel: string;
  headline: string;
  subhead: string;
  trendingTopics: string[];
  checklist: GazetteChecklistItem[];
  mail: GazetteMailColumn | null;
}

export function buildMorningGazetteData(input: {
  studioName: string;
  day: number;
  season: SeasonId;
  seasonLabel: string;
  weather: "sunny" | "breeze" | "rain";
  trendingTopics: string[];
  rivalTopicName?: string | null;
  nextEvent?: { name: string; daysUntil: number } | null;
  latestLaunch?: { title: string; score: number } | null;
  seasonalDone: number;
  seasonalTotal: number;
  seasonalSealEarned: boolean;
  mail: GazetteMailColumn | null;
}): MorningGazetteData {
  const st = loadStoryState();
  const day = Math.max(1, Number(input.day) || 1);
  const matchaDone = hasMatchaInspiredToday(day);
  const tokens = st.giftTokenDay === day ? st.giftTokensRemaining : 1;
  const pouchCount = Object.values(st.giftPouch).reduce((s, n) => s + (Number(n) || 0), 0);
  const notesFound = st.discoveredFieldNotes.length;
  const weatherLabel =
    input.weather === "rain" ? "🌧 Coastal Rain" : input.weather === "sunny" ? "☀ Sunlit Shonan Sky" : "🍃 Crisp Sea Breeze";

  let headline = `SHONAN INDIE WAVE: ${input.studioName.toUpperCase()} OPENS THE SHOJI FOR DAY ${day}`;
  let subhead = `Locals along Kamakura Coastal Lane are buzzing about handmade pixel games from the cedar veranda.`;
  if (input.latestLaunch && input.latestLaunch.score >= 8) {
    headline = `COASTAL HIT! “${input.latestLaunch.title}” EARNS ★${input.latestLaunch.score}/10 RAVES!`;
    subhead = `Players on the Enoden line are swapping cartridges while Aoi displays ${input.studioName}'s hit in her storefront.`;
  } else if (input.nextEvent && input.nextEvent.daysUntil <= 2) {
    headline = `LANTERNS LIT: ${input.nextEvent.name.toUpperCase()} OPENS IN ${input.nextEvent.daysUntil}D!`;
    subhead = `Kaito is firing up the taiyaki griddle on Enoshima Pier as indie studios prep their playable CRTs.`;
  } else if (input.rivalTopicName) {
    headline = `RIVAL WATCH: KITSUNE SOFTWORKS TEASES ${input.rivalTopicName.toUpperCase()} PROJECT`;
    subhead = `Mei's cozy rival studio is targeting ${input.rivalTopicName} this season—pick a fresh theme for peak demand!`;
  }

  const checklist: GazetteChecklistItem[] = [
    {
      id: "matcha",
      icon: "🍵",
      title: "Veranda Matcha Whisk",
      status: matchaDone ? "Served ✓ (Team ✨ Inspired!)" : "Ready with Haru (Daily Boost)",
      done: matchaDone,
      ctaLabel: matchaDone ? "Whisk Again" : "Whisk Now →",
    },
    {
      id: "gift",
      icon: "🎁",
      title: "Coastal Gift Token",
      status: tokens > 0 ? `${tokens} Free Token${tokens === 1 ? "" : "s"} Today` : pouchCount > 0 ? `${pouchCount} Gift${pouchCount === 1 ? "" : "s"} in Pouch` : "Claimed Today ✓",
      done: tokens === 0 && pouchCount === 0,
      ctaLabel: "Gift Stall →",
    },
    {
      id: "shrine",
      icon: "⛩",
      title: "Bamboo Shrine Omikuji",
      status: "Daily fortune slip & koi feeding",
      done: false,
      ctaLabel: "Visit Shrine →",
    },
    {
      id: "field_notes",
      icon: "✦",
      title: "Kamakura Field Notes",
      status: `${notesFound} / ${KAMAKURA_FIELD_NOTES.length} Sketched (Combo Rumors)`,
      done: notesFound >= KAMAKURA_FIELD_NOTES.length,
      ctaLabel: "Explore Map →",
    },
    {
      id: "seasonal",
      icon: input.season === "winter" ? "❄" : input.season === "fall" ? "🍁" : input.season === "summer" ? "☀" : "🌸",
      title: `${input.season.charAt(0).toUpperCase()}${input.season.slice(1)} Challenges`,
      status: input.seasonalSealEarned
        ? `${input.seasonalDone}/${input.seasonalTotal} · Postmark Seal Earned! ✓`
        : `${input.seasonalDone} / ${input.seasonalTotal} Completed`,
      done: input.seasonalSealEarned,
      ctaLabel: "Open Board →",
    },
  ];

  return {
    editionNum: day,
    day,
    season: input.season,
    seasonLabel: input.seasonLabel,
    weatherLabel,
    headline,
    subhead,
    trendingTopics: input.trendingTopics,
    checklist,
    mail: input.mail,
  };
}

// ---------------------------------------------------------------------------
// Founder Wardrobe Outfit & Studio Crest Persistence
// ---------------------------------------------------------------------------
export function getFounderOutfit(): FounderOutfitId {
  return loadStoryState().founderOutfit;
}

export function setFounderOutfit(outfit: FounderOutfitId): StoryState {
  const st = loadStoryState();
  st.founderOutfit = outfit;
  saveStoryState(st);
  return st;
}

export function getStudioCrest(): StudioCrestId {
  return loadStoryState().studioCrest;
}

export function setStudioCrest(crest: StudioCrestId): StoryState {
  const st = loadStoryState();
  st.studioCrest = crest;
  saveStoryState(st);
  return st;
}

// ---------------------------------------------------------------------------
// 16-Bit CRT Arcade Medal Tiers (Bronze 30+, Silver 60+, Gold 100+)
// ---------------------------------------------------------------------------
export type CrtMedalId = "bronze" | "silver" | "gold";

export interface CrtMedalTier {
  id: CrtMedalId;
  icon: string;
  label: string;
  shortLabel: string;
  minScore: number;
}

export function getCrtMedalTier(score: number): CrtMedalTier | null {
  const s = Math.max(0, Math.floor(Number(score) || 0));
  if (s >= 100) {
    return { id: "gold", icon: "🥇", label: "Gold Medal (100+)", shortLabel: "🥇 Gold", minScore: 100 };
  }
  if (s >= 60) {
    return { id: "silver", icon: "🥈", label: "Silver Medal (60+)", shortLabel: "🥈 Silver", minScore: 60 };
  }
  if (s >= 30) {
    return { id: "bronze", icon: "🥉", label: "Bronze Medal (30+)", shortLabel: "🥉 Bronze", minScore: 30 };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Pre-Production Craft Focus Pills & Live Team Craft Readiness Aggregation
// ---------------------------------------------------------------------------
export interface PitchFocusPillDef {
  id: "balanced" | "design" | "tech" | "hype";
  icon: string;
  label: string;
}

export const PITCH_FOCUS_PILLS: PitchFocusPillDef[] = [
  { id: "balanced", icon: "⚖", label: "Balanced" },
  { id: "design",   icon: "🎨", label: "Design" },
  { id: "tech",     icon: "⚙", label: "Code" },
  { id: "hype",     icon: "📣", label: "Hype" },
];

export interface TeamCraftReadiness {
  totalDesign: number;
  totalTech: number;
  totalHype: number;
  upgradeBonusDesign: number;
  upgradeBonusTech: number;
  upgradeBonusHype: number;
  trainingTodayCount: number;
  partTimeCount: number;
  raisedCount: number;
  teamCount: number;
  inspiredCount: number;
  engineLabel: string;
  synergyLabel: string;
  synergyTone: "great" | "amber" | "danger" | "good";
}

export interface EffectiveStaffCraft {
  design: number;
  tech: number;
  hype: number;
  rawDesign: number;
  rawTech: number;
  rawHype: number;
  isPartTime: boolean;
  isRaised: boolean;
  raiseStat: "design" | "tech" | "hype" | null;
  modified: boolean;
}

export interface StaffCompensationSummary {
  baseSalaryCents: number | null;
  currentSalaryCents: number | null;
  togglePaceSalaryCents: number | null;
  raiseSalaryCents: number | null;
  profitShareSalaryCents: number | null;
  profitSharePercent: number;
  isPartTime: boolean;
  isRaised: boolean;
  isShared: boolean;
}

export interface TeamPayrollSummary {
  payrollCents: number;
  cashCents: number;
  shortfallCents: number;
  daysUntilPayday: number;
  paydayLabel: string;
  tone: "danger" | "amber" | "good";
  text: string;
}

function lowestRawCraftStat(design: number, tech: number, hype: number): "design" | "tech" | "hype" {
  let stat: "design" | "tech" | "hype" = "design";
  let low = design;
  if (tech < low) {
    stat = "tech";
    low = tech;
  }
  if (hype < low) {
    stat = "hype";
  }
  return stat;
}

/**
 * Mirrors authoritative harness `raisedDayCraft` (`harness/src/tycoon.ts:1562-1591`):
 * Part-time halves each stored stat with `Math.floor(stat / 2)`, then a raise adds +1
 * to the lowest stored stat (authoritative `raise.stat` when provided).
 */
export function computeEffectiveStaffCraft(staffMember: {
  id?: string;
  design?: number;
  tech?: number;
  hype?: number;
  pace?: { value?: string } | null;
  raise?: { raised?: boolean; stat?: string } | null;
}): EffectiveStaffCraft {
  const rawDesign = Math.max(0, Math.floor(Number(staffMember?.design ?? 0) || 0));
  const rawTech = Math.max(0, Math.floor(Number(staffMember?.tech ?? 0) || 0));
  const rawHype = Math.max(0, Math.floor(Number(staffMember?.hype ?? 0) || 0));
  const isFounder = staffMember?.id === "founder";
  const isPartTime = !isFounder && staffMember?.pace?.value === "part";
  const isRaised = !isFounder && staffMember?.raise?.raised === true;

  let design = isPartTime ? Math.floor(rawDesign / 2) : rawDesign;
  let tech = isPartTime ? Math.floor(rawTech / 2) : rawTech;
  let hype = isPartTime ? Math.floor(rawHype / 2) : rawHype;

  let raiseStat: "design" | "tech" | "hype" | null = null;
  if (isRaised) {
    const rawStat = staffMember?.raise?.stat;
    raiseStat =
      rawStat === "design" || rawStat === "tech" || rawStat === "hype"
        ? rawStat
        : lowestRawCraftStat(rawDesign, rawTech, rawHype);
    if (raiseStat === "design") design += 1;
    else if (raiseStat === "tech") tech += 1;
    else hype += 1;
  }

  return {
    design,
    tech,
    hype,
    rawDesign,
    rawTech,
    rawHype,
    isPartTime,
    isRaised,
    raiseStat,
    modified: isPartTime || isRaised,
  };
}

/**
 * Derives a staff member's authoritative base seasonal salary from harness
 * `raise.salaryCents` and `profitShare.salaryCents` across both full-time
 * and part-time states without hardcoding any balance numbers in the frontend.
 */
export function deriveAuthoritativeBaseSalaryCents(staffMember: any): number | null {
  if (!staffMember || staffMember.id === "founder") return 0;
  const raised = Number(staffMember.raise?.salaryCents);
  const shared = Number(staffMember.profitShare?.salaryCents);
  const isPart = staffMember.pace?.value === "part";
  if (isPart) {
    if (Number.isFinite(raised) && raised > 0) {
      // Harness computes raised = paced + floor(paced / 2) = floor(3 * paced / 2);
      // ceil(2 * raised / 3) is the exact integer inverse for all non-negative paced.
      const paced = Math.ceil((raised * 2) / 3);
      return paced * 2;
    }
    return null;
  }
  if (Number.isFinite(raised) && Number.isFinite(shared) && raised > 0 && raised >= shared) {
    return Math.max(0, raised - shared);
  }
  return null;
}

/**
 * Computes exact authoritative current and alternate seasonal salaries for a
 * staff member directly from the harness payload (`pace`, `raise`, `profitShare`).
 */
export function computeStaffCompensationSummary(staffMember: any): StaffCompensationSummary {
  const isFounder = !staffMember || staffMember.id === "founder";
  const isPartTime = !isFounder && staffMember.pace?.value === "part";
  const isRaised = !isFounder && staffMember.raise?.raised === true;
  const isShared = !isFounder && staffMember.profitShare?.shared === true;
  const profitSharePercent = Number.isFinite(Number(staffMember?.profitShare?.percent))
    ? Number(staffMember.profitShare.percent)
    : 10;

  if (isFounder) {
    return {
      baseSalaryCents: 0,
      currentSalaryCents: 0,
      togglePaceSalaryCents: 0,
      raiseSalaryCents: 0,
      profitShareSalaryCents: 0,
      profitSharePercent: 0,
      isPartTime: false,
      isRaised: false,
      isShared: false,
    };
  }

  const rawRaise = Number(staffMember.raise?.salaryCents);
  const rawShare = Number(staffMember.profitShare?.salaryCents);
  const raiseSalaryCents = Number.isFinite(rawRaise) && rawRaise >= 0 ? rawRaise : null;
  const profitShareSalaryCents = Number.isFinite(rawShare) && rawShare >= 0 ? rawShare : null;
  const baseSalaryCents = deriveAuthoritativeBaseSalaryCents(staffMember);

  const calcFor = (pace: "full" | "part", raised: boolean, shared: boolean): number | null => {
    if (baseSalaryCents === null) return null;
    const paced = pace === "part" ? Math.floor(baseSalaryCents / 2) : baseSalaryCents;
    if (shared) return Math.max(0, paced - Math.floor(baseSalaryCents / 2));
    return raised ? paced + Math.floor(paced / 2) : paced;
  };

  const currentSalaryCents = isShared
    ? profitShareSalaryCents ?? calcFor(isPartTime ? "part" : "full", false, true)
    : isRaised
    ? raiseSalaryCents ?? calcFor(isPartTime ? "part" : "full", true, false)
    : calcFor(isPartTime ? "part" : "full", false, false);

  const nextPace: "full" | "part" = isPartTime ? "full" : "part";
  const togglePaceSalaryCents = calcFor(nextPace, isRaised, isShared);

  return {
    baseSalaryCents,
    currentSalaryCents,
    togglePaceSalaryCents,
    raiseSalaryCents,
    profitShareSalaryCents,
    profitSharePercent,
    isPartTime,
    isRaised,
    isShared,
  };
}

/**
 * Pure summary for the Team tab's payroll strip, reflecting authoritative
 * current cash vs current season payroll due without promising future sales.
 */
export function buildTeamPayrollSummary(input: {
  payrollCents: number;
  paydayLabel?: string | null;
  dayOfSeason?: number | null;
  cashCents: number;
  seasonLengthDays?: number;
}): TeamPayrollSummary | null {
  const payrollCents = Math.max(0, Math.floor(Number(input.payrollCents ?? 0) || 0));
  if (payrollCents <= 0) return null;
  const seasonLen = Math.max(1, Math.floor(Number(input.seasonLengthDays ?? 28) || 28));
  const dayOfSeason = Math.max(1, Math.min(seasonLen, Math.floor(Number(input.dayOfSeason ?? 1) || 1)));
  const daysUntilPayday = Math.max(0, seasonLen - dayOfSeason);
  const cashCents = Math.trunc(Number(input.cashCents ?? 0) || 0);
  const shortfallCents = Math.max(0, payrollCents - cashCents);
  const paydayLabel = String(input.paydayLabel || `Season Day ${seasonLen}`).trim();
  const whenText = daysUntilPayday === 0 ? "today" : `in ${daysUntilPayday}d`;

  const fmtWhole = (cents: number) => {
    const d = Math.round(cents / 100);
    return `${d < 0 ? "-" : ""}$${Math.abs(d).toLocaleString()}`;
  };
  const fmtShortfall = (cents: number) => `$${Math.max(1, Math.ceil(cents / 100)).toLocaleString()}`;

  let tone: TeamPayrollSummary["tone"] = "good";
  if (shortfallCents > 0 && daysUntilPayday <= 4) tone = "danger";
  else if (shortfallCents > 0 || daysUntilPayday <= 4) tone = "amber";

  const text =
    shortfallCents > 0
      ? `Payroll: ${fmtWhole(payrollCents)} due ${paydayLabel} (${whenText}) · ${fmtShortfall(shortfallCents)} short — Part-Time or Profit Share trims fixed pay before payday (balance dips negative if short).`
      : `Payroll: ${fmtWhole(payrollCents)} due ${paydayLabel} (${whenText}) · Covered by ${fmtWhole(cashCents)} cash.`;

  return {
    payrollCents,
    cashCents,
    shortfallCents,
    daysUntilPayday,
    paydayLabel,
    tone,
    text,
  };
}

export interface SeasonalLaunchWindow {
  dayOfSeason: number;
  daysLeftInSeason: number;
  seasonFlipsInDays: number;
  launchDayOfSeason: number;
  trendWindow: "full" | "partial" | "missed" | "none";
  trendSalesDays: number;
  rivalWindow: "active" | "clears" | "none";
}

/**
 * Pure presentation helper mirroring `harness/src/tycoon.ts`:
 * - Seasonal +20% trend (`applySale:3785`) evaluates per individual sales day (4-day window).
 * - Rival -10% cut (`finishRelease:3242`) locks on release day.
 */
export function evaluateSeasonalLaunchWindow(input: {
  dayOfSeason?: number | null;
  estDaysRemaining: number;
  isFavoredToday: boolean;
  isRivalToday: boolean;
  seasonLengthDays?: number;
}): SeasonalLaunchWindow {
  const seasonLen = Math.max(1, Math.floor(Number(input.seasonLengthDays ?? 28) || 28));
  const rawDay = Math.floor(Number(input.dayOfSeason ?? 0) || 0);
  const hasCalendar = rawDay >= 1;
  const dayOfSeason = hasCalendar ? Math.min(seasonLen, rawDay) : 1;
  const daysLeftInSeason = Math.max(0, seasonLen - dayOfSeason);
  const seasonFlipsInDays = daysLeftInSeason + 1;
  const estRem = Math.max(0, Math.floor(Number(input.estDaysRemaining ?? 0) || 0));
  const launchDayOfSeason = dayOfSeason + estRem;

  let trendWindow: SeasonalLaunchWindow["trendWindow"] = "none";
  let trendSalesDays = 0;
  if (input.isFavoredToday) {
    if (!hasCalendar) {
      trendWindow = "full";
      trendSalesDays = 4;
    } else if (launchDayOfSeason > seasonLen) {
      trendWindow = "missed";
      trendSalesDays = 0;
    } else if (launchDayOfSeason + 3 > seasonLen) {
      trendWindow = "partial";
      trendSalesDays = Math.max(1, Math.min(3, seasonLen - launchDayOfSeason + 1));
    } else {
      trendWindow = "full";
      trendSalesDays = 4;
    }
  }

  let rivalWindow: SeasonalLaunchWindow["rivalWindow"] = "none";
  if (input.isRivalToday) {
    rivalWindow = hasCalendar && launchDayOfSeason > seasonLen ? "clears" : "active";
  }

  return {
    dayOfSeason,
    daysLeftInSeason,
    seasonFlipsInDays,
    launchDayOfSeason,
    trendWindow,
    trendSalesDays,
    rivalWindow,
  };
}

export function computeTeamCraftReadiness(input: {
  staff: Array<{
    id?: string;
    hired?: boolean;
    design?: number;
    tech?: number;
    hype?: number;
    trainedToday?: boolean;
    pace?: { value?: string } | null;
    raise?: { raised?: boolean; stat?: string } | null;
  }>;
  upgrades?: Array<{ id?: string; owned?: boolean; kind?: string }>;
  officeLevel?: number;
  inspiredCount?: number;
  engineId?: string | null;
  discoveredFit?: string | null;
  isRumored?: boolean;
  isFavored?: boolean;
  isRivalTopic?: boolean;
  trendWindow?: SeasonalLaunchWindow["trendWindow"];
  trendSalesDays?: number;
  rivalWindow?: SeasonalLaunchWindow["rivalWindow"];
}): TeamCraftReadiness {
  const active = (input.staff ?? []).filter((s) => s.hired !== false);
  const effectiveStaff = active.map((s) => computeEffectiveStaffCraft(s));
  const baseDesign = effectiveStaff.length > 0 ? effectiveStaff.reduce((sum, s) => sum + s.design, 0) : 2;
  const baseTech = effectiveStaff.length > 0 ? effectiveStaff.reduce((sum, s) => sum + s.tech, 0) : 2;
  const baseHype = effectiveStaff.length > 0 ? effectiveStaff.reduce((sum, s) => sum + s.hype, 0) : 2;
  const partTimeCount = effectiveStaff.filter((s) => s.isPartTime).length;
  const raisedCount = effectiveStaff.filter((s) => s.isRaised).length;
  const teamCount = Math.max(1, active.length);
  const ownedUpgrades = (input.upgrades ?? []).filter((u) => u && u.owned);
  const officeBonus = Number(input.officeLevel ?? 1) >= 2 && teamCount > 0 ? 1 : 0;
  const upgradeBonusDesign = ownedUpgrades.filter((u) => u.kind === "design" || u.id === "standing_desk").length * teamCount + officeBonus;
  const upgradeBonusTech = ownedUpgrades.filter((u) => u.kind === "tech" || u.id === "second_monitor").length * teamCount + officeBonus;
  const upgradeBonusHype = ownedUpgrades.filter((u) => u.kind === "hype" || u.id === "ring_light").length * teamCount;
  const totalDesign = baseDesign + upgradeBonusDesign;
  const totalTech = baseTech + upgradeBonusTech;
  const totalHype = baseHype + upgradeBonusHype;
  const trainingTodayCount = active.filter((s) => Boolean(s.trainedToday)).length;
  const inspiredCount = Math.max(0, Math.min(teamCount, Math.floor(Number(input.inspiredCount ?? 0))));
  const engineLabel = input.engineId ? "Kuma2D (+1 Score)" : "Hand-Rolled";

  const effTrendWindow: SeasonalLaunchWindow["trendWindow"] =
    input.trendWindow ?? (input.isFavored ? "full" : "none");
  const effRivalWindow: SeasonalLaunchWindow["rivalWindow"] =
    input.rivalWindow ?? (input.isRivalTopic ? "active" : "none");

  let synergyLabel = "🌿 Fresh Combo";
  let synergyTone: TeamCraftReadiness["synergyTone"] = "good";
  if (effTrendWindow === "missed") {
    synergyLabel = "⏳ Trend Ends Pre-Ship";
    synergyTone = "amber";
  } else if (effTrendWindow === "partial") {
    const days = Math.max(1, Math.min(3, Number(input.trendSalesDays ?? 1)));
    synergyLabel = input.discoveredFit === "great" ? `★ Great + 🔥 ${days}/4d` : `🔥 +20% (${days}/4d)`;
    synergyTone = "amber";
  } else if (effTrendWindow === "full" && input.discoveredFit === "great") {
    synergyLabel = "★ Great + 🔥 +20%";
    synergyTone = "great";
  } else if (effTrendWindow === "full") {
    synergyLabel = "🔥 Trend +20%";
    synergyTone = "great";
  } else if (effRivalWindow === "active") {
    synergyLabel = "⚠ Rival −10%";
    synergyTone = "danger";
  } else if (input.discoveredFit === "great") {
    synergyLabel = "★ Great Fit";
    synergyTone = "great";
  } else if (input.isRumored) {
    synergyLabel = "💡 Rumor Hint";
    synergyTone = "amber";
  } else if (input.discoveredFit === "bad") {
    synergyLabel = "× Tough Fit";
    synergyTone = "danger";
  } else if (input.discoveredFit === "okay") {
    synergyLabel = "△ Okay Fit";
    synergyTone = "amber";
  } else if (input.discoveredFit === "good") {
    synergyLabel = "✓ Good Fit";
    synergyTone = "good";
  }

  return {
    totalDesign,
    totalTech,
    totalHype,
    upgradeBonusDesign,
    upgradeBonusTech,
    upgradeBonusHype,
    trainingTodayCount,
    partTimeCount,
    raisedCount,
    teamCount,
    inspiredCount,
    engineLabel,
    synergyLabel,
    synergyTone,
  };
}

// ---------------------------------------------------------------------------
// Living Launch-Day Detection & End-of-Day Highlights Chips
// ---------------------------------------------------------------------------
export interface DayHighlightChip {
  icon: string;
  label: string;
  tone: "great" | "amber" | "good";
}

export function getActiveLaunchProduct(history: any[] | null | undefined): any | null {
  if (!Array.isArray(history)) return null;
  let best: any | null = null;
  for (const p of history) {
    if (!p || p.status !== "released") continue;
    if (!best || Number(p.releasedDay ?? 0) > Number(best.releasedDay ?? 0)) {
      best = p;
    }
  }
  return best;
}

/**
 * Resolves the exact authoritative `product.id` that `#launch-ticker` represents.
 * Never invents a release: if the ticker named an explicit product id that is no
 * longer actively selling (`status === "released"`), returns `null` so callers
 * cleanly fall back to the top of the Projects drawer.
 */
export function resolveLaunchTickerTargetId(
  tickerProductId: string | null | undefined,
  history: any[] | null | undefined,
): string | null {
  if (!Array.isArray(history) || history.length === 0) return null;
  const trimmed = typeof tickerProductId === "string" ? tickerProductId.trim() : "";
  if (trimmed) {
    const matched = history.find((p) => p && p.status === "released" && String(p.id ?? "") === trimmed);
    return matched ? String(matched.id) : null;
  }
  const active = getActiveLaunchProduct(history);
  return active && active.id != null && String(active.id).trim() ? String(active.id) : null;
}

export function buildDayHighlights(input: {
  day: number;
  matchaDone: boolean;
  giftGivenToday?: boolean;
  devCapsulePulledToday?: boolean;
  fieldNotesTotal: number;
  earnedSealsCount: number;
  activeLaunchTitle?: string | null;
}): DayHighlightChip[] {
  const chips: DayHighlightChip[] = [];
  if (input.activeLaunchTitle) {
    chips.push({ icon: "🎉", label: `Launch Week: ${input.activeLaunchTitle}`, tone: "amber" });
  }
  if (input.matchaDone) {
    chips.push({ icon: "🍵", label: "Matcha Whisk Served", tone: "great" });
  }
  if (input.giftGivenToday) {
    chips.push({ icon: "🎁", label: "Coastal Gift Shared", tone: "great" });
  }
  if (input.devCapsulePulledToday) {
    chips.push({ icon: "🕹", label: "Retro Dev Capsule", tone: "good" });
  }
  if (input.fieldNotesTotal > 0) {
    chips.push({ icon: "✦", label: `${input.fieldNotesTotal}/12 Field Notes`, tone: "good" });
  }
  if (input.earnedSealsCount > 0) {
    chips.push({ icon: "🌸", label: `${input.earnedSealsCount} Seasonal Seal${input.earnedSealsCount === 1 ? "" : "s"}`, tone: "amber" });
  }
  return chips;
}

// ---------------------------------------------------------------------------
// Cross-Modal Keyboard Shortcut Hygiene Guard
// ---------------------------------------------------------------------------
export function shouldAllowGlobalShortcut(input: {
  key: string;
  targetTag?: string | null;
  isContentEditable?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  modalOpen: boolean;
  dialogueOpen: boolean;
  crtOpen: boolean;
}): boolean {
  const tag = (input.targetTag || "").toUpperCase();
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || input.isContentEditable) return false;
  if (input.ctrlKey || input.metaKey || input.altKey) return false;
  const k = input.key.toLowerCase();
  if (k === "escape") return true;
  if (input.modalOpen || input.dialogueOpen || input.crtOpen) return false;
  return true;
}

/**
 * Local Escape guard for the optional Shrine ema wish input (`#inp-ema-wish`).
 * Allows predictable Escape dismissal without altering global non-Shrine inputs,
 * while strictly ignoring active IME composition (`isComposing`, `keyCode === 229`,
 * or tracked `compositionstart`/`compositionend`) and modified shortcuts.
 */
export function shouldShrineInputEscapeDismiss(input: {
  key: string;
  isComposing?: boolean;
  keyCode?: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): boolean {
  if (input.key !== "Escape") return false;
  if (input.isComposing || input.keyCode === 229) return false;
  if (input.ctrlKey || input.metaKey || input.altKey) return false;
  return true;
}

export type EscapeDismissTarget = "crt" | "modal" | "dialogue" | "tools" | "tour" | "photo" | "drawer" | "none";

/**
 * Resolves the topmost dismissible overlay for Escape so higher-z overlays
 * (CRT, modal dialogs, portrait dialogues) ALWAYS close before lower-z chrome
 * like `#hud-tools-popover`, preventing focus hijack onto `#btn-hud-tools`.
 */
export function resolveEscapeDismissTarget(input: {
  crtOpen: boolean;
  modalOpen: boolean;
  dialogueOpen: boolean;
  toolsMenuOpen: boolean;
  tourActive: boolean;
  photoMode: boolean;
  drawerOpen: boolean;
}): EscapeDismissTarget {
  if (input.crtOpen) return "crt";
  if (input.modalOpen) return "modal";
  if (input.dialogueOpen) return "dialogue";
  if (input.toolsMenuOpen) return "tools";
  if (input.tourActive) return "tour";
  if (input.photoMode) return "photo";
  if (input.drawerOpen) return "drawer";
  return "none";
}

// ---------------------------------------------------------------------------
// Persisted Mid-Build Creative Direction Spark Lifecycle (studio-scoped)
// ---------------------------------------------------------------------------
export function getPendingSparkProductId(): string | null {
  return loadStoryState().pendingSparkProductId;
}

export function setPendingSparkProductId(productId: string | null): void {
  const st = loadStoryState();
  const clean = typeof productId === "string" && productId.trim() ? productId.trim() : null;
  if (st.pendingSparkProductId === clean) return;
  st.pendingSparkProductId = clean;
  saveStoryState(st);
}

export function hasSparkCardBeenShown(productId: string): boolean {
  const clean = String(productId || "").trim();
  if (!clean) return false;
  return loadStoryState().sparkCardShownIds.includes(clean);
}

export function markSparkCardResolved(productId: string): void {
  const clean = String(productId || "").trim();
  const st = loadStoryState();
  if (clean && !st.sparkCardShownIds.includes(clean)) {
    st.sparkCardShownIds.push(clean);
  }
  if (!clean || st.pendingSparkProductId === clean) {
    st.pendingSparkProductId = null;
  }
  saveStoryState(st);
}

// ---------------------------------------------------------------------------
// Kamakura Lane Daily Retro Dev Capsule (1x/day free retro game-dev trivia!)
// ---------------------------------------------------------------------------
export function getDevCapsuleProgress(): {
  collectedIds: string[];
  collectedCount: number;
  totalCount: number;
  lastCapsuleDay: number;
  latestCapsule: RetroDevCapsule | null;
} {
  const st = loadStoryState();
  const ids = st.collectedDevCapsules;
  const lastId = ids[ids.length - 1];
  const latestCapsule = lastId ? RETRO_DEV_CAPSULES.find((c) => c.id === lastId) ?? null : null;
  return {
    collectedIds: [...ids],
    collectedCount: ids.length,
    totalCount: RETRO_DEV_CAPSULES.length,
    lastCapsuleDay: st.lastCapsuleDay,
    latestCapsule,
  };
}

export function pullDailyDevCapsule(day: number): {
  ok: boolean;
  alreadyPulledToday: boolean;
  capsule: RetroDevCapsule | null;
  collectedCount: number;
  totalCount: number;
  isNew: boolean;
} {
  const safeDay = Math.max(1, Math.trunc(day || 1));
  const st = loadStoryState();
  if (st.lastCapsuleDay === safeDay) {
    const lastId = st.collectedDevCapsules[st.collectedDevCapsules.length - 1];
    const latest = (lastId && RETRO_DEV_CAPSULES.find((c) => c.id === lastId)) || RETRO_DEV_CAPSULES[0];
    return {
      ok: false,
      alreadyPulledToday: true,
      capsule: latest,
      collectedCount: st.collectedDevCapsules.length,
      totalCount: RETRO_DEV_CAPSULES.length,
      isNew: false,
    };
  }
  const uncollected = RETRO_DEV_CAPSULES.filter((c) => !st.collectedDevCapsules.includes(c.id));
  let chosen: RetroDevCapsule;
  let isNew = false;
  if (uncollected.length > 0) {
    chosen = uncollected[(safeDay - 1) % uncollected.length];
    st.collectedDevCapsules.push(chosen.id);
    isNew = true;
  } else {
    chosen = RETRO_DEV_CAPSULES[(safeDay - 1) % RETRO_DEV_CAPSULES.length];
  }
  st.lastCapsuleDay = safeDay;
  saveStoryState(st);
  return {
    ok: true,
    alreadyPulledToday: false,
    capsule: chosen,
    collectedCount: st.collectedDevCapsules.length,
    totalCount: RETRO_DEV_CAPSULES.length,
    isNew,
  };
}

// ---------------------------------------------------------------------------
// Live Bottom-Left Avatar Dock Status Tooltip Labels
// ---------------------------------------------------------------------------
export function computeAvatarDockStatus(input: {
  charId: string;
  isDeveloping: boolean;
  isReadyToShip?: boolean;
  devFocus?: string | null;
  bugsCount?: number;
  isLunch?: boolean;
  isOffShift?: boolean;
  inspired?: boolean;
  scene?: string;
}): string {
  const { charId, isDeveloping, isReadyToShip, devFocus, bugsCount = 0, isLunch, isOffShift, inspired, scene } = input;
  const displayName =
    charId === "founder"
      ? "Founder"
      : charId === "mira"
      ? "Mina"
      : charId === "theo"
      ? "Theo"
      : charId === "creative"
      ? "Sora"
      : charId;

  if (scene && scene !== "studio" && charId === "founder") {
    const place = scene === "town" ? "Coastal Lane 🏮" : scene === "shrine" ? "Bamboo Shrine ⛩" : "Enoshima Pier 🎪";
    return `${displayName} · Exploring ${place}`;
  }
  if (isOffShift) return `${displayName} · Evening Wind-Down 🌙`;
  if (isLunch) return `${displayName} · Veranda Lunch 🍱`;
  if (isReadyToShip) return `${displayName} · Ready to Ship 🚀`;
  if (isDeveloping) {
    if (bugsCount > 0 && (charId === "theo" || devFocus === "tech")) {
      return `${displayName} · Squashing Bugs 🐞`;
    }
    if (charId === "mira") return `${displayName} · ${inspired ? "Designing ✨" : "Pixel Craft 🎨"}`;
    if (charId === "theo") return `${displayName} · ${inspired ? "60fps Code ⚡" : "Coding Engine 💻"}`;
    if (charId === "creative") return `${displayName} · ${inspired ? "Painting Cover ✨" : "Art & Hype 📣"}`;
    return `${displayName} · ${inspired ? "Directing ✨" : "Building Game 🛠"}`;
  }
  if (inspired) return `${displayName} · Matcha Inspired ✨`;
  return `${displayName} · Idle on Veranda 🌿`;
}

// ---------------------------------------------------------------------------
// Streamlined Pitch & Contextual Build Card Helpers (Pure Presentation Logic)
// ---------------------------------------------------------------------------
export interface PitchDisclosureDefaultsInput {
  shippedCount: number;
  engineOwned: boolean;
  engineId?: string | null;
  userToggledAdvanced?: boolean | null;
  userEngineChoice?: string | null;
  focusLabel: string;
  sizeLabel: string;
  priceLabel: string;
  pricePercent?: number;
  audienceId?: string | null;
  audienceLabel?: string | null;
  marketingId?: string | null;
  marketingLabel?: string | null;
  marketingCostCents?: number;
}

export interface PitchDisclosureDefaults {
  advancedOpen: boolean;
  recommendedEngineId: string;
  summaryLine: string;
}

export function computePitchDisclosureDefaults(input: PitchDisclosureDefaultsInput): PitchDisclosureDefaults {
  const advancedOpen = input.userToggledAdvanced ?? false;
  const recommendedEngineId =
    input.userEngineChoice !== null && input.userEngineChoice !== undefined
      ? input.userEngineChoice
      : input.engineOwned && input.engineId
      ? input.engineId
      : "";
  const engineTxt = recommendedEngineId ? "Kuma2D" : "Hand-Rolled";
  const cleanSize =
    !input.sizeLabel || input.sizeLabel === "Catalog" ? "Standard" : input.sizeLabel;
  const parts = [input.focusLabel || "Balanced", cleanSize, engineTxt];
  const isCustomPrice =
    typeof input.pricePercent === "number"
      ? input.pricePercent !== 100
      : Boolean(input.priceLabel && input.priceLabel !== "Standard" && input.priceLabel !== "Catalog");
  if (isCustomPrice && input.priceLabel) {
    parts.push(input.priceLabel);
  }
  const audienceId = typeof input.audienceId === "string" ? input.audienceId.trim() : "";
  if (audienceId && audienceId !== "everyone") {
    parts.push((input.audienceLabel || audienceId).trim());
  }
  const marketingId = typeof input.marketingId === "string" ? input.marketingId.trim() : "";
  if (marketingId && marketingId !== "none") {
    const mktBase = (input.marketingLabel || marketingId).trim();
    const costCents = Number(input.marketingCostCents ?? 0);
    const mktTxt =
      Number.isFinite(costCents) && costCents > 0 && !mktBase.includes("$")
        ? `${mktBase} ($${Math.round(costCents / 100)})`
        : mktBase;
    parts.push(mktTxt);
  }
  return {
    advancedOpen,
    recommendedEngineId,
    summaryLine: parts.join(" · "),
  };
}

export interface BuildCardGuidanceInput {
  ready: boolean;
  devDays: number;
  devDaysRequired: number;
  bugsCount: number;
  bugsFixing: boolean;
  hasPendingSpark: boolean;
  armedTactics: string[];
  pivotOpen: boolean;
  userToggledTactics?: boolean | null;
  crunchState?: "idle" | "armed" | "resting" | null;
  researchSpikePending?: boolean;
}

export interface BuildCardGuidance {
  primaryAction: "ship" | "work_end_day";
  recommendationBanner: string | null;
  recommendationTone: "great" | "amber" | "danger" | null;
  tacticsMetaLabel: string;
  tacticsSummaryLabel: string;
  tacticsOpen: boolean;
}

export function computeBuildCardGuidance(input: BuildCardGuidanceInput): BuildCardGuidance {
  const crunchResting = input.crunchState === "resting";
  const fixingReadyBugs = Boolean(input.ready && input.bugsCount > 0 && input.bugsFixing && !crunchResting);
  const primaryAction: "ship" | "work_end_day" = input.ready && !fixingReadyBugs ? "ship" : "work_end_day";
  let recommendationBanner: string | null = null;
  let recommendationTone: "great" | "amber" | "danger" | null = null;

  if (crunchResting && input.ready && input.bugsCount > 0 && input.bugsFixing) {
    recommendationBanner = `Team is resting from Focus Sprint today (0 personal craft) — the already-armed bug pass clears 0 bugs today. Ship now, or Rest & End Day before squashing.`;
    recommendationTone = "amber";
  } else if (crunchResting && input.ready && input.bugsCount > 0) {
    recommendationBanner = `Ready to ship, with ${input.bugsCount} bug${input.bugsCount === 1 ? "" : "s"} left. Team is resting from Focus Sprint today (0 personal craft) — Ship now, or Rest & End Day before squashing.`;
    recommendationTone = "amber";
  } else if (crunchResting && !input.ready && input.bugsCount > 0 && input.bugsFixing) {
    recommendationBanner = `Team is resting from Focus Sprint today (0 personal craft) — the already-armed bug pass clears 0 bugs and disarms on End Day. Rest & End Day first, then squash bugs.`;
    recommendationTone = "amber";
  } else if (crunchResting && !input.ready && input.researchSpikePending) {
    recommendationBanner = `Team is resting from Focus Sprint today (0 personal craft) — the already-armed Research Spike yields 0 RP on End Day.`;
    recommendationTone = "amber";
  } else if (crunchResting && !input.ready && input.bugsCount > 0) {
    recommendationBanner = `Team is resting from Focus Sprint today (0 personal craft) — Rest & End Day first, then squash ${input.bugsCount === 1 ? "that bug" : `those ${input.bugsCount} bugs`}.`;
    recommendationTone = "amber";
  } else if (crunchResting && !input.ready) {
    recommendationBanner = `Team is resting from Focus Sprint today (0 personal craft) — Rest & End Day to finish recovery.`;
    recommendationTone = "amber";
  } else if (fixingReadyBugs) {
    recommendationBanner = `Bug-squash pass armed — click Run Bug-Squash Pass & End Day to clear ${input.bugsCount === 1 ? "that bug" : `those ${input.bugsCount} bugs`} before shipping (or Ship Now Anyway).`;
    recommendationTone = "great";
  } else if (input.ready && input.bugsCount > 0) {
    recommendationBanner = `Ready to ship, with ${input.bugsCount} bug${input.bugsCount === 1 ? "" : "s"} left — Ship now, or spend 1 extra day on Squash Bugs for a cleaner review.`;
    recommendationTone = "amber";
  } else if (input.hasPendingSpark && !input.ready) {
    recommendationBanner = "💡 Your team has a creative direction spark for this build — click Team Idea whenever you're ready!";
    recommendationTone = "great";
  } else if (!input.ready && input.bugsCount >= 2 && !input.bugsFixing) {
    recommendationBanner = `🐞 ${input.bugsCount} bugs spotted — arm Squash Bugs (or swat them on the studio desks) for a higher review.`;
    recommendationTone = "danger";
  }

  const armed = input.armedTactics.filter(Boolean);
  const tacticsMetaLabel = armed.length > 0 ? armed.join(" · ") : "Optional";
  const tacticsSummaryLabel =
    armed.length > 0
      ? `🧰 Producer Tactics · ${tacticsMetaLabel}`
      : "🧰 Producer Tactics";
  const tacticsOpen = input.pivotOpen || Boolean(input.userToggledTactics);

  return {
    primaryAction,
    recommendationBanner,
    recommendationTone,
    tacticsMetaLabel,
    tacticsSummaryLabel,
    tacticsOpen,
  };
}

export interface BoardRdDisclosureInput {
  rp: number;
  lockedCosts: number[];
  shippedCount: number;
  engineOwned: boolean;
  engineCanBuy: boolean;
  hasEngine: boolean;
}

export interface BoardRdDisclosure {
  autoOpen: boolean;
  minResearchCost: number;
  canAffordResearch: boolean;
  summaryMeta: string;
}

export function computeBoardRdDisclosure(input: BoardRdDisclosureInput): BoardRdDisclosure {
  const rp = Math.max(0, Number(input.rp ?? 0) || 0);
  const minResearchCost = (input.lockedCosts ?? []).reduce(
    (m, c) => (Number.isFinite(c) && c > 0 ? Math.min(m, c) : m),
    Infinity,
  );
  const hasLockedResearch = Number.isFinite(minResearchCost);
  const canAffordResearch = hasLockedResearch && rp >= minResearchCost;
  const autoOpen = canAffordResearch || input.shippedCount > 0 || input.engineOwned || input.engineCanBuy;

  let summaryMeta: string;
  if (autoOpen) {
    summaryMeta = `${rp} RP${input.engineOwned ? " · Kuma2D ✓" : ""}`;
  } else if (rp > 0 && hasLockedResearch) {
    summaryMeta = `${rp} RP · Unlocks at ${minResearchCost} RP`;
  } else if (rp > 0) {
    summaryMeta = input.hasEngine ? `${rp} RP · Engine unlocks with cash` : `${rp} RP`;
  } else if (!hasLockedResearch && input.hasEngine) {
    summaryMeta = "Engine unlocks with cash";
  } else {
    summaryMeta = "Unlocks with RP after Game #1";
  }

  return { autoOpen, minResearchCost, canAffordResearch, summaryMeta };
}

export interface BoardResearchTopicItem {
  id: string;
  name: string;
  cost: number;
  trending: boolean;
}

export interface BoardResearchTypeItem {
  id: string;
  name: string;
  cost: number;
  devDays?: number;
  priceCents?: number;
}

export interface BoardResearchButtonSpec {
  kind: "topic" | "type";
  id: string;
  name: string;
  cost: number;
  trending: boolean;
  affordable: boolean;
  shortBy: number;
  label: string;
  title: string;
}

export interface BoardResearchSummaryInput {
  rp: number;
  lockedTopics: BoardResearchTopicItem[];
  lockedTypes: BoardResearchTypeItem[];
  engineOwned: boolean;
  engineCanBuy: boolean;
}

export interface BoardResearchSummary {
  rp: number;
  badgeTone: "great" | "amber" | "";
  hasTrendingLocked: boolean;
  canAffordAny: boolean;
  canAffordTrending: boolean;
  canAffordGenre: boolean;
  guidanceLine: string;
  benefitLine: string;
  topicButtons: BoardResearchButtonSpec[];
  typeButtons: BoardResearchButtonSpec[];
}

/**
 * Pure, authoritative Board Research Lab projection:
 * - Surfaces currently trending locked themes first with a 🔥 tag so players jumping from
 *   Gazette/Shrine spot the exact seasonal unlock immediately.
 * - States live RP affordability, RP shortfall, genre alternatives (days/price), and whether
 *   the cash-priced Kuma2D Engine is available—while reminding players that pitching needs no research.
 */
export function buildBoardResearchSummary(input: BoardResearchSummaryInput): BoardResearchSummary {
  const rp = Math.max(0, Math.floor(Number(input.rp ?? 0) || 0));
  const sortedTopics = [...(input.lockedTopics ?? [])].sort(
    (a, b) => Number(Boolean(b.trending)) - Number(Boolean(a.trending)),
  );
  const lockedTypes = [...(input.lockedTypes ?? [])];

  const minCostOf = (items: Array<{ cost: number }>): number | null => {
    let min = Infinity;
    for (const item of items) {
      const c = Number(item.cost);
      if (Number.isFinite(c) && c > 0 && c < min) min = c;
    }
    return Number.isFinite(min) ? min : null;
  };

  const minThemeCost = minCostOf(sortedTopics);
  const minTrendingCost = minCostOf(sortedTopics.filter((t) => t.trending));
  const minGenreCost = minCostOf(lockedTypes);
  const minAnyCost = minCostOf([...sortedTopics, ...lockedTypes]);

  const hasTrendingLocked = minTrendingCost !== null;
  const canAffordTheme = minThemeCost !== null && rp >= minThemeCost;
  const canAffordTrending = minTrendingCost !== null && rp >= minTrendingCost;
  const canAffordGenre = minGenreCost !== null && rp >= minGenreCost;
  const canAffordAny = minAnyCost !== null && rp >= minAnyCost;
  const badgeTone: "great" | "amber" | "" = canAffordAny || input.engineOwned ? "great" : rp > 0 ? "amber" : "";

  let guidanceLine: string;
  if (minAnyCost === null) {
    guidanceLine = "All themes & genres unlocked!";
  } else if (canAffordTrending && minTrendingCost !== null) {
    if (minGenreCost !== null && !canAffordGenre) {
      guidanceLine = `${rp} RP ready — unlock a 🔥 trending theme (${minTrendingCost} RP, +20% this season) or save ${minGenreCost - rp} more RP for a ${minGenreCost} RP genre. Pitching needs no research.`;
    } else if (minGenreCost !== null && canAffordGenre) {
      guidanceLine = `${rp} RP ready — unlock a 🔥 trending theme (${minTrendingCost} RP, +20% this season) or a ${minGenreCost} RP genre. Pitching needs no research.`;
    } else {
      guidanceLine = `${rp} RP ready — unlock a 🔥 trending theme (${minTrendingCost} RP, +20% this season). Pitching needs no research.`;
    }
  } else if (canAffordTheme && minThemeCost !== null) {
    if (minGenreCost !== null && !canAffordGenre) {
      guidanceLine = `${rp} RP ready — unlock a ${minThemeCost} RP theme or save ${minGenreCost - rp} more RP for a ${minGenreCost} RP genre. Pitching needs no research.`;
    } else if (minGenreCost !== null && canAffordGenre) {
      guidanceLine = `${rp} RP ready — unlock a ${minThemeCost} RP theme or a ${minGenreCost} RP genre. Pitching needs no research.`;
    } else {
      guidanceLine = `${rp} RP ready — unlock a ${minThemeCost} RP theme. Pitching needs no research.`;
    }
  } else if (canAffordGenre && minGenreCost !== null) {
    guidanceLine = `${rp} RP ready — unlock a ${minGenreCost} RP genre. Pitching needs no research.`;
  } else {
    const shortBy = Math.max(1, minAnyCost - rp);
    const targetKind =
      minTrendingCost !== null && minTrendingCost === minAnyCost
        ? "a 🔥 trending theme"
        : minThemeCost !== null && minThemeCost === minAnyCost
        ? "a theme"
        : "a genre";
    const engineClause = !input.engineOwned && input.engineCanBuy ? " Kuma2D Engine uses cash below." : "";
    guidanceLine = `${rp} RP on hand — need ${shortBy} more RP from shipping games for ${targetKind} (${minAnyCost} RP).${engineClause} Pitching needs no research.`;
  }

  const benefitLine =
    minAnyCost !== null
      ? "Permanent Pitch unlocks · each researched Theme or Genre adds +6% review fit (+12% paired); Genres also open new build lengths & prices."
      : "All researched Themes & Genres stay permanently in Projects → Pitch (+6% review fit each, +12% paired).";

  const topicButtons: BoardResearchButtonSpec[] = sortedTopics.map((t) => {
    const cost = Math.max(1, Math.floor(Number(t.cost) || 4));
    const affordable = rp >= cost;
    const shortBy = Math.max(0, cost - rp);
    const label = `Theme: ${t.name}${t.trending ? " 🔥" : ""} (${cost} RP)`;
    const title = affordable
      ? `Unlock ${t.name} (${cost} RP) — permanent Pitch theme (+6% review fit${t.trending ? "; 🔥 +20% seasonal sales this season" : ""})`
      : `Need ${shortBy} more RP (${rp}/${cost} RP) to unlock ${t.trending ? "trending " : ""}${t.name}. Earn RP by shipping games.`;
    return {
      kind: "topic",
      id: t.id,
      name: t.name,
      cost,
      trending: Boolean(t.trending),
      affordable,
      shortBy,
      label,
      title,
    };
  });

  const typeButtons: BoardResearchButtonSpec[] = lockedTypes.map((g) => {
    const cost = Math.max(1, Math.floor(Number(g.cost) || 6));
    const affordable = rp >= cost;
    const shortBy = Math.max(0, cost - rp);
    const days = Number(g.devDays ?? 0);
    const priceDollars = Number.isFinite(Number(g.priceCents)) && Number(g.priceCents) > 0
      ? Math.round(Number(g.priceCents) / 100)
      : 0;
    const specParts: string[] = [];
    if (days > 0) specParts.push(`${days}d`);
    if (priceDollars > 0) specParts.push(`$${priceDollars}`);
    const specTag = specParts.join("/");
    const label = `Genre: ${g.name} (${cost} RP${specTag ? ` · ${specTag}` : ""})`;
    const title = affordable
      ? `Unlock ${g.name}${specTag ? ` (${specTag})` : ""} (${cost} RP) — permanent Pitch genre (+6% review fit)`
      : `Need ${shortBy} more RP (${rp}/${cost} RP) to unlock ${g.name}${specTag ? ` (${specTag})` : ""}. Earn RP by shipping games.`;
    return {
      kind: "type",
      id: g.id,
      name: g.name,
      cost,
      trending: false,
      affordable,
      shortBy,
      label,
      title,
    };
  });

  return {
    rp,
    badgeTone,
    hasTrendingLocked,
    canAffordAny,
    canAffordTrending,
    canAffordGenre,
    guidanceLine,
    benefitLine,
    topicButtons,
    typeButtons,
  };
}

/**
 * Gives Days 1–3 (first-game onboarding) breathing room by gently deferring the
 * mid-build Creative Direction Spark into a clickable world + Build Card invitation
 * instead of hijacking Day 2 morning immediately after the Day Ledger closes.
 * Later builds (Game #2+ / Day 4+) still run post-wake Spark automatically.
 */
export function shouldDeferEarlyMidBuildSpark(input: { day: number; shippedCount: number }): boolean {
  return input.shippedCount === 0 && input.day <= 3;
}

export interface PitchTradeoffBriefInput {
  selectedTopicId: string;
  selectedTopicName: string;
  selectedTypeName: string;
  typeWeights: {
    devDays: number;
    priceCents: number;
    design: number;
    tech: number;
    hype: number;
  };
  estDays: number;
  teamDesign: number;
  teamTech: number;
  teamHype: number;
  discoveredFit: string | null;
  priorComboScore?: number | null;
  isRumored: boolean;
  isFavored: boolean;
  isRivalTopic: boolean;
  trendWindow?: SeasonalLaunchWindow["trendWindow"];
  trendSalesDays?: number;
  rivalWindow?: SeasonalLaunchWindow["rivalWindow"];
  seasonName?: string | null;
  selectedSize: string;
  selectedAudience: string;
  selectedPrice: number;
  selectedFocus: string;
  hasPriorOnTopic: boolean;
  lastLaunch?: {
    title: string;
    topicId: string;
    topicName: string;
    score: number;
    fit: string;
    bugs: number;
    wasRivalClash: boolean;
    leadLagging?: { statLabel: string; actual: number; ideal: number } | null;
    spreadBugs?: number;
  } | null;
}

export interface PitchTradeoffBrief {
  genreLeadLabel: string;
  unitPriceDollars: number;
  hasPriorOnTopic: boolean;
  tradeoffLine: string;
  tradeoffTone: "neutral" | "good" | "amber" | "warn";
  lastLaunchLine: string | null;
}

function fitShortLabel(fit: string): string {
  if (fit === "great") return "★ Great";
  if (fit === "good") return "○ Good";
  if (fit === "okay") return "△ Okay";
  if (fit === "bad") return "× Tough";
  return fit;
}

export function buildPitchTradeoffBrief(input: PitchTradeoffBriefInput): PitchTradeoffBrief {
  const { design: wD, tech: wC, hype: wH } = input.typeWeights;
  const maxW = Math.max(wD, wC, wH);
  let genreLeadLabel = "Balanced";
  let genreLeadKey: "design" | "tech" | "hype" | "mixed" = "mixed";
  if (wD === maxW && wD > wC && wD > wH) {
    genreLeadLabel = "Design-led";
    genreLeadKey = "design";
  } else if (wC === maxW && wC > wD && wC > wH) {
    genreLeadLabel = "Code-led";
    genreLeadKey = "tech";
  } else if (wH === maxW && wH > wD && wH > wC) {
    genreLeadLabel = "Hype-led";
    genreLeadKey = "hype";
  } else if (wD === maxW && wH === maxW) {
    genreLeadLabel = "Des+Hype";
    genreLeadKey = "design";
  }

  const pricePct = input.selectedPrice === 80 || input.selectedPrice === 120 ? input.selectedPrice : 100;
  const effPriceCents = Math.round((Math.max(100, Number(input.typeWeights.priceCents || 900)) * pricePct) / 100);
  const unitPriceDollars = Math.max(1, Math.round(effPriceCents / 100));
  const priceTag = `$${unitPriceDollars}`;

  const crewTopKey: "design" | "tech" | "hype" =
    input.teamDesign >= input.teamTech && input.teamDesign >= input.teamHype
      ? "design"
      : input.teamTech >= input.teamDesign && input.teamTech >= input.teamHype
      ? "tech"
      : "hype";
  const crewTopLabel =
    crewTopKey === "design"
      ? `Design ${input.teamDesign}`
      : crewTopKey === "tech"
      ? `Code ${input.teamTech}`
      : `Hype ${input.teamHype}`;

  // 1. Check for active non-default Strategy levers so the player sees exact cause/consequence
  const leverNotes: string[] = [];
  let tradeoffTone: PitchTradeoffBrief["tradeoffTone"] = "neutral";

  if (input.selectedAudience === "regulars") {
    if (input.hasPriorOnTopic) {
      leverNotes.push(`Regulars (+2★ on returning ${input.selectedTopicName})`);
      tradeoffTone = "good";
    } else {
      leverNotes.push(`Regulars needs a past ${input.selectedTopicName} game for +2★ (currently +0★)`);
      tradeoffTone = "warn";
    }
  } else if (input.selectedAudience === "newcomers") {
    leverNotes.push("Newcomers (+2★ fans, −10% copies)");
    tradeoffTone = "amber";
  }

  if (input.selectedSize === "short") {
    leverNotes.push("Short (−1d build, −10% copies)");
    if (tradeoffTone === "neutral") tradeoffTone = "amber";
  } else if (input.selectedSize === "long") {
    leverNotes.push("Long (+1d build, +10% copies)");
    if (tradeoffTone === "neutral") tradeoffTone = "amber";
  }

  if (pricePct === 80) {
    leverNotes.push(`−20% price (${priceTag}, +20% copies)`);
    if (tradeoffTone === "neutral") tradeoffTone = "amber";
  } else if (pricePct === 120) {
    leverNotes.push(`+20% price (${priceTag}, −20% copies)`);
    if (tradeoffTone === "neutral") tradeoffTone = "amber";
  }

  if (input.selectedFocus && input.selectedFocus !== "balanced") {
    const fLbl = input.selectedFocus === "tech" ? "Code" : input.selectedFocus === "design" ? "Design" : "Hype";
    const matchesLead = input.selectedFocus === genreLeadKey;
    leverNotes.push(matchesLead ? `+1 ${fLbl} focus (matches ${input.selectedTypeName})` : `+1 ${fLbl} focus`);
    if (tradeoffTone === "neutral") tradeoffTone = matchesLead ? "good" : "neutral";
  }

  const effTrendWindow: SeasonalLaunchWindow["trendWindow"] =
    input.trendWindow ?? (input.isFavored ? "full" : "none");
  const effRivalWindow: SeasonalLaunchWindow["rivalWindow"] =
    input.rivalWindow ?? (input.isRivalTopic ? "active" : "none");
  const sName = String(input.seasonName || "This season").trim();

  let tradeoffLine: string;
  if (leverNotes.length > 0) {
    tradeoffLine = `${leverNotes.slice(0, 3).join(" · ")}.`;
  } else if (effTrendWindow === "missed") {
    tradeoffLine = `${sName}'s +20% ${input.selectedTopicName} trend ends before this ${input.estDays}d build ships (0/4 sales days) — pick freely for craft/fit, or wait for next season.`;
    tradeoffTone = "amber";
  } else if (effRivalWindow === "clears") {
    tradeoffLine = `${sName}'s ${input.selectedTopicName} rival rotates before this ${input.estDays}d build ships — no ${sName} −10% clash · ${genreLeadLabel} ${priceTag}.`;
    tradeoffTone = "neutral";
  } else if (effRivalWindow === "active") {
    tradeoffLine = `Kitsune Softworks clashes on ${input.selectedTopicName} (−10% copies), though ${genreLeadLabel} ${priceTag} ships in ${input.estDays}d.`;
    tradeoffTone = "warn";
  } else if (input.discoveredFit === "great") {
    const scoreTxt = input.priorComboScore ? ` (★${input.priorComboScore}/10 last)` : "";
    const trendTxt =
      effTrendWindow === "full"
        ? " + 🔥 +20% trend"
        : effTrendWindow === "partial"
        ? ` + 🔥 +20% (${Math.max(1, Number(input.trendSalesDays ?? 1))}/4d)`
        : "";
    tradeoffLine = `Proven ★ Great pair${scoreTxt}${trendTxt} · ${priceTag} ${genreLeadLabel}, ${input.estDays}d build.`;
    tradeoffTone = "good";
  } else if (input.discoveredFit === "okay" || input.discoveredFit === "bad") {
    const scoreTxt = input.priorComboScore ? ` (★${input.priorComboScore}/10)` : "";
    tradeoffLine = `Past pair hit ${fitShortLabel(input.discoveredFit)}${scoreTxt} — familiar turf, while a fresh Genre or Theme could uncover ★ Great.`;
    tradeoffTone = "amber";
  } else if (input.discoveredFit === "good") {
    const scoreTxt = input.priorComboScore ? ` (★${input.priorComboScore}/10)` : "";
    tradeoffLine = `Dependable ○ Good pair${scoreTxt} · ${priceTag} ${genreLeadLabel} (${input.estDays}d), or test an untried Genre to hunt ★ Great.`;
    tradeoffTone = "neutral";
  } else if (effTrendWindow === "partial") {
    const days = Math.max(1, Math.min(3, Number(input.trendSalesDays ?? 1)));
    tradeoffLine = `🔥 +20% demand covers ${days}/4 launch sales days before ${sName} ends · ${priceTag} ${genreLeadLabel} (${input.estDays}d).`;
    tradeoffTone = "amber";
  } else if (effTrendWindow === "full") {
    tradeoffLine =
      input.estDays <= 2
        ? `🔥 +20% season demand & quick ${input.estDays}d turn, trading a smaller ${priceTag} ticket (${genreLeadLabel}).`
        : `🔥 +20% season demand & ${priceTag} ${genreLeadLabel} ticket, trading a longer ${input.estDays}d build.`;
    tradeoffTone = "good";
  } else if (input.isRumored) {
    tradeoffLine = `💡 Field Note rumor hints at strong fit · ${genreLeadLabel} ${priceTag} (${input.estDays}d build).`;
    tradeoffTone = "good";
  } else if (genreLeadKey === crewTopKey) {
    tradeoffLine = `${genreLeadLabel} ${priceTag} fits your crew's top stat (${crewTopLabel}), trading ${input.estDays}d build time on an untried pair.`;
    tradeoffTone = "neutral";
  } else {
    tradeoffLine = `${genreLeadLabel} ${priceTag} (${input.estDays}d) leans away from your ${crewTopLabel} strength — fresh untried bet.`;
    tradeoffTone = "neutral";
  }

  // 2. Concise 1-line bridge from last launch's authoritative post-mortem (only after Game #1)
  let lastLaunchLine: string | null = null;
  if (input.lastLaunch) {
    const { title, score, fit, bugs, wasRivalClash, topicName, leadLagging, spreadBugs = 0 } = input.lastLaunch;
    const shortTitle = title.length > 18 ? `${title.slice(0, 16).trimEnd()}…` : title;
    const fitLbl = fitShortLabel(fit);
    if (bugs > 0 && leadLagging) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${leadLagging.statLabel} lagged (${leadLagging.actual}/${leadLagging.ideal}) & ${bugs} bug${bugs === 1 ? "" : "s"} — align Focus with the genre's lead.`;
    } else if (bugs > 0 && (fit === "okay" || fit === "bad")) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${fitLbl} & ${bugs} bug${bugs === 1 ? "" : "s"} — squash bugs or try a fresh pairing.`;
    } else if (bugs > 0 && spreadBugs > 0) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${bugs} spread bug${bugs === 1 ? "" : "s"} docked polish — keep stats closer or squash bugs.`;
    } else if (bugs > 0) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${bugs} bug${bugs === 1 ? "" : "s"} docked polish — squashing bugs lifts reviews.`;
    } else if (fit === "okay" || fit === "bad") {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${fitLbl} fit — untried Genres or 💡 Field Notes can raise the ceiling.`;
    } else if (leadLagging) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): ${leadLagging.statLabel} lagged (${leadLagging.actual}/${leadLagging.ideal}) — match Focus or crew to the genre's lead.`;
    } else if (wasRivalClash) {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10): hit Kitsune's −10% rival theme — other themes avoid the copy cut.`;
    } else {
      lastLaunchLine = `Last (${shortTitle} · ★${score}/10 · ${fitLbl}): returning to ${topicName} unlocks Regulars (+2★).`;
    }
  }

  return {
    genreLeadLabel,
    unitPriceDollars,
    hasPriorOnTopic: input.hasPriorOnTopic,
    tradeoffLine,
    tradeoffTone,
    lastLaunchLine,
  };
}

export interface ActiveBuildDirectionTag {
  id: string;
  label: string;
  tone: "neutral" | "great" | "amber" | "warn";
}

export interface ActiveBuildDirectionSummary {
  leadStat: "design" | "tech" | "hype" | null;
  leadLabel: string;
  focusHintLabel: string;
  unitPriceDollars: number;
  tags: ActiveBuildDirectionTag[];
}

export function buildActiveBuildDirection(input: {
  dev: any;
  typeWeights?: { design?: number; tech?: number; hype?: number; priceCents?: number } | null;
  favoredTopicIds?: string[] | null;
  rivalTopicId?: string | null;
  shippedHistory?: any[] | null;
  dayOfSeason?: number | null;
  seasonLengthDays?: number;
}): ActiveBuildDirectionSummary {
  const dev = input.dev ?? {};
  const wD = Number(input.typeWeights?.design ?? 2);
  const wC = Number(input.typeWeights?.tech ?? 2);
  const wH = Number(input.typeWeights?.hype ?? 2);
  const maxW = Math.max(wD, wC, wH);

  let leadStat: "design" | "tech" | "hype" | null = null;
  let leadLabel = "Balanced";
  let focusHintLabel = "Balanced Craft";
  if (wD === maxW && wD > wC && wD > wH) {
    leadStat = "design";
    leadLabel = "Design-led";
    focusHintLabel = "Genre favors Design";
  } else if (wC === maxW && wC > wD && wC > wH) {
    leadStat = "tech";
    leadLabel = "Code-led";
    focusHintLabel = "Genre favors Code";
  } else if (wH === maxW && wH > wD && wH > wC) {
    leadStat = "hype";
    leadLabel = "Hype-led";
    focusHintLabel = "Genre favors Hype";
  } else if (wD === maxW && wH === maxW) {
    leadStat = "design";
    leadLabel = "Des+Hype";
    focusHintLabel = "Genre favors Design & Hype";
  }

  const pricePct = Number(dev.pricePercent ?? 100);
  const rawPriceCents = Number(dev.priceCents ?? input.typeWeights?.priceCents ?? 1900);
  const unitPriceDollars = Math.max(1, Math.round(rawPriceCents / 100));
  const priceSuffix = pricePct === 80 ? " (−20%)" : pricePct === 120 ? " (+20%)" : "";

  const tags: ActiveBuildDirectionTag[] = [
    {
      id: "genre-price",
      label: `${leadLabel} · $${unitPriceDollars}${priceSuffix}`,
      tone: "neutral",
    },
  ];

  const topicId = String(dev.topicId ?? "");
  const favored = input.favoredTopicIds ?? [];
  const slipPending = Boolean(typeof dev.slip === "object" && dev.slip ? dev.slip.pending : dev.slip === true);
  const remDevDays = dev.ready
    ? 0
    : Math.max(0, Number(dev.devDaysRequired ?? 0) - Number(dev.devDays ?? 0)) + (slipPending ? 1 : 0);
  const win = evaluateSeasonalLaunchWindow({
    dayOfSeason: input.dayOfSeason,
    estDaysRemaining: remDevDays,
    isFavoredToday: Boolean(topicId && favored.includes(topicId)),
    isRivalToday: Boolean(topicId && input.rivalTopicId && input.rivalTopicId === topicId),
    seasonLengthDays: input.seasonLengthDays,
  });
  if (win.trendWindow === "full") {
    tags.push({ id: "trend", label: "🔥 +20% Trend", tone: "great" });
  } else if (win.trendWindow === "partial") {
    tags.push({ id: "trend", label: `🔥 +20% (${win.trendSalesDays}/4d)`, tone: "amber" });
  } else if (win.trendWindow === "missed") {
    tags.push({ id: "trend", label: "⏳ Trend Ends Pre-Ship", tone: "amber" });
  } else if (win.rivalWindow === "active") {
    tags.push({ id: "rival", label: "⚠ −10% Rival", tone: "warn" });
  }

  const sizeId = typeof dev.size === "string" ? dev.size : String(dev.size?.id ?? "");
  if (sizeId === "short") {
    tags.push({ id: "size", label: "Short (−10% copies)", tone: "amber" });
  } else if (sizeId === "long") {
    tags.push({ id: "size", label: "Long (+10% copies)", tone: "amber" });
  }

  const audId = typeof dev.audience === "string" ? dev.audience : String(dev.audience?.id ?? "");
  if (audId === "regulars") {
    const hasPrior = (input.shippedHistory ?? []).some((p: any) => String(p?.topicId ?? "") === topicId);
    tags.push({
      id: "audience",
      label: hasPrior ? "Regulars (+2★ ✓)" : "Regulars (+0★)",
      tone: hasPrior ? "great" : "warn",
    });
  } else if (audId === "newcomers") {
    tags.push({ id: "audience", label: "Newcomers (+2★, −10%)", tone: "amber" });
  }

  const focusStat = typeof dev.focus === "object" && dev.focus ? String(dev.focus.stat ?? "") : "";
  if (focusStat === "design" || focusStat === "tech" || focusStat === "hype") {
    const fLbl = focusStat === "tech" ? "Code" : focusStat === "design" ? "Design" : "Hype";
    tags.push({ id: "focus", label: `Start +1 ${fLbl}`, tone: "great" });
  }

  const isSequel = Boolean(dev.sequel?.isSequel);
  if (isSequel) {
    const hasCarry = Number(dev.sequel?.scoreBonus ?? 0) > 0;
    tags.push({
      id: "sequel",
      label: hasCarry ? "Sequel (−1d, +1 score)" : "Sequel (−1d, +0 carry)",
      tone: hasCarry ? "great" : "amber",
    });
  }

  const researchBonus = Math.max(0, Math.round(Number(dev.researchBonus ?? 0)));
  if (researchBonus > 0) {
    tags.push({ id: "research", label: `Researched (+${researchBonus}% fit)`, tone: "great" });
  }

  const engId = typeof dev.engine === "object" && dev.engine ? String(dev.engine.id ?? "") : typeof dev.engine === "string" ? dev.engine : "";
  if (engId && engId !== "none") {
    tags.push({ id: "engine", label: "Kuma2D (+1 score)", tone: "great" });
  }

  const crunchState = typeof dev.crunch === "object" && dev.crunch ? String(dev.crunch.state ?? "") : "";
  if (crunchState === "resting") {
    tags.push({ id: "crunch-resting", label: "☕ Resting Today (0 craft)", tone: "amber" });
  } else if (crunchState === "armed") {
    tags.push({ id: "crunch-armed", label: "⚡ Sprint Armed (2× craft, +1 bug)", tone: "amber" });
  }

  const mktId = String(dev.marketing ?? "none");
  if (mktId === "small") {
    tags.push({ id: "marketing", label: "Small ad (+20% copies)", tone: "amber" });
  } else if (mktId === "big") {
    tags.push({ id: "marketing", label: "Big ad (+50% copies)", tone: "amber" });
  }

  return {
    leadStat,
    leadLabel,
    focusHintLabel,
    unitPriceDollars,
    tags,
  };
}

export interface SequelOfferCopy {
  sequelDays: number;
  effectiveScore: number;
  hasScoreCarry: boolean;
  buttonLabel: string;
  title: string;
  toastSuffix: string;
}

/**
 * Formats authoritative Sequel button copy matching harness `tycoon.sequel()`:
 * - −1 build day (min 1d) vs catalog base days
 * - +1 base score carry when original patched score >= 6 (capped at 10)
 * - Starts immediately on original Theme × Genre & crew, skipping Pitch levers & Kuma2D Engine
 */
export function formatSequelOfferCopy(input: {
  baseDevDays: number;
  savedDays?: number;
  reviewScore: number;
  patched?: boolean;
  engineOwned?: boolean;
}): SequelOfferCopy {
  const base = Math.max(1, Math.floor(Number(input.baseDevDays) || 3));
  const saved = Math.max(1, Math.floor(Number(input.savedDays) || 1));
  const sequelDays = Math.max(1, base - saved);
  const effectiveScore = Math.min(10, Math.max(0, Math.floor(Number(input.reviewScore) || 0)) + (input.patched ? 1 : 0));
  const hasScoreCarry = effectiveScore >= 6;
  const buttonLabel = hasScoreCarry
    ? `Sequel (${sequelDays}d · +1 score)`
    : `Sequel (${sequelDays}d · fast)`;
  const carryDesc = hasScoreCarry
    ? `+1 base score from ★${effectiveScore}/10 original`
    : `+0 score carry (original ★${effectiveScore}/10 < 6)`;
  const skipDesc = input.engineOwned ? "skips Pitch levers & Kuma2D" : "skips Pitch levers";
  const title = `Start sequel immediately (${sequelDays}d vs ${base}d fresh · ${carryDesc}; ${skipDesc}).`;
  const toastSuffix = hasScoreCarry ? `(${sequelDays}d · +1 score carry)` : `(${sequelDays}d · fast build)`;
  return { sequelDays, effectiveScore, hasScoreCarry, buttonLabel, title, toastSuffix };
}

export interface BackCatalogCopy {
  checkCents: number;
  checkDollars: number;
  buttonLabel: string;
  title: string;
  listToast: string;
}

/**
 * Formats authoritative Back-Catalog shelf copy matching harness `tycoon.listCatalog()` / `payCatalog()`:
 * - Free ($0), 0 days, 1 slot at a time, reversible anytime via Delist
 * - Pays $2 × stored review score on every later season payday (Day 28) until delisted; listing ON payday waits until next season
 */
export function formatBackCatalogCopy(input: {
  reviewScore: number;
  isListed: boolean;
  slotOccupiedByOther: boolean;
  paydayLabel?: string | null;
  isPaydayToday?: boolean;
  productTitle?: string;
}): BackCatalogCopy {
  const score = Math.max(0, Math.floor(Number(input.reviewScore) || 0));
  const checkCents = score * 200;
  const checkDollars = Math.round(checkCents / 100);
  const payday = String(input.paydayLabel || "season payday").trim();
  const gameName = String(input.productTitle || "this release").trim();

  if (input.isListed) {
    return {
      checkCents,
      checkDollars,
      buttonLabel: `Back-Catalog (+$${checkDollars} · ${payday}) ×`,
      title: `Free to delist anytime — pays +$${checkDollars} every season payday (next: ${payday}) until removed, or delist to swap in another release.`,
      listToast: "",
    };
  }
  if (input.slotOccupiedByOther) {
    return {
      checkCents,
      checkDollars,
      buttonLabel: `Back-Catalog (+$${checkDollars} · 1 slot full)`,
      title: `Only 1 release can be listed in Back-Catalog at a time — click × on the currently listed game to delist and swap freely ($0).`,
      listToast: "",
    };
  }
  const title = input.isPaydayToday
    ? `Free ($0) · 1 slot · listing on payday starts paying +$${checkDollars} on ${payday} & every later season payday until delisted.`
    : `Free ($0) · 1 slot · pays +$${checkDollars} on ${payday} & every later season payday until delisted.`;
  const listToast = `Listed "${gameName}" in Back-Catalog (free · +$${checkDollars} on ${payday} & every season until delisted)!`;
  return {
    checkCents,
    checkDollars,
    buttonLabel: `Back-Catalog (+$${checkDollars}/season)`,
    title,
    listToast,
  };
}

/**
 * Detects an authoritative Back-Catalog payday check from pre- vs post-endDay snapshots.
 * Matches harness `payCatalog()`: pays on Day 28 (day % 28 === 0) strictly when the game was
 * already listed on an earlier day (so `prevCatalog.payday` rolled forward to `nextCatalog.payday`).
 */
export function formatBackCatalogPaydayNotice(input: {
  finishedDay: number;
  prevCatalog?: { productId?: string | null; checkCents?: number; payday?: string | null; name?: string | null } | null;
  nextCatalog?: { productId?: string | null; checkCents?: number; payday?: string | null } | null;
  productTitle?: string | null;
}): string {
  const day = Math.floor(Number(input.finishedDay) || 0);
  if (day <= 0 || day % 28 !== 0) return "";
  const prev = input.prevCatalog;
  const next = input.nextCatalog;
  if (!prev?.productId || !next?.productId || prev.productId !== next.productId) return "";
  if (!prev.payday || !next.payday || prev.payday === next.payday) return "";
  const cents = Math.max(0, Number(prev.checkCents ?? next.checkCents ?? 0));
  if (cents <= 0) return "";
  const dollars = Math.round(cents / 100);
  const title = String(input.productTitle || prev.name || "Back-Catalog").trim();
  return `+$${dollars} ("${title}" · next ${next.payday})`;
}

/**
 * Computes pre-confirmation estimated build days matching harness `start()` (`Short` = -1d, floor 1d; `Long` = +1d).
 */
export function computeEstimatedPitchDays(baseDays: number, sizeId: string): number {
  const safeBase = Math.max(1, Math.floor(Number.isFinite(baseDays) ? baseDays : 3));
  const delta = sizeId === "short" ? -1 : sizeId === "long" ? 1 : 0;
  return Math.max(1, safeBase + delta);
}

/**
 * Formats Launch Promo select option text with both upfront cash cost and authoritative launch copy boost.
 */
export function formatMarketingOptionLabel(opt: {
  id?: string;
  label?: string;
  costCents?: number;
  unitPercent?: number;
}): string {
  const label = String(opt.label || "None");
  const costCents = Math.max(0, Number(opt.costCents ?? 0));
  if (costCents <= 0) return label;
  const costLabel = `$${Math.round(costCents / 100).toLocaleString()}`;
  const boostPct = Math.round(Number(opt.unitPercent ?? 100) - 100);
  return boostPct > 0 ? `${label} (${costLabel} · +${boostPct}% copies)` : `${label} (${costLabel})`;
}

export interface DevCrtTakeaway {
  inModalNote: string;
  closeToast: string;
  emote: "✨" | "♪" | "🐞";
}

/**
 * Formats an honest, authoritative readout for the optional Dev Build CRT preview so CRT mini-game
 * points never masquerade as build-quality praise or hidden stat buffs.
 */
export function buildDevCrtTakeaway(input: {
  reactorName: string;
  title: string;
  crtScore: number;
  playtestBand?: "low" | "mid" | "high" | null;
  bugsCount: number;
  leadStatLabel?: string | null;
  ready: boolean;
  devDays: number;
  devDaysRequired: number;
}): DevCrtTakeaway {
  const bugs = Math.max(0, Math.floor(Number(input.bugsCount) || 0));
  const score = Math.max(0, Math.floor(Number(input.crtScore) || 0));
  const bandLabel =
    input.playtestBand === "high"
      ? "High (8–10)"
      : input.playtestBand === "mid"
      ? "Mid (5–7)"
      : input.playtestBand === "low"
      ? "Low (1–4)"
      : "Early Build";
  const bugChip = bugs > 0 ? `🐞 ${bugs} Bug${bugs === 1 ? "" : "s"}` : "✓ 0 Bugs";
  const statusChip = input.ready
    ? bugs > 0
      ? `Ready · ${bugChip}`
      : "Ready to ship · ✓ 0 Bugs"
    : `${bugChip}${input.leadStatLabel ? ` · Favors ${input.leadStatLabel}` : ""}`;
  const inModalNote = `Optional arcade preview (saves CRT medal only — build stats unchanged) · Build: ${bandLabel} · ${statusChip}`;

  const scorePart = score > 0 ? `🕹 ${score} pts CRT preview (arcade only)` : "🕹 Quick CRT preview (arcade only)";
  const bandSuffix = input.playtestBand ? ` (${bandLabel})` : "";
  const dayProgress = `${Math.max(0, Math.floor(input.devDays))}/${Math.max(1, Math.floor(input.devDaysRequired))}d`;

  if (bugs > 0) {
    return {
      inModalNote,
      closeToast: `${scorePart} — ${input.reactorName}: "${input.title}" has ${bugs} bug${bugs === 1 ? "" : "s"}${bandSuffix}. Swat desk bugs or Squash Bugs in Studio!`,
      emote: "🐞",
    };
  }
  if (input.ready) {
    return {
      inModalNote,
      closeToast: `${scorePart} — ${input.reactorName}: "${input.title}" is clean & ready${bandSuffix} — open Studio to Ship!`,
      emote: input.playtestBand === "high" ? "✨" : "♪",
    };
  }
  if (input.playtestBand === "high") {
    return {
      inModalNote,
      closeToast: `${scorePart} — ${input.reactorName}: "${input.title}" is tracking ${bandLabel} (${dayProgress}) — keep rolling or Work & End Day!`,
      emote: "✨",
    };
  }
  const focusHint = input.leadStatLabel ? ` — try ${input.leadStatLabel} Focus in Studio!` : " — keep building in Studio!";
  return {
    inModalNote,
    closeToast: `${scorePart} — ${input.reactorName}: "${input.title}" is tracking ${bandLabel} (${dayProgress})${focusHint}`,
    emote: "♪",
  };
}

export interface ExpoBoothCopy {
  booked: boolean;
  canBook: boolean;
  costCents: number;
  fans: number;
  when: string;
  headerSubtitle: string;
  bookBtnLabel: string;
  bookBtnTitle: string;
  bookedToast: string;
}

/**
 * Formats authoritative Enoshima Pixel Expo Booth cost, fan reward, fair date, and
 * no-day-spent timing consistently across the Enoshima Pier booth modal, toast, and Board tab.
 */
export function formatExpoBoothCopy(
  expo: { costCents?: number; fans?: number; when?: string; booked?: boolean } | null | undefined,
  cashCents: number,
): ExpoBoothCopy {
  const booked = Boolean(expo?.booked);
  const costCents = Number(expo?.costCents ?? 6000);
  const fans = Math.max(0, Math.floor(Number(expo?.fans ?? 3)));
  const when = String(expo?.when || "Day 14").trim();
  const safeCash = Number.isFinite(cashCents) ? cashCents : 0;
  const canBook = Boolean(expo && !booked && safeCash >= costCents);
  const costLabel = `$${Math.round(costCents / 100).toLocaleString()}`;
  const haveLabel = `$${Math.round(Math.max(0, safeCash) / 100).toLocaleString()}`;

  const headerSubtitle = booked
    ? `Booth booked for ${when} — +${fans}★ Fans arrive at ${when} day-end (no day spent today).`
    : `Reserve an Expo Booth (${costLabel} → +${fans}★ Fans on ${when}, no day spent) or run a free pier CRT demo.`;

  const bookBtnLabel = booked
    ? `✓ Booth Booked (${when} · +${fans}★)`
    : canBook
    ? `Book Expo Booth (${costLabel} → +${fans}★ on ${when})`
    : `Book Expo Booth (Need ${costLabel} · +${fans}★)`;

  const bookBtnTitle = booked
    ? `Reserved for ${when}; +${fans}★ Fans arrive at ${when} day-end.`
    : canBook
    ? `Pay ${costLabel} now to earn +${fans}★ Fans at ${when} day-end (does not end today).`
    : `Need ${costLabel} cash (you have ${haveLabel}) to reserve a booth for ${when} (+${fans}★ Fans).`;

  const bookedToast = `Booked Enoshima Pixel Expo booth for ${when}! (−${costLabel}; +${fans}★ Fans arrive at ${when} day-end)`;

  return {
    booked,
    canBook,
    costCents,
    fans,
    when,
    headerSubtitle,
    bookBtnLabel,
    bookBtnTitle,
    bookedToast,
  };
}

/**
 * Returns the authoritative owned studio office tier from worker tycoon state (1 or 2),
 * never promoting a cosmetic Loft preview into earned progression, milestones, or backups.
 */
export function resolveAuthoritativeOfficeLevel(tycoon: any): 1 | 2 {
  return Number(tycoon?.office?.level ?? 1) >= 2 ? 2 : 1;
}

export interface OfficeExpansionCopy {
  effectLine: string;
  reqLine: string;
}

/**
 * Summarizes the authoritative Tier 2 Ocean Loft craft bonus (+1 Design & +1 Tech/day),
 * room/affordance additions, and hire/cash eligibility before and after expansion.
 */
export function formatOfficeExpansionCopy(input: {
  office: {
    level?: number;
    next?: { costCents?: number; requiredHires?: number; enabled?: boolean; reason?: string } | null;
  } | null | undefined;
  hiredCount: number;
  cashCents: number;
}): OfficeExpansionCopy {
  const level = Number(input.office?.level ?? 1);
  const next = input.office?.next ?? null;
  if (level >= 2 || !next) {
    return {
      effectLine: "Active: +1 Design & +1 Tech/day team craft · CRT Playtest Nook & pier unlocked",
      reqLine: "",
    };
  }
  const costCents = Math.max(0, Number(next.costCents ?? 60000));
  const reqHires = Math.max(1, Number(next.requiredHires ?? 2));
  const hires = Math.max(0, Math.floor(Number(input.hiredCount ?? 0)));
  const cash = Number.isFinite(input.cashCents) ? input.cashCents : 0;
  const costStr = `$${Math.round(costCents / 100).toLocaleString()}`;
  const cashStr = `$${Math.round(Math.max(0, cash) / 100).toLocaleString()}`;
  const effectLine = "Bonus: +1 Design & +1 Tech/day team craft · 4-desk bay, CRT Playtest Nook & pier";
  let reqLine = "";
  if (next.enabled) {
    reqLine = `Ready: ${reqHires} hires ✓ · ${costStr} cash ✓`;
  } else if (hires < reqHires) {
    reqLine = `Requires: ${reqHires} hires (${hires}/${reqHires} hired) & ${costStr}`;
  } else {
    reqLine = `Requires: ${reqHires} hires ✓ · ${costStr} (${cashStr} on hand)`;
  }
  return { effectLine, reqLine };
}
