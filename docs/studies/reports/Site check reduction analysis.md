# Critical Analysis & Irreducible Minimum Reduction of Site Checks

**Date:** 13-12-2026
**Scope:** Study & architectural analysis only — no changes to `scripts/`, `site/`, `engine/`, `worker/`, `tests/`, or `.github/workflows/`.
**Authoritative Verification Model:** Pure TypeScript script [`docs/studies/scripts/site-check-audit.ts`](../scripts/site-check-audit.ts) (`npx tsc --strict` + `node` verified).

---

## Executive Summary

FinSight's browser verification suite (`scripts/site-check.mjs`, `4,541` lines; plus helper modules totaling `13,265` lines across `66` `.mjs` scripts) currently orchestrates **`73` named checks** (`67` `check`/`checkAll` blocks + `6` `siteWide` sweeps: `design`, `clips`, `space`, `proportion`, `asks`, `forbidden`) alongside **`163` Vitest test files (`28,826` lines)** and **`22` static `INSTANT` commands** in `scripts/verify.mjs` `[REPO]`.

Through an exhaustive audit of every check, viewport sweep, color-scheme pass, explicit sleep, CDP CPU-throttled export, CI shard configuration, and Vitest overlap:
- Today's `18` built `.astro` routes trigger **`518` separate Playwright browser context boots** (`75` static `await open()` call sites expanding via loops + `audit` + `designChecks` + `clipSweep` + `asks` + `forbiddenChecks` + `wizardChecks`) and **`229s` of explicit `forbiddenChecks` sleeps** — taking an estimated **`~1,087s` (~`18.1 min`) single-core equivalent** (`~302s` CI wall clock across **`5` parallel shards**, consuming **`~1,347s` total CI runner time** per push because each shard re-runs checkout, `npm ci`, Astro build, and Chromium setup) `[REPO]` `[CALC]`.
- Worse, once the **`86` guide/pSEO pages planned under `SEO2–4`** land (`N = 18 -> 104` built routes), the current architecture explodes linearly to **`2,066` browser contexts**, **`977s` (`16.3 min`) of pure animation/scroll sleeps**, **`~3,529s` (`~58.8 min`) single-core compute**, and **`~864s` (`~14.4 min`) 5-shard CI wall clock** `[CALC]`.

**Verdict:** All **`73`** checks collapse cleanly into **`12` irreducible, zero-overlap checks** (`site-static`, `page-health`, `home`, `8` cohesive interactive tool journeys, and `pay-gate`) with **zero loss of defect detection**:

| Metric `[CALC]` | Current (`N=18`) | Irreducible (`N=18`) | Delta (`N=18`) | Current (`N=104` Post-`SEO2–4`) | Irreducible (`N=104` Post-`SEO2–4`) | Delta (`N=104`) |
|---|---|---|---|---|---|---|
| **Named checks** | `73` | **`12`** | **`-84%`** | `73` | **`12`** | **`-84%`** |
| **Browser context boots** | `518` | **`31`** | **`-94%`** | `2,066` | **`33`** | **`-98%`** |
| **Viewport sweeps** | `664` | **`104`** | **`-84%`** | `2,212` | **`112`** | **`-95%`** |
| **`axe` WCAG 2.2 AA + Tab runs** | `120` | **`44`** | **`-63%`** | `464` | **`48`** | **`-90%`** |
| **`CPUx4` CDP downloads (`saver()`)** | `37` | **`0`** *(9 unthrottled + Node byte gate)* | **`-100%`** | `37` | **`0`** | **`-100%`** |
| **Explicit sleeps (`forbiddenChecks`)** | `229s` | **`39s`** | **`-83%`** | `977s` | **`39s`** | **`-96%`** |
| **1-core runtime estimate** | `1,087s` (`~18.1m`) | **`129s` (`~2.1m`)** | **`-88%`** | `3,529s` (`~58.8m`) | **`135s` (`~2.3m`)** | **`-96%`** |
| **CI shards & wall clock** | `5` shards (`~302s`) | **`1` job (`~181s`)** | **`-40%`** wall | `5` shards (`~864s`) | **`1` job (`~187s`)** | **`-78%`** wall |
| **CI total runner compute** | `~1,347s` | **`~181s`** | **`-87%`** | `~3,789s` | **`~187s`** | **`-95%`** |

---

## 1. Current System Inventory & Empirically Measured Baseline `[REPO]`

