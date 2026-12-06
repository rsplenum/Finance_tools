# ELIG2: every loan, by profile, purpose and the property (Rahul's notes, 27-11-2026)

Rahul, 27-11-2026 (verbatim): "Multiple loans like home loan, mortgage loan, vehicle loan, personal loan, loan against property, lease rental discounting, consumer loan, no cost emi (also factor in the GST on interest in no cost emi on credit cards only) should be shown in the video, user should be asked whether home loan or mortgage loan because msme loans are covered under dscr. When user selects say home loan the options for personal and other loans should fold and home loan related options be shown. We can ask for profile of the user salaried, business, professional so that we can display relevant income options along with common income options like rent etc. and professional applicants can have both salary, commission and professional income. There are some text formatting issues in the page, fix them. Same skills should be used for effective communication using harmonious and judicious use of text and graphics (as and when necessary not unnecessary). How much loan can be eligible based on different repayment options can also be shown (a very good addition) but ask only relevant information (we are not assuming anything). Also ask for property value and margin required by the bank on property value, ask for purpose (purchase of under construction flat, purchase of plot and construction of house, purchase of flat under resale and other usual purposes for such loans)."

Rahul on lease rental discounting, 28-11-2026 (verbatim): "Assume 85% buy also Ask the user if no answer is forthcoming go with our assumption."

**The deliverable:** `/eligibility/` reworked: eight loans, the profile, the purpose, the property's value and margin, the loan on each repayment way, the text faults fixed; the engine, its second route and a third, the twin in TypeScript, run in CI; the PDF, Excel and Word copies; case R1 updated. Size L, money.

## The contract (brief-first)

**Who:** a borrower or a DSA on a phone; an accountant on a desktop.

**The first choice, eight loans in two groups:**

| Against a property | Other loans |
|---|---|
| Home loan: buy, build or improve a home | Vehicle loan |
| Mortgage loan: against a home you own, for your own needs | Personal loan |
| Loan against property: against a home, shop or office you own | Consumer loan (a phone, a TV, an appliance) |
| Lease rental discounting: against the rent a let property earns | No-cost EMI |

Choosing one folds the others to one line with "Change", and only that loan's questions show. A mortgage loan or a loan against property asks first whether it is for the applicants' own needs or for a business or an MSME; a business folds the rest and points to the DSCR page (Rahul: "msme loans are covered under dscr").

**The profile, each applicant:** salaried, business or professional. The profile names its main income; "Add an income" offers that profile's incomes and the common ones:

| Profile | Its own incomes | Common to all |
|---|---|---|
| Salaried | salary (with the employer's retirement age), commission, director's salary | rent, future rent (property loans), pension, farm income, interest and dividends, other income that can be proved, cash income (never counts) |
| Business | business, partner's share, partner's remuneration, interest on capital, exempt profit, director's salary, commission | the same |
| Professional | profession, salary, commission (Rahul: "professional applicants can have both salary, commission and professional income") | the same |

Lease rental discounting asks no profile: the lease's rent is the income. No-cost EMI asks no income: it says what the EMI costs.

**Home loan's purpose:** an under-construction flat (months to possession, the interest paid or added); a ready flat from a builder; a resale flat; a plot and building a house on it (the plot's cost and the building's, months to finish); building on a plot you own (months to finish); extending or repairing a home; moving a home loan from another lender. The purpose sets which further questions show, and a moratorium shows only where a home is being built.

**The property and the margin (Rahul: "ask for property value and margin required by the bank"):** asked for every loan against a property, and the price and the margin for a vehicle and a consumer loan. The loan is the lower of what the income carries and the value less the margin; the page says which one limits it, drawn as two bars.

**The ways to repay (Rahul: "how much loan can be eligible based on different repayment options"):** EMI; tiered by the applicants' exit ages (ELIG1); step-up; step-down; equal principal; a balloon (vehicle loans); interest only with the loan repaid at the end (mortgage loan and loan against property), each where the loan allows it. A way that needs a fact shows its question under its own card, closed until opened (the rise or fall a year, the balloon's share, where the repayment at the end comes from). Nothing assumed: a way whose fact is blank says what it needs.

