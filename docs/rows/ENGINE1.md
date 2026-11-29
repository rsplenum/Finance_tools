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
- **Growth:** `projections.ts` factors come from `project.ts` `series`, the same to the bit.

## The loan's folds (branch `engine1-loan`, after #327 merged)

- **One schedule for every loan:** `loan.ts` `months` reads `schedule.ts` `repaymentSchedule` for every loan; its own `ownMonths` (and `instalmentAt`) are gone. Only a quarterly EMI or a stepped loan ever reached `ownMonths`, and no tool asks for one (`dscr.ts` `loanNeeds` asks monthly, unstepped instalments): a probe that threw inside it failed no test. The schedule engine works those terms natively, so a quarterly EMI is now worked as the lender would (a new test: ₹10 L at 10%, 12 quarterly instalments of ₹97,487.13, worked again by the closed form). No figure on any page moves.
- **The search, one home:** `stepOf` and `solveRate` run on `util.ts` `least`. `solveRate` with no tolerance, its old 200 halvings; `stepOf` returns a hair past the step, which its rounding down to a tenth of a percent and its check settle exactly as before. Against main's `loan.ts`: bit-equal on 20,000 random cases each (18,751 with a step, 19,309 with a rate) and on a grid of 1,305 rates and tenures, 609 of them through the cut-step search.
- No `site/src` caller changed; `docs/twins.json` lists both places as shared.

## Skipped on purpose

- `report-compose.ts` keeps its printed forms (two places in lakh, the true minus, never "about"): the paper's own style, not a copy of `lakhCrore`.
- `parse.ts` keeps its table of units: `util.ts` imports `parse.ts`, so a table built while the file loads cannot read `LAKH` yet (GOTCHAS).
- `cma-ahead.ts` keeps its own growth loop (the review of #329): its growth is a fraction and `series` takes a percent, so 1 + (g × 100)/100 differs from 1 + g in the last binary digit, and a sale on a half-rupee tie moved ₹1 (two cases now in `tests/cma-ahead.test.ts`).
- `read.ts` and `parse.ts` keep `Math.round(x × 100) / 100` (the review of #329): `round2` adds a hair and rounds halves away from zero, so a typed "1.005" went 1.00 → 1.01, "(1.005)" −1.00 → −1.01, and −0 became +0.
- `past-size.ts` keeps its unit; the check files (`*-check.ts`) keep their own sums (CLAUDE.md 15).

## Left for later

- **The CMA's sales on a half-rupee tie**: worked exactly, the fall case in `tests/cma-ahead.test.ts` is ₹24,30,01,420.4999…, and the loop shows ₹1 more; `series` would get that one right and the growth case wrong. Working the growth as a power (a3 × (next / a3)^(k/n)) or in whole numbers would make both exact, but moves this figure: a fix for its own row, with Rahul's word.
- **The paisa**: folding `read.ts` and `parse.ts` onto `round2` moves a typed half-paisa ("1.005" → 1.01, which is the schoolbook answer); only with Rahul's word.

## For Rahul

- Two old roundings sit a hair off the schoolbook answer and were kept, as no figure was to move: a typed or read "1.005" rounds to 1.00 (schoolbook 1.01), and the CMA's pencilled sales can show ₹1 more on a rare half-rupee tie. Say if either should change; each moves a figure by a paisa or a rupee.
