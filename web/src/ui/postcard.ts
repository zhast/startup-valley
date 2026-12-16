import type { FestivalAtmosphereId, SceneId, SeasonId } from "../engine/types";
import { renderBoxArtDataUrl } from "./boxArt";
import { SEASONAL_SEALS } from "./storyEngine";
import { renderStudioCrestDataUrl, type StudioCrestId } from "./studioCrest";

export interface PostcardMetaInput {
  studioName: string;
  season: SeasonId;
  year: number;
  day: number;
  scene: SceneId;
  tier: 1 | 2;
  motto: string;
  festivalAtmosphere?: FestivalAtmosphereId;
  earnedSeasonalSeals?: SeasonId[];
  studioCrest?: StudioCrestId;
  topGame?: {
    id?: string;
    title: string;
    topicId: string;
    typeId: string;
    score?: number;
    shellId?: string | null;
    stickerId?: string | null;
  } | null;
}

export interface FormattedPostcardStamp {
  headerLine: string;
  subLine: string;
  postmarkLine: string;
  locationName: string;
  filename: string;
}

const SEASON_LABEL: Record<SeasonId, string> = {
  spring: "SPRING",
  summer: "SUMMER",
  fall: "AUTUMN",
  winter: "WINTER",
};

const FESTIVAL_TAG: Record<FestivalAtmosphereId, string> = {
  none: "",
  sakura_night: " · SAKURA NIGHT",
  summer_fireworks: " · HANABI FIREWORKS",
  tsukimi_moon: " · TSUKIMI HARVEST MOON",
  winter_lanterns: " · SNOW LANTERNS",
};

export function formatPostcardStampMeta(input: PostcardMetaInput): FormattedPostcardStamp {
  const studio = (input.studioName || "Kamakura Lantern Works").trim();
  const locationName =
    input.scene === "town"
      ? "Kamakura Coastal Lane"
      : input.scene === "shrine"
      ? "Bamboo Hill Shrine"
      : input.scene === "expo"
      ? "Enoshima Lantern Pier"
      : input.tier === 2
      ? "Two-Tier Ocean Loft"
      : "Kamakura Seaside Studio";
  const fest = FESTIVAL_TAG[input.festivalAtmosphere ?? "none"] ?? "";
  const seasonTxt = SEASON_LABEL[input.season] ?? "SPRING";
  const headerLine = `${studio.toUpperCase()} — ${locationName.toUpperCase()}`;
  const subLine = `${seasonTxt} · YEAR ${Math.max(1, input.year)} · DAY ${Math.max(1, input.day)}${fest}`;
  const postmarkLine = `KAMAKURA BAY · Y${Math.max(1, input.year)}`;
  const slug = studio.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kamakura-studio";
  const filename = `${slug}-y${Math.max(1, input.year)}-d${Math.max(1, input.day)}-postcard.png`;
  return { headerLine, subLine, postmarkLine, locationName, filename };
}

/**
 * Composites the live 640x360 PixiJS canvas (upscaled 2x crisp nearest-neighbor -> 1280x720)
 * inside a warm-parchment Kamakura Seaside Postcard frame with Studio Name, Season/Year/Location,
 * Studio Motto, Kamakura Wave Postmark Seal, and corner Pixel Box-Art Postage Stamp!
 */
