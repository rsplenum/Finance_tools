# LIB2: the first trade packs and the descriptive chapters (26-11-2026)

The row: `docs/REPORT-REVIEW.md` §6 row 4, `docs/WORKED-PAGE.md` §7 row 4c. Rahul opens `/project-report/specimen/` on the preview: the snacks report and the box plant's side by side (the second trade), with the laundry.

## Done

- **Trade packs** `engine/data/report/trades/*.json`, read by `engine/report-trades.ts`: roasted snacks and small food processing (the example's trade), corrugated boxes and ready-made garments (the two more manufacturing trades), and the laundry (its pack moved out of the specimen's file). Each, dated with a review date: the process, the trade (Chapter 2), how such units usually run (Chapter 4), how buyers buy (Chapter 3) and pay (Chapter 3, new), the papers it needs before it sells with the rule each rests on (Chapter 4, new table), and the risks such units usually watch (Chapter 10, new: only those the borrower's own risks do not name, matched by the pack's words).
- **Variants** (D-DOC-25): the trade and buyers' words have a new-unit and an expansion variant, chosen by `salesBy: 'expansion'` (new condition `expansion`); a service pack reads "service" where a unit reads "unit". Chosen by the project, never at random.
- **The second trade beside the first**: a fictional box plant (`boxes` in `site/src/report/specimen.ts` and `specimen-stories.json`): two partners, two written orders, reads comfortable (lowest 1.87, average 2.31). Its first year's sales worked by hand in the test.
- **Fixed on the way**: Chapter 6's money-in-out threw for an expansion: the interest an expansion pays from its own earnings was missing from the funds. Now its own line ("The business's own earnings"), `picture.money-in-out` v2.
- **Checks**: no figure in any pack's words (the compiler throws too); each variant names a real condition; every paper names a dated source; every chapter piece of the pack is used on all three specimens; risks shown only when not named; the expansion variant chosen; no pack, no pack words. `npm run rules-doc` lists the packs in `docs/REPORT-LIBRARY.md`.

## Assumed (said in the PR)

- The prose is drafted by AI at build time (this session) and read and fixed in the files, as D-DOC-25 says; Rahul reads it in `docs/REPORT-LIBRARY.md` or on the preview.
- Rules each paper rests on: checked at their source by the fetcher: the FSS Act s.31, the labelling rules (2020) and Schedule 4 (2011) on fssai.gov.in, Udyam on its site; BIS gave no page for IS 2771, so that paper stays "to check"; `checked` in each source says which. State and city permissions (factory, pollution, fire, trade licence) differ by place: the pack says "to be confirmed with the offices for this unit", never a threshold.
- No figure from the web: the packs hold no digit at all; the box plant's figures are fictional inputs, worked by the engine.

## Left

- A pack for each further trade (LIB3 onward, by the logged gaps).
- The page's step to choose the trade (the report page has no trade question yet; the specimen names its pack): with WRITE1 or NEW2's next pass, inside the question ceiling (rule 17): the brief reader can infer the trade from "what the business does".
- The packs' "usual" words reviewed by someone in each trade.
