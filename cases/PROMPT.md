# Cases for the Artha Ganit engine: instructions for ChatGPT

> Written by `npm run cases -- prompt` from the engine's own source (CASES1). Do not edit by hand: change the engine and run it again.

## Your job

You write test cases for a deterministic engine that Indian borrowers, DSAs and accountants use for loans: loan eligibility, repayment schedules, DSCR, project reports, CMA data, projections for a cash-credit renewal and construction estimates. Your aim is to **break the engine**: find inputs where it gives a wrong figure, a figure that contradicts another, refuses something it should answer, answers something it should refuse, asks for a fact it does not need, or stops with an error.

For each case:

1. Pick one tool. Build the input exactly in the shape below for that tool. Use only the fields declared there; the runner rejects a case with a field the engine does not know.
2. Work out the answer **by hand**, step by step, as an Indian credit officer or chartered accountant would, from first principles and published rules (cite the rule: RBI, the Income-tax Act, a scheme's guidelines). Write that working in `expect.working`.
3. Put the figures you worked out in `expect.readings`, by the reading ids listed under each tool. Amounts are matched to ₹1 or 0.01% (whichever is more), ratios to 0.005; to set your own margin, give `{ "value": 1234567, "within": 1000 }`.
4. Say in `aim` what the case tries to break, in one line.

Vary the cases: ordinary ones first (they show whether the basics hold), then edge cases (zero, nil income, a loss, a very long tenure, a very high rate, a moratorium longer than the loan, retirement before the loan ends, a balloon larger than the loan, rounding at the thousand, a year with no debt service), then inconsistent inputs (the engine should ask or refuse, not answer). A case expecting the tool to ask for more uses `"outcome": "needs"` and lists words of what it should ask in `expect.needs`: each entry one or two words that its request will hold, matched as written (any case), such as "amount", "instalments" or "2029-30", never a sentence.

Rules: every person and business is made up; no real name, PAN, GSTIN or bank name. Amounts are in rupees as plain numbers (12 lakh is 1200000). Months are "YYYY-MM", financial years "2027-28". A figure left out is never taken as 0: the engine asks for it, so a case meant to be answered writes 0 where there is none.

## The file you return

One JSON block per batch, any number of cases (it is pasted into our cases page, or saved under `cases/in/` in the repository as a `.json` file):

```json
{
  "cases": [
    {
      "tool": "schedule",
      "id": "sch-01",
      "title": "A plain EMI loan",
      "aim": "The basic EMI and its interest",
      "input": {
        "amount": 1000000,
        "ratePct": 10,
        "tenureMonths": 120,
        "kind": "emi"
      },
      "expect": {
        "outcome": "answer",
        "readings": {
          "first": 13215,
          "interest": 585800
        },
        "working": "EMI = P·r(1+r)^n/((1+r)^n−1), r = 10%/12, n = 120: 13,215.07, rounded up to 13,215 … (each step)"
      }
    }
  ]
}
```

The figures above only show the shape; work out your own. `tool` is one of `eligibility`, `schedule`, `dscr`, `report`, `cma`, `projections`, `estimate`. `id` is unique within the file.

## What comes back

Every case is run through the engine, and you are handed what came back: for each case the engine's outcome, its readings beside yours, each difference, what it asked for, and its own second computation's word. Review it: for each difference, say who is right and why (cite the rule), and which cases to write next.

## Tool `eligibility`: Loan eligibility

The page: arthaganit.com/eligibility. The input is `EligInput`.

- Give `today` as "YYYY-MM-DD" in every case: ages, retirement and running loans count from it.
- An income stream counts only when it is ticked both `verifiable: true` and `continuous: true`.
- Amounts are rupees: a salary per month, a business's or profession's profit per year (the `period` of each kind is in the IncomeLine comments).
- The tenure: `years` left blank takes the longest the loan may run (its own longest, bounded by the exit age), never asked; `years` above that is cut to it and said; `years` of 0 or less is asked again (needs "years").
- A pension loan (`loan: "pension"`) counts only the first applicant's guaranteed pensions, summed; their ticks are not asked, but one ticked `false` counts nothing. The tax: at `pensionTaxPct` when typed, else an individual's slabs (new regime, the standard deduction off). The take-home kept: 40% of the gross pension while it is ₹15,00,000 per year or less, ₹50,000 per month above, unless `takeHome` is typed. The EMI's room is the pension less its tax, the take-home and the running EMIs.
- The largest loan is rounded down to the ₹1,000. At 0% the loan is the room × the instalments. Income that counts nothing (cash, unticked, ticked false) is said as "no income a bank counts"; no income at all needs "income".

### The input, as the engine declares it

```ts
interface EligInput {
  loan?: LoanKind;
  /** ELIG22 (Rahul, D-UX-449): the Simple way. Each income counts as typed (no ticks); one income tax figure a year an
   * applicant, spread over that year's taxed incomes by size (depreciation, exempt profit and HUF income bear none); a
   * salary, its bonus and rent from the latest year, any other income the two years' average once the year before is
   * typed (`SIMPLE`, `eligibility.json` `simple`). */
  simple?: boolean;
  /** ELIG22 (the canvas): the EMI the applicants can afford a month; no instalment is worked above it. */
  afford?: number;
  /** A home loan's purpose. */
  purpose?: PurposeId;
  /** A mortgage loan or a loan against property: for the applicants' own needs, or for a business (the DSCR page). */
  forWhom?: 'own' | 'business';
  asset?: Asset;
  lease?: Lease;
  noCost?: NoCostInput;
  applicants: Applicant[];
  /** Today's date, 'YYYY-MM-DD', passed in by the page: every date becomes months from this month (ELIG2). */
  today?: string;
  /** More than one applicant repays (step 3); the applicants' cards follow it. */
  joint?: boolean;
  /** Any running loans, and each by its terms (ELIG2, EL-4): `running` and `ends` are worked from them when answered. */
  anyRunning?: boolean;
  loans?: RunningLoan[];
  /** The financial year (its end, 2026 for 2025-26) of the profit figures, for the interest added back; blank: the last
   * one ended before today (a stated assumption, `defaults.json` `profitYear`). */
  profitYear?: number;
  /** A home loan that buys or builds: will the applicants let it, and its market value; whether an applicant owns the
   * home they live in is `home`. */
  letting?: boolean;
  letValue?: number;
  /** The rent the applicants expect a month once the home is let (EL-28 point 2); blank, 4% a year of its market value. */
  letRent?: number;
  /** All EMIs running now, a month, all applicants together; undefined until typed (0 when none). */
  running?: number;
  /** Of the running EMIs, those that end, each with the EMIs left (More options); the rest run through the loan. */
  ends?: RunningEnd[];
  ratePct?: number;
  /** What the lender leaves the applicants a month after every EMI, as the lender says it (EL-28 point 3); blank, the rule
   * (40% up to ₹15 lakh a year, ₹50,000 a month above). A pension loan (D-POL-55): ours on the gross pension (`pensionKeep`). */
  takeHome?: number;
  /** The tenure wanted, whole years, the time to possession inside it; blank takes the longest allowed (a pension loan asks it). */
  years?: number;
  wanted?: number;
  /** What matters most on the loan asked (EL-21): which worked-out plan the answer shows; no figure reads it. */
  matters?: Matters;
  home?: Home;
  /** A property under construction: months to possession (or the month of possession or the finish, 'YYYY-MM', which
   * rules when given); whether the instalments wait till then (a moratorium: asked, never assumed); and, with one, the
   * interest till then paid or added to the loan (kept, and not read, once there is none). */
  build?: { months?: number; ready?: string; moratorium?: boolean; interest?: 'paid' | 'added' };
  /** The step-up way: the EMI's rise a year in %, the income taken to rise as much. */
  stepPct?: number;
  /** The step-down way: the EMI's fall a year in %, the income as it is. */
  downPct?: number;
  /** The balloon way: the share of the loan paid on top of the last EMI, in %. */
  balloonPct?: number;
  /** Interest only, repaid at the end: the sum the applicants will have at the loan's end to repay it. */
  lump?: number;
  /** Part repaid at retirement (ELIG5): the share of the balance repaid then, in % (blank: Rahul's 50%), and the retirement
   * benefits expected (gratuity, leave encashment, provident fund), which the share repaid must fit in when given. */
  retirePct?: number;
  benefits?: number;
  /** The repayment the borrower picks for the paper (EL-13, Rahul 01-12-2026: "User should also be able to choose tiers like
   * whether he wants two or three or four"; "the tiers with running emi ending dates should go in to report if user chooses
   * it"): 1 one EMI, 2 to 4 tiers by exit age, or 'ends' the tiers at a running loan's end. Blank, the rule leads: tiers by
   * exit age when they add `tiers.mainFromPct` (10%) or more, at the most tiers there are. Any other way by its id (ELIG8,
   * EL-14: "A with B's cost line"): a tap on a way makes it the answer, the headline, the chart and the paper. */
  repay?: number | WayId;
  /** Bullets (ELIG7; Rahul, 03-12-2026: "Add feature for bullet repayment for all category of applicants"): sums repaid on
   * top of the EMIs, each at retirement, with the last EMI or in a month; the EMI is worked again on the balance after each. */
  anyBullets?: boolean;
  bullets?: Bullet[];
  /** DESK-ELIG (Rahul's brief, 27-12-2026): the applicants' own money in hand for the purchase, and the stamp duty, registration
   * and other charges on it. Both optional and never assumed: they show whether the whole purchase is funded, and move no loan
   * but that of a home small enough for RBI to let the charges count (`RBI_LTV.chargesUpTo`). */
  own?: number;
  charges?: number;
  /** Never asked: the case worked as if no income ever stopped with age (`ageless`), or with only a share of every income
   * counted (`incomePct`, a percent), so the credit officer can say what the age costs and how far the income may fall. */
  ageless?: true;
  incomePct?: number;
  /** The answer page's FOIR lever and the Conservative card (ELIG-BOOST): the share of income EMIs may take, moved this many
   * percentage points from the rule's in every month (−10: ten points lower), so a month under any rule keeps its own. */
  foirShift?: number;
}

type LoanKind = 'home' | 'mortgage' | 'property' | 'lrd' | 'vehicle' | 'personal' | 'consumer' | 'pension' | 'nce';

type PurposeId = 'under-construction' | 'ready' | 'resale' | 'plot-build' | 'build' | 'plot' | 'improve' | 'takeover';

interface Asset { value?: number; plot?: number; marginPct?: number }

interface Lease { rent?: number; taxes?: number; monthsLeft?: number; sharePct?: number }

interface NoCostInput { price?: number; months?: number; card?: boolean; fee?: number }

interface Applicant {
  /** Salaried, business or professional: sets the incomes offered (ELIG2); before ELIG10, which asks the streams instead. */
  profile?: Profile;
  /** ELIG10 (UX-20.17): the applicant's name and what they do (a designation, a trade), for the paper; optional, kept on the
   * device. */
  name?: string; does?: string;
  /** The date of birth, 'YYYY-MM-DD' (ELIG2, EL-4): the age and the exit month are worked from it and today. */
  dob?: string;
  /** Age today, whole years (before ELIG2; a date of birth rules when given). */
  age?: number;
  /** The employer's retirement age, asked when the applicant has a salary. */
  retireAge?: number;
  /** ELIG22 (D-UX-449 point 4): the applicant said there is no retirement age; a salary then counts to 75 as every other
   * income does, a stated assumption (`defaults.json` `noRetire`). */
  noRetire?: boolean;
  /** A pension loan (D-POL-55): the age the loan must end by, asked (most often 75). */
  exitAge?: number;
  /** The questions' gates: a professional's salary or commission as well; any other income. */
  hasMore?: boolean; hasOther?: boolean;
  incomes: IncomeLine[];
  /** The last ITR filed (ELIG6c, D-POL-40): its tax, and its gross total income (asked once the tax is above nil). Each
   * income counted from it bears the tax by its part of that income. D-POL-63 (Rahul, 08-12-2026): the income tax is asked
   * once a year for an applicant, never on an income; so the two years before have their ITR here too, read once a
   * profit's figures for that year are given. */
  itr?: ItrYear; itrPrior?: ItrYear; itrPrior2?: ItrYear;
  /** ELIG-BOOST: the interest on running loans the profit and loss was charged last year, one figure a year, as typed; it
   * stands for the interest worked from each loan's terms (`plInterestOf`). */
  plInterest?: number;
  /** ELIG23 point 2: the period the ITR rows were typed in (tax, other deductions, total); blank, a year. A month's figures
   * are read as twelve times a year (`typedPeriods`). */
  itrPer?: 'month' | 'year';
  /** ELIG23 point 2: the other deductions row has a switch of its own (the canvas port); blank, as the tax row (`itrPer`). */
  otherPer?: 'month' | 'year';
  /** ELIG23 point 7: the applicant typed 0 for EMIs paid now (no running loan of theirs). */
  noLoans?: boolean;
}

type Profile = 'salaried' | 'business' | 'professional';

interface IncomeLine {
  kind: IncomeKind;
  /** In the kind's period; a salary: the gross a month; a business or a profession: the net profit before tax, a year;
   * future rent: the property's market value. */
  amount?: number;
  /** Future rent: the rent expected a month, when the applicants give it (EL-28 point 2), over the value's 4%. */
  rentMonth?: number;
  /** Rent: the municipal taxes paid on the property, a year (0 when none). */
  taxes?: number;
  /** A salary (ELIG2, EL-1): the deductions a month (tax deducted, provident fund, professional tax; 0 when none). ELIG23
   * point 6: no longer asked; the applicant's other deductions a year (`ItrYear.other`) rule. Read only for a case saved
   * before, while `itr.other` is blank. */
  deductions?: number;
  /** A salary: does it include variable pay, and how much a month on average. */
  hasVariable?: boolean; variable?: number;
  /** A salary: an annual bonus; did it come in each of the last three years, and last year's bonus. */
  hasBonus?: boolean; bonus?: { all3?: boolean; amount?: number };
  /** A business or a profession, a year: the depreciation (its tax is its share of the last ITR's, ELIG6c). */
  depreciation?: number;
  /** ELIG11 (UX-22.7, Rahul 06-12-2026): the two years before the latest, for a profit (each year's profit and depreciation;
   * a year is given once its profit is typed, ELIG17) and for any other income a year (`amount`, that year's figure,
   * before tax). A profit's earlier year bears its part of that year's ITR tax, the applicant's (`Applicant.itrPrior`,
   * D-POL-63). */
  prior?: PriorYear; prior2?: PriorYear;
  /** ELIG11: what the borrower counts once an earlier year is given: the latest year, the two years' average or the three
   * years'; asked, never assumed. */
  basis?: Basis;
  /** An income from the last ITR (ELIG6c, D-POL-40): did it come in each of the last three years? No: not counted. */
  all3?: boolean;
  /** Interest added back: the running loan it is worked from (its place in `loans`). */
  loan?: number;
  /** The old scheme's pension (ELIG6, D-POL-37): will part of it be commuted for a lump sum, and what share in %. */
  commute?: boolean; commutePct?: number;
  /** A guaranteed pension (Rahul, 03-12-2026): typed as the pension a month (`pension`), or as the last basic pay + DA, the
   * pension its share (`pay`); and the tax on it, in % of it, when known (blank: the slabs, a stated assumption). */
  pensionBy?: 'pension' | 'pay'; pensionTaxPct?: number;
  /** ELIG10 (UX-20.18): the two ticks, verifiable (left to the user's judgement) and continuous (each of the last three years
   * and going on). ELIG23 point 4: optional; they gate nothing (an income unticked counts as ticked) and only add a note
   * (`CountedLine.vouched`). */
  verifiable?: boolean; continuous?: boolean;
  /** ELIG10 (UX-20.17): the age the stream lasts to; blank: the exit age (75). A salary's, its variable pay's and bonus's is
   * the applicant's retirement age. */
  exitAge?: number;
  /** Interest earned (ELIG10): the interest paid on money borrowed, a year (0 when none); counted net. */
  paid?: number;
  /** A salary (EL-21): whether the deductions typed hold the income tax; blank: they do (the slip's TDS, `salary.why`).
   * ELIG23 point 6: no longer asked (a salary bears its share of the year's ITR tax); read with `deductions` only. */
  taxIn?: boolean;
  /** Rent (EL-21): the maintenance paid on the property, a year (0 when none); asked; blank counts as nil, said (EL-28 point 4, `defaults.json` `rentNil`). */
  upkeep?: number;
  /** Where the income comes from, a name for the paper (EL-19); never read by the maths. */
  source?: string;
  /** ELIG22 (the canvas, D-UX-449): the period the figures were typed in, a month or a year, when not the income's own
   * (`IncomeRule.period`); the engine reads them in the income's own period (`typedPeriods`). */
  per?: 'month' | 'year';
}

type IncomeKind = 'salary' | 'director' | 'business' | 'profession' | 'share' | 'remuneration' | 'capital' | 'commission'
  | 'exempt' | 'pension' | 'oldPension' | 'farm' | 'interest' | 'rent' | 'future' | 'other' | 'cash' | 'lease' | 'addback'
  | 'variable' | 'bonus' | 'dividend' | 'brokerage' | 'presumptive' | 'huf';

interface PriorYear { profit?: number; depreciation?: number; amount?: number }

type Basis = 'latest' | 'avg2' | 'avg3';

interface ItrYear { tax?: number; total?: number; other?: number }

interface RunningLoan {
  /** The applicant who pays it (1 is the first; blank is the first, ELIG23 point 7: each applicant's EMIs are asked on
   * their own); its interest is added back to their profit. */
  who?: number;
  /** ELIG23 point 7: the loan's type as the applicant says it (home, vehicle, gold), for the paper; never read by the maths. */
  type?: string;
  /** The loan's whole EMI a month: the one fact a running loan needs (ELIG23 point 7). */
  emi?: number;
  /** The month of its last EMI, 'YYYY-MM'; blank, it runs through the whole new loan (`defaults.json` `runningEnd`). */
  ends?: string;
  /** ELIG-BOOST: the months left from next month, typed in place of the last EMI's month (`ends` rules when both are). */
  left?: number;
  /** ELIG-BOOST: closed before the new loan starts (a plan's or a ticked loan's): its EMI is not counted, while the interest
   * the profit bore for it still comes back, as it stops too. Set by the engine's plans, never asked. */
  closed?: boolean;
  /** All of the EMI is paid by the applicants (alone, or with another applicant on this loan), or a part, shared with
   * someone who is not applying. Blank: all of it (ELIG23 point 7, `defaults.json` `runningShare`). */
  pays?: 'all' | 'part';
  /** A part: what the applicants pay of it a month. */
  part?: number;
  /** ELIG23 point 7: the applicants' share of its EMI, a percent (0 < x ≤ 100); blank, 100 (`defaults.json` `runningShare`).
   * Read before `pays` and `part`, which saved cases keep. */
  sharePct?: number;
  /** Its interest was charged in last year's profit and loss of the payer's business or profession. */
  inBooks?: boolean;
  amount?: number;
  balance?: number;
  /** The month it opened, 'YYYY-MM'; the first EMI falls the month after. */
  opened?: string;
}

interface RunningEnd { emi?: number; monthsLeft?: number }

type Matters = 'loan' | 'interest' | 'first';

type Home = 'own-live' | 'own-away' | 'none';

type WayId = 'emi' | 'tiered' | 'ends' | 'retire' | 'principal' | 'step' | 'down' | 'balloon' | 'bullet';

interface Bullet { amount?: number; at?: 'retire' | 'end' | 'month' | string }
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `way` | The way the answer leads with |
| `loan` | The largest loan, the way it leads with (₹) |
| `firstEmi` | Its first instalment per month (₹) |
| `lastEmi` | Its last instalment per month (₹) |
| `instalments` | Its instalments |
| `interest` | All interest over the loan (₹) |
| `emiLoan` | The largest loan on one EMI (₹) |
| `emi` | That one EMI per month (₹) |
| `counted` | Income counted per month, first month (₹) |
| `keep` | What the applicants keep per month (₹) |
| `running` | Running EMIs per month (₹) |
| `room` | Surplus for the new EMI per month (₹) |
| `longest` | The longest tenure possible (months) |
| `tenureAsked` | The tenure asked (months; none: the longest is taken) |
| `tenure` | The tenure the loan may run (months) |
| `tenureSetBy` | What sets it (asked, loan, exit, lease) |
| `pensionGross` | Pension loan: the gross pension per month (₹) |
| `pensionTax` | Pension loan: its tax per month (₹) |
| `pensionTaxPct` | Pension loan: its tax, % of the pension |
| `pensionTaxBy` | Pension loan: the tax by (typed, slabs) |
| `pensionKeep` | Pension loan: minimum monthly take-home (₹) |
| `line1` | Line 1, Guaranteed pension: counted per month (₹) |
| `assumed` | Stated assumptions used |

### A sample case that runs

```json
{
  "tool": "eligibility",
  "id": "sample-eligibility",
  "title": "A pension loan on a guaranteed pension of ₹60,000 a month",
  "aim": "The plain case: 40% of the gross pension kept, the rest over the 10 years asked",
  "input": {
    "loan": "pension",
    "today": "2026-12-06",
    "anyRunning": false,
    "ratePct": 10,
    "years": 10,
    "applicants": [
      {
        "dob": "1964-06-01",
        "exitAge": 75,
        "incomes": [
          {
            "kind": "pension",
            "verifiable": true,
            "continuous": true,
            "amount": 60000
          }
        ]
      }
    ]
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "loan": 2724000,
      "emi": 35998
    },
    "working": "Kept: 40% of ₹60,000 = ₹24,000 (gross under ₹15 lakh a year); room ₹36,000 a month. At 10%, r = 10/1200, a(120) = (1 − (1+r)^−120) ÷ r = 75.671163. 36,000 × 75.671163 = 27,24,161.88, rounded down to the thousand: ₹27,24,000. (tests/eligibility.test.ts, ELIG9.) The EMI on it: 27,24,000 ÷ 75.671163 = 35,997.9, rounded up to the rupee: ₹35,998."
  }
}
```

## Tool `schedule`: Repayment schedule

The page: arthaganit.com/repayment-schedule. The input is `Plan`.

- A tiered plan with no `amount` asks the engine for the largest loan the tiers' surpluses repay (reading `largest`).
- Lump sums along the way (bullet payments) are `prepay` entries, for every kind of repaying.
- Without `exact: true`, instalments are rounded up to the rupee as a bank does.

### The input, as the engine declares it

```ts
interface Plan {
  /** The cash the repayment is designed from, for the kind `cash` (UX-124, engine/cash.ts). */
  cash?: CashPlan;
  amount?: number;
  ratePct?: number;
  /** The whole tenure in months, the holiday inside it. */
  tenureMonths?: number;
  holidayMonths?: number;
  /** The holiday's interest: paid as it falls, added to the loan at each month's end, or `lump`, charged on the amount
   * drawn each month, never added to it, and paid in one sum at the holiday's end (DSCR8c, A8, D-12 point 42). */
  holidayInterest?: 'paid' | 'added' | 'lump';
  /** Draws in stages (DSCR8c, A8, D-12 point 29): each later draw, by the month of the loan it falls in (from 2, at most the
   * holiday's last) and its share of the loan in %; the first draw, in month 1, is the rest. Absent: drawn whole in month 1. */
  draws?: Draw[];
  every?: Every;
  kind?: Kind;
  /** The month the loan is drawn, 'YYYY-MM': with it, months are named and totalled by financial year; without, by
   * the loan's own years (months 1 to 12, 13 to 24, …). */
  start?: string;
  /** Principal kinds with instalments less often than monthly: interest is paid every month as it falls. */
  interestMonthly?: boolean;
  /** `step`: the yearly rise in %, negative for a fall. */
  stepPct?: number;
  tiers?: Tier[];
  /** `tiered`: which tiers' EMIs are set; absent, every tier's but the last. */
  tierSet?: TierSet;
  /** `staggered`: each repayment year's share of the loan, in %, adding to 100. */
  shares?: number[];
  /** `balloon`: the amount paid on top of the last instalment. */
  balloon?: number;
  /** A level kind's lump paid on top of the tenure's last instalment (a bullet at the loan's end, ELIG7): the level is
   * worked with it, as a balloon's is. */
  endLump?: number;
  /** The lump sums are planned from the first instalment (ELIG12, the eligibility's bullets): a level kind's level is worked
   * with the prepayments still to come (those that keep the end), so the instalment is the same before a lump sum and after
   * it; absent, a prepayment is a surprise, the instalment worked again only once it is paid (the schedule page's way). */
  planned?: boolean;
  /** The most tiers a tiered plan may have, when a caller splits a tier (a bullet inside one, ELIG7); else `tiersMost`. */
  tiersMost?: number;
  runs?: Run[];
  prepay?: Prepay[];
  rates?: RateChange[];
  /** Figures unrounded, to the paisa (the DSCR's and the project report's way); else rounded as a lender does. */
  exact?: boolean;
}

