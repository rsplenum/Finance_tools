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
