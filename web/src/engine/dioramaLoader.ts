import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from "pixi.js";
import type { DioramaManifest, StationSpec } from "./types";

export interface LoadedDiorama {
  manifest: DioramaManifest;
  baseSprite: Sprite;
  occluderSprites: Sprite[];
  upgradeSprites: Map<string, Sprite>;
  stationPins: Container;
}

const ICON_COLORS: Record<StationSpec["icon"], number> = {
  code:   0x3b7a75,
  plan:   0xc97b3a,
  coffee: 0x8c5630,
  deck:   0x47778f,
  game:   0xb85334,
};

export async function loadDiorama(
  slug: string,
  onStationClick: (station: StationSpec) => void,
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

  // Load all sliced foreground occluders in parallel
  const occluderSprites = await Promise.all(
    manifest.occluders.map(async (occ) => {
      const tex = await Assets.load<Texture>(`${baseUrl}/${occ.file}`);
      tex.source.scaleMode = "nearest";
      const sp = new Sprite(tex);
      sp.x = occ.x;
      sp.y = occ.y;
      sp.zIndex = occ.zY;
      sp.roundPixels = true;
      return sp;
    }),
  );

  // Load all in-context diff-extracted studio upgrades (hidden until unlocked!)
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
      upgradeSprites.set(u.id, sp);
    }),
  );

  // Crisp minimal Cayden-style 12x11 floating pixel icons over interactive stations
  const stationPins = new Container();
  stationPins.zIndex = 900;
  for (const st of manifest.stations) {
    const pin = new Container();
    pin.x = Math.round(st.x);
    pin.y = Math.round(st.y);
    const bg = new Graphics();
    bg.roundRect(-7, -11, 14, 11, 2)
      .fill({ color: 0xfff8eb, alpha: 0.9 })
      .stroke({ color: 0x3b2618, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 2]).fill({ color: 0x3b2618 });
    const glyph = new Graphics();
    const col = ICON_COLORS[st.icon];
    // Tiny crisp 1px pixel emblem inside badge
    if (st.icon === "code") {
      glyph.rect(-4, -8, 3, 1).rect(-4, -6, 5, 1).rect(-4, -4, 4, 1).fill({ color: col });
    } else if (st.icon === "coffee") {
      glyph.rect(-3, -7, 5, 4).rect(2, -6, 2, 2).fill({ color: col });
    } else if (st.icon === "plan") {
      glyph.rect(-4, -8, 3, 3).rect(1, -8, 3, 3).rect(-1, -4, 3, 2).fill({ color: col });
    } else {
      glyph.circle(0, -6, 2.5).fill({ color: col });
    }
    pin.addChild(bg, glyph);
    pin.eventMode = "static";
    pin.cursor = "pointer";
    pin.hitArea = new Rectangle(-12, -16, 24, 22);
    pin.on("pointerover", () => { pin.scale.set(1.12); });
    pin.on("pointerout", () => { pin.scale.set(1.0); });
    pin.on("pointerdown", (ev) => {
      ev.stopPropagation();
      onStationClick(st);
    });
    stationPins.addChild(pin);
  }

  return { manifest, baseSprite, occluderSprites, upgradeSprites, stationPins };
}
