# NEW4: Rahul's review of the estimate (27-11-2026)

Branch `new4-assumed`. Written here, not in `docs/REVIEW-LEDGER.md` or `docs/HANDOFF.md`, which belong to the roll-up: copy the points into the ledger's estimate section when it rolls up.

## The points, in Rahul's words, and how each was answered

| # | Rahul | Skill | Answered |
|---|---|---|---|
| 1 | "What we assumed" is a wall of text; on a phone the Rooms reason alone runs ten lines | show-dont-tell | **Done, as a class.** One shared part, `AssumedList` in `site/src/fields.tsx`: a row each, what and a value of a few words on one line (Rooms: "8 rooms, as a usual 2 BHK"), the reason in one short sentence under it, then **Source**: one tap opens the whole value, the whole reason and the source's links. `Ledger` now draws through it. Started from the project report's fix of 15-11-2026, which the report keeps (tap the value to change it). |
| 2 | Show "Compare the five levels, section by section" in Simple as well | show-dont-tell | **Done.** Simple's report has a fold "Compare the five levels, section by section" under the picture, the same table as Professional's (`CompareBody`, shared). |
| 3 | **A repeat of point 1, not answered** (27-11-2026, on the preview at 390 px): "you have just hid it under the rug when I asked you to do a thorough cleanup. You can do so much cool stuff here, you have dimensions, you can communicate through sketches of room by use of graphics (line graphics for example not limited to). You have to find a way to communicate it more effectively, the current form of text magma is just going to drive people away." Why the first fix missed: it shortened the words and folded the rest behind Source; the tap still opened the same wall, and nothing was drawn where the engine has every room's sides, door and window | show-dont-tell | **Done, drawn.** The estimate's assumptions are pictures made from the engine's own figures, both modes (below, "Point 3: drawn"). |
| 4 | (27-11-2026, on the drawn preview) "how does it say 8 rooms as usual 2bhk. It's 2bhk how can it have 8 rooms" | show-dont-tell | **Done.** The Rooms value now says what a buyer counts: "2 bedrooms, living and dining, kitchen, 2 bathrooms, balcony" (`counted()` in `engine/architect.ts`; a 1RK reads "1 room, kitchenette, 1 bathroom"); the passage and foyer move into the reason line. The same words on the screen in both modes, in the plan's heading line, in the PDF annex (the count, then each room's size) and in the twins map's "assumed" row. Tested for 1RK, 2BHK and a 3BHK with every extra (`tests/layout.test.ts`): no "N rooms", no passage in the count. |
| 5 | "The drawing should be logical, do some architectural research, in the pictures I saw, there is no passage between bedroom and living room, the stairs open in to bedroom, the kitchen is not even inside the flat it's outside the floor hanging. Civil engineers and architects will laugh at us and won't take us seriously at all." | show-dont-tell (a new one may be due: how a home is laid out) | **Done.** A new layout in `engine/layout.ts` replaces the door-joined packing: rooms placed in the order a visitor meets them, by nine rules dated and sourced in `engine/data/layout.json` (below, "Points 5 and 6: built"). Tested from 1RK to 5BHK, flats and houses of one to four floors (`tests/layout.test.ts`): every room inside one outline, windows only on outside walls, each door on the wall it shares with the room it opens into, the stair in the shared space. |
| 6 | "Can we also have the user move blocks around like kitchen, bedroom, living room, bathroom etc. so that it becomes even better and compelling … for a new entrant their product has to be so compelling that users will be compelled to try it once and then we can convert that handshake in to a relationship built on quality and trust." | smooth-flow, show-dont-tell | **Done.** Every room on the plan moves: drag with a mouse; on a phone tap it, then drag; or Tab to it, the arrow keys move it (Shift goes further) and R turns it. Rooms snap to each other's walls. Each move is checked against the same nine rules, and a broken one is said in plain words under the plan ("The kitchen stands apart from the rest of the home.") with the rooms concerned tinted red. "Put the rooms back" undoes every move. A move never changes a size, a count or the price (rule 12); the site check moves the kitchen and the living room and reads the price before and after. |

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

## Points 5 and 6: built

