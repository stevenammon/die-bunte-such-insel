import './styles/main.css';
import { SoundManager } from './game/audio';
import { ConfettiOverlay } from './game/confetti';
import { GameEngine } from './game/engine';
import { GameState } from './game/state';
import { LEVELS } from './objects/catalog';
import type { Difficulty, TimeOfDay } from './types/game';
import {
  installGlobalErrorHandlers,
  showErrorBanner,
} from './ui/errorBanner';
import { HudController } from './ui/hud';
import { OverlaysController } from './ui/overlays';

const TIME_TOASTS: Record<TimeOfDay, string> = {
  day: '☀️ Sonniger Tag!',
  sunset: '🌅 Goldener Sonnenuntergang!',
  night: '🌙 Magische Sternennacht!',
};

function describeDirection(x: number, z: number): string {
  const lr = x < -1.4 ? 'links' : x > 1.4 ? 'rechts' : 'in der Mitte';
  const fb = z < -1.4 ? 'hinten' : z > 1.4 ? 'vorne' : '';
  return fb ? `${fb} ${lr}` : lr;
}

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
    engine?.loadLevel(level, snap.difficulty, snap.roundSeed, snap.timeOfDay);
  };

  const triggerHint = (specificItemId?: string): void => {
    const snap = state.getSnapshot();
    if (snap.hintCooldown > 0) return;

    const level = state.getCurrentLevel();
    const unfound = level.items.filter((i) => !snap.foundIds.has(i.id));
    if (unfound.length === 0) return;

    const chosen = specificItemId
      ? unfound.find((i) => i.id === specificItemId)
      : snap.hintedId && unfound.some((i) => i.id === snap.hintedId)
        ? unfound.find((i) => i.id === snap.hintedId)
        : unfound[0];
    if (!chosen) return;

    sound.playHintSound();

    // Tiered hint in Knifflig: stage 1 = golden sky-beacon + directional clue, stage 2 = direct camera fly!
    const isKniffligBeaconStage =
      snap.difficulty === 'knifflig' &&
      !(snap.hintedId === chosen.id && snap.hintStage === 1);

    if (isKniffligBeaconStage) {
      state.setHint(chosen.id, 1);
      const target = engine?.focusHint(chosen.id, 'beacon');
      const dirText = target
        ? describeDirection(target.placedPos.x, target.placedPos.z)
        : 'gut versteckt';
      hud.showToast(
        `✨ Lichtstrahl an! ${chosen.emoji} ${chosen.name} liegt ${dirText}!`,
      );
      sound.speakSeekItem(chosen.id, chosen.name);
      startHintCooldown(4);
    } else {
      state.setHint(chosen.id, 2);
      engine?.focusHint(chosen.id, 'fly');
      hud.showToast(`Schau mal nach: ${chosen.emoji} ${chosen.name}!`);
      sound.speakHereItem(chosen.id, chosen.name);
      startHintCooldown(snap.difficulty === 'knifflig' ? 8 : 3);
    }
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
      const item = state.getCurrentLevel().items.find((i) => i.id === itemId);
      if (!item) return;

      // Always read the item name aloud for the 4-year-old!
      if (snap.hintCooldown <= 0) {
        triggerHint(itemId);
      } else {
        sound.speakSeekItem(item.id, item.name);
        hud.showToast(`🔍 Gesucht: ${item.emoji} ${item.name}`);
      }
    },
    onHintClick: () => triggerHint(),
    onOpenLevels: () => {
      sound.playClick();
      state.setLevelsOpen(true);
    },
    onResetLevel: () => {
      sound.playClick();
      stopHintCooldown();
      state.resetCurrentLevel(true);
      syncEngineLevel();
      hud.showToast('🔄 Alle Schätze neu versteckt!');
      sound.speakReshuffle();
    },
    onCycleTimeOfDay: () => {
      sound.playClick();
      const next = state.cycleTimeOfDay();
      engine?.setTimeOfDay(next);
      hud.showToast(TIME_TOASTS[next]);
    },
    onCameraReset: () => {
      sound.playClick();
      engine?.resetCamera();
      hud.showToast('🎯 Übersicht zurückgesetzt');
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
      sound.preloadWorldVoices(
        level.id,
        level.items.map((i) => i.id),
      );
      hud.showToast(`Los geht's in „${level.name}“! 🎉`);
      sound.speakWorldWelcome(level.id, level.name);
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
        const level = state.getCurrentLevel();
        sound.playMusicForWorld(level.id);
        sound.preloadWorldVoices(
          level.id,
          level.items.map((i) => i.id),
        );
        sound.speakWorldWelcome(level.id, level.name);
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
      sound.preloadWorldVoices(
        level.id,
        level.items.map((i) => i.id),
      );
      hud.showToast(`Auf geht's nach „${level.name}“! 🚀`);
      sound.speakWorldWelcome(level.id, level.name);
    },
    onOpenLevelsFromWin: () => {
      sound.playClick();
      state.setLevelsOpen(true);
    },
  });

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
          sound.playItemSound(target.spec.id);
          confetti?.burst(36, clientX, clientY);
          hud.showToast(
            `Super! ${target.spec.emoji} ${target.spec.name} gefunden! 🎉`,
          );

          if (res.wonLevel) {
            const currentWorld = state.getCurrentLevel();
            window.setTimeout(() => {
              sound.playFanfare();
              confetti?.celebration();
              sound.speakWorldWin(currentWorld.id, currentWorld.name);
            }, 350);
          } else {
            sound.speakFoundItem(target.spec.id, target.spec.name);
          }
        },
        onPropTapped: (obstacleId) => {
          sound.playPropSound(obstacleId);
        },
        onCameraReset: () => {
          sound.playClick();
          hud.showToast('🎯 Übersicht zurückgesetzt');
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
