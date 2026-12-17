import type { BubbleKind } from "./tycoonBubbles";
import type { LightingMood, SceneId, WeatherKind } from "./types";

const MUTE_KEY = "sv_kamakura_audio_muted_v1";
const MUSIC_KEY = "sv_kamakura_music_on_v1";
const SFX_KEY = "sv_kamakura_sfx_on_v1";
const TRACK_KEY = "sv_kamakura_jukebox_track_v1";
const VOLUME_KEY = "sv_kamakura_volume_v1";

export type JukeboxTrackId = "auto" | "studio" | "town" | "shrine" | "expo" | "lofi_rain" | "midnight_boss";

export interface JukeboxTrackMeta {
  id: JukeboxTrackId;
  title: string;
  subtitle: string;
  icon: string;
  bpm: number;
}

export const JUKEBOX_TRACKS: JukeboxTrackMeta[] = [
  { id: "auto",          title: "Auto by Scene",            subtitle: "Follows Studio, Town, Shrine & Expo",      icon: "🌊", bpm: 84 },
  { id: "studio",        title: "Kamakura Morning Rhodes",  subtitle: "Warm D-major pentatonic studio keys",      icon: "🏠", bpm: 82 },
  { id: "town",          title: "Coastal Lane Koto",        subtitle: "Breezy pentatonic afternoon plucks",       icon: "🏮", bpm: 92 },
  { id: "shrine",        title: "Bamboo Hill Wind Flute",   subtitle: "Airy hirajoshi shrine chimes & breeze",    icon: "⛩", bpm: 68 },
  { id: "expo",          title: "Enoshima Pier 16-Bit",     subtitle: "Festival harbor lantern arpeggio",         icon: "🎪", bpm: 112 },
  { id: "lofi_rain",     title: "Rainy Shoji Lo-Fi",        subtitle: "Slow minor-7th Rhodes & soft eaves rain",  icon: "🌧", bpm: 72 },
  { id: "midnight_boss", title: "Midnight Pixel Boss",      subtitle: "Ren's upbeat 16-bit tracker synth groove", icon: "⚡", bpm: 132 },
];

export interface SceneAmbienceMix {
  oceanGain: number;
  oceanFilterHz: number;
  rainGain: number;
  windGain: number;
  windFilterHz: number;
}

/**
 * Computes deterministic indoor vs. outdoor procedural bed targets for the existing
 * ocean, rain, and coastal wind beds. Silences all three beds when music/ambience is off.
 */
export function computeSceneAmbienceMix(
  scene: SceneId,
  opts: {
    musicEnabled: boolean;
    raining: boolean;
    effectiveTrackId: Exclude<JukeboxTrackId, "auto">;
    windGust: number;
  },
): SceneAmbienceMix {
  const gust = Math.max(0, Math.min(1, Number.isFinite(opts.windGust) ? opts.windGust : 0.25));
  const indoors = scene === "studio";
  const hilltop = scene === "shrine";
  const oceanFilterHz = indoors ? 260 : hilltop ? 320 : 460;
  const windFilterHz = indoors ? 460 + gust * 420 : 640 + gust * 740;
  if (!opts.musicEnabled) {
    return {
      oceanGain: 0.0001,
      oceanFilterHz,
      rainGain: 0.0001,
      windGain: 0.0001,
      windFilterHz,
    };
  }
  const rainActive = opts.raining || opts.effectiveTrackId === "lofi_rain";
  const oceanGain = indoors ? 0.068 : hilltop ? 0.078 : 0.125;
  const rainGain = rainActive ? (indoors ? 0.095 : 0.11) : 0.0001;
  const windGain = indoors
    ? 0.003 + gust * (opts.raining ? 0.022 : 0.014)
    : 0.01 + gust * (opts.raining ? 0.056 : 0.042);
  return { oceanGain, oceanFilterHz, rainGain, windGain, windFilterHz };
}

