import type { WorldId } from '../types/game';
import { BackgroundMusicPlayer } from './music';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private readonly music = new BackgroundMusicPlayer();
  private pendingWorldMusic: WorldId | null = null;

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
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtor) {
          this.ctx = new AudioCtor();
          this.music.attachContext(this.ctx);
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
   * Kid-friendly German voice readout via Web Speech API (zero external deps,
   * respects mute, cancels overlapping speech cleanly on rapid taps).
   */
  speak(text: string): void {
    if (this.muted) return;
    try {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'de-DE';
      utter.rate = 0.96;
      utter.pitch = 1.08;
      utter.volume = 0.92;

      const voices = synth.getVoices();
      const german =
        voices.find((v) => v.lang.toLowerCase().startsWith('de') && v.localService) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('de'));
      if (german) {
        utter.voice = german;
      }
      this.music.duckTemporarily(1500);
      synth.speak(utter);
    } catch {
      // Speech synthesis is optional
    }
  }

  cancelSpeech(): void {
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
    if (this.muted || !this.ctx) return;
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
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.018);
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

    if (itemId === 'car' || itemId === 'truck' || itemId === 'rover') {
      // Friendly double toy-car honk
      this.playTone(392, 'sawtooth', 0.11, 0, 0.09);
      this.playTone(493.88, 'sawtooth', 0.11, 0, 0.07);
      this.playTone(392, 'sawtooth', 0.14, 0.14, 0.09);
      this.playTone(493.88, 'sawtooth', 0.14, 0.14, 0.07);
      return;
    }

    if (itemId === 'duck') {
      // Playful double duck quack
      this.playTone(520, 'sawtooth', 0.1, 0, 0.08, 340);
      this.playTone(560, 'sawtooth', 0.11, 0.13, 0.08, 360);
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

    if (itemId === 'dino' || itemId === 'dragon' || itemId === 'polarbear') {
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
      itemId === 'goblet' ||
      itemId === 'bell' ||
      itemId === 'key'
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
}
