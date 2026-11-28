# FLOW1: early choices decide what comes later

Rahul's review of 28-11-2026 (ledger: `docs/REVIEW-LEDGER.md`, DSCR D-10). Size L, effort xhigh. Branch `flow1`.

## The rule, for every lane (ELIG2, TIERS and the rest)

**An early choice decides what comes later.** When a user picks how their case is (a new business, no books, no
loan running, a proprietor), every later question, check, optional field, stated assumption, hint and paper line that
cannot apply to that case is gone: not shown, not counted, not printed. A figure typed before the choice changed stays
in the saved answers (choosing back brings it back) but never counts while the choice stands.

How to build it, in any tool:

1. Write the tool's **choice map**: each early choice and every later item it rules out, by name, in one file next to
   the model (the DSCR's is `site/src/dscr/choices.ts`).
2. The page hides what `ruledOut(state)` names; the model reads `fitted(state)`, which takes the ruled-out figures
   away, so nothing stale is counted or printed.
3. A test walks every choice with every ruled-out item typed in first, and fails any item still offered, counted or
   printed (`tests/flow-choices.test.ts`); the site check walks the same case on the page.
4. A stated assumption whose reason differs for that case gives the case its own reason (`new` on the assumption in
   `engine/data/defaults.json`): a new business is never told "the business is running".

Why the first fix did not hold (D-UX-384, REV7): it split only the walk of questions (`walkOf`). The bank's other
checks, the options, the assumptions, the hints and the papers each read the answers on their own, so each kept
asking. One map, read by all of them, is the fix of the class.

## The other three points, as a class

- **Every "if things go worse" has a way back.** Once anything is typed in the checks, the block always shows
  "Change these checks" and "Clear them all" (back to the stated defaults); each opened check has "Clear this check".
  A blank is never a figure: cleared, the lines wait for the sales again.
- **A stress far below 1.00 says why, in one line** from the engine (`stressRoom` in `engine/lender.ts`): the year's
  profit before interest, depreciation and tax as a share of sales, and the share the stress takes. Rahul's 1.65 to
  0.04 is right for a thin margin: worked a second way below.
- **A word said in every row is said once, in a header the rows line up under**, at 390 and 1440 px, on the page and
  the papers.

### Rahul's screenshot, worked a second way

As they stand: average 2.30. Price 5% lower: 1.17. Costs 10% higher: 0.06 (lowest 0.04). Cash available is profit
before interest, depreciation and tax (P) less tax. With sales S, service D a year and tax t = 31.2%:

- Price 5% lower takes 0.05 S, less its tax: 0.05 S × 0.688 = (2.30 − 1.17) D, so S ≈ 32.8 D.
- Costs 10% higher take 0.1 (S − P), and the year makes a loss, so no tax: P − 0.1 (S − P) = 0.06 D, so P ≈ 3.04 D.
- P ÷ S ≈ 9.3%: the costs line takes 10% × (1 − 0.093) ≈ 9.1% of sales, nearly all of the 9.3%. A DSCR near nil is
  the arithmetic, not a bug. The page now says so in one line.

The engine's own second computation (`stressCheck` in `engine/lender-check.ts`) already withholds any stress line it
does not match; `tests/flow-choices.test.ts` adds a case worked by hand (case A on 60 L of sales: 8.3% margin, costs
take 9.2%).

## The choice maps

### DSCR (done in this row)

| Early choice | Rules out |
|---|---|
| The latest figures: **a new business, no audited accounts yet** | The last audited year among the bank's other checks, and on the papers; working capital from the last balance sheet (the cash check builds it from nothing in the first year); past years from the books; losses carried in from earlier years and their stated assumption; the largest loan on the last audited years; "the business is running" in the first year's assumption |
| The latest figures: **an audited year** | The plan's questions (REV7's walk, unchanged) |
| Who borrows: a proprietor, a firm, a company | Already read by the tax (a proprietor's slabs); nothing else to rule out found |

Left for later in the DSCR: with books typed, the last audited year's check still asks four of its five figures the
books hold (profit, depreciation, interest, tax). Fill them from the books and ask only the sales.

### Project report, projections, CMA, estimate, TAX1's loss questions

Swept in this row after the DSCR; each map lands here as it is built.

## For Rahul

Nothing to decide yet.
