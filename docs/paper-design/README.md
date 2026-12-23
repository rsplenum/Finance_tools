# The papers, drawn again (PAPER2)

A pre-design of the seven papers, from today's sample cases and the engine's own figures: open the PDFs here. `before-after/` sets today's first two pages beside the new ones.

Made by `npm run paper-design` (Chromium prints `design/papers/render.ts`; set `PW_CHROMIUM` to the browser's path where the repo's Playwright has none). Row PAPER3 (done 14-12-2026) made `site/src/doc/pdf.ts`, `layout.ts` and `docx.ts` print the same; `before-after/paper3/` sets for each paper its first three pages before, after (PDF and Word) and in the pre-design. The project report (10 against 9) still runs a page over the pre-design: the next look at it starts there. The eligibility came to its two pages on 15-12-2026 (Rahul asked).

| Paper | Before PAPER3 | Pre-design | PDF after PAPER3 | Word after PAPER3 |
|---|---|---|---|---|
| DSCR statement | 9 | 8 | 8 | 7 |
| Project report | 13 | 9 | 10 | 9 |
| CMA data | 6 | 5 | 5 | 4 |
| Planning estimate | 3 | 3 | 3 | 3 |
| Home-loan eligibility | 4 | 2 | 2 | 2 |
| Repayment schedule | 5 | 3 | 3 | 3 |
| Projections | 7 | 5 | 5 | 4 |

No paper prints the assumptions, and the method is only its few equations (Rahul, 14-12-2026, D-DOC-36): 35 pages against 47 today.


## PDF-REDESIGN (22-12-2026)

Every paper in the editorial face: a `#fffefa` page, navy `#203c50` text with a 1.2 mm spine at the left edge, steel blue `#6f8798` for labels and rules, terracotta `#a86b50` for a shortfall only; IBM Plex Serif for the cover title, the chapter numbers and the headings, IBM Plex Sans for the rest. Each chapter and annexure starts a page; a long table runs on under its own head ("…, continued") with "· Continued" in the running header; nothing short stands alone atop a page; a statement said twice prints once in the PDF and the Word copy. `before-after/redesign/` sets each paper's first pages before over after, the four extremes too (`kiran`, `report-8y`, `report-10y`, `dscr-120m`, `report-provisional`), and `dscr-word.jpg` the Word copy as LibreOffice prints it.

| Paper (PDF pages) | Before | After |
|---|---|---|
| DSCR statement | 8 | 9 |
| Project report (sample) | 9 | 12 |
| CMA data | 5 | 6 |
| Planning estimate | 3 | 3 |
| Home-loan eligibility | 3 | 3 |
| Repayment schedule | 3 | 4 |
| Projections | 5 | 6 |
| Kiran Packaging, the worked report | 26 | 37 |
| The report over 8 years | 28 | 40 |
| The report over 10 years | 31 | 42 |
| DSCR over 120 months | 11 | 12 |
| Provisional report | 2 | 2 |

The pages added are chapters that now start a page of their own and tables kept at the print floor (8 pt, the monthly schedule 7.5 pt) instead of being set closer.

## Bank-document headings and the editorial pass (22-12-2026, PR #683)

The PDF and the Word copy carry the headings a banker and a CA expect (`site/src/doc/headings.ts`; skill lender-documents, "Two voices"); the site's pages keep their own words, and the Excel copy its figures. `before-after/headings/` sets each paper's first six pages before (top row) over after: `kiran.jpg`, `report.jpg`, `dscr.jpg`, `cma.jpg`; `kiran-all.jpg` the whole worked report; `kiran-word.jpg` and `cma-dscr-word.jpg` the Word copy as LibreOffice prints it; `extremes.jpg` the 10-year report, the 120-month DSCR and the provisional report.

