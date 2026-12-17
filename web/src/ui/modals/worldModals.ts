/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SceneId } from "../../engine/types";
import { isGoldBoxArt, renderBoxArtDataUrl } from "../boxArt";
import {
  displayProductName,
  drawDailyOmikuji,
  getNpcLiveActivity,
  getSavedEmaWish,
  rivalName,
  saveEmaWish,
  staffName,
  staffPortrait,
  topicName,
} from "../japaneseTheme";
import {
  claimRegionalGift,
  formatGiftStallHint,
  getDevCapsuleProgress,
  loadStoryState,
  pullDailyDevCapsule,
  REGIONAL_GIFTS,
  setNiboshiTreatsOwned,
  shouldShrineInputEscapeDismiss,
  syncDailyGiftToken,
} from "../storyEngine";
import { escAttr, fmtMoney, type ModalHost } from "./modalShell";

export function renderWorldMap(
  host: ModalHost,
  currentScene: SceneId,
  tier: 1 | 2,
  studioName: string,
  npcLocations: Record<SceneId, string[]>,
  onTravel: (scene: SceneId) => void,
  opts?: {
    minuteOfDay?: number;
    isDeveloping?: boolean;
    onGoAndTalk?: (scene: SceneId, charId: string) => void;
    onOpenEnodenShowcase?: () => void;
  },
): void {
  host.beginOpen();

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

  const defaultFocusScene: SceneId = currentScene === "studio" ? "town" : "studio";

  host.overlay.innerHTML = `
    <div class="modal-card wide" id="world-map-modal">
      <div class="modal-header">
        <div>
          <h3>🗺 Kamakura Coastal Map</h3>
          <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Walk Studio ↔ Coastal Lane ↔ Shrine / Pier, or fast-travel · Live neighbor tracker</div>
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
                .map((id) => {
                  const act = getNpcLiveActivity(id, loc.id, opts?.minuteOfDay ?? 540, Boolean(opts?.isDeveloping));
                  const canTalk = id !== "founder" && Boolean(opts?.onGoAndTalk);
                  if (canTalk) {
                    return `<button type="button" class="map-npc-chip map-npc-btn" data-npc-id="${escAttr(id)}" data-scene="${loc.id}" title="Go & Talk to ${escAttr(staffName(id))} (${escAttr(act)})">
                      <img src="${staffPortrait(id)}" alt="${escAttr(staffName(id))}" />
                      <span class="map-npc-text"><strong>${staffName(id)}</strong><small>${act}</small></span>
                    </button>`;
                  }
                  return `<span class="map-npc-chip" title="${escAttr(act)}">
                    <img src="${staffPortrait(id)}" alt="${escAttr(staffName(id))}" />
                    <span class="map-npc-text"><strong>${staffName(id)}</strong><small>${act}</small></span>
                  </span>`;
                })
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
                  <button class="action-btn ${isHere ? "soft" : "amber"} btn-travel-scene" data-scene="${loc.id}" ${isHere ? "disabled" : ""} ${!isHere && loc.id === defaultFocusScene ? "data-initial-focus" : ""}>
                    ${isHere ? "Currently Visiting" : `Travel to ${loc.name.split(" (")[0]} →`}
                  </button>
                </div>
              `;
            })
            .join("")}
        </div>
        ${
          opts?.onOpenEnodenShowcase
            ? `<div class="map-enoden-banner">
                <div class="map-enoden-copy">
                  <strong>🚃 Enoden Coastal Line — Illustrated Showcase & Train Poster</strong>
                  <span>Admire the Shonan seaside railway diorama and stamp a collector's train poster for your studio!</span>
                </div>
                <button type="button" class="action-btn compact amber" id="btn-map-enoden-showcase">View Showcase →</button>
              </div>`
            : ""
        }
      </div>
    </div>
  `;

  host.present();
  host.audio.playUiClick();
  host.overlay.querySelector("#btn-map-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-travel-scene").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.scene as SceneId;
      host.audio.playUiClick();
      host.close();
      onTravel(target);
    });
  });
  host.overlay.querySelectorAll<HTMLButtonElement>(".map-npc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetScene = btn.dataset.scene as SceneId;
      const charId = btn.dataset.npcId || "";
      if (!charId || !opts?.onGoAndTalk) return;
      host.audio.playUiClick();
      host.close();
      opts.onGoAndTalk(targetScene, charId);
    });
  });
  host.overlay.querySelector("#btn-map-enoden-showcase")?.addEventListener("click", () => {
    host.audio.playUiClick();
    opts?.onOpenEnodenShowcase?.();
  });
}

export function renderGameShop(
  host: ModalHost,
  studioName: string,
  tycoon: any,
  day: number,
  onOpenResearch: () => void,
  onBuyNiboshi?: () => void,
  onPlayCrt?: (product: any) => void,
  onClaimGift?: (giftName: string) => void,
  uiState?: {
    lastClaimedId?: string;
    lastClaimedName?: string;
    scrollTop?: number;
    focusSelector?: string;
  },
): void {
  host.beginOpen();

  const history: any[] = tycoon?.history ?? [];
  const rival = tycoon?.rival;
  const niboshiOwned = loadStoryState().niboshiTreatsOwned;
  const { tokens: giftTokens, pouch } = syncDailyGiftToken(day);
  const pouchTotal = Object.values(pouch).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
  const stallHintText = formatGiftStallHint({
    tokens: giftTokens,
    pouchCount: pouchTotal,
    lastClaimedName: uiState?.lastClaimedName ?? null,
  });
  const capsuleProg = getDevCapsuleProgress();
  const pulledToday = capsuleProg.lastCapsuleDay === day;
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
                  <img class="box-art-img" src="${url}" alt="${escAttr(title)}" />
                </span>
                <div class="trophy-item-title">${title}</div>
                <div class="trophy-item-sub">★ ${sc}/10 · ${fmtMoney(p.salesCents ?? 0)}</div>
                ${onPlayCrt ? `<button type="button" class="action-btn compact amber btn-shop-crt" data-prod-id="${p.id}">▶ Play on CRT</button>` : ""}
              </div>
            `;
          })
          .join("")}</div>`;

  host.overlay.innerHTML = `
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
        <div class="card-sub" id="gift-stall-hint" role="status" aria-live="polite" style="margin:2px 0 8px;${uiState?.lastClaimedName ? "color:#2f6e3f;font-weight:700" : ""}">${stallHintText}</div>
        <div class="gift-stall-grid" id="gift-stall-grid">
          ${REGIONAL_GIFTS.map((g) => {
            const qty = Number(pouch[g.id] ?? 0);
            const justClaimed = uiState?.lastClaimedId === g.id;
            return `
              <div class="gift-stall-card"${justClaimed ? ` style="border-color:#4c915d;background:#f4fbf2"` : ""}>
                <div class="gift-stall-top">
                  <span class="gift-stall-ico">${g.icon}</span>
                  <div>
                    <div class="gift-stall-name">${g.name} ${qty > 0 ? `<span class="badge great">×${qty} in pouch</span>` : ""}</div>
                    <div class="gift-stall-desc">${g.desc}</div>
                    ${justClaimed ? `<div class="gift-stall-desc gift-stall-picked" style="color:#2f6e3f;font-weight:700;margin-top:3px">✓ In your Gift Pouch — talk to any neighbor → 🎁 Give Gift!</div>` : ""}
                  </div>
                </div>
                <button type="button" class="action-btn compact ${giftTokens > 0 ? "amber" : "soft"} btn-claim-gift" data-gift-id="${g.id}" ${giftTokens > 0 ? "" : "disabled"}>
                  ${giftTokens > 0 ? "Pick Up (1 Token)" : "Come Back Tomorrow"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
        <div class="tomorrow-box dev-capsule-box" id="dev-capsule-box" style="display:block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <strong>🎲 Retro Dev Capsule Machine <span class="badge great" id="dev-capsule-count">${capsuleProg.collectedCount} / ${capsuleProg.totalCount} Trivia</span></strong>
              <div class="card-sub" id="dev-capsule-copy" style="margin:3px 0 0">
                ${
                  capsuleProg.latestCapsule
                    ? `<strong>${capsuleProg.latestCapsule.era} — ${capsuleProg.latestCapsule.title}:</strong> ${capsuleProg.latestCapsule.note}`
                    : "Free daily retro pixel-art & game-dev trivia capsule from Aoi's counter gachapon!"
                }
              </div>
            </div>
            <button type="button" class="action-btn compact ${pulledToday ? "soft" : "amber"}" id="btn-pull-dev-capsule" ${pulledToday ? "disabled" : ""}>
              ${pulledToday ? "Pulled Today ✓" : "🎲 Pull Daily Capsule"}
            </button>
          </div>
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

  host.present();
  if (typeof uiState?.scrollTop === "number") {
    const bodyEl = host.overlay.querySelector<HTMLElement>("#game-shop-modal .modal-body");
    if (bodyEl) bodyEl.scrollTop = uiState.scrollTop;
  }
  if (uiState?.focusSelector) {
    const nextFocus = host.overlay.querySelector<HTMLElement>(uiState.focusSelector);
    if (nextFocus && !(nextFocus instanceof HTMLButtonElement && nextFocus.disabled)) {
      nextFocus.focus({ preventScroll: true });
    } else {
      host.overlay.querySelector<HTMLElement>("#btn-shop-done")?.focus({ preventScroll: true });
    }
  }
  if (!uiState) host.audio.playUiClick();
  host.overlay.querySelector("#btn-shop-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelector("#btn-shop-done")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelector("#btn-pull-dev-capsule")?.addEventListener("click", () => {
    const res = pullDailyDevCapsule(day);
    if (!res.ok || !res.capsule) return;
    const prevScroll = host.overlay.querySelector<HTMLElement>("#game-shop-modal .modal-body")?.scrollTop ?? 0;
    host.audio.playCoin();
    renderGameShop(host, studioName, tycoon, day, onOpenResearch, onBuyNiboshi, onPlayCrt, onClaimGift, {
      lastClaimedId: uiState?.lastClaimedId,
      lastClaimedName: uiState?.lastClaimedName,
      scrollTop: prevScroll,
      focusSelector: "#btn-shop-done",
    });
  });
  host.overlay.querySelector("#btn-get-niboshi")!.addEventListener("click", () => {
    setNiboshiTreatsOwned(true);
    host.audio.playPurr();
    host.close();
    onBuyNiboshi?.();
  });
  host.overlay.querySelector("#btn-shop-research")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
    onOpenResearch();
  });
  if (onPlayCrt) {
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-shop-crt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
        if (prod) {
          host.close();
          onPlayCrt(prod);
        }
      });
    });
  }
  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-claim-gift").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gid = btn.dataset.giftId || "";
      const res = claimRegionalGift(gid, day);
      if (!res.ok || !res.gift) return;
      const prevScroll = host.overlay.querySelector<HTMLElement>("#game-shop-modal .modal-body")?.scrollTop ?? 0;
      const giftLabel = `${res.gift.icon} ${res.gift.name}`;
      host.audio.playCoin();
      onClaimGift?.(giftLabel);
      renderGameShop(host, studioName, tycoon, day, onOpenResearch, onBuyNiboshi, onPlayCrt, onClaimGift, {
        lastClaimedId: gid,
        lastClaimedName: giftLabel,
        scrollTop: prevScroll,
        focusSelector: res.tokensLeft > 0 ? `.btn-claim-gift[data-gift-id="${gid}"]` : "#btn-shop-done",
      });
    });
  });
}

export function renderShrineModal(
  host: ModalHost,
  day: number,
  favoredTopicNames: string[],
  onRingBell: () => void,
  onSaveWish: (wish: string) => void,
  shrineOpts?: { dayOfSeason?: number | null; allFavoredLocked?: boolean },
): void {
  host.beginOpen();

  const omikuji = drawDailyOmikuji(day, favoredTopicNames, shrineOpts);
  const savedWish = getSavedEmaWish();

  host.overlay.innerHTML = `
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
            <input type="text" id="inp-ema-wish" maxlength="48" value="${escAttr(savedWish)}" placeholder="May our next cozy pixel game earn 10/10!" />
            <button type="button" class="action-btn compact amber" id="btn-save-ema">Hang Ema</button>
          </div>
        </div>
        <div class="btn-grid-2">
          <button class="action-btn amber" id="btn-ring-bell">🔔 Toss 5¥ & Ring Cedar Bell</button>
          <button class="action-btn soft" id="btn-shrine-done" data-initial-focus>Bow & Return</button>
        </div>
      </div>
    </div>
  `;

  host.present();
  host.audio.playUiClick();
  const doneBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-shrine-done")!;
  const wishInp = host.overlay.querySelector<HTMLInputElement>("#inp-ema-wish")!;
  // If opened via canvas pointerdown, mouseup may blur focus to document.body; restore
  // focus onto Bow & Return on the next frame unless the player already focused a control.
  const focusRaf = window.requestAnimationFrame(() => {
    if (host.isOpen() && doneBtn.isConnected && (!document.activeElement || document.activeElement === document.body)) {
      doneBtn.focus({ preventScroll: true });
    }
  });
  host.registerCleanup(() => window.cancelAnimationFrame(focusRaf));

  let isComposingWish = false;
  wishInp.addEventListener("compositionstart", () => {
    isComposingWish = true;
  });
  wishInp.addEventListener("compositionend", () => {
    isComposingWish = false;
  });
  wishInp.addEventListener("keydown", (e) => {
    if (
      shouldShrineInputEscapeDismiss({
        key: e.key,
        isComposing: e.isComposing || isComposingWish,
        keyCode: e.keyCode,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
      })
    ) {
      e.preventDefault();
      e.stopPropagation();
      host.audio.playUiClick();
      host.close();
    }
  });

  host.overlay.querySelector("#btn-shrine-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  doneBtn.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelector("#btn-ring-bell")!.addEventListener("click", () => onRingBell());
  host.overlay.querySelector("#btn-save-ema")!.addEventListener("click", () => {
    const saved = saveEmaWish(wishInp.value);
    wishInp.value = saved;
    host.audio.playCoin();
    onSaveWish(saved);
  });
}

export function renderExpoBooth(
  host: ModalHost,
  tycoon: any,
  cashCents: number,
  onBookBooth: () => void,
  onDemoGame: (product: any) => void,
  onLaunchPierJam?: () => void,
): void {
  host.beginOpen();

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
                  <img class="box-art-img" src="${url}" alt="${escAttr(title)}" />
                </span>
                <div class="trophy-item-title">${title}</div>
                <button class="action-btn compact amber btn-demo-crt" data-prod-id="${p.id}">▶ Demo & Play on CRT</button>
              </div>
            `;
          })
          .join("")}</div>`;

  host.overlay.innerHTML = `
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

  host.present();
  host.audio.playUiClick();
  host.overlay.querySelector("#btn-expo-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelector("#btn-expo-done")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
  host.overlay.querySelector("#btn-expo-book")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
    onBookBooth();
  });
  const jamBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-expo-pier-jam");
  if (jamBtn && onLaunchPierJam) {
    jamBtn.addEventListener("click", () => {
      host.audio.playUiClick();
      host.close();
      onLaunchPierJam();
    });
  }
  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-demo-crt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prod = history.find((p) => String(p.id) === btn.dataset.prodId) ?? history[0];
      host.close();
      if (prod) onDemoGame(prod);
    });
  });
}

