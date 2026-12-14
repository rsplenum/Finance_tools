# ANSWER2: the answer, reimagined from research (UX-12)

Rahul, 04-12-2026, on ANSWER1's proposal (the statement page): "Have you done any research? on what great design would be for our project. How do you come up with these designs? What is the benchmark? What are we trying to achieve? What is our vision? I didn't say I want you to keep everything that we have today as it is. You imagined that yourself. I want you to reimagine how we can present it."

## What went wrong in ANSWER1 (so it is not done again)

- **No research.** Not one outside source was opened. The design came from this repo's own lessons and today's page, plus what the model remembers of report design.
- **No benchmark.** It was measured against today's page (screens of scroll, things behind a tap), never against the best work outside.
- **A brief Rahul never gave.** "A lot of things left out" was read as "put everything back", so the page is today's content in new clothes: the same blocks, in the same order.
- ANSWER1's proposal is set aside, not built. Its five parts may be used where the research backs them; none is owed a place. `docs/rows/ANSWER1.md` and `docs/design-reference/answer1/` stay as the record.

## The row (L, high effort, one session, fresh)

One deliverable Rahul can open: **the DSCR's answer, reimagined**, live on the site's engine, with the benchmark beside it. Nothing of today's answer page is owed a place. Kept: the lines that do not bend (figures only from the engine, nothing defaulted, no figure before it is true, the question ceiling) and the product's promise (`docs/PROJECT.md`).

1. **Research first, with sources, looked at and not remembered.** Read or see each; quote with its address; a screenshot where the lesson is visual. Three families, the hosts all open on 04-12-2026 (`npm run hosts`):
   - *Papers about money, tested on real readers*: the CFPB's loan disclosure work and its published testing (`www.consumerfinance.gov`); the SEC's Plain English Handbook (`www.sec.gov`); the FRC Lab on clear reporting (`www.frc.org.uk`).
   - *How figures and charts are set down*: IBCS, the notation standard for business reports (`ibcs.com`); the FT's Visual Vocabulary (`ft-interactive.github.io`); Tufte (`www.edwardtufte.com`); Our World in Data.
   - *Software that explains instead of asking*: Bret Victor's "Magic Ink" (`worrydream.com`); the GOV.UK design system (`design-system.service.gov.uk`); NN/g on load (`www.nngroup.com`); Rams's ten principles (`www.vitsoe.com`); live products that show money well (stripe.com, wise.com, mercury.com, linear.app, pudding.cool). Add better ones as found; drop any that teach nothing.
   - These names are from memory: candidates to open, not findings. Never take a figure from them (lesson 8).
2. **The benchmark, written down**: the few outside pieces ours must stand beside, each with what it does that we do not, and the test our page must pass. Draft test, for Rahul's word: a first-time borrower on a phone can say back the answer and its reason after one look, and finds the one change that fixes a shortfall without reading a table; a lender can take the paper as it is.
3. **The design vision, a few lines** in `docs/DESIGN.md` (or `docs/PROJECT.md`), for Rahul's word. Draft: "The answer is the borrower's case, told as a good lender would explain it across the desk: the answer, why, what would change it, and the paper to hand over. Each is said once, in the form that reads fastest. Nothing on the page is there because a calculator has it."
4. **Start from the borrower's questions, not from our blocks**: Can I get it? Why, or why not? What do I change? What do I hand over? Then decide what each needs, in which form, and what the page no longer needs at all. Say what was dropped and why; dropping is allowed, hiding behind a tap is not a fix (UX-11).
5. **Build it bold, walk it** at 390 and 1440 px, light and dark, extreme cases first (short, cannot carry, seven years, crores and thousands), and publish it with the benchmark side by side.

## Rahul's standing words for this row (UX-11, UX-12)

Not a calculator, not the common minimum denominator. No repetition. No AI slop graphics. Reusable parts, so that making one thing better stops breaking another. Less load. Fresh. Simple, functional, uncluttered. Done is his word (D-UX-307).

