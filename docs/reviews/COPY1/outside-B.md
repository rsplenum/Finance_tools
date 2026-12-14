# Arthaganit — Improved Copy, Clarity & UI/UX Audit

**Review date:** 14 December 2026  
**Repository:** `Finance_tools-main`  
**Website:** [arthaganit.com](https://arthaganit.com/)  
**Audience:** Product owner, frontend engineers, and copy/SEO contributors  

---

## Executive Summary

The codebase already includes strong automated guardrails against generic AI marketing prose (`no-slop` skill, `scripts/slop.mjs`, unit tests, and design rules). The real copy issues in `arthaganit.com` are not marketing buzzwords like *seamless* or *empower*. Instead, they stem from **over-compressed, translated-sounding, or pseudo-folksy phrasing** that obscures financial meaning, creates legal/privacy contradictions, or blames the user during validation errors.

### The Core Voice Standard (One Rule for Every Surface)
> **Sound like a calm, experienced Indian credit officer explaining the next step to a borrower—and preparing formal schedules for a bank.**

* **On-screen interface & errors:** Plain, natural Indian English. Name the exact financial metric once, define it in one short sentence, and state the next action clearly.
* **Generated lender documents (PDF / Excel / Word):** Standard Indian banking and accounting terminology (e.g., *Cash Accruals Available for Debt Service*, *Tangible Net Worth*, *CMA Forms I–VI*).
* **Never invent reassurance:** Do not claim popularity (*"Most asked for"*), zero data transmission (*"never sent to us"* when optional AI features exist), or bank approval guarantees unless strictly verified.

### What This Improved Audit Adds
1. **Ready-to-paste copy replacements** for every P0/P1 defect so engineers can patch files directly without rewriting.
2. **SEO + UX alignment:** Resolves the tension between plain-English UI labels and search-intent headings (so fixing clarity also lifts Google rankings).
3. **Conversion & B2B CA framing:** Replaces generic pricing/plan copy with clear value propositions for individual MSME borrowers and repeat CA/DSA practitioners.
4. **Actionable 3-Pass PR Checklist:** Groups fixes by file and risk level instead of an abstract 5-pass roadmap.

---

## Priority Key

| Priority | Meaning | Action Window |
|---|---|---|
| **P0 — Ship blocker** | Broken grammar or material privacy/legal contradiction on a core page | Fix before next deploy |
| **P1 — High** | Obscures a financial metric, misstates bank outcomes, or blocks conversion | Fix in current sprint |
| **P2 — Improve** | Awkward phrasing, repetitive text, or user-blaming validation errors | Fix in next UI polish pass |
| **P3 — Housekeeping** | Internal doc drift (`Project FinSight` vs. `Arthaganit`) | Clean up alongside PRs |

---

## 1. P0 Ship Blockers (Fix Immediately)

| File & Line | Current Copy (Defect) | Ready-to-Paste Replacement | Why It Matters |
|---|---|---|---|
| `site/src/pages/about.astro:17` | *"The same figures in give the same document out, every step shown, in the format lenders expect."* (Broken grammar + unverified lender guarantee) | **"Your document is built directly from the figures you enter, with every calculation step shown in a structured format ready to share with a lender."** | Broken grammar on the main trust page directly hurts paid Razorpay conversion. |
| `site/src/pages/about.astro:14` | *"What you type is worked out in your browser. It is never sent to us."* (Contradicts optional AI statement extraction / report drafting disclosed at `:43`) | **"All financial calculations run locally in your browser. If you choose optional AI-assisted statement reading or report drafting, only the content you submit for that step is sent to the AI provider named in our privacy notice."** | Prevents a direct trust and privacy contradiction while preserving your zero-storage strength. |
| `site/src/cma/front-words.ts:85` | *"...you bring 5%, ₹X; the bank the rest."* (Broken sentence fragment inside a live calculation result) | **"Under the turnover method, working-capital need is 25% of projected sales (₹X). The business contributes 5% (₹Y), and the bank may finance up to the remaining 20% (₹Z)."** *(Verify exact engine variables before merging)* | Live financial results must read cleanly and state the exact rule. |

---

## 2. P1 High-Impact Fixes (Clarity, Trust & Conversion)

### 2.1 Homepage & Product Tiles (`Headline.astro`, `index.astro`, `tiles.ts`)
*Constraint: Preserve the owner-approved HOME6 layout and 7-tile structure (`D-UX-442`); upgrade the words inside it.*

| File & Line | Current Copy | Issue | Ready-to-Paste Replacement |
|---|---|---|---|
| `site/src/home/Headline.astro:19–30` | *"Make the project report your bank reads, show a new loan can be repaid, get your credit facility renewed, find out the home loan you can get and work out the estimate for upgrading your home or building a new."* | Run-on chain; *"building a new"* is ungrammatical; *"get your credit facility renewed"* implies Arthaganit controls the bank's decision. | **H1:** *"Prepare the financial documents lenders ask for."*<br>**Subhead:** *"Build a bank-ready project report or CMA data, check loan repayment capacity (DSCR), estimate home-loan eligibility, and calculate construction costs."* |
| `site/src/home/Headline.astro:32–36` | *"Read your business’s figures, know your loan, and have the documents ready before you meet the lender."* | Repeats the hero promise below the tiles. | **Delete** if redundant, or replace with: **"Check your numbers and download lender-ready statements in PDF, Excel, and Word."** |
| `site/src/pages/index.astro:31–40` | *"A bank-ready loan file has seven parts: Cash flow, ratios, projections, CMA forms, schedules, eligibility and estimates."* | False taxonomy—home renovation estimates and personal loan eligibility are not "parts" of a business loan file. | **Delete this block**, or replace with: **"Seven dedicated tools for business loan documentation, working-capital assessment, and personal loan planning."** |
| `site/src/pages/index.astro:44–56` | *"Built on your own numbers, checked twice with steps shown. Five-year statements you can download."* | *"Checked twice"* sounds vague without context. | **"Every figure is calculated from your inputs, verified against worked test cases, and downloadable as multi-year statements."** |
| `site/src/home/tiles.ts:105–137` | • *"The project’s return, its cost paid back and more"*<br>• *"The weakest year’s cover"*<br>• *"The limit five years of forms set"*<br>• *"The limit one year’s books support to…"*<br>• *"The largest home loan two incomes support"*<br>• *"The EMI … after a 6-month holiday"* | Metaphors (*"cover"*, *"holiday"*) hide the actual metric that borrowers, CAs, and search engines look for. | • **Project Report:** *"Project IRR & payback period"*<br>• **DSCR:** *"Lowest annual DSCR (repayment cover)"*<br>• **CMA Data:** *"Working-capital limit (CMA Forms I–VI)"*<br>• **Projections:** *"Projected CC/OD limit from 1 year's books"*<br>• **Loan Eligibility:** *"Max loan eligibility (up to 4 applicants)"*<br>• **Repayment Schedule:** *"Monthly EMI after 6-month moratorium"* |

### 2.2 About & AI Disclosure (`about.astro:15–16, 43`)

| Line | Current Copy | Ready-to-Paste Replacement |
|---:|---|---|
| `15–16` | *"Each rule, rate and benchmark is kept in a file with its source and the date it was read. Each tool is tested against worked cases whose figures were worked out a second way."* | **"Every benchmark, tax rate, and banking rule is documented with its official source and verification date. Each tool is tested against independently verified worked examples."** |
| `43` | *"No AI works out an amount, a ratio or an eligibility. An AI helps only when you ask it to: to find the figures in your own statement, each shown with where it is printed for you to confirm, or to draft a report’s words, marked as a draft. Where a fact is missing, the page asks for it rather than guess."* | **"Arthaganit’s deterministic calculation engine computes every amount, ratio, and eligibility figure—never an AI model. Optional AI features only assist when you request them: extracting line items from uploaded statements (with source references for your confirmation) or drafting editable narrative text. When required details are missing, the tool prompts you rather than guessing."** |

### 2.3 Pricing Page (`pricing.astro:48, 51, 81, 105`)

| Line | Current Copy | Issue | Ready-to-Paste Replacement |
|---:|---|---|---|
| `81` | *"Most asked for"* (rendered whenever `LEVELS.default === p.level`) | Unsubstantiated popularity claim based only on a default flag. | **"Recommended"** or **"Standard bank format"** (reflects product intent without inventing demand metrics). |
| `48` | *"Figures read from a borrower’s statements, counted by the month and started again on the 1st. Typing them stays free."* | Compressed and awkward phrasing. | **"AI statement extractions: Includes {n} automated statement reads per month (resets on the 1st). Manual entry is always free."** |
| `51` | *"for anyone who makes documents for many borrowers: every document, at every level, for a year."* | Undersells the highest-LTV customer segment (CAs, tax practitioners, DSAs). | **"For CAs, tax practitioners, and DSAs preparing files for multiple clients: unlimited access to every tool and report tier for one year, with your firm's letterhead."** |
| `105` | *"The answer on every page is free."* | Unnatural phrasing. | **"Use every calculator and preview your results for free. Pay only when you download the finished report."** |

### 2.4 CMA Front Words (`site/src/cma/front-words.ts`)

| Line | Current Copy | Ready-to-Paste Replacement |
|---:|---|---|
| `8` | *"A few questions give the limit a bank may lend. The CMA data a lender asks for, Forms I to VI, follows from the same answers."* | **"Answer a few questions to estimate your working-capital limit, then add your financial details to generate bank-ready CMA Forms I–VI."** |
| `10` | *"A few questions, one at a time, then the limit."* | **"Answer a few guided questions to see an initial working-capital limit."** |
| `12` | *"Every year, every figure and Forms I to VI on one page."* | **"Review multi-year figures and CMA Forms I–VI side by side."** |
| `20` | *"It shows once these are given."* | **"Your estimated limit appears as soon as you enter these figures."** |
| `25` | *"The limit is worked from last year’s audited books. Without them, from your sales alone."* | **"We calculate your limit from last year’s audited accounts—or give an initial estimate from projected sales if audited books aren't ready."** |
| `28` | *"From the audited profit and loss and balance sheet: 25 figures."* | **"Enter 25 key figures from your audited Profit & Loss account and Balance Sheet."** |
| `29` | *"A new business: the limit from your sales alone, marked as a first figure."* | **"For a new business, we provide an initial working-capital estimate based on projected turnover."** |
| `35–40` | *"What the business owes and owns"* / *"What it has"* / *"The assets are ₹X more/less than what it owes and owns."* / *"X boxes are still empty: type 0 where the books show none, and both sides show here."* | • Keep standard headers: **Assets** and **Liabilities & Owners’ Funds** (with a 1-line subtitle explaining each).<br>• Mismatch warning: **"Assets are ₹X higher/lower than Liabilities & Owners’ Funds. Check your entries against the balance sheet."**<br>• Incomplete state: **"{X} fields are still blank. Enter 0 where the accounts show nil; totals appear once both sides are complete."** |
| `65` | *"With last year’s audited books the limit is worked whole"* | **"Adding last year’s audited accounts includes your existing working capital in the limit calculation."** |
| `69` | *"Five years side by side, and Forms I to VI from them, with the PDF and Excel to hand over."* | **"Compare five years of financial data, generate CMA Forms I–VI, and download bank-ready PDF or Excel files."** |
| `80` | *"In pencil: your books’ growth carried on. Type your own to change it."* | **"Pre-filled using your historical growth rate—edit any figure to enter your own projection."** |
| `86–89` | *"This leaves out the working capital already in your books, which can only lower it. Give us the audited statement to see it whole."* | **"This initial estimate excludes existing working capital from your audited balance sheet. Add your audited figures to calculate the complete limit."** *(Where a specific item is missing, name `{missing item}` and `{financial year}` directly.)* |
| `94` | *"Your own share is taken at the least a lender asks…"* | **"Assumes the minimum 5% promoter margin on projected sales. Contributing a higher margin reduces the bank borrowing required."** |

### 2.5 Loan Eligibility (`site/src/eligibility/words.ts`)

| Line | Current Copy | Issue | Ready-to-Paste Replacement |
|---:|---|---|---|
| `10` | *"Every kind of income counted the way a lender counts it, for up to four applicants, and the largest loan it supports each way a loan can be repaid. As PDF, Excel or Word."* | Run-on sentence; implies every bank uses identical credit policy. | **"Estimate your maximum loan eligibility across up to four co-applicants using standard lender income rules. Compare repayment structures and download as PDF, Excel, or Word."** |
| `17` | *"The month of possession or finish, whether the EMIs wait for it, and if they do the interest till then paid or added"* | Bundles three separate decisions into one dense field label. | **Split into 3 progressive prompts:**<br>1. *"Expected month of possession or completion"*<br>2. *"When will regular EMI payments begin?"*<br>3. *"During the moratorium (before EMIs start), will you pay monthly interest or add it to the loan?"* |
| `94–103` | • *"A new tier only when an applicant’s income stops: each tier’s EMI is the least room in its months"*<br>• *"As tiers by exit age, and a tier also starts when a running loan ends and frees its EMI"*<br>• *"The EMI rises each year, the income taken to rise as much"*<br>• *"Only the interest each month, the loan repaid at the end from the sum you will have then"* | Compressed syntax makes repayment options hard to compare. | • **Tiered EMI:** *"Recalculates EMI whenever a co-applicant reaches retirement/exit age, capping each period at that period's lowest repayment capacity."*<br>• **Exit-Age & Obligation Tiers:** *"Adjusts EMI tiers both when a co-applicant's income stops and when an existing loan finishes, freeing up monthly capacity."*<br>• **Step-Up EMI:** *"Increases EMI each year in line with your assumed annual income growth."*<br>• **Bullet Repayment:** *"Pay only monthly interest during the tenure and repay the full principal in one lump sum at maturity."* |
| `173` | *"No income to count: every income given is nil or a loss, so it supports no loan. A year of profit, another applicant with an income, or another income that bank entries, Form 26AS or an agreement prove would change it."* | Overlong and awkward. | **"No eligible income available: all entered incomes are zero or show a loss. Add documented income (supported by bank statements, Form 26AS, or a rent agreement) or include a co-applicant with eligible income."** |
| `181` | `NOTHING_LINE` (*"...nor one not ticked both..."*) | Unreadable multi-condition paragraph. | **Replace with dynamic, condition-specific bullet reasons** driven by why each income failed (e.g., *"• Income not backed by supporting documents"*, *"• Expected rental income requires lease documentation"*). |
| `183` | *"Every question is answered, yet the loan could not be worked out from these answers. They are all kept: a slip in the new loan’s tenure or rate (months typed as years) is the likeliest cause."* | Speculates about the cause instead of reporting actual validation state. | **"We could not calculate a valid loan amount from these entries. Check the loan tenure (in years) and interest rate, or verify that existing EMIs do not exceed eligible income."** *(Bind directly to engine validation codes where available.)* |

---

## 3. P2 Copy, Validation & DSCR Polish

### 3.1 Replace User-Blaming `"Not understood"` Errors Across All Components
**Files:** `Partners.tsx:20`, `Dues.tsx:28`, `board-model.ts:129`, `RepaySchedule.tsx:284`, `cma/front-words.ts:77,101,132,136`.

Never tell a user *"Not understood."* State the expected unit, valid range, and a clean example:

| Instead of | Use |
|---|---|
| *"Not understood. Type 1,20,00,000 or 1.2 Cr."* | **"Enter annual sales in rupees, for example `1,20,00,000` or `1.2 Cr`."** |
| *"Not understood. Type like 25 L or 1.2 Cr."* | **"Enter an amount in rupees, such as `25 L` or `1.2 Cr`."** |
| *"Not understood: type a figure above nil, as 1.25…"* | **"Enter a DSCR benchmark greater than 0, such as `1.25`."** |
| *"Not understood. Type 2,00,000 or 2 L."* | **"Enter an amount in rupees, for example `2,00,000` or `2 L`."** |

### 3.2 Financial Projections (`site/src/projections/words.ts`)

| Line | Current Copy | Ready-to-Paste Replacement |
|---:|---|---|
| `51` | *"The two sides differ by ₹X: what it owns is more/less. Look at the figures before going on."* | **"Assets differ from Liabilities & Owners’ Funds by ₹X. Check your balance sheet entries before continuing."** |
| `56` | *"One rate for sales and every line that moves with them, each year ahead."* | **"Apply a single annual growth rate to sales and variable operating costs."** |
| `85` | *"The need, ₹X, is above the turnover method’s line: a lender works this limit another way."* | **"The working-capital requirement (₹X) exceeds the turnover method cap; a lender will assess this limit using the MPBF / working-capital gap method."** |
| `87` | *"Cash falls below nil in these years: the bank lends no more than its limit."* | **"Closing cash turns negative in these years because bank borrowing is capped at the assessed limit. Additional promoter funds will be required to cover the shortfall."** |
| `98` | *"Cash for the loan"*, *"The loan’s payments"*, *"Times its payments"* | **"Cash available for debt service"**, **"Total debt repayments due"**, **"DSCR (coverage ratio)"** |
| `122` | *"The profit and loss, balance sheet, funds flow and the limit, year by year, as a CA lays them out."* | **"Review year-by-year Profit & Loss, Balance Sheet, Cash Flow, and working-capital limit schedules in standard bank format."** |
| `124` | *"Your books and the years ahead, carried into the CMA’s forms to finish there."* | **"Transfer your historical and projected figures directly into CMA Forms I–VI."** *(Only if the button performs that handoff)* |

### 3.3 DSCR Result Screen, Report Narrative, Contact & Sample Disclaimer

| Surface & Source | Current Copy | Ready-to-Paste Replacement |
|---|---|---|
| **DSCR result headers** (`dscr-example-1440l.png`) | • *"The bank’s harder tests, and this loan taken other ways"*<br>• *"How much debt it can service"*<br>• *"Every input given. A lender will still ask for the papers behind these figures."*<br>• *"Cash for the loan"* / *"What the loan takes"* | • **"Stress tests and alternative repayment options"**<br>• **"Maximum loan capacity based on DSCR"**<br>• **"All inputs complete. Your lender will still require supporting financial records to verify these figures."**<br>• **"Cash available for repayments"** / **"Loan repayments due"** |
| **Project Report AI section** (`report/Words.tsx:87–90`) | Section title: *"The report’s words"* + crowded AI/provider explanation | **Section title:** *"Business & Project Description"*<br>**Body:** *"Draft the narrative sections of your project report from your business inputs (financial tables are always calculated by our rule engine). Review and confirm each drafted section before generating your final report."* |
| **Sample report banner** (`LoadExample.tsx`) | *"Worked example: sample. Every figure is from a made-up case, to show what the document looks like: it is not a document to hand to a lender."* | **"Sample report with illustrative figures. Use this to preview the layout and calculations—do not submit it to a lender."** |
| **Eligibility collateral cap** (`eligibility/Mend.tsx:49`) | *"The loan is above what the property allows, so a longer tenure or another way cannot carry it."* | **"The requested loan exceeds the maximum LTV (loan-to-value) allowed for this property. Extending the tenure will not increase a property-capped limit."** |
| **Schedule shortfall** (`RepaySchedule.tsx:143`) | *"not possible for this loan; the surpluses cannot repay it."* | **"This repayment schedule cannot be supported because projected cash surpluses are insufficient to cover the instalments."** |
| **Contact page** (`contact.astro:47, 51`) | *"Leave out names, account numbers and anything else that says who you are: we do not need them."* / *"answers complaints about your data, a payment or our policies"* | **"Do not include personal names, bank account numbers, or PAN details—we do not need them to check a calculation."** / **"handles complaints regarding your data, payments, or policies"** |

---

## 4. UI/UX Architecture & Automation Improvements

### 4.1 Complete the 9-Point Wizard Standard Across All Tools (`docs/DESIGN.md:52–69`)
`Eligibility Simple` already meets the 9-point interactive wizard standard (one topic per step, progressive disclosure, persistent summary, editable history, safe add/delete without dead ends). Apply the same QA checklist to **DSCR, CMA, Project Report, Projections, and Estimate**:
* **Project Report mobile flow (`project-report-example-390d.png`):** Group the 4,900 px vertical scroll into 5 clear collapsible stages (*1. Business Profile → 2. Project Cost & Means of Finance → 3. Revenue & Costs → 4. Narrative Sections (Optional) → 5. Preview & Export*) with a sticky bottom bar showing live **DSCR**, **IRR**, and **Preview**.
* **Visual hierarchy & motion:** Keep decorative hero animations from breaking `aria-label` reading order, verify `prefers-reduced-motion`, and ensure numbers/charts remain completely static once rendered.

### 4.2 Upgrade `scripts/slop.mjs` (Two-Layer Quality Gate)
Retain the existing `no-slop` detector and tests, and close four blind spots:
1. **Scan accessible attributes, not just visible text nodes:** Extract `aria-label`, `placeholder`, `title`, and `alt` strings in built HTML so hidden label regressions are caught.
2. **Ban user-blaming error patterns:** Flag `"Not understood"` and `"Type like"` in customer-facing string bundles.
3. **Add context-aware allowlists:** Do not false-positive on legitimate domain terms (*"seamless joints"* in construction, *"may fall by"* in sensitivity tables, or internal code comments).
4. **Keep semantic review human-in-the-loop:** Use automated checks for patterns, formatting (`₹` vs. `Rs.`), and prohibited terms; review clarity, accuracy, and mobile layout manually at `390 px` and `1440 px`.

### 4.3 P3 Housekeeping (`PRODUCT.md:59`)
* Update `Name: Project FinSight` in `PRODUCT.md` to **`Name: Arthaganit`** (noting *Project FinSight* as a retired internal codename) so future contributors and coding agents do not reintroduce the old brand name.

---

## 5. Developer Execution Checklist (3-PR Rollout)

### PR 1 — P0 Blockers, Trust Disclosures & Brand Hygiene (Low Risk, Immediate)
- [ ] Fix broken grammar and privacy disclosure in `site/src/pages/about.astro` (`:14–17, :43`).
- [ ] Fix broken `firstBanker` result sentence in `site/src/cma/front-words.ts` (`:85`).
- [ ] Remove unverified `"Most asked for"` badge and clarify plan copy in `site/src/pages/pricing.astro` (`:48, :51, :81, :105`).
- [ ] Update `PRODUCT.md:59` from `Project FinSight` to `Arthaganit`.

### PR 2 — Homepage, Tiles & Core Tool Copy (`Headline`, `CMA`, `Eligibility`, `Projections`, `DSCR`)
- [ ] Update hero H1/subhead in `site/src/home/Headline.astro`, remove `"seven parts"` in `site/src/pages/index.astro`, and replace vague tile metaphors with named metrics in `site/src/home/tiles.ts`.
- [ ] Apply exact metric labels and clean explanations across `site/src/cma/front-words.ts` and `site/src/projections/words.ts`.
- [ ] Split multi-question possession/moratorium copy (`eligibility/words.ts:17`) and replace `NOTHING_LINE` / `ELIG_STUCK` (`:181–183`) with specific validation messages.
- [ ] Polish DSCR result labels, `report/Words.tsx`, `LoadExample.tsx`, and `contact.astro`.

### PR 3 — Validation UX, Mobile Stage Grouping & `slop.mjs` Upgrades
- [ ] Replace all `"Not understood"` validation strings (`Partners.tsx`, `Dues.tsx`, `board-model.ts`, `RepaySchedule.tsx`, `cma/front-words.ts`) with unit + example prompts.
- [ ] Group mobile `Project Report` steps into named stages with a persistent summary bar; verify 9-point wizard standard at `390 px` and `1440 px`.
- [ ] Extend `scripts/slop.mjs` to scan `aria-label` / `placeholder` / `title` attributes and flag `"Not understood"` error strings.