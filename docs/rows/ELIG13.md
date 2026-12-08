# ELIG13 (proposed, 08-12-2026): the eligibility as one sheet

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
