/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../engine/dioramaApp";
import { computeActiveBuildPhase } from "../engine/sceneDirector";
import type { SeasonId } from "../engine/types";
import { renderBoxArtDataUrl } from "./boxArt";
import {
  buildKamakuraFanPosts,
  displayProductName,
  staffPortrait,
  topicName,
  typeName,
} from "./japaneseTheme";
import {
  computeAvatarDockStatus,
  getActiveChapterProgress,
  getActiveLaunchProduct,
  getStudioCrest,
  hasMatchaInspiredToday,
  loadStoryState,
  shouldAllowGlobalShortcut,
  type StoryRuntimeContext,
} from "./storyEngine";
import { renderStudioCrestDataUrl } from "./studioCrest";
import { fmtMoney, SEASON_ICON } from "./tabs/tabContext";

export interface HudDomRefs {
  hudLayerEl: HTMLElement;
  topStatsEl: HTMLElement;
  deltasEl: HTMLElement;
  goalEl: HTMLElement;
  goalActionBtn: HTMLButtonElement;
  chapterPillBtn: HTMLButtonElement;
  hudToolsBtn: HTMLButtonElement;
  hudToolsPopoverEl: HTMLElement;
  speedBtn: HTMLButtonElement;
  zoomBtn: HTMLButtonElement;
  moodBtn: HTMLButtonElement;
  audioBtn: HTMLButtonElement;
  jukeboxBtn: HTMLButtonElement;
  guideBtn: HTMLButtonElement;
  photoModeBtn: HTMLButtonElement;
  studioTourBtn: HTMLButtonElement;
  mailBtn: HTMLButtonElement;
  mapBtn: HTMLButtonElement;
  studioBtn: HTMLButtonElement;
  endDayBtn: HTMLButtonElement;
  avatarDockEl: HTMLElement;
  tickerEl: HTMLElement;
  buildPillEl: HTMLElement;
  drawerEl: HTMLElement;
  drawerTitleEl: HTMLElement;
  drawerBodyEl: HTMLElement;
  toastEl: HTMLElement;
  sceneFadeEl: HTMLElement;
}

