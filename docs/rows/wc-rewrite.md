# Row 6a: `/cma/working-capital/` rewritten around the cash cycle (D-UX-453)

Outline agreed for the build session; no code yet. Size M.

## What this page owns, and what it leaves to others

- **Owns:** how long a business's money stays locked in its trading cycle, how many rupees that is, why a growing business that makes a profit still runs short of cash, and the sanctioned limit against drawing power.
- **Leaves to `/cma/cc-limit/`:** how the bank sizes the limit (the turnover method and the second method). One line and a link; no step of either method here.
- **Leaves to `/cma/drawing-power-and-mpbf/` (row 41):** the full drawing-power sheet: margins by kind of stock, the debtors' age limit, the monthly stock statement.
- "A business" and "the owner" throughout. Lakshmi Electricals leaves the page.

## The chain: each step says what happens to the money, then gives the term

1. **Money goes out first.** A business pays for stock before anyone buys from it.
2. **Stock waits.** The goods sit on the shelf or in production until they sell. Term: *stock days* (stock ÷ cost of sales × 365).
3. **The customer waits too.** Goods sold on credit bring cash only when the customer pays. Term: *debtor days* (debtors ÷ sales × 365).
4. **Suppliers carry part of the wait.** The business pays its own suppliers later, and that covers part of the wait. Term: *creditor days* (creditors ÷ purchases × 365).
5. **What is left is the business's own wait.** Stock days + debtor days − creditor days. Term: *cash conversion cycle*.
6. **Days into rupees.** Those days of spending are money locked in the cycle. The books show the same money as stock + debtors − creditors. Term: *working-capital gap*.
7. **Growth locks more money now.** When sales rise, stock and debtors grow straight away, while the profit on those sales comes in over the year. The business makes a profit and still runs short of cash.
8. **Who fills the gap.** The owner brings one part (the margin) and the bank's cash credit funds the rest. How the bank sizes the limit: one line linking to `/cma/cc-limit/`.
9. **The ceiling and what the business can draw.** The sanctioned limit is the year's ceiling. Each month the stock statement sets the *drawing power*: stock not yet paid for is left out, debtors past the bank's age limit are left out, and a margin is kept back on each. The business can draw the lower of the two. Full sheet: row 41.

## Workbench (A2 RuleWorkbench)

- **Inputs:** annual sales, cost of sales as a share of sales, stock days, debtor days, creditor days. Sales growth sits under "More options". Rahul counts them.
- **The one picture: the cash-cycle timeline.** One day axis. The stock bar and then the debtor bar run end to end above it, and the creditor bar runs from day 0 below it. The stretch suppliers do not cover is shaded and labelled with its days, with the rupees locked under it. Raising growth thickens the shaded block in rupees.
- **Readouts:** cycle days, rupees locked, the extra rupees locked at the growth chosen, and a thin bar of drawing power against the sanctioned limit.
- **Table (five rows, sticky first column; a tap sets the workbench):** a kirana shop (cash sales, a short or negative cycle), a distributor, a garment maker, a civil contractor (long debtor days), a dairy farm. Each row uses the one 2026 illustrative baseline, marked as such.
- **Copy link** puts the inputs in the URL. **The button** carries sales and the three days into `/projections/`: its engine already reads `stockDays`, `debtorDays` and `creditorDays`, but the page needs a reader for the URL.

## Engine and data

- New pure functions in `engine/`: the cycle (days, rupees locked, extra at a growth) and drawing power (stock less unpaid creditors, debtors within the age limit, a margin on each).
- The drawing-power margins and the debtors' age limit go in a dated file under `engine/data/`. They are lender practice, not RBI rules, so they are marked unverified and shown as stated assumptions.
- Tests: each figure checked against a public worked cash-cycle example, with its source, and computed a second way.

## Open for Rahul

- **Row 43, `/projections/working-capital-cycle/` ("working capital days calculation"),** would now do this page's job. Recommended: fold it into this page and drop row 43.
- `/cma/cc-limit/` still names Kiran Steel Furniture in its explanations. Under D-UX-453 it needs a pass to "a business" (S).