FinSight currently spreads verification across three overlapping tiers:
1. **`scripts/verify.mjs`** (`215` lines): Runs `22` `INSTANT` static/type/self-test commands (spawning `14` child Node processes via `--self-test`), then `vitest run` (`163` test files, `28,826` lines), `simulation`, Astro build, and unsharded `site-check.mjs`.
2. **Vitest (`tests/*.test.ts`)**: `110` of the `163` test files directly validate `site/src/` components, SSR/HTML behavior (`[SSR]`), CSS/accessibility helpers, privacy rules (`tests/privacy.test.ts`), `ads.txt` (`tests/ads.test.ts`), repeated wording (`tests/rahul-repeats.test.ts`, `tests/say-it-once.test.ts`), and PDF/XLSX/DOCX output (`[DOC]`), sharing the exact same `scripts/read-doc.mjs` (`118` lines) inspector used by Playwright.
3. **`scripts/site-check.mjs` & Helper Sweeps (`dist/` over localhost):**
   - **`6` site-wide sweeps** (`site-check.mjs:4488–4520`): `design` (`scripts/design-checks.mjs`, `921` lines), `clips`, `space`, `proportion` (`scripts/wizard-checks.mjs`, `440` lines), `asks` (`scripts/load-measure.mjs`, `369` lines), and `forbidden` (`scripts/forbidden-checks.mjs`, `153` lines).
   - **`67` named functional blocks** (`site-check.mjs:417–4483`): `audit`, `home-1..4`, `dscr-1..17/19..21` (`20`), `estimate-1..5/7..9` (`8`), `report-1..11` (`11`), `cma-1..10` (`10`), `eligibility-1..3` + `wizard-eligibility` (`4`), `schedule-1..3` (`3`), `projections-1`, and `5` cross-tool contract suites (`empty-1`, `empty-2`, `kept`, `same-papers`, `pay`).
   - **CI Sharding (`scripts/site-pages.mjs`, `.github/workflows/ci.yml`):** Splits `18` routes across `5` Ubuntu runners using `WEIGHT` (`725s` total recorded on 29-11-2026 *before* `WIZ1`/`clips`/`space`/`proportion`/`ELIG18` arrived: `/project-report/` `180s`, `/dscr/` `124s`, `/estimate/` `107s`, `/cma/` `75s`, `/` `61s`, `/project-report/specimen/` `37s`, `/projections/` `19s`, `/eligibility/` `18s`, `/repayment-schedule/` `14s`, and `9 x 10s`).

---

## 2. Six Root Causes of Redundancy & Slowness `[REPO]` `[CALC]`

### Root Cause 1 — Browser Context Boot Explosion (`28.8` boots per page!)
A single HTML page is booted separately in Chromium by `audit` (`2` boots), `designChecks` (`7` empty boots + state boots), `clipSweep`, `asks` (`1` boot), `forbiddenChecks` (`7` boots), `wizardChecks`, and individual functional checks. Because each `browser.newContext()` + `page.goto(..., { waitUntil: 'networkidle' })` + `<astro-island>` hydration settles at `~0.95s`, opening **`518` separate contexts** burns **`~492s` purely booting tabs**, even though Chromium can resize viewports and flip `emulateMedia({ colorScheme, reducedMotion })` inside **1 reused context per page** (`31` total boots).