export function buildHudDom(root: HTMLElement, studioName: string, muted: boolean): HudDomRefs {
  root.innerHTML = `
    <div class="hud-layer" id="hud-layer">
      <div class="hud-top-bar">
        <div class="hud-top-left">
          <div class="hud-pill" id="hud-stats">Loading Kamakura Studio…</div>
          <div class="hud-deltas" id="hud-deltas"></div>
          <div class="hud-goal">
            <button type="button" class="hud-chapter-pill" id="btn-story-journal" title="Open Kamakura Studio Chronicle (J)">📖 Ch. 1</button>
            <button type="button" class="hud-goal-action" id="hud-goal-btn" title="Jump to your next studio step">
              <span class="hud-goal-dot"></span>
              <span id="hud-goal-text">Opening seaside studio…</span>
            </button>
          </div>
        </div>
        <div class="hud-top-right">
          <button type="button" class="hud-btn" id="btn-mail" title="Kamakura Morning Gazette & Daily Routine Hub (G)">📰 Gazette</button>
          <button type="button" class="hud-btn" id="btn-map" title="Kamakura World Map (M)">🗺 Map</button>
          <button type="button" class="hud-btn primary" id="btn-end-day">End Day</button>
          <button type="button" class="hud-btn teal" id="btn-studio">Studio</button>
          <div class="hud-tools-wrap" id="hud-tools-wrap">
            <button type="button" class="hud-btn hud-tools-toggle" id="btn-hud-tools" aria-label="View, Sound &amp; Controls" aria-expanded="false" aria-controls="hud-tools-popover" title="View, Sound &amp; Controls">⚙</button>
            <div class="hud-tools-popover" id="hud-tools-popover" role="region" aria-label="View, Sound and Controls" hidden>
              <div class="hud-tools-grid">
                <button type="button" class="hud-tool-item" id="btn-speed" title="Clock speed (Pause / 1× / 2× — Space)">⏱ 1×</button>
                <button type="button" class="hud-tool-item" id="btn-zoom" title="Toggle camera zoom (Z)">🔍 1× View</button>
                <button type="button" class="hud-tool-item" id="btn-mood" title="Cycle seaside lighting">☀ Morning</button>
                <button type="button" class="hud-tool-item" id="btn-audio" title="Toggle studio soundscape">${muted ? "🔇 Muted" : "🔊 Sound"}</button>
                <button type="button" class="hud-tool-item" id="btn-jukebox" title="Ren's Coastal Jukebox">♪ Jukebox</button>
                <button type="button" class="hud-tool-item" id="btn-guide" title="Studio Guide &amp; Controls (?)">? Guide</button>
                <button type="button" class="hud-tool-item" id="btn-hud-photo" title="Photo Mode &amp; Postcards (P)">📷 Photo</button>
                <button type="button" class="hud-tool-item" id="btn-hud-tour" title="Studio Highlights Tour (T)">🎬 Tour</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="scene-fade" id="scene-fade"></div>
      <div class="hud-bottom-left" id="avatar-dock"></div>
      <div class="active-build-pill" id="active-build-pill" title="Click to open Projects"></div>
      <div class="launch-ticker" id="launch-ticker" role="button" tabindex="-1" title="Click to inspect active launch sales"></div>
      <div class="photo-mode-bar" id="photo-mode-bar">
        <button class="photo-mode-pill" id="btn-photo-lighting">☀ Sunny</button>
        <button class="photo-mode-pill" id="btn-photo-season">🌸 Spring</button>
        <button class="photo-mode-pill" id="btn-photo-festival">✨ Sky: Clear</button>
        <button class="photo-mode-pill amber" id="btn-photo-postcard">📷 Save Postcard</button>
        <button class="photo-mode-pill" id="btn-exit-photo">✕ Exit Photo Mode</button>
      </div>
      <div class="studio-tour-bar" id="studio-tour-bar" role="status" aria-live="polite">
        <div class="studio-tour-copy">
          <strong id="studio-tour-title">1/4 · Studio Highlight</strong>
          <span id="studio-tour-caption">Gliding through Kamakura Seaside Studio…</span>
        </div>
        <div class="studio-tour-actions">
          <button type="button" class="photo-mode-pill amber" id="btn-tour-next">Next Stop →</button>
          <button type="button" class="photo-mode-pill" id="btn-tour-stop">✕ End Tour</button>
        </div>
      </div>
      <div class="hud-toast" id="hud-toast"></div>
      <aside class="studio-drawer" id="studio-drawer">
        <div class="drawer-header">
          <div class="drawer-brand">
            <img class="drawer-crest-img" id="drawer-crest-img" src="${renderStudioCrestDataUrl(getStudioCrest())}" alt="Studio Crest" width="22" height="22" />
            <h2 id="drawer-title">${studioName}</h2>
          </div>
          <button class="drawer-close" id="btn-drawer-close" aria-label="Close">×</button>
        </div>
        <div class="drawer-tabs">
          <button class="drawer-tab active" data-tab="projects">Projects</button>
          <button class="drawer-tab" data-tab="team">Team</button>
          <button class="drawer-tab" data-tab="upgrades">Studio</button>
          <button class="drawer-tab" data-tab="story">Board</button>
        </div>
        <div class="drawer-body" id="drawer-body"></div>
      </aside>
    </div>
  `;
  return {
    hudLayerEl: root.querySelector("#hud-layer")!,
    topStatsEl: root.querySelector("#hud-stats")!,
    deltasEl: root.querySelector("#hud-deltas")!,
    goalEl: root.querySelector("#hud-goal-text")!,
    goalActionBtn: root.querySelector("#hud-goal-btn")!,
    chapterPillBtn: root.querySelector("#btn-story-journal")!,
    hudToolsBtn: root.querySelector("#btn-hud-tools")!,
    hudToolsPopoverEl: root.querySelector("#hud-tools-popover")!,
    speedBtn: root.querySelector("#btn-speed")!,
    zoomBtn: root.querySelector("#btn-zoom")!,
    moodBtn: root.querySelector("#btn-mood")!,
    audioBtn: root.querySelector("#btn-audio")!,
    jukeboxBtn: root.querySelector("#btn-jukebox")!,
    guideBtn: root.querySelector("#btn-guide")!,
    photoModeBtn: root.querySelector("#btn-hud-photo")!,
    studioTourBtn: root.querySelector("#btn-hud-tour")!,
    mailBtn: root.querySelector("#btn-mail")!,
    mapBtn: root.querySelector("#btn-map")!,
    studioBtn: root.querySelector("#btn-studio")!,
    endDayBtn: root.querySelector("#btn-end-day")!,
    avatarDockEl: root.querySelector("#avatar-dock")!,
    tickerEl: root.querySelector("#launch-ticker")!,
    buildPillEl: root.querySelector("#active-build-pill")!,
    drawerEl: root.querySelector("#studio-drawer")!,
    drawerTitleEl: root.querySelector("#drawer-title")!,
    drawerBodyEl: root.querySelector("#drawer-body")!,
    toastEl: root.querySelector("#hud-toast")!,
    sceneFadeEl: root.querySelector("#scene-fade")!,
  };
}

