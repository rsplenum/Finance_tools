# CMA3: the ₹5-crore line on what the business needs, not only on the limit

Size S, high effort (it changes when a money warning shows: think fully; no figure changes). Branch `cma3` from `cma3-plan`, which holds only this plan. From CMA2's "For Rahul", point 3 (`docs/rows/CMA2.md`). Rahul asked for this row on 27-11-2026.

## The gap

By the turnover method (`engine/data/cma.json`, `turnover`), the business needs 25% of its sales as working capital. The borrower brings at least 5%. The bank limit is `max(0, min(need − 5% margin, need − net working capital))` (`turnoverOf`, `engine/cma.ts`). The method is meant for limits up to ₹5 crore (`turnover.maxLimit`, 5,00,00,000). Above that line, a lender works the limit out by the working-capital gap (the second method).

Today the warning tests **the limit** only:

- `engine/cma.ts` `flagsOf`: the `ceiling` flag shows when `limit > maxLimit`.
- `site/src/cma/Front.tsx` `Report`: `above = last.n > maxLimit`, which picks `readingAbove` and the `cma-above` line.
- `engine/cma-ahead.ts` `firstLimit`: `aboveMethod = limit > maxLimit`. This is the first figure, worked from the sales alone.

A big business with its own large working capital gets a limit that is small or nil. Its need, though, is far above ₹5 crore. CMA2's walk found that at about ₹560 crore of sales the reading said "the turnover method leaves no bank limit" (`readingNil`) and gave no warning. No lender would size that business by the turnover method. The reading reads as final when it is not.

The first-figure path has the same gap on a smaller scale. There the limit is 20% of sales, so the warning starts at ₹25 crore of sales, but the need passes ₹5 crore at ₹20 crore of sales.

## The deliverable

The warning shows whenever **the need (25% of sales) is above ₹5 crore**. The need is never below the limit, so this test covers today's case too. Where it applies:

1. **Engine.** `flagsOf` tests the need of the last year ahead (`Turnover.need`). `firstLimit` tests `need`. The flag text says which was over the line and says it plainly, for example: "This business needs more than ₹5 crore of working capital, so lenders work its limit out by the working-capital gap, not the turnover method". Get the words from the writer, short.
2. **The reading** (`Front.tsx`, Simple and Professional). When the need is above the line, the reading is provisional (`state="wait"`), never "cannot" or "carries". The words cover a nil limit too ("By the turnover method no bank limit for 2027-28, but …"). `cma-above` shows on all three: the nil limit, the limit under ₹5 crore and the limit over ₹5 crore.
3. **The papers.** The PDF, Excel and Word copies carry the engine's flags. Check that the new text shows on each (`site/src/cma/document.ts`, `lender-documents` skill).
4. **The rules page.** In `scripts/rules-doc.mjs`, line ~100, "flagged above ₹5 crore" becomes "flagged when the need is above ₹5 crore". Regenerate the rules page.
5. **The data file (rule 13).** Keep the one value, `maxLimit`. Add a line to `turnover.source` or `status`, dated, giving the reason for testing the need: the method is for fund-based limits up to ₹5 crore, and a business that needs more than that is assessed by the gap whatever its own funds cover. Record that choice on money in `docs/DECISIONS.md`.

## Tests (rule 15: Rahul-style fictional cases, each figure worked a second way by hand)

