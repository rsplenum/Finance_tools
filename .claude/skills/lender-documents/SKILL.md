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

## Two voices: the site teaches, the paper is issued (Rahul, 22-12-2026; every word since 23-12-2026, D-UX-455)

A guide or tool page speaks plainly to the reader; a PDF, Word or Excel paper is issued to a bank and carries the words a banker and a CA expect: its headings, and since D-UX-455 every label, row stub, column head, chart title, sentence and footer. Never carry a page's conversational or promotional words onto a paper.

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
  - *Width* (Rahul, 25-12-2026, D-DOC-42, over PAPER3's "as wide as its columns"): every paragraph and table fills the 493 pt between the margins, on every tool's paper. `measure` gives the names up to one line each and the figures the rest, each column the same; a column of words takes what the others leave. A table narrower than the page is a fault unless it stands beside another.
  - *The key ratios.* Eight, four to a line (`ratioGrid`), three short lines a cell: name, figure with its benchmark, year. Page 2 holds the whole glance on every case; what a year or an average leaves out is said once under the grid.
  - *An empty line is not printed.* A row or a one-line section that would hold only dashes because the borrower gave another kind of figure (capacity, on yearly sales) is left out of all three copies. A label that would stand on every row of a run of years is a subheading over rows named by the year.
  - *Signs.* ₹, ÷, ×, −, ≥ and ≤ are drawn, never "Rs", a hyphen or a box; a figure under nil carries "−" (`SIGNS` in `voice.ts`), so a reader of a paper's text accepts both.
  - *Documents to submit with this application* (D-DOC-43): before the declaration, from `engine/data/report/library/documents.json`; each row names its source and prints only where its condition holds. Add a paper there, never in document code.
  - *Word.* The same blocks in the same order, the side-by-side tables and a two-column section for the schedule, flowing by Word's own rules: never promise it page for page.

A heading renamed on a paper is renamed in every test and `docs/MAP.md` line that quotes it, in the same commit.

### Voice 2: every word of an issued paper (Rahul, 23-12-2026, D-UX-455)

Institutional Indian banking and CA English. The standard term is the plain language here, because the reader is a credit officer.

- **Third person only**: never "you", "your", "we", "our". The borrower is "the borrower", "the firm", "the promoter".
- **Verbs**: seeks, proposes, is assessed at, works out to, is repayable in. "Term loan sought ₹12,00,000 at 12% a year, repayable in 96 equated monthly instalments", never "asks a term loan".
- **Terms** (use, never): Promoter’s contribution, Margin money (Your own money, Own money); Term loan sought (Loan asked, The loan you need); Cost of project, Means of finance (What the project costs, Where the money comes from); Cash available for debt service (Cash left to repay the loan, cash for the loan); Debt service (What is due to the bank, what is due); Maximum eligible loan (The largest loan); Year of lowest DSCR, Minimum DSCR (Worst year, Lowest year); Average DSCR (On average); Manufacturing, Trading, Services (Making goods, Buying and selling, My own skill); Current assets, Current liabilities (Owns, turning to cash within a year; Owes within a year); Interest during construction, Pre-operative interest (Interest before sales start); Process flow, Operations (The steps the work goes through); Total interest, Total repayment (Interest in all, Paid in all); Opening balance, Closing balance (Owed at the start, Owed at the end); "where the benchmark is a maximum" (where the level is a most); year-wise (year by year); Promoters’ IRR on every paper, "the discount rate at which the net present value of the promoters’ cash flows is nil".
- **No tutorial**: never define the DSCR or explain basic accounting to a credit officer. The equation under "Basis of computation" stays.
- **No reassurance**: the footer is `Prepared using Arthaganit · DD-MM-YYYY` (`preparedLine`) and the page number. Never "worked out twice", "only when both agree", "no pass or fail", "Made with Arthaganit on … from the figures entered".
- **No "The answer" tag**: the chosen option is "(selected)", the CMA's figure "Assessed limit".
- **Units**: the unit the activity sells by, never "piece" for a service (a hotel's room-night, a canteen's meal), said once in the column's head. One working table prints every amount to the paisa or none.

**How a paper gets its voice** (`site/src/doc/voice.ts`): a string only the paper prints is written in Voice 2 at its source (each tool's `document.ts`). A string the screen also shows, or the project report also prints, keeps its source and is mapped as the paper is made: `VOICE` is the list of maps, `voiced(doc)` walks every block, and `issued(f)` wraps a paper's builder (each short paper exports `issued(briefed(…))`). The screen, the on-screen preview and the project report are untouched by it. A new shared string gets a map there, never a second copy of the sentence.

**A longer label is looked at in a render:** the PDF never wraps a first column’s head, and it draws every head bolder than it measured it, so "Repayment option" printed over "Maximum eligible loan" with every text test green. `tests/paper-voice.test.ts` ("no head runs into the next column") measures every paper’s heads in the PDF. The Word copy sizes a column for its head’s widest word in bold, less the cell’s margins (`headRoom` in `docx.ts`, PAPER-HEADS): Word breaks a word only when it alone is wider than its cell, so `tests/word-heads.ts` names every head whose widest word does not fit, on all the papers.

**A longer row stub is measured in the narrowest table that prints it:** "Less: interest on the proposed term loan" wrapped in a DSCR statement’s seven-column table and pushed it to a ninth page, and a longer term on the report’s page 2 pushed the glance over. `VOICE` is one list, so a map written for the report rewrites every paper that prints the same string: after any map, compare each short paper’s words and page count with main (`tests/prove/paper-counts.run.test.ts`, `COUNTS_OUT=<folder>`).

**Two checkers read a paper by its labels, so a relabel can switch them off without a red test:** the Excel proofs (`site/src/doc/proofs.ts`, D-DOC-40) find a table's total, ratio or carried balance by its head and stub, and the caster (`engine/prove/footing.ts`, `tests/cast-papers.test.ts`) finds each sum by a label pattern. When a label changes, add the new label beside the old one there, then count: the formulas in each workbook and the label matches of each pattern, against `main`. A count that falls is a check lost.

**The Word copy's years**: `run()` in `docx.ts` writes a financial year ("2027-28") with Word's non-breaking hyphen, so no narrow cell breaks it; `scripts/read-doc.mjs` reads it back as a hyphen.

`tests/paper-voice.test.ts` reads all three copies of every short paper, and of the project report’s cases in `tests/report-cases.ts` (Kiran, the restaurant, the hotel), with the guards in `scripts/slop.mjs` (`paperVoiceHits`, `stackedPossessive`, `brokenWords`, `spaceBeforePoint`, `serviceUnitHit`, `mixedPaise`); `tests/no-disclaimers.test.ts` holds the reassurances. `PENDING` in both is empty since VOICE2-REPORT (23-12-2026) and stays so. The level-1 report (`reportDoc` alone, the home’s sample) prints the model’s and the DSCR tool’s words, so read it as well as the composed report.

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
- The Excel copy holds the engine's exact figures as numbers, with lakh and crore formats. It may carry formulas that prove a figure from others on the sheet, and none that work a projection out (D-DOC-40, which rewrites D-DOC-02 and D-DOC-21): the reports are the business, and a sheet that takes inputs becomes a calculator for other reports. A table asks for its checks (`proved` in `site/src/doc/proofs.ts`: a total against its lines, a ratio against its two sides, a balance carried forward, each written only where it holds to the rupee); the "Ratio Workings" sheet (`sheetOnly`) is the Excel copy's alone; `tests/excel-proofs.test.ts` fails on any other formula. It prints on A4, one page wide. A merged cell does not grow with its text in Excel, so `xlsx.ts` sets those rows' heights itself, and lends a fact's words one more column where the table beside them is narrow (`roomy`).
- The Word copy must follow the schema's order of elements, or Word refuses the file even when other readers open it. `docx.ts` notes the order wherever it builds properties.

## Tests: text, not screenshots

- **`npm run check-papers` before and after any change that a paper’s words, figures or layout could feel** (Rahul, 31-12-2026): every issued paper’s PDF, Word and Excel file against `main`, byte for byte, in under a minute. A paper meant to change is named in the PR. A new list of papers joins `tests/prove/issue-papers.run.test.ts`.
- Read files back with readers written by others (`scripts/read-doc.mjs`): pdf.js for the PDF, read-excel-file for the workbook, mammoth for the Word copy's body and JSZip for its header and footer. Assert lines and cells, and compare the figures with hand-worked cases.
- The papers' tests (vitest) build each file and read it back (`scripts/read-doc.mjs`); no browser check downloads them since D-TECH-141.
- A page count is measured, never forecast (22-12-2026: a memo promised 10 and 11 pages before anything was laid out; the build measured 12 and 13). Quote pages and fill only from a built file, and until one exists call the number an estimate.
- Only for a layout question, look at a page image. Render a PDF page with pdf.js and `@napi-rs/canvas` in Node (`standardFontDataUrl` pointing to `node_modules/pdfjs-dist/standard_fonts/`). The container's LibreOffice is only its core: `apt-get install libreoffice-writer libreoffice-calc`, then `soffice --headless -env:UserInstallation=file://<scratch>/lo --convert-to pdf` prints a .docx or .xlsx to a PDF to look at (map IBM Plex Sans to Liberation Sans first: GOTCHAS, REPORT37-W2).

## Tradeoffs to tell the owner when documents change

- `window.print()` prints the web page: a second layout to keep in step with the PDF. Opening the same PDF for printing keeps one layout.
- A PDF library adds 100 KB or more to the page; our writer is small, but ours to maintain.
- Rahul has ruled (D-DOC-40): the Excel copy may prove its figures with formulas, and never project with them. A formula that takes an input lets one download make other reports, and is a second copy of the method.
- The Word copy can be edited, so what reaches a lender may differ from what the page worked out; the PDF is the copy to send.
- The files are made in the browser, so payment can gate the buttons, not the file itself.
