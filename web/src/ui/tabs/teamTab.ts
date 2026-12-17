/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  getFriendship,
  sanitizeText,
  staffName,
  staffPortrait,
  staffRole,
} from "../japaneseTheme";
import {
  buildTeamPayrollSummary,
  computeEffectiveStaffCraft,
  computeStaffCompensationSummary,
  computeTeamMemberMood,
  deriveAuthoritativeBaseSalaryCents,
  hasMatchaInspiredToday,
  loadStoryState,
} from "../storyEngine";
import { fmtMoney, type DrawerTabContext } from "./tabContext";

export function renderTeamTab(body: HTMLElement, journey: any, tycoon: any, ctx: DrawerTabContext): void {
  const staffList: any[] = tycoon.staff ?? [];
  const candidates: any[] = journey.candidates ?? [];
  const cashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);

  const hiredSection = document.createElement("div");
  hiredSection.className = "section-label";
  hiredSection.textContent = "Kamakura Studio Roster";
  body.appendChild(hiredSection);

  const payrollSummary = buildTeamPayrollSummary({
    payrollCents: Number(tycoon.payroll?.cents ?? 0),
    paydayLabel: tycoon.payroll?.payday,
    dayOfSeason: Number(tycoon.calendar?.dayOfSeason ?? 1),
    cashCents,
  });
  if (payrollSummary) {
    const payBanner = document.createElement("div");
    payBanner.className = `season-planner-hint tone-${payrollSummary.tone}`;
    payBanner.id = "team-payroll-banner";
    payBanner.textContent = `💴 ${payrollSummary.text}`;
    body.appendChild(payBanner);
  }

  const storyState = loadStoryState();
  const day = Number(ctx.state?.clock?.day ?? 1);
  const matchaInspiredToday = hasMatchaInspiredToday(day);
  const dev = tycoon.developing;
  const bugsCount = Number(dev?.bugs?.count ?? 0);
  const townDayTaken = Boolean(tycoon.townDay?.taken);
  const recentHitScore = (tycoon.history ?? []).reduce((m: number, g: any) => Math.max(m, Number(g.review?.score ?? 0)), 0);

  for (const s of staffList.filter((st: any) => st.hired)) {
    const card = document.createElement("div");
    card.className = "card";
    const friendRec = s.id === "founder" ? { hearts: 0 } : getFriendship(s.id);
    const hearts = s.id === "founder" ? "" : "♥".repeat(friendRec.hearts) + "♡".repeat(5 - friendRec.hearts);
    const eff = computeEffectiveStaffCraft(s);
    const comp = computeStaffCompensationSummary(s);
    const statLblFor = (st: string | null) => (st === "tech" ? "Code" : st === "design" ? "Design" : "Hype");
    let salaryBadgeHtml = "";
    if (s.id !== "founder" && comp.currentSalaryCents !== null) {
      const tags: string[] = [];
      if (comp.isPartTime) tags.push("Part-Time");
      if (comp.isRaised) tags.push("Raised");
      const shareSuffix = comp.isShared ? ` + ${comp.profitSharePercent}% share` : "";
      const tagSuffix = tags.length > 0 ? ` · ${tags.join(" · ")}` : "";
      salaryBadgeHtml = `<span class="stat-chip" data-salary-char="${s.id}">💴 ${fmtMoney(comp.currentSalaryCents)}/s${shareSuffix}${tagSuffix}</span>`;
    }
    let craftModNoteHtml = "";
    if (eff.modified) {
      const parts: string[] = [];
      if (eff.isPartTime) parts.push("Part-Time ½ craft");
      if (eff.isRaised && eff.raiseStat) parts.push(`Raise +1 ${statLblFor(eff.raiseStat)}`);
      craftModNoteHtml = `<div class="staff-mood-tip" data-craft-mod-char="${s.id}">Daily craft: ${eff.design}/${eff.tech}/${eff.hype} (${parts.join(" · ")}; base ${eff.rawDesign}/${eff.rawTech}/${eff.rawHype})</div>`;
    }
    const mood = computeTeamMemberMood({
      charId: String(s.id),
      isDeveloping: Boolean(dev && !dev.ready),
      bugsCount,
      crunchActive: dev?.crunch?.state === "armed" || dev?.crunch?.state === "resting",
      townDayTaken,
      recentHitScore,
      lovedGiftReceived: storyState.lovedGiftChars.includes(String(s.id)),
      hearts: friendRec.hearts,
      matchaInspiredToday,
    });
    card.innerHTML = `
      <div class="staff-row">
        <img src="${staffPortrait(s.id)}" alt="${staffName(s.id, s.name)}" />
        <div style="flex:1">
          <div class="card-title">
            <span>${staffName(s.id, s.name)}</span>
            ${hearts ? `<span class="hearts-row">${hearts}</span>` : `<span class="badge">Director</span>`}
          </div>
          <div class="card-sub">${staffRole(s.id)}</div>
          <div class="staff-mood-row">
            <span class="mood-synergy-chip mood-${mood.id}" data-mood-char="${s.id}">${mood.icon} ${mood.label}</span>
          </div>
          <div class="staff-mood-tip">${mood.tip}</div>
          <div class="stat-chips" style="margin-top:4px">
            <span class="stat-chip">Des ${eff.design}</span>
            <span class="stat-chip">Code ${eff.tech}</span>
            <span class="stat-chip">Hype ${eff.hype}</span>
            ${salaryBadgeHtml}
          </div>
          ${craftModNoteHtml}
        </div>
      </div>
    `;

    const row = document.createElement("div");
    row.className = "btn-row-wrap";
    if (s.id !== "founder") {
      const talkBtn = document.createElement("button");
      talkBtn.className = "action-btn soft compact";
      talkBtn.textContent = "Talk";
      talkBtn.addEventListener("click", () => ctx.openCharacterDialogue(s.id));
      row.appendChild(talkBtn);
    }

    for (const stat of ["design", "tech", "hype"] as const) {
      const offer = s.training?.[stat];
      if (!offer) continue;
      const lbl = stat === "tech" ? "Code" : stat === "design" ? "Design" : "Hype";
      const tb = document.createElement("button");
      tb.className = "action-btn soft compact";
      tb.textContent = `+${lbl} (${fmtMoney(offer.costCents)})`;
      tb.disabled = !offer.enabled;
      tb.title = sanitizeText(offer.reason || `Permanent +1 ${lbl}, $0/season (uses today's dev shift).`);
      tb.addEventListener("click", () =>
        void ctx.runAction(() => ctx.worker.train(s.id, stat), `${staffName(s.id)} trained +1 ${lbl}! ($0/season; rejoins dev work tomorrow)`),
      );
      row.appendChild(tb);
    }

    if (s.id !== "founder") {
      if (s.pace) {
        const nextPace: "full" | "part" = s.pace.value === "full" ? "part" : "full";
        const pb = document.createElement("button");
        pb.className = "action-btn soft compact";
        const nextPayTxt = comp.togglePaceSalaryCents !== null ? `${fmtMoney(comp.togglePaceSalaryCents)}/s · ` : "";
        pb.textContent =
          s.pace.value === "full"
            ? `Part-Time (${nextPayTxt}½ craft)`
            : `Full-Time (${nextPayTxt}full craft)`;
        pb.disabled = !s.pace.enabled;
        pb.title = sanitizeText(
          s.pace.reason ||
            (s.pace.value === "full"
              ? `Switch to Part-Time (${nextPayTxt}halves each daily craft stat, rounded down; reversible anytime).`
              : `Return to Full-Time (${nextPayTxt}restores full daily craft).`),
        );
        pb.addEventListener("click", () =>
          void ctx.runAction(() => ctx.worker.setPace(s.id, nextPace), `${staffName(s.id)} switched to ${nextPace === "part" ? "Part-Time" : "Full-Time"}!`),
        );
        row.appendChild(pb);
      }
      if (s.raise && !s.raise.raised) {
        const statLbl = statLblFor(s.raise.stat);
        const rb = document.createElement("button");
        rb.className = "action-btn soft compact";
        rb.textContent = `Raise (+1 ${statLbl} · ${fmtMoney(s.raise.salaryCents)}/s)`;
        rb.disabled = !s.raise.enabled;
        rb.title = sanitizeText(s.raise.reason || `Raise seasonal salary to ${fmtMoney(s.raise.salaryCents)}/season for +1 daily ${statLbl}.`);
        rb.addEventListener("click", () =>
          void ctx.runAction(() => ctx.worker.giveRaise(s.id), `Gave ${staffName(s.id)} a raise (+1 ${statLbl})!`),
        );
        row.appendChild(rb);
      }
      if (s.profitShare && !s.profitShare.shared) {
        const ps = document.createElement("button");
        ps.className = "action-btn soft compact";
        ps.textContent = `Profit Share (${fmtMoney(s.profitShare.salaryCents)}/s + ${s.profitShare.percent}% sales)`;
        ps.disabled = !s.profitShare.enabled;
        ps.title = sanitizeText(
          s.profitShare.reason ||
            `Cut fixed seasonal pay to ${fmtMoney(s.profitShare.salaryCents)}/season with full craft, in exchange for ${s.profitShare.percent}% of future sales cash.`,
        );
        ps.addEventListener("click", () =>
          void ctx.runAction(() => ctx.worker.offerProfitShare(s.id), `${staffName(s.id)} accepted ${s.profitShare.percent}% studio profit share!`),
        );
        row.appendChild(ps);
      }
    }
    card.appendChild(row);
    const anyTrainOffered = Boolean(s.training?.design || s.training?.tech || s.training?.hype);
    if (anyTrainOffered) {
      const trainNote = document.createElement("div");
      trainNote.className = "staff-mood-tip";
      trainNote.textContent = s.trainedToday
        ? "📚 In training today — skips today's dev shift and rejoins tomorrow."
        : "Training adds +1 permanently ($0/season), using today's dev shift.";
      card.appendChild(trainNote);
    }
    body.appendChild(card);
  }

  const recruits = candidates.filter((c: any) => !c.hired);
  if (recruits.length > 0) {
    const recHdr = document.createElement("div");
    recHdr.className = "section-label";
    recHdr.textContent = "Available Indie Recruits";
    body.appendChild(recHdr);

    for (const c of recruits) {
      const staffInfo = staffList.find((st: any) => st.id === c.id) ?? null;
      const baseSalary = deriveAuthoritativeBaseSalaryCents(staffInfo);
      const statChipsHtml = staffInfo
        ? `<div class="stat-chips" style="margin-top:4px">
            <span class="stat-chip">Des ${staffInfo.design}</span>
            <span class="stat-chip">Code ${staffInfo.tech}</span>
            <span class="stat-chip">Hype ${staffInfo.hype}</span>
            ${baseSalary !== null && baseSalary > 0 ? `<span class="stat-chip">+${fmtMoney(baseSalary)}/season</span>` : ""}
          </div>`
        : "";
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="staff-row">
          <img src="${staffPortrait(c.id)}" alt="${staffName(c.id, c.name)}" />
          <div style="flex:1">
            <div class="card-title">
              <span>${staffName(c.id, c.name)}</span>
              <span class="badge amber">${c.costCents ? fmtMoney(c.costCents) : "Co-Founder"}</span>
            </div>
            <div class="card-sub">${staffRole(c.id, sanitizeText(c.role || ""))}</div>
            ${statChipsHtml}
          </div>
        </div>
      `;
      const btn = document.createElement("button");
      btn.className = c.id === "mira" && (ctx.state?.employees?.length ?? 0) === 0 ? "action-btn onboard-pulse" : "action-btn";
      const shippedCount = (tycoon.history ?? []).length;
      const lockReason =
        c.id === "theo"
          ? `Ship 1 game to unlock Theo (${shippedCount}/1)`
          : c.id === "creative"
          ? `Ship 3 games to unlock Sora (${shippedCount}/3)`
          : sanitizeText(c.reason || "Locked");
      const cashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);
      const canAffordHire = cashCents >= Number(c.costCents ?? 0);
      btn.textContent = !c.available
        ? lockReason
        : !canAffordHire
        ? `Need ${fmtMoney(c.costCents)} to Recruit`
        : `Recruit ${staffName(c.id, c.name)}`;
      btn.disabled = !c.available || !canAffordHire;
      btn.title = btn.textContent;
      btn.addEventListener("click", async () => {
        ctx.app.audio.playUiClick();
        try {
          const boot = await ctx.worker.hire(c.id);
          await ctx.syncFromBootstrap(boot);
          ctx.app.audio.playCoin();
          ctx.toast(`${staffName(c.id, c.name)} joined your Kamakura studio!`);
        } catch (e: any) {
          ctx.toast(sanitizeText(e.message || "Hire failed"));
        }
      });
      card.appendChild(btn);
      body.appendChild(card);
    }
  }
}
