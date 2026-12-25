import { GAME_MODES } from '../game/gameModes';
import type { GameSnapshot } from '../game/state';
import type { Difficulty, TimeOfDay, WorldConfig } from '../types/game';

export interface HudActions {
  onSelectDifficulty: (diff: Difficulty) => void;
  onCycleGameMode: () => void;
  onCardClick: (itemId: string) => void;
  onHintClick: () => void;
  onOpenLevels: () => void;
  onResetLevel: () => void;
  onOpenAlbum: () => void;
  onOpenSettings: () => void;
  onCycleTimeOfDay: () => void;
  onCameraReset: () => void;
  onToggleMute: () => void;
}

export type RadarTemperature = 'cold' | 'warm' | 'hot';

const TIME_ICONS: Record<TimeOfDay, { icon: string; label: string }> = {
  day: { icon: '☀️', label: 'Tageszeit: Tag (klicken für Abend)' },
  sunset: { icon: '🌅', label: 'Tageszeit: Abend (klicken für Nacht)' },
  night: { icon: '🔦', label: 'Tageszeit: Nacht mit Taschenlampe (klicken für Tag)' },
};

export class HudController {
  private readonly worldEmoji = document.getElementById('world-emoji');
  private readonly worldTitle = document.getElementById('world-title');
  private readonly progressBadge = document.getElementById('progress-badge');
  private readonly blitzPill = document.getElementById('blitz-pill');
  private readonly comboPill = document.getElementById('combo-pill');
  private readonly safariViewfinder = document.getElementById('safari-viewfinder');
  private readonly shutterFlash = document.getElementById('shutter-flash');
  private readonly cardsStrip = document.getElementById('cards-strip');
  private readonly radarPill = document.getElementById('radar-pill');
  private readonly toastEl = document.getElementById('toast');
  private readonly btnHint = document.getElementById('btn-hint') as HTMLButtonElement | null;
  private readonly btnMode = document.getElementById('btn-mode') as HTMLButtonElement | null;
  private readonly btnLevels = document.getElementById('btn-levels');
  private readonly btnReset = document.getElementById('btn-reset');
  private readonly btnAlbum = document.getElementById('btn-album');
  private readonly btnSettings = document.getElementById('btn-settings');
  private readonly btnTime = document.getElementById('btn-time');
  private readonly btnCamReset = document.getElementById('btn-cam-reset');
  private readonly btnSound = document.getElementById('btn-sound');

  private toastTimer: number | null = null;
  private renderedKey: string | null = null;
  private queueBadgeEl: HTMLDivElement | null = null;
  private readonly actions: HudActions;

