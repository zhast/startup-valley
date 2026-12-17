import { Container, Graphics, Rectangle, Text, TextStyle } from "pixi.js";
import { CARTRIDGE_SHELLS, getCartridgeDesign } from "../ui/boxArt";
import type { StudioDecorId } from "../ui/storyEngine";
import type { LightingMood } from "./types";

export interface StudioPosterSpec {
  productId?: string;
  topicId: string;
  title: string;
  shellId?: string | null;
  score?: number;
}

const TOPIC_POSTER_PAL: Record<string, { sky: number; accent: number; ground: number }> = {
  gaming:         { sky: 0x2a2042, accent: 0xf7b74a, ground: 0x5c476b },
  fitness:        { sky: 0x3b9bd4, accent: 0xfff0a3, ground: 0x1e7d8a },
  cooking:        { sky: 0x6b3a24, accent: 0xff9342, ground: 0xd99e62 },
  trading:        { sky: 0x568bc7, accent: 0xf5b8cc, ground: 0x4b5c6e },
  crypto:         { sky: 0x1c1238, accent: 0x45f0df, ground: 0xff3b9a },
  study_notes:    { sky: 0x6ea8d9, accent: 0xf5a6c2, ground: 0x739c58 },
  reselling:      { sky: 0x695482, accent: 0xffd25a, ground: 0x997352 },
  sneakers:       { sky: 0x3a6a9c, accent: 0xff6e52, ground: 0x636b75 },
  dating:         { sky: 0xd97398, accent: 0xffe49e, ground: 0x8f3834 },
  sports_betting: { sky: 0x733a28, accent: 0xffd25a, ground: 0xc9a068 },
};

function hexToNum(hex: string, fallback: number): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Renders up to 6 earnable pixel-crisp (640x360 integer-aligned) studio decor items
 * directly inside both `tier1-seaside-studio` and `tier2-studio-loft`, positioned
 * cleanly clear of `StaticBox` control patches so `StaticBox: 0px` stays bit-exact!
 */
export class StudioDecorLayer {
  readonly wallLayer = new Container();
  readonly propLayer = new Container();
  readonly tabletopLayer = new Container();
  private readonly items: Container[] = [];
  private lanternNodes: Array<{ node: Container; glow: Graphics; baseX: number; baseY: number; phase: number }> = [];
  private mikanGlow: Graphics | null = null;
  private placedIds: StudioDecorId[] = [];
  private posters: StudioPosterSpec[] = [];
  private launchDayActive = false;
  private launchPoster: StudioPosterSpec | null = null;
  private verandaLaunchBoxBounds: { x: number; y: number; w: number; h: number } | null = null;
  private tier: 1 | 2 = 1;
  onLaunchCartridgeClick?: (spec: StudioPosterSpec) => void;

  constructor() {
    this.wallLayer.sortableChildren = true;
    this.wallLayer.eventMode = "none";
    this.propLayer.sortableChildren = true;
    this.propLayer.eventMode = "none";
    this.tabletopLayer.sortableChildren = true;
    this.tabletopLayer.eventMode = "passive";
  }

  clear(): void {
    this.wallLayer.removeChildren();
    this.propLayer.removeChildren();
    this.tabletopLayer.removeChildren();
    this.items.forEach((c) => c.destroy({ children: true }));
    this.items.length = 0;
    this.lanternNodes = [];
    this.mikanGlow = null;
    this.verandaLaunchBoxBounds = null;
  }

  getPlacedIds(): StudioDecorId[] {
    return [...this.placedIds];
  }

  isLaunchDayBuntingVisible(): boolean {
    return this.launchDayActive;
  }

  hasVerandaLaunchBox(): boolean {
    return this.launchDayActive && Boolean(this.launchPoster ?? this.posters[0]);
  }

  getVerandaLaunchSpec(): StudioPosterSpec | null {
    if (!this.launchDayActive) return null;
    return this.launchPoster ?? this.posters[0] ?? null;
  }

  getVerandaLaunchBoxBounds(): { x: number; y: number; w: number; h: number } | null {
    return this.verandaLaunchBoxBounds ? { ...this.verandaLaunchBoxBounds } : null;
  }

