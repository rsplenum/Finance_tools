# DSCR8: a DSCR paper a lender and a CA can rely on

Rahul, 28-11-2026: "we need to make substantial changes," on an outside forensic audit of the Tripadi Enterprises paper (`docs/reviews/2026-11-28-dscr-forensic.md`). Every point is in `docs/REVIEW-LEDGER.md`, review **D-12** (44 points: 19 right, 23 partly right, 2 wrong), and this row takes in TAX2, D-11 points 1 to 3. The law is `docs/LAWS-DRAFT.md`. Skills: `take-a-review`, `money-maths-checks`, `loan-cash-model`, `show-dont-tell`, `lender-documents`, `smooth-flow`; `gear-up` for the engine.

## The result we are building

A credit officer reads page 1 and knows, without turning a page: the loan drawn and the loan to repay after the holiday; the lowest year's DSCR, **how far it is from 1.25 in rupees**, and what would break it (PBDIT down by so much, the rate up by so much, the tax rate at so much); the average with and without the part years. A CA reads the assumptions page and finds every choice that moves a figure, named and sourced: the tax regime and its section of the 2025 Act; tax on book profit with the typed depreciation; interest added in the holiday at each month's end (9.38% a year in effect), deducted for tax only as the instalments repay it; working-capital interest taken from profit and left out of the service, with the all-borrowings DSCR beside it; the levels 1.25 and 1.50 as common practice that each lender sets for itself; what the DSCR leaves out (working capital growth, capex, fees) and where it is covered. Nothing on the paper reads "Complete" because the boxes were filled; nothing called a non-cash charge is interest. It still asks Rahul's seven inputs; the rest is stated or sits under More options (CLAUDE.md 17).

Tripadi on the new paper: the lowest year 2028-29 stays at the benchmark only by the release chosen (Q1), and the paper says so with its ₹1,358 (or, released earliest first, a lowest year of 1.35 with real room).

## The changes

### A. Engine maths (`engine/dscr.ts`, `engine/loan.ts`, `engine/report.ts`, `engine/data/`)

