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

### Project report (`site/src/report/choices.ts`, walked in `tests/flow-report.test.ts`)

| Early choice | Rules out |
|---|---|
| Sales by **an expansion** (a running business adds a line) | PMEGP among the schemes (it finances new units only, report.json); a PMEGP already chosen is set aside with a note at the sales choice, and choosing a new unit brings it back. Its assumptions say its own case: the holiday's interest paid from the business's own earnings, the new line's first years of sales |
| The scheme: **PMEGP** | A capital subsidy of its own: the margin money is the subsidy |
| The scheme: **Mudra** | Collateral, its value and the way to type it, on the page and the paper; whether a Tarun loan was repaid, printed only where Mudra asks it |
| What backs the loan (simple mode): **CGTMSE or nothing** | Collateral and its value |
| **No holiday** (a moratorium of 0) | Interest in the holiday, paid or added, and its stated assumption |
| Working capital: **no limit** | A limit and rate typed earlier; "the limit fully used"; the bank's share, the turnover method and the limit applied for in the working-capital table; the working-capital method among the rules used |
| Working capital: **worked out by the engine** | A limit typed earlier |
| The engine's own years | The loss set-off's assumption with no loss year; the losses carried in with no year paying tax |

Also: simple mode's "Blank: the term loan's rate" shows only in simple mode, where it is true.

### Estimate (`site/src/estimate/choices.ts`, walked in `tests/flow-estimate.test.ts`)

| Early choice | Rules out |
|---|---|
| **The kitchen or the bathrooms on their own** | Other rooms' size words, typed sizes and own levels; the extras (pooja room, study, utility, store); the balcony taken out; the bar of shares; the whole home's rooms and doors in the assumptions; other rooms in the below-Code check; the typed-sizes note |
| **The kitchen on its own** | Also the bathrooms (their number and attachment) and the Bathrooms assumption |
| **The painting on its own** | Electrical points. The rooms still count, and bathrooms and openings stay: paint covers the walls above the tiles, and openings come off the wall area |
| **A renovation**, whole or a part | The plot and the sewer; the floors |
| **A new house or an extension** | Flat or house |

Checked a second way: the kitchen of the 2BHK of 850 sq ft in Pune at Standard is ₹3,11,526.51 with or without the whole home's answers typed first (the hand sum is in the test, which also shows those answers moved the figure before this fix). Kept: "flat or house" for a part, which its names and drawing read (no rate does).

### CMA (`site/src/cma/choices.ts`, walked in `tests/flow-cma.test.ts`)

| Early choice | Rules out |
|---|---|
| **No audited books yet** | The audited years' figures (not asked, read or counted); the years ahead the books pencilled in (the borrower's own figures kept) and the rules they were carried on; the limit today; the reading by the books (the limit, what it needs, the flags) and its papers; "three audited years" as assumed, replaced by the case's own reason with its source |
| Any way: **no year ahead makes a loss** | The rule on a year's loss, and the other income it is never set off against (main's TAX1b), on the page and the papers |
| Any way: **no term loan** | The DSCR and FACR from the verdict's count: each row says why it is not counted, and the verdict never says "not read yet" for them |

Left for later in the CMA: in the Professional mode, books typed while "No audited books yet" is chosen are still read (the engine needs all five years there); a ratio not counted still draws an empty grey bar with its reason (shared `Board.tsx`).

### Projections (`site/src/projections/choices.ts`, walked in `tests/flow-cma.test.ts`)

| Early choice | Rules out |
|---|---|
| **Last year's books audited** | The year before's books: not asked, not counted, and not carried to the CMA the page fills; kept in the saved answers, so choosing back brings them back |
| **No drawings**, or **no bank borrowing** | That change, as a fix or as "not enough alone" |
| **No term loan** | The DSCR and FACR read "Not counted" with their reason, on the page and the papers, outside the verdict's count |

Also: the profit line reads "Net profit, after tax", which is what the engine works out (case P: 14,60,000 before tax less 3,65,000 tax is 10,95,000).

### TAX1's loss questions

- The DSCR: a new business is never asked for losses carried in (its map above); "none carried in" is listed only while some year pays tax; a loss set off is listed only when a year makes one; and "No, tax each year on its own profit", once chosen, is said on the paper among the figures as entered wherever a year makes a loss, never left unsaid (`tests/flow-words.test.ts`).
- The project report: the same two assumptions only where the engine's years can use them (the table above).
- The CMA: the rule on a year's loss only where a year ahead makes one (the table above).
- Kept: the DSCR's box for losses carried in stays, closed, while no year pays tax: hiding it as the figures change would move the page under the user's hand (smooth-flow 1).

### A word every row repeats, said once (point 4, across the tools)

