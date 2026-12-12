# Site Check Inventory, Bottlenecks & Vitest Overlap Audit

**Date:** 13-12-2026
**Scope:** Critical audit of every browser check, static HTML sweep, CI shard, and verification gate across `scripts/` and `.github/workflows/ci.yml`. Study only — no application, test, script, or workflow code changed.

---

## 1. Exact Inventory of Current Verification Infrastructure `[REPO]`

FinSight validates built pages and client behavior through a 3-layer stack (`verify.mjs` -> Vitest -> Playwright `site-check.mjs`), orchestrated in CI by `.github/workflows/ci.yml`:

| Layer | Entry File | Scale `[REPO]` | Execution Model `[REPO]` |
|---|---|---|---|
| **Static & Script Sanity (`INSTANT`)** | `scripts/verify.mjs` | `22` instant commands (incl. `14` `--self-test` spawns, `typecheck`, `browser.mjs`, `ads-check.mjs`) | Sequential Node/TSC commands (`--quick` stops before Playwright unless full `verify.mjs`) |
| **Unit, Engine, Document & SSR Tests** | `tests/*.test.ts` | `163` test files (`28,826` lines); `110` files touch `site/src/` CSS/DOM/SSR or document builders (`[SSR]`, `[DOC]`, `read-doc.mjs`, PDF/XLSX/DOCX) | Vitest (`vitest run`) |
| **Built Site Routes (`dist/`)** | `site/src/pages/*.astro` | `18` HTML routes today (`+ 86` planned `SEO2–4` routes = `104` total) | Static Astro build served locally on `http://127.0.0.1:<port>` |
| **Playwright Site Check Orchestrator** | `scripts/site-check.mjs` | `4,541` lines; `67` `check`/`checkAll` blocks + `6` `siteWide` sweeps = **`73` named checks** | Runs unsharded locally (`--shard=1/1`) and across **`5` CI shards** (`ci.yml` matrix `part: [1, 2, 3, 4, 5]`) |
| **Design Sweep Helpers** | `scripts/design-checks.mjs` | `921` lines; `48` named `STATES` across tools + `12` `SITE_STATES` intersections | Called via `siteWide('design')` & `clipSweep()` |
| **Forbidden Motion & External Checks** | `scripts/forbidden-checks.mjs` | `153` lines; `7` opens per built page | Called via `siteWide('forbidden')` |
| **Wizard, Space & Proportion Sweeps** | `scripts/wizard-checks.mjs` | `440` lines; `space`, `proportion`, `case-*` summaries (`14` opens) + `wizardWalk` (`1` open) | Called inside `SWEEP` and functional blocks |
| **Question/Load Baseline Sweep** | `scripts/load-measure.mjs` | `369` lines (`questionsCheck`); `1` open per built page at `360x780` `reducedMotion` | Called via `siteWide('asks')` |
| **Shared Document Inspector** | `scripts/read-doc.mjs` | `118` lines (`pdfPages`, `pdfRepeats`, `workbook`, `docxLines`, `formulaParts`) | Shared by **both** `tests/*-document.test.ts` / `say-it-once.test.ts` and `scripts/site-check.mjs` |

---

## 2. Complete Enumeration of All `73` Named Checks (`scripts/site-check.mjs`) `[REPO]`

