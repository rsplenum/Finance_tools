# CHK2: a ship in far less time

The row: `docs/HANDOFF.md`. Written 29-11-2026 (IST).

**Why** (Rahul, 29-11-2026: "I think faster containers would save us more time"; then: "test only what a change can affect, and run the full check once, in CI, before merge. Widen CHK2 to the site check: build, at each run, the map from the code itself (which page imports which engine and data file), and check only the pages a change reaches. This sets aside D-TECH-63's hand-kept, cautious map; a file the graph cannot place still means every page. CI's full check stays as it is and decides done."). The container cannot grow, so the waits must shrink. MERGE1's ship sat 15 minutes and more in the site check, on every page, for a renumbered decision mention in two data files.

## Before and after, on the same change

`npm run verify -- --quick`, a fresh memo, a 4-core container, each run alone. "After" is timed with CHK2 already in the base (a local clone whose `origin/main` holds CHK2's scripts), as every row after this one will run.

**Change A**: an engine data file and a test (a few words in `engine/data/defaults.json`'s status, a comment at the top of `tests/dscr.test.ts`).

| Tier | Before | After |
|---|---|---|
| instant (typecheck, maps, self-tests) | about 10 s | about 10 s |
| tests | 62 s, all 2111 | 47 s, the 1450 the change reaches |
| simulation | 18 s (a second run of the same seeds) | 0 s: inside the tests, when reached |
| build | 15 s | 15 s |
| site check | 1246 s, 16 pages, one after another | 212 s, 5 pages in 3 parts, the base build (16 s) included |
| **whole** | **22 min 31 s** | **4 min 43 s** |

**Change B**: one word on one site page (`site/src/cma/Levels.tsx`: "How far can sales fall?" to "may"). The site check pins that label, so both runs must fail it: the check of a narrower run still catches it.

| Tier | Before | After |
|---|---|---|
| tests | 78 s, all 2111 | 7 s, the 48 the change reaches |
| simulation | 19 s | 0 s |
| site check | over 37 min on `/` and `/cma/` (the old table), stopped by the 40-minute limit before it ended | 100 s on `/cma/` and `/projections/`, in 2 parts; found the label |
| **whole** | **over 39 min, not finished** | **2 min 11 s** |

The old table missed `/projections/`, which imports the CMA's code, and opened home, whose build the word does not change. The map from the build is narrower and closer at once.

**The checks' own change** (this row, which changes `scripts/site-pages.mjs` and the rest): every test and every page, as it must be; 12 min 30 s, the site check 654 s on 16 pages in 3 parts against 1246 s in one.

## What changed

1. **The tests a change reaches** (`scripts/test-pick.mjs`). Quick mode gives `vitest related` the changed files, plus each file that reads a changed one by path (a table: the bank-name sweep and the figure sweep read every file; `sure.test` every data file; `privacy.test` the site, worker and engine; a fixture its test; ...). Every test when a shared file changed (the config, the lockfile, the check scripts, CI), a code file is gone, the base is not here, or a file the tests reach reads by path and is in no table: its self-test walks every test's imports and fails on such a file, so a new reader cannot slip past.
2. **The simulation runs once.** `npm test` ran `tests/dscr.sim.test.ts` and `npm run sim` ran it again; verify now runs the suite without it and the simulation on its own, in quick mode only when the change reaches it.
3. **The pages a change reaches, from the build** (`pagesReached` in `scripts/site-pages.mjs`, Rahul's word above). Each page's fingerprint covers its HTML and every built file it loads, followed through its scripts and styles; the merge-base is built once in a git worktree and kept in `.git/site-base.json`. The pages whose fingerprint differs are opened. Every page when a changed file is one the site check reads besides the build (its scripts, the fixtures, `site.ts`, `price.json`, `TRADEMARKS.md`, `docs/twins.json`, the worker's shape, the config), when a built file no page names changed, or a new file outside the site's folders; the hand-kept table only when the base cannot be built. Two builds of one commit agree on every page once each island's random `uid` and the PDFs' dates are set aside.
4. **The site check in parts** (`--shards=N`): verify runs it in 3 parts at once, a browser each, one core left; the parts' results merge, a part that dies is a violation naming no page (so `--failed` next opens every page). CI runs it whole.

**Guards kept.** Money, law, privacy, accessibility and the question ceiling are all still checked: by the tests a change reaches, by the full suite and every page in `npm run verify` without `--quick`, and in CI, whose full check decides done (D-TECH-68).

**Proofs.**
- A planted fault in `tests/fixtures/drafts.json`, which no test imports and `drafts.test` reads by path: quick mode picked `drafts.test`, it failed, verify stopped (17 s).
- MERGE1's change (a renumbered decision in two data files) reaches 5 of 16 pages, against 16 before.
- A file the site check reads besides the build means every page; a note means none (the site pages self-test, 27 cases).

## Left for a next row

- **A mention still opens the pages that bundle its data file.** The whole JSON is in the page's script, so a reason or a date no page shows still changes the bytes. To skip those pages too, fingerprint what each page renders (its text and figures, after the scripts run) in place of its bytes, or have the engine's data reach the pages without the fields no page reads. Not done: the bytes are the cautious answer.
- The tests' pick still runs 1450 of 2111 tests for a data file, because `sure.test` and `privacy.test` read the engine by path and most tests import `engine/data/defaults.json`. A pick by what a test uses from the file would go further; it was not worth its risk here.
- Change B's before was stopped at 40 minutes. Why the old run on two pages ran so long was not looked into; the build map no longer opens home for it.

## For Rahul

Nothing to decide. The map from the build is your word of 29-11-2026, recorded as D-TECH-123.
