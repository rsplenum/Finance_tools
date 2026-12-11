# REVIEW2: the data review on the DSCR, the estimate and the CMA

The row: `docs/TODO.md`; the plan before it: `docs/rows/REVIEW1.md` and `docs/design-reference/review-11/REVIEW.md`, "The plan" 1. Built 11-12-2026 at high effort. After at 1440 light and 390 dark: `docs/rows/review2/after/` (shot by `scripts/review2-shots.mjs`): each tool's step, its sheet on a phone, and a figure typed wrong flagged on its line.

## What it is

The data review REVIEW1 built on the project report is now one shared part, `site/src/worked/Review.tsx` (`DataReview`, with `Total` and `Stack` for the sums), and the DSCR, the estimate and the CMA read their case through it:

- **A step a chapter.** The step in hand open, its answers a line each as typed, a tap opens it in the one sheet; a done step folds to one line with its key figure; an untouched one is a faint ruled line; one count at the top; the title is the borrower's, the home's or the business's name, or a blank rule.
- **The engine's sums under each step** as accountant totals: the DSCR's loan as the loan and its interest over the whole term (from the schedule); the estimate's rooms as their shares of the carpet area and the cost as its sections and their total; the CMA's first figure under the sales (what is needed, the borrower's margin, the bank's) and the limits at the check. The UI adds nothing up (rule 12).
- **Hard limits flagged as typed** (D-UX-438): a figure the box cannot read is flagged on its line with the same fix the box says (the DSCR's amount, any of its facts, the estimate's area and rooms, the CMA's audited years, sales and running limit).
- **Assumed, said once a step**; the marigold sweep marks the one line just typed, and only that (an example loaded or a case cleared marks none); "Changed at the check" as before.
- **The CMA's rail moves to the right** like the others, and its "limit taking shape" side panel folds into the review (the first figure under Sales, the limits at the check).

## Kept

The check contract of the old rail: `[data-rail-col] > [data-case-rail]` pinned at desktop, each step's head and count, `<tool>-left`, `[data-case-entry]` read-backs, `case-changed`, and on a phone the slim bar opening `<tool>-left-sheet`.

## Carried

- The projections and the repayment schedule still use `worked/CaseRail.tsx`; REVIEW3 moves them and deletes it.
- With a figure typed wrong and kept in its box, the count still says all is answered (the last good figure holds in the engine).
