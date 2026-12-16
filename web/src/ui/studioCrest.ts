/**
 * Pure offline 16x16 Pixel Studio Crest renderer & Founder Wardrobe Palette remapper.
 * Zero external assets, zero runtime AI — exact nearest-neighbor HTML5 Canvas pixel art.
 */

export type FounderOutfitId = "indigo" | "matcha" | "persimmon" | "sakura";
export type StudioCrestId = "lantern" | "wave" | "mikan" | "blade" | "torii" | "matcha";

export interface FounderOutfitDef {
  id: FounderOutfitId;
  name: string;
  swatch: string;
  trim: string;
  shadow: [number, number, number];
  mid: [number, number, number];
  highlight: [number, number, number];
}

export const FOUNDER_OUTFITS: FounderOutfitDef[] = [
  {
    id: "indigo",
    name: "Kamakura Indigo",
    swatch: "#3a5482",
    trim: "#1f2e4d",
    shadow: [31, 41, 61],
    mid: [62, 86, 128],
    highlight: [118, 150, 198],
  },
  {
    id: "matcha",
    name: "Enoden Matcha",
    swatch: "#3d825c",
    trim: "#1d4531",
    shadow: [24, 58, 42],
    mid: [56, 122, 84],
    highlight: [122, 186, 134],
  },
  {
    id: "persimmon",
    name: "Sunset Persimmon",
    swatch: "#c9622e",
    trim: "#6b2b14",
    shadow: [94, 38, 20],
    mid: [192, 88, 42],
    highlight: [242, 154, 86],
  },
  {
    id: "sakura",
    name: "Shonan Sakura",
    swatch: "#c9668f",
    trim: "#6e2948",
    shadow: [96, 40, 66],
    mid: [192, 94, 134],
    highlight: [244, 168, 198],
  },
];

export interface StudioCrestDef {
  id: StudioCrestId;
  icon: string;
  name: string;
  bg: string;
  fg: string;
  accent: string;
}

export const STUDIO_CRESTS: StudioCrestDef[] = [
  { id: "lantern", icon: "🏮", name: "Paper Lantern", bg: "#2d1a14", fg: "#e04b38", accent: "#ffe38c" },
  { id: "wave",    icon: "🌊", name: "Shonan Wave",   bg: "#163547", fg: "#2eb8b0", accent: "#f4fbfa" },
  { id: "mikan",   icon: "🐱", name: "Ginger Mikan",  bg: "#382418", fg: "#e68a39", accent: "#fff1d0" },
  { id: "blade",   icon: "⚔",  name: "Pixel Blade",   bg: "#21263d", fg: "#d6e4f0", accent: "#f2c14e" },
  { id: "torii",   icon: "⛩",  name: "Vermilion Torii", bg: "#291e1a", fg: "#d64231", accent: "#f6e7c8" },
  { id: "matcha",  icon: "🍵", name: "Uji Matcha",    bg: "#261d16", fg: "#63b868", accent: "#dcefd4" },
];

/** Pure RGB pixel predicate & luminance-preserving jacket palette swapper (keeps outlines/skin/hair intact!). */
export function remapFounderJacketRgb(
  r: number,
  g: number,
  b: number,
  outfitId: FounderOutfitId,
): [number, number, number] {
  if (outfitId === "indigo") return [r, g, b];
  // Surgical blue-denim jacket isolation (all skin, hair, cream shirt, and dark cedar outlines have r >= b)
  if (!(b > r + 12 && b > 50 && r < 155)) return [r, g, b];
  const def = FOUNDER_OUTFITS.find((o) => o.id === outfitId);
  if (!def) return [r, g, b];
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const t = Math.max(0, Math.min(1, (lum - 0.14) / 0.48));
  const lerp = (a: number, c: number, u: number) => Math.round(a + (c - a) * u);
  if (t < 0.5) {
    const u = t * 2;
    return [
      lerp(def.shadow[0], def.mid[0], u),
      lerp(def.shadow[1], def.mid[1], u),
      lerp(def.shadow[2], def.mid[2], u),
    ];
  }
  const u = (t - 0.5) * 2;
  return [
    lerp(def.mid[0], def.highlight[0], u),
    lerp(def.mid[1], def.highlight[1], u),
    lerp(def.mid[2], def.highlight[2], u),
  ];
}

