# Independent forensic audit: DSCR statement, Tripadi Enterprises

An outside analysis Rahul sent on 28-11-2026 (from his .docx), of the DSCR paper our tool made for a fictional case: ₹4,22,30,000 at 9%, a 12-month holiday with interest added to the loan, 108 EMIs, a company taxed at 25.168%. Kept whole, cleaned to markdown: the formulas that came through as TeX are written out, and the citation chips of the original ("DSCR statement - Tripadi Enterprises.pdf", "Income Tax Department+1", "Ministry of Corporate Affairs+1", "High Court of Tripura+1") are kept as *(cites: …)*. The lender it named, typed on the paper itself (page 1), is written [the lender] here: no bank is named in this repo (Rahul, 29-11-2026). No PAN, GSTIN, customer data or bank-internal material is in it. Every point is in `docs/REVIEW-LEDGER.md`, review D-12, with our check of it; the build is `docs/rows/DSCR8.md`.

---

I have reviewed the complete eight-page statement and independently reconstructed its loan amortisation, annual financial projections, tax calculations and DSCR calculations.

**My overall finding:** The loan amortisation mathematics is substantially correct, but the statement has material weaknesses in its accounting presentation, tax assumptions, cash-flow methodology and underlying financial projections. It should not be treated as a bank-ready DSCR assessment in its present form.

There is an especially important finding: the reported minimum DSCR is 1.25, but the underlying calculation has virtually no headroom. A relatively small change in tax treatment or operating assumptions can cause it to fall below 1.25.

I will distinguish between:

- **Definite error:** Something demonstrably incorrect or inconsistent in the statement.
- **Methodological weakness:** A calculation that may be mathematically correct but does not adequately measure repayment capacity.
- **Conditional legal/accounting issue:** Correctness depends on the borrower's constitution, applicable accounting framework, loan purpose or tax election.
- **Missing information:** An assumption that cannot be independently substantiated.

## 1. Executive findings

| Measure | Value |
|---|---|
| Actual lowest annual DSCR, reconstructed (FY 2028-29) | **1.2502** |
| Cash available | ₹93.85 lakh |
| Debt service | ₹75.07 lakh |
| Required cash at 1.25 | ₹93.84 lakh |
| Surplus over requirement | ₹1,358 |
| Average DSCR reported | 1.87 |
| Average excluding final part-year | 1.74 |
| Requested loan | ₹4,22,30,000 |
| Maximum loan shown | ₹4,22,36,826 |

The ₹1,358 surplus is the most important number in this report. The displayed DSCR of 1.25 gives an impression of meeting the benchmark, but the margin is practically zero.

### Summary of the principal findings

| Area | Finding |
|---|---|
| EMI calculation | Correct under stated monthly compounding |
| Moratorium interest | Arithmetic correct; accounting/tax treatment needs verification |
| Annual principal and interest | Substantially correct |
| Annual PAT calculations | Arithmetic correct under assumed tax rate |
| Average DSCR | Arithmetic correct, but interpretation needs qualification |
| Tax rate | Unsubstantiated; legal regime and eligibility not established |
| Working capital | Incomplete treatment |
| Depreciation | Unsupported and potentially materially understated |
| Cash available | Does not represent a complete cash-flow forecast |
| Revenue/profit projections | Unsupported assumptions |
| Accounting standards | No framework or borrowing-cost policy identified |
| Bank appraisal suitability | Insufficient supporting information |

## 2. Independent verification of loan mathematics

The statement provides the following loan terms:

- Loan: ₹4,22,30,000
- Interest: 9% annually
- Monthly interest calculation
- Moratorium: 12 months
- Interest during moratorium: added to loan
- Repayment: 108 monthly EMIs
- First EMI: December 2027
- Last EMI: November 2036

These terms are set out on pages 2 and 6–8. *(cites: the statement)*

### 2.1 Interest during moratorium

The model uses r = 9% ÷ 12 = 0.75%. Monthly compounding is applied to the outstanding balance.

P₁₂ = 42,230,000 × (1.0075)¹²

