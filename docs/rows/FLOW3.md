# FLOW3: each tool in steps (the DSCR, the project report, the estimate)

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

## The estimate (09-12-2026, the third tool)

Rahul: "Build row FLOW3 of docs/TODO.md, the estimate next: its walk from its STEP1 demo, the case rail on the right from 1024 px, the answer at the end (D-UX-433)."

- **The walk is the demo's six steps** (`site/src/estimate/Worked.tsx`, `HEADS`): The work, Where, The home, The finish, Your rooms, then Your estimate. Each asks one thing as a person would ("Where is the home?", "Rates differ city to city.") with its boxes under it; the extras of a step stay closed under one head. Where is its own step now, the city as tiles (`fld-city-*`, "Another place" for the six cities' average), no longer a select.
- **The case rail on the right from 1024 px**, the shared `worked/CaseRail.tsx`: each step ticked or still needing, each answer read back; the rooms read back as the plan has them. On a phone the slim bar opens it as a sheet. An entry whose label repeats its head is said once (`worked/Rail.tsx`, shared: every tool gains it).
- **The answer only at the end** ("See your estimate" on the rooms step): the Desk's answer column waits for the last step; the six questions above it, the ledger and the papers come after.
- **Your rooms in Simple**: a short row a room (its name, its area, a × to take it out) under one cue line ("Tap × to take out a room you do not have. Undo brings it back."), the plan drawn above; Add room below. Professional keeps its full list.
- **Continue lists the empty boxes first** (`Empties` from `worked/go.tsx`), a tap to each; the second press carries on. Back keeps every answer.

Checks: the estimate's site check (22 checks, 0 findings; city by tile, the rooms reached through the rail on a phone with `tapHead`), the design checks and the wizard checks updated for the tiles; the 7-field ceiling and the six "still needed" chips hold.

Before and after: `docs/rows/flow3/before/estimate-*` against `docs/rows/flow3/after/estimate-*` (partly filled and the result, 390 and 1440 px).

## The CMA (12-12-2026, the fourth tool)

Rahul: "for the next tool left: the CMA (its books in eight steps by the accounts' own sections, the case rail on the right, D-UX-433)".

- **The books in eight steps by the accounts' own sections** (`BOOK_STEPS` in `site/src/cma/heads.ts`): Sales, Running costs, Interest, depreciation and tax, The owners' money, Borrowings, Owed to others, Fixed assets, Stock, debtors and cash. Each of the 25 heads sits in exactly one step (`tests/cma-steps.test.ts`). The 25-box grid is gone.
- **The walk**: Your figures, The statement (only when reading one), the eight book steps, Sales next year, Limit today, Your CMA: 12 steps typed, 13 read. With no books it stays three (figures, sales, the CMA): the choice map already rules out today's limit there, so the demo's fourth step does not show.
- **Each book step is a ledger** (`BookLedger` in `Front.tsx`): the heads down the side, a box an audited year, the year said once over its column; the engine's subtotal closes the step it completes (gross profit after the costs, net profit after interest and tax, all it owes and owns, all it has, and whether the two sides balance, year by year). The label sits beside its boxes only when the ledger's own width leaves room (a container query), else over them as on a phone.
- **Years are added and removed on any book step** (+ Add FY …, Remove FY … with Undo); Professional asks all three.
- **The case rail on the right**, each book step read back with the latest year's figures, each changed in place; earlier years counted.
- **Continue lists the empty boxes first** (`Empties`), a tap to each; the second press carries on. A head the engine refuses (intangibles, due within 12 months, a balance that does not hold) is routed to the step that asks it.

Checks: `tests/cma-steps.test.ts` (6), the CMA tests and `flow-cma` pass.

Before and after: `docs/rows/flow3/before/cma-*` against `docs/rows/flow3/after/cma-*` (partly filled, a book step and the result, 390 and 1440 px).

Review (one fresh agent): two MUSTs fixed: the Undo beside "FY … removed" now puts back that year whatever was typed since; a book figure typed before the first question is answered makes the way "typed", so its boxes are checked, read back and counted.

### Carried (SHOULD and MINOR, for a later row)

- The rail shows earlier years only as a count under Sales; an earlier year's unreadable figure is not flagged there.
- In Simple, the intangibles box shows only while the engine refuses its figure; once right it is reachable only under More options.
- In read mode, the read-from-your-statement line shows on the book steps before any file is read.
- `yearB`, `BOOKS` and ReadStatement's `asks`/`onOpen` are now unused.
- No browser test yet for remove-year and its Undo, Continue listing empty boxes, or skipping the first question.

