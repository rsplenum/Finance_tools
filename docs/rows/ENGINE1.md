# ENGINE1: one engine, its copies folded in

(Rahul, 28-11-2026: "make sure we are reusing the deterministic engine and deterministic parts already built not creating separate engine for every module … so that we grow from strength to strength").

The engine rows of `docs/TWINS.md` (`"scan": "engine"`) list each copy.

## Fold them

one `least(lo, hi, ok)` and one round to the paisa in `engine/util.ts` for the eight searches and four `r2`; `cma.ts` `fyOf` and `lender.ts` `prevFy` onto `loan.ts` `fyOf`; `worth.ts` and `project.ts` months onto `monthsFrom`/`monthAfter`; `report-compose.ts` lakh onto `util.ts`; `cma-ahead.ts` and `projections.ts` growth onto `project.ts` `series` where the sum is the same; `loan.ts` `ownMonths` into `repaymentSchedule` once it takes a quarterly instalment and steps.

## Traps

no figure may move (every worked case and `npm run map:take` shows none did); the check files keep their own sums (CLAUDE.md 15); a copy that differs on purpose (rounding, yearly compounding) stays, named as a skip.

Size M, high. Branch `engine1`; load `loan-cash-model` and `money-maths-checks` first. The orchestrator added the rows and the hook line (branch `orch-engine`).

## Done (branch `engine1`)

Every worked case, `npm run map:take` (no figure taken) and a side-by-side run of main's engine against this branch's gave the same figures to the last digit: the DSCR example and its plan and largest loan, the project report's preview, what-if, Make it work, plan and repayment, the CMA's years ahead at five sales, its plan fresh and renewal, the projections in 64 variants (43 with fixes) and the no-cost EMI's rate in 24.

- **The search, one home** (`util.ts`): `least` for a figure, and a new `leastWhole` for whole steps. On it now: `capacity.ts`, `cma-plan.ts` (its own `least` gone), `dscr-plan.ts`, `dscr.ts` `maxLoanAmount`, `plan.ts`, `projections-fix.ts`, `viable.ts` (two), `work.ts`, and `eligibility.ts`'s no-cost rate on `least` with no tolerance (its old 200 halvings, so the rate's last digit holds).
- **The year's label:** `cma.ts`'s own `fyOf` and `lender.ts` `prevFy` read `loan.ts` `fyOf`.
- **Months:** `worth.ts` and `project.ts` read `loan.ts` `monthsFrom`, `monthAfter`.
- **Lakh:** `report-compose.ts` reads `LAKH` from `util.ts`.
- **To the paisa:** `read.ts` and `parse.ts` round with `util.ts` `round2`. It adds a hair against binary error, so a sum lying a hair under a half paisa now rounds up as it should; printed statements and typed amounts in L, Cr or K never land there in practice, and no test or worked case moved.
- **Growth:** `cma-ahead.ts` sales and `projections.ts` factors come from `project.ts` `series`. The projections' factors are the same to the bit; the CMA's can differ in the last binary digit before the rupee rounding, and no rupee moved in any case run.

## Skipped on purpose

- `report-compose.ts` keeps its printed forms (two places in lakh, the true minus, never "about"): the paper's own style, not a copy of `lakhCrore`.
- `parse.ts` keeps its table of units: `util.ts` imports `parse.ts`, so a table built while the file loads cannot read `LAKH` yet (GOTCHAS).
- `past-size.ts` keeps its unit; the check files (`*-check.ts`) keep their own sums (CLAUDE.md 15).

## Left for later

- **`loan.ts`, held by PR #327 (DSCR8d)**: `ownMonths` into `repaymentSchedule`, and its two searches (`stepOf`, `solveRate`) onto `least`. Both wait for #327 to merge; `docs/twins.json` still lists them as copies.
