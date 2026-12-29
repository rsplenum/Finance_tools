/**
 * The DSCR page: what it asks, and the preview it shows. Pure — no DOM. Every figure comes from engine/dscr.ts; this
 * file only turns typed text into the engine's inputs and the engine's answers into plain words. The page starts from
 * the assumptions in engine/data/defaults.json (the owner's request, D-UX-08), each listed with its reason until it is
 * changed (`assumedIn`); nothing else missing is filled in, and anything else missing is listed as needed.
 */
import { SHARED } from '../words';
import { ALL_ANSWERED, questionsLeft, verdictWords, workWords } from '../verdict';
import DEFAULTS from '../../../engine/data/defaults.json';
import DSCR from '../../../engine/data/dscr.json';
import {
  BENCHMARKS, COMPONENTS, DRAWINGS, LOAN_LABELS, drawingsOfYear, OPTIONS, PLAN_AVAILABLE, PLAN_SERVICE, PRESETS, PROJECTION_LABELS, amortization, componentsOf, dscrStatement, fyRange,
  isFy, limitText, loanTimeline, maxLoanAmount, PAST_LABELS, PAST_MOST, pastStatement, planStatement, shortestRepayment, shortfall, targetNeeds,
  type Amortization, type PastYear, type Component, type Definition, type Limit, type LoanInput, type ProfitTotals, type ProfitYear, type ProjectionYear, type Statement,
  type Target, type YearFigures, type Plan, type DebtSplit, lossesBeforeNeeds, coverageYear,
} from '../../../engine/dscr';
import { fitted, ruledOut } from './choices';
import { LENDER, allBorrowings, answerBreaks, iscr, type Iscr, auditedOfBooks, auditedYear, breakPoints, cashCheck, promotersRepaid, rateStress, stressRoom, stressTests, wcPctFrom, type AuditedInput, type AnswerBreaks, type BreakPoints, type LenderYear, type Summary, type WcBooks } from '../../../engine/lender';
import { PERIOD_MONTHS, ScheduleRefused, addedInterest, fyOf, instalmentsIn, monthAfter, stepOf, termMonths, type Frequency, type HolidayInterest, type LoanPurpose, type LoanTerms, type YearDebt, type RunningTerms } from '../../../engine/loan';
import { castIscr, castSchedule, castStatement, type DscrFigures } from '../../../engine/cast-dscr';
import type { DscrCase } from '../../../engine/dscr-plan';
import { stackView, type StackView } from './stack';
import { dscrMisfits, type DscrMisfit } from '../../../engine/dscr-links';
import { profitMoved } from '../../../engine/scenario';
import { LEVER_REFUSED, TENURE_RANGE, groupRatio, leverFix, leverOf, leverText, leversSet, loanText, minus, plainNumber, scenarioName, type LeverBad, type LeverKey, signedPct, type ScenarioChange, type ScenarioText, type ScenarioView, type ScenariosView } from '../worked/scenarios';
import { isNear, LEVELS, NEAR_PCT } from '../../../engine/ratios';
import { emisByYear, fromMonth, impliedGrowth, series, type RunningLoan } from '../../../engine/project';
import { PAST_SIZING, SIZING_AUDITED, SIZING_LABELS, oneLargest, pastSizing, proFormaPast, reconcileRunning, type LimitBy, type SizingBy } from '../../../engine/past-size';
import { parseAmount, parseMonth } from '../../../engine/parse';
import { lossesOfText, nonBusinessOf, type LossesText } from '../losses-in';
import { BORROWERS, LOSS_LINES, borrowerOf, taxByWho, taxedAsBooked, taxSummary, type LossesBefore, type SetOffYear } from '../../../engine/tax';
import { inr, lakhCrore, rs, saidApart } from '../../../engine/util';
import { partnersIn, type PartnersText } from '../partners-in';
import { duesIn, type DuesText } from '../dues-in';
import { SURE, leastSure, type Marked } from '../../../engine/sure';
import { monthShort, monthText, scheduleView, stepWords, type ScheduleView } from '../worked/schedule';
import { N, W } from './words';
export { monthShort, monthText, type MonthView, type ScheduleMark, type ScheduleView, type ScheduleYear } from '../worked/schedule';

export type Source = 'own' | 'plan';
/** A preset's id from the data file, or 'choose' to answer the four choices one by one. */
export type Method = string;
/** One answer for two facts: an EMI is monthly; equal principal is monthly or quarterly. */
export type Repayment = 'emi' | 'monthly' | 'stepped' | 'quarterly';
/**
 * How a row is filled: one figure for every year, a first year that grows or falls by a %, a figure for each year, or
 * none; EMIs a month or each loan's terms (loans already running), a yearly figure from a month (the new asset), by who the
 * borrower is (tax), or a first year that grows with sales, at the profit's own rate (working-capital interest, DSCR row C).
 */
export type RowMode = 'same' | 'grow' | 'fall' | 'years' | 'none' | 'emi' | 'terms' | 'from' | 'borrower' | 'sales';
export type OptionKey = keyof Definition;

export interface LoanText {
  amount: string; ratePct: string; disbursed: string; moratoriumMonths: string; instalments: string;
  /**
   * The whole tenure in months, the holiday inside it, as typed (DSCR row C, point 6): when present it wins, and the
   * engine works the instalments out of it (`instalmentsIn`). Absent while the instalments come from the front door's
   * years, a solver's offer or a case kept before row C (`withInstalments` clears it).
   */
  tenure?: string;
  repayment?: Repayment;
  /** The holiday's interest (D-POL-13): absent, paid each month (the stated assumption); added to the loan; or, under
   * More options (DSCR8 Q6), owed and paid in one sum at the holiday's end. */
  holidayInterest?: HolidayInterest;
  /** Under More options (DSCR8 Q3, A7): what the loan buys. Absent: an asset already in use (defaults.json `loanPurpose`). */
  purpose?: LoanPurpose;
  /** Under More options (DSCR8 Q5, A8): later draws inside the holiday, each its month and share in %; the first draw is
   * the rest. Absent or empty: drawn whole in the month first drawn (defaults.json `oneDraw`). */
  draws?: DrawText[];
}
import type { DrawText } from '../LoanDraws';
import type { DscrVersion } from './seat';
export type { DrawText };
/** A loan already running, as typed: its EMI a month, and the month of its last EMI when it ends (empty: it runs on). */
export interface RunningText { emi: string; last: string }
/**
 * A loan already running, by its terms (DSCR row A): the amount when taken or its balance now (`by`, then `figure`; the
 * balance at the start of `asOf`, the month it was typed in), the rate, the month first drawn, the whole tenure and the
 * holiday inside it in months, how it is repaid, and the holiday's interest.
 */
export interface RunningTermsText {
  by?: 'amount' | 'balance'; figure: string; asOf?: string; ratePct: string; start: string; tenure: string; holiday: string;
  repayment?: 'emi' | 'monthly' | 'quarterly'; holidayInterest?: HolidayInterest;
  /** The months as the borrower read them off the loan statement in Simple mode (taken, first and last instalment), kept so
   * the card shows them back; `start`, `tenure` and `holiday` follow from them (`termsOfCard` in worked.ts). */
  taken?: string; first?: string; last?: string;
  /** Repaid by EMI as the stated assumption (engine/data/defaults.json `runningEmi`) until the borrower picks how. */
  repaymentAssumed?: boolean;
}
export const NO_RUNNING_TERMS: RunningTermsText = { figure: '', ratePct: '', start: '', tenure: '', holiday: '' };
export const NO_LOAN: LoanText = { amount: '', ratePct: '', disbursed: '', moratoriumMonths: '', instalments: '' };

export interface State {
  source?: Source;
  method?: Method;
  /** The four choices, when the user picks them one by one. */
  choice: Partial<Definition>;
  /** Own figures: the first year and how many. */
  firstYear: string;
  yearCount: string;
  /** From the loan terms: the loan, and how many years to show when more than the loan runs over. */
  loan: LoanText;
  planYears?: number;
  /** The first year of the projections, when operations start after the loan's first year (only a year with no instalment is left out). */
  planStart?: string;
  /** What was typed for each row, by year number (not by year name, so moving the first year keeps the figures). */
  cells: Record<string, string[]>;
  modes: Record<string, RowMode>;
  /** The % a year for rows that grow or fall. */
  rates: Record<string, string>;
  target: { average: string; minimum: string };
  /** Who the borrower is (an id in engine/data/tax.json): it sets the tax, and which existing EMIs count (D-POL-06). */
  borrower?: string;
  /** Under More options (DSCR8 Q2, C2), for a company: a regular rate's id (engine/data/tax.json `companyRegular`). Absent:
   * the concessional regime of section 200, the stated assumption (defaults.json `companyTax`). */
  companyRegime?: string;
  /** Loans already running, when given as EMIs a month. */
  running: RunningText[];
  /** Loans already running, when given by their terms (absent in a case kept before DSCR row A: none). */
  runningTerms?: RunningTermsText[];
  /** More new term loans beside the one the page solves for, each on its own terms (absent: none). */
  newLoans?: LoanText[];
  /** The new asset's extra income a year, and the month it starts running, as typed. */
  asset: { yearly: string; from: string };
  /** Started from the assumptions (ASSUMED): switching back to working the figures out puts them back. */
  assume?: boolean;
  /** Started from the front door (frontDoor): the month the loan is taken as drawn in, until changed. */
  door?: { month: string };
  /** The assumptions (engine/data/defaults.json ids) a question in Simple mode has since answered: no longer listed as filled in. */
  asked?: string[];
  /** What only the document needs: asked beside the download, taken once for the PDF, the Excel copy and the Word copy. */
  doc: DocFacts;
  /** Make it viable (MV5): the most the borrower can bring in, typed on the board only. */
  ownMost?: string;
  /** D1, the lenders' tests, under More options; absent until one is typed (D-UX-47). */
  lender?: LenderText;
  /** DSCR row B: past years from the books before the projected ones, under More options (absent: none). */
  past?: PastText;
  /** The latest year with audited figures (PAPER1d, point 7): the figures typed once are that year's, the projections
   * count from it, and the past years end at it. Absent: the figures typed are the first projected year's. */
  latestFy?: string;
  /** The largest loan on the last audited years (PAPER1d, point 8): asked yes or no; with yes, the security and its LTV. */
  sizing?: SizingText;
  /** Losses carried in from before the first year (TAX1, under More options): a business loss and the year it arose, and
   * depreciation still unabsorbed. Absent or blank: none is taken (engine/data/defaults.json `lossesBefore`). */
  losses?: LossesText;
  /** T13 (LAW1b), under More options, for a firm taxed by who it is: its partners' pay and interest a year, and the rate
   * the deed pays (`site/src/Partners.tsx`). Absent or blank: within the limits (engine/data/defaults.json `taxedAsBooked`). */
  partners?: PartnersText;
  /** T6 (LAW1c), under More options: the dues unpaid at the return's date, the year they are for and the year paid
   * (`site/src/Dues.tsx`). Absent or blank: paid on time (engine/data/defaults.json `taxedAsBooked`). */
  dues?: DuesText;
  /** DRAW2 (D-POL-54), under More options, for a proprietor on the plan: what the owner takes from the business a month to
   * live on ('0' for none). Absent or blank: none is taken out (engine/data/defaults.json `drawings`). */
  drawings?: string;
  /** SUBS4: up to four scenarios, each a few of these answers changed (the loan's amount, rate and tenure, the profit), worked
   * beside the case as typed (`site/src/worked/Scenarios.tsx`). Levers, never a copy: change the case and they move with it. */
  scenarios?: ScenarioText[];
  /** No audited accounts yet (REV7): a new business, its figures this year's estimate from its plan. */
  newBusiness?: boolean;
  /** The years ahead (REV7), for a business with audited accounts: this year's estimate of profit before interest,
   * depreciation and tax, the later years growing at the rate it implies over the audited year; or a growth a year
   * (`rates.pbdit`). The audited year's own figures come from its books (`books`). */
  ahead?: AheadText;
  /** The base year from the books (REV7): profit before interest, depreciation and tax, depreciation and working-capital
   * interest were worked by the engine from the latest audited year's lines (`baseFromBooks`), not typed. */
  books?: boolean;
  /** The first projected year's profit and the growth after it, set on the cockpit's sliders (DESK-DSCR) over a figure that
   * starts at the audited year: the books are never rewritten. It holds only over the answers it was set on (`over`). */
  set?: SetText;
  /** The arrangements pinned on the cockpit (site/src/dscr/seat.ts), kept with the case. */
  versions?: DscrVersion[];
}

export interface SetText { profit: string; growth: string; over: string }
/** What a set profit stands on: the audited figure, its growth or estimate, and the year they are for. */
export const setOver = (s: State) => JSON.stringify([s.cells.pbdit?.[0], s.modes.pbdit ?? 'grow', s.rates.pbdit, s.ahead?.by, s.ahead?.estimate, s.latestFy]);
/** The set first year and growth, read; undefined once any answer under them has changed. */
export function setOf(s: State): { profit: number; pct: number } | undefined {
  const profit = amountOf(s.set?.profit), pct = numberOf(s.set?.growth ?? '');
  return s.set && s.set.over === setOver(s) && profit !== undefined && pct !== undefined ? { profit, pct } : undefined;
}

/** The growth the years ahead run at: the one set on the sliders over the books, else as typed or as the estimate implies. */
export const growthAt = (s: State): number | undefined => setOf(s)?.pct ?? growthOf(s).pct;

export interface AheadText { by: 'estimate' | 'growth'; estimate: string }
/** The year after the latest audited one: the year the estimate is for. */
export const estimateFy = (s: Pick<State, 'latestFy'>) => (s.latestFy && isFy(s.latestFy) ? fyOf(Number(s.latestFy.slice(0, 4)) + 1, 4) : undefined);
/** The profit's growth a year: as typed, or (REV7) the rate this year's estimate implies over the audited year, worked by
 * the engine (engine/project.ts `impliedGrowth`). */
export function growthOf(s: State): { pct?: number; needs?: string[]; blocked?: string } {
  if (s.ahead?.by !== 'estimate') return { pct: numberOf(s.rates.pbdit) };
  const r = impliedGrowth(amountOf(s.cells.pbdit?.[0]), amountOf(s.ahead.estimate), PROJECTION_LABELS.pbdit);
  return 'pct' in r ? { pct: r.pct } : 'needs' in r ? { needs: r.needs } : { blocked: r.blocked };
}

/** The past-years sizing as typed: whether it is asked for, the value offered as security and the loan-to-value (%). */
export interface SizingText { on: boolean; value: string; ltvPct: string }
export const NO_SIZING: SizingText = { on: false, value: '', ltvPct: '' };

/** The latest audited year offered (point 7): the year closed last March (this March from April on), and the one before,
 * for when the audit is still open. */
export function latestChoices(now: string): string[] {
  const y = Number(now.slice(0, 4)), m = Number(now.slice(5, 7)), last = m >= 4 ? y - 1 : y - 2;
  return [fyOf(last, 4), fyOf(last - 1, 4)];
}
/** Years from the latest audited year to the first projected one: the figures typed are grown over them first. */
export function auditedGap(s: Pick<State, 'latestFy'>, first?: string): number {
  const l = s.latestFy;
  return l && first && isFy(l) && isFy(first) && l < first ? Number(first.slice(0, 4)) - Number(l.slice(0, 4)) : 0;
}

/**
 * Past years as typed (DSCR row B): how many, up to three, and each line's figures by how far back the year is (index 0
 * the year just before the first projected year), so moving the projections keeps each figure with its distance.
 */
export type PastKey = Exclude<keyof PastYear, 'fy'>;
export interface PastText { count: number; cells: Partial<Record<PastKey, string[]>> }
export const NO_PAST: PastText = { count: 0, cells: {} };
/** The lines asked for a past year, in the order of the accounts; lease rentals only where the method counts them. */
// The finance cost in its two parts (REV7, Rahul raised the count for it); a finance cost kept whole from before is still read.
export const PAST_KEYS: PastKey[] = ['pbt', 'tax', 'depreciation', 'interestTL', 'interestOther', 'principalTL', 'nonCash', 'leaseRentals'];
/** The past years' names, oldest first: the `count` years before `first`, or up to the latest audited year when it is earlier. */
export function pastYearsOf(count: number, first?: string, latest?: string): string[] {
  const own = first && isFy(first) ? first : undefined, last = latest && isFy(latest) ? latest : undefined;
  if (!own && !last) return [];
  // DSCR7, point 1: the books alone, before the loan's years are known, end at the latest audited year.
  const y0 = last && (!own || last < own) ? Number(last.slice(0, 4)) + 1 : Number((own as string).slice(0, 4));
  const n = Math.min(Math.max(0, count), PAST_MOST);
  return Array.from({ length: n }, (_, i) => fyOf(y0 - n + i, 4));
}
/** The figure typed for a past year's line: `i` the year's place, oldest first, among `n`. */
export const pastCell = (t: PastText, key: PastKey, i: number, n: number) => t.cells[key]?.[n - 1 - i] ?? '';
/** The past years as the engine reads them: an empty box stays missing, one not understood stays wrong (never 0). */
function pastInput(t: PastText, years: string[], leases: boolean): PastYear[] {
  return years.map((fy, i) => {
    const y: PastYear = { fy };
    for (const k of [...PAST_KEYS, 'financeCost'] as PastKey[]) {
      const text = pastCell(t, k, i, years.length);
      // A finance cost kept whole from before REV7 counts only while its working-capital part is not typed.
      if (k === 'financeCost' && pastCell(t, 'interestOther', i, years.length).trim()) continue;
      if ((k !== 'leaseRentals' || leases) && text.trim()) y[k] = parseAmount(text) ?? NaN;
    }
    return y;
  });
}

/**
 * The last audited year's profit, depreciation, interest and tax for the bank's check (MODE2c, UX-39.5: what the walk knows
 * is never asked again): on the audited walk, the books' latest year, worked by the engine (`auditedOfBooks`); undefined on
 * the plan's walk (a new business, the example), which asks no books, so the check asks its five figures there.
 */
export function auditedOfWalk(s: State): ReturnType<typeof auditedOfBooks> | undefined {
  if (!s.latestFy || !isFy(s.latestFy) || s.newBusiness) return undefined;
  if (!s.past?.count) return { needs: [`Your accounts for ${s.latestFy}, at the step "Profit and tax"`] };
  return auditedOfBooks(pastInput(s.past, [s.latestFy], false)[0]);
}

/**
 * The lenders' tests as typed: this year's sales (they follow the profit's row: grow at its rate, stay the same, or each
 * year), promoters' loans repaid each year, working capital as a % of sales, replacement capex a year (the same every
 * year), and the last audited year's five figures.
 */