  sync(
    tier: 1 | 2,
    placedIds: StudioDecorId[],
    posters: StudioPosterSpec[],
    launchDayActive = false,
    launchPoster: StudioPosterSpec | null = null,
  ): void {
    this.tier = tier;
    this.placedIds = [...placedIds];
    this.posters = posters.slice(0, 3);
    this.launchDayActive = launchDayActive;
    this.launchPoster = launchPoster;
    this.rebuild();
  }

  private addWallItem(node: Container, zIndex: number): void {
    node.zIndex = zIndex;
    this.items.push(node);
    this.wallLayer.addChild(node);
  }

  private addPropItem(node: Container, zIndex: number): void {
    node.zIndex = zIndex;
    this.items.push(node);
    this.propLayer.addChild(node);
  }

  private addTabletopItem(node: Container, zIndex: number): void {
    node.zIndex = zIndex;
    this.items.push(node);
    this.tabletopLayer.addChild(node);
  }

  private rebuild(): void {
    this.clear();
    const set = new Set<StudioDecorId>(this.placedIds);
    const isT2 = this.tier === 2;

    // 1. WALL OF FAME MINI POSTERS (dynamically painted from YOUR actual shipped games!)
    if (set.has("wall_posters") && this.posters.length > 0) {
      // Tier 1: upper-right plaster wall above corkboard (clear of StaticBox 452..494, 62..86!)
      // Tier 2: upper-center gallery wall above dev desks (clear of StaticBox 560..600, 108..128!)
      const slots: Array<[number, number]> = isT2
        ? [[420, 42], [436, 50], [452, 58]]
        : [[540, 84], [557, 93], [574, 102]];

      const wallNode = new Container();
      const g = new Graphics();
      this.posters.slice(0, 3).forEach((spec, idx) => {
        const [px, py] = slots[idx];
        const pal = TOPIC_POSTER_PAL[spec.topicId] ?? TOPIC_POSTER_PAL.gaming;
        const saved = spec.productId ? getCartridgeDesign(spec.productId) : null;
        const shell = CARTRIDGE_SHELLS.find((s) => s.id === (spec.shellId || saved?.shellId)) ?? CARTRIDGE_SHELLS[0];
        const shellCol = hexToNum(shell.frame, 0xb82e36);
        const isGold = Number(spec.score ?? 0) >= 9;

        // Crisp 12x15 framed mini pixel poster with warm 1px cedar drop shadow
        g.rect(px + 1, py + 1, 12, 15).fill({ color: 0x3b2213, alpha: 0.48 });
        g.rect(px + 2, py + 2, 11, 14).fill({ color: 0x26150b, alpha: 0.22 });
        g.rect(px, py, 12, 15).fill({ color: isGold ? 0xd9a132 : 0x4c2d1b });
        g.rect(px + 1, py + 1, 10, 13).fill({ color: 0xf7ecd4 });
        // Cartridge shell top accent header strip
        g.rect(px + 2, py + 2, 8, 2).fill({ color: shellCol });
        // Theme sky & ground artwork
        g.rect(px + 2, py + 4, 8, 5).fill({ color: pal.sky });
        g.rect(px + 2, py + 9, 8, 3).fill({ color: pal.ground });
        // Tiny iconic center motif pixel cluster (sword / wave / lantern / star)
        g.rect(px + 5, py + 5, 2, 3).fill({ color: pal.accent });
        g.rect(px + 4, py + 6, 4, 1).fill({ color: 0xfff8e6 });
        // Mini title rule line
        g.rect(px + 3, py + 12, 6, 1).fill({ color: 0x3b2517 });
        // Gold-Seal 9-10 hit: crisp golden corner star pixel gleam!
        if (isGold) {
          g.rect(px + 9, py, 3, 3).fill({ color: 0xf7c948 });
          g.rect(px + 10, py + 1, 1, 1).fill({ color: 0xfffef5 });
          g.rect(px + 10, py - 1, 1, 1).fill({ color: 0xffe88c });
          g.rect(px + 12, py + 1, 1, 1).fill({ color: 0xffe88c });
        }
      });
      wallNode.addChild(g);
      this.addWallItem(wallNode, isT2 ? 64 : 108);
    }

    // 2. INDOOR PAPER LANTERN GARLAND (draped along main studio timber beam)
    if (set.has("lantern_garland")) {
      const startPt: [number, number] = isT2 ? [276, 94] : [334, 68];
      const endPt: [number, number] = isT2 ? [392, 36] : [434, 20];
      const count = isT2 ? 5 : 4;

      const cord = new Graphics();
      cord.moveTo(startPt[0], startPt[1]);
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const cx = Math.round(startPt[0] + (endPt[0] - startPt[0]) * t);
        const sag = Math.round(Math.sin(t * Math.PI) * 5);
        const cy = Math.round(startPt[1] + (endPt[1] - startPt[1]) * t + sag);
        cord.lineTo(cx, cy);
      }
      cord.stroke({ color: 0x3b2416, width: 1, alpha: 0.9 });
      const garlandRoot = new Container();
      garlandRoot.addChild(cord);

      const colors = [0xffe08a, 0xf27d63, 0xffd278, 0xf5a3b5, 0xffe08a];
      for (let i = 0; i < count; i++) {
        const t = (i + 1) / (count + 1);
        const lx = Math.round(startPt[0] + (endPt[0] - startPt[0]) * t);
        const sag = Math.round(Math.sin(t * Math.PI) * 5);
        const ly = Math.round(startPt[1] + (endPt[1] - startPt[1]) * t + sag);

        const lNode = new Container();
        lNode.x = lx;
        lNode.y = ly;

        const glow = new Graphics();
        glow.circle(0, 5, 11).fill({ color: 0xffb347, alpha: 0.16 });
        glow.circle(0, 5, 6).fill({ color: 0xffe296, alpha: 0.24 });

        const lamp = new Graphics();
        const col = colors[i % colors.length];
        lamp.rect(0, 0, 1, 2).fill({ color: 0x3b2416 }); // hanging string
        lamp.rect(-2, 2, 5, 1).fill({ color: 0x3b2416 }); // top cap
        lamp.rect(-2, 3, 5, 4).fill({ color: col });      // paper body
        lamp.rect(-1, 4, 3, 2).fill({ color: 0xfff9e6 }); // inner candle core
        lamp.rect(-2, 7, 5, 1).fill({ color: 0x3b2416 }); // bottom cap
        lamp.rect(0, 8, 1, 2).fill({ color: 0xc94132 });  // tiny crimson tassel

        lNode.addChild(glow, lamp);
        garlandRoot.addChild(lNode);
        this.lanternNodes.push({ node: lNode, glow, baseX: lx, baseY: ly, phase: i * 1.15 });
      }
      this.addWallItem(garlandRoot, 140);
    }

