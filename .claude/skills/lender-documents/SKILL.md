---
name: lender-documents
description: How documents are made, checked and changed in this repo - the PDF a borrower hands to a lender, the Excel copy for an accountant, the Word copy to edit, a printout - for the DSCR statement now and the construction estimate and project report later. Use it whenever a task touches site/src/doc/, site/src/dscr/document.ts, a download or print button, or what a downloaded file says, and before adding any PDF, spreadsheet or Word library.
---

# Lender documents

The paid product is the document a lender accepts on the first submission. It says only what the engine worked out and what the user typed, looks the same on every device, and can be checked as text.

**No disclaimers** (Rahul, 10-12-2026, D-UX-439): never write that a paper is not a CA's certificate, gives no opinion, is not a valuation or an offer, is unchecked, or that the lender decides. It costs the paper its credibility. `tests/no-disclaimers.test.ts` fails on them; only Rahul adds one.

## How a document is built

1. The engine's result reaches the page as views (`site/src/dscr/model.ts`). The statement and schedule views carry the words shown and the engine's exact figures (`n`).
2. A builder turns the page's state and preview into a `Doc` of plain blocks (`site/src/doc/doc.ts`): a title, pairs, facts two to a line, a strip of key figures, text, lists, a shaded box, tables and a signature. For DSCR it is `site/src/dscr/document.ts`.
3. The same `Doc` is written three times, with no library: `pdfOf` (`pdf.ts`), `xlsxOf` (`xlsx.ts`) and `docxOf` (`docx.ts`); the last two share a stored zip (`zip.ts`). A part is a new page in the PDF and the Word copy, and a sheet in the Excel copy.
4. The page makes the bytes in the tap itself, with no `await` before the click, so that phones allow the download.

No figure is computed in document code. The test that the document "holds no figure the page did not already show or the user did not type" fails if one is (`tests/dscr-document.test.ts`); give every new document the same test.

A paper line reads the facts as the engine took them (`inputOf` for the project report), never the raw box again: re-read, "50 L" became no limit and the rate fell off the proposal (SIM22e). A sentence that says why a figure is what it is ("its size follows from the days") holds only on the path where that is true: test it both ways.

Before changing a sentence or a figure on a paper, read its links: `docs/MAP.md` (written by `npm run twins` from a sweep of the repo) lists every file quoting each worked case's figure, reading each rule in `engine/data/` and quoting each sentence a test checks; the hook names them before the first edit. A sentence changed on the paper changes in every test quoting it, in the same commit.

## Two voices: the site teaches, the paper is issued (Rahul, 22-12-2026)

A guide or tool page speaks plainly to the reader; a PDF or Word paper is issued to a bank and carries the headings a banker and a CA expect. Never carry a page's conversational or promotional heading onto a paper.

