/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SceneId } from "../engine/types";
import { displayProductName } from "./japaneseTheme";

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

export interface PierJamModifier {
  id: string;
  icon: string;
  label: string;
  title: string;
  topicId: string;
  typeId: string;
  shellId: string;
  stickerId: string;
  pitch: string;
}

export const PIER_JAM_MODIFIERS: PierJamModifier[] = [
  {
    id: "surf_cat",
    icon: "🏄",
    label: "One-Button Surfing Cat",
    title: "Mikan Wave Dash DX",
    topicId: "fitness",
    typeId: "software",
    shellId: "enoden",
    stickerId: "fps60",
    pitch: "Mikan carves glowing Enoshima barrels on a cedar surfboard in one snappy button!",
  },
  {
    id: "zero_g_ramen",
    icon: "🍜",
    label: "Zero-Gravity Ramen Express",
    title: "Enoden Noodle Orbit",
    topicId: "cooking",
    typeId: "template_pack",
    shellId: "sunset",
    stickerId: "cozy",
    pitch: "Slide steaming Kamakura ramen bowls down a floating train car before the next station bell!",
  },
  {
    id: "shrine_rhythm",
    icon: "🏮",
    label: "Midnight Shrine Rhythm Boss",
    title: "Torii Beat 48",
    topicId: "dating",
    typeId: "course",
    shellId: "sakura",
    stickerId: "ost",
    pitch: "Parry glowing lantern beats beneath Bamboo Hill Shrine to Ren's 16-bit FM bassline!",
  },
];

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

export interface RegionalGiftDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  lovedBy: string[];
  lovedQuotes: Record<string, string>;
  likedQuote: string;
}

export const REGIONAL_GIFTS: RegionalGiftDef[] = [
  {
    id: "uji_matcha",
    icon: "🍵",
    name: "First-Flush Uji Matcha",
    desc: "Ceremonial spring tea leaves whisked to a velvet coastal crema.",
    lovedBy: ["haru", "mira"],
    lovedQuotes: {
      haru: "First-flush Uji?! Oh, listen to that aroma—let me warm the bamboo whisk right now! Best gift in Kamakura!",
      mira: "You remembered my favorite ceremonial Uji matcha! One cup of this and I can sketch three new dungeons before lunch!",
    },
    likedQuote: "Ooh, fresh Kamakura Uji matcha! Nothing beats a warm cup by the ocean breeze—thank you!",
  },
  {
    id: "famicom_cart",
    icon: "🕹",
    name: "Vintage Famicom Cartridge",
    desc: "Mint-label 1988 seaside adventure cart with crisp illustrated manual.",
    lovedBy: ["theo", "aoi", "mei"],
    lovedQuotes: {
      theo: "No way—a mint 1988 Famicom cart with the original map insert?! I'm dumping the sprite palette to study tonight!",
      aoi: "Whoa!! I've been hunting this exact Enoshima cart for two years! You're an absolute legend—this goes straight in my personal case!",
      mei: "Heh… okay, you actually have incredible retro taste! Let's race to see who beats the secret harbor boss first!",
    },
    likedQuote: "A classic retro Famicom cartridge! That cover art is pure 16-bit nostalgia—thanks so much!",
  },
  {
    id: "seaglass_swatch",
    icon: "🎨",
    name: "Kamakura Sea-Glass Swatch",
    desc: "Frosted jade, coral, and cobalt beach glass arranged in a cedar tray.",
    lovedBy: ["creative"],
    lovedQuotes: {
      creative: "Oh my goodness—look how the afternoon sunlight catches that frosted sea-glass jade! Our next game's palette is already glowing in my head!",
    },
    likedQuote: "These frosted Kamakura sea-glass colors are gorgeous—like holding a little piece of the bay!",
  },
  {
    id: "blank_tape",
    icon: "📼",
    name: "Retro 16-Bit Blank Tape",
    desc: "High-bias chrome cassette made for late-night FM synth demos.",
    lovedBy: ["ren", "kenji"],
    lovedQuotes: {
      ren: "High-bias chrome tape!! Wait till you hear how warm my Kamakura chiptune bassline saturates on this—I'm composing a bonus track for you!",
      kenji: "A genuine chrome demo cassette… reminds me of the golden days reviewing bedroom indies in Akihabara. Truly thoughtful—thank you.",
    },
    likedQuote: "Classic blank cassette tape! Makes me want to record the sound of the Kamakura surf—thank you!",
  },
  {
    id: "enoshima_taiyaki",
    icon: "🍡",
    name: "Warm Enoshima Taiyaki",
    desc: "Crispy golden sea-bream pastry stuffed with sweet red bean paste.",
    lovedBy: ["kaito", "mei", "haru"],
    lovedQuotes: {
      kaito: "Still piping hot from the Enoshima pier griddle?! Fuel for ten more coastal bike runs—you're the best, Captain!",
      mei: "Fresh red-bean taiyaki?! Alright, friendly rivalry officially paused for five minutes while I devour this!",
      haru: "Crisp golden taiyaki to pair with roasted hojicha—you always know how to make the veranda feel like home!",
    },
    likedQuote: "Mmm, warm crispy taiyaki straight from the pier! Sweet red bean hits the spot—thank you!",
  },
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
  customCartridgeUnlocked: boolean;
  jamCartridges: JamCartridgeRecord[];
  unlockedDecor: StudioDecorId[];
  disabledDecor: StudioDecorId[];
}

export type StudioDecorId =
  | "wall_posters"
  | "lantern_garland"
  | "desk_bonsai"
  | "enoden_tram"
  | "kitsune_pennant"
  | "mikan_lantern";

export interface StudioDecorDef {
  id: StudioDecorId;
  icon: string;
  name: string;
  unlockHint: string;
  desc: string;
}

export const STUDIO_DECOR_CATALOG: StudioDecorDef[] = [
  {
    id: "wall_posters",
    icon: "🖼",
    name: "Wall of Fame Mini Posters",
    unlockHint: "Ship Game #1",
    desc: "Mounts up to 3 framed pixel posters of your actual shipped games on the cedar studio wall!",
  },
  {
    id: "lantern_garland",
    icon: "🏮",
    name: "Indoor Paper Lantern Garland",
    unlockHint: "Complete Ch. 2 or earn 2+ Heart Keepsakes",
    desc: "Warm swaying festival paper lanterns draped along your studio's cedar timber beam.",
  },
  {
    id: "desk_bonsai",
    icon: "🌸",
    name: "Sakura & Sea-Glass Desk Bonsai",
    unlockHint: "Discover 3+ Kamakura Field Notes",
    desc: "Delicate blossom bonsai potted in Kamakura sea-glass ceramic perched on your counter.",
  },
  {
    id: "enoden_tram",
    icon: "🚃",
    name: "Enoden Tram & Mini Trophy",
    unlockHint: "Complete Ch. 6 or win 1+ Golden Cartridge Award",
    desc: "Iconic green-and-cream Enoden coastal tram model beside a gleaming mini golden trophy.",
  },
  {
    id: "kitsune_pennant",
    icon: "🦊",
    name: "Kitsune Friendly Rival Pennant",
    unlockHint: "Complete Ch. 2 / Ch. 7 or finish 1+ Pier Game Jam",
    desc: "Stitched crimson-and-gold Kitsune Softworks pennant pinned proudly on the studio plaster wall.",
  },
  {
    id: "mikan_lantern",
    icon: "🐈",
    name: "Hearth Tea Lantern for Mikan",
    unlockHint: "Pick up Mikan's Niboshi Treats or install Cat Cushion",
    desc: "Warm cedar-and-washi floor lantern glowing softly beside Mikan's sunny zabuton cushion.",
  },
];

