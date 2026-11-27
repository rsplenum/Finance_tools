# PAPER2: the project report's paper, from the tree

Rahul, 26-11-2026: "We had also [to] revamp the project report, PDF and other files."

## PAPER2a (this PR): the paper drawn from the report factory's tree

- `site/src/report/paper.ts` (new): `paperFromTree(composed, meta)` turns `composeReport`'s tree into the `Doc` the PDF, Excel and Word writers print. The cover, the brief, chapters 1 to 12 in the tree's order, Annex A (statements, ratios, repayment) and its continuation (the loan month by month, the rules used), Annex B, and the version line in every footer ("Report no. FS-2026-SNK-0001, version 1 · 27 November 2026").
- `site/src/report/document.ts`: `reportDoc` now prints that paper. The page's old paper stays as `pageDoc` for the home's sample and scene (HOME3's files point at it now; switching them is HOME3's call or the roll-up's).
- No figure is worked out in paper code. The test traces more than 500 figures in the example to the tree, the page, the typed facts or the data (`tests/report-paper.test.ts`), and checks the hand-worked first year (sales 79,20,000, debt service 4,58,936, cash 10,62,086, DSCR 2.31).
- Excel holds the engine's figures as numbers, no formula (D-DOC-21); a figure printed with "%" stays as the printed text.
- An empty or part-filled page downloads a Provisional draft: the cover says "Provisional: N still needed" and a box lists what is still needed, in plain words.

## Decisions for the roll-up (product shape; Rahul may overrule)

1. Story facts the page cannot ask yet (why here, why now, the market, how the owners respond to a bad year) go under "Still to be written by the owners" in the brief. They do not mark the paper Provisional: no figure waits on them.
2. The proposal (the loan asked, its terms) stays in the brief as pairs, under "The proposal, as asked".
3. The tree names the site ("Made using Arthaganit"). Older tests forbade it; the tree's spec wins.
4. The home sample and the scene stay on the old paper (`pageDoc`) until HOME3 or the roll-up moves them.

## For LIB1 (engine wording, not fixed here)

- The tree does not plural "piece": "2,500 piece a month". Fix in `engine/report-compose.ts`.

## Carry into HANDOFF

- PAPER2a merged: the report download is now the tree's paper. `scripts/site-check.mjs` reads the new contents, sheets and words.
- `docs/twins.json`: paper.ts is a copy place on the "still-needed" row.

## PAPER2b plan (size L, next session, new branch from main)

1. Ask on the page what the paper lists under "Still to be written": the owner's name for one-owner businesses (the slot `who`, which drops sentences when missing), why here, why now, the market, the response to a bad year. Count the fields against rule 17 first: these sit under "More options" or a story step, not on the default path.
2. Print the operating and market chapters (3, 4, 5) as drawn pages: the process as a flow, the timeline as a bar from the first draw to the first sale, the buyers as a table of how firm each is.
3. Annex B (machines, quotes, photographs) and Annex C (papers attached) as their own laid-out pages.
4. The report number and version from REC1 once it exists; until then the fixed specimen number.
5. Read every file back (pdf.js, read-excel-file, mammoth); page images only for layout.

## PAPER2a review (27-11-2026, at the row's effort, branch `paper2a-review`)

**Checked.** Every base-case figure of the worked example (Meera Foods, 15-10-2026), all five years, against a second computation written apart from the engine: sales, fixed costs at 5% growth, EBITDA, depreciation by written-down value (3,60,000; 3,09,000; 2,65,350; 2,27,978; 1,95,968), term-loan interest (1,66,854; 1,36,269; 1,02,481; 65,156; 23,922), PBT, tax at 31.2%, PAT, cash available, DSCR 2.31 / 2.80 / 3.29 / 3.14 / 2.98, average 2.91 (66,66,982 ÷ 22,94,681), break-even 70.3% / 59.6% / 51.7% / 51.4% / 51.3%, interest cover, the interest before the first sale (90,000), EMI ₹38,245, the partners' 11,63,403 (39.3%). The project's return 32.4% by bisection on the flows as dated. Chapter 9's cases: worse 2027-28 DSCR 1.72 and cash 3.31 lakh; much worse 2027-28 (nine months, 9 EMIs, the interest before the first sale 1,35,000) DSCR 1.17. The month-by-month schedule now printed (first and last months by hand). Rules 12, 13, 19, 20, 21 hold (no figure outside the engine; "made using Arthaganit"; PAN and GSTIN not printed; no "architect"). Rule 17 not touched (paper only). The PDF read back with pdf.js and as page images (pages 11, 12, 22), the Excel copy with read-excel-file (Annex A and the monthly table hold the engine's exact numbers, no formula), the Word copy with mammoth (no messages). The page itself is unchanged by PAPER2a beyond its words; the site check downloads at 390 px.