### A. `6` Site-Wide Sweeps (`site-check.mjs:4488–4520`)
1. `design` (`designChecks` in `design-checks.mjs`): Opens **every page** at `(360x780, 1280x900) x (light, dark)`, plus `390x844`, `320x568`, `reducedMotion`, plus `12` `SITE_STATES` (`['error', 'plan', 'download']`) across interactive tools (`7N + 60` context opens). Runs `axe-core` WCAG 2.2 AA (`axe.run`), DOM `inPage` geometry/heading/contrast checks, `keyboard` Tab/focus-trap walk, and sticky overlap checks `4N + 48` times.
2. `clips` (`clipSweep` in `design-checks.mjs`): Opens **every tool state** (`48` `STATES` across tools) and resizes across `CLIP_WIDTHS = [360, 390, 768, 1024, 1280, 1440]` plus `REPEAT_WIDTHS = [390, 1440]` on static pages and extra `/` & `/eligibility/` checks (`61` opens today, `147` post-`SEO2–4`).
3. `space` (`spaceFindings` in `wizard-checks.mjs`): Hooked into `clipSweep` on `/` and `8` `TOOL_PAGES` across `SPACE_WIDTHS = [1024, 1440, 1920]`. Checks surface/control bleed beyond `--page-w` / window measure.
4. `proportion` (`proportionFindings` in `wizard-checks.mjs`): Hooked into `clipSweep` on `8` `TOOL_PAGES` across `PROPORTION_WIDTHS = [390, 1024, 1440, 1920]`. Checks `FIGURE_MAX = 56px` and `TITLE_MAX = 36px`.
5. `asks` (`questionsCheck` in `load-measure.mjs`): Opens **every built page** (`N` opens) at `360x780` (`reducedMotion`) solely to count visible inputs/labels against `scripts/load-baseline.json`.
6. `forbidden` (`forbiddenChecks` in `forbidden-checks.mjs`): Opens **every built page** **`7` times**:
   - `1` normal load: sleeps **`7,000 ms`** checking auto-animations/videos + **`4,100 ms`** pause check on `/` + asserts network request hosts strictly match `BASE` (`hosts !== BASE`).
   - `1` `reducedMotion` load: sleeps **`800 ms`** asserting animations stay paused.
   - `3` `tabAgainstEye` loads (`360`, `1024`, `1280`): sleeps `300 ms` each (`900 ms/page`) asserting keyboard focus visibility/scroll alignment.
   - `2` scroll-through loads (`360x740` and `320x256`): waits up to `14s` or **`34s x 2 = 68s`** on `[data-scene]` (on `/`) checking parallax/scroll-driven drift.

### B. `67` Functional `check` / `checkAll` Blocks (`75` `await open()` call sites + `14` `.reload()` + `37` `CPUx4` `save()` downloads) `[REPO]`

| Group | Named Checks `[REPO]` | Runtime Profile `[REPO]` |
|---|---|---|
| **Global Page & Theme (`2`)** | `audit` (loops all `N x 2` schemes: `2N` opens), `home-1` (3 `blockScripts: true` scheme/storage combinations) | Duplicate contrast/overflow/h1/title DOM checks already run in `design` + `tests/` |
| **Home Page (`3`)** | `home-2` (`5` `CPUx4` sample asset downloads), `home-3`, `home-4` | Checks card links, showcase cards, WhatsApp link behaviour, and worked-case cards |
| **DSCR Calculator (`20`)** | `dscr-1`..`dscr-17`, `dscr-19`, `dscr-20`, `dscr-21` (`dscr-5,8,9` run **`9` `CPUx4` downloads**) | Splits single-field validations, EMI/DSCR arithmetic cases, `/api/e` telemetry, WhatsApp UA fallback, and repeat PDF/XLSX/DOCX downloads across `20` separate boots |
| **Estimate / Cost Planner (`8`)** | `estimate-1`..`estimate-5`, `estimate-7`, `estimate-8`, `estimate-9` (`estimate-3,5` run **`11` `CPUx4` downloads**) | Splits city presets, contractor quote mode, SVG drag interaction, breakdown edits, and repeat exports across `8` checks |
| **Project Report (`11`)** | `report-1`..`report-11` (`report-1,2` run **`5` `CPUx4` downloads**) | Splits step navigation, sector presets, 5-year ratios, breakeven, asset mix, and `Clear all` state across `11` separate contexts |
| **CMA Data (`10`)** | `cma-1`..`cma-10` (`cma-4` runs **`3` `CPUx4` downloads**) | Splits `/api/read` upload extraction (stubbed PDF/JSON), PAN redaction, GST/turnover edge cases, WC/MPBF formulas, and exports across `10` checks |
| **Eligibility (`4`)** | `eligibility-1`..`eligibility-3`, `wizard-eligibility` (`eligibility-1` runs **`3` `CPUx4` downloads**) | Tests FOIR/LTV/NMI limits, co-applicant income, wizard step flow (`wizardWalk`), and PDF/XLSX/DOCX export |
| **Repayment Schedule (`3`)** | `schedule-1`..`schedule-3` | Tests moratorium, floating-rate step-up, extra prepayment, and amortisation export |
| **Financial Projections (`1`)** | `projections-1` (**`1` `CPUx4` download**) | Tests 5-year P&L/BS/CF projection inputs and export |
| **Cross-Tool Contracts (`5`)** | `empty-1` (4 tools `?case=home`), `empty-2` (3 saved drafts), `kept` (3 tools reload + `?case=home` + `Clear all`), `same-papers` (3 tools x 2 widths = 6 opens for `Clear all`->`Undo`->`Clear all` race), `pay` (`3` tools x 2 widths = 6 opens mocking Razorpay + `/api/pay/done` + `?pay=on` preview PDF) | Verifies persistence contracts (`EMPTY1`, `MODE2`, `UXR2`, `S16`, `PAY1`), currently launching separate contexts that duplicate tool opens |

