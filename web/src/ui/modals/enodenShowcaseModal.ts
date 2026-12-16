/* eslint-disable @typescript-eslint/no-explicit-any */
import { isGoldBoxArt, renderBoxArtDataUrl } from "../boxArt";
import { renderEnodenPosterDataUrl, type EnodenPosterInput } from "../postcard";
import { renderStudioCrestDataUrl } from "../studioCrest";
import { escAttr, type ModalHost } from "./modalShell";

/**
 * Illustrated Enoden Coastal Line Showcase & Commemorative Train Poster modal.
 * Showcases the floating isometric Enoden Station island natively on matching
 * warm cream parchment (#ebe4d4) alongside your Studio Crest, Motto, and Top
 * Shipped Cartridge — with 1-click Pin to Scrapbook and offline PNG download!
 */
export function renderEnodenShowcaseModal(
  host: ModalHost,
  input: EnodenPosterInput,
  onPinToScrapbook?: (
    posterDataUrl: string,
    caption: string,
    filename: string,
  ) => Promise<{ ok: boolean; count: number; max: number }> | { ok: boolean; count: number; max: number },
): void {
  host.beginOpen();

  const crestUrl = renderStudioCrestDataUrl(input.studioCrest ?? "lantern");
  const top = input.topGame ?? null;
  const boxUrl = top
    ? renderBoxArtDataUrl({
        productId: top.id,
        topicId: top.topicId,
        typeId: top.typeId,
        title: top.title,
        score: top.score,
        shellId: top.shellId,
        stickerId: top.stickerId,
      })
    : null;

  const cleanMotto = (input.motto || "Handmade pixel worlds by the Shonan sea.").replace(/^["“]+|["”]+$/g, "");
  host.overlay.innerHTML = `
    <div class="modal-card wide enoden-showcase-card" id="enoden-showcase-modal">
      <div class="modal-header enoden-header">
        <div class="enoden-header-brand">
          <img class="enoden-crest-img" src="${crestUrl}" alt="Studio Crest" width="28" height="28" />
          <div>
            <h3>🚃 Enoden Coastal Line — Commemorative Showcase</h3>
            <div style="font-size:11px;opacity:0.9;margin-top:2px">
              Kamakura ↔ Enoshima Seaside Railway · Illustrated Collector's Diorama & Train Poster
            </div>
          </div>
        </div>
        <button class="drawer-close" id="btn-enoden-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body enoden-body">
        <div class="enoden-parchment-stage">
          <div class="enoden-stage-tabs" role="tablist">
            <button type="button" class="action-btn compact amber" id="btn-enoden-view-poster" aria-pressed="true">🖼 Commemorative Train Poster</button>
            <button type="button" class="action-btn compact soft" id="btn-enoden-view-diorama" aria-pressed="false">🚃 Station Diorama Plate</button>
          </div>
          <div class="enoden-frame" id="enoden-artwork-frame">
            <img id="enoden-preview-img" src="./art/enoden-station-diorama.jpg" alt="Enoden Coastal Station Isometric Diorama" />
          </div>
          <div class="enoden-plaque">
            <div class="enoden-plaque-left">
              <div class="enoden-plaque-kicker">SHONAN COASTAL RAILWAY ARCHIVE · YEAR ${Math.max(1, input.year)}</div>
              <div class="enoden-plaque-title">${input.studioName}</div>
              <div class="enoden-plaque-motto">"${cleanMotto}"</div>
            </div>
            ${
              top && boxUrl
                ? `<div class="enoden-plaque-cart">
                    <span class="box-art-wrap ${top.score && isGoldBoxArt(top.score) ? "gold-foil" : ""}">
                      <img class="box-art-img" style="width:36px;height:45px" src="${boxUrl}" alt="${escAttr(top.title)}" />
                    </span>
                    <div class="enoden-plaque-cart-copy">
                      <span class="enoden-plaque-kicker">FEATURED CARTRIDGE</span>
                      <strong>${top.title}</strong>
                      ${top.score ? `<span class="badge great">★ ${top.score}/10</span>` : ""}
                    </div>
                  </div>`
                : `<div class="enoden-plaque-cart"><span class="card-sub">Ship your first cartridge to stamp it onto your Enoden train poster!</span></div>`
            }
          </div>
        </div>

        <div class="enoden-actions-row">
          ${
            onPinToScrapbook
              ? `<button type="button" class="action-btn" id="btn-enoden-pin" disabled>📌 Rendering Poster…</button>`
              : ""
          }
          <a class="action-btn amber" id="btn-enoden-download" href="./art/enoden-station-diorama.jpg" download="enoden-poster.png" style="text-align:center;text-decoration:none">⬇ Download Enoden Poster (.png)</a>
          <button type="button" class="action-btn soft" id="btn-enoden-done">Back to Kamakura</button>
        </div>
      </div>
    </div>
  `;

  host.present("Enoden Coastal Line Illustrated Showcase");
  host.audio.playTramBell();

  const imgEl = host.overlay.querySelector<HTMLImageElement>("#enoden-preview-img")!;
  const dlLink = host.overlay.querySelector<HTMLAnchorElement>("#btn-enoden-download")!;
  const pinBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-enoden-pin");
  const posterTabBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-enoden-view-poster")!;
  const dioramaTabBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-enoden-view-diorama")!;

  let posterDataUrl = "";
  let posterCaption = `Enoden Coastal Line Poster (${input.studioName})`;
  let posterFilename = "enoden-poster.png";
  let alive = true;

  host.registerCleanup(() => {
    alive = false;
  });

  const setViewMode = (mode: "poster" | "diorama") => {
    posterTabBtn.className = `action-btn compact ${mode === "poster" ? "amber" : "soft"}`;
    dioramaTabBtn.className = `action-btn compact ${mode === "diorama" ? "amber" : "soft"}`;
    posterTabBtn.setAttribute("aria-pressed", String(mode === "poster"));
    dioramaTabBtn.setAttribute("aria-pressed", String(mode === "diorama"));
    imgEl.src = mode === "poster" && posterDataUrl ? posterDataUrl : "./art/enoden-station-diorama.jpg";
  };

  posterTabBtn.addEventListener("click", () => {
    host.audio.playUiClick();
    setViewMode("poster");
  });
  dioramaTabBtn.addEventListener("click", () => {
    host.audio.playUiClick();
    setViewMode("diorama");
  });

  void renderEnodenPosterDataUrl(input).then(({ dataUrl, meta, artworkLoaded, artworkWidth, artworkHeight }) => {
    if (!alive) return;
    posterDataUrl = dataUrl;
    posterCaption = meta.caption;
    posterFilename = meta.filename;
    imgEl.dataset.artworkLoaded = String(artworkLoaded);
    imgEl.dataset.artworkWidth = String(artworkWidth);
    imgEl.dataset.artworkHeight = String(artworkHeight);
    if (!artworkLoaded) {
      console.error("Enoden Station diorama artwork failed to load for commemorative train poster.");
    }
    imgEl.src = dataUrl;
    dlLink.href = dataUrl;
    dlLink.download = meta.filename;
    if (pinBtn) {
      pinBtn.disabled = !artworkLoaded;
      pinBtn.textContent = artworkLoaded ? "📌 Pin Poster to Scrapbook" : "⚠ Artwork Missing";
    }
  });

  pinBtn?.addEventListener("click", async () => {
    if (!onPinToScrapbook || !posterDataUrl) return;
    pinBtn.disabled = true;
    pinBtn.textContent = "📌 Pinning…";
    const res = await onPinToScrapbook(posterDataUrl, posterCaption, posterFilename);
    if (!alive) return;
    host.audio.playCoin();
    pinBtn.textContent = res.ok ? `✓ Pinned (${res.count}/${res.max})` : "Scrapbook Full";
  });

  const closeModal = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-enoden-close")!.addEventListener("click", closeModal);
  host.overlay.querySelector("#btn-enoden-done")!.addEventListener("click", closeModal);
}
