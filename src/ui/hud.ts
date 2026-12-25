import type { GameSnapshot } from '../game/state';
import type { Difficulty, TimeOfDay, WorldConfig } from '../types/game';

export interface HudActions {
  onSelectDifficulty: (diff: Difficulty) => void;
  onCardClick: (itemId: string) => void;
  onHintClick: () => void;
  onOpenLevels: () => void;
  onResetLevel: () => void;
  onCycleTimeOfDay: () => void;
  onCameraReset: () => void;
  onToggleMute: () => void;
}

const TIME_ICONS: Record<TimeOfDay, { icon: string; label: string }> = {
  day: { icon: '☀️', label: 'Tageszeit: Tag (klicken für Abend)' },
  sunset: { icon: '🌅', label: 'Tageszeit: Abend (klicken für Nacht)' },
  night: { icon: '🌙', label: 'Tageszeit: Nacht (klicken für Tag)' },
};

export class HudController {
  private readonly worldEmoji = document.getElementById('world-emoji');
  private readonly worldTitle = document.getElementById('world-title');
  private readonly progressBadge = document.getElementById('progress-badge');
  private readonly cardsStrip = document.getElementById('cards-strip');
  private readonly toastEl = document.getElementById('toast');
  private readonly btnHint = document.getElementById('btn-hint') as HTMLButtonElement | null;
  private readonly btnLevels = document.getElementById('btn-levels');
  private readonly btnReset = document.getElementById('btn-reset');
  private readonly btnTime = document.getElementById('btn-time');
  private readonly btnCamReset = document.getElementById('btn-cam-reset');
  private readonly btnSound = document.getElementById('btn-sound');

  private toastTimer: number | null = null;
  private renderedLevelId: string | null = null;
  private readonly actions: HudActions;

  constructor(actions: HudActions) {
    this.actions = actions;

    document
      .querySelectorAll<HTMLButtonElement>('#hud-diff-toggle .diff-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const diff = btn.dataset.diff as Difficulty | undefined;
          if (diff === 'normal' || diff === 'knifflig') {
            this.actions.onSelectDifficulty(diff);
          }
        });
      });

    this.btnHint?.addEventListener('click', () => this.actions.onHintClick());
    this.btnLevels?.addEventListener('click', () => this.actions.onOpenLevels());
    this.btnReset?.addEventListener('click', () => this.actions.onResetLevel());
    this.btnTime?.addEventListener('click', () => this.actions.onCycleTimeOfDay());
    this.btnCamReset?.addEventListener('click', () => this.actions.onCameraReset());
    this.btnSound?.addEventListener('click', () => this.actions.onToggleMute());
  }

  render(snapshot: GameSnapshot, level: WorldConfig): void {
    if (this.worldEmoji) this.worldEmoji.textContent = level.emoji;
    if (this.worldTitle) this.worldTitle.textContent = level.name;
    if (this.progressBadge) {
      this.progressBadge.textContent = `${snapshot.foundIds.size} / ${level.items.length}`;
    }

    document
      .querySelectorAll<HTMLButtonElement>('.diff-btn')
      .forEach((btn) => {
        const d = btn.dataset.diff;
        const isActive = d === snapshot.difficulty;
        btn.classList.toggle('active', isActive);
        btn.classList.toggle('hard', isActive && d === 'knifflig');
      });

    if (this.cardsStrip && this.renderedLevelId !== level.id) {
      this.renderedLevelId = level.id;
      this.cardsStrip.innerHTML = '';
      for (const item of level.items) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'obj-card';
        card.dataset.itemId = item.id;
        card.innerHTML = `<span class="emoji">${item.emoji}</span><span class="label">${item.name}</span>`;
        card.addEventListener('click', () => this.actions.onCardClick(item.id));
        this.cardsStrip.appendChild(card);
      }
    }

    if (this.cardsStrip) {
      this.cardsStrip
        .querySelectorAll<HTMLButtonElement>('.obj-card')
        .forEach((card) => {
          const id = card.dataset.itemId ?? '';
          const isFound = snapshot.foundIds.has(id);
          const isHinted = snapshot.hintedId === id && !isFound;
          card.classList.toggle('found', isFound);
          card.classList.toggle('hinted', isHinted);
        });
    }

    if (this.btnHint) {
      const allFound = snapshot.foundIds.size >= level.items.length;
      if (snapshot.hintCooldown > 0) {
        this.btnHint.disabled = true;
        this.btnHint.textContent = `💡 Tipp (${snapshot.hintCooldown}s)`;
      } else {
        this.btnHint.disabled = allFound;
        this.btnHint.textContent =
          snapshot.difficulty === 'knifflig' && snapshot.hintStage === 1
            ? '💡 Zeigen!'
            : '💡 Tipp';
      }
    }

    if (this.btnTime) {
      const meta = TIME_ICONS[snapshot.timeOfDay];
      this.btnTime.textContent = meta.icon;
      this.btnTime.setAttribute('aria-label', meta.label);
    }

    if (this.btnSound) {
      this.btnSound.textContent = snapshot.isMuted ? '🔇' : '🔊';
      this.btnSound.setAttribute(
        'aria-label',
        snapshot.isMuted ? 'Ton einschalten' : 'Ton ausschalten',
      );
    }
  }

  showToast(message: string): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('show');
    }, 2400);
  }
}
