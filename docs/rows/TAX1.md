# TAX1: a loss carried forward, in every tool

The row: L, Extra, worked in the TAX1 lane on Rahul's standing word (27-11-2026) through the orchestrator. Branch `tax1-losses`.

**Deliverable.** A year's loss now lowers the tax of the years after it, as the Income-tax Acts allow, in the DSCR, the project report and the CMA's years ahead, through one ledger in the tax engine. Each tool's year by year (page, PDF, Word and Excel) shows the loss brought forward, set off against the year's profit, the profit taxed, any loss lapsed and the loss carried forward, beside the sum and never in it.

## The law, as Rahul decided it (D-POL-28)
The brief named D-POL-26; PROJ1 took 26 and 27 on main first, so TAX1's decision is D-POL-28.
- A **business loss** is set off only against business income, for the **8 years** after the year it arose; then it lapses.
- **Unabsorbed depreciation** has no time limit.
- **Order** in a year of profit: this year's depreciation (already in its profit before tax), then the business loss brought forward (oldest first), then the unabsorbed depreciation.
- A loss year's loss is unabsorbed depreciation up to that year's depreciation, and a business loss beyond it.
- Cited by year: the **Income-tax Act, 2025** from 2026-27 (s. 112(1) and (2), s. 33(11), the order s. 112(3), the return in time s. 121, a closely held company s. 119(3), losses under the old Act carried on s. 536(2)(m) and (r)); the **1961 Act** to 2025-26 (s. 72(1) and (3), s. 32(2), s. 72(2), s. 80, s. 79). All in `engine/data/tax.json` `losses`, with source, date and `sure: "review"`.
- **Stated assumptions** (`engine/data/defaults.json`, each with its reason): every return is filed in time (`losses`); no loss comes in from before the first year unless entered under More options (`lossesBefore`, rule 17: no field added to the default path).
- **Every constitution**: a proprietor (slabs), a firm or LLP and a company alike; the ledger does not depend on who pays.

