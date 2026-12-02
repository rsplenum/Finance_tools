# SIM: the business simulator

Rahul, 02-12-2026 (ledger PR-6, points 1 to 27; decisions D-POL-43, D-POL-44, D-UX-410, D-BIZ-43): *"Business simulator. A business simulator like a flight simulator, that is much more than an appraiser."* And before: *"We were not setting out to create a calculator. We wanted to create an engine … Can you design the engine which will teach a person how to understand his business? What are the thresholds that must never be breached?"*

**What it is.** A working model of the user's own business that he flies before he risks his money: he sees where it would crash and why, finds the route that works, and keeps flying it after the loan against what really happens. The appraiser is its instrument panel (is it flying, and if not, what is failing first); the project report, the DSCR, the CMA are papers it prints. Every figure in it is the engine's, worked twice (rule 12); the same inputs give the same figures every time.

## What is wrong today

The video's case (invented by Rahul, so a test case: D-BIZ-43): a ₹2.70 Cr steel handicrafts unit in Moradabad, 100 tonnes a month at ₹25,000 a tonne, 60% materials, ₹5 L a month fixed, a ₹2 Cr term loan. The engine got the figures right: the project's return −5.9% a year, worth ₹1,30,06,018 less than it costs, the owner's −78.7%. The page then spent some twenty phone screens on the bank's ratios, what-ifs, scenarios, loan sliders and a repayment schedule: a business that loses money treated as a loan that is too large; the verdict five times, the ratios three times, "Make it work" saying capacity cannot fix it and then offering a capacity button, a current ratio of −1.79 and a "largest loan" of ₹-1,26,376.

The cause is the engine's shape, not its maths. The analyses exist (`engine/ratios.ts`, `engine/capacity.ts`, `engine/viable.ts`, `engine/what-if.ts`, `engine/worth.ts`), each runs alone, none knows what the others found, and the page (`site/src/report/Report.tsx`, 1,391 lines) stacks them, so the page writes the story.

## The spine: one model, every figure knowing its causes

The business as cause and effect: price, units, the ramp, materials, wages, power, days of stock, debtors and creditors, the plant, the loans, tax, drawings. A debtor's extra day moves the working capital, the bank's borrowing, the interest, the profit, the tax, the cash and the DSCR. So any figure can explain itself by its causes, and the change between two plans splits into its causes, each part the engine's and the parts adding to the whole (the splitting method, an order or the average over orders, chosen and tested in SIM5). The calculators stay: each is right and worked twice. The spine joins them and keeps the trace; the story the page tells is that trace, in sentences from a words file filled with engine figures, never an AI.

## The instrument panel: the appraiser's walk

```
appraise(model) → Appraisal              the first stage that fails is the verdict
0  Do we have the facts?     no → what is missing (today's Needs)
1  Does it earn?             no → Not viable. Cause: sales or margin (loses money on its trade in steady years)
2  Does it earn enough?      no → Not viable. Cause: the owner's return after every cost, interest and tax
                                  is below inflation (D-POL-43), on the ladder beside a deposit and a bond
3  Does the profit become cash?
                             no → "It earns a profit, not cash" (D-POL-44), with the reason found below,
                                  the amount short, the month it runs out, and what closes the gap
4  Can it carry this loan?   no → Viable, not bankable as asked. Only here: loan size, term, holiday,
                                  own money, collateral
5  How far can things go wrong? → the business's lines and the room left on each
```

Three ways a business dies, and the stages follow them: it never earns (1, 2); it earns but runs out of cash (3: the one the profit hides); it earns but owes too much (4). **Symptoms belong to their cause:** when 1 or 2 fails, a negative current ratio, a net worth below nil and a DSCR under 1 are named under the cause, never as findings of their own.

### Stage 3: profit is not cash (Rahul: "Tell that business that it is earning accounting profit not cash and the reason for it")

