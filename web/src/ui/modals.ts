/* eslint-disable @typescript-eslint/no-explicit-any */
import { JUKEBOX_TRACKS, type JukeboxTrackId, type StudioAudio } from "../engine/audio";
import type { SceneId, SeasonId, WeatherKind } from "../engine/types";
import { isGoldBoxArt, renderBoxArtDataUrl } from "./boxArt";
import {
  contractClientName,
  displayProductName,
  drawDailyOmikuji,
  eventDisplay,
  generateCozyStudioName,
  getSavedEmaWish,
  getFriendship,
  getUnlockedHeartScenes,
  getUnlockedKeepsakes,
  localizeReviewers,
  rivalName,
  sanitizeText,
  saveEmaWish,
  staffName,
  staffPortrait,
  TOPIC_THEME,
  topicName,
  TYPE_THEME,
  typeName,
  type MorningMailItem,
} from "./japaneseTheme";
import {
  CAREER_MILESTONES,
  CHAPTER_CATALOG,
  claimRegionalGift,
  computeAwardBracket,
  computeStudioMotto,
  getActiveChapterProgress,
  getRumoredCombos,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
  PIER_JAM_MODIFIERS,
  recordAwardCeremony,
  recordJamCartridge,
  REGIONAL_GIFTS,
  setNiboshiTreatsOwned,
  syncDailyGiftToken,
  type AwardTrophyRecord,
  type ChapterNum,
  type CutsceneBeat,
  type JamCartridgeRecord,
  type StoryRuntimeContext,
} from "./storyEngine";

function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `${dollars < 0 ? "-" : ""}$${Math.abs(dollars).toLocaleString()}`;
}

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
  nextEvent: any;
  morningMailPreview?: { from: string; subject: string } | null;
}

/**
 * Houses the two iconic payoff modals:
 * 1. Game Dev Tycoon 3-Critic Launch Review Reveal Ceremony (suspenseful reveal!)
 * 2. Stardew Valley End-of-Day Studio Earnings & Forecast Ledger
 */
export class StudioModals {
  private readonly overlay: HTMLElement;
  private readonly audio: StudioAudio;
  private timers: number[] = [];
  private eqRafId: number | null = null;
  private lastFocused: HTMLElement | null = null;
  private onPauseChange: (paused: boolean) => void;

  constructor(parent: HTMLElement, audio: StudioAudio, onPauseChange: (paused: boolean) => void) {
    this.audio = audio;
    this.onPauseChange = onPauseChange;
    this.overlay = document.createElement("div");
    this.overlay.className = "modal-overlay";
    this.overlay.id = "studio-modal-overlay";
    parent.appendChild(this.overlay);
  }

  isOpen(): boolean {
    return this.overlay.classList.contains("open");
  }

  private applyDialogAttrs(explicitLabel?: string): HTMLElement | null {
    const card = this.overlay.querySelector<HTMLElement>(".modal-card");
    if (card) {
      const heading = card.querySelector("h3")?.textContent?.trim();
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-modal", "true");
      card.setAttribute("aria-label", explicitLabel || heading || "Studio Dialog");
      card.setAttribute("tabindex", "-1");
    }
    return card;
  }

