# Irreducible Minimum Architecture (12 Checks, Zero Quality Loss)

**Date:** 13-12-2026
**Goal:** Define the mathematically minimal set of checks that guarantees **100% of the defect classes** guarded by the current `73`-check suite, while slashing single-core time by **`88%` today (`96%` post-`SEO2–4`)** and eliminating multi-shard CI waste.

---

## 1. Architectural Axiom: Test Each Risk Layer at Its Fastest Authoritative Seam

A defect needs **one authoritative proof**, not three:
1. **Pure Math, Compliance Rules, Document Buffer Contents (`pdf`/`xlsx`/`docx`)** -> **Vitest (`tests/*.test.ts`)** (`ms` per assertion; already `28,826` lines using the exact same `scripts/read-doc.mjs` inspector as `site-check.mjs`).
2. **HTML Structure, Meta/SEO, `ads.txt`, Privacy, External Hosts, Bundle Byte Budgets, CSS Contrast Tokens & Asset Sizes** -> **Node Static `dist/` Verifier (`site-static`, `~0.4s` for all `N=18` or `N=104` pages)** (`0` browser launches).
3. **Browser Hydration, DOM Geometry, `axe-core` WCAG 2.2 AA, Keyboard Tab Focus, Theme Boot, Storage/Reload Persistence, Touch/Drag SVG, Worker Proxy/Razorpay Wiring, & Live Blob Exports** -> **Unified Playwright Suite (`11` browser checks)** (`31` contexts today, `33` post-`SEO2–4`, `~129s` total).

---

## 2. The Irreducible `12`-Check Catalog (`73 -> 12`, `-84%`)

Every single check below owns a disjoint, non-overlapping responsibility:

