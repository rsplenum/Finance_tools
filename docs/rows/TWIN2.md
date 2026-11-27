# TWIN2: Make it work, one part

The row: `docs/HANDOFF.md` (M, high), ranked 2nd in `docs/TWINS.md`. Built 27-11-2026 in the review lane, after TWIN3.

**Deliverable.** `site/src/MakeItWork.tsx` served only the old DSCR board, on no page, while the three live tools each drew their ways on their own. It is now the one part they all draw: the DSCR's ways that work, the project report's ways and mixes and its sliders, and the CMA's plan sliders. A repayment a fix takes to whole years now has the fewest that work beside it, on all three (D-POL-24).

## What changed
- **The part.** `Ways` and `WayCard`: a card of what a way changes (as "was → becomes" rows, as lines or as one sentence), its notes, the question it leaves open, what the promoters bring and the checks it passes, with one "Use this"; when its repayment went to whole years, the fewest that work sit below with their own button. `PlanLever` (moved here from `Board.tsx`): a lever by hand, its slider, its move and the figure it gives, and the fewest beside it while it stands where the plan put it. Each tool hands in its own words and test ids (`tid`); the part works out no figure (rule 12).
- **The DSCR**: its ways (`Options`) are the part's cards, titles still `h3` under "Ways that work".
- **The project report**: its ways (keep the loan, change the loan, the repayment), its mixes (`FixIt`) and its sliders are the part's.
- **The CMA**: its plan's sliders are the part's `PlanLever`.
- **The old board is gone**: `dscr/MakeItWork.tsx`, `dscr/Levels.tsx`, the old `DscrCalculator` in `dscr/Calculator.tsx`, and in `dscr/rounds.ts` the linked sliders and the rounds. Their places are off the twins map.
- **Whole years (D-POL-24), in the engine** (`engine/work.ts`, `engine/solve.ts`, `engine/cma-plan.ts`):
  - the report's "A longer repayment" goes to whole years, the holiday inside, the fewest beside it with the interest they save;
  - a report mix that moves the repayment ends on whole years, the plan as found beside it;
  - the CMA's "Repay the term loans over longer" adds whole years of months, the fewest beside.
- **The words.**
  - A repayment says its term: "132 instalments, a term of 11 years (now 60 instalments)" and "Instalments: 60 → 72, a term of 6 years".
  - The CMA says "+36 months (3 years)".

