/**
 * Procedural 48x60 nearest-neighbor pixel Game Box-Art / Retro Cartridge Cover renderer.
 * Pure offline HTML5 Canvas — zero external assets, zero runtime AI.
 * Combines 10 handcrafted 16x16 Theme emblems x 6 Famicom/GBC Genre frames,
 * title stripes, sequel II/III ribbons, and Gold/Silver/Bronze critic seals.
 */

import { STUDIO_CRESTS, type StudioCrestId } from "./studioCrest";

export interface CartridgeShellSpec {
  id: string;
  name: string;
  spine: string;
  frame: string;
  accent: string;
}

export interface CartridgeStickerSpec {
  id: string;
  label: string;
  bg: string;
  fg: string;
}

export interface CartridgeDesign {
  shellId: string;
  stickerId: string;
}

export const CARTRIDGE_SHELLS: CartridgeShellSpec[] = [
  { id: "classic", name: "Famicom Crimson", spine: "#6e181d", frame: "#b82e36", accent: "#f2c652" },
  { id: "enoden",  name: "Enoden Tram Green", spine: "#194534", frame: "#2c7356", accent: "#f2ca52" },
  { id: "indigo",  name: "Kamakura Indigo", spine: "#1b284f", frame: "#324982", accent: "#78d9e8" },
  { id: "sunset",  name: "Sunset Gold", spine: "#6e3b14", frame: "#c97b28", accent: "#ffe382" },
  { id: "sakura",  name: "Sakurairo Pink", spine: "#6e2948", frame: "#c9628d", accent: "#ffe4ee" },
];

export const CARTRIDGE_STICKERS: CartridgeStickerSpec[] = [
  { id: "none",  label: "None",    bg: "",        fg: "" },
  { id: "indie", label: "★ INDIE", bg: "#f2c14e", fg: "#261408" },
  { id: "ost",   label: "♪ OST",   bg: "#5ec7c2", fg: "#122629" },
  { id: "cozy",  label: "♥ COZY",  bg: "#f285a2", fg: "#2b121a" },
  { id: "fps60", label: "⚡ 60FPS", bg: "#7ce8ff", fg: "#10212e" },
];

const DESIGNS_STORAGE_KEY = "sv_kamakura_cart_designs_v1";

function readDesignMap(): Record<string, CartridgeDesign> {
  try {
    const raw = window.localStorage.getItem(DESIGNS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CartridgeDesign>) : {};
  } catch {
    return {};
  }
}

