import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Pause,
  Play,
  Timer,
  XCircle,
} from 'lucide-react';
import type {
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
import { MathText } from './MathText';

interface MockViewProps {
  patterns: PatternMeta[];
  problems: Problem[];
  negativeMarking: boolean;
  mockHistory: MockHistoryEntry[];
  onSaveMockHistory: (entry: MockHistoryEntry) => void;
  onLogBatchMistakes: (problems: Problem[]) => void;
  onOpenDrawer: (problemId: string) => void;
}

interface ActiveMockState {
  label: string;
  problemIds: string[];
  startedAt: string;
  remainingSec: number;
  totalSec: number;
  paused: boolean;
  currentIdx: number;
  responses: Record<string, UserResponse>;
  markedForReview: string[];
}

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

export const MockView: React.FC<MockViewProps> = ({
  patterns,
  problems,
  negativeMarking,
  mockHistory,
  onSaveMockHistory,
  onLogBatchMistakes,
  onOpenDrawer,
}) => {
  const problemMap = useMemo(() => new Map(problems.map((p) => [p.id, p])), [problems]);
  const [activeMock, setActiveMock] = useState<ActiveMockState | null>(null);
  const [finishedMock, setFinishedMock] = useState<{
    entry: MockHistoryEntry;
    responses: Record<string, UserResponse>;
    problemList: Problem[];
    logged: boolean;
  } | null>(null);

  // Custom mock builder state
  const [customCount, setCustomCount] = useState(15);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [customFormat, setCustomFormat] = useState<QuestionFormat | 'all'>('all');
  const [customHybridOnly, setCustomHybridOnly] = useState(false);

  const finalizeMock = (mock: ActiveMockState) => {
    const list = mock.problemIds.map((id) => problemMap.get(id)).filter((p): p is Problem => Boolean(p));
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
      durationSec: mock.totalSec - mock.remainingSec,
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

  const startMock = (label: string, subset: Problem[], minutes: number) => {
    if (subset.length === 0) return;
    const totalSec = minutes * 60;
    setFinishedMock(null);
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
    });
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
    const underIds = new Set(patterns.filter((p) => p.underRepresented || p.isSyllabusGap).map((p) => p.id));
    const subset = shuffle(problems.filter((p) => underIds.has(p.patternId))).slice(0, 20);
    startMock('Under-Represented & Gap Drill (20 Q)', subset, 40);
  };

  const launchMarathon = () => {
    startMock('Full 100-Q Marathon', problems, 180);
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

  // ---------------- ACTIVE MOCK VIEW ----------------
  if (activeMock) {
    const qList = activeMock.problemIds.map((id) => problemMap.get(id)!).filter(Boolean);
    const curr = qList[activeMock.currentIdx];
    const currResp = activeMock.responses[curr.id] ?? {};
    const isMarked = activeMock.markedForReview.includes(curr.id);
    const lowTime = activeMock.remainingSec <= 300;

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
              {Object.keys(activeMock.responses).length} / {qList.length} answered • Grading deferred until submit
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
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => finalizeMock(activeMock)}
            >
              Submit Mock
            </button>
          </div>
        </div>

        <div className="practice-layout">
          <aside className="palette-panel" aria-label="Mock question palette">
            <div className="palette-head">
              <span>Mock Palette</span>
              <span className="palette-sub">{qList.length} Qs</span>
            </div>
            <div className="palette-grid">
              {qList.map((p, idx) => {
                const answered = Boolean(
                  activeMock.responses[p.id]?.mcq ||
                    activeMock.responses[p.id]?.msq?.length ||
                    activeMock.responses[p.id]?.nat?.trim()
                );
                const rev = activeMock.markedForReview.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`palette-btn ${answered ? 'is-answered' : 'is-unattempted'} ${
                      rev ? 'is-review' : ''
                    } ${idx === activeMock.currentIdx ? 'is-active' : ''}`}
                    onClick={() => setActiveMock((prev) => (prev ? { ...prev, currentIdx: idx } : prev))}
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
              </button>
            </div>

            {activeMock.paused ? (
              <div className="empty-state">
                <h2>Mock Paused</h2>
                <p>Click Resume to continue your timed session.</p>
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
                    <legend className="options-legend">Select one option:</legend>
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
                    <legend className="options-legend">Select all correct options:</legend>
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
                    <ChevronLeft size={16} aria-hidden="true" /> Previous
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
                    Clear Response
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={activeMock.currentIdx >= qList.length - 1}
                    onClick={() =>
                      setActiveMock((p) => (p ? { ...p, currentIdx: p.currentIdx + 1 } : p))
                    }
                  >
                    Next <ChevronRight size={16} aria-hidden="true" />
                  </button>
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
      <div className="card">
        <h1>Timed Mock Exam Mode</h1>
        <p className="muted">
          Deferred grading, live countdown timer, Review flags, and JAM-style negative marking report.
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

          <div className="preset-card">
            <h3>Full 100-Q Marathon</h3>
            <p>Complete Sequence &amp; Series syllabus in order (P01–P18) under full 3-hour exam clock.</p>
            <div className="preset-meta">100 Questions • 180 min</div>
            <button type="button" className="btn btn-secondary" onClick={launchMarathon}>
              Start Marathon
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
            </select>
          </div>
          <div className="field">
            <label htmlFor="mock-mins">Time Limit</label>
            <select
              id="mock-mins"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Number(e.target.value))}
            >
              {[15, 25, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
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
