# CMA4

The row: `docs/HANDOFF.md`. Written 27-11-2026 by the RATIOS session, from the orchestrator's brief; taken up 28-11-2026 by the CMA4 session (branch `cma4`).

**The CMA, deeper**: Excel import of audited statements; Tandon II and I beside the turnover method; a completeness meter on Forms I to VI; drawing power with the stock and debtor statement; bank-specific formats; finding where a balance sheet's gap most likely is, never plugging it (D-UX-46)

## The contract (brief-first)

Who: a borrower renewing or raising a cash-credit limit, or the accountant who prepares their CMA.
Inputs: none new on the default path (rule 17). The method is the engine's choice by the ₹5 crore line, never a question; the stock statement sits behind a closed card.
Outputs: the limit by every method a lender works, drawn side by side, with Form V's working on the page and in the PDF, Excel and Word copies; then the drawing power a stock statement gives; then where an unbalanced sheet's gap most likely lies.

Order, by value to a borrower renewing a limit; each ships whole before the next:

1. **Tandon II and I beside the turnover method.** Done in this PR.
2. **Drawing power** from the stock and debtor statement (`engine/drawing-power.ts`), under a closed card. Done in this PR.
3. **The gap finder**: where a balance sheet's gap most likely is (a head on the wrong side, a figure twice, a lakh slipped, two digits swapped, an instalment counted twice), each candidate verified by recomputing the sides, never plugging (D-UX-46). Done in this PR.
4. **Completeness meter** on Forms I to VI. Done in this PR.
5. **Excel import** of audited statements. Done in this PR.

## Built

**Step 1, the working-capital gap (Tandon), 28-11-2026.**
- Engine: `engine/cma.ts` `tandonOf` works each year ahead's gap (current assets less the current liabilities other than bank borrowing), the first method (margin 25% of the gap) and the second (25% of the current assets), each limit the lower of the gap less the margin and the gap less the net working capital, and what the margin is short by. `engine/cma-check.ts` works each again by the closed form; a disagreement withholds the CMA.
- Above the ₹5 crore line (on the need) the answer is the second method (`Cma.method`, `Cma.assessed`); below it, the turnover method as before. `Cma.limit` stays the turnover method's figure, so the plan, the projections and every earlier test read it unchanged.
- Rules in `engine/data/cma.json` `tandon`, marked `review` with the sources.
- Tests: `tests/cma-tandon.test.ts`: the public worked case (Mercury Company Limited, vskills.in: 26.25 M and 22.5 M) inside a fictional balanced sheet, the margin covered, a negative gap, case K and case N by hand; every figure worked again by a separate exact-fraction script.
- Page: Professional's Forms show "The limit, three ways" (each method's base, the margin you bring, the bank's part, short of the margin in marigold), and Form V's second table, the gap's two methods. Form I and the key figure name the method. Simple's reading above the line now gives the second method's limit (case N: ₹1,00,00,00,000) instead of a provisional turnover nil.
- Papers: Form V's second table on the PDF, Excel and Word copies; "How sure the rules are" names the gap's rule.

**Step 2, drawing power from the stock and debtor statement, 28-11-2026.**
- Engine: `engine/drawing-power.ts`: the stock paid for (stock less what is owed to suppliers for it, never below nothing) less its margin, plus the debtors under the bank's age less theirs, capped at the limit; the room left against what is drawn; creditors beyond the stock said with what they would cut if a lender took them off the debtors. `engine/drawing-power-check.ts` works it again by a separate route; a disagreement withholds it.
- Rules: `engine/data/cma.json` `drawingPower`, `illustrative`: the margins and the age are asked (from the sanction letter); 25% on stock and 25% to 40% on debtors are only the hints beside the boxes.
- Tests: `tests/drawing-power.test.ts`, both public pages' worked cases (terra-insight.com: ₹17,25,000, ₹18,40,000 drawn ₹1,15,000 over; dealplexus.com: ₹36.5 lakh, ₹6.5 lakh left with ₹30 lakh drawn) and the edges; `tests/cma-dp.test.ts` for the page's words. Every figure worked again by the exact-fraction script.
- Page: Professional's More options (now "promoters’ loans, collateral, drawing power"): six boxes, nothing shown before the five that matter; then "You may draw ₹X", the stock and debtors each drawn as a bar (owed to suppliers, the margin, what counts) and the limit's bar with what the statement does not support and the balance drawn. The default path's field count is unchanged (rule 17).

