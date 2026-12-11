# MODE2c: the DSCR's linked fields, and no re-ask of the books

The row: `docs/TODO.md`; the pattern: MODE1c (`site/src/estimate/PlanEstimate.tsx`, `MisfitNote`, `Misfits`). Built 11-12-2026 at high effort. Shots at 390 dark and 1440 light: `docs/rows/mode2c/` (the 'who' step with the tax flag, the loan's terms with the holiday flag and the EMI line, the answer's list, the bank's audited check reading the books).

## What it is

- **The DSCR's link map** (`engine/dscr-links.ts`, D-UX-435 as a class): who borrows sets the tax; the tenure sets the holiday and the EMI; the rate and the amount set the EMI. Never enforced: a figure the borrower set that a later answer left behind is flagged where it is asked, with the fitting figure and one tap to take it, and all of them together on the answer page with "Take all".
  - **The tax**: a flat rate typed in Professional, set below or above the band who borrows pays (`taxBand`, from `engine/data/tax.json`: slab × surcharge × cess, exact; a company with no regime given takes the widest band, 25.17% to 34.94%). The tap taxes it as who borrows. A rate typed after who borrows was said is now kept when who borrows changes (`writeFact`), and flagged; before, a change of borrower wiped it silently.
  - **The holiday**: one that leaves less than a year to repay in the tenure (`ratios.json` `term.shortestMonths`). The tap keeps the tenure and takes the longest holiday that fits (36 months with 30 gives 24).
  - **The EMI** follows the terms: said under them on the loan's step ("EMI ₹5,15,424 a month, worked from these terms"), never asked.
- **No re-ask of the books** (UX-39.5): on the audited walk, the bank's "last audited year" check asks only the year's sales; its profit before interest, depreciation and tax, depreciation, interest and tax are read back from the walk's books (`auditedOfBooks` in `engine/lender.ts`, worked a second way from the lines and withheld when the two disagree). The plan walk (a new business) has no books and still asks all five.
- The download's purpose hint reads the purpose already given: "You said it buys an asset first used after the holiday: name it" (`Calculator.tsx`, against the walk's `purpose`).

Figures checked by hand: the firm's books (₹18,00,000 profit before tax, ₹60,533 and ₹2,20,000 interest, ₹1,50,000 depreciation) give ₹22,30,533 before interest, depreciation and tax, ₹2,80,533 interest; ₹30 lakh at 10.5% over six instalments is ₹5,15,425 (engine ₹5,15,424, rounded down); the bands from the slabs (a firm 30% × 1.04 = 31.2%, × 1.12 surcharge = 34.944%; a concessional company 22% × 1.10 × 1.04 = 25.168%). Tests: `tests/dscr-links.test.ts`, `tests/audited-books.test.ts`.

## Kept

`withBorrower` still resets the tax to who borrows (the fixtures rest on it); `LenderText` and `NO_LENDER` keep their five keys for the plan walk.

## Carried

- Professional's assumptions per head were not redrawn in this row: they show as before, on each step under "Also here", marked and editable; the row's links are flagged on top of them.
- Switching from the plan walk to the audited walk leaves the four typed audited values in the case, unused; clear them on the switch.
- A tax credit in the books (negative tax) makes the audited check ask for tax "as zero or more", as the engine's check does today.
