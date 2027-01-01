# Lessons about checks and tests

Read this before adding, changing or fighting a check.

## What a check is for

A check answers one question: **does it work without breaking?** It guards what a machine can judge and a user would be hurt by:

- **Money**: every figure, worked a second way; the file says what the page said.
- **Law and truth**: the brand notices, the policy pages, the title "architect" never used, a claim on a page kept true by a test (`tests/privacy.test.ts` is the model, D-BIZ-22).
- **Privacy**: nothing typed leaves the device unasked; no figure reaches the AI.
- **Accessibility**: see `design.md`.
- **Flows**: a page loads without an error, a download opens, Undo and reload keep what was typed.
- **The question ceiling**: a default path asks only the inputs Rahul listed for it.

Everything else (the look, the wording, the order of sections, a count of words) is judged by eye, by Rahul and by users. A script may print it as a report. It never fails a build. (D-TECH-110)

## What we learned the hard way

- **A count that may only fall becomes a negotiation.** From 13-10-2026 twelve counts and nineteen look rules gated every page. Each was reasonable alone. Together, a design Rahul had chosen could not ship until three checks were taught to skip it, and Rahul was asked for leave to pass our own checks (D-UX-128, D-TECH-64). About thirty log entries exist only to record a count raised by hand. The counts had no evidence behind them: the user tests that were to prove them never ran. (`docs/archive/LOAD-MEASURE.md`)
- **A finding from a review is a lesson first.** "Each thing a review finds becomes a check in the same PR" grew the site check to 2,086 lines. A finding becomes a check only when it guards something in the list above.
- **A check holds figures and roles, never wording or ids.** A check that matches a whole sentence fails when a writer improves the sentence. A check that finds fields by `#fld-…` fails every line when a page is rebuilt, whether or not the new page works. That is how "replace the machinery" lost to the old page's shape. Find a field by its label, a result by its role, and assert the figure. (D-TECH-111)
- **A check that needs Rahul's leave to let a design change is red tape.** Change the check in the same commit and say so in the PR.
- **Passing checks is not the result.** See the end of `rahul.md`.

## Tests that test nothing

- A test asserts that its fixture exists and is the one meant, picked by its full key. No expectation sits inside an `if`.
- A check over many items collects every offender and asserts the list is empty, so one run names them all.
- When a component is removed, grep the checks for its selectors: a check that finds nothing passes in silence.
- A new measure is first run on a page whose answer is known.
- A count that moves when no words changed is a bug in the measure.
- A check tests each clause of what it claims: "44 px" tested only the corners.
- A field's label can change with the page's state (a year, a mode, a method). Before a check moves from ids to labels, record every label each field shows through one whole run; a field with more than one label keeps its id until its step is read by hand. (CHECKS1)
- A selector that finds nothing ends the whole site check with a timeout, so each wrong one costs a run. Change selectors from a recording, never by trial. (CHECKS1)

## Running them

- **While coding, only the page or checks the edit touches; the full run once, in CI at ship** (Rahul, 12-12-2026, D-TECH-140): `npm run build && SITE_CHECK_PART=/cma/ node scripts/site-check.mjs`, or `SITE_CHECK_ONLY=cma-2` for named checks. `npm run verify` skips the site check unless `--site`. On PR #505 a branch that touched every shared part made `--quick` open every page, so each local run was the full run: about 15 minutes a time while Rahul waited. A check that fails on Rahul's own look is fitted to the look or cut; the look stays.

