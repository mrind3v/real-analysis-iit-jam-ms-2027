import type {
  AttemptRecord,
  PatternMeta,
  Problem,
  QuestionFormat,
  UserResponse,
} from '../types/trainer';

export interface GradeResult {
  isValid: boolean;
  validationMessage?: string;
  isCorrect: boolean;
  marksAwarded: number;
  maxMarks: number;
  negativeApplied: number;
  normalizedResponse: UserResponse;
}

export interface PatternStats {
  patternId: string;
  title: string;
  underRepresented: boolean;
  isSyllabusGap: boolean;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number; // 0..100 (or -1 if unattempted)
  marksAwarded: number;
  maxAttemptedMarks: number;
  weakScore: number; // Higher = weaker priority
}

export interface FormatStats {
  format: QuestionFormat;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  marksAwarded: number;
  maxAttemptedMarks: number;
}

export function getNegativePenalty(problem: Problem, negativeMarking: boolean): number {
  if (!negativeMarking || problem.format !== 'MCQ') return 0;
  return problem.marks === 2 ? 2 / 3 : 1 / 3;
}

export function parseNatInput(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(',', '').replace(/\u2212/g, '-');
  if (!cleaned) return null;
  // Support strict decimal/integer/scientific notation only
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function gradeProblem(
  problem: Problem,
  response: UserResponse,
  negativeMarking: boolean
): GradeResult {
  const maxMarks = problem.marks;

  if (problem.format === 'MCQ') {
    const picked = response.mcq?.trim().toUpperCase();
    if (!picked) {
      return {
        isValid: false,
        validationMessage: 'Select one option (A, B, C, or D) before checking.',
        isCorrect: false,
        marksAwarded: 0,
        maxMarks,
        negativeApplied: 0,
        normalizedResponse: {},
      };
    }
    const isCorrect = picked === problem.answer.mcq?.toUpperCase();
    const neg = isCorrect ? 0 : getNegativePenalty(problem, negativeMarking);
    return {
      isValid: true,
      isCorrect,
      marksAwarded: isCorrect ? maxMarks : neg === 0 ? 0 : -neg,
      maxMarks,
      negativeApplied: neg,
      normalizedResponse: { mcq: picked },
    };
  }

  if (problem.format === 'MSQ') {
    const selected = Array.from(
      new Set((response.msq ?? []).map((k) => k.trim().toUpperCase()).filter(Boolean))
    ).sort();
    if (selected.length === 0) {
      return {
        isValid: false,
        validationMessage: 'Select one or more options before checking.',
        isCorrect: false,
        marksAwarded: 0,
        maxMarks,
        negativeApplied: 0,
        normalizedResponse: {},
      };
    }
    const expected = Array.from(
      new Set((problem.answer.msq ?? []).map((k) => k.trim().toUpperCase()))
    ).sort();
    const isCorrect =
      selected.length === expected.length && selected.every((val, i) => val === expected[i]);
    return {
      isValid: true,
      isCorrect,
      marksAwarded: isCorrect ? maxMarks : 0,
      maxMarks,
      negativeApplied: 0,
      normalizedResponse: { msq: selected },
    };
  }

  // NAT
  const raw = response.nat ?? '';
  const parsed = parseNatInput(raw);
  if (parsed === null) {
    return {
      isValid: false,
      validationMessage: 'Enter a valid real number (digits, optional minus sign, and decimal point).',
      isCorrect: false,
      marksAwarded: 0,
      maxMarks,
      negativeApplied: 0,
      normalizedResponse: { nat: raw },
    };
  }
  const nat = problem.answer.nat;
  if (!nat) {
    return {
      isValid: false,
      validationMessage: 'Missing NAT answer key for this problem.',
      isCorrect: false,
      marksAwarded: 0,
      maxMarks,
      negativeApplied: 0,
      normalizedResponse: { nat: raw },
    };
  }
  const eps = 1e-9;
  const isCorrect = parsed >= nat.min - eps && parsed <= nat.max + eps;
  return {
    isValid: true,
    isCorrect,
    marksAwarded: isCorrect ? maxMarks : 0,
    maxMarks,
    negativeApplied: 0,
    normalizedResponse: { nat: raw.trim() },
  };
}

export function formatAnswerSummary(problem: Problem): string {
  if (problem.format === 'MCQ') return problem.answer.mcq ?? '';
  if (problem.format === 'MSQ') return (problem.answer.msq ?? []).join(', ');
  if (problem.answer.nat) {
    const { display, min, max } = problem.answer.nat;
    return min === max ? display : `${display} (accepted: ${min} to ${max})`;
  }
  return '';
}

export function formatResponseSummary(problem: Problem, response?: UserResponse): string {
  if (!response) return '—';
  if (problem.format === 'MCQ') return response.mcq ?? '—';
  if (problem.format === 'MSQ') return response.msq && response.msq.length ? response.msq.join(', ') : '—';
  return response.nat?.trim() || '—';
}

export function formatScore(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

export function computeOverallStats(
  problems: Problem[],
  attempts: Record<string, AttemptRecord>,
  negativeMarking: boolean
) {
  let attempted = 0;
  let correct = 0;
  let incorrect = 0;
  let score = 0;
  let scoreNoNeg = 0;
  let maxScoreAll = 0;
  let maxScoreAttempted = 0;

  for (const p of problems) {
    maxScoreAll += p.marks;
    const att = attempts[p.id];
    if (!att) continue;
    attempted += 1;
    maxScoreAttempted += p.marks;
    if (att.isCorrect) {
      correct += 1;
      score += p.marks;
      scoreNoNeg += p.marks;
    } else {
      incorrect += 1;
      score -= getNegativePenalty(p, negativeMarking);
    }
  }

  return {
    total: problems.length,
    attempted,
    unattempted: problems.length - attempted,
    correct,
    incorrect,
    accuracy: attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0,
    score,
    scoreNoNeg,
    maxScoreAll,
    maxScoreAttempted,
  };
}

export function computeFormatStats(
  problems: Problem[],
  attempts: Record<string, AttemptRecord>,
  negativeMarking: boolean
): FormatStats[] {
  const formats: QuestionFormat[] = ['MCQ', 'MSQ', 'NAT'];
  return formats.map((fmt) => {
    const subset = problems.filter((p) => p.format === fmt);
    const s = computeOverallStats(subset, attempts, negativeMarking);
    return {
      format: fmt,
      total: s.total,
      attempted: s.attempted,
      correct: s.correct,
      incorrect: s.incorrect,
      accuracy: s.accuracy,
      marksAwarded: s.score,
      maxAttemptedMarks: s.maxScoreAttempted,
    };
  });
}

export function computePatternStats(
  patterns: PatternMeta[],
  problems: Problem[],
  attempts: Record<string, AttemptRecord>,
  negativeMarking: boolean
): PatternStats[] {
  return patterns.map((pat) => {
    const subset = problems.filter((p) => p.patternId === pat.id);
    const s = computeOverallStats(subset, attempts, negativeMarking);
    const accuracy = s.attempted > 0 ? s.accuracy : -1;
    // Higher weakScore = prioritize earlier in Weak-Pattern Queue
    const weakScore =
      s.attempted > 0
        ? s.incorrect * 25 + (100 - s.accuracy) + (pat.isSyllabusGap ? 15 : 0) + (pat.underRepresented ? 6 : 0)
        : (pat.isSyllabusGap ? 30 : pat.underRepresented ? 12 : 0);

    return {
      patternId: pat.id,
      title: pat.title,
      underRepresented: pat.underRepresented,
      isSyllabusGap: Boolean(pat.isSyllabusGap),
      total: s.total,
      attempted: s.attempted,
      correct: s.correct,
      incorrect: s.incorrect,
      accuracy,
      marksAwarded: s.score,
      maxAttemptedMarks: s.maxScoreAttempted,
      weakScore,
    };
  });
}

export function getWeakPatternQueue(stats: PatternStats[]): PatternStats[] {
  return [...stats]
    .filter((s) => s.incorrect > 0 || (s.attempted > 0 && s.accuracy < 80) || s.isSyllabusGap)
    .sort((a, b) => b.weakScore - a.weakScore || a.accuracy - b.accuracy);
}
