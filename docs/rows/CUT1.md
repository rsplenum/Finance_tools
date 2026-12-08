# CUT1: each answer says a thing once

Row CUT1 (`docs/TODO.md`), after CRAFT2 (`docs/rows/CRAFT2.md`), D-UX-431 and `docs/DESIGN.md` "Say it once".

## What changed

- **The CMA's answer.** The reading says the limit, the borrowing planned and today's limit in its bars; the check card
  under it no longer says the limit and today's limit again, nor a second "All questions answered" (the step bar says
  it). The card holds the verdict, the current ratio (said nowhere above) and the way to the download. While the books
  are not in, the card keeps its dashes and links to what is missing, as before (`Result`'s `said`, `site/src/cma/Cma.tsx`).
- **The CMA's benchmark bars** no longer open with "All 8 meet their benchmark": the verdict above says how many meet.
  Their key says only what the line is (`Checks`, `site/src/Board.tsx`).
- **The report's answer beside the check** (from 1024 px) was a sheet inside the "Your report" panel, a box in a box;
  it is now the panel's own top, one frame deep (`.companion[data-check] .paper`, `site/src/global.css`).

The site check now finds the CMA's limit in the reading's bar (`cma-front-limit`), where it is said once.

Looked at and left: the DSCR's bar under the top bar repeats its answer only once the answer has scrolled away (it is
the answer in view, not a second one); the estimate's tiers show each tier's price, the chosen one among them, as a
picker does; the projections say their limit once, in the panel beside the books.

## Pictures

`docs/rows/cut1/cma-answer-1440-light.jpg` (the CMA's answer and card after) and
`docs/rows/cut1/report-panel-1440-dark-light.jpg` (the report's panel after, dark and light); before: the CMA and the
report in `docs/rows/craft2/`.

## Checked

`npm run typecheck`; `npx vitest related` (74 passed); `SITE_CHECK_PART=/cma/ node scripts/site-check.mjs` (no
violations).
