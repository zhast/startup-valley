/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  officeBlurb,
  officeName,
  sanitizeText,
  upgradeView,
} from "../japaneseTheme";
import {
  evaluateStudioDecor,
  formatOfficeExpansionCopy,
  getFounderOutfit,
  getStudioCrest,
  STUDIO_DECOR_CATALOG,
  toggleStudioDecor,
} from "../storyEngine";
import {
  FOUNDER_OUTFITS,
  renderStudioCrestDataUrl,
  STUDIO_CRESTS,
  type FounderOutfitId,
  type StudioCrestId,
} from "../studioCrest";
import { fmtMoney, type DrawerTabContext } from "./tabContext";

export function renderStudioTab(body: HTMLElement, tycoon: any, ctx: DrawerTabContext): void {
  // 1. Studio Tier Expansion Card
  const office = tycoon.office ?? { level: 1, next: null };
  const hiredCount = (ctx.state?.employees ?? []).length;
  const officeCashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);
  const expCopy = formatOfficeExpansionCopy({ office, hiredCount, cashCents: officeCashCents });
  const expCard = document.createElement("div");
  expCard.className = "card";
  expCard.innerHTML = `
    <div class="card-title"><span>${officeName(office.level)}</span><span class="badge">Tier ${office.level}</span></div>
    <div class="card-sub">${officeBlurb(office.level)}</div>
    <div class="card-sub"><strong>${expCopy.effectLine}</strong></div>
    ${office.next ? `<div class="card-sub"><strong>Next Tier:</strong> ${officeName(2)} (${fmtMoney(office.next.costCents)}) · ${expCopy.reqLine}</div>` : ""}
  `;
  if (office.next) {
    const btn = document.createElement("button");
    btn.className = "action-btn amber";
    btn.textContent = office.next.enabled ? `Expand to ${officeName(2)} (${fmtMoney(office.next.costCents)})` : sanitizeText(office.next.reason);
    btn.disabled = !office.next.enabled;
    btn.addEventListener("click", () =>
      void ctx.runAction(
        () => ctx.worker.expandOffice(),
        `Expanded to the ${officeName(2)}! (+1 Design & +1 Tech/day · CRT Playtest Nook unlocked)`,
        () => {
          ctx.toggleDrawer(false);
          ctx.app.audio.playMilestoneFanfare();
        },
      ),
    );
    expCard.appendChild(btn);

    const previewBtn = document.createElement("button");
    previewBtn.className = "action-btn soft";
    previewBtn.textContent = ctx.app.getTier() === 1 ? "Preview Loft (Cosmetic)" : "Exit Loft Preview";
    previewBtn.addEventListener("click", async () => {
      ctx.app.audio.playUiClick();
      const nextTier: 1 | 2 = ctx.app.getTier() === 1 ? 2 : 1;
      await ctx.app.loadTier(nextTier);
      ctx.refreshChrome();
      ctx.renderDrawer();
      ctx.toast(nextTier === 2 ? `Cosmetic preview of ${officeName(2)} (not yet owned)` : `Returned to ${officeName(1)}`);
    });
    expCard.appendChild(previewBtn);
  }
  body.appendChild(expCard);

  // 1a. Studio Identity: Founder Wardrobe Palette & 16x16 Pixel Studio Crest
  const curOutfit = getFounderOutfit();
  const curCrest = getStudioCrest();
  const idCard = document.createElement("div");
  idCard.className = "card";
  idCard.id = "studio-identity-card";
  const outfitHtml = FOUNDER_OUTFITS.map(
    (o) => `
      <button type="button" class="identity-outfit-btn ${o.id === curOutfit ? "selected" : ""}" data-outfit="${o.id}" title="${o.name}">
        <span class="outfit-dot" style="background:${o.swatch};border-color:${o.trim}"></span>
        <span>${o.name.split(" ")[1] || o.name}</span>
      </button>`,
  ).join("");
  const crestHtml = STUDIO_CRESTS.map(
    (c) => `
      <button type="button" class="identity-crest-btn ${c.id === curCrest ? "selected" : ""}" data-crest="${c.id}" title="${c.name}">
        <img src="${renderStudioCrestDataUrl(c.id)}" alt="${c.name}" width="20" height="20" />
        <span>${c.name.split(" ")[1] || c.name}</span>
      </button>`,
  ).join("");
  idCard.innerHTML = `
    <div class="card-title"><span>🎨 Studio Identity & Wardrobe</span><span class="badge great">Live Pixel Swap</span></div>
    <div class="identity-sub-lbl">Founder Jacket Palette (Sprite & Portrait)</div>
    <div class="identity-outfit-row">${outfitHtml}</div>
    <div class="identity-sub-lbl" style="margin-top:6px">16×16 Pixel Studio Crest (Drawer, Carts, Postcards & Almanac)</div>
    <div class="identity-crest-grid">${crestHtml}</div>
  `;
  idCard.querySelectorAll<HTMLButtonElement>(".identity-outfit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.outfit as FounderOutfitId;
      void ctx.applyFounderOutfit(id);
    });
  });
  idCard.querySelectorAll<HTMLButtonElement>(".identity-crest-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.crest as StudioCrestId;
      ctx.applyStudioCrest(id);
    });
  });
  body.appendChild(idCard);

  // 1b. Earnable In-World Studio Decor & Shipped-Game Wall Posters
  const ownedIds = (tycoon.upgrades ?? []).filter((u: any) => u.owned).map((u: any) => String(u.id));
  const decorEval = evaluateStudioDecor({
    shippedCount: (tycoon.history ?? []).length,
    keepsakeCount: 0,
    ownedUpgradeIds: ownedIds,
  });
  const unlockedDecorSet = new Set(decorEval.unlocked);
  const placedDecorSet = new Set(decorEval.placed);

  const decorHdr = document.createElement("div");
  decorHdr.className = "section-label";
  decorHdr.style.display = "flex";
  decorHdr.style.justifyContent = "space-between";
  decorHdr.style.alignItems = "center";
  decorHdr.style.gap = "6px";
  decorHdr.innerHTML = `<span>✨ Studio Decor & Flair</span><span style="display:inline-flex;align-items:center;gap:6px"><button type="button" class="action-btn compact amber" id="btn-studio-tour" title="Glide camera across your studio highlights (T)">🎬 Tour</button><span class="badge ${placedDecorSet.size > 0 ? "great" : ""}" id="decor-placed-badge">Decor: ${placedDecorSet.size} / ${STUDIO_DECOR_CATALOG.length} Placed</span></span>`;
  decorHdr.querySelector("#btn-studio-tour")!.addEventListener("click", () => ctx.startStudioTour());
  body.appendChild(decorHdr);

  const decorCard = document.createElement("div");
  decorCard.className = "card";
  decorCard.id = "studio-decor-card";
  const decorList = document.createElement("div");
  decorList.className = "decor-list";
  for (const item of STUDIO_DECOR_CATALOG) {
    const isUnlocked = unlockedDecorSet.has(item.id);
    const isPlaced = placedDecorSet.has(item.id);
    const row = document.createElement("div");
    row.className = `decor-item-row ${isUnlocked ? "unlocked" : "locked"}`;
    row.innerHTML = `
      <span class="decor-item-ico">${item.icon}</span>
      <div class="decor-item-meta">
        <div class="decor-item-name">${item.name}</div>
        <div class="decor-item-sub">${isUnlocked ? item.desc : `🔒 Unlock: ${item.unlockHint}`}</div>
      </div>
    `;
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = `action-btn compact decor-toggle-btn ${isUnlocked ? (isPlaced ? "amber" : "soft") : "soft"}`;
    toggleBtn.dataset.decorId = item.id;
    toggleBtn.disabled = !isUnlocked;
    toggleBtn.setAttribute("aria-pressed", String(isUnlocked && isPlaced));
    toggleBtn.textContent = isUnlocked ? (isPlaced ? "Placed ✓" : "Stored") : "Locked";
    toggleBtn.addEventListener("click", () => {
      const nowPlaced = toggleStudioDecor(item.id);
      ctx.app.audio.playUiClick();
      ctx.syncStudioDecor();
      ctx.renderDrawer();
      body.querySelector<HTMLButtonElement>(`button[data-decor-id="${item.id}"]`)?.focus({ preventScroll: true });
      ctx.toast(nowPlaced ? `${item.icon} Placed ${item.name} in your studio!` : `${item.icon} Tucked ${item.name} into storage.`);
    });
    row.appendChild(toggleBtn);
    decorList.appendChild(row);
  }
  decorCard.appendChild(decorList);
  body.appendChild(decorCard);

  // 2. Exact-ID Studio Upgrades & Furnishings
  const upHdr = document.createElement("div");
  upHdr.className = "section-label";
  upHdr.textContent = "Studio Upgrades & Furnishings";
  body.appendChild(upHdr);

  const upgrades: any[] = tycoon.upgrades ?? [];
  for (const u of upgrades) {
    const view = upgradeView(u);
    const canBuy = Boolean(u.affordable);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-title">
        <span>${view.name}</span>
        <span class="badge ${u.owned ? "great" : "amber"}">${u.owned ? "Installed ✓" : fmtMoney(u.priceCents)}</span>
      </div>
      <div class="card-sub">${view.blurb}</div>
      <div class="stat-chips"><span class="stat-chip">${view.effect}</span><span class="stat-chip">$0/season</span></div>
    `;
    if (!u.owned) {
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.dataset.upgradeId = u.id;
      btn.textContent = canBuy ? `Install (${fmtMoney(u.priceCents)})` : `Need ${fmtMoney(u.priceCents)}`;
      btn.disabled = !canBuy;
      btn.addEventListener("click", () =>
        void ctx.runAction(
          () => ctx.worker.buyUpgrade(u.id),
          `Installed ${view.name}! Look around the studio!`,
          () => {
            ctx.app.audio.playCoin();
            if (u.id === "standing_desk") ctx.app.petCat();
          },
        ),
      );
      card.appendChild(btn);
    }
    body.appendChild(card);
  }

  // 3. Finances, Loans, Publisher Deal Quick-Access & Studio Save Backup Controls
  const pay = tycoon.payroll;
  const cashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);
  const payCents = Number(pay?.cents ?? 0);
  const shortfallCents = Math.max(0, payCents - cashCents);
  const shortfallLine =
    payCents > 0 && shortfallCents > 0
      ? `<div class="card-sub" style="color:#8a2626"><strong>Shortfall:</strong> $${Math.max(1, Math.ceil(shortfallCents / 100)).toLocaleString()} short of next payday — adjust Team Part-Time/Profit Share, take a loan below, or let balance dip negative until launch.</div>`
      : "";
  const pCard = document.createElement("div");
  pCard.className = "card";
  pCard.innerHTML = `
    <div class="card-title"><span>Studio Finances & Save Backup</span><span class="badge" id="payroll-amount">${fmtMoney(payCents)} / Season</span></div>
    <div class="card-sub">Next payday: <strong>${pay?.payday || "Season Day 28"}</strong>. Keep a cash cushion for team salaries &amp; patches!</div>
    ${shortfallLine}
    ${pay?.notice ? `<div class="card-sub" style="color:#8a2626"><strong>Recent:</strong> ${sanitizeText(pay.notice)}</div>` : ""}
  `;

  if (tycoon.developing?.publisher && !tycoon.developing.publisher.signed) {
    const pub = tycoon.developing.publisher;
    const pubBtn = document.createElement("button");
    pubBtn.className = "action-btn soft";
    pubBtn.textContent = `Publisher Deal (+${fmtMoney(pub.advanceCents)} advance, ${pub.cutPercent}% cut)`;
    pubBtn.addEventListener("click", () =>
      void ctx.runAction(
        () => ctx.worker.signPublisher(),
        `Signed with Indie Collective! (+${fmtMoney(pub.advanceCents)} advance)`,
        () => ctx.app.audio.playCoin(),
      ),
    );
    pCard.appendChild(pubBtn);
  }

  if (tycoon.loan) {
    const out = Boolean(tycoon.loan.outstanding);
    const lb = document.createElement("button");
    lb.className = "action-btn soft";
    lb.textContent = out
      ? `Loan Outstanding (${fmtMoney(tycoon.loan.repayCents)} due ${tycoon.loan.due})`
      : `Credit Union Loan (+${fmtMoney(tycoon.loan.amountCents)}, repay ${fmtMoney(tycoon.loan.repayCents)})`;
    lb.disabled = out;
    lb.title = out
      ? `Repays automatically on ${tycoon.loan.due}.`
      : `Borrow ${fmtMoney(tycoon.loan.amountCents)} now; repay ${fmtMoney(tycoon.loan.repayCents)} on ${tycoon.loan.due}.`;
    lb.addEventListener("click", () =>
      void ctx.runAction(
        () => ctx.worker.takeLoan(),
        "Received Kamakura Credit Union bridge loan.",
        () => ctx.app.audio.playCoin(),
      ),
    );
    pCard.appendChild(lb);
  }

  const backupRow = document.createElement("div");
  backupRow.className = "btn-grid-2";
  const exportBtn = document.createElement("button");
  exportBtn.className = "action-btn soft";
  exportBtn.id = "btn-export-backup";
  exportBtn.textContent = "💾 Export Backup (.json)";
  exportBtn.addEventListener("click", () => {
    ctx.app.audio.playUiClick();
    const json = ctx.exportStudioBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ctx.studioName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "kamakura-studio"}-backup.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx.toast("💾 Exported Kamakura Studio Chronicle & metadata backup (.json)!");
  });

  const importBtn = document.createElement("button");
  importBtn.className = "action-btn soft";
  importBtn.id = "btn-import-backup";
  importBtn.textContent = "📂 Import Backup (.json)";
  const fileInp = document.createElement("input");
  fileInp.type = "file";
  fileInp.accept = "application/json,.json";
  fileInp.style.display = "none";
  fileInp.addEventListener("change", async () => {
    const f = fileInp.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      ctx.importStudioBackupJson(text);
    } catch (err: any) {
      ctx.toast(`Could not import backup: ${err?.message || "Invalid file"}`);
    }
    fileInp.value = "";
  });
  importBtn.addEventListener("click", () => {
    ctx.app.audio.playUiClick();
    fileInp.click();
  });
  backupRow.append(exportBtn, importBtn, fileInp);
  pCard.appendChild(backupRow);

  const resetBtn = document.createElement("button");
  resetBtn.className = "action-btn soft";
  resetBtn.id = "btn-new-studio";
  resetBtn.textContent = ctx.getConfirmNewStudio() ? "Confirm: Erase & Start New Studio" : "Start New Studio";
  resetBtn.title = "Start a brand-new Kamakura studio from Day 1.";
  resetBtn.addEventListener("click", async () => {
    if (!ctx.getConfirmNewStudio()) {
      ctx.setConfirmNewStudio(true);
      ctx.renderDrawer();
      return;
    }
    ctx.setConfirmNewStudio(false);
    await ctx.resetStudio();
  });
  pCard.appendChild(resetBtn);
  body.appendChild(pCard);
}
