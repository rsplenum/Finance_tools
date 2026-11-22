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

## Readings must agree

10. The largest loan, the verdict, every ratio and every sentence come from the **same checks** (`engine/*-check.ts`). If the largest loan exceeds the amount asked, no line may say the business earns too little (PR-2 point 2). Write a test for each pair that could contradict.

## Carry it across (do this every time)

When a rule above changes in one engine, check it in the others **in the same PR** and name the result:

| Rule | DSCR | Project report | CMA |
|---|---|---|---|
| Running loans by their terms, interest added back (5, 3) | Done, D-POL-18 (`engine/dscr.ts` `plan`); a lump EMI is still taken when the terms are not known, counted whole (errs low) | **Open, O3** (its row in `docs/HANDOFF.md`): `engine/report.ts` `existingEmis` is one flat yearly lump in debt service only: interest not split or set against tax, never ends, outside the profit, the balance sheet and the cash flow | Done from the books: each year's term-loan interest and the part due within 12 months are typed; cash available adds the interest back, debt service is that interest and the year before's due (`engine/cma.ts` `yearOf`) |
| WC interest grows (6) | Done, D-POL-20: this year's figure grows at the profit's growth (`engine/data/defaults.json` `interest`, `site/src/dscr/model.ts`) | **Open**: flat by a stated assumption, the limit asked, fully used every year, × its rate (`engine/data/report.json` `wcUsed`); the limit never grows, though stock and debtors grow with sales | Typed for each year from the books. **Open**: `engine/cma-plan.ts` holds all interest as typed, so more sales raise the bank's borrowing and a longer term lowers what falls due, and neither moves the interest |
| Holiday interest paid or capitalised (7) | Done, D-POL-13 (`engine/loan.ts`) | Done, D-POL-13 | n/a: no schedule, the books' interest is typed |
| Tenure asked whole, holiday inside (7) | Done, D-POL-20 (`instalmentsIn`) | Asks the moratorium and the number of instalments instead: the same schedule, asked another way | n/a |
| Past audited years (4) | Done, D-POL-19, REV7 (`pastStatement`, `pastBase`) | n/a for a new unit. **Open** for an expansion: only today's sales and their growth are asked, no audited year, so the projection has no base from the books | Done: three audited years typed (C1), the years ahead flagged where they outrun them |
| Readings agree (10) | Done | Done after PR-2 | Done: every figure worked again by `engine/cma-check.ts`; the plan runs the whole CMA again at each trial |

Update this table when a cell changes. Each figure still needs its independent second computation (CLAUDE.md 15).
