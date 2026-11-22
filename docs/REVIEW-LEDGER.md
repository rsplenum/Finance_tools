# Review ledger: Rahul's points and where each lives

Every point Rahul raises on a review, its status and the class it implies: the rule to apply wherever the pattern lives, both modes, every step and state, the page and the papers (`docs/lessons/rahul.md`, "The standing review"). Add a row per point; mark it done only when every place the class reaches is done. All seven DSCR reviews are here, and every long review in brief in `docs/REVIEW-DIGEST.md`; the first three were added on 22-11-2026 from the saved messages, after point 9 of the first was found missed.

## Open across the reviews (22-11-2026, found by reading the seven reviews together)

| # | Point, short | First raised | Status | The class, and where it reaches |
|---|---|---|---|---|
| O1 | The DSCR page "looks ugly and boring and bland … take inspiration from antigravity.google, that page looks alive ours looks dead" | 1st review, point 9 | **Open, missed.** Never written into any row or decision; DSCR-D (D-DOC-30) redrew the bands and the bars' motion, but the opening page has no living field. Home has one (`site/src/home/`); the DSCR start does not | Every tool's first screen (DSCR, project report, estimate, CMA): alive on opening, after the home page's field, the figures still the engine's |
| O2 | "Effective communication through a harmonious use of text and graphics", asked in 1st 8, 2nd 2, 3, 7, 3rd 2, 3, 4, 5, 6, 4th 6, 10, 11, 14, 5th 2, 5, 7 and 6th 5, each fixed only where pointed | Every review | **Open as a class.** Each block was fixed; no sweep has gone over the blocks no one has pointed at yet, nor over the other three tools | Every block on every page and paper: a sentence of figures, a list or a table is drawn first, with a few words; the site check flags what a script can see |
| O3 | The 1st review's points 1 and 3 (running loans by their terms, their interest added back) carried to the project report | Found 22-11-2026 | **Open.** `engine/report.ts` `existingEmis` is one flat yearly lump for an expansion's running loans: interest not split, never ends | Every engine that sizes a loan (`loan-cash-model`'s carry-across table) |

## The DSCR, seventh review (22-11-2026, row REV7)

Rahul: "I agree with your recommendation" (22-11-2026, D-UX-384).

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| a | The audited years are the base and the years ahead are always asked; never re-ask a figure the user typed (step 4 of 12 re-asked FY 2025-26) | REV7 | Done: two walks (`site/src/dscr/worked.ts` `AUDITED_WALK`, ten questions; `PLAN_WALK`, eleven, for a new business). The audited walk asks the latest year's six lines on one card (`BooksAsk`; the two earlier years only when the loan is also tested on them), shows the base the engine derives from them (`engine/dscr.ts` `pastBase`, worked twice), then the year ahead (`AheadAsk`): this year's estimate, the later years growing at the rate it implies (`engine/project.ts` `impliedGrowth`, the stated assumption `aheadEstimate`), or the growth a year; a loss offers only the growth. The finance cost is asked in two parts; only term-loan interest is added back and counted (`tests/dscr-rev7.test.ts`, case R) | A figure the user typed is never asked again, on any walk or sheet: tapping a base figure opens the card it came from (`askedBy`) |
| b | The sheet jumps above the screen and drops back as the Android keyboard rises | REV7 | Done: `site/src/worked/Sheet.tsx` sets `navigator.virtualKeyboard.overlaysContent` while open; `.ask-sheet` (`global.css`) sits on the larger of env(keyboard-inset-height) and the visual viewport's --kb, one eased move, iPhone too. Rahul to judge on a phone | Every sheet that rides the keyboard |

## The DSCR, sixth review (22-11-2026, row REV6; demos picked, built in REV6b)

Rahul saw a demo per option at 390 px and said: "I accept your recommendations with a few modifications" (22-11-2026, D-UX-383).

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | Newsreader rejected (thin); back to the font before it, without the squashed, wide look at large sizes | REV6b | Done: F1, Anek 500 at normal width for every figure (`@utility figure`, `global.css`); Newsreader's files, face and preload gone | Every figure on every page, the year card, the wheel and the papers' screen copies |
| 2 | Pop-ups: keep the marigold edge, add an iPhone shadow and a dimmed page | REV6b | Done: B, `.ask-sheet` and `.answers-sheet` float in from the edges, round, the marigold edge inside, a soft shadow, the page dimmed (`global.css`) | Every sheet and pop-up, light and dark (dark: the card a step lighter than the page) |
| 3 | The keyboard opens by itself and spoils the screen | REV6b | Done: every self-focus goes through `focusBox` (`fields.tsx`): a box on a fine pointer, else its label, so no keyboard rises; in a layout effect | Every box that takes the focus by itself: `InlineFact` in `dscr/Worked.tsx`, `worked/Sheet.tsx`, `fields.tsx`, `worked/Ask.tsx` |
| 4 | The schedule's grey "still owed" bars drown the repaid and interest parts | REV6b | Done: A, `Schedule` in `dscr/Calculator.tsx`; "Balance" in `dscr/words.ts` (`sched`) | Every label of what is left on a loan, page and papers |
| 5 | "How it adds up": the year card, redone with swipe, haptics, text and graphics, animated | REV6b | Done: a, `YearCard` in `dscr/Calculator.tsx`; vibrate 3 ms; "Debt service". Like steps share a column (all interest one, the non-cash charges one, the add-backs one), so a long statement stays at eight columns (Rahul, 22-11-2026: "becomes cramped") | Motion moves only the engine's figures |
| 6 | "If things go worse" takes me somewhere else | REV6b | Done: `LenderHere` opens its questions under the line, the page held still; the site check (D1) fails a tap that moves it | A tap never moves the reader away from the block it is on |

## The DSCR, fifth review (22-11-2026, row REV5)

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | Opening the page fills the form and jumps to the answer | REV5 | Done: kept answers wait on the start, "Carry on" or "Start fresh" (`resume`) | Nothing moves or fills itself on opening; the user starts it |
| 2 | "Your business can carry up to…" not intuitive, empty space, poor indent (raised before, missed) | REV5 | Done: `Answer` in `dscr/Case.tsx`, who and a few words, the figure large, a bar of the most against the amount asked | A repeated note is a missed class: the ledger row is checked before handover |
| 3 | The average and lowest-year figures' font | REV5 | Done: Newsreader for figures (`--font-figure`, `.figure`; DESIGN.md F1) | Every large figure on every page, the year card and wheel included |
| 4 | The case sentence of figures; edit boxes jump about, hidden by the keyboard | REV5 | Done: three cards (business, running loans, new loan with its timeline), each figure opens one sheet that rides on the keyboard (`worked/Sheet.tsx`) | One way to edit a fact everywhere: the sheet; no inline pop-overs |
| 5 | One year chart for cash, repayments and DSCR, drawn on scroll, in the papers too | REV5 | Done: `worked/YearChart.tsx` on the page; the cover chart in PDF, Word and Excel (`doc/layout.ts` `coverChart`, `doc/chart.ts` kind `cover`) | The page and the papers draw the same picture |
| 6 | Year swipe: softer haptics; each year card as text with graphics and motion | REV5 | Done: vibrate 4 ms; `YearCard` with a cash/due bar, a bridge bar per line, figures that roll in from the swipe's side | Motion moves only the engine's figures, never a number between |
| 7 | The repayment schedule is a barrage of numbers | REV5 | Done: a bar a year, still owed, repaid and interest, melting down the years; months on a tap | Tables of many figures become a picture first, the table on demand |
| 8 | The bank's other checks look orphaned | REV5 | Done: moved out of the working to just after the years as "If things go worse", a ladder of lowest DSCRs against the benchmark | Each block sits next to the question it answers |

## The DSCR, fourth review (22-11-2026, `docs/rows/PAPER1d.md`)

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | The gap above the footer | PAPER1e | Done: the report's trailing note and its padding gone | No dead space: every page's last block sits close to the footer |
| 2 | Benchmarks tested on page 1 of the papers, as a picture | PAPER1f | Done: two tiles with Meets or Falls short, in the PDF, Word and Excel (D-DOC-31) | The papers mirror the page: PDF, Word, Excel |
| 3 | No "tightest year" | PAPER1e | Done: page, tiles, chart, papers' word | Name a year only when it fails the benchmark |
| 4 | Change in place in Professional's "What we filled in" | PAPER1e | Done | Every figure the user gave changes where it shows, both modes |
| 5 | "Benchmark", not "the lender's target" | PAPER1e | Done on the page and in the papers (PAPER1f); an untyped level reads "Usual level" | Words of the user's world, everywhere |
| 6 | The verbose "still needed" on the Check step | PAPER1e | Done: the reading and How it adds up are a count and chips | Any list of missing facts is a count and chips, never a sentence |
| 7 | Ask the FY of the latest figures | PAPER1d | Done; moves on its own after 31 March (`latestChoices`) | Ask a fact the maths needs; never assume a year |
| 8 | Size on the last three audited years with the new EMI, asked plainly and first | PAPER1d, PAPER1e | Done: asked third, after the FY that names its years; two pictures; a deck of year cards | A special method is asked as a choice with pictures, before its figures |
| 9 | DSCR by year bars: motion only in view, readable from 1.47 to 23 | PAPER1e | Done: `levelScale`, grow at 60% in view | Charts read at the extremes; motion only in view |
| 10 | The answer sentence: every figure changes in place | PAPER1e | Done: amount and borrower in the reading, the rest in the facts line | A figure shown is a figure you can change there |
| 11 | The shortest repayment: dense, two-way | PAPER1e | Done: one line you drag, the lowest year's DSCR worked live | A picture you can act on, not a grid of squares |
| 12 | Ask the holiday and its interest in Simple | PAPER1d | Done | Every fact the maths needs is asked |
| 13 | Existing loans at their minimum | PAPER1d | Done: principal and interest split month by month by `engine/loan.ts` | Ask the minimum; the engine works the rest |
| 14 | The papers' overhaul | PAPER1f | Done on page 1 (tests, DSCR by year on the page's scale, how much debt it can service), in all three files; the chapters were already SPEC4's (D-DOC-30). Rahul to judge | As 2 |
| — | Don't name the tightest year, only the year that fails | PAPER1e | Done | As 3 |
| — | Two loan amounts confuse | PAPER1e | Done: `oneLargest`, the limits picture (D-UX-379) | One answer per question, said once |
| — | Past-year DSCR with the proposed loan in it | PAPER1d, PAPER1e | Done: each audited year at the amount asked shown | Show the test the lender runs, at the user's own amount |
| — | The long scroll of the audited figures | PAPER1e | Done: one card a year, swiped; chips show which are full | One job a screen; no long vertical scroll |

