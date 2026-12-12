# The proving ground: how today's tools cope with generated businesses

Written by `npm run prove` on 12-12-2026 (SIM21, D-TECH-132). Never edit by hand: run it again.

**1,00,000 made-up businesses** went through the five tools (the project report, the DSCR, the CMA, the projections, the eligibility): 2,566 at the ends (every two facts at every pair of their least, usual, most and one step beyond), 10,000 found by the hunt (a climb towards trouble), the rest by chance, most of them of a kind (maker, trader, service and so on). 5,000 of them also got the costly readings (what would mend it, the largest loan, the what-if, the project's worth).

Every business here is made up by a seeded generator; none is, or is drawn from, a real one. The ranges are our own (`engine/data/prove/`), marked illustrative. This report never says a figure is right: it says where the tools stop, contradict themselves, turn a business away or say nothing.

| | Kinds of finding | Times seen (a business can show several) |
|---|---|---|
| What broke | 0 | 0 |
| What disagreed | 2 | 6 |
| What was refused, and why | 50 | 1,19,103 |
| What was left silent | 2 | 105 |
| What jumped | 0 | 0 |
| Questions | 1 | 397 |

## What broke

A tool stopped with an error, gave a figure that is not a number, wrote a sentence a person cannot read ("₹-"), went below nil where nothing can, or took too long.

Nothing, in this run.

## What disagreed

Two readings of the same business that must agree and did not: a law of `engine/laws.ts`, one tool against another, a figure put back into the tool that gave it, or a pair of businesses that must give the same answer.

| Tool | What | How often | Its least case | Where it stands |
|---|---|---|---|---|
| dscr | the DSCR: law T14 (engine/laws.ts) | 2 | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); the term loan as a share of the cost 79.19 (usual 70); how many term loans the money is taken in 10 (usual 1); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 82.83 (usual 30); the growth of sales a year 19.71 (usual 8); the month the loan is drawn (1 is january) 4 (usual 7); the holiday's interest added to the loan | New |
| report | the report: law T14 (engine/laws.ts) | 4 | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); plant and machinery in the cost 0 (usual 60); the term loan as a share of the cost 79.19 (usual 70); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 59.53 (usual 30); the costs that do not move with sales, as a share of a full year's sales 16.27 (usual 12); the growth of sales a year 19.71 (usual 8); months from the loan to the first sale 6 (usual 3); the working-capital limit as a share of a full year's sales 6.04 (usual 10); the month the loan is drawn (1 is january) 4 (usual 7); the holiday's interest added to the loan | New |

## What was left silent

The tool answered where it should have spoken: a business that cannot be, answered as if it could; or a verdict with nothing the user can do about it.

| Tool | What | How often | Its least case | Where it stands |
|---|---|---|---|---|
| report | the report answers with this past any end we could think of, and says nothing of it: the working-capital limit as a share of a full year's sales | 104 | The usual business, but the number of monthly instalments 1 (usual 72); the working-capital limit as a share of a full year's sales 200 (usual 10) | New |
| report | what would mend it: a level is missed and no change is offered | 1 | The usual business, but a full year's sales as a multiple of the project's cost 15.71 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 6.42 (usual 30); the costs that do not move with sales, as a share of a full year's sales 3.82 (usual 12); days taken to pay suppliers 348 (usual 20); the working-capital limit as a share of a full year's sales 7.05 (usual 10) | Open, PROVE6: a verdict with nothing the user can do about it |

## What jumped

A rupee's change that moved an answer out of all proportion.

Nothing, in this run.

## Questions