| | |
|---|---|
| Original principal | ₹4,22,30,000 |
| Interest capitalised | ₹39,61,465 |
| Principal after moratorium | ₹4,61,91,465 |

This is mathematically correct.

However, the effective annual interest rate is (1.0075)¹² − 1 = 9.38%.

Therefore, the statement's 9% annual rate is actually being implemented as approximately 9.38% effective annual interest during the moratorium.

This is not necessarily incorrect. It depends on the sanction terms.

**Required clarification:** Does [the lender] actually intend monthly compounding of unpaid moratorium interest? The model should not assume this without confirmation.

### 2.2 EMI calculation

Using the post-moratorium principal:

EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)

where P = ₹4,61,91,465, r = 0.0075, n = 108.

Mathematics verified: **₹6,25,566.79**, monthly EMI before rupee rounding. This matches the statement.

### 2.3 Total repayment

| Particulars | Amount |
|---|---|
| Original loan | ₹4,22,30,000 |
| Capitalised moratorium interest | ₹39,61,465 |
| Total principal repaid | ₹4,61,91,465 |
| Interest during EMI period | ₹2,13,69,749 |
| Total repayment | ₹6,75,61,214 |

The figures reconcile with the monthly amortisation schedule.

### 2.4 Annual amortisation verification

I reconstructed the monthly schedule and grouped it into financial years.

| Financial year | Principal (₹ lakh) | Interest (₹ lakh) | DSCR debt service (₹ lakh) |
|---|---|---|---|
| 2026-27 | 0 | 12.81 | 0 |
| 2027-28 | 11.29 | 40.53 | 25.02 |
| 2028-29 | 35.97 | 39.10 | 75.07 |
| 2029-30 | 39.35 | 35.72 | 75.07 |
| 2030-31 | 43.04 | 32.03 | 75.07 |
| 2031-32 | 47.07 | 27.99 | 75.07 |
| 2032-33 | 51.49 | 23.58 | 75.07 |
| 2033-34 | 56.32 | 18.75 | 75.07 |
| 2034-35 | 61.60 | 13.46 | 75.07 |
| 2035-36 | 67.38 | 7.69 | 75.07 |
| 2036-37 | 48.40 | 1.65 | 50.05 |

**Conclusion:** I have not found a material arithmetic error in the monthly loan amortisation or the annual principal/interest schedule.

That is an important distinction: the problem is not principally the EMI formula. The bigger problems lie in the financial information being fed into the DSCR calculation.

## 3. Financial statement and DSCR calculation audit

This is where the more consequential problems begin.

### 3.1 The underlying calculation of profit is arithmetically correct

The statement uses: PBT = PBDIT − Depreciation − Term-loan interest − WC interest.

For FY 2028-29:

| Particulars | Amount |
|---|---|
| Profit before interest, depreciation and tax | ₹1,21,00,000 |
| Depreciation | ₹10,00,000 |
| New term loan interest | ₹39,09,627 |
| Working capital interest | ₹12,10,000 |
| Profit before tax | ₹59,80,373 |
| Tax at 25.168% | ₹15,05,140 |
| Profit after tax | ₹44,75,233 |

The arithmetic is correct. *(cites: the statement)*

However, the correctness of the inputs is a different question.

### 3.2 The cash available formula

The statement uses: CA = PAT + Depreciation + Other non-cash charges + Term-loan interest.

This is a recognised conventional cash-accrual approach to calculating DSCR.

The debt service denominator is: DS = Principal + Term-loan interest.

There is no inherent mathematical error in this formula. But there are three important qualifications.

**Problem A: Cash accrual is not necessarily actual free cash flow.**

PAT plus depreciation and interest does not automatically represent cash available to repay the bank. The calculation ignores:

- Increase in inventory.
- Increase in trade receivables.
- Reduction or increase in trade payables.
- Additional working capital requirements.
- Capital expenditure.
- Maintenance expenditure.
- Dividends and proprietor/partner withdrawals, where applicable.
- Other cash obligations.
- Timing differences between accounting income, tax expense and actual cash receipts/payments.

