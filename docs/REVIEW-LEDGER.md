# Review ledger: Rahul's points and where each lives

Every point Rahul raises on a review, its status and the class it implies: the rule to apply wherever the pattern lives, both modes, every step and state, the page and the papers (`docs/lessons/rahul.md`, "The standing review"). Add a row per point; mark it done only when every place the class reaches is done.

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
