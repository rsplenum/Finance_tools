# SUBS4: scenarios side by side

The row: SUBS4 in `docs/rows/SUBS1.md` (feature 5), read with `docs/rows/SUBS3.md`. M, Extra (money). Built 30-11-2026 by the SUBS4 lane (Orchestrator 16), on SUBS3 (#337) and IDS1 (#339). Decision: D-UX-404. Rahul's ask, 29-11-2026: "scenario modelling"; the lane: the DSCR and the project report first, then the CMA if the budget allows.

## The contract (brief-first)

- **Who:** a CA, a DSA or a borrower who has the answer and wants to try the loan another way before going to the bank.
- **Inputs:** none on the default path (rule 17): scenarios open only after the verdict, behind "Add a scenario". Each scenario is a few levers over the answers as typed: on the DSCR the loan asked, its rate, the whole tenure and the profit (PBDIT) % up or down; on the project report the loan, its rate, the tenure and sales and costs % up or down. A blank lever keeps the case as typed.
- **Outputs:** up to four scenarios side by side, each worked again in full by the tool's own engine: one ladder of the lowest year against the benchmark (the case as typed on top), and a card a scenario with what it changed (as typed, struck, then the scenario's), its instalment and its interest over the loan, Change and Remove.

## What is built

- **One ladder for "If things go worse"** (`site/src/worked/Cases.tsx`): the DSCR's bank tests (`LenderLines` in `dscr/Calculator.tsx`) and the project report's What if (`report/Report.tsx`, the check) were one block said two ways; now one part. A row a case: its label, a line saying its average or what it misses, a bar of its lowest DSCR on the level scale (`levelScale`, as the year bars), the benchmark a marigold line down every row, the lowest figure large with ✓ or ✗. The site check reads the rows by `[data-case-label]`.
- **Scenarios** (`site/src/worked/Scenarios.tsx`, `worked/scenarios.ts`, `engine/scenario.ts`): the ladder with the case as typed and each scenario, under it the cards: four columns on a desktop, a deck that swipes on a phone. Add and Change open the one sheet (`worked/Sheet.tsx`); its reading is live under the boxes, so the effect shows before it is kept. "Add a scenario" goes at four, with a line saying why. A lever that cannot be read, or a case the tool cannot read, names what to type again; nothing is defaulted (rule 14). A lever that may go down (profit, sales, costs) opens the full keyboard, the number pad having no minus; the loan asked opens a text keypad with ₹, so "11 L" and "1,00,000 Cr" type.
- **Kept with the answers** (`scenarios?: ScenarioText[]` on each tool's state): text as typed, so they ride in the draft, the client's project and its versions with the rest (SUBS3). The answers as typed never move.
- **The DSCR** (`scenariosOf` in `site/src/dscr/model.ts`): each scenario through `changeLoan` and `preview` (`profitMoved` in `engine/scenario.ts` moves every year's PBDIT by its own size, so lower is worse in a loss year too), then the lender's line and its verdict (D-POL-25: the average met with and without a last part year).
- **The project report** (`reportScenariosOf` in `site/src/report/model.ts`): the rate on the text, the loan and tenure (`instalmentsIn`) on the input, then `moved` (sales, costs) and `caseRow` (`engine/what-if.ts`, the same as What if's rows); the average is the lower of with and without the last part year (D-POL-25). When the plan works the working-capital limit out, a sales or costs scenario works it again from the moved figures, as retyping them would, and the card shows it as a change; a typed limit stays as typed.
- **The name** refuses an ID number as every box of words does (IDS1, D-BIZ-39 point 7): `boxSaid`'s message under the box, and the card, the ladder and the sheet's title show "Scenario N" while it holds one; Done keeps the name without the number.
- **The twins map**: a part row "Scenarios side by side" in `docs/twins.json`, and Scenarios.tsx a place on the rows sheet, headings, motion, focus, keypad, swipe and stresses rows.

## Figures (each the engine's, worked again by hand in `tests/scenario.test.ts`)

The second computation is closed forms apart from the engine: EMI = P·r/(1−(1+r)^−n), the balance after k EMIs, interest in a year as EMIs less principal, and case S's year as cash 0.688·PBDIT + 0.312·interest against twelve EMIs.

DSCR, fictional case S (₹12,00,000 at 12% over 60 months, PBDIT ₹4,50,000, nil growth, the lowest-year benchmark 1.20, the average 1.50):

| Case | Lowest | Average | EMI | Interest over the loan | Meets |
|---|---|---|---|---|---|
| As typed | 1.00 (2030-31) | 1.24 | ₹26,693.34 | ₹4,01,600 | no |
| Profit +10% | 1.10 | 1.35 | ₹26,693.34 | ₹4,01,600 | no |
| Rate 11% | 1.02 | 1.26 | ₹26,090.91 | ₹3,65,454 | no |
| 94 months | 1.34 (2033-34) | 1.61 | ₹19,751.65 | ₹6,56,655 | yes: 1.5082 without the last four EMIs |
| ₹11 L over 81 months | 1.33 (2032-33) | 1.64 | ₹19,878.97 | ₹5,10,197 | yes |
| ₹10,000 Cr (the most the page takes; a lakh crore is asked again since O20's review) | — | — | ₹2,22,44,44,768.49 | — | no |

The project report, its worked example (`reportExample`, ₹18,00,000 at 10%, 66 months with a 6-month holiday): EMI ₹38,244.68 as planned; ₹39,136.36 at 11%; ₹27,313.50 over 102 months; ₹31,870.57 for ₹15 L. Interest as planned ₹5,84,681 = 60 × 38,244.68 − 18,00,000 + 6 × 15,000 (the holiday's interest paid). The rate row agrees with What if's; sales 30% lower reads "Falls short".

The working-capital limit worked again (O17's review, point 3), by hand: run × 30/365 × (0.75 × (1 + v) − v), run = 5,000 kg × 12 × 60% × the price, v the variable cost, below 20% of the run:

| Case | Run | v | Limit |
|---|---|---|---|
| As planned | ₹79,20,000 | 0.68 | ₹3,77,556 |
| Sales 10% lower (₹198) | ₹71,28,000 | 0.68 | ₹3,39,801 |
| Costs 10% higher | ₹79,20,000 | 0.748 | ₹3,66,490 |

Each scenario equals the plan retyped with those figures; with a typed limit, a sales scenario equals What if's row; with the limit worked, it reads above What if's (a smaller limit, less interest).

A loss every year (O17's point 1), case S with PBDIT −₹1,00,000 and no tax: the lowest year is a part year of six EMIs, P ÷ (6 × 26,693.34), the average P ÷ (10 × 26,693.34):

| Case | PBDIT | Lowest | Average |
|---|---|---|---|
| Profit 20% higher | −₹80,000 | −0.4995 | −0.2997 |
| As typed | −₹1,00,000 | −0.6244 | −0.3746 |
| Profit 20% lower | −₹1,20,000 | −0.7493 | −0.4496 |

Before the fix, 20% higher multiplied the loss by 1.2 and read −0.75, 20% lower −0.50: lower read better.

## Walked

390 and 1440 px, light and dark, extremes first, on the built site (`npm run build`, a script in the scratchpad over `scripts/design-checks.mjs`):

- **The DSCR, case S, four scenarios** (profit up, rate 11%, longer, smaller and longer): the case as typed and two scenarios fall short in the warning colour, two meet; "Add a scenario" gone at four, the line saying why. The sheet at 390: the reading live under the boxes as the tenure is typed.
- **A lakh-crore loan** in place of the first: the card reads "₹12,00,000 → ₹10,00,00,00,00,000", its EMI in full, no sideways scroll.
- **The project report, case R, four scenarios**, sales 70% lower among them: it falls short, the rest meet.
- **A client from /clients/**: the DSCR opened for the example client, two scenarios added; after a reload the page waits on "Where you left off · See the answer" (nothing fills itself), and See the answer brings back the case and both scenarios.
- Fixed on the walk: the ladder's line said the lowest and the average twice when a case missed ("average 1.24 …; misses: lowest 1.00, average 1.24"); it now names what misses ("misses: lowest year, average"). The report's sales 70% lower missed seven benchmarks or more, a wall on a phone; the line names two and counts the rest ("… and N more"). On a desktop card a value that wrapped under its label sat in the middle; it keeps to the right.

## Left

- **The CMA's scenarios**: not built in this row (the budget went to the DSCR and the report). The CMA has no stresses yet (`loan-cash-model`, DSCR8f); its scenarios go with them: the levers would be sales, the limit asked and the term loan, through `engine/cma-plan.ts`.
- **Scenarios on the paper** (PDF, Word, Excel): the page only. A paper "as typed and three scenarios" is its own row with `lender-documents`.
- **Each scenario's break point under it** (SUBS1's sketch): the ladder shows each one's lowest year against the benchmark; the room before it breaks is on What if and the bank tests, not yet on a scenario's card.
- **Compare a scenario across versions** (SUBS3's compare): a version keeps the scenarios with the answers, but the compare shows the answers and the key figures, not the scenarios.

## O17's review (30-11-2026)

1. **A loss year moved the wrong way**: fixed, a lever moves a year by its own size (`profitMoved`); the hint says lower makes a loss larger.
2. **A PAN in a scenario's name**: refused as in every box of words, kept off the card, the ladder and the sheet's title; the site check types one on the report.
3. **The limit on a sales or costs scenario**: worked again from the moved figures when the plan works it out, so a scenario is the plan retyped, as the engine's header says; What if keeps the limit, a stress on the plan as asked (its `moved` says so). A typed limit stays.

Set aside: the English-letters check on boxes that print (IDS1) is not applied to a name: scenarios are on the page only, never on a paper.

## O17's walk (30-11-2026)

1. **An 80-letter name with no space broke its card** (blocker): a name keeps at most 40 letters (`NAME_MOST`, the box stops there and Done keeps 40); the card and the sheet's title wrap any long word; the ladder's label keeps one line since O19 (below).
2. **At 390 a long name pushed the sheet's title and close button off screen**: the title wraps; the close button's right edge stays at 370 of 390.
3. **A scenario that could not be read** (rate "abc"): each tool reads a lever one way (`leverOf`); the box is marked once the user leaves it, with what to type ("Type a rate under 100, as 11.", since O19's review "Type a rate from 0.01 to 40, as 11."); Done goes back to the box instead of closing; closed another way, the card says "Needs a fix" and names the box, and its line on the ladder stays, "Needs a fix: Rate", with a dash for its figure and no bar. The report's tenure inside the holiday says the same way ("type more months than the holiday of 6").
4. **The DSCR's ladder cut a long name at 390**: the label wrapped, here and on the two ladders that share the part (the DSCR's bank tests, the report's What if). Since O19's walk it keeps one line with an ellipsis, the whole name on hover.
5. **A yellow left edge on the sheet at 390**: kept then (D-UX-383); removed on O19's walk (D-UX-405, below).

Where else it applied: the sheet's title on every sheet (`worked/Sheet.tsx`, five tools); the ladder's label on the DSCR's bank tests and the report's What if (`worked/Cases.tsx`).

Walked on the built site, /dscr/ and /project-report/, 390 and 1440 px, light and dark: rate "abc" marked after leaving it, never while typing; Done kept the sheet and went back to the box; the card's badge and the ladder's line said what to fix; then rate 11 and 80 Ws typed: 40 kept, nothing wider than its box, no sideways scroll, the badge gone. The site check now walks the same on the report at 390 and 1440.

## O19's review (30-11-2026)

The merge rule's review of 69261a8: two comments on #340. Each figure below is the engine's, worked again by hand in `tests/scenario.test.ts` ("O19's review").

1. **A costs scenario the engine refuses showed a limit and blamed the plan** (money). Costs 60% higher put the variable costs at 0.68 × 1.6 = 1.088 of the sales, past them: the engine cannot work the case. The scenario now works the case first; when the engine refuses, the lever that fails alone is marked ("type a smaller rise, as 10: at this one materials and other variable costs reach the sales"), no limit is worked and nothing blames the plan. 47% higher (0.68 × 1.47 = 0.9996) still works and falls short. The same on the DSCR. A rate or a tenure the schedule refuses (above 60%, past 600 months: `engine/schedule.ts`) threw, which would have broken the page as the box was typed in: a scenario's rate and tenure are now read as the DSCR page's own boxes read them, 0.01% to 40% and 3 to 360 months (`RATE_RANGE`, `TENURE_RANGE` in `worked/scenarios.ts`, which `dscr/worked.ts` reads too), and past them the box is marked with the range; anything the engine still refuses is caught and the lever marked. A 360-month loan drawn in October 2026 runs into 2056-57, past the DSCR's projections: the scenario shows the engine's own sentence ("Projections for 2056-57: the loan is still running then"), as the page does with 360 typed, and blames no box.
2. **Rule 15: a hand second computation of the report's scenario DSCRs.** The report's example worked by hand for its year 2027-28 (the lowest), apart from the engine: sales = 5,000 × 12 × 60% × the price, variable 68% of it, EBITDA less ₹12,00,000 fixed; the EMI and twelve months of interest from the closed form; depreciation 15% of ₹20,00,000 and 10% of ₹6,00,000; the holiday's interest spread over five years; the limit 0.75 × (sales + variable) × 30/365 less variable × 30/365 at the rate; tax at 31.2%.

   | Case, 2027-28 | DSCR | EMI |
   |---|---|---|
   | As planned | 2.3142 | ₹38,244.68 |
   | Rate 11% | 2.2685 | ₹39,136.36 (interest ₹1,83,878 in the year, the limit's ₹41,531) |
   | Sales 10% lower | 1.9400 | ₹38,244.68 (EBITDA ₹10,80,960, limit ₹3,39,801) |

   Each agrees with the engine to six places.
3. **Rates in e-notation.** A rate of 0.0000001 read "1e-7%"; every change now reads as typed, never a figure turned back to text (`plainNumber`). Below 0.01% the rate is asked again, as the DSCR page's own box asks (at 0.0000001% the engines' own checks withheld every figure: their closed forms lose precision near a nil rate). At 0.01% both work: the DSCR's EMI ₹20,005.08 ("Rate: 12% → 0.01%") and the report's ₹30,007.63 ("Rate: 10% → 0.01%"), each = P ÷ n × (1 + r × (n + 1) ÷ 2), the small-rate form, and each equal to the closed-form EMI to the paisa.
4. **Amounts under ₹1.** A loan of 0.4 is refused as one that cannot be read ("type an amount, as 40 L or 40,00,000"); ₹1 reads.
5. **Which loan when there are several.** With more than one new loan, the scenario moves the first: its boxes read "New term loan 1: amount", "… rate", "… tenure", the hint ends "the other new loans stay as typed", and each change says it ("New term loan 1: amount: ₹12,00,000 → ₹10,00,000"). With one loan they read "Loan" as before.
6. **The ladder's long names on /dscr/.** The label keeps one line, an ellipsis past its room, the whole name on hover (`worked/Cases.tsx`, so also the DSCR's bank tests and the report's What if).
7. **The sheet's yellow left edge**: removed from every sheet (D-UX-405, amending D-UX-383's edge; Rahul can overrule).
8. **The sheet's header pinned**: the grip, the title and × stay at the top while the boxes scroll, on every sheet (`worked/Sheet.tsx`; the running summary's in `Fold.tsx`).

The site check walks 1, 6, 7 and 8 on the report: costs 60 marked with no limit; the 40-letter name one line with its ellipsis at 390 and 1440; no inset shadow on the sheet; at 390 × 520, the sheet scrolled to its foot, × still in view.

Found on the way, not this row's: under "Next row" below.

## O20's review (30-11-2026)

O20's review of 563ea9a found O19's five money points fixed, and three more. Each is worked again in `tests/scenario.test.ts` ("O20's review").

A. **The card's rate showed the text typed, not the rate worked.** "1,1" read "Rate: 12% → 1,1%" and was worked at 11%; "Rs 11", "11." and "011.00" the same. The card now shows the rate worked ("12% → 11%"), the field keeps the text. Worked again at 11%: EMI ₹26,090.91 on the DSCR, ₹39,136.36 on the report, by the closed form.
B. **A scenario's loan had no top.** A lakh crore was worked though the DSCR's own box refuses more than ₹10,000 Cr. The scenarios now read the loan as that box does, ₹1 to ₹10,000 Cr (`AMOUNT_RANGE` in `worked/scenarios.ts`, which `dscr/worked.ts` reads for its amount and its loan cards). Past it: "Type an amount up to 10,000 Cr, as 40 L or 40,00,000." ₹10,000 Cr works: EMI ₹2,22,44,44,768.49, by the closed form and by the balance run month by month to nil.
C. **Every error read as a lever's.** The scenarios now take only the schedule's own refusal (`ScheduleRefused`, `engine/loan.ts`) as one; any other error goes through as a fault, as it does for the case as typed, so a fault never reads as "type a lower rate".

## O20's walk (30-11-2026)

O20 walked 563ea9a at 390 and 1440, light and dark. Their points, in their words, and how each is answered:

1. **Must: the DSCR's ladder said "average 1.59 … misses: average"**: the test judges the average without the last part year, while the ladder showed the average with it. *Answer:* both ladders and both readings show the average the test judges: without the last part year when that is the lower, and they name the year ("average 1.16 without 2031-32"; `without` on ScenarioView, read in SC.said and SC.reading). The DSCR's misses now read "the lowest year, the average". Case S as typed: 1.2381 whole and 1.1597 without 2031-32, worked again by `caseS` in tests/scenario.test.ts. 94 months: 1.5082 without 2034-35. ₹11 L over 81 months: 1.5001 without 2033-34. Skill: show-dont-tell (a verdict that agrees with its figure).
2. **Must: the report read "Lowest 2.09 … average 2.60: falls short of the benchmark"** with a red ✕ beside 2.09, though only assets to loan missed (Loan 25 L, Tenure 84; Tenure 120 the same). *Answer:* `dscrMeets` on ScenarioView. When only a ratio other than the DSCR misses, the reading says "…: the DSCR meets the benchmark; misses: assets to loan.", the bar and the figure stay in ink with no ✓ or ✕, and the line under the name turns red (`saidShort` on Cases' line). Loan 25 L over 84 months and Tenure 120 are both tested. A scenario whose DSCR misses (sales −30%) keeps its red and its ✕. Skill: show-dont-tell.
3. **A long name broke mid-word** on the card (5 lines on the report at 1440) and wrapped the sheet's title to 2 lines at 390. *Answer:* the card's name and the sheet's title (`Sheet`, shared by every sheet) break at word boundaries (`break-words`). They are cut at two lines with an ellipsis (`line-clamp-2`), and the full name is in `title`. Skill: show-dont-tell.
4. **Done refused left the sheet at the bottom**, its bad box out of view (390×520, 390×844). *Answer:* when Done is refused, the first box to fix is scrolled to the middle of the sheet once its words are drawn, with no motion under reduced motion. It then takes the focus through `focusBox`, so a phone's keyboard does not open by itself. The walk found one more fault on the report at 390×844: Done pressed straight from the bad box did nothing. Leaving the box marked it, and the words under it pushed Done down between press and release. A press on Done or Remove now keeps the focus in the box, as Next does in `Ask`, and the site check presses Done from the box. Skill: smooth-flow.
5. **Tenure 360 on the DSCR read "Projections for 2056-57: the loan is still running then"**, not what to type; the report's negatives printed a hyphen ("-14.42"). *Answer:* a tenure that runs the loan past the 30 years the page projects (MAX_YEARS) marks the Tenure box: "type a shorter tenure: the loan would run into 2056-57, past the 30 years the page projects". 348 months still works. The engine's words are now made and read in one place (`coverageNeed` and `coverageYear` in engine/dscr.ts). The page's own box taking 360 is the next row's item 3. Both pages print negatives with a true minus (`minus` in worked/scenarios.ts). Skill: show-dont-tell.
6. **Tiny changes read as none**: Costs 0.0000001 "+0%", Sales −0.0000001 "−0%", Loan 18.0000001 L "₹18,00,000 → ₹18,00,000", Rate 12.0000001 "12.0000001%". *Answer:* each lever shows as worked, as fix A does for the rate: "+0.0000001%" and "−0.0000001%" (`signedPct` through `plainNumber`), and "₹18,00,000 → ₹18,00,000.01" (`loanText`, which shows paise only when there are any). The limit's line stays out when it moves by less than a rupee. Skill: show-dont-tell.
7. **Check: on the report, higher costs lower the working-capital limit** (Costs +15% at Rate 13: ₹3,77,556 → ₹3,60,957; +47%: ₹3,25,545). *Answer:* this is right; nothing to fix. By the second method of lending, the need is 75% of stock and debtors less the creditors. Stock and creditors are each 30 days of the variable costs. So each rupee more of costs adds ₹0.75 of financed stock and ₹1 of creditors, and the need falls. Sales × 30 ÷ 365 × (0.75 − 0.25 × v) = ₹79,20,000 × 30 ÷ 365 × (0.75 − 0.25 × 0.782) = ₹3,60,956.71 at +15% (v 78.2%), and ₹3,25,544.55 at +47% (v 99.96%), against ₹3,77,556.16 as planned. This is worked again in tests/scenario.test.ts. Skill: loan-cash-model.

## Next row: what SUBS4 found on the way

Not this row's, none fixed in #340. Size S to M.

1. **The project report's own boxes have no range.** At 45% or 70% its rate throws in the schedule, uncaught (`Report.tsx` → the year by year → `engine/loan.ts`), and the page breaks; at 0.0000001% its figures are withheld; its loan takes any amount. Plan: read them through `RATE_RANGE` and `AMOUNT_RANGE` (`worked/scenarios.ts`), as the DSCR's boxes and the scenarios do, and catch `ScheduleRefused` where the page calls the engine.
2. **Both engines withhold every figure near a nil rate** (0.0000001%): their checks' closed forms lose precision there. Plan: a nil-rate branch in each check's closed form (P ÷ n), worked again by hand.
3. **The DSCR's years stop at 30** (`MAX_YEARS` in `dscr/model.ts`), and its tenure box takes 30 years: a 30-year loan drawn after April spans 31 years, and the page asks for a projection it has no year for ("Projections for 2056-57"). Plan: the years from the loans' own span, or a tenure box that stops where the years do; Rahul's call if it changes what the page asks.
4. **The report with 360 months reads its lowest year as −1.88** (on the walk's case; −16.81 on O20's) **in 2056-57**, its last part year. Cause not looked into. First: work that year by hand, its profit and its debt service, and see which is cut wrongly.

## For Rahul

D-UX-405: the yellow edge down the side of every sheet is gone, on O19's walk; the rest of the sheet's look stays. Say if you want it back.

Nothing else needs your answer. To try: on the DSCR, finish the default path, then under the answer "Add a scenario": change the rate, the tenure or the profit; the sheet shows the result as you type, Done keeps it beside the case as typed. Up to four.

## Notes

- `profitMoved` adds a float: 10% of 4,50,000 is 45,000 exactly, but other percentages may not be; the test compares to two places.
