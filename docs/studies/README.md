# Studies

## Site check reduction analysis (13-12-2026, updated post-`CHK5`)

A study only: nothing on the site, worker, engine, tests, or CI scripts is changed. Rahul's asks: (1) critically analyse the site checks and reduce them to the absolute minimum without compromising quality; (2) after `CHK5` (`dc0bd732`, `D-TECH-141`) cut UI/UX checks and replaced `site-check.mjs` with `scripts/smoke.mjs`, re-audit the entire suite, critically evaluate cutting the UI/UX checks, and specify the minimum checks to restore for quality and performance.

### Outcome (in one paragraph)
**Rahul was right to cut `~90%` of the old checks, but `CHK5` left `7` critical non-taste blind spots — all fixable while making CI `38%` faster (`285s -> 177s`).** `CHK5` deleted `75` files (`10,069` lines, `16` Vitest suites) and shrank CI from `8` jobs (`442s` wall, `2,120s` runner CPU in `run 49013835126`) to `1` job (`285s` wall, `278s` runner CPU in `run 49019376297`; `scripts/smoke.mjs` opens `17` pages in `16s`). Cutting UI/taste policing (`proportion`, `space`, copy rules, `44px` AAA, `questionsCheck`, `37` `CPUx4` throttled exports, `7s/68s` sleeps, and `5` shards) is sound while UI evolves. However, `CHK5` dropped **7 non-taste safeguards**: built-HTML AdSense policy enforcement (`checkBuiltAds` is now orphaned dead code), browser `?pay=on` Razorpay/preview checks (`PAY1`), live Chromium PDF/XLSX/DOCX export clicks (`Downloads.tsx`), runtime `localStorage` `PAN`/cap/`Carry on` verification, `/404.html` & `/clients/` + `example-load` result assertions, `tests/no-disclaimers.test.ts` (`D-UX-439`), and zero-sleep `390px` horizontal overflow + minimal WCAG 2.2 AA (`axe-core` label/contrast) checks. Meanwhile, `npm test` (`180s` = `68%` of CI, `35%` of CPU concentrated in `4` files out of `157`) is now the real bottleneck. Restoring `site-static` (`~0.4s`), upgrading `smoke.mjs` (`16s -> ~26s`, capped at `20` templates post-`SEO2–4`), adding `2` small flows (`pay-gate`, `storage-and-privacy`, `~8s`), restoring `no-disclaimers`, and trimming the top-4 Vitest heavyweights (`180s -> 75s`) yields **zero blind spots in `177s` CI wall clock (`180s` at `N=104`)**.

### Deliverables
- Final report (Markdown): [`reports/Site check reduction analysis.md`](./reports/Site%20check%20reduction%20analysis.md)
- Final report (standalone HTML, light/dark + print-ready): [`reports/Site check reduction analysis.html`](./reports/Site%20check%20reduction%20analysis.html)
- Due diligence and what was built (CHECKS3, 12-12-2026): [`reports/Site check reduction - due diligence.md`](./reports/Site%20check%20reduction%20-%20due%20diligence.md)
- Inventory & irreducible reduction model (pure TypeScript, verified two ways): [`scripts/site-check-audit.ts`](./scripts/site-check-audit.ts) — run with `node docs/studies/scripts/site-check-audit.ts`

### Research Notes (tagged `[READ]`, `[REPO]`, or `[CALC]`)
- `research_notes/Site check reduction/check_inventory_and_overlap.md`: post-`CHK5` inventory (`smoke.mjs`, `verify.mjs`, `34` scripts, `157` Vitest suites), CI telemetry (`49013835126` vs `49019376297`), Vitest profiling (`1,125s` thread time), and forensic audit of `7` non-taste blind spots.
- `research_notes/Site check reduction/irreducible_minimum_architecture.md`: critical evaluation of `CHK5` (`D-TECH-141`), what stays cut, and the restored minimum architecture (`site-static` + upgraded `smoke.mjs` + `pay-gate`/`storage-and-privacy` + top-4 Vitest speedup -> `177s` CI).

---

## Credit report fetching & deterministic repayment-history Excel module (12-12-2026)

