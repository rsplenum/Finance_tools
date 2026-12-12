# GST & TDS plumbing, and double-entry ledger design on Cloudflare

As of 12 December 2026. Marks: **[READ]** = read directly on the primary page/PDF in this session; **[SEARCH]** = secondary or search summary only; **[REPO]** = verified in this repository's files (`worker/`, `engine/`, `docs/CLOUDFLARE.md`).

## (a) GST and TDS plumbing — scope and ongoing upkeep

### Takeaway
GST and TDS are not "add a 18% column" — they are moving regulatory pipelines. Direct GSTN portal connectivity is legally and technically gated behind **GSP empanelment** (companies/LLPs with ₹50L+ 3-yr turnover or MSME-IT status, 70% technical demo, India-resident infrastructure), forcing a solo/small builder either to pay third-party ASP/GSP API aggregators per call or to avoid live APIs via offline JSON/Excel export/import. Direct bank feeds via **RBI Account Aggregator (AA)** are **legally blocked** for a non-regulated SaaS because **FIUs must be regulated by RBI, SEBI, IRDAI, or PFRDA**. TDS changed structurally on 1 April 2026 under **s. 393 of the Income-tax Act, 2025** (new thresholds, new 4-digit payment codes, new quarterly Form 140 replacing 26Q).

### Cited Findings

