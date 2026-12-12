# CONV1: a subsidy off the tax's cost, and the stated rate's surcharge above ₹1 crore (with CONV4)

Rows 20 and 53 of `docs/CONVENTIONS.md`, both now Right.

1. **The report** (`engine/report.ts`, again in `engine/report-check.ts`): the tax depreciates each asset on its cost less its share of the subsidy (Income-tax Act 2025 s. 39(1)(d), 1961 Act s. 43(1) Expl. 10), from the first day, never below nil. A typed capital subsidy is shared by cost over the assets that wear out (land, preliminary and working capital none: the least depreciation, careful); PMEGP's margin money by the project cost it was worked on (s. 39(3)). The books keep the whole cost (AS 12). Said on the page as `report.json` `subsidyTax` or `pmegpTax`, only while there is one. Case P and Q's figures moved (tests/report.test.ts, tests/work.test.ts, worked again by hand); case R with ₹4 lakh of subsidy added, by hand.
2. **The DSCR** asks no subsidy (its depreciation is typed): n/a there.
3. **CONV4** (`engine/dscr.ts`, again in `engine/dscr-check.ts`): while the stated 31.2% stands (`taxAssumedIn`, the same test that lists it), each year carries `taxAssumed` and is taxed as a firm (`assumedFirm`, `engine/tax.ts`): 12% surcharge above ₹1,00,00,000 with marginal relief, 34.944% clear of it. A typed rate stays flat. The tax-rate break point (`engine/lender.ts`) stays one flat rate. Fictional case S by hand in `tests/tax-surcharge.test.ts`, a relief year in it. `defaults.json` `tax` says it.

## Carried

(From the review, below.)