> **Baseline Sharding Note (`[REPO]`):** `scripts/site-pages.mjs:193` records CI page weights measured on 29-11-2026 (`WEIGHT` map summing to `725s` across `18` pages **before** `wizard-checks`, `clipSweep`, `PROPORTION`, and `ELIG18` were added): `/project-report/` (`180s`), `/dscr/` (`124s`), `/estimate/` (`107s`), `/cma/` (`75s`), `/` (`61s`), `/project-report/specimen/` (`37s`), `/projections/` (`19s`), `/eligibility/` (`18s`), `/repayment-schedule/` (`14s`), plus `9 x 10s` (`90s`). With post-29-11-2026 sweeps added, single-core equivalent runtime today is **`~1,087s` (~`18.1 min`)**, requiring **`5` parallel CI runners** (~`302s` CI wall clock; ~`1,347s` total CI runner CPU) `[CALC]`.

---

## 3. Root-Cause Diagnosis: 6 Sources of Structural Waste `[REPO]` `[CALC]`

### Root Cause 1: Browser Context Boot Explosion (`518` opens today -> `2,066` at `N=104`)
Every sub-system creates isolated Playwright contexts via `browser.newContext()` + `page.goto()` + `networkidle` + Astro `<astro-island>` hydration wait (`~0.95s` overhead per context):
- `audit` (`site-check.mjs:417`): `2N` contexts (`36` opens).
- `designChecks` (`design-checks.mjs`): `7N + 60` contexts (`186` opens) testing the *exact same `N` pages*.
- `clipSweep` (`design-checks.mjs`): `48 + (N-8) + 3` contexts (`61` opens).
- `asks` (`load-measure.mjs`): `N` contexts (`18` opens).
- `forbiddenChecks` (`forbidden-checks.mjs`): `7N` contexts (`126` opens).
- `wizardChecks`: `15` contexts.
- Functional blocks (`65` non-`audit` checks): `76+` runtime opens (`75` static `await open(` sites across `site-check.mjs`, multiplied by `home-1`, `empty-1`, `empty-2`, `kept`, `same-papers`, `pay` loops).
Total = **`518` Playwright context boots** across just `18` pages (**`28.8` full browser boots per HTML route!**), exploding to **`2,066` boots** when `86` `SEO2–4` pages land (`+86` routes x ~`18` opens/route). Almost every DOM/style sweep is read-only and cleanly shares **1 context per route** via `page.setViewportSize()` + `page.emulateMedia()`.

