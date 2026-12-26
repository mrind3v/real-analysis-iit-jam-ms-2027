import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Pause,
  Play,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  ActiveMockState,
  FullMockOrderMode,
  MockHistoryEntry,
  PatternMeta,
  Problem,
  QuestionFormat,
  UserResponse,
} from '../types/trainer';
import {
  formatAnswerSummary,
  formatResponseSummary,
  formatScore,
  gradeProblem,
} from '../utils/grading';
import { isButtonOrLink, isTextEntryElement, optionKeyFromEvent } from '../utils/keyboard';
import {
  computeFullTestMeta,
  formatDurationLabel,
  orderProblemsForMock,
} from '../utils/mockHelpers';
import { loadActiveMock, saveActiveMock } from '../utils/storage';
import { MathText } from './MathText';

interface MockViewProps {
  unitId: string;
  patterns: PatternMeta[];
  problems: Problem[];
  negativeMarking: boolean;
  mockHistory: MockHistoryEntry[];
  onSaveMockHistory: (entry: MockHistoryEntry) => void;
  onLogBatchMistakes: (problems: Problem[]) => void;
  onOpenDrawer: (problemId: string) => void;
  shortcutsDisabled: boolean;
}

type FullTimePreset = 'recommended' | 'strict' | 'extended' | 'custom';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isAnsweredResponse(resp?: UserResponse): boolean {
  if (!resp) return false;
  return Boolean(resp.mcq || (resp.msq && resp.msq.length > 0) || resp.nat?.trim());
}

