# ELIG13 (built, 08-12-2026): the eligibility as one sheet

## Built (read this first; the plan below is as it was proposed)

Rahul, 08-12-2026 (ledger EL-21): "Build row ELIG13", with the two open answers (yes, yes), each income's expenses and
tax, and "Make it mobile friendly as well." Pictures of the build: `docs/rows/elig13/built-390-incomes.png`,
`built-390-half.png`, `built-390-answer.png`, `built-1440.png` (since ELIG17 the incomes' pictures are a made-up business with two
earlier years and a rent; the extreme is the four-applicant case of `case-four-applicants.json`).

After Rahul's first look (ledger EL-22, the same day: "this barrage of text", "supports not carries", "holds the loan
is easily misunderstood"): the answer draws what is paid as a bar an EMI with how long it runs (`EmiSteps`), names the
rate and the interest in all, and says "Your income supports up to ₹…" and "The limit is your income"; the page, the
working and the paper say "supports" and "the limit". The other tools keep the old words until row WORDS1.

- **The page**: `site/src/eligibility/Sheet.tsx` places what `questions(input)` asks: a section a step (the loan, each
  applicant, running loans, the property and the new loan, ways to repay), a box a question, an income a row
  (its two ticks, the age it ends, its boxes each with "a month" or "a year" and the other period under it, its source's
  name, Remove, and "Counts ₹… a month"). `placed()` and `leftIn()` are pure; `tests/eligibility-sheet.test.ts` holds
  one box a question for R1, the pension loan, the four-applicant case, half-filled sweeps and list edits.
- **Both widths**: links to the sections across the top on a phone, down the left from 1280 px, each with what is left
  ("2 to fill", the words said once); the answer in a bar at the foot on a phone and beside the boxes on a desktop.
- **The answer**: marked Provisional while the engine lacks a fact or any box on the sheet is left, with "N boxes still
  to fill", a tap to the first. Under it "what matters most" (EL-21): the pick chooses among the engine's plans for the
  loan asked.
- **The engine** (EL-21): `taxBy`, `tax`, `taxIn`, `upkeep`, `source`, `matters`, `askedPlans()`; the rule and
  Rahul's words in `engine/data/eligibility.json` (`expenses`); worked by hand in `tests/eligibility.test.ts` and again
  by `tests/eligibility-twin.ts`.
- **The count** (CLAUDE.md 17): R1 asks 22 on the default path, as the cards did (an applicant's incomes count as one;
  optional boxes are not counted). The site check holds it at 22 and the pension loan at 10.

What differs from the plan, each for Rahul to overrule:

1. Optional boxes (a name, depreciation, a source) stand open on the sheet, marked "Leave it out", not under one closed
   "More options" (EL-20). Row ELIG16.
2. An income a year asks its years as three columns FY by FY since ELIG17 (EL-19 point 3, EL-23); the two ticks are asked, not read from the years typed (EL-19 points 5, 7, 8). Row ELIG16.
3. No tab of all incomes, no Simple and Professional pill. Row ELIG16.
4. Blank choices: "Do they include income tax?" on a salary's deductions blank is yes (as before EL-21); a new income
   starts with both ticks off, so it counts nothing until ticked. The income tax is asked once a year for the
   applicant, at the foot of the incomes, never on an income (ELIG17, D-POL-63).
5. The papers do not yet say the EL-21 parts. Row ELIG15.
6. Boxes are 44 px on a phone and 40 px from 1024 px, on this page only: the other tools' boxes are row DENS1.