  private presentModal(explicitLabel?: string): void {
    if (!this.overlay.classList.contains("open") && document.activeElement instanceof HTMLElement && !this.overlay.contains(document.activeElement)) {
      this.lastFocused = document.activeElement;
    }
    const card = this.applyDialogAttrs(explicitLabel);
    this.overlay.classList.add("open");
    const focusTarget =
      card?.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled]):not(.drawer-close), select:not([disabled])") ??
      card;
    focusTarget?.focus({ preventScroll: true });
  }

  close(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    if (this.eqRafId !== null) {
      window.cancelAnimationFrame(this.eqRafId);
      this.eqRafId = null;
    }
    const wasOpen = this.overlay.classList.contains("open");
    this.overlay.classList.remove("open");
    this.overlay.innerHTML = "";
    const restore = this.lastFocused;
    this.lastFocused = null;
    if (wasOpen && restore && restore.isConnected) {
      restore.focus({ preventScroll: true });
    }
    this.onPauseChange(false);
  }

  showReviewCeremony(product: any, onDone?: () => void): void {
    this.close();
    this.onPauseChange(true);

    const title = displayProductName(product);
    const theme = topicName(product.topicId, product.topicName);
    const genre = typeName(product.typeId, product.typeName);
    const review = product.review ?? { score: 7, reviewers: [] };
    const rawReviewers: Array<{ name: string; score: number; blurb: string }> =
      review.reviewers?.length > 0
        ? review.reviewers
        : [
            { name: "Famitsu Indie", score: review.score ?? 7, blurb: "" },
            { name: "Kamakura Pixel", score: review.score ?? 7, blurb: "" },
            { name: "Shibuya Arcade Weekly", score: review.score ?? 7, blurb: "" },
          ];
    const seedNum = String(product.id || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const reviewers = localizeReviewers(rawReviewers, seedNum);

    const fitLabel: Record<string, { text: string; cls: string }> = {
      great: { text: "★ Great Combo!", cls: "great" },
      good:  { text: "Good Fit", cls: "" },
      okay:  { text: "Okay Fit", cls: "amber" },
      bad:   { text: "Tough Match", cls: "danger" },
    };
    const fit = fitLabel[product.fit] ?? { text: "Combo Recorded", cls: "" };
    const scoreClass = (s: number) => (s >= 8 ? "high" : s >= 6 ? "mid" : "low");
    const contract = product.contract as { client: string; bonusCents: number } | null;
    const boxUrl = renderBoxArtDataUrl({
      productId: product.id,
      topicId: product.topicId,
      typeId: product.typeId,
      title,
      score: review.score,
      isSequel: Boolean(product.sequel?.isSequel),
    });

    this.overlay.innerHTML = `
      <div class="modal-card" id="review-ceremony-modal">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="box-art-wrap ${isGoldBoxArt(review.score) ? "gold-foil" : ""}">
              <img class="box-art-img" src="${boxUrl}" alt="${title}" />
            </span>
            <div>
              <h3>Launch Reviews — ${title}</h3>
              <div style="font-size:11.5px;opacity:0.86;margin-top:2px">${theme} · ${genre}</div>
            </div>
          </div>
          <span class="badge ${fit.cls}">${fit.text}</span>
        </div>
        <div class="modal-body">
          <div class="critic-grid">
            ${reviewers
              .slice(0, 3)
              .map(
                (r, idx) => `
              <div class="critic-card" data-critic="${idx}">
                <div class="critic-name">${r.name}</div>
                <div class="critic-score ${scoreClass(r.score)}">${r.score}</div>
                <div class="critic-blurb">"${r.blurb}"</div>
              </div>
            `,
              )
              .join("")}
          </div>
          <div class="ceremony-drumroll" id="ceremony-drumroll">Tabulating launch critic scores…</div>
          <div class="ceremony-summary pending" id="ceremony-summary">
            <div class="ceremony-summary-main">
              <span>Overall Score: <strong style="font-size:15px">★ ${review.score}/10</strong></span>
              <span>Launch Sales: <strong class="pos-val">+${fmtMoney(product.salesCents ?? 0)}</strong></span>
              <span>Fans: <strong style="color:#824d13">+${product.fans ?? 0} ★</strong></span>
            </div>
            ${
              contract && contract.bonusCents > 0
                ? `<div class="ceremony-contract-line">Commission Bonus (${contractClientName(contract.client)}): <strong class="pos-val">+${fmtMoney(contract.bonusCents)}</strong></div>`
                : ""
            }
          </div>
          <button class="action-btn amber" id="btn-ceremony-continue" disabled>Waiting for Critics…</button>
        </div>
      </div>
    `;

    this.presentModal();

    const cards = [...this.overlay.querySelectorAll<HTMLElement>(".critic-card")];
    const drumrollEl = this.overlay.querySelector<HTMLElement>("#ceremony-drumroll")!;
    const summaryEl = this.overlay.querySelector<HTMLElement>("#ceremony-summary")!;
    const contBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-ceremony-continue")!;

    cards.forEach((card, i) => {
      const t = window.setTimeout(() => {
        card.classList.add("revealed");
        this.audio.playReviewCard(reviewers[i]?.score ?? 7);
      }, 220 + i * 400);
      this.timers.push(t);
    });

    // Reveal Overall Score & launch earnings ONLY after the 3rd critic lands!
    const revealSummaryAt = 220 + cards.length * 400 + 260;
    const summaryTimer = window.setTimeout(() => {
      drumrollEl.style.display = "none";
      summaryEl.classList.remove("pending");
      summaryEl.classList.add("revealed");
      contBtn.disabled = false;
      contBtn.textContent = "Celebrate & Return to Studio";
      this.audio.playCoin();
    }, revealSummaryAt);
    this.timers.push(summaryTimer);

    contBtn.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onDone?.();
    });
  }

  showDayLedger(data: DayLedgerData, onWakeUp?: () => void): void {
    this.close();
    this.onPauseChange(true);

    const cashDelta = data.cashAfterCents - data.cashBeforeCents;
    const fansDelta = data.fansAfter - data.fansBefore;
    const weatherBadge =
      data.nextWeather === "rain"
        ? "🌧 Coastal Rain (cozy studio lanterns)"
        : data.nextWeather === "sunny"
        ? "☀ Bright Kamakura Sunshine"
        : "🍃 Warm Seaside Breeze";
    const ev = data.nextEvent ? eventDisplay(data.nextEvent) : null;

    this.overlay.innerHTML = `
      <div class="modal-card" id="day-ledger-modal">
        <div class="modal-header">
          <div>
            <h3>End of Day ${data.finishedDay} — ${data.studioName || "Studio Ledger"}</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">${data.calendarLabel}</div>
          </div>
          <span class="badge amber">Day ${data.nextDay} Ready</span>
        </div>
        <div class="modal-body">
          <div class="ledger-rows">
            <div class="ledger-row">
              <span>Studio Progress</span>
              <strong>${data.devSummary}</strong>
            </div>
            <div class="ledger-row">
              <span>Daily Sales & Cash Flow</span>
              <span class="${cashDelta >= 0 ? "pos-val" : "neg-val"}">${cashDelta >= 0 ? "+" : ""}${fmtMoney(cashDelta)}</span>
            </div>
            ${
              data.payrollNotice
                ? `<div class="ledger-row"><span>Season Payroll</span><span class="neg-val">${sanitizeText(data.payrollNotice)}</span></div>`
                : ""
            }
            <div class="ledger-row">
              <span>Fans Gained Today</span>
              <span class="pos-val">+${Math.max(0, fansDelta)} ★ (Total ${data.fansAfter})</span>
            </div>
            <div class="ledger-row total">
              <span>Studio Balance</span>
              <span>${fmtMoney(data.cashAfterCents)}</span>
            </div>
          </div>
          <div class="tomorrow-box">
            <div>
              <strong>Tomorrow's Kamakura Forecast:</strong> ${weatherBadge}
              ${ev ? `<div style="margin-top:3px;font-size:11.5px">Upcoming: <strong>${ev.name}</strong> in ${data.nextEvent.daysUntil}d</div>` : ""}
              ${
                data.morningMailPreview
                  ? `<div style="margin-top:4px;font-size:11.5px;color:#57331e">✉ Morning Mail waiting from <strong>${data.morningMailPreview.from}</strong>: "${data.morningMailPreview.subject}"</div>`
                  : ""
              }
            </div>
          </div>
          <button class="action-btn" id="btn-ledger-wake">Wake Up — Start Day ${data.nextDay}</button>
        </div>
      </div>
    `;

    this.presentModal();
    if (cashDelta > 0) this.audio.playCoin();
    else this.audio.playUiClick();

    this.overlay.querySelector("#btn-ledger-wake")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onWakeUp?.();
    });
  }

  showWelcomeCard(initialName: string, onStart: (studioName: string) => void): void {
    this.close();
    this.onPauseChange(true);

    this.overlay.innerHTML = `
      <div class="modal-card welcome-card" id="welcome-studio-modal">
        <div class="modal-header">
          <div>
            <h3>Welcome to Kamakura Bay</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">A cozy Japanese indie game studio by the sea</div>
          </div>
          <span class="badge amber">Day 1 · Spring</span>
        </div>
        <div class="modal-body">
          <p class="welcome-letter">
            The morning tide is rolling in past Enoshima. You've traded the Tokyo commuter crush for a cedar-timber cottage with two glowing monitors, a warm veranda tea table, and a dream of shipping unforgettable pixel games.
          </p>
          <div class="field-row">
            <label for="inp-studio-name">Name Your Indie Studio</label>
            <div class="title-input-wrap">
              <input type="text" id="inp-studio-name" maxlength="36" value="${initialName.replace(/"/g, "&quot;")}" placeholder="Kamakura Lantern Works" />
              <button type="button" class="icon-mini-btn" id="btn-roll-studio" title="Generate cozy studio name">🎲</button>
            </div>
          </div>
          <button class="action-btn amber" id="btn-open-shoji">Open the Shoji Doors →</button>
        </div>
      </div>
    `;

    this.presentModal();
    const inp = this.overlay.querySelector<HTMLInputElement>("#inp-studio-name")!;
    this.overlay.querySelector("#btn-roll-studio")!.addEventListener("click", () => {
      this.audio.playUiClick();
      inp.value = generateCozyStudioName();
    });
    const launch = () => {
      this.audio.playTeaPour();
      const chosen = inp.value.trim() || "Kamakura Lantern Works";
      this.close();
      onStart(chosen);
    };
    this.overlay.querySelector("#btn-open-shoji")!.addEventListener("click", launch);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") launch();
    });
  }

  showMorningMail(mail: MorningMailItem, onClose?: () => void): void {
    this.close();
    this.onPauseChange(true);

    this.overlay.innerHTML = `
      <div class="modal-card" id="morning-mail-modal">
        <div class="modal-header">
          <div>
            <h3>✉ Morning Studio Mail</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">From: ${mail.from} (${mail.role})</div>
          </div>
          <span class="badge amber">${mail.tag}</span>
        </div>
        <div class="modal-body">
          <div class="mail-paper">
            <div class="mail-subject">${mail.subject}</div>
            <p class="mail-body">${mail.body}</p>
          </div>
          <button class="action-btn" id="btn-mail-close">Tuck Letter Into Corkboard</button>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    this.overlay.querySelector("#btn-mail-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onClose?.();
    });
  }

  showTrophyHall(
    studioName: string,
    tycoon: any,
    company: any,
    onClose?: () => void,
    onPlayCrt?: (product: any) => void,
    onHostAwards?: (product: any) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const history: any[] = tycoon?.history ?? [];
    const totalSalesCents = history.reduce((sum, p) => sum + Number(p.salesCents ?? 0), 0);
    const bestGame = history.reduce<any | null>((best, p) => (!best || (p.review?.score ?? 0) > (best.review?.score ?? 0) ? p : best), null);
    const keepsakes = getUnlockedKeepsakes();
    const storyState = loadStoryState();
    const unlockedSet = new Set(storyState.unlockedMilestones);
    const trophies = storyState.awardTrophies;

    // Build discovery-based 10x6 Combo Matrix from shipped history + Field Note 💡 Rumors!
    const discMap = new Map<string, string>();
    for (const p of history) {
      if (p.fit) discMap.set(`${p.topicId}:${p.typeId}`, String(p.fit));
    }
    const rumoredSet = getRumoredCombos();
    const activeRumors = [...rumoredSet].filter((k) => !discMap.has(k));
    const topicIds = Object.keys(TOPIC_THEME);
    const typeIds = Object.keys(TYPE_THEME);
    const fitSym: Record<string, { txt: string; cls: string }> = {
      great: { txt: "★", cls: "combo-cell-great" },
      good:  { txt: "○", cls: "combo-cell-good" },
      okay:  { txt: "△", cls: "combo-cell-okay" },
      bad:   { txt: "×", cls: "combo-cell-bad" },
    };

    const jamCarts = storyState.jamCartridges ?? [];
    const cartridgesHtml =
      history.length === 0 && jamCarts.length === 0
        ? `<div class="card-sub">Ship your first indie game to place its pixel cartridge in the ${studioName} Hall of Fame!</div>`
        : `<div class="trophy-grid">${history
            .map((p) => {
              const title = displayProductName(p);
              const sc = Number(p.review?.score ?? 0);
              const url = renderBoxArtDataUrl({
                productId: p.id,
                topicId: p.topicId,
                typeId: p.typeId,
                title,
                score: sc,
                isSequel: Boolean(p.sequel?.isSequel),
              });
              return `
                <div class="trophy-item">
                  <span class="box-art-wrap ${isGoldBoxArt(sc) ? "gold-foil" : ""}">
                    <img class="box-art-img" src="${url}" alt="${title}" />
                  </span>
                  <div class="trophy-item-title">${title}</div>
                  <div class="trophy-item-sub">★ ${sc}/10 · ${fmtMoney(p.salesCents ?? 0)}</div>
                  ${onPlayCrt ? `<button type="button" class="action-btn compact amber btn-trophy-crt" data-prod-id="${p.id}">▶ Play on CRT</button>` : ""}
                </div>
              `;
            })
            .join("")}${jamCarts
            .map((j) => {
              const url = renderBoxArtDataUrl({
                productId: j.id,
                topicId: j.topicId,
                typeId: j.typeId,
                title: j.title,
                score: j.score,
                shellId: j.shellId,
                stickerId: j.stickerId,
              });
              return `
                <div class="trophy-item jam-cart-item">
                  <span class="box-art-wrap ${isGoldBoxArt(j.score) ? "gold-foil" : ""}">
                    <img class="box-art-img" src="${url}" alt="${j.title}" />
                  </span>
                  <div class="trophy-item-title">${j.title}</div>
                  <div class="trophy-item-sub">⚡ Pier Jam · ★ ${j.score}/10</div>
                  ${onPlayCrt ? `<button type="button" class="action-btn compact amber btn-jam-crt" data-jam-id="${j.id}">▶ Play on CRT</button>` : ""}
                </div>
              `;
            })
            .join("")}</div>`;

    const matrixRows = topicIds
      .map((tid) => {
        const cells = typeIds
          .map((gid) => {
            const pairKey = `${tid}:${gid}`;
            const fit = discMap.get(pairKey);
            const isRumored = !fit && rumoredSet.has(pairKey);
            const cell = fit
              ? fitSym[fit] ?? { txt: "?", cls: "combo-cell-unk" }
              : isRumored
              ? { txt: "💡", cls: "combo-cell-rumor" }
              : { txt: "?", cls: "combo-cell-unk" };
            const titleTxt = fit ? fit : isRumored ? "Rumored Great Fit! (Kamakura Field Note)" : "Undiscovered";
            return `<td class="${cell.cls}" title="${topicName(tid)} × ${typeName(gid)}: ${titleTxt}">${cell.txt}</td>`;
          })
          .join("");
        return `<tr><td class="row-hdr">${topicName(tid)}</td>${cells}</tr>`;
      })
      .join("");

    const trophiesHtml =
      trophies.length > 0
        ? `<div class="section-label">🏆 Golden Cartridge Awards Trophies (${trophies.length})</div>
           <div class="btn-row-wrap">${trophies
             .map(
               (t) =>
                 `<span class="trophy-ribbon-chip ${t.won ? "won" : ""}">🏆 ${t.category}: "${t.gameTitle}" (Yr ${t.year})</span>`,
             )
             .join("")}</div>`
        : "";

    // Compute Studio Career Analytics summary chips
    const scoredGames = history.filter((p) => typeof p.review?.score === "number");
    const avgScore =
      scoredGames.length > 0
        ? (scoredGames.reduce((s, p) => s + Number(p.review.score), 0) / scoredGames.length).toFixed(1)
        : "—";
    const topicSales = new Map<string, number>();
    const typeSales = new Map<string, number>();
    for (const p of history) {
      const val = Math.max(1, Number(p.salesCents ?? 0));
      topicSales.set(p.topicId, (topicSales.get(p.topicId) ?? 0) + val);
      typeSales.set(p.typeId, (typeSales.get(p.typeId) ?? 0) + val);
    }
    const topTopicId = [...topicSales.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const topTypeId = [...typeSales.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const comboPct = Math.round((discMap.size / 60) * 100);
    const notesFound = storyState.discoveredFieldNotes.length;
    const goldenWins = trophies.filter((t) => t.won).length;

    const analyticsHtml = `
      <div class="section-label">📊 Studio Career Analytics</div>
      <div class="analytics-chips-row" id="career-analytics-chips">
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Lifetime Revenue</div>
          <div class="analytics-chip-val">${fmtMoney(totalSalesCents)}</div>
        </div>
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Avg Critic Score</div>
          <div class="analytics-chip-val">★ ${avgScore}${scoredGames.length ? "/10" : ""}</div>
        </div>
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Top Theme & Genre</div>
          <div class="analytics-chip-val">${topTopicId ? `${topicName(topTopicId)} · ${typeName(topTypeId ?? "")}` : "No Releases Yet"}</div>
        </div>
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Field Notes</div>
          <div class="analytics-chip-val">🌿 ${notesFound} / ${KAMAKURA_FIELD_NOTES.length}</div>
        </div>
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Combo Matrix</div>
          <div class="analytics-chip-val">★ ${comboPct}% (${discMap.size}/60)</div>
        </div>
        <div class="analytics-chip">
          <div class="analytics-chip-lbl">Golden Cartridges</div>
          <div class="analytics-chip-val">🏆 ${goldenWins}</div>
        </div>
      </div>
      <div class="analytics-chart-wrap">
        <canvas id="career-analytics-canvas" width="660" height="148"></canvas>
      </div>
    `;

    const milestonesHtml = `
      <div class="section-label">🏅 Studio Career Milestones (${unlockedSet.size} / ${CAREER_MILESTONES.length})</div>
      <div class="milestone-grid" id="career-milestone-grid">
        ${CAREER_MILESTONES.map((m) => {
          const done = unlockedSet.has(m.id);
          return `
            <div class="milestone-chip ${done ? "unlocked" : "locked"}" title="${m.desc}">
              <span class="milestone-ico">${m.icon}</span>
              <div class="milestone-meta">
                <div class="milestone-title">${m.title}</div>
                <div class="milestone-desc">${done ? "✓ Unlocked" : m.desc}</div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="trophy-hall-modal">
        <div class="modal-header">
          <div>
            <h3>🏆 ${studioName} — Hall of Fame & Combo Matrix</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">
              ${history.length} Shipped · Lifetime Sales ${fmtMoney(totalSalesCents)} · ★ ${company?.reputation ?? 0} Fans
              ${bestGame ? ` · Top Hit: "${displayProductName(bestGame)}" (${bestGame.review?.score}/10)` : ""}
            </div>
          </div>
          <button class="drawer-close" id="btn-trophy-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          ${trophiesHtml}
          ${analyticsHtml}
          <div class="section-label">Pixel Cartridge Collection (${history.length + jamCarts.length})</div>
          ${cartridgesHtml}
          ${milestonesHtml}
          ${
            keepsakes.length > 0
              ? `<div class="section-label">Studio Heart Keepsakes (${keepsakes.length})</div>
                 <div class="btn-row-wrap">${keepsakes.map((k) => `<span class="keepsake-chip">♥ ${k}</span>`).join("")}</div>`
              : ""
          }
          <div class="section-label">10 × 6 Combo Discovery Matrix (${discMap.size} / 60 Found${activeRumors.length ? ` · ${activeRumors.length} 💡 Rumored` : ""} · ★ Great · 💡 Rumor · ○ Good · △ Okay · × Tough)</div>
          <div style="overflow-x:auto">
            <table class="combo-matrix" id="combo-matrix-table">
              <thead>
                <tr>
                  <th>Theme \\ Genre</th>
                  ${typeIds.map((gid) => `<th>${typeName(gid)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>${matrixRows}</tbody>
            </table>
          </div>
          <div class="btn-grid-2">
            ${
              bestGame && onHostAwards
                ? `<button class="action-btn amber" id="btn-host-awards">🏆 Golden Cartridge Awards Night</button>`
                : `<div></div>`
            }
            <button class="action-btn" id="btn-trophy-done">Return to Studio</button>
          </div>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    const chartCanvas = this.overlay.querySelector<HTMLCanvasElement>("#career-analytics-canvas");
    if (chartCanvas) {
      this.drawCareerAnalyticsChart(chartCanvas, history);
    }
    const closeFn = () => {
      this.audio.playUiClick();
      this.close();
      onClose?.();
    };
    this.overlay.querySelector("#btn-trophy-close")!.addEventListener("click", closeFn);
    this.overlay.querySelector("#btn-trophy-done")!.addEventListener("click", closeFn);
    const awardsBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-host-awards");
    if (awardsBtn && bestGame && onHostAwards) {
      awardsBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.close();
        onHostAwards(bestGame);
      });
    }
    if (onPlayCrt) {
      this.overlay.querySelectorAll<HTMLButtonElement>(".btn-trophy-crt").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
          if (prod) {
            this.close();
            onPlayCrt(prod);
          }
        });
      });
      this.overlay.querySelectorAll<HTMLButtonElement>(".btn-jam-crt").forEach((btn) => {
        btn.addEventListener("click", () => {
          const jam = jamCarts.find((j) => j.id === btn.dataset.jamId) ?? jamCarts[0];
          if (jam) {
            this.close();
            onPlayCrt({
              id: jam.id,
              name: jam.title,
              topicId: jam.topicId,
              typeId: jam.typeId,
              review: { score: jam.score },
              shellId: jam.shellId,
              stickerId: jam.stickerId,
            });
          }
        });
      });
    }
  }

  showWorldMap(
    currentScene: SceneId,
    tier: 1 | 2,
    studioName: string,
    npcLocations: Record<SceneId, string[]>,
    onTravel: (scene: SceneId) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const locations: Array<{ id: SceneId; icon: string; name: string; subtitle: string; desc: string }> = [
      {
        id: "studio",
        icon: "🏠",
        name: tier === 2 ? `${studioName} (Ocean Loft)` : `${studioName} (Seaside Cottage)`,
        subtitle: "Home Studio · Desks & Veranda",
        desc: "Build pixel games with your team, sip matcha on the cedar deck, and pet Mikan.",
      },
      {
        id: "town",
        icon: "🏮",
        name: "Kamakura Coastal Lane",
        subtitle: "Haru's Coffee · Enoshima Game Shop",
        desc: "See your boxed cartridges in Aoi's storefront window, chat with Mei, and grab coastal coffee.",
      },
      {
        id: "shrine",
        icon: "⛩",
        name: "Bamboo Hill Shrine & Koi Garden",
        subtitle: "Torii Overlook · Omikuji · Koi Pond",
        desc: "Ring the cedar bell, hang a launch wish ema, draw a daily fortune slip, and feed the koi.",
      },
      {
        id: "expo",
        icon: "🎪",
        name: "Enoshima Lantern Pier Expo",
        subtitle: "CRT Playtest Booths · Harbor Stage",
        desc: "Showcase your shipped games on a glowing pier CRT and mingle with festival visitors.",
      },
    ];

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="world-map-modal">
        <div class="modal-header">
          <div>
            <h3>🗺 Kamakura Coastal Map</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Walk or fast-travel across the Shonan coast · Live neighbor tracker</div>
          </div>
          <button class="drawer-close" id="btn-map-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="map-grid">
            ${locations
              .map((loc) => {
                const isHere = loc.id === currentScene;
                const npcs = npcLocations[loc.id] ?? [];
                const chips = npcs
                  .map(
                    (id) =>
                      `<span class="map-npc-chip"><img src="${staffPortrait(id)}" alt="${staffName(id)}" />${staffName(id)}</span>`,
                  )
                  .join("");
                return `
                  <div class="map-card ${isHere ? "current" : ""}" data-scene="${loc.id}">
                    <div class="map-card-top">
                      <div>
                        <div class="map-card-title">${loc.icon} ${loc.name}</div>
                        <div class="map-card-sub">${loc.subtitle}</div>
                      </div>
                      ${isHere ? `<span class="badge great">Here</span>` : ""}
                    </div>
                    <div class="map-card-desc">${loc.desc}</div>
                    <div class="map-npc-row">${chips || `<span class="card-sub">Quiet sea breeze…</span>`}</div>
                    <button class="action-btn ${isHere ? "soft" : "amber"} btn-travel-scene" data-scene="${loc.id}" ${isHere ? "disabled" : ""}>
                      ${isHere ? "Currently Visiting" : `Travel to ${loc.name.split(" (")[0]} →`}
                    </button>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    this.overlay.querySelector("#btn-map-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelectorAll<HTMLButtonElement>(".btn-travel-scene").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.scene as SceneId;
        this.audio.playUiClick();
        this.close();
        onTravel(target);
      });
    });
  }

  showGameShop(
    studioName: string,
    tycoon: any,
    day: number,
    onOpenResearch: () => void,
    onBuyNiboshi?: () => void,
    onPlayCrt?: (product: any) => void,
    onClaimGift?: (giftName: string) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const history: any[] = tycoon?.history ?? [];
    const rival = tycoon?.rival;
    const niboshiOwned = loadStoryState().niboshiTreatsOwned;
    const { tokens: giftTokens, pouch } = syncDailyGiftToken(day);
    const shelfHtml =
      history.length === 0
        ? `<div class="card-sub">Aoi kept the front velvet stand warm for ${studioName}'s very first boxed release! Ship a game to see its pixel cartridge displayed here.</div>`
        : `<div class="trophy-grid">${history
            .slice(0, 6)
            .map((p) => {
              const title = displayProductName(p);
              const sc = Number(p.review?.score ?? 0);
              const url = renderBoxArtDataUrl({
                productId: p.id,
                topicId: p.topicId,
                typeId: p.typeId,
                title,
                score: sc,
                isSequel: Boolean(p.sequel?.isSequel),
              });
              return `
                <div class="trophy-item">
                  <span class="box-art-wrap ${isGoldBoxArt(sc) ? "gold-foil" : ""}">
                    <img class="box-art-img" src="${url}" alt="${title}" />
                  </span>
                  <div class="trophy-item-title">${title}</div>
                  <div class="trophy-item-sub">★ ${sc}/10 · ${fmtMoney(p.salesCents ?? 0)}</div>
                  ${onPlayCrt ? `<button type="button" class="action-btn compact amber btn-shop-crt" data-prod-id="${p.id}">▶ Play on CRT</button>` : ""}
                </div>
              `;
            })
            .join("")}</div>`;

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="game-shop-modal">
        <div class="modal-header">
          <div>
            <h3>🕹 Enoshima Indie Game Shop — Storefront Window</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Curated by Aoi · Kamakura Coastal Lane</div>
          </div>
          <button class="drawer-close" id="btn-shop-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="shop-keeper-note">
            <img src="${staffPortrait("aoi")}" alt="Aoi" />
            <div>
              <strong>Aoi says:</strong> "${
                history.length > 0
                  ? `Passersby keep stopping at the window to admire "${displayProductName(history[0])}"! Check out your pixel boxes under the spotlight.`
                  : `Welcome to Enoshima Indie Games! Once ${studioName} ships its first title, I'll place your boxed cartridge right on the front CRT stand!`
              }"
            </div>
          </div>
          <div class="section-label">Your Featured Storefront Cartridges (${history.length})</div>
          ${shelfHtml}
          ${
            rival
              ? `<div class="tomorrow-box"><div><strong>Rival Shelf Watch:</strong> ${rivalName(rival.shop)} is promoting a <strong>${topicName(rival.topicId)}</strong> title this season (-10% demand if launched head-to-head).</div></div>`
              : ""
          }
          <div class="section-label">🎁 Kamakura Regional Gift Stall (<span id="gift-tokens-left">${giftTokens}</span> Daily Gift Token${giftTokens === 1 ? "" : "s"} Available · Free Coastal Perk)</div>
          <div class="gift-stall-grid" id="gift-stall-grid">
            ${REGIONAL_GIFTS.map((g) => {
              const qty = Number(pouch[g.id] ?? 0);
              return `
                <div class="gift-stall-card">
                  <div class="gift-stall-top">
                    <span class="gift-stall-ico">${g.icon}</span>
                    <div>
                      <div class="gift-stall-name">${g.name} ${qty > 0 ? `<span class="badge great">×${qty}</span>` : ""}</div>
                      <div class="gift-stall-desc">${g.desc}</div>
                    </div>
                  </div>
                  <button type="button" class="action-btn compact ${giftTokens > 0 ? "amber" : "soft"} btn-claim-gift" data-gift-id="${g.id}" ${giftTokens > 0 ? "" : "disabled"}>
                    ${giftTokens > 0 ? "Pick Up (1 Token)" : "Come Back Tomorrow"}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
          <div class="tomorrow-box" style="display:block">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div>
                <strong>🐟 Mikan's Dried Niboshi Treats (Kamakura Counter Gift)</strong>
                <div class="card-sub" style="margin:2px 0 0">
                  ${niboshiOwned ? "Mikan is happily nibbling crispy coastal niboshi back at the studio! ♥" : "Crispy Kamakura anchovy treats from behind Aoi's counter—makes Mikan greet you with joyful pixel hearts!"}
                </div>
              </div>
              <button class="action-btn compact ${niboshiOwned ? "soft" : "amber"}" id="btn-get-niboshi" ${niboshiOwned ? "disabled" : ""}>
                ${niboshiOwned ? "✓ Niboshi in Studio" : "Pick Up for Mikan 🐟"}
              </button>
            </div>
          </div>
          <div class="btn-grid-2">
            <button class="action-btn amber" id="btn-shop-research">Browse Research Lab (Board)</button>
            <button class="action-btn soft" id="btn-shop-done">Step Back Outside</button>
          </div>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    this.overlay.querySelector("#btn-shop-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-shop-done")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-get-niboshi")!.addEventListener("click", () => {
      setNiboshiTreatsOwned(true);
      this.audio.playPurr();
      this.close();
      onBuyNiboshi?.();
    });
    this.overlay.querySelector("#btn-shop-research")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onOpenResearch();
    });
    if (onPlayCrt) {
      this.overlay.querySelectorAll<HTMLButtonElement>(".btn-shop-crt").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
          if (prod) {
            this.close();
            onPlayCrt(prod);
          }
        });
      });
    }
    this.overlay.querySelectorAll<HTMLButtonElement>(".btn-claim-gift").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.dataset.giftId || "";
        const res = claimRegionalGift(gid, day);
        if (!res.ok || !res.gift) return;
        this.audio.playCoin();
        onClaimGift?.(`${res.gift.icon} ${res.gift.name}`);
        // Re-render modal cleanly so pouch counts & token balance update immediately!
        this.showGameShop(studioName, tycoon, day, onOpenResearch, onBuyNiboshi, onPlayCrt, onClaimGift);
      });
    });
  }

  showShrineModal(
    day: number,
    favoredTopicNames: string[],
    onRingBell: () => void,
    onSaveWish: (wish: string) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const omikuji = drawDailyOmikuji(day, favoredTopicNames);
    const savedWish = getSavedEmaWish();

    this.overlay.innerHTML = `
      <div class="modal-card" id="shrine-modal">
        <div class="modal-header">
          <div>
            <h3>⛩ Bamboo Hill Shrine — Omikuji & Ema Board</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Day ${day} · Quiet Kamakura Hillside Overlook</div>
          </div>
          <button class="drawer-close" id="btn-shrine-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="omikuji-slip">
            <div class="omikuji-rank">${omikuji.rank}</div>
            <div class="omikuji-omen">"${omikuji.omen}"</div>
            <div class="omikuji-hint">✨ ${omikuji.hint}</div>
          </div>
          <div class="field-row">
            <label for="inp-ema-wish">Hang a Wooden Ema Launch Wish</label>
            <div class="title-input-wrap">
              <input type="text" id="inp-ema-wish" maxlength="48" value="${savedWish.replace(/"/g, "&quot;")}" placeholder="May our next cozy pixel game earn 10/10!" />
              <button type="button" class="action-btn compact amber" id="btn-save-ema">Hang Ema</button>
            </div>
          </div>
          <div class="btn-grid-2">
            <button class="action-btn amber" id="btn-ring-bell">🔔 Toss 5¥ & Ring Cedar Bell</button>
            <button class="action-btn soft" id="btn-shrine-done">Bow & Return</button>
          </div>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    this.overlay.querySelector("#btn-shrine-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-shrine-done")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-ring-bell")!.addEventListener("click", () => {
      onRingBell();
    });
    this.overlay.querySelector("#btn-save-ema")!.addEventListener("click", () => {
      const inp = this.overlay.querySelector<HTMLInputElement>("#inp-ema-wish")!;
      const saved = saveEmaWish(inp.value);
      inp.value = saved;
      this.audio.playCoin();
      onSaveWish(saved);
    });
  }

  showExpoBooth(
    tycoon: any,
    cashCents: number,
    onBookBooth: () => void,
    onDemoGame: (product: any) => void,
    onLaunchPierJam?: () => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const history: any[] = tycoon?.history ?? [];
    const expo = tycoon?.expo;
    const booked = Boolean(expo?.booked);
    const costCents = Number(expo?.costCents ?? 25000);
    const canBook = Boolean(expo && !booked && cashCents >= costCents);

    const demoGrid =
      history.length === 0
        ? `<div class="card-sub">Ship your first indie game to load its cartridge into the glowing Enoshima Pier CRT booth!</div>`
        : `<div class="trophy-grid">${history
            .slice(0, 6)
            .map((p) => {
              const title = displayProductName(p);
              const sc = Number(p.review?.score ?? 0);
              const url = renderBoxArtDataUrl({
                productId: p.id,
                topicId: p.topicId,
                typeId: p.typeId,
                title,
                score: sc,
                isSequel: Boolean(p.sequel?.isSequel),
              });
              return `
                <div class="trophy-item">
                  <span class="box-art-wrap ${isGoldBoxArt(sc) ? "gold-foil" : ""}">
                    <img class="box-art-img" src="${url}" alt="${title}" />
                  </span>
                  <div class="trophy-item-title">${title}</div>
                  <button class="action-btn compact amber btn-demo-crt" data-prod-id="${p.id}">▶ Demo & Play on CRT</button>
                </div>
              `;
            })
            .join("")}</div>`;

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="expo-booth-modal">
        <div class="modal-header">
          <div>
            <h3>🎪 Enoshima Pixel Expo — Pier CRT Showcase</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">
              ${booked ? "Your lantern booth is BOOKED for this season (+4 Fans & festival hype!)" : `Reserve an official Expo Booth (${fmtMoney(costCents)}) or run an open pier CRT demo`}
            </div>
          </div>
          <button class="drawer-close" id="btn-expo-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="section-label">Choose a Shipped Cartridge to Showcase on the Pier CRT</div>
          ${demoGrid}
          <div class="btn-grid-2">
            <button class="action-btn ${booked ? "soft" : "amber"}" id="btn-expo-book" ${canBook ? "" : "disabled"}>
              ${booked ? "✓ Season Expo Booth Booked" : `Book Official Expo Booth (${fmtMoney(costCents)})`}
            </button>
            ${
              onLaunchPierJam
                ? `<button class="action-btn amber" id="btn-expo-pier-jam">⚡ 48-Hour Pier Game Jam</button>`
                : `<button class="action-btn soft" id="btn-expo-done">Return to Pier</button>`
            }
          </div>
          ${onLaunchPierJam ? `<button class="action-btn soft" id="btn-expo-done">Return to Pier</button>` : ""}
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    this.overlay.querySelector("#btn-expo-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-expo-done")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });
    this.overlay.querySelector("#btn-expo-book")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onBookBooth();
    });
    const jamBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-expo-pier-jam");
    if (jamBtn && onLaunchPierJam) {
      jamBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.close();
        onLaunchPierJam();
      });
    }
    this.overlay.querySelectorAll<HTMLButtonElement>(".btn-demo-crt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
        this.close();
        if (prod) onDemoGame(prod);
      });
    });
  }

  /**
   * Kamakura Studio Chronicle / Story Journal Modal:
   * Displays active Chapter (1-5), custom Studio Motto, Key Story Decisions,
   * Kamakura friendship progress, Year 1 Scrapbook Keepsake, and Replay Cutscene controls!
   */
  showStoryJournal(
    ctx: StoryRuntimeContext,
    onReplayChapter: (chapter: ChapterNum) => void,
    onReplayHeart: (charId: string, level: 2 | 4, title: string, beats: CutsceneBeat[]) => void,
    activeSeason?: SeasonId,
    onPreviewSeason?: (season: SeasonId) => void,
    onLaunchPierJam?: () => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const storyState = loadStoryState();
    const active = getActiveChapterProgress(ctx, storyState);
    const motto = computeStudioMotto(storyState.storyFlags);
    const seenSet = new Set(storyState.seenChapters);
    const unlockedHearts = getUnlockedHeartScenes();

    const chaptersHtml = CHAPTER_CATALOG.map((ch) => {
      const seen = seenSet.has(ch.chapter);
      const isCurrent = ch.chapter === active.chapter;
      const badge = seen
        ? `<span class="badge great">✓ Experienced</span>`
        : isCurrent
        ? `<span class="badge amber">★ Active Chapter</span>`
        : `<span class="badge">🔒 Upcoming</span>`;
      return `
        <div class="journal-chapter-card ${seen ? "seen" : isCurrent ? "current" : "locked"}">
          <div class="card-title">
            <span>Ch. ${ch.chapter} · ${ch.title}</span>
            ${badge}
          </div>
          <div class="card-sub">${ch.subtitle}</div>
          <div class="journal-chapter-foot">
            <span class="journal-hint">${seen ? "Unlocked in Chronicle" : `Milestone: ${ch.milestoneHint}`}</span>
            ${
              seen
                ? `<button class="action-btn compact amber btn-replay-chapter" data-chapter="${ch.chapter}">▶ Replay Cutscene</button>`
                : ""
            }
          </div>
        </div>
      `;
    }).join("");

    const decisionsHtml =
      storyState.decisions.length === 0
        ? `<div class="card-sub">Your defining studio decisions from Chapters 2 & 4 and afternoon veranda visitors will be inked here!</div>`
        : storyState.decisions
            .map(
              (d) => `
              <div class="journal-decision-row">
                <div class="journal-decision-top">
                  <strong>${d.label}</strong>
                  <span class="badge">Day ${d.day}</span>
                </div>
                <div class="card-sub" style="margin:2px 0 0">${d.summary}</div>
              </div>
            `,
            )
            .join("");

    const friendIds = ["mira", "theo", "creative", "haru", "ren", "kaito", "aoi", "kenji", "mei"];
    const friendsHtml = friendIds
      .map((id) => {
        const rec = getFriendship(id);
        const heartsStr = "♥".repeat(rec.hearts) + "♡".repeat(Math.max(0, 5 - rec.hearts));
        const replays = unlockedHearts.filter((h) => h.charId === id);
        return `
          <div class="journal-friend-card">
            <img src="${staffPortrait(id)}" alt="${staffName(id)}" />
            <div class="journal-friend-info">
              <div class="journal-friend-name">${staffName(id)}</div>
              <div class="hearts-row" style="font-size:11px">${heartsStr}</div>
              ${
                replays.length > 0
                  ? `<div class="journal-heart-replays">${replays
                      .map(
                        (r) =>
                          `<button class="action-btn compact soft btn-replay-heart" data-char="${r.charId}" data-level="${r.level}">▶ ${r.level}♥ Scene</button>`,
                      )
                      .join("")}</div>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="story-journal-modal">
        <div class="modal-header">
          <div>
            <h3>📖 ${ctx.studioName} — Kamakura Studio Chronicle</h3>
            <div style="font-size:11.5px;opacity:0.9;margin-top:2px">
              ${active.title} · <em>${motto}</em>
            </div>
          </div>
          <button class="drawer-close" id="btn-journal-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body" style="max-height:74vh;overflow-y:auto">
          ${
            storyState.scrapbookUnlocked
              ? `<div class="journal-scrapbook-banner">🏆 <strong>Kamakura Year 1 Scrapbook Keepsake Unlocked!</strong> Signed by all 10 friends under the swaying lanterns of Enoshima Pier.</div>`
              : `<div class="card-sub" style="margin-bottom:4px"><strong>Next Narrative Milestone:</strong> ${active.shortGoal}</div>`
          }

          ${
            storyState.awardTrophies.length > 0
              ? `<div class="section-label">🏆 Golden Cartridge Trophies (${storyState.awardTrophies.length})</div>
                 <div class="btn-row-wrap" style="margin-bottom:4px">${storyState.awardTrophies
                   .map((t) => `<span class="trophy-ribbon-chip ${t.won ? "won" : ""}">🏆 ${t.category}: "${t.gameTitle}"</span>`)
                   .join("")}</div>`
              : ""
          }

          <div class="section-label">7-Chapter Kamakura Story Arc (${storyState.seenChapters.length} / ${CHAPTER_CATALOG.length} Chapters · ✦ ${storyState.discoveredFieldNotes.length} / ${KAMAKURA_FIELD_NOTES.length} Field Notes · 🏅 ${storyState.unlockedMilestones.length} / ${CAREER_MILESTONES.length} Milestones)</div>
          ${
            onLaunchPierJam && (storyState.seenChapters.includes(7) || storyState.jamCartridges.length > 0)
              ? `<button class="action-btn amber" id="btn-journal-pier-jam">⚡ Launch 48-Hour Enoshima Pier Game Jam (${storyState.jamCartridges.length} Jam Cart${storyState.jamCartridges.length === 1 ? "" : "s"} Built)</button>`
              : ""
          }
          <div class="journal-chapters-list">${chaptersHtml}</div>

          <div class="section-label">Key Story Decisions (${storyState.decisions.length})</div>
          <div class="journal-decisions-list">${decisionsHtml}</div>

          <div class="section-label">Kamakura Friendships & Heart Cutscenes (${unlockedHearts.length} Unlocked)</div>
          <div class="journal-friends-grid">${friendsHtml}</div>

          ${
            onPreviewSeason
              ? `<div class="section-label">🌸☀🍁❄ Kamakura 4-Season Coastal Preview</div>
                 <div class="season-preview-row">
                   ${(
                     [
                       ["spring", "🌸 Spring"],
                       ["summer", "☀ Summer"],
                       ["fall", "🍁 Fall"],
                       ["winter", "❄ Winter"],
                     ] as Array<[SeasonId, string]>
                   )
                     .map(
                       ([sid, lbl]) =>
                         `<button type="button" class="action-btn compact ${activeSeason === sid ? "amber" : "soft"} btn-preview-season" data-season="${sid}">${lbl}</button>`,
                     )
                     .join("")}
                 </div>`
              : ""
          }

          <button class="action-btn" id="btn-journal-done">Back to Kamakura</button>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();

    const closeModal = () => {
      this.audio.playUiClick();
      this.close();
    };
    this.overlay.querySelector("#btn-journal-close")!.addEventListener("click", closeModal);
    this.overlay.querySelector("#btn-journal-done")!.addEventListener("click", closeModal);

    this.overlay.querySelectorAll<HTMLButtonElement>(".btn-replay-chapter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = Number(btn.dataset.chapter) as ChapterNum;
        this.close();
        onReplayChapter(ch);
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>(".btn-replay-heart").forEach((btn) => {
      btn.addEventListener("click", () => {
        const charId = btn.dataset.char || "";
        const lvl = Number(btn.dataset.level) as 2 | 4;
        const found = unlockedHearts.find((h) => h.charId === charId && h.level === lvl);
        if (found) {
          this.close();
          onReplayHeart(found.charId, found.level, found.title, found.richBeats);
        }
      });
    });

    const jJamBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-journal-pier-jam");
    if (jJamBtn && onLaunchPierJam) {
      jJamBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.close();
        onLaunchPierJam();
      });
    }

    if (onPreviewSeason) {
      this.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-season").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = (btn.dataset.season || "spring") as SeasonId;
          this.audio.playUiClick();
          onPreviewSeason(sid);
          this.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-season").forEach((b) => {
            const isSel = b.dataset.season === sid;
            b.classList.toggle("amber", isSel);
            b.classList.toggle("soft", !isSel);
          });
        });
      });
    }
  }

  /**
   * Zero-Friction Studio Guide & Controls Modal (? shortcut):
   * Clean keyboard/touch controls grid + 3-bullet "How to Hit 10/10" guide!
   */
  showStudioGuide(opts?: { calmMotion?: boolean; onToggleCalmMotion?: () => boolean }): void {
    this.close();
    this.onPauseChange(true);

    let calmOn = Boolean(opts?.calmMotion);
    const shortcuts: Array<[string, string]> = [
      ["WASD / Tap", "Walk Founder across the diorama"],
      ["Click / Tap", "Talk to neighbors, stations, sparkles & bugs"],
      ["Space", "Pause or resume the coastal day clock"],
      ["M", "Open Kamakura World Map (4 coastal scenes)"],
      ["J", "Open Kamakura Studio Chronicle (Chapters 1–7)"],
      ["1 – 4", "Open Projects, Team, Studio, or Board tab"],
      ["Z", "Toggle 1× Overview / 1.5× Cozy Close-Up"],
      ["P", "Photo Mode (clean hud-free postcard shot)"],
      ["E", "Use glowing walk-off scene exit portal"],
      ["?", "Open this Studio Guide & Controls card"],
    ];

    this.overlay.innerHTML = `
      <div class="modal-card wide" id="studio-guide-modal">
        <div class="modal-header">
          <div>
            <h3>? Kamakura Studio Guide & Controls</h3>
            <div style="font-size:11.5px;opacity:0.88;margin-top:2px">100% Offline · Auto-Saved in OPFS SQLite · Cozy Pixel Studio Tycoon</div>
          </div>
          <button class="drawer-close" id="btn-guide-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="section-label">★ How to Hit a 10/10 Gold-Foil Cartridge</div>
          <div class="guide-tip-list">
            <div class="guide-tip-item">
              <strong>1. Sketch Kamakura Field Notes (✦)</strong> — Click glinting sparkles across all 5 coastal scenes to unlock genuine <strong>💡 Great Combo Rumors</strong> on your Pitch Grid & 10×6 Discovery Matrix.
            </div>
            <div class="guide-tip-item">
              <strong>2. Ride Seasonal Trends & Sparks</strong> — Pick <strong>🔥 +20% Trend</strong> themes, dodge <strong>⚠ -10% Rival</strong> clashes, and answer Mid-Build Creative Direction Spark cards!
            </div>
            <div class="guide-tip-item">
              <strong>3. Ship Clean with Zero Bugs</strong> — Swat jittering desk bugs (🐞) or arm <em>Squash Bugs</em> before launch; balanced Design, Code & Hype earns Gold Foil 9–10/10 reviews!
            </div>
          </div>

          <div class="section-label">🌿 Comfort & Accessibility (Reduced Motion)</div>
          <div class="tomorrow-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div style="flex:1;min-width:200px">
              <strong>Calm Motion Mode</strong>
              <div class="card-sub" style="margin:2px 0 0">Gently softens wind sway, ocean shimmer, drifting petals, and icon bob while keeping every pixel crisp.</div>
            </div>
            <button type="button" class="action-btn compact ${calmOn ? "amber" : "soft"}" id="btn-toggle-calm-motion">
              ${calmOn ? "🌿 Motion: Calm" : "🌊 Motion: Living"}
            </button>
          </div>

          <div class="section-label">⌨ Controls & Shortcuts (Desktop & Touch)</div>
          <div class="guide-shortcut-grid">
            ${shortcuts
              .map(
                ([k, desc]) =>
                  `<div class="guide-shortcut-row"><kbd>${k}</kbd><span>${desc}</span></div>`,
              )
              .join("")}
          </div>

          <button class="action-btn" id="btn-guide-done">Got It — Back to Kamakura!</button>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playUiClick();
    const calmBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-toggle-calm-motion");
    if (calmBtn && opts?.onToggleCalmMotion) {
      calmBtn.addEventListener("click", () => {
        calmOn = opts.onToggleCalmMotion!();
        calmBtn.textContent = calmOn ? "🌿 Motion: Calm" : "🌊 Motion: Living";
        calmBtn.classList.toggle("amber", calmOn);
        calmBtn.classList.toggle("soft", !calmOn);
        this.audio.playUiClick();
      });
    }
    const closeFn = () => {
      this.audio.playUiClick();
      this.close();
    };
    this.overlay.querySelector("#btn-guide-close")!.addEventListener("click", closeFn);
    this.overlay.querySelector("#btn-guide-done")!.addEventListener("click", closeFn);
  }

  /**
   * Animated Game Dev Story-style Annual Kamakura Golden Cartridge Awards Ceremony!
   * Presents 3 nominees with pixel box-art, suspenseful drumroll, envelope reveal,
   * confetti sparkle burst, team acceptance quote, and saves a permanent Golden Trophy!
   */
  showAwardsCeremony(
    opts: {
      studioName: string;
      product: any;
      hiredIds: string[];
      year: number;
      day: number;
      markYearSeen?: boolean;
    },
    onComplete?: (record: AwardTrophyRecord) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    const p = opts.product;
    const gameTitle = displayProductName(p);
    const bracket = computeAwardBracket(Number(p?.review?.score ?? 7));
    const score = bracket.playerScore;
    const category = bracket.category;
    const playerWins = bracket.playerWins;

    const playerArt = renderBoxArtDataUrl({
      productId: p?.id,
      topicId: p?.topicId || "gaming",
      typeId: p?.typeId || "course",
      title: gameTitle,
      score,
      isSequel: Boolean(p?.sequel?.isSequel),
    });
    const meiArt = renderBoxArtDataUrl({
      topicId: "dating",
      typeId: "software",
      title: "Kitsune Lantern Blade",
      score: bracket.meiScore,
    });
    const kuroArt = renderBoxArtDataUrl({
      topicId: "crypto",
      typeId: "coaching",
      title: "Kurogane Protocol IX",
      score: bracket.kuroScore,
    });

    const speakerId = opts.hiredIds.includes("creative")
      ? "creative"
      : opts.hiredIds.includes("theo")
      ? "theo"
      : opts.hiredIds.includes("mira")
      ? "mira"
      : "haru";
    const quotes: Record<string, string> = {
      mira: `We built '${gameTitle}' on a sunlit cedar deck with zero crunch and pure heart—this Golden Cartridge belongs to all of Kamakura!`,
      theo: `Every frame locked at 60fps, every pixel hand-placed by the sea! Thank you to every player who picked up '${gameTitle}'!`,
      creative: `Seeing our box art shine on the Kamakura Town Hall stage feels like a dream—let's keep painting pixel worlds together!`,
      haru: `From a quiet coastal workshop and warm Uji matcha to the Golden Cartridge spotlight—grandfather would be beaming tonight!`,
    };

    const record: AwardTrophyRecord = {
      id: `award_${p?.id ?? gameTitle}_y${opts.year}`,
      productId: String(p?.id ?? "custom"),
      gameTitle,
      topicId: String(p?.topicId ?? "gaming"),
      typeId: String(p?.typeId ?? "course"),
      score,
      category,
      year: opts.year,
      day: opts.day,
      won: playerWins,
    };
    recordAwardCeremony(record, Boolean(opts.markYearSeen));

    const confettiPieces = Array.from({ length: 18 }, (_, i) => {
      const left = 6 + ((i * 19) % 88);
      const delay = ((i % 6) * 0.12).toFixed(2);
      const colors = ["#ffd952", "#ff7c98", "#5ae8d5", "#fff5d6", "#ff9f43"];
      return `<span class="award-confetti-piece" style="left:${left}%;animation-delay:${delay}s;background:${colors[i % colors.length]}"></span>`;
    }).join("");

    this.overlay.innerHTML = `
      <div class="modal-card wide awards-modal-card" id="awards-ceremony-modal">
        <div class="awards-stage-header">
          <div>
            <div class="awards-kicker">ANNUAL KAMAKURA INDIE SHOWCASE · YEAR ${opts.year}</div>
            <h3>🏆 Golden Cartridge Awards Ceremony</h3>
            <div class="awards-category-pill">${category}</div>
          </div>
          <button class="drawer-close" id="btn-awards-close" aria-label="Close">×</button>
        </div>

        <div class="modal-body awards-stage-body">
          <div class="awards-confetti-layer" id="awards-confetti">${confettiPieces}</div>

          <div class="awards-nominee-grid">
            <div class="awards-nominee-card" id="nominee-player">
              <span class="box-art-wrap ${isGoldBoxArt(score) ? "gold-foil" : ""}">
                <img class="box-art-img lg" src="${playerArt}" alt="${gameTitle}" />
              </span>
              <div class="awards-nominee-studio">${opts.studioName}</div>
              <div class="awards-nominee-title">${gameTitle}</div>
              <div class="badge ${score >= 8 ? "great" : "amber"}">★ ${score}/10</div>
            </div>

            <div class="awards-nominee-card" id="nominee-mei">
              <span class="box-art-wrap">
                <img class="box-art-img lg" src="${meiArt}" alt="Kitsune Lantern Blade" />
              </span>
              <div class="awards-nominee-studio">Kitsune Softworks (Mei)</div>
              <div class="awards-nominee-title">Kitsune Lantern Blade</div>
              <div class="badge">★ ${bracket.meiScore}/10</div>
            </div>

            <div class="awards-nominee-card" id="nominee-kurogane">
              <span class="box-art-wrap">
                <img class="box-art-img lg" src="${kuroArt}" alt="Kurogane Protocol IX" />
              </span>
              <div class="awards-nominee-studio">Kurogane Corp Tokyo</div>
              <div class="awards-nominee-title">Kurogane Protocol IX</div>
              <div class="badge">★ ${bracket.kuroScore}/10</div>
            </div>
          </div>

          <div class="awards-drumroll-box" id="awards-drumroll">
            🥁 Drumroll across Kamakura Town Hall… Opening the sealed Golden Envelope!
          </div>

          <div class="awards-winner-reveal" id="awards-winner-reveal">
            <div class="awards-winner-banner">
              🏆 ${playerWins ? `WINNER: "${gameTitle}" by ${opts.studioName}!` : `WINNER: "Kitsune Lantern Blade" · Finalist: "${gameTitle}"`}
            </div>
            <div class="shop-keeper-note" style="margin-top:8px">
              <img src="${staffPortrait(speakerId)}" alt="${staffName(speakerId)}" />
              <div>
                <strong>${staffName(speakerId)} accepts the Golden Cartridge:</strong>
                <div style="margin-top:3px">"${quotes[speakerId] ?? quotes.haru}"</div>
              </div>
            </div>
            <div class="awards-trophy-note">✨ Permanent Golden Cartridge Trophy mounted in your Hall of Fame & Studio Chronicle!</div>
          </div>

          <div class="btn-grid-2">
            <button class="action-btn amber" id="btn-awards-reveal">✉ Open Golden Envelope</button>
            <button class="action-btn" id="btn-awards-done">Accept Trophy & Return 🏆</button>
          </div>
        </div>
      </div>
    `;

    this.presentModal();
    this.audio.playAwardDrumroll();

    let revealed = false;
    const revealWinner = () => {
      if (revealed) return;
      revealed = true;
      const drumEl = this.overlay.querySelector<HTMLElement>("#awards-drumroll");
      const revEl = this.overlay.querySelector<HTMLElement>("#awards-winner-reveal");
      const confettiEl = this.overlay.querySelector<HTMLElement>("#awards-confetti");
      const winnerCard = this.overlay.querySelector<HTMLElement>(playerWins ? "#nominee-player" : "#nominee-mei");
      const revBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-awards-reveal");
      if (drumEl) drumEl.style.display = "none";
      if (revEl) revEl.classList.add("revealed");
      if (confettiEl) confettiEl.classList.add("active");
      if (winnerCard) winnerCard.classList.add("winner");
      if (revBtn) {
        revBtn.disabled = true;
        revBtn.textContent = "🏆 Golden Envelope Opened!";
      }
      this.audio.playMilestoneFanfare();
    };

    const timer = window.setTimeout(revealWinner, 900);
    this.timers.push(timer);

    const closeFn = () => {
      this.audio.playUiClick();
      this.close();
      onComplete?.(record);
    };
    this.overlay.querySelector("#btn-awards-reveal")!.addEventListener("click", revealWinner);
    this.overlay.querySelector("#btn-awards-close")!.addEventListener("click", closeFn);
    this.overlay.querySelector("#btn-awards-done")!.addEventListener("click", closeFn);
  }

  /**
   * Playable 48-Hour Enoshima Pier Game Jam Mini-Event (Year 2 / Chapter 7):
   * 3-beat interactive sprint: Hour 0 Wild Modifier -> Hour 24 Midnight Crisis ->
   * Hour 48 Pier Reveal minting a permanent playable Jam Edition Cartridge!
   */
  showPierGameJam(
    opts: { studioName: string; day: number },
    onComplete?: (jam: JamCartridgeRecord) => void,
    onPlayJamCrt?: (jam: JamCartridgeRecord) => void,
  ): void {
    this.close();
    this.onPauseChange(true);

    let step: 0 | 1 | 2 = 0;
    let pickedMod = PIER_JAM_MODIFIERS[0];
    let pickedCrisis: { id: string; label: string; bonus: number; speakerId: string; reaction: string } | null = null;
    let mintedJam: JamCartridgeRecord | null = null;

    const render = () => {
      let bodyHtml = "";
      if (step === 0) {
        bodyHtml = `
          <div class="jam-clock-pill">⏱ HOUR 00 / 48 · ENOSHIMA LANTERN PIER</div>
          <div class="shop-keeper-note">
            <img src="${staffPortrait("mei")}" alt="Mei" />
            <div><strong>Mei (Kitsune Softworks):</strong> "Lanterns are lit and twelve CRTs are humming! Draw a wild coastal jam modifier for ${opts.studioName}'s 48-hour sprint!"</div>
          </div>
          <div class="jam-choice-grid">
            ${PIER_JAM_MODIFIERS.map((m) => {
              const art = renderBoxArtDataUrl({
                topicId: m.topicId,
                typeId: m.typeId,
                title: m.title,
                shellId: m.shellId,
                stickerId: m.stickerId,
              });
              return `
                <button type="button" class="jam-choice-card" data-jam-mod="${m.id}">
                  <span class="box-art-wrap"><img class="box-art-img" src="${art}" alt="${m.title}" /></span>
                  <div style="flex:1;text-align:left">
                    <div class="jam-choice-title">${m.icon} ${m.label}</div>
                    <div class="jam-choice-sub"><strong>${m.title}</strong> — ${m.pitch}</div>
                  </div>
                </button>
              `;
            }).join("")}
          </div>
        `;
      } else if (step === 1) {
        bodyHtml = `
          <div class="jam-clock-pill">🌙 HOUR 24 / 48 · MIDNIGHT RAMEN & SYNTH CRISIS</div>
          <div class="shop-keeper-note">
            <img src="${staffPortrait("mira")}" alt="Mina" />
            <div><strong>Mina & Theo:</strong> "Whoa—'${pickedMod.title}' already plays like magic, but the crowd at the taiyaki stall is peeking over our shoulders! What's our midnight finishing move?"</div>
          </div>
          <div class="jam-crisis-grid">
            <button type="button" class="jam-crisis-btn" data-crisis="synth">
              <img src="${staffPortrait("ren")}" alt="Ren" />
              <div>
                <strong>♪ Let Ren Drop a 16-Bit FM Boss Track</strong>
                <div class="card-sub">Sample the Enoden crossing bell + pier waves for unforgettable festival hype!</div>
              </div>
            </button>
            <button type="button" class="jam-crisis-btn" data-crisis="shader">
              <img src="${staffPortrait("theo")}" alt="Theo" />
              <div>
                <strong>⚡ Let Theo Write a 60fps Pixel Shader Trick</strong>
                <div class="card-sub">Lock razor-sharp scanline parallax & silky screen-shake for pure arcade feel!</div>
              </div>
            </button>
          </div>
        `;
      } else if (mintedJam) {
        const jamArt = renderBoxArtDataUrl({
          productId: mintedJam.id,
          topicId: mintedJam.topicId,
          typeId: mintedJam.typeId,
          title: mintedJam.title,
          score: mintedJam.score,
          shellId: mintedJam.shellId,
          stickerId: mintedJam.stickerId,
        });
        bodyHtml = `
          <div class="jam-clock-pill complete">🌅 HOUR 48 / 48 · PIER SHOWCASE COMPLETE!</div>
          <div class="jam-reveal-card">
            <span class="box-art-wrap ${isGoldBoxArt(mintedJam.score) ? "gold-foil" : ""}">
              <img class="box-art-img lg" src="${jamArt}" alt="${mintedJam.title}" />
            </span>
            <div style="flex:1">
              <div class="awards-winner-banner" style="text-align:left;padding:6px 10px;font-size:13px">
                ⚡ JAM EDITION: "${mintedJam.title}" · ★ ${mintedJam.score}/10
              </div>
              <div class="card-sub" style="margin-top:6px">
                <strong>Prompt:</strong> ${mintedJam.modifierLabel}<br/>
                <strong>Midnight Spark:</strong> ${mintedJam.crisisLabel}
              </div>
              <div class="card-sub" style="margin-top:4px;color:#1f5c31;font-weight:700">
                ✓ Permanently mounted in your Hall of Fame & playable on the 16-Bit CRT!
              </div>
            </div>
          </div>
          ${
            pickedCrisis
              ? `<div class="shop-keeper-note">
                   <img src="${staffPortrait(pickedCrisis.speakerId)}" alt="${staffName(pickedCrisis.speakerId)}" />
                   <div><strong>${staffName(pickedCrisis.speakerId)}:</strong> "${pickedCrisis.reaction}"</div>
                 </div>`
              : ""
          }
          <div class="btn-grid-2">
            <button type="button" class="action-btn amber" id="btn-jam-play-crt">▶ Play Jam Cart on 16-Bit CRT</button>
            <button type="button" class="action-btn" id="btn-jam-done">Mount in Hall of Fame 🏆</button>
          </div>
        `;
      }

      this.overlay.innerHTML = `
        <div class="modal-card wide" id="pier-game-jam-modal">
          <div class="awards-stage-header" style="background:linear-gradient(135deg,#1d4547 0%,#263759 100%);border-bottom-color:#7ce8ff">
            <div>
              <div class="awards-kicker">SHONAN YEAR 2 SPECIAL EVENT · ENOSHIMA PIER</div>
              <h3>⚡ 48-Hour Enoshima Pier Game Jam</h3>
            </div>
            <button class="drawer-close" id="btn-jam-close" aria-label="Close">×</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      `;
      this.applyDialogAttrs("48-Hour Enoshima Pier Game Jam");

      this.overlay.querySelector("#btn-jam-close")!.addEventListener("click", () => {
        this.audio.playUiClick();
        this.close();
      });

      this.overlay.querySelectorAll<HTMLButtonElement>(".jam-choice-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = PIER_JAM_MODIFIERS.find((m) => m.id === btn.dataset.jamMod);
          if (!found) return;
          pickedMod = found;
          step = 1;
          this.audio.playUiClick();
          render();
        });
      });

      this.overlay.querySelectorAll<HTMLButtonElement>(".jam-crisis-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kind = btn.dataset.crisis;
          pickedCrisis =
            kind === "synth"
              ? {
                  id: "synth",
                  label: "Ren's 16-Bit FM Boss Track",
                  bonus: 1,
                  speakerId: "ren",
                  reaction: "Every single passerby on the pier started clapping on the downbeat! Best all-nighter in Kamakura!",
                }
              : {
                  id: "shader",
                  label: "Theo's 60fps Pixel Shader Trick",
                  bonus: 1,
                  speakerId: "theo",
                  reaction: "Locked 60fps on the pier CRT with zero frame drops—Mei asked to peek at our shader notes!",
                };
          mintedJam = {
            id: `jam_${pickedMod.id}_d${opts.day}`,
            title: pickedMod.title,
            topicId: pickedMod.topicId,
            typeId: pickedMod.typeId,
            modifierLabel: pickedMod.label,
            crisisLabel: pickedCrisis.label,
            score: 9,
            shellId: pickedMod.shellId,
            stickerId: pickedMod.stickerId,
            day: opts.day,
          };
          recordJamCartridge(mintedJam);
          step = 2;
          this.audio.playMilestoneFanfare();
          onComplete?.(mintedJam);
          render();
        });
      });

      const playBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-jam-play-crt");
      if (playBtn && mintedJam) {
        const jamSnap = mintedJam;
        playBtn.addEventListener("click", () => {
          this.audio.playUiClick();
          this.close();
          onPlayJamCrt?.(jamSnap);
        });
      }
      const doneBtn = this.overlay.querySelector<HTMLButtonElement>("#btn-jam-done");
      if (doneBtn) {
        doneBtn.addEventListener("click", () => {
          this.audio.playUiClick();
          this.close();
        });
      }
    };

    this.presentModal();
    this.audio.playUiClick();
    render();
  }

  /** Renders a crisp offline pixel-styled Revenue Bar + Critic Score Star-Line Trajectory Chart. */
  private drawCareerAnalyticsChart(canvas: HTMLCanvasElement, history: any[]): void {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Warm parchment background + cedar border
    ctx.fillStyle = "#fbf3e3";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#cfb48d";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    // Legend header
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#4c3621";
    ctx.fillText("REVENUE & CRITIC SCORE TRAJECTORY", 14, 17);

    // Legend swatches (right-aligned)
    ctx.fillStyle = "#2d7c73";
    ctx.fillRect(W - 210, 9, 10, 8);
    ctx.fillStyle = "#3e2b19";
    ctx.font = "10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("Revenue ($)", W - 196, 17);

    ctx.fillStyle = "#d98218";
    ctx.fillRect(W - 108, 12, 12, 3);
    ctx.fillStyle = "#3e2b19";
    ctx.fillText("Score (/10)", W - 92, 17);

    const padL = 52;
    const padR = 38;
    const padT = 28;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    // Horizontal grid lines (0, 5/10, 10/10)
    ctx.strokeStyle = "rgba(130, 96, 62, 0.22)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = Math.round(padT + (plotH * i) / 4) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
    }

    // History is newest-first in harness; chart runs chronologically left -> right
    const games = [...history].reverse().slice(-10);
    if (games.length === 0) {
      ctx.fillStyle = "#7a5b3b";
      ctx.font = "12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Ship your first Kamakura cartridge to chart studio revenue & review trajectory!", W / 2, padT + plotH / 2 + 4);
      ctx.textAlign = "left";
      return;
    }

    const maxRev = Math.max(10000, ...games.map((g) => Number(g.salesCents ?? 0)));
    // Left Y-axis revenue labels
    ctx.fillStyle = "#6c5035";
    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "right";
    ctx.fillText(fmtMoney(maxRev), padL - 6, padT + 4);
    ctx.fillText(fmtMoney(maxRev / 2), padL - 6, padT + plotH / 2 + 3);
    ctx.fillText("$0", padL - 6, padT + plotH + 3);

    // Right Y-axis score labels
    ctx.textAlign = "left";
    ctx.fillStyle = "#a35a08";
    ctx.fillText("10★", W - padR + 5, padT + 4);
    ctx.fillText("5★", W - padR + 5, padT + plotH / 2 + 3);
    ctx.fillText("0★", W - padR + 5, padT + plotH + 3);

    const slotW = plotW / Math.max(1, games.length);
    const barW = Math.max(14, Math.min(44, Math.floor(slotW * 0.54)));
    const pts: Array<{ x: number; y: number; score: number }> = [];

    games.forEach((g, idx) => {
      const cx = Math.round(padL + slotW * idx + slotW / 2);
      const rev = Math.max(0, Number(g.salesCents ?? 0));
      const revFrac = Math.min(1, rev / maxRev);
      const barH = Math.max(4, Math.round(revFrac * (plotH - 4)));
      const bx = Math.round(cx - barW / 2);
      const by = padT + plotH - barH;

      // Pixel-crisp teal revenue bar with lighter top highlight
      ctx.fillStyle = "#2b7b72";
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = "#48a99e";
      ctx.fillRect(bx, by, barW, Math.min(4, barH));
      ctx.strokeStyle = "#1d5751";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, barW - 1, barH - 1);

      const score = Math.max(0, Math.min(10, Number(g.review?.score ?? 0)));
      const sy = Math.round(padT + plotH - (score / 10) * plotH);
      pts.push({ x: cx, y: sy, score });

      // X-axis short game label
      const rawName = displayProductName(g);
      const shortName = rawName.length > 10 ? `${rawName.slice(0, 9)}…` : rawName;
      ctx.fillStyle = "#4c3621";
      ctx.font = "9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(shortName, cx, H - 9);
    });

    // Critic Score Trajectory Line
    if (pts.length > 1) {
      ctx.strokeStyle = "#d98218";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Amber score nodes + high-contrast cream-backed score pills (crisp over both bars & parchment!)
    pts.forEach((p) => {
      ctx.fillStyle = "#fff4d2";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b55d05";
      ctx.lineWidth = 2;
      ctx.stroke();

      const labelY = Math.max(padT + 14, p.y - 10);
      const pillW = p.score >= 10 ? 24 : 18;
      const pillH = 13;
      const pillX = Math.round(p.x - pillW / 2);
      const pillY = Math.round(labelY - pillH + 2);
      ctx.fillStyle = "#fff8e6";
      ctx.fillRect(pillX, pillY, pillW, pillH);
      ctx.strokeStyle = "#b55d05";
      ctx.lineWidth = 1;
      ctx.strokeRect(pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1);

      ctx.fillStyle = "#6e3200";
      ctx.font = "bold 10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${p.score}`, p.x, pillY + 10);
    });
    ctx.textAlign = "left";
  }

  /** Ren's Pocket Coastal Jukebox — 6 pure-Web-Audio tracks + Auto by Scene + animated 8-bar pixel EQ! */
  showJukebox(onTrackChange?: (label: string) => void): void {
    this.close();
    this.onPauseChange(true);

    const renderJukebox = () => {
      const selected = this.audio.getJukeboxTrack();
      const effective = this.audio.getEffectiveTrackMeta();
      const musicOn = this.audio.isMusicEnabled() && !this.audio.isMuted();
      const sfxOn = this.audio.isSfxEnabled() && !this.audio.isMuted();

      this.overlay.innerHTML = `
        <div class="modal-card" id="jukebox-modal">
          <div class="modal-header" style="background:linear-gradient(135deg,#243b4a 0%,#3a2f4d 100%)">
            <div>
              <h3>♪ Ren's Coastal Jukebox</h3>
              <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Pure Web Audio Coastal Synth · Zero External Files</div>
            </div>
            <button class="drawer-close" id="btn-jukebox-close" aria-label="Close">×</button>
          </div>
          <div class="modal-body">
            <div class="jukebox-now-playing">
              <img src="${staffPortrait("ren")}" alt="Ren" class="jukebox-ren-img" />
              <div style="flex:1;min-width:0">
                <div class="jukebox-np-kicker">${musicOn ? "● NOW PLAYING" : "⏸ MUSIC PAUSED"}</div>
                <div class="jukebox-np-title" id="jukebox-np-title">${effective.icon} ${effective.title}</div>
                <div class="jukebox-np-sub">${selected === "auto" ? "Auto-following current Kamakura scene" : effective.subtitle} · ${effective.bpm} BPM</div>
              </div>
              <div class="jukebox-eq-wrap">
                <canvas id="jukebox-eq-canvas" width="96" height="44"></canvas>
              </div>
            </div>

            <div class="btn-grid-2">
              <button type="button" class="action-btn compact ${musicOn ? "amber" : "soft"}" id="btn-jukebox-music">
                ${musicOn ? "♪ Music: ON" : "♪ Music: OFF"}
              </button>
              <button type="button" class="action-btn compact ${sfxOn ? "amber" : "soft"}" id="btn-jukebox-sfx">
                ${sfxOn ? "🔊 SFX: ON" : "🔇 SFX: OFF"}
              </button>
            </div>

            <div class="section-label">Coastal Tape Deck (6 Tracks + Auto)</div>
            <div class="jukebox-track-list" id="jukebox-track-list">
              ${JUKEBOX_TRACKS.map((t) => {
                const isActive = t.id === selected;
                return `
                  <button type="button" class="jukebox-track-btn ${isActive ? "active" : ""}" data-track="${t.id}">
                    <span class="jukebox-track-ico">${t.icon}</span>
                    <span class="jukebox-track-meta">
                      <span class="jukebox-track-name">${t.title}</span>
                      <span class="jukebox-track-sub">${t.subtitle}</span>
                    </span>
                    <span class="jukebox-track-badge">${isActive ? "▶ Active" : `${t.bpm} BPM`}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      `;

      this.overlay.querySelector("#btn-jukebox-close")!.addEventListener("click", () => {
        this.audio.playUiClick();
        this.close();
      });
      this.applyDialogAttrs("Ren's Coastal Jukebox");

      this.overlay.querySelector("#btn-jukebox-music")!.addEventListener("click", () => {
        if (this.audio.isMuted()) this.audio.setMuted(false);
        this.audio.setMusicEnabled(!this.audio.isMusicEnabled());
        this.audio.playUiClick();
        renderJukebox();
      });

      this.overlay.querySelector("#btn-jukebox-sfx")!.addEventListener("click", () => {
        if (this.audio.isMuted()) this.audio.setMuted(false);
        this.audio.setSfxEnabled(!this.audio.isSfxEnabled());
        this.audio.playUiClick();
        renderJukebox();
      });

      this.overlay.querySelectorAll<HTMLButtonElement>(".jukebox-track-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.track as JukeboxTrackId;
          if (this.audio.isMuted()) this.audio.setMuted(false);
          if (!this.audio.isMusicEnabled()) this.audio.setMusicEnabled(true);
          this.audio.setJukeboxTrack(id);
          this.audio.playUiClick();
          const meta = this.audio.getEffectiveTrackMeta();
          onTrackChange?.(`${meta.icon} ${meta.title}`);
          renderJukebox();
        });
      });

      startEqLoop();
    };

    const startEqLoop = () => {
      if (this.eqRafId !== null) {
        window.cancelAnimationFrame(this.eqRafId);
        this.eqRafId = null;
      }
      const tick = (nowMs: number) => {
        const canvas = this.overlay.querySelector<HTMLCanvasElement>("#jukebox-eq-canvas");
        if (!canvas || !this.isOpen()) {
          this.eqRafId = null;
          return;
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          ctx.fillStyle = "#17232c";
          ctx.fillRect(0, 0, W, H);
          const levels = this.audio.getEqLevels(nowMs / 1000);
          const barW = 8;
          const gap = 3;
          const startX = 6;
          for (let i = 0; i < levels.length; i++) {
            const x = startX + i * (barW + gap);
            const segs = Math.max(1, Math.round(levels[i] * 8));
            for (let s = 0; s < 8; s++) {
              const y = H - 5 - s * 5;
              if (s < segs) {
                ctx.fillStyle = s >= 6 ? "#ffcf56" : s >= 3 ? "#53d8c4" : "#2e9c92";
              } else {
                ctx.fillStyle = "rgba(83, 216, 196, 0.14)";
              }
              ctx.fillRect(x, y, barW, 3);
            }
          }
        }
        this.eqRafId = window.requestAnimationFrame(tick);
      };
      this.eqRafId = window.requestAnimationFrame(tick);
    };

    this.presentModal();
    this.audio.playUiClick();
    renderJukebox();
  }
}
