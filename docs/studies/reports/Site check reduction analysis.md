# Critical Analysis of FinSight Site Checks (Post-`CHK5`) & Minimum Restoration Architecture

**Date:** 13-12-2026 *(Updated after `CHK5` commit `dc0bd732` / `D-TECH-141` and `PROVE1` `bb8476ea`)*
**Scope:** Re-audit of the entire verification stack (`scripts/`, `.github/workflows/ci.yml`, `tests/`, `worker/test/`), critical evaluation of Rahul's decision to remove UI/UX checks, and design of the **restored minimum** preserving both rapid UI evolution and non-negotiable quality/performance. Study only — zero source, test, script, or workflow files modified.
**Authoritative Verification Model:** Pure TypeScript script [`docs/studies/scripts/site-check-audit.ts`](../scripts/site-check-audit.ts) (`npx tsc --strict` + `node` verified).

---

## Executive Summary

Following the initial audit, Rahul executed **`CHK5` (`D-TECH-141`, commit `dc0bd732`)**: deleting **`75` files / `10,069` lines** (`site-check.mjs`, `design-checks.mjs`, `forbidden-checks.mjs`, `wizard-checks.mjs`, `load-measure.mjs`, `site-pages.mjs`, `19+` screenshot scripts, `axe-core`, `docs-sweep.yml`, and **`16` Vitest test files**) and consolidating CI from **`8` jobs (`442s` / `7m 22s` wall clock, `2,120s` / `35.3 min` runner CPU)** in `run 49013835126` into **`1` main job (`285s` / `4m 45s` wall clock, `278s` / `4.6 min` runner CPU, `-87%` runner compute)** centered on `scripts/smoke.mjs` (`70` lines, `17` pages in **`16s`**) `[REPO]`.

### Two-Part Verdict
1. **Rahul was RIGHT (`~90%` of the deletion should stay permanently deleted):** Transcript telemetry (`scripts/check-cost.mjs`, `docs/rows/CHK5.md`) proved checks burned **`59%` of session hours (`71h` / `119h`)** and **`23.5%` of tokens (`262M` / `1,120M`)**. Cutting rigid UI/taste policing (`proportion`, `space`, `103` copy assertions, `flow-words`, `one-language`, `44px` AAA phone rules, `questionsCheck` field ceilings, `37` CDP `CPUx4` throttled exports, `7s/68s` blind motion sleeps, and `5` CI shards) was the correct engineering move while UI/UX is iterating rapidly.
2. **However, cutting `site-check.mjs` wholesale into `70`-line `smoke.mjs` left `7` critical non-taste blind spots** (dead AdSense built-HTML check `checkBuiltAds`, zero browser `?pay=on` Razorpay tests, zero live Chrome PDF/XLSX/DOCX export verification, zero runtime `localStorage` `PAN` redaction / `Carry on` / `Clear all -> Undo` tests, skipped `/404.html` and `/clients/`, deleted `no-disclaimers` law guard, and zero `390px` horizontal overflow / minimal WCAG 2.2 AA accessibility guard).
3. **Meanwhile, `npm test` (`180s` = `68%` of CI) replaced Playwright as the true bottleneck `[REPO]` `[CALC]`:** Profiling all **`157` Vitest files** (`148` in `tests/` + `9` in `worker/test/`, `1,125s` total thread CPU) reveals **`35%` of all Vitest compute sits in `4` files** (`dscr.sim.test.ts`, `prove.sim.test.ts`, `capacity.test.ts`, `report-page.test.ts`).

