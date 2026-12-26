import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Compass,
  Keyboard,
  Moon,
  NotebookPen,
  Sun,
  Timer,
} from 'lucide-react';
import type { AppMode, TrainerSettings, UnitManifestItem } from '../types/trainer';
import { formatScore } from '../utils/grading';

interface NavbarProps {
  units: UnitManifestItem[];
  activeUnitId: string;
  onUnitChange: (unitId: string) => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  settings: TrainerSettings;
  onToggleNegativeMarking: () => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  score: number;
  maxScoreAttempted: number;
  attemptedCount: number;
  totalCount: number;
  mistakeCount: number;
}

const NAV_ITEMS: Array<{ id: AppMode; label: string; icon: React.ReactNode }> = [
  { id: 'practice', label: 'Practice', icon: <BookOpenCheck size={16} aria-hidden="true" /> },
  { id: 'mock', label: 'Timed Mock', icon: <Timer size={16} aria-hidden="true" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={16} aria-hidden="true" /> },
  { id: 'mistakes', label: 'Mistake Log', icon: <NotebookPen size={16} aria-hidden="true" /> },
  { id: 'audit', label: 'Pattern Audit', icon: <Compass size={16} aria-hidden="true" /> },
];

export const Navbar: React.FC<NavbarProps> = ({
  units,
  activeUnitId,
  onUnitChange,
  mode,
  onModeChange,
  settings,
  onToggleNegativeMarking,
  onToggleTheme,
  onOpenShortcuts,
  score,
  maxScoreAttempted,
  attemptedCount,
  totalCount,
  mistakeCount,
}) => {
  return (
    <header className="app-header">
      <div className="app-header-top">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">Σ</div>
          <div>
            <div className="brand-title">JAM MS 2027 Trainer</div>
            <div className="brand-subtitle">Real Analysis Exam Workbench</div>
          </div>
        </div>

        <div className="header-controls">
          <div className="unit-select-wrap">
            <label htmlFor="unit-switcher" className="visually-hidden">
              Select Unit
            </label>
            <select
              id="unit-switcher"
              className="unit-select"
              value={activeUnitId}
              onChange={(e) => onUnitChange(e.target.value)}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code}: {u.shortTitle} ({u.problemCount})
                </option>
              ))}
            </select>
          </div>

          <div className="score-pill" title="Score across attempted practice questions">
            <span className="score-pill-label">Score</span>
            <strong>
              {formatScore(score)}/{maxScoreAttempted}
            </strong>
            <span className="score-pill-sep" aria-hidden="true">•</span>
            <span>
              {attemptedCount}/{totalCount}
            </span>
          </div>

          <label className="neg-toggle" title="IIT JAM MCQ penalty: -1/3 (1m) or -2/3 (2m). MSQ/NAT have no negative marking.">
            <input
              type="checkbox"
              checked={settings.negativeMarking}
              onChange={onToggleNegativeMarking}
            />
            <span>Neg. Mark</span>
          </label>

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts (?)"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={settings.theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {settings.theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav className="app-nav" aria-label="Primary sections">
        {NAV_ITEMS.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-tab ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onModeChange(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'mistakes' && mistakeCount > 0 && (
                <span className="nav-badge" aria-label={`${mistakeCount} logged mistakes`}>
                  {mistakeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
