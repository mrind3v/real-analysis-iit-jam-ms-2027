import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ErrorCategory,
  MistakeLogEntry,
  PatternMeta,
  Problem,
  UnitProgressState,
} from '../types/trainer';
import { buildMistakesCsv, downloadFile } from '../utils/export';
import { MathText } from './MathText';

interface MistakeLogViewProps {
  unitId: string;
  patterns: PatternMeta[];
  problems: Problem[];
  progress: UnitProgressState;
  onToggleResolved: (problemId: string) => void;
  onDeleteMistake: (problemId: string) => void;
  onOpenDrawer: (problemId: string) => void;
  onImportJson: (raw: string) => { ok: boolean; message: string };
}

export const MistakeLogView: React.FC<MistakeLogViewProps> = ({
  unitId,
  patterns,
  problems,
  progress,
  onToggleResolved,
  onDeleteMistake,
  onOpenDrawer,
  onImportJson,
}) => {
  const problemMap = useMemo(() => new Map(problems.map((p) => [p.id, p])), [problems]);
  const [patternFilter, setPatternFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<ErrorCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [importStatus, setImportStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const list = useMemo(() => {
    return Object.values(progress.mistakes)
      .filter((m) => {
        if (patternFilter !== 'all' && m.patternId !== patternFilter) return false;
        if (categoryFilter !== 'all' && m.errorType !== categoryFilter) return false;
        if (statusFilter === 'open' && m.resolved) return false;
        if (statusFilter === 'resolved' && !m.resolved) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [progress.mistakes, patternFilter, categoryFilter, statusFilter]);

  const handleExportCsv = () => {
    const csv = buildMistakesCsv(Object.values(progress.mistakes), problemMap, progress);
    downloadFile(`jam-ms-2027-mistakes-${unitId}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        unitId,
        mistakes: progress.mistakes,
        bookmarks: progress.bookmarks,
        attempts: progress.attempts,
      },
      null,
      2
    );
    downloadFile(`jam-ms-2027-progress-${unitId}.json`, payload, 'application/json');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result ?? ''));
      setImportStatus(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const totalLogged = Object.keys(progress.mistakes).length;
  const openCount = Object.values(progress.mistakes).filter((m) => !m.resolved).length;

  return (
    <div className="stack-lg">
      <div className="card">
        <div className="section-head-row">
          <div>
            <h1>Persistent Mistake Log</h1>
            <p className="muted">
              Stored locally in your browser (<code>localStorage</code>). {totalLogged} total logged ({openCount} open, {totalLogged - openCount} resolved).
            </p>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv} disabled={totalLogged === 0}>
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJson}>
              <Download size={14} aria-hidden="true" /> Export JSON
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} aria-hidden="true" /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {importStatus && (
          <div role="status" aria-live="polite" className="save-banner">
            {importStatus}
          </div>
        )}

        <search className="mistake-filters" aria-label="Filter mistake log">
          <div className="filter-item">
            <label htmlFor="ml-pat">Pattern</label>
            <select id="ml-pat" value={patternFilter} onChange={(e) => setPatternFilter(e.target.value)}>
              <option value="all">All Patterns</option>
              {patterns.map((p) => (
                <option key={p.id} value={p.id}>{p.id}</option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label htmlFor="ml-cat">Error Category</label>
            <select
              id="ml-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ErrorCategory | 'all')}
            >
              <option value="all">All Categories</option>
              <option value="Conceptual Gap">Conceptual Gap</option>
              <option value="Boundary / Edge-Case Trap">Boundary / Edge-Case Trap</option>
              <option value="Sign / Algebra Slip">Sign / Algebra Slip</option>
              <option value="Misread Prompt">Misread Prompt</option>
              <option value="Wrong Test Chosen">Wrong Test Chosen</option>
              <option value="Rounding / Arithmetic">Rounding / Arithmetic</option>
              <option value="Time Pressure">Time Pressure</option>
            </select>
          </div>
          <div className="filter-item">
            <label htmlFor="ml-status">Status</label>
            <select
              id="ml-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | 'resolved')}
            >
              <option value="all">All</option>
              <option value="open">Open only</option>
              <option value="resolved">Resolved only</option>
            </select>
          </div>
        </search>
      </div>

      {list.length === 0 ? (
        <div className="card empty-state">
          <h2>{totalLogged === 0 ? 'Your Mistake Log is empty' : 'No entries match these filters'}</h2>
          <p className="muted">
            {totalLogged === 0
              ? 'Open the Solution & Revision Drawer on any question (or use “Log All Mistakes” after a Timed Mock) to save notes here.'
              : 'Clear a filter above to see all logged entries.'}
          </p>
        </div>
      ) : (
        <div className="stack-md">
          {list.map((m: MistakeLogEntry) => {
            const prob = problemMap.get(m.problemId);
            return (
              <article key={m.problemId} className={`card mistake-card ${m.resolved ? 'is-resolved' : ''}`}>
                <div className="mistake-card-head">
                  <div className="q-meta">
                    <span className="q-num">Q{m.questionNum}</span>
                    <span className="pill pill-pattern">{m.patternId}</span>
                    <span className={`pill pill-format-${m.format.toLowerCase()}`}>{m.format}</span>
                    <span className="pill pill-hybrid">{m.errorType}</span>
                    {m.resolved && (
                      <span className="pill pill-ok">
                        <CheckCircle2 size={12} aria-hidden="true" /> Resolved
                      </span>
                    )}
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenDrawer(m.problemId)}
                    >
                      <BookOpen size={14} aria-hidden="true" /> Open Drawer
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onToggleResolved(m.problemId)}
                    >
                      {m.resolved ? 'Reopen' : 'Mark Resolved'}
                    </button>
                    <button
                      type="button"
                      className="icon-btn text-danger"
                      aria-label={`Delete mistake log for Q${m.questionNum}`}
                      onClick={() => onDeleteMistake(m.problemId)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {prob && (
                  <div className="mistake-stem-preview">
                    <MathText text={prob.stem} />
                  </div>
                )}

                {m.note ? (
                  <div className="mistake-note-box">
                    <strong>Your Note:</strong> {m.note}
                  </div>
                ) : (
                  <div className="muted small-text">No personal note written yet.</div>
                )}

                {prob && (
                  <div className="mistake-trap-ref">
                    <div className="result-section-label is-trap-label">Common Mistakes to Avoid</div>
                    <ul className="readable-list is-trap-list">
                      {prob.commonMistakePoints.map((pt, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={pt} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mistake-foot">
                  Updated {new Date(m.updatedAt).toLocaleString()}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
