# CHK3: CI's full check in parts at once

The row: `docs/HANDOFF.md`. Written 29-11-2026 (IST). PR #331.

**Why** (Rahul, 29-11-2026: "yes, split the CI check into parts"). CI's full check took about 18 to 21 minutes, one page after another in one job, and every row waited on it before Rahul could merge. This sets aside the part of D-TECH-123 and D-TECH-68 that said "CI's full check stays as it is" (D-TECH-127).

## Before and after, from real CI runs

| | Before (main, run 46299649377) | After |
|---|---|---|
| shape | one job: tests, build, site check on 17 pages one after another | `tests, types, maps, build` beside 5 site-check parts; one job named `check` decides |
| site check | 959 s in one step | parts of 154, 158, 182, 186 and 310 s, side by side |
| tests | 67 s (inside the one job) | 107 s, in their own job (154 s with its set-up), beside the parts |
| **whole run, push to verdict** | **18 min 38 s** (main's runs nearby: 18 to 21 min) | **6 min 26 s** (run 46318072074, on 791f9fa, every check on every page) |

The measuring run (46310776022, one page a part, 17 parts) took 4 min 17 s; it timed each page on CI, and those seconds now balance the parts:

| Page | Site check, s | Page | s |
|---|---|---|---|
| /project-report/ | 180 | /projections/ | 19 |
| /dscr/ | 124 | /eligibility/ | 18 |
| /estimate/ | 107 | /repayment-schedule/ | 14 |
| /cma/ | 75 | each other page | 9 to 10 |
| / | 61 | | |
| /project-report/specimen/ | 37 | | |

Each part also pays about 50 to 70 s to start: the runner, `npm ci` (8 to 11 s), the build (11 to 17 s) and the browser's install (16 to 42 s). Building in each part costs less than a build job whose artifact every part would wait for. The report's 180 s is the floor: more parts than five would only add runners, and fewer would put another heavy page beside it. The five parts: 1 the report; 2 the DSCR and the site map; 3 the estimate, 404, not-advice and terms; 4 the CMA, about, eligibility, privacy and projections; 5 home, contact, the specimen, refunds and the repayment schedule.

## What changed

1. **The parts** (`.github/workflows/ci.yml`): a matrix job `site`, `fail-fast: false`, each part running `npm run check:site -- --shard=i/N --report=…`. N is `strategy.job-total`, so the matrix list is the only place the count lives. The split is CHK2's `splitPages` (`scripts/site-pages.mjs`), its `WEIGHT` now each page's measured CI seconds.
2. **`--shard=i/N --report=<file>`** (`scripts/site-check.mjs`): opens part i of the split and writes what it opened (the built pages, its pages, its violations, finished) to the file. Site-wide checks (design, clips, questions, forbidden words) run in every part on that part's pages, as in CHK2's local parts.
3. **`check`, the one status branch protection reads**: it needs `tests` and `site`, runs `if: always()`, and fails unless both are `success`. A required job that is skipped counts as passed, so `always()` is the only safe guard (the trap is in `docs/GOTCHAS.md`). It then downloads every part's report and runs `node scripts/site-pages.mjs --shards-cover`, which fails unless the parts are one split of one build, every part 1..N reported once and finished, and every built page was opened exactly once. A page added later falls into a part by the split, and if it did not, this step would name it.
4. Same checks as before: nothing dropped or loosened (the motion checks below were, and are back).

## Found on the way

- **A check the parts would have dropped, now kept.** The motion checks (`scripts/forbidden-checks.mjs`: still 6 s after load, a loop's Pause, reduced motion, scrolled through on a phone and a short screen, nothing fetched from another host) ran on a part's pages only when home was in that part: a saving meant for `--quick` without home. In one CI run they ran on all 17 pages; in parts, only on home's part. Found because that part took 321 s against 135 expected (locally: home alone 63 s, its four companions 63 s, the five together 315 s, 224 of them the motion checks). Now every CI part runs them on its pages, a part of CHK2's `--shards` follows its whole run, and `--shards-cover` fails a part that reports it left them out. CHK2's local parts had the same gap since CHK2.
- The project report's PDF, timed on a slow phone (Q1, cap 1500 ms), took 1750 ms in the measuring run's report part, against 595 ms at most across 36 downloads in main's whole run. It was not a cold browser: the worked example's PDF, timed earlier in the same part, passed. The same download once took 1.6 s on CI (the comment in `saver`). It reads as a runner's variance on a check near its cap. The check is left as it is; if it fails again on a green change, the PDF's build on a slow phone is the thing to make faster, not the cap.
- The repo is public, so the extra jobs cost no billed minutes; GitHub runs up to 20 jobs of a free account at once, and this run uses 7.

## Next, if wanted

- Part 5 (home, contact, the specimen, refunds, the repayment schedule) is the long pole at 310 s against about 150 to 190 s for the others: one of its pages waits long in the motion checks, which the weights, measured before those checks ran on every page, do not know. Measuring each page again with them (a run of one page a part) and updating `WEIGHT` would bring the whole run near 5 minutes.

## For Rahul

Nothing to decide.