export interface LenderText {
  sales: string[]; promoters: string[]; wcPct: string; capex: string; audited: Record<keyof AuditedInput, string>;
  /** Working capital from the last balance sheet (absent: from it, unless a % was typed before row C) or as a % typed. */
  wcBy?: 'books' | 'pct';
  /** The last balance sheet's stock, debtors and creditors, as typed (DSCR row C, point 7). */
  books?: Partial<Record<keyof WcBooks, string>>;
}
/** How working capital is given: as chosen, else by what was typed (a % typed before row C stays a %). */
export const wcByOf = (l: LenderText): 'books' | 'pct' => l.wcBy ?? (l.wcPct.trim() ? 'pct' : 'books');
export const NO_LENDER: LenderText = { sales: [], promoters: [], wcPct: '', capex: '', audited: { sales: '', pbdit: '', depreciation: '', interest: '', tax: '' } };

/**
 * The document's own facts. The borrower's name and the lender are needed; who prepared it, what the business does, the
 * address and the loan's purpose are given only if wanted (D-DOC-10), the last three under one closed line. No GSTIN or
 * other ID number (D-BIZ-39 point 7, D-DOC-34): a draft that kept one loses it as it is read (ids.ts).
 */
export interface DocFacts { borrower: string; lender: string; preparedBy: string; activity?: string; address?: string; purpose?: string }

/** Nothing answered: what the tests start from. */
export const START: State = {
  choice: {}, firstYear: '', yearCount: '',
  loan: { amount: '', ratePct: '', disbursed: '', moratoriumMonths: '', instalments: '' },
  cells: {}, modes: {}, rates: {}, target: { average: '', minimum: '' }, doc: { borrower: '', lender: '', preparedBy: '' },
  running: [{ emi: '', last: '' }], asset: { yearly: '', from: '' },
};

/** `planStart` when the figures start in the year the loan is first drawn, whichever year that turns out to be. */
export const LOAN_YEAR = 'loan';

type Assumption = (typeof DEFAULTS.assumptions)[number];
const ASSUMPTION = Object.fromEntries(DEFAULTS.assumptions.map((a) => [a.id, a])) as Record<string, Assumption>;
const assumedValue = <T,>(id: string) => ASSUMPTION[id].value as T;

/** How each line is given while its assumption holds: profit grows with sales, and working-capital interest with it (DSCR row C); depreciation as this year. */
const ASSUMED_MODES: Record<string, RowMode> = {
  pbdit: 'grow', assetIncome: 'none', depreciation: 'same', interestOther: 'sales', otherLoans: 'none', nonCash: 'none', leaseRentals: 'none', taxPct: 'same',
};

/**
 * Where the page starts (the owner, 30-09-2026: "work everything out from this year's figures and sales growth, and
 * assume the rest"): every assumption in engine/data/defaults.json already answered, so only the loan and this year's
 * figures are asked. Each shows on the page with its reason until it is changed.
 */
export const ASSUMED: State = {
  ...START,
  assume: true,
  source: 'plan',
  method: assumedValue<string>('method'),
  modes: { ...ASSUMED_MODES },
  cells: { taxPct: [String(assumedValue<number>('tax'))] },
  target: {
    average: assumedValue<{ average: number }>('target').average.toFixed(2),
    minimum: assumedValue<{ minimum: number }>('target').minimum.toFixed(2),
  },
  planStart: LOAN_YEAR,
};

/**
 * The front door (D-UX-10): the assumptions as above, the loan drawn in `month` (this month, as 2026-10) and repaid by EMI
 * every month with no moratorium, and no interest on working capital or depreciation until given (the profit asked is
 * before all interest; depreciation is an optional field). Each shows on the page until changed.
 */
export const frontDoor = (month: string): State => ({
  ...ASSUMED, door: { month },
  modes: { ...ASSUMED.modes, depreciation: 'none', interestOther: 'none' },
  loan: { ...ASSUMED.loan, disbursed: month, moratoriumMonths: '0', repayment: 'emi' },
});

/** The assumptions about the figures belong to working them out: own yearly figures leave them, and coming back restores them. */
export function withSource(s: State, source: Source): State {
  const modes = { ...s.modes };
  for (const [k, m] of Object.entries(ASSUMED_MODES)) {
    if (source === 'own' && modes[k] === m) delete modes[k];
    if (source === 'plan' && s.assume && modes[k] === undefined) modes[k] = m;
  }
  return { ...s, source, modes };
}

export const COMMON = PRESETS[0];
export const presetOf = (id?: string) => PRESETS.find((p) => p.id === id);
export const OPTION_KEYS = Object.keys(OPTIONS) as OptionKey[];
export const MAX_YEARS = 30;

// ---- Reading what was typed ----

/** An amount: 1,50,000, 1.5 L or -50,000. */
export const amountOf = (t?: string) => (t?.trim() ? parseAmount(t) : undefined);
/** A plain number: 12, 12.5% or 1.20. */
export const numberOf = (t?: string) => (t?.trim() ? parseAmount(t.replace(/%\s*$/, ''), false) : undefined);

/** A financial year: 2026-27, 2026-2027 or FY 2026-27 → '2026-27'. */
export function parseFy(text: string): string | undefined {
  const m = /^\s*(?:fy\s*)?(\d{4})\s*[-–/]\s*(\d{2}|\d{4})\s*$/i.exec(text);
  if (!m || (m[2].length === 4 && Number(m[2]) !== Number(m[1]) + 1)) return undefined;
  const fy = `${m[1]}-${m[2].slice(-2)}`;
  return isFy(fy) ? fy : undefined;
}

/** How an amount reads back once the field is left: 70 L → 70,00,000. Text that is not understood stays as typed. */
export function tidyAmount(t: string): string {
  const n = amountOf(t);
  return n === undefined ? t.trim() : inr(n, Number.isInteger(n) ? 0 : 2);
}

// ---- What the page asks ----

export function definitionOf(s: State): Partial<Definition> | undefined {
  return s.method === 'choose' ? s.choice : (presetOf(s.method)?.choice as Definition | undefined);
}

const complete = (d?: Partial<Definition>): d is Definition => !!d && OPTION_KEYS.every((k) => d[k] !== undefined);

/** The start questions left to answer; the figures are asked only once these narrow them. */
export function startNeeds(s: State): string[] {
  const needs: string[] = [];
  if (!s.source) needs.push('Where the yearly figures come from');
  if (!s.method) needs.push('How the DSCR is calculated');
  if (s.method === 'choose') for (const k of OPTION_KEYS) if (!s.choice[k]) needs.push(`Choose: ${OPTIONS[k].question}`);
  return needs;
}

export interface RowDef {
  /** The engine's name for the figure; the fields are fld-<key>-<year>, fld-<key>-rate and fld-<key>-<answer>. */
  key: string;
  label: string;
  /** Rows sharing a mode key switch together (the interest and instalments of other term loans). */
  modeKey: string;
  /** The answers offered, first shown first. With `ask`, nothing is taken until one is picked (None is taken only as answered, or as assumed in engine/data/defaults.json). */
  modes: RowMode[];
  ask?: boolean;
  /** In a block of rows answered together: the answers that use this row; in the block's other answers it is nil. */
  only?: RowMode[];
  /** A loss may be typed with a minus. */
  negative?: boolean;
  percent?: boolean;
  /** One line under the name, where the name alone may not be clear. */
  hint?: string;
}

const row = (key: string, label: string, modes: RowMode[], extra: Partial<RowDef> = {}): RowDef => ({ key, label, modeKey: key, modes, ...extra });
const OPTIONAL: RowMode[] = ['none', 'same', 'years'];
/** Loans already running: none, their EMIs a month, each loan's terms, or a CA's interest and instalments a year. */
const RUNNING: RowMode[] = ['none', 'emi', 'terms', 'same', 'years'];
/** Titles of the blocks of rows answered together. */
export const GROUP_TITLES: Record<string, string> = { otherLoans: 'Existing loans' };
export const titleOf = (r: RowDef) => GROUP_TITLES[r.modeKey] ?? r.label;

/**
 * The rows of the yearly figures, from where they come from and the method: only what changes the answer. When the page
 * works the figures out, each row takes one or two answers (a figure and a % a year); a figure for each year is a choice.
 */
export function rowsOf(s: State): RowDef[] {
  const def = definitionOf(s);
  if (!s.source || !complete(def)) return [];
  if (s.source === 'own') {
    const { available, service } = componentsOf(def), used = new Set<string>([...available, ...service]);
    const extra: Partial<Record<Component, [RowMode[], Partial<RowDef>]>> = {
      pat: [['years', 'same', 'grow'], { negative: true, hint: 'After interest, depreciation and tax. A loss with a minus.' }],
      depreciation: [['years', 'same', 'fall'], {}],
      nonCash: [OPTIONAL, { ask: true, hint: HINTS.nonCash }], interestOther: [OPTIONAL, { ask: true }], leaseRentals: [OPTIONAL, { ask: true, hint: HINTS.leaseRentals }],
      interestTL: [['years', 'same'], { hint: 'On every term loan, this one included.' }], principalTL: [['years', 'same'], { hint: 'Principal repaid in the year, every term loan.' }],
    };
    return (Object.keys(COMPONENTS) as Component[]).filter((c) => used.has(c)).map((c) => row(c, COMPONENTS[c], extra[c]?.[0] ?? ['years'], extra[c]?.[1]));
  }
  const L = PROJECTION_LABELS;
  return [
    row('pbdit', L.pbdit, ['grow', 'same', 'years'], { negative: true, hint: 'Sales less every cost except interest, depreciation and tax.' }),
    row('assetIncome', L.assetIncome, ['none', 'from'], { hint: 'What the asset adds to profit before interest, depreciation and tax, after its own running costs.' }),
    row('depreciation', L.depreciation, ['same', 'fall', 'years', 'none'], { hint: 'The same every year (straight line), or falling by its rate (written-down value).' }),
    row('nonCash', L.nonCash, OPTIONAL, { ask: true, hint: HINTS.nonCash }),
    // Working-capital interest grows with sales unless told otherwise (Rahul's point 5): offered while the profit's own
    // row says how sales move (a growth % or the same every year), not when the profit is typed for each year.
    row('interestOther', L.interestOther, [...(withSales(s) ? ['none', 'sales'] as RowMode[] : ['none'] as RowMode[]), 'same', 'grow', 'years'], { ask: true, hint: 'Only on the limits: term-loan interest is not in it.' }),
    ...(def.leases === 'yes' ? [row('leaseRentals', L.leaseRentals, OPTIONAL, { ask: true, hint: HINTS.leaseRentals })] : []),
    row('otherLoansInterest', L.otherLoansInterest, RUNNING, { modeKey: 'otherLoans', ask: true, only: ['same', 'years'], hint: 'Loans the borrower already repays, besides this one.' }),
    row('otherLoansPrincipal', L.otherLoansPrincipal, RUNNING, { modeKey: 'otherLoans', ask: true, only: ['same', 'years'] }),
    row('existingEmis', L.existingEmis, RUNNING, { modeKey: 'otherLoans', ask: true, only: ['emi'] }),
    row('taxPct', L.taxPct, ['borrower', 'same', 'years'], { percent: true, hint: 'On profit before tax; nil in a year with a loss.' }),
  ];
}

/** Whether sales move by a rule the page knows: the profit grows by a % (its sales growth) or stays the same. */
const withSales = (s: State) => (s.modes.pbdit ?? 'grow') !== 'years';

const HINTS = {
  nonCash: 'Amortisation, amounts written off, deferred tax.',
  leaseRentals: 'Lease payments in the year. Under Ind AS 116, leave right-of-use depreciation and lease interest out of the rows above.',
};

/** The answer picked for a row, or the first offered; undefined while a row that must be asked has no answer. */
export const modeOf = (s: State, r: RowDef): RowMode | undefined => {
  const m = s.modes[r.modeKey];
  return m && r.modes.includes(m) ? m : r.ask ? undefined : r.modes[0];
};

export interface RowValues { values: (number | undefined)[]; needs: string[]; blocked?: string }

/** Whom the tax is worked out for: the borrower, and for a company the regular rate when one is picked (DSCR8 Q2, C2). */
export const taxByOf = (s: Pick<State, 'borrower' | 'companyRegime'>) => taxByWho(s.borrower, s.companyRegime);
/** A firm's partners' pay and interest (T13, LAW1b), the same each year, when the tax is worked out for a firm: else none. */
export const partnersOfState = (s: State, taxBy?: string) => (taxBy === 'firm' ? partnersIn(s.partners) : undefined);
/** Who takes money out of the business beside its costs: a proprietor, or a firm's partners (DESK-DSCR); a company pays no drawings. */
export const drawsOut = (s: Pick<State, 'borrower'>) => s.borrower === 'proprietor' || s.borrower === 'firm';
/** DRAW2 (D-POL-54): the owners' drawings a year on the plan, the same each year (`drawingsFlat`); undefined when none
 * is typed or the borrower takes none (`drawsOut`), NaN when what is typed is not understood (asked again, never taken as nil). */
export function drawingsOfState(s: State): number | undefined {
  if (s.source !== 'plan' || !drawsOut(s) || !s.drawings?.trim()) return undefined;
  const m = amountOf(s.drawings);
  return m === undefined || m < 0 ? NaN : drawingsOfYear(m);
}
/** Drawings typed but not understood: asked again (rule 14). */
export const drawingsNeeds = (s: State): string[] => (Number.isNaN(drawingsOfState(s)) ? [W.drawings.need] : []);
/** The drawings as the engine takes them: a line only when some are taken. */
const drawingsIn = (s: State) => { const d = drawingsOfState(s); return d !== undefined && d > 0 ? { drawings: d } : {}; };

/** Asked when the tax is to be worked out by who the borrower is, and that is not yet answered. */
export const BORROWER_NEED = 'Type of borrower: sets the tax rate';

/** A loan already running, read: an EMI not understood is missing; a last month typed but not understood is passed on to be asked again. */
export const runningLoan = (t: RunningText): RunningLoan =>
  ({ emi: amountOf(t.emi), ...(t.last.trim() ? { last: parseMonth(t.last) ?? t.last.trim() } : {}) });

/** A row's figure for each year: typed, or worked out by the engine from one or two answers. */
export function rowValues(s: State, r: RowDef, years: string[]): RowValues {
  const n = years.length, mode = modeOf(s, r), missing: (number | undefined)[] = Array(n).fill(undefined);
  if (!mode) return { values: missing, needs: [`${titleOf(r)}: none, or the amount`] };
  if (mode === 'none' || mode === 'terms' || (r.only && !r.only.includes(mode))) return { values: Array(n).fill(0), needs: [] };
  // The tax then comes from who the borrower is (`taxBy`), not from a rate.
  if (mode === 'borrower') return { values: missing, needs: borrowerOf(s.borrower) ? [] : [BORROWER_NEED] };
  const read = r.percent ? numberOf : amountOf, text = s.cells[r.key] ?? [];
  // One figure typed is the latest audited year's (point 7): the series runs from it, and the years before the first projected one are dropped.
  const gap = auditedGap(s, years[0]), from = gap ? `${s.latestFy} (latest audited)` : years[0] ?? '';
  const run = (rule: Parameters<typeof series>[0]) => { const out = series(rule, n + gap, r.label, from); return Array.isArray(out) ? out.slice(gap) : out; };
  // Set on the cockpit: the first projected year as set, the later ones at the growth set; the books stand as they are.
  const set = setOf(s);
  if (set && r.key === 'pbdit') {
    const out = series({ kind: 'grow', first: set.profit, pct: set.pct }, n, r.label, years[0] ?? '');
    return Array.isArray(out) ? { values: out, needs: [] } : 'blocked' in out ? { values: missing, needs: [], blocked: out.blocked } : { values: missing, needs: out.needs };
  }
  if (mode === 'years') return { values: years.map((_, i) => read(text[i])), needs: [] }; // the engine names each missing year
  if (mode === 'sales') {
    // The profit's own rule: its growth is the sales growth (margin as this year), so its missing rate is asked once, on its row.
    const grows = (s.modes.pbdit ?? 'grow') === 'grow', g = growthOf(s), pct = g.pct;
    if (grows && g.blocked) return { values: missing, needs: [], blocked: g.blocked };
    if (grows && pct === undefined) return { values: missing, needs: read(text[0]) === undefined ? [`${r.label} in ${from}`] : g.needs ?? [`${PROJECTION_LABELS.pbdit}: annual growth (%)`] };
    const base = run({ kind: grows ? 'grow' : 'same', first: read(text[0]), pct });
    const out = set && Array.isArray(base) && base.length ? series({ kind: 'grow', first: base[0], pct: set.pct }, n, r.label, years[0] ?? '') : base;
    return 'needs' in out ? { values: missing, needs: out.needs } : 'blocked' in out ? { values: missing, needs: [], blocked: out.blocked } : { values: out, needs: [] };
  }
  const out = mode === 'emi' ? emisByYear(s.running.map(runningLoan), years, titleOf(r))
    : mode === 'from' ? fromMonth(amountOf(s.asset.yearly), parseMonth(s.asset.from), years, r.label)
      : (() => {
        // The profit's growth may be the rate an estimate implies (REV7): the engine's, or what it still needs.
        const g = r.key === 'pbdit' && mode === 'grow' ? growthOf(s) : { pct: numberOf(s.rates[r.key]) };
        if (g.blocked) return { blocked: g.blocked };
        if (g.pct === undefined && g.needs) return { needs: g.needs };
        return run({ kind: mode, first: read(text[0]), pct: g.pct });
      })();
  return 'needs' in out ? { values: missing, needs: out.needs } : 'blocked' in out ? { values: missing, needs: [], blocked: out.blocked } : { values: out, needs: [] };
}

/** Who the borrower can be, with the tax and the EMIs each answer brings (engine/data/tax.json, dscr.json). */
const EMIS_BY = DSCR.existingEmis.byBorrower as Record<string, { counts: string; ask: string }>;
export const BORROWER_CHOICES = BORROWERS.map((b) => ({ id: b.id, label: b.label, who: b.who, tax: taxSummary(b), emis: EMIS_BY[b.id]?.counts ?? '' }));
/** What to give as EMIs a month, by who the borrower is (D-POL-06). */
export const emisAsk = (s: State) => EMIS_BY[s.borrower ?? '']?.ask ?? DSCR.existingEmis.unknown;
/** Saying who the borrower is works out the tax for that borrower, in place of a rate. */
/** CONV4: the stated rate (defaults.json `tax`) stands: a firm's, so the engine adds its surcharge above Rs. 1 crore
 * (`ProjectionYear.taxAssumed`). The same test that lists the assumption, so the two never part. */
export const taxAssumedIn = (s: State) => s.source === 'plan' && s.modes.taxPct === ASSUMED_MODES.taxPct && numberOf(s.cells.taxPct?.[0]) === assumedValue<number>('tax');
export const withBorrower = (s: State, id: string): State => ({ ...s, borrower: id, modes: { ...s.modes, taxPct: 'borrower' } });