## The DSCR, third review (21-11-2026, 19:19, rows PAPER1c round 2)

Rahul's fourteen points, recovered word for word from the session's saved messages on 22-11-2026. Rahul: "These are fourteen basic points i have been stressing in one way or another … I need you to place the top priority on communicating clearly and intuitively to the user … top priority on correctness of calculation and that means asking for data, we cannot take any short cuts."

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | DSCR by year shown on every tab before it is true | PAPER1c | Done: D-UX-378, the year by year waits for every fact | Nothing shows before it is true |
| 2 | The "still needed from the books…" verbosity ("So I need to tell this everytime") | PAPER1c | Done: D-UX-378, a count and chips. **Raised again** in the 4th review, point 6 (the Check step) | Any list of missing facts is a count and chips |
| 3 | The past years' entry boxes, "the worst visual way to ask for it" | PAPER1c | Done: D-UX-378, a year at a time; **raised again** in the 4th review (the long scroll); REV7 one card | One job a screen |
| 4 | "No income falls in 2026-27": what does it say? | PAPER1c | Done: the start year as tiles (`dscr/words.ts`) | Words of the user's world |
| 5 | The barrage of numbers under EMIs a month | PAPER1c | Done: D-UX-378, columns; **raised again** in the 5th review, point 7 (the schedule) | Tables of many figures become a picture first |
| 6 | The year selector: scroll with haptics, details change below | PAPER1c | Done: D-UX-378, a wheel that snaps; refined in the 5th (6) and 6th (5) reviews | Motion moves only the engine's figures |
| 7 | The keyboard rises before the help | PAPER1c | Done in REV6b: `focusBox` (6th review, point 3, **raised again**) | Every box that takes the focus by itself |
| 8 | Parts typed, one figure, back to parts: the parts lost (a bug) | PAPER1c | Done: the parts open again as typed (`worked/Ask.tsx`) | Every figure given in parts |
| 9 | One consolidated EMI; I may have several term loans | PAPER1c | Done: D-UX-377, one card a running loan | Ask each loan, never a lump |
| 10 | Finance cost not split into working-capital and term-loan interest | PAPER1c | Done: D-UX-377, D-UX-378; REV7 asks it in two parts | Every walk and the past years |
| 11 | Simple mode does not ask the holiday or its interest | PAPER1c | Done: D-UX-377; **raised again** in the 4th review, point 12 | Every fact the maths needs is asked |
| 12 | Simple and Professional ask the same eight questions | PAPER1c | Done: D-UX-377, Professional opens on the whole form, Simple walks. Rahul to judge | Two modes that differ in how they ask, not what they work |
| 13 | "Earning 9.39 crore … can pay 2.90 crore in one month": wrong and misleading | PAPER1c | Done: D-UX-377, the shortest repayment is a year (`ratios.json`), "earns" gone; later the answer card (5th, 2) | A sentence of figures says what the engine means, or is drawn |
| 14 | Every term loan's start, end and how it is repaid, so interest and principal lie right | PAPER1c | Done: D-UX-377; the minimum in the 4th review, point 13 | Ask the minimum; the engine works the rest |

