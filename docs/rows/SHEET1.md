# SHEET1: Rahul's business sheet

Brief: `docs/briefs/sheet/README.md` (Rahul's recording, 12-12-2026). Branched off INK1 (#500), the calm papers it builds on.

## What it is
- One model, `sheetOf` in `site/src/report/sheet.ts`, read three ways: the right panel beside the steps (`SheetRail.tsx`,
  `BusinessSheet.tsx`), the phone's sheet behind the bar under the site's bar, and the paper's At a glance (`sheetBlocks`,
  first in part 1 of the page paper and the download's glance part). Every figure is the engine's or the borrower's own,
  read back (`tests/sheet.test.ts`, rule 12).
- It writes itself part by part (heading, key figures, cost and means, operations, ratios, assumptions); the part the step in
  hand writes says so while questions are left; the panel says the step, the count left and the parts written.
- Key figures two to a line; cost and means as tables with the amount's column, bold only on the totals, footnote marks to
  the numbered assumptions; "Key ratios and returns" a label left and the figure right with its benchmark in brackets, a
  short one in red with one line under the list. On paper, when any falls short, the short ones stand first under one head
  ("Short of the benchmark") and the rest under another: the mark said once.
- The engine adds the term loan's share of the cost (`loanPct` in `engine/report.ts`), tested to sum with the promoters' to 100.
- `site/src/report/Review.tsx` (the old rail) is gone; the DSCR keeps `site/src/worked/Review.tsx`.

## Set aside (CLAUDE.md: say so in one line)
- The paper's part 1 no longer prints the benchmark tiles of D-DOC-31 under the proposal: the sheet's ratio table carries
  the figure and its benchmark, and the brief's part keeps the tiles. Rahul can overrule.
- The rail does not pin to the screen's height by `useFitsScreen`: the panel is a sticky box with its own scroll.

## Carried
- The four say-it-once failures came with INK1 (INK1b), not this row: the loan eligibility's "more", the estimate's
  flat-luxury, house-4bhk and house-g3. They keep this PR's CI red until INK1b lands.
- The DSCR's rail is still the older Review: carry the sheet to it if Rahul likes this one (a class, CLAUDE.md 23).

## For Rahul
- Does the sheet read as your recording's? Walk it at 390 and 1440 on the preview: blank, half-filled, the Meera Foods example.

Rahul, 11-12-2026: "remove this" (the panel's step line, count and dots). From 84rem, where the step bar names the steps on the left, the panel is the sheet alone (the count stays for a screen reader); from 1024 to 1343 px the step bar is hidden, so the dots stay there as the only way to the steps. Scripts that tap a step at 1440 use the step bar (`tapHead` in `scripts/stepped.mjs`).