**Found and fixed.**
1. "Annex A, continued. The loan month by month" had no month in it: a year chart and A.11, a second copy of A.8. Now A.11 is the term loan month by month (the engine's schedule, as the DSCR statement prints it), under its year picture; A.8 stays the one year-by-year table (`site/src/report/document.ts`).
2. Chapter 8's chart read "Over the loan 2.91" against the one-year level 1.25; the dial on page 4 reads it against 1.50. Each row now takes its own level (`drawn` in `paper.ts`), and the chart's note says what is drawn (`picture.cover-by-year` v3 in `engine/data/report/library/money.json`).
3. A list or table with nothing in it printed its heading: a borrower's own report showed "Still to be done", "Papers with this report" and the risks' header empty. Now a list or table with no rows prints nothing (`blocksOf`); the rows the tree writes ("None yet") still print.
4. The break-even chart cut its note to "break-even, share of", losing the figure: the bar chart's label column now fits its notes (`chart` in `site/src/doc/layout.ts`; the DSCR's short notes are unchanged).
5. A borrower's own report named no one in Chapter 1 and did not list the name as still to be written: the tree now lists it (`people()` in `engine/report-compose.ts`).

Tests: `tests/report-paper.test.ts` (the monthly schedule by hand, chapter 8's two levels, a borrower's own report with no empty heading, the break-even note whole in the PDF), `tests/report-compose.test.ts` (the missing name listed).

**For a decision on money (engine, class-wide; not changed here).** In the much-worse case 2027-28 makes a loss (−1,12,646) that is not carried forward: 2028-29 is taxed 91,042 on 2,91,802, where setting the loss off gives about 55,897 and the DSCR 1.56 for 1.48. The tax model errs low (safe for the lender) and is shared by the DSCR and the CMA, so a change is Rahul's call: carry a loss forward as the tax law allows, in every tool, or say on the paper that it is not.

**Notes (no change).** The working-capital limit is held at the first year's MPBF in every year while A.6 shows MPBF rising (3,77,556 to 5,03,408); the paper states it as an assumption. The cash flow folds the months before the first sale (2026-27) into 2027-28; A.8 shows their 90,000 of interest. A borrower's report reads "Report no. not yet numbered, version 1" until REC1. The Excel copy holds chapter tables outside Annex A's statements as printed text (its sheet note says so); exact numbers there would need each row matched to the engine's: PAPER2b.

## PAPER2b (27-11-2026, extra-high effort, branch `paper2b-drawn-pages`)

**What it is.** Chapters 3 to 5 and Annex B print as drawn pages in the PDF: the steps as a flow of boxes with the slowest step marked; the buyers by how firm each is, firmest first, each buyer a card under its level; the months from the first draw to the first sale as bars on a month strip; the price bands as bars on one scale with our price as a line; the photographs as frames, each saying it is to be added by the borrower. The tree is unchanged: `paper.ts` turns its picture blocks into a `drawing` that keeps its table as `plain`, `layout.ts` draws it, and the Word and Excel copies and the page's preview print the table as before (`plainOf`).

**Checked.** No figure is worked out for a drawing: the months and prices are read back from the tree's own words (`site/src/report/places.ts`) only to place a bar, and every word and figure the drawing prints is one the table prints (tested word by word, and the PDF read back with pdf.js for each drawing's words). Rules 12, 13, 19, 20, 21 hold; rule 17 not touched (paper only). The example's pages as images: chapter 3 (buyers, price ladder), the process, the timeline (Oct 2026 to Apr 2027, seven months), Annex B. The Word copy read with mammoth: the tables unchanged.

**Found and fixed while building.** The price ladder's line crossed a band's price: the drawing now lays bars, then lines, then words on white plates. An open band ("Above ₹400 a kg") was a sliver: the scale runs past it. The level's meaning was faint on a mid-tone header: now in ink.

**Falls back to the table**, so a picture never guesses: a timeline whose first or last day does not read as a month, or that runs past two years; a price ladder with a band that does not read, with two units, or with our price as a range; more than five levels of firmness; a drawing taller than a page. A step between that does not read keeps its words and draws no bar.

**Plan items.** 1 (ask on the page what the paper still needs) came with WRITE1's read-and-confirm step. 2 and 3: done, Annex B's photographs as frames. 4: REC1's report number and version, checked once REC1 merged (below). 5: read back as above.

**REC1 and WRITE1, checked once each merged into this branch.** REC1 numbers the paper in `reportDoc`: the footer reads "Report no. …, version … · date" on every page but the cover. The drawn pages are blocks inside their chapter's part, so they carry the same footer and print no number of their own; the PDF read back shows it on every page after the cover, for the example and for a borrower's own paper. WRITE1 holds a chapter back until the owners confirm it: the drawings are made inside the chapter's blocks, so an unconfirmed chapter prints its title and the unread line, with no drawing, and its drawing once confirmed. A borrower's own paper draws only the months to the first sale: the trade's steps, the buyers' story and the price bands reach only the specimens until the trade is asked (WRITE1.md). Tested in `tests/report-drawn.test.ts`.

**Set aside, in one line each.**
- Annex C as its own pages: the papers attached stay a list in Chapter 12, as SPEC4 lays it out; a page of their own would repeat it.
- The trade papers' "Rests on" column: the page passes only the trade's rules to the tree, so a trade pack's steps reach only the specimens (WRITE1.md); that question is a later row's, inside the question ceiling.
- The Excel copy's chapter tables stay printed text: they hold words, dates and price ranges, not the engine's figures, which sit in Annex A as exact numbers.
