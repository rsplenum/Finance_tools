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
- ~~An expansion's losses carried in, asked on the project report (today: none taken, said as an assumption).~~ Done 13-12-2026, below.
- ~~The CMA's audited years' losses carried into the years ahead (today only the estimate's loss is set off in the projection).~~ Done 13-12-2026, below.

- **Not TAX1's, seen on the way (for TWIN2):** the DSCR levers (`site/src/dscr/levers.ts` `targetRows`) test the plain average, not the average without a last part year (D-POL-25), so on case A with a loss they say "meets 1.50" where the page says 1.35 without 2029-30. No page shows the levers' bars today (`dscrLevelsOf` and `dscrViableOf` are used in no page).

## For Rahul
1. **The sections.** The 2025 Act's were read in the Bill as passed by the Lok Sabha (PRS's copy), not the gazetted Act; the 1961 Act's were not read at an official source this session. Please confirm both, or say where to read them.
2. **Presumptive income** (44AD, 44ADA; s. 58 of the 2025 Act): the tools do not model it and say so. Whether a loss carried in is set off against it is argued both ways (TAX1b, below).
3. **The concessional regimes** (115BAA/115BAC; s. 200 and 202) deny some losses; the losses these tools make come from ordinary costs and depreciation, which the regimes allow, and an entered loss is taken as allowed.
4. ~~**The CMA** treats other income as business income for the set-off.~~ Fixed in TAX1b: a business loss is set off only against the profit less other income.
5. **The CMA's old proportional tax was kinder** to a plan with more sales (₹31,235 where the law gives ₹57,000 in case M-down).
6. **A company's loss** assumes no change of more than 49% in its shareholding (s. 119(3), s. 79).
7. **The `lossesBefore` row** shows on every DSCR plan that pays tax: it errs low, but it is one more line to read.
8. **"Not counted"** is a user choice; by law the unabsorbed depreciation would still carry even when a return is late (s. 80 covers the business loss only).

# TAX1b: the independent review's fixes

The row: S, money, worked in its own lane on Rahul's standing word (28-11-2026) through the orchestrator. Branch `tax1b-fixes`. `setOffLosses`, `lossesCheck` and `taxOn` keep their shape: one optional field, `other`, added to a year.

