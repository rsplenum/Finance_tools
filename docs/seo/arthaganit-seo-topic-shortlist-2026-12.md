# ArthaGanit SEO Topic Shortlist & Execution Spec (Dec 2026 – Mar 2027)

**Scope:** 35 commercial-intent pages across **Project Report**, **DSCR**, **CMA Data**, and **Financial Projections** (filtered from 1,024 KVIC/PMEGP CSV rows, `pmegp-list.json`, Keyword Planner exports, and Google India Autocomplete).  
**Target Window:** Before 31 March 2027 (Q4 FY27 sanction & CC-renewal peak).  
**Owner:** ArthaGanit (`arthaganit.com`)

---

## 0. Repo-Wide Guardrails (Mandatory for Every Page)

1. **Sourcing Policy (`DECISIONS.md` rule):**
   - **Statutory / regulatory limits** (RBI norms, PMEGP guidelines, Mudra tiers, Tax slabs) MUST cite dated primary sources (e.g., *MoMSME O.M. PMEGP/UdhyamReg./01/2023 of 07-12-2023*).
   - **Industry model prices** (buffalo cost, milk/L, raw material, rent, interest) MUST use **one clean set of editable 2026 indicative defaults**—never legacy 2016 toggles—clearly labelled: *"Starting prices are illustrative 2026 figures; change any slider to match your local rates and quotations."*
2. **Author & Credential Placement:**
   - NEVER print NIBM Pune, years of experience, or any bank/employer affiliation on guide or industry pages.
   - Display only `Reviewed by Rahul Sharma` (linked to `/about/`) and reference `@id: "https://arthaganit.com/about/#rahul-sharma"` in JSON-LD.
3. **Pre-JS SEO HTML & Canonicals:**
   - All H2 sections, Scheme Fit boxes, and reference tables MUST render in static pre-JS Astro HTML (`dist/.../index.html`).
   - Interactive query params (e.g., `?buffaloes=20`) sync via `history.replaceState` while keeping `<link rel="canonical">` fixed to the clean base URL.
4. **Master Industry Template Standard (from `/project-report/dairy-farm/`):**
   - Two-column desktop layout stacking cleanly at `360px` and `390px` with zero horizontal overflow.
   - Live DSCR bars + 8 lender checks + 1 distinct domain-specific visual/mechanic + **1 tight 5-row clickable scale table** (sticky left column on mobile) + verified `#scheme-fit` box.
   - Every new URL must be linked from its module hub and added to `sitemap.xml` and `/site-map/`.

---

## 1. Module 1: Project Report (`/project-report/`)

**Already built (keep & interlink):** `/project-report/`, `/project-report/specimen/`, `/pmegp/`, `/pmegp/list/`, `/mudra/`, `/msme-loan/`, `/odop/`, `/pmfme/`, `/cgtmse/`, `/project-report/dairy-farm/`.

### 1A. Format & Specimen Money Pages (3 Pages)

| Slug | Primary Target Keyword | Interactive / Asset Spec | Internal Links | Archetype | Status |
|---|---|---|---|---|---|
| `/project-report/excel/` | project report for bank loan in excel | Downloadable live-formula `.xlsx` specimen + HTML preview of Cost/Means, P&L, DSCR + CTA to generate custom Excel in `/project-report/` | `/project-report/`, `/samples/project-report/`, `/dscr/excel/` | A3 | [ ] |
| `/samples/project-report/` | sample project report for bank loan pdf | Full readable HTML tables of a fictional MSME case (*Kiran Packaging*, ₹45L cost / ₹30L loan) + watermarked 14-page specimen PDF | `/project-report/`, `/project-report/excel/`, `/project-report/pmegp/` | A3 | [ ] |
| `/project-report/cm-yuva/` *(optional UP wedge)* | cm yuva project report excel format | Scheme eligibility summary + interactive ₹5L interest-free loan / margin calculator + editable export CTA | `/project-report/`, `/project-report/pmegp/`, `/project-report/mudra/` | A2 | [ ] |

