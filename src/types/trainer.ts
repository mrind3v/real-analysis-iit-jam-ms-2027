export type QuestionFormat = 'MCQ' | 'MSQ' | 'NAT';
export type DifficultyLevel = 'Core' | 'Exam-Standard' | 'Trap-Heavy';

export interface UnitManifestItem {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  exam: string;
  problemCount: number;
  dataFile: string;
}

export interface AlternativeApproach {
  title: string;
  sketch: string;
}

export interface PatternMeta {
  id: string;
  title: string;
  archetype: string;
  verifiedPyqs: string;
  notesRef: string;
  shortcut: string;
  spotItFast: string;
  topTrap: string;
  spotItFastPoints: string[];
  playbookSteps: string[];
  trapsList: string[];
  underRepresented: boolean;
  isSyllabusGap?: boolean;
}

export interface CriticalGapCard {
  title: string;
  summary: string;
  statement: string;
  spotItFast: string;
  benchmarks: string[];
  trap: string;
  drilledPatternId: string;
  drilledRange: string;
}

export interface NatAnswer {
  value: number;
  display: string;
  min: number;
  max: number;
  roundingRule: string;
  exactNote: string;
}

export interface ProblemAnswer {
  mcq?: string; // e.g., "B"
  msq?: string[]; // e.g., ["A", "B", "C"]
  nat?: NatAnswer;
}

export interface ProblemOption {
  key: string; // "A" | "B" | "C" | "D"
  text: string; // Option content with LaTeX math
}

export interface Problem {
  id: string; // e.g., "SS-Q001"
  num: number; // 1..100
  unitId: string;
  patternId: string; // "P01".."P18"
  sourceTag: 'PYQ-Style';
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  isHybrid: boolean;
  targetTimeLabel: string;
  targetTimeMin: number;
  marks: 1 | 2;
  stem: string;
  options: ProblemOption[];
  answer: ProblemAnswer;
  solution: string;
  fastSteps: string[];
  standardSteps: string[];
  alternativeApproaches: AlternativeApproach[];
  commonMistake: string;
  commonMistakePoints: string[];
  spotItFast: string;
  patternShortcut: string;
  patternTrap: string;
  patternTraps: string[];
}

export interface UnitDataset {
  schemaVersion: string;
  unit: {
    id: string;
    code: string;
    title: string;
    shortTitle: string;
    exam: string;
    syllabusChecklist: string[];
    criticalGapCard?: CriticalGapCard;
    pyqErrata: string[];
    underRepresentedSummary: Array<{
      area: string;
      pyqCount: string;
      riskReason: string;
      drilledIn: string;
      patternId: string;
    }>;
  };
  patterns: PatternMeta[];
  problems: Problem[];
}

export interface UserResponse {
  mcq?: string;
  msq?: string[];
  nat?: string;
}

export interface AttemptRecord {
  problemId: string;
  format: QuestionFormat;
  response: UserResponse;
  isCorrect: boolean;
  marksAwarded: number;
  maxMarks: number;
  negativeApplied: number;
  checkedAt: string;
  timeSpentSec?: number;
}

export type ErrorCategory =
  | 'Conceptual Gap'
  | 'Boundary / Edge-Case Trap'
  | 'Sign / Algebra Slip'
  | 'Misread Prompt'
  | 'Wrong Test Chosen'
  | 'Rounding / Arithmetic'
  | 'Time Pressure';

export interface MistakeLogEntry {
  problemId: string;
  unitId: string;
  patternId: string;
  questionNum: number;
  format: QuestionFormat;
  errorType: ErrorCategory;
  note: string;
  resolved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MockHistoryEntry {
  id: string;
  label: string;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  scoreWithNeg: number;
  scoreWithoutNeg: number;
  maxScore: number;
  negativeMarkingUsed: boolean;
  problemIds: string[];
  weakPatterns: string[];
}

export interface TrainerSettings {
  negativeMarking: boolean;
  theme: 'light' | 'dark';
}

export interface UnitProgressState {
  attempts: Record<string, AttemptRecord>;
  bookmarks: string[];
  mistakes: Record<string, MistakeLogEntry>;
  mockHistory: MockHistoryEntry[];
}

export type FullMockOrderMode = 'jam-sections' | 'pattern-order' | 'shuffled';

export interface ActiveMockState {
  label: string;
  problemIds: string[];
  startedAt: string;
  remainingSec: number;
  totalSec: number;
  paused: boolean;
  currentIdx: number;
  responses: Record<string, UserResponse>;
  markedForReview: string[];
  isFullLength?: boolean;
}

export type AppMode = 'practice' | 'mock' | 'analytics' | 'mistakes' | 'audit';