**Step 3, where a balance sheet's gap most likely is, 28-11-2026.**
- Engine: `engine/cma-gap.ts` `gapOf`: for a year whose sides differ, each single slip in one typed figure that would close the gap exactly: the instalments due within 12 months counted twice or left out of the term loans, the year's profit left out of the reserves or in them twice, a figure on the wrong side, a figure counted twice, a figure in the wrong unit (zeros, thousands, lakh, crore), two digits swapped, and last rounding. Each is verified by summing both sides again, by `engine/cma-check.ts`'s own lists of heads, with that slip undone, and dropped unless they then match. Nothing is ever applied: the figures stay as typed and the year stays unbalanced (D-UX-46).
- Rules: `engine/data/cma.json` `gap` (the powers of ten tried), our own choice, said so.
- Tests: `tests/cma-gap.test.ts` (each slip planted in a balanced year and found, a gap no slip explains, rounding only within its unit), `tests/cma-gap-view.test.ts` (the page's words).
- Page: under Form III in Professional, and under Simple's balance sheet, "Where the gap may be": each likely figure as a link that opens its box, then what to look for on the audited sheet (the whole gap, half of it, divisible by 9). It never changes a box.

**Step 4, the completeness meter, 28-11-2026.**
- `site/src/cma/meter.ts` `meterOf` counts, per year asked, each box of Form II and Form III as typed, pencilled (an estimate the page filled in), not understood or empty, and marks a year whose balance sheet does not balance or that the engine still questions; Form I is the limit you have today. Forms IV to VI are worked from these and say so. Counts only: no figure. `engine/cma.ts` `headOk` is now the one test of a head's figure, shared with `yearNeeds`.
- Page: in Professional, under the status while anything is still needed, in place of the chips: a bar a year per form, each segment to scale, a year's bar a link that opens its first box left (or the first box of a year that does not balance). Gone once Forms I to III are whole. Default path's field count unchanged (rule 17).
- Tests: `tests/cma-meter.test.ts` (empty, half, bad, the gap, the engine's own words, pencilled boxes, totals); the site check reads the meter at 390 px and follows a year to its box.

**Step 5, the audited statements from Excel, 28-11-2026.**
- `site/src/cma/xlsx-lines.ts` reads a CA's workbook (.xlsx) on the phone into the same numbered lines as a PDF: a sheet a page, a row a line, its cells left to right; a cell's value is what Excel stored (a formula's last result), a date written as its day so the year ends read. No library: the zip is opened with the browser's own DecompressionStream. Then the PDF's path unchanged: only the lines leave the phone, the AI points, `engine/read.ts` copies the digits and checks the printed totals, and nothing counts until ticked. An older .xls, or a workbook with a password, is asked to be saved as .xlsx.
- Page: the reader's button says "Read a statement (PDF or Excel)"; each figure shows its sheet and row ("sheet “Balance sheet”, row 6: Share capital 1 30 30").
- Tests: `tests/cma-xlsx.test.ts`: statement K made as Excel makes a workbook (`tests/fixtures/statement-k-xlsx.ts`: deflated, shared words, dates, formulas, a minus, inline words) read by ours and by read-excel-file, row for row the same; pointed to, it gives back case K's 50 figures with every check tying, as the PDF does. The site check reads it at 390 px.

## Where I stopped (paused by the orchestrator, 28-11-2026, about 05:45 UTC)

- Shipped and green on PR #302: step 1 (276f6d5) and step 2 (85a777e, its CI running).
- Pushed as work in progress, in the commit after 85a777e: steps 3 to 5. Each was tested in a copy before the pause: typecheck clean, its unit tests passing, twins at 0 violations. Their site-check walks are written, and this push's checks and CI run them for the first time on the branch.
- Not yet done:
  - screenshots of step 5 (a workbook read) at 390 and 1440 px, light and dark
  - a demo comment on #302 for steps 2 to 5 (preview: https://cma4.finance-tools-9if.pages.dev/cma/)
- **The site check fails on this push (pushed red, on the pause's word).** `npm run ship` stopped on these and committed nothing, so this commit was made by hand:
  1. The gap line reads "…inside the term loans.Go to it": the button follows the sentence with no space. Fix the space in `GapHints.tsx` or the check's pattern in `scripts/site-check.mjs`.
  2. The meter reads Form III "14 of 42" for case M, where the check wants "42 of 42". The check "the meter stays once Forms I to III are whole" fails after it. Either the meter counts the years left out, or the check fills too little: read `meter.ts` against case M.
  3. axe finds `label-content-name-mismatch` (serious) on `a[href$="#fld-cma-a1-sales"]` in the error state, at phone and desktop, light and dark: a link's accessible name does not hold its visible words (the meter's bar or a gap hint). Make the aria-label start with the visible text, or drop it.
  Rerun only what failed with `npm run ship -- --failed "<message>"`.
- Next, when woken:
  1. Fix the three above, then read this PR's CI and fix anything else red.
  2. Post the demo comment.
  3. Merge origin/main (TAX1b's change to `engine/cma-ahead.ts`, the filming lane) and run the checks.
  4. Wait for the full CI to go green, then up to 45 minutes for the orchestrator's review, and fix what it raises.
  5. Mark #302 ready and merge it with a merge commit.

## Open

- **Projections (PROJ1)** keep their headline on the turnover method (`site/src/projections/model.ts` `asCma`, `method: 'turnover'`), with the gap's tables carried through: another lane works on the projections now. Above ₹5 crore they should answer by the second method too, as the CMA does.
- Method III (the core current assets) is not worked.
- The gap finder shows on the forms and Simple's balance sheet, not on the read way (the books read from a file): there it would need the page and line of each figure.

## For Rahul

- **Two readings of the Tandon method to confirm** (they set the limit whenever the borrower brings more than the margin, or has term-loan instalments due):
  1. The limit is the lower of the gap less the margin and the gap less the net working capital, as the turnover method's Form V; some texts give only the gap less the margin (which would lend more to a borrower who brings more than the margin).
  2. Term-loan instalments due within 12 months count among the current liabilities other than bank borrowing, as in Form IV.
- **Bank-specific formats are skipped** (rules 19, 20): no bank's format is public that we may use, and none of your employer bank's. If you want one bank's layout, say which, and where its public format is.
- **Drawing power** (step 2), to confirm: (1) what is owed to suppliers for the stock comes off the stock before its margin, as both public pages work it; some lenders take it off the drawing power instead, which gives less (the page says so); (2) the margins and the debtors' age are asked from the sanction letter, never set: 25% on stock and 25% to 40% on debtors show only as hints, from public pages, never as any bank's norm.
