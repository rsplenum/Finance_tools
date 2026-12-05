# The proving ground: how today's tools cope with generated businesses

Written by `npm run prove` on 05-12-2026 (SIM21, D-TECH-132). Never edit by hand: run it again.

**1,00,000 made-up businesses** went through the five tools (the project report, the DSCR, the CMA, the projections, the eligibility): 2,566 at the ends (every two facts at every pair of their least, usual, most and one step beyond), 10,000 found by the hunt (a climb towards trouble), the rest by chance, most of them of a kind (maker, trader, service and so on). 5,000 of them also got the costly readings (what would mend it, the largest loan, the what-if, the project's worth).

Every business here is made up by a seeded generator; none is, or is drawn from, a real one. The ranges are our own (`engine/data/prove/`), marked illustrative. This report never says a figure is right: it says where the tools stop, contradict themselves, turn a business away or say nothing.

| | Kinds of finding | Times seen (a business can show several) |
|---|---|---|
| What broke | 3 | 23 |
| What disagreed | 1 | 5 |
| What was refused, and why | 52 | 1,62,499 |
| What was left silent | 4 | 5,782 |
| What jumped | 0 | 0 |
| Questions | 1 | 787 |

## What broke

A tool stopped with an error, gave a figure that is not a number, wrote a sentence a person cannot read ("₹-"), went below nil where nothing can, or took too long.

| Tool | What | How often | Its least case | Where it stands |
|---|---|---|---|---|
| dscr | the largest loan: too slow | 3 | The usual business, but the cost of the project 3,31,58,38,729 (usual 50,00,000); plant and machinery in the cost 58.1 (usual 60); the term loan as a share of the cost 53.25 (usual 70); how many term loans the money is taken in 16 (usual 1); the interest rate 9.38 (usual 10.5); the repayment holiday 480 (usual 6); the number of monthly instalments 65 (usual 72); a full year's sales as a multiple of the project's cost 1.03 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 95 (usual 30); the costs that do not move with sales, as a share of a full year's sales 18.62 (usual 12); the growth of sales a year 11.22 (usual 8); months from the loan to the first sale 7 (usual 3); days of stock held 11 (usual 30); days buyers take to pay 53 (usual 30); days taken to pay suppliers 55 (usual 20); the working-capital limit as a share of a full year's sales 4.25 (usual 10); the owner's age 46 (usual 40); asking for a personal loan | Open, PROVE4: past five seconds with 40 loans and a 40-year holiday, both past the ends |
| dscr | the largest loan, checked: too slow | 1 | The usual business, but the cost of the project 50,00,00,00,000 (usual 50,00,000); plant and machinery in the cost 69.13 (usual 60); the term loan as a share of the cost 65.45 (usual 70); how many term loans the money is taken in 40 (usual 1); the interest rate 14.6 (usual 10.5); the repayment holiday 480 (usual 6); the number of monthly instalments 95 (usual 72); a full year's sales as a multiple of the project's cost 1.12 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 19.59 (usual 30); the costs that do not move with sales, as a share of a full year's sales 9.96 (usual 12); the growth of sales a year 13.37 (usual 8); months from the loan to the first sale 9 (usual 3); days of stock held 40 (usual 30); days buyers take to pay 73 (usual 30); days taken to pay suppliers 14 (usual 20); the working-capital limit as a share of a full year's sales 13.44 (usual 10); loans already running, as a share of the project's cost 24.33 (usual 0); the month the loan is drawn (1 is january) 8 (usual 7); the owner's age 39 (usual 40); run by a firm; asking for a vehicle loan | Open, PROVE4: the same business, its largest loan worked again |
| report | the largest loan carried: too slow | 19 | The usual business, but the cost of the project 5,76,59,644 (usual 50,00,000); plant and machinery in the cost 70.52 (usual 60); the term loan as a share of the cost 74.93 (usual 70); the interest rate 8.36 (usual 10.5); the repayment holiday 1 (usual 6); the number of monthly instalments 37 (usual 72); a full year's sales as a multiple of the project's cost 0.46 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 21.1 (usual 30); the costs that do not move with sales, as a share of a full year's sales 19.88 (usual 12); the growth of sales a year 19.1 (usual 8); months from the loan to the first sale 9 (usual 3); days of stock held 224 (usual 30); days buyers take to pay 15 (usual 30); days taken to pay suppliers 1 (usual 20); the working-capital limit as a share of a full year's sales 4.47 (usual 10); the month the loan is drawn (1 is january) 4 (usual 7); the owner's age 45 (usual 40); run by a firm; asking for a personal loan | Open, PROVE4: four to five seconds on a sensible business, past five on a busy machine |

## What disagreed

Two readings of the same business that must agree and did not: a law of `engine/laws.ts`, one tool against another, a figure put back into the tool that gave it, or a pair of businesses that must give the same answer.

| Tool | What | How often | Its least case | Where it stands |
|---|---|---|---|---|
| report | the report: law T14 (engine/laws.ts) | 5 | The usual business, but the cost of the project 15,31,28,31,112 (usual 50,00,000); plant and machinery in the cost 0 (usual 60); the term loan as a share of the cost 79.19 (usual 70); the interest rate 36 (usual 10.5); the repayment holiday 360 (usual 6); the number of monthly instalments 119 (usual 72); a full year's sales as a multiple of the project's cost 40 (usual 2.5); what is left of each rupee of sales after the costs that move with sales 59.53 (usual 30); the growth of sales a year 19.71 (usual 8); months from the loan to the first sale 6 (usual 3); the working-capital limit as a share of a full year's sales 6.04 (usual 10); the month the loan is drawn (1 is january) 3 (usual 7); the holiday's interest added to the loan | Open, PROVE2: 4 paise on ₹1.5 lakh crore crore in 2064-65: the law’s allowance for a loss set off takes no account of size |

## What was left silent

The tool answered where it should have spoken: a business that cannot be, answered as if it could; or a verdict with nothing the user can do about it.

| Tool | What | How often | Its least case | Where it stands |
|---|---|---|---|---|
| dscr | the DSCR answers with this past any end we could think of, and says nothing of it: the repayment holiday | 2,199 | The usual business, but the repayment holiday 480 (usual 6) | Open, PROVE5: Rahul’s word: a word on the answer, never a refusal (rule 16) |
| report | the report answers with this past any end we could think of, and says nothing of it: the repayment holiday | 1,793 | The usual business, but the repayment holiday 480 (usual 6) | Open, PROVE5: Rahul’s word, as for the DSCR |
| report | the report answers with this past any end we could think of, and says nothing of it: the working-capital limit as a share of a full year's sales | 1,786 | The usual business, but the working-capital limit as a share of a full year's sales 200 (usual 10) | Open, PROVE5: Rahul’s word: a limit twice the sales |
| report | what would mend it: a level is missed and no change is offered | 4 | The usual business, but the term loan as a share of the cost 43.59 (usual 70); months from the loan to the first sale 10 (usual 3); days taken to pay suppliers 365 (usual 20); the month the loan is drawn (1 is january) 4 (usual 7) | Open, PROVE5: a verdict with nothing the user can do about it |

## What jumped

A rupee's change that moved an answer out of all proportion.

Nothing, in this run.

## Questions

The examiner's questions (SIM22, `engine/prove/questions.ts`): the doubts an appraiser brings to a paper, each a relation between figures the paper already holds, asked of every business's project report. A question is not a verdict: whether an answer is right and strange, or wrong, is a person's call, and Rahul's when it is a lending rule. A question a decision answers is quiet, with its id (`engine/data/prove/examine.json`). Question 1 reads the suggestions, so only the businesses that got the costly readings can raise it. Questions 4, 7 and 8 read what a page and its download hold (a figure as printed, the sliders, who made each figure); a made-up business has neither, so here 4 reads only the engine's own schedule against the facts given, and 7 and 8 are asked of a borrower's paper through `npm run paper`.

| Question | Businesses that raised it | Its least case | What it asked of that case |
|---|---|---|---|
| 1. What binds: the test and the year that set each suggestion | 787 | The usual business, but the term loan as a share of the cost 100 (usual 70) | the sales in 2027-28: ₹1,83,46,500 instead of ₹1,35,00,000 is set by Total outside liabilities ÷ tangible net worth in 2026-27, a year of 6 months of sales (5.00 against 5.00 once put back). |
| 2. A part year carries its own months of each cost | None, in this run |  |  |
| 3. One kind of year, one treatment | None, in this run |  |  |
| 4. As typed, as printed | None, in this run |  |  |
| 5. The order of things: money due before it is earned | None, in this run |  |  |
| 6. Books and tax apart | None, in this run |  |  |
| 7. A suggestion reads what is on the paper | None, in this run |  |  |
| 8. Every figure names its maker | None, in this run |  |  |

## Mended and kept

Each finding mended has its least case kept in `tests/prove/kept/` and run in every pull request, so it cannot come back.

| Tool | What it was | How often, before the mend | Its least case | The mend |
|---|---|---|---|---|
| cma | the CMA: a sentence holding "₹-" at flags[].text | 2205 of the first 5718 businesses | The usual business, but the growth of sales a year -30 (usual 8) | A true minus before the rupee sign, never "₹-" (`rsText`, `engine/cma.ts`) |
| projections | the projections: a sentence holding "₹-" at flags[].text | 2140 of the first 5718 businesses | The usual business, but the growth of sales a year -30 (usual 8) | The CMA’s `rsText`, read by `engine/projections.ts` |
| report | the report withholds: The two computations disagree on bepSales in FY, so no figures are shown. Please report this. | 203 of the first 5718 businesses | The usual business, but a full year's sales as a multiple of the project's cost 0 (usual 2.5) | A year with no sales has no break-even in either route (`engine/report-check.ts`); sales typed at nil are asked for, above 0 (`engine/report.ts`) |
| report | the report: a source of finance below nil | 12 of the first 5718 businesses | The usual business, but the term loan as a share of the cost 100 (usual 70); the interest rate 13.28 (usual 10.5); days of stock held 0 (usual 30); the holiday's interest added to the loan | The promoters’ money is never a crumb below nil (`engine/report.ts`) |
| report | the project's worth: minus nil at promoters.flows[].amount | 1 of the first 5718 businesses | The usual business, but the cost of the project 91,78,166 (usual 50,00,000); the term loan as a share of the cost 100 (usual 70); the interest rate 14.45 (usual 10.5); the repayment holiday 480 (usual 6); months from the loan to the first sale 24 (usual 3); the working-capital limit as a share of a full year's sales 20.08 (usual 10); the holiday's interest added to the loan | No money of their own reads nil, not minus nil (`engine/worth.ts`) |

## What was refused, and why

Every refusal by its reason. "Of them sensible" counts the businesses with no fact past an end: those are real businesses the tool turns away, the list of features not yet thought of.

| Tool | The reason given | How often | Of them sensible | A sensible case |
|---|---|---|---|---|
| eligibility | the eligibility waits for: income | 46,500 | 24,677 | The usual business, but what is left of each rupee of sales after the costs that move with sales -20 (usual 30) |
| report | the report asks for: Figures for FY: an instalment falls due then | 4,661 | 2,963 | The usual business, but months from the loan to the first sale 11 (usual 3) |
| projections | the projections asks for: The term loans’ rate under More options: the books show nil interest on what was owed, so no rate can be read from them | 7,040 | 2,900 | The usual business, but the interest rate 0 (usual 10.5) |
| projections | the projections asks for: The cash-credit rate under More options: the books show no bank borrowing to read it from | 9,578 | 2,843 | The usual business, but the working-capital limit as a share of a full year's sales 0 (usual 10) |
| report | the report asks for: Materials and other variable costs, as a share of sales (%), below # | 7,354 | 2,814 | The usual business, but what is left of each rupee of sales after the costs that move with sales -20 (usual 30) |
| report | the report asks for: Months from the loan to the first sales: sales would start after the loan is repaid | 275 | 179 | The usual business, but the number of monthly instalments 1 (usual 72); months from the loan to the first sale 11 (usual 3) |
| dscr | the DSCR asks for: Number of instalments, # years at most with the holiday | 420 | 140 | The usual business, but the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| report | the report asks for: The term loan: its repayment, # years at most with the holiday | 420 | 140 | The usual business, but the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| dscr | the DSCR asks for: New term loan #: number of instalments, # years at most with the holiday | 311 | 108 | The usual business, but how many term loans the money is taken in 2 (usual 1); the repayment holiday 360 (usual 6); the number of monthly instalments 360 (usual 72) |
| projections | the projections asks for: The cash-credit rate under More options: the books show nil interest on the bank borrowing, so no rate can be read from them | 168 | 103 | The usual business, but the cost of the project 1,000 (usual 50,00,000); the working-capital limit as a share of a full year's sales 0.03 (usual 10) |
| report | the report withholds: The two computations disagree on the repayment schedule in FY, so no figures are shown. Please report this. | 15 | 13 | The usual business, but the cost of the project 15,02,26,563 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the holiday's interest added to the loan |
| report | the report withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 14 | 13 | The usual business, but the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 11 (usual 7) |
| dscr | the DSCR withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 13 | 12 | The usual business, but the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 11 (usual 7) |
| dscr | the DSCR withholds: The two computations disagree on the loan schedule in FY, so no figures are shown. Please report this. | 6 | 5 | The usual business, but the cost of the project 50,00,00,00,000 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 4 (usual 7) |
| dscr | the DSCR asks for: New term loan #: loan amount, above zero | 4,887 | 2 | The usual business, but the cost of the project 1,000 (usual 50,00,000); the term loan as a share of the cost 0.11 (usual 70); how many term loans the money is taken in 2 (usual 1) |
| dscr | the DSCR withholds: The two computations disagree on the tax in FY, so no figures are shown. Please report this. | 1 | 1 | The usual business, but the cost of the project 15,02,26,563 (usual 50,00,000); the interest rate 36 (usual 10.5); the repayment holiday 24 (usual 6); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 4 (usual 7); the holiday's interest added to the loan |
| dscr | the DSCR asks for: Loan amount, above zero | 7,172 | 0 |  |
| report | the report asks for: The term loan: its amount | 7,172 | 0 |  |
| projections | the projections asks for: Last year’s sales, above # | 4,969 | 0 |  |
| report | the report asks for: Sales in a full first year, above # | 4,969 | 0 |  |
| cma | the CMA's years ahead asks for: The latest audited year’s sales, above # | 4,898 | 0 |  |
| cma | the CMA's years ahead asks for: The latest audited year’s profit and loss and balance sheet, whole | 4,581 | 0 |  |
| report | the report asks for: Days of stock, # to # | 2,522 | 0 |  |
| dscr | the DSCR asks for: Interest rate (% a year), zero or more | 2,462 | 0 |  |
| projections | the projections asks for: Your growth rate for the years ahead | 2,459 | 0 |  |
| dscr | the DSCR asks for: Number of instalments, a whole number, one or more | 2,454 | 0 |  |
| report | the report asks for: The term loan: the number of instalments | 2,454 | 0 |  |
| report | the report asks for: Days of creditors, # to # | 2,406 | 0 |  |
| report | the report asks for: Cost of the project: building and civil works, a figure of # or more | 2,397 | 0 |  |
| report | the report asks for: Cost of the project: furniture and fixtures, a figure of # or more | 2,397 | 0 |  |
| report | the report asks for: Cost of the project: preliminary and pre-operative expenses, a figure of # or more | 2,397 | 0 |  |
| report | the report asks for: Cost of the project: at least one fixed asset other than land | 2,366 | 0 |  |
| dscr | the DSCR asks for: Month the loan is drawn (like FY) | 2,364 | 0 |  |
| projections | the projections asks for: FY (audited): Interest on term loans as a figure of # or more | 2,308 | 0 |  |
| report | the report asks for: Days of debtors, # to # | 2,267 | 0 |  |
| cma | the CMA's years ahead asks for: The sales you expect next year (one audited year gives no growth to carry on) | 2,215 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Creditors for goods, Stock as a figure of # or more | 1,851 | 0 |  |
| eligibility | the eligibility waits for: value | 1,779 | 0 |  |
| dscr | the DSCR asks for: New term loan #: interest rate (% a year), zero or more | 1,756 | 0 |  |
| report | the report asks for: Month the loan is drawn (like FY) | 1,721 | 0 |  |
| report | the report asks for: Interest rate (% a year), zero or more | 1,682 | 0 |  |
| dscr | the DSCR asks for: New term loan #: number of instalments, a whole number, one or more | 1,660 | 0 |  |
| dscr | the DSCR asks for: New term loan #: month the loan is drawn (like FY) | 1,619 | 0 |  |
| report | the report asks for: The term loan, subsidy and unsecured loans come to more than the cost of the project | 1,111 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Creditors for goods as a figure of # or more | 233 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Stock as a figure of # or more | 101 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Creditors for goods, Stock as a figure of | 56 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs as a figure of # or more | 20 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Creditors for goods as a figure of # or m | 10 | 0 |  |
| dscr | the largest loan withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 5 | 0 |  |
| projections | the projections asks for: FY (audited): Raw materials and goods consumed, Wages, power and other direct costs, Interest on term loans, Stock as a figure of # or more | 2 | 0 |  |
| report | the report withholds: The two computations disagree on the totals, so no figures are shown. Please report this. | 1 | 0 |  |

## What stood far from the rest

The lowest and the highest each answer went, with the seed of its business (`worldAt(seed)` makes it again). An answer far from the rest is a place to look, not a fault.

| The answer | Businesses | Lowest | Highest |
|---|---|---|---|
| the report's average DSCR | 64,545 | -11,632 (seed 41525) | 9,48,51,61,54,09,69,054 (seed 1000550003) |
| the largest loan carried, as a share of the loan asked | 3,236 | 0 (seed 1600) | 1,000 (seed 45201) |
| the DSCR page's average DSCR | 86,025 | -13,50,06,50,24,810 (seed 83187) | 56,71,73,08,09,76,86,664 (seed 51322) |
| the DSCR page's largest loan, as a share of the loan asked | 2,239 | 0 (seed 89921) | 40,288 (seed 27043) |
| the CMA's limit, as a share of the books' sales | 88,306 | 0 (seed 16) | 0.4 (seed 1608) |
| the eligibility's largest loan, as a share of the loan wanted | 44,668 | 0 (seed 79041) | 34,343 (seed 21017) |

## What the answers reached

Counted on the answers, not on the lines of code: each verdict, cause and offer some business reached.

| Reached | Businesses |
|---|---|
| the CMA flags: audited | 88,306 |
| the CMA flags: ceiling | 25,194 |
| the CMA flags: growth | 88,306 |
| the CMA flags: margin-2026-27 | 16,239 |
| the CMA flags: margin-2027-28 | 29,833 |
| the CMA flags: margin-2028-29 | 29,108 |
| the CMA flags: margin-2029-30 | 14,439 |
| the CMA flags: proposed | 71,960 |
| the CMA flags: worth-a3 | 30,721 |
| the CMA flags: worth-est | 22,692 |
| the CMA flags: worth-proj | 26,282 |
| the CMA: answers | 88,306 |
| the CMA: what would mend it: answers | 4,456 |
| the CMA's years ahead: answers | 88,306 |
| the CMA's years ahead: asks for more | 11,694 |
| the DSCR: answers | 86,025 |
| the DSCR: asks for more | 13,955 |
| the DSCR: meets the target | 37,244 |
| the DSCR: misses by average | 436 |
| the DSCR: misses by cash | 26,309 |
| the DSCR: misses by minimum | 22,036 |
| the DSCR: no loan meets the target | 2,061 |
| the DSCR: withholds | 20 |
| the DSCR's largest loan is stopped by: average | 525 |
| the DSCR's largest loan is stopped by: minimum | 1,714 |
| the eligibility waits for: income | 46,500 |
| the eligibility waits for: value | 1,779 |
| the eligibility: no room | 2,394 |
| the eligibility: no tenure | 3,854 |
| the eligibility's way: emi | 47,252 |
| the eligibility's way: principal | 35,806 |
| the gap is closed by: holiday | 148 |
| the gap is closed by: own | 328 |
| the gap is closed by: term | 310 |
| the largest loan carried: answers | 3,236 |
| the largest loan is stopped by: cash | 202 |
| the largest loan is stopped by: cost | 986 |
| the largest loan is stopped by: dscrAverage | 399 |
| the largest loan is stopped by: dscrLowest | 1,649 |
| the largest loan: answers | 2,239 |
| the largest loan: carries | 1,531 |
| the largest loan: closable | 622 |
| the largest loan: notAsItStands | 1,083 |
| the largest loan: withholds | 5 |
| the lender's readings: answers | 3,236 |
| the project's worth: answers | 3,236 |
| the projections flag: ceiling | 23,601 |
| the projections flag: gap | 45,164 |
| the projections flag: loss-2026-27 | 953 |
| the projections flag: loss-2027-28 | 2,393 |
| the projections flag: loss-2028-29 | 4,133 |
| the projections flag: loss-2029-30 | 4,585 |
| the projections flag: loss-2030-31 | 3,205 |
| the projections flag: loss-2031-32 | 1,629 |
| the projections flag: loss-left | 31,102 |
| the projections flag: margin-2026-27 | 14,672 |
| the projections flag: margin-2027-28 | 26,811 |
| the projections flag: margin-2028-29 | 38,573 |
| the projections flag: margin-2029-30 | 36,885 |
| the projections flag: margin-2030-31 | 24,067 |
| the projections flag: margin-2031-32 | 11,726 |
| the projections flag: worth | 26,365 |
| the projections flag: worth-last | 28,355 |
| the projections: answers | 79,792 |
| the projections: asks for more | 20,208 |
| the report misses: currentRatio | 1,387 |
| the report misses: debtEquity | 1,056 |
| the report misses: dscrAverage | 1,408 |
| the report misses: dscrLowest | 1,637 |
| the report misses: facr | 1,265 |
| the report misses: interestCover | 1,645 |
| the report misses: tolTnw | 1,209 |
| the report offers: collateral | 733 |
| the report offers: costs | 777 |
| the report offers: instalments | 616 |
| the report offers: loan | 2,066 |
| the report offers: moratorium | 622 |
| the report offers: rate | 777 |
| the report offers: sales | 2,781 |
| the report offers: wc | 694 |
| the report: a level missed | 2,459 |
| the report: a part first year | 59,755 |
| the report: answers | 64,545 |
| the report: asks for more | 35,425 |
| the report: cash runs short | 28,394 |
| the report: every level met | 777 |
| the report: withholds | 30 |
| the what-if table: answers | 3,236 |
| what would mend it: answers | 3,236 |

**No business reached:** the gap is closed by: use; the gap is closed by: price; the report misses: securityCover; the DSCR's largest loan is stopped by: cash; the eligibility's way: tiered; the eligibility's way: ends; the eligibility's way: retire; the eligibility's way: step; the eligibility's way: down; the eligibility's way: balloon; the eligibility's way: bullet. Some are out of this generator's reach by its make (a price or a use closes a gap only when sales are typed by capacity and price; the eligibility's other ways wait for facts it does not give).

## What this cannot tell

- That a figure is right: only worked cases from outside the model do that (CLAUDE.md 15).
- Anything about a tool it does not run: the estimate, the papers and the pages.
- A fault both routes share: a check here is a relation or a second route, and a choice made the same way on both passes it.