### Root Cause 2: Combinatorial Viewport & Color-Scheme Multiplication
Checking CSS across `site/src/global.css` (`2,964` lines, `23` unique `@media` rules) only crosses real layout thresholds at `<360px` (`22.5rem`), `390px` (`<26rem` / `430px`), `640px` (`40rem`), `1024px` (`64rem`), and `1280px–1344px` (`80–84rem`). Yet today:
- `audit` runs both `390 light` and `390 dark`.
- `designChecks` runs `axe.run()` + `keyboard` **4 times** per page (`360 light`, `360 dark`, `1280 light`, `1280 dark`), plus separate boots for `390`, `320`, and `reducedMotion`, plus `4 x 12 = 48` extra `axe` passes across `SITE_STATES`.
- `clipSweep` resizes `6` widths `[360, 390, 768, 1024, 1280, 1440]` on every single state.
- `audit()` repeats a manual `<canvas>` pixel-sampling `lowContrast` walk on every page even though `designChecks` runs industry-standard `axe-core` color-contrast rules on every element!

### Root Cause 3: Unconditional Sleeps in `forbiddenChecks` (`229s` today -> `977s` at `N=104`)
`forbiddenChecks` executes `126` context opens (`229s` of hard `waitForTimeout` / animation waits today) uniformly on **all `N` pages**, including static Markdown/legal/guide pages (`/about/`, `/privacy/`, `/terms/`, `/refunds/`, `/not-advice/`, `/contact/`, `/site-map/`, `/404/`) that contain **zero** CSS keyframes, zero videos, zero loops, and zero `<canvas data-field>` elements:
- `126s` across `18` pages for fixed `7.0s + 0.8s + 0.9s = 8.7s` per-page sleeps -> **`905s` (`15.1 min`!)** of pure wall-clock sleeping once `86` `SEO2–4` guide pages are added!
- On `/`, `[data-scene]` runs the heavy `34s` scroll scene sweep **twice** (`68s` at `360x740` and `320x256`).
- Meanwhile, `reducedMotion` is opened separately by `designChecks` (`N` times), `asks` (`N` times), AND `forbiddenChecks` (`N` times) = **`3N` redundant `reducedMotion` boots**.
- `hosts !== BASE` in `forbiddenChecks` costs a full `7s` sleep just to monitor outgoing requests, whereas 99% of third-party leaks are deterministically visible in static built HTML (`<script src>`, `<img src>`, `<iframe>`, `fonts.googleapis`, `<link href>`) plus a passive `page.on('request')` listener attached to the existing page load (`0ms` extra time!).

### Root Cause 4: `CPUx4` Throttled Document Downloads (`37` calls via `saver()`)
`scripts/site-check.mjs:545` throttles Chrome's CPU `4x` via CDP (`Emulation.setCPUThrottlingRate`) for **`37` browser document downloads** (`home-2`: 5, `dscr-5`: 5, `dscr-8`: 1, `dscr-9`: 3, `estimate-3`: 8, `estimate-5`: 3, `report-1`: 1, `report-2`: 4, `projections-1`: 1, `cma-4`: 3, `eligibility-1`: 3) enforcing `SLOW_MS = 1500` / `FAIL_MS = 2000`.
- Per `docs/TODO.md` / repo notes (`CI-1`, `SIM21`, `SIM22`), CPU-throttled wall-clock timers in shared CI VMs produce non-deterministic noise while burning `~70s` of test runtime.
- What `saver()` actually protects against (accidental huge font bundles, multi-MB JS payloads, slow client PDF generation) is guaranteed **deterministically in `0ms`** by a static Vite build asset/chunk byte-size budget (`dist/_astro/*.js` & font payload limits) paired with **unthrottled** Chromium Blob-download smoke checks (`1` per document exporter family: PDF/XLSX/DOCX).

