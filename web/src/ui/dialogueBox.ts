import type { StudioAudio } from "../engine/audio";
import { STAFF_THEME, staffName, staffPortrait, staffRole } from "./japaneseTheme";

export interface DialogueAction {
  label: string;
  variant?: "primary" | "amber" | "soft";
  onClick: () => void;
}

export interface DialoguePayload {
  charId: string;
  text: string;
  beats?: string[];
  hearts: number;
  heartGained?: boolean;
  milestoneLevel?: 2 | 4 | null;
  actions: DialogueAction[];
}

/**
 * Stardew Valley–inspired bottom-screen pixel portrait dialogue box with
 * typewriter reveal, character voice blips, friendship hearts, and quick actions.
 */
export class PortraitDialogueBox {
  private readonly host: HTMLElement;
  private readonly audio: StudioAudio;
  private fullText = "";
  private beats: string[] = [];
  private beatIdx = 0;
  private finalActions: DialogueAction[] = [];
  private shownChars = 0;
  private timer: number | null = null;
  private pitch = 380;
  private isOpen = false;
  private onCloseCb?: () => void;

  constructor(parent: HTMLElement, audio: StudioAudio, onClose?: () => void) {
    this.audio = audio;
    this.onCloseCb = onClose;
    this.host = document.createElement("div");
    this.host.className = "dialogue-backdrop";
    this.host.id = "portrait-dialogue";
    parent.appendChild(this.host);

    window.addEventListener("keydown", (e) => {
      if (this.isOpen && e.key === "Escape") {
        this.close();
      }
    });
  }

  open(payload: DialoguePayload): void {
    this.stopTyping();
    this.isOpen = true;
    this.beats = payload.beats && payload.beats.length > 0 ? payload.beats : [payload.text];
    this.beatIdx = 0;
    this.finalActions = payload.actions;
    this.pitch = STAFF_THEME[payload.charId]?.pitch ?? 380;

    const heartsStr = "♥".repeat(payload.hearts) + "♡".repeat(Math.max(0, 5 - payload.hearts));
    const name = staffName(payload.charId);
    const role = staffRole(payload.charId);
    const portrait = staffPortrait(payload.charId);

    this.host.innerHTML = `
      <div class="dialogue-box">
        <div class="dialogue-portrait-col">
          <div class="dialogue-portrait-frame"><img src="${portrait}" alt="${name}" /></div>
          <div class="dialogue-char-name">${name}</div>
          <div class="dialogue-char-role">${role}</div>
          <div class="hearts-row" title="Friendship Hearts">${heartsStr}</div>
        </div>
        <div class="dialogue-main">
          <div class="dialogue-top-row">
            <div class="dialogue-text" id="dialogue-text"></div>
            <button class="drawer-close" id="dialogue-close" style="color:#57331e" aria-label="Close">×</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            ${
              payload.milestoneLevel
                ? `<span class="badge amber">★ ${payload.milestoneLevel}-Heart Story Event!</span>`
                : payload.heartGained
                ? `<span class="badge great">♥ Friendship grew!</span>`
                : `<span></span>`
            }
            <div class="dialogue-actions" id="dialogue-actions"></div>
          </div>
        </div>
      </div>
    `;

    const textEl = this.host.querySelector<HTMLElement>("#dialogue-text")!;
    this.host.querySelector("#dialogue-close")!.addEventListener("click", () => {
      this.audio.playUiClick();
      this.close();
    });

    textEl.addEventListener("click", () => {
      if (this.shownChars < this.fullText.length) {
        this.stopTyping();
        this.shownChars = this.fullText.length;
        textEl.textContent = this.fullText;
      }
    });

    this.host.classList.add("open");
    this.startCurrentBeat();
  }

  private startCurrentBeat(): void {
    this.stopTyping();
    const textEl = this.host.querySelector<HTMLElement>("#dialogue-text");
    const actionsEl = this.host.querySelector<HTMLElement>("#dialogue-actions");
    if (!textEl || !actionsEl) return;

    this.fullText = this.beats[this.beatIdx] ?? "";
    this.shownChars = 0;
    textEl.textContent = "";
    actionsEl.innerHTML = "";

    const isLastBeat = this.beatIdx >= this.beats.length - 1;
    if (!isLastBeat) {
      const nextBtn = document.createElement("button");
      nextBtn.className = "action-btn compact amber";
      nextBtn.textContent = `Next (${this.beatIdx + 1}/${this.beats.length}) ▸`;
      nextBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.beatIdx += 1;
        this.startCurrentBeat();
      });
      actionsEl.appendChild(nextBtn);
    } else {
      for (const act of this.finalActions) {
        const btn = document.createElement("button");
        const cls = act.variant === "amber" ? "amber" : act.variant === "soft" ? "soft" : "";
        btn.className = `action-btn compact ${cls}`.trim();
        btn.textContent = act.label;
        btn.addEventListener("click", () => {
          this.audio.playUiClick();
          act.onClick();
        });
        actionsEl.appendChild(btn);
      }
    }

    this.timer = window.setInterval(() => {
      this.shownChars = Math.min(this.fullText.length, this.shownChars + 2);
      textEl.textContent = this.fullText.slice(0, this.shownChars);
      if (this.shownChars % 6 === 0 && this.shownChars < this.fullText.length) {
        this.audio.playBlip(this.pitch);
      }
      if (this.shownChars >= this.fullText.length) {
        this.stopTyping();
      }
    }, 22);
  }

  close(): void {
    if (!this.isOpen) return;
    this.stopTyping();
    this.isOpen = false;
    this.host.classList.remove("open");
    this.onCloseCb?.();
  }

  private stopTyping(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