## What was built
1. **A business loss is never set off against other income.** The CMA's years carry other income (interest, rent), and TAX1 set a business loss against the whole profit before tax. A year now takes `other`, and the business loss brought forward takes only from the profit less it (`forBusiness` in `engine/tax.ts` `setOffLosses`); the unabsorbed depreciation still takes from all of it. `lossesCheck` (`engine/dscr-check.ts`) works it again from running totals. The CMA's years ahead (`engine/cma-ahead.ts`) and its plan (`engine/cma-plan.ts`) pass the year's other income. The DSCR and the project report have no other-income field, so nothing changed there.
2. **The `losses` assumption says two more things**, a line each (`engine/data/defaults.json`, and the CMA's `ahead` rule in `engine/data/cma.json`): a closely held company's loss lapses when 51% of its votes change hands (s. 119(3); the 1961 Act's s. 79); a business on presumptive income is not worked here. `engine/data/tax.json` `losses` says the same, with the law it rests on.
3. **Presumptive income** stays under For Rahul, argued both ways (below).
4. **A loss from each of several years.** More options on the DSCR asks one business loss and its year, then "Add a loss from another year", up to 8 rows, each with its year, and "Remove loss N" for the last (`site/src/dscr/Calculator.tsx` `LossesFields`, `model.ts` `lossRowsOf`). A row with an amount and no year is counted in "to fill" and flagged where it is.
5. **The highest rate the plan may take** is now the old regime's, 42.744% (30% × 1.37 × 1.04, `TAX.highest`, sure "review"); 39% held only for the new regime.
6. **The dead start-of-year lapse** in `setOffLosses` is gone; a loss still lapses at the end of its eighth year.
7. **Projections** (`engine/projections.ts`) are PROJ1b's (#295) and untouched here; see Left for later.
8. **The other income is a stated assumption** (the orchestrator's review of #298, fix 1, rule 14): the CMA takes none of its "Other income" as the business's, so no business loss is set off against it. It errs low (scrap sold or export incentives are business receipts) and now says so on the page and the paper with the others (`otherIncome` in `engine/data/cma.json` `ahead`; `tests/cma-ahead.test.ts`, `tests/cma-document.test.ts`).
9. **The highest rate's source is named** (fix 2): Part III of the First Schedule to the Finance Act, 2026, Paragraph F, Table 1, Sl. No. 1, the band above Rs. 5 crore. It is not read yet: the owner's copy of the Bill was read only up to Rs. 5 crore, and the Income Tax Department's rate pages answered 403 here on 28-11-2026. It stays sure "review" (`engine/data/tax.json` `highest`).

## Checked, by hand and a second way
- **The review's case**: 5,00,000 of business loss from 2025-26; profit before tax 6,00,000 of which 2,00,000 is interest received. Set off 4,00,000, taxed 2,00,000, carried 1,00,000 (TAX1 set off all 5,00,000 and taxed 1,00,000). With 1,50,000 of unabsorbed depreciation beside it: the depreciation takes 1,50,000 of the 2,00,000 left, taxed 50,000. A year whose profit (50,000) is under its other income (1,00,000): no business loss set off, depreciation 50,000. `lossesCheck` agrees in all three (`tests/tax-losses.test.ts`).
- **CMA case M-other** (`tests/cma-ahead.test.ts`, new): the estimate loses 2,80,000 (depreciation 1,80,000, business 1,00,000); the projection makes 4,90,000 with 2,60,000 of it other income, so its business profit is 2,30,000 less the interest. Worked: business 0 set off, depreciation 1,80,000, taxed 1,78,000, carried 1,00,000; tax 44,500 at the books' 25%. The plan's lever of 10% more sales: tax 77,500.
- **Case A with two years' losses** (`tests/tax-losses.test.ts`): 4,00,000 from 2018-19 and 2,00,000 from 2024-25. 2026-27 sets off 1,59,000 of the older and lapses its 2,41,000 at the year's end; 2027-28 sets off the 2,00,000 and is taxed on 2,68,000: tax 67,000, 50,000 less than without it. Average 1.5115; lowest 2027-28, 6,33,000 against 5,02,000 = 1.2610 (1.1614 without the loss; the 50,000 of tax it saves is the difference).
- **The page**, walked at 390 and 1440 px, light and dark: one, two and eight rows; a row with no year; add, remove and a reload keep each row. No overflow, no page error.

## What moved (old → new)
| Where | Figure | Before | After |
|---|---|---|---|
| CMA, the highest rate (`tests/cma-ahead.test.ts`) | the plan's tax at the cap | 88,920 (39%) | 97,457 (42.744%) |
| CMA, case M-other | projection tax; the plan's +10% sales | 19,500; 56,250 | 44,500; 77,500 |
| Every DSCR and report case | | | unchanged (no other income) |

## Left for later
- **Projections** (point 7): once PROJ1b (#295) merges, `/projections/` must pass each year's other income to `setOffLosses` and `lossesCheck` (`other: f.otherIncome`), as `engine/cma-ahead.ts` does. #295 was still open when this row closed.
- ~~The project report's expansion still asks no loss carried in (TAX1's left-for-later stands).~~ Done 13-12-2026, below.

## For Rahul (TAX1b)
1. **Presumptive income against a loss carried in.** Section 44AD(1) (s. 58 of the 2025 Act) overrides only ss. 28 to 43C, and s. 72 sits outside them, so one reading sets a business loss carried in off against the presumptive income; the other reads the deemed income as final, with nothing set off. 44AD(2) deems ss. 30 to 38 given full effect, so no depreciation is left unabsorbed from or into such a year. The tools model neither and say so. Which reading should they take, if they ever model it?
2. **The old regime's highest rate**, 42.744%, is from public summaries of the Finance Act's rates, not the Act itself (`engine/data/tax.json` `highest`, sure "review"). Please confirm it, or send Part III of the First Schedule of the Finance Act, 2026 (Paragraph F, Table 1, Sl. No. 1, above Rs. 5 crore): your Bill copy's pages 128 to 134 may already hold it.
3. **A company's change of hands** (s. 119(3), s. 79) is said, not asked: the line tells a borrower to leave the loss out if 51% of the votes changed. Asking it would add a question under More options.

# TAX1c: the review's two points left (not blocking)

From the orchestrator's money review of #298 (28-11-2026). S, money; its own session and branch.

1. **An outside worked example (rule 15).** The three cases TAX1b added (the review's case, M-other, case A with two years' losses) are model-worked. Add one public worked example with income from other sources beside a business loss carried in, such as an ICAI illustration of s. 72, with its source, and test `setOffLosses` and `lossesCheck` against its figures.
2. **The DSCR and the project report set a business loss against the whole profit** (`engine/dscr.ts:410`, `setOffLosses` with no `other`; the report comes through `planStatement`). They take the whole profit before tax as the business's, so any interest or rent inside the profit typed (or an "extra income from the new asset" that is rent, as on a property let out) has a brought-forward business loss set off against it: kinder than the law, and not stated. The fix: pass the year's non-business income as `other` (rent is house property, never business), or at least state it as an assumption beside `losses` in `engine/data/defaults.json`. Work it by hand first: a case whose rent covers the loss.

# TAX1's leftovers and TAX1c (13-12-2026)

Rahul's word, 13-12-2026, through the parent session. Branch `tax1-leftovers`. Both of TAX1's leftovers built, and both of TAX1c's points.

## What was built
1. **An expansion's losses carried in, on the project report** (pro only, under More options, rule 17): the business losses still carried with the year each arose, and the unabsorbed depreciation, asked only when sales come from an expansion. They go to the DSCR's plan on the first year (`ReportInput.lossesBefore`) and are set off as the years' own are (D-POL-28). A new unit has no loss from before it: any typed is not taken. Once typed, the stated assumption "none carried in" is dropped.
2. **The CMA's losses carried into the years ahead.** They come from the latest return, typed under Professional (figures step, "Losses your latest return carries forward"), never from the books: the books' loss is not the return's (it is after book depreciation, before disallowances). `CmaInput.lossesBefore` goes to the estimate's year in `cma-ahead.ts` and to the plan's re-tax in `cma-plan.ts`; a row with no year is asked by `cmaNeeds` too, so a CMA typed in full never drops it as nil (the review's MUST 2).
3. **One box for both, and the DSCR's** (`site/src/Losses.tsx`, `site/src/losses-in.ts`): the DSCR's losses box became the shared one, so the three tools ask alike.
4. **TAX1c point 2: rent or interest inside the profit.** The DSCR asks, once a business loss is typed, how much of the profit a year is rent or interest (`ProjectionYear.nonBusiness`). The report does not: its profit is sales less costs and holds no rent or interest (the review's MUST 1; the box was there at first and taxed income the report never counts). A business loss is set off only against the rest; unabsorbed depreciation against all of it (s. 112(3), the 1961 Act's s. 72(1)). Left blank, the whole profit is the business's, as before, and the `losses` assumption now says so (`engine/data/defaults.json`). `lossesCheck` reads the same figure, so both computations keep agreeing.

## Checked, by hand and a second way
- **TAX1c point 1, the outside example: ICAI's Mr. F** (Intermediate Paper 3, Taxation, ch. 5, 1961 Act edition for May 2026, Test Your Knowledge Q1, pages 5.29 and 5.31; quoted in `tests/tax-losses.test.ts`): a business loss of 45,000 from six years before, set off against the business's 1,57,000 alone; house property 1,25,000, a short-term gain of 56,000 and dividends of 80,000 left whole; gross total income 3,73,000, ICAI's figure, by `setOffLosses` and `lossesCheck` alike. A model-worked variant with a 2,00,000 loss: set off 1,57,000, taxed 2,61,000, carried 43,000. None of the chapter's five Illustrations has a loss carried in beside other income, so a practice question with its printed answer is used.
- **Case E-loss and E-lapse** (`tests/report-losses.test.ts`, on case E of `tests/expansion.test.ts`): 5,00,000 from 2023-24 and 2,00,000 of depreciation: taxed 5,62,610.68, tax 1,75,534.53, DSCR 2.7171 (2.3575 without). 15,00,000 from 2018-19, in its eighth year: takes the whole 12,62,610.68, lapses 2,37,389.32, DSCR 3.0062. Each worked by hand in the test's comment and run again by `lossesCheck`.
- **CMA case M-in** (`tests/cma-ahead.test.ts`): 15 L from 2018-19, 10 L from 2020-21 and 3 L of depreciation on case M. Worked by hand in the test: the estimate's tax nil, the projection's 1,06,250; 6,45,000 of tax saved over the two years; the older loss lapses after 2026-27. The plan's re-tax: 2,97,500 less than case M's.
- **Case A-rent** (`tests/tax-losses.test.ts`): case A with 6,00,000 from 2024-25 and 1,00,000 of rent a year inside the profit: the loss takes 5,41,000 and 1,73,000, never the rent; tax 25,000 in each of the two years the rent alone is taxed; average 1.5515, lowest 1.2463 in 2026-27.
- The rest of the cases, DSCR, report, CMA, projections: unchanged (no loss typed, or no rent).

## What moved (old → new)
| Where | Figure | Before | After |
|---|---|---|---|
| Every DSCR, report and CMA case with no loss typed | | | unchanged |
| CMA, the `ahead` rule's words | a loss from the audited years | "not carried in" | carried as the latest return carries it, typed under Professional |

## For Rahul (TAX1's leftovers, TAX1c)
1. **Rent's 30% standard deduction** (house property, s. 24(a) of the 1961 Act) is not worked: rent typed inside the profit is taxed as typed. It is a new rule and needs its own dated source in `engine/data/`; until then the tax on rent errs high (careful side).
2. **The CMA's losses come from the return, not the books** (choice taken on your standing word): the books cannot say which part of a loss is depreciation, or what was disallowed. Overrule if you want the books' loss offered as a start.
3. **The rent box is one figure a year, the same every year** (choice taken), on the DSCR only: enough for a property let out at a steady rent; a year-by-year rent would be a list under More options.
4. **The years between the last return and the first sales** (the review's note, row TAX1d): the report and the DSCR set the losses typed off from the first year of sales, but the business also earns in the years between its last return and then, which would absorb part of them first. Kinder than the law where those years make a profit. TAX1d: ask the losses as carried into the first year of sales, in so many words, or model the years between.
