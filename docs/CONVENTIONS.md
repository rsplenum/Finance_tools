# The conventions, read against their sources (SIM23)

Dated 03-12-2026. Every accounting, tax and lending convention the engines use: what the engine does, what the source says, and one word. Nothing here is a figure of the engine's; it is a reading, and an AI's reading of a standard can be wrong with confidence. The short list at the end is for a CA's hour.

**The four words.** **Right**: the source was opened this session (or in `docs/LAWS-DRAFT.md`) and the engine does what it says. **Wrong**: the source, or the same tool's twin, says otherwise; it has a fix row. **A choice**: no law settles it; "settled" is Rahul's own decision, "said" is a stated assumption on the page, "ask" is one of the questions below. **Not sure**: the source is silent, was not opened, or reads two ways.

**Sources opened** (word for word, saved and checked): **IT** the Income-tax (No. 2) Bill, 2025 as passed by the Lok Sabha on 11-08-2025, PRS copy (a Bill, not the gazetted Act: a section number may differ; `LAWS-DRAFT.md` S1). **AS** ICAI's Compendium of Accounting Standards (S5). **RBI-20** RBI circular DOR.No.BP.BC/13/21.04.048/2020-21 of 07-09-2020 (rbi.org.in, notification 11961). **RBI-CF** RBI (Commercial Banks, Credit Facilities) Directions, 2025 (S3). **RBI-MSME** RBI's Master Direction on lending to MSMEs, updated 09-02-2026 (S4). **PMEGP** the scheme's guidelines (`docs/inbox/pmegp-guidelines-2023-12-07.pdf`). A rule id like T8 points to `LAWS-DRAFT.md`.

**Not opened** (their sites refused or did not answer): Schedules II and III to the Companies Act 2013; the Income-tax Rules (the depreciation rates); the CGST Act; the 2001 circular with the Nayak committee's figures; anything of the Tandon committee. Every row that rests on one of these says so.

## The count

| | Right | Wrong | A choice | Not sure | Rows |
|---|---|---|---|---|---|
| The project report | 13 | 4 | 18 | 7 | 42 |
| The DSCR | 7 | 1 | 10 | 1 | 19 |
| The CMA | 3 | 2 | 7 | 1 | 13 |
| The projections | 2 | 0 | 3 | 0 | 5 |
| The eligibility | 2 | 0 | 5 | 0 | 7 |
| The tax, shared | 4 | 0 | 3 | 2 | 9 |
| **All** | **31** | **7** | **46** | **11** | **95** |

A row with two words is counted by its first.

