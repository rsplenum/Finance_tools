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

## What it can become

1. **An honest second opinion before anyone signs.** "Should I start this at all?" is the question no form asks and few CAs answer. The free page answers it in a minute, with the cause and the lines: the reason a stranger tells a friend about the site.
2. **A teacher of the business.** The lines, the ladder, the break-even and the cash cycle, drawn from the user's own figures, are an owner's course in their own business, one page long. A user who leaves knowing "I must sell N tonnes a month and collect within D days", each figure the engine's from their own case, has been genuinely helped, whether or not they borrow.
3. **A planner that starts from the goal.** "I want ₹50,000 a month and my money back in five years": the engine works backwards into what the business must sell, at what margin, with what credit. Most tools only run forwards.
4. **A companion after the loan** (APPRAISE6). The same engine on the months as they happen: the user types each month's sales, collections and dues; the engine reads them against the plan and the lines, and warns early ("debtors have stretched for three months; at this pace the limit runs out in July"). The next CMA, the renewal's projections and the stock statement come ready from the actuals. This is the subscription: a report is bought once, a business is run every month.
5. **For professionals** (PRO2). A CA or DSA sees every client's case through one appraisal: the cause in a line, the lines that matter, the paper ready, the client's progress month by month.
6. **Outliers from public statistics** (later, Rahul's word). Published industry figures (the RBI's studies of company finances) can say "your margin is three times your industry's median" as a statistic with its source, never a judgement of the market.

The money is Rahul's call (BIZ): one way is the verdict, the cause and one line free; every line, the goal solved backwards and the paper with its appraisal chapter paid; the monitor monthly.

## For Rahul (money only)

1. **No money of the owner's own** (a 100% loan): the owner's return cannot be read. My pick: the business's own return must then beat the loan's rate.
2. **Cash runs out but the business earns** (stage 3): my pick is "viable, needs ₹X more working capital", not "not viable".
3. **The video's case**: is it invented, so it can be a test case (D-BIZ-02)?

## The lines that do not bend here

Every figure, line and target from the engine; the story from a words file filled with engine figures, never an AI (rule 12). Inflation, rates and liquidity in `engine/data/appraise.json`, each with its source and date (rule 13). A missing fact is asked, never defaulted; the 6% is a stated assumption shown with its reason (rule 14). No new question on the default path without Rahul raising the count (rule 17): the goal and drawings sit under More options or on the answer. No rate or material from Rahul's employer bank (rule 20).