- **Nil limit, big need.** Use a fictional case with sales of ₹560 crore (rebuild it from CMA2's ₹500 crore walk, raising the sales) and net working capital ≥ the need: limit 0, the flag present, the reading provisional. Work the need (₹140 crore) and the nil limit out by hand.
- **Limit under the line, need over it.** First figure from sales of ₹22 crore: need ₹5.5 crore, margin ₹1.1 crore, limit ₹4.4 crore. `aboveMethod` (or its new name) is true. Today it is false.
- **At the line.** First figure from sales of ₹20 crore: need exactly ₹5 crore, so no flag ("above" is strict). At ₹20,00,00,004 of sales the flag shows (need ₹5,00,00,001).
- **No change below.** The worked examples (`site/src/cma/home-case.ts`, `tests/cma*.test.ts`) keep every figure and flag as today.
- **Site check.** Next to NEW3's `cma-above` test (`scripts/site-check.mjs` ~2533), add a walk of the nil-limit big business that expects `cma-above`.

## Traps

- Not one figure changes. Only when the warning shows and the reading's state change. If a test's figure moves, stop: that is a bug.
- `firstLimit`'s field `aboveMethod` is used in `Front.tsx` and `tests/cma-ahead.test.ts`. Rename it in one commit with every use (`docs/MAP.md`, `cma.json` `turnover` row).
- The reading's "no bank limit" words (`readingNil`) stay for small businesses whose own funds cover the need. Only above the line do they become provisional.
- Walk 390 and 1440 px, light and dark, with the extreme case first (₹560 crore, nil limit), then ₹22 crore, then a typical case. Screenshots go on the PR.

## For Rahul

Nothing new to decide. He asked for the test on the need (27-11-2026). If a lender's own policy draws the line elsewhere, it goes in the data file, marked unverified (rule 13).

## Done (CMA3 session, 27-11-2026)

- **Engine.** `Cma.aboveLine` and `FirstLimit.aboveLine` (was `aboveMethod`, renamed with every use): the need (25% of sales) above `turnover.maxLimit`, strict. The `ceiling` flag now tests the need and names it: "This business needs ₹… of working capital, more than ₹5 crore, so lenders work its limit out by the working-capital gap (the second method), not the turnover method" (`aboveLineText`, `engine/cma.ts`). Not one figure moves: every earlier test passes unchanged.
- **The reading.** The page takes the engine's answer (`CmaView.aboveNeed`), never tests a figure itself. Above the line the reading is provisional (`wait`) on all three: a nil limit ("By the turnover method no bank limit for 2027-28, but the business needs ₹1,40,00,00,000, over ₹5 crore, so …"), a limit under ₹5 crore and one over it. `readingNil` stays for small businesses. Words from the writer agent.
- **Papers.** The flag reaches the "To look at" box of the PDF, Excel and Word copies (`tests/cma-document.test.ts`, case N, each copy read back).
- **Rules.** `cma.json` `turnover.source` dated with the reason; `scripts/rules-doc.mjs` "flagged when the need is above ₹5 crore"; `docs/RULES.md` regenerated.
- **Tests, each worked by hand.** ₹22 crore of sales: need 5.5 Cr, margin 1.1 Cr, limit 4.4 Cr (and 20% × 22 = 4.4), warning on (was off). ₹20 crore: need exactly 5 Cr, no warning; ₹20,00,00,004: need ₹5,00,00,001, warning. Case N (case M's audited year × 500, ₹500 crore of sales, ₹560 crore expected): need 140 Cr, margin 28 Cr, NWC 181.62777 Cr worked separately in Python on the stated rules (the same route reproduces case M's 37.445 L), limit max(0, min(112, −41.63)) = 0, warning on. Case M (need ₹30.25 lakh), case K (need ₹1.3 crore) and the home example stay silent.
- **Site check.** Case N walked in dark mode, expecting the provisional reading and `cma-above`; case M expects no `cma-above`.

## Decisions for the roll-up

For `docs/DECISIONS.md`, word for word:

> D-POL-26 (27-11-2026, Rahul via CMA3): The turnover method's ₹5 crore line is tested on the need (25% of the projected turnover), not on the limit. When the need is above ₹5 crore the CMA's reading is provisional and says lenders work the limit out by the working-capital gap, whatever the limit, nil included. No figure changes; only when the warning shows (`engine/data/cma.json`, `turnover`).

## For Rahul

Nothing new to decide. If a lender's own policy draws the line elsewhere, it goes in the data file, marked unverified (rule 13).
