# Credit Report Fetching & Deterministic Repayment-History Excel Module: Feasibility Study

**Prepared for:** Rahul (Project FinSight / Arthaganit)
**Date:** 12 December 2026
**Scope:** Study only — nothing on the site, worker, or engine is modified.
**Evidence key:** Every fact is marked **[READ]** (read directly from primary page/PDF/OpenAPI doc), **[SEARCH]** (search summary where a site gated bot access), **[REPO]** (verified inside `Finance_tools`), or **[CALC]** (computed in `docs/studies/scripts/cibil-excel-model.ts` and verified two independent ways).

---

## Executive Verdict (In Plain Words)

The user ask splits cleanly into **two separate feasibility questions**: *(A) Programmatically fetching CIBIL reports from TransUnion CIBIL / CICs*, and *(B) Deterministically parsing them (zero AI) into Excel workbooks for repayment-history analysis*. The answer to *(A)* is **NO-GO**, while the answer to *(B)* is a strong **GO**:

1. **Do NOT build backend live CIBIL fetching right now (Options 2 & 3 = NO-GO):**
   - **CICRA Statutory Gate (`[READ]` [RBI CIC Directions, 2025](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12926), updated July 01, 2026):** Becoming a **Specified User (SU)** (`para. 14(3)`) is restricted to **Indian-incorporated companies** with **₹2 crore+ audited net worth**, diluted ownership (`≤ 26%` promoter group), **3+ years** processing CI data, **half-yearly CISA IS audits**, and **India-only storage** — disqualifying Rahul's sole proprietorship (`D-BIZ-48` `[REPO]`).
   - **Third-Party Consent Gate (`para. 24`) is still too heavy for a bootstrapped tool:** Even acting as an individual's consent-based agent triggers CIC financial/governance due diligence, **annual CISA IS audits** (`~₹1.5 lakh+/yr` `[SEARCH]`) submitted to the CIC Board and RBI, 6-month purge mandates, and strict **India-only processing/storage (`para. 24(2)(vi)`)** — which **Cloudflare D1/R2 cannot satisfy** (`[REPO]` earlier study).
   - **No AA, ULI, or TSP Bypass (`[READ]`):** Aggregators like **Surepass** (*"does not provide credit reports... only technical API integration support"*) and **Decentro** (`error_unauthorized_provider`) enforce your own bureau/member authorization. **Account Aggregators (`Sahamati` / `ReBIT`) do NOT cover Credit Bureaus** and admit only RBI/SEBI/IRDAI/PFRDA-regulated FIUs; **ULI** admits only Regulated Entities. Screen-scraping `myCIBIL` violates Terms of Use, CAPTCHA/OTP gates, and IT Act s. 43/66.
   - **Repo Privacy Clash (`[REPO]`):** Fetching CIBIL APIs forces collecting **PAN, DOB, and mobile**, directly breaking `site/src/privacy.ts`'s *"No tool asks for a PAN..."* pledge and `D-BIZ-47`.
   - **Financial drag (`[CALC]`):** Consent-fetch Option 2 takes `₹2,63,588` upfront + `₹2,70,212/yr` fixed audit/infra (`202–357` break-even users) and **loses `-₹2,69,751` over 3 years** in the Conservative case.