**Recommendation:** Keep all UI/taste cuts deleted, **restore only the `7` non-taste safety gates cleanly (`+18s` browser time)**, and trim the top-4 Vitest heavyweights on PR runs (**`-105s`**). Result: **zero blind spots AND `-38%` faster CI (`177s` vs today's `285s`)**, scaling flat at **`180s`** even after **`86` `SEO2–4` pages (`N=104`)** launch!

| Architecture Profile `[CALC]` | Routes (`N`) | Browser Contexts | Blind Spots | Browser Time | Vitest Time | CI Wall Clock | CI Runner CPU |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Pre-`CHK5` Legacy (`run 49013835126`)** | `18` | `518` | `0` | `~1,087s` | `194s` | **`442s` (`7m 22s`)** | **`2,120s` (`35.3m`)** |
| **Current Post-`CHK5` (`run 49019376297`)** | `18` | `17` | **`7`** | **`16s`** | **`180s`** | **`285s` (`4m 45s`)** | **`278s` (`4.6m`)** |
| **Recommended Restoration (`N=18`)** | `18` | `20` | **`0`** | **`34s`** | **`75s`** | **`177s` (`2m 57s`)** | **`177s` (`3.0m`)** |
| **Current `CHK5` Post-`SEO2–4`** | `104` | `103` | **`7`** | `97s` | `180s` | `347s` (`5m 47s`) | `347s` (`5.8m`) |
| **Recommended Restoration Post-`SEO2–4`** | `104` | **`22`** | **`0`** | **`36s`** | **`75s`** | **`180s` (`3m 00s`)** | **`180s` (`3.0m`)** |

---

## 1. Full Re-Audit of the Current Stack (`main` at `bb8476ea`) `[REPO]`

Empirical timings from GitHub Actions `run 49019376297` (`PROVE1`, single CI job) and local inspection show:
- **`scripts/` (`34` files, `5,041` lines):** `scripts/verify.mjs` (`47` lines) now runs only `no-python.mjs --tracked`, `npm run typecheck`, `npx vitest run`, and under `--smoke`: `npm run build` + `node scripts/smoke.mjs`.
- **`tests/` (`148` files, `27,718` lines) + `worker/test/` (`9` files):** **`157` Vitest files, `3,124+` tests (`180s` in Linux CI)**. Top 4 CPU consumers out of `1,124,935 ms` cumulative thread time: `dscr.sim.test.ts` (`146.3s`), `prove/prove.sim.test.ts` (`96.9s`), `capacity.test.ts` (`89.3s`), `report-page.test.ts` (`64.3s`) — together **`35%` of total Vitest compute** (`top 15 = 66%`).
- **Local macOS Friction Discovered `[REPO]`:** Running `npm run verify -- --smoke` locally fails on case-insensitive APFS (`site/src/worked/Scenarios.tsx` colliding with `scenarios.ts` as `TS1149`) and in `worker/test/d1.ts` (`new URL(..., import.meta.url).pathname` leaving `%20` in repo paths with spaces). Both pass in Linux CI (`/home/runner/work/`).
- **`scripts/smoke.mjs` (`70` lines, `16s` CI):** Opens `17` `*/index.html` directories in `site/dist/` at `390x844`, stubs `**/api/** -> 204`, asserts `HTTP === 200`, origin `=== BASE`, zero `pageerror`/`console.error`/`>=400` responses, `<astro-island[ssr]>` hydration, and clicks the first visible `[data-testid="example-load"]` on `7` tools (`/cma/`, `/dscr/`, `/eligibility/`, `/estimate/`, `/project-report/`, `/projections/`, `/repayment-schedule/`).

---

## 2. Critical Analysis: Where `CHK5` Helped vs Where It Broke Safety

### What Was Right to Cut Forever
- **Subjective design/copy checks:** `design-checks.mjs` (`914` lines), `wizard-checks.mjs` (`440` lines), `load-measure.mjs` (`369` lines), `look-report.mjs`, `design-review.mjs`, `words-dump.mjs`, `19` orphaned `*-shots.mjs` scripts, and `15` of the `16` deleted Vitest word/layout specs (`assumed-words`, `cma-ways`, `cover-art`, `dscr-in-place`, `dscr-ways`, `flow-words`, `home-film`, `home-films`, `no-equation-in-sentence`, `one-language`, `rahul-repeats`, `report-answers`, `report-companion`, `say-it-once`, `verdict`).
- **CI runner waste & flaky throttles:** `5`-shard matrix overhead, unconditional `forbiddenChecks` sleeps (`7s`/`68s`), and `37` `CPUx4` CDP downloads.

### Seven Critical Non-Taste Blind Spots Introduced by `CHK5` `[REPO]`
1. **Orphaned Built-HTML AdSense Gate (`checkBuiltAds`):** `tests/ads.test.ts` only tests synthetic HTML strings `page(...)`. `scripts/ads-check.mjs:checkBuiltAds()` — the sole check guarding real `site/dist/**/*.html` against misplaced AdSense slots — has **zero callers** in `verify.mjs` or `ci.yml`.
2. **Zero Browser Paywall Testing (`PAY1`):** `site/src/pay.ts` has zero Chromium test (`?pay=on`, preview `PREVIEW` PDF stamp, missing-name block, `/api/pay/done` retry, `paid until` unlock, borrower isolation). Toggling `engine/data/price.json` `"live": true` carries unverified payment-UI risk.
3. **Zero Live Browser Document Exports + `eligibility/document.ts` Coverage Gap:** `smoke.mjs` never clicks `Download PDF` / `XLSX` / `DOCX` in Chromium, leaving browser `Blob`/CSP/polyfill regressions invisible; `site/src/eligibility/document.ts` also has zero standalone Vitest `pdfOf`/`xlsxOf`/`docxOf` test outside `home-samples.test.ts`.
4. **Static-Only Privacy Check Misses Runtime `localStorage` (`PRIV1`, `D-BIZ-07`, `S16`):** `tests/privacy.test.ts` greps source text, never running `/api/read` in Chromium or checking `localStorage` for raw `PAN`, `%PDF`, `<20KB` size cap, reload `Carry on`, or `Clear all -> Undo`.
5. **Silent `example-load` Clicks + Uncovered `/404.html` & `/clients/`:** `smoke.mjs` skips `/404.html` (`17` of `18` HTML files), never asserts computed DOM output after clicking `example-load`, and never exercises `/clients/`.
6. **Law/Credibility Disclaimer Guard Deleted (`tests/no-disclaimers.test.ts`):** `36` lines (`<5ms`) that prevented banned `"not a CA's"` / `"not a valuation"` phrases from slipping back into lender-facing PDFs (`D-UX-439`).
7. **Zero Functional Mobile Overflow or Minimal WCAG 2.2 AA Check:** Cutting rigid aesthetic checks (`proportion`, `space`, `44px` AAA) makes sense; cutting `scrollWidth <= innerWidth + 2` (buttons pushed off-screen on `390px` phones) and minimal `axe-core` label/contrast/keyboard focus checks (`~0.25s/page` in the *already-open* `smoke.mjs` tab) sacrifices essential accessibility and broken-layout protection for negligible time savings (`~4s`).

---

## 3. Recommended Post-`CHK5` Minimum Architecture (Restored Quality + Faster CI)

Keep all UI/UX taste checks deleted; implement these four lightweight changes:
1. **Add `site-static` Node pass (`~0.4s`, `0` browser boots):** Run existing `checkBuiltAds` across **100% of `site/dist/**/*.html`** (`N=18` today / `N=104` post-`SEO2–4`), check external origins (`<script>`/`<link>`/`<iframe>`) & `PAN` inputs, enforce JS/font bundle byte budgets (`Q1`), restore `tests/no-disclaimers.test.ts` (`<5ms`), and add one `eligibility/document.ts` export test.
2. **Upgrade `scripts/smoke.mjs` (`16s -> ~26s` in 1 tab per template; capped at `20` pages post-`SEO2–4`):** Include `/404.html`, assert computed DOM text updates after `example-load`, click `Download PDF` once unthrottled on core exporters (`9` exports, `~0.15s` each), smoke-check `/clients/`, and run fast non-taste `scrollWidth <= innerWidth + 2` + `<16px` input + focused WCAG `axe-core` (`label`, `button-name`, `color-contrast`, `aria-valid-attr`) inside the *already-open* `390x844` page (`+0` context boots!).
3. **Add `2` focused non-UI flows (`~8s`):** `pay-gate` (`?pay=on` Razorpay stub + preview + `/api/pay/done` retry + borrower isolation) and `storage-and-privacy` (CMA `/api/read` + runtime `localStorage` `PAN`/size/`Carry on`/`Clear all -> Undo` + `/` dark inline boot).
4. **Fix the `180s` Vitest bottleneck & macOS friction (`180s -> ~75s`):** Run `2` PR seeds vs `8` `main` seeds in `tests/dscr.sim.test.ts`, reuse compiled fixture docs inside `tests/report-page.test.ts` & `capacity.test.ts`, rename colliding `site/src/worked/Scenarios.tsx` vs `scenarios.ts`, and decode `fileURLToPath` in `worker/test/d1.ts`.

**Net Impact:** Restores **100% of money, law, privacy, payment, export, and WCAG AA accessibility protection (`0` blind spots)** while cutting CI wall clock **`-38%`** below current `CHK5` (**`177s` vs `285s`**, and **`180s`** post-`SEO2–4`).

---

## Supporting Artifacts & Research Notes
- **Verification & Model Script:** [`docs/studies/scripts/site-check-audit.ts`](../scripts/site-check-audit.ts) — run `npx tsc --ignoreConfig --noEmit --target ES2022 --module ESNext --strict docs/studies/scripts/site-check-audit.ts && node docs/studies/scripts/site-check-audit.ts`
- **Post-`CHK5` Inventory, Vitest Profile & Blind Spots:** [`check_inventory_and_overlap.md`](../research_notes/Site%20check%20reduction/check_inventory_and_overlap.md)
- **Evaluation & Restored Minimum Design:** [`irreducible_minimum_architecture.md`](../research_notes/Site%20check%20reduction/irreducible_minimum_architecture.md)
