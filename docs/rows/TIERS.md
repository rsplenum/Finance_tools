# TIERS

The row: `docs/HANDOFF.md`. Written 27-11-2026 by the RATIOS session, from the orchestrator's brief.

**Project report templates, basic to advanced** (Rahul, 27-11-2026: "we do need templates for project reports, from basic to polished to sophisticated, whatever, to advanced"): one engine, each level adds chapters; Advanced adds monthly figures for the first year, best, base and worst cases, more than one loan or facility, an implementation timeline, and raw material by material with inventory; more trade packs beyond the four in `engine/data/report/trades/`

Start from brief-first: Rahul's inputs and outputs in his words, one recommendation, the bold version built for real.

## The contract (TIERS session, 28-11-2026)

- **Inputs:** none new. The level is a choice beside the download (inside `#download`), not a question: the default path stays at 22 fields (rule 17).
- **Outputs:** one report in three levels, each in PDF, Excel and Word, from one engine and one composer:
  - **Basic**: the short report a small loan needs. Who runs it, what it does, who buys, the cost and how it is paid for, sales and profit, repayment, the risks, the assumptions, the close, and the statements (no ratio table, no worked ratios, no cases).
  - **Advanced** (the default, today's report): every chapter of `standard.json`.
  - **Professional**: Advanced, plus the first year month by month (a new chapter), best, base and worst cases year by year, the timetable from the first draw to the last instalment, and every loan and facility in one table.
- **Who:** a borrower, a DSA or an accountant, on a phone or a desktop.
- **The data:** `engine/data/report/rules/levels.json`, dated, names each level's chapters and the parts it leaves out; the best case sits in each trade's case file beside the others, marked for Professional.
- **Money:** the month by month is new (`engine/report-month.ts`), worked twice: from the report's own years and from the inputs, the loan from its schedule and in closed form; the months must also add to the years. Hand-worked test in `tests/report-month.test.ts`.

## Done (TIERS session, 28-11-2026)

- **The levels**: `engine/data/report/rules/levels.json`; the composer (`engine/report-compose.ts`) prints a level's chapters, numbers them from 1 (annexes keep their letters) and renumbers every "Chapter N" in the words. Advanced composes exactly as before (a test holds it).
- **Basic**: leaves out chapters 4 (the unit), 5 (the timeline) and 9 (the cases) and the worked ratios table; every one of the nine questions a lender asks is still answered by a chapter it prints (tested on the three specimens).
- **Professional**: chapter 9, the first year month by month (a cash-against-due picture and a table: sales, costs, before interest, interest and fees, repaid, left, since the first sale; one sentence on the month that is tightest, or that every month leaves the same); a better case beside the worse ones (sales 10% more, materials 2 points less of sales, each trade's case file); "Each loan and limit" at the end of chapter 6 (the term loan, the interest added, the limit, each running loan, the CGTMSE guarantee); "The dates that matter" in chapter 5 (drawn, first sale, first instalment, full use, last instalment, each running loan's end).
- **The page**: "How full a report" inside the download (`#download`, so the 22 fields stand), each level drawn as its chapters, the added ones marked, with its count and one line. The file names carry the level (`Project report, Professional - Meera Foods.pdf`).
- **Money**: `engine/report-month.ts` works each month twice (the report's years and the loan's schedule; the inputs and the loan in closed form) and against its year; any difference withholds the months with the reason. Hand-worked in `tests/report-month.test.ts` (cases P, E with a running loan, R; quarterly; a guarantee fee; a holiday's interest added); the paper's table against the engine in `tests/report-compose.test.ts`; the files read back in `tests/report-paper.test.ts`.

## The level rules out what it leaves out (Rahul, 28-11-2026, D-UX-384)

Rahul: "Initial choices should eliminate irrelevant choices for the selected scenario." For the choice this row adds:

| Level | Left out, on the page and in the PDF, Excel and Word copies |
|---|---|
| Basic | The chapters "How the unit will work", "From the loan to the first sale" and "If things go worse": not printed, and not asked to be read and confirmed (`printedAt`, `site/src/report/Read.tsx`, `readNeeds`). The ratio table: not in the files, nor on the page's paper, whose section 6 is then "DSCR, break-even and working capital" (`leftOutAt`). Everything Professional adds. |
| Advanced | Everything Professional adds: the first year month by month, each loan and limit, the dates that matter, the better case. |
| Professional | Nothing. |

One test walks the three levels (`tests/report-paper.test.ts`, "each level leaves out"). The page's own check (its ratio table, its cases) stays at every level: the level is the report's, not the check's.

On the way, the site check's new "words run together" audit found the same join as "Viewreportsample" in the locked download buttons ("🔒Download PDF", every tool) and the steps' "←Back" (the DSCR); each now wraps its words in one span.

## Left (the next session, in this order)

1. **Raw material by material, with inventory**: each material's quantity per unit, price and stock days, in place of one share of sales. It needs new inputs under "More options" (rule 17) and a second computation of the stock; the month table then reads each material.
2. **A second new term loan** (a loan for the building and another for machines, or a later tranche): `engine/report.ts` takes one new loan; the facilities table already lists loans as rows.
3. **More trade packs** beyond the four in `engine/data/report/trades/`.
4. **Seasons**: the months spread each year evenly over the months it sells; a trade with seasons (sugar, ice cream, fireworks) needs a share by month, asked or from a dated trade file.
5. Basic keeps Annex A whole (the statements and the loan month by month); a shorter annex is a choice for Rahul.

## For Rahul

- **The names and the count** (answered, 28-11-2026, relayed by the orchestrator). A fourth level: "No". The names: "Basic advanced and professional". Done in this PR: the report once called Polished is **Advanced** (the default), and the one once called Advanced is **Professional**, in `levels.json`, the page, the papers, the tests and this file.
- **Prices** (answered, 28-11-2026, relayed). Priced apart: "Yes, that's the whole point of basic and advanced"; the figures: "It's 299,399,499" (Basic ₹299, Advanced ₹399, Professional ₹499). **Done in PRICE2** (28-11-2026): each level has its own price in `engine/data/price.json`, the Worker charges by level, a pass opens the level paid and those below, and each level's price shows on its choice while the gate is on. Open: does moving up pay only the difference? Until Rahul says, a higher level is a payment at its full price (the gate is off). Before PRICE2: The Worker charges from that file by paper, never by level, so a price per level needs the charge, the gate and what one payment opens to follow the level (does a Basic payment open Advanced if the borrower moves up, and does moving up pay the difference?). The safety check also held back a price edit asked by a trigger in this session. The next session: price per level in `price.json` with its source, the Worker charging by level, each price on its level, and Rahul's word on moving up.
- **The best case's size** (sales 10% more, materials 2 points less of sales) is assumed, like the worse cases, and says so in the report. Set it from a source when you have one.
- **Basic leaves out the cases of things going worse.** Some lenders ask for them on every loan; if so, Basic keeps chapter 9.
- **The months are even** when sales start at the year's start: each year's figure is spread evenly, and the report says so. A business with seasons needs your word on where the shares come from (item 4 above).
