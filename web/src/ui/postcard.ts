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