Rahul, ledger EL-17. Size L, effort high, Fable. Skills: smooth-flow, show-dont-tell, brief-first, money-maths-checks,
frontend-design. **A plan: nothing is built until Rahul says yes.** The mock: `docs/rows/elig13/sheet-mock.html`
(hand-made, its figures the engine's for a fictional case; open it at 1440 and 390 px).

## What Rahul asked (EL-17, his words)

"a user filling information step by step will want to go back and amend what he entered or add more things or delete
things." "Also consider asking all of it on one page. Enter no. of applicants. Then user can add as many income streams
as he wants for each applicant." "Like an excel dashboard." "It should be made clear whether we are asking for monthly
or annual." "Explore a different UI because this is not working." "see what can be done about the huge UI components on
desktop computer."

## The answer: a sheet, not a walk

```
1440 px   rail (2)        | the sheet (7)                                        | the answer (3), held in view
          The loan        | The loan          purpose, new or resale, alone/joint | Largest loan  ₹72,00,000
          Who repays  2   | Who repays        Applicants  - 2 +                   | held by the property
          Loans running   |   Applicant 1     born, retires at        Remove      | One EMI ₹61,017, 256 months
          The home        |     Salary        A month | A year     Counted a month| Still needed: 1 (opens its box)
          Ways to repay   |     Business      FY 25-26 | + Add this year   ...    |
          The answer      |     + Add an income for applicant 1                   |
                          |   Applicant 2 ...        + Add an applicant           |
                          | Loans running now   a row a loan, Remove, + Add a loan|
                          | The home and the new loan                             |

390 px    the same sections one under another; a jump menu in place of the rail; the answer a bar at the foot that
          opens; a table's Counted a month sits at the foot of its income.
```

- **Every box stays on the page.** Nothing to go back from: change, add and remove are always there, before and after
  the answer. The walk (`worked/Ask.tsx` here), its Back link and the strip of answers (`Chips`) go.
- **Add and remove**: Applicants with minus and plus (and "Add an applicant"); each income a small table with "Remove
  this income"; "Add an income for applicant N"; "Add a running loan". Removing asks nothing and can be undone once.
- **A month or a year, said**: a monthly income is two boxes headed A month and A year. Type in either; the other is
  worked out by the engine and drawn lighter; the typed one is what is kept. Said once at the head of the section.
- **An ITR income**: a column a year, latest first, "Add this year" for the year before; rows Net profit before tax,
  Depreciation, then **Gross total income in that ITR** and **Tax in that ITR** side by side (once an applicant when two
  incomes share one ITR), with the why above them and the working in one line from `itrShareOf`: "only the profit is
  counted here, so it bears only its part of the tax: ₹3,60,000 of the ₹12,60,000, so ₹25,714 of the ₹90,000".
  The rule stays: with the tax given and the gross total not, the answer stays provisional and names the box.
- **Counted a month**, the one bold thing: beside each income, what the engine counts of it for a month and to what age
  (`CountedLine.counted`), live, so the sheet reads like a worked page, not a form.
- **Size on a desktop**: from 1024 px a box about 40 px tall with 16 px figures, as wide as its figure (today 64 px,
  28 px, as wide as the card); a 44 px box on a phone.
- **Simple and Professional** (MODE2b's part): the boxes the engine assumes (the rate, the tax rate, the take-home, the
  age a loan ends by) are real boxes on the sheet in Professional, filled, with Put it back; a line a section in Simple.

## The prototype with tabs (EL-18, 08-12-2026)

Rahul asked to see every tab filled with a full made-up case. `docs/rows/elig13/sheet-tabs.html` is that: one
file, open it in a browser and tap the tabs. Its case is `docs/rows/elig13/case-four-applicants.json` (four
applicants, six incomes each, ₹12,00,00,000 asked, tiers by exit age); every figure on it is the engine's.

- **The tabs are the sheet's sections**, a rail of them on the left on a desktop (each with its figure), chips on
  a phone: the loan, an applicant each, all income, loans running now, the home, ways to repay, the answer. The
  answer stands on the right on every tab (a bar at the foot on a phone).
- **From Rahul's spreadsheet, the shape only**: the loan's head (asked, purpose, rate, date, applicants, term
  asked, moratorium) with a row an applicant under it; an applicant's incomes as rows of A month, A year, Less
  and Counted a month; the return's gross total income and tax side by side, two years where a business is
  averaged; all income as a table, incomes down and applicants across; the stretches of months as a picture and
  a table of what changes; the running loans a row each.
- **The build needs from the engine** what the prototype's maker worked out by placing: an income's other
  period (a month from a year), an applicant's income counted in each stretch, and the schedule of the tier plan
  for the loan asked (`wanted.aims` gives its EMIs and interest, not its years).
- **Use this case as the extreme walk** at 390 and 1440 px when building.

## One row for every income, and the ways judged (EL-19, 08-12-2026)

Rahul's review of the prototype: one consistent way to enter every income, the ways to repay judged on three
things, and a filled sheet that reads at one look. The prototype is redrawn (the same two files); the case now
carries three years for every income a year and a source name for each.

- **One row shape for every income.** Line one: a tick for proof and the kind; "Counted on" (the latest month,
  the latest year, the average of 2 years or of 3: the user's pick, never forced); three boxes under FY 2025-26,
  2024-25 and 2023-24, said once in the head; the age it ends; what it counts a month. Line two: where it comes
  from (a name), what it comes to a year, a bar of the months it runs out of the loan's, its tax a year. A kind's
  own facts sit in the same three cells under their own captions: a salary's month, deductions and "In work
  since"; a rent's month, municipal taxes and "Own property"; a pension's month and tax. A business's or a
  profession's depreciation, tax and cash profit are three more lines under the same three years. The return's
  gross total income and tax close the table under the same years.
- **Say it once.** Proof is a tick, explained once under the table. Steadiness is read from the years typed and
  said only on the stream that fails it ("Two years only. It counts once it has come in each of three years.").
  A year typed but outside the average picked is faint.
- **One look.** Each applicant opens on one bar of what each income counts for a month; each row's bar of months
  shows how long it carries the loan (a salary to retirement: 19 months of 300 in the case).
- **The ways are one table judged on three things**: the largest loan, the interest in all on the loan asked,
  the first EMI on it, the best of each marked. Three picks above it, "What matters most", order the table, and
  the answer takes the first: in the case, the least interest is tiers at a running loan's end, and the answer
  tab and the standing panel show that plan.
- **The build needs, beyond the list above**:
  - a month or a year, and the pick of years, for any kind (today `basis` serves an income a year and a profit);
  - a source name on an income (a name only, kept on the device, for the paper);
  - steadiness read from the years typed instead of the "continuous" tick (D-POL-40 holds the three years);
  - a salary's work-start date with the rule of more than 3 years, and no steadiness test for rent on a property
    the applicant owns: both in a dated data file as Rahul's rules (CLAUDE.md 13);
  - each way's plan for the loan asked from the engine (today `wanted` gives one EMI and the main tiers' two
    aims; the prototype drew the other tiered ways through `tierAim` and `repaymentSchedule`), the plan of part
    repaid at retirement, and each plan's difference from one EMI;
  - the answer following the pick of what matters most.
- **Two questions for Rahul, drawn as they stand today**: the plan with the lowest first EMI pays ₹78,194 a
  month for 19 months against a first month's interest of ₹8,50,000, so the balance grows (the engine's
  `firstLow` by design; the prototype marks it in amber); and the engine's main way (4 tiers by exit age, the
  largest loan among the plain tiers) is not the least interest for the loan asked, so "the most this income
  carries" and the plan in the answer come from two ways.

