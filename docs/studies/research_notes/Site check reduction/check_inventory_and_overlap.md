# Post-`CHK5` Check Suite Inventory, Empirical CI Telemetry & Blind-Spot Audit

**Date:** 13-12-2026 (Updated post-`CHK5` `dc0bd732` & `PROVE1` `bb8476ea`)
**Scope:** End-to-end audit of FinSight's verification architecture after `CHK5` (`D-TECH-141`) cut `75` files / `10,069` lines (`site-check.mjs`, `design-checks.mjs`, `forbidden-checks.mjs`, `wizard-checks.mjs`, `load-measure.mjs`, `site-pages.mjs`, `axe-core`, and `16` Vitest suites) and replaced the browser suite with `scripts/smoke.mjs` (`70` lines). Study only — no application, test, script, or workflow code changed.

---

## 1. Exact Post-`CHK5` Inventory (`main` at `bb8476ea`) `[REPO]`

| Verification Tier | Entry / Location `[REPO]` | Scale Today `[REPO]` | Measured Time (`PROVE1` CI Run `49019376297` & Local) `[REPO]` |
|---|---|---|---|
| **Pre-commit / Tracked Guard** | `scripts/verify.mjs` -> `.claude/hooks/no-python.mjs --tracked` | `34` `.mjs/.ts/.json` scripts remain (`5,041` lines, down from `66` `.mjs` / `13,265` lines) | `<1s` (`0 s`) |
| **TypeScript Static Check** | `npm run typecheck` (`worker:types` + `tsc --noEmit` root + `worker/`) | Covers engine, site, worker, tests | **`6s`** in Linux CI *(Note: fails locally on case-insensitive macOS APFS due to `site/src/worked/Scenarios.tsx` vs `scenarios.ts` collision `TS1149`)* |
| **Unit, Engine, Document, Privacy & Worker Tests** | `npx vitest run` (`148` files in `tests/` = `27,718` lines; `9` test modules in `worker/test/`) | **`157` test files**, `3,124+` tests (`-16` deleted test files from `CHK5`) | **`180s` (`3m 00s`) in Linux CI (`68%` of CI job!)** *(Note: locally fails on `worker/test/d1.ts` URL-encoding spaces `%20` in repo path)* |
| **Static Site & Worker Dry Build** | `npm run build` (`site/dist/`, `18` HTML routes) + `npm run worker:build` | `17` `*/index.html` routes + `404.html` | **`19s`** Astro build + **`2s`** Wrangler build |
| **Chromium Smoke Check** | `scripts/smoke.mjs` (`70` lines) | Opens `17` `*/index.html` routes at `390x844`, mocks `**/api/** -> 204`, clicks `[data-testid="example-load"]` on `7` tools | **`16s`** (`+21s` Playwright Chromium setup in CI) |
| **CI Orchestration** | `.github/workflows/ci.yml` (`scope`, `docs`, `tests`, `check`) | Collapsed from `5` site shards + `1` tests job (`8` total jobs) -> **`1` core job** (`3` total jobs) | **`285s` (`4m 45s`)** wall clock; **`278s` (`4.6m`)** runner CPU *(down from `442s` wall / `2,120s` runner CPU in pre-`CHK5` run `49013835126`!)* |

---

## 2. Where the `180s` CI Bottleneck Moved (`npm test` Profiling) `[REPO]`

Because `CHK5` reduced browser verification to `16s`, **`npm test` (`vitest run`) now accounts for `68%` (`180s` of `266s`) of CI's critical path** (`run 49019376297`) `[CALC]`. Local JSON profiling of all `157` Vitest files (`1,124,935 ms` cumulative thread time across workers) shows massive skew `[REPO]` `[CALC]`:

- **Top `4` files = `35%` (`396.8s`) of all Vitest CPU time:**
  1. `tests/dscr.sim.test.ts` — `146,334 ms` (`8` heavy seeded property simulations)
  2. `tests/prove/prove.sim.test.ts` — `96,857 ms` (`2` deep theorem-proving sweeps)
  3. `tests/capacity.test.ts` — `89,323 ms` (`14` solver sweeps)
  4. `tests/report-page.test.ts` — `64,300 ms` (`63` tests including heavy `pdfOf()` renders)
- **Top `15` files = `66%` (`743.5s`) of all Vitest CPU time:** adding `drawing.test.ts` (`57.8s`), `prove/kept.test.ts` (`50.7s`), `mend.test.ts` (`43.1s`), `dscr-document.test.ts` (`34.8s`), `eligibility-twin.test.ts` (`32.5s`), `solve.test.ts` (`29.1s`), `architect.test.ts` (`23.2s`), `eligibility-sheet.test.ts` (`21.7s`), `schedule.test.ts` (`18.4s`), `report-paper.test.ts` (`18.4s`), `read-sheet-edges.test.ts` (`16.9s`).

---