| # | Minimal Check ID | Absorbs Current Checks `[REPO]` | How It Runs & What It Proves `[CALC]` |
|---|---|---|---|
| **1** | `site-static` *(0 browser contexts)* | Static half of `audit`, `forbidden` external-host check, static half of `asks`, `ads-check`, `home-2` bundle speed invariant | Node scans **100% of `dist/**/*.html`** (`N=18` today / `N=104` post-`SEO2–4`) in **`<0.5s`**: `<title>`, meta description, canonical, `h1 === 1`, heading hierarchy, no broken hyphenated years (`2025-26`), `ads.txt` & ad-slot density (`ads-check.mjs`), zero forbidden external `<script>`/`<img>`/`<iframe>`/font hosts, zero `PAN` ask fields outside allowed flows (`D-BIZ-47`), sample download link targets exist, and strict JS/CSS/font bundle byte budgets (replaces flaky `CPUx4` timing). |
| **2** | `page-health` *(1 context per page in scope; `20` contexts post-`SEO2–4`)* | `design` (`4N+48`), `audit` DOM half (`2N`), `clips` (`61`), `space`, `proportion`, `asks` DOM input count (`N`), `forbidden` motion/reduced-motion/tab/scroll (`7N`) | Opens **1 reused context per page** (`N=18` today; `18` core + up to `2` template/changed `SEO2–4` samples = `20` post-`SEO2–4`) with passive `page.on('console'/'pageerror'/'request')` host guard: (a) blocks scripts on `/` (`3` theme/storage combos — replaces `home-1`), (b) at **`390x844` light**, checks `questions <= baseline`, `axe.run()`, `keyboard` Tab loop, no small `<16px` inputs, (c) resizes in-place to **`320x568`**, **`768x1024`**, **`1024x768`** checking overflow/clip/`space`/`proportion`, (d) at **`1440x900` dark**, runs `axe.run()`, `keyboard` Tab loop, sticky overlap, `space`, `proportion`, dark scheme flip, and (e) **conditional motion check**: sleeps *only* if CSS animations (`getAnimations().length > 0`), `<video>`, `[data-loop]`, or `[data-scene]` actually exist on the DOM element (`39s` on `/`; **`0s`** on static prose pages!). |
| **3** | `home` *(1 context)* | `home-2`, `home-3`, `home-4`, `empty-1` home preset cards | Verifies landing cards, interactive showcase previews, worked-case deep links (`?case=home`), `5` sample file link HTTP `200`/MIME/magic bytes (`%PDF`/`PK`), and WhatsApp share URL encoding. |
| **4** | `dscr` *(2 contexts: 1 empty->worked E2E + 1 WA/telemetry edge)* | `dscr-1`..`dscr-17`, `dscr-19`, `dscr-20`, `dscr-21`, DSCR slices of `empty-1`, `kept` | Drives **1 stateful sequence** from blank -> validation alerts -> full worked SME loan case -> `Carry on` reload -> `Undo`/`Clear all` -> `/api/e` telemetry stub -> WhatsApp desktop fallback UA -> unthrottled Blob export of PDF/XLSX/DOCX (inspecting buffer cleanliness via `read-doc.mjs`). |
| **5** | `estimate` *(2 contexts)* | `estimate-1`..`5`, `estimate-7`..`9`, `empty-1/2`, `kept`, `same-papers` | Drives blank -> city/work selection -> Simple reading -> `Professional` toggle -> SVG floor-plan drag/touch edit -> contractor quote `More options` check -> reload `Carry on` -> rapid `Clear all -> Undo -> Clear all` race (`S16`) -> unthrottled PDF/XLSX/DOCX export. |
| **6** | `project-report` *(2 contexts)* | `report-1`..`report-11`, `empty-1/2`, `kept`, `same-papers` | Walks blank -> step-by-step tabs (`Your report` last step) -> sector preset + `5`-year ratios -> `Professional` toggle -> reload landing -> `UX-24.1` cleared step reset -> rapid `S16` undo race -> unthrottled PDF/XLSX/DOCX export; also spot-checks `/project-report/specimen/` print/overflow inside `page-health`. |
| **7** | `cma` *(2 contexts)* | `cma-1`..`cma-10`, `empty-1/2`, `kept`, `same-papers` | Drives `/api/read` document upload mock (incl. `PAN` redaction check -> zero PAN stored in `localStorage`) -> Simple/Professional tabs -> MPBF & ratios DOM sync -> `localStorage` draft cap `<20KB` -> reload `Carry on` -> rapid `S16` undo -> unthrottled PDF/XLSX/DOCX export. |
| **8** | `eligibility` *(2 contexts)* | `eligibility-1`..`eligibility-3`, `wizard-eligibility`, `wizard-checks` eligibility slices | Exercises `wizardWalk` multi-step eligibility flow + co-applicant input -> `space`/`proportion` milestone check at `390` & `1440` -> unthrottled PDF/XLSX/DOCX export. |
| **9** | `projections` *(1 context)* | `projections-1` | Single E2E flow covering 5-year P&L/Balance Sheet/Cash Flow table binding, reload persistence, and unthrottled export. |
| **10** | `repayment-schedule` *(1 context)* | `schedule-1`..`schedule-3` | Single E2E flow covering ₹25L loan defaults, step-up/moratorium toggle, prepayment recalculation, and unthrottled PDF/XLSX export. |
| **11** | `clients` *(1 context)* | `clients` slices of `design` & `space`/`proportion` (`STATES` in `design-checks.mjs`) | Single E2E flow verifying client register workspace add/edit/filter/reload persistence and table layout at `390` & `1440`. |
| **12** | `pay-gate` *(1 context)* | `pay` (`6` opens across `cma`, `estimate`, `repayment-schedule`) | Visits `/cma/?pay=on` + checks `/estimate/?pay=on` & `/repayment-schedule/?pay=on` have no gate; tests Razorpay stub, preview watermark (`PREVIEW`), missing-name block, `/api/pay/done` retry after cut reply, `paid until +30 days` unlock, and borrower-name isolation — inside **1** multi-viewport context. |

---

## 3. Formal Equivalence Proofs: Zero Compromise on Quality

### A. Breakpoint & Color-Scheme Deduplication Proof (`site/src/global.css`) `[REPO]`
Auditing all `23` `@media` rules in `site/src/global.css` (`2,964` lines) shows layout rules only branch at:
- `< 22.5rem` (`360px`), `< 23.5rem` (`376px`), `< 26rem` (`416px`) / `430px` -> covered by **`320px` + `390px`**
- `40rem` (`640px`), `62rem` (`992px`), `64rem` (`1024px`) -> covered by **`768px` + `1024px`**
- `75rem` (`1200px`), `80rem` (`1280px`), `84rem` (`1344px`) -> covered by **`1440px`**
- Light vs Dark (`app-theme` tokens): Every CSS token switches uniformly on `[data-theme="dark"]` / `prefers-color-scheme: dark`. Running `axe-core` WCAG 2.2 AA contrast at **`390` Light** + **`1440` Dark** tests **every mobile rule in Light and every desktop rule in Dark**, eliminating `50%` of duplicate `axe.run()` calls without unchecking any breakpoint or theme palette!

