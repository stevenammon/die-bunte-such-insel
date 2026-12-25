import type { Difficulty, WorldConfig } from '../types/game';

export interface GameSnapshot {
  currentLevelIdx: number;
  difficulty: Difficulty;
  foundIds: ReadonlySet<string>;
  completedLevels: ReadonlySet<number>;
  hintedId: string | null;
  hintCooldown: number;
  isMuted: boolean;
  gameStarted: boolean;
  levelsOpen: boolean;
  winOpen: boolean;
}

type StateListener = (snapshot: GameSnapshot) => void;

export class GameState {
  private currentLevelIdx = 0;
  private difficulty: Difficulty = 'normal';
  private foundIds = new Set<string>();
  private completedLevels = new Set<number>();
  private hintedId: string | null = null;
  private hintCooldown = 0;
  private isMuted = false;
  private gameStarted = false;
  private levelsOpen = false;
  private winOpen = false;
  private readonly listeners = new Set<StateListener>();
  private readonly levels: readonly WorldConfig[];

  constructor(levels: readonly WorldConfig[]) {
    this.levels = levels;
  }

  getLevels(): readonly WorldConfig[] {
    return this.levels;
  }

  getCurrentLevel(): WorldConfig {
    return this.levels[this.currentLevelIdx] ?? this.levels[0];
  }

  getSnapshot(): GameSnapshot {
    return {
      currentLevelIdx: this.currentLevelIdx,
      difficulty: this.difficulty,
      foundIds: new Set(this.foundIds),
      completedLevels: new Set(this.completedLevels),
      hintedId: this.hintedId,
      hintCooldown: this.hintCooldown,
      isMuted: this.isMuted,
      gameStarted: this.gameStarted,
      levelsOpen: this.levelsOpen,
      winOpen: this.winOpen,
    };
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  setLevel(idx: number): void {
    const clamped = ((idx % this.levels.length) + this.levels.length) % this.levels.length;
    this.currentLevelIdx = clamped;
    this.foundIds.clear();
    this.hintedId = null;
    this.winOpen = false;
    this.emit();
  }

  resetCurrentLevel(): void {
    this.foundIds.clear();
    this.hintedId = null;
    this.winOpen = false;
    this.emit();
  }

  setDifficulty(diff: Difficulty): boolean {
    if (this.difficulty === diff) return false;
    this.difficulty = diff;
    this.foundIds.clear();
    this.hintedId = null;
    this.winOpen = false;
    this.emit();
    return true;
  }

  markFound(itemId: string): { newlyFound: boolean; wonLevel: boolean } {
    if (this.foundIds.has(itemId)) {
      return { newlyFound: false, wonLevel: false };
    }
    this.foundIds.add(itemId);
    if (this.hintedId === itemId) {
      this.hintedId = null;
    }
    const total = this.getCurrentLevel().items.length;
    const wonLevel = this.foundIds.size >= total;
    if (wonLevel) {
      this.completedLevels.add(this.currentLevelIdx);
      this.winOpen = true;
    }
    this.emit();
    return { newlyFound: true, wonLevel };
  }

  setHintedId(itemId: string | null): void {
    this.hintedId = itemId;
    this.emit();
  }

  setHintCooldown(seconds: number): void {
    this.hintCooldown = Math.max(0, seconds);
    this.emit();
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    this.emit();
    return this.isMuted;
  }

  startGame(): void {
    this.gameStarted = true;
    this.levelsOpen = false;
    this.winOpen = false;
    this.emit();
  }

  setLevelsOpen(open: boolean): void {
    this.levelsOpen = open;
    if (open) {
      this.winOpen = false;
    }
    this.emit();
  }

  setWinOpen(open: boolean): void {
    this.winOpen = open;
    this.emit();
  }
}
