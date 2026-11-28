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
- **Tests** (rule 15): `tests/projections.test.ts` with fictional cases P (audited, meets every benchmark, limit ₹34,12,993 for 2027-28) and Q (two years, misses the current ratio and TOL/TNW; ₹6,53,375 of capital meets both, worked by hand in closed form; limit ₹48,40,000), the balance sheet balancing every year, and a miss with its fix. `tests/projections-document.test.ts`: the papers carry no figure the page did not show, the same words in all three, the CMA round trip.
- **Page** `/projections/` (`site/src/projections/`): the books grid, or read from a statement; the two questions; the limit with its bars, every benchmark with its reading, Make it work, the changes in use with Undo; then every ratio year by year (`RatioYears`), the funds chart, and "See every statement" (the CMA's forms, year by year). The rules listed under How. "Make the CMA from these" carries the books and the years ahead into `/cma/`; "Use the books from your CMA" brings a CMA's books back.
- **Papers**: a summary page (the limit, every benchmark Meets or Falls short, the changes used, Form I, signed), then the profit and loss and balance sheet, the working capital and the ratios with the rules.
- **Site check**: the field count (3), case P's limit and balance, case Q's miss, the fix used, the PDF's first page, the layout at 390 and 1440 px. The load measure counts 28 as the page opens (the books' 25 lines and the three questions), as the CMA's 28.

## For Rahul

1. **Where it lives**: linked from the site map only. Should it join the top bar and the home's tools (D-BIZ-32's six), and should the CMA page link to it?
2. **"This year or last 2 years"** was read as: audited, the last audited year; not audited, the last two years' books. Right?
3. **Levels**: a renewal's by default, a fresh or enhanced limit's under More options. Every level is yours and unverified (`ratios.json`).
4. **Current ratio**: 1.10 here; Tandon's second method implies 1.33. Same question as RATIOS 2.
5. **TOL/TNW** reads net worth (capital and reserves), not tangible net worth after intangibles, as the CMA does.
6. **Bank borrowing** is held at last year's figure and cash takes the rest. Should surplus cash repay the cash credit instead? It changes the current ratio and the limit used.
7. **The answer** is the first projected year's limit (2027-28 when the books end in 2025-26). Or the estimate year's?
8. **Tax by who pays it** sits under More options, so the three questions hold; by default tax is last year's share of profit.
9. **Make it work's order** (capital, drawings, bank borrowing, debtor days, stock days) is ours. Your order?
10. **No first-screen example**: every tool opens empty (EMPTY1), so the page has no example picture.

## Left

- The top bar and the home, on Rahul's word (1).
- A new term loan or asset purchase in the years ahead: today a stated rule says none.
- The CMA's TWIN2 work (one Make it work part) should take this page's list too (`docs/TWINS.md`).