## The project report (`engine/report.ts`, `engine/data/report.json`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 1 | The year | April to March; the first year of sales may be a part year | IT: the tax year is the financial year (T1) | Right |
| 2 | A part first year's sales and costs | Sales, variable and fixed costs for the months of sales only | Arithmetic; D-POL-47 | A choice, settled |
| 3 | Interest cover in a part first year | Judged from the first full year; the part year shown, setting nothing | D-POL-47 | A choice, settled |
| 4 | Fixed costs before the first sale (salaries, rent while building) | Charged nowhere unless typed as preliminary expenses; no cash shown paying them | AS 10 para 20: "costs of opening a new facility or business" and "administration and other general overhead costs" are not an asset's cost. AS 26 para 56(a): start-up costs are "recognised as an expense when … incurred" | A choice, ask (Q1) |
| 5 | Interest before the first sale, in the tax | Added to the cost of the assets that wear out; comes back as depreciation | IT s.32(b)(i): interest is not deducted "for any period beginning from the date the capital was borrowed for acquisition of the asset till the date that asset was first put to use", "whether capitalised in the books of account or not" | Right |
| 6 | The same interest, in the books, when the build is short | Added to the assets' cost however short the build | AS 16 para 3.2: a qualifying asset "necessarily takes a substantial period of time"; Explanation: "ordinarily, a period of twelve months is considered as substantial" | Not sure (CA-1) |
| 7 | When the interest stops going to the assets | At the first sale | AS 16 para 19: when "substantially all the activities necessary to prepare the qualifying asset for its intended use or sale are complete". IT: "first put to use". A plant is ready, and used, before its first sale | A choice, said: one date is asked; the gap is a few weeks |
| 8 | Land's share of that interest | None: all of it goes to the assets that wear out | IT s.32(b)(i) makes no exception for land; land's share would sit in land's cost and never come back. D-POL-47 gave land none | Not sure (CA-2); errs to more depreciation |
| 9 | Preliminary expenses in the books | Written off over five years; the part left shows as an asset | AS 26 para 56(a): "preliminary expenses incurred in establishing a legal entity", pre-opening and pre-operating costs are an expense "when … incurred" | A choice, ask (Q2); `LAWS-DRAFT` break 10 |
| 10 | Preliminary expenses in the tax | One-fifth a year of whatever sits in that head, with no ceiling | IT s.44(1): "one-fifth of such expenditure for each of the five successive tax years"; s.44(2): only the listed kinds (feasibility and project reports, surveys, engineering services, legal charges …); s.44(4): "restricted to 5% (a) of the cost of the project" | **Wrong**: LAW1 (T16, break 3). The tax is too low when the head is above 5% or holds other costs |
| 11 | The guarantee fee and interest left outside the assets, before sales | In the five-year head, books and tax | IT s.44(2) does not list them | Not sure (CA-3) |
| 12 | Trial runs | Not modelled | AS 10 para 18(e): the cost of testing, "after deducting the net proceeds from selling any items produced", is the asset's | A choice, said: left out |
| 13 | The contingency | Depreciated as plant, at 15% | None read | A choice, said |
| 14 | The margin for working capital and the interest before sales, in the cost of the project | Both counted in the cost and in the promoter's share | PMEGP para 8.1, 8.3 (read for SCH rows); otherwise bank practice | A choice, said: practice |
| 15 | The books' depreciation | Written-down value at the income-tax rates; the first year for the months run | AS 10 para 57: "Depreciation of an asset begins when it is available for use". Schedule II (useful lives for a company) not opened; `report.json` cites it for "pro rata" | Right for the start; for a company's books not sure (CA-4) |
| 16 | The tax's depreciation rates | Building 10%, plant 15%, furniture 10%, other assets 15% | IT s.33(3): "such percentage … as may be prescribed". The Rules were not opened | Not sure (CA-5) |
| 17 | The tax's half rate | Half a year's on every head when sales start with under 180 days left | IT s.33(4): "restricted to 50% of the prescribed rate, if such asset … is (a) acquired … during the tax year; and (b) put to use" under 180 days (T8). An asset bought in an earlier year than its first use is not "acquired during the tax year" | Right when bought and used in one year; else not sure (CA-6), break 9 |
| 18 | No depreciation on land, none before use | So | IT s.33(1): "used wholly and exclusively for the purposes of the business" (T9) | Right |
| 19 | The extra 20% on new plant for a manufacturer | Not given to anyone | IT s.33(8), (9): "20% of the actual cost of the new machinery or plant"; refused to the 22% company (s.200(1)(a)(iii) with s.205(1)(a)) and to the new-regime individual (s.202(2)(a)(vi)) | Right for a company and a proprietor as modelled; a firm that makes goods: a choice, ask (Q3). Leaving it out errs careful |
| 20 | A subsidy and the tax's depreciation | Since CONV1 (12-12-2026): the tax depreciates each asset on its cost less its share of the subsidy, from the first day; a typed capital subsidy shared by cost over the assets that wear out (land and working capital none: the least depreciation, careful), PMEGP's margin money by its own project cost (s.39(3)); the books keep the whole cost (AS 12); `report.json` `subsidyTax`, `pmegpTax`. The DSCR asks no subsidy (its depreciation is typed): n/a there. Was: the full cost depreciated | IT s.39(1)(d): actual cost is "reduced by … subsidy, grant or reimbursement … relatable to the acquisition of the asset"; s.39(3): a share A×(B/C) when "not directly relatable"; s.2 income (w): any other subsidy is income | Right for the share off the assets (CONV1); the share that comes off no asset (working capital, preliminary) is neither taxed as income (s.2 income (w)) nor said, and when PMEGP's deposit counts is the CA's point 7 |
| 21 | A subsidy in the books | Whole in net worth from the start | AS 12 para 10.1: a grant "with reference to the total investment in an undertaking" is "treated as capital reserve"; para 16: "part of shareholders' funds". Paras 8.2 to 8.4: a grant for a specific asset is taken off its cost or spread as income | Right for a subsidy on the whole project (PMEGP); for one tied to a machine not sure (CA-7) |
| 22 | PMEGP: interest on the loan | On the loan less the subsidy, from day one | PMEGP para 11.20: "no interest will be charged on loan disbursed for the corresponding amount of TDR/SRF" | Right |
| 23 | PMEGP: the loan in the balance sheet | Shown less the subsidy from day one | PMEGP para 11.20: the deposit is held "for three years" and "adjusted in the loan account … after completion of 3 years lock in period" | A choice, said: until then the loan and a deposit both stand; the ratios are the same either way only if the lender nets them |
| 24 | Deferred tax | None shown | AS 22 para 13: "Deferred tax should be recognised for all the timing differences". Which small businesses are let off (the Compendium's Appendix 1) was not read | Not sure (CA-8); said on the page |
| 25 | When tax is paid | In the year it falls due; none owing at a year's end | IT s.408: 15% by 15 June, 45% by 15 September, 75% by 15 December, "the whole amount" by 15 March; s.404: none under ₹10,000 | Right for a year's totals. Inside the year the dates matter: the kernel's (SIM1a) |
| 26 | When interest is paid and deducted | Paid each month as charged; deducted in that year | IT s.37(2)(e), (3) (T5): bank interest only "when paid" | Right |
| 27 | Holiday interest added to the loan | A cost in the books that year; in the tax only as instalments repay it, earliest first | IT s.37(4): interest "converted into a loan or advance … shall not be deemed to have been actually paid" (T2). The order of repayment is not in the text: D-POL-29 | Right; the order a choice, settled |
| 28 | Holiday interest paid in one sum at its end | Deducted when paid | IT s.37(3) lets a sum paid by the return's due date count for the year it fell due | Not sure (CA-9) |
| 29 | GST | In no figure: sales, costs, stock, debtors and creditors are all without it; no GST owed or credit waiting | CGST Act not opened | A choice, ask (Q4): bills carry GST, so debtors and the money tied up are larger than shown |
| 30 | Stock | Variable costs for the days typed (30), on a full year's running | AS 2 para 5: "lower of cost and net realisable value"; para 8: cost includes "a systematic allocation of fixed and variable production overheads"; para 9: at normal capacity | A choice, said: stock is a little low |
| 31 | Debtors | Sales for the days typed, without GST | Practice | A choice, said (with 29) |
| 32 | Creditors | All variable costs for the days typed | The CMA counts creditors against materials only (row 68). Wages and power are not bought on credit | A choice, ask (Q5): too many creditors makes the need look smaller |
| 33 | The limit worked out | The lower of 75% of (stock + debtors) less creditors, and 20% of sales | RBI-CF para 144: "in accordance with the Board approved policy" (C1). RBI-MSME para 6.1 names the Nayak circular; it prints no 25%, 20% or ₹5 crore. Tandon's 75% not opened | Not sure: the figures stay marked unverified. A source to find, not a CA's |
| 34 | The limit over the years | Since CONV3 (13-12-2026, D-POL-72): each year's limit is the limit asked × that year's gap ÷ the first full year's gap (stock + debtors − creditors), never below the limit asked, drawn in full, its interest on it; the guarantee fee and the margin on the limit asked. Was: as asked in year 1, flat while sales, stock and debtors grow | `loan-cash-model` rule 6: working-capital interest grows with the business | Right |
| 35 | Drawing power | Not worked: the limit is taken as usable | RBI-CF: no rule found | A choice, said; CMA4 plans it |
| 36 | Working-capital interest in the DSCR | A cost, never added back, never debt service | Common method (D1) | A choice, settled |
| 37 | Prices and costs over the years | Price held; fixed costs grow 5% a year; variable costs keep their share of sales | None: a stated assumption. Rahul answered Q6 in D-POL-57 (both flat, a 5% cost rise as a stress): not built, row CONV5 in `docs/TODO.md` | A choice, ask (Q6): one figure in today's rupees beside another that inflates squeezes every margin, year after year |
| 38 | Use of the capacity | 60%, 70%, 80% | None: stated | A choice, said |
| 39 | A proprietor's drawings | None; the tax is still charged in the profit | None | Settled, D-POL-52 (Rahul, 05-12-2026): asked of the user; built in row DRAW |
| 40 | Current ratio | Since CONV2 (13-12-2026, D-POL-74): (stock + debtors + cash) ÷ (the limit + creditors + the term loan due within 12 months, the next year's principal on the schedule), as the CMA (row 62) | RBI-20: "Current assets divided by current liabilities" (no list). Schedule III not opened. One benchmark, 1.10, for both | **Right** (CONV2): one definition, `engine/ratio-set.ts` |
| 41 | Interest cover | (profit before tax + all interest) ÷ all interest: after depreciation, as the CMA since CONV2 (row 66) | D-POL-57 (Rahul, Q8). One benchmark for both. No source defines it | **Right** (CONV2, D-POL-74) |
| 42 | Debt to equity | Since CONV2: (the term loan beyond 12 months + unsecured or promoters' loans) ÷ (net worth less preliminary expenses left), as the CMA; capital employed for the return on it on the same debt | The CMA: term loans beyond 12 months and promoters' loans ÷ tangible net worth | **Right** (CONV2, D-POL-74) |

## The DSCR (`engine/dscr.ts`, `engine/loan.ts`, `engine/data/dscr.json`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 43 | The usual formula | (profit after tax + depreciation + term-loan interest) ÷ (term-loan principal + interest) | Public articles (`docs/DSCR-RESEARCH.md`); RBI-20 counts all interest | A choice, said: three methods offered |
| 44 | The RBI method | (net cash accruals + all interest) ÷ (principal due + all interest) | RBI-20: "net cash accruals along with interest and finance charges divided by addition of current portion of long term debt with interest and finance charges" | Right; its source is now read (mended in `dscr.json`) |
| 45 | The average | Total cash ÷ total debt service | RBI-20, ADSCR: "Over the period of the loan addition of … divided by addition of …" | Right |
| 46 | The benchmarks | 1.50 average, 1.25 in the lowest year | RBI-20's floors, "DSCR in all cases shall be 1.0 and above, and ADSCR shall be 1.2 and above", are for resolution plans, not a lender's norm | A choice, said: a lender's own; unverified |
| 47 | The year | One ratio a financial year, on the whole year's income; the first part year counts; the last tested both ways | D-POL-05, D-POL-30, D-POL-25 | A choice, settled |
| 48 | A year with no debt service | Not counted | Common method (D2) | A choice, settled |
| 49 | A month's interest | A twelfth of the yearly rate on the balance; the loan drawn on the first day of its month | RBI-CF: no rule on rests found | A choice, said (`planning` rule 1) |
| 50 | The EMI | Exact, not rounded up to the rupee | Practice | A choice, said |
| 51 | Tax on profit after interest and depreciation | So | IT s.32(b) (T1) | Right |
| 52 | Which depreciation the tax sees | The books', unless the year's tax depreciation is given (it is not asked on the page) | IT s.33(3): the tax takes its own (T7) | **Wrong**: LAW1 (break 6) |
| 53 | The flat rate when the borrower is not said | Since CONV4 (12-12-2026): the stated 31.2% is a firm's, so above ₹1,00,00,000 it takes the firm's 12% surcharge with marginal relief (`ProjectionYear.taxAssumed`, `assumedFirm` in `engine/tax.ts`; worked again in `engine/dscr-check.ts`), said in `defaults.json` `tax`; a typed rate is the borrower's own, flat. Was: 31.2% flat at any profit | T11: a firm above ₹1,00,00,000 of income pays 30% + 12% + 4%, which is 34.944% | Right (CONV4) |
| 54 | Interest before an asset is first used | Added to cost; depreciated at 15% whatever was bought | IT s.32(b)(i): to that asset's cost, so at its own rate (a building's is lower) | A choice, ask (Q9) |
| 55 | Losses | A business loss carried 8 years, then the depreciation not absorbed, without limit | IT s.112(1): "not more than eight tax years"; s.33(11)(b) (T14, T15) | Right; `planning` rule 5 said the opposite and is mended here |
| 56 | Partners' pay and interest | Above the limits, added back before tax | IT s.35(e) (T13) | Right |
| 57 | The alternate minimum tax | Not worked | IT s.206(2)(c): only for one "who has claimed any deduction under … Chapter VIII-C or section 46"; the engine gives none | Right |
| 58 | A running loan given as one EMI | Counted whole below the tax: no tax saved on its interest | D-POL-18 | A choice, settled: errs low |
| 59 | The stresses | Rate +1 and +2 points, price −5%, costs +10% | None | A choice, said |
| 60 | Sizing on past years | Three audited years at 1.25 | Practice; unverified | A choice, said |
| 61 | Interest paid in a lump at the holiday's end | Booked as principal that year, so a holiday year can become a counted year | None | Not sure: ours to test (SIM22, question 15) |

## The CMA (`engine/cma.ts`, `cma-ahead.ts`, `cma-plan.ts`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 62 | Current liabilities | Bank borrowing, creditors, term loans due within 12 months, the rest | RBI-20: "Current assets divided by current liabilities". Schedule III not opened | Right in form; the list not sure (CA-10) |
| 63 | The DSCR | (net profit − drawings or dividend + depreciation + term-loan interest) ÷ (term-loan interest + last year's due within 12 months) | RBI-20: "current portion of long term debt" | Right |
| 64 | Promoters' loans | Debt, unless marked as the owners' funds | The lender's call | A choice, said: flagged, never refused |
| 65 | Reserves | One figure; a revaluation reserve is not set apart, so it sits in tangible net worth | RBI-20: "tangible net worth" (no list) | A choice, ask (Q10) |
| 66 | Interest cover | Since CONV2: profit before interest and tax, after depreciation, ÷ interest; other income left out | D-POL-57 (Rahul, Q8; row 41) | **Right** (CONV2, D-POL-74) |
| 67 | Sales | Without GST (the label); GST nowhere else | Row 29 | A choice, ask (Q4) |
| 68 | Days | Stock on cost of sales, debtors on sales, creditors on materials used; 365 days | Practice | A choice, said |
| 69 | The turnover method | Need 25% of sales, own 5%, the limit the lower of need less margin and need less net working capital; a limit above ₹5 crore goes to the second method (D-POL-95) | RBI-MSME para 6.1 only names the circular (row 33) | Not sure: a source to find |
| 70 | The benchmarks | Current ratio 1.10 (1.00 at renewal), outside debt 5 to 6 times net worth, and the rest | Rahul's levels; no public source | A choice, settled: a lender's own |
| 71 | Interest in the plan | Moves with the borrowing: each year’s interest is the typed figure plus the year’s own rate on what its average borrowing moved by, settled as the profit and borrowing move together | `loan-cash-model` rule 6 | **Right** since CONV3b (D-POL-73) |
| 72 | Losses of the audited years | Not carried into the years ahead | IT s.112(1): eight years | **Wrong**: TAX1 (its Left). Errs careful |
| 73 | Term loans due within 12 months, in the years ahead | Held as typed | Arithmetic of a schedule the CMA does not have | A choice, said |
| 74 | Tax by who runs the business | The shared function, when said | T10 to T12 | Right |

## The projections (`engine/projections.ts`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 75 | Bank borrowing | At the turnover limit; a need beyond it shown as funds to find | Row 69 | A choice, said |
| 76 | Its interest | On the average borrowed in the year | Practice | A choice, said |
| 77 | Drawings | The same share of profit as the last books | None | A choice, said |
| 78 | A year's loss | Set off against the next years' business profit | IT s.112(1) | Right |
| 79 | Tax | By who runs the business | T10 to T12 | Right |

## The eligibility (`engine/eligibility.ts`, `engine/data/eligibility.json`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 80 | The loan against the home's value | 90% up to ₹30 lakh, 80% to ₹75 lakh, 75% above, by the loan's size; stamp duty and registration outside the cost | RBI-CF para 111: "Up to ₹30 lakh … > 80 and ≤ 90"; "Above ₹30 lakh and up to ₹75 lakh"; "Above ₹75 lakh ≤ 75" (E1) | Right |
| 81 | A loan against property | No RBI band applied | RBI-CF's bands are for "Individual Housing Loans" | Right |
| 82 | How much income may go to EMIs | 40% kept up to ₹15,00,000 a year; ₹50,000 a month above | No RBI ceiling found (E2) | A choice, settled: Rahul's |
| 83 | A business owner's income | Profit + depreciation less the tax; two years' average only if it has not fallen | A lender's own | A choice, said: unverified |
| 84 | Rent | 70% counted; a home to be let, 4% of its cost at 60% | A lender's own | A choice, said: unverified |
| 85 | The last age, the longest tenures | 75; by the kind of loan | Planning levels | A choice, said: unverified |
| 86 | A stress on the rate | None | A lender's own | A choice, said |

## The tax, shared (`engine/tax.ts`, `engine/data/tax.json`)

| # | Convention | What the engine does | What the source says | Word |
|---|---|---|---|---|
| 87 | A company | 22% + 10% + 4%: 25.168% | IT s.200(1): "at the rate of 22%" (T10) | Right |
| 88 | A firm | 30%; 12% more above ₹1 crore; 4% cess | Finance Bill 2026 (T11) | Right |
| 89 | A proprietor | The new slabs; no tax to ₹12,00,000 | IT s.202(1) (T12) | Right |
| 90 | Paying by the dates | Row 25 | IT s.404, s.408 | Right |
| 91 | A proprietor's surcharges | From secondary sources | Not read this session | Not sure (CA-11) |
| 92 | A company's minimum tax | Not worked | The 2025 text on the 22% company was not read | Not sure (CA-12) |
| 93 | The old regime | Not offered | A taxpayer's option | A choice, said |
| 94 | Tax on a share of turnover (small businesses) | Not modelled | IT s.58 (named in s.408(2)) | A choice, ask (Q11) |
| 95 | Which year's rates | 2026-27's for every year | The rates are set each year | A choice, said |

## For Rahul: eleven questions, each with my pick

1. **Costs before the first sale.** A unit pays salaries and rent while it builds. The report counts them only if typed as preliminary expenses. My pick: say it as a stated assumption now; the kernel (SIM1a) shows the cash.
2. **Preliminary expenses in the books.** The standard charges them in the year; bankers' reports spread them over five. My pick: keep the spread, say it, and let the tax follow its own rule (row 10).
3. **A manufacturing firm's extra 20% depreciation.** Left out, the tax is higher: careful. My pick: leave it out and say so.
4. **GST.** No figure carries it. A month's bills at 18% tie up more money than shown. My pick: keep the profit without GST; add GST to debtors and creditors when the days become lines (SIM3).
5. **Creditors.** The report takes every variable cost as bought on credit; the CMA takes materials only. My pick: materials only, in both. It needs the material share of costs: one more fact, or a stated share.
6. **Prices flat, costs growing.** My pick: hold both in today's rupees on the paper, and keep "costs up 5% a year" as a stress in the what-if. Your Moradabad case fails partly on this.
7. **A proprietor's drawings.** My pick: a stated assumption that the owner draws the tax and a living, with the figure under More options; nil only when typed.
8. **Interest cover: before or after depreciation.** The report and the CMA differ on one benchmark. My pick: after depreciation in both (the stricter), with the CMA's form figure shown beside.
9. **Interest before first use in the DSCR.** Depreciated at 15% whatever was bought. My pick: 10% when the loan is for a building, since the purpose is already asked.
10. **A revaluation reserve.** My pick: ask it under More options in the CMA and leave it out of tangible net worth.
11. **Tax on a share of turnover.** A small proprietor may pay that way. My pick: not modelled; say it beside the tax.

## For a CA's hour: twelve points

1. Books: does interest on a build under twelve months go to the asset (AS 16 para 3.2)?
2. Does land take its share of the interest before use (IT s.32(b)(i))?
3. A guarantee fee paid before the business starts: s.44, the asset's cost, or the first year's cost?
4. A company's books: Schedule II's lives against the income-tax rates.
5. The depreciation rates under the new Rules.
6. The half rate when an asset was bought in an earlier year than its first use.
7. A subsidy tied to a machine, in the books; and when PMEGP's deposit counts as received for s.39(1)(d).
8. Deferred tax: which small businesses are let off; a company's report.
9. Holiday interest paid in one sum before the return's due date: which year's deduction?
10. Schedule III's list of current liabilities (instalments due within twelve months).
11. An individual's surcharges for 2026-27.
12. The minimum tax and a company on 22% under the 2025 Act.

## The fix rows

| Row | What | Size |
|---|---|---|
| CONV1 (done, 12-12-2026) | **Done** with CONV4, see `docs/rows/CONV1.md`. Was: **A subsidy lowers the cost the tax depreciates** (row 20): the report, and the DSCR where a subsidy is typed; a worked case by hand, with and without | S, high (money) |
| CONV2 (done 13-12-2026, D-POL-74) | **Done** for rows 40, 41, 42 and 66. Was: **One definition a ratio, in the report and the CMA** (rows 40 to 42): the instalments due within 12 months in current liabilities; interest cover on Rahul's answer to Q8; debt to equity. Moves worked figures: `npm run map:take` | M, high |
| CONV3 (report half done, 13-12-2026) | **Done** for row 34 (D-POL-72): the report's limit grows with the gap, drawn in full, its interest on it. Row 71 is CONV3b | M, high |
| CONV3b (done 13-12-2026) | **Done** for row 71 (D-POL-73): `engine/cma-plan.ts` moves each plan year's bank and term-loan interest with its average borrowing at the year's own rate, settled by a fixed point and worked again by `leverCheck` | M, high |
| CONV4 (done in CONV1, 12-12-2026) | **Done**: the surcharge. Was: **The flat rate above ₹1 crore** (row 53): the surcharge, or words that say the rate is a firm's below ₹1 crore | S |
| LAW1 | Rows 10 and 52 are its breaks 3 and 6: already its row | (its own) |
| TAX1 | Row 72 is in its Left | (its own) |

Mended in this row, words only: `dscr.json` `planning` rule 5 (losses are set off) and the RBI method's note (the circular is now read).
