import type { FullMockOrderMode, Problem } from '../types/trainer';

export interface FullTestMeta {
  totalQuestions: number;
  totalMarks: number;
  mcqCount: number;
  msqCount: number;
  natCount: number;
  rawTargetMin: number;
  recommendedMin: number;
  strictMin: number;
  extendedMin: number;
}

export function formatDurationLabel(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

export function computeFullTestMeta(problems: Problem[]): FullTestMeta {
  let totalMarks = 0;
  let mcqCount = 0;
  let msqCount = 0;
  let natCount = 0;
  let rawTargetMin = 0;

  for (const p of problems) {
    totalMarks += p.marks;
    rawTargetMin += p.targetTimeMin;
    if (p.format === 'MCQ') mcqCount += 1;
    else if (p.format === 'MSQ') msqCount += 1;
    else if (p.format === 'NAT') natCount += 1;
  }

  const roundedRaw = Math.round(rawTargetMin);
  const recommendedMin = Math.max(30, Math.ceil(roundedRaw / 5) * 5);
  const strictMin = Math.max(30, Math.round((roundedRaw * 0.9) / 10) * 10);
  const extendedMin = Math.max(45, Math.round((roundedRaw * 1.2) / 10) * 10);

  return {
    totalQuestions: problems.length,
    totalMarks,
    mcqCount,
    msqCount,
    natCount,
    rawTargetMin: roundedRaw,
    recommendedMin,
    strictMin,
    extendedMin,
  };
}

export function orderProblemsForMock(
  problems: Problem[],
  orderMode: FullMockOrderMode,
  rng: () => number = Math.random
): Problem[] {
  if (orderMode === 'pattern-order') {
    return [...problems];
  }
  if (orderMode === 'jam-sections') {
    const mcqs = problems.filter((p) => p.format === 'MCQ');
    const msqs = problems.filter((p) => p.format === 'MSQ');
    const nats = problems.filter((p) => p.format === 'NAT');
    return [...mcqs, ...msqs, ...nats];
  }
  const copy = [...problems];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
