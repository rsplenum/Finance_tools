# FLOW3: each tool in steps (the DSCR, then the project report)

Rahul, 09-12-2026: "Build row FLOW3 of docs/TODO.md, the DSCR first. My choices are in D-UX-433; compare against docs/rows/flow3/before/."

## What the DSCR does now

- **The walk is the STEP1 demo's** (`docs/design-reference/step-demos/page.html`, the DSCR): a step asks one thing as a person would, with its line of why under it, then its one to three boxes. The steps live in `site/src/dscr/steps.ts`, laid over the five heads of `heads.ts` (the heads still group Your case, the papers and Professional's boxes):
  - Who borrows, Audited year, Years that size it (audited walk only), Profit and tax, Loans in the accounts, The year ahead (audited walk), or This year's plan and Growth (a new business), Loans running, The new loan, How it is repaid. Then Your case, then the answer.
  - The audited year's six lines are split in two steps (profit, tax and depreciation; the loans' three lines), each keeping the other's lines (`BooksAsk` with `keys`).
  - An early answer takes away the steps it rules out (`stepsOf` reads the walk).
- **The case rail is on the right from 1024 px** (D-UX-433), a white panel with a hairline: "Your case so far", the step and the count left, every step by name, done ones ticked, each answer read back under its step and opening the one sheet. It stays pinned beside the step as the page scrolls; past one screen only the step in hand opens its answers (the rest one tap away). On a phone it is the slim bar alone (step, name, count left), which opens the whole case as a sheet; the numbered strip under it is gone there (progress said once).
- **No live figure beside the questions** (D-UX-433): the answer is the last stop.
- **Continue, then Back**, under the boxes. Continue saves the step; with a box left empty it first lists the empty boxes, a tap to each, and a second press carries on (Rahul's repeat 2). Leaving a step by the rail or Back keeps what was typed in it.
- The page is on the 77rem measure, its edges the top bar's.

## Fixed on the way (a class)

- The case rail's sheet on a phone moved nowhere: its rows waited for the focus to stay put, but closing the sheet hands the focus back to the bar (`close` in `worked/CaseRail.tsx`). The projections and the schedule share it.
- "₹15 lakh" broke over two lines under the books (flagged in `flow3/README.md`).
- A step's line of why is not said again as the box's hint.
- The two halves of the audited year (profit and tax; the loans) each carry their own ids (`pl-…` and `size-…`), so no id is said twice on the page.
- The rail's column runs the step's whole height, so the rail stays pinned (a column only as tall as the rail cannot stick).

## Before and after

`docs/rows/flow3/before/dscr-*` against `docs/rows/flow3/after/dscr-*` (`node scripts/flow3-shoot.mjs dscr start books result` after a build; light, 390 and 1440 px, whole page).

## The project report (09-12-2026, the second tool)

Rahul: "yes, go ahead and build it" (the report's STEP1 demo, 12 steps; 13 with PMEGP).

- **The walk is the demo's** (`site/src/report/steps.ts`): The project, What it does, Who borrows, A scheme, PMEGP (only when chosen), The cost, The loan, Security (gone under Mudra, which needs none), Working capital, What you sell, Running costs, In your words, then Your report. Each step asks one thing with its line of why, then its boxes; the extras of a step sit closed under one head ("Also here: … See them").
- **The case rail on the right from 1024 px**, the same `worked/CaseRail.tsx` as the DSCR: every step by name, the one in hand marked, done ones ticked, what each still needs; on a phone the slim bar (step, name, count left) opens it as a sheet.
- **The answer only at the end** ("Your report"): the paper beside the questions is gone; "See the report" under the boxes opens it in a dialog for a look on the way.
- **Continue lists the empty boxes first** (`Empties`, now shared with the DSCR in `worked/go.tsx`), a tap to each; a second press, "Carry on anyway", moves on. Back keeps every answer.
- The guarantee fee is asked on the loan step under Mudra (no Security step there), on Security otherwise; running costs have their own step (`model.ts`, `to: 'running'`).

Checks: the site check's report-1 to report-11 walk the steps (`repTo` and `repWalk` tap the rail's head and wait for the step), 0 findings in the design checks; the 13 report test files pass.

Before and after: `docs/rows/flow3/before/report-*` against `docs/rows/flow3/after/report-*` (`node scripts/flow3-shoot.mjs report partly result`).

## Left for the next rows

The estimate, the CMA (eight steps), the projections and the schedule, each from its demo, one a row.