const STORY_STORAGE_KEY = "sv_kamakura_story_v1";

/** Crisp 16-bit crimson wax-seal crest SVG for Director Takeda's Kurogane Corp letters (100% offline). */
export const TAKEDA_CREST_PORTRAIT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 16 16" shape-rendering="crispEdges">` +
      `<rect width="16" height="16" fill="#241b24"/>` +
      `<rect x="1" y="1" width="14" height="14" fill="#352530"/>` +
      `<rect x="2" y="2" width="12" height="12" fill="#f3e6cf"/>` +
      `<rect x="3" y="3" width="10" height="10" fill="#e6d3b3"/>` +
      `<rect x="5" y="5" width="6" height="6" fill="#9c2626"/>` +
      `<rect x="6" y="4" width="4" height="8" fill="#b83030"/>` +
      `<rect x="4" y="6" width="8" height="4" fill="#b83030"/>` +
      `<rect x="6" y="6" width="4" height="4" fill="#d94a38"/>` +
      `<rect x="7" y="6" width="2" height="4" fill="#f7d07a"/>` +
      `<rect x="6" y="7" width="4" height="2" fill="#f7d07a"/>` +
      `<rect x="7" y="7" width="2" height="2" fill="#9c2626"/>` +
    `</svg>`,
  );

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
    customCartridgeUnlocked: false,
    jamCartridges: [],
    unlockedDecor: [],
    disabledDecor: [],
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
      customCartridgeUnlocked: Boolean(parsed.customCartridgeUnlocked),
      jamCartridges: Array.isArray(parsed.jamCartridges) ? parsed.jamCartridges : [],
      unlockedDecor: Array.isArray(parsed.unlockedDecor) ? (parsed.unlockedDecor as StudioDecorId[]) : [],
      disabledDecor: Array.isArray(parsed.disabledDecor) ? (parsed.disabledDecor as StudioDecorId[]) : [],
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

export function recordFieldNoteDiscovery(noteId: string, comboKey?: string | null): { state: StoryState; isNew: boolean } {
  const st = loadStoryState();
  const isNew = !st.discoveredFieldNotes.includes(noteId);
  if (isNew) st.discoveredFieldNotes.push(noteId);
  if (comboKey && !st.rumoredCombos.includes(comboKey)) {
    st.rumoredCombos.push(comboKey);
  }
  saveStoryState(st);
  return { state: st, isNew };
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
  saveStoryState(st);
  return { ok: true, gift, tokensLeft: st.giftTokensRemaining, pouch: st.giftPouch };
}