interface CashPlan {
  streams: Stream[];
  take: Take;
  /** Cash kept for every ₹1 paid: 1.25 pays at most 1 ÷ 1.25 of the cash. None: all of it may be paid. */
  cover?: number;
}

interface Stream {
  what: CashWhat;
  /** Per month while it lasts; for `once`, the whole sum. */
  amount: number;
  /** Its first month; for `once`, its only one. */
  from: number;
  /** Its last month; none when it lasts as long as the loan. */
  to?: number;
  /** How much it rises every 12 months from its first. */
  risePct?: number;
  /** Calendar months it comes in (1 January to 12 December), for `season`; the loan's start month is then needed. */
  months?: number[];
}

type CashWhat = 'income' | 'rent' | 'freed' | 'season' | 'once';

type Take = 'even' | 'share' | 'equal' | 'first' | 'later' | 'soonest' | 'own';

interface Draw { k: number; pct: number }

type Every = 1 | 3 | 6 | 12;

type Kind = 'emi' | 'equal-principal' | 'step' | 'tiered' | 'staggered' | 'balloon' | 'bullet' | 'negotiated' | 'cash';

interface Tier { count: number; instalment?: number; surplus?: number }

type TierSet = 'every' | 'first' | 'last' | 'own';

interface Run { count: number; principal?: number }