// 16x16 pixel crest bitmaps ('.' = bg, '#' = fg, '*' = accent, 'd' = dark outline/cap, 'w' = bright highlight)
const CREST_GRIDS: Record<StudioCrestId, string[]> = {
  lantern: [
    ".......dd.......",
    "......dddd......",
    ".....######.....",
    "....########....",
    "...####**####...",
    "...###****###...",
    "...##**ww**##...",
    "...##**ww**##...",
    "...###****###...",
    "...####**####...",
    "....########....",
    ".....######.....",
    "......dddd......",
    ".......**.......",
    ".......**.......",
    "................",
  ],
  wave: [
    "................",
    "................",
    "......wwww......",
    "....ww****ww....",
    "...w**####**w...",
    "..w*######*w....",
    "..*#####*w......",
    ".*######...ww...",
    ".########ww**w..",
    "##########***##.",
    "###############.",
    "dddd############",
    ".dddddddddddddd.",
    "..****....****..",
    "................",
    "................",
  ],
  mikan: [
    "................",
    "..##........##..",
    "..###......###..",
    "..####....####..",
    "..############..",
    "..############..",
    ".###d######d###.",
    ".##############.",
    ".##**##dd##**##.",
    ".###********###.",
    "..###******###..",
    "...##########...",
    "....########....",
    ".....******.....",
    "................",
    "................",
  ],
  blade: [
    "............ww..",
    "...........w##..",
    "..........w##...",
    ".........w##....",
    "........w##.....",
    ".......w##......",
    "......w##.......",
    ".....w##........",
    "..**w##.........",
    "...***..........",
    "..dd***.........",
    ".dd..**.........",
    ".*..............",
    "................",
    "................",
    "................",
  ],
  torii: [
    "................",
    ".dddddddddddddd.",
    "..############..",
    "....##....##....",
    "..############..",
    "....##....##....",
    "....##....##....",
    "....##....##....",
    "....##....##....",
    "....##....##....",
    "....##....##....",
    "....##....##....",
    "...ddd....ddd...",
    "..************..",
    "................",
    "................",
  ],
  matcha: [
    "......*...*.....",
    ".......*...*....",
    "......*...*.....",
    "................",
    "...##########...",
    "..###******###..",
    "..##********##..",
    "..dddddddddddd..",
    "..dddddddddddd..",
    "...dddddddddd...",
    "...dddddddddd...",
    "....dddddddd....",
    ".....dddddd.....",
    "....********....",
    "................",
    "................",
  ],
};

const crestUrlCache = new Map<StudioCrestId, string>();

export function renderStudioCrestDataUrl(crestId: StudioCrestId): string {
  const cached = crestUrlCache.get(crestId);
  if (cached) return cached;

  const def = STUDIO_CRESTS.find((c) => c.id === crestId) ?? STUDIO_CRESTS[0];
  const grid = CREST_GRIDS[def.id] ?? CREST_GRIDS.lantern;

  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = def.bg;
      ctx.fillRect(0, 0, 16, 16);
      // Warm gold-cedar inner border pixels
      ctx.fillStyle = "#5c3a22";
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);

      for (let y = 0; y < 16; y++) {
        const row = grid[y] || "";
        for (let x = 0; x < 16; x++) {
          const ch = row[x];
          if (!ch || ch === ".") continue;
          ctx.fillStyle =
            ch === "#"
              ? def.fg
              : ch === "*"
              ? def.accent
              : ch === "w"
              ? "#fffdf4"
              : "#221610";
          ctx.fillRect(x, y, 1, 1);
        }
      }
      const url = c.toDataURL("image/png");
      crestUrlCache.set(crestId, url);
      return url;
    }
  }

  // Crisp SVG fallback for headless Node unit tests
  const rects: string[] = [`<rect width="16" height="16" fill="${def.bg}"/>`];
  for (let y = 0; y < 16; y++) {
    const row = grid[y] || "";
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const fill = ch === "#" ? def.fg : ch === "*" ? def.accent : ch === "w" ? "#fffdf4" : "#221610";
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
    }
  }
  const svgUrl =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects.join("")}</svg>`);
  crestUrlCache.set(crestId, svgUrl);
  return svgUrl;
}

const portraitCache = new Map<FounderOutfitId, string>();
let founderPortraitImgPromise: Promise<HTMLImageElement | null> | null = null;

function loadFounderPortraitImage(): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  if (!founderPortraitImgPromise) {
    founderPortraitImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "./sprites/portraits/founder.png";
    });
  }
  return founderPortraitImgPromise;
}

export function getCachedFounderPortraitUrl(outfitId: FounderOutfitId): string {
  if (outfitId === "indigo") return "./sprites/portraits/founder.png";
  return portraitCache.get(outfitId) ?? "./sprites/portraits/founder.png";
}

export async function ensureFounderPortraitUrl(outfitId: FounderOutfitId): Promise<string> {
  if (outfitId === "indigo") return "./sprites/portraits/founder.png";
  const cached = portraitCache.get(outfitId);
  if (cached) return cached;
  const img = await loadFounderPortraitImage();
  if (!img || typeof document === "undefined") return "./sprites/portraits/founder.png";
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || 48;
  c.height = img.naturalHeight || 48;
  const ctx = c.getContext("2d");
  if (!ctx) return "./sprites/portraits/founder.png";
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const [nr, ng, nb] = remapFounderJacketRgb(d[i], d[i + 1], d[i + 2], outfitId);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }
  ctx.putImageData(data, 0, 0);
  const url = c.toDataURL("image/png");
  portraitCache.set(outfitId, url);
  return url;
}