- **The rules** (`engine/data/layout.json`, 27-11-2026, each with its source and why; the rule texts and the breach texts are data, not code):
  1. Every room sits inside one outline: none over another, none apart, no closed gap left between rooms.
  2. The front door opens into the passage and foyer, on an outside wall (a flat's onto the building's lobby); the living and dining opens off the foyer.
  3. Bedrooms, the study and the store open off the passage, not through the living room or another bedroom.
  4. The kitchen opens off the living and dining, its window on an outside wall; the utility opens off the kitchen.
  5. The living and dining, each bedroom and the study have an outside wall long enough for their windows: a tenth of the floor (Model Building Bye-Laws 2016).
  6. A bathroom opens off the passage or inside its own bedroom, never into the kitchen, with a wall to the outside air for its ventilator (MBBL 2016, cl. 4.5.3 a).
  7. In a house the stair stands in the shared space: it rises from the passage or the living room, never from a bedroom; on an upper floor its landing is the hall.
  8. The balcony opens off the living room, its long side open to the air.
  9. Only where the passage has no wall left does a bedroom, the study, the store or a shared bathroom open off the living room.
- **The layout** places the rooms in that order by a small search that keeps the outline compact and every room that needs light on an outside wall, then puts the doors on shared walls, the front door on the passage's outside wall nearest the living room, and each window on its room's outside wall. A five-bedroom flat with every extra takes about a second, so it runs off the page's thread (`site/src/estimate/layout-worker.ts`); the board waits with "Laying out the rooms…".
- **The board** (`PlanBoard` in `site/src/estimate/Drawn.tsx`): one floor at a time with floor buttons for a house; each room a focusable button ("movable room"), its name and sides read out; a ring round the room picked; the rule list in a live region, so a screen reader hears what a move broke.
- **The colours**, Rahul's note "I liked the original color scheme": the grey of the first preview was an accident (per-room colours that did not resolve fell back to black). It is now deliberate: rooms in the ink colour at a light tint, the passage, balcony and stair paler, a broken rule's rooms tinted red, the plot red-tinted when the house is larger than it; in dark mode the same tints of the dark theme's ink, so the rooms read lighter than the page and the passage closer to it.
- **Walked** at 390 and 1440 px, light and dark: 1RK, 2BHK, a 5BHK with every extra, a four-floor house, a house larger than its plot, the bathrooms alone; and the kitchen moved off by its keys (two rules broken, the price unchanged). Screenshots in the PR.

## Defects met and fixed on the way

- Codes on screen: the estimate's Rates reason showed "(E2, D-DATA-09)"; the DSCR showed file names. `plain()` in `site/src/words.ts` now strips both, and the DSCR Simple's own copy of it is gone.
- The word "architect" on screen: the Rates reason said "the architect's rules" (rule 21); `engine/data/sources.json` now says "the estimate's rules of thumb".
- Doors and windows repeated its value in its reason; reworded.
- A tap said the reason again, in other words ("The only growth asked for is in sales" under "Only the growth in sales is asked…"). `beyond()` in `site/src/words.ts` now shows only what the whole why adds; tested in `tests/assumed-words.test.ts`. A dated code, "(O3, 26-11-2026)", was also reaching the report's screen; `plain()` strips it.

## For Rahul

- Points 4 to 6: open the estimate, give a home, open "What we assumed". The rooms read as a buyer counts them; drag a room (on a phone, tap it first), or Tab to it and use the arrow keys; the plan says what a move breaks, and "Put the rooms back" undoes it. The price never moves.
- **Letting the layout change the price** is not built, as you asked: a move changes only where a room sits. If you want it later (a longer passage, more outside wall, more plaster), it is an engine change with its own worked cases.
- **A 5BHK flat with all four extras** (pooja, study, utility, store) keeps two rules it cannot meet in its first layout, and says so under the plan: the store room's door does not reach the passage, and the living and dining has too little outside wall for its windows. A 5BHK with every extra rarely fits one flat floor; say if the extras should go to a second floor in a house instead.
- **A 1RK's passage** comes out 0.83 to 0.96 m wide, below the bye-laws' 1.0 m for a passage in a home (MBBL 2016, cl. 4.24.7). It is the estimate's own share of the carpet area, not the layout's; widening it changes the priced sizes, so it is for you to say.
- **Windows onto the balcony**: the light rule lets a room's window look onto the balcony, which is open to the air. That reading is ours; the bye-laws speak of an open space, not a balcony.
- **Sources not reached**: housing.com, magicbricks.com, nobroker.in and squareyards.com are blocked here, and the National Building Code 2016 text was not reachable; the rules rest on the Model Building Bye-Laws 2016 and published Indian plans and their reviews. Allow those hosts if you want the rules checked against more published plans.

- Point 3: open the estimate, give a home, and open "What we assumed". The rooms, the height and (for a new house) the plot are drawn; tap "Why, and the sources" under any of them for the reasons.

- The short reasons are new words on every tool (about 60 of them). Read a few on the estimate and the DSCR; any that reads wrong is a one-line change in the data file named above.
- The papers keep the full reasons. Say if they too should take the short form with the long one in a note.
