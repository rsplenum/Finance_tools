---
name: show-dont-tell
description: How to say anything on a page or paper of this repo through text and graphics together, so the reader gets it at a glance - the answer, a verdict, a list of what is missing, a choice, a sentence of figures, a table, a schedule, a year by year, an empty area, a first screen. Use it whenever building or changing any block a user reads, on the DSCR, the project report, the estimate, the CMA or their PDF, Word and Excel, and before handing a page to Rahul. Built from eleven long reviews where Rahul asked for "effective communication through a harmonious use of text and graphics" over and over.
---

# Show, don't tell

**First, Rahul's repeats** (EL-28): the nine in `walk-and-space`, "Rahul's repeats", walked on every screen before handover (`npm run rahul-walk` for the eligibility).

Rahul's most repeated ask, across eleven reviews of both tools: *"use simple but insightful text and sophisticated high quality insightful graphics to communicate effectively"*, and *"not using graphics for the sake of using them"*. Every repeat came from fixing the block he pointed at and leaving its twins. This skill is the craft, applied to every block, not the one under focus.

Space, symmetry and a block's width on a wide screen: skill `walk-and-space` (UX-35); never stretch a block to fill the screen.

## 1. Find what needs it (do this sweep, not a spot fix)

Start from the map, `docs/TWINS.md`: each repeated part's row names every place it shows, screen, mode and paper, shared or a copy. Then walk every page, both modes, every step and state, and the papers. Mark any block that is:

- an **equation in a sentence** (Rahul, 10-12-2026, UX-41: "never write equations in paragraph form"; UX-42.1: "If at all an equation is to be shown then don't write it in sentence form, write it in equation format … I never asked you to write all the math formulas"): where a sentence already sets figures against each other, write it as an equation (`Limit = lower of (Gap ₹X, Turnover ₹Y) = ₹X`); never add working that was not there
- a sentence holding **two or more figures or years** ("A company making 9.73 Cr … growing 5% … 2 loans running")
- a **list of missing things** as prose ("still needed from the books …")
- a **list of assumptions** where any row runs past two lines on a phone, or says its source before its point
- a **table or run of numbers** shown before any picture (EMIs, schedule, past years)
- a **choice** whose effect is only described (methods, ways to repay)
- a **verdict** said in words alone ("Works", "Carries the 18,00,000 asked")
- a **heading or label** that needs decoding ("tightest", "lender's target", "no income falls in …")
- **empty space** that says nothing (beside a question, above a footer, under a figure)
- a part **stretched to fill the screen**: a box, a card, a chart bar, a band or a rule as wide as the page for no reason of its own, or two parts pinned to opposite edges with the leftover between (`docs/DESIGN.md`, "Room on purpose"; EL-26, UX-31)
- a **first screen that sits still** (DSCR first review, point 9: "antigravity.google looks alive, ours looks dead")
- a **repeat**: the same thing said twice on one screen, or the same word, unit or button on every row of a list ("Change", "Balance", "a month"): said once, in a head the rows line up under or one cue for the list (EL-7, D-10 point 3)

## 2. Pick the form (reuse what exists before drawing new)

