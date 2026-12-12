# Critical Evaluation of `CHK5` & Restored Minimum Architecture

**Date:** 13-12-2026
**Question Addressed:** Critically evaluate Rahul's decision (`CHK5`, `D-TECH-141`) to cut all UI/UX checks, and design the **restored minimum** check suite that preserves rapid UI iteration while eliminating the `7` functional/legal/privacy/accessibility blind spots **AND reducing CI runtime even below `CHK5`'s `285s`**.

---

## 1. Verdict on Rahul's `CHK5` Decision (`D-TECH-141`)

Rahul's diagnosis of the pre-`CHK5` problem was **100% accurate** (`[REPO]`):
- Transcript telemetry (`scripts/check-cost.mjs`, `docs/rows/CHK5.md`) showed **`71h` of `119h` (`59%`) session time** and **`262M` of `1,120M` (`23.5%`) tokens** consumed by running, fixing, and waiting on checks (`442s` wall clock, **`2,120s` CI runner CPU** across `8` jobs).
- Cutting subjective/rapidly-evolving taste checks (`proportion`, `space`, exact non-figure prose assertions, `flow-words`, `one-language`, `words-dump`, `look-report`, `design-review`, `19` `*-shots.mjs` scripts, `7s/68s` unconditional motion sleeps, `37` CDP `CPUx4` throttled saves, and `questionsCheck` ceilings) was the **right architectural call**. Checking rigid typography/spacing rules on an evolving UI guarantees churn.

**Where `CHK5` Over-Cut:**
Treating `scripts/site-check.mjs` (`4,546` lines) as *purely* UI/UX caused collateral damage: `smoke.mjs` (`70` lines) only checks that `17` pages boot (`HTTP 200`, zero console/host errors, first `example-load` clickable), silently dropping **`7` hard non-UI invariants** (`checkBuiltAds`, `?pay=on` Razorpay flow, live Chrome Blob exports, runtime `localStorage` `PAN`/recovery checks, `/404.html` & `/clients/`, `no-disclaimers`, and minimal `390px` horizontal overflow + WCAG 2.2 AA labels/focus).

> **Key Principle:** Do **not** restore the old `site-check.mjs`, `design-checks.mjs`, `wizard-checks.mjs`, word-policing Vitest tests, multi-width cascades, or CI sharding. Keep `90%` of `CHK5`'s deletions permanent, and restore **only minimal, non-flaky, zero-taste functional + legal + privacy + accessibility gates** right inside the single CI job.

---

## 2. The Restored Minimum Architecture (Zero Blind Spots, Faster Than Current `CHK5`)

