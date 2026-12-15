import type { BubbleKind } from "./tycoonBubbles";
import type { LightingMood, SceneId, WeatherKind } from "./types";

const MUTE_KEY = "sv_kamakura_audio_muted_v1";

/**
 * Zero-asset synthesized Web Audio soundscape for Kamakura Seaside Studio & Town.
 * Supports distinct per-scene ambient motifs (Studio, Coastal Lane, Shrine Hill, Expo Pier),
 * cross-faded procedural rain-on-wooden-eaves ambience, wooden UI clicks, character blips,
 * Game Dev Tycoon bubble chimes, critic flips, coin clinks, shrine bell gong, koi plop,
 * photo shutter, tea pours, and Mikan cat purrs.
 */
export class StudioAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private muted = false;
  private unlocked = false;
  private ambientTimer: number | null = null;
  private chordStep = 0;
  private scene: SceneId = "studio";
  private mood: LightingMood = "morning";
  private weather: WeatherKind = "breeze";
  private raining = false;
  private lastGullAt = 0;
  private crtLoopTimer: number | null = null;
  private crtStep = 0;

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

  setScene(scene: SceneId): void {
    this.scene = scene;
    this.chordStep = 0;
  }

  setRaining(isRain: boolean): void {
    this.raining = isRain;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(isRain ? 0.095 : 0.0001, this.ctx.currentTime, 0.6);
    }
  }

  setAmbientContext(mood: LightingMood, weather: WeatherKind): void {
    this.mood = mood;
    this.weather = weather;
  }

  /** Synchronizes subtle pine/bamboo coastal wind-rustle audio to LivingWorldFilter gust strength (0..1). */
  setWindGust(gust: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter || this.muted) return;
    const clamped = Math.max(0, Math.min(1, gust));
    const now = this.ctx.currentTime;
    const targetGain = 0.006 + clamped * (this.raining ? 0.048 : 0.032);
    const targetFreq = 520 + clamped * 680;
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.25);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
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
      this.startOceanAndRainBeds();
      this.startSceneMotifLoop();
    } catch {
      // Headless or blocked audio context
    }
  }

  private startOceanAndRainBeds(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 4;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.35;
      }

      // 1. Ocean surf bed (lowpass with slow tidal LFO)
      const oceanSrc = this.ctx.createBufferSource();
      oceanSrc.buffer = buffer;
      oceanSrc.loop = true;
      const oceanFilter = this.ctx.createBiquadFilter();
      oceanFilter.type = "lowpass";
      oceanFilter.frequency.value = 340;
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.13;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 135;
      lfo.connect(lfoGain);
      lfoGain.connect(oceanFilter.frequency);
      this.oceanGain = this.ctx.createGain();
      this.oceanGain.gain.value = 0.10;
      oceanSrc.connect(oceanFilter);
      oceanFilter.connect(this.oceanGain);
      this.oceanGain.connect(this.masterGain);
      oceanSrc.start();
      lfo.start();

      // 2. Cozy rain-on-wooden-eaves bed (bandpass noise cross-faded when raining)
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1450;
      rainFilter.Q.value = 0.7;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = this.raining ? 0.095 : 0.0001;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();

      // 3. Coastal wind-rustle swell bed (bandpass noise modulated by LivingWorldFilter windGust!)
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = buffer;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = "bandpass";
      this.windFilter.frequency.value = 680;
      this.windFilter.Q.value = 1.4;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.012;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();
    } catch {
      // ignore
    }
  }

  private startSceneMotifLoop(): void {
    if (this.ambientTimer !== null) return;
    const motifsByScene: Record<SceneId, { chords: number[][]; wave: OscillatorType; gap: number; dur: number; vol: number }> = {
      studio: {
        // Warm D-major pentatonic Rhodes
        chords: [[293.66, 369.99, 440.0], [329.63, 440.0, 493.88], [246.94, 369.99, 440.0], [293.66, 329.63, 440.0]],
        wave: "triangle",
        gap: 0.18,
        dur: 1.8,
        vol: 0.026,
      },
      town: {
        // Breezy koto-like pentatonic plucks
        chords: [[392.0, 440.0, 587.33], [329.63, 493.88, 659.25], [293.66, 440.0, 587.33], [392.0, 493.88, 783.99]],
        wave: "triangle",
        gap: 0.14,
        dur: 0.75,
        vol: 0.024,
      },
      shrine: {
        // Serene bamboo wind chime + airy flute tone (hirajoshi-inspired)
        chords: [[440.0, 659.25, 880.0], [392.0, 587.33, 783.99], [329.63, 493.88, 659.25], [440.0, 587.33, 987.77]],
        wave: "sine",
        gap: 0.34,
        dur: 2.2,
        vol: 0.021,
      },
      expo: {
        // Cheerful cozy 16-bit festival arpeggio
        chords: [[523.25, 659.25, 783.99, 1046.5], [440.0, 587.33, 659.25, 880.0], [392.0, 493.88, 587.33, 783.99], [523.25, 659.25, 783.99, 987.77]],
        wave: "square",
        gap: 0.11,
        dur: 0.35,
        vol: 0.014,
      },
    };

    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
      const spec = motifsByScene[this.scene] ?? motifsByScene.studio;
      const chord = spec.chords[this.chordStep++ % spec.chords.length];
      const now = this.ctx.currentTime;
      chord.forEach((freq, idx) => {
        this.softTone(freq, now + idx * spec.gap, spec.dur, spec.vol, spec.wave);
      });

      // Occasional gentle distant seagull call on sunny/breezy mornings
      const nowMs = Date.now();
      if (
        this.weather !== "rain" &&
        this.mood === "morning" &&
        this.chordStep % 3 === 1 &&
        nowMs - this.lastGullAt > 14000
      ) {
        this.lastGullAt = nowMs;
        this.playDistantSeagull(now + 1.35);
      }
    }, 5200);
  }

  private playDistantSeagull(start: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1420, start);
    osc.frequency.exponentialRampToValueAtTime(1780, start + 0.09);
    osc.frequency.exponentialRampToValueAtTime(1180, start + 0.36);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.015, start + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 0.45);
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

  playShrineBell(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Resonant cedar-and-brass shrine suzu bell gong
    this.softTone(293.66, now, 1.4, 0.12, "sine");
    this.softTone(587.33, now + 0.02, 1.1, 0.07, "triangle");
    this.softTone(880.0, now + 0.04, 0.85, 0.045, "sine");
    this.softTone(1318.5, now + 0.06, 0.55, 0.03, "sine");
  }

  playKoiPlop(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(310, now, 0.08, 0.075, "sine");
    this.softTone(620, now + 0.05, 0.14, 0.06, "sine");
  }

  playShutter(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(1200, now, 0.03, 0.08, "square");
    this.softTone(680, now + 0.035, 0.04, 0.06, "triangle");
  }

  /** Cozy harbor firework launch pop + sparkling pentatonic crackle for Chapter 5 Festival Finale! */
  playFireworkPop(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(145, now, 0.14, 0.08, "triangle");
    this.softTone(92, now + 0.02, 0.16, 0.06, "sine");
    const sparkles = [1046.5, 1318.5, 1568.0, 1760.0];
    sparkles.forEach((f, idx) => {
      this.softTone(f + (Math.random() - 0.5) * 60, now + 0.05 + idx * 0.045, 0.12, 0.035, "sine");
    });
  }

  /** Ascending pixel pop for desk bug-swat mini-juice! */
  playBugSplat(comboIndex = 0): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = 440 * Math.pow(1.18, Math.min(4, comboIndex));
    this.softTone(base, now, 0.065, 0.085, "square");
    this.softTone(base * 1.45, now + 0.04, 0.10, 0.07, "triangle");
  }

  /** Crisp 8-bit retro jump / action bleep for the playable CRT preview! */
  playRetroJump(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Bright 8-bit coin / combo chime for the playable CRT preview! */
  playRetroCoin(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.softTone(987.77, now, 0.055, 0.065, "square");
    this.softTone(1318.51, now + 0.055, 0.16, 0.065, "square");
  }

  /** Lightweight synthesized 8-bit chiptune loop tailored to the game's Theme while playing on the CRT! */
  startCrtChiptune(topicId: string): void {
    this.stopCrtChiptune();
    this.unlock();
    const melodies: Record<string, number[]> = {
      gaming:         [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 783.99],
      fitness:        [587.33, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25, 739.99],
      cooking:        [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0],
      trading:        [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 659.25, 587.33],
      crypto:         [440.0, 523.25, 659.25, 523.25, 493.88, 659.25, 783.99, 659.25],
      study_notes:    [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 493.88, 587.33],
      reselling:      [493.88, 587.33, 739.99, 587.33, 659.25, 783.99, 880.0, 739.99],
      sneakers:       [392.0, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33],
      dating:         [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25],
      sports_betting: [392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63],
    };
    const notes = melodies[topicId] ?? melodies.gaming;
    this.crtStep = 0;
    this.crtLoopTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const note = notes[this.crtStep % notes.length];
      this.softTone(note, now, 0.14, 0.032, "square");
      if (this.crtStep % 2 === 0) {
        this.softTone(note * 0.5, now, 0.18, 0.03, "triangle");
      }
      this.crtStep++;
    }, 210);
  }

  stopCrtChiptune(): void {
    if (this.crtLoopTimer !== null) {
      window.clearInterval(this.crtLoopTimer);
      this.crtLoopTimer = null;
    }
  }

  /** Warm celebratory fanfare for Career Milestones & Golden Cartridge Awards! */
  playMilestoneFanfare(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.softTone(f, now + i * 0.075, 0.34, 0.085, i === notes.length - 1 ? "triangle" : "sine");
    });
  }

  /** Soft snare-style suspense roll for Golden Cartridge Awards Ceremony! */
  playAwardDrumroll(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 10; i++) {
      this.softTone(165 + i * 14, now + i * 0.07, 0.05, 0.04 + i * 0.004, "triangle");
    }
  }
}