## The DSCR, second review (21-11-2026, 16:50, row PAPER1c round 1, D-UX-376)

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | Profit as one figure (before interest, depreciation and tax) or in its parts | PAPER1c | Done: `profitFromParts`; REV7 asks the books' lines on one card | Every figure the books give in parts |
| 2 | "The whole page is empty": use it to help enter the right figure, text or graphics, not run of the mill | PAPER1c | Done on the DSCR: `AskHelp` shows where the figure sits on the borrower's own paper. Not swept to the other tools | Every question's empty room, every tool |
| 3 | "How DSCR is worked out": verbose, fails to show how the method changes the result | PAPER1c | Done: each method as its parts above and below the line, this case's DSCR under each. Rahul to judge | A choice is shown by its effect, as a picture |
| 4 | Remove "read through summaries", "not checked" | PAPER1c | Done: D-DATA-32 | The user is given certainty where we have it |
| 5 | DSCR by year: the red 1.25 wrapped under each year, space unused | PAPER1c | Done: a ↓; **raised again** in the 4th review, point 9 | Charts read at the extremes; no dead space |
| 6 | "Change" flies elsewhere; change in place | PAPER1c | Done in Simple; **raised again** in the 4th (4, 10) and the 5th (4); now one sheet everywhere | One way to edit a fact everywhere |
| 7 | A more intuitive "How it adds up", no repetition | PAPER1c | Done: one sum read down; redone in the 5th (6) and 6th (5) | Each thing said once |
| 8 | The bank's other checks after everything is done: many empty boxes | PAPER1c | Done: four closed cards, "You can stop here"; moved in the 5th (8) | Each block sits next to the question it answers |

