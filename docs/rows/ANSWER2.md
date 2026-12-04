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
3. **What would make it work?** (when short) Three ready fixes, each one line and one "Use this", with the way back right under the answer. **What would change it?** (when it carries) the break points as the heading over the borrower's own figures, each changed where it stands; a marigold underline means "yours to change" and nothing else.
4. **What do I hand the lender?** The statement itself as a sheet: rupees and full names on a desk and in print (A4 landscape), a short table on a phone, the seven assumptions as numbered notes, the three files.

Measured on a phone (390 px): 3.9 screens for the plain case against today's 5.1; short 4.5, seven years 4.1, a figure missing 1.2. Walked at 390 and 1440 px, light and dark: carries, falls short, cannot carry, seven years with sales typed, crores, thousands, a figure missing; a fix used and undone; a figure typed and cleared; print. Every text passes WCAG AA in both schemes (measured on the render, cases 0, 1, 3, 6).

**Dropped, and why** (nothing was moved behind a tap): the asked-against-carry bar (the headline sentence says both amounts); the tiles of ratios (now three rows of YES or NO); the paragraph that defines the ratio (said once, under the picture); the second chart and the separate bars of room (they repeated the year columns); "set this one aside and compare" (one "Use this" and one way back do the job); the month-by-month schedule on the page (it is in the files); the switch between rupees, lakh and crore; tapping a year to open it. The questions asked of the borrower are untouched.

**Research**: about forty pages opened and read in the three families; the quotes and their addresses are on the benchmark tab. No figure on the page comes from any of them. Not opened: the SEC's Plain English Handbook (`www.sec.gov` refused the request), the FT's repository on `github.com` (blocked here; its published page was read), two of Tufte's notebook pages (not found). Opened and nothing taken: Stripe, Mercury, Linear, pudding.cool, Our World in Data, the FT's Visual Vocabulary.

**getdesign.md, on Rahul's word** ("Research on getdesign.md as well"; he named it before, for the hero film, as a place of great designs): eleven of its files read (Wise, Stripe, Mercury, NerdWallet, Revolut, Coinbase, Mastercard, Wired, Al Jazeera, Apple, Claude). They are outsiders' write-ups of sites' looks, made for AI agents. Taken as principles the good ones share, never a look: one accent with one job, size not weight, flat paper with rules, one filled button in a group, figures in their own face. The page already held four; one changed: the three fixes are quiet buttons now, a single fix stays filled. Its form (each token one meaning, named parts, do's and don'ts with reasons) is how ANSWER2a should write the four blocks into `docs/DESIGN.md`. Quotes and addresses: the benchmark tab.

## For Rahul

- Is it better? Done is his word (D-UX-307).
- The test and the vision are drafts: the vision's lines sit at the top of `docs/DESIGN.md`, marked as binding nothing until his yes.
- The test's first half (a borrower says the answer back after one look) needs a real person; no walk here can stand in for it.
- If the SEC handbook matters to him: `www.sec.gov` needs allowing for this environment, or he can send the PDF.
- Lesson set aside, as in ANSWER1: figures change where they stand on the page, not in the sheet that rides the keyboard (`smooth-flow` item 7).

## Left, on Rahul's yes

1. **ANSWER2a (L)**: the four question blocks as shared parts in `site/src/worked/` (read `docs/TWINS.md` first), the DSCR's answer onto them in Simple and Professional, the paper's chart to match (`doc/chart.ts`). The heading sentences come from the engine's words (`words.ts`), never a template in the page.
2. Then the other tools' answers, one row each.
