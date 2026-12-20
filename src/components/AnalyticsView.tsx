import React, { useMemo } from 'react';
import { AlertTriangle, Play, Target } from 'lucide-react';
import type { AttemptRecord, PatternMeta, Problem } from '../types/trainer';
import {
  computeFormatStats,
  computeOverallStats,
  computePatternStats,
  formatScore,
  getWeakPatternQueue,
} from '../utils/grading';

interface AnalyticsViewProps {
  patterns: PatternMeta[];
  problems: Problem[];
  attempts: Record<string, AttemptRecord>;
  negativeMarking: boolean;
  onDrillPatterns: (patternIds: string[]) => void;
  onResetAllProgress: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  patterns,
  problems,
  attempts,
  negativeMarking,
  onDrillPatterns,
  onResetAllProgress,
}) => {
  const overall = useMemo(
    () => computeOverallStats(problems, attempts, negativeMarking),
    [problems, attempts, negativeMarking]
  );
  const formatStats = useMemo(
    () => computeFormatStats(problems, attempts, negativeMarking),
    [problems, attempts, negativeMarking]
  );
  const patternStats = useMemo(
    () => computePatternStats(patterns, problems, attempts, negativeMarking),
    [patterns, problems, attempts, negativeMarking]
  );
  const weakQueue = useMemo(() => getWeakPatternQueue(patternStats), [patternStats]);

  return (
    <div className="stack-lg">
      <div className="card">
        <div className="section-head-row">
          <div>
            <h1>Performance Analytics</h1>
            <p className="muted">
              Negative marking is currently <strong>{negativeMarking ? 'ON' : 'OFF'}</strong> for MCQ scoring.
            </p>
          </div>
          {overall.attempted > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm text-danger"
              onClick={() => {
                if (window.confirm('Reset all practice attempts for this unit? Mistake Log entries will remain safe.')) {
                  onResetAllProgress();
                }
              }}
            >
              Reset Practice Attempts
            </button>
          )}
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-label">Overall Score</span>
            <strong className="stat-value">
              {formatScore(overall.score)} / {overall.maxScoreAttempted}
            </strong>
            <span className="stat-sub">No neg: {formatScore(overall.scoreNoNeg)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Overall Accuracy</span>
            <strong className="stat-value">
              {overall.attempted > 0 ? `${overall.accuracy}%` : '—'}
            </strong>
            <span className="stat-sub">
              {overall.correct} correct • {overall.incorrect} wrong
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completion</span>
            <strong className="stat-value">
              {overall.attempted} / {overall.total}
            </strong>
            <span className="stat-sub">{overall.unattempted} unattempted</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Weak-Pattern Queue</span>
            <strong className="stat-value">{weakQueue.length}</strong>
            <span className="stat-sub">Patterns flagged for revision</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-head-row">
          <div className="title-with-icon">
            <Target size={20} aria-hidden="true" />
            <h2>Weak-Pattern Queue</h2>
          </div>
          {weakQueue.length > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onDrillPatterns(weakQueue.slice(0, 5).map((w) => w.patternId))}
            >
              <Play size={14} aria-hidden="true" />
              <span>Drill Top {Math.min(5, weakQueue.length)} Weak Patterns</span>
            </button>
          )}
        </div>

        {weakQueue.length === 0 ? (
          <p className="muted">
            No weak patterns yet! Start solving questions in Practice or Timed Mock mode to build your personalized queue.
          </p>
        ) : (
          <div className="weak-list">
            {weakQueue.map((w) => (
              <div key={w.patternId} className="weak-row">
                <div className="weak-info">
                  <div className="weak-title-line">
                    <span className="pill pill-pattern">{w.patternId}</span>
                    {w.isSyllabusGap && (
                      <span className="pill pill-gap">
                        <AlertTriangle size={11} aria-hidden="true" /> Syllabus Gap
                      </span>
                    )}
                    {w.underRepresented && !w.isSyllabusGap && (
                      <span className="pill">Under-Rep</span>
                    )}
                    <strong>{w.title}</strong>
                  </div>
                  <div className="weak-sub">
                    {w.attempted === 0
                      ? `Unattempted (${w.total} questions ready)`
                      : `${w.correct}/${w.attempted} correct (${w.accuracy}%) • ${w.incorrect} incorrect`}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onDrillPatterns([w.patternId])}
                >
                  Practice {w.patternId}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Format Breakdown (MCQ / MSQ / NAT)</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Format</th>
                <th>Attempted / Total</th>
                <th>Correct</th>
                <th>Incorrect</th>
                <th>Accuracy</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {formatStats.map((fs) => (
                <tr key={fs.format}>
                  <td>
                    <span className={`pill pill-format-${fs.format.toLowerCase()}`}>{fs.format}</span>
                  </td>
                  <td>{fs.attempted} / {fs.total}</td>
                  <td>{fs.correct}</td>
                  <td>{fs.incorrect}</td>
                  <td>{fs.attempted > 0 ? `${fs.accuracy}%` : '—'}</td>
                  <td>
                    {formatScore(fs.marksAwarded)} / {fs.maxAttemptedMarks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Accuracy by Pattern (P01–P18)</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pattern</th>
                <th>Archetype</th>
                <th>Progress</th>
                <th>Accuracy</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {patternStats.map((ps) => {
                const pct = ps.attempted > 0 ? ps.accuracy : 0;
                const barClass =
                  ps.attempted === 0
                    ? 'bar-none'
                    : pct >= 80
                    ? 'bar-good'
                    : pct >= 50
                    ? 'bar-mid'
                    : 'bar-bad';
                return (
                  <tr key={ps.patternId}>
                    <td>
                      <span className="pill pill-pattern">{ps.patternId}</span>
                    </td>
                    <td>
                      <div className="pat-cell">
                        <span>{ps.title}</span>
                        {ps.isSyllabusGap && <span className="pill pill-gap">Gap</span>}
                      </div>
                    </td>
                    <td>
                      {ps.attempted} / {ps.total}
                    </td>
                    <td className="acc-cell">
                      <div className="acc-wrap">
                        <div className="acc-track" aria-hidden="true">
                          <div className={`acc-fill ${barClass}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span>{ps.attempted > 0 ? `${ps.accuracy}%` : '—'}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDrillPatterns([ps.patternId])}
                      >
                        Drill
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
};