| Where | Was | Now |
|---|---|---|
| The DSCR's schedule (page) | Balance, Repaid, Interest on every year's row | One header, Year, Repaid, Interest, Balance at end, the figures lined up under it at 390 and 1440 px |
| The DSCR's year by year (page and paper) | "pro forma · actual 1.91" and "projected" on every row | "Pro forma" and "Projected" once each, above their years; the actual in brackets beside its year; a screen reader still hears every row whole |
| The Word and Excel chart | "DSCR" before every year's ratio | The ratio alone beside its year |
| The year strip (DSCR, report, CMA) | Each tile's kind | Named where its run starts; the others say it to a screen reader only |
| The repayment schedule's paper | "Year 1", "Month 1" in each row | The number alone under the "Year" or "Month" header |
| The report's break-even chart | "break-even, share of sales" beside every year | Said once in the chart's unit |
| The report's phone year table | Each column's name in each row | Once, in its header |
| The CMA's funding chart, "Years:" and the sales rail | Each figure's name beside it | One header; each kind named once |
| The projections' checks | Each check's name repeated | One header |

Walked by `tests/flow-words.test.ts`, `tests/schedule-document.test.ts`, `tests/report-paper.test.ts`, and the site check's DSCR7 walk (the year by year's two headers, no row saying either again).

Left for later, all tools: the site check walks the new business on the DSCR page only; the report's, the estimate's and the CMA's maps are walked by their tests, not yet on the page.

## Left for later

Each in its section above: the DSCR's last audited year, filled from the books with only its sales asked; the CMA's Professional mode, which still reads books typed under "No audited books yet", and a ratio not counted that still draws an empty grey bar; the site check walking the report's, the estimate's and the CMA's maps on the page, as it walks the DSCR's.

## Next steps: the tools still to map (after this row merges)

The orchestrator's word of 28-11-2026, 07:26 UTC: this row lands with what is built (the DSCR, the project report, the
estimate, and the CMA's and the projections' maps, already built and walked by their tests), and the rest follows here,
one row each, the same four steps as "The rule, for every lane" above. Each item below is a candidate to check on the
page first: the map lists only what the page truly still offers.

### Projections: one map, not two

Main's PROJ1b (merged into this row) built its own early-choice pruning: `choicesOf` and `rulesFor` in
`site/src/projections/model.ts` (the books' kind, who runs the business, a term loan owed, bank borrowing, worded in
`projections.json` `cases`, walked by `tests/projections-prune.test.ts`). FLOW1's `site/src/projections/choices.ts` rules
out the year before's books under "audited", and the levers and ratios with nothing to act on. Both run and both tests
pass. Next: fold them into one file, `choices.ts`, read by the page, the model and the papers, and one test.

### Project report: the level chosen

Main's TIERS (merged into this row) rules out by the level chosen (Basic, Advanced, Professional): the chapters a level
does not print are not asked to confirm, and the ratio table leaves the page's paper as it leaves the files (its list in
`docs/rows/TIERS.md`). Next: add the level as an early choice in `site/src/report/choices.ts`, so one map holds it.

### Loan eligibility (`site/src/eligibility/`, `engine/eligibility.ts`)

Already right: the retirement age shows only with a salary, the municipal taxes only with rent, and whether you live in a
home you own only with future rent. Still to check and map:

| Early choice | Rules out (to check) |
|---|---|
| The loan: **a vehicle or personal loan** | "The property is under construction" under More options (offered today for every loan), with its months to possession and interest; future rent from the home bought |
| The loan: **a loan against property** | "The property is under construction" (to check with Rahul: a plot loan or a top-up may be under construction) |
| **No running EMIs** (0 or blank) | "Loans that end" under More options (offered today with none running) |
| An income: **cash** | Its amount, which counts nothing: say so at the choice, never only after the answer |

### The repayment schedule (`site/src/schedule/`, `engine/schedule.ts`)

Already right: each way of repaying reads only its own field (the step, the balloon, the shares, the tiers, the runs;
`inputOf` in `model.ts`), the holiday's interest is asked only with a holiday, "interest each month" only where
instalments fall less often, and "sooner or smaller" only with a prepayment. Still to do:

| Early choice | Rules out |
|---|---|
| **No holiday** (0, after one was typed) | The holiday's interest, paid or added: hidden on the page but still read by `inputOf` (`f.holidayInterest`); it moves no figure with no holiday, so check whether the papers print it, and take it away in a `fitted` as the other tools do |
| Any choice | A test walking each way with the other ways' fields typed first, as `tests/flow-choices.test.ts` does |

### The CMA and the DSCR: left from this row

The items under "Left for later" above: the DSCR's last audited year filled from the books; the CMA's Professional mode
reading books typed under "No audited books yet", and the empty grey bar of a ratio not counted; the site check walking
the report's, the estimate's and the CMA's maps on the page.

## For Rahul

Nothing to decide; two wordings to glance at when you next open the CMA:

- The profit line now reads **"Net profit, after tax"**, which is what the engine works out.
- With **"No audited books yet"**, the first assumption reads: "Your own share is taken at the least a lender asks, 5% of sales …". Say if a lender you know asks differently.
