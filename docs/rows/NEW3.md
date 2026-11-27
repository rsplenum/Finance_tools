# NEW3: the CMA from the audited statement

Size L. Plan: docs/WORKED-PAGE.md §7 row 6, docs/PATTERNS.md. Built 26-11-2026.

## What the page does now

1. It opens empty (EMPTY1) on one question: **sales you expect next year**.
2. From that one fact comes a first limit by the turnover method: 25% of sales is needed, the borrower brings 5%, and the bank lends the rest. It is marked with what it leaves out: the working capital already in the books, which can only lower it (D-UX-358).
3. **Give us the audited statement**: the existing reader (`Read.tsx`) shows each figure with its page and line, and nothing counts until it is ticked. Or the borrower can type the figures under More options.
4. Once the latest audited year is whole and balances, the two years ahead fill in **pencil** from its own shape (`engine/cma-ahead.ts`). The reading becomes the whole CMA's limit for the projection year, with the pencil count, the lender's flags and "What we assumed". Only then is the limit today asked.
5. The forms, Forms I to VI, the plan and the files sit whole under the page's one More options. A typed figure is ink and is never overwritten. In the grid, pencil cells are italic and muted (`data-pencil`).

Every figure comes from the engine. `tests/cma-ahead.test.ts` checks them against two cases:
- the public turnover-method example: ₹100 L of sales gives ₹20 L;
- fictional case M, worked by hand in its comment, with a funds-flow second route for cash.

At ₹121 L, case M's own working capital (₹37.445 L) covers the need (₹30.25 L), so there is no limit. The first figure (₹24.2 L) said it left this out.

## Rahul's one question (asked at the start, recommendation first)

**Confirm the statement year by year in one tap, or figure by figure?** Recommended: **one tap per year**, offered only when all eight of the year's checks tie (as `Read.tsx` does now). Each figure still shows its page and line and can be unticked. Built that way. Say if you want every figure ticked by hand.

## Decision lines for the roll-up (docs/DECISIONS.md)

- **NEW3, rule 14:** `engine/data/cma.json` `ahead` is a third home for stated assumptions, beside `defaults.json` and `architect.json`. It holds the projection's shape (shares of sales, held days, depreciation rate, interest on opening balances, tax and drawings shares, bank borrowing held, cash balancing). Each is shown on the page with its reason, in pencil, and overwritten by any typed figure. CLAUDE.md rule 14 should name it when the roll-up is written.
- **NEW3, question ceiling (rule 17):** the CMA's default path goes from 127 fields to 2: the sales next year, and the limit today once the books are in. The 127 move under the page's one More options. This lowers the count, so it needs no raise from Rahul.
- **NEW3, money:** the first limit is the Nayak turnover method, from sales alone: max(0, 20% of sales), marked as leaving out the books' working capital. Above ₹5 crore of limit it gives the figure as the turnover method's, never as what a bank may lend, and says lenders use the gap method there (review, 27-11-2026).

## Assumed, say if wrong

- **The years ahead grow in even yearly steps** (two when the latest audited year is the last one), from the latest audited year to the sales typed. With no sales typed, the audited growth rate carries on, which needs two audited years.
- **No new fixed assets.** Bank borrowing for working capital is held. Cash balances the sheet, and if cash would go negative, the bank borrowing rises instead, as shown.
- **The limit by the books is the projection year's** (Form V), as the forms already said.

## Review at the row's effort (27-11-2026)

**Checked.** Every figure was computed a second time outside the engine:
- The public turnover example (₹100 L of sales gives ₹20 L), and ₹30 Cr of sales, which gives ₹6 Cr.
- Case M, re-worked in Python and matched to the rupee: estimate cash ₹20,98,333, projection cash ₹25,62,167, NWC ₹37.445 L, no limit.
- A new loss-year case, by hand and in Python.
- A books case above ₹5 crore: case M with a thin net worth, ×30. The engine gives ₹6,84,15,000; by hand 907.5 − 223.35 = 684.15 L.

Rules 12, 13, 14, 17 (2 fields, counted by the site check), 19, 20 and 21 hold. Walked at 390 and 1440 px, extreme inputs first: no sideways scroll, no console errors.

**Found and fixed:**
1. **Odd sales.** The sales box said nothing for −5 or 0, and gave a limit of about ₹2×10¹⁹ for twenty 9s. It now says "more than 0" or "more than this page takes" (the DSCR's 10¹¹ bound), and no reading or pencil rests on such a figure. The limit-today box now says back a negative too.
2. **Above ₹5 crore.** The reading said "A bank may lend about ₹6,00,00,000" where the turnover method is not the lender's. Both readings, the first and the books', now say "By the turnover method …, but above ₹5 crore lenders work the limit out by the working-capital gap instead". They sit in the waiting state, with a line that the page works out the turnover method only.
3. **A year of loss.** After one, the years ahead put no tax and held the drawings in rupees, and nothing said so. The stated assumption (`cma.json` `ahead.tax`, now dated 27-11-2026) says it, and a test covers it.
4. **The pencil note.** It pointed to "For professionals", a label the page does not have, and to a ✎ the grid does not draw. It now says "grey and in italics under More options".
5. **The paper.** It did not say how the years ahead were made. While any pencil remains, its Ratios part now lists the eight rules under "The years ahead, carried from the latest audited year until changed". This is one argument added in `document.ts`, outside the row's own files, because the row's pencil causes it.
6. **The sales rule's words.** They said "two even steps", but with a later audited year missing there are three. They now say "even yearly steps".
7. **A typed cell lost to the pencil.** Found in CI after main came in: case M missed 3 levels, not 5. The cause: the page wrote the pencil back with the state of its last render (`setS(placed.s)`). A cell committed between that render and the write was replaced, and its figure came back in pencil: 70 L typed came back as 90,00,000. A Tab straight after the sales ahead is enough. The books and the pencil are now one state, and the write is worked again from the state as it lands (`cma/Front.tsx`). A site check step types two cells inside that window. It fails on the old code and passes now. Searched as a class: no other effect writes derived figures into the borrower's own state.

**Noted, not changed:**
- The term-loan rate is the latest audited interest over the *closing* loan, applied to each year's *opening* loan. With a falling loan this overstates interest a little, which is the cautious side.
- The nil-limit reading ("cannot") is unstyled, and "What we assumed" is long and fully open. Both are taste, for Rahul.
- The `cma-inside` kept key goes unused when the front lifts the state. It is harmless.

## Left

- **Reconciled with EMPTY1** (27-11-2026, review session): main merged in; case K's site check now opens the forms after its draft (`openMore`), and the full site check runs clean (0 violations, 0 design findings).
- **The page's sticky answer bar** belongs to the forms and is now hidden until More options opens. A front-level bar may be wanted (HOME3/EMPTY1 lanes).
- **The pencil mark** in the grid is italic and muted with a title. A ✎ glyph in the cell would be clearer.
- **Pro forma with the new loan** is still open (loan-cash-model table).
