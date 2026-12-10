# MEND1d: the check that makes it work, on the projections; its marks kept

Plan (M, high): REVIEW.md "The plan" 2, after MEND1c. The projections' fixes (`engine/projections-fix.ts`) become the check every other tool has: the count of benchmarks missed and the funds to find, the cause year drawn and worked twice, the plans least strain first, two locks, "Changed at the check" on the case rail. The marks then kept across a reload on every tool.

What is built:

- `engine/mend-proj.ts` (`projMendOf`): the misses from the engine's benchmarks and the funds to find; the cause, the worst year of the first missed benchmark: a ratio's rupees short (TOL/TNW, debt-equity: the net worth short; current ratio: the current assets short) or the DSCR's year (cash available against service, the short worked twice); the DSCR bars when a DSCR misses; each fix from `projections-fix.ts` with its strain (`k / steps`), least first; locks `money` (capital in, drawings) and `trade` (debtor, stock and creditor days).
- The page (`site/src/projections/Projections.tsx` `ProjCheck`): the shared head, locks and plans table (`site/src/worked/Mend.tsx`); "Use this" marks the lever and the case rail shows it with "Changed at the check".
- Marks kept across a reload (`useKeptMarks` in `site/src/fields.tsx`, under `draft:<tool>-marks:v1`, held with the draft until Carry on): the projections, the project report, the eligibility; the DSCR keeps its own (`keepMarks` in `site/src/worked/kept.ts`). A worked example's marks stay apart and are never kept.

Figures (case Q, Rahul's fictional firm, `tests/proj-cases.ts`): 2 of 8 benchmarks missed and funds to find in 2 years; the cause 2026-27, TOL/TNW 9.61 against at most 6.00, ₹6,79,510 of net worth short (TOL ÷ 6 − TNW, again from the heads in `tests/mend-proj.test.ts`); the one plan, ₹6,79,510 of capital, meets all 8. Case P with a heavier term loan: the DSCR's 2026-27 short is 1.25 × ₹11,90,000 − ₹11,92,931, worked two ways.

Shots: `docs/rows/mend1d/` (390 dark, 1440 light).

Rahul's review in the row (UX-41, `docs/REVIEW-LEDGER.md`): no equation in a sentence, and the locks looked awkward. Done on all four checks through the shared part (`Cause` and `Locks` in `site/src/worked/Mend.tsx`): the cause is a ledger, the weakest year or stretch named once, a figure a row, the short under a rule, the reason in words with at most one figure; the locks are rows of one width with a switch at the right edge. The stacked plan's Use this no longer sits indented (`.ans-plan-use`, every tool). `scripts/ux41-shots.mjs` shoots the eligibility's.

Review (one fresh reviewer, the diff and the preview): the figures, the cause, the locks and the marks walked right on every tool. One MUST, fixed: on the DSCR, typing a new case instead of Carry on left the old marks kept, and a later Carry on brought the old case back under Undo; the marks now go when the kept answers are put aside (`release` in `site/src/dscr/Worked.tsx`).

Carried:
- A second Use of the same lever on the projections overwrites what it was (the report and eligibility keep the first).
- Marks are kept per tool, not per case: a client's case swapped in (`useClientFor`) could show another case's marks.
- The report's head draws the bars against the lowest year's level when only the average misses: every bar can clear the line under a "missed" count.
- Undo after Clear all brings the case back without its marks (all four tools).
- The page says the one plan "meets every benchmark missed", not "meets all 8"; the Use button's hidden label has a stray space before its colon.

End: merged #477, the projections' check and the marks kept on every tool, with UX-41 on every check. Carried: the five points above. For Rahul: look at the check on the projections, the eligibility, the DSCR and the report at 390 px (`docs/rows/mend1d/check-390.jpg` before you open them); done is your word.
