/**
 * A project report for a term loan with working capital: the cost of the project and how it is financed; the projected
 * profit and loss, balance sheet and cash flow, year by year over the term loan's years; the DSCR; break-even; the usual
 * ratios; and the working-capital assessment on 75% of the requirement and by the turnover method. Pure, no DOM.
 * Profit, tax, the loan's schedule and the DSCR come from dscr.ts (planStatement), worked out twice there; the rest is
 * checked by report-check.ts. Nothing is returned unless both agree and the balance sheet balances.
 */
import DATA from './data/report.json';
import DEFAULTS from './data/defaults.json';
import { PRESETS, amortization, drawNeeds, firstUseShare, isFy, loanTimeline, lowestOf, planStatement, runningNeeds, type Amortization, type Blocked, type Definition, type LoanInput, type Needs, type Plan, type ProjectionYear, type Without } from './dscr';
import { beyondSchedule, fyOf, monthAfter, termsOf, type HolidayInterest, type LoanTerms, type RunningTerms, type TenureLoan } from './loan';
import { MOST } from './schedule';
import { monthsOf, series } from './project';
import { GUARANTEES, cgtmseRate, guaranteeFee, type FeeYear, type GuaranteeId } from './guarantee';
import { guaranteeFeeCheck, marginCheck, pmegpCheck, pmfmeCheck, reportCheck, workedLimitCheck } from './report-check';
import { monthsCheck } from './dscr-check';
import { soldBy } from './sold-by';
import { breakEven, type BreakEven } from './break-even';
import { odopOf } from './odop';
import { borrowerOf, COMPANY_TAX, partnersNeeds, PROPRIETOR_TAX, TAXED_AS_BOOKED, type Dues, type LossesBefore, type Partners } from './tax';
import { apart as readApart, castToTotal, inr, lakhCrore, saidApart } from './util';
import RATIOS from './data/ratios.json';
import { countedPapers, PAPER_KINDS, paperRule, type Counted, type PaperSecurities } from './security';
import { oddLimit, type Odd } from './odd';
import { workYear, type Books } from './ratio-set';

export const HEADS = DATA.heads;
/** The report's stated assumptions (report.json), with the tax law's set-off of a loss after the tax (TAX1, D-POL-28): the
 * DSCR's own words (defaults.json `losses`), one text for both tools; and the profit the tax sees (T6, T13, LAW1). */
const LOSSES_ASSUMED = DEFAULTS.assumptions.find((a) => a.id === 'losses')!;
export const ASSUMPTIONS = DATA.assumptions.flatMap((a) => (a.id === 'tax' ? [a, PROPRIETOR_TAX, COMPANY_TAX, LOSSES_ASSUMED, TAXED_AS_BOOKED] : [a]));
/** The day the assumptions were set, as dd-mm-yyyy: said beside each, on tap (NEW4). */
export const ASSUMED_SET = DATA.date.split('-').reverse().join('-');
export const METHOD = DATA.method;
/** The method as equations, name and working (UX-43.2): the paper's annex prints these, never the sentences. */
export const EQUATIONS = DATA.equations as [string, string][];
export type HeadId = (typeof DATA.heads)[number]['id'];
/** Costs by head (expert mode, D-UX-112): those that vary with sales, as a % of sales; the rest in rupees a month. */
export const COST_HEADS = DATA.costHeads;
export const WORKING_CAPITAL = DATA.workingCapital;
export type VariableHeadId = (typeof DATA.costHeads.variable)[number]['id'];
export type FixedHeadId = (typeof DATA.costHeads.fixed)[number]['id'];
export interface CostHeadsInput { variable?: Partial<Record<VariableHeadId, number>>; fixed?: Partial<Record<FixedHeadId, number>> }
export interface HeadAmount { id: VariableHeadId | FixedHeadId; label: string; amount: number }
export const PMEGP = DATA.schemes.pmegp;
export const MUDRA = DATA.schemes.mudra;
export const PMFME = DATA.schemes.pmfme;
export type MudraLevel = (typeof MUDRA.levels)[number];
/** The day the report's rules and the schemes are next due for a review (Q2, D-DATA-19). */
export const REPORT_REVIEW_BY = DATA.reviewBy;
export type Category = keyof typeof PMEGP.ownPct;
export type Area = keyof typeof PMEGP.subsidyPct.general;
export type Activity = keyof typeof PMEGP.ceiling;
/** A government scheme the project is financed under, one at a time (D-UX-49, SCH1): PMEGP, PMFME or Mudra. */
export type SchemeInput = PmegpInput | PmfmeInput | MudraInput;
/** `confirmed`: the borrower confirms PMEGP's conditions (engine/data/report.json); unconfirmed, the report flags them. */
export interface PmegpInput { id: 'pmegp'; category?: Category; area?: Area; activity?: Activity; confirmed?: boolean }
/** PMFME's grant for a micro food-processing unit (ODOP1): `state` and `district` pick the district's One District One
 * Product from the ministry's list (ODOP1b, engine/odop.ts), which then wins over `odopProduct`; a district newer than the
 * list gives no state and its product as typed; `odop`, the unit makes that product; `confirmed`, PMFME's conditions
 * (engine/data/report.json). None of them moves a figure: unsaid, the report flags them. */
export interface PmfmeInput { id: 'pmfme'; state?: string; district?: string; odopProduct?: string; odop?: boolean; confirmed?: boolean }
/** `tarunRepaid`: the borrower has repaid a Tarun loan, which alone opens Tarun Plus, above ₹10 lakh. */
export interface MudraInput { id: 'mudra'; tarunRepaid?: boolean }
/** The guarantee on the loans: CGFMU's on a Mudra loan, always; on another loan CGTMSE's when ticked, with the number of
 * its concessions that apply (0 to 3). A rate typed from the sanction letter (% a year) takes the place of the scheme's. */
export interface GuaranteeInput { cgtmse?: boolean; concessions?: number; ratePct?: number }
/** A product or service sold (D-UX-109): what it is, how many a month at full running, and its price a unit; `unit` is
 * what it is sold by (an id in `SOLD_BY`, OR6), a word that changes no sum. */
export interface ProductInput { name?: string; unitsMonth?: number; price?: number; unit?: string }
/** A product's line in a year: the units sold (at the year's use of the capacity, for its months of sales), the price a
 * unit that year, and the sales; the lines add up to the year's sales. `unit` as typed, passed through. */
export interface ProductYear { name: string; units: number; price: number; sales: number; unit?: string }

