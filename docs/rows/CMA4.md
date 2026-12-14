# CMA4

The row: `docs/HANDOFF.md`. Written 27-11-2026 by the RATIOS session, from the orchestrator's brief.

**The CMA, deeper**: Excel import of audited statements; Tandon II and I beside the turnover method; a completeness meter on Forms I to VI; drawing power with the stock and debtor statement; bank-specific formats; finding where a balance sheet's gap most likely is, never plugging it (D-UX-46)

Start from brief-first: Rahul's inputs and outputs in his words, one recommendation, the bold version built for real.

## From LAW1b (29-11-2026)
Rahul answered C1: "show both". The CMA shows the turnover method and the Tandon second method side by side, says which is higher, and marks it illustrative, on the page and on the PDF, Word and Excel copies. This PR's `tandonOf` (`engine/cma.ts`) and "The limit, three ways" already meet it, so LAW1b moved nothing and built no second copy. Two things are left for this lane. First, check that the engine says which method is higher, and by how much, as its own figure. Second, `cma.json` `tandon`'s share is a twin of `report.json` `workingCapital.mpbfSharePct` and of the report's second method (`engine/report.ts` `workedLimit`): one shared part should serve both.

## CMA4a: the accountant's CMA workbook read (14-12-2026)

Built on today's main, not by lifting the kept branch `cma4`: the reader SUBS5 built (`engine/read-sheet.ts`) already reads a workbook's statements, so the CMA forms are taught to it rather than a second importer kept beside it.

- **The forms read**: a sheet or a block titled Form II (operating statement) or Form III (analysis of balance sheet) is read by its numbered lines, each line's serial and the heading over it shown with its sheet and cell (`forms` in `engine/data/read-sheet.json`). Raw materials are its imported and indigenous parts; stocks-in-process and finished goods add their openings and take off their closings into materials; "of which salaries" moves out of selling and administration into employees; instalments of term loans due within a year go to the term loans, and to the twelve-month part. Sub-totals, "of which" lines and the forms' own totals are never counted twice.
- **The years ahead**: on the CMA (`ahead`), the estimate and the projection are read with the audited years, each column's own word (Audited, Estimated, Projected) shown; a column whose word does not match the CMA's year is said in a line ("The workbook calls the year ended March 2027 projected, but this CMA takes it as the estimate"). The projections tool still reads audited years alone.
- **What is not read**: Forms I, IV, V and VI, the limits, MPBF and ratios are said by sheet as worked out by the CMA from Forms II and III. A line the vocabulary does not know (a revaluation reserve) is listed to place by hand, as before.
- **The blank workbook** (`site/src/cma/template.ts`): "Download a blank CMA workbook" under the read gives How to fill, Form II and Form III under this CMA's five years, no formula (D-DOC-21); filled with case K it reads back every head and year to the paisa (`tests/cma-book.test.ts`).
- **Tests**: an RBI-forms workbook of case K (`tests/fixtures/cma-k-book.ts`) read for all 25 heads × 5 years against `site/src/cma/example.ts`, each again from the cells it cites, the four checks tied; the template read back by read-excel-file.

Carried:
- SHOULD: the checks' room is half a unit of the printed figure per cell, so a sheet in whole lakh gives each head half a lakh and a few-lakh double count can still tie the profit check (`checksOf`, `engine/read.ts`); the exact test per head against case K is the guard here.
- MINOR: a form's part shows its own label ("(a) Imported"); its heading ("Raw materials") is in the cite's heading but not in the label.
- MINOR: Tandon's MPBF and drawing power stay in CMA4, as the row said.
- From the fresh review of #585 (its two MUSTs fixed there: a "Ratios" note no longer skips the rest of an ordinary notes sheet, and "of which salaries" comes out of selling and administration only when printed under that line, else it waits to be placed):
  - SHOULD: a form line with its own figure and parts with figures ("9 Interest 10" over "(a) On working capital 6", "(b) On term loans 4") counts the line and offers the parts to place, so placing them as asked counts twice; take such a line as a heading and check its figure against its parts.
  - SHOULD: the forms' ignore pattern `(age )?(rise|increase|growth)( .*)?` also drops "Increase/(decrease) in stock"; narrow it to the rise in net sales.
  - SHOULD: "Term deposits" on a Form III that prints only "Current liabilities" and "Term liabilities" (no "Liabilities") has no side and waits; take the side from those headings.
  - MINOR: "Total inventory" on Form III waits to be placed; add it to the forms' totals or ignore list.
  - MINOR: the template's "Instalments of term loans due within one year" line names `tlDue12` as its head, though the reader also counts it in the term loans (as the round trip intends); its label in the code only.

End: merged #585, the CMA reads the accountant's own CMA workbook (Forms II and III, the audited years with the estimate and the projection, each figure with its sheet, cell and heading, counted once ticked) and offers a blank CMA workbook to fill. Carried: the points above, and CMA4's Tandon and drawing power. For Rahul: open the CMA, try "Download a blank CMA workbook", fill a year and read it back; say if a CA's real workbook (fictional figures) has lines it leaves to place by hand.
