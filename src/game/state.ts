import { getDefaultGraphicsQuality } from '../graphics/performanceProfile';
import type {
  AudioSettings,
  Difficulty,
  TimeOfDay,
  WorldConfig,
  WorldId,
} from '../types/game';

const STORAGE_KEY = 'bunte-such-insel-progress-v1';
const PROFI_ACTIVE_SLOTS = 3;

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  musicVol: 0.85,
  voiceVol: 1.0,
  sfxVol: 1.0,
  profiSoundHints: true,
  tiltShiftEnabled: true,
  graphicsQuality: getDefaultGraphicsQuality(),
};

interface StoredProgress {
  completedNormal: WorldId[];
  completedKnifflig: WorldId[];
  completedProfi?: WorldId[];
  discoveredItems?: string[];
  discoveredBonuses?: WorldId[];
  audioSettings?: Partial<AudioSettings>;
}

export interface GameSnapshot {
  currentLevelIdx: number;
  difficulty: Difficulty;
  timeOfDay: TimeOfDay;
  roundSeed: number;
  foundIds: ReadonlySet<string>;
  /** Currently active target IDs the player is tasked to find (all unfound in Normal/Knifflig, up to 3 in Profi) */
  activeQuestIds: readonly string[];
  completedLevels: ReadonlySet<number>;
  completedNormalIds: ReadonlySet<WorldId>;
  completedKniffligIds: ReadonlySet<WorldId>;
  completedProfiIds: ReadonlySet<WorldId>;
  /** Permanently collected treasures across all 9 worlds (for the Treasure Album!) */
  discoveredItemIds: ReadonlySet<string>;
  /** Permanently discovered secret Golden Eggs per world */
  discoveredBonusWorlds: ReadonlySet<WorldId>;
  audioSettings: AudioSettings;
  hintedId: string | null;
  hintStage: number;
  hintCooldown: number;
  isMuted: boolean;
  gameStarted: boolean;
  levelsOpen: boolean;
  albumOpen: boolean;
  settingsOpen: boolean;
  winOpen: boolean;
}

type StateListener = (snapshot: GameSnapshot) => void;

