import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

const dataPath = path.resolve('src/data/problems.json');
const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

let mathCount = 0;
const failures = [];

function checkText(label, text) {
  if (!text) return;
  const regex = /\$\$([\s\S]*?)\$\$|\$([^$]+)\$/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const isDisplay = match[1] !== undefined;
    const expr = isDisplay ? match[1] : match[2];
    mathCount += 1;
    try {
      katex.renderToString(expr, {
        displayMode: isDisplay,
        throwOnError: true,
        strict: 'ignore',
      });
    } catch (err) {
      failures.push({ label, expr, error: err.message });
    }
  }
}

if (dataset.unit.criticalGapCard) {
  checkText('gap.statement', dataset.unit.criticalGapCard.statement);
  checkText('gap.spotItFast', dataset.unit.criticalGapCard.spotItFast);
  checkText('gap.trap', dataset.unit.criticalGapCard.trap);
  dataset.unit.criticalGapCard.benchmarks.forEach((b, i) => checkText(`gap.bench.${i}`, b));
}
if (Array.isArray(dataset.unit.underRepresentedSummary)) {
  dataset.unit.underRepresentedSummary.forEach((item, i) => {
    checkText(`underRep.${i}.area`, item.area);
    checkText(`underRep.${i}.riskReason`, item.riskReason);
  });
}
dataset.unit.pyqErrata.forEach((e, i) => checkText(`errata.${i}`, e));

const qualityErrors = [];
const badTextPattern = /\b(wait\s*[—–-]|todo|placeholder)\b/i;

if ('conventions' in dataset.unit) {
  qualityErrors.push('dataset.unit.conventions must be removed');
}

function checkTextQuality(label, text) {
  if (!text) return;
  if (badTextPattern.test(text)) {
    qualityErrors.push(`[${label}] Contains draft text: ${text.slice(0, 120)}`);
  }
  // Check balanced ** outside math spans
  const withoutMath = text.replace(/\$\$[\s\S]*?\$\$|\$[^$]+\$/g, 'M');
  const boldCount = (withoutMath.match(/\*\*/g) || []).length;
  if (boldCount % 2 !== 0) {
    qualityErrors.push(`[${label}] Unbalanced ** markdown bold outside math: ${text.slice(0, 120)}`);
  }
  // Check even $ count (unclosed math)
  const dollarCount = (text.replace(/\\\$/g, '').match(/\$/g) || []).length;
  if (dollarCount % 2 !== 0) {
    qualityErrors.push(`[${label}] Odd number of $ delimiters: ${text.slice(0, 120)}`);
  }
}

for (const p of dataset.patterns) {
  checkText(`${p.id}.archetype`, p.archetype);
  checkText(`${p.id}.notesRef`, p.notesRef);
  checkText(`${p.id}.shortcut`, p.shortcut);
  checkText(`${p.id}.spotItFast`, p.spotItFast);
  checkText(`${p.id}.topTrap`, p.topTrap);
  if (!Array.isArray(p.spotItFastPoints) || p.spotItFastPoints.length < 2) {
    qualityErrors.push(`[${p.id}] spotItFastPoints must have >= 2 items`);
  } else {
    p.spotItFastPoints.forEach((s, i) => {
      checkText(`${p.id}.spot.${i}`, s);
      checkTextQuality(`${p.id}.spot.${i}`, s);
    });
  }
  if (!Array.isArray(p.playbookSteps) || p.playbookSteps.length < 3) {
    qualityErrors.push(`[${p.id}] playbookSteps must have >= 3 items`);
  } else {
    p.playbookSteps.forEach((s, i) => {
      checkText(`${p.id}.playbook.${i}`, s);
      checkTextQuality(`${p.id}.playbook.${i}`, s);
    });
  }
  if (!Array.isArray(p.trapsList) || p.trapsList.length < 2) {
    qualityErrors.push(`[${p.id}] trapsList must have >= 2 items`);
  } else {
    p.trapsList.forEach((s, i) => {
      checkText(`${p.id}.trap.${i}`, s);
      checkTextQuality(`${p.id}.trap.${i}`, s);
    });
  }
}

for (const q of dataset.problems) {
  checkText(`${q.id}.stem`, q.stem);
  for (const opt of q.options) {
    checkText(`${q.id}.opt.${opt.key}`, opt.text);
  }
  checkText(`${q.id}.solution`, q.solution);
  checkText(`${q.id}.mistake`, q.commonMistake);
  if (!Array.isArray(q.fastSteps) || q.fastSteps.length < 3) {
    qualityErrors.push(`[${q.id}] fastSteps must have >= 3 items`);
  } else {
    q.fastSteps.forEach((s, i) => {
      checkText(`${q.id}.fast.${i}`, s);
      checkTextQuality(`${q.id}.fast.${i}`, s);
    });
  }
  if (!Array.isArray(q.standardSteps) || q.standardSteps.length < 4) {
    qualityErrors.push(`[${q.id}] standardSteps must have >= 4 items`);
  } else {
    q.standardSteps.forEach((s, i) => {
      checkText(`${q.id}.std.${i}`, s);
      checkTextQuality(`${q.id}.std.${i}`, s);
      if (s.length > 340) {
        qualityErrors.push(`[${q.id}.std.${i}] Exceeds 340 chars (${s.length}): ${s.slice(0, 100)}`);
      }
    });
  }
  if (!Array.isArray(q.alternativeApproaches) || q.alternativeApproaches.length < 1) {
    qualityErrors.push(`[${q.id}] alternativeApproaches must have >= 1 item`);
  } else {
    q.alternativeApproaches.forEach((a, i) => {
      checkText(`${q.id}.alt.${i}.title`, a.title);
      checkTextQuality(`${q.id}.alt.${i}.title`, a.title);
      checkText(`${q.id}.alt.${i}.sketch`, a.sketch);
      checkTextQuality(`${q.id}.alt.${i}.sketch`, a.sketch);
    });
  }
  if (!Array.isArray(q.commonMistakePoints) || q.commonMistakePoints.length < 2) {
    qualityErrors.push(`[${q.id}] commonMistakePoints must have >= 2 items`);
  } else {
    q.commonMistakePoints.forEach((s, i) => {
      checkText(`${q.id}.mistakePt.${i}`, s);
      checkTextQuality(`${q.id}.mistakePt.${i}`, s);
    });
  }
  if (!Array.isArray(q.patternTraps) || q.patternTraps.length < 2) {
    qualityErrors.push(`[${q.id}] patternTraps must have >= 2 items`);
  } else {
    q.patternTraps.forEach((s, i) => {
      checkText(`${q.id}.patTrap.${i}`, s);
      checkTextQuality(`${q.id}.patTrap.${i}`, s);
    });
  }
  if (q.answer.nat) {
    checkText(`${q.id}.nat.exactNote`, q.answer.nat.exactNote);
  }
}

console.log(`Checked ${dataset.problems.length} problems, ${dataset.patterns.length} patterns, ${mathCount} KaTeX expressions.`);
if (failures.length > 0 || qualityErrors.length > 0) {
  if (failures.length > 0) {
    console.error(`KaTeX FAILURES (${failures.length}):`);
    for (const f of failures) {
      console.error(`  [${f.label}] ${f.expr} => ${f.error}`);
    }
  }
  if (qualityErrors.length > 0) {
    console.error(`QUALITY ERRORS (${qualityErrors.length}):`);
    for (const e of qualityErrors) {
      console.error(`  ${e}`);
    }
  }
  process.exit(1);
}
console.log('ALL KaTeX expressions and readability checks PASSED with ZERO errors!');