For a business growing 10% annually, incremental working capital can consume a substantial amount of cash.

The model has no working-capital movement schedule. This is a major weakness.

**Problem B: Interest is treated inconsistently in its presentation.**

The statement deducts interest from PBT and then adds it back in the cash-available calculation. That is acceptable for the ordinary term-loan interest adjustment.

However, it puts capitalised moratorium interest under "Other non-cash charges (amortisation, amounts written off)". The amounts are:

| Year | Amount |
|---|---|
| 2026-27 | ₹12,81,224 |
| 2027-28 | ₹26,80,241 |
| Total | ₹39,61,465 |

These amounts are not amortisation or amounts written off. They are accrued interest added to the loan principal.

The calculation can be reconciled, but the description is misleading. It should have a separate line:

**Add: Unpaid interest capitalised into the loan balance.**

This is particularly important because the same amounts are included in the outstanding loan and ultimately repaid as principal. See pages 2–3 and 6. *(cites: the statement, twice)*

**Problem C: Working capital interest is treated asymmetrically.**

The statement deducts working capital interest while calculating PAT, but does not include working capital interest in debt service.

This produces a term-loan-only DSCR, with cash available already reduced by working capital interest.

That is a potentially conservative approach, but the report should explicitly say so.

If the objective is to establish the business's ability to service all lenders, a separate global debt-service calculation is required.

### 3.3 The part-year DSCR problem

There is an important issue with the average DSCR. Look at these two financial years:

| Particulars | FY 2027-28 | FY 2036-37 |
|---|---|---|
| Cash available | ₹86.80 lakh | ₹177.62 lakh |
| EMI months | 4 | 8 |
| Debt service | ₹25.02 lakh | ₹50.05 lakh |
| Reported DSCR | 3.47 | 3.55 |

The numerator contains the entire financial year's cash accrual, but the denominator contains only four and eight months of instalments, respectively.

This is not necessarily wrong for a financial-year DSCR. Cash generated before the first EMI can be accumulated and used for repayment.

However, it creates a problem when interpreting the aggregate average as coverage over the actual 108-month repayment period.

The repayment period is December 2027 to November 2036. The cash accrual included in the aggregate calculation also includes:

- April–November 2027, before EMI repayment begins.
- December 2036–March 2037, after the loan is fully repaid.

That is effectively 12 months of business cash accrual outside the 108-month EMI period. The reported average therefore benefits from cash accrual outside the actual loan repayment window.

For illustration, if cash accrual is prorated evenly within each financial year:

| Measure | Average DSCR |
|---|---|
| Reported average | 1.87 |
| Reported average excluding final part-year | 1.74 |
| Illustrative average aligned to 108 EMI months | 1.70 |

The 1.70 calculation assumes uniform monthly cash accrual and is a diagnostic comparison, not a replacement for a monthly cash-flow forecast.

My recommendation is to show both:

1. Financial-year DSCR, using actual annual cash accrual and debt service.
2. Repayment-period aggregate DSCR, using cash flows aligned to the actual loan repayment dates.

Do not present 1.87 without explaining the part-year effect.

### 3.4 Minimum DSCR is extraordinarily sensitive

Let's examine the minimum year again. FY 2028-29:

DSCR = 93,84,860 ÷ 75,06,802 = 1.25018

For 1.25 coverage, required cash is 75,06,802 × 1.25 = 93,83,502.

Surplus: 93,84,860 − 93,83,502 = **₹1,358**.

**Almost zero safety margin.** A small change in any of these will push the DSCR below 1.25:

- Tax rate.
- EBITDA.
- Depreciation.
- Interest.
- Working capital interest.
- Additional expenses.
- Actual loan disbursement date.

This means that the statement's claim of meeting the minimum benchmark is technically correct under its assumptions, but commercially fragile.

## 4. Taxation audit: a significant conditional problem

Page 5 specifies: "Tax rate (%) – Worked out for a company: 25.168%." *(cites: the statement)*

The rate is mathematically identifiable: 22% × 1.10 × 1.04 = 25.168%.

