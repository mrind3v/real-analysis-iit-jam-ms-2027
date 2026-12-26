# IIT JAM MS 2027 — Real Analysis Exam Trainer

Interactive practice and timed-mock web application built around the verified **Sequence and Series of Real Numbers** problem set (100 PYQ-style problems, 18 patterns, 8,311 KaTeX expressions) for **IIT JAM Mathematical Statistics (MS) 2027**.

- **Live App (GitHub Pages):** https://mrind3v.github.io/real-analysis-iit-jam-ms-2027/
- **Repository:** https://github.com/mrind3v/real-analysis-iit-jam-ms-2027

## Features

- **KaTeX Math Rendering** for all question stems, options, multi-line solutions, alternative approaches, traps, and Pattern Audit cards (8,311 expressions verified with zero parse errors).
- **Full Exam Format Support**
  - **MCQ (47)** — single-select radios with JAM-style negative marking toggle (`-1/3` for 1-mark, `-2/3` for 2-mark).
  - **MSQ (23)** — multi-select checkboxes with strict exact-set grading (zero partial credit, zero negative marking).
  - **NAT (30)** — numeric input with `inputmode="decimal"`, rounding rules, and tolerance bounds.
- **Practice Filters & Palette** — filter by Pattern (`P01`–`P18`), Format, Difficulty (`Core`, `Exam-Standard`, `Trap-Heavy`), `Hybrid/Twist` only, Status (`Unattempted`, `Correct`, `Incorrect`, `Bookmarked`, `In Mistake Log`), and keyword search.
- **Timed Mock Exam Mode & Full-Length Test** — dedicated **Full-Length Test (Entire Problem Set)** section covering all `100` questions (`179` marks) with computed time presets (`200 min` / `3h 20m` recommended from the `199 min` target sum, `180 min` JAM strict, `240 min` extended, or custom `30–360 min`), ordering modes (`JAM Sections: MCQ → MSQ → NAT`, `Pattern Order`, `Shuffled`), section palette pills, `localStorage` auto-save/resume, shorter presets (`JAM 20-Q Mini-Mock`, `Trap-Heavy Sprint`, `Under-Rep & Gap Drill`), custom mock builder, pause/resume countdown clock, Mark for Review flags, deferred grading, post-mock score report (with & without negative marking), and 1-click **Log All Mistakes**.
- **Keyboard Shortcuts** — press `?` anywhere (or click the keyboard icon in the header) for the shortcut guide: `N`/`→` (Next), `P`/`←` (Previous), `1–4` (Select/toggle option A–D), `Enter` (Practice: Check Answer; Mock: Save & Next), `S` (Toggle Solution & Revision Drawer), `F` (Practice: Flag/Bookmark; Mock: Mark for Review), `C` (Clear response), `T` (Pause/Resume mock timer), and `Esc` (Close drawer/modal). Automatically paused inside text inputs.
- **Analytics & Weak-Pattern Queue** — format breakdown, 18-pattern accuracy bars, and automatic Weak-Pattern Queue (prioritizing missed patterns and the **Cauchy's Condensation Test** syllabus gap) with 1-click targeted drill.
- **Revision Drawer & Persistent Mistake Log** — slide-over native `<dialog>` drawer with multi-line **Fast Exam-Hall Solution**, full **Standard Detailed Solution**, **Other Approaches (Within JAM MS 2027 Syllabus)**, **Spot It Fast & Pattern Playbook**, multi-line **Common Mistake & Pattern Traps**, error-category tagging, `localStorage` persistence, and **CSV / JSON export + JSON import**.
- **Card-Based Pattern Audit Tab** — Cauchy's Condensation Test gap card, **Under-Represented & High-Risk Syllabus Areas** summary, and 18 spacious `P01`–`P18` playbook cards with search, risk filters, quick-jump pills, and 1-click drill buttons.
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
