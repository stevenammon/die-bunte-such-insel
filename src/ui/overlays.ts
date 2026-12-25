import type { GameSnapshot } from '../game/state';
import { getDefaultGraphicsQuality } from '../graphics/performanceProfile';
import type {
  AudioSettings,
  Difficulty,
  GameMode,
  GraphicsQuality,
  WorldConfig,
} from '../types/game';

export interface OverlayActions {
  onStartGame: () => void;
  onSelectLevel: (idx: number, closeOverlay: boolean) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onCloseLevels: () => void;
  onCloseAlbum: () => void;
  onAlbumItemTap: (itemId: string, itemName: string) => void;
  onCloseSettings: () => void;
  onAudioSettingsChange: (patch: Partial<AudioSettings>) => void;
  onResetAllProgress: () => void;
  onNextLevel: () => void;
  onOpenLevelsFromWin: () => void;
  onOpenAlbumFromWin: () => void;
}

export class OverlaysController {
  private readonly startOverlay = document.getElementById('start-overlay');
  private readonly levelsOverlay = document.getElementById('levels-overlay');
  private readonly albumOverlay = document.getElementById('album-overlay');
  private readonly settingsOverlay = document.getElementById('settings-overlay');
  private readonly winOverlay = document.getElementById('win-overlay');
  private readonly startGrid = document.getElementById('start-level-grid');
  private readonly modalGrid = document.getElementById('modal-level-grid');
  private readonly albumSummary = document.getElementById('album-summary');
  private readonly albumList = document.getElementById('album-list');
  private readonly winText = document.getElementById('win-text');

  private readonly volMusic = document.getElementById('vol-music') as HTMLInputElement | null;
  private readonly volVoice = document.getElementById('vol-voice') as HTMLInputElement | null;
  private readonly volSfx = document.getElementById('vol-sfx') as HTMLInputElement | null;
  private readonly volMusicVal = document.getElementById('vol-music-val');
  private readonly volVoiceVal = document.getElementById('vol-voice-val');
  private readonly volSfxVal = document.getElementById('vol-sfx-val');
  private readonly selGraphicsQuality = document.getElementById(
    'sel-graphics-quality',
  ) as HTMLSelectElement | null;
  private readonly chkProfiSound = document.getElementById(
    'chk-profi-sound',
  ) as HTMLInputElement | null;
  private readonly chkTiltShift = document.getElementById(
    'chk-tilt-shift',
  ) as HTMLInputElement | null;

  private readonly levels: readonly WorldConfig[];
  private readonly actions: OverlayActions;
  private lastAlbumDigest = '';