| What it says | Draw it as | Already built |
|---|---|---|
| The answer | One large figure, a bar of it against what was asked, who in a few words | `Answer` in `site/src/dscr/Case.tsx` |
| Pass or fail against a benchmark | Tiles: value, benchmark, Meets / Falls short | `benchmarkTests` in `site/src/dscr/document.ts` |
| A level over years | Bars on a scale that reads 1.47 vs 1.25 and 23 alike; draw in view; mark only failing years | `levelShare` in `worked/level-scale.ts`, `worked/YearChart.tsx` |
| Cash against what is due | One chart with the level, page and papers alike | `worked/YearChart.tsx`, `doc/chart.ts` `cover` |
| How a year adds up | A card a year, swiped, a bridge bar per line | `YearCard` in `dscr/Calculator.tsx` |
| What is missing | A count and chips that open their box | `Needs` in `dscr/Worked.tsx` |
| What we assumed | A row each: what, and a value of a few words, on one line; the reason in one short sentence under it; the whole value, what the whole why says beyond that reason (never the reason again, `beyond` in `words.ts`) and its source behind one tap; a way to change it on the row. Never a paragraph a row, never a code (D-…) or a file name on screen (Rahul, report 15-11-2026, estimate 27-11-2026: "a wall of text"). Where the assumptions have a shape, draw them to scale from the engine's figures instead: rooms as a plan with their doors, windows and points; a height as a cut with a person for scale; a plot from above; a factor among its peers as bars. Hiding the rows behind taps is not the fix (Rahul, 27-11-2026: "you have just hid it under the rug ... you have dimensions") | `AssumedList` in `fields.tsx`, under `Ledger`; the DSCR Simple's lines in `dscr/Worked.tsx` are a copy. Drawn: `Drawn` in `estimate/Drawn.tsx` over `estimate/drawing.ts` (marks in metres, any paper can read them) |
| A case of facts | Cards, each figure tappable, opening one sheet | `dscr/Case.tsx`, `worked/Sheet.tsx` |
| A schedule | A bar a year (left, repaid, interest); months on tap. On paper, a row a year, repaid and interest as two bars, the balance beside the year, above the tables | `Schedule` in `dscr/Schedule.tsx` (the DSCR and the project report's check, from `scheduleView` in `worked/schedule.ts`); `scheduleChart` there for both papers |
| A choice between methods | Each option's parts drawn, this case's result under each | `Methods` in `dscr/Calculator.tsx` |
| A range to try | One line to drag, the result live beside it | the shortest repayment |
| Stresses (sales, costs, rate) | Each case with its break point and a bar of the room | `engine/what-if.ts` on the report |
| Where a figure comes from | The borrower's own paper, the line marked | `AskHelp` in `dscr/AskHelp.tsx` |
| A rule worked out | Numbered steps, A to B to C to D: one short sentence a step about “a business” or the plain type (a dairy farm, a cloth shop; skill `plain-finance-copy`), its equation under it where it has one, the limit row shaded, a shortfall row amber; never a jump the reader must make (UX-66) | `steps` on a guide block (`site/src/guide/walk.ts`, drawn by `SchemePage.astro` through `EqCard.astro`) |
| A first screen | Beside the words, a picture of the answer the tool gives, from an example named by its plain type (“Example: a restaurant business”), with the one action that opens it worked out; shown only while nothing is typed; it acts out its answer once as it comes into view (the bars grow, the answer last; about a second) and then stands still (ANIM1). Its other life is the shared layer's: the words writing themselves (`write.ts`), a soft glow under the picture (`data-aura`) and the faint speck sky (`sky.ts`) | `Example` in `worked/Example.tsx`: the DSCR's and the project report's years (`YearChart`), the estimate's five levels (`LevelColumns`), the CMA's limit against today's (`AmountBars`). Its wrappers stand on server and client alike; only the card moves (GOTCHAS, hydration) |

Words: a few, in the user's world ("benchmark", "balance", "debt service"); name a year only when it fails; one heading must read right alone. The papers carry the same pictures as the page.

## 3. Hold the lines

- Every figure in a picture is the engine's (CLAUDE.md 12); motion moves only engine figures, never a number in between.
- A picture earns its place by answering one question faster than words; else cut it.
- WCAG 2.2 AA; motion only in view, ends quickly, none under reduced motion.

- Alive, never busy (`docs/DESIGN.md` principle 13): life comes from the words writing themselves, a soft glow and the faint speck sky, all in the shared layer. Never add an animation to a block to make it lively; a picture earns its place by what it says, and stands still once it lands.

## 4. Before handover

- **Count the repeats first** (`docs/DESIGN.md`, "Say it once", which binds): no word, button or tag on more than three rows of a list on one screen or paper page; the exception carries the mark, never the rule. Rahul has had to say this eight times; a new list is where it comes back.

- Re-run the sweep in step 1 on **every** tool the pattern lives in: if you fixed it in the DSCR, look in the project report, estimate and CMA, and the papers. Note in the PR where else it applied.
- Walk at 390 px and at 1440 px, light and dark, three cases (the desktop gets its own layout where its room helps, never an older one: D-8): typical, extreme (DSCR 23, a loss year, crores and thousands, a long holiday, several loans) and half-filled.
- Read each screen as a borrower on a phone: what does it tell me in two seconds?
