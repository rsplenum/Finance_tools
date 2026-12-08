# CRAFT2: the craft on every tool

Row CRAFT2 (`docs/TODO.md`), ledger EL-29, D-UX-431, `docs/DESIGN.md` "Craft". CRAFT1 drew the eligibility's answer with
it; this row carries the same system to the eligibility's steps and Professional sheet, the DSCR, the project report, the
estimate, the CMA, the projections and the schedule.

## What changed

- **Panels white with a hairline, one frame deep.** Every grey box on a tool page is now a white card with a hairline
  (`rounded-card border border-line bg-field`): the DSCR's cards and loan choices, the report's companion and its
  "Your report" panel, the estimate's cards, the CMA's front, the projections, the schedule's month reading, the
  eligibility's sheet, year by year, scenarios and the ways to repay. The shared radio card (`Choice` in
  `site/src/fields.tsx`) is a hairline card whose chosen one is drawn in ink. The answer sheet casts no smudge any more:
  on a tool page its shadow is a hairline and a whisper (`--shadow-sheet`), and a sheet that casts none still shows its
  hairline edge (`[data-tool] .paper`).
- **No box in a box.** "More options" (`MORE`) is a row between two hairlines, so it sits inside a panel one frame
  deep. Status notes (the plan is used, what was pending, the flags) are a rule at the left, with no fill.
- **Block titles 20 on 28** (`text-sub`) on every block heading of the seven tools; step heads stay 24 on 32
  (`text-title`), between the page title (32 to 36) and the block titles.
- **The spacing scale** (4, 8, 12, 16, 24, 32, 40, 64): 57 off-scale gaps moved to it (20 to 24, 28 to 32, 36 to 32,
  48 to 40, 56 to 64).
- **Cards** 12 px corners (`--radius-card`), 16 by 12 inside.

## Set aside, in one line each

- Notes keep a line-height of 1.5, not Craft's 14 on 20: WCAG 1.4.8 and RC1 ask 1.5 for running text.
- Step titles keep 24 on 32: they sit between the page title and the block titles, and 20 would make a step and a block
  one size.

## Left for a row of its own (CUT1)

"Each answer cut to what no other block says" is done on the eligibility (CRAFT1). On the other tools it moves figures
the tests hold, so it is its own row. Seen in the pictures: the CMA says its limit and today's limit in the answer and
again in the check panel under it, and "All questions answered" twice; the report and the projections repeat the
limit or the loan in their rail and their check.

## Pictures for Rahul

Before on the left, after on the right, each tool's answer: `docs/rows/craft2/<tool>-390-dark.jpg`,
`<tool>-1440-light.jpg`, `<tool>-1440-dark.jpg` (the top of the page; whole pages with
`node scripts/craft-shots.mjs <dir> <tag>`).

## Checked

`npm run typecheck`; `npx vitest related` on every changed file with `tests/rahul-repeats.test.ts`,
`tests/verdict.test.ts` and `tests/keypad.test.ts` (288 passed); `npm run rahul-walk` (nothing found).
