import audioManifestJson from '../../public/audio/manifest.json';
import type { WorldId } from '../types/game';

export type GenerativeVoiceKind =
  | 'feltPiano'
  | 'harp'
  | 'celesta'
  | 'warmFlute'
  | 'spaceChime';

export type AmbienceProfile =
  | 'island_surf'
  | 'pirate_harbor'
  | 'forest_breeze'
  | 'space_drift'
  | 'alpine_wind'
  | 'castle_meadow';

export interface WorldSoundscapeSpec {
  id: WorldId;
  title: string;
  /** Warm stereo nature ambience profile */
  ambience: AmbienceProfile;
  /** Relative ambience level (0..1) */
  ambienceLevel: number;
  /** Primary & secondary expressive voices for sparse melodic phrases */
  primaryVoice: GenerativeVoiceKind;
  secondaryVoice: GenerativeVoiceKind;
  /** Rich harmonic chord voicings (MIDI notes, bottom-to-top) */
  chords: number[][];
  /** Melodic pentatonic/modal note pool (MIDI notes) for gentle lyrical motifs */
  melodyScale: number[];
  /** Seconds between chord transitions [min, max] */
  chordIntervalSec: [number, number];
  /** Seconds of calm breathing room between sparse melodic phrases [min, max] */
  phrasePauseSec: [number, number];
  /** Typical spacing between notes inside a phrase [min, max] seconds */
  noteStepSec: [number, number];
  /** Pad filter brightness in Hz */
  padCutoffHz: number;
  /** Reverb send balance (0..1) */
  reverbWet: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildWorldSoundscapes(): Record<WorldId, WorldSoundscapeSpec> {
  return {
    island: {
      id: 'island',
      title: 'Sonnige Meeresbrise',
      ambience: 'island_surf',
      ambienceLevel: 0.52,
      primaryVoice: 'feltPiano',
      secondaryVoice: 'harp',
      chords: [
        [48, 55, 62, 64, 67], // Cmaj9
        [53, 57, 60, 64, 67], // Fmaj9
        [45, 52, 55, 59, 64], // Am9
        [50, 57, 60, 64, 67], // Dm11
        [43, 50, 55, 57, 62], // G6sus
        [52, 55, 59, 62, 67], // Em7
      ],
      melodyScale: [64, 67, 69, 72, 74, 76, 79, 81], // C major pentatonic warm register
      chordIntervalSec: [8.5, 11.5],
      phrasePauseSec: [3.8, 7.2],
      noteStepSec: [0.55, 1.05],
      padCutoffHz: 760,
      reverbWet: 0.62,
    },
    pirate: {
      id: 'pirate',
      title: 'Hafen-Horizont',
      ambience: 'pirate_harbor',
      ambienceLevel: 0.56,
      primaryVoice: 'harp',
      secondaryVoice: 'warmFlute',
      chords: [
        [50, 57, 60, 64, 69], // Dm9
        [48, 55, 59, 62, 67], // Cmaj9
        [46, 53, 57, 60, 65], // Bbmaj9
        [45, 52, 55, 60, 64], // Am7
        [43, 50, 53, 57, 62], // Gm9
        [53, 57, 60, 64, 69], // Fmaj7
      ],
      melodyScale: [62, 65, 67, 69, 72, 74, 77, 79], // D Dorian / minor pentatonic
      chordIntervalSec: [8.0, 11.0],
      phrasePauseSec: [4.2, 7.6],
      noteStepSec: [0.52, 0.98],
      padCutoffHz: 680,
      reverbWet: 0.64,
    },
    forest: {
      id: 'forest',
      title: 'Märchenwald-Lichtung',
      ambience: 'forest_breeze',
      ambienceLevel: 0.54,
      primaryVoice: 'harp',
      secondaryVoice: 'celesta',
      chords: [
        [53, 57, 60, 64, 67], // Fmaj9
        [55, 59, 62, 64, 69], // G6/9 (Lydian glow)
        [45, 52, 55, 59, 64], // Am9
        [48, 55, 59, 62, 67], // Cmaj9
        [50, 57, 60, 64, 69], // Dm9
        [52, 55, 59, 62, 67], // Em7
      ],
      melodyScale: [65, 67, 69, 71, 72, 76, 79, 81], // F Lydian ethereal scale
      chordIntervalSec: [8.5, 12.0],
      phrasePauseSec: [3.6, 6.8],
      noteStepSec: [0.48, 0.95],
      padCutoffHz: 820,
      reverbWet: 0.72,
    },
    space: {
      id: 'space',
      title: 'Stille der Sterne',
      ambience: 'space_drift',
      ambienceLevel: 0.48,
      primaryVoice: 'spaceChime',
      secondaryVoice: 'feltPiano',
      chords: [
        [48, 55, 59, 62, 67], // Cmaj9
        [45, 52, 55, 59, 64], // Am9
        [41, 48, 52, 55, 62], // Fmaj9#11 feel
        [43, 50, 55, 57, 64], // G6sus
        [40, 47, 50, 55, 62], // Em9
      ],
      melodyScale: [64, 67, 71, 72, 74, 76, 79, 83], // Open floating Cmaj7/9 tones
      chordIntervalSec: [10.0, 14.0],
      phrasePauseSec: [4.8, 8.8],
      noteStepSec: [0.75, 1.35],
      padCutoffHz: 620,
      reverbWet: 0.8,
    },
    alps: {
      id: 'alps',
      title: 'Alpen-Abendruhe',
      ambience: 'alpine_wind',
      ambienceLevel: 0.5,
      primaryVoice: 'feltPiano',
      secondaryVoice: 'celesta',
      chords: [
        [43, 50, 54, 57, 62], // Gmaj9
        [48, 55, 59, 62, 67], // Cmaj9
        [52, 55, 59, 62, 66], // Em9
        [50, 57, 62, 64, 69], // D6sus
        [45, 52, 55, 59, 64], // Am9
      ],
      melodyScale: [62, 64, 67, 69, 71, 74, 76, 79], // G major pentatonic cozy
      chordIntervalSec: [9.0, 12.0],
      phrasePauseSec: [4.2, 7.8],
      noteStepSec: [0.6, 1.15],
      padCutoffHz: 700,
      reverbWet: 0.68,
    },
    castle: {
      id: 'castle',
      title: 'Burghof-Brise',
      ambience: 'castle_meadow',
      ambienceLevel: 0.48,
      primaryVoice: 'harp',
      secondaryVoice: 'warmFlute',
      chords: [
        [50, 57, 62, 64, 69], // Dsus2
        [48, 55, 60, 62, 67], // Cadd9
        [43, 50, 55, 57, 62], // Gsus2
        [45, 52, 55, 60, 64], // Am7
        [52, 55, 59, 62, 67], // Em7
      ],
      melodyScale: [62, 64, 66, 69, 71, 74, 76, 78], // D major / Mixolydian noble
      chordIntervalSec: [8.5, 11.5],
      phrasePauseSec: [4.0, 7.4],
      noteStepSec: [0.54, 1.02],
      padCutoffHz: 740,
      reverbWet: 0.64,
    },
    dino: {
      id: 'dino',
      title: 'Urzeit-Regenwald',
      ambience: 'forest_breeze',
      ambienceLevel: 0.56,
      primaryVoice: 'harp',
      secondaryVoice: 'warmFlute',
      chords: [
        [45, 52, 57, 60, 64], // Am9
        [53, 57, 60, 64, 69], // Fmaj7
        [48, 55, 59, 62, 67], // Cmaj9
        [50, 57, 60, 64, 67], // Dm11
        [43, 50, 55, 59, 64], // G6
      ],
      melodyScale: [60, 62, 64, 67, 69, 72, 74, 76], // Warm lush jungle pentatonic
      chordIntervalSec: [8.5, 11.8],
      phrasePauseSec: [3.8, 7.2],
      noteStepSec: [0.54, 1.0],
      padCutoffHz: 720,
      reverbWet: 0.68,
    },
    reef: {
      id: 'reef',
      title: 'Tiefsee-Zauber',
      ambience: 'island_surf',
      ambienceLevel: 0.44,
      primaryVoice: 'spaceChime',
      secondaryVoice: 'celesta',
      chords: [
        [48, 55, 59, 62, 67], // Cmaj9
        [50, 57, 60, 64, 69], // Dm9
        [52, 59, 62, 67, 71], // Em9
        [53, 57, 60, 64, 67], // Fmaj9
        [43, 50, 55, 59, 64], // G6/9
      ],
      melodyScale: [64, 67, 69, 71, 74, 76, 79, 83], // Shimmering underwater harmonics
      chordIntervalSec: [9.5, 13.0],
      phrasePauseSec: [4.4, 8.2],
      noteStepSec: [0.64, 1.2],
      padCutoffHz: 600,
      reverbWet: 0.78,
    },
    farm: {
      id: 'farm',
      title: 'Sommerwiese',
      ambience: 'castle_meadow',
      ambienceLevel: 0.5,
      primaryVoice: 'feltPiano',
      secondaryVoice: 'harp',
      chords: [
        [43, 50, 55, 59, 62], // Gmaj7
        [48, 55, 59, 62, 67], // Cmaj9
        [52, 55, 59, 62, 67], // Em7
        [50, 57, 62, 64, 69], // D6sus
        [45, 52, 55, 60, 64], // Am7
      ],
      melodyScale: [62, 64, 67, 69, 71, 74, 76, 79], // Warm pastoral G major pentatonic
      chordIntervalSec: [8.5, 11.5],
      phrasePauseSec: [3.9, 7.2],
      noteStepSec: [0.56, 1.05],
      padCutoffHz: 780,
      reverbWet: 0.6,
    },
  };
}

export const WORLD_SOUNDSCAPES: Record<WorldId, WorldSoundscapeSpec> =
  buildWorldSoundscapes();

/** Alias kept for backwards compatibility */
export const WORLD_TRACKS = WORLD_SOUNDSCAPES;

type AudioManifest = Partial<Record<WorldId, string>>;

interface ActiveAmbienceHandle {
  gain: GainNode;
  stop: (fadeSec: number) => void;
}

interface ActiveExternalTrack {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

/**
 * Generative, non-repeating atmospheric soundscape & ambient music engine.
 *
 * Inspired by calm open-world exploration scores (Breath of the Wild / Minecraft):
 * - Lush stereo convolution hall reverb (procedurally generated warm IR)
 * - Multi-layered stereo nature ambiences per world (ocean surf, forest breeze, alpine air, space drift)
 * - Slowly evolving detuned stereo chord pads (8-12s organic harmonic shifts)
 * - Sparse, humanized felt-piano / harp / celesta / wood-flute phrases with generous breathing room
 * - Optional external MP3/OGG manifest (`public/audio/manifest.json`) with smooth crossfade fallback
 */
export class BackgroundMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: BiquadFilterNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeAmbience: ActiveAmbienceHandle | null = null;
  private activeExternal: ActiveExternalTrack | null = null;
  private externalAudioCache = new Map<string, Promise<AudioBuffer | null>>();