  constructor(actions: HudActions) {
    this.actions = actions;

    document
      .querySelectorAll<HTMLButtonElement>('#hud-diff-toggle .diff-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const diff = btn.dataset.diff as Difficulty | undefined;
          if (diff === 'normal' || diff === 'knifflig' || diff === 'profi') {
            this.actions.onSelectDifficulty(diff);
          }
        });
      });

    this.btnHint?.addEventListener('click', () => this.actions.onHintClick());
    this.btnMode?.addEventListener('click', () => this.actions.onCycleGameMode());
    this.btnLevels?.addEventListener('click', () => this.actions.onOpenLevels());
    this.btnReset?.addEventListener('click', () => this.actions.onResetLevel());
    this.btnAlbum?.addEventListener('click', () => this.actions.onOpenAlbum());
    this.btnSettings?.addEventListener('click', () => this.actions.onOpenSettings());
    this.btnTime?.addEventListener('click', () => this.actions.onCycleTimeOfDay());
    this.btnCamReset?.addEventListener('click', () => this.actions.onCameraReset());
    this.btnSound?.addEventListener('click', () => this.actions.onToggleMute());
  }

  triggerShutterFlash(): void {
    if (!this.shutterFlash) return;
    this.shutterFlash.classList.add('flash');
    window.setTimeout(() => {
      this.shutterFlash?.classList.remove('flash');
    }, 60);
  }

  render(snapshot: GameSnapshot, level: WorldConfig): void {
    const modeMeta =
      GAME_MODES.find((m) => m.id === snapshot.gameMode) ?? GAME_MODES[0];

    if (this.worldEmoji) this.worldEmoji.textContent = level.emoji;
    if (this.worldTitle) {
      this.worldTitle.textContent =
        snapshot.gameMode === 'quatsch'
          ? `${level.name} 🤪`
          : level.name;
    }
    if (this.progressBadge) {
      this.progressBadge.textContent = `${snapshot.foundIds.size} / ${level.items.length}`;
    }

    // Blitz countdown & score badge
    if (this.blitzPill) {
      const showBlitz = snapshot.gameMode === 'blitz' && snapshot.gameStarted;
      this.blitzPill.classList.toggle('hidden', !showBlitz);
      if (showBlitz) {
        this.blitzPill.textContent = `⏱️ ${snapshot.blitzTimeLeft}s · ⭐ ${snapshot.blitzScore}`;
        this.blitzPill.classList.toggle('urgent', snapshot.blitzTimeLeft <= 10);
      }
    }

    // Combo streak badge
    if (this.comboPill) {
      const showCombo = snapshot.comboCount >= 2 && snapshot.gameStarted && !snapshot.winOpen;
      this.comboPill.classList.toggle('hidden', !showCombo);
      if (showCombo) {
        this.comboPill.textContent = `🔥 ${snapshot.comboCount}× Kombo!`;
      }
    }

    // Foto-Safari Viewfinder overlay
    if (this.safariViewfinder) {
      const showVf =
        snapshot.gameMode === 'safari' &&
        snapshot.gameStarted &&
        !snapshot.levelsOpen &&
        !snapshot.albumOpen &&
        !snapshot.settingsOpen &&
        !snapshot.winOpen;
      this.safariViewfinder.classList.toggle('hidden', !showVf);
    }

    // Bottom mode cycle button
    if (this.btnMode) {
      this.btnMode.dataset.mode = snapshot.gameMode;
      this.btnMode.textContent = `${modeMeta.emoji} ${modeMeta.shortLabel}`;
    }

    document
      .querySelectorAll<HTMLButtonElement>('.diff-btn')
      .forEach((btn) => {
        const d = btn.dataset.diff;
        const isActive = d === snapshot.difficulty;
        btn.classList.toggle('active', isActive);
        btn.classList.toggle('hard', isActive && d === 'knifflig');
        btn.classList.toggle('profi', isActive && d === 'profi');
      });

    const stripKey = `${level.id}:${snapshot.gameMode}`;
    if (this.cardsStrip && this.renderedKey !== stripKey) {
      this.renderedKey = stripKey;
      this.cardsStrip.innerHTML = '';
      for (const item of level.items) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = item.isQuatsch ? 'obj-card quatsch-card' : 'obj-card';
        card.dataset.itemId = item.id;
        card.innerHTML = `<span class="emoji">${item.emoji}</span><span class="label">${item.name}</span>`;
        card.addEventListener('click', () => this.actions.onCardClick(item.id));
        this.cardsStrip.appendChild(card);
      }
      const badge = document.createElement('div');
      badge.className = 'queue-pill hidden';
      this.cardsStrip.appendChild(badge);
      this.queueBadgeEl = badge;
    }

    if (this.cardsStrip) {
      const isProfi = snapshot.difficulty === 'profi' && snapshot.gameMode !== 'quatsch';
      const activeSet = new Set(snapshot.activeQuestIds);
      this.cardsStrip
        .querySelectorAll<HTMLButtonElement>('.obj-card')
        .forEach((card) => {
          const id = card.dataset.itemId ?? '';
          const isFound = snapshot.foundIds.has(id);
          const isHinted = snapshot.hintedId === id && !isFound;
          const isHiddenInProfi = isProfi && !isFound && !activeSet.has(id);
          card.classList.toggle('found', isFound);
          card.classList.toggle('hinted', isHinted);
          card.classList.toggle('silhouette', isProfi);
          card.classList.toggle('profi-hidden', isHiddenInProfi);
        });

      if (this.queueBadgeEl) {
        const waitingCount = Math.max(
          0,
          level.items.length - snapshot.foundIds.size - snapshot.activeQuestIds.length,
        );
        if (isProfi && waitingCount > 0) {
          this.queueBadgeEl.classList.remove('hidden');
          this.queueBadgeEl.textContent = `+${waitingCount} warten`;
        } else {
          this.queueBadgeEl.classList.add('hidden');
        }
      }
    }

    if (this.btnHint) {
      const allFound = snapshot.foundIds.size >= level.items.length;
      if (snapshot.hintCooldown > 0) {
        this.btnHint.disabled = true;
        this.btnHint.textContent = `💡 Tipp (${snapshot.hintCooldown}s)`;
      } else {
        this.btnHint.disabled = allFound;
        if (snapshot.difficulty === 'profi' && snapshot.hintStage === 1) {
          this.btnHint.textContent = '✨ Strahl!';
        } else if (
          (snapshot.difficulty === 'knifflig' && snapshot.hintStage === 1) ||
          (snapshot.difficulty === 'profi' && snapshot.hintStage === 2)
        ) {
          this.btnHint.textContent = '💡 Zeigen!';
        } else {
          this.btnHint.textContent = '💡 Tipp';
        }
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

    // Hide radar automatically when no Profi stage-1 radar hint is active
    if (!(snapshot.difficulty === 'profi' && snapshot.hintStage === 1 && snapshot.hintedId)) {
      this.setRadar(null, '');
    }
  }

  setRadar(temp: RadarTemperature | null, text: string): void {
    if (!this.radarPill) return;
    if (!temp) {
      this.radarPill.classList.add('hidden');
      this.radarPill.classList.remove('cold', 'warm', 'hot');
      return;
    }
    this.radarPill.classList.remove('hidden', 'cold', 'warm', 'hot');
    this.radarPill.classList.add(temp);
    this.radarPill.textContent = text;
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
    }, 2600);
  }
}
