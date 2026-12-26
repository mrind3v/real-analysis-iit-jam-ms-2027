import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Lightbulb,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AttemptRecord,
  ErrorCategory,
  MistakeLogEntry,
  PatternMeta,
  Problem,
} from '../types/trainer';
import { formatAnswerSummary, formatScore } from '../utils/grading';
import { isTextEntryElement } from '../utils/keyboard';
import { MathText } from './MathText';

const ERROR_CATEGORIES: ErrorCategory[] = [
  'Conceptual Gap',
  'Boundary / Edge-Case Trap',
  'Sign / Algebra Slip',
  'Misread Prompt',
  'Wrong Test Chosen',
  'Rounding / Arithmetic',
  'Time Pressure',
];

interface SolutionDrawerProps {
  open: boolean;
  onClose: () => void;
  problem: Problem | null;
  pattern: PatternMeta | null;
  attempt?: AttemptRecord;
  mistake?: MistakeLogEntry;
  isBookmarked: boolean;
  onToggleBookmark: (problemId: string) => void;
  onSaveMistake: (
    problem: Problem,
    errorType: ErrorCategory,
    note: string,
    resolved: boolean
  ) => void;
  onDeleteMistake: (problemId: string) => void;
}

export const SolutionDrawer: React.FC<SolutionDrawerProps> = ({
  open,
  onClose,
  problem,
  pattern,
  attempt,
  mistake,
  isBookmarked,
  onToggleBookmark,
  onSaveMistake,
  onDeleteMistake,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const [errorType, setErrorType] = useState<ErrorCategory>('Boundary / Edge-Case Trap');
  const [note, setNote] = useState('');
  const [resolved, setResolved] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState('');

  useEffect(() => {
    if (problem) {
      setErrorType(mistake?.errorType ?? 'Boundary / Edge-Case Trap');
      setNote(mistake?.note ?? '');
      setResolved(mistake?.resolved ?? false);
      setSavedFeedback('');
    }
  }, [problem?.id, mistake?.updatedAt]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Allow pressing S outside text inputs to toggle the drawer closed.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key.toLowerCase() === 's' && !isTextEntryElement(e.target)) {
        e.preventDefault();
        dialogRef.current?.close();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const r = dialog.getBoundingClientRect();
    const outside =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    pressedOutsideRef.current = outside;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || !pressedOutsideRef.current) return;
    const r = dialog.getBoundingClientRect();
    const outside =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    pressedOutsideRef.current = false;
    if (outside) dialog.close();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem) return;
    onSaveMistake(problem, errorType, note.trim(), resolved);
    setSavedFeedback('Saved to persistent Mistake Log.');
  };

  return (
    <dialog
      ref={dialogRef}
      className="revision-drawer"
      aria-labelledby="drawer-heading"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {problem && (
        <div className="drawer-inner">
          <div className="drawer-header">
            <div>
              <h1 id="drawer-heading" className="drawer-title">
                Q{problem.num} Revision Drawer
              </h1>
              <div className="drawer-tags">
                <span className="pill pill-pattern">{problem.patternId}</span>
                <span className={`pill pill-format-${problem.format.toLowerCase()}`}>
                  {problem.format}
                </span>
                <span className="pill">{problem.difficulty}</span>
                {problem.isHybrid && <span className="pill pill-hybrid">Hybrid/Twist</span>}
              </div>
            </div>
            <div className="drawer-header-actions">
              <button
                type="button"
                className={`icon-btn ${isBookmarked ? 'is-bookmarked' : ''}`}
                onClick={() => onToggleBookmark(problem.id)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
              >
                <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close revision drawer"
                autoFocus
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="drawer-body">
            <div className="drawer-answer-banner">
              <div>
                <span className="banner-label">Official Answer Key</span>
                <div className="banner-answer">{formatAnswerSummary(problem)}</div>
                {problem.answer.nat && (
                  <div className="banner-sub">
                    <MathText text={problem.answer.nat.exactNote} />
                  </div>
                )}
              </div>
              {attempt && (
                <div className={`verdict-chip ${attempt.isCorrect ? 'is-ok' : 'is-bad'}`}>
                  {attempt.isCorrect ? (
                    <>
                      <CheckCircle2 size={15} aria-hidden="true" /> Correct (+{formatScore(attempt.marksAwarded)})
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={15} aria-hidden="true" /> Incorrect ({formatScore(attempt.marksAwarded)})
                    </>
                  )}
                </div>
              )}
            </div>

            <section className="accordion" aria-label="Revision details">
              <details open className="drawer-details">
                <summary className="drawer-summary">
                  <Lightbulb size={16} aria-hidden="true" />
                  <span>Fast Exam-Hall Solution</span>
                </summary>
                <div className="drawer-details-content">
                  <ol className="step-list">
                    {problem.fastSteps.map((step, i) => (
                      <li key={i} className="step-item">
                        <span className="step-num" aria-hidden="true">{i + 1}</span>
                        <div className="step-body">
                          <MathText text={step} breakLongEquations />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>

              <details className="drawer-details">
                <summary className="drawer-summary">
                  <BookOpen size={16} aria-hidden="true" />
                  <span>Standard Detailed Solution</span>
                </summary>
                <div className="drawer-details-content">
                  <ol className="step-list">
                    {problem.standardSteps.map((step, i) => (
                      <li key={i} className="step-item">
                        <span className="step-num" aria-hidden="true">{i + 1}</span>
                        <div className="step-body">
                          <MathText text={step} breakLongEquations />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>

              <details className="drawer-details">
                <summary className="drawer-summary">
                  <GitBranch size={16} aria-hidden="true" />
                  <span>Other Approaches (Within JAM MS 2027 Syllabus)</span>
                </summary>
                <div className="drawer-details-content">
                  <div className="approach-list">
                    {problem.alternativeApproaches.map((alt, i) => (
                      <div key={i} className="approach-card">
                        <div className="approach-title">
                          <MathText text={alt.title} />
                        </div>
                        <p className="approach-sketch">
                          <MathText text={alt.sketch} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </details>

              <details className="drawer-details">
                <summary className="drawer-summary">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>Spot It Fast &amp; Pattern Playbook ({problem.patternId})</span>
                </summary>
                <div className="drawer-details-content">
                  <div className="drawer-subsection">
                    <h3 className="drawer-subtitle">How to Spot It Fast</h3>
                    <ul className="readable-list">
                      {(pattern?.spotItFastPoints ?? [problem.spotItFast]).map((pt, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={pt} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="drawer-subsection">
                    <h3 className="drawer-subtitle">Pattern Shortcuts &amp; Playbook</h3>
                    <ol className="step-list">
                      {(pattern?.playbookSteps ?? [problem.patternShortcut]).map((step, i) => (
                        <li key={i} className="step-item">
                          <span className="step-num" aria-hidden="true">{i + 1}</span>
                          <div className="step-body">
                            <MathText text={step} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </details>

              <details open className="drawer-details is-trap">
                <summary className="drawer-summary">
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>Common Mistake &amp; Pattern Traps</span>
                </summary>
                <div className="drawer-details-content">
                  <div className="drawer-subsection">
                    <h3 className="drawer-subtitle is-trap-label">Mistakes on This Question</h3>
                    <ul className="readable-list is-trap-list">
                      {problem.commonMistakePoints.map((pt, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={pt} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="drawer-subsection">
                    <h3 className="drawer-subtitle is-trap-label">
                      Pattern-Wide Traps ({problem.patternId})
                    </h3>
                    <ul className="readable-list is-trap-list">
                      {(pattern?.trapsList ?? problem.patternTraps).map((trap, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={trap} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            </section>

            <form className="mistake-form" onSubmit={handleSave} aria-labelledby="mistake-form-title">
              <div className="mistake-form-head">
                <h2 id="mistake-form-title">Persistent Mistake Log</h2>
                {mistake && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-danger"
                    onClick={() => {
                      onDeleteMistake(problem.id);
                      setNote('');
                      setResolved(false);
                      setSavedFeedback('Removed from Mistake Log.');
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Remove
                  </button>
                )}
              </div>

              <div className="field">
                <label htmlFor="mistake-category">Error Category</label>
                <select
                  id="mistake-category"
                  name="errorType"
                  value={errorType}
                  onChange={(e) => setErrorType(e.target.value as ErrorCategory)}
                >
                  {ERROR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="mistake-note">Personal Revision Note</label>
                <textarea
                  id="mistake-note"
                  name="note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Write the exact cue you missed or what to check next time..."
                />
              </div>

              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={resolved}
                  onChange={(e) => setResolved(e.target.checked)}
                />
                <span>Mark as resolved / mastered</span>
              </label>

              <div className="mistake-form-actions">
                <button type="submit" className="btn btn-primary">
                  {mistake ? 'Update Mistake Log' : 'Save to Mistake Log'}
                </button>
                {savedFeedback && (
                  <span role="status" aria-live="polite" className="save-status">
                    {savedFeedback}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </dialog>
  );
};
