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
3. **The gap finder**: where a balance sheet's gap most likely is (a head on the wrong side, a figure twice, a lakh slipped, two digits swapped, an instalment counted twice), each candidate verified by recomputing the sides, never plugging (D-UX-46).
4. **Completeness meter** on Forms I to VI.
5. **Excel import** of audited statements.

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

## Open

- **Projections (PROJ1)** keep their headline on the turnover method (`site/src/projections/model.ts` `asCma`, `method: 'turnover'`), with the gap's tables carried through: another lane works on the projections now. Above ₹5 crore they should answer by the second method too, as the CMA does.
- Method III (the core current assets) is not worked.
- Steps 2 to 5 as above, as time allows.

## For Rahul

- **Two readings of the Tandon method to confirm** (they set the limit whenever the borrower brings more than the margin, or has term-loan instalments due):
  1. The limit is the lower of the gap less the margin and the gap less the net working capital, as the turnover method's Form V; some texts give only the gap less the margin (which would lend more to a borrower who brings more than the margin).
  2. Term-loan instalments due within 12 months count among the current liabilities other than bank borrowing, as in Form IV.
- **Bank-specific formats are skipped** (rules 19, 20): no bank's format is public that we may use, and none of your employer bank's. If you want one bank's layout, say which, and where its public format is.
- **Drawing power** (step 2), to confirm: (1) what is owed to suppliers for the stock comes off the stock before its margin, as both public pages work it; some lenders take it off the drawing power instead, which gives less (the page says so); (2) the margins and the debtors' age are asked from the sanction letter, never set: 25% on stock and 25% to 40% on debtors show only as hints, from public pages, never as any bank's norm.
