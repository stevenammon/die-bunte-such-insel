import './styles/main.css';
import { SoundManager } from './game/audio';
import { ConfettiOverlay } from './game/confetti';
import { GameEngine } from './game/engine';
import { GameState } from './game/state';
import {
  getDefaultGraphicsQuality,
  setActiveGraphicsQuality,
} from './graphics/performanceProfile';
import { LEVELS } from './objects/catalog';
import type { Difficulty, GraphicsQuality, TimeOfDay } from './types/game';
import {
  installGlobalErrorHandlers,
  showErrorBanner,
} from './ui/errorBanner';
import { HudController } from './ui/hud';
import { OverlaysController } from './ui/overlays';

const TIME_TOASTS: Record<TimeOfDay, string> = {
  day: '☀️ Sonniger Tag!',
  sunset: '🌅 Goldener Sonnenuntergang!',
  night: '🌙 Nacht-Modus – 🔦 Taschenlampe an!',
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
  sound.applySettings(state.getSnapshot().audioSettings);

  // Register lightweight offline PWA Service Worker in production
  if (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    window.location.protocol !== 'file:'
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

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
    const activeIds = new Set(snap.activeQuestIds);
    const seekable = level.items.filter(
      (i) => !snap.foundIds.has(i.id) && activeIds.has(i.id),
    );
    if (seekable.length === 0) return;

    const chosen = specificItemId
      ? seekable.find((i) => i.id === specificItemId)
      : snap.hintedId && seekable.some((i) => i.id === snap.hintedId)
        ? seekable.find((i) => i.id === snap.hintedId)
        : seekable[0];
    if (!chosen) return;

    sound.playHintSound();

    const sameTarget = snap.hintedId === chosen.id;

    if (snap.difficulty === 'profi') {
      // Optional sound clue in Profi mode (plays item's signature sound!)
      if (snap.audioSettings.profiSoundHints) {
        sound.playItemSound(chosen.id);
      }
      // Profi 3-stage hint: 1 = Hot/Cold Radar, 2 = Golden Sky-Beacon, 3 = Camera Fly
      if (!sameTarget || snap.hintStage === 0) {
        state.setHint(chosen.id, 1);
        engine?.focusHint(chosen.id, 'radar');
        hud.showToast(`🧭 Heiß-Kalt-Radar aktiv für ${chosen.name}!`);
        sound.speakSeekItem(chosen.id, chosen.name);
        startHintCooldown(3);
      } else if (snap.hintStage === 1) {
        state.setHint(chosen.id, 2);
        const target = engine?.focusHint(chosen.id, 'beacon');
        const dirText = target
          ? describeDirection(target.placedPos.x, target.placedPos.z)
          : 'gut versteckt';
        const hideClue = target?.hiddenInHideoutId
          ? ' (in einem raschelnden Versteck!)'
          : '';
        hud.showToast(`✨ Lichtstrahl! ${chosen.name} liegt ${dirText}${hideClue}`);
        sound.speakSeekItem(chosen.id, chosen.name);
        startHintCooldown(5);
      } else {
        state.setHint(chosen.id, 3);
        const target = engine?.focusHint(chosen.id, 'fly');
        hud.showToast(
          target?.hiddenInHideoutId
            ? `👀 Schau mal – tippe das Versteck an (${chosen.name})!`
            : `Schau mal nach: ${chosen.emoji} ${chosen.name}!`,
        );
        sound.speakHereItem(chosen.id, chosen.name);
        startHintCooldown(9);
      }
      return;
    }

    // Knifflig 2-stage hint: 1 = Golden Sky-Beacon, 2 = Camera Fly
    const isKniffligBeaconStage =
      snap.difficulty === 'knifflig' && !(sameTarget && snap.hintStage === 1);

    if (isKniffligBeaconStage) {
      state.setHint(chosen.id, 1);
      const target = engine?.focusHint(chosen.id, 'beacon');
      const dirText = target
        ? describeDirection(target.placedPos.x, target.placedPos.z)
        : 'gut versteckt';
      const hideClue = target?.hiddenInHideoutId
        ? ' (in einem Versteck!)'
        : '';
      hud.showToast(
        `✨ Lichtstrahl an! ${chosen.emoji} ${chosen.name} liegt ${dirText}${hideClue}`,
      );
      sound.speakSeekItem(chosen.id, chosen.name);
      startHintCooldown(4);
    } else {
      state.setHint(chosen.id, 2);
      const target = engine?.focusHint(chosen.id, 'fly');
      hud.showToast(
        target?.hiddenInHideoutId
          ? `👀 Tippe das Versteck an für ${chosen.emoji} ${chosen.name}!`
          : `Schau mal nach: ${chosen.emoji} ${chosen.name}!`,
      );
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
        diff === 'profi'
          ? '🔍 Profi-Modus: 3 Schattenrisse, 4 Verstecke & Radar!'
          : diff === 'knifflig'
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

      if (snap.hintCooldown <= 0) {
        triggerHint(itemId);
      } else {
        if (snap.difficulty === 'profi' && snap.audioSettings.profiSoundHints) {
          sound.playItemSound(item.id);
        }
        sound.speakSeekItem(item.id, item.name);
        hud.showToast(`🔍 Gesucht: ${item.emoji} ${item.name}`);
      }
    },
    onHintClick: () => triggerHint(),
    onOpenLevels: () => {
      sound.playClick();
      state.setLevelsOpen(true);
    },
    onOpenAlbum: () => {
      sound.playClick();
      state.setAlbumOpen(true);
    },
    onOpenSettings: () => {
      sound.playClick();
      state.setSettingsOpen(true);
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
    onCloseAlbum: () => {
      sound.playClick();
      state.setAlbumOpen(false);
    },
    onAlbumItemTap: (itemId, itemName) => {
      sound.playItemSound(itemId);
      sound.speakItemNameOnly(itemId, itemName);
    },
    onCloseSettings: () => {
      sound.playClick();
      state.setSettingsOpen(false);
    },
    onAudioSettingsChange: (patch) => {
      const prevQuality: GraphicsQuality =
        state.getSnapshot().audioSettings.graphicsQuality ??
        getDefaultGraphicsQuality();
      const updated = state.updateAudioSettings(patch);
      sound.applySettings(updated);
      engine?.setTiltShiftEnabled(updated.tiltShiftEnabled !== false);
      if (patch.graphicsQuality && patch.graphicsQuality !== prevQuality) {
        const nextQuality = patch.graphicsQuality;
        setActiveGraphicsQuality(nextQuality);
        engine?.setGraphicsQuality(nextQuality);
        // Reload current world cleanly when toggling mobile ('low') so water resolution,
        // particle density, and scanned landmark props adapt immediately.
        if (prevQuality === 'low' || nextQuality === 'low') {
          syncEngineLevel();
        }
        const labels: Record<GraphicsQuality, string> = {
          low: '⚡ Grafik: Schnell (Handy)',
          medium: '⚖️ Grafik: Ausgewogen',
          high: '✨ Grafik: Ultra (PC)',
        };
        hud.showToast(labels[nextQuality]);
      }
    },
    onResetAllProgress: () => {
      sound.playClick();
      state.resetAllProgress();
      syncEngineLevel();
      hud.showToast('🗑️ Fortschritt & Album zurückgesetzt');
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
    onOpenAlbumFromWin: () => {
      sound.playClick();
      state.setAlbumOpen(true);
    },
  });

  state.subscribe((snap) => {
    const level = state.getCurrentLevel();
    hud.render(snap, level);
    overlays.render(snap, level);
  });

  // 2. Initialize 3D WebGL Engine safely (errors never break UI interactivity)
  const initialQuality =
    state.getSnapshot().audioSettings.graphicsQuality ??
    getDefaultGraphicsQuality();
  setActiveGraphicsQuality(initialQuality);

  const canvasContainer = document.getElementById('game-canvas-container');
  if (canvasContainer) {
    try {
      engine = new GameEngine(canvasContainer, {
        isInputBlocked: () => {
          const snap = state.getSnapshot();
          return (
            !snap.gameStarted ||
            snap.levelsOpen ||
            snap.albumOpen ||
            snap.settingsOpen ||
            snap.winOpen
          );
        },
        onTargetFound: (target, clientX, clientY) => {
          const res = state.markFound(target.spec.id);
          if (res.notActiveQuest) {
            sound.playClick();
            engine?.wobbleTarget(target.spec.id);
            hud.showToast('🔍 Erst die 3 gesuchten Schätze oben finden!');
            return;
          }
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
        onBonusFound: (worldId, clientX, clientY) => {
          state.markBonusFound(worldId);
          sound.playFanfare();
          sound.speakBonusFound();
          confetti?.burst(55, clientX, clientY);
          confetti?.celebration();
          hud.showToast('🌈 WOW! Geheimes Goldenes Überraschungs-Ei entdeckt! 🥚✨');
        },
        onHideoutOpened: (hideout) => {
          sound.playHideoutOpen(hideout.kind);
          hud.showToast(`✨ Aha! ${hideout.label} geöffnet!`);
        },
        onPropTapped: (obstacleId) => {
          sound.playPropSound(obstacleId);
        },
        onCameraReset: () => {
          sound.playClick();
          hud.showToast('🎯 Übersicht zurückgesetzt');
        },
        onRadarUpdate: (temp, text) => {
          hud.setRadar(temp, text);
        },
      });
      engine.setTiltShiftEnabled(
        state.getSnapshot().audioSettings.tiltShiftEnabled !== false,
      );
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
