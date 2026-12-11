# RANGE1: usual bands by trade

The row: `docs/TODO.md`; the plan: `docs/design-reference/review-11/REVIEW.md`, "The plan" 1 (D-UX-438); the rule: D-POL-67. Built 11-12-2026 at high effort. Shots at 390 dark and 1440 light: `docs/rows/range1/`.

## What it is

On the project report, a figure far from what is usual for this kind of business asks to be confirmed. It never marks the box wrong and never blocks; the step carries on whether or not it is answered.

- **Only dated, sourced bands** (`engine/data/report/bands.json`, each quote checked on the RBI's own page):
  - **First year's use of the capacity** (making): above 74.8 to 75.5%, the range in the RBI's survey of factories (OBICUS).
  - **The best full year's margin** (PBDIT over sales, worked two ways in `bestMargin`): above twice what listed companies kept, 13.9 to 14.2% for manufacturers and 20 to 22.1% for non-IT services (RBI, listed companies' results).
  - **The price's growth** above 6% a year, and **fixed costs' growth** below 2%: the RBI's inflation band, for every kind.
- **One way to say it**: the engine (`engine/report-bands.ts` `reportBands`) writes the inequality (`First year’s use 90% > usual 74.8 to 75.5%`), the band's own words from the data file and the one question.
  - Under the box, it shows with a band line drawn to scale: a wash for the usual, a mark for yours (`site/src/report/AskBand.tsx`), the source a tap away, and "Yes, it’s right".
  - The margin's ask sits once under both cost boxes.
  - The data review flags the same line, and after a Yes it says it quietly (`site/src/report/Review.tsx`).
- **Only the flattering side asks, only what was typed**: the 60, 70, 80% use and the flat price we assume are never asked (`TYPED` in `site/src/report/limits.ts`).
  - A Yes is kept with the figure (`confirmed`, outside the report's input); a new figure asks again.
- **Tests**: `tests/report-bands.test.ts`. The edges are worked by hand. The raised-margin case (case R with variable costs at 40%: 47.55% in 2030-31) is worked separately in exact rationals.

## The three lines (LANES.md)

- **Merged**: the bands above on the project report's sales and costs steps and its data review, from dated RBI data, asked and never blocking; D-POL-67 records which figures ask and how far is far.
- **Carried**: no sourced band yet for a unit price, a trader's or a profession's margin, days, or the rate. The listed companies' Table 2B definition was unread (rbidocs did not answer), so operating profit is read as PBDIT and is marked unverified. The paper does not yet say which bands were confirmed. The DSCR, CMA and estimate have no bands (with REVIEW2). The review's SHOULDs and MINORs are below.
- **For Rahul**: the "far" rule is ours (2× the listed average for the margin, the edge itself for the others). Say if you want it tighter or looser. rbidocs.rbi.org.in and dbie.rbi.org.in would let the next row read the definitions and more trades.

## Review findings carried

(filled at the review)
