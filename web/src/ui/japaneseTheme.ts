/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Presentation-layer Japanese indie game studio theme & flavor mapping.
 * Keeps every authoritative harness/SQLite protocol ID intact while ensuring
 * 100% cohesive Kamakura coastal game-studio copy across the entire web UI.
 */

import {
  BESPOKE_HEART_SCENES,
  clearStoryState,
  getFounderOutfit,
  getStoryFlags,
  loadStoryState,
  type CutsceneBeat,
} from "./storyEngine";
import { getCachedFounderPortraitUrl } from "./studioCrest";

/** Crisp 16-bit crimson wax-seal crest SVG for Director Takeda's Kurogane Corp letters (defined locally to avoid circular-import init order). */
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

export interface LabelSpec {
  name: string;
  blurb?: string;
}

export const TOPIC_THEME: Record<string, LabelSpec> = {
  gaming:         { name: "Pixel Dungeon",   blurb: "Classic top-down adventure & boss fights" },
  cooking:        { name: "Ramen & Café",    blurb: "Steaming bowls, cozy regulars & recipes" },
  study_notes:    { name: "Kamakura School", blurb: "After-school coastal clubs & mysteries" },
  fitness:        { name: "Coastal Surfing", blurb: "Sunlit waves, boards & beach festivals" },
  trading:        { name: "Shinkansen Rail", blurb: "Scenic timetables, stations & bento routes" },
  crypto:         { name: "Cyber Tokyo",     blurb: "Neon alleyways, synths & mecha hackers" },
  reselling:      { name: "Flea Market",     blurb: "Shrine-side curio shop & bargaining" },
  sneakers:       { name: "Street Skate",    blurb: "Kickflips, Shibuya plazas & arcade combos" },
  dating:         { name: "Shrine Romance",  blurb: "Heartfelt coastal seasons & festival nights" },
  sports_betting: { name: "Sumo & Tactics",  blurb: "Tournament brackets & dojo strategy" },
};

export const TYPE_THEME: Record<string, LabelSpec> = {
  course:        { name: "Cozy RPG",      blurb: "Story-driven pixel adventure" },
  community:     { name: "Life Sim",      blurb: "Daily routines, townsfolk & crafting" },
  template_pack: { name: "Pixel Puzzle",  blurb: "Snappy handcrafted stages" },
  coaching:      { name: "Tactics RPG",   blurb: "Grid-based squad battles" },
  software:      { name: "Metroidvania",  blurb: "Interconnected world & tight platforming" },
  newsletter:    { name: "Visual Novel",  blurb: "Expressive portraits & branching story" },
};

export const UPGRADE_THEME: Record<string, { name: string; blurb: string; effect: string }> = {
  standing_desk: {
    name: "Cedar Standing Desk & Studio Cat",
    blurb: "Warm hinoki wood plus Mikan the ginger cat napping by the shoji screen.",
    effect: "+1 Design per teammate each dev day",
  },
  second_monitor: {
    name: "Dual Devkit Monitors",
    blurb: "Sprite sheet on the left, live frame debugger on the right.",
    effect: "+1 Code per teammate each dev day",
  },
  ring_light: {
    name: "CRT Playtest Arcade Cabinet",
    blurb: "Scanlines and Sanwa sticks for playtesting feel and trailer clips.",
    effect: "+1 Hype per teammate each dev day",
  },
  checkout_page: {
    name: "Collector's Box Print",
    blurb: "Foil-stamped manual and mini soundtrack disc for devoted fans.",
    effect: "+10% launch unit price on future games",
  },
};

export const OFFICE_THEME: Record<number, { name: string; blurb: string }> = {
  1: {
    name: "Kamakura Seaside Studio",
    blurb: "A sunlit timber cottage with shoji doors opening straight onto the ocean veranda.",
  },
  2: {
    name: "Two-Tier Ocean Loft",
    blurb: "Four-desk dev bay, espresso bar, CRT playtest lounge, and a wooden pier to the bay.",
  },
};

export const STAFF_THEME: Record<string, { name: string; role: string; portrait: string; pitch: number }> = {
  founder:  { name: "Founder", role: "Studio Director & Designer", portrait: "./sprites/portraits/founder.png", pitch: 330 },
  mira:     { name: "Mina",    role: "Lead Game Designer",         portrait: "./sprites/portraits/mina.png",    pitch: 440 },
  theo:     { name: "Theo",    role: "Systems Programmer",         portrait: "./sprites/portraits/theo.png",    pitch: 280 },
  creative: { name: "Sora",    role: "Pixel Artist & Animator",    portrait: "./sprites/portraits/sora.png",    pitch: 510 },
  haru:     { name: "Haru",    role: "Veranda Coffee Roaster",     portrait: "./sprites/portraits/haru.png",    pitch: 245 },
  ren:      { name: "Ren",     role: "Chiptune Composer",          portrait: "./sprites/portraits/ren.png",     pitch: 390 },
  kaito:    { name: "Kaito",   role: "Coastal Courier",            portrait: "./sprites/portraits/kaito.png",   pitch: 310 },
  aoi:      { name: "Aoi",     role: "Enoshima Game Shopkeeper",   portrait: "./sprites/portraits/aoi.png",     pitch: 465 },
  kenji:    { name: "Kenji",   role: "Famitsu Indie Critic",       portrait: "./sprites/portraits/kenji.png",   pitch: 265 },
  mei:      { name: "Mei",     role: "Kitsune Softworks Lead",     portrait: "./sprites/portraits/mei.png",     pitch: 495 },
  takeda:   { name: "Director Takeda", role: "Kurogane Corp · Sealed Letter", portrait: TAKEDA_CREST_PORTRAIT, pitch: 195 },
};

export const RIVAL_THEME: Record<string, string> = {
  "Pip's Pop-up": "Kitsune Softworks",
  "Harbor Goods": "Enoshima Works",
  "Lumen Kiosk":  "Neon Tanuki Studio",
  "Sable Shelf":  "Kyoto Byte Guild",
};

export const CONTRACT_CLIENT_THEME: Record<string, string> = {
  "Nova on TownSquare":    "Shibuya Arcade Co.",
  "Remy on TownSquare":    "Enoshima Surf Club",
  "Juniper on TownSquare": "Kamakura Ramen Guild",
  "Pax on TownSquare":     "Famitsu Indie Desk",
  "Kit on TownSquare":     "Hakone Train Museum",
  "Lane on TownSquare":    "Kanto Rail Hobbyists",
};

export const EVENT_THEME: Record<string, { name: string; blurb: string }> = {
  spring_showcase: { name: "Sakura Indie Showcase", blurb: "Spring blossoms bring extra fans to coastal releases." },
  summer_jam:      { name: "Enoshima Beach Game Jam", blurb: "Seaside crowd buzz lifts every launch day." },
  fall_fest:       { name: "Kamakura Maple Festival", blurb: "Lantern night market draws cozy game fans." },
  winter_sale:     { name: "New Year Pixel Market", blurb: "Warm kotatsu gaming season sparks fan word-of-mouth." },
};

export const TOPIC_ICON: Record<string, string> = {
  gaming: "⚔",
  cooking: "🍜",
  study_notes: "🏫",
  fitness: "🏄",
  trading: "🚅",
  crypto: "🤖",
  reselling: "🏺",
  sneakers: "🛹",
  dating: "🌸",
  sports_betting: "🥋",
};

export const TYPE_ICON: Record<string, string> = {
  course: "🗡",
  community: "🏡",
  template_pack: "🧩",
  coaching: "♟",
  software: "🗺",
  newsletter: "💌",
};

export function topicIcon(id: string): string {
  return TOPIC_ICON[id] ?? "🎮";
}

export function typeIcon(id: string): string {
  return TYPE_ICON[id] ?? "📦";
}

/** Tailored 1-line Kamakura Fan Posts for the Live Launch Ticker & Released Games Shelf. */
export function buildKamakuraFanPosts(product: any): string[] {
  const title = displayProductName(product);
  const score = Number(product?.review?.score ?? 7);
  const theme = topicName(product?.topicId, product?.topicName);
  const genre = typeName(product?.typeId, product?.typeName);
  if (score >= 9) {
    return [
      `★${score}/10 Played "${title}" all down the Enoden line! — @enoshima_retro`,
      `Gold-foil ${theme} perfection! Best ${genre} on the coast! — @shonan_dev`,
      `Grabbed the last signed box from Aoi's window! — @kamakura_carts`,
    ];
  }
  if (score >= 7) {
    return [
      `★${score}/10 "${title}" feels like warm matcha on a rainy night! — @enoshima_retro`,
      `That ${theme} pixel art & soundtrack hits different! — @shonan_dev`,
      `Can't wait for a ${genre} sequel from this seaside crew! — @yuigahama_play`,
    ];
  }
  return [
    `★${score}/10 Cozy ${theme} charm in "${title}" — rooting for the next build! — @kamakura_club`,
    `Picked up "${title}" after coffee on Kamakura Lane! — @shonan_dev`,
    `Handmade indie ${genre} spirit shines through every screen! — @enoden_gamer`,
  ];
}

export type FavoredTopicEntry = string | { id?: unknown; name?: unknown } | null | undefined;

export interface CalendarTrendSource {
  favoredTopics?: unknown;
  trendTopicIds?: unknown;
}

function cleanTopicText(v: unknown): string {
  if (typeof v !== "string") return "";
  const trimmed = v.trim();
  if (!trimmed || trimmed === "[object Object]") return "";
  return trimmed;
}

export function topicName(idOrEntry: FavoredTopicEntry | unknown, fallback?: string): string {
  const safeFallback = cleanTopicText(fallback);
  if (typeof idOrEntry === "string") {
    const id = cleanTopicText(idOrEntry);
    if (!id) return safeFallback;
    return TOPIC_THEME[id]?.name ?? (safeFallback || id);
  }
  if (idOrEntry && typeof idOrEntry === "object" && !Array.isArray(idOrEntry)) {
    const rec = idOrEntry as { id?: unknown; name?: unknown };
    const id = cleanTopicText(rec.id);
    const rawName = cleanTopicText(rec.name);
    return (id ? TOPIC_THEME[id]?.name : undefined) ?? (rawName || safeFallback || id);
  }
  return safeFallback;
}

function extractIdsFromList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const entry of raw) {
    let id = "";
    if (typeof entry === "string") {
      id = cleanTopicText(entry);
    } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      id = cleanTopicText((entry as { id?: unknown }).id);
    }
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

function extractNamesFromList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const entry of raw) {
    const name = topicName(entry).trim();
    if (name && name !== "[object Object]" && !out.includes(name)) out.push(name);
  }
  return out;
}

/**
 * Extract normalized trending topic IDs from authoritative `TycoonCalendar.favoredTopics`,
 * falling back cleanly to `trendTopicIds` when `favoredTopics` is absent, empty, or malformed.
 */
