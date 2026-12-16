import type { StudioAudio } from "../engine/audio";
import { STAFF_THEME, staffName, staffPortrait, staffRole } from "./japaneseTheme";
import type { CutsceneBeat } from "./storyEngine";

export interface DialogueAction {
  label: string;
  title?: string;
  variant?: "primary" | "amber" | "soft";
  onClick: () => void;
}

export interface DialoguePayload {
  charId: string;
  text: string;
  beats?: string[];
  richBeats?: CutsceneBeat[];
  chapterBanner?: string;
  hearts: number;
  getHearts?: (charId: string) => number;
  heartGained?: boolean;
  milestoneLevel?: 2 | 4 | null;
  onBeatStart?: (beat: CutsceneBeat) => void;
  actions: DialogueAction[];
}

/**
 * Stardew Valley–inspired Multi-Speaker Cutscene Stage & Pixel Portrait Dialogue Box:
 * supports dynamic multi-character beat sequences (portrait, name, role, pitch,
 * friendship hearts, bouncing emote badge, and optional world camera focus / emotes).
 */
export class PortraitDialogueBox {
  private readonly host: HTMLElement;
  private readonly audio: StudioAudio;
  private fullText = "";
  private richBeats: CutsceneBeat[] = [];
  private beatIdx = 0;
  private finalActions: DialogueAction[] = [];
  private shownChars = 0;
  private timer: number | null = null;
  private pitch = 380;
  private opened = false;
  private onCloseCb?: () => void;
  private onBeatStartCb?: (beat: CutsceneBeat) => void;
  private getHeartsFn?: (charId: string) => number;
  private defaultHearts = 0;
  private lastFocused: HTMLElement | null = null;

