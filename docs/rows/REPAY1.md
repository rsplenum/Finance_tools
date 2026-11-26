# REPAY1: the repayment schedule (D-BIZ-32)

Rahul, 26-11-2026: "repayment schedule and it should have all sorts of repayments like tiered repayment (upto four tiers), negotiated, baloon, bullet, equal principal, staggered, principal equally distributed, progressive repayment, moratorium interest paid or capitalisation etc. and figure out more repayment types and options."

**The deliverable:** a page where a borrower says how the loan is repaid and sees every instalment, its interest and principal, month by month and year by year, with a paper (PDF, Excel, Word) like the DSCR's. Built bold (CLAUDE.md lesson 2), walked at 390 and 1440 px.

**The kinds Rahul named:** tiered, up to four tiers; negotiated (each instalment as agreed, typed); balloon; bullet; equal principal; staggered; principal equally distributed; progressive (instalments rise); a moratorium with its interest paid as it falls or added to the loan. The plain equal instalment (EMI) is the base.

**More to weigh with Rahul (his list is examples, rule 16):** step-down instalments; seasonal (months with nothing due, or dues only in harvest months); interest-only months; monthly, quarterly, half-yearly or yearly; a part-prepayment on a date, cutting the tenure or the instalment; a rate change on a date (floating loans); a dropline overdraft (the limit falls each month); the loan drawn in parts, interest only on what is drawn until the instalments start; the broken period before the first due date; instalments at the start or end of the month.

**Ask at the brief:** how "equal principal" and "principal equally distributed" differ, and what "staggered" means to Rahul beside tiered; the default path's questions (rule 17). Proposed: amount, rate, tenure with the holiday in it, the holiday's months and its interest paid or added, the kind, how often; each kind's own fields under it.

**Rules:** maths only in `engine/` (rule 12), grown from `engine/repayment.ts` and shared with the DSCR's loan's life (`site/src/dscr/Schedule.tsx`) and the project report (loan-cash-model's carry-across table); every kind tested against an outside worked example with a second computation (rule 15, money-maths-checks); the rounding as a lender does it, the last instalment taking the remainder; a missing fact never defaulted (rule 14).

**Film:** FILM6 once the page is built (D-UX-390).

## Done (26-11-2026)

- **One engine:** `engine/schedule.ts` works every kind (EMI, equal principal, stepped, tiered, staggered, balloon, bullet, negotiated), every month/quarter/half year/year, a holiday with its interest paid or added, part-prepayments (finish sooner or a smaller instalment), rate changes, lender rounding or exact. `engine/loan.ts` `months()` now runs on it (DSCR, project report, sim unchanged: the suite proves equal rows); quarterly EMI and quarterly stepped keep the old code, which never supported them. Conventions dated in `engine/data/schedule.json` (illustrative, unverified until Rahul confirms against a lender's schedule).
- **Second computation:** `engine/schedule-check.ts`, closed forms per kind and the identities; the page withholds the schedule if they disagree. 22 model-worked cases in `tests/schedule.test.ts`, each worked again in a scratch Python script; 400 random plans.
- **Page:** `/repayment-schedule/`, eight facts at most on load (`scripts/load-baseline.json`), each kind drawn as a small shape from the engine, the loan's life picture shared with the DSCR (`dscr/Schedule.tsx`), PDF/Excel/Word with the chart, a row a year, every month and the conventions.

## Assumed (Rahul away; say if any is wrong)

- "Equal principal" and "principal equally distributed" are one kind; with a quarterly instalment, interest can be paid monthly (More options).
- "Staggered": each repayment year's share of the loan, in %. "Tiered": up to 4 tiers of typed instalments, the last worked out. "Negotiated": runs of agreed principal, the last run takes the rest. "Progressive": stepped with a positive step; a negative step falls.
- The page's question ceiling set at 8 for a new page, per this row's plan.

## Decision lines for the roll-up

- D-BIZ-32 built: one schedule engine for every tool; `engine/loan.ts` delegates to it.
- The repayment schedule page has no benchmark, so its downloads have no gate.

## Left

- After a "finish sooner" prepayment, a later rate change re-solves to the original end (rare; noted).
- The flip of 'Repayment schedule' to live in `site/src/site.ts` and the home waits for HOME3's merge (one line).
- O3 moves the project report's running loans onto this engine.