It corresponds to the 22% domestic-company concessional tax regime, with 10% surcharge and 4% health and education cess.

However, there are several problems.

### 4.1 The company must qualify for the concessional regime

A company cannot simply be assigned this rate without establishing its eligibility and tax election. The relevant requirements include the prescribed conditions concerning deductions and exemptions.

The model does not establish:

- Whether the borrower is a domestic company.
- Whether it has opted for the concessional regime.
- Whether it satisfies the applicable conditions.
- Whether it has accumulated losses or unabsorbed depreciation.
- Whether its tax depreciation differs from accounting depreciation.

The Income Tax Department describes the 22% rate, surcharge and cess and the associated conditions. *(cites: Income Tax Department)*

**Important date-specific issue:** This statement was prepared on 28 November 2026 and forecasts FY 2026-27 onwards. The Income-tax Act, 2025 came into force on 1 April 2026, replacing the 1961 Act for tax years beginning on or after that date. The report should therefore identify the applicable tax-year provisions and not merely rely on an old section reference or a generic company tax rate. *(cites: Income Tax Department)*

I am not saying that 25.168% is necessarily the wrong effective rate. I am saying its applicability has not been established.

### 4.2 The tax calculation assumes book profit equals taxable profit

Every year: Tax = PBT × 25.168%.

This is an assumption, not a complete tax computation. A proper calculation should consider:

- Depreciation under the applicable accounting framework.
- Depreciation under income-tax provisions.
- Disallowable expenditure.
- Allowable interest.
- Brought-forward business losses.
- Unabsorbed depreciation.
- Other deductions and exemptions.
- MAT, where applicable.
- Deferred tax, where relevant to accounting profit.

A flat percentage of accounting PBT can be used as a preliminary forecasting shortcut, but it should not be represented as a verified tax liability.

### 4.3 Capitalised interest may have a different tax treatment

This is particularly important.

The model deducts capitalised moratorium interest when calculating PBT and thereby obtains a tax benefit.

But the tax treatment of interest depends on the purpose of the borrowing and the asset's status. Where interest relates to acquisition of an asset, the tax deduction during the period before the asset is first put to use can be restricted, with implications for the asset's tax cost.

For FY 2026-27 onwards, the corresponding provisions of the new Income-tax Act must be checked.

The statement does not disclose:

- Purpose of the ₹4.22 crore borrowing.
- Whether it finances an existing business or a new asset.
- Whether the financed asset is already in use.
- Whether it is under construction.
- Whether the borrowing is for working capital or capital expenditure.

Consequently, the tax benefit assumed on the ₹39.61 lakh moratorium interest cannot be accepted without further evidence.

### 4.4 Sensitivity of DSCR to tax rate

Consider FY 2028-29. Using the same financial projections, but changing only the assumed tax rate:

| Assumed effective tax rate | Approximate DSCR |
|---|---|
| 25.168% | 1.2502 |
| 26.00% | 1.2436 |
| 27.82% | 1.2291 |
| 31.20% | 1.2021 |

Illustrative sensitivity only. These rates are not assertions about the borrower's actual tax liability; the correct rate depends on its legal status, tax regime and taxable income.

The implication is substantial: the current model barely satisfies the minimum DSCR even under its favourable tax assumption.

## 5. Indian accounting standards audit

The report identifies no applicable accounting framework or accounting policies. This is a serious omission for a statement intended to support a bank credit decision.

The correct framework depends on the legal constitution and size of the borrower.

### 5.1 First establish whether Tripadi Enterprises is actually a company

The statement calls the borrower a company. But it does not provide:

- CIN.
- PAN.
- Constitution.
- Registered office.
- Whether it is a private limited or public limited company.
- Whether it is a proprietorship, partnership or LLP.

This is not a cosmetic issue. The accounting standards, taxation and statutory reporting requirements differ depending on the constitution.

If it is a non-corporate enterprise, Companies Act accounting-standard requirements cannot simply be applied to it. If it is a company, the applicable framework must be established.

### 5.2 Ind AS applicability