A study only: nothing on the site, worker, or engine is changed. Rahul's ask: the feasibility of creating a module for fetching CIBIL reports and turning them into Excel files for an applicant's credit repayment history analysis using deterministic code, not AI.

### Outcome (in one paragraph)
**NO-GO** on automated backend CIBIL fetching (Options 2 & 3). Becoming a **Specified User** under **RBI CIC Directions, 2025 (`para. 14(3)`, updated 01 Jul 2026)** requires an Indian-incorporated company with `₹2 crore+` net worth, `≤ 26%` promoter shareholding, 3+ years experience, half-yearly **CISA** IS audits, and India-only hosting (impossible for a sole proprietorship per `D-BIZ-48` and unsupported on Cloudflare D1/R2); even consent-based third-party retrieval (`para. 24`) triggers annual CISA audits (`~₹1.5L/yr`), India storage, `357` break-even users, and `-₹2.70L` 3-year Conservative loss, while API aggregators (`Surepass`, `Decentro`) enforce caller authorization (`error_unauthorized_provider`), AA excludes credit bureaus, ULI excludes non-REs, and `PAN` collection breaks `site/src/privacy.ts` and `D-BIZ-47`. **GO (right after `SUBS8` & `SEO2–4`, upgrading `ELIG4`)** on **Option 1: On-Device Deterministic Bureau PDF -> 5-Sheet Repayment-History Excel**, reading borrower-uploaded `FFCR` (`para. 21(7)` free annual full report), `myCIBIL`, or Member CIR PDFs completely in-browser via FinSight's existing `pdfjs-dist` coordinate pipeline (`site/src/cma/pdf-lines.ts`) and `xlsx.ts` workbook generator (`site/src/doc/xlsx.ts`), refusing scanned PDFs and quarantining ambiguous blocks onto a `QA_Audit_Trace` tab. Build takes **5 rows (`₹16,364` outlay, `10` founder hrs)**, upkeep **~25 hrs/yr (`₹7,740/yr`)**, breaking even at **7–13 users** with **₹9.27L–₹37.93L** 3-year net cash (**₹11,308–₹46,258/hr**).

### Deliverables
- Final report (Markdown): [`reports/CIBIL fetch and deterministic Excel analysis.md`](./reports/CIBIL%20fetch%20and%20deterministic%20Excel%20analysis.md)
- Final report (standalone HTML, light/dark + print-ready): [`reports/CIBIL fetch and deterministic Excel analysis.html`](./reports/CIBIL%20fetch%20and%20deterministic%20Excel%20analysis.html)
- Cost, compliance & 3-year return model (pure TypeScript, verified two ways): [`scripts/cibil-excel-model.ts`](./scripts/cibil-excel-model.ts) — run with `node docs/studies/scripts/cibil-excel-model.ts`

### Research Notes (tagged `[READ]`, `[SEARCH]`, `[REPO]`, or `[CALC]`)
- `research_notes/CIBIL fetch and deterministic Excel analysis/cicra_law_and_cibil_access.md`: CICRA 2005, RBI CIC Directions 2025 (`para. 14(3)`, `15(1)`, `21(7)`, `24`), Outsourcing Directions 2025, `privacy.ts`, `D-BIZ-47`, and `TRADEMARKS.md`.
- `research_notes/CIBIL fetch and deterministic Excel analysis/bureau_apis_aa_and_tsp_aggregators.md`: TransUnion CIBIL API gate, Decentro/Surepass/Sandbox audit, Sahamati AA FIP scope, and RBIH ULI restrictions.
- `research_notes/CIBIL fetch and deterministic Excel analysis/deterministic_pdf_parser_and_excel_design.md`: Browser `(x, y)` geometry extraction, password unlock, scanned-PDF refusal, calendar-aligned 36M DPD matrix, invariant checks, and 5-sheet `xlsx.ts` architecture.
- `research_notes/CIBIL fetch and deterministic Excel analysis/rivals_market_and_privacy_fit.md`: Verified pricing/gaps (`Precisa`, `StatementIQ`, `ScoreMe`, `Parsify`, `FinBox`), client-side zero-upload moat, and `ELIG4` / `TRADEMARKS.md` alignment.