    // 3. SAKURA & SEA-GLASS DESK BONSAI (delicate tabletop pixel bonsai)
    if (set.has("desk_bonsai")) {
      const [bx, by] = isT2 ? [392, 162] : [496, 183];
      const node = new Container();
      const g = new Graphics();
      // Sea-glass glazed shallow ceramic pot
      g.rect(bx - 4, by + 3, 9, 2).fill({ color: 0x261810, alpha: 0.28 });
      g.rect(bx - 4, by, 9, 4).fill({ color: 0x2e7d78 });
      g.rect(bx - 3, by + 1, 7, 2).fill({ color: 0x55b8ae });
      g.rect(bx - 3, by, 7, 1).fill({ color: 0x9ef0e4 });
      // Gnarled miniature cedar trunk
      g.rect(bx, by - 4, 2, 4).fill({ color: 0x5c361e });
      g.rect(bx - 2, by - 5, 3, 2).fill({ color: 0x6e4326 });
      g.rect(bx + 1, by - 6, 3, 2).fill({ color: 0x5c361e });
      // Blossom sakura pink + moss foliage crown
      g.rect(bx - 5, by - 9, 5, 4).fill({ color: 0xeb84a6 });
      g.rect(bx - 4, by - 10, 4, 3).fill({ color: 0xffb8cf });
      g.rect(bx, by - 11, 6, 5).fill({ color: 0xeb84a6 });
      g.rect(bx + 1, by - 12, 4, 3).fill({ color: 0xffd2e0 });
      g.rect(bx - 2, by - 7, 4, 2).fill({ color: 0x4e8c4b });
      node.addChild(g);
      this.addPropItem(node, isT2 ? 176 : 196);
    }

