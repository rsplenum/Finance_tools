# REVIEW3: the data review on the projections and the repayment schedule

The row: `docs/TODO.md`; the plan before it: `docs/rows/REVIEW2.md`. Built 11-12-2026 at high effort. After at 1440 light and 390 dark: `docs/rows/review3/after/` (shot by `scripts/review3-shots.mjs`): each page's step, its sheet on a phone, and a figure typed wrong flagged on its line.

## What it is

The last two tools on the old case rail now read their case through the shared data review, `site/src/worked/Review.tsx`; `worked/CaseRail.tsx` is gone, and its places are out of `docs/twins.json`.

- **The projections**: a chapter for each step (your books, growth, the loans, the business) and a last one, the projections, folding to the limit. The sums come from the engine: each book year's net profit after tax, a note when the balance sheet's two sides differ, this year's growth from the estimate; the rates and the instalment the engine takes when left blank are said as assumed, each a tap to its box. At the stop: the limit and the other years' limits, the verdict under them.
- **The repayment schedule**: the loan, repaying, along the way, and the schedule. Under repaying, the instalment as the engine works it; at the stop, the loan repaid and the interest as one bar, and the count of instalments.
- **The right-hand desk on both** (D-UX-433): the review beside the questions from 1024 px, the whole answer under them; their old pinned answer panel goes, and the answer bar keeps to the phone (from 1024 px the review's last chapter says the answer: `AnswerBar`'s `desk`).
- **Hard limits flagged as typed** (D-UX-438): the projections' estimate, growth, rates, instalment, intangibles, the limit now and the collateral, and each book year's cells; the schedule's amount, rate, tenure and holiday. Each is flagged on its line with the fix its box says, read back as typed (never "₹two crore"), and every projections box now says its fix (smooth-flow 1).
- **A figure typed wrong and kept in its box counts as left, on every tool**: in the shared review, a flagged line adds one to its chapter and to the whole count, unless the tool's own count already holds it (`counted` on the review or the line: the projections, the schedule, the project report and the CMA count every wrong box themselves, the estimate its area, the DSCR a box never filled right). Walked: one wrong box is one more left on the DSCR (from blank or from a good figure), the CMA and the schedule. The CMA's books line reads a wrong sales figure back as typed too.
- The projections' needs for a typed figure go to that figure's box (the estimate, the growth, the limit now, the collateral), no longer to the books.

## Kept

The check contract of the old rail: `[data-rail-col] > [data-case-rail]` pinned at desktop, `proj-head-*` and `sched-head-*`, `proj-left` and `sched-left`, `[data-case-entry]` read-backs, `case-changed`, and on a phone the slim bar opening the sheet. The page checks' figures (32,29,086 and 48,40,000; ₹44,359 a month for 77 months, 78 instalments) unchanged.

## Carried

From the one review (its three MUSTs fixed in this PR: the DSCR's count, and "₹lots" and "nine%" read back on the projections' books and the schedule):

- SHOULD: at 1440 the schedule's review stop repeats the answer's instalment line and its loan-and-interest bar beside the same in the answer; on a phone the repaying chapter's instalment repeats the hero. Say it once.
- SHOULD: a folded chapter shows a figure typed wrong as its key in plain ink ("two crore odd"); fold to the flag instead.
- SHOULD: the schedule's fix under a flagged figure gives the "over the limit" words to words that are not a number ("nine", "forever"); say "type it as a number" there.
- SHOULD: the project report counts one wrong box twice (on main before this row: a bad cost moves 16 left to 17, its chapter 1 to 2).
- MINOR: the projections' books line paints good sales in the warning colour when another cell of that year is wrong.
- MINOR: the schedule says "3 facts left for the schedule" on the bar and "3 questions left" in the review: one wording.
- MINOR: at 1440 about 208 px lies between the 640 px column and the 384 px review (`justify-between`); a set gap may read better.

## End

- Merged: PR #494, the projections and the repayment schedule on the shared data review with their own chapters and engine sums, hard limits flagged as typed, `CaseRail.tsx` gone, and one figure typed wrong counted once as left on all six tools.
- Carried: the four SHOULDs and three MINORs above, for a later polish row.
- For Rahul: walk the projections and the schedule at 390 and 1440 (the shots in `docs/rows/review3/after/`) and say whether the review beside the questions reads better than the old rail.