export function renderHudTopBar(opts: {
  topStatsEl: HTMLElement;
  chapterPillBtn: HTMLButtonElement;
  studioBtn: HTMLButtonElement;
  endDayBtn?: HTMLButtonElement;
  goalEl: HTMLElement;
  goalActionBtn?: HTMLButtonElement;
  drawerOpen: boolean;
  app: DioramaApp;
  clock: any;
  company: any;
  tycoon: any;
  hiredIds: string[];
  storyCtx: StoryRuntimeContext;
  pendingStoryChapter?: number | null;
  hasPendingSpark?: boolean;
}): void {
  const { clock, company, tycoon, hiredIds, app } = opts;
  const mins = Number(clock.minuteOfDay ?? 480);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  const fans = Number(company?.reputation ?? 0);
  const rp = Number(tycoon?.researchPoints ?? 0);
  const history: any[] = tycoon?.history ?? [];
  const showRp = rp > 0 || history.length > 0;
  const cal = tycoon?.calendar;
  const season = (cal?.season ?? "spring") as SeasonId;
  const sIcon = SEASON_ICON[season] ?? "🌸";
  const wIcon = app.getWeather() === "rain" ? "🌧" : app.getWeather() === "sunny" ? "☀" : "🍃";
  const calShort = cal ? `${cal.seasonName} ${cal.dayOfSeason} · Y${cal.year}` : `Spring ${clock.day ?? 1}`;
  const sceneId = app.getScene();
  const ownedOfficeLevel = Number(tycoon?.office?.level ?? 1) >= 2 ? 2 : 1;
  const tierTxt =
    sceneId === "town"
      ? "Coastal Lane"
      : sceneId === "shrine"
      ? "Shrine Hill"
      : sceneId === "expo"
      ? "Expo Pier"
      : app.getTier() === 2
      ? ownedOfficeLevel >= 2
        ? "Ocean Loft"
        : "Ocean Loft (Preview)"
      : "Seaside Studio";

  opts.topStatsEl.innerHTML = `
    <span class="hud-stat"><span class="lbl">Day</span><span class="val">${clock.day ?? 1}</span></span>
    <span class="hud-sep"></span>
    <span class="hud-stat"><span class="val">${sIcon} ${calShort}</span></span>
    <span class="hud-sep"></span>
    <span class="hud-stat"><span class="val">${wIcon} ${hh}:${mm}</span></span>
    <span class="hud-sep"></span>
    <span class="hud-stat"><span class="lbl">Cash</span><span class="val">${fmtMoney(company.cashCents ?? 0)}</span></span>
    <span class="hud-sep"></span>
    <span class="hud-stat"><span class="lbl">Fans</span><span class="val">★ ${fans}</span></span>
    ${showRp ? `<span class="hud-sep"></span><span class="hud-stat"><span class="lbl">RP</span><span class="val">${rp}</span></span>` : ""}
    <span class="hud-sep"></span>
    <span class="hud-stat"><span class="lbl">${tierTxt}</span></span>
  `;

  const dev = tycoon?.developing;
  const bugsRem = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
  const bugsFixing = Boolean(typeof dev?.bugs === "object" && dev?.bugs?.fixing);
  const crunchResting = Boolean(dev && dev.crunch?.state === "resting");
  const slipPending = Boolean(dev && !dev.ready && (dev.slip === true || (typeof dev.slip === "object" && dev.slip?.pending)));
  const acceptedContract = !dev && tycoon?.contract?.status === "accepted" ? tycoon.contract : null;
  const ownedUpgrades = (tycoon?.upgrades ?? []).filter((u: any) => u.owned).length;

  const storyState = loadStoryState();
  const chapProg = getActiveChapterProgress(opts.storyCtx, storyState);
  const pendingCh = opts.pendingStoryChapter ?? null;
  if (pendingCh !== null) {
    opts.chapterPillBtn.textContent = `📖 Ch. ${pendingCh} •`;
    opts.chapterPillBtn.title = `New Story Ready: Chapter ${pendingCh} — Click to watch now!`;
    opts.chapterPillBtn.classList.add("story-pending");
  } else {
    opts.chapterPillBtn.textContent = `📖 Ch. ${chapProg.chapter}`;
    opts.chapterPillBtn.title = `${chapProg.title} — Click to open Kamakura Studio Chronicle (J)`;
    opts.chapterPillBtn.classList.remove("story-pending");
  }
  opts.studioBtn.classList.toggle("onboard-pulse", hiredIds.length === 0 && !opts.drawerOpen);

  if (opts.endDayBtn) {
    opts.endDayBtn.textContent =
      slipPending
        ? "Hold & End Day"
        : dev && crunchResting
        ? "Rest & End Day"
        : dev && bugsRem > 0 && bugsFixing
        ? "Fix & End Day"
        : dev && !dev.ready
        ? "Work & End Day"
        : "End Day";
  }

  let goal = `${chapProg.shortGoal} · Explore Kamakura or open Studio`;
  let goalAction = "projects";
  if (pendingCh !== null && history.length > 0) {
    goal = `New story scene waiting (Ch. ${pendingCh}) — celebrate or click 📖 Ch. ${pendingCh}!`;
    goalAction = "story_pending";
  } else if (hiredIds.length === 0) {
    goal = "Click Recruit Mina at the desk (or Studio → Team) to kick off!";
    goalAction = "team";
  } else if (!dev && history.length === 0) {
    goal = "Click Pitch Game #1 at the desk (or Studio → Projects)!";
    goalAction = "projects";
  } else if (dev?.ready) {
    goal =
      crunchResting && bugsRem > 0 && bugsFixing
        ? `"${displayProductName(dev)}" is ready, but team is resting today (0 craft) — Ship now (${bugsRem} bug${bugsRem === 1 ? "" : "s"}) or Rest & End Day before squashing!`
        : crunchResting && bugsRem > 0
        ? `"${displayProductName(dev)}" is ready (${bugsRem} bug${bugsRem === 1 ? "" : "s"}, resting today) — Ship now, or Rest & End Day before squashing!`
        : bugsRem > 0 && bugsFixing
        ? `"${displayProductName(dev)}" bug-squash pass armed — Fix & End Day to clear ${bugsRem} bug${bugsRem === 1 ? "" : "s"}!`
        : bugsRem > 0
        ? `"${displayProductName(dev)}" is ready (${bugsRem} bug${bugsRem === 1 ? "" : "s"} left) — squash bugs or Ship!`
        : `"${displayProductName(dev)}" is ready to ship — click to launch!`;
    goalAction = "projects";
  } else if (dev && opts.hasPendingSpark) {
    goal = `💡 Team has a creative idea for "${displayProductName(dev)}" — click 💡 or Projects!`;
    goalAction = "spark";
  } else if (dev && slipPending) {
    goal = `Building "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d · Hold +1d armed) — tomorrow holds dev 1d!`;
    goalAction = "projects";
  } else if (dev && crunchResting && bugsRem > 0 && bugsFixing) {
    goal = `Sprint recovery today (0 craft) on "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — armed bug pass clears 0 bugs while resting; Rest & End Day.`;
    goalAction = "projects";
  } else if (dev && crunchResting && bugsRem > 0) {
    goal = `Sprint recovery today (0 craft) on "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — Rest & End Day, then squash ${bugsRem} bug${bugsRem === 1 ? "" : "s"}!`;
    goalAction = "projects";
  } else if (dev && crunchResting) {
    goal = `Sprint recovery today (0 craft) on "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — explore or Rest & End Day!`;
    goalAction = "projects";
  } else if (dev && bugsRem > 0 && bugsFixing) {
    goal = `Fix armed (${bugsRem} bug${bugsRem === 1 ? "" : "s"}) on "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — explore or Fix & End Day!`;
    goalAction = "projects";
  } else if (dev && bugsRem > 0) {
    goal = `${bugsRem} bug${bugsRem === 1 ? "" : "s"} on "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — swat/squash or keep building!`;
    goalAction = "projects";
  } else if (dev) {
    goal = `Building "${displayProductName(dev)}" (${dev.devDays}/${dev.devDaysRequired}d) — explore or Work & End Day!`;
    goalAction = "projects";
  } else if (acceptedContract) {
    goal = `Commission waiting: ${topicName(acceptedContract.topicId, acceptedContract.topicName)} ${typeName(acceptedContract.typeId, acceptedContract.typeName)} (+${fmtMoney(acceptedContract.bonusCents)}) — click to start!`;
    goalAction = "projects";
  } else if (ownedUpgrades === 0 && (tycoon?.upgrades ?? []).some((u: any) => u.affordable)) {
    goal = "Pitch Game #2 — or invest (Team / Mikan)!";
    goalAction = "projects";
  } else if (app.getTier() === 1) {
    goal = `${chapProg.shortGoal} (${history.length} shipped)`;
    goalAction = "story";
  }
  opts.goalEl.textContent = goal;
  if (opts.goalActionBtn) {
    opts.goalActionBtn.dataset.goalAction = goalAction;
  }
}

