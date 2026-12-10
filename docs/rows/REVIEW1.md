# REVIEW1: the data review on the project report

The row: `docs/TODO.md` (now REVIEW2 for the other tools); the plan: `docs/design-reference/review-11/REVIEW.md`, "The plan" 1, with Section 1's fixes. Built 10-12-2026 at high effort. Before and after at 1440 and 390 px: `docs/rows/review1/before/` and `after/` (shot by `scripts/flow3-shoot.mjs` and `scripts/review1-sheet.mjs`), side by side at https://claude.ai/artifact/KjEXLxGdRjLeJzMtCjrUMf.

## What it is

On the project report the case rail is now the data review (`site/src/report/Review.tsx`), one panel for Simple and Professional:

- **A finished report page per step.** The step in hand opens as a ledger: each answer on a line, read back as typed, a tap opens it in the one sheet. Under it the engine's sums for that step, the total under an accountant's rule (ink above, a double rule under the figure): the cost so far and what the report still adds; the means of finance as a light bar; the working-capital limit worked out with its two methods; the sales in a full year; the ₹100 of sales split into variable costs and what is left, with the fixed costs a year and a month.
- **It fits one screen.** A done step folds to one line with its key figure; an untouched one is a faint ruled line with its digit left; one count at the top. The title is the business name, or a blank rule.
- **Assumed, said once a step.** Each step's assumptions sit under it with one Assumed tag; in Professional a typed-over one says Yours.
- **The line just typed is marked once** with a marigold sweep, none under reduced motion and none on first load.
- **Hard limits flagged as typed** (D-UX-438): `engine/report-review.ts` `reportLimits` (a negative amount, a loan of 0, a rate below 0 or past the most, a holiday below 0, a term past 50 years with the slip named, a use above 100%, a fall of 100% or more, variable costs at 100% of sales or more, days past 365, a price or units of 0). Each says its fix on its review line and in its box (`site/src/report/limits.ts`), before the box is left. `engine/report.ts` `reportNeeds` now refuses a negative rate, a negative or blank holiday and a fall of 100% or more too, so nothing past a limit reaches the report.
- **Every sum is the engine's, worked twice** (`reviewSums`): each total by a second route, withheld when they disagree; partial totals say what they leave out (D-UX-358). Tests: `tests/report-review.test.ts`.

## Kept

The check contract of the old rail: `[data-rail-col] > [data-case-rail]` pinned at desktop, the steps' heads and their counts, `rep-left`, `[data-case-entry]` read-backs, and on a phone the slim bar opening `rep-left-sheet`. The site check's report checks and `case-report` pass.

## Known, not done here

- The DSCR, the estimate and the CMA keep `worked/CaseRail.tsx` (REVIEW2).
- Usual bands by trade (a price or margin far from the usual asks to be confirmed) are RANGE1's.