export const MockView: React.FC<MockViewProps> = ({
  unitId,
  patterns,
  problems,
  negativeMarking,
  mockHistory,
  onSaveMockHistory,
  onLogBatchMistakes,
  onOpenDrawer,
  shortcutsDisabled,
}) => {
  const problemMap = useMemo(() => new Map(problems.map((p) => [p.id, p])), [problems]);
  const fullMeta = useMemo(() => computeFullTestMeta(problems), [problems]);

  const [activeMock, setActiveMock] = useState<ActiveMockState | null>(() => loadActiveMock(unitId));
  const [sectionFilter, setSectionFilter] = useState<'ALL' | QuestionFormat>('ALL');
  const [finishedMock, setFinishedMock] = useState<{
    entry: MockHistoryEntry;
    responses: Record<string, UserResponse>;
    problemList: Problem[];
    logged: boolean;
  } | null>(null);

  // Full-length test configuration state
  const [fullTimePreset, setFullTimePreset] = useState<FullTimePreset>('recommended');
  const [fullCustomMin, setFullCustomMin] = useState<number>(fullMeta.recommendedMin);
  const [fullOrderMode, setFullOrderMode] = useState<FullMockOrderMode>('jam-sections');

  // Custom mock builder state
  const [customCount, setCustomCount] = useState(15);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [customFormat, setCustomFormat] = useState<QuestionFormat | 'all'>('all');
  const [customHybridOnly, setCustomHybridOnly] = useState(false);

  // Reload active mock cleanly when switching units
  const prevUnitRef = useRef(unitId);
  useEffect(() => {
    if (prevUnitRef.current !== unitId) {
      prevUnitRef.current = unitId;
      setActiveMock(loadActiveMock(unitId));
      setFinishedMock(null);
      setSectionFilter('ALL');
      setFullCustomMin(fullMeta.recommendedMin);
    }
  }, [unitId, fullMeta.recommendedMin]);

  // Persist active mock session to localStorage
  useEffect(() => {
    saveActiveMock(unitId, activeMock);
  }, [unitId, activeMock]);

  const finalizeMock = (mock: ActiveMockState) => {
    const list = mock.problemIds
      .map((id) => problemMap.get(id))
      .filter((p): p is Problem => Boolean(p));
    let attemptedCount = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let scoreWithNeg = 0;
    let scoreWithoutNeg = 0;
    let maxScore = 0;
    const patMiss = new Map<string, number>();

    for (const p of list) {
      maxScore += p.marks;
      const resp = mock.responses[p.id];
      if (!resp) continue;
      const resNeg = gradeProblem(p, resp, true);
      if (!resNeg.isValid) continue;
      attemptedCount += 1;
      if (resNeg.isCorrect) {
        correctCount += 1;
        scoreWithNeg += p.marks;
        scoreWithoutNeg += p.marks;
      } else {
        incorrectCount += 1;
        scoreWithNeg += resNeg.marksAwarded;
        patMiss.set(p.patternId, (patMiss.get(p.patternId) ?? 0) + 1);
      }
    }

    const weakPatterns = [...patMiss.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([pid]) => pid);

    const entry: MockHistoryEntry = {
      id: `mock-${Date.now()}`,
      label: mock.label,
      startedAt: mock.startedAt,
      finishedAt: new Date().toISOString(),
      durationSec: Math.max(0, mock.totalSec - mock.remainingSec),
      totalQuestions: list.length,
      attemptedCount,
      correctCount,
      incorrectCount,
      scoreWithNeg,
      scoreWithoutNeg,
      maxScore,
      negativeMarkingUsed: negativeMarking,
      problemIds: list.map((p) => p.id),
      weakPatterns,
    };

    onSaveMockHistory(entry);
    setFinishedMock({ entry, responses: mock.responses, problemList: list, logged: false });
    setActiveMock(null);
    setSectionFilter('ALL');
  };

  useEffect(() => {
    if (!activeMock || activeMock.paused) return;
    const timer = window.setInterval(() => {
      setActiveMock((prev) => {
        if (!prev || prev.paused) return prev;
        if (prev.remainingSec <= 1) {
          queueMicrotask(() => finalizeMock({ ...prev, remainingSec: 0 }));
          return { ...prev, remainingSec: 0, paused: true };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeMock?.paused, Boolean(activeMock)]);

  // Keyboard shortcuts during an active mock session
  useEffect(() => {
    if (!activeMock || shortcutsDisabled) return;
    const qList = activeMock.problemIds.map((id) => problemMap.get(id)).filter((p): p is Problem => Boolean(p));
    const curr = qList[activeMock.currentIdx];
    if (!curr) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      const inText = isTextEntryElement(e.target);
      const lower = e.key.toLowerCase();

      if (lower === 't' && !inText) {
        e.preventDefault();
        setActiveMock((prev) => (prev ? { ...prev, paused: !prev.paused } : prev));
        return;
      }

      if (activeMock.paused) return;

      if (e.key === 'Enter') {
        const tag = e.target instanceof HTMLElement ? e.target.tagName : '';
        if (!isButtonOrLink(e.target) && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          if (activeMock.currentIdx < qList.length - 1) {
            e.preventDefault();
            setActiveMock((prev) =>
              prev ? { ...prev, currentIdx: Math.min(qList.length - 1, prev.currentIdx + 1) } : prev
            );
          }
        }
        return;
      }

      if (inText) return;

      if (lower === 'n' || e.key === 'ArrowRight') {
        if (activeMock.currentIdx < qList.length - 1) {
          e.preventDefault();
          setActiveMock((prev) =>
            prev ? { ...prev, currentIdx: Math.min(qList.length - 1, prev.currentIdx + 1) } : prev
          );
        }
        return;
      }
      if (lower === 'p' || e.key === 'ArrowLeft') {
        if (activeMock.currentIdx > 0) {
          e.preventDefault();
          setActiveMock((prev) =>
            prev ? { ...prev, currentIdx: Math.max(0, prev.currentIdx - 1) } : prev
          );
        }
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        setActiveMock((prev) => {
          if (!prev) return prev;
          const exists = prev.markedForReview.includes(curr.id);
          return {
            ...prev,
            markedForReview: exists
              ? prev.markedForReview.filter((id) => id !== curr.id)
              : [...prev.markedForReview, curr.id],
          };
        });
        return;
      }
      if (lower === 'c') {
        e.preventDefault();
        setActiveMock((prev) => {
          if (!prev) return prev;
          const copy = { ...prev.responses };
          delete copy[curr.id];
          return { ...prev, responses: copy };
        });
        return;
      }

      const optKey = optionKeyFromEvent(e);
      if (optKey && curr.format !== 'NAT' && curr.options.some((o) => o.key === optKey)) {
        e.preventDefault();
        setActiveMock((prev) => {
          if (!prev) return prev;
          const existing = prev.responses[curr.id] ?? {};
          const nextResp: UserResponse =
            curr.format === 'MCQ'
              ? { mcq: optKey }
              : {
                  msq: (existing.msq ?? []).includes(optKey)
                    ? (existing.msq ?? []).filter((k) => k !== optKey)
                    : [...(existing.msq ?? []), optKey],
                };
          return { ...prev, responses: { ...prev.responses, [curr.id]: nextResp } };
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMock, shortcutsDisabled, problemMap]);

  const startMock = (label: string, subset: Problem[], minutes: number, isFullLength = false) => {
    if (subset.length === 0) return;
    if (activeMock) {
      const ok = window.confirm('A mock test is currently in progress. Replace it with a new test?');
      if (!ok) return;
    }
    const totalSec = Math.max(60, Math.round(minutes) * 60);
    setFinishedMock(null);
    setSectionFilter('ALL');
    setActiveMock({
      label,
      problemIds: subset.map((p) => p.id),
      startedAt: new Date().toISOString(),
      remainingSec: totalSec,
      totalSec,
      paused: false,
      currentIdx: 0,
      responses: {},
      markedForReview: [],
      isFullLength,
    });
  };

  const chosenFullMinutes =
    fullTimePreset === 'recommended'
      ? fullMeta.recommendedMin
      : fullTimePreset === 'strict'
      ? fullMeta.strictMin
      : fullTimePreset === 'extended'
      ? fullMeta.extendedMin
      : Math.min(360, Math.max(30, Math.round(fullCustomMin) || fullMeta.recommendedMin));

  const launchFullLength = () => {
    const ordered = orderProblemsForMock(problems, fullOrderMode);
    const orderTag =
      fullOrderMode === 'jam-sections'
        ? 'JAM Sections'
        : fullOrderMode === 'pattern-order'
        ? 'Pattern Order'
        : 'Shuffled';
    startMock(
      `Full-Length Test (${ordered.length} Q · ${orderTag} · ${formatDurationLabel(chosenFullMinutes)})`,
      ordered,
      chosenFullMinutes,
      true
    );
  };

  const launchJamMini = () => {
    const mcqs = shuffle(problems.filter((p) => p.format === 'MCQ')).slice(0, 10);
    const msqs = shuffle(problems.filter((p) => p.format === 'MSQ')).slice(0, 4);
    const nats = shuffle(problems.filter((p) => p.format === 'NAT')).slice(0, 6);
    startMock('JAM 20-Q Mini-Mock (10 MCQ / 4 MSQ / 6 NAT)', [...mcqs, ...msqs, ...nats], 40);
  };

  const launchTrapSprint = () => {
    const traps = shuffle(problems.filter((p) => p.difficulty === 'Trap-Heavy')).slice(0, 15);
    startMock('Trap-Heavy Sprint (15 Q)', traps, 30);
  };

  const launchGapDrill = () => {
    const underIds = new Set(
      patterns.filter((p) => p.underRepresented || p.isSyllabusGap).map((p) => p.id)
    );
    const subset = shuffle(problems.filter((p) => underIds.has(p.patternId))).slice(0, 20);
    startMock('Under-Represented & Gap Drill (20 Q)', subset, 40);
  };

  const launchCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const pool = problems.filter((p) => {
      if (customFormat !== 'all' && p.format !== customFormat) return false;
      if (customHybridOnly && !p.isHybrid) return false;
      return true;
    });
    const picked = shuffle(pool).slice(0, Math.min(customCount, pool.length));
    startMock(`Custom Mock (${picked.length} Q)`, picked, customMinutes);
  };

  const handleManualSubmit = () => {
    if (!activeMock) return;
    const answeredCount = activeMock.problemIds.filter((id) =>
      isAnsweredResponse(activeMock.responses[id])
    ).length;
    const unanswered = activeMock.problemIds.length - answeredCount;
    if (unanswered > 0) {
      const ok = window.confirm(
        `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. Submit mock now?`
      );
      if (!ok) return;
    }
    finalizeMock(activeMock);
  };

  const handleDiscardMock = () => {
    if (!activeMock) return;
    if (window.confirm('Discard the current mock session and all unsaved mock answers?')) {
      setActiveMock(null);
      setSectionFilter('ALL');
    }
  };

  // ---------------- ACTIVE MOCK VIEW ----------------
  if (activeMock) {
    const qList = activeMock.problemIds.map((id) => problemMap.get(id)!).filter(Boolean);
    const curr = qList[activeMock.currentIdx];
    const currResp = activeMock.responses[curr.id] ?? {};
    const isMarked = activeMock.markedForReview.includes(curr.id);
    const lowTime = activeMock.remainingSec <= 300;
    const answeredTotal = qList.filter((p) => isAnsweredResponse(activeMock.responses[p.id])).length;

    const sectionCounts = (['MCQ', 'MSQ', 'NAT'] as QuestionFormat[]).map((fmt) => {
      const items = qList.map((p, idx) => ({ p, idx })).filter(({ p }) => p.format === fmt);
      const ans = items.filter(({ p }) => isAnsweredResponse(activeMock.responses[p.id])).length;
      return { fmt, total: items.length, answered: ans, firstIdx: items[0]?.idx ?? 0 };
    });
    const activeSectionCount = sectionCounts.filter((s) => s.total > 0).length;
    const paletteEntries = qList
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => sectionFilter === 'ALL' || p.format === sectionFilter);

    const updateResponse = (resp: UserResponse) => {
      setActiveMock((prev) => {
        if (!prev) return prev;
        return { ...prev, responses: { ...prev.responses, [curr.id]: resp } };
      });
    };

    const toggleReview = () => {
      setActiveMock((prev) => {
        if (!prev) return prev;
        const exists = prev.markedForReview.includes(curr.id);
        return {
          ...prev,
          markedForReview: exists
            ? prev.markedForReview.filter((id) => id !== curr.id)
            : [...prev.markedForReview, curr.id],
        };
      });
    };

    return (
      <div className="mock-active">
        <div className="mock-topbar card">
          <div>
            <div className="mock-label">{activeMock.label}</div>
            <div className="mock-sub">
              {answeredTotal} / {qList.length} answered • Auto-saved locally • Grading deferred until submit
            </div>
          </div>

          <div className="mock-topbar-actions">
            <div className={`mock-clock ${lowTime ? 'is-low' : ''}`} role="timer" aria-live="off">
              <Timer size={18} aria-hidden="true" />
              <span>{formatClock(activeMock.remainingSec)}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveMock((p) => (p ? { ...p, paused: !p.paused } : p))}
            >
              {activeMock.paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              <span>{activeMock.paused ? 'Resume' : 'Pause'}</span>
              <kbd className="kbd-hint">T</kbd>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm text-danger"
              onClick={handleDiscardMock}
              title="Discard this mock attempt"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Discard</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleManualSubmit}
            >
              Submit Mock
            </button>
          </div>
        </div>

        <div className="practice-layout">
          <aside className="palette-panel" aria-label="Mock question palette">
            <div className="palette-head">
              <span>Mock Palette</span>
              <span className="palette-sub">{paletteEntries.length} shown</span>
            </div>

            {activeSectionCount > 1 && (
              <div className="section-pills" role="group" aria-label="Filter palette by section">
                <button
                  type="button"
                  className={`section-pill ${sectionFilter === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setSectionFilter('ALL')}
                >
                  All ({answeredTotal}/{qList.length})
                </button>
                {sectionCounts
                  .filter((s) => s.total > 0)
                  .map((s) => {
                    const secLabel = s.fmt === 'MCQ' ? 'Sec A' : s.fmt === 'MSQ' ? 'Sec B' : 'Sec C';
                    return (
                      <button
                        key={s.fmt}
                        type="button"
                        className={`section-pill ${sectionFilter === s.fmt ? 'is-active' : ''}`}
                        onClick={() => {
                          setSectionFilter(s.fmt);
                          if (curr.format !== s.fmt) {
                            setActiveMock((prev) =>
                              prev ? { ...prev, currentIdx: s.firstIdx } : prev
                            );
                          }
                        }}
                      >
                        {secLabel}: {s.fmt} ({s.answered}/{s.total})
                      </button>
                    );
                  })}
              </div>
            )}

            <div className="palette-grid">
              {paletteEntries.map(({ p, idx }) => {
                const answered = isAnsweredResponse(activeMock.responses[p.id]);
                const rev = activeMock.markedForReview.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`palette-btn ${answered ? 'is-answered' : 'is-unattempted'} ${
                      rev ? 'is-review' : ''
                    } ${idx === activeMock.currentIdx ? 'is-active' : ''}`}
                    onClick={() =>
                      setActiveMock((prev) => (prev ? { ...prev, currentIdx: idx } : prev))
                    }
                    title={`#${idx + 1} (Q${p.num} · ${p.format} · ${p.marks}m)`}
                  >
                    <span>{idx + 1}</span>
                  </button>
                );
              })}
            </div>
            <div className="palette-legend">
              <span><i className="leg leg-ans" /> Answered</span>
              <span><i className="leg leg-rev" /> Review</span>
            </div>
          </aside>

          <section className="card question-card">
            <div className="q-header">
              <div className="q-meta">
                <span className="q-num">
                  #{activeMock.currentIdx + 1} (Q{curr.num})
                </span>
                <span className={`pill pill-format-${curr.format.toLowerCase()}`}>{curr.format}</span>
                <span className="pill">+{curr.marks}m</span>
                <span className="pill">{curr.difficulty}</span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${isMarked ? 'btn-warning' : 'btn-ghost'}`}
                onClick={toggleReview}
              >
                <Flag size={14} aria-hidden="true" />
                <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
                <kbd className="kbd-hint">F</kbd>
              </button>
            </div>

            {activeMock.paused ? (
              <div className="empty-state">
                <h2>Mock Paused</h2>
                <p>Click Resume (or press <kbd className="kbd-key">T</kbd>) to continue your timed session.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveMock((p) => (p ? { ...p, paused: false } : p))}
                >
                  Resume Timer
                </button>
              </div>
            ) : (
              <>
                <div className="q-stem">
                  <MathText text={curr.stem} as="div" />
                </div>

                {curr.format === 'MCQ' && (
                  <fieldset className="options-fieldset">
                    <legend className="options-legend">Select one option (keys 1–4):</legend>
                    {curr.options.map((opt) => (
                      <label
                        key={opt.key}
                        className={`option-row ${currResp.mcq === opt.key ? 'is-selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name={`mock-${curr.id}`}
                          checked={currResp.mcq === opt.key}
                          onChange={() => updateResponse({ mcq: opt.key })}
                        />
                        <span className="opt-key">{opt.key}</span>
                        <span className="opt-text">
                          <MathText text={opt.text} />
                        </span>
                      </label>
                    ))}
                  </fieldset>
                )}

                {curr.format === 'MSQ' && (
                  <fieldset className="options-fieldset">
                    <legend className="options-legend">Select all correct options (keys 1–4):</legend>
                    {curr.options.map((opt) => {
                      const sel = currResp.msq ?? [];
                      const checked = sel.includes(opt.key);
                      return (
                        <label
                          key={opt.key}
                          className={`option-row ${checked ? 'is-selected' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...sel, opt.key]
                                : sel.filter((k) => k !== opt.key);
                              updateResponse({ msq: next });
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

                {curr.format === 'NAT' && (
                  <div className="nat-box">
                    <label htmlFor={`mock-nat-${curr.id}`} className="nat-label">
                      Numerical Answer ({curr.answer.nat?.roundingRule})
                    </label>
                    <input
                      id={`mock-nat-${curr.id}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      className="nat-input"
                      placeholder="e.g., 2.48 or 6"
                      value={currResp.nat ?? ''}
                      onChange={(e) => updateResponse({ nat: e.target.value })}
                    />
                  </div>
                )}

                <div className="q-nav-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={activeMock.currentIdx === 0}
                    onClick={() =>
                      setActiveMock((p) => (p ? { ...p, currentIdx: p.currentIdx - 1 } : p))
                    }
                  >
                    <ChevronLeft size={16} aria-hidden="true" /> Previous <kbd className="kbd-hint">P</kbd>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setActiveMock((prev) => {
                        if (!prev) return prev;
                        const copy = { ...prev.responses };
                        delete copy[curr.id];
                        return { ...prev, responses: copy };
                      })
                    }
                  >
                    Clear Response <kbd className="kbd-hint">C</kbd>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={activeMock.currentIdx >= qList.length - 1}
                    onClick={() =>
                      setActiveMock((p) => (p ? { ...p, currentIdx: p.currentIdx + 1 } : p))
                    }
                  >
                    Next <kbd className="kbd-hint">N</kbd> <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>

                <div className="shortcut-strip" aria-label="Mock keyboard shortcuts">
                  <span><kbd className="kbd-key">N</kbd> Next</span>
                  <span><kbd className="kbd-key">P</kbd> Prev</span>
                  <span><kbd className="kbd-key">1–4</kbd> Option</span>
                  <span><kbd className="kbd-key">↵</kbd> Save &amp; Next</span>
                  <span><kbd className="kbd-key">F</kbd> Review</span>
                  <span><kbd className="kbd-key">C</kbd> Clear</span>
                  <span><kbd className="kbd-key">T</kbd> Pause</span>
                  <span><kbd className="kbd-key">?</kbd> All</span>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    );
  }

  // ---------------- MOCK REPORT VIEW ----------------
  if (finishedMock) {
    const { entry, responses, problemList, logged } = finishedMock;
    const wrongProblems = problemList.filter((p) => {
      const r = responses[p.id];
      if (!r) return false;
      const g = gradeProblem(p, r, true);
      return g.isValid && !g.isCorrect;
    });

    return (
      <div className="stack-lg">
        <div className="card report-hero">
          <div className="report-head">
            <div>
              <h1>Mock Report — {entry.label}</h1>
              <p className="muted">
                Time taken: {formatClock(entry.durationSec)} • Attempted {entry.attemptedCount} /{' '}
                {entry.totalQuestions}
              </p>
            </div>
            <div className="report-actions">
              {wrongProblems.length > 0 && !logged && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onLogBatchMistakes(wrongProblems);
                    setFinishedMock((f) => (f ? { ...f, logged: true } : f));
                  }}
                >
                  Log All {wrongProblems.length} Mistakes
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setFinishedMock(null)}
              >
                New Mock
              </button>
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">Score (With Neg. Mark)</span>
              <strong className="stat-value">
                {formatScore(entry.scoreWithNeg)} / {entry.maxScore}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Score (No Neg. Mark)</span>
              <strong className="stat-value">
                {formatScore(entry.scoreWithoutNeg)} / {entry.maxScore}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Correct / Incorrect</span>
              <strong className="stat-value">
                {entry.correctCount} / {entry.incorrectCount}
              </strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Weakest Patterns</span>
              <strong className="stat-value stat-sm">
                {entry.weakPatterns.length > 0 ? entry.weakPatterns.join(', ') : 'None!'}
              </strong>
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Question-by-Question Review</h2>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Q</th>
                  <th>Pattern</th>
                  <th>Format</th>
                  <th>Your Answer</th>
                  <th>Key</th>
                  <th>Status</th>
                  <th>Marks</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {problemList.map((p) => {
                  const resp = responses[p.id];
                  const g = resp ? gradeProblem(p, resp, negativeMarking) : null;
                  const answered = Boolean(g?.isValid);
                  return (
                    <tr key={p.id}>
                      <td><strong>Q{p.num}</strong></td>
                      <td><span className="pill pill-pattern">{p.patternId}</span></td>
                      <td>{p.format}</td>
                      <td>{answered ? formatResponseSummary(p, resp) : 'Skipped'}</td>
                      <td>{formatAnswerSummary(p)}</td>
                      <td>
                        {!answered ? (
                          <span className="muted">Skipped</span>
                        ) : g?.isCorrect ? (
                          <span className="status-ok"><CheckCircle2 size={14} aria-hidden="true" /> Correct</span>
                        ) : (
                          <span className="status-bad"><XCircle size={14} aria-hidden="true" /> Wrong</span>
                        )}
                      </td>
                      <td>{answered ? formatScore(g?.marksAwarded ?? 0) : '0'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onOpenDrawer(p.id)}
                        >
                          <BookOpen size={14} aria-hidden="true" /> Solution
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- MOCK SETUP VIEW ----------------
  return (
    <div className="stack-lg">
      {/* Dedicated Full-Length Test Section */}
      <section className="card full-mock-hero" aria-labelledby="full-mock-heading">
        <div className="full-mock-head">
          <div className="title-with-icon">
            <Award size={22} aria-hidden="true" />
            <h1 id="full-mock-heading">Full-Length Test — Entire Problem Set</h1>
          </div>
          <p className="muted">
            Attempt all {fullMeta.totalQuestions} questions in one timed sitting with deferred grading, section navigation, auto-saved progress, and JAM-style negative marking report.
          </p>
        </div>

        <div className="full-mock-meta-row">
          <span className="pill pill-pattern">{fullMeta.totalQuestions} Questions</span>
          <span className="pill">{fullMeta.totalMarks} Total Marks</span>
          <span className="pill pill-format-mcq">{fullMeta.mcqCount} MCQ</span>
          <span className="pill pill-format-msq">{fullMeta.msqCount} MSQ</span>
          <span className="pill pill-format-nat">{fullMeta.natCount} NAT</span>
          <span className="pill pill-gap">
            Target Sum: {fullMeta.rawTargetMin} min → Recommended {fullMeta.recommendedMin} min ({formatDurationLabel(fullMeta.recommendedMin)})
          </span>
        </div>

        <div className="full-mock-controls">
          <div className="field">
            <label htmlFor="full-time-preset">Time Limit</label>
            <select
              id="full-time-preset"
              value={fullTimePreset}
              onChange={(e) => setFullTimePreset(e.target.value as FullTimePreset)}
            >
              <option value="recommended">
                Recommended ({fullMeta.recommendedMin} min — {formatDurationLabel(fullMeta.recommendedMin)})
              </option>
              <option value="strict">
                JAM 3-Hour Strict ({fullMeta.strictMin} min — {formatDurationLabel(fullMeta.strictMin)})
              </option>
              <option value="extended">
                Extended ({fullMeta.extendedMin} min — {formatDurationLabel(fullMeta.extendedMin)})
              </option>
              <option value="custom">Custom Duration</option>
            </select>
          </div>

          {fullTimePreset === 'custom' && (
            <div className="field">
              <label htmlFor="full-time-custom">Minutes (30–360)</label>
              <input
                id="full-time-custom"
                type="number"
                min={30}
                max={360}
                className="nat-input"
                style={{ minHeight: '42px', width: '130px' }}
                value={fullCustomMin}
                onChange={(e) => setFullCustomMin(Number(e.target.value))}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="full-order-mode">Question Order</label>
            <select
              id="full-order-mode"
              value={fullOrderMode}
              onChange={(e) => setFullOrderMode(e.target.value as FullMockOrderMode)}
            >
              <option value="jam-sections">JAM Sections (Sec A: MCQ → Sec B: MSQ → Sec C: NAT)</option>
              <option value="pattern-order">Pattern Order (P01–P18)</option>
              <option value="shuffled">Shuffled (Randomized)</option>
            </select>
          </div>

          <button type="button" className="btn btn-primary" onClick={launchFullLength}>
            <Play size={16} aria-hidden="true" />
            <span>Start Full-Length Test ({chosenFullMinutes} min)</span>
          </button>
        </div>
      </section>

      <div className="card">
        <h2>Quick Mock Presets</h2>
        <p className="muted">
          Shorter timed drills with deferred grading, live countdown timer, Review flags, and keyboard shortcuts.
        </p>
        <div className="preset-grid">
          <div className="preset-card">
            <h3>JAM 20-Q Mini-Mock</h3>
            <p>10 MCQ + 4 MSQ + 6 NAT randomized across all 18 patterns. Mirrors real exam balance.</p>
            <div className="preset-meta">20 Questions • 40 min</div>
            <button type="button" className="btn btn-primary" onClick={launchJamMini}>
              Start Mini-Mock
            </button>
          </div>

          <div className="preset-card">
            <h3>Trap-Heavy Sprint</h3>
            <p>15 randomized Trap-Heavy questions targeting boundary errors, sign flips, and edge cases.</p>
            <div className="preset-meta">15 Questions • 30 min</div>
            <button type="button" className="btn btn-primary" onClick={launchTrapSprint}>
              Start Trap Sprint
            </button>
          </div>

          <div className="preset-card">
            <h3>Under-Rep &amp; Gap Drill</h3>
            <p>Focuses on Cauchy&apos;s Condensation Test, limsup/liminf, Cauchy sets, Leibniz &amp; gapped power series.</p>
            <div className="preset-meta">20 Questions • 40 min</div>
            <button type="button" className="btn btn-primary" onClick={launchGapDrill}>
              Start Gap Drill
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Custom Mock Builder</h2>
        <form className="custom-mock-form" onSubmit={launchCustom}>
          <div className="field">
            <label htmlFor="mock-count">Questions</label>
            <select
              id="mock-count"
              value={customCount}
              onChange={(e) => setCustomCount(Number(e.target.value))}
            >
              {[10, 15, 20, 30, 50].map((c) => (
                <option key={c} value={c}>
                  {c} questions
                </option>
              ))}
              <option value={problems.length}>All {problems.length} questions</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="mock-mins">Time Limit</label>
            <select
              id="mock-mins"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Number(e.target.value))}
            >
              {[15, 25, 30, 45, 60, 90, 120, 180, 200, 240].map((m) => (
                <option key={m} value={m}>
                  {m} minutes ({formatDurationLabel(m)})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="mock-fmt">Format</label>
            <select
              id="mock-fmt"
              value={customFormat}
              onChange={(e) => setCustomFormat(e.target.value as QuestionFormat | 'all')}
            >
              <option value="all">All (MCQ + MSQ + NAT)</option>
              <option value="MCQ">MCQ only</option>
              <option value="MSQ">MSQ only</option>
              <option value="NAT">NAT only</option>
            </select>
          </div>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={customHybridOnly}
              onChange={(e) => setCustomHybridOnly(e.target.checked)}
            />
            <span>Hybrid/Twist only</span>
          </label>
          <button type="submit" className="btn btn-primary">
            Launch Custom Mock
          </button>
        </form>
      </div>

      {mockHistory.length > 0 && (
        <div className="card">
          <h2>Recent Mock History</h2>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Mock</th>
                  <th>Score (Neg.)</th>
                  <th>Score (No Neg.)</th>
                  <th>Correct / Wrong</th>
                  <th>Weak Patterns</th>
                </tr>
              </thead>
              <tbody>
                {mockHistory.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.finishedAt).toLocaleDateString()}</td>
                    <td>{h.label}</td>
                    <td><strong>{formatScore(h.scoreWithNeg)}/{h.maxScore}</strong></td>
                    <td>{formatScore(h.scoreWithoutNeg)}/{h.maxScore}</td>
                    <td>{h.correctCount} / {h.incorrectCount}</td>
                    <td>
                      {h.weakPatterns.length > 0 ? (
                        h.weakPatterns.join(', ')
                      ) : (
                        <span className="status-ok">
                          <AlertTriangle size={12} style={{ display: 'none' }} aria-hidden="true" />
                          Clean sweep
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
