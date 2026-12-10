# CHECK2: the check page redesigned (UX-42.2)

Plan (REVIEW.md "The plan", on Rahul's answers of 10-12-2026): step 12 opens on the verdict, then the At a glance page itself (GLANCE1), Make it work (MEND1) and the downloads; the old blocks go or fold into those.

## What the lane chose

- **The verdict first**, as it was (the answer and the largest loan; beside the questions from 1024 px).
- **At a glance is the paper's own page**, the report's section 1 as the PDF prints it, set at reading size on the screen (`PaperPart` in `site/src/Paper.tsx`): the glance drawing fitted to the width it has, the tiles two across on a phone, a wide table scrolling in its own box (the keyboard reaches it). This answers GLANCE1's carried "on a phone the page is a thumbnail".
- **"Check your figures" is gone**: the data review beside the step (REVIEW1) already reads back every answer and assumption, changes it in place and marks what changed at the check. "These are right" stays by the downloads.
- **Folded into Fine-tune it yourself**, each a closed row saying what it adds: the benchmarks table (change any benchmark there), If things go worse (each case with its break point), Cases of your own. Fine-tune sits inside Make it work when the report misses, alone after the glance when it works.
- **Gone from the page**: the schedule (chapter 7 of the paper) and every ratio year by year (chapter 6, and the glance's returns table); the outline in the report panel (the glance is on the page now).
- **Say it once, in the shared tiles** (page and PDF, the DSCR too): more than three benchmarks short, "falls short" is said once in the key and each short tile keeps its mark.

Before and after: `docs/rows/check2/before/` and `docs/rows/check2/after/` (case R as typed, and with sales cut to 70 L; 390 px dark, 1440 px light).

## End

- **Merged** (#482): the check page as above; the one MUST from the review fixed (a cost in crores spilled past its glance tile and hid its last digit: each tile is now its own measure and the figure fits it; the site check measures every glance figure at 360 and 1440 px), and the years kept whole in the folded benchmark notes.
- **Carried** (review, SHOULD and MINOR):
  - "Scroll to find out ↓" in the verdict still points to `#benchmarks`, now in a closed fold of Fine-tune; point it at Make it work or drop it (Safari may not open the fold).
  - The glance says lowest DSCR 0.82 where Make it work says 0.81 (Make it work rounds down, `site/src/worked/Mend.tsx:13`; the paper rounds to the nearest): one rounding for both.
  - Heading order: Fine-tune is an h4 holding the h3 "The benchmark ratios" (CheckPage.tsx), and "Cases of your own" holds an h4 "Scenarios".
  - Dead code from the removed blocks: `.sum-*`, `#report[data-editing]`, `.check-outline*`, `#benchmarks[data-emphasis]` in `global.css`; `summaryOf` in `report/check.ts` (tests only); `emphasis`/`setEmphasis` on `Ratios`; `scripts/mend1-shots.mjs` still looks for `#try-it`.
  - Three counts on one screen before the confirm: the step pill "4 left", the answer "3 details for the cover page", the glance "4 still needed" (it counts cash running out).
  - A live table is named after its first column ("Ratio"), not its title.
  - In dark mode the glance's DSCR bars below the benchmark are solid dark blocks (rule 8: lines and light washes); on a phone the promoters' IRR sits alone on the tiles' second row; Fine-tune sits between "Plans that pass" and "Or one change alone" inside Make it work.
- **For Rahul**: open step 12 of the project report at 390 and 1440 and say whether the verdict, then the page itself, then Make it work reads better than the old blocks; the schedule and the ratios year by year now live only in the paper.
