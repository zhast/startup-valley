import type { StudioAudio } from "../../engine/audio";
import type { WeatherKind } from "../../engine/types";

export interface DayLedgerData {
  studioName?: string;
  finishedDay: number;
  nextDay: number;
  calendarLabel: string;
  nextWeather: WeatherKind;
  cashBeforeCents: number;
  cashAfterCents: number;
  fansBefore: number;
  fansAfter: number;
  devSummary: string;
  payrollNotice?: string;
  catalogNotice?: string;
  nextEvent: any;
  morningMailPreview?: { from: string; subject: string } | null;
  highlights?: Array<{ icon: string; label: string; tone: "great" | "amber" | "good" }>;
  canOpenGazette?: boolean;
}

/** Shared modal host surface passed to extracted modal builders under `web/src/ui/modals/`. */
export interface ModalHost {
  readonly overlay: HTMLElement;
  readonly audio: StudioAudio;
  isOpen(): boolean;
  beginOpen(): void;
  present(explicitLabel?: string): void;
  applyDialogAttrs(explicitLabel?: string): HTMLElement | null;
  addTimer(id: number): void;
  setEqRaf(id: number | null): void;
  clearEqRaf(): void;
  registerCleanup(fn: () => void): void;
  registerOnDismiss(fn: () => void): void;
  beginAsyncChain(): () => void;
  close(): void;
}

export function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `${dollars < 0 ? "-" : ""}$${Math.abs(dollars).toLocaleString()}`;
}

export function escAttr(str: string): string {
  return String(str ?? "").replace(/"/g, "&quot;");
}