    // 4. ENODEN TRAM & MINI GOLDEN TROPHY DISPLAY
    if (set.has("enoden_tram")) {
      const [ex, ey] = isT2 ? [450, 134] : [532, 174];
      const node = new Container();
      const g = new Graphics();
      // Wooden display plinth
      g.rect(ex - 9, ey + 2, 18, 2).fill({ color: 0x3b2214 });
      // Iconic Enoden Tram (cream top + Kamakura forest-green lower body + gold stripe)
      g.rect(ex - 8, ey - 4, 12, 6).fill({ color: 0x206141 });
      g.rect(ex - 8, ey - 4, 12, 3).fill({ color: 0xf6eed4 });
      g.rect(ex - 8, ey - 1, 12, 1).fill({ color: 0xe8b938 });
      // Tram roof + pantograph + tiny windows
      g.rect(ex - 7, ey - 5, 10, 1).fill({ color: 0x5c666e });
      g.rect(ex - 3, ey - 7, 2, 2).fill({ color: 0x3b444c });
      g.rect(ex - 6, ey - 3, 2, 2).rect(ex - 3, ey - 3, 2, 2).rect(ex, ey - 3, 2, 2).fill({ color: 0x6ec3e8 });
      // Mini Golden Cartridge Trophy right beside the tram!
      g.rect(ex + 5, ey, 4, 2).fill({ color: 0x52311b });
      g.rect(ex + 6, ey - 4, 2, 4).fill({ color: 0xf7c948 });
      g.rect(ex + 5, ey - 5, 4, 2).fill({ color: 0xffe484 });
      node.addChild(g);
      this.addPropItem(node, isT2 ? 148 : 198);
    }

    // 5. KITSUNE FRIENDLY RIVAL PENNANT (crimson & gold coastal banner)
    if (set.has("kitsune_pennant")) {
      const [kx, ky] = isT2 ? [232, 112] : [296, 102];
      const node = new Container();
      const g = new Graphics();
      // Cedar crossbar & wall pin
      g.rect(kx - 1, ky - 1, 11, 2).fill({ color: 0x4c2d1b });
      g.rect(kx + 4, ky - 2, 1, 1).fill({ color: 0xf5c84c });
      // Stitched crimson pennant tapering cleanly into a V-tail
      g.rect(kx, ky + 1, 9, 7).fill({ color: 0xa82828 });
      g.rect(kx + 1, ky + 8, 7, 3).fill({ color: 0xa82828 });
      g.rect(kx + 2, ky + 11, 5, 2).fill({ color: 0xa82828 });
      g.rect(kx + 4, ky + 13, 1, 1).fill({ color: 0xe8b938 });
      // Gold trim & tiny pixel kitsune fox-mask emblem
      g.rect(kx + 1, ky + 2, 7, 1).fill({ color: 0xf5c84c });
      g.rect(kx + 2, ky + 4, 1, 1).rect(kx + 6, ky + 4, 1, 1).fill({ color: 0xfff5dc }); // fox ears
      g.rect(kx + 2, ky + 5, 5, 3).fill({ color: 0xfff5dc }); // fox mask
      g.rect(kx + 3, ky + 6, 1, 1).rect(kx + 5, ky + 6, 1, 1).fill({ color: 0xa82828 }); // eyes
      g.rect(kx + 4, ky + 8, 1, 1).fill({ color: 0x2b1c12 });
      node.addChild(g);
      this.addWallItem(node, isT2 ? 120 : 112);
    }

    // 6. HEARTH TEA LANTERN FOR MIKAN (warm shoji floor lantern beside Mikan's cushion!)
    if (set.has("mikan_lantern")) {
      // Tier 1: open cedar floor nook right beside Mikan's zabuton cushion (clear of shoji_right_02 & coffee_island_00)
      const [mx, my] = isT2 ? [524, 198] : [455, 206];
      const node = new Container();
      const glow = new Graphics();
      glow.circle(mx + 3, my + 2, 16).fill({ color: 0xffa838, alpha: 0.16 });
      glow.circle(mx + 3, my + 2, 9).fill({ color: 0xffdc82, alpha: 0.25 });
      this.mikanGlow = glow;

      const g = new Graphics();
      g.rect(mx - 1, my + 7, 9, 2).fill({ color: 0x261810, alpha: 0.30 });
      // Cedar corner frame
      g.rect(mx, my - 4, 7, 11).fill({ color: 0x4c2d1b });
      // Warm glowing washi paper panes
      g.rect(mx + 1, my - 3, 5, 9).fill({ color: 0xffdf85 });
      g.rect(mx + 2, my - 2, 3, 6).fill({ color: 0xfff6d6 });
      // Horizontal cedar lattice bar + top finial
      g.rect(mx + 1, my + 1, 5, 1).fill({ color: 0x5c361e });
      g.rect(mx + 1, my - 5, 5, 1).fill({ color: 0x3b2214 });
      node.addChild(glow, g);
      this.addPropItem(node, isT2 ? 210 : 230);
    }

