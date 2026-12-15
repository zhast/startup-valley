import { Assets, Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from "pixi.js";
import { LivingWorldFilter } from "./livingWorldFilter";
import type { DioramaManifest, StationSpec, UpgradeSpec } from "./types";

const ANIMATED_OCCLUDER_RE = /(bamboo|maple|pine|tree|foliage|coffee|stall|banner|noren|lantern)/i;

export interface LoadedDiorama {
  manifest: DioramaManifest;
  baseSprite: Sprite;
  maskSprite: Sprite | null;
  livingFilter: LivingWorldFilter | null;
  occluderSprites: Sprite[];
  upgradeSprites: Map<string, Sprite>;
  stationPins: Container;
  catHitbox: Container | null;
}

const ICON_COLORS: Record<StationSpec["icon"], number> = {
  code:   0x3b7a75,
  plan:   0xc97b3a,
  coffee: 0x8c5630,
  deck:   0x47778f,
  game:   0xb85334,
};

const TOOLTIP_STYLE = new TextStyle({
  fontFamily: '"Courier New", monospace',
  fontSize: 7,
  fontWeight: "bold",
  fill: 0xfff8eb,
});

export async function loadDiorama(
  slug: string,
  onStationClick: (station: StationSpec) => void,
  onUpgradeClick?: (upgrade: UpgradeSpec) => void,
  onCatPet?: () => void,
): Promise<LoadedDiorama> {
  const baseUrl = `./dioramas/${slug}`;
  const resp = await fetch(`${baseUrl}/diorama.json`);
  if (!resp.ok) throw new Error(`Failed loading diorama manifest: ${slug}`);
  const manifest = (await resp.json()) as DioramaManifest;

  const baseTex = await Assets.load<Texture>(`${baseUrl}/${manifest.basePlate}`);
  baseTex.source.scaleMode = "nearest";
  const baseSprite = new Sprite(baseTex);
  baseSprite.x = 0;
  baseSprite.y = 0;
  baseSprite.zIndex = -1000;
  baseSprite.roundPixels = true;
  baseSprite.eventMode = "static";
  baseSprite.cursor = "default";

  // Load 640x360 pixel-exact animation mask (R=foliage/cloth, G=water/foam, B=boats/lanterns)
  let maskSprite: Sprite | null = null;
  let livingFilter: LivingWorldFilter | null = null;
  try {
    const maskTex = await Assets.load<Texture>(`${baseUrl}/anim_mask.png`);
    maskTex.source.scaleMode = "nearest";
    maskSprite = new Sprite(maskTex);
    maskSprite.x = 0;
    maskSprite.y = 0;
    maskSprite.zIndex = -1001;
    maskSprite.renderable = false;
    maskSprite.eventMode = "none";
    livingFilter = new LivingWorldFilter(maskSprite, manifest.width, manifest.height);
    baseSprite.filters = [livingFilter];
  } catch {
    // Graceful fallback if a diorama has no anim_mask.png
  }

  // Foreground occluders are strictly non-interactive so characters & props behind railings remain clickable.
  // Foliage/cloth occluders share the exact LivingWorldFilter instance for 100% seam-free world-UV lockstep!
  const occluderSprites = await Promise.all(
    manifest.occluders.map(async (occ) => {
      const tex = await Assets.load<Texture>(`${baseUrl}/${occ.file}`);
      tex.source.scaleMode = "nearest";
      const sp = new Sprite(tex);
      sp.x = occ.x;
      sp.y = occ.y;
      sp.zIndex = occ.zY;
      sp.roundPixels = true;
      sp.eventMode = "none";
      if (livingFilter && ANIMATED_OCCLUDER_RE.test(occ.id)) {
        sp.filters = [livingFilter];
      }
      return sp;
    }),
  );

  // In-context diff-extracted studio upgrades (hidden until unlocked)
  const upgradeSprites = new Map<string, Sprite>();
  await Promise.all(
    manifest.upgrades.map(async (u) => {
      const tex = await Assets.load<Texture>(`${baseUrl}/${u.file}`);
      tex.source.scaleMode = "nearest";
      const sp = new Sprite(tex);
      sp.x = u.x;
      sp.y = u.y;
      sp.zIndex = u.zY;
      sp.visible = false;
      sp.roundPixels = true;
      if (onUpgradeClick && u.id !== "studio_cat") {
        sp.eventMode = "static";
        sp.cursor = "pointer";
        sp.on("pointerdown", (ev) => {
          if (!sp.visible) return;
          ev.stopPropagation();
          onUpgradeClick(u);
        });
      } else {
        sp.eventMode = "none";
      }
      upgradeSprites.set(u.id, sp);
    }),
  );

  // Dedicated high-priority Mikan the Studio Cat petting hitbox (works reliably on BOTH Tier 1 & Tier 2!)
  let catHitbox: Container | null = null;
  if (manifest.catSpot && onCatPet) {
    const cs = manifest.catSpot;
    catHitbox = new Container();
    catHitbox.x = Math.round(cs.x);
    catHitbox.y = Math.round(cs.y);
    catHitbox.zIndex = 905;
    catHitbox.eventMode = "static";
    catHitbox.cursor = "pointer";
    catHitbox.hitArea = new Rectangle(-4, -4, cs.w + 8, cs.h + 8);
    catHitbox.visible = !cs.requiresUpgrade;

    const tip = new Container();
    const tipTxt = new Text({ text: "Pet Mikan ♥", style: TOOLTIP_STYLE });
    tipTxt.resolution = 2;
    const tw = Math.ceil(tipTxt.width) + 8;
    const tipBg = new Graphics();
    tipBg.roundRect(cs.w / 2 - tw / 2, -13, tw, 11, 2).fill({ color: 0x2b1c12, alpha: 0.94 }).stroke({ color: 0xd45b74, width: 1 });
    tipTxt.x = Math.round(cs.w / 2 - tipTxt.width / 2);
    tipTxt.y = -12;
    tip.addChild(tipBg, tipTxt);
    tip.visible = false;
    catHitbox.addChild(tip);

    catHitbox.on("pointerover", () => {
      if (catHitbox?.visible) tip.visible = true;
    });
    catHitbox.on("pointerout", () => {
      tip.visible = false;
    });
    catHitbox.on("pointerdown", (ev) => {
      if (!catHitbox?.visible) return;
      ev.stopPropagation();
      tip.visible = false;
      onCatPet();
    });
  }

  // Crisp minimal Cayden-style 12x11 floating pixel icons over interactive stations with hover tooltips
  const stationPins = new Container();
  stationPins.zIndex = 910;
  for (const st of manifest.stations) {
    const pin = new Container();
    pin.x = Math.round(st.x);
    pin.y = Math.round(st.y);

    const bg = new Graphics();
    bg.roundRect(-7, -11, 14, 11, 2)
      .fill({ color: 0xfff8eb, alpha: 0.94 })
      .stroke({ color: 0x3b2618, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 2]).fill({ color: 0x3b2618 });

    const glyph = new Graphics();
    const col = ICON_COLORS[st.icon];
    if (st.icon === "code") {
      glyph.rect(-4, -8, 3, 1).rect(-4, -6, 5, 1).rect(-4, -4, 4, 1).fill({ color: col });
    } else if (st.icon === "coffee") {
      glyph.rect(-3, -7, 5, 4).rect(2, -6, 2, 2).fill({ color: col });
    } else if (st.icon === "plan") {
      glyph.rect(-4, -8, 3, 3).rect(1, -8, 3, 3).rect(-1, -4, 3, 2).fill({ color: col });
    } else {
      glyph.circle(0, -6, 2.5).fill({ color: col });
    }

    const tip = new Container();
    const tipTxt = new Text({ text: st.label, style: TOOLTIP_STYLE });
    tipTxt.resolution = 2;
    const tw = Math.ceil(tipTxt.width) + 8;
    const tipBg = new Graphics();
    tipBg.roundRect(-tw / 2, -24, tw, 11, 2).fill({ color: 0x2b1c12, alpha: 0.94 }).stroke({ color: 0xe6a94c, width: 1 });
    tipTxt.x = Math.round(-tipTxt.width / 2);
    tipTxt.y = -23;
    tip.addChild(tipBg, tipTxt);
    tip.visible = false;

    pin.addChild(bg, glyph, tip);
    pin.eventMode = "static";
    pin.cursor = "pointer";
    pin.hitArea = new Rectangle(-14, -18, 28, 26);
    pin.on("pointerover", () => {
      pin.scale.set(1.14);
      tip.visible = true;
    });
    pin.on("pointerout", () => {
      pin.scale.set(1.0);
      tip.visible = false;
    });
    pin.on("pointerdown", (ev) => {
      ev.stopPropagation();
      onStationClick(st);
    });
    stationPins.addChild(pin);
  }

  return { manifest, baseSprite, maskSprite, livingFilter, occluderSprites, upgradeSprites, stationPins, catHitbox };
}
