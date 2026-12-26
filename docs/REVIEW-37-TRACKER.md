# The 37-point project report review: tracker

Rahul’s list of 25-12-2026, each point in their words. One wave a session. A point is `[x]` only when the code, its twins and its test are in; the last column names the proof. Update this file at the end of every wave.

| Wave | Points | State |
|---|---|---|
| 1 Engine, credit math and viability | PR-01, 02, 06, 09, 10, 11, 22 | merged 25-12-2026, PR #695, on Rahul’s word (D-POL-86 to 89) |
| 2 PDF, Word and Excel | PR-32 to 37 | merged 26-12-2026, PR #696, on Rahul’s word (D-DOC-42, 43) |
| 3 Input flow, keyboard, disclosure, security | PR-03, 04, 05, 07, 08, 12 to 21 | merged 26-12-2026 on Rahul’s word, PR #697 (D-POL-90 to 92). 28 of 37 done |
| 4 Fine-tuning panel, write-up, live report | PR-23 to 31 | waits (PR #693 holds the parked `/_preview/` work) |

## Wave 1: Engine, Credit Math & Viability Diagnostics

| Status | ID | Point (Rahul’s words) | Files changed | Verification note |
|---|---|---|---|---|
| [x] | PR-01 | Include Working Capital Margin (25% of Year-1 WC requirement for regular MSME Term Loan + CC; full WC requirement for composite/PMEGP/Mudra loans) inside Cost of Project & Means of Finance. | `engine/report.ts`, `report-check.ts`, `data/report.json`, `worth.ts`, `cast.ts`; `site/src/report/model.ts`, `Report.tsx`, `Review.tsx`; `report-guides.ts`, `SchemeBench.tsx` | `tests/project-cost.test.ts`: 25% in the cost beside a limit, the whole for PMEGP and Mudra, each worked by hand; the engine’s second working agrees on every case. `tests/typed-limit.test.ts`: chapter 6 of the report states the total credit exposure |
| [x] | PR-02 | Ask Repayment Tenure **including moratorium** (door-to-door tenure) and recalibrate engine schedules, DSCR, IRR, NPV, and examples; show live split (e.g. `11m moratorium + 97 EMIs`). | `engine/loan.ts`, `report.ts`, `repayment.ts`, `solve.ts`, `plan.ts`; `Report.tsx`, `model.ts`, `examples.ts`, `carry.ts`, `answers.ts` | `tests/project-cost.test.ts`: 108 months with 11 is 97 EMIs, under 12 refused; `tests/repayment.test.ts`, `report.test.ts` recalibrated |
| [x] | PR-06 | Ask Working Capital inside the Cost of Project flow and display it in Cost of Project, the report, and the persistent right display (not orphaned separately). | `Report.tsx` (cost step), `Review.tsx`, `engine/report-review.ts`, `site/src/report/document.ts` | `tests/project-cost.test.ts`: the answers alone give what the whole report gives; `tests/report-review.test.ts` |
| [x] | PR-09 | Pre-fill Rate of Interest with the going Indian MSME / scheme rate (clearly editable by the user). | `engine/data/report.json` `goingRate`, `site/src/fields.tsx`, `model.ts`, `Report.tsx` | `tests/loan-share.test.ts`: repo 6.00% + 3.36 = 9.36%, gives way to a typed rate, the engine still asks |
| [x] | PR-10 | Show soft LTV / max-loan guidance right at the Term Loan input (sector/scheme-aware, e.g. dairy/poultry vs manufacturing/trading/PMEGP) + silent editable `Bank's required margin %` in Expert mode. | `engine/loan-share.ts`, `engine/data/report.json` `loanShare`, `site/src/report/LoanShare.tsx`, `Report.tsx` | `tests/loan-share.test.ts`: ₹30 L of ₹40 L is 75%; ₹34 L is ₹4 L above it, warned and never blocked |
| [x] | PR-11 | Fix confusing "your own funds kept in the business, if any" wording for "Start a new business" and eliminate the Capital double-counting bug (where Page 2 shows ₹50L Promoter's Contribution while Balance Sheet shows ₹100L Capital). | `engine/report.ts`, `report-check.ts`, `site/src/report/model.ts`, `Report.tsx`, `words.ts` | `tests/project-cost.test.ts`: with and without extra cash, page 2, the balance sheet and the cash flow print one contribution |
| [x] | PR-22 | Add real-time operating-viability sanity check (when variable costs + fixed costs + drawings exceed sales / cannot cover debt service) on Running Costs, right pane, and verdict; cap "Make it work" solver to bank-credible bounds (never suggest 96.5% sales growth) and diagnose operating deficit first. | `engine/operating.ts`, `solve.ts`, `work.ts`, `plan.ts`, `data/solve.json`; `model.ts`, `companion.ts`, `Report.tsx` | `tests/operating.test.ts`: the ₹150 L / 60% / ₹5 L / ₹2 L case loses ₹24 L; 96.5% growth reproduced on the old bounds, never offered on the new; the loss in one line stays at the top of the right pane at every step |

## Wave 2: PDF, DOCX & Excel Overhaul

Merged on Rahul’s word, 26-12-2026 (PR #696), with the two fixes and the four rulings of their review: ledger UX-93.

| Status | ID | Point (Rahul’s words) | Files changed | Verification note |
|---|---|---|---|---|
| [x] | PR-32 | Add dynamic chapter for Documents Required to be submitted to the bank based on user inputs. | `engine/data/report/library/documents.json`, `rules/standard.json`, `engine/report-compose.ts` `documents()`; `site/src/report/model.ts` `filingOf`, `paper.ts` | `tests/report-wave2.test.ts`: the rows for a proprietor, firm, LLP and company, a building, machinery, a property, CGTMSE, a running business, PMEGP and PMFME, in all three copies. Each row names its source; the encumbrance certificate’s 13 years is Rahul’s figure, unverified |
| [x] | PR-33 | Tighten Page 2 `Project at a glance` (compact 4×2 Key Ratios grid, zero Page 3 spillover, side-by-side Cost of Project & Means of Finance in both PDF and online report; eliminate wasted vertical space). | `layout.ts` `ratioGrid`, `cover`; `docx.ts`; `paper.ts`; screen: `Paper.tsx`, `global.css` | `tests/report-wave2.test.ts`: page 2 whole and page 3 opening Chapter 1 on every case of the project report’s tests; four ratios to a row. The screen: eight figures four by two, both totals on one line |
| [x] | PR-34 | Chapter 5 PDF table: wrap "₹ lakh, unless stated" and "Capacity utilisation" cleanly where helpful, and omit empty capacity rows / empty Chapter 2 stub when lump-sum sales are used. | `engine/report-compose.ts`, `library/money.json`, `layout.ts` | `tests/report-wave2.test.ts`: no capacity row and no stub on yearly sales alone, in any copy; both kept with a product schedule |
| [x] | PR-35 | Fix PDF-wide narrow container width leaving uneven blank right margins (use full A4 printable width `493 pt`, stop Page 14 unnecessarily wrapping "Average without 2036-37, the last part year"). | `layout.ts` `measure`, `units`, `voice.ts`, `docx.ts` | `tests/report-wave2.test.ts`: every row of figures in Chapter 5 and Annexures A to F ends at the right edge (493 pt); Annexure D’s average on one line |
| [x] | PR-36 | Deduplicate the 11× repeated phrase "Cash available, less addition to margin for working capital" in Annexure E IRR table. | `site/src/report/document.ts`, `engine/report-compose.ts` | `tests/report-wave2.test.ts`: the words once in the PDF, Word and Excel copies, then a row a year |
| [x] | PR-37 | Fix remaining PDF/DOCX/Excel defects: Annexure A `Months of sales: 0.00` (must be integer months), missing `₹` and math operator glyphs, Annexure H column collisions/mid-number wrapping, and DOCX/Excel parity. | `document.ts`, `voice.ts` `SIGNS`, `layout.ts`, `docx.ts` `setWidths`, `xlsx.ts` `roomy`, `engine/prove/footing.ts`, `digest.ts` | `tests/report-wave2.test.ts`: whole months of sales (5, then 12 a year); no “Rs”, no hyphen for a minus and no box for a sign, on four cases; every amount in Annexure H whole up to ₹12 crore. Every Excel proof of `main` kept (`paper-counts`). The last year reads 12 months, not 7: the engine counts that year’s whole sales (D-POL-05) |

## Wave 3: Input Flow, Keyboard UX, Progressive Disclosure & Security

| Status | ID | Point (Rahul’s words) | Files changed | Verification note |
|---|---|---|---|---|
| [x] | PR-03 | Smart Enter key: jump to next empty cell → advance screen on last filled cell; highlight and warn on skipped mandatory cell; block held-down Enter (`e.repeat`) from skipping cells/screens. | `site/src/report/enter.ts`, `Report.tsx`, `site/src/fields.tsx` | Browser walk at 1280 px: a held Enter does nothing, a blank mandatory box keeps the cursor with "Input required.", an optional one is passed, the last box opens the next step |
| [x] | PR-04 | Progressive disclosure: hide "dues unpaid when return is filed" for "Start a new business"; badge optional Expert defaults clearly as `₹0 · Assumed`. | `site/src/report/choices.ts`, `model.ts`, `site/src/Dues.tsx`, `Report.tsx` | `tests/report-wave3.test.ts`: a new business is asked nothing of dues; yearly sales typed whole ask no full-capacity sales and stamp nothing provisional |
| [x] | PR-05 | Add "Other scheme" (ODOP, CM Yuva, Stand-Up India, State MSME, custom) + concise explainers/hints below questions (ON by default in Simple mode, toggleable in Expert mode). | `engine/other-scheme.ts`, `engine/data/schemes-other.json`, `site/src/report/Blocks.tsx`, `explain.ts` | `tests/report-wave3.test.ts`: ODOP’s scale at each tier and edge, CM Yuva at its most, no subsidy where a scheme has none, a typed share and limit; hints on in Simple, by choice in Expert |
| [x] | PR-07 | Show entered rupee figures below each cell in clean Lakh/Crore shorthand (`₹50 lakh`, `₹50.59 lakh`, `₹1.58 crore`), not verbose words. | `engine/util.ts` `shortRs`, `site/src/fields.tsx` | `tests/report-wave3.test.ts`: ₹50 lakh, ₹50.59 lakh, ₹1.58 crore, nothing under ₹10,000 |
| [x] | PR-08 | Hide Capital Subsidy completely when Government Scheme = None. | `site/src/report/choices.ts`, `offers.ts`, `Report.tsx` | `tests/report-wave3.test.ts`: no subsidy without a scheme, nor one left behind when the scheme is taken away |
| [x] | PR-12 | Rewrite stage-wise disbursal options into clear bank tranche language. | `site/src/LoanDraws.tsx`, `engine/loan.ts` `releaseShare`, `releaseAmount`, `engine/report-compose.ts` `releasesTable` | `tests/report-wave3.test.ts`: a release as a share or in rupees is the same; the paper’s releases add to the loan. The DSCR shares the words |
| [x] | PR-13 | Capture Primary Security (financed machinery/equipment/commercial vehicle/stocks + plant building) and clear civil works vs machinery split. | `engine/security.ts` `primarySecurity`, `Blocks.tsx`, `report-compose.ts` `securityTable` | `tests/report-wave3.test.ts`: civil mortgaged, machinery, vehicles and stock hypothecated, adding to the assets |
| [x] | PR-14 | Add optional Expert-mode Machinery Quotation schedule (vendor, model, qty, price, ref); skip photo uploads for v1. | `engine/quotes.ts`, `Blocks.tsx`, `report-compose.ts` `quotesTable`, `library/{money,documents}.json` | `tests/report-wave3.test.ts`: quantity × price and the total worked twice, against the machinery’s cost; the cost’s basis and the documents name them |
| [x] | PR-15 | Expand Collateral Security beyond property to include FD, LIC surrender value, NSC/KVP, third-party guarantee, and CGTMSE full/hybrid. | `engine/security.ts` `countedPapers`, `engine/data/security.json`, `engine/ratios.ts`, `offers.ts`, `library/documents.json` | `tests/report-wave3.test.ts`: a deposit, a policy and savings whole, gold bonds at 75%; `tests/report-compose.test.ts`: a document row for each |
| [x] | PR-16 | Fix lopsided box alignment on Product & Sales screen when "monthly quantity and price" is selected. | `site/src/report/Report.tsx`, `site/src/fields.tsx` `SelectField` | Browser walk at 390, 1024 and 1440 px: name with unit, quantity with price, on shared lines |
| [x] | PR-17 | Accept and normalize both `MM-YYYY` and `Nov 2028` formats in Sales Start Month. | `site/src/fields.tsx`, `Report.tsx` | Browser: 11-2028, Nov 2028, november 2028, 112028 and 2028-11 all read 11-2028; a wrong one says what to type |
| [x] | PR-18 | Place `(% of sales)` below "Materials and other variable costs" instead of beside it. | `site/src/report/Report.tsx` | Browser walk |
| [x] | PR-19 | Add plain-English explainer for "Materials and other variable costs" matching Fixed Costs. | `site/src/report/Report.tsx`, `explain.ts` | Browser walk |
| [x] | PR-20 | Add optional Number of Employees under Wages & Salaries in Cost by Head. | `Report.tsx`, `model.ts`, `engine/report-compose.ts` | `tests/report-compose.test.ts`: the people employed, on the paper only when given |
| [x] | PR-21 | Ask Business Name, Activity & Location at the beginning instead of ambushing with "3 questions left" after Running Costs. | `site/src/report/steps.ts`, `Report.tsx`, `answers.ts` | `tests/report-wave3.test.ts`: the business is read back first; `tests/report-page.test.ts`: never counted as a question left |

With it, on Rahul’s word: the PMEGP sentence states the loan applied for, the capital subsidy apart (`library/{cover-summary,close}.json`); and Wave 4’s engine, `engine/officer.ts`, the credit officer’s questions and three plans (`tests/officer.test.ts`), the questions already on their steps.

## Wave 4: Unified Fine-Tuning Cockpit, Inline Write-Up & Single-Truth Live Report

| Status | ID | Point (Rahul’s words) | Files changed | Verification note |
|---|---|---|---|---|
| [ ] | PR-23 | Make right-pane live report match the actual downloaded PDF report (single visual & data truth). | | |
| [ ] | PR-24 | Replace disjointed text below manual sliders with a crisp live sensitivity cushion readout (impact of sales drop, cost rise, ROI rise). | | |
| [ ] | PR-25 | Simplify Repayment Methods display into a compact comparison focused on lower total interest and passing benchmarks. | | |
| [ ] | PR-26 | Merge Choose Benchmarks directly into the panel below fine-tuning sliders using `−` / `+` steppers and `≤` / `≥` symbols (remove separate section). | | |
| [ ] | PR-27 | Merge Sensitivity directly into the same fine-tuning panel without cramming (remove redundant standalone section). | | |
| [ ] | PR-28 | Integrate Scenario Tester cleanly into the fine-tuning sliders (pin/compare versions inline). | | |
| [ ] | PR-29 | Display Write-up as styled editorial text with headings/subheadings inside an inline-editable auto-saved canvas. | | |
| [ ] | PR-30 | Integrate "Add your own chapters" cleanly at the bottom of the same editable write-up flow. | | |
| [ ] | PR-31 | Polish Cover picker, Report type, Download (PDF/Excel/Word/Print) & show all chapter bookmarks (not just 3) in the 3-pane shell. | | |
