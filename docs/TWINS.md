# The map of repeated parts

Generated from `docs/twins.json` by `npm run twins` (TWIN1); edit the JSON, never this file. The check in `npm run verify` and CI fails when a file under `site/src/` matches a part and is not on its row, or a row names a file that no longer matches.

When a fix lands on one place, read its part's row here and fix every place on it before calling the point done (`take-a-review`, step 4). A place is a screen, a mode or a paper where the part shows; its file is where the fix goes. The DSCR page is `dscr/Worked.tsx` (Simple, and the frame of Expert); Expert's steps, the statement table, the schedule and the downloads come from `dscr/Calculator.tsx`, whose `DscrCalculator`, `FrontDoor`, `AnswerPanel` and `Working` are mounted on no page (the old DSCR board: fix it only if it comes back). The maths keeps its own table: `loan-cash-model`, "Carry it across"; this map links to it and never copies it. Rahul's list of parts was examples, not the set (CLAUDE.md 16): add a part when a review raises something that repeats.

**Kinds.** *The part* is the one shared piece of code. *Shared* uses it, so a fix in the part reaches it. *Copy* is its own code doing the same job, so a fix made elsewhere must be made there too. A file can hold several places (both modes, a page and its paper); *where* says which.

## Copies to merge, ranked

By how often Rahul's reviews raised the part (`docs/REVIEW-LEDGER.md`), then by how many copies a fix must visit by hand. Merging one makes a fix land everywhere at once; TWIN1 merges none.