The examiner's questions (SIM22, `engine/prove/questions.ts`): the doubts an appraiser brings to a paper, each a relation between figures the paper already holds, asked of every business's project report. A question is not a verdict: whether an answer is right and strange, or wrong, is a person's call, and Rahul's when it is a lending rule. A question a decision answers is quiet, with its id (`engine/data/prove/examine.json`). Question 1 reads the suggestions, so only the businesses that got the costly readings can raise it. Questions 4, 7 and 8 read what a page and its download hold (a figure as printed, the sliders, who made each figure); a made-up business has neither, so here 4 reads only the engine's own schedule against the facts given, and 7 and 8 are asked of a borrower's paper through `npm run paper`.

| Question | Businesses that raised it | Its least case | What it asked of that case |
|---|---|---|---|
| 1. What binds: the test and the year that set each suggestion | 397 | The usual business, but a full year's sales as a multiple of the project's cost 40 (usual 2.5); the costs that do not move with sales, as a share of a full year's sales 60 (usual 12) | the sales in 2027-28: ₹44,25,84,000 instead of ₹21,60,00,000 is set by DSCR in the lowest year in 2026-27, a year of 6 months of sales (1.28 against 1.25 once put back). |
| 2. A part year carries its own months of each cost | None, in this run |  |  |
| 3. One kind of year, one treatment | None, in this run |  |  |
| 4. As typed, as printed | None, in this run |  |  |
| 5. The order of things: money due before it is earned | None, in this run |  |  |
| 6. Books and tax apart | None, in this run |  |  |
| 7. A suggestion reads what is on the paper | None, in this run |  |  |
| 8. Every figure names its maker | None, in this run |  |  |
| 9. The project's return counts only the project's money | None, in this run |  |  |
| 10. A working-capital limit far above the gap it funds | None, in this run |  |  |
| 11. One base for growth: the price and the costs | None, in this run |  |  |
| 12. The profit the tax sees, bridged from the books | None, in this run |  |  |
| 13. A printed table whose parts miss their total | None, in this run |  |  |
| 14. A proprietor's drawings, neither typed nor said | None, in this run |  |  |

## Mended and kept

Each finding mended has its least case kept in `tests/prove/kept/` and run in every pull request, so it cannot come back.