interface Prepay { at: number; amount: number; then: 'sooner' | 'smaller' }

interface RateChange { at: number; ratePct: number }
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `first` | The first instalment (₹) |
| `last` | The last instalment (₹) |
| `largestInstalment` | The largest instalment (₹) |
| `interest` | All interest (₹) |
| `paid` | All paid (₹) |
| `count` | Instalments paid |
| `base` | The balance when the moratorium ends (₹) |
| `added` | Interest added during the moratorium (₹) |
| `prepaid` | Lump sums paid (₹) |
| `closing.Year 1` | The balance at the end of Year 1 (₹) |
| `closing.Year 2` | The balance at the end of Year 2 (₹) |
| `closing.Year 3` | The balance at the end of Year 3 (₹) |
| `closing.Year 4` | The balance at the end of Year 4 (₹) |
| `closing.Year 5` | The balance at the end of Year 5 (₹) |
| `closing.Year 6` | The balance at the end of Year 6 (₹) |
| `closing.Year 7` | The balance at the end of Year 7 (₹) |
| `closing.Year 8` | The balance at the end of Year 8 (₹) |
| `closing.Year 9` | The balance at the end of Year 9 (₹) |
| `closing.Year 10` | The balance at the end of Year 10 (₹) |

### A sample case that runs