- **Rerun only what failed** (CHECKS2, 08-12-2026): every block of the site check is a named check (`check('dscr-3', '/dscr/', …)`, or `checkAll` for one that picks its own pages). A run keeps the failed names in `.site-check-checks.json`, and `npm run check:site -- --again` reruns only those on their pages; `SITE_CHECK_ONLY=dscr-3,cma-2` names them. The checks run in three tabs at once (`SITE_CHECK_TABS`; 1 in CI, where the downloads are timed alone): a new block is a check of its own and never leans on another's state.
- **Find every copy before changing a figure, not by failing checks** (Rahul, 26-11-2026, D-TECH-117). D-POL-25 moved case S's figures; old ones sat typed in the site check and the film scripts, found by two failed site-check runs. Grep the whole repo, `scripts/` included, for every form of each figure (`9.11 lakh`, `9.11lakh`, `9,11,`, months, "years months"), change every copy at once, run the checks once. MAP1 makes this a map.
- **A way into a tool is one helper in `scripts/stepped.mjs`** (MODE1, 07-12-2026): twelve places in the site check and the design checks tapped `start-pro` and expected the form; when the Professional door began to open the questions, one `proDoor` took every one of them there. A check that opens a door, switches the way or reaches the form does it through a helper, so the next change to the flow is one edit.
- **A flow rule is said in three places** (MODE1): `scripts/journeys.mjs` (the rule walked), `docs/DESIGN.md` "The flow's rules" and the comment on `site/src/worked/Flow.tsx`. Change the three together; a journeys finding after a flow change is first a question of which is right, the page or the rule.
- **The browser comes from `scripts/browser.mjs`**, never a variable typed at the run: a missing browser costs a whole site-check run.
- `npm run verify -- --quick` between steps. It runs the instant checks first (doc sizes, the map, the self-tests, the typecheck), then the tests, the site check last; a failure stops the next tier, and a check that passed is kept while nothing it reads has changed (D-TECH-118). After an edit to a capped doc (`docs/HANDOFF.md`, `CLAUDE.md`), run `node scripts/doc-sizes.mjs` by hand first: 0 seconds, where a failed ship cost a 15-minute run (Rahul, 26-11-2026). `npm run ship -- "<message>"` at the end; after a fix, `npm run ship -- --failed "<message>"` reruns the failed checks only, and the site check its failed pages and the pages the change touched (`npm run check:site -- --failed` alone does the pages). CI's full run decides. Run it once, in the background, with its output to a file. Never two runs chained in one call.
- Test the engine by its tests before a browser opens; let one script walk a page and print only what is needed. (D-UX-349) MODE4 (07-12-2026): two full DSCR runs of about 15 minutes each were spent finding failures; then a one-off script in the scratchpad (`scripts/serve-dist.mjs`, `browser.mjs`, `stepped.mjs`, the check's few steps) reproduced each of the last three and showed it fixed in under a minute, and the full check ran once at the end. A failure from the site check is reproduced in such a script first; the full check confirms, it never searches.
- **The full test run has the machine to itself.** Epic 1 Batch 1 (23-12-2026): with the build and three small runs started beside it, two tests that read no word the branch changed (`tests/industries.test.ts`, `tests/paid-papers.test.ts`) hit their 5-second limit; alone they passed in seconds. A time limit in a full run is first re-run alone, and the wait is spent on docs, never on a second heavy command.
- The traps of each check script are in `docs/GOTCHAS.md`: grep the script's name.
- **A change to a shared list is counted on everything that reads it.** VOICE2-REPORT (23-12-2026): maps added to `VOICE` for the report reworded the DSCR statement’s loan rows, and one of its papers grew a page with every test green. The 50 papers were then built on main and on the branch and compared: words, pages, formulas, ties (`tests/prove/paper-counts.run.test.ts`). Build the before-set on main before the first edit, and compare after each round of rewrites, the slop reader’s included: one of its rewrites wrapped a name on page 2 and sent three lines over.
- **A warning is looked for in the window, not in the full-page shot.** REPORT37-W1 (25-12-2026): the loss warning stood at the top of the right pane until the verdict was written, then gave way to the verdict 1,300 px down it. The full-page shots showed it, so it passed; one shot of a 1440 by 900 window showed a pane with no warning. When a message must be seen at once, shoot the window at each step, also with the case complete.
- **The extreme cases find what the samples cannot, so walk them as soon as the part stands** (26-12-2026, REPORT37-W4). The twelve journeys and the smoke run passed on Meera, the café and the loss case, while a tap on Balanced raised an error for a ₹1,000 project; `npm run walk` found it at the very end, and every picture and check was done again. Two of its three findings were the walk misreading the page ("2031-32" read as a minus): settle first whether the page or the checker is wrong. When: a new screen that changes the figures, before its pictures are taken.
- **A page rebuilt is walked by `npm run edge -- /its-path/` before the push** (26-12-2026, REPORT37-W4): `npm run ship` does not run it and CI does, so the red came after the hand-over. A check for a freeze must itself end: the first one written waited for ever on the page it was judging, seen only as it was tried on the old build.
- **A tool moved onto the shared desk is walked by checks that know its parts by name** (31-12-2026, DESK-SCHED): the page worked, and `npm run smoke` still said "no XLSX download" because its list of format pickers did not hold `schedule-format`, and `npm run edge` found 24 stops with no reason because the new notes had no `data-stop`. When a tool takes `FilesRow` or the pad, add its `<pre>-format` to `scripts/smoke.mjs` and `data-stop` to each line that says why there is no figure, then run both. Applies to DESK-EST and DESK-PROJ next.
- **A count of papers is read from the build, never from the last hand-over** (31-12-2026, DESK-SCHED): the brief said 71 papers, and main had 73 since the day before. `npm run check-papers` builds both trees and says the count itself.
- **A check handed to us is run over our own source, and over lines written to break it, before it is wired in** (01-01-2027, the credit notes, `docs/reviews/credit-pack-2027-01-01.md`): a word check said to be "verified" found nothing in 86,136 strings and missed half the sales lines written to test it, so wired in as it came it would have passed for ever and guarded nothing. The same pack's loan sum was right, and Rahul had already set its method (D-POL-69): a grep of `docs/DECISIONS.md` showed that before a second method was refused or built.