  private currentWorld: WorldId | null = null;
  private currentChordIdx = 0;
  private lastMelodyScaleIdx = 3;
  private nextChordTime = 0;
  private nextPhraseTime = 0;
  private nextNatureAccentTime = 0;
  private schedulerId: number | null = null;
  private duckTimeoutId: number | null = null;
  private playGeneration = 0;

  private muted = false;
  private ducked = false;
  private isPlaying = false;
  private usingExternalTrack = false;

  private readonly targetVolume = 0.34;
  private volumeScale = 1.0;

  attachContext(ctx: AudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    // Gentle studio compressor to keep overlapping warm pads velvety and clip-free
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(3, ctx.currentTime);
    compressor.attack.setValueAtTime(0.02, ctx.currentTime);
    compressor.release.setValueAtTime(0.25, ctx.currentTime);
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0.0001 : this.targetVolume, ctx.currentTime);
    master.connect(compressor);

    // Warm low-shelf + gentle lowpass keeps synthesis silky and non-fatiguing
    const warmShelf = ctx.createBiquadFilter();
    warmShelf.type = 'lowshelf';
    warmShelf.frequency.setValueAtTime(220, ctx.currentTime);
    warmShelf.gain.setValueAtTime(2.5, ctx.currentTime);
    warmShelf.connect(master);