- A calm cover: the kicker, the serif title, a thin navy rule, three figures (project outlay, term loan, promoter contribution) and the meta strip.
- The glance on one page: the key figures four to a line, the cost of project and the means of finance as two short tables (on the PDF and the Word copy only, `paper: true`).
- Chapters 01 to 10 run on under each other; Implementation, Projected operating performance, Debt service coverage, Sensitivity and every annexure start a page. Annexure F only when there is a working-capital limit.
- Nothing ends a page alone: a chapter's title goes over with its first block, a heading with the start of its table or the whole of a short one and its note (`lay()` and the heading case in `layout.ts`; `tests/paper-headings.test.ts` reads every page's foot).
- Tables: a navy head band with white heads, a pale wash on every other row, at 8 to 10 pt.

| Paper (PDF pages) | Before | After |
|---|---|---|
| DSCR statement | 9 | 9 |
| Project report (sample) | 12 | 11 |
| CMA data | 6 | 6 |
| Kiran Packaging, the worked report | 37 | 28 (Word 27) |
| The report over 8 years | 40 | 36 |
| The report over 10 years | 42 | 40 |
| DSCR over 120 months | 12 | 12 |
| Provisional report | 2 | 2 |

The worked report's 28 pages against the brief's 18 to 22: Annexure G (each ratio worked out, 6 pages) and the month-by-month repayment (3 pages) are working that is never cut, and each forced break starts a page.

## Session 2 (22-12-2026, PR #683, row PDF-COMPACT2, ledger UX-76)

The DSCR statement and the CMA data on the same grammar, the Excel copy's proofs, and the five points of Rahul's audit. Pages as they print, in `before-after/compact/`: `dscr-five-years.jpg`, `dscr-ten-years.jpg` and `dscr-ten-years-word.jpg`, `cma-data.jpg` and `cma-data-word.jpg`, `ten-years-2-6.jpg` (the glance on a failing case) and `ten-years-12-17.jpg` (Annexure E from a fresh page). Measured from built files, never forecast; the Word copies printed by LibreOffice 24.2.

| Paper | Before | PDF pages, fill of each (%) | Word pages, fill of each (%) |
|---|---|---|---|
| DSCR statement, 5 years (60 instalments) | | 6: 93, 84, 77, 72, 99, 29 | 6: 97, 97, 87, 73, 98, 33 |
| DSCR statement, the sample (96 instalments) | 9: 95, 50, 55, 86, 36, 72, 98, 98, 95 | 6: 99, 98, 85, 92, 98, 71 | 6: 98, 99, 92, 99, 94, 99 |
| DSCR statement, 10 years (120 instalments) | | 7: 99, 98, 85, 81, 96, 98, 32 | 7: 98, 99, 92, 91, 99, 99, 45 |
| CMA data, the sample | 6: 87, 96, 36, 86, 71, 43 | 5: 87, 97, 91, 85, 39 | 5: 89, 99, 100, 88, 38 |
| Project report, restaurant | | 12: 98, 90, 87, 74, 88, 95, 59, 81, 81, 90, 61, 76 | 12: 79, 87, 77, 76, 97, 91, 85, 98, 99, 99, 28, 74 |
| Project report, Kiran Packaging | | 13: 98, 99, 87, 96, 99, 99, 59, 95, 90, 89, 64, 97, 43 | 13: 81, 94, 75, 99, 68, 47, 89, 85, 91, 87, 100, 90, 93 |
| Project report, nine years | | 15: 98, 99, 87, 91, 60, 61, 97, 65, 85, 81, 78, 86, 68, 97, 64 | 14: 79, 92, 75, 99, 91, 52, 87, 85, 99, 97, 95, 99, 99, 60 |
| Project report, ten years | | 17: 98, 99, 87, 91, 62, 63, 96, 68, 71, 88, 92, 61, 98, 85, 79, 99, 39 | 17: 79, 92, 75, 99, 95, 54, 87, 85, 99, 53, 86, 59, 99, 99, 64, 99, 33 |

The PDF holds the floor on every case (`tests/report-grammar.test.ts`, `tests/paper-grammar.test.ts`). The Word copy flows by Word's rules and is not held to it: two pages stay short, Kiran's page 6 at 47% and the restaurant's page 11 at 28%, each the page before a schedule that starts a fresh one.

