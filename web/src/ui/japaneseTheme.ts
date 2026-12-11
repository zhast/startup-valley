/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Presentation-layer Japanese indie game studio theme & flavor mapping.
 * Keeps every authoritative harness/SQLite protocol ID intact while ensuring
 * 100% cohesive Kamakura coastal game-studio copy across the entire web UI.
 */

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

export function topicName(id: string, fallback?: string): string {
  return TOPIC_THEME[id]?.name ?? fallback ?? id;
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
  return reviewers.slice(0, 3).map((r, idx) => {
    const s = Number(r.score ?? 7);
    const band = s >= 9 ? "great" : s >= 7 ? "good" : s >= 5 ? "mid" : "low";
    const pool = CRITIC_QUOTES[band][idx % 3];
    const blurb = pool[(seedNum + idx) % pool.length];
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
  const custom = readTitleMap()[product.id];
  if (custom) return custom;
  const t = topicName(product.topicId, product.topicName);
  const g = typeName(product.typeId, product.typeName);
  return `${t} ${g}`;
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

export function clearStudioLocalMeta(): void {
  try {
    window.localStorage.removeItem(STUDIO_NAME_KEY);
    window.localStorage.removeItem(TITLES_STORAGE_KEY);
    window.localStorage.removeItem(HEARTS_STORAGE_KEY);
    window.localStorage.removeItem(MAIL_READ_KEY);
    window.localStorage.removeItem(HEART_EVENTS_KEY);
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

export function getFriendship(charId: string): FriendshipRecord {
  const map = readHeartMap();
  return map[charId] ?? { hearts: charId === "mira" ? 1 : 0, lastTalkDay: 0, talkCount: 0 };
}

export function recordFriendlyChat(charId: string, currentDay: number, bonus = 1): { record: FriendshipRecord; heartGained: boolean } {
  const map = readHeartMap();
  const prev = map[charId] ?? { hearts: charId === "mira" ? 1 : 0, lastTalkDay: 0, talkCount: 0 };
  const isNewDay = prev.lastTalkDay !== currentDay;
  const nextCount = prev.talkCount + (isNewDay ? bonus : 0);
  const nextHearts = Math.min(5, Math.floor((nextCount + (charId === "mira" ? 2 : 0)) / 2));
  const heartGained = nextHearts > prev.hearts;
  const record: FriendshipRecord = {
    hearts: Math.max(prev.hearts, nextHearts),
    lastTalkDay: currentDay,
    talkCount: isNewDay ? nextCount : prev.talkCount,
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
};

export function consumeHeartMilestone(charId: string, hearts: number): { level: 2 | 4; text: string; giftToast: string } | null {
  const milestones = HEART_MILESTONES[charId];
  if (!milestones) return null;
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
      return { level, ...milestones[level] };
    }
  }
  return null;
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
  return Object.keys(seen)
    .filter((k) => seen[k] && labels[k])
    .map((k) => labels[k]);
}

// ---------------------------------------------------------------------------
// 100% Distinct Per-Character Dialogue Banks (ZERO shared lines!)
// ---------------------------------------------------------------------------
export interface DialogueContext {
  activeGameName: string | null;
  bugsRemaining: number;
  lastScore: number | null;
  lastGameName: string | null;
  season: string;
  weather: "sunny" | "breeze" | "rain";
  mood: string;
  isLunch: boolean;
  hearts: number;
}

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
};

let talkTurnCounter = 0;

export function buildCharacterDialogue(charId: string, ctx: DialogueContext): string {
  const lines: string[] = [];
  talkTurnCounter += 1;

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

  if (lines.length === 0) {
    lines.push(`${staffName(charId)} smiles out over the Kamakura surf, energized for today's studio session.`);
  }

  return lines[talkTurnCounter % lines.length];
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