```json
{
  "tool": "schedule",
  "id": "sample-schedule",
  "title": "₹10 lakh at 10% over 10 years, EMI",
  "aim": "The plain EMI and its rounding up to the rupee",
  "input": {
    "amount": 1000000,
    "ratePct": 10,
    "tenureMonths": 120,
    "holidayMonths": 0,
    "every": 1,
    "kind": "emi"
  },
  "expect": {
    "outcome": "answer",
    "readings": {
      "first": 13216
    },
    "working": "EMI = P·r(1+r)^n ÷ ((1+r)^n − 1), P = 10,00,000, r = 10/1200, n = 120: (1+r)^120 = 2.707041; 10,00,000 × 0.0083333 × 2.707041 ÷ 1.707041 = 13,215.07; a lender rounds up to the rupee: ₹13,216."
  }
}
```

## Tool `dscr`: DSCR

The page: arthaganit.com/dscr. The input is `DscrCase`.

- `proj` holds one entry for each financial year the loan runs in, "2027-28" style, from the year the loan is drawn to the year of its last instalment.
- Every year in `proj` gives each of these, 0 where there is none, or the engine asks for it (it never takes a blank as 0): `pbdit`, `assetIncome`, `depreciation`, `nonCash`, `interestOther`, `otherLoansInterest`, `otherLoansPrincipal`, `existingEmis`; and `taxPct` or `taxBy`; `leaseRentals` too when `def.leases` is "yes".
- `taxBy` is who runs the business: "proprietor", "firm", "company".
- Give `target` (e.g. `{ "average": 1.5, "minimum": 1.25 }`) to also get the largest loan that meets it.

### The input, as the engine declares it

