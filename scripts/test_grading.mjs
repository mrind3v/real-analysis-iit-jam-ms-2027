import assert from 'node:assert/strict';
import fs from 'node:fs';

// Node 24 supports native type stripping for direct TS imports!
import {
  gradeProblem,
  parseNatInput,
  computePatternStats,
  getWeakPatternQueue,
} from '../src/utils/grading.ts';
import { escapeCsvCell } from '../src/utils/export.ts';
import { computeFullTestMeta, orderProblemsForMock } from '../src/utils/mockHelpers.ts';

const dataset = JSON.parse(fs.readFileSync('src/data/problems.json', 'utf-8'));
assert.equal(dataset.problems.length, 98, 'Should contain exactly 98 problems');
assert.ok(dataset.problems.every((p) => p.num !== 17 && p.num !== 84), 'Q17 and Q84 must be removed');
assert.equal(dataset.patterns.length, 18, 'Should contain exactly 18 patterns');

// 1. MCQ grading + negative marking (1-mark Core and 2-mark Exam-Standard)
const q1 = dataset.problems.find((p) => p.num === 1); // Core MCQ, 1m, Ans B
assert.equal(q1.format, 'MCQ');
assert.equal(q1.marks, 1);
assert.equal(gradeProblem(q1, { mcq: 'B' }, true).marksAwarded, 1);
assert.ok(Math.abs(gradeProblem(q1, { mcq: 'A' }, true).marksAwarded - (-1 / 3)) < 1e-9);
assert.equal(gradeProblem(q1, { mcq: 'A' }, false).marksAwarded, 0);

const q7 = dataset.problems.find((p) => p.num === 7); // Exam-Standard MCQ, 2m, Ans C
assert.equal(q7.marks, 2);
assert.equal(gradeProblem(q7, { mcq: 'C' }, true).marksAwarded, 2);
assert.ok(Math.abs(gradeProblem(q7, { mcq: 'D' }, true).marksAwarded - (-2 / 3)) < 1e-9);
assert.equal(gradeProblem(q7, { mcq: 'D' }, false).marksAwarded, 0);

// 2. MSQ exact-set grading (zero partial credit, zero negative marking)
const q2 = dataset.problems.find((p) => p.num === 2); // MSQ Ans A, B, C
assert.equal(q2.format, 'MSQ');
assert.equal(gradeProblem(q2, { msq: ['C', 'A', 'B'] }, true).isCorrect, true);
assert.equal(gradeProblem(q2, { msq: ['C', 'A', 'B'] }, true).marksAwarded, 2);
assert.equal(gradeProblem(q2, { msq: ['A', 'B'] }, true).isCorrect, false);
assert.equal(gradeProblem(q2, { msq: ['A', 'B'] }, true).marksAwarded, 0);
assert.equal(gradeProblem(q2, { msq: ['A', 'B', 'C', 'D'] }, true).isCorrect, false);
assert.equal(gradeProblem(q2, { msq: ['A', 'B', 'C', 'D'] }, true).negativeApplied, 0);

// 3. NAT parsing & tolerance boundary checks
const q5 = dataset.problems.find((p) => p.num === 5); // 0.41..0.42
assert.equal(gradeProblem(q5, { nat: '0.42' }, true).isCorrect, true);
assert.equal(gradeProblem(q5, { nat: '0.41' }, true).isCorrect, true);
assert.equal(gradeProblem(q5, { nat: '0.43' }, true).isCorrect, false);
assert.equal(gradeProblem(q5, { nat: '0.43' }, true).marksAwarded, 0);
assert.equal(gradeProblem(q5, { nat: 'abc' }, true).isValid, false);
assert.equal(parseNatInput('−4.5'), -4.5);

const q6 = dataset.problems.find((p) => p.num === 6); // exact int 6
assert.equal(gradeProblem(q6, { nat: '6' }, true).isCorrect, true);
assert.equal(gradeProblem(q6, { nat: '6.0' }, true).isCorrect, true);
assert.equal(gradeProblem(q6, { nat: '5.99' }, true).isCorrect, false);

// 4. Weak-Pattern Queue prioritizes missed patterns & flags P14 gap
const mockAttempts = {
  'SS-Q001': {
    problemId: 'SS-Q001',
    format: 'MCQ',
    response: { mcq: 'A' },
    isCorrect: false,
    marksAwarded: -1 / 3,
    maxMarks: 1,
    negativeApplied: 1 / 3,
    checkedAt: new Date().toISOString(),
  },
};
const pStats = computePatternStats(dataset.patterns, dataset.problems, mockAttempts, true);
const queue = getWeakPatternQueue(pStats);
assert.ok(queue.some((q) => q.patternId === 'P01'), 'Missed P01 must enter weak queue');
assert.ok(queue.some((q) => q.patternId === 'P14'), 'Syllabus gap P14 must enter weak queue');

// 5. CSV RFC-4180 escaping
assert.equal(escapeCsvCell('a, "b"\nc'), '"a, ""b""\nc"');
assert.equal(escapeCsvCell('plain'), 'plain');

// 6. Full-Length Test metadata & JAM section ordering
const meta = computeFullTestMeta(dataset.problems);
assert.equal(meta.totalQuestions, 98);
assert.equal(meta.totalMarks, 176);
assert.equal(meta.mcqCount, 47);
assert.equal(meta.msqCount, 22);
assert.equal(meta.natCount, 29);
assert.equal(meta.rawTargetMin, 195);
assert.equal(meta.recommendedMin, 195);
assert.equal(meta.strictMin, 180);
assert.equal(meta.extendedMin, 230);

const sectioned = orderProblemsForMock(dataset.problems, 'jam-sections');
assert.equal(sectioned.length, 98);
assert.equal(new Set(sectioned.map((p) => p.id)).size, 98, 'No duplicate questions');
assert.ok(sectioned.slice(0, 47).every((p) => p.format === 'MCQ'), 'Sec A must be MCQ');
assert.ok(sectioned.slice(47, 69).every((p) => p.format === 'MSQ'), 'Sec B must be MSQ');
assert.ok(sectioned.slice(69, 98).every((p) => p.format === 'NAT'), 'Sec C must be NAT');

console.log('ALL GRADING, QUEUE, NAT TOLERANCE, FULL-MOCK & CSV TESTS PASSED!');