function deterministicOrderHash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export class GameState {
  private currentLevelIdx = 0;
  private difficulty: Difficulty = 'normal';
  private timeOfDay: TimeOfDay = 'day';
  private roundSeed = 0;
  private foundIds = new Set<string>();
  private completedLevels = new Set<number>();
  private completedNormalIds = new Set<WorldId>();
  private completedKniffligIds = new Set<WorldId>();
  private completedProfiIds = new Set<WorldId>();
  private discoveredItemIds = new Set<string>();
  private discoveredBonusWorlds = new Set<WorldId>();
  private audioSettings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private hintedId: string | null = null;
  private hintStage = 0;
  private hintCooldown = 0;
  private isMuted = false;
  private gameStarted = false;
  private levelsOpen = false;
  private albumOpen = false;
  private settingsOpen = false;
  private winOpen = false;
  private readonly listeners = new Set<StateListener>();
  private readonly levels: readonly WorldConfig[];

  constructor(levels: readonly WorldConfig[]) {
    this.levels = levels;
    this.loadPersistedProgress();
  }

  private loadPersistedProgress(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredProgress>;
      if (Array.isArray(parsed.completedNormal)) {
        for (const id of parsed.completedNormal) this.completedNormalIds.add(id);
      }
      if (Array.isArray(parsed.completedKnifflig)) {
        for (const id of parsed.completedKnifflig) this.completedKniffligIds.add(id);
      }
      if (Array.isArray(parsed.completedProfi)) {
        for (const id of parsed.completedProfi) this.completedProfiIds.add(id);
      }
      if (Array.isArray(parsed.discoveredItems)) {
        for (const id of parsed.discoveredItems) this.discoveredItemIds.add(id);
      }
      if (Array.isArray(parsed.discoveredBonuses)) {
        for (const id of parsed.discoveredBonuses) this.discoveredBonusWorlds.add(id);
      }
      if (parsed.audioSettings) {
        this.audioSettings = {
          ...DEFAULT_AUDIO_SETTINGS,
          ...parsed.audioSettings,
        };
      }
      this.syncCompletedIndices();
    } catch {
      // Ignore storage errors (private browsing, sandboxed iframes)
    }
  }

  private savePersistedProgress(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const payload: StoredProgress = {
        completedNormal: Array.from(this.completedNormalIds),
        completedKnifflig: Array.from(this.completedKniffligIds),
        completedProfi: Array.from(this.completedProfiIds),
        discoveredItems: Array.from(this.discoveredItemIds),
        discoveredBonuses: Array.from(this.discoveredBonusWorlds),
        audioSettings: this.audioSettings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / security errors
    }
  }

  private syncCompletedIndices(): void {
    this.completedLevels.clear();
    this.levels.forEach((lvl, idx) => {
      if (
        this.completedNormalIds.has(lvl.id) ||
        this.completedKniffligIds.has(lvl.id) ||
        this.completedProfiIds.has(lvl.id)
      ) {
        this.completedLevels.add(idx);
      }
    });
  }

  getLevels(): readonly WorldConfig[] {
    return this.levels;
  }

  getCurrentLevel(): WorldConfig {
    return this.levels[this.currentLevelIdx] ?? this.levels[0];
  }

  private computeActiveQuestIds(): string[] {
    const level = this.getCurrentLevel();
    const unfound = level.items.filter((i) => !this.foundIds.has(i.id));
    if (this.difficulty !== 'profi') {
      return unfound.map((i) => i.id);
    }
    const ordered = [...unfound].sort((a, b) => {
      const ha = deterministicOrderHash(`${level.id}:${a.id}:r${this.roundSeed}`);
      const hb = deterministicOrderHash(`${level.id}:${b.id}:r${this.roundSeed}`);
      return ha - hb;
    });
    return ordered.slice(0, PROFI_ACTIVE_SLOTS).map((i) => i.id);
  }

  isItemSeekable(itemId: string): boolean {
    if (this.foundIds.has(itemId)) return false;
    if (this.difficulty !== 'profi') return true;
    return this.computeActiveQuestIds().includes(itemId);
  }

  getSnapshot(): GameSnapshot {
    return {
      currentLevelIdx: this.currentLevelIdx,
      difficulty: this.difficulty,
      timeOfDay: this.timeOfDay,
      roundSeed: this.roundSeed,
      foundIds: new Set(this.foundIds),
      activeQuestIds: this.computeActiveQuestIds(),
      completedLevels: new Set(this.completedLevels),
      completedNormalIds: new Set(this.completedNormalIds),
      completedKniffligIds: new Set(this.completedKniffligIds),
      completedProfiIds: new Set(this.completedProfiIds),
      discoveredItemIds: new Set(this.discoveredItemIds),
      discoveredBonusWorlds: new Set(this.discoveredBonusWorlds),
      audioSettings: { ...this.audioSettings },
      hintedId: this.hintedId,
      hintStage: this.hintStage,
      hintCooldown: this.hintCooldown,
      isMuted: this.isMuted,
      gameStarted: this.gameStarted,
      levelsOpen: this.levelsOpen,
      albumOpen: this.albumOpen,
      settingsOpen: this.settingsOpen,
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
    const clamped =
      ((idx % this.levels.length) + this.levels.length) % this.levels.length;
    this.currentLevelIdx = clamped;
    this.foundIds.clear();
    this.hintedId = null;
    this.hintStage = 0;
    this.winOpen = false;
    this.emit();
  }

  resetCurrentLevel(shuffle = true): void {
    if (shuffle) {
      this.roundSeed += 1;
    }
    this.foundIds.clear();
    this.hintedId = null;
    this.hintStage = 0;
    this.winOpen = false;
    this.emit();
  }

  setDifficulty(diff: Difficulty): boolean {
    if (this.difficulty === diff) return false;
    this.difficulty = diff;
    this.foundIds.clear();
    this.hintedId = null;
    this.hintStage = 0;
    this.winOpen = false;
    this.emit();
    return true;
  }

  cycleTimeOfDay(): TimeOfDay {
    const order: TimeOfDay[] = ['day', 'sunset', 'night'];
    const nextIdx = (order.indexOf(this.timeOfDay) + 1) % order.length;
    this.timeOfDay = order[nextIdx];
    this.emit();
    return this.timeOfDay;
  }

  setTimeOfDay(tod: TimeOfDay): void {
    if (this.timeOfDay === tod) return;
    this.timeOfDay = tod;
    this.emit();
  }

  markFound(itemId: string): {
    newlyFound: boolean;
    wonLevel: boolean;
    notActiveQuest?: boolean;
  } {
    if (this.foundIds.has(itemId)) {
      return { newlyFound: false, wonLevel: false };
    }
    if (!this.isItemSeekable(itemId)) {
      return { newlyFound: false, wonLevel: false, notActiveQuest: true };
    }
    this.foundIds.add(itemId);
    this.discoveredItemIds.add(itemId);
    if (this.hintedId === itemId) {
      this.hintedId = null;
      this.hintStage = 0;
    }
    const level = this.getCurrentLevel();
    const total = level.items.length;
    const wonLevel = this.foundIds.size >= total;
    if (wonLevel) {
      if (this.difficulty === 'profi') {
        this.completedProfiIds.add(level.id);
      } else if (this.difficulty === 'knifflig') {
        this.completedKniffligIds.add(level.id);
      } else {
        this.completedNormalIds.add(level.id);
      }
      this.syncCompletedIndices();
      this.winOpen = true;
    }
    this.savePersistedProgress();
    this.emit();
    return { newlyFound: true, wonLevel };
  }

  markBonusFound(worldId: WorldId): boolean {
    const isNew = !this.discoveredBonusWorlds.has(worldId);
    this.discoveredBonusWorlds.add(worldId);
    this.savePersistedProgress();
    this.emit();
    return isNew;
  }

  updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
    this.audioSettings = {
      ...this.audioSettings,
      ...patch,
    };
    this.savePersistedProgress();
    this.emit();
    return { ...this.audioSettings };
  }

  resetAllProgress(): void {
    this.completedNormalIds.clear();
    this.completedKniffligIds.clear();
    this.completedProfiIds.clear();
    this.discoveredItemIds.clear();
    this.discoveredBonusWorlds.clear();
    this.foundIds.clear();
    this.syncCompletedIndices();
    this.savePersistedProgress();
    this.emit();
  }

  setHint(itemId: string | null, stage = 1): void {
    this.hintedId = itemId;
    this.hintStage = itemId ? stage : 0;
    this.emit();
  }

  setHintedId(itemId: string | null): void {
    this.setHint(itemId, itemId ? 1 : 0);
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
    this.albumOpen = false;
    this.settingsOpen = false;
    this.winOpen = false;
    this.emit();
  }

  setLevelsOpen(open: boolean): void {
    this.levelsOpen = open;
    if (open) {
      this.winOpen = false;
      this.albumOpen = false;
      this.settingsOpen = false;
    }
    this.emit();
  }

  setAlbumOpen(open: boolean): void {
    this.albumOpen = open;
    if (open) {
      this.levelsOpen = false;
      this.settingsOpen = false;
      this.winOpen = false;
    }
    this.emit();
  }

  setSettingsOpen(open: boolean): void {
    this.settingsOpen = open;
    if (open) {
      this.levelsOpen = false;
      this.albumOpen = false;
      this.winOpen = false;
    }
    this.emit();
  }

  setWinOpen(open: boolean): void {
    this.winOpen = open;
    this.emit();
  }
}
