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
// Friendship Hearts (Stardew-style local social progression)
// ---------------------------------------------------------------------------
const HEARTS_STORAGE_KEY = "sv_kamakura_hearts_v1";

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

// ---------------------------------------------------------------------------
// Context-Aware Stardew-Style Dialogue Lines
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

export function buildCharacterDialogue(charId: string, ctx: DialogueContext): string {
  const lines: string[] = [];

  if (ctx.isLunch) {
    if (charId === "mira") lines.push("Nothing resets my design brain like warm matcha on the cedar deck. Hear those waves?");
    if (charId === "theo") lines.push("Stepped away from the compiler for lunch—Haru's pour-over actually fixed my frame-pacing bug.");
    if (charId === "creative") lines.push("Lunch sketch break! The light hitting the water right now is the exact teal I need for our tileset.");
    if (charId === "haru") lines.push("Fresh Uji matcha and Kamakura dark roast for the whole studio! Pull up a stool on the veranda.");
  }

  if (ctx.weather === "rain") {
    if (charId === "mira") lines.push("Rain tapping on the eaves while we tune pixel menus… honestly, this is peak indie dev bliss.");
    if (charId === "theo") lines.push("Coastal rain means zero distractions—time to squash every edge-case bug in the engine.");
    if (charId === "creative") lines.push("Look how cozy the lanterns glow against the rain! We should add a rain day to our next game.");
    if (charId === "haru") lines.push("Rainy days by the bay call for extra-warm hojicha. Don't let the team catch a chill!");
    if (charId === "ren") lines.push("Raindrops on the wooden pier have the sweetest 7/8 rhythm. Sampling it for the town theme!");
    if (charId === "kaito") lines.push("Kept the boxed devkits bone-dry under my raincoat—nothing stops the Kamakura courier!");
  }

  if (ctx.activeGameName) {
    if (ctx.bugsRemaining > 0 && (charId === "theo" || charId === "mira")) {
      lines.push(`"${ctx.activeGameName}" still has ${ctx.bugsRemaining} pesky bug${ctx.bugsRemaining === 1 ? "" : "s"} hiding in the build. Let's run a bug-squash pass before launch!`);
    }
    if (charId === "mira") lines.push(`"${ctx.activeGameName}" is really coming together! Try setting today's Day Plan or running a Playtest to check our review band.`);
    if (charId === "theo") lines.push(`I just shaved 4ms off the render loop for "${ctx.activeGameName}". Should feel buttery even on handhelds.`);
    if (charId === "creative") lines.push(`Wait until you see the idle animations I drew for "${ctx.activeGameName}"—every NPC blinks and breathes now!`);
    if (charId === "haru") lines.push(`Word along the beach is you're crafting "${ctx.activeGameName}". Save me a copy when it ships!`);
    if (charId === "ren") lines.push(`I've been humming a 16-bit title melody for "${ctx.activeGameName}" all morning—want a chiptune motif?`);
    if (charId === "kaito") lines.push(`Pre-order postcards for "${ctx.activeGameName}" are already buzzing down at the station!`);
  }

  if (ctx.lastScore !== null && ctx.lastGameName) {
    if (ctx.lastScore >= 8) {
      if (charId === "mira") lines.push(`Still grinning over "${ctx.lastGameName}" scoring ${ctx.lastScore}/10! Fans keep mailing us fan art.`);
      if (charId === "theo") lines.push(`${ctx.lastScore}/10 for "${ctx.lastGameName}"! Our codebase held up cleanly on launch day.`);
      if (charId === "haru") lines.push(`Everyone at the pier is talking about "${ctx.lastGameName}" (${ctx.lastScore}/10)! Drinks are on the house tonight.`);
    } else if (ctx.lastScore <= 5) {
      if (charId === "mira") lines.push(`"${ctx.lastGameName}" was a tough lesson (${ctx.lastScore}/10), but now we know that combo fit. Next one will sing!`);
      if (charId === "theo") lines.push(`Every great Kamakura studio has an early stumble. Let's train up our stats and crush the next release.`);
    }
  }

  if (ctx.season === "spring") {
    lines.push("Sakura petals keep drifting right onto the keyboards—spring in Kamakura feels magical.");
  } else if (ctx.season === "fall") {
    lines.push("Golden maple leaves over the bay make the veranda glow at sunset.");
  } else if (ctx.season === "winter") {
    lines.push("Crisp winter sea air outside, warm cedar timber and glowing monitors inside.");
  }

  if (ctx.hearts >= 3) {
    if (charId === "mira") lines.push("Starting this tiny coastal studio with you is the best decision I ever made.");
    if (charId === "theo") lines.push("I turned down a big Tokyo tower job to build games by the ocean with you. Zero regrets.");
    if (charId === "creative") lines.push("This studio feels like home. Every pixel we ship has a little bit of Kamakura in it.");
    if (charId === "haru") lines.push("You folks brought real warmth back to this corner of the bay. Always a fresh pot waiting for you.");
  }

  // Fallback charming default
  if (lines.length === 0) {
    lines.push("Calm tide and warm cedar boards—feels like a great day to make an unforgettable indie game.");
  }

  // Deterministic rotation by talk time so consecutive clicks feel varied
  const idx = Math.floor(Date.now() / 1500) % lines.length;
  return lines[idx];
}
