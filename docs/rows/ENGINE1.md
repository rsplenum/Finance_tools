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

## The two roundings (branch `engine1-round`, Rahul, 29-11-2026: "yes to all", D-POL-35)

- **The paisa**: `read.ts` and `parse.ts` round with `util.ts` `round2`, a half away from zero. Moved: a read "1.005" 1.00 → 1.01, "(1.005)" −1.00 → −1.01; a typed "1.234565 k" 1,234.56 → 1,234.57, "−0.12345675 L" −12,345.67 → −12,345.68. A −0 stays as it was: `valueOf` puts the sign on after rounding, so "(0.00)" still reads −0, which no page shows (`inr` tests n < 0). Tests in `tests/read.test.ts` and `tests/indian-numbering.test.ts`, each worked again in whole paise.
- **The CMA's sales on a tie**: `cma-ahead.ts` `salesRound` settles the rupee exactly in whole numbers (2ⁿ · base^n · top^k against (2m + 1)ⁿ · bottom^k, in paise). Moved, in the fall case of `tests/cma-ahead.test.ts` (a3 ₹38,02,10,384, next ₹15,53,07,937), all by ₹1 down: this year's sales 24,30,01,421 → 24,30,01,420, and with them its reserves, cash, gross profit, PBIT, PBDIT, PBT, net profit, retained profit, net worth, total assets, current assets, NWC, cash available and the funds flow's first year; next year's reserves 38,90,64,339 → 38,90,64,338 and cash 39,13,94,982 → 39,13,94,981, and its net worth, assets and NWC. The turnover method's first year: need 6,07,50,355.25 → 6,07,50,355, margin 1,21,50,071.05 → 1,21,50,071. Its ratios move in the seventh figure or later (DSCR 791.016960 → 791.016957). The growth case (₹73,17,41,970) does not move. Two audited-growth ties added: next year's sales ₹70,38,72,38,192 (the loop gave …193) and ₹26,46,69,60,28,656 (the loop gave …655). No worked case and no figure in `docs/MAP.md` moved.

## The loan's folds (branch `engine1-loan`, after #327 merged)

- **One schedule for every loan:** `loan.ts` `months` reads `schedule.ts` `repaymentSchedule` for every loan; its own `ownMonths` (and `instalmentAt`) are gone. Only a quarterly EMI or a stepped loan ever reached `ownMonths`, and no tool asks for one (`dscr.ts` `loanNeeds` asks monthly, unstepped instalments): a probe that threw inside it failed no test. The schedule engine works those terms natively, so a quarterly EMI is now worked as the lender would (a new test: ₹10 L at 10%, 12 quarterly instalments of ₹97,487.13, worked again by the closed form). No figure on any page moves.
- **The search, one home:** `stepOf` and `solveRate` run on `util.ts` `least`. `solveRate` with no tolerance, its old 200 halvings; `stepOf` returns a hair past the step, which its rounding down to a tenth of a percent and its check settle exactly as before. Against main's `loan.ts`: bit-equal on 20,000 random cases each (18,751 with a step, 19,309 with a rate) and on a grid of 1,305 rates and tenures, 609 of them through the cut-step search.
- No `site/src` caller changed; `docs/twins.json` lists both places as shared.

## Skipped on purpose

- `report-compose.ts` keeps its printed forms (two places in lakh, the true minus, never "about"): the paper's own style, not a copy of `lakhCrore`.
- `parse.ts` keeps its table of units: `util.ts` imports `parse.ts`, so a table built while the file loads cannot read `LAKH` yet (GOTCHAS).
- `past-size.ts` keeps its unit; the check files (`*-check.ts`) keep their own sums (CLAUDE.md 15).

## Left for later

- **A candidate row, not this lane** (Orchestrator 14, 29-11-2026): the repayment schedule says "₹1,33,880 a quarter for 25 quarters" for a loan of 26 instalments (₹25 L at 10.5%, 84 months, a 6-month holiday, every quarter; the same "77 months" against 78 monthly). The EMI is worked over 26 (₹1,33,879.62 by the closed form, rounded up to the rupee), so the count likely leaves out the smaller last instalment; live on main before ENGINE1.
- **A quarterly EMI's level instalment is worked as months** (Orchestrator 15, 29-11-2026; checked on main after #333): `engine/loan.ts` `levelInstalment` (line 197) takes `ratePct / 1200` and `instalments` as months whatever the frequency, so ₹10 L at 10% over 12 quarterly instalments gives ₹87,915.89 against `months()`'s correct ₹97,487.13 (both worked again by the closed form). `engine/dscr.ts:789` reads it, but `dscr.ts:227` asks for monthly instalments for an EMI before that, so no page shows it today. Fix with its own test before any tool takes a quarterly EMI.
- **`solveRate` has no direct test**: only `engine/eligibility-facts.ts` calls it; give it a hand-worked case.

## For Rahul

Nothing open: both roundings answered (D-POL-35).
