# MODE3c: the project report's linked fields, and no re-ask of what the business does

The row: `docs/TODO.md`; the pattern: MODE2c (`engine/dscr-links.ts`, `site/src/dscr/Misfits.tsx`). Built 11-12-2026 at high effort. Shots at 390 dark and 1440 light: `docs/rows/mode3c/` (the loan's step with both flags, Your report's list with "Take all 2", the cover's "What the business does" drawn from the answers).

## What it is

- **The report's link map** (`engine/report-links.ts`, D-UX-435 as a class): when the loan is drawn and the first sale set the holiday; the scheme sets the years to repay; the holiday and the years set the whole term. Never enforced: a term the borrower typed that a later answer left behind is flagged on the loan's step, with the fitting term and one tap to take it, and all of them together on Your report with "Take all".
  - **The holiday**: one typed that ends before the first sale, so an instalment falls before any sales. An instalment falls before the sale when the holiday plus one instalment's months, less one, is under the months to the first sale (the engine's own schedule, `months()`). The tap empties the box, so the holiday follows the first sale again, as when it was never typed. A holiday left blank is never flagged.
  - **PMEGP's years**: repaying over less than 3 or more than 7 years after the holiday (`PMEGP_REPAYMENT`, `report.json`); the tap takes the nearest bound.
  - **The whole term**: the holiday and the instalments past the 180 months lenders commonly allow a small business (`ratios.json` `term.longestMonths`); the tap takes the most whole years that fit (7 at most under PMEGP), and none when not even a year (3 under PMEGP) fits.
  - The period bar's own line for a limit a flag names is said once, in the flag with its tap; the answer's "before your first sale" line gives way to the holiday's flag.
- **No re-ask of what the business does** (UX-39): the cover's "What the business does" is drawn from the kind of business and its products ("Manufacture of …" for a maker, "Trading in …" for a trader, else the products: Meera's reads "Roasted chana and roasted peanuts"), shown in the box as assumed until typed over, with a reset; every paper, the read-back and the companion read it (`factsOf` in `report/model.ts`). The owners, the process and the buyers: the words step (`report/Words.tsx`) is already off the walk (UX-43.15, held by the site check's `rep-words` absent); nothing asks them again.

Figures checked by hand (each again in `tests/report-links.test.ts` through the engine's `months()`, counting the instalments before the sale month): monthly, a 3-month holiday and the first sale 6 months after drawing: instalments at months 3, 4 and 5, three before the sale, take 6; quarterly, the same: the first at month 5, one before, a holiday of 4 fits; 24 months and 14 years is 192, past 180: (180 − 24) ÷ 12 = 13 whole years; 175 months of holiday leaves no whole year, no take; PMEGP 10 years takes 7, 2 years takes 3. Meera's case on the page: drawn December 2026, first sale 4 months on; a holiday of 3 puts one instalment before it ("Take 4 months"); 3 and 16 years run 195 months ("Repay over 14 years": (180 − 3) ÷ 12 = 14.75, 14 whole).

## Kept

`Words.tsx` stays in the tree, off the walk (it is read by the privacy page's list of what is kept); the holiday's own "Ours: 4 months. Put it back" under its box stays beside the flag, which adds why.

## The review (once, on de49e7a)

No MUST as marked; two SHOULDs taken as MUSTs, as each put a wrong figure or a take that does not fit before a customer:

- Fixed: the holiday's note could count more instalments than the loan has (no holiday, the first sale 24 months on, 12 instalments read "24 instalments fall"); the count now stops at the loan's, "all 12 instalments fall". The reviewer's sweep (holiday 0 to 14, sale 1 to 30 months, monthly and quarterly) matched the engine's `months()` in every other case.
- Fixed: Take all could leave a term past 180 (holiday 3, first sale 13 months on, 15 years: the years were worked from the typed 3, then the holiday's take made it 13, 13 + 168 = 181). The years that fit are now worked from the holiday that fits: 13 years, 13 + 156 = 169. Both in `tests/report-links.test.ts`.

## Carried

- `Words.tsx` and its state (`s.words`) could go entirely now that nothing asks them; that touches the privacy page and the kept drafts, so a later row.
- The instalment line under the loan's terms (MODE2c's "EMI … worked from these terms") is not built on the report: its EMI shows in the schedule on Your report.
- From the review (MINOR): a holiday typed as 0 reads "A holiday of 0 months"; "With no holiday" would read better.
- From the review (MINOR): the holiday's note hides the answer's "before your first sale" line with its rupees and month; the note keeps only the count.
- From the review (MINOR): a term past 180 with no take (PMEGP, holiday 175) also hides the bar's "a shorter holiday or repayment brings it within", leaving no next step.
- From the review (MINOR): after a take the tapped button goes and the focus falls to the page; it should land on the box changed.
- From the review (MINOR): the drawn activity lowercases a product's first letter ("Manufacture of amul ghee").
- A holiday within 180 with the typed years that the holiday's take then pushes past 180 shows the term's note only after the take.
- The flag's notes on the loan's step and on Your report share their test ids (`rep-misfit-holiday`): one shows at a time, but a reader of the page must scope to the step.

## End

- Merged: PR #496, the project report's linked fields flagged where they are asked and listed with "Take all" on the check (a holiday that ends before the first sale, PMEGP's years outside 3 to 7, a holiday and years past 180 months), and the cover's activity drawn from the products named.
- Carried: the nine items above, for a later polish row.
- For Rahul: walk the report on Meera's case with a 3-month holiday and 16 years (the shots in `docs/rows/mode3c/`), and say whether the notes read better than silence.
