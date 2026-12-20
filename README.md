# IIT JAM MS 2027 — Real Analysis Exam Trainer

Interactive practice and timed-mock web application built around the verified **Sequence and Series of Real Numbers** problem set (100 PYQ-style problems, 18 patterns, 2,062 KaTeX expressions) for **IIT JAM Mathematical Statistics (MS) 2027**.

- **Live App (GitHub Pages):** https://mrind3v.github.io/real-analysis-iit-jam-ms-2027/
- **Repository:** https://github.com/mrind3v/real-analysis-iit-jam-ms-2027

## Features

- **KaTeX Math Rendering** for all question stems, options, micro-solutions, shortcuts, traps, and audit tables (zero parse errors verified programmatically).
- **Full Exam Format Support**
  - **MCQ (47)** — single-select radios with JAM-style negative marking toggle (`-1/3` for 1-mark, `-2/3` for 2-mark).
  - **MSQ (23)** — multi-select checkboxes with strict exact-set grading (zero partial credit, zero negative marking).
  - **NAT (30)** — numeric input with `inputmode="decimal"`, rounding rules, and tolerance bounds.
- **Practice Filters & Palette** — filter by Pattern (`P01`–`P18`), Format, Difficulty (`Core`, `Exam-Standard`, `Trap-Heavy`), `Hybrid/Twist` only, Status (`Unattempted`, `Correct`, `Incorrect`, `Bookmarked`, `In Mistake Log`), and keyword search.
- **Timed Mock Exam Mode** — presets (`JAM 20-Q Mini-Mock`, `Trap-Heavy Sprint`, `Under-Rep & Gap Drill`, `Full 100-Q Marathon`), custom mock builder, pause/resume countdown clock, Mark for Review flags, deferred grading, post-mock score report (with & without negative marking), and 1-click **Log All Mistakes**.
- **Analytics & Weak-Pattern Queue** — format breakdown, 18-pattern accuracy bars, and automatic Weak-Pattern Queue (prioritizing missed patterns and the **Cauchy's Condensation Test** syllabus gap) with 1-click targeted drill.
- **Revision Drawer & Persistent Mistake Log** — slide-over native `<dialog>` drawer with expandable micro-solution, **Spot It Fast** cue, shortcut, common mistake warning, error-category tagging, `localStorage` persistence, and **CSV / JSON export + JSON import**.
- **Responsive Light/Dark UI** — works cleanly on desktop, tablet, and mobile.

## Local Development

```bash
pnpm install
pnpm dev       # Start local Vite dev server
pnpm test      # Run grading, negative-marking, NAT tolerance, queue & CSV tests
node scripts/validate_katex.mjs   # Verify all KaTeX expressions
pnpm run build # Typecheck (tsc -b) + production build to dist/
```

> **Note:** On Vite/pnpm v11 without internet access, you can also invoke binaries directly: `node scripts/test_grading.mjs && ./node_modules/.bin/tsc -b && ./node_modules/.bin/vite build`.

## Redeploying to GitHub Pages (`gh-pages` branch)

```bash
./node_modules/.bin/vite build
touch dist/.nojekyll
git worktree add /tmp/gh-pages-deploy gh-pages
rm -rf /tmp/gh-pages-deploy/*
cp -R dist/. /tmp/gh-pages-deploy/
git -C /tmp/gh-pages-deploy add -A
git -C /tmp/gh-pages-deploy commit -m "deploy: update GitHub Pages build"
git -C /tmp/gh-pages-deploy push origin gh-pages
git worktree remove /tmp/gh-pages-deploy
```

## Adding Future Units (Multi-Unit Schema)

The app is schema-driven and ready for additional IIT JAM MS units (e.g., *Differential Calculus*, *Integral Calculus*, *Linear Algebra*) with **zero component edits**:

1. Create a new JSON dataset file in `src/data/<unit-slug>.json` matching the `UnitDataset` interface in `src/types/trainer.ts`.
2. Append its metadata entry to `src/data/units.json`.
3. Import and register it in `UNIT_DATASETS` inside `src/data/unitRegistry.ts`.
4. Run `tsc -b && vite build` and redeploy. The Unit Switcher dropdown in the navbar automatically lists the new unit with isolated `localStorage` progress.