export function extractFavoredTopicIds(calendar?: CalendarTrendSource | null): string[] {
  if (!calendar || typeof calendar !== "object") return [];
  const primary = extractIdsFromList(calendar.favoredTopics);
  if (primary.length > 0) return primary;
  return extractIdsFromList(calendar.trendTopicIds);
}

/**
 * Extract localized Kamakura theme display names from authoritative `TycoonCalendar.favoredTopics`,
 * falling back cleanly to `trendTopicIds` when `favoredTopics` is absent, empty, or malformed
 * (never returning `[object Object]`).
 */
export function extractFavoredTopicNames(calendar?: CalendarTrendSource | null): string[] {
  if (!calendar || typeof calendar !== "object") return [];
  const primary = extractNamesFromList(calendar.favoredTopics);
  if (primary.length > 0) return primary;
  return extractNamesFromList(calendar.trendTopicIds);
}

export function typeName(id: string, fallback?: string): string {
  return TYPE_THEME[id]?.name ?? fallback ?? id;
}

export function upgradeView(u: any): { name: string; blurb: string; effect: string } {
  const mapped = UPGRADE_THEME[u?.id];
  if (mapped) return mapped;
  return {
    name: u?.name || "Studio Upgrade",
    blurb: u?.blurb || "",
    effect: u?.effect || "",
  };
}

export function officeName(level: number, fallback?: string): string {
  return OFFICE_THEME[level]?.name ?? fallback ?? "Kamakura Seaside Studio";
}

export function officeBlurb(level: number, fallback?: string): string {
  return OFFICE_THEME[level]?.blurb ?? fallback ?? "";
}

export function staffName(id: string, fallback?: string): string {
  return STAFF_THEME[id]?.name ?? fallback ?? id;
}

export function staffRole(id: string, fallback?: string): string {
  return STAFF_THEME[id]?.role ?? fallback ?? "Indie Developer";
}

export function staffPortrait(id: string): string {
  if (id === "founder") return getCachedFounderPortraitUrl(getFounderOutfit());
  return STAFF_THEME[id]?.portrait ?? "./sprites/portraits/mina.png";
}

export function rivalName(shop: string): string {
  return RIVAL_THEME[shop] ?? shop;
}

export function contractClientName(client: string): string {
  return CONTRACT_CLIENT_THEME[client] ?? client.replace(/ on TownSquare/i, " Studio");
}

export function eventDisplay(ev: any): { name: string; blurb: string } {
  if (!ev) return { name: "", blurb: "" };
  const mapped = EVENT_THEME[ev.id];
  if (mapped) return mapped;
  return {
    name: sanitizeText(String(ev.name || "")),
    blurb: sanitizeText(String(ev.blurb || "")),
  };
}

export function sanitizeText(raw: string): string {
  return String(raw || "")
    .replace(/TownSquare Creator Awards/gi, "Kamakura Indie Awards")
    .replace(/TownSquare Creator Fair/gi, "Enoshima Pixel Expo")
    .replace(/Creator Fair/gi, "Enoshima Pixel Expo")
    .replace(/TownSquare Block Picnic/gi, "Kamakura Matcha Picnic")
    .replace(/TownSquare Weekly Preview/gi, "Pixel Press Demo")
    .replace(/TownSquare Creator Cut/gi, "Launch Gameplay Trailer")
    .replace(/TownSquare Post-Mortem/gi, "Dev Diary Writeup")
    .replace(/TownSquare Kit Engine/gi, "Kuma2D Custom Engine")
    .replace(/TownSquare Mobile/gi, "Handheld Console Port")
    .replace(/TownSquare Treasury/gi, "Kamakura Credit Union")
    .replace(/TownSquare Bonus Drop/gi, "Bonus Side-Quest DLC")
    .replace(/Creator Collective/gi, "Indie Collective Publisher")
    .replace(/TownSquare/gi, "Kamakura")
    .replace(/Garage Loft/gi, "Kamakura Seaside Studio")
    .replace(/Open Floor/gi, "Two-Tier Ocean Loft")
    .replace(/\bWhop\b/gi, "Kamakura")
    .replace(/\bShopify\b/gi, "Enoshima Shop")
    .replace(/\bStripe\b/gi, "Credit Union")
    .replace(/\bDiscord\b/gi, "Town Board")
    .replace(/\bGumroad\b/gi, "Indie Stall")
    .replace(/\bPatreon\b/gi, "Fan Club")
    .replace(/\bCreative\b/g, "Sora")
    .replace(/Spanish edition/gi, "Global EN + JP Edition");
}

const CRITIC_OUTLETS = ["Famitsu Indie", "Kamakura Pixel", "Shibuya Arcade Weekly"];

const CRITIC_QUOTES: Record<"low" | "mid" | "good" | "great", string[][]> = {
  low: [
    ["Charming coastal art, though the gameplay loop needs another tuning pass.", "Rough around the edges, with glimmers of cozy studio charm."],
    ["Needs more balance between design, code, and polish before launch.", "A scrappy prototype—we're rooting for this tiny team's next release."],
    ["Ambitious indie spark, held back by uneven craft points this time.", "Short on polish today, yet the seaside atmosphere shows real promise."],
  ],
  mid: [
    ["A cozy weekend play with crisp pixel art and heartfelt character beats.", "Solid indie fundamentals—fun to curl up with on a rainy afternoon."],
    ["Tight little loop with warm music; a sequel could really break out.", "Charming Kamakura flavor and breezy pacing from start to finish."],
    ["Respectable debut from a young studio finding its signature voice.", "Easy to recommend to cozy-game fans looking for something handmade."],
  ],
  good: [
    ["Warm, tactile, and impossible to put down—pure handheld magic!", "Every pixel and chiptune cue feels crafted with genuine care."],
    ["Smart genre-theme pairing and silky frame pacing throughout.", "A standout coastal gem that punches way above its team size."],
    ["Delightful studio craft—we lost an entire Sunday to this release.", "Cozy depth with real mechanical bite. Watch this Kamakura studio!"],
  ],
  great: [
    ["An instant indie classic! Pure Studio Ghibli warmth meets razor-sharp design.", "A masterclass in cozy game feel—our Editor's Gold Seal!"],
    ["Flawless pixel craft, unforgettable soundtrack, and deeply rewarding progression.", "Lightning in a bottle from Kamakura's brightest seaside dev team."],
    ["One of the finest indie releases of the year—play it immediately!", "Every single frame radiates joy, craft, and heartfelt polish."],
  ],
};

export function localizeReviewers(
  reviewers: Array<{ name: string; score: number; blurb: string }>,
  seedNum = 0,
): Array<{ name: string; score: number; blurb: string }> {
  const flags = getStoryFlags();
  return reviewers.slice(0, 3).map((r, idx) => {
    const s = Number(r.score ?? 7);
    const band = s >= 9 ? "great" : s >= 7 ? "good" : s >= 5 ? "mid" : "low";
    const pool = CRITIC_QUOTES[band][idx % 3];
    let blurb = pool[(seedNum + idx) % pool.length];
    if (idx === 0 && s >= 7 && flags.kuroganeDecision === "stay_independent") {
      blurb = "Proudly unbought and fiercely handcrafted—Kamakura's independent spirit shines in every frame!";
    } else if (idx === 0 && s >= 7 && flags.kuroganeDecision === "indie_distribution") {
      blurb = "Global boxed polish with zero corporate compromise—this Indie-First studio sets the gold standard!";
    } else if (idx === 1 && s >= 7 && flags.rivalryPact === "coop_showcase") {
      blurb = "Born from Kamakura's Co-Op Indie Showcase wave—warm community craft from start to finish!";
    } else if (idx === 1 && s >= 7 && flags.rivalryPact === "friendly_challenge") {
      blurb = "The Kitsune Softworks coastal rivalry clearly sharpened every single mechanic in this release!";
    }
    return {
      name: CRITIC_OUTLETS[idx % CRITIC_OUTLETS.length],
      score: s,
      blurb,
    };
  });
}

// ---------------------------------------------------------------------------
// Custom Player Game Titles (persisted locally alongside SQLite product IDs)
// ---------------------------------------------------------------------------
const TITLES_STORAGE_KEY = "sv_kamakura_game_titles_v1";