export async function renderKamakuraPostcardDataUrl(
  sourceCanvas: HTMLCanvasElement,
  input: PostcardMetaInput,
): Promise<{ dataUrl: string; meta: FormattedPostcardStamp }> {
  const meta = formatPostcardStampMeta(input);
  const W = 1344;
  const H = 860;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // 1. Warm cedar outer trim + cream washi postcard stock
  ctx.fillStyle = "#4d2d1b";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#faf1de";
  ctx.fillRect(8, 8, W - 16, H - 16);
  ctx.strokeStyle = "#cfb489";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // 2. Crisp 2x nearest-neighbor live 1280x720 diorama photograph
  const imgX = 32;
  const imgY = 26;
  const imgW = 1280;
  const imgH = 720;
  ctx.fillStyle = "#261810";
  ctx.fillRect(imgX - 3, imgY - 3, imgW + 6, imgH + 6);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, imgX, imgY, imgW, imgH);

  // 3. Postcard bottom caption strip + crisp 32x32 Pixel Studio Crest emblem!
  const capY = imgY + imgH + 16;
  const crestUrl = renderStudioCrestDataUrl(input.studioCrest ?? "lantern");
  await new Promise<void>((resolve) => {
    const cImg = new Image();
    cImg.onload = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#4d2d1b";
      ctx.fillRect(34, capY + 8, 36, 36);
      ctx.drawImage(cImg, 36, capY + 10, 32, 32);
      resolve();
    };
    cImg.onerror = () => resolve();
    cImg.src = crestUrl;
  });

  ctx.fillStyle = "#3a2212";
  ctx.font = "bold 22px Georgia, 'Times New Roman', serif";
  ctx.fillText(meta.headerLine, 80, capY + 24);

  ctx.fillStyle = "#7a502c";
  ctx.font = "bold 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(meta.subLine, 80, capY + 46);

  ctx.fillStyle = "#5c3d24";
  ctx.font = "italic 14px Georgia, 'Times New Roman', serif";
  ctx.fillText(input.motto || "Handmade pixel worlds by the Shonan sea.", 36, capY + 70);

  // 4. Kamakura Coastal Wave Ink Postmark Seal (circular cancel stamp + 3 wavy lines)
  const sealX = W - 204;
  const sealY = capY + 38;
  ctx.save();
  ctx.strokeStyle = "#2b6260";
  ctx.fillStyle = "#2b6260";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 31, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sealX, sealY, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "bold 8.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("KAMAKURA", sealX, sealY - 7);
  ctx.fillText("POST", sealX, sealY + 4);
  ctx.fillText(`Y${Math.max(1, input.year)} · D${Math.max(1, input.day)}`, sealX, sealY + 15);
  ctx.textAlign = "left";
  // 3 wavy cancel lines extending from postmark
  for (let w = 0; w < 3; w++) {
    const wy = sealY - 10 + w * 10;
    ctx.beginPath();
    ctx.moveTo(sealX + 35, wy);
    for (let dx = 4; dx <= 64; dx += 8) {
      ctx.lineTo(sealX + 35 + dx, wy + (dx % 16 === 0 ? -3 : 3));
    }
    ctx.stroke();
  }
  ctx.restore();

  // 4b. Earned Seasonal Postmark Seals stamped neatly left of the Kamakura Bay postmark!
  const earnedSeals = Array.isArray(input.earnedSeasonalSeals) ? input.earnedSeasonalSeals.slice(0, 4) : [];
  if (earnedSeals.length > 0) {
    earnedSeals.forEach((sId, idx) => {
      const def = SEASONAL_SEALS[sId];
      if (!def) return;
      const sx = sealX - 66 - idx * 54;
      const sy = sealY;
      ctx.save();
      ctx.strokeStyle = def.inkColor;
      ctx.fillStyle = def.inkColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "bold 7.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(def.postmarkWord, sx, sy - 2);
      ctx.fillText("SEAL", sx, sy + 9);
      ctx.restore();
    });
  }

  // 5. Corner Pixel Box-Art Postage Stamp (perforated edge frame!)
  const stampX = W - 100;
  const stampY = capY + 2;
  const stampW = 64;
  const stampH = 76;
  ctx.fillStyle = "#fffcf4";
  ctx.fillRect(stampX, stampY, stampW, stampH);
  ctx.strokeStyle = "#b59668";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(stampX, stampY, stampW, stampH);
  ctx.setLineDash([]);

  const stampArtUrl = renderBoxArtDataUrl({
    productId: input.topGame?.id,
    topicId: input.topGame?.topicId || "fitness",
    typeId: input.topGame?.typeId || "course",
    title: input.topGame?.title || input.studioName,
    score: input.topGame?.score,
    shellId: input.topGame?.shellId,
    stickerId: input.topGame?.stickerId,
  });

  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, stampX + 8, stampY + 8, 48, 60);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = stampArtUrl;
  });

  return { dataUrl: canvas.toDataURL("image/png"), meta };
}