```ts
interface DscrCase { proj: ProjectionYear[]; loan: LoanTerms; def?: Definition | string; target?: Target; start?: string; past?: PastYear[] }

interface ProjectionYear {
  fy: string;
  pbdit?: number;
  /** Extra profit before interest, depreciation and tax from the new asset, in the months of the year it runs. */
  assetIncome?: number;
  depreciation?: number;
  nonCash?: number;
  interestOther?: number;
  leaseRentals?: number;
  otherLoansInterest?: number;
  otherLoansPrincipal?: number;
  /** The part of this year's interest on the new loan that is paid from the project's cost: the months before the first
   * sales (the project report). It is left out of the year's profit and of its debt service. */
  interestFromCost?: number;
  /** Of `interestFromCost`, the part added to the loan in the holiday (D-POL-13): the rest of the year's added interest
   * is a cost of the year that is not paid, a non-cash charge. */
  addedFromCost?: number;
  /** The depreciation the tax allows in the year, when it differs from the books' `depreciation` (the project report's part
   * first year, SIM1p: the books for the months run, the tax half under 180 days, each on its own written-down value). The
   * profit reads the books'; the tax adds back the difference and sets off its own. None: the tax takes the books'. */
  taxDepreciation?: number;
  /** EMIs paid in the year on loans already running, interest and principal together. */
  existingEmis?: number;
  /** A tax rate, or instead who the borrower is (`taxBy`, an id in engine/data/tax.json), which sets the tax. */
  taxPct?: number;
  taxBy?: string;
  /** CONV4: the rate is the stated assumption (defaults.json `tax`), a firm's: above Rs. 1 crore its surcharge is added
   * (`assumedFirm`, engine/tax.ts). A rate the borrower types is their own, taken flat. */
  taxAssumed?: boolean;
  /** Losses from before the first year, still to be set off (TAX1, D-POL-28): read from the first year that carries it.
   * Never assumed: without it, no loss is brought into the first year (a stated assumption, defaults.json `losses`). */
  lossesBefore?: LossesBefore;
  /** TAX1c: of the year's profit, the part that is not the business's (rent, which is house property, or interest received):
   * a business loss brought forward is never set off against it. None: the whole profit is taken as the business's (a
   * stated assumption, defaults.json `losses`). */
  nonBusiness?: number;
  /** A firm's partners' pay and interest for the year, already costs in its profit (T13, LAW1b): what the year's Act does
   * not allow is added back to the profit the tax sees (`partnersAddBack`, engine/tax.ts). Not given: within the limits. */
  partners?: Partners;
  /** T6 (LAW1c): taxes, duties and the employer's PF and gratuity dues unpaid at the return's date, the same one sum on every
   * year (`Dues`, engine/tax.ts): added back for the tax in the year they are for, deducted in the year they are paid.
   * Not given: paid on time (the stated assumption `taxedAsBooked`). */
  dues?: Dues;
  /** DRAW (D-POL-52, 53): what a proprietor takes from the business in the year to live on, out of cash after tax. Never
   * a cost, never in the profit or the tax; it comes off the cash available for the loans on its own line, as money
   * taken home cannot repay a loan. None: nothing taken. */
  drawings?: number;
}

interface LossesBefore { business?: { fy: string; amount: number }[]; depreciation?: number; notCounted?: boolean }

interface Partners { pay?: number; interest?: number; ratePct?: number }

interface Dues { amount: number; owed?: string; paid?: string }

interface LoanTerms {
  amount: number;
  ratePct: number;
  /** Month the loan is drawn, 'YYYY-MM'. */
  disbursed: string;
  moratoriumMonths: number;
  instalments: number;
  frequency: Frequency;
  style: RepaymentStyle;
  /** The interest in the holiday (D-POL-13, IDC1): paid as it falls due (absent: the stated assumption), or added to the
   * loan at each month's end, the instalments then worked on the larger balance. */
  holidayInterest?: HolidayInterest;
  /** Draws in stages (DSCR8c, A8): each later draw's month ('YYYY-MM', after the first and inside the holiday) and its share
   * of the loan in %; the first, in `disbursed`, is the rest. Absent: drawn whole then, the stated assumption. */
  draws?: LoanDraw[];
  /** What the loan buys (DSCR8c, A7, T4): an asset already in use (absent: the stated assumption), or one first put to use
   * when the holiday ends, whose interest until then goes to its cost and is deducted only through its depreciation. */
  purpose?: LoanPurpose;
  /** Other debts paid beside this loan (DSCR row A): more new term loans, each with its own schedule, and loans already
   * running, by their terms. The solvers move this loan only; the others stay as given. */
  alongside?: Alongside;
}

type Frequency = 'monthly' | 'quarterly';

type RepaymentStyle = 'equal-principal' | 'emi' | 'stepped';

type HolidayInterest = 'paid' | 'added' | 'lump';

interface LoanDraw { month: string; pct: number }

type LoanPurpose = 'in-use' | 'new-asset';

interface Alongside { loans?: LoanTerms[]; running?: RunningTerms[] }

interface RunningTerms {
  amount?: number;
  balance?: number;
  asOf?: string;
  ratePct: number;
  start: string;
  tenureMonths: number;
  holidayMonths: number;
  frequency: Frequency;
  style: 'emi' | 'equal-principal';
  holidayInterest?: HolidayInterest;
}

/** The DSCR's method: one choice for each, or give a preset's id as a string instead ("common", "rbi-2020", "schedule-iii"; absent: "common"). */
type Definition = {
  interest: 'term-loans' | 'all-borrowings' | 'none';
  leases: 'no' | 'yes';
  years: 'repayment' | 'debt-service';
  average: 'totals' | 'mean';
};

interface Target { average?: number; minimum?: number }

interface PastYear {
  fy: string;
  /** Profit before tax, as in the profit and loss account (a loss below zero), after any exceptional items. */
  pbt?: number;
  /** Tax charged, current and deferred together (a credit below zero). */
  tax?: number;
  depreciation?: number;
  /** Other non-cash charges added back; absent, none (errs low). */
  nonCash?: number;
  /** All interest charged in the year: the finance cost. */
  financeCost?: number;
  /** Of the finance cost, the interest on term loans; absent, the whole finance cost is taken as on term loans (`pastSplit`
   * in engine/data/defaults.json): added back and in debt service, which moves the year's DSCR towards 1. */
  interestTL?: number;
  /** The rest of the finance cost: interest on working capital and other borrowings (REV7). With the term loans' interest
   * it makes the finance cost, so the finance cost need not be given; given too, the two must add up to it. */
  interestOther?: number;
  /** Term-loan principal repaid in the year (the cash flow statement's repayments of term loans). */
  principalTL?: number;
  /** Only when the method counts lease rentals. */
  leaseRentals?: number;
}
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `average` | The average DSCR |
| `lowest` | The lowest DSCR |
| `lowestYear` | The year of the lowest |
| `available` | Cash available, all years (₹) |
| `service` | Debt service, all years (₹) |
| `dscr.<fy>` | DSCR of <fy> |
| `tax.<fy>` | Tax of <fy> (₹) |
| `interestNew.<fy>` | The new loan's interest in <fy> (₹) |
| `largestLoan` | The largest loan that meets the benchmark (₹) |

### A sample case that runs

```json
{
  "tool": "dscr",
  "id": "sample-dscr",
  "title": "A manufacturing company's new term loan",
  "aim": "The usual business of the proving ground",
  "input": {
    "proj": [
      {
        "fy": "2026-27",
        "pbdit": 2250000,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2027-28",
        "pbdit": 2475000,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2028-29",
        "pbdit": 2720250,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2029-30",
        "pbdit": 2987483,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2030-31",
        "pbdit": 3278574,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2031-32",
        "pbdit": 3595558,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      },
      {
        "fy": "2032-33",
        "pbdit": 3940635,
        "assetIncome": 0,
        "depreciation": 300000,
        "nonCash": 0,
        "interestOther": 137500,
        "leaseRentals": 0,
        "otherLoansInterest": 0,
        "otherLoansPrincipal": 0,
        "existingEmis": 0,
        "taxBy": "company"
      }
    ],
    "loan": {
      "amount": 3500000,
      "ratePct": 10.5,
      "disbursed": "2026-07",
      "moratoriumMonths": 6,
      "instalments": 72,
      "frequency": "monthly",
      "style": "emi"
    },
    "def": "common",
    "target": {
      "average": 1.5,
      "minimum": 1.25
    }
  }
}
```

## Tool `report`: Project report

The page: arthaganit.com/project-report. The input is `ReportInput`.

- `taxBy` is who runs the business: "proprietor", "firm", "company".
- Months are "YYYY-MM".

### The input, as the engine declares it

```ts
interface ReportInput {
  /** Who the borrower is (an id in engine/data/tax.json): it sets the tax. */
  taxBy?: string;
  /** T13 (LAW1b), under More options: a firm's partners' pay and interest a year, counted in the fixed costs; the tax adds
   * back what passes the Act's limits for each year (`partnersAddBack`, through the DSCR's plan). Not given: within the limits. */
  partners?: Partners;
  /** T6 (LAW1c), under More options: taxes, duties and the employer's PF and gratuity dues unpaid at the return's date, one
   * sum (`Dues`, engine/tax.ts): added back for the tax in the year they are for, deducted in the year paid. Not given: paid
   * on time, a stated assumption (`taxedAsBooked`). */
  dues?: Dues;
  /** The cost of the project by head, in rupees; a head not given has none. */
  cost: Partial<Record<HeadId, number>>;
  /** The term loan: its amount and terms. */
  loan: TenureLoan;
  subsidy?: number;
  unsecured?: number;
  /** Sales by the capacity (units a year) × its use (% by year of sales, the last repeating) × the price a unit, growing
   * by `priceGrowthPct` a year; or, with `salesBy: 'typed'`, a full year's sales and their growth a year (%). `products`,
   * one line each (units a month at full running and the price), take the place of the capacity and the price. With
   * `salesBy: 'expansion'` (D-UX-251 (a)), a business already selling adds a new line: today's sales (`sales` in a full
   * first year, growing `salesGrowthPct` a year, sold every month of each year) plus the line by the drivers, its price
   * growing only once it is full, from the year after its use reaches the last typed. */
  salesBy?: 'drivers' | 'typed' | 'expansion';
  capacity?: number; price?: number; products?: ProductInput[]; utilisationPct?: number[]; priceGrowthPct?: number;
  sales?: number; salesGrowthPct?: number;
  /** Months from the term loan's first draw to the first sales (0 if at once). */
  monthsToStart?: number;
  scheme?: SchemeInput;
  guarantee?: GuaranteeInput;
  /** Materials and other variable costs, as a share of sales (%). */
  variablePct?: number;
  /** Fixed costs for a full first year (salaries, rent, overheads) and their growth a year (%). */
  fixedCosts?: number; fixedGrowthPct?: number;
  /** Or the fixed costs year by year (SEO3): each year's at full running as a multiple of the first full year's (1 the
   * same), the last carried on, in place of the growth; for a business whose fixed costs follow a herd or a crop, not the
   * calendar (NABARD's dairy feeds its dry animals). Indexed as the use of the capacity is. */
  fixedShape?: number[];
  /** Or the costs by head: each variable head a % of sales and each fixed head rupees a month, added up here. A total
   * given above takes the place of its side's heads, which then only split it in the profit and loss. */
  costHeads?: CostHeadsInput;
  /** Days of stock, debtors and creditors. */
  days?: { stock?: number; debtors?: number; creditors?: number };
  /** The working-capital limit asked for, and its interest rate (%). */
  wcLimit?: number; wcRatePct?: number;
  /** The collateral's market value (D-UX-52): its realisable sale value counts in the security cover. */
  collateral?: number;
  /** What else is offered beside a property (W3, PR-15): a deposit, a life policy at its surrender value, savings papers and
   * gold bonds, each at its value today; the part a lender counts is in engine/data/security.json. */
  securities?: PaperSecurities;
  /** The promoters' money kept in the business as cash at the start, beyond their share of the project (OR11d): it adds
   * to the capital and the opening cash, never to the project's cost or its means of finance. */
  cashAtStart?: number;
  /** A stock the business buys before its first sale and holds at that level ever after (UX-72, D-POL-84): a layer farm's
   * flock, one always being raised or laying, each replaced from the eggs it lays. Part of the stock every year, so of the
   * working-capital gap the limit and the margin for working capital fund; never depreciated; its use is the business's
   * own cost each year. `label` names it in the margin's line ("the first flock"). */
  standingStock?: { label: string; amount: number };
  /** An expansion's loans already running, by their terms (O3, D-POL-18): none (`[]`) or each as engine/loan.ts takes it,
   * scheduled and checked by the DSCR's plan (dscr.ts). Each one's interest is charged in the profit apart from the new
   * loan's, set against tax and added back; its interest and principal are debt service until it ends. Today's balance
   * sheet is not asked, so their balance and principal stand outside the balance sheet and the cash flow (report.json
   * `runningOutside`). Absent in an expansion, it is needed: blank is never read as none (CLAUDE.md 14). */
  running?: Partial<RunningTerms>[];
  /** DRAW (D-POL-52, 53): a proprietor's drawings, what the owner takes from the business a month to live on (0 if
   * none); asked of a proprietor only, and needed then: blank is never read as none (CLAUDE.md 14). Flat as typed, from the
   * first month of sales in a new unit and all year in an expansion; out of the cash and the capital account after tax,
   * never a cost, and taken off the cash available in the DSCR. Ignored for any other borrower. */
  drawingsMonth?: number;
  /** TAX1 (D-POL-28): an expansion's losses carried in from before its first year (its last return's), each business loss by
   * the year it arose and the unabsorbed depreciation, set off by the DSCR's plan as it sets off the years' own. Absent, none
   * is taken: a stated assumption (defaults.json `lossesBefore`). A new unit has none, so it is ignored there. */
  lossesBefore?: LossesBefore;
}

