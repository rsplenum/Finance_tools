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

## Review (27-11-2026, at the row's effort)

Checked:

- **The box plant's figures, worked a second way** (`calc/box.mjs` in the review's scratch, from its typed inputs and the stated defaults only, each year's principal by the closed-form balance rather than month by month): EMI 63,848.50 on ₹34 lakh at 10.5% over 72 months; interest before the first sale 1,48,750 (five months), written off over five years at 29,750; working-capital limit 5,35,443 (75% of the first year's stock and debtors less creditors, below 20% of sales), its interest 56,222; depreciation 6,60,000 in the first year. DSCR by year 1.87, 2.27, 2.66, 2.51, 2.36, 2.20; lowest 1.87, over the loan 2.31. Every year's sales, profit before tax, cash available and debt service agree with the engine to the rupee.
- **The packs** (four): no digit in any printed word; every paper tied to a dated source; the unchecked ones (IS 2771, the state and city permissions) never print a threshold or a number, only "to be confirmed for this unit"; "usually" in each general sentence, never the borrower's fact. Rules 12, 13, 19 (the Udyam number is kept off the paper), 20 and 21 (no "architect" anywhere) hold. The box plant's prices sit inside its own sellers' bands.
- **The specimen page** at 390 and 1440 px: three businesses, no sideways scroll, the papers table and the usual risks read whole.

Found and fixed:

- **A pack's risk was taken as named by a word inside another word**: the matching looked for the bare letters, so "rain" was named by "training" or "drain", and "credit" by "accredited", and the pack's own risk dropped from Chapter 10 with nothing said. A word now counts only from the start of the borrower's word ("rains" names the rains; "training" does not). Test added; it fails on the old matching.
- **Bringing main in**: O3 added the same "own earnings" line to Chapter 6's money in and out; main's wording kept, LIB2's duplicate dropped, and `picture.money-in-out` stays at main's version. O3 also asks an expansion for its running loans, so the two expansion tests now answer "none".

Left (not wrong, for a later row):

- The papers table names each paper and why, but not the rule it rests on; the rule is in the pack's sources and in `docs/REPORT-LIBRARY.md`. A third column, "Rests on", would let a lender check it: PAPER2b or LIB3.
- The box plant's five-layer order (8,000 kg a month) is above the plan's first-year five-layer volume (60% of 10,000 kg): the plan reads low against its own order, which errs safe. A specimen with the plan meeting its orders would read better; left as typed.
