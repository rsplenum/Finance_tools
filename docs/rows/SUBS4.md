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
| ₹1,00,000 Cr (a lakh crore) | — | — | ₹22,24,44,47,684.90 | — | no |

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

1. **An 80-letter name with no space broke its card** (blocker): a name keeps at most 40 letters (`NAME_MOST`, the box stops there and Done keeps 40); the card, the ladder's label and the sheet's title wrap any long word.
2. **At 390 a long name pushed the sheet's title and close button off screen**: the title wraps; the close button's right edge stays at 370 of 390.
3. **A scenario that could not be read** (rate "abc"): each tool reads a lever one way (`leverOf`); the box is marked once the user leaves it, with what to type ("Type a rate under 100, as 11."); Done goes back to the box instead of closing; closed another way, the card says "Needs a fix" and names the box, and its line on the ladder stays, "Needs a fix: Rate", with a dash for its figure and no bar. The report's tenure inside the holiday says the same way ("type more months than the holiday of 6").
4. **The DSCR's ladder cut a long name at 390**: the label wraps, here and on the two ladders that share the part (the DSCR's bank tests, the report's What if).
5. **A yellow left edge on the sheet at 390**: kept. It is the sheets' look from Rahul's sixth review (D-UX-383); in dark it shares the focus colour, never the shape (an edge down the side, against a ring round a box).

Where else it applied: the sheet's title on every sheet (`worked/Sheet.tsx`, five tools); the ladder's label on the DSCR's bank tests and the report's What if (`worked/Cases.tsx`).

Walked on the built site, /dscr/ and /project-report/, 390 and 1440 px, light and dark: rate "abc" marked after leaving it, never while typing; Done kept the sheet and went back to the box; the card's badge and the ladder's line said what to fix; then rate 11 and 80 Ws typed: 40 kept, nothing wider than its box, no sideways scroll, the badge gone. The site check now walks the same on the report at 390 and 1440.

## For Rahul

Nothing needs your answer. To try: on the DSCR, finish the default path, then under the answer "Add a scenario": change the rate, the tenure or the profit; the sheet shows the result as you type, Done keeps it beside the case as typed. Up to four.

## Notes

- `profitMoved` adds a float: 10% of 4,50,000 is 45,000 exactly, but other percentages may not be; the test compares to two places.