  constructor(parent: HTMLElement, audio: StudioAudio, onClose?: () => void) {
    this.audio = audio;
    this.onCloseCb = onClose;
    this.host = document.createElement("div");
    this.host.className = "dialogue-backdrop";
    this.host.id = "portrait-dialogue";
    this.host.setAttribute("role", "dialog");
    this.host.setAttribute("aria-modal", "true");
    this.host.setAttribute("aria-label", "Character Dialogue");
    parent.appendChild(this.host);

    window.addEventListener("keydown", (e) => {
      if (!this.opened) return;
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        const active = document.activeElement as HTMLElement | null;
        // Let focused buttons handle their own Enter/Space click natively, except when typewriter is still typing
        if (this.shownChars < this.fullText.length) {
          e.preventDefault();
          const textEl = this.host.querySelector<HTMLElement>("#dialogue-text");
          this.stopTyping();
          this.shownChars = this.fullText.length;
          if (textEl) textEl.textContent = this.fullText;
          return;
        }
        if (active && this.host.contains(active) && active.tagName === "BUTTON") {
          return;
        }
        const nextBtn = this.host.querySelector<HTMLButtonElement>("#btn-dialogue-next");
        if (nextBtn) {
          e.preventDefault();
          nextBtn.click();
          return;
        }
        const actionBtns = this.host.querySelectorAll<HTMLButtonElement>("#dialogue-actions button");
        if (actionBtns.length === 1) {
          e.preventDefault();
          actionBtns[0].click();
        }
      }
    });
  }

  isOpen(): boolean {
    return this.opened;
  }

  open(payload: DialoguePayload): void {
    this.stopTyping();
    if (!this.opened && document.activeElement instanceof HTMLElement && !this.host.contains(document.activeElement)) {
      this.lastFocused = document.activeElement;
    }
    this.opened = true;
    this.defaultHearts = payload.hearts;
    this.getHeartsFn = payload.getHearts;
    this.onBeatStartCb = payload.onBeatStart;

    if (payload.richBeats && payload.richBeats.length > 0) {
      this.richBeats = payload.richBeats;
    } else if (payload.beats && payload.beats.length > 0) {
      this.richBeats = payload.beats.map((t) => ({ speakerId: payload.charId, text: t }));
    } else {
      this.richBeats = [{ speakerId: payload.charId, text: payload.text }];
    }

    this.beatIdx = 0;
    this.finalActions = payload.actions;

    const bannerPrefix = payload.chapterBanner && payload.chapterBanner.startsWith("🎁") ? "" : "📖 ";
    const badgeHtml = payload.chapterBanner
      ? `<span class="badge story-chapter-badge" id="dialogue-chapter-banner">${bannerPrefix}${payload.chapterBanner}</span>`
      : payload.milestoneLevel
      ? `<span class="badge amber" id="dialogue-chapter-banner">★ ${payload.milestoneLevel}-Heart Story Event!</span>`
      : payload.heartGained
      ? `<span class="badge great" id="dialogue-chapter-banner">♥ Friendship grew!</span>`
      : `<span></span>`;

    this.host.innerHTML = `
      <div class="dialogue-box">
        <div class="dialogue-portrait-col">
          <div class="dialogue-portrait-wrap">
            <div class="dialogue-portrait-frame" id="dialogue-portrait-frame"><img id="dialogue-portrait-img" src="" alt="" /></div>
            <div class="dialogue-emote-badge" id="dialogue-emote" style="display:none"></div>
          </div>
          <div class="dialogue-char-name" id="dialogue-char-name"></div>
          <div class="dialogue-char-role" id="dialogue-char-role"></div>
          <div class="hearts-row" id="dialogue-hearts" title="Friendship Hearts"></div>
        </div>
        <div class="dialogue-main">
          <div class="dialogue-top-row">
            <div class="dialogue-text" id="dialogue-text"></div>
            <button class="drawer-close" id="dialogue-close" style="color:#57331e" aria-label="Close">×</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            ${badgeHtml}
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

  private renderSpeakerForBeat(beat: CutsceneBeat): void {
    const imgEl = this.host.querySelector<HTMLImageElement>("#dialogue-portrait-img");
    const frameEl = this.host.querySelector<HTMLElement>("#dialogue-portrait-frame");
    const nameEl = this.host.querySelector<HTMLElement>("#dialogue-char-name");
    const roleEl = this.host.querySelector<HTMLElement>("#dialogue-char-role");
    const heartsEl = this.host.querySelector<HTMLElement>("#dialogue-hearts");
    const emoteEl = this.host.querySelector<HTMLElement>("#dialogue-emote");

    const charId = beat.speakerId;
    const name = beat.speakerName ?? staffName(charId);
    const role = beat.speakerRole ?? staffRole(charId);
    const portrait = staffPortrait(charId);
    this.pitch = STAFF_THEME[charId]?.pitch ?? 380;

    if (imgEl) {
      imgEl.src = portrait;
      imgEl.alt = name;
    }
    if (frameEl) {
      frameEl.classList.toggle("portrait-crest", charId === "takeda");
    }
    if (nameEl) nameEl.textContent = name;
    if (roleEl) roleEl.textContent = role;

    if (heartsEl) {
      if (charId === "founder" || charId === "takeda") {
        heartsEl.textContent = charId === "takeda" ? "✦ SEALED ✦" : "★ CAPTAIN";
        heartsEl.style.color = charId === "takeda" ? "#9c2626" : "#8a5a18";
      } else {
        const hCount = this.getHeartsFn ? this.getHeartsFn(charId) : this.defaultHearts;
        heartsEl.textContent = "♥".repeat(hCount) + "♡".repeat(Math.max(0, 5 - hCount));
        heartsEl.style.color = "";
      }
    }

    if (emoteEl) {
      if (beat.emote) {
        emoteEl.textContent = beat.emote;
        emoteEl.style.display = "flex";
        emoteEl.classList.remove("pop");
        void emoteEl.offsetWidth;
        emoteEl.classList.add("pop");
      } else {
        emoteEl.style.display = "none";
      }
    }
  }

  private startCurrentBeat(): void {
    this.stopTyping();
    const textEl = this.host.querySelector<HTMLElement>("#dialogue-text");
    const actionsEl = this.host.querySelector<HTMLElement>("#dialogue-actions");
    if (!textEl || !actionsEl) return;

    const beat = this.richBeats[this.beatIdx] ?? { speakerId: "founder", text: "" };
    this.renderSpeakerForBeat(beat);
    this.onBeatStartCb?.(beat);

    this.fullText = beat.text;
    this.shownChars = 0;
    textEl.textContent = "";
    actionsEl.innerHTML = "";

    const isLastBeat = this.beatIdx >= this.richBeats.length - 1;
    if (!isLastBeat) {
      const nextBtn = document.createElement("button");
      nextBtn.className = "action-btn compact amber";
      nextBtn.id = "btn-dialogue-next";
      nextBtn.textContent = `Next (${this.beatIdx + 1}/${this.richBeats.length}) ▸`;
      nextBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.beatIdx += 1;
        this.startCurrentBeat();
      });
      actionsEl.appendChild(nextBtn);
      nextBtn.focus({ preventScroll: true });
    } else {
      for (const act of this.finalActions) {
        const btn = document.createElement("button");
        const cls = act.variant === "amber" ? "amber" : act.variant === "soft" ? "soft" : "";
        btn.className = `action-btn compact ${cls}`.trim();
        btn.textContent = act.label;
        if (act.title) btn.title = act.title;
        btn.addEventListener("click", () => {
          this.audio.playUiClick();
          act.onClick();
        });
        actionsEl.appendChild(btn);
      }
      const firstBtn = actionsEl.querySelector<HTMLButtonElement>("button");
      firstBtn?.focus({ preventScroll: true });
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
    if (!this.opened) return;
    this.stopTyping();
    this.opened = false;
    this.host.classList.remove("open");
    const restore = this.lastFocused;
    const restoreId = restore?.id || "";
    this.lastFocused = null;
    this.onCloseCb?.();
    const target = restore && restore.isConnected ? restore : restoreId ? document.getElementById(restoreId) : null;
    if (target instanceof HTMLElement && target.isConnected) {
      target.focus({ preventScroll: true });
    }
  }

  private stopTyping(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
