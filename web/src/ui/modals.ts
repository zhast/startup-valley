/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StudioAudio } from "../engine/audio";
import type { WeatherKind } from "../engine/types";
import { displayProductName, eventDisplay, localizeReviewers, topicName, typeName } from "./japaneseTheme";

function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `${dollars < 0 ? "-" : ""}$${Math.abs(dollars).toLocaleString()}`;
}

export interface DayLedgerData {
  finishedDay: number;
  nextDay: number;
  calendarLabel: string;
  nextWeather: WeatherKind;
  cashBeforeCents: number;
  cashAfterCents: number;
  fansBefore: number;
  fansAfter: number;
  devSummary: string;
  nextEvent: any;
}

/**
 * Houses the two iconic payoff modals:
 * 1. Game Dev Tycoon 3-Critic Launch Review Reveal Ceremony
 * 2. Stardew Valley End-of-Day Studio Earnings & Forecast Ledger
 */
export class StudioModals {
  private readonly overlay: HTMLElement;
  private readonly audio: StudioAudio;
  private timers: number[] = [];
  private onPauseChange: (paused: boolean) => void;

  constructor(parent: HTMLElement, audio: StudioAudio, onPauseChange: (paused: boolean) => void) {
    this.audio = audio;
    this.onPauseChange = onPauseChange;
    this.overlay = document.createElement("div");
    this.overlay.className = "modal-overlay";
    this.overlay.id = "studio-modal-overlay";
    parent.appendChild(this.overlay);
  }

  close(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    this.overlay.classList.remove("open");
    this.overlay.innerHTML = "";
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

    this.overlay.innerHTML = `
      <div class="modal-card" id="review-ceremony-modal">
        <div class="modal-header">
          <div>
            <h3>Launch Reviews — ${title}</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">${theme} · ${genre}</div>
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
          <div class="ceremony-summary">
            <span>Overall Score: <strong style="font-size:15px">★ ${review.score}/10</strong></span>
            <span>Launch Sales: <strong class="pos-val">+${fmtMoney(product.salesCents ?? 0)}</strong></span>
            <span>Fans: <strong style="color:#824d13">+${product.fans ?? 0} ★</strong></span>
          </div>
          <button class="action-btn amber" id="btn-ceremony-continue">Celebrate & Return to Studio</button>
        </div>
      </div>
    `;

    this.overlay.classList.add("open");

    // Flip in each critic card one-by-one like Game Dev Tycoon!
    const cards = [...this.overlay.querySelectorAll<HTMLElement>(".critic-card")];
    cards.forEach((card, i) => {
      const t = window.setTimeout(() => {
        card.classList.add("revealed");
        this.audio.playReviewCard(reviewers[i]?.score ?? 7);
      }, 180 + i * 380);
      this.timers.push(t);
    });
    const coinTimer = window.setTimeout(() => this.audio.playCoin(), 180 + cards.length * 380);
    this.timers.push(coinTimer);

    this.overlay.querySelector("#btn-ceremony-continue")!.addEventListener("click", () => {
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
            <h3>End of Day ${data.finishedDay} — Studio Ledger</h3>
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
            </div>
          </div>
          <button class="action-btn" id="btn-ledger-wake">Wake Up — Start Day ${data.nextDay}</button>
        </div>
      </div>
    `;

    this.overlay.classList.add("open");
    if (cashDelta > 0) this.audio.playCoin();
    else this.audio.playUiClick();

    this.overlay.querySelector("#btn-ledger-wake")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
      onWakeUp?.();
    });
  }
}
