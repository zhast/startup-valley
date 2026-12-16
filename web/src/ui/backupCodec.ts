/* eslint-disable @typescript-eslint/no-explicit-any */

export const BACKUP_SCHEMA_V1 = "kamakura-studio-backup-v1";
export const BACKUP_SCHEMA_V2 = "kamakura-studio-backup-v2";
export const BACKUP_SCHEMA_V3 = "kamakura-studio-backup-v3";
export const BACKUP_SCHEMA_V4 = "kamakura-studio-backup-v4";
export const BACKUP_SCHEMA_V5 = "kamakura-studio-backup-v5";
export type BackupSchemaVersion =
  | typeof BACKUP_SCHEMA_V1
  | typeof BACKUP_SCHEMA_V2
  | typeof BACKUP_SCHEMA_V3
  | typeof BACKUP_SCHEMA_V4
  | typeof BACKUP_SCHEMA_V5;

const ACCEPTED_SCHEMAS = new Set<string>([
  BACKUP_SCHEMA_V1,
  BACKUP_SCHEMA_V2,
  BACKUP_SCHEMA_V3,
  BACKUP_SCHEMA_V4,
  BACKUP_SCHEMA_V5,
]);

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface StudioBackupSummary {
  day: number;
  cashCents: number;
  fans: number;
  shippedGames: number;
  officeLevel: 1 | 2;
}

export interface StudioBackupLocalMeta {
  storyState: Record<string, unknown> | null;
  hearts: Record<string, unknown> | null;
  heartEvents: Record<string, unknown> | null;
  gameTitles: Record<string, unknown> | null;
  cartridgeDesigns?: Record<string, unknown> | null;
  scrapbook?: unknown[] | null;
  emaWish: string;
}

export interface StudioBackupPayload {
  schema: BackupSchemaVersion;
  exportedAt: string;
  studioName: string;
  studioSummary: StudioBackupSummary;
  localMeta: StudioBackupLocalMeta;
}

const META_KEYS = {
  storyState: "sv_kamakura_story_v1",
  hearts: "sv_kamakura_hearts_v1",
  heartEvents: "sv_kamakura_heart_events_v1",
  gameTitles: "sv_kamakura_game_titles_v1",
  cartridgeDesigns: "sv_kamakura_cart_designs_v1",
  scrapbook: "sv_kamakura_scrapbook_v1",
  emaWish: "sv_kamakura_ema_wish_v1",
} as const;