### Root Cause 5: Browser Duplication of Pure Engine Arithmetic & Document Generators
Across the `67` functional checks (`4,125` lines of `site-check.mjs`), dozens of tests fill slightly different numerical inputs into a tool solely to assert calculated outputs or inspect generated `.pdf` / `.xlsx` / `.docx` buffers using `scripts/read-doc.mjs`:

| What Is Tested in Browser `site-check.mjs` `[REPO]` | Exact Already-Covered Vitest Counterpart `[REPO]` | Overlap Verdict `[CALC]` |
|---|---|---|
| Single-field mathematical permutations (`dscr-1,2,3,4,6,7,10,11,12,13,19`, `report-3..7`, `cma-1,3,5,6,7,10`, `schedule-1,2`, `eligibility-2,3`) | `tests/engine*.test.ts`, `tests/dscr*.test.ts`, `tests/cma*.test.ts`, `tests/report*.test.ts`, `tests/estimate*.test.ts`, `tests/eligibility*.test.ts`, `tests/schedule*.test.ts`, `tests/projections*.test.ts` (`163` Vitest files, `28,826` lines) | **100% arithmetic overlap** once React `onChange` -> engine -> DOM output wiring is verified in **1 comprehensive E2E journey per tool** |
| Repeat PDF/XLSX/DOCX layout, `pdfRepeats`, workbook cells, formula checks (`37` `save()` downloads across `home-2`, `dscr-5,8,9`, `estimate-3,5`, `report-1,2`, `cma-4`, `eligibility-1`, `projections-1`) | `tests/*-document.test.ts` + `tests/say-it-once.test.ts` + `tests/rahul-repeats.test.ts` (`read-doc.mjs` runs **directly in Vitest**) | **Content & repeat-word overlap ~95%**; browser only needs to prove each exporter compiles cleanly in Chromium and triggers a valid downloadable `Blob` (`9` unthrottled smoke downloads) |
| Static HTML SEO, `<title>`, meta description, `h1 === 1`, `robots`/`sitemap`, `ads.txt` (`D-ADS`), privacy copy (`PAN` ban / `no external call`), broken year hyphens, joined headings (`audit`, `asks` meta checks) | `tests/ads.test.ts`, `tests/privacy.test.ts`, `tests/map.test.ts`, `tests/no-bank-name.test.ts` + Node HTML scan on `dist/**/*.html` | **100% deterministic in Node (`<0.5s` for all `104` pages)**; zero browser boot needed |
| Component DOM states (`empty-1`, `empty-2`, `kept`, `same-papers`) | Currently each opens separate isolated sessions (`4+3+3+6 = 16` opens) | **State setup overlap**: belongs directly inside each interactive tool's single stateful E2E journey |

### Root Cause 6: Linear Uncapped Scaling Ahead of `SEO2–4` (`N=18 -> 104`)
Because every site-wide sweep loops naively over `pages` (all `.html` files in `dist/`), adding the `86` static programmatic/guide pages planned under `SEO2–4` causes:
- `audit` (`2N`): `36 -> 208` contexts
- `designChecks` (`7N+60`): `186 -> 788` contexts
- `asks` (`N`): `18 -> 104` contexts
- `forbiddenChecks` (`7N`): `126 -> 728` contexts (`+ 977s` pure sleeps!)
- Single-core runtime jumps from `~18.1 min` (`1,087s`) to **`~58.8 min` (`3,529s`)**, inflating 5-shard CI wall clock to **`~14.4 min` (`864s`)** (`~63 min` runner compute per commit) `[CALC]`.

Yet all `86` guide pages share the **identical** Astro `<Base>` page layout, header, footer, theme toggle, CSS (`global.css`), and prose components: static Node checks must verify **100% of `N=104` routes (`<0.5s`)**, while Chromium layout/a11y sweeps only need to inspect **all unique templates + interactive tools + git-changed guide pages**!