| Rank | Part | Raised | Copies | Merge |
|---|---|---|---|---|
| 1 | [The year by year](#the-year-by-year) | 8 | 7 | The year cards and their wheel are one part (`YearByYear`, TWIN3) on the DSCR, the project report and the CMA. The papers still lay out their own year by year as a table, which is the paper's form, not a copy to merge. |
| 2 | [Make it work and its fixes](#make-it-work-and-its-fixes) | 7 | 9 | The shared part is used only by the old DSCR board, on no page; the three live tools each run a copy. Put the DSCR's `Options`, the project report's `FixIt` and the CMA's `PlanLever` (Board.tsx) on MakeItWork.tsx. |
| 3 | [Change in place](#change-in-place) | 7 | 3 | The DSCR's `InPlace` and the project report's jump to Expert (`toExpert`) do the same job two ways: one part. |
| 4 | [The verdict](#the-verdict) | 6 | 2 | One verdict line: `Reading` (worked/parts.tsx) and `Verdict` (fields.tsx) become one part over verdict.ts's words. |
| 5 | [The tenure and the holiday](#the-tenure-and-the-holiday) | 5 | 23 | One loan question, the tenure with the holiday inside it and drawn, for the DSCR (both modes) and the project report: dscr/LoanAsk.tsx becomes the part. |
| 6 | [Benchmark bars](#benchmark-bars) | 5 | 9 | Four drawings of one bar: worked/Levels.tsx (paper), worked/Bars.tsx (project report), Board.tsx's `Bar` (CMA) and dscr/Levels.tsx (old board). Keep worked/Levels.tsx and its scale. |
| 7 | [Motion](#motion) | 5 | 9 | Pages that animate on their own (`.animate(`, their own reduced-motion test) move onto look.ts's attributes. |
| 8 | [If things go worse](#if-things-go-worse) | 5 | 7 | The DSCR's "If things go worse" and the project report's "What if" are one block said two ways: one part. |
| 9 | [Headings and the line under each](#headings-and-the-line-under-each) | 4 | 24 | Raw `<h2>` and `<h3>` set their own size in some twenty files: give them `Section`'s heading or one heading class from the scale. |
| 10 | [Pop-ups and sheets](#pop-ups-and-sheets) | 4 | 2 | The project report opens its own dialog and the running summary its own sheet: both on worked/Sheet.tsx. |
| 11 | [Simple and Expert](#simple-and-expert) | 3 | 10 | The DSCR and the project report each switch modes their own way: one switch and one step indicator for both. |
| 12 | [What is still needed](#what-is-still-needed) | 3 | 10 | The DSCR makes its own chips (`needLinks`) and each paper writes its own "Still needed": both from `Counter` and verdict.ts. |
| 13 | [The running summary](#the-running-summary) | 3 | 4 | The DSCR's `CaseCard` and the project report's `Companion` become the Fold.tsx summary the CMA and the estimate use. |
| 14 | [Carry on or start fresh](#carry-on-or-start-fresh) | 2 | 3 | The DSCR keeps its answers its own way (`useWorkedKept`): move it onto `useStart`. |
| 15 | [Reads as ₹12 lakh](#reads-as-12-lakh) | 1 | 2 | The project report writes its own "Reads as": use AmountField. |

## The parts

| Part | Places | Copies | Raised in |
|---|---|---|---|
| [The verdict](#the-verdict) | 12 | 2 | PR-1 4, PR-2 5, PR-2 6, PR-3 6, D-4 3, D-4 5 |
| [Make it work and its fixes](#make-it-work-and-its-fixes) | 14 | 9 | PR-1 2, PR-1 5, PR-1 6, PR-2 3, PR-5 6, H-1 12, F-1 6 |
| [The year by year](#the-year-by-year) | 15 | 7 | D-2 7, D-3 3, D-5 5, D-5 6, D-6 5, D-8 1, D-9 3, F-1 7 |
| [The repayment schedule](#the-repayment-schedule) | 20 | 9 | D-3 5, D-5 7, D-6 4, D-8 3, PR-3 8, PR-5 8 |
| [The download and its gate](#the-download-and-its-gate) | 11 | 1 | PR-1 7, PR-2 1, PR-3 1, PR-5 5, PR-5 17 |
| [Pop-ups and sheets](#pop-ups-and-sheets) | 5 | 2 | D-2 6, D-5 4, D-6 2, D-7 b |
| [The tenure and the holiday](#the-tenure-and-the-holiday) | 23 | 23 | PR-1 3, D-1 6, D-3 11, D-4 12, PR-5 13 |
| [More options](#more-options) | 12 | 4 | PR-2 8, PR-5 12 |
| [Simple and Expert](#simple-and-expert) | 11 | 10 | D-3 12, D-9 7, PR-5 11 |
| [The running summary](#the-running-summary) | 8 | 4 | D-5 4, PR-5 2, PR-5 11 |
| [Headings and the line under each](#headings-and-the-line-under-each) | 37 | 24 | PR-3 4, PR-4 4, PR-5 14, D-8 2 |
| [Motion](#motion) | 22 | 9 | D-1 9, D-4 9, D-8 2, D-8 5, PR-5 15 |
| [Benchmark bars](#benchmark-bars) | 13 | 9 | D-2 3, D-2 5, D-4 2, D-4 9, PR-5 16 |
| [What is still needed](#what-is-still-needed) | 22 | 10 | D-3 1, D-3 2, D-4 6 |
| [Change in place](#change-in-place) | 9 | 3 | D-2 6, D-4 4, D-4 10, D-6 6, D-9 2, PR-2 3, PR-2 7 |
| [Carry on or start fresh](#carry-on-or-start-fresh) | 14 | 3 | D-3 8, D-5 1 |
| [Focus and the keyboard](#focus-and-the-keyboard) | 18 | 11 | D-3 7, D-6 3 |
| [Year strips that swipe](#year-strips-that-swipe) | 3 | 0 | D-3 6, D-9 4 |
| [Steps and the step bar](#steps-and-the-step-bar) | 5 | 0 | D-9 7, PR-5 2 |
| [If things go worse](#if-things-go-worse) | 7 | 7 | PR-2 4, PR-3 3, D-5 8, D-6 6, PR-5 18 |
| [Check and confirm](#check-and-confirm) | 3 | 0 | PR-2 9, PR-5 3, PR-5 4, PR-5 10 |
| [Reads as ₹12 lakh](#reads-as-12-lakh) | 4 | 2 | F-1 9 |

## The verdict

One line that says met or missed, said once, before anything else.

Raised in: PR-1 4, PR-2 5, PR-2 6, PR-3 6, D-4 3, D-4 5.

| Where | File | Kind |
|---|---|---|
| estimate Simple: the reading | `site/src/estimate/Worked.tsx` | shared |
| every tool: the words of the line | `site/src/verdict.ts` | the part |
| the line as drawn | `site/src/fields.tsx` (Verdict) | the part |
| a second drawing of the line, for the worked pages | `site/src/worked/parts.tsx` (Reading) | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` (<Reading>) | copy |
| DSCR: the page model's line | `site/src/dscr/model.ts` | shared |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (AnswerPanel) | shared |
| project report, both modes | `site/src/report/Report.tsx` | shared |
| project report: the model's line | `site/src/report/model.ts` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| CMA: the levers' words | `site/src/cma/levers.ts` | shared |
| CMA, the page’s reading (NEW3) | `site/src/cma/Front.tsx` | shared |

Signatures: `\bverdictWords\b`, `\bworkWords\b`, `<Verdict\b`, `function Verdict\b`, `<Reading\b`, `function Reading\b`.

## Make it work and its fixes

When a benchmark is missed: why, then every way to mend it in one list, each with its price, Use this and Undo.

Raised in: PR-1 2, PR-1 5, PR-1 6, PR-2 3, PR-5 6, H-1 12, F-1 6.

| Where | File | Kind |
|---|---|---|
| the part: used only by the old DSCR board | `site/src/MakeItWork.tsx` | the part |
| old DSCR board (on no page) | `site/src/dscr/MakeItWork.tsx` | shared |
| old DSCR board (on no page) | `site/src/dscr/Levels.tsx` | shared |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (AnswerPanel) | shared |
| DSCR: the fixes and their prices, for both the part and Options | `site/src/dscr/rounds.ts` (optionsOf) | shared |
| DSCR, both modes: the live fixes | `site/src/dscr/Worked.tsx` (Options) | copy |
| DSCR: the Simple model's fixes | `site/src/dscr/worked.ts` | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| project report: the fixes | `site/src/report/FixIt.tsx` (FixIt) | copy |
| project report, both modes | `site/src/report/Report.tsx` | copy |
| project report: the model | `site/src/report/model.ts` | copy |
| project report: the words | `site/src/report/words.ts` | copy |
| a second part: the fix rows for the CMA and the project report | `site/src/Board.tsx` (PlanLever) | copy |
| CMA: its fixes, through Board | `site/src/cma/Levels.tsx` | copy |

Signatures: `Make it work`, `\bMakeItWork\b`, `\bFixIt\b`, `\bPlanLever\b`, `Ways that work`, `Use this`, `<Options\b`, `\boptionsOf\b`.

## The year by year

Each year's cash against its repayments and the ratio, past years first, as one strip of cards and a chart.

Raised in: D-2 7, D-3 3, D-5 5, D-5 6, D-6 5, D-8 1, D-9 3, F-1 7.

| Where | File | Kind |
|---|---|---|
| repayment schedule paper: a row a year | `site/src/schedule/document.ts` | copy |
| the part: the chart | `site/src/worked/YearChart.tsx` | the part |
| the part: the year cards, their wheel and their words | `site/src/worked/YearByYear.tsx` | the part |
| DSCR, both modes: the chart | `site/src/dscr/Worked.tsx` | shared |
| DSCR, both modes: the statement's year cards | `site/src/dscr/Calculator.tsx` (StatementTable) | shared |
| DSCR: its heading and the lead for past years | `site/src/dscr/words.ts` | shared |
| project report: the DSCR year by year | `site/src/report/Report.tsx` (DscrYears) | shared |
| CMA: the DSCR year by year | `site/src/cma/Cma.tsx` (DscrYears) | shared |
| CMA: the DSCR year by year's heading and lines | `site/src/cma/words.ts` | shared |
| project report: the words | `site/src/report/words.ts` | copy |
| DSCR paper: PDF, Word, Excel | `site/src/dscr/document.ts` | copy |
| project report paper: PDF, Word, Excel | `site/src/report/document.ts` | copy |
| papers: the schedule chart's title, "The loan year by year" | `site/src/worked/schedule.ts` | copy |
| home: the samples | `site/src/home/samples.ts` | copy |
| home: the story | `site/src/home/story.ts` | copy |

Signatures: `\bYearChart\b`, `\bYearCard\b`, `\bYearByYear\b`, `[Yy]ear by year`.

## The repayment schedule

The loan's life: a band a year, months on a tap, the holiday and the end marked; only once the plan works.

Raised in: D-3 5, D-5 7, D-6 4, D-8 3, PR-3 8, PR-5 8.

| Where | File | Kind |
|---|---|---|
| the eligibility: its four ways to repay, a line each, and the tiers drawn as bars a tier (ELIG1); no month-by-month table on the page | `site/src/eligibility/Eligibility.tsx` | copy |
| the eligibility paper: each tier's months, EMI and whose income pays it, and the four ways in one table | `site/src/eligibility/document.ts` | copy |
| the repayment schedule page (REPAY1) | `site/src/schedule/RepaySchedule.tsx` | shared |
| repayment schedule paper | `site/src/schedule/document.ts` | shared |
| repayment schedule page: its lead | `site/src/pages/repayment-schedule.astro` | copy |
| site map: the link till the schedule is Ready | `site/src/pages/site-map.astro` | copy |
| terms of use: named among what the tools do, free (PAY1) | `site/src/pages/terms.astro` | copy |
| the part: the view and the papers' chart | `site/src/worked/schedule.ts` | the part |
| the part on screen, DSCR and project report | `site/src/dscr/Schedule.tsx` | the part |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | shared |
| passes it on to the DSCR page; old board (on no page) | `site/src/dscr/Calculator.tsx` (Working) | shared |
| DSCR: the page model | `site/src/dscr/model.ts` | shared |
| DSCR paper | `site/src/dscr/document.ts` | shared |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| project report, both modes | `site/src/report/Report.tsx` | shared |
| project report: the model | `site/src/report/model.ts` | shared |
| project report paper | `site/src/report/document.ts` | shared |
| project report: the words | `site/src/report/words.ts` | copy |
| home: the story | `site/src/home/story.ts` | copy |
| every page: what each tool gives | `site/src/site.ts` | copy |

Signatures: `\bscheduleView\b`, `\bscheduleChart\b`, `<Schedule\b`, `function Schedule\b`, `loan.s life`, `[Rr]epayment schedule`, `[Ww]ays to repay`.

## The download and its gate

PDF, Excel, Word and Print, shown only once every benchmark is met; the sample beside it.

Raised in: PR-1 7, PR-2 1, PR-3 1, PR-5 5, PR-5 17.

| Where | File | Kind |
|---|---|---|
| repayment schedule page: no gate, a schedule has no benchmark | `site/src/schedule/RepaySchedule.tsx` | shared |
| the part | `site/src/Downloads.tsx` | the part |
| the part: the files made in the tap | `site/src/download.ts` | the part |
| the eligibility, under the answer; shown once an income is given, provisional marked on the paper | `site/src/eligibility/Eligibility.tsx` | shared |
| DSCR, both modes | `site/src/dscr/Calculator.tsx` (DownloadSection) | shared |
| DSCR, both modes: the gate | `site/src/dscr/Worked.tsx` | shared |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| project report, both modes | `site/src/report/Report.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| estimate: under More options | `site/src/estimate/Estimate.tsx` | shared |

Signatures: `<Downloads\b`, `function Downloads\b`, `\bopenPdf\b`, `from '[./]*download'`, `Get my report`, `View sample`, `Get the report`.

## Pop-ups and sheets

One question at a time in a sheet that floats in, the page dimmed, riding on the keyboard.

Raised in: D-2 6, D-5 4, D-6 2, D-7 b.

| Where | File | Kind |
|---|---|---|
| estimate Simple: Fit my budget | `site/src/estimate/Worked.tsx` | shared |
| the part | `site/src/worked/Sheet.tsx` | the part |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | shared |
| project report: its own dialog | `site/src/report/Report.tsx` (showModal) | copy |
| the running summary's sheet: CMA, estimate | `site/src/Fold.tsx` (AnswersSheet) | copy |

Signatures: `<Sheet\b`, `function Sheet\b`, `\bAnswersSheet\b`, `showModal`, `<dialog\b`.

## The tenure and the holiday

The loan's whole tenure asked with the holiday inside it, said in plain words and drawn. The maths of the holiday is loan-cash-model's.

Raised in: PR-1 3, D-1 6, D-3 11, D-4 12, PR-5 13.

| Where | File | Kind |
|---|---|---|
| repayment schedule page: the tenure and holiday asked | `site/src/schedule/RepaySchedule.tsx` | copy |
| repayment schedule page: the words | `site/src/schedule/model.ts` | copy |
| repayment schedule paper: the facts | `site/src/schedule/document.ts` | copy |
| repayment schedule page: its lead | `site/src/pages/repayment-schedule.astro` | copy |
| DSCR Simple: the question, drawn | `site/src/dscr/LoanAsk.tsx` | copy |
| DSCR Simple: the help under it | `site/src/dscr/AskHelp.tsx` | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | copy |
| DSCR Simple: the model | `site/src/dscr/worked.ts` | copy |
| DSCR Expert: the loan step | `site/src/dscr/Calculator.tsx` (Loan) | copy |
| DSCR: the case card's loan line | `site/src/dscr/Case.tsx` | copy |
| DSCR: the loan drawn, on screen and paper | `site/src/dscr/Pictures.tsx` | copy |
| the schedule's holiday band, DSCR and project report | `site/src/dscr/Schedule.tsx` | copy |
| DSCR: the holiday lever | `site/src/dscr/levers.ts` | copy |
| DSCR: a tenure said in years and months, the holiday inside it (termOf, F-1 point 6) | `site/src/dscr/rounds.ts` | copy |
| DSCR: the page model | `site/src/dscr/model.ts` | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| DSCR paper | `site/src/dscr/document.ts` | copy |
| project report, both modes: the loan question | `site/src/report/Report.tsx` | copy |
| project report: the check step's loan group | `site/src/report/check.ts` | copy |
| project report: the model | `site/src/report/model.ts` | copy |
| project report: the words | `site/src/report/words.ts` | copy |
| project report: the home case | `site/src/report/home-case.ts` | copy |
| project report paper | `site/src/report/document.ts` | copy |

Signatures: `[Hh]oliday`, `[Mm]oratorium`.

## More options

One closed fold for what the default path does not ask; never a fold holding only the mode.

Raised in: PR-2 8, PR-5 12.

| Where | File | Kind |
|---|---|---|
| the eligibility: possession and its interest, loans that end, the step-up rise | `site/src/eligibility/Eligibility.tsx` | shared |
| repayment schedule page | `site/src/schedule/RepaySchedule.tsx` | shared |
| the part | `site/src/fields.tsx` (MoreOptions, MoreName) | the part |
| project report | `site/src/report/Report.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| CMA: words that point to it | `site/src/cma/levers.ts` | copy |
| estimate: the full estimate under it | `site/src/pages/estimate.astro` | shared |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (DscrCalculator) | shared |
| DSCR: words that point to it | `site/src/dscr/levers.ts` | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| CMA, the page’s one More options over the forms (NEW3) | `site/src/cma/Front.tsx` | shared |
| CMA: the pencil note, words that point to it (NEW3) | `site/src/cma/front-words.ts` | copy |

Signatures: `\bMoreOptions\b`, `More options`, `\bMoreName\b`.

## Simple and Expert

Two ways in that differ in how they ask; Simple stays Simple, a step indicator stays in view.

Raised in: D-3 12, D-9 7, PR-5 11.

| Where | File | Kind |
|---|---|---|
| estimate: the words | `site/src/estimate/worked-words.ts` | copy |
| estimate: the door, Simple and the switch to Professional | `site/src/estimate/Worked.tsx` | shared |
| DSCR: the switch and Simple | `site/src/dscr/Worked.tsx` | copy |
| DSCR Expert: its steps | `site/src/dscr/Calculator.tsx` (Professionals) | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| project report: the switch and both modes | `site/src/report/Report.tsx` | copy |
| project report: the model | `site/src/report/model.ts` | copy |
| project report: the check step | `site/src/report/check.ts` | copy |
| project report: the example | `site/src/report/example.ts` | copy |
| project report: the specimen | `site/src/report/specimen.ts` | copy |
| project report paper | `site/src/report/document.ts` | copy |

Signatures: `Professional`, `'expert'`, `'simple'`, `\btoPro\b`.

## The running summary

What was typed, kept in view beside the questions and the result, each line a way back to change it.

Raised in: D-5 4, PR-5 2, PR-5 11.

| Where | File | Kind |
|---|---|---|
| the part | `site/src/Fold.tsx` | the part |
| CMA | `site/src/cma/Cma.tsx` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (DscrCalculator) | shared |
| DSCR: the case card | `site/src/dscr/Case.tsx` (CaseCard) | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | copy |
| project report: the companion | `site/src/report/Companion.tsx` (Companion) | copy |
| project report, both modes | `site/src/report/Report.tsx` | copy |

Signatures: `\bAnswersRail\b`, `\bAnswersColumn\b`, `\bEditAnswers\b`, `\bAnswersOpen\b`, `\bCompanion\b`, `\bCaseCard\b`.

## Headings and the line under each

Each heading read alone, its size from the scale, only a lead line typed (write.ts, data-type). A tool's page head is ToolHead.astro.

Raised in: PR-3 4, PR-4 4, PR-5 14, D-8 2.

| Where | File | Kind |
|---|---|---|
| repayment schedule page | `site/src/schedule/RepaySchedule.tsx` | copy |
| project report: loans already running | `site/src/report/Running.tsx` | copy |
| every page: a lead line marked data-type types itself | `site/src/write.ts` | the part |
| the year cards' heading: DSCR, project report, CMA | `site/src/worked/YearByYear.tsx` | copy |
| every tool: the page head, the one line typed | `site/src/ToolHead.astro` | the part |
| every page: a typed line held from the first paint | `site/src/global.css` | the part |
| the part | `site/src/fields.tsx` (Section) | the part |
| the eligibility: its own head (no drawing for it yet in home/Drawing.astro), h2s for the downloads | `site/src/eligibility/Eligibility.tsx` | copy |
| project report: the page head | `site/src/pages/project-report.astro` | shared |
| CMA: the page head | `site/src/pages/cma.astro` | shared |
| project report: the check step | `site/src/CheckStep.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| CMA: the reading | `site/src/cma/Read.tsx` | shared |
| DSCR Expert: its steps | `site/src/dscr/Calculator.tsx` | shared |
| estimate: under More options | `site/src/estimate/Estimate.tsx` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | copy |
| DSCR: the case card | `site/src/dscr/Case.tsx` | copy |
| DSCR Simple: the loan question | `site/src/dscr/LoanAsk.tsx` | copy |
| DSCR: the pictures | `site/src/dscr/Pictures.tsx` | copy |
| the schedule, DSCR and project report | `site/src/dscr/Schedule.tsx` | copy |
| old DSCR board (on no page) | `site/src/dscr/Levels.tsx` | copy |
| project report, both modes | `site/src/report/Report.tsx` | copy |
| project report: the result | `site/src/report/CheckPage.tsx` | copy |
| project report: the companion | `site/src/report/Companion.tsx` | copy |
| project report: the specimen page | `site/src/report/SpecimenCopy.tsx` | copy |
| CMA: the benchmarks | `site/src/cma/Levels.tsx` | copy |
| Make it work (old DSCR board) | `site/src/MakeItWork.tsx` | copy |
| the running summary: CMA, estimate | `site/src/Fold.tsx` | copy |
| the sheet: DSCR | `site/src/worked/Sheet.tsx` | copy |
| the worked pages' parts: DSCR, project report | `site/src/worked/parts.tsx` | copy |
| home | `site/src/pages/index.astro` | copy |
| home: the sample papers | `site/src/home/Papers.astro` | copy |
| project report: the specimen | `site/src/pages/project-report/specimen.astro` | copy |
| the site map | `site/src/pages/site-map.astro` | copy |
| the policy pages | `site/src/Policy.astro` | copy |
| CMA, the page’s sections (NEW3) | `site/src/cma/Front.tsx` | shared |

Signatures: `<Section\b`, `function Section\b`, `ToolHead`, `data-type`, `<h[23]\b`.

## Motion

Motion only in view, playful and soft, still under reduced motion. `data-settle`, `data-land` and `data-grow` go through look.ts and global.css.

Raised in: D-1 9, D-4 9, D-8 2, D-8 5, PR-5 15.

| Where | File | Kind |
|---|---|---|
| estimate: the door | `site/src/estimate/Worked.tsx` | shared |
| every page: what moves and when | `site/src/look.ts` | the part |
| every page: how it moves, and still under reduced motion | `site/src/global.css` | the part |
| every page | `site/src/Base.astro` | shared |
| DSCR: the case card | `site/src/dscr/Case.tsx` | shared |
| the schedule, DSCR and project report | `site/src/dscr/Schedule.tsx` | shared |
| project report: the result | `site/src/report/CheckPage.tsx` | shared |
| the example beside each tool | `site/src/worked/Example.tsx` | shared |
| the year cards: the wheel's scroll, still under reduced motion | `site/src/worked/YearByYear.tsx` | copy |
| the benchmark bars on paper | `site/src/worked/Levels.tsx` | shared |
| the year by year chart | `site/src/worked/YearChart.tsx` | shared |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | copy |
| DSCR Expert | `site/src/dscr/Calculator.tsx` | copy |
| DSCR Simple: the loan question | `site/src/dscr/LoanAsk.tsx` | copy |
| project report, both modes | `site/src/report/Report.tsx` | copy |
| the worked pages' parts | `site/src/worked/parts.tsx` | copy |
| the paper on screen | `site/src/Paper.tsx` (still) | copy |
| home | `site/src/home/home.ts` | copy |
| home: the scene | `site/src/home/scene.ts` | copy |
| home: the six tools' row | `site/src/home/ToolMarks.astro` | shared |
| home: each section rises in | `site/src/pages/index.astro` | shared |
| home: the papers rise in | `site/src/home/Papers.astro` | shared |

Signatures: `prefers-reduced-motion`, `\bstill\(\)`, `@keyframes`, `\.animate\(`, `data-settle`, `data-grow`, `data-land`.

## Benchmark bars

Each ratio as a bar against its benchmark, readable from 1.47 to 23, and the benchmark changed where it sits.

Raised in: D-2 3, D-2 5, D-4 2, D-4 9, PR-5 16.

| Where | File | Kind |
|---|---|---|
| the part | `site/src/worked/Levels.tsx` | the part |
| the part: the scale | `site/src/worked/level-scale.ts` | the part |
| the paper on screen | `site/src/Paper.tsx` | shared |
| every paper | `site/src/doc/layout.ts` | shared |
| a second drawing: project report, paper | `site/src/worked/Bars.tsx` (Bars) | copy |
| project report: the companion | `site/src/report/Companion.tsx` (<Bars>) | copy |
| project report: benchmarks changed where they sit | `site/src/report/CheckPage.tsx` (benchmarkFields) | copy |
| a third drawing: CMA | `site/src/Board.tsx` (Bar) | copy |
| CMA: the bar's model | `site/src/board-model.ts` (barOf) | copy |
| CMA | `site/src/cma/Levels.tsx` | copy |
| CMA | `site/src/cma/Cma.tsx` | copy |
| old DSCR board (on no page) | `site/src/dscr/Levels.tsx` | copy |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (AnswerPanel) | copy |

Signatures: `\blevelScale\b`, `\blevelShare\b`, `<Levels\b`, `function Levels\b`, `<Bars?\b`, `function Bars?\b`, `\bbarOf\b`, `<Benchmarks\b`, `\bbenchmarkFields\b`.

## What is still needed

A count and chips, each a way to its question; nothing drawn before it is true.

Raised in: D-3 1, D-3 2, D-4 6.

| Where | File | Kind |
|---|---|---|
| the part | `site/src/fields.tsx` (Counter, Dash) | the part |
| the part: the count | `site/src/verdict.ts` (questionsLeft) | the part |
| project report, both modes | `site/src/report/Report.tsx` | shared |
| project report: the model | `site/src/report/model.ts` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| CMA: the model | `site/src/cma/model.ts` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| estimate: the plan's model | `site/src/estimate/plan-state.ts` | shared |
| estimate: under More options | `site/src/estimate/model.ts` | shared |
| DSCR: the page model | `site/src/dscr/model.ts` | shared |
| every paper: the count | `site/src/doc/doc.ts` | shared |
| project report paper from the tree: Provisional, N still needed | `site/src/report/paper.ts` | copy |
| DSCR, both modes: its own chips; Counter on the old board | `site/src/dscr/Calculator.tsx` (needLinks) | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` (needLinks) | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| DSCR paper | `site/src/dscr/document.ts` | copy |
| project report paper | `site/src/report/document.ts` | copy |
| CMA paper | `site/src/cma/document.ts` | copy |
| estimate paper | `site/src/estimate/document.ts` | copy |
| estimate: the plan's paper | `site/src/estimate/plan-document.ts` | copy |
| CMA, the page’s words for what is still needed (NEW3) | `site/src/cma/front-words.ts` | shared |
| estimate, Simple: the reading with a fact missing | `site/src/estimate/worked-words.ts` | copy |

Signatures: `<Counter\b`, `function Counter\b`, `<Dash\b`, `function Dash\b`, `[Ss]till needed`, `\bquestionsLeft\b`, `\bneedLinks\b`.

## Change in place

A figure changed where it sits, in both modes; a tap never moves the page elsewhere.

Raised in: D-2 6, D-4 4, D-4 10, D-6 6, D-9 2, PR-2 3, PR-2 7.

| Where | File | Kind |
|---|---|---|
| the part: go to a question | `site/src/fields.tsx` (goTo, reach) | the part |
| project report: the check step | `site/src/CheckStep.tsx` | shared |
| project report: the result | `site/src/report/CheckPage.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| estimate: under More options | `site/src/estimate/Estimate.tsx` | shared |
| DSCR, both modes | `site/src/dscr/Calculator.tsx` (InPlace) | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` (InPlace) | copy |
| project report: a change goes to Expert | `site/src/report/Report.tsx` (toExpert) | copy |

Signatures: `\bInPlace\b`, `\bchangedInPlace\b`, `\btoExpert\b`, `\bgoTo\(`, `\breach\(`.

## Carry on or start fresh

Kept answers wait for Carry on or Start fresh; the page never fills itself on opening; parts kept when switching.

Raised in: D-3 8, D-5 1.

| Where | File | Kind |
|---|---|---|
| the eligibility | `site/src/eligibility/Eligibility.tsx` | shared |
| repayment schedule page | `site/src/schedule/RepaySchedule.tsx` | shared |
| estimate: the kept draft | `site/src/estimate/Worked.tsx` | shared |
| the part | `site/src/fields.tsx` (useStart, StartLine, useKept) | the part |
| every tool: the line under the head | `site/src/ToolHead.astro` | shared |
| project report | `site/src/report/Report.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | shared |
| estimate: under More options | `site/src/estimate/Estimate.tsx` | shared |
| old DSCR board (on no page) | `site/src/dscr/Calculator.tsx` (DscrCalculator) | shared |
| DSCR: its own kept answers | `site/src/worked/kept.ts` (useWorkedKept) | copy |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| CMA, the page’s kept answers and pencil (NEW3) | `site/src/cma/Front.tsx` | shared |

Signatures: `\buseStart\b`, `\bStartLine\b`, `\buseKept\b`, `\buseWorkedKept\b`, `\bKEPT_LINE\b`, `Start fresh`.

## Focus and the keyboard

No box takes the focus by itself, so the keyboard never opens unasked; a self-focus goes through focusBox. A copy here calls `.focus()` itself: check it follows a tap.

Raised in: D-3 7, D-6 3.

| Where | File | Kind |
|---|---|---|
| the phone menu: Escape closes it and puts the focus back on its button, which the person tapped | `site/src/menu.ts` | copy |
| the part | `site/src/fields.tsx` (focusBox) | the part |
| DSCR, both modes | `site/src/dscr/Worked.tsx` | shared |
| DSCR Expert | `site/src/dscr/Calculator.tsx` | shared |
| project report | `site/src/report/Report.tsx` | shared |
| project report: the result | `site/src/report/CheckPage.tsx` | shared |
| CMA | `site/src/cma/Cma.tsx` | shared |
| one question a screen: DSCR, project report | `site/src/worked/Ask.tsx` | shared |
| DSCR Simple: the loan question | `site/src/dscr/LoanAsk.tsx` | copy |
| project report: the fixes | `site/src/report/FixIt.tsx` | copy |
| the downloads: after a payment, the first file (it follows the tap that paid) | `site/src/Downloads.tsx` | copy |
| estimate: the plan | `site/src/estimate/PlanEstimate.tsx` | copy |
| DSCR Expert: the step bar | `site/src/worked/Steps.tsx` | copy |
| the worked pages' parts | `site/src/worked/parts.tsx` | copy |
| the running summary: CMA, estimate | `site/src/Fold.tsx` | copy |
| estimate, Simple: the heading after a tapped change of view, never a box | `site/src/estimate/Worked.tsx` | copy |
| the year strip: the arrow keys move the focus with the year (DSCR, project report, CMA) | `site/src/worked/YearByYear.tsx` | copy |
| Make it work (old DSCR board) | `site/src/MakeItWork.tsx` | copy |

Signatures: `\bfocusBox\b`, `\.focus\(`, `autoFocus`, `autofocus`.

## Year strips that swipe

Cards swipe by finger, mouse and trackpad, the year pills following.

Raised in: D-3 6, D-9 4.

| Where | File | Kind |
|---|---|---|
| the part | `site/src/worked/swipe.ts` | the part |
| the year cards: DSCR, project report, CMA | `site/src/worked/YearByYear.tsx` | shared |
| DSCR Simple: the loan question | `site/src/dscr/LoanAsk.tsx` | shared |

Signatures: `\buseSwipe\b`, `snap-mandatory`.

## Steps and the step bar

One question a screen, or named steps: a bar in reach with the live answer, Back and Next, Step i of n.

Raised in: D-9 7, PR-5 2.

| Where | File | Kind |
|---|---|---|
| estimate Simple: the six questions | `site/src/estimate/Worked.tsx` | shared |
| the part: named steps | `site/src/worked/Steps.tsx` | the part |
| the part: one question a screen | `site/src/worked/Ask.tsx` | the part |
| DSCR Expert | `site/src/dscr/Calculator.tsx` (Professionals) | shared |
| DSCR Simple | `site/src/dscr/Worked.tsx` | shared |

Signatures: `<Steps\b`, `function Steps\b`, `<Ask\b`, `function Ask\b`.

## If things go worse

The stresses and What if, each opening in place with its break point, shown only once every benchmark is met. The stresses' maths is loan-cash-model's.

Raised in: PR-2 4, PR-3 3, D-5 8, D-6 6, PR-5 18.

| Where | File | Kind |
|---|---|---|
| DSCR, both modes | `site/src/dscr/Calculator.tsx` (LenderLines) | copy |
| DSCR: the levers | `site/src/dscr/levers.ts` | copy |
| DSCR: the page model | `site/src/dscr/model.ts` | copy |
| DSCR: the words | `site/src/dscr/words.ts` | copy |
| DSCR paper | `site/src/dscr/document.ts` | copy |
| project report, both modes | `site/src/report/Report.tsx` | copy |
| project report: the result | `site/src/report/CheckPage.tsx` | copy |

Signatures: `If things go worse`, `What if`, `\bwhatIf\b`, `\bstress`.

## Check and confirm

Before the result, what was collected, a group a section with its way back; one confirm; then it folds away. Only the project report has it yet.

Raised in: PR-2 9, PR-5 3, PR-5 4, PR-5 10.

| Where | File | Kind |
|---|---|---|
| the part | `site/src/CheckStep.tsx` | the part |
| project report | `site/src/report/Report.tsx` | shared |
| project report: the model | `site/src/report/model.ts` | shared |

Signatures: `\bCheckStep\b`, `These are right`.

## Reads as ₹12 lakh

Under each amount typed, the figure in lakh or crore words, in both modes.

Raised in: F-1 9.

| Where | File | Kind |
|---|---|---|
| estimate Simple: the area read back | `site/src/estimate/worked-words.ts` | copy |
| the part | `site/src/AmountField.tsx` | the part |
| DSCR Expert: the loan step | `site/src/dscr/Calculator.tsx` (Loan) | shared |
| DSCR: the words | `site/src/dscr/words.ts` | copy |

Signatures: `\bAmountField\b`, `Reads as`, `\bamountWords\b`.
