import type { SeasonId } from "../../engine/types";
import { loadStoryState, saveStoryState, type StoryState } from "./storyState";

export interface SeasonalSealDef {
  season: SeasonId;
  icon: string;
  name: string;
  postmarkWord: string;
  inkColor: string;
}

export const SEASONAL_SEALS: Record<SeasonId, SeasonalSealDef> = {
  spring: {
    season: "spring",
    icon: "🌸",
    name: "Spring Seal",
    postmarkWord: "SAKURA",
    inkColor: "#b8446c",
  },
  summer: {
    season: "summer",
    icon: "☀",
    name: "Summer Seal",
    postmarkWord: "SHONAN",
    inkColor: "#1e7a78",
  },
  fall: {
    season: "fall",
    icon: "🍁",
    name: "Fall Seal",
    postmarkWord: "MOMIJI",
    inkColor: "#b5521b",
  },
  winter: {
    season: "winter",
    icon: "❄",
    name: "Winter Seal",
    postmarkWord: "YUKI",
    inkColor: "#356594",
  },
};

export const SEASON_ORDER: SeasonId[] = ["spring", "summer", "fall", "winter"];

export interface SeasonalChallengeDef {
  id: string;
  season: SeasonId;
  icon: string;
  title: string;
  desc: string;
}

export const SEASONAL_CHALLENGES: SeasonalChallengeDef[] = [
  // Spring (3)
  {
    id: "spring_zero_bug_ship",
    season: "spring",
    icon: "✨",
    title: "Spring Debut Craft",
    desc: "Ship a game with 0 bugs remaining",
  },
  {
    id: "spring_loved_gift",
    season: "spring",
    icon: "🎁",
    title: "Coastal Neighbor Warmth",
    desc: "Give a Loved Regional Gift (♥♥)",
  },
  {
    id: "spring_field_notes_2",
    season: "spring",
    icon: "📓",
    title: "Shonan Explorer",
    desc: "Discover 2 Kamakura Field Notes",
  },
  // Summer (3)
  {
    id: "summer_crt_45",
    season: "summer",
    icon: "🕹",
    title: "Trinitron High-Roller",
    desc: "Score 45+ on the 16-Bit CRT",
  },
  {
    id: "summer_festival_hype",
    season: "summer",
    icon: "🏮",
    title: "Festival Hype",
    desc: "Host a Tea Picnic or Book Expo Booth",
  },
  {
    id: "summer_combos_4",
    season: "summer",
    icon: "⚗️",
    title: "Tidepool Alchemist",
    desc: "Discover 4 Theme × Genre combos",
  },
  // Fall (3)
  {
    id: "fall_hit_8",
    season: "fall",
    icon: "⭐",
    title: "Autumn Critic Darling",
    desc: "Ship an 8+ game or Jam cartridge",
  },
  {
    id: "fall_decor_3",
    season: "fall",
    icon: "🖼",
    title: "Cozy Cedar Studio",
    desc: "Place 3+ Studio Decor items",
  },
  {
    id: "fall_hearts_2",
    season: "fall",
    icon: "♥",
    title: "Lantern Friendship",
    desc: "Unlock 2 Character Heart Keepsakes",
  },
  // Winter (3)
  {
    id: "winter_loft_or_engine",
    season: "winter",
    icon: "🏡",
    title: "Winter Studio Craft",
    desc: "Expand to Ocean Loft or Kuma2D Engine",
  },
  {
    id: "winter_award_or_jam",
    season: "winter",
    icon: "🏆",
    title: "Year-End Legend",
    desc: "Win an Award or finish Pier Game Jam",
  },
  {
    id: "winter_field_notes_6",
    season: "winter",
    icon: "🌿",
    title: "Kamakura Naturalist",
    desc: "Discover 6 Kamakura Field Notes",
  },
];

export interface SeasonalChallengeMetrics {
  season: SeasonId;
  shippedCount: number;
  hasZeroBugShip: boolean;
  discoveredCombos: number;
  bestScore: number;
  townDayTaken: boolean;
  expoBooked: boolean;
  officeLevel: 1 | 2;
  engineOwned: boolean;
  heartKeepsakes: number;
  placedDecorCount: number;
}

export interface EvaluatedSeasonalChallenge extends SeasonalChallengeDef {
  completed: boolean;
  progressLabel?: string;
}

