/* eslint-disable @typescript-eslint/no-explicit-any */
import { isGoldBoxArt, renderBoxArtDataUrl } from "../boxArt";
import {
  computeLaunchPostMortem,
  contractClientName,
  displayProductName,
  eventDisplay,
  generateCozyStudioName,
  localizeReviewers,
  sanitizeText,
  staffName,
  staffPortrait,
  topicName,
  typeName,
  type MorningMailItem,
  type PostMortemMarketContext,
} from "../japaneseTheme";
import {
  computeAwardBracket,
  getStudioCrest,
  recordAwardCeremony,
  SEASON_ORDER,
  SEASONAL_SEALS,
  setStudioCrest,
  type AwardTrophyRecord,
  type YearAlmanacData,
} from "../storyEngine";
import { renderStudioCrestDataUrl, STUDIO_CRESTS, type StudioCrestId } from "../studioCrest";
import { escAttr, fmtMoney, type DayLedgerData, type ModalHost } from "./modalShell";

export function renderReviewCeremony(
  host: ModalHost,
  product: any,
  onDone?: () => void,
  market?: PostMortemMarketContext,
): void {
  host.beginOpen();

  const title = displayProductName(product);
  const theme = topicName(product.topicId, product.topicName);
  const genre = typeName(product.typeId, product.typeName);
  const review = product.review ?? { score: 7, reviewers: [] };
  const postMortem = computeLaunchPostMortem(product, market);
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

  host.overlay.innerHTML = `
    <div class="modal-card" id="review-ceremony-modal">
      <div class="modal-header">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="box-art-wrap ${isGoldBoxArt(review.score) ? "gold-foil" : ""}">
            <img class="box-art-img" src="${boxUrl}" alt="${escAttr(title)}" />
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
          <div class="postmortem-box" id="review-postmortem">
            <div class="postmortem-pills">
              ${postMortem.pills
                .map(
                  (p) =>
                    `<span class="postmortem-pill tone-${p.tone}"><span class="pm-lbl">${p.label}</span> <strong>${p.value}</strong></span>`,
                )
                .join("")}
            </div>
            <div class="postmortem-tip">
              <img class="postmortem-mina-ava" src="${staffPortrait("mira")}" alt="Mina" />
              <span><strong>Mina's Studio Note:</strong> ${postMortem.minaTip}</span>
            </div>
          </div>
        </div>
        <button class="action-btn amber" id="btn-ceremony-continue" disabled>Waiting for Critics…</button>
      </div>
    </div>
  `;

  host.present();

  const cards = [...host.overlay.querySelectorAll<HTMLElement>(".critic-card")];
  const drumrollEl = host.overlay.querySelector<HTMLElement>("#ceremony-drumroll")!;
  const summaryEl = host.overlay.querySelector<HTMLElement>("#ceremony-summary")!;
  const contBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-ceremony-continue")!;

  cards.forEach((card, i) => {
    const t = window.setTimeout(() => {
      card.classList.add("revealed");
      host.audio.playReviewCard(reviewers[i]?.score ?? 7);
    }, 220 + i * 400);
    host.addTimer(t);
  });

  let doneFired = false;
  const finishOnce = () => {
    if (doneFired) return;
    doneFired = true;
    onDone?.();
  };

  const revealSummaryAt = 220 + cards.length * 400 + 260;
  const summaryTimer = window.setTimeout(() => {
    drumrollEl.style.display = "none";
    summaryEl.classList.remove("pending");
    summaryEl.classList.add("revealed");
    contBtn.disabled = false;
    contBtn.textContent = "Celebrate & Return to Studio";
    contBtn.focus({ preventScroll: true });
    host.audio.playCoin();
  }, revealSummaryAt);
  host.addTimer(summaryTimer);

  contBtn.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
    finishOnce();
  });
  host.registerOnDismiss(() => finishOnce());
}

