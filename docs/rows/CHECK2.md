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
