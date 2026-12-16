/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SeasonId } from "../../engine/types";

const SEASON_ORDER_LIST: SeasonId[] = ["spring", "summer", "fall", "winter"];
const SEASON_META: Record<SeasonId, { icon: string; name: string; short: string }> = {
  spring: { icon: "🌸", name: "Spring", short: "Spr" },
  summer: { icon: "☀", name: "Summer", short: "Sum" },
  fall: { icon: "🍁", name: "Fall", short: "Aut" },
  winter: { icon: "❄", name: "Winter", short: "Win" },
};

export interface SeasonPlannerDay {
  offset: number;
  season: SeasonId;
  seasonIcon: string;
  dayOfSeason: number;
  label: string;
  isToday: boolean;
  isLaunchDay: boolean;
  isPayday: boolean;
  isFestival: boolean;
  isSeasonFlip: boolean;
  badgeIcon: string;
  badgeText: string;
  tooltip: string;
}

export interface SeasonPlannerView {
  days: SeasonPlannerDay[];
  strategicHint: string;
  hintTone: "great" | "amber" | "danger" | "good";
  launchDaysLeft: number | null;
  slipHeld: boolean;
  paydayDaysLeft: number;
  paydayCents: number;
}

export interface SeasonPlannerInput {
  calendar: {
    season?: SeasonId;
    seasonName?: string;
    dayOfSeason?: number;
    year?: number;
    favoredTopics?: unknown;
    trendTopicIds?: unknown;
    event?: { id?: string; name?: string } | null;
    nextEvent?: { id?: string; name?: string; daysUntil?: number } | null;
  } | null;
  payroll?: { cents?: number; payday?: string } | null;
  developing?: {
    ready?: boolean;
    devDays?: number;
    devDaysRequired?: number;
    slip?: { pending?: boolean; enabled?: boolean } | boolean | null;
    topicId?: string;
    name?: string;
  } | null;
  rival?: { topicId?: string } | null;
  cashCents?: number;
  eventLabelResolver?: (ev: any) => string;
  seasonLengthDays?: number;
}

function fmtDollars(cents: number): string {
  const dollars = Math.round(Math.abs(cents || 0) / 100);
  return `$${dollars.toLocaleString()}`;
}

/**
 * Pure presentation planner over authoritative worker tycoon state.
 * Projects a 7-day Kamakura timeline (Today, Launch Day, Season Payday,
 * Festivals/Expos, and Season Flips) plus a concise strategic timing hint.
 */