2. **DO build an On-Device Deterministic Bureau PDF -> Repayment-History Excel Analyser (Option 1 = GO, upgrading `ELIG4` after pre-launch `SUBS8` & `SEO2–4`):**
   - **Borrowers already hold legal PDF access (`[READ]` RBI `para. 21(7)`):** Every CIC must provide **1 Free Full Credit Report (FFCR) per calendar year** matching the most detailed CI version, alongside paid `myCIBIL` / bank Member CIR PDFs.
   - **Why zero-AI deterministic parsing succeeds here (unlike 50+ bank statements):** India has only **4 bureaus** — targeting **TransUnion CIBIL Consumer CIR (`myCIBIL` / `FFCR`) + Member CIR** means maintaining **2 core PDF templates**, not 50 banks. Extending FinSight's existing **`pdfjs-dist`** coordinate reader (`site/src/cma/pdf-lines.ts` `[REPO]`) and **`xlsx.ts`** stored-zip Excel builder (`site/src/doc/xlsx.ts` `[REPO]`) turns uploaded electronic PDFs into a **5-sheet repayment analysis `.xlsx`** completely inside the browser:
     - **0 bytes uploaded**, **0 PAN stored**, **0 AI/API per-report cost**, **0 CISA audits**, full `D-BIZ-47` & `privacy.ts` compliance.
     - Fail-closed geometry + invariant checks guarantee **no silent corruption**: scanned PDFs are refused on-device (`looksScanned`), and unrecognised/ambiguous blocks quarantine onto a `5_QA_Audit_Trace` tab with `Page / Line` provenance.
   - **Superior Unit Economics (`[CALC]`):** Builds in **5 rows (`1S / 3M / 1L`, `10` founder hrs, `₹16,364` cash outlay)**, runs on **`25.4 hrs/yr` + `₹7,740/yr` upkeep**, breaks even at **7–13 users**, pays back in **0.2–1.9 months**, and projects **₹9.27 lakh (Conservative) to ₹37.93 lakh (Base) 3-year net cash** (`₹11,308/hr` to `₹46,258/hr` on founder time).

---

## 1. Regulatory & Fetching Analysis: Why Automated CIBIL Retrieval Fails for FinSight

Under the **Credit Information Companies (Regulation) Act, 2005 (CICRA)**, **CIC Rules/Regulations, 2006**, and the consolidated **[RBI (Credit Information Companies) Directions, 2025](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12926) (updated 01 Jul 2026)** (`[READ]`), only four RBI-licensed CICs operate in India (**TransUnion CIBIL, Experian, Equifax, CRIF High Mark**). Every programmatic fetch route hits a hard legal, technical, or capital gate:

| Fetch Pathway | Governing Law / Gate (`[READ]` / `[SEARCH]`) | Concrete Requirements & Cost | Verdict for FinSight |
|---|---|---|---|
| **1. Direct Specified User (`para. 14(3)–(4)`)** | CICRA s. 2(1)(l), CIC Reg. 3(j), RBI CIC Directions `para. 14(3)` (`[READ]`) | Indian-incorporated company (not sole prop); **₹2 Cr+ audited net worth**; **promoter equity `≤ 26%`**, non-promoter `≤ 10%`; **3+ yrs experience**; **half-yearly CISA IS audit**; India-only hosting; 6-mo deletion. | **Disqualified** (`D-BIZ-48` sole proprietorship). |
| **2. Consent-Based Third-Party Agent (`para. 24`)** | RBI CIC Directions `para. 24(1)–(4)` (`[READ]`) | CIC governance/financial due diligence; permanent verifiable electronic consent; **annual CISA IS audit (`~₹1.5L/yr`)** filed with CIC & RBI; **India-only processing/storage (`para. 24(2)(vi)`)**; zero resale (`s. 17(4)`). | **Capital-destructive (`-₹2.7L` 3Y Cons)**; breaks Cloudflare hosting & `privacy.ts`. |
| **3. TSP Aggregators (`Decentro`, `Surepass`, `Sandbox`)** | `[READ]` `surepass_cibil.html`, `decentro_api.md`, `sandbox_pricing.html` | Aggregators expose JSON/PDF pipes *only for authorized/contracted companies* (`error_unauthorized_provider`); `Surepass` states *"does not provide credit reports"*; `Sandbox` lists no bureau pulls. | **Not a license bypass.** |
| **4. Account Aggregator / ULI** | `[READ]` `sahamati_fip.html`, `sahamati_eco.html`, `rbihub.in` | AA allows only **RBI/SEBI/IRDAI/PFRDA-regulated FIUs**, and **CICs are not AA FIPs** (AA covers Bank Deposits, GSTR, Equities, Insurance, NPS). ULI is **Regulated Entities only**. | **Ineligible.** |
| **5. Headless Scraping (`myCIBIL`)** | Cloudflare bot gate (`[READ]`), IT Act s. 43/66, CIBIL ToU (`[SEARCH]`) | Circumvents OTP/CAPTCHA authentication and contractual ToU; breaks whenever portal markup changes. | **Unlawful & brittle — Never build.** |
| **6. User Self-Download (`FFCR`) -> Browser Upload** | RBI CIC Directions `para. 21(7)` (`[READ]`), `D-BIZ-47` (`[REPO]`) | Every consumer gets **1 Free Full Credit Report/yr** matching lender detail (`para. 21(7)(i)`), plus paid `myCIBIL`/bank Member PDFs. Processed 100% in-browser. | **Recommended (Zero legal friction).** |

