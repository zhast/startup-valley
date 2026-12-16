/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../../engine/dioramaApp";
import type { SeasonId } from "../../engine/types";
import type { StudioModals } from "../modals";
import type { StoryRuntimeContext } from "../storyEngine";
import type { OfflineWorkerClient } from "../workerClient";

export const SEASON_ICON: Record<SeasonId, string> = {
  spring: "🌸",
  summer: "☀",
  fall: "🍁",
  winter: "❄",
};

export function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `${dollars < 0 ? "-" : ""}$${Math.abs(dollars).toLocaleString()}`;
}

export interface PitchSelectionState {
  customTitle: string;
  selectedTopic: string;
  selectedType: string;
  selectedSize: string;
  selectedFocus: string;
  selectedAudience: string;
  selectedPrice: number;
  selectedMarketing: string;
  selectedEngine: string;
  userSelectedEngine: string | null;
  selectedShellId: string;
  selectedStickerId: string;
}

export interface DrawerTabContext {
  state: any;
  studioName: string;
  app: DioramaApp;
  worker: OfflineWorkerClient;
  modals: StudioModals;
  pitch: PitchSelectionState;
  playtestedIds: Set<string>;
  getRenamingProductId: () => string | null;
  setRenamingProductId: (id: string | null) => void;
  getPivotOpen: () => boolean;
  setPivotOpen: (open: boolean) => void;
  getPitchAdvancedOpen: () => boolean | null;
  setPitchAdvancedOpen: (open: boolean) => void;
  getBuildTacticsOpen: () => boolean | null;
  setBuildTacticsOpen: (open: boolean) => void;
  hasPendingSparkForActiveBuild: () => boolean;
  openMidBuildSparkCard: (force?: boolean) => boolean;
  getConfirmCancelBuild: () => boolean;
  setConfirmCancelBuild: (confirm: boolean) => void;
  getConfirmNewStudio: () => boolean;
  setConfirmNewStudio: (confirm: boolean) => void;
  getStoryRuntimeContext: () => StoryRuntimeContext;
  runAction: (fn: () => Promise<any>, successMsg: string, after?: () => void) => Promise<void>;
  syncFromBootstrap: (boot: any, resetDayClock?: boolean) => Promise<void>;
  renderDrawer: () => void;
  refreshChrome: (overrideHired?: string[]) => void;
  toggleDrawer: (open: boolean) => void;
  toast: (msg: string) => void;
  openCharacterDialogue: (charId: string) => void;
  openCrtPlaytest: (product?: any) => void;
  openAwardsCeremony: (product?: any, markYearSeen?: boolean) => boolean;
  openStoryJournal: () => void;
  handleRelease: (productId: string) => Promise<void>;
  handleEarlyAccess: (productId: string) => Promise<void>;
  handleEndDay: () => Promise<void>;
  handleTownDay: () => Promise<void>;
  syncStudioDecor: () => void;
  startStudioTour: () => void;
  applyFounderOutfit: (outfitId: "indigo" | "matcha" | "persimmon" | "sakura") => Promise<void>;
  applyStudioCrest: (crestId: "lantern" | "wave" | "mikan" | "blade" | "torii" | "matcha") => void;
  exportStudioBackupJson: () => string;
  importStudioBackupJson: (rawJson: string) => void;
  resetStudio: () => Promise<void>;
}