/**
 * The figures the borrower set that no longer fit the rest of the case (MODE2c, D-UX-435; the engine's map,
 * `engine/dscr-links.ts`): a tax rate of their own outside what this borrower pays, a holiday that leaves less than a year
 * of instalments. Flagged where each shows, never enforced: the DSCR is worked from the figures as they stand.
 */
export function misfitsOf(s: State): DscrMisfit[] {
  const mode = s.modes.taxPct, cells = s.cells.taxPct ?? [];
  const typed = s.borrower && mode && mode !== 'borrower'
    ? (mode === 'years' ? cells : cells.slice(0, 1)).map((t) => numberOf(t)).filter((n): n is number => n !== undefined && Number.isFinite(n)) : [];
  return dscrMisfits({ borrower: s.borrower, regime: s.companyRegime, taxTyped: typed, tenureMonths: numberOf(tenureText(s.loan)), holidayMonths: numberOf(s.loan.moratoriumMonths) });
}
/** One misfit's tap: the tax by who borrows, or the longest holiday that fits, the tenure kept. */
export function takeMisfit(s: State, m: DscrMisfit): State {
  if ('tax' in m.take) return { ...s, modes: { ...s.modes, taxPct: 'borrower' } };
  return { ...s, loan: changeLoan(s.loan, { moratoriumMonths: String(m.take.holiday) }) };
}

/** How often a loan's instalments fall, from the one answer for how it is repaid. */
const frequencyOf = (r?: Repayment): Frequency | undefined => (r === 'quarterly' ? 'quarterly' : r ? 'monthly' : undefined);
/** The tenure's own words (as a running loan's, `RUNNING_TENURE` in engine/dscr.ts). */
export const TENURE_LABEL = 'Total tenure in months, including the moratorium';

/**
 * The instalments a loan is repaid in: from the whole tenure typed, worked by the engine once the holiday and how often
 * are known (not a whole number of instalments: not a number, so it is asked again); else as the front door or a solver set them.
 */
function instalmentsOf(l: LoanText): number | undefined {
  if (l.tenure === undefined) return numberOf(l.instalments);
  const t = numberOf(l.tenure), h = numberOf(l.moratoriumMonths), f = frequencyOf(l.repayment);
  if (t === undefined || h === undefined || !f) return undefined;
  const n = instalmentsIn(t, h, f);
  return Number.isInteger(n) && n >= 1 ? n : NaN;
}

/**
 * What the tenure field asks in place of the engine's "Number of instalments": the tenure; nothing while the holiday or how
 * it is repaid is still asked (null); undefined when the instalments were set some other way and the engine's words stand.
 */
function tenureNeed(l: LoanText): string | null | undefined {
  if (l.tenure === undefined) return l.instalments.trim() ? undefined : TENURE_LABEL;
  const t = numberOf(l.tenure), h = numberOf(l.moratoriumMonths), f = frequencyOf(l.repayment);
  if (t === undefined) return TENURE_LABEL;
  if (!Number.isInteger(t) || t < 1) return `${TENURE_LABEL}, in whole months`;
  if (h === undefined || !Number.isInteger(h) || h < 0 || !f) return null;
  return `${TENURE_LABEL}: the months after the moratorium must make whole ${f === 'quarterly' ? 'quarters' : 'months'}, one or more`;
}

/** The engine's needs for the instalments, said as the tenure each loan's field asks (the first loan, then "New term loan 2: …"). */
function tenureNeeds(s: State, needs: string[]): string[] {
  const loans = [s.loan, ...(s.newLoans ?? [])], head = LOAN_LABELS.instalments;
  return needs.flatMap((n) => {
    const i = loans.findIndex((_, k) => (k === 0 ? n.startsWith(head) : n.startsWith(`New term loan ${k + 1}: ${head.charAt(0).toLowerCase()}${head.slice(1)}`)));
    if (i < 0) return [n];
    const say = tenureNeed(loans[i]);
    if (say === undefined) return [n];
    if (say === null) return [];
    return [i === 0 ? say : `New term loan ${i + 1}: ${say.charAt(0).toLowerCase()}${say.slice(1)}`];
  });
}

/** The whole tenure the field shows: as typed, or worked by the engine from the instalments the front door or a solver set. */
export function tenureText(l: LoanText): string {
  if (l.tenure !== undefined) return l.tenure;
  const n = numberOf(l.instalments), h = numberOf(l.moratoriumMonths), f = frequencyOf(l.repayment);
  return n !== undefined && h !== undefined && f ? String(termMonths({ moratoriumMonths: h, instalments: n, frequency: f })) : '';
}
/**
 * A loan as changed on the page: its whole tenure kept as shown, so changing the holiday or how it is repaid moves the
 * instalments, not the tenure (DSCR row C, point 6); and the instalments worked from the tenure by the engine, so every
 * reader of them (the front door, the document, the rounds) agrees. Not yet whole instalments: empty, and the tenure is asked.
 */
export function changeLoan(was: LoanText, patch: Partial<LoanText>): LoanText {
  const l = { ...was, ...(patch.tenure === undefined && was.tenure === undefined && tenureText(was) ? { tenure: tenureText(was) } : {}), ...patch };
  if (l.tenure === undefined) return l;
  const n = instalmentsOf(l);
  return { ...l, instalments: n !== undefined && Number.isFinite(n) ? String(n) : '' };
}
/** The instalments set by the front door's years or a solver: the tenure then follows from them. */
export const withInstalments = (l: LoanText, instalments: string): LoanText => {
  const { tenure: _, ...rest } = l;
  return { ...rest, instalments };
};
/** The front door's "Repay over, years": the whole tenure in years, the holiday inside it. */
export function yearsText(l: LoanText): string {
  const m = numberOf(tenureText(l));
  return m === undefined ? '' : String(+(m / 12).toFixed(2));
}
/** The front door's years written as the whole tenure, rounded to whole instalments after the holiday (none: whole months). */
export function withYears(l: LoanText, t: string): LoanText {
  const n = numberOf(t), h = numberOf(l.moratoriumMonths), f = frequencyOf(l.repayment);
  if (n === undefined) return withInstalments(l, t);
  const per = f ? PERIOD_MONTHS[f] : 1, after = Math.max(0, Math.round((n * 12 - (h ?? 0)) / per) * per);
  return changeLoan(l, { tenure: String((h ?? 0) + after) });
}

/** One new term loan as typed, read. */
function termsOf(l: LoanText): LoanInput {
  const r = l.repayment;
  return {
    amount: amountOf(l.amount), ratePct: numberOf(l.ratePct), disbursed: parseMonth(l.disbursed),
    moratoriumMonths: numberOf(l.moratoriumMonths), instalments: instalmentsOf(l),
    // An EMI is worked monthly only (docs/RULES.md), so one answer gives both the type and how often.
    ...(r ? { style: r === 'emi' || r === 'stepped' ? r : 'equal-principal', frequency: r === 'quarterly' ? 'quarterly' : 'monthly' } as const : {}),
    ...(l.holidayInterest ? { holidayInterest: l.holidayInterest } : {}),
    ...(l.purpose ? { purpose: l.purpose } : {}),
    // A draw not understood stays as NaN, so the engine asks for it again (loanNeeds), never taken as none.
    ...(l.draws?.length ? { draws: l.draws.map((d) => ({ month: parseMonth(d.month) ?? '', pct: numberOf(d.pct) ?? NaN })) } : {}),
  };
}

/** A loan already running by its terms, as typed, read; what is not understood stays missing, so the engine asks for it. */
export function runningOf(t: RunningTermsText): Partial<RunningTerms> {
  const r = t.repayment, figure = amountOf(t.figure);
  return {
    ...(t.by === 'amount' ? { amount: figure } : t.by === 'balance' ? { balance: figure, asOf: t.asOf } : {}),
    ratePct: numberOf(t.ratePct), start: parseMonth(t.start), tenureMonths: numberOf(t.tenure), holidayMonths: numberOf(t.holiday),
    ...(r ? { style: r === 'emi' ? 'emi' : 'equal-principal', frequency: r === 'quarterly' ? 'quarterly' : 'monthly' } as const : {}),
    ...(t.holidayInterest ? { holidayInterest: t.holidayInterest } : {}),
  };
}

/** The loans already running by their terms, when that is how they are given. */
export const runningTermsOf = (s: State) => (s.modes.otherLoans === 'terms' ? s.runningTerms ?? [] : []);

/** The new loan with what is paid beside it (DSCR row A): more new term loans, and loans already running by their terms. */
export function loanInput(s: State): LoanInput {
  const loans = (s.newLoans ?? []).map(termsOf) as LoanTerms[], running = runningTermsOf(s).map(runningOf) as RunningTerms[];
  return { ...termsOf(s.loan), ...(loans.length || running.length ? { alongside: { ...(loans.length ? { loans } : {}), ...(running.length ? { running } : {}) } } : {}) };
}

/** What the page asks of a loan already running beyond the engine: the holiday's interest, when it has a holiday. */
export function runningPageNeeds(s: State): string[] {
  return runningTermsOf(s).flatMap((t, i) => ((numberOf(t.holiday) ?? 0) > 0 && !t.holidayInterest
    ? [`Existing loan ${i + 1}: interest during the moratorium (paid each month, or added to the loan)`] : []));
}

/** The one question for how the loan is repaid replaces the engine's two lines for it. */
const REPAYMENT_NEED = 'How the loan is repaid (EMI, equal principal every month or quarter, or stepped)';
const oneRepaymentNeed = (needs: string[]) => {
  const two = [LOAN_LABELS.frequency, LOAN_LABELS.style];
  const at = needs.findIndex((n) => two.includes(n));
  return at < 0 ? needs : [...needs.slice(0, at).filter((n) => !two.includes(n)), REPAYMENT_NEED, ...needs.slice(at).filter((n) => !two.includes(n))];
};

/** Empty means not set; typed but not understood is passed on as not a number, so the engine asks for it. */
export function targetOf(s: State): Target {
  const t: Target = {};
  if (s.target.average.trim()) t.average = numberOf(s.target.average) ?? NaN;
  if (s.target.minimum.trim()) t.minimum = numberOf(s.target.minimum) ?? NaN;
  return t;
}

export interface Years {
  /** The years asked for, and anything still needed to know them. */
  years: string[];
  needs: string[];
  /** From the loan terms: the years it runs over; how many of those are asked for; its first and last instalments. */
  loanSpan?: string[];
  loanYears?: number;
  firstInstalment?: string;
  lastInstalment?: string;
  /** Loan years before the first instalment's year, which the figures may leave out; those left out; the year the figures start. */
  leading: string[];
  skipped: string[];
  start?: string;
  /** When the loan's first year has no instalment: the years the figures may start in, the one chosen, and whether that is still to answer. */
  startChoices: string[];
  chosenStart?: string;
  startNeeded: boolean;
}

const fyOfMonth = (ym: string) => fyOf(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)));

/** The years of the figures: typed for own figures; for projections, the years the loan runs over, and any added. */
/** A running business with its audited years typed in: its DSCR starts in the first of them (DSCR7, point 5). */
export const booksRun = (s: State) => !!s.latestFy && isFy(s.latestFy) && (s.past?.count ?? 0) > 0;
export function yearsOf(s: State): Years {
  if (s.source === 'own') {
    const first = parseFy(s.firstYear), count = numberOf(s.yearCount), needs: string[] = [];
    if (!first) needs.push('The first year, like 2026-27');
    if (count === undefined || !Number.isInteger(count) || count < 1 || count > MAX_YEARS) needs.push(`The number of years, 1 to ${MAX_YEARS}`);
    return { years: needs.length ? [] : fyRange(first as string, count as number), needs, leading: [], skipped: [], startChoices: [], startNeeded: false };
  }
  const t = loanTimeline(loanInput(s));
  if ('needs' in t) return { years: [], needs: [], leading: [], skipped: [], startChoices: [], startNeeded: false }; // the loan's own needs say what is missing
  const all = fyRange(t.years[0], Math.min(MAX_YEARS, Math.max(t.years.length, s.planYears ?? 0)));
  const due = fyOfMonth(t.firstInstalment), leading = t.years.filter((fy) => fy < due);
  // A first year with interest only (a loan drawn late in the year) may come before the operations the figures describe.
  const startChoices = leading.length ? [t.years[0], ...leading.slice(1), due] : [];
  // DSCR7, point 5: a business with audited years reads its DSCR from the first of them; the loan's own years follow
  // from the year it is drawn, its interest-only months included, and no first year is asked (Rahul, 25-11-2026).
  const chosen = (s.planStart === LOAN_YEAR || booksRun(s)) && startChoices.length ? startChoices[0]
    : s.planStart !== undefined && startChoices.includes(s.planStart) ? s.planStart : undefined;
  const skip = chosen && chosen > t.years[0] ? all.indexOf(chosen) : 0;
  return {
    years: all.slice(skip), needs: [], loanSpan: t.years, loanYears: t.years.length - skip,
    firstInstalment: t.firstInstalment, lastInstalment: t.lastInstalment,
    leading, skipped: all.slice(0, skip), ...(skip ? { start: chosen } : {}),
    startChoices, ...(chosen ? { chosenStart: chosen } : {}), startNeeded: startChoices.length > 0 && !chosen,
  };
}

/**
 * DSCR7, point 5 (Rahul, 25-11-2026): for a business with audited years, the years of its DSCR in one line in place of
 * "Your figures start in": the past years from the books, the year the loan is drawn and the year repayment starts.
 */
export function runOf(s: State, y: Years): { past: string[]; drawn: string; repay: string; holiday: number; loan: string[] } | undefined {
  if (!booksRun(s) || !y.loanSpan?.length || !y.firstInstalment) return undefined;
  const past = pastYearsOf(s.past?.count ?? 0, y.loanSpan[0], s.latestFy), h = numberOf(s.loan.moratoriumMonths);
  return { past, drawn: y.loanSpan[0], repay: fyOfMonth(y.firstInstalment), holiday: h !== undefined && h > 0 ? h : 0, loan: y.years };
}

/**
 * Start the figures in a later year (or back at the loan's first year when `start` is undefined). What was typed moves
 * with its year, so each figure stays under the year it was typed for; one figure for every year stays as it is.
 */
export function withPlanStart(s: State, start?: string): State {
  const next: State = { ...s, planStart: start }, shift = yearsOf(next).skipped.length - yearsOf(s).skipped.length;
  if (!shift) return next;
  // Only a figure typed for each year moves; one figure (for every year, or the first year of a rule) stays first.
  const byYear = new Set(rowsOf(s).filter((r) => modeOf(s, r) === 'years').map((r) => r.key));
  const cells = Object.fromEntries(Object.entries(s.cells).map(([k, v]) =>
    [k, !byYear.has(k) ? v : shift > 0 ? v.slice(shift) : [...Array<string>(-shift).fill(''), ...v]]));
  return { ...next, cells };
}

// Losses carried in (TAX1): one reader for the DSCR and the project report (site/src/losses-in.ts).
export { lossRowsOf, lossYearsBefore, type LossesText, type LossYearText } from '../losses-in';
/** The losses carried in, read from what is typed (lossesOfText): undefined when nothing is. */
export const lossesBeforeIn = (s: State): LossesBefore | undefined => lossesOfText(s.losses);

/** An assumption the answer still rests on: what, as assumed, why, and where on the page to change it. */
export interface AssumedLine { id: string; what: string; shown: string; why: string; where: string; /** In a few words, and why in one sentence (NEW4). */ brief?: string; reason?: string; /** The reason as the lender's paper prints it, where the page's speaks to the user (COPY3). */ paper?: string }
/** The day the assumptions were set, as dd-mm-yyyy: said beside each, on tap (NEW4). */
export const ASSUMED_SET = DEFAULTS.date.split('-').reverse().join('-');

const WHERE: Record<string, string> = {
  losses: 'losses-before', lossesBefore: 'losses-before',
  method: 'method', target: 'target', tax: 'row-taxPct', proprietorTax: 'row-taxPct', companyTax: 'row-taxPct', margin: 'row-pbdit', asset: 'row-assetIncome',
  depreciation: 'row-depreciation', interest: 'row-interestOther', interestNone: 'row-interestOther', otherLoans: 'row-otherLoans', nonCash: 'row-nonCash',
  start: 'start-question', loanStart: 'fld-disbursed', promoters: 'check-promoters', pastSplit: 'past', runningEmi: 'row-otherLoans', aheadEstimate: 'row-pbdit',
  loanPurpose: 'fld-loan-purpose', oneDraw: 'fld-draws', drawings: 'fld-dscr-drawings', drawingsFlat: 'fld-dscr-drawings',
};

const assumedLine = (id: string): AssumedLine => {
  const a = ASSUMPTION[id];
  return { id: a.id, what: a.what, shown: a.shown, brief: a.brief, why: a.why, reason: a.reason, ...('paper' in a ? { paper: a.paper as string } : {}), where: WHERE[id] };
};