export function renderDayLedger(
  host: ModalHost,
  data: DayLedgerData,
  onWakeUp?: () => void,
  onWakeAndReadGazette?: () => void,
): void {
  host.beginOpen();

  const cashDelta = data.cashAfterCents - data.cashBeforeCents;
  const fansDelta = data.fansAfter - data.fansBefore;
  const weatherBadge =
    data.nextWeather === "rain"
      ? "🌧 Coastal Rain (cozy studio lanterns)"
      : data.nextWeather === "sunny"
      ? "☀ Bright Kamakura Sunshine"
      : "🍃 Warm Seaside Breeze";
  const ev = data.nextEvent ? eventDisplay(data.nextEvent) : null;

  host.overlay.innerHTML = `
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
          ${
            data.catalogNotice
              ? `<div class="ledger-row" id="ledger-catalog-row"><span>Back-Catalog Royalty</span><span class="pos-val">${sanitizeText(data.catalogNotice)}</span></div>`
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
        ${
          data.highlights && data.highlights.length > 0
            ? `<div class="ledger-highlights-box" id="ledger-highlights">
                <div class="ledger-highlights-title">Today's Kamakura Highlights</div>
                <div class="ledger-highlights-row">
                  ${data.highlights
                    .map((h) => `<span class="ledger-highlight-chip tone-${h.tone}">${h.icon} ${h.label}</span>`)
                    .join("")}
                </div>
              </div>`
            : ""
        }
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
        <div class="${data.canOpenGazette && onWakeAndReadGazette ? "btn-grid-2" : ""}">
          <button type="button" class="action-btn amber" id="btn-ledger-wake">Wake Up — Start Day ${data.nextDay}</button>
          ${
            data.canOpenGazette && onWakeAndReadGazette
              ? `<button type="button" class="action-btn soft" id="btn-ledger-gazette">Read Gazette 📰</button>`
              : ""
          }
        </div>
      </div>
    </div>
  `;

  host.present();
  if (cashDelta > 0) host.audio.playCoin();
  else host.audio.playUiClick();

  let wakeHandled = false;
  host.registerOnDismiss(() => {
    // Pressing Escape or otherwise dismissing the Day Ledger must still complete the required normal wake path!
    if (wakeHandled) return;
    wakeHandled = true;
    onWakeUp?.();
  });

  host.overlay.querySelector("#btn-ledger-wake")!.addEventListener("click", () => {
    wakeHandled = true;
    host.audio.playUiClick();
    host.close();
    onWakeUp?.();
  });
  host.overlay.querySelector("#btn-ledger-gazette")?.addEventListener("click", () => {
    wakeHandled = true;
    host.audio.playUiClick();
    // Chain directly into Morning Gazette so focus & after-close hooks stay intact without flickering pause
    onWakeAndReadGazette?.();
  });
}

export function renderWelcomeCard(host: ModalHost, initialName: string, onStart: (studioName: string) => void): void {
  host.beginOpen();

  host.overlay.innerHTML = `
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
            <input type="text" id="inp-studio-name" maxlength="36" value="${escAttr(initialName)}" placeholder="Kamakura Lantern Works" />
            <button type="button" class="icon-mini-btn" id="btn-roll-studio" title="Generate cozy studio name">🎲</button>
          </div>
        </div>
        <div class="field-row">
          <label>Choose Your 16×16 Studio Crest</label>
          <div class="identity-crest-grid" id="welcome-crest-picker">
            ${STUDIO_CRESTS.map(
              (c) => `
                <button type="button" class="identity-crest-btn ${c.id === getStudioCrest() ? "selected" : ""}" data-crest="${c.id}" title="${c.name}">
                  <img src="${renderStudioCrestDataUrl(c.id)}" alt="${c.name}" width="20" height="20" />
                  <span>${c.name.split(" ")[1] || c.name}</span>
                </button>`,
            ).join("")}
          </div>
        </div>
        <button class="action-btn amber" id="btn-open-shoji">Open the Shoji Doors →</button>
      </div>
    </div>
  `;

  host.present();
  const inp = host.overlay.querySelector<HTMLInputElement>("#inp-studio-name")!;
  host.overlay.querySelector("#btn-roll-studio")!.addEventListener("click", () => {
    host.audio.playUiClick();
    inp.value = generateCozyStudioName();
  });
  host.overlay.querySelectorAll<HTMLButtonElement>("#welcome-crest-picker .identity-crest-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cid = btn.dataset.crest as StudioCrestId;
      setStudioCrest(cid);
      host.audio.playUiClick();
      host.overlay.querySelectorAll("#welcome-crest-picker .identity-crest-btn").forEach((el) => el.classList.remove("selected"));
      btn.classList.add("selected");
    });
  });
  const launch = () => {
    host.audio.playTeaPour();
    const chosen = inp.value.trim() || "Kamakura Lantern Works";
    host.close();
    onStart(chosen);
  };
  host.overlay.querySelector("#btn-open-shoji")!.addEventListener("click", launch);
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") launch();
  });
}