// ---------------------------------------------------------------------------
// Commemorative Enoden Coastal Line Train Poster Compositor (Native Parchment)
// ---------------------------------------------------------------------------
export interface EnodenPosterInput {
  studioName: string;
  year: number;
  day: number;
  season: SeasonId;
  motto: string;
  studioCrest?: StudioCrestId;
  earnedSeasonalSeals?: SeasonId[];
  topGame?: PostcardMetaInput["topGame"];
  artworkUrl?: string;
}

export interface FormattedEnodenPosterMeta {
  titleLine: string;
  editionLine: string;
  caption: string;
  filename: string;
}

export function formatEnodenPosterMeta(input: EnodenPosterInput): FormattedEnodenPosterMeta {
  const studio = (input.studioName || "Kamakura Lantern Works").trim();
  const yr = Math.max(1, Number(input.year) || 1);
  const seasonTxt = SEASON_LABEL[input.season] ?? "SPRING";
  const slug = studio.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kamakura-studio";
  const titleLine = `${studio.toUpperCase()} × ENODEN LINE`;
  const editionLine = `KAMAKURA ↔ ENOSHIMA · ${seasonTxt} · YEAR ${yr} COLLECTOR'S POSTER`;
  const caption = input.topGame?.title
    ? `Enoden Train Poster — "${input.topGame.title}" (${studio})`
    : `Enoden Coastal Line Commemorative Poster (${studio})`;
  const filename = `${slug}-enoden-poster-y${yr}.png`;
  return { titleLine, editionLine, caption, filename };
}