Ind AS is not mandatory for every Indian company.

Under the Companies (Indian Accounting Standards) Rules, 2015, applicability depends on factors including listing status, net worth and group relationships. The ₹250 crore and ₹500 crore thresholds and the relevant holding/subsidiary/associate/JV relationships must be considered. *(cites: High Court of Tripura)*

If Ind AS is not applicable, the relevant Accounting Standards under the Companies (Accounting Standards) Rules apply.

The statement does not establish which framework applies.

### 5.3 Borrowing costs: Ind AS 23 / AS 16

This is the most important accounting issue in the document.

**Ind AS 23 – Borrowing Costs.** Ind AS 23 requires borrowing costs directly attributable to acquiring, constructing or producing a qualifying asset to be capitalised as part of that asset's cost, subject to the standard's conditions.

Capitalisation begins when:

1. Expenditure on the qualifying asset is incurred.
2. Borrowing costs are incurred.
3. Activities necessary to prepare the asset for its intended use or sale are underway.

Capitalisation ceases when substantially all activities necessary to prepare the asset are complete. *(cites: Ministry of Corporate Affairs)*

AS 16 contains corresponding principles. *(cites: Ministry of Corporate Affairs)*

Now compare this with the statement. It does the following:

- Charges the interest to PBT.
- Adds capitalised interest to the cash-available calculation.
- Adds the interest to the outstanding loan principal.

The treatment of the loan liability and the treatment of borrowing costs in the asset's accounting are two separate matters.

The fact that the bank capitalises unpaid interest into the loan does not automatically mean that the interest should be capitalised into a fixed asset. The accounting treatment must depend on the actual purpose and qualifying-asset conditions.

The report should separately disclose:

| Particulars | Required treatment |
|---|---|
| Interest accrued | Recognise interest liability/borrowing cost |
| Interest added to loan | Reconcile loan liability |
| Interest eligible for asset capitalisation | Include in qualifying asset cost |
| Interest not eligible for capitalisation | Recognise as finance expense |
| Tax treatment | Calculate separately under applicable tax law |

The existing report does not provide this reconciliation.

### 5.4 Depreciation: Ind AS 16 / AS 10 and Companies Act Schedule II

The statement assumes depreciation of ₹10 lakh every year for the entire projection period. This is unsupported.

Consider the loan amount: ₹4.223 crore. If the loan finances new plant, machinery, buildings or other fixed assets, the depreciation schedule should be prepared with reference to:

- Asset category.
- Capitalised asset cost.
- Date available for use.
- Useful life.
- Residual value.
- Depreciation method.
- Additions and disposals.
- Component accounting, where applicable.

For a company, Schedule II of the Companies Act, 2013 is relevant to the useful-life framework. Under Ind AS, Ind AS 16 also requires depreciation to reflect the consumption pattern of the asset's future economic benefits.

The ₹10 lakh annual assumption may be correct if supported by the actual asset register and depreciation schedule. Nothing in this report supports it.

**My concern:** If the new loan is funding substantial capital expenditure, the fixed ₹10 lakh depreciation could materially overstate projected profit. It could also distort the tax calculation.

### 5.5 Income tax accounting: Ind AS 12 / AS 22

The model calculates current tax but does not distinguish:

- Current tax.
- Deferred tax asset.
- Deferred tax liability.
- Timing differences between accounting depreciation and tax depreciation.
- Differences in the treatment of borrowing costs.

If the borrower is subject to Ind AS, Ind AS 12 must be considered. Under the AS framework, AS 22 is relevant.

The report's simple tax line is not a complete accounting treatment.

### 5.6 Cash flow statement: Ind AS 7 / AS 3

A DSCR statement should be supported by a cash-flow forecast.

Ind AS 7 requires cash flows to be classified into operating, investing and financing activities and separately addresses interest paid, including interest capitalised under Ind AS 23. *(cites: Ministry of Corporate Affairs)*

The present statement provides an accounting cash-accrual calculation, not a complete forecast cash-flow statement.