  constructor(levels: readonly WorldConfig[], actions: OverlayActions) {
    this.levels = levels;
    this.actions = actions;

    // Start overlay controls
    document
      .getElementById('btn-start')
      ?.addEventListener('click', () => this.actions.onStartGame());

    document
      .querySelectorAll<HTMLButtonElement>('#modal-diff-toggle .diff-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const diff = btn.dataset.diff as Difficulty | undefined;
          if (diff === 'normal' || diff === 'knifflig' || diff === 'profi') {
            this.actions.onSelectDifficulty(diff);
          }
        });
      });

    document
      .querySelectorAll<HTMLButtonElement>('.mode-toggle .mode-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode as GameMode | undefined;
          if (
            mode === 'classic' ||
            mode === 'quatsch' ||
            mode === 'blitz' ||
            mode === 'safari'
          ) {
            this.actions.onSelectGameMode(mode);
          }
        });
      });

    // Level picker controls
    document
      .getElementById('btn-close-levels')
      ?.addEventListener('click', () => this.actions.onCloseLevels());

    // Album controls
    document
      .getElementById('btn-close-album')
      ?.addEventListener('click', () => this.actions.onCloseAlbum());

    // Settings controls
    document
      .getElementById('btn-close-settings')
      ?.addEventListener('click', () => this.actions.onCloseSettings());

    this.volMusic?.addEventListener('input', () => {
      const val = Number(this.volMusic?.value ?? 85) / 100;
      this.actions.onAudioSettingsChange({ musicVol: val });
    });
    this.volVoice?.addEventListener('input', () => {
      const val = Number(this.volVoice?.value ?? 100) / 100;
      this.actions.onAudioSettingsChange({ voiceVol: val });
    });
    this.volSfx?.addEventListener('input', () => {
      const val = Number(this.volSfx?.value ?? 100) / 100;
      this.actions.onAudioSettingsChange({ sfxVol: val });
    });
    this.selGraphicsQuality?.addEventListener('change', () => {
      const val = this.selGraphicsQuality?.value as GraphicsQuality | undefined;
      if (val === 'low' || val === 'medium' || val === 'high') {
        this.actions.onAudioSettingsChange({ graphicsQuality: val });
      }
    });
    this.chkProfiSound?.addEventListener('change', () => {
      this.actions.onAudioSettingsChange({
        profiSoundHints: Boolean(this.chkProfiSound?.checked),
      });
    });
    this.chkTiltShift?.addEventListener('change', () => {
      this.actions.onAudioSettingsChange({
        tiltShiftEnabled: Boolean(this.chkTiltShift?.checked),
      });
    });

    document
      .getElementById('btn-clear-progress')
      ?.addEventListener('click', () => {
        const ok =
          typeof window === 'undefined' ||
          window.confirm('Wirklich alle Sterne, Fotos und das Schatz-Album zurücksetzen?');
        if (ok) {
          this.actions.onResetAllProgress();
        }
      });

    // Win overlay controls
    document
      .getElementById('btn-next-level')
      ?.addEventListener('click', () => this.actions.onNextLevel());
    document
      .getElementById('btn-win-album')
      ?.addEventListener('click', () => this.actions.onOpenAlbumFromWin());
    document
      .getElementById('btn-win-levels')
      ?.addEventListener('click', () => this.actions.onOpenLevelsFromWin());

    this.buildLevelGrid(this.startGrid, false);
    this.buildLevelGrid(this.modalGrid, true);
  }

  private buildLevelGrid(container: HTMLElement | null, closeOnSelect: boolean): void {
    if (!container) return;
    container.innerHTML = '';
    this.levels.forEach((lvl, idx) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'level-tile';
      tile.dataset.levelIdx = String(idx);
      tile.innerHTML = `
        <span class="lt-emoji">${lvl.emoji}</span>
        <span class="lt-name">${lvl.name}</span>
        <span class="lt-count">${lvl.items.length} Schätze</span>
      `;
      tile.addEventListener('click', () => {
        this.actions.onSelectLevel(idx, closeOnSelect);
      });
      container.appendChild(tile);
    });
  }

  private renderAlbum(snapshot: GameSnapshot): void {
    if (!this.albumList) return;
    const photoKeys = Object.keys(snapshot.safariPhotos);
    const digest = `${snapshot.discoveredItemIds.size}:${snapshot.discoveredBonusWorlds.size}:${photoKeys.length}`;
    if (digest === this.lastAlbumDigest) return;
    this.lastAlbumDigest = digest;

    const totalItems = this.levels.reduce((acc, l) => acc + l.items.length, 0);
    if (this.albumSummary) {
      const photoNote =
        photoKeys.length > 0 ? ` · 📸 ${photoKeys.length} 3D-Fotos` : '';
      this.albumSummary.textContent = `${snapshot.discoveredItemIds.size} von ${totalItems} Schätzen · ${snapshot.discoveredBonusWorlds.size} / ${this.levels.length} Gold-Eier${photoNote}`;
    }

    this.albumList.innerHTML = '';
    for (const lvl of this.levels) {
      const section = document.createElement('section');
      section.className = 'album-world';

      const foundInWorld = lvl.items.filter((i) =>
        snapshot.discoveredItemIds.has(i.id),
      ).length;
      const hasBonus = snapshot.discoveredBonusWorlds.has(lvl.id);

      const head = document.createElement('div');
      head.className = 'album-world-head';
      head.innerHTML = `
        <span>${lvl.emoji} ${lvl.name} (${foundInWorld}/${lvl.items.length})</span>
        <span class="album-bonus-tag">${hasBonus ? '🥚 Gold-Ei entdeckt!' : '🥚 Versteckt'}</span>
      `;
      section.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'album-grid';

      for (const item of lvl.items) {
        const unlocked = snapshot.discoveredItemIds.has(item.id);
        const photoUrl = snapshot.safariPhotos[item.id];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = unlocked
          ? photoUrl
            ? 'album-item has-photo'
            : 'album-item'
          : 'album-item locked';
        btn.disabled = !unlocked;
        if (unlocked && photoUrl) {
          btn.innerHTML = `<img class="album-photo" src="${photoUrl}" alt="${item.name}" /><span class="ai-name">${item.emoji} ${item.name}</span>`;
        } else if (unlocked) {
          btn.innerHTML = `<span class="ai-emoji">${item.emoji}</span><span class="ai-name">${item.name}</span>`;
        } else {
          btn.innerHTML = `<span class="ai-emoji">❓</span><span class="ai-name">Versteckt</span>`;
        }
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.actions.onAlbumItemTap(item.id, item.name);
          });
        }
        grid.appendChild(btn);
      }

      section.appendChild(grid);
      this.albumList.appendChild(section);
    }
  }

  render(snapshot: GameSnapshot, currentLevel: WorldConfig): void {
    this.startOverlay?.classList.toggle('hidden', snapshot.gameStarted);
    this.levelsOverlay?.classList.toggle('hidden', !snapshot.levelsOpen);
    this.albumOverlay?.classList.toggle('hidden', !snapshot.albumOpen);
    this.settingsOverlay?.classList.toggle('hidden', !snapshot.settingsOpen);
    this.winOverlay?.classList.toggle('hidden', !snapshot.winOpen);

    // Sync active GameMode toggle buttons across Start & Levels modals
    document
      .querySelectorAll<HTMLButtonElement>('.mode-toggle .mode-btn')
      .forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mode === snapshot.gameMode);
      });

    if (snapshot.albumOpen) {
      this.renderAlbum(snapshot);
    }

    // Sync settings slider displays
    const mPct = Math.round(snapshot.audioSettings.musicVol * 100);
    const vPct = Math.round(snapshot.audioSettings.voiceVol * 100);
    const sPct = Math.round(snapshot.audioSettings.sfxVol * 100);
    if (this.volMusic) this.volMusic.value = String(mPct);
    if (this.volVoice) this.volVoice.value = String(vPct);
    if (this.volSfx) this.volSfx.value = String(sPct);
    if (this.volMusicVal) this.volMusicVal.textContent = `${mPct}%`;
    if (this.volVoiceVal) this.volVoiceVal.textContent = `${vPct}%`;
    if (this.volSfxVal) this.volSfxVal.textContent = `${sPct}%`;
    if (this.selGraphicsQuality) {
      this.selGraphicsQuality.value =
        snapshot.audioSettings.graphicsQuality ?? getDefaultGraphicsQuality();
    }
    if (this.chkProfiSound) {
      this.chkProfiSound.checked = snapshot.audioSettings.profiSoundHints;
    }
    if (this.chkTiltShift) {
      this.chkTiltShift.checked = snapshot.audioSettings.tiltShiftEnabled !== false;
    }

    if (this.winText) {
      if (snapshot.gameMode === 'quatsch') {
        this.winText.textContent = `Hihi! Du hast alle ${currentLevel.items.length} verrückten Quatsch-Sachen in „${currentLevel.name}“ entlarvt! 🤪`;
      } else if (snapshot.gameMode === 'blitz') {
        const best = snapshot.blitzBestScores[currentLevel.id] ?? snapshot.blitzScore;
        this.winText.textContent = snapshot.blitzEnded
          ? `Zeit um – super gesucht! ${snapshot.foundIds.size}/${currentLevel.items.length} gefunden · ⭐ ${snapshot.blitzScore} Punkte (Rekord: ${best})`
          : `Blitzschnell alle gefunden! ⭐ ${snapshot.blitzScore} Punkte (Rekord: ${best}) ⚡`;
      } else if (snapshot.gameMode === 'safari') {
        this.winText.textContent = `Tolle 3D-Schnappschüsse in „${currentLevel.name}“! Schau dir deine Fotos im Schatz-Album an! 📸`;
      } else {
        this.winText.textContent = `Du hast alle ${currentLevel.items.length} Schätze in „${currentLevel.name}“ gefunden!`;
      }
    }

    const updateTiles = (grid: HTMLElement | null) => {
      if (!grid) return;
      grid
        .querySelectorAll<HTMLButtonElement>('.level-tile')
        .forEach((tile) => {
          const idx = Number(tile.dataset.levelIdx);
          const isCurrent = idx === snapshot.currentLevelIdx;
          const isDone = snapshot.completedLevels.has(idx);
          tile.classList.toggle('active', isCurrent);
          tile.classList.toggle('completed', isDone && !isCurrent);

          const countEl = tile.querySelector('.lt-count');
          if (countEl) {
            const lvl = this.levels[idx];
            const total =
              snapshot.gameMode === 'quatsch' ? 5 : (lvl?.items.length ?? 0);
            const hasNormal = lvl ? snapshot.completedNormalIds.has(lvl.id) : false;
            const hasKnifflig = lvl ? snapshot.completedKniffligIds.has(lvl.id) : false;
            const hasProfi = lvl ? snapshot.completedProfiIds.has(lvl.id) : false;
            const hasQuatsch = lvl ? snapshot.completedQuatschIds.has(lvl.id) : false;
            const hasBonus = lvl ? snapshot.discoveredBonusWorlds.has(lvl.id) : false;
            const stars = `${hasNormal ? '⭐' : ''}${hasKnifflig ? '🌟' : ''}${hasProfi ? '👑' : ''}${hasQuatsch ? '🤪' : ''}${hasBonus ? '🥚' : ''}`;
            countEl.textContent = stars
              ? `${stars} (${total})`
              : snapshot.gameMode === 'quatsch'
                ? '5 Quatsch-Dinge'
                : `${total} Schätze`;
          }
        });
    };

    updateTiles(this.startGrid);
    updateTiles(this.modalGrid);
  }
}
