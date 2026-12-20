import React from 'react';
import { AlertTriangle, Play } from 'lucide-react';
import type { UnitDataset } from '../types/trainer';
import { MathText } from './MathText';

interface AuditViewProps {
  dataset: UnitDataset;
  onPracticePattern: (patternId: string) => void;
}

export const AuditView: React.FC<AuditViewProps> = ({ dataset, onPracticePattern }) => {
  const { unit, patterns, problems } = dataset;
  const gap = unit.criticalGapCard;

  return (
    <div className="stack-lg">
      <div className="card">
        <h1>{unit.code}: {unit.title} — Pattern Audit</h1>
        <p className="muted">
          Synthesized from official JAM 2027 MS syllabus, Short Notes v2, and 74 PYQs (2006–2025).
        </p>
        <div className="conventions-box">
          <strong>Conventions:</strong> <MathText text={unit.conventions} />
        </div>
      </div>

      {gap && (
        <section className="card gap-card" aria-labelledby="gap-card-title">
          <div className="gap-head">
            <AlertTriangle size={20} aria-hidden="true" />
            <h2 id="gap-card-title">{gap.title}</h2>
          </div>
          <p>{gap.summary}</p>
          <div className="cue-block">
            <strong>Statement:</strong> <MathText text={gap.statement} />
          </div>
          <div className="cue-block">
            <strong>Spot It Fast:</strong> <MathText text={gap.spotItFast} />
          </div>
          <ul className="gap-list">
            {gap.benchmarks.map((b, i) => (
              <li key={i}>
                <MathText text={b} />
              </li>
            ))}
          </ul>
          <div className="cue-block is-trap-inline">
            <strong>Trap:</strong> <MathText text={gap.trap} />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onPracticePattern(gap.drilledPatternId)}
          >
            <Play size={14} aria-hidden="true" />
            <span>Drill {gap.drilledPatternId} ({gap.drilledRange})</span>
          </button>
        </section>
      )}

      <div className="card">
        <h2>18-Pattern Taxonomy &amp; &ldquo;Spot It Fast&rdquo; Matrix</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Archetype</th>
                <th>PYQs (06–25)</th>
                <th>Spot It Fast &amp; Shortcut</th>
                <th>Top Trap</th>
                <th>Qs</th>
                <th>Drill</th>
              </tr>
            </thead>
            <tbody>
              {patterns.map((pat) => {
                const count = problems.filter((p) => p.patternId === pat.id).length;
                return (
                  <tr key={pat.id}>
                    <td>
                      <span className="pill pill-pattern">{pat.id}</span>
                      {pat.isSyllabusGap && <div className="pill pill-gap mt-xs">Gap</div>}
                      {pat.underRepresented && !pat.isSyllabusGap && (
                        <div className="pill mt-xs">Under-Rep</div>
                      )}
                    </td>
                    <td>
                      <strong><MathText text={pat.archetype} /></strong>
                      <div className="small-text muted">Notes: <MathText text={pat.notesRef} /></div>
                    </td>
                    <td className="small-text">{pat.verifiedPyqs}</td>
                    <td className="small-text">
                      <div><strong>Cue:</strong> <MathText text={pat.spotItFast} /></div>
                      <div><strong>Rule:</strong> <MathText text={pat.shortcut} /></div>
                    </td>
                    <td className="small-text trap-text"><MathText text={pat.topTrap} /></td>
                    <td>{count}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onPracticePattern(pat.id)}
                      >
                        Practice
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Official Syllabus Checklist &amp; PYQ Errata</h2>
        <div className="two-col-audit">
          <div>
            <h3>Syllabus Subtopics ({unit.code})</h3>
            <ul className="audit-list">
              {unit.syllabusChecklist.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Verified PYQ PDF Errata</h3>
            <ul className="audit-list">
              {unit.pyqErrata.map((err, i) => (
                <li key={i}><MathText text={err} /></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
