# Rahul's long reviews, in brief

Every review of eight points or more, each point in a few words, how it was answered, and the skill that now carries it so it need not be said again. Full wording and status per point: `docs/REVIEW-LEDGER.md` (DSCR) and `docs/DECISIONS.md` (the ids named). Skills: **show** = `show-dont-tell`, **flow** = `smooth-flow`, **maths** = `loan-cash-model`, **review** = `take-a-review`.

## Project report

**PR-1, the Check tab (14-11-2026, 12 points), D-UX-368**

| Point | Answered | Skill |
|---|---|---|
| A mess of text after the inputs | One flow top to bottom: largest loan, verdict, causes, fixes | show |
| Two fixes, then five more, then more | Every fix in one place, "Make it work" | flow |
| Holiday line not understood | Plain words, the holiday drawn | show |
| "Does not work yet", "All questions answered" in turn | One verdict, said once | flow |
| Sliders change ratios off screen | The result rides with the slider | flow |
| Many "Use this" buttons everywhere | One button kind, one place | flow |
| Downloadable though ratios are missed | The verdict stands before the download | flow |

**PR-2, the revamped report (15-11-2026, 9 points), D-UX-370, D-UX-372, D-UX-374**

| Point | Answered | Skill |
|---|---|---|
| Whole report shown free: copied, not paid | Page 1 only; the rest open on download | flow |
| Largest loan 31.92 L > 25 L asked, yet "earns too little" | Every reading from the same checks; contradictions are a bug | maths |
| "Use this" went back, fixed nothing | A fix applies where it is tapped, and shows its effect | flow |
| Sales fall folds out, never back; cost and rate missing | All three stresses, each folds | maths |
| "Lender level" | "Every ratio meets its benchmark" | show |
| "Tightest" when below benchmark | Name a year only when it fails | show |
| "Check the figures" a long list | The summary is the report, editable in place | show |
| More options and "how much to ask" after the report is ready | Order by the user's path; nothing after the end | flow |
| "These are right", "works", "see the report" scattered | One confirm at the end | flow |

**PR-3, the check page (16-11-2026, 8 points), D-UX-375**

| Point | Answered | Skill |
|---|---|---|
| Show a three-page sample beside the downloads | Cover, contents, at a glance; files as cards | show |
| A link repeating "tap any benchmark" | Removed: each thing said once | show |
| What if and "how far" twice on one screen | Merged: each case carries its break point | flow |
| A child looking like a heading | Rows alike, one list | show |
| Odd vertical gaps | Spacing from the scale, no dead space | show |
| "Carries the 18,00,000 asked"; a bland "works" | Plain phrase; the verdict drawn | show |
| IRR as a load of text | A picture with a line | show |
| "Ways to repay": which one is used? | Drawn, the chosen one marked | show |

**PR-4, the printed report (16-11-2026, 10 points), D-DOC-28**

| Point | Answered | Skill |
|---|---|---|
| Remove "where to find", "how to read", evidence tags | Out of the paper | show |
| "Made using FinSight" only | Footer changed | show |
| Plain words for humans; substance, not length | Chapters as credit questions | show |
| No heading open to misreading | Headings tested by reading them alone | show |
| Nothing hidden under layers | What a reader expects is on the page | flow |
| Graphics that ease, not decorate | Each picture answers one question | show |
| Zero to full knowledge, in order | Story order | show |

## DSCR

**D-1 (18 and 21-11-2026, 9 points), rows A, B, C, DSCR-D**

| Point | Answered | Skill |
|---|---|---|
| Running loans' interest not added back | Every term loan's interest added back (D-POL-18) | maths |
| New and running loans named apart; several new loans | Each loan its own line | maths |
| Running loan: start, rate, tenure, holiday, paid or added? | Asked; the engine schedules it | maths |
| Past three audited years with the new EMI | Past years from the books (D-POL-19) | maths |
| WC interest grows apart from sales | Grows with the profit (D-POL-20) | maths |
| Instalments from the whole tenure less the holiday | Tenure asked whole, holiday inside | maths |
| Owners' loans, empty boxes; WC % of sales conjured | From the balance sheet; each says why | flow |
| The paper like the project report's | Chapters as credit questions (D-DOC-30) | show |
| **"Ugly, bland … antigravity.google looks alive, ours dead"** | **Missed; open (ledger O1)** | show |

