# Step by step, for six tools: the demos

Rahul, 09-12-2026: "How will step by step flow work for other modules, I need demos before changing anything."

Open it at https://claude.ai/artifact/2nHvTkHGub1qKbv3Piw7oP (private to Rahul), or open `index.html` in a browser; the app's file preview shows it blank, because the page is drawn by its script and the preview runs none (`page.html` is the template `build.ts` fills, blank on its own). Nothing on the site has changed. At the top you pick a tool, how full the walk is (empty, half way, the whole example), the view (phone and desktop side by side, or either one alone) and the theme. Every screen can be clicked through for real.

## What every tool now shares

- **It starts with a greeting and the first question**, as choices to tap.
- **One topic a step, with one to three boxes.** The one exception is a list (loans, products, rooms), which counts as one box.
- **Continue and Back sit in the same order on every step**, right under the boxes. If you came from the case to change an answer, Continue becomes "Done" and says which step it takes you back to.
- **An empty box is named before you leave the step.** The first Continue lists the empty boxes; tap one to go to it. A second press, "Carry on anyway", moves on.
- **A wrong figure says how to fix it, under its box**, as you type. A month box puts in its own dash.
- **The case ("Your case so far") stays beside the step from 1024 px.**
  - It lists every step by name and reads back each answer.
  - It says "Step 4 of 12, 1 to fill". The total is said only once the answer that decides the path is in. Until then it says "The next steps depend on your answers here".
  - Tap any line to change that answer.
  - On a phone, it is a slim bar under the top bar ("Step 7 of 10 · Loans running · Your case"), with one segment for each step, amber where a box was left empty. Tapping the bar opens the whole case as a sheet.
- **Lists can be added to and removed from, with undo.** This covers loans, products, rooms, lump sums, rate changes, tiers, and the CMA's earlier years.
- **Everything else sits under one closed "More options"** on the step it belongs to. A stated default is written under its box ("Left empty: by EMI every month").
- **The answer comes last.** The rail then says "Your case".

### Figures

- **DSCR and schedule:** they show the engine's own figures for their worked examples. `build.ts` runs the real engine:
  - Kiran Precision Works for the DSCR (checked a second time by hand in `tests/dscr-examples.test.ts`).
  - The ₹25 lakh example for the schedule.
- **Report, estimate, CMA and projections:** the answer shows where each part sits, marked "Worked out by the tool". The demo never makes a figure of its own.
- **If you change an answer** in the DSCR or schedule, those figures give way to the same slots.
- **Sample inputs** are the tools' own fictional examples (case K for the CMA, case Q for the projections, Meera Foods for the report, the Bengaluru 3 BHK for the estimate).

## The tools, step by step

Each line gives the step's name, then its question and boxes. "Rules out" says what an answer takes off the path.

### DSCR (10 steps; 8 for a new business)

1. **Who borrows.** "Who is borrowing?" Proprietor, firm or LLP, company. It sets the tax.
2. **Audited year.** "Your latest audited figures are for which year?" FY 2025-26, FY 2024-25 (audit still open), or a new business. *A new business rules out* sizing, the audited accounts and the past years: steps 3–6 become "This year's plan" (profit, depreciation, working-capital interest) and "Growth".
3. **Years that size it.** "Which years should size the loan?" The years ahead only, or the last three audited years too. *The three years add two columns* to the next two steps.
4. **Profit and tax.** "What do your audited accounts say?" Profit before tax, tax, depreciation.
5. **Loans in the accounts.** Interest on term loans, interest on working capital, term-loan principal repaid.
6. **The year ahead.** The growth you expect, or this year's estimate.
7. **Loans running.** "Term loans you already repay?" None, or a card for each loan (amount when taken, rate, month taken, tenure). Add, Remove, Undo.
8. **The new loan.** Amount, rate, years in all.
9. **How it is repaid.** Month first drawn, holiday (empty if none), its interest (asked only with a holiday), the way it is repaid.
   *More options:* the bank's two targets (empty means the engine's 1.25 and 1.50), partners' pay (a firm only), promoters' loans, and a line naming the professional's other boxes that stay as they are today.
10. **Your DSCR.** The verdict, the average and the lowest year, year by year as light bars against the target line, the EMI and interest, the largest loan, the downloads.

**What differs from today:** today's walk asks one question a screen and keeps a live DSCR beside it. The demo:
- groups the questions by topic (amount, rate and years together);
- cuts the six lines from the books into two steps of three;
- puts the case where the live answer sits today, with the answer at the end.

*This tradeoff could change your choice:* the live figure beside the questions is gone. If you want it back, the rail can carry it in one line above the case.

### Project report (12 steps; 13 with PMEGP)

