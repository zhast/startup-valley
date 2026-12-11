import type { BubbleKind } from "./tycoonBubbles";

const MUTE_KEY = "sv_kamakura_audio_muted_v1";

/**
 * Zero-asset synthesized Web Audio soundscape for Kamakura Seaside Studio.
 * Generates gentle ocean surf, warm pentatonic chords, wooden UI taps,
 * Stardew-style character voice blips, Game Dev Tycoon bubble chimes,
 * critic card reveals, coin clinks, and cat purrs.
 */
export class StudioAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private muted = false;
  private unlocked = false;
  private ambientTimer: number | null = null;
  private chordStep = 0;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      this.muted = false;
    }
    const unlock = () => {
      this.unlock();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      window.localStorage.setItem(MUTE_KEY, mute ? "1" : "0");
    } catch {
      // ignore
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.42, this.ctx.currentTime, 0.08);
    }
    if (!mute) this.unlock();
  }

  unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this.unlocked = true;
      this.startOceanBed();
      this.startPentatonicLoop();
    } catch {
      // Headless or blocked audio context — fail silently
    }
  }

  private startOceanBed(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 4;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      // Warm pink-ish noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.35;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.13; // Slow Kamakura surf swell (~7.7s)
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 135;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      this.oceanGain = this.ctx.createGain();
      this.oceanGain.gain.value = 0.11;

      src.connect(filter);
      filter.connect(this.oceanGain);
      this.oceanGain.connect(this.masterGain);
      src.start();
      lfo.start();
    } catch {
      // ignore
    }
  }

  private startPentatonicLoop(): void {
    if (this.ambientTimer !== null) return;
    // Gentle Miyazaki/Stardew D-major pentatonic chords (D, E, F#, A, B)
    const motifs = [
      [293.66, 369.99, 440.0],   // Dmaj
      [329.63, 440.0, 493.88],   // Em7/A
      [246.94, 369.99, 440.0],   // Bm7
      [293.66, 329.63, 440.0],   // Dadd9
    ];
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
      const chord = motifs[this.chordStep++ % motifs.length];
      const now = this.ctx.currentTime;
      chord.forEach((freq, idx) => {
        this.softTone(freq, now + idx * 0.18, 1.8, 0.028, "triangle");
      });
    }, 5200);
  }

  private softTone(freq: number, start: number, dur: number, peak: number, type: OscillatorType = "sine"): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  playUiClick(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(520, now, 0.045, 0.09, "triangle");
    this.softTone(760, now + 0.015, 0.04, 0.05, "sine");
  }

  playDrawer(open: boolean): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(open ? 340 : 440, now, 0.08, 0.06, "triangle");
    this.softTone(open ? 480 : 310, now + 0.04, 0.09, 0.05, "sine");
  }

  playBlip(pitch = 380): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const jitter = (Math.random() - 0.5) * 28;
    this.softTone(pitch + jitter, now, 0.042, 0.055, "square");
  }

  playBubble(kind: BubbleKind): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (kind === "bug") {
      this.softTone(185, now, 0.14, 0.08, "sawtooth");
      this.softTone(155, now + 0.07, 0.14, 0.07, "sawtooth");
      return;
    }
    if (kind === "ship") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.softTone(f, now + i * 0.08, 0.35, 0.10, "triangle");
      });
      return;
    }
    const baseByKind: Record<string, number> = {
      design: 523.25,
      code: 587.33,
      art: 659.25,
      hype: 739.99,
      heart: 880.0,
    };
    const f = baseByKind[kind] ?? 587.33;
    this.softTone(f, now, 0.09, 0.065, "sine");
    this.softTone(f * 1.25, now + 0.045, 0.12, 0.055, "triangle");
  }

  playReviewCard(score: number): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = score >= 8 ? 587.33 : score >= 6 ? 493.88 : 349.23;
    this.softTone(base, now, 0.14, 0.09, "triangle");
    this.softTone(base * (score >= 8 ? 1.5 : 1.25), now + 0.09, 0.24, 0.09, "sine");
  }

  playCoin(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(987.77, now, 0.08, 0.08, "sine");
    this.softTone(1318.5, now + 0.06, 0.22, 0.085, "triangle");
  }

  playPurr(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(120, now, 0.28, 0.07, "triangle");
    this.softTone(740, now + 0.08, 0.16, 0.06, "sine");
    this.softTone(980, now + 0.16, 0.20, 0.06, "sine");
  }

  playTeaPour(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      this.softTone(f, now + i * 0.09, 0.25, 0.065, "sine");
    });
  }
}
