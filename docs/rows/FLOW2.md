# FLOW2 (open, 08-12-2026): the DSCR in four stages, the rail on the left, Your case before the answer

Rahul, ledger UX-31 and UX-33; D-UX-424, D-UX-426. Size L, effort high, Opus. Skills: show-dont-tell, smooth-flow,
loan-cash-model, lender-documents. The DSCR first; FLOW3 carries it to the other tools once Rahul says it is better.

## The journey Rahul described

1. **Collect**: only the facts that change the answer, most important first; each answer decides what comes next and
   what can be assumed (`site/src/dscr/choices.ts`). What can be assumed is not asked; it is listed in Your case.
2. **Organise**: Your case, a stop of its own before the answer (below).
3. **Work out**: the engine only, from the case; the answer, the room and what moves it; Try a change with its explainer.
4. **Report**: part one the case in the same tables; part two the findings (the verdict, the working, the stresses,
   what we assumed).

## The desk from 1024 px (amends POL5's 7 and 5)

```
Question's stop          rail | questions          | the case so far (Shape)
                          2   |         6          |          4

Your case / The answer   rail | the stop, one measure (56rem), no side
                          2   |                   10
```

- The rail (`worked/Rail.tsx`) runs down the left, sticky, each head's whole name and what is left under it; Your case
  and The answer at its foot. Below 1024 px it stays across the top as now; nothing on a phone moves.
- Fixed proportions, never dragged (Rahul asked "adjustable, is it advisable?"; the advice "proportional yes,
  draggable no" was agreed). At most one button hides the side.
- `Desk` in `worked/Desk.tsx` takes the rail as a column of its own; every tool on the desk (the report, the
  projections, the estimate, the CMA, the eligibility) keeps working on it, even before FLOW3 gives them Your case.

## Your case

- One section a head (who borrows, the business, loans running now, the new loan, the lender's level), in the order
  of the rail.
- Ruled tables: a heavy ink rule opens each section and sits over a total; a hairline between rows; labels left,
  figures right on their decimal, the unit once in the head (`IN_RUPEES`, `site/src/money.ts`); totals from
  `castWithTotal` (`engine/cast.ts`), never added on the page.
- Each row says whose it is: **Yours**, **Assumed** (its reason in one short line, `AssumedList`'s words, from
  `engine/data/defaults.json`) or **Needed** (a chip to its box). A count heads the stop: "31 figures: 24 yours,
  7 assumed, 0 needed".
- Any figure, an assumed one too, changes in place through the one sheet (`worked/Sheet.tsx`); never a jump back to its
  question. An assumed figure changed turns Yours, with Put it back.
- A table holding several years (the past years, the loans running) is a table with a column a year on a desktop and a
  card a year below 640 px, as the CMA's forms (`FormCards`).
- Print: an A4 print sheet for this stop alone, the rail, the bar and the buttons hidden, each section kept whole across
  a page break.
- Next from the last head lands on Your case; its button "See the answer". Nothing is blocked: the rail and the side's
  button still reach the answer.

## The papers

- The DSCR's PDF, Word and Excel open with the case in the same tables (one source for page and paper, as `scheduleChart`
  is), then the findings. Read `lender-documents` before touching `site/src/doc/` or `site/src/dscr/document.ts`.

## Checks

- The site check: the rail is a column at 1440 and a row at 390; Your case lists every field the form holds (none
  missing, none twice), each marked Yours, Assumed or Needed; its count agrees with the rows; a change in place reaches
  the answer and the paper; the question count on the default path is unchanged (rule 17).
- Walk at 390 and 1440, light and dark: typical, extreme (several loans, a loss year, crores and thousands) and
  half-filled; print Your case to PDF and look at it.

---

# Earlier FLOW2 (04-12-2026, done): one flow in every tool, and a robot that walks it


Rahul's review of 04-12-2026 after using the live site (ledger: `docs/REVIEW-LEDGER.md`, UX-9, seven points). Size L,
effort high. Branch `claude/subs6-row-execution-sbv8w8`.

## What was wrong, and why it kept coming back

The parts were shared (`Ask`, `ModeSwitch`, `Downloads`, `Folded`), but **where and when each one shows was decided by
each tool's own page** (`dscr/Worked.tsx`, `report/Report.tsx`, `estimate/Worked.tsx`, `cma/Front.tsx`). The twins map
lists parts, never the page frames that place them, and no check landed on a screen as a reader does and held it
against the other tools. So UX-2.1's switch reached Professional's frames and never Simple's question screens (they
replace the frame), the DSCR's Professional showed "Get the report" and "What we filled in" before any answer while the
report's did not, and each fix stopped at the tool it was made in.

## What is built

1. **The flow's rules, said once**: `site/src/worked/Flow.tsx` (the places, `may`, `FlowMark`) and `docs/DESIGN.md`,
   "The flow's rules". Every tool's page says where it stands and asks what it may show.
2. **The switch on every screen past the first, both ways, in all four tools**; it always does something and keeps the
   answers (D-UX-414): to Simple, the first open question (none open: the answer); to Professional,
   the form at its top. The project report's switch to Simple was a no-op to the eye; it now asks what is open.
3. **Nothing early in the DSCR's Professional**: no "Get the report", no "What we filled in", no "How it adds up" until
   the figures stand; "See what is left" and "once the figures are in" in their place.
4. **Every screen lands at its top**: the DSCR's Professional landed 156 px down (84 on a phone) with its title and
   switch under the top bar; the DSCR's answer and the estimate's Professional (opened from Simple's answer) the same.
5. **The journeys**: `npm run journeys` (`scripts/journeys.mjs`), 208 seeded journeys (4 tools, 2 ways, 2 widths, 13
   each; plain, extreme and messy answers), every screen held against the rules. A finding names the journey to run again.

## What the journeys found (04-12-2026, 208 journeys, about 5,500 screens)

Each was met by the robot, not by Rahul, and is fixed in this row:

- The DSCR's Simple questions had lost their switch (my own slip while moving it): met 125 times in the first round.
- The estimate's Professional, opened from Simple's answer, landed 171 px down with the focus in the result.
- The DSCR's answer arrived with the switch 69 px above the window.
- The DSCR's switch to Simple did nothing on a question opened from the form.
- **The estimate froze the page** on an area of 99,99,99,99,999 sq ft: the plan laid out some hundred million windows.
  An area past 10,00,000 is now asked again ("That is far larger than a home. Check the area."), in both ways.
- On a 375 × 667 phone the new switch row pushed Next under the keyboard; there it sits under Next.

Three were the robot's own blind spots, fixed in the robot: a sample is not the reader's report; a full-screen view
(the plan) covers the switch; a card's own red line counts as the page saying why.

Seen in a picture and left open: after "Later" on some questions, the DSCR says "2 questions left" beside "5 still to
fill". The count of screens and the count of facts should be one.

## Left for later

- **One page shell** every tool stands on (the title row, the switch, the nav, the answer bar), so the frame is one
  part and the place is not computed four times. Today the contract is shared and the frames are four.
- **The journeys in CI**: they take a few minutes; a short round (`n=2`) in `npm run verify`, the full round nightly (about 10 minutes here).
- **The eligibility and the loan pages** take a place in the flow (`FlowMark`) and join the journeys.
- **More rules for the robot**, as Rahul's reviews name them (each note becomes a rule here, so it is met by machine
  the next time): focus after each step, the keyboard on a 375 × 667 phone, light and dark, the papers.
