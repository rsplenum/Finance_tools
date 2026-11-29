---
name: loan-cash-model
description: The facts a debt-service model must ask and how each loan's interest and principal must flow, for the DSCR, the project report, the CMA and anything that sizes a loan - running and new term loans, finance cost split, moratorium and interest paid or capitalised, working-capital interest growth, past audited years, the FY of the figures, stresses, and readings that must agree. Use it with money-maths-checks before touching engine/dscr*, engine/report*, engine/project.ts, engine/loan.ts, engine/viable.ts or engine/what-if.ts, and whenever one tool's loan maths is fixed, to carry the fix to the others. Built from the engine oversights Rahul caught in his DSCR and project report reviews.
---

# Loan cash model

Rahul caught these in reviews, not our tests: *"our engine would have understated the DSCR of a borrower."* The DSCR and the project report both compute a DSCR, so an oversight fixed in one is usually still in the other. Use `money-maths-checks` for how to test; this skill is what to model.

## What to ask (never assume; CLAUDE.md 14)

1. **The FY of the latest figures** (the last audited year; audits run to December). Past and projected years count from it.
2. **Finance cost in two parts:** working-capital (cash credit, overdraft) interest and term-loan interest.
3. **Each term loan on its own,** running or new, never one lump EMI: amount or balance today, rate, month drawn, whole tenure with the holiday inside it, how repaid (EMI, equal principal), the holiday and whether its interest is **paid or capitalised**. Ask the minimum; the engine schedules the rest (`engine/loan.ts`).
4. **Past years from the books** when a lender sizes on them (home loans to companies: three audited years with the new EMI); past and projected years are separate statements.

## How it must flow

5. **Every term loan's interest** (new and running) is added back to cash available and counted with its principal in debt service. Working-capital interest is a cost, never added back. Adding a cost to both sides pulls a DSCR towards 1: show it.
6. **Working-capital interest grows with the business** (with the profit or sales), never apart from it; flat only when stated.
7. **Instalments come from the tenure less the holiday;** the holiday's interest is paid (a cost in those years) or capitalised (added to the loan).
8. **No repayment shorter than a year** in a DSCR (`ratios.json` `term.shortestMonths`); say profit before interest, depreciation and tax, never "earns".
9. **Stresses cover sales, costs and the rate,** each with its break point.

## Debt service, year by year: actual, pro forma, projected (DSCR7, D-POL-23)

Every year a DSCR shows is one of three, named on the page and the paper, and each figure in it knows where it came from:

| Year | Cash available | Debt service | Running loans |
|---|---|---|---|
| **Actual** (an audited year) | The books: profit after tax, depreciation, non-cash charges, term-loan interest added back | The books' term-loan interest and principal repaid | Inside the books' figures: never added again |
| **Pro forma** (the same audited year, as if the new loan had run) | As booked: no tax saving on the new interest, so it errs low | The books' figure plus the new loan's **fullest twelve months** of instalments (interest and principal) | As the books hold them, never again |
| **Projected** (the years ahead) | The projection | The new loan's schedule and each running loan's, from their terms | From the terms entered, by rule (`runningEmi`), never from the books |

The two sources meet on one line: the latest audited year's term-loan service against the running loans counted in the first year ahead (`engine/past-size.ts` `reconcileRunning`). Books with term-loan service and no running loan entered are said, never assumed closed or still running (CLAUDE.md 14). A business with audited years starts its DSCR at its books: it is never asked which year its figures start in, and the page names the years (books, the year drawn, the year repayment starts after any holiday).

## Readings must agree

10. The largest loan, the verdict, every ratio and every sentence come from the **same checks** (`engine/*-check.ts`). If the largest loan exceeds the amount asked, no line may say the business earns too little (PR-2 point 2). Write a test for each pair that could contradict.

## Carry it across (do this every time)