What each DSCR page holds, ten years: 1 the statement's first page whole (the benchmarks tested, the year by year chart, the largest loan, the contents in two columns at its foot); 2 and 3 the computation and the signature, with the sensitivity under it; 4 the ISCR by year and the basis; 5 the five schedules and the repayment schedule's chart and year table; 6 and 7 the months in two sets, a bold total a financial year. The CMA keeps Forms I to VI in their order: 1 the limit, Form I and the signature; 2 Forms II and III; 3 Form III's assets, then the working-capital chart and Form IV; 4 Forms IV to VI; 5 the ratios.

Built this session, each one line to undo:

- A part marked `onePage` (the report's glance, the DSCR's first page) is measured from a page's top; where it runs over, its gaps close a step at a time, four steps, before a line goes over. The same closing brings back a chapter's last few lines (under six) that would open a page alone, where it adds no page (UX-76.1, UX-76.4a).
- `BOTTOM` is 58 pt: no line of a page's body within 18 pt of the footer's line (UX-76.4b). It costs every page 8 pt.
- On ten years Annexure E opens a page (`splitStarts`) and each table of five years prints whole (`whole`). On nine years E runs on under D, as the half-full floor asks. Landscape annexures are row PDF-LANDSCAPE, after launch.
- A short contents list on a compact paper stands in two columns, so the page it closes keeps its room.
- A heading, its line or two of words and the table they introduce stay together.
- The Word copy writes the schedule's two sets as sections of at most 100 rows, each cut after a year's total: LibreOffice sets a balanced two-column section that runs over three pages with one row on its middle page.
- On a compact paper with no cover the Word copy lets the second part run on: Word cannot hold a part to its page, so a first page that runs over leaves no few lines alone.
- The Word copy breaks where the PDF broke only because its page was full while a later part still starts a page by the paper's own order; after the last such part it runs on (`breaksOf`, `full` against `broke`).

**The Excel copy's proofs (D-DOC-40).** `site/src/doc/proofs.ts` writes a check beside figures already on the sheet: a total against its lines, a ratio against its two sides, a balance carried forward from the row above (the check cell reads 0). Each is written only where it holds to the rupee as printed, so no check shows a miss the cast made. The "Ratio Workings" sheet (`sheetOnly`: never in the PDF, the Word copy or the on-screen paper) carries each ratio's numerator and denominator lines. "Returns and margins" says per cent once, in its head. Formulas written: the restaurant 269, Kiran 387, ten years 549, the DSCR 149 (ten years 183), the CMA 43; recalculated by LibreOffice, no error cell and none off its stored value. `tests/excel-proofs.test.ts` reads every formula back and fails on one that is no check.

## The compact grammar (22-12-2026, PR #683, D-DOC-41)

The project report as three layers: a front of two pages, the appraisal's chapters running on, the annexures running on. Three things start a page (the glance, the first chapter, the first annexure); every page but the last is at least half full. `before-after/compact/` holds the pages as they print: `kiran-1-6.jpg` and `kiran-7-13.jpg`, `restaurant-1-6.jpg` and `restaurant-7-12.jpg`, `kiran-word.jpg` and `restaurant-word.jpg` (the Word copy as LibreOffice prints it: the glance, a chapter page, the last annexures, the schedule), and `extremes.jpg` (the ten-year report with its 120 instalments, the ₹16 crore loan's one-set schedule, the provisional report).

| Project report (PDF pages) | Before | After | Word copy |
|---|---|---|---|
| Five-year restaurant | 25 | 12 | 12 |
| Kiran Packaging, seven years with a working-capital limit | 28 | 13 | 13 |
| Ten years, 120 instalments | 40 | 17 | 17 |
| A ₹16 crore loan (schedule in one set) | | 15 | 14 |
| The worked example (Meera Foods, with photographs) | | 19 | 19 |
| Provisional report | 2 | 2 | |

Fill of each page, per cent of the page's height in ink:

| Paper | Page by page |
|---|---|
| Restaurant | 98, 89, 86, 73, 86, 99, 53, 80, 80, 87, 60, 75 |
| Kiran Packaging | 98, 98, 86, 93, 91, 68, 92, 94, 89, 86, 70, 98, 41 |

What each page holds, Kiran Packaging: 1 cover and contents; 2 Project at a glance (Cost of project beside Means of finance, in rupees); 3 chapters 01 to 04; 4 basis of cost and facilities, capacity and sales; 5 break-even, returns and the coverage chart; 6 sensitivity; 7 basis of projections and the declaration; 8 Annexures A and B; 9 C and D; 10 and 11 E, the ratios, their basis and the project return; 12 F and the schedule; 13 the schedule's last years.

Choices made in the build, each one line to undo:

- The annexures run A profit and loss, B balance sheet, C cash flow, D DSCR, E ratios and basis, F working capital (only with a limit), G the schedule, H photographs.
- On paper only where no other exhibit says it: the loan-by-year chart gives way to the schedule's year totals; the glance's drawn DSCR and profit bars, the ISCR working table and the chapter's "Selected projected financial ratios" stay in the Excel copy.
- The schedule keeps an instalment number beside each month. The right set may run one row longer than the left. A short tail is shared evenly over the schedule's last two pages.
- One set of the schedule from loans of ₹10 crore, where a figure reaches ten digits: from ₹1 crore to ₹9.6 crore two sets still fit at 8.5 pt.
- The annexures always open a fresh page, so the declaration keeps room to sign above the page's foot; a closing page under half full takes lines from the page before it.
- "Six rows each side" of a split counts lines where rows wrap.
- The sensitivity table prints "what the owner would do" only where a worse case says it.
- Year columns: seven and eight years print as one table. Nine years print the statements as one table at 8.5 pt and the DSCR and the ratios, a column wider, as two. Ten years print every statement as two tables of five on one page: the ten year heads alone take 400 of the page's 493 pt at 8.5 pt. A landscape annexure would hold ten in one table; not built.
- The Word copy cannot share a short tail or balance a closing page, and a schedule that starts a fresh page can leave the page before it short. Its glance shows the key ratios as a table where the PDF draws tiles.

Against the memo's 10 and 11 pages, the restaurant prints 12 and Kiran 13. The restaurant's page 7 is half full because the annexures take a fresh page after the declaration. Kiran's thirteenth page is the schedule's last years: 88 months and eight year totals are more than the foot of page 12 holds in two sets at 8.5 pt.

## Voice 2 on the six short papers (23-12-2026, Epic 1 Batch 1, D-UX-455)

The six short papers in the words a banker and a CA use, third person, with "Prepared using Arthaganit · DD-MM-YYYY" at the foot (skill lender-documents, "Voice 2"). Pages as they print, in `before-after/voice2/`: the PDF (`dscr.jpg`, `cma.jpg`, `estimate.jpg`, `eligibility.jpg`, `schedule.jpg`, `projections.jpg`) and LibreOffice's print of the Word copy (the same names with `-word`).

Measured on the sample cases, PDF and Word alike: the DSCR statement 6 pages, the CMA data 5, the estimate 3, the eligibility 3, the schedule 4, the projections 6. Of the 42 papers main builds, each keeps its page count but one DSCR case (the press with moratorium interest added, 8 pages to 7). LibreOffice's print of the six Excel copies shows no error value.

Seen by eye and mended: "Repayment option" ran into "Maximum eligible loan" on the eligibility's options table (now "Option"); "Benchmark" stood 3 pt from "Least favourable projected year" on the projections' ratios (now "Least favourable year"). A year no longer breaks at its hyphen in a Word cell. The lines that read "Total repayment: ₹35,91,148 principal and interest" in a text dump are a tile's figure and the note under it, on two lines on paper.

Seen and left, on main already (row PAPER-HEADS): in the Word copy "Instalments" breaks before its last letter on the eligibility's options table, and "(audited)" before its bracket on the CMA ratios.
