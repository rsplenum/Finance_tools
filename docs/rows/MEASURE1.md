# MEASURE1: room on purpose on every tool

Rahul's ask (ledger EL-26, D-UX-430; `docs/DESIGN.md`, "Room on purpose"): one measure for the page, its top bar and its foot; each part as wide as what it holds; no band, rule or bar across the page; one stated gutter between columns.

## What was built
- Every tool page (the project report, the estimate, the CMA, the projections, the schedule, the eligibility) is 77rem, as the home is: `data-measure` sets `--page-w` in `site/src/global.css`, so the top bar and the foot keep the page's width, and a wider screen gets two equal margins.
- The DSCR, the one tool with the rail of heads, is 84rem (`data-measure="railed"`): rail 11rem, step 38rem, case 22rem, two 3rem gutters (`site/src/worked/Desk.tsx`). Without a rail (the estimate, the CMA, the projections, the report's companion): step 40rem, side 24rem. Below the full measure the columns give way together and grow back to their widths, never past them (the review found them narrower at 1280 than at 1279; fixed).
- The case sentence (`.ans-case`) lost its band across the window: it is a sheet as wide as its column.
- Pictures: 1024, 1440 and 1920 px, the door, an example, the answer and Professional; before at 1440. Measured: the header, the page and the foot share one left edge and one width on every tool. The only part wider than 760 px with a fill or rule is the DSCR's verdict page at its 56rem.

## Carried
- The DSCR case's chip "Whole tenure in months, the holiday inside it" wraps inside its pill in the 22rem case: shorten its words.
- The projections' title wraps in the 40rem column.
- The estimate's verdict page splits its width 1:1 (`site/src/estimate/Worked.tsx`), so the answer's edge does not meet the desk's 40rem step edge.
- The report at 1024: "Worked example: fictional · Draft" wraps in its pill and "Your report" breaks in the 20rem companion.
- The schedule at 1440: the month card wraps as "Month 7 ·" over "instalment 1 of 78", the dot left hanging.
- The estimate's More options (40rem) meets neither of the verdict's columns on the Cost step; the CMA answer ends on three near right edges (928, 1056, 1240 px).
- At 390 the top bar and the foot start 4 px right of the tool (pl-5 against px-4).
- `.band-desk` in `global.css` (a 100vmax band) is used nowhere: remove it.

## End
- Merged: every tool on one measure (77rem; the DSCR 84rem with its rail), columns of fixed widths, no band across the window.
- Carried: the eight above (four of them the review's SHOULDs).
- For Rahul: look at 1440 and 1920 px on each tool and say whether it is better; done is his word.