/** The assumptions (engine/data/defaults.json) still as assumed; one that makes no difference to these figures is not listed. */
export function assumedIn(s: State, y: Years = yearsOf(s)): AssumedLine[] {
  // Only a page that started from the assumptions has any; answers given from a blank start are the user's own. A running
  // loan's card left on EMI is the one exception: the card asks no more, so the assumption is listed however the page began.
  // The rate an estimate implies (REV7) is a stated assumption however the page began: shown with the rate.
  const g = s.ahead?.by === 'estimate' && !setOf(s) ? growthOf(s).pct : undefined, ahead = ASSUMPTION.aheadEstimate;
  const implied: AssumedLine[] = g === undefined ? [] : [{ id: ahead.id, what: ahead.what, shown: `${ahead.shown}: ${pctText(g)} per year`, brief: `${ahead.brief}: ${pctText(g)} per year`, why: ahead.why, reason: ahead.reason, where: WHERE.aheadEstimate }];
  if (!s.assume) {
    const a = DEFAULTS.assumptions.find((x) => x.id === 'runningEmi');
    return [...implied, ...(a && runningTermsOf(s).some((t) => t.repaymentAssumed) ? [{ id: a.id, what: a.what, shown: a.shown, brief: a.brief, why: a.why, reason: a.reason, where: WHERE[a.id] }] : [])];
  }
  const plan = s.source === 'plan', at = (key: string) => s.modes[key] === ASSUMED_MODES[key];
  const target = assumedValue<Target>('target');
  const holds: Record<string, boolean> = {
    method: s.method === assumedValue<string>('method'),
    target: numberOf(s.target.average) === target.average && numberOf(s.target.minimum) === target.minimum,
    tax: taxAssumedIn(s),
    proprietorTax: plan && s.modes.taxPct === 'borrower' && s.borrower === 'proprietor',
    // Q2 (D-POL-30): a company with no regime given is taxed at the concessional rate of section 200, said as an assumption.
    companyTax: plan && s.modes.taxPct === 'borrower' && s.borrower === 'company' && !s.companyRegime,
    // Q3, Q5 (DSCR8c): what the loan buys and how it is drawn matter only through a holiday's interest.
    loanPurpose: plan && (numberOf(s.loan.moratoriumMonths) ?? 0) > 0 && !s.loan.purpose,
    oneDraw: plan && (numberOf(s.loan.moratoriumMonths) ?? 0) > 0 && !s.loan.draws?.length,
    margin: plan && at('pbdit'),
    asset: plan && at('assetIncome'),
    depreciation: plan && at('depreciation'),
    interest: plan && at('interestOther'),
    interestNone: plan && !!s.door && s.modes.interestOther === 'none',
    loanStart: plan && !!s.door && s.loan.disbursed === s.door.month && s.loan.moratoriumMonths === '0' && s.loan.repayment === 'emi',
    otherLoans: plan && at('otherLoans'),
    nonCash: plan && at('nonCash') && (definitionOf(s)?.leases !== 'yes' || at('leaseRentals')),
    start: plan && s.planStart === LOAN_YEAR && y.startChoices.length > 0 && !booksRun(s),
    promoters: plan && !(s.lender?.promoters ?? []).some((t) => t.trim()),
    runningEmi: runningTermsOf(s).some((t) => t.repaymentAssumed),
  };
  // FLOW1: an assumption whose reason differs for a new business gives that business its own (`new` in defaults.json).
  const fit = (a: (typeof DEFAULTS.assumptions)[number]) => (s.newBusiness && 'new' in a && a.new ? { ...a, why: a.new.why, reason: a.new.reason } : a);
  return [...implied, ...DEFAULTS.assumptions.filter((a) => holds[a.id] && !s.asked?.includes(a.id)).map(fit).map((a) => ({ id: a.id, what: a.what, shown: a.shown, brief: a.brief, why: a.why, reason: a.reason, ...('paper' in a ? { paper: a.paper as string } : {}), where: WHERE[a.id] }))];
}
/** A rate as said: two places, the sign kept, no trailing zeros (8.33%, 5%, −2.5%). */
export const pctText = (x: number) => `${x < 0 ? '−' : ''}${Number(Math.abs(x).toFixed(2))}%`;

// ---- The preview ----

/** One line of the DSCR statement: a figure for each year, in words (`values`) and as the engine gave it (`n`, for the Excel copy). */
/** A line of the statement: the words for each year, the engine's exact figures in `n`, and its Total column. */
export interface Line {
  /** `memo`: a line beside the sum, not in it: the loss brought forward, set off and carried on (TAX1). */
  label: string; values: string[]; n?: (number | undefined)[]; kind?: 'head' | 'total' | 'ratio' | 'memo';
  id?: 'pbdit' | 'asset' | 'pbt' | 'taxProfit' | 'added' | 'tax' | 'available' | 'emis' | 'service' | 'dscr' | 'lossBrought' | 'lossSetOff' | 'taxable' | 'lossLapsed' | 'lossCarried' | 'drawings';
  total?: { text: string; n: number };
}
/**
 * The statement as chartered accountants lay it out: the years across, the working down. `total` when the average is
 * total A ÷ total B: a Total column of the years counted (`sub` says so when a year is not counted).
 */
export interface StatementView { years: string[]; counted: boolean[]; lines: Line[]; total?: { sub?: string }; /** How the holiday's unpaid interest is told (W.owed). */ owed?: Owed }
/** How the holiday's interest not paid as it falls is told: added to the loan, owed and paid in one sum, or both. */
export type Owed = 'added' | 'lump' | 'both';
/** From every loan's holiday (review of #327, point 2): a one-sum holiday is never said to be added to the loan. */
export function owedOf(s: State): Owed {
  const kinds = new Set([s.loan.holidayInterest, ...(s.newLoans ?? []).map((l) => l.holidayInterest), ...runningTermsOf(s).map((t) => t.holidayInterest)]);
  return kinds.has('lump') ? (kinds.has('added') ? 'both' : 'lump') : 'added';
}
export interface Preview {
  /** The start questions are answered, so the figures can be asked. */
  started: boolean;
  needs: string[];
  /** The assumptions the answer still rests on. */
  assumed: AssumedLine[];
  blocked?: string;
  statement?: StatementView;
  schedule?: ScheduleView;
  /** The holiday's interest added to the loan, followed to its repayment (DSCR8 B5, D-12 points 17 and 38): the holiday's
   * months, then a row a year: added, repaid (deducted for tax then, D-POL-29) and still owed at the year's end, each in
   * words with the engine's figure in `n` (`addedInterest`, engine/loan.ts). Only when the holiday's interest is added. */
  added?: { /** CAST3: owed through the holiday and paid in one sum at its end, never added to the loan. */ lump?: true; months: string; rows: { fy: string; added: string; released: string; owed: string; n: { added: number; released: number; owed: number } }[] };
  average?: string;
  lowest?: string;
  lowestYear?: string;
  notCounted?: string;
  /** A year makes a loss and the user chose to set none off (TAX1): the paper says so among the figures as entered (FLOW1). */
  lossesNo?: boolean;
  notes: string[];
  /** `missed`: how many of the targets fall short, for the plain head (OR3); `rows`, each target against its figure, for
   * the picture (`Pictures.tsx`), and `head`, the verdict's words before its colon. */
  verdict?: { meets: boolean; text: string; missed: number; head?: string; rows?: TargetRow[] };
  /** A scenario's own reading (SUBS4): the statement, only on the light path a scenario takes. */
  scenario?: Statement;
  /** Largest loan on these terms; `amount` when it differs from the one entered, to offer it; `most`, `asked` and
   * `limit` for the picture. */
  largest?: { text: string; amount?: number; most?: number; asked?: number; limit?: string };
  /** The fewest instalments that work; `instalments` when it differs from those entered, to offer it; `fewest`, `now`
   * and `per` (instalments a year) for the picture. */
  fewest?: { text: string; instalments?: number; fewest?: number; now?: number; per?: number; tenure?: number };
  /** The loan's years with interest only and no instalment, and that interest, to ask which year the figures start in. */
  leadingInterest?: { fy: string; amount: string }[];
  /** The years left out because the figures start later, in words. */
  beforeStart?: string;
  /** The instalment (the EMI, or the first instalment) and the interest over the whole loan, in words. */
  loanLine?: { instalment: string; totalInterest: string };
  /** A year that pays fewer instalments than a full year, named a part year (F-1 point 7): "part year, 7 of 12 instalments". */
  partYears?: Record<string, string>;
  /** Each year's DSCR against the target for the lowest year, while one is set. */
  marks?: { fy: string; dscr: string; n: number; meets: boolean; counted: boolean }[];
  /** DSCR as lenders test it, beside the borrower's: it never changes the verdict (D-UX-47). */
  lender?: LenderView;
  /** DSCR8 C3 (D-12 points 6, 25): the cash check in one line for page 1 of the paper and under the answer: its finding
   * when made (`short` when a year falls short), else that cash available is before working capital and capex, and what
   * the check needs (`W.cashLine`). Only with a statement. */
  cashLine?: { text: string; checked: boolean; short?: boolean };
  /** DSCR8 B1, C1: how far the answer stands from the benchmark, the same on page 1 of the paper and in both modes. */
  reach?: ReachView;
  /** The debt read whole (DESK-DSCR): the proposed loan alone beside every term loan, the average over full operating years, the profit's falls. */
  stack?: StackView;
  /** DSCR row B: the past years from the books, a statement of their own before the projected one; never in the verdict. */
  past?: PastView;
  /** The largest loan on the last audited years (PAPER1d, point 8), while it is asked for: never in the verdict. */
  sizing?: SizingView;
  /** The one largest loan the page shows (the owner, 22-11-2026): the lowest of the years ahead and, while sizing on the
   * audited years is asked for, the books and the security; each limit for the picture, the amount asked beside it. */
  one?: { amount: number; by: LimitBy; limits: { by: LimitBy; amount: number; text: string }[]; asked?: number };
}

/** The largest loan on the last audited years, in words: each year's cash, debt service and the loan it carries, the three
 * amounts and the lowest. `n` holds the engine's figures for the Excel copy. */
export interface SizingView {
  needs: string[]; blocked?: string; minimum: string;
  years?: { fy: string; cash: string; service: string; most: string; dscr: string }[];
  books?: string; security?: string; asked?: string; amount?: string; by?: SizingBy; ltv?: string;
  /** Each audited year's DSCR with this loan's EMI at the amount applied for, and whether it reaches the minimum. */
  atAsked?: { fy: string; dscr: string; meets: boolean; near?: boolean }[];
  n?: { books: number; security: number; asked?: number; amount: number; perRupee: number };
  line?: string;
}

/** The past years' own statement (DSCR row B): its average and lowest year, and one line saying which years are past. */
export interface PastView {
  years: string[];
  statement?: StatementView;
  /** Under a year's heading: its finance cost was not split, so all of it is taken as term-loan interest (`pastSplit`). */
  parts: Record<string, string>;
  average?: string; lowest?: string; lowestYear?: string; notCounted?: string; notes: string[]; blocked?: string;
  /** The years whose finance cost was not split, and how it is counted, in words for the page and the document. */
  split?: string;
  /** Which years are from the books and which projected, with the past years' average and lowest year. */
  line?: string;
  /** DSCR7, point 1 (D-POL-23): each past year as if the new loan had run, its fullest twelve months of instalments added
   * to debt service; absent while the loan's terms are not all known (`proFormaNeeds` says so). */
  proForma?: ProFormaView;
  proFormaNeeds?: string;
  /** Point 6: the running loans in the books against those entered for the years ahead (engine/past-size.ts reconcileRunning). */
  reconcile?: string;
}
export interface ProFormaView {
  /** The new loan's fullest twelve months, in words: interest, principal and the two added. */
  interest: string; principal: string; yearly: string;
  years: Record<string, { actual?: string; proForma: string; available: string; service: string; serviceWith: string; n: number; actualN?: number;
    /** The same in rupees, for the year-by-year bars, and whether the pro forma meets the lowest-year benchmark. */
    availableN: number; withN: number; meets?: boolean }>;
  average: string; lowest: string; lowestYear: string; averageActual?: string;
}

/** One target in the verdict's picture: its figure (`value`, `text`) against the level (`target`, `targetText`). */
/** `without`: the average without a last part year (D-POL-25); `ok` then holds only when both meet the benchmark. */
export interface TargetRow { id: 'minimum' | 'average'; fy?: string; value: number; text: string; target: number; targetText: string; ok: boolean; near?: boolean; without?: { fy: string; value: number; text: string } }

/** A DSCR line beside the borrower's: average and lowest year, `below` under 1.00 (the cash does not cover the debt service). */
/** ISCR: the lowest year and the average in words, each year's cash before interest, interest and cover, and the engine's
 * figures in `n` (for the Excel copy). `whole`: an EMI typed as one sum counted whole as interest. */
export interface IscrView {
  label: string; average: string; lowest: string; lowestYear: string; whole: boolean;
  years: { fy: string; cash: string; interest: string; iscr: string }[];
  n: Iscr;
}
/** `cast`: the statement's figures, exact and as printed; the cover's amounts then print as the statement's do (UX-77.4c). */
export const iscrView = (x: Iscr, cast?: { exact: DscrFigures; printed: DscrFigures }): IscrView => iscrSaid(x, cast ? castIscr(x.years, cast.exact, cast.printed) : x.years);
const iscrSaid = (x: Iscr, said: { cash: number; interest: number }[]): IscrView => ({
  label: LENDER.iscr.label, average: ratioText(x.average), lowest: ratioText(x.minimum.iscr), lowestYear: x.minimum.fy, whole: x.whole,
  years: x.years.map((y, i) => ({ fy: y.fy, cash: rs(said[i].cash), interest: rs(said[i].interest), iscr: ratioText(y.iscr) })), n: x,
});
export interface LenderLine {
  label: string; average: string; lowest: string; lowestYear: string; below: boolean; meets?: boolean; low: number;
  /** With a target: the lowest year against its own line, for its figure and bar (O20's review of d7c1cd9). */
  lowMeets?: boolean;
  /** With a target, when the average without the new loans' last part year is the lower: that average, which the line is
   * judged on (D-POL-25; O21's review of 3765fd9), and the year left out. */
  without?: { fy: string; average: string };
  /** The engine's figures behind the words, for the Excel copy. */
  n: { average: number; lowest: number; without?: number };
}
/**
 * How far from the benchmark (DSCR8 B1, C1; D-12 points 3, 4, 5, 35): the loan drawn against the principal repaid when
 * the holiday's interest is added to it; the lowest year's headroom in rupees against the benchmark for any one year,
 * and how far the profit, the rate and the tax rate may move before it is reached; the average with and without the part
 * years. Every figure the engine's (`amortization`, `breakPoints`, the statement's `without`s); `n` holds them exact.
 */
export interface ReachView {
  loan?: { drawn: string; added: string; repay: string; effective: string; n: { drawn: number; added: number; repay: number; effective: number } };
  breaks?: {
    fy: string; dscr: string; bench: string; headroom: string; short: boolean;
    pbdit?: { by: string; pct?: string; way: 'fall' | 'rise' }; rate?: { points: string } | { beyond: string }; tax?: { pct: string; fy: string };
    depreciation?: { nil: string; fy: string } | { by: string; pct: string; fy: string; varies: boolean };
    n: { dscr: number; bench: number; headroom: number; pbdit?: number; pbditPct?: number; rate?: number; tax?: number; depreciation?: number; depreciationPct?: number; depreciationNil?: number };
  };
  /** ANSWER2b: the room in the whole answer, every benchmark set at once (`answerBreaks`): how far every year's profit may
   *  fall together, and the rate rise, before the answer turns; `gives`, the test that gives way first, in words. */
  answer?: { pbdit?: { pct: string; gives: string }; rate?: { points: string; gives: string } | { beyond: string }; n: { pbditPct?: number; rate?: number } };
  /** The average with every year counted first, then without the last part year, the first, and both (when each exists). */
  averages: { id: 'all' | 'last'; fy?: string; value: string; n: number }[];
}
/** A year of the cash check in words, with the engine's figures in `n` (the cover absent where there is no debt service). */
export interface CashRowView {
  fy: string; available: string; wc: string; capex: string; service: string; left: string; cover: string; short: boolean;
  n: { available: number; wc: number; capex: number; service: number; left: number; cover?: number };
}
/** A line of the last audited year beside the first year of figures; `n` and `nNext` the engine's figures (a margin in per cent). */
export interface AuditedRowView { id: string; label: string; audited: string; next?: string; n: number; nNext?: number }
/** A year of the DSCR with promoters' loans repaid: words, and the engine's figures in `n`. */
export interface PromoterYearView { fy: string; counted: boolean; available: string; repaid: string; service: string; dscr: string; n: { available: number; repaid: number; service: number; dscr?: number } }
export interface LenderView {
  /** The two stress lines, or what they need (`ask` when only sales are missing). */
  stress: LenderLine[]; ask?: string; needs: string[];
  /** FLOW1: when a stress leaves less than the floor, why, in one line from the engine's shares of sales (`stressRoom`). */
  room?: string;
  notStressed?: string;
  /** Promoters' loans: the assumption while none is repaid, else the DSCR with the repayment counted. */
  promoters: { assumed: string } | { line: LenderLine; years: PromoterYearView[] };
  /** Shown once any of its figures is typed. */
  cash?: { rows: CashRowView[]; text: string } | { needs: string[] };
  audited?: { fy: string; nextFy?: string; rows: AuditedRowView[]; flags: string[] } | { needs: string[] };
  blocked?: string;
  /** Working capital worked from the last balance sheet, read back in words (DSCR row C, point 7). */
  wcWorked?: string;
  /** DSCR8 B7: the new loans' rate raised (`lender.rate.points`), and the DSCR over all borrowings when working-capital
   * interest is typed; each beside the stresses, none changes the verdict. */
  rate: LenderLine[];
  all?: LenderLine;
  /** ISCR (Rahul, 14-12-2026): the interest service cover, a figure without a verdict (lenders set their own level). */
  iscr?: IscrView;
  /** The figures as they stand, read as every test is (O21's walk of 3765fd9, W1): judged by D-POL-25, the miss said. */
  own?: LenderLine;
}

const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** When the loan's instalments fall, read back in words so the moratorium can be checked. */
export function loanRead(y: Years): string {
  const l = y.loanSpan;
  if (!y.firstInstalment || !y.lastInstalment || !l?.length) return '';
  const span = l.length > 1 ? `${l[0]} to ${l[l.length - 1]}` : l[0];
  return y.firstInstalment === y.lastInstalment
    ? `One instalment, at the end of ${monthText(y.firstInstalment)}. The loan runs over ${span}.`
    : `First instalment at the end of ${monthText(y.firstInstalment)}, the last at the end of ${monthText(y.lastInstalment)}. The loan runs over ${span}.`;
}

/** A target as typed: 1.5 → 1.50, 1.255 stays 1.255. */
export const targetText = (t: number) => (Math.abs(t * 100 - Math.round(t * 100)) < 1e-9 ? t.toFixed(2) : String(t));

/** A DSCR to two decimals, or four where two would put it on the wrong side of the target (1.4996 against 1.50). */
export function ratioText(x: number, target?: number): string {
  const two = x.toFixed(2), sided = (edge: number) => x < edge !== Number(two) < edge;
  // the printed figure keeps its side of the benchmark and of the near edge (D-POL-66): 1.1874 never prints 1.19
  return groupRatio(target !== undefined && Number.isFinite(target) && (sided(target) || sided(target * (1 - NEAR_PCT / 100))) ? x.toFixed(4) : two);
}

/**
 * Engine needs like "Depreciation for 2026-27", grouped: "Depreciation for 2026-27 and 2027-28", or "for every year".
 * Figures follow the order of the rows (`labels`); anything else keeps its place ahead of them.
 */
export function groupNeeds(needs: string[], years: string[], labels: string[] = []): string[] {
  const groups = new Map<string, { head: string; tail: string; fys: string[] }>(), order: string[] = [];
  for (const n of needs) {
    const m = /^(.*) for (\d{4}-\d{2})(.*)$/.exec(n), key = m ? `${m[1]}\u0000${m[3]}` : n;
    if (!groups.has(key)) { groups.set(key, { head: m ? m[1] : n, tail: m ? m[3] : '', fys: [] }); order.push(key); }
    if (m) groups.get(key)!.fys.push(m[2]);
  }
  order.sort((a, b) => labels.indexOf(groups.get(a)!.head) - labels.indexOf(groups.get(b)!.head));
  return order.map((k) => {
    const g = groups.get(k)!;
    if (!g.fys.length) return g.head;
    return `${g.head} for ${years.length > 1 && g.fys.length === years.length ? 'every year' : andList(g.fys)}${g.tail}`;
  });
}

