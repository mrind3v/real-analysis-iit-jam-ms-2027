import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Compass, Play, Search, Sparkles } from 'lucide-react';
import type { UnitDataset } from '../types/trainer';
import { MathText } from './MathText';

interface AuditViewProps {
  dataset: UnitDataset;
  onPracticePattern: (patternId: string) => void;
}

type AuditFilter = 'all' | 'underRep' | 'gap';

export const AuditView: React.FC<AuditViewProps> = ({ dataset, onPracticePattern }) => {
  const { unit, patterns, problems } = dataset;
  const gap = unit.criticalGapCard;
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<AuditFilter>('all');

  const countByPattern = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of problems) {
      map.set(q.patternId, (map.get(q.patternId) ?? 0) + 1);
    }
    return map;
  }, [problems]);

  const filteredPatterns = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return patterns.filter((pat) => {
      if (filterMode === 'underRep' && !pat.underRepresented) return false;
      if (filterMode === 'gap' && !pat.isSyllabusGap) return false;
      if (!qLower) return true;
      const hay = [
        pat.id,
        pat.title,
        pat.archetype,
        pat.verifiedPyqs,
        pat.notesRef,
        ...pat.spotItFastPoints,
        ...pat.playbookSteps,
        ...pat.trapsList,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(qLower);
    });
  }, [patterns, query, filterMode]);

  const jumpToPattern = (patId: string) => {
    if (filterMode !== 'all' || query.trim() !== '') {
      setFilterMode('all');
      setQuery('');
      requestAnimationFrame(() => {
        document.getElementById(`audit-${patId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    document.getElementById(`audit-${patId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="stack-lg">
      <div className="card">
        <h1>{unit.code}: {unit.title} — Pattern Audit</h1>
        <p className="muted">
          Synthesized from the official JAM 2027 MS syllabus, Short Notes v2, and 74 PYQs (2006–2025).
          Each pattern below lists multi-line recognition cues, a step-by-step solving playbook, and common exam-hall traps.
        </p>
      </div>

      {gap && (
        <section className="card gap-card" aria-labelledby="gap-card-title">
          <div className="gap-head">
            <AlertTriangle size={20} aria-hidden="true" />
            <h2 id="gap-card-title">{gap.title}</h2>
          </div>
          <p>{gap.summary}</p>
          <div className="audit-section">
            <h3 className="audit-section-title">Theorem Statement</h3>
            <p className="audit-prose"><MathText text={gap.statement} /></p>
          </div>
          <div className="audit-section">
            <h3 className="audit-section-title">How to Spot It Fast</h3>
            <p className="audit-prose"><MathText text={gap.spotItFast} /></p>
          </div>
          <div className="audit-section">
            <h3 className="audit-section-title">Key Benchmark Results</h3>
            <ul className="readable-list">
              {gap.benchmarks.map((b, i) => (
                <li key={i} className="readable-item">
                  <div className="list-item-body">
                    <MathText text={b} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="audit-section is-trap-section">
            <h3 className="audit-section-title">Critical Trap</h3>
            <p className="audit-prose"><MathText text={gap.trap} /></p>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onPracticePattern(gap.drilledPatternId)}
            >
              <Play size={14} aria-hidden="true" />
              <span>Drill {gap.drilledPatternId} ({gap.drilledRange})</span>
            </button>
          </div>
        </section>
      )}

      {unit.underRepresentedSummary && unit.underRepresentedSummary.length > 0 && (
        <section className="card" aria-labelledby="risk-summary-heading">
          <div className="section-head-row">
            <div>
              <h2 id="risk-summary-heading">Under-Represented &amp; High-Risk Syllabus Areas</h2>
              <p className="muted small-text">
                Syllabus topics with low historical PYQ counts or rising recent frequency — prioritized in this set.
              </p>
            </div>
          </div>
          <div className="risk-grid">
            {unit.underRepresentedSummary.map((item, idx) => (
              <article key={`${item.patternId}-${idx}`} className="risk-card">
                <div className="risk-card-head">
                  <span className="pill pill-pattern">{item.patternId}</span>
                  <span className="pill pill-gap">{item.pyqCount}</span>
                </div>
                <h3 className="risk-card-title"><MathText text={item.area} /></h3>
                <p className="risk-card-reason"><MathText text={item.riskReason} /></p>
                <div className="risk-card-foot">
                  <span className="small-text muted">Drilled in {item.drilledIn}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onPracticePattern(item.patternId)}
                  >
                    <Play size={13} aria-hidden="true" />
                    <span>Practice {item.patternId}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="card" aria-labelledby="audit-matrix-heading">
        <div className="section-head-row">
          <div>
            <h2 id="audit-matrix-heading">18-Pattern Taxonomy &amp; Detailed Playbooks</h2>
            <p className="muted small-text">
              Filter by risk level or search theorems, formulas, and keywords. Jump directly to any pattern card below.
            </p>
          </div>
          <span className="filter-count" role="status" aria-live="polite">
            {filteredPatterns.length} / {patterns.length} patterns
          </span>
        </div>

        <search className="audit-toolbar" aria-label="Filter pattern audit cards">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" className="search-icon" />
            <label htmlFor="audit-search" className="visually-hidden">
              Search patterns
            </label>
            <input
              id="audit-search"
              type="search"
              placeholder="Search pattern, theorem, cue, or trap (e.g. Stirling, Cauchy, AM-GM)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="audit-filter-pills" role="group" aria-label="Pattern risk filter">
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('all')}
            >
              All ({patterns.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'underRep' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('underRep')}
            >
              Under-Rep ({patterns.filter((p) => p.underRepresented).length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'gap' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('gap')}
            >
              Syllabus Gap ({patterns.filter((p) => p.isSyllabusGap).length})
            </button>
          </div>
        </search>

        <nav className="audit-jump-bar" aria-label="Jump to pattern">
          {patterns.map((pat) => (
            <button
              key={pat.id}
              type="button"
              className={`audit-jump-pill ${pat.isSyllabusGap ? 'is-gap' : pat.underRepresented ? 'is-under' : ''}`}
              onClick={() => jumpToPattern(pat.id)}
              title={pat.title}
            >
              {pat.id}
            </button>
          ))}
        </nav>

        <div className="stack-lg mt-md">
          {filteredPatterns.length === 0 ? (
            <div className="empty-state">
              <p className="muted">No patterns match your current search or filter.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setQuery('');
                  setFilterMode('all');
                }}
              >
                Reset Pattern Filters
              </button>
            </div>
          ) : (
            filteredPatterns.map((pat) => {
              const count = countByPattern.get(pat.id) ?? 0;
              return (
                <article key={pat.id} id={`audit-${pat.id}`} className="audit-card">
                  <div className="audit-card-head">
                    <div className="audit-card-title-wrap">
                      <div className="q-meta">
                        <span className="pill pill-pattern">{pat.id}</span>
                        {pat.isSyllabusGap && <span className="pill pill-gap">Syllabus Gap</span>}
                        {pat.underRepresented && !pat.isSyllabusGap && (
                          <span className="pill pill-under">Under-Represented</span>
                        )}
                        <span className="pill">{count} Questions</span>
                      </div>
                      <h3 className="audit-card-title">
                        <MathText text={pat.archetype} />
                      </h3>
                      <div className="audit-card-meta">
                        <span>
                          <BookOpen size={13} aria-hidden="true" /> Notes: <MathText text={pat.notesRef} />
                        </span>
                        <span>PYQs (2006–2025): {pat.verifiedPyqs}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onPracticePattern(pat.id)}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>Practice {pat.id}</span>
                    </button>
                  </div>

                  <div className="audit-sections">
                    <div className="audit-section">
                      <h4 className="audit-section-title">
                        <Sparkles size={15} aria-hidden="true" />
                        <span>How to Spot It Fast</span>
                      </h4>
                      <ul className="readable-list">
                        {pat.spotItFastPoints.map((pt, i) => (
                          <li key={i} className="readable-item">
                            <div className="list-item-body">
                              <MathText text={pt} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="audit-section">
                      <h4 className="audit-section-title">
                        <Compass size={15} aria-hidden="true" />
                        <span>Shortcuts &amp; Solving Playbook</span>
                      </h4>
                      <ol className="step-list">
                        {pat.playbookSteps.map((step, i) => (
                          <li key={i} className="step-item">
                            <span className="step-num" aria-hidden="true">{i + 1}</span>
                            <div className="step-body">
                              <MathText text={step} />
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="audit-section is-trap-section">
                      <h4 className="audit-section-title">
                        <AlertTriangle size={15} aria-hidden="true" />
                        <span>Common Traps &amp; Edge Cases</span>
                      </h4>
                      <ul className="readable-list is-trap-list">
                        {pat.trapsList.map((trap, i) => (
                          <li key={i} className="readable-item">
                            <div className="list-item-body">
                              <MathText text={trap} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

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