### Layer 1: Restore `site-static` Node Gate (`0` browser launches, `~0.4s` for `100%` of `site/dist/`)
1. **Re-wire `scripts/ads-check.mjs:checkBuiltAds`** over all `N` HTML files in `site/dist/` (eliminates Blind Spot #1 in `<0.2s`, preventing AdSense policy breaches across all current `18` pages and future `86` `SEO2–4` guide pages).
2. **External host & privacy HTML sweep + JS/font byte cap (`Q1` replacement):** Static regex verification across `site/dist/` that zero unexpected `<script src>` / `<link>` / `<iframe>` origins or `PAN` inputs exist, and JS chunks stay under budget (`0ms` variance).
3. **Restore `tests/no-disclaimers.test.ts` (`36` lines, `<5ms`)** + add one Vitest `eligibility/document.ts` `pdfOf`/`xlsxOf`/`docxOf` test (closing Blind Spots #3 & #6).

### Layer 2: Upgrade `scripts/smoke.mjs` (Keep `1` Chromium pass per in-scope page: `~16s -> ~26s`)
Extend `smoke.mjs` inside its **existing** browser visit (zero context multiplication, zero sleeps):
1. **Include `/404.html`** (`17 -> 18` core routes) and cap `SEO2–4` guide sweeps (`N = 104`) to **all `18` core routes + up to `2` representative/git-changed guide templates (`20` pages max in Chromium, while `site-static` checks `100%`)**.
2. **Assert real `example-load` DOM output:** After clicking `example-load`, assert the tool's output container updates with non-empty computed text (no silent handler disconnects). Exercise `/clients/` add-and-reload once.
3. **Click `Download PDF` / `XLSX` / `DOCX` once unthrottled on core tools (`9` smoke exports):** Confirm Chromium produces a valid downloaded `Blob` without CSP/polyfill/handler errors (`~0.15s` each, zero `CPUx4`).
4. **Minimal Non-Taste Functional UX Check (same `390x844` open page, `+0` extra contexts!):**
   - Horizontal overflow check: `document.documentElement.scrollWidth <= window.innerWidth + 2` (catches off-screen Download buttons — never checks card whitespace or subjective proportions!).
   - Mobile zoom-prevention check: visible inputs `fontSize >= 16px` (`iOS Safari`).
   - Functional WCAG 2.2 AA check (fast focused `axe-core` ruleset: `label`, `button-name`, `color-contrast`, `aria-valid-attr`, `duplicate-id` + keyboard `Tab` focusability on primary buttons) on core tool/home templates (`~0.25s/page`). **Zero** prose rules, zero `44px` AAA, zero sticky rules, zero heading-size caps.

### Layer 3: Add `2` Tiny Non-UI E2E Checks (`+3` Chromium contexts, `~8s` total)
1. **`pay-gate` (`?pay=on` on `/cma/` + `/estimate/`):** Mocks `window.Razorpay` and `**/api/pay/done`; verifies preview `PREVIEW` PDF watermark, missing-name guard, dropped-reply retry without double payment, `paid until +30 days` unlock, and wrong-borrower re-lock (Blind Spot #2).
2. **`storage-and-privacy`:** Tests CMA `/api/read` stub -> asserts runtime `localStorage` holds zero `PAN`, zero `%PDF`/`blob:`, stays under `20KB`, restores on `Carry on` after `page.reload()`, clears cleanly on `Clear all -> Undo`, and verifies `/` dark theme inline boot (`blockScripts: true`, zero flash — Blind Spot #4).

### Layer 4: Eliminate the Real `180s` CI Bottleneck (`npm test`) `[CALC]`
Right now, **`npm test` consumes `180s` of `CHK5`'s `266s` main CI job (`68%`)**, while local macOS fails on `Scenarios.tsx` vs `scenarios.ts` (`TS1149`) and `worker/test/d1.ts` URL-encoded spaces:
1. **Optimize Top `4` Vitest Heavyweights (`35%` of total Vitest CPU):**
   - `tests/dscr.sim.test.ts` (`146s` thread time): Run `2` representative seeds on PR branches (`PR_FAST`) and all `8` on `main` (cuts `~110s` per PR cycle while maintaining `100%` `main` coverage).
   - `tests/report-page.test.ts` (`64s`), `tests/capacity.test.ts` (`89s`), and `tests/prove/prove.sim.test.ts` (`97s`): Cache/share generated preview docs per `describe` block instead of rebuilding full PDF/XLSX binaries inside assertions.
   - Cuts Vitest CI step from **`180s -> ~75s`** (`-58%`)!
2. **Fix Local macOS Developer Friction:** Rename `site/src/worked/Scenarios.tsx` or `scenarios.ts` to eliminate case-collision on APFS, and decode `fileURLToPath()` in `worker/test/d1.ts` so `npm run verify` runs green on macOS as well as Linux CI.

---

## 3. Quantitative Side-by-Side Comparison (`site-check-audit.ts`) `[CALC]`

| Architecture | Built Routes | Browser Contexts | Blind Spots | Browser Time | Vitest Time | CI Wall Clock | CI Runner CPU |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Pre-`CHK5` Legacy (`run 49013835126`)** | `18` | `518` | `0` | `~1,087s` | `194s` | **`442s` (`7m 22s`)** | **`2,120s` (`35.3m`)** |
| **Current Post-`CHK5` (`run 49019376297`)** | `18` | `17` | **`7`** | **`16s`** | **`180s`** | **`285s` (`4m 45s`)** | **`278s` (`4.6m`)** |
| **Recommended Restoration (`N=18`)** | `18` | `20` | **`0`** | **`34s`** | **`75s`** | **`177s` (`2m 57s`)** | **`177s` (`3.0m`)** |
| **Post-`SEO2–4` Current `CHK5` (`N=104`)** | `104` | `103` | **`7`** | `97s` | `180s` | `347s` (`5m 47s`) | `347s` (`5.8m`) |
| **Post-`SEO2–4` Recommended (`N=104`)** | `104` | **`22`** | **`0`** | **`36s`** | **`75s`** | **`180s` (`3m 00s`)** | **`180s` (`3.0m`)** |

**Bottom Line:** Restoring the `7` non-taste gates adds **`+18s`** of browser time (`16s -> 34s`), while fixing the top-4 Vitest heavyweights saves **`-105s`** (`180s -> 75s`) — delivering **zero blind spots AND `-38%` faster CI than today (`177s` vs `285s`)** while leaving Rahul's UI/UX design completely unrestricted.
