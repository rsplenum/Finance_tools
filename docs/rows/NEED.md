# NEED: the project report, from the need

Rahul, 03-12-2026 (D-UX-411): *"We also need to fix the project report from the beginning, the simulator fixes the output but how we collect information from the user needs a serious relook. We ask information as we have to just fill in the blanks. We don't use progressive disclosure, for example we never ask about their business needs, currently the module assumes everyone wants to start a new business from scratch, even a brownfield business can require a project report for diversification or expansion or horizontal or vertical integration or many other possibilities. We have really not widened our perspective and vision apart from the simulator part. We have to do away with the idea of a calculator and fill in the blanks report."* And on the three parts: *"1. How we collect information from the user about their business or needs 2. How do we process that information 3. How do we present our findings and prepare the report. And each part needs a serious and out of the box design rethink."*

**When:** after the simulator (`docs/rows/SIM.md`), and before the home plan in 3D (`docs/rows/HOUSE.md`), in Rahul's order. Where "the simulator is done" falls is his: see "For Rahul".

**How to read this file when you build a row:** read "What is wrong today", "What it is", "Words", "Six rules" and your row. Read the part (collect, process, present) your row names. Not the rest.

## What is wrong today

Read in the code on 03-12-2026, so each row knows what it replaces:

- **One form for everyone.** Six steps in a fixed order: the business, the cost, the loan, sales and costs, the write-up, check (`STEPS` in `site/src/report/Report.tsx`). Every owner meets the same blanks, whatever he wants to do.
- **A running business is a way of typing sales.** "Today's sales and a new line" is the third choice inside step 4 (`SALES_BY`), not a first question. It asks today's sales and their growth, and nothing from the books: no audited year, no balance sheet (loan-cash-model, "Past audited years": **Open** for an expansion).
- **What an expansion carries is assumed, not asked.** Its running loans stand outside the balance sheet and the cash flow (`report.json` `runningOutside`); its losses carried in are none (`lossesBefore`); the working-capital limit is used in full and never grows (`wcUsed`); the loan is drawn at once (loan-cash-model's open cells for the project report).
- **Costs asked as ratios.** Materials as a share of sales (`variablePct`): a figure an owner works out for us, not one he knows.
- **Two purposes only:** a new unit, or a new line beside today's sales. No modernisation, takeover, integration, new site, move, a cost saved, a rule met.
- **The check comes at the end.** The business is seen only after the blanks are filled; the simulator (SIM) then flies a plan typed as a form.

## What it is

From a form that prints a report, to a guide that starts from what the owner wants to do, builds his business as it is and as it would be, tests the plan, and then writes the papers. One model under it all: SIM's kernel flies it; NEED gives it the business as it is today and the changes the project makes.

| Part | Today | Rebuilt |
|---|---|---|
| **1. Collect** | Fill in six steps | An interview that starts from the need, reads a running business from its own papers, asks each change in the owner's own units, shows his business forming as he answers, and pushes back where an answer is out of line |
| **2. Process** | One new project's statements | The business and its changes, flown twice, without and with; each purpose answers its own question; the whole business carries all its loans |
| **3. Present** | A check page, then the report | His answer said once, in the words of his purpose, with its own picture; then three papers from one case: the lender's, his own, his CA's |

## Words (use these, on screen and in code)

SIM's words stand (Plan, Flight, Ledger, Black box, Referee and the rest). NEED adds:

| Word | Meaning |
|---|---|
| **Need** | The owner's answer to "What do you want to do?". It decides the changes, the questions, the tests, the pictures and the chapters |
| **Business** | His business as it is today: its lines, its shared costs, its loans, its terms of trade, its books. Empty for a new one |
| **Line** | One thing it sells, in the owner's units: how many, at what price, what goes into one |
| **Change** | One thing the project does to the business: add a line, grow a line, cut a cost, replace a machine, buy a business, open a site, move |
| **Project** | The changes asked together, what they cost and how they are paid for |
| **Without** | The business flown with no project, from its books at its own trend |
| **With** | The business flown with the project |
| **The project's own** | With less without: what the project adds |

## The needs (the first question)

Rahul's list widened (rule 16: his lists are examples). NEED0 shows it to him; a need not here becomes a row. More than one may be chosen ("and something else too"): expanding and modernising at once is common.

| Group | The need, in the owner's words | The changes | The question it must answer | Without | Today |
|---|---|---|---|---|---|
| Start | Start a new business (make, serve, trade, a shop) | Lines added to an empty business | Is it worth doing; can it repay; does the cash last to full sales? | Nothing | Yes |
| Start | Buy a franchise | As above, with its fee and royalty | The same, after the brand's share | Nothing | No |
| Start | Buy a running business | A business bought, at a price | Does what it earns pay back the price; can it repay? | Nothing, or his own business | No |
| Grow | Make more of what I make (expansion) | A line's capacity grows | Does the increase pay; can the whole carry all its loans? | The books | Part: no books |
| Grow | Add a product or service (diversification) | A line added, sharing costs | The same, and what it shares and takes from the old lines | The books | Part: no books |
| Grow | Make what I now buy (backward integration) | A line whose output replaces a bought input | Is making cheaper than buying, after the money it ties up? | The books | No |
| Grow | Take my product further: process, pack, sell direct (forward integration) | A line that takes another line's output | The margin gained against the money and the new risk | The books | No |
| Grow | Buy or join a business like mine (horizontal) | A business bought, lines and costs joined | The savings from size against the price | The books | No |
| Grow | Open another unit, branch or outlet | A site with its lines and fixed costs | Does the site pay on its own; can the whole carry it? | The books | Part, as a new line |
| Change | Replace or upgrade machines (modernisation) | A line's cost a unit falls, its capacity or quality rises, the old machine sold | Does the saving pay back the machine? | The books | No |
| Change | Cut power or fuel bills (solar, efficient machines) | A cost falls | The same | The books | No |
| Change | Meet a rule or a buyer's standard (pollution control, fire safety, a certificate to export) | A cost to stay open or to sell | The without is the loss of that buyer, or closure | The books, then the loss | No |
| Change | Move the business | A site's costs change; months lost | The move's cost against what it saves | The books | No |
| Elsewhere | Money for day-to-day running | Not a project: the CMA or the projections tool | | | Routed |
| Elsewhere | Move my loan, restructure, revive | The DSCR and the CMA; a revival later, said | | | Routed |

## Part 1. Collect: the interview

1. **The need first.** The first screen asks one thing, "What do you want to do?", the needs as cards in the owner's words. One tap opens the path; "and something else too" adds a second change.
2. **A running business starts from its own papers.** "Do you have last year's accounts?" He gives the PDF and each figure is read with its page and line, cross-checked and confirmed (rule 12, D-UX-44; once the Worker's key is set), or types the few lines from his profit and loss and balance sheet, each shown on a picture of the paper (`AskHelp`). Three audited years when a lender sizes on them (loan-cash-model 4). With no accounts yet: his return of income and his bank statement's few figures. Never asked again what the books hold.
3. **Each change asks only its own.** The need is the first choice in the choice map (FLOW1, `site/src/report/choices.ts`): every question, check, assumption and chapter it rules out is gone, and the count of what is left shrinks as he answers (smooth-flow 6).
4. **Ask in the owner's units.** "What goes into one box: paper, glue, ink, in rupees", "How many can the machine make in a shift", "How many people, and their pay a month". The engine turns these into the report's lines and ratios. A share of sales only where the owner thinks in one (a trader's margin).
5. **His business forms as he answers.** From the first fact, the picture of his business (SIM14's instrument), marked with what it still leaves out (rule 14, D-UX-358). There is no check at the end: the check runs all the time.
6. **The interview pushes back, once, as a credit officer would.** An answer out of line with his own answers (sales above what the machines can make; 7 days' credit where his books show 60) or with his trade's range (a dated data file, each value with its source, rule 13) is asked about once, with why. His answer stands, and the report says what it rests on.
7. **What only a lender needs comes when it matters.** Collateral, the guarantee, a scheme's conditions, the security: after the business works, never at the start.
8. **The story in his words, as he goes.** Who he is, who buys, why here and why now: asked beside the figures they explain. The write-up drawn from them is marked a draft (rule 12).
9. **He can come back.** A project report takes days (quotations, the CA's accounts): his case is kept in his account (ACCT2c), with "what I still need from you" as chips. Each quotation is a line of the cost, with its supplier and date.
10. **The question ceiling holds** (rule 17). Each need's default path asks only what Rahul lists for it in NEED0; the rest is a stated assumption or under one closed "More options", and the site check counts each need's path.

## Part 2. Process: the business and its changes

1. **One model.** A business (its lines, shared costs, loans, terms of trade, books) and a list of changes. A new business is an empty business with lines added. Today's `ReportInput` is one case of it and gives today's report to the rupee (the referee, SIM rule 2).
2. **Flown twice, on SIM's kernel.** Without: the books flown at their own trend (sales from the three years, costs as their share, each loan by its terms). With: the same, with the changes. The project's own is with less without.
3. **Each need answers its own question** (the table above). A lender's tests read the whole business with all its loans (the DSCR over every term loan, the current ratio, debt to equity); the owner's return reads the project's own (payback, the return on the money put in). How lenders judge an expansion, and on what, is read in the row from public sources, each convention named with its source (rule 13, SIM23).
4. **The books close the report's open cells** (loan-cash-model): actual, pro forma and projected years, each named (DSCR7, D-POL-23); the running loans inside the balance sheet and the cash flow (ending `runningOutside`); losses carried in, asked (ending `lossesBefore`); working-capital interest growing with the business (ending `wcUsed`'s flat limit); draws in stages, asked when the cost is spent in stages. Each closed in the DSCR and the CMA in the same PR where it applies there (loan-cash-model, "Carry it across").
5. **What is shared is said.** What the new line shares with the old (the shed, the staff, the power connection) and what it takes from the old lines' sales are asked; nothing is assumed nil without being shown as an assumption (rule 14).
6. **Every figure twice** (rule 15): with less without against a closed form where nothing is shared and the tax is flat; and a public worked example of an incremental appraisal, with its source and page. Until then the figures are marked model-worked (as SIM1p).
7. **The black box tells the need's story** (SIM, section 3): "The new line pays back its cost in {payback}. In its first year it sells little, and the business you have today pays both loans." (each slot the engine's figure)
8. **Where AI sits:** reading his papers (D-UX-44) and drafting the story from his words; never a figure (rule 12).

## Part 3. Present: the findings, then the papers

1. **His answer, said once, first,** in the words of his need: "Making your own corrugated sheet costs {saving} a box less than buying it. The machine pays for itself in {payback}, and your business can carry both loans." (smooth-flow 3; SIM's D-UX-410 for a project that does not work.)
2. **Each need's own picture** (show-dont-tell), from the engine's figures: to start, the climb from the loan to full sales with the cash under it; to grow, today's business and the project's own as two layers, with all the loans' instalments across them; to modernise or save, the cost of a unit before and after, the saving piling up against the machine's cost; to buy a business, the price against the earnings bought, year by year; to integrate, the chain from what he buys to what he sells, with the margin brought inside drawn.
3. **The findings are where he changes things** (smooth-flow 7): each figure opens its sheet and the answer moves in place.
4. **The papers follow the need.** The form's chapters (`engine/data/report/`, "Only when") gain the need: a growing business's report opens with "The business today" (three years from its books) and adds "With and without the project" and "All the loans together"; a modernisation adds "The saving"; a purchase "What is bought, and at what price". The lender's order stays (`docs/REPORT-LIBRARY.md`, "What a lender asks"); TIERS' levels unchanged.
5. **Three readers, one case.** The lender's report; the owner's brief (what to watch, the tightest month, what to do if: SIM1b's lines); the CA's workbook (`lender-documents`). No figure in one that the others do not hold.

## Six rules that hold it together

Each has a test.

1. **The referee.** Every case today's report takes, put through the new model, gives today's report to the rupee: the walk's twelve cases and the proving ground's worlds.
2. **Without is the books.** A running business flown with no change starts from its last audited year: its first year ahead is that year at its own trend, each loan by its terms, with the books' service and the running loans meeting on one line (`reconcileRunning`).
3. **The project's own is with less without,** and equals the change flown alone where nothing is shared and the tax is flat.
4. **Asked once.** No figure is asked twice, across needs, papers and tools; the case is the DSCR's and the CMA's too.
5. **The need decides.** Every question, check, picture and chapter is reached through the choice map; a test walks every need and finds nothing it rules out on the page or the paper.
6. **The ceiling.** The site check counts each need's default path against Rahul's list (rule 17).

## The rows

Each in a fresh session on its own branch, in this order unless Rahul reorders. Every row: `brief-first`; a money row adds `money-maths-checks` and `loan-cash-model`; a page row adds `show-dont-tell` and `smooth-flow`; a paper row adds `lender-documents`. Every money row first names each convention it adds or leans on, with its source (SIM23), and ends with SIM0's walk and a proving run (SIM21).

| Order | Row | Deliverable Rahul can open | Size, effort, model |
|---|---|---|---|
| 1 | NEED0 | **The interview, drawn before it is built:** a clickable page of the first screens for six needs, with each need's questions for Rahul to set | M, high, **Fable** |
| 2 | NEED1 | **The business and its changes, in the engine:** today's reports unchanged to the rupee; an expansion flown without and with | L, Extra, **Fable** |
| 3 | NEED2 | **A running business from its books:** three years typed or read, actual, pro forma and projected; its loans, losses and limit as they are | L, Extra, Opus |
| 4 | NEED3 | **The need first, on the page:** start, expand and add a line, asked in the owner's units, the business forming as he answers | L, high, Opus |
| 5 | NEED4 | **The pushback:** answers checked against each other and the trade's range, asked about once | M, high, Opus |
| 6 | NEED5 | **The findings first:** one answer in the need's words, the need's picture, with and without drawn | L, high, Opus |
| 7 | NEED6 | **The papers by need:** the lender's report with its new chapters; the owner's brief; the CA's workbook | L, high, Opus |
| 8 | NEED7 | **Modernise and save:** machines, power, a rule met; the cost of a unit before and after, the payback | M, high, Opus |
| 9 | NEED8 | **Buy a business:** a running business or one like yours; the price against what it earns | L, high, **Fable** |
| 10 | NEED9 | **Make what you buy, take your product further:** one line feeding another | M, high, Opus |
| 11 | NEED10 | **A franchise, a new site, a move** | M, high, Opus |
| 12 | NEED11 | **Tell it in your own words:** his description read into draft answers, each confirmed (Rahul's word first) | M, high, Opus |

### NEED0: the interview, drawn before it is built

A published page Rahul clicks through, not a document: the first screen ("What do you want to do?") and, for six needs (start, expand, add a line, modernise, buy a business, make what you buy), each screen of the interview to the findings, with a fictional case each (rule 15). Beside it, for each need, the default path's questions in a table: what is asked, in what words, in what unit, and what is a stated assumption. Rahul sets each list (rule 17), widens or cuts the needs, and says yes to the order of the rows. Before drawing: today's report page at 390 and 1440, the four trade packs (`docs/REPORT-LIBRARY.md`), FLOW1's choice map, SIM14's instrument as planned. Look at how good interviews feel elsewhere (a tax filing that asks one thing at a time; a credit officer's first meeting) for the craft, never to copy (D-TECH-75). Traps: a long first screen; a need that asks for books before saying why; a word only a banker uses.

### NEED1: the business and its changes, in the engine

`engine/case.ts` (name settled in the row): the business, the changes, and the flights without and with, on SIM's kernel. Today's `ReportInput` is read into it unchanged, so every report, walk case and proving-ground world gives the same figures to the rupee (rule 1): build that first, then add the expansion flown both ways. Every money skill applies; the referee test is the row's spine. Traps: two engines drifting apart (there is one kernel); a change that edits the business in place instead of being applied to a copy; tax worked on the project's own (tax is on the whole business; the project's own is a difference of two taxed flights).

### NEED2: a running business from its books

Three audited years, typed by head or read from the PDF (D-UX-44, through the Worker when its key is set): the profit and loss, the balance sheet, each term loan's balance and terms. Actual, pro forma and projected years as the DSCR names them (`pastStatement`, `proFormaPast`, `reconcileRunning`, D-POL-23); the running loans inside the balance sheet; losses carried in; the limit growing with the business. Each closed cell carried to the DSCR and the CMA in the same PR where it applies (loan-cash-model's table). Traps: asking what the books already hold; a year's label off by one (audits run to December, loan-cash-model 1); the books' depreciation taken as the tax's.

### NEED3: the need first, on the page

The first screen and the paths for start, expand and add a line, replacing today's six steps for those needs (the old path stays reachable until NEED3's walk passes on every case). Questions in the owner's units (Part 1, 4), the business forming as he answers (SIM14), "what I still need" chips, saved to his account. Simple and Professional differ in how they ask, not in what they work out (smooth-flow 5). Traps: a figure shown before it is true; the old form's words left in the new path; the ceiling count not raised in the check.

### NEED4: the pushback

Engine checks of the answers against each other (capacity, sales, stock, credit days, power, staff) and against each trade's range, in a dated data file with each value's source (rule 13; public sources only, D-BIZ-02). Each check asks once, in plain words, why; the answer stands and the report names what it rests on. Traps: a range presented as a rule; a pushback that nags twice; a range with no source.

### NEED5: the findings first

One answer in the words of the need, said once, then the need's own picture (Part 3, 2), with and without drawn as two layers. Built on SIM14's instrument and SIM's flow (D-UX-410); every figure opens its sheet. Walk at 390 and 1440, light and dark, the extreme cases first (rule 23).

### NEED6: the papers by need

The form in `engine/data/report/` gains the need as a condition; the new chapters ("The business today", "With and without the project", "All the loans together", "The saving", "What is bought, and at what price"), each written as the library's pieces with the engine's figures in their slots. The owner's brief and the CA's workbook from the same case. Traps: a chapter printed for a need it does not fit; the paper and the page disagreeing.

### NEED7 to NEED11

- **NEED7, modernise and save:** a machine replaced (the old one's sale, the new one's capacity and cost a unit), power or fuel saved, a rule met (the without is the buyer lost or the unit shut, said as an assumption with his answer). The picture: a unit's cost before and after, the saving against the cost.
- **NEED8, buy a business:** the seller's books (NEED2's way), the price and what it buys (the assets, the goodwill, which is no security), the two businesses joined or the new one alone. Fable: it designs how two sets of books meet.
- **NEED9, make what you buy, take it further:** a line whose output is another's input, at cost inside; what it saves against what it ties up; the risk of one buyer when that buyer is himself.
- **NEED10, a franchise, a new site, a move:** a franchise's fee and royalty; a site with its own fixed costs; a move's months lost.
- **NEED11, tell it in your own words:** he writes or says his plan in his own words; each fact read into the interview's answers is shown with the sentence it came from and confirmed before it counts. Rests on D-UX-44 extended to his own words: Rahul's word first, and the Worker's key.

## For Rahul

1. **Where "the simulator is done" falls.** My pick: NEED0 starts after SIM4 (row 8 of SIM's table: the simulator flying one project through, its verdict and its levers), not after all twenty-four. SIM11 (the twin after the loan) and SIM16 (through history) need a running business from its books, which NEED2 builds, so they come out better after NEED. Say "after SIM4" or "after all of SIM".
2. **The needs** (the table above): NEED0 shows them; add or cut.
3. **Each need's questions** (rule 17): set in NEED0.
4. **D-UX-44 widened** to his own words (NEED11) and to a home's drawn plan (HOUSE4): yes, or not yet.
