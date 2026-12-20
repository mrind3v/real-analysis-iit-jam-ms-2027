import type { MistakeLogEntry, Problem, UnitProgressState } from '../types/trainer';
import { formatAnswerSummary, formatResponseSummary } from './grading.ts';

export function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function buildMistakesCsv(
  mistakes: MistakeLogEntry[],
  problemMap: Map<string, Problem>,
  progress: UnitProgressState
): string {
  const headers = [
    'ProblemID',
    'QuestionNum',
    'UnitID',
    'PatternID',
    'Format',
    'ErrorType',
    'Resolved',
    'UserLastResponse',
    'CorrectAnswer',
    'Note',
    'CommonMistakeRef',
    'UpdatedAt',
  ];
  const rows = [headers.join(',')];
  for (const m of mistakes) {
    const prob = problemMap.get(m.problemId);
    const att = progress.attempts[m.problemId];
    rows.push(
      [
        m.problemId,
        m.questionNum,
        m.unitId,
        m.patternId,
        m.format,
        m.errorType,
        m.resolved ? 'Yes' : 'No',
        prob ? formatResponseSummary(prob, att?.response) : '',
        prob ? formatAnswerSummary(prob) : '',
        m.note,
        prob?.commonMistake ?? '',
        m.updatedAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\r\n');
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