### Legal & Privacy Clashes Inside FinSight (`[REPO]`)
- **Weekly Data Updates (`[READ]` RBI `para. 15(1)`):** Credit institutions now submit incremental updates **4 times a month (9th, 16th, 23rd, month-end)** within 4 calendar days. Every exported workbook must prominently display the report's `Generation Date` and per-account `Date Reported` so stale reports are never misread as live.
- **No-PAN Rule (`site/src/privacy.ts` & `D-BIZ-47`):** Live API fetching (`decentro_api.md` `[READ]`) mandates `document_type: "PAN"` and PII transmission. On-device PDF parsing keeps FinSight's *"No tool asks for a PAN..."* commitment and `D-BIZ-47` (*"credit report read on the device... name, PAN and account numbers masked, file never stored"*) 100% intact.

---

## 2. Deterministic PDF Parsing & Zero-AI Credit Analysis Design

### 2.1 Can Pure Deterministic Code Parse CIBIL PDFs Reliably Without AI?
**Yes — for electronic (text-layer) CIBIL PDFs**, *if* built on coordinate geometry and fail-closed verification:
- **Why bureaus differ from bank statements:** Unlike **50+ domestic bank statement templates** (`parsify.html` `[READ]`), TransUnion CIBIL digital CIR PDFs fall into **two dominant Consumer/Member layouts** plus Commercial CCR.
- **Why naive text regex fails (`[SEARCH]`):** Flattening PDF text loses columns, causing `Sanctioned Amount`, `Current Balance`, `Overdue`, and wrapped `000`/`STD`/`XXX` tokens to collide.
- **The Deterministic Solution (Reusing `Finance_tools` Stack `[REPO]`):**
  1. **Browser PDF Unlock & Coordinate Clustering:** `site/src/cma/pdf-lines.ts` already runs **`pdfjs-dist`** client-side extracting `(x, y, w, str)`. Extend it to accept `password` locally (consumer `myCIBIL` standard: first 4 lowercase letters of name + birth `YYYY` `[SEARCH]`), run `looksScanned()` to **reject image-only scans cleanly** (never guess with noisy WASM OCR on 8pt `000`/`030`/`XXX` grids), and group items into geometric rows & column bands.
  2. **Versioned Template Fingerprints + Fail-Closed Quarantine:** Detect exact CIBIL template version (`Consumer-CIR`, `Member-CIR`, `Commercial-CCR`, or `Unknown`). Any tradeline failing field bounds or token alignment is quarantined onto `5_QA_Audit_Trace` with exact `Page / Line` provenance (`D-UX-44` style). Zero silent mis-parsing.
  3. **Calendar-Normalized 36-Month DPD Alignment:** Anchor each tradeline's 36-month payment array at its own `Date Reported` (`YYYY-MM`), mapping every account onto shared `MMM-YY` columns so closed loans (`Aug-2024`) never misalign with active loans (`Dec-2026`). Parse strictly against finite DPD/Asset codes: `000`/`STD` (Clean), `001–030`/`SMA` (`SMA-0`), `031–060` (`SMA-1`), `061–090` (`SMA-2`), `091+`/`SUB`/`DBT`/`LSS` (`NPA`), and `XXX` (`Not Reported` — never coerced to `000`).

