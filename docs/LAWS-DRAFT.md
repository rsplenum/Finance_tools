# The rules every money figure must obey (draft)
What this is: the plain truths a banker or a CA would agree with, each with its source and a test a simulation can run on the engine's outputs.
Draft for Rahul to tick, cross or change, line by line. Written 28-11-2026; nothing here is in force until Rahul ticks it.

**Sources** (each quote below is copied from the source's own text; page = PDF page):
- **S1** Income-tax (No. 2) Bill, 2025, as passed by the Lok Sabha, PRS copy: https://prsindia.org/files/bills_acts/bills_parliament/2025/Bill_as_passed_by_LS_Income_Tax_(No.2)_Bill.pdf. A Bill, not the gazetted Act: a section number may differ (its s.200 and s.202 agree with Rahul's copy of the Act, D-DATA-20).
- **S2** Finance Bill, 2026 (Bill No. 3 of 2026): https://www.indiabudget.gov.in/doc/Finance_Bill.pdf. A Bill, not the Act as passed.
- **S3** RBI (Commercial Banks – Credit Facilities) Directions, 2025: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13156
- **S4** RBI Master Direction, Lending to MSME: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=11060
- **S5** ICAI, Compendium of Accounting Standards: https://resource.cdn.icai.org/46901asb36689asb-compendium.pdf
- **1961 Act**: its official text could not be opened (incometaxindia.gov.in 403, indiacode.nic.in failed). Every 1961 section below is the old number for the same rule, its text **to confirm**.

Kinds: **law** (an Act or RBI says so), **identity** (true by arithmetic), **practice** (bankers do it; no binding text read), **choice** (Rahul picks; options given).
Engine today: **obeys**, **breaks**, **not checked** (no test or not modelled), with file:line.

## 1. The rules

### Tax
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| T1 | Tax is on profit after all interest and depreciation; nil on a loss. | tax = taxOn(pbt − set-off) with pbt after interest and depreciation; tax ≥ 0; tax = 0 when taxable ≤ 0 | S1 s.32(b) (p.73) "interest paid in respect of capital borrowed for the purposes of business or profession"; 1961 s.36(1)(iii) | law | obeys, engine/dscr.ts:406, 413; simulated in all four tools, engine/laws.ts:28 `taxLaw`, tests/laws.sim.test.ts |
| T2 | Interest added to a loan (holiday, funded interest) is not "paid": no deduction in the year it is added. | each year, interest deducted for tax ≤ interest paid in cash that year (+ added interest repaid that year, T3); over the loan, Σ deducted = Σ paid | S1 s.37(4) (p.84) "is converted into a loan or advance ... by which the liability to pay is deferred to a future date, then it shall not be deemed to have been actually paid"; s.37(1) "only in the tax year in which such sums are actually paid"; 1961 s.43B Expl 3C/3D | law | obeys, engine/dscr.ts:395-446 (`released`, D-POL-29, DSCR8a): added interest deducted only as the instalments repay it; simulated in the DSCR and the report, engine/laws.ts:49 `addedInterestLaw`, tests/laws.sim.test.ts:83 |
| T3 | Added interest becomes deductible in the year the instalments repay it. | Σ over the loan of interest deducted = Σ interest charged; none lost, none twice | S1 s.37(1) as T2. How an instalment splits between added interest and the loan is not in the text | law + choice: (a) instalments repay added interest first; (b) pro rata; (c) last | obeys, earliest added first (D-POL-29), engine/dscr.ts:395-410; nothing lost or deducted twice, simulated by engine/laws.ts:49, tests/laws.sim.test.ts:83. The split's choice stays Rahul's (§4) |
| T4 | Interest before an asset is first put to use goes to the asset's cost and comes back only as depreciation. | interest dated before first use never in a year's pbt; asset cost for tax = price + that interest; its depreciation from the year of use | S1 s.32(b)(i) (p.73) "shall not include interest on capital borrowed for acquisition of an asset, whether capitalised in the books of account or not, for any period beginning from the date the capital was borrowed ... till the date that asset was first put to use"; s.39(4) Table Sl.13 (p.88); 1961 s.36(1)(iii) proviso, s.43(1) Expl 8 | law | **breaks**, engine/report.ts:405, 434, 449 (spread over 5 years as preliminary, deducted via nonCash at engine/dscr.ts:406) |
| T5 | Bank interest, term loan or working capital, is deductible only when paid, or paid by the return's due date. | interest deducted in year t ≤ interest paid in t or by the due date after t | S1 s.37(2)(e) (p.83) "interest on loans or advances or borrowings from specified financial entities"; s.37(3) "paid after the end of the tax year ... but on or before the due date of filing of return ... shall be allowed in such tax year"; s.37(7) "a scheduled bank or a co-operative bank"; 1961 s.43B(d),(e) | law | obeys by the stated convention that interest is paid monthly (D-POL-02), apart from T2 |
| T6 | Taxes, duties and the employer's PF/gratuity dues unpaid at year end are deductible only when paid. | a due unpaid past the return date is out of that year's deduction | S1 s.37(2)(a) "tax, duty, cess, surcharge or fee, by whatever named called, levied under any law in force"; (b) "contribution of the employer to a provident fund or superannuation fund or gratuity fund"; 1961 s.43B(a),(b) | law | obeys as a stated assumption (LAW1): engine/data/defaults.json:186 `taxedAsBooked`, said in the same words beside the tax on the report, the CMA and the projections (engine/tax.ts:119 `withTaxedAsBooked`); asked (LAW1c): one sum, the year it is for and the year paid (or after the years shown), under More options in all four tools (`site/src/Dues.tsx`), added back in the year owed and off in the year paid by the one `duesAddBack` (engine/tax.ts), worked again by `duesCheck` (engine/dscr-check.ts), before the partners' book profit; simulated, engine/laws.ts `duesLaw` (a running balance), tests/laws.sim.test.ts; hand-checked in tests/dues.test.ts |
| T7 | Tax depreciation is a percentage of the written-down value of each block, at the prescribed rate. | dep(t) = rate × (WDV(t) + additions); WDV(t+1) = WDV(t) + additions − dep(t) ≥ 0 | S1 s.33(3)(a) (p.76) "such percentage of its written down value, as may be prescribed"; s.41 (WDV); 1961 s.32(1)(ii), s.43(6). Rates (10%, 15%...) in the Rules' Appendix I: **to confirm** | law | obeys in the report, engine/report.ts:437-447; the DSCR tool taxes on the typed book depreciation (engine/data/defaults.json, a stated assumption) |
| T8 | Half the rate when an asset is bought in the year and used under 180 days. | dep = rate/2 × cost only for assets bought that year and used < 180 days; full rate on older ones | S1 s.33(4) (p.76) "restricted to 50% of the prescribed rate, if such asset ... is–– (a) acquired ... during the tax year; and (b) put to use ... for less than one hundred and eighty days"; 1961 s.32(1) second proviso | law | obeys for a new unit, engine/report.ts:412-415; halves every head in year 1, including any bought earlier (errs low) |
| T9 | No depreciation on land, nor on an asset not yet used in the business. | land head dep = 0; dep = 0 before first use | S1 s.33(1) (p.76) "owned wholly or partly by the assessee and used wholly and exclusively for the purposes of the business"; land is not a listed asset: **to confirm** in Rules | law | obeys, engine/data/report.json (land 0) |
| T10 | A company on the concessional rate pays 22% + 10% surcharge + 4% cess = 25.168%. | taxOn(x, company) = 0.25168 × x for x > 0 | S1 s.200(1) (p.244) "the income-tax payable for a tax year shall be at the rate of 22%, at the option of a person being a domestic company"; S2 s.2(12) Table Sl.9 (p.43) "200 or 201. Every domestic company. 10%"; S2 s.2(15) (p.47) "calculated at the rate of 4% of such income-tax and surcharge"; 1961 s.115BAA | law | obeys, engine/tax.ts:52-61; checked, engine/laws.ts:188 `taxFunctionLaw`, tests/laws.sim.test.ts:209 |
| T11 | A firm or LLP pays 30%, + 12% surcharge above ₹1,00,00,000, + 4% cess. | taxOn(x, firm) = 0.312 × x up to ₹1,00,00,000; marginal relief above | S2 Part III Para C (p.138) "In the case of every firm,— ... On the whole of the total income 30%"; Para F Sl.4 (p.140) "Every firm or local authority. Where the total income exceeds ₹ 10000000, at the rate of 12%" | law | obeys, engine/tax.ts:52-61; checked, engine/laws.ts:188 |
| T12 | A proprietor pays the new-regime slabs; no tax up to ₹12,00,000 (rebate up to ₹60,000), with relief just above. | taxOn(12,00,000) = 0; tax just above ₹12,00,000 ≤ income above it; tax rises with income | S1 s.202(1) Table (p.247) "Upto ₹400000 Nil; ₹400001 to ₹800000 5% ... Above ₹2400000 30%"; s.156(2)(a) (p.206) "the income does not exceed twelve lakh rupees, 100% of the income-tax payable or ₹ 60000, whichever is less"; 1961 s.115BAC, s.87A | law | obeys, engine/tax.ts:40-45; checked, engine/laws.ts:188 (the rise in tax before cess never above the rise in income) |
| T13 | A firm deducts partners' interest only up to 12% simple, and working partners' pay only up to the limit on book profit. | interest to partners ≤ 12% of capital; pay ≤ max(₹3,00,000, 90% of first ₹6,00,000 of book profit) + 60% of the rest | S1 s.35(e) (p.80) "on interest to any partner as authorised by the partnership deed, exceeding 12% simple interest per annum"; "on the first ₹600000 of the book profit or in case of a loss, ₹300000 or at the rate of 90% of the book profit, whichever is higher; (B) on the balance of the book profit, at the rate of 60%"; 1961 s.40(b) | law | modelled (LAW1): engine/tax.ts:125 `partnersPayAllowed`, `partnersAddBack` (engine/data/tax.json `partners`, hand-checked in tests/tax.test.ts); asked in LAW1b (Rahul, 29-11-2026: "ask them"): a firm's pay, interest and the deed's rate under More options in the DSCR, the project report, the projections and the CMA (`site/src/Partners.tsx`, `partnersIn`), added back before each year's tax through `partnersAddBack` in every tool (tests/partners.test.ts, tests/partners-page.test.ts; held by T13 in tests/laws.sim.test.ts); the add-back line shows where the profit is worked, and the stated assumption `taxedAsBooked` says it in the partners' words once given (`taxedAsBooked`, engine/tax.ts) |
| T14 | A business loss is set off only against business profit, for 8 years, before unabsorbed depreciation. | set-off ≤ business profit; a loss older than 8 years is lapsed, never set off; business loss used before unabsorbed depreciation | S1 s.112(1) (p.168) "be set off against the profits and gains, if any, of any business or profession"; s.112(2) "for more than eight tax years"; s.112(3) (p.169) "effect shall first be given to the provision of this section"; 1961 s.72 | law | obeys, engine/tax.ts:164-178; simulated, engine/laws.ts:80 `setOffLaw`, tests/laws.sim.test.ts |
| T15 | Unabsorbed depreciation carries forward with no time limit. | depreciation part of a loss never lapses | S1 s.33(11)(b) (p.77) "shall be added to the allowable deduction ... for the succeeding tax year ... and so on for the succeeding tax years"; 1961 s.32(2) | law | obeys, engine/tax.ts:165-178; simulated, engine/laws.ts:80 |
| T16 | Preliminary expenses: one-fifth a year for 5 years, only the listed kinds, capped at 5% of the cost of the project. | Σ allowed ≤ 5% × cost of project; each year ≤ 1/5; interest and guarantee fee not in it | S1 s.44(1) (p.92) "one-fifth of such expenditure for each of the five successive tax years"; s.44(2) the list (project report, feasibility, market survey, engineering, legal...); s.44(4) (p.93) "restricted to 5%— (a) of the cost of the project"; 1961 s.35D | law | **breaks**, engine/report.ts:434, 449 (no 5% cap; interest and fee before start put in it) |
| T17 | Principal repaid is never a cost, for books or tax. | pbt unchanged when the same loan is repaid faster | Arithmetic of the profit and loss | identity | obeys, engine/dscr.ts:406; simulated, engine/laws.ts:63 `profitLaw` |

### Interest and loans
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| L1 | A loan repays exactly what was drawn plus what was added. | Σ principal = amount + Σ added; last balance = 0 (to the rupee) | Arithmetic | identity | obeys, engine/loan.ts:214; simulated, engine/laws.ts:111 `scheduleLaw`, tests/laws.sim.test.ts |
| L2 | Each year, interest charged = interest paid + interest added. | per FY: interest = paid + added; balance(t+1) = balance(t) + added − principal | Arithmetic | identity | obeys, engine/loan.ts:203-207, 223-230; simulated, engine/laws.ts:111 |
| L3 | In a holiday no principal is repaid; its interest is paid or added; instalments = (tenure − holiday) ÷ period. | principal = 0 in holiday months; count of instalments = (tenure − holiday)/period | Bank practice; D-POL-02, D-POL-13 | practice | obeys, engine/loan.ts:55, 203-207 |
| L4 | A running loan's interest is a cost before tax; a lump EMI with no split saves no tax. | with terms: interest in pbt; lump EMI: DSCR ≤ the same loan by its terms | D-POL-18 | choice: (a) by terms (default when known); (b) lump EMI, errs low | obeys, engine/dscr.ts:405 |

### Cash and DSCR
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| D1 | Working-capital interest is a cost, never added back, never debt service. | changing WC interest moves cash available by −(1 − tax rate) × change, debt service by 0 | Common bank method; dscr.json preset `term-loans` | practice; option `all-borrowings` is a choice | obeys by default, engine/data/dscr.json |
| D2 | A year with no instalment is "not counted", never 0.00. | service = 0 ⇒ counted = false and no ratio | Common method | identity | obeys, engine/dscr.ts:309; simulated, engine/laws.ts:136 `dscrLaw`, tests/laws.sim.test.ts |
| D3 | The average DSCR is total cash available ÷ total debt service over counted years. | average = Σ available ÷ Σ service; never the mean of rounded ratios | Common method | practice; `mean` of yearly ratios is a choice | obeys, engine/dscr.ts:294-295; simulated, engine/laws.ts:136 |
| D4 | Interest added in a year is added back to cash and is not debt service that year; it is served later inside principal. | year with added A: available includes +A, service excludes A; Σ service over loan = amount + Σ paid interest + Σ added | Arithmetic of the schedule (D-POL-16, cash side) | identity | obeys, engine/dscr.ts:415-417; simulated (LAW1c), engine/laws.ts `dscrCashLaw`, tests/laws.sim.test.ts |
| D5 | Cash available − debt service = PAT + depreciation + non-cash − principal; the report's change in cash = that − rise in working capital + funds in − assets bought. | each year both sides equal to the rupee | Arithmetic | identity | obeys by construction, engine/report.ts:517-523; simulated, engine/laws.ts:178 `cashLaw`, tests/laws.sim.test.ts:118; simulated across the DSCR and the report (LAW1c), engine/laws.ts `dscrCashLaw`, `reportCashLaw` (interest added counted in cash available and out of funds in) |
| D6 | DSCR is per financial year, whole year's income against that year's instalments. | a loan drawn in month m: year 1 counts all 12 months' profit | D-POL-05 | choice: (a) FY whole year (now); (b) loan years from drawdown | obeys, engine/dscr.ts:297-330 |

### Project report
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| P1 | The balance sheet balances every year. | assets = liabilities, each year, to the rupee | Arithmetic | identity | obeys, engine/report.ts:564 (blocks the report); simulated in the report, the CMA and the projections, engine/laws.ts:164 `balanceLaw` |
| P2 | Sources of funds = uses (cost of project). | promoter + loan + subsidy + unsecured + added interest = cost | Arithmetic | identity | obeys by construction, engine/report.ts:473 (promoter is the remainder: check it is ≥ 0); simulated, engine/laws.ts:169 `financeLaw`, tests/laws.sim.test.ts:118 |
| P3 | Net block and preliminary left roll forward. | closing = opening + additions − written off, never < 0 | Arithmetic | identity | obeys, engine/report.ts:522 |
| P4 | In the books, borrowing cost before a qualifying asset is ready goes to its cost; start-up costs are expensed when incurred. | books: no preliminary asset for start-up costs; IDC in fixed assets | S5 AS 16 ¶6 "Borrowing costs that are directly attributable to the acquisition, construction or production of a qualifying asset should be capitalised as part of the cost of that asset"; AS 26 ¶56(a) "expenditure on start-up activities (start-up costs) ... preliminary expenses incurred in establishing a legal entity" recognised as an expense | law (for the accounts) + choice: banks' report format often still amortises | **breaks** AS 26, engine/report.ts:449 (amortised over 5 years in the books) |
| P5 | Books' depreciation may differ from tax depreciation; tax uses tax's. | tax computed on T7's depreciation whatever the books show | Practice; T7 | practice | report uses income-tax rates for both, engine/report.ts:437-447 (fine for a bank report; say so) |

### CMA and working capital
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| C1 | The method of sizing working capital is the lender's, by its board policy. | the method is named on every CMA | S3 ¶144 "A bank shall sanction working capital limits ... only after proper appraisal of their credit needs and in accordance with the Board approved policy" | choice: (a) turnover; (b) Tandon second method 75% × CA − OCL; (c) first method 75% × (CA − OCL); (d) cash budget | turnover only, engine/cma.ts:200-203; second method in the report, engine/report.ts:239 |
| C2 | At the second-method limit, the current ratio is 1.33. | limit = 0.75 × CA − OCL ⇒ CA ÷ (OCL + limit) = 1.33 | Arithmetic of Tandon's method; the 25% own share is practice (no RBI text read) | identity | obeys, engine/report.ts:239; the CMA's benchmark is Rahul's 1.10 / 1.00 (engine/data/ratios.json) |
| C3 | Turnover method: need 25% of sales, bank up to 20%, own at least 5%, for limits up to ₹5,00,00,000. | limit ≤ 20% × sales and ≤ need − 5% × sales; limit ≤ ₹5,00,00,000 | S4 ¶6.1 "All scheduled commercial banks were advised vide our circular RPCD.PLNFS.BC.No. 61/06.0262/2000-01 dated March 2, 2001 to implement the Nayak Committee Recommendations"; the 25%, 20% and ₹5 crore: **to confirm** (not printed in S4) | practice | obeys, engine/cma.ts:200-203 |

### Eligibility
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| E1 | A home loan is capped by LTV: 90% up to ₹30,00,000, 80% to ₹75,00,000, 75% above, on value without stamp duty and registration. | loan ≤ LTV × (cost − stamp duty − registration) | S3 ¶111 "The bank shall abide by the following Loan to Value (LTV) ... Up to ₹30 lakh ... > 80 and ≤ 90 ... Above ₹30 lakh & up to ₹75 lakh ≤ 80; Above ₹75 lakh ≤ 75"; ¶113 "shall not include stamp duty, registration and other documentation charges in the cost" | law | obeys, engine/eligibility.ts:559-578 (`rbiCeiling`, `capOf`, ELIG2): a home loan is the lower of the margin's cap and RBI's band |
| E2 | How much of income may go to EMIs (FOIR, take-home) is the lender's own norm. | the norm is named and editable | No RBI ceiling read | choice: Rahul's 40% up to ₹15,00,000 a year, ₹50,000 a month take-home above (engine/data/eligibility.json, unverified) | obeys his choice |

### Across tools
| # | Rule | Test | Source | Kind | Engine today |
|---|---|---|---|---|---|
| X1 | The same loan gives the same schedule, interest and tax in the DSCR and the report. | same inputs ⇒ same year figures in both | Arithmetic | identity | obeys, engine/report.ts:455 (planStatement); simulated, tests/laws.sim.test.ts:118 |
| X2 | The CMA's term-loan interest and due-in-12-months agree with the loan's schedule. | CMA year interest = schedule FY interest; due = next FY principal | Arithmetic | identity | not checked (CMA figures are typed from books) |
| X3 | One tax function for every tool. | same profit, same borrower ⇒ same tax in DSCR, report, projections, CMA | Arithmetic | identity | obeys (LAW1), engine/cma-ahead.ts:141 and engine/cma-plan.ts (the sales lever): the CMA's years ahead taxed by `taxOn` when who runs the business is given, under More options (site/src/cma/Cma.tsx:108; carried from the projections, site/src/projections/model.ts `cmaFrom`); the books' share only when not said, and the rule says so; simulated, tests/laws.sim.test.ts:159, 182 |

## 2. When each item counts

| Item | Books charge it | Tax allows it (2025 Act; 1961) | Cash moves |
|---|---|---|---|
| Term-loan interest paid in the year | the year | the year paid, or by the return date (s.37(2)(e),(3); s.43B) | monthly with instalments |
| Interest added in a holiday | the year added | when instalments repay it (s.37(4); s.43B Expl 3C/3D) | inside later instalments |
| Interest before the asset is first used | to asset cost (AS 16) | in asset cost, then depreciation (s.32(b)(i), s.39(4) Sl.13; s.36(1)(iii) proviso, s.43(1) Expl 8) | when paid, or added |
| Working-capital interest | the year | the year paid or by return date (s.37(2)(e)) | monthly |
| Principal repaid | never | never | each instalment |
| Book depreciation | over the asset's life | not allowed as such | never |
| Tax depreciation | not in books | WDV at prescribed rate, half if < 180 days (s.33; s.32) | never |
| Preliminary expenses | when incurred (AS 26) | 1/5 a year for 5 years, cap 5% (s.44; s.35D) | when spent, before start |
| Taxes, duties, PF dues unpaid at year end | the year | when paid (s.37(2)(a),(b); s.43B) | when paid |
| Partners' interest and pay | the year | up to 12% / the book-profit limit (s.35(e); s.40(b)) | as drawn |
| Business loss | the year | set off for 8 years, business only (s.112; s.72) | never |
| Unabsorbed depreciation | none | carried with no limit (s.33(11); s.32(2)) | never |
| Guarantee fee before start | the year (or asset cost) | a business cost when paid; not s.44 (to confirm) | when paid |
| Running loan, lump EMI | interest the year | interest the year paid | monthly |
| Income-tax itself | the year | never a deduction | advance tax in the year, rest on filing |

## 3. Breaks today, worst first
1. **Fixed** (DSCR8a, D-POL-29; T2 now obeys). engine/dscr.ts:404-406: a holiday's added interest is deducted for tax in the year added (T2, D-POL-16); early tax and DSCR too favourable. Same path for running loans (`u.added`) and for the report through planStatement (engine/report.ts:455).
2. engine/report.ts:405, 434, 449 with engine/dscr.ts:406: interest (and guarantee fee) before first sales spread over 5 years as preliminary for tax, instead of asset cost and depreciation (T4); tax wrong in years 1 to 5.
3. engine/report.ts:434, 449: preliminary expenses with no 5% cap and unlisted items in them (T16); can overstate tax deductions.
4. **Fixed** (ELIG2; E1 now obeys). engine/eligibility.ts: no LTV cap (E1); a home loan from income alone can exceed what RBI lets a bank lend on the property.
5. **Fixed** (LAW1; X3 now obeys). engine/cma-ahead.ts:135: CMA years ahead taxed at last year's share, not by borrower (X3); differs from the projections and DSCR on the same profit.
6. engine/data/defaults.json: the DSCR tool taxes on flat book depreciation, not tax WDV (T7); a stated assumption, but not the law.
7. **Modelled and asked** (LAW1, LAW1b; T13). A firm's partners' interest and pay are asked under More options and the part above the limits is added back before the tax; left blank, the stated assumption says they are within the limits.
8. **Done** (LAW1c; T6). Statutory dues unpaid at the return's date asked under More options in every tool; left blank, the stated assumption `taxedAsBooked` stands.
9. engine/report.ts:412-415: half rate on every head in year 1, even assets bought earlier (T8); errs low, minor.
10. engine/report.ts:449: the books amortise preliminary expenses; AS 26 expenses them (P4); a format choice for Rahul.

## 4. Not settled
- The 1961 Act's text was not read (official sites refused); its section numbers are the known old ones, quotes to confirm.
- The 2025 Act sections are from the Bill as passed by the Lok Sabha; the gazetted numbering may differ.
- Depreciation rates (Rules, Appendix I), the Nayak 25% / 20% / ₹5 crore and Tandon's 25% own share: to confirm from source text.
- T3: how an instalment is split between added interest and the loan for tax: Rahul or a CA to choose.
- The company's 10% surcharge and the firm's rates are from the Finance Bill, 2026, not the Act as passed.
