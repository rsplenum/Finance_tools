# LAW1: what the law says, modelled once for every tool

Rahul, 29-11-2026, on `docs/LAWS-DRAFT.md`: "I will look at law draft later but fix what is not modelled and fix what breaks. The fixes should be shared across all modules, we don't want to waste time fixing the same things again and again."

The draft's section 3 lists the breaks and section 1 the rules not modelled, each with file:line. LAW1 fixes every one not already done or planned (below). A choice the draft leaves to Rahul takes the recommended option below as a stated assumption, with its reason (CLAUDE.md 14), so he can overrule it when he reads the draft.

## The one rule of this row: fix once, every tool takes it

- **Each fix goes in one shared function**, never in a tool:
  - tax in `engine/tax.ts` (`taxOn`, `setOffLosses`);
  - the loan's interest, paid or added, in `engine/loan.ts`;
  - the year's profit and tax in `planStatement`.
- The DSCR, the project report, the CMA's years ahead, the projections and eligibility read that function. A tool with its own copy is folded onto it in the same PR (as ENGINE1 does).
- **One cross-tool test** (`tests/law-across.test.ts`) runs the same fictional case through every tool that can take it. Every tool must give the same tax, the same deductible interest and the same schedule (X1, X3). A fix that lands in one tool only fails it.
- **The draft is the record:** each row's "Engine today" cell turns to "obeys" with file:line.
- **Check across the tools:** add a row for each rule to `loan-cash-model`'s carry-across table; `npm run twins` must find no copy left.

## Already done or planned elsewhere (do not redo)
- **T2, T3, done:** added interest is deducted only as the instalments repay it, earliest first (#309, D-POL-29). LAW1 only confirms that the report reaches it through `planStatement` and has no D-POL-16 path of its own left (`engine/report.ts`), in the cross-tool test.
- **T4, P4 and T16, in DSCR8c:** interest before first use goes to the asset's cost (A7, Rahul's yes to Q3). DSCR8c also takes T16, preliminary expenses capped at 5% of the project's cost with only the kinds s.44(2) lists, because it rewrites the same lines of `engine/report.ts` (405, 434, 449).

## LAW1 builds (L, high; branch `law1`; split into LAW1b at the budget)

| # | Fix or model | How it is asked (CLAUDE.md 17: nothing new on the default path) |
|---|---|---|
| X3 | The CMA's years ahead are taxed by `taxOn`, by who runs the business (`engine/cma-ahead.ts` 135), as the projections and the DSCR are | nothing new: the CMA already knows who runs the business |
| T8 | Half rate only on assets bought in that year and used under 180 days, never on older ones (`engine/report.ts` 412-415) | nothing new |
| T6 | Taxes, duties and PF or gratuity dues are taken as paid within the year | a stated assumption in `engine/data/defaults.json`, with its reason and s.37(2)(a),(b) |
| T7 | Tax depreciation by written-down value, by block, where the tool knows the assets; else the typed book depreciation | the DSCR: "Tax depreciation, if different" under More options; the report already uses WDV |
| T13 | A firm's interest to partners (at most 12% simple) and working partners' pay (the book-profit limit) | under More options for a firm; the part above the limit is not deducted for tax |
| E1 | A home loan is capped by LTV: 90% up to ₹30,00,000, 80% up to ₹75,00,000, 75% above, on the cost without stamp duty and registration (RBI Credit Facilities Directions ¶111, ¶113) | the property's cost under More options; until it is given, the result says the LTV cap is still to be applied (CLAUDE.md 14). The bands go in a dated data file with their source. After ELIG3 (#299) merges |
| X2 | Where the CMA has a loan's schedule, its interest and due-within-12-months agree with `engine/loan.ts` | a check test |
| D5 | Cash available less debt service equals the report's cash flow, every year, to the rupee | an invariant in `npm run sim` |

## Traps

- **Figures will move:** T8, T13 and X3 move the report's and the CMA's tax. This is correct: today's figures differ from the law.
  - Every worked case moves through `npm run map:take`, with its second computation redone by hand in the test's comment (CLAUDE.md 15).
  - Never type the new figure from the engine's output alone.
- **The 1961 Act's text was not read.** Cite the 2025 Act's section and say the 1961 number is the old one.
- **No bank is named** (`tests/no-bank-name.test.ts`). Sources are the Acts, the RBI and ICAI.
- **Coordinate with DSCR8b and DSCR8c**, which touch the DSCR paper and `engine/report.ts`. Merge main before each push.

Load `loan-cash-model`, `money-maths-checks` and `gear-up` first.
