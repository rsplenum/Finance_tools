---
name: smooth-flow
description: How a user moves through a tool in this repo without getting lost - the order of steps, editing a figure, offering a fix, the verdict, the end, focus and the keyboard, what shows when. Use it whenever building or changing a step, a button, an edit, a fix, a sheet or pop-up, a verdict or a download, on the DSCR, the project report, the estimate or the CMA. Built from Rahul's reviews where "change" flew elsewhere, fixes appeared in five places, the page filled itself on opening and figures showed before they were true.
---

# Smooth flow

**First, Rahul's repeats** (EL-28): the nine in `walk-and-space`, "Rahul's repeats", walked on every screen before handover (`npm run rahul-walk` for the eligibility).

Rahul's second most repeated ask: *"work with the user always in mind and how he may perceive the UI/UX"*. Each item below came up in both the project report and the DSCR, a week apart. Check every one on every tool you touch. Start from the map, `docs/TWINS.md`: the row of the part you change (steps, sheets, Make it work, change in place, the verdict, the download) names every place it shows, shared or a copy.

## The test every asking screen passes (binds; D-UX-429)

Rahul, 08-12-2026, for all UI/UX: "break the experience into a conversational, multi-step wizard with progressive disclosure and a persistent summary rail. In financial services, high-friction forms fail because users feel overwhelmed by a wall of inputs and lose trust if they cannot track their progress or verify their entries or go back and make changes in data entered, add new data or delete entered data". He is the reviewer for now; no script checks it yet (row WIZ1). The nine points, in `docs/DESIGN.md` ("The wizard test"): a conversation; steps of one topic; only what the answers call for; the case so far in view; progress always said; every entry read back; go back and change with nothing lost; add at any time; delete at any time. Walk all nine before showing Rahul. Built first on the eligibility's Simple way (`site/src/eligibility/Wizard.tsx`).

## The path

The walk a step at a time, the summary rail, add and delete on every list, and space and proportion: skill `walk-and-space` (UX-35), which binds every screen; this skill is how a user moves within it.

1. **Nothing moves or fills itself on opening.** Kept answers wait for "Carry on" or "Start fresh". A tap never takes the reader away from the block they are on.
2. **Nothing shows before it is true.** A verdict, year by year or chart waits for its facts; before that, a count and chips of what is left. A partial figure is marked with what it leaves out.
3. **One verdict, said once,** before any download; the download never reads as fine when a benchmark is missed.
4. **Order by the user's path.** Nothing new is offered after the end; extras ("bank's other checks", "more options") sit beside the question they answer, closed, saying what they add, or after "You can stop here".
5. **Simple and Professional differ in how they ask,** not in what they work out.
6. **An early choice decides what comes later** (FLOW1, a repeat of D-UX-384): every question, check, option, assumption, hint and paper line the case rules out is gone, through one choice map the page, the model and the papers all read (`site/src/dscr/choices.ts`, walked by `tests/flow-choices.test.ts`); and every "if things go worse" keeps a way back (change, clear one, clear all). For the eligibility the engine's `questions(input)` is that map, and the strip of steps left shrinks as answers rule steps out (Rahul, 27 and 28-11-2026: "each option user chooses and gives us information, should decide what is not applicable to the user now").

## Editing

**The cornerstone** (Rahul, 08-12-2026, ledger EL-17): *"a user filling information step by step will want to go back and amend what he entered or add more things or delete things. A human being is both rational and irrational and we don't get it right the first time."* So, on every tool: every answer stays on the page or one tap away, with what was typed kept; a way back is always there, any number of steps, and never loses what came after it; every list (applicants, incomes, loans, years, lump sums) has Add and Remove at any time, also after the answer; no edit is a dead end. One page of every box is not the answer to this (EL-24, D-UX-428: "a wall of inputs"): steps with the case so far in view are; a whole form is a Professional way at most.

7. **Change in place.** Every figure the user gave changes where it shows, in both modes, on the page and in the summary: one sheet (`site/src/worked/Sheet.tsx`) riding the keyboard, never an inline pop-over, never a jump to another step.
8. **Never re-ask** a figure already typed; tapping it opens the card it came from.
9. **Switching between one figure and its parts keeps both.**
10. **Focus without a keyboard**: a box that takes focus by itself goes through `focusBox` so the help shows first.

## Fixes

11. **Every fix in one place** ("Make it work"), one button kind, applied where tapped, with its effect visible next to it; a slider's result rides with the slider on a phone.
12. **Two features doing one job become one** (What if and "how far" became one list of cases with break points).

## Before handover

- Walk each tool you touched end to end at 390 px, both modes, empty, half-filled and complete; and the same path in the other tools that share it (the project report and DSCR share `worked/`, the check, the sheet).
- Note in the PR where else each fix applied.