export function renderHudAvatarDock(opts: {
  avatarDockEl: HTMLElement;
  zoomBtn: HTMLButtonElement;
  app: DioramaApp;
  hiredIds: string[];
  tycoon?: any;
  day?: number;
  minuteOfDay?: number;
  onOpenDialogue: (id: string) => void;
}): void {
  const people: { id: string; name: string; img: string }[] = [
    { id: "founder", name: "Founder", img: staffPortrait("founder") },
  ];
  if (opts.hiredIds.includes("mira")) people.push({ id: "mira", name: "Mina", img: staffPortrait("mira") });
  if (opts.hiredIds.includes("theo")) people.push({ id: "theo", name: "Theo", img: staffPortrait("theo") });
  if (opts.hiredIds.includes("creative")) people.push({ id: "creative", name: "Sora", img: staffPortrait("creative") });

  const dev = opts.tycoon?.developing ?? null;
  const bugsCount = typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0;
  const mins = Number(opts.minuteOfDay ?? opts.app.getMinuteOfDay());
  const isLunch = mins >= 750 && mins < 810;
  const isOffShift = mins < 480 || mins >= 1050;
  const day = Number(opts.day ?? 1);
  const inspired = hasMatchaInspiredToday(day) || Boolean(opts.tycoon?.townDay?.taken);
  const scene = opts.app.getScene();

  opts.avatarDockEl.innerHTML = "";
  for (const p of people) {
    const statusLabel = computeAvatarDockStatus({
      charId: p.id,
      isDeveloping: Boolean(dev && !dev.ready),
      isReadyToShip: Boolean(dev?.ready),
      devFocus: dev?.dayPlan?.stat ?? dev?.focus?.id ?? null,
      bugsCount,
      isLunch,
      isOffShift,
      inspired,
      scene,
    });
    const card = document.createElement("button");
    card.className = "avatar-card";
    card.dataset.charId = p.id;
    card.dataset.statusTooltip = statusLabel;
    card.title = statusLabel;
    card.setAttribute("aria-label", statusLabel);
    card.innerHTML = `<span class="avatar-tooltip" role="tooltip">${statusLabel}</span><span class="avatar-status"></span><img src="${p.img}" alt="${p.name}" /><span class="name">${p.name}</span>`;
    card.addEventListener("click", () => {
      opts.app.audio.playUiClick();
      opts.app.focusActor(p.id);
      opts.zoomBtn.textContent = "🔍 1.5× Close";
      if (p.id !== "founder") opts.onOpenDialogue(p.id);
    });
    opts.avatarDockEl.appendChild(card);
  }
}

