import './styles/main.css';
import { SoundManager } from './game/audio';
import { ConfettiOverlay } from './game/confetti';
import { GameEngine } from './game/engine';
import { GameState } from './game/state';
import { LEVELS } from './objects/catalog';
import type { Difficulty } from './types/game';
import {
  installGlobalErrorHandlers,
  showErrorBanner,
} from './ui/errorBanner';
import { HudController } from './ui/hud';
import { OverlaysController } from './ui/overlays';

function bootstrap(): void {
  installGlobalErrorHandlers();

  // 1. Initialize pure state, audio, confetti & UI FIRST (works 100% independently of WebGL!)
  const state = new GameState(LEVELS);
  const sound = new SoundManager();

  const confettiCanvas = document.getElementById(
    'confetti-canvas',
  ) as HTMLCanvasElement | null;
  const confetti = confettiCanvas ? new ConfettiOverlay(confettiCanvas) : null;

  let engine: GameEngine | null = null;
  let hintTimer: number | null = null;

  const stopHintCooldown = (): void => {
    if (hintTimer !== null) {
      window.clearInterval(hintTimer);
      hintTimer = null;
    }
    state.setHintCooldown(0);
  };

  const startHintCooldown = (seconds: number): void => {
    stopHintCooldown();
    if (seconds <= 0) return;
    let remaining = seconds;
    state.setHintCooldown(remaining);
    hintTimer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        stopHintCooldown();
      } else {
        state.setHintCooldown(remaining);
      }
    }, 1000);
  };

  const syncEngineLevel = (): void => {
    const snap = state.getSnapshot();
    const level = state.getCurrentLevel();
    engine?.loadLevel(level, snap.difficulty);
  };

  const triggerHint = (specificItemId?: string): void => {
    const snap = state.getSnapshot();
    if (snap.hintCooldown > 0) return;

    const level = state.getCurrentLevel();
    const unfound = level.items.filter((i) => !snap.foundIds.has(i.id));
    if (unfound.length === 0) return;

    const chosen = specificItemId
      ? unfound.find((i) => i.id === specificItemId)
      : unfound[0];
    if (!chosen) return;

    sound.playHintSound();
    state.setHintedId(chosen.id);
    engine?.focusHint(chosen.id);
    hud.showToast(`Schau mal nach: ${chosen.emoji} ${chosen.name}!`);

    const cooldownSecs = snap.difficulty === 'knifflig' ? 8 : 3;
    startHintCooldown(cooldownSecs);
  };

  const handleSelectDifficulty = (diff: Difficulty): void => {
    sound.playClick();
    if (state.setDifficulty(diff)) {
      stopHintCooldown();
      syncEngineLevel();
      hud.showToast(
        diff === 'knifflig'
          ? '🧐 Knifflig-Modus aktiviert!'
          : '😊 Normal-Modus aktiviert!',
      );
    }
  };

  const hud = new HudController({
    onSelectDifficulty: handleSelectDifficulty,
    onCardClick: (itemId) => {
      const snap = state.getSnapshot();
      if (snap.foundIds.has(itemId)) return;
      triggerHint(itemId);
    },
    onHintClick: () => triggerHint(),
    onOpenLevels: () => {
      sound.playClick();
      state.setLevelsOpen(true);
    },
    onResetLevel: () => {
      sound.playClick();
      stopHintCooldown();
      state.resetCurrentLevel();
      syncEngineLevel();
      hud.showToast('Welt neu gemischt! 🔄');
    },
    onToggleMute: () => {
      const muted = state.toggleMute();
      sound.setMuted(muted);
      if (!muted) sound.playClick();
    },
  });

  const overlays = new OverlaysController(LEVELS, {
    onStartGame: () => {
      sound.unlock();
      sound.playClick();
      state.startGame();
      const level = state.getCurrentLevel();
      sound.playMusicForWorld(level.id);
      hud.showToast(`Los geht's in „${level.name}“! 🎉`);
    },
    onSelectLevel: (idx, closeOverlay) => {
      sound.playClick();
      stopHintCooldown();
      state.setLevel(idx);
      if (closeOverlay) {
        state.startGame();
      }
      syncEngineLevel();
      if (state.getSnapshot().gameStarted) {
        sound.playMusicForWorld(state.getCurrentLevel().id);
      }
    },
    onSelectDifficulty: handleSelectDifficulty,
    onCloseLevels: () => {
      sound.playClick();
      state.setLevelsOpen(false);
    },
    onNextLevel: () => {
      sound.playClick();
      stopHintCooldown();
      const nextIdx = (state.getSnapshot().currentLevelIdx + 1) % LEVELS.length;
      state.setLevel(nextIdx);
      state.startGame();
      syncEngineLevel();
      const level = state.getCurrentLevel();
      sound.playMusicForWorld(level.id);
      hud.showToast(`Auf geht's nach „${level.name}“! 🚀`);
    },
    onOpenLevelsFromWin: () => {
      sound.playClick();
      state.setLevelsOpen(true);
    },
  });

  // Subscribe UI to state updates immediately
  state.subscribe((snap) => {
    const level = state.getCurrentLevel();
    hud.render(snap, level);
    overlays.render(snap, level);
  });

  // 2. Initialize 3D WebGL Engine safely (errors never break UI interactivity)
  const canvasContainer = document.getElementById('game-canvas-container');
  if (canvasContainer) {
    try {
      engine = new GameEngine(canvasContainer, {
        isInputBlocked: () => {
          const snap = state.getSnapshot();
          return !snap.gameStarted || snap.levelsOpen || snap.winOpen;
        },
        onTargetFound: (target, clientX, clientY) => {
          const res = state.markFound(target.spec.id);
          if (!res.newlyFound) return;

          engine?.markTargetFound(target.spec.id);
          sound.playPopAndChime();
          confetti?.burst(36, clientX, clientY);
          hud.showToast(`Super! ${target.spec.emoji} ${target.spec.name} gefunden! 🎉`);

          if (res.wonLevel) {
            window.setTimeout(() => {
              sound.playFanfare();
              confetti?.celebration();
            }, 350);
          }
        },
      });
      syncEngineLevel();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showErrorBanner(
        `3D-Ansicht konnte nicht gestartet werden (${msg}). Menüs bleiben aktiv.`,
      );
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
