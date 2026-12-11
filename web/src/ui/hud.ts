/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../engine/dioramaApp";
import type { LightingMood } from "../engine/types";
import type { OfflineWorkerClient } from "./workerClient";

export type DrawerTab = "projects" | "team" | "upgrades" | "story";

const MOOD_ORDER: LightingMood[] = ["morning", "afternoon", "golden", "dusk"];
const MOOD_LABEL: Record<LightingMood, string> = {
  morning: "Morning",
  afternoon: "Sunny",
  golden: "Golden",
  dusk: "Dusk",
};

function fmtMoney(cents: number): string {
  const dollars = Math.round((cents || 0) / 100);
  return `$${dollars.toLocaleString()}`;
}

export class StudioHud {
  private readonly root: HTMLElement;
  private readonly app: DioramaApp;
  private readonly worker: OfflineWorkerClient;

  private state: any = null;
  private drawerOpen = false;
  private activeTab: DrawerTab = "projects";
  private toastTimer: number | null = null;
  private selectedTopic = "gaming";
  private selectedType = "software";

  private topStatsEl!: HTMLElement;
  private goalEl!: HTMLElement;
  private zoomBtn!: HTMLButtonElement;
  private moodBtn!: HTMLButtonElement;
  private avatarDockEl!: HTMLElement;
  private drawerEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private toastEl!: HTMLElement;