## What was built
- **The ledger**, `setOffLosses` in `engine/tax.ts`: year by year, loss by loss, with lapse and carry-in (a loss entered from longer ago than the law allows is not brought in). `notCounted` is the user's choice to set nothing off (errs low).
- **The second computation**, `lossesCheck` in `engine/dscr-check.ts`, from running totals; the DSCR's plan withholds its figures unless both agree.
- **DSCR** (`engine/dscr.ts` `plan`): tax on the profit left after set-off. More options asks for losses carried in (each business loss by its year, and the unabsorbed depreciation) or "not counted"; the assumption `lossesBefore` shows on every plan that pays tax and has none entered. The year card, the working and the papers show the loss lines (`LOSS_LINES`, Line kind `memo`).
- **Project report** (`engine/report.ts` through `planStatement`): the same ledger; the profit and loss table shows the loss lines under profit before tax as memo rows, page and papers. The assumptions add `losses`; an expansion adds `lossesBefore` (its carried-in losses are not asked yet).
- **CMA** (`engine/cma-ahead.ts`, `engine/cma-plan.ts`): the estimate's loss is set off in the projection; the plan's levers take the same loss, never a larger share of it (the tax at the projection's own rate on the profit left, where it scaled with the whole profit before).
- `docs/RULES.md` regenerated; `docs/twins.json` updated.

## Checked
- **PAPER2's much-worse case by hand, then a second way** (`tests/tax-losses.test.ts`): the report example with sales 20% lower, costs 4 points higher and the money 3 months late. 2027-28 loses 1,12,646.01, less than its depreciation of 3,60,000, so all of it is unabsorbed depreciation. 2028-29: profit before tax 2,91,801.61, taxed 1,79,155.61, tax 55,896.55; cash 7,16,107.83 against 4,58,936.17, DSCR 1.5604 (1.4838 before); the average 1.7272 (1.7119 before). The second route works the tax from the slab steps and the ledger from running totals.
- **One case per constitution** (case T, a new loan of ₹10 L at 12% repaid in 60 equal monthly principal parts): profit before tax −3,59,000, then 19,15,000, taxed 15,56,000. Tax: proprietor 1,17,936; firm 4,85,472; company 3,91,614.08; a typed 25% 3,89,000.
- **Depreciation outliving the 8 years**: an 11-year case whose business loss of 4,00,000 lapses at the end of 2034-35 while its depreciation is still set off in 2035-36 and 2036-37; the ledger agrees with `lossesCheck` every year.
- **Carried in**: a 2017-18 loss is not brought into 2026-27; a 2018-19 loss lapses after 2026-27; business loss before depreciation.
- **An independent review** (a fresh agent with the code, not this plan) worked 20,000 random ledgers against `lossesCheck` with no disagreement, and found three gaps, each fixed and tested:
  1. The lender's stress lines and promoters' loans called the check without the loss carried in, so they showed "blocked" whenever one was entered. The loss now rides on the years themselves (`planCheck`), so every reading takes it (case L with a loss of 1,00,000 from 2024-25, `tests/lender.test.ts`: costs 10% higher averages 1.0178, the business loss set off before the depreciation).
  2. The levers, the largest loan and the fewest instalments worked on the case without the loss carried in: the levers said 1.45 where the page said 1.55. `dscrCaseOf` now carries it, and while a loss still needs its year none of them is worked (`tests/tax-losses.test.ts`, case A with 6,00,000 from 2024-25: 1.5515 on both).
  3. A CMA projection whose tax was typed on the whole profit read as a rate above any the law has, so more sales could take more tax than the profit left. The plan's rate is now never above the law's highest, 39% (a proprietor's 30%, surcharge 25%, cess 4%; `TOP_RATE`): ₹88,920 where it would have taken ₹1,90,704 (`tests/cma-ahead.test.ts`).
- **No loss, no change**: the base report run is unchanged (average 2.905407, tax 2,34,558.74), and every case without a loss year keeps its figures.

## What moved (every figure, old → new)
Measured on top of main after PROJ1 and RATIOS merged (28-11-2026). The Sample Metals Balanced plan's four moves (loan 56,33,000, limit 17,00,000, 54 instalments, use 80.6%) came first on main from RATIOS's tangible net worth; TAX1 leaves them as they are.

| Where | Figure | Before | After |
|---|---|---|---|
| Report, "If things go worse", much worse | DSCR 2028-29 | 1.48 | 1.56 |
| Report case P (`tests/report.test.ts`) | 2027-28 tax; DSCR | 97,189.21; 1.2989 | 67,026.19; 1.3541 |
| Report case Q, fixed costs 15 L | lowest cash 2030-31 | −12,21,023.74 | −11,74,130.14 |
| Report, the weak case (`tests/report-page.test.ts`; 2027-28 taxed on 1,17,833.34, 22,490 less) | average DSCR; its bar | 1.26 (1.2649); 42.2 | 1.27 (1.2721); 42.4 |
| Report, as typed (`tests/work.test.ts`) | 2027-28 DSCR; cash short | 1.02; 1,75,955 | 1.05; 1,53,465 |
| DSCR, the lender's stress lines (`tests/lender.test.ts`, `tests/dscr-document.test.ts`): costs 10% higher | average | 0.99 (0.9944) | 1.00 (1.0012) |
| DSCR, the lender's stress lines, case A′: sales price 5% lower | average | 0.60 | 0.63 |
| Capacity, case S | 2027-28 and 2028-29 tax | — | 2,26,200 less |
| Capacity, the holiday closer | months | 6 → 16 | 6 → 13 |
| Solve, a 6-month holiday | the true least beside | 87 instalments, ₹31,250 less | 82 instalments, ₹83,333 less |
| DSCR verdict (a taxed plan; `tests/dscr-page.test.ts`, `scripts/site-check.mjs`) | the assumptions it rests on | 10; the site check's case A 6, a few answers 8, the quick path 9; a bar of "all questions answered" | 11; 7, 9, 10; "… on 1 assumption" (+ no loss carried in) |
| CMA years ahead | the list of what is assumed | 8 items | 9 (a year's loss) |
| CMA, new case M-down | projection tax | (67,750 on the whole profit) | 20,250; the plan's 57,000 and 32,000 |
| Report | assumptions | — | + `losses`; + `lossesBefore` for an expansion |
| Report | version code | changed with the figures | |

## Left for later
- An expansion's losses carried in, asked on the project report (today: none taken, said as an assumption).
- The CMA's audited years' losses carried into the years ahead (today only the estimate's loss is set off in the projection).

- **Not TAX1's, seen on the way (for TWIN2):** the DSCR levers (`site/src/dscr/levers.ts` `targetRows`) test the plain average, not the average without a last part year (D-POL-25), so on case A with a loss they say "meets 1.50" where the page says 1.35 without 2029-30. No page shows the levers' bars today (`dscrLevelsOf` and `dscrViableOf` are used in no page).

## For Rahul
1. **The sections.** The 2025 Act's were read in the Bill as passed by the Lok Sabha (PRS's copy), not the gazetted Act; the 1961 Act's were not read at an official source this session. Please confirm both, or say where to read them.
2. **Presumptive income** (44AD, 44ADA; s. 58 of the 2025 Act) allows no loss against it; the tools do not model it and say so.
3. **The concessional regimes** (115BAA/115BAC; s. 200 and 202) deny some losses; the losses these tools make come from ordinary costs and depreciation, which the regimes allow, and an entered loss is taken as allowed.
4. **The CMA** treats other income as business income for the set-off.
5. **The CMA's old proportional tax was kinder** to a plan with more sales (₹31,235 where the law gives ₹57,000 in case M-down).
6. **A company's loss** assumes no change of more than 49% in its shareholding (s. 119(3), s. 79).
7. **The `lossesBefore` row** shows on every DSCR plan that pays tax: it errs low, but it is one more line to read.
8. **"Not counted"** is a user choice; by law the unabsorbed depreciation would still carry even when a return is late (s. 80 covers the business loss only).
