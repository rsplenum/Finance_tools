# LAW1

The row: the orchestrator's brief of 29-11-2026, from `docs/LAWS-DRAFT.md`. Rahul, 29-11-2026: "fix what is not modelled and fix what breaks. The fixes should be shared across all modules, we don't want to waste time fixing the same things again and again." Size M.

## The plan
1. One set of law checks every tool runs through (`engine/laws.ts`), and a simulation that puts random cases through the DSCR, the project report, the CMA's years ahead and the projections and holds every figure to them (`tests/laws.sim.test.ts`).
2. Fix what the simulation breaks, once, in the shared part.
3. Model what was not modelled, in the shared tax part (`engine/tax.ts`), and say what no tool asks yet as one stated assumption shown by every tool in the same words.
4. Mark each row of `docs/LAWS-DRAFT.md` with where it obeys.

## What was done
- **The laws, shared.** `engine/laws.ts`: T1 and X3 (`taxLaw`), T2 and T3 (`addedInterestLaw`), T17 (`profitLaw`), T14 and T15 (`setOffLaw`), L1 and L2 (`scheduleLaw`), D2 and D3 (`dscrLaw`), D4 (`addedCashLaw`), P1 (`balanceLaw`), P2 (`financeLaw`), D5 (`cashLaw`), T10 to T12 (`taxFunctionLaw`). The simulation: 600 DSCR plans over four seeds (running loans, holidays paid or added, a tax by who runs it or a flat rate, losses carried in), 80 project reports, 60 CMAs from a random balanced audited year, 40 projections, and the tax function over a grid of incomes. The DSCR, the report and the projections obeyed every law.
- **X3 broke in the CMA, now fixed.** Its years ahead were taxed at the latest audited year's share of profit, so the same profit was taxed differently from the DSCR, the report and the projections. Now `taxOn` by who runs the business, asked under More options with the projections' own words (`SHARED.borrower` in `site/src/words.ts`), in `projectAhead` and in the plan's sales lever; carried over when the CMA is filled from the projections (`cmaFrom`). Not said, the books' share stays, and the rule says how to change it. Hand figures in `tests/cma-ahead.test.ts` (case M: a proprietor's ₹13,90,000 taxed ₹92,040 and ₹16,15,000 taxed ₹1,27,920; a company's ₹3,49,835; the sales lever +10% gives ₹2,03,424 on ₹19,78,000).
- **T13 modelled.** `partnersPayAllowed` and `partnersAddBack` in `engine/tax.ts`, the limits dated in `engine/data/tax.json` `partners` (2025 Bill s.35(e), S1), hand-checked in `tests/tax.test.ts` (book profit ₹10,00,000 allows ₹7,80,000; ₹4,00,000 allows ₹3,60,000; ₹2,00,000 or a loss allows ₹3,00,000).
- **T6 and T13 stated.** One assumption, `taxedAsBooked` in `engine/data/defaults.json`: the profit the tax sees is the books', with dues paid by the return's date and partners paid within the limits. Every tool shows it beside its tax rule through `withTaxedAsBooked` (`engine/tax.ts`): the report's assumptions, the CMA's years-ahead rules (page and paper), the projections' rules.
- **The tax law check** compares the rise in tax before the cess: marginal relief stops before the cess, so the 4% cess can lift the tax just above a line by a little more than the income above it; that is the law, not a break.

## LAW1b (the rest, in order)
1. The DSCR page shows `taxedAsBooked` (its assumptions list, `site/src/dscr/model.ts`, belongs to the dscr8b lane now; its `page` field in defaults.json drops "(the DSCR page in LAW1b)" then, and `tests/dscr-in-place.test.ts` asks its in-place change).
2. A firm's partners' interest and pay asked under More options in the DSCR, report and projections, added back through `partnersAddBack` before the tax; then T13 obeys outright.
3. Statutory dues unpaid at the return's date (T6), asked under More options the same way, shared.
4. D4 and D5 as simulated laws across the DSCR and the report together (`addedCashLaw` is written, not yet run by the simulation).
5. For DSCR8c, not here: T4, T16, P4 (`engine/report.ts` around lines 405, 434, 449), T8 and T7.
6. C1: the method named on every CMA, once Rahul picks how (below).

## For Rahul
- **T3:** an instalment repays the added interest earliest first (D-POL-29). If your CA reads the law another way (pro rata, or the loan first), it is one setting in `engine/data/dscr.json` `release`.
- **The 1961 Act's text** could not be opened from this cloud (the official sites refused). The 2025 sections are from the Bill as passed by the Lok Sabha (S1). Every 1961 section number in the assumption's words is marked "to confirm".
- **Partners' pay and interest:** shall a firm be asked them (two boxes under More options), or is the stated assumption enough? Asked, a firm's tax is exact when it pays above the limits.
- **C1:** the CMA sizes by turnover only; the report has the second method. Shall the CMA show both, or the one the user's lender names?
