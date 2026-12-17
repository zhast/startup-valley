/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  CARTRIDGE_SHELLS,
  CARTRIDGE_STICKERS,
  isGoldBoxArt,
  renderBoxArtDataUrl,
  saveCartridgeDesign,
} from "../boxArt";
import {
  buildKamakuraFanPosts,
  computeGenreCraftDiagnosis,
  computeLaunchPostMortem,
  contractClientName,
  displayProductName,
  extractFavoredTopicIds,
  generateCozyGameTitle,
  getFriendship,
  sanitizeText,
  saveCustomGameTitle,
  topicIcon,
  topicName,
  typeIcon,
  typeName,
} from "../japaneseTheme";
import {
  buildActiveBuildDirection,
  buildPitchTradeoffBrief,
  computeBuildCardGuidance,
  computeEstimatedPitchDays,
  computePitchDisclosureDefaults,
  computeTeamCraftReadiness,
  computeTeamMemberMood,
  evaluateSeasonalLaunchWindow,
  formatBackCatalogCopy,
  formatMarketingOptionLabel,
  formatSequelOfferCopy,
  getRumoredCombos,
  hasMatchaInspiredToday,
  loadStoryState,
  PITCH_FOCUS_PILLS,
} from "../storyEngine";
import { fmtMoney, type DrawerTabContext } from "./tabContext";

