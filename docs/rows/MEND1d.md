# MEND1d: the check that makes it work, on the projections; its marks kept

Plan (M, high): REVIEW.md "The plan" 2, after MEND1c. The projections' fixes (`engine/projections-fix.ts`) become the check every other tool has: the count of benchmarks missed and the funds to find, the cause year drawn and worked twice, the plans least strain first, two locks, "Changed at the check" on the case rail. The marks then kept across a reload on every tool.

What is built:

- `engine/mend-proj.ts` (`projMendOf`): the misses from the engine's benchmarks and the funds to find; the cause, the worst year of the first missed benchmark: a ratio's rupees short (TOL/TNW, debt-equity: the net worth short; current ratio: the current assets short) or the DSCR's year (cash available against service, the short worked twice); the DSCR bars when a DSCR misses; each fix from `projections-fix.ts` with its strain (`k / steps`), least first; locks `money` (capital in, drawings) and `trade` (debtor, stock and creditor days).
- The page (`site/src/projections/Projections.tsx` `ProjCheck`): the shared head, locks and plans table (`site/src/worked/Mend.tsx`); "Use this" marks the lever and the case rail shows it with "Changed at the check".
- Marks kept across a reload (`useKeptMarks` in `site/src/fields.tsx`, under `draft:<tool>-marks:v1`, held with the draft until Carry on): the projections, the project report, the eligibility; the DSCR keeps its own (`keepMarks` in `site/src/worked/kept.ts`). A worked example's marks stay apart and are never kept.

Figures (case Q, Rahul's fictional firm, `tests/proj-cases.ts`): 2 of 8 benchmarks missed and funds to find in 2 years; the cause 2026-27, TOL/TNW 9.61 against at most 6.00, ₹6,79,510 of net worth short (TOL ÷ 6 − TNW, again from the heads in `tests/mend-proj.test.ts`); the one plan, ₹6,79,510 of capital, meets all 8. Case P with a heavier term loan: the DSCR's 2026-27 short is 1.25 × ₹11,90,000 − ₹11,92,931, worked two ways.

Shots: `docs/rows/mend1d/` (390 dark, 1440 light).