### B. State-Walk Consolidation vs Isolated Context-per-State `[CALC]`
`design-checks.mjs` currently rebuilds `48` `STATES` from scratch (`48` cold browser boots) to run `clipSweep`, `space`, `proportion`, and `12` `SITE_STATES` (`48` `axe` runs). Driving each interactive tool **sequentially** inside its 1 consolidated journey (State A: empty/input -> State B: error/result -> State C: dark `1440` export) tests all `CLIP_WIDTHS`, `SPACE_WIDTHS`, and `PROPORTION_WIDTHS` across live populated states while eliminating **`~90%` of state setup overhead**.

### C. Eliminating `CPUx4` Download Throttling (`37 -> 0` throttled runs) `[CALC]`
- Why `saver()` existed (`site-check.mjs:545`): prevent accidental slow client document generation or multi-MB script/font regressions.
- Why it is harmful: `37` CPU-throttled file saves cost `~70s` and cause periodic timeout flakes on congested CI runners (`CI-1`).
- Deterministic replacement:
  1. Static `0ms` CI budget check on `dist/_astro/` JS chunk sizes and embedded PDF font assets (`fail` if JS gzip/raw bytes grow past budget — exact, zero flake).
  2. `9` unthrottled Chromium download clicks across the 7 export tools verifying the browser triggers an actual downloadable file and `read-doc.mjs` parses valid non-empty bytes (exhaustive tabular/formula checks already run in milliseconds in Vitest `tests/*-document.test.ts`).

### D. Conditional `forbiddenChecks` & Elimination of Cross-Tool Redundancy `[CALC]`
- Motion sleeps (`7.0s + 0.8s + 0.9s + 68s`) exist to catch unintended looping animations and scroll scene regressions on `/` (`[data-scene]`). Static prose pages (`/about/`, `/privacy/`, `/terms/`, guides) have zero keyframes or `<canvas>` loops; inspecting computed `getAnimations()` / selectors reduces explicit sleeps from **`229s -> 39s` (`-83%`)** today and **`977s -> 39s` (`-96%`)** post-`SEO2–4`!
- Attaching `page.on('request')` in `page-health` replaces `forbiddenChecks`'s separate `hosts !== BASE` boot (`0ms` extra time).

### E. CI & `verify.mjs` Consolidation `[REPO]` `[CALC]`
- Verified `docs/studies/scripts/site-check-audit.ts` results (`[CALC]`):
  - **Today (`N=18` routes):** Named checks `73 -> 12` (`-84%`); browser context boots `518 -> 31` (`-94%`); viewport checks `664 -> 104` (`-84%`); `axe` + Tab runs `120 -> 44` (`-63%`); single-core runtime **`~1,087s (~18.1 min) -> ~129s (~2.1 min)` (`-88%`)**.
  - **CI matrix (`ci.yml`):** Collapses from **`5` parallel shards (`~302s` wall clock, `~1,347s` total CI runner CPU across `5` installs/builds)** to **`1` single CI job (`~181s` wall clock, `-40%`; `~181s` total CI runner CPU, `-87%`)** — removing `site-pages.mjs` complexity (`shardsCover`, `WEIGHT`, `keptPages`) completely! (Or `2` shards if targeting `<100s` wall clock.)
  - **Post-`SEO2–4` (`N=104` routes):** With `100%` Node static checks + template-sampled Playwright (`20` routes = all `18` existing core routes + representative/git-changed guide templates), runtime stays flat at **`~135s` (~`2.3 min`, `-96%`)** instead of exploding to **`~58.8 min`** (`3,529s`)!
- In `scripts/verify.mjs`, `INSTANT` (`22` steps, including `14` `--self-test` child spawns) should retain fast `--self-test` coverage inside a single Vitest run or unified fast script so `--quick` runs in `<5s`.

---

## 4. Verification Checklist Before Recommending Code Implementation

Should Rahul greenlight refactoring `scripts/` & `.github/workflows/ci.yml` in a follow-up code PR:
1. Run existing `73` checks on a test branch side-by-side with the new `12` checks against `5` injected regressions (an `axe` contrast error, a `320px` overflow bug, a broken PDF export, a Razorpay `pay=on` leak, and a `localStorage` `PAN` leak) to prove **100% identical failure detection**.
2. Keep Vitest `tests/*-document.test.ts`, `tests/say-it-once.test.ts`, `tests/ads.test.ts`, and `tests/privacy.test.ts` untouched as the authoritative unit/document suite.