### 2.2 Repayment History Analytics Computed Deterministically (Zero AI)
1. **Exposure & Debt Split:** Active vs Closed accounts; Secured vs Unsecured balances; Revolving Utilization % (`Balance / Credit Limit` on Credit Cards/OD/CC, flagging `>30%`, `>75%`, `>100%` overlimit); Individual (`Obligated`) vs Joint/Guarantor (`Contingent`).
2. **Delinquency Depth & Recency Matrix:** Exact `1+`, `30+`, `60+`, `90+` counts across rolling `0–3M`, `4–6M`, `7–12M`, `13–24M`, `25–36M` buckets; `Max DPD Ever`; `Months Since Last Delinquency`; `Current Clean Streak`.
3. **Adverse Status Flags:** `Written-Off (Total / Principal)`, `Settled` / `Post Write-Off Settled`, `Restructured`, `Suit Filed / Wilful Default`, plus `XXX` reporting-gap alerts.
4. **Enquiry Velocity:** Rolling `30D`, `90D`, `180D`, `365D` counts split by Unsecured vs Secured purpose.
5. **EMI & FOIR Bridge (`ELIG4` / `engine/loan.ts` `[REPO]`):** Sums confirmed active EMIs, quarantines Joint/Guarantor & blank-EMI tradelines (`CLAUDE.md` rule 14: never invent missing EMIs/rates), and exports directly into `/eligibility/` and `/dscr/`.

### 2.3 Pure-TS Multi-Sheet `.xlsx` Output (`site/src/doc/xlsx.ts` `[REPO]`)
FinSight **already owns** a zero-dependency pure-TypeScript Excel generator (`site/src/doc/xlsx.ts` + `zip.ts` + `chart.ts`) supporting multi-sheet workbooks, Indian lakh/crore formatting (`##,##,##0`), frozen header panes (`freeze`), A4 print fitting, and embedded charts:
- **5 Workbook Tabs:** `1_Summary_Flags`, `2_Account_Master`, `3_DPD_Calendar_36M`, `4_Enquiries`, `5_QA_Audit_Trace`.
- **Note on `D-DOC-21` (`[REPO]`):** `xlsx.ts` currently writes raw numeric values without Excel formulas (`D-DOC-21`). Allowing optional live `SUM`/`COUNTIF`/`FOIR` formulas on `1_Summary_Flags` & `2_Account_Master` lets DSAs/underwriters toggle individual EMIs cleanly offline and is a ~60-line addition if Rahul approves a scope-specific exception.

---

## 3. Rivals, Pricing & Trademark Fit

| Competitor (`[READ]`) | Product & Parsing Method | Verified Pricing | Gap FinSight Exploits |
|---|---|---|---|
| **Precisa** (`precisa.in`) | AI Credit Bureau Analyser (3 DPD windows `0–6m`, `7–12m`, prior; EMI-vs-bank gap; Excel/CAM) | Free 7d trial (3 files); `₹100/bank a/c`; `₹14,000/yr` (200 bank a/cs); **Credit Bureau Analysis gated to Custom enterprise (`[READ]`)** | No affordable self-serve bureau-to-Excel tier for solo DSAs, CAs, or applicants. |
| **StatementIQ** (`statementiq.in`) | AI Statement + CIBIL PDF + GST/ITR -> `Applicant 360` Excel/PDF CAM | `₹0` web preview (1st file); **`₹99` single export**; `₹249–₹499/mo`; **B2B `₹4,999/mo` Basic; `₹14,999/mo` Pro (CIBIL merge view)**; files kept 7–30 days on server | Uploads raw files to cloud servers and locks CIBIL cross-checks at `₹14,999/mo`. |
| **ScoreMe / FinBox / Parsify** (`[READ]`) | Enterprise AI BRE / Institutional Credit Analyzers / Tally bank converter (`60-min` purge) | Enterprise custom quotes (`FinBox $40M Series B`, `ScoreMe 200+ FIs`) | Institutional procurement only, not client-side privacy-first MSME/DSA tools. |

