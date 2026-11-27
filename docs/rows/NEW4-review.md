# NEW4: Rahul's review of the estimate (27-11-2026)

Branch `new4-assumed`. Written here, not in `docs/REVIEW-LEDGER.md` or `docs/HANDOFF.md`, which belong to the roll-up: copy the points into the ledger's estimate section when it rolls up.

## The points, in Rahul's words, and how each was answered

| # | Rahul | Skill | Answered |
|---|---|---|---|
| 1 | "What we assumed" is a wall of text; on a phone the Rooms reason alone runs ten lines | show-dont-tell | **Done, as a class.** One shared part, `AssumedList` in `site/src/fields.tsx`: a row each, what and a value of a few words on one line (Rooms: "8 rooms, as a usual 2 BHK"), the reason in one short sentence under it, then **Source**: one tap opens the whole value, the whole reason and the source's links. `Ledger` now draws through it. Started from the project report's fix of 15-11-2026, which the report keeps (tap the value to change it). |
| 2 | Show "Compare the five levels, section by section" in Simple as well | show-dont-tell | **Done.** Simple's report has a fold "Compare the five levels, section by section" under the picture, the same table as Professional's (`CompareBody`, shared). |
| 3 | **A repeat of point 1, not answered** (27-11-2026, on the preview at 390 px): "you have just hid it under the rug when I asked you to do a thorough cleanup. You can do so much cool stuff here, you have dimensions, you can communicate through sketches of room by use of graphics (line graphics for example not limited to). You have to find a way to communicate it more effectively, the current form of text magma is just going to drive people away." Why the first fix missed: it shortened the words and folded the rest behind Source; the tap still opened the same wall, and nothing was drawn where the engine has every room's sides, door and window | show-dont-tell | **Done, drawn.** The estimate's assumptions are pictures made from the engine's own figures, both modes (below, "Point 3: drawn"). |
| 4 | (27-11-2026, on the drawn preview) "how does it say 8 rooms as usual 2bhk. It's 2bhk how can it have 8 rooms" | show-dont-tell | **Open.** The count adds every space priced (living, kitchen, two bedrooms, two baths, passage, balcony). Say what a buyer counts: "2 bedrooms, living and dining, kitchen, 2 bathrooms, balcony", the passage under it, never one number of "rooms". Every place the Rooms value shows (screen, both modes, the PDF annex, the twins map's "assumed" row). |
| 5 | "The drawing should be logical, do some architectural research, in the pictures I saw, there is no passage between bedroom and living room, the stairs open in to bedroom, the kitchen is not even inside the flat it's outside the floor hanging. Civil engineers and architects will laugh at us and won't take us seriously at all." | show-dont-tell (a new one may be due: how a home is laid out) | **Open.** Why it happened: `planDrawings` in `site/src/estimate/drawing.ts` only joins rooms by their doors and packs them tight; it knows no zoning. A plan needs the order a home is lived in: entry and foyer into living and dining; the kitchen beside the dining on an outside wall; a passage from the living to the bedrooms; bathrooms off the passage or inside their bedroom; the stair (a house) in the common area, never a bedroom; the balcony off the living or a bedroom; one outline with nothing hanging outside it; windows only on outside walls. Research Indian flat and house layouts (NBC 2016 Part 3, published typical 1RK to 5BHK plans) into dated rules in `engine/data/`, then lay out from them; tests: every room reachable through the right rooms, none hanging, windows on outside walls. |
| 6 | "Can we also have the user move blocks around like kitchen, bedroom, living room, bathroom etc. so that it becomes even better and compelling … for a new entrant their product has to be so compelling that users will be compelled to try it once and then we can convert that handshake in to a relationship built on quality and trust." | smooth-flow, show-dont-tell | **Open.** Drag a room on the plan (touch and mouse, and the keyboard), snapping to the others; the plan re-checks the order of point 5 as it moves and says plainly what breaks ("the kitchen has no outside wall"). The priced sizes stay the engine's; a move changes the sketch, not the cost, until the engine reads the layout. |

## Where else point 1 reached

- **Estimate**, Simple (the report's fold, two columns from 1024 px) and Professional (the plan's "What we assumed", its Change buttons for the height and the plot kept on their rows).
- **Project report**, the check page: the same rows; the value still a tap to change it.
- **DSCR**: since TWIN2 (#274) one list in both modes, "We filled in the rest" in `site/src/dscr/Worked.tsx` (a copy, changed in place): the reason under each line, and on tap only what the whole why adds, the date it was set and Change.
- **CMA**, "How this is worked out", through `Ledger`.
- Each reason is written once, beside its long text: `reason` (and `brief` where the value is long) in `engine/data/defaults.json`, `report.json`, `cma.json`; the estimate's in `engine/architect.ts` (`REASON`), as some depend on the case.
- The papers (estimate PDF, DSCR, report and CMA documents) keep the whole wording, unchanged: a lender reads the paper in full.
- The map: `docs/twins.json` has a new part, "What we assumed", naming all of these.
- The skill: `show-dont-tell` has a row for an assumption list and a sweep line for one that runs past two lines on a phone.

## Point 3: drawn

"What we assumed" (Simple) and "What the estimate assumes, drawn" (Professional) are now one part, `Drawn` in `site/src/estimate/Drawn.tsx`, over `site/src/estimate/drawing.ts`, which turns the engine's estimate into marks in metres:

- **The rooms**: a line plan, each room at the sides the estimate prices, with its doors (leaf and swing), windows and vents in their walls, its electrical points as dots, and a scale bar. The rooms are grouped as their doors join them and packed tight, so they read as one home; the note under it says how they join is a sketch, not the owner's plan. A part (kitchen, bathrooms, painting) shows its rooms in colour and the rest of the home faint. A key under it gives the estimate's counts: doors, windows and vents, points. Two layouts, a phone's and a wide screen's, switched by CSS.
- **The height**: for a flat, a cut through its largest lived-in room (a bathroom or kitchen job is cut through the home's, since the Code's least height is for a lived-in room) with the ceiling, the Code's least, the door and window heights and a person for scale. For a house, a cut through every floor with the floor to floor, the slab, the parapet, the stair cabin with its tank, and for a new house the sump and the septic tank (or the sewer). Professional's height box sits under the cut and changes it in place.
- **The plot** (a new house only): from above, to scale, the house in it with its margins, the wall and gate, the paving. A plot smaller than the house is drawn whole and marked "Larger than the plot". Professional's plot sides and the sewer sit under it.
- **The rest**, a tile each with a picture where one says it faster: the sections as chips, in or left out; the city's factor on labour as a bar among the other cities; the stages of a new house as one bar; the structure's rules of thumb per sq ft as a small table.
- Each panel's reasons and sources sit behind one "Why, and the sources"; a tap shows only what the full reason adds (`beyond`), never the short reason twice.
- Every figure drawn or written is the engine's; what is ours is only where rooms sit. One engine change: `height.min` (2.75 m, the Code's least for a habitable room) moved into `engine/data/architect.json` with its source, so the cut can draw it.
- Tested in `tests/drawing.test.ts` across 11 cases (1RK, 3BHK with every extra, 5BHK, each part alone, a four-floor house, a house on a sewer, a house larger than its plot, two floors added, a flat in metres in a city with no figure): no room over another, every room at its priced sides, every mark inside its drawing and its column, the dots, doors and windows equal to the engine's, and every assumption in exactly one panel or tile (`placed`). The site check reads the plan, its key, the cut, no paragraph past four lines and the tap, in both modes.
- Open: the PDF's "Annex 2. What the estimate assumes" stays words, as decided for point 1 (a lender reads the paper in full). `drawing.ts` gives marks any paper can read, so the plan and the cut can go in the PDF as a next step if Rahul wants them.

## Defects met and fixed on the way

- Codes on screen: the estimate's Rates reason showed "(E2, D-DATA-09)"; the DSCR showed file names. `plain()` in `site/src/words.ts` now strips both, and the DSCR Simple's own copy of it is gone.
- The word "architect" on screen: the Rates reason said "the architect's rules" (rule 21); `engine/data/sources.json` now says "the estimate's rules of thumb".
- Doors and windows repeated its value in its reason; reworded.
- A tap said the reason again, in other words ("The only growth asked for is in sales" under "Only the growth in sales is asked…"). `beyond()` in `site/src/words.ts` now shows only what the whole why adds; tested in `tests/assumed-words.test.ts`. A dated code, "(O3, 26-11-2026)", was also reaching the report's screen; `plain()` strips it.

## For Rahul

- Point 3: open the estimate, give a home, and open "What we assumed". The rooms, the height and (for a new house) the plot are drawn; tap "Why, and the sources" under any of them for the reasons.

- The short reasons are new words on every tool (about 60 of them). Read a few on the estimate and the DSCR; any that reads wrong is a one-line change in the data file named above.
- The papers keep the full reasons. Say if they too should take the short form with the long one in a note.
