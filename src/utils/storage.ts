import type { TrainerSettings, UnitProgressState } from '../types/trainer';

const SETTINGS_KEY = 'jam_ms_2027_trainer_settings_v1';

function unitKey(unitId: string): string {
  return `jam_ms_2027_trainer_unit_${unitId}_v1`;
}

export function emptyUnitProgress(): UnitProgressState {
  return {
    attempts: {},
    bookmarks: [],
    mistakes: {},
    mockHistory: [],
  };
}

export function loadSettings(): TrainerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { negativeMarking: true, theme: 'light' };
    const parsed = JSON.parse(raw) as Partial<TrainerSettings>;
    return {
      negativeMarking: typeof parsed.negativeMarking === 'boolean' ? parsed.negativeMarking : true,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { negativeMarking: true, theme: 'light' };
  }
}

export function saveSettings(settings: TrainerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUnitProgress(unitId: string): UnitProgressState {
  try {
    const raw = localStorage.getItem(unitKey(unitId));
    if (!raw) return emptyUnitProgress();
    const parsed = JSON.parse(raw) as Partial<UnitProgressState>;
    return {
      attempts: parsed.attempts ?? {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      mistakes: parsed.mistakes ?? {},
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
    };
  } catch {
    return emptyUnitProgress();
  }
}

export function saveUnitProgress(unitId: string, state: UnitProgressState): void {
  try {
    localStorage.setItem(unitKey(unitId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