## 3. Forensic Audit of the `7` Critical Blind Spots Created by `CHK5` `[REPO]`

Rahul's intent in `CHK5` (`D-TECH-141`, `docs/rows/CHK5.md`) was explicit: cut optional UI/UX checks while keeping **"only the checks that guard money, law, privacy and that each page opens."** However, deleting `site-check.mjs` (`4,546` lines) wholesale and replacing it with `scripts/smoke.mjs` (`70` lines) introduced **`7` silent non-UI/UX failure modes**:

| # | Blind Spot `[REPO]` | Category Violated | Exact Root Cause Verified in Repo `[REPO]` |
|---|---|---|---|
| **1** | **Built HTML AdSense Policy Enforcement is Dead (`checkBuiltAds`)** | **Law / Revenue Policy (`ADS1`)** | `tests/ads.test.ts` passes synthetic HTML strings `page(...)` into `adsViolations()`. The function `checkBuiltAds()` in `scripts/ads-check.mjs` (which validated real built `site/dist/**/*.html`) is now **dead code with zero callers** (`scripts/ads-check.mjs` is never invoked in `verify.mjs` or `ci.yml`). Real ad slots placed on disallowed pages or before buttons ship undetected. |
| **2** | **Razorpay Paywall & Preview Flow (`PAY1`) Untested in Browser** | **Money / Billing** | `tests/price.test.ts` and `worker/test/pay.test.ts` test math and Worker endpoints in isolation, leaving **zero** test of `site/src/pay.ts` in Chromium (`?pay=on`, preview `PREVIEW` PDF stamp, missing borrower name guard, `/api/pay/done` retry after dropped reply without double-charging, `paid until` unlock, and wrong-borrower lock). |
| **3** | **Zero Live Browser Exports + `eligibility/document.ts` Under-Tested** | **Core Functionality / Money** | `smoke.mjs` never clicks `Download PDF`, `Download XLSX`, or `Download DOCX` on any tool (`Downloads.tsx`). A broken Vite browser polyfill, CSP `blob:` restriction, or disconnected button passes CI cleanly. In addition, `site/src/eligibility/document.ts` lacks its own Vitest `pdfOf`/`xlsxOf`/`docxOf` suite outside `home-samples.test.ts`. |
| **4** | **No Runtime `localStorage` `PAN` / Draft Cap / `Carry on` / `S16` Undo Check** | **Privacy (`PRIV1`, `D-BIZ-07`) & Persistence** | `tests/privacy.test.ts` uses static regex checks (`read('site/src/cma/Read.tsx')`) — it never runs a real CMA `/api/read` flow or asserts that runtime `localStorage` stores zero `PAN`, `%PDF`, `blob:`, or `>20KB` blobs, nor verifies reload `Carry on` or `Clear all -> Undo`. |
| **5** | **Silent No-Ops in `smoke.mjs` + Skipped `/404.html` & `/clients/`** | **Page Opening & Functionality** | `smoke.mjs:15` (`pagesIn()`) skips `/404.html` (only checks `index.html`, opening `17` of `18` routes), clicks `[data-testid="example-load"]` on `7` tools without asserting any output number/verdict changed in the DOM, and never exercises `/clients/`. |
| **6** | **Disclaimer Law/Credibility Guard Deleted (`tests/no-disclaimers.test.ts`)** | **Law / Credibility (`D-UX-439`)** | Deleted among the `16` Vitest files even though it took `<5ms` and prevented accidental `"not a CA report"` / `"not a valuation"` disclaimers from returning to client-facing PDFs. |
| **7** | **All Functional Accessibility (`WCAG 2.2 AA`) & Hard Mobile Overflow Checks Gone** | **Accessibility & Mobile Function** | Removing `proportion`, `space`, copy rules, and `44px` AAA was sound; removing **100% of `axe-core` WCAG 2.2 AA** (unlabeled inputs, broken keyboard traps, `<3:1` contrast) and **`scrollWidth > clientWidth`** checks lets off-screen download buttons at `390px` ship undetected — even though running 1 minimal check per page in `smoke.mjs` costs only `~0.3s/page`. |

### Assessment of the `16` Deleted Vitest Test Files `[REPO]`
- **Correctly Deleted (`15` of `16` files — keep cut):** `assumed-words`, `cma-ways`, `cover-art`, `dscr-in-place`, `dscr-ways`, `flow-words`, `home-film`, `home-films`, `no-equation-in-sentence`, `one-language`, `rahul-repeats`, `report-answers`, `report-companion`, `say-it-once`, `verdict`. Checking these exact copy strings and UI layouts while UI is actively evolving created churn without guarding money, privacy, or crashes.
- **Should Be Restored (`1` of `16` files):** `tests/no-disclaimers.test.ts` (`36` lines, `<5ms`) — guards legal credibility copy on generated documents (`D-UX-439`), not shifting layout taste.
