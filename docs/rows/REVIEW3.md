# REVIEW3: the data review on the projections and the repayment schedule

The row: `docs/TODO.md`; the plan before it: `docs/rows/REVIEW2.md`. Built 11-12-2026 at high effort. After at 1440 light and 390 dark: `docs/rows/review3/after/` (shot by `scripts/review3-shots.mjs`): each page's step, its sheet on a phone, and a figure typed wrong flagged on its line.

## What it is

The last two tools on the old case rail now read their case through the shared data review, `site/src/worked/Review.tsx`; `worked/CaseRail.tsx` is gone, and its places are out of `docs/twins.json`.

- **The projections**: a chapter for each step (your books, growth, the loans, the business) and a last one, the projections, folding to the limit. The sums come from the engine: each book year's net profit after tax, a note when the balance sheet's two sides differ, this year's growth from the estimate; the rates and the instalment the engine takes when left blank are said as assumed, each a tap to its box. At the stop: the limit and the other years' limits, the verdict under them.
- **The repayment schedule**: the loan, repaying, along the way, and the schedule. Under repaying, the instalment as the engine works it; at the stop, the loan repaid and the interest as one bar, and the count of instalments.
- **The right-hand desk on both** (D-UX-433): the review beside the questions from 1024 px, the whole answer under them; their old pinned answer panel goes, and the answer bar keeps to the phone (from 1024 px the review's last chapter says the answer: `AnswerBar`'s `desk`).
- **Hard limits flagged as typed** (D-UX-438): the projections' estimate, growth, rates, instalment, intangibles, the limit now and the collateral, and each book year's cells; the schedule's amount, rate, tenure and holiday. Each is flagged on its line with the fix its box says, read back as typed (never "₹two crore"), and every projections box now says its fix (smooth-flow 1).
- **A figure typed wrong and kept in its box counts as left, on every tool**: in the shared review, a chapter's count is the larger of what the engine still needs there and its flagged lines. So the DSCR, the project report, the estimate and the CMA count it too.
- The projections' needs for a typed figure go to that figure's box (the estimate, the growth, the limit now, the collateral), no longer to the books.

## Kept

The check contract of the old rail: `[data-rail-col] > [data-case-rail]` pinned at desktop, `proj-head-*` and `sched-head-*`, `proj-left` and `sched-left`, `[data-case-entry]` read-backs, `case-changed`, and on a phone the slim bar opening the sheet. The page checks' figures (32,29,086 and 48,40,000; ₹44,359 a month for 77 months, 78 instalments) unchanged.

## Carried

(filled after the review)

## End

(filled at the merge)