**Lease rental discounting:** the lease's monthly rent, the municipal taxes a year, the lease's months left, the share of the net rent the lender lets the EMI take (blank = 85%, Rahul's word, a stated assumption in `engine/data/defaults.json`, shown with its reason), the property's value and margin, the rate, the tenure, the loan wanted. The tenure is never longer than the lease's months left. No take-home floor, running EMIs or exit age: the rent repays it.

**No-cost EMI:** the price, the months, the rate the card or lender charges, whether it is on a credit card, the processing fee. The seller's discount pays the interest; on a credit card the interest bears GST (Notification 12/2017-Central Tax (Rate) entry 27(a) leaves "interest involved in credit card services" out of the exemption), so the buyer pays GST on each month's interest. The page says what the no-cost EMI really costs and its rate a year.

**The question ceiling (rule 17), raised by Rahul's word of 27-11-2026:** the site check counts each loan's and profile's default path:

| Loan, one applicant, one income | Fields on the default path |
|---|---|
| Home loan (resale flat) | loan, purpose, profile, age, income, running EMIs, value, margin, rate, tenure, wanted: 11 |
| Home loan (under construction) | the same and months to possession, interest paid or added: 13 |
| Home loan (plot and building) | the same as resale, the plot's cost and the building's in place of the value, months to finish: 13 |
| Mortgage loan, loan against property | loan, for whom, profile, age, income, running EMIs, value, margin, rate, tenure, wanted: 11 |
| Lease rental discounting | loan, rent, taxes, months left, share, value, margin, rate, tenure, wanted: 10 |
| Vehicle, consumer loan | loan, profile, age, income, running EMIs, price, margin, rate, tenure, wanted: 10 |
| Personal loan | loan, profile, age, income, running EMIs, rate, tenure, wanted: 8 |
| No-cost EMI | loan, price, months, rate, credit card, fee: 6 |

A salaried applicant adds the retirement age (one field). Each further income or applicant adds its lines. Each way's own fact sits under its card, outside the count.

## The flow: each answer decides what is left (Rahul, 28-11-2026, review EL-2)

Rahul: "The eligibility module needs a serious and massive redesign of the workflow, each option user chooses and gives us information, should decide what is not applicable to the user now." This replaces today's one long form, and the loan cards that fold become only its first step.

**How it moves (smooth-flow item 5):**
- One step at a time, each a card of one to three questions in the user's words.
- An answered step folds to one line of its answers with "Change".
- A question shows only while every answer before it leaves it applicable. A branch an answer rules out never shows, not even closed.
- A strip of the steps left for this case shrinks as answers rule steps out.
- Changing an answer keeps what was typed down a branch it closes, unused, and it returns if the branch does (smooth-flow item 9).
- The answer waits for its facts; before that, the count of what is left (item 2).

**The one source:**
- `questions(input)` in `engine/eligibility.ts` lists the questions that apply, in order, each answered or open, from the rules in `engine/data/eligibility.json` (the loan's ways, the purpose's build and LTV, the profile's incomes).
- The page, the paper's "what we asked" and the site check all read that list. The page never decides by itself what applies.
- A test walks every branch and holds that no ruled-out question appears. The site check counts each branch's default path.

**The map:**

| Step | Asked | What each answer rules out |
|---|---|---|
| 1. The loan | Eight cards in two groups | Every other loan's questions. Mortgage loan or loan against property: "For your own needs or a business?"; a business ends here with the way to the DSCR. Lease rental discounting skips steps 3 to 6 (no profile, take-home, running EMIs or exit age) and asks the lease. No-cost EMI skips everything but the price, months, rate, card and fee; not on a card rules out the GST line. Personal loan: no step 2, 6 or 7 |
| 2. The purpose (home loan) | The seven purposes | Under construction: the possession date, interest paid or added. Ready or resale: no possession, no moratorium. Plot and building: the plot's cost, the building's, months to finish. Building on your plot: no plot price. Extending or repairing: the work's cost; no letting question, no LTV band. Moving a loan: no possession, no moratorium |
| 3. Who repays | One applicant, or more | One: no co-applicant's card |
| 4. Each applicant | The date of birth (Rahul, EL-4), then the kind of income | Salaried: the retirement age, the salary a month (gross, deductions), "variable pay?", "a bonus?". Business: the profit, depreciation and tax; "did the profit rise?" yes opens the year before. Professional: the same as business, then "a salary or commission as well?" yes opens them. An applicant at or past the exit: said at once that this applicant's income cannot carry the loan, and nothing more is asked about it. "Any other income?" no rules out the common list |
| 5. Running loans | "Any running EMIs?" | No: no EMIs, end dates or interest added back. Yes, each loan: its EMI, its end date, and who pays it: this applicant alone, shared with another applicant here (counted once, in full), or shared with someone outside (only this applicant's part comes off, asked as what they pay a month). A business or professional applicant's loan: "Is its interest in your profit and loss?" yes asks the loan amount, the balance today and the date it opened, and the engine works last year's interest to add back (Rahul, EL-4, D-POL-31) |
| 6. Letting the home (a home loan that buys or builds) | "Will you let the home you are buying?" | No: nothing more. Yes: "Do you own the home you live in?"; no is said at once (the rent will not count), and nothing more is asked about it; yes asks the property's market value, and 60% of a yearly rent of 4% of it counts from possession (Rahul, EL-3, D-POL-33) |
| 7. The property | The value, from the purpose's cost and never asked again; the margin | Vehicle or consumer loan: the price and margin. Personal loan: no step |
| 8. The new loan | Its heading, apart from the running loans: the rate, the tenure (the longest the ages and the loan allow shown on the field), the loan wanted | — |
| 9. The ways to repay | Only those the loan allows that change this case | Tiers only when an income or a running loan ends inside the tenure. A balloon only on a vehicle loan; interest only to the end only on a mortgage loan or loan against property. A way that comes out the same as one EMI here is not shown. A way's own fact sits under its card, closed |

Then the answer: the largest loan and the limit that binds, the room month by month, the schedule, total interest and the rate's effect (EL-1).

## Rahul's notes of 28-11-2026 (review EL-1, `docs/REVIEW-LEDGER.md`)

Three handwritten pages on the live page, each point in the ledger in his words. They change the contract so:

**Each applicant's card, in this order:** the date of birth (EL-4; the age worked from it), the kind of income (salaried, business, professional), then the exit age that kind sets (a salary's retirement age).

**Income is counted after tax** (Rahul: "monthly income after taxes, existing EMI & take home pay"). Today the engine counts a salary gross and business profit before tax and takes no tax off; this changes the room for every loan:

| Income | Asked | Counted |
|---|---|---|
| Salary | a month: gross and deductions (tax deducted, PF, professional tax); "Does your salary include variable pay?" yes opens how much a month; "Do you get an annual bonus?" yes asks whether it came in each of the last three years and how much | gross less deductions, plus the variable pay, plus the bonus a month only when it came in each of the three years |
| Business, profession | a year: net profit before tax, depreciation, tax paid; the year before optional, with Rahul's line beside it: "Is net profit rising? A bank averages the two years: enter last year's too, or go on with the latest year alone. If it fell in the latest year, only the latest year counts." | profit plus depreciation less tax: the two years' average when the profit rose, the latest year when it fell (the lower of the two) |
| Running loans, a business or professional applicant | each loan whose interest is in the profit and loss: the loan amount, the balance today, the date it opened and the date it ends, beside its EMI and who pays it (Rahul, EL-4: "we nees to ask for loan amount, current balance, loan open date and end date and whether the entire emi is serviced by the applicant or there are joint applicants") | last year's interest on it, worked by the engine from those terms, added back to the profit; the EMI then taken off in full, or only the applicant's part when they pay part of it, and the interest added back at the same part (D-POL-31; the DSCR's rule, D-POL-18, O3) |

**Future rent is a question, not an income** (a home loan that buys or builds): "Will you let the home you are buying?" Yes asks whether an applicant owns the home they live in, then the property's market value; 60% of a yearly rent of 4% of it counts, from possession, and only then (Rahul, EL-3: "assume 3.5% annual rent before taxes and we take 60% of that as usable future rent income", corrected in EL-5: "I meant 4% not 3.5%"; D-POL-33, set in the data 28-11-2026).

**Running loans and the new loan apart:** each running EMI with its end date on one line ("when they end"), the months left worked by the engine from today; the new loan's rate and tenure under their own heading, "The new loan", after the running loans, so neither is taken for the other.

**Under construction:** the possession date asked as a month and year; the engine works the months from today's date, which the page passes in. Its block's formatting goes in the text faults below.

**The answer and the rule behind it (show-dont-tell):**

- The largest loan, large, drawn against the value less the margin and the loan wanted, the limit that binds named.
- The single EMI's rule drawn, as the engine already works it ("in every month of tenure sufficient income should be available to service EMI"): the room month by month after tax, the running EMIs and the take-home, the EMI's line across it, the month that binds marked; Rahul's A and B case (₹1,00,000 to age 60, ₹50,000 to 75: over 30 years one EMI holds to ₹50,000) is the picture's test, his figures, not ours.
- The repayment schedule for the loan found, from the schedule tool's view (`site/src/schedule/`), and the total interest over the term.
- The rate's effect: a rate to drag, the EMI, the total interest and its change live beside it, and whether the EMI still fits the room; every figure the engine's, worked twice.

**Dates, and running loans by their terms (Rahul, EL-4, D-POL-31):**
- Each applicant's date of birth in place of the age. The engine works the age and the month of the exit from it and today's date (the page passes today in); the paper shows the age, not the date.
- Last year's interest on a running loan is worked, never asked. The rate comes from the loan amount, the EMI and the months from opening to the end; then the interest in the year of the profit figures, from that schedule run back from the balance today. Second route (rule 15): the EMIs paid in that year less the fall in the balance over it. A balance that disagrees with the schedule (a part prepayment, a rate reset) is said, and the balance today rules the recent year.
- Who pays it: alone, the EMI comes off in full; shared with another applicant on this loan, once in full for the two; shared with someone outside, only this applicant's part comes off and the same part of its interest is added back.

**The question ceiling, raised by Rahul's word of 28-11-2026:** a salaried applicant +3 (gross and deductions in place of one salary, the variable-pay yes or no, the bonus yes or no); a business or professional applicant +2 (depreciation and tax beside the profit); a home loan that buys or builds +1 (will you let it). Each yes opens its own fact, outside the count, as do the year before and each running loan's terms. The date of birth takes the age's place (no change).

**Size:** these grow the row past L. Built in this lane while the budget holds; at the budget plus a quarter, what is left goes to an ELIG3 row with its plan here.

## The engine (rule 12)

- `engine/eligibility.ts`: the loan kinds, the purpose, the profile, the property cap and which limit binds, lease rental discounting, the no-cost EMI's cost with GST, the new ways (step-down, balloon, interest only to the end).
- `engine/eligibility-check.ts` works every figure again by its own route; a figure the two disagree on is withheld.
- Running loans (EL-4, D-POL-31): the rate solved from the amount, the EMI and the months from opening to the end; last year's interest from that schedule, and again as the EMIs paid in the year less the fall in the balance, the two compared; the age and the exit month from the date of birth and today.
- `tests/eligibility-twin.ts`, the third route (Rahul, 28-11-2026: in TypeScript, no Python, D-TECH-121), never importing the engine; it covers every loan, every profile, each way, the cap binding and not, LRD asked and at 85%, the no-cost EMI on a card and not, the interest added back and the income in every month; its cases are below.
- Levels in `engine/data/eligibility.json`, dated 28-11-2026: the loans' longest tenures and the ways each allows (planning levels, unverified); the GST rate with its notification and date; the LRD share in `defaults.json`.

## The build, in order (Rahul's word, 28-11-2026: "execute it")

Everything above, built in this order; each step pushed when it runs, so nothing waits on the chat.

1. **The engine's question list**, `questions(input)` in `engine/eligibility.ts`: the nine steps of the map, each question applicable, answered or open, read from the data; a test walks every branch and holds that no ruled-out question appears.
2. **The engine's new rules**, each worked again in `engine/eligibility-check.ts`:
   - dates: the date of birth to the age and the exit month, the possession date and a running loan's end date to months, from today's date passed in;
   - income after tax: a salary's gross less deductions, plus variable pay, plus the bonus when it came in all three years; profit plus depreciation less tax, the two years' average when it rose, the latest when it fell;
   - running loans: who pays (alone, shared here, a part shared outside); last year's interest from the terms, by two routes, added back at the applicant's part;
   - future rent as a question, 60% of 4% of the market value, from possession;
   - the answer's figures: the room month by month, the schedule and total interest, the rate's effect.
3. **The third route**, first the Python model, then (Rahul, 28-11-2026) the twin that replaced it, `tests/eligibility-twin.ts`, run in CI with no saved answers. Done.
4. **Tests**: R1, S1, B1 and F4 again; your A and B case (₹1,00,000 to 60, ₹50,000 to 75); every loan, the cap, RBI's bands, the lease at 85% and asked, the no-cost EMI, the add-back, the part share; all green.
5. **The words** (`site/src/eligibility/words.ts`), which also mends the preview's build.
6. **The page**: today's page shot at 390 and 1440 px, light and dark, its text faults listed below; then the flow from `questions(input)`, one step at a time, each answered step folded with Change, the steps left shrinking; the answer drawn: the largest loan against the value less the margin and the loan wanted, the room month by month with the EMI's line, the schedule and the total interest, the rate to drag.
7. **The paper** (PDF, Excel, Word) with what we asked and the same pictures; R1 in the samples; the site check's counts for each branch; the FILM5 note; `npm run twins` and `npm run map:take`.
8. **Ship**: merge main, `npm run ship`, the preview link on #299 with what to try, CI green, the orchestrator's review, merge.

At the budget plus a quarter, what is left goes to an ELIG3 row with this list.

## The trial cases: the twin against the engine (28-11-2026)

`tests/eligibility-twin.ts` works each case again from Rahul's norms alone (`engine/data/eligibility.json`, `defaults.json`, the rounding in `schedule.json`), importing nothing of the engine's: money in whole paise (BigInt), the room a month as an exact fraction, values today in fixed point at 40 digits; the room month by month, the largest loan of each way summed month by month, equal principal checked instalment by instalment, tiers tried at every cut. `tests/eligibility-twin.test.ts` holds the engine to it in CI on every push: on every case below the loan, the tenure and every EMI match **to the paisa**, the values today to half a paisa; and on the 120-case sweep (every loan, profile and way, the cases the Python model ran, made again call by call). 18 of 18 pass, in about 2 seconds. Every case is fictional and model-worked until Rahul confirms. In brackets: the first instalment, then the last, and the months.

| Case | Loan | The twin and the engine, alike |
|---|---|---|
| R1, Rahul's two applicants | home | one EMI ₹1,26,93,000 (₹1,24,993 → ₹1,24,990, 180); tiers ₹1,40,52,000 (₹1,25,000 → ₹59,809, 300); equal principal ₹1,04,49,000 (₹1,24,985 → ₹51,277, 205); step-up ₹1,69,21,000 (₹1,24,999 → ₹2,47,080, 180). The asset's limit ₹3,75,00,000 (RBI's band); the income binds; tiers lead, 10.71% more |
| A business owner's running loan, its EMI paid whole | home | last year's interest added back ₹77,198.16; one EMI ₹55,41,000 (₹42,606 → ₹41,822, 360); tiers ₹77,49,000 (₹42,611 → ₹63,785, 360); equal principal ₹43,21,000 (₹42,610 → ₹12,007, 360) |
| The same, half its EMI paid | home | ₹38,599.08 added back; one EMI ₹66,72,000; tiers ₹77,76,000; equal principal ₹52,02,000 (all 360) |
| F4, four applicants | home | one EMI ₹71,30,000 (132); tiers ₹92,90,000 (360); equal principal ₹77,64,000 (274) |
| S1, future rent | home | one EMI ₹71,28,000 (₹57,397 → ₹56,992, 300); tiers ₹71,83,000 (360); equal principal ₹55,10,000 (300) |
| S1, living away from their own home | home | one EMI ₹63,83,000; tiers ₹64,03,000; equal principal ₹49,34,000 |
| B1, possession in 24 months, interest paid | home | one EMI ₹66,26,000 (240); equal principal ₹51,22,000 |
| B1, interest added | home | one EMI ₹55,93,000 (240); equal principal ₹43,24,000 |
| P74, a pension at 74 | home | one EMI ₹4,11,000 (₹35,943 → ₹35,940, 12); equal principal ₹3,96,000 |
| Born 15-06-1966 | home | one EMI ₹60,07,000 (175); equal principal ₹46,88,000 |
| AB, a salary to 60 and a business to 75, running EMIs ₹25,000 (EL-1, point 14: the one EMI held to what the longest income carries alone over 30 years, so it takes 15) | home | one EMI ₹1,01,54,000 (180); tiers ₹1,15,80,000 (360); equal principal ₹85,79,000 (219) |
| A salary with variable pay and a bonus | home | one EMI ₹72,59,000 (240); equal principal ₹55,99,000 |
| Two years of profit, risen (their mean) | home | one EMI ₹66,65,000; equal principal ₹51,97,000 |
| Two years of profit, fallen (the latest) | home | one EMI ₹61,77,000; equal principal ₹48,16,000 |
| The property's limit binding (R1 on a ₹1 crore home) | home | one EMI, equal principal and step-up each ₹75,00,000 (one EMI ₹73,856 → ₹73,657, 180); RBI's band; the property binds |
| An improvement of ₹2 crore | home | as R1; the limit ₹1,80,00,000 (the margin's) |
| A plot of ₹10 lakh and a building of ₹20 lakh | home | ₹27,00,000 each way; the property binds |
| Lease rental, the share blank (85%) | lrd | one EMI ₹2,95,60,000 (₹3,82,500 → ₹3,82,338, 120); equal principal ₹2,35,38,000 |
| Lease rental, 70% asked | lrd | one EMI ₹2,43,43,000; equal principal ₹1,93,84,000 |
| Lease rental, 75% asked, step-up 5% | lrd | one EMI ₹2,60,82,000; equal principal ₹2,07,69,000; step-up ₹3,15,88,000 |
| Vehicle | vehicle | one EMI ₹22,02,000; equal principal ₹18,16,000; step-up ₹25,15,000; step-down ₹19,35,000; balloon ₹24,55,000 (₹35,987 → ₹5,26,948); all 84 |
| Vehicle, a running EMI ending at 18 months | vehicle | one EMI ₹9,78,000; tiers ₹15,12,000; equal principal ₹8,07,000 |
| Mortgage | mortgage | one EMI ₹55,83,000; equal principal ₹43,20,000; interest only ₹20,00,000 (₹16,667 → ₹20,16,667, 180) |
| Loan against property, a professional | property | one EMI ₹1,12,32,000; equal principal ₹86,79,000; step-up ₹1,47,20,000; interest only ₹30,00,000 (all 180) |
| Personal | personal | one EMI ₹20,94,000 (60); step-down ₹19,18,000; no asset's limit |
| Consumer | consumer | one EMI ₹1,35,000 (₹6,482 → ₹6,475, 24); the property binds |
| No-cost EMI on a credit card | nce | ₹10,000 × 6; what they repay ₹57,460.10; the interest ₹2,539.91; GST ₹457.19; the cost ₹656.19; 3.759% a year |
| No-cost EMI, not on a card | nce | GST nil; the cost ₹199; 1.140% a year |

A third check, by closed form: the no-cost EMI's ₹57,460.10 (its exact interest ₹2,539.90; the statement's ₹2,539.91 is the sum of each month's rounded to the paisa), R1's EMI ₹1,24,992.99 rounded up to ₹1,24,993, the owner's ₹42,605.50 to ₹42,606: all agree.

Not worked by the twin: the loan wanted (`wanted`). Where the norms are silent the twin says what it chose: on a tie the longer tenure; tiers held to the asset's limit scaled as the loan; a month with nothing to pay (interest added till possession) asks nothing of the room.

## Text faults found (390 and 1440 px, light and dark)

Listed as found, each with its fix; filled while walking the page.

## For Rahul

- **The pension loan (EL-7, point 3): answered 05-12-2026 (D-POL-55), built in ELIG9 (06-12-2026).** Was: your levels, to go in `engine/data/eligibility.json` with your words as the source: who may take it (any pensioner, or a family pension too), the age it must end by, the longest tenure, the share of the pension the EMI may take, and any cap (such as a number of months' pension). Nothing is assumed until you give them.
- **Reading the ITR, the computation and the credit report (EL-7, point 5):** the reader sends the papers' lines to the AI to point at figures. I would mask the PAN, account numbers and names on the phone before any line leaves it, and keep nothing after the answer. Your call: is that enough, or should the credit report be read only on the phone?
- Two places where the twin and the engine part, each pinned in `tests/eligibility-twin.test.ts` until you decide:
  1. **A month of no room before the EMI starts.** Salary ₹30,000, running EMIs ₹25,000 for 12 more months, possession in 24 months with the interest added, 8.5%: the room is below nil for the first 12 months, when nothing of the new loan is paid. The engine refuses the loan; the twin, asking nothing of those months, gives one EMI ₹16,78,000 and equal principal ₹12,97,000 over 240 months. My pick: keep the engine's refusal (it errs low, and a lender sees today's EMIs above the income), unless you say the months before the first EMI do not count.
  2. **A tie at the property's limit.** A vehicle of ₹24,46,667 at a 10% margin: the limit ₹22,02,000, and the income carries ₹22,02,645.64, which rounds to the same ₹22,02,000. Both give ₹22,02,000; the engine says the income binds, the twin says the property does. My pick: the property binds (it is what holds the loan, as the engine's own definition says), fixed in ELIG3.
- The longest tenures for the new loans (mortgage loan 15, lease rental discounting 12, consumer loan 2, no-cost EMI 2 years) and the ways each loan allows are planning levels: confirm or overrule.
- Lease rental discounting at 85% of the net rent when the share is blank: your word of 28-11-2026, recorded as the assumption.
- Your notes of 28-11-2026, my reading and picks, each to confirm or overrule:
  - "Applicant Age — Kind of income — exit age": read as the order of the questions on each applicant's card.
  - Salary deductions: tax deducted, PF and professional tax; a loan recovered from the salary goes with the running EMIs instead, so it comes off once.
  - Variable pay counts in full at the monthly average the applicant types, until you name a share a lender takes.
  - The bonus counts as the latest year's a month (÷ 12), only when it came in each of the last three years.
  - "Net profit" read as before tax, so: profit plus depreciation less tax.
  - The rate's effect shows the EMI at the same tenure (and whether it still fits), with one line beside it on the tenure a lender would stretch to at the same EMI.
  - Last year's interest is added back only for a running loan whose interest is in the business's profit and loss (asked as a yes or no): a proprietor's own home loan never reduced the profit, so adding its interest back would count income that is not there.
  - "Last year" is the year of the profit figures: the last financial year ended before today (2025-26 on 28-11-2026), shown on the page and changeable, until you say it should be asked.

### ELIG5, part repaid at retirement (Rahul, 01-12-2026; size M; built)

Rahul's case: a government employee born May 1970, retiring at 60, with a guaranteed pension under the old scheme (50% of the last basic + DA), future rent counted; "50% of loan outstanding to be paid on retirement from retirement benefits and then emi will be reset for the remaining outstanding till the age of 75 years … two emi". Built as one more income and one more way, on the engine's parts (D-POL-36):

- **Pension after retirement (old pension scheme)**: an income on the salaried card, typed as today's basic + DA a month; 50% of it counts from the month after retirement to 75 (`engine/data/eligibility.json` `oldPension`). Without the retirement age it waits, named.
- **Part repaid at retirement**, a way for home, mortgage and property loans: EMI₁ is the least room to retirement; at retirement the share p (blank: Rahul's 50%, `defaults.json` `retireShare`) of the balance is repaid from the benefits; the EMI is then reset on the rest, from the least room after, to 75. The loan: EMI₁ × a(n₁) + v^n₁ × EMI₂ × a(n₂) ÷ (1 − p), the balance held to benefits ÷ p when the benefits are given. The schedule is the engine's: tiers with one prepayment, the level re-solved after it.
- It leads when it carries more than one EMI or tiers; otherwise it is not offered (benefits too small to make it worth it).
- Two optional questions on the ways step, only when the pension is given: the share, the benefits. The default path is unchanged.
- Worked three ways: the engine, its check (`retireAgain` in `engine/eligibility-check.ts`, by closed form), the twin (`tests/eligibility-twin.ts`, exact rationals); hand figures in `tests/eligibility.test.ts`, G1. The rate's card counts the sum repaid at retirement among what is paid (a fix found on the walk).
- On the page: a sample "Retiring on a pension", the line under the room chart, the way's card ("₹54,83,198 repaid at retirement from the benefits"), the EMI as "₹1,10,000, then ₹53,996", two assumed rows. On the paper: three tiles, a row at retirement in the table, the line telling the borrower to check the benefits cover it.

**For Rahul (ELIG5):**
1. **Commutation.** Most central government pensioners commute up to 40% of the pension for a lump sum; the pension then is 60% of it for about 15 years. I count the whole pension and say so on the page ("no part commuted"). Your call: count 60% by default, or ask whether part will be commuted.
2. **Pay and DA rises to retirement** are left out: today's basic + DA is used (errs low). Keep, or ask the expected last pay?
3. **Tax on the pension**: the pension is taxable, and I count 50% of basic + DA before tax. Should it count after tax, as the salary does?
4. **When the property's limit holds the loan**, EMI₁ is lowered with the loan in the same proportion (the tiers' rule). A lender might keep EMI₁ at the full room and shorten the term instead. Your pick?
5. **Benefits too small**: the way is dropped when it carries less than tiers (G1 with ₹20 lakh of benefits: ₹68.97 lakh against tiers' ₹80.07 lakh). Show it anyway, marked as the lesser?

**Rahul's answers (01-12-2026, D-POL-37):**
1. "ask if the pension will be commuted or not, if then pension is commuted then pension available for emi repayment is less and more amount to be paid in bullet payment at that time." To build (ELIG6): ask it; a commuted pension counts less, and the lump sum goes to the sum repaid at retirement.
2. "we go with what information we have today." Kept: today's basic + DA.
3. "we can deduct tax on pension as per extant tax rules." To build (ELIG6): the pension counted after tax, by the slabs in `engine/data/`, through the engine's tax.
4. "you are right to do that … if it is not substantially higher we should show the interest in single emi and tier EMI." Kept: EMI₁ lowered with the loan. To build (ELIG6): the total interest under each way beside its loan, so a small gain from tiers is weighed against what it costs.
5. "I accept your recommendation." Kept: the way is not offered when it carries less than tiers.

Also asked (01-12-2026), to build (ELIG7): "an option for bullet repayment as a general option that can be used in every repayment … one or more bullet repayment either in any month during the tenure or at the end of the tenure and then we can reset the emi after that for outstanding balance for the remaining tenure. User can opt for bullet repayment."

**ELIG7 built and merged (#372, 03-12-2026), with Rahul's four asks that day** ("I need you to urgently make some changes on the loan eligibility module"):

1. "Make the running loan end date optional … mention below that tierd based on running loans end date will not be available." The month of a running loan's last EMI is asked as before, now optional; the hint under it says so. Blank, its EMI comes off the room for the whole loan (it errs low), the way that steps up at its end is not offered, and the page lists it among the assumptions (`runningEnd` in `engine/data/defaults.json`).
2. "Add feature for bullet repayment for all category of applicants." Every loan but the lease rental, every applicant: lump sums, one or more, each at retirement (the month the first salary stops), in a month chosen or with the last EMI. A lump sum in a month repays the balance then and the EMI is worked again on the rest (the schedule's `prepay`, 'smaller'); one with the last EMI is the schedule's `endLump`. With lump sums the ways are one EMI and the tiers (`bullets.ways` in `engine/data/eligibility.json`). The loan is the EMIs' worth plus each lump sum's worth at the loan's start. Said, never hidden: a lump sum before the first EMI or at a retirement no salary reaches counts in none; one after a way's last EMI is not in that way; and where a large lump sum leaves the EMI below its interest, the month the balance starts rising (`Way.rises`). Worked again in `engine/eligibility-check.ts` (each month's sum repaid, each lump sum's worth, the scale, the tier starts, the wanted EMI).
3. "For salaried persons with guaranteed pension income after retirement, ask for pension amount per month or last drawn basic plus DA." Asked first how the pension is given (`pensionBy`): the pension a month as typed, or half the basic pay + DA. The twin (`tests/eligibility-twin.ts`) works both.
4. "Ask for applicable tax rate for pension if not provided, say right then and there that we are assuming x rate." The rate is asked, optional; the hint and the skip both say the rate assumed (the new regime's slabs on the pension alone, `assumedPensionTaxPct`), and the assumption's row shows it.

Rahul's case that day (fictional, worked at home; `tests/eligibility-bullets.test.ts` holds it with the hand check): born 11-05-1970, retiring at 65; salary ₹2,55,000 less ₹65,000; running EMI ₹27,400, its end skipped; ₹40 lakh at retirement; pension ₹1,80,000 a month after (taxed ₹2,30,100 a year at the slabs, 10.65%: ₹1,60,825 counted); a home of ₹2,29,00,000, possession after 12 months; 8%. Interest paid to possession: one EMI ₹1,16,07,000 (EMI ₹83,425 for 209 months, the lump sum worth ₹22,14,286 at the start); tiers ₹1,35,60,000 (₹1,12,600 to retirement, then ₹83,407). Interest added: ₹1,07,17,000 and ₹1,25,21,000.

The same case with the home let after possession (EL-15, Rahul: "Future rental also to be considered for the example case"; he owns the home he lives in, else the rent does not count): 60% of 4% a year of ₹2,29,00,000, ₹45,800 a month, from month 13. The room: ₹1,12,600 till possession, ₹1,58,400 to retirement, ₹1,29,225 after. Interest paid: one EMI ₹1,67,63,000 leads (₹1,11,753 a month till possession, then ₹1,29,225); tiers ₹1,68,90,000, held by the interest till possession (₹1,12,600 ÷ 8%/12), only ₹1,27,000 more. Interest added: tiers ₹1,71,75,000 lead, held by RBI's 75% (they carry ₹1,72,82,000; ₹1,57,277 then ₹1,28,310); one EMI ₹1,54,79,000. Each figure worked a second way, apart from the engine, in the test's comment.

**EL-15 (03-12-2026), how the answer says the repayment** (Rahul: "Why are we telling the user "up to four" Does the user need to know ? Use better language, that leaves no room for confusion."): one plan, month by month, on the page and the paper alike (`repayPlan` in `site/src/eligibility/words.ts`): till possession (the interest a month, or "No EMI" when it is added); each stretch's EMI with whose income pays it and the most that income allows; each lump sum on its own row in its month. The tier count, the lump-sum sentence and "the room your income leaves" are gone; the chart's key reads "Your EMI" and "The most your income allows". The site check fails if "up to four" or "tiers here" comes back.

**EL-16 (03-12-2026), where the spare income goes when a limit holds the loan** (Rahul, on the paper LE-2026-EBE8XU v4, his EL-15 case with the pension taxed at 25% and a 25% margin: "Why we haven't taken the full income available in every tier?"; then "Full emi in every tier will create confusion, that we are leaving income and remaining exit age useless? For now explain and give all options. We will redesign the pdf later."). The cause: the interest paid till possession holds the loan (₹1,12,600 of room in months 1 to 12, the salary alone, ÷ 8%/12 = ₹1,68,90,000); the full income to 75 and the ₹40 lakh repay ₹1,75,39,174 and RBI's 75% allows ₹1,71,75,000, so something must be left unused: income, term or lump sum. Today `scaleOf` lowers every tier's EMI by the same 4.24%. Every option, on that loan unless said, each worked twice (month by month with the interest rounded, and in closed form; 1, 5 and 6 by the engine too, 03-12-2026):

| # | Option | To retirement | After | Ends | Interest in all |
|---|---|---|---|---|---|
| 1 | As now: every tier lowered by the same share | ₹1,51,690 | ₹99,020 | 75 | ₹1,38,43,991 |
| 2 | Full EMI while the salary runs; the pension years lighter | ₹1,58,400 | ₹89,172 | 75 | ₹1,32,59,418 (₹5,84,573 less) |
| 3 | Full EMI in the pension years; the salary years lighter | ₹1,48,706 | ₹1,03,400 | 75 | about ₹1,41,04,000 (₹2.6 lakh more) |
| 4 | Full EMI in every tier; the loan ends sooner | ₹1,58,400 | ₹1,03,400 | 73, month 198, last EMI ₹67,390 | ₹1,25,52,590 (₹12,91,401 less) |
| 5 | Full EMI in every tier to 75; a smaller lump sum, about ₹28.27 lakh of the ₹40 lakh | ₹1,58,400 | ₹1,03,400 | 75 | about ₹1,37,94,000 (about ₹50,000 less) |
| 6 | The interest added till possession, not paid: nothing to pay for 12 months | ₹1,58,400 | ₹1,03,377 | 75 | ₹1,43,08,725, on a loan of ₹1,61,94,000 |
| 7 | Not modelled: the builder paid by stages, so the interest before possession is less and RBI's 75% holds | ₹1,54,635 | ₹1,00,942 | 75 | on a loan of ₹1,71,75,000; one more question |

Rahul's word on 4: it reads as income and the last years of the term left unused, so not the answer. My pick, unconfirmed: 2 (the most repaid while the salary runs, a cushion when income is lowest); 5 is the only one that leaves neither income nor term unused, at the cost of holding the lump sum whole (ELIG7). The class: every way `scaleOf` lowers (tiers, ends, retire, one EMI with lump sums), under either limit. The paper's faults (ledger EL-16 point 2) wait for its redesign.

**Open for Rahul (ELIG7):** a lump sum large against the income can leave the EMI below the interest, the balance rising till it is paid; the page says so and asks the borrower to check with the lender, rather than refusing it. His call whether to cap it. Not built: the retire way (part repaid from the benefits) and the step-up, step-down and balloon ways together with lump sums.

Rahul's Applicant X (fictional, for the hand checks): born 17-05-1970, retiring at 60 on the old scheme; gross salary ₹2,55,460 less ₹64,890; basic ₹1,30,400 + DA ₹78,240; owns a home; buys a ₹2.4 crore property under construction, possession in 24 months, to let; no running EMIs; 7.35%; ₹1.8 crore wanted. The engine and the twin today (01-12-2026), half repaid at retirement, interest paid till possession: ₹1,80,00,000 (the 75% limit), EMI ₹1,47,896 for months 25–41, ₹86,63,838 of ₹1,73,27,676 at retirement, then ₹79,579; tiers ₹1,30,77,000, one EMI ₹1,16,88,000; benefits of ₹40 lakh: tiers lead.

**For Rahul (ELIG6):**

1. The commutation table. No host this session can reach had the CCS (Commutation of Pension) Rules, 1981 or the table of factors (DoP&PW OM 38/37/08-P&PW(A), 02-09-2008). The factors are left empty, so the lump sum is left out and the page says so; the loan errs low. Please send the rules and the OM; the 40% largest share and restoration after 15 years are in `engine/data/eligibility.json` `commutation`, marked review, until you confirm them.
2. The ₹75,000 standard deduction on a pension (section 19 of the 2025 Act): marked review in `engine/data/tax.json` until read on the Act's copy.
3. The pension is taxed alone, in the new regime (a stated assumption, `pensionTax`): the salary has ended by then, but rent or other income would raise the slab. Taxed together with the rest, or alone?

**Rahul's answers (01-12-2026, D-POL-38):**
1. "I will get it." Waiting: the factors stay empty and the lump sum left out, said on the page; the 40% and the 15 years stay marked review.
2. "it's confirmed." Done: `engine/data/tax.json` `standardDeduction` verified.
3. "we are already taking only 60% of future rental so that covers taxes on rent income." Done: taxed alone, Rahul's rule (`pensionTax` in `engine/data/defaults.json` and `eligibility.json`, the page's line). Open for Rahul: rent from a property let now counts in full, less municipal taxes, with no such 40% margin.

**ELIG6b (Rahul, 01-12-2026, D-POL-39):**
1. The commutation table: Rahul sent the 6th CPC's Table II ("Commutation value for a pension of Re. 1 per annum", ages next birthday 20 to 81, LIC (94-96) Ultimate Tables and 8% interest). Done: `commutation.factors`, with its source; the lump sum joins the sum repaid at retirement. The 40% and the 15 years stay marked review until the CCS (Commutation of Pension) Rules, 1981 are read.
2. Rent let now: "Existing rent income, we can ask for income tax paid or we can take the tax on pro rata basis as per tax on total income." Done: the tax paid on the rent, a year, asked under More options (optional, beside its municipal taxes); skipped, the tax on the applicant's whole income today, at an individual's new-regime slabs with the rebate, shared to the rent by its part of that income (`rentTax`).

**For Rahul (ELIG6b):**
1. **The rent's part of the income** I take as the law taxes it: the rent less the municipal taxes, less 30% (section 24(a) of the 1961 Act; its 2025 Act section to be confirmed, marked review). Sharing on the rent before the 30% would tax it more. Keep the 30%?
2. **Worked on today's incomes, kept to the rent's end**: after retirement the salary ends and the rent's share of a smaller tax would be less, so the rent counts low then. Keep, or work it again at retirement?
3. **Other incomes counted before tax**: interest, commission, a director's salary, a partner's share and remuneration still count in full, before their tax, as rent did. Take the same pro rata tax off each?

**ELIG6d (Rahul, 01-12-2026, review EL-9, D-POL-41), built:** tiers by exit age by default (a tier starts only where an applicant’s income stops, at most four), with what they add over one EMI and the interest they cost; tiers at a running loan’s end a way of its own (`ends`), shown when it adds and recommended only at 10% or more (`tiers.endsFromPct`, ours: Rahul to confirm); every income question names its FY. Open for Rahul: confirm the 10%.

**ELIG6c (Rahul, 01-12-2026, D-POL-40), his answers:**
1. "Keep 30%". Done: the rent's part stays less 30%, its source marked his.
2. Not answered yet: worked on today's incomes, kept to the rent's end (above, point 2). Stays as is.
3. "Apart from salary income, which comes with latest month salary slip … All other income are taken from last filed ITR and tax is also taken from that." "capital gain income is not considered so it's tax consideration will distort our calculation, any other income which is not continuous for last three years is also not considered … So we need the customer to tick that the income is available for last three years or not. We need not take a judgement here but it needs to be mentioned. Rent income is an exception." "the tax deduction should be commensurate to the income we are considering." Done:
   - Each income from the ITR (a business, a profession, a partner's share, remuneration and interest on capital, a director's income, commission, exempt and farm income, interest, other) asks "In each of the last three years?". No: shown, counts nothing, and the page says why. The salary, rent let now, the pension after retirement and future rent are not asked.
   - The last ITR's tax is asked once per applicant, and its gross total income once the tax is above nil. Each income counted bears the tax by its part of that total; exempt and farm income bear none. So capital gains, and an income not in all three years, take their part of the tax with them. A total typed below the incomes counted is raised to them, never twice the tax.
   - The year before's profit bears that year's ITR tax the same way.
4. The bonus "credited in account after tax deduction … don't deduct tax on it again, but it should be continuous for last three years". Already so; the card now says "As credited, after its tax".
5. "there is no back button like I accidently added pension income as second income then I had no option to delete it. Fix this." Done: Back on every card in the flow opens the answer before it; "Remove this income" on an added income's card, and "Remove this loan" on a running loan's (the same class). With none left, the question that added it is asked again.

Rahul's scenario, model-worked (tests/eligibility.test.ts, the twin in exact fractions): a business ₹12,00,000, commission ₹2,00,000 in one year only, FD interest ₹1,00,000, an exempt profit ₹3,00,000, capital gains ₹5,00,000. The ITR: gross total income ₹20,00,000, tax ₹2,50,000. Business 12,00,000 − 1,50,000 (12/20 of the tax), interest 1,00,000 − 12,500, exempt 3,00,000, commission nil: ₹14,37,500 a year, ₹1,19,791.67 a month.

Two older slips found by the sweep and fixed: rent's tax share counted interest added back from a running loan as income; and the tiered and retire ways were not scaled when the interest paid during construction capped the loan, so the loan cleared early and the check withheld the way (already so on main).

**ELIG6e (Rahul, 01-12-2026, review EL-13, D-POL-42), built:** one EMI, two, three or four tiers, each its loan, what it adds and its interest, picked at Ways to repay or by a tap on the answer; the running loan’s tiers among them, on the paper only when picked; under the answers, Add an applicant, Add another income, Add another running loan.

### The pension loan, the ninth (EL-7 point 3): built in ELIG9 (06-12-2026, D-POL-55)

The guaranteed pension of one pensioner, before tax; its tax at the rate typed, else as salary at the slabs (`pensionTax`); the take-home on the gross pension, the borrower's own or ours, 40% up to ₹15 lakh a year and ₹50,000 a month above (`pensionKeep`, `engine/data/defaults.json`); the running EMIs; the age the loan must end by and the tenure, both asked, the shorter binding; one EMI, or a step up when a running loan ends. Worked again in `engine/eligibility-check.ts` and by the twin (`tests/eligibility-twin.ts`, pension cases in the sweep); case PL in `tests/eligibility.test.ts`; the site check walks it. Chosen without Rahul's word, each his to overrule: one pensioner, no co-borrower; the take-home on the gross pension (D-POL-55's words), where other loans keep on the income counted; no tiers, retirement or bullet ways. No RBI rule on the exit age was found (06-12-2026): the lenders set it (two banks' published pages say 78 in search summaries, not read), so it is asked.

Same row (was PROVE3, F5465): an income typed nil or a loss now gives "No income to count", with what would change it, never "waits for income"; a nil or a loss answers the profit, so nothing more is asked of it (`noIncome`).

### Said on every row: the sweep (EL-7 point 2, 28-11-2026)

The lesson covered words on every row (D-10 point 3), never a button, and no check counts either. Models done right: `Fold.tsx` AnswersRail (one "Change an answer"), `report/CheckPage.tsx:68` (the value is the button), `dscr/Schedule.tsx` (one header row). Still to say once, each in the PR that touches its tool:

| Where | Said on every row | Fix |
|---|---|---|
| `site/src/CheckStep.tsx:30` | "Change" a group, every tool's check (D-UX-211 chose it) | the value is the button, as `CheckPage.tsx` |
| `site/src/fields.tsx` Ledger without `tapValue` (CMA, projections) | "Change" a row | pass `tapValue` |
| `site/src/report/Read.tsx:78` | "Change"/"Add"/"Write" a fact | the value is the button |
| `site/src/estimate/PlanEstimate.tsx:387`, `:648` | "Change" a line, "Take out" a room | the line is the button |
| `site/src/dscr/Worked.tsx:629` | "Change" and the own-assumption sentence in each opened row | the sentence once under the head |
| `site/src/eligibility/Eligibility.tsx:90`, `:264` | "Tier k", "a month", "from"; "Applicant N:" | column heads; a sub-head an applicant (replaced by the new page) |
| `site/src/dscr/Calculator.tsx:681` | "average …, lowest …" a stress | column heads |
| `site/src/Board.tsx:70` | "Now" / "Needed" a lever | one key above |
| `site/src/projections/Projections.tsx:243` | "Limit then" a fix | a column head |
| `site/src/cma/Cma.tsx:146`, `:101`, `:210` | "Balances at", the year's kind in every label and column | once, where its run starts |
| `site/src/report/Report.tsx:599` | "(% of sales)", "a month" a head | once in a sub-legend |
| `site/src/dscr/document.ts:226`, `:123` | "Benchmark 1.20" a tile; "New term loan N:" a fact | in the title; a sub-head a loan |
| `site/src/schedule/document.ts:59` | "Holiday" a month | blank, named once |

A check to add with the new page: the site check counts, on every tool page, a link or button label that repeats in one list (more than two of the same "Change", "Edit" or "Source"), and fails it.

### ELIG4, reading the ITR, the computation and the CIBIL report (EL-7 point 5; size L; not started)

Rahul (EL-7 point 5) asks that the borrower may give their papers and have the figures read, as the CMA reads an audited statement (D-UX-44, D-UX-48). The AI only points: for each figure, a page, a line and the number as printed. The engine reads the number from that line, cross-checks it, and the borrower confirms each figure before it counts. No new machinery: the CMA's reading is reused.

**What is read, and into which question**

| Paper | Figure | The question it answers | The engine's cross-check |
|---|---|---|---|
| Computation of income | Date of birth | `dob` | a real date, the age within the loan's limits |
| Computation of income | Each income's kind (salary, business, profession, rent, interest, pension) and its amount | `profile`, `gross` / `profit` / `amount` by line | the heads add to the gross total income the computation states |
| Computation of income | The year (AY / FY) | `profitYear` | the AY is the FY plus one; it is within the last two years |
| Computation of income | Depreciation, tax paid | `depreciation`, `tax` | the tax is no more than the taxable income |
| ITR acknowledgement | Gross total income, the year | a second route for the computation's total | the two totals agree |
| CIBIL report | Each running loan: its EMI, the amount outstanding, the date it was opened and its end date (or tenure) | `loanEmi`, `loanBalance`, `loanOpened`, `loanEnds` | outstanding ≤ the amount sanctioned; the EMI fits the balance, rate and months left (a `checkLoan` like the CMA's ties) |

**What the CIBIL report does not show**, said on the page beside the loans read: who pays the EMI when the loan is joint, whether the business pays it (and so whether its interest is in the books, `loanInBooks`), the rate of interest (often absent), a loan closed after the report's date, and loans from lenders that do not report. Each stays a question.

**Privacy (rule 19, Rahul's words):** "these papers carry the PAN. It is never stored, logged or shown back. Files leave the phone only when the user picks reading." The PDF is read on the phone by pdf.js (`site/src/cma/pdf-lines.ts`). Before any line leaves the phone, a mask removes every PAN-shaped string (`[A-Z]{5}[0-9]{4}[A-Z]`), every Aadhaar-shaped string and the CIBIL report's control number. Only the masked lines go to the reader. The worker (`worker/src/read.ts`) neither stores nor logs the request. A test sends a fixture through the mask and the worker stub, and fails if any PAN-shaped string reaches the prompt, the response or a log line.

**Build (reuse)**
1. `engine/read.ts`: a generic `placeFacts(lines, answer, kinds)` beside `place`: the pointer (page, line, n) gives the number; the engine reads it with `numbersOf` / `valueOf`. Dates get a `datesOf` of their own.
2. `engine/data/read.json`: the heads of each paper (computation, ITR-V, CIBIL), each with its labels as printed.
3. `worker/src/read.ts`: a `kind` of paper in the request; the same model and prompt shape, with the heads from the data.
4. The page: one "Read my papers" beside the applicant's step and the running loans' step, closed. Each figure read is shown with its page and line, ticked by the borrower one by one; until ticked, it is not counted (and the result stays provisional).
5. Fixtures: three fictional papers made for the test (`tests/fixtures/read/`): a computation, an ITR-V and a CIBIL report, each typed up as text lines with a fake PAN `ABCDE1234F`. Never a real ITR or CIBIL report (rule 15).
6. Tests: the pointer gives the figure; a wrong pointer is refused; the cross-checks fail on a planted error; the PAN mask.

**For Rahul (before ELIG4 starts):** which CIBIL report layouts to support first (the consumer report a borrower downloads, or the one a bank pulls), and whether a scanned paper (no text) may be read at all: today the CMA says "This looks scanned: type the figures".

## Status

- 01-12-2026, ELIG6e (D-POL-42): the count of tiers picked; adding an applicant or an income after the end. Worked three ways (the engine, `engine/eligibility-check.ts` with every count run again as picked, the twin over every cut into exactly k tiers, in exact fractions). Rahul’s third applicant: three salaries of ₹50,000 to 60, aged 35, 40, 51, at 8.5%: one EMI ₹75,30,000 (interest ₹32,69,271), two tiers ₹99,26,000 (₹87,93,833), three ₹1,01,94,000 (₹1,03,20,837).
- 01-12-2026, ELIG6d (D-POL-41): tiers by exit age, the running-loan tiers an option (`ends`), FY on each income question. Worked three ways (the engine, `engine/eligibility-check.ts`, the twin); Rahul’s paper by hand too: 1,68,275 × a(259) + 68,838 × (a(360) − a(259)) at 7.5% = ₹2,25,86,555.71, down to ₹2,25,86,000.
- 01-12-2026, ELIG6c (D-POL-40): incomes from the last ITR ticked for all three years and taxed by their share of that ITR's tax; Back on every card, Remove for an added income or running loan. Worked three ways (the engine, `itrTaxAgain` in `engine/eligibility-check.ts`, the twin in exact fractions). Case R1 now asks 22 on its default path (the ceiling raised from 20 on Rahul's tick, rule 17).
- 01-12-2026, ELIG6b (D-POL-39): the commutation factors in (the 6th CPC's Table II, Rahul's copy) and rent let now counted after its income tax, asked or shared pro rata. Worked three ways (the engine, `rentTaxAgain` in `engine/eligibility-check.ts` by the year with the slab tax step by step, the twin in exact fractions). Applicant X by hand: 40% commuted, the lump sum 41,728 × 12 × 8.194 = ₹41,03,031 (age 61 next birthday); the loan back at the property's limit, ₹1,80,00,000 (from ₹1,60,59,000 with the lump left out); EMI₁ ₹1,47,896 for months 25–41; at retirement ₹1,27,66,869 repaid (half the ₹1,73,27,676 balance and the lump sum); then ₹41,892 for 180 months (closed form ₹41,891.43), inside the room of ₹66,355.20. X letting a flat at ₹40,000 a month, municipal taxes ₹24,000: whole income ₹33,09,720, its tax ₹5,95,832.64, the rent's share ₹57,464.01 a year, counted ₹33,211.33 a month; with ₹50,000 tax given, ₹33,833.33.

- 01-12-2026, ELIG6 finished (D-POL-38): Rahul's answers to its three points taken in; the standard deduction verified, the pension taxed alone by his rule, the pension's last pay marked his (D-POL-37). Waiting on Rahul: the commutation table.
- 01-12-2026, ELIG6 (D-POL-37, Rahul's answers 1, 3 and 4): the old-scheme pension asks whether part will be commuted, and the share (40% at most); the part commuted counts nothing till restored 15 years on, and its lump sum adds to the sum repaid at retirement once the factors are in our data (For Rahul, ELIG6). The pension counts after its tax: less ₹75,000, at an individual's slabs with the rebate, through `engine/tax.ts`. Beside each loan, the interest the tiers add over one EMI (`moreInterest`). Worked three ways (the engine, `engine/eligibility-check.ts`, the twin in exact fractions); the twin's sweep commutes 60% of its pensions. Applicant X by hand: nothing commuted, the pension is ₹1,04,320, taxed nil (₹11,76,840 under the ₹12 lakh rebate), and the figures stand (₹1,80,00,000; ₹1,47,896; ₹86,63,838; ₹79,579); 40% commuted, ₹62,592 a month from month 42 to 221, the loan ₹1,60,59,000; the tiers cost ₹2,82,497 more interest than one EMI.
- 28-11-2026, ELIG3's page (EL-7 points 1 to 3): `site/src/eligibility/Eligibility.tsx` is the demo ported, one question at a time from `questions(input)` (words, readings and setters in `site/src/eligibility/ask.ts`), the answers folded into one block whose lines open their question in place, the strip of steps left gone once all are answered, the answer bar at the end of the flow column; the answer: the largest loan, its three limits as bars, the room tier by tier, each way as a card under one head row, the largest loan as the rate moves (−3 to +3 points), what counts and for how long, what we assumed. The demo's month band was not ported: the tiers' `YearChart` is the chart of the room. Shared parts widened, each used as before elsewhere: `worked/Ask.tsx` takes `inline` (a card in the page, Back in its row, Skip beside choices), `take`, `placeholder` and choice hints; `Fold.tsx`'s `AnswersRail` takes `onRow`, `open`, `openNode`, `cue`, a group `note` and a row `kind` (`data-kind`, which the site check counts for the ceiling); `worked/YearChart.tsx` takes `noRatio` and `testid`. Taken off their rows (`docs/twins.json`): More options (the optional questions are skips now) and the repayment schedule (none shown).
- 28-11-2026, ELIG3 begun on Rahul's review EL-7 (`docs/REVIEW-LEDGER.md`): the rate's effect solves the largest loan again at the moved rate, so the loan moves first (`atRate`, worked again in `checkAtRate`, which also holds the direction): R1's tiers ₹1,40,52,000 at 8.5% fall to ₹1,32,75,000 at 9.30%, one EMI ₹1,26,93,000 to ₹1,21,10,000 (by hand ₹1,21,10,170). The four-tier cap carries Rahul's words as its source; F5 (five stretches) is held to four, engine and twin alike. The lesson on a button every row is in `docs/lessons/rahul.md` and show-dont-tell. Next: the page (below), its strip and summary saying each answer once, one edit cue for the list.
- 28-11-2026, the engine reuses the shared loan maths (Rahul: "not creating a separate engine for every module"): the loan factor and the rate solved from a running loan's terms now live in `engine/loan.ts` (`annuityFactor`, `solveRate`), the balance on schedule is util.ts `outstandingAfter`, widened to take the EMI typed, and months, age and the financial year are `monthsFrom`, `ageYM` and `fyOf`; one round to the paisa, util.ts `round2`, serves the eligibility, the estimate and the quotes. No figure moved (1,962 tests, the twin to the paisa). Kept on purpose: the check's own rate and balances, the twin, and the no-cost EMI's rows to the paisa, which `schedule.ts` cannot round to yet (`docs/twins.json`, loan-maths).
- 28-11-2026, the answers block (`Fold.tsx` `AnswersRail`, the shared part) draws a group of one line as that line under the group's name: "Who repays / Who repays" and "Letting / Letting it" were the same thing said twice (EL-7 point 2). Screens retaken in `docs/rows/elig3/`. ELIG3 stands at 106 steps of its L; the page asks R1 18 questions, the ceiling 20.
- 28-11-2026, the twin (Rahul: "move the eligibility check from Python to TypeScript"): `tests/eligibility-twin.ts` and its test replace `scripts/eligibility-model.py` and its saved answers, both deleted; every trial case above matches the engine to the paisa, and the 120-case sweep runs in CI. Two disagreements are for Rahul, above; a third is latent (`engine/eligibility.ts` lowers by 1% after 100 tries, not by ₹1,000; never reached), for ELIG3. The names of the Python check changed in the same commit: the header of `tests/eligibility.test.ts`, the comment in `scripts/site-check.mjs`, `docs/rows/ELIG1.md`, the ledger; no skill named it.
  - **Not to merge yet:** as below, #299 stays draft until the page asks the new facts (ELIG3). The site check's case R1 on `/eligibility/` stays red until then, so these commits are WIP.
  - **ELIG3 adds:** the tie at the limit (For Rahul, 2) once Rahul says; the 1% step in the engine's lowering to the round-to.
  - **ELIG3 adds, from EL-7 (Rahul on the demo, 28-11-2026, `docs/REVIEW-LEDGER.md`):** the rate's card shows the largest loan at that rate, falling as it rises; the answers in one block, each line tapped to change it, no "Change" on each, the ticked strip gone once all are answered, the answer bar clear of the last card; the tiers' card says up to four and the demo shows four; the pension loan once Rahul gives its levels.
  - **ELIG4, after ELIG3 (L, high):** read the ITR, the computation and the credit report with the CMA's reader (`engine/read.ts`): the dates of birth, the income kinds and amounts, the running EMIs with their terms; each figure with its page and line, ticked by the user before the engine counts it; masking as For Rahul says.
- 28-11-2026, at the budget plus a quarter (L, 250 steps): steps 1 to 5 done and pushed; the whole suite green (96 files, 1,923 tests) and the type check clean, on main merged in.
  - **Done:** `questions(input)` and its branch walk; the new rules in `engine/eligibility.ts`, each worked again in `engine/eligibility-check.ts` (dates, salary parts, two years of profit, running loans by their terms with last year's interest added back at the applicants' part, future rent at 60% of 4% from possession, the asset's limit with RBI's bands, every way, the no-cost EMI, the rate's effect); the Python model rewritten as the third route, 120 cases, all agreeing (since replaced by the twin, below); tests for Rahul's A and B case, the add-back, a part paid, dates, the limit, the lease at 85% and asked, a balloon, interest only, the no-cost EMI, the rate's effect and every branch of the questions; the words for every new fact and way; the paper lists the loan's own ways; R1 in the samples with the new facts; six data blocks marked.
  - **Fixed on the way:** the rate's check read the instalment's number as its amount; it reads the EMI paid now, and the first EMI too.
  - **Not to merge yet:** today's page asks none of the new facts (the purpose, the deductions, depreciation and tax, the value and margin), so every answer on it would stay provisional. #299 stays draft until the page asks them.
  - **ELIG3, next, on this branch and PR (L, high):**
    1. The page (`site/src/eligibility/Eligibility.tsx`): shoot today's page at 390 and 1440 px, light and dark, and list the text faults above; then the flow from `questions(input)`, one step a card, each answered step folded to its answers with Change, the strip of steps left; the answer drawn: the largest loan against the asset's limit and the loan wanted, the room month by month with the EMI's line (Rahul's A and B case is the picture's test: ₹1,00,000 to 60, ₹50,000 to 75), the schedule and total interest, the rate to drag (`atRate`, withheld when `checkAtRate` fails); `lrdShare` and `profitYear` changed in place where listed, with a test like `tests/dscr-in-place.test.ts`.
    2. The paper (`site/src/eligibility/document.ts`): what we asked, the same pictures; the site check's counts for each branch (`scripts/site-check.mjs`); the FILM5 note; `npm run twins` and `npm run map:take`.
    3. Ship: merge main, `npm run ship`, the preview link on #299 with what to try, CI green, the orchestrator's review, merge.
- 28-11-2026, 08:30 UTC: Rahul's word to build ("execute it"), the orchestrator's pause set aside on it; the build follows "The build, in order" above.
- 28-11-2026: plan settled; draft PR open; building the engine.
- 28-11-2026, 05:30 UTC, paused by the orchestrator (work in progress, pushed as is; the checks are not yet green).
  - **Done, on the branch:** the engine for all eight loans (`engine/eligibility.ts`) and its second route (`engine/eligibility-check.ts`), the data (`engine/data/eligibility.json`: loans with their ways, purposes, profiles, common incomes, RBI's 2017 LTV bands, the lease, the no-cost EMI with GST at 18% on a card's interest only), and `lrdShare` 85% in `engine/data/defaults.json` with Rahul's words as its reason (D-POL-32, in `docs/DECISIONS.md`). Trial cases all agree with the second route: R1 (resale, value ₹2 crore, margin 25%) cap ₹1.5 crore, one EMI ₹1,26,93,000, tiers ₹1,40,52,000, limit income; R1 at ₹1.2 crore and 20% margin, RBI's ₹90 lakh binds, limit property; LRD at 85% (rent ₹3 lakh, taxes ₹1.2 lakh, 108 months, 9.5%) one EMI ₹1,78,50,000; NCE on a card (₹60,000, 6 months, 15%, fee ₹199) GST ₹457.19, cost ₹656.19. These are model-worked, not yet in Python.
  - **Not done, next, in order:**
    1. The Python model (since replaced by the twin): follow the new rules (the build hold only on a home loan whose purpose builds or is not given; each loan's own ways, so no equal principal on a personal loan; mortgage 15, LRD 12, consumer 2 years), then add LRD, the margin and RBI cap, step-down, balloon, bullet and the no-cost EMI, and a sweep over every loan, profile and way. 29 of the 80 old fixtures now differ for exactly those two rule changes.
    2. `tests/eligibility.test.ts`: R1 gets purpose resale, value ₹2 crore, margin 25% (figures above); the personal loan's 0% case has no equal principal; the missing lists start with purpose; new tests for every loan, the cap, RBI, LRD (asked and assumed) and the no-cost EMI. 8 tests fail now, all from the new design.
    3. `site/src/eligibility/words.ts`: labels for the new missing facts and the ways down, balloon and bullet (type errors now).
    4. The page (`site/src/eligibility/Eligibility.tsx`): first screenshot today's page at 390 and 1440 px, light and dark, and list the text faults above; then the loan cards that fold with Change, the profile, the purpose, value and margin, the two limits drawn, each way with its one fact, the LRD and no-cost EMI panels, the business mortgage's pointer to /dscr/.
    5. The paper (`site/src/eligibility/document.ts`), R1 in `site/src/home/samples.ts`, the site check's counts per loan and profile (`scripts/site-check.mjs`), the FILM5 note, `npm run twins` and `npm run map:take`.
  - Then: post the preview (https://elig2-loans.finance-tools-9if.pages.dev/eligibility/) on #299 with a line on what to try.
- 28-11-2026, Rahul's handwritten notes (EL-1) read, confirmed to him and taken into the plan above. They join the steps so (and EL-2's flow, above, is built first: `questions(input)` in the engine, then the page on it): in step 1 and the engine before it, income after tax (salary gross less deductions, variable pay, the bonus; profit plus depreciation less tax, the two-year rule; last year's interest on running loans added back), the possession date to months, the schedule, total interest and the rate's effect (each in `eligibility-check.ts` and the Python as well); in step 4, the card's order, future rent as a question, "The new loan" apart from the running loans, the under-construction block, and the answer, the month-by-month room, the schedule and the rate drawn.
