# Rivals, market size, marketing, pricing, and expected returns

As of 12 December 2026. Marks: **[READ]** = read directly on the primary page/PDF in this session (or in `ux_features_switching.md`); **[SEARCH]** = secondary or search summary only; **[REPO]** = verified in this repository (`docs/SEO-PLAN.md`, `engine/data/price.json`, `docs/PLAN.md`).

## (a) The Indian MSME market & rivals

### Takeaway
The headline MSME count is huge (**7.92 crore** unincorporated enterprises in ASUSE 2025; **7.83 crore** registered on Udyam/UAP as of Feb 2026), but the **addressable paying software market** is fierce, price-compressed, and **brutally unprofitable for horizontal challengers**. **Tally** holds the profitable accountant-backed core (₹622.9 Cr FY24 / ₹710 Cr FY25 revenue); **Zoho Books** gives away a generous Free Plan up to ₹25 lakh revenue; **myBillBook (FloBiz)** made just ₹4.1 Cr PAT on ₹38.9 Cr revenue in FY24 (down 13.3% YoY) despite raising ~$44M; **Vyapar** burned **₹63 Cr loss on ₹69 Cr revenue in FY25** (with cash reserves fading 93%); and **OkCredit** lost ₹23.2 Cr on ₹23.3 Cr revenue in FY25. **Nobody can win a head-on horizontal accounting war as a solo builder.**

### Cited Findings

