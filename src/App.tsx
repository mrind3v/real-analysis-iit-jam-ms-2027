import { useEffect, useMemo, useState } from 'react';
import { getDefaultUnitId, getUnitDataset, UNIT_MANIFEST } from './data/unitRegistry';
import type {
  AppMode,
  ErrorCategory,
  MistakeLogEntry,
  MockHistoryEntry,
  Problem,
  TrainerSettings,
  UnitProgressState,
  UserResponse,
} from './types/trainer';
import { computeOverallStats, gradeProblem } from './utils/grading';
import {
  emptyUnitProgress,
  loadSettings,
  loadUnitProgress,
  saveSettings,
  saveUnitProgress,
} from './utils/storage';
import { Navbar } from './components/Navbar';
import { PracticeView, type PracticeFilters } from './components/PracticeView';
import { MockView } from './components/MockView';
import { AnalyticsView } from './components/AnalyticsView';
import { MistakeLogView } from './components/MistakeLogView';
import { AuditView } from './components/AuditView';
import { SolutionDrawer } from './components/SolutionDrawer';
import { ShortcutsModal } from './components/ShortcutsModal';
import { isTextEntryElement } from './utils/keyboard';

const INITIAL_FILTERS: PracticeFilters = {
  patternIds: [],
  format: 'all',
  difficulty: 'all',
  hybridOnly: false,
  status: 'all',
  query: '',
};

