import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  NotebookPen,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import type {
  AttemptRecord,
  DifficultyLevel,
  MistakeLogEntry,
  PatternMeta,
  Problem,
  QuestionFormat,
  UserResponse,
} from '../types/trainer';
import {
  formatAnswerSummary,
  formatScore,
  getNegativePenalty,
  gradeProblem,
} from '../utils/grading';
import { isButtonOrLink, isTextEntryElement, optionKeyFromEvent } from '../utils/keyboard';
import { MathText } from './MathText';

export type StatusFilter =
  | 'all'
  | 'unattempted'
  | 'correct'
  | 'incorrect'
  | 'bookmarked'
  | 'mistakes';

export interface PracticeFilters {
  patternIds: string[];
  format: QuestionFormat | 'all';
  difficulty: DifficultyLevel | 'all';
  hybridOnly: boolean;
  status: StatusFilter;
  query: string;
}

interface PracticeViewProps {
  patterns: PatternMeta[];
  problems: Problem[];
  attempts: Record<string, AttemptRecord>;
  bookmarks: string[];
  mistakes: Record<string, MistakeLogEntry>;
  negativeMarking: boolean;
  filters: PracticeFilters;
  onFiltersChange: (next: PracticeFilters) => void;
  activeProblemId: string;
  onSelectProblem: (problemId: string) => void;
  onCheckAttempt: (problem: Problem, response: UserResponse) => void;
  onResetAttempt: (problemId: string) => void;
  onToggleBookmark: (problemId: string) => void;
  onOpenDrawer: (problemId: string) => void;
  shortcutsDisabled: boolean;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  patterns,
  problems,
  attempts,
  bookmarks,
  mistakes,
  negativeMarking,
  filters,
  onFiltersChange,
  activeProblemId,
  onSelectProblem,
  onCheckAttempt,
  onResetAttempt,
  onToggleBookmark,
  onOpenDrawer,
  shortcutsDisabled,
}) => {
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const [draft, setDraft] = useState<UserResponse>({});
  const [validationMsg, setValidationMsg] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const filteredProblems = useMemo(() => {
    const qLower = filters.query.trim().toLowerCase();
    return problems.filter((p) => {
      if (filters.patternIds.length > 0 && !filters.patternIds.includes(p.patternId)) {
        return false;
      }
      if (filters.format !== 'all' && p.format !== filters.format) return false;
      if (filters.difficulty !== 'all' && p.difficulty !== filters.difficulty) return false;
      if (filters.hybridOnly && !p.isHybrid) return false;

      const att = attempts[p.id];
      if (filters.status === 'unattempted' && att) return false;
      if (filters.status === 'correct' && (!att || !att.isCorrect)) return false;
      if (filters.status === 'incorrect' && (!att || att.isCorrect)) return false;
      if (filters.status === 'bookmarked' && !bookmarkSet.has(p.id)) return false;
      if (filters.status === 'mistakes' && !mistakes[p.id]) return false;

      if (qLower) {
        const altText = p.alternativeApproaches.map((a) => `${a.title} ${a.sketch}`).join(' ');
        const hay = `${p.id} q${p.num} ${p.patternId} ${p.stem} ${p.solution} ${p.standardSteps.join(' ')} ${altText} ${p.spotItFast}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [problems, filters, attempts, bookmarkSet, mistakes]);

  const activeIndex = useMemo(() => {
    const idx = filteredProblems.findIndex((p) => p.id === activeProblemId);
    return idx >= 0 ? idx : 0;
  }, [filteredProblems, activeProblemId]);

  const activeProblem = filteredProblems[activeIndex] ?? null;
  const activeAttempt = activeProblem ? attempts[activeProblem.id] : undefined;

  useEffect(() => {
    if (activeProblem && activeProblem.id !== activeProblemId) {
      onSelectProblem(activeProblem.id);
    }
  }, [activeProblem?.id, activeProblemId, onSelectProblem]);

  useEffect(() => {
    if (activeProblem) {
      setDraft(attempts[activeProblem.id]?.response ?? {});
      setValidationMsg('');
    }
  }, [activeProblem?.id]);

  const submitCurrentDraft = () => {
    if (!activeProblem) return;
    const res = gradeProblem(activeProblem, draft, negativeMarking);
    if (!res.isValid) {
      setValidationMsg(res.validationMessage ?? 'Please enter a valid response.');
      return;
    }
    setValidationMsg('');
    onCheckAttempt(activeProblem, res.normalizedResponse);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentDraft();
  };

  useEffect(() => {
    if (shortcutsDisabled || !activeProblem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;

      const inText = isTextEntryElement(e.target);

      if (e.key === 'Enter') {
        // Inside NAT input the native <form onSubmit> already submits; skip double-fire.
        if (!inText && !isButtonOrLink(e.target)) {
          e.preventDefault();
          submitCurrentDraft();
        }
        return;
      }

      if (inText) return;

      const lower = e.key.toLowerCase();
      if (lower === 'n' || e.key === 'ArrowRight') {
        if (activeIndex < filteredProblems.length - 1) {
          e.preventDefault();
          onSelectProblem(filteredProblems[activeIndex + 1].id);
        }
        return;
      }
      if (lower === 'p' || e.key === 'ArrowLeft') {
        if (activeIndex > 0) {
          e.preventDefault();
          onSelectProblem(filteredProblems[activeIndex - 1].id);
        }
        return;
      }
      if (lower === 's') {
        e.preventDefault();
        onOpenDrawer(activeProblem.id);
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        onToggleBookmark(activeProblem.id);
        return;
      }
      if (lower === 'c') {
        e.preventDefault();
        if (activeAttempt) onResetAttempt(activeProblem.id);
        setDraft({});
        setValidationMsg('');
        return;
      }

      const optKey = optionKeyFromEvent(e);
      if (optKey && activeProblem.format !== 'NAT') {
        const exists = activeProblem.options.some((o) => o.key === optKey);
        if (!exists) return;
        e.preventDefault();
        if (activeProblem.format === 'MCQ') {
          setDraft({ mcq: optKey });
        } else {
          const current = draft.msq ?? [];
          const next = current.includes(optKey)
            ? current.filter((k) => k !== optKey)
            : [...current, optKey];
          setDraft({ msq: next });
        }
        setValidationMsg('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsDisabled,
    activeProblem,
    activeAttempt,
    activeIndex,
    filteredProblems,
    draft,
    negativeMarking,
    onSelectProblem,
    onOpenDrawer,
    onToggleBookmark,
    onResetAttempt,
    onCheckAttempt,
  ]);

  const resetFilters = () =>
    onFiltersChange({
      patternIds: [],
      format: 'all',
      difficulty: 'all',
      hybridOnly: false,
      status: 'all',
      query: '',
    });

  const activeFilterCount =
    (filters.patternIds.length > 0 ? 1 : 0) +
    (filters.format !== 'all' ? 1 : 0) +
    (filters.difficulty !== 'all' ? 1 : 0) +
    (filters.hybridOnly ? 1 : 0) +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.query.trim() ? 1 : 0);

  return (
    <div className="practice-shell">
      <search className="filter-bar" aria-label="Filter practice questions">
        <div className="filter-bar-top">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" className="search-icon" />
            <label htmlFor="practice-search" className="visually-hidden">
              Search questions
            </label>
            <input
              id="practice-search"
              type="search"
              placeholder="Search Q#, pattern, theorem, keyword (e.g. Stirling, Cauchy)..."
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary filter-toggle-btn"
            aria-expanded={showFiltersMobile}
            onClick={() => setShowFiltersMobile((v) => !v)}
          >
            <Filter size={15} aria-hidden="true" />
            <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
          </button>

          <span className="filter-count" role="status" aria-live="polite">
            {filteredProblems.length} / {problems.length} questions
          </span>

          {activeFilterCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              Reset
            </button>
          )}
        </div>

        <div className={`filter-controls ${showFiltersMobile ? 'is-open' : ''}`}>
          <div className="filter-item">
            <label htmlFor="filter-pattern">Pattern</label>
            <select
              id="filter-pattern"
              value={filters.patternIds.length === 1 ? filters.patternIds[0] : filters.patternIds.length > 1 ? '__multi__' : 'all'}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'all') onFiltersChange({ ...filters, patternIds: [] });
                else if (v !== '__multi__') onFiltersChange({ ...filters, patternIds: [v] });
              }}
            >
              <option value="all">All Patterns (P01–P18)</option>
              {filters.patternIds.length > 1 && (
                <option value="__multi__">Weak Queue ({filters.patternIds.length} patterns)</option>
              )}
              {patterns.map((pat) => (
                <option key={pat.id} value={pat.id}>
                  {pat.id} — {pat.title}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label htmlFor="filter-format">Format</label>
            <select
              id="filter-format"
              value={filters.format}
              onChange={(e) =>
                onFiltersChange({ ...filters, format: e.target.value as QuestionFormat | 'all' })
              }
            >
              <option value="all">All Formats</option>
              <option value="MCQ">MCQ (Single)</option>
              <option value="MSQ">MSQ (Multi)</option>
              <option value="NAT">NAT (Numeric)</option>
            </select>
          </div>

          <div className="filter-item">
            <label htmlFor="filter-difficulty">Difficulty</label>
            <select
              id="filter-difficulty"
              value={filters.difficulty}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  difficulty: e.target.value as DifficultyLevel | 'all',
                })
              }
            >
              <option value="all">All Levels</option>
              <option value="Core">Core</option>
              <option value="Exam-Standard">Exam-Standard</option>
              <option value="Trap-Heavy">Trap-Heavy</option>
            </select>
          </div>

          <div className="filter-item">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) =>
                onFiltersChange({ ...filters, status: e.target.value as StatusFilter })
              }
            >
              <option value="all">All Status</option>
              <option value="unattempted">Unattempted</option>
              <option value="correct">Correct</option>
              <option value="incorrect">Incorrect</option>
              <option value="bookmarked">Bookmarked</option>
              <option value="mistakes">In Mistake Log</option>
            </select>
          </div>

          <label className="checkbox-inline filter-hybrid">
            <input
              type="checkbox"
              checked={filters.hybridOnly}
              onChange={(e) => onFiltersChange({ ...filters, hybridOnly: e.target.checked })}
            />
            <span>Hybrid/Twist only</span>
          </label>
        </div>
      </search>

      <div className="practice-layout">
        <aside className="palette-panel" aria-label="Question navigator">
          <div className="palette-head">
            <span>Palette</span>
            <span className="palette-sub">{filteredProblems.length} shown</span>
          </div>
          <div className="palette-grid">
            {filteredProblems.map((p) => {
              const att = attempts[p.id];
              const isActive = activeProblem?.id === p.id;
              const isBm = bookmarkSet.has(p.id);
              const inLog = Boolean(mistakes[p.id]);
              let statusClass = 'is-unattempted';
              if (att) statusClass = att.isCorrect ? 'is-correct' : 'is-incorrect';
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`palette-btn ${statusClass} ${isActive ? 'is-active' : ''} ${
                    isBm ? 'is-bookmarked' : ''
                  }`}
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`Question ${p.num}, ${p.patternId}, ${p.format}${
                    att ? (att.isCorrect ? ', correct' : ', incorrect') : ', unattempted'
                  }${isBm ? ', bookmarked' : ''}${inLog ? ', in mistake log' : ''}`}
                  onClick={() => onSelectProblem(p.id)}
                >
                  <span>{p.num}</span>
                  {inLog && <span className="palette-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <div className="palette-legend">
            <span><i className="leg leg-ok" /> Correct</span>
            <span><i className="leg leg-bad" /> Incorrect</span>
            <span><i className="leg leg-bm" /> Bookmarked</span>
            <span><i className="leg leg-log" /> Mistake Log</span>
          </div>
        </aside>

        <section className="question-stage" aria-label="Active question">
          {!activeProblem ? (
            <div className="card empty-state">
              <h2>No questions match the current filters</h2>
              <p>Try clearing a filter or broadening your search term.</p>
              <button type="button" className="btn btn-primary" onClick={resetFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <article className="card question-card">
              <div className="q-header">
                <div className="q-meta">
                  <span className="q-num">Q{activeProblem.num}</span>
                  <span className="pill pill-pattern">{activeProblem.patternId}</span>
                  <span className="pill">{activeProblem.sourceTag}</span>
                  <span className={`pill pill-format-${activeProblem.format.toLowerCase()}`}>
                    {activeProblem.format}
                  </span>
                  <span className={`pill pill-diff-${activeProblem.difficulty.toLowerCase().replace(/\s+/g, '-')}`}>
                    {activeProblem.difficulty}
                  </span>
                  <span className="pill">{activeProblem.targetTimeLabel}</span>
                  <span className="pill">
                    +{activeProblem.marks}m
                    {activeProblem.format === 'MCQ' && negativeMarking
                      ? ` / −${formatScore(getNegativePenalty(activeProblem, true))}`
                      : ' / 0'}
                  </span>
                  {activeProblem.isHybrid && <span className="pill pill-hybrid">Hybrid/Twist</span>}
                </div>

                <button
                  type="button"
                  className={`icon-btn ${bookmarkSet.has(activeProblem.id) ? 'is-bookmarked' : ''}`}
                  onClick={() => onToggleBookmark(activeProblem.id)}
                  aria-label={bookmarkSet.has(activeProblem.id) ? 'Remove bookmark' : 'Bookmark question'}
                  title={bookmarkSet.has(activeProblem.id) ? 'Bookmarked (F)' : 'Bookmark (F)'}
                >
                  <Bookmark
                    size={18}
                    fill={bookmarkSet.has(activeProblem.id) ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className="q-stem">
                <MathText text={activeProblem.stem} as="div" />
              </div>

              <form onSubmit={handleSubmit} noValidate>
                {activeProblem.format === 'MCQ' && (
                  <fieldset className="options-fieldset">
                    <legend className="options-legend">Select one correct option:</legend>
                    {activeProblem.options.map((opt) => {
                      const checked = draft.mcq === opt.key;
                      const isKey = activeAttempt && activeProblem.answer.mcq === opt.key;
                      const isWrongPick = activeAttempt && checked && !isKey;
                      return (
                        <label
                          key={opt.key}
                          className={`option-row ${checked ? 'is-selected' : ''} ${
                            activeAttempt && isKey ? 'is-answer-key' : ''
                          } ${isWrongPick ? 'is-wrong-pick' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`q-${activeProblem.id}`}
                            value={opt.key}
                            checked={checked}
                            onChange={() => {
                              setDraft({ mcq: opt.key });
                              setValidationMsg('');
                            }}
                          />
                          <span className="opt-key">{opt.key}</span>
                          <span className="opt-text">
                            <MathText text={opt.text} />
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                )}

                {activeProblem.format === 'MSQ' && (
                  <fieldset className="options-fieldset">
                    <legend className="options-legend">
                      Select <strong>all</strong> correct options (no partial credit, no negative marking):
                    </legend>
                    {activeProblem.options.map((opt) => {
                      const selectedList = draft.msq ?? [];
                      const checked = selectedList.includes(opt.key);
                      const isKey =
                        activeAttempt && (activeProblem.answer.msq ?? []).includes(opt.key);
                      const isWrongPick = activeAttempt && checked && !isKey;
                      const isMissed = activeAttempt && !checked && isKey;
                      return (
                        <label
                          key={opt.key}
                          className={`option-row ${checked ? 'is-selected' : ''} ${
                            activeAttempt && isKey ? 'is-answer-key' : ''
                          } ${isWrongPick ? 'is-wrong-pick' : ''} ${isMissed ? 'is-missed-key' : ''}`}
                        >
                          <input
                            type="checkbox"
                            name={`q-${activeProblem.id}-${opt.key}`}
                            value={opt.key}
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...selectedList, opt.key]
                                : selectedList.filter((k) => k !== opt.key);
                              setDraft({ msq: next });
                              setValidationMsg('');
                            }}
                          />
                          <span className="opt-key">{opt.key}</span>
                          <span className="opt-text">
                            <MathText text={opt.text} />
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                )}

                {activeProblem.format === 'NAT' && (
                  <div className="nat-box">
                    <label htmlFor={`nat-${activeProblem.id}`} className="nat-label">
                      Numerical Answer ({activeProblem.answer.nat?.roundingRule})
                    </label>
                    <input
                      id={`nat-${activeProblem.id}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="done"
                      aria-invalid={validationMsg ? 'true' : 'false'}
                      aria-describedby={`nat-help-${activeProblem.id}`}
                      className="nat-input"
                      placeholder="e.g., 2.48 or -4"
                      value={draft.nat ?? ''}
                      onChange={(e) => {
                        setDraft({ nat: e.target.value });
                        setValidationMsg('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                          e.preventDefault();
                        }
                      }}
                    />
                    <span id={`nat-help-${activeProblem.id}`} className="field-hint">
                      Virtual-calculator tolerance is checked automatically. Zero negative marking for NAT.
                    </span>
                  </div>
                )}

                {validationMsg && (
                  <div role="alert" className="validation-banner">
                    <AlertTriangle size={16} aria-hidden="true" /> {validationMsg}
                  </div>
                )}

                <div className="q-actions">
                  <button type="submit" className="btn btn-primary">
                    <span>{activeAttempt ? 'Re-check Answer' : 'Check Answer'}</span>
                    <kbd className="kbd-hint">↵</kbd>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onOpenDrawer(activeProblem.id)}
                  >
                    <BookOpen size={16} aria-hidden="true" />
                    <span>Solution &amp; Revision Drawer</span>
                    <kbd className="kbd-hint">S</kbd>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onOpenDrawer(activeProblem.id)}
                  >
                    <NotebookPen size={16} aria-hidden="true" />
                    <span>{mistakes[activeProblem.id] ? 'Edit Mistake Note' : 'Log Mistake'}</span>
                  </button>
                  {activeAttempt && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        onResetAttempt(activeProblem.id);
                        setDraft({});
                      }}
                    >
                      <RotateCcw size={14} aria-hidden="true" /> Clear <kbd className="kbd-hint">C</kbd>
                    </button>
                  )}
                </div>
              </form>

              {activeAttempt && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`result-banner ${activeAttempt.isCorrect ? 'is-ok' : 'is-bad'}`}
                >
                  <div className="result-head">
                    {activeAttempt.isCorrect ? (
                      <>
                        <CheckCircle2 size={20} aria-hidden="true" />
                        <strong>Correct!</strong>
                        <span className="delta-tag">+{formatScore(activeAttempt.marksAwarded)} marks</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={20} aria-hidden="true" />
                        <strong>Incorrect</strong>
                        <span className="delta-tag">
                          {formatScore(activeAttempt.marksAwarded)} marks
                          {activeAttempt.negativeApplied > 0 && ' (negative penalty applied)'}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="result-body">
                    <span>
                      Official Key: <strong>{formatAnswerSummary(activeProblem)}</strong>
                    </span>
                    {activeProblem.answer.nat && (
                      <span className="result-note">
                        {' '}
                        — <MathText text={activeProblem.answer.nat.exactNote} />
                      </span>
                    )}
                  </div>
                  <div className="result-quick">
                    <div className="result-section">
                      <div className="result-section-label">Fast Exam-Hall Solution</div>
                      <ol className="step-list">
                        {activeProblem.fastSteps.map((step, i) => (
                          <li key={i} className="step-item">
                            <span className="step-num" aria-hidden="true">{i + 1}</span>
                            <div className="step-body">
                              <MathText text={step} breakLongEquations />
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="result-section is-mistake-section">
                      <div className="result-section-label is-trap-label">Common Mistakes to Avoid</div>
                      <ul className="readable-list is-trap-list">
                        {activeProblem.commonMistakePoints.map((pt, i) => (
                          <li key={i} className="readable-item">
                            <div className="list-item-body">
                              <MathText text={pt} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="result-quick-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenDrawer(activeProblem.id)}
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        <span>Open Standard Solution &amp; Other Approaches</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="q-nav-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={activeIndex === 0}
                  onClick={() => onSelectProblem(filteredProblems[activeIndex - 1].id)}
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Previous <kbd className="kbd-hint">P</kbd>
                </button>
                <span className="q-nav-pos">
                  {activeIndex + 1} of {filteredProblems.length}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={activeIndex >= filteredProblems.length - 1}
                  onClick={() => onSelectProblem(filteredProblems[activeIndex + 1].id)}
                >
                  Next <kbd className="kbd-hint">N</kbd> <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="shortcut-strip" aria-label="Keyboard shortcut hints">
                <span><kbd className="kbd-key">N</kbd> Next</span>
                <span><kbd className="kbd-key">P</kbd> Prev</span>
                <span><kbd className="kbd-key">1–4</kbd> Option</span>
                <span><kbd className="kbd-key">↵</kbd> Check</span>
                <span><kbd className="kbd-key">S</kbd> Solution</span>
                <span><kbd className="kbd-key">F</kbd> Flag</span>
                <span><kbd className="kbd-key">C</kbd> Clear</span>
                <span><kbd className="kbd-key">?</kbd> All Shortcuts</span>
              </div>
            </article>
          )}
        </section>
      </div>
    </div>
  );
};
