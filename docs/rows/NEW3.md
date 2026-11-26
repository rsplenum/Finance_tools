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
- **NEW3, money:** the first limit is the Nayak turnover method, from sales alone: max(0, 20% of sales), marked as leaving out the books' working capital. Above ₹5 crore of limit it says lenders use the gap method.

## Assumed, say if wrong

- **The years ahead are two even steps** of growth, from the latest audited year to the sales typed. With no sales typed, the audited growth rate carries on, which needs two audited years.
- **No new fixed assets.** Bank borrowing for working capital is held. Cash balances the sheet, and if cash would go negative, the bank borrowing rises instead, as shown.
- **The limit by the books is the projection year's** (Form V), as the forms already said.

## Left

- **Reconcile with EMPTY1** when its PR merges. `Cma.tsx` changes slightly: it takes the lifted state and an `inside` mode, and the reader and its link are hidden inside. `Read.tsx` gains a `title` prop. `fields.tsx` changes `MoreOptions id` and `CellInput pencil`.
- **The page's sticky answer bar** belongs to the forms and is now hidden until More options opens. A front-level bar may be wanted (HOME3/EMPTY1 lanes).
- **The pencil mark** in the grid is italic and muted with a title. A ✎ glyph in the cell would be clearer.
- **Pro forma with the new loan** is still open (loan-cash-model table).
