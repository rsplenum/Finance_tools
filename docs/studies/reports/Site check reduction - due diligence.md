# Site check reduction (post-CHK5): due diligence and what was built

**Date:** 12-12-2026. **Checks:** `docs/studies/reports/Site check reduction analysis.md` as updated in #515 (after CHK5, D-TECH-141), against `main` at `897e31f` and CI run 49025430241. **Built:** CHECKS3 (this PR).

## The report's seven blind spots, one by one

| # | Claim | Holds? | Done |
|---|---|---|---|
| 1 | `checkBuiltAds` has no caller since CHK5 | Yes: only its own `node scripts/ads-check.mjs`; CHK5 meant to keep "ads" | `smoke` runs it on every built page (0 s) |
| 2 | No browser test of the pay gate | Yes, but `engine/data/price.json` has `"live": false`: nothing to break for a user yet | Not now. Smoke now takes every tool's files, so the day the gate goes live smoke fails until the pay flow is tested: the tripwire is built in |
| 3 | No download made in a browser | Yes. Worse: on DSCR, eligibility, the estimate and the report, "Example" opens a list and smoke loaded nothing | Smoke picks the first worked case and takes the PDF, Excel and Word copy on all 7 tools, each checked by its first bytes (21 files) |
| 4 | Storage never checked for a PAN at run time | Partly: the worked cases hold no PAN, so a check on them proves nothing; a real check needs the CMA's `/api/read` flow stubbed | Not now: a row if Rahul wants it |
| 5 | `/404.html` skipped; `/clients/` never used | 404: yes. `/clients/` is opened (it is an `index.html`); it just has no worked example | 404 now opened |
| 6 | `tests/no-disclaimers.test.ts` deleted | Yes (CHK5 counted it among the word tests). It guards Rahul's D-UX-439, not a look | Back, on Rahul's word (D-TECH-142); green |
| 7 | No overflow or accessibility check | Yes, by Rahul's own pick in D-TECH-141 | Back, on Rahul's word (D-TECH-142): axe (WCAG 2.2 A, AA) at 390 px light and 1440 px dark, as each page opens and with its example in; nothing past the screen's edge at 320, 390 and 1440 px. `main` clips (`overflow-x-clip`), so the old "page scrolls sideways" measure could never fire: each element is measured instead. Green today; planted faults caught |

## Where the report is out of date or goes too far

- **`npm test` is 131 s on `main` now, not 180 s** (PROVE4 sped it up). Running fewer DSCR simulation seeds on a pull request would let a money bug merge and be caught only on `main`; the money tests are the ones Rahul kept on purpose. Not done.
- **macOS friction** (`Scenarios.tsx` beside `scenarios.ts`, `%20` in `worker/test/d1.ts`): real on a Mac, not met in these cloud sessions or in CI. Not done.
- The time figures are modelled; this PR measured: smoke 16 s → 20 s for 21 real files and the ads check, → 64 s with axe and the edge check on 18 pages at two widths.

## Proof

Planted on a build, then removed: Excel's writer throwing (`site/src/download.ts`) and Google's ad script added to `/about/`. Smoke named the broken Excel on all 7 tools, and the ad code three ways (the ads check, the CSP, the other-host guard). Clean build: 18 pages, 7 worked cases, 21 files, 0 faults.