## Then

The other tools' answers onto the same parts, one row each (estimate, project report, CMA, eligibility, projections, schedule), only after Rahul says the DSCR's is better.

## Delivered (04-12-2026): the proposal, for Rahul's word

https://claude.ai/artifact/6vx6NHJwbBbeKJ3kJbsxzw, source in `docs/design-reference/answer2/` (its readme rebuilds it). Two tabs: **the answer page**, live on the site's engine (seven cases under "Try a case"; every figure is the engine's, rule 12), and **the benchmark** (the sources quoted with their address, three of them pictured beside ours, the test, the vision, what was dropped).

The page is the borrower's four questions, each a heading that is the question and its answer:

1. **Can my business carry this loan?** "Yes." or "Not as asked." and one sentence with the most the business can carry against what was asked.
2. **Why? / Why not?** One sentence (the cash above or short of the lender's mark in the tightest year), then one picture: a column a year, the cash against what the loan takes, the lender's mark as a line, a red hatch only where it falls short, each year's figure under its column; then the lender's tests as rows of YES and NO.
3. **What would make it work?** (when short) Three ready fixes, each one line and one "Use this", with the way back right under the answer. **How much room is there?** (when it carries) the tightest year's break points as the heading over the borrower's own figures, each changed where it stands; a marigold underline means "yours to change" and nothing else.
4. **What do I hand the lender?** The statement itself as a sheet: rupees and full names on a desk and in print (A4 landscape), a short table on a phone, the seven assumptions as numbered notes, the three files.

Measured on a phone (390 px): 4.0 screens for the plain case against today's 5.1; short 4.5, seven years 4.1, a figure missing 1.2. Walked at 390 and 1440 px, light and dark: carries, falls short, cannot carry, seven years with sales typed, crores, thousands, a figure missing; a fix used and undone; a figure typed and cleared; print. Every text passes WCAG AA in both schemes (measured on the render, cases 0, 1, 3, 6).

**Dropped, and why** (nothing was moved behind a tap): the asked-against-carry bar (the headline sentence says both amounts); the tiles of ratios (now three rows of YES or NO); the paragraph that defines the ratio (said once, under the picture); the second chart and the separate bars of room (they repeated the year columns); "set this one aside and compare" (one "Use this" and one way back do the job); the month-by-month schedule on the page (it is in the files); the switch between rupees, lakh and crore; tapping a year to open it. The questions asked of the borrower are untouched.

**Research**: about forty pages opened and read in the three families; the quotes and their addresses are on the benchmark tab. No figure on the page comes from any of them. Not opened: the SEC's Plain English Handbook (`www.sec.gov` refused the request), the FT's repository on `github.com` (blocked here; its published page was read), two of Tufte's notebook pages (not found). Opened and nothing taken: Stripe, Mercury, Linear, pudding.cool, Our World in Data, the FT's Visual Vocabulary.

**getdesign.md, on Rahul's word** ("Research on getdesign.md as well"; he named it before, for the hero film, as a place of great designs): eleven of its files read (Wise, Stripe, Mercury, NerdWallet, Revolut, Coinbase, Mastercard, Wired, Al Jazeera, Apple, Claude). They are outsiders' write-ups of sites' looks, made for AI agents. Taken as principles the good ones share, never a look: one accent with one job, size not weight, flat paper with rules, one filled button in a group, figures in their own face. The page already held four; one changed: the three fixes are quiet buttons now, a single fix stays filled. Its form (each token one meaning, named parts, do's and don'ts with reasons) is how ANSWER2a should write the four blocks into `docs/DESIGN.md`. Quotes and addresses: the benchmark tab.

## The review (one, by a fresh agent, 04-12-2026)

Two MUSTs, both fixed and checked again at 390 and 1440 px:

1. The part-year note and the statement's footnote gave the first part year's count for both ("4 of 12 instalments each" when the last year has 8). Each year now says the engine's own count; "each" only when they are the same.
2. "What would it take? A profit ₹2,16,125 higher" read as what makes the loan work; the engine's figure brings the lowest year alone to the mark (`breakPoints`, `engine/lender.ts`). The sentence now says that. The same class, fixed with it: "What would change it?" is now "How much room is there?", said of the tightest year, with "The average over the loan has its own mark."; and "so its figure runs high" is gone (not true of every part year).

### Carried (SHOULDs and MINORs, for ANSWER2a)

- **The answer's own break point.** The engine gives the room in the lowest year only; the average test can give way sooner (own-money plan: the year holds to +1.03 points of interest, the answer turns at +0.13). A break point for the whole answer belongs in `engine/`, worked twice.
- **A cleared or unreadable box keeps the old answer** (the loan, interest, growth, the term): only the profit box clears properly. Rule 14: say what is needed and hold the answer back.
- **A wait not caused by profit points at nothing** ("The figure marked in red" with no box marked; a 40-year term asks for years the page cannot take).
- **Pass or fail and two-decimal ratios are settled in `page.js`**; the engine's own `ok` and `ratioText` should come through the glue (a row can read "1.25 | 1.25 | NO"). No input was found where the page's YES or NO went against the engine.
- **"Filled in for you" is typed in `page.js`,** not read from the engine's `assumedIn`: a company or a proprietor gets a tax line the page does not show; "no other term loans" is never said.
- **Year labels touch** under the columns from a 10-year term at 390 px, and from 15 years at 1440 px.
- **PDF, Excel and Word leave the page** for the live one in the same tab, and the case is lost; on a phone the statement is five columns in lakh, not "whole".
- Minor: "(0%)" and "(2%)" from rounding a share; lakh and crore worked by hand on a phone, so a row may not add ("3.99 | 1.07 | 2.93"); the mark and the gap are worked in `page.js` for position; focus drops to the page after "Use this" and "Go back to that", and nothing announces the new answer; a hyphen for minus in the statement; at 320 px the phone statement spills sideways; the benchmark carries Rahul's first name, fine for him alone.

## Rahul's word (UX-13, 04-12-2026)

"Yes it's better". "Vision is taking shape but far from done". "Merge". (D-UX-415.)

- **Merged**: #381, 04-12-2026: the proposal, its benchmark, the getdesign.md reading and this plan. The site is unchanged.
- **Carried**: the review's SHOULDs and MINORs above; the vision, which is not done.
- **For Rahul**: what is furthest from done in the vision (asked once, 04-12-2026); the rest below.

## For Rahul

- The vision and its test stay drafts at the top of `docs/DESIGN.md`, binding nothing until his yes. His word: "taking shape but far from done". What he finds furthest from done steers ANSWER2a's first step.
- The test's first half (a borrower says the answer back after one look) needs a real person; no walk here can stand in for it.
- If the SEC handbook matters to him: `www.sec.gov` needs allowing for this environment, or he can send the PDF.
- Lesson set aside, as in ANSWER1: figures change where they stand on the page, not in the sheet that rides the keyboard (`smooth-flow` item 7).

## ANSWER2a, built (04-12-2026): the DSCR's answer on the site, for Rahul's word

Rahul's answer to "what is furthest from done": "we need to go back to first principles and start building from there and if we are stuck somewhere or not getting what we expect we identify and address the limiting factors whether it's tech stack or our rules we have imposed on ourself or whatever it is." Read as: no further vision paper; derive the page from first principles, build it for real, and where something resists, name the limit and remove it.

**The first principles** (six lines, a draft for his word, at the top of `docs/DESIGN.md`): the reader came with a question; the answer follows from the facts, each beside the answer and changed where it stands; one truth, told once, by the one who knows; the form follows the kind of reading; the paper is the product, shown as it is; nothing before it is true, nothing assumed in silence.

**Built**, on `/dscr/`, Simple and Professional alike:
- One story object, `site/src/dscr/answer.ts` (`storyOf`): the four questions and their answers as data, every sentence from `STORY` in `words.ts`, every figure the engine's. Tested in `tests/dscr-answer.test.ts`; the "why" figure and the EMI are each worked a second time there.
- The four blocks as shared parts, `site/src/worked/answer/parts.tsx` (`Asked`, `Columns`, `Key`, `Facts`, `Tests`, `Paper`, `Pin`), listed with their one meaning in `docs/DESIGN.md` and as a row of `docs/twins.json`.
- **Can my business carry this loan?** Yes, Not as asked, No or Not yet, and one sentence. **Why?** One sentence from the engine's break point, a column a year, the lowest year's own rupees as the key, the EMI and the loan's interest, the lender's tests as rows from the engine's `ok`. **What would make it work?** (short) the ready plans, the most it carries, the shortest repayment. **How much room is there?** (carries). **What do I hand the lender?** The statement itself, open, as a sheet; what was filled in as its numbered notes, each with its reason; the three files, made on the page.
- A state the proposal missed: Professional with no benchmark set. The ratios are told ("How do the years stand?"), no verdict is.
- From the review's carried list: pass or fail and the ratios are the engine's; "filled in for you" is the engine's list; the files are made on the page; year labels do not touch (13 cases at 320, 390 and 1440 px, none touching, none spilling); a figure missing holds the answer back and names what is missing; after "Use this" the answer takes the focus and is said again.

**Dropped from the page, and why**: the year-by-year wheel and its bridge cards (the columns and the statement say it); the tiles of ratios (now the tests' rows); the month-by-month schedule (it is in the files); the folds over the working and the paper (the paper is open); rows that do not change in a plan's card; the sentence on what sets the largest loan (the tests' rows show which test fails).

**Limits met, and what was done**:
1. *The story was put together in the page, twice* (Simple and Professional each built their own sentences and tiles). Now one story object and one set of blocks; a mode differs in how it asks.
2. *The site check pinned the old markup*, and a part that is gone costs it 96 seconds with no word of where it stands. The checks that pinned layout were rewritten to what a reader must find (a figure, a year, a pass); `SITE_CHECK_LOG=1` now prints each finding as it happens. Three of its findings were real and were fixed on the page: the EMI and the loan's interest had gone out with the schedule; a filled-in line had lost its reason (Rahul's NEW4); "Pro forma" and "Projected" had lost their place over their years (FLOW1).
3. *The reading before the first edit*: `docs/MAP.md` is 3,312 lines and `docs/TWINS.md` 1,094; the session re-read about 170k tokens at each step and compacted four times. Not fixed here; named for Rahul.
4. *The tech stack*: not a limit for this page. Astro, Preact and the engine in the browser did all of it.
5. *Our own rule of measuring by length*: with the paper open the page is long on a phone (390 px: about 6,600 px when it carries, 7,200 when short; Professional 7,200 and 8,300 with its form; the live page's plain case is about 5.1 screens). Each filled-in line shows its reason, which is a fifth of that. Nothing is behind a tap. For Rahul's eye.

**Walked** at 390 and 1440 px, light and dark: carries, falls short, a loss, a figure missing, seven, ten and fifteen years, crores, thousands, no benchmark, half-filled; both modes.

## ANSWER2a, second pass (05-12-2026): the proposal as it is (UX-14)

Rahul, on the first preview: "What am I looking at? Across the desk? Or something new", then "I want it done the same way as in the screenshots or the artifact". The first pass had set the proposal's four questions in the site's older look and left the older blocks under them. This pass makes the Simple answer the proposal's page; same PR (#382).

**What the page is now** (Simple, 390 and 1440 px, light and dark): the proposal's inks and paper (`body:has([data-across])` in `site/src/global.css`), Figtree for words and Anek for figures; the answer as one sentence; the years with the lender's line and a key for the lowest year; the tests as YES and NO; the ways as a sentence each with one button (`Plans`, `Using`); your figures a row each on a marigold rule (`Rows`); the paper as one sheet with its shadow, a row a year on a phone (`Tall`, from `tallOf`), numbered notes, and the files as buttons inside the sheet, the PDF filled. The bank's harder tests and the loan taken other ways wait closed under the rows. The case cards, the "use the largest amount" button and the "next: the paper" button are gone from Simple. Professional keeps its form and takes the same inks and parts.

**Kept apart from the proposal, and why**
- ~~A figure is tapped, not typed on its row~~ Rahul, 05-12-2026: "raise it" (UX-15.1, D-UX-416). A plain figure or a pick is typed or picked on its row, eight at most, the proposal's count; the site check counts 8 on the Simple report. The rows whose question is more than a box (loans running, repaid over, drawn and repaid, the books) still open the one sheet. In light the rule is a darker marigold (#c08200), since a field's edge must stand 3:1; in dark it is the proposal's.
- "Lowest year" and "benchmark", Rahul's own earlier words, where the proposal says "tightest" and "lender's mark".
- The total column is headed "Total", as the files head it.
- Three more rows (working-capital interest, depreciation, loans running): they are the borrower's own answers.
- The names for the paper are fields above the buttons, inside the sheet.
- The side column on a desk does not stick: it can be taller than the screen.

**The check** follows the page: the plans' and "Now using" words, the sheet on a phone as a row a year, the closed fold opened by the stepping proxy (`scripts/stepped.mjs`), the paper on the page in place of the "next" button. The case card (`CaseCard`) is deleted; `docs/twins.json` points at `Rows`.

## Left

1. **ANSWER2c (S)**: what ANSWER2b left. A true minus sign in the ratio labels, the case card and the statement. In Professional on a phone, a blank gap of about 220 px between the form and the answer, and a gap under "Scenarios". In Professional on a desk the answer rides beside the form in a pane that scrolls inside itself; with the fuller "why", the tests sit under the pane's fold. Print, and "a fix used and taken back", walked again by eye.
2. Then the other tools' answers onto the same parts, one row each (estimate, project report, CMA, eligibility, projections, schedule), only after Rahul says the DSCR's is better.

## ANSWER2a, the end (05-12-2026, #382, on Rahul's "Merge when green")

- **Merged:** the DSCR's answer as "Across the desk" on the real page, in Simple and Professional, with every figure the engine's; a plain figure or a pick is typed or picked on its row, eight at most (UX-15.1, D-UX-416).
- **Carried:** ANSWER2b (Left, 1), then the other tools' answers (Left, 2).
- **For Rahul:** nothing waits on him. The six first principles in `docs/DESIGN.md` are still a draft, for his word whenever he reads them.

## ANSWER2b, the end (14-12-2026)

- **The break point of the whole answer** is the engine's (`answerBreaks` in `engine/lender.ts`): the same share cut off every year's profit, and the new loan's rate raised up to 20 points, each until a benchmark the answer meets gives way (the average, the average without a part year, the lowest year or cash). Each is read where it gives way and checked by `planCheck`, the closed form; withheld if the two part. In the worked case of `tests/answer-breaks.test.ts` the average gives way at a 6.01% fall, where the lowest year alone would stand 16.05%.
- **The room sentence** names the test that gives way: "The answer holds until profit falls 12.4% in every year, or interest rises 7.26 points; then the average without 2031-32 misses its benchmark." The lowest-year reach tiles stay on the papers and Professional.
- **The paper's chart** is columns like the page (`coverChart` in `site/src/doc/layout.ts`, `cover` in `site/src/doc/chart.ts`): cash an open box (dashed in a part year), due solid, the benchmark a line, the gap hatched red where tight; ratio, year and amounts under each column; past twelve years the columns wrap, so DSCR page 1 still fits.
- **Carried:** ANSWER2c (Left, 1).