interface Partners { pay?: number; interest?: number; ratePct?: number }

interface Dues { amount: number; owed?: string; paid?: string }

/** A head of the project's cost (engine/data/report.json). */
type HeadId =
  | 'land' // Land
  | 'building' // Building and civil works
  | 'machinery' // Plant and machinery
  | 'furniture' // Furniture and fixtures
  | 'otherAssets' // Other fixed assets
  | 'contingency' // Contingency on fixed assets
  | 'preliminary' // Preliminary and pre-operative expenses;

type TenureLoan = { [K in keyof Omit<LoanTerms, 'instalments'>]?: LoanTerms[K] } & { tenureMonths?: number };

interface LoanTerms {
  amount: number;
  ratePct: number;
  /** Month the loan is drawn, 'YYYY-MM'. */
  disbursed: string;
  moratoriumMonths: number;
  instalments: number;
  frequency: Frequency;
  style: RepaymentStyle;
  /** The interest in the holiday (D-POL-13, IDC1): paid as it falls due (absent: the stated assumption), or added to the
   * loan at each month's end, the instalments then worked on the larger balance. */
  holidayInterest?: HolidayInterest;
  /** Draws in stages (DSCR8c, A8): each later draw's month ('YYYY-MM', after the first and inside the holiday) and its share
   * of the loan in %; the first, in `disbursed`, is the rest. Absent: drawn whole then, the stated assumption. */
  draws?: LoanDraw[];
  /** What the loan buys (DSCR8c, A7, T4): an asset already in use (absent: the stated assumption), or one first put to use
   * when the holiday ends, whose interest until then goes to its cost and is deducted only through its depreciation. */
  purpose?: LoanPurpose;
  /** Other debts paid beside this loan (DSCR row A): more new term loans, each with its own schedule, and loans already
   * running, by their terms. The solvers move this loan only; the others stay as given. */
  alongside?: Alongside;
}

type Frequency = 'monthly' | 'quarterly';

type RepaymentStyle = 'equal-principal' | 'emi' | 'stepped';

type HolidayInterest = 'paid' | 'added' | 'lump';

interface LoanDraw { month: string; pct: number }

type LoanPurpose = 'in-use' | 'new-asset';

interface Alongside { loans?: LoanTerms[]; running?: RunningTerms[] }

interface RunningTerms {
  amount?: number;
  balance?: number;
  asOf?: string;
  ratePct: number;
  start: string;
  tenureMonths: number;
  holidayMonths: number;
  frequency: Frequency;
  style: 'emi' | 'equal-principal';
  holidayInterest?: HolidayInterest;
}

interface ProductInput { name?: string; unitsMonth?: number; price?: number; unit?: string }

type SchemeInput = PmegpInput | PmfmeInput | MudraInput;

interface PmegpInput { id: 'pmegp'; category?: Category; area?: Area; activity?: Activity; confirmed?: boolean }

type Category = 'general' | 'special';

type Area = 'urban' | 'rural';

type Activity = 'manufacturing' | 'service';

interface PmfmeInput { id: 'pmfme'; state?: string; district?: string; odopProduct?: string; odop?: boolean; confirmed?: boolean }

interface MudraInput { id: 'mudra'; tarunRepaid?: boolean }

interface GuaranteeInput { cgtmse?: boolean; concessions?: number; ratePct?: number }

interface CostHeadsInput { variable?: Partial<Record<VariableHeadId, number>>; fixed?: Partial<Record<FixedHeadId, number>> }

type VariableHeadId =
  | 'materials' // Materials
  | 'power' // Power and fuel
  | 'otherVariable' // Other variable costs;

type FixedHeadId =
  | 'wages' // Wages and salaries
  | 'rent' // Rent
  | 'repairs' // Repairs and maintenance
  | 'insurance' // Insurance
  | 'admin' // Admin and other overheads;

/** What is offered beside property, each at its value in rupees (engine/data/security.json). */
type PaperSecurities = { deposit?: number; insurance?: number; savings?: number; goldBond?: number };

interface LossesBefore { business?: { fy: string; amount: number }[]; depreciation?: number; notCounted?: boolean }
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `projectCost` | The project cost (₹) |
| `fixedAssets` | Fixed assets (₹) |
| `marginMoney` | Margin for working capital (₹) |
| `termLoan` | The term loan (₹) |
| `promoter` | The promoters' money (₹) |
| `promoterPct` | The promoters' share (%) |
| `subsidy` | Subsidy (₹) |
| `wcLimit` | The working-capital limit (₹) |
| `average` | The average DSCR |
| `lowest` | The lowest DSCR |
| `lowestYear` | The year of the lowest |
| `firstInstalment` | The first instalment (₹) |
| `loanInterest` | All interest on the term loan (₹) |
| `interestBeforeStart` | Interest before the first sale (₹) |
| `sales.<fy>` | Sales of <fy> (₹) |
| `pat.<fy>` | Profit after tax of <fy> (₹) |
| `dscr.<fy>` | DSCR of <fy> |

### A sample case that runs

```json
{
  "tool": "report",
  "id": "sample-report",
  "title": "A new unit's project report",
  "aim": "The usual business of the proving ground",
  "input": {
    "taxBy": "company",
    "cost": {
      "building": 1400000,
      "machinery": 3000000,
      "furniture": 400000,
      "preliminary": 200000
    },
    "loan": {
      "amount": 3500000,
      "ratePct": 10.5,
      "disbursed": "2026-07",
      "moratoriumMonths": 6,
      "tenureMonths": 78,
      "frequency": "monthly",
      "style": "emi"
    },
    "salesBy": "typed",
    "sales": 12500000,
    "salesGrowthPct": 8,
    "monthsToStart": 3,
    "variablePct": 70,
    "fixedCosts": 1500000,
    "fixedGrowthPct": 5,
    "days": {
      "stock": 30,
      "debtors": 30,
      "creditors": 20
    },
    "wcLimit": 1250000,
    "wcRatePct": 11
  }
}
```