This distinction matters because a company can report a profit and still experience a cash shortage due to inventory, receivables, capital expenditure or other cash commitments.

## 6. Financial assumptions: where the model is weakest

I consider this section potentially more important than the arithmetic audit. The mathematical model can be perfect and still produce an unreliable DSCR if its financial assumptions are wrong.

### 6.1 EBITDA growth of 10% every year

The statement starts with:

- FY 2026-27 PBDIT: ₹1 crore.
- Annual growth: 10%.
- FY 2036-37 PBDIT: approximately ₹2.59 crore.

The statement also describes this as sales growth of 10% annually. *(cites: the statement)*

There is a fundamental distinction: **sales growth is not EBITDA growth.**

If sales increase by 10%, EBITDA will not necessarily increase by 10%. For EBITDA to grow at the same rate as sales, the operating margin must remain constant. That requires assumptions about:

- Sales volume.
- Selling prices.
- Raw material costs.
- Labour costs.
- Electricity and fuel.
- Other operating expenses.
- Capacity utilisation.
- Product mix.
- Competition.
- Inflation.

None of these are provided.

The model effectively assumes that the business can increase its operating profit by 10% every year without deterioration in margins. That is an assumption, not a demonstrated forecast.

**Correction:** Prepare a revenue and operating-cost projection, with EBITDA emerging as the result rather than being directly increased by 10%.

### 6.2 Working capital assumptions

The model assumes working capital interest grows 10% annually.

| FY | Working capital interest |
|---|---|
| 2026-27 | ₹10.00 lakh |
| 2027-28 | ₹11.00 lakh |
| 2028-29 | ₹12.10 lakh |
| 2029-30 | ₹13.31 lakh |
| 2030-31 | ₹14.64 lakh |
| 2035-36 | ₹23.58 lakh |
| 2036-37 | ₹25.94 lakh |

The figures are mathematically consistent. But what is the underlying working capital calculation? There is no information about:

- Inventory holding period.
- Raw material holding period.
- Work-in-progress.
- Finished goods.
- Debtor collection period.
- Creditor payment period.
- Cash credit limit.
- Average utilisation.
- Working capital interest rate.
- Drawing power.
- Peak working capital requirement.

The model increases working capital interest at the same rate as sales growth without showing how working capital requirements are derived. This is inadequate.

More importantly, growing sales may require substantial additional investment in inventory and receivables. That investment consumes cash, even if the business is profitable. The model does not capture this cash requirement.

### 6.3 Contradiction: No existing loans, but working capital interest exists

Page 5 says: "Loans already running: None."

The same page provides for interest on other borrowings (working capital) of ₹10 lakh in FY 2026-27. *(cites: the statement)*

These statements need reconciliation. Perhaps the intended meaning is:

- No existing term loans.
- Existing working capital borrowing exists.

If so, it must be stated that way.

A cash credit facility is also a borrowing, even if it does not have a fixed monthly principal repayment schedule. The statement should disclose the existing working capital facilities and explain their treatment in the DSCR.

### 6.4 Depreciation remains fixed despite business expansion

Depreciation remains ₹10 lakh throughout the projection. There is no explanation for:

- Existing fixed assets.
- New fixed assets.
- Capital expenditure.
- Replacement expenditure.
- Useful lives.
- Residual values.

If the loan is for acquiring fixed assets, the omission is particularly serious. The depreciation assumption should be linked to the projected balance sheet and fixed asset schedule.

### 6.5 No maintenance capital expenditure

Even if depreciation is added back to calculate cash accrual, the business may need to spend money to maintain its operating capacity. For example, machinery repairs, replacement of equipment and other recurring capital expenditure.

The statement assumes that all depreciation can be treated as available cash for debt repayment. That is not always economically sustainable.

A bank should understand the distinction between accounting depreciation and actual cash requirements for maintaining the business.

## 7. Banking and legal considerations

### 7.1 Is 1.25 the legally prescribed minimum DSCR?

No universal statutory requirement makes 1.25 the minimum DSCR for every Indian business loan. Banks use their own credit policies, product-specific parameters, risk assessments and sanction conditions.