- **Project report** (use, never): Project at a glance (not "At a glance: the findings"); Promoter and enterprise, Project description (not "Why this project makes sense"); Products and services (not "What the business will sell"); Operating arrangements, Operating capacity (not "How the business will work"); Implementation programme (not "Timeline to launch"); Cost of project, Means of finance (not "Where the money goes / comes from"); Basis of cost and proposed credit facilities; Basis of financial projections (not "Our assumptions"); Break-even and project returns (not "When it turns profitable"); Projected statement of profit and loss; Projected balance sheet; Projected cash flow statement; Debt service coverage computation (not "Can it repay the loan?"); Term loan repayment schedule (not "Can it pay the EMI?"); Working-capital assessment, Projected financial ratios and basis of computation (not "Key numbers", "Health check").
- **CMA data**: Form I — Particulars of existing / proposed limits; Form II — Operating statement; Form III — Analysis of balance sheet; Form IV — Comparative statement of current assets and current liabilities; Form V — Computation of maximum permissible bank finance (MPBF); Form VI — Fund flow statement.
- **DSCR statement**: Debt service coverage computation; Basis of computation and assumptions; Term loan repayment schedule.
- **Never on any paper** (`NEVER_ON_PAPER` in `site/src/doc/headings.ts`; `tests/paper-headings.test.ts` reads the PDF and the Word copy for them): At a glance: the findings, Why this project makes sense, What the business will sell, How the business will work, Where the money goes / comes from, Our assumptions, How much the business makes, What the business owns, Where cash goes, Can it pay the EMI?, What the money buys, Who pays, In its favour, All 8 meet the benchmark, Executive vision, Strategic imperative, Key viability highlights, Market opportunity, Why this venture is viable, Key takeaways, or any heading that sells or asks the reader a question. The financial summary stays neutral: the readings and their benchmarks, never a count of passes.
- The site keeps its own words: `headingOf` maps a library heading to the paper's at print time, so the on-screen paper (`pageDoc`) and the Excel copy are untouched. A block marked `paper` prints only in the PDF and the Word copy (the glance's cost and means of finance); one marked `again` only in Excel.
- **The compact grammar** (D-DOC-41, Rahul 22-12-2026; `tests/report-grammar.test.ts` holds each line on seven cases, PDF and Word):
  - *Three layers, three breaks.* The front is two pages: the cover with the contents at its foot, then Project at a glance. The appraisal's chapters run on under each other (01, 02 in the serif), then the annexures run on under each other. Only the glance, the first chapter and the first annexure start a page; a schedule that cannot open with six rows a set goes over whole. Mark a part `flow` to run on, and the paper's last chapter `ends` so the declaration keeps its room to sign.
  - *Fill.* Every page but the last is at least half full, the last a quarter. Never force a break to tidy a page: a short closing page takes lines from the page before (`lay()` in `layout.ts`).
  - *Keep and split.* A block stays whole only up to a third of a page. A longer table opens under its heading with its head and six rows and splits after a subtotal, six rows each side. No heading ends a page.
  - *Type and units.* No table under 8.5 pt; body 10 pt. Exact rupees on the cover's figures, the glance's cost and means and the monthly schedule; ₹ lakh to two decimals on annual statements, with one rounding note. The Excel copy keeps exact rupees. A column says its unit once, in its head.
  - *One home.* A table or a chart prints once on paper (D-DOC-27). Cost of project and Means of finance stand side by side once, on page 2 (a `side` block, totals on one line); the cost chapter is "Basis of cost and proposed credit facilities" and says only what page 2 does not. One table of ratios, in its annexure, with a "Basis of computation" strip under it; each ratio's worked sum is the Excel copy's (`again`).
  - *The monthly schedule.* Two sets of five columns (`sets: 2`: Month, No., Interest, Principal, Balance) in newspaper order, a bold total a financial year (`kind: 'total'`), the instalment and moratorium interest said once above it. One set where a figure reaches ten digits.
  - *Word.* The same blocks in the same order, the side-by-side tables and a two-column section for the schedule, flowing by Word's own rules: never promise it page for page.

A heading renamed on a paper is renamed in every test and `docs/MAP.md` line that quotes it, in the same commit.

## What a lender document says

Laid out as a chartered accountant's statement (D-DOC-04). Page 1, signed:

1. The borrower's name as the title; the lender and the date. While anything is missing, "Provisional" goes on every page, with a box of what is still needed. There is no status line once it is complete.
2. The loan's facts, two to a line.
3. The whole working as the page shows it: every line, nil lines too, in the order it is worked out (profit, cash available, debt service, the DSCR).
4. The average and the lowest year in a shaded strip under it.
5. The signature block.

Then the annexes, each from a new page: 1, the basis (the facts entered, each once, each with its basis in full, such as "Rs. 1,50,000 every year"; the method in plain words, with its source); 2, the repayment schedule.

**Never cut the working.** A layout change moves, groups and styles lines; it never drops one. The owner said: "don't compromise on the calculations. the presentation needs working not curtailing the calculation".