| Tool | What it was | How often, before the mend | Its least case | The mend |
|---|---|---|---|---|
| cma | the CMA: a sentence holding "₹-" at flags[].text | 2205 of the first 5718 businesses | The usual business, but the growth of sales a year -30 (usual 8) | A true minus before the rupee sign, never "₹-" (`rsText`, `engine/cma.ts`) |
| dscr | the DSCR withholds: The two computations disagree on the loan schedule in FY, so no figures are shown. Please report this. | docs/PROVE.md: 6 of the first 20,000 businesses | The usual business, but the cost of the project 50,00,00,00,000 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 4 (usual 7) | The schedule carries each month’s interest and balance with the digits they round away, and the level instalment from discount factors grown as g + g × q (`engine/schedule.ts` `work`, `levelFrom`); the check takes a late balance as the value of the instalments still to come, never the loan grown less the instalments grown (`engine/dscr-check.ts` `closedForm`) |
| dscr | the DSCR withholds: The two computations disagree on FY, so no figures are shown. Please report this. | docs/PROVE.md: 13 of the first 20,000 businesses | The usual business, but the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 11 (usual 7) | The schedule carries each month’s interest and balance with the digits they round away, and the level instalment from discount factors grown as g + g × q (`engine/schedule.ts` `work`, `levelFrom`); the check takes a late balance as the value of the instalments still to come, never the loan grown less the instalments grown (`engine/dscr-check.ts` `closedForm`) |
| dscr | the DSCR answers with this past any end we could think of, and says nothing of it: the repayment holiday | the proving ground’s odd answers (a 40-year holiday, docs/PROVE.md) | The usual business, but the repayment holiday 480 (usual 6) | A holiday above the longest whole loan lenders commonly allow (`ratios.json` `term.longestMonths`, 180 months) is said on the answer, worked as typed (`engine/odd.ts` `oddHoliday`, through `plan`) |
| dscr | the largest loan withholds: The two computations disagree on FY, so no figures are shown. Please report this. | docs/FINDINGS.md Fd925: 2 of 1,000 businesses | The usual business, but the cost of the project 3,87,22,568 (usual 50,00,000); a full year's sales as a multiple of the project's cost 0 (usual 2.5); the holiday's interest added to the loan | A year’s DSCRs agree also when the cash they part by is under a millionth of a millionth of the profit it is worked from: with no sales and a ₹1 loan, the engine’s cash rounds to ₹0.0000000002 and the check’s is nil (`engine/dscr.ts` `yearRatio`) |
| report | 1. What binds: the test and the year that set each suggestion | 787 of the 5,000 businesses given the costly readings in the run of 05-12-2026, with a part year's balance-sheet ratio setting a suggestion as it stood before SIM22d | The usual business, but the term loan as a share of the cost 100 (usual 70) | SIM22d (D-POL-49): a part year's current ratio, TOL/TNW, debt-equity and covers are shown on its own months and set no suggestion (engine/ratios.ts judgedYears); seed 640's least case, the usual business borrowing the whole cost, had its sales suggestion set by TOL/TNW of 16.75 in 2026-27, six months of sales; judged from 2027-28 it reads 4.48 and meets |
| projections | the projections: a sentence holding "₹-" at flags[].text | 2140 of the first 5718 businesses | The usual business, but the growth of sales a year -30 (usual 8) | The CMA’s `rsText`, read by `engine/projections.ts` |
| report | the report withholds: The two computations disagree on the repayment schedule in FY, so no figures are shown. Please report this. | docs/PROVE.md: 15 of the first 20,000 businesses | The usual business, but the cost of the project 15,02,26,563 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the holiday's interest added to the loan | The schedule carries each month’s interest and balance with the digits they round away, and the level instalment from discount factors grown as g + g × q (`engine/schedule.ts` `work`, `levelFrom`); the check takes a late balance as the value of the instalments still to come, never the loan grown less the instalments grown (`engine/dscr-check.ts` `closedForm`) |
| report | the report withholds: The two computations disagree on FY, so no figures are shown. Please report this. | docs/PROVE.md: 14 of the first 20,000 businesses | The usual business, but the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 11 (usual 7) | The schedule carries each month’s interest and balance with the digits they round away, and the level instalment from discount factors grown as g + g × q (`engine/schedule.ts` `work`, `levelFrom`); the check takes a late balance as the value of the instalments still to come, never the loan grown less the instalments grown (`engine/dscr-check.ts` `closedForm`) |
| report | the report answers with this past any end we could think of, and says nothing of it: the repayment holiday | the proving ground’s odd answers (a 40-year holiday, docs/PROVE.md) | The usual business, but the repayment holiday 480 (usual 6) | A holiday above the longest whole loan lenders commonly allow (`ratios.json` `term.longestMonths`, 180 months) is said on the answer, worked as typed (`engine/odd.ts` `oddHoliday`, through `plan`), on the report’s flags |
| report | the report answers with this past any end we could think of, and says nothing of it: the working-capital limit as a share of a full year's sales | the proving ground’s odd answers (a limit twice the sales, docs/PROVE.md) | The usual business, but the working-capital limit as a share of a full year's sales 200 (usual 10) | A working-capital limit above the first full year’s sales is said on the report’s flags, worked as typed (`engine/odd.ts` `oddLimit`, `report.json` `workingCapital.aboveSales`) |
| report | the report: law T14 (engine/laws.ts) | docs/PROVE.md: 5 of the first 20,000 businesses | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); plant and machinery in the cost 0 (usual 60); the term loan as a share of the cost 79.19 (usual 70); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 59.53 (usual 30); the growth of sales a year 19.71 (usual 8); months from the loan to the first sale 6 (usual 3); the working-capital limit as a share of a full year's sales 6.04 (usual 10); the month the loan is drawn (1 is january) 3 (usual 7); the holiday's interest added to the loan | The law’s three plain comparisons of a loss set off allow a paisa and a billionth of the larger, as `near` and T2 do (`engine/laws.ts` `above`); with it, the schedule above |
| report | the report withholds: The two computations disagree on bepSales in FY, so no figures are shown. Please report this. | 203 of the first 5718 businesses | The usual business, but a full year's sales as a multiple of the project's cost 0 (usual 2.5) | A year with no sales has no break-even in either route (`engine/report-check.ts`); sales typed at nil are asked for, above 0 (`engine/report.ts`) |
| report | the report: a source of finance below nil | 12 of the first 5718 businesses | The usual business, but the term loan as a share of the cost 100 (usual 70); the interest rate 13.28 (usual 10.5); days of stock held 0 (usual 30); the holiday's interest added to the loan | The promoters’ money is never a crumb below nil (`engine/report.ts`) |
| report | 9. The project's return counts only the project's money | docs/FINDINGS.md F9386: 1 of 20,000 businesses | The usual business, but the repayment holiday 360 (usual 6); a full year's sales as a multiple of the project's cost 1.09 (usual 2.5); the growth of sales a year 100 (usual 8); days of stock held 10 (usual 30); days buyers take to pay 0 (usual 30) | Question 9 allows a rupee and a billionth of the largest figure it adds: at ₹21 lakh crore crore a double holds no figure closer than ₹4 (`engine/prove/questions.ts`) |
| report | 9. The project's return counts only the project's money | 600 of the first 3000 businesses, with the project's working capital as it stood before SIM22b | The usual business, but the growth of sales a year -30 (usual 8) | SIM22b (e): the bank's limit counted only up to the gap in the project's own working capital (engine/worth.ts own()); seed 140's sales fall 30% a year, so from 2027-28 its limit of ₹12,50,000 stands above a gap of ₹8,86,986, and the ₹3,63,014 beyond it was the project's inflow |
| report | the project's worth: minus nil at promoters.flows[].amount | 1 of the first 5718 businesses | The usual business, but the cost of the project 91,78,166 (usual 50,00,000); the term loan as a share of the cost 100 (usual 70); the interest rate 14.45 (usual 10.5); the repayment holiday 480 (usual 6); months from the loan to the first sale 24 (usual 3); the working-capital limit as a share of a full year's sales 20.08 (usual 10); the holiday's interest added to the loan | No money of their own reads nil, not minus nil (`engine/worth.ts`) |