**Before the change, read its links (MAP1):** `docs/MAP.md` (written by `npm run twins` from a sweep of the repo) lists every file quoting each worked case's figure, reading each rule in `engine/data/` and quoting each sentence a test checks; the hook names them before the first edit. Change every linked file in the same commit, then run the checks once. The engine's shared maths (the loan factor, the schedule, tax, the year's label, months, lakh, growth) has its rows in `docs/TWINS.md`: a new tool imports them, never its own copy (Rahul, 28-11-2026). When the engine moves a worked figure, `npm run map:take` takes it into the map and `npm run twins` names each typed copy still on the old one.

When a rule above changes in one engine, check it in the others **in the same PR** and name the result: (this table is the maths' own; the screens and papers that show these figures are in `docs/TWINS.md`, which links here and never copies it)

| Rule | DSCR | Project report | CMA |
|---|---|---|---|
| Running loans by their terms, interest added back (5, 3) | Done, D-POL-18 (`engine/dscr.ts` `plan`); a lump EMI is still taken when the terms are not known, counted whole (errs low) | Done, O3 (`engine/report.ts` `running`, through `planStatement`): each loan's interest in the profit and added back, its interest and principal in debt service until it ends; balances and principal stay outside the balance sheet and cash flow, a stated assumption (`report.json` `runningOutside`) | Done from the books: each year's term-loan interest and the part due within 12 months are typed; cash available adds the interest back, debt service is that interest and the year before's due (`engine/cma.ts` `yearOf`) |
| WC interest grows (6) | Done, D-POL-20: this year's figure grows at the profit's growth (`engine/data/defaults.json` `interest`, `site/src/dscr/model.ts`) | **Open**: flat by a stated assumption, the limit asked, fully used every year, × its rate (`engine/data/report.json` `wcUsed`); the limit never grows, though stock and debtors grow with sales | Typed for each year from the books. **Open**: `engine/cma-plan.ts` holds all interest as typed, so more sales raise the bank's borrowing and a longer term lowers what falls due, and neither moves the interest |
| Holiday interest paid or capitalised (7) | Done, D-POL-13 (`engine/loan.ts`) | Done, D-POL-13 | n/a: no schedule, the books' interest is typed |
| Added interest a book cost in its year, deducted for tax only as the instalments repay it, earliest first (D-POL-29) | Done, DSCR8a (`engine/loan.ts` `releasing`, `plan`; worked again in `engine/dscr-check.ts`) | Done through `planStatement`; the part before the first sale stays in the project's cost, never deducted as interest | n/a: no schedule, the books' interest is typed; the cash-credit projections (`engine/projections.ts`) have no holiday, and eligibility and the report's month view stop before tax |
| The rate stress (+1, +2 points) and the break points (9) | Done, DSCR8a2 (`rateStress`, `breakPoints` in `engine/lender.ts`, rates in `dscr.json` `lender.rate`, `lender.breaks`; worked again by `rateCheck` and `planCheck`): the new loans' rate +1 and +2 through the schedule, and the lowest year's headroom in rupees, PBDIT fall, rate rise and tax rate at the benchmark, each put back through `planCheck`; the paper shows them (DSCR8b, chapter 2 and page 1), the page in DSCR8b2 (C1) | Done: rate +1 and +2 (`report.json` `whatIf`), the rate, costs and sales rooms (`engine/viable.ts`), and `lenderReadings` (`engine/what-if.ts`) for the headroom, PBDIT fall and rate rise on the report's own plan; the tax-rate break is n/a, the report taxes by who runs it (`taxBy`, slabs), never a flat rate | **Open**: no stresses; the shortfall in rupees exists (`engine/cma-plan.ts` `dscrLowest`); the rate stress is n/a while the books' interest is typed, with no schedule to raise |
| The average without the first part year (D-12 point 5) | Done, DSCR8a2 (`firstPartYear`, `withoutFirst`, `withoutBoth` in `engine/dscr.ts`; worked again in `summarise`, `engine/dscr-check.ts`); kept in the working only since Q4 (D-POL-30): the first part year counts, no test without it, never on the page or the paper | Done through `planStatement` (`Report.withoutFirst`, `withoutBoth`, and the what-if's rows), never shown; `ratios.ts` and `capacity.ts` read only the last part year's (D-POL-25) | n/a: the years' service is typed, with no schedule to tell a first year of fewer instalments apart |
| The average and the lowest year over the new loans' tenure only (A10, D-POL-30, `dscr.json` `tenure`) | Done, DSCR8b (`tenure` in `plan`, `computeStatement`; worked again from the closed-form schedules in `planCheck`): a year after the new loans' last instalment, paid only by running loans or existing EMIs, is not counted; under the common method nor a holiday year (interest paid, no principal); the RBI and Schedule III presets count the years the new loans repay in or are paid interest in; D-POL-25's last part year is the new loans' last year | Done through `planStatement`: the report's DSCR, its benchmarks (`ratios.ts`), the what-if and the capacity read the same statement | n/a: no new loan's schedule to bound the years; each year's term-loan service is typed from the books and the years ahead (`engine/cma-plan.ts`) |
| The DSCR over all borrowings beside the term-loan one (D-12 point 9) | Done, DSCR8a2 (`allBorrowings` in `engine/lender.ts`, when `interest` is 'term-loans' and a year types working-capital interest; worked again by `allBorrowingsCheck`) | Done: `lenderReadings` works it on the plan with the working-capital interest alone (the guarantee fee stays a cost) | Done: `dscrAll` each year when the books type working-capital interest (`engine/cma.ts`, again in `engine/cma-check.ts`); the paper shows it in DSCR8b |
| Tenure asked whole, holiday inside (7) | Done, D-POL-20 (`instalmentsIn`) | Asks the moratorium and the number of instalments instead: the same schedule, asked another way | n/a |
| A fix offers the fewest whole years, the true least beside it (D-POL-24) | Done, FILM1b (`fewestWhole`, `engine/dscr-linked.ts`) | **Open, TWIN2**: `engine/solve.ts` moves the instalments one at a time | **Open, TWIN2**: the months lever moves a month at a time |
| The average met with and without a last part year (D-POL-25) | Done, D-POL-25 (`testedAverage`, `engine/dscr.ts`; `Without` worked again in `engine/dscr-check.ts`) | Done, POL25R: `diagnose`, `shortfall` (`engine/ratios.ts`) and `miss`, `nearness`, `how` (`engine/capacity.ts`) read the lower; the page, the what-if and the paper say both | **Open**: the years' service is typed, with no schedule to tell a last year of fewer instalments apart (`engine/cma-plan.ts`) |
| Past audited years (4) | Done, D-POL-19, REV7 (`pastStatement`, `pastBase`) | n/a for a new unit. **Open** for an expansion: only today's sales and their growth are asked, no audited year, so the projection has no base from the books | Done: three audited years typed (C1), the years ahead flagged where they outrun them |
| Actual, pro forma, projected; each figure's source (DSCR7, D-POL-23) | Done (`proFormaPast`, `reconcileRunning`; one year by year in both modes and the working) | **Open**: no audited year yet (see the past-years row) | **Open**: the audited years are actual only; no pro forma with the new loan |
| Tax losses carried forward (D-POL-28) | Done, TAX1 (`setOffLosses` in `plan`; carried in under More options, else assumed none) | Done, TAX1, through `planStatement`; an expansion's losses carried in are not asked (assumed none, `lossesBefore`) | Done in the years ahead (`engine/cma-ahead.ts`, `engine/cma-plan.ts`); **Open**: the audited years' losses are not carried in |
| Readings agree (10) | Done | Done after PR-2 | Done: every figure worked again by `engine/cma-check.ts`; the plan runs the whole CMA again at each trial |

Eligibility works FOIR on income, with no DSCR, so the three DSCR8a2 rows are n/a there; the what-if is the report's (`engine/what-if.ts`), done with it.

The projections for a cash-credit renewal (PROJ1, `engine/projections.ts`) build their years ahead by rule (`engine/data/projections.json`) and read each through the CMA's engine, so they inherit the CMA column, with PROJ1b's fixes: tax by who runs the business (`taxOn`, asked on the default path); each term loan repaid at the books' due within 12 months until cleared, never past the balance (none due is asked), or by its schedule from the rate and instalment under More options; bank borrowing at the limit the page works out, any need beyond it shown as funds to find with its fixes (D-UX-46); interest on the average borrowed in the year, at last year's rate or the one given (rule 6 met there: the borrowing grows with the limit); a year's loss, the books' or a year ahead's, set off against the next years' profit before tax (TAX1), a business loss only against the business's profit; this year borrows up to the limit held now when it is given; nil interest on a balance asks for the rate.

Update this table when a cell changes. Each figure still needs its independent second computation (CLAUDE.md 15).
