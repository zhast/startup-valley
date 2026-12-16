import { Assets, Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from "pixi.js";
import { LivingWorldFilter } from "./livingWorldFilter";
import type { WorldNextActionCue, WorldNextActionTone } from "./sceneDirector";
import type { DioramaManifest, StationSpec, UpgradeSpec } from "./types";

const ANIMATED_OCCLUDER_RE = /(bamboo|maple|pine|tree|foliage|coffee|stall|banner|noren|lantern)/i;

export interface StationPinHandle {
  station: StationSpec;
  pin: Container;
  setBeacon(cue: WorldNextActionCue | null): void;
  setBeaconBobOffset(dy: number): void;
  setViewportXBounds(minX: number, maxX: number): void;
  setProximityVisible(visible: boolean): void;
  hasBeacon(): boolean;
}

export interface LoadedDiorama {
  manifest: DioramaManifest;
  baseSprite: Sprite;
  maskSprite: Sprite | null;
  livingFilter: LivingWorldFilter | null;
  occluderSprites: Sprite[];
  upgradeSprites: Map<string, Sprite>;
  stationPins: Container;
  stationHandles: Map<string, StationPinHandle>;
  catHitbox: Container | null;
}

const BEACON_PALETTES: Record<
  WorldNextActionTone,
  { fill: number; stroke: number; text: number; dot: number }
> = {
  amber:  { fill: 0xfff5db, stroke: 0xc97b1e, text: 0x2b180b, dot: 0xe89928 },
  great:  { fill: 0xe3f7e7, stroke: 0x2a7d43, text: 0x154422, dot: 0x38a156 },
  danger: { fill: 0xffebe6, stroke: 0xb8372c, text: 0x6e1713, dot: 0xd94538 },
  teal:   { fill: 0xeaf7f5, stroke: 0x2a6964, text: 0x173e3b, dot: 0x358c85 },
};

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

  // Crisp minimal floating pixel icons over interactive stations with clamped hover/proximity labels
  // and a diegetic single-station Next-Action Beacon for Stardew-style world-first discovery.
  const stationPins = new Container();
  stationPins.zIndex = 910;
  const stationHandles = new Map<string, StationPinHandle>();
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

    const clampShiftX = (width: number): number => {
      const half = width / 2;
      const minX = 8 + half;
      const maxX = manifest.width - 8 - half;
      const clampedCenter = Math.max(minX, Math.min(maxX, pin.x));
      return Math.round(clampedCenter - pin.x);
    };

    const tip = new Container();
    const tipTxt = new Text({ text: st.label, style: TOOLTIP_STYLE });
    tipTxt.resolution = 2;
    const tw = Math.ceil(tipTxt.width) + 8;
    const tipShift = clampShiftX(tw);
    const tipBg = new Graphics();
    tipBg
      .roundRect(tipShift - tw / 2, -25, tw, 11, 2)
      .fill({ color: 0x2b1c12, alpha: 0.94 })
      .stroke({ color: 0xe6a94c, width: 1 });
    tipTxt.x = Math.round(tipShift - tipTxt.width / 2);
    tipTxt.y = -24;
    tip.addChild(tipBg, tipTxt);
    tip.visible = false;

    // Walk-up proximity label ("Station [E]") shown when Founder stands nearby (great for keyboard & touch)
    const proxTip = new Container();
    const proxTxt = new Text({ text: `${st.label} [E]`, style: TOOLTIP_STYLE });
    proxTxt.resolution = 2;
    const pw = Math.ceil(proxTxt.width) + 8;
    const proxShift = clampShiftX(pw);
    const proxBg = new Graphics();
    proxBg
      .roundRect(proxShift - pw / 2, -25, pw, 11, 2)
      .fill({ color: 0x264b48, alpha: 0.95 })
      .stroke({ color: 0xf0c26b, width: 1 });
    proxTxt.x = Math.round(proxShift - proxTxt.width / 2);
    proxTxt.y = -24;
    proxTip.addChild(proxBg, proxTxt);
    proxTip.visible = false;

    // Interactive station pin icon (sibling of beaconLayer so parent `pin` never blocks subtree hit-testing!)
    const pinIcon = new Container();
    pinIcon.addChild(bg, glyph);
    pinIcon.eventMode = "static";
    pinIcon.cursor = "pointer";
    pinIcon.hitArea = new Rectangle(-12, -13, 24, 18);

    // Diegetic single-station Next-Action Beacon pill (dedicated interactive hit region for mouse & touch!)
    const beaconLayer = new Container();
    beaconLayer.visible = false;
    beaconLayer.eventMode = "none";
    beaconLayer.cursor = "pointer";

    let hovered = false;
    let proximityOn = false;
    let activeCue: WorldNextActionCue | null = null;
    let activeBeaconWidth = 0;
    let activeBeaconBaseShift = 0;
    let viewMinX = 8;
    let viewMaxX = manifest.width - 8;
    const beaconBaseY = -14;

    beaconLayer.on("pointerover", () => {
      if (activeCue) beaconLayer.scale.set(1.05);
    });
    beaconLayer.on("pointerout", () => {
      beaconLayer.scale.set(1.0);
    });
    beaconLayer.on("pointerdown", (ev) => {
      if (!activeCue) return;
      ev.stopPropagation();
      onStationClick(st);
    });

    const computeViewportOffset = (width: number, baseShift: number): number => {
      if (width <= 0) return 0;
      const onScreen = pin.x >= viewMinX - 14 && pin.x <= viewMaxX + 14;
      const boundMin = onScreen ? Math.max(8, viewMinX + 5) : 8;
      const boundMax = onScreen ? Math.min(manifest.width - 8, viewMaxX - 5) : manifest.width - 8;
      const half = width / 2;
      const targetCenter =
        boundMax - boundMin >= width
          ? Math.max(boundMin + half, Math.min(boundMax - half, pin.x))
          : (boundMin + boundMax) / 2;
      return Math.round(targetCenter - pin.x) - baseShift;
    };

    const applyBeaconViewportShift = (): void => {
      beaconLayer.x = activeCue && activeBeaconWidth > 0 ? computeViewportOffset(activeBeaconWidth, activeBeaconBaseShift) : 0;
      tip.x = computeViewportOffset(tw, tipShift);
      proxTip.x = computeViewportOffset(pw, proxShift);
    };

    const syncLabelVisibility = (): void => {
      const hasBeacon = activeCue !== null;
      beaconLayer.visible = hasBeacon;
      beaconLayer.eventMode = hasBeacon ? "static" : "none";
      if (!hasBeacon) {
        beaconLayer.scale.set(1.0);
        beaconLayer.hitArea = null;
      }
      if (hasBeacon) {
        tip.visible = false;
        proxTip.visible = false;
      } else {
        tip.visible = hovered;
        proxTip.visible = !hovered && proximityOn;
      }
    };

    const setBeacon = (cue: WorldNextActionCue | null): void => {
      if (
        activeCue?.label === cue?.label &&
        activeCue?.tone === cue?.tone &&
        activeCue?.intent === cue?.intent &&
        Boolean(activeCue?.optional) === Boolean(cue?.optional)
      ) {
        syncLabelVisibility();
        return;
      }
      activeCue = cue ? { ...cue } : null;
      activeBeaconWidth = 0;
      activeBeaconBaseShift = 0;
      beaconLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
      beaconLayer.x = 0;
      beaconLayer.y = beaconBaseY;
      beaconLayer.scale.set(1.0);
      beaconLayer.hitArea = null;

      if (activeCue) {
        const pal = BEACON_PALETTES[activeCue.tone];
        const bTxt = new Text({
          text: activeCue.label,
          style: new TextStyle({
            fontFamily: '"Courier New", monospace',
            fontSize: 7,
            fontWeight: "bold",
            fill: pal.text,
          }),
        });
        bTxt.resolution = 2;
        const bw = Math.ceil(bTxt.width) + 14;
        const bh = 12;
        const shift = clampShiftX(bw);
        activeBeaconWidth = bw;
        activeBeaconBaseShift = shift;
        const boxLeft = Math.round(shift - bw / 2);
        const boxTop = -bh;

        const bBg = new Graphics();
        bBg
          .roundRect(boxLeft, boxTop, bw, bh, 3)
          .fill({ color: pal.fill, alpha: activeCue.optional ? 0.9 : 0.97 })
          .stroke({ color: pal.stroke, width: 1 });
        // Solid 3x3 pixel gem for core studio actions; open hollow 3x3 ring for optional cozy invitations
        if (activeCue.optional) {
          bBg
            .rect(boxLeft + 4, boxTop + 4, 3, 1)
            .rect(boxLeft + 4, boxTop + 6, 3, 1)
            .rect(boxLeft + 4, boxTop + 5, 1, 1)
            .rect(boxLeft + 6, boxTop + 5, 1, 1)
            .fill({ color: pal.dot });
        } else {
          bBg.rect(boxLeft + 4, boxTop + 4, 3, 3).fill({ color: pal.dot });
        }

        bTxt.x = boxLeft + 9;
        bTxt.y = boxTop + 2;
        beaconLayer.addChild(bBg, bTxt);
        beaconLayer.hitArea = new Rectangle(boxLeft - 2, boxTop - 2, bw + 4, bh + 4);
        applyBeaconViewportShift();
      }

      syncLabelVisibility();
    };

    tip.eventMode = "none";
    proxTip.eventMode = "none";
    pin.eventMode = "passive";
    pin.addChild(pinIcon, tip, proxTip, beaconLayer);
    pinIcon.on("pointerover", () => {
      hovered = true;
      pinIcon.scale.set(1.12);
      syncLabelVisibility();
    });
    pinIcon.on("pointerout", () => {
      hovered = false;
      pinIcon.scale.set(1.0);
      syncLabelVisibility();
    });
    pinIcon.on("pointerdown", (ev) => {
      ev.stopPropagation();
      onStationClick(st);
    });
    stationPins.addChild(pin);

    stationHandles.set(st.id, {
      station: st,
      pin,
      setBeacon,
      setBeaconBobOffset: (dy: number) => {
        if (activeCue) beaconLayer.y = beaconBaseY + Math.round(dy);
      },
      setViewportXBounds: (minX: number, maxX: number) => {
        if (Math.abs(viewMinX - minX) < 1 && Math.abs(viewMaxX - maxX) < 1) return;
        viewMinX = minX;
        viewMaxX = maxX;
        applyBeaconViewportShift();
      },
      setProximityVisible: (visible: boolean) => {
        if (proximityOn === visible) return;
        proximityOn = visible;
        syncLabelVisibility();
      },
      hasBeacon: () => activeCue !== null,
    });
  }

  return { manifest, baseSprite, maskSprite, livingFilter, occluderSprites, upgradeSprites, stationPins, stationHandles, catHitbox };
}