## Tool `cma`: CMA

The page: arthaganit.com/cma. The input is `CmaCase`.

- Give the audited years (a1, a2, a3), each with every head. Leave out `est` and `proj` and the engine works them from the books (with `estSales`, this year's sales, if you have it); give them and they are taken as typed.
- Every year's balance sheet must balance: capital + reserves + promoterLoans + termLoans + bankWc + creditors + otherCl = netBlock + nonCurrent + stock + debtors + cash + otherCa.

### The input, as the engine declares it

```ts
type CmaCase = CmaInput & { estSales?: number };

interface CmaInput {
  /** The year now running, the estimate's, starts in April of this year: 2026 for 2026-27. */
  startYear: number;
  /** The figures typed, in rupees, by year and head. An audited year left wholly empty is one the business did not have. */
  figures: Partial<Record<YearId, Partial<Record<HeadId, number>>>>;
  /** The working-capital limit the borrower has now, from all banks (0 if none). */
  existingLimit?: number;
  /** Promoters' loans that stay in the business till the bank is repaid count as the owners' funds. */
  quasiEquity?: boolean;
  /** The collateral offered, at market value (D-UX-52): its realisable sale value counts in the security cover. */
  collateral?: number;
  /** Intangible assets in a year's books, if any (PROJ1b): taken off the net worth for the tangible net worth. */
  intangibles?: Partial<Record<YearId, number>>;
  /** Who runs the business (an id in engine/data/tax.json `borrowers`), under More options (X3, LAW1): the years ahead are
   * then taxed by its slabs or rate (`taxOn`), as every other tool taxes. Without it, the latest audited year's share of
   * profit (the `ahead` rule `tax`, a stated assumption). */
  taxBy?: string;
  /** T13 (LAW1b), under More options: a firm's partners' pay and interest a year, in the books' costs and held in the years
   * ahead as given; their tax adds back what passes the Act's limits for the year (`partnersAddBack`, engine/tax.ts). Not
   * given: within the limits, a stated assumption (`taxedAsBooked`). */
  partners?: Partners;
  /** T6 (LAW1c), under More options: taxes, duties and the employer's PF and gratuity dues unpaid at the return's date, one
   * sum (`Dues`, engine/tax.ts): added back for the tax in the year they are for, deducted in the year paid. Not given: paid
   * on time, a stated assumption (`taxedAsBooked`). */
  dues?: Dues;
  /** TAX1, under More options: the losses the latest return carries forward into the estimate's year, each business loss
   * with the year it arose; the books' loss is not the return's, so none is taken from the audited years without it. */
  lossesBefore?: LossesBefore;
}

/** The CMA's years: three audited (a1 oldest, a3 latest), this year's estimate, next year's projection. */
type YearId = 'a1' | 'a2' | 'a3' | 'est' | 'proj';

/** A head of the books, by its id (engine/data/cma.json). Amounts in rupees. */
type HeadId =
  | 'sales' // Net sales (without GST)
  | 'otherIncome' // Other income
  | 'materials' // Raw materials and goods consumed
  | 'otherDirect' // Wages, power and other direct costs
  | 'employees' // Salaries and other staff costs
  | 'sga' // Selling, admin and other expenses
  | 'depreciation' // Depreciation
  | 'wcInterest' // Interest on working capital
  | 'tlInterest' // Interest on term loans
  | 'tax' // Tax
  | 'drawings' // Drawings or dividend
  | 'capital' // Capital
  | 'reserves' // Reserves and surplus
  | 'promoterLoans' // Unsecured loans from promoters
  | 'termLoans' // Term loans outstanding
  | 'tlDue12' // of which due within 12 months
  | 'bankWc' // Bank borrowing for working capital
  | 'creditors' // Creditors for goods
  | 'otherCl' // Other current liabilities and provisions
  | 'netBlock' // Fixed assets, net of depreciation
  | 'nonCurrent' // Investments and other non-current assets
  | 'stock' // Stock
  | 'debtors' // Debtors
  | 'cash' // Cash and bank balances
  | 'otherCa' // Other current assets;

interface Partners { pay?: number; interest?: number; ratePct?: number }

interface Dues { amount: number; owed?: string; paid?: string }

interface LossesBefore { business?: { fy: string; amount: number }[]; depreciation?: number; notCounted?: boolean }
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `limit` | The working-capital limit, turnover method (₹) |
| `proposed` | The limit proposed (₹) |
| `over` | Proposed above the limit (₹) |
| `sales.<year>` | Sales, <fy> (₹) |
| `netProfit.<year>` | Net profit, <fy> (₹) |
| `currentRatio.<year>` | Current ratio, <fy> |
| `tolTnw.<year>` | TOL/TNW, <fy> |
| `dscr.<year>` | DSCR, <fy> |

### A sample case that runs

```json
{
  "tool": "cma",
  "id": "sample-cma",
  "title": "A running business's CMA",
  "aim": "The usual business of the proving ground",
  "input": {
    "startYear": 2026,
    "existingLimit": 0,
    "figures": {
      "a3": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      }
    },
    "taxBy": "company",
    "estSales": 13500000
  }
}
```

## Tool `projections`: Projections (cash-credit renewal)

The page: arthaganit.com/projections. The input is `ProjInput`.

- `past.last` is the latest year's books, `past.before` the year before; the same heads as the CMA.
- `borrower` is who runs the business: "proprietor", "firm", "company".

### The input, as the engine declares it

```ts
interface ProjInput extends ProjLevers {
  /** The year now running, the estimate's, starts in April of this year: 2026 for 2026-27 (today's, changeable). */
  startYear: number;
  /** Last year's books audited (one year asked) or not (two years asked). */
  audited?: boolean;
  /** The books, by year: `last` the year ended last March, `before` the one before it (asked only when not audited). */
  past: Partial<Record<PastId, Partial<Record<HeadId, number>>>>;
  /** This year's sales expected, in rupees; optional. */
  estSales?: number;
  /** The one growth rate for the years ahead, per cent a year. */
  growthPct?: number;
  /** Who runs the business, so who pays the tax (tax.json): asked, as the books' heads cannot show it (PROJ1b). */
  borrower?: string;
  // More options
  /** T13 (LAW1b): a firm's partners' pay and interest a year, already in the books' costs, held ahead as given; the tax adds
   * back what passes the Act's limits for the year (`partnersAddBack`). Not given: within the limits, a stated assumption. */
  partners?: Partners;
  /** T6 (LAW1c): taxes, duties and the employer's PF and gratuity dues unpaid at the return's date, one sum (`Dues`,
   * engine/tax.ts): back for the tax in the year they are for, off in the year paid. Not given: paid on time. */
  dues?: Dues;
  /** The term loans' rate, per cent a year, in place of the books'. */
  tlRatePct?: number;
  /** The monthly instalment on all the term loans, in rupees: with it they follow their own schedule (engine/schedule.ts). */
  tlEmi?: number;
  /** The cash-credit rate, per cent a year, in place of the books'. */
  wcRatePct?: number;
  /** Intangible assets in each past year's books, off the tangible net worth; held ahead at last year's. */
  intangibles?: Partial<Record<PastId, number>>;
  /** The cash-credit limit now, from all banks: shown beside the limit worked out, and the most borrowed this year. */
  existingLimit?: number;
  quasiEquity?: boolean;
  collateral?: number;
  /** A fresh or enhanced limit's levels instead of a renewal's. */
  fresh?: boolean;
}

interface ProjLevers {
  /** Capital the promoters bring in this year, in rupees. */
  capitalIn?: number;
  /** Drawings or dividend as a share of each year's profit after tax, per cent, in place of last year's (this year: the half ahead). */
  drawingsPct?: number;
  /** The most bank borrowing for working capital in every year ahead, in rupees, below this year's limit and the limit after. */
  bankWc?: number;
  /** Debtors and stock in days (of sales, and of the cost of sales) in the years ahead, in place of growing with sales. */
  debtorDays?: number;
  stockDays?: number;
  /** Creditors in days of materials in the years ahead, in place of growing with sales. */
  creditorDays?: number;
}

type PastId = 'before' | 'last';