export interface ReportInput {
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

export interface CostLine { id: HeadId | 'margin' | 'wc' | 'idc' | 'fee'; label: string; amount: number }
/** PR-01, PR-06 (D-POL-86): the working capital of the first year at its full rate: `need`, the requirement (stock and
 * debtors less creditors); `limit`, the bank's cash-credit limit; `margin`, what the promoters bring; `inCost`, what the
 * cost of project holds of it: the margin, or on a `composite` loan (PMEGP, Mudra) the margin and the limit together. */
export interface WorkingCapital { fy: string; need: number; stock: number; debtors: number; creditors: number; margin: number; limit: number; composite: boolean; inCost: number; marginPct: number }
export interface Flow {
  capital: number; subsidy: number; unsecured: number; termLoan: number; pat: number; depreciation: number; preliminary: number; wcLoan: number; creditors: number; sources: number;
  fixedAssets: number; preliminarySpent: number; stock: number; debtors: number; repaid: number;
  /** DRAW: the owner's drawings in the year, a use of cash (0 but for a proprietor who takes some). */
  drawings: number; uses: number; net: number; opening: number; closing: number;
}
export type RatioPart = 'currentRatio' | 'debtEquity' | 'tolTnw' | 'interestCover' | 'netMarginPct' | 'facr' | 'dscr'
  | 'grossMarginPct' | 'ebitdaMarginPct' | 'roce' | 'roe' | 'assetTurnover';
export interface ReportYear {
  fy: string;
  /** Months of sales in the year, the use of the capacity and the sales by product (by drivers only). */
  months: number; utilisationPct?: number; products?: ProductYear[];
  /** In an expansion, the year's sales split: today's business (a whole year) and the new line (its months); they add up to `sales`. */
  today?: number; line?: number;
  sales: number; variable: number; fixed: number;
  /** The variable and fixed costs by head, when they were given by head: they add up to `variable` and `fixed`. */
  heads?: { variable: HeadAmount[]; fixed: HeadAmount[] };
  pbdit: number; depreciation: number;
  /** The depreciation the tax allows: the books' (`depreciation`) are for the months run in a part first year, the tax's
   * half a year's under 180 days; each on its own written-down value from then on (SIM1p). */
  taxDepreciation: number; preliminary: number; tlInterest: number; wcInterest: number;
  /** `tlInterest` in two (O3): on the new term loan and on the loans already running; they add up to it. */
  tlInterestNew: number; tlInterestRunning: number;
  /** The guarantee fee in the year, a finance cost (0 without a guarantee). `interestAdded`, the part of `tlInterest` added
   * to the loan and not paid, not deducted for tax in its year; `released`, added interest the year's instalments repay,
   * deducted then; `partnersAdded`, a firm's partners' pay and interest above the year's limits (T13, LAW1b); `taxProfit`,
   * the profit the tax sees before losses: pbt + interestAdded − released + duesAdded + partnersAdded (D-POL-29). */
  guaranteeFee: number; pbt: number; interestAdded: number; released: number; partnersAdded: number; /** T6 (LAW1c): unpaid dues back for the tax in their year, off (negative) in the year paid. */ duesAdded: number; taxProfit: number; tax: number; pat: number;
  /** `drawnToDate`, DRAW: the owner's drawings to the year's end, taken off the capital account (0 but for a proprietor). */
  capital: number; subsidy: number; retained: number; drawnToDate: number; netWorth: number; unsecured: number; termLoan: number;
  /** CONV2 (D-POL-74): the part of `termLoan` repaid in the next twelve months, a current liability in the ratios. */
  due12: number; wcLoan: number; creditors: number; liabilities: number;
  grossBlock: number; accumulated: number; netBlock: number; preliminaryLeft: number; stock: number; debtors: number; cash: number; assets: number;
  flow: Flow;
  /** `principal`, the new loan's, repaid in the cash flow; `principalRunning`, the loans already running's, in the debt
   * service only (O3); `servicePrincipal`, all term-loan principal in the debt service. */
  available: number; service: number; principal: number; principalRunning: number; servicePrincipal: number; serviceInterest: number; dscr?: number; counted: boolean;
  /** Sales less variable costs; fixed costs with depreciation, the write-off and all interest: break-even's two sides. */
  contribution: number; fixedAll: number; bepPct?: number; bepSales?: number; cashBepPct?: number;
  currentRatio?: number; debtEquity?: number; tolTnw?: number; interestCover?: number; netMarginPct: number; facr?: number;
  /** The profitability and efficiency ratios (RATIOS), worked by engine/ratio-set.ts; none while the bottom is at or below nil. */
  grossMarginPct?: number; ebitdaMarginPct?: number; roce?: number; roe?: number; assetTurnover?: number; stockDays?: number; debtorDays?: number; creditorDays?: number;
  /** The year as a lender reads it, for engine/ratio-set.ts's ratios year by year (`ratioRows`). */
  books: Books;
  /** Each ratio's two sides, the ratio being top ÷ bottom (net margin: × 100), so a paper can show the working (SPEC4). */
  ratioParts: Record<RatioPart, { top: number; bottom: number }>;
  /** The security for the loans (net fixed assets, stock and debtors), what it secures (the term loan and the limit
   * outstanding) and the security cover with the collateral's realisable sale value, once the collateral is typed. */
  security: number; secured: number; securityCover?: number;
  currentAssets: number; gap: number; mpbf: number; turnoverNeed: number; turnoverBank: number;
}
/** PMEGP's margin money or PMFME's grant on this project, and what the engine flags against the scheme's rules (never a
 * decision). PMEGP: `base` its project cost up to `ceiling`. PMFME (ODOP1): `cost` the project cost without land (the
 * fixed assets, preliminary expenses and margin money), `base` the eligible cost (plant and machinery and the civil work
 * up to `civil.allowed`), `ceiling` the most of the grant itself, `capped` when it binds. */
export interface SchemeResult {
  id: 'pmegp' | 'pmfme'; label: string; cost: number; base: number; ratePct: number; subsidy: number; sanctioned: number;
  ownPct: number; ownMinPct: number; workingCapitalPct: number; workingCapitalMaxPct: number; ceiling: number; flags: string[];
  /** `worked`: PMFME's grant before its cap, the rate on the cost it counts (WB2 draws it against the cap). */
  capped?: boolean; worked?: number;
  /** PMFME's civil work: the building typed, the part counted (`allowed`, at most `most`, under 30% of the cost it counts) and the machinery. */
  civil?: { building: number; allowed: number; most: number; machinery: number }; lockInYears: number;
}
/** A Mudra loan's level by the term loan and the limit in all, and where to apply. */
export interface MudraResult { level: MudraLevel; total: number; collateralFreeUpTo: number; apply: { label: string; url: string } }
/** The guarantee and its fee: the rate (the scheme's, or `typed`), the cover that sets CGTMSE's slab, the fee before the
 * first sales (in the cost of the project), over the whole loan, and in each year of it from its first draw. */
/** `cover`: the loans in all, which set CGTMSE's slab; `guaranteed`: the part guaranteed, the loans less `collateral`, the
 * collateral's value set against them under CGTMSE's hybrid security (0 without collateral, and under CGFMU). */
export interface GuaranteeResult { id: GuaranteeId; label: string; ratePct: number; typed: boolean; cover: number; guaranteed: number; collateral: number; concessions: number; beforeStart: number; total: number; years: FeeYear[] }
export interface Report {
  start: string; scheme?: SchemeResult; mudra?: MudraResult; guarantee?: GuaranteeResult; interestBeforeStart: number;
  /** Cash below nil: `first` the first year under nil, `fy` the year at its lowest, and `need` the promoters' money more that
   * keeps every year at nil or above (OR11a2, D-UX-247). */
  cashShort?: { first: string; fy: string; lowest: number; need: number };
  /** A new unit's first year of sales when it has fewer than 12 months of them (SIM1p, D-POL-47): its interest cover is
   * shown, worked on its own months, and judged from the next year, the first full one; an 11-month year is still a part
   * year. None for an expansion, whose business sells all year. */
  partFirst?: { fy: string; months: number };
  /** PROVE1: odd answers, said beside the answer and never refused (engine/odd.ts). */
  odd?: Odd[];
  /** FIND3 (rule 16): every sale loses money, materials and other variable costs at 100% of sales or more, worked as typed
   * and said in plain words, never refused at the field. `lossPer100` is what each ₹100 of sales loses before any fixed
   * cost: worked twice, the share typed less 100 and a year's own variable costs less its sales, per ₹100 of them. */
  losesOnSale?: { lossPer100: number; variablePct: number };
  cost: CostLine[]; fixedAssets: number; marginMoney: number; projectCost: number; workingCapital: WorkingCapital;
  /** The bank's total credit exposure: the term loan as sanctioned and the working-capital limit. `interest`, the
   * moratorium's interest the loan carries besides (added to it, or owed till its one sum), and `peak`, the most the bank
   * is owed with it: never called the total (Rahul, 26-12-2026, UX-93). Worked twice, the second from the schedule's months. */
  exposure: { termLoan: number; wcLimit: number; total: number; interest: number; peak: number };
  /** The means of finance: the term loan as drawn; `interestAdded`, the interest before the first sale added to it;
   * `earnings`, the part of that interest an expansion pays from the business's own earnings; the promoters the rest;
   * `wcLoan`, the working-capital limit, among the means only on a composite loan (PR-01, else 0). `promoter` is the
   * margin money alone: the cost of project less the loans and the subsidy (PR-11). `kept` is the extra cash the promoters
   * hold in the business over and above it, and `capital` all they bring in, the balance sheet's opening capital: the
   * contribution, an expansion's `earnings` and `kept`. */
  finance: { termLoan: number; wcLoan: number; interestAdded: number; earnings: number; subsidy: number; unsecured: number; promoter: number; total: number; promoterPct: number; kept: number; capital: number };
  /** The interest on the term loan before the first sale (the cost's `idc` line, D-POL-13, IDC1) by who pays it: added to
   * the loan, the promoters (a new unit), the business's own earnings (an expansion). `later`: the holiday's interest
   * after the first sale added to the loan, a cost of its year never paid in cash, deducted for tax only as the
   * instalments repay it (D-POL-29). `short`: an expansion whose spare cash
   * in its first year in the report, after its loans, is less than its part. */
  idc: { way: HolidayInterest; total: number; loan: number; promoters: number; business: number; later: number;
    /** The part of it put to the cost of the assets (all of it, unless there is no asset but land), claimed through
     * their depreciation (SIM1p); the rest is written off with the preliminary expenses. */
    assets: number; short?: { fy: string; spare: number };
    /** SIM22c: each year of the schedule that bears interest before the first sale, its interest split: `before` the
     * first sale (to the assets' cost, or written off with the preliminary expenses when there is no asset but land) and
     * `after` it (in the profit and loss), adding to the schedule's figure for the year. Worked twice: the months of the
     * engine's schedule and of the closed form; the profit's own interest on the new loan. */
    years: { fy: string; before: number; after: number; /** The two to the rupee, adding to the year's interest to the rupee (`castToTotal`). */ shown: [number, number] }[] };
  /** CONV1: the subsidy's part of the assets that wear out, taken off their cost for the tax's depreciation alone (s.39(1)(d)):
   * `off` in all, shared by cost over `over`, PMEGP's project cost (`by` 'project') or the assets that wear out ('assets'). */
  subsidyTax?: { off: number; over: number; by: 'project' | 'assets' | 'heads' };
  /** The collateral's market value, realisable sale value and distress sale value (engine/data/ratios.json). */
  /** With paper securities beside it, all three hold them too: their value in `market`, the part counted in `rsv` and `dsv`. */
  collateral?: { market: number; rsv: number; dsv: number };
  /** W3 (PR-15): the paper securities alone, each with the part counted. */
  papers?: Counted;
  /** `lowest`: the lowest year's DSCR among the years that set a suggestion (D-POL-58): a new unit's part first year of
   * sales is shown in `years` and counted in the average (D-POL-30), never the lowest year judged, unless no other year
   * counts. The plan's own lowest over every counted year stays in `plan.statement.minimum`. */
  wcLimit: number; years: ReportYear[]; average?: number; lowest?: { dscr: number; fy: string }; plan: Plan;
  /** The average without the last year counted, when it is a part year (D-POL-25, engine/data/dscr.json `lastPartYear`): a
   * benchmark for the average is met only when this meets it too (engine/ratios.ts `testedAverage`). Worked twice with the plan. */
  without?: Without;
  /** DSCR8 A5: the average without the first year counted, when the loan's first instalments fall in it and fewer than a
   * year's, and without that year and the last part year both; kept in the working only, never tested (Q4, D-POL-30) (engine/data/dscr.json `firstPartYear`). */
  withoutFirst?: Without; withoutBoth?: Without;
  /** What the DSCR's plan was given, so the lenders' extra readings (engine/lender.ts: break points, all borrowings) run on
   * the very same plan (DSCR8 A4, A6). */
  planInput: { proj: ProjectionYear[]; loan: LoanInput; def: Definition; start?: string };
  /** The term loan's interest over the whole loan and its first and last instalments, interest and principal together,
   * from its repayment schedule (worked twice in amortization) (OR5). */
  loanInterest: number; firstInstalment: number; lastInstalment: number;
  /** The term loan's repayment schedule month by month, the one every figure above is drawn from, and the terms it was
   * worked on (after a PMEGP subsidy): the page and the papers draw the loan's life from it (O2), working nothing new. */
  debt: Amortization; loanTerms: LoanInput;
}

/** A year's three break-even figures, from the one sum (engine/break-even.ts); none while there is no contribution. */
const bepOf = (b?: BreakEven) => (b ? { bepPct: b.bepPct, bepSales: b.bepSales, cashBepPct: b.cashBepPct } : {});
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const money = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
const blocked = (where: string): Blocked => ({ blocked: `The two independent calculations do not agree on ${where}, so no figures are shown.` });
const DSCR_METHOD = (PRESETS.find((p) => p.id === DATA.dscrMethod) as { choice: Definition }).choice;

/** Mudra's level for the term loan and the limit in all; none above the ₹20 lakh it lends in all. */
export const mudraLevel = (total: number): MudraLevel | undefined => MUDRA.levels.find((v) => total <= v.upTo);

/** On a Mudra loan, what the cost of the project as worked needs beyond the promoters' most, the subsidy, the unsecured
 * loans and the largest term loan within Mudra's ₹20 lakh in all (the limit as typed); none when they fund it (D-UX-111). */
export function mudraShort(r: Report, promotersMost: number): number | undefined {
  if (!r.mudra) return undefined;
  const short = r.projectCost - r.finance.wcLoan - r.finance.subsidy - r.finance.unsecured - promotersMost - (MUDRA.mostInAll - r.wcLimit);
  return short > 0.005 ? short : undefined;
}

const typedHeads = <K extends string>(h: Partial<Record<K, number>> | undefined) => Object.entries(h ?? {}).filter(([, v]) => v !== undefined) as [K, number][];
/** The variable costs (% of sales) and a full first year's fixed costs: as given, or added up from the heads. */
export function costsOf(x: ReportInput): { variablePct?: number; fixedCosts?: number } {
  const v = typedHeads(x.costHeads?.variable), f = typedHeads(x.costHeads?.fixed);
  return {
    variablePct: x.variablePct ?? (v.length ? v.reduce((t, [, p]) => t + p, 0) : undefined),
    fixedCosts: x.fixedCosts ?? (f.length ? 12 * f.reduce((t, [, m]) => t + m, 0) : undefined),
  };
}

/** A side's costs split by its typed heads (more than 0), in their shares; none without any. */
function splitOf<K extends string>(h: Partial<Record<K, number>> | undefined, side: 'variable' | 'fixed', total: number): HeadAmount[] {
  const typed = typedHeads(h).filter(([, a]) => a > 0), sum = typed.reduce((t, [, a]) => t + a, 0);
  const label = (id: string) => (COST_HEADS[side] as { id: string; label: string }[]).find((c) => c.id === id)?.label ?? id;
  return sum > 0 ? typed.map(([id, a]) => ({ id: id as HeadAmount['id'], label: label(id), amount: (total * a) / sum })) : [];
}

/** The first year's sales at its full rate (a year of sales at that year's use of the capacity), or none while a figure
 * it needs is missing. */
export function firstRun(x: ReportInput): number | undefined {
  if (x.salesBy === 'typed') return isNum(x.sales) ? x.sales : undefined;
  const u = x.utilisationPct?.[0], today = x.salesBy === 'expansion' ? x.sales : 0;
  const lines = x.products ? x.products.map((p) => [12 * (p.unitsMonth as number), p.price as number]) : [[x.capacity as number, x.price as number]];
  const full = lines.reduce((t, [n, p]) => t + n * p, 0);
  return isNum(full) && isNum(u) && isNum(today) ? today + (full * u) / 100 : undefined;
}

/** Whether the scheme's loan is composite (PR-01, D-POL-86): PMEGP and Mudra lend for the assets and the working capital
 * together, so the whole requirement is in the cost of project and the limit among the means of finance. */
export const isComposite = (x: ReportInput): boolean => x.scheme?.id === 'pmegp' || x.scheme?.id === 'mudra';

/** The margin for working capital (PR-01, D-POL-86): on a term loan with a cash-credit limit at least the promoters' share
 * of the requirement (`report.json` `workingCapital.marginPct`), and whatever the limit leaves unmet; on a composite loan
 * what the limit leaves. */
const marginOn = (need: number, limit: number, composite: boolean) => Math.max(composite ? 0 : (need * DATA.workingCapital.marginPct) / 100, need - limit, 0);

/** PR-06: what the working capital adds to the cost of project, from the answers alone, before the whole report can be
 * worked: the first full year's requirement, the promoters' margin on it, the limit, and what goes into the cost (the
 * margin; on a composite loan the limit with it). None while a figure it needs is missing, or when `marginCheck` disagrees. */
export interface WorkingCapitalAsk { need: number; margin: number; marginPct: number; limit: number; inCost: number; composite: boolean }
export function workingCapitalAsk(x: ReportInput): WorkingCapitalAsk | undefined {
  const run = firstRun(x), v = costsOf(x).variablePct, d = x.days, limit = x.wcLimit;
  if (run === undefined || !isNum(v) || !d || !isNum(d.stock) || !isNum(d.debtors) || !isNum(d.creditors) || !isNum(limit) || limit < 0) return undefined;
  const runVariable = (run * v) / 100, held = x.standingStock?.amount ?? 0, composite = isComposite(x);
  const need = Math.max(0, (runVariable * d.stock) / 365 + held + (run * d.debtors) / 365 - (runVariable * d.creditors) / 365), margin = marginOn(need, limit, composite);
  if (!money(margin, marginCheck(run, v, d as { stock: number; debtors: number; creditors: number }, held, limit, composite))) return undefined;
  return { need, margin, marginPct: need > 0 ? (margin / need) * 100 : 0, limit, inCost: margin + (composite ? limit : 0), composite };
}

/** The working-capital limit worked out (D-UX-112, D-POL-86): the lower of the bank's 75% of the requirement (the first
 * year's stock and debtors at its full rate, less its creditors), the borrower's margin being the other 25%, and the bank's
 * share of that year's sales by the turnover method; none while sales, the variable costs or the days are missing. A stock
 * held from the start (UX-72.1) is left out, which errs cautious. Checked by `workedLimitCheck`. */
export function workedLimit(x: ReportInput): { need: number; turnover: number; limit: number } | undefined {
  const run = firstRun(x), v = costsOf(x).variablePct, d = x.days;
  if (run === undefined || !isNum(v) || !d || !isNum(d.stock) || !isNum(d.debtors) || !isNum(d.creditors)) return undefined;
  const runVariable = (run * v) / 100, stock = (runVariable * d.stock) / 365, debtors = (run * d.debtors) / 365, creditors = (runVariable * d.creditors) / 365;
  const need = Math.max(0, ((stock + debtors - creditors) * (100 - DATA.workingCapital.marginPct)) / 100), turnover = (run * DATA.workingCapital.turnoverBankPct) / 100;
  const limit = Math.min(need, turnover), again = workedLimitCheck(run, v, d as { stock: number; debtors: number; creditors: number });
  return money(limit, again) ? { need, turnover, limit } : undefined;
}

/** A working-capital limit far above the gap it funds (D-POL-50): flagged, never cut. `gap` is the first year's stock and
 * debtors less creditors at its full rate, the gap the limit asked is set against (CONV3: each year's limit moves with its
 * gap from there, never below the limit asked), `fy` that year; `times` the limit asked over it (none when it holds no
 * gap); `unused` the limit less that gap, the least part beyond the gap in any year, as the limit moves with the gap and
 * never falls below the limit asked; `interest` what that part costs in a full year at the limit's rate, the least of any
 * full year. `text` says it once, for the paper and the examiner alike. */
export interface AboveGap { limit: number; gap: number; fy: string; times?: number; unused: number; interest: number; ratePct: number; level: number; text: string }

/** D-POL-50: the limit asked against the first year's gap at its full rate, above `report.json`
 * `workingCapital.aboveGap.times`. Each figure worked twice: the gap from the year's stock, debtors and creditors and again
 * from the days typed on that year's own bases; the interest on the unused part at the rate typed and again as that share
 * of the first year's interest on the whole limit, made a full year's. None when under the level, or when the two disagree. */
export function limitAboveGap(r: Report, x: ReportInput): AboveGap | undefined {
  const top = r.years[0], d = x.days, ratePct = x.wcRatePct, level = DATA.workingCapital.aboveGap.times;
  if (!(r.wcLimit > 0.5) || !top || !(top.months > 0) || !isNum(ratePct) || !d || !isNum(d.stock) || !isNum(d.debtors) || !isNum(d.creditors)) return undefined;
  const again = (top.books.stockBase * d.stock + top.books.debtorBase * d.debtors - top.books.creditorBase * d.creditors) / 365;
  if (!money(top.gap, top.stock + top.debtors - top.creditors) || !money(top.gap, again + (x.standingStock?.amount ?? 0))) return undefined;
  const limit = r.wcLimit, held = Math.max(0, top.gap);
  if (limit <= level * held + 0.005) return undefined;
  const unused = limit - held, interest = (unused * ratePct) / 100, interestAgain = ((top.wcInterest * 12) / top.months) * (1 - held / limit);
  if (!money(interest, interestAgain)) return undefined;
  const times = held > 0.005 ? limit / held : undefined, dp = times !== undefined && times.toFixed(2) === level.toFixed(2) ? 4 : 2;
  const rate = `${+ratePct.toFixed(2)}%`;
  const text = times !== undefined
    ? `Limit asked ₹${inr(limit)} ÷ ₹${inr(top.gap)}, the gap it funds in a full year at ${top.fy}'s rate (stock and debtors less creditors) = ${times.toFixed(dp)} times. The limit moves with that gap each year, so drawn in full, as this report takes it, the part beyond what the business holds is at least ₹${inr(limit)} − ₹${inr(top.gap)} = ₹${inr(unused)} in every year; it sits as cash and costs at least ₹${inr(unused)} × ${rate} = ₹${inr(interest)} per year in interest. The limit asked stands, and no figure here changes.`
    : `No year holds a gap to fund (stock and debtors no more than creditors), yet the limit asked is ${lakhCrore(limit)}. Drawn in full, as this report takes it, all of it sits as cash and costs ${lakhCrore(interest)} per year in interest at ${rate}. The limit asked stands, and no figure here changes.`;
  return { limit, gap: top.gap, fy: top.fy, ...(times !== undefined ? { times } : {}), unused, interest, ratePct, level, text };
}

/** All that is offered beyond the project's own assets, at its value today: the property and each paper security. */
export const offered = (x: ReportInput): number => [x.collateral, ...PAPER_KINDS.map((k) => x.securities?.[k])].reduce((t: number, v) => t + (isNum(v) && v > 0 ? v : 0), 0);

/** What is missing, in the order the page asks it. */
export function reportNeeds(x: ReportInput): string[] {
  const needs: string[] = [];
  if (!borrowerOf(x.taxBy)) needs.push('Type of borrower: sets the tax rate');
  const heads = HEADS.filter((h) => h.id !== 'preliminary' && h.id !== 'land');
  for (const h of HEADS) if (x.cost[h.id] !== undefined && !(isNum(x.cost[h.id]) && (x.cost[h.id] as number) >= 0)) needs.push(`Cost of the project: ${h.label.toLowerCase()}, a figure of 0 or more`);
  if (!heads.some((h) => (x.cost[h.id] ?? 0) > 0)) needs.push('Cost of the project: at least one fixed asset other than land');
  const l = x.loan;
  if (!(isNum(l.amount) && l.amount > 0)) needs.push('The term loan: its amount');
  if (!isNum(l.ratePct)) needs.push('The term loan: its interest rate');
  else if (l.ratePct < 0) needs.push('The term loan: its interest rate, 0% or more');
  if (!l.disbursed) needs.push('The term loan: the month it is first drawn');
  if (!(isNum(l.moratoriumMonths) && l.moratoriumMonths >= 0)) needs.push('The term loan: the moratorium in months (0 if none)');
  if (!(isNum(l.tenureMonths) && l.tenureMonths > 0 && Number.isInteger(l.tenureMonths))) needs.push(TENURE_NEED);
  else if (isNum(l.moratoriumMonths) && l.tenureMonths - l.moratoriumMonths < SHORTEST_EMIS) needs.push(TENURE_SHORT);
  if (!l.frequency || !l.style) needs.push('The term loan: how it is repaid');
  // DSCR8f: draws in stages under Expert, as the DSCR takes them (each inside the holiday, the shares under 100%).
  if (l.draws?.length) needs.push(...drawNeeds(termsOf(l)).map((n) => `The term loan: ${n.charAt(0).toLowerCase()}${n.slice(1)}`));
  if (l.holidayInterest !== undefined && !['paid', 'added', 'lump'].includes(l.holidayInterest)) needs.push('The term loan: the interest during the moratorium, paid, added to the loan or paid in one sum at its end');
  needs.push(...beyondSchedule(termsOf(l)).map((b) => b === 'rate' ? `The term loan: its interest rate, ${MOST.ratePct}% per year at most` : `The term loan: its total tenure, ${MOST.tenureMonths / 12} years at most, the moratorium included`));
  for (const [v, what] of [[x.subsidy, 'Capital subsidy'], [x.unsecured, 'Unsecured loans']] as const) if (v !== undefined && !(isNum(v) && v >= 0)) needs.push(`${what}: a figure of 0 or more`);
  const expansion = x.salesBy === 'expansion';
  if (x.salesBy === 'typed') {
    if (!isNum(x.sales)) needs.push('Sales in a full first year');
    else if (!(x.sales > 0)) needs.push('Sales in a full first year, above 0');
    if (!isNum(x.salesGrowthPct)) needs.push('Sales growth per year (%)');
  }
  if (expansion) {
    if (!(isNum(x.sales) && x.sales >= 0)) needs.push('Today\'s sales in a full first year, 0 or more');
    if (!isNum(x.salesGrowthPct)) needs.push('Today\'s sales: growth per year (%)');
  }
  if (x.salesBy !== 'typed') {
    // An expansion asks the same of its new line, in the line's words.
    const sold = expansion ? 'New line, product' : 'Product';
    if (x.products) {
      if (!x.products.length) needs.push(expansion ? 'The new line: at least one product or service' : 'Sales: at least one product or service');
      x.products.forEach((p, k) => {
        if (!p.name?.trim()) needs.push(`${sold} ${k + 1}: name of the product or service`);
        // In the line's own unit (OR6) once it has one: "how many kg a month", "the price a kg".
        const u = p.unit ? soldBy(p.unit) : undefined;
        if (!(isNum(p.unitsMonth) && p.unitsMonth > 0)) needs.push(`${sold} ${k + 1}: monthly capacity${u ? ` (${u.many})` : ''}`);
        if (!(isNum(p.price) && p.price > 0)) needs.push(`${sold} ${k + 1}: price ${u ? u.per : 'a unit'}`);
      });
    } else {
      if (!(isNum(x.capacity) && x.capacity > 0)) needs.push(expansion ? 'The new line: the units it can make or serve in a year' : 'Capacity: the units the business can make or serve in a year');
      if (!(isNum(x.price) && x.price > 0)) needs.push(expansion ? 'The new line: its price a unit' : 'Price a unit');
    }
    const u = x.utilisationPct ?? [];
    if (!u.length || !u.every((p) => isNum(p) && p >= 0 && p <= 100)) needs.push(expansion ? 'The new line: capacity utilisation by year (%), each 0 to 100' : 'Capacity utilisation by year (%), each 0 to 100');
    if (!isNum(x.priceGrowthPct)) needs.push(expansion ? 'The new line: price growth per year once at full capacity (%)' : 'The price: growth per year (%)');
  }
  if (!(isNum(x.monthsToStart) && Number.isInteger(x.monthsToStart) && x.monthsToStart >= 0)) needs.push('Months from first disbursement to the start of sales (0 if sales start at once)');
  if (x.scheme?.id === 'mudra' && isNum(l.amount) && isNum(x.wcLimit)) {
    const total = l.amount + x.wcLimit, most = MUDRA.mostInAll, tarun = (MUDRA.levels.find((v) => v.id === 'tarun') as MudraLevel).upTo;
    if (total > most) needs.push(`Mudra: term loan + working-capital limit ₹${inr(total)} − ₹${inr(most)}, the maximum Mudra lends in total, = ₹${inr(total - most)} over. Reduce them by ₹${inr(total - most)}, with the promoters contributing more, or choose no scheme: a loan to a small enterprise, which CGTMSE can guarantee`);
    else if (total > tarun && !x.scheme.tarunRepaid) { const [loans, cap] = saidApart(total, tarun); needs.push(`Mudra: the loans come to ${loans}, more than ${cap}, Tarun's limit. Tarun Plus, up to ${lakhCrore(most)}, is only for a borrower who has repaid a Tarun loan: tick that if so. Or lower the loans to ${cap}`); }
  }
  if (x.scheme?.id === 'mudra' && (x.collateral !== undefined || PAPER_KINDS.some((k) => x.securities?.[k] !== undefined))) needs.push('Mudra: a Mudra loan takes no collateral, so leave its market value empty');
  for (const k of PAPER_KINDS) { const v = x.securities?.[k]; if (v !== undefined && !(isNum(v) && v >= 0)) needs.push(`${paperRule(k).label}: its value, a figure of 0 or more`); }
  const g = x.guarantee;
  if (g?.concessions !== undefined && !(Number.isInteger(g.concessions) && g.concessions >= 0 && g.concessions <= GUARANTEES.cgtmse.groups.length)) needs.push(`CGTMSE: the concessions that apply, 0 to ${GUARANTEES.cgtmse.groups.length}`);
  if (g?.ratePct !== undefined && !(isNum(g.ratePct) && g.ratePct >= 0)) needs.push('The guarantee fee: a rate of 0 or more (% per year)');
  if (g?.cgtmse && x.scheme?.id !== 'mudra' && g.ratePct === undefined && isNum(l.amount) && isNum(x.wcLimit) && cgtmseRate(l.amount + x.wcLimit, 0) === undefined) {
    const most = GUARANTEES.cgtmse.slabs[GUARANTEES.cgtmse.slabs.length - 1].upTo;
    { const [loans, cap] = saidApart(l.amount + x.wcLimit, most); needs.push(`CGTMSE: the loans come to ${loans}, more than ${cap}, the maximum it guarantees in total; untick it`); }
  }
  // Beside collateral CGTMSE guarantees only the part it does not back (hybrid security): nothing, once it backs them all.
  if (g?.cgtmse && x.scheme?.id !== 'mudra' && isNum(l.amount) && isNum(x.wcLimit) && offered(x) >= l.amount + x.wcLimit && l.amount + x.wcLimit > 0)
    { const [value, loans] = saidApart(offered(x), l.amount + x.wcLimit); needs.push(`CGTMSE: the collateral's market value ${value} ≥ the loans' ${loans}, leaving nothing for CGTMSE to guarantee: leave CGTMSE out, or lower the collateral to the part it backs`); }
  if (x.scheme?.id === 'pmegp') {
    const sc = x.scheme;
    if (!sc.category || !(sc.category in PMEGP.ownPct)) needs.push('PMEGP: the borrower\'s category');
    if (!sc.area || !(sc.area in PMEGP.subsidyPct.general)) needs.push('PMEGP: a town or a village');
    if (!sc.activity || !(sc.activity in PMEGP.ceiling)) needs.push('PMEGP: manufacturing or a service');
  }
  // PMFME (ODOP1): its grant is on the plant and machinery and the civil work for it, so it needs the machinery's cost.
  if (x.scheme?.id === 'pmfme' && !((x.cost.machinery ?? 0) > 0)) needs.push('PMFME: cost of plant and machinery, on which the grant is calculated');
  for (const side of ['variable', 'fixed'] as const) for (const h of COST_HEADS[side]) {
    const v = (x.costHeads?.[side] as Record<string, number | undefined> | undefined)?.[h.id];
    if (v !== undefined && !(isNum(v) && v >= 0)) needs.push(`Costs by head: ${h.label.toLowerCase()}, a figure of 0 or more`);
  }
  const c = costsOf(x);
  if (!(isNum(c.variablePct) && c.variablePct >= 0)) needs.push('Materials and other variable costs, as a share of sales (%), 0 or more');
  if (!isNum(c.fixedCosts)) needs.push('Fixed costs in a full first year');
  if (x.fixedShape) { if (!x.fixedShape.length || x.fixedShape.some((f) => !(isNum(f) && f >= 0))) needs.push('Fixed costs by year, each a figure of 0 or more'); }
  else if (!isNum(x.fixedGrowthPct)) needs.push('Fixed costs growth per year (%)');
  // REVIEW1 (D-UX-438): a fall of all of it or more leaves nothing, and from there the sums turn over.
  for (const [v, what] of [[x.salesGrowthPct, x.salesBy === 'expansion' ? 'Today\'s sales: growth' : 'Sales growth'], [x.priceGrowthPct, x.salesBy === 'expansion' ? 'The new line: price growth' : 'The price: growth'], [x.fixedGrowthPct, 'Fixed costs growth']] as const)
    if (isNum(v) && v <= -100) needs.push(`${what} per year (%), above −100`);
  const d = x.days ?? {};
  for (const k of ['stock', 'debtors', 'creditors'] as const) if (!(isNum(d[k]) && (d[k] as number) >= 0 && (d[k] as number) <= 365)) needs.push(`Days of ${k}, 0 to 365`);
  if (!(isNum(x.wcLimit) && x.wcLimit >= 0)) needs.push('Working-capital limit applied for (0 if none)');
  if (isNum(x.wcLimit) && x.wcLimit > 0 && !isNum(x.wcRatePct)) needs.push('The working-capital limit: its interest rate');
  if (x.collateral !== undefined && !(isNum(x.collateral) && x.collateral >= 0)) needs.push('The collateral\'s market value: a figure of 0 or more');
  if (x.standingStock !== undefined && !(isNum(x.standingStock.amount) && x.standingStock.amount >= 0)) needs.push('Stock kept every year: a figure in ₹, 0 or more');
  if (x.cashAtStart !== undefined && !(isNum(x.cashAtStart) && x.cashAtStart >= 0)) needs.push('The additional cash buffer kept in the business: a figure of 0 or more');
  if (x.taxBy === 'proprietor' && !(isNum(x.drawingsMonth) && x.drawingsMonth >= 0)) needs.push(DRAWINGS_NEED);
  if (x.salesBy === 'expansion') {
    if (!Array.isArray(x.running)) needs.push(RUNNING_NEED);
    else x.running.forEach((r, i) => needs.push(...runningNeeds(r).map((t) => `Existing loan ${i + 1}: ${t.charAt(0).toLowerCase()}${t.slice(1)}`)));
  }
  return needs;
}

/** PROVE1: the start of the need when a holiday ends a year or more before the first sale; the page links it to the holiday. */
export const HOLIDAY_BEFORE_SALES = 'The term loan: the moratorium ends before the first sales';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** A month written like 2027-01 in words: January 2027. */
const monthWords = (ym: string) => `${MONTH_NAMES[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
/** An expansion's question on its loans already running, unanswered (O3). */
/** PR-02 (D-POL-87): the loan's total tenure, the moratorium inside it, with a year of instalments after it at least. */
export const SHORTEST_EMIS = RATIOS.term.shortestMonths;
export const TENURE_NEED = 'The term loan: its total tenure in months, the moratorium included';
export const TENURE_SHORT = `The term loan: a total tenure at least ${SHORTEST_EMIS} months longer than the moratorium`;
export const RUNNING_NEED = 'Existing loans: none, or the terms of each';
/** DRAW (D-POL-52): a proprietor's drawings, unanswered. */
export const DRAWINGS_NEED = 'Drawings: what you withdraw from the business per month (0 if none)';

/** The financial year of the first sales, the report's first year (TAX1: a loss carried in arose before it), once the month
 * the loan is first drawn and the months to the first sales are typed; undefined before. */
export function salesFyOf(x: Pick<ReportInput, 'loan' | 'monthsToStart'>): string | undefined {
  const d = x.loan?.disbursed, m = x.monthsToStart;
  if (!d || !/^\d{4}-\d{2}$/.test(d) || !isNum(m) || m < 0) return undefined;
  const at = monthAfter(d, m);
  return fyOf(at.year, at.month);
}

export function projectReport(x: ReportInput): Report | Needs | Blocked {
  const needs = reportNeeds(x);
  if (needs.length) return { needs };
  const when = loanTimeline(termsOf(x.loan));
  if ('needs' in when) return when;
  // Sales start `monthsToStart` months after the loan is first drawn; the years before that hold no sales and are left out.
  const at = monthAfter(x.loan.disbursed as string, x.monthsToStart as number);
  const start = `${at.year}-${String(at.month).padStart(2, '0')}`, startFy = salesFyOf(x) as string;
  const fys = when.years.filter((fy) => fy >= startFy), n = fys.length, first = fys[0];
  if (!n || !isFy(first)) return { needs: ['Months from first disbursement to the start of sales: sales would start after the loan is repaid'] };
  // PROVE1: a holiday that ends a year or more before the first sale leaves an instalment in a year with no sales, which
  // the report cannot set against anything. Said in plain words on the holiday's box, with its two cures: a holiday to the
  // first sale (as a holiday left blank takes), or the first sale by the first instalment. Never assumed away (CLAUDE.md 14).
  const due = when.firstInstalment, dueFy = fyOf(+due.slice(0, 4), +due.slice(5, 7));
  if (dueFy < first) return { needs: [`${HOLIDAY_BEFORE_SALES}, so an instalment falls due in a year with no sales to set it against. Fix it with a moratorium of ${x.monthsToStart} months, to the first sales in ${monthWords(start)}, or start selling by ${monthWords(due)}, the month of the first instalment.`] };
  const months = fys.map((fy) => monthsOf(fy).filter((ym) => ym >= start).length);
  // A full year's sales at each year's rate, from the drivers or as typed; a year's own figure is a twelfth of its rate for
  // each month of sales in it. In an expansion today's business sells every month of each year; only its new line starts
  // late (D-UX-251 (a)).
  const drivers = x.salesBy !== 'typed', expansion = x.salesBy === 'expansion', u = x.utilisationPct ?? [];
  const util = drivers ? fys.map((_, k) => u[Math.min(k, u.length - 1)]) : [];
  // The products as units a year at full running (the capacity is one line); their sales at full running add up.
  const lines = !drivers ? [] : x.products ? x.products.map((p) => ({ name: (p.name as string).trim(), perYear: 12 * (p.unitsMonth as number), price: p.price as number, unit: p.unit }))
    : [{ name: '', perYear: x.capacity as number, price: x.price as number, unit: undefined as string | undefined }];
  // A new business's price grows from its second year of sales; a new line's only once full, from the year after its use
  // reaches the last typed, so that its sales do not grow twice while it fills (D-UX-251 (a)).
  const fullAt = expansion ? u.length - 1 : 0;
  const full = lines.reduce((t, l) => t + l.perYear * l.price, 0), grow = (k: number) => Math.pow(1 + (x.priceGrowthPct as number) / 100, Math.max(0, k - fullAt));
  const lineS = drivers ? util.map((p, k) => (full * grow(k) * p) / 100) : [];
  let today: number[] = [];
  if (!drivers || expansion) {
    const typed = series({ kind: 'grow', first: x.sales, pct: x.salesGrowthPct }, n, expansion ? 'Today\'s sales' : 'Sales', first);
    if (!Array.isArray(typed)) return typed;
    today = typed;
  }
  const runS = !drivers ? today : expansion ? lineS.map((s, k) => today[k] + s) : lineS;
  const costs = costsOf(x);
  const shape = x.fixedShape;
  const fixedS = shape ? fys.map((_, k) => (costs.fixedCosts as number) * shape[Math.min(k, shape.length - 1)]) : series({ kind: 'grow', first: costs.fixedCosts, pct: x.fixedGrowthPct }, n, 'Fixed costs', first);
  if (!Array.isArray(fixedS)) return fixedS;
  const part = (rate: number, k: number) => monthsOf(fys[k]).reduce((t, ym) => t + (ym >= start ? rate / 12 : 0), 0);
  const v = costs.variablePct as number, days = x.days as { stock: number; debtors: number; creditors: number };
  const limit = x.wcLimit as number, wcRate = limit > 0 ? (x.wcRatePct as number) : 0;
  const cost = Object.fromEntries(HEADS.map((h) => [h.id, x.cost[h.id] ?? 0])) as Record<HeadId, number>;

  // Stock, debtors and creditors are the days given of a full year's figures at the year's rate, so a first year of a few
  // months holds what the business needs once running. The working-capital requirement is the first year's
  // stock and debtors less its creditors. PR-01 (D-POL-86): on a term loan with a cash-credit limit, the promoters bring at
  // least 25% of it as the margin (`report.json` `workingCapital.marginPct`), and whatever the limit asked leaves unmet; on
  // a composite loan (PMEGP, Mudra) the whole requirement is in the cost and the margin is what the limit leaves.
  const held = x.standingStock?.amount ?? 0;
  const level = (k: number) => {
    const run = runS[k], runVariable = (run * v) / 100;
    return { stock: (runVariable * days.stock) / 365 + held, debtors: (run * days.debtors) / 365, creditors: (runVariable * days.creditors) / 365 };
  };
  const l0 = level(0), wcNeed = Math.max(0, l0.stock + l0.debtors - l0.creditors), composite = isComposite(x);
  const marginMoney = marginOn(wcNeed, limit, composite);
  if (!money(marginMoney, marginCheck(runS[0], v, days, held, limit, composite))) return blocked('the margin for working capital');
  const wcLoan0 = composite ? limit : 0;
  // CONV3 (loan-cash-model rule 6, D-POL-72, report.json `wcUsed`): the limit worked again each year in step with the gap it funds,
  // the year's stock and debtors less creditors against the first year's, never below the limit asked; held as asked when
  // the first year holds no gap. Drawn in full, so the year's rise is borrowed in the cash flow and bears interest.
  const gap0 = l0.stock + l0.debtors - l0.creditors;
  const limits = fys.map((_, k) => {
    if (!(limit > 0) || !(gap0 > 0)) return limit;
    const l = level(k);
    return Math.max(limit, (limit * (l.stock + l.debtors - l.creditors)) / gap0);
  });
  const fixedAssets = HEADS.filter((h) => h.id !== 'preliminary').reduce((t, h) => t + cost[h.id], 0), prelim = cost.preliminary;

  // PMEGP: the margin money on the project cost (fixed assets without land, the preliminary expenses and one cycle of working
  // capital: the margin and the bank's limit), at most the ceiling. It is held as a deposit and set off against the loan, so
  // the loan is repaid, and bears interest, on what is left (engine/data/report.json).
  let scheme: SchemeResult | undefined;
  const sanctioned = x.loan.amount as number;
  if (x.scheme?.id === 'pmegp') {
    if (x.subsidy) return { needs: ['Capital subsidy with PMEGP: PMEGP\'s margin money is calculated for you, so leave the capital subsidy empty'] };
    const sc = x.scheme as Required<PmegpInput>, ratePct = PMEGP.subsidyPct[sc.category][sc.area], ceiling = PMEGP.ceiling[sc.activity];
    const pc = fixedAssets - cost.land + prelim + marginMoney + limit, base = pc > ceiling ? ceiling : pc, subsidy = (ratePct / 100) * base;
    if (!money(subsidy, pmegpCheck(pc, ratePct, ceiling))) return blocked('the PMEGP margin money');
    if (subsidy >= sanctioned) return { needs: [`The term loan: more than PMEGP's margin money of ${lakhCrore(subsidy)}, which is set off against it`] };
    scheme = { id: 'pmegp', label: PMEGP.label, cost: pc, base, ratePct, subsidy, sanctioned, ownPct: 0, ownMinPct: PMEGP.ownPct[sc.category],
      workingCapitalPct: pc > 0 ? ((marginMoney + limit) / pc) * 100 : 0, workingCapitalMaxPct: PMEGP.workingCapitalMaxPct[sc.activity], ceiling, flags: [], lockInYears: PMEGP.lockInYears };
  }
  // PMFME (ODOP1): 35% of the eligible project cost, the plant and machinery and the technical civil work, the civil work
  // under 30% of that cost (so at most 3/7 of the machinery), the grant at most ₹10 lakh; land, working capital and the
  // other assets left out. It sits in the bank's account for the loan for three years and is then set off, as PMEGP's
  // margin money is, so the loan is repaid on what is left (engine/data/report.json `schemes.pmfme`). Worked twice.
  if (x.scheme?.id === 'pmfme') {
    if (x.subsidy) return { needs: ['Capital subsidy with PMFME: PMFME\'s grant is calculated for you, so leave the capital subsidy empty'] };
    const m = cost.machinery, c = cost.building, cap = PMFME.civilMaxPct / 100, most = (cap * m) / (1 - cap), allowed = Math.min(c, most);
    const base = m + allowed, ratePct = PMFME.subsidyPct, ceiling = PMFME.ceiling, worked = (ratePct / 100) * base, subsidy = worked > ceiling ? ceiling : worked;
    if (!money(subsidy, pmfmeCheck(m, c, ratePct, PMFME.civilMaxPct, ceiling))) return blocked('the PMFME grant');
    if (subsidy >= sanctioned) return { needs: [`The term loan: more than PMFME's grant of ${lakhCrore(subsidy)}, which is set off against it`] };
    scheme = { id: 'pmfme', label: PMFME.label, cost: fixedAssets - cost.land + prelim + marginMoney, base, ratePct, subsidy, sanctioned, ownPct: 0, ownMinPct: PMFME.ownPct,
      workingCapitalPct: 0, workingCapitalMaxPct: 100, ceiling, flags: [], capped: worked > ceiling, worked, civil: { building: c, allowed, most, machinery: m }, lockInYears: PMFME.lockInYears };
  }
  const asked: LoanInput = scheme ? { ...termsOf(x.loan), amount: sanctioned - scheme.subsidy } : termsOf(x.loan);
  // DSCR8f: a holiday's interest paid in one sum at its end (`lump`) is owed month by month and never bears interest. Paid
  // before the first sale, it is paid from the cost, as interest paid is (the promoters', or an expansion's business's),
  // and the schedule from the first sale is the paid one's, so the report runs on that; paid after it, the loan carries
  // what is owed at the first sale, and the business pays it all in the sum.
  const lump = asked.holidayInterest === 'lump', lumpEnd = lump && (asked.moratoriumMonths ?? 0) > 0 ? ((d) => `${d.year}-${String(d.month).padStart(2, '0')}`)(monthAfter(asked.disbursed as string, (asked.moratoriumMonths as number) - 1)) : undefined;
  const loan: LoanInput = lumpEnd && lumpEnd < start ? { ...asked, holidayInterest: 'paid' } : asked;

  // Interest before the first sales is paid from the cost of the project and goes to the cost of the assets it built
  // (SIM1p, D-POL-47), month by month: the year sales begin bears only the interest from their first month (the owner's
  // answer of 10-11-2026, D-UX-350). `early` is the part of it that falls in that year.
  const debt = amortization(loan);
  if (!('years' in debt)) return debt;
  const interestBeforeStart = debt.months.reduce((t, m) => t + (m.month < start ? m.interest : 0), 0);
  const early = debt.months.reduce((t, m) => t + (m.month < start && m.fy === first ? m.interest : 0), 0);
  // The holiday's interest added to the loan (D-POL-13): before the first sale it funds that part of the cost; after it,
  // a cost of its year that is never paid in cash (`later`), deducted for tax only as the instalments repay it, earliest
  // first (D-POL-29, through planStatement); the part before the first sale is never deducted as interest, as it is
  // part of the assets' cost, claimed through their depreciation.
  const interestAdded = debt.months.reduce((t, m) => t + (m.month < start ? m.added ?? 0 : 0), 0);
  const earlyAdded = debt.months.reduce((t, m) => t + (m.month < start && m.fy === first ? m.added ?? 0 : 0), 0);
  const later = debt.months.reduce((t, m) => t + (m.month >= start ? m.added ?? 0 : 0), 0);
  // The first year of sales, its assets put to use when sales begin (SIM1p, report.json `firstYear`): the books depreciate
  // them for the months run (Companies Act 2013, Schedule II); the tax takes half a year's under 180 days (s.32(1), second
  // proviso, the DSCR's own rule for interest before use). Each keeps its own written-down value from then on.
  const [sy, sm] = start.split('-').map(Number), booksShare = months[0] / 12, taxShare = firstUseShare(sy, sm);

  // The guarantee fee (SCH1): CGFMU's on a Mudra loan, CGTMSE's when ticked; a finance cost each year, and before the first
  // sales paid from the cost of the project with the interest then. Worked twice: guarantee.ts and report-check.ts.
  const gid: GuaranteeId | undefined = x.scheme?.id === 'mudra' ? 'cgfmu' : x.guarantee?.cgtmse ? 'cgtmse' : undefined;
  let guarantee: GuaranteeResult | undefined;
  if (gid) {
    const cover = sanctioned + limit, concessions = gid === 'cgtmse' ? x.guarantee?.concessions ?? 0 : 0, typed = x.guarantee?.ratePct !== undefined;
    const ratePct = typed ? (x.guarantee?.ratePct as number) : gid === 'cgfmu' ? GUARANTEES.cgfmu.ratePct : (cgtmseRate(cover, concessions) as number);
    // CGTMSE's hybrid security (CGS-I para 2(iv), 8.1, Annexure IV): beside collateral it guarantees only the part the
    // collateral does not back, the collateral at its market value set against the term loan first (report.json's
    // assumption cgtmseHybrid); the slab stays that of the loans in all (para 8, note 5).
    const c = gid === 'cgtmse' ? offered(x) : 0, onLoan = Math.min(c, sanctioned), onLimit = Math.min(limit, c - onLoan);
    const fee = { id: gid, ratePct, guaranteed: sanctioned - onLoan, netted: onLoan, held: scheme ? scheme.subsidy : 0, heldMonths: (scheme?.lockInYears ?? 0) * 12, limit: limit - onLimit, start, fys: when.years };
    const byYear = guaranteeFee({ ...fee, months: debt.months }), again = guaranteeFeeCheck({ ...fee, loan: loan as LoanTerms });
    if (byYear.some((y, k) => !money(y.termLoan, again[k].termLoan) || !money(y.workingCapital, again[k].workingCapital))) return blocked('the guarantee fee');
    guarantee = { id: gid, label: GUARANTEES[gid].label, ratePct, typed, cover, guaranteed: fee.guaranteed + fee.limit, collateral: onLoan + onLimit, concessions, beforeStart: byYear.filter((y) => y.fy < first).reduce((t, y) => t + y.total, 0), total: byYear.reduce((t, y) => t + y.total, 0), years: byYear };
  }
  const feeBeforeStart = guarantee?.beforeStart ?? 0, feeOf = (fy: string) => guarantee?.years.find((y) => y.fy === fy)?.total ?? 0;
  // The interest before the first sale joins the cost of the assets it built, shared among them by their cost, land apart
  // (ready when bought: report.json `interestToAssets`), and comes back as their depreciation (AS 16, Ind AS 23, s.36(1)(iii)
  // proviso). With no asset but land it stays with the preliminary expenses. The guarantee fee before the first sale stays
  // there too, written off over five years (report.json `feeBeforeStart`).
  const built = HEADS.reduce((t, h) => t + (h.id === 'preliminary' || h.id === 'land' ? 0 : cost[h.id]), 0), toAssets = built > 0 ? interestBeforeStart : 0;
  const prelimAll = prelim + interestBeforeStart - toAssets + feeBeforeStart, years = DATA.preliminaryYears, blockCost = fixedAssets + toAssets;
  const basis = (id: string) => cost[id] + (id === 'land' || !built ? 0 : (toAssets * cost[id]) / built);
  // CONV1: the tax's cost of an asset is its cost less the subsidy met it (Income-tax Act 2025 s.39(1)(d); 1961 Act s.43(1),
  // Explanation 10). A subsidy on the whole project is not tied to one asset, so each takes the share its cost bears to all
  // the assets the subsidy was worked on (s.39(3), A × B/C): PMEGP's margin money on its project cost (fixed assets but land,
  // the preliminary expenses, working capital); a typed capital subsidy on the assets that wear out alone, the careful side
  // (report.json `subsidyTax`, `pmegpTax`). From the first day, never below nil. The books keep the whole cost (AS 12).
  // PMFME's grant is on the plant and machinery and the building alone (report.json `pmfmeTax`), shared between them by cost.
  const subsidyHeads: string[] | undefined = scheme?.id === 'pmfme' ? PMFME.heads : undefined;
  const subsidyAll = scheme ? scheme.subsidy : x.subsidy ?? 0;
  const subsidyOver = subsidyHeads ? subsidyHeads.reduce((t, id) => t + cost[id as HeadId], 0) : scheme ? scheme.cost : built;
  const offTax = (id: string) => (id === 'land' || (subsidyHeads && !subsidyHeads.includes(id)) || !(subsidyAll > 0) || !(subsidyOver > 0) ? 0 : Math.min(basis(id), (subsidyAll * cost[id as HeadId]) / subsidyOver));
  const subsidyOffTax = HEADS.reduce((t, h) => t + (h.id === 'preliminary' ? 0 : offTax(h.id)), 0);

  // Profit before interest, depreciation and tax; depreciation on the written-down value, head by head: the books' and the
  // tax's apart, two written-down values, never one adjusted.
  const wdv = new Map(HEADS.filter((h) => h.id !== 'preliminary').map((h) => [h.id, basis(h.id)]));
  const taxWdv = new Map(HEADS.filter((h) => h.id !== 'preliminary').map((h) => [h.id, basis(h.id) - offTax(h.id)]));
  const rows = fys.map((fy, k) => {
    // An expansion's business runs all year: today's sales and the fixed costs whole, the new line for its months.
    const line = expansion ? part(lineS[k], k) : 0, sales = expansion ? today[k] + line : part(runS[k], k), variable = (sales * v) / 100;
    const fixed = expansion ? fixedS[k] : part(fixedS[k], k);
    let depreciation = 0, taxDepreciation = 0;
    for (const h of HEADS) {
      if (h.id === 'preliminary') continue;
      const d = ((wdv.get(h.id) as number) * h.depreciationPct * (k ? 1 : booksShare)) / 100, t = ((taxWdv.get(h.id) as number) * h.depreciationPct * (k ? 1 : taxShare)) / 100;
      wdv.set(h.id, (wdv.get(h.id) as number) - d);
      taxWdv.set(h.id, (taxWdv.get(h.id) as number) - t);
      depreciation += d; taxDepreciation += t;
    }
    return { fy, ...(expansion ? { today: today[k], line } : {}), sales, variable, fixed, pbdit: sales - variable - fixed, depreciation, taxDepreciation, preliminary: k < years ? prelimAll / years : 0, wcInterest: part((limits[k] * wcRate) / 100, k), guaranteeFee: feeOf(fy) };
  });
  const apart = rows.some((r) => !money(r.depreciation, r.taxDepreciation));
  // DRAW (D-POL-52, 53): a proprietor's drawings a year, flat as typed: a new unit's from its first month of sales, an
  // expansion's for the whole year, as its business runs all year.
  const drawMonth = x.taxBy === 'proprietor' ? (x.drawingsMonth ?? 0) : 0;
  const drawn = fys.map((_, k) => (expansion ? drawMonth * 12 : part(drawMonth * 12, k)));
  const proj: ProjectionYear[] = rows.map((r, k) => ({
    fy: r.fy, pbdit: r.pbdit, assetIncome: 0, depreciation: r.depreciation, ...(apart ? { taxDepreciation: r.taxDepreciation } : {}), nonCash: r.preliminary, interestOther: r.wcInterest + r.guaranteeFee,
    otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxBy: x.taxBy, ...(x.partners ? { partners: x.partners } : {}), ...(x.dues ? { dues: x.dues } : {}),
    ...(drawn[k] > 0 ? { drawings: drawn[k] } : {}),
  }));
  // TAX1: an expansion's losses carried in ride on the first year, as the DSCR's plan reads them (lossesBeforeOf), which asks
  // again for a year a business loss arose in (lossesBeforeNeeds).
  if (expansion && x.lossesBefore) proj[0].lossesBefore = x.lossesBefore;
  if (early > 0) proj[0].interestFromCost = early;
  if (earlyAdded > 0) proj[0].addedFromCost = earlyAdded;
  // An expansion's loans already running go beside the new loan (O3): the DSCR's plan schedules, splits and checks them.
  const running = expansion ? (x.running ?? []) as RunningTerms[] : [];
  const planLoan: LoanInput = running.length ? { ...loan, alongside: { running } } : loan, planStart = first > when.years[0] ? first : undefined;
  const plan = planStatement(proj, planLoan, DSCR_METHOD, planStart);
  if (!('statement' in plan)) return plan;
  // Worked a second way: the whole years before from the statement's own schedule, the months of the first year from the
  // loan in closed form (dscr-check.ts).
  const earlyCheck = monthsCheck(loan as LoanTerms).reduce((t, m) => t + (m.month < start && m.month >= `${first.slice(0, 4)}-04` ? m.interest : 0), 0);
  if (!money(plan.beforeStart.reduce((t, d) => t + d.interest, 0) + earlyCheck, interestBeforeStart)) return blocked('the interest before the first sales');
  const sum = (f: (m: { month: string; added: number }) => boolean) => monthsCheck(loan as LoanTerms).reduce((t, m) => t + (f(m) ? m.added : 0), 0);
  // The one sum paid before the first sale, again from the closed form (r × each draw × its months owed, never compounded).
  if (!money(sum((m) => m.month < start), interestAdded) || !money(sum((m) => m.month >= start), later)) return blocked('the interest added to the loan');
  // UX-93: the most the bank is owed: the limits as sanctioned and the moratorium's interest the loan carries. Again from
  // the closed form's months: the highest balance with its month's interest while it is added or owed, and a scheme's subsidy.
  const carried = interestAdded + later, peak = sanctioned + limit + carried;
  const highest = monthsCheck(loan as LoanTerms).reduce((t, m) => (m.added > 0 ? Math.max(t, m.opening + m.added) : t), loan.amount as number);
  if (!money(highest + (scheme ? scheme.subsidy : 0) + limit, peak)) return blocked('the peak exposure');

  const projectCost = blockCost + prelimAll + marginMoney + wcLoan0;
  // Who pays the interest before the first sale that is not added to the loan: a new unit's promoters, from their own
  // money, since nothing is sold yet; an expansion's business, from what it already earns (D-POL-13).
  const earnings = expansion ? interestBeforeStart - interestAdded : 0;
  const subsidy = scheme ? scheme.subsidy : x.subsidy ?? 0, unsecured = x.unsecured ?? 0, termLoan = loan.amount as number;
  const brought = projectCost - termLoan - interestAdded - earnings - subsidy - unsecured - wcLoan0;
  if (brought < -0.005) return { needs: ['The term loan, subsidy and unsecured loans come to more than the cost of the project'] };
  // A loan of the whole cost leaves a crumb of arithmetic (−3e-10), never money below nil (SIM21).
  const promoter = Math.max(0, brought);
  // The capital: the promoters' share of the project, an expansion's own earnings put into it, and the money the promoters
  // keep in the business as cash (OR11d).
  const kept = x.cashAtStart ?? 0, capital = promoter + earnings + kept;
  if (scheme?.id === 'pmfme') {
    // The owner's own share of PMFME's project cost (the fixed assets but land, the preliminary expenses and the margin
    // money): what they bring, less the land and the interest and fee before the first sales, which that cost leaves out.
    const own = promoter - cost.land - (interestBeforeStart - interestAdded - earnings) - feeBeforeStart, sc = scheme, p = x.scheme as PmfmeInput;
    sc.ownPct = sc.cost > 0 ? (own / sc.cost) * 100 : 0;
    sc.flags.push(PMFME.notice);
    if (!p.confirmed) sc.flags.push('PMFME\'s conditions are not yet confirmed: the grant comes only if each holds.');
    if (!p.district?.trim() || !(odopOf(p.state, p.district)?.product ?? p.odopProduct?.trim())) sc.flags.push(`The district and its One District One Product are not yet said: ${PMFME.odop.list}`);
    if (!p.odop && !expansion) sc.flags.push(`A new unit not making its district's One District One Product: ${PMFME.odop.newUnits}`);
    const civ = sc.civil as NonNullable<SchemeResult['civil']>;
    if (civ.building > civ.allowed + 0.005) { const [building, allowed] = saidApart(civ.building, civ.allowed); sc.flags.push(`The building ${building} is more than the civil work PMFME counts, under ${PMFME.civilMaxPct}% of the eligible cost: ${allowed} with machinery of ${lakhCrore(civ.machinery)}. The grant is worked on ${lakhCrore(sc.base)}.`); }
    if (sc.capped) sc.flags.push(`${sc.ratePct}% of the eligible cost ${lakhCrore(sc.base)} is more than ${lakhCrore(sc.ceiling)}, PMFME's most a unit: the grant is ${lakhCrore(sc.ceiling)}.`);
    if (sc.ownPct < sc.ownMinPct - 1e-9) sc.flags.push(`The owner brings ${readApart(sc.ownPct, sc.ownMinPct).join(`% of PMFME's project cost < `)}%, the least the scheme asks.`);
  } else if (scheme) {
    // The promoters' own share of PMEGP's project cost: what they bring, less the land and the interest before the first
    // sales, which that cost leaves out.
    const own = promoter - cost.land - (interestBeforeStart - interestAdded - earnings) - feeBeforeStart, sc = scheme;
    sc.ownPct = sc.cost > 0 ? (own / sc.cost) * 100 : 0;
    sc.flags.push(PMEGP.notice);
    if (!(x.scheme as PmegpInput).confirmed) sc.flags.push('PMEGP\'s conditions are not yet confirmed: the scheme finances the project only if each holds.');
    if (sc.cost > sc.ceiling) { const [cost, cap] = saidApart(sc.cost, sc.ceiling); sc.flags.push(`The project cost ${cost} is more than ${cap}, PMEGP's most for ${(x.scheme as PmegpInput).activity === 'service' ? 'a service' : 'manufacturing'}. The margin money is worked on ${cap}, and the bank may lend the rest without it.`); }
    if (sc.ownPct < sc.ownMinPct - 1e-9) sc.flags.push(`The promoters bring ${readApart(sc.ownPct, sc.ownMinPct).join(`% of PMEGP's project cost < `)}%, the least the scheme asks.`);
    if (sc.workingCapitalPct > sc.workingCapitalMaxPct + 1e-9) sc.flags.push(`Working capital is ${readApart(sc.workingCapitalPct, sc.workingCapitalMaxPct).join(`% of PMEGP's project cost > `)}%, the most the scheme allows.`);
  }

  const anyPaper = PAPER_KINDS.some((k) => (x.securities?.[k] ?? 0) > 0), papers = anyPaper ? countedPapers(x.securities) : undefined, place = isNum(x.collateral) ? x.collateral : 0;
  if (anyPaper && !papers) return blocked('the securities offered');
  const collateral = isNum(x.collateral) || papers ? { market: place + (papers?.value ?? 0), rsv: (place * RATIOS.collateral.rsvPct) / 100 + (papers?.counted ?? 0), dsv: (place * RATIOS.collateral.dsvPct) / 100 + (papers?.counted ?? 0) } : undefined;
  const out: ReportYear[] = [];
  let cash = 0, retained = 0, drawnSoFar = 0, accumulated = 0, written = 0, prev = { stock: 0, debtors: 0, creditors: 0 };
  // The term loan's growth in a year by the interest added to it: in the first, all added up to its end.
  const grew = (k: number) => debt.years.reduce((t, d) => t + ((k ? d.fy === fys[k] : d.fy <= first) ? d.added ?? 0 : 0), 0);
  let byProductOk = true, headsOk = true, dueOk = true;
  rows.forEach((r, k) => {
    const p = plan.profit[k], d = plan.schedule.find((s) => s.fy === r.fy), st = plan.statement.rows[k], lv = level(k);
    // Each product's units sold in the year (a twelfth of its year at full running, at the year's use, for each month of
    // sales) at the year's price; the lines must add up to the year's sales.
    const byProduct = drivers && x.products ? lines.map((l) => {
      const units = (((l.perYear * util[k]) / 100) * months[k]) / 12, price = l.price * grow(k);
      return { name: l.name, units, price, sales: units * price, ...(l.unit ? { unit: l.unit } : {}) };
    }) : undefined;
    if (byProduct && !money(byProduct.reduce((t, l) => t + l.sales, 0), r.line ?? r.sales)) byProductOk = false;
    // The costs by head (D-UX-112): each side split in the shares typed, so the heads add up to the side's total.
    const heads = { variable: splitOf(x.costHeads?.variable, 'variable', r.variable), fixed: splitOf(x.costHeads?.fixed, 'fixed', r.fixed) };
    const headed = heads.variable.length + heads.fixed.length > 0;
    if ((heads.variable.length && !money(heads.variable.reduce((t, h) => t + h.amount, 0), r.variable)) || (heads.fixed.length && !money(heads.fixed.reduce((t, h) => t + h.amount, 0), r.fixed))) headsOk = false;
    const principal = d?.principal ?? 0, tlLeft = d?.closing ?? 0, wcLoan = limits[k];
    // CONV2 (D-POL-74): the term loan's instalments due within 12 months of the year's end, a current liability as on the
    // CMA (cma.ts `totals`): the next year's principal from the plan's schedule, and again from the loan's own months.
    const next = plan.schedule.find((s) => s.fy > r.fy), due12 = Math.min(tlLeft, next?.principal ?? 0);
    const due12Months = Math.min(tlLeft, next ? debt.months.reduce((t, m) => t + (m.fy === next.fy ? m.principal : 0), 0) : 0);
    if (!money(due12, due12Months)) dueOk = false;
    retained += p.pat; drawnSoFar += drawn[k]; accumulated += r.depreciation; written += r.preliminary;
    const flow: Flow = {
      capital: k ? 0 : capital, subsidy: k ? 0 : subsidy, unsecured: k ? 0 : unsecured, termLoan: (k ? 0 : termLoan) + grew(k),
      pat: p.pat, depreciation: r.depreciation, preliminary: r.preliminary, wcLoan: k ? limits[k] - limits[k - 1] : limits[0], creditors: lv.creditors - prev.creditors, sources: 0,
      fixedAssets: k ? 0 : blockCost, preliminarySpent: k ? 0 : prelimAll, stock: lv.stock - prev.stock, debtors: lv.debtors - prev.debtors, repaid: principal, drawings: drawn[k], uses: 0,
      net: 0, opening: cash, closing: 0,
    };
    flow.sources = flow.capital + flow.subsidy + flow.unsecured + flow.termLoan + flow.pat + flow.depreciation + flow.preliminary + flow.wcLoan + flow.creditors;
    flow.uses = flow.fixedAssets + flow.preliminarySpent + flow.stock + flow.debtors + flow.repaid + flow.drawings;
    flow.net = flow.sources - flow.uses;
    cash += flow.net;
    flow.closing = cash;
    // The capital account: the capital, the subsidy and the profits kept, less what the owner has drawn to date (DRAW).
    const netWorth = capital + subsidy + retained - drawnSoFar, netBlock = blockCost - accumulated, preliminaryLeft = prelimAll - written;
    const liabilities = netWorth + unsecured + tlLeft + wcLoan + lv.creditors, assets = netBlock + preliminaryLeft + lv.stock + lv.debtors + cash;
    const fixedAll = r.fixed + r.depreciation + r.preliminary + p.interestTL + r.wcInterest + r.guaranteeFee, contribution = r.sales - r.variable;
    const interest = p.interestTL + r.wcInterest + r.guaranteeFee, currentAssets = lv.stock + lv.debtors;
    const security = netBlock + currentAssets, secured = tlLeft + wcLoan;
    // The year as a lender reads it (RATIOS): every ratio is worked once, in engine/ratio-set.ts, from these. Stock,
    // debtors and creditors are measured against a full year at the year's rate, as they were set (`level`).
    const runVariable = (runS[k] * v) / 100;
    const books: Books = {
      fy: r.fy, months: months[k], sales: r.sales, grossProfit: contribution, ebitda: r.pbdit, coverProfit: p.pbt + interest, interest, pbt: p.pbt, pat: p.pat,
      // CONV2 (D-POL-74), one definition with the CMA: the instalments due within 12 months are current liabilities; the
      // term debt is the term loan beyond them with the unsecured loans, the CMA's term liabilities (promoters' loans
      // counted as debt), on which the capital employed rests too.
      currentAssets: currentAssets + cash, currentLiabilities: wcLoan + lv.creditors + due12, outside: unsecured + tlLeft + wcLoan + lv.creditors, termDebt: tlLeft - due12 + unsecured, netWorth, tangibleWorth: netWorth - preliminaryLeft,
      netBlock, termLoans: tlLeft, assets, capitalEmployed: netWorth + unsecured + tlLeft - due12,
      stock: lv.stock, stockBase: runVariable, debtors: lv.debtors, debtorBase: runS[k], creditors: lv.creditors, creditorBase: runVariable,
      ...(st.counted ? { available: st.available, service: st.service } : {}),
      ...(collateral ? { security: security + collateral.rsv, secured } : {}),
      contribution, fixedAll, fixedCash: fixedAll - r.depreciation - r.preliminary,
    };
    const set = workYear(books), side = (k: keyof typeof set) => ({ top: (set[k] as { top: number }).top, bottom: (set[k] as { bottom: number }).bottom });
    const ratioParts: Record<RatioPart, { top: number; bottom: number }> = {
      currentRatio: side('currentRatio'), debtEquity: side('debtEquity'), tolTnw: side('tolTnw'), interestCover: side('interestCover'),
      netMarginPct: side('netMarginPct'), facr: side('facr'), dscr: { top: st.available, bottom: st.service },
      grossMarginPct: side('grossMarginPct'), ebitdaMarginPct: side('ebitdaMarginPct'), roce: side('roce'), roe: side('roe'), assetTurnover: side('assetTurnover'),
    }, val = (k: keyof typeof set) => (set[k]?.value !== undefined ? { [k]: set[k]?.value } : {});
    out.push({
      fy: r.fy, months: months[k], ...(drivers ? { utilisationPct: util[k] } : {}), ...(byProduct ? { products: byProduct } : {}), ...(expansion ? { today: r.today, line: r.line } : {}), sales: r.sales, variable: r.variable, fixed: r.fixed, ...(headed ? { heads } : {}), pbdit: r.pbdit, depreciation: r.depreciation, taxDepreciation: r.taxDepreciation, preliminary: r.preliminary,
      tlInterest: p.interestTL, tlInterestNew: p.interestNew, tlInterestRunning: p.interestRunning, wcInterest: r.wcInterest, guaranteeFee: r.guaranteeFee, pbt: p.pbt, interestAdded: p.interestAdded, released: p.released, partnersAdded: p.partnersAdded ?? 0, duesAdded: p.duesAdded ?? 0, taxProfit: p.taxProfit, tax: p.tax, pat: p.pat,
      capital, subsidy, retained, drawnToDate: drawnSoFar, netWorth, unsecured, termLoan: tlLeft, due12, wcLoan, creditors: lv.creditors, liabilities,
      grossBlock: blockCost, accumulated, netBlock, preliminaryLeft, stock: lv.stock, debtors: lv.debtors, cash, assets, flow,
      available: st.available, service: st.service, principal, principalRunning: plan.split[k].principalRunning, servicePrincipal: plan.years[k].principalTL ?? 0, serviceInterest: plan.years[k].interestTL ?? 0, ...(st.dscr !== undefined ? { dscr: st.dscr } : {}), counted: st.counted, contribution, fixedAll,
      ...bepOf(breakEven({ sales: r.sales, contribution, fixed: fixedAll, cashFixed: fixedAll - r.depreciation - r.preliminary })),
      ...val('currentRatio'), ...val('debtEquity'), ...val('tolTnw'), ...val('interestCover'),
      netMarginPct: set.netMarginPct?.value ?? 0, ...val('facr'), ratioParts,
      ...val('grossMarginPct'), ...val('ebitdaMarginPct'), ...val('roce'), ...val('roe'), ...val('assetTurnover'), ...val('stockDays'), ...val('debtorDays'), ...val('creditorDays'), books,
      security, secured, ...val('securityCover'),
      currentAssets, gap: currentAssets - lv.creditors, mpbf: ((currentAssets - lv.creditors) * (100 - DATA.workingCapital.marginPct)) / 100,
      turnoverNeed: (r.sales * DATA.workingCapital.turnoverNeedPct) / 100, turnoverBank: (r.sales * DATA.workingCapital.turnoverBankPct) / 100,
    });
    prev = lv;
  });

  if (!byProductOk) return blocked('the sales by product');
  if (!headsOk) return blocked('the costs by head');
  if (!dueOk) return blocked('the term loan due within 12 months');
  const unbalanced = out.find((y) => !money(y.assets, y.liabilities));
  if (unbalanced) return blocked(`the balance sheet for ${unbalanced.fy}`);
  const check = reportCheck({
    cost: { ...cost, preliminary: prelimAll }, beforeStart: toAssets, promoter: capital, subsidy, ...(scheme ? { subsidyOver } : {}), ...(subsidyHeads ? { subsidyHeads } : {}), unsecured, limit, wcRatePct: wcRate, run: runS, months, start, variablePct: v, fixed: rows.map((r) => r.fixed), days, ...(held > 0 ? { held } : {}),
    ...(drivers ? { drivers: { ...(x.products ? { products: x.products.map((p) => ({ unitsMonth: p.unitsMonth as number, price: p.price as number })) } : { capacity: x.capacity as number, price: x.price as number }),
      utilisationPct: util, priceGrowthPct: x.priceGrowthPct as number, fullAt } } : {}),
    ...(expansion ? { today: { sales: x.sales as number, growthPct: x.salesGrowthPct as number } } : {}),
    pat: plan.profit.map((p) => p.pat), tlInterest: plan.profit.map((p) => p.interestTL),
    fee: fys.map((fy) => guarantee?.years.find((y) => y.fy === fy)?.total ?? 0), loan: loan as LoanTerms, fys,
    ...(drawMonth > 0 ? { drawingsMonth: drawMonth } : {}),
  });
  for (const [k, y] of out.entries()) {
    const c = check[k];
    const off = (['sales', 'depreciation', 'taxDepreciation', 'netBlock', 'stock', 'debtors', 'creditors', 'netWorth', 'termLoan', 'wcLoan', 'wcInterest', 'cash'] as const).find((f) => !money(y[f], c[f]))
      ?? ((y.bepSales === undefined) !== (c.bepSales === undefined) || (y.bepSales !== undefined && !money(y.bepSales, c.bepSales as number)) ? 'bepSales' : undefined);
    if (off) return blocked(`${off} in ${y.fy}`);
  }
  // Who pays the interest before the first sale; an expansion paying it from its earnings is flagged when its first
  // year's cash after its loans (the DSCR's available less its service) is less than its part.
  const st0 = plan.statement.rows[0], spare = st0 ? st0.available - st0.service : 0;
  // SIM22c: a year that bears interest before the first sale, split into before and after, from the schedule's months;
  // worked again from the closed form's months and from the profit's own interest on the new loan, each adding to the
  // schedule's figure for the year.
  const closed = monthsCheck(loan as LoanTerms), split: Report['idc']['years'] = [];
  for (const d of plan.schedule) {
    const before = debt.months.reduce((t, m) => t + (m.month < start && m.fy === d.fy ? m.interest : 0), 0);
    if (before <= 0.005) continue;
    const beforeCheck = closed.reduce((t, m) => t + (m.month < start && fyOf(+m.month.slice(0, 4), +m.month.slice(5, 7)) === d.fy ? m.interest : 0), 0);
    const inProfit = plan.profit.find((p) => p.fy === d.fy)?.interestNew ?? 0;
    if (!money(before, beforeCheck) || !money(before + inProfit, d.interest)) return blocked(`the interest before the first sale in ${d.fy}`);
    split.push({ fy: d.fy, before, after: d.interest - before, shown: castToTotal([before, d.interest - before], d.interest) as [number, number] });
  }
  const idc: Report['idc'] = { way: asked.holidayInterest === 'added' || lump ? (asked.holidayInterest as HolidayInterest) : 'paid', total: interestBeforeStart, loan: interestAdded,
    promoters: interestBeforeStart - interestAdded - earnings, business: earnings, later, assets: toAssets, years: split,
    ...(earnings > 0.005 && spare < earnings - 0.005 ? { short: { fy: fys[0], spare } } : {}) };
  // Cash below nil: the promoters' money more, brought in at the start, that keeps every year's cash at nil or above. It
  // lifts each year's cash by the same amount and changes no profit, so it is the lowest cash turned positive.
  // PROVE1 (rule 16): odd answers said once beside the answer, never refused: a holiday past the longest whole loan (the
  // plan's), a limit above a full first year's sales (engine/odd.ts).
  const fullYear = out.find((y) => y.months === 12), odd = [...(plan.odd ?? []), oddLimit(limit, fullYear?.sales, fullYear?.fy)].filter((o): o is Odd => !!o);
  // D-POL-58: the lowest year judged leaves out a new unit's part first year of sales (FIND2).
  const judgedLow = lowestOf(plan.statement.rows, !expansion && months[0] < 12 ? fys[0] : undefined);
  const low = out.reduce((m, y) => (y.cash < m.cash ? y : m)), lowCheck = Math.min(...check.map((c) => c.cash));
  if (!money(low.cash, lowCheck)) return blocked('the lowest cash');
  // FIND3: a business that loses on every sale, its loss on each ₹100 worked twice (the share typed; a year's own figures).
  const selling = out.filter((y) => y.sales > 0);
  let losesOnSale: Report['losesOnSale'];
  if (v >= 100 && selling.length && selling.every((y) => y.contribution <= 0.005)) {
    const lossPer100 = v - 100, again = selling.map((y) => ((y.variable - y.sales) / y.sales) * 100);
    if (again.some((a) => Math.abs(a - lossPer100) > 1e-6)) return blocked('the loss on each sale');
    losesOnSale = { lossPer100, variablePct: v };
  }
  return {
    start, ...(scheme ? { scheme } : {}), interestBeforeStart, ...(guarantee ? { guarantee } : {}),
    ...(x.scheme?.id === 'mudra' ? { mudra: { level: mudraLevel(sanctioned + limit) as MudraLevel, total: sanctioned + limit, collateralFreeUpTo: MUDRA.collateralFreeUpTo, apply: MUDRA.apply } } : {}),
    ...(!expansion && months[0] < 12 ? { partFirst: { fy: fys[0], months: months[0] } } : {}),
    ...(losesOnSale ? { losesOnSale } : {}),
    ...(low.cash < -0.005 ? { cashShort: { first: (out.find((y) => y.cash < -0.005) as ReportYear).fy, fy: low.fy, lowest: low.cash, need: -low.cash } } : {}),
    cost: [...HEADS.filter((h) => cost[h.id] > 0).map((h) => ({ id: h.id, label: h.label, amount: cost[h.id] })),
      ...(interestBeforeStart > 0 ? [{ id: 'idc' as const, label: 'Interest on the term loan before sales start', amount: interestBeforeStart }] : []),
      ...(feeBeforeStart > 0 ? [{ id: 'fee' as const, label: 'Guarantee fee before sales start', amount: feeBeforeStart }] : []),
      ...(marginMoney + wcLoan0 > 0 ? [{ id: composite ? 'wc' as const : 'margin' as const, amount: marginMoney + wcLoan0,
        label: `${composite ? 'Working capital' : 'Margin for working capital'}${held > 0 ? `, including ${(x.standingStock as { label: string }).label}` : ''}` }] : [])],
    workingCapital: { fy: fys[0], need: wcNeed, stock: l0.stock, debtors: l0.debtors, creditors: l0.creditors, margin: marginMoney, limit, composite, inCost: marginMoney + wcLoan0, marginPct: wcNeed > 0 ? (marginMoney / wcNeed) * 100 : 0 },
    exposure: { termLoan: sanctioned, wcLimit: limit, total: sanctioned + limit, interest: carried, peak },
    fixedAssets, marginMoney, projectCost, ...(collateral ? { collateral } : {}), ...(papers ? { papers } : {}),
    finance: { termLoan, wcLoan: wcLoan0, interestAdded, earnings, subsidy, unsecured, promoter, total: termLoan + wcLoan0 + interestAdded + earnings + subsidy + unsecured + promoter, promoterPct: (promoter / projectCost) * 100, kept, capital },
    idc, ...(subsidyOffTax > 0.005 ? { subsidyTax: { off: subsidyOffTax, over: subsidyOver, by: scheme?.id === 'pmfme' ? 'heads' as const : scheme ? 'project' as const : 'assets' as const } } : {}),
    wcLimit: limit, years: out, ...(plan.statement.average !== undefined ? { average: plan.statement.average } : {}),
    ...(judgedLow ? { lowest: judgedLow } : {}), ...(plan.statement.without ? { without: plan.statement.without } : {}), plan,
    ...(plan.statement.withoutFirst ? { withoutFirst: plan.statement.withoutFirst } : {}), ...(plan.statement.withoutBoth ? { withoutBoth: plan.statement.withoutBoth } : {}),
    planInput: { proj, loan: planLoan, def: DSCR_METHOD, ...(planStart ? { start: planStart } : {}) },
    loanInterest: debt.totalInterest, firstInstalment: debt.months.find((m) => m.instalment === 1)?.paid ?? 0,
    lastInstalment: debt.months.find((m) => m.instalment === loan.instalments)?.paid ?? 0,
    debt, loanTerms: loan, ...(odd.length ? { odd } : {}),
  };
}
