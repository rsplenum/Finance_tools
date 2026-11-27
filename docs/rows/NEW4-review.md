# NEW4: Rahul's review of the estimate (27-11-2026)

Branch `new4-assumed`. Written here, not in `docs/REVIEW-LEDGER.md` or `docs/HANDOFF.md`, which belong to the roll-up: copy the two points into the ledger's estimate section when it rolls up.

## The points, in Rahul's words, and how each was answered

| # | Rahul | Skill | Answered |
|---|---|---|---|
| 1 | "What we assumed" is a wall of text; on a phone the Rooms reason alone runs ten lines | show-dont-tell | **Done, as a class.** One shared part, `AssumedList` in `site/src/fields.tsx`: a row each, what and a value of a few words on one line (Rooms: "8 rooms, as a usual 2 BHK"), the reason in one short sentence under it, then **Source**: one tap opens the whole value, the whole reason and the source's links. `Ledger` now draws through it. Started from the project report's fix of 15-11-2026, which the report keeps (tap the value to change it). |
| 2 | Show "Compare the five levels, section by section" in Simple as well | show-dont-tell | **Done.** Simple's report has a fold "Compare the five levels, section by section" under the picture, the same table as Professional's (`CompareBody`, shared). |

## Where else point 1 reached

- **Estimate**, Simple (the report's fold, two columns from 1024 px) and Professional (the plan's "What we assumed", its Change buttons for the height and the plot kept on their rows).
- **Project report**, the check page: the same rows; the value still a tap to change it.
- **DSCR**: since TWIN2 (#274) one list in both modes, "We filled in the rest" in `site/src/dscr/Worked.tsx` (a copy, changed in place): the reason under each line, and on tap only what the whole why adds, the date it was set and Change.
- **CMA**, "How this is worked out", through `Ledger`.
- Each reason is written once, beside its long text: `reason` (and `brief` where the value is long) in `engine/data/defaults.json`, `report.json`, `cma.json`; the estimate's in `engine/architect.ts` (`REASON`), as some depend on the case.
- The papers (estimate PDF, DSCR, report and CMA documents) keep the whole wording, unchanged: a lender reads the paper in full.
- The map: `docs/twins.json` has a new part, "What we assumed", naming all of these.
- The skill: `show-dont-tell` has a row for an assumption list and a sweep line for one that runs past two lines on a phone.

## Defects met and fixed on the way

- Codes on screen: the estimate's Rates reason showed "(E2, D-DATA-09)"; the DSCR showed file names. `plain()` in `site/src/words.ts` now strips both, and the DSCR Simple's own copy of it is gone.
- The word "architect" on screen: the Rates reason said "the architect's rules" (rule 21); `engine/data/sources.json` now says "the estimate's rules of thumb".
- Doors and windows repeated its value in its reason; reworded.
- A tap said the reason again, in other words ("The only growth asked for is in sales" under "Only the growth in sales is asked…"). `beyond()` in `site/src/words.ts` now shows only what the whole why adds; tested in `tests/assumed-words.test.ts`. A dated code, "(O3, 26-11-2026)", was also reaching the report's screen; `plain()` strips it.

## For Rahul

- The short reasons are new words on every tool (about 60 of them). Read a few on the estimate and the DSCR; any that reads wrong is a one-line change in the data file named above.
- The papers keep the full reasons. Say if they too should take the short form with the long one in a note.