    const dryFilter = ctx.createBiquadFilter();
    dryFilter.type = 'lowpass';
    dryFilter.frequency.setValueAtTime(2600, ctx.currentTime);
    dryFilter.Q.setValueAtTime(0.55, ctx.currentTime);
    dryFilter.connect(warmShelf);

    // Real stereo convolution reverb with warm damped hall impulse response
    const reverbInput = ctx.createGain();
    reverbInput.gain.setValueAtTime(1.0, ctx.currentTime);

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createWarmHallImpulse(ctx, 2.9, 2.7);

    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(2100, ctx.currentTime);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.55, ctx.currentTime);

    reverbInput.connect(convolver);
    convolver.connect(reverbTone);
    reverbTone.connect(wetGain);
    wetGain.connect(warmShelf);

    this.masterGain = master;
    this.dryBus = dryFilter;
    this.reverbSend = reverbInput;
    this.reverbWetGain = wetGain;
    this.noiseBuffer = this.createSeamlessStereoPinkNoise(ctx, 4.5);

    if (this.currentWorld && this.isPlaying) {
      this.beginWorldPlayback(this.currentWorld);
    }
  }

  playWorld(worldId: WorldId): void {
    const switching = this.currentWorld !== worldId || !this.isPlaying;
    this.currentWorld = worldId;
    this.isPlaying = true;

    if (!this.ctx) return;

    if (switching) {
      this.beginWorldPlayback(worldId);
    }

    this.updateMasterGain(0.55);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.updateMasterGain(0.24);
  }

  setVolumeScale(scale: number): void {
    this.volumeScale = clamp(scale, 0, 1.5);
    this.updateMasterGain(0.18);
  }

  /**
   * Briefly dips music volume during spoken voiceover or win fanfare.
   */
  duckTemporarily(durationMs = 1800): void {
    this.ducked = true;
    this.updateMasterGain(0.18);
    if (typeof window !== 'undefined') {
      if (this.duckTimeoutId !== null) {
        window.clearTimeout(this.duckTimeoutId);
      }
      this.duckTimeoutId = window.setTimeout(() => {
        this.ducked = false;
        this.duckTimeoutId = null;
        this.updateMasterGain(0.65);
      }, durationMs);
    }
  }

  stop(): void {
    this.isPlaying = false;
    this.playGeneration += 1;
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopAmbience(0.5);
    this.stopExternalTrack(0.5);
  }

  private beginWorldPlayback(worldId: WorldId): void {
    if (!this.ctx) return;
    const generation = ++this.playGeneration;
    const spec = WORLD_SOUNDSCAPES[worldId];
    const now = this.ctx.currentTime;

    this.usingExternalTrack = false;
    this.stopExternalTrack(0.9);

    if (this.reverbWetGain) {
      this.reverbWetGain.gain.cancelScheduledValues(now);
      this.reverbWetGain.gain.setTargetAtTime(spec.reverbWet * 0.72, now, 0.4);
    }

    this.currentChordIdx = Math.floor(Math.random() * spec.chords.length);
    this.lastMelodyScaleIdx = Math.floor(spec.melodyScale.length / 2);

    // Start rich nature ambience immediately with a gentle breath-in
    this.startAmbience(spec);

    // Trigger opening warm chord softly, then let the world breathe before the first motif
    this.nextChordTime = now + 0.35;
    this.nextPhraseTime = now + randRange(2.4, 3.8);
    this.nextNatureAccentTime = now + randRange(6.0, 12.0);
    this.startScheduler();

    // Optionally upgrade seamlessly to a custom MP3/OGG track if listed in public/audio/manifest.json
    void this.tryStartExternalTrack(worldId, generation);
  }

  private async loadExternalBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx || typeof fetch === 'undefined') return null;
    let cached = this.externalAudioCache.get(url);
    if (!cached) {
      const ctx = this.ctx;
      cached = (async () => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const arr = await res.arrayBuffer();
          return await ctx.decodeAudioData(arr);
        } catch {
          return null;
        }
      })();
      this.externalAudioCache.set(url, cached);
    }
    return cached;
  }

  private async tryStartExternalTrack(
    worldId: WorldId,
    generation: number,
  ): Promise<void> {
    const manifest = audioManifestJson as AudioManifest;
    const url = manifest[worldId];
    if (!url || !this.ctx || !this.masterGain) return;

    const buffer = await this.loadExternalBuffer(url);
    if (
      !buffer ||
      generation !== this.playGeneration ||
      !this.isPlaying ||
      this.currentWorld !== worldId ||
      !this.ctx ||
      !this.masterGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.75, now + 1.8);

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);

    this.activeExternal = { source: src, gain };
    this.usingExternalTrack = true;

    // Lower procedural ambience subtly so external studio audio sits naturally
    if (this.activeAmbience) {
      this.activeAmbience.gain.gain.setTargetAtTime(0.18, now, 0.8);
    }
  }

  private stopExternalTrack(fadeSec: number): void {
    const active = this.activeExternal;
    this.activeExternal = null;
    this.usingExternalTrack = false;
    if (!active || !this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      active.source.stop(now + fadeSec + 0.08);
    } catch {
      // Ignore already-stopped source
    }
  }

  private updateMasterGain(fadeSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = this.targetVolume * this.volumeScale;
    const target =
      this.muted || base <= 0.001
        ? 0.0001
        : this.ducked
          ? base * 0.34
          : base;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, Math.max(0.03, fadeSec / 3));
  }

  /**
   * Generates a lush, warm stereo hall impulse response with damped high frequencies
   * so notes bloom organically in space without metallic ringing.
   */
  private createWarmHallImpulse(
    ctx: AudioContext,
    durationSec: number,
    decayCurve: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    const fadeInSamples = Math.floor(sampleRate * 0.026);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const env = Math.pow(1 - progress, decayCurve);
        const attack = i < fadeInSamples ? i / fadeInSamples : 1;
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency air absorption over the tail
        const coeff = 0.24 - progress * 0.14;
        lp += coeff * (white - lp);
        data[i] = lp * env * attack * 0.9;
      }
    }
    return impulse;
  }

  /**
   * Generates a 2-channel pink-brownish noise buffer crossfaded at its loop seam
   * so ocean surf & wind loops seamlessly with zero audible clicks.
   */
  private createSeamlessStereoPinkNoise(
    ctx: AudioContext,
    durationSec: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const fadeLen = Math.floor(sampleRate * 0.3);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(length + fadeLen);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        b3 = 0.994 * b3 + white * 0.04;
        raw[i] = (b0 + b1 + b2 * 0.18 + b3 * 0.5 + white * 0.03) * 0.22;
      }

      const out = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        if (i < fadeLen) {
          const t = i / fadeLen;
          // Equal-power crossfade between tail and head
          const fadeIn = Math.sin(t * Math.PI * 0.5);
          const fadeOut = Math.cos(t * Math.PI * 0.5);
          out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
        } else {
          out[i] = raw[i];
        }
      }
    }
    return buffer;
  }

  private stopAmbience(fadeSec: number): void {
    if (this.activeAmbience) {
      this.activeAmbience.stop(fadeSec);
      this.activeAmbience = null;
    }
  }

  private startAmbience(spec: WorldSoundscapeSpec): void {
    this.stopAmbience(0.8);
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const envGain = ctx.createGain();
    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(spec.ambienceLevel, now + 1.6);
    envGain.connect(this.masterGain);

    const stoppableNodes: AudioScheduledSourceNode[] = [];

    const addNoiseLayer = (opts: {
      filterType: BiquadFilterType;
      freqHz: number;
      q: number;
      baseGain: number;
      lfoHz: number;
      lfoDepth: number;
      filterLfoDepth?: number;
      pan?: number;
      playbackRate?: number;
      sendToReverb?: number;
    }) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      src.playbackRate.setValueAtTime(opts.playbackRate ?? 1, now);

      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.frequency.setValueAtTime(opts.freqHz, now);
      filter.Q.setValueAtTime(opts.q, now);

      const layerGain = ctx.createGain();
      layerGain.gain.setValueAtTime(opts.baseGain, now);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(opts.lfoHz, now);

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(opts.lfoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(layerGain.gain);

      if (opts.filterLfoDepth) {
        const fLfoGain = ctx.createGain();
        fLfoGain.gain.setValueAtTime(opts.filterLfoDepth, now);
        lfo.connect(fLfoGain);
        fLfoGain.connect(filter.frequency);
      }

      const panner = this.createPanner(opts.pan ?? 0);
      src.connect(filter);
      filter.connect(layerGain);
      layerGain.connect(panner);
      panner.connect(envGain);

      if (opts.sendToReverb && this.reverbSend) {
        const revSend = ctx.createGain();
        revSend.gain.setValueAtTime(opts.sendToReverb, now);
        layerGain.connect(revSend);
        revSend.connect(this.reverbSend);
      }

      src.start(now);
      lfo.start(now);
      stoppableNodes.push(src, lfo);
    };

    try {
      switch (spec.ambience) {
        case 'island_surf': {
          // Deep rolling ocean swell + soft coastal foam shimmer
          addNoiseLayer({
            filterType: 'lowpass',
            freqHz: 230,
            q: 0.7,
            baseGain: 0.24,
            lfoHz: 0.085,
            lfoDepth: 0.11,
            filterLfoDepth: 95,
            pan: -0.15,
            playbackRate: 0.94,
          });
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 680,
            q: 0.65,
            baseGain: 0.08,
            lfoHz: 0.115,
            lfoDepth: 0.055,
            filterLfoDepth: 190,
            pan: 0.18,
            playbackRate: 1.07,
            sendToReverb: 0.18,
          });
          break;
        }
        case 'pirate_harbor': {
          // Deeper harbor surf against rocky sea-arch + gentle mast breeze
          addNoiseLayer({
            filterType: 'lowpass',
            freqHz: 190,
            q: 0.85,
            baseGain: 0.27,
            lfoHz: 0.072,
            lfoDepth: 0.12,
            filterLfoDepth: 85,
            pan: 0.12,
            playbackRate: 0.88,
          });
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 490,
            q: 0.9,
            baseGain: 0.09,
            lfoHz: 0.105,
            lfoDepth: 0.055,
            filterLfoDepth: 130,
            pan: -0.22,
            playbackRate: 1.02,
            sendToReverb: 0.22,
          });
          break;
        }
        case 'forest_breeze': {
          // Soft stereo rustling canopy leaves
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 460,
            q: 0.8,
            baseGain: 0.14,
            lfoHz: 0.062,
            lfoDepth: 0.06,
            filterLfoDepth: 110,
            pan: -0.28,
            playbackRate: 0.95,
          });
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 1050,
            q: 1.1,
            baseGain: 0.055,
            lfoHz: 0.095,
            lfoDepth: 0.032,
            filterLfoDepth: 220,
            pan: 0.28,
            playbackRate: 1.08,
            sendToReverb: 0.25,
          });
          break;
        }
        case 'space_drift': {
          // Deep serene cosmic air + subtle stereo fifth drone
          addNoiseLayer({
            filterType: 'lowpass',
            freqHz: 155,
            q: 0.7,
            baseGain: 0.18,
            lfoHz: 0.045,
            lfoDepth: 0.06,
            filterLfoDepth: 45,
          });
          for (const [midi, pan, vol] of [
            [36, -0.25, 0.042],
            [43, 0.25, 0.026],
          ] as const) {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(midiToFreq(midi), now);
            const g = ctx.createGain();
            g.gain.setValueAtTime(vol, now);
            const panner = this.createPanner(pan);
            osc.connect(g);
            g.connect(panner);
            panner.connect(envGain);
            osc.start(now);
            stoppableNodes.push(osc);
          }
          break;
        }
        case 'alpine_wind': {
          // Crisp high-altitude mountain air sweeping softly through pines
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 390,
            q: 1.25,
            baseGain: 0.15,
            lfoHz: 0.068,
            lfoDepth: 0.075,
            filterLfoDepth: 145,
            pan: -0.2,
            playbackRate: 0.92,
            sendToReverb: 0.25,
          });
          addNoiseLayer({
            filterType: 'lowpass',
            freqHz: 180,
            q: 0.6,
            baseGain: 0.14,
            lfoHz: 0.05,
            lfoDepth: 0.05,
            pan: 0.2,
          });
          break;
        }
        case 'castle_meadow': {
          // Open sunlit hilltop breeze
          addNoiseLayer({
            filterType: 'bandpass',
            freqHz: 430,
            q: 0.9,
            baseGain: 0.14,
            lfoHz: 0.07,
            lfoDepth: 0.06,
            filterLfoDepth: 120,
            pan: 0.18,
            playbackRate: 0.97,
            sendToReverb: 0.2,
          });
          break;
        }
      }
    } catch {
      // Ambience is optional and must never break gameplay
    }

    this.activeAmbience = {
      gain: envGain,
      stop: (fadeSec: number) => {
        const t = ctx.currentTime;
        try {
          envGain.gain.cancelScheduledValues(t);
          envGain.gain.setValueAtTime(Math.max(0.0001, envGain.gain.value), t);
          envGain.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
        } catch {
          // Ignore
        }
        for (const node of stoppableNodes) {
          try {
            node.stop(t + fadeSec + 0.08);
          } catch {
            // Ignore
          }
        }
      },
    };
  }

  private createPanner(panValue: number): AudioNode {
    if (!this.ctx) {
      throw new Error('AudioContext not attached');
    }
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(panValue, -1, 1), this.ctx.currentTime);
      return panner;
    }
    // Fallback for browsers without StereoPannerNode
    return this.ctx.createGain();
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || typeof window === 'undefined' || !this.ctx) {
      return;
    }
    this.schedulerId = window.setInterval(() => this.tickGenerativeEngine(), 160);
  }

  private tickGenerativeEngine(): void {
    if (!this.ctx || !this.isPlaying || !this.currentWorld) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const spec = WORLD_SOUNDSCAPES[this.currentWorld];

    // If tab slept in background, reset schedule cleanly without a burst of overlapping notes
    if (this.nextChordTime < now - 1.5) {
      this.nextChordTime = now + 0.2;
    }
    if (this.nextPhraseTime < now - 1.5) {
      this.nextPhraseTime = now + randRange(1.8, 3.6);
    }
    if (this.nextNatureAccentTime < now - 1.5) {
      this.nextNatureAccentTime = now + randRange(5.0, 11.0);
    }

    // 1. Occasional organic nature detail accents (distant bird, soft hearth crackle, subtle chime)
    if (now + 0.4 >= this.nextNatureAccentTime) {
      this.scheduleNatureAccent(spec.ambience, Math.max(now + 0.1, this.nextNatureAccentTime));
      this.nextNatureAccentTime =
        now +
        (spec.ambience === 'alpine_wind'
          ? randRange(3.2, 7.0)
          : randRange(12.0, 24.0));
    }

    // Skip procedural musical phrases if an external studio MP3/OGG track is active
    if (this.usingExternalTrack) return;

    // 2. Evolving warm stereo chord pads (every 8-13 seconds, non-repeating progression)
    if (now + 0.5 >= this.nextChordTime) {
      const chordStart = Math.max(now + 0.08, this.nextChordTime);
      const chordDuration = randRange(spec.chordIntervalSec[0], spec.chordIntervalSec[1]);
      this.currentChordIdx = this.pickNextChordIndex(spec.chords.length, this.currentChordIdx);
      const chord = spec.chords[this.currentChordIdx];
      this.scheduleWarmPadChord(chord, chordStart, chordDuration, spec.padCutoffHz);
      this.nextChordTime = chordStart + chordDuration * 0.86;
    }

    // 3. Sparse, lyrical, non-repeating phrases with generous calm pauses in between
    if (now + 0.5 >= this.nextPhraseTime) {
      const phraseStart = Math.max(now + 0.12, this.nextPhraseTime);
      const phraseLengthSec = this.scheduleLyricalPhrase(spec, phraseStart);
      const pauseSec = randRange(spec.phrasePauseSec[0], spec.phrasePauseSec[1]);
      this.nextPhraseTime = phraseStart + phraseLengthSec + pauseSec;
    }
  }

  private pickNextChordIndex(count: number, previous: number): number {
    if (count <= 1) return 0;
    // Gently favor returning home (index 0) occasionally while avoiding direct repeats
    if (previous !== 0 && Math.random() < 0.28) return 0;
    let next = Math.floor(Math.random() * count);
    if (next === previous) {
      next = (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    return next;
  }

  /**
   * Renders a lush, slowly breathing stereo chord pad with detuned dual voices per note
   * and an organic lowpass filter swell.
   */
  private scheduleWarmPadChord(
    chordMidi: number[],
    startTime: number,
    durationSec: number,
    cutoffHz: number,
  ): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const attack = Math.min(2.8, durationSec * 0.34);
    const release = Math.min(3.4, durationSec * 0.4);
    const totalDur = durationSec + release;

    // Select 4 well-spaced voices from the chord so it stays airy and uncluttered
    const voices = chordMidi.slice(0, 4);
    voices.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const panSpread = voices.length > 1 ? -0.42 + (idx / (voices.length - 1)) * 0.84 : 0;
      const baseVol = idx === 0 ? 0.085 : 0.048;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz * 0.65, startTime);
      filter.frequency.linearRampToValueAtTime(cutoffHz * 1.15, startTime + attack + 1.2);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(180, cutoffHz * 0.55),
        startTime + totalDur,
      );
      filter.Q.setValueAtTime(0.6, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(baseVol, startTime + attack);
      env.gain.setValueAtTime(baseVol * 0.92, startTime + durationSec);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur);

      const panner = this.createPanner(panSpread);
      filter.connect(env);
      env.connect(panner);
      panner.connect(this.dryBus!);

      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.45, startTime);
      panner.connect(revSend);
      revSend.connect(this.reverbSend!);

      // Pair of softly detuned oscillators creates natural chorus width
      for (const [wave, detuneCents] of [
        ['sine', -4.5],
        ['triangle', 4.5],
      ] as const) {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(detuneCents, startTime);
        osc.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + totalDur + 0.1);
      }
    });
  }

  /**
   * Composes a short, expressive 2-to-5 note musical gesture (stepwise contour or gentle arpeggio)
   * with human rubato timing and soft stereo placement.
   */
  private scheduleLyricalPhrase(
    spec: WorldSoundscapeSpec,
    startTime: number,
  ): number {
    const useSecondary = Math.random() < 0.34;
    const voice = useSecondary ? spec.secondaryVoice : spec.primaryVoice;
    const scale = spec.melodyScale;
    const isArpeggio =
      (voice === 'harp' || voice === 'celesta') && Math.random() < 0.42;

    if (isArpeggio) {
      // Gentle rolled chord arpeggio (3-4 notes ascending or descending softly)
      const chord = spec.chords[this.currentChordIdx];
      const baseNotes = chord.slice(1).map((n) => n + 12);
      const dir = Math.random() < 0.72 ? 1 : -1;
      const notes = dir === 1 ? baseNotes : [...baseNotes].reverse();
      let cursor = startTime;
      const basePan = randRange(-0.32, 0.32);

      notes.forEach((midi, i) => {
        const vel = (0.11 + (i === notes.length - 1 ? 0.03 : 0)) * randRange(0.88, 1.08);
        const dur = randRange(1.8, 2.9);
        this.playExpressiveVoice(
          voice,
          midi,
          cursor,
          dur,
          vel,
          clamp(basePan + i * 0.08 * dir, -0.55, 0.55),
        );
        cursor += randRange(0.18, 0.34) * (1 + i * 0.12);
      });
      return cursor - startTime + 1.4;
    }

    // Short lyrical motif: 2 to 5 notes moving mostly by gentle steps
    const noteCount = 2 + Math.floor(Math.random() * 4);
    let idx = clamp(this.lastMelodyScaleIdx, 0, scale.length - 1);
    // Start near a chord tone if possible
    const activeChordPCs = new Set(spec.chords[this.currentChordIdx].map((n) => n % 12));
    const harmonicIndices = scale
      .map((n, i) => (activeChordPCs.has(n % 12) ? i : -1))
      .filter((i) => i >= 0);
    if (harmonicIndices.length > 0 && Math.random() < 0.75) {
      idx = harmonicIndices[Math.floor(Math.random() * harmonicIndices.length)];
    }

    let cursor = startTime;
    const phrasePan = randRange(-0.35, 0.35);

    for (let i = 0; i < noteCount; i++) {
      const midi = scale[idx];
      const isLast = i === noteCount - 1;
      // Gentle dynamic arch: softly swelling into the middle and resting at the end
      const arch = Math.sin(((i + 0.6) / (noteCount + 0.4)) * Math.PI);
      const vel = clamp((0.095 + arch * 0.065) * randRange(0.9, 1.08), 0.07, 0.18);
      const step = randRange(spec.noteStepSec[0], spec.noteStepSec[1]);
      // Slight rubato ritardando on the closing note
      const noteDur = isLast ? randRange(2.4, 3.8) : randRange(1.3, 2.3);
      const humanOffset = randRange(-0.02, 0.024);

      this.playExpressiveVoice(
        voice,
        midi,
        Math.max(startTime, cursor + humanOffset),
        noteDur,
        vel,
        clamp(phrasePan + randRange(-0.1, 0.1), -0.55, 0.55),
      );

      cursor += step * (isLast ? 1.25 : 1.0);

      // Stepwise melodic motion (occasionally a gentle skip of 2 scale degrees)
      const deltaChoices = [-2, -1, -1, 0, 1, 1, 2];
      const delta = deltaChoices[Math.floor(Math.random() * deltaChoices.length)];
      idx = clamp(idx + delta, 0, scale.length - 1);
    }

    this.lastMelodyScaleIdx = idx;
    return cursor - startTime + 1.0;
  }

  private playExpressiveVoice(
    voice: GenerativeVoiceKind,
    midi: number,
    startTime: number,
    durSec: number,
    vel: number,
    pan: number,
  ): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const panner = this.createPanner(pan);
    panner.connect(this.dryBus);

    const revSend = ctx.createGain();
    revSend.gain.setValueAtTime(voice === 'celesta' || voice === 'spaceChime' ? 0.78 : 0.58, startTime);
    panner.connect(revSend);
    revSend.connect(this.reverbSend);

    switch (voice) {
      case 'feltPiano': {
        // Warm damped upright felt piano: soft fundamental + muted 2nd harmonic + decaying lowpass
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2200, freq * 4.2), startTime);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(320, freq * 1.4),
          startTime + durSec * 0.85,
        );

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vel, startTime + 0.022);
        gain.gain.exponentialRampToValueAtTime(vel * 0.42, startTime + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

        const osc1 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, startTime);

        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, startTime);
        const harmGain = ctx.createGain();
        harmGain.gain.setValueAtTime(0.22, startTime);
        harmGain.gain.exponentialRampToValueAtTime(0.02, startTime + 0.65);

        osc1.connect(filter);
        osc2.connect(harmGain);
        harmGain.connect(filter);
        filter.connect(gain);
        gain.connect(panner);

        osc1.start(startTime);
        osc2.start(startTime);
        osc1.stop(startTime + durSec + 0.08);
        osc2.stop(startTime + durSec + 0.08);
        break;
      }

      case 'harp': {
        // Acoustic plucked harp / warm lute: bright pluck transient that warms quickly
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(2600, freq * 5.2), startTime);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(360, freq * 1.35),
          startTime + Math.min(1.4, durSec * 0.75),
        );

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vel * 1.05, startTime + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        const over = ctx.createOscillator();
        over.type = 'sine';
        over.frequency.setValueAtTime(freq * 2, startTime);
        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.18, startTime);
        overGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

        osc.connect(filter);
        over.connect(overGain);
        overGain.connect(filter);
        filter.connect(gain);
        gain.connect(panner);

        osc.start(startTime);
        over.start(startTime);
        osc.stop(startTime + durSec + 0.08);
        over.stop(startTime + durSec + 0.08);
        break;
      }

      case 'celesta': {
        // Gentle fairy celesta: pure warm sine + subtle 3rd harmonic sparkle
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vel * 0.85, startTime + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec * 1.1);

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        const shimmer = ctx.createOscillator();
        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(freq * 3, startTime);
        const shimmerGain = ctx.createGain();
        shimmerGain.gain.setValueAtTime(vel * 0.11, startTime);
        shimmerGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);

        osc.connect(gain);
        gain.connect(panner);
        shimmer.connect(shimmerGain);
        shimmerGain.connect(panner);

        osc.start(startTime);
        shimmer.start(startTime);
        osc.stop(startTime + durSec * 1.15);
        shimmer.stop(startTime + 0.65);
        break;
      }

      case 'warmFlute': {
        // Soft breathy wood-flute / ocarina with slow attack and delicate natural vibrato
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        const vib = ctx.createOscillator();
        vib.frequency.setValueAtTime(4.6, startTime);
        const vibGain = ctx.createGain();
        vibGain.gain.setValueAtTime(0.0001, startTime);
        vibGain.gain.linearRampToValueAtTime(freq * 0.0045, startTime + 0.55);
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        const atk = Math.min(0.28, durSec * 0.3);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vel * 0.72, startTime + atk);
        gain.gain.setValueAtTime(vel * 0.6, startTime + Math.max(atk, durSec * 0.7));
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

        osc.connect(gain);
        gain.connect(panner);

        osc.start(startTime);
        vib.start(startTime);
        osc.stop(startTime + durSec + 0.08);
        vib.stop(startTime + durSec + 0.08);
        break;
      }

      case 'spaceChime': {
        // Weightless glass harmonic pad-chime for outer space wonder
        const atk = Math.min(0.42, durSec * 0.25);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vel * 0.78, startTime + atk);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec * 1.25);

        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, startTime);

        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, startTime);
        osc2.detune.setValueAtTime(6, startTime);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.16, startTime);

        osc1.connect(gain);
        osc2.connect(g2);
        g2.connect(gain);
        gain.connect(panner);

        osc1.start(startTime);
        osc2.start(startTime);
        osc1.stop(startTime + durSec * 1.3);
        osc2.stop(startTime + durSec * 1.3);
        break;
      }
    }
  }

  /**
   * Subtle, distant nature micro-events that bring each world alive without ever distracting.
   */
  private scheduleNatureAccent(profile: AmbienceProfile, startTime: number): void {
    if (!this.ctx || !this.reverbSend || !this.dryBus) return;
    const ctx = this.ctx;

    try {
      if (profile === 'island_surf' || profile === 'pirate_harbor') {
        // Very soft distant seagull call bathed in open-air hall reverb
        const pan = Math.random() < 0.5 ? randRange(-0.75, -0.4) : randRange(0.4, 0.75);
        const panner = this.createPanner(pan);
        panner.connect(this.reverbSend);

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        const base = randRange(1250, 1550);
        osc.frequency.setValueAtTime(base * 0.88, startTime);
        osc.frequency.exponentialRampToValueAtTime(base * 1.15, startTime + 0.14);
        osc.frequency.exponentialRampToValueAtTime(base * 0.76, startTime + 0.52);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(0.018, startTime + 0.11);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.56);

        osc.connect(g);
        g.connect(panner);
        osc.start(startTime);
        osc.stop(startTime + 0.6);
      } else if (profile === 'forest_breeze' || profile === 'castle_meadow') {
        // Gentle distant woodland bird (2-note soft whistle, never shrill)
        const pan = randRange(-0.68, 0.68);
        const panner = this.createPanner(pan);
        panner.connect(this.reverbSend);

        const f1 = randRange(1380, 1820);
        const f2 = f1 * (Math.random() < 0.5 ? 1.18 : 0.86);
        [
          [f1, 0, 0.13],
          [f2, 0.19, 0.17],
        ].forEach(([freq, offset, dur]) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime + offset);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.06, startTime + offset + dur);

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, startTime + offset);
          g.gain.linearRampToValueAtTime(0.016, startTime + offset + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, startTime + offset + dur);

          osc.connect(g);
          g.connect(panner);
          osc.start(startTime + offset);
          osc.stop(startTime + offset + dur + 0.04);
        });
      } else if (profile === 'alpine_wind') {
        // Subtle cozy wooden cabin / hearth crackle pop
        const panner = this.createPanner(randRange(-0.35, 0.35));
        panner.connect(this.dryBus);

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(randRange(580, 1100), startTime);
        osc.frequency.exponentialRampToValueAtTime(160, startTime + 0.025);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(0.016, startTime + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.028);

        osc.connect(g);
        g.connect(panner);
        osc.start(startTime);
        osc.stop(startTime + 0.035);
      }
    } catch {
      // Optional accent
    }
  }
}