export function giveRegionalGift(
  giftId: string,
  charId: string,
): { ok: boolean; gift?: RegionalGiftDef; loved: boolean; reactionText: string; heartDelta: number } {
  const st = loadStoryState();
  const gift = REGIONAL_GIFTS.find((g) => g.id === giftId);
  const qty = Number(st.giftPouch[giftId] ?? 0);
  if (!gift || qty <= 0) {
    return { ok: false, loved: false, reactionText: "", heartDelta: 0 };
  }
  st.giftPouch[giftId] = qty - 1;
  if (st.giftPouch[giftId] <= 0) delete st.giftPouch[giftId];
  saveStoryState(st);

  const loved = gift.lovedBy.includes(charId);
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

export interface ChapterMeta {
  chapter: ChapterNum;
  title: string;
  subtitle: string;
  milestoneHint: string;
}

export const CHAPTER_CATALOG: ChapterMeta[] = [
  {
    chapter: 1,
    title: "Opening the Shoji",
    subtitle: "Save the seaside cedar workshop before the council pier auction.",
    milestoneHint: "Recruit Mina & ship Game #1 to win Haru & Aoi's blessing.",
  },
  {
    chapter: 2,
    title: "The Coastal Rivalry",
    subtitle: "Mei (Kitsune Softworks) & Kenji visit after your debut cartridge.",
    milestoneHint: "Ship Game #1 to trigger Mei's Kamakura Indie Challenge.",
  },
  {
    chapter: 3,
    title: "The Rainy-Day Breakthrough",
    subtitle: "Veranda lanterns, warm hojicha, and the dream of the Ocean Loft.",
    milestoneHint: "Ship 2 games (or weather a rainy evening with 2+ teammates).",
  },
  {
    chapter: 4,
    title: "The Kurogane Buyout Offer",
    subtitle: "Director Takeda sends a sealed offer from your old Tokyo publisher.",
    milestoneHint: "Expand to the Two-Tier Ocean Loft or ship 3+ games.",
  },
  {
    chapter: 5,
    title: "The Enoshima Lantern Expo Finale",
    subtitle: "All 10 characters gather beneath swaying lanterns on Enoshima Pier.",
    milestoneHint: "Ship an 8+ Hit (after Ch. 4) or reach the Year-End Festival.",
  },
  {
    chapter: 6,
    title: "The Enoden Coastal Crossover",
    subtitle: "Ren, Sora & Aoi pitch a commemorative Enoden train cartridge edition.",
    milestoneHint: "Year 2: After Ch. 5, ship 4+ games or win a Golden Cartridge Award.",
  },
  {
    chapter: 7,
    title: "The Shonan All-Night Indie Game Jam",
    subtitle: "Mei co-hosts a 48-Hour Lantern Pier Game Jam with the whole coastal crew!",
    milestoneHint: "Year 2: Complete Ch. 6 (or unlock 6+ Career Milestones).",
  },
];

export interface StoryRuntimeContext {
  studioName: string;
  day: number;
  hiredIds: string[];
  history: any[];
  officeLevel: 1 | 2;
  weather: "sunny" | "breeze" | "rain";
  mood: string;
  season: string;
}

function getBestGame(history: any[]): { title: string; score: number } {
  if (!history || history.length === 0) {
    return { title: "Kamakura Lantern Quest", score: 8 };
  }
  let best = history[0];
  for (const p of history) {
    if (Number(p?.review?.score ?? 0) > Number(best?.review?.score ?? 0)) best = p;
  }
  return {
    title: displayProductName(best),
    score: Number(best?.review?.score ?? 8),
  };
}

/**
 * Evaluates which next unseen Chapter (1..5) is ready to trigger automatically
 * at natural gameplay milestones without ever blocking sandbox play.
 */
export function evaluatePendingChapter(ctx: StoryRuntimeContext, state: StoryState): ChapterNum | null {
  const seen = new Set(state.seenChapters);
  const shipped = ctx.history.length;
  const bestScore = ctx.history.reduce((m, p) => Math.max(m, Number(p?.review?.score ?? 0)), 0);

  if (!seen.has(1)) {
    return 1;
  }
  if (!seen.has(2) && shipped >= 1) {
    return 2;
  }
  if (!seen.has(3) && seen.has(2) && (shipped >= 2 || (ctx.day >= 6 && ctx.hiredIds.length >= 2 && (ctx.weather === "rain" || ctx.mood === "dusk")))) {
    return 3;
  }
  if (!seen.has(4) && seen.has(3) && (ctx.officeLevel >= 2 || shipped >= 3)) {
    return 4;
  }
  if (!seen.has(5) && seen.has(4) && (bestScore >= 8 || ctx.day >= 20 || shipped >= 4)) {
    return 5;
  }
  if (!seen.has(6) && seen.has(5) && (shipped >= 4 || state.awardTrophies.length >= 1)) {
    return 6;
  }
  if (!seen.has(7) && seen.has(6) && (state.unlockedMilestones.length >= 6 || shipped >= 5 || ctx.day >= 24)) {
    return 7;
  }
  return null;
}

/**
 * Returns the active Chapter metadata + concise narrative beat for the top-left goal bar.
 */
export function getActiveChapterProgress(ctx: StoryRuntimeContext, state: StoryState): {
  chapter: ChapterNum;
  title: string;
  shortGoal: string;
} {
  const seen = new Set(state.seenChapters);
  const shipped = ctx.history.length;
  if (seen.has(7)) {
    return {
      chapter: 7,
      title: "Ch. 7 · Year 2 Shonan Legend",
      shortGoal: state.jamCartridges.length > 0 ? "Endless Year 2 · Host Pier Jams & Chase 12/12 Milestones!" : "Launch the 48-Hour Pier Game Jam on Enoshima Pier!",
    };
  }
  if (seen.has(6)) {
    return {
      chapter: 6,
      title: "Ch. 6 · Enoden Crossover",
      shortGoal: "Unlock 6 Milestones or ship Game #5 for the Pier Game Jam!",
    };
  }
  if (seen.has(5) || state.scrapbookUnlocked) {
    return {
      chapter: 5,
      title: "Ch. 5 · Kamakura Legend",
      shortGoal: "Year 2 Awaits · Win an Award or ship 4 games for Ch. 6!",
    };
  }
  if (seen.has(4)) {
    return {
      chapter: 4,
      title: "Ch. 4 · Kurogane Offer",
      shortGoal: "Ship an 8+ Hit for the Enoshima Lantern Finale",
    };
  }
  if (seen.has(3)) {
    return {
      chapter: 3,
      title: "Ch. 3 · Rainy Breakthrough",
      shortGoal: ctx.officeLevel < 2 && shipped < 3 ? "Expand to Ocean Loft or ship Game #3" : "Open the sealed Tokyo letter",
    };
  }
  if (seen.has(2)) {
    return {
      chapter: 2,
      title: "Ch. 2 · Coastal Rivalry",
      shortGoal: shipped < 2 ? "Grow your catalog & ship Game #2" : "Gather on the veranda",
    };
  }
  return {
    chapter: 1,
    title: "Ch. 1 · Opening the Shoji",
    shortGoal: ctx.hiredIds.length === 0 ? "Recruit Mina to revive the cedar workshop" : shipped === 0 ? "Ship Game #1 to save the pier lot" : "Meet Mei on the veranda",
  };
}

/**
 * Builds the full multi-speaker Chapter Cutscene (usable both on milestone trigger AND replay!).
 */
export function buildChapterScene(chapter: ChapterNum, ctx: StoryRuntimeContext, flags: Record<string, string>): ChapterScene {
  const studio = ctx.studioName || "Kamakura Lantern Works";
  const best = getBestGame(ctx.history);

  if (chapter === 1) {
    return {
      chapter: 1,
      title: "Chapter 1 · Opening the Shoji",
      subtitle: "A fresh start far from Tokyo's crunch towers",
      milestoneHint: "Recruit Mina & ship your first cartridge to save the pier workshop.",
      beats: [
        {
          speakerId: "haru",
          emote: "✨",
          cameraFocus: "haru",
          text: `Welcome home to the cedar pier, Captain. When you walked away from Kurogane Corp's midnight crunch towers in Tokyo, I dusted off Grandfather's old boathouse right away.`,
        },
        {
          speakerId: "founder",
          emote: "…",
          cameraFocus: "founder",
          text: `No endless corporate checklists. No soulless sequels. Just salt air, warm hinoki timber, and handmade pixel games built at our own honest pace.`,
        },
        {
          speakerId: "aoi",
          emote: "!",
          text: `Just one little catch—the Kamakura Preservation Council is reviewing vacant pier leases this season! If ${studio} recruits a teammate and ships its debut cartridge, I'll vouch for your shelf space myself!`,
        },
        {
          speakerId: "haru",
          emote: "♥",
          cameraFocus: "haru",
          text: `I already heard Mina—a brilliant designer with a shoebox full of RPG maps—is waiting down the lane. Recruit her in Team, pitch Game #1, and let's prove this seaside studio belongs to Kamakura!`,
        },
      ],
    };
  }

  if (chapter === 2) {
    return {
      chapter: 2,
      title: "Chapter 2 · The Coastal Rivalry",
      subtitle: "Kitsune Softworks & Famitsu Indie arrive on the boardwalk",
      milestoneHint: "Choose how your studio responds to Mei's coastal indie challenge.",
      beats: [
        {
          speakerId: "aoi",
          emote: "♥",
          text: `You did it! The council signed off on your cedar pier lease the moment "${best.title}" hit my front window—tourists are already pressing noses against the glass!`,
        },
        {
          speakerId: "mei",
          emote: "!",
          text: `Well, well—so ${studio} really did ship a playable gem! I'm Mei from Kitsune Softworks down Kamakura Lane. We've held the Shonan indie crown for three years straight.`,
        },
        {
          speakerId: "kenji",
          emote: "…",
          text: `Kenji, Famitsu Indie. Rumor reached Tokyo that a real coastal indie wave is sparking out here. Whether you two spark a rivalry or unite the bay… my readers are watching closely.`,
        },
        {
          speakerId: "mira",
          emote: "✨",
          cameraFocus: "mira",
          text: `Look at those eyes—Mei's dying to see what we build next! Captain, how should ${studio} answer Kitsune Softworks?`,
        },
      ],
      choices: [
        {
          id: "friendly_challenge",
          label: "Accept Friendly Challenge 🔥",
          flagKey: "rivalryPact",
          flagValue: "friendly_challenge",
          variant: "amber",
          toast: "🔥 Accepted Mei's Kamakura Indie Challenge! Story decision saved.",
          journalSummary: "Accepted Mei's Friendly Indie Challenge — pushing both coastal studios to chase 9+/10 hits.",
          followUpBeats: [
            {
              speakerId: "founder",
              emote: "!",
              text: `Game on, Mei! Let's trade release windows and see whose handmade pixel world wins the bay—loser buys taiyaki at Enoshima Pier!`,
            },
            {
              speakerId: "mei",
              emote: "♪",
              text: `Ha! Now THAT'S the spark I came down the boardwalk for! Keep your devkits sharp, ${studio}—Kitsune Softworks won't hold back!`,
            },
            {
              speakerId: "kenji",
              emote: "✨",
              text: `A friendly seaside rivalry between two passionate indie teams… oh, this is going to be the feature article of the year.`,
            },
          ],
        },
        {
          id: "coop_showcase",
          label: "Propose Co-Op Indie Showcase 🤝",
          flagKey: "rivalryPact",
          flagValue: "coop_showcase",
          variant: "primary",
          toast: "🤝 Proposed the Kamakura Co-Op Indie Showcase! Story decision saved.",
          journalSummary: "Proposed a Co-Op Kamakura Indie Showcase — uniting coastal developers beside Enoshima Pier.",
          followUpBeats: [
            {
              speakerId: "founder",
              emote: "♥",
              text: `Why fight over one tiny shelf when we can put the entire Kamakura coast on the map together? Let's co-host a seaside showcase and lift every indie dev in town!`,
            },
            {
              speakerId: "mei",
              emote: "…",
              text: `…Whoa. Nobody from Tokyo ever offered to share a spotlight before. Deal—we'll still try to out-score you on Famitsu, though!`,
            },
            {
              speakerId: "kenji",
              emote: "♥",
              text: `A cooperative coastal indie movement built on craftsmanship instead of crunch? Readers are going to adore this story.`,
            },
          ],
        },
      ],
    };
  }

  if (chapter === 3) {
    const rivalEcho =
      flags.rivalryPact === "coop_showcase"
        ? "With the whole Kamakura showcase counting on us, I don't want to let anyone down."
        : "With Mei watching our every build, I keep wondering if we're pushing our tiny studio too thin.";
    return {
      chapter: 3,
      title: "Chapter 3 · The Rainy-Day Breakthrough",
      subtitle: "Lanterns, warm hojicha, and a bigger coastal dream",
      milestoneHint: "Renovate the Two-Tier Ocean Loft or ship your 3rd cartridge.",
      beats: [
        {
          speakerId: "theo",
          emote: "…",
          cameraFocus: "theo",
          text: `Rain's drumming hard on the cedar eaves tonight… I've been chasing a subtle tile-scroll stutter for three hours and my shoulders feel like stone. ${rivalEcho}`,
        },
        {
          speakerId: "mira",
          emote: "…",
          cameraFocus: "mira",
          text: `My notebook's overflowing too. Every time we grow, our ideas outgrow these two cramped desks—we're tripping over sprite sheets just to pass the kettle!`,
        },
        {
          speakerId: "haru",
          emote: "♥",
          cameraFocus: "haru",
          text: `Step outside under the veranda lanterns, you three. Fresh roasted hojicha—and look up at the rafters above the shoji. Grandfather framed this boathouse strong enough for a second-tier ocean loft.`,
        },
        {
          speakerId: "founder",
          emote: "✨",
          cameraFocus: "founder",
          text: `A Two-Tier Ocean Loft—four sunlit workstations, an espresso counter, a cozy CRT playtest lounge, and a wooden pier straight onto the bay. No crunch, just room to breathe and create!`,
        },
        {
          speakerId: "mira",
          emote: "♥",
          cameraFocus: "mira",
          text: `Look at Theo smiling already! Let's pace ourselves, save up for that Ocean Loft expansion, and build our best work yet—together.`,
        },
      ],
    };
  }

  if (chapter === 4) {
    return {
      chapter: 4,
      title: "Chapter 4 · The Kurogane Buyout Offer",
      subtitle: "A wax-sealed letter from your former Tokyo boss",
      milestoneHint: "Decide your studio's future at the Veranda Council.",
      beats: [
        {
          speakerId: "kaito",
          emote: "!",
          text: `Express courier drop from Tokyo! Heavy ivory parchment, crimson wax seal… it's addressed straight to the founder of ${studio}.`,
        },
        {
          speakerId: "takeda",
          speakerName: "Director Takeda",
          speakerRole: "Kurogane Corp · Sealed Letter",
          emote: "!",
          text: `“Impressive little seaside experiment. Your cartridge "${best.title}" outperformed two of our flagship divisions. Sign the enclosed buyout, relocate to our Shibuya tower, and Kurogane will fund your next five franchises.”`,
        },
        {
          speakerId: "mira",
          emote: "…",
          cameraFocus: "mira",
          text: `Wait—go back to Kurogane's fluorescent crunch floors? After everything we built beside this ocean? Captain… we're all sitting on the veranda waiting to hear what you think.`,
        },
        {
          speakerId: "theo",
          emote: "…",
          cameraFocus: "theo",
          text: `On paper their distribution network is huge. On the other hand, the moment they own our studio, they'll dictate our deadlines and cut the soul out of our games.`,
        },
        {
          speakerId: "haru",
          emote: "♥",
          cameraFocus: "haru",
          text: `The sea breeze doesn't rush the tide, Captain. Whatever choice you seal tonight, this veranda has your back.`,
        },
      ],
      choices: [
        {
          id: "stay_independent",
          label: "Stay Proudly Independent in Kamakura 🌊",
          flagKey: "kuroganeDecision",
          flagValue: "stay_independent",
          variant: "primary",
          toast: "🌊 Turned down Kurogane Corp! Kamakura stays proudly independent.",
          journalSummary: "Rejected Director Takeda's Tokyo buyout — keeping the studio 100% independent by Kamakura Bay.",
          followUpBeats: [
            {
              speakerId: "founder",
              emote: "!",
              text: `Tell Director Takeda thanks, but no thanks. We left Tokyo so players could feel human hands in every pixel—and ${studio} isn't for sale at any price!`,
            },
            {
              speakerId: "mira",
              emote: "♥",
              cameraFocus: "mira",
              text: `YES!! Hear that, Mikan?! We're staying right here by the surf! Let's make our next cartridge an 8+ masterpiece that echoes all the way to Tokyo!`,
            },
            {
              speakerId: "haru",
              emote: "♪",
              text: `Matcha and taiyaki for the whole crew tonight! Proud of every single one of you.`,
            },
          ],
        },
        {
          id: "indie_distribution",
          label: "Sign Strict Indie-First Distribution Pact 📜",
          flagKey: "kuroganeDecision",
          flagValue: "indie_distribution",
          variant: "amber",
          toast: "📜 Signed an Indie-First Distribution Pact with zero creative control ceded!",
          journalSummary: "Refused the buyout but negotiated a strict Indie-First Distribution Pact — 100% creative independence in Kamakura.",
          followUpBeats: [
            {
              speakerId: "founder",
              emote: "✨",
              text: `No buyout—we stay 100% independent in Kamakura, keep every IP, and set our own cozy schedule. If Kurogane wants to distribute boxed cartridges abroad on OUR terms, they can sign our indie rider.`,
            },
            {
              speakerId: "theo",
              emote: "!",
              cameraFocus: "theo",
              text: `Whoa—flipping the contract right back on Director Takeda while keeping full creative ownership?! That's legendary captain energy!`,
            },
            {
              speakerId: "aoi",
              emote: "♥",
              text: `As long as Enoshima Game Shop still gets first-edition boxes signed by the team, I'll cheer for players worldwide discovering Kamakura!`,
            },
          ],
        },
      ],
    };
  }

  if (chapter === 6) {
    return {
      chapter: 6,
      title: "Chapter 6 · The Enoden Coastal Crossover",
      subtitle: "Year 2 · Enoden train posters, pocket chiptunes & Custom Cartridge Shells",
      milestoneHint: "Unlocks the Custom Cartridge Designer in Projects!",
      stageScene: "town",
      beats: [
        {
          speakerId: "aoi",
          emote: "!",
          cameraFocus: "aoi",
          text: `Captain!! The Enoden Coastal Railway tourism office just called my shop! They rode past your Lantern Expo booth and want ${studio} to headline Kamakura's Year 2 Heritage Cartridge Collection!`,
        },
        {
          speakerId: "creative",
          emote: "✨",
          cameraFocus: "creative",
          text: `Wait—custom molded Enoden Tram Green and Sakurairo Pink cartridge shells?! I already sketched collector's foil stickers for the corner of every box!`,
        },
        {
          speakerId: "ren",
          emote: "♪",
          cameraFocus: "ren",
          text: `And if we slip a tiny chiptune sound-test menu onto every cart, commuters riding between Kamakura and Enoshima can jam on their pocket handhelds!`,
        },
        {
          speakerId: "founder",
          emote: "♥",
          text: `What a dream Year 2 milestone! Which limited-edition Enoden signature should ${studio} champion first?`,
        },
      ],
      choices: [
        {
          id: "poster_edition",
          label: "Hand-Painted Retro Poster Edition 🎨",
          flagKey: "enodenCrossover",
          flagValue: "poster_edition",
          variant: "amber",
          toast: "🎨 Chose the Hand-Painted Retro Poster Edition! Custom Cartridge Designer unlocked!",
          journalSummary: "Partnered with the Enoden Railway on a Hand-Painted Retro Poster & Custom Shell Cartridge line.",
          followUpBeats: [
            {
              speakerId: "creative",
              emote: "♥",
              text: `Every Kamakura train platform is going to glow with warm 16-bit coastal pixel art! I just loaded all 5 custom shell dyes and collector stickers into your Projects pitch bench!`,
            },
            {
              speakerId: "aoi",
              emote: "✨",
              text: `Collectors are already lining up down Coastal Lane—try customizing your next cartridge shell and sticker before you start development!`,
            },
          ],
        },
        {
          id: "ost_edition",
          label: "Pocket Chiptune Soundtrack Edition ♪",
          flagKey: "enodenCrossover",
          flagValue: "ost_edition",
          variant: "primary",
          toast: "♪ Chose the Pocket Chiptune Soundtrack Edition! Custom Cartridge Designer unlocked!",
          journalSummary: "Partnered with the Enoden Railway on a Pocket Chiptune OST & Custom Shell Cartridge line.",
          followUpBeats: [
            {
              speakerId: "ren",
              emote: "♪",
              text: `YES!! Wait till commuters hear the Enoden crossing bell sampled into a crispy 16-bit arpeggio! Plus Sora loaded all 5 custom shell dyes and collector stickers into your pitch bench!`,
            },
            {
              speakerId: "aoi",
              emote: "✨",
              text: `I'll reserve the neon front window for every custom-shelled cartridge ${studio} presses in Year 2!`,
            },
          ],
        },
      ],
    };
  }

  if (chapter === 7) {
    const enodenEcho =
      flags.enodenCrossover === "ost_edition"
        ? "Everyone on the Enoden train is humming Ren's pocket soundtrack tonight!"
        : "Sora's Enoden station posters brought indie devs from all across Kanagawa!";
    return {
      chapter: 7,
      title: "Chapter 7 · The Shonan All-Night Indie Game Jam",
      subtitle: "Year 2 · Co-hosting a 48-Hour Lantern Pier Game Jam with Mei & the coastal crew",
      milestoneHint: "Unlocks the replayable 48-Hour Pier Game Jam!",
      stageScene: "expo",
      beats: [
        {
          speakerId: "mei",
          emote: "!",
          cameraFocus: "mei",
          text: `Alright, ${studio}! ${enodenEcho} Kitsune Softworks wired up twelve glowing CRTs along Enoshima Pier—ready to co-host the first Shonan 48-Hour Indie Game Jam?!`,
        },
        {
          speakerId: "mira",
          emote: "✨",
          text: `Forty-eight hours of wild prompts, hot pier taiyaki, zero corporate spreadsheets, and pure handmade pixel joy!`,
        },
        {
          speakerId: "theo",
          emote: "♪",
          text: `My 60fps shader notebook is open and Haru's thermos is bottomless. Whatever crazy jam modifier we draw, we're shipping a playable Jam Edition cartridge before sunrise!`,
        },
        {
          speakerId: "founder",
          emote: "♥",
          text: `Light the pier lanterns and start the 48-hour clock! Let's show Shonan what fearless indie craft feels like!`,
        },
      ],
    };
  }

  // Chapter 5 — The Enoshima Lantern Expo Finale!
  const rivalryCallback =
    flags.rivalryPact === "coop_showcase"
      ? `Remember when you proposed our Co-Op Showcase instead of a turf war? Look around this pier—five coastal indie booths lit up side by side because of you!`
      : `Remember our Kamakura Indie Challenge? Seeing "${best.title}" hit ${best.score}/10 made Kitsune Softworks level up our whole studio—first round of hot taiyaki is on me!`;

  const buyoutCallback =
    flags.kuroganeDecision === "indie_distribution"
      ? `Even after turning Kurogane's buyout upside-down into an Indie-First Pact, you never compromised a single frame of cozy soul. That's headline history.`
      : `Turning down Kurogane Corp's Tokyo buyout to stay right here beside the cedar pier? Every young developer in Japan is quoting ${studio} tonight.`;

  return {
    chapter: 5,
    title: "Chapter 5 · The Enoshima Lantern Expo Finale",
    subtitle: "Swaying festival lanterns & all 10 Kamakura friends on the pier",
    milestoneHint: "Unlocked the Kamakura Year 1 Scrapbook Keepsake!",
    stageScene: "expo",
    unlocksKeepsake: "Kamakura Year 1 Scrapbook Keepsake",
    beats: [
      {
        speakerId: "ren",
        emote: "♪",
        text: `Testing, one-two! Enoshima Lantern Expo is officially LIVE! Look at those glowing paper lanterns swaying over the bay—and the line at ${studio}'s CRT booth stretches down the pier!`,
      },
      {
        speakerId: "aoi",
        emote: "♥",
        text: `Every single collector's box of "${best.title}" (${best.score}/10) sold out before dusk! Kids and travelers from across Japan are trading pixel art sketches right on the boardwalk!`,
      },
      {
        speakerId: "mei",
        emote: "✨",
        cameraFocus: "mei",
        text: rivalryCallback,
      },
      {
        speakerId: "kenji",
        emote: "♥",
        cameraFocus: "kenji",
        text: buyoutCallback,
      },
      {
        speakerId: "mira",
        emote: "♥",
        text: `Theo, Sora, Kaito, Haru—everyone signed the back of this hand-bound Kamakura Year 1 Scrapbook for you, Captain. From a quiet cedar boathouse to a legend by the sea!`,
      },
      {
        speakerId: "haru",
        emote: "✨",
        text: `Raise your cups of matcha under the lanterns! Here's to ${studio}—and to every cozy pixel world you'll keep dreaming up in endless Kamakura seasons ahead!`,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Bespoke 3-4 Beat Multi-Speaker Heart Cutscenes (replaces boilerplate!)
// ---------------------------------------------------------------------------
export interface HeartCutsceneDef {
  charId: string;
  level: 2 | 4;
  title: string;
  giftToast: string;
  beats: CutsceneBeat[];
}

export const BESPOKE_HEART_SCENES: Record<string, Record<2 | 4, HeartCutsceneDef>> = {
  mira: {
    2: {
      charId: "mira",
      level: 2,
      title: "Mina's Shoebox of Maps",
      giftToast: "♥ Mina 2-Heart Story! Pinned her lucky pixel-sketch charm to the studio corkboard.",
      beats: [
        { speakerId: "mira", emote: "…", cameraFocus: "mira", text: "Psst, Captain—while the kettle boils, can I show you something ridiculous I kept under my bed for six years?" },
        { speakerId: "founder", emote: "!", text: "Whoa—are those graph-paper dungeon maps drawn with colored pencils and sea-shell margin doodles?!" },
        { speakerId: "mira", emote: "♥", cameraFocus: "mira", text: "Every tiny town I dreamed up on crowded trains. Seeing them come alive beside the real Kamakura tide with you feels like waking up inside a favorite RPG." },
        { speakerId: "mira", emote: "✨", text: "Here—take my lucky pixel-sketch charm for the corkboard. Let's keep drawing worlds worth getting lost in!" },
      ],
    },
    4: {
      charId: "mira",
      level: 4,
      title: "The Hand-Bound Design Bible",
      giftToast: "♥ Mina 4-Heart Milestone! Mina gifted a hand-bound Design Bible to the studio.",
      beats: [
        { speakerId: "mira", emote: "♥", cameraFocus: "mira", text: "You never once rushed a design review or cut the heart out of a character just to hit a deadline." },
        { speakerId: "founder", emote: "♥", text: "Because players feel every ounce of care you pour into these scripts, Mina." },
        { speakerId: "mira", emote: "✨", cameraFocus: "mira", text: "I bound all our favorite combo notes and character sketches into one linen Design Bible. Whatever we build next—tiny or epic—I want to ship it beside this sea with you." },
      ],
    },
  },
  theo: {
    2: {
      charId: "theo",
      level: 2,
      title: "Trading the Commuter Train for 60fps",
      giftToast: "♥ Theo 2-Heart Story! Theo tuned the studio's build scripts for extra coziness.",
      beats: [
        { speakerId: "theo", emote: "…", cameraFocus: "theo", text: "Funny realization today—my old commute on the Yamanote Line took 90 minutes each way just to debug enterprise tax forms." },
        { speakerId: "founder", emote: "♪", text: "And now your commute is seagulls, pine breeze, and shaving milliseconds off pixel tile engines." },
        { speakerId: "theo", emote: "✨", cameraFocus: "theo", text: "Exactly! I rewrote our build script so every clean compile plays a tiny celebratory chime. Best career pivot of my life." },
      ],
    },
    4: {
      charId: "theo",
      level: 4,
      title: "The Zero-Bug Frame",
      giftToast: "♥ Theo 4-Heart Milestone! Theo framed our very first zero-bug build log.",
      beats: [
        { speakerId: "theo", emote: "!", cameraFocus: "theo", text: "Remember our first midnight release when the bug counter finally hit zero? I secretly printed the build log on heavy cedar paper." },
        { speakerId: "founder", emote: "♥", text: "You framed a terminal log?! Okay, that officially belongs on the Studio Hall of Fame wall." },
        { speakerId: "theo", emote: "♥", cameraFocus: "theo", text: "When players say our games feel buttery smooth, it's because you gave me room to care about every frame. Proud to ship beside you, Captain." },
      ],
    },
  },
  creative: {
    2: {
      charId: "creative",
      level: 2,
      title: "Saltwater Swatch Book",
      giftToast: "♥ Sora 2-Heart Story! Sora left a handmade Kamakura color swatch card on your desk.",
      beats: [
        { speakerId: "creative", emote: "✨", cameraFocus: "creative", text: "Come look at the bay right at 4 PM! Every day I paint the exact turquoise and sunset amber into this tiny pocket swatch book." },
        { speakerId: "founder", emote: "!", text: "Wait—THAT'S why even our dungeon tiles feel warm and alive!" },
        { speakerId: "creative", emote: "♥", cameraFocus: "creative", text: "Hehe, secret's out—there's Kamakura sea salt in every palette ramp! I painted a fresh swatch card right for your desk." },
      ],
    },
    4: {
      charId: "creative",
      level: 4,
      title: "Sand Sketches on the Beach",
      giftToast: "♥ Sora 4-Heart Milestone! Sora painted a mini studio crest above the doorway.",
      beats: [
        { speakerId: "creative", emote: "♥", cameraFocus: "creative", text: "I walked past the tide line this morning and saw two neighborhood kids drawing our pixel hero in the wet sand with driftwood!" },
        { speakerId: "founder", emote: "✨", text: "Our sprites made it from a 36×48 grid straight onto Kamakura Beach!" },
        { speakerId: "creative", emote: "♥", cameraFocus: "creative", text: "I painted a tiny cedar studio crest above our shoji lintel so we never forget that feeling. Thank you for bringing me here." },
      ],
    },
  },
  haru: {
    2: {
      charId: "haru",
      level: 2,
      title: "Grandfather's Cedar Planks",
      giftToast: "♥ Haru 2-Heart Story! Haru reserved his freshest Uji matcha tin for your team.",
      beats: [
        { speakerId: "haru", emote: "…", cameraFocus: "haru", text: "Feel the grain on this veranda railing? My grandfather planed every cedar plank by hand fifty years ago for local fishermen." },
        { speakerId: "founder", emote: "♥", text: "We'll take care of every board, Haru. This deck already feels like home." },
        { speakerId: "haru", emote: "✨", cameraFocus: "haru", text: "Hearing keyboard clicks and laughter out here keeps the old timber warm. I'm setting aside my first-flush Uji matcha tin exclusively for your crew." },
      ],
    },
    4: {
      charId: "haru",
      level: 4,
      title: "Kamakura Pixel Blend",
      giftToast: "♥ Haru 4-Heart Milestone! Haru named his house roast 'Kamakura Pixel Blend'.",
      beats: [
        { speakerId: "haru", emote: "♪", cameraFocus: "haru", text: "Half my afternoon coffee line asked where the 'seaside pixel game studio' is! Your fans are the friendliest regulars on the coast." },
        { speakerId: "founder", emote: "!", text: "Wait—is that a brand-new chalkboard menu item on your stall?!" },
        { speakerId: "haru", emote: "♥", cameraFocus: "haru", text: "‘Kamakura Pixel Blend’—bright citrus top notes and a cozy caramel finish, just like your games. First cup is always on the house." },
      ],
    },
  },
  ren: {
    2: {
      charId: "ren",
      level: 2,
      title: "Four-Channel Surf Tracker",
      giftToast: "♥ Ren 2-Heart Story! Ren slipped a custom 16-bit cassette demo onto the tea table.",
      beats: [
        { speakerId: "ren", emote: "♪", cameraFocus: "ren", text: "Listen close—hear how the waves hit the pier pilings at 108 BPM? I synced my pocket 4-channel tracker straight to Kamakura Bay!" },
        { speakerId: "founder", emote: "!", text: "That melody is ridiculously catchy—did you just compose a boss theme on the boardwalk?" },
        { speakerId: "ren", emote: "✨", cameraFocus: "ren", text: "Six of 'em! Watching your studio lanterns glow at dusk gave me melodies for weeks. Take this custom cassette demo for the team." },
      ],
    },
    4: {
      charId: "ren",
      level: 4,
      title: "Enoshima Station Acoustic Encore",
      giftToast: "♥ Ren 4-Heart Milestone! Ren mastered a golden launch fanfare for the studio.",
      beats: [
        { speakerId: "ren", emote: "♥", cameraFocus: "ren", text: "You won't believe what happened by Enoshima Station—a traveler with an acoustic guitar was playing our title screen theme at sunset!" },
        { speakerId: "founder", emote: "♥", text: "Your music gave our pixel worlds a heartbeat, Ren!" },
        { speakerId: "ren", emote: "♪", cameraFocus: "ren", text: "I mastered a sparkling golden launch fanfare for every cartridge you ship from here on out. Pixels and melodies belong by the sea!" },
      ],
    },
  },
  kaito: {
    2: {
      charId: "kaito",
      level: 2,
      title: "The Heaviest Postcard Bag",
      giftToast: "♥ Kaito 2-Heart Story! Kaito promised express coastal delivery for your next launch.",
      beats: [
        { speakerId: "kaito", emote: "!", cameraFocus: "kaito", text: "Phew! Pedaling up the coastal hill nearly bent my spokes today—your studio gets the thickest bundle of hand-drawn fan postcards in Kamakura!" },
        { speakerId: "founder", emote: "♥", text: "Grab a cold barley tea, Kaito! We couldn't reach half the coast without you." },
        { speakerId: "kaito", emote: "✨", cameraFocus: "kaito", text: "Makes every hill worth it! Here's my Express Coastal Stamp—your next launch boxes ride first class in my basket." },
      ],
    },
    4: {
      charId: "kaito",
      level: 4,
      title: "The Vintage Launch Bell",
      giftToast: "♥ Kaito 4-Heart Milestone! Kaito gifted a vintage brass postman's bell for launch days.",
      beats: [
        { speakerId: "kaito", emote: "✨", cameraFocus: "kaito", text: "Every café from Kamakura Station to Enoshima Pier has one of your boxed cartridges propped by the register now." },
        { speakerId: "founder", emote: "♥", text: "We really put this little cove on the map together, didn't we?" },
        { speakerId: "kaito", emote: "♪", cameraFocus: "kaito", text: "Take my grandfather's vintage brass postman's bell—ring it right beside the shoji doors every time a new game goes gold!" },
      ],
    },
  },
  aoi: {
    2: {
      charId: "aoi",
      level: 2,
      title: "Fresh Cartridges Behind the Noren",
      giftToast: "♥ Aoi 2-Heart Story! Aoi gifted a vintage Famicom display stand for your studio.",
      beats: [
        { speakerId: "aoi", emote: "♥", cameraFocus: "aoi", text: "Before you opened your workshop, my shop mostly moved dusty old clearance carts. Now after-school kids Duck straight under my noren curtain asking for YOUR new releases!" },
        { speakerId: "founder", emote: "✨", text: "Seeing our pixel box art glowing next to your vintage CRT makes every dev day magical, Aoi." },
        { speakerId: "aoi", emote: "♥", cameraFocus: "aoi", text: "I saved a genuine wooden display stand from my back room for your studio shelf—keep the handmade boxes coming!" },
      ],
    },
    4: {
      charId: "aoi",
      level: 4,
      title: "The Enoshima Shop Collector's Key",
      giftToast: "♥ Aoi 4-Heart Milestone! Aoi gave you the Enoshima Shop Collector's Key.",
      beats: [
        { speakerId: "aoi", emote: "!", cameraFocus: "aoi", text: "Travelers stepped off the Enoden train this morning holding a magazine clipping—asking specifically for 'Kamakura's seaside pixel studio'!" },
        { speakerId: "founder", emote: "♥", text: "We owe half our hometown spirit to your shop window, Aoi." },
        { speakerId: "aoi", emote: "✨", cameraFocus: "aoi", text: "Take this little brass Collector's Key—our front spotlight window is permanently reserved for every dream your studio ships." },
      ],
    },
  },
  kenji: {
    2: {
      charId: "kenji",
      level: 2,
      title: "Why I Fell in Love With Games",
      giftToast: "♥ Kenji 2-Heart Story! Kenji left a signed Press Pass Lanyard on your corkboard.",
      beats: [
        { speakerId: "kenji", emote: "…", cameraFocus: "kenji", text: "Confession from a tired critic: I play thirty bloated corporate sequels a season, and most vanish from memory by Monday." },
        { speakerId: "founder", emote: "…", text: "Is that why you keep sneaking down to Bamboo Hill Shrine with your notebook?" },
        { speakerId: "kenji", emote: "♥", cameraFocus: "kenji", text: "Walking past your cedar veranda reminded me why I became a games journalist in the first place. Keep this signed Press Pass on your board—you earned it." },
      ],
    },
    4: {
      charId: "kenji",
      level: 4,
      title: "The Famitsu Indie Gold Pen",
      giftToast: "♥ Kenji 4-Heart Milestone! Kenji gifted his lucky Famitsu Indie Gold Pen.",
      beats: [
        { speakerId: "kenji", emote: "✨", cameraFocus: "kenji", text: "Off the record? Your tiny seaside studio is the single finest story in Japanese indie games this year." },
        { speakerId: "founder", emote: "♥", text: "Your honest critiques pushed us to polish every bug and combo, Kenji." },
        { speakerId: "kenji", emote: "♥", cameraFocus: "kenji", text: "I only ever hand this Gold Pen to studios whose craft changes the room. Trust your taste—players feel every pixel." },
      ],
    },
  },
  mei: {
    2: {
      charId: "mei",
      level: 2,
      title: "2 AM Rival Playtest Confession",
      giftToast: "♥ Mei 2-Heart Story! Mei slapped a holographic Kitsune Pixel Sticker onto your devkit.",
      beats: [
        { speakerId: "mei", emote: "!", cameraFocus: "mei", text: "Okay, five-minute ceasefire! Kitsune Softworks stayed up till 2 AM dissecting your last game's pacing—and accidentally had a blast." },
        { speakerId: "founder", emote: "♪", text: "Ha! Admitting our game feel is good—careful, Mei, your rival street cred is showing!" },
        { speakerId: "mei", emote: "♥", cameraFocus: "mei", text: "Don't let it go to your head! Slapping a holographic Kitsune sticker on your devkit so you remember who's chasing your next high score!" },
      ],
    },
    4: {
      charId: "mei",
      level: 4,
      title: "Rivals on the Calendar, Neighbors by the Bay",
      giftToast: "♥ Mei 4-Heart Milestone! Mei gifted the Kamakura Friendly Rival Banner.",
      beats: [
        { speakerId: "mei", emote: "♥", cameraFocus: "mei", text: "Honestly? Before you opened those shoji doors, shipping games out here felt a little lonely. Having a studio this fearless down the lane makes every launch electric." },
        { speakerId: "founder", emote: "♥", text: "Next autumn, let's co-host an all-night Kamakura game jam right on Enoshima Pier." },
        { speakerId: "mei", emote: "✨", cameraFocus: "mei", text: "Count Kitsune Softworks in! Hang this Friendly Rival Banner proudly—Kamakura belongs to indie games now." },
      ],
    },
  },
};

// ---------------------------------------------------------------------------
// 12 Discoverable Kamakura Inspiration Field Notes (Across All 5 Dioramas!)
// ---------------------------------------------------------------------------
export interface FieldNoteSpec {
  id: string;
  dioramaId: string;
  x: number;
  y: number;
  title: string;
  caption: string;
}

export const KAMAKURA_FIELD_NOTES: FieldNoteSpec[] = [
  // Tier 1 Seaside Studio (2)
  {
    id: "fn_studio_boat",
    dioramaId: "tier1-seaside-studio",
    x: 278,
    y: 44,
    title: "Tide-Rocked Rowboat",
    caption: "Watching the moored wooden rowboat rock gently against Kamakura's turquoise surf.",
  },
  {
    id: "fn_studio_bonsai",
    dioramaId: "tier1-seaside-studio",
    x: 598,
    y: 162,
    title: "Veranda Pine Bonsai",
    caption: "Studying the twisted coastal pine bonsai catching warm sea breeze beside the corkboard.",
  },
  // Tier 2 Studio Loft (2)
  {
    id: "fn_loft_pier",
    dioramaId: "tier2-studio-loft",
    x: 126,
    y: 92,
    title: "Cedar Pier Ripples",
    caption: "Listening to turquoise ripples echoing beneath the weathered cedar pier of the Ocean Loft.",
  },
  {
    id: "fn_loft_maple",
    dioramaId: "tier2-studio-loft",
    x: 426,
    y: 256,
    title: "Golden Autumn Maple",
    caption: "Catching amber maple leaves drifting past the open shoji doors into the sketchbooks.",
  },
  // Kamakura Coastal Lane (3)
  {
    id: "fn_town_noren",
    dioramaId: "kamakura-town",
    x: 324,
    y: 112,
    title: "Aoi's Swaying Noren",
    caption: "Browsing vintage pixel cartridge sleeves beneath Aoi's swaying crimson-and-teal noren curtain.",
  },
  {
    id: "fn_town_coffee",
    dioramaId: "kamakura-town",
    x: 176,
    y: 148,
    title: "Haru's Roast Steam",
    caption: "Catching the cozy aroma of Kamakura dark roast rising under the striped coffee awning.",
  },
  {
    id: "fn_town_pier",
    dioramaId: "kamakura-town",
    x: 186,
    y: 266,
    title: "Harbor Gulls on the Pier",
    caption: "Sketching coastal gulls wheeling past the weathered wooden pier pilings at low tide.",
  },
  // Bamboo Hill Shrine (3)
  {
    id: "fn_shrine_torii",
    dioramaId: "kamakura-shrine",
    x: 226,
    y: 126,
    title: "Golden-Hour Torii",
    caption: "Sketching the vermilion torii framing Kamakura Bay in warm afternoon sun.",
  },
  {
    id: "fn_shrine_koi",
    dioramaId: "kamakura-shrine",
    x: 438,
    y: 248,
    title: "Bridge Over Calico Koi",
    caption: "Spotting bright calico koi weaving gracefully beneath the arched cedar bridge.",
  },
  {
    id: "fn_shrine_bamboo",
    dioramaId: "kamakura-shrine",
    x: 472,
    y: 48,
    title: "Whispering Bamboo Grove",
    caption: "Listening to sea gusts swaying the high Bamboo Hill culms in steady 3/4 rhythm.",
  },
  // Enoshima Expo Pier (2)
  {
    id: "fn_expo_banner",
    dioramaId: "enoshima-expo",
    x: 358,
    y: 136,
    title: "Expo Nobori Banner",
    caption: "Sketching the fluttering teal festival banner beside the glowing Enoshima CRT booths.",
  },
  {
    id: "fn_expo_stage",
    dioramaId: "enoshima-expo",
    x: 318,
    y: 236,
    title: "Harbor Chiptune Riff",
    caption: "Catching Ren's sunset 16-bit synth hook echoing across the lantern-lit pier.",
  },
];

// ---------------------------------------------------------------------------
// Ambient 2-Beat Character-to-Character World Banter Exchanges
// ---------------------------------------------------------------------------
export interface WorldBanterPair {
  scene: SceneId;
  speakerA: string;
  speakerB: string;
  lineA: string;
  lineB: string;
}

export const WORLD_BANTER_EXCHANGES: WorldBanterPair[] = [
  // Studio (Work & Lunch)
  {
    scene: "studio",
    speakerA: "mira",
    speakerB: "theo",
    lineA: "Mina: Did that boss jump feel snappier?",
    lineB: "Theo: Cut 3ms off the input loop—silky!",
  },
  {
    scene: "studio",
    speakerA: "mira",
    speakerB: "creative",
    lineA: "Mina: Sora, that sunset palette glows!",
    lineB: "Sora: Sampled straight from Kamakura Bay!",
  },
  {
    scene: "studio",
    speakerA: "theo",
    speakerB: "creative",
    lineA: "Theo: Zero sprite tearing at 60fps!",
    lineB: "Sora: Pixel-perfect nearest neighbor!",
  },
  {
    scene: "studio",
    speakerA: "haru",
    speakerB: "ren",
    lineA: "Haru: Fresh Uji matcha, Ren?",
    lineB: "Ren: Right after I nail this bassline!",
  },
  {
    scene: "studio",
    speakerA: "haru",
    speakerB: "kaito",
    lineA: "Haru: Heavy fan mail bag today, Kaito?",
    lineB: "Kaito: Packed with Kamakura postcards!",
  },
  // Kamakura Coastal Lane
  {
    scene: "town",
    speakerA: "aoi",
    speakerB: "mei",
    lineA: "Aoi: Kitsune's new box art looks crisp!",
    lineB: "Mei: Wait till you see our next boss!",
  },
  {
    scene: "town",
    speakerA: "haru",
    speakerB: "aoi",
    lineA: "Haru: Iced hojicha for the counter, Aoi!",
    lineB: "Aoi: Lifesaver—afternoon rush is wild!",
  },
  // Bamboo Hill Shrine
  {
    scene: "shrine",
    speakerA: "kenji",
    speakerB: "ren",
    lineA: "Kenji: Quietest spot in Kamakura...",
    lineB: "Ren: Best place to hear bamboo wind!",
  },
  {
    scene: "shrine",
    speakerA: "ren",
    speakerB: "kenji",
    lineA: "Ren: Even the koi swim in 3/4 time!",
    lineB: "Kenji: Ha—don't forget to make a wish.",
  },
  // Enoshima Expo Pier
  {
    scene: "expo",
    speakerA: "mei",
    speakerB: "kenji",
    lineA: "Mei: Tried the pier CRT demos yet?",
    lineB: "Kenji: Every booth's bringing pure craft!",
  },
  {
    scene: "expo",
    speakerA: "kaito",
    speakerB: "mei",
    lineA: "Kaito: Hot taiyaki before the demo?",
    lineB: "Mei: Two red-bean—fuel for playtesting!",
  },
];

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