---

## MSME bookkeeping module feasibility (begun 06-12-2026, completed 12-12-2026)

A study only: nothing on the site or in the engine is changed. Rahul's ask: the feasibility and the technical, accuracy, legal and accounting study of a bookkeeping and accounting module for MSMEs ("all about accuracy and precision"); the cost in time and tokens to create, maintain and constantly update it; the return to expect; the UI/UX and features compelling enough for users to shift; the sources of accounting standards "from the horse's mouth"; how to market it; and the technical feasibility of turning the website into an Android and iOS app, to pursue only if the upkeep is light.

### Outcome (in one paragraph)
**NO-GO** on a full horizontal GST/TDS bookkeeping module (Option C) or native iOS/Capacitor mobile apps. Free/VC-backed rivals burn heavily (`Vyapar` lost ₹63 Cr on ₹69 Cr revenue in FY25; `Zoho Books` is free under ₹25 lakh), Cloudflare D1/R2 lack India data residency required by Companies Rule 3(5) and IT Rules Rule 46(8), RBI Account Aggregator FIU access is closed to unregulated SaaS, direct GSTN GSP 5.0 access requires ₹50L+ turnover/company/LLP empanelment, and full-books upkeep consumes ~367 founder hours/year + ₹1.06L/year. **GO (after finishing `docs/TODO.md`'s pre-launch queue: `SUBS8` Razorpay + `SEO2–4`)** on **Option B: "Banker's-Eye Book Reader & Monthly Lender Pack"** (or **Option A**: a 4-row Monthly Stock & Drawing-Power Statement first), which reads Tally/Excel/GSTR-2B JSON/bank statements through FinSight's existing deterministic engine for ~₹59k build cash outlay, ~74 hours/yr upkeep, 4–7 users to break even, and ₹11,825–₹46,746/hr 3-year return on founder time. Mobile stays an installable **PWA** (with an optional **Android TWA** only after monthly mobile habit is proven).

### Deliverables
- Final report (Markdown): [`reports/MSME bookkeeping module feasibility.md`](./reports/MSME%20bookkeeping%20module%20feasibility.md)
- Final report (standalone HTML, light/dark + print-ready): [`reports/MSME bookkeeping module feasibility.html`](./reports/MSME%20bookkeeping%20module%20feasibility.html)
- Cost, token, infra, and 3-year return model (pure TypeScript, verified by independent second computation): [`scripts/cost-return-model.ts`](./scripts/cost-return-model.ts) — run with `node docs/studies/scripts/cost-return-model.ts`

### Research Notes (all facts tagged `[READ]`, `[SEARCH]`, `[REPO]`, or `[CALC]`)
- `research_notes/MSME bookkeeping module feasibility/ux_features_switching.md`: what would make an owner or accountant switch (completed 06-12-2026, preserved as authored).
- `research_notes/MSME bookkeeping module feasibility/law_and_accounting_standards.md`: Income-tax Act 2025 (s. 62, 63, 58, 276–277, 37(2)(g)), IT Rules 2026, Companies Act Rule 3(1)/3(5), LLP Act s. 34, CGST Rules 56–57, DPDP Act/Rules 2025, and ICAI's Apr 2024 MSME NCE overhaul + Guidance Note formats with direct primary URLs.
- `research_notes/MSME bookkeeping module feasibility/gst_tds_and_ledger_design.md`: GSTN GSP 5.0 criteria, RBI AA FIU restriction, IT Act 2025 s. 393 TDS changes, Cloudflare D1/R2 limits & residency gap, and double-entry immutable ledger design.
- `research_notes/MSME bookkeeping module feasibility/rivals_marketing_and_returns.md`: verified Dec 2026 rival pricing & RoC financials, zero-burn marketing loops, and unit economics inputs.
- `research_notes/MSME bookkeeping module feasibility/mobile_apps_and_repo_costs.md`: PWA vs Android TWA vs Capacitor vs RN/Flutter, `docs/BUDGETS.md` empirical session velocity (33 rows), and `engine/`/`worker/`/`site/` reuse audit.