export function App() {
  const [activeUnitId, setActiveUnitId] = useState<string>(getDefaultUnitId);
  const dataset = useMemo(() => getUnitDataset(activeUnitId), [activeUnitId]);
  const [mode, setMode] = useState<AppMode>('practice');
  const [settings, setSettings] = useState<TrainerSettings>(() => loadSettings());
  const [progress, setProgress] = useState<UnitProgressState>(() =>
    loadUnitProgress(getDefaultUnitId())
  );
  const [filters, setFilters] = useState<PracticeFilters>(INITIAL_FILTERS);
  const [activeProblemId, setActiveProblemId] = useState<string>(
    () => dataset.problems[0]?.id ?? ''
  );
  const [drawerProblemId, setDrawerProblemId] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key === '?' && !isTextEntryElement(e.target)) {
        e.preventDefault();
        if (drawerProblemId !== null) setDrawerProblemId(null);
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerProblemId]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveUnitProgress(activeUnitId, progress);
  }, [activeUnitId, progress]);

  const handleUnitChange = (nextUnitId: string) => {
    setActiveUnitId(nextUnitId);
    const nextDataset = getUnitDataset(nextUnitId);
    setProgress(loadUnitProgress(nextUnitId));
    setFilters(INITIAL_FILTERS);
    setActiveProblemId(nextDataset.problems[0]?.id ?? '');
    setDrawerProblemId(null);
  };

  const overall = useMemo(
    () => computeOverallStats(dataset.problems, progress.attempts, settings.negativeMarking),
    [dataset.problems, progress.attempts, settings.negativeMarking]
  );

  const handleCheckAttempt = (problem: Problem, response: UserResponse) => {
    const res = gradeProblem(problem, response, settings.negativeMarking);
    if (!res.isValid) return;
    setProgress((prev) => ({
      ...prev,
      attempts: {
        ...prev.attempts,
        [problem.id]: {
          problemId: problem.id,
          format: problem.format,
          response: res.normalizedResponse,
          isCorrect: res.isCorrect,
          marksAwarded: res.marksAwarded,
          maxMarks: res.maxMarks,
          negativeApplied: res.negativeApplied,
          checkedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const handleResetAttempt = (problemId: string) => {
    setProgress((prev) => {
      const next = { ...prev.attempts };
      delete next[problemId];
      return { ...prev, attempts: next };
    });
  };

  const handleResetAllAttempts = () => {
    setProgress((prev) => ({ ...prev, attempts: {} }));
  };

  const handleToggleBookmark = (problemId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(problemId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== problemId)
          : [...prev.bookmarks, problemId],
      };
    });
  };

  const handleSaveMistake = (
    problem: Problem,
    errorType: ErrorCategory,
    note: string,
    resolved: boolean
  ) => {
    const now = new Date().toISOString();
    setProgress((prev) => {
      const existing = prev.mistakes[problem.id];
      const entry: MistakeLogEntry = {
        problemId: problem.id,
        unitId: problem.unitId,
        patternId: problem.patternId,
        questionNum: problem.num,
        format: problem.format,
        errorType,
        note,
        resolved,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      return { ...prev, mistakes: { ...prev.mistakes, [problem.id]: entry } };
    });
  };

  const handleLogBatchMistakes = (wrongProblems: Problem[]) => {
    const now = new Date().toISOString();
    setProgress((prev) => {
      const nextMistakes = { ...prev.mistakes };
      for (const p of wrongProblems) {
        if (!nextMistakes[p.id]) {
          nextMistakes[p.id] = {
            problemId: p.id,
            unitId: p.unitId,
            patternId: p.patternId,
            questionNum: p.num,
            format: p.format,
            errorType: p.difficulty === 'Trap-Heavy' ? 'Boundary / Edge-Case Trap' : 'Conceptual Gap',
            note: 'Logged automatically from Timed Mock report.',
            resolved: false,
            createdAt: now,
            updatedAt: now,
          };
        }
      }
      return { ...prev, mistakes: nextMistakes };
    });
  };

  const handleToggleMistakeResolved = (problemId: string) => {
    setProgress((prev) => {
      const existing = prev.mistakes[problemId];
      if (!existing) return prev;
      return {
        ...prev,
        mistakes: {
          ...prev.mistakes,
          [problemId]: {
            ...existing,
            resolved: !existing.resolved,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleDeleteMistake = (problemId: string) => {
    setProgress((prev) => {
      const next = { ...prev.mistakes };
      delete next[problemId];
      return { ...prev, mistakes: next };
    });
  };

  const handleSaveMockHistory = (entry: MockHistoryEntry) => {
    setProgress((prev) => ({
      ...prev,
      mockHistory: [entry, ...prev.mockHistory].slice(0, 25),
    }));
  };

  const handleImportJson = (raw: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<UnitProgressState>;
      const base = emptyUnitProgress();
      const nextMistakes = parsed.mistakes && typeof parsed.mistakes === 'object' ? parsed.mistakes : {};
      const nextBookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
      const nextAttempts = parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {};
      setProgress((prev) => ({
        attempts: { ...base.attempts, ...prev.attempts, ...nextAttempts },
        bookmarks: Array.from(new Set([...prev.bookmarks, ...nextBookmarks])),
        mistakes: { ...prev.mistakes, ...nextMistakes },
        mockHistory: prev.mockHistory,
      }));
      return {
        ok: true,
        message: `Imported ${Object.keys(nextMistakes).length} mistake entries and ${Object.keys(nextAttempts).length} attempts.`,
      };
    } catch {
      return { ok: false, message: 'Could not parse JSON file. Export a backup from this app to verify format.' };
    }
  };

  const handleDrillPatterns = (patternIds: string[]) => {
    setFilters({ ...INITIAL_FILTERS, patternIds });
    const first = dataset.problems.find((p) => patternIds.includes(p.patternId));
    if (first) setActiveProblemId(first.id);
    setMode('practice');
  };

  const drawerProblem = drawerProblemId
    ? dataset.problems.find((p) => p.id === drawerProblemId) ?? null
    : null;
  const drawerPattern = drawerProblem
    ? dataset.patterns.find((pat) => pat.id === drawerProblem.patternId) ?? null
    : null;

  return (
    <div className="app-shell">
      <Navbar
        units={UNIT_MANIFEST}
        activeUnitId={activeUnitId}
        onUnitChange={handleUnitChange}
        mode={mode}
        onModeChange={setMode}
        settings={settings}
        onToggleNegativeMarking={() =>
          setSettings((s) => ({ ...s, negativeMarking: !s.negativeMarking }))
        }
        onToggleTheme={() =>
          setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
        }
        onOpenShortcuts={() => setShortcutsOpen(true)}
        score={overall.score}
        maxScoreAttempted={overall.maxScoreAttempted}
        attemptedCount={overall.attempted}
        totalCount={overall.total}
        mistakeCount={Object.values(progress.mistakes).filter((m) => !m.resolved).length}
      />

      <main className="app-main">
        {mode === 'practice' && (
          <PracticeView
            patterns={dataset.patterns}
            problems={dataset.problems}
            attempts={progress.attempts}
            bookmarks={progress.bookmarks}
            mistakes={progress.mistakes}
            negativeMarking={settings.negativeMarking}
            filters={filters}
            onFiltersChange={setFilters}
            activeProblemId={activeProblemId}
            onSelectProblem={setActiveProblemId}
            onCheckAttempt={handleCheckAttempt}
            onResetAttempt={handleResetAttempt}
            onToggleBookmark={handleToggleBookmark}
            onOpenDrawer={setDrawerProblemId}
            shortcutsDisabled={drawerProblemId !== null || shortcutsOpen}
          />
        )}

        {mode === 'mock' && (
          <MockView
            unitId={activeUnitId}
            patterns={dataset.patterns}
            problems={dataset.problems}
            negativeMarking={settings.negativeMarking}
            mockHistory={progress.mockHistory}
            onSaveMockHistory={handleSaveMockHistory}
            onLogBatchMistakes={handleLogBatchMistakes}
            onOpenDrawer={setDrawerProblemId}
            shortcutsDisabled={drawerProblemId !== null || shortcutsOpen}
          />
        )}

        {mode === 'analytics' && (
          <AnalyticsView
            patterns={dataset.patterns}
            problems={dataset.problems}
            attempts={progress.attempts}
            negativeMarking={settings.negativeMarking}
            onDrillPatterns={handleDrillPatterns}
            onResetAllProgress={handleResetAllAttempts}
          />
        )}

        {mode === 'mistakes' && (
          <MistakeLogView
            unitId={activeUnitId}
            patterns={dataset.patterns}
            problems={dataset.problems}
            progress={progress}
            onToggleResolved={handleToggleMistakeResolved}
            onDeleteMistake={handleDeleteMistake}
            onOpenDrawer={setDrawerProblemId}
            onImportJson={handleImportJson}
          />
        )}

        {mode === 'audit' && (
          <AuditView
            dataset={dataset}
            onPracticePattern={(pid) => handleDrillPatterns([pid])}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>
          {dataset.unit.exam} • {dataset.unit.code}: {dataset.unit.title} ({dataset.problems.length} verified PYQ-style problems)
        </span>
        <span>Progress &amp; Mistake Log saved locally in your browser</span>
      </footer>

      <SolutionDrawer
        open={drawerProblemId !== null}
        onClose={() => setDrawerProblemId(null)}
        problem={drawerProblem}
        pattern={drawerPattern}
        attempt={drawerProblem ? progress.attempts[drawerProblem.id] : undefined}
        mistake={drawerProblem ? progress.mistakes[drawerProblem.id] : undefined}
        isBookmarked={drawerProblem ? progress.bookmarks.includes(drawerProblem.id) : false}
        onToggleBookmark={handleToggleBookmark}
        onSaveMistake={handleSaveMistake}
        onDeleteMistake={handleDeleteMistake}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
export default App;