export function renderProjectsTab(body: HTMLElement, tycoon: any, ctx: DrawerTabContext): void {
  const cashCents = Number(ctx.state?.journey?.company?.cashCents ?? 0);
  const active = tycoon.developing;
  if (active) {
    const pct = Math.min(100, Math.round((active.devDays / Math.max(1, active.devDaysRequired)) * 100));
    const bugs = typeof active.bugs === "object" && active.bugs ? active.bugs : null;
    const bugsRem = bugs ? Number(bugs.count ?? 0) : 0;
    const curPlan = active.dayPlan?.stat ?? "even";
    const playtest = active.playtest;
    const playtestBand = playtest?.band as "high" | "mid" | "low" | null;
    const showForecast = Boolean(playtestBand && (ctx.playtestedIds.has(active.id) || playtestBand));
    const forecastText =
      playtestBand === "high"
        ? "High (8–10/10)"
        : playtestBand === "mid"
        ? "Mid (5–7/10)"
        : playtestBand === "low"
        ? "Low (1–4/10)"
        : "";
    const prodTitle = displayProductName(active);
    const isRenaming = ctx.getRenamingProductId() === active.id;
    const hasPendingSpark = ctx.hasPendingSparkForActiveBuild();
    const crunchState = (active.crunch?.state ?? null) as "idle" | "armed" | "resting" | null;
    const crunchResting = crunchState === "resting";
    const armedTactics: string[] = [];
    if (active.feature?.added) armedTactics.push("Side-Quest ✓");
    if (crunchState === "armed") armedTactics.push("Sprint Armed ✓");
    if (crunchResting) armedTactics.push("Resting Today ☕");
    if (active.publisher?.signed) armedTactics.push("Published ✓");
    if (active.researchSpike?.pending) armedTactics.push("Spike Armed ✓");
    if (active.slip?.pending) armedTactics.push("Day Held ✓");
    const guidance = computeBuildCardGuidance({
      ready: Boolean(active.ready),
      devDays: Number(active.devDays ?? 0),
      devDaysRequired: Number(active.devDaysRequired ?? 3),
      bugsCount: bugsRem,
      bugsFixing: Boolean(bugs?.fixing),
      hasPendingSpark,
      armedTactics,
      pivotOpen: ctx.getPivotOpen(),
      userToggledTactics: ctx.getBuildTacticsOpen(),
      crunchState,
      researchSpikePending: Boolean(active.researchSpike?.pending),
    });
    const activeArtUrl = renderBoxArtDataUrl({
      productId: String(active.id || ""),
      topicId: String(active.topicId || "gaming"),
      typeId: String(active.typeId || "course"),
      title: prodTitle,
    });
    const activeTypeObj = (tycoon.types ?? []).find((t: any) => t.id === active.typeId) ?? null;
    const activeDir = buildActiveBuildDirection({
      dev: active,
      typeWeights: activeTypeObj,
      favoredTopicIds: extractFavoredTopicIds(tycoon.calendar),
      rivalTopicId: tycoon.rival?.topicId ?? null,
      shippedHistory: tycoon.history ?? [],
      dayOfSeason: Number(tycoon.calendar?.dayOfSeason ?? 0) || null,
    });

    const card = document.createElement("div");
    card.className = "card active-build-card";
    card.innerHTML = `
      <div class="build-header-row">
        <span class="box-art-wrap sm"><img class="box-art-img sm" src="${activeArtUrl}" alt="${prodTitle}" /></span>
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
          <div class="card-title">
            ${
              isRenaming
                ? `<div class="inline-rename-row" style="flex:1"><input type="text" id="inp-inline-rename" maxlength="40" value="${prodTitle.replace(/"/g, "&quot;")}" /><button type="button" class="icon-mini-btn" id="btn-save-rename">✓</button></div>`
                : `<span style="display:inline-flex;align-items:center;gap:5px;min-width:0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${prodTitle}</span> <button type="button" class="icon-mini-btn" id="btn-edit-title" title="Rename build" style="padding:2px 5px;font-size:11px">✏️</button></span>`
            }
            <span class="badge">${active.devDays}/${active.devDaysRequired}d</span>
          </div>
          <div class="card-sub">${topicName(active.topicId, active.topicName)} · ${typeName(active.typeId, active.typeName)}${active.sequel?.isSequel ? " · Sequel" : ""}${active.publisher?.signed ? " · Published" : ""}</div>
        </div>
      </div>
      <div class="build-direction-strip" id="active-build-direction">
        ${activeDir.tags.map((t) => `<span class="build-dir-tag tone-${t.tone}" data-dir-tag="${t.id}">${t.label}</span>`).join("")}
      </div>
      <div class="stat-chips">
        <span class="stat-chip">Design ${active.design ?? 0}</span>
        <span class="stat-chip">Code ${active.tech ?? 0}</span>
        <span class="stat-chip">Hype ${active.hype ?? 0}</span>
        ${bugsRem > 0 ? `<span class="badge danger">🐞 ${bugsRem} Bug${bugsRem === 1 ? "" : "s"}</span>` : `<span class="badge great">✓ Clean Build</span>`}
      </div>
      <div class="progress-bar"><span style="width:${pct}%"></span></div>
      ${
        guidance.recommendationBanner
          ? `<div class="build-guidance-note tone-${guidance.recommendationTone ?? "amber"}" id="build-guidance-note">${guidance.recommendationBanner}</div>`
          : ""
      }
      ${
        showForecast && playtestBand && ctx.playtestedIds.has(active.id)
          ? `<div class="forecast-pill ${playtestBand}" id="playtest-forecast-pill"><span>Playtest Review Forecast</span><span>${forecastText}</span></div>`
          : ""
      }
    `;

    const editTitleBtn = card.querySelector("#btn-edit-title");
    if (editTitleBtn) {
      editTitleBtn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        ctx.setRenamingProductId(active.id);
        ctx.renderDrawer();
      });
    }
    const saveRenameBtn = card.querySelector("#btn-save-rename");
    const renameInput = card.querySelector<HTMLInputElement>("#inp-inline-rename");
    if (saveRenameBtn && renameInput) {
      const commitRename = () => {
        const v = renameInput.value.trim();
        if (v) saveCustomGameTitle(active.id, v);
        ctx.setRenamingProductId(null);
        ctx.refreshChrome();
        ctx.renderDrawer();
      };
      saveRenameBtn.addEventListener("click", commitRename);
      renameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") commitRename();
        if (e.key === "Escape") {
          ctx.setRenamingProductId(null);
          ctx.renderDrawer();
        }
      });
    }

    const planLabel = document.createElement("div");
    planLabel.className = "section-label";
    planLabel.id = "active-build-focus-label";
    planLabel.textContent = `Today's Focus · ${activeDir.focusHintLabel}`;
    card.appendChild(planLabel);

    const pillGroup = document.createElement("div");
    pillGroup.className = "pill-group";
    for (const opt of [
      { id: "even", label: "Balanced" },
      { id: "design", label: "Design" },
      { id: "tech", label: "Code" },
      { id: "hype", label: "Hype" },
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `pill-opt ${curPlan === opt.id ? "active" : ""}`;
      b.textContent = opt.label;
      b.addEventListener("click", () => void ctx.runAction(() => ctx.worker.setDayPlan(opt.id), `Today's studio focus: ${opt.label}`));
      pillGroup.appendChild(b);
    }
    card.appendChild(pillGroup);

    // Contextual Quick Actions: only show what is directly relevant right now (max 2–3 calm controls)
    const quickRow = document.createElement("div");
    quickRow.className = "btn-grid-2";
    quickRow.id = "build-quick-actions";

    if (hasPendingSpark) {
      const sparkBtn = document.createElement("button");
      sparkBtn.type = "button";
      sparkBtn.className = "action-btn amber";
      sparkBtn.id = "btn-build-spark";
      sparkBtn.textContent = "💡 Team Creative Idea!";
      sparkBtn.title = "Hear your team's mid-build creative direction idea.";
      sparkBtn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        ctx.openMidBuildSparkCard(false);
      });
      quickRow.appendChild(sparkBtn);
    }

    if (bugs && (bugsRem > 0 || bugs.fixing)) {
      const bugBtn = document.createElement("button");
      bugBtn.type = "button";
      bugBtn.className = crunchResting ? "action-btn soft" : "action-btn danger";
      bugBtn.id = "btn-squash-bugs";
      bugBtn.textContent = crunchResting
        ? bugs.fixing
          ? "🐞 Bug Pass Armed (0 Today)"
          : "🐞 Squash Bugs (Resting)"
        : bugs.fixing
        ? "🐞 Bug Pass Armed ✓"
        : active.ready
        ? `🐞 Squash Bugs (${bugsRem} · +1d)`
        : `🐞 Squash Bugs (${bugsRem})`;
      bugBtn.disabled = Boolean(bugs.fixing || crunchResting);
      bugBtn.title = crunchResting
        ? bugs.fixing
          ? "Bug-squash pass was already armed, but team is resting from Focus Sprint today (0 personal craft) so it clears 0 bugs and disarms on End Day."
          : active.ready
          ? "Team is resting from Focus Sprint today (0 personal craft, so bug-squash clears 0 bugs). End the rest day first before squashing, or Ship Now."
          : "Team is resting from Focus Sprint today (0 personal craft, so bug-squash clears 0 bugs). End the rest day first, then squash bugs."
        : bugs.fixing
        ? "Bug-squash pass armed — click End Day to run it before shipping."
        : "Spend 1 office day clearing remaining bugs for a cleaner review.";
      bugBtn.addEventListener("click", () =>
        void ctx.runAction(
          () => ctx.worker.fixBugs(),
          "Bug-squash pass armed! End Day to clear bugs before shipping.",
          () => ctx.app.burstBugSquash(false),
        ),
      );
      quickRow.appendChild(bugBtn);
    }

    if (Number(active.devDays ?? 0) >= 1 || active.ready) {
      const devCrtBtn = document.createElement("button");
      devCrtBtn.type = "button";
      devCrtBtn.className = "action-btn soft";
      devCrtBtn.id = "btn-playtest-dev-crt";
      devCrtBtn.textContent = "🕹 Playtest on CRT";
      devCrtBtn.title = "Optional 16-bit arcade preview of your in-progress build (saves CRT medal only; does not change build stats).";
      devCrtBtn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        ctx.openCrtPlaytest({ ...active, isDevBuild: true });
      });
      quickRow.appendChild(devCrtBtn);
    }

    if (playtest && playtest.enabled) {
      const alreadyRan = ctx.playtestedIds.has(active.id) && Boolean(playtestBand);
      const ptBtn = document.createElement("button");
      ptBtn.type = "button";
      ptBtn.className = "action-btn soft";
      ptBtn.id = "btn-run-playtest";
      ptBtn.textContent = alreadyRan ? `Forecast: ${playtestBand?.toUpperCase()}` : "🔍 Review Forecast";
      ptBtn.title = "Preview your likely critic review band before launch.";
      ptBtn.addEventListener("click", () =>
        void ctx.runAction(
          () => ctx.worker.playtest(),
          `Playtest complete! Forecast: ${playtestBand === "high" ? "High (8–10)" : playtestBand === "mid" ? "Mid (5–7)" : "Low (1–4)"}`,
          () => {
            ctx.playtestedIds.add(active.id);
            ctx.renderDrawer();
          },
        ),
      );
      quickRow.appendChild(ptBtn);
    }

    if (quickRow.children.length > 0) card.appendChild(quickRow);

    // Clear Contextual Primary Action
    if (guidance.primaryAction === "ship") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "action-btn amber";
      btn.id = "btn-ship-release";
      btn.textContent = "🚀 Ship Release & View Critic Reviews!";
      btn.addEventListener("click", () => void ctx.handleRelease(active.id));
      card.appendChild(btn);

      if (active.ready && crunchResting && bugsRem > 0) {
        const restBtn = document.createElement("button");
        restBtn.type = "button";
        restBtn.className = "action-btn soft";
        restBtn.id = "btn-work-end-day";
        restBtn.textContent = "☕ Rest & End Day (0 bugs cleared today)";
        restBtn.title = "Finish today's Sprint Recovery day first so you can squash bugs tomorrow instead of shipping with bugs.";
        restBtn.addEventListener("click", () => void ctx.handleEndDay());
        card.appendChild(restBtn);
      }
    } else if (active.ready && bugs?.fixing && bugsRem > 0 && !crunchResting) {
      const fixDayBtn = document.createElement("button");
      fixDayBtn.type = "button";
      fixDayBtn.className = "action-btn amber";
      fixDayBtn.id = "btn-work-end-day";
      fixDayBtn.textContent = "🐞 Run Bug-Squash Pass & End Day";
      fixDayBtn.addEventListener("click", () => void ctx.handleEndDay());
      card.appendChild(fixDayBtn);

      const shipAnywayBtn = document.createElement("button");
      shipAnywayBtn.type = "button";
      shipAnywayBtn.className = "action-btn soft";
      shipAnywayBtn.id = "btn-ship-release";
      shipAnywayBtn.textContent = `Ship Now Anyway (${bugsRem} bug${bugsRem === 1 ? "" : "s"})`;
      shipAnywayBtn.title = "Skip the armed bug-squash pass and launch immediately with current bugs.";
      shipAnywayBtn.addEventListener("click", () => void ctx.handleRelease(active.id));
      card.appendChild(shipAnywayBtn);
    } else {
      const slipArmed = Boolean(active.slip === true || (typeof active.slip === "object" && active.slip?.pending));
      const fixArmed = Boolean(bugs?.fixing && bugsRem > 0 && !crunchResting);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = fixArmed ? "action-btn amber" : "action-btn";
      btn.id = "btn-work-end-day";
      btn.textContent = slipArmed
        ? "⏳ Hold & End Day"
        : crunchResting
        ? "☕ Rest & End Day"
        : fixArmed
        ? "🐞 Fix & End Day"
        : "Work & End Day";
      btn.addEventListener("click", () => void ctx.handleEndDay());
      card.appendChild(btn);
    }

    // Optional Producer Tactics (Progressive Disclosure — 1 click away, never hidden if armed!)
    const tactGrid = document.createElement("div");
    tactGrid.className = "btn-grid-2";

    if (active.feature) {
      const ftBtn = document.createElement("button");
      ftBtn.type = "button";
      ftBtn.className = "action-btn soft";
      const added = Boolean(active.feature.added);
      ftBtn.textContent = added ? "Side-Quest Added ✓" : "+Side-Quest (+1d, +10%)";
      ftBtn.disabled = added;
      ftBtn.title = added ? "Bonus Side-Quest DLC already added." : "Adds 1 build day and +10% launch demand (free).";
      ftBtn.addEventListener("click", () => void ctx.runAction(() => ctx.worker.addFeature(), "Added Bonus Side-Quest! (+10% launch demand)"));
      tactGrid.appendChild(ftBtn);
    }

    if (active.pressDemo) {
      const shown = Boolean(active.pressDemo.shown);
      const cost = Number(active.pressDemo.costCents ?? 3000);
      const canAfford = cashCents >= cost;
      const pdBtn = document.createElement("button");
      pdBtn.type = "button";
      pdBtn.className = "action-btn soft";
      pdBtn.textContent = shown ? "Press Demo Shown ✓" : `Press Demo (${fmtMoney(cost)})`;
      pdBtn.disabled = shown || !canAfford;
      pdBtn.title = shown ? "Already previewed for press." : canAfford ? "Show early build to press for +4 Fans." : `Need ${fmtMoney(cost)} cash.`;
      pdBtn.addEventListener("click", () => void ctx.runAction(() => ctx.worker.showPressDemo(), "Press Demo impressed reviewers! (+4 Fans)"));
      tactGrid.appendChild(pdBtn);
    }

    if (active.crunch) {
      const st = active.crunch.state as "idle" | "armed" | "resting";
      const crBtn = document.createElement("button");
      crBtn.type = "button";
      crBtn.className = "action-btn soft";
      crBtn.textContent = st === "armed" ? "Sprint Armed ✓" : st === "resting" ? "Resting Today (0 craft)" : "Focus Sprint";
      crBtn.disabled = st !== "idle";
      crBtn.title =
        st === "idle"
          ? "Push 2× personal craft on today's End Day (+1 bug, followed by 1 recovery day with 0 personal craft)."
          : st === "armed"
          ? "Focus Sprint armed for today's End Day (2× personal craft, +1 bug, then 1 recovery day tomorrow)."
          : active.ready
          ? "Team is recovering from a Focus Sprint today (0 personal craft on End Day). Ship now, or rest today before squashing bugs."
          : "Team is recovering from a Focus Sprint today (0 personal craft on End Day).";
      crBtn.addEventListener("click", () => void ctx.runAction(() => ctx.worker.crunch(), "Evening sprint armed—extra craft points today!"));
      tactGrid.appendChild(crBtn);
    }

    if (active.publisher) {
      const signed = Boolean(active.publisher.signed);
      const pubBtn = document.createElement("button");
      pubBtn.type = "button";
      pubBtn.className = "action-btn soft";
      pubBtn.textContent = signed ? "Publisher Signed ✓" : `Publisher (+${fmtMoney(active.publisher.advanceCents)})`;
      pubBtn.disabled = signed;
      pubBtn.title = signed
        ? `Indie Collective takes ${active.publisher.cutPercent}% of sales.`
        : `Receive +${fmtMoney(active.publisher.advanceCents)} advance cash now (${active.publisher.cutPercent}% launch sales cut).`;
      pubBtn.addEventListener("click", () =>
        void ctx.runAction(
          () => ctx.worker.signPublisher(),
          `Signed with Indie Collective! (+${fmtMoney(active.publisher.advanceCents)} advance)`,
          () => ctx.app.audio.playCoin(),
        ),
      );
      tactGrid.appendChild(pubBtn);
    }

    if (active.researchSpike) {
      const rs = active.researchSpike;
      const rsBtn = document.createElement("button");
      rsBtn.type = "button";
      rsBtn.className = "action-btn soft";
      rsBtn.id = "btn-research-spike";
      rsBtn.textContent = rs.used
        ? `Spike (+${rs.points} RP ✓)`
        : rs.pending && crunchResting
        ? "Spike Armed (0 RP Today)"
        : rs.pending
        ? "Research Spike Armed ✓"
        : crunchResting
        ? "Research Spike (Resting)"
        : "Research Spike (+RP)";
      rsBtn.disabled = !rs.enabled || rs.pending || rs.used || crunchResting;
      rsBtn.title = crunchResting
        ? rs.pending
          ? "Research Spike was already armed, but team is resting from Focus Sprint today (0 personal craft) so it will yield 0 RP on End Day."
          : "Team is resting from Focus Sprint today (0 personal craft, so a Research Spike would yield 0 RP). Wait until after today's rest day."
        : sanitizeText(rs.reason || "Convert next dev day's personal craft into Research Points.");
      rsBtn.addEventListener("click", () =>
        void ctx.runAction(() => ctx.worker.researchSpike(), "Research Spike armed! Tomorrow's craft converts to RP."),
      );
      tactGrid.appendChild(rsBtn);
    }

    if (active.slip) {
      const sl = active.slip;
      const slBtn = document.createElement("button");
      slBtn.type = "button";
      slBtn.className = "action-btn soft";
      slBtn.textContent = sl.pending ? "Day Held ✓" : "Hold Day (+1d Buffer)";
      slBtn.disabled = !sl.enabled || sl.pending;
      slBtn.title = sanitizeText(sl.reason || "Pause crafting tomorrow to keep cash/schedule flexible.");
      slBtn.addEventListener("click", () =>
        void ctx.runAction(() => ctx.worker.slipDay(), "Held tomorrow's dev day."),
      );
      tactGrid.appendChild(slBtn);
    }

    if (active.pivot && !active.pivot.used) {
      const pv = active.pivot;
      const pvBtn = document.createElement("button");
      pvBtn.type = "button";
      pvBtn.className = "action-btn soft";
      pvBtn.id = "btn-toggle-pivot";
      pvBtn.textContent = ctx.getPivotOpen() ? "Hide Pivot" : "Creative Pivot";
      pvBtn.disabled = !pv.enabled;
      pvBtn.title = sanitizeText(pv.reason || "Change Theme or Genre mid-build once if playtest looks rough.");
      pvBtn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        ctx.setPivotOpen(!ctx.getPivotOpen());
        ctx.setBuildTacticsOpen(true);
        ctx.renderDrawer();
      });
      tactGrid.appendChild(pvBtn);
    }

    if (active.earlyAccess && !active.ready) {
      const ea = active.earlyAccess;
      const eaBtn = document.createElement("button");
      eaBtn.type = "button";
      eaBtn.className = "action-btn soft";
      eaBtn.textContent = ea.enabled ? `Early Access (-${ea.penalty}★)` : "Early Access";
      eaBtn.disabled = !ea.enabled;
      eaBtn.title = ea.enabled
        ? `Ship ${ea.daysLeft}d early for immediate cash (-${ea.penalty} review score penalty).`
        : sanitizeText(ea.reason || "Work at least 1 day before shipping Early Access.");
      eaBtn.addEventListener("click", () => void ctx.handleEarlyAccess(active.id));
      tactGrid.appendChild(eaBtn);
    }

    const tacticsDetails = document.createElement("details");
    tacticsDetails.className = "build-tactics";
    tacticsDetails.id = "build-tactics-details";
    tacticsDetails.open = guidance.tacticsOpen;
    const tactSummary = document.createElement("summary");
    tactSummary.id = "build-tactics-summary";
    tactSummary.title = guidance.tacticsSummaryLabel;
    tactSummary.innerHTML = `<span>🧰 Producer Tactics</span><span class="pitch-advanced-meta">${guidance.tacticsMetaLabel}</span>`;
    tacticsDetails.appendChild(tactSummary);
    tacticsDetails.addEventListener("toggle", () => {
      ctx.setBuildTacticsOpen(tacticsDetails.open);
    });

    const tactBody = document.createElement("div");
    tactBody.className = "build-tactics-body";
    if (tactGrid.children.length > 0) tactBody.appendChild(tactGrid);

    if (ctx.getPivotOpen() && active.pivot?.enabled) {
      const pvTopics = (active.pivot.options?.topics ?? []).filter((t: any) => t.unlocked !== false);
      const pvTypes = (active.pivot.options?.types ?? []).filter((t: any) => t.unlocked !== false);
      const pvBox = document.createElement("div");
      pvBox.className = "card";
      pvBox.style.background = "#f5ebda";
      pvBox.innerHTML = `
        <div class="card-title"><span>Pivot Theme / Genre (Once)</span></div>
        <div class="field-grid-2">
          <div class="field-row"><label>New Theme</label><select id="sel-pivot-topic">${pvTopics.map((t: any) => `<option value="${t.id}" ${t.id === active.topicId ? "selected" : ""}>${topicName(t.id, t.name)}</option>`).join("")}</select></div>
          <div class="field-row"><label>New Genre</label><select id="sel-pivot-type">${pvTypes.map((t: any) => `<option value="${t.id}" ${t.id === active.typeId ? "selected" : ""}>${typeName(t.id, t.name)}</option>`).join("")}</select></div>
        </div>
        <button type="button" class="action-btn amber" id="btn-confirm-pivot">Confirm Creative Pivot</button>
      `;
      pvBox.querySelector("#btn-confirm-pivot")!.addEventListener("click", () => {
        const nt = (pvBox.querySelector("#sel-pivot-topic") as HTMLSelectElement).value;
        const ng = (pvBox.querySelector("#sel-pivot-type") as HTMLSelectElement).value;
        ctx.setPivotOpen(false);
        void ctx.runAction(() => ctx.worker.pivot(nt, ng), `Pivoted build to ${topicName(nt)} ${typeName(ng)}!`);
      });
      tactBody.appendChild(pvBox);
    }

    if (active.cancel?.enabled) {
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "action-btn soft compact";
      cancelBtn.style.alignSelf = "flex-end";
      cancelBtn.textContent = ctx.getConfirmCancelBuild() ? "Confirm Cancel Build?" : "Cancel Build";
      cancelBtn.addEventListener("click", () => {
        if (!ctx.getConfirmCancelBuild()) {
          ctx.setConfirmCancelBuild(true);
          ctx.setBuildTacticsOpen(true);
          ctx.renderDrawer();
          return;
        }
        ctx.setConfirmCancelBuild(false);
        void ctx.runAction(() => ctx.worker.cancelBuild(), "Shelved current prototype.");
      });
      tactBody.appendChild(cancelBtn);
    }

    if (tactBody.children.length > 0) {
      tacticsDetails.appendChild(tactBody);
      card.appendChild(tacticsDetails);
    }
    body.appendChild(card);
  } else {
    const pitch = ctx.pitch;
    const topics: any[] = (tycoon.topics ?? []).filter((t: any) => t.unlocked !== false);
    const types: any[] = (tycoon.types ?? []).filter((t: any) => t.unlocked !== false);
    const acceptedContract = tycoon.contract?.status === "accepted" ? tycoon.contract : null;
    if (acceptedContract) {
      const pairChanged =
        pitch.selectedTopic !== acceptedContract.topicId || pitch.selectedType !== acceptedContract.typeId;
      pitch.selectedTopic = acceptedContract.topicId;
      pitch.selectedType = acceptedContract.typeId;
      if (pairChanged) {
        pitch.customTitle = generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);
      }
    }
    if (topics.length && !topics.some((t) => t.id === pitch.selectedTopic)) pitch.selectedTopic = topics[0].id;
    if (types.length && !types.some((t) => t.id === pitch.selectedType)) pitch.selectedType = types[0].id;
    if (!pitch.customTitle) pitch.customTitle = generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);

    const discoveredKey = `${pitch.selectedTopic}:${pitch.selectedType}`;
    const shippedHistory: any[] = tycoon.history ?? [];
    const discoveredByKey = new Map<string, string>();
    const priorScoreByKey = new Map<string, number>();
    const shippedTopicIds = new Set<string>();
    for (const p of shippedHistory) {
      if (p.topicId) shippedTopicIds.add(String(p.topicId));
      const k = `${p.topicId}:${p.typeId}`;
      if (p.fit && !discoveredByKey.has(k)) discoveredByKey.set(k, p.fit);
      if (p.review?.score && !priorScoreByKey.has(k)) priorScoreByKey.set(k, Number(p.review.score));
    }
    const rumoredSet = getRumoredCombos();
    const favoredIds = new Set<string>(extractFavoredTopicIds(tycoon.calendar));
    const rivalTopicId: string | null = tycoon.rival?.topicId ?? null;

    const discoveredFit = discoveredByKey.get(discoveredKey) ?? null;
    const isRumored = !discoveredFit && rumoredSet.has(discoveredKey);
    const isFavored = favoredIds.has(pitch.selectedTopic);
    const isRivalTopic = rivalTopicId === pitch.selectedTopic;

    const sizes: any[] = tycoon.sizeOptions ?? [{ id: "catalog", label: "Standard" }, { id: "short", label: "Mini (-1d)" }, { id: "long", label: "Epic (+1d)" }];
    const focuses: any[] = tycoon.focusOptions ?? PITCH_FOCUS_PILLS;
    const audiences: any[] = tycoon.audienceOptions ?? [{ id: "everyone", label: "Everyone" }, { id: "regulars", label: "Series Fans" }, { id: "newcomers", label: "New Players" }];
    const prices: any[] = tycoon.priceSteps ?? [{ percent: 80, label: "-20% Indie" }, { percent: 100, label: "Standard" }, { percent: 120, label: "+20% Deluxe" }];
    const mktOpts: any[] = tycoon.marketingOptions ?? [{ id: "none", label: "Word of Mouth", costCents: 0, enabled: true }];
    const engineOwned = Boolean(tycoon.engine?.owned);

    const selTypeObj = types.find((t) => t.id === pitch.selectedType) ?? types[0];
    const baseDays = Number(selTypeObj?.devDays ?? 3);
    const estDays = computeEstimatedPitchDays(baseDays, pitch.selectedSize);

    // Compute live Team Craft Readiness purely from authoritative tycoon.staff & current mood cues
    const storySt = loadStoryState();
    const curDay = Number(ctx.state?.clock?.day ?? 1);
    const matchaToday = hasMatchaInspiredToday(curDay);
    const recentHitScore = shippedHistory.reduce((m: number, g: any) => Math.max(m, Number(g.review?.score ?? 0)), 0);
    const hiredStaff: any[] = (tycoon.staff ?? []).filter((s: any) => s.hired);
    const inspiredCount = hiredStaff.filter((s: any) => {
      const id = String(s.id);
      const mood = computeTeamMemberMood({
        charId: id,
        isDeveloping: false,
        bugsCount: 0,
        crunchActive: s.pace?.value === "crunch",
        townDayTaken: Boolean(tycoon.townDay?.taken),
        recentHitScore,
        lovedGiftReceived: storySt.lovedGiftChars.includes(id),
        hearts: id === "founder" ? 0 : getFriendship(id).hearts,
        matchaInspiredToday: matchaToday,
      });
      return mood.id === "inspired";
    }).length;
    const selSizeObj = sizes.find((s) => s.id === pitch.selectedSize) ?? sizes[0];
    const selFocusObj = PITCH_FOCUS_PILLS.find((f) => f.id === pitch.selectedFocus) ?? PITCH_FOCUS_PILLS[0];
    const selPriceObj = prices.find((p) => Number(p.percent) === Number(pitch.selectedPrice)) ?? prices[1] ?? prices[0];
    if (!audiences.some((a) => a.id === pitch.selectedAudience)) {
      pitch.selectedAudience = audiences[0]?.id ?? "everyone";
    }
    const matchedMkt = mktOpts.find((m) => m.id === pitch.selectedMarketing);
    if (!matchedMkt || matchedMkt.enabled === false) {
      pitch.selectedMarketing = "none";
    }
    const selAudienceObj = audiences.find((a) => a.id === pitch.selectedAudience) ?? audiences[0];
    const selMktObj = mktOpts.find((m) => m.id === pitch.selectedMarketing) ?? mktOpts[0];
    const pitchDisclosure = computePitchDisclosureDefaults({
      shippedCount: shippedHistory.length,
      engineOwned,
      engineId: tycoon.engine?.id ? String(tycoon.engine.id) : null,
      userToggledAdvanced: ctx.getPitchAdvancedOpen(),
      userEngineChoice: pitch.userSelectedEngine,
      focusLabel: selFocusObj?.label || "Balanced",
      sizeLabel: selSizeObj?.label || "Standard",
      priceLabel: selPriceObj?.label || "Standard",
      pricePercent: Number(pitch.selectedPrice ?? 100),
      audienceId: pitch.selectedAudience,
      audienceLabel: selAudienceObj?.label || "Everyone",
      marketingId: pitch.selectedMarketing,
      marketingLabel: selMktObj?.label || "None",
      marketingCostCents: Number(selMktObj?.costCents ?? 0),
    });
    pitch.selectedEngine = pitchDisclosure.recommendedEngineId;

    const pitchWindow = evaluateSeasonalLaunchWindow({
      dayOfSeason: Number(tycoon.calendar?.dayOfSeason ?? 0) || null,
      estDaysRemaining: estDays,
      isFavoredToday: isFavored,
      isRivalToday: isRivalTopic,
    });

    const readiness = computeTeamCraftReadiness({
      staff: hiredStaff,
      upgrades: tycoon.upgrades ?? [],
      officeLevel: Number(tycoon.office?.level ?? 1),
      inspiredCount,
      engineId: pitch.selectedEngine || null,
      discoveredFit,
      isRumored,
      isFavored,
      isRivalTopic,
      trendWindow: pitchWindow.trendWindow,
      trendSalesDays: pitchWindow.trendSalesDays,
      rivalWindow: pitchWindow.rivalWindow,
    });
    const upgradeParts: string[] = [];
    if (readiness.upgradeBonusDesign > 0) upgradeParts.push(`+${readiness.upgradeBonusDesign} Des`);
    if (readiness.upgradeBonusTech > 0) upgradeParts.push(`+${readiness.upgradeBonusTech} Code`);
    if (readiness.upgradeBonusHype > 0) upgradeParts.push(`+${readiness.upgradeBonusHype} Hype`);
    const modifierParts: string[] = [];
    if (readiness.partTimeCount > 0) modifierParts.push(`${readiness.partTimeCount} Part-Time`);
    if (readiness.raisedCount > 0) modifierParts.push(`${readiness.raisedCount} Raised`);
    const detailNotes = [...upgradeParts, ...modifierParts];
    const statPillTitle = detailNotes.length > 0
      ? `Effective daily build craft (reflects ${detailNotes.join(", ")})`
      : "Effective daily build craft from active studio team";
    const teamCount = readiness.teamCount;

    const latestShipped = shippedHistory[0] ?? null;
    const latestBugCount = latestShipped
      ? typeof latestShipped.bugs === "number"
        ? Math.max(0, latestShipped.bugs)
        : Math.max(0, Number(latestShipped.bugs?.count ?? 0))
      : 0;
    const latestTypeDef = latestShipped
      ? (tycoon.types ?? []).find((t: any) => t.id === latestShipped.typeId) ?? null
      : null;
    const latestDiag = latestShipped
      ? computeGenreCraftDiagnosis(
          latestShipped,
          latestTypeDef
            ? {
                design: Number(latestTypeDef.design ?? 0),
                tech: Number(latestTypeDef.tech ?? 0),
                hype: Number(latestTypeDef.hype ?? 0),
                devDays: Number(latestTypeDef.devDays ?? 0),
              }
            : null,
        )
      : null;
    const latestRelDay = Number(latestShipped?.releasedDay ?? 0);
    const latestSameSeason =
      latestRelDay <= 0 || curDay <= 0 || Math.floor((latestRelDay - 1) / 28) === Math.floor((curDay - 1) / 28);
    const latestScore = Number(latestShipped?.review?.score ?? 0);
    const latestLeadLag =
      latestDiag?.leadLagging &&
      latestDiag.leadLabel &&
      latestDiag.leadActual !== null &&
      latestDiag.ideal !== null &&
      (latestScore < 9 || latestDiag.leadActual * 4 <= latestDiag.ideal * 3)
        ? { statLabel: latestDiag.leadLabel, actual: latestDiag.leadActual, ideal: latestDiag.ideal }
        : null;
    const latestLaunchCtx = latestShipped
      ? {
          title: displayProductName(latestShipped),
          topicId: String(latestShipped.topicId ?? ""),
          topicName: topicName(latestShipped.topicId, latestShipped.topicName),
          score: latestScore,
          fit: String(latestShipped.fit ?? "good"),
          bugs: latestBugCount,
          wasRivalClash: Boolean(latestSameSeason && rivalTopicId && latestShipped.topicId === rivalTopicId),
          leadLagging: latestLeadLag,
          spreadBugs: latestDiag?.spreadBugs ?? 0,
        }
      : null;

    const buildCurrentBrief = () =>
      buildPitchTradeoffBrief({
        selectedTopicId: pitch.selectedTopic,
        selectedTopicName: topicName(pitch.selectedTopic),
        selectedTypeName: typeName(pitch.selectedType, selTypeObj?.name),
        typeWeights: {
          devDays: baseDays,
          priceCents: Number(selTypeObj?.priceCents ?? 1900),
          design: Number(selTypeObj?.design ?? 2),
          tech: Number(selTypeObj?.tech ?? 2),
          hype: Number(selTypeObj?.hype ?? 2),
        },
        estDays,
        teamDesign: readiness.totalDesign,
        teamTech: readiness.totalTech,
        teamHype: readiness.totalHype,
        discoveredFit,
        priorComboScore: priorScoreByKey.get(discoveredKey) ?? null,
        isRumored,
        isFavored,
        isRivalTopic,
        trendWindow: pitchWindow.trendWindow,
        trendSalesDays: pitchWindow.trendSalesDays,
        rivalWindow: pitchWindow.rivalWindow,
        seasonName: String(tycoon.calendar?.seasonName ?? "") || null,
        selectedSize: pitch.selectedSize,
        selectedAudience: pitch.selectedAudience,
        selectedPrice: Number(pitch.selectedPrice ?? 100),
        selectedFocus: pitch.selectedFocus,
        hasPriorOnTopic: shippedTopicIds.has(pitch.selectedTopic),
        lastLaunch: latestLaunchCtx,
      });
    const pitchBrief = buildCurrentBrief();

    const formatSizeOption = (s: any): string => {
      if (s.id === "short") return `${s.label} (−1d)`;
      if (s.id === "long") return `${s.label} (+1d)`;
      return `Standard`;
    };
    const formatAudienceOption = (a: any): string => {
      if (a.id === "regulars") {
        return pitchBrief.hasPriorOnTopic ? `${a.label} ✓` : `${a.label} (0★)`;
      }
      if (a.id === "newcomers") return `${a.label} (+2★)`;
      return `${a.label}`;
    };
    const formatPriceOption = (p: any): string => {
      const pct = Number(p.percent ?? 100);
      const dollars = Math.max(1, Math.round((Number(selTypeObj?.priceCents ?? 1900) * pct) / 10000));
      return `${p.label} ($${dollars})`;
    };

    const focusPillsHtml = PITCH_FOCUS_PILLS.map((fp) => {
      const matchOpt = focuses.find((f: any) => f.id === fp.id);
      const lbl = matchOpt?.id === "tech" ? "Code" : matchOpt?.label || fp.label;
      const sel = pitch.selectedFocus === fp.id;
      return `<button type="button" class="craft-focus-pill ${sel ? "active" : ""}" data-focus="${fp.id}" aria-pressed="${sel}">${fp.icon} ${lbl}</button>`;
    }).join("");

    const pitchBoxUrl = renderBoxArtDataUrl({
      topicId: pitch.selectedTopic,
      typeId: pitch.selectedType,
      title: pitch.customTitle,
      shellId: pitch.selectedShellId,
      stickerId: pitch.selectedStickerId,
    });

    const shellSwatchesHtml = CARTRIDGE_SHELLS.map(
      (s) =>
        `<button type="button" class="cart-shell-dot ${s.id === pitch.selectedShellId ? "selected" : ""}" data-shell="${s.id}" title="${s.name}" style="background:${s.frame};border-color:${s.spine}"></button>`,
    ).join("");
    const stickerPillsHtml = CARTRIDGE_STICKERS.map(
      (st) =>
        `<button type="button" class="cart-sticker-pill ${st.id === pitch.selectedStickerId ? "selected" : ""}" data-sticker="${st.id}" title="Collector Sticker: ${st.label}">${st.id === "none" ? "Plain" : st.label}</button>`,
    ).join("");

    const topicChipsHtml = topics
      .map((t) => {
        const activeChip = t.id === pitch.selectedTopic;
        const trendTag = favoredIds.has(t.id) ? `<span class="chip-tag trend" title="Season Trend +20%">🔥</span>` : "";
        const rivalTag = rivalTopicId === t.id ? `<span class="chip-tag rival" title="Rival Clash -10%">⚠</span>` : "";
        const hasRumor = types.some((g) => !discoveredByKey.has(`${t.id}:${g.id}`) && rumoredSet.has(`${t.id}:${g.id}`));
        const rumorTag = hasRumor ? `<span class="chip-tag rumor" title="Field Note Rumor">💡</span>` : "";
        const lockedOut = Boolean(acceptedContract && t.id !== acceptedContract.topicId);
        return `<button type="button" class="pitch-chip ${activeChip ? "selected" : ""}" data-topic="${t.id}" ${
          lockedOut
            ? `disabled title="Active commission requires ${topicName(acceptedContract.topicId, acceptedContract.topicName)} × ${typeName(acceptedContract.typeId, acceptedContract.typeName)}"`
            : ""
        }>
          <span class="chip-ico">${topicIcon(t.id)}</span>
          <span class="chip-lbl">${topicName(t.id, t.name)}</span>
          ${trendTag}${rivalTag}${rumorTag}
        </button>`;
      })
      .join("");

    const typeChipsHtml = types
      .map((g) => {
        const activeChip = g.id === pitch.selectedType;
        const pairKey = `${pitch.selectedTopic}:${g.id}`;
        const knownFit = discoveredByKey.get(pairKey);
        const pairRumored = !knownFit && rumoredSet.has(pairKey);
        const fitTag =
          knownFit === "great"
            ? `<span class="chip-tag great" title="Discovered Great Fit">★</span>`
            : knownFit === "good"
            ? `<span class="chip-tag good" title="Discovered Good Fit">○</span>`
            : knownFit === "okay"
            ? `<span class="chip-tag okay" title="Discovered Okay Fit">△</span>`
            : knownFit === "bad"
            ? `<span class="chip-tag bad" title="Discovered Tough Fit">×</span>`
            : pairRumored
            ? `<span class="chip-tag rumor" title="Rumored Great Fit">💡</span>`
            : "";
        const lockedOut = Boolean(acceptedContract && g.id !== acceptedContract.typeId);
        return `<button type="button" class="pitch-chip ${activeChip ? "selected" : ""}" data-type="${g.id}" ${
          lockedOut
            ? `disabled title="Active commission requires ${topicName(acceptedContract.topicId, acceptedContract.topicName)} × ${typeName(acceptedContract.typeId, acceptedContract.typeName)}"`
            : ""
        }>
          <span class="chip-ico">${typeIcon(g.id)}</span>
          <span class="chip-lbl">${typeName(g.id, g.name)}</span>
          <span class="chip-days">${g.devDays}d</span>
          ${fitTag}
        </button>`;
      })
      .join("");

    const card = document.createElement("div");
    card.className = "card pitch-card";
    const contractBannerHtml = acceptedContract
      ? `<div class="pitch-contract-banner" id="pitch-contract-banner">📋 <strong>${contractClientName(acceptedContract.client)}</strong> commission: <strong>${topicName(acceptedContract.topicId, acceptedContract.topicName)} ${typeName(acceptedContract.typeId, acceptedContract.typeName)}</strong> · +${fmtMoney(acceptedContract.bonusCents)} bonus on launch</div>`
      : "";
    card.innerHTML = `
      <div class="card-title"><span>${acceptedContract ? "Pitch Commissioned Game" : "Pitch Next Indie Game"}</span><span class="badge amber">${acceptedContract ? `Commission +${fmtMoney(acceptedContract.bonusCents)}` : "Pre-Production"}</span></div>
      ${contractBannerHtml}
      <div class="pitch-header-row">
        <span class="box-art-wrap"><img class="box-art-img" id="pitch-box-preview" src="${pitchBoxUrl}" alt="Game Box Art" /></span>
        <div class="field-row" style="flex:1">
          <label for="inp-game-title">Game Title</label>
          <div class="title-input-wrap">
            <input type="text" id="inp-game-title" maxlength="40" value="${pitch.customTitle.replace(/"/g, "&quot;")}" placeholder="Name your game…" />
            <button type="button" class="icon-mini-btn" id="btn-roll-title" title="Generate cozy Japanese indie title">🎲</button>
          </div>
          <div class="pitch-rhythm-strip">
            <span>⏱ ${estDays}d · $${pitchBrief.unitPriceDollars}</span>
            <span>${pitchBrief.genreLeadLabel}</span>
            <span>${
              pitchWindow.trendWindow === "full"
                ? "🔥 +20% Trend"
                : pitchWindow.trendWindow === "partial"
                ? `🔥 +20% (${pitchWindow.trendSalesDays}/4d)`
                : pitchWindow.trendWindow === "missed"
                ? "⏳ Ends Before Ship"
                : pitchWindow.rivalWindow === "active"
                ? "⚠ −10% Rival"
                : `👥 ${teamCount} Dev${teamCount === 1 ? "" : "s"}`
            }</span>
          </div>
        </div>
      </div>
      <div class="field-row">
        <label>Theme <span style="opacity:0.7;font-weight:500">(🔥 Trend +20% · ⚠ Rival -10% · 💡 Rumor)</span></label>
        <div class="pitch-chip-grid" id="pitch-topic-chips">${topicChipsHtml}</div>
      </div>
      <div class="field-row">
        <label>Genre <span style="opacity:0.7;font-weight:500">(★/○/△/× Discovered · 💡 Hint)</span></label>
        <div class="pitch-chip-grid" id="pitch-type-chips">${typeChipsHtml}</div>
      </div>
      <div class="team-readiness-strip" id="team-readiness-strip">
        <span class="readiness-pill stat" title="${statPillTitle}">Des <strong>${readiness.totalDesign}</strong> · Code <strong>${readiness.totalTech}</strong> · Hype <strong>${readiness.totalHype}</strong></span>
        ${readiness.trainingTodayCount > 0 ? `<span class="readiness-pill tone-amber" title="Teammates trained today sit out today's dev tick and rejoin tomorrow.">📚 ${readiness.trainingTodayCount} Training</span>` : ""}
        ${readiness.inspiredCount > 0 ? `<span class="readiness-pill inspired">✨ ${readiness.inspiredCount} Inspired</span>` : ""}
        <span class="readiness-pill engine">${readiness.engineLabel}</span>
        <span class="readiness-pill tone-${readiness.synergyTone}">${readiness.synergyLabel}</span>
      </div>
      <div class="pitch-tradeoff-brief tone-${pitchBrief.tradeoffTone}" id="pitch-tradeoff-brief">
        <div class="tradeoff-main" id="pitch-tradeoff-main">${pitchBrief.tradeoffLine}</div>
        ${pitchBrief.lastLaunchLine ? `<div class="tradeoff-last" id="pitch-tradeoff-last">${pitchBrief.lastLaunchLine}</div>` : ""}
      </div>
      <details class="pitch-advanced" id="pitch-advanced-details" ${pitchDisclosure.advancedOpen ? "open" : ""}>
        <summary id="pitch-advanced-summary">
          <span style="white-space:nowrap">🎛 Strategy &amp; Box</span>
          <span class="pitch-advanced-meta" title="${pitchDisclosure.summaryLine.replace(/"/g, "&quot;")}">${pitchDisclosure.summaryLine}</span>
        </summary>
        <div class="pitch-advanced-body">
          <div class="field-row">
            <label>Craft Focus</label>
            <div class="craft-focus-row" id="pitch-focus-pills">${focusPillsHtml}</div>
          </div>
          <div class="cart-designer-strip" id="cart-designer-strip">
            <span class="cart-designer-lbl">🎨 Shell</span>
            <div class="cart-shell-row">${shellSwatchesHtml}</div>
            <div class="cart-sticker-row">${stickerPillsHtml}</div>
          </div>
          <div class="field-grid-3">
            <div class="field-row">
              <label for="sel-size">Scope</label>
              <select id="sel-size">${sizes.map((s) => `<option value="${s.id}" ${s.id === pitch.selectedSize ? "selected" : ""}>${formatSizeOption(s)}</option>`).join("")}</select>
            </div>
            <div class="field-row">
              <label for="sel-audience">Audience</label>
              <select id="sel-audience">${audiences.map((a) => `<option value="${a.id}" ${a.id === pitch.selectedAudience ? "selected" : ""}>${formatAudienceOption(a)}</option>`).join("")}</select>
            </div>
            <div class="field-row">
              <label for="sel-price">Price</label>
              <select id="sel-price">${prices.map((p) => `<option value="${p.percent}" ${Number(p.percent) === pitch.selectedPrice ? "selected" : ""}>${formatPriceOption(p)}</option>`).join("")}</select>
            </div>
          </div>
          <div class="field-grid-2">
            <div class="field-row">
              <label for="sel-mkt">Launch Promo</label>
              <select id="sel-mkt">${mktOpts.map((m) => `<option value="${m.id}" ${m.id === pitch.selectedMarketing ? "selected" : ""} ${m.enabled === false ? "disabled" : ""}>${formatMarketingOptionLabel(m)}</option>`).join("")}</select>
            </div>
            <div class="field-row">
              <label for="sel-engine">Game Engine</label>
              <select id="sel-engine">
                <option value="" ${pitch.selectedEngine === "" ? "selected" : ""}>Hand-Rolled</option>
                ${engineOwned ? `<option value="${tycoon.engine.id}" ${pitch.selectedEngine === tycoon.engine.id ? "selected" : ""}>Kuma2D (+1 Score)</option>` : `<option value="" disabled>Kuma2D (Unlock in Board)</option>`}
              </select>
            </div>
          </div>
        </div>
      </details>
    `;

    const titleInput = card.querySelector<HTMLInputElement>("#inp-game-title")!;
    const previewImg = card.querySelector<HTMLImageElement>("#pitch-box-preview");
    const updatePitchArt = () => {
      if (!previewImg) return;
      previewImg.src = renderBoxArtDataUrl({
        topicId: pitch.selectedTopic,
        typeId: pitch.selectedType,
        title: pitch.customTitle || "Untitled",
        shellId: pitch.selectedShellId,
        stickerId: pitch.selectedStickerId,
      });
    };
    card.querySelectorAll<HTMLButtonElement>(".cart-shell-dot").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        pitch.selectedShellId = btn.dataset.shell || "classic";
        card.querySelectorAll(".cart-shell-dot").forEach((b) => b.classList.toggle("selected", b === btn));
        updatePitchArt();
      });
    });
    card.querySelectorAll<HTMLButtonElement>(".cart-sticker-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        pitch.selectedStickerId = btn.dataset.sticker || "none";
        card.querySelectorAll(".cart-sticker-pill").forEach((b) => b.classList.toggle("selected", b === btn));
        updatePitchArt();
      });
    });
    titleInput.addEventListener("input", () => {
      pitch.customTitle = titleInput.value;
      updatePitchArt();
    });
    card.querySelector("#btn-roll-title")!.addEventListener("click", () => {
      ctx.app.audio.playUiClick();
      pitch.customTitle = generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);
      titleInput.value = pitch.customTitle;
      updatePitchArt();
    });
    card.querySelectorAll<HTMLButtonElement>("#pitch-topic-chips .pitch-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        pitch.selectedTopic = btn.dataset.topic || pitch.selectedTopic;
        pitch.customTitle = generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);
        ctx.renderDrawer();
      });
    });
    card.querySelectorAll<HTMLButtonElement>("#pitch-type-chips .pitch-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        pitch.selectedType = btn.dataset.type || pitch.selectedType;
        pitch.customTitle = generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);
        ctx.renderDrawer();
      });
    });
    const advDetails = card.querySelector<HTMLDetailsElement>("#pitch-advanced-details");
    if (advDetails) {
      advDetails.addEventListener("toggle", () => {
        ctx.setPitchAdvancedOpen(advDetails.open);
      });
    }
    card.querySelectorAll<HTMLButtonElement>("#pitch-focus-pills .craft-focus-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        pitch.selectedFocus = btn.dataset.focus || "balanced";
        card.querySelectorAll<HTMLButtonElement>("#pitch-focus-pills .craft-focus-pill").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        const meta = card.querySelector<HTMLElement>(".pitch-advanced-meta");
        if (meta) {
          const fObj = PITCH_FOCUS_PILLS.find((f) => f.id === pitch.selectedFocus);
          const sObj = sizes.find((s) => s.id === pitch.selectedSize) ?? sizes[0];
          const pObj = prices.find((p) => Number(p.percent) === Number(pitch.selectedPrice)) ?? prices[1] ?? prices[0];
          const aObj = audiences.find((a) => a.id === pitch.selectedAudience) ?? audiences[0];
          const mObj = mktOpts.find((m) => m.id === pitch.selectedMarketing) ?? mktOpts[0];
          const nextDisc = computePitchDisclosureDefaults({
            shippedCount: shippedHistory.length,
            engineOwned,
            engineId: tycoon.engine?.id ? String(tycoon.engine.id) : null,
            userToggledAdvanced: true,
            userEngineChoice: pitch.selectedEngine,
            focusLabel: fObj?.label || "Balanced",
            sizeLabel: sObj?.label || "Standard",
            priceLabel: pObj?.label || "Standard",
            pricePercent: Number(pitch.selectedPrice ?? 100),
            audienceId: pitch.selectedAudience,
            audienceLabel: aObj?.label || "Everyone",
            marketingId: pitch.selectedMarketing,
            marketingLabel: mObj?.label || "None",
            marketingCostCents: Number(mObj?.costCents ?? 0),
          });
          meta.textContent = nextDisc.summaryLine;
          meta.title = nextDisc.summaryLine;
        }
        const briefBox = card.querySelector<HTMLElement>("#pitch-tradeoff-brief");
        const briefMain = card.querySelector<HTMLElement>("#pitch-tradeoff-main");
        if (briefBox && briefMain) {
          const updatedBrief = buildCurrentBrief();
          briefBox.className = `pitch-tradeoff-brief tone-${updatedBrief.tradeoffTone}`;
          briefMain.textContent = updatedBrief.tradeoffLine;
        }
      });
    });
    const preserveAdvOpen = () => {
      if (advDetails?.open) ctx.setPitchAdvancedOpen(true);
    };
    card.querySelector<HTMLSelectElement>("#sel-size")!.addEventListener("change", (e) => {
      preserveAdvOpen();
      pitch.selectedSize = (e.target as HTMLSelectElement).value;
      ctx.renderDrawer();
    });
    card.querySelector<HTMLSelectElement>("#sel-audience")!.addEventListener("change", (e) => {
      preserveAdvOpen();
      pitch.selectedAudience = (e.target as HTMLSelectElement).value || "everyone";
      ctx.renderDrawer();
    });
    card.querySelector<HTMLSelectElement>("#sel-price")!.addEventListener("change", (e) => {
      preserveAdvOpen();
      pitch.selectedPrice = Number((e.target as HTMLSelectElement).value || 100);
      ctx.renderDrawer();
    });
    card.querySelector<HTMLSelectElement>("#sel-mkt")!.addEventListener("change", (e) => {
      preserveAdvOpen();
      pitch.selectedMarketing = (e.target as HTMLSelectElement).value || "none";
      ctx.renderDrawer();
    });
    card.querySelector<HTMLSelectElement>("#sel-engine")!.addEventListener("change", (e) => {
      preserveAdvOpen();
      pitch.selectedEngine = (e.target as HTMLSelectElement).value;
      pitch.userSelectedEngine = pitch.selectedEngine;
      ctx.renderDrawer();
    });

    const startBtn = document.createElement("button");
    startBtn.className = shippedHistory.length === 0 ? "action-btn onboard-pulse" : "action-btn";
    startBtn.id = "btn-start-dev";
    const startCostCents = Number(selMktObj?.costCents ?? 0);
    startBtn.textContent = startCostCents > 0 ? `Start Development (−${fmtMoney(startCostCents)})` : "Start Development";
    startBtn.addEventListener("click", async () => {
      ctx.app.audio.playUiClick();
      pitch.selectedSize = (card.querySelector("#sel-size") as HTMLSelectElement).value;
      pitch.selectedAudience = (card.querySelector("#sel-audience") as HTMLSelectElement).value;
      pitch.selectedPrice = Number((card.querySelector("#sel-price") as HTMLSelectElement).value || 100);
      pitch.selectedMarketing = (card.querySelector("#sel-mkt") as HTMLSelectElement).value;
      pitch.selectedEngine = (card.querySelector("#sel-engine") as HTMLSelectElement).value;
      const chosenTitle = titleInput.value.trim() || generateCozyGameTitle(pitch.selectedTopic, pitch.selectedType);
      const staffIds = ["founder", ...(ctx.state.employees ?? []).map((e: any) => e.id)];
      try {
        await ctx.worker.startProject({
          topicId: pitch.selectedTopic,
          typeId: pitch.selectedType,
          staffIds,
          size: pitch.selectedSize,
          focus: pitch.selectedFocus,
          audience: pitch.selectedAudience,
          pricePercent: pitch.selectedPrice,
          marketing: pitch.selectedMarketing,
          engine: pitch.selectedEngine || undefined,
        });
        const boot = await ctx.worker.bootstrap();
        const newId = boot?.journey?.tycoon?.developing?.id;
        if (newId) {
          saveCustomGameTitle(newId, chosenTitle);
          saveCartridgeDesign(newId, { shellId: pitch.selectedShellId, stickerId: pitch.selectedStickerId });
        }
        pitch.customTitle = "";
        await ctx.syncFromBootstrap(boot);
        body.scrollTop = 0;
        ctx.app.spawnWorkBubblesNow();
        ctx.toast(`Development started on "${chosenTitle}"!`);
      } catch (e: any) {
        ctx.toast(sanitizeText(e.message || "Could not start game build"));
      }
    });
    card.appendChild(startBtn);
    body.appendChild(card);
  }

  // Combo Discovery Almanac
  const discoveredMap = new Map<string, { topicId: string; typeId: string; fit: string }>();
  for (const p of (tycoon.history ?? []) as any[]) {
    const k = `${p.topicId}:${p.typeId}`;
    if (!discoveredMap.has(k) && p.fit) {
      discoveredMap.set(k, { topicId: p.topicId, typeId: p.typeId, fit: p.fit });
    }
  }
  const discoveredFits = [...discoveredMap.values()];
  const alm = document.createElement("details");
  alm.className = "almanac-card";
  alm.id = "combo-almanac";
  const fitBadgeCls = (f: string) => (f === "great" ? "great" : f === "bad" ? "danger" : f === "okay" ? "amber" : "");
  alm.innerHTML = `
    <summary><span>📖 Combo Discovery Almanac</span><span class="badge">${discoveredFits.length} / 60 Found</span></summary>
    <div class="almanac-list">
      ${
        discoveredFits.length === 0
          ? `<div class="card-sub">Ship games to discover Theme × Genre synergies (Great / Good / Okay / Tough) and hunt for 10/10 hits!</div>`
          : discoveredFits
              .map(
                (f) =>
                  `<span class="badge ${fitBadgeCls(f.fit)}">${topicName(f.topicId)} × ${typeName(f.typeId)}: ${f.fit}</span>`,
              )
              .join("")
      }
    </div>
  `;
  body.appendChild(alm);

  // Hall of Fame & 10x6 Combo Matrix Showcase launcher
  const trophyBtn = document.createElement("button");
  trophyBtn.className = "action-btn soft";
  trophyBtn.id = "btn-open-trophy-hall";
  trophyBtn.textContent = `🏆 Studio Hall of Fame & 10×6 Combo Matrix (${discoveredFits.length}/60)`;
  trophyBtn.addEventListener("click", () => {
    ctx.toggleDrawer(false);
    ctx.modals.showTrophyHall(
      ctx.studioName,
      tycoon,
      ctx.state?.journey?.company ?? {},
      undefined,
      (prod) => ctx.openCrtPlaytest(prod),
      (prod) => ctx.openAwardsCeremony(prod),
    );
  });
  body.appendChild(trophyBtn);

  // Released Games Shelf
  const shipped: any[] = tycoon.history ?? [];
  if (shipped.length > 0) {
    const hdr = document.createElement("div");
    hdr.className = "section-label";
    hdr.textContent = `Released Games Shelf (${shipped.length})`;
    body.appendChild(hdr);

    for (const prod of shipped.slice(0, 8)) {
      const pCard = document.createElement("div");
      pCard.className = "card";
      pCard.dataset.productId = String(prod.id ?? "");
      pCard.tabIndex = -1;
      const origName = displayProductName(prod);
      const baseScore = Number(prod.review?.score ?? 0);
      const patched = Boolean(prod.patch?.applied);
      const score = baseScore ? `${baseScore}/10` : "Released";
      const scoreCls = baseScore >= 8 ? "great" : "amber";
      const salesTxt =
        prod.status === "released"
          ? `Selling Day ${prod.salesDays}/${prod.salesDaysTotal}`
          : "Sales Complete";

      const boxUrl = renderBoxArtDataUrl({
        productId: prod.id,
        topicId: prod.topicId,
        typeId: prod.typeId,
        title: origName,
        score: baseScore,
        isSequel: Boolean(prod.sequel?.isSequel),
      });
      const sDays = Math.max(1, Number(prod.salesDays ?? 1));
      const sTot = Math.max(1, Number(prod.salesDaysTotal ?? 4));
      const sparkBars = [8, 13, 10, 6]
        .slice(0, sTot)
        .map((h, i) => `<span style="height:${i < sDays ? h : 3}px;opacity:${i < sDays ? 1 : 0.3}"></span>`)
        .join("");

      const fanQuote = buildKamakuraFanPosts(prod)[0] ?? "";
      const prodTypeDef = (tycoon.types ?? []).find((t: any) => t.id === prod.typeId) ?? null;
      const shelfMarket = {
        trendTopicIds: extractFavoredTopicIds(tycoon.calendar),
        rivalTopicId: tycoon.rival?.topicId ?? null,
        typeWeights: prodTypeDef
          ? {
              design: Number(prodTypeDef.design ?? 0),
              tech: Number(prodTypeDef.tech ?? 0),
              hype: Number(prodTypeDef.hype ?? 0),
              devDays: Number(prodTypeDef.devDays ?? 0),
            }
          : null,
        currentDay: Number(ctx.state?.clock?.day ?? 0) || null,
      };
      const pm = computeLaunchPostMortem(prod, shelfMarket);
      pCard.innerHTML = `
        <div class="shelf-card-row">
          <span class="box-art-wrap ${isGoldBoxArt(baseScore) ? "gold-foil" : ""}">
            <img class="box-art-img" src="${boxUrl}" alt="${origName}" />
          </span>
          <div style="flex:1;display:flex;flex-direction:column;gap:5px">
            <div class="card-title">
              <span>${origName}</span>
              <span class="badge ${scoreCls}">★ ${score}</span>
            </div>
            <div class="card-sub">${topicName(prod.topicId, prod.topicName)} ${typeName(prod.typeId, prod.typeName)} · ${salesTxt}</div>
            <div class="stat-chips" style="align-items:center">
              <span class="mini-spark" title="4-day launch sales curve">${sparkBars}</span>
              <span class="stat-chip">Sales ${fmtMoney(prod.salesCents ?? 0)}</span>
              <span class="stat-chip">+${prod.fans ?? 0} Fans</span>
              ${prod.fit ? `<span class="stat-chip">Fit: ${prod.fit}</span>` : ""}
              ${patched ? `<span class="badge great">Patched (+1 sales)</span>` : ""}
            </div>
            ${fanQuote ? `<div class="card-sub" style="font-style:italic;margin:0">💬 ${fanQuote}</div>` : ""}
          </div>
        </div>
        <details class="shelf-postmortem">
          <summary>📋 Launch Post-Mortem & Mina's Tip</summary>
          <div class="postmortem-pills compact">
            ${pm.pills
              .map(
                (p) =>
                  `<span class="postmortem-pill tone-${p.tone}"><span class="pm-lbl">${p.label}</span> <strong>${p.value}</strong></span>`,
              )
              .join("")}
          </div>
          <div class="shelf-pm-tip">💡 ${pm.minaTip}</div>
        </details>
      `;

      const actionsRow = document.createElement("div");
      actionsRow.className = "btn-row-wrap";

      const addPostBtn = (label: string, enabled: boolean, reason: string, fn: () => Promise<any>, msg: string) => {
        const b = document.createElement("button");
        b.className = "action-btn soft compact";
        b.textContent = label;
        b.disabled = !enabled;
        if (reason) b.title = sanitizeText(reason);
        b.addEventListener("click", () => void ctx.runAction(fn, msg));
        actionsRow.appendChild(b);
      };

      if (prod.patch && !prod.patch.applied && prod.status === "released") {
        const atMax = baseScore >= 10;
        addPostBtn(
          atMax ? "Patch (10/10 Max)" : `Patch (${fmtMoney(prod.patch.costCents)})`,
          !atMax && Boolean(prod.patch.enabled),
          atMax ? "Already a 10/10 masterpiece!" : prod.patch.reason || `Spend ${fmtMoney(prod.patch.costCents)} for +1 sales score on remaining days.`,
          () => ctx.worker.patch(prod.id),
          "Shipped day-one quality patch! (+1 sales score on remaining days)",
        );
      }
      if (prod.trailer && !prod.trailer.made && prod.status === "released") {
        const cost = Number(prod.trailer.costCents ?? 2500);
        const ok = cashCents >= cost;
        addPostBtn(
          `Trailer (${fmtMoney(cost)})`,
          ok,
          ok ? `Cut launch gameplay trailer (+${prod.trailer.fans ?? 6} Fans).` : `Need ${fmtMoney(cost)} cash.`,
          () => ctx.worker.makeTrailer(prod.id),
          "Released launch gameplay trailer! (+6 Fans)",
        );
      }
      if (prod.salePrice && prod.salePrice.enabled && !prod.salePrice.used && prod.status === "released") {
        const nextPct = Number(prod.salePrice.currentPercent) === 80 ? 120 : 80;
        const lbl = nextPct === 80 ? "Flash Sale (−20%)" : "Deluxe Price (+20%)";
        addPostBtn(
          lbl,
          true,
          nextPct === 80 ? "Cut price 20% for +20% unit volume on remaining sales days." : "Raise price 20% for higher revenue per copy.",
          () => ctx.worker.salePrice(prod.id, nextPct),
          `Updated launch pricing (${nextPct === 80 ? "−20% Flash Sale" : "+20% Deluxe"})!`,
        );
      }
      if (prod.diary && !prod.diary.written && prod.status === "complete") {
        const cost = Number(prod.diary.costCents ?? 1500);
        const ok = cashCents >= cost;
        addPostBtn(
          `Dev Diary (${fmtMoney(cost)})`,
          ok,
          ok ? `Publish studio post-mortem (+${prod.diary.fans ?? 1} Fan).` : `Need ${fmtMoney(cost)} cash.`,
          () => ctx.worker.writeDiary(prod.id),
          "Published behind-the-scenes dev diary! (+1 Fan)",
        );
      }
      if (prod.port && prod.port.phase === "" && prod.status === "complete") {
        addPostBtn(
          `Handheld Port (${fmtMoney(prod.port.costCents)})`,
          Boolean(prod.port.enabled),
          prod.port.reason || "Ship handheld console port for an extra sales day.",
          () => ctx.worker.port(prod.id),
          "Launched Handheld Console Port!",
        );
      }
      if (prod.localization && prod.localization.phase === "" && prod.status === "complete") {
        addPostBtn(
          `Localize (${fmtMoney(prod.localization.costCents)})`,
          Boolean(prod.localization.enabled),
          prod.localization.reason || "Ship Global EN + JP Edition.",
          () => ctx.worker.localize(prod.id),
          "Shipped Global EN + JP Edition!",
        );
      }
      if (prod.award && !prod.award.entered && prod.status === "complete") {
        const awBtn = document.createElement("button");
        awBtn.className = "action-btn amber compact";
        awBtn.textContent = `🏆 Enter Awards (${fmtMoney(prod.award.costCents)})`;
        awBtn.disabled = !prod.award.enabled;
        awBtn.title = sanitizeText(prod.award.reason || "Enter Kamakura Golden Cartridge Awards for bonus fans & trophy!");
        awBtn.addEventListener("click", () =>
          void ctx.runAction(
            () => ctx.worker.award(prod.id),
            "Entered Kamakura Golden Cartridge Awards!",
            () => ctx.openAwardsCeremony(prod),
          ),
        );
        actionsRow.appendChild(awBtn);
      }
      if (prod.sequel && prod.sequel.enabled && !tycoon.developing) {
        const seqCopy = formatSequelOfferCopy({
          baseDevDays: Number(prodTypeDef?.devDays ?? prod.devDaysRequired ?? 3),
          savedDays: Number(prod.sequel.savedDays ?? 1),
          reviewScore: baseScore,
          patched,
          engineOwned: Boolean(tycoon.engine?.owned),
        });
        const seqBtn = document.createElement("button");
        seqBtn.className = "action-btn soft compact";
        seqBtn.textContent = seqCopy.buttonLabel;
        seqBtn.title = seqCopy.title;
        seqBtn.addEventListener("click", async () => {
          ctx.app.audio.playUiClick();
          const seqTitle = origName.endsWith(" II") ? `${origName.slice(0, -3)} III` : `${origName} II`;
          try {
            await ctx.worker.sequel(prod.id);
            const boot = await ctx.worker.bootstrap();
            const newId = boot?.journey?.tycoon?.developing?.id;
            if (newId) saveCustomGameTitle(newId, seqTitle);
            await ctx.syncFromBootstrap(boot);
            body.scrollTop = 0;
            ctx.app.spawnWorkBubblesNow();
            ctx.toast(`Started sequel "${seqTitle}" ${seqCopy.toastSuffix}! (Click ✏️ to rename anytime)`);
          } catch (e: any) {
            ctx.toast(sanitizeText(e.message || "Could not start sequel"));
          }
        });
        actionsRow.appendChild(seqBtn);
      }
      if (tycoon.catalog && prod.status === "complete") {
        const isListed = tycoon.catalog.productId === prod.id;
        const slotOccupiedByOther = Boolean(tycoon.catalog.productId && tycoon.catalog.productId !== prod.id);
        const dayOfSeasonNow = Number(tycoon.calendar?.dayOfSeason ?? 0);
        const catCopy = formatBackCatalogCopy({
          reviewScore: baseScore,
          isListed,
          slotOccupiedByOther,
          paydayLabel: tycoon.catalog.payday,
          isPaydayToday: dayOfSeasonNow === 28,
          productTitle: origName,
        });
        if (isListed) {
          const b = document.createElement("button");
          b.className = "action-btn soft compact";
          b.textContent = catCopy.buttonLabel;
          b.title = catCopy.title;
          b.addEventListener("click", () => void ctx.runAction(() => ctx.worker.delistCatalog(), "Removed from back-catalog shelf (slot is now free)."));
          actionsRow.appendChild(b);
        } else if (tycoon.catalog.list?.enabled && !tycoon.catalog.productId) {
          addPostBtn(
            catCopy.buttonLabel,
            true,
            catCopy.title,
            () => ctx.worker.listCatalog(prod.id),
            catCopy.listToast,
          );
        } else if (slotOccupiedByOther && baseScore >= 1) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "action-btn soft compact";
          b.textContent = catCopy.buttonLabel;
          b.title = catCopy.title;
          b.disabled = true;
          actionsRow.appendChild(b);
        }
      }

      const crtBtn = document.createElement("button");
      crtBtn.className = "action-btn amber compact";
      crtBtn.textContent = "▶ Play on CRT";
      crtBtn.title = "Boot this cartridge on the 16-bit Kamakura CRT playtest monitor!";
      crtBtn.addEventListener("click", () => {
        ctx.app.audio.playUiClick();
        ctx.openCrtPlaytest(prod);
      });
      actionsRow.appendChild(crtBtn);

      if (prod.review) {
        const revBtn = document.createElement("button");
        revBtn.className = "action-btn soft compact";
        revBtn.textContent = "Reviews";
        revBtn.addEventListener("click", () => {
          ctx.app.audio.playUiClick();
          ctx.modals.showReviewCeremony(prod, undefined, shelfMarket);
        });
        actionsRow.appendChild(revBtn);
      }

      if (actionsRow.children.length > 0) pCard.appendChild(actionsRow);
      body.appendChild(pCard);
    }
  }
}
