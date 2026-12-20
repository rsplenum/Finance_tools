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
6. **Days into rupees.** Those days of spending are money locked in the cycle. The books show the same money as stock + debtors − creditors. Term: *operating working capital* (on the page, "cash tied up in trade"); never "working-capital gap", which is the CMA's own figure.
7. **Growth locks more money now.** When sales rise, stock and debtors grow straight away, while the profit on those sales comes in over the year. The business makes a profit and still runs short of cash.
8. **Who fills the gap.** The owner brings one part (the margin) and the bank's cash credit funds the rest. How the bank sizes the limit: one line linking to `/cma/cc-limit/`.
9. **The ceiling and what the business can draw.** The sanctioned limit is the year's ceiling. Each month the stock statement sets the *drawing power*: stock not yet paid for is left out, debtors past the bank's age limit are left out, and a margin is kept back on each. The business can draw the lower of the two. Full sheet: row 41.

## Credit accuracy (Rahul, 20-12-2026)

- **Step 6, each balance on its own base.** Stock = cost of sales × stock days ÷ 365; creditors = cost of sales × creditor days ÷ 365; debtors = sales × debtor days ÷ 365. In plain words on the page: stock and suppliers' bills are carried at what the goods cost, while customers owe the selling price, profit included. So the rupees come from the three balances, never from cycle days × one day's sales.
- **Creditor days on cost of sales in the workbench.** Step 4 names the textbook base (purchases); the workbench has no purchases input, so it measures creditor days on cost of sales, which is the same when stock holds steady. Say so in one line under the inputs.
- **Bridge to the CMA.** One line after step 6: on a full balance sheet the bank adds cash and other current assets, and takes off other non-bank dues and the term-loan instalments due within the year; that gives the CMA's *working capital gap* (current assets − other current liabilities, non-bank), the figure `/cma/cc-limit/` works from. Same words and same sum as that page.
- **Zero or negative cycle.** When creditor days ≥ stock days + debtor days (a cash-heavy kirana), the timeline shows "Suppliers cover the full cycle" and no shaded block, never a negative bar. Two traps: (1) at 0 days the rupees can still be above ₹0, because debtors carry the margin and creditors do not, so show the rupee figure the balances give, not ₹0 by rule; (2) when the balances come out below ₹0, show it as cash the trade frees ("suppliers fund ₹X more than stock and debtors"), with the extra at growth also as cash freed, never a negative bar or a negative "locked". Tests cover days = 0, days < 0 with rupees > 0, and rupees < 0.
- **Step 9, drawing power as a stock statement works it.** Paid stock = max(0, stock − creditors); drawing power = paid stock × (1 − stock margin) + eligible debtors × (1 − debtor margin), where eligible debtors are those within the age limit; what the business can draw = the lower of drawing power and the sanctioned limit. Creditors above stock are not taken off the debtors (`max(0, …)` stops there); some lenders net them against the debtors too, so that choice sits in the dated data file as lender practice, marked unverified, with the margins and the age limit. Each figure worked twice in the tests.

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

## Settled (Rahul, 20-12-2026)

- **Row 43 folded in.** "Working capital days calculation" is this page's keyword now; row 43 is dropped. `/projections/working-capital-cycle/` was never live, so no redirect.
- **`/cma/cc-limit/` pass done.** Its lead, method notes, table line and source speak of "a business"; Kiran Steel Furniture stays in the business card, the facts and the Form table.