const limitedBy = (l: Limit) =>
  l.kind === 'minimum' ? 'the lowest year' : l.kind === 'average' ? (l.part ? N.tiles.without('the average', l.part) : 'the average') : `cash available in ${l.fy}`;

/** Whether the statement meets the benchmark and, if not, what falls short: the lowest year, the average, or both. */
function verdictOf(st: Statement, t: Target): Preview['verdict'] {
  if (!st.minimum || st.average === undefined) return undefined; // no year counts; the engine's note says why
  const dry = shortfall(st, {});
  if (dry) return { meets: false, missed: 1, text: `${verdictWords('benchmark', 1, 1)}: ${limitText(dry)}.` };
  const parts: { ok: boolean; text: string; row: TargetRow }[] = [];
  if (t.minimum !== undefined) {
    const ok = !shortfall(st, { minimum: t.minimum }), text = ratioText(st.minimum.dscr, t.minimum);
    parts.push({ ok, text: `${ok ? 'the lowest year' : `the lowest year, ${st.minimum.fy},`} ${text} ${st.minimum.dscr >= t.minimum ? '≥' : '<'} ${targetText(t.minimum)}`,
      row: { id: 'minimum', fy: st.minimum.fy, value: st.minimum.dscr, text, target: t.minimum, targetText: targetText(t.minimum), ok, ...(!ok && isNear(st.minimum.dscr, t.minimum, 'least') ? { near: true } : {}) } });
  }
  if (t.average !== undefined) {
    const ok = !shortfall(st, { average: t.average }), text = ratioText(st.average, t.average), w = st.without;
    const without = w ? { fy: w.fy, value: w.average, text: ratioText(w.average, t.average) } : undefined;
    parts.push({ ok, text: `the average ${text} ${(st.average ?? 0) >= t.average ? '≥' : '<'} ${targetText(t.average)}${without ? `, ${(st.average ?? 0) >= t.average && w!.average < t.average ? 'but' : 'and'} ${N.tiles.without(without.text, without.fy)}` : ''}`,
      row: { id: 'average', value: st.average, text, target: t.average, targetText: targetText(t.average), ok, ...(!ok && isNear(Math.min(st.average, w?.average ?? Infinity), t.average, 'least') ? { near: true } : {}), ...(without ? { without } : {}) } });
  }
  const short = parts.filter((p) => !p.ok), rows = parts.map((p) => p.row);
  const head = verdictWords('benchmark', parts.length, short.length);
  return short.length
    ? { meets: false, missed: short.length, head, rows, text: `${head}: ${short.map((p) => p.text).join('; ')}.` }
    : { meets: true, missed: 0, head, rows, text: `${head}: ${parts.map((p) => p.text).join('; ')}.` };
}

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * The loss lines beside the tax (TAX1, D-POL-28), from the engine's set-off: brought forward, set off against this
 * year's profit, the profit taxed, any lapsed past its eight years, and carried forward. Memo lines: the sum runs from
 * profit before tax to profit after tax as before; these say why the tax is on less. None when no year has a loss.
 */
export function lossLines(losses?: SetOffYear[], shown?: SetOffYear[]): Line[] {
  if (!losses) return [];
  const of = (k: 'brought' | 'setOff' | 'taxable' | 'lapsed' | 'carried') => ({ values: (shown ?? losses).map((y) => inr(y[k])), n: losses.map((y) => y[k]) });
  return [
    { label: LOSS_LINES.brought, ...of('brought'), kind: 'memo', id: 'lossBrought' },
    { label: LOSS_LINES.setOff, ...of('setOff'), kind: 'memo', id: 'lossSetOff' },
    { label: LOSS_LINES.taxable, ...of('taxable'), kind: 'memo', id: 'taxable' },
    ...(losses.some((y) => y.lapsed > 0) ? [{ label: LOSS_LINES.lapsed, ...of('lapsed'), kind: 'memo', id: 'lossLapsed' } as Line] : []),
    { label: LOSS_LINES.carried, ...of('carried'), kind: 'memo', id: 'lossCarried' },
  ];
}

/**
 * The statement's lines, from the engine's figures: the profit build-up when the page works it out, then A, B, DSCR. With
 * the average by totals, each line carries its total over the years counted, and the DSCR line the average.
 */
/** Each year's term-loan debt service taken apart (DSCR row A): new term loans and loans already running. */
interface SplitView { years: DebtSplit[]; total?: Omit<DebtSplit, 'fy'>; several: boolean }

function statementView(st: Statement, t: Target, def: Definition, parts: YearFigures[], profit?: ProfitYear[], profitTotal?: ProfitTotals, split?: SplitView, losses?: SetOffYear[], owed: Owed = 'added', shown?: DscrFigures): StatementView {
  const ow = W.owed[owed];
  const sums = def.average === 'totals' && st.total && st.average !== undefined ? st.total : undefined;
  // CAST2: the words are the cast's whole rupees, each total the sum of the printed lines; `n` stays the engine's exact figure.
  const sum = (n?: number, printed?: number) => (sums && n !== undefined ? { total: { text: inr(printed ?? n), n } } : {});
  const amounts = (n: (number | undefined)[], total?: number, printed?: (number | undefined)[], printedTotal?: number) =>
    ({ values: (printed ?? n).map((x) => inr(x)), n, ...sum(total, printedTotal) });
  // Existing EMIs, interest added to a loan and the new asset's income are lines only where they are not nil in every year.
  const some = (c: Component) => parts.some((y) => (y[c] ?? 0) !== 0), lines: Line[] = [];
  // DRAW2: a proprietor's drawings, the last line of the cash available, said as taken off (the engine holds them negative).
  const available = [...componentsOf(def).available, ...(profit ? PLAN_AVAILABLE.filter(some) : []), ...(profit && some(DRAWINGS) ? [DRAWINGS] : [])];
  const service = [...componentsOf(def).service, ...(profit ? PLAN_SERVICE.filter(some) : [])];
  // From the loan terms, the term loans are named: the new term loan(s), and loans already running only where they have
  // interest or instalments in some year (point 2).
  const newName = split?.several ? 'the new term loans' : 'the new term loan';
  const running = !!split && (split.years.some((y) => y.interestRunning !== 0 || y.principalRunning !== 0) || !!profit?.some((y) => y.interestRunning !== 0));
  const sp = (k: Exclude<keyof DebtSplit, 'fy'>) => amounts((split as SplitView).years.map((y) => y[k]), split?.total?.[k], shown?.split?.map((y) => y[k]), shown?.splitTotal?.[k]);
  const termLines = (c: Component, add: string): Line[] => {
    if (!split || (c !== 'interestTL' && c !== 'principalTL')) return [];
    const [n, r] = c === 'interestTL' ? ['interestNew', 'interestRunning'] as const : ['principalNew', 'principalRunning'] as const;
    const name = (who: string) => (c === 'interestTL' ? `${add}interest on ${who}` : `${add}instalments on ${who} (principal)`);
    const cap = (x: string) => (add ? x : x.charAt(0).toUpperCase() + x.slice(1));
    return [{ label: cap(name(newName)), ...sp(n) }, ...(running ? [{ label: cap(name('existing loans')), ...sp(r) }] : [])];
  };
  if (profit) {
    const pc = (k: Exclude<keyof ProfitYear, 'fy'>) => amounts(profit.map((y) => y[k]), profitTotal?.[k], shown?.profit?.map((y) => y[k]), shown?.profitTotal?.[k]);
    lines.push(
      { label: 'Profit', values: [], kind: 'head' },
      { label: PROJECTION_LABELS.pbdit, ...pc('pbdit'), id: 'pbdit' },
      ...(profit.some((y) => y.assetIncome !== 0) ? [{ label: 'Add: extra income from the new asset', ...pc('assetIncome'), id: 'asset' } as Line] : []),
      { label: 'Less: depreciation', ...pc('depreciation') },
      { label: 'Less: other non-cash charges', ...pc('nonCash') },
      ...(split ? [{ label: `Less: interest on ${newName}`, ...pc('interestNew') }, ...(running ? [{ label: 'Less: interest on existing loans', ...pc('interestRunning') }] : [])]
        : [{ label: 'Less: interest on term loans', ...pc('interestTL') }]),
      { label: 'Less: interest on working capital', ...pc('interestOther') },
      { label: 'Profit before tax', ...pc('pbt'), kind: 'total', id: 'pbt' },
      // Interest added to a loan is not deducted for tax until the instalments repay it (D-POL-29).
      // And a firm's partners paid above the year's limits are added back for the tax (T13, LAW1b).
      // A loan buying an asset first used after its holiday (DSCR8c, A7): that interest goes to the asset, claimed only
      // through its depreciation (s.36(1)(iii) proviso, 1961 Act), so the interest paid is added back and the depreciation taken.
      // And the tax's own depreciation where the engine works it apart from the books' (SIM1p; READ, 05-12-2026).
      ...(profit.some((y) => y.interestAdded !== 0 || y.released !== 0 || (y.partnersAdded ?? 0) !== 0 || (y.duesAdded ?? 0) !== 0 || y.beforeUse !== undefined || y.taxDepreciation !== undefined) ? [
        ...(profit.some((y) => y.interestAdded !== 0 || y.released !== 0) ? [
          { label: ow.add, ...pc('interestAdded') },
          { label: ow.less, ...pc('released') }] : []),
        ...(profit.some((y) => (y.duesAdded ?? 0) !== 0) ? [{ label: `Add: ${SHARED.duesLine.charAt(0).toLowerCase()}${SHARED.duesLine.slice(1)}`, ...pc('duesAdded') }] : []),
        ...(profit.some((y) => (y.partnersAdded ?? 0) !== 0) ? [{ label: `Add: ${SHARED.partnersLine.charAt(0).toLowerCase()}${SHARED.partnersLine.slice(1)}`, ...pc('partnersAdded') }] : []),
        ...(profit.some((y) => y.beforeUse !== undefined) ? [
          { label: 'Add: moratorium interest paid, part of the new asset’s cost', ...pc('beforeUse') },
          { label: 'Less: tax depreciation on that interest', ...pc('beforeUseDepreciation') }] : []),
        ...(profit.some((y) => y.taxDepreciation !== undefined) ? [
          { label: 'Add: depreciation in the books', ...pc('depreciation') },
          { label: 'Less: depreciation the tax allows', ...pc('taxDepreciation') }] : []),
        { label: 'Profit for tax', ...pc('taxProfit'), kind: 'total', id: 'taxProfit' } as Line,
      ] : []),
      ...lossLines(losses, shown?.losses),
      { label: 'Less: tax', ...pc('tax'), id: 'tax' },
      { label: 'Profit after tax', ...pc('pat'), kind: 'total' },
    );
  }
  const shownSums = shown?.statement.total;
  const figure = (c: Component) => amounts(parts.map((y) => y[c]), sums?.figures[c], shown?.years.map((y) => y[c]), shownSums?.figures[c]);
  const taken = (n?: number) => (n === undefined ? undefined : -n);
  lines.push({ label: 'Cash available for debt service', values: [], kind: 'head' });
  available.forEach((c, i) => lines.push(...(c === DRAWINGS
    // Its own label already says "Less", its figures as taken off, so the sum and the bridge read it as a bite.
    ? [{ label: COMPONENTS[c], ...amounts(parts.map((y) => taken(y[c])), taken(sums?.figures[c]), shown?.years.map((y) => taken(y[c])), taken(shownSums?.figures[c])), id: 'drawings' as const }]
    : i && termLines(c, 'Add: ').length ? termLines(c, 'Add: ') : [{ label: (x => (i ? `Add: ${lower(x)}` : x))(c === 'interestAdded' ? ow.part : COMPONENTS[c]), ...figure(c), ...(c === 'interestAdded' ? { id: 'added' as const } : {}) }])));
  lines.push(
    { label: 'Cash available (A)', ...amounts(st.rows.map((r) => r.available), sums?.available, shown?.statement.rows.map((r) => r.available), shownSums?.available), kind: 'total', id: 'available' },
    { label: 'Debt service', values: [], kind: 'head' },
    ...service.flatMap((c): Line[] => (termLines(c, '').length ? termLines(c, '')
      : [{ label: c === 'existingEmis' && profit ? 'EMIs on existing loans (interest and principal)' : COMPONENTS[c], ...figure(c), ...(c === 'existingEmis' ? { id: 'emis' as const } : {}) }])),
    { label: 'Debt service (B)', ...amounts(st.rows.map((r) => r.service), sums?.service, shown?.statement.rows.map((r) => r.service), shownSums?.service), kind: 'total', id: 'service' },
    {
      label: 'DSCR (A ÷ B)', values: st.rows.map((r) => (r.dscr === undefined ? '—' : ratioText(r.dscr, r.counted ? t.minimum : undefined))), n: st.rows.map((r) => r.dscr),
      kind: 'ratio', id: 'dscr', ...(sums ? { total: { text: ratioText(st.average as number, t.average), n: st.average as number } } : {}),
    },
  );
  return {
    years: st.rows.map((r) => r.fy), counted: st.rows.map((r) => r.counted), lines,
    ...(sums ? { total: st.rows.every((r) => r.counted) ? {} : { sub: 'years counted' } } : {}),
  };
}

const span = (xs: string[]) => (xs.length > 1 ? `${xs[0]} to ${xs[xs.length - 1]}` : xs[0] ?? '');

/** The largest loan on the last audited years (point 8): the lowest of the books', the security's and the amount applied
 * for, worked by engine/past-size.ts. Its own missing facts are listed with the page's; the past years' own come from `pastInto`. */
function sizingInto(p: Preview, s: State, def: Definition, projected: string[]) {
  const t = s.sizing as SizingText, years = pastYearsOf(s.past?.count ?? 0, projected[0], s.latestFy);
  const { amount, alongside: _, ...terms } = loanInput(s);
  const r = pastSizing({
    past: pastInput(s.past ?? NO_PAST, years, def.leases === 'yes'), def, terms, value: amountOf(t.value), ltvPct: numberOf(t.ltvPct),
    ...(amount !== undefined && Number.isFinite(amount) ? { asked: amount } : {}), before: projected[0],
  });
  const v: SizingView = { needs: [], minimum: PAST_SIZING.minimum.toFixed(2) };
  p.sizing = v;
  if ('needs' in r) {
    const own = [SIZING_LABELS.value, SIZING_LABELS.ltvPct, SIZING_AUDITED];
    v.needs = r.needs.filter((n) => own.some((o) => n.startsWith(o)));
    p.needs.push(...v.needs.map((n) => `Maximum eligible loan on the books: ${lower(n)}`));
    return;
  }
  if ('blocked' in r) { v.blocked = r.blocked; return; }
  const ltv = numberOf(t.ltvPct) as number;
  Object.assign(v, {
    years: r.years.map((y, i) => ({ fy: y.fy, cash: rs(y.available), service: rs(y.service), most: rs(y.most), dscr: r.dscrAt[i].dscr.toFixed(2) })),
    books: rs(r.books), security: rs(r.security), ...(r.asked !== undefined ? { asked: rs(r.asked) } : {}), amount: rs(r.amount), by: r.by,
    ltv: `${ltv}%`,
    ...(r.dscrAsked ? { atAsked: r.dscrAsked.map((d) => ({ fy: d.fy, dscr: d.dscr.toFixed(2), meets: d.dscr >= r.minimum - 1e-9, ...(isNear(d.dscr, r.minimum, 'least') ? { near: true } : {}) })) } : {}), n: { books: r.books, security: r.security, ...(r.asked !== undefined ? { asked: r.asked } : {}), amount: r.amount, perRupee: r.perRupee },
    line: `Maximum eligible loan on the last audited years = lowest of (${rs(r.books)} that keeps each of ${span(r.years.map((y) => y.fy))} at a DSCR of `
      + `${v.minimum} or more with this loan's instalments in it, ${rs(r.security)} on the security at ${ltv}% of its value`
      + `${r.asked !== undefined ? `, ${rs(r.asked)} applied for` : ''}) = ${rs(r.amount)}.`,
  });
}

/**
 * DSCR row B: the past years' statement, from the books alone, before the projected one. It has its own average and
 * lowest year; the verdict, the largest loan and the shortest repayment read only the projected years.
 */