The statement uses:

- Minimum annual DSCR: 1.25.
- Average DSCR: 1.50.

These may be the applicable appraisal benchmarks, but the report does not identify the relevant [lender] credit policy or sanction requirement. The statement should identify the source of these benchmarks.

### 7.2 The average DSCR formula needs a policy reference

The statement calculates: Average DSCR = Total cash available ÷ Total debt service.

This is a recognised weighted-average approach. However, some lenders also examine the arithmetic average of annual DSCRs, alongside minimum DSCR. These are different measures.

For this statement, the weighted average is approximately 1.874. The arithmetic average of the ten annual ratios is approximately 2.04.

Neither should be substituted for the other without the lender's prescribed methodology. I would recommend disclosing both, while making the lender-prescribed measure controlling.

### 7.3 No global debt-service assessment

The borrower has working capital interest expenses but no identified working capital repayment schedule. There could also be other obligations:

- Vehicle loans.
- Equipment loans.
- Unsecured loans.
- Related-party borrowings.
- Lease liabilities.
- Guarantees or contingent obligations.
- Other scheduled debt repayments.

The report says no loans are running, but provides no debt confirmation or liability schedule.

A bank needs to establish whether the projected cash accrual is available for this loan after meeting all other debt obligations.

### 7.4 Loan drawdown assumption

The model assumes the entire ₹4.223 crore is drawn in December 2026. There is no drawdown schedule. If the loan is disbursed in stages, the interest calculation will change.

The report must specify:

- Date of each disbursement.
- Amount of each disbursement.
- Moratorium commencement.
- Whether the moratorium runs from first disbursement or another date.
- Interest servicing or capitalisation terms.

### 7.5 Interest-rate risk

The model assumes 9% for the entire 120-month period. There is no sensitivity for an increase in the interest rate.

If the rate is floating, a 1% or 2% increase could materially affect the EMI and minimum DSCR. A bank appraisal should include at least a rate sensitivity.

### 7.6 Other borrowing costs

The statement only considers the 9% interest rate. It does not establish whether the borrower will incur:

- Processing fees.
- Documentation charges.
- Legal and valuation charges.
- Insurance.
- Commitment charges.
- Other financing expenses.

These may not all be part of the contractual EMI, but they affect the total cost of borrowing and cash requirements.

If Ind AS 109 applies, relevant transaction costs and fees must also be considered in the effective-interest-rate measurement of the financial liability.

## 8. Presentation and completeness audit

There are several documentary weaknesses.

| Page | Issue | My assessment |
|---|---|---|
| 1 | Status shown as Complete | Misleading given missing supporting schedules |
| 1 | No business activity or loan purpose | Material omission |
| 1 | Loan amount stated without explaining post-moratorium principal | Needs clearer disclosure |
| 2–3 | No historical financial statements | Forecast cannot be validated |
| 2–3 | No detailed operating cost assumptions | EBITDA unsupported |
| 4 | Authorised signatory section blank | Incomplete execution |
| 5 | No accounting framework identified | Material omission |
| 5 | No tax election or tax computation | Tax unsupported |
| 5 | No source for DSCR benchmarks | Policy verification needed |
| 6–8 | Loan schedule does not separately identify capitalised interest as a distinct component of debt | Disclosure improvement needed |

The report does correctly state that it is not a CA's certificate. That disclaimer should remain. *(cites: the statement)*

But the statement should not be described as a complete lender-ready financial assessment merely because all the calculations have been generated.

## 9. What I would change in the DSCR model

I would redesign the financial model around five interconnected schedules.

**Recommended financial model architecture**

1. **Operating projections:** revenue, volume, price, variable costs, fixed costs, EBITDA.
2. **Financial statements:** projected P&L, balance sheet, depreciation, taxation.
3. **Working capital and cash flow:** inventory, receivables, creditors, capex, cash movements.
4. **Debt schedules:** all existing and proposed borrowings, interest, principal, moratorium.
5. **DSCR and repayment assessment:** annual DSCR, minimum DSCR, average DSCR, global DSCR, sensitivities.