export function renderMorningMail(host: ModalHost, mail: MorningMailItem, onClose?: () => void): void {
  host.beginOpen();

  host.overlay.innerHTML = `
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

  host.present();
  host.audio.playUiClick();
  host.overlay.querySelector("#btn-mail-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
    onClose?.();
  });
}

export function renderAwardsCeremony(
  host: ModalHost,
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
  host.beginOpen();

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
  const winQuotes: Record<string, string> = {
    mira: `We built '${gameTitle}' on a sunlit cedar deck with zero crunch and pure heart—this Golden Cartridge belongs to all of Kamakura!`,
    theo: `Every frame locked at 60fps, every pixel hand-placed by the sea! Thank you to every player who picked up '${gameTitle}'!`,
    creative: `Seeing our box art shine on the Kamakura Town Hall stage feels like a dream—let's keep painting pixel worlds together!`,
    haru: `From a quiet coastal workshop and warm Uji matcha to the Golden Cartridge spotlight—grandfather would be beaming tonight!`,
  };
  const finalistQuotes: Record<string, string> = {
    mira: `Hat's off to Mei—and seeing '${gameTitle}' up on the Town Hall stage as a Year ${opts.year} Finalist already feels huge. Next season we come back even sharper!`,
    theo: `Good match, Kitsune Softworks! Being named a Year ${opts.year} Finalist taught us plenty—give me one more polish pass and we'll take the cartridge next year!`,
    creative: `Our cartridge art made the Town Hall spotlight! Let's toast Mei tonight and paint an unforgettable Year ${opts.year + 1} comeback!`,
    haru: `Standing on the Kamakura Town Hall stage as a Year ${opts.year} Finalist is a milestone of its own—let's pour warm Uji matcha and aim even higher next year!`,
  };
  const quoteText = playerWins ? (winQuotes[speakerId] ?? winQuotes.haru) : (finalistQuotes[speakerId] ?? finalistQuotes.haru);
  const speakerLine = playerWins
    ? `${staffName(speakerId)} accepts the Golden Cartridge:`
    : `${staffName(speakerId)} cheers from the Town Hall stage:`;
  const honorNote = playerWins
    ? "✨ Permanent Golden Cartridge Trophy mounted in your Hall of Fame & Studio Chronicle!"
    : "🎖 Kamakura Indie Finalist honorable mention recorded in your Hall of Fame & Studio Chronicle!";
  const doneBtnLabel = playerWins ? "Accept Trophy & Return 🏆" : "Take a Bow & Return 🎖";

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

  host.overlay.innerHTML = `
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
              <img class="box-art-img lg" src="${playerArt}" alt="${escAttr(gameTitle)}" />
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
              <strong>${speakerLine}</strong>
              <div style="margin-top:3px">"${quoteText}"</div>
            </div>
          </div>
          <div class="awards-trophy-note">${honorNote}</div>
        </div>

        <div class="btn-grid-2">
          <button class="action-btn amber" id="btn-awards-reveal">✉ Open Golden Envelope</button>
          <button class="action-btn" id="btn-awards-done">${doneBtnLabel}</button>
        </div>
      </div>
    </div>
  `;

  host.present("Golden Cartridge Awards Ceremony");
  host.audio.playAwardDrumroll();

  let revealed = false;
  const revealWinner = () => {
    if (revealed) return;
    revealed = true;
    const drumEl = host.overlay.querySelector<HTMLElement>("#awards-drumroll");
    const revEl = host.overlay.querySelector<HTMLElement>("#awards-winner-reveal");
    const confettiEl = host.overlay.querySelector<HTMLElement>("#awards-confetti");
    const winnerCard = host.overlay.querySelector<HTMLElement>(playerWins ? "#nominee-player" : "#nominee-mei");
    const revBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-awards-reveal");
    const doneBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-awards-done");
    if (drumEl) drumEl.style.display = "none";
    if (revEl) revEl.classList.add("revealed");
    if (confettiEl && playerWins) confettiEl.classList.add("active");
    if (winnerCard) winnerCard.classList.add("winner");
    if (revBtn) {
      revBtn.disabled = true;
      revBtn.textContent = "🏆 Golden Envelope Opened!";
    }
    doneBtn?.focus({ preventScroll: true });
    if (playerWins) host.audio.playMilestoneFanfare();
    else host.audio.playUiClick();
  };

  host.addTimer(window.setTimeout(revealWinner, 900));

  let completed = false;
  const completeOnce = () => {
    if (completed) return;
    completed = true;
    onComplete?.(record);
  };
  host.registerOnDismiss(completeOnce);

  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
    completeOnce();
  };
  host.overlay.querySelector("#btn-awards-reveal")!.addEventListener("click", revealWinner);
  host.overlay.querySelector("#btn-awards-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-awards-done")!.addEventListener("click", closeFn);
}

/**
 * Warm washi-parchment Year-in-Review Kamakura Almanac summarizing Top Cartridge,
 * Lifetime Revenue & Fans, Closest Coastal Friend, Earned Seasonal Seals, Studio Motto & Featured Postcard!
 */
