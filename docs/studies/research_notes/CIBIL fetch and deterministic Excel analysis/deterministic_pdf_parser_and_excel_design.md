# Deterministic PDF-to-Excel Parser & Repayment History Engine Architecture (Zero AI)

*Prepared 12-12-2026. Tags: `[READ]` (primary docs/schemas), `[SEARCH]` (layout/GitHub parser findings), `[REPO]` (verified inside `Finance_tools`).*

## 1. Why Deterministic Parsing Succeeds on Bureaus (Unlike 50+ Bank Statements)
General bank-statement converters (`Parsify`, `StatementIQ`) rely heavily on AI/OCR because India has **50+ distinct bank statement PDF layouts** (`[READ]` `parsify.html`). By contrast:
- India has **only 4 RBI-licensed Credit Information Companies**, and Rahul specifically targeted **CIBIL** (`[READ]` `rbi_cic_2025`), whose digital PDFs cluster into **two primary Consumer templates** (`myCIBIL` consumer download / `FFCR`, and `CIBIL Member Standard CIR`) plus **Commercial CCR**.
- FinSight's `site/src/cma/pdf-lines.ts` **already imports `pdfjs-dist` in the browser** and extracts exact PDF text items with geometry: `x: i.transform[4], y: i.transform[5], w: i.width, str: i.str` (`[REPO]`).
- Therefore, deterministic TypeScript parsing can achieve high structural reliability on **native digital PDFs** without spending a single AI token — *if and only if* it uses `(x, y)` coordinate clustering, template fingerprinting, and fail-closed arithmetic invariants.

## 2. Format Matrix & Hard Boundaries

| Input Format | Deterministic Feasibility (No AI) | Password / Compression Notes | Recommendation |
|---|---|---|---|
| **myCIBIL / Consumer FFCR PDF (text PDF)** | **High (95–99%+ on known layout versions)** via `(x, y)` bounding-box clustering (`pdfjs-dist`). Vulnerable to periodic myCIBIL redesigns; requires versioned parser profiles + regression fixtures. | Commonly encrypted: **first 4 letters of name (lowercase) + `YYYY` birth year** (`[SEARCH]`). `pdfjs-dist` accepts `password` natively in browser memory. | **Phase 1 Core Target.** |
| **Member CIR PDF (bank/NBFC print layout)** | **High on standard uniform layouts**; fixed block headers (`Account(s)`, `Enquiries`, `Days Past Due / Asset Classification`), tabular `x`-columns. | Password/unencrypted varies by exporting LOS. | **Phase 1 Secondary Target.** |
| **Scanned / Image-only PDF** | **Low without AI.** Running client-side WASM OCR (`Tesseract`) on dense 8pt `000`/`XXX`/`STD` grids misreads `000` vs `880` or `030` vs `080` too often for financial underwriting precision. | Reuses FinSight's `looksScanned(lines)` guard (`[REPO]` `site/src/cma/pdf-lines.ts` line 26): refuse cleanly and ask for the original electronic PDF. | **Reject deterministically (`[REPO]` pattern).** |
| **Commercial CCR PDF (MSME / Company)** | **Medium-High** — distinct sections (Company Profile, `CIBIL Rank CMR-1..10`, Fund vs Non-Fund limits, Drawing Power, Director DIN links, Guarantee network — `[SEARCH]`). | Different schema from Consumer CIR (`AccountDetails` vs `CreditFacilities`). | **Phase 2 expansion.** |
| **Bureau XML / JSON / TUEF** | **100% deterministic** via Zod/XSD or positional fixed-width slice parser (`HDR`, `NAM`, `ADD`, `IDV`, `TEL`, `ACC`, `INQ` — `[SEARCH]` / `[READ]` `decentro_api.md`). | Rarely accessible to retail/small DSAs directly; standard in B2B NBFC/LOS exports. | **Only for Option 3 (B2B).** |

## 3. Five-Stage Deterministic Parsing & Analytics Pipeline (Pure TypeScript)

### Stage 1 — Local Pre-Flight & Privacy Mask (`engine/cibil/ingest.ts` concept)
1. Decrypt password-protected PDF completely in-browser via `pdfjs-dist`.
2. Run `looksScanned(pages)` — reject image-only PDFs cleanly (`0` silent guesses).
3. Normalize Unicode (`NFKD`, true minus `\u2212`, whitespace) and detect template signature (`Consumer-v1`, `Consumer-v2`, `Member-CIR`, `Commercial-CCR`, or `Unknown`). If `Unknown`, abort cleanly rather than outputting garbled columns.
4. Keep raw PDF bytes in ephemeral browser memory (`D-BIZ-47`, `site/src/privacy.ts`), with default display/export masking option for PAN (`[A-Z]{5}[0-9]{4}[A-Z]`), Aadhaar, Control Number (`ECN`), and account numbers (`XXXXXXXXXXXX1234`).

### Stage 2 — Geometric Block & Table Reconstruction
- Group `pdfjs-dist` text runs by `y`-coordinate tolerance (±2 pt) and sort by `x` into `(x, w, text)` cells so multi-column tables (e.g. `Sanctioned Amount` vs `Current Balance` vs `Overdue Amount` printed side-by-side) **never collapse into ambiguous single strings** (`[SEARCH]` failure mode of naive `extract_text()`).
- Segment pages cleanly into: `Header/Score` -> `Personal/ID/Address` -> `Account Summary` -> `Tradeline Blocks[]` -> `Enquiries[]`.