export function renderHudLaunchTicker(
  tickerEl: HTMLElement,
  tycoon: any,
  stateRef: { posts: string[]; idx: number; timer: number | null },
): void {
  const selling = getActiveLaunchProduct(tycoon?.history);
  if (!selling) {
    tickerEl.classList.remove("visible");
    tickerEl.tabIndex = -1;
    tickerEl.removeAttribute("data-product-id");
    tickerEl.removeAttribute("aria-label");
    if (stateRef.timer !== null) {
      window.clearInterval(stateRef.timer);
      stateRef.timer = null;
    }
    return;
  }
  const day = Math.max(1, Number(selling.salesDays ?? 1));
  const total = Math.max(1, Number(selling.salesDaysTotal ?? 4));
  const score = Number(selling.review?.score ?? 7);
  const title = displayProductName(selling);
  const curve = score >= 8 ? [12, 22, 18, 14] : score >= 6 ? [10, 18, 14, 9] : [8, 13, 9, 6];
  const bars = curve
    .slice(0, total)
    .map(
      (h, i) =>
        `<span class="${i < day ? "active" : ""} ${i === day - 1 ? "current" : ""}" style="height:${i < day ? h : 4}px" title="Day ${i + 1}"></span>`,
    )
    .join("");
  stateRef.posts = buildKamakuraFanPosts(selling);
  const quote = stateRef.posts[stateRef.idx % stateRef.posts.length];
  tickerEl.dataset.productId = String(selling.id ?? "");
  tickerEl.tabIndex = 0;
  tickerEl.setAttribute("aria-label", `Inspect ${title} launch sales (${fmtMoney(selling.salesCents ?? 0)}, Day ${day}/${total})`);
  tickerEl.title = `Inspect "${title}" on Released Games Shelf`;
  tickerEl.innerHTML = `
    <div class="ticker-bars">${bars}</div>
    <div class="ticker-info">
      <div class="ticker-title">📈 ${title} · ★ ${score}/10</div>
      <div class="ticker-meta">Sales Day ${day}/${total} · ${fmtMoney(selling.salesCents ?? 0)} · +${selling.fans ?? 0}★</div>
      <div class="ticker-fan-quote" id="ticker-fan-quote">${quote}</div>
    </div>
  `;
  tickerEl.classList.add("visible");

  if (stateRef.timer === null) {
    stateRef.timer = window.setInterval(() => {
      if (!stateRef.posts.length) return;
      stateRef.idx = (stateRef.idx + 1) % stateRef.posts.length;
      const el = tickerEl.querySelector<HTMLElement>("#ticker-fan-quote");
      if (el) el.textContent = stateRef.posts[stateRef.idx];
    }, 4500);
  }
}

