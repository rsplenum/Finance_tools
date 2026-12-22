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