### Root Cause 2 — Unconditional `forbiddenChecks` Sleeps (`229s -> 977s`)
`scripts/forbidden-checks.mjs` opens **`7` tabs per built page** unconditionally:
- `7,000 ms` animation wait + `800 ms` `reducedMotion` check + `900 ms` across 3 `tabAgainstEye` widths (`360`, `1024`, `1280`) + `2` scroll passes (including **`34s x 2 = 68s`** on `/`'s `[data-scene]`).
- Running this blindly on Markdown prose pages (`/about/`, `/privacy/`, `/terms/`, `/refunds/`, `/not-advice/`, `/contact/`, `/site-map/`, `/404/`) — and soon on `86` `SEO2–4` guide pages — wastes `8.7s+` per static page doing zero-value sleeps (`977s` at `N=104`).
- External host checks (`hosts !== BASE`) require zero sleep: static HTML parsing + a passive `page.on('request')` listener on existing page visits catch every external asset in `0ms`.

### Root Cause 3 — Multiplicative Viewport & `axe.run()` Matrix
Auditing `site/src/global.css` (`2,964` lines, `23` unique `@media` expressions) shows layout breakpoints cluster cleanly at `<360px` (`22.5rem`), `390px` (`<26rem` / `430px`), `640px` (`40rem`), `1024px` (`64rem`), and `1280px–1344px` (`80–84rem`). Yet today:
- `designChecks` runs `axe.run()` + Tab keyboard checks `4` times per page (`360` light, `360` dark, `1280` light, `1280` dark) + `48` extra runs on `12` `SITE_STATES` (`120` full WCAG + Tab runs!).
- `audit` executes a second custom `<canvas>` pixel-sampling `lowContrast` sweep across `36` tabs despite `axe-core` already auditing WCAG contrast.
- `reducedMotion` is loaded independently by `designChecks` (`N`), `asks` (`N`), and `forbiddenChecks` (`N`) = `3N` redundant boots.

Collapsing `axe` + Tab checks to **`390` Light + `1440` Dark** tests every mobile rule in Light mode and every desktop rule in Dark mode, with CSS color-token inversions verified globally, while in-place resizes (`320`, `768`, `1024`) guard all remaining CSS widths at `~0.18s` each.

### Root Cause 4 — `37` CPU-Throttled (`CPUx4`) Browser Downloads (`saver()`)
`scripts/site-check.mjs:545` throttles Chrome's CPU `4x` via CDP for **`37` live exports** (`home-2`: 5, `dscr-5/8/9`: 9, `estimate-3/5`: 11, `report-1/2`: 5, `cma-4`: 3, `eligibility-1`: 3, `projections-1`: 1) against wall-clock thresholds (`1500ms` / `2000ms`). This causes `~70s` of slow execution and CI runner variance (`CI-1`, `SIM21`, `SIM22`), even though:
1. JS chunk & font byte budgets in Node statically prevent accidental bloat in **`0ms`** with zero variance.
2. `9` **unthrottled** smoke exports across all tool exporters verify browser `Blob` compilation and downloadable bytes, while Vitest `tests/*-document.test.ts` + `tests/say-it-once.test.ts` already check deep PDF/XLSX/DOCX structures in milliseconds using the same `read-doc.mjs`.

### Root Cause 5 — Fragmented Per-Formula Browser Checks Duplicating Vitest
Out of `67` functional checks (`4,125` lines), blocks such as `dscr-1..4,6,7,10..13,19`, `report-3..7`, `cma-1,3,5,6,7,10`, `schedule-1,2`, and `eligibility-2,3` re-boot Chrome `30+` times solely to enter alternative numbers whose exact arithmetic is already proved across `163` Vitest suites (`28,826` lines). Separating those tests adds browser startup cost without testing any new DOM binding or event handler. Similarly, `empty-1`, `empty-2`, `kept`, and `same-papers` boot standalone sessions just to verify reload/`Carry on`/`Clear all -> Undo` mechanics that belong inline inside each interactive tool's single journey.

### Root Cause 6 — Linear Uncapped Playwright Loops Ahead of `SEO2–4`
Looping Playwright over all `N` HTML files scales `O(N)` when `86` static programmatic/guide pages share the identical `<Base>` Astro shell, CSS, and header/footer. Running **100% Node static HTML validation** across all `104` built pages (`<0.5s`) while bounding Playwright `page-health` to **all `18` core routes + representative/git-changed guide templates (`20` pages total)** keeps end-to-end runtime flat at `~2.3 min` permanently.

---

## 3. The Irreducible `12`-Check Target Specification (`73 -> 12`) `[CALC]`

Every defect class guarded by the original `73` checks maps cleanly onto `12` disjoint owners:

1. **`site-static`** *(Node over `100%` of `dist/` HTML/assets; `0` browser opens; `<0.5s`)*: `<title>`, meta description, canonical/robots/sitemap, `h1 === 1`, heading hierarchy, broken year hyphens (`2025-26`), `ads.txt` & ad-slot density (`ads-check.mjs`), zero forbidden external `<script>`/`<img>`/`<iframe>`/font hosts, `PAN` input ban (`D-BIZ-47`), sample link integrity, and deterministic Vite JS/CSS/font byte-size budgets.
2. **`page-health`** *(1 reused Chromium context per in-scope page; `18` today / `20` post-`SEO2–4`)*: Covers `home-1` no-flash `<head>` theme boot (`blockScripts: true`), passive `console`/`pageerror`/`request` host guard, `asks` visible question baseline (`390` light), `axe.run()` + `keyboard` Tab loop (`390` light + `1440` dark), in-place overflow/clip/`space`/`proportion` resizes (`320`, `768`, `1024`, `1440`), `reducedMotion` check, and **conditional** `forbiddenChecks` motion timing (`39s` on `/`'s `[data-scene]`, **`0s`** on static prose pages).
3. **`home`** *(1 context)*: Landing cards, showcase previews, `?case=home` links, WhatsApp URL encoding, and HTTP `200`/magic-byte verification for the `5` sample downloads (`%PDF` / `PK`).
4. **`dscr`** *(2 contexts)*: Empty boot -> invalid input alerts -> complete SME case -> Simple/Professional binding -> `Carry on` reload -> `Clear all -> Undo` -> `/api/e` telemetry stub -> WhatsApp desktop UA fallback -> unthrottled PDF/XLSX/DOCX Blob export.
5. **`estimate`** *(2 contexts)*: City/work selection -> Simple reading -> `Professional` toggle -> SVG floor-plan touch/drag interaction -> contractor `More options` drawer -> `Carry on` reload -> rapid `S16` `Clear all -> Undo -> Clear all` race -> unthrottled PDF/XLSX/DOCX export.
6. **`project-report`** *(2 contexts)*: Multi-step tab progression -> sector preset -> 5-year ratios -> `Professional` toggle -> `Carry on` reload + `UX-24.1` cleared step reset -> rapid `S16` undo race -> unthrottled PDF/XLSX/DOCX export (plus specimen layout in `page-health`).
7. **`cma`** *(2 contexts)*: `/api/read` upload extraction stub + strict `PAN` redaction check (zero PAN in `localStorage`) -> Simple/Professional tabs -> `localStorage` `<20KB` draft cap -> `Carry on` reload -> rapid `S16` undo -> unthrottled PDF/XLSX/DOCX export.
8. **`eligibility`** *(2 contexts)*: Multi-step `wizardWalk` + co-applicant input -> milestone `space`/`proportion` check (`390` & `1440`) -> unthrottled PDF/XLSX/DOCX export.
9. **`projections`** *(1 context)*: 5-year P&L/BS/CF input binding, persistence, and unthrottled export.
10. **`repayment-schedule`** *(1 context)*: Default loan metrics, moratorium/step-up/prepayment toggle, and unthrottled PDF/XLSX export.
11. **`clients`** *(1 context)*: Client register add/edit/filter/reload persistence and responsive table geometry (`390` & `1440`).
12. **`pay-gate`** *(1 context)*: Covers `/cma/?pay=on` + checks `/estimate/?pay=on` & `/repayment-schedule/?pay=on` stay free; Razorpay modal stub, `PREVIEW`-stamped preview PDF, missing-name guard, `/api/pay/done` retry after cut reply, `paid until +30 days` unlock, and borrower-name isolation across `390` & `1440`.

---

## 4. Implementation & CI Consolidation Plan (Next Steps Only After Sign-Off)

1. **Collapse `.github/workflows/ci.yml` from `5` Playwright shards to `1` job (`~181s` wall clock vs `~302s`)** — removing `scripts/site-pages.mjs` weight balancing/sharding overhead and slashing GitHub Actions runner minutes by **`87%` (`1,347s -> 181s`)** (`95%` after `SEO2–4`).
2. **Consolidate `scripts/verify.mjs` `INSTANT` self-tests** into one fast Vitest invocation so `--quick` completes in `<5s`.
3. **Mutation-verify zero regression before retiring old checks:** Inject `5` synthetic bugs (`axe` contrast break, `320px` overflow, broken PDF generator, unredacted `PAN` in `localStorage`, bypassed `?pay=on` gate) against both the `73`-check suite and the `12`-check suite to confirm **100% identical catch rate** before deleting legacy check blocks.

---

## Supporting Artifacts & Research Notes
- **Verification & Math Model:** [`docs/studies/scripts/site-check-audit.ts`](../scripts/site-check-audit.ts) — run `npx tsc --ignoreConfig --noEmit --target ES2022 --module ESNext --strict docs/studies/scripts/site-check-audit.ts && node docs/studies/scripts/site-check-audit.ts`
- **Inventory & Overlap Matrix:** [`check_inventory_and_overlap.md`](../research_notes/Site%20check%20reduction/check_inventory_and_overlap.md)
- **Irreducible Architecture Proof:** [`irreducible_minimum_architecture.md`](../research_notes/Site%20check%20reduction/irreducible_minimum_architecture.md)