| # | Change | Ledger | Law |
|---|---|---|---|
| A1 | Added interest is not deducted in the year it is added; it is deducted as the instalments repay it, by the release Rahul picks (Q1). In `plan()` the year carries `interestPaid`, `addedReleased` and `added` apart; `nonCash` holds only true non-cash charges; tax is on PBDIT less depreciation, interest paid, other interest and the added interest released. Over the loan, interest deducted equals interest charged (a test). | D-11 1, D-12 13 | T2, T3 |
| A2 | The release choice in `engine/data/dscr.json`, dated and sourced, the one Rahul picks the stated assumption; the other two under More options only if Rahul asks. | D-12 13 | T3 |
| A3 | A rate stress with no input: the new loan's rate +1 and +2 points, worked through the schedule again (EMI, interest, tax), in `dscr.json` beside `lender.stress`. | D-12 30, 41 | loan-cash-model 9 |
| A4 | Break points of the lowest year: the PBDIT fall, the rate rise and the tax rate at which the lowest year meets 1.25, and the headroom in rupees, solved by the engine (bisection, each checked by putting the answer back). | D-12 3, 4, 14 | money-maths-checks |
| A5 | The average also without the first part year, worked both ways in `engine/dscr-check.ts`. Q4 answered (D-POL-30): the first part year counts, with no test without it; the figure stays in the working only, off the page and the paper. | D-12 5, 27 | D-POL-25 |
| A6 | The all-borrowings DSCR worked whenever working-capital interest is typed (the method exists in `dscr.json`). | D-12 9 | — |
| A7 | The loan's purpose (Q3): when the loan buys an asset not yet in use, interest up to first use goes to the asset's cost and is deducted only through its depreciation; the report's spread over five years as preliminary (`engine/report.ts` 405, 434, 449) goes the same way. Built only after Q3. | D-12 13, 17, 34 | T4, P4 |
| A8 | Draws in stages and the other holiday arrangements (paid quarterly, accrued and paid at the holiday's end) in `engine/loan.ts`, built only on Rahul's yes (Q5, Q6). | D-12 29, 42 | — |
| A10 | The average and the lowest year over the new loan's tenure only (Rahul, 29-11-2026: "The average dscr is CFADS divided by debt service but during only the tenure of the loan"; D-POL-30, `dscr.json` `tenure`). A year after the new loans' last instalment, which only a running loan or existing EMIs pay in, is not counted; under the common method nor a holiday year (interest paid, no principal). The RBI and Schedule III methods, which count every year of debt service ("averaged over the period of the loan"), keep the years the new loans repay in or are paid interest in. D-POL-25's last part year is the new loans' last year. Built before B1, worked again in `planCheck`. | Q4 | D-POL-30 |
| A9 | The money-maths-checks skill gets the book-versus-tax trap line D-11 point 4 named: for every deduction, did cash move this year, and does the law allow it this year. | D-11 4 | T2 |

A1 changes D-POL-16 ("profit and tax see it"): write the new line in `docs/DECISIONS.md` when Rahul answers Q1. Every figure in `tests/idc.test.ts`, `tests/dscr*.test.ts` and the report's tests that holds today's tax will move: change each only against the hand-worked figures below, never to the engine's new output.

### B. The paper (`site/src/dscr/document.ts`, `site/src/dscr/words.ts`, the PDF, Word and Excel copies)

| # | Change | Ledger |
|---|---|---|
| B1 | Page 1: "₹4,22,30,000 drawn; ₹4,61,91,465 to repay, after ₹39,61,465 of interest added in the holiday"; the lowest year with its headroom in rupees; the break points; the average with 1.74 beside 1.87; the first part year counts (Q4, D-POL-30), its figure off the paper. | 3, 4, 5, 35; D-11 3 |
| B2 | Profit and cash: "Interest added to the loan, not paid" its own line in both; "Other non-cash charges" only for what is truly non-cash. | 7; D-11 2 |
| B3 | Labels: "Growth in PBDIT a year" (`document.ts:290`, `words.ts:185`); "Term loans already running: none" with the working capital named beside it; "no audited years typed" when none. Grep every tool for "sales growth" laid on a profit. | 21, 24, 28, 36 |
| B4 | The stated assumptions printed whole, each with its reason and source: the tax regime and section 200 of the 2025 Act (115BAA in brackets); tax on book profit with the typed depreciation, held flat; losses as asked; monthly addition, 9.38% in effect; the release of added interest; working-capital interest growing with PBDIT; the term-loan method and what follows from it; the levels' source and "each lender sets its own"; the average by totals and why; what the DSCR leaves out (working capital growth, capex, fees, a cash-flow forecast) and where it is covered; the framework that of the borrower's books. | 2, 6, 8, 10, 11, 12, 15, 16, 18, 20, 22, 23, 25, 26, 27, 31, 44 |
| B5 | The holiday in the schedule: each holiday month's interest added and the balance it builds; one reconciliation of the added interest (accrued, added to the loan, deducted for tax when repaid). | 17, 38 |
| B6 | "Every input given" for "Complete" (`document.ts:488`), with what a lender will still ask for; the signatory block "for the borrower to sign"; "Not a CA's certificate" kept. | 33, 37, 39 |
| B7 | The rate stress and the all-borrowings DSCR in a short table beside the lender's stresses. | 9, 30, 41 |

### C. The page and More options (`site/src/dscr/`)

| # | Change | Ledger |
|---|---|---|
| C1 | Simple and Professional show B1's headroom, break points and averages the same way as the paper (one source, `show-dont-tell`). | 3, 4, 5 |
| C2 | Under More options, closed: the tax regime for a company (concessional or regular, Q2), the loan's purpose (Q3), draws in stages and the holiday arrangement (Q5, Q6). None adds to the seven; the site check's count must not move (CLAUDE.md 17). | 10, 29, 34, 42 |
| C3 | The cash check (`engine/lender.ts` `cashCheck`) named from the paper and the answer, so a borrower who types sales sees working capital and capex against the cash. | 6, 25 |

## Carry across (`loan-cash-model` table: add these rows)

| Rule | DSCR | Project report | CMA |
|---|---|---|---|
| Added interest deducted only as repaid (T2, T3) | A1 | Reaches it through `planStatement`; its own D-POL-16 lines in `engine/report.ts` must follow | n/a: the books' interest is typed |
| Interest before first use to the asset's cost (T4, P4) | Done, DSCR8c (`beforeUse` in `engine/dscr.ts`; `beforeUseCheck` in `engine/dscr-check.ts`): the holiday's interest paid is added back for tax, the added or lump part never released, 15% written-down depreciation on it (half in a first year under 180 days) | **Open**: the report never sets `purpose`, so `planStatement` takes its loan as in use; its own interest before the first sale stays in the preliminary spread (`engine/report.ts` 405, 434, 449), to move into the depreciable heads in its own row | n/a: the books' interest is typed |
| Draws in stages and the lump at the holiday's end (A8, Q5, Q6) | Done, DSCR8c (`draws`, `lump` in `engine/loan.ts` and `engine/schedule.ts`; closed forms in `engine/schedule-check.ts` and `engine/dscr-check.ts`) | Done, DSCR8f: later draws under Professional (`LoanDraws`, shared with the DSCR) and the third holiday choice; a sum paid before the first sale is paid from the cost, the paid schedule's from the sale; after it, the loan carries what is owed at the sale and the business pays the sum, the tax deducting only the part after the sale (`engine/report.ts`; `tests/dscr8f.test.ts` by hand) | n/a: no schedule. Eligibility's construction interest is its own `paid` or `added` (`engine/eligibility*`): the lump **open** there, a later row |
| A company's regular rates (Q2, C2) | Done, DSCR8c (`companyRegular` in `tax.json`, `taxByOf` in `site/src/dscr/model.ts`) | Done, DSCR8f: the regime under Professional's who step (`CompanyRegime`, shared), `companyTax` said until a regular rate is picked (`taxByWho`, `engine/tax.ts`) | Done, DSCR8f, with the projections: the same picker; `COMPANY_TAX` beside the tax rule through `withTaxedAsBooked` |
| Rate stress and break points (rule 9) | Done, A3, A4 (8a2) | Done: rate +1 and +2 (`report.json`), its rooms, and `lenderReadings` for the headroom, PBDIT fall and rate rise; the tax-rate break n/a, as the report taxes by slabs (`taxBy`) | Open: no stresses; the rate n/a while interest is typed (no schedule); the shortfall in rupees exists (`cma-plan.ts`) |
| The average without the part years (D-POL-25) | Done, A5 (8a2); since Q4 (D-POL-30) only the last part year's is tested and shown, the first's kept in the working | Done through `planStatement`, never shown | n/a: the service is typed, no schedule to find a first part year |
| The average over the new loan's tenure (A10, D-POL-30) | Done, DSCR8b (`tenure` in `plan`, worked again in `planCheck`) | Done through `planStatement` | n/a: each year's service is typed, no new loan's schedule to bound the years |
| All borrowings (D-12 point 9) | Done, A6 (8a2) | Done, `lenderReadings` on the working-capital interest | Done, `dscrAll` (`engine/cma.ts`, `cma-check.ts`); the projections inherit it |
| The depreciation's break point (D-12 point 18) | Done, DSCR8e (`breakPoints` in `engine/lender.ts`, opt-in `ask.depreciation`, put back through `planCheck`; nil when none at all still meets) | n/a: its depreciation is worked from the assets bought, by the law's rates, never typed as a figure that could be wrong | **Open**, with the CMA's other stresses (DSCR8f) |
| What the statement rests on: the framework, the borrower, the PBDIT, the limit, the five schedules (D-12 points 15, 16, 22, 23, 40) | Done, DSCR8e: chapter 3, "Taken as given" (`dscr.json` `basis`) | **Open** (DSCR8f): its annex has no framework line; a new unit has no books, so the line differs | Done, DSCR8e: the framework line under the ratios' "Taken as given", from the same `dscr.json` words |
| Eligibility (FOIR) | n/a: no DSCR | n/a | n/a |
| Stated assumptions printed whole | B4 | Done, DSCR8d: the paper's annex prints each whole with its reason, a site instruction left out (`assumedBlocks`, `site/src/report/document.ts`; the factory paper inherits it with the annex) | The same on its paper |
| One tax function (X3) | Already `taxOn` | Already | **Open**: `engine/cma-ahead.ts:135`, its own row |

## Tests, worked by hand (never from the engine)

1. **Tripadi Enterprises** (Rahul's model case: ₹4,22,30,000 at 9%, 12-month holiday with interest added monthly, 108 EMIs from December 2027, PBDIT ₹1 crore growing 10%, depreciation ₹10 lakh, working-capital interest ₹10 lakh growing 10%, tax 25.168%). Today's engine and paper: EMI ₹6,25,566.79; added ₹12,81,224 and ₹26,80,241 (₹39,61,465; simple interest would give ₹38,00,700); 2027-28 3.4689; 2028-29 1.2502 (₹93,84,860 / ₹75,06,802; 1.25 needs ₹93,83,502, headroom ₹1,358); 2036-37 3.5491; average 1.8744, without the last part year 1.7405, without both 1.6685, aligned to the 108 months 1.7012, mean of ratios 2.0366; largest loan ₹4,22,36,827.
   - T2 with no release: tax up ₹3,22,458 in 2026-27 and ₹6,74,563 in 2027-28; 2027-28 3.1994.
   - T2 + T3, total tax ₹3,28,31,477 in every release, average 1.8792 in every release (the tax moves into 2026-27, which has no instalment): (a) earliest first: 2027-28 tax ₹16,10,181, DSCR 3.3129; 2028-29 tax ₹7,92,302, DSCR 1.3451, the lowest; (b) pro rata: 3.2091 and 1.2605; (c) last: 3.1994 and 1.2502.
   - Stresses on today's engine: rate +1, EMI ₹6,56,799, 2028-29 1.2064; rate +2, ₹6,89,124 and 1.1651; tax 26% 1.2436, 27.82% 1.2291, 31.2% 1.2021; depreciation ₹20 lakh 1.2837, ₹40 lakh 1.3508; PBDIT of 2028-29 may fall ₹1,814 (0.015%) before 1.25.
   - Rework each of these with A1 in place, by a script that knows only the loan's terms and the law, before the engine is changed; the break points move with the release.
2. **A small case where the three releases part** (made up here, worked from first principles on 28-11-2026): ₹10,00,000 drawn on 1 January at 12% (1% a month); a 3-month holiday, interest added at each month's end: ₹10,000, ₹10,100, ₹10,201 (₹30,301), principal ₹10,30,301; 24 EMIs of ₹48,499.85 from April; PBDIT ₹9,00,000 a year, no depreciation or other interest, tax 25% flat. Year 2: interest paid ₹97,567, principal ₹4,84,431; year 3: ₹36,129 and ₹5,45,870; service ₹5,81,998 a year.
   - Today's engine (added interest deducted when added): year 1 tax ₹2,17,425; year 2 DSCR 1.2017; year 3 1.1753.
   - (a) earliest first, all ₹30,301 in year 2: year 1 tax ₹2,25,000; year 2 1.2147; year 3 1.1753.
   - (b) pro rata to principal repaid (₹14,247 and ₹16,054): year 2 1.2078; year 3 1.1822.
   - (c) last, all in year 3: year 2 1.2017; year 3 1.1883.
   - Each release deducts ₹30,301 over the loan, once.
3. **A public worked example** of a DSCR with interest added in the holiday, with its source (a bank's or the institute's published worked case), fetched by the `fetcher` agent and worked again by hand; never a figure from WebFetch, nothing from Rahul's office (CLAUDE.md 15).

## Size and split

Over L as one. Three rows, in order, each M, high, its own branch:

- **DSCR8a, the engine** (A1 to A6, A9; the tests above; the project report's D-POL-16 lines). Needs Q1 first; Q4 can follow.
  - **8a's state, 29-11-2026 (PR #309):**
    - **Done:** A1, b9f1e30 (released earliest first; the tests above pass; the report through `planStatement`). A2 is A1's `release` entry in `dscr.json`. A9 was already done.
    - **Handed off at the step budget:** A3 to A6. They go into a fresh session on branch `dscr8a`, or into 8a2 if #309 has merged.
  - **The hand figures for A3 to A6** come from `node scripts/dscr8-hand.ts`, the `extras` part. 1.25 is used only as a test input there.
    - Tripadi:
      - A3: rate +1 gives lowest 2029-30 1.298142 and average 1.801827; +2 gives 1.266238 and 1.729115.
      - A4, the lowest year, 2028-29 at 1.345140:
        - headroom ₹7,14,195.69;
        - a PBDIT fall of ₹9,54,398.77 (7.8876%), worked as headroom ÷ (1 − tax rate);
        - the tax-rate break is 35.042038%, binding in 2029-30;
        - the rate-rise break is 2.366645 points.
      - A5: the first part year is 2027-28 (4 instalments). The average is 1.824079 without it, 1.745629 without the last year, and 1.680325 without both.
      - A6, all borrowings: lowest 2029-30 1.295102, average 1.698080.
    - The small case:
      - A3: +1 gives 1.162283 and 1.183398; +2 gives 1.149464 and 1.171958.
      - A4:
        - headroom −₹43,465.53, so it is already below; its PBDIT must rise ₹57,954.03;
        - the tax-rate break is 19.968519%;
        - there is no rate-rise break: the script's 20.000000 is the end of its range, so no answer.
      - A5: no part year.
      - A6: the same as the term-loan DSCR, since there is no working-capital interest.
  - **The hand script is TypeScript (D-TECH-120, Rahul 29-11-2026: "Keep everything in typescript").** It is still apart from the engine: it imports nothing and reads no figure from `engine/`. It works in exact decimals (a BigInt at 40 places, each product and quotient rounded half to even), where the Python it replaces used floats. Before the Python was deleted, both ran side by side and printed the same 52 lines, figure for figure: A1, then A3 to A6.
  - **Older test comments still say "worked again in Python".** That is in `tests/eligibility.test.ts`, `cma.test.ts`, `schedule.test.ts` and others. They describe scratch scripts from past rows that were never kept, so there is no script here to port. New second computations in this row are TypeScript only.
  - **The planned engine design:**
    - **A3:** `rateStress` in `engine/lender.ts`.
      - Points come from `lender.rate.points` [1, 2] in `dscr.json`, dated and sourced.
      - The new loans (`alongside.loans` too) are raised; running loans keep their rate, and the page says so.
      - Each line is `planStatement` at the raised rate. The second computation is `rateCheck` in `engine/lender-check.ts` (`planCheck` at that rate), compared as `stressTests` does.
    - **A4:** `breakPoints(proj, loan, def, bench, start)`, where `bench` is the user's target for the lowest year, never a constant.
      - The headroom is available − bench × service in the lowest year.
      - The PBDIT fall: bisect between the headroom and twice it (no tax rate reaches half), and a rise when the year is short.
      - The rate rise: bisect over [0, `lender.breaks.rateUpTo`]. There is none when the plan is already below, or still above at that limit.
      - The tax rate: bisect over [0, 100], only when every year has a typed flat `taxPct`.
      - Each answer is put back through `planCheck`, which must give the benchmark to 1e-6.
    - **A5:** `firstPartYear`, beside `lastPartYear` in `engine/dscr.ts`.
      - It is the first year in which any loan pays, when every loan paying there pays its first instalments and fewer than a year's, and no existing EMIs or other loans' principal fall in it.
      - The statement gains `withoutFirst` and `withoutBoth`, worked again in `summarise` in `dscr-check.ts` (totals less the year), with its own closed-form part-year check, and compared in `disagreement()`.
      - It was shown only until Q4; since D-POL-30 the first part year counts and the figure stays in the working.
    - **A6:** `allBorrowings` in `engine/lender.ts`.
      - It is `planStatement` with `interest: 'all-borrowings'` when any year types working-capital interest; `planStatement` already checks itself.
  - **8a2's state, 29-11-2026 (PR #311): A3 to A6 done**, in `engine/lender.ts` (`rateStress`, `breakPoints`, `allBorrowings`), `engine/dscr.ts` (`firstPartYear`, `withoutFirst`, `withoutBoth`), each worked again (`lender-check.ts`, `dscr-check.ts`), the search shared as `least` in `engine/util.ts`. Every hand figure above matches (`tests/dscr8a2.test.ts`). Carried: the report through `planStatement` and `lenderReadings` (`engine/what-if.ts`, with a rate +2 case in `report.json`); the CMA's `dscrAll`; the rest n/a with its reason in the table above. Nothing shows on the page or paper yet: that is DSCR8b.
    - **Walked, 29-11-2026:** the project report's What if, the one screen this row changes, at 390 and 1440 px, light and dark, on the built site.
      - Three cases: an extreme one first (25 Cr at 15%, a 12-month holiday, 84 instalments, everything missed, a DSCR of −0.22), the home sample (missing) and the worked sample (meets).
      - Result: no overflow and no console errors. "Rate 2 points higher" sits under +1 and reads lower in each case (0.98 < 1.02, 0.76 < 0.79, 2.22 < 2.27).
      - Its room line is not repeated: the rate's break point is the same for both rows, so it shows once, under +1 (Rahul's check review, 16-11-2026, point 3: the same question twice on one screen).
      - No paper changed: the engine's new readings reach the page and the papers in DSCR8b.
- **DSCR8b, the paper** (B1 to B7, C1), on 8a's figures.
  - **8b's state, 29-11-2026 (branch `dscr8b-paper`): B1, B4, B6 and B7 done on the DSCR paper**; B2 was done in #309 (its own line in the profit and the cash).
    - **B1:** page 1 says "To repay ₹4,61,91,465: the ₹4,22,30,000 drawn and ₹39,61,465 of interest added in the holiday" (`Amortization.holiday` in `engine/dscr.ts`, worked twice: the months summed against the closed form, the rate in effect by expm1 and log1p), the lowest year's headroom (₹7,14,196), what it takes to fall to the benchmark (PBDIT down ₹9,54,399, 7.9%; the rate up 2.37 points; tax at 35.0%, binding 2029-30), and the average without the last part year beside the tested one (1.75 for Tripadi). The first part year counts (Q4, D-POL-30): its averages (1.82, 1.68) left the paper and stay in the working.
    - **A10 (D-POL-30), built before B1:** the average and the lowest year take only the new loans' tenure (`tenure` in `plan` and `computeStatement`, `engine/dscr.ts`; worked again from the closed-form schedules in `planCheck`; `dscr.json` `tenure`). No worked case moved: Tripadi, Asha Traders and the report's samples have no year after the new loan's last instalment, nor a holiday year with other debt. One test's expectation reversed, as A10 says: case P's holiday year, existing EMIs paid in it, is no longer counted (`tests/dscr.test.ts`). New hand cases in `tests/dscr-a10.test.ts`: case P as a firm with 8 quarterly instalments (1.5436, the EMIs-only 2029-30 left out; 1.9341 before), and with a 12-month holiday (1.3910 common; 1.5110 counting every year of debt service). The simulation found the check's "mean less the part year" losing digits when a year's DSCR is huge (a ₹1 loan): it now sums the years kept.
    - **B4:** chapter 3 prints the stated assumptions whole ("Assumed until changed, as set on 02-10-2026"), each with its reason, never a file or a code, and "Taken as given" (`dscr.json` `basis`): the books, tax on book profit (2025 sections, marked a Bill), the rate typed, the holiday's monthly rests and the rate in effect, the release of added interest (D-POL-29), working-capital interest, the average by totals, the benchmarks' source, what a DSCR leaves out. This sets aside D-DOC-03 for the assumptions; the lender-documents skill says so.
    - **B6:** "Every input given" for complete, what a lender still asks for, the signature block "for the borrower to sign", "Not a CA's certificate" kept.
    - **B7:** the rate +1 and +2 points and the DSCR over all borrowings in a short table in chapter 2.
    - Tests: `tests/dscr8b.test.ts` (the holiday, two hand cases) and the Tripadi case in `tests/dscr-document.test.ts` (page 1, chapter 3, PDF, Word, Excel; every figure traced to the engine). The default path's question count did not move.
    - D-12 points ticked: 2, 7, 8, 11, 12, 20, 26, 31, 33, 35, 37, 39; D-11 2 and 3.
  - **Left for the next session (DSCR8b2), named here as the budget ran out (four compactions):**
    - **B3, the labels:** "Growth in PBDIT a year" for "sales growth" laid on a profit (`document.ts` `howGiven`, `words.ts` growth label, the tests that quote it, every tool grepped); "Term loans already running: none" with working capital named; "no audited years typed". Points 21, 24, 28, 36.
    - **B5, the holiday in the schedule:** each holiday month's interest added and the balance it builds; one reconciliation (accrued, added, deducted when repaid). Points 17, 38.
    - **C1, the page:** Simple and Professional show `p.reach` (headroom, break points, averages) as the paper does; `reachOf` in `site/src/dscr/model.ts` is ready for them.
    - **The project report's paper:** not carried in this PR. Its engine side is ready (`lenderReadings` in `engine/what-if.ts`, unused in `site/`); the paper needs a table in section 6 and a hand-worked report case for its figures, and the launch priority put the DSCR paper first. Its paper also does not print its assumptions yet (the CMA's does, `site/src/cma/document.ts`): the "Stated assumptions printed whole" row's report cell is open.
    - Points still open on the paper: 6, 16, 18, 22, 23, 25, 40, 44 (each needs B3, the cash check C3 or the operating projections); 10 and 15 wait on Q2.
- **DSCR8c, More options** (C2, A7, A8): done on branch `dscr8c-options`. Under the loan's More options, closed and only with a holiday: what the loan buys and later draws; a third holiday choice, paid in one sum at its end; under the tax row, a company's regular rate. Two new stated assumptions (`loanPurpose`, `oneDraw`, defaults.json), each changed in place. The default path asks nothing new. Hand-worked tests in `tests/dscr8c.test.ts`.
    - **C3 handed on** (points 6, 25): the cash check exists and shows under the lender's tests (`cashCheck`, `engine/lender.ts`), but is not yet named from the paper's page 1 or the answer. Its own row: one line on page 1 and under the answer saying cash after working capital and capex, linking to it.
    - **Point 34's business activity** stays open: words on the paper, no figure.

## Questions only Rahul can answer

1. **Answered 29-11-2026: (a), earliest first** (D-POL-29). How do instalments release the added interest for tax? Recommended (a), earliest first: banks appropriate a repayment to unpaid interest first, so the law reads it as paid first; it is also the earliest lawful deduction. Tripadi's lowest year becomes 1.35.
2. **Answered 29-11-2026, as recommended (D-POL-30): a company's tax regime when none is typed.** Keep the concessional 25.168% as the stated assumption, named with section 200, and the regular rate under More options.
3. **Answered 29-11-2026, as recommended: ask the loan's purpose (an asset not yet in use, or not).** Yes, under More options, stated as "an asset already in use" when not answered; it decides T4.
4. **Answered 29-11-2026 (D-POL-30): the average is over the loan's tenure, the first part year in it.** Rahul: "The average dscr is CFADS divided by debt service but during only the tenure of the loan. So interpret that." The average and the lowest year take only the new loan's tenure years (A10); a year after its last instalment is not counted, even when a running loan still pays in it; nor a holiday year (interest paid, no principal). The first part year counts, with no test without it; D-POL-25 stays: the benchmark is met with and without the last part year.
5. **Answered 29-11-2026, as recommended: draws in stages.** Yes, under More options, for 8c; one draw stays the stated assumption.
6. **Answered 29-11-2026, as recommended: other holiday arrangements.** Only the lump at the holiday's end, under More options; quarterly service changes little.
7. **Settled 29-11-2026:** no bank is named anywhere, on a page, a paper, a film or a note (Rahul: "Don't use any bank name at all"). The Tripadi case names no lender; `tests/no-bank-name.test.ts` guards it.

## For Rahul (8a2)

- **Q4, answered 29-11-2026 (D-POL-30):** the engine works the average without the first part year (Tripadi 1.824079) and without both (1.680325); since the answer they stay in the working only, and the benchmark reads the average with and without the last part year (1.745629).
- The break points take the benchmark you set for the lowest year (1.25 in the tests only); none is a lender's norm in the engine.
- The CMA has no stresses yet (its interest is typed); that cell stays open, its own row when you want it.

## For Rahul (8b)

- **The paper now prints the assumptions and what it takes as given** in chapter 3, each with its reason or source. It used to keep them on the page only (D-DOC-03); the audit asked for them on paper.
- **Every new loan's paper has chapter 2** (the lender's readings: headroom, break points, rate stress, all borrowings), so the PDF grows by a page or two (Tripadi: 10 pages).
- **Q2 on the paper:** a company with no regime typed is taxed at the concessional 25.168% as a stated assumption, named with section 200 in chapter 3; the regular rate goes under More options in DSCR8c.
- **The average now covers only the new loan's tenure (A10).** Under the common method a holiday year is left out. Under the RBI and Schedule III methods, which count every year of debt service ("averaged over the period of the loan"), a holiday year with its interest paid stays in: I read their own rule that way. Say if they should leave it out too.
- **No worked case moved with A10**: none of them has a year after the new loan's last instalment, or a holiday year carrying other debt.