  constructor(root: HTMLElement, app: DioramaApp, worker: OfflineWorkerClient) {
    this.root = root;
    this.app = app;
    this.worker = worker;
    this.buildDom();
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="hud-layer">
        <div class="hud-top-left">
          <div class="hud-pill" id="hud-stats">Loading Kamakura Studio…</div>
          <div class="hud-goal"><span class="hud-goal-dot"></span><span id="hud-goal-text">Opening persistent save…</span></div>
        </div>
        <div class="hud-top-right">
          <button class="hud-btn" id="btn-zoom" title="Toggle camera zoom (Z)">1× View</button>
          <button class="hud-btn" id="btn-mood" title="Cycle seaside lighting">Morning</button>
          <button class="hud-btn primary" id="btn-end-day">End Day</button>
          <button class="hud-btn teal" id="btn-studio">Studio</button>
        </div>
        <div class="hud-bottom-left" id="avatar-dock"></div>
        <div class="hud-toast" id="hud-toast"></div>
        <aside class="studio-drawer" id="studio-drawer">
          <div class="drawer-header">
            <h2>Kamakura Seaside Studio</h2>
            <button class="drawer-close" id="btn-drawer-close" aria-label="Close">×</button>
          </div>
          <div class="drawer-tabs">
            <button class="drawer-tab active" data-tab="projects">Projects</button>
            <button class="drawer-tab" data-tab="team">Team</button>
            <button class="drawer-tab" data-tab="upgrades">Studio</button>
            <button class="drawer-tab" data-tab="story">Story</button>
          </div>
          <div class="drawer-body" id="drawer-body"></div>
        </aside>
      </div>
    `;

    this.topStatsEl = this.root.querySelector("#hud-stats")!;
    this.goalEl = this.root.querySelector("#hud-goal-text")!;
    this.zoomBtn = this.root.querySelector("#btn-zoom")!;
    this.moodBtn = this.root.querySelector("#btn-mood")!;
    this.avatarDockEl = this.root.querySelector("#avatar-dock")!;
    this.drawerEl = this.root.querySelector("#studio-drawer")!;
    this.drawerBodyEl = this.root.querySelector("#drawer-body")!;
    this.toastEl = this.root.querySelector("#hud-toast")!;

    this.zoomBtn.addEventListener("click", () => {
      const z = this.app.toggleZoom();
      this.zoomBtn.textContent = z > 1.05 ? "1.5× Close" : "1× View";
    });

    this.moodBtn.addEventListener("click", () => {
      const cur = this.app.getMood();
      const next = MOOD_ORDER[(MOOD_ORDER.indexOf(cur) + 1) % MOOD_ORDER.length];
      this.app.setMood(next);
      this.moodBtn.textContent = MOOD_LABEL[next];
    });

    this.root.querySelector("#btn-studio")!.addEventListener("click", () => {
      this.toggleDrawer(!this.drawerOpen);
    });
    this.root.querySelector("#btn-drawer-close")!.addEventListener("click", () => {
      this.toggleDrawer(false);
    });
    this.root.querySelector("#btn-end-day")!.addEventListener("click", () => {
      void this.handleEndDay();
    });

    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.openDrawer((btn.dataset.tab as DrawerTab) || "projects");
      });
    });
  }

  toast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("visible");
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove("visible"), 3400);
  }

  openDrawer(tab: DrawerTab): void {
    this.activeTab = tab;
    this.toggleDrawer(true);
    this.renderDrawer();
  }

  toggleDrawer(open: boolean): void {
    this.drawerOpen = open;
    this.drawerEl.classList.toggle("open", open);
    this.root.querySelectorAll<HTMLButtonElement>(".drawer-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === this.activeTab);
    });
    if (open) this.renderDrawer();
  }

  refreshChrome(overrideHired?: string[]): void {
    this.zoomBtn.textContent = this.app.getZoom() > 1.05 ? "1.5× Close" : "1× View";
    this.moodBtn.textContent = MOOD_LABEL[this.app.getMood()];
    if (this.state) {
      const journey = this.state.journey ?? {};
      const tycoon = journey.tycoon ?? {};
      const company = journey.company ?? {};
      const clock = this.state.clock ?? { day: 1, minuteOfDay: 480 };
      const hiredIds = overrideHired ?? (this.state.employees ?? []).map((e: any) => e.id);
      this.renderTopBar(clock, company, tycoon, hiredIds);
      this.renderAvatarDock(hiredIds);
    }
  }

  async syncFromBootstrap(boot: any): Promise<void> {
    this.state = boot;
    const journey = boot?.journey ?? {};
    const tycoon = journey?.tycoon ?? {};
    const company = journey?.company ?? {};
    const clock = boot?.clock ?? { day: 1, minuteOfDay: 480 };

    const officeLevel: 1 | 2 = (tycoon?.office?.level ?? 1) >= 2 ? 2 : 1;
    if (this.app.getTier() !== officeLevel) {
      await this.app.loadTier(officeLevel);
    }

    const hiredIds: string[] = (boot?.employees ?? []).map((e: any) => e.id);
    await this.app.syncHiredEmployees(hiredIds);

    const ownedUpgrades = (tycoon?.upgrades ?? []).filter((u: any) => u.owned).length;
    this.app.setUnlockedUpgrades(ownedUpgrades);

    const hasActiveBuild = Boolean(tycoon?.developing);
    this.app.setProjectActive(hasActiveBuild);

    this.renderTopBar(clock, company, tycoon, hiredIds);
    this.renderAvatarDock(hiredIds);
    if (this.drawerOpen) this.renderDrawer();
  }

  private renderTopBar(clock: any, company: any, tycoon: any, hiredIds: string[]): void {
    const mins = Number(clock.minuteOfDay ?? 480);
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    const fans = Number(tycoon?.fans ?? company?.reputation ?? 0);
    const tierTxt = this.app.getTier() === 2 ? "Tier 2 Loft" : "Tier 1 Seaside";

    this.topStatsEl.innerHTML = `
      <span class="hud-stat"><span class="lbl">Day</span><span class="val">${clock.day ?? 1}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="val">${hh}:${mm}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">Cash</span><span class="val">${fmtMoney(company.cashCents ?? 0)}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">Fans</span><span class="val">★ ${fans}</span></span>
      <span class="hud-sep"></span>
      <span class="hud-stat"><span class="lbl">${tierTxt}</span></span>
    `;

    // Clear progressive single tutorial goal
    const dev = tycoon?.developing;
    let goal = "Click the deck to explore or open Studio to plan your next release.";
    if (hiredIds.length === 0) {
      goal = "Open Studio → Team to hire Mina, your first co-founder!";
    } else if (!dev && (tycoon?.products?.length ?? 0) === 0) {
      goal = "Open Studio → Projects to start building your studio's first game!";
    } else if (dev?.ready) {
      goal = `"${dev.name}" is ready—open Studio → Projects to ship it!`;
    } else if (dev) {
      goal = `Developing "${dev.name}" (${dev.devDays}/${dev.devDaysRequired} days · D${dev.design} C${dev.tech} H${dev.hype}) — End Day to progress!`;
    } else if (this.app.getTier() === 1) {
      goal = "Grow cash & team to unlock studio upgrades and expand to the Tier 2 Seaside Loft!";
    }
    this.goalEl.textContent = goal;
  }

  private renderAvatarDock(hiredIds: string[]): void {
    const people: { id: string; name: string; img: string }[] = [
      { id: "founder", name: "Founder", img: "./sprites/portraits/founder.png" },
    ];
    if (hiredIds.includes("mira")) people.push({ id: "mira", name: "Mina", img: "./sprites/portraits/mina.png" });
    if (hiredIds.includes("theo")) people.push({ id: "theo", name: "Theo", img: "./sprites/portraits/theo.png" });
    if (hiredIds.includes("creative")) people.push({ id: "creative", name: "Sora", img: "./sprites/portraits/sora.png" });

    this.avatarDockEl.innerHTML = "";
    for (const p of people) {
      const card = document.createElement("button");
      card.className = "avatar-card";
      card.innerHTML = `<span class="avatar-status"></span><img src="${p.img}" alt="${p.name}" /><span class="name">${p.name}</span>`;
      card.addEventListener("click", () => {
        this.app.focusActor(p.id);
        this.zoomBtn.textContent = "1.5× Close";
      });
      this.avatarDockEl.appendChild(card);
    }
  }

  private renderDrawer(): void {
    if (!this.state) return;
    const journey = this.state.journey ?? {};
    const tycoon = journey.tycoon ?? {};
    const body = this.drawerBodyEl;
    body.innerHTML = "";

    if (this.activeTab === "projects") {
      const active = tycoon.developing;
      if (active) {
        const pct = Math.min(100, Math.round((active.devDays / Math.max(1, active.devDaysRequired)) * 100));
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="card-title"><span>${active.name}</span><span class="badge">${active.devDays}/${active.devDaysRequired} days</span></div>
          <div class="card-sub">${active.topicName} · ${active.typeName} · Design ${active.design ?? 0} · Code ${active.tech ?? 0} · Hype ${active.hype ?? 0}</div>
          <div class="progress-bar"><span style="width:${pct}%"></span></div>
        `;
        if (active.ready) {
          const btn = document.createElement("button");
          btn.className = "action-btn amber";
          btn.textContent = "Ship Release!";
          btn.addEventListener("click", () => void this.handleRelease(active.id));
          card.appendChild(btn);
        } else {
          const btn = document.createElement("button");
          btn.className = "action-btn";
          btn.textContent = "Work & End Day";
          btn.addEventListener("click", () => void this.handleEndDay());
          card.appendChild(btn);
        }
        body.appendChild(card);
      } else {
        const topics: any[] = (tycoon.topics ?? []).filter((t: any) => t.unlocked !== false);
        const types: any[] = (tycoon.types ?? []).filter((t: any) => t.unlocked !== false);
        if (topics.length && !topics.some((t) => t.id === this.selectedTopic)) this.selectedTopic = topics[0].id;
        if (types.length && !types.some((t) => t.id === this.selectedType)) this.selectedType = types[0].id;

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="card-title"><span>Start New Game Build</span><span class="badge amber">Offline Sim</span></div>
          <div class="field-row">
            <label for="sel-topic">Theme / Topic</label>
            <select id="sel-topic">${topics.map((t) => `<option value="${t.id}" ${t.id === this.selectedTopic ? "selected" : ""}>${t.name}</option>`).join("")}</select>
          </div>
          <div class="field-row">
            <label for="sel-type">Format / Type</label>
            <select id="sel-type">${types.map((t) => `<option value="${t.id}" ${t.id === this.selectedType ? "selected" : ""}>${t.name} (${t.devDays}d)</option>`).join("")}</select>
          </div>
        `;
        const startBtn = document.createElement("button");
        startBtn.className = "action-btn";
        startBtn.textContent = "Start Development";
        startBtn.addEventListener("click", async () => {
          const tSel = (card.querySelector("#sel-topic") as HTMLSelectElement).value;
          const pSel = (card.querySelector("#sel-type") as HTMLSelectElement).value;
          this.selectedTopic = tSel;
          this.selectedType = pSel;
          const staffIds = ["founder", ...(this.state.employees ?? []).map((e: any) => e.id)];
          try {
            await this.worker.startProject(tSel, pSel, staffIds);
            const boot = await this.worker.bootstrap();
            await this.syncFromBootstrap(boot);
            this.app.spawnWorkBubblesNow();
            this.toast("Development started! Watch the team work at their desks.");
          } catch (e: any) {
            this.toast(e.message || "Could not start build");
          }
        });
        card.appendChild(startBtn);
        body.appendChild(card);
      }

      const shipped: any[] = tycoon.products ?? [];
      if (shipped.length > 0) {
        for (const prod of shipped.slice(0, 6)) {
          const pCard = document.createElement("div");
          pCard.className = "card";
          const score = prod.review?.score ? `${prod.review.score}/10` : "Released";
          pCard.innerHTML = `
            <div class="card-title"><span>${prod.name}</span><span class="badge amber">★ ${score}</span></div>
            <div class="card-sub">${prod.topicName} ${prod.typeName} · Sales ${fmtMoney(prod.salesCents ?? 0)} · +${prod.fans ?? 0} fans</div>
          `;
          body.appendChild(pCard);
        }
      }
    } else if (this.activeTab === "team") {
      const candidates: any[] = journey.candidates ?? [];
      const portraitById: Record<string, string> = {
        mira: "./sprites/portraits/mina.png",
        theo: "./sprites/portraits/theo.png",
        creative: "./sprites/portraits/sora.png",
      };
      for (const c of candidates) {
        const card = document.createElement("div");
        card.className = "card";
        const img = portraitById[c.id] ?? "./sprites/portraits/mina.png";
        card.innerHTML = `
          <div class="staff-row">
            <img src="${img}" alt="${c.name}" />
            <div style="flex:1">
              <div class="card-title"><span>${c.name}</span><span class="badge ${c.hired ? "" : "amber"}">${c.hired ? "On Team" : fmtMoney(c.costCents ?? 0)}</span></div>
              <div class="card-sub">${c.role || "Indie Game Teammate"}</div>
            </div>
          </div>
        `;
        if (!c.hired) {
          const btn = document.createElement("button");
          btn.className = "action-btn";
          btn.textContent = c.available ? `Hire ${c.name}` : (c.reason || "Locked");
          btn.disabled = !c.available;
          btn.addEventListener("click", async () => {
            try {
              const boot = await this.worker.hire(c.id);
              await this.syncFromBootstrap(boot);
              this.toast(`${c.name} joined the Kamakura studio!`);
            } catch (e: any) {
              this.toast(e.message || "Hire failed");
            }
          });
          card.appendChild(btn);
        }
        body.appendChild(card);
      }
    } else if (this.activeTab === "upgrades") {
      // Studio Tier Expansion card + live preview toggle
      const office = tycoon.office ?? { level: 1, name: "Seaside Studio", next: null };
      const expCard = document.createElement("div");
      expCard.className = "card";
      expCard.innerHTML = `
        <div class="card-title"><span>${office.name || "Kamakura Studio"}</span><span class="badge">Tier ${office.level}</span></div>
        <div class="card-sub">${office.next ? `Next: ${office.next.name} (${fmtMoney(office.next.costCents)})` : "Fully expanded waterfront studio loft!"}</div>
      `;
      if (office.next) {
        const btn = document.createElement("button");
        btn.className = "action-btn amber";
        btn.textContent = office.next.enabled ? `Expand Studio (${fmtMoney(office.next.costCents)})` : office.next.reason;
        btn.disabled = !office.next.enabled;
        btn.addEventListener("click", async () => {
          try {
            await this.worker.expandOffice();
            const boot = await this.worker.bootstrap();
            await this.syncFromBootstrap(boot);
            this.toast("Expanded to the Tier 2 Seaside Studio Loft!");
          } catch (e: any) {
            this.toast(e.message || "Expansion unavailable");
          }
        });
        expCard.appendChild(btn);
      }
      const previewBtn = document.createElement("button");
      previewBtn.className = "action-btn";
      previewBtn.textContent = this.app.getTier() === 1 ? "Preview Tier 2 Loft Diorama" : "Return to Tier 1 Seaside Studio";
      previewBtn.addEventListener("click", async () => {
        const nextTier: 1 | 2 = this.app.getTier() === 1 ? 2 : 1;
        await this.app.loadTier(nextTier);
        this.renderDrawer();
        this.toast(`Viewing Tier ${nextTier} Isometric Diorama`);
      });
      expCard.appendChild(previewBtn);
      body.appendChild(expCard);

      const upgrades: any[] = tycoon.upgrades ?? [];
      for (const u of upgrades) {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="card-title"><span>${u.name}</span><span class="badge ${u.owned ? "" : "amber"}">${u.owned ? "Owned" : fmtMoney(u.priceCents)}</span></div>
          <div class="card-sub">${u.blurb} (${u.effect})</div>
        `;
        if (!u.owned) {
          const btn = document.createElement("button");
          btn.className = "action-btn";
          btn.textContent = u.enabled ? `Buy (${fmtMoney(u.priceCents)})` : (u.reason || "Need more cash");
          btn.disabled = !u.enabled;
          btn.addEventListener("click", async () => {
            try {
              await this.worker.buyUpgrade(u.id);
              const boot = await this.worker.bootstrap();
              await this.syncFromBootstrap(boot);
              this.toast(`Installed ${u.name} in the studio!`);
            } catch (e: any) {
              this.toast(e.message || "Upgrade failed");
            }
          });
          card.appendChild(btn);
        }
        body.appendChild(card);
      }
    } else {
      const milestones: any[] = journey.milestones ?? [];
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="card-title"><span>Studio Milestones</span><span class="badge">SQLite Persistent</span></div>
        <div class="card-sub">Every day, build, upgrade, and hire persists offline in your browser's OPFS SQLite database.</div>
      `;
      body.appendChild(card);
      for (const m of milestones.slice(0, 6)) {
        const mc = document.createElement("div");
        mc.className = "card";
        mc.innerHTML = `
          <div class="card-title"><span>${m.title || m.label}</span><span class="badge ${m.completed ? "" : "amber"}">${m.completed ? "Done" : "Active"}</span></div>
          <div class="card-sub">${m.summary || m.description || ""}</div>
        `;
        body.appendChild(mc);
      }
    }
  }

  private async handleRelease(productId: string): Promise<void> {
    try {
      await this.worker.releaseProject(productId);
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      this.app.burstShipCelebration();
      this.toast("Game shipped! Reviews and launch sales are rolling in!");
    } catch (e: any) {
      this.toast(e.message || "Release failed");
    }
  }

  private async handleEndDay(): Promise<void> {
    if (!this.state) return;
    try {
      const day = Number(this.state.clock?.day ?? 1);
      await this.worker.endDay(day);
      const boot = await this.worker.bootstrap();
      await this.syncFromBootstrap(boot);
      if (boot?.journey?.tycoon?.developing) {
        this.app.spawnWorkBubblesNow();
      }
      this.toast(`Day ${boot.clock?.day ?? day + 1} begins by the Kamakura sea.`);
    } catch (e: any) {
      this.toast(e.message || "Could not advance day");
    }
  }
}