export function formatSeasonalSealPayoffLine(season: SeasonId, sealEarned: boolean): string {
  const def = SEASONAL_SEALS[season] ?? SEASONAL_SEALS.spring;
  if (sealEarned) {
    return `${def.icon} ${def.name} (${def.postmarkWord}) earned! Stamped onto your Chronicle & Postcards.`;
  }
  return `Complete all 3 (optional) → stamps the ${def.icon} ${def.name} (${def.postmarkWord}) onto your Chronicle & Postcards.`;
}

export interface SeasonalProgressReport {
  state: StoryState;
  season: SeasonId;
  challenges: EvaluatedSeasonalChallenge[];
  completedCount: number;
  totalCount: number;
  sealEarned: boolean;
  newlyEarnedSeal: SeasonId | null;
  earnedSeals: SeasonId[];
}

export function getChallengesForSeason(season: SeasonId): SeasonalChallengeDef[] {
  return SEASONAL_CHALLENGES.filter((c) => c.season === season);
}

export function evaluateSeasonalChallenges(metrics: SeasonalChallengeMetrics): SeasonalProgressReport {
  const st = loadStoryState();
  const fieldNotes = st.discoveredFieldNotes.length;
  const bestCrt = Object.values(st.crtHighScores).reduce((m, v) => Math.max(m, Number(v) || 0), 0);
  const jamBest = st.jamCartridges.reduce((m, j) => Math.max(m, Number(j.score) || 0), 0);
  const topScore = Math.max(metrics.bestScore, jamBest);

  const checks: Record<string, boolean> = {
    spring_zero_bug_ship: metrics.hasZeroBugShip,
    spring_loved_gift: st.lovedGiftsGiven >= 1,
    spring_field_notes_2: fieldNotes >= 2,
    summer_crt_45: bestCrt >= 45,
    summer_festival_hype: metrics.townDayTaken || metrics.expoBooked,
    summer_combos_4: metrics.discoveredCombos >= 4,
    fall_hit_8: topScore >= 8,
    fall_decor_3: metrics.placedDecorCount >= 3,
    fall_hearts_2: metrics.heartKeepsakes >= 2,
    winter_loft_or_engine: metrics.officeLevel >= 2 || metrics.engineOwned,
    winter_award_or_jam: st.awardTrophies.some((t) => t.won) || st.jamCartridges.length >= 1,
    winter_field_notes_6: fieldNotes >= 6,
  };

  const progressLabels: Record<string, string> = {
    spring_field_notes_2: `${Math.min(fieldNotes, 2)}/2`,
    summer_combos_4: `${Math.min(metrics.discoveredCombos, 4)}/4`,
    fall_decor_3: `${Math.min(metrics.placedDecorCount, 3)}/3`,
    fall_hearts_2: `${Math.min(metrics.heartKeepsakes, 2)}/2`,
    winter_field_notes_6: `${Math.min(fieldNotes, 6)}/6`,
  };

  let changed = false;
  const doneSet = new Set(st.completedSeasonalChallenges);
  for (const [id, ok] of Object.entries(checks)) {
    if (ok && !doneSet.has(id)) {
      doneSet.add(id);
      st.completedSeasonalChallenges.push(id);
      changed = true;
    }
  }

  let newlyEarnedSeal: SeasonId | null = null;
  const sealSet = new Set<SeasonId>(st.earnedSeasonalSeals);
  for (const s of SEASON_ORDER) {
    const sChallenges = getChallengesForSeason(s);
    if (sChallenges.length > 0 && sChallenges.every((c) => doneSet.has(c.id))) {
      if (!sealSet.has(s)) {
        sealSet.add(s);
        st.earnedSeasonalSeals.push(s);
        changed = true;
        if (s === metrics.season || newlyEarnedSeal === null) {
          newlyEarnedSeal = s;
        }
      }
    }
  }

  if (changed) saveStoryState(st);

  const activeChallenges: EvaluatedSeasonalChallenge[] = getChallengesForSeason(metrics.season).map((c) => ({
    ...c,
    completed: doneSet.has(c.id),
    progressLabel: progressLabels[c.id],
  }));
  const completedCount = activeChallenges.filter((c) => c.completed).length;

  return {
    state: st,
    season: metrics.season,
    challenges: activeChallenges,
    completedCount,
    totalCount: activeChallenges.length,
    sealEarned: sealSet.has(metrics.season),
    newlyEarnedSeal,
    earnedSeals: [...st.earnedSeasonalSeals],
  };
}