function readTitleMap(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(TITLES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveCustomGameTitle(productId: string, title: string): void {
  const clean = title.trim().slice(0, 40);
  if (!productId || !clean) return;
  try {
    const map = readTitleMap();
    map[productId] = clean;
    window.localStorage.setItem(TITLES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function displayProductName(product: any): string {
  if (!product) return "Untitled Build";
  const titles = readTitleMap();
  const custom = titles[product.id];
  if (custom) return custom;
  const isSeq = Boolean(product.sequel?.isSequel);
  const parentTitle = product.sequel?.fromId ? titles[product.sequel.fromId] : null;
  if (isSeq && parentTitle) {
    return parentTitle.endsWith(" II") ? `${parentTitle.slice(0, -3)} III` : `${parentTitle} II`;
  }
  const t = topicName(product.topicId, product.topicName);
  const g = typeName(product.typeId, product.typeName);
  return isSeq ? `${t} ${g} II` : `${t} ${g}`;
}

const TITLE_PREFIXES: Record<string, string[]> = {
  gaming:         ["Lantern Dungeon", "Starlit Blade", "Moss & Relic", "Pixel Shrine"],
  cooking:        ["Kamakura Ramen", "Matcha Bakery", "Seaside Bento", "Cat Café Brew"],
  study_notes:    ["After-School Sea", "Enoshima Club", "Chalk & Tide", "Summer Notebook"],
  fitness:        ["Tide Rider", "Sunrise Swell", "Kamakura Surf", "Saltwind Board"],
  trading:        ["Enoden Express", "Pixel Shinkansen", "Bento Line", "Coastal Rail"],
  crypto:         ["Neon Mecha 99", "Shibuya Ghost", "Synth Breaker", "Akiba Signal"],
  reselling:      ["Shrine Curio", "Lantern Bazaar", "Lucky Tanuki", "Old Town Shop"],
  sneakers:       ["Boardwalk Flip", "Kanto Grind", "Sunset Skate", "Pixel Kick"],
  dating:         ["Bell & Blossom", "Harbor Letters", "Sakura Promise", "Tidepool Hearts"],
  sports_betting: ["Dojo Legends", "Grand Yokozuna", "Iron Ring", "Cedar Arena"],
};

const TITLE_SUFFIXES: Record<string, string[]> = {
  course:        ["Chronicle", "Odyssey", "Quest", "Tale"],
  community:     ["Days", "Valley", "Story", "Diary"],
  template_pack: ["Pop!", "Blocks", "Shift", "Pocket"],
  coaching:      ["Tactics", "Squad", "March", "Vanguard"],
  software:      ["Hollow", "Drifter", "Ascent", "Zero"],
  newsletter:    ["Memories", "Letters", "Nights", "Echoes"],
};

let titleRoll = 0;

export function generateCozyGameTitle(topicId: string, typeId: string): string {
  const pre = TITLE_PREFIXES[topicId] ?? ["Kamakura", "Seaside", "Lantern", "Pixel"];
  const suf = TITLE_SUFFIXES[typeId] ?? ["Story", "Chronicle", "Days", "Quest"];
  titleRoll += 1;
  const p = pre[titleRoll % pre.length];
  const s = suf[Math.floor(titleRoll / 2) % suf.length];
  return `${p}: ${s}`;
}

// ---------------------------------------------------------------------------
// Studio Name Persistence & Cozy Japanese Indie Studio Generator
// ---------------------------------------------------------------------------
const STUDIO_NAME_KEY = "sv_kamakura_studio_name_v1";

const STUDIO_NAME_PRESETS = [
  "Kamakura Lantern Works",
  "Enoshima Pixel Co.",
  "Tidepool Softworks",
  "Cedar & CRT Studio",
  "Shonan Sprite Guild",
  "Kuma & Wave Games",
  "Matcha Bitworks",
  "Seafoam Cartridge Lab",
];

let studioNameRoll = 0;

export function getSavedStudioName(): string | null {
  try {
    const raw = window.localStorage.getItem(STUDIO_NAME_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function saveStudioName(name: string): string {
  const clean = name.trim().slice(0, 36) || "Kamakura Lantern Works";
  try {
    window.localStorage.setItem(STUDIO_NAME_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}

export const STUDIO_LOCAL_STORAGE_KEYS = [
  STUDIO_NAME_KEY,
  TITLES_STORAGE_KEY,
  "sv_kamakura_hearts_v1",
  "sv_kamakura_mail_read_day_v1",
  "sv_kamakura_heart_events_v1",
  "sv_kamakura_scrapbook_v1",
  "sv_kamakura_ema_wish_v1",
  "sv_kamakura_cart_designs_v1",
  "sv_kamakura_story_v1",
] as const;

export function clearStudioLocalMeta(storage?: Pick<Storage, "removeItem">): void {
  try {
    const target = storage ?? window.localStorage;
    for (const key of STUDIO_LOCAL_STORAGE_KEYS) {
      target.removeItem(key);
    }
    if (!storage) {
      clearStoryState();
    }
  } catch {
    // ignore
  }
}

export function generateCozyStudioName(): string {
  studioNameRoll += 1;
  return STUDIO_NAME_PRESETS[studioNameRoll % STUDIO_NAME_PRESETS.length];
}

// ---------------------------------------------------------------------------
// Friendship Hearts & 2♥ / 4♥ Milestone Events (Stardew-style progression)
// ---------------------------------------------------------------------------
const HEARTS_STORAGE_KEY = "sv_kamakura_hearts_v1";
const HEART_EVENTS_KEY = "sv_kamakura_heart_events_v1";

export interface FriendshipRecord {
  hearts: number; // 0..5
  lastTalkDay: number;
  talkCount: number;
}

function readHeartMap(): Record<string, FriendshipRecord> {
  try {
    const raw = window.localStorage.getItem(HEARTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, FriendshipRecord>) : {};
  } catch {
    return {};
  }
}

function readSeenHeartEvents(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(HEART_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function normalizeLastTalkDay(rawDay: number): number {
  const d = Math.max(0, Math.floor(Number(rawDay) || 0));
  if (d >= 10000) return Math.floor(d / 10000);
  if (d >= 5000) return d - 5000;
  if (d >= 1000) return d - 1000;
  return d;
}

export function getCompletedHeartLevel(charId: string): 0 | 2 | 4 {
  const seen = readSeenHeartEvents();
  if (seen[`${charId}:4`]) return 4;
  if (seen[`${charId}:2`]) return 2;
  return 0;
}

export function getFriendship(charId: string): FriendshipRecord {
  const map = readHeartMap();
  return map[charId] ?? { hearts: charId === "mira" ? 1 : 0, lastTalkDay: 0, talkCount: 0 };
}

export function recordFriendlyChat(
  charId: string,
  currentDay: number,
  bonus = 1,
  opts?: { forceBonus?: boolean },
): { record: FriendshipRecord; heartGained: boolean } {
  const map = readHeartMap();
  const prev = map[charId] ?? { hearts: charId === "mira" ? 1 : 0, lastTalkDay: 0, talkCount: 0 };
  const normDay = normalizeLastTalkDay(currentDay);
  const prevNormDay = normalizeLastTalkDay(prev.lastTalkDay);
  const isBonus = Boolean(opts?.forceBonus);
  const shouldGrant = isBonus || prevNormDay !== normDay;
  const nextCount = prev.talkCount + (shouldGrant ? bonus : 0);
  const nextHearts = Math.min(5, Math.floor((nextCount + (charId === "mira" ? 2 : 0)) / 2));
  const heartGained = nextHearts > prev.hearts;
  const record: FriendshipRecord = {
    hearts: Math.max(prev.hearts, nextHearts),
    lastTalkDay: isBonus ? prevNormDay : normDay,
    talkCount: nextCount,
  };
  map[charId] = record;
  try {
    window.localStorage.setItem(HEARTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  return { record, heartGained };
}

const HEART_MILESTONES: Record<string, Record<2 | 4, { text: string; giftToast: string }>> = {
  mira: {
    2: {
      text: "Can I tell you something? Before we opened these shoji doors, I kept a shoebox of hand-drawn RPG maps under my bed. Building them for real beside the ocean feels like a dream.",
      giftToast: "♥ Mina 2-Heart Story! She pinned her lucky pixel-sketch charm to the studio corkboard.",
    },
    4: {
      text: "You never once rushed a design review or cut the heart out of a game. Whatever we make next—tiny or epic—I want to build this Kamakura catalog with you for years.",
      giftToast: "♥ Mina 4-Heart Milestone! Mina gifted a hand-bound Design Bible to the studio.",
    },
  },
  theo: {
    2: {
      text: "Funny story—I used to spend 90 minutes on a packed Yamanote commuter train debugging enterprise forms. Now my commute is hearing seagulls and writing 60fps tile engines.",
      giftToast: "♥ Theo 2-Heart Story! Theo tuned the studio's build scripts for extra coziness.",
    },
    4: {
      text: "When players say our games feel buttery smooth, that's because you gave me space to care about every frame. Best studio captain I've ever shipped with.",
      giftToast: "♥ Theo 4-Heart Milestone! Theo framed our very first zero-bug build log.",
    },
  },
  creative: {
    2: {
      text: "Every evening I paint the exact color of the Kamakura tide into a tiny swatch book. That's why our palettes feel warm—even our dungeon shadows have sea salt in them!",
      giftToast: "♥ Sora 2-Heart Story! Sora left a fresh handmade color swatch card on your desk.",
    },
    4: {
      text: "Kids at the beach actually sketched our characters in the sand yesterday! Seeing our little pixel sprites become someone's favorite world… thank you for bringing me here.",
      giftToast: "♥ Sora 4-Heart Milestone! Sora painted a mini studio crest above the doorway.",
    },
  },
  haru: {
    2: {
      text: "My grandfather built this cedar pier fifty years ago for fishermen. Seeing young game makers sipping pour-over out here keeps the old boards warm.",
      giftToast: "♥ Haru 2-Heart Story! Haru reserved his freshest Uji matcha tin for your team.",
    },
    4: {
      text: "Tourists keep asking where the 'seaside pixel studio' is—half my afternoon espresso rush comes straight from your fans! Here's to Kamakura's finest.",
      giftToast: "♥ Haru 4-Heart Milestone! Haru named his house roast 'Kamakura Pixel Blend'.",
    },
  },
  ren: {
    2: {
      text: "I brought my old 4-channel chiptune tracker down to the boardwalk just to watch the surf—and ended up writing six boss themes inspired by your studio lights.",
      giftToast: "♥ Ren 2-Heart Story! Ren slipped a custom 16-bit cassette demo onto the tea table.",
    },
    4: {
      text: "One of your fans played my title melody on an acoustic guitar by Enoshima Station! Music and pixel art belong together by the sea.",
      giftToast: "♥ Ren 4-Heart Milestone! Ren mastered a golden launch fanfare for the studio.",
    },
  },
  kaito: {
    2: {
      text: "I pedal mail up and down the coast all week, and your studio always gets the heaviest stack of hand-drawn fan postcards. Makes the hills worth it!",
      giftToast: "♥ Kaito 2-Heart Story! Kaito promised express coastal delivery for your next launch.",
    },
    4: {
      text: "Every shopkeeper from Kamakura Station to the pier has one of your boxed games in the window now. You really put this little cove on the map!",
      giftToast: "♥ Kaito 4-Heart Milestone! Kaito gifted a vintage brass postman's bell for launch days.",
    },
  },
  aoi: {
    2: {
      text: "My shop used to only carry dusty second-hand cartridges. Putting fresh handmade games from right down Kamakura Lane in the window brought kids back through my noren curtain!",
      giftToast: "♥ Aoi 2-Heart Story! Aoi gifted a vintage Famicom display stand for your studio.",
    },
    4: {
      text: "Every weekend, travelers step off the Enoden train asking for 'that Kamakura seaside studio's latest box.' You kept our coastal indie corner alive!",
      giftToast: "♥ Aoi 4-Heart Milestone! Aoi gave you the Enoshima Shop Collector's Key.",
    },
  },
  kenji: {
    2: {
      text: "I review dozens of bloated big-budget sequels every month, and most blur together. Walking up to your cedar veranda reminded me why I fell in love with games in the first place.",
      giftToast: "♥ Kenji 2-Heart Story! Kenji left a signed Press Pass Lanyard on your corkboard.",
    },
    4: {
      text: "Off the record? Your tiny coastal studio is the best story in Japanese indie games this year. Keep trusting your taste—readers feel every ounce of craft.",
      giftToast: "♥ Kenji 4-Heart Milestone! Kenji gifted his lucky Famitsu Indie Gold Pen.",
    },
  },
  mei: {
    2: {
      text: "Okay, truce for five minutes—Kitsune Softworks stayed up till 2 AM dissecting your last launch! Having a real rival down the boardwalk pushes our team to make cooler games too.",
      giftToast: "♥ Mei 2-Heart Story! Mei slapped a holographic Kitsune Pixel Sticker onto your devkit.",
    },
    4: {
      text: "Rivals on the release calendar, neighbors by the bay. Someday let's co-host an all-night Kamakura game jam right on Enoshima Pier!",
      giftToast: "♥ Mei 4-Heart Milestone! Mei gifted the Kamakura Friendly Rival Banner.",
    },
  },
};

export function consumeHeartMilestone(
  charId: string,
  hearts: number,
): { level: 2 | 4; title: string; beats: string[]; richBeats: CutsceneBeat[]; text: string; giftToast: string } | null {
  const bespoke = BESPOKE_HEART_SCENES[charId];
  const milestones = HEART_MILESTONES[charId];
  if (!bespoke && !milestones) return null;
  const seen = readSeenHeartEvents();
  for (const level of [2, 4] as const) {
    const key = `${charId}:${level}`;
    if (hearts >= level && !seen[key]) {
      seen[key] = true;
      try {
        window.localStorage.setItem(HEART_EVENTS_KEY, JSON.stringify(seen));
      } catch {
        // ignore
      }
      if (bespoke?.[level]) {
        const scene = bespoke[level];
        return {
          level,
          title: scene.title,
          beats: scene.beats.map((b) => b.text),
          richBeats: scene.beats,
          text: scene.beats[0]?.text ?? "",
          giftToast: scene.giftToast,
        };
      }
      const raw = milestones![level];
      const fallbackBeats: CutsceneBeat[] = [
        { speakerId: charId, emote: "♥", text: raw.text },
      ];
      return {
        level,
        title: `${staffName(charId)} ${level}-Heart Story`,
        beats: [raw.text],
        richBeats: fallbackBeats,
        text: raw.text,
        giftToast: raw.giftToast,
      };
    }
  }
  return null;
}

export function getUnlockedHeartScenes(): Array<{ charId: string; level: 2 | 4; title: string; richBeats: CutsceneBeat[] }> {
  const seen = readSeenHeartEvents();
  const out: Array<{ charId: string; level: 2 | 4; title: string; richBeats: CutsceneBeat[] }> = [];
  for (const key of Object.keys(seen)) {
    if (!seen[key]) continue;
    const [charId, lvlStr] = key.split(":");
    const level = Number(lvlStr) as 2 | 4;
    const scene = BESPOKE_HEART_SCENES[charId]?.[level];
    if (scene) {
      out.push({ charId, level, title: scene.title, richBeats: scene.beats });
    }
  }
  return out;
}

export function getUnlockedKeepsakes(): string[] {
  const seen = readSeenHeartEvents();
  const labels: Record<string, string> = {
    "mira:2": "Mina's Pixel-Sketch Charm",
    "mira:4": "Mina's Hand-Bound Design Bible",
    "theo:2": "Theo's Cozy Build Script",
    "theo:4": "Theo's Zero-Bug Framed Log",
    "creative:2": "Sora's Kamakura Color Swatch",
    "creative:4": "Sora's Painted Studio Crest",
    "haru:2": "Haru's Uji Matcha Reserve Tin",
    "haru:4": "Kamakura Pixel Blend Roast",
    "ren:2": "Ren's 16-Bit Cassette Demo",
    "ren:4": "Ren's Golden Launch Fanfare",
    "kaito:2": "Kaito's Express Courier Stamp",
    "kaito:4": "Kaito's Vintage Launch Bell",
    "aoi:2": "Aoi's Famicom Display Stand",
    "aoi:4": "Enoshima Shop Collector's Key",
    "kenji:2": "Kenji's Press Pass Lanyard",
    "kenji:4": "Famitsu Indie Gold Pen",
    "mei:2": "Mei's Kitsune Pixel Sticker",
    "mei:4": "Kamakura Friendly Rival Banner",
  };
  const list = Object.keys(seen)
    .filter((k) => seen[k] && labels[k])
    .map((k) => labels[k]);
  if (loadStoryState().scrapbookUnlocked) {
    list.unshift("📖 Kamakura Year 1 Scrapbook Keepsake");
  }
  return list;
}

// ---------------------------------------------------------------------------
// 100% Distinct Per-Character Dialogue Banks (ZERO shared lines!)
// ---------------------------------------------------------------------------
export interface DialogueContext {
  activeGameName: string | null;
  liveSellingTitle?: string | null;
  bugsRemaining: number;
  lastScore: number | null;
  lastGameName: string | null;
  season: string;
  weather: "sunny" | "breeze" | "rain";
  mood: string;
  isLunch: boolean;
  hearts: number;
  hasLovedGift?: boolean;
  completedHeartLevel?: 0 | 2 | 4;
}

const CHAR_BOND_RECOGNITION: Record<string, { friend: string; lovedGift?: string; close: string }> = {
  aoi: {
    friend: "Always glad to see a friend from down Kamakura Lane—stop by my counter whenever you need a breather!",
    lovedGift: "That vintage cartridge you brought still sits right in my personal case—always glad to see you back at the shop!",
    close: "Our little Kamakura Lane corner wouldn't be the same without you stopping by—barley tea's always warm behind the counter!",
  },
  mei: {
    friend: "Well look who strolled down the boardwalk—truce is still on for five minutes if you want to talk craft.",
    lovedGift: "Heh—still owe you for bringing over my favorite Kamakura treat. Ready to trade friendly dev notes?",
    close: "Rivals on the release board, neighbors by the bay—honestly, bumping into you always brightens my week.",
  },
  haru: {
    friend: "Welcome back, friend—your usual spot beside the kettle is always waiting.",
    lovedGift: "Still savoring that Kamakura treat you shared with me—pull up a stool whenever the sea breeze calls!",
    close: "This old cedar deck feels warmer every time you drop by—first pour of the day is always yours.",
  },
  kenji: {
    friend: "Good to run into you again—always enjoy catching up on how your Kamakura studio is shaping up.",
    lovedGift: "Still keeping that coastal gift you gave me beside my notebook—always a pleasure talking shop with you.",
    close: "Of all the studios I cover, stopping to chat with you by the bay is still the highlight of my beat.",
  },
  ren: {
    friend: "Hey, good to see a familiar face—I've been humming a new coastal melody since our last chat!",
    lovedGift: "Still putting that cassette you gifted me to good use—every walk down the pier sparks a new riff.",
    close: "Whenever you stop by, the whole boardwalk feels like a cozy save-room track—glad we're neighbors.",
  },
  kaito: {
    friend: "Hey, favorite studio captain! Always good spotting you along my coastal delivery route.",
    lovedGift: "Still thinking about that hot taiyaki you shared—powered me right up the Kamakura hills!",
    close: "Half the town waves when they see my bike pass your studio now—always glad to catch up!",
  },
  mira: {
    friend: "Always glad we get to build games side by side on this cedar deck—what's sparking your imagination today?",
    close: "Still feels surreal how far our little seaside studio has come together—ready for whatever we craft next!",
  },
  theo: {
    friend: "Good to catch up between builds—this quiet cove beats any crowded Tokyo commute.",
    close: "Clean builds, calm waves, and a captain who respects craft—couldn't ask for a better studio.",
  },
  creative: {
    friend: "Hey! Always love trading color ideas with you between tea breaks.",
    close: "Painting pixel worlds beside the sea with you is still my favorite routine in Kamakura!",
  },
};

const CHAR_SEASON_LINES: Record<string, Record<string, string[]>> = {
  mira: {
    spring: ["Spring breeze off the bay keeps flipping my level-design sketchbook open to the best pages!", "Cherry petals on the cedar deck make me want to design a festival minigame."],
    summer: ["Bright summer sun on the ocean—let's make sure our next UI palette pops cleanly in daylight!", "Cicadas outside, dual monitors humming inside. Pure summer indie studio energy."],
    fall:   ["Maple leaves drifting past the shoji screen give me serious cozy RPG town inspiration.", "Crisp autumn air is peak brainstorming weather—want to test a new Theme × Genre combo?"],
    winter: ["Cold sea wind outside, warm hinoki timber inside—perfect season for a heartfelt story game.", "Winter nights by the lantern light make playtesting feel extra magical."],
  },
  theo: {
    spring: ["Spring humidity stays low by the cove—zero thermal throttling on the devkits today!", "My frame-time graph is flatter than the Kamakura tide this morning."],
    summer: ["I rigged a tiny quiet fan under Desk 2 so our builds compile cool all summer.", "Long summer afternoons mean extra time to refactor collision before we ship."],
    fall:   ["Autumn light hits my second monitor just right—already knocked out three engine optimizations.", "Switched the shader LUT to warm amber for fall. Even debug logs look cozy."],
    winter: ["Winter mornings call for hot mugicha and clean deterministic state machines.", "Cold hands, warm keyboard—zero regressions in our build pipeline today."],
  },
  creative: {
    spring: ["Look at those pale pink spring highlights on the water—I'm sampling that exact ramp for our sprites!", "I drew four new tiny idle blinks while waiting for the kettle to boil."],
    summer: ["High-noon summer sunlight casts the crispest diagonal drop shadows on the cedar floor.", "I've been sketching beachside props—lanterns, rowboats, and retro ice-shaver carts!"],
    fall:   ["Persimmon orange and deep pine teal is honestly the greatest pixel-art color pair on earth.", "Every autumn leaf falling past the eaves looks like a 2-pixel animated particle!"],
    winter: ["Frosty morning mist over Enoshima gives our pixel backgrounds such dreamy depth.", "Cozy knit scarves on every NPC—winter sprite sheets are my favorite to animate."],
  },
  haru: {
    spring: ["First-flush spring Uji matcha just arrived from Kyoto—vibrant green and sweet finish!", "Nothing pairs with spring surf like a fresh hand-poured Kamakura light roast."],
    summer: ["Cold-brew iced hojicha is steeping on the veranda for anyone powering through an afternoon sprint.", "Summer regulars keep asking when your studio's next boxed edition hits the counter."],
    fall:   ["Roasted chestnuts and dark-roast pour-over—autumn smells wonderful out on this deck.", "I lit the veranda lanterns early tonight; golden hour on the cedar railing can't be beat."],
    winter: ["Steaming yuzu tea on the tea table! Step outside for five minutes and warm your fingers.", "Winter surf sounds deeper from the pier—good backdrop for a big creative breakthrough."],
  },
  ren: {
    spring: ["Tuning an upbeat spring pentatonic arpeggio on my pocket synth—matches the gulls!", "Hear the wind chime by the eaves? That's the exact key signature for our town theme."],
    summer: ["Working on a breezy 16-bit beach stage bassline—grooviest track I've written all year.", "Summer waves hit the pier in a steady 108 BPM pulse. Nature's own metronome!"],
    fall:   ["Composing a warm Fender Rhodes dusk motif while the maple tree glows orange.", "Autumn evenings out here sound like an RPG save-room theme come to life."],
    winter: ["Crystalline FM bell tones sound unreal against the quiet winter bay.", "I brought fingerless gloves so I can still tap drum patterns on the boardwalk."],
  },
  kaito: {
    spring: ["Delivered a whole crate of indie zines down at Kamakura Station—your studio got a shoutout!", "Clear coastal roads this spring—my bicycle basket is packed with fan postcards for you."],
    summer: ["Beachgoers were trading handheld cartridges on the boardwalk all morning!", "Sunscreen on, courier satchel strapped—your pre-order flyers are up at every café."],
    fall:   ["Autumn festival banners are going up along the lane—great week to build studio hype!", "Shops in old town keep asking when your next collector's box arrives."],
    winter: ["Crisp winter tailwind shaved five minutes off my pier route! Fresh studio mail is in.", "Everyone's curling up under kotatsus looking for a cozy game to finish this weekend."],
  },
  aoi: {
    spring: ["Polished the storefront glass this morning—your boxed editions catch the spring sun beautifully!", "High-schoolers stopped by after class hunting for cozy RPGs and crisp pixel art."],
    summer: ["I set up a tiny CRT right by the noren curtain so beach visitors can playtest local indie cartridges!", "Summer tourists love picking up handmade boxed games as Kamakura souvenirs."],
    fall:   ["Autumn means long evenings and deep tactics games—shelf demand is climbing every week!", "Check your 10×6 Combo Matrix whenever you want to chase a rare gold-seal cartridge!"],
    winter: ["Nothing beats browsing warm timber game shelves while the winter sea wind whistles outside.", "I keep a spare thermos of barley tea behind the register whenever your team visits."],
  },
  kenji: {
    spring: ["Covering Kamakura's spring indie wave for Famitsu Indie—your tiny timber studio is on my shortlist.", "Clean visual readability and strong theme-genre synergy always earn my highest scores."],
    summer: ["Brought my vintage film camera down to the pier—expect a glossy summer feature on coastal devs!", "Remember: squashing bugs before launch can swing a review by a full point."],
    fall:   ["Autumn showcase season is here! Book a pier expo booth or cut a launch trailer for extra buzz.", "Balanced craft beats rushed hype—though a smart Focus Sprint at the right time works wonders."],
    winter: ["Winter issue deadlines! Drop by Bamboo Hill Shrine if you want quiet design talk over the bay.", "Sequels that build on a 6+ hit ship faster and carry serious critic goodwill."],
  },
  mei: {
    spring: ["Kitsune Softworks just locked our spring prototype—hope your Kamakura studio is ready for friendly competition!", "Cute veranda! Still think our arcade cabinet has better stick tension, though."],
    summer: ["See you on Enoshima Pier for the summer expo! Bring your cleanest playable CRT build.", "Tip from a rival: watch our seasonal theme on the Board so we don't cannibalize each other's launch!"],
    fall:   ["Autumn maple light makes even our bug-tracker look dramatic. What genre are you pitching next?", "If you ever ship a 10/10 gold-foil cartridge, I'll personally buy the first box from Aoi's shop."],
    winter: ["Winter crunch fuel: hot taiyaki from the pier stall and zero scope creep. Try it sometime!", "Honestly? Competing with a studio this cozy makes shipping games twice as fun."],
  },
};

let talkTurnCounter = 0;

export function buildCharacterDialogue(charId: string, ctx: DialogueContext): string {
  const lines: string[] = [];

  if (ctx.liveSellingTitle) {
    if (charId === "kaito") {
      return `Launch Day buzz is unreal! I just biked a fresh stack of "${ctx.liveSellingTitle}" cartridges straight to Kamakura Station!`;
    }
    if (charId === "aoi") {
      return `Shoppers have been lining up by the noren all morning for "${ctx.liveSellingTitle}"! Your boxed art is stealing the whole window!`;
    }
    if (charId === "haru") {
      return `Raise a matcha bowl to Launch Week! Every regular on the deck is raving about "${ctx.liveSellingTitle}" today!`;
    }
  }

  if (ctx.isLunch) {
    if (charId === "mira") lines.push("Nothing resets my design brain like warm matcha on the cedar deck. Hear those waves?");
    if (charId === "theo") lines.push("Stepped away from the compiler for lunch—Haru's pour-over actually solved my frame-pacing bug.");
    if (charId === "creative") lines.push("Lunch sketch break! The light hitting the water right now is the exact teal I need for our tileset.");
    if (charId === "haru") lines.push("Fresh Uji matcha and Kamakura dark roast for the whole studio! Pull up a stool on the veranda.");
    if (charId === "ren") lines.push("Lunch jam session on the deck! Want a cheerful jingle for the studio's splash screen?");
    if (charId === "kaito") lines.push("Stopped my bike right at 12:30—nobody beats Haru's midday tea service on the coast.");
  }

  if (ctx.weather === "rain") {
    if (charId === "mira") lines.push("Rain tapping on the eaves while we tune pixel menus… honestly, this is peak indie dev bliss.");
    if (charId === "theo") lines.push("Coastal rain means zero distractions—time to squash every edge-case bug in the build.");
    if (charId === "creative") lines.push("Look how cozy the lanterns glow against the rain! Every shadow turns velvety warm.");
    if (charId === "haru") lines.push("Rainy days by the bay call for extra-warm hojicha. Don't let the team catch a chill!");
    if (charId === "ren") lines.push("Raindrops on the wooden pier have the sweetest 7/8 rhythm. Sampling it for a rainy-day track!");
    if (charId === "kaito") lines.push("Kept the boxed devkits bone-dry under my yellow raincoat—nothing stops the Kamakura courier!");
  }

  if (ctx.activeGameName) {
    if (ctx.bugsRemaining > 0 && (charId === "theo" || charId === "mira")) {
      lines.push(`"${ctx.activeGameName}" still has ${ctx.bugsRemaining} pesky bug${ctx.bugsRemaining === 1 ? "" : "s"} hiding in the build. Let's arm Squash Bugs before launch!`);
    }
    if (charId === "mira") lines.push(`"${ctx.activeGameName}" is really coming together! Try running a Playtest or tweaking today's Focus Plan.`);
    if (charId === "theo") lines.push(`I just shaved 4ms off the render loop for "${ctx.activeGameName}". Runs silky smooth on handhelds.`);
    if (charId === "creative") lines.push(`Wait until you see the character animations I drew for "${ctx.activeGameName}"—every sprite has real bounce!`);
    if (charId === "haru") lines.push(`Word along the beach is you're crafting "${ctx.activeGameName}". Save me a boxed copy when it ships!`);
    if (charId === "ren") lines.push(`I've been humming a 16-bit title melody for "${ctx.activeGameName}" all morning—want to hear the hook?`);
    if (charId === "kaito") lines.push(`Pre-order postcards for "${ctx.activeGameName}" are already buzzing down at Kamakura Station!`);
  }

  if (ctx.lastScore !== null && ctx.lastGameName) {
    if (ctx.lastScore >= 8) {
      if (charId === "mira") lines.push(`Still grinning over "${ctx.lastGameName}" scoring ${ctx.lastScore}/10! Fans keep mailing us hand-drawn maps.`);
      if (charId === "theo") lines.push(`${ctx.lastScore}/10 for "${ctx.lastGameName}"! Our codebase held up cleanly on launch day.`);
      if (charId === "creative") lines.push(`Critics called out the pixel lighting in "${ctx.lastGameName}" (${ctx.lastScore}/10)—I could float off this deck!`);
      if (charId === "haru") lines.push(`Everyone at the pier is talking about "${ctx.lastGameName}" (${ctx.lastScore}/10)! Matcha is on the house.`);
      if (charId === "ren") lines.push(`"${ctx.lastGameName}" (${ctx.lastScore}/10) got players humming the soundtrack all down the boardwalk!`);
      if (charId === "kaito") lines.push(`My courier bag nearly burst delivering fan letters for "${ctx.lastGameName}" (${ctx.lastScore}/10)!`);
    } else if (ctx.lastScore <= 5) {
      if (charId === "mira") lines.push(`"${ctx.lastGameName}" taught us a lot (${ctx.lastScore}/10)—now that combo is logged in our Almanac!`);
      if (charId === "theo") lines.push(`Every great Kamakura studio has an early scrappy ship. Let's train up our stats and crush the next release.`);
      if (charId === "creative") lines.push(`Even on a tough review (${ctx.lastScore}/10), fans loved the sprite charm—our next game will shine!`);
    }
  }

  const seasonBank = CHAR_SEASON_LINES[charId]?.[ctx.season] ?? CHAR_SEASON_LINES[charId]?.spring ?? [];
  for (const s of seasonBank) lines.push(s);

  // Contextual bond recognition for returning befriended neighbors (without replacing seasonal lines)
  const completedLevel = ctx.completedHeartLevel ?? getCompletedHeartLevel(charId);
  const hasLovedGift = ctx.hasLovedGift ?? loadStoryState().lovedGiftChars.includes(charId);
  const bond = CHAR_BOND_RECOGNITION[charId];
  if (bond && (ctx.hearts >= 2 || completedLevel >= 2 || hasLovedGift)) {
    const recognitionLine =
      ctx.hearts >= 4 || completedLevel >= 4
        ? bond.close
        : hasLovedGift && bond.lovedGift
        ? bond.lovedGift
        : bond.friend;
    lines.unshift(recognitionLine);
  }

  // Persistent story-flag callbacks so NPCs actively remember your decisions!
  const flags = getStoryFlags();
  if (flags.rivalryPact === "friendly_challenge") {
    if (charId === "mei") lines.unshift("Our Kamakura Indie Challenge is officially ON—loser buys hot taiyaki on Enoshima Pier!");
    if (charId === "kenji") lines.unshift("Readers are hooked on your friendly coastal rivalry with Kitsune Softworks!");
  } else if (flags.rivalryPact === "coop_showcase") {
    if (charId === "mei") lines.unshift("Still amazed you pitched a Co-Op Indie Showcase instead of a turf war—Kamakura devs are buzzing!");
    if (charId === "aoi") lines.unshift("Ever since you and Mei teamed up for the Co-Op Showcase, indie fans line up down the lane!");
  }
  if (flags.kuroganeDecision === "stay_independent") {
    if (charId === "mira") lines.unshift("Turning down Director Takeda's Tokyo buyout still gives me chills—we're 100% Kamakura indie forever!");
    if (charId === "haru") lines.unshift("Saying no to Kurogane Corp kept this cedar veranda honest. Next pot of matcha's on me!");
    if (charId === "kenji") lines.unshift("My editorial on your studio turning down Kurogane Corp was our most-read column all year!");
  } else if (flags.kuroganeDecision === "indie_distribution") {
    if (charId === "theo") lines.unshift("Making Kurogane sign OUR indie-first distribution rider without giving up a single pixel of creative control—pure genius.");
    if (charId === "aoi") lines.unshift("Players overseas are ordering your boxed cartridges now, and our Kamakura shop still gets signed first prints!");
  }
  if (flags.visitor_kenji === "show_preview" && charId === "kenji") {
    lines.unshift("Still grateful you let me snap that early monitor preview—subscribers keep emailing about your pixel lighting!");
  }
  if (flags.visitor_aoi === "window_display" && charId === "aoi") {
    lines.unshift("Your collector's window display beside my CRT is the most photographed corner on Kamakura Lane!");
  }
  if (flags.visitor_mei === "swap_playtest" && charId === "mei") {
    lines.unshift("That 10-minute veranda playtest swap shaved half a second off our jump latency—owe you one!");
  }

  if (lines.length === 0) {
    lines.push(`${staffName(charId)} smiles out over the Kamakura surf, energized for today's studio session.`);
  }

  const idx = talkTurnCounter % lines.length;
  talkTurnCounter += 1;
  return lines[idx];
}

// ---------------------------------------------------------------------------
// Stardew-Style Morning Studio Mail (Day 2+)
// ---------------------------------------------------------------------------
const MAIL_READ_KEY = "sv_kamakura_mail_read_day_v1";

export interface MorningMailItem {
  day: number;
  from: string;
  role: string;
  subject: string;
  body: string;
  tag: string;
}

export function getLastReadMailDay(): number {
  try {
    return Number(window.localStorage.getItem(MAIL_READ_KEY) || "0");
  } catch {
    return 0;
  }
}

export function markMailRead(day: number): void {
  try {
    window.localStorage.setItem(MAIL_READ_KEY, String(day));
  } catch {
    // ignore
  }
}

export function buildMorningMail(
  day: number,
  studioName: string,
  tycoon: any,
  weather: "sunny" | "breeze" | "rain",
): MorningMailItem | null {
  if (day < 2) return null;
  const history: any[] = tycoon?.history ?? [];
  const lastShip = history[0] ?? null;
  const cal = tycoon?.calendar;
  const rival = tycoon?.rival;
  const flags = getStoryFlags();

  // Priority 0: Persistent Story Flag Follow-Up Mail!
  if (flags.kuroganeDecision === "stay_independent" && day % 5 === 0) {
    return {
      day,
      from: "Kenji · Famitsu Indie",
      role: "Headline Clipping",
      subject: `"${studioName}" Says No to Kurogane Buyout!`,
      body: `The Tokyo trade papers are buzzing! Turning down Director Takeda to stay proudly independent in Kamakura inspired three new coastal hobby teams to start building pixel prototypes this week.`,
      tag: "★ Story Echo",
    };
  }
  if (flags.kuroganeDecision === "indie_distribution" && day % 5 === 0) {
    return {
      day,
      from: "Kaito · Coastal Courier",
      role: "Overseas Dispatch",
      subject: "Indie-First Distribution Boxes Reaching New Shores!",
      body: `Director Takeda's freight office respected every single line of your Indie-First Pact—zero creative interference, and players from Kyoto to Hokkaido are unboxing ${studioName} cartridges!`,
      tag: "📜 Story Echo",
    };
  }
  if (flags.rivalryPact === "coop_showcase" && day % 4 === 3) {
    return {
      day,
      from: "Mei · Kitsune Softworks",
      role: "Co-Op Flyer",
      subject: "Kamakura Co-Op Indie Showcase Banner Is Up!",
      body: `Hey ${studioName}! Hung our joint Co-Op Showcase poster right outside Enoshima Game Shop. Drop by the coastal lane or pier whenever you want to compare pixel palettes!`,
      tag: "🤝 Story Echo",
    };
  }
  if (flags.rivalryPact === "friendly_challenge" && day % 4 === 3) {
    return {
      day,
      from: "Mei · Kitsune Softworks",
      role: "Rival Postcard",
      subject: "Scoreboard Check — Kamakura Indie Challenge!",
      body: `Hope your devkits are humming, ${studioName}! Kitsune Softworks is tuning our next boss phase—whoever hits the next 8+ review score first gets free hot taiyaki on Enoshima Pier!`,
      tag: "🔥 Story Echo",
    };
  }

  // Priority 1: Fresh fan mail the day after shipping a game!
  if (lastShip && Number(lastShip.releasedDay) === day - 1) {
    const title = displayProductName(lastShip);
    const sc = Number(lastShip.review?.score ?? 7);
    if (sc >= 8) {
      return {
        day,
        from: "Yuki from Enoshima",
        role: "Fan Postcard",
        subject: `Can't stop playing "${title}"!`,
        body: `Dear ${studioName}, I picked up "${title}" last night and played straight past midnight while listening to the rain! Scoring ${sc}/10 is totally deserved—please tell your whole team we're already saving up for a sequel!`,
        tag: "★ Fan Mail",
      };
    }
    return {
      day,
      from: "Kenji · Kamakura Game Club",
      role: "Community Letter",
      subject: `Thoughts on "${title}" (${sc}/10)`,
      body: `Hey ${studioName}! Our weekend club tried "${title}" over ramen. There's real cozy heart in your pixel work—if you balance Design, Code, and Hype on a Great Combo next time, you'll have a classic on your hands!`,
      tag: "✉ Community",
    };
  }

  // Priority 2: Upcoming festival / expo heads-up (when <= 3 days away)
  if (cal?.nextEvent && Number(cal.nextEvent.daysUntil) <= 3) {
    const ev = eventDisplay(cal.nextEvent);
    return {
      day,
      from: "Kamakura Event Committee",
      role: "Festival Flyer",
      subject: `${ev.name} is ${cal.nextEvent.daysUntil} day${cal.nextEvent.daysUntil === 1 ? "" : "s"} away!`,
      body: `Lanterns are going up along the coastal lane for ${ev.name}! ${ev.blurb} Check the Studio Board to reserve an Expo Booth or time a release for bonus festival fans.`,
      tag: "🎏 Festival",
    };
  }

  // Priority 3: Rotating charming slice-of-life notes (Haru, Rival Headline, Weather Postcard, Kaito)
  const pool: Array<Omit<MorningMailItem, "day">> = [
    {
      from: "Haru · Veranda Roastery",
      role: "Neighbor Note",
      subject: weather === "rain" ? "Warm hojicha for a rainy studio day" : "Fresh matcha on the cedar deck",
      body: weather === "rain"
        ? `Good morning ${studioName}! Saw the rain clouds rolling over the bay early, so I brewed an extra pot of roasted hojicha. Swing by the veranda table at 12:30 lunch!`
        : `Morning ${studioName}! The tide is calm and the sun hit the shoji screens right at 08:00. Remember you can host a Kamakura Matcha Picnic on the Board tab for a studio fan boost.`,
      tag: "🍵 Neighbor",
    },
    {
      from: "Kamakura Indie Gazette",
      role: "Industry Bulletin",
      subject: rival ? `${rivalName(rival.shop)} teases a ${topicName(rival.topicId)} release` : "Coastal indie scene heating up!",
      body: rival
        ? `Local buzz: rival studio ${rivalName(rival.shop)} is pushing a ${topicName(rival.topicId)} title this season (-10% demand if you launch head-to-head). Consider pivoting to this season's trending themes for a +20% boost!`
        : `Indie developers along the Shonan coast are drawing crowds from Tokyo. Keep unlocking fresh themes in your Research Lab to discover Great Combos!`,
      tag: "📰 Gazette",
    },
    {
      from: "Kaito · Coastal Courier",
      role: "Postcard",
      subject: "Word of mouth is spreading down the pier!",
      body: `Hey ${studioName}! Three different cafés asked me when your studio is expanding or shipping its next title. Keep chatting with the team and check the Released Games Shelf for Trailers, Patches, and Handheld Ports!`,
      tag: "📮 Postcard",
    },
  ];
  const pick = pool[day % pool.length];
  return { day, ...pick };
}

// ---------------------------------------------------------------------------
// 15:00 Afternoon Veranda Visitor Micro-Dilemmas
// ---------------------------------------------------------------------------
export interface VisitorDilemma {
  visitorId: "aoi" | "kenji" | "mei";
  flagKey: string;
  prompt: string;
  choiceA: { label: string; flagValue: string; summary: string; reply: string; toast: string };
  choiceB: { label: string; flagValue: string; summary: string; reply: string; toast: string };
}

export function buildVisitorDilemma(
  visitorId: "aoi" | "kenji" | "mei",
  studioName: string,
  activeGameName: string | null,
): VisitorDilemma {
  const buildRef = activeGameName ? `"${activeGameName}"` : "your next game";
  if (visitorId === "kenji") {
    return {
      visitorId,
      flagKey: "visitor_kenji",
      prompt: `Afternoon, ${studioName}! I'm filing a Kamakura Indie spotlight for Famitsu Indie. Mind if I snap a quick photo of ${buildRef} running on the monitor?`,
      choiceA: {
        label: "Show Early Build 📸",
        flagValue: "show_preview",
        summary: "Invited Kenji to photograph an early devkit build for Famitsu Indie's coastal spotlight.",
        reply: "Whoa—that pixel shading pops even in a work-in-progress! Readers are going to love this preview.",
        toast: "Kenji snapped an exclusive preview! (+♥ Friendship with Kenji)",
      },
      choiceB: {
        label: "Keep It Secret 🤫",
        flagValue: "keep_secret",
        summary: "Kept your work-in-progress under wraps for a surprise launch-day reveal with Kenji.",
        reply: "Respect! Nothing beats a surprise launch-day reveal. Save me a review code when it's polished!",
        toast: "Kept the mystery intact—Kenji respects your studio's craft! (+♥)",
      },
    };
  }
  if (visitorId === "mei") {
    return {
      visitorId,
      flagKey: "visitor_mei",
      prompt: `Hey neighbor! Kitsune Softworks hit a tricky level-pacing knot—want to swap 10 minutes of playtest feedback on ${buildRef} over Haru's matcha?`,
      choiceA: {
        label: "Swap Playtest Notes 🎮",
        flagValue: "swap_playtest",
        summary: "Swapped candid veranda playtest notes with Mei from Kitsune Softworks.",
        reply: "Ha! Your eye for game feel is sharp—I just spotted two ways to make our jump curve snappier too!",
        toast: "Friendly rival playtest session boosted studio inspiration! (+♥ with Mei)",
      },
      choiceB: {
        label: "Cheer Her On & Polish ✨",
        flagValue: "stay_focused",
        summary: "Cheered Mei on and kept your studio focused on polishing today's build.",
        reply: "Fair enough—stay locked in! Catch you down at Enoshima Pier when both our builds ship!",
        toast: "Stayed focused on today's sprint! (+♥ with Mei)",
      },
    };
  }
  return {
    visitorId: "aoi",
    flagKey: "visitor_aoi",
    prompt: `Hi ${studioName}! I brought fresh kraft cartridge sleeves up from the Enoshima Game Shop—want to design a collector's window display for ${buildRef}?`,
    choiceA: {
      label: "Approve Window Display 🪟",
      flagValue: "window_display",
      summary: "Designed a spotlight cartridge window display with Aoi at Enoshima Game Shop.",
      reply: "Yay! I'll put your pixel box art right under the warm spotlight beside the CRT!",
      toast: "Aoi reserved the prime storefront window spot for your studio! (+♥ with Aoi)",
    },
    choiceB: {
      label: "Brew Matcha Together 🍵",
      flagValue: "veranda_matcha",
      summary: "Paused the afternoon rush to share fresh Uji matcha with Aoi on the cedar veranda.",
      reply: "Best part of Kamakura Lane—never too busy for a warm cup of Uji matcha by the sea!",
      toast: "Shared afternoon matcha on the veranda with Aoi! (+♥ with Aoi)",
    },
  };
}

// ---------------------------------------------------------------------------
// Dynamic Daily NPC Schedules & Shrine Omikuji / Ema Persistence
// ---------------------------------------------------------------------------
export function getNpcLiveActivity(
  charId: string,
  scene: "studio" | "town" | "shrine" | "expo",
  minuteOfDay: number,
  isDeveloping: boolean,
): string {
  const isLunch = minuteOfDay >= 750 && minuteOfDay < 810;
  const isEvening = minuteOfDay >= 1050;
  switch (charId) {
    case "founder":
      return scene === "studio" ? "Directing Studio" : "Exploring Kamakura";
    case "mira":
      if (isLunch) return "Sipping Veranda Tea";
      return isDeveloping ? "Designing at Desk" : "Sketching Maps";
    case "theo":
      if (scene === "shrine") return "Evening Shrine Walk";
      if (isLunch) return "Testing Builds";
      return isDeveloping ? "Coding at Desk" : "Tuning Engine";
    case "creative":
      if (scene === "shrine") return "Painting Torii Light";
      return isDeveloping ? "Painting Sprites" : "Collecting Sea Glass";
    case "haru":
      return scene === "town" ? "Pouring Coastal Coffee" : "Pouring Matcha";
    case "aoi":
      return "Curating Cartridges";
    case "mei":
      return scene === "expo" ? "Testing Pier CRT" : "Browsing Retro Sleeves";
    case "kenji":
      return scene === "expo" ? "Reviewing Pier Demos" : "Sketching at Shrine";
    case "ren":
      return scene === "shrine" ? "Composing Flute Riff" : "Writing 16-Bit Track";
    case "kaito":
      return isEvening ? "Lighting Pier Lanterns" : "Grilling Taiyaki";
    default:
      return "Enjoying Sea Breeze";
  }
}

export function getNpcSceneLocations(
  minuteOfDay: number,
  hiredIds: string[],
  expoBooked: boolean,
  currentScene: "studio" | "town" | "shrine" | "expo" = "studio",
): Record<"studio" | "town" | "shrine" | "expo", string[]> {
  const isAfternoon = minuteOfDay >= 810; // 13:30+
  const isEvening = minuteOfDay >= 1050;  // 17:30+
  const base: Record<"studio" | "town" | "shrine" | "expo", string[]> = expoBooked
    ? {
        studio: [...hiredIds],
        town: ["aoi", "haru"],
        shrine: ["ren"],
        expo: ["kenji", "mei", "kaito"],
      }
    : {
        studio: isEvening ? [...hiredIds.slice(0, 1)] : [...hiredIds],
        town: isAfternoon ? ["aoi", "mei", "haru"] : ["aoi", "mei"],
        shrine: isEvening ? ["kenji", "ren", ...hiredIds.slice(1)] : ["kenji", "ren"],
        expo: ["kaito"],
      };
  base[currentScene] = ["founder", ...base[currentScene].filter((id) => id !== "founder")];
  return base;
}

const EMA_WISH_KEY = "sv_kamakura_ema_wish_v1";

export function getSavedEmaWish(): string {
  try {
    return window.localStorage.getItem(EMA_WISH_KEY) || "";
  } catch {
    return "";
  }
}

export function saveEmaWish(wish: string): string {
  const clean = wish.trim().slice(0, 48) || "May our next pixel game earn a 10/10!";
  try {
    window.localStorage.setItem(EMA_WISH_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}

export function drawDailyOmikuji(
  day: number,
  favoredTopics: FavoredTopicEntry[],
  opts?: { dayOfSeason?: number | null; allFavoredLocked?: boolean },
): { rank: string; omen: string; hint: string } {
  const slips = [
    { rank: "大吉 · Great Blessing", omen: "A calm turquoise tide carries your studio's craftsmanship far beyond Enoshima." },
    { rank: "中吉 · Warm Blessing", omen: "Patient polish and zero bugs will turn curious passersby into lifelong fans." },
    { rank: "小吉 · Gentle Luck", omen: "A cup of matcha shared on the veranda unlocks an unexpected creative spark." },
    { rank: "吉 · Clear Skies", omen: "Trust your Genre × Theme instincts—bold sequels and trailers shine bright this season." },
  ];
  const pick = slips[day % slips.length];
  const names = extractFavoredTopicNames({ favoredTopics });
  const dayOfSeason = Math.floor(Number(opts?.dayOfSeason ?? 0) || 0);
  const rolloverSuffix =
    dayOfSeason >= 26 && dayOfSeason <= 28
      ? dayOfSeason === 28
        ? " (Last day of season — fresh trends tomorrow!)"
        : ` (Season flips in ${29 - dayOfSeason}d — check build time!)`
      : "";
  const lockedSuffix = opts?.allFavoredLocked ? " (Unlock in Board → Research Lab!)" : "";
  const hint = names.length > 0
    ? `Shrine Whisper: Players are craving ${names.join(" & ")} themes (+20% sales) this season!${rolloverSuffix}${lockedSuffix}`
    : "Shrine Whisper: Watch the Board for seasonal festivals and rival releases!";
  return { ...pick, hint };
}

// ---------------------------------------------------------------------------
// Actionable Launch Review Post-Mortem Breakdown (Pure Authoritative Read)
// ---------------------------------------------------------------------------
export interface PostMortemPill {
  id: "fit" | "craft" | "polish" | "market" | "engine" | "sequel";
  label: string;
  value: string;
  tone: "great" | "good" | "amber" | "danger";
}

export interface LaunchPostMortem {
  pills: PostMortemPill[];
  minaTip: string;
}

export interface PostMortemTypeWeights {
  design: number;
  tech: number;
  hype: number;
  devDays?: number;
}

export interface PostMortemMarketContext {
  trendTopicIds?: string[] | null;
  rivalTopicId?: string | null;
  typeWeights?: PostMortemTypeWeights | null;
  currentDay?: number | null;
}

export interface GenreCraftDiagnosis {
  ideal: number | null;
  leadStat: "design" | "tech" | "hype" | null;
  leadLabel: string | null;
  leadActual: number | null;
  leadLagging: boolean;
  overstuffedStat: "design" | "tech" | "hype" | null;
  overstuffedLabel: string | null;
  overstuffedActual: number | null;
  highVal: number;
  lowVal: number;
  spread: number;
  spreadBugs: number;
  qualityMilli: number | null;
}

function statDisplayLabel(stat: "design" | "tech" | "hype"): string {
  return stat === "tech" ? "Code" : stat === "design" ? "Design" : "Hype";
}

/**
 * Mirrors authoritative harness `statRatioMilli`, `qualityMilli`, and `bugCount`
 * (`harness/src/tycoon.ts:1948, 2099-2117`) without hardcoding genre tables.
 */
export function computeGenreCraftDiagnosis(
  product: any,
  typeWeights?: PostMortemTypeWeights | null,
): GenreCraftDiagnosis {
  const d = Math.max(0, Math.floor(Number(product?.design ?? 0) || 0));
  const c = Math.max(0, Math.floor(Number(product?.tech ?? 0) || 0));
  const h = Math.max(0, Math.floor(Number(product?.hype ?? 0) || 0));
  const highVal = Math.max(d, c, h);
  const lowVal = Math.min(d, c, h);
  const spread = highVal - lowVal;
  const spreadBugs = Math.min(5, Math.floor(spread / 4));

  const devDays = Math.floor(Number(product?.devDaysRequired || typeWeights?.devDays || 0) || 0);
  const ideal = devDays > 0 ? devDays * 4 : null;

  const wD = Number(typeWeights?.design ?? 0);
  const wC = Number(typeWeights?.tech ?? 0);
  const wH = Number(typeWeights?.hype ?? 0);
  const hasWeights = wD > 0 && wC > 0 && wH > 0;

  let leadStat: "design" | "tech" | "hype" | null = null;
  if (hasWeights) {
    const maxW = Math.max(wD, wC, wH);
    const tied: Array<"design" | "tech" | "hype"> = [];
    if (wD === maxW) tied.push("design");
    if (wC === maxW) tied.push("tech");
    if (wH === maxW) tied.push("hype");
    if (tied.length === 1) {
      leadStat = tied[0];
    } else if (tied.length > 1) {
      // On tied top weights (e.g. 2D/1C/2H), highlight whichever top-weighted stat lagged lowest.
      const vals = { design: d, tech: c, hype: h };
      leadStat = tied.reduce((best, cur) => (vals[cur] < vals[best] ? cur : best), tied[0]);
    }
  }

  const statVals = { design: d, tech: c, hype: h };
  const leadActual = leadStat ? statVals[leadStat] : null;
  const leadLagging = Boolean(leadStat && ideal !== null && leadActual !== null && leadActual < ideal);

  let overstuffedStat: "design" | "tech" | "hype" | null = null;
  let overstuffedActual: number | null = null;
  if (ideal !== null) {
    const overThreshold = Math.floor((ideal * 1500) / 1000);
    for (const st of ["design", "tech", "hype"] as const) {
      if (statVals[st] > overThreshold && (overstuffedActual === null || statVals[st] > overstuffedActual)) {
        overstuffedStat = st;
        overstuffedActual = statVals[st];
      }
    }
  }

  let qualityMilli: number | null = null;
  if (hasWeights && ideal !== null) {
    const ratioMilli = (pts: number): number => {
      const raw = Math.floor((pts * 1000) / ideal);
      if (raw <= 1000) return raw;
      if (raw <= 1500) return 1000;
      const pen = Math.floor(((raw - 1500) * 15) / 100);
      return Math.max(700, 1000 - pen);
    };
    const weighted = ratioMilli(d) * wD + ratioMilli(c) * wC + ratioMilli(h) * wH;
    qualityMilli = Math.floor(weighted / (wD + wC + wH));
  }

  return {
    ideal,
    leadStat,
    leadLabel: leadStat ? statDisplayLabel(leadStat) : null,
    leadActual,
    leadLagging,
    overstuffedStat,
    overstuffedLabel: overstuffedStat ? statDisplayLabel(overstuffedStat) : null,
    overstuffedActual,
    highVal,
    lowVal,
    spread,
    spreadBugs,
    qualityMilli,
  };
}

export function computeLaunchPostMortem(
  product: any,
  market?: PostMortemMarketContext,
): LaunchPostMortem {
  const score = Number(product?.review?.score ?? 0);
  const fit = String(product?.fit ?? "good");
  const d = Math.max(0, Number(product?.design ?? 0));
  const c = Math.max(0, Number(product?.tech ?? 0));
  const h = Math.max(0, Number(product?.hype ?? 0));
  const totalCraft = d + c + h;
  const maxStat = Math.max(d, c, h, 1);
  const minStat = Math.min(d, c, h);
  const genreLabel = typeName(String(product?.typeId ?? ""), product?.typeName);
  const diag = computeGenreCraftDiagnosis(product, market?.typeWeights);

  const fitMap: Record<string, { value: string; tone: PostMortemPill["tone"] }> = {
    great: { value: "★ Great", tone: "great" },
    good:  { value: "○ Good", tone: "good" },
    okay:  { value: "△ Okay", tone: "amber" },
    bad:   { value: "× Tough", tone: "danger" },
  };
  const fitPillInfo = fitMap[fit] ?? { value: "○ Good", tone: "good" as const };

  const bugCount =
    typeof product?.bugs === "number"
      ? Math.max(0, product.bugs)
      : Math.max(0, Number(product?.bugs?.count ?? 0));

  let craftVal = `${d}D · ${c}C · ${h}H`;
  let craftTone: PostMortemPill["tone"] = "good";
  if (market?.typeWeights && diag.ideal !== null) {
    const isCleanGoldFit =
      score >= 9 && bugCount === 0 && (diag.qualityMilli ?? 0) >= 900 && diag.spreadBugs === 0 && !diag.overstuffedStat;
    if (isCleanGoldFit) {
      craftVal = `${diag.leadLabel ? `Fits ${diag.leadLabel}` : "Balanced"} (${d}D·${c}C·${h}H)`;
      craftTone = "great";
    } else if (diag.leadLagging && diag.leadLabel && diag.leadActual !== null) {
      if (diag.overstuffedLabel && diag.overstuffedActual !== null && diag.overstuffedStat !== diag.leadStat) {
        craftVal = `${diag.leadLabel} ${diag.leadActual}/${diag.ideal} · ${diag.overstuffedLabel} ${diag.overstuffedActual}↑`;
        craftTone = "danger";
      } else {
        craftVal = `${diag.leadLabel} ${diag.leadActual}/${diag.ideal} (${d}D·${c}C·${h}H)`;
        craftTone = diag.leadActual * 4 < diag.ideal * 3 ? "danger" : "amber";
      }
    } else if (diag.spreadBugs > 0 && bugCount > 0) {
      craftVal = `Spread (${d}D·${c}C·${h}H)`;
      craftTone = "amber";
    } else if (diag.overstuffedLabel && diag.overstuffedActual !== null) {
      craftVal = `${diag.overstuffedLabel} ${diag.overstuffedActual}↑ (${d}D·${c}C·${h}H)`;
      craftTone = "amber";
    } else if ((diag.qualityMilli ?? 0) >= 900 && diag.spreadBugs === 0) {
      craftVal = `${diag.leadLabel ? `Fits ${diag.leadLabel}` : "Balanced"} (${d}D·${c}C·${h}H)`;
      craftTone = "great";
    } else {
      craftVal = `${diag.leadLabel ? `${diag.leadLabel} Met` : "Solid"} (${d}D·${c}C·${h}H)`;
      craftTone = "good";
    }
  } else if (diag.spreadBugs > 0 && bugCount > 0) {
    craftVal = `Uneven (${d}D·${c}C·${h}H)`;
    craftTone = "amber";
  } else if (totalCraft >= 24 && minStat >= maxStat * 0.45) {
    craftVal = `Balanced (${d}D·${c}C·${h}H)`;
    craftTone = "great";
  } else if (totalCraft < 12) {
    craftVal = `Early Craft (${d}D·${c}C·${h}H)`;
    craftTone = "amber";
  } else {
    const lead = d >= c && d >= h ? "Design-Led" : c >= d && c >= h ? "Code-Led" : "Hype-Led";
    craftVal = `${lead} (${d}D·${c}C·${h}H)`;
    craftTone = minStat < maxStat * 0.35 ? "amber" : "good";
  }

  const polishPill: PostMortemPill =
    bugCount === 0
      ? { id: "polish", label: "Polish", value: "✓ 0 Bugs Clean!", tone: "great" }
      : bugCount === 1
      ? { id: "polish", label: "Polish", value: "🐞 1 Bug Left", tone: "amber" }
      : { id: "polish", label: "Polish", value: `🐞 ${bugCount} Bugs Left`, tone: "danger" };

  const relDay = Number(product?.releasedDay ?? 0);
  const curDay = Number(market?.currentDay ?? 0);
  const isDifferentSeason =
    relDay > 0 && curDay > 0 && Math.floor((relDay - 1) / 28) !== Math.floor((curDay - 1) / 28);
  const trendIds = isDifferentSeason ? [] : market?.trendTopicIds ?? [];
  const topicId = String(product?.topicId ?? "");
  const isTrendHit = Boolean(!isDifferentSeason && topicId && trendIds.includes(topicId));
  const isRivalClash = Boolean(
    !isDifferentSeason && topicId && market?.rivalTopicId && market.rivalTopicId === topicId,
  );
  const marketPill: PostMortemPill = isDifferentSeason
    ? { id: "market", label: "Market Timing", value: "📅 Past Season", tone: "good" }
    : isTrendHit
    ? { id: "market", label: "Market Timing", value: "🔥 +20% Trend", tone: "great" }
    : isRivalClash
    ? { id: "market", label: "Market Timing", value: "⚠ −10% Rival", tone: "danger" }
    : { id: "market", label: "Market Timing", value: "🌿 Neutral", tone: "good" };

  const usedEngine = Boolean(
    (typeof product?.engine === "object" && product.engine && (product.engine.id || Number(product.engine.scoreBonus ?? 0) > 0)) ||
      (typeof product?.engine === "string" && product.engine !== "" && product.engine !== "none"),
  );

  const isSequel = Boolean(product?.sequel?.isSequel);
  const sequelBonus = Number(product?.sequel?.scoreBonus ?? 0);

  const pills: PostMortemPill[] = [
    { id: "fit", label: "Combo Fit", value: fitPillInfo.value, tone: fitPillInfo.tone },
    { id: "craft", label: "Craft Balance", value: craftVal, tone: craftTone },
    polishPill,
    marketPill,
  ];
  if (isSequel && sequelBonus > 0) {
    pills.push({ id: "sequel", label: "Sequel", value: "+1 score carry", tone: "great" });
  }
  if (usedEngine) {
    pills.push({ id: "engine", label: "Engine", value: "Kuma2D (+1 score)", tone: "great" });
  }

  // Actionable 1-line Mina Studio Tip grounded strictly in authoritative deterministic score/sales rules
  const bugPhrase = bugCount === 1 ? "that 1 remaining bug" : `those ${bugCount} remaining bugs`;
  const focusStat = typeof product?.focus === "object" && product.focus ? String(product.focus.stat ?? "") : "";
  let minaTip: string;
  if (score >= 9) {
    if (isSequel) {
      minaTip = "Gold Foil sequel hit! Enter the Golden Cartridge Awards or list it in your Back-Catalog while Kamakura fans are buzzing!";
    } else if (market?.typeWeights && diag.leadStat && focusStat === diag.leadStat && bugCount === 0) {
      minaTip = `Gold Foil hit! ${diag.leadLabel} focus matched ${genreLabel}'s lead cleanly with 0 bugs — spin up a Sequel or enter the Golden Cartridge Awards!`;
    } else {
      minaTip = "Gold Foil hit! Spin up a Sequel or enter the Golden Cartridge Awards while Kamakura fans are buzzing!";
    }
  } else if (bugCount > 0) {
    if (market?.typeWeights && diag.leadLagging && diag.leadLabel && diag.ideal !== null && diag.leadActual !== null && diag.spreadBugs > 0) {
      if (diag.overstuffedLabel && diag.overstuffedActual !== null && diag.overstuffedStat !== diag.leadStat) {
        minaTip = `${genreLabel} leans on ${diag.leadLabel} (${diag.leadActual}/${diag.ideal}) — pushing ${diag.overstuffedLabel} to ${diag.overstuffedActual} left ${diag.leadLabel} short and spawned ${bugCount} spread bug${bugCount === 1 ? "" : "s"} (−${bugCount} review). Align Focus with ${diag.leadLabel} or clear ${bugPhrase} before shipping!`;
      } else {
        minaTip = `${genreLabel} leans on ${diag.leadLabel} (${diag.leadActual}/${diag.ideal}) — the ${diag.highVal}-vs-${diag.lowVal} gap also left ${bugCount} spread bug${bugCount === 1 ? "" : "s"} (−${bugCount} review). Shift Focus toward ${diag.leadLabel} or clear ${bugPhrase} before shipping!`;
      }
    } else if (market?.typeWeights && diag.spreadBugs > 0) {
      minaTip = `${diag.leadLabel ? `${diag.leadLabel} hit ${genreLabel}'s target, but the` : "The"} ${diag.highVal}-vs-${diag.lowVal} stat spread spawned ${bugCount} bug${bugCount === 1 ? "" : "s"} (−${bugCount} review). Keep stats closer or clear ${bugPhrase} before shipping!`;
    } else {
      minaTip = `Clear ${bugPhrase} before shipping (or swat desk bugs!) to keep critics from docking polish points.`;
    }
  } else if (fit === "bad" || fit === "okay") {
    minaTip = "Explore glinting Kamakura Field Notes to uncover 💡 Great Combo rumors before picking your next Theme × Genre!";
  } else if (market?.typeWeights && diag.leadLagging && diag.leadLabel && diag.ideal !== null && diag.leadActual !== null) {
    minaTip = `${genreLabel} leans on ${diag.leadLabel} (${diag.leadActual}/${diag.ideal}) — shift Pitch/Day Focus, training, or upgrades toward ${diag.leadLabel} on your next build to lift reviews!`;
  } else if (isRivalClash) {
    minaTip = "Kitsune Softworks clashed with this theme (−10% sales)—check the Morning Gazette or Board to dodge their seasonal pick next launch!";
  } else if (!market?.typeWeights && totalCraft < 22) {
    const weakest = d <= c && d <= h ? "Design" : c <= d && c <= h ? "Code" : "Hype";
    minaTip = `Boost ${weakest} with studio upgrades, crew training, or Focus shifts to push your next cartridge toward 9–10/10!`;
  } else if (fit !== "great") {
    minaTip = usedEngine
      ? "Solid craft with Kuma2D (+1 score) active! Pair a ★ Great combo to push into 9–10/10 Gold Foil (🔥 +20% Trends boost sales copies)!"
      : "Solid craft! Pair a ★ Great combo or Kuma2D Engine (+1 review) to push into 9–10/10 Gold Foil (🔥 +20% Trends boost sales copies)!";
  } else {
    minaTip = usedEngine
      ? "Strong launch craft with Kuma2D (+1 score) active! Recruit & train teammates to chase a 10/10 Kamakura classic!"
      : "Strong launch craft! Add Kuma2D Engine (+1 review) or recruit & train teammates to chase a 10/10 Kamakura classic!";
  }

  return { pills, minaTip };
}