export function bindHudKeyboardShortcuts(opts: {
  isModalOpen: () => boolean;
  isDialogueOpen: () => boolean;
  isCrtOpen: () => boolean;
  isPhotoMode: () => boolean;
  isDrawerOpen: () => boolean;
  togglePauseClock: () => void;
  openDrawer: (tab: "projects" | "team" | "upgrades" | "story") => void;
  toggleZoom: () => void;
  openWorldMap: () => void;
  openStoryJournal: () => void;
  openGazette?: () => void;
  openGuide: () => void;
  togglePhotoMode: (on?: boolean) => void;
  startStudioTour?: () => void;
  interactWorld?: () => void;
  closeTopmost: () => void;
}): void {
  window.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    if (
      !shouldAllowGlobalShortcut({
        key: e.key,
        targetTag: target?.tagName,
        isContentEditable: Boolean(target?.isContentEditable),
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        modalOpen: opts.isModalOpen(),
        dialogueOpen: opts.isDialogueOpen(),
        crtOpen: opts.isCrtOpen(),
      })
    ) {
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "escape") {
      opts.closeTopmost();
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      opts.togglePauseClock();
      return;
    }
    if (k === "1") opts.openDrawer("projects");
    else if (k === "2") opts.openDrawer("team");
    else if (k === "3") opts.openDrawer("upgrades");
    else if (k === "4") opts.openDrawer("story");
    else if (k === "z") opts.toggleZoom();
    else if (k === "m") opts.openWorldMap();
    else if (k === "j") opts.openStoryJournal();
    else if (k === "g") opts.openGazette?.();
    else if (k === "t") opts.startStudioTour?.();
    else if (k === "e" && !opts.isDrawerOpen() && !opts.isPhotoMode()) opts.interactWorld?.();
    else if (e.key === "?") opts.openGuide();
    else if (k === "p") opts.togglePhotoMode(!opts.isPhotoMode());
  });
}