### 1B. Top 15 Flagship Industry Pages (Dairy-Farm Master Template)

*Scheme rules below strictly follow verified `pmegp-list.json` (MoMSME O.M. 07-12-2023): para 9 per-worker fixed-capital cap is ₹3.00 lakh (plains) / ₹4.50 lakh (hills).*

| # | URL Slug | Primary Keyword | Scheme Fit (Verified) | Distinct Interactive Sliders & Visual | 5-Row Scale Table | Archetype | Status |
|---|---|---|---|---|---|---|---|
| 1 | `/project-report/dairy-farm/` | dairy farm project report | **PMEGP allowed** (para 30(iv)(a)) · Mudra · Agri TL | Herd size (`2–50`), buffalo price, milk/L, feed; 24-month `2 batches vs All at once` milk-flow timeline | 2, 5, 10, 20, 50 buffaloes | A1 | [x] |
| 2 | `/project-report/poultry-farm/` | poultry farm project report | **PMEGP allowed** (para 30(iv)(b)) · Mudra | Layer vs Broiler toggle, bird capacity, FCR (feed conversion), mortality %, chick/feed rate | 1,000 to 20,000 birds | A1 | [ ] |
| 3 | `/project-report/restaurant/` | restaurant project report for bank loan | **PMEGP conditional** (no liquor, para 30(i)) · Mudra | Seats, daily covers, avg ticket size, food cost % (30–40%), monthly rent ratio | 20, 40, 60, 100, 150 seats | A1 | [ ] |
| 4 | `/project-report/hotel/` | hotel project report for bank loan | **PMEGP conditional** (no liquor) · MSME TL | Room count, seasonal occupancy % (peak vs lean), ADR (room tariff), staff/room | 10, 15, 25, 40, 60 rooms | A1 | [ ] |
| 5 | `/project-report/garments/` | readymade garments project report | **PMEGP allowed** (Mfg, para 9) · Mudra · CGTMSE | Sewing machines, pieces/day/machine, fabric cost, stitching margin, working capital cycle | 10, 20, 35, 50, 100 machines | A1 | [ ] |
| 6 | `/project-report/kirana/` | kirana shop project report | **Mudra / CGTMSE** (PMEGP trading restricted to NER/LWE/A&N ≤₹20L, para 4.1) | Daily sales, gross margin (8–14%), stock turnover days, CC limit vs Term Loan split | ₹5L, ₹10L, ₹20L, ₹35L, ₹50L setup | A1 | [ ] |
| 7 | `/project-report/bakery/` | bakery project report for bank loan | **PMEGP allowed** · **PMFME (35% subsidy)** | Oven batch capacity, flour/sugar/fat % cost, daily shelf-life wastage %, retail vs wholesale mix | ₹5L, ₹10L, ₹15L, ₹25L, ₹50L unit | A1 | [ ] |
| 8 | `/project-report/flour-mill/` | flour mill atta chakki project report | **PMEGP allowed** · **PMFME** | Grinding kg/hr, operating hrs/day, power tariff (kWh/quintal), job-work vs packaged atta split | 100, 250, 500, 1000, 2000 kg/hr | A1 | [ ] |
| 9 | `/project-report/oil-mill/` | oil mill project report | **PMEGP allowed** · **PMFME** | Seed crushing kg/day, extraction yield % (32–38% mustard), oilcake byproduct price/kg | 1, 2, 5, 10, 20 TPD | A1 | [ ] |
| 10 | `/project-report/medical-store/` | medical store project report | **Mudra / CGTMSE** (same PMEGP trading cap as Kirana) | Daily billing, Rx vs OTC margin mix (16–22%), expiry buffer %, stock holding days | ₹5L, ₹10L, ₹15L, ₹25L, ₹40L store | A1 | [ ] |
| 11 | `/project-report/hospital-clinic/` | clinic / nursing home project report | **MSME Service / CGTMSE** | OPD patients/day, avg fee, diagnostic equipment utilization %, doctor fee share | Clinic, Polyclinic, 10/20/50 beds | A1 | [ ] |
| 12 | `/project-report/automobile-workshop/` | automobile workshop project report | **PMEGP allowed** (service) · Mudra | Service bays, vehicles/day, labor vs spare-parts margin, lift/alignment equipment cost | 2, 4, 6, 10, 15 bays | A1 | [ ] |
| 13 | `/project-report/fly-ash-bricks/` | fly ash bricks project report | **PMEGP allowed** (Mfg) · CGTMSE | Bricks/shift, cement/fly-ash/gypsum mix cost, monsoon demand dip months | 5k, 10k, 15k, 25k, 40k bricks/day | A1 | [ ] |
| 14 | `/project-report/rice-dal-mill/` | mini rice mill / dal mill project report | **PMEGP allowed** · **PMFME** | Milling recovery % (65–68% paddy), husk/bran byproduct revenue, peak-season stock WC | 1, 2, 4, 6, 8 TPH | A1 | [ ] |
| 15 | `/project-report/beauty-parlour/` | beauty parlour project report | **PMEGP allowed** (women 25–35% subsidy) · Mudra | Service chairs, daily clients, bridal season spike months, consumable cost % | ₹3L, ₹5L, ₹10L, ₹15L, ₹25L salon | A1 | [ ] |