export function saveCartridgeDesign(productId: string, design: CartridgeDesign): void {
  if (!productId) return;
  try {
    const map = readDesignMap();
    map[productId] = { shellId: design.shellId || "classic", stickerId: design.stickerId || "none" };
    window.localStorage.setItem(DESIGNS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function getCartridgeDesign(productId?: string | null): CartridgeDesign | null {
  if (!productId) return null;
  return readDesignMap()[productId] ?? null;
}

export interface BoxArtParams {
  productId?: string | null;
  topicId: string;
  typeId: string;
  title: string;
  score?: number | null;
  isSequel?: boolean;
  shellId?: string | null;
  stickerId?: string | null;
  crestId?: StudioCrestId | null;
}

interface GenrePalette {
  spine: string;
  frame: string;
  bgTop: string;
  bgBot: string;
  accent: string;
  label: string;
}

const GENRE_PALETTE: Record<string, GenrePalette> = {
  course:        { spine: "#1b4542", frame: "#2f6b66", bgTop: "#dff0e8", bgBot: "#9ec8be", accent: "#e8b44c", label: "RPG" },
  community:     { spine: "#6e3c16", frame: "#b06a2e", bgTop: "#fdf0d5", bgBot: "#e6c28c", accent: "#5c9450", label: "SIM" },
  template_pack: { spine: "#223963", frame: "#3b5f99", bgTop: "#e3edfa", bgBot: "#a5c0e8", accent: "#f2b84b", label: "PZL" },
  coaching:      { spine: "#5e1c1c", frame: "#963333", bgTop: "#fae4dc", bgBot: "#dfa395", accent: "#f0c859", label: "TAC" },
  software:      { spine: "#1c2238", frame: "#38466e", bgTop: "#d4ddf2", bgBot: "#8597c7", accent: "#69d4d4", label: "ACT" },
  newsletter:    { spine: "#4f233a", frame: "#854162", bgTop: "#fae8f0", bgBot: "#dfaec5", accent: "#f7c768", label: "NOV" },
};

// 16x16 pixel emblems for every Theme ('.' = transparent, 1..4 = theme colors)
const THEME_SPRITES: Record<string, { colors: Record<string, string>; rows: string[] }> = {
  gaming: {
    // Gleaming Pixel Broadsword & Shield
    colors: { "1": "#261c17", "2": "#f2f5f7", "3": "#99b3c4", "4": "#d99b26", "5": "#8a4626" },
    rows: [
      "............11..",
      "...........1221.",
      "..........12231.",
      ".........12231..",
      "........12231...",
      ".......12231....",
      "......12231.....",
      "..11.12231......",
      "..1412231.......",
      "...14431........",
      "..11441.........",
      ".1551441........",
      ".1551.141.......",
      "..11...11.......",
      "................",
      "................",
    ],
  },
  cooking: {
    // Steaming Ramen Bowl & Chopsticks
    colors: { "1": "#2c1d13", "2": "#faf3e4", "3": "#d95b38", "4": "#f2be54", "5": "#4d8a55" },
    rows: [
      "....2...2..2....",
      "...2...2..2.....",
      "....2...2.......",
      ".......1111111..",
      "..111114444411..",
      ".1445544224441..",
      ".1455442324441..",
      "111111111111111.",
      "133333333333331.",
      ".1332233322331..",
      "..13333333331...",
      "...113333311....",
      "....1111111.....",
      ".....14441......",
      ".....11111......",
      "................",
    ],
  },
  study_notes: {
    // Kamakura School Bell & Ribbon
    colors: { "1": "#2c1d13", "2": "#f2c64d", "3": "#c48823", "4": "#d45348", "5": "#fff6d6" },
    rows: [
      "......1111......",
      ".....144441.....",
      "....14122141....",
      "....11255211....",
      "....12552231....",
      "...1252222331...",
      "...1222222331...",
      "..122222223331..",
      "..122222223331..",
      ".12222222233331.",
      ".11111111111111.",
      "......1331......",
      "......1221......",
      ".......11.......",
      "................",
      "................",
    ],
  },
  fitness: {
    // Coastal Surfboard on Kamakura Wave
    colors: { "1": "#1d2d3a", "2": "#f2a73b", "3": "#fff5dc", "4": "#2f8594", "5": "#79c7c5" },
    rows: [
      ".........11.....",
      "........1221....",
      ".......12321....",
      "......12321.....",
      ".....12321......",
      "....12321.......",
      "...12321...111..",
      "..12321..113331.",
      "..1221..1335551.",
      ".11111113554441.",
      "133555555444441.",
      "155444444444441.",
      ".1444444444441..",
      "..11111111111...",
      "................",
      "................",
    ],
  },
  trading: {
    // Pixel Shinkansen Bullet Train
    colors: { "1": "#1c2833", "2": "#f5f7fa", "3": "#2d7a8a", "4": "#88d4e6", "5": "#e6a94c" },
    rows: [
      "................",
      "................",
      ".....1111111111.",
      "...1122222222221",
      "..12224444244221",
      ".122444444244221",
      ".122222222222221",
      "1333333333333331",
      "1225522222222221",
      "1333333333333331",
      ".11111111111111.",
      "..11..11...11...",
      "1111111111111111",
      "................",
      "................",
      "................",
    ],
  },
  crypto: {
    // Cyber Tokyo Mecha Visor
    colors: { "1": "#171c2b", "2": "#5c7099", "3": "#99b3d9", "4": "#52e6e6", "5": "#e6537a" },
    rows: [
      "...1........1...",
      "...15......51...",
      "...1211111121...",
      "..123333333321..",
      ".12332222223321.",
      ".12214444441221.",
      ".12214455441221.",
      ".12214444441221.",
      ".12221111112221.",
      "..122333333221..",
      "..122222222221..",
      "...1212222121...",
      "....11111111....",
      "................",
      "................",
      "................",
    ],
  },
  reselling: {
    // Lucky Tanuki Lantern & Gold Coin
    colors: { "1": "#2b1c12", "2": "#d96b38", "3": "#f7d47c", "4": "#f5c542", "5": "#fff4d6" },
    rows: [
      "......1111......",
      ".....111111.....",
      "...1122222211...",
      "..122335533221..",
      "..123555555321..",
      "..122335533221..",
      "..122222222221..",
      "...1122222211...",
      ".....111111.....",
      ".......11..111..",
      "......141.14441.",
      "......141.14141.",
      ".......1..14441.",
      "...........111..",
      "................",
      "................",
    ],
  },
  sneakers: {
    // Street Skateboard Deck
    colors: { "1": "#261a14", "2": "#d95b43", "3": "#f2c14e", "4": "#3b7a75", "5": "#faf0dc" },
    rows: [
      "................",
      "................",
      "................",
      "..........111...",
      "........112221..",
      "......11223321..",
      "....112233421...",
      "..1122334421....",
      ".1223344221.....",
      ".122442211......",
      "..111111........",
      "...151....151...",
      "...111....111...",
      "................",
      "................",
      "................",
    ],
  },
  dating: {
    // Seaside Vermilion Torii Gate & Sakura Petal
    colors: { "1": "#2b1a14", "2": "#c94032", "3": "#e8634a", "4": "#f7b7cc", "5": "#fce4ec" },
    rows: [
      ".11111111111111.",
      "1223333333333221",
      ".11122222222111.",
      "...1211111121...",
      "..122222222221..",
      "..11121..12111..",
      "....121..121.45.",
      "....121..121..4.",
      "....121..121....",
      "..4.121..121....",
      ".45.121..121....",
      "....121..121....",
      "...1111..1111...",
      "................",
      "................",
      "................",
    ],
  },
  sports_betting: {
    // Golden Championship Cup
    colors: { "1": "#2b1c12", "2": "#f2c14e", "3": "#fff2b3", "4": "#b87a1e", "5": "#c94032" },
    rows: [
      "...1111111111...",
      "..122332222441..",
      ".11223322224411.",
      "1212232222244121",
      "1212222222244121",
      ".11222222244411.",
      "...1222224441...",
      "....12224441....",
      ".....112411.....",
      "......1241......",
      ".....122441.....",
      "....15555551....",
      "...1111111111...",
      "................",
      "................",
      "................",
    ],
  },
};

const cache = new Map<string, string>();

function readSavedStudioCrest(): StudioCrestId {
  try {
    const raw = window.localStorage.getItem("sv_kamakura_story_v1");
    if (!raw) return "lantern";
    const parsed = JSON.parse(raw) as { studioCrest?: string };
    const found = STUDIO_CRESTS.find((c) => c.id === parsed.studioCrest);
    return found ? found.id : "lantern";
  } catch {
    return "lantern";
  }
}

export function renderBoxArtDataUrl(params: BoxArtParams): string {
  const saved = params.productId ? getCartridgeDesign(params.productId) : null;
  const effShellId = params.shellId ?? saved?.shellId ?? null;
  const effStickerId = params.stickerId ?? saved?.stickerId ?? "none";
  const effCrestId = params.crestId ?? readSavedStudioCrest();

  const key = `${params.topicId}|${params.typeId}|${params.title.slice(0, 18)}|${params.score ?? ""}|${params.isSequel ? 1 : 0}|${effShellId ?? ""}|${effStickerId}|${effCrestId}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 60;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = false;

  const basePal = GENRE_PALETTE[params.typeId] ?? GENRE_PALETTE.course;
  const customShell = effShellId ? CARTRIDGE_SHELLS.find((s) => s.id === effShellId) : null;
  const pal = customShell
    ? { ...basePal, spine: customShell.spine, frame: customShell.frame, accent: customShell.accent }
    : basePal;

  // 1. Outer crisp dark walnut outline & cartridge box body
  ctx.fillStyle = "#26180f";
  ctx.fillRect(0, 0, 48, 60);
  ctx.fillStyle = pal.frame;
  ctx.fillRect(1, 1, 46, 58);

  // 2. Left Famicom-style cartridge spine
  ctx.fillStyle = pal.spine;
  ctx.fillRect(1, 1, 7, 58);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(3, 5, 3, 2);
  ctx.fillRect(3, 9, 3, 2);
  ctx.fillRect(3, 50, 3, 5);

  // 3. Inner artwork window (x=10..44, y=4..40) with subtle sky/sunset gradient bands
  ctx.fillStyle = "#26180f";
  ctx.fillRect(9, 3, 36, 38);
  ctx.fillStyle = pal.bgTop;
  ctx.fillRect(10, 4, 34, 18);
  ctx.fillStyle = pal.bgBot;
  ctx.fillRect(10, 22, 34, 18);
  // Crisp dither band between bgTop & bgBot
  ctx.fillStyle = pal.bgTop;
  for (let x = 10; x < 44; x += 2) ctx.fillRect(x, 22, 1, 1);

  // 4. Handcrafted 16x16 Theme pixel emblem scaled cleanly 2x (32x32) inside the art window!
  const sprite = THEME_SPRITES[params.topicId] ?? THEME_SPRITES.gaming;
  const ox = 11;
  const oy = 6;
  for (let r = 0; r < sprite.rows.length; r++) {
    const row = sprite.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const col = sprite.colors[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c * 2, oy + r * 2, 2, 2);
    }
  }

  // 5. Title plaque strip along bottom (y=43..56)
  ctx.fillStyle = "#faf3e4";
  ctx.fillRect(10, 43, 34, 13);
  ctx.fillStyle = "#26180f";
  ctx.fillRect(10, 42, 34, 1);
  // Crisp miniature pixel bars representing title typography + genre tag
  ctx.fillStyle = pal.spine;
  const titleSeed = params.title.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const w1 = 18 + (titleSeed % 11);
  const w2 = 12 + ((titleSeed * 3) % 14);
  ctx.fillRect(12, 45, Math.min(30, w1), 2);
  ctx.fillStyle = "#7c593e";
  ctx.fillRect(12, 49, Math.min(26, w2), 2);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(12, 53, 10, 2);

  // 6. Sequel "II" ribbon in top-left of art window
  if (params.isSequel) {
    ctx.fillStyle = "#c94032";
    ctx.fillRect(10, 4, 11, 7);
    ctx.fillStyle = "#fff8eb";
    ctx.fillRect(13, 5, 1, 5);
    ctx.fillRect(16, 5, 1, 5);
  }

  // 6b. Collector's Sticker Badge in top-right of art window (Custom Cartridge Designer!)
  if (effStickerId && effStickerId !== "none") {
    const sticker = CARTRIDGE_STICKERS.find((s) => s.id === effStickerId);
    if (sticker && sticker.bg) {
      ctx.fillStyle = "#26180f";
      ctx.fillRect(31, 4, 13, 8);
      ctx.fillStyle = sticker.bg;
      ctx.fillRect(32, 5, 11, 6);
      ctx.fillStyle = sticker.fg;
      if (effStickerId === "indie") {
        // Crisp 5x5 pixel star
        ctx.fillRect(37, 6, 1, 4);
        ctx.fillRect(35, 7, 5, 1);
        ctx.fillRect(36, 8, 3, 1);
      } else if (effStickerId === "ost") {
        // Crisp pixel eighth note
        ctx.fillRect(36, 6, 4, 1);
        ctx.fillRect(36, 6, 1, 4);
        ctx.fillRect(39, 6, 1, 3);
        ctx.fillRect(35, 9, 2, 1);
        ctx.fillRect(38, 8, 2, 1);
      } else if (effStickerId === "cozy") {
        // Crisp pixel heart
        ctx.fillRect(35, 6, 2, 1);
        ctx.fillRect(38, 6, 2, 1);
        ctx.fillRect(35, 7, 5, 1);
        ctx.fillRect(36, 8, 3, 1);
        ctx.fillRect(37, 9, 1, 1);
      } else if (effStickerId === "fps60") {
        // Crisp pixel lightning bolt
        ctx.fillRect(37, 6, 2, 1);
        ctx.fillRect(36, 7, 3, 1);
        ctx.fillRect(37, 8, 2, 1);
        ctx.fillRect(36, 9, 2, 1);
      }
    }
  }

  // 7. Critic Seal Stamp in bottom-right corner
  if (typeof params.score === "number" && params.score > 0) {
    const isGold = params.score >= 9;
    const isSilver = params.score >= 7 && params.score < 9;
    const sealOuter = isGold ? "#f2c14e" : isSilver ? "#7ac7b8" : "#d68c45";
    const sealInner = isGold ? "#fff3b8" : isSilver ? "#dff5f0" : "#fae3c6";
    ctx.fillStyle = "#26180f";
    ctx.fillRect(34, 30, 11, 11);
    ctx.fillStyle = sealOuter;
    ctx.fillRect(35, 31, 9, 9);
    ctx.fillStyle = sealInner;
    ctx.fillRect(37, 33, 5, 5);
    ctx.fillStyle = "#26180f";
    // Tiny star dot center
    ctx.fillRect(39, 35, 1, 1);
  }

  // 7b. Miniature Studio Crest Collector Emblem in bottom-right title bar corner
  const crestDef = STUDIO_CRESTS.find((c) => c.id === effCrestId) ?? STUDIO_CRESTS[0];
  ctx.fillStyle = crestDef.bg;
  ctx.fillRect(38, 49, 6, 6);
  ctx.fillStyle = crestDef.fg;
  ctx.fillRect(39, 50, 4, 4);
  ctx.fillStyle = crestDef.accent;
  ctx.fillRect(40, 51, 2, 2);

  const url = canvas.toDataURL("image/png");
  if (cache.size > 120) cache.clear();
  cache.set(key, url);
  return url;
}

export function isGoldBoxArt(score?: number | null): boolean {
  return typeof score === "number" && score >= 9;
}
