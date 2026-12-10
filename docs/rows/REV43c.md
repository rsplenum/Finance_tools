# REV43c: Rahul's three concepts, built

Rahul, 10-12-2026, with two images and an HTML study: "I have given you three ideas for three answers, these are just concepts not my order. I would like you to study and adapt them to our needs." The images are not in the repo; what they hold is written here.

## 1. The answer card (image 1), the report and the DSCR

- A verdict band across the top: "Does this project work for the bank?", then **Works** (green), or the miss in its tone.
- Three figures in a row: the largest loan it can repay, the loan asked, the headroom (amount and %).
- "How it compares": one bar, the ask against the largest.
- The year with least to spare as one sum: `Cash for the loan ÷ cover = what it can pay` (the hinge REV43a built), its year named.
- The project's returns: IRR, the promoters' IRR, NPV at the stated rate.

Adapt, do not copy: one card the report and the DSCR share (`docs/TWINS.md`, the answer), no figure said twice (the year chart below already shows every year).

## 2. At a glance (image 2), the page and the paper

- One box: the project's cost and its NPV, NPV against the cost, and the overall view in words.
- The key ratios as one table, grouped **Repayment capacity**, **Solvency**, **Liquidity**, each group with its question in a line. Columns: the ratio (its working behind an info tap), a five-year strip with the benchmark marked, the value, the benchmark, a lender's chip (meets, near, misses).
- Then profitability (ROCE over the years) and the key takeaways, a tick each.
- The same on the PDF's page 3 (`site/src/doc/glance.ts`) and on the check (`PaperPart`).

Every figure comes from the engine. For the worked example, Patil Grain Traders: DSCR by year 2.10, 2.81, 3.51, 3.27, 3.02 (against 1.25), average 2.94 (against 1.50); interest cover 3.68 to 12.67; TOL/TNW 1.99 to 0.56 (5.00 max); TL/TNW 0.62 to 0.00 (4.00 max); FACR 1.54 to 3.89 (1.20 min); security cover 2.43; current ratio 1.49 to 2.40 (1.10 min); ROCE 27.4% to 26.7%. Tests read these from the engine, never from here.

## 3. The sliders (the HTML study)

Fine-tune's sliders upright in equal-width columns: the value above, a two-word label below; the one in use zooms a little, as a dock does (the demo's "dock" variant, `docs/design-reference/ux43-demos/`). On a phone, all the levers in one row if they fit, else a row that scrolls with its edge showing.

## 4. The step bar

A bar of the steps on the left on a desktop (the demo), only if the budget allows; the rail stays on the right (D-UX-433).
