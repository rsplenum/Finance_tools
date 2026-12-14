# SIM: the business simulator

Rahul, 02-12-2026 (ledger PR-6, points 1 to 27; decisions D-POL-43, D-POL-44, D-POL-45, D-UX-410, D-BIZ-43): *"Business simulator. A business simulator like a flight simulator, that is much more than an appraiser."* Before: *"We were not setting out to create a calculator. We wanted to create an engine … Can you design the engine which will teach a person how to understand his business? What are the thresholds that must never be breached?"* After the first plan: *"I want to upgrade the engine from a calculator to a financial wizard with an algorithm that can analyse, appraise, simulate, model businesses and tell their business story to the owner. And a user interface to match the ambition."* And: *"Why do we limit ourself with browser simulations time, a user can wait for a few seconds to get an answer. What if there was no such limitations … I am asking you to aim for the moon."*

**This is the second plan** (02-12-2026, at Rahul's ask). The first (the same day) is in git at `e1bd934`. What changed and why: the table under "What changed". Row ids keep their meaning, so the ledger's and the decisions' references still hold; SIM1 is now three rows (SIM1a, SIM1b, SIM1c) and SIM14 to SIM21 are new. **Build in the order of the table under "The rows", never by number.**

**How to read this file when you build a row:** read "What it is", "Words", "Seven rules that hold it together" and your row. Read the engine sections your row names. Do not read the rest.

## What it is

One model of the user's own business, flown through time. He flies it before he risks his money: he watches where it runs out of cash and why, tries what he would really do, and finds the plan that works. After the loan the same model takes his real figures and keeps flying a few months ahead of him. The project report, the DSCR and the CMA are papers it prints.

Three things no tool gives a small owner today, and the product is these three:

1. **He can crash it.** Time runs, things go wrong, he responds, and a crash costs nothing. The first plan had no time and no crash.
2. **It explains itself.** After any flight a black box tells the story backwards from the day the cash ran out: what drained it, what was out of line, what would have saved it. Every figure the engine's.
3. **It keeps flying.** After the loan it is fed his statements, checks itself against his own past, and warns him months ahead.

Every figure is the engine's, worked twice (rule 12, rule 15). The same inputs give the same answer every time, on any machine.

## What is wrong today

The video's case (invented by Rahul, so a test case: D-BIZ-43): a ₹2.70 Cr steel handicrafts unit in Moradabad, 100 tonnes a month at ₹25,000 a tonne, 60% materials, ₹5 L a month fixed, a ₹2 Cr term loan. The engine got the figures right: the project's return −5.9% a year, worth ₹1,30,06,018 less than it costs, the owner's −78.7%. The page then spent some twenty phone screens on the bank's ratios, what-ifs, scenarios, loan sliders and a repayment schedule: a business that loses money treated as a loan that is too large; the verdict five times, the ratios three times, "Make it work" saying capacity cannot fix it and then offering a capacity button, a current ratio of −1.79 and a "largest loan" of ₹-1,26,376.

The cause is the engine's shape, not its maths. The analyses exist (`engine/ratios.ts`, `engine/capacity.ts`, `engine/viable.ts`, `engine/what-if.ts`, `engine/worth.ts`, `engine/solve.ts`), each runs alone, none knows what the others found, and the page (`site/src/report/Report.tsx`) stacks them, so the page writes the story. And the model works by the year, so it cannot see the month a business dies in.

## What changed from the first plan

| The first plan | This plan | Why |
|---|---|---|
| A "spine" wrapped round the yearly report | A kernel that flies month by month on a ledger; the yearly report is its referee | A business runs out of cash in a month. A year divided by twelve cannot show GST falling due before the buyer pays. The later rows (cash, seasons, odds, the companion) all need months, so the first row builds them |
| "Every figure knows its causes", method left to SIM5 | Three named methods, built in SIM1a: drill, bridge, reason; a fourth, split, in SIM5 | It was the central promise and had no method |
| Stage 2 fails a business when the owner's return after interest is below inflation, and offers the trade's levers | The same test, kept: viable means every cost is paid, interest among them (D-POL-43; Rahul again, D-POL-46). Added: the business is also flown with no loan and at every mix between, to say **which** it is (a trade that does not earn enough, or borrowing that costs more than it brings at this scale) and **how much loan it can take before it stops being viable** | The two have cures that do not overlap: one mends the trade, the other the money. The first plan offered the trade's levers for both |
| Tests on a few named cases | A second engine, the proving ground, that makes every kind of business and studies how each tool handles it (section 11, SIM21) | Rahul, 02-12-2026 (D-TECH-132) |
| The reason cash runs out is "the largest drain" | The reason is what is **out of line and, cured alone, removes the crash**. Size never picks | Loan repayments and stock are the largest drains in every healthy business; size would name them wrongly (D-POL-45) |
| Each line moves one figure alone | The lines, and the envelope: two figures at once, and the nearest crash in all of them | Businesses die of two small things together |
| Eight pictures down a page | One living picture of the business that he plays and handles; the rest open from it | A scroll of charts is a shorter report |
| Work sized to what a browser does at once | Three clocks: the touch, the breath, the wait; and the night for the companion | Rahul: a user can wait a few seconds. So the engine may fly a hundred thousand futures or every plan there is |
| SIM1 carried five deliverables | SIM1a, SIM14, SIM1b, SIM1c: one each | Rule 6 |

Kept whole from the first plan: the order of the questions; symptoms named under their cause; only the levers that can cure the cause found; the lines with four targets; a fix ruled out only by the user's own facts; the money ladder; the leverage frontier; `shows`; the report still on offer (D-UX-410).

## Words (use these, on screen and in code)

| Word | Meaning |
|---|---|
| **Plan** | The business as typed: the report's own inputs (`ReportInput`) and its stated assumptions. No new question |
| **Flight** | The plan run forward month by month, to the last year of the term loan |
| **Posting** | One movement of money, entered on two accounts, with its day and its cause |
| **Ledger** | Every posting of a flight. Profit, cash and the balance sheet are all sums of it |
| **Weather** | What happens to the plan from outside: a list of events. **Calm** is none |
| **Event** | One thing going wrong or right, with its size, its start and its length: "buyers pay 45 days late for six months" |
| **Policy** | What the owner does by rule during a flight: when he draws the limit, what he takes home |
| **Crash** | The first day something falls due and the cash and the unused limit cannot pay it |
| **Black box** | What explains a flight: `drill`, `bridge`, `reason` |
| **Referee** | The yearly report (`engine/report.ts`). The kernel, flown as the paper assumes, must equal it |
| **Line** | One figure moved alone to the point a test just passes |
| **Envelope** | The region, in two or more figures at once, inside which the business stays alive |
| **Checkride** | The standard set of events every business is flown through |
| **Future** | One flight in weather drawn from his own ranges by a fixed seed |
| **Twin** | The model after the loan, its past months replaced by his real figures |
| **Leverage** | The loan set against the owner's own money. **The most it can take** is the largest loan at which the business is still viable |
| **World** | One whole fictional business made by the proving ground, from which each tool's input is read |

## Seven rules that hold it together

Break one and the rest stops being true. Each has a test.

1. **One ledger.** Every rupee the simulator shows is a sum of postings. Each posting moves two accounts by the same amount, so the balance sheet balances after every posting. Test: the trial balance is nil at every month's end, in every flight a test runs.
2. **The referee.** Flown with the paper's conventions (below), the kernel's years equal `projectReport`'s years on every head: sales, each cost head, depreciation, each loan's interest and principal, tax, profit after tax, every balance-sheet line, cash, and each part of the DSCR. To the rupee, or to a rounding tolerance found once, named in the test and never widened to make a test pass. This is the second computation (rule 15): two routes, written apart, the old one already trusted.
3. **Every other convention is named.** When the kernel flies "as it comes" (tax on its dates, the ramp inside a year), each difference from the paper is one entry in `engine/data/sim/conventions.json` with its reason and source, switched on alone, and its effect is shown as a difference from the paper. The simulator and the paper never disagree in silence.
4. **Fast and traced agree.** The kernel has two speeds: traced (keeps postings, for the black box) and fast (keeps balances only, for the thousands). The same flight gives the same balances at both. Test on every fixture.
5. **Same job, same answer.** No clock, no `Math.random`. Chance comes only from the seeded generator in `engine/sim/seed.ts`. A job is named by a hash of the engine's version, the data files' dates, the plan, the weather and the seed.
6. **A figure in a sentence is a figure of the ledger.** The story is `engine/data/sim/words.json` filled with engine figures. No AI writes or works a figure (rule 12).
7. **A quoted flight is flown again.** Any plan, future or crash the page quotes is flown once more, traced, and passes rules 1 and 4 before it shows. A claim about many flights says how many: "the best of 2,40,000 plans flown", never "the best plan".

## The engine

**Eleven parts of one design. They are not steps:** the steps to build are the rows, further down.

All under `engine/sim/`, pure TypeScript, no DOM. Build on the shared parts in `docs/TWINS.md` (the loan schedule, tax, months, growth, lakh): import, never copy. Read `loan-cash-model` and `money-maths-checks` first.

### 1. The kernel

```ts
// engine/sim/plan.ts
planOf(x: ReportInput): Plan | Needs          // every field from the report's inputs or its stated assumptions

// engine/sim/kernel.ts
fly(plan: Plan, o?: FlyOptions): Flight | Blocked
interface FlyOptions { weather?: Event[]; policy?: PolicyId; conventions?: ConventionId[]; trace?: boolean }

interface Posting { day: number; dr: AccountId; cr: AccountId; amount: number; cause: CauseId; from: InputId[] }
interface Month   { fy: string; month: number; open: Balances; close: Balances; lowCash: { day: number; amount: number }; postings?: Posting[] }
interface Flight  { months: Month[]; years: SimYear[]; crash?: Crash; conventions: ConventionId[] }
interface Crash   { day: number; month: number; short: number; unpaid: CauseId }
```

- **Steps of a month, postings stamped with a day.** `day` counts from the loan's first draw. Sales spread evenly over the month's days; an instalment, wages, tax and GST fall on their own days. The month's lowest cash is read from the day order. This gives the day a payment fails without modelling each sale.
- **Accounts** (a short chart, in `engine/data/sim/accounts.json`): cash; the working-capital limit; buyers owe (debtors); stock; owed to suppliers (creditors); each class of fixed asset and its depreciation; each term loan; the owner's money; drawings; profit kept; tax owed; GST owed and GST to claim; preliminary expenses; money to find. And the profit's heads: sales, each variable and fixed head the report has (`COST_HEADS`), depreciation, each loan's interest, the limit's interest, the guarantee fee, tax.
- **`cause`** says what the posting is (a sale, a collection, a purchase, a payment to a supplier, wages, an instalment's interest, an instalment's principal, tax, GST, a drawing, a draw on the limit). **`from`** names the typed inputs it came from (the price, the debtor days). The black box reads both.
- **A crash does not stop the flight.** What cannot be paid goes to "money to find" (as the report's cash need does today, D-UX-46) and the flight goes on, so later months can still be read. `crash` is the first day that account is above nil.
- **The loan** comes from `engine/loan.ts` and `engine/schedule.ts` as they are: holiday, capitalised interest, stages. Never a second schedule.
- **Rounding:** find where the report rounds (grep `docs/GOTCHAS.md` and `engine/util.ts` for round) before writing a line. The kernel keeps full amounts inside and rounds where the report rounds, or rule 2 fails by a rupee in the sixth year.

### 2. The conventions: as the paper, and as it comes

`engine/data/sim/conventions.json`, each entry with its reason, source, date and mark (`engine/sure.ts`).

- **As the paper** (the default for rule 2): each month of a year alike; use of the plant in yearly steps (`utilisation`); stock, debtors and creditors at their days of the year's figures (`days`); the limit fully used from the first sale (`wcUsed`); tax paid in its year; no drawings. These are the report's own stated assumptions in `engine/data/report.json`: read them from there, never retype them.
- **As it comes**, each switched on alone: the limit drawn only when cash needs it and repaid when cash is spare; use of the plant rising month by month between the yearly levels; advance tax on its four dates; GST charged on the invoice and paid the month after, before the buyer pays; wages on their day; seasons (SIM7). The dates of tax and GST are law: the `fetcher` reads each from its primary source before it is used (rules 8, 9, 13).

Stages 1, 2 and 4 of the walk read the paper's years, because the lender reads the paper. Stages 3 and 5 read "as it comes", because that is where cash dies. When the paper shows cash to spare and the flight as it comes crashes, that difference is the finding, said in rupees and by its convention.

### 3. The black box: four questions, four methods

```ts
// engine/sim/why.ts
drill(f: Flight, figure: FigureId, when: Period): { cause: CauseId; amount: number }[]      // adds to the figure, exactly
bridge(f: Flight, when: Period): { step: BridgeStep; amount: number }[]                     // profit to cash, adds exactly
reason(plan: Plan, f: Flight, o?: FlyOptions): Reason                                       // why it crashed
split(a: Plan, b: Plan, figure: FigureId): { input: InputId; amount: number }[]             // SIM5: why two plans differ
```

- **`drill`: what is this figure made of?** The postings behind it, grouped by cause. Exact.
- **`bridge`: why is cash not profit?** Profit after tax, plus depreciation, less the rise in stock and in what buyers owe, plus the rise in what suppliers are owed, less principal repaid, less drawings, less plant bought, plus money brought in or borrowed: the period's change in cash. It is an identity of the ledger, so the steps add up exactly. Test: they do, every month and every year of every fixture.
- **`reason`: why did it crash?** Three steps, and size is not one of them.
  1. **What is out of line.** Each cause in `engine/data/sim/causes.json` (an open list, rule 16) has a test on the flight's own figures:
     - *the cash cycle*: the money tied up in stock and buyers less suppliers grew by more than the cash the business earned over the same months;
     - *the loan is repaid faster than the plant earns*: a year's instalments are above that year's cash available as the DSCR counts it, and the tenure is shorter than the plant's life;
     - *long assets on short money*: fixed assets are above the owner's money and the term loans together;
     - *the slow start*: the holiday ends before the use of the plant reaches its level;
     - *drawings*: he takes more than is left after tax and principal;
     - *tax before the buyer pays* (as it comes only);
     - *the limit is too small*: the need at its peak is above the limit though stock and debtors would support more.
  2. **What cures it alone.** For each cause that is out of line, move its own lever (debtor days, tenure, own money, holiday, drawings, the limit) by bisection on the whole flight (`least` and `leastWhole` in `engine/util.ts`, as `engine/viable.ts` does) to the least move that removes the crash, within the bound his own facts or a dated rule allow.
  3. **The reason** is the out-of-line cause that cures the crash alone with the least strain (the move as a share of the typed figure, the measure `engine/fix.ts` uses). If nothing is out of line but a lever cures it: "nothing is out of line by itself; the cheapest cure is …". If nothing cures it alone, try pairs. If no pair does, the business does not earn: go back to stages 1 and 2.
  `Reason` carries the reason, its cure, the other causes out of line, and the bridge for the picture. The picture shows every drain by size; the sentence names the reason.
- **`split`: why do two plans differ?** Change the inputs from plan A to plan B one at a time, in every order, and average what each input added (the fair share over all orders). With up to 12 changed inputs that is every subset, 4,096 flights; above 12, a fixed-seed sample of 2,000 orders, said so. In both, the parts add to the whole change exactly. Test: they do.

### 4. The walk

```ts
// engine/sim/appraise.ts
appraise(plan: Plan, o?: { levels?: Levels }): Appraisal        // the first stage that fails is the verdict
```

| Stage | The question | Reads | Fails as | Levers offered |
|---|---|---|---|---|
| 0 | Do we have the facts? | the plan | what is missing (today's Needs) | none |
| 1 | Does the trade earn? | the paper's years | "Not viable": it loses money on its trade in a steady year (the first year at the plant's level use), before any interest | price, sales, materials, fixed costs |
| 2 | Does it earn enough, after every cost? | the flight with the loan as typed; and, for the cause, a flight with **no loan** and the mixes between | "Not viable": after every cost, interest and tax among them, the owner's money earns less than inflation (D-POL-43, D-POL-46) | by the cause. The trade's: price, sales, materials, fixed costs, the project's cost. The money's: less loan, a lower rate, a longer tenure, a smaller start |
| 3 | Does the profit become cash? | the calm flight as it comes | "It earns a profit, not cash" (D-POL-44), with `reason`, the amount short, the day and the cure | the lever of the reason found, then the others that cure it |
| 4 | Can it carry this loan? | the paper's years, the lenders' benchmarks (`engine/ratios.ts`) | "Viable, not bankable as asked" | loan size, term, holiday, own money, collateral |
| 5 | How far can things go wrong? | lines, envelope, checkride | never fails: it gives the room | none |

- **Stage 2's test** (Rahul, 02-12-2026: "viability means all costs accounted for", and "interest is an expense") is the owner's return on the flight with the loan as typed: his own money in; what is left for him after every cost, interest, principal and tax; the business's worth at the end. Its second computation: the promoters' route of `engine/worth.ts` on `projectReport(x)`; the two must agree.
- **Stage 2's cause** comes from a second flight, `fly(allOwn(plan))`, where `allOwn` replaces every loan with his own money (checked against `worthOf(projectReport(allOwn(x)), allOwn(x))`), and from the mixes between ("How much loan", below). **The trade:** no mix of own money and loan a lender would give makes it viable. **The borrowing at this scale:** it is viable with less loan; the page says the most loan it can take and the own money that needs. Trap: `worth.ts`'s *project* return on the plan as typed is another figure (it keeps the interest's tax saving); never test it for equality with the all-own return.
- **Inflation** is the hurdle at stage 2: 6% (Rahul's, stated) with the RBI's CPI beside, in `engine/data/appraise.json`. The flights are in each year's own rupees (prices and fixed costs grow by the typed growth), so the return and inflation are like for like. Trap: when the user typed nil growth in prices, say on the page that the plan holds its prices flat.
- **Symptoms belong to their cause.** When stage 1 or 2 fails, a current ratio below nil, a net worth below nil and a DSCR under 1 are listed under the cause, never as findings of their own.
- **Three ways a business dies, and the stages follow them:** it never earns enough to pay every cost, interest among them (1, 2); it earns but runs out of cash (3: the one the profit hides); it earns and has the cash but owes more than a lender will carry (4).
- When stage 1 fails, or stage 2 fails on the trade, **the nearest cure** is the line with the least strain that his own facts do not rule out: "it would earn at a price of ₹X a tonne; that is the nearest". If every line is ruled out, say so and give the nearest pair.
- **How much loan before it stops being viable** (Rahul, 02-12-2026: "Debt is also leverage so how much leverage can a business take before it becomes unviable"). The plan is flown at every mix, from all his own money to the lenders' least margin, on a grid, then by bisection between the two grid points where an answer changes. Four limits, each in rupees of loan and as a share of the project's cost:
  - **by return:** the most loan at which the owner's return, after interest, still beats inflation;
  - **by cash:** the most loan at which the calm flight as it comes does not crash (SIM3);
  - **by the bank:** the most loan the lenders' benchmarks pass (`engine/capacity.ts`, D-UX-353);
  - **by his odds:** the most loan at which his chance of running out of cash stays under the level he sets (SIM6).

  The leverage it can take is the least of these, and the page names the one that sets it. Beside it, the two figures that explain it: what the business earns on all the money in it (the all-own return), and what the loan costs a year after the tax its interest saves (the rate that sets the loan's draws against its interest, fees and repayments, less the tax the two flights differ by). Where the first is above the second, each rupee of loan lifts his return, and cash, the bank or the odds set the limit. Where it is below, each rupee of loan lowers his return, and the return sets the limit. **Never decide by that rule: fly the grid.** A subsidised rate, a holiday or the tax can turn it, and the owner's return need not move one way. When the scale needs more own money than he typed, say how much more and offer the smaller start (SIM5); never assume he has it (rule 14).

```ts
interface Leverage {
  allOwnReturnPct: number; loanCostPct: number;                                              // the two figures that explain it
  mixes: { loan: number; ownerReturnPct?: number; crash?: Crash; bankPasses?: boolean }[];   // the frontier's points
  mostLoan: { byReturn?: number; byCash?: number; byBank?: number; byOdds?: number };
  sets: 'return' | 'cash' | 'bank' | 'odds' | 'none';
}
```

```ts
interface Appraisal {
  stage: 'facts' | 'earns' | 'enough' | 'cash' | 'carries' | 'ready';
  viable: boolean; bankable: boolean;
  owner: { returnPct?: number }; allOwn: { returnPct?: number };
  cause?: 'trade' | 'borrowing'; leverage?: Leverage;
  stages: { id: StageId; passes?: boolean; evidence: FigureId[]; symptoms: RatioId[] }[];
  reason?: Reason;
  lines: Line[]; levers: LeverId[];   // only levers that can cure the cause found
  shows: BlockId[];                    // what the page and each paper show, in order (D-UX-410)
  story: { say: SentenceId; figures: FigureId[] }[];
}
```

### 5. The lines and the envelope

- **A line** is one figure moved alone, the rest as typed, solved on the whole flight by bisection, each worked a second way (break-even also by its closed form). Each carries up to four targets, so he sees the steps: **to stop losing money** (stage 1), **to beat inflation** (2), **to keep cash flowing** (3), **to meet the bank** (4).

```ts
interface Line {
  what: 'sales' | 'price' | 'materials' | 'fixed' | 'projectCost' | 'debtorDays' | 'creditorDays' | 'stockDays' | 'drawings' | 'rate' | 'tenure' | 'ownMoney';
  now: number; toStopLosing?: number; toBeatInflation?: number; toKeepCash?: number; bankLine?: number;
  ruledOut?: 'beyondCapacity' | 'belowNil' | 'aboveAll' | 'belowLeastMargin';
}
```

- **"Any project can be made viable, right?"** On paper, yes; so the engine never advises "sell more". It shows the gap between what was typed and what is needed, and rules a fix out only by his own facts: sales needing 130% of the plant he typed are "more than this plant can make", never "the market will not buy it". We believe what the user enters.
- **The envelope, in pairs.** For each pair in `engine/data/sim/envelope.json` (to start: sales with debtor days; price with materials; sales with the rate), a 41 by 41 grid of flights, the edge found by bisection along each row, drawn as a map with "you are here". One map is 1,681 flights: the breath.
- **The nearest crash, in every line at once.** From the plan as typed, 10,000 directions drawn by a fixed seed across all the lines; along each, bisection to the first point a stage fails; the shortest is the nearest crash. A second seed must name the same two leading figures and agree within the band the test states. Said by its two largest parts: "sales 7% down together with buyers 12 days later". The unit of distance is per cent of each figure as typed, said on the page; once he gives his ranges (SIM6), his ranges.

### 6. Weather: the checkride, history, his futures

```ts
interface Event { id: string; from: number; months: number; effect: { on: InputId | 'firstSale' | 'buyerFails'; by?: number; to?: number } }
```

- **The checkride** (`engine/data/sim/events.json`): buyers pay late; the largest buyer fails; materials cost more; the price falls; sales start late; the machine comes late; the rate rises; a slow season; a fixed cost jumps. Each flown alone, then every pair. For each: does it survive, the day cash runs out, the months of warning between the event and the crash, and the cure (`reason`). Sizes are our own choice, marked illustrative, until SIM16 gives each a size from public history.
- **Through history** (SIM16): public monthly series kept as dated files in `engine/data/history/`: consumer prices, the policy rate, wholesale prices by group, industrial production by group. His plan is started in every month the series cover and flown through what really happened. "Of 180 starting months, it survives 151; started in April 2019, it runs out of cash in June 2020." The rules that carry a series onto his plan (his materials follow their group's wholesale index; his rate follows the policy rate's change; his units follow his industry's production against its own trend) are stated assumptions shown on the page. It is a replay of what happened to units like his as a whole, never a forecast and never a judgement of his market.
- **His futures** (SIM6): ranges he gives for the uncertain inputs (More options), drawn by a fixed seed. A thousand in the breath; a hundred thousand in the wait. Every chance is said with its band ("27 to 31 in 100"), and a second seed must fall inside it: that is its second computation. The reasons futures crash are tallied by `reason` on a fixed sample of 500 crashed futures, said so: "of the futures that crash, two in three crash on buyers paying late".

### 7. Search: the best plan, the co-pilot

- **The best plan** (SIM5): everything the owner controls (own money and loan, term loan and working capital, tenure, holiday, the plant's size, building in stages, lease or buy, the credit he gives, what he takes home), each on its box's own grid within the lenders' tests, **every combination flown**. The answer is the plans no other plan beats on all three of: the owner's return, the room (the nearest crash, or his chance of running out of cash), and the money he must bring. He picks by his goal (SIM2). Each plan shown passes rule 7.
- **Building in stages** is valued by flying it through his futures: the second line added only in the futures where sales reach it. "Starting with half the plant cuts the chance of running out of cash from 31 to 9 in 100 and costs ₹X of return if all goes well."
- **The co-pilot** (SIM18): in a flight, each month, the moves he really has (draw or repay the limit, pay a supplier later within the days typed, prepay the loan, take less home, bring money in) are searched some months ahead across the checkride. It names the move that leaves the most room and what it is worth against doing nothing. On the twin it runs each night.

### 8. The twin after the loan (SIM11; the subscription)

- **The same ledger.** Figures read from his bank statements and GST returns, each with its page and line and confirmed by him (D-UX-44), become postings and replace the flown months. Plan against actual is then two ledgers compared, cause by cause.
- **It proves itself first.** The engine fits the plan's days, margins and seasons to his past (least squares, no chance in it), flies the past again and shows how near it came: "over 24 months it puts your month-end balance within ₹X on average". A twin that cannot fly his past says so and forecasts nothing.
- **Thirteen weeks ahead, by the day**; a warning when a line is crossed or a crash lies ahead, with the co-pilot's move; the renewal's CMA ready.

### 9. Three clocks, and the night

Rahul: a user can wait a few seconds for an answer. So nothing here is sized to what a page does at once.

| Clock | He waits | What runs | Where |
|---|---|---|---|
| **The touch** | under a tenth of a second | one flight: the picture follows his finger | the page |
| **The breath** | 1 to 5 seconds | the walk, the lines, an envelope map, the checkride, a thousand futures, a split | Web Workers on every core |
| **The wait** | 10 seconds to 2 minutes | a hundred thousand futures, every plan, the nearest crash, every start month of history | workers in the background, then the server |
| **The night** | hours | the twin: fit, fly everything again, the co-pilot, the warnings | the server |

- **One engine everywhere.** `engine/` is pure TypeScript, so the same code runs on the page, in a worker and on the server. Never a second engine for speed.
- **The answer develops.** The wait shows its first thousand flights in the breath with a wide band, and the band narrows as more land. It always shows the count ("flown 37,000 of 1,00,000"). Never a spinner without a count; never a figure that moves without saying why.
- **Kept by its name.** A job's hash (rule 5) is its key: asked again, it is read, not flown.
- **The server** (SIM17): Cloudflare (D-TECH-02). Read its limits as they are that day before choosing between a Worker, a Workflow, a Queue or a Container (skills `cloudflare:workers-best-practices`, `cloudflare:durable-objects`); never from memory. His figures leave the browser only on his yes; a job carries figures only, no name (rule 19).
- **Measured, 02-12-2026:** one whole report, worked twice, takes 1.7 ms in this container (a script over the `boxes` specimen). SIM1a sets and measures the kernel's own time for a fast flight; no row promises a time before it is measured.

### 10. Where AI sits (rule 12 stands)

No AI works or writes a figure. The story is the words file filled by the engine. One use is proposed and waits on Rahul (SIM19, "Ask your business"): he asks in his own words, in his own language; an AI turns the question into an engine query (typed changes to the plan, an event, the figure asked); the query is read back for him to confirm ("buyers pay in 60 days; two more workers at ₹15,000 a month"); the engine flies it; the answer is the words file's sentence. Any wording an AI adds passes a check like `engine/narrative.ts`'s, which drops a sentence holding a figure the engine did not return.

### 11. The proving ground: a second engine that tests the first

Rahul, 02-12-2026: *"Also develop a second engine that creates all kinds of cases for the modules, from one end to the other end of the spectrum and studies how simulator engine deals with those cases, whether it breaks or handles it fine or do we need to add more featues that we didn't thought of beforehand."*

A few named cases prove little. The proving ground makes businesses by the hundred thousand, runs every tool on each, and reports what it found. It lives under `engine/prove/`, pure TypeScript, and builds on what exists (`engine/laws.ts`, `tests/laws.sim.test.ts`, `tests/dscr.sim.test.ts`, `npm run sim`): extend, never copy.

```ts
// engine/prove/world.ts
worldOf(seed: number, o?: { kind?: KindId; at?: 'least' | 'usual' | 'most' | 'beyond' }): World   // one whole fictional business
inputsOf(w: World): { report?: ReportInput; dscr?: DscrCase; /* … one entry a tool, in the tool's own input type */ }

// engine/prove/study.ts
study(worlds: Iterable<World>): Finding[]
interface Finding { kind: 'breaks' | 'disagrees' | 'refuses' | 'silent' | 'jumps' | 'odd'; tool: ToolId; check: string; seed: number; least: World; count: number }
```

**It makes whole businesses, never loose fields.** A `World` is one fictional business: what it makes or sells, its scale, its margins, its days, its plant, its people, who runs it, its loans, its past years. Each tool's input is read from the same world, so the tools can be set against each other. Four ways to make them, each from a fixed seed:

1. **The ends.** Each fact at its least, its usual and its most, and one step beyond what is allowed; combined so that every pair of ends meets at least once (every pair, not every combination). `engine/data/prove/space.json` names each fact's ends: ₹1,000 to ₹5,000 Cr; nil to a 100% loan; one loan to twenty; a holiday of nil to 30 years; a margin from a loss to 95%; days from nil to 365; a first year of one month; growth below nil.
2. **The kinds.** Businesses as they come (`engine/data/prove/kinds.json`, an open list): a maker; a trader on a thin margin; a service with no stock; a seasonal unit; a job-worker paid late by one buyer; a plant-heavy unit; an expansion; a running business with books; a proprietor, a firm, a company. Each kind's ranges are our own, marked illustrative, until a public source gives them (rule 13). Never a real business, never anything from Rahul's office (rules 15, 19).
3. **The hunt.** From any case, a seeded search that climbs towards trouble: the largest difference between two computations, the slowest flight, the verdict nearest to flipping. This finds the edges nobody listed.
4. **The pairs that must agree.** For each case, changed copies whose answer is known without working it: every rupee times ten (every ratio and return the same, every rupee times ten); a loan cut into two equal loans (the same); the loans in another order (the same); every date a year later (the same, a year on); a higher price (profit never lower); buyers paying later (cash never higher). These need no outside answer, so they run by the million. Before adding a pair, prove it holds in lending maths (`money-maths-checks`): tax slabs break "times ten" for a proprietor, so that pair runs on a company.

**What it looks for**, each a named check:

- **Breaks:** a throw; NaN, ∞, −0, "₹-"; a negative where none can be (a "largest loan" of ₹-1,26,376); books that do not balance; a flight too slow for its clock.
- **Disagrees:** the kernel against its referee; fast against traced; a bridge or a split that does not add up; a line's two ways; two seeds; one tool against another on the same world (the DSCR tool on the report's own years must give the report's DSCR); a sentence against the verdict (`loan-cash-model`, rule 10); a breach of `engine/laws.ts`.
- **Refuses:** the engine says it cannot (Needs, Blocked), tallied by its reason. **The tally is the list of features we did not think of**, ranked by how many businesses need each.
- **Silent:** it answers and says nothing a person can use: a crash with no reason found, a verdict with no lever, every line ruled out. Each is a gap in an open list (`causes.json`, `events.json`).
- **Jumps:** a rupee's change in one fact that flips the verdict or moves a figure out of all proportion.
- **Odd:** answers far from every other (a return of 4,000%, a payback of two days), set out for a person to read: right and strange, or wrong.

**It measures its own reach.** "From one end to the other" is counted on the answers, not the inputs: every stage's verdict, every cause, every `ruledOut`, every convention, every event and every set of `shows` must be reached by some case. The report lists what no case reached: dead code, or a blind spot of the generator.

**What comes out:**

- **The least case.** Every finding is shrunk to the simplest business that still shows it (facts set back to their usual, one at a time, while the finding holds), so the session that mends it starts from a case a person can read.
- **Kept for good.** Each mended finding's least case goes into `tests/prove/kept/` and runs in every PR.
- **The report** (`npm run prove`): of N businesses, how many each tool handled, refused (by reason), broke (by check) and left silent; the reach; the least case of each finding. A short run on every PR from a fixed seed, inside `npm run sim`; a long run each night on fresh seeds (the night, section 9).
- **Rows from it.** A session reads the refusals and the silences and proposes rows to Rahul. That reading may use an AI; no figure is ever an AI's (rule 12).

**What it is not:** it never proves a figure right. Generated cases find breaks and disagreements; a figure is right only against a worked case from outside the model (rule 15). Both stay.

### 12. The examiner: a third engine that reads the answers

Rahul, 03-12-2026, after an outside AI read our note on his slider paper: *"I think we need an agent engine to analyse the results of the main engine so as to identify faults like chatgpt did. So we could have three engines, one the main engine second the engine for generating cases, third the engine for analysing the reports of main engine."* (D-TECH-133.)

**Three engines:** one flies the business (the tools today, the kernel from SIM1a); one makes businesses (section 11); one reads the answers.

**Why a third.** An answer can be right in three ways: the sum is right, the finance is right, the advice is right. Second computations and the referee hold the first; outside worked cases hold the second (rule 15); nothing holds the third. The price of ₹37,234 a tonne was right to the rupee, with every check green, and it was bad advice: one year of three months set the price for ten. The proving ground would not have found it: nothing broke, disagreed, or jumped.

**What found it, honestly.** No check, and not the outside AI: Rahul made a real case and did not believe a 49% answer; then his paper was read year by year and worked a second way. The outside AI was given that reading and explained it well. It also put the loan in January 2027 (typed: December 2026), could not say what moved the loan (his slider), and advised leaving the first part year out of interest cover, against Rahul's ruling of 10-11-2026 (D-UX-350), which it could not know. Told so, Rahul read its reasons again and changed the ruling (D-POL-47): the reader was right, and our note that "the ruling stands" was wrong. So: a reader is worth having; a reader fills gaps with a confident guess; a reader does not know what is settled; and a settled answer met by a reason it never weighed goes back to Rahul, once. The design follows from those four.

**Part one: the questions, as code** (`engine/prove/examine.ts`, pure TypeScript). The doubts an appraiser brings to a paper, each written once and asked of every generated business, by the hundred thousand, the same answer every run, at no cost.

```ts
examine(paper: Paper): Question[]                 // a Paper is what a tool returned for one World: its years, tests, targets, suggestions and sentences
interface Question { ask: QuestionId; tool: ToolId; year?: string; what: string; seed: number; least: World }
```

A question is a relation between figures the engine already returned, never a new figure by a new method. The first eight, each of which would have raised its hand on Rahul's paper:

1. **What binds.** For every target, suggestion, largest loan and verdict: the test and the year that set it. Raised when that year is a part year, or when the move it asks is many times what every full year needs.
2. **A part year carries its own months.** Each cost in a year of m months against m twelfths of a full year's. Raised when a cost is counted for more months than the sales (half a year's depreciation and a whole year's write-off against three months of sales).
3. **One kind of year, one treatment.** Each ratio's rule for a first and a last part year, side by side. Raised when two ratios treat the same kind of year differently with no decision named (the DSCR's average is met with and without the last part year, D-POL-25, and counts the first, D-POL-30; interest cover is judged from the first full year, D-POL-47: each decided, so each named, and the question is quiet).
4. **As typed, as printed.** Every fact typed is on the paper as typed, or with what moved it. Raised on 12 months typed and 13 printed.
5. **The order of things.** An instalment or interest due before the first sale, with no cash shown to pay it and no line saying so.
6. **Books and tax apart.** A rule the law gives for tax (half depreciation under 180 days) used in the books' profit: named.
7. **A suggestion reads what is on screen.** A fix worked from the typed figures while the sliders hold others (SIM1a's note (c)).
8. **Every figure names its maker:** typed, a slider, a stated assumption, or the engine. (The outside AI could not tell which moved the loan.)
9. **Twins define alike** (SIM23). The same named ratio from two tools on the same books is one figure. Raised when the report’s and the CMA’s current ratio, interest cover or debt to equity differ.
10. **What paid for the asset.** With a subsidy among the funds, the cost the tax depreciates is below the books’ by the subsidy’s share. Raised when the two are equal.
11. **Money moves on its date.** Each of tax, interest and GST: when booked, when paid. Raised when a due never shows owing at any year end and no line says why.
12. **One base for growth.** Prices and costs both in today’s rupees, or both grown. Raised when one grows and the other is held.
13. **Nothing grows alone.** Sales, stock and debtors up while the limit or its interest stays flat: raised, with the year the gap passes a tenth.
14. **Before the first sale, every cost lands once:** in an asset, in the five-year head, or in the year’s costs. Raised when one lands nowhere, or the head passes the law’s ceiling untested.
15. **A year is counted by one rule.** A year with no instalment of principal due that is still a counted year (a lump of holiday interest booked as principal): named.
16. **The words say what the code does.** Each rule’s sentence in a data file against the engine on a made-up case. Raised by `planning` rule 5 as it stood before SIM23.

Thresholds ("many times") sit in `engine/data/prove/examine.json`, ours, marked illustrative. Each question's own test is a made-up paper that must raise it and one that must not. The questions come out in `npm run prove`'s report beside the findings, each shrunk to its least case. A question is not a verdict: "right and strange, or wrong" is a person's call, and Rahul's when it is a lending rule.

**Part two: the reader, an AI** (for our work only, never on the site). It finds the doubts nobody has written yet. **By hand first, with a model from another maker** (Rahul, 03-12-2026: with the paper's text to paste into ChatGPT, "maybe the third engine is redundant"; part one is not, our own agent is for now): `npm run paper -- <case> --pack` writes one paper with the reader's brief as one text; Rahul or a session pastes it into an outside AI and brings its questions back through the three gates. Our own agent (`.claude/agents/examiner.md`, some dozens of papers a night) is built only when hand readings have found faults the coded questions missed, and on Rahul's word. **Not yet shown:** that an outside AI finds a fault from the paper alone; on 03-12 it was handed our reading. SIM22's first pack tests exactly that.

- **It reads the paper, never the code.** `npm run paper -- <case>` prints one business's paper as text: every typed fact, every stated assumption, the years, the tests, the suggestions, the sentences, as the borrower's download holds them. The reader sees only that, and reads as a lender's credit officer and a CA would: is each answer what the business needs, or what a formula forced?
- **What it reads:** any case Rahul makes himself, each finding's least case, and the odd ones; a few by hand, never a hundred thousand.
- **It returns questions, at most ten a paper,** each quoting the paper's own lines. It never hands over a figure to use (rule 12): where it works one to make its point, a script apart from the engine works it again before anyone acts (rule 15).
- **Then three gates.** (a) A grep of `docs/DECISIONS.md`: a question Rahul has already answered is dropped, with its id (lesson 10), unless the reader gives a reason the decision's own row never weighed; then it goes to Rahul once, beside his ruling and its reason (so D-UX-350 became D-POL-47). (b) The second working: a question that does not hold is dropped. (c) What is left is a bug (mend it), or a rule (one plain question to Rahul).
- **The ratchet.** Every question that holds is written into part one, with its least case kept in `tests/prove/kept/`. The AI is paid once for each class of fault; code holds it after that.
- **Why another maker's model:** it sees what ours does not, as a second route does in the maths, and by hand it costs nothing. A pack kept in the repo holds generated businesses only, which are fictional (rule 19). No paid API (Rahul, 05-12-2026, D-TECH-134): Rahul pastes each pack into ChatGPT himself and brings its answer back to a fresh session (the handoff's row READ).

**What it is not.** Nothing a user sees: no words or figures of the reader reach a page or a paper (rule 12). No judge of whether a figure is right (rule 15 stays). No replacement for Rahul making a real case: that found this one.

**What the outside reading adds to other rows.** A suggestion says what set it ("to keep interest cover at 1.50 in 2027-28, a year of 3 months' sales"): SIM4, and SIM1p for the price. One calendar of months under every tool: the kernel (SIM1a, SIM10). Its "leave the part year out of the cover but still pay its interest", and its books apart from tax: taken whole, D-POL-47, row SIM1p.

## The instrument: one living picture

Rahul: "a user interface to match the ambition". The page is not a report with charts. It is **one picture of his business working, that he plays and handles.** Use `show-dont-tell`, `smooth-flow` and `impeccable`; the `designer` builds it, the `critic` reviews it. The principle is an old one: a model of money you can watch flow. It is a principle to draw on, never a look to copy.

**The picture** (down the phone at 390 px; across the screen at 1440 px):

- **Sales** come in at the top, as wide as a month's sales.
- **Buyers owe** is a channel the money waits in; its length is the debtor days.
- **The cash** is a tank in the middle. Beside it, the **bank's limit**: a second tank that fills the first when it runs low, in the bank's colour.
- Out of the tank run the channels, each as wide as its rupees a month: **materials** (through **stock**, a pool as deep as its days, and **suppliers wait**, a channel as long as the creditor days), **wages and fixed costs**, **the bank** (interest, then principal), **tax**, and **his pocket**.
- **The plant** stands beside it and wears down a little each year: what the business eats of its capital (Rahul's point 9).
- Above it, once: **the verdict**, in a few words with its one figure. Below it: **time**, a bar of months to drag, and play.

**What he does with it:**

- **Watch.** He presses play. The months run, about two a second; the tank rises and falls. If it crashes, the picture stops on the day, the channel that caused it is marked, and one line says the reason. The first time the page opens on a finished case, nothing moves until he presses play (smooth-flow 1).
- **Handle.** He drags a channel longer (buyers pay later), pinches one (a cost falls), raises the source (a price). Each is one of his own typed figures changing in place: a control on the answer, never a new question (rule 17). The flight runs again under his finger (the touch).
- **Fly.** He takes the checkride by hand: an event comes as a card ("your largest buyer pays 45 days late"), the months run, and he answers with what he really has. Then the black box.
- **Debrief.** The story backwards from the crash, three sentences at most, each with its figure, each figure opening its `drill`.

**From it, on a tap, never stacked under it:** the lines (a gauge each); the envelope (the map, "you are here"); the money ladder; the frontier; the benchmarks; the papers.

**Lines that hold:** every width, depth, length and number is the engine's; motion moves only engine figures, never a number in between. The picture has a twin in words for a screen reader (the month, said in a table) and every handle is also a labelled slider for the keyboard. Under reduced motion the months step, they do not flow. WCAG 2.2 AA. The same picture, still, goes on the paper: a steady month, the tightest month, and the crash if there is one.

**The pictures that open from it** (each the engine's; from the first plan):

1. **The money ladder** ("what would that earn? What is inflation eroding?"): the same money in a savings account, a bank deposit, a government bond and the business, each after inflation; beside each, how fast it can be had back and at what cost (savings any day; a deposit any day less a penalty; a bond on a working day at the day's price; the business only when sold or wound up, if a buyer is found).
2. **Break-even:** sales and costs against the use of the plant, his use and the crossing marked.
3. **The lines:** a gauge each, where he is and where each target is, the room in rupees and per cent.
4. **The envelope:** the map of two figures, the edge, "you are here", the nearest crash.
5. **The frontier:** own money against the owner's return and the fall in sales it survives.
6. **The checkride:** a row an event: survives or not, the month, the months of warning, the cure.

## The flow (smooth-flow; D-UX-410)

The appraisal's `shows` decides the page and the papers alike:

- **Not viable, the trade (1, 2):** the verdict and its cause, on the picture; the lines; the money ladder; "Get the report anyway", marked not viable on these figures. Closed: benchmarks, what-if, scenarios, loan sliders, the schedule.
- **Not viable, the borrowing (2):** the verdict and its cause in one sentence ("it earns X% on all the money in it; the loan costs Y%; with this much loan your own money earns Z%"); the frontier with his mix and the most loan marked; the money's levers; the money ladder; "Get the report anyway". Closed: the bank's benchmarks, scenarios, the schedule.
- **Profit, not cash (3):** the picture stopped on the day; the reason, the amount and the cure; the lines that close it; then the benchmarks.
- **Not bankable (4):** the benchmarks once, then the loan levers.
- **Viable and bankable:** how much it can carry (D-UX-353), the room (envelope, checkride), the report.

The paper gains a first chapter, "Is the business worth doing?", the same pictures, still (`lender-documents`).

## The rows

Each in a fresh session on its own branch, **in this order** unless Rahul reorders. Effort: high, or Extra (Opus only: a Fable row runs at high, and goes higher only where it shows a gain). Model: Opus, or Fable where the row designs the money model others build on; chosen when the session starts and kept (rule 8). Every row: `brief-first`; a money row adds `money-maths-checks` and `loan-cash-model`; a page row adds `show-dont-tell` and `smooth-flow`. Every money row first names each accounting, tax or lending convention it adds or leans on, with its source, and says where it is not sure (SIM23). Every row ends with SIM0's walk on what it touched and, from SIM21 on, a proving run with the row's own checks added.

| Order | Row | Deliverable Rahul can open | Size, effort, model |
|---|---|---|---|
| 1 | SIM0 | The slider's score in view again, and the extreme-case walk | S, high, Opus |
| 1a | SIM1p | **A part first year, done correctly:** interest cover judged from the first full year, its interest checked in cash, pre-sales interest in the assets, books and tax depreciation apart (D-POL-47; wrong on the live site) | M, Extra, Opus |
| 1b | SIM23 | **The conventions read against their sources:** every accounting, tax and lending convention the engines use, marked right, wrong, a choice or not sure | M, high, **Fable** |
| 2 | SIM21 | **The proving ground:** how today's tools handle a hundred thousand generated businesses: what broke, what was refused and why, each with its least case | L, Extra, Opus |
| 2a | SIM22 | **The examiner:** eight questions asked of every generated business, and a paper's text Rahul can paste into an outside AI | M, high, Opus |
| 3 | SIM1a | **The Moradabad case flown:** the failing project told once, with its cause and the month by month behind it; the report still on offer | L, high, **Fable** |
| 4 | SIM14 | **The instrument:** the one living picture, Watch and Debrief, on the project report | L, Extra, Opus |
| 5 | SIM1b | The lines, the envelope and the money ladder | L, high, **Fable** |
| 6 | SIM3 | Profit is not cash: stage 3 as it comes, its reason, the days, the day it runs out | L, high, **Fable** |
| 7 | SIM1c | Leverage: how much loan it can take before it stops being viable, and what sets the limit | M, high, Opus |
| 8 | SIM4 | Stages 4 and 5: the benchmarks once, the loan levers once | M, high, Opus |
| 9 | SIM15 | The checkride, Fly, and the nearest crash | L, Extra, Opus |
| 10 | SIM2 | The owner's own return: drawings, payback, doubling, a goal solved backwards | M, high, Opus |
| 11 | SIM17 | The wait: workers on every core, the server, an answer that develops | M, high, Opus |
| 12 | SIM6 | His odds, from his own ranges: a hundred thousand futures | M to L, high, Opus |
| 13 | SIM5 | The best plan, start smaller, and why two plans differ | L, high, **Fable** |
| 14 | SIM16 | Flown through history | L, high, Opus |
| 15 | SIM7 | The year as it comes | M, high, Opus |
| 16 | SIM8 | Money he did not know he had | L, high, Opus |
| 17 | SIM9 | The lender's view before he walks in | M, high, Opus |
| 18 | SIM10 | The DSCR, the CMA and the projections on the same kernel | L, high, Opus |
| 19 | SIM11 | The twin after the loan (the subscription; Rahul's word first) | L, high, **Fable** |
| 20 | SIM18 | The co-pilot | L, high, **Fable** |
| 21 | SIM19 | Ask your business (Rahul's word on AI first) | M, high, Opus |
| 22 | SIM20 | The film of his own flight | M, high, Opus |
| 23 | SIM12 | What every user teaches the next | waits on the lawyer |
| 24 | SIM13 | For professionals | with PRO2 |

### SIM0: the score in view, and the extreme-case walk

**Done (SIM0's PR), the project report:** the score's cause and fix are in ledger PR-6 point 4; `npm run walk` (`scripts/walk.mjs`) walks the report's twelve cases. **SIM0b, done (13-12-2026):** CHK5 had deleted the walk, so SIM0b put it back as a tool, not a CI gate (D-TECH-141), with a `CASES` table per tool beside `REPORT_CASES` and the same `screen()` checks: `npm run walk` (every tool) or `npm run walk -- dscr 390` (one tool, one width). The tools: DSCR 11 cases, estimate 5, CMA 7, projections 8, eligibility 8, each at 390 and 1440 px, light and dark, seeded through the draft each tool keeps (`tests/draft-seeds.ts` gained `dscrExample` and `projExample`). It found one class, fixed: the projections rail wrote a loss as "₹-1,89,05,000" (now "−₹"). Seen by eye, for Rahul: the DSCR rail colours negative ratios green (average DSCR −2.12 with a loss every year) beside "Largest loan ₹0", and the profit read back as "-5 lakh"; the projections with nil sales say only "Still needed: answer it". The estimate and the CMA have no slider on the answer, so their walk checks the answer alone. Left from SIM0, two things the report's walk saw that its checks do not catch, for Rahul: with cash running out, the score shows negative ratios (short-term cushion −1.79, interest cover −2.29 on Moradabad), and the carry line's "year with the least to spare" (2036-37) beside the verdict's "cash runs out in 2029-30" reads as two answers (SIM1a tells the failing case once).

The plan as written:

The score pins at `bottom: var(--builder-bar-h)` (`Report.tsx`, near 1160); the height is read from the first `[data-builder-bar]` (near 386) and since UX1c-report there are two (`Report.tsx` near 749, `worked/Steps.tsx` near 90): read the visible one. Then the walk: absurd cases per tool (nil sales; a loss every year; a 100% loan; a ₹1,000 project and a ₹5,000 Cr one; a 30-year holiday; every benchmark missed; all met with a DSCR of 50; crores beside thousands; several loans; a part-filled case), at 390 and 1440 px, light and dark, each checked by machine: nothing covered by a pinned bar, no line wider than the screen, no NaN, ∞, −0 or "₹-", no negative "largest loan", no sentence against the verdict, no offer that cannot change the result; screenshots kept for Rahul. Project report first, then DSCR, estimate, CMA, projections, eligibility.

### SIM21: the proving ground

**Rahul opens:** a report of how today's tools handle a hundred thousand generated businesses: what broke, what disagreed, what was refused and why, what was left silent, each with its least case; and the first of them mended.

Section 11. It is built before the kernel so the kernel is born into it: SIM1a's referee then runs over every generated business, not four fixtures. First the world, the ends (way 1) and the pairs that must agree (way 4), on today's engines: the project report, the DSCR, the CMA, the projections, the eligibility. Then the kinds and the hunt. Every later row adds its checks, the answers it must reach, and its tool's reading of the world.

**Traps:** a generator that makes only sensible businesses finds nothing: keep "beyond" in. A check that needs the engine's own answer to judge the engine proves nothing: each check is a relation or a second route. When a finding is real, mend the engine, never the generator. When a case is truly not a business (a loan of no amount), the right answer is a clear refusal, and the check asks for that. Budget: mend the breaks that are a line each; list the rest as rows for Rahul.

**Built (05-12-2026).** `npm run prove` writes `docs/PROVE.md`: 1,00,000 made-up businesses through the report, the DSCR, the CMA, the projections and the eligibility, in about 27 minutes on four cores. The parts: the world (`engine/prove/world.ts`, ends in `engine/data/prove/space.json`, ten kinds in `kinds.json`, chance from `engine/sim/seed.ts`), the checks (`examine.ts`: the laws, one tool against another, figures put back, seven pairs), the study and the least case (`study.ts`), the hunt (`hunt.ts`), the report (`report.ts`). Every PR runs a short one (`tests/prove/prove.sim.test.ts`: nothing may break, disagree or jump unless `tests/prove/open.json` lists it) and the kept cases (`tests/prove/kept/`). The short run is one of the tests, so `npm run sim` stays the DSCR's.

**Mended, each with its kept case:** "₹-" in the CMA's and the projections' margin flag (now "−₹", one `rsText`); the report's promoters' money a crumb below nil on a loan of the whole cost; minus nil in the project's worth; a report with no sales said "the two computations disagree on bepSales" (now it asks for sales above 0, and a year with no sales has no break-even in either route); law T2's ceiling took no account of rounding at ₹10 lakh crore (`engine/laws.ts`).

**Rows from it, for Rahul's word** (counts in `docs/PROVE.md`; each a sensible business turned away, or an answer with no word):

1. **PROVE1 (S):** a holiday that ends before the first sale is turned away with "Figures for FY: an instalment falls due then" (the report and the DSCR’s plan; `engine/dscr.ts`, `plan`). The largest group of sensible businesses sent away for a reason they cannot read: say it in plain words, on its field, with its two cures (a longer holiday, a sooner first sale). SIM1p’s point 5 is this one. **Done in PROVE1 (12-12-2026)** on the report, where it bit (the DSCR’s start choices never pass the first instalment’s year): the need names the holiday’s field and both cures; the loan step’s misfit offers the sooner sale as a second tap. FIND2 (1) will project that year instead.
2. **PROVE2 (M, money):** "The two computations disagree … Please report this" on the usual business at 36% over 360 instalments, and on loans in hundreds of crores (the report, the DSCR, the largest loan). The closed-form second route loses its grip there. Find the figure and the route that drifts and mend that; never widen a tolerance blind. With it: law T14 (a loss set off, `engine/laws.ts`) breached five times by 4 paise on ₹1.5 lakh crore crore in 2064-65: its allowance takes no account of size, as T2’s did not. **Done in PROVE2 (12-12-2026)**: the engine's schedule carries the digits each month rounds away and grows its discount factors without a rounded 1 + q; the check values a late balance as the instalments still to come; the largest loan's crumb, T14 and question 9 allow for size as T2 does. Seven kept cases.
3. **PROVE3 (S):** the eligibility "waits for: income" when the business’s income is nil or a loss. It is not missing: say there is no income to count, and what would change it.
4. **PROVE4 (M):** speed. The DSCR’s largest loan takes 14 seconds with 40 loans and a 40-year holiday (both past the ends); the report’s largest loan carried takes four to five seconds on a sensible business, alone on a core. **Done in PROVE4 (12-12-2026)**: month names made once and the schedule and its check kept by their terms (frozen, each route its own); the least cases 1.6 s to 0.15 s (the DSCR) and 2.6 s to 0.8 s (the report), the same answers; none too slow over 1,00,000 businesses.
5. **PROVE5 (S, after Rahul’s word):** answered with no word: a holiday of 40 years (the DSCR and the report), a working-capital limit of twice the sales (the report); and a level missed with no change offered (the report, a few businesses). Rule 16 says flag, never restrict: a line on the answer. **Done in PROVE1 (12-12-2026)** for the holiday and the limit (`engine/odd.ts`); the level missed with no change offered moved to PROVE6.

Clear refusals, counted and left: a loan of no amount (the DSCR and the report both say so: the trap’s own case); variable costs at or above sales; a tenure past the cap; sales that start after the loan is repaid; the projections asking for a rate the books cannot give.

**One check of mine was wrong, and is mended in the check, not the engine:** "more profit, a smaller loan" fired by ₹3 on ₹60 crore. A rupee more profit in a holiday year the test leaves out uses up a rupee of loss carried, so a counted year pays a little more tax: the law, not a fault. The check now allows those rupees.

**Carried:** the report is read with typed sales only (products, an expansion and PMEGP wait); the books are one audited year (the CMA and the projections get no second or third); the eligibility is one of four loans (home, mortgage, vehicle, personal), a home ready to move in; the nightly run on fresh seeds waits for the night (section 9); "too slow" is five seconds a business.

**Carried from the one review (no MUST; 05-12-2026):** (1) four checks in `engine/prove/examine.ts` (the report against the plan: tax, cash available, debt service, the DSCR) read figures the report copies from the plan, so they can never fire: give each a second route, cash available rebuilt from the year’s own rows. (2) The ends repeat every 15, and the strides in use (the borrower by `index % 3`, a deep reading every 20th, the short run’s every 9th) miss some pairs of levels: pick by a hash of the seed. (3) The report differs a little by the number of cores (the hunt’s climbs, which businesses get the costly readings): fix the shards at four. (4) `site/src/report/Report.tsx` `SAID_AT`: "Sales in a full first year, above 0" is said at the status, not under the sales box. (5) `worldOf`’s seed product passes 2^53 above seed 33,93,263 (a night’s fresh seed): `Math.imul`. (6) The tools get nearly, not wholly, the same business (a full first year for the DSCR page and a part year for the report; the books’ tax a flat 25%; the eligibility takes the business’s profit as the owner’s income); no check leans on these today. (7) 11%, 25%, 10% and 5% typed in `world.ts` belong in `space.json`. (8) `same()` in `examine.ts` books a differing row count as a break; the "more profit" allowance (years squared) is looser than its cause.

### SIM1p: a part first year, done correctly

**Done (#371, merged 03-12-2026):** points 1 to 8. The Moradabad case at Rahul's settings: interest cover judged in 2028-29 at 1.1456; 2027-28's 1.16 on its 3 months shown, not judged; the interest before the first sale, ₹13,80,484 (13 months), in the building and plant by their cost; the price for 1.50 ₹26,431.76 a tonne exact, ₹26,450 on the tenths grid (sales 5.8% higher), "Set by interest cover in 2028-29". Point 5's cause: a 12-month holiday from a December 2026 draw ends with the December 2027 instalment, a month before the January 2028 sale; not mended (the holiday is the lender's term), said on the page and in 1.1 of the paper with the year whose cash pays it, and section 4 names both months beside the 13. Second computation: `tests/part-first.test.ts` `byHand`, year by year apart from the engine, every year to the rupee. Stated assumptions `beforeSales` and `booksAndTax` (`engine/data/report.json`, marked for review). Left: the DSCR page asks no tax depreciation of its own (open in `loan-cash-model`); an outside worked case of interest during construction with a part first year (rule 15).

**Rahul opens:** the Moradabad case at his slider settings on the project report. Interest cover is judged from 2028-29, the first full year of sales; 2027-28 reads "3 months of sales: shown, not judged", with its cover on its own months. The engine's price for 1.50 is the first full year's (₹26,345 a tonne on today's working; it moves a little under points 3 and 4, and the row works it twice), not ₹37,234, and the line says which year and test set it.

Wrong on the live site for any project whose first year of sales is short. **Rahul's word, 03-12-2026 (D-POL-47):** *"It's pre operating interest, I may be wrong for considering ICR with cash generation from business operations. Chatgpt has laid it out quite clearly, we need to do it correctly."* It changes D-UX-350's (2) and (3). His worry of 10-11-2026 was right ("interest has to be paid in those months too"); a ratio on book profit was the wrong instrument for it, the cash check is the right one.

**Build:**

1. **Interest cover is judged from the first full year of sales.** The part first year's is shown on its own months, named a part year, and sets nothing: not the verdict, the count of benchmarks met, the score of "Fix it for me" (`engine/solve.ts`), nor a suggestion (`engine/viable.ts`, `engine/fix.ts`). `docs/UX-OVERHAUL.md` §3.1 drew "part year, not judged" and was never built: read it first.
2. **Its interest is still owed, and still checked, in cash.** Cash running short stays judged in every year, the part year included; the DSCR counts the first part year as before (D-POL-30); the promoters' cash at the start is the provision for the months that do not yet pay their way (D-UX-350's own words, kept). A test: a plan whose first months cannot pay their interest fails on cash, with that reason, though its cover is not judged.
3. **Interest before the first sale goes to the cost of the assets it built,** shared by their cost, and comes back as depreciation; it leaves the five-year write-off. `loan-cash-model`'s row "Interest before an asset is first used", open for the report; build on the DSCR's `beforeUse` (`docs/TWINS.md`), never a copy. Sources read by rule 13, never from memory: the books (AS 16, Ind AS 23), the tax (s. 36(1)(iii), proviso).
4. **Books and tax apart in a part first year.** The books' depreciation for the months run; the tax's at half under 180 days (`firstYearDepreciation`, in the tax sum only). Two written-down values from that year on: the profit, the cover and the benchmarks read the books', the tax reads its own. Deferred tax is not modelled: a stated assumption, and `taxedAsBooked`'s line is reworded. The books' rule from its source (Schedule II to the Companies Act 2013).
5. **12 months typed, 13 printed,** and the first instalment (December 2027) before the first sale: find the cause; mend it, or say it on the paper with the cash that pays it.
6. **A suggestion names what set it:** the test and the year.
7. **Carry across, in the same PR:** the DSCR's, the CMA's and the projections' first part year, each named done, open or n/a in `loan-cash-model`'s table.
8. **The figures this moves:** `npm run map:take`, then every typed copy `npm run twins` names. Second computation: a script apart from the engine, year by year. Model-worked until an outside worked case of interest during construction and a part first year is found (rule 15).

**Traps:** two written-down values, never one adjusted; preliminary expenses that are not interest keep their five-year spread, a stated assumption; the tests D-UX-350 names were re-worked for "judged": re-work them, never loosen them; a part first year of eleven months is still a part year: say on the page what counts as full.

### SIM23: the conventions read against their sources

**Built and merged 03-12-2026 (#373):** `docs/CONVENTIONS.md`: 95 conventions, 28 right, 10 wrong, 46 a choice, 11 not sure; eleven questions for Rahul and twelve points for a CA in it; fix rows CONV1 to CONV4 (two more are LAW1’s and TAX1’s); questions 9 to 16 of section 12 are its fault classes. Mended: two sentences in `dscr.json`. Not opened, so their rows are "not sure": Schedules II and III, the Income-tax Rules, the CGST Act, the Nayak circular’s figures. Left: each "right" row’s source into its data file where it is not there yet (`report.json` cites Schedule II unread).

**Rahul opens:** one table in plain words (`docs/CONVENTIONS.md`): every accounting, tax and lending convention the engines use, what the engine does, what the source says, and one of four words: right; wrong (with its fix row); a choice (Rahul's, with my pick); not sure (for a CA).

Rahul, 03-12-2026: *"I think we are discovering bugs not in code but in financial mathematics, accounting etc. … these are things claude should be able to help with."* So far each such fault was found by Rahul working a case; the checks hold the arithmetic, never the accounting. This row reads every engine once as a CA and a credit officer would, **before the kernel is refereed against the paper** (SIM1a's rule 2 would otherwise make the kernel agree with a wrong convention, head by head).

1. **List them:** from `engine/data/report.json`, `defaults.json`, `dscr.json`, `ratios.json`, `engine/report.ts` and `loan-cash-model`'s table, its open cells first. The report's first, then the DSCR's, the CMA's, the projections', the eligibility's. Expect sixty to a hundred.
2. **Each one's kind and source:** the books (AS and Ind AS, Schedules II and III to the Companies Act 2013), the tax (the Income-tax Act), or lending practice (RBI's circulars, a published appraisal manual). Read by the `fetcher` after `npm run hosts` (rules 8, 9, 13): never from memory, never a figure from WebFetch.
3. **Where to look hardest:** periods (first and last part years); timing (when tax, interest and GST are paid against when booked); capital against revenue (pre-operative costs, interest during construction, trial runs); books against tax (depreciation, s. 43B, s. 35D, losses); working capital (the limit against drawing power, the margin, days on cost or on sales); what each ratio counts (instalments due within twelve months, unsecured loans, the promoters' own); growth (prices held flat beside costs that grow); subsidy.
4. **Out of it:** each "wrong" a row in the handoff; each "choice" one plain question to Rahul; each "right" keeps its source in its data file; each fault's class becomes a coded question for SIM22.

**Traps:** it mends only what is a line with its second computation; the rest are rows. A lender's practice differs by lender: flag, never restrict (lesson 16). Nothing from Rahul's employer (rule 20). Where sources disagree, or the reading is unsure, the word is "not sure": that short list is worth a CA's hour, Rahul's to arrange. An AI's reading of a standard can be wrong with confidence: this file's own note of 03-12-2026 told Rahul his ruling stood, an hour before he changed it.

### SIM22: the examiner

**Rahul opens:** `npm run prove`'s report with a new part, "Questions": how many businesses raised each of the eight, each with its least case; and one pack to paste into ChatGPT: the paper of the case as the engine stood before SIM1p, with no hint of the fault, to see whether an outside AI finds it alone.

Section 12. After SIM21, on its worlds. Order: `Paper` and `npm run paper` (one text of a tool's whole answer; the project report first, then the DSCR, the CMA, the projections, the eligibility); the eight questions with their two made-up papers each; the questions in the proving report; `--pack` and the reader's brief; the three gates written as steps for the session that takes a reading back. Our own agent is not in this row. **The proof it works:** on the engine as it stood before SIM1p (a kept paper of that shape), questions 1, 2, 4 and 5 are raised with nobody telling it where to look; and the outside AI, given only that paper, asks about the price (if it does not, say so plainly: then part two waits, and part one carries the engine).

**Traps:** a question that needs the engine's answer to judge the engine proves nothing: each is a relation, or names two figures side by side. A threshold tuned until today's papers pass hides the next fault: set it from the made-up papers. The reader given the code, or our notes, repeats our reasoning: the paper alone. A reader's figure is never used (rule 12). A question already decided is not put to Rahul again without a new reason (gate (a)); with one, it is, once. Budget: the eight and the first pack; new questions become rows.

**Built (05-12-2026).**

**What was built:**
- **The paper.** `engine/prove/paper.ts` holds the paper: one text of the project report's whole answer, its years, tests and suggestions, and the page's lines under it. `npm run paper -- <case> [--pack]` prints it (`scripts/paper.mjs`, `tests/prove/paper.run.test.ts`).
- **The eight questions.** They are in `engine/prove/questions.ts`. Their levels and the decisions that quiet them are in `engine/data/prove/examine.json`. Each question has a made-up paper that raises it and one that does not (`tests/prove/questions.test.ts`).
- **The proving report.** `npm run prove` asks the questions of every business. Its report has a new part, "Questions".
- **The reader.** The brief and the three gates are in `docs/READER.md`. The first pack is `docs/packs/moradabad-before-sim1p.txt`.

**Not carried, as planned.** The DSCR, the CMA, the projections and the eligibility papers come in a later row. Only the project report's paper is built.

**Proof, part one: it holds.** The kept paper from commit 1c1644a (`tests/prove/papers/moradabad-before-sim1p.json`) raises questions 1, 2, 4 and 5, and 6 as well. Nobody tells it where to look. Today's Moradabad paper raises none.

**A note on the old price.** The old paper's price is ₹37,250: 25,000 × 1.49, on the engine's 0.1% grid. Rahul's slider paper read ₹37,234.34. Both price a year of three months of sales.

**Question 2's rule.** In a part year, the new loan's interest is counted in months by its own schedule, back from the year's end. It is not compared with the next full year's interest: a loan repaid fast pays far less interest a month the next year, so that comparison would count too many months.

**The first run** (1,00,000 businesses, 1,717 s on four cores):
- Question 1 was raised by 787 businesses. Its least case is seed 640, a business with no money of its own (term loan 100% of the cost). Its sales suggestion is set by outside liabilities ÷ tangible net worth in 2026-27, a year of six months of sales.
- D-POL-47 frees only interest cover from a part year. Whether a part year's balance-sheet ratio may set a suggestion is a rule nobody has made, and it goes to Rahul.
- The other seven questions were raised by none.
- Questions 4, 7 and 8 read what a page and its download hold: a figure as printed, the sliders, and who made each figure. A made-up business has none of these. So in the run, question 4 reads only the engine's own schedule against the facts given, and questions 7 and 8 are asked only of a borrower's paper, through `npm run paper`.

**Proof, part two: the reader, half held.** ChatGPT read the pack (Rahul, 05-12-2026; kept whole in `docs/readings/chatgpt-moradabad-before-sim1p.md`):
- **The price.** ChatGPT raised it only in its closing, as a commercial doubt: can the business sell at ₹37,250? It never traced the price to its cause, interest cover in 2027-28, a year of three months of sales. So part one carries the engine, as the row said it would.
- **Unprompted, it found SIM1p's other half.** Its question 5 says interest before sales belongs in the assets' cost (AS 16), not in five years' write-off: D-POL-47 point 3. Its question 1 asks to reconcile the schedule's interest with the profit's.

Before ChatGPT, four blind readers read the same pack, with nothing else: two Opus, one Sonnet and one Fable. That is our own maker's models, not another maker's, and the project's CLAUDE.md was in their context.
- **The price.** All four asked about it first, and each tied it to 2027-28's three months of sales and its interest cover.
- **The gates.** Their other questions went through the three gates (worked again by a judge per reader, from the paper's figures; not yet by a second hand). The ones that held:
  - (a) The current ratio leaves out the term-loan instalments due within 12 months. Three readers found it: already CONV2 (`docs/CONVENTIONS.md` row 40).
  - (b) A working-capital limit of ₹50 L against a gap of ₹21 L, with idle cash every year. All four readers found it. A rule: CONVENTIONS rows 33 to 35 leave it open.
  - (c) Drawings nil for ten years. All four found it: CONVENTIONS Q7, already with Rahul. Beside it, a small bug: D-POL-08's assumption that the profit is the proprietor's only income is never printed on the report's paper.
  - (d) A price held flat while fixed costs grow 5%: CONVENTIONS Q6, already with Rahul.
  - (e) The project's IRR counts working-capital borrowing beyond the need as the project's own inflow. `engine/worth.ts` `own()` is not floored at nil. With it floored, the judges get 9.17% against 10.39% printed. A bug against D-POL-17; two judges confirm, one did not.
- **What did not hold or was already settled.** The collateral (D-UX-52, 53), materials at 60% of sales (D-UX-204), the project cost's parts (D-UX-14), and interest cover's basis (D-POL-47).


**Row SIM22b:**
- Mend (e), and print (c)'s only-income assumption on the paper, each worked again first (gate 2, by our own hand).
- Code each question that held (the ratchet, `docs/READER.md`).
- Take ChatGPT's ten questions (`docs/readings/chatgpt-moradabad-before-sim1p.md`) through the gates.
- Ask Rahul the two rules, once each: may a part year's balance-sheet ratio set a suggestion (question 1's 787), and should a working-capital limit far above the assessed gap be flagged (b)?

**Built (SIM22b, 05-12-2026):**
- **(e) mended.** `engine/worth.ts` `own()`: the business's own working capital is the gap less the limit, the limit counted only up to the gap; creditors above stock and debtors stay the suppliers' money. The promoters' end, read from the balance sheet's other side, still nets the whole limit. Moradabad: the project IRR 10.59% to 9.36%, its NPV at 9% ₹4,63,082.74, worked again apart from the engine by the secant method on the printed flows (the old flows give the printed 10.5877%); the promoters' 12.86% unchanged. The judges' 9.17% took other flows. Case R borrows less than its gap: unchanged.
- **(c) printed.** D-POL-08's assumption, the profit the proprietor's only income, is a stated assumption on every paper that taxes a proprietor at the slabs: the report, the CMA, the projections (`PROPRIETOR_TAX`, `engine/tax.ts`; `engine/data/defaults.json` `proprietorTax`).
- **Coded (the ratchet).** Question 9, the project's return counts only the project's money (e), its least case kept (`tests/prove/kept/worth-beyond-gap.json`, seed 140: 600 of the first 3,000 businesses before the mend, none after). Question 10, a limit far above the gap (b): over 1.5 times the largest full year's gap, asked until Rahul rules; 309 of 3,000 today, least case a limit of 50% of a full year's sales (3.11 times). Question 11, one base for growth (d): fixed costs more than two points a year faster than the price, asked until Rahul rules; none in 3,000 (the made-up worlds grow the two alike). Question 8 now reads the assumptions too: SIM1p's paper would have raised it on (c). Each with a paper that raises it and one that does not (`tests/prove/questions.test.ts`); today's Moradabad paper raises 10 and 11 only. (a) took no code: settled (CONV2).
- **ChatGPT's ten through the gates** (`docs/READER.md`, the readings): two small bugs held. Its 8, the security cover's working: mended, the annex prints each ratio's working from `engine/data/ratios.json`. Its 1, the 2027-28 interest of ₹12,70,423 split ₹9,55,720 before the first sale (in the cost) and ₹3,14,704 in the profit, worked again by hand at ₹1,06,191.06 a month: never printed, row SIM22c. Its 3 and 4 are (b); the rest settled or the borrower's evidence.
- **Rahul's two rules**, answered 05-12-2026: question 1, no (D-POL-49); (b), yes (D-POL-50).

**Row SIM22c:** the paper prints how each year's interest splits between the cost and the profit (ChatGPT's 1): beside the schedule, for a year that holds the first sale, the interest before it (to the assets' cost, D-POL-47) and after it (in the profit), each from the engine, adding to the schedule's figure. Also (READ, ChatGPT's 5 on the second pack): say beside the means of finance that the promoters' ₹1,22,21,676 carries the ₹13,80,484 of interest paid before sales start. S, high.

**Built (SIM22c, 05-12-2026):**
- **The split.** `idc.years` in `engine/report.ts`: each schedule year that bears interest before the first sale, `before` (to the assets' cost, or written off with the preliminary expenses when there is no asset but land) and `after` (in the profit), worked again from the closed form's months and from the profit's own interest on the new loan, each adding to the schedule's figure, else the report is withheld. The schedule (page and paper, one view) prints under the year "Of which before sales, to the assets’ cost" and "Of which after, in the profit and loss", or "All before sales" for a year wholly before. Moradabad, by hand at ₹1,06,191.06 a month: 2026-27 ₹4,24,764 (4 months), all before; 2027-28 ₹12,70,423 = ₹9,55,719 (9 months) + ₹3,14,704.
- **Casting, our own.** 9,55,719.54 and 3,14,703.68 each round to a rupee over the year's 12,70,423: `castToTotal` (`engine/util.ts`, new, for row CAST to take to every table) prints parts that add to their printed total, the rupee to the larger remainder; the "after" part then matches the profit and loss's 3,14,704. Left for CAST: across tables, 4,24,764 + 9,55,719 is a rupee short of the 13,80,484 the cost and finance print; no rounding serves all three ties.
- **The promoters' line.** Under the means of finance's total, never a part of it: "Within the promoters' contribution: the interest on the term loan before the first sale ₹13,80,484" (`idc.promoters`; none when the loan or an expansion's earnings pay it).
- **D-POL-51**, Rahul's answer to READ's rule: beside the DSCR over all borrowings, "In 2035-36 it is below 1.25, the level the DSCR above is held to; the verdict rests on the DSCR above …", judged on the exact figure (`lowMeets`); quiet when every year meets (a ₹10 L limit).
- **D-POL-52**, Rahul's answer to Q7: drawings asked of the user. Row DRAW below.
- **Carried:** the DSCR shows its interest before use as its own lines in the profit ("Add: holiday interest paid, part of the new asset's cost", DSCR8c); the CMA has no schedule (n/a). Held by `tests/interest-split.test.ts`.

**Row DRAW (D-POL-52):** a proprietor's drawings, asked. Rahul: "Let's ask it from the user." Today the report assumes none (CONVENTIONS row 39), so a proprietor whose only income is the profit (D-POL-08) draws nothing for ten years, and cash and net worth grow by money the owner must live on; every reader of the Moradabad pack asked.
- **Ask:** on the project report, a proprietor only, one field: what the owner takes from the business a month to live on (none is an answer). Rahul raised the count by one for a proprietor (rule 17): the site check's count moves with it. A firm's partners stay T13's (their salary and interest, under Expert).
- **Engine (gear-up):** drawings out of cash and the capital account each year, never the profit or the tax; flat in rupees as typed unless the session finds a stated assumption with a source (`engine/data/defaults.json`, shown with its reason). The DSCR's cash available for a proprietor: my pick, less the drawings, a line of its own ("Less: the owner's drawings"), as money taken home cannot repay a loan; it lowers the DSCR, so say so to Rahul in the PR. The promoters' return counts the drawings as money back to them; the project's return does not move. Every figure worked twice (`engine/report-check.ts`).
- **Paper and page:** the drawings a line in the cash flow and the balance sheet's capital; the basis annex says what was typed. The examiner: question 8's assumption check reads it; a coded question for a proprietor's paper with drawings neither typed nor said.
- **Carry (loan-cash-model):** the DSCR (a proprietor's profit is typed, drawings not asked: say so or ask), the CMA and the projections (the books' drawings, where typed). M, high, Opus.

**Built (DRAW, 05-12-2026):**
- **Asked.** One field for a proprietor, under "Who borrows": "What you take from the business a month to live on" (`fld-drawings`, "0 if none"); Simple asks it on its own screen after the borrower (`walk.ts`). Choosing a firm or a company rules it out (`choices.ts`, FLOW1). Not typed, the report lists it as needed (`DRAWINGS_NEED`, `engine/report.ts`) and stays provisional. The site check's count is 24, and 25 for a proprietor (`scripts/site-check.mjs`).
- **Engine (D-POL-54).** `ReportInput.drawingsMonth`: each year's drawings are the month's figure times the months of sales (`part`; all twelve in an expansion), out of the cash flow's uses and the capital account (`drawnToDate`, net worth less it), never the profit or the tax. The DSCR's cash available is less them on its own line, "Less: the owner’s drawings" (`ProjectionYear.drawings`, `DRAWINGS` in `engine/dscr.ts`, worked again by `planCheck`; the balance sheet again by `reportCheck`). Flat as typed, a stated assumption (`report.json` `drawingsFlat`): no sourced rate of rise found, so the later years err high if the owner takes more. The project's IRR adds them back; the promoters' counts them as money back, so neither moves (`engine/worth.ts`). The paper's cast (`engine/cast.ts`) carries the line.
- **Page and paper.** The DSCR, the cash flow and the balance sheet each get the line when there are drawings; the basis (section 4) prints "The owner’s drawings: ₹X a month, as typed" (or "None, as typed"); the flat assumption is printed whole with the others. Kavya's salon (example) takes ₹10,000 a month: its first-year DSCR 1.73 becomes 1.31 (4,91,854.01 − 1,20,000 = 3,71,854.01, ÷ 2,83,719.48), its average 3.13 becomes 2.71 (less 6,00,000 ÷ 14,18,597.40), worked again by hand in `tests/report-examples.test.ts`. The laundry and Moradabad stay at none.
- **Examiner.** Question 4 reads the drawings typed as a typed fact (the basis must print it); question 8 reads the flat assumption; new question 14 asks of a proprietor's paper that neither types nor names drawings. A firm or company keeps the "Drawings and dividends: None" assumption.
- **Held by** `tests/drawings.test.ts` (case R run by its owner, ₹40,000 a month from January 2027: 1,20,000 then 4,80,000 a year; profit and tax unmoved; cash available, net worth and cash less the drawings by a second route; both returns unmoved; an expansion's twelve months; the page's three lines; the Moradabad download quiet on questions 4, 8 and 14 at ₹25,000), `tests/prove/questions.test.ts` (question 14 each way), `tests/laws.sim.test.ts` (proprietors draw 0 to ₹60,000 at random). The proving ground's owners draw none (`engine/prove/world.ts`), so its kept cases keep their figures.
- **Carried:** the DSCR's engine takes drawings (`ProjectionYear.drawings`); its page does not ask them: row DRAW2. The CMA and the projections already take the books' drawings out of reserves and cash (`engine/cma.ts`, `engine/cma-ahead.ts`, `engine/projections.ts`), but their DSCR reads net profit before them: Rahul's call whether to take them out there too (it would lower every CMA DSCR with drawings).

**Row DRAW2:** the DSCR asks a proprietor's drawings. A proprietor's DSCR on the DSCR page counts all the typed profit as cash for the loan; under More options (rule 17: no new default question), "What you take from the business a month to live on", into `ProjectionYear.drawings` (the engine and `planCheck` take it already, DRAW), and until typed a stated assumption in `engine/data/defaults.json` saying none is taken out, shown with its reason. S, high, Opus.

**Built (DRAW2, 05-12-2026):** a proprietor on the DSCR page, plan figures, is asked under More options (Professional, beside "Who borrows") "What you take from the business a month to live on" (`fld-dscr-drawings`, the report's words); Simple changes it in place from its assumption line. The month's figure times twelve every year, the part first year's too (D-POL-05; `drawingsOfYear`, `engine/dscr.ts`), into `ProjectionYear.drawings`: out of the cash available on its own line, "Less: the owner’s drawings", never the profit or the tax. Not typed, `defaults.json` `drawings` says none is taken out; typed, `drawingsFlat` says they are held flat; a typed 0 is the owner's answer and lists neither; an unreadable entry is asked again. A firm or a company is not asked and what was typed is not counted. Held by `tests/dscr-page.test.ts` (case A′ as a proprietor at ₹15,000 a month: DSCR 1.32, 1.00, 1.22, 2.94 becomes 0.79, 0.64, 0.83, 2.08, average 1.41 to 0.93, worked again by hand). Own books (source 'own') are not asked: their past years are actual.

**Built (DRAW3, 06-12-2026, D-POL-56):** the CMA and the projections read the DSCR after drawings. Cash available (A) = net profit − the typed "Drawings or dividend" + depreciation + term-loan interest (`engine/cma.ts` `yearOf`); the second route is PBDIT + other income − working-capital interest − tax − drawings, adding nothing back (`engine/cma-check.ts`). The DSCR view (CMA and projections pages) shows "Less: drawings or dividend" after the add-backs when a year has any. The all-borrowings DSCR and the plan's levers follow; the sales lever leaves typed drawings as typed, the years ahead carry them as a share of net profit. Case K (tests/cma.test.ts): A = 20.2, 21.9, 23.2, 28 lakh, DSCR 2.24, 2.58, 2.90, 3.11. Case M (tests/cma-plan.test.ts) now misses the average and lowest DSCR, and its fixes were worked again by hand. **For Rahul:** the head is the same for a company's dividend, so a company's DSCR drops too (D-POL-59, Claude's pick: money paid to the owners cannot repay the loan, and one rule). Say if a company's dividend should stay in.

**Row SIM22d:** Rahul's two rules built. (1) D-POL-49: a part year's balance-sheet ratio sets no suggestion (`engine/ratios.ts` `diagnose`, `engine/capacity.ts`, `engine/solve.ts`; read how D-POL-47 keeps interest cover's part year out and do the same); the examiner's question 1 then quiet on its least cases, a test that the part year is still shown. (2) D-POL-50: the paper flags a limit above 1.5 times the largest full year's gap (the level in `engine/data/report.json` with its reason; the examiner's question 10 reads it, then `decided` with D-POL-50 once printed), the gap and the unused part's interest beside it, each worked twice; the page says it where the limit is asked (show-dont-tell). Carry (2) to the CMA if it shows a limit against a gap (loan-cash-model). S or M, high.

**Built (SIM22d, 05-12-2026):**
- **D-POL-49.** A part first year's current ratio, TOL/TNW, debt-equity, fixed-asset cover and security cover are shown on its own months and set no suggestion: `judgedYears` in `engine/ratios.ts`, read by `diagnose`, `engine/capacity.ts` and `engine/solve.ts`, as interest cover already was (D-POL-47); the DSCRs still count it (D-POL-30). The page's way line and the board read the same. Held by `tests/part-first.test.ts` (the part year shown, its TOL/TNW above the level, judged from 2027-28) and question 1's least case, kept (`tests/prove/kept/part-year-binds.json`, seed 640, the whole cost borrowed: its sales suggestion was set by TOL/TNW of 16.75 in six months of 2026-27; from 2027-28 it reads 4.48 and meets). The paper names each balance-sheet test's part year "shown", the DSCRs' "judged"; `engine/data/prove/examine.json` holds them decided, D-POL-49. A suggestion the part year used to set can now be lower.
- **D-POL-50.** `limitAboveGap` (`engine/report.ts`), the level in `engine/data/report.json` `workingCapital.aboveGap` (1.5 times, illustrative, with its reason). The gap worked twice (stock and debtors less creditors; each base times its days over 365), the unused part's interest twice (the unused part at the rate; the year's working-capital interest times one less the gap over the limit). Moradabad as the tests hold it: ₹50 L against ₹20,95,890 in 2028-29 (₹2,55,00,000 × 30 ÷ 365 by hand), 2.39 times, ₹29,04,110 unused, at least ₹2,61,370 a year at 9%. The paper says it once, a drawn bar of the limit against the gap and one sentence (chapter 6, and "In brief" when it composes; Word and Excel hold the sentence); the limit stands and no figure moves. The page shows the two bars and the line under the limit box (`rep-above-gap-flag`), walked at 390 and 1440 px, light and dark (the walk's Moradabad: 2.53 times a gap of ₹19,72,603 in 2029-30). Question 10 reads the level and is quiet once the paper prints it (decided, D-POL-50): the Moradabad paper raises question 11 only. Held by `tests/above-gap.test.ts` (either side of the level, no gap at all, a worked limit never flagged).
- **Carried:** the CMA is n/a (its limit comes from the turnover method, its bank borrowing typed); the projections are n/a (a year borrows only what it needs, spare cash repays first). `loan-cash-model`'s table has the row.
- **Not rerun:** `docs/PROVE.md` (1,00,000 businesses, about 27 minutes); the next `npm run prove` writes in both kept cases (SIM22b's `worth-beyond-gap` too).
- **Seen, not mended:** row SIM22e.

**Row SIM22e:** the paper's words on a typed working-capital limit. Chapter 6 says the limit's "size follows from the days of stock and creditors" even when the borrower typed it (the piece in `engine/data/report/library/money.json`); the proposal line drops "at X% a year" for a typed limit when the rate box is left empty. Each sentence from the case's own facts, both ways tested. Also (READ, ChatGPT's 4): beside a typed limit the paper prints the second method (₹12,57,534) and 20% of sales (₹51,00,000) and never says which the engine's own limit would follow (the lower, CONVENTIONS row 33): one line naming it. S, high.

**Built (SIM22e, 05-12-2026):**
- **The proposal's rate.** The row's cause was wrong: the rate box was not empty; the limit typed as "50 L" was read by `plainOf`, which takes plain numbers only, so the line thought no limit was typed and dropped "at 9% a year". It now reads the limit and rate the engine uses (`inputOf`); a simple report's empty rate box prints "at 10% a year, the term loan’s rate" (its stated assumption). Swept: no other amount read with `plainOf` (GOTCHAS).
- **Chapter 6** (`cost.wc` v3, `engine/data/report/library/money.json`): a typed limit reads "Its size is the borrower’s own. Worked out from the days of stock and credit in Chapter 11, the lower of the second method and the turnover method, it would be ₹2.05 lakh" (condition `wcTyped`: the limit more than a rupee from `workedLimit`; typed at the worked figure, it does follow from the days and says so).
- **Which the site's own limit follows** (ChatGPT's 4): under the paper's working-capital table, `besideLine` (`site/src/report/model.ts`): Moradabad "Worked out from the days, the limit would be ₹12,57,534, the lower of 75% of stock and debtors less creditors, ₹12,57,534, and 20% of a full first year's sales, ₹51,00,000. The limit applied for is the one typed, ₹50,00,000." Worked again by hand: 1,53,00,000 × 30 ÷ 365 = 12,57,534.25 of stock; 0.75 × (12,57,534.25 + 20,95,890.41) − 12,57,534.25 = 12,57,534.25; 20% × 2,55,00,000 = 51,00,000. The page draws the same two bars under the limit typed, the lower marked, with "Yours, as typed: ₹50,00,000" (`rep-beside`), walked at 390 and 1440 px, light and dark; the walk found nothing.
- **Held by** `tests/typed-limit.test.ts` (each sentence both ways: typed and worked, a rate typed and left empty, typed at the worked figure). Carried: the CMA and the projections have no limit worked from days beside a typed one (n/a); the DSCR asks no limit.

### READ: ChatGPT's reading of the Moradabad pack (05-12-2026)

Its answer kept whole: `docs/readings/chatgpt-moradabad.md`; the log line in `docs/READER.md`. Every figure it rests on worked again apart from the engine (a TypeScript script in the session's scratchpad, never ChatGPT's working): the schedule, the interest before sales (₹9,55,720 and ₹3,14,704 of 2027-28's, ₹13,80,484 in all), the tax's depreciation and every year's tax (new regime slabs, the rebate and its marginal relief, 4% cess), the all-borrowings DSCR (1.2288 lowest, 1.6235 average), interest cover (1.50 at ₹26,450, below at ₹26,425).

**Built (READ, 05-12-2026):**
- **Its 6, the tax: mended.** It held (a repeat of the first reading's 6, wrongly taken as settled by the assumption's sentence): the paper printed the profit taxed with no working from the profit before tax. The profit and loss now prints the bridge where the tax's depreciation differs from the books': "Add: depreciation in the books", "Less: depreciation the tax allows", then "Profit for tax" (`site/src/report/model.ts`, the DSCR's twin in `site/src/dscr/model.ts`). Moradabad 2027-28: 68,479 + 9,23,317 − 18,46,634 = −8,54,838; 2028-29: 2,40,039 + 35,61,365 − 34,29,463 = 3,71,941, as the script worked them. Coded: question 12, a download whose tax's depreciation is more than a rupee from the books' and never printed; a made-up paper each way, and today's Moradabad paper with the two lines struck raises it in 2027-28. Its least case is that paper (a generated paper's text is ours, so `tests/prove/kept/` cannot hold it).
- **Its 8, the collateral: mended.** The paper now says the property is "beside the project's assets", as the page does (`site/src/report/document.ts`, `model.ts`).
- **Its 9, the suggestions: mended in part.** The page says a smaller loan asks the promoters for more; the pack did not. `engine/prove/paper.ts` now carries it: "the term loan: ₹99,89,873 instead of ₹1,41,58,808, the promoters bringing ₹37,62,464 more" (₹1,59,84,139.62 − ₹1,22,21,675.78, by hand). ChatGPT's ₹41.69 lakh was its own working. Whether a price rise is real is the borrower's evidence (D-UX-52).
- **Its 4 and 5:** scope added to SIM22e and SIM22c above.
- **Its 10, a rule:** over all borrowings the lowest year's DSCR is 1.23, below 1.25, and the paper says nothing beside it. Asked of Rahul (`docs/OWNER.md`).
- **Dropped:** 1 (D-UX-188), 2 (the borrower's evidence), 3 (D-POL-17; the paper names the hurdle), 7 (CONVENTIONS Q7, with Rahul).
- **Our own, at gate 2:** fifteen places where printed parts miss their total by ₹1 (row CAST).

**Row CAST:** printed parts add to their printed total. The script found fifteen ₹1 misses on the Moradabad paper: the loss carried in 2028-29 (₹4,82,896 against 8,54,838 − 3,71,941 = 4,82,897), profit before tax in four years, profit after tax in three, cash in one, the term loan's balance in six. Each figure rounds alone; a lender's casting check fails on every one. Round so the parts and the total agree as printed (the largest remainder to the largest part, or the total read from rounded parts), in the report, the DSCR and the CMA; then a coded question, a printed table whose parts miss their total. S or M, high.

- **Built (CAST, 05-12-2026):** `engine/cast.ts` casts the report as printed: each flow the running total rounded less the last (`runCast`), each total the sum of its printed parts, each balance last year's printed balance plus this year's printed flows, the interest cut at the first sale so the schedule, the cost and the profit tie (9,55,720 and 3,14,703, worked by hand in `tests/interest-split.test.ts`). The page, paper, Word and Excel print the cast (`preview`, `specimen.ts`); the exact report stays for every engine check (`viewOf`'s `exact`). It is checked as made: no figure more than `within` (₹6) from the engine's, assets equal to liabilities, else the report prints as before (past about ₹10¹³, where a float no longer holds a rupee).
- **Built, the proof:** a lender's pencil (`engine/prove/footing.ts`) casts every table of a paper: the Moradabad paper missed in 69 places, now none (`tests/cast.test.ts`, with the proving ground's businesses). The examiner's question 13 (`engine/prove/questions.ts`) names a table whose parts miss their total, once a table. The cash short said in words is the cash row's lowest printed figure (₹48,67,333 in `tests/report-page.test.ts`).
- **Built, side effects:** a level EMI's debt service may print a rupee apart from year to year (23,01,016, 23,01,017), as the balance stays true to the rupee. Chapter sentences (`engine/report-compose.ts`) still read exact figures and may differ by ₹1 from a table: CAST2.

**Row CAST2:** the DSCR and the CMA cast like the report. The pencil on the DSCR example paper finds nine misses: cash available in 2030-31 and 2031-32, debt service in 2029-30, the Total column of tax, profit after tax, cash available and principal (12,00,000 printed against parts making 12,00,001), and the schedule's balance in 2029-30 (4,59,820 against 4,59,819). The CMA paper is not yet cast or checked. Take `castReport`'s way (`engine/cast.ts`) to the DSCR's statement and the CMA's years, the exact figures kept for the checks; the report's chapter sentences to read the cast. The pencil (`footing.ts`) itself cries wolf twice, found by CAST's review: a schedule balance with a holiday's interest added to the loan (it reads last year's balance less the principal), and the DSCR's Total column, which adds only the years counted (242 of 1,788 proving-ground reports): teach it both before question 13 reads the DSCR paper. S or M, high, Opus.

- **Built (CAST2, 09-12-2026):** `engine/cast-dscr.ts` casts the schedule (interest, principal, interest added and released by rule 1; each balance last year's printed one with the printed draws and interest added, less the printed principal) and the statement (each line by rule 1, the new loan's interest and principal read off the schedule's printed lines, the subtotals and the Total column the sums of their printed parts); `engine/cast-cma.ts` re-runs the CMA's analysis on whole figures, the turnover method worked again from the printed rows. Each falls back to rounding alone when a printed figure strays past `within` (7 of 1,280 extreme worlds, figures past ₹10¹⁶). The report's composer reads `castReport` for its sentences and Annex A.5. The pencil was taught the two false alarms named above and the CMA's forms (II to VI, each total and each figure carried from one form to another). The rounding notes now say each total adds the figures printed and the ratios use the exact ones. Found and left open: CAST3.

**Row CAST3:** with a holiday whose interest is paid in one sum at its end (`lump`), the LLP example's schedule prints 16,68,393 at the end of 2027-28, which the pencil cannot reach from last year's balance less the principal: the lump (1,10,000) carries the holiday's interest owed and no line says so. There before CAST2. Settle which is right (a line for the lump on the schedule, or the pencil reading it), then make the paper and `tests/cast-papers.test.ts` hold it. S, high, Opus.

- **Built (CAST3, 12-12-2026):** settled for a line on the schedule, as a lender with a pencil can reach a balance only from what is printed; the engine was right (the interest owed sits in each year end's balance until the one sum pays it, and that sum is principal repaying it, D-POL-29). Chapter 4 gives a lump holiday its own table under the year by year, "Interest owed in the holiday": owed in the year, paid in one sum, still owed at year end (`p.added` with `lump`, `site/src/dscr/model.ts`; `schedulePart`, `site/src/dscr/document.ts`), in its own words, never "added to the loan" (review of #327). The note over the year by year now says each balance adds the interest added or owed in the year. The pencil (`engine/prove/footing.ts`) reads either table. The LLP by hand: 20,00,000 × 11% ÷ 12 = 18,333.33 a month; 91,667 owed by March 2027, 18,333 in April, the one sum 1,10,000: 20,91,667 + 18,333 − 4,41,607 = 16,68,393. Tripadi: 4 and 8 months × 3,16,725 = 12,66,900 and 25,33,800, paid 38,00,700. Held by `tests/cast-papers.test.ts` (every DSCR example with a lump holiday foots; the LLP's lines; a rupee moved in the owed table caught) and `tests/dscr-document.test.ts`. Carried (the review's SHOULDs, both older than CAST3): (1) a loan drawn in stages with a draw in a later year breaks the year by year's rule ("each balance is last year's … less the principal"), on every holiday kind: the note and the pencil (`engine/prove/footing.ts`) both need the later draws (LLP, lump, drawn Feb 2027, 30% more in Apr 2027: 17,92,213 printed, 11,92,213 by the rule, the 6,00,000 draw); (2) the owed table's "Still owed" is on no page view, and `sourcesOf` passes any figure in `p` (MINOR). **For Rahul (law):** a holiday's interest owed and paid in one sum is never added to the loan, so it may be deductible in the year it accrued when paid by the return's due date (s.37(3) of the 2025 Act, the 1961 Act's s.43B proviso; `docs/LAWS-DRAFT.md` T5), not in the year paid as the engine and the paper say (`releasing`, `engine/loan.ts`): the LLP's 91,667 of 2026-27, paid April 2027, would move to 2026-27. Tripadi's sum, paid after the due date, stands. Asked in `docs/OWNER.md`.

### SIM1a: the Moradabad case flown

**Rahul opens:** the project report's check page on the Moradabad case. One verdict, "Not viable", with its cause in one sentence and its nearest line; under it the cash month by month as a plain film he can play (bars, the tightest month marked; SIM14 replaces it with the instrument); "Get the report anyway". The ratios, what-if, scenarios, loan sliders and schedule are closed.

**Build, in this order, and stop to test after each:**

1. `engine/sim/plan.ts`, `kernel.ts`, `ledger.ts`, `engine/data/sim/accounts.json`, `conventions.json` (the paper's only). Rule 1's test.
2. `engine/sim/referee.ts` and its test over the three specimens (`specimenInput('snacks' | 'laundry' | 'boxes')`, `site/src/report/specimen.ts`) and Moradabad, then over the proving ground's businesses (SIM21): rule 2, head by head. **Do not go on until this is green.** If a head will not agree, the difference is a finding: name the convention that causes it, never a tolerance.
3. Fast and traced (rule 4); time a fast flight and write the figure in this file.
4. `engine/sim/why.ts`: `drill`, `bridge`, and `reason` for a crash in the paper's flight. Their adding-up tests.
5. `engine/sim/appraise.ts`: stages 0, 1 and 2 fully, with stage 2's cause (the trade or the borrowing) and `Leverage`'s limit by return (its other three limits come with their rows); 3, 4 and 5 return "not yet walked". `engine/data/appraise.json`: inflation 6% (Rahul's, stated) with the RBI's CPI beside, fetched by the `fetcher` after `npm run hosts` (rules 8, 9). `engine/data/sim/words.json` for the story.
6. The page renders `shows`. `worth`'s status line (`engine/data/report.json`, "it never changes the verdict") changes with D-POL-43.

**The fixture:** the Moradabad case, with a second computation written apart from the engine (a TypeScript script: the first twelve months by hand, and the year's totals). Its inputs, from Rahul's four screens of 03-12-2026 (ledger PR-6 point 34; invented, D-BIZ-43), as typed:

- **The business:** a proprietor; no government scheme; the loan backed by property; the collateral's market value ₹2,00,00,000.
- **Cost of the project:** building and civil works ₹50,00,000; plant and machinery ₹2,00,00,000.
- **Means of finance:** term loan ₹2,00,00,000; the rest the promoter's.
- **The term loan:** 9% a year; 10 years in all: a holiday of 12 months, then 9 years of instalments (108); an EMI every month.
- **Production and sales:** one line, stainless steel handicrafts, 100 tonnes a month at full running, at ₹25,000 a tonne.
- **Use of the capacity:** 60% in 2027-28, 70% in 2028-29, 80% from 2029-30.
- **Costs:** materials and other variable costs 60% of sales; fixed costs ₹60,00,000 in a full first year, growing 5% a year.
- **Working capital:** the limit ₹50,00,000, as typed; 9% a year.
- **The page's stated assumptions, as shown** (it said nine; eight were in view): interest in the holiday paid each month; stock, debtors and creditors 30 days each; the limit fully used; no drawings; tax paid when due; a year's loss set off later; the profit the tax sees as the books give it; the price a unit held flat.
- **What the page then showed, for the fixture to reach, never to type:** interest on the term loan before sales start ₹19,50,000; total cost ₹2,69,50,000; the promoter's contribution ₹69,50,000 (25.79%); 7 of 8 benchmarks missed, stock and dues −1.79 against 1.10; cash runs out in 2029-30.
- **Left out on purpose:** the business's name, the lender's and the preparer's on the screens. No figure rests on them (rules 19, 20).
- **Not on the screens, Rahul's word of 03-12-2026:** the loan is first drawn in December 2026; sales start 12 months after it. Anything else the engine needs and this list lacks: **ask Rahul; never guess one** (rule 14).

**Rahul made the Moradabad case viable himself, 03-12-2026:** with the sliders, more sales, a higher price a tonne, lower fixed costs and a smaller term loan, every benchmark but interest cover met; then, keeping his slider moves, the engine's suggestion ("price from 25,000 to some 37,000 a tonne") met the last. Rahul: *"It behoves us to think that the engine could not figure it out, turns out those sliders were a real value add."* What it means here: (a) a failing verdict leads into the sliders ("Try to make it work"), closed but one tap from the verdict, never dropped; (b) the engine's suggestions (`engine/viable.ts`, `engine/fix.ts`) move one lever at a time with the rest as typed, so they ask for one large move where several small ones do it: the combined search is SIM5's, and SIM4 offers the smallest joint move it can find; (c) check whether the suggestion reads the sliders' state: `viableOf(s)` (`site/src/report/model.ts`) works on `inputOf(s)`, the typed figures, while the sliders are `Levers` until "Use this"; "from 25,000" may be the typed price under a slider-raised one. His paper of 03-12-2026 gives them (kept out of the repo, rule 19): term loan ₹1,41,58,808 (from ₹2,00,00,000), use 85% every year (from 60, 70, 80), fixed costs ₹45,24,000 (from ₹60,00,000), and the engine's price ₹37,234.34 a tonne (from ₹25,000); everything else as typed. **What it shows:** the price is set wholly by interest cover in 2027-28, a year of 3 months' sales that carries half a year's depreciation (₹17,50,000, the tax's half rate under 180 days) and a full year's write-off of the pre-sales interest (₹2,76,097): PBIT ₹6,40,806 ÷ interest ₹4,27,204 = 1.50 exactly. The first full year needs only ₹26,345 a tonne for 1.50, 2029-30 ₹25,411; 2027-28 with depreciation and the write-off by time, ₹26,626 (worked a second way, a script apart from the engine, matching the paper to the rupee). The DSCR leaves the last part year out; interest cover counts the first. Answered by Rahul the same day (D-POL-47): interest cover from the first full year, the part year's interest checked in cash, the books by the months run. Row SIM1p. Also: the paper says 13 months from the loan to the first sale, Rahul's word was 12; the first instalment (December 2027) falls before the first sale.

**Traps:** the report's yearly conventions hide in several places (`wcUsed`, `days`, `utilisation`, tax paid in its year, the preliminary spread, interest before the first sale): list them from `engine/data/report.json` and `engine/report.ts` before writing the kernel. The first year is a part year (`monthsToStart`). An expansion mixes today's business with the new line: the kernel refuses it for now, as `engine/worth.ts` does, and says so. Carry each maths change into `loan-cash-model`'s table.

### SIM14: the instrument

**Rahul opens:** the same page with the living picture in place of the bars: Watch and Debrief, on a phone and a desktop, the Moradabad case and one that passes. Publish a before and after first (brief-first). Handle (dragging) comes in if it is real by the budget; if not, it is SIM14b, never a faked drag.

Draw from `Flight` only: each channel's width from a month's postings by cause, the tank from `close.cash`, the channel lengths from the days. Start from "The instrument" above and from a fresh drawing, never from today's page with effects added. Canvas or SVG: pick by a measured frame rate on a mid phone at 390 px; state it in the PR. The text twin and the keyboard sliders are part of done, not a later row.

### SIM1b: the lines, the envelope, the money ladder

`engine/sim/lines.ts` (on `least` and `leastWhole` in `engine/util.ts`; `scaled` and the room search of `engine/viable.ts`; each line's second way; break-even by its closed form), `engine/sim/envelope.ts` (the pair maps; the nearest crash with its two seeds), `engine/data/sim/envelope.json`. The ladder's rates in `engine/data/appraise.json`: savings, a deposit and a government bond with their liquidity, fetched by the `fetcher`, never Rahul's employer bank (rule 20); the lenders' least margin, dated, marked unverified until confirmed. The days are still the report's stated 30, so the day lines show as "assumed" until SIM3.

### SIM3: profit is not cash

"As it comes" switched on, one convention at a time, each with its difference from the paper shown. Stage 3 in full. The days (30, 30, 30 today: `days` in `engine/data/report.json`) become lines he can move; what a day of stretch ties up and what it costs at the limit's rate; the day cash runs out. `reason` with every cause in section 3. The month view `engine/report-month.ts` (first year only today) is retired into the kernel once the Professional report's monthly chapter reads the flight and its own tests pass. D-POL-44, as amended by D-POL-45.

### SIM1c: leverage, and how much of it the business can take

Rahul: *"The capital structure adds another expense but it also allows the businessman to scale up so now his return on equity increases manifold."* And: *"Debt is also leverage so how much leverage can a business take before it becomes unviable."* `Leverage` in full (section 4): the frontier of every mix, the owner's return against the nearest crash, his own mix marked; the limits by return, by cash and by the bank, and the one that sets the most loan (the limit by his odds joins in SIM6); the all-own return beside the loan's cost (the Moradabad case: the project earns −5.9% a year and the owner's money −78.7%). *"No bank in the world will give 100% project finance"*: a plan below the least margin is told so.

### SIM4: stages 4 and 5, each thing once

The benchmark table, the ratio sentences and the charts become one block; what-if, scenarios and "Make it work" become the lines and the loan levers; the suggestion moves several levers together, the smallest joint move first, beside the one-lever answers (Rahul's Moradabad sliders, SIM1a); the walk counts the verdict once a page.

### SIM15: the checkride, Fly, the nearest crash

`engine/data/sim/events.json`, each event alone and in pairs, the survival table, Fly on the instrument, the nearest crash in every line. The page says each size is our own until SIM16.

### SIM2: the owner's own return

Drawings (not in `engine/report.ts` today) under More options (rule 17), the rest kept in the business. Payback plain and after inflation, "doubles your money in N years", and a goal set on the answer ("double in 5 years", "₹50,000 a month to take home") solved backwards into the lines: a control on the answer, not a new question.

### SIM17: the wait

A pool of Web Workers running fast flights; the job's hash and its store; the developing answer with its count and band as one shared part every later row uses; then the server for what a phone should not carry. Section 9. Deliverable: the nearest crash and a hundred thousand flights of the checkride's pairs, on a phone, with the count running.

### SIM6: his odds

Ranges under More options; futures by seed; the chance cash runs out, the chance he doubles in N years, the spread of his return, the reasons futures crash. His uncertainty, never a market forecast.

### SIM5: the best plan

Section 7 and `split`. Trap: the count of combinations multiplies fast; state the grid and the count on the page, and cut a grid coarser before cutting a lever out.

### SIM16: through history

Section 6. Every series a dated file with its source, read by the `fetcher` from its primary publisher after `npm run hosts`; none from Rahul's employer bank. Then the checkride's sizes take their figures from these files.

### SIM7 to SIM13, SIM18 to SIM20

- **SIM7, the year as it comes:** seasons, GST on the invoice before the buyer pays, advance tax dates, wages on the first: the tightest day and what carries it.
- **SIM8, money he did not know he had:** credit guarantees, capital and interest subsidies, the MSMED Act's 45 days and s.43B(h): each in a dated file with its source, applied where the case qualifies; shared with LAW1.
- **SIM9, the lender's view:** the credit officer's tests, the loan it can carry, tenure, margin and collateral: a brief for any lender (D-BIZ-01).
- **SIM10, the other tools:** the DSCR's, the CMA's and the projections' stage 1 reads the books (a running business that does not earn); stage 3 is the CMA's heart; eligibility (FOIR) has no stages 1 to 3.
- **SIM11, the twin:** section 8. Joins SUBS.
- **SIM12, what every user teaches the next:** with consent and stripped of who they are, each industry's real margins, ramps and days; privacy (rule 19, DPDP) decides whether and how.
- **SIM13, for professionals:** a CA or DSA runs every client as a simulator.
- **SIM18, the co-pilot:** section 7.
- **SIM19, ask your business:** section 10.
- **SIM20, the film of his own flight:** a short film of his plan's years, drawn from his `Flight`, his to keep and share (`film-craft`).

Carry each maths change across in `loan-cash-model`'s table, each repeated part in `docs/TWINS.md` (whose TWIN rows are another thing).

## Every point Rahul made, and where it is built

| Ledger PR-6 | Rahul (short) | Row |
|---|---|---|
| 1, 6 | a barrage of text; the verdict page a UI nightmare | SIM1a, SIM14, SIM4; SIM0 walks it |
| 2, 13 | viable first, whatever the capital structure; inflation-beating after every cost | SIM1a: stage 2, the owner's return after every cost, interest among them, with its cause (the trade or the borrowing); D-POL-43, D-POL-46 |
| 3 | why offer options irrelevant to a failing project? | SIM1a (`levers`, `shows`), SIM4 |
| 4 | the benchmarks hidden behind another palette | SIM0 |
| 5 | extreme and edge cases, every module | SIM0, then every row's walk |
| 7, 10, 18 | what would make it viable; the thresholds never breached; any project can be made viable | the lines and the envelope: SIM1b, SIM3, SIM4 |
| 8, 11 | debtors stretching eat the profit; the cash conversion cycle kills | SIM3; seen on the instrument, SIM14 |
| 9, 16 | the same money in a deposit; inflation; RBI or 6%; deposit or bond rates, with liquidity; what the business eats of its capital | SIM1b, the money ladder; the plant on the instrument, SIM14 |
| 12 | the engine cannot appraise or analyse; it has no flow chart | the kernel, the black box and the walk: SIM1a |
| 14, 15 | the return he expects, doubling, payback; drawings | SIM2 |
| 17 | not viable, but the report if they want it; the engine decides what shows | SIM1a (D-UX-410) |
| 19, 22, 26 | how far can you imagine; a fist full of dust; much more than an appraiser | this file: SIM14 to SIM21, SIM5, SIM6, SIM11 |
| 20, 21 | no 100% loan; leverage lifts the owner's return | SIM1c, the frontier |
| 23 | accounting profit, not cash, and the reason | SIM3 (D-POL-44, D-POL-45) |
| 24 | the Moradabad case is invented | SIM1a's fixture (D-BIZ-43) |
| 25 | the name: Business simulator | D-BIZ-43; where it shows, SIM14 (my pick: the project report's tool is called "Business simulator", its paper still "project report") |
| 27 | make everything come together, skip nothing | this table |
| 02-12-2026, later | a financial wizard that analyses, appraises, simulates, models and tells the story; an interface to match | the kernel, the black box, the instrument |
| 02-12-2026, later | why limit ourselves to what a browser does at once; aim for the moon | section 9; SIM17, SIM5, SIM6, SIM16, SIM18 |
| 02-12-2026, later still | viable means every cost accounted for, and interest is a cost; how much leverage before it becomes unviable | stage 2 as D-POL-43 has it, its cause, and `Leverage`: SIM1a, SIM1c (D-POL-46) |
| 02-12-2026, later still | a second engine that makes every kind of case and studies how the simulator deals with it | section 11, SIM21 (D-TECH-132) |
| 03-12-2026 | the bugs are in the financial mathematics and accounting, not the code; Claude should help | SIM23, and the first step of every money row |
| 03-12-2026 | an agent engine to analyse the main engine's results; three engines | section 12, SIM22 (D-TECH-133); the fault it would have found, SIM1p |

## For Rahul

Answered 02-12-2026: no 100% loan (point 20); profit but not cash is told as such with its reason (D-POL-44); the case is invented (D-BIZ-43); the name (D-BIZ-43).

Yours, none blocking SIM0 or SIM1a's first four steps:

1. **One change to what you decided today** (D-POL-45): the reason a business runs out of cash is what is out of line and cures it, never the largest drain. Say no and stage 3 goes back to D-POL-44 as written. Rahul, 03-12-2026: "The cash question, I didn't understand"; put again in plain words with an example. **Answered 03-12-2026: "Yes for cash".** (Answered, D-POL-46: viable counts every cost, interest among them; my proposal that the business's own return alone decide it is withdrawn.)
2. **The Moradabad case's other inputs:** answered 03-12-2026, four screens (SIM1a, "The fixture"). The two not on them, answered the same day: the loan drawn in December 2026, sales 12 months after.
3. **Money:** the server's cost for the wait and the night (SIM17), set against what a user pays. One way to sell it: the verdict, the cause and one line free; the instrument's Fly, the envelope, the odds, the best plan and the papers paid; the twin monthly.
4. **Law, for the lawyer:** how his bank statements and GST returns reach the twin (he uploads them, or a regulated route with his consent), and what consent SIM12 needs (DPDP).
6. **Answered 03-12-2026 (D-POL-47):** a part first year is done as the outside reading laid out: interest cover judged from the first full year, its interest checked in cash, pre-sales interest in the assets, the books by the months run and the tax by its own rule. Row SIM1p.
8. **From the proving ground (SIM21, `docs/PROVE.md`):** (a) a holiday of 40 years and a working-capital limit of twice the sales are answered with no word. My pick: a line on the answer ("a holiday this long is rare: check it"), never a refusal. A yes is enough. (b) PROVE1 to PROVE5 (SIM21’s notes) in that order, PROVE1 first: it sends away the most sensible businesses. Say if another goes first.
7. **Answered 05-12-2026 (D-TECH-134): no paid API.** Rahul: "For this we have chatgpt, you can give me whatever you want other company AI to read and I will do that, saves us some money and gets the job done just as well." A session writes the pack and hands it to Rahul; the handoff's row READ takes the answer back.
5. **AI:** whether "Ask your business" (SIM19) may turn his question into an engine query. No figure would ever be the AI's.

## The lines that do not bend here

Every figure, line and target from the engine; the story from a words file filled with engine figures, never an AI (rule 12). Inflation, rates, liquidity, the least margin, the events' sizes and every series of history in dated files with sources (rule 13). A missing fact asked, never defaulted; the 6% shown with its reason (rule 14). Every quoted figure worked twice; a chance said with its band and held by a second seed (rule 15). Generated businesses are fictional and find breaks; they never stand in for an outside worked case (rules 15, 19). No new question on the default path without Rahul raising the count (rule 17): goals, drawings and ranges sit under More options or on the answer, and a handle on the picture changes a figure he already typed. No rate or material from Rahul's employer bank (rule 20). TypeScript only (rule 24).
