# CHK5: checks take a quarter of the time, not three quarters

Rahul, 12-12-2026: "Why are DSCR checks so time consuming? Do a critical review of the whole suite of site checks and reduce redundancy and repetitive checks and irrelevant checks, obsolete checks. I also want information on how much tokens are wasted on checks and how much time is wasted on checks, both on local machine, on Cloudflare, and on GitHub. Because I think I'm spending only a quarter of my time on work and 3/4 on checking. I would like to reverse that."

## Rahul's decision, and what was done (12-12-2026, D-TECH-141)

Rahul, on this review: "I want to get rid of all optional checks, I want only the minimum no of tests that keep the system functioning well. The UI/UX checks have not served me well at all. We frequently change UI/UX it's an evolving paradigm. The arithmetic, accounting, formulas, math test are important." Asked about the two UI checks CLAUDE.md made gates, accessibility and the count of questions, Rahul dropped both. So the cuts below, which kept every check and made it faster, were set aside for a smaller set:

- **Kept, and a merge waits on it**: every vitest test of figures (the engine, the papers' text and cast, the simulations, the worked cases), privacy and law (`privacy`, `ids`, `no-bank-name`, `csp`, `ads`), the typecheck, the build, the worker's build, and `scripts/smoke.mjs`: each built page opened once at 390 px, failing only on HTTP not 200, a script or console error, a missing file, a part that never starts, or a request to another host (the privacy promise, carried over from `forbidden-checks.mjs`); each tool's worked example loaded. 17 pages in 16 s; a planted script error on /dscr/ was caught.
- **Gone**: `site-check.mjs` (4,540 lines) and its helpers (design, wizard, forbidden, load measure, site pages and KEEP1's memory, stepped, field), the look, walk, repeats, words-dump, speed and design-review tools, 19 one-off screenshot scripts and `ux46-shots`, the tests of words and look (assumed-words, cover-art, dscr-in-place, dscr-ways, cma-ways, flow-words, home-film, home-films, no-disclaimers, no-equation-in-sentence, one-language, rahul-repeats, say-it-once, verdict, report-answers, report-companion), the rules-doc, twins and doc-ids gates in CI, `docs-sweep.yml`, axe-core. All in git history.
- **Kept on purpose though they touch a page**: any test holding an engine figure (the flow tests of the CMA, the estimate, the report and the lender; the page models; the home's tiles and story), `drafts.test` (the fixture `part-first` reads).
- **Left as tools, never run on a change**: `npm run prove`, `find` and `journeys` (the study runs), `twins` and `rules-doc` (ship still writes them), `review-dates`, `doc-ids`.
- **Measured after**: `npm run verify` 88 s here (typecheck and 3,190 tests); CI one job instead of six.
- **Not done, from the plan below**: the hooks' notes (skills-first and the cost guard on every prompt) are unchanged: they are not checks.

The review as written before Rahul's decision follows.

## What was measured (12-12-2026)

**Sessions** (183 transcripts on this machine, 30-11 to 12-12; `scripts/check-cost.mjs`): a step is "checking" when it runs or reads a check (`verify`, `ship`, vitest, the site check, typecheck, a self-test), reads CI on GitHub, or waits for one.

| | Checking | Work | Note |
|---|---|---|---|
| Session clock | **71 h of 119 h (59%)** | 48 h (41%) | a checking step averages 27 s, a work step 5 s |
| Tokens (cost units) | **262M of 1,120M (23.5%)**, plus 26M carried in the context after | 855M | every day between 19% and 32% |
| Steps | 10,486 of 43,963 (24%) | 33,400 | agents the same: 20% of their cost |

So Rahul's sense is right for time (about 3/5 of the clock goes to checks) and the token share is about a quarter. Fixing what a check flags is counted as work here, so the real checking share is higher.

**GitHub** (CI on each push): a full run takes about 8 minutes, set by one part of the site check: the DSCR page alone, 361 s, plus about 65 s of setup (npm ci, a build, Playwright's install) that each of the 5 parts repeats. The tests job finishes in about 3.3 min, off the critical path. Of the last 100 runs, 30 failed on the site check and 3 on the tests. `docs-sweep.yml` repeats what every push to main already runs.

**Cloudflare**: runs no checks. Pages builds each push (about a minute, side by side with CI) and Workers Builds rebuilds the Worker on every push, even when `worker/` did not change. Not where the time goes. (Its build logs need a Pages read permission on the token, not given here.)

**Locally, each `npm run ship`**: about 35 to 40 s before the commit, from a build ship never uses (18 s: `--no-site` skips the site check but not the build), the twins map and rules doc made twice, 14 self-tests of files that rarely change, a browser launched for nothing, all 22 in a row. Then a quick vitest. From the transcripts, the twins map stopped a ship 131 times and doc sizes 68 times: bookkeeping, never money, law or privacy.

**Hooks**: about 2.8 MB of text injected into conversations (about 6.7k tokens a session, re-read at every later step); the skills-first note on every prompt (repeating CLAUDE.md rule 0) and the cost guard's note on 85% of prompts are 83% of it.

## Why the DSCR check takes 6 minutes

Timed locally, one tab, as CI runs it: the 20 named DSCR checks 225 s, the design sweep 76 s, the word-clip sweep 24 s, the rest about 15 s, after 39 s of site-wide sweeps.

1. The page is walked from the start about 30 times: case A three times (dscr-1, 2, 3), case S six times, the design sweep 10 more walks (each state set again for each width and each theme), the clip sweep 5 more.
2. CI runs one tab, so nothing overlaps (to keep the download timing clean), and the part split still weighs /dscr/ at its 29-11 cost (124 s), so it sits alone on the slowest part.
3. About 30 s of fixed sleeps (dscr-9's `settle` 7.2 s, dscr-12 4.7 s, the motion check 8.7 s on a page with nothing that moves).
4. Ten downloads timed under a slowed CPU; one per tool would do.

## The cuts, in order (one row, CHK5)

**Local, every ship** (what a session waits on and pays tokens for):
1. ship skips the build and the browser under `--no-site`; makes the twins map and rules doc once; runs a self-test only when its own file changed (CI runs them all); runs the instant tier side by side. About 35 s to under 10 s.
2. The twins map and doc sizes warn, never stop (`verify.mjs`, CI's `twins --check`).
3. Hooks: skills-first once a session, not every prompt; the cost guard's note once each 50k of growth; film-gate and studio-skills only where the studio exists.

**CI** (about 8 min to about 3):
4. The DSCR checks share their walks (dscr-2 and 3 into 1, 16 into 17, 11 into 10, 8 into 9; one case S walk); the design sweep sets each state once and switches width and theme in place; the motion check only where the page moves; real waits for the sleeps. /dscr/ about 361 s to about 200 s.
5. A heavy page's checks split across parts by check, not by page, with fresh weights: the slowest part about 100 to 150 s.
6. A cached Playwright browser; no second build in the tests job; `docs-sweep.yml` deleted; `SITE_CHECK_LOG=1` so each check's seconds show in CI.
7. Tests: each worked paper rendered once and shared; the DSCR simulation 2 seeds on a pull request, all 8 on main; the pure engine tests without isolation. About 126 s to about 75 s.

**Taste stops failing the build** (CLAUDE.md 18: checks never guard taste; they report): audit's small heads, joined words and broken years; repeat, space, proportion; the 44 px phone rule (AAA, not AA); step name on one line; sticky panels; startActions; dscr-12's labels and rail pixels; the 103 exact-sentence assertions with no figure; one-language, flow-words, no-equation, rahul-repeats' underlines, assumed-words, home-film's word order. They print as a report.

**Obsolete**: dscr-19 (tests/review.test.ts holds it); 19 one-off screenshot scripts with no reference (`mend1*-shots`, `rev43*-shots`, `ux41-shots`, `ux43c-shots`, `review1-sheet`, `review2/3-shots`, `check2-shots`, `craft-shots`, `stack1-shots`, `flow3-shoot`, `answer-shots`, `mode-row-measure`).

**What stays a gate**: every money figure (the engine's worked cases, rule 15), law, privacy, accessibility at WCAG 2.2 AA, the question ceiling (rule 17) and the flows a user needs. No coverage of these is cut; walks are shared, not dropped.

## How to remeasure

`node scripts/check-cost.mjs ~/.claude/projects/-home-user-Finance-tools` gives the session figures above. After the row, the checking share of the session clock should be under 30%, and a full CI run under 4 minutes.
