# UX1: one design from the first screen to the last, in every tool

The row: `docs/HANDOFF.md` (L, high, in parts). Review UX-1 (`docs/REVIEW-LEDGER.md`), Rahul on 01-12-2026: "basically i saw three areas in every tool that needed a more thoughtful look … there are pockets of great UI/UX but not from start to finish at every turn, no sir we are far from that." Again: O1, O2, RC1, each fixed block by block.

**Deliverable.** One written hierarchy for the three moments every tool has, the first screen, the journey and the answer, then each tool brought to it in turn. Done only on Rahul's word, every tool walked from first screen to paper.

## The plan
1. **Write the hierarchy first** (UX1a, S): a short page in `docs/DESIGN.md` for each moment, with what goes where at 390 and at 1440 px and what is said once. The first screen: the title and the picture of the answer side by side on a desktop, one action, never "somewhere in the middle, somewhere on the side". The journey: steps left with a bar and what comes next, the card still, the answers below it (as ELIG8 built in the eligibility), what each step is for in one line (as the DSCR does). The answer: the one figure and its verdict, then what moves it, then the working, then the report; one heading level each, and the same order in every tool. Publish screenshots of today's three moments in all five tools beside a mock of the hierarchy, for Rahul's word before the build.
2. **The still screen in the copies** (UX1b, M): the DSCR, report, estimate and CMA draw their answers block as a copy, not `AnswersRail` (`docs/TWINS.md`, the answers block). Bring ELIG8's still screen to each: the steps-left line with a bar, the card on top and the answers below it, the footer below the screen while asking, the answer panel sticky on a desktop. Better: make the copies one part.
3. **Each tool's first screen and answer** (UX1c onwards, one tool a session): the estimate first, with EST3; then the DSCR, the report, the CMA, the eligibility.

## Known
- The read-back line under a box reserves one line; two on a phone would push Next under the keyboard (the DSCR's check). A shorter read-back, or Next beside the box on a phone, would let it stay still.

## UX1a, built 02-12-2026: Rahul said yes on 02-12-2026 (D-UX-408)
- **The hierarchy**: `docs/DESIGN.md`, "The three moments, one hierarchy in every tool".
- **Today beside the proposal**: https://claude.ai/artifact/991h5h4iFKb17XG1zD86nc (private to Rahul). The five tools at 1440 and 390 px, light, motion reduced, built from `main` after #360; their states are `STATES` in `scripts/design-checks.mjs` (the DSCR start, ask and result; the report empty, partly and result; the estimate empty, two answers in and simple; the CMA empty, books and result; the eligibility empty, ask and result). The mocks are drawn by hand with the DSCR's engine figures (₹5 lakh profit, ₹10 lakh at 12% over 5 years: carries ₹12.36 lakh, average 2.07, lowest 1.54).
- **Two calls, Rahul yes on both**: Start as the only filled button on a first screen, Professional a link; the answer's four blocks named the same in every tool (The answer, What changes it, How it is worked out, Your report).
- **Found walking today**: the DSCR's desktop first screen has no picture, its right half empty (with motion on too); the report has no first screen, it opens on the form; the CMA's verdict sits beside its statement form; the DSCR's answer has eight `h2`s in a row, two called "Year by year".
- **Rahul, 02-12-2026**: the last block is "Your report", never "papers"; headings and labels in everyday speech with a professional finish, no filler phrases (D-UX-408).
- **Next**: UX1b, the still screen in the four copies (step 2 of the plan), with the first screen's one action carried in the same session where it is a line in the shared door.

## UX1b, built 02-12-2026: for Rahul's word
- **One part**: `worked/Still.tsx` (`StepsLeft`, `Taking`, `nowLine`) and `Ask`'s new `still` prop. With it, Ask draws the still screen once for every tool that asks one question a screen: Back and Start over on one line at the top; "9 questions left", a bar and "Now: Profit, then 8 more questions" over the card, in place of "3 of 11" and its segments; the answers so far under the card (`AnswersRail`, newest first, a tap goes back to that question); on a desktop (lg) the answer taking shape in a sticky column beside it, the engine's figure once it has one, else the questions it waits on as chips, each a tap to its question. On a phone that column is not drawn; the full-screen ask keeps the footer off the screen while asking.
- **Where**: the DSCR (its `Answer` or `Needs`), the estimate (its reading, else the questions left), the CMA (the limit by the books, else the first figure from sales alone, else the questions left). The eligibility's own line is now `StepsLeft` too (same test ids). The worked example keeps the old stepper (its band and hints already fill the screen).
- **Before and after**: https://claude.ai/artifact/FB3vtnemaND83ZDNt2VCiq (private to Rahul).
- **Left for UX1c**: the project report still asks in its own form with its Companion beside it; its steps-left line and answers block are not yet on the part. The read-back line under a box (Known, above) is unchanged.
- **Next**: Rahul's word on UX1b; then the report onto the part, and UX1c, the estimate's first screen and answer with EST3.

## UX1b for the report, built 02-12-2026: for Rahul's word
- **Rahul, 02-12-2026** (a photo of arthaganit.com/project-report after #362): "Project report still shows the old interface even after merge". #362 was live; the report had been left for this part.
- **Now**: the numbered stepper (1 to 6) and "Step 1 of 6" are gone; over the step, `StepsLeft` (`rep-left`): "13 questions left", the bar by steps, "Now: The loan, then 3 more steps". The count is the engine's needs, the same number the panel beside says ("The figures show once 13 more answers are in"). Under the step, the answers given so far (`report/answers.ts`, `AnswersRail` `rep-rail`), a group a step, newest first, a tap opening its step at its box. The bar at the foot drops its "13 questions left" until figures stand (said once). The panel beside (`Companion`) stays the report taking shape on a desktop.
- **Scripts**: the site check's `repTo` and `stepped.mjs` reach a step by Next and Back, as a reader does.
- **Left**: the report's own first screen (UX1a: "the report has no first screen, it opens on the form"), with UX1c's turn for the report.