1. **The project.** "What is the project?" Start new, grow one I run, something else.
2. **What it does.** Making goods, a service, buying and selling, my own skill. *It names the cost boxes in step 6* (a shop's are "shop or godown" and "racks, counters and fit-out").
3. **Who borrows.** Proprietor, firm or LLP, company. *More options (a firm only):* the partners' pay and interest, and the deed's rate.
4. **A scheme.** No scheme, PMEGP, Mudra. *PMEGP alone adds step 5.*
5. **For PMEGP.** Category (general or special), town or village, and what it does (asked only when step 2 did not already say it).
6. **The cost.** The two heads for its kind. *More options:* land, other fixed assets, contingency, preliminary expenses.
7. **The loan.** Term loan, rate, years after the holiday. *More options:* month drawn, holiday, how it is repaid, holiday interest, subsidy, unsecured loans, your own money kept aside. Each says what it is when left empty.
8. **Security.** Property; property and CGTMSE; CGTMSE; neither. Property brings the collateral's value.
9. **Working capital.** Work it out for me, I will type my own (brings the limit), none needed. *More options:* its rate.
10. **What you sell.** A card for each product: what it is, sold by (piece, kg …), how many a month, price. Then the month you start selling. *More options:* use of capacity, fixed costs' growth, the other ways to give sales.
11. **Running costs.** Variable costs (% of sales), fixed costs a month, and what you take to live on (a proprietor only).
12. **The write-up.** The business's name, what it does, the address. *More options:* lender, prepared by.
13. **Your report.**

**What differs from today:** today's six tabs (business, cost, loan, sales, write-up, check) hold many boxes each. The demo:
- asks the same boxes in twelve short steps;
- moves the purpose and the kind to the start, because they change the later questions.

### Construction estimate (6 steps)

1. **The work.** Build new, add a floor, repair or renovate, interiors; or just one part (kitchen, bathrooms, painting). *It decides step 3's first box.*
2. **Where.** Six cities, or another place (their average).
3. **The home.** A flat or a house (for repairs and interiors), or the floors (to build or add); the area with sq ft or sq m; the bedrooms.
4. **Finish.** Basic, standard, premium, luxury, bespoke, each with what it means.
5. **Rooms.** Laid out from the bedrooms; take out a room or add one (bedroom, bathroom, balcony, pooja room, study, utility, store room), with undo. *More options:* the planned size, and each room's size and level.
6. **Your estimate.**

**What differs from today:**
- The city gets a step of its own instead of sitting with the work.
- The rail reads the whole case back.

Today's five heads (work, home, finish, rooms, cost) stay, in the same order. For sizes other than 3 BHK, the demo's room list follows the 3 BHK pattern; the tool's own layout decides it on the site.

### CMA (12 steps; 13 when it reads the statement; 4 with no audited books)

1. **Your figures.** "Where are your figures?" Read the audited statement, type last year's figures, or no audited books yet. *No books rules out all eight book steps.* Reading adds a step to add the file; the eight steps then become "check each figure".
2. to 9. **The books, by their own sections:**
   - Sales and other income
   - Running costs (4 lines)
   - Interest, depreciation and tax (4)
   - The owners' money (4)
   - Borrowings (3)
   - Owed to others (2)
   - Fixed assets (2)
   - Stock, debtors and cash (4)

   Each is under four boxes. "+ Add FY 2024-25" adds an earlier year as a column on every book step (up to three years), with Remove and Undo.
10. **Sales next year.** Without GST. A fold, "My figure includes GST", takes the sales with GST and the rate.
11. **Limit today.** From all banks, 0 if none. *More options:* fresh or renewal, who runs it, collateral, intangibles, the year now running.
12. **Your CMA.** The limit, then the five forms.

**What differs from today:** today the 25 figures are one grid. This is the one place where the demo cuts a long form into many steps. It does so because a grid of 25 boxes is the screen that stops people, and each section of the accounts is how the CA's papers already read.

### Projections (13 steps; 5 when the books come from the CMA)

1. **The books.** "Are last year's books audited?" *Not audited adds the year before* as a second column.
2. **Who runs it.** It sets the tax.
3. **How you give them.** Type them, read them from a statement, or use the books from your CMA. *The CMA's books skip the eight book steps.*
4. to 11. **The same eight book steps as the CMA.**
12. **The years ahead.** Sales expected this year (if you know), growth each year. *More options:* loan rates, the monthly instalment, today's limit, and a line naming the rest.
13. **Your projections.**

**What differs from today:** the same four questions, plus the way you give the books, which today is a set of buttons over the grid. The grid becomes the eight steps.

### Repayment schedule (6 steps; 5 for EMI, equal principal and bullet)

1. **How it is repaid.** EMI, equal principal, stepped, tiered, staggered, balloon, bullet, negotiated, each in a line. *It decides step 5.*
2. **The loan.** Amount, rate.
3. **How long.** The whole tenure in months (the holiday inside it), the holiday, its interest (only with a holiday).
4. **Instalments.** How often, and the month drawn (optional). *More options:* lump sums (with instalment, amount, then sooner or smaller) and rate changes, each a list.
5. **The kind's own step**, for the kinds that need one:
   - stepped: the step each year;
   - balloon: the last payment;
   - staggered: each year's share;
   - negotiated: the runs;
   - tiered: the tiers.
6. **Your schedule.** The instalment, the loan and its interest, each holiday month's interest, and a year-by-year table with ₹ said once.

**What differs from today:**
- Today's one form of eight facts becomes a walk.
- The way it is repaid comes first, because it decides what else is asked.

## Choices for you

**Rahul chose, 09-12-2026 (D-UX-433): the rail on the right; the DSCR’s live answer at the end (no live figure beside the questions); the CMA’s books in eight steps.** FLOW3 builds from these.

- **The rail sits on the right, as the built eligibility walk has it.** The walk-and-space skill says left. I kept right so that every tool matches the one you have already seen.
- **The page is about 69rem wide (the step 40rem, the case 24rem).** Today's pages are about 77rem. The narrower page keeps the case near the boxes.
- **No question is added.** The steps ask the boxes today's simple or default modes ask, regrouped. The site check counts the site, not this demo: once a tool is built, the check runs again.

## Files

- `index.html`: the demo. Generated: do not edit it.
- `page.html`: the page it is made from. `build.ts`: puts in our fonts, the sample inputs and the engine's figures. Run `npx tsx docs/design-reference/step-demos/build.ts`.
- `<tool>-390.png` (phone, dark) and `<tool>-1440.png` (desktop, light): each tool half way through its walk.