/**
 * Zero-asset synthesized Web Audio soundscape for Kamakura Seaside Studio & Town.
 * Supports 6 selectable Ren's Coastal Jukebox tracks (+ Auto by Scene), separate Music/SFX toggles,
 * cross-faded procedural rain-on-wooden-eaves ambience, wooden UI clicks, character blips,
 * Game Dev Tycoon bubble chimes, critic flips, coin clinks, shrine bell gong, koi plop,
 * photo shutter, tea pours, and Mikan cat purrs.
 */
export class StudioAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private motifGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private masterVolume = 0.85;
  private jukeboxTrack: JukeboxTrackId = "auto";
  private unlocked = false;
  private ambientTimer: number | null = null;
  private sceneIntroTimer: number | null = null;
  private chordStep = 0;
  private scene: SceneId = "studio";
  private mood: LightingMood = "morning";
  private weather: WeatherKind = "breeze";
  private raining = false;
  private lastWindGust = 0.25;
  private lastGullAt = 0;
  private crtLoopTimer: number | null = null;
  private crtStep = 0;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
      const m = window.localStorage.getItem(MUSIC_KEY);
      if (m !== null) this.musicEnabled = m !== "0";
      const s = window.localStorage.getItem(SFX_KEY);
      if (s !== null) this.sfxEnabled = s !== "0";
      const tr = window.localStorage.getItem(TRACK_KEY) as JukeboxTrackId | null;
      if (tr && JUKEBOX_TRACKS.some((t) => t.id === tr)) this.jukeboxTrack = tr;
      const volRaw = window.localStorage.getItem(VOLUME_KEY);
      if (volRaw !== null) {
        const parsed = Number(volRaw);
        if (Number.isFinite(parsed)) this.masterVolume = Math.max(0, Math.min(1, parsed));
      }
    } catch {
      this.muted = false;
    }
    const handleGesture = () => {
      if (this.muted) return;
      this.unlock();
    };
    const handleVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden && !this.muted && this.unlocked && this.ctx?.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", handleGesture, { passive: true });
    window.addEventListener("keydown", handleGesture, { passive: true });
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibility);
    }
  }

  private canPlaySfx(): boolean {
    return !this.muted && this.sfxEnabled && Boolean(this.ctx && this.masterGain);
  }

  isMuted(): boolean {
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  getMasterVolume(): number {
    return this.masterVolume;
  }

  /** Sets master output volume (0..1), persists as a global user preference, and updates gain live. */
  setMasterVolume(vol: number): number {
    const clamped = Number.isFinite(vol) ? Math.max(0, Math.min(1, Math.round(vol * 100) / 100)) : 0.85;
    this.masterVolume = clamped;
    try {
      window.localStorage.setItem(VOLUME_KEY, String(clamped));
    } catch {
      // ignore
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.48 * this.masterVolume, this.ctx.currentTime, 0.06);
    }
    return clamped;
  }

  getJukeboxTrack(): JukeboxTrackId {
    return this.jukeboxTrack;
  }

  getEffectiveTrackId(): Exclude<JukeboxTrackId, "auto"> {
    return this.jukeboxTrack === "auto" ? this.scene : this.jukeboxTrack;
  }

  getEffectiveTrackMeta(): JukeboxTrackMeta {
    const id = this.getEffectiveTrackId();
    return JUKEBOX_TRACKS.find((t) => t.id === id) ?? JUKEBOX_TRACKS[1];
  }

  setMusicEnabled(on: boolean): void {
    this.musicEnabled = on;
    try {
      window.localStorage.setItem(MUSIC_KEY, on ? "1" : "0");
    } catch {
      // ignore
    }
    this.syncAmbienceGains();
    if (on && !this.muted) {
      this.unlock(false);
      this.restartMotifLoop(false);
      this.playCurrentTrackPhrase();
    } else if (!on) {
      this.clearSceneIntroTimer();
    }
  }

  setSfxEnabled(on: boolean): void {
    this.sfxEnabled = on;
    try {
      window.localStorage.setItem(SFX_KEY, on ? "1" : "0");
    } catch {
      // ignore
    }
  }

  setJukeboxTrack(id: JukeboxTrackId): void {
    if (!JUKEBOX_TRACKS.some((t) => t.id === id)) return;
    this.jukeboxTrack = id;
    this.chordStep = 0;
    try {
      window.localStorage.setItem(TRACK_KEY, id);
    } catch {
      // ignore
    }
    this.syncAmbienceGains();
    if (!this.muted && this.musicEnabled) {
      this.unlock(false);
      this.restartMotifLoop(false);
      this.playCurrentTrackPhrase();
    } else {
      this.restartMotifLoop(false);
    }
  }

  /** Returns 8 normalized (0..1) equalizer bar heights synced to the active track BPM. */
  getEqLevels(timeSec: number): number[] {
    const active = !this.muted && this.musicEnabled;
    const meta = this.getEffectiveTrackMeta();
    const beatHz = meta.bpm / 60;
    const energy = meta.id === "midnight_boss" ? 1.0 : meta.id === "expo" ? 0.92 : meta.id === "lofi_rain" ? 0.68 : 0.78;
    const levels: number[] = [];
    for (let i = 0; i < 8; i++) {
      if (!active) {
        levels.push(0.08 + 0.03 * Math.sin(timeSec * 1.5 + i));
        continue;
      }
      const phase = timeSec * beatHz * Math.PI * (0.7 + (i % 3) * 0.25) + i * 0.85;
      const pulse = 0.5 + 0.5 * Math.sin(phase);
      const sub = 0.5 + 0.5 * Math.cos(timeSec * beatHz * 1.6 - i * 0.55);
      const envelope = i <= 1 || i >= 6 ? 0.82 : 1.0;
      const val = Math.max(0.14, Math.min(1.0, (0.22 + pulse * 0.55 + sub * 0.25) * energy * envelope));
      levels.push(val);
    }
    return levels;
  }

  private syncAmbienceGains(timeConstant = 0.35): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const mix = computeSceneAmbienceMix(this.scene, {
      musicEnabled: this.musicEnabled,
      raining: this.raining,
      effectiveTrackId: this.getEffectiveTrackId(),
      windGust: this.lastWindGust,
    });
    if (this.oceanGain) {
      this.oceanGain.gain.setTargetAtTime(mix.oceanGain, now, timeConstant);
    }
    if (this.oceanFilter) {
      this.oceanFilter.frequency.setTargetAtTime(mix.oceanFilterHz, now, timeConstant);
    }
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(mix.rainGain, now, Math.max(timeConstant, 0.35));
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(mix.windGain, now, timeConstant);
    }
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(mix.windFilterHz, now, timeConstant);
    }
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
    if (mute) {
      this.clearSceneIntroTimer();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.48 * this.masterVolume, this.ctx.currentTime, 0.08);
    }
    if (!mute) {
      const wasUnlocked = this.unlocked;
      this.unlock(true);
      if (wasUnlocked) {
        this.syncAmbienceGains(0.2);
        if (this.ambientTimer === null && this.sceneIntroTimer === null) {
          this.startSceneMotifLoop(true);
        }
      }
    }
  }

  setScene(scene: SceneId): void {
    const changed = this.scene !== scene;
    this.scene = scene;
    if (!this.muted && this.unlocked && this.ctx?.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    this.syncAmbienceGains(0.35);
    if (!changed) return;
    if (this.jukeboxTrack === "auto") {
      this.chordStep = 0;
      if (this.motifGain && this.ctx && !this.muted && this.musicEnabled) {
        // Smoothly soften any lingering tail from the previous scene before introducing the new motif
        const now = this.ctx.currentTime;
        this.motifGain.gain.cancelScheduledValues(now);
        this.motifGain.gain.setTargetAtTime(0.08, now, 0.09);
        this.motifGain.gain.setTargetAtTime(1.0, now + 0.32, 0.08);
      }
      this.restartMotifLoop(true);
    }
  }

  setRaining(isRain: boolean): void {
    this.raining = isRain;
    this.syncAmbienceGains();
  }

  setAmbientContext(mood: LightingMood, weather: WeatherKind): void {
    this.mood = mood;
    this.weather = weather;
  }

  /** Synchronizes subtle pine/bamboo coastal wind-rustle audio to LivingWorldFilter gust strength (0..1). */
  setWindGust(gust: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(gust) ? gust : 0.25));
    this.lastWindGust = clamped;
    if (!this.ctx || !this.windGain || !this.windFilter || this.muted || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const mix = computeSceneAmbienceMix(this.scene, {
      musicEnabled: this.musicEnabled,
      raining: this.raining,
      effectiveTrackId: this.getEffectiveTrackId(),
      windGust: clamped,
    });
    this.windGain.gain.setTargetAtTime(mix.windGain, now, 0.25);
    this.windFilter.frequency.setTargetAtTime(mix.windFilterHz, now, 0.25);
  }

  unlock(scheduleIntro = true): void {
    if (this.muted) return;
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.48 * this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
      this.motifGain = this.ctx.createGain();
      this.motifGain.gain.value = 1.0;
      this.motifGain.connect(this.masterGain);
      this.ctx.addEventListener?.("statechange", () => {
        if (this.ctx?.state === "running") {
          this.syncAmbienceGains(0.2);
        }
      });
      this.unlocked = true;
      this.startOceanAndRainBeds();
      this.startSceneMotifLoop(scheduleIntro);
    } catch {
      // Headless or blocked audio context
    }
  }

  private startOceanAndRainBeds(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const mix = computeSceneAmbienceMix(this.scene, {
        musicEnabled: this.musicEnabled,
        raining: this.raining,
        effectiveTrackId: this.getEffectiveTrackId(),
        windGust: this.lastWindGust,
      });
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

      // 1. Ocean surf bed (lowpass with slow tidal LFO, filtered warmer indoors vs. brighter outdoors)
      const oceanSrc = this.ctx.createBufferSource();
      oceanSrc.buffer = buffer;
      oceanSrc.loop = true;
      this.oceanFilter = this.ctx.createBiquadFilter();
      this.oceanFilter.type = "lowpass";
      this.oceanFilter.frequency.value = mix.oceanFilterHz;
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.13;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(this.oceanFilter.frequency);
      this.oceanGain = this.ctx.createGain();
      this.oceanGain.gain.value = mix.oceanGain;
      oceanSrc.connect(this.oceanFilter);
      this.oceanFilter.connect(this.oceanGain);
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
      this.rainGain.gain.value = mix.rainGain;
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
      this.windFilter.frequency.value = mix.windFilterHz;
      this.windFilter.Q.value = 1.4;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = mix.windGain;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();
    } catch {
      // ignore
    }
  }

  private clearSceneIntroTimer(): void {
    if (this.sceneIntroTimer !== null) {
      window.clearTimeout(this.sceneIntroTimer);
      this.sceneIntroTimer = null;
    }
  }

  private restartMotifLoop(scheduleIntro = false): void {
    this.clearSceneIntroTimer();
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.unlocked) this.startSceneMotifLoop(scheduleIntro);
  }

  private playCurrentTrackPhrase(): void {
    if (this.muted || !this.musicEnabled || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
    const trackId = this.getEffectiveTrackId();
    const motifs: Record<
      Exclude<JukeboxTrackId, "auto">,
      { chords: number[][]; wave: OscillatorType; gap: number; dur: number; vol: number; bass?: number[] }
    > = {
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
      lofi_rain: {
        // Cozy slow-tempo minor-7th Rhodes (Am7 -> Fmaj7 -> Dm7 -> Em7)
        chords: [
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [146.83, 220.0, 261.63, 349.23],
          [164.81, 246.94, 293.66, 392.0],
        ],
        wave: "sine",
        gap: 0.24,
        dur: 2.6,
        vol: 0.025,
      },
      midnight_boss: {
        // Ren's upbeat 16-bit chiptune groove with triangle bass
        chords: [
          [440.0, 523.25, 659.25, 880.0, 659.25, 523.25],
          [349.23, 440.0, 523.25, 698.46, 523.25, 440.0],
          [392.0, 493.88, 587.33, 783.99, 587.33, 493.88],
          [329.63, 392.0, 493.88, 659.25, 587.33, 493.88],
        ],
        bass: [110.0, 87.31, 98.0, 82.41],
        wave: "square",
        gap: 0.125,
        dur: 0.18,
        vol: 0.016,
      },
    };

    const spec = motifs[trackId] ?? motifs.studio;
    const idxStep = this.chordStep++;
    const chord = spec.chords[idxStep % spec.chords.length];
    const now = this.ctx.currentTime;
    const bus = this.motifGain ?? this.masterGain;
    chord.forEach((freq, idx) => {
      this.softTone(freq, now + idx * spec.gap, spec.dur, spec.vol, spec.wave, bus);
    });
    if (spec.bass) {
      const bassNote = spec.bass[idxStep % spec.bass.length];
      this.softTone(bassNote, now, 0.36, 0.032, "triangle", bus);
      this.softTone(bassNote * 1.5, now + 0.42, 0.28, 0.026, "triangle", bus);
    }

    // Occasional gentle distant seagull call on sunny/breezy mornings
    const nowMs = Date.now();
    if (
      this.weather !== "rain" &&
      this.mood === "morning" &&
      trackId !== "lofi_rain" &&
      trackId !== "midnight_boss" &&
      this.chordStep % 3 === 1 &&
      nowMs - this.lastGullAt > 14000
    ) {
      this.lastGullAt = nowMs;
      this.playDistantSeagull(now + 1.35);
    }
  }

  private startSceneMotifLoop(scheduleIntro = false): void {
    if (this.ambientTimer !== null) return;
    const trackId = this.getEffectiveTrackId();
    const intervalMs = trackId === "midnight_boss" ? 1900 : trackId === "lofi_rain" ? 5600 : 5200;
    const beginInterval = () => {
      if (this.ambientTimer !== null) return;
      this.ambientTimer = window.setInterval(() => {
        this.playCurrentTrackPhrase();
      }, intervalMs);
    };
    if (scheduleIntro) {
      this.clearSceneIntroTimer();
      this.sceneIntroTimer = window.setTimeout(() => {
        this.sceneIntroTimer = null;
        this.playCurrentTrackPhrase();
        beginInterval();
      }, 420);
      return;
    }
    beginInterval();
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

  private softTone(
    freq: number,
    start: number,
    dur: number,
    peak: number,
    type: OscillatorType = "sine",
    destNode?: AudioNode | null,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(destNode ?? this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  playUiClick(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(520, now, 0.045, 0.09, "triangle");
    this.softTone(760, now + 0.015, 0.04, 0.05, "sine");
  }

  playDrawer(open: boolean): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(open ? 340 : 440, now, 0.08, 0.06, "triangle");
    this.softTone(open ? 480 : 310, now + 0.04, 0.09, 0.05, "sine");
  }

  playBlip(pitch = 380): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const jitter = (Math.random() - 0.5) * 28;
    this.softTone(pitch + jitter, now, 0.042, 0.055, "square");
  }

  playBubble(kind: BubbleKind): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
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
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const base = score >= 8 ? 587.33 : score >= 6 ? 493.88 : 349.23;
    this.softTone(base, now, 0.14, 0.09, "triangle");
    this.softTone(base * (score >= 8 ? 1.5 : 1.25), now + 0.09, 0.24, 0.09, "sine");
  }

  playCoin(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(987.77, now, 0.08, 0.08, "sine");
    this.softTone(1318.5, now + 0.06, 0.22, 0.085, "triangle");
  }

  playPurr(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(120, now, 0.28, 0.07, "triangle");
    this.softTone(740, now + 0.08, 0.16, 0.06, "sine");
    this.softTone(980, now + 0.16, 0.20, 0.06, "sine");
  }

  /** Playful ascending kitty trill ("Mrrp!") + soft feather-swish for Mikan's Feather-Toy Pounce! */
  playCatPlayChirp(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(135, now, 0.22, 0.055, "triangle");
    this.softTone(660, now + 0.03, 0.09, 0.065, "sine");
    this.softTone(880, now + 0.09, 0.11, 0.07, "sine");
    this.softTone(1174.66, now + 0.16, 0.15, 0.065, "triangle");
  }

  playTeaPour(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      this.softTone(f, now + i * 0.09, 0.25, 0.065, "sine");
    });
  }

  playShrineBell(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    // Resonant cedar-and-brass shrine suzu bell gong
    this.softTone(293.66, now, 1.4, 0.12, "sine");
    this.softTone(587.33, now + 0.02, 1.1, 0.07, "triangle");
    this.softTone(880.0, now + 0.04, 0.85, 0.045, "sine");
    this.softTone(1318.5, now + 0.06, 0.55, 0.03, "sine");
  }

  playKoiPlop(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(310, now, 0.08, 0.075, "sine");
    this.softTone(620, now + 0.05, 0.14, 0.06, "sine");
  }

  playShutter(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(1200, now, 0.03, 0.08, "square");
    this.softTone(680, now + 0.035, 0.04, 0.06, "triangle");
  }

  /** Cozy harbor firework launch pop + sparkling pentatonic crackle for Chapter 5 Festival Finale! */
  playFireworkPop(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(145, now, 0.14, 0.08, "triangle");
    this.softTone(92, now + 0.02, 0.16, 0.06, "sine");
    const sparkles = [1046.5, 1318.5, 1568.0, 1760.0];
    sparkles.forEach((f, idx) => {
      this.softTone(f + (Math.random() - 0.5) * 60, now + 0.05 + idx * 0.045, 0.12, 0.035, "sine");
    });
  }

  /** Ascending pixel pop for desk bug-swat mini-juice! */
  playBugSplat(comboIndex = 0): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const base = 440 * Math.pow(1.18, Math.min(4, comboIndex));
    this.softTone(base, now, 0.065, 0.085, "square");
    this.softTone(base * 1.45, now + 0.04, 0.10, 0.07, "triangle");
  }

  /** Crisp 8-bit retro jump / action bleep for the playable CRT preview! */
  playRetroJump(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Bright 8-bit coin / combo chime for the playable CRT preview! */
  playRetroCoin(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(987.77, now, 0.055, 0.065, "square");
    this.softTone(1318.51, now + 0.055, 0.16, 0.065, "square");
  }

  /** Soft bamboo-chasen-in-ceramic-bowl whisk swish for Haru's Veranda Matcha Ritual! */
  playWhiskSwish(perfect = false): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(perfect ? 420 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(perfect ? 880 : 540, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.18);
    if (perfect) {
      this.softTone(1046.5, now + 0.07, 0.16, 0.045, "sine");
    }
  }

  /** Distant coastal Enoden tram brass double-chime on Kamakura Coastal Lane! */
  playTramBell(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    this.softTone(880.0, now, 0.28, 0.032, "sine");
    this.softTone(1318.5, now + 0.015, 0.22, 0.018, "triangle");
    this.softTone(880.0, now + 0.24, 0.34, 0.028, "sine");
  }

  /** Lightweight synthesized 8-bit chiptune loop tailored to the game's Theme while playing on the CRT! */
  startCrtChiptune(topicId: string): void {
    this.stopCrtChiptune();
    this.unlock(false);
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
      if (this.muted || !this.musicEnabled || !this.ctx || !this.masterGain || this.ctx.state !== "running") return;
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
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.softTone(f, now + i * 0.075, 0.34, 0.085, i === notes.length - 1 ? "triangle" : "sine");
    });
  }

  /** Soft snare-style suspense roll for Golden Cartridge Awards Ceremony! */
  playAwardDrumroll(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    for (let i = 0; i < 10; i++) {
      this.softTone(165 + i * 14, now + i * 0.07, 0.05, 0.04 + i * 0.004, "triangle");
    }
  }

  /** Joyful 6-note rising 16-bit synth arpeggio for Enoshima Pier's Live Synth Encore! */
  playEncoreChord(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const seq = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    seq.forEach((freq, i) => {
      this.softTone(freq, now + i * 0.085, 0.28, 0.065, i % 2 === 0 ? "square" : "triangle");
    });
  }
}