export function renderHudActiveBuildPill(
  pillEl: HTMLElement,
  tycoon: any,
  hasLaunchTicker: boolean,
  onOpenProjects: () => void,
  onShipNow: (productId: string) => void,
  hasPendingSpark = false,
  onOpenSpark?: () => void,
): void {
  const dev = tycoon?.developing;
  if (!dev) {
    pillEl.classList.remove("visible", "above-ticker", "ready");
    pillEl.innerHTML = "";
    return;
  }
  const title = displayProductName(dev);
  const devDays = Number(dev.devDays ?? 0);
  const devReq = Math.max(1, Number(dev.devDaysRequired ?? 3));
  const ready = Boolean(dev.ready);
  const bugs = typeof dev.bugs === "object" && dev.bugs ? Number(dev.bugs.count ?? 0) : Number(dev.bugs ?? 0);
  const bugsFixing = Boolean(typeof dev.bugs === "object" && dev.bugs?.fixing);
  const crunchResting = Boolean(dev.crunch?.state === "resting");
  const slipPending = Boolean(!ready && (dev.slip === true || (typeof dev.slip === "object" && dev.slip?.pending)));
  const phase = computeActiveBuildPhase(devDays, devReq, ready);
  const artUrl = renderBoxArtDataUrl({
    productId: String(dev.id || ""),
    topicId: String(dev.topicId || "gaming"),
    typeId: String(dev.typeId || "course"),
    title,
  });

  const stageHtml = phase.steps
    .map((s, idx) => {
      const cls = idx < phase.stageIndex ? "done" : idx === phase.stageIndex ? "active" : "";
      return `<span class="build-stage-dot ${cls}">${s}</span>`;
    })
    .join(`<span class="build-stage-sep">→</span>`);

  pillEl.classList.toggle("above-ticker", hasLaunchTicker);
  pillEl.classList.toggle("ready", ready);
  pillEl.classList.add("visible");
  pillEl.innerHTML = `
    <img class="build-pill-art" src="${artUrl}" alt="${title}" width="24" height="30" />
    <div class="build-pill-body">
      <div class="build-pill-top">
        <strong class="build-pill-title">${title}</strong>
        <span class="build-pill-day">Day ${devDays}/${devReq}</span>
      </div>
      <div class="build-pill-stages">${stageHtml}</div>
      <div class="build-pill-stats">
        <span>D ${Number(dev.design ?? 0)}</span>
        <span>C ${Number(dev.tech ?? 0)}</span>
        <span>H ${Number(dev.hype ?? 0)}</span>
        ${bugs > 0 ? `<span class="build-pill-bugs">🐞 ${bugs}</span>` : `<span class="build-pill-clean">✓ 0 Bugs</span>`}
        ${!ready && bugs > 0 && bugsFixing && !crunchResting && hasPendingSpark ? `<span class="build-pill-slip" id="pill-bug-fix-armed">🐞 Fix</span>` : ""}
        ${!ready && crunchResting && hasPendingSpark ? `<span class="build-pill-slip" id="pill-crunch-resting">☕ Rest</span>` : ""}
        ${slipPending && hasPendingSpark ? `<span class="build-pill-slip" id="pill-slip-armed">⏳ Hold</span>` : ""}
      </div>
    </div>
    ${
      ready && bugs > 0 && bugsFixing && !crunchResting
        ? `<span class="badge amber" id="pill-bug-fix-armed">🐞 Fix Armed</span>`
        : ready
        ? `<button type="button" class="action-btn compact amber build-pill-ship" id="btn-pill-ship">▶ Ship!</button>`
        : hasPendingSpark
        ? `<button type="button" class="action-btn compact amber build-pill-spark" id="btn-pill-spark" title="Your team has a creative direction idea!">💡 Idea!</button>`
        : slipPending
        ? `<span class="badge amber" id="pill-slip-armed">⏳ Hold +1d</span>`
        : crunchResting
        ? `<span class="badge amber" id="pill-crunch-resting">☕ Resting</span>`
        : bugs > 0 && bugsFixing
        ? `<span class="badge amber" id="pill-bug-fix-armed">🐞 Fix Armed</span>`
        : ""
    }
  `;

  pillEl.onclick = (e) => {
    const t = e.target as HTMLElement | null;
    if (t?.closest("#btn-pill-ship") || t?.closest("#btn-pill-spark")) return;
    onOpenProjects();
  };
  const shipBtn = pillEl.querySelector<HTMLButtonElement>("#btn-pill-ship");
  if (shipBtn) {
    shipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      onShipNow(String(dev.id || ""));
    });
  }
  const sparkBtn = pillEl.querySelector<HTMLButtonElement>("#btn-pill-spark");
  if (sparkBtn && onOpenSpark) {
    sparkBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      onOpenSpark();
    });
  }
}
