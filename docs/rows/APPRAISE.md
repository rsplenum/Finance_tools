# APPRAISE: from a calculator to an appraiser

Rahul, 02-12-2026 (ledger PR-6, decisions D-POL-43, D-UX-410): *"We were not setting out to create a calculator. We wanted to create an engine. An engine is an algorithm, a model which can analyze … It does not know what story it is writing."* And: *"Can you design the engine which will teach a person how to understand his business? What are the thresholds that must never be breached?"*

## What is wrong today

The video's case: a ₹2.70 Cr steel handicrafts unit, 100 tonnes a month at ₹25,000 a tonne, 60% materials, ₹5 L a month fixed, a ₹2 Cr term loan. The engine got the figures right: the project's return −5.9% a year, worth ₹1,30,06,018 less than it costs, the owner's −78.7%. The page then spent some twenty phone screens on the bank's ratios, what-ifs, scenarios, loan sliders and a repayment schedule. A business that loses money was treated as a loan that is too large.

The cause is in the engine's shape, not its maths. The analyses exist (`engine/ratios.ts` diagnoses, `engine/capacity.ts` finds the largest loan, `engine/viable.ts` solves for sales and the loan, `engine/what-if.ts` stresses, `engine/worth.ts` the return), but each runs alone and none knows what the others found. The page (`site/src/report/Report.tsx`, 1,391 lines) stacks them, so the page writes the story: the verdict five times, the ratios three times, "Make it work" saying capacity cannot fix it and then offering a capacity button, a current ratio of −1.79 and a "largest loan" of ₹-1,26,376 shown as if they meant something.

## The idea: an appraiser over the calculators

Keep the calculators: each figure is worked twice and they are right. Over them, one function walks a fixed order of questions, stops at the first that fails, and returns the story. The page and the papers show what it returns and decide nothing.

```
appraise(input) → Appraisal

0  Do we have the facts?          no → what is missing (today's Needs)
1  Does it earn?                  no → STOP. Not viable. Cause: sales or margin.
   sales − materials − fixed           The business loses money on its trade in its steady years.
2  Does it earn enough?           no → STOP. Not viable. Cause: return.
   the owner's return after every      Below inflation (D-POL-43), on the ladder beside a deposit
   cost, interest and tax              and a government bond.
3  Does cash keep up?             no → Viable, needs funding. Cause: the cash cycle.
   stock + debtor − creditor days      The amount short, the day it runs out, the days that fix it.
4  Can it carry this loan?        no → Viable, not bankable as asked. Only here: loan size,
   the bank's benchmarks               term, holiday, own money, collateral.
5  How far can things go wrong?   → the business's lines and the room left on each.
   Verdict: the first stage that fails; later stages show as "once this is fixed".
```

