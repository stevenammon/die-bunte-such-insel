import voiceManifestJson from '../../public/voice/manifest.json';
import type { AudioSettings, WorldId } from '../types/game';
import { BackgroundMusicPlayer } from './music';

type VoiceManifest = Record<string, string>;

const VOICE_MANIFEST: VoiceManifest = voiceManifestJson;
const PRAISE_KEYS = ['praise_0', 'praise_1', 'praise_2', 'praise_3', 'praise_4'] as const;
const SEEK_KEYS = ['seek_0', 'seek_1'] as const;

/**
 * Scores available Web Speech API voices so modern Neural / Natural / Enhanced /
 * Google voices always beat robotic offline legacy voices (like eSpeak / Hedda).
 */
export function selectBestGermanVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const germanVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('de'));
  if (germanVoices.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = lang === 'de-de' ? 20 : 10;

    if (name.includes('natural') || name.includes('neural')) score += 100;
    if (name.includes('google')) score += 85;
    if (name.includes('premium') || name.includes('enhanced')) score += 75;
    if (name.includes('online')) score += 55;
    if (
      name.includes('tanja') ||
      name.includes('katja') ||
      name.includes('amala') ||
      name.includes('seraphina') ||
      name.includes('vicki') ||
      name.includes('petra') ||
      name.includes('anna')
    ) {
      score += 25;
    }
    if (
      name.includes('espeak') ||
      name.includes('compact') ||
      name.includes('mbrola') ||
      name.includes('festival') ||
      name.includes('hedda')
    ) {
      score -= 45;
    }
    if (!v.localService) score += 12;
    return score;
  };

  let best = germanVoices[0];
  let bestScore = scoreVoice(best);
  for (let i = 1; i < germanVoices.length; i++) {
    const candidate = germanVoices[i];
    const s = scoreVoice(candidate);
    if (s > bestScore) {
      best = candidate;
      bestScore = s;
    }
  }
  return best;
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicVol = 0.85;
  private voiceVol = 1.0;
  private sfxVol = 1.0;
  private readonly music = new BackgroundMusicPlayer();
  private pendingWorldMusic: WorldId | null = null;

  // Studio neural voiceover clip player (public/voice/manifest.json)
  private voiceBufferCache = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoiceSources: AudioBufferSourceNode[] = [];
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private voiceSequenceGen = 0;
  private praiseCursor = 0;
  private seekCursor = 0;

  // Cached smart fallback voice for Web Speech API
  private cachedBestVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerAttached = false;

  applySettings(settings: AudioSettings): void {
    this.musicVol = Math.max(0, Math.min(1, settings.musicVol));
    this.voiceVol = Math.max(0, Math.min(1, settings.voiceVol));
    this.sfxVol = Math.max(0, Math.min(1, settings.sfxVol));
    this.music.setVolumeScale(this.musicVol);
    if (this.voiceVol <= 0.01) {
      this.cancelSpeech();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.music.setMuted(muted);
    if (muted) {
      this.cancelSpeech();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    try {
      this.attachVoicesListener();
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtor) {
          this.ctx = new AudioCtor();
          this.music.attachContext(this.ctx);
          this.music.setVolumeScale(this.musicVol);
          this.music.setMuted(this.muted);
          if (this.pendingWorldMusic) {
            this.music.playWorld(this.pendingWorldMusic);
          }
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      // Audio is optional and must never break gameplay
    }
  }

  playMusicForWorld(worldId: WorldId): void {
    this.pendingWorldMusic = worldId;
    this.unlock();
    this.music.playWorld(worldId);
  }

  stopMusic(): void {
    this.pendingWorldMusic = null;
    this.music.stop();
  }

  /**
   * Quietly warms up common studio voice clips for the active world so responses feel instant.
   */
  preloadWorldVoices(worldId: WorldId, itemIds: readonly string[]): void {
    if (typeof fetch === 'undefined' || !this.ctx) return;
    const keys = [
      `world_${worldId}`,
      `win_${worldId}`,
      'bonus_found',
      ...PRAISE_KEYS.slice(0, 3),
      ...SEEK_KEYS,
      'here_0',
      ...itemIds.slice(0, 6).map((id) => `item_${id}`),
    ];
    for (const key of keys) {
      const url = VOICE_MANIFEST[key];
      if (url) {
        void this.loadVoiceBuffer(url);
      }
    }
  }

  speakFoundItem(itemId: string, itemName: string): void {
    const praiseKey = PRAISE_KEYS[this.praiseCursor % PRAISE_KEYS.length];
    this.praiseCursor += 1;
    void this.speakClips([praiseKey, `item_${itemId}`], `Super! ${itemName} gefunden!`);
  }

  speakItemNameOnly(itemId: string, itemName: string): void {
    void this.speakClips([`item_${itemId}`], itemName);
  }

  speakSeekItem(itemId: string, itemName: string): void {
    const seekKey = SEEK_KEYS[this.seekCursor % SEEK_KEYS.length];
    this.seekCursor += 1;
    void this.speakClips([seekKey, `item_${itemId}`], `Such mal ${itemName}!`);
  }

  speakHereItem(itemId: string, itemName: string): void {
    void this.speakClips(['here_0', `item_${itemId}`], `Schau mal hier! ${itemName}!`);
  }

  speakWorldWelcome(worldId: WorldId, worldName: string): void {
    void this.speakClips([`world_${worldId}`], `Willkommen in ${worldName}!`);
  }

  speakWorldWin(worldId: WorldId, worldName: string): void {
    void this.speakClips(
      [`win_${worldId}`],
      `Hurra! Du hast alle Schätze in ${worldName} gefunden!`,
    );
  }

  speakBonusFound(): void {
    void this.speakClips(
      ['bonus_found'],
      'Wow! Du hast das geheime goldene Überraschungs-Ei gefunden!',
    );
  }

  speakReshuffle(): void {
    void this.speakClips(['reshuffle'], 'Alle Schätze sind neu versteckt!');
  }

  /**
   * Plays one or more neural studio voice clips seamlessly in order via Web Audio
   * (with HTMLAudioElement fallback), falling back to smart Web Speech API only if offline.
   */
  async speakClips(keys: readonly string[], fallbackText: string): Promise<void> {
    if (this.muted || this.voiceVol <= 0.01) return;
    this.unlock();

    const gen = ++this.voiceSequenceGen;
    this.stopActiveVoiceBuffers();
    this.cancelBrowserSpeech();

    const urls = keys
      .map((k) => VOICE_MANIFEST[k])
      .filter((u): u is string => Boolean(u));

    if (urls.length === keys.length) {
      if (this.ctx && typeof fetch !== 'undefined') {
        try {
          const buffers = await Promise.all(urls.map((u) => this.loadVoiceBuffer(u)));
          if (gen !== this.voiceSequenceGen || this.muted || !this.ctx) return;

          if (buffers.every((b): b is AudioBuffer => b !== null)) {
            this.playVoiceBufferSequence(buffers);
            return;
          }
        } catch {
          // Fall through to HTMLAudioElement
        }
      }

      if (typeof Audio !== 'undefined' && gen === this.voiceSequenceGen && !this.muted) {
        const played = await this.playHtmlAudioSequence(urls, gen);
        if (played) return;
      }
    }

    if (gen !== this.voiceSequenceGen || this.muted) return;
    this.speakBrowserFallback(fallbackText);
  }

  speak(text: string): void {
    if (this.muted || this.voiceVol <= 0.01) return;
    this.voiceSequenceGen += 1;
    this.stopActiveVoiceBuffers();
    this.speakBrowserFallback(text);
  }

  cancelSpeech(): void {
    this.voiceSequenceGen += 1;
    this.stopActiveVoiceBuffers();
    this.cancelBrowserSpeech();
  }

  private playHtmlAudioSequence(urls: readonly string[], gen: number): Promise<boolean> {
    return new Promise((resolve) => {
      let idx = 0;
      const playNext = () => {
        if (gen !== this.voiceSequenceGen || this.muted) {
          resolve(true);
          return;
        }
        if (idx >= urls.length) {
          this.activeHtmlAudio = null;
          resolve(true);
          return;
        }
        const audio = new Audio(urls[idx]);
        audio.volume = Math.max(0, Math.min(1, 0.95 * this.voiceVol));
        this.activeHtmlAudio = audio;
        this.music.duckTemporarily(1800);

        audio.onended = () => {
          idx += 1;
          playNext();
        };
        audio.onerror = () => {
          this.activeHtmlAudio = null;
          resolve(false);
        };
        audio.play().catch(() => {
          this.activeHtmlAudio = null;
          resolve(false);
        });
      };
      playNext();
    });
  }

  private playVoiceBufferSequence(buffers: readonly AudioBuffer[]): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    let cursor = ctx.currentTime + 0.03;
    let totalDur = 0;

    for (let i = 0; i < buffers.length; i++) {
      const buf = buffers[i];
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.95 * this.voiceVol, cursor);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(cursor);
      this.activeVoiceSources.push(src);

      src.onended = () => {
        const idx = this.activeVoiceSources.indexOf(src);
        if (idx >= 0) this.activeVoiceSources.splice(idx, 1);
      };

      const gap = i < buffers.length - 1 ? 0.08 : 0;
      cursor += buf.duration + gap;
      totalDur += buf.duration + gap;
    }

    this.music.duckTemporarily(Math.max(1200, Math.round(totalDur * 1000 + 350)));
  }

  private stopActiveVoiceBuffers(): void {
    for (const src of this.activeVoiceSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeVoiceSources = [];

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeHtmlAudio = null;
    }
  }

  private async loadVoiceBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx || typeof fetch === 'undefined') return null;
    let cached = this.voiceBufferCache.get(url);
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
      this.voiceBufferCache.set(url, cached);
    }
    return cached;
  }

  private attachVoicesListener(): void {
    if (
      this.voicesListenerAttached ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    this.voicesListenerAttached = true;
    const refresh = () => {
      try {
        this.cachedBestVoice = selectBestGermanVoice(window.speechSynthesis.getVoices());
      } catch {
        // Ignore
      }
    };
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
  }

  private speakBrowserFallback(text: string): void {
    if (this.muted || this.voiceVol <= 0.01) return;
    try {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        return;
      }
      this.attachVoicesListener();
      const synth = window.speechSynthesis;
      synth.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'de-DE';
      utter.rate = 0.98;
      utter.pitch = 1.0;
      utter.volume = Math.max(0, Math.min(1, 0.92 * this.voiceVol));

      const best =
        this.cachedBestVoice ?? selectBestGermanVoice(synth.getVoices());
      if (best) {
        this.cachedBestVoice = best;
        utter.voice = best;
      }
      this.music.duckTemporarily(1600);
      synth.speak(utter);
    } catch {
      // Speech synthesis is optional
    }
  }

  private cancelBrowserSpeech(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType = 'sine',
    duration = 0.18,
    delay = 0,
    vol = 0.16,
    endFreq?: number,
  ): void {
    if (this.muted || !this.ctx || this.sfxVol <= 0.01) return;
    const scaledVol = Math.max(0.001, vol * this.sfxVol);
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(scaledVol, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch {
      // Ignore audio hardware failures
    }
  }

  playClick(): void {
    this.unlock();
    this.playTone(440, 'triangle', 0.08, 0, 0.1);
    this.playTone(587.33, 'sine', 0.09, 0.03, 0.08);
  }

  playPopAndChime(): void {
    this.unlock();
    this.playTone(523.25, 'triangle', 0.14, 0, 0.2);
    this.playTone(659.25, 'sine', 0.18, 0.07, 0.18);
    this.playTone(783.99, 'sine', 0.24, 0.14, 0.18);
    this.playTone(1046.5, 'sine', 0.32, 0.21, 0.14);
  }

  /**
   * Plays a playful thematic sound tailored to the found object (honk, quack,
   * bird chirp, rocket whoosh, coin jingle, magic glitter, bell ring, etc.).
   */
  playItemSound(itemId: string): void {
    this.unlock();
    if (this.muted) return;

    if (
      itemId === 'car' ||
      itemId === 'truck' ||
      itemId === 'rover' ||
      itemId === 'tractor'
    ) {
      // Friendly double toy-vehicle honk
      this.playTone(392, 'sawtooth', 0.11, 0, 0.09);
      this.playTone(493.88, 'sawtooth', 0.11, 0, 0.07);
      this.playTone(392, 'sawtooth', 0.14, 0.14, 0.09);
      this.playTone(493.88, 'sawtooth', 0.14, 0.14, 0.07);
      return;
    }

    if (itemId === 'duck' || itemId === 'chicken') {
      // Playful double quack / cluck
      this.playTone(520, 'sawtooth', 0.1, 0, 0.08, 340);
      this.playTone(560, 'sawtooth', 0.11, 0.13, 0.08, 360);
      return;
    }

    if (itemId === 'cow' || itemId === 'sheep') {
      // Friendly gentle farm moo / baa
      this.playTone(170, 'triangle', 0.32, 0, 0.14, 145);
      this.playTone(220, 'sine', 0.24, 0.08, 0.1, 185);
      return;
    }

    if (itemId === 'pig') {
      // Cute double oink
      this.playTone(290, 'sawtooth', 0.09, 0, 0.08, 410);
      this.playTone(310, 'sawtooth', 0.1, 0.12, 0.08, 430);
      return;
    }

    if (itemId === 'drum') {
      // Bouncy jungle bongo double beat
      this.playTone(190, 'triangle', 0.14, 0, 0.2, 110);
      this.playTone(255, 'triangle', 0.16, 0.13, 0.18, 150);
      return;
    }

    if (
      itemId === 'clownfish' ||
      itemId === 'seahorse' ||
      itemId === 'octopus' ||
      itemId === 'turtle' ||
      itemId === 'jellyfish' ||
      itemId === 'submarine'
    ) {
      // Playful underwater bubble bloop-bloop!
      this.playTone(340, 'sine', 0.11, 0, 0.14, 680);
      this.playTone(460, 'sine', 0.13, 0.11, 0.14, 920);
      return;
    }

    if (itemId === 'parrot' || itemId === 'owl' || itemId === 'penguin') {
      // Cheerful bird chirp / squawk
      this.playTone(880, 'triangle', 0.1, 0, 0.14, 1380);
      this.playTone(1180, 'triangle', 0.12, 0.12, 0.12, 920);
      return;
    }

    if (itemId === 'frog') {
      // Cute ribbit
      this.playTone(220, 'triangle', 0.09, 0, 0.16, 480);
      this.playTone(250, 'triangle', 0.11, 0.13, 0.14, 520);
      return;
    }

    if (
      itemId === 'dino' ||
      itemId === 'trex' ||
      itemId === 'triceratops' ||
      itemId === 'dragon' ||
      itemId === 'polarbear'
    ) {
      // Friendly playful rumble
      this.playTone(190, 'sawtooth', 0.22, 0, 0.1, 115);
      this.playTone(260, 'triangle', 0.16, 0.12, 0.12, 340);
      return;
    }

    if (itemId === 'rocket' || itemId === 'ufo' || itemId === 'laser' || itemId === 'meteor') {
      // Sci-fi zip / whoosh
      this.playTone(320, 'sine', 0.28, 0, 0.14, 1280);
      this.playTone(980, 'triangle', 0.18, 0.1, 0.1, 640);
      return;
    }

    if (
      itemId === 'chest' ||
      itemId === 'goldcoin' ||
      itemId === 'crown' ||
      itemId === 'seacrown' ||
      itemId === 'goblet' ||
      itemId === 'bell' ||
      itemId === 'key' ||
      itemId === 'pearl'
    ) {
      // Sparkling gold coin / bell jingle
      this.playTone(1318.5, 'sine', 0.22, 0, 0.16);
      this.playTone(1760, 'sine', 0.28, 0.08, 0.14);
      this.playTone(2093, 'sine', 0.34, 0.16, 0.11);
      return;
    }

    if (
      itemId === 'wand' ||
      itemId === 'potion' ||
      itemId === 'crystal' ||
      itemId === 'volcanogem' ||
      itemId === 'amber' ||
      itemId === 'spellbook' ||
      itemId === 'star' ||
      itemId === 'snowflake' ||
      itemId === 'unicorn'
    ) {
      // Magical ascending shimmer arpeggio
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
        this.playTone(f, 'sine', 0.24, i * 0.055, 0.12);
      });
      return;
    }

    // Default joyful discovery chime
    this.playPopAndChime();
  }

  /**
   * Playful tactile reaction sound when tapping decorative world props!
   */
  playPropSound(obstacleId: string): void {
    this.unlock();
    if (this.muted) return;

    if (obstacleId.includes('cannon')) {
      // Soft comic cannon "plopp-boom!"
      this.playTone(175, 'triangle', 0.24, 0, 0.22, 46);
      this.playTone(95, 'sine', 0.28, 0.02, 0.18, 38);
    } else if (obstacleId.includes('campfire')) {
      // Warm cozy fire crackle + bubbling pot pop
      this.playTone(220, 'triangle', 0.08, 0, 0.12, 340);
      this.playTone(480, 'sine', 0.09, 0.06, 0.1, 640);
      this.playTone(310, 'sine', 0.11, 0.13, 0.09, 520);
    } else if (obstacleId.includes('mailbox')) {
      // Cheerful mailbox flag "pling-pling!"
      this.playTone(784, 'sine', 0.16, 0, 0.14);
      this.playTone(1046.5, 'sine', 0.24, 0.09, 0.15);
    } else if (
      obstacleId.includes('clam') ||
      obstacleId.includes('atlantis') ||
      obstacleId.includes('well')
    ) {
      // Playful underwater bubble bloop-bloop!
      this.playTone(310, 'sine', 0.12, 0, 0.13, 620);
      this.playTone(430, 'sine', 0.14, 0.08, 0.13, 860);
    } else if (obstacleId.includes('beehive')) {
      // Gentle playful bee buzz-hum
      this.playTone(240, 'triangle', 0.14, 0, 0.1, 290);
      this.playTone(285, 'triangle', 0.14, 0.11, 0.09, 250);
    } else if (
      obstacleId.includes('lantern') ||
      obstacleId.includes('beacon') ||
      obstacleId.includes('crystal') ||
      obstacleId.includes('picnic')
    ) {
      // Magical sparkle chime
      this.playTone(880, 'sine', 0.18, 0, 0.11);
      this.playTone(1174.66, 'sine', 0.2, 0.07, 0.1);
      this.playTone(1318.5, 'sine', 0.24, 0.14, 0.09);
    } else if (obstacleId.includes('snowman') || obstacleId.includes('ski-lift')) {
      // Crisp wintry sleigh-bell chime
      this.playTone(1046.5, 'sine', 0.14, 0, 0.11);
      this.playTone(1567.98, 'sine', 0.22, 0.08, 0.1);
    } else if (obstacleId.includes('lighthouse') || obstacleId.includes('windmill')) {
      // Maritime / breezy bell ping
      this.playTone(659.25, 'sine', 0.3, 0, 0.14);
      this.playTone(987.77, 'sine', 0.26, 0.08, 0.1);
    } else if (
      obstacleId.includes('palm') ||
      obstacleId.includes('oak') ||
      obstacleId.includes('pine') ||
      obstacleId.includes('tree') ||
      obstacleId.includes('mushroom')
    ) {
      // Gentle playful leaf pop / rustle
      this.playTone(320, 'sine', 0.09, 0, 0.09, 440);
      this.playTone(460, 'triangle', 0.08, 0.05, 0.07, 360);
    } else {
      // Cheerful wooden/stone knock
      this.playTone(280, 'triangle', 0.08, 0, 0.11, 210);
    }
  }

  /**
   * Satisfying reveal sound when opening an interactive hideout (crate, bush, barrel, pod).
   */
  playHideoutOpen(kind: string): void {
    this.unlock();
    if (this.muted) return;

    if (kind === 'bush' || kind === 'snow_bush' || kind === 'haystack') {
      // Soft rustle + cheerful reveal pop
      this.playTone(280, 'triangle', 0.1, 0, 0.1, 460);
      this.playTone(420, 'sine', 0.12, 0.06, 0.12, 680);
      this.playTone(784, 'sine', 0.18, 0.12, 0.11);
    } else if (kind === 'pod') {
      // Sci-fi hatch open whoosh + chime
      this.playTone(240, 'sine', 0.16, 0, 0.11, 620);
      this.playTone(880, 'triangle', 0.2, 0.1, 0.11);
    } else {
      // Wooden crate/barrel creak + pop!
      this.playTone(210, 'triangle', 0.12, 0, 0.13, 320);
      this.playTone(523.25, 'sine', 0.16, 0.09, 0.13);
      this.playTone(659.25, 'sine', 0.18, 0.15, 0.11);
    }
  }

  playHintSound(): void {
    this.unlock();
    this.playTone(660, 'sine', 0.18, 0, 0.14);
    this.playTone(880, 'sine', 0.25, 0.1, 0.14);
  }

  playFanfare(): void {
    this.unlock();
    this.music.duckTemporarily(1900);
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.56, 0.7];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.35, times[i], 0.2);
    });
  }

  /** Silly comic spring-boing + playful giggle notes for Quatsch-Modus discoveries! */
  playQuatschGiggle(): void {
    this.unlock();
    if (this.muted) return;
    this.playTone(260, 'triangle', 0.16, 0, 0.17, 680);
    this.playTone(587.33, 'sine', 0.1, 0.12, 0.15, 783.99);
    this.playTone(698.46, 'sine', 0.1, 0.21, 0.15, 987.77);
    this.playTone(880, 'sine', 0.18, 0.3, 0.15, 1174.66);
  }

  /** Crisp mechanical camera shutter click + cheerful snapshot chime for Foto-Safari! */
  playCameraShutter(): void {
    this.unlock();
    if (this.muted) return;
    this.playTone(1400, 'square', 0.025, 0, 0.09, 320);
    this.playTone(950, 'triangle', 0.035, 0.04, 0.11, 220);
    this.playTone(1046.5, 'sine', 0.2, 0.1, 0.12);
    this.playTone(1318.5, 'sine', 0.22, 0.17, 0.11);
  }

  /** Satisfying multi-tap digging / bubble-popping feedback! */
  playDigTap(tapsRemaining: number, kind: string): void {
    this.unlock();
    if (this.muted) return;
    if (kind === 'bubble' || kind === 'energy') {
      if (tapsRemaining <= 0) {
        this.playTone(380, 'sine', 0.12, 0, 0.18, 1280);
        this.playTone(880, 'triangle', 0.22, 0.08, 0.15);
      } else {
        const base = tapsRemaining === 2 ? 420 : 580;
        this.playTone(base, 'sine', 0.1, 0, 0.14, base * 1.45);
      }
      return;
    }
    if (tapsRemaining <= 0) {
      this.playTone(260, 'triangle', 0.12, 0, 0.16, 540);
      this.playTone(659.25, 'sine', 0.18, 0.08, 0.15);
      this.playTone(987.77, 'sine', 0.24, 0.15, 0.15);
    } else {
      const pitch = tapsRemaining === 2 ? 220 : 300;
      this.playTone(pitch, 'triangle', 0.09, 0, 0.14, pitch * 0.72);
      this.playTone(pitch * 1.6, 'sine', 0.07, 0.04, 0.09, pitch * 2.1);
    }
  }

  /** Dramatic, kid-friendly cause-and-effect trigger sound for each world's Chain Puzzle! */
  playChainTrigger(worldId: WorldId): void {
    this.unlock();
    if (this.muted) return;
    if (worldId === 'pirate' || worldId === 'dino') {
      this.playTone(150, 'triangle', 0.34, 0, 0.24, 42);
      this.playTone(85, 'sine', 0.38, 0.02, 0.2, 34);
      this.playTone(420, 'sine', 0.32, 0.14, 0.11, 760);
    } else if (worldId === 'reef') {
      this.playTone(1174.66, 'sine', 0.35, 0, 0.16);
      this.playTone(783.99, 'sine', 0.28, 0.14, 0.12, 1046.5);
    } else if (worldId === 'space' || worldId === 'forest') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.playTone(f, 'sine', 0.24, i * 0.055, 0.13);
      });
    } else {
      this.playTone(587.33, 'triangle', 0.22, 0, 0.16);
      this.playTone(880, 'sine', 0.26, 0.1, 0.15);
      this.playTone(1174.66, 'sine', 0.3, 0.2, 0.14);
    }
  }

  /** Cheeky playful chirp when a runaway animal hops to a new spot! */
  playRunawayGiggle(): void {
    this.unlock();
    if (this.muted) return;
    this.playTone(520, 'sine', 0.07, 0, 0.08, 760);
    this.playTone(680, 'sine', 0.08, 0.07, 0.08, 920);
  }

  /** Sparkling water splash + happy dolphin chirp when tapping ocean/moat water! */
  playWaterSplash(): void {
    this.unlock();
    if (this.muted) return;
    this.playTone(340, 'sine', 0.14, 0, 0.11, 780);
    this.playTone(780, 'sine', 0.12, 0.1, 0.1, 1220);
    this.playTone(260, 'triangle', 0.16, 0.16, 0.1, 140);
  }

  /** Rising pentatonic combo chime for quick consecutive discoveries! */
  playComboChime(combo: number): void {
    this.unlock();
    if (this.muted || combo < 2) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const startIdx = Math.min(scale.length - 3, combo - 2);
    for (let i = 0; i < 3; i++) {
      this.playTone(scale[startIdx + i], 'sine', 0.22, i * 0.065, 0.14);
    }
  }

  /** Gentle countdown pulse during the final 10 seconds of Blitz-Suche! */
  playBlitzTick(urgent: boolean): void {
    this.unlock();
    if (this.muted) return;
    this.playTone(urgent ? 880 : 660, 'triangle', 0.06, 0, urgent ? 0.1 : 0.06);
  }
}
