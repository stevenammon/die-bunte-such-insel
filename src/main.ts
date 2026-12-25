import './styles/main.css';
import { SoundManager } from './game/audio';
import { ConfettiOverlay } from './game/confetti';
import { GameEngine } from './game/engine';
import { GAME_MODES } from './game/gameModes';
import { GameState } from './game/state';
import {
  getDefaultGraphicsQuality,
  setActiveGraphicsQuality,
} from './graphics/performanceProfile';
import { LEVELS } from './objects/catalog';
import type {
  Difficulty,
  GameMode,
  GraphicsQuality,
  TimeOfDay,
} from './types/game';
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

const MODE_ORDER: readonly GameMode[] = ['classic', 'quatsch', 'blitz', 'safari'];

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
    engine?.loadLevel(
      level,
      snap.difficulty,
      snap.roundSeed,
      snap.timeOfDay,
      snap.gameMode,
    );
  };

  // 1-second Blitz-Suche countdown loop (auto-pauses cleanly whenever overlays are open)
  window.setInterval(() => {
    const before = state.getSnapshot();
    if (
      before.gameMode !== 'blitz' ||
      !before.gameStarted ||
      before.winOpen ||
      before.levelsOpen ||
      before.albumOpen ||
      before.settingsOpen ||
      before.blitzEnded
    ) {
      return;
    }
    const ended = state.tickBlitzSecond();
    const after = state.getSnapshot();
    if (ended) {
      sound.playFanfare();
      confetti?.celebration();
      hud.showToast(`⏱️ Zeit um! Super gemacht: ⭐ ${after.blitzScore} Punkte!`);
    } else if (after.blitzTimeLeft <= 10 && after.blitzTimeLeft > 0) {
      sound.playBlitzTick(after.blitzTimeLeft <= 5);
    }
  }, 1000);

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

    // If this target is locked behind the world's Chain Puzzle, point straight to the trigger landmark!
    const existingTarget = engine
      ?.getActiveTargets()
      .find((t) => t.spec.id === chosen.id);
    if (existingTarget?.lockedByChainPuzzle) {
      const chain = engine?.getActiveChainPuzzle();
      state.setHint(chosen.id, 2);
      engine?.focusHint(chosen.id, 'fly');
      hud.showToast(
        chain?.hintText ?? '💡 Tipp: Tippe das leuchtende Wahrzeichen an!',
      );
      startHintCooldown(3);
      return;
    }
    if (existingTarget?.hiddenInDigMoundId) {
      state.setHint(chosen.id, 2);
      engine?.focusHint(chosen.id, 'fly');
      hud.showToast(`⛏️ Tippe 3× auf den Hügel für ${chosen.emoji} ${chosen.name}!`);
      startHintCooldown(3);
      return;
    }

    const sameTarget = snap.hintedId === chosen.id;

    if (snap.difficulty === 'profi' && snap.gameMode !== 'quatsch') {
      if (snap.audioSettings.profiSoundHints) {
        sound.playItemSound(chosen.id);
      }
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

    const isKniffligBeaconStage =
      snap.difficulty === 'knifflig' &&
      snap.gameMode !== 'quatsch' &&
      !(sameTarget && snap.hintStage === 1);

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

  const handleSelectGameMode = (mode: GameMode): void => {
    sound.playClick();
    if (state.setGameMode(mode)) {
      stopHintCooldown();
      syncEngineLevel();
      const meta = GAME_MODES.find((m) => m.id === mode);
      if (meta) {
        hud.showToast(`${meta.emoji} ${meta.label}: ${meta.description}`);
      }
    }
  };

  const hud = new HudController({
    onSelectDifficulty: handleSelectDifficulty,
    onCycleGameMode: () => {
      const cur = state.getSnapshot().gameMode;
      const next = MODE_ORDER[(MODE_ORDER.indexOf(cur) + 1) % MODE_ORDER.length];
      handleSelectGameMode(next);
    },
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
      hud.showToast('🔄 Alle Schätze & Rätsel neu gemischt!');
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
      const snap = state.getSnapshot();
      const level = state.getCurrentLevel();
      sound.playMusicForWorld(level.id);
      sound.preloadWorldVoices(
        level.id,
        level.items.map((i) => i.id),
      );
      if (snap.gameMode === 'quatsch') {
        hud.showToast(`🤪 Quatsch-Modus in „${level.name}“! Was gehört hier nicht hin?`);
      } else if (snap.gameMode === 'blitz') {
        hud.showToast(`⏱️ Blitz-Suche gestartet! 60 Sekunden – los geht's!`);
      } else if (snap.gameMode === 'safari') {
        hud.showToast(`📸 Foto-Safari! Tippe auf Schätze für echte 3D-Fotos!`);
      } else {
        hud.showToast(`Los geht's in „${level.name}“! 🎉`);
      }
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
    onSelectGameMode: handleSelectGameMode,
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
      hud.showToast('🗑️ Fortschritt & Foto-Album zurückgesetzt');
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
      let lastPropToastAt = 0;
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
          const snapBefore = state.getSnapshot();
          const res = state.markFound(target.spec.id);
          if (res.notActiveQuest) {
            sound.playClick();
            engine?.wobbleTarget(target.spec.id);
            hud.showToast('🔍 Erst die 3 gesuchten Schätze oben finden!');
            return;
          }
          if (!res.newlyFound) return;

          // Capture a genuine 3D Polaroid snapshot BEFORE the object jumps away in Foto-Safari mode!
          if (snapBefore.gameMode === 'safari' && engine) {
            hud.triggerShutterFlash();
            sound.playCameraShutter();
            void engine.captureSafariSnapshot(clientX, clientY).then((url) => {
              if (url) state.recordSafariPhoto(target.spec.id, url);
            });
          }

          engine?.markTargetFound(target.spec.id);

          if (target.spec.isQuatsch) {
            sound.playQuatschGiggle();
          } else if (snapBefore.gameMode !== 'safari') {
            sound.playItemSound(target.spec.id);
          }

          if (res.combo >= 2) {
            sound.playComboChime(res.combo);
          }

          confetti?.burst(res.combo >= 3 ? 52 : 36, clientX, clientY);

          if (target.spec.isQuatsch && target.spec.quatschQuip) {
            hud.showToast(target.spec.quatschQuip);
          } else if (snapBefore.gameMode === 'safari') {
            hud.showToast(`📸 Klick! Tolles 3D-Foto von ${target.spec.emoji} ${target.spec.name}!`);
          } else if (target.runaway) {
            hud.showToast(
              `🐾 Erwischt! ${target.spec.emoji} ${target.spec.name} gefangen!${res.combo >= 2 ? ` 🔥 ${res.combo}×` : ''}`,
            );
          } else if (snapBefore.gameMode === 'blitz') {
            hud.showToast(
              `⚡ +${res.pointsAdded} Pkt & +4s! ${target.spec.emoji} ${target.spec.name}`,
            );
          } else if (res.combo >= 2) {
            hud.showToast(
              `🔥 ${res.combo}× Kombo! ${target.spec.emoji} ${target.spec.name} gefunden! 🎉`,
            );
          } else {
            hud.showToast(
              `Super! ${target.spec.emoji} ${target.spec.name} gefunden! 🎉`,
            );
          }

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
        onDigMoundTapped: (mound) => {
          sound.playDigTap(mound.tapsRemaining, mound.kind);
          if (mound.cleared) {
            confetti?.burst(26, window.innerWidth * 0.5, window.innerHeight * 0.5);
            hud.showToast(`🎉 Super! ${mound.label} ${mound.actionVerb}!`);
          } else if (mound.tapsRemaining === 1) {
            hud.showToast(
              mound.kind === 'bubble' || mound.kind === 'energy'
                ? '🫧 Fast! Noch 1× antippen!'
                : '⛏️ Fast geschafft! Noch 1× graben!',
            );
          } else {
            hud.showToast(
              mound.kind === 'bubble' || mound.kind === 'energy'
                ? `🫧 Plopp! Noch ${mound.tapsRemaining}× tippen!`
                : `⛏️ Noch ${mound.tapsRemaining}× graben!`,
            );
          }
        },
        onChainPuzzleTriggered: (puzzle) => {
          sound.playChainTrigger(puzzle.worldId);
          confetti?.burst(32, window.innerWidth * 0.5, window.innerHeight * 0.45);
          hud.showToast(puzzle.actionToast);
        },
        onRunawayHop: () => {
          sound.playRunawayGiggle();
        },
        onWaterSurprise: () => {
          sound.playWaterSplash();
          hud.showToast('🐬 Platsch! Da springt ein fröhlicher Delfin!');
        },
        onSkySurprise: () => {
          sound.playClick();
          hud.showToast('✨ Glitzer-Sternenstaub am Himmel!');
        },
        onPropTapped: (obstacleId) => {
          sound.playPropSound(obstacleId);
          const now = performance.now();
          if (now - lastPropToastAt < 1400) return;
          let msg: string | null = null;
          if (obstacleId.includes('campfire')) {
            msg = '🔥 Knister, knister! Im Kessel blubbert eine leckere Suppe!';
          } else if (obstacleId.includes('mailbox')) {
            msg = '📬 Klingeling! Ein geheimer Schatzbrief im Briefkasten!';
          } else if (obstacleId.includes('sandcastle')) {
            msg = '🏖️ Eine tolle Sandburg mit bunten Fähnchen!';
          } else if (obstacleId.includes('fairy-picnic')) {
            msg = '🍄 Die Feen laden zum Zauber-Teepicknick ein!';
          } else if (obstacleId.includes('map-table')) {
            msg = '🗺️ Das rote X auf der Schatzkarte zeigt den Weg!';
          } else if (obstacleId.includes('snowman')) {
            msg = '⛄ Hallo Schneemann! Seine Karottennase wackelt!';
          } else if (obstacleId.includes('ski-lift')) {
            msg = '🚡 Kling! Die Bergbahn schwebt hoch zu den Gipfeln!';
          } else if (obstacleId.includes('digsite')) {
            msg = '🦴 Oho! Hier graben Forscher nach riesigen Dino-Knochen!';
          } else if (obstacleId.includes('bubble-clam')) {
            msg = '🫧 Blubb-blubb! Die Riesenmuschel pustet Perlenblasen!';
          } else if (obstacleId.includes('atlantis-temple-gate')) {
            msg = '🏛️ Die geheimnisvollen Runen von Atlantis leuchten auf!';
          } else if (obstacleId.includes('beehive')) {
            msg = '🐝 Summ-summ! Die fleißigen Bienen sammeln Honig!';
          } else if (obstacleId.includes('signpost')) {
            msg = '🪧 Folge den Wegen – überall gibt es etwas zu entdecken!';
          } else if (obstacleId.includes('lantern') || obstacleId.includes('beacon')) {
            msg = '🏮 Die Weglaterne funkelt dir den Pfad entlang!';
          }
          if (msg) {
            lastPropToastAt = now;
            hud.showToast(msg);
          }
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