## The DSCR, first review (18-11-2026, sent again 21-11-2026; rows A, B, C, DSCR-D)

Rahul: "We really need to fix these engine deficiencies. i also need an answer to why we missed point no 1, our engine would have understated the DSCR of a borrower."

| # | Point, short | Row | Status | The class, and where it reaches |
|---|---|---|---|---|
| 1 | Running loans' interest not added back; only the new loan's | A | Done: D-POL-18; REV7 adds back only term-loan interest, every loan's | Every interest on every term loan, added back once |
| 2 | New and running loans' interest and principal named apart; more than one new loan | A | Done: D-POL-18 | Page and papers name each loan's part |
| 3 | Running loans: start, rate, amount, tenure, holiday, interest paid or added | A | Done: D-POL-18; Simple too (D-UX-377); the minimum (4th, 13) | Ask the minimum; the engine works the rest |
| 4 | DSCR on the last three audited years with the new EMI, for home loans to companies | B | Done: D-POL-19; asked plainly (4th, 8); the base (REV7) | A special method is asked as a choice |
| 5 | Working-capital interest and sales grow apart: "mind twisting results" | C | Done: D-POL-20, it grows with the profit | Linked figures move together |
| 6 | The instalments from the whole tenure less the holiday; interest paid or added not asked | C | Done: D-POL-20; Simple (4th, 12) | Ask a fact once, derive the rest |
| 7 | The bank's other checks: owners' loans repaid, empty boxes; working capital % of sales | C | Done: D-POL-20, from the balance sheet, each says why the bank asks | Never ask what the user must conjure |
| 8 | The report's structure and look, after the project report; graphics that serve | DSCR-D | Done: D-DOC-30; page 1 (PAPER1f). Rahul to judge | The papers mirror the page |
| 9 | "Ugly and boring and bland … antigravity.google looks alive, ours looks dead" | none | **Open, missed** (O1 above) | Every tool's first screen |
