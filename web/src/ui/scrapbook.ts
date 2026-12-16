import type { FestivalAtmosphereId, SeasonId } from "../engine/types";

export const SCRAPBOOK_STORAGE_KEY = "sv_kamakura_scrapbook_v1";
export const MAX_SCRAPBOOK_PHOTOS = 6;

export interface ScrapbookStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ScrapbookPhoto {
  id: string;
  thumbDataUrl: string;
  caption: string;
  studioName: string;
  season: SeasonId;
  year: number;
  day: number;
  locationName: string;
  festivalAtmosphere: FestivalAtmosphereId;
  motto: string;
  filename: string;
  earnedSeals: SeasonId[];
  createdAt: string;
}

export interface PinScrapbookInput {
  thumbDataUrl: string;
  caption?: string;
  studioName: string;
  season: SeasonId;
  year: number;
  day: number;
  locationName: string;
  festivalAtmosphere?: FestivalAtmosphereId;
  motto: string;
  filename: string;
  earnedSeals?: SeasonId[];
}

function getStorage(storage?: ScrapbookStorageLike): ScrapbookStorageLike | null {
  if (storage) return storage;
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function sanitizePhoto(raw: unknown): ScrapbookPhoto | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.thumbDataUrl !== "string" || !r.thumbDataUrl) return null;
  const season: SeasonId =
    r.season === "summer" || r.season === "fall" || r.season === "winter" ? r.season : "spring";
  const fest: FestivalAtmosphereId =
    r.festivalAtmosphere === "sakura_night" ||
    r.festivalAtmosphere === "summer_fireworks" ||
    r.festivalAtmosphere === "tsukimi_moon" ||
    r.festivalAtmosphere === "winter_lanterns"
      ? r.festivalAtmosphere
      : "none";
  const seals = Array.isArray(r.earnedSeals)
    ? (r.earnedSeals.filter((s) => s === "spring" || s === "summer" || s === "fall" || s === "winter") as SeasonId[])
    : [];
  return {
    id: r.id.slice(0, 64),
    thumbDataUrl: r.thumbDataUrl,
    caption: typeof r.caption === "string" ? r.caption.slice(0, 96) : "Memories by the Shonan sea",
    studioName: typeof r.studioName === "string" ? r.studioName.slice(0, 64) : "Kamakura Lantern Works",
    season,
    year: Math.max(1, Number(r.year ?? 1) || 1),
    day: Math.max(1, Number(r.day ?? 1) || 1),
    locationName: typeof r.locationName === "string" ? r.locationName.slice(0, 64) : "Kamakura Seaside Studio",
    festivalAtmosphere: fest,
    motto: typeof r.motto === "string" ? r.motto.slice(0, 120) : "",
    filename: typeof r.filename === "string" ? r.filename.slice(0, 96) : "kamakura-postcard.png",
    earnedSeals: seals,
    createdAt: typeof r.createdAt === "string" ? r.createdAt : new Date().toISOString(),
  };
}

export function loadScrapbookPhotos(storage?: ScrapbookStorageLike): ScrapbookPhoto[] {
  const st = getStorage(storage);
  if (!st) return [];
  try {
    const raw = st.getItem(SCRAPBOOK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizePhoto)
      .filter((p): p is ScrapbookPhoto => Boolean(p))
      .slice(0, MAX_SCRAPBOOK_PHOTOS);
  } catch {
    return [];
  }
}

export function saveScrapbookPhotos(photos: ScrapbookPhoto[], storage?: ScrapbookStorageLike): boolean {
  const st = getStorage(storage);
  if (!st) return false;
  const trimmed = photos.slice(0, MAX_SCRAPBOOK_PHOTOS);
  // Quota-safe persistence: if storage quota is tight, drop oldest entries until it fits.
  for (let len = trimmed.length; len >= 0; len--) {
    try {
      st.setItem(SCRAPBOOK_STORAGE_KEY, JSON.stringify(trimmed.slice(0, len)));
      return true;
    } catch {
      // retry with fewer entries
    }
  }
  return false;
}

export function pinScrapbookPhoto(
  input: PinScrapbookInput,
  storage?: ScrapbookStorageLike,
): { photo: ScrapbookPhoto; photos: ScrapbookPhoto[] } {
  const existing = loadScrapbookPhotos(storage);
  const id = `sb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const defaultCap = `${input.locationName} · Year ${Math.max(1, input.year)}, Day ${Math.max(1, input.day)}`;
  const photo: ScrapbookPhoto = {
    id,
    thumbDataUrl: input.thumbDataUrl,
    caption: (input.caption ?? defaultCap).trim().slice(0, 96) || defaultCap,
    studioName: (input.studioName || "Kamakura Lantern Works").trim().slice(0, 64),
    season: input.season,
    year: Math.max(1, Number(input.year ?? 1) || 1),
    day: Math.max(1, Number(input.day ?? 1) || 1),
    locationName: (input.locationName || "Kamakura Seaside Studio").trim().slice(0, 64),
    festivalAtmosphere: input.festivalAtmosphere ?? "none",
    motto: (input.motto || "").trim().slice(0, 120),
    filename: input.filename || "kamakura-postcard.png",
    earnedSeals: Array.isArray(input.earnedSeals) ? [...input.earnedSeals] : [],
    createdAt: new Date().toISOString(),
  };
  const next = [photo, ...existing].slice(0, MAX_SCRAPBOOK_PHOTOS);
  saveScrapbookPhotos(next, storage);
  return { photo, photos: next };
}

export function updateScrapbookCaption(
  id: string,
  caption: string,
  storage?: ScrapbookStorageLike,
): ScrapbookPhoto | null {
  const photos = loadScrapbookPhotos(storage);
  const found = photos.find((p) => p.id === id);
  if (!found) return null;
  found.caption = caption.trim().slice(0, 96) || `${found.locationName} · Day ${found.day}`;
  saveScrapbookPhotos(photos, storage);
  return found;
}

export function unpinScrapbookPhoto(id: string, storage?: ScrapbookStorageLike): ScrapbookPhoto[] {
  const next = loadScrapbookPhotos(storage).filter((p) => p.id !== id);
  saveScrapbookPhotos(next, storage);
  return next;
}

export function clearScrapbookPhotos(storage?: ScrapbookStorageLike): void {
  const st = getStorage(storage);
  if (!st) return;
  try {
    st.removeItem(SCRAPBOOK_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Compresses a full 1344x860 PNG postcard down to a compact 480x307 JPEG thumbnail for offline album storage. */
export async function compressPostcardThumbnail(fullDataUrl: string): Promise<string> {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return fullDataUrl;
  }
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 480;
        c.height = 307;
        const ctx = c.getContext("2d");
        if (!ctx) {
          resolve(fullDataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, 480, 307);
        resolve(c.toDataURL("image/jpeg", 0.84));
      } catch {
        resolve(fullDataUrl);
      }
    };
    img.onerror = () => resolve(fullDataUrl);
    img.src = fullDataUrl;
  });
}
