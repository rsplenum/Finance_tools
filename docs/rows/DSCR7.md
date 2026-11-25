# DSCR7: Rahul's seven DSCR defects, fixed as classes

Rahul's review of 25-11-2026, from using the live DSCR with screenshots (ask him to attach them again in the session; they are not in the repo). His note's point: these are not seven bugs but a few weaknesses that let them in, so each fix also adds the check that stops it coming back. Ledger rows O4 to O10 in `docs/REVIEW-LEDGER.md`.

Deadline: the site opens on Monday 30-11-2026 (it sits behind Cloudflare Access until then; branch previews stay open).

## The seven, in Rahul's words, and the class each belongs to

| # | Rahul's point | Class to fix everywhere it reaches |
|---|---|---|
| 1 | Past-year DSCR (FY24, FY25, FY26) leaves out the proposed loan's interest and principal. A credit look on past years alone must also work. | One debt-service definition for every year: actual (the loans that ran) and pro forma (as if the new loan had run), named as such. **Money choice: Rahul's** |
| 2 | Changing an existing loan's repayment method under "We filled in the rest" goes to another screen. | Every edit happens in place, in the popup card (`smooth-flow`) |
| 3 | Past-year and projected DSCR sit in separate places. | One year-by-year section, each year marked actual, pro forma or projected |
| 4 | The year pills and the result cards do not swipe sideways. | Pills and cards swipe and stay in step, on phone and desktop |
| 5 | With past years chosen, the new loan's first year still defaults to FY26-27. | The inferred first year follows the years the user chose; no hidden default (rule 14) |
| 6 | Existing loans' repayments may be counted twice: once inside the past statements, once as entered. | Each interest and principal figure knows where it came from; the engine adds back, includes or leaves out by rule, and shows the reconciliation (`loan-cash-model`) |
| 7 | Editing in Simple mode opens Professional mode; going back loses the scroll; "See the answer" lands at an odd spot. | Mode, place and scroll are kept on every move; Professional shows a step indicator that stays; never switch modes unasked |

## Plan

1. Read: `docs/HANDOFF.md`, the skills `take-a-review`, `loan-cash-model`, `money-maths-checks` and `smooth-flow`, the DSCR section of `docs/REVIEW-LEDGER.md` (several of these came back: mark them **again**), a grep of `docs/GOTCHAS.md` for `site/src/dscr` and `engine/dscr`.
2. Trace each point from the tap through state, engine and render. Give Rahul one short table: point, root cause, the shared part it lives in, other places the same fault shows (all four tools, not just the DSCR).
3. Point 1 is a money method: put the actual-versus-pro-forma rule to Rahul in two lines with one worked year, and wait for his word on that point only. Build the rest meanwhile.
4. Fix the shared part, not the screen. Engine changes get worked figures from outside the model (rule 15).
5. Add browser journeys (Playwright, already installed) that fail if the fault returns: the edit stays in place, the pills and cards swipe together, the first loan year follows past years, Simple stays Simple, scroll and place survive a round trip. At 390 and 1440 px. Wire them into `npm run verify` so CI runs them.
6. Engine tests: no double count of existing debt service, nothing left out, pro forma and actual each against a hand-worked case.

## Rahul's note on engineering governance

Most of what it asks for already exists here: a short `CLAUDE.md` pointing into `docs/`, `docs/DECISIONS.md` as the decision record, the skills for flow, loan maths and reviews, `docs/REVIEW-LEDGER.md` for every point, the engine's tests. Do not start a parallel set of folders. What is missing, and in this row: browser journeys that check how the tools behave, and a written debt-service rule (actual, pro forma, projected; where each figure comes from) added to the `loan-cash-model` skill.

## Done when

Rahul tries the preview on a phone and a computer and says it is better. Report: each point's cause and fix, where else it was found, the checks added and their real results, and what was not tested.
