import type { ActiveMockState, TrainerSettings, UnitProgressState } from '../types/trainer';

const SETTINGS_KEY = 'jam_ms_2027_trainer_settings_v1';

function unitKey(unitId: string): string {
  return `jam_ms_2027_trainer_unit_${unitId}_v1`;
}

function activeMockKey(unitId: string): string {
  return `jam_ms_2027_trainer_active_mock_${unitId}_v1`;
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

export function loadActiveMock(unitId: string): ActiveMockState | null {
  try {
    const raw = localStorage.getItem(activeMockKey(unitId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveMockState>;
    if (
      typeof parsed.label !== 'string' ||
      !Array.isArray(parsed.problemIds) ||
      parsed.problemIds.length === 0 ||
      typeof parsed.remainingSec !== 'number' ||
      typeof parsed.totalSec !== 'number' ||
      typeof parsed.currentIdx !== 'number'
    ) {
      return null;
    }
    return {
      label: parsed.label,
      problemIds: parsed.problemIds,
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : new Date().toISOString(),
      remainingSec: Math.max(0, parsed.remainingSec),
      totalSec: Math.max(1, parsed.totalSec),
      // Restore paused so the clock never burns time while the tab was closed.
      paused: true,
      currentIdx: Math.min(Math.max(0, parsed.currentIdx), parsed.problemIds.length - 1),
      responses: parsed.responses && typeof parsed.responses === 'object' ? parsed.responses : {},
      markedForReview: Array.isArray(parsed.markedForReview) ? parsed.markedForReview : [],
      isFullLength: Boolean(parsed.isFullLength),
    };
  } catch {
    return null;
  }
}

export function saveActiveMock(unitId: string, mock: ActiveMockState | null): void {
  try {
    if (mock === null) {
      localStorage.removeItem(activeMockKey(unitId));
    } else {
      localStorage.setItem(activeMockKey(unitId), JSON.stringify(mock));
    }
  } catch {
    // Ignore storage quota errors
  }
}
