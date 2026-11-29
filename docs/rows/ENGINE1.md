# ENGINE1: one engine, its copies folded in

(Rahul, 28-11-2026: "make sure we are reusing the deterministic engine and deterministic parts already built not creating separate engine for every module … so that we grow from strength to strength").

The engine rows of `docs/TWINS.md` (`"scan": "engine"`) list each copy.

## Fold them

one `least(lo, hi, ok)` and one round to the paisa in `engine/util.ts` for the eight searches and four `r2`; `cma.ts` `fyOf` and `lender.ts` `prevFy` onto `loan.ts` `fyOf`; `worth.ts` and `project.ts` months onto `monthsFrom`/`monthAfter`; `report-compose.ts` lakh onto `util.ts`; `cma-ahead.ts` and `projections.ts` growth onto `project.ts` `series` where the sum is the same; `loan.ts` `ownMonths` into `repaymentSchedule` once it takes a quarterly instalment and steps.

## Traps

no figure may move (every worked case and `npm run map:take` shows none did); the check files keep their own sums (CLAUDE.md 15); a copy that differs on purpose (rounding, yearly compounding) stays, named as a skip.

Size M, high. Branch `engine1`; load `loan-cash-model` and `money-maths-checks` first. The orchestrator added the rows and the hook line (branch `orch-engine`).