1. **Direct GSTN Integration (GSP 5.0 Empanelment Gate)**
   - **[READ]** Official GSTN GSP 5.0 eligibility criteria (`gstn.org.in`, Batch 5 PDF, pp. 1–2): Applicant must be an Indian Company, PSU, or Registered Partnership/LLP (sole proprietors excluded); IT/ITES/BFSI company requires **average turnover ≥ ₹50 lakh over the last 3 financial years** (relaxed for registered MSMEs, which still must submit 3 years' audited Balance Sheet & P&L). Technical evaluation requires passing **70% overall (≥ 60% per section)** across 11 live demos: GSTR-1 delta upload, **e-Invoice JSON/IRN/QR generation & extraction**, GSTR-2A/purchase reconciliation, GSTR-3B/RET-1, multi-GSTIN/multi-role mapping, DSC signing, and load handling (30/100 marks). — [GSTN GSP 5.0 Eligibility PDF](https://gstn.org.in/assets/mainDashboard/Pdf/eligibility-batch-5.pdf).
   - **[SEARCH]** Third-party GSP/ASP API aggregators (e.g., Sandbox.co.in, ClearTax, Cygnet, Vayana) sell metered REST access: [Sandbox pricing](https://sandbox.co.in/pricing) (**[READ]** marketing shell; interactive cost calculator loads via JS) uses a **14-day trial (1,000 calls)** followed by a **monthly/annual platform subscription + prepaid wallet pay-per-call** for government-backed APIs (**[SEARCH]**).
   - **[SEARCH]** **e-Invoicing & e-Way Bill thresholds:** Mandatory B2B e-Invoicing (IRN via IRP) applies to businesses with aggregate turnover **> ₹5 crore** in any FY since 2017-18 (CBIC Notification No. 10/2023-CT, effective 1 Aug 2023). e-Way Bills apply to movement of goods valued > ₹50,000 (CGST Rule 138).
   - **[READ]** **Invoice Management System (IMS) & GSTR-2B:** Launched on the GST portal (`gst.gov.in` via search; TallyPrime 7.0 Dec 2025 & Zoho Books Dec 2026 both **[READ]** prominently market IMS support) — recipients must Accept, Reject, or Keep Pending every supplier invoice in IMS before GSTR-2B locks ITC.
   - **[READ]** **GST Records & Audit Trail Mandate (CGST Rules 56–57):** Stock registers (raw materials, WIP, finished goods, scrap/wastage), monthly manufacturing production accounts, RCM/advance ledgers, and non-erasable **edit/delete logs** for every registered taxpayer. — [CBIC CGST Rules PDF (pp. 66–68)](https://cbic-gst.gov.in/pdf/01062021-CGST-Rules-2017-Part-A-Rules.pdf).

2. **Bank Feeds via RBI Account Aggregator (AA) Gate**
   - **[READ]** Sahamati's official FIU onboarding page states verbatim: *"According to RBI’s Account Aggregator Master Directive, entities who want to become FIUs need to be registered and regulated by at least any one of the Financial Service Regulators (FSR), namely — RBI, SEBI, IRDAI, PFRDA."* Requires ReBIT API implementation, AA sandbox testing, and Sahamati-panelled security certification. — [Sahamati FIU Onboarding](https://sahamati.org.in/financial-information-user-fiu/).
   - **Implication:** FinSight is neither a bank/NBFC nor a SEBI/IRDAI/PFRDA entity. **It cannot legally pull live bank feeds directly via Account Aggregator.** It can only ingest **user-uploaded bank statements (CSV, XLSX, PDF)** — which FinSight's browser/Worker pipeline (`engine/read-sheet.ts`, `worker/src/read.ts`) already supports.

3. **TDS Plumbing Under the Income-tax Act, 2025 (Effective 1 April 2026)**
   - **[READ]** **Section 393(1) Table** consolidates old Sections 194A/C/H/I/J/Q into a single tabular schedule (`PRS Bill PDF`, pp. 418–426, 449–450):
     - **Commission/brokerage** (s. 393(1) Sl. 1(ii)): **2%**, threshold **₹20,000** (up from ₹15,000; rate cut from 5%).
     - **Rent** (s. 393(1) Sl. 2(ii)): **2%** (plant/machinery/equipment) or **10%** (land/building/furniture), threshold **₹50,000 per month or part of a month** (replacing ₹2,40,000/yr).
     - **Contractors** (s. 393(1) Sl. 6(i) — payer is "specified person": any company/firm, or individual/HUF with preceding-year turnover > **₹1 crore** business / **₹50 lakh** profession, s. 402(37)): 1% (individual/HUF payee) or 2% (others), excluding material value if shown separately on invoice.
     - **Professional / Technical / Director fees** (s. 393(1) Sl. 6(iii)): **2%** (technical services not professional, film royalty, call centre) or **10%** (professional services, director fees, other royalty), threshold **₹50,000** (up from ₹30,000; nil for director fees).
     - **Purchase of goods** (s. 393(1) Sl. 8(ii) & s. 402(6)): **0.1%** on sum exceeding **₹50 lakh** if buyer's preceding-year turnover exceeded **₹10 crore**.
   - **[SEARCH]** Quarterly TDS returns and challans under the 2025 Act / 2026 Rules transition to new forms (e.g. Form 140 replacing 26Q) and 4-digit payment codes mapped to s. 393 rows.
   - **Upkeep verdict:** Even a minimal "TDS calculation + register" requires annual Finance Act updates, TAN/PAN validation, vendor-wise cumulative threshold tracking per FY, lower/nil deduction certificate handling (s. 395), and 206AB/higher-rate checks — and **without generating TRACES FVU files / challans, the CA still has to re-key or re-export**.

---

## (b) Double-entry ledger design for accuracy ("all about accuracy and precision") on Cloudflare

### Takeaway
A production double-entry ledger **cannot** simply reuse FinSight's existing E2EE blob-sync pattern (`arthaganit-accounts` D1 `records` table), because **sealed encrypted blobs prevent the server from enforcing ledger invariants, running SQL trial-balance checks, or producing non-disableable server-side audit logs** (MCA Rule 3(1) / CGST Rule 56(8)). Conversely, moving to a **server-readable SQLite ledger on Cloudflare D1** hits three structural constraints: (1) **D1 has NO India jurisdictional pinning** (failing Companies Rule 3(5) and IT Rules Rule 46(8) daily India-server backup mandates unless replicated to an India-region store like AWS/GCP Mumbai); (2) **D1's 10 GB per-DB hard cap** requires **database-per-tenant** (supported cleanly on Workers Paid: 100,000 DBs included) or shard-per-cohort; and (3) **offline-first mobile entry** (essential against Vyapar) creates merge/sequence conflicts on voucher numbering and immutable audit trails unless designed as an **append-only event-sourced journal**.

### Cited Findings

1. **Cloudflare D1, R2, and Workers Specs & Limits (Official Docs, updated 8 Dec 2026)**
   - **[READ]** **D1 Pricing** ([developers.cloudflare.com/d1/platform/pricing/](https://developers.cloudflare.com/d1/platform/pricing/)):
     - *Workers Free:* 5M rows read/day, 100k rows written/day, **5 GB total storage**, **10 databases**.
     - *Workers Paid ($5/month base):* **25 billion rows read/month** included (+ $0.001/M), **50 million rows written/month** included (+ $1.00/M), **5 GB storage** included (+ **$0.75/GB-month**), **100,000 databases included** (+ **$0.10/additional database/month**, even if empty). Scale-to-zero (no idle compute billing).
   - **[READ]** **D1 Limits** ([developers.cloudflare.com/d1/platform/limits/](https://developers.cloudflare.com/d1/platform/limits/)):
     - Max DB size: **10 GB** (Paid) / **500 MB** (Free); max account storage: **1 TB** (Paid).
     - Max row / BLOB size: **2,000,000 bytes (2 MB)**; max query result: **50 MB**; max query duration: **30 s**; max bound params: **100**; max queries per Worker invocation: **1,000** (Paid) / **50** (Free).
     - Time Travel (point-in-time recovery): **30 days** (Paid) / **7 days** (Free).
   - **[READ]** **D1 & R2 Data Location / Jurisdictions** ([D1 Data Location](https://developers.cloudflare.com/d1/configuration/data-location/), [R2 Data Location](https://developers.cloudflare.com/r2/buckets/data-location/)):
     - Both D1 and R2 support **Location Hints** (`wnam`, `enam`, `weur`, `eeur`, `apac`, `oc`) which are *performance preferences only, not residency guarantees*.
     - Both D1 and R2 support **Jurisdictional Restrictions** *only* for: **`eu`** (European Union), **`fedramp`** (US FedRAMP), and **`us`** (United States). **India (`in`) is NOT a supported jurisdiction in D1 or R2.**
   - **[READ]** **R2 Pricing** ([developers.cloudflare.com/r2/pricing/](https://developers.cloudflare.com/r2/pricing/)): Standard storage changing from $0.015 to **$0.0185/GB-month** (from Jan 1, 2027 for new subscriptions; Mar 15, 2027 for existing); Class A writes **$4.50/million**; Class B reads **$0.36/million**; **egress free**.
   - **[READ]** **Workers Pricing** ([developers.cloudflare.com/workers/platform/pricing/](https://developers.cloudflare.com/workers/platform/pricing/)): Paid plan **$5/month** includes **10M requests/month** (+$0.30/M) and **30M CPU ms/month** (+$0.02/M CPU ms; max 5 min CPU per invocation, default 30 s).

2. **Existing FinSight Repo Architecture & Tension Points**
   - **[REPO]** `worker/src/account.ts`, `worker/migrations-accounts/0001_accounts.sql`, `engine/data/accounts.json`: FinSight currently uses a **single** D1 DB (`arthaganit-accounts`) storing **client-encrypted opaque blobs** (`blob TEXT`, max 1.4 MB/record, 50 MB/account, 400 MB store cap on free plan). The Worker **never sees** the plaintext data, and `site/src/privacy.ts` explicitly promises users: *"Only if you make an account do Your clients leave your device, and then sealed so that we still cannot read them... No tool asks for a PAN, GSTIN, Udyam or Aadhaar number."*
   - **[REPO]** `engine/cast.ts`, `engine/prove/footing.ts`, `engine/gst.ts`, `CLAUDE.md` rules 12 & 15: FinSight already enforces integer/rounded footing (`castToTotal`, "every figure casts to the rupee") and two-route independent verification (`blocked` if two computations disagree).

### Architectural Blueprint for an Accurate Bookkeeping Ledger (Inferred from Specs & Laws)

If FinSight ever builds a true ledger, **seven non-negotiable engineering invariants** are required:

1. **Integer Paise Arithmetic Only (Zero Floating-Point Money):**
   - Store every amount in SQLite `INTEGER` as **paise (`1 INR = 100 paise`)** (up to `Number.MAX_SAFE_INTEGER` ≈ ₹9,007 crore safely in JS, or `BIGINT` in SQLite).
   - GST/TDS rounding per invoice follows CGST s. 170 / IT Act s. 288B rules explicitly, with deterministic rounding-difference ledger posting (never silent penny drops).
2. **Double-Entry + Immutable Append-Only Journal (Solving Accuracy + Audit Trail Together):**
   - Core schema: `journal_entries(id, org_id, fy, voucher_type, voucher_no, entry_date, posted_at, actor_id, idempotency_key, status, supersedes_id)` + `journal_lines(id, entry_id, account_id, dr_paise, cr_paise, party_id, tax_code, hsn_sac)`.
   - **Rule:** Never `UPDATE` or `DELETE` a posted `journal_entry` or `journal_line`. Every edit creates a **reversing entry + new superseding entry**, linked by `supersedes_id`, plus an append-only `audit_log` table with a **hash chain (`prev_hash`, `row_hash`)** and **no API/UI toggle to disable it** (satisfying MCA Rule 3(1) & CGST Rule 56(8)).
   - Enforce `SUM(dr_paise) == SUM(cr_paise)` inside the atomic D1 `batch()` / SQLite transaction AND validate via an independent TypeScript trial-balance check (`assets + expenses == liabilities + equity + income`) before commit.
3. **Database-per-Tenant (D1) vs Regional Postgres:**
   - D1 Workers Paid includes **100,000 databases** at $0.10/mo each thereafter. One D1 DB per MSME (~1–50 MB each, far under the 10 GB limit) isolates tenants completely, avoids noisy-neighbour SQLite single-writer locks, and enables clean per-tenant export (raw `.sqlite` dump!).
   - **However — India Data Residency Fix Required:** Because D1 and R2 cannot guarantee physical storage inside India, any company (Rule 3(5)) or tax-audited MSME (IT Rules 2026 Rule 46(8)) using cloud books needs either: (a) a daily automated encrypted snapshot pushed via Worker Cron to an **India-region object store** (e.g., AWS S3 `ap-south-1` Mumbai or GCP `asia-south1` Mumbai), OR (b) hosting the ledger DB itself on **regional Postgres in Mumbai** (e.g., Neon/Supabase/RDS `ap-south-1` + Cloudflare Hyperdrive) rather than D1!
4. **Offline-First Tension & Resolution:**
   - Web-only fails counter billing (`Zoho: no offline billing`); true offline multi-device sync breaks sequential GST invoice numbering (`voucher_no` must be contiguous without unexplained gaps) and immutable audit trails if two offline devices create conflicting edits.
   - Practical pattern for light upkeep: **device-local IndexedDB/OPFS SQLite (via WASM)** for single-device offline drafting + **server-assigned final `voucher_no` / sequence lock on sync**, or per-device series prefix (`M1/2026-27/0001`).
5. **Privacy & Brand Promise Break:**
   - Keeping full books **requires** GSTINs, party addresses, PANs (for TDS), and server-readable ledgers (for multi-user CA access, audit trail, WhatsApp reminders, and GST reconciliation). That directly reverses FinSight's current `site/src/privacy.ts` ("no PAN/GSTIN, zero-knowledge sealed blobs"). FinSight would have to isolate bookkeeping behind separate terms, DPDP fiduciary controls, and privacy disclosures.
6. **AI Role Strictly Bounded (`CLAUDE.md` Rule 12):**
   - AI (Gemini/Claude via `worker/src/read.ts` pattern) may **extract** line items from uploaded PDF bank statements or bill photos and **suggest** ledger accounts, but the **deterministic TypeScript engine** computes every tax, balance, and ratio, and the **human confirms** before posting (`TallyPrime` & `Xero` both enforce mandatory human review; Xero achieves ~60% auto-reconciled at ~96% uncorrected accuracy — `[READ]` in `ux_features_switching.md`).
7. **Reuse of Existing FinSight Engine (`engine/`):**
   - Financial statement rollups, DSCR, CMA, cash flow, ratios, `withoutGst()`, `partnersAddBack()`, tax slabs (`tax.ts`), `castToTotal`, and `footing.ts` can read **directly** from the ledger's Trial Balance! This turns a passive bookkeeping ledger into a **live banker's-eye credit monitor**.

---

## (c) Gaps
- Sandbox.co.in's pricing page is JS-rendered for exact per-call INR tier pricing; exact INR/call rates for GSP/ASP APIs (IRN generation, GSTR-2B pull, TAN/PAN verification) require signing up for a vendor quote (`[SEARCH]` estimates used conservatively in the financial model).
- Actual text of **Income-tax Rules, 2026 Rule 46(8) & Form 26** was not fetched as an official CBDT gazette PDF; only the Act (`it2025.pdf`) and secondary summaries were read.
- Detailed reconciliation edge cases (GST credit-note time limits u/s 34, blocked ITC u/s 17(5), composite vs regular transition, FIFO vs weighted average inventory costing under AS 2 / ICDS II) are vast and confirm why full-suite bookkeeping is an **L/XL multi-year engineering commitment**.
