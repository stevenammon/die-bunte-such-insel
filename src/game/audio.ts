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

  private playTone(
    freq: number,
    type: OscillatorType = 'sine',
    duration = 0.18,
    delay = 0,
    vol = 0.16,
  ): void {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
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

  playHintSound(): void {
    this.unlock();
    this.playTone(660, 'sine', 0.18, 0, 0.14);
    this.playTone(880, 'sine', 0.25, 0.1, 0.14);
  }

  playFanfare(): void {
    this.unlock();
    this.music.duckTemporarily(1700);
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.56, 0.7];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.35, times[i], 0.2);
    });
  }
}
