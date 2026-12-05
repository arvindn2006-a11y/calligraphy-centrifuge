import type { SaveData } from '../types/game';

const STORAGE_KEY = 'calligraphy_centrifuge_save_v1';

const DEFAULT_SAVE: SaveData = {
  levels: {
    1: { unlocked: true, completed: false, bestScore: 0, stars: 0 },
    2: { unlocked: false, completed: false, bestScore: 0, stars: 0 },
    3: { unlocked: false, completed: false, bestScore: 0, stars: 0 },
    4: { unlocked: false, completed: false, bestScore: 0, stars: 0 },
  },
  musicVolume: 0.45,
  sfxVolume: 0.7,
  muted: false,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      levels: {
        1: { ...DEFAULT_SAVE.levels[1], ...(parsed.levels?.[1] ?? {}) },
        2: { ...DEFAULT_SAVE.levels[2], ...(parsed.levels?.[2] ?? {}) },
        3: { ...DEFAULT_SAVE.levels[3], ...(parsed.levels?.[3] ?? {}) },
        4: { ...DEFAULT_SAVE.levels[4], ...(parsed.levels?.[4] ?? {}) },
      },
      musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : DEFAULT_SAVE.musicVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_SAVE.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SAVE.muted,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveGameData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTotalStars(data: SaveData): number {
  return Object.values(data.levels).reduce((sum, lvl) => sum + (lvl.stars || 0), 0);
}

export function getBestTotalScore(data: SaveData): number {
  return Object.values(data.levels).reduce((sum, lvl) => sum + (lvl.bestScore || 0), 0);
}

export function getHighestUnlockedLevel(data: SaveData): number {
  let highest = 1;
  for (const id of [1, 2, 3, 4]) {
    if (data.levels[id]?.unlocked) highest = id;
  }
  return highest;
}

export function hasProgress(data: SaveData): boolean {
  return Object.values(data.levels).some((lvl) => lvl.completed || lvl.bestScore > 0);
}