    // 7. LAUNCH DAY CELEBRATION BUNTING (draped cleanly along open shoji doorway lintel when a game is actively selling!)
    if (this.launchDayActive) {
      // Exact 2:1 isometric lintel across the open shoji doorway (strictly clear of StaticBox!)
      // Tier 1: [324, 134] -> [412, 178] (open doorway between left & right shoji panels)
      // Tier 2: [296, 152] -> [368, 188] (open loft veranda doorway)
      const [sx, sy] = isT2 ? [296, 152] : [324, 134];
      const [ex, ey] = isT2 ? [368, 188] : [412, 178];
      const node = new Container();
      const g = new Graphics();

      // Twine cord with gentle isometric catenary sag (exact integer virtual pixels)
      for (let step = 0; step <= 28; step++) {
        const t = step / 28;
        const bx = Math.round(sx + (ex - sx) * t);
        const sag = Math.round(Math.sin(t * Math.PI) * 5);
        const by = Math.round(sy + (ey - sy) * t + sag);
        g.rect(bx, by, 1, 1).fill({ color: 0x3b2314, alpha: 0.94 });
      }

      // 7 festive pixel triangular pennants in coastal coral, gold, jade, and indigo
      const flagColors = [0xd94b3d, 0xf2be42, 0x2f8c83, 0x4368a6, 0xf27d63, 0xf2be42, 0x2f8c83];
      for (let i = 0; i < flagColors.length; i++) {
        const t = (i + 0.75) / (flagColors.length + 0.5);
        const fx = Math.round(sx + (ex - sx) * t);
        const sag = Math.round(Math.sin(t * Math.PI) * 5);
        const fy = Math.round(sy + (ey - sy) * t + sag + 1);
        const col = flagColors[i];
        // Crisp 5px-wide downward triangular pixel pennant + bright gold tip
        g.rect(fx - 2, fy, 5, 1).fill({ color: col, alpha: 0.98 });
        g.rect(fx - 1, fy + 1, 3, 2).fill({ color: col, alpha: 0.98 });
        g.rect(fx, fy + 3, 1, 1).fill({ color: 0xfff3c4, alpha: 0.98 });
        g.rect(fx - 2, fy + 1, 1, 1).fill({ color: 0x2c1910, alpha: 0.35 });
      }
      node.addChild(g);
      this.addPropItem(node, isT2 ? 225 : 238);

      // 7b. VERANDA LAUNCH CARTRIDGE DISPLAY EASEL (your actual boxed game displayed on the tea table during Launch Week!)
      const activeSpec = this.launchPoster ?? this.posters[0] ?? null;
      if (activeSpec) {
        // Tier 1: squarely on the sunlit veranda tea table beside the teapot (centered in 1280x720 & 390x844; >180px from StaticBox)
        // Tier 2: loft veranda coffee table (>300px from StaticBox)
        const [bx, by] = isT2 ? [252, 222] : [288, 232];
        const pal = TOPIC_POSTER_PAL[activeSpec.topicId] ?? TOPIC_POSTER_PAL.gaming;
        const saved = activeSpec.productId ? getCartridgeDesign(activeSpec.productId) : null;
        const shell = CARTRIDGE_SHELLS.find((s) => s.id === (activeSpec.shellId || saved?.shellId)) ?? CARTRIDGE_SHELLS[0];
        const shellCol = hexToNum(shell.frame, 0xb82e36);
        const isGold = Number(activeSpec.score ?? 0) >= 9;

        const boxNode = new Container();
        const bg = new Graphics();
        // Soft tabletop shadow + mini cedar easel feet
        bg.rect(bx - 1, by + 12, 13, 2).fill({ color: 0x26150b, alpha: 0.44 });
        bg.rect(bx + 1, by + 11, 2, 2).rect(bx + 8, by + 11, 2, 2).fill({ color: 0x4c2d1b });
        // Crisp 11x13 boxed cartridge standing proudly on the easel
        bg.rect(bx, by, 11, 12).fill({ color: isGold ? 0xd9a132 : 0x3b2214 });
        bg.rect(bx + 1, by + 1, 9, 10).fill({ color: 0xf7ecd4 });
        // Cartridge shell top accent header strip
        bg.rect(bx + 2, by + 2, 7, 2).fill({ color: shellCol });
        // Dynamic Theme artwork (sky + ground + crisp center pixel motif)
        bg.rect(bx + 2, by + 4, 7, 4).fill({ color: pal.sky });
        bg.rect(bx + 2, by + 8, 7, 2).fill({ color: pal.ground });
        bg.rect(bx + 4, by + 5, 3, 2).fill({ color: pal.accent });
        bg.rect(bx + 5, by + 5, 1, 1).fill({ color: 0xfffdf2 });
        // Golden launch gleam pixel at top-right corner
        bg.rect(bx + 9, by - 1, 2, 2).fill({ color: 0xffe484 });
        bg.rect(bx + 10, by - 2, 1, 1).fill({ color: 0xfffef5 });
        boxNode.addChild(bg);

        // Hover-only tooltip (invisible by default — zero persistent badge or highlight!)
        const shortLabel = activeSpec.title.length > 20 ? `${activeSpec.title.slice(0, 19)}…` : activeSpec.title;
        const hoverTip = new Container();
        hoverTip.eventMode = "none";
        hoverTip.visible = false;
        const tipTxt = new Text({
          text: `▶ Play "${shortLabel}"`,
          style: new TextStyle({
            fontFamily: '"Courier New", monospace',
            fontSize: 7,
            fontWeight: "bold",
            fill: 0xfff7e6,
          }),
        });
        tipTxt.resolution = 2;
        const tw = Math.ceil(tipTxt.width) + 8;
        const th = 12;
        const tipBg = new Graphics();
        tipBg.roundRect(-tw / 2, -th, tw, th, 3).fill({ color: 0x3b2214, alpha: 0.94 }).stroke({ color: 0xffe08a, width: 1 });
        tipTxt.x = Math.round(-tipTxt.width / 2);
        tipTxt.y = -th + 2;
        hoverTip.addChild(tipBg, tipTxt);
        hoverTip.x = Math.round(bx + 5);
        hoverTip.y = by - 5;
        boxNode.addChild(hoverTip);

        // Interactive hit region strictly around the veranda boxed cartridge (4px clear of seaside-deck pin at x=267..281)
        const hitX = bx - 3;
        const hitY = by - 3;
        const hitW = 17;
        const hitH = 19;
        this.verandaLaunchBoxBounds = { x: hitX, y: hitY, w: hitW, h: hitH };
        boxNode.eventMode = "static";
        boxNode.cursor = "pointer";
        boxNode.hitArea = new Rectangle(hitX, hitY, hitW, hitH);
        boxNode.on("pointerover", () => { hoverTip.visible = true; });
        boxNode.on("pointerout", () => { hoverTip.visible = false; });
        boxNode.on("pointerdown", (e) => { e.stopPropagation(); });
        boxNode.on("pointertap", (e) => {
          e.stopPropagation();
          hoverTip.visible = false;
          this.onLaunchCartridgeClick?.(activeSpec);
        });

        this.addTabletopItem(boxNode, 10);
      }
    }
  }

  update(elapsedSec: number, mood: LightingMood, calmMotion: boolean): void {
    const duskBoost = mood === "dusk" ? 1.35 : mood === "golden" ? 1.15 : 0.72;
    for (const ln of this.lanternNodes) {
      const sway = calmMotion ? 0 : Math.round(Math.sin(elapsedSec * 1.9 + ln.phase) * 1.0);
      ln.node.x = ln.baseX + sway;
      ln.glow.alpha = Math.min(1, duskBoost * (0.88 + Math.sin(elapsedSec * 2.5 + ln.phase) * 0.12));
    }
    if (this.mikanGlow) {
      this.mikanGlow.alpha = Math.min(1, duskBoost * (0.9 + Math.sin(elapsedSec * 2.1) * 0.1));
    }
  }
}