1. **Addressable Market Funnel (from Government & Survey Sources)**
   - **[READ]** **Unincorporated non-agricultural enterprises:** **7.92 crore** in ASUSE 2025 (up from 7.34 crore in 2023-24); **39.37%** use the internet for business; **37.50%** registered. — [MoSPI ASUSE 2025](https://www.mospi.gov.in/uploads/latestReleases/latest_release_1778063743760_e338f15d-195f-429f-892d-aa4155c7c4ce_Press_Note_ASUSE_2025_Report-English_%281%29.pdf) (via `ux_features_switching.md`).
   - **[READ]** **Udyam & Udyam Assist (UAP) registrations:** **7.83 crore** cumulative as of **28 Feb 2026** (growth: FY22 0.79 Cr → FY23 1.64 Cr → FY24 4.12 Cr → FY25 6.19 Cr → FY26 7.83 Cr). — [PIB MSME Release, 30 Mar 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246892&reg=3&lang=1). Over **99%** are micro enterprises (`msme.gov.in` **[SEARCH]**).
   - **[READ]** **Digital accounting penetration:** **26%** "digital in accounting" among MSMEs with ₹3L–₹75 Cr turnover (Omidyar/BCG 2018); **29%** using accounting software among tech-savvy retail MSMEs (PayNearby 2024); **0/50** nano-entrepreneurs used digital bookkeeping (MicroSave 2022). — `ux_features_switching.md`.

2. **Competitor Pricing & Economics (Verified Dec 2026)**

| Competitor | Pricing (excl. 18% GST unless noted) | Free tier / Entry hook | Audited Financial Reality | Source & Verification |
|---|---|---|---|---|
| **TallyPrime** | Silver (1 user): **₹22,500** once + **₹4,500/yr** TSS renewal, or **₹750/mo** (`₹8,100/yr`) rental. Gold (LAN multi-user): **₹67,500** once + **₹13,500/yr** TSS, or **₹2,250/mo** (`₹24,300/yr`). WhatsApp add-on: **₹1,300/yr** + prepaid wallet (from ₹675). | None (7-day free trial / demo); TSS lapse does NOT lock existing data. | **2.7M+ Indian businesses**; FY24 rev **₹622.9 Cr**, PAT ₹25 Cr; FY25 rev **₹710 Cr**. | **[READ]** [Tally TCO (3 Dec 2026)](https://tallysolutions.com/business-guides/tallyprime-total-cost-of-ownership-india/); **[SEARCH]** FY24/25 financials. |
| **Zoho Books** | Standard: **₹749/mo** (`₹8,988/yr`, 3 users); Professional: **₹1,499/mo** (5 users); Premium: **₹2,999/mo** (10 users); Elite: **₹4,999/mo**; Ultimate: **₹7,999/mo**. | **₹0 Free Forever** under **₹25 lakh** annual turnover (1 user + 1 CA, 1,000 invoices/bills/yr, 50 autoscans/mo, GST & IMS included). | Cross-subsidised by Zoho Corp's global SaaS suite. | **[READ]** [Zoho Books India Pricing](https://www.zoho.com/in/books/pricing/). |
| **BUSY Accounting** | BUSY 21 perpetual: Basic **₹11,000** (BLS ₹4,000/yr), Standard **₹16,500** (BLS ₹6,500/yr), Enterprise **₹22,000** (BLS ₹7,500/yr). BUSY Magic (360-day sub): Start ₹5,000, Smart **₹8,000** (`₹9,440` incl. GST), Power ₹12,000, Power+ ₹50,000. Cloud: +₹10,800–16,800/yr. | BUSY Express / Elements free tier (`[SEARCH]`). | 6,00,000+ businesses claimed on page; owned by IndiaMART. | **[READ]** [BUSY Pricing](https://busy.in/pricing/). |
| **myBillBook (FloBiz)** | Plus: **₹3,490/yr** (1 biz, 1 user + 1 CA, mobile + web); Pro: **₹3,990/yr** (+ Desktop app, godowns, 500 SMS/WhatsApp/yr); Pro Max: from **₹570/mo** (`₹6,840/yr`, 2+ businesses). | 7-day money-back guarantee; limited free mobile tier. | **FY24 Revenue ₹38.9 Cr** (-13.3% YoY), Total Exp ₹33.4 Cr, **PAT ₹4.1 Cr** (391 employees, $43.98M funding). | **[READ]** [myBillBook Pricing](https://mybillbook.in/pricing-plans); **[READ]** [Inc42 FloBiz Financials](https://inc42.com/company/flobiz/financials/). |
| **Vyapar** | Gold ~₹3,399/yr (`[SEARCH]`; `vyaparapp.in/pricing` empty JS shell); also owns **Vyapar TaxOne (Suvit)** for CAs (10,000+ firms, 30,000+ accountants). | Free Android billing app (`1.5 Cr+` claimed businesses). | **FY25 Operating Revenue ₹69 Cr** (+53% YoY from ₹45 Cr FY24), **Net Loss ₹63 Cr**, Total Exp ₹141 Cr, cash reserve down 93%. | **[READ]** [Entrackr Vyapar FY25 (28 Nov 2025)](https://entrackr.com/fintrackr/vyapar-posts-rs-63-cr-loss-in-fy25-cash-reserve-fades-93-10819211); **[READ]** `ux_features_switching.md`. |
| **Khatabook / OkCredit** | Free core ledger; monetises via lending/premium SMS. | **100% Free** core mobile khata (`5 Cr+` Khatabook / `30M+` OkCredit claimed). | OkCredit FY25: **₹23.2 Cr loss on ₹23.3 Cr revenue** (`ux_features_switching.md`). | **[READ]** `ux_features_switching.md`. |

3. **The Missing Wedge (Observed Gap Across All Rivals)**
   - **[READ]** None of the rivals listed above sell **"what a banker / credit officer tests in your books"** (live DSCR, Tandon/Nayak working-capital eligibility, monthly drawing-power/stock-statement readiness, s. 43B(h) cash-flow impact, or lender-grade financial ratios computed deterministically from your books with an audit trail back to bank lines).
   - **[REPO]** FinSight's `docs/PLAN.md` already diagnosed this cleanly: *"do not keep the books, read them (the banker's-eye report above). If its users then ask to enter sales and purchases, add that."*

---

## (b) Marketing & distribution strategy (without burning ₹141 Cr/yr like Vyapar)

### Takeaway
Paid user acquisition (Google/Meta ads) for generic "free billing/accounting app" is a **negative-margin trap** against VC-funded rivals burning ₹60+ Cr/yr (`₹15.53/click` even on FinSight's niche loan terms in `docs/SEO-PLAN.md`). If FinSight enters this space, **distribution must ride on FinSight's three zero-burn wedges**: (1) existing **high-intent loan-prep SEO** (`dscr`, `cma`, `project report`, `stock statement`, `bank statement analysis` — where FinSight already has the calculators); (2) **the CA / DSA / Loan-Consultant channel** (B2B2C multiplier: 1 consultant brings 10–100 MSMEs; Zoho, myBillBook, and Vyapar all embed `1 User + 1 CA` or dedicated CA tools like Suvit); and (3) **borrower-facing viral artefacts** (every shared PDF/WhatsApp payment reminder/stock statement carries a clean, non-spammy `Prepared on Arthaganit` footer).

### Cited Findings & Channel Analysis
- **[REPO]** `docs/SEO-PLAN.md`: Google Keyword Planner India (Oct 2025–Sep 2026) shows **50,000** monthly band for `dscr formula` cluster, **5,000** each for `project report for bank loan`, `pmegp project report`, **500** each for `cma data format` / `cma data for bank loan`, and **₹15.53/click** forecast CPC. FinSight's pSEO plan targets 86 tool-backed pages where **no competitor has a live DSCR or CMA tool** (`niir.org` and `finline.in` only sell static PDFs).
- **[READ]** **WhatsApp Business API Cost:** Meta India INR rate card (effective 1 Oct 2026 & unchanged 1 Jan 2027, `ux_features_switching.md` §e): **₹0.115/Utility message**, **₹0.8631/Marketing message**, plus 1,000 free service conversations/month. Sending reminders via **user's own WhatsApp app share intent** costs FinSight **₹0**.
- **[READ]** **Support Ceiling:** Vyapar staffs 7-day phone support (9am–9pm Mon–Sat, 10am–7pm Sun) and local partner networks; Tally uses 28,000+ local partners. A solo founder cannot operate a call centre. Positioning around **"Read & Check your books for loans / Share with your CA"** avoids daily counter-billing support emergencies ("my printer/GST portal is down at 8pm!").

---

## (c) Pricing architecture and expected returns (3 approaches compared)

### Takeaway
A **full horizontal Tally/Vyapar clone ("Option C")** has poor expected returns for a solo founder: it requires ~₹15–25L+ equivalent dev/maintenance effort (or 18+ L-sized agent sessions + continuous GST/TDS upkeep + India-hosted DB infra), competes against free Zoho/Khatabook and loss-making VC apps, and is **unlikely to break even cleanly in Year 1–2** without raising capital.
By contrast, **Option B ("Banker's-Eye Book Reader + Lender-Ready Monthly Pack", bridging Tally/Excel/bank statements to FinSight's existing loan engines)** reuses ~70% of FinSight's existing `engine/` + `site/src/doc/` + `worker/`, requires **zero GSP/TDS filing upkeep**, carries **no India-residency ledger-of-record trap** (it reads exports/uploads rather than acting as statutory books), and can stack on top of FinSight's existing **paid papers (`₹199–₹499`) and CA/DSA firm plans (`₹3,999–₹6,500/yr`)** with **>85% gross margin**.

*(Exact 1-year and 3-year cash-flow, unit economics, break-even, and sensitivity calculations across Conservative, Base, and Optimistic scenarios are computed and independently verified in `docs/studies/scripts/cost-return-model.ts`.)*

### Unit Economics Inputs (Grounded in `[READ]` & `[REPO]` Figures)
- **Payment Gateway (`[READ]` Razorpay):** **2.00% + 18% GST = 2.36%** of gross transaction value (`razorpay.com/pricing/`).
- **GST on FinSight's SaaS/Paper Revenue (`[REPO]` `engine/data/price.json`):** **18%** (already built into `engine/price.ts`; note small sole proprietor below ₹20L turnover threshold under GST doesn't charge GST until crossing threshold or opting in, though `price.json` models +18% GST).
- **Cloudflare Infra (`[READ]` Cloudflare Docs):** Workers Paid **$5/mo** (`~₹430/mo` at ₹86/USD) covers 10M requests, 25B D1 rows read, 50M rows written, 5 GB D1 storage, 100k D1 DBs! Extra D1 storage **$0.75/GB-mo**; R2 **$0.0185/GB-mo**.
- **India Backup Residency (if Option C cloud ledger is built):** AWS S3 `ap-south-1` Mumbai or regional Postgres (`~₹1,500–₹4,000/mo` starting fixed overhead for managed Postgres/S3 Mumbai + cron sync).
- **AI Document Reading (`[REPO]` `docs/OWNER.md` & `worker/wrangler.jsonc`):** Opus ~**₹10/PDF read**, Sonnet ~**₹5/PDF read**, Haiku <**₹1/PDF read**; deterministic Excel/CSV/Tally XML reading (`engine/read-sheet.ts`) = **₹0 AI cost**!
- **WhatsApp Utility Reminders (if automated via Meta):** **₹0.115/msg** (~₹1.15/user/mo for 10 reminders; ₹0 if via native WhatsApp share).
- **GSP API Aggregator (if Option C live GST):** ~₹0.25–₹1.00/API call + ₹3,000–₹10,000/mo platform base (`[SEARCH]` Sandbox/ASP range; not needed in Option A/B).
- **Pricing Anchors:**
  - FinSight existing papers (`engine/data/price.json`): DSCR **₹199**, Report **₹299/₹399/₹499**, CMA **₹499**.
  - FinSight planned professional tier (`PRODUCT.md` / `SUBS1`): **₹6,500/year** (or monthly/quarterly CA/DSA pack ₹3,999–₹6,500/yr, matching myBillBook Pro ₹3,990/yr and Tally Silver TSS ₹4,500/yr).

## (d) Gaps
- Exact conversion rate from FinSight's free calculator visitors to paid papers (`SUBS8` & `ANALYTICS1` are not live yet, so visitor-to-paid conversion of 1%–3% is an explicit model assumption tested across Conservative/Base/Optimistic scenarios).
- Exact ASP/GSP platform monthly minimum for Sandbox.co.in / Vayana / Cygnet requires a vendor sales quote (modeled as a sensitivity range in the TypeScript model).
- Tally Solutions' FY25 audited PAT and FloBiz's FY25 audited revenue were not retrieved on primary RoC/Entrackr pages in this run.