### Stage 3 — Exact 36-Month DPD Calendar Alignment
A critical bug in naive Excel exports is horizontally lining up Month 1 of Account A (reported `Mar-2026`) alongside Month 1 of Account B (closed/last reported `Aug-2024`)!
- For each tradeline, anchor Column 0 to that tradeline's **`Date Reported`** (`YYYY-MM`) and expand backwards up to **36–48 calendar months** (`MMM-YY` unified calendar axis across all accounts).
- Parse every 3-character token strictly against an explicit finite enum (`[SEARCH]` / `[READ]` `decentro_api.md`):
  - `000`, `STD` -> **0 DPD (Clean / Standard)**
  - `001`–`030`, `SMA` / `SM0` -> **SMA-0 (1–30 DPD warning)**
  - `031`–`060`, `SM1` -> **SMA-1 (31–60 DPD stress)**
  - `061`–`090`, `SM2` -> **SMA-2 (61–90 DPD pre-NPA)**
  - `091`–`999`, `SUB`, `DBT`, `LSS` -> **NPA / Critical** (`SUB` Sub-Standard, `DBT` Doubtful, `LSS` Loss)
  - `XXX`, `*`, blank -> **Not Reported** (tracked separately, *never* silently coerced to `000`!)

### Stage 4 — Deterministic Repayment History Analytics (Integer Paise)
1. **Exposure & Debt Structure:** Total Active vs Closed count; Secured vs Unsecured balances; Revolving utilization (`Balance / Credit Limit` on Credit Cards & Cash Credit/OD, flagging `>30%`, `>75%`, `>100%` overlimit); Own (`Individual`) vs Contingent (`Joint` / `Guarantor`).
2. **Delinquency Depth & Recency:** Exact count of `1+`, `30+`, `60+`, `90+` instances over rolling **`0–3M`, `4–6M`, `7–12M`, `13–24M`, `25–36M`** windows; `Max DPD Ever`; `Months Since Last Delinquency`; `Clean Streak (months)`.
3. **Adverse Legal/Status Flags:** `Written-Off Amount (Total / Principal)`, `Settled` / `Post Write-Off Settled`, `Restructured`, `Suit Filed / Wilful Default`, `DPD Reporting Gaps (XXX > 3 months)`.
4. **Enquiry Velocity:** Rolling `30D`, `90D`, `180D`, `365D` counts, split by Secured vs Unsecured purpose (`Consumer/Personal/Credit Card` vs `Home/Auto/Business`).
5. **EMI & Obligated FOIR Reconciliation (`ELIG4` link + `engine/loan.ts`):**
   - Sums confirmed monthly EMIs across active `Individual` accounts; quarantines `Joint` / `Guarantor` and `Missing EMI` accounts (`ELIG2.md` rule: never guess blank interest rates or blank EMIs — mark *"Ask borrower / verify bank debit"* per `CLAUDE.md` rule 14!).
   - Flags `Overdue > Balance` or `Balance > Sanctioned` anomalies (`ELIG2.md` `checkLoan`).

### Stage 5 — Pure-TS Multi-Sheet Excel Generator (`site/src/doc/xlsx.ts`)
FinSight **already owns** a zero-dependency pure TypeScript `.xlsx` generator (`site/src/doc/xlsx.ts` + `site/src/doc/zip.ts` + `site/src/doc/chart.ts` — `[REPO]`):
- Supports multi-sheet workbooks (`Sheet per part`), Indian lakh/crore number formats (`[>=10000000]##\,##\,##\,##0`), frozen header panes (`freeze`), A4 print fitting, shared strings, and embedded OpenXML charts — with **zero browser uploads**.
- **Recommended 5-Sheet Workbook Structure:**
  1. **`1_Summary_Flags`**: Masked ID/Name (with user option), CIBIL Score / CMR Rank, Active Exposure, Obligated vs Contingent EMI, Red-Flag scorecard, Policy Breach checklist.
  2. **`2_Account_Master`**: 1 row per tradeline (sorted Active -> Closed, High DPD first), exact integer rupee balances, Utilization %, Max DPD, Last DPD Date, Adverse Status.
  3. **`3_DPD_Calendar_36M`**: Normalized calendar grid (`MMM-YY` columns across all accounts) + rolling window counts (`0–6M`, `7–12M`, `13–24M`).
  4. **`4_Enquiries`**: Chronological table + rolling velocity buckets (`30D / 90D / 180D / 365D`).
  5. **`5_QA_Audit_Trace`**: Exact `Page / Line` trace for every parsed number, arithmetic warnings (overlimit, missing EMI, `XXX` blind spots), and any unparsed/ambiguous PDF blocks (*fail-closed proof*).
- **Design Choice to Flag for Rahul (`D-DOC-21`, `[REPO]`):** `site/src/doc/xlsx.ts` currently writes values only with *"Not one formula, and no way to write one (`D-DOC-21`)"*. While locked audit papers want formula-free cells, credit underwriters and DSAs converting CIBIL reports into Excel frequently want live `SUM` / `COUNTIF` / `FOIR` formulas on `1_Summary_Flags` and `2_Account_Master` so they can exclude a closed or business-paid EMI cleanly in Excel. Supporting optional formula cells in a dedicated `xlsx` helper is trivial (~60 lines) if Rahul approves an exception to `D-DOC-21` for analytical workbooks.