**D-2 (21-11-2026, 8 points), D-UX-376**

| Point | Answered | Skill |
|---|---|---|
| Profit in one figure or its parts | Both, the engine sums | flow |
| The empty page: use it to help | Where the figure sits on the borrower's own paper | show |
| Method choice verbose, effect unclear | Each method drawn, this case's DSCR under each | show |
| "Not checked" hedges | Removed (D-DATA-32) | show |
| 1.25 wrapped under each bar; space wasted | A ↓; later a scale that reads at extremes | show |
| "Change" flies elsewhere | Change in place; now one sheet | flow |
| "How it adds up" repetitive | One sum read down | show |
| Bank's other checks after the end: empty boxes | Closed cards, "you can stop here" | flow |

**D-3 (21-11-2026, 14 points), D-UX-377, D-UX-378**

| Point | Answered | Skill |
|---|---|---|
| Bars on every tab before they are true | Wait for every fact | flow |
| "Still needed …" verbosity | A count and chips | show |
| Past-year boxes ugly | A year at a time | show |
| "No income falls in 2026-27" | Start year as tiles | show |
| EMIs a barrage of numbers | Columns | show |
| Year selector: swipe with haptics | A wheel that snaps | show |
| Keyboard before the help | Focus without keyboard (later REV6b) | flow |
| Parts lost when switching back (bug) | Parts kept | flow |
| One lump EMI for several loans | One card a loan | maths |
| Finance cost not split WC / term | Asked in two parts | maths |
| Simple skips the holiday | Asked | maths |
| Simple and Professional the same | Different ways of asking | flow |
| "Earns 9.39 Cr, pays 2.90 Cr in a month" | No month-long repayments; "earns" gone | maths |
| Every loan's start, end, type, holiday | Asked; the engine schedules | maths |

**D-4 (22-11-2026, 14 points), `docs/rows/PAPER1d.md`**

| Point | Answered | Skill |
|---|---|---|
| Gap above the footer | Removed | show |
| Benchmarks tested on page 1, as a picture | Two tiles, page and papers | show |
| No "tightest year" | Gone everywhere | show |
| Change in place in Professional too | Done both modes | flow |
| "Benchmark", not "lender's target" | Everywhere | show |
| Verbose "still needed" again | Count and chips | show |
| Ask the FY of the latest figures | Asked; rolls after 31 March | maths |
| Size on three audited years with the new EMI | Asked first, with pictures | maths |
| Bars: motion only in view; 1.47 to 23 readable | Scale for extremes | show |
| The case sentence: overhaul, edit in place | Cards | show |
| Shortest repayment: dense, two-way | One line you drag | show |
| Simple: ask the holiday and its interest | Asked | maths |
| Running loans at their minimum | Engine splits | maths |
| The papers' overhaul | Page 1 redrawn | show |

**D-5 (22-11-2026, 8 points), REV5, D-UX-382**

| Point | Answered | Skill |
|---|---|---|
| Opening fills the form and jumps | Waits for "Carry on" or "Start fresh" | flow |
| "Can carry up to …" unclear, empty space (repeat) | A figure and a bar | show |
| Average and lowest-year font | Anek (after REV6) | show |
| The case sentence; edit boxes jump under the keyboard | Cards; one sheet on the keyboard | flow |
| One year chart for cash, repayments and DSCR, in papers too | One chart, page and papers | show |
| Year card as text, graphics, motion; softer haptics | Bridge card | show |
| Repayment schedule a barrage | Bars a year, months on tap | show |
| Bank's other checks orphaned | Next to the question it answers | flow |

D-6 (6 points) and D-7 (2 points) are in the ledger: font, sheet, keyboard, schedule, year card, a tap that moved the page; the audited years as the base, the sheet on Android.

## What repeats

Eight DSCR points came back in a later review, and the project report's "tightest", "change in place", "verbose list" and "one verdict" came back in the DSCR a week later. Fixes were made where pointed, not across the tool or the other tool. The four skills exist so the next tool starts with them.