The revised DSCR should disclose these measures:

| Measure | Purpose |
|---|---|
| Annual DSCR | Coverage in each financial year |
| Minimum DSCR | Weakest repayment year |
| Weighted average DSCR | Overall repayment coverage |
| Arithmetic average DSCR | Average of annual ratios |
| Global DSCR | Coverage after all debt obligations |
| Cash flow after working capital | Actual liquidity available |
| Stress-case DSCR | Ability to withstand adverse assumptions |

I would also add three scenarios:

- **Base case:** Management's realistic projections.
- **Downside case:** Lower revenue growth, margin pressure and higher interest.
- **Severe downside:** Temporary operating decline combined with increased working capital requirements.

## 10. Priority list of corrections

This is the order in which I would address the problems.

**Critical – must resolve before bank submission (high priority)**

1. Establish the legal constitution of Tripadi Enterprises.
2. Verify tax regime and actual tax computation.
3. Establish the correct accounting treatment of moratorium interest.
4. Prepare a fixed asset and depreciation schedule.
5. Reconcile existing working capital borrowings.
6. Prepare a detailed working capital projection.
7. Support EBITDA and sales-growth assumptions.
8. Prepare a projected cash-flow statement.

**Important – model integrity (medium priority)**

9. Recalculate repayment-period average DSCR.
10. Add global debt-service coverage.
11. Add interest-rate sensitivity.
12. Separate capitalised interest from other non-cash charges.
13. Add a complete existing debt schedule.

**Documentation (required)**

14. Add audited historical financial statements.
15. Add assumptions and supporting schedules.
16. Identify the accounting framework.
17. Identify the source of the bank's DSCR benchmark.
18. Complete appropriate authorisation and certification.

## 11. My final assessment

I would not reject the statement because of its EMI or amortisation calculations. Those calculations are largely sound.

I would, however, challenge the reliability of its projected repayment capacity. There are three fundamental problems:

**First:** The model starts with projected EBITDA instead of building EBITDA from business operations. This means that the most important driver of repayment capacity is assumed rather than demonstrated.

**Second:** It treats accounting cash accrual as if it were freely available cash. It does not establish how much cash will be absorbed by working capital, maintenance capital expenditure and other obligations.

**Third:** Its minimum DSCR has virtually no margin for error. The reported 1.25 is not a robust repayment cushion.

My conclusion would therefore be:

**Credit appraisal conclusion: Not yet suitable for unconditional reliance.**

The statement demonstrates that a ₹4.223 crore loan can theoretically be serviced under the specific assumptions entered into the model. It does not yet demonstrate that Tripadi Enterprises will actually generate sufficient sustainable cash flows to service that loan.

The borrower should provide a reconciled projected P&L, balance sheet, cash-flow statement, working capital assessment, tax computation and supporting loan schedules before the DSCR can be accepted as reliable.

## 12. Three matters I particularly want to establish

Before considering the DSCR conclusively, there are three missing facts that materially change the accounting and financial analysis.

1. **What is the legal constitution of Tripadi Enterprises?** Private limited company / Public limited company / Partnership firm / Proprietorship / LLP / Other, not sure.
2. **What is the purpose of the ₹4.223 crore loan?** Purchase of plant and machinery / Construction of factory or building / Business expansion, project finance / Purchase of existing business or assets / Working capital / Other, mixed purpose.
3. **What is the actual moratorium arrangement?** Interest is capitalised and added to loan principal / Interest is serviced monthly during moratorium / Interest is serviced quarterly / Interest is accrued but payable at the end of moratorium / Not yet sanctioned, assumed for projection.

Any additional information (optional). *(The original ends the form with a "Submit details" button.)*

These answers will help distinguish actual accounting and legal errors from matters that are simply impossible to determine from the eight-page statement.

One final point: I would not recommend changing the financial assumptions merely to make the DSCR pass 1.25. The objective should be to arrive at the genuine repayment capacity, even if that means reducing the eligible loan amount or increasing the repayment period.
