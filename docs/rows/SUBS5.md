# SUBS5: an Excel statement into the client's books

The row: SUBS5 in `docs/rows/SUBS1.md` (feature 6, D-BIZ-39 point 8, "Excel first"). L, Extra (money). Built 30-11-2026 by the SUBS5 lane (Orchestrator 18), on SUBS2 (#336) and U1's read (`engine/read.ts`). Decision: D-UX-405. Traps it met: GOTCHAS, "A workbook's parts sit in columns left of their whole", "Drawings are printed inside the capital account", "A fold opened by a count closes under the finger" and "Fixtures written by JSZip churn unless their dates are set".

## The contract (brief-first)

- **Who:** a CA or a DSA with the client's statements in Excel (their own working, or an accounting package's export); a borrower on a phone with the file their CA sent.
- **Inputs:** one file, .xlsx or .csv. No question is added to any tool's default path (rule 17): the reader sits in `#read`, outside the site check's count.
- **Outputs:** each figure under its CMA head, with its sheet and cell, the line's words and the cell as shown, its unit (a crore sheet beside a thousand sheet), and a minus when it is taken away; the statement's own checks for each year (each side against its printed total, the profit worked from the heads against the profit printed, the two totals against each other); a tick each, or "Confirm all" for a year whose checks all tie; the ticked figures in the CMA, the projections and the client's books.

## What is built

- **The reader** (`engine/read-sheet.ts`, words in `engine/data/read-sheet.json`, pure, no DOM): finds each sheet's statement (by its title, the sheet's name, or its lines), its years (from the head row's dates or "Current year / Previous year"), and its unit (a cell saying "in lakh", the workbook's, or the borrower's choice when none is said). It reads lines side by side (liabilities left, assets right), parts printed in a column left of their whole (an accounting package's ledgers under their group), "Less:" lines, notes that stand in for their face line when they add up to it, and a later sheet repeating a year already read (left out, said in a note). A line it does not know is never guessed: it waits under "lines not matched to a head" for the borrower to say where it goes, or to leave it out.
- **Opening the file** (`site/src/doc/xlsx-read.ts`, `unzip.ts`): the workbook's cells, merged cells and number formats, on the device with the browser's own `DecompressionStream`; a .csv with commas, semicolons or tabs and Indian commas in its figures. Up to 8 MB and 2,00,000 cells. An old .xls, an .ods or a Numbers file is asked for again as .xlsx, in a sentence saying how.
- **One screen for both files** (`site/src/cma/Read.tsx`, the shared `ReadStatement`): "Read a statement (PDF or Excel)". The checks come before the figures. A head the statement does not have is listed once under the year, and "They are nil in 2025-26" counts them as nil only on the borrower's word ("Nil, as you said", with Undo). The same screen serves the CMA (both modes) and the projections; the client's card reaches it through "Read or type its books in the CMA data", and the band's "Keep these books in the card" (SUBS2) puts the ticked figures in the card.
- **Privacy:** nothing of a workbook leaves the device and no AI sees it. The privacy page says so, and `tests/privacy.test.ts` holds it to the code: no `fetch` in the three files, and the screen's workbook branch returns before the PDF's call to the reader.

## Figures checked, each a second way

- **Statement K, crores beside thousands** (`tests/fixtures/sheet-k-units.xlsx`: the balance sheet in crore, the profit and loss in thousand, the notes in lakh): 50 figures, all eight checks tie. `tests/read-sheet.test.ts` holds every one against case K's hand-worked lakh figures in whole paise (BigInt), not floating point. On the walk: reserves 2025-26 ₹23,60,000 from C7's 0.236 crore (K prints 23.60 lakh); sales 2025-26 ₹3,90,00,000 (K prints 390.00 lakh).
- **The client's card from that file:** sales ₹3.9 crore and ₹3.45 crore, profit before tax ₹40.5 lakh and ₹35 lakh, worked by the engine from the ticked heads; K prints 390.00 and 345.00, and 40.50 and 35.00, lakh.
- **An accounting package's export** (`sheet-t-traders.xlsx`, merged cells, a T-shaped trading and profit and loss account): materials ₹23,50,000 = opening stock 3,50,000 + purchases 24,00,000 − closing stock 4,00,000; the trading account itself 3,50,000 + 24,00,000 + 1,20,000 + gross profit 4,30,000 = 33,00,000 = sales 29,00,000 + closing stock 4,00,000. Liabilities 11,30,000 = capital 6,20,000 + bank 3,00,000 + creditors 1,80,000 + duties 30,000; assets 11,30,000 = fixed 2,00,000 + stock 4,00,000 + debtors 3,50,000 + cash 30,000 and bank 1,50,000. Profit 2,40,000 = 29,00,000 + 20,000 − 23,50,000 − 1,20,000 − 1,20,000 − 40,000 − 20,000 − 30,000. Drawings ₹1,20,000 from inside the capital account.
- **A loss year** (`sheet-loss.xlsx`, lakh): the loss −8 = 100 − 80 − 15 − 4 − 3 − 6; reserves −3 = 5 − 8, shown −₹3,00,000.
- **Totals that do not tie** (`sheet-k-untied.xlsx`): liabilities ₹1,86,60,000 against ₹1,88,60,000 printed, off by ₹2,00,000; that year has no "Confirm all".
- **No head it knows** (`sheet-stock.xlsx`): two lines placed by the borrower as stock, ₹1,25,000 + ₹18,000 = ₹1,43,000.

## Walked

390 px (iPhone 13, dark) and 1440 px (light), each extreme first: crores beside thousands (50 figures, 0 boxes filled before a tick, 50 after both "Confirm all"); an accounting package's books with merged cells (the nil offer, then all four checks tie, then Undo); a loss year; totals that do not tie; no head it knows (the fold stays open while both lines are placed); a 5.2 MB workbook with a 30,000-line ledger (read in about 1.1 s, the ledger's repeat said in a note); a file that is no workbook; an old .xls. Then the projections (25 of 25 boxes filled) and a new client: CMA, the Excel file, "Confirm all", "Keep these books in the card", the card's two years. No sideways scroll, no page error, no request to `/api` at any step.

Fixed on the walk: placing the first unknown line closed the fold under the finger; a loss showed as ₹-3,00,000; the fold still said "not matched" after both were placed; a missing check named the absent heads and the nil offer named them again (now once, under the year); a file that was no workbook was told to be a PDF; a cell's digits ran ungrouped (3,50,000.00 now).

## For Rahul

- **What it does:** choose the statements' Excel file (or a .csv) where the PDF was chosen before. Each figure shows the sheet and cell it came from and counts only once you tick it; a year whose totals all tie has one "Confirm all". Nothing of the file leaves the phone or computer, and no AI reads it.
- **What it asks of you:** a head the statement does not have (no term loan, no tax) is nil only when you say so, with one tap a year. A line it does not know waits for you to say where it goes.
- **Not yet:** a line the reader put under a head can be unticked and typed, not moved to another head (only the lines it did not know take a head from you). An old .xls is asked for as .xlsx.
- **Waiting on #340 (SUBS4):** the site check's own walk with an Excel file and the map's entries for the new files (`docs/twins.json`), both in files SUBS4 holds; they follow once #340 merges.
- No question for you.