- **FinSight's Differentiation:** `0 bytes uploaded` + `0 AI guessing` + `Page/Line QA audit` + native `/eligibility/` (`ELIG4`) integration + `₹99–₹249` single clean workbook / `₹2,400–₹4,999/yr` DSA/CA bundles.
- **Trademark Guardrail (`docs/TRADEMARKS.md` `[REPO]`):** Per rules 1, 5, 7, 10, never put `"CIBIL"` in the URL slug, page `<title>`, or search ads. Use `/credit-report-to-excel/` and `"Credit Report Repayment Analyser (supports CIBIL PDF format)"` with the plain-text trademark notice.

---

## 4. Cost, Time, Compliance & 3-Year ROI (`[CALC]`)

Computed in strict TypeScript (`docs/studies/scripts/cibil-excel-model.ts`) using **FinSight's empirical 33-session averages** from `docs/BUDGETS.md` (`S: 95.9 steps / $8`, `M: 128.7 steps / $14`, `L: 191.3 steps / $24`), `USD 1 = ₹86`, Razorpay `2.36%`, and independently cross-checked two ways:

### 4.1 Build & Annual Upkeep Comparison

| Metric | Option 1: On-Device Deterministic PDF -> Excel *(Recommended)* | Option 2: Consent Live Fetch (`para. 24`) + Mumbai Cloud + CISA | Option 3: B2B BYO-API Multi-Bureau SaaS (TUEF/XML/JSON/PDF) |
|---|---|---|---|
| **Build scope (`S / M / L`)** | **5 rows** (`1S, 3M, 1L`) | **10 rows** (`2S, 5M, 3L`) | **15 rows** (`2S, 7M, 6L`) |
| **AI steps & founder build hrs** | ~673 steps (`3.0` AI hrs) · **10 founder hrs** | ~1,409 steps (`6.2` AI hrs) · **25 founder hrs** | ~2,241 steps (`9.9` AI hrs) · **45 founder hrs** |
| **Build cash outlay** *(tokens + legal/audit)* | **₹16,364** (`$74` tokens + `₹10k` legal notice) | **₹2,63,588** (`$158` + `₹2.5L` `para. 24`/CISA prep) | **₹2,22,188** (`$258` + `₹2.0L` VAPT/B2B MSA) |
| **Annual upkeep time** | **25.4 hrs/yr** (`24h` founder, 2–3 template updates) | **123.4 hrs/yr** (`120h` founder, CISA/API/OTP) | **245.3 hrs/yr** (`240h` founder, NBFC/TUEF/VAPT) |
| **Annual fixed infra & mandatory audits** | **₹7,740/yr** (`₹5,160` CF + `₹2,580` tokens) | **₹2,70,212/yr** (`₹1.5L` CISA + `₹60k` TSP + `₹48k` Mumbai + `CF` + tokens) | **₹1,86,168/yr** (`₹90k` Mumbai + `₹80k` VAPT + `CF` + tokens) |
| **Bureau pull variable cost / user / yr** | **₹0** (user supplies FFCR/myCIBIL PDF) | **₹115/yr** (~2.5 pulls @ ₹45 + ₹3 PAN check) | **₹20/yr** (trial/support compute; lender pays bureau) |

### 4.2 Three-Year Financial Projections (`[CALC]`)