### 1C. Top 5 High-Ticket & Govt-Incentivized Emerging Pages (Wave 2)

| # | URL Slug | Primary Keyword | Scheme Fit | Distinct Interactive Driver | Archetype | Status |
|---|---|---|---|---|---|---|
| 16 | `/project-report/cold-storage/` | cold storage project report | **AIF (3% subvention) · NHB / MoFPI** | Chamber MT capacity × monthly rent/bag × seasonal fill % + power backup cost | A1 | [ ] |
| 17 | `/project-report/cbg-biomass-pellets/` | cbg plant / biomass pellets project report | **GOBARdhan · MNRE · SAMARTH** | Feedstock tonnes/day × gas or pellet yield % × assured offtake tariff | A1 | [ ] |
| 18 | `/project-report/solar-rooftop-ev-charging/` | commercial solar / ev charging project report | **PM-KUSUM · Green MSME TL** | kW capacity × CUF (or chargers × kWh/day) × tariff vs grid power cost | A1 | [ ] |
| 19 | `/project-report/paper-plate-packaging/` | corrugated box / paper plate project report | **PMEGP allowed** · Mudra · CGTMSE | Kraft paper / raw sheet rate/kg × tonnes/month × waste trim % | A1 | [ ] |
| 20 | `/project-report/cattle-feed-masala/` | cattle feed / masala making project report | **PMEGP allowed** · **PMFME** | Batch tonnage/day, raw grain/spice cost %, packaging & dealer margin | A1 | [ ] |

*Parked (build only if GSC requests):* `goat-farming`, `mineral-water`, `gym`, `tent-house`, `cloud-kitchen`, `fabrication`, `furniture`, `agarbatti`, `xerox`, `mushroom`.  
*Permanently skipped:* ~930 obscure KVIC CSV titles (e.g., *Baheda Oil*, *Baby Walker*, *Acetylene Gas*).

---

## 2. Module 2: DSCR (`/dscr/`)

**Already built & ranking (do not bloat):** `/dscr/formula/`, `/dscr/benchmark/`, `/dscr/average-or-lowest/`, `/dscr/gross-and-net/`, `/dscr/term-loan/`, `/dscr/iscr/`, `/dscr/excel/`, `/dscr/project-report/`. All eight open on the A2 workbench since DSCR-WB (20-12-2026) [x]: the calculator on the worked case, a 2×2 readout, a table of years to repay (Excel: the three years) whose rows set it, and an ISCR and DSCR table.

