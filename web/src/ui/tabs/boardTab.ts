/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SeasonId } from "../../engine/types";
import {
  contractClientName,
  eventDisplay,
  extractFavoredTopicIds,
  extractFavoredTopicNames,
  getUnlockedKeepsakes,
  rivalName,
  sanitizeText,
  topicName,
  typeName,
} from "../japaneseTheme";
import {
  buildSeasonPlanner,
  CHAPTER_CATALOG,
  computeBoardRdDisclosure,
  computeStudioMotto,
  evaluateSeasonalChallenges,
  evaluateStudioDecor,
  getActiveChapterProgress,
  loadStoryState,
  SEASON_ORDER,
  SEASONAL_SEALS,
} from "../storyEngine";
import { fmtMoney, SEASON_ICON, type DrawerTabContext } from "./tabContext";

export function renderBoardTab(body: HTMLElement, tycoon: any, ctx: DrawerTabContext): void {
  const cashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);
  const stStory = loadStoryState();
  const chapInfo = getActiveChapterProgress(ctx.getStoryRuntimeContext(), stStory);
  const totalChaps = CHAPTER_CATALOG.length;
  const activeSeason = (tycoon.calendar?.season as SeasonId) || ctx.app.getSeason() || "spring";
  const historyList: any[] = tycoon.history ?? [];

  // 1. Season Calendar, 7-Day Planner, Trends & Inline Rival Watch (Primary Board Card)
  const cal = tycoon.calendar;
  if (cal) {
    const lockedTopicIds = new Set(
      (tycoon.topics ?? []).filter((t: any) => t.unlocked === false).map((t: any) => String(t.id)),
    );
    const favIds = extractFavoredTopicIds(cal);
    const favNames =
      favIds.length > 0
        ? favIds
            .map((id) => `${topicName(id)}${lockedTopicIds.has(id) ? " (🔒 Research)" : ""}`)
            .join(", ")
        : extractFavoredTopicNames(cal).join(", ");
    const nextEv = cal.nextEvent ? eventDisplay(cal.nextEvent) : null;
    const planner = buildSeasonPlanner({
      calendar: cal,
      payroll: tycoon.payroll,
      developing: tycoon.developing,
      rival: tycoon.rival,
      cashCents,
      eventLabelResolver: (ev) => eventDisplay(ev).name,
    });
    const timelineCellsHtml = planner.days
      .map((d) => {
        const cls = [
          "planner-day",
          d.isToday ? "is-today" : "",
          d.isLaunchDay ? "is-launch" : "",
          d.isFestival ? "is-festival" : "",
          d.isPayday ? "is-payday" : "",
          d.isSeasonFlip ? "is-flip" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return `
          <div class="${cls}" data-offset="${d.offset}" data-season="${d.season}" data-day-of-season="${d.dayOfSeason}" data-is-launch="${d.isLaunchDay}" data-is-payday="${d.isPayday}" data-is-flip="${d.isSeasonFlip}" title="${d.tooltip.replace(/"/g, "&quot;")}">
            <span class="planner-day-lbl">${d.label}</span>
            <span class="planner-day-ico">${d.badgeIcon}</span>
            <span class="planner-day-tag">${d.badgeText}</span>
          </div>`;
      })
      .join("");
    const rivalLine = tycoon.rival
      ? `<div class="card-sub"><strong>⚔ Rival (${rivalName(tycoon.rival.shop)}):</strong> ${topicName(tycoon.rival.topicId)} (−10% if head-to-head)</div>`
      : "";
    const calCard = document.createElement("div");
    calCard.className = "card";
    calCard.id = "season-timeline-card";
    calCard.innerHTML = `
      <div class="card-title"><span>${SEASON_ICON[cal.season as SeasonId] ?? "🌸"} ${cal.label}</span><span class="badge">7-Day Planner</span></div>
      <div class="card-sub"><strong>🔥 Trending (+20%):</strong> ${favNames || "All genres"}</div>
      ${rivalLine}
      ${nextEv ? `<div class="card-sub"><strong>🎏 Next Festival:</strong> ${nextEv.name} in ${cal.nextEvent.daysUntil}d</div>` : ""}
      <div class="season-planner-strip" id="season-timeline-planner" aria-label="7-Day Kamakura Season Timeline">${timelineCellsHtml}</div>
      <div class="season-planner-hint tone-${planner.hintTone}" id="season-planner-hint">🧭 ${planner.strategicHint}</div>
    `;
    const row = document.createElement("div");
    row.className = "btn-grid-2";
    if (tycoon.townDay) {
      const taken = Boolean(tycoon.townDay.taken);
      const cost = Number(tycoon.townDay.costCents ?? 2000);
      const ok = !taken && cashCents >= cost;
      const tdBtn = document.createElement("button");
      tdBtn.type = "button";
      tdBtn.className = "action-btn soft";
      tdBtn.id = "btn-tea-picnic";
      tdBtn.textContent = taken
        ? "Tea Picnic Done ✓"
        : ok
        ? `Tea Picnic (${fmtMoney(cost)}, +${tycoon.townDay.fans ?? 2}★)`
        : `Tea Picnic (Need ${fmtMoney(cost)})`;
      tdBtn.disabled = !ok;
      tdBtn.title = taken ? "Already hosted this season's matcha picnic." : ok ? "Host a cozy Kamakura veranda picnic (+2 Fans)." : `Need ${fmtMoney(cost)} cash.`;
      tdBtn.addEventListener("click", () => void ctx.handleTownDay());
      row.appendChild(tdBtn);
    }
    if (tycoon.expo) {
      const booked = Boolean(tycoon.expo.booked);
      const cost = Number(tycoon.expo.costCents ?? 6000);
      const ok = !booked && cashCents >= cost;
      const exBtn = document.createElement("button");
      exBtn.type = "button";
      exBtn.className = "action-btn soft";
      exBtn.id = "btn-expo-booth";
      exBtn.textContent = booked
        ? `Expo Booked ✓ (${tycoon.expo.when})`
        : ok
        ? `Expo Booth (${fmtMoney(cost)}, +${tycoon.expo.fans ?? 3}★)`
        : `Expo Booth (Need ${fmtMoney(cost)})`;
      exBtn.disabled = !ok;
      exBtn.title = booked ? `Booth reserved for ${tycoon.expo.when}.` : ok ? `Reserve a booth at Enoshima Pixel Expo (${tycoon.expo.when}) for +3 Fans.` : `Need ${fmtMoney(cost)} cash.`;
      exBtn.addEventListener("click", () => void ctx.runAction(() => ctx.worker.bookBooth(), "Booked booth at Enoshima Pixel Expo!"));
      row.appendChild(exBtn);
    }
    if (row.children.length > 0) calCard.appendChild(row);
    body.appendChild(calCard);
  }

  // 2. Seasonal Studio Goals & Story Chronicle (Unified Cozy Progression Card)
  const ownedIds = (tycoon.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
  const keepsakeCount = getUnlockedKeepsakes().length;
  const decorEval = evaluateStudioDecor({
    shippedCount: historyList.length,
    keepsakeCount,
    ownedUpgradeIds: ownedIds,
  });
  const bestScore = historyList.reduce((m, g) => Math.max(m, Number(g.review?.score ?? 0)), 0);
  const hasZeroBugShip = historyList.some((g) => Number(g.bugs ?? g.bugsLeft ?? 0) === 0);
  const seasonal = evaluateSeasonalChallenges({
    season: activeSeason,
    shippedCount: historyList.length,
    hasZeroBugShip,
    discoveredCombos: (tycoon.fits ?? []).filter((f: any) => f.discovered).length,
    bestScore,
    townDayTaken: Boolean(tycoon.townDay?.taken),
    expoBooked: Boolean(tycoon.expo?.booked),
    officeLevel: ctx.app.getTier(),
    engineOwned: Boolean(tycoon.engine?.owned),
    heartKeepsakes: keepsakeCount,
    placedDecorCount: decorEval.placed.length,
  });
  const sealDef = SEASONAL_SEALS[activeSeason];
  const challengeCard = document.createElement("div");
  challengeCard.className = "card seasonal-challenge-card";
  challengeCard.id = "seasonal-challenge-card";
  const itemsHtml = seasonal.challenges
    .map(
      (c) => `
      <div class="seasonal-challenge-row ${c.completed ? "done" : ""}">
        <span class="seasonal-check">${c.completed ? "✓" : "○"}</span>
        <div class="seasonal-challenge-copy">
          <strong>${c.icon} ${c.title}</strong>
          <span>${c.desc}</span>
        </div>
      </div>`,
    )
    .join("");
  const ribbonHtml = SEASON_ORDER.map((s) => {
    const def = SEASONAL_SEALS[s];
    const earned = seasonal.earnedSeals.includes(s);
    return `<span class="seasonal-seal-chip ${earned ? "earned" : "locked"}" title="${def.name}${earned ? " (Earned!)" : " (Complete all 3 challenges)"}">${def.icon} ${def.postmarkWord}</span>`;
  }).join("");
  challengeCard.innerHTML = `
    <div class="card-title">
      <span>${sealDef.icon} Seasonal Goals &amp; Chronicle</span>
      <span class="badge ${seasonal.sealEarned ? "great" : "amber"}">${seasonal.completedCount} / ${seasonal.totalCount}${seasonal.sealEarned ? " · Seal!" : ""}</span>
    </div>
    <div class="seasonal-checklist">${itemsHtml}</div>
    <div class="seasonal-seals-ribbon" aria-label="Earned Seasonal Postmark Seals">${ribbonHtml}</div>
    <div class="board-chronicle-strip">
      <div class="board-chronicle-meta">
        <strong>📖 ${chapInfo.title} (${chapInfo.chapter}/${totalChaps})</strong>
        <span>${computeStudioMotto(stStory.storyFlags)}</span>
      </div>
    </div>
  `;
  const journalBtn = document.createElement("button");
  journalBtn.type = "button";
  journalBtn.className = "action-btn amber";
  journalBtn.id = "btn-open-story-journal";
  journalBtn.textContent = `📖 Open Story Journal (${stStory.seenChapters.length}/${totalChaps} Chapters · ${stStory.decisions.length} Choices)`;
  journalBtn.addEventListener("click", () => ctx.openStoryJournal());
  challengeCard.appendChild(journalBtn);
  body.appendChild(challengeCard);

  // 3. Freelance Commission Card
  if (tycoon.contract) {
    const ct = tycoon.contract;
    const isAccepted = ct.status === "accepted" || ct.status === "building";
    const ctCard = document.createElement("div");
    ctCard.className = "card";
    ctCard.innerHTML = `
      <div class="card-title"><span>Freelance Commission</span><span class="badge amber">+${fmtMoney(ct.bonusCents)} Bonus</span></div>
      <div class="card-sub"><strong>${contractClientName(ct.client)}</strong> wants a <strong>${topicName(ct.topicId)} ${typeName(ct.typeId)}</strong>. Bonus pays on launch!</div>
    `;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "action-btn";
    btn.textContent = ct.status === "building"
      ? "Commission Building ✓"
      : isAccepted
      ? "Commission Active ✓"
      : ct.enabled
      ? "Accept Commission"
      : sanitizeText(ct.reason || "Unavailable");
    btn.disabled = isAccepted || !ct.enabled;
    btn.title = sanitizeText(ct.reason || "Accept client commission.");
    btn.addEventListener("click", () => void ctx.runAction(() => ctx.worker.acceptContract(), "Accepted client commission! Build & launch it for the bonus."));
    ctCard.appendChild(btn);
    body.appendChild(ctCard);
  }

  // 4. Progressive R&D & Custom Engine Drawer (collapsed on Day 1–3 until RP > 0, Game #1 shipped, or Engine affordable/owned)
  const lockedTopics = (tycoon.topics ?? []).filter((t: any) => t.unlocked === false);
  const lockedTypes = (tycoon.types ?? []).filter((t: any) => t.unlocked === false);
  const rp = Number(tycoon.researchPoints ?? 0);
  const eng = tycoon.engine;
  const engCanBuy = Boolean(eng && !eng.owned && (eng.enabled ?? eng.affordable));
  const hasRdContent = lockedTopics.length > 0 || lockedTypes.length > 0 || Boolean(eng);
  if (hasRdContent) {
    const rdDisclosure = computeBoardRdDisclosure({
      rp,
      lockedCosts: [...lockedTopics, ...lockedTypes].map((item: any) => Number(item.researchCost ?? Infinity)),
      shippedCount: historyList.length,
      engineOwned: Boolean(eng?.owned),
      engineCanBuy: engCanBuy,
      hasEngine: Boolean(eng),
    });
    const rdDetails = document.createElement("details");
    rdDetails.className = "board-rd-card";
    rdDetails.id = "board-rd-details";
    rdDetails.open = rdDisclosure.autoOpen;
    const summaryMeta = rdDisclosure.summaryMeta;
    rdDetails.innerHTML = `
      <summary>
        <span>🔬 Research Lab &amp; Custom Engine</span>
        <span class="badge ${rp > 0 || eng?.owned ? "great" : ""}">${summaryMeta}</span>
      </summary>
    `;
    const rdBody = document.createElement("div");
    rdBody.className = "board-rd-body";

    if (lockedTopics.length > 0 || lockedTypes.length > 0) {
      const sub = document.createElement("div");
      sub.className = "card-sub";
      sub.textContent = "Spend Research Points earned from shipping games to unlock fresh genres & themes.";
      rdBody.appendChild(sub);
      const rRow = document.createElement("div");
      rRow.className = "btn-row-wrap";
      for (const t of lockedTopics.slice(0, 4)) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "action-btn soft compact";
        b.textContent = `Theme: ${topicName(t.id, t.name)} (${t.researchCost} RP)`;
        b.disabled = rp < t.researchCost;
        b.addEventListener("click", () => void ctx.runAction(() => ctx.worker.research("topic", t.id), `Unlocked theme: ${topicName(t.id)}!`));
        rRow.appendChild(b);
      }
      for (const g of lockedTypes.slice(0, 3)) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "action-btn soft compact";
        b.textContent = `Genre: ${typeName(g.id, g.name)} (${g.researchCost} RP)`;
        b.disabled = rp < g.researchCost;
        b.addEventListener("click", () => void ctx.runAction(() => ctx.worker.research("type", g.id), `Unlocked genre: ${typeName(g.id)}!`));
        rRow.appendChild(b);
      }
      rdBody.appendChild(rRow);
    }

    if (eng) {
      const eBox = document.createElement("div");
      eBox.className = "board-engine-box";
      eBox.innerHTML = `
        <div class="card-title">
          <span>Kuma2D Custom Engine</span>
          <span class="badge ${eng.owned ? "great" : "amber"}">${eng.owned ? "Owned" : fmtMoney(eng.priceCents ?? eng.costCents ?? 12000)}</span>
        </div>
        <div class="card-sub">In-house pixel renderer &amp; dialogue kit (+1 review score on games built with it).</div>
      `;
      if (!eng.owned) {
        const eb = document.createElement("button");
        eb.type = "button";
        eb.className = "action-btn";
        eb.textContent = engCanBuy ? `Build Engine (${fmtMoney(eng.priceCents ?? eng.costCents ?? 12000)})` : sanitizeText(eng.reason || "Need more cash");
        eb.disabled = !engCanBuy;
        eb.addEventListener("click", () => void ctx.runAction(() => ctx.worker.buyEngine(eng.id), "Built Kuma2D Custom Engine!"));
        eBox.appendChild(eb);
      }
      rdBody.appendChild(eBox);
    }

    rdDetails.appendChild(rdBody);
    body.appendChild(rdDetails);
  }
}