/** A head of the books, by its id (engine/data/cma.json). Amounts in rupees. */
type HeadId =
  | 'sales' // Net sales (without GST)
  | 'otherIncome' // Other income
  | 'materials' // Raw materials and goods consumed
  | 'otherDirect' // Wages, power and other direct costs
  | 'employees' // Salaries and other staff costs
  | 'sga' // Selling, admin and other expenses
  | 'depreciation' // Depreciation
  | 'wcInterest' // Interest on working capital
  | 'tlInterest' // Interest on term loans
  | 'tax' // Tax
  | 'drawings' // Drawings or dividend
  | 'capital' // Capital
  | 'reserves' // Reserves and surplus
  | 'promoterLoans' // Unsecured loans from promoters
  | 'termLoans' // Term loans outstanding
  | 'tlDue12' // of which due within 12 months
  | 'bankWc' // Bank borrowing for working capital
  | 'creditors' // Creditors for goods
  | 'otherCl' // Other current liabilities and provisions
  | 'netBlock' // Fixed assets, net of depreciation
  | 'nonCurrent' // Investments and other non-current assets
  | 'stock' // Stock
  | 'debtors' // Debtors
  | 'cash' // Cash and bank balances
  | 'otherCa' // Other current assets;

interface Partners { pay?: number; interest?: number; ratePct?: number }

interface Dues { amount: number; owed?: string; paid?: string }
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `limit` | The working-capital limit (₹) |
| `limitFy` | The year the limit is for |
| `growthPct` | Sales growth per year (%) |
| `sales.<year>` | Sales, <fy> (₹) |
| `netProfit.<year>` | Net profit, <fy> (₹) |
| `currentRatio.<year>` | Current ratio, <fy> |
| `dscr.<year>` | DSCR, <fy> |
| `gap.<year>` | Funding gap still open, est (₹) |

### A sample case that runs

```json
{
  "tool": "projections",
  "id": "sample-projections",
  "title": "A cash-credit renewal",
  "aim": "The usual business of the proving ground",
  "input": {
    "startYear": 2026,
    "audited": true,
    "past": {
      "last": {
        "sales": 12500000,
        "otherIncome": 0,
        "materials": 7000000,
        "otherDirect": 1750000,
        "employees": 900000,
        "sga": 600000,
        "depreciation": 300000,
        "wcInterest": 137500,
        "tlInterest": 367500,
        "tax": 361250,
        "drawings": 0,
        "capital": 869177,
        "reserves": 0,
        "promoterLoans": 0,
        "termLoans": 3500000,
        "tlDue12": 583333,
        "bankWc": 1250000,
        "creditors": 383562,
        "otherCl": 0,
        "netBlock": 4400000,
        "nonCurrent": 0,
        "stock": 575342,
        "debtors": 1027397,
        "cash": 0,
        "otherCa": 0
      }
    },
    "growthPct": 8,
    "borrower": "company"
  }
}
```

## Tool `estimate`: Construction estimate

The page: arthaganit.com/estimate. The input is `ArchitectInput`.

- `city` is one of: "bengaluru", "chennai", "delhi", "hyderabad", "mumbai", "pune".
- `area` is the carpet area (or the plot's built-up area for a house, as the comments say), in `areaUnit` (sqft when absent).

### The input, as the engine declares it

```ts
interface ArchitectInput {
  kind?: WorkKind;
  /** With repair or renovate only: one part of the home on its own (D-UX-276). */
  part?: Part;
  property?: 'flat' | 'house';
  /** For a new house: its floors, 1 (the ground floor only) to 5 (G+4); for an extension, the floors being added on top, 1 or 2. */
  floors?: number;
  /** A city's id from the list, or 'other'. */
  city?: string;
  /** The carpet area, or for a new house the built-up area of all floors (for an extension, of the floors added), in `areaUnit` (sq ft unless said). */
  area?: number;
  areaUnit?: 'sqft' | 'sqm';
  bhk?: Bhk;
  level?: Level;
  /** Sections switched on or off against the kind's own list. */
  sections?: Record<string, boolean>;
  /** A section's own level (its slider), against the package level. */
  sliders?: Record<string, Level>;
  /** A line's own item, by the line's key: the user's choice of brand or quality. */
  items?: Record<string, string>;
  /** The ceiling height in metres, against the rule's. */
  heightM?: number;
  /** A room's own size, by the room's id (living, bedroom-2, bath-1…): its two sides in metres, the longer one its length. */
  rooms?: Record<string, { l: number; b: number }>;
  /** A room's own level, by the room's id: above the section's slider and below a line's own item (A4). */
  roomLevels?: Record<string, Level>;
  /** A room's size word, by the room's id (R1): Medium when not given; the passage and the balcony take none. */
  roomWords?: Record<string, SizeWord>;
  /** The bathrooms in order (R2): each the id of the bedroom it is attached to, or null for a common one; absent, the programme's. */
  baths?: (string | null)[];
  /** The balcony (R2): false takes it out; absent or true, the programme's, if it has one. */
  balcony?: boolean;
  /** The rooms added to the programme (R2b), each at most once: a pooja room, a study, a utility, a store; absent, none. */
  extras?: ExtraKind[];
  /** For a new house or a commercial building (EST10b): the plot's two sides in metres, the longer one its length; else the plot is the outline with the rule's margins. */
  plot?: { l: number; b: number };
  /** For a new house: the city's sewer reaches the plot, so a sewer connection takes the septic tank's place. */
  sewer?: boolean;
  /** For a new house: a lift or none, over the rule's (a lift from its floors up); Expert's (UX-39.2). */
  lift?: boolean;
  /** For a new house or an extension: the kg of steel a sq ft, over the rule's; Expert's (UX-39.2). */
  steel?: number;
  /** For a factory shed (EST9): the workers on its largest shift, for its toilets and water; and its width across the frames, Expert's. */
  workers?: number;
  widthM?: number;
  /** For a commercial building (EST10): what it holds; and its basements, Expert's, over the parking's (the floors, the
   * area of all floors above the ground, the floor-to-floor height as heightM and the lift as lift). */
  holds?: Holds;
  basements?: number;
  /** For a commercial building, Expert's over the rules (EST10b): the car spaces, the columns' spacing in metres, the stairs,
   * the outer walls' share of glass and the common areas' share of the area, each a share from 0 to 1. */
  cars?: number;
  bayM?: number;
  stairs?: number;
  glassShare?: number;
  commonsShare?: number;
}

type WorkKind = 'build' | 'extend' | 'renovate' | 'interiors' | 'factory' | 'commercial';

type Part = 'kitchen' | 'bathrooms' | 'paint';

type Bhk = '1RK' | '1' | '2' | '3' | '4' | '5';

type Level = 1 | 2 | 3 | 4 | 5;

type SizeWord = 'compact' | 'medium' | 'above' | 'spacious';

type ExtraKind = 'pooja' | 'study' | 'utility' | 'store';

type Holds = 'shops' | 'offices' | 'both';
```

### Readings you may expect

Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.

| id | what it is |
|---|---|
| `total` | The estimate, all in (₹) |
| `perSqft` | A square foot (₹) |
| `carpetSqft` | Carpet area (sq ft) |
| `builtSqm` | Built-up area (sq m) |
| `section.structure` | Structure (₹) |
| `section.waterproofing` | Waterproofing (₹) |
| `section.exterior` | Terrace, exterior and stairs (₹) |
| `section.flooring` | Flooring (₹) |
| `section.walls` | Walls and paint (₹) |
| `section.ceiling` | Ceiling (₹) |
| `section.bathrooms` | Bathrooms (₹) |
| `section.kitchen` | Kitchen (₹) |
| `section.doors` | Doors and windows (₹) |
| `section.electrical` | Electrical (₹) |
| `section.decor` | Lights and decoration (₹) |
| `section.plumbing` | Plumbing (₹) |
| `section.outside` | Outside works (₹) |
| `section.water` | Water (₹) |

### A sample case that runs

```json
{
  "tool": "estimate",
  "id": "sample-estimate",
  "title": "A 2,000 sq ft house on two floors in Pune",
  "aim": "The plain build",
  "input": {
    "kind": "build",
    "floors": 2,
    "city": "pune",
    "area": 2000,
    "bhk": "3",
    "level": 1
  }
}
```