| Priority | URL Slug | Primary Keyword | Interactive / Asset Spec | Internal Links | Archetype | Status |
|---|---|---|---|---|---|---|
| **1 (Upgrade)** | `/dscr/excel/` | dscr calculation excel sheet download | Add real 1-click downloadable `.xlsx` workbook with live formulas matching the worked case + HTML preview | `/dscr/`, `/dscr/formula/`, `/project-report/excel/` | A3 | [ ] |
| **2 (New)** | `/dscr/how-to-improve-low-dscr/` | what if dscr is below 1.25 / improve low dscr | 4-slider repair box (*extend tenure, add moratorium, raise promoter margin, trim loan*) turning a failing `1.08` file into `≥ 1.25` | `/dscr/benchmark/`, `/dscr/average-or-lowest/`, `/project-report/` | A2 | [ ] |
| **3 (New)** | `/dscr/moratorium-and-part-year/` | dscr calculation during moratorium period | Side-by-side Year 1 (interest-only moratorium) vs Year 2 (full EMI) schedule showing why banks check lowest post-moratorium DSCR | `/dscr/term-loan/`, `/dscr/average-or-lowest/`, `/project-report/` | A2 | [ ] |
| **4 (New)** | `/dscr/proprietorship-and-partnership/` | dscr for partnership firm / proprietorship | Interactive add-back toggle for partner remuneration, interest on capital, and proprietor drawings | `/dscr/gross-and-net/`, `/cma/proprietorship-and-service/` | A2 | [ ] |
| **5 (New)** | `/dscr/vs-foir/` | dscr vs foir | Side-by-side comparison table (Business Cash Flow vs Salaried Income) + quick switch links | `/dscr/`, `/home-loan/`, `/eligibility/` | A2 | [ ] |

---

## 3. Module 3: CMA Data (`/cma/`)

**Already built:** `/cma/working-capital/`, `/cma/what-it-holds/`.

| Priority | URL Slug | Primary Keyword | Interactive / Asset Spec | Internal Links | Archetype | Status |
|---|---|---|---|---|---|---|
| **1** | `/cma/excel/` | cma data format in excel with formula | Crisp HTML preview of Forms I–VI + downloadable working `.xlsx` specimen + CTA to auto-fill via AI PDF reader in `/cma/` | `/cma/`, `/samples/cma-data/`, `/cma/cc-limit/` | A3 | [x] |
| **2** | `/cma/cc-limit/` | cma data format for cc limit | Static MPBF table by turnover (`₹50L–₹10Cr`) comparing **Nayak Committee (20% turnover up to ₹5Cr)** vs **Tandon Method II (25% NWC)** + live 5% NWC shortfall check | `/cma/`, `/cma/drawing-power-and-mpbf/`, `/projections/cc-renewal/` | A2 | [ ] |
| **3** | `/cma/term-loan/` | cma data format for term loan | Form III/IV walkthrough showing DSCR, FACR, and CWIP reconciliation for machinery/project loans | `/cma/`, `/dscr/term-loan/`, `/project-report/` | A2 | [ ] |
| **4** | `/cma/trading-or-manufacturing/` | cma data for manufacturing / trading company | Interactive holding-norm contrast (RM + WIP + FG days for manufacturers vs Stock + Debtor days for traders) | `/cma/cc-limit/`, `/projections/working-capital-cycle/` | A2 | [ ] |
| **5** | `/cma/proprietorship-and-service/` | cma data for proprietorship / service sector | Explains capital account drawings, unsecured family loans (quasi-equity), and zero-inventory service CMA sheets | `/cma/`, `/dscr/proprietorship-and-partnership/` | A2 | [ ] |
| **6** | `/cma/drawing-power-and-mpbf/` | drawing power calculation for cash credit | Interactive DP widget: `(Paid Stock − Creditors) × (1 − margin) + Eligible Debtors (≤90d) × (1 − margin)` | `/cma/cc-limit/`, `/cma/working-capital/` | A2 | [ ] |
| **7** | `/samples/cma-data/` | sample cma report for bank loan | Full readable Forms I–VI specimen + AI audited-PDF upload workflow preview | `/cma/`, `/cma/excel/`, `/samples/project-report/` | A3 | [ ] |

---

