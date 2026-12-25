import type { GameSnapshot } from '../game/state';
import type { Difficulty, WorldConfig } from '../types/game';

export interface OverlayActions {
  onStartGame: () => void;
  onSelectLevel: (idx: number, closeOverlay: boolean) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onCloseLevels: () => void;
  onNextLevel: () => void;
  onOpenLevelsFromWin: () => void;
}

export class OverlaysController {
  private readonly startOverlay = document.getElementById('start-overlay');
  private readonly levelsOverlay = document.getElementById('levels-overlay');
  private readonly winOverlay = document.getElementById('win-overlay');
  private readonly startGrid = document.getElementById('start-level-grid');
  private readonly modalGrid = document.getElementById('modal-level-grid');
  private readonly winText = document.getElementById('win-text');

  private readonly levels: readonly WorldConfig[];
  private readonly actions: OverlayActions;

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

    // Level picker controls
    document
      .getElementById('btn-close-levels')
      ?.addEventListener('click', () => this.actions.onCloseLevels());

    // Win overlay controls
    document
      .getElementById('btn-next-level')
      ?.addEventListener('click', () => this.actions.onNextLevel());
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

  render(snapshot: GameSnapshot, currentLevel: WorldConfig): void {
    this.startOverlay?.classList.toggle('hidden', snapshot.gameStarted);
    this.levelsOverlay?.classList.toggle('hidden', !snapshot.levelsOpen);
    this.winOverlay?.classList.toggle('hidden', !snapshot.winOpen);

    if (this.winText) {
      this.winText.textContent = `Du hast alle ${currentLevel.items.length} Schätze in „${currentLevel.name}“ gefunden!`;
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
            const total = lvl?.items.length ?? 0;
            const hasNormal = lvl ? snapshot.completedNormalIds.has(lvl.id) : false;
            const hasKnifflig = lvl ? snapshot.completedKniffligIds.has(lvl.id) : false;
            const hasProfi = lvl ? snapshot.completedProfiIds.has(lvl.id) : false;
            const stars = `${hasNormal ? '⭐' : ''}${hasKnifflig ? '🌟' : ''}${hasProfi ? '👑' : ''}`;
            countEl.textContent = stars
              ? `${stars} Geschafft (${total})`
              : `${total} Schätze`;
          }
        });
    };

    updateTiles(this.startGrid);
    updateTiles(this.modalGrid);
  }
}
