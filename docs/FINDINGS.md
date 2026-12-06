# The shortcomings report

Written by `npm run find` on 06-12-2026 (FIND1, D-TECH-133). Never edit by hand: run it again. Each finding's id stays the same from run to run while its words do; `npm run find -- again <id>` repeats an engine finding on its case, and a page finding's own command walks its journey again.

**Read from:** 20,000 made-up businesses through the report, the DSCR, the CMA, the projections and the eligibility; the journeys (13 a tool, way and width) through the DSCR, the report, the estimate and the CMA at 390 and 1440 px. Every business is made up by a seeded generator and every journey is a robot's; none is a real one. This list never says a figure is right: only worked cases from outside the model do that (CLAUDE.md 15).

**How it is ranked:** each finding's score is how bad one instance is (1 to 10: a tool that stops 10, two readings that disagree 9, a script error on a page 9, figures withheld because the two routes disagree 8, a sentence no one can read 7, a jump 7, a fact past any end answered in silence 6, an appraiser's question 5, a real business turned away 4; page rules 3 to 7) times one plus the tenth-power of how often it was seen (the log, so a fault seen a thousand times outranks one seen once, but never a worse one by count alone). A refusal counts only its sensible businesses.

| Head | Findings | New | Times seen |
|---|---|---|---|
| What we ask (collection) | 9 | 0 | 8,045 |
| What we work out (processing) | 7 | 0 | 88 |
| What we show (presentation) | 1 | 0 | 1 |

## The ten to mend first

| # | Id | Head | Tool | What | Seen | Where it stands |
|---|---|---|---|---|---|---|
| 1 | Ff31d | collection | dscr | the DSCR answers with this past any end we could think of, and says nothing of it: the repayment holiday | 465 | Row PROVE5: Rahul’s word: a word on the answer, never a refusal (rule 16) |
| 2 | Fd891 | collection | report | the report answers with this past any end we could think of, and says nothing of it: the repayment holiday | 372 | Row PROVE5: Rahul’s word, as for the DSCR |
| 3 | Fc493 | collection | report | the report answers with this past any end we could think of, and says nothing of it: the working-capital limit as a share of a full year's sales | 357 | Row PROVE5: Rahul’s word: a limit twice the sales |
| 4 | F5465 | collection | eligibility | the eligibility waits for: income | 4,622 | Row PROVE3: a business with no income to count is told the eligibility waits for income |
| 5 | F4b64 | collection | report | the report asks for: Figures for FY: an instalment falls due then | 576 | Row FIND2: an ordinary business whose first instalment falls before its first sale (11 months to build, a 6-month holiday) is asked for that year's figures instead of having it projected |
| 6 | F5fa2 | collection | report | the report asks for: Materials and other variable costs, as a share of sales (%), below # | 550 | Row FIND3: a business that loses on every sale is refused at the field; it should get the verdict in plain words |
| 7 | Fdb34 | collection | projections | the projections asks for: The term loans’ rate under More options: the books show nil interest on what was owed, so no rate can be read from them | 549 | Row FIND4: an interest-free term loan: the projections ask for a rate the loan does not have |
| 8 | Fa87f | collection | projections | the projections asks for: The cash-credit rate under More options: the books show no bank borrowing to read it from | 540 | Row FIND4: no bank borrowing: the projections ask for a cash-credit rate before any limit is projected |
| 9 | Fbde0 | processing | report | 1. What binds: the test and the year that set each suggestion | 74 | Row FIND5: a sales target doubled to mend the DSCR of a part first year (6 months of sales) |
| 10 | F443b | processing | report | the report withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 4 | Row PROVE2: 36% over 360 months with a holiday |

## What we ask (collection)

A real business turned away or asked for what it cannot give (a sensible case: no fact past an end), a fact past any end taken without a word, a page that refuses an answer in silence. The cure is usually a question asked differently, a choice offered, or a line on the answer.

