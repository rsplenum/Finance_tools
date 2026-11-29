# DSCR: every point from the reviews, fixed or not

Rahul's list to follow up (29-11-2026). One line per point; the full point and its answer are in `docs/REVIEW-LEDGER.md` under the same review and number.
Tick `[x]` when the fix is merged and you have seen it on the paper. Rows: DSCR8a the engine, DSCR8b the paper, DSCR8c More options (`docs/rows/DSCR8.md`).
Today (29-11-2026): 48 points; 4 need no change, 33 fixed (#309, #311, DSCR8b, DSCR8c, DSCR8d), 11 open. Each open line names the row that closes it; the row's PR lists the numbers it ticks, and that fix is carried to the project report, CMA and projections in the same PR.

Mark: R right, P partly right, W wrong (the reviewer's point, as we judged it).

## D-12: the forensic audit (28-11-2026), 44 points

- [x] 1. (R) "EMI … ₹6,25,566.79 … matches the statement"; principal after the holiday ₹4,61,91,465, interest in the EMI … → nothing to change
- [x] 2. (P) "Monthly compounding … approximately 9.38% effective … Does the bank actually intend monthly compounding?" … → done in DSCR8b: chapter 3 states monthly rests and the rate in effect (9.38% for Tripadi)
- [x] 3. (R) "Surplus over requirement ₹1,358 … the most important number … the margin is practically zero" (1, 3.4) → done in #311: the engine's headroom in rupees (A4; the paper → DSCR8b; the page, both modes, in DSCR8d: `Reach` in `site/src/dscr/Worked.tsx`)
- [x] 4. (R) "A small change in … tax rate, EBITDA, depreciation, interest, working capital interest, additional expenses, … → done in #311: the engine's break points for PBDIT, the rate and the tax rate (A4; depreciation and other costs move PBDIT, read through its break; the paper → DSCR8b; the page, both modes, in DSCR8d: `Reach`)
- [x] 5. (R) "Do not present 1.87 without explaining the part-year effect": 1.74 without the last part year, 1.70 aligned … → done in #311: the engine's average without the first part year and without both (A5; shown only until Q4, then kept in the working, never shown: D-POL-30; the last part year's average, D-POL-25, said under the average in Simple and in the verdict in Professional)
- [x] 6. (P) "Cash accrual is not necessarily actual free cash flow … inventory, receivables, payables, capex, … → DSCR8b, DSCR8c; C3 (the cash check named from the paper and the answer) handed on from DSCR8c, see `docs/rows/DSCR8.md`; done in DSCR8d: page 1 of the paper names the cash check (made, or not made and why), and the page says it under the answer in both modes, with a button to the check
- [x] 7. (R) Added interest shown under "Other non-cash charges (amortisation, amounts written off)": ₹12,81,224 and … → done in #309: its own line, "interest added to the loan, not paid, not yet deducted for tax"
- [x] 8. (P) "Working capital interest is treated asymmetrically … a term-loan-only DSCR … the report should explicitly … → done in DSCR8b: chapter 3 states working-capital interest is a cost here, and chapter 2 gives the DSCR over all borrowings
- [x] 9. (P) "A separate global debt-service calculation is required"; "Global DSCR: coverage after all debt obligations" … → done in #311: the engine's DSCR over all borrowings, in the DSCR, the report and the CMA (A6; the page and paper → DSCR8b)
- [x] 10. (R) "Tax rate 25.168% … the company must qualify for the concessional regime … not established" (4, 4.1) → DSCR8b, DSCR8c; done in DSCR8c: the regular rates (25% and 30%, `tax.json` `companyRegular`) under More options, the concessional one the stated assumption (D-POL-30); the minimum alternate tax is not worked, said in the source
- [x] 11. (R) "The Income-tax Act, 2025 came into force on 1 April 2026 … identify the applicable tax-year provisions" (4.1) → done in DSCR8b: chapter 3 names the 2025 sections read (sections 32(b), 33(3)(a), the Bill as passed, marked so)
- [x] 12. (P) "Tax = PBT × 25.168% … assumes book profit equals taxable profit": tax depreciation, disallowances, losses, … → done in DSCR8b: chapter 3 says the depreciation entered stands for the tax law’s and the CA confirms the tax
- [x] 13. (R) "The model deducts capitalised moratorium interest … obtains a tax benefit … cannot be accepted without … → done in #309 (the purpose ground, T4, done in DSCR8c: a loan buying an asset first used after its holiday puts that interest into the asset, claimed only through depreciation, `beforeUse` in `engine/dscr.ts`, worked again in `engine/dscr-check.ts` `beforeUseCheck`)
- [x] 14. (R) Tax sensitivity: 26% 1.2436, 27.82% 1.2291, 31.20% 1.2021 (4.4) → done in #311: the engine's tax-rate break point (A4; the paper's table → DSCR8b)
- [ ] 15. (P) "Establish whether Tripadi Enterprises is actually a company … CIN, PAN, constitution, registered office" … → DSCR8b
- [ ] 16. (P) "No accounting framework or accounting policies … Ind AS applicability … ₹250 crore and ₹500 crore" (5, 5.2, … → DSCR8b
- [x] 17. (P) "Borrowing costs: Ind AS 23 / AS 16 … the most important accounting issue … the bank capitalising unpaid … → DSCR8a, DSCR8b; done in DSCR8d (B5): chapter 4 tables the interest added in the holiday by year, added, repaid and still owed, and marks each holiday month
- [ ] 18. (P) "Depreciation ₹10 lakh every year … unsupported … could materially overstate projected profit. It could also … → DSCR8b
- [x] 19. (W) "Ind AS 12 / AS 22 … current tax, deferred tax asset, deferred tax liability" (5.5) → nothing to change
- [x] 20. (P) "A DSCR statement should be supported by a cash-flow forecast … Ind AS 7 / AS 3" (5.6, 10.8) → done in DSCR8b: chapter 3 names what a DSCR leaves out and where a lender reads it (the cash-flow forecast)
- [x] 21. (R) "The statement also describes this as sales growth … sales growth is not EBITDA growth" (6.1) → DSCR8b; done in DSCR8d (B3): chapter 3 says the profit grows at the sales growth given, the margin held as in the first year
- [ ] 22. (P) "Prepare a revenue and operating-cost projection, with EBITDA emerging as the result"; "no detailed operating … → DSCR8b
- [ ] 23. (P) "Working capital interest grows 10% annually … no information about inventory … drawing power … peak working … → DSCR8b
- [x] 24. (R) "'Loans already running: None' … the same page provides for interest on other borrowings (working capital) of … → DSCR8b; done in DSCR8d (B3): "Term loans already running", with working capital set apart as not a term loan
- [x] 25. (P) "No maintenance capital expenditure … all depreciation … treated as available cash" (6.5) → DSCR8b, DSCR8c; C3 handed on from DSCR8c with point 6, see `docs/rows/DSCR8.md`; done in DSCR8d with point 6: on page 1 and under the answer
- [x] 26. (R) "Is 1.25 the legally prescribed minimum? No … the report does not identify the relevant the bank credit … → done in DSCR8b: chapter 3 says the benchmarks are commonly quoted, not from a published source, and each lender sets its own
- [x] 27. (P) "Weighted average … 1.874. The arithmetic average of the ten annual ratios is approximately 2.04 … disclosing … → done in #311: the engine's averages without the part years beside the totals (A5; the mean of ratios on the paper → DSCR8b)
- [x] 28. (P) "There could also be other obligations: vehicle loans, equipment loans, unsecured loans, related-party … → DSCR8b; done in DSCR8d (B3): the line names vehicle, equipment, unsecured and related-party loans, on the paper and in the assumption
- [x] 29. (R) "The model assumes the entire ₹4.223 crore is drawn in December 2026. There is no drawdown schedule" (7.4) → DSCR8a, DSCR8c; done in DSCR8c: later draws inside the holiday under More options (`draws` in `engine/loan.ts`, `engine/schedule.ts`, closed forms in both checks); one draw the stated assumption (`oneDraw`)
- [x] 30. (R) "9% for the entire 120-month period … A bank appraisal should include at least a rate sensitivity" (7.5, … → done in #311: the engine's rate stress, +1 and +2 points through the schedule (A3; the paper's table → DSCR8b)
- [x] 31. (P) "Processing fees, documentation, legal and valuation, insurance, commitment charges" (7.6) → done in DSCR8b: the fees named among what a DSCR leaves out (chapter 3)
- [x] 32. (W) "If Ind AS 109 applies … effective-interest-rate measurement" (7.6) → nothing to change
- [x] 33. (P) "Status shown as Complete … misleading given missing supporting schedules" (8 page 1, and "should not be … → done in DSCR8b: "Every input given", with what a lender still asks for
- [x] 34. (R) "No business activity or loan purpose: material omission" (8 page 1, 4.3, 12.2) → DSCR8a, DSCR8c; the loan's purpose done in DSCR8c (`purpose`, the stated assumption `loanPurpose`); the business's activity done in DSCR8d: "What the business does" in the paper's facts form, under its closed line beside the address (never on the default path), printed on page 1 as "Business", in letters the PDF prints (`activity` in `DocFacts`; it moves no figure)
- [x] 35. (R) "Loan amount stated without explaining post-moratorium principal" (8 page 1) → done in DSCR8b: page 1 says the amount drawn, the interest added in the holiday and the sum to repay
- [x] 36. (P) "No historical financial statements … forecast cannot be validated" (8 pages 2 to 3, 10.14) → DSCR8b; done in DSCR8d (B3): with no books and no audited year, chapter 3 says every year is projected and a lender will ask for the books
- [x] 37. (P) "Authorised signatory section blank: incomplete execution" (8 page 4, 10.18) → done in DSCR8b: the block says the figures are the borrower’s, for the borrower to sign
- [x] 38. (R) "Loan schedule does not separately identify capitalised interest as a distinct component of debt" (8 pages 6 … → DSCR8b; done in DSCR8d (B5): the added interest a table of its own in chapter 4, beside the schedule
- [x] 39. (R) "The report does correctly state that it is not a CA's certificate. That disclaimer should remain" (8) → done in DSCR8b: the line kept, and a test holds it
- [ ] 40. (P) Five schedules: operating projections, statements, working capital and cash flow, debt schedules, DSCR (9) → DSCR8b
- [x] 41. (P) "Base case, downside case, severe downside"; "Stress-case DSCR" (9) → done in #311: the engine's stress cases with the rate (A3; base, downside and severe on the paper → DSCR8b)
- [x] 42. (P) "What is the actual moratorium arrangement? Capitalised … serviced monthly … quarterly … accrued but payable … → DSCR8a, DSCR8c; done in DSCR8c: paid each month, added to the loan, or owed and paid in one sum at the holiday's end (`lump`); quarterly service left out on Rahul's Q6
- [x] 43. (R) "I would not recommend changing the financial assumptions merely to make the DSCR pass 1.25 … reducing the … → nothing to change
- [ ] 44. (P) "Not yet suitable for unconditional reliance" (11) → DSCR8b

## D-11: the added interest (28-11-2026)

- [x] 1. Interest added to the loan in the holiday is deducted for tax in the year it is added (₹12,81,224 in 2026-27, … → done in #309
- [x] 2. The added interest is added back as "other non-cash charges (amortisation, amounts written off)" while the … → done in #309: its own line, never "other non-cash charges"
- [x] 3. Is interest added at month 12 and the EMI on the new principal? → done in DSCR8b: interest charged at each month’s end and added (chapter 3), the EMI on the sum to repay (page 1)
- [ ] 4. "Checked twice means nothing now"; "if I have to tell you everything we will never complete this project" → AUDIT1