## What was refused, and why

Every refusal by its reason. "Of them sensible" counts the businesses with no fact past an end: those are real businesses the tool turns away, the list of features not yet thought of.

| Tool | The reason given | How often | Of them sensible | A sensible case |
|---|---|---|---|---|
| report | the report asks for: The term loan: the holiday ends before the first sales, so an instalment falls due in a year with no sales to set it against. Mend it with a holiday o | 4,551 | 2,970 | The usual business, but months from the loan to the first sale 11 (usual 3) |
| projections | the projections asks for: The term loans’ rate under More options: the books show nil interest on what was owed, so no rate can be read from them | 7,039 | 2,900 | The usual business, but the interest rate 0 (usual 10.5) |
| projections | the projections asks for: The cash-credit rate under More options: the books show no bank borrowing to read it from | 9,617 | 2,884 | The usual business, but the working-capital limit as a share of a full year's sales 0 (usual 10) |
| report | the report asks for: Materials and other variable costs, as a share of sales (%), below # | 7,383 | 2,820 | The usual business, but what is left of each rupee of sales after the costs that move with sales -20 (usual 30) |
| report | the report asks for: Months from the loan to the first sales: sales would start after the loan is repaid | 277 | 187 | The usual business, but the number of monthly instalments 1 (usual 72); months from the loan to the first sale 11 (usual 3) |
| dscr | the DSCR asks for: Number of instalments, # years at most with the holiday | 420 | 140 | The usual business, but the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| report | the report asks for: The term loan: its repayment, # years at most with the holiday | 420 | 140 | The usual business, but the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| dscr | the DSCR asks for: New term loan #: number of instalments, # years at most with the holiday | 311 | 108 | The usual business, but how many term loans the money is taken in 2 (usual 1); the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| projections | the projections asks for: The cash-credit rate under More options: the books show nil interest on the bank borrowing, so no rate can be read from them | 167 | 102 | The usual business, but the cost of the project 1,000 (usual 50,00,000); the working-capital limit as a share of a full year's sales 0.03 (usual 10) |
| dscr | the DSCR withholds: The two computations disagree on the loss carried forward in FY, so no figures are shown. Please report this. | 5 | 4 | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); the term loan as a share of the cost 79.19 (usual 70); how many term loans the money is taken in 10 (usual 1); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 59.53 (usual 30); the growth of sales a year 19.71 (usual 8); the month the loan is drawn (1 is january) 3 (usual 7); the holiday's interest added to the loan |
| dscr | the DSCR asks for: New term loan #: loan amount, above zero | 4,887 | 2 | The usual business, but the cost of the project 1,000 (usual 50,00,000); the term loan as a share of the cost 0.11 (usual 70); how many term loans the money is taken in 2 (usual 1) |
| report | the report withholds: The two computations disagree on the loss carried forward in FY, so no figures are shown. Please report this. | 2 | 1 | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); the term loan as a share of the cost 79.19 (usual 70); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 82.83 (usual 30); the growth of sales a year 19.71 (usual 8); months from the loan to the first sale 6 (usual 3); the working-capital limit as a share of a full year's sales 6.04 (usual 10); the month the loan is drawn (1 is january) 4 (usual 7); the holiday's interest added to the loan |
| dscr | the DSCR asks for: Loan amount, above zero | 7,172 | 0 |  |
| report | the report asks for: The term loan: its amount | 7,172 | 0 |  |
| projections | the projections asks for: Last year’s sales, above # | 4,992 | 0 |  |
| report | the report asks for: Sales in a full first year, above # | 4,992 | 0 |  |
| cma | the CMA's years ahead asks for: The latest audited year’s sales, above # | 4,921 | 0 |  |
| cma | the CMA's years ahead asks for: The latest audited year’s profit and loss and balance sheet, whole | 4,591 | 0 |  |
| report | the report asks for: Days of stock, # to # | 2,547 | 0 |  |
| dscr | the DSCR asks for: Interest rate (% a year), zero or more | 2,462 | 0 |  |
| report | the report asks for: The term loan: its interest rate, #% or more | 2,462 | 0 |  |
| dscr | the DSCR asks for: Number of instalments, a whole number, one or more | 2,454 | 0 |  |
| report | the report asks for: The term loan: the number of instalments | 2,454 | 0 |  |
| report | the report asks for: Days of creditors, # to # | 2,449 | 0 |  |
| projections | the projections asks for: Your growth rate for the years ahead | 2,440 | 0 |  |
| report | the report asks for: Sales: growth a year (%), above −# | 2,440 | 0 |  |
| report | the report asks for: Cost of the project: building and civil works, a figure of # or more | 2,379 | 0 |  |
| report | the report asks for: Cost of the project: furniture and fixtures, a figure of # or more | 2,379 | 0 |  |
| report | the report asks for: Cost of the project: preliminary and pre-operative expenses, a figure of # or more | 2,379 | 0 |  |
| report | the report asks for: Cost of the project: at least one fixed asset other than land | 2,366 | 0 |  |
| dscr | the DSCR asks for: Month the loan is drawn (like FY) | 2,364 | 0 |  |
| projections | the projections asks for: FY (audited): Interest on term loans as a figure of # or more | 2,308 | 0 |  |
| report | the report asks for: Days of debtors, # to # | 2,279 | 0 |  |
| cma | the CMA's years ahead asks for: The sales you expect next year (one audited year gives no growth to carry on) | 2,196 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Creditors for goods, Stock as a figure of # or more | 1,860 | 0 |  |
| eligibility | the eligibility waits for: value | 1,779 | 0 |  |
| dscr | the DSCR asks for: New term loan #: interest rate (% a year), zero or more | 1,756 | 0 |  |
| dscr | the DSCR asks for: New term loan #: number of instalments, a whole number, one or more | 1,660 | 0 |  |
| report | the report asks for: Month the loan is drawn (like FY) | 1,630 | 0 |  |
| dscr | the DSCR asks for: New term loan #: month the loan is drawn (like FY) | 1,619 | 0 |  |
| report | the report asks for: The term loan, subsidy and unsecured loans come to more than the cost of the project | 1,093 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Creditors for goods as a figure of # or more | 234 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Stock as a figure of # or more | 101 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Creditors for goods, Stock as a figure of | 56 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs as a figure of # or more | 20 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Creditors for goods as a figure of # or m | 10 | 0 |  |
| dscr | the largest loan withholds: The two computations disagree on the lowest year, so no figures are shown. Please report this. | 4 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Stock as a figure of # or more | 2 | 0 |  |
| dscr | the DSCR withholds: The two computations disagree on the totals, so no figures are shown. Please report this. | 1 | 0 |  |
| report | the report withholds: The two computations disagree on the totals, so no figures are shown. Please report this. | 1 | 0 |  |