| Id | Score | Tool | What | Seen | Its case | Again | Where it stands |
|---|---|---|---|---|---|---|---|
| Ff31d | 22.01 | dscr | the DSCR answers with this past any end we could think of, and says nothing of it: the repayment holiday | 465 of 20,000 businesses | The usual business, but the repayment holiday 480 (usual 6) | `npm run find -- again Ff31d` | Row PROVE5: Rahul’s word: a word on the answer, never a refusal (rule 16) |
| Fd891 | 21.43 | report | the report answers with this past any end we could think of, and says nothing of it: the repayment holiday | 372 of 20,000 businesses | The usual business, but the repayment holiday 480 (usual 6) | `npm run find -- again Fd891` | Row PROVE5: Rahul’s word, as for the DSCR |
| Fc493 | 21.32 | report | the report answers with this past any end we could think of, and says nothing of it: the working-capital limit as a share of a full year's sales | 357 of 20,000 businesses | The usual business, but the working-capital limit as a share of a full year's sales 200 (usual 10) | `npm run find -- again Fc493` | Row PROVE5: Rahul’s word: a limit twice the sales |
| F5465 | 18.66 | eligibility | the eligibility waits for: income | 4,622 of 20,000 businesses | The usual business, but what is left of each rupee of sales after the costs that move with sales -20 (usual 30) | `npm run find -- again F5465` | Row PROVE3: a business with no income to count is told the eligibility waits for income |
| F4b64 | 15.04 | report | the report asks for: Figures for FY: an instalment falls due then | 576 of 20,000 businesses | The usual business, but months from the loan to the first sale 11 (usual 3) | `npm run find -- again F4b64` | Row FIND2: an ordinary business whose first instalment falls before its first sale (11 months to build, a 6-month holiday) is asked for that year's figures instead of having it projected |
| F5fa2 | 14.96 | report | the report asks for: Materials and other variable costs, as a share of sales (%), below # | 550 of 20,000 businesses | The usual business, but what is left of each rupee of sales after the costs that move with sales -20 (usual 30) | `npm run find -- again F5fa2` | Row FIND3: a business that loses on every sale is refused at the field; it should get the verdict in plain words |
| Fdb34 | 14.96 | projections | the projections asks for: The term loans’ rate under More options: the books show nil interest on what was owed, so no rate can be read from them | 549 of 20,000 businesses | The usual business, but the interest rate 0 (usual 10.5) | `npm run find -- again Fdb34` | Row FIND4: an interest-free term loan: the projections ask for a rate the loan does not have |
| Fa87f | 14.93 | projections | the projections asks for: The cash-credit rate under More options: the books show no bank borrowing to read it from | 540 of 20,000 businesses | The usual business, but the working-capital limit as a share of a full year's sales 0 (usual 10) | `npm run find -- again Fa87f` | Row FIND4: no bank borrowing: the projections ask for a cash-credit rate before any limit is projected |
| F2a97 | 8.7 | projections | the projections asks for: The cash-credit rate under More options: the books show nil interest on the bank borrowing, so no rate can be read from them | 14 of 20,000 businesses | The usual business, but the cost of the project 1,000 (usual 50,00,000); a full year's sales as a multiple of the project's cost 0.05 (usual 2.5); the working-capital limit as a share of a full year's sales 8.25 (usual 10) | `npm run find -- again F2a97` | Row FIND4: the same, with a limit too small to show interest |

## What we work out (processing)

A tool that stops, is too slow, goes below nil where nothing can, contradicts itself or another tool, jumps out of proportion, withholds because its two routes disagree, or raises an appraiser's question on its own figures. The cure is in `engine/`, with an outside worked case (CLAUDE.md 15).

