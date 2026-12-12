# CONV1: a subsidy off the tax's cost, and the stated rate's surcharge above ₹1 crore (with CONV4)

Rows 20 and 53 of `docs/CONVENTIONS.md`, both now Right.

1. **The report** (`engine/report.ts`, again in `engine/report-check.ts`): the tax depreciates each asset on its cost less its share of the subsidy (Income-tax Act 2025 s. 39(1)(d), 1961 Act s. 43(1) Expl. 10), from the first day, never below nil. A typed capital subsidy is shared by cost over the assets that wear out (land, preliminary and working capital none: the least depreciation, careful); PMEGP's margin money by the project cost it was worked on (s. 39(3)). The books keep the whole cost (AS 12). Said on the page as `report.json` `subsidyTax` or `pmegpTax`, only while there is one. Case P and Q's figures moved (tests/report.test.ts, tests/work.test.ts, worked again by hand); case R with ₹4 lakh of subsidy added, by hand.
2. **The DSCR** asks no subsidy (its depreciation is typed): n/a there.
3. **CONV4** (`engine/dscr.ts`, again in `engine/dscr-check.ts`): while the stated 31.2% stands (`taxAssumedIn`, the same test that lists it), each year carries `taxAssumed` and is taxed as a firm (`assumedFirm`, `engine/tax.ts`): 12% surcharge above ₹1,00,00,000 with marginal relief, 34.944% clear of it. A typed rate stays flat. The tax-rate break point (`engine/lender.ts`) stays one flat rate. Fictional case S by hand in `tests/tax-surcharge.test.ts`, a relief year in it. `defaults.json` `tax` says it.

## Carried

The review (one fresh agent, 12-12-2026): one MUST, fixed: the tax-rate break point dropped the surcharge while the stated rate stood, so it could read "must fall to 33.49%" against a verdict that fails at 31.2%; it now moves the firm's rate with the surcharge kept (`engine/lender.ts`), held by `tests/tax-surcharge.test.ts`. The proprietor's words in `defaults.json` `tax` mended ("more on each rupee above ₹50 lakh"). Carried:
- SHOULD, for a CA (with CA-7): the share of a subsidy that comes off no asset (PMEGP's on working capital and preliminary expenses, case P 1,35,787.67, case Q 58,290) is neither taxed as income (s.2 income (w), the year it counts) nor said; the DSCR errs high by that tax in one year, and `subsidyTax`'s "careful side" holds only if that share is not income. Tax it, or say it, on the CA's answer.
- MINOR: `engine/report-check.ts` takes PMEGP's project cost (`subsidyOver`) from the engine, so a wrong project cost is caught only by the hand cases; `tests/dscr.sim.test.ts` never sets `taxAssumed`; the subsidy assumption shows even when no asset wears out; a typed 31.2% on the DSCR page reads as the assumption and takes the surcharge (right for a firm).
- The risky walks (PMEGP report, typed-subsidy report, DSCR above ₹1 crore) were not finished in the browser: the engine cases cover the figures.

## For Rahul

Whether the part of a subsidy that pays for working capital is income for tax: a CA's question (with CA-7).

## Merged

PR #504 (12-12-2026): rows 20 and 53 Right, the report's tax on the cost less the subsidy and the stated rate's surcharge above ₹1 crore. Its first CI run failed once on site check 2's rail at 1440 px dark (FLOW2, `dscr-16`), which passed on this head locally: a runner flake, not this change.
