/* eslint-disable @typescript-eslint/no-explicit-any */
import { isGoldBoxArt, renderBoxArtDataUrl } from "../boxArt";
import {
  displayProductName,
  getUnlockedKeepsakes,
  TOPIC_THEME,
  topicName,
  TYPE_THEME,
  typeName,
} from "../japaneseTheme";
import {
  CAREER_MILESTONES,
  formatAwardHonorChip,
  formatAwardsSectionHeading,
  getArcadeLeaderboard,
  getCrtMedalTier,
  getRumoredCombos,
  groupFranchiseLineages,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
} from "../storyEngine";
import { escAttr, fmtMoney, type ModalHost } from "./modalShell";

/** Renders a crisp offline pixel-styled Revenue Bar + Critic Score Star-Line Trajectory Chart. */
export function drawCareerAnalyticsChart(canvas: HTMLCanvasElement, history: any[]): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#fbf3e3";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#cfb48d";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "#4c3621";
  ctx.fillText("REVENUE & CRITIC SCORE TRAJECTORY", 14, 17);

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

  ctx.strokeStyle = "rgba(130, 96, 62, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = Math.round(padT + (plotH * i) / 4) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
  }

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
  ctx.fillStyle = "#6c5035";
  ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.fillText(fmtMoney(maxRev), padL - 6, padT + 4);
  ctx.fillText(fmtMoney(maxRev / 2), padL - 6, padT + plotH / 2 + 3);
  ctx.fillText("$0", padL - 6, padT + plotH + 3);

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

    const rawName = displayProductName(g);
    const shortName = rawName.length > 10 ? `${rawName.slice(0, 9)}…` : rawName;
    ctx.fillStyle = "#4c3621";
    ctx.font = "9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(shortName, cx, H - 9);
  });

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

export function renderTrophyHall(
  host: ModalHost,
  studioName: string,
  tycoon: any,
  company: any,
  onClose?: () => void,
  onPlayCrt?: (product: any) => void,
  onHostAwards?: (product: any) => void,
): void {
  host.beginOpen();

  const history: any[] = tycoon?.history ?? [];
  const totalSalesCents = history.reduce((sum, p) => sum + Number(p.salesCents ?? 0), 0);
  const bestGame = history.reduce<any | null>((best, p) => (!best || (p.review?.score ?? 0) > (best.review?.score ?? 0) ? p : best), null);
  const keepsakes = getUnlockedKeepsakes();
  const storyState = loadStoryState();
  const unlockedSet = new Set(storyState.unlockedMilestones);
  const trophies = storyState.awardTrophies;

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
                  <img class="box-art-img" src="${url}" alt="${escAttr(title)}" />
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
                  <img class="box-art-img" src="${url}" alt="${escAttr(j.title)}" />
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

  const franchises = groupFranchiseLineages(history);
  const franchiseHtml =
    franchises.length > 0
      ? `<div class="section-label">📚 Studio Franchises & Series Lineage (${franchises.length})</div>
         <div class="franchise-strip" id="franchise-lineage-strip">${franchises
           .slice(0, 6)
           .map(
             (f) => `
             <div class="franchise-chip ${f.isSeries ? "series" : ""}">
               <strong>${f.baseTitle}</strong>
               <span>${f.titleCount} ${f.titleCount === 1 ? "Title" : "Titles"} · ${fmtMoney(f.totalRevenueCents)} · ★ ${f.peakScore}/10</span>
             </div>`,
           )
           .join("")}</div>`
      : "";

  const trophiesHtml =
    trophies.length > 0
      ? `<div class="section-label">${formatAwardsSectionHeading(trophies)}</div>
         <div class="btn-row-wrap">${trophies
           .map(
             (t) =>
               `<span class="trophy-ribbon-chip ${t.won ? "won" : ""}">${formatAwardHonorChip(t, true)}</span>`,
           )
           .join("")}</div>`
      : "";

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
      <canvas id="career-analytics-canvas" width="660" height="126"></canvas>
    </div>
  `;

  const arcadeBoard = getArcadeLeaderboard(history, jamCarts);
  const arcadeHtml =
    arcadeBoard.length > 0
      ? `<div class="section-label">🕹 Shonan Trinitron Arcade High Scores (${arcadeBoard.length})</div>
         <div class="arcade-board-grid" id="arcade-leaderboard-grid">
            ${arcadeBoard
              .map((row, idx) => {
                const medal = getCrtMedalTier(row.hiScore);
                const medalHtml = medal
                  ? `<span class="arcade-medal-chip tier-${medal.id}" title="${escAttr(medal.label)}">${medal.shortLabel}</span>`
                  : `<span class="arcade-medal-chip tier-none">Unranked</span>`;
                return `
               <div class="arcade-row">
                 <span class="arcade-rank">#${idx + 1}</span>
                 <div class="arcade-meta">
                   <div class="arcade-title">${row.title} ${row.isJam ? `<span class="badge">⚡ Jam</span>` : ""} ${medalHtml}</div>
                   <div class="arcade-sub">${row.modeBadge} · HI-SCORE <strong>${String(row.hiScore).padStart(4, "0")}</strong></div>
                 </div>
                 ${onPlayCrt ? `<button type="button" class="action-btn compact amber btn-arcade-beat" data-arcade-id="${escAttr(row.id)}">▶ Beat Score</button>` : ""}
               </div>
             `;
              })
              .join("")}
         </div>`
      : "";

  const milestonesHtml = `
    <div class="section-label">🏅 Studio Career Milestones (${unlockedSet.size} / ${CAREER_MILESTONES.length})</div>
    <div class="milestone-grid" id="career-milestone-grid">
      ${CAREER_MILESTONES.map((m) => {
        const done = unlockedSet.has(m.id);
        return `
          <div class="milestone-chip ${done ? "unlocked" : "locked"}" title="${escAttr(m.desc)}">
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

  host.overlay.innerHTML = `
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
        ${franchiseHtml}
        ${arcadeHtml}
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

  host.present();
  host.audio.playUiClick();
  const chartCanvas = host.overlay.querySelector<HTMLCanvasElement>("#career-analytics-canvas");
  if (chartCanvas) drawCareerAnalyticsChart(chartCanvas, history);

  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
    onClose?.();
  };
  host.overlay.querySelector("#btn-trophy-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-trophy-done")!.addEventListener("click", closeFn);
  const awardsBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-host-awards");
  if (awardsBtn && bestGame && onHostAwards) {
    awardsBtn.addEventListener("click", () => {
      host.audio.playUiClick();
      host.close();
      onHostAwards(bestGame);
    });
  }
  if (onPlayCrt) {
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-trophy-crt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
        if (prod) {
          host.close();
          onPlayCrt(prod);
        }
      });
    });
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-jam-crt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const jam = jamCarts.find((j) => j.id === btn.dataset.jamId) ?? jamCarts[0];
        if (jam) {
          host.close();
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
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-arcade-beat").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = arcadeBoard.find((r) => r.id === btn.dataset.arcadeId);
        if (entry) {
          host.close();
          onPlayCrt(entry.product);
        }
      });
    });
  }
}