function pastInto(p: Preview, s: State, def: Definition, t: Target, projected: string[], ahead?: DebtSplit) {
  const years = pastYearsOf(s.past?.count ?? 0, projected[0], s.latestFy);
  if (!years.length) return;
  const r = pastStatement(pastInput(s.past as PastText, years, def.leases === 'yes'), def, projected[0]);
  const v: PastView = { years, parts: {}, notes: [] };
  p.past = v;
  if ('needs' in r) { p.needs.push(...groupNeeds(r.needs, [], Object.values(PAST_LABELS)).map((n) => `From the books: ${lower(n)}`)); return; }
  if ('blocked' in r) { v.blocked = r.blocked; return; }
  const assumed = r.profit.filter((x) => x.splitAssumed).map((x) => x.fy);
  for (const fy of assumed) v.parts[fy] = 'finance cost not split';
  if (assumed.length) {
    v.split = `The accounts do not split the finance cost for ${andList(assumed)}: all of it is counted as interest on term loans, added back and in the debt service.`;
    const a = ASSUMPTION.pastSplit;
    p.assumed.push({ id: a.id, what: a.what, shown: `${a.shown}: ${andList(assumed)}`, brief: `${a.brief ?? a.shown}: ${andList(assumed)}`, why: a.why, reason: a.reason, ...(a.paper ? { paper: a.paper } : {}), where: `fld-past-interestTL-${years.indexOf(assumed[0])}` });
  }
  const profit: ProfitYear[] = r.profit.map((x) => ({
    fy: x.fy, pbdit: x.pbdit, assetIncome: 0, depreciation: x.depreciation, nonCash: x.nonCash, interestTL: x.interestTL, interestNew: 0,
    interestRunning: 0, interestOther: x.interestOther, pbt: x.pbt, interestAdded: 0, released: 0, taxProfit: x.pbt, tax: x.tax, pat: x.pat,
  }));
  const st = r.statement, view = statementView(st, t, def, r.years, profit, undefined, undefined, undefined, 'added', castStatement({ statement: st, years: r.years, profit }, def));
  // In the books the rest of the finance cost is any other interest, not only on working capital.
  v.statement = { ...view, lines: view.lines.map((l) => (l.label === 'Less: interest on working capital' ? { ...l, label: 'Less: other interest' } : l)) };
  const skipped = st.rows.filter((x) => !x.counted).map((x) => x.fy);
  if (skipped.length && skipped.length < st.rows.length)
    v.notCounted = `Not counted: ${andList(skipped)} (${def.years === 'repayment' ? 'no term-loan instalment' : 'no interest or instalments due'}).`;
  // The line below already says that no year counts; the engine's note of the same is not said twice (UX-77.4b).
  v.notes = st.average !== undefined && st.minimum ? st.notes : st.notes.filter((n) => !n.startsWith('No year has '));
  // Point 6: the running loans, past and ahead, each in its own years; said when the books show term-loan service.
  const latest = r.years.find((x) => x.fy === s.latestFy) ?? r.years[r.years.length - 1];
  const rc = ahead && latest ? reconcileRunning({ fy: latest.fy, interestTL: latest.interestTL ?? 0, principalTL: latest.principalTL ?? 0 }, ahead) : undefined;
  if (rc) v.reconcile = rc.reading === 'none'
    ? `Your books for FY ${rc.fy} show ${rs(rc.books)} paid on term loans (interest ${rs(rc.booksInterest)}, principal ${rs(rc.booksPrincipal)}). No existing loan is entered, so the years ahead count none of it. If any of those loans are still being repaid, add them as existing loans.`
    : `Running loans, counted once: FY ${rc.fy} counts them as the books show them, ${rs(rc.books)}; from FY ${rc.aheadFy} they are counted from the terms given, ${rs(rc.ahead)} that year. The pro forma adds only the new loan.`;
  const head = `From the books, ${span(years)}`, tail = projected.length ? `The other figures are for the projected years, ${span(projected)}.` : '';
  if (st.average !== undefined && st.minimum) {
    v.average = ratioText(st.average, t.average);
    v.lowest = ratioText(st.minimum.dscr, t.minimum);
    v.lowestYear = st.minimum.fy;
    v.line = `${head}: average ${v.average}, lowest ${v.lowest} in ${v.lowestYear}. ${tail}`.trim();
  } else v.line = `${head}: no year counts${def.years === 'repayment' ? ' (no term-loan instalment)' : ''}. ${tail}`.trim();
  // Point 1: the same years again as if the new loan had run (pro forma); running loans only as the books hold them.
  const pf = proFormaPast(pastInput(s.past as PastText, years, def.leases === 'yes'), def, loanInput(s) as LoanTerms, projected[0]);
  if ('needs' in pf) { v.proFormaNeeds = 'The pro forma DSCR waits for the new loan\'s terms.'; return; }
  if ('blocked' in pf) { v.proFormaNeeds = pf.blocked; return; }
  v.proForma = {
    interest: inr(pf.interest), principal: inr(pf.principal), yearly: inr(pf.yearly),
    years: Object.fromEntries(pf.years.map((y) => [y.fy, {
      ...(y.actual !== undefined ? { actual: ratioText(y.actual, t.minimum), actualN: y.actual } : {}), proForma: ratioText(y.proForma, t.minimum), n: y.proForma,
      available: inr(y.available), service: inr(y.service), serviceWith: inr(y.withLoan), availableN: y.available, withN: y.withLoan,
      ...(t.minimum !== undefined ? { meets: y.proForma >= t.minimum } : {}),
    }])),
    average: ratioText(pf.average.proForma, t.average), lowest: ratioText(pf.lowest.proForma.dscr, t.minimum), lowestYear: pf.lowest.proForma.fy,
    ...(pf.average.actual !== undefined ? { averageActual: ratioText(pf.average.actual, t.average) } : {}),
  };
}

function fillStatement(p: Preview, st: Statement, t: Target, def: Definition, parts: YearFigures[], profit?: ProfitYear[], profitTotal?: ProfitTotals, split?: SplitView, losses?: SetOffYear[], owed: Owed = 'added', schedule?: { exact: YearDebt[]; printed: YearDebt[] }) {
  const exact: DscrFigures = { statement: st, years: parts, profit, profitTotal, split: split?.years, splitTotal: split?.total, losses };
  const shown = castStatement(exact, def, schedule);
  p.statement = { ...statementView(st, t, def, parts, profit, profitTotal, split, losses, owed, shown), ...(owed !== 'added' ? { owed } : {}) };
  if (t.minimum !== undefined) p.marks = st.rows.filter((r) => r.dscr !== undefined)
    .map((r) => ({ fy: r.fy, dscr: ratioText(r.dscr as number, t.minimum), n: r.dscr as number, meets: (r.dscr as number) >= (t.minimum as number), counted: r.counted }));
  const skipped = st.rows.filter((r) => !r.counted).map((r) => r.fy);
  if (skipped.length && st.rows.length > skipped.length)
    p.notCounted = `Not counted: ${andList(skipped)} (${def.years === 'repayment' ? 'no term-loan instalment' : 'no interest or instalments due'}).`;
  if (st.average !== undefined && st.minimum) {
    p.average = ratioText(st.average, t.average);
    p.lowest = ratioText(st.minimum.dscr, t.minimum);
    p.lowestYear = st.minimum.fy;
  }
  p.notes = st.notes;
  return { exact, printed: shown };
}

const rupees = (n: number) => rs(n, Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2);

export function preview(state: State, opt: { profitPct?: number; light?: boolean } = {}): Preview {
  // FLOW1: what the early choices rule out is neither counted nor printed (site/src/dscr/choices.ts).
  const s = fitted(state);
  const p: Preview = { started: false, needs: startNeeds(s), assumed: [], notes: [] };
  const def = definitionOf(s);
  if (p.needs.length || !complete(def)) return p;
  p.started = true;
  const rows = rowsOf(s), y = yearsOf(s), target = targetOf(s), tNeeds = targetNeeds(target), labels = rows.map((x) => x.label);
  p.assumed = assumedIn(s, y);
  // Rows are asked only once there are years to ask them for.
  const vals = rows.map((r) => (y.years.length ? rowValues(s, r, y.years) : { values: [], needs: [] } as RowValues));
  const figures = (i: number) => Object.fromEntries(rows.map((r, k) => [r.key, vals[k].values[i]]));
  p.blocked = vals.find((v) => v.blocked)?.blocked;
  /** The engine's needs with each row's own: a row worked out from one or two answers names what is missing once. */
  const merged = (engine: string[]) => {
    const ruled = rows.filter((_, k) => vals[k].needs.length).map((r) => r.label);
    const lines = groupNeeds(engine.filter((n) => !ruled.some((l) => n.startsWith(`${l} for `))), y.years, labels);
    const rowOf = (line: string) => labels.find((l) => line.startsWith(`${l} for `));
    // Rows answered together ask once ("Loans already running: none, or how much").
    return [...new Set([...lines.filter((l) => !rowOf(l)), ...rows.flatMap((r, k) => (vals[k].needs.length ? vals[k].needs : lines.filter((l) => rowOf(l) === r.label)))])];
  };

  if (s.source === 'own') {
    if (y.needs.length) { p.needs.push(...y.needs, ...tNeeds); return p; }
    const own = y.years.map((fy, i) => ({ fy, ...figures(i) }) as YearFigures), r = dscrStatement(own, def);
    if ('needs' in r) p.needs.push(...merged(r.needs));
    else if ('blocked' in r) p.blocked ??= r.blocked;
    else {
      fillStatement(p, r, target, def, own);
      if (!tNeeds.length) p.verdict = verdictOf(r, target);
    }
    p.needs.push(...tNeeds);
    return p;
  }

  const loan = loanInput(s);
  // The repayment schedule needs only the loan terms, so it is shown before the projections are in.
  const am = amortization(loan), printed = 'months' in am ? castSchedule(am.years) : undefined;
  if ('months' in am) {
    const step = loan.style === 'stepped' ? stepOf(loan as LoanTerms) : 0;
    p.schedule = scheduleView(am, s.loan.repayment, step, (loan as LoanTerms).moratoriumMonths, (loan as LoanTerms).holidayInterest === 'lump', printed);
    // Only interest truly added to the loan: a holiday paid in one sum at its end (`lump`) marks each month's interest as
    // owed, but the loan stays as drawn and the whole sum is paid before any instalment, as chapter 1 says (review of #327).
    // CAST3: paid in one sum, the interest owed still sits in each year end's balance until that sum is paid, so the paper
    // gives it its own table too, in its own words (owed and paid, never added), or a lender's pencil cannot reach the balance.
    const how = (loan as LoanTerms).holidayInterest, unpaid = how === 'added' || how === 'lump';
    const owed = unpaid ? addedInterest(am.years) : [], owedShown = unpaid ? addedInterest(printed ?? am.years) : [], holiday = am.months.filter((m) => (m.added ?? 0) > 0);
    if (owed.length && holiday.length) p.added = {
      ...(how === 'lump' ? { lump: true as const } : {}),
      months: `${monthShort(holiday[0].month)} to ${monthShort(holiday[holiday.length - 1].month)}`,
      rows: owed.map((y, i) => { const w = owedShown[i]?.fy === y.fy ? owedShown[i] : y; return { fy: y.fy, added: inr(w.added), released: inr(w.released), owed: inr(w.owed), n: { added: y.added, released: y.released, owed: y.owed } }; }),
    };
    const first = am.months.find((m) => m.instalment), perYear = loan.frequency === 'quarterly' ? 4 : 12;
    p.loanLine = {
      instalment: loan.style === 'emi' ? `EMI ${rs(am.level)} per month` : loan.style === 'stepped' ? `${rs(am.level)} per month in the first year, rising ${stepWords(step)} per year` : `First instalment ${rs(first?.paid ?? 0)}, then less as the balance falls`,
      totalInterest: rs(am.totalInterest),
    };
    const count = new Map<string, number>();
    for (const m of am.months) if (m.instalment) count.set(m.fy, (count.get(m.fy) ?? 0) + 1);
    p.partYears = Object.fromEntries([...count].filter(([, n]) => n < perYear).map(([fy, n]) => [fy, `part year, ${n} of ${perYear} instalments`]));
  }
  else if ('blocked' in am) p.blocked = am.blocked;
  if ('months' in am && y.leading.length)
    p.leadingInterest = (printed ?? am.years).filter((d) => y.leading.includes(d.fy)).map((d) => ({ fy: d.fy, amount: rs(d.interest) }));
  // By who the borrower is, the tax is worked out for that borrower in place of a rate.
  const tax = rows.find((r) => r.key === 'taxPct'), taxBy = tax && modeOf(s, tax) === 'borrower' ? taxByOf(s) : undefined;
  // Losses carried in (TAX1) ride on the first year, as the engine reads them (lossesBeforeOf).
  const before = lossesBeforeIn(s), partners = partnersOfState(s, taxBy), other = nonBusinessOf(s.losses), dues = duesIn(s.dues);
  // A scenario's profit lever (SUBS4) moves every year's profit before interest, depreciation and tax; the rest is worked again.
  const proj = profitMoved(y.years.map((fy, i) => ({ fy, ...figures(i), ...(taxBy ? { taxBy } : taxAssumedIn(s) ? { taxAssumed: true } : {}), ...(partners ? { partners } : {}), ...(dues ? { dues } : {}), ...drawingsIn(s), ...(i === 0 && before ? { lossesBefore: before } : {}),
    ...(other !== undefined ? { nonBusiness: other } : {}) }) as ProjectionYear), opt.profitPct ?? 0);
  const r = planStatement(proj, loan, def, y.start), pageNeeds = [...runningPageNeeds(s), ...drawingsNeeds(s)];
  // A first year with interest only may come before the operations the figures describe: which year the figures start in
  // decides what the first year's figure means: it is asked, unless the loan's first year is assumed (D-UX-08).
  if (y.startNeeded) p.needs.push(`The first year of your figures: ${y.startChoices.join(' or ')}`);
  // Until the loan's dates are in there are no years to ask for; the loan's own needs say what is missing.
  if ('needs' in r || pageNeeds.length)
    p.needs.push(...oneRepaymentNeed(tenureNeeds(s, merged([...('needs' in r ? r.needs.filter((n) => y.years.length || n !== 'At least one year of figures') : []), ...pageNeeds]))));
  else if ('blocked' in r) p.blocked ??= r.blocked;
  else if (!y.startNeeded) {
    const cast = fillStatement(p, r.statement, target, def, r.years, r.profit, r.profitTotal, { years: r.split, total: r.splitTotal, several: (s.newLoans ?? []).length > 0 }, r.losses, owedOf(s), 'months' in am && printed ? { exact: am.years, printed } : undefined);
    if (!tNeeds.length) p.verdict = verdictOf(r.statement, target);
    // A scenario reads only the statement, the verdict and the loan's line (SUBS4): none of the page's other readings.
    if (opt.light) { p.scenario = r.statement; return p; }
    // TAX1 (D-POL-28): a loss carried on rests on each return filed in time; and none is carried in unless entered, which
    // matters only while some year is taxed.
    if (r.losses) p.assumed.push(assumedLine('losses'));
    if (s.losses?.count === 'no' && r.profit.some((x) => x.pbt < 0)) p.lossesNo = true;
    if (!before && !ruledOut(s).has('lossesBefore') && r.profit.some((x) => x.tax > 0)) p.assumed.push(assumedLine('lossesBefore'));
    // DRAW2 (D-POL-54): the owners' drawings, none taken out until typed; any typed held flat.
    // A nought typed is the owner's own answer, not an assumption.
    const drawn = drawingsOfState(s);
    if (drawsOut(s) && (drawn === undefined || drawn > 0)) p.assumed.push(assumedLine(drawn === undefined ? 'drawings' : 'drawingsFlat'));
    // T6, T13 (LAW1b): the profit the tax sees, while the tax is worked out for the borrower and some year pays it; for a
    // firm, said with its partners' add-back once they are given, and changed in their boxes.
    if (taxBy && r.profit.some((x) => x.tax > 0)) {
      const t = taxedAsBooked(partners ? r.profitTotal?.partnersAdded ?? 0 : undefined, dues);
      p.assumed.push({ id: t.id, what: t.what, shown: t.shown, brief: t.brief, why: t.why, reason: t.reason, where: taxBy === 'firm' ? 'fld-dscr-partners-pay' : 'fld-dscr-dues-amount' });
    }
    const b = r.beforeStart;
    if (b.length) p.beforeStart = `Left out: ${andList(b.map((x) => x.fy))}, before your figures start. ${b.length > 1 ? 'Their' : 'Its'} interest `
      + `(${andList(b.map((x) => rs(x.interest)))}) is taken as paid from the project cost (capitalised), not from profits.`;
    p.lender = lenderView(s, proj, loan, def, y, r, target, cast);
    p.stack = stackView({ proj, shown: y.years.length, loan: loan as LoanTerms, def, target, ...(y.start ? { start: y.start } : {}) }, r, cast.printed);
    const cash = p.lender.cash;
    p.cashLine = cash && 'rows' in cash ? { text: cash.text, checked: true, short: cash.rows.some((x) => x.short) } : { text: W.cashLine.open, checked: false };
    const reach = reachOf(r.statement, 'months' in am ? am : undefined, proj, loan, def, target, y.start);
    if (typeof reach === 'string') p.blocked ??= reach;
    else p.reach = reach;
  }
  if (opt.light) return p;
  // The past years read on their own too (DSCR7, point 1): from the latest audited year, before the loan's years are in.
  if (!y.startNeeded && (y.years.length || booksRun(s))) pastInto(p, s, def, target, y.years, 'statement' in r ? r.split[0] : undefined);
  if (y.years.length && !y.startNeeded && s.sizing?.on) sizingInto(p, s, def, y.years);
  p.needs.push(...tNeeds);
  if (tNeeds.length || !y.years.length || p.blocked || y.startNeeded) return p;

  const { amount, ...terms } = loan;
  const most = maxLoanAmount(proj, terms, def, target, y.start);
  // Money in a sentence in lakh or crore (UXR2b), the two read apart when close.
  const [mostSaid, askedSaid] = 'amount' in most ? (amount !== undefined ? saidApart(most.amount, amount) : [lakhCrore(most.amount), '']) : ['', ''];
  if ('amount' in most) p.largest = {
    // What the business can carry, beside the loan asked (CAP1): the same sentence as the report's, no new box.
    text: `The maximum loan your business can repay is ${mostSaid}.${amount !== undefined ? ` You applied for ${askedSaid}.` : ''} Limited by: ${limitedBy(most.limitedBy)}.`,
    ...(most.amount !== amount ? { amount: most.amount } : {}), most: most.amount, asked: amount, limit: limitedBy(most.limitedBy),
  };
  else if ('none' in most) p.largest = { text: most.none };
  else if ('blocked' in most) p.blocked = most.blocked;
  {
    // One amount, never two (the owner, 22-11-2026): the years ahead's largest loan and, when asked, the audited years'.
    const n = p.sizing?.n, ahead = p.largest?.most ?? ('none' in most ? 0 : undefined);
    const one = oneLargest([...(ahead !== undefined ? [{ by: 'ahead' as const, amount: ahead }] : []),
      ...(n ? [{ by: 'books' as const, amount: n.books }, { by: 'security' as const, amount: n.security }] : [])]);
    // Each limit in full rupees as its chart reads it, beside the figure (UXR2b: the sentences say lakh).
    if (one && (n || ahead !== undefined)) p.one = { ...one, limits: one.limits.map((l) => ({ ...l, text: rs(l.amount) })), ...(amount !== undefined ? { asked: amount } : {}) };
  }

  if (amount !== undefined) {
    // On the front door the later years follow the growth, so the repayment may run past the years shown, within the
    // longest term (MV5: the same years as Make it viable).
    const long = dscrCaseOf(s)?.proj, past = !!long && long.length > proj.length;
    const few = shortestRepayment(long ?? proj, { ...loan, instalments: undefined }, def, target, y.start);
    if (past && ('none' in few || ('instalments' in few
      && (loan.moratoriumMonths ?? 0) + few.instalments * PERIOD_MONTHS[loan.frequency ?? 'monthly'] > LEVELS.term.longestMonths))) {
      p.fewest = { text: `No repayment within ${LEVELS.term.longestMonths} months meets the benchmark.` };
    } else if ('instalments' in few) p.fewest = {
      // Said as the whole tenure the loan's field asks (DSCR row C, point 6), the holiday inside it.
      text: `The shortest repayment that works for ${rs(amount)}: a tenure of ${termMonths({ moratoriumMonths: loan.moratoriumMonths ?? 0, instalments: few.instalments, frequency: loan.frequency ?? 'monthly' })} months`
        + `${(loan.moratoriumMonths ?? 0) > 0 || loan.frequency === 'quarterly' ? `: ${few.instalments} ${loan.frequency === 'quarterly' ? 'quarterly' : 'monthly'} instalments${(loan.moratoriumMonths ?? 0) > 0 ? ` after the ${loan.moratoriumMonths}-month moratorium` : ''}` : ''}.`,
      tenure: termMonths({ moratoriumMonths: loan.moratoriumMonths ?? 0, instalments: few.instalments, frequency: loan.frequency ?? 'monthly' }),
      ...(few.instalments !== loan.instalments ? { instalments: few.instalments } : {}),
      fewest: few.instalments, now: loan.instalments, per: 12 / PERIOD_MONTHS[loan.frequency ?? 'monthly'],
    };
    else if ('none' in few) p.fewest = { text: few.none };
    else if ('blocked' in few) p.blocked = few.blocked;
  }
  return p;
}