## The projections (13-12-2026, the fifth tool)

Rahul: "Run row FLOW3, the projections (one tool, from its STEP1 demo) … Do only this one tool (the projections; the schedule is the next session)."

- **The walk is the demo's**: Books (audited yet?), Who runs it, How you give them (type them, read them from your statement, or use the books from your CMA), the CMA's eight book steps, Years ahead, then the projections. Professional adds The loans and The business where they still need something. Each step asks one thing as a person would, with its line of why under it (`P.walk` in `site/src/projections/words.ts`).
- **The books are the CMA's eight steps**, the same ledger: `BookLedger` now lives in `site/src/cma/BookLedger.tsx` and both tools draw it (`docs/twins.json`, "The books, a step a part"). The 2-year grid is gone. Net profit closes Interest and tax; what the business owns closes Stock, debtors and cash, with a note when the two sides differ.
- **With the CMA's books** the book steps drop out except those still needing a figure: not audited, the projections also need the year before, so Continue goes to Sales for it.
- **The case rail on the right from 1024 px** (the shared shell): each step ticked or still needing, each answer read back, last year's figure a head, the year before on one line under Sales. On a phone, the slim bar.
- **The answer only at the end** ("See your projections"). Back from it returns to the last question. **Continue lists the empty boxes first** (`Empties`), a tap to each; the second press carries on.
- **The two ways, under D-UX-435** (one walk, one layout; the mode parts are the shared ones from before, `ProSlot`, `MoreLine`, `useProWay`, none copied): **Simple** asks whether the books are audited, who runs it, how the books come, the books themselves and the growth expected; the year, the rates, the instalments and the business's extras are assumed, each with its reason. **Professional** walks the same steps and shows on each the assumptions that belong to it, marked Assumed and editable with Put it back: the first year on Books; the term-loan and working-capital rates and the instalment on The loans; the existing limit, a fresh limit, promoters' money, collateral and partners on The business. Those two steps show in Simple only when they still need something. No joined pages. The mode tests (MODE1b, MODE2c, MODE3c, the CMA's FLOW3) pass unchanged.
- **Fixed on the way (a class)**: a draft one tool hands another (the projections' "Make the CMA from these") was stored with its own shape, so any optional field set (who runs it, partners) failed the CMA's shape check and the CMA page threw the whole draft away. `keepDraft` now stores the receiving tool's blank shape, as `useKept` does (`tests/hand-over.test.ts`). It is the only hand-over between tools today.

Checks: the full suite (3,225), `tests/hand-over.test.ts` new, smoke (18 pages, 0 faults), twins (0 violations: the CMA's stale "Type it or Nil" place taken off).

Before and after: `docs/rows/flow3/before/projections-*` against `docs/rows/flow3/after/projections-*` (empty, Sales, partly filled, the result at 390 and 1440 px; the CMA's books at 1440).

Review (one fresh agent): one MUST fixed: picking the CMA's books no longer loses the books typed here; they come back when the reader picks another way, and picking the CMA again does not pull its books over fixes made since.

### Carried (SHOULD and MINOR, for a later row)

- An engine need that is not an empty box (the balance sheet does not balance, part due in 12 months above the term loan, a figure below nil, any of the year before's) points at Sales, not at the step that asks it, as the CMA routes them.
- The projections' ledger flags figures it cannot read but not ones below nil (the CMA passes 'below'); a stock of -5,000 passes Continue and first shows at the result.
- "See your projections" on the last question goes to the result without listing that step's empty boxes.
- With the CMA's books, a book step leaves the walk the moment its last box is filled, while the reader is on it.
- `worked/go.tsx`: the empty-box list is keyed by box id, so two needs on one box give duplicate keys.
- Once any figure is typed (the example, a client card) the way reads "Type them", though the reader never picked it.
- `CellInput` is an unused import in `cma/Front.tsx`.
- Older than this row: the result's "Answer it" link points into a hidden step and the page has no handler for it (the CMA's Front has one).
- Linked fields under D-UX-435 (a `projections-links.ts`, as the estimate, DSCR and report have) are not built; FIND3 (what the projections ask) is the row that touches them.

## The repayment schedule (13-12-2026, the sixth tool)

Rahul's guard: "Build under D-UX-435 … Simple and Professional are ONE walk with the SAME layout, one topic a step … linked fields flagged with valid values (the *-links.ts pattern) … Say in your PR what Simple asks and what Professional reveals."

- **The walk is the demo's**: How it is repaid, How much and at what rate, How long, When the instalments are paid, the kind's own fact (the step, the last payment, the shares, the tiers, the principal agreed), then the schedule. One question a step, its line of why under it. The kind is asked first because it decides what else is asked; once chosen it reads back as one card with "Change how it is repaid".
- **The case rail on the right from 1024 px** (the shared shell, the projections' parts): each step ticked or still needing, each answer read back, the count left; on a phone, the slim bar. **The answer only at the end**; Continue lists the empty boxes first (`Empties`), a tap to each.
- **Simple asks** how it is repaid, the amount and the rate, the whole tenure, the kind's own fact, and the holiday's interest only when there is a holiday. It assumes the rest from `engine/data/defaults.json`, each with its reason, read back under "What we assumed" on the answer (the shared `How` and `Ledger`): no holiday, an instalment every month, interest to the rupee with the instalment rounded up to the next rupee, and the interest due with each instalment.
- **Professional walks the same steps** and shows on each the assumptions that belong to it, marked Assumed and editable with Put it back (`ProSlot`): the holiday on How long; how often, the interest each month (where the kind pays it apart), figures to the paisa, the month drawn, lump sums and rate changes on When the instalments are paid. In Simple that step shows only when it needs something, or holds the reader's own entry (the example's "every month"), and then only that entry, Yours, with Put it back.
- **Linked fields (D-UX-435)**: `engine/schedule-links.ts` (`scheduleMisfits`, 17 hand-worked tests in `tests/schedule-links.test.ts`) finds a figure an earlier answer no longer fits: a tenure that is not a whole number of instalments after the holiday, shares or tiers that do not add up, runs longer than the loan, a last payment above the loan, a lump sum or rate change past the last instalment. Each shows on its own step with the values that fit and one tap to take the nearest ("Take 84 months"); the rail counts it as left.
- Not changed: the engine's schedule and its figures, the papers, the mode tests (MODE1b, MODE2c, MODE3c, the CMA's and the projections' walks pass unchanged).

Checks: the full suite (3,241), `tests/schedule-links.test.ts` new, smoke (18 pages, 0 faults), twins (0 violations: the schedule's "What we assumed" added as a place of the shared part), axe 0 faults in the walk at 390 and 1440 px.

Before and after: `docs/rows/flow3/before/schedule-*` against `docs/rows/flow3/after/schedule-*` (empty and a kept case at 390 and 1440 px; a tenure misfit in Professional at 1440).

Review (one fresh agent): one MUST fixed: Simple showed every Professional box on When the instalments are paid once the example filled how often; it now shows only the reader's own entries there.

### Carried (SHOULD and MINOR, for a later row)

- The empty-box list says "Not understood. Type like 25 L…" for a box that is only blank.
- A tenure that no longer fits after the frequency changes is flagged on How long, not on When the instalments are paid where the change was made.
- The engine stops at its first missing facts, so a kind's own needs (shares, tiers) are not listed until the loan is given; Continue passes their empty boxes and the count left is short.
- A tenure take can pass 600 months (`MOST.tenureMonths`), and the chip and the misfit then flag one box twice.
- `MISFIT_NEED` drops a whole lump-sum or rate-change need, hiding a second blank row.
- Focus is lost after a take.
- The rail's kind line lands on the chosen card, not the chooser.
- `scripts/film6-clip.mjs` (the film, not in CI) stalls: the page now opens on the kind step.
- `engine/data/defaults.json`'s own date was not moved for the two new assumptions, and their `value: 0` is unused.

## Left for the next rows

None: FLOW3 is done with the schedule, its last tool. The carried points above wait for their own rows.

## End of the CMA row (12-12-2026)

- Merged: PR #521, the CMA's books in eight steps by the accounts' own sections, a ledger a step, the case rail on the right.
- Carried: the five points under "Carried" above; the projections and the schedule are the next rows of FLOW3.
- For Rahul: nothing waits on you; walk the CMA at the branch preview and say if it is better.

## End of the projections row (13-12-2026)

- Merged: PR #523, the projections in steps from their demo, the CMA's eight book steps through one shared ledger, the case rail on the right; a draft handed to the CMA now opens there.
- Carried: the nine points under the projections' "Carried" above; the schedule is the last row of FLOW3.
- For Rahul: nothing waits on you; walk the projections at the branch preview and say if it is better.

## End of the schedule row (13-12-2026)

- Merged: PR #524, the repayment schedule in steps from its demo, one walk for Simple and Professional (D-UX-435), linked fields flagged with the values that fit, the case rail on the right.
- Carried: the nine points under the schedule's "Carried" above; FLOW3 is done.
- For Rahul: nothing waits on you; walk the schedule at the branch preview and say if it is better.
