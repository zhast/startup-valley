import type { GazetteActionId, MorningGazetteData } from "../storyEngine";
import type { ModalHost } from "./modalShell";

/**
 * Unified Cozy Coastal Newspaper ("Kamakura Morning Gazette") bringing together:
 * Front-Page Headline, Coastal Forecast & Trends, Today's 1-Click Cozy Studio Checklist,
 * and the Morning Studio Reader Mail Column.
 */
export function renderMorningGazette(
  host: ModalHost,
  data: MorningGazetteData,
  onJumpAction: (action: GazetteActionId) => void,
  onOpenEnodenShowcase?: () => void,
): void {
  host.beginOpen();
  const mentionsEnoden = /enoden/i.test(`${data.headline} ${data.subhead}`);

  const trendsTxt =
    data.trendingTopics.length > 0
      ? `🔥 Trending (+20%): ${data.trendingTopics.join(" · ")}`
      : "🌊 Steady coastal demand across all themes";

  const checklistHtml = data.checklist
    .map(
      (item) => `
      <div class="gazette-check-row ${item.done ? "done" : ""}" data-gazette-item="${item.id}">
        <span class="gazette-check-ico">${item.icon}</span>
        <div class="gazette-check-copy">
          <strong>${item.title}</strong>
          <span>${item.status}</span>
        </div>
        <button type="button" class="action-btn compact ${item.done ? "soft" : "amber"} btn-gazette-jump" data-action="${item.id}">${item.ctaLabel}</button>
      </div>`,
    )
    .join("");

  const mailHtml = data.mail
    ? `<div class="gazette-mail-column">
        <div class="gazette-col-kicker">✉ READER MAIL & NEIGHBOR NOTES · DAY ${data.mail.day}</div>
        <div class="gazette-mail-head">
          <strong>${data.mail.subject}</strong>
          <span>From ${data.mail.from}</span>
        </div>
        <div class="gazette-mail-body">${data.mail.body}</div>
      </div>`
    : `<div class="gazette-mail-column">
        <div class="gazette-col-kicker">✉ READER MAIL & NEIGHBOR NOTES</div>
        <div class="gazette-mail-body">No letters in the veranda mailbox yet—ship a cartridge or chat with neighbors and watch fan notes roll in!</div>
      </div>`;

  host.overlay.innerHTML = `
    <div class="modal-card wide" id="morning-gazette-modal">
      <div class="modal-header gazette-masthead">
        <div>
          <h3>📰 THE KAMAKURA MORNING GAZETTE</h3>
          <div style="font-size:11px;opacity:0.9;margin-top:2px">
            Edition #${data.editionNum} · ${data.seasonLabel} · ${data.weatherLabel}
          </div>
        </div>
        <button class="drawer-close" id="btn-gazette-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body" style="max-height:76vh;overflow-y:auto">
        <div class="gazette-frontpage">
          <div class="gazette-trend-bar">${trendsTxt}</div>
          <div class="gazette-headline" id="gazette-headline">${data.headline}</div>
          <div class="gazette-subhead">${data.subhead}</div>
          ${
            mentionsEnoden && onOpenEnodenShowcase
              ? `<div style="margin-top:6px"><button type="button" class="action-btn compact soft" id="btn-gazette-enoden">🚃 View Enoden Line Showcase & Train Poster →</button></div>`
              : ""
          }
        </div>

        <div class="section-label">☀️ Today's Cozy Studio Routine (One-Click Hub)</div>
        <div class="gazette-checklist" id="gazette-checklist">${checklistHtml}</div>

        ${mailHtml}

        <button type="button" class="action-btn amber" id="btn-gazette-done">Fold Paper & Start Studio Day</button>
      </div>
    </div>
  `;

  host.present("Kamakura Morning Gazette");
  host.audio.playUiClick();

  const closeFn = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-gazette-close")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-gazette-done")!.addEventListener("click", closeFn);
  host.overlay.querySelector("#btn-gazette-enoden")?.addEventListener("click", () => {
    host.audio.playUiClick();
    onOpenEnodenShowcase?.();
  });

  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-gazette-jump").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action as GazetteActionId;
      host.audio.playUiClick();
      // Modal-chaining targets (matcha, gift, field_notes, shrine) chain via beginOpen() / beginAsyncChain()
      // so trigger focus and deferred post-wake hooks stay intact across transitions!
      if (action === "seasonal") {
        host.close();
      }
      onJumpAction(action);
    });
  });
}