Three ways a business dies, and the stages follow them: it never earns (1, 2: most new projects that fail); it earns but runs out of cash (3: the one the profit hides, most running businesses); it earns but owes too much (4: what the bank's benchmarks measure).

**Symptoms belong to their cause.** When stage 1 or 2 fails, a negative current ratio, a net worth below nil and a DSCR under 1 are its symptoms: the appraisal names them under the cause and never as findings of their own.

### The shape (a sketch for APPRAISE1, not a contract)

```ts
interface Appraisal {
  stage: 'facts' | 'earns' | 'enough' | 'cash' | 'carries' | 'ready'; // the first that fails
  viable: boolean; bankable: boolean;
  stages: { id: StageId; passes?: boolean; evidence: FigureId[]; symptoms: RatioId[] }[];
  lines: Line[];       // the business's limits (below)
  levers: LeverId[];   // only those that can fix the cause found
  shows: BlockId[];    // what the page and each paper show, in order (D-UX-410)
  story: { say: SentenceId; figures: FigureId[] }[]; // sentences from a words file, filled with engine figures: no AI
}
interface Line {
  what: 'sales' | 'price' | 'materials' | 'fixed' | 'projectCost' | 'debtorDays' | 'creditorDays' | 'stockDays' | 'drawings' | 'rate';
  now: number;
  toStopLosing?: number;  // stage 1's line: break-even
  toBeatInflation?: number; // stage 2's line: the owner's return at the floor
  bankLine?: number;      // stage 4's line: every benchmark met
  ruledOut?: 'beyondCapacity' | 'belowNil' | 'aboveAll'; // ruled out by the user's own facts, never by a market judgement
}
```

## The lines: what must be true (Rahul: "You should be able to sell this much. Your costs cannot be more than this.")

Each line is one figure moved alone, the rest as typed, solved on the whole report (the bisection already in `engine/viable.ts`, `farthest` and `leastWhole`), each worked a second way (break-even also by its closed form: fixed costs ÷ the share of each sale left after materials). Each line carries up to three targets, so the user sees the steps: **to stop losing money**, **to beat inflation**, **to meet the bank**.

- Sales a year, and the same as capacity use and as units a month
- The price a unit (one product; for several, every price by the same share)
- Materials and other variable costs, at most a share of sales
- Fixed costs, at most a month
- The project's cost, at most (what the plant may cost to still earn its keep)
- Debtor days at most, creditor days at least, stock days at most (APPRAISE3)
- Drawings at most a month (APPRAISE2)
- The loan's rate at most (stage 4)

**"Any project can be made viable, right?"** (Rahul). On paper, yes: raise the sales and anything passes. So the engine never says "sell more" as advice. It shows the gap between what the user typed and what is needed, and rules a fix out only by the user's own facts: sales that need 130% of the plant they typed are "more than this plant can make", never "the market will not buy it". **The figure the answer rests on most:** the line with the least room (in per cent of today's figure) is named, "be surest of your price". We believe what the user enters.

## The pictures (show-dont-tell; every figure the engine's)

