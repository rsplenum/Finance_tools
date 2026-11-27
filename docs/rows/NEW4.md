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

## Review at the row's effort (27-11-2026)

**Checked:** the diff whole; rules 12, 13, 14, 17, 19, 20, 21; the page at 390 and 1440 px, odd cases first (a work change mid-way, Start over with a half draft, Professional edits then Undo); the PDF, Word and Excel read back as text.

**Figures worked twice (rule 15):** every level of the renovation strip (8,40,271.24 / 12,47,185.23 / 18,30,110.79 / 28,41,478.94 / 54,71,441.42) and the new G+1 house agree with `architectCheck` to the paisa; interiors Premium ₹17.6 lakh; a 12 lakh budget offers later → ₹11.6 lakh and Standard → ₹10.2 lakh. `tests/budget.test.ts` now pins the renovation and the house, each option against a second working of its own input.

**Found and fixed:**
- No h1 on Simple's report and Professional, and nothing moved focus or scroll on a change of view: the bar is now the page's h1; each view change scrolls to the top and puts focus on the heading.
- Changing the work to a new house on the reading waited forever on "Working it out": a reading with a fact missing now says what is still needed, with one button to answer it.
- Edits in Professional skipped the bar's Undo: every change, from either mode, goes through one recorder.
- Undo of Start over with a half draft came back to a dead end: it returns to Professional, where each answer shows, as the row's own rule says.
- Professional under Simple drew its own Clear all beside the bar's Start over (two buttons, one test id): the bar's alone stays.
- "A Premium interiors" read wrong: "Premium interiors for a 2 BHK flat".
- The picture's unit sat far below its bars: it now stands by the picture's heading.
- `later` in `architect.json` carried no date of its own (rule 13): dated 26-11-2026.
- Unused words left from the example card went.

**Seen, not changed:**
- When the borrower's own choices raise a level's cost, "a level lower" goes to the next level down; it never offers the same level's package without those choices. Worth a look by Rahul.
- The budget card's `laterWhy` is a shorter page wording of the data's `why`; they say the same.
- "As an architect would" in the meta description predates NEW4 and is the work, not a name (rule 21).
- No word "architect" on the page or in its files; every rate comes from `architect.json` with its source and date; every stated assumption shows its reason.
