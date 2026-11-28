# PROJ1: projections for a cash-credit renewal

The row: `docs/HANDOFF.md`. Rahul, 27-11-2026: "Also add another module of financial projections. We already have the engine for it. The user will provide this year or last 2 years financial in case of unaudited. In case of audited, only 1 year. And we will build the 3-year financial projections. Your user could also provide estimated sales for this year. Half year has been over, so estimated and projected for next 3 years can be provided by us by assuming nothing, asking for a growth rate and applying the growth rate across the board. This is needed for CC limit renewal by MSMEs. But we have to make sure that in projections, all benchmark ratios are met. Solvency and other ratios are also met."

## The contract

- **Who**: an MSME owner, their CA or a DSA.
- **Asked** (ceiling 3, rule 17): audited or not (one year of books, or two); this year's expected sales (optional); one growth rate. The books themselves are the input Rahul named: one column of 25 lines when audited, two when not (the CMA's own lines).
- **Given**: this year's estimate and three years ahead, as profit and loss, balance sheet and funds flow; every ratio against its benchmark; the turnover-method limit; the papers as PDF, Word and Excel.
- **Decided** (orchestrator, on Rahul's word): (a) each benchmark miss shows the smallest change that meets it, for the user to pick, and nothing bends by itself (D-POL-26); (b) growth across the board is the one stated assumption, the other lines follow rules (D-POL-27); (c) one business typed once, the CMA filled from it and back; (d) its own page, simple first, the professional view behind one visible link.

## Done, 27/28-11-2026

- **Engine** (`engine/projections.ts`, `engine/projections-fix.ts`, rules in `engine/data/projections.json`): the past years as typed, this year from the expected sales or the rate, three years at the rate. Lines that move with sales grow with them; the rest follow the books by rule (no new assets, depreciation at last year's rate, term loans repaid as the books show due, bank borrowing held, cash takes the rest, tax and drawings at last year's share). Each year is then read by the CMA's engine (`engine/cma.ts`), so every figure is worked twice by `engine/cma-check.ts`. The limit is the turnover method's for the first year ahead.
- **Make it work** (`projFixes`): capital brought in this year, a lower share of profit drawn, less bank borrowing, fewer debtor days, fewer stock days: each found at its least that meets every miss and loses none met, by bisection over the whole projection (the test works case Q's capital again in closed form). Those that cannot alone are named; collateral is read against the limit.
- **Tests** (rule 15): `tests/projections.test.ts` with fictional cases P (audited, meets every benchmark, limit then ₹34,12,993 for 2027-28) and Q (two years, misses the current ratio and TOL/TNW; then ₹6,53,375 of capital met both, worked by hand in closed form; limit ₹48,40,000); PROJ1b below moved both, the balance sheet balancing every year, and a miss with its fix. `tests/projections-document.test.ts`: the papers carry no figure the page did not show, the same words in all three, the CMA round trip.
- **Page** `/projections/` (`site/src/projections/`): the books grid, or read from a statement; the two questions; the limit with its bars, every benchmark with its reading, Make it work, the changes in use with Undo; then every ratio year by year (`RatioYears`), the funds chart, and "See every statement" (the CMA's forms, year by year). The rules listed under How. "Make the CMA from these" carries the books and the years ahead into `/cma/`; "Use the books from your CMA" brings a CMA's books back.
- **Papers**: a summary page (the limit, every benchmark Meets or Falls short, the changes used, Form I, signed), then the profit and loss and balance sheet, the working capital and the ratios with the rules.
- **Site check**: the field count (3), case P's limit and balance, case Q's miss, the fix used, the PDF's first page, the layout at 390 and 1440 px. The load measure counts 28 as the page opens (the books' 25 lines and the three questions), as the CMA's 28.

## For Rahul

1. **Where it lives**: linked from the site map only. Should it join the top bar and the home's tools (D-BIZ-32's six), and should the CMA page link to it?
2. **"This year or last 2 years"** was read as: audited, the last audited year; not audited, the last two years' books. Right?
3. **Levels**: a renewal's by default, a fresh or enhanced limit's under More options. Every level is yours and unverified (`ratios.json`).
4. **Current ratio**: 1.00 for a renewal, the level read here by default, and 1.10 for a fresh or enhanced limit; Tandon's second method implies 1.33. Same question as RATIOS 2.
5. **TOL/TNW** reads the tangible net worth: from PROJ1b, the intangible assets listed under More options come off the net worth, here and on the CMA.
6. **Bank borrowing**: from PROJ1b, held at the limit the page works out each year ahead (this year's estimate at last year's); cash takes the rest, and a need beyond the limit shows as funds to find. Should surplus cash repay the cash credit instead? It changes the current ratio.
7. **The answer** is the first projected year's limit (2027-28 when the books end in 2025-26). Or the estimate year's?
8. **Tax by who pays it**: from PROJ1b, asked on the default path (see PROJ1b below).
9. **Make it work's order** (capital, drawings, bank borrowing, debtor days, stock days) is ours. Your order?
10. **No first-screen example**: every tool opens empty (EMPTY1), so the page has no example picture.

## Left

- The top bar and the home, on Rahul's word (1).
- A new term loan or asset purchase in the years ahead: today a stated rule says none.
- The CMA's TWIN2 work (one Make it work part) should take this page's list too (`docs/TWINS.md`).

## PROJ1b: the money fixes, 28-11-2026

The orchestrator's review of PR #292 (rules 12 and 14): the years ahead now follow the money as a lender would, all on main's code.

- **Tax by who runs the business**: one question on the default path (a proprietor, a firm or LLP, a company), each year's tax through `taxOn` (`engine/tax.ts`, unchanged) on that year's profit before tax. Missing, the page asks it and shows no limit.
- **Term loans by a schedule**: each repays its due within 12 months each year until cleared, never past what is owed; a loan with none due is asked ("How the term loans are repaid"). Under More options, the rate and the monthly instalment give the real schedule (`engine/loan.ts`). Interest on the average balance, at last year's rate on last year's average (or yours).
- **Bank borrowing at the limit**: the years ahead borrow the turnover method's limit, found with its own interest; cash takes the rest, and cash below nil is funds to find, shown beside the checks with its fixes (D-UX-46), never a plug. More creditor days join Make it work when funds are short.
- **Interest on the average** for any borrowing raised in a year, stated under How (`projections.json` `interest`).
- **Smaller**: the year now running under More options (today's by default, a row under How); intangibles off the tangible net worth here and on the CMA; the drawings fix cuts only the year ahead; two unaudited years must join up (last year's opening reserves); audited books get no growth flag (they are the base, not a forecast); item 4 above corrected.
- **Losses carried forward** (TAX1, merged as #293): each year's tax is on its profit less the loss brought forward (`setOffLosses`, `engine/tax.ts`), worked again by `lossesCheck` (`engine/dscr-check.ts`) and withheld if the two differ; a flag names each year's set-off and any loss still to set off. Case P-down (a firm, ₹75 L this year): this year's loss of ₹86,250 cuts next year's tax from ₹2,01,561 to ₹1,74,778, worked by hand in Python apart from the engine.
- **The orchestrator's review of PR #295** (five points, each with a hand-worked test from `hand5.py`, a Python ledger apart from the engine):
  1. **Last year's loss is carried in** from the books, and a business loss is set off only against the business's profit, never its other income (s. 72(1), s. 112(1)); the part up to the year's depreciation, unabsorbed depreciation, against any income. The review's firm (last year's materials ₹1.48 Cr, a loss of ₹3,40,000; this year ₹3 Cr) pays tax of 0 and ₹43,368, against ₹60,840 and ₹88,608 before. A second firm with ₹6 L of other income keeps its ₹40,000 of business loss to the end (tax ₹18,051, not ₹5,571). The same lines as TAX1b's in `tax.ts` and `dscr-check.ts`, so either lane merges cleanly after the other.
  2. **This year borrows up to the limit you have now** when it is given: case P at ₹3 Cr with ₹50 L now leaves ₹76,912 to find, not ₹15,61,432.
  3. **Nil interest on a balance asks for the rate** (rule 14), the term loans' and the cash credit's alike, never 0%.
  4. **Intangibles above the net block and other non-current assets** are asked again, here and on the CMA.
  5. **The rate's basis** is stated under How: with one year's books it is read on the year's end, so where the loans fell over the year it errs high.
- **Tests** (rule 15): case P reworked by hand with the proprietor's slab tax and a term-loan schedule (`tests/projections.test.ts`, every figure against a Python working kept in the test's comment): limit ₹32,29,086 for 2027-28; case Q as a firm: ₹6,79,510 of capital meets both misses and fills the funds to find. One test each for tax 0, a term loan with no due, cash credit above the limit and 40% growth; every year balances; the CMA's intangibles in `tests/cma.test.ts`.

- **Early choices prune what follows** (Rahul, 28-11-2026, on PR #295: "Every initial choice the user makes should dictate what down the line choices he should be served with. Initial choices should eliminate irrelevant choices for the selected scenario"). Each early choice this row adds or touches, and what it rules out: none of these shows on the page (How, More options) or prints on the PDF, Word or Excel copy for that choice, and the engine does not read a box it hides. `tests/projections-prune.test.ts` walks all 24 cases (books' kind × who runs it × a term loan or none × bank borrowing or none) and asserts each item absent; the papers at each end of every choice; other income or none, for each kind of books, on the page and the papers. The wording for each choice is in `projections.json` (`cases`, `rulesCases`), read by `rulesFor` (`model.ts`) for How and the paper alike.

  | Early choice | Rules out |
  |---|---|
  | Audited (one year's books) | The year before's books (PROJ1); in How, the two years' wording: a year growing faster than last year flagged, rates read over the two years' average |
  | Not audited yet (two years) | The one year's wording: "no past growth to read your rate against", a rate read on the year's end that errs high |
  | A proprietor | The firm's flat rate and the company's section 115BAA, in How and on the papers: slab rates only |
  | A firm or LLP | Slab rates and section 115BAA: its flat rate only |
  | A company | Slab rates and the firm's flat rate: section 115BAA only |
  | No term loan owed at last year's end | The Term loans rule in How and on the papers; the term loans' rate and monthly instalment under More options (not shown, not read); "Term loans repaid" in the papers' facts; the More options line names the cash-credit rate instead; the term loans' rate is never asked, even with nil interest in the books, since nothing owed leaves nothing to charge (`ratesOf`, `engine/projections.ts`) |
  | No bank borrowing in any year typed | "Last year's bank borrowing" and "last year's rate": How says this year borrows the limit you have now, or nothing, at your rate, which is asked |
  | Bank borrowing | "No borrowing in the books to read one from" |
  | No other income in any year typed | The row "Other income, against a loss: none of it the business's" in How and on the papers |

  Kept on purpose: the working's lines (the profit and loss's term-loan interest, the balance sheet's term loans, a funds flow's "Term loans repaid" for a typed year that repaid them), nil lines too: the working is never cut (lender-documents). A blank box rules out nothing: the general rule shows until the books are typed. The comment's other two points: the projections page has no stress inputs (its fixes under Make it work each have Undo, and Undo all), and a cleared box is blank, never read as 0 (rule 14); each year-by-year table states its labels once, in its header, at 390 and 1440 px and on the three papers. The flow on main's other pages is FLOW1's.

- **Other income, stated** (the orchestrator's re-review of PR #295, comment 7234996423): a business loss brought forward is set off only against the business's profit, and all other income is taken as not the business's (`engine/tax.ts` `setOffLosses`, read from `engine/projections.ts` `lossYear`). Other income often holds business receipts, so this sets off less of the loss and errs high on tax: now a rule under How and on the papers with its reason (`projections.json` `otherIncome`), the same assumption TAX1b states on the CMA (`cma.json`). Books with no other income leave it out.

### For Rahul

1. **Answered** (Rahul, 28-11-2026, on PR #295: "Yes, the fourth question is fine"): who runs the business is a fourth question on the default path (it sets the tax), the field ceiling 3 to 4 (D-UX-397). It opens once the books' kind is chosen, so the page still opens with 28 questions, its baseline.
2. **Losses brought forward**: done with TAX1 (D-POL-28). A year's loss, in the books typed or in a year ahead, is set off against the next years' profit before tax: a business loss only against the business's profit, for eight years; depreciation not absorbed against any income, with no limit. A loss from before the books typed is not known, so none is taken: say if the page should ask for the return's loss carried forward. **The CMA still carries none in from its audited years** (`engine/cma-ahead.ts`, `cma.json`): TAX1b's area, so left as it is; the two should agree.
3. **Intangibles** come off the net worth only, not off the security for the security cover.
4. **More creditor days** go up to 180 at most (`projections.json` `levers.creditorDaysMost`): our own choice, from no source.
5. **A loan in its holiday** shows nothing due in the books, so the page asks for its instalment rather than guess.
6. **Capital cannot fill a gap** once the net working capital is above 5% of sales: the limit then falls as capital comes in. In a 40% growth case the capital fix would be ₹94,32,052; the page offers the other fixes and says capital alone does not meet it.
7. **The day levers** start from this year's days unrounded (61.7 days, not 62), so the first step is a true change.
8. **The year now running** offers today's and one either side.
9. **The bars**: the bank borrowing projected equals the limit, so its bar shows only when a fix lowers it.
10. **The budget**: M, about 100 steps; the review's five points took it to about 190. Over by most of a size: the review came after the first push, and its order was to fix and merge.

## PROJ1c: left from the re-review of PR #295 (not blocking)

From the orchestrator's re-review (comment 7234996423), each checked in the code on 28-11-2026:

1. **A term loan given only by the books' due is held flat** (`engine/projections.ts`, `f.tlDue12 = Math.min(L.tlDue12, f.termLoans)`): an EMI loan's principal repaid rises each year (about 10.5% a year at 10%), so the repayment ahead errs low and the DSCR high, the risky way for a lender. Ask for the rate and term where they are known, or step the due up by the schedule.
2. **A loan in its holiday repays from April** (`loanSchedule`, `holidayMonths: 0`): For Rahul, point 5, is still open.
3. **Intangibles not listed read as nil** (`engine/data/cma.json`, the `tnw` rule): move that value to `engine/data/defaults.json` with its reason (rule 14 names that file).
4. **The first year ahead draws the whole limit held today** (`engine/projections.ts`, the bank's borrowing): stated, and it errs low on profit (more interest).
5. **After TAX1b (#298) merges**: merge main in again (`engine/cma-ahead.ts` then sets losses off against the business's profit only, as here) and run the projections and CMA tests, so the two tools agree.