## The prototype cut down (EL-20, 08-12-2026)

Rahul on the EL-19 drawing: "It doesn't look intuitive enough, a lot of unnecessary details that distract.
Delete everything unnecessary and not required or repetitive." The same file, `docs/rows/elig13/sheet-tabs.html`,
redrawn; still a drawing, nothing built in the site. Where this section and the two above differ, this one holds.

- **An income is one line** of the boxes Rahul listed, under one head: verified, the income, from, counted on,
  the month or the three years, ends at age, months, counts a month. Nothing else shows on the row.
- **One closed "More options" an applicant** holds what the tax needs and Rahul did not list: deductions,
  municipal taxes, the pension's tax, depreciation, the return's two figures (CLAUDE.md 17). At the build each is
  either asked there or stated as an assumption with its reason; none is defaulted in silence (CLAUDE.md 14).
- **The answer stands once**, in the bar at the top (at the bottom on a phone): the loan asked, whether it fits,
  the most this income carries. The side panel, the answer tab's three boxes and the figures in the list of tabs
  are gone.
- **No paragraph under a heading and no note under a table**, on any tab.
- **What each tab keeps**: the loan, seven boxes; loans running now, the rows and their total; the home, two
  boxes and one bar; ways to repay, the three picks and one table of three figures a way; the answer, one
  picture, the tiers, the interest in all and the year by year.
- **Still open for Rahul**: whether a first EMI may sit below the month's interest (the engine's `firstLow` plan
  does; its row is gone from the drawing); and whether the answer follows what matters most while "the most this
  income carries" comes from the main way, as drawn.

## What does not change

- The engine's `questions(input)` is still the one map: a box shows only when the engine asks for it, in its order;
  an early choice still removes what it rules out (smooth-flow 6). No new question. The site check's ceiling for the
  default case (22) holds: the second box of a month and year pair is the same fact.
- Every figure is the engine's (rule 12). The only engine change is the helper that turns a month into a year and
  back, tested twice. Nothing is defaulted (rule 14): what is missing is counted on the answer and opens its box.
- Ways to repay (ELIG8's rows and pictures), the papers and the kept answers (`useKept`, Carry on or Start fresh).

## Build order, in one session

1. The sheet's model: the engine's `questions(input)` grouped into sections, a box a question, the period of each
   money box from `ask.ts` (`per`), lists with add and remove (`tests/eligibility-sheet.test.ts`: every question the
   engine asks has one box, for the default, the extreme and a half-filled case).
2. `site/src/eligibility/Sheet.tsx` and a compact cell; `Eligibility.tsx` shows it in place of the walk; the answer
   panel as ELIG8 left it.
3. The site check: the ceiling as before; fails a money box that does not say its period; fails a list without Add and
   Remove; walks add, change and remove after the answer at 390 and 1440 px.
4. Walk at 390 and 1440 px, light and dark: one salaried applicant; three applicants with four incomes and three
   years of ITR; half-filled.

## No conflict with the other session

This row's PR (the plan) changes words only: this file, the mock, three rows in `docs/TODO.md`, EL-17 in the ledger,
one paragraph in smooth-flow. It leaves `docs/HANDOFF.md`, `docs/DESIGN.md` and every file of #432 alone. The build
starts from `main` after #432 is merged, mostly in new files; `ask.ts` and `scripts/site-check.mjs`, which #432 also
changes, are touched only then.

## After it

SCHED3 (the schedule against the same points) and DENS1 (the desktop size for every tool's boxes), both in
`docs/TODO.md`; FLOW3 keeps the report, the projections, the estimate and the CMA.
