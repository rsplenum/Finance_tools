# Studies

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