function defaultStorage(): StorageLike {
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  throw new Error("No localStorage available for studio backup.");
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function readJsonOrNull(storage: StorageLike, key: string): Record<string, unknown> | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isPlainRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readArrayOrNull(storage: StorageLike, key: string): unknown[] | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function serializeStudioBackup(
  opts: {
    studioName: string;
    state: any;
    officeLevel: 1 | 2;
  },
  storage: StorageLike = defaultStorage(),
): string {
  const tycoon = opts.state?.journey?.tycoon ?? {};
  const company = opts.state?.journey?.company ?? {};
  const clock = opts.state?.clock ?? { day: 1 };

  const payload: StudioBackupPayload = {
    schema: BACKUP_SCHEMA_V5,
    exportedAt: new Date().toISOString(),
    studioName: String(opts.studioName || "Kamakura Lantern Works").trim() || "Kamakura Lantern Works",
    studioSummary: {
      day: Math.max(1, Number(clock.day ?? 1)),
      cashCents: Number(company.cashCents ?? 0),
      fans: Number(company.reputation ?? 0),
      shippedGames: Array.isArray(tycoon.history) ? tycoon.history.length : 0,
      officeLevel: opts.officeLevel === 2 ? 2 : 1,
    },
    localMeta: {
      storyState: readJsonOrNull(storage, META_KEYS.storyState),
      hearts: readJsonOrNull(storage, META_KEYS.hearts),
      heartEvents: readJsonOrNull(storage, META_KEYS.heartEvents),
      gameTitles: readJsonOrNull(storage, META_KEYS.gameTitles),
      cartridgeDesigns: readJsonOrNull(storage, META_KEYS.cartridgeDesigns),
      scrapbook: readArrayOrNull(storage, META_KEYS.scrapbook),
      emaWish: storage.getItem(META_KEYS.emaWish) || "",
    },
  };

  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(rawJson: string): StudioBackupPayload {
  if (typeof rawJson !== "string" || !rawJson.trim()) {
    throw new Error("Backup file is empty.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Backup file is not valid JSON.");
  }
  if (!isPlainRecord(parsed) || typeof parsed.schema !== "string" || !ACCEPTED_SCHEMAS.has(parsed.schema)) {
    throw new Error("Unrecognized Kamakura studio backup format.");
  }
  if (typeof parsed.studioName !== "string" || !parsed.studioName.trim() || parsed.studioName.length > 64) {
    throw new Error("Backup studioName is missing or invalid.");
  }
  if (!isPlainRecord(parsed.localMeta)) {
    throw new Error("Backup localMeta payload is missing or corrupted.");
  }

  const meta = parsed.localMeta;
  for (const field of ["storyState", "hearts", "heartEvents", "gameTitles", "cartridgeDesigns"] as const) {
    const v = meta[field];
    if (v !== undefined && v !== null && !isPlainRecord(v)) {
      throw new Error(`Backup localMeta.${field} is corrupted.`);
    }
  }
  if (meta.scrapbook !== undefined && meta.scrapbook !== null && !Array.isArray(meta.scrapbook)) {
    throw new Error("Backup localMeta.scrapbook is corrupted.");
  }
  if (meta.emaWish !== undefined && typeof meta.emaWish !== "string") {
    throw new Error("Backup localMeta.emaWish must be a string.");
  }

  const summary = isPlainRecord(parsed.studioSummary) ? parsed.studioSummary : {};
  return {
    schema: parsed.schema as BackupSchemaVersion,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : new Date().toISOString(),
    studioName: parsed.studioName.trim(),
    studioSummary: {
      day: Math.max(1, Number(summary.day ?? 1) || 1),
      cashCents: Number(summary.cashCents ?? 0) || 0,
      fans: Number(summary.fans ?? 0) || 0,
      shippedGames: Math.max(0, Number(summary.shippedGames ?? 0) || 0),
      officeLevel: Number(summary.officeLevel) === 2 ? 2 : 1,
    },
    localMeta: {
      storyState: (meta.storyState as Record<string, unknown> | null) ?? null,
      hearts: (meta.hearts as Record<string, unknown> | null) ?? null,
      heartEvents: (meta.heartEvents as Record<string, unknown> | null) ?? null,
      gameTitles: (meta.gameTitles as Record<string, unknown> | null) ?? null,
      cartridgeDesigns: (meta.cartridgeDesigns as Record<string, unknown> | null) ?? null,
      scrapbook: Array.isArray(meta.scrapbook) ? meta.scrapbook : null,
      emaWish: typeof meta.emaWish === "string" ? meta.emaWish.slice(0, 80) : "",
    },
  };
}

const EXTRA_STUDIO_KEYS_TO_RESET = [
  "sv_kamakura_mail_read_day_v1",
] as const;

export function applyStudioBackup(
  payload: StudioBackupPayload,
  storage: StorageLike = defaultStorage(),
): { studioName: string; restoredKeys: string[] } {
  const restoredKeys: string[] = [];
  const meta = payload.localMeta;
  const removeIfSupported = (key: string) => {
    if (typeof storage.removeItem === "function") {
      storage.removeItem(key);
    }
  };

  for (const extraKey of EXTRA_STUDIO_KEYS_TO_RESET) {
    removeIfSupported(extraKey);
  }

  const writeOrClearJson = (key: string, value: Record<string, unknown> | unknown[] | null | undefined) => {
    if (value) {
      storage.setItem(key, JSON.stringify(value));
      restoredKeys.push(key);
    } else {
      removeIfSupported(key);
    }
  };

  writeOrClearJson(META_KEYS.storyState, meta.storyState);
  writeOrClearJson(META_KEYS.hearts, meta.hearts);
  writeOrClearJson(META_KEYS.heartEvents, meta.heartEvents);
  writeOrClearJson(META_KEYS.gameTitles, meta.gameTitles);
  writeOrClearJson(META_KEYS.cartridgeDesigns, meta.cartridgeDesigns);
  writeOrClearJson(META_KEYS.scrapbook, meta.scrapbook);

  if (meta.emaWish) {
    storage.setItem(META_KEYS.emaWish, meta.emaWish);
    restoredKeys.push(META_KEYS.emaWish);
  } else if (typeof storage.removeItem === "function") {
    storage.removeItem(META_KEYS.emaWish);
  } else {
    storage.setItem(META_KEYS.emaWish, "");
    restoredKeys.push(META_KEYS.emaWish);
  }

  return { studioName: payload.studioName, restoredKeys };
}