## For Rahul (8c)

- **Two rates to confirm at their source, both marked review:** a company's regular rates, 25% (turnover up to ₹400 crore two years before) and 30%, with 7% and 12% surcharges (Part III of the First Schedule, Paragraphs E and F); and the 15% written-down depreciation on the holiday's interest, half in a first year of use under 180 days (Appendix I, s.32). The minimum alternate tax on the regular rates is not worked; the source says so.
- **A new asset with a holiday raises the tax in the holiday's years:** the interest paid then is not deducted, only its depreciation later. A lender would read the DSCR lower in those years; that is the law's reading (s.36(1)(iii) proviso), so it is on only when picked.
- **The site check needs three counts raised, and this lane may not touch it:** `scripts/site-check.mjs` expects the DSCR status to read 7 (case A with the examples), 7 (figures starting in 2027-28) and 10 (the quick path). Each of those loans has a holiday, so the two new stated assumptions (`loanPurpose`, `oneDraw`) now make them 9, 9 and 12, as Q3 and Q5 asked. Nothing else in the check failed. An edit to the file was refused (the lane's rule), so the PR stays a draft until someone allowed to edit the check raises those three numbers, or you say whether the two belong in the count. Done by the orchestrator, 29-11-2026: they count stated assumptions in force, not questions asked, so the question ceiling is untouched; raised to 9, 9 and 12.

## 8d's state (branch `dscr8-cashcheck`)

- **C3, on the paper:** page 1 names the cash check in its closing line: made, its finding and "Chapter 2 sets it out year by year"; not made, that cash available is before the stock and debtors growth ties up and worn machines replaced (`p.cashLine`, `W.cashLine`). On the page, the same line sits under the answer in both modes (`Hero.cash` from `readingOf`, drawn by `CashLine` in `site/src/dscr/Case.tsx`): made, its finding (in red when cash falls short) and "See the cash check", which scrolls to it; not made, "This cash comes before stock and debtors grow and worn machines are replaced" and "Make the cash check", which opens the lender's questions on sales (its box in focus, as `LenderHere` does) with the cash check's own row open under it. The jump clears the header and the worked example's band (GOTCHAS). When every year falls short the line says "every year", never the run of years, on the page and the paper alike. No answer yet (waiting, or none the business can carry): no line, as no hero.
- **B5:** chapter 4 tables the interest added in the holiday by year (added, repaid, still owed: `addedInterest` in `engine/loan.ts`, owed worked a second way from the balance in `tests/dscr8.test.ts`), and marks each holiday month "Holiday" (only the holiday's own months: a quarterly loan's months before its first instalment are interest only). Tripadi's rows match `scripts/dscr8-hand.ts`.
- **B3:** "Term loans already running", with cash credit and overdraft set apart, on the paper and in the assumption (`defaults.json`); the profit's growth said as the sales growth with the margin held; "Audited years: None entered" when no books and no audited year (never for a new business: FLOW1).
- **Set aside, one line:** the plan's "Growth in PBDIT a year" for the page's label: the page keeps "Growth in sales a year (%)", Rahul's word (D-UX-08); the paper says what it does to the profit instead.
- **Carried:** the project report already asks running loans by their terms (term loans only); the CMA's "Growth in sales" is the sales' own growth. Nothing else said sales growth of a profit.
- **The project report's paper:** "How far from the benchmark" beside the DSCR, in section 6 (6.2) and in the factory paper's brief beside the benchmarks tested: the lowest year's headroom, PBDIT fall and rate rise, and the DSCR over all borrowings, from `lenderReadings` through the DSCR's own `breaksView`, `breakFigures` and `lenderLine` (shared, never copied). The worked example's figures worked again by hand in `tests/report-paper.test.ts` (headroom 4,88,415, PBDIT fall 7,09,906 or 53.2%, all borrowings 2.76 and 2.21). Its stated assumptions printed whole in the annex, both papers.
- **C1, the page** (points 3, 4): once the case is complete with a benchmark, both modes show "How far it reaches" just above "If things go worse": the lowest year's headroom in rupees, how far PBDIT may fall (or must rise), the rate rise it can bear and the tax rate at the benchmark, each a tile with its note, then the sum to repay. One source with the paper's page 1: `p.reach` (`reachOf`) through the same `W.reach` words (`Reach` in `site/src/dscr/Worked.tsx`, on the stresses row of `docs/twins.json`). Professional's verdict already says the average without the last part year (D-POL-25), and Simple's figures show it under the average, so the block does not repeat it. The site check asks for the block once every question is answered.
- **Point 34, the business's activity:** "What the business does" in the paper's facts form, under its closed line with the address, purpose and GSTIN (the default path does not grow: CLAUDE.md 17); printed on page 1 as "Business", on a line of its own before the address, in letters the PDF prints, else listed as still needed (`activity` in `DocFacts`; tests in `tests/dscr-document.test.ts`). It moves no figure.
- After #328 merged: the Case.tsx focus entry stays off `docs/twins.json`, as 57784f0 left it (LenderHere focuses its own first box; the twins sweep agrees).
- **The review of #327 (head ecab6ac), three points, all answered:**
  1. "Holiday" marked months that were not: a quarterly loan's months between the holiday's end and the first instalment. Now only the holiday's own months carry it (`MonthView.holiday`, set by `scheduleView` from the months given), on the DSCR's chapter 4, the project report's schedule (`lifeOf`, `monthsOf`), the schedule tool (`viewOf`) and the page's slider (holiday, else "interest only this month"). Tripadi quarterly, 12-month holiday, both added and paid, worked by hand in `tests/dscr-document.test.ts`.
  2. The one-sum holiday ('lump') was told as interest added to the loan. Now chapter 4 has no "interest added" table for it (`p.added`, `reachOf` only for 'added'), and the working, the cash-available definition, the page's slider and the case card say it in its own words (`W.owed`, `owedOf`: added, one sum, or both when the loans differ; `W.life.interestOwed`, `N.card.lump`). The figures did not move. Only the DSCR offers a one-sum holiday; the report and the schedule tool do not.
  3. "The rate may rise: over 20 points" had no second computation. `breakPoints` now puts the beyond case back through `planCheck` before saying it (`engine/lender.ts`), and `tests/report-paper.test.ts` works it by hand: the EMI's closed form at 30%, 6,98,834 a year, under the lowest year's cash available, 10,61,150 (1.52 against 1.25).
- **Rahul, 29-11-2026, "keep only the annex list in chapter 11" (D-DOC-33), as a class:** the report paper's chapter 11 drops its own rows for working capital used, drawings and tax, and its utilisation, days and growth parts point to "Annex A, continued" (`table.assumptions` v4, `lede.assume` v2). The DSCR paper's chapter 2 promoters' note points to chapter 3 when that loan is assumed. Swept: the CMA paper lists them once (Ratios); the estimate, projections, eligibility and schedule papers have no list; the DSCR's facts entered already skip assumptions (D-DOC-03). Chapter 11's case sizes stay: a rule (`whatIf`), not an assumption. Tests in `tests/report-paper.test.ts` and `tests/dscr-document.test.ts`.

## For Rahul (8d)

- Page 1 of the paper now says, in one line, whether working capital and machine replacement were checked against the cash. The page says it under the answer too, with a button that opens the check (or shows it, once made).
- The schedule shows the holiday: which months, the interest added each year, and when the instalments have repaid it.
- The project report's paper now says how far the lowest year is from the benchmark (in rupees, and how far profit may fall or the rate rise), the DSCR over all borrowings, and every assumption it made, with its reason.
- Chapter 11 of the project report paper now lists only your own figures and papers; each assumed part says "see Annex A, continued", where every assumption stands once, whole with its reason (your word, D-DOC-33). The DSCR paper's chapter 2 points to chapter 3's list the same way.
- The DSCR page now shows, on a phone and a desktop alike, how far the loan is from the benchmark: the spare cash in the lowest year, how far profit may fall, how far the rate may rise and the tax rate it can bear, the same figures as page 1 of the paper.
- The paper can say what the business does ("Business: Makes auto parts for car makers"), typed under the paper's closed line beside the address. It is optional and asks nothing new on the main path.

## DSCR8e's state (branch `dscr8e-basis`)

- **Point 18, the depreciation's break point:** `breakPoints` (`engine/lender.ts`) gains an opt-in `ask.depreciation`: how far the depreciation may fall, the same every year, before the lowest year reaches the benchmark, put back through `planCheck`; nil when even none leaves it above (only while the lowest year meets the benchmark and some depreciation is entered). The DSCR page and both papers show it as page 1's fifth tile, "Depreciation may fall to" (one list, `reachItems` in `site/src/dscr/model.ts`, for the page's `Reach` and the papers' `breakFigures`). Tripadi against 1.25: nil, 2028-29 still 1.311613; against 1.33: ₹4,51,571.69 a year (45.157169%), 2028-29 (`node scripts/dscr8-hand.ts`, `depBreak`; by hand: headroom 1,00,97,697.61 − 1.33 × 75,06,801.54 = 1,13,651.56, ÷ 0.25168 = 4,51,571.69). No other figure moved. Review of #335 (Orchestrator 16): when the years' depreciation differs (falling by its rate, or typed year by year), the rupees are the binding year's alone, and a cut in an earlier year can bind through a smaller loss set off later; the engine marks it `varies` and the tile then gives the share and the year that binds ("12.6% · of each year’s; 2029-30 reaches 1.38 first" for ₹60 lakh to 2028-29 then ₹10 lakh, where 2026-29 lose ₹7,54,580.22 each, not the ₹1,25,763.37 of 2029-30), `tests/dscr8e.test.ts`, put back through `planCheck`.
- **Chapter 3, "Taken as given", five new lines** (`dscr.json` `basis.items`): the accounting framework and how the cash available is worked (point 16); who the borrower is, the constitution entered or the rate standing for it, and that its PAN, CIN or registration and registered office are the borrower's to give (point 15; this site keeps none, CLAUDE.md 19); the PBDIT as the borrower's own (point 22); the depreciation as the borrower's own, moving the DSCR only through the tax, with page 1's tile named (point 18); the working-capital limit sized in a CMA (point 23, only with working-capital interest). Then **a table of the five schedules and where each is** (point 40): chapter 4 for the debt, chapter 1 for the DSCR, the project report and the CMA for the rest. Point 44 rests on all of these.
- **The CMA's paper** names the same framework under its ratios' "Taken as given" (`site/src/cma/document.ts`, from `dscr.json`, never a copy), without the DSCR's cash clause: its paper carries no DSCR (MV4; the site check caught the first draft).
- **The PDF's compact contents** (`site/src/doc/layout.ts`): when page 1 is tight, the contents' lines close up as far as the body's line height before the list leaves page 1. Tripadi's fifth tile's note wraps to two lines, which pushed the contents to page 2 by 3.72 pt. Shared: the report's compact contents close up the same way, only when tight.
- **Walked, 29-11-2026,** the built DSCR page with Tripadi kept, Simple and Professional, 390 and 1440 px, light and dark: five tiles, no overflow, no console error. On a phone the fifth tile, alone in its row, now takes the whole row (an odd last tile, `Reach`). Met on the way: the "Where you left off" card read "Carries up to up to about ₹4.59 crore"; now "Carries up to about" (`W.resume.carries`).
- **Set aside, one line:** the borrower's constitution on page 1. Page 1 is full; page 1's facts already say "The borrower: <its kind>" when one is entered, and chapter 3 says it either way.
- D-12 points ticked: 15, 16, 18, 22, 23, 40, 44. D-12 is closed; only D-11 point 4 (AUDIT1's) is open in `docs/DSCR-TODO.md`.

## DSCR8f: done 13-12-2026

- **The project report:** draws in stages and the holiday's interest paid in one sum at its end (A8), on the page under Professional, in the engine and on the paper ("owed on the loan until the holiday ends, paid then in one sum"); a company's regular rate in its picker. Interest before first use was already done (SIM1p).
- **The CMA and the projections:** a company's regular rate in their pickers; the stated concessional rate said beside the tax rule until one is picked.
- One shared part each: `site/src/CompanyRegime.tsx` (the DSCR, report, CMA, projections) and `site/src/LoanDraws.tsx` (the DSCR, report).
- A sum paid before the first sale shows on the report's schedule as the interest paid each month: both are paid from the cost before any sale, and every figure from the sale on is the same.

## DSCR8g: left for the next session

- **The CMA:** the stresses and break points (PBDIT fall, tax rate, depreciation, from `dscrLowest` in `engine/cma-plan.ts`, worked again in `engine/cma-check.ts`; the rate stress n/a while the books' interest is typed), on the page and the paper.
- **The project report:** the framework line in its annex (a new unit has no books: say what its projections follow instead).
- **The DSCR paper:** a Constitution fact on page 1, if room is made.

## For Rahul (8e)

- Page 1 of the DSCR paper, and the page, now say how far the depreciation may fall before the lowest year reaches the benchmark. For Tripadi it may fall to nil: the lowest year still reads 1.31 against 1.25.
- Chapter 3 now says what the statement rests on: the books' accounting framework, who the borrower is (its PAN, CIN and registered office are for the borrower to give the lender; we keep none), that the profit and depreciation are the borrower's own figures, that the working-capital limit is sized in a CMA, and a table of the five schedules of a full appraisal and where each is. The forensic audit's 44 points are all answered.
- Nothing needs your decision.

## Done when

Rahul, 29-11-2026: "the fixes in the engine goes to all modules like CMA, Project report etc. … I will be closely monitoring that no point from the forensic analysis is left unattended."

- Rahul opens the Tripadi paper and says a lender and a CA could rely on it.
- **Every one of D-12's 44 points** has a final status in the ledger: done with its commit, or open with the row that takes it. None is left as "Open, DSCR8" when DSCR8c closes. Each sub-row's PR lists the D-12 points it closes, by number.
- **Every class is carried across every tool**: the DSCR, the project report, the CMA and its projections (PROJ1), and the eligibility and what-if pages where they read the same engine. Each cell of the carry-across table above is done, or n/a with its reason (the CMA types the books' interest, so it has no holiday to release), never blank. The `loan-cash-model` table gets the new rows in the same PR.