## Checked
- **Figures, by hand** (rule 15; fictional case R, 25 L at 10%, equal principal, `tests/report.test.ts`; case M, `tests/cma-plan.test.ts`). The interest of equal principal over n months is P × r ÷ 12 × (n + 1) ÷ 2, so two terms differ by P × r ÷ 12 × (their gap) ÷ 2:

  | Case | Whole years | Beside it | Interest | By hand |
  |---|---|---|---|---|
  | R at 70 L of sales, a longer repayment (falls short alone, so the engine's only) | 132 (11 years) | 127 | 52,083.33 less | 25 L × 10% ÷ 12 × 5 ÷ 2 |
| R at 77 L, a longer repayment (on the page) | 84 (7 years) | 76 | 83,333.33 less | 25 L × 10% ÷ 12 × 8 ÷ 2 |
  | R at 70 L, a 6-month holiday | 90 (96 months, 8 years) | 87 | 31,250 less | 25 L × 10% ÷ 12 × 3 ÷ 2 |
  | R at 75 L, Borrow less | 21,29,000 over 72 (6 years) | 66 | 53,225 less | 21,29,000 × 10% ÷ 12 × 6 ÷ 2 |
  | R at 72 L, holiday 6, Balanced | 14,38,000, holiday 1, 47 (4 years) | 54 | 41,941.67 more | 14,38,000 × 10% ÷ 12 × 7 ÷ 2 |
  | CMA case M, renewal, sales held | +36 months: 2,66,667 due | +30: 2,82,353 | | 12 × 24 L ÷ 108; ÷ 102 |

  The engine's tests (`tests/work.test.ts`, `tests/solve.test.ts`, `tests/cma-plan.test.ts`) say the same, a second time through `interestOver`. Each whole-year answer and its fewest pass; one step under the fewest misses.
- **The pair at 77 L, by hand** (`tests/work.test.ts`): ₹77,92,400 of sales over 72 instalments. 25 L ÷ 72 = 34,722.22 a month; the first year's interest (12 × 25 L − 34,722.22 × 66) × 10% ÷ 12 = 2,30,902.78, with the limit's 55,000; EBIT 35% × 77,92,400 − 18 L − 4.4 L = 4,87,340; PAT (4,87,340 − 2,85,902.78) × 68.8% = 1,38,588.81; DSCR (1,38,588.81 + 4.4 L + 2,30,902.78) ÷ (4,16,666.67 + 2,30,902.78) = 1.25005. One tenth less (77,84,700) gives 1.24718. The plant it needs, 77,92,400 × 1.1⁵ ÷ 0.85 = 1,47,64,398, is the page's.
- **Tests**: the page's words for case R at 77 L (`tests/report-page.test.ts`): the way, its fewest and its button.
- **Looked at** 390 and 1440 px, light, with a walk that types each case: the DSCR's ways (case S: 8 years, 7 years 10 months beside, ₹15,672 less; its button uses it), the report's ways at 70 and 77 L (the fewest's button writes "Instalments: 60 → 76"), its mixes (Earn more, Balanced), and the CMA's plan (case M renewal, sales held at none: +36 months (3 years), 30 beside; its button sets 30). No page scrolls sideways and there were no script errors.
- **Rules.** 12: the part only shows the words each tool builds from its engine. 13: no new rate. 14: no fact defaulted; a way shows only once its engine has it. 17: no field added. 19 to 21: no data, no marketing, no "architect".

## Found and fixed
- **The DSCR's way titles lost their headings**: the shared card wrote each title as a line, so the DSCR's ways dropped out of the page's outline under "Ways that work". The card now takes a heading level (`h`), and the DSCR passes `h3`, as before.
- **Dead code**: `dscr/rounds.ts` still held the old board's rounds, linked sliders and figures after the board went. It keeps only what the ways use (their titles, `optionsOf`, `leastOf`, the term in words).
- **The twins map** said the DSCR's board and the report's ways were twins drawn twice. The make-it-work row now names the one part and each tool's place on it.
- **A pair that changed nothing** (on main too): when a longer repayment worked alone, "Sell a little more and repay over 7 years" offered sales of "₹77,00,000 (now ₹77,00,000)" with 84 instalments, the repayment alone again. The search now stops at a repayment that needs no more sales; at 77 L the pair is ₹77,92,400 over 72, and from 78 L there is none (72 alone works) (`engine/work.ts`).
- **The fewest said twice on the CMA**: the plan's months lever had it beside the slider and again in its line alone. With the fewest beside the slider, the line alone drops its copy (the part, for every tool).

## Left
- **The sliders by hand** still move a month a step, and a repayment holiday stays in months: D-POL-24 is about the term a fix proposes, and a slider is the borrower's own hand.
- **The Work's "fix" way** (the report's fix that keeps the loan) takes its instalments from `engine/fix.ts`, which already solves for the fewest; it is not taken to whole years.
- **`salesLonger`** in the report's mixes keeps its month search.
- **The DSCR has no by-hand mode on a page** after the old board went: its ways are the cards only. The project report and the CMA keep their sliders.
- **`dscr/rounds.ts`** keeps its name, though it no longer holds rounds; renaming it touches every import for no gain to the reader.
- **The engine's linked-slider functions** may now have no caller on the site; they still have their tests.

## Traps
- **Two `least`s**: the engine's `least` (the fewest that work, a number of months with the interest it saves) and the part's `least` (its line and button words) share a name; the page turns one into the other.
- **Two `Ways`**: `Report.tsx` had its own `Ways`; it imports the part's as `WayList`.
- **The twins map** matches a place line on many rows: edit `docs/twins.json` as text inside the row's block (`"id": "make-it-work"` to the next `"id"`), with no trailing comma, then `npm run twins` and `npm run map:take`.
- **Pruning a file**: its imports run over several lines; take out each name it no longer uses, then run tsc.
- **One ship at a time**: two ships at once made a vitest test time out.
- **A way that falls short alone is never drawn** (`keepNot`, `changeNot`: D-UX-352). Case R at 70 L's longer repayment is one: walk 77 L to see the fewest on the page.
- **The CMA's sliders replan only on "Work out the rest"** (`cma-plan-rest`): a walk that moves one and reads the months lever sees "As typed" until it is clicked.
- **CI on 27-11-2026** failed every run from 03:30 in two seconds with no runner (main's too): GitHub Actions itself, not a branch. Check main's latest run before chasing a red check.
- **The DSCR plan's focus finding** ("focus: dropped to the page after the last step", `/dscr/ plan phone dark`) stopped the ship once on 27-11-2026, after main's ELIG1 and FILM6 came in. It did not come back in two runs of the page's check, and in 12 timed probes, 1×, 4× and 8× CPU, focus sat on the page's H1 two frames after the last step every time. ELIG1's CI met the same finding on `/dscr/ plan desktop` without TWIN2's code (docs/rows/ELIG1.md). Its cause is not yet found. TWIN2 does not touch the heading's focus (`dscr/Worked.tsx`, the report's effect); a lead for whoever meets it again is the order of Preact's effect (a frame, then a task) against the check's two frames.