## 4. Module 4: Financial Projections (`/projections/`)

**Already built:** 0 guides (untouched module).

| Priority | URL Slug | Primary Keyword | Interactive / Asset Spec | Internal Links | Archetype | Status |
|---|---|---|---|---|---|---|
| **1** | `/projections/balance-sheet-for-bank-loan/` | projected balance sheet for bank loan | Live 3-year reconciled balance sheet where tweaking `Sales Growth %` updates `Assets = Liabilities` automatically (zero balancing plug) | `/projections/`, `/cma/excel/`, `/projections/bank-ratios-benchmark/` | A2 | [ ] |
| **2** | `/projections/provisional-vs-projected/` | provisional balance sheet for bank loan | Side-by-side timeline: 2 yrs Audited + Current FY Provisional + 2–3 yrs Projected (targets Feb–May seasonal spike) | `/projections/`, `/projections/cc-renewal/`, `/cma/` | A2 | [ ] |
| **3** | `/projections/cc-renewal/` | financial projections for cash credit renewal | 4-point branch credit manager checklist: Sales vs last projection, GST turnover match, Current Ratio ≥ 1.17–1.33, TOL/TNW ≤ 3:1 | `/projections/provisional-vs-projected/`, `/cma/cc-limit/` | A2 | [ ] |
| **4** | `/projections/profit-and-loss-and-cash-flow/` | projected profit and loss statement for bank loan | Worked example showing how a profitable unit still turns cash-negative when debtors/stock stretch | `/projections/`, `/projections/working-capital-cycle/` | A2 | [ ] |
| **5** | `/projections/working-capital-cycle/` | working capital days calculation | Interactive slider: Debtor Days + Stock Days − Creditor Days → Cash Conversion Cycle & incremental CC need | `/cma/trading-or-manufacturing/`, `/cma/drawing-power-and-mpbf/` | A2 | [ ] |
| **6** | `/projections/bank-ratios-benchmark/` | tol tnw ratio / bank loan ratios benchmark | Single-page lender benchmark sheet (DSCR, Current Ratio, TOL/TNW, FACR, ISCR, ROCE) matching Project Report's 8 checks | `/dscr/benchmark/`, `/cma/`, `/project-report/` | A2 | [ ] |

---

## 5. Execution Batches (Ordered by Revenue & Conversion Speed)

### Batch 1 — Highest B2B / CA ROI (Weeks 1–3)
1. `/cma/excel/`
2. `/cma/cc-limit/`
3. `/project-report/excel/`
4. `/dscr/excel/` *(upgrade with downloadable workbook)*
5. `/samples/project-report/`
6. `/samples/cma-data/`
7. `/projections/balance-sheet-for-bank-loan/`

### Batch 2 — Peak Q4 Sanction & CC-Renewal Rush (Weeks 4–6)
1. Publish upgraded `/project-report/dairy-farm/` *(master template locked)*
2. Next 7 flagship industries: `poultry-farm`, `restaurant`, `hotel`, `garments`, `kirana`, `bakery`, `cold-storage`
3. `/projections/provisional-vs-projected/`
4. `/projections/cc-renewal/`

### Batch 3 — Deepen Moat & Authority (Weeks 7–10)
1. Remaining 7 flagship industries: `flour-mill`, `oil-mill`, `medical-store`, `hospital-clinic`, `automobile-workshop`, `fly-ash-bricks`, `rice-dal-mill`, `beauty-parlour`
2. Remaining 4 emerging industries: `cbg-biomass-pellets`, `solar-rooftop-ev-charging`, `paper-plate-packaging`, `cattle-feed-masala`
3. Remaining DSCR spokes (`how-to-improve-low-dscr`, `moratorium-and-part-year`, `proprietorship-and-partnership`, `vs-foir`), CMA spokes (`term-loan`, `trading-or-manufacturing`, `proprietorship-and-service`, `drawing-power-and-mpbf`), and Projections spokes (`profit-and-loss-and-cash-flow`, `working-capital-cycle`, `bank-ratios-benchmark`).