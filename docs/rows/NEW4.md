# NEW4: the estimate, made new

The estimate takes the DSCR's five parts (docs/WORKED-PAGE.md §4): it opens empty on what it answers and two ways in, Simple and Professional (EMPTY1, D-UX-359, D-UX-360).

## What is built

- **The door.** "What will the work cost?", one line under it, Simple ("6 questions, one at a time, then the cost") and Professional ("Every room, item and rate on one page"), the five levels of the fictional Pune flat as a quiet example, and the line on what the tab keeps. No field shows until a way is chosen.
- **Simple.** The six questions one a screen (`worked/Ask.tsx`): the work (four kinds, or only the kitchen, bathrooms or painting), floors or flat/house, the city, the area, the bedrooms and the level. Then:
  - the reading ("A Premium renovation: about ₹18.3 lakh", ₹ a sq ft and the rates' date under it);
  - one picture: where the money goes, section by section (`AmountBars`, the engine's own section totals);
  - one next step: Download the estimate, which opens its files (PDF, Excel, Word and the bill) in a fold; under the example it is "Use your own figures";
  - Fit my budget (below);
  - the answers as one sentence, each a tap that asks its question again, alone;
  - "Every room, item and rate", which opens Professional on the same answers;
  - What we assumed, folded.
  Undo and Start over sit by the mode switch; Start over can be undone once.
- **Professional** is today's full page (`PlanEstimate`), now run on the page's answers, so every check of it and every file stays as it was.
- **Fit my budget** (`engine/budget.ts`, `fitBudget`). The borrower types a budget; the engine gives whole options and the borrower takes one, never a mix (D-UX-346):
  - *Over budget:* the whole package a level lower (the highest that fits); the same package with only the finishes a level lower, where that differs; or leaving some of appliances, smart controls, furniture and soft furnishings for later (the fewest, then the least left out). The list of what may wait is a stated assumption with its reason in `engine/data/architect.json` (`later`, rule 14).
  - *Within budget:* the highest level that still fits, as "Room to go up".
  - Each is said as was → becomes; Take this applies it, and the same button undoes it.

## Checks

- `tests/budget.test.ts`: the options against the engine's own strip and a brute-force run of every level and every set of sections left for later, on the fictional interiors flat, a renovation and a new G+1 house.
- `tests/budget-view.test.ts`: each option, taken on the page, gives the engine's figure for it.
- The site check walks Simple at 390 px (Premium ₹18.3 lakh; a 10 lakh budget offers Basic whole at ₹8.4 lakh; taken and undone; Professional on the same answers). Every older estimate check now taps Professional first. The design checks gain a `simple` state.

## Assumed (say so in the PR)

- A draft kept in the tab opens on its reading when whole, and on Professional when partly answered, where each answer shows in its box.
- The question ceiling: Simple asks the same six; Professional is unchanged at seven boxes (six and the area's unit).
- "Later" is our own rule (source `own`), not a lender's.

## Left

- Retake the estimate film on the new page (FILM3 retake).
- The 1440 px layout of the Simple reading puts the picture beside the next step; a second look by Rahul.