| Scenario | Metric | Option 1 *(Recommended)* | Option 2 *(Live Consent Fetch)* | Option 3 *(B2B BYO-API)* |
|---|---|---|---|---|
| **Conservative** *(Y1→Y3 users: Opt 1 `180→900`; Opt 2 `140→600`; Opt 3 `6→24` B2B)* | ARPU (ex-GST) · Break-even · Payback | ₹650 · **13u** · **1.9 mo** | ₹900 · **357u** · **>36 mo** | ₹24,000 · **8u** · **28.1 mo** |
| | Year 1 Revenue / EBITDA | ₹1,17,000 / ₹1,06,002 | ₹1,26,000 / `-₹1,63,961` | ₹1,44,000 / `-₹46,298` |
| | 3Y Revenue / **Net Cash After Build** | ₹9,94,500 / **₹9,27,221** | ₹9,54,000 / **`-₹2,69,751`** | ₹10,56,000 / **₹2,45,021** |
| | **3Y Return / Founder Hour** | **₹11,308/hr** (82 hrs) | **`-₹701/hr`** (385 hrs) | **₹320/hr** (765 hrs) |
| **Base** *(Y1→Y3 users: Opt 1 `450→2,500`; Opt 2 `300→1,500`; Opt 3 `12→50`)* | ARPU (ex-GST) · Break-even · Payback | ₹950 · **9u** · **0.5 mo** | ₹1,200 · **258u** · **17.1 mo** | ₹36,000 · **6u** · **11.4 mo** |
| | Year 1 Revenue / EBITDA | ₹4,27,500 / ₹4,07,855 | ₹3,60,000 / ₹44,963 | ₹4,32,000 / ₹2,33,562 |
| | 3Y Revenue / **Net Cash After Build** | ₹39,42,500 / **₹37,93,125** | ₹30,60,000 / **₹16,04,761** | ₹32,40,000 / **₹23,67,280** |
| | **3Y Return / Founder Hour** | **₹46,258/hr** (82 hrs) | **₹4,168/hr** (385 hrs) | **₹3,094/hr** (765 hrs) |
| **Optimistic** *(Y1→Y3 users: Opt 1 `950→5,200`; Opt 2 `650→3,400`; Opt 3 `22→95`)* | ARPU (ex-GST) · Break-even · Payback | ₹1,250 · **7u** · **0.2 mo** | ₹1,500 · **202u** · **5.3 mo** | ₹48,000 · **4u** · **3.2 mo** |
| | 3Y Revenue / **Net Cash After Build** | ₹1,09,37,500 / **₹1,05,93,329** | ₹86,25,000 / **₹66,43,587** | ₹81,12,000 / **₹71,02,025** |
| | **3Y Return / Founder Hour** | **₹1,29,187/hr** (82 hrs) | **₹17,256/hr** (385 hrs) | **₹9,284/hr** (765 hrs) |

---

## 5. Recommended Sequence for Rahul

1. **Finish the locked pre-launch queue first (`D-BIZ-52` `[REPO]`):** Complete `CONV2–3`, `PROVE1–4`, `SUBS8` (Razorpay checkout), and `SEO2–4`.
2. **Build Option 1 (5 rows, `₹16,364` cash outlay) right beside / replacing the AI credit-report piece of `ELIG4` (`docs/rows/ELIG2.md`):**
   - **Ship `/credit-report-to-excel/`** (`TRADEMARKS.md`-clean URL): client-side `pdfjs-dist` password unlock + `(x, y)` coordinate parser for `Consumer CIR / myCIBIL / FFCR` & `Member CIR` PDFs -> calendar-aligned `36M DPD` heatmap + 5-sheet `.xlsx` via `site/src/doc/xlsx.ts` -> one-click push of confirmed active EMIs into `/eligibility/`.
   - Give away the **Summary & `QA Audit` web preview free** (matching `price.json`'s watermarked-preview model) and charge `₹99–₹249` per clean 5-sheet `.xlsx` or bundle inside `SUBS10` DSA/CA firm seats.
3. **Add `Commercial CCR` + `Experian / CRIF / Equifax` PDF templates** only as DSAs request them (~`1 M` session per bureau template).
4. **Only consider Option 3 (B2B BYO-API TUEF/XML/JSON)** if NBFCs/large DSAs using Option 1 ask to upload bulk API payloads — and never hold FinSight's own Specified User or CISA-audited live-fetch credential unless the company incorporates and funds `₹2 Cr+` capital (`para. 14(3)`).

---

## 6. Research Artifacts & Verification Script

- `docs/studies/research_notes/CIBIL fetch and deterministic Excel analysis/cicra_law_and_cibil_access.md`
- `docs/studies/research_notes/CIBIL fetch and deterministic Excel analysis/bureau_apis_aa_and_tsp_aggregators.md`
- `docs/studies/research_notes/CIBIL fetch and deterministic Excel analysis/deterministic_pdf_parser_and_excel_design.md`
- `docs/studies/research_notes/CIBIL fetch and deterministic Excel analysis/rivals_market_and_privacy_fit.md`
- `docs/studies/scripts/cibil-excel-model.ts`
