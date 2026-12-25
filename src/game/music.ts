import type { WorldId } from '../types/game';

type InstrumentKind =
  | 'marimba'
  | 'pluck'
  | 'celesta'
  | 'flute'
  | 'pad'
  | 'bass'
  | 'bell'
  | 'perc';

interface MusicEvent {
  /** Step index (0 .. totalSteps - 1) */
  step: number;
  /** MIDI note number (0 = percussion noise/click) */
  midi: number;
  /** Duration in steps */
  dur: number;
  /** Relative gain (0..1) */
  vel: number;
  inst: InstrumentKind;
}

export interface WorldTrackSpec {
  id: WorldId;
  title: string;
  bpm: number;
  stepsPerBeat: number;
  totalSteps: number;
  /** Optional subtle nature ambience layer ('ocean' | 'wind' | 'none') */
  ambience: 'ocean' | 'wind' | 'none';
  events: MusicEvent[];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Helper to build clean, warm, musical patterns per world.
 */
function buildWorldTracks(): Record<WorldId, WorldTrackSpec> {
  // 1. Sonnige Spiel-Insel – Bright sunny calypso marimba & ukulele in C Major
  const islandEvents: MusicEvent[] = [];
  const islandChords = [
    [60, 64, 67], // C
    [65, 69, 72], // F
    [67, 71, 74], // G
    [60, 64, 67], // C
  ];
  const islandMelody: [number, number, number][] = [
    [0, 72, 2], [2, 76, 1], [3, 79, 2], [6, 76, 2],
    [8, 77, 2], [10, 74, 1], [11, 72, 2], [14, 69, 2],
    [16, 74, 2], [18, 76, 1], [19, 79, 2], [22, 74, 2],
    [24, 76, 2], [26, 74, 1], [27, 72, 3], [30, 67, 2],
  ];
  islandChords.forEach((chord, bar) => {
    const base = bar * 8;
    // Soft warm chord pad
    chord.forEach((n) => {
      islandEvents.push({ step: base, midi: n, dur: 7.5, vel: 0.14, inst: 'pad' });
    });
    // Gentle island bass bounce
    islandEvents.push({ step: base, midi: chord[0] - 12, dur: 2.5, vel: 0.34, inst: 'bass' });
    islandEvents.push({ step: base + 3, midi: chord[2] - 12, dur: 2, vel: 0.24, inst: 'bass' });
    islandEvents.push({ step: base + 6, midi: chord[0] - 12, dur: 1.8, vel: 0.28, inst: 'bass' });
    // Ukulele offbeat strums
    for (const off of [2, 5, 7]) {
      islandEvents.push({ step: base + off, midi: chord[1], dur: 1.2, vel: 0.15, inst: 'pluck' });
      islandEvents.push({ step: base + off, midi: chord[2], dur: 1.2, vel: 0.12, inst: 'pluck' });
    }
    // Soft woodblock/shaker pulse
    islandEvents.push({ step: base + 2, midi: 0, dur: 0.4, vel: 0.12, inst: 'perc' });
    islandEvents.push({ step: base + 6, midi: 0, dur: 0.4, vel: 0.1, inst: 'perc' });
  });
  for (const [step, midi, dur] of islandMelody) {
    islandEvents.push({ step, midi, dur, vel: 0.34, inst: 'marimba' });
  }

  // 2. Piraten-Bucht – Playful 6/8 sea shanty in D Dorian / G Major (24 steps = 4 bars of 6)
  const pirateEvents: MusicEvent[] = [];
  const pirateChords = [
    [50, 57, 62], // Dm5
    [48, 55, 60], // C5
    [50, 57, 62], // Dm5
    [45, 52, 57], // A5 -> turnaround
  ];
  const pirateMelody: [number, number, number][] = [
    [0, 62, 2], [2, 65, 1], [3, 69, 2], [5, 67, 1],
    [6, 65, 2], [8, 64, 1], [9, 60, 2], [11, 62, 1],
    [12, 65, 2], [14, 67, 1], [15, 69, 2], [17, 72, 1],
    [18, 69, 2], [20, 67, 1], [21, 64, 2], [23, 62, 1],
  ];
  pirateChords.forEach((chord, bar) => {
    const base = bar * 6;
    pirateEvents.push({ step: base, midi: chord[0], dur: 2.5, vel: 0.36, inst: 'bass' });
    pirateEvents.push({ step: base + 3, midi: chord[1], dur: 2.2, vel: 0.28, inst: 'bass' });
    pirateEvents.push({ step: base + 1, midi: chord[2], dur: 1.4, vel: 0.16, inst: 'pluck' });
    pirateEvents.push({ step: base + 4, midi: chord[2], dur: 1.4, vel: 0.16, inst: 'pluck' });
    // Gentle bodhran pulse on 1 & 4
    pirateEvents.push({ step: base, midi: 0, dur: 0.5, vel: 0.16, inst: 'perc' });
    pirateEvents.push({ step: base + 3, midi: 0, dur: 0.4, vel: 0.11, inst: 'perc' });
    // Warm accordion-like drone pad
    pirateEvents.push({ step: base, midi: chord[1] + 12, dur: 5.6, vel: 0.1, inst: 'pad' });
  });
  for (const [step, midi, dur] of pirateMelody) {
    pirateEvents.push({ step, midi: midi + 12, dur, vel: 0.26, inst: 'flute' });
    pirateEvents.push({ step, midi, dur: Math.min(dur, 1.5), vel: 0.2, inst: 'pluck' });
  }

  // 3. Zauberwald – Dreamy fairy-tale 3/4 harp & celesta waltz in F Lydian (24 steps)
  const forestEvents: MusicEvent[] = [];
  const forestChords = [
    [53, 57, 60, 64], // Fmaj7
    [55, 59, 62, 67], // G/F fairy lift
    [57, 60, 64, 67], // Am7
    [53, 57, 60, 65], // F
  ];
  const forestMelody: [number, number, number][] = [
    [0, 77, 3], [3, 81, 2], [5, 79, 1],
    [6, 76, 3], [9, 74, 2], [11, 76, 1],
    [12, 79, 3], [15, 76, 2], [17, 72, 1],
    [18, 74, 2], [20, 76, 1], [21, 77, 3],
  ];
  forestChords.forEach((chord, bar) => {
    const base = bar * 6;
    // Rolling harp arpeggio
    for (let i = 0; i < 6; i++) {
      const note = chord[i % chord.length] + (i >= 4 ? 12 : 0);
      forestEvents.push({ step: base + i, midi: note, dur: 2.2, vel: 0.19, inst: 'pluck' });
    }
    forestEvents.push({ step: base, midi: chord[0] - 12, dur: 5.5, vel: 0.22, inst: 'pad' });
    forestEvents.push({ step: base, midi: chord[2], dur: 5.5, vel: 0.12, inst: 'pad' });
  });
  for (const [step, midi, dur] of forestMelody) {
    forestEvents.push({ step, midi, dur: dur + 1.2, vel: 0.28, inst: 'celesta' });
  }

  // 4. Weltraum-Station – Lush cosmic wonder synth pad + glassy bells in Cmaj9 / Am9 (32 steps)
  const spaceEvents: MusicEvent[] = [];
  const spaceChords = [
    [48, 55, 59, 62, 64], // Cmaj9
    [45, 52, 55, 59, 64], // Am9
    [41, 48, 52, 55, 60], // Fmaj9
    [43, 50, 55, 57, 62], // G6sus
  ];
  const spaceBells: [number, number, number][] = [
    [0, 76, 3], [4, 79, 3], [6, 83, 2],
    [8, 79, 3], [12, 76, 2], [14, 74, 2],
    [16, 72, 3], [20, 76, 3], [22, 79, 2],
    [24, 74, 3], [28, 76, 2], [30, 79, 2],
  ];
  spaceChords.forEach((chord, bar) => {
    const base = bar * 8;
    chord.forEach((n, idx) => {
      spaceEvents.push({
        step: base,
        midi: n,
        dur: 7.8,
        vel: idx === 0 ? 0.28 : 0.12,
        inst: 'pad',
      });
    });
    // Gentle pulsating cosmic sub-bass
    for (let s = 0; s < 8; s += 2) {
      spaceEvents.push({
        step: base + s,
        midi: chord[0] - 12,
        dur: 1.6,
        vel: s === 0 ? 0.26 : 0.16,
        inst: 'bass',
      });
    }
  });
  for (const [step, midi, dur] of spaceBells) {
    spaceEvents.push({ step, midi, dur: dur + 1.5, vel: 0.24, inst: 'bell' });
  }

  // 5. Schnee-Alpen – Cozy winter music-box waltz + warm alpine strings in G Major (24 steps)
  const alpsEvents: MusicEvent[] = [];
  const alpsChords = [
    [55, 59, 62], // G
    [60, 64, 67], // C
    [57, 60, 64], // Am
    [50, 57, 62], // D
  ];
  const alpsMelody: [number, number, number][] = [
    [0, 79, 2], [2, 83, 1], [3, 86, 2], [5, 83, 1],
    [6, 84, 2], [8, 81, 1], [9, 79, 3],
    [12, 81, 2], [14, 79, 1], [15, 76, 2], [17, 79, 1],
    [18, 78, 3], [21, 74, 2], [23, 78, 1],
  ];
  alpsChords.forEach((chord, bar) => {
    const base = bar * 6;
    // Warm cozy string pad
    chord.forEach((n) => {
      alpsEvents.push({ step: base, midi: n, dur: 5.8, vel: 0.13, inst: 'pad' });
    });
    // Waltz bass on 1, delicate chords on 2 & 3
    alpsEvents.push({ step: base, midi: chord[0] - 12, dur: 2.2, vel: 0.28, inst: 'bass' });
    alpsEvents.push({ step: base + 2, midi: chord[1] + 12, dur: 1.4, vel: 0.14, inst: 'celesta' });
    alpsEvents.push({ step: base + 4, midi: chord[2] + 12, dur: 1.4, vel: 0.14, inst: 'celesta' });
  });
  for (const [step, midi, dur] of alpsMelody) {
    alpsEvents.push({ step, midi, dur: dur + 1.0, vel: 0.27, inst: 'bell' });
  }

  // 6. Mittelalter-Burg – Noble medieval lute & recorder melody in D Mixolydian (32 steps)
  const castleEvents: MusicEvent[] = [];
  const castleChords = [
    [50, 57, 62], // D5
    [48, 55, 60], // C5
    [55, 59, 62], // G
    [50, 57, 62], // D5
  ];
  const castleMelody: [number, number, number][] = [
    [0, 74, 2], [2, 76, 1], [3, 78, 1], [4, 79, 2], [6, 78, 2],
    [8, 76, 2], [10, 74, 1], [11, 72, 1], [12, 74, 2], [14, 76, 2],
    [16, 79, 2], [18, 78, 1], [19, 76, 1], [20, 74, 2], [22, 71, 2],
    [24, 74, 2], [26, 76, 1], [27, 74, 1], [28, 74, 4],
  ];
  castleChords.forEach((chord, bar) => {
    const base = bar * 8;
    // Cello fifth drone
    castleEvents.push({ step: base, midi: chord[0], dur: 7.6, vel: 0.18, inst: 'pad' });
    castleEvents.push({ step: base, midi: chord[1], dur: 7.6, vel: 0.11, inst: 'pad' });
    // Lute rhythmic accompaniment
    for (const st of [0, 2, 4, 6]) {
      castleEvents.push({
        step: base + st,
        midi: chord[st % 3] + (st === 4 ? 12 : 0),
        dur: 1.6,
        vel: 0.22,
        inst: 'pluck',
      });
    }
    castleEvents.push({ step: base, midi: 0, dur: 0.4, vel: 0.14, inst: 'perc' });
    castleEvents.push({ step: base + 4, midi: 0, dur: 0.4, vel: 0.1, inst: 'perc' });
  });
  for (const [step, midi, dur] of castleMelody) {
    castleEvents.push({ step, midi, dur, vel: 0.27, inst: 'flute' });
  }

  return {
    island: {
      id: 'island',
      title: 'Sonnige Insel-Melodie',
      bpm: 102,
      stepsPerBeat: 2,
      totalSteps: 32,
      ambience: 'ocean',
      events: islandEvents,
    },
    pirate: {
      id: 'pirate',
      title: 'Piraten-Shanty',
      bpm: 112,
      stepsPerBeat: 3,
      totalSteps: 24,
      ambience: 'ocean',
      events: pirateEvents,
    },
    forest: {
      id: 'forest',
      title: 'Zauberwald-Walzer',
      bpm: 88,
      stepsPerBeat: 2,
      totalSteps: 24,
      ambience: 'wind',
      events: forestEvents,
    },
    space: {
      id: 'space',
      title: 'Sternen-Traum',
      bpm: 78,
      stepsPerBeat: 2,
      totalSteps: 32,
      ambience: 'none',
      events: spaceEvents,
    },
    alps: {
      id: 'alps',
      title: 'Alpen-Spieluhr',
      bpm: 86,
      stepsPerBeat: 2,
      totalSteps: 24,
      ambience: 'wind',
      events: alpsEvents,
    },
    castle: {
      id: 'castle',
      title: 'Ritter-Laute',
      bpm: 104,
      stepsPerBeat: 2,
      totalSteps: 32,
      ambience: 'none',
      events: castleEvents,
    },
  };
}

export const WORLD_TRACKS: Record<WorldId, WorldTrackSpec> = buildWorldTracks();

/**
 * Seamless looping Web Audio API background music engine with warm filtering,
 * stereo delay reverb, soft nature ambience, smooth crossfades, and mute/duck support.
 */
export class BackgroundMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;

