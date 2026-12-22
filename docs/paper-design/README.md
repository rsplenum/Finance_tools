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