export function renderYearAlmanacModal(
  host: ModalHost,
  data: YearAlmanacData,
): void {
  host.beginOpen();

  const topBoxUrl = data.topGame
    ? renderBoxArtDataUrl({
        productId: data.topGame.id,
        topicId: data.topGame.topicId,
        typeId: data.topGame.typeId,
        title: data.topGame.title,
        score: data.topGame.score,
        shellId: data.topGame.shellId,
        stickerId: data.topGame.stickerId,
      })
    : null;

  const sealsHtml = SEASON_ORDER.map((s) => {
    const def = SEASONAL_SEALS[s];
    const earned = data.earnedSeals.includes(s);
    return `<span class="almanac-seal-pill ${earned ? "earned" : "locked"}" style="${earned ? `border-color:${def.inkColor};color:${def.inkColor}` : ""}">${def.icon} ${def.postmarkWord}</span>`;
  }).join("");

  const friendHtml = data.closestFriend
    ? `<div class="almanac-friend-card">
        <img src="${staffPortrait(data.closestFriend.id)}" alt="${data.closestFriend.name}" />
        <div>
          <div class="almanac-label">Closest Coastal Friend</div>
          <strong>${data.closestFriend.name}</strong>
          <div class="hearts-row" style="font-size:12px">${"♥".repeat(Math.max(1, data.closestFriend.hearts))}${"♡".repeat(Math.max(0, 5 - Math.max(1, data.closestFriend.hearts)))}</div>
        </div>
      </div>`
    : "";

  const photoHtml = data.featuredPhoto
    ? `<div class="almanac-photo-card">
        <div class="almanac-label">📷 Featured Kamakura Scrapbook Postcard</div>
        <div class="almanac-photo-frame">
          <img src="${data.featuredPhoto.thumbDataUrl}" alt="${data.featuredPhoto.caption}" />
        </div>
        <div class="almanac-photo-cap">“${data.featuredPhoto.caption}” · <span>${data.featuredPhoto.locationName}</span></div>
      </div>`
    : `<div class="card-sub" style="text-align:center">Pin a postcard from Photo Mode (P) to feature your studio memory on this Almanac page!</div>`;

  host.overlay.innerHTML = `
    <div class="modal-card wide" id="year-almanac-modal">
      <div class="modal-header" style="background:linear-gradient(135deg,#3e2618 0%,#2b5e59 100%)">
        <div style="display:flex;align-items:center;gap:10px">
          <img class="drawer-crest-img" src="${renderStudioCrestDataUrl(getStudioCrest())}" alt="Studio Crest" width="28" height="28" style="width:28px;height:28px" />
          <div>
            <h3>📅 ${data.studioName} — Kamakura Year ${data.year} Almanac</h3>
            <div style="font-size:11.5px;opacity:0.9;margin-top:2px">Day ${data.day} · <em>${data.motto}</em></div>
          </div>
        </div>
        <button class="drawer-close" id="btn-almanac-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body" style="max-height:76vh;overflow-y:auto">
        <div class="almanac-hero-grid">
          <div class="almanac-top-game">
            ${
              topBoxUrl && data.topGame
                ? `<span class="box-art-wrap ${isGoldBoxArt(data.topGame.score) ? "gold-foil" : ""}">
                    <img class="box-art-img" style="width:52px;height:65px" src="${topBoxUrl}" alt="${data.topGame.title}" />
                  </span>
                  <div>
                    <div class="almanac-label">Top-Rated Cartridge</div>
                    <strong style="font-size:14px;color:#2c1d13">${data.topGame.title}</strong>
                    <div style="margin-top:3px"><span class="badge ${data.topGame.score >= 8 ? "great" : "amber"}">★ ${data.topGame.score}/10</span></div>
                  </div>`
                : `<div><div class="almanac-label">Top-Rated Cartridge</div><strong>Ready for Debut Launch!</strong></div>`
            }
          </div>
          ${friendHtml}
        </div>

        <div class="almanac-stats-row">
          <div class="analytics-chip">
            <div class="analytics-chip-lbl">Lifetime Revenue</div>
            <div class="analytics-chip-val">${fmtMoney(data.lifetimeRevenueCents)}</div>
          </div>
          <div class="analytics-chip">
            <div class="analytics-chip-lbl">Kamakura Fans</div>
            <div class="analytics-chip-val">★ ${data.fans} Fans</div>
          </div>
          <div class="analytics-chip">
            <div class="analytics-chip-lbl">Shipped & Milestones</div>
            <div class="analytics-chip-val">${data.shippedCount} ${data.shippedCount === 1 ? "Game" : "Games"} · ${data.milestonesUnlocked}/${data.milestonesTotal} 🏅</div>
          </div>
        </div>

        <div class="section-label">📮 Earned Seasonal Postmark Seals (${data.earnedSeals.length} / 4)</div>
        <div class="almanac-seals-ribbon">${sealsHtml}</div>

        ${photoHtml}

        <button type="button" class="action-btn amber" id="btn-almanac-done">Keep Almanac & Return to Kamakura</button>
      </div>
    </div>
  `;
  host.present("Kamakura Year-in-Review Almanac");
  host.audio.playUiClick();

  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-almanac-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-almanac-done")!.addEventListener("click", closeFn);
}