  private currentWorld: WorldId | null = null;
  private currentStep = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;
  private muted = false;
  private ducked = false;
  private isPlaying = false;

  private readonly targetVolume = 0.24;

  attachContext(ctx: AudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(this.muted ? 0.0001 : this.targetVolume, ctx.currentTime);
    master.connect(ctx.destination);

    // Warm studio lowpass to keep synthesized tones velvety and pleasant for kids & parents
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);
    filter.connect(master);

    // Lush soft feedback delay (acts like warm hall reverb)
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.28, ctx.currentTime);
    const fb = ctx.createGain();
    fb.gain.setValueAtTime(0.28, ctx.currentTime);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.22, ctx.currentTime);
    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.setValueAtTime(1900, ctx.currentTime);

    delay.connect(wetFilter);
    wetFilter.connect(fb);
    fb.connect(delay);
    wetFilter.connect(wetGain);
    wetGain.connect(master);

    this.masterGain = master;
    this.busFilter = filter;
    this.delayNode = delay;

    // Pre-generate 2s soft pink-ish noise buffer for gentle percussion & ocean/wind ambience
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 2;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 1.4;
    }
    this.noiseBuffer = buf;

    if (this.currentWorld && this.isPlaying) {
      this.startAmbience(WORLD_TRACKS[this.currentWorld].ambience);
      this.startScheduler();
    }
  }

  playWorld(worldId: WorldId): void {
    const switching = this.currentWorld !== worldId;
    this.currentWorld = worldId;
    this.isPlaying = true;

    if (!this.ctx) return;

    if (switching) {
      this.currentStep = 0;
      this.nextStepTime = this.ctx.currentTime + 0.06;
      this.startAmbience(WORLD_TRACKS[worldId].ambience);
    }

    this.updateMasterGain(0.4);
    this.startScheduler();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.updateMasterGain(0.22);
  }

  /**
   * Briefly dips music volume during win fanfare so celebration sounds shine.
   */
  duckTemporarily(durationMs = 1800): void {
    this.ducked = true;
    this.updateMasterGain(0.15);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.ducked = false;
        this.updateMasterGain(0.5);
      }, durationMs);
    }
  }

  stop(): void {
    this.isPlaying = false;
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopAmbience();
  }

  private updateMasterGain(fadeSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted
      ? 0.0001
      : this.ducked
        ? this.targetVolume * 0.32
        : this.targetVolume;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, Math.max(0.03, fadeSec / 3));
  }

  private stopAmbience(): void {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.ambienceSource = null;
    }
    if (this.ambienceGain) {
      try {
        this.ambienceGain.disconnect();
      } catch {
        // Ignore
      }
      this.ambienceGain = null;
    }
  }

  private startAmbience(kind: WorldTrackSpec['ambience']): void {
    this.stopAmbience();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || kind === 'none') {
      return;
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'ocean' ? 360 : 620, this.ctx.currentTime);
      filter.Q.setValueAtTime(kind === 'ocean' ? 0.7 : 1.4, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(kind === 'ocean' ? 0.065 : 0.04, this.ctx.currentTime);

      // Gentle slow LFO wave swell for ocean / breeze
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(kind === 'ocean' ? 0.14 : 0.18, this.ctx.currentTime);
      lfoGain.gain.setValueAtTime(kind === 'ocean' ? 0.03 : 0.018, this.ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start();
      lfo.start();
      this.ambienceSource = src;
      this.ambienceGain = gain;
    } catch {
      // Ignore ambience failures
    }
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || typeof window === 'undefined' || !this.ctx) {
      return;
    }
    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.05);
    this.schedulerId = window.setInterval(() => this.scheduleAhead(), 45);
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.isPlaying || !this.currentWorld) return;
    if (this.ctx.state !== 'running') return;

    const track = WORLD_TRACKS[this.currentWorld];
    const stepDuration = 60 / track.bpm / track.stepsPerBeat;
    const lookahead = 0.18;

    // Catch up cleanly if tab was backgrounded
    if (this.nextStepTime < this.ctx.currentTime - 0.5) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const stepIdx = this.currentStep;
      for (const ev of track.events) {
        if (ev.step === stepIdx) {
          this.triggerEvent(ev, this.nextStepTime, ev.dur * stepDuration);
        }
      }
      this.currentStep = (this.currentStep + 1) % track.totalSteps;
      this.nextStepTime += stepDuration;
    }
  }

  private triggerEvent(ev: MusicEvent, startTime: number, durSec: number): void {
    if (!this.ctx || !this.busFilter || !this.delayNode) return;

    if (ev.inst === 'perc') {
      this.playSoftPerc(startTime, ev.vel);
      return;
    }

    const freq = midiToFreq(ev.midi);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    let osc2: OscillatorNode | null = null;

    switch (ev.inst) {
      case 'marimba': {
        osc.type = 'sine';
        osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 4, startTime);
        const harmGain = this.ctx.createGain();
        harmGain.gain.setValueAtTime(ev.vel * 0.12, startTime);
        harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.08);
        osc2.connect(harmGain);
        harmGain.connect(this.busFilter);
        osc2.start(startTime);
        osc2.stop(startTime + 0.1);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.22, durSec));
        break;
      }
      case 'pluck': {
        osc.type = 'triangle';
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.28, durSec * 1.1));
        break;
      }
      case 'celesta':
      case 'bell': {
        osc.type = 'sine';
        osc2 = this.ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * (ev.inst === 'bell' ? 2.0 : 3.0), startTime);
        const shimmer = this.ctx.createGain();
        shimmer.gain.setValueAtTime(ev.vel * 0.18, startTime);
        shimmer.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.35, durSec * 0.65));
        osc2.connect(shimmer);
        shimmer.connect(this.delayNode);
        osc2.start(startTime);
        osc2.stop(startTime + Math.max(0.4, durSec));

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.55, durSec * 1.2));
        break;
      }
      case 'flute': {
        osc.type = 'triangle';
        const attack = Math.min(0.09, durSec * 0.35);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + attack);
        gain.gain.setValueAtTime(ev.vel * 0.85, startTime + Math.max(attack, durSec - 0.06));
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.08);
        break;
      }
      case 'pad': {
        osc.type = 'sine';
        const atk = Math.min(0.45, durSec * 0.3);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + atk);
        gain.gain.setValueAtTime(ev.vel * 0.9, startTime + Math.max(atk, durSec - 0.35));
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.25);
        break;
      }
      case 'bass': {
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(ev.vel, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.25, durSec));
        break;
      }
    }

    osc.frequency.setValueAtTime(freq, startTime);
    osc.connect(gain);
    gain.connect(this.busFilter);
    if (ev.inst !== 'bass') {
      gain.connect(this.delayNode);
    }

    const stopAt = startTime + Math.max(0.35, durSec + 0.35);
    osc.start(startTime);
    osc.stop(stopAt);
  }

  private playSoftPerc(startTime: number, vel: number): void {
    if (!this.ctx || !this.busFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, startTime);
    osc.frequency.exponentialRampToValueAtTime(72, startTime + 0.07);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vel, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.08);
    osc.connect(gain);
    gain.connect(this.busFilter);
    osc.start(startTime);
    osc.stop(startTime + 0.09);
  }
}