/** How far from the benchmark (ReachView): in words from the engine's figures, or what disagreed. */
function reachOf(st: Statement, am: Amortization | undefined, proj: ProjectionYear[], loan: LoanInput, def: Definition, target: Target, start?: string): ReachView | string {
  const out: ReachView = { averages: [] };
  // The sum to repay only when the holiday's interest is added to the loan; paid in one sum, the loan stays as drawn.
  const h = (loan as LoanTerms).holidayInterest === 'added' ? am?.holiday : undefined;
  if (h && loan.amount !== undefined) out.loan = {
    drawn: rs(loan.amount), added: rs(h.added), repay: rs(h.repay), effective: `${h.effectivePct.toFixed(2)}%`,
    n: { drawn: loan.amount, added: h.added, repay: h.repay, effective: h.effectivePct },
  };
  const avg = target.average ?? LENDER.floor.value;
  if (st.average !== undefined) {
    out.averages.push({ id: 'all', value: ratioText(st.average, avg), n: st.average });
    // The first part year counts, with no test without it (Q4, D-POL-30): only the last part year's is beside the average.
    if (st.without) out.averages.push({ id: 'last', fy: st.without.fy, value: ratioText(st.without.average, avg), n: st.without.average });
  }
  // The whole answer's room, every benchmark set at once (ANSWER2b): only while it carries.
  const a = answerBreaks(proj, loan, def, target, start);
  if (a && 'blocked' in a) return a.blocked;
  if (a && !('needs' in a) && (a.pbdit || a.rate)) out.answer = answerView(a);
  const bench = target.minimum;
  if (bench === undefined || !Number.isFinite(bench)) return out;
  // The depreciation is the borrower's own figure, as typed: how far it may fall is a break point here (DSCR8e).
  const b = breakPoints(proj, loan, def, bench, start, { depreciation: true });
  if (b && 'blocked' in b) return b.blocked;
  if (!b || 'needs' in b) return out;
  out.breaks = breaksView(b, bench);
  return out;
}

/** The test that gave way, in the words the tests' rows use. */
const givesWay = (l: Limit) => (l.kind === 'minimum' ? `the lowest year, ${l.fy}` : l.kind === 'cash' ? `cash available in ${l.fy}` : l.part ? `the average without ${l.part}` : 'the average');
const points = (x: number) => `${x.toFixed(2)} point${x.toFixed(2) === '1.00' ? '' : 's'}`;

/** The whole answer's room in words (`ReachView['answer']`), the engine's figures in `n`. */
export function answerView(a: AnswerBreaks): NonNullable<ReachView['answer']> {
  return {
    ...(a.pbdit ? { pbdit: { pct: `${a.pbdit.pct.toFixed(1)}%`, gives: givesWay(a.pbdit.limit) } } : {}),
    ...(a.rate ? { rate: 'points' in a.rate ? { points: points(a.rate.points), gives: givesWay(a.rate.limit) } : { beyond: points(a.rate.beyond) } } : {}),
    n: { ...(a.pbdit ? { pbditPct: a.pbdit.pct } : {}), ...(a.rate && 'points' in a.rate ? { rate: a.rate.points } : {}) },
  };
}

/** The lowest year's break points in words (`ReachView['breaks']`), the engine's figures in `n`: the DSCR's and the
 *  project report's papers alike (DSCR8d). */
export function breaksView(b: BreakPoints, bench: number): NonNullable<ReachView['breaks']> {
  const d = b.depreciation, pts = (x: number) => `${x.toFixed(2)} point${x.toFixed(2) === '1.00' ? '' : 's'}`;
  return {
    fy: b.fy, dscr: ratioText(b.dscr, bench), bench: ratioText(bench), headroom: lakhCrore(Math.abs(b.headroom)), short: b.headroom < 0,
    ...(b.pbdit ? { pbdit: { by: lakhCrore(b.pbdit.by), way: b.pbdit.way, ...(b.pbdit.pct !== undefined ? { pct: `${b.pbdit.pct.toFixed(1)}%` } : {}) } } : {}),
    ...(b.rate ? { rate: 'points' in b.rate ? { points: pts(b.rate.points) } : { beyond: pts(b.rate.beyond).replace('point', 'percentage point') } } : {}),
    ...(b.tax ? { tax: { pct: `${b.tax.pct.toFixed(1)}%`, fy: b.tax.fy } } : {}),
    ...(d ? { depreciation: 'nil' in d ? { nil: ratioText(d.nil, bench), fy: d.fy } : { by: lakhCrore(d.by), pct: `${d.pct.toFixed(1)}%`, fy: d.fy, varies: d.varies } } : {}),
    n: { dscr: b.dscr, bench, headroom: b.headroom, ...(b.pbdit ? { pbdit: b.pbdit.by, ...(b.pbdit.pct !== undefined ? { pbditPct: b.pbdit.pct } : {}) } : {}),
      ...(b.rate && 'points' in b.rate ? { rate: b.rate.points } : {}), ...(b.tax ? { tax: b.tax.pct } : {}),
      ...(d ? ('nil' in d ? { depreciationNil: d.nil } : { depreciation: d.by, depreciationPct: d.pct }) : {}) },
  };
}

/** The lowest year's break points as tiles, in the reach words: one list for the page (`Reach` in Worked.tsx) and the
 *  DSCR's and the project report's papers (`breakFigures` in document.ts). `bad`: a figure that says the year is short. */
export function reachItems(b: NonNullable<ReachView['breaks']>): { id: string; label: string; value: string; note: string; bad?: boolean }[] {
  const R = W.reach, d = b.depreciation;
  return [
    { id: 'headroom', label: R.headroom(b.fy, b.short), value: b.headroom, note: R.headroomNote(b.bench, b.short), bad: b.short },
    ...(b.pbdit ? [{ id: 'pbdit', label: R.pbdit(b.pbdit.way), value: b.pbdit.by, note: R.pbditNote(b.pbdit.pct, b.fy, b.pbdit.way), bad: b.pbdit.way === 'rise' }] : []),
    ...(b.rate ? [{ id: 'rate', label: R.rate, value: 'points' in b.rate ? b.rate.points : R.beyond(b.rate.beyond), note: R.rateNote(b.bench) }] : []),
    ...(b.tax ? [{ id: 'tax', label: R.tax(b.short), value: b.tax.pct, note: R.taxNote(b.tax.fy, b.bench), bad: b.short }] : []),
    ...(d ? [{ id: 'depreciation', label: R.dep('nil' in d), value: 'nil' in d ? R.nil : d.varies ? d.pct : d.by, note: R.depNote(d, b.bench) }] : []),
  ];
}

// ---- Make it viable (MV5, D-UX-57) ----

/** The projections for the given years, or none while any row needs a figure for them. */
function projFor(s: State, years: string[]): ProjectionYear[] | undefined {
  const rows = rowsOf(s), vals = rows.map((r) => rowValues(s, r, years));
  if (vals.some((v) => v.needs.length || v.blocked)) return undefined;
  const tax = rows.find((r) => r.key === 'taxPct'), taxBy = tax && modeOf(s, tax) === 'borrower' ? taxByOf(s) : undefined;
  const partners = partnersOfState(s, taxBy), dues = duesIn(s.dues);
  return years.map((fy, i) => ({ fy, ...Object.fromEntries(rows.map((r, k) => [r.key, vals[k].values[i]])), ...(taxBy ? { taxBy } : taxAssumedIn(s) ? { taxAssumed: true } : {}), ...(partners ? { partners } : {}), ...(dues ? { dues } : {}), ...drawingsIn(s) }) as ProjectionYear);
}

/** The case "Make it viable" works on: the projections through the last year a 180-month term could reach (only the
 * years shown while a row is typed year by year), once the loan, the method and the target are in. */
export function dscrCaseOf(s: State): DscrCase | undefined {
  const def = definitionOf(s), y = yearsOf(s), target = targetOf(s), l = loanInput(s);
  if (s.source !== 'plan' || !complete(def) || !y.years.length || y.startNeeded || targetNeeds(target).length) return undefined;
  if ([l.amount, l.ratePct, l.moratoriumMonths, l.instalments].some((x) => x === undefined || !Number.isFinite(x)) || !l.disbursed || !l.style || !l.frequency) return undefined;
  const loan = l as LoanTerms, end = monthAfter(loan.disbursed, LEVELS.term.longestMonths - 1), last = fyOf(end.year, end.month);
  const count = Number(last.slice(0, 4)) - Number(y.years[0].slice(0, 4)) + 1;
  // A row typed year by year has no figure past the years typed: then only the years shown.
  const long = projFor(s, fyRange(y.years[0], Math.max(y.years.length, count)));
  const keys = long ? (Object.keys(long[0]) as (keyof ProjectionYear)[]).filter((k) => long[0][k] !== undefined) : [];
  const full = long?.every((x) => keys.every((k) => x[k] !== undefined));
  const found = (full ? long : undefined) ?? projFor(s, y.years);
  // Losses carried in (TAX1) ride on the first year, as on the page, so every reading of the case takes the same; while
  // one still needs its year or amount there is no case to work on.
  // TAX1c: the rent or interest inside the profit, on every year, as on the page.
  const before = lossesBeforeIn(s), other = nonBusinessOf(s.losses);
  const proj = found?.map((x, i) => ({ ...x, ...(i === 0 && before ? { lossesBefore: before } : {}), ...(other !== undefined ? { nonBusiness: other } : {}) }));
  if (proj && lossesBeforeNeeds(proj).length) return undefined;
  // Working-capital interest that follows the sales moves with a growth tried on the sliders, as it will once written.
  const paced = s.modes.interestOther === 'sales' && (s.modes.pbdit ?? 'grow') !== 'years';
  return proj && { proj, shown: y.years.length, loan, def, target, ...(paced ? { interestGrows: true } : {}), ...(y.start ? { start: y.start } : {}) };
}

// ---- DSCR as lenders test it (D1, D-UX-47) ----

const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;
/** Rupees with a true minus below nil (O21's review of 3765fd9: the cash check read "₹-1,23,000"); never "−₹0". */
const rsm = (n: number) => (n <= -0.5 ? `−${rs(-n)}` : rs(Math.abs(n)));

/** Sales for each year: they follow the profit's row, growing at its rate, the same every year, or typed for each year. */
export function salesByYear(s: State, years: string[]): (number | undefined)[] {
  const t = s.lender?.sales ?? [], r = rowsOf(s).find((x) => x.key === 'pbdit'), mode = r && modeOf(s, r);
  if (mode === 'years') return years.map((_, i) => amountOf(t[i]));
  const first = amountOf(t[0]);
  if (first === undefined || (mode !== 'grow' && mode !== 'same')) return years.map(() => undefined);
  const out = series({ kind: mode, first, pct: growthAt(s) }, years.length, 'Sales', years[0] ?? '');
  return Array.isArray(out) ? out : years.map(() => undefined);
}

/** A lender's reading in words (average, lowest year), a figure below nil with a true minus, the engine's figures in `n`; shared
 * with the project report's paper. */
export function lenderLine(label: string, x: Summary, target?: Target): LenderLine | undefined {
  if (x.average === undefined || !x.minimum) return undefined;
  const floor = LENDER.floor.value;
  return {
    label, average: minus(ratioText(x.average, target?.average ?? floor)), lowest: minus(ratioText(x.minimum.dscr, target?.minimum ?? floor)), lowestYear: x.minimum.fy,
    below: x.minimum.dscr < floor, low: x.minimum.dscr, n: { average: x.average, lowest: x.minimum.dscr, ...(x.without ? { without: x.without.average } : {}) }, ...(target ? { meets: !shortfall({ ...x, notes: [] }, target), lowMeets: !shortfall({ ...x, notes: [] }, { minimum: target.minimum }) } : {}),
    // The average a benchmark is read against (D-POL-25), on every line, so a stress never prints above the unstressed figure.
    ...(x.without && x.without.average < x.average ? { without: { fy: x.without.fy, average: minus(ratioText(x.without.average, target?.average ?? floor)) } } : {}),
  };
}

// ---- Scenarios (SUBS4) ----

/** The levers the DSCR offers a scenario: the loan's amount, rate and whole tenure, and the profit. */
export const DSCR_LEVERS: ScenariosView['levers'] = [
  { key: 'amount', label: 'Loan', hint: 'The loan amount, as 40 L or 40,00,000', unit: '₹' },
  { key: 'ratePct', label: 'Rate', hint: '% p.a.', unit: '%' },
  { key: 'tenure', label: 'Tenure', hint: 'Total tenure in months, including the moratorium', unit: 'months' },
  { key: 'profitPct', label: 'Profit', hint: 'Profit before interest, depreciation and tax, every year: % higher, or a minus for lower; lower makes a loss larger', unit: '%' },
];

/**
 * The case as typed and each scenario, worked by the page's own engine (SUBS4): the loan's levers go in through the loan's
 * own fields (`changeLoan`, so the engine works the instalments from the tenure), the profit through `profitMoved`; each
 * read by the same statement and verdict as the page. Undefined until the case as typed has a verdict on the loan's terms.
 */
export function scenariosOf(s: State): ScenariosView | undefined {
  if (s.source !== 'plan') return undefined;
  const t = targetOf(s), base = preview(s, { light: true });
  if (!base.verdict || !base.scenario) return undefined;
  const l = loanInput(s);
  const read = (id: string, name: string, q: Preview | undefined, changes: ScenarioChange[], needs: string[], bad: LeverBad[] = []): ScenarioView => {
    const line = !needs.length && !bad.length && q?.scenario ? lenderLine(name, q.scenario, t) : undefined;
    // The average the verdict judges (D-POL-25, `testedAverage`): without the last part year when that is the lower.
    const w = q?.scenario?.without, wLow = !!w && q?.scenario?.average !== undefined && w.average < q.scenario.average, rows = q?.verdict?.rows;
    return {
      id, name, changes, needs, ...(bad.length ? { bad } : {}),
      ...(line ? { lowest: { n: line.low, text: minus(line.lowest), fy: line.lowestYear }, average: minus(wLow ? ratioText(w!.average, t?.average ?? LENDER.floor.value) : line.average), ...(wLow ? { without: w!.fy } : {}), meets: q?.verdict?.meets } : {}),
      // The lowest year against its own line, for its figure and bar (O20's review of d7c1cd9); a year with no cash at all
      // (the verdict's rows withheld) is the lowest year missing.
      ...(line && q?.verdict ? { lowMeets: rows ? !rows.some((r) => r.id === 'minimum' && !r.ok) : q.verdict.meets } : {}),
      ...(line && !q?.verdict?.meets && q?.verdict ? { misses: rows ? rows.filter((r) => !r.ok).map((r) => (r.id === 'minimum' ? 'the lowest year' : 'the average')).join(', ') : 'the lowest year' } : {}),
      ...(line && q?.loanLine ? { instalment: q.loanLine.instalment, interest: q.loanLine.totalInterest } : {}),
    };
  };
  // With more new loans than one, the levers move the first only (the loan the page solves for): the card and the sheet
  // say which (O19's review, 30-11-2026).
  const several = (s.newLoans ?? []).length > 0;
  const levers = DSCR_LEVERS.map((x) => (several && LOAN_ONE[x.key] ? { ...x, label: LOAN_ONE[x.key]!, hint: `${x.hint}; the other new loans stay as typed` } : x));
  const label = (k: LeverKey) => levers.find((x) => x.key === k)!.label;
  const hold = numberOf(s.loan.moratoriumMonths), every = frequencyOf(s.loan.repayment);
  // The case with a scenario's levers: the loan's as typed into its own fields (never a figure turned back to text, "1e-7",
  // which the field cannot read), the profit through `profitMoved`. Terms the schedule cannot work throw its refusal:
  // refused, as the reading is live while the box is typed in; any other error is a fault and goes through (O20's review).
  const tried = (patch: Partial<LoanText>, profitPct: number): Preview | undefined => {
    try { return preview({ ...s, loan: Object.keys(patch).length ? changeLoan(s.loan, patch) : s.loan }, { profitPct, light: true }); }
    catch (e) { if (e instanceof ScheduleRefused) return undefined; throw e; }
  };
  const refused = (q: Preview | undefined) => !q || (!q.scenario && !q.blocked && !q.needs.length);
  // The years the page projects run from the year the loan is drawn, 30 at most (MAX_YEARS): a tenure that runs the loan
  // past them is marked, one that runs it past the years typed says both ways to read it (O20's walk, 30-11-2026: 360
  // months read "Projections for 2056-57: the loan is still running then", not what to type).
  const drawn = (() => { const x = loanTimeline(l); return 'needs' in x ? undefined : x.years[0]; })();
  const past = (fy: string) => drawn !== undefined && Number(fy.slice(0, 4)) - Number(drawn.slice(0, 4)) >= MAX_YEARS;
  // The most months the page can project for this loan, its holiday and how often it repays as typed (O20's review of
  // d7c1cd9: "type whole months from 3 to 360", though 360 drawn after April runs into a 31st year): the longest whole
  // tenure whose last year is inside them.
  const most = (() => {
    if (drawn === undefined || hold === undefined || !every) return undefined;
    for (let T = TENURE_RANGE[1]; T >= TENURE_RANGE[0]; T--) {
      const each = instalmentsIn(T, hold, every);
      if (!(each >= 1 && Number.isInteger(each))) continue;
      const x = loanTimeline({ ...l, instalments: each });
      if (!('needs' in x) && !past(x.years[x.years.length - 1])) return T;
    }
    return undefined;
  })();
  const rows = (s.scenarios ?? []).map((sc, i) => {
    const set = leversSet(sc, DSCR_LEVERS.map((x) => x.key)), needs: string[] = [], bad: LeverBad[] = [], changes: ScenarioChange[] = [], patch: Partial<LoanText> = {};
    let profitPct: number | undefined;
    for (const k of set) {
      const n = leverOf(sc, k);
      if (n === undefined || Number.isNaN(n)) { bad.push({ key: k, said: leverFix(sc, k, most) }); continue; }
      if (k === 'amount') { patch.amount = leverText(sc, k); changes.push({ key: k, label: label(k), was: l.amount !== undefined ? loanText(l.amount) : '', now: loanText(n) }); }
      if (k === 'ratePct') { patch.ratePct = leverText(sc, k); changes.push({ key: k, label: label(k), was: l.ratePct !== undefined ? `${plainNumber(l.ratePct)}%` : '', now: `${plainNumber(n)}%` }); }
      if (k === 'tenure') {
        const each = hold !== undefined && every ? instalmentsIn(n, hold, every) : undefined;
        if (each !== undefined && !(each >= 1 && Number.isInteger(each))) { bad.push({ key: k, said: `type more months than the moratorium of ${hold}${every === 'quarterly' ? ', the months after it whole quarters' : ''}` }); continue; }
        patch.tenure = leverText(sc, k); changes.push({ key: k, label: label(k), was: tenureText(s.loan) ? `${tenureText(s.loan)} months` : '', now: `${plainNumber(n)} months` });
      }
      if (k === 'profitPct') { profitPct = n; changes.push({ key: k, label: label(k), was: '', now: signedPct(n) }); }
    }
    // A lever that cannot be read is marked, never worked around: nothing is worked until it reads.
    const q = bad.length ? undefined : tried(patch, profitPct ?? 0);
    // The engine's own words are said as they are, never put on a lever: its check withholding the figures, or a fact
    // the scenario needs that the page asks for too (a 30-year loan drawn in October runs past the projections' years,
    // as it would typed into the page).
    const runs = q && !q.scenario && patch.tenure !== undefined ? q.needs.map(coverageYear).filter((x): x is string => !!x) : [];
    if (runs.length && past(runs[0])) bad.push({ key: 'tenure', said: `type a shorter tenure${most !== undefined ? `, at most ${most} months` : ''}: the loan would run into ${runs[0]}, past the ${MAX_YEARS} years the page projects` });
    else if (q && !q.scenario && q.needs.length) {
      needs.push(...(runs.length ? [`The loan runs into ${runs.join(', ')}: type a shorter tenure, or the projections for ${runs.length > 1 ? 'those years' : 'it'} on the page.`, ...q.needs.filter((n) => !coverageYear(n))] : q.needs));
    }
    else if (q && !q.scenario && q.blocked) needs.push(q.blocked);
    else if (!bad.length && refused(q)) {
      // The case as typed reads, so the scenario's levers are why this cannot (O19's review, 30-11-2026: never the
      // answers' fields): each lever that fails on its own is marked, else all of them together.
      const keys = [...(Object.keys(patch) as LeverKey[]), ...(profitPct !== undefined ? ['profitPct' as const] : [])];
      const alone = keys.filter((k) => refused(tried(k === 'profitPct' ? {} : { [k]: patch[k as keyof LoanText] }, k === 'profitPct' ? profitPct! : 0)));
      bad.push(...(alone.length ? alone : keys).map((k) => ({ key: k, said: LEVER_REFUSED[k] })));
    }
    return read(sc.id, scenarioName(sc, i), bad.length || !q?.scenario ? undefined : q, changes, needs, bad);
  });
  return { typed: read('typed', 'As typed', base, [], []), rows, ...(t.minimum !== undefined ? { level: t.minimum, levelText: targetText(t.minimum) } : {}),
    levers: levers.map((x) => {
      const now = x.key === 'amount' ? (l.amount !== undefined ? rs(l.amount) : undefined) : x.key === 'ratePct' ? (l.ratePct !== undefined ? `${plainNumber(l.ratePct)}%` : undefined)
        : x.key === 'tenure' ? (tenureText(s.loan) ? `${tenureText(s.loan)} months` : undefined) : undefined;
      return now ? { ...x, now } : x;
    }) };
}
/** The loan's levers named for the first new loan when there are more (the page calls the others "New term loan 2", …). */
const LOAN_ONE: Partial<Record<LeverKey, string>> = { amount: 'New term loan 1: amount', ratePct: 'New term loan 1: rate', tenure: 'New term loan 1: tenure' };

