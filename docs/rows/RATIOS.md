# RATIOS: every ratio, year by year, in the project report and the CMA

The row: `docs/HANDOFF.md`. Rahul, 27-11-2026: "The solvency ratios, profitability ratios, and other such ratios should also be part of project report."

## Done, 27-11-2026

- **One ratio set** (`engine/ratio-set.ts`, words and units in `engine/data/ratio-set.json`): each definition written once, filled by each tool from its own statements (`workYear` over `Books`). Solvency and liquidity: current ratio, debt-equity, TOL/TNW, interest cover, fixed-asset cover, DSCR, security cover. Profitability and efficiency: gross, EBITDA and net margins, ROCE, ROE, asset turnover, stock, debtor and creditor days. Break-even and cash break-even (the report only: the CMA has no fixed and variable split). The report's and the CMA's old ratio figures now come from it, so the two tools cannot drift (`npm run twins`).
- **Benchmarks** only from `engine/data/ratios.json` (rule 13). A benchmark ratio meets only when every year does, as `diagnose` reads it; a test holds the table and the check to the same verdict. A ratio with no benchmark reads its direction only (Rising, Falling, Steady), never good or bad.
- **A zero or negative bottom** shows a dash with its reason (net worth at or below nil, term loan repaid, nothing owed within the year …); a dash for net worth at or below nil fails the benchmark.
- **The papers** (PDF, Word, Excel): chapter 8's table "The ratios a lender reads, year by year": under each ratio's name, how it reads, its usual level, what it means and, for the report, how it is worked. A year that misses is marked ↓ (↑ under an at-most level). Six years fit one table on A4.
- **The page**: "Every ratio, year by year" (`site/src/worked/RatioYears.tsx`, shared): a row a ratio under its group, a verdict chip, the usual level, what it means in a line, a small bar a year on the level scale (`level-scale.ts`) with its figure; a miss shown by colour, arrow and weight. On the report after the loan's life, linked from the desktop panel; on the CMA with Forms I to VI. Until the CMA is told fresh or renewal, no level is read and the block says so (rule 14).
- **No new question** (rule 17). Tests: `tests/ratio-set.test.ts` (case K's year by hand in lakh, the dashes, directions, readings agree), `tests/report-compose.test.ts` (the paper's table), `tests/report-page.test.ts` (the page reads the user's benchmarks, as the check does).

## For Rahul

1. **Interest cover differs by tool**: profit before interest and tax on the report (D-UX-53), with depreciation too on the CMA (D-UX-56), as the CMA's forms have it. One for both?
2. **Current ratio's usual level** is 1.10 for a fresh loan (`ratios.json`), while many textbooks quote 1.33 (Tandon II). Keep 1.10?
3. **No usual levels for margins, returns and days**: they vary by trade and no source is held. A dated file per trade pack, if you want them read against a level.
4. **Steady** means within 5% from the first full year to the last (`ratio-set.json` `steadyPct`): a placeholder, yours to set.
5. **The paper reads the usual levels; the page reads yours** where you changed one under "Fine-tune", as the check does. Should the paper print your levels too, marked as yours?
6. **The CMA's papers** keep their own Ratios form (Forms I to VI as banks expect). Add the full set to them as well?
