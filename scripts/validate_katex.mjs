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

checkText('conventions', dataset.unit.conventions);
if (dataset.unit.criticalGapCard) {
  checkText('gap.statement', dataset.unit.criticalGapCard.statement);
  checkText('gap.spotItFast', dataset.unit.criticalGapCard.spotItFast);
  checkText('gap.trap', dataset.unit.criticalGapCard.trap);
  dataset.unit.criticalGapCard.benchmarks.forEach((b, i) => checkText(`gap.bench.${i}`, b));
}
dataset.unit.pyqErrata.forEach((e, i) => checkText(`errata.${i}`, e));

for (const p of dataset.patterns) {
  checkText(`${p.id}.archetype`, p.archetype);
  checkText(`${p.id}.notesRef`, p.notesRef);
  checkText(`${p.id}.shortcut`, p.shortcut);
  checkText(`${p.id}.spotItFast`, p.spotItFast);
  checkText(`${p.id}.topTrap`, p.topTrap);
}

for (const q of dataset.problems) {
  checkText(`${q.id}.stem`, q.stem);
  for (const opt of q.options) {
    checkText(`${q.id}.opt.${opt.key}`, opt.text);
  }
  checkText(`${q.id}.solution`, q.solution);
  checkText(`${q.id}.mistake`, q.commonMistake);
  if (q.answer.nat) {
    checkText(`${q.id}.nat.exactNote`, q.answer.nat.exactNote);
  }
}

console.log(`Checked ${dataset.problems.length} problems, ${dataset.patterns.length} patterns, ${mathCount} KaTeX expressions.`);
if (failures.length > 0) {
  console.error(`KaTeX FAILURES (${failures.length}):`);
  for (const f of failures) {
    console.error(`  [${f.label}] ${f.expr} => ${f.error}`);
  }
  process.exit(1);
}
console.log('ALL KaTeX expressions parsed with ZERO errors!');
