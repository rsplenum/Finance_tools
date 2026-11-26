# REPAY1: the repayment schedule (D-BIZ-32)

Rahul, 26-11-2026: "repayment schedule and it should have all sorts of repayments like tiered repayment (upto four tiers), negotiated, baloon, bullet, equal principal, staggered, principal equally distributed, progressive repayment, moratorium interest paid or capitalisation etc. and figure out more repayment types and options."

**The deliverable:** a page where a borrower says how the loan is repaid and sees every instalment, its interest and principal, month by month and year by year, with a paper (PDF, Excel, Word) like the DSCR's. Built bold (CLAUDE.md lesson 2), walked at 390 and 1440 px.

**The kinds Rahul named:** tiered, up to four tiers; negotiated (each instalment as agreed, typed); balloon; bullet; equal principal; staggered; principal equally distributed; progressive (instalments rise); a moratorium with its interest paid as it falls or added to the loan. The plain equal instalment (EMI) is the base.

**More to weigh with Rahul (his list is examples, rule 16):** step-down instalments; seasonal (months with nothing due, or dues only in harvest months); interest-only months; monthly, quarterly, half-yearly or yearly; a part-prepayment on a date, cutting the tenure or the instalment; a rate change on a date (floating loans); a dropline overdraft (the limit falls each month); the loan drawn in parts, interest only on what is drawn until the instalments start; the broken period before the first due date; instalments at the start or end of the month.

**Ask at the brief:** how "equal principal" and "principal equally distributed" differ, and what "staggered" means to Rahul beside tiered; the default path's questions (rule 17). Proposed: amount, rate, tenure with the holiday in it, the holiday's months and its interest paid or added, the kind, how often; each kind's own fields under it.

**Rules:** maths only in `engine/` (rule 12), grown from `engine/repayment.ts` and shared with the DSCR's loan's life (`site/src/dscr/Schedule.tsx`) and the project report (loan-cash-model's carry-across table); every kind tested against an outside worked example with a second computation (rule 15, money-maths-checks); the rounding as a lender does it, the last instalment taking the remainder; a missing fact never defaulted (rule 14).

**Film:** FILM6 once the page is built (D-UX-390).
