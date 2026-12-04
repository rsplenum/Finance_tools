# ANSWER1: the answer page as a statement, in every tool

Size M for the proposal (done), L in parts for the build. Effort high. Ledger UX-11 (Rahul, 04-12-2026, on the "Answer page demos" before and after). Design rule it stands on: `docs/DESIGN.md` UX1 (D-UX-408), the four blocks in order.

## Rahul's word (04-12-2026)

"There seems to be a lot of things left out to make it short, where is the creativity in that." Not a calculator, not the common minimum denominator; no repetition; no AI slop graphics; first principles of web design and of financial reports, addressing the limiting factors; "make one thing better breaks the other"; reusable, less load, fresh; "simple and functional and uncluttered".

He was right: the earlier proposal got short by putting 21 things behind taps across the seven tools and used a calculator's parts (a big figure, a pill, tiles, chips, cards).

## Delivered: the proposal, for Rahul's word

https://claude.ai/artifact/RNzNCH7E44hmukruNVjbXf, source in `docs/design-reference/answer1/` (its readme rebuilds it). Three tabs:

- **DSCR, live**: the site's own engine in the browser; every figure is the engine's (rule 12: the page shows no figure it worked out itself).
- **Estimate, same parts**: a drawing, today's figures for one case (repair, flat, Pune, 1,000 sq ft, 2 BHK, Basic).
- **The thinking**: why, the principles and the limit each answers, what is real and what is drawn.

## The design: five parts make every answer page

1. **The finding heading**: each heading is a sentence that says what its block found, in the engine's figures. The first is the verdict, said once; a slim bar repeats it only after it has scrolled away.
2. **The cover mark**, the only graphic: the box is what there is, ink is what is spoken for, white is room, a red hatch is what falls short, a tick is the benchmark. Flat for the answer, the two DSCR tests and each "what changes it"; stood up as the year by year's column heads; on the estimate for the range, the five levels and each section's share.
3. **The case sentence**: what was worked, as one sentence; its marigold-underlined figures are the inputs, worked again on leaving the box. Marigold means "yours to change" and nothing else; red means short.
4. **The chart-headed statement**: the bars are the table's column heads, so the chart and the table are one thing. An accountant's rules: one line above a total, two under the result. ₹ lakh and short row names on a phone, rupees and full names on a desktop. A year opens to its months in place. The seven assumptions are numbered notes, marked on the rows they change.
5. **The title block**: the paper, the one box on the page.

"What changes it" holds every fix in one place (borrow the most, repay sooner with a drag, the room in profit and rate, the bank's two tests, side by side), each a button beside its effect.

Measured on the DSCR, 390 px: today 9.0 screens; the earlier proposal 2.8 with 4 things behind taps; this 5.1 with 2 (a year's months; rupees on a phone). Walked at 390 and 1440 px, light and dark: carries, short (profit ₹3,00,000), cannot (profit 0), 7 years with sales typed, a year open, rupees on a phone.

## Open for Rahul

- Is it better? Done is his word (D-UX-307).
- One lesson set aside: figures change inside the sentence, not in the sheet that rides the keyboard (`smooth-flow` item 7). On a phone the keyboard covers the answer while typing; the answer shows on leaving the box.
- Dropped from this session for cost, same parts: the project report, CMA, eligibility, projections, schedule.

## Left, in order (each a part, on Rahul's yes)

1. **ANSWER1a (L)**: the five parts as shared parts in `site/src/worked/` (read `docs/TWINS.md` first: the verdict, the year chart, the assumed list and the download all have rows), then the DSCR's answer onto them, Simple and Professional, and the paper's chart to match (`doc/chart.ts`). Heading sentences come from the engine's words (`words.ts`), never a template in the page. Traps: a heading may only restate what the engine says (the first draft's "it holds until profit falls" claimed more than the tightest year's figure and was cut); `AG.work` takes about 135 ms, so work on leaving the box, never per key; a waiting case (a fact missing) shows only the heading and what is needed.
2. **ANSWER1b (M)**: the estimate onto the parts (levels and sections as cover rows; the rooms and items stay as today).
3. **ANSWER1c to 1g (M each)**: the project report, CMA, eligibility (its scatter chart was dropped by the earlier proposal: keep it or say why not), projections, schedule.