## What stood far from the rest

The lowest and the highest each answer went, with the seed of its business (`worldAt(seed)` makes it again). An answer far from the rest is a place to look, not a fault.

| The answer | Businesses | Lowest | Highest |
|---|---|---|---|
| the report's average DSCR | 62,899 | -11,632 (seed 41525) | 2,61,52,77,65,67,70,806 (seed 1000550000) |
| the largest loan carried, as a share of the loan asked | 3,164 | 0 (seed 1600) | 1,000 (seed 45201) |
| the DSCR page's average DSCR | 86,039 | -13,50,06,50,24,810 (seed 83187) | 56,71,73,08,09,76,86,590 (seed 51322) |
| the DSCR page's largest loan, as a share of the loan asked | 2,231 | 0 (seed 89921) | 1,30,327 (seed 1000550020) |
| the CMA's limit, as a share of the books' sales | 88,292 | 0 (seed 16) | 0.4 (seed 1608) |
| the eligibility's largest loan, as a share of the loan wanted | 44,714 | 0 (seed 79041) | 34,343 (seed 21017) |

## What the answers reached

Counted on the answers, not on the lines of code: each verdict, cause and offer some business reached.

| Reached | Businesses |
|---|---|
| the CMA flags: audited | 88,292 |
| the CMA flags: ceiling | 25,214 |
| the CMA flags: growth | 88,292 |
| the CMA flags: margin-2026-27 | 16,204 |
| the CMA flags: margin-2027-28 | 29,749 |
| the CMA flags: margin-2028-29 | 29,018 |
| the CMA flags: margin-2029-30 | 14,419 |
| the CMA flags: proposed | 71,892 |
| the CMA flags: worth-a3 | 30,630 |
| the CMA flags: worth-est | 22,599 |
| the CMA flags: worth-proj | 26,177 |
| the CMA: answers | 88,292 |
| the CMA: what would mend it: answers | 4,457 |
| the CMA's years ahead: answers | 88,292 |
| the CMA's years ahead: asks for more | 11,708 |
| the DSCR: answers | 86,039 |
| the DSCR: asks for more | 13,955 |
| the DSCR: meets the target | 37,174 |
| the DSCR: misses by average | 460 |
| the DSCR: misses by cash | 26,287 |
| the DSCR: misses by minimum | 22,118 |
| the DSCR: no loan meets the target | 2,069 |
| the DSCR: withholds | 6 |
| the DSCR's largest loan is stopped by: average | 526 |
| the DSCR's largest loan is stopped by: minimum | 1,705 |
| the eligibility waits for: value | 1,779 |
| the eligibility: no room | 2,402 |
| the eligibility: no tenure | 3,863 |
| the eligibility's way: emi | 47,298 |
| the eligibility's way: principal | 35,842 |
| the gap is closed by: holiday | 144 |
| the gap is closed by: own | 327 |
| the gap is closed by: term | 309 |
| the largest loan carried: answers | 3,164 |
| the largest loan is stopped by: cash | 203 |
| the largest loan is stopped by: cost | 972 |
| the largest loan is stopped by: dscrAverage | 398 |
| the largest loan is stopped by: dscrLowest | 1,591 |
| the largest loan: answers | 2,231 |
| the largest loan: carries | 1,536 |
| the largest loan: closable | 617 |
| the largest loan: notAsItStands | 1,011 |
| the largest loan: withholds | 4 |
| the lender's readings: answers | 3,164 |
| the project's worth: answers | 3,164 |
| the projections flag: ceiling | 23,619 |
| the projections flag: gap | 45,130 |
| the projections flag: loss-2026-27 | 951 |
| the projections flag: loss-2027-28 | 2,385 |
| the projections flag: loss-2028-29 | 4,105 |
| the projections flag: loss-2029-30 | 4,561 |
| the projections flag: loss-2030-31 | 3,165 |
| the projections flag: loss-2031-32 | 1,600 |
| the projections flag: loss-left | 31,052 |
| the projections flag: margin | 30,413 |
| the projections flag: margin-2026-27 | 4,353 |
| the projections flag: margin-2027-28 | 6,360 |
| the projections flag: margin-2028-29 | 8,053 |
| the projections flag: margin-2029-30 | 6,369 |
| the projections flag: margin-2030-31 | 3,866 |
| the projections flag: margin-2031-32 | 1,646 |
| the projections flag: worth | 26,271 |
| the projections flag: worth-last | 28,265 |
| the projections: answers | 79,763 |
| the projections: asks for more | 20,237 |
| the report misses: currentRatio | 1,118 |
| the report misses: debtEquity | 947 |
| the report misses: dscrAverage | 1,339 |
| the report misses: dscrLowest | 1,567 |
| the report misses: facr | 1,177 |
| the report misses: interestCover | 1,575 |
| the report misses: tolTnw | 1,045 |
| the report offers: collateral | 702 |
| the report offers: costs | 851 |
| the report offers: instalments | 614 |
| the report offers: loan | 1,975 |
| the report offers: moratorium | 611 |
| the report offers: rate | 851 |
| the report offers: sales | 2,690 |
| the report offers: wc | 546 |
| the report: a level missed | 2,313 |
| the report: a part first year | 58,218 |
| the report: answers | 62,899 |
| the report: asks for more | 37,098 |
| the report: cash runs short | 26,845 |
| the report: every level met | 851 |
| the report: withholds | 3 |
| the what-if table: answers | 3,164 |
| what would mend it: answers | 3,164 |

**No business reached:** the gap is closed by: use; the gap is closed by: price; the report misses: securityCover; the DSCR's largest loan is stopped by: cash; the eligibility's way: tiered; the eligibility's way: ends; the eligibility's way: retire; the eligibility's way: step; the eligibility's way: down; the eligibility's way: balloon; the eligibility's way: bullet. Some are out of this generator's reach by its make (a price or a use closes a gap only when sales are typed by capacity and price; the eligibility's other ways wait for facts it does not give).

## What this cannot tell

- That a figure is right: only worked cases from outside the model do that (CLAUDE.md 15).
- Anything about a tool it does not run: the estimate, the papers and the pages.
- A fault both routes share: a check here is a relation or a second route, and a choice made the same way on both passes it.