export async function renderEnodenPosterDataUrl(
  input: EnodenPosterInput,
): Promise<{
  dataUrl: string;
  meta: FormattedEnodenPosterMeta;
  artworkLoaded: boolean;
  artworkWidth: number;
  artworkHeight: number;
}> {
  const meta = formatEnodenPosterMeta(input);
  const W = 1040;
  const H = 720;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // 1. Seamless warm Enoden parchment stock (#ebe4d4 matches artwork edges identically!)
  ctx.fillStyle = "#2b5e47"; // Iconic Enoden tram green outer trim
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ebe4d4";
  ctx.fillRect(8, 8, W - 16, H - 16);
  ctx.strokeStyle = "#b89f78";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // 2. Vintage railway top masthead banner
  ctx.fillStyle = "#254f3d";
  ctx.fillRect(24, 22, W - 48, 56);
  ctx.strokeStyle = "#d9b977";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(27, 25, W - 54, 50);

  // Studio Crest on left of railway banner
  const crestUrl = renderStudioCrestDataUrl(input.studioCrest ?? "lantern");
  await new Promise<void>((resolve) => {
    const cImg = new Image();
    cImg.onload = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#ebe4d4";
      ctx.fillRect(36, 30, 40, 40);
      ctx.drawImage(cImg, 38, 32, 36, 36);
      resolve();
    };
    cImg.onerror = () => resolve();
    cImg.src = crestUrl;
  });

  ctx.fillStyle = "#fdf4dc";
  ctx.font = "bold 21px Georgia, 'Times New Roman', serif";
  ctx.fillText(meta.titleLine, 88, 49);
  ctx.fillStyle = "#c9e8d7";
  ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(meta.editionLine, 88, 67);

  // Ticket-punch badge on top right
  ctx.fillStyle = "#f2c66d";
  ctx.fillRect(W - 180, 34, 144, 32);
  ctx.fillStyle = "#243a2c";
  ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`ENODEN · SERIES Y${Math.max(1, input.year)}`, W - 108, 54);
  ctx.textAlign = "left";

  // 3. Centerpiece Enoden Station floating-island diorama blended seamlessly on #ebe4d4!
  const artSrc = input.artworkUrl || "./art/enoden-station-diorama.jpg";
  let artworkLoaded = false;
  let artworkWidth = 0;
  let artworkHeight = 0;
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      artworkWidth = img.naturalWidth || 0;
      artworkHeight = img.naturalHeight || 0;
      artworkLoaded = artworkWidth > 0 && artworkHeight > 0;
      ctx.imageSmoothingEnabled = true;
      const drawW = 880;
      const drawH = 495;
      const dx = Math.round((W - drawW) / 2);
      const dy = 86;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve();
    };
    img.onerror = () => {
      artworkLoaded = false;
      ctx.fillStyle = "#842319";
      ctx.font = "bold 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText("Enoden Station diorama artwork failed to load", W / 2, 330);
      ctx.textAlign = "left";
      resolve();
    };
    img.src = artSrc;
  });

  // 4. Bottom commuter-poster plaque (Studio Motto + Seasonal Seals + Top Game Box-Art)
  const footY = 590;
  ctx.strokeStyle = "#c6ae87";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, footY);
  ctx.lineTo(W - 32, footY);
  ctx.stroke();

  ctx.fillStyle = "#2c1d13";
  ctx.font = "bold 18px Georgia, 'Times New Roman', serif";
  ctx.fillText(input.studioName || "Kamakura Lantern Works", 36, footY + 30);

  ctx.fillStyle = "#5c3d24";
  ctx.font = "italic 14px Georgia, 'Times New Roman', serif";
  ctx.fillText(input.motto || "Handmade pixel worlds by the Shonan sea.", 36, footY + 54);

  // Seasonal Postmark Seals row
  const seals = Array.isArray(input.earnedSeasonalSeals) ? input.earnedSeasonalSeals.slice(0, 4) : [];
  if (seals.length > 0) {
    let sx = 36;
    ctx.font = "bold 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    for (const sid of seals) {
      const def = SEASONAL_SEALS[sid];
      if (!def) continue;
      const lbl = `${def.icon} ${def.postmarkWord}`;
      const w = Math.max(82, Math.ceil(ctx.measureText(lbl).width) + 18);
      ctx.fillStyle = "#fff9ec";
      ctx.fillRect(sx, footY + 68, w, 24);
      ctx.strokeStyle = def.inkColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, footY + 68, w, 24);
      ctx.fillStyle = def.inkColor;
      ctx.fillText(lbl, sx + 9, footY + 84);
      sx += w + 8;
    }
  } else {
    ctx.fillStyle = "#7a5b3b";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("KAMAKURA ↔ INAMURAGASAKI ↔ ENOSHIMA · COASTAL INDIE EXPRESS", 36, footY + 84);
  }

  // Top Shipped Game Pixel Box-Art stamp on bottom right
  if (input.topGame) {
    const boxUrl = renderBoxArtDataUrl({
      productId: input.topGame.id,
      topicId: input.topGame.topicId,
      typeId: input.topGame.typeId,
      title: input.topGame.title,
      score: input.topGame.score,
      shellId: input.topGame.shellId,
      stickerId: input.topGame.stickerId,
    });
    await new Promise<void>((resolve) => {
      const bImg = new Image();
      bImg.onload = () => {
        ctx.imageSmoothingEnabled = false;
        const bx = W - 104;
        const by = footY + 14;
        ctx.fillStyle = "#fffaf0";
        ctx.fillRect(bx - 5, by - 5, 74, 90);
        ctx.strokeStyle = "#4d2d1b";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 5, by - 5, 74, 90);
        ctx.drawImage(bImg, bx, by, 64, 80);
        ctx.fillStyle = "#3a2212";
        ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "right";
        ctx.fillText("FEATURED CARTRIDGE", bx - 16, by + 26);
        ctx.font = "bold 14px Georgia, 'Times New Roman', serif";
        ctx.fillText(input.topGame!.title.slice(0, 26), bx - 16, by + 46);
        if (input.topGame!.score) {
          ctx.fillStyle = "#2b6260";
          ctx.font = "bold 12px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(`★ ${input.topGame!.score}/10 CRITIC SEAL`, bx - 16, by + 66);
        }
        ctx.textAlign = "left";
        resolve();
      };
      bImg.onerror = () => resolve();
      bImg.src = boxUrl;
    });
  }

  return { dataUrl: canvas.toDataURL("image/png"), meta, artworkLoaded, artworkWidth, artworkHeight };
}