/** The lines beside the borrower's DSCR, each from the engine; none of them changes the verdict. */
function lenderView(s: State, proj: ProjectionYear[], loan: LoanInput, def: Definition, y: Years, plan: Plan, target: Target, cast?: { exact: DscrFigures; printed: DscrFigures }): LenderView {
  const l = s.lender ?? NO_LENDER, sales = salesByYear(s, y.years);
  const extra: LenderYear[] = y.years.map((fy, i) => ({
    fy, ...(sales[i] !== undefined ? { sales: sales[i] } : {}),
    // A year left blank among the repayments is none: the field says so.
    promoterLoans: amountOf(l.promoters[i]) ?? 0, ...(amountOf(l.capex) !== undefined ? { capex: amountOf(l.capex) } : {}),
  }));
  const own = lenderLine(W.asExpected, plan.statement, target.average !== undefined || target.minimum !== undefined ? target : undefined);
  const v: LenderView = { stress: [], needs: [], promoters: { assumed: LENDER.promoters.assumed }, rate: [], ...(own ? { own } : {}) };
  const up = rateStress(proj, loan, def, y.start);
  if ('blocked' in up) v.blocked = up.blocked;
  else if (!('needs' in up)) v.rate = up.flatMap((x) => lenderLine(x.label, x) ?? []);
  const all = allBorrowings(proj, loan, def, y.start);
  if (all && 'blocked' in all) v.blocked ??= all.blocked;
  else if (all && !('needs' in all)) v.all = lenderLine(LENDER.all.label, all);
  const ic = iscr(proj, loan, def, y.start);
  if (ic && 'blocked' in ic) v.blocked ??= ic.blocked;
  else if (ic && !('needs' in ic)) v.iscr = iscrView(ic, cast);
  const st = stressTests(proj, loan, def, extra, y.start);
  if ('blocked' in st) v.blocked = st.blocked;
  else if ('needs' in st) {
    if (!l.sales.some((t) => t.trim())) v.ask = `Banks also test the DSCR with the ${LENDER.stress.map((c) => c.label.toLowerCase()).join(' and with ')}.`;
    else v.needs = st.needs;
  }
  else {
    v.stress = st.flatMap((x) => lenderLine(x.label, x) ?? []);
    const worst = st.filter((x) => x.belowFloor && x.minimum).sort((a, b) => a.minimum!.dscr - b.minimum!.dscr)[0];
    const room = worst && stressRoom(proj, extra, worst.minimum!.fy);
    const take = room?.take.find((t) => t.id === worst!.id);
    if (room && take) v.room = W.worseRoom(room.fy, `${room.margin.toFixed(1)}%`, take.label.charAt(0).toLowerCase() + take.label.slice(1), take.id === 'price', `${take.pct.toFixed(1)}%`, take.pct >= room.margin);
  }
  if (proj.some((p) => (p.assetIncome ?? 0) > 0)) v.notStressed = LENDER.notStressed;
  const pr = promotersRepaid(proj, loan, def, extra, y.start);
  if (pr && 'blocked' in pr) v.blocked ??= pr.blocked;
  else if (pr && 'needs' in pr) v.needs.push(...pr.needs);
  else if (pr) {
    const line = lenderLine(LENDER.promoters.repaid, pr, target.average !== undefined && target.minimum !== undefined ? target : undefined);
    const by = new Map(extra.map((e) => [e.fy, e.promoterLoans ?? 0]));
    if (line) v.promoters = { line, years: pr.rows.map((r) => {
      const repaid = by.get(r.fy) ?? 0;
      return { fy: r.fy, counted: r.counted, available: rsm(r.available), repaid: rsm(repaid), service: rsm(r.service), dscr: r.dscr === undefined ? '—' : minus(ratioText(r.dscr, LENDER.floor.value)),
        n: { available: r.available, repaid, service: r.service, ...(r.dscr !== undefined ? { dscr: r.dscr } : {}) } };
    }) };
  }
  const books = l.books ?? {}, byBooks = wcByOf(l) === 'books', booked = Object.values(books).some((t) => t?.trim());
  if ((byBooks ? booked : l.wcPct.trim()) || l.capex.trim()) {
    // Working capital from the last balance sheet (DSCR row C, point 7), worked by the engine; or the % typed.
    const fromBooks = byBooks ? wcPctFrom({ stock: amountOf(books.stock), debtors: amountOf(books.debtors), creditors: amountOf(books.creditors) }, amountOf(l.audited.sales)) : undefined;
    if (fromBooks && 'pct' in fromBooks) v.wcWorked = `Working capital (stock and debtors less creditors) ${rs(fromBooks.wc)} ÷ last year's sales ${rs(amountOf(l.audited.sales) as number)} = ${fromBooks.pct.toFixed(1)}%. It grows with sales.`;
    const wc = fromBooks ? ('pct' in fromBooks ? fromBooks.pct : undefined) : numberOf(l.wcPct);
    const c = fromBooks && !('pct' in fromBooks) ? fromBooks : cashCheck(plan, extra, wc, s.newBusiness ? 0 : amountOf(l.audited.sales));
    if ('blocked' in c) v.blocked ??= c.blocked;
    else if ('needs' in c) v.cash = { needs: [...new Set([...(fromBooks && 'needs' in fromBooks ? fromBooks.needs : []), ...c.needs])] };
    else v.cash = {
      rows: c.rows.map((r) => ({
        fy: r.fy, available: rsm(r.available), wc: rsm(r.wcGrowth), capex: rsm(r.capex), service: rsm(r.service), left: rsm(r.left),
        cover: r.cover !== undefined ? minus(ratioText(r.cover, LENDER.floor.value)) : 'not counted', short: r.left < 0,
        n: { available: r.available, wc: r.wcGrowth, capex: r.capex, service: r.service, left: r.left, ...(r.cover !== undefined ? { cover: r.cover } : {}) },
      })),
      // Every year short is said once, never as a run of years (show-dont-tell: a year is named only when it is the exception).
      text: c.short.length ? `Cash falls short of the instalments ${c.short.length === c.rows.length && c.rows.length > 2 ? 'every year' : `in ${andList(c.short)}`}, after working capital and replacement capex.`
        : `Cash covers the instalments every year, after working capital and replacement capex${c.lowest ? `: lowest cover ${minus(ratioText(c.lowest.cover, LENDER.floor.value))} in ${c.lowest.fy}` : ''}.`,
    };
  }
  const walked = auditedOfWalk(s);
  if (walked && 'blocked' in walked) v.blocked ??= walked.blocked;
  else if (walked ? l.audited.sales.trim() : Object.values(l.audited).some((t) => t.trim())) {
    if (walked && 'needs' in walked) { v.audited = { needs: walked.needs }; return v; }
    const typed = walked ? { ...walked, sales: amountOf(l.audited.sales) } : Object.fromEntries(Object.entries(l.audited).map(([k, t]) => [k, amountOf(t)])) as AuditedInput;
    const first = plan.years[0], i = y.years.indexOf(first?.fy ?? '');
    const a = auditedYear(typed, first && { fy: first.fy, pbdit: proj[i]?.pbdit, sales: sales[i] });
    if ('blocked' in a) v.blocked ??= a.blocked;
    else if ('needs' in a) v.audited = { needs: a.needs };
    else {
      const n = a.next, f = proj[i];
      v.audited = {
        fy: walked ? (s.latestFy as string) : a.fy, ...(n ? { nextFy: n.fy } : {}), flags: a.flags,
        rows: [
          { id: 'sales', label: 'Sales', audited: rsm(a.sales), n: a.sales, ...(n ? { next: `${rs(sales[i] as number)} (${n.salesGrowth >= 0 ? '+' : ''}${pct1(n.salesGrowth)})`, nNext: sales[i] as number } : {}) },
          { id: 'pbdit', label: PROJECTION_LABELS.pbdit, audited: rsm(a.pbdit), n: a.pbdit, ...(n && f ? { next: rsm(f.pbdit as number), nNext: f.pbdit as number } : {}) },
          { id: 'margin', label: 'Margin (that profit ÷ sales)', audited: pct1(a.margin), n: a.margin * 100, ...(n ? { next: pct1(n.margin), nNext: n.margin * 100 } : {}) },
          { id: 'depreciation', label: 'Depreciation', audited: rsm(a.depreciation), n: a.depreciation },
          { id: 'interest', label: 'Interest', audited: rsm(a.interest), n: a.interest },
          { id: 'pbt', label: 'Profit before tax', audited: rsm(a.pbt), n: a.pbt },
          { id: 'tax', label: 'Tax', audited: rsm(a.tax), n: a.tax },
          { id: 'pat', label: 'Profit after tax', audited: rsm(a.pat), n: a.pat },
          { id: 'accrual', label: 'Cash accrual (profit after tax + depreciation)', audited: rsm(a.accrual), n: a.accrual },
        ],
      };
    }
  }
  return v;
}

/** The answer so far, in one line, for the bar that stays in view. */
export function barText(p: Preview): string {
  if (p.blocked) return 'No figures: the two independent calculations do not agree.';
  const parts: string[] = [];
  if (p.average) parts.push(`Average ${p.average}`, `lowest ${p.lowest} in ${p.lowestYear}`);
  if (p.verdict) parts.push(workWords(p.verdict.missed).toLowerCase());
  parts.push(p.needs.length ? questionsLeft(p.needs.length) : statusText(p).toLowerCase());
  return cap(parts.join(' · '));
}

/** "All questions answered", or "All questions answered, on 7 assumptions" while any still holds. */
/** The front door's needs by the labels it shows, in its order, each linked to its field (design review 5, UX4). */
export const FRONT: [RegExp, string, string][] = [
  [/^Type of borrower/, 'Borrower', 'fld-fd-borrower'],
  [/^(This year’s profit|Profit before interest, depreciation and tax (in|for) )/, 'This year’s profit before interest, depreciation and tax', 'fld-fd-profit'],
  [/^(Growth in sales|Annual sales growth|Profit before interest, depreciation and tax: growth)/, 'Annual sales growth (%)', 'fld-fd-growth'],
  [/^Loan amount$/, 'Loan amount', 'fld-fd-amount'],
  [/^Interest rate/, 'Interest rate (% p.a.)', 'fld-fd-rate'],
  [/^(Number of instalments$|Total tenure in months)/, 'Repayment period', 'fld-fd-years'],
];
export const frontAt = (n: string, first?: string) => FRONT.findIndex(([m], i) => m.test(n) && (i !== 1 || !first || !/\d{4}-\d{2}$/.test(n) || n.endsWith(first)));
/** On the front door every missing fact shows at once: the profit and its growth before the loan's dates give the years. */
export const withFrontNeeds = (s: State, p: Preview, first?: string): Preview => {
  if (s.source !== 'plan' || !s.door || !p.needs.length) return p;
  const needs = [...p.needs], grows = (s.modes.pbdit ?? 'grow') === 'grow';
  if (grows && !(s.cells.pbdit?.[0] ?? '').trim() && !needs.some((n) => frontAt(n, first) === 1)) needs.push(FRONT[1][1]);
  if (grows && s.ahead?.by !== 'estimate' && !(s.rates.pbdit ?? '').trim() && !needs.some((n) => frontAt(n, first) === 2)) needs.push(FRONT[2][1]);
  const at = (n: string) => { const i = frontAt(n, first); return i < 0 ? FRONT.length : i; };
  return { ...p, needs: needs.map((n, i) => [n, i] as const).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([n]) => n) };
};
export const statusText = (p: Preview) =>
  p.blocked ? 'No figures' : p.needs.length ? questionsLeft(p.needs.length)
    : p.assumed.length ? `${ALL_ANSWERED}, on ${p.assumed.length} assumption${p.assumed.length > 1 ? 's' : ''}` : ALL_ANSWERED;

/** The commonly quoted targets from the data file, offered as examples and used only when chosen. */
export const EXAMPLE_TARGETS = {
  average: BENCHMARKS.find((b) => b.target === 'average'),
  minimum: BENCHMARKS.find((b) => b.target === 'minimum'),
};

/** The choices for one of the four questions, as the data file words them. */
export const choicesOf = (k: OptionKey) =>
  Object.entries(OPTIONS[k].choices as Record<string, { label: string }>).map(([value, c]) => ({ value, label: c.label }));

/** A preset in one line: "Interest on term loans; lease rentals left out; …". */
export const presetText = (id: string) => cap(OPTION_KEYS
  .map((k) => choicesOf(k).find((c) => c.value === (presetOf(id)?.choice as Record<string, string> | undefined)?.[k])?.label.toLowerCase())
  .join('; '));

/** One rate typed for every year. */
export const withTaxRate = (s: State, pct: string): State =>
  ({ ...s, modes: { ...s.modes, taxPct: 'same' }, cells: { ...s.cells, taxPct: [pct, ...(s.cells.taxPct ?? []).slice(1)] } });

/** What the verdict rests on that came from our data, each with how sure it is (D-DATA-25, TRUST1): the
 *  target when it is the examples, the tax when it is worked out by who the borrower is. What the borrower typed is theirs. */
export function dscrMarks(s: State): { what: string; mark: Marked; check: string }[] {
  const out: { what: string; mark: Marked; check: string }[] = [];
  // The method is not among them: the owner confirmed the three methods' formulas (D-DATA-32), so the page states them plainly.
  const t = targetOf(s), a = EXAMPLE_TARGETS.average, n = EXAMPLE_TARGETS.minimum;
  const ex = [t.average !== undefined && a && t.average === a.value && a, t.minimum !== undefined && n && t.minimum === n.value && n].filter(Boolean) as Marked[];
  if (ex.length) out.push({ what: 'the benchmark', mark: leastSure(ex), check: 'ask your lender for its own benchmark' });
  const b = s.source === 'plan' && s.modes.taxPct === 'borrower' ? borrowerOf(taxByOf(s)) : undefined;
  if (b) out.push({ what: 'the tax', mark: b, check: 'ask your CA to confirm the tax' });
  return out;
}

/** How sure, in plain words (UXR3, UXR1's P4; the marks of D-DATA-26): "The method: two or more sources agree. The benchmark:
 * an example, not your lender's rule." */
const PLAIN_SURE = { verified: 'checked at its source', 'cross-checked': 'two or more sources agree', illustrative: 'an example, not your lender’s rule', review: 'not yet confirmed at its source' } as const;
export const sureLine = (ms: { what: string; mark: Marked }[]) =>
  ms.map((x) => `${x.what.charAt(0).toUpperCase()}${x.what.slice(1)}: ${PLAIN_SURE[x.mark.sure]}${x.mark.sure === 'verified' && x.mark.read ? ` on ${x.mark.read.split('-').reverse().join('-')}` : ''}.`).join(' ');

/** The one thing to check next once nothing is still to answer: the least sure item the verdict rests on, else the figures typed. */
export const checkNext = (ms: { what: string; mark: Marked; check: string }[]) => {
  const worst = [...ms].sort((x, y) => SURE.indexOf(y.mark.sure) - SURE.indexOf(x.mark.sure))[0];
  return `What to check next: ${worst && worst.mark.sure !== 'verified' ? worst.check : 'the figures you typed, against your accounts'}.`;
};