export function renderStudioGuide(
  host: ModalHost,
  opts?: { calmMotion?: boolean; onToggleCalmMotion?: () => boolean },
): void {
  host.beginOpen();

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
    ["E", "Interact with nearby station or walk-off exit portal"],
    ["?", "Open this Studio Guide & Controls card"],
  ];

  host.overlay.innerHTML = `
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
            .map(([k, desc]) => `<div class="guide-shortcut-row"><kbd>${k}</kbd><span>${desc}</span></div>`)
            .join("")}
        </div>

        <button class="action-btn" id="btn-guide-done">Got It — Back to Kamakura!</button>
      </div>
    </div>
  `;

  host.present();
  host.audio.playUiClick();
  const calmBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-toggle-calm-motion");
  if (calmBtn && opts?.onToggleCalmMotion) {
    calmBtn.addEventListener("click", () => {
      calmOn = opts.onToggleCalmMotion!();
      calmBtn.textContent = calmOn ? "🌿 Motion: Calm" : "🌊 Motion: Living";
      calmBtn.classList.toggle("amber", calmOn);
      calmBtn.classList.toggle("soft", !calmOn);
      host.audio.playUiClick();
    });
  }
  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-guide-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-guide-done")!.addEventListener("click", closeFn);
}

export function renderPostcardPreview(
  host: ModalHost,
  dataUrl: string,
  meta: { headerLine: string; subLine: string; filename: string },
  onPinToScrapbook?: () => Promise<{ count: number; max: number }>,
): void {
  host.beginOpen();
  host.overlay.innerHTML = `
    <div class="modal-card wide" id="postcard-preview-modal">
      <div class="modal-header" style="background:linear-gradient(135deg,#2b5a58 0%,#4c3120 100%)">
        <div>
          <h3>📷 Kamakura Seaside Postcard</h3>
          <div style="font-size:11.5px;opacity:0.88;margin-top:2px">${meta.subLine} · 100% Offline Pixel Export</div>
        </div>
        <button class="drawer-close" id="btn-postcard-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <div class="postcard-preview-frame">
          <img id="postcard-preview-img" src="${dataUrl}" alt="${escAttr(meta.headerLine)}" />
        </div>
        <div class="postcard-actions-row">
          ${
            onPinToScrapbook
              ? `<button type="button" class="action-btn" id="btn-postcard-pin">📌 Pin to Scrapbook</button>`
              : ""
          }
          <a class="action-btn amber" id="btn-postcard-download" href="${dataUrl}" download="${escAttr(meta.filename)}" style="text-align:center;text-decoration:none">⬇ Download Postcard (.png)</a>
          <button type="button" class="action-btn soft" id="btn-postcard-done">Back to Kamakura</button>
        </div>
      </div>
    </div>
  `;
  host.present("Kamakura Seaside Postcard Preview");
  host.audio.playShutter();
  const pinBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-postcard-pin");
  if (pinBtn && onPinToScrapbook) {
    pinBtn.addEventListener("click", async () => {
      pinBtn.disabled = true;
      pinBtn.textContent = "📌 Pinning…";
      try {
        const res = await onPinToScrapbook();
        host.audio.playCoin();
        pinBtn.textContent = `✓ Pinned (${res.count}/${res.max})`;
        pinBtn.classList.add("soft");
      } catch {
        pinBtn.disabled = false;
        pinBtn.textContent = "📌 Pin to Scrapbook";
      }
    });
  }
  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-postcard-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-postcard-done")!.addEventListener("click", closeFn);
}