| Id | Score | Tool | What | Seen | Its case | Again | Where it stands |
|---|---|---|---|---|---|---|---|
| Fbde0 | 14.38 | report | 1. What binds: the test and the year that set each suggestion: the sales in 2027-28: ₹44,25,84,000 instead of ₹21,60,00,000 is set by DSCR in the lowest year in 2026-27, a year of 6 months of sales (1.28 against 1.25 once put back). | 74 of 1,000 businesses | The usual business, but a full year's sales as a multiple of the project's cost 40 (usual 2.5); the costs that do not move with sales, as a share of a full year's sales 60 (usual 12) | `npm run find -- again Fbde0` | Row FIND5: a sales target doubled to mend the DSCR of a part first year (6 months of sales) |
| F443b | 13.59 | report | the report withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 4 of 20,000 businesses | The usual business, but the interest rate 36 (usual 10.5); the repayment holiday 23 (usual 6); the number of monthly instalments 360 (usual 72) | `npm run find -- again F443b` | Row PROVE2: 36% over 360 months with a holiday |
| F780f | 13.59 | dscr | the DSCR withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 4 of 20,000 businesses | The usual business, but the interest rate 36 (usual 10.5); the repayment holiday 23 (usual 6); the number of monthly instalments 360 (usual 72) | `npm run find -- again F780f` | Row PROVE2: the same business on the DSCR |
| F4639 | 11.82 | report | the report withholds: The two computations disagree on the repayment schedule in FY, so no figures are shown. Please report this. | 2 of 20,000 businesses | The usual business, but the cost of the project 28,70,08,623 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72) | `npm run find -- again F4639` | Row PROVE2: 36% over 360 months on ₹28.7 crore |
| Fd925 | 11.82 | dscr | the largest loan withholds: The two computations disagree on FY, so no figures are shown. Please report this. | 2 of 1,000 businesses | The usual business, but the cost of the project 3,87,22,568 (usual 50,00,000); a full year's sales as a multiple of the project's cost 0 (usual 2.5); the holiday's interest added to the loan | `npm run find -- again Fd925` | Row PROVE2: the largest loan of a business with no sales and the holiday's interest added |
| F10e4 | 10.41 | dscr | the DSCR withholds: The two computations disagree on the loan schedule in FY, so no figures are shown. Please report this. | 1 of 20,000 businesses | The usual business, but the cost of the project 20,77,88,17,363 (usual 50,00,000); the interest rate 36 (usual 10.5); the number of monthly instalments 360 (usual 72); the month the loan is drawn (1 is january) 3 (usual 7) | `npm run find -- again F10e4` | Row PROVE2: 36% over 360 months on ₹2,077 crore |
| F9386 | 6.51 | report | 9. The project's return counts only the project's money: In 2060-61 the project's flow is ₹21,91,74,49,58,99,94,424 against cash available of ₹21,01,96,24,91,96,25,108: ₹2 of the bank's limit beyond the gap (stock and debtors less creditors, ₹-1,79,56,49,34 | 1 of 20,000 businesses | The usual business, but the repayment holiday 360 (usual 6); a full year's sales as a multiple of the project's cost 1.09 (usual 2.5); the growth of sales a year 100 (usual 8); days of stock held 10 (usual 30); days buyers take to pay 0 (usual 30) | `npm run find -- again F9386` | Row PROVE2: ₹2 on ₹21 lakh crore crore in 2060-61: a tolerance that takes no account of size |

## What we show (presentation)

A sentence a person cannot read, a printed figure that is not what was typed or misses its total, and every rule the journeys hold a screen to (`scripts/journeys.mjs`). The cure is on the page or the paper.

| Id | Score | Tool | What | Seen | Its case | Again | Where it stands |
|---|---|---|---|---|---|---|---|
| Fed8a | 6.51 | dscr | switch: on arriving, the switch is out of view or under the top bar (32 px from the top) (Simple, answer, at 1440 px) | 1 of 5,512 screens | After 25 steps: Back → tap A business → Escape → tap report-undo → tap change-answers → Back | `npm run journeys -- dscr pro 1440 seed=10` | Row FIND6: Back from changing an answer on the DSCR, at 1440 px, lands with the switch under the top bar |

## Seen and judged right

Findings a person has read and judged the tool right to give (`tests/prove/open.json`, row "right"): kept here so that they are not judged again.

| Id | Tool | What | Seen | Why it is right |
|---|---|---|---|---|
| Ff249 | report | the report asks for: Months from the loan to the first sales: sales would start after the loan is repaid | 35 | a loan repaid in full before the first sale has no sales to repay it from; the field says so in plain words |
| F1ed4 | report | the report asks for: The term loan: its repayment, # years at most with the holiday | 19 | a 30-year holiday and 30 years of instalments is past any lender's term; the field names the most |
| F2414 | dscr | the DSCR asks for: Number of instalments, # years at most with the holiday | 19 | the same, on the DSCR |
| F0a2b | dscr | the DSCR asks for: New term loan #: number of instalments, # years at most with the holiday | 15 | the same, for each of several loans |

## Not counted

33 kinds of refusal (16,910 times) were of businesses with a fact past an end: no one could run them, and the tool was right to ask again. They stand in `docs/PROVE.md`, "What was refused, and why".

## What this cannot tell

- That a figure is right: only worked cases from outside the model (CLAUDE.md 15).
- A fault both routes share: a check is a relation or a second route, and a choice made the same way on both passes it.
- Anything about a tool neither run reaches: the engine side runs the report, the DSCR, the CMA, the projections and the eligibility; the journeys walk the DSCR, the report, the estimate and the CMA.
- Taste: whether a page is better is Rahul's word (D-UX-307).