1. **The verdict, once:** "₹2.70 Cr goes in; ₹X comes back over nine years" with a picture of money in against money back, year by year, the inflation line across it.
2. **Where each rupee of sales goes:** one steady year as a bridge: sales, materials, fixed costs, interest, tax, left for the owner.
3. **Break-even:** sales and costs against the use of the plant, the user's use marked, the crossing marked.
4. **The lines:** a gauge each, where the business is and where the line is, the room in rupees and per cent.
5. **The money ladder** (Rahul: "what would that earn? What is inflation eroding?"): the same money in a savings account, a bank deposit, a government bond and the business, each after inflation over the same years; beside each, how fast it can be had back and at what cost (savings: any day; a deposit: any day, less a penalty for breaking it early; a bond: sold in the market on a working day, at the day's price; the business: only when it is sold or wound up, and only if a buyer is found). Under the business, a bar a year for what it consumes: the machines' wear (depreciation) and any loss. The risk a business carries over a deposit is the gap its return must pay for.
6. **The cash cycle** (APPRAISE3): days of stock plus days of debtors less days of credit, times a day's sales, is the money tied up; against the owner's margin and the limit; the month it runs out, as a film of the months.

## The flow (smooth-flow; D-UX-410)

The appraisal's `shows` decides the page and the papers alike:

- **Not viable (stages 1, 2):** the verdict and its cause; the lines with their targets; the money ladder; "Get the report anyway", its cover and verdict saying not viable on these figures. Closed: benchmarks, what-if, scenarios, loan sliders, schedule.
- **Viable, cash short (3):** the amount and the day, the days and the limit that fix it; then the benchmarks.
- **Viable, not bankable (4):** today's benchmarks once, then the loan levers ("Make it work", the sliders).
- **Viable and bankable:** the answer (how much it can carry, D-UX-353), the room, the report.

The paper gains a first chapter, "Is the business worth doing?", the same pictures (lender-documents skill).

## The rows

Each in a fresh session on its own branch, in this order. The first message names the row.

| Row | Deliverable | Size | Plan and traps |
|---|---|---|---|
| APPRAISE0 | **The slider's score in view again, and the extreme-case walk** | S, high | The score pins at `bottom: var(--builder-bar-h)` (`Report.tsx` 1160); the height is read from the first `[data-builder-bar]` (`Report.tsx` 386) and since UX1c-report there are two (`Report.tsx` 749, `worked/Steps.tsx` 90): read the visible one. Then the walk: a set of absurd cases per tool (nil sales; a loss every year; a 100% loan; a ₹1,000 project and a ₹5,000 Cr one; a 30-year holiday; every benchmark missed; every one met with a DSCR of 50; crores beside thousands; several loans; a part-filled case), run at 390 and 1440 px, light and dark, each checked by machine: no block covered by a pinned bar, no line wider than the screen, no NaN, ∞, −0 or "₹-", no negative "largest loan", no sentence against the verdict, no offer that cannot change the result; screenshots kept for Rahul. The project report first, then the DSCR, the estimate, the CMA, the projections and the eligibility |
| APPRAISE1 | **The appraiser, stages 0 to 2, on the project report: a failing project told once, its lines, the money ladder, the report still on offer** | L, high (money) | `engine/appraise.ts` and `engine/appraise-check.ts` (the second computation: break-even closed form against the solve; the owner's return by both of `worth.ts`'s routes); `engine/data/appraise.json`: inflation 6% (Rahul's, stated) with the RBI's published CPI beside; savings, deposit and government bond rates with their liquidity, fetched by the `fetcher` after `npm run hosts` (rule 8, 9), never Rahul's employer bank (rule 20). The verdict reads stage 2 (D-POL-43); `worth`'s status line in `engine/data/report.json` (line 49, "it never changes the verdict") changes with it. The page renders `shows`; the lines for sales, price, materials, fixed costs and project cost. Tests: Rahul's fictional cases with a second computation (rule 15); confirm the video's case is invented before using it. Walk it with APPRAISE0's cases |
| APPRAISE2 | **The owner's own return: drawings, payback, doubling, a goal solved backwards** | M, high (money) | Drawings are not in `engine/report.ts` today: a proprietor's or partners' monthly drawings (More options; rule 17), the rest kept in the business. Payback (plain and after inflation), "doubles your money in N years", and a goal set on the answer ("double in 5 years", "₹50,000 a month to take home", "my money back in 4 years"), solved backwards into the lines: a control on the answer, not a new question |
| APPRAISE3 | **The cash cycle: the days that keep cash flowing, the cost of a stretch, the month it runs out** | M to L, high (money) | Days are a stated assumption today (30, 30, 30: `days` in `engine/data/report.json`). Lines for each; what a stretch of debtors costs (each day ties up a day's sales; at the limit's rate a year), and the month the limit and the owner's margin are used up; the month view (`engine/report-month.ts`, first year only today) carried over the report's years for the film |
| APPRAISE4 | **Stages 4 and 5 on the spine: the benchmarks once, the fixes once** | M, high | The benchmark table, the ratio sentences and the charts become one block; what-if, scenarios and "Make it work" become the lines plus the loan levers; the walk counts the verdict said once a page |
| APPRAISE5 | **The DSCR, the CMA and the projections on the same spine** | L, high | Their stage 1 reads the books (an existing business that does not earn); stage 3 is the CMA's heart; eligibility (FOIR) has no stage 1 to 3 |
| APPRAISE6 | **After the loan: the monitor** (Rahul's word first) | L, Extra | Below, "What it can become", 4 |

Carry each maths change across in `loan-cash-model`'s table, and each repeated part in `docs/TWINS.md`.

## What it becomes: a twin of the business

Rahul, 02-12-2026: *"I asked for the world and you gave me a fist full of dust, gold dust. An appraiser. That's it?"* He was right: the appraiser is one organ. The product is a working model of the user's own business that he can fly before he risks his money, and keep flying after: a flight simulator for a business. Every part below is deterministic: the same inputs give the same figures, every figure the engine's (rule 12).

1. **The twin: every figure knows its causes.** Price, tonnes, the ramp, materials, wages, power, days of stock, debtors and creditors, the plant, the loans, tax and drawings, joined as cause and effect: a debtor's extra day moves the working capital, the bank's borrowing, the interest, the profit, the tax, the cash and the DSCR. So any figure can explain itself by its causes, and the change between two plans splits into its causes ("the return fell so many points: this much from the price, this much from the slow start, this much from the loan"), each part worked by the engine and the parts adding to the whole (the method of splitting, an order or the average over orders, chosen and tested in its row). The story the page tells is this trace.
2. **Capital structure, the owner's lever** (Rahul: *"The capital structure adds another expense but it also allows the businessman to scale up so now his return on equity increases manifold."*). Sweep the owner's money from the lenders' least margin to all of it and draw the frontier: the owner's return against how far sales can fall before cash runs out. While the business earns more than the loan costs, each rupee of loan lifts the owner's return; below that, each rupee sinks it (the video's case: the business −5.9% a year against a loan at 9%, the owner −78.7%). A 100% loan is not a case to model: *"no bank in the world will give 100% project finance, promoter must have skin in the game."* The least margin is a dated rule in `engine/data/`, and a case below it is told so.
3. **The best plan, not the first that passes.** Search what the owner controls (own money and loan, term loan and working capital, tenure and holiday, the plant's size, lease or buy, the credit he gives buyers) for the plan that best meets his goal within the lenders' tests and the risk he will bear.
4. **Start smaller, grow on proof.** A full plant on day one pays interest and fixed costs on idle capacity (the video's case runs at 60% in its first full year). The twin sets building it all now against building in stages, each stage started when the sales before it are reached.
5. **His odds, from his own ranges.** He gives ranges ("60 to 90 tonnes", "₹23,000 to ₹26,000 a tonne"); the engine runs a thousand futures, seeded so the same ranges give the same answer every time, and says the chance cash runs out, the chance he doubles his money within N years, and the spread of his return. His own uncertainty made visible; never a forecast of the market.
6. **The year as it comes, month by month.** Seasons (a festival's orders, an export buyer's year), GST paid on the invoice before the buyer pays, advance tax dates, wages on the first: the month cash is tightest, and what carries it through.
7. **Money he did not know he had.** Credit guarantees without collateral, capital and interest subsidies, the MSMED Act's 45 days for a buyer to pay a micro or small supplier (and the buyer's deduction held back until paid, s.43B(h)): each in a dated data file with its source, applied where his case qualifies.
8. **The lender's view before he walks in.** The tests a credit officer runs, the loan the business can carry, the tenure, the margin and the collateral: a brief he takes to any lender (D-BIZ-01 holds).
9. **The companion after the loan.** His bank statement and GST returns read, each figure with its page and line and confirmed by him (D-UX-44); the twin set from what really happened; plan against actual each month; a warning when a line is crossed ("debtors have stretched three months running; at this pace the limit runs out in July"); the renewal's CMA and stock statement ready. The subscription: a report is bought once, a business is run every month.
10. **What every user teaches the next** (the law and Rahul's word first). With consent and stripped of who they are, thousands of twins give each industry's real margins, ramp-ups and days: the market knowledge we said we lack, earned from our users and held by no one else. Privacy (rule 19, DPDP) and consent decide whether and how.
11. **For professionals** (PRO2). A CA or DSA runs every client as a twin: the cause in a line, the lines that matter, the papers ready, each client's months as they come.

The money is Rahul's call (BIZ): one way is the verdict, the cause and one line free; the twin's lines, the frontier, the odds and the papers paid; the companion monthly.

**Where each goes in the rows.** 2 joins APPRAISE1 (the verdict's sibling: the same return, read with and without the loan). 1 is the spine APPRAISE1 builds on (the appraiser walks the twin's causes). 3, 4 and 5 are rows after APPRAISE3 (TWIN1 to TWIN3); 6 extends APPRAISE3; 7 and 8 are rows of their own; 9 is APPRAISE6; 10 waits on the law; Rahul orders them.

## For Rahul (money only)

1. ~~No money of the owner's own~~ Answered 02-12-2026: never a case; below the lenders' least margin the page says so (point 2 above).
2. **Cash runs out but the business earns** (stage 3): my pick is "viable, needs ₹X more working capital", not "not viable".
3. **The video's case**: is it invented, so it can be a test case (D-BIZ-02)?

## The lines that do not bend here

Every figure, line and target from the engine; the story from a words file filled with engine figures, never an AI (rule 12). Inflation, rates and liquidity in `engine/data/appraise.json`, each with its source and date (rule 13). A missing fact is asked, never defaulted; the 6% is a stated assumption shown with its reason (rule 14). No new question on the default path without Rahul raising the count (rule 17): the goal and drawings sit under More options or on the answer. No rate or material from Rahul's employer bank (rule 20).