The engine sets profit against cash year by year (the report's cash flow, `engine/report.ts`, regrouped by cause): profit after tax, plus depreciation, less the rise in stock and debtors, plus the rise in creditors, less loan principal repaid, less drawings, less capital spent, gives the year's cash. Each drain is a cause with its amount; the largest in the year cash first runs short is named as **the** reason, the others shown in the same picture:

- **The cash cycle:** days of stock plus debtors less creditors, times a day's sales: money tied up that grows with every rise in sales.
- **What is owned against what is owed (the mismatch):** a term loan repaid faster than the plant earns it back (a year's instalments above profit plus depreciation: the tenure is too short for the asset); or the plant paid from short money (the working-capital limit or creditors carrying long assets).
- **The slow start:** interest and fixed costs run before sales reach their level; a holiday shorter than the ramp.
- **Drawings above what is left** after tax and instalments.
- **Tax and GST paid before the buyer pays.**
- **A limit too small** for the sales it must carry.

Then what closes the gap, each a line: ₹X more working capital, or debtor days at most N, or creditor days at least N, or a tenure of at least N years, or a holiday of at least N months, or drawings at most ₹X a month. Every figure the engine's; the list of causes is open (rule 16) and grows as new ones are found.

### The shape (a sketch for SIM1, not a contract)

```ts
interface Appraisal {
  stage: 'facts' | 'earns' | 'enough' | 'cash' | 'carries' | 'ready';
  viable: boolean; bankable: boolean;
  stages: { id: StageId; passes?: boolean; evidence: FigureId[]; symptoms: RatioId[] }[];
  cashCause?: { what: CashCauseId; amount: number; year: number; others: { what: CashCauseId; amount: number }[] };
  lines: Line[]; levers: LeverId[];   // only levers that can fix the cause found
  shows: BlockId[];                    // what the page and each paper show, in order (D-UX-410)
  story: { say: SentenceId; figures: FigureId[] }[];
}
interface Line {
  what: 'sales' | 'price' | 'materials' | 'fixed' | 'projectCost' | 'debtorDays' | 'creditorDays' | 'stockDays' | 'drawings' | 'rate' | 'tenure' | 'ownMoney';
  now: number; toStopLosing?: number; toBeatInflation?: number; toKeepCash?: number; bankLine?: number;
  ruledOut?: 'beyondCapacity' | 'belowNil' | 'aboveAll' | 'belowLeastMargin';
}
```

## The lines: what must be true ("You should be able to sell this much. Your costs cannot be more than this.")

Each line is one figure moved alone, the rest as typed, solved on the whole model (the bisection in `engine/viable.ts`, `farthest` and `leastWhole`), each worked a second way (break-even also by its closed form). Each carries up to four targets so the user sees the steps: **to stop losing money**, **to beat inflation**, **to keep cash flowing**, **to meet the bank**. The lines: sales (also as use of the plant and units a month); price; materials, at most a share of sales; fixed costs, at most a month; the project's cost, at most; debtor, creditor and stock days; drawings; the loan's rate, tenure and the owner's share. These are the thresholds that must never be breached, worked from this business's own figures.

**"Any project can be made viable, right?"** On paper, yes; so the engine never advises "sell more". It shows the gap between what was typed and what is needed, and rules a fix out only by the user's own facts: sales needing 130% of the plant he typed are "more than this plant can make", never "the market will not buy it". The line with the least room is named: "be surest of your price". We believe what the user enters.

## Leverage: the owner's lever

Rahul: *"The capital structure adds another expense but it also allows the businessman to scale up so now his return on equity increases manifold."* For every mix from the lenders' least margin to all his own money: the owner's return against how far sales can fall before cash runs out. While the business earns more than the loan costs, each rupee of loan lifts his return; below that, each sinks it (the video's case: −5.9% against a loan at 9% gives the owner −78.7%). *"No bank in the world will give 100% project finance, promoter must have skin in the game"*: the least margin is a dated rule in `engine/data/`, and a plan below it is told so.

## The pictures (show-dont-tell; every figure the engine's)

1. **The verdict, once:** money in against money back, year by year, the inflation line across it.
2. **Where each rupee of sales goes:** a steady year as a bridge: sales, materials, fixed costs, interest, tax, left for the owner.
3. **Profit against cash:** the year's profit as a bar, each cause of stage 3 stepping it down to the year's cash; the reason marked.
4. **Break-even:** sales and costs against the use of the plant, the user's use and the crossing marked.
5. **The lines:** a gauge each, where the business is and where each target is, the room in rupees and per cent.
6. **The money ladder** ("what would that earn? What is inflation eroding?"): the same money in a savings account, a bank deposit, a government bond and the business, each after inflation; beside each, how fast it can be had back and at what cost (savings any day; a deposit any day less a penalty; a bond on a working day at the day's price; the business only when sold or wound up, if a buyer is found); under the business, a bar a year for what it consumes (depreciation and any loss).
7. **The frontier:** own money against the owner's return and the fall in sales it survives.
8. **The months:** cash month by month, the tightest marked, as a film.

## The flow (smooth-flow; D-UX-410)

The appraisal's `shows` decides the page and the papers alike:
- **Not viable (1, 2):** the verdict and its cause; the lines; the money ladder; "Get the report anyway", marked not viable on these figures. Closed: benchmarks, what-if, scenarios, loan sliders, schedule.
- **Profit, not cash (3):** the reason, the amount and the month; the lines that close it; then the benchmarks.
- **Not bankable (4):** the benchmarks once, then the loan levers.
- **Viable and bankable:** how much it can carry (D-UX-353), the room, the report.

The paper gains a first chapter, "Is the business worth doing?", the same pictures (lender-documents).

## The rows

Each in a fresh session on its own branch, in this order unless Rahul reorders. Effort: high, or Extra (xhigh on Opus; on Fable, start at high and go higher only where it shows a gain). Model: Opus, or Fable where the row designs the money model others build on; chosen when the session starts and kept (rule 8).

| Row | Deliverable | Size, effort, model | Plan and traps |
|---|---|---|---|
| SIM0 | **The slider's score in view again, and the extreme-case walk** | S, high, Opus | The score pins at `bottom: var(--builder-bar-h)` (`Report.tsx` 1160); the height is read from the first `[data-builder-bar]` (`Report.tsx` 386) and since UX1c-report there are two (`Report.tsx` 749, `worked/Steps.tsx` 90): read the visible one. Then the walk: absurd cases per tool (nil sales; a loss every year; a 100% loan; a ₹1,000 project and a ₹5,000 Cr one; a 30-year holiday; every benchmark missed; all met with a DSCR of 50; crores beside thousands; several loans; a part-filled case), at 390 and 1440 px, light and dark, each checked by machine: nothing covered by a pinned bar, no line wider than the screen, no NaN, ∞, −0 or "₹-", no negative "largest loan", no sentence against the verdict, no offer that cannot change the result; screenshots kept for Rahul. Project report first, then DSCR, estimate, CMA, projections, eligibility |
| SIM1 | **The simulator's spine and panel on the project report: the verdict once with its cause, the lines, the money ladder, the leverage frontier; the report still on offer** | L, Extra, **Fable** (money) | `engine/sim/model.ts` (the spine, the trace), `engine/appraise.ts` (stages 0 to 2; 3 to 5 return "not yet walked"), `engine/appraise-check.ts` (the second computation: break-even closed form against the solve; the owner's return by both of `worth.ts`'s routes), `engine/data/appraise.json`: inflation 6% (Rahul's, stated) with the RBI's CPI beside; savings, deposit and bond rates with their liquidity, fetched by the `fetcher` after `npm run hosts` (rules 8, 9), never Rahul's employer bank (rule 20); the lenders' least margin, dated, marked unverified until confirmed. `worth`'s status line (`engine/data/report.json` line 49, "it never changes the verdict") changes with D-POL-43. The page renders `shows`. Test: the Moradabad case as a fixture with a second computation (rule 15); its inputs beyond the ledger's (tenure, rate, holiday, the plant's split, the ramp) from Rahul's video screens: ask him to resend them if they are not in the repo. Walk it with SIM0's cases |
| SIM2 | **The owner's own return: drawings, payback, doubling, a goal solved backwards** | M, high, Opus | Drawings (not in `engine/report.ts` today) under More options (rule 17), the rest kept in the business. Payback plain and after inflation, "doubles your money in N years", and a goal set on the answer ("double in 5 years", "₹50,000 a month to take home") solved backwards into the lines: a control on the answer, not a new question |
| SIM3 | **Profit is not cash: stage 3, its reason, the days, the month it runs out** | L, Extra, **Fable** (money) | The bridge above from the report's cash flow; the reason chosen by amount; the days a stated assumption today (30, 30, 30: `days` in `engine/data/report.json`) become lines; what a day of stretch ties up and costs at the limit's rate; the month view (`engine/report-month.ts`, first year only today) carried over every year. D-POL-44 |
| SIM4 | **Stages 4 and 5: the benchmarks once, the loan levers once, the thresholds** | M, high, Opus | The benchmark table, ratio sentences and charts become one block; what-if, scenarios and "Make it work" become the lines plus the loan levers; the walk counts the verdict once a page |
| SIM5 | **The best plan, and start smaller** | L, Extra, **Fable** | A search over what the owner controls (own money and loan, term loan and working capital, tenure and holiday, the plant's size, lease or buy, the credit he gives) for the plan that best meets his goal within the lenders' tests; building in stages (each stage when sales reach it) against all now; the change between two plans split into its causes |
| SIM6 | **His odds, from his own ranges** | M to L, high, Opus | Ranges for the uncertain inputs (More options); a thousand futures from a fixed seed; the chance cash runs out, the chance he doubles in N years, the spread of his return. His uncertainty, never a market forecast |
| SIM7 | **The year as it comes** | M, high, Opus | Seasons, GST on the invoice before the buyer pays, advance tax dates, wages on the first: the tightest month and what carries it |
| SIM8 | **Money he did not know he had** | L, high, Opus | Credit guarantees, capital and interest subsidies, the MSMED Act's 45 days and s.43B(h): each in a dated file with its source, applied where the case qualifies; shared with LAW1 |
| SIM9 | **The lender's view before he walks in** | M, high, Opus | The credit officer's tests, the loan it can carry, tenure, margin and collateral: a brief for any lender (D-BIZ-01) |
| SIM10 | **The DSCR, the CMA and the projections on the same spine** | L, high, Opus | Their stage 1 reads the books (a running business that does not earn); stage 3 is the CMA's heart; eligibility (FOIR) has no stages 1 to 3 |
| SIM11 | **The companion after the loan** (the subscription; Rahul's word first) | L, Extra, Fable | Bank statements and GST returns read, each figure with its page and line, confirmed by him (D-UX-44); plan against actual each month; a warning when a line is crossed; the renewal's CMA ready. Joins SUBS |
| SIM12 | **What every user teaches the next** | waits on the lawyer | With consent and stripped of who they are, each industry's real margins, ramps and days; privacy (rule 19, DPDP) decides whether and how |
| SIM13 | **For professionals** | with PRO2 | A CA or DSA runs every client as a simulator |

Carry each maths change across in `loan-cash-model`'s table, each repeated part in `docs/TWINS.md` (whose TWIN rows are another thing).

## Every point Rahul made, and where it is built

| Ledger PR-6 | Rahul (short) | Row |
|---|---|---|
| 1, 6 | a barrage of text; the verdict page a UI nightmare | SIM1, SIM4; SIM0 walks it |
| 2, 13 | viable first, inflation-beating after every cost | SIM1 (D-POL-43) |
| 3 | why offer options irrelevant to a failing project? | SIM1 (`levers`, `shows`), SIM4 |
| 4 | the benchmarks hidden behind another palette | SIM0 |
| 5 | extreme and edge cases, every module | SIM0, then every row's walk |
| 7, 10, 18 | what would make it viable; the thresholds never breached; any project can be made viable | the lines: SIM1, SIM3, SIM4 |
| 8, 11 | debtors stretching eat the profit; the cash conversion cycle kills | SIM3 |
| 9, 16 | the same money in a deposit; inflation; RBI or 6%; deposit or bond rates, with liquidity | SIM1, the money ladder |
| 12 | the engine cannot appraise or analyse | the spine and the panel: SIM1 |
| 14, 15 | the return he expects, doubling, payback; drawings | SIM2 |
| 17 | not viable, but the report if they want it; the engine decides what shows | SIM1 (D-UX-410) |
| 19, 22, 26 | how far can you imagine; a fist full of dust; much more than an appraiser | this file: SIM5 to SIM13 |
| 20, 21 | no 100% loan; leverage lifts the owner's return | SIM1, the frontier |
| 23 | accounting profit, not cash, and the reason | SIM3 (D-POL-44) |
| 24 | the Moradabad case is invented | SIM1's test fixture (D-BIZ-43) |
| 25 | the name: Business simulator | D-BIZ-43; where it shows, SIM1 (my pick: the project report's tool is called "Business simulator", its paper still "project report") |
| 27 | make everything come together, skip nothing | this table |

## For Rahul (money only)

Answered 02-12-2026: no 100% loan (point 20); profit but not cash is told as such with its reason (D-POL-44); the case is invented (D-BIZ-43); the name (D-BIZ-43). Open, not blocking: how it is sold (one way: the verdict, the cause and one line free; the lines, the frontier, the odds and the papers paid; the companion monthly).

## The lines that do not bend here

Every figure, line and target from the engine; the story from a words file filled with engine figures, never an AI (rule 12). Inflation, rates, liquidity and the least margin in dated files with sources (rule 13). A missing fact asked, never defaulted; the 6% shown with its reason (rule 14). No new question on the default path without Rahul raising the count (rule 17): goals, drawings and ranges sit under More options or on the answer. No rate or material from Rahul's employer bank (rule 20).
