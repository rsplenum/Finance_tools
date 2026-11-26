# PAPER2: the project report's paper, from the tree

Rahul, 26-11-2026: "We had also [to] revamp the project report, PDF and other files."

## PAPER2a (this PR): the paper drawn from the report factory's tree

- `site/src/report/paper.ts` (new): `paperFromTree(composed, meta)` turns `composeReport`'s tree into the `Doc` the PDF, Excel and Word writers print. The cover, the brief, chapters 1 to 12 in the tree's order, Annex A (statements, ratios, repayment) and its continuation (the loan month by month, the rules used), Annex B, and the version line in every footer ("Report no. FS-2026-SNK-0001, version 1 · 27 November 2026").
- `site/src/report/document.ts`: `reportDoc` now prints that paper. The page's old paper stays as `pageDoc` for the home's sample and scene (HOME3's files point at it now; switching them is HOME3's call or the roll-up's).
- No figure is worked out in paper code. The test traces more than 500 figures in the example to the tree, the page, the typed facts or the data (`tests/report-paper.test.ts`), and checks the hand-worked first year (sales 79,20,000, debt service 4,58,936, cash 10,62,086, DSCR 2.31).
- Excel holds the engine's figures as numbers, no formula (D-DOC-21); a figure printed with "%" stays as the printed text.
- An empty or part-filled page downloads a Provisional draft: the cover says "Provisional: N still needed" and a box lists what is still needed, in plain words.

## Decisions for the roll-up (product shape; Rahul may overrule)

1. Story facts the page cannot ask yet (why here, why now, the market, how the owners respond to a bad year) go under "Still to be written by the owners" in the brief. They do not mark the paper Provisional: no figure waits on them.
2. The proposal (the loan asked, its terms) stays in the brief as pairs, under "The proposal, as asked".
3. The tree names the site ("Made using Arthaganit"). Older tests forbade it; the tree's spec wins.
4. The home sample and the scene stay on the old paper (`pageDoc`) until HOME3 or the roll-up moves them.

## For LIB1 (engine wording, not fixed here)

- The tree does not plural "piece": "2,500 piece a month". Fix in `engine/report-compose.ts`.

## Carry into HANDOFF

- PAPER2a merged: the report download is now the tree's paper. `scripts/site-check.mjs` reads the new contents, sheets and words.
- `docs/twins.json`: paper.ts is a copy place on the "still-needed" row.

## PAPER2b plan (size L, next session, new branch from main)

1. Ask on the page what the paper lists under "Still to be written": the owner's name for one-owner businesses (the slot `who`, which drops sentences when missing), why here, why now, the market, the response to a bad year. Count the fields against rule 17 first: these sit under "More options" or a story step, not on the default path.
2. Print the operating and market chapters (3, 4, 5) as drawn pages: the process as a flow, the timeline as a bar from the first draw to the first sale, the buyers as a table of how firm each is.
3. Annex B (machines, quotes, photographs) and Annex C (papers attached) as their own laid-out pages.
4. The report number and version from REC1 once it exists; until then the fixed specimen number.
5. Read every file back (pdf.js, read-excel-file, mammoth); page images only for layout.