Page 1 states the benchmarks tested, Meets or Falls short against each, and the one largest loan with the amount asked (D-DOC-31, which sets aside D-DOC-03 for these). No paper prints the assumptions or what it takes as given, and the method is only its few equations (Rahul, 14-12-2026, D-DOC-36, which sets aside DSCR8 B4 and D-12): they stay on the page. Kept on the page and out of the documents: the page's own verdict sentence and the fewest instalments (D-DOC-03); how far this site checked the method (`sourceForLender` trims the data's notes); and the rules for building the figures (D-DOC-05). Change the document, never the engine or its data, to leave something out.

Ask only for facts the page does not already have (such as the borrower's name and the lender), once.

## Limits to know

- A paper never speaks to the user or the screen (COPY3): data reasons print through `paperLine` / `paperWhy` (`doc.ts`, `dscr/document.ts`), which cut "More options", "in Professional" and "on the page"; when cutting leaves the wrong words, give the reason a `paper` wording beside `why`. How sure a rule is stays on the page. `tests/paper-words.test.ts` reads every built paper (`tests/papers.ts`); add a new paper there.
- The PDF prints in IBM Plex Sans cut to Latin letters and "₹" (D-DOC-19), so Latin letters only. `printable()` checks what the user types; a name in Devanagari is asked for again in English letters. The Word copy keeps any letters.
- A table up to a third of a page stays whole with its heading; a longer one splits after a subtotal and continues under its header. Year columns that do not fit the width at 8.5 pt split into tables of even size, in the PDF and the Word copy alike (`measure` in `layout.ts`): ten years print as two tables of five.
- The Excel copy holds the engine's exact figures as numbers, with lakh and crore formats. It may carry formulas that prove a figure from others on the sheet, and none that work a projection out (D-DOC-40, which rewrites D-DOC-02 and D-DOC-21): the reports are the business, and a sheet that takes inputs becomes a calculator for other reports. A table asks for its checks (`proved` in `site/src/doc/proofs.ts`: a total against its lines, a ratio against its two sides, a balance carried forward, each written only where it holds to the rupee); the "Ratio Workings" sheet (`sheetOnly`) is the Excel copy's alone; `tests/excel-proofs.test.ts` fails on any other formula. It prints on A4, one page wide. A merged cell does not grow with its text in Excel, so `xlsx.ts` sets those rows' heights itself.
- The Word copy must follow the schema's order of elements, or Word refuses the file even when other readers open it. `docx.ts` notes the order wherever it builds properties.

## Tests: text, not screenshots

- Read files back with readers written by others (`scripts/read-doc.mjs`): pdf.js for the PDF, read-excel-file for the workbook, mammoth for the Word copy's body and JSZip for its header and footer. Assert lines and cells, and compare the figures with hand-worked cases.
- The papers' tests (vitest) build each file and read it back (`scripts/read-doc.mjs`); no browser check downloads them since D-TECH-141.
- A page count is measured, never forecast (22-12-2026: a memo promised 10 and 11 pages before anything was laid out; the build measured 12 and 13). Quote pages and fill only from a built file, and until one exists call the number an estimate.
- Only for a layout question, look at a page image. Render a PDF page with pdf.js and `@napi-rs/canvas` in Node (`standardFontDataUrl` pointing to `node_modules/pdfjs-dist/standard_fonts/`). The container's LibreOffice is only its core: `apt-get install libreoffice-writer libreoffice-calc`, then `soffice --headless -env:UserInstallation=file://<scratch>/lo --convert-to pdf` prints a .docx or .xlsx to a PDF to look at.

## Tradeoffs to tell the owner when documents change

- `window.print()` prints the web page: a second layout to keep in step with the PDF. Opening the same PDF for printing keeps one layout.
- A PDF library adds 100 KB or more to the page; our writer is small, but ours to maintain.
- Rahul has ruled (D-DOC-40): the Excel copy may prove its figures with formulas, and never project with them. A formula that takes an input lets one download make other reports, and is a second copy of the method.
- The Word copy can be edited, so what reaches a lender may differ from what the page worked out; the PDF is the copy to send.
- The files are made in the browser, so payment can gate the buttons, not the file itself.