export function buildSeasonPlanner(input: SeasonPlannerInput): SeasonPlannerView {
  const seasonLen = Math.max(7, Number(input.seasonLengthDays ?? 28));
  const cal = input.calendar ?? {};
  const startSeason: SeasonId = (cal.season && SEASON_META[cal.season] ? cal.season : "spring");
  const startSeasonIdx = SEASON_ORDER_LIST.indexOf(startSeason);
  const startDayOfSeason = Math.max(1, Math.min(seasonLen, Math.trunc(Number(cal.dayOfSeason ?? 1))));
  const paydayCents = Math.max(0, Number(input.payroll?.cents ?? 0));
  const cashCents = Number(input.cashCents ?? 0);

  // Payday occurs on the final day of each season (day 28) in authoritative harness rules.
  const paydayDaysLeft = Math.max(0, seasonLen - startDayOfSeason);

  const dev = input.developing ?? null;
  let launchDaysLeft: number | null = null;
  let slipHeld = false;
  if (dev) {
    if (dev.ready) {
      // Already ready to ship right now regardless of slip state
      launchDaysLeft = 0;
    } else {
      const done = Math.max(0, Number(dev.devDays ?? 0));
      const req = Math.max(1, Number(dev.devDaysRequired ?? 3));
      slipHeld = dev.slip === true || Boolean(typeof dev.slip === "object" && dev.slip?.pending);
      // Authoritative harness rule (tycoon.ts tickDevelopment): an armed slip holds dev_days
      // for the next endDay while the calendar still advances +1 day.
      const baseRemaining = Math.max(0, req - done);
      launchDaysLeft = baseRemaining + (baseRemaining > 0 && slipHeld ? 1 : 0);
    }
  }

  const nextEv = cal.nextEvent ?? null;
  const nextEvDays = nextEv && typeof nextEv.daysUntil === "number" ? Math.max(1, Math.trunc(nextEv.daysUntil)) : null;
  const resolveEvName = (ev: any): string => {
    if (!ev) return "Kamakura Festival";
    if (input.eventLabelResolver) return input.eventLabelResolver(ev);
    return String(ev.name || "Kamakura Festival");
  };
  const todayEvName = cal.event ? resolveEvName(cal.event) : null;
  const nextEvName = nextEv ? resolveEvName(nextEv) : null;

  const days: SeasonPlannerDay[] = [];
  let flipInDays: number | null = null;
  let nextSeasonName = "";

  for (let offset = 0; offset < 7; offset += 1) {
    const rawDay = startDayOfSeason + offset;
    const seasonShift = Math.floor((rawDay - 1) / seasonLen);
    const dayOfSeason = ((rawDay - 1) % seasonLen) + 1;
    const season = SEASON_ORDER_LIST[(startSeasonIdx + seasonShift) % SEASON_ORDER_LIST.length];
    const meta = SEASON_META[season];
    const isToday = offset === 0;
    const isSeasonFlip = seasonShift > 0 && dayOfSeason === 1;
    if (isSeasonFlip && flipInDays === null) {
      flipInDays = offset;
      nextSeasonName = meta.name;
    }
    const isLaunchDay = launchDaysLeft !== null && launchDaysLeft === offset;
    const isPayday = dayOfSeason === seasonLen;
    const isFestival = (isToday && Boolean(todayEvName)) || (nextEvDays !== null && nextEvDays === offset);

    // Choose crisp icon + compact tag; explicitly show dual indicators when Ready coincides with Payday/Festival/Flip!
    let badgeIcon = isToday ? "●" : "·";
    let badgeText = isToday ? "Today" : `D${dayOfSeason}`;
    if (isLaunchDay && isPayday) {
      badgeIcon = "🚀💴";
      badgeText = offset === 0 ? "Ship+Pay" : "Rdy+Pay";
    } else if (isLaunchDay && isFestival) {
      badgeIcon = "🚀🎏";
      badgeText = offset === 0 ? "Ship+Fst" : "Rdy+Fst";
    } else if (isLaunchDay && isSeasonFlip) {
      badgeIcon = `🚀${meta.icon}`;
      badgeText = `Rdy+${meta.short}`;
    } else if (isFestival && isPayday) {
      badgeIcon = "🎏💴";
      badgeText = "Fst+Pay";
    } else if (isLaunchDay) {
      badgeIcon = "🚀";
      badgeText = offset === 0 ? "Ship!" : "Ready";
    } else if (isFestival) {
      badgeIcon = "🎏";
      badgeText = "Fest";
    } else if (isPayday) {
      badgeIcon = "💴";
      badgeText = "Pay";
    } else if (isSeasonFlip) {
      badgeIcon = meta.icon;
      badgeText = meta.short;
    }

    const notes: string[] = [`${meta.name} ${dayOfSeason}${isToday ? " (Today)" : ""}`];
    if (isLaunchDay) {
      notes.push(
        offset === 0
          ? "Active build ready to ship!"
          : slipHeld
          ? "Projected build ready day (+1d held slip)"
          : "Projected build ready day",
      );
    }
    if (isFestival) notes.push(`Event: ${isToday && todayEvName ? todayEvName : nextEvName}`);
    if (isPayday) notes.push(paydayCents > 0 ? `Season Payday (${fmtDollars(paydayCents)})` : "Season End / Payday");
    if (isSeasonFlip) notes.push(`Season flips to ${meta.name} (fresh +20% trends!)`);

    days.push({
      offset,
      season,
      seasonIcon: meta.icon,
      dayOfSeason,
      label: isToday ? "Now" : `${meta.short} ${dayOfSeason}`,
      isToday,
      isLaunchDay,
      isPayday,
      isFestival,
      isSeasonFlip,
      badgeIcon,
      badgeText,
      tooltip: notes.join(" · "),
    });
  }

  // Compute strategic timing hint purely from authoritative state
  const parseTrendIds = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) return [];
    const out: string[] = [];
    for (const item of raw) {
      const id =
        typeof item === "string"
          ? item.trim()
          : item && typeof item === "object" && !Array.isArray(item) && typeof (item as { id?: unknown }).id === "string"
          ? String((item as { id?: unknown }).id).trim()
          : "";
      if (id && id !== "[object Object]" && !out.includes(id)) out.push(id);
    }
    return out;
  };
  const primaryFavIds = parseTrendIds(cal.favoredTopics);
  const favoredIds = new Set(primaryFavIds.length > 0 ? primaryFavIds : parseTrendIds(cal.trendTopicIds));
  const devMatchesTrend = Boolean(dev?.topicId && favoredIds.has(dev.topicId));
  const devClashesRival = Boolean(dev?.topicId && input.rival?.topicId && dev.topicId === input.rival.topicId);

  let strategicHint = "";
  let hintTone: "great" | "amber" | "danger" | "good" = "good";
  const paydayWhen = paydayDaysLeft === 0 ? "today" : `in ${paydayDaysLeft}d`;

  const launchPastSeason = launchDaysLeft !== null && flipInDays !== null && launchDaysLeft >= flipInDays;

  if (paydayCents > 0 && paydayDaysLeft <= 4 && cashCents < paydayCents) {
    const shortfallDollars = Math.max(1, Math.ceil((paydayCents - cashCents) / 100));
    const shortfallTag = `$${shortfallDollars.toLocaleString()} short`;
    if (dev && !dev.ready) {
      strategicHint = `Season Payday (${fmtDollars(paydayCents)}) lands ${paydayWhen} (${shortfallTag}) — adjust Team Part-Time/Profit Share, take a Studio loan, or let balance dip negative until launch.`;
    } else if (dev && dev.ready) {
      strategicHint = `Season Payday (${fmtDollars(paydayCents)}) lands ${paydayWhen} (${shortfallTag}) — ship your ready build, or cut fixed pay via Team Part-Time/Profit Share.`;
    } else {
      strategicHint = `Season Payday (${fmtDollars(paydayCents)}) lands ${paydayWhen} (${shortfallTag}) — accept a Freelance Contract, or trim fixed pay in Team.`;
    }
    hintTone = "danger";
  } else if (launchDaysLeft !== null && nextEvDays !== null && Math.abs(launchDaysLeft - nextEvDays) <= 2) {
    strategicHint = `Projected launch aligns with ${nextEvName} — book an Expo Booth or cut a Trailer to ride the wave!`;
    hintTone = "great";
  } else if (launchDaysLeft === 0) {
    strategicHint = "Your cartridge is ready to ship! Release today to capture current seasonal trends.";
    hintTone = "great";
  } else if (devClashesRival && !launchPastSeason) {
    strategicHint = "Kitsune Softworks is targeting this theme (-10%) — polish bugs to 0 or run a Press Demo to outshine them!";
    hintTone = "amber";
  } else if (devMatchesTrend && launchDaysLeft !== null && launchDaysLeft <= 6 && !launchPastSeason) {
    if (flipInDays !== null && launchDaysLeft + 3 >= flipInDays) {
      const coveredDays = Math.max(1, Math.min(3, flipInDays - launchDaysLeft));
      strategicHint = `Active build catches ${coveredDays}/4 sales days of this season's +20% Trend before ${nextSeasonName} — ship promptly!`;
      hintTone = "amber";
    } else {
      strategicHint = `Active build rides this season's +20% Trend (+20% sales copies) — squash bugs before launching in ${launchDaysLeft}d!`;
      hintTone = "great";
    }
  } else if (flipInDays !== null) {
    if (devMatchesTrend && launchPastSeason) {
      strategicHint = `${nextSeasonName} arrives in ${flipInDays}d with fresh +20% trends — this build ships after the flip (0/4 ${SEASON_META[startSeason].name} trend days).`;
    } else {
      strategicHint = `${nextSeasonName} arrives in ${flipInDays}d with fresh +20% seasonal trends — time your next pitch to match!`;
    }
    hintTone = "amber";
  } else if (paydayCents > 0 && paydayDaysLeft <= 6) {
    strategicHint = `Season Payday (${fmtDollars(paydayCents)}) lands ${paydayWhen} · Next event: ${nextEvName ?? "Festival"} in ${nextEvDays ?? "?"}d.`;
    hintTone = "amber";
  } else if (nextEvName && nextEvDays !== null) {
    strategicHint = `${nextEvName} is ${nextEvDays}d away — plan a trending build so launch week overlaps the celebration!`;
    hintTone = "good";
  } else {
    strategicHint = "Watch seasonal trends (+20%) and rival announcements before starting your next cartridge.";
    hintTone = "good";
  }

  return {
    days,
    strategicHint,
    hintTone,
    launchDaysLeft,
    slipHeld,
    paydayDaysLeft,
    paydayCents,
  };
}
