/**
 * DSCR: the statement year by year with its average and lowest year, and the loan amount or repayment period that
 * meets a target. Pure — no DOM. The method is data (engine/data/dscr.json, explained in docs/RULES.md). dscr-check.ts
 * recomputes every figure independently and nothing is returned unless both agree. A missing fact is never assumed:
 * the result lists what is needed instead of figures.
 */
import { leastWhole } from './util';
import DATA from './data/dscr.json';
import RATIOS from './data/ratios.json';
import {
  PERIOD_MONTHS, afterHoliday, beyondSchedule, balanceAt, fyOf, levelInstalment, monthAfter, months, monthsFrom, runningLoanTerms, schedule, termMonths,
  type LoanDraw, type LoanTerms, type MonthRow, type RunningTerms, type YearDebt,
} from './loan';
import { MOST } from './schedule';
import { oddHoliday, type Odd } from './odd';
import { holidayCheck, levelCheck, monthsCheck, pastCheck, planCheck, runningCheck, scheduleCheck, statementCheck, type CheckResult, type CheckRow } from './dscr-check';
import { anyLoss, assumedFirm, borrowerOf, duesAddBack, duesNeeds, LOSSES, partnersAddBack, partnersNeeds, setOffLosses, taxOn, type Dues, type LossesBefore, type Partners, type SetOffYear } from './tax';

type Data = typeof DATA;
type Options = Data['options'];
export type Component = keyof Data['components'];
/** One choice for each option in the data file. */
export type Definition = { [K in keyof Options]: keyof Options[K]['choices'] };
/** A year of figures as they appear in the borrower's projections (statement mode). */
export type YearFigures = { fy: string } & { [C in Component]?: number };

/** A projected year when the engine works out the loan's interest and the tax (planning mode). */
export interface ProjectionYear {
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
export type LoanInput = { [K in keyof LoanTerms]?: LoanTerms[K] } & { /** A tenure is turned into instalments first (`termsOf`), never read here. */ tenureMonths?: never };
export interface Target { average?: number; minimum?: number }

export interface Row { fy: string; available: number; service: number; counted: boolean; dscr?: number }
/** The Total column: cash available (A), debt service (B) and each figure, added up over the years counted. */
export interface Totals { available: number; service: number; figures: { [C in Component]?: number } }
/** The average with the last year counted left out, when that year is a part year (D-POL-25): `available` and `service`
 * are the years still counted, added up. A benchmark for the average is met only when this meets it too. */
export interface Without { fy: string; average: number; available: number; service: number }
/** `total` when any year counts; with the average by totals, the average is total A ÷ total B. */
/** `withoutFirst`: the average with the first year counted left out, when the loans' first instalments fall in it and
 * fewer than a year's (`firstPartYear`, DSCR8 A5); `withoutBoth`, without that year and the last part year too. Both are
 * kept in the working only, never tested: the first part year counts (engine/data/dscr.json `firstPartYear`, Q4, D-POL-30). */
/** The lowest year among the years counted, `skip` left out (a new unit's part first year of sales, D-POL-58), or the
 * lowest of all counted when no other year counts. Only picks among rows each worked twice; computes nothing. */
export function lowestOf(rows: { fy: string; counted: boolean; dscr?: number }[], skip?: string): { dscr: number; fy: string } | undefined {
  const used = rows.filter((r) => r.counted && r.dscr !== undefined), judged = used.filter((r) => r.fy !== skip), from = judged.length ? judged : used;
  let low: { dscr: number; fy: string } | undefined;
  for (const r of from) if (!low || (r.dscr as number) < low.dscr) low = { dscr: r.dscr as number, fy: r.fy };
  return low;
}
export interface Statement { rows: Row[]; average?: number; minimum?: { dscr: number; fy: string }; notes: string[]; total?: Totals; without?: Without; withoutFirst?: Without; withoutBoth?: Without }
/** How profit after tax is reached in a projected year (planning mode). */
/** `interestTL` is the interest charged on every term loan in the year: `interestNew` on the new term loans, `interestRunning`
 * on the loans already running whose interest is known (by their terms, or a CA's yearly figure). */
/** `interestAdded`, the part of `interestTL` added to a loan and not paid: a cost in the profit, not deducted for tax in
 * its year; `released`, added interest the year's instalments repay, deducted then (D-POL-29, s.37(4)); `taxProfit`, the
 * profit the tax sees before losses are set off: profit before tax + interestAdded − released. */
export interface ProfitYear { fy: string; pbdit: number; assetIncome: number; depreciation: number; nonCash: number; interestTL: number; interestNew: number; interestRunning: number; interestOther: number; pbt: number; interestAdded: number; released: number;
  /** A firm's partners' pay and interest above the year's Act's limits, added back for the tax (T13, LAW1b); 0 when none. */
  partnersAdded?: number;
  /** T6 (LAW1c): dues unpaid at the return's date, added back for the tax in the year they are for and taken off in the year
   * they are paid (negative then); 0 when none. */
  duesAdded?: number;
  /** The new loans' interest before the asset they buy is first put to use, paid in the year (DSCR8c, A7, T4): charged in the
   * profit, added back for the tax; and the depreciation the tax allows on all of it, added to the asset's cost. */
  beforeUse?: number; beforeUseDepreciation?: number;
  /** The depreciation the tax allows, when the projection gives one apart from the books' (`ProjectionYear.taxDepreciation`). */
  taxDepreciation?: number; taxProfit: number; tax: number; pat: number }
export type ProfitTotals = Omit<ProfitYear, 'fy'>;
/** A year before the figures start (operations start later): no instalment falls in it, and its interest is paid from the project cost. */
export interface BeforeStart { fy: string; interest: number }
/** A year's term-loan debt service taken apart (DSCR row A, point 2): the interest paid and principal repaid on the new term
 * loans and on the loans already running whose interest is known. Each pair adds up to the year's `interestTL` and
 * `principalTL`; the EMIs of loans whose interest is not known stay whole, as `existingEmis`. */
export interface DebtSplit { fy: string; interestNew: number; interestRunning: number; principalNew: number; principalRunning: number }
/** `profitTotal`: each line of the profit added up over the years counted, beside the statement's `total`. `schedule` is
 * the new loan's own (the one the solvers move); `split` takes each year's term-loan debt service apart. */
/** `losses`: each year's loss brought forward, set off and carried on, by the tax law (TAX1, D-POL-28); only when a loss
 * arises or is brought in, so a run with none is as before. The tax is on `taxable`, profit before tax less the loss set off. */
export interface Plan { schedule: YearDebt[]; years: YearFigures[]; profit: ProfitYear[]; statement: Statement; beforeStart: BeforeStart[]; split: DebtSplit[]; profitTotal?: ProfitTotals; splitTotal?: Omit<DebtSplit, 'fy'>; losses?: SetOffYear[]; /** PROVE1: odd answers, said and never refused (engine/odd.ts). */ odd?: Odd[] }
/** The repayment schedule month by month, its totals by financial year, the level instalment (EMI or principal), and the interest over the whole loan. */
/** `holiday` (DSCR8 B1), when the holiday's interest is added to the loan: the interest added, the principal repaid after
 * it, and the rate in effect over a year with each month's interest added to the balance (compounded monthly). */
export interface Amortization { months: MonthRow[]; years: YearDebt[]; level: number; totalInterest: number; holiday?: { added: number; repay: number; effectivePct: number } }
/** What stops a larger loan or a shorter repayment: the average, the lowest year, or a year with no cash to pay from. */
/** `part`: the average meets only with the last part year in it, which it must not lean on (D-POL-25). */
export type Limit = { kind: 'average'; part?: string } | { kind: 'minimum'; fy: string } | { kind: 'cash'; fy: string };
export interface AmountAnswer { amount: number; limitedBy: Limit; plan: Plan }
export interface TenureAnswer { instalments: number; plan: Plan }

/** Facts to enter or correct; no figures until they are. */
export interface Needs { needs: string[] }
/** The two computations disagree; no figures. */
export interface Blocked { blocked: string }
/** No amount or repayment period meets the target, and why. */
export interface NoAnswer { none: string }

export const PRESETS = DATA.presets;
export const BENCHMARKS = DATA.benchmarks;
/** The four choices and the names of the figures, in plain words, for screens. */
export const OPTIONS = DATA.options;
export const COMPONENTS = DATA.components;

export const PROJECTION_LABELS: Record<Exclude<keyof ProjectionYear, 'fy' | 'taxBy' | 'taxAssumed' | 'interestFromCost' | 'addedFromCost' | 'taxDepreciation' | 'lossesBefore' | 'partners' | 'dues' | 'drawings' | 'nonBusiness'>, string> = {
  pbdit: 'Profit before interest, depreciation and tax',
  assetIncome: 'Extra income from the new asset',
  depreciation: 'Depreciation',
  nonCash: 'Other non-cash charges',
  interestOther: 'Interest on other borrowings (working capital)',
  leaseRentals: 'Lease rentals',
  otherLoansInterest: 'Interest on other term loans',
  otherLoansPrincipal: 'Instalments of other term loans',
  existingEmis: DATA.components.existingEmis,
  taxPct: 'Tax rate (%)',
};
/** Debt service that planning adds to the method's: existing EMIs, in full under every method (docs/RULES.md). */
export const PLAN_SERVICE: Component[] = ['existingEmis'];
/** Cash available that planning adds to the method's: interest added to a loan, charged in the profit and never paid, so
 * added back under every method, as any charge not paid in cash (D-POL-29; it was inside `nonCash` before DSCR8). */
export const PLAN_AVAILABLE: Component[] = ['interestAdded'];
/** DRAW (D-POL-54): a proprietor's drawings, held as a negative figure so the statement adds them up with the rest; on
 * the plan only when a year has any, so a statement without them is unchanged. */
export const DRAWINGS: Component = 'drawings';
/** DRAW2 (D-POL-54): a proprietor's drawings for the year from what they take a month. The DSCR counts a year's whole
 * income, a part year's too (D-POL-05), so the whole year's drawings come off it: twelve months, flat as typed. */
export const drawingsOfYear = (month: number) => month * 12;
/** How added interest is released for tax (engine/data/dscr.json `release`, D-POL-29). */
export const RELEASE = DATA.release;
export const HOLIDAY_INTEREST_LABEL = 'Interest during the moratorium (paid each month, added to the loan, or paid in one sum at its end)';
/** The loan's facts that must be typed; the holiday's interest is optional (absent: paid, the stated assumption). */
export const LOAN_LABELS: Record<Exclude<keyof LoanTerms, 'holidayInterest' | 'alongside' | 'draws' | 'purpose'>, string> = {
  amount: 'Loan amount',
  ratePct: 'Interest rate (% per year)',
  disbursed: 'Month of first disbursement (like 2026-04)',
  moratoriumMonths: 'Moratorium before the first instalment, in months (0 if none)',
  instalments: 'Number of instalments',
  frequency: 'Instalment frequency (monthly or quarterly)',
  style: 'Instalment type (equal instalments of principal, EMI, or stepped)',
};

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** '2026-27': the second year is the first plus one. */
export const isFy = (s: string) => {
  const m = /^(\d{4})-(\d{2})$/.exec(s);
  return !!m && (Number(m[1]) + 1) % 100 === Number(m[2]);
};

/** `count` financial years from `first`: 2026-27, 2027-28, … Empty unless `first` is written like 2026-27. */
export const fyRange = (first: string, count: number): string[] =>
  isFy(first) ? Array.from({ length: Math.max(0, count) }, (_, i) => fyOf(Number(first.slice(0, 4)) + i, 4)) : [];

/** Components a definition adds up: the base ones plus whatever the chosen options add, read from the data file. */
export function componentsOf(def: Definition, data: Data = DATA): { available: Component[]; service: Component[] } {
  const adds: Component[] = [];
  for (const k of Object.keys(data.options) as (keyof Options)[]) {
    const choices = data.options[k].choices as Record<string, { adds: string[] }>;
    adds.push(...((choices[def[k] as string]?.adds ?? []) as Component[]));
  }
  return { available: [...(data.base.available as Component[]), ...adds], service: [...(data.base.service as Component[]), ...adds] };
}

// ---- Facts needed ----

function definitionNeeds(def: Definition, data: Data = DATA): string[] {
  return (Object.keys(data.options) as (keyof Options)[])
    .filter((k) => !(String(def?.[k]) in data.options[k].choices))
    .map((k) => `Choose: ${data.options[k].question}`);
}

function yearsNeeds(fys: string[]): string[] {
  const needs: string[] = [], seen = new Set<string>();
  if (!fys.length) needs.push('At least one year of figures');
  for (const fy of fys) {
    if (!isFy(fy)) needs.push(`A financial year written like 2026-27, in place of "${fy}"`);
    else if (seen.has(fy)) needs.push(`Each year once: ${fy} is entered twice`);
    seen.add(fy);
  }
  return needs;
}

function statementNeeds(years: YearFigures[], def: Definition, data: Data): string[] {
  const { available, service } = componentsOf(def, data);
  const needs = yearsNeeds(years.map((y) => y.fy));
  for (const y of years) for (const c of new Set([...available, ...service])) {
    const v = y[c], name = `${data.components[c]} for ${y.fy}`;
    if (!isNum(v)) needs.push(name);
    else if (v < 0 && c !== 'pat') needs.push(`${name}, as zero or more`);
  }
  return needs;
}

function projectionNeeds(proj: ProjectionYear[], def: Definition): string[] {
  const needs = yearsNeeds(proj.map((p) => p.fy));
  for (const p of proj) for (const k of Object.keys(PROJECTION_LABELS) as (keyof typeof PROJECTION_LABELS)[]) {
    if (k === 'leaseRentals' && def.leases !== 'yes') continue;
    // Who the borrower is sets the tax in place of a rate.
    if (k === 'taxPct' && p.taxBy !== undefined) {
      if (!borrowerOf(p.taxBy)) needs.push(`Type of borrower, for the tax in ${p.fy}`);
      needs.push(...partnersNeeds([p.fy], p.partners, p.taxBy));
      continue;
    }
    const v = p[k], name = `${PROJECTION_LABELS[k]} for ${p.fy}`;
    if (!isNum(v)) needs.push(name);
    else if (k !== 'pbdit' && v < 0) needs.push(`${name}, as zero or more`);
    else if (k === 'taxPct' && v > 100) needs.push(`${name}, as 100 or less`);
  }
  // T6 (LAW1c): the unpaid dues, one sum for the whole plan, asked again until whole.
  needs.push(...duesNeeds(proj.find((y) => y.dues)?.dues));
  return needs;
}

export function loanNeeds(l: LoanInput): string[] {
  const needs: string[] = [], L = LOAN_LABELS;
  if (!isNum(l.amount)) needs.push(L.amount); else if (l.amount <= 0) needs.push(`${L.amount}, above zero`);
  if (!isNum(l.ratePct)) needs.push(L.ratePct); else if (l.ratePct < 0) needs.push(`${L.ratePct}, zero or more`);
  if (typeof l.disbursed !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(l.disbursed)) needs.push(L.disbursed);
  if (!isNum(l.moratoriumMonths)) needs.push(L.moratoriumMonths);
  else if (!Number.isInteger(l.moratoriumMonths) || l.moratoriumMonths < 0) needs.push(`${L.moratoriumMonths}, in whole months`);
  if (!isNum(l.instalments)) needs.push(L.instalments);
  else if (!Number.isInteger(l.instalments) || l.instalments < 1) needs.push(`${L.instalments}, a whole number, one or more`);
  if (l.frequency !== 'monthly' && l.frequency !== 'quarterly') needs.push(L.frequency);
  if (l.style !== 'equal-principal' && l.style !== 'emi' && l.style !== 'stepped') needs.push(L.style);
  else if (l.style === 'emi' && l.frequency === 'quarterly') needs.push('Monthly instalments for an EMI (it is calculated monthly only), or equal instalments of principal');
  else if (l.style === 'stepped' && l.frequency === 'quarterly') needs.push('Monthly instalments for a stepped repayment (it is calculated monthly only), or equal instalments of principal');
  needs.push(...beyondSchedule(l).map((b) => b === 'rate' ? `${L.ratePct}, ${MOST.ratePct}% per year at most` : `${L.instalments}, ${MOST.tenureMonths / 12} years at most with the moratorium`));
  if (l.holidayInterest !== undefined && l.holidayInterest !== 'paid' && l.holidayInterest !== 'added' && l.holidayInterest !== 'lump') needs.push(HOLIDAY_INTEREST_LABEL);
  if (l.purpose !== undefined && l.purpose !== 'in-use' && l.purpose !== 'new-asset') needs.push(PURPOSE_LABEL);
  if (l.draws?.length) needs.push(...drawNeeds(l));
  (l.alongside?.loans ?? []).forEach((o, i) => needs.push(...loanNeeds({ ...o, alongside: undefined }).map((n) => `New term loan ${i + 2}: ${lowerFirst(n)}`)));
  (l.alongside?.running ?? []).forEach((r, i) => needs.push(...runningNeeds(r).map((n) => `Existing loan ${i + 1}: ${lowerFirst(n)}`)));
  return needs;
}
/** Draws in stages (DSCR8c, A8): each later draw's month after the first and inside the holiday, its share above zero,
 * the shares under 100% (the first draw is the rest); worked by the schedule engine, so monthly interest and repayment. */
export const DRAWS_LABEL = 'Each later disbursement: its month, after the first disbursement and within the moratorium, and its share of the loan; the shares total less than 100%';
export const PURPOSE_LABEL = 'Asset financed: already in use, or first put to use when the moratorium ends';
export function drawNeeds(l: LoanInput): string[] {
  const d = l.draws as LoanDraw[], m = l.moratoriumMonths, start = l.disbursed;
  if (!isNum(m) || typeof start !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(start)) return [];
  const bad = d.some((x) => typeof x?.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month) || !isNum(x.pct) || x.pct <= 0
    || monthsFrom(start, x.month) < 1 || monthsFrom(start, x.month) >= m);
  if (bad || d.reduce((a, x) => a + x.pct, 0) >= 100) return [DRAWS_LABEL];
  return [];
}
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** What a loan already running needs, given by its terms (DSCR row A, point 3). */
export const RUNNING_LABELS = {
  amount: 'Original loan amount, or outstanding balance today',
  ratePct: 'Interest rate (% per year)',
  start: 'Month of first disbursement (like 2024-04)',
  tenureMonths: 'Total tenure in months, including the moratorium',
  holidayMonths: 'Moratorium before its first instalment, in months (0 if none)',
  style: 'Repayment method (EMI, or equal principal every month or quarter)',
};
const isMonth = (t: unknown): t is string => typeof t === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(t);

export function runningNeeds(r: Partial<RunningTerms>): string[] {
  const needs: string[] = [], L = RUNNING_LABELS, hasA = isNum(r.amount), hasB = isNum(r.balance);
  if (!hasA && !hasB) needs.push(L.amount);
  else if (hasA && hasB) needs.push('Original loan amount or outstanding balance today, not both');
  else if (hasA && (r.amount as number) <= 0) needs.push('Original loan amount, above zero');
  else if (hasB && (r.balance as number) <= 0) needs.push('Outstanding balance today, above zero: a loan fully repaid is not an existing loan');
  if (!isNum(r.ratePct)) needs.push(L.ratePct); else if (r.ratePct < 0) needs.push(`${L.ratePct}, zero or more`);
  if (!isMonth(r.start)) needs.push(L.start);
  const whole = (v: unknown, least: number): v is number => isNum(v) && Number.isInteger(v) && v >= least;
  if (!isNum(r.holidayMonths)) needs.push(L.holidayMonths); else if (!whole(r.holidayMonths, 0)) needs.push(`${L.holidayMonths}, in whole months`);
  if (!isNum(r.tenureMonths)) needs.push(L.tenureMonths); else if (!whole(r.tenureMonths, 1)) needs.push(`${L.tenureMonths}, in whole months`);
  const okFreq = r.frequency === 'monthly' || r.frequency === 'quarterly', okStyle = r.style === 'emi' || r.style === 'equal-principal';
  if (!okFreq || !okStyle || (r.style === 'emi' && r.frequency === 'quarterly')) needs.push(L.style);
  if (r.holidayInterest !== undefined && r.holidayInterest !== 'paid' && r.holidayInterest !== 'added') needs.push(HOLIDAY_INTEREST_LABEL);
  if (needs.length) return needs;
  const per = PERIOD_MONTHS[r.frequency as 'monthly' | 'quarterly'], after = (r.tenureMonths as number) - (r.holidayMonths as number);
  if (after < per || after % per) return [`${L.tenureMonths}: the months after the moratorium must make whole ${per === 3 ? 'quarters' : 'months'}, one or more`];
  if (!hasB) return [];
  // A balance today: the loan must have been drawn by this month and not yet repaid on its own schedule.
  if (!isMonth(r.asOf)) return ['This month, for the balance today'];
  const k = monthsFrom(r.start as string, r.asOf);
  if (k < 0) return [`${L.start}: before this month, for a balance today`];
  const t = runningLoanTerms({ ...(r as RunningTerms), balance: undefined, amount: 1 });
  return balanceAt(t, k) > 0 ? [] : [`${L.tenureMonths}: on these terms it would be repaid by now`];
}

export function targetNeeds(t: Target): string[] {
  if (t.average === undefined && t.minimum === undefined) return ['A benchmark DSCR for the average, the lowest year, or both'];
  const needs: string[] = [];
  for (const [k, name] of [['average', 'Benchmark for the average'], ['minimum', 'Benchmark for the lowest year']] as const) {
    const v = t[k];
    if (v === undefined) continue;
    if (!isNum(v)) needs.push(name);
    else if (v < 1) needs.push(`${name}, 1.00 or more: below 1 the earnings would not cover the debt service`);
  }
  return needs;
}

/** A year the loan runs into with no projection for it, as the engine asks it; and the year back from those words. */
export const coverageNeed = (fy: string) => `Projections for ${fy}: the loan is still running then`;
export const coverageYear = (need: string) => /^Projections for (\d{4}-\d{2}): the loan is still running then$/.exec(need)?.[1];

function coverageNeeds(debt: YearDebt[], proj: ProjectionYear[]): string[] {
  const have = new Set(proj.map((p) => p.fy));
  return debt.filter((d) => (d.interest > 0 || d.principal > 0) && !have.has(d.fy)).map((d) => coverageNeed(d.fy));
}

// ---- The two computations must agree ----

const money = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
const ratio = (a?: number, b?: number) =>
  a === undefined || b === undefined ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const blocked = (where: string): Blocked => ({ blocked: `The two independent calculations do not agree on ${where}, so no figures are shown.` });
/** A year's DSCRs agree to a billionth, or by the cash they part by against the profit it is worked from (PROVE2): with
 * no sales and a ₹1 loan (the largest loan's first try), the engine's cash, profit after tax with ₹23 lakh of interest
 * and depreciation added back, rounds to ₹0.0000000002 and the check's is nil; over 18 paise of service that crumb is a
 * DSCR of 0.0000000013, past a billionth. Cash parted by under a millionth of a millionth of the profit is its last
 * digits rounding; on a usual loan that is tighter than a billionth of the DSCR, which caught this row's drift (₹0.00035). */
const yearRatio = (a: Row, b: CheckRow) => ratio(a.dscr, b.dscr) || (a.dscr !== undefined && b.dscr !== undefined
  && Math.abs(a.dscr - b.dscr) * Math.min(a.service, b.service) <= 1e-12 * Math.max(Math.abs(b.pbt ?? 0), Math.abs(a.available), Math.abs(b.available)));

function disagreement(s: Statement, c: CheckResult): string {
  if (s.rows.length !== c.rows.length) return 'the number of years';
  for (let i = 0; i < s.rows.length; i++) {
    const a = s.rows[i], b = c.rows[i];
    if (a.fy !== b.fy || a.counted !== b.counted || !money(a.available, b.available) || !money(a.service, b.service) || !yearRatio(a, b)) return a.fy;
  }
  if (!ratio(s.average, c.average)) return 'the average';
  if (s.without?.fy !== c.without?.fy || !ratio(s.without?.average, c.without?.average)) return 'the average without the last part year';
  if (s.withoutFirst?.fy !== c.withoutFirst?.fy || !ratio(s.withoutFirst?.average, c.withoutFirst?.average)) return 'the average without the first part year';
  if (s.withoutBoth?.fy !== c.withoutBoth?.fy || !ratio(s.withoutBoth?.average, c.withoutBoth?.average)) return 'the average without both part years';
  if (!s.total !== !c.total || (s.total && c.total && (!money(s.total.available, c.total.available) || !money(s.total.service, c.total.service)))) return 'the totals';
  // Either computation may pick a different year when two years tie; the lowest value must agree either way.
  if (!ratio(s.minimum?.dscr, c.minimum?.dscr) || (s.minimum && !ratio(c.rows.find((r) => r.fy === s.minimum?.fy)?.dscr, c.minimum?.dscr))) return 'the lowest year';
  return '';
}

// ---- Statement ----

export const meanOf = (def: Definition, rs: Row[]) =>
  def.average === 'totals' ? rs.reduce((t, r) => t + r.available, 0) / rs.reduce((t, r) => t + r.service, 0) : rs.reduce((t, r) => t + (r.dscr as number), 0) / rs.length;

/** `extra`: debt service paid in full beside the method's own, like existing EMIs; a year paying it has instalments.
 * `part`: the year the loans' last instalments fall in, when fewer than a year's (`lastPartYear`); when it is the last year
 * counted, the average without it is kept beside the average (D-POL-25, engine/data/dscr.json `lastPartYear`). */
function computeStatement(years: YearFigures[], def: Definition, data: Data, extra: Component[] = [], part?: string, more: Component[] = [], first?: string, tenure?: Set<string>): Statement {
  const { service } = componentsOf(def, data), available = [...componentsOf(def, data).available, ...more];
  const add = (y: YearFigures, cs: Component[]) => cs.reduce((s, c) => s + (y[c] as number), 0);
  const rows: Row[] = years.map((y) => {
    const a = add(y, available), s = add(y, [...service, ...extra]);
    const instalments = add(y, ['principalTL', ...extra]);
    const own = !tenure || tenure.has(y.fy);
    return { fy: y.fy, available: a, service: s, counted: own && (def.years === 'repayment' ? instalments > 0 : s > 0), dscr: s > 0 ? a / s : undefined };
  });
  const used = rows.filter((r) => r.counted), notes: string[] = [];
  for (const r of used) if (r.available <= 0) notes.push(`Cash available is nil or negative in ${r.fy}.`);
  if (!used.length) {
    notes.push(`No year has ${def.years === 'repayment' ? 'a term-loan instalment' : 'interest or instalments due'}, so there is no average or lowest year.`);
    return { rows, notes };
  }
  // The Total column: each figure over the years counted, and A and B as the sums of their rows.
  const figures: Totals['figures'] = {};
  years.forEach((y, i) => {
    if (!rows[i].counted) return;
    for (const c of Object.keys(data.components) as Component[]) if (isNum(y[c])) figures[c] = (figures[c] ?? 0) + y[c];
  });
  const total: Totals = { available: used.reduce((t, r) => t + r.available, 0), service: used.reduce((t, r) => t + r.service, 0), figures };
  const average = meanOf(def, used);
  const low = used.reduce((m, r) => ((r.dscr as number) < (m.dscr as number) ? r : m));
  const rest = used.slice(0, -1), without: Without | undefined = part && data.lastPartYear.rule === 'both' && used.at(-1)?.fy === part && rest.length
    ? { fy: part, average: meanOf(def, rest), available: rest.reduce((t, r) => t + r.available, 0), service: rest.reduce((t, r) => t + r.service, 0) } : undefined;
  const leave = (rs: Row[], fy: string): Without => ({ fy, average: meanOf(def, rs), available: rs.reduce((t, r) => t + r.available, 0), service: rs.reduce((t, r) => t + r.service, 0) });
  const withoutFirst = first && used[0].fy === first && used.length > 1 ? leave(used.slice(1), first) : undefined;
  const withoutBoth = withoutFirst && without && used.length > 2 ? leave(used.slice(1, -1), `${first} and ${part}`) : undefined;
  return {
    rows, average, minimum: { dscr: low.dscr as number, fy: low.fy }, notes, total, ...(without ? { without } : {}),
    ...(withoutFirst ? { withoutFirst } : {}), ...(withoutBoth ? { withoutBoth } : {}),
  };
}

/** Where the Total column does not add up: A and B against the sums of their lines' totals, or '' when it does. */
function totalsOff(s: Statement, def: Definition, data: Data, extra: Component[] = [], more: Component[] = []): string {
  if (!s.total) return '';
  const { service } = componentsOf(def, data), available = [...componentsOf(def, data).available, ...more], f = s.total.figures;
  const sum = (cs: Component[]) => cs.reduce((t, c) => t + (f[c] ?? 0), 0);
  return money(sum(available), s.total.available) && money(sum([...service, ...extra]), s.total.service) ? '' : 'the totals';
}

/** DSCR from the borrower's own yearly figures. `data` is for tests only. */
export function dscrStatement(years: YearFigures[], def: Definition, data: Data = DATA): Statement | Needs | Blocked {
  const needs = [...definitionNeeds(def, data), ...statementNeeds(years, def, data)];
  if (needs.length) return { needs };
  const s = computeStatement(years, def, data);
  const where = disagreement(s, statementCheck(years, def)) || totalsOff(s, def, data);
  return where ? blocked(where) : s;
}

// ---- Planning: the engine works out the loan's interest and the tax ----

/** Where the yearly schedule and its closed-form check part, or '' when they agree. */
function scheduleDisagrees(debt: YearDebt[], check: YearDebt[]): string {
  for (let i = 0; i < Math.max(debt.length, check.length); i++) {
    const a = debt[i], b = check[i];
    if (!a || !b || a.fy !== b.fy || !money(a.interest, b.interest) || !money(a.principal, b.principal) || !money(a.closing, b.closing) || !money(a.added ?? 0, b.added ?? 0))
      return `the loan schedule${a ? ` in ${a.fy}` : ''}`;
  }
  return '';
}

/** The first year of figures, when given, must be a financial year. */
const startNeeds = (start?: string) =>
  start === undefined || isFy(start) ? [] : [`The first year of figures written like 2026-27, in place of "${start}"`];

/**
 * `start`: the first year with figures, when operations start after the loan is drawn. The years before it must have no
 * instalment; their interest is taken as paid from the project cost (capitalised), and they are left out of the statement.
 */
/** Each loan's yearly debt added up by financial year: interest charged, principal repaid, interest added and not paid. */
interface YearSum { interest: number; principal: number; added: number }
function sumByFy(lists: YearDebt[][]): Map<string, YearSum> {
  const out = new Map<string, YearSum>();
  for (const l of lists) for (const d of l) {
    const t = out.get(d.fy) ?? { interest: 0, principal: 0, added: 0 };
    t.interest += d.interest; t.principal += d.principal; t.added += d.added ?? 0;
    out.set(d.fy, t);
  }
  return out;
}
const NONE: YearSum = { interest: 0, principal: 0, added: 0 };

/**
 * Each year's added interest repaid and deducted for tax, over every loan (D-POL-29): each loan's own release by its
 * schedule (`released`, engine/loan.ts), less `cost`, its added interest that went into the project's cost, which the
 * instalments repay first as it was added first and which is never deducted as interest.
 */
/** The share of a year's depreciation the tax allows on an asset first put to use in a month (`year`, `month` 1 to 12): half
 * when fewer than 180 days remain to 31 March (Income-tax Act 1961, s.32(1), second proviso; dscr.json `beforeUse`), else
 * whole. The DSCR's interest before use and the project report's first year of sales read it (SIM1p). */
export function firstUseShare(year: number, month: number): number {
  // Days from the first of the month of use to 31 March: under 180 from November on.
  const days = (Date.UTC(month <= 3 ? year : year + 1, 3, 1) - Date.UTC(year, month - 1, 1)) / 86400000;
  return days < DATA.beforeUse.halfBelowDays ? 0.5 : 1;
}

/**
 * The new loans' interest before the asset they buy is first put to use (DSCR8c, A7; docs/LAWS-DRAFT.md T4; dscr.json
 * `beforeUse`), when a loan's purpose is a new asset, put to use when its holiday ends: the holiday's interest paid in each
 * year (`paid`), which the tax adds back; all of it, paid, added or owed, goes to the asset's cost, and the tax deducts
 * only its depreciation (`dep`), written down from the year of use. The own loan's interest already in the project's cost
 * (`interestFromCost`, `addedFromCost`) is left there. Each loan's added interest is never deducted as repaid (`never`).
 */
function beforeUse(loans: LoanTerms[], proj: ProjectionYear[]): { paid: Map<string, number>; dep: Map<string, number>; never: boolean[] } {
  const first = proj[0]?.fy ?? '', paid = new Map<string, number>(), dep = new Map<string, number>(), add = (m: Map<string, number>, fy: string, v: number) => m.set(fy, (m.get(fy) ?? 0) + v);
  const never = loans.map((t) => t.purpose === 'new-asset' && t.moratoriumMonths > 0);
  loans.forEach((t, i) => {
    if (!never[i]) return;
    const by = new Map<string, { interest: number; added: number }>();
    for (const m of months(t).slice(0, t.moratoriumMonths)) {
      if (m.fy < first) continue;
      const x = by.get(m.fy) ?? { interest: 0, added: 0 };
      by.set(m.fy, { interest: x.interest + m.interest, added: x.added + (m.added ?? 0) });
    }
    let cost = 0;
    for (const [fy, x] of by) {
      const y = i === 0 ? proj.find((p) => p.fy === fy) : undefined, added = y?.addedFromCost ?? 0, fromCost = (y?.interestFromCost ?? 0) - added;
      const p = Math.max(0, x.interest - x.added - fromCost), a = Math.max(0, x.added - added);
      if (p > 0) add(paid, fy, p);
      cost += p + a;
    }
    const use = monthAfter(t.disbursed, t.moratoriumMonths), from = fyOf(use.year, use.month), rate = DATA.beforeUse.depreciationPct / 100, share = firstUseShare(use.year, use.month);
    let left = cost;
    proj.filter((y) => y.fy >= from).forEach((y, j) => {
      const d = left * rate * (j === 0 ? share : 1);
      left -= d;
      if (d > 0) add(dep, y.fy, d);
    });
  });
  return { paid, dep, never };
}

function sumReleased(loans: { l: YearDebt[]; cost: number }[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const { l, cost } of loans) {
    let left = cost;
    for (const d of l) {
      const r = d.released ?? 0, skip = Math.min(left, r);
      left -= skip;
      if (r - skip > 0) out.set(d.fy, (out.get(d.fy) ?? 0) + r - skip);
    }
  }
  return out;
}

/**
 * `start`: the first year with figures, when operations start after the loan is drawn. The years before it must have no
 * instalment; their interest is taken as paid from the project cost (capitalised), and they are left out of the statement.
 * Beside the loan the solvers move, `loan.alongside` adds more new term loans, each on its own schedule, and loans already
 * running by their terms (DSCR row A): every one's interest is charged in the profit and added back, and every one's
 * principal is debt service. A running loan counts in the years the projections give; its years before them are past.
 */
function plan(all: ProjectionYear[], loan: LoanTerms, def: Definition, start?: string): Plan | Needs | Blocked {
  const extra = loan.alongside?.loans ?? [], runningTerms = (loan.alongside?.running ?? []).map(runningLoanTerms);
  const own = { ...loan, alongside: undefined }, debt = schedule(own), news = [debt, ...extra.map(schedule)], runs = runningTerms.map(schedule);
  const proj = start ? all.filter((y) => y.fy >= start) : all;
  const early = start ? news.flat().filter((d) => d.fy < start) : [];
  const due = [...new Set(early.filter((d) => d.principal > 0).map((d) => d.fy))].map((fy) => `Figures for ${fy}: an instalment falls due then`);
  if (due.length) return { needs: due };
  const needs = [...new Set(news.flatMap((n) => coverageNeeds(n.filter((d) => !start || d.fy >= start), proj)))];
  if (needs.length) return { needs };
  const check = runningCheck(loan.alongside?.running ?? []);
  const off = [own, ...extra].map((t, i) => scheduleDisagrees(news[i], scheduleCheck(t))).find(Boolean)
    || (runningTerms.some((t, i) => !money(t.amount, check[i].amount)) ? 'an existing loan' : '')
    || runningTerms.map((_, i) => scheduleDisagrees(runs[i], scheduleCheck(check[i]))).find(Boolean);
  if (off) return blocked(off);
  const newBy = sumByFy(news), runBy = sumByFy(runs);
  // The added interest each year's instalments repay, the part the tax may deduct (D-POL-29): what went into the project's
  // cost before the figures start (the years before `start`, and the own loan's `addedFromCost`) is spread with the
  // preliminary expenses and is never deducted again; added earliest, it is the first the instalments repay.
  const fromCost = proj.reduce((t, y) => t + (y.addedFromCost ?? 0), 0), first = proj[0]?.fy ?? '';
  const use = beforeUse([own, ...extra], proj);
  const releasedBy = sumReleased([...news.map((l, i) => ({ l, cost: use.never[i] ? Infinity : l.filter((d) => d.fy < first).reduce((t, d) => t + (d.added ?? 0), 0) + (i ? 0 : fromCost) })), ...runs.map((l) => ({ l, cost: 0 }))]);
  const profit: ProfitYear[] = [], split: DebtSplit[] = [];
  const dues = proj.find((y) => y.dues)?.dues;
  const parts = proj.map((y) => {
    const p = y as Required<ProjectionYear>, n = newBy.get(y.fy) ?? NONE, u = runBy.get(y.fy) ?? NONE;
    const interestNew = n.interest - (y.interestFromCost ?? 0), interestRunning = u.interest + p.otherLoansInterest;
    const interestTL = interestNew + interestRunning, principalTL = n.principal + u.principal + p.otherLoansPrincipal;
    // The holiday's interest added to a loan in the year, not paid (D-POL-13, D-POL-29): a cost in the profit, not deducted
    // for tax until the instalments repay it, added back to the cash available on its own line, and no debt service.
    const addedNew = n.added - (y.addedFromCost ?? 0), added = addedNew + u.added, released = releasedBy.get(y.fy) ?? 0;
    // Existing EMIs are not split into interest and principal, so none of their interest is set against tax (errs low).
    const pbt = p.pbdit + p.assetIncome - p.depreciation - p.nonCash - interestTL - p.interestOther, booked = pbt + added - released;
    // A firm's partners paid above the year's Act's limits (T13, LAW1b): the part above is added back for the tax only.
    // T6 (LAW1c): dues unpaid at the return's date, back in the year they are for and off in the year paid; before the
    // partners' book profit, which the Act works out after them.
    const duesAdded = duesAddBack(y.fy, dues), seen = booked + duesAdded;
    const withPartners = seen + partnersAddBack(y.fy, seen, y.partners, y.taxBy), partnersAdded = withPartners - seen, beforeUsePaid = use.paid.get(y.fy) ?? 0, beforeUseDep = use.dep.get(y.fy) ?? 0;
    // The tax's own depreciation, where it differs from the books': the books' is added back and the tax's deducted.
    const taxDep = y.taxDepreciation ?? p.depreciation, taxProfit = withPartners + beforeUsePaid - beforeUseDep + p.depreciation - taxDep;
    return { y, p, n, u, interestNew, interestRunning, interestTL, principalTL, addedNew, added, released, pbt, taxProfit, partnersAdded, duesAdded, beforeUsePaid, beforeUseDep, taxDep };
  });
  // A loss is carried forward and set off as the tax law allows (TAX1, D-POL-28), on the profit the tax sees, and the tax
  // is on what is left.
  const apart = proj.some((y) => y.taxDepreciation !== undefined);
  const before = lossesBeforeOf(all), losses = setOffLosses(parts.map((x) => ({ fy: x.y.fy, pbt: x.taxProfit, depreciation: x.taxDep + x.beforeUseDep, other: x.y.nonBusiness ?? 0 })), before);
  const drawn = proj.some((y) => (y.drawings ?? 0) > 0);
  const years: YearFigures[] = parts.map(({ y, p, n, u, interestNew, interestRunning, interestTL, principalTL, addedNew, added, released, pbt, taxProfit, partnersAdded, duesAdded, beforeUsePaid, beforeUseDep, taxDep }, i) => {
    const taxable = losses[i].taxable;
    const by = borrowerOf(y.taxBy), tax = by ? taxOn(taxable, by) : y.taxAssumed ? taxOn(taxable, assumedFirm(p.taxPct)) : taxable > 0 ? taxable * p.taxPct / 100 : 0, pat = pbt - tax;
    profit.push({ fy: y.fy, pbdit: p.pbdit, assetIncome: p.assetIncome, depreciation: p.depreciation, nonCash: p.nonCash, interestTL, interestNew, interestRunning, interestOther: p.interestOther, pbt, interestAdded: added, released, partnersAdded, ...(proj.some((x) => x.dues) ? { duesAdded } : {}), ...(use.never.some(Boolean) ? { beforeUse: beforeUsePaid, beforeUseDepreciation: beforeUseDep } : {}), ...(apart ? { taxDepreciation: taxDep } : {}), taxProfit, tax, pat });
    split.push({ fy: y.fy, interestNew: interestNew - addedNew, interestRunning: interestRunning - u.added, principalNew: n.principal, principalRunning: u.principal + p.otherLoansPrincipal });
    return {
      fy: y.fy, pat, depreciation: p.depreciation, nonCash: p.nonCash, interestAdded: added, interestTL: interestTL - added, principalTL, interestOther: p.interestOther, existingEmis: p.existingEmis,
      ...(isNum(y.leaseRentals) ? { leaseRentals: y.leaseRentals } : {}),
      ...(drawn ? { drawings: -(y.drawings ?? 0) } : {}),
    };
  });
  const part = lastPartYear([own, ...extra], runningTerms, proj), firstPart = firstPartYear([own, ...extra], runs, proj);
  // The years of the new loans' tenure (A10, D-POL-30): by the method's years, those the new loans pay an instalment in,
  // or any of their service; a year only a loan already running pays in, or the holiday's, is not counted.
  const tenure = new Set(split.filter((x) => x.principalNew > 0 || (def.years !== 'repayment' && x.interestNew > 0)).map((x) => x.fy));
  const more = drawn ? [...PLAN_AVAILABLE, DRAWINGS] : PLAN_AVAILABLE;
  const statement = computeStatement(years, def, DATA, PLAN_SERVICE, part, more, firstPart, tenure), pc = planCheck(proj, loan, def, before);
  const profitTotal = statement.total ? profitTotalOf(profit, statement) : undefined;
  const splitTotal = statement.total ? splitTotalOf(split, statement) : undefined;
  const where = disagreement(statement, pc) || totalsOff(statement, def, DATA, PLAN_SERVICE, more)
    || profit.map((x, i) => (money(x.pbt, pc.rows[i]?.pbt ?? NaN) && money(x.released, pc.rows[i]?.released ?? NaN) && money(x.tax, pc.rows[i]?.tax ?? NaN) ? '' : `the tax in ${x.fy}`)).find(Boolean)
    || losses.map((x, i) => (money(x.taxable, pc.rows[i]?.taxable ?? NaN) && money(x.carried, pc.rows[i]?.carried ?? NaN) && money(x.lapsed, pc.rows[i]?.lapsed ?? NaN) ? '' : `the loss carried forward in ${x.fy}`)).find(Boolean)
    || split.map((x, i) => (money(x.interestRunning, pc.rows[i]?.interestRunning ?? NaN) && money(x.principalRunning, pc.rows[i]?.principalRunning ?? NaN) ? '' : `the existing loans in ${x.fy}`)).find(Boolean)
    || profitTotalOff(profitTotal, statement, pc) || splitTotalOff(splitTotal, statement);
  // PROVE1 (rule 16): a holiday past the longest whole loan is said once beside the answer, never refused (engine/odd.ts).
  const odd = [own, ...extra].map((l, i) => oddHoliday(l.moratoriumMonths, extra.length ? `New term loan ${i + 1}` : undefined)).filter((o): o is Odd => !!o);
  if (odd.length) statement.notes = [...statement.notes, ...odd.map((o) => o.text)];
  return where ? blocked(where) : {
    schedule: debt, years, profit, statement, split, beforeStart: beforeStartOf(early), ...(profitTotal ? { profitTotal } : {}), ...(splitTotal ? { splitTotal } : {}),
    ...(anyLoss(losses) ? { losses } : {}), ...(odd.length ? { odd } : {}),
  };
}

/** The losses brought into the first year: from the first year that carries them, or none (a stated assumption). */
export const lossesBeforeOf = (proj: ProjectionYear[]): LossesBefore => proj.find((y) => y.lossesBefore)?.lossesBefore ?? {};

/** What a loss brought in still needs: a year it arose in, before the first year, for each amount above nil. */
export const lossesBeforeNeeds = (proj: ProjectionYear[]): string[] => [...lossesNeedsOf(lossesBeforeOf(proj), proj[0]?.fy),
  ...(proj.some((y) => y.nonBusiness !== undefined && !(isNum(y.nonBusiness) && y.nonBusiness >= 0)) ? ['The rent or interest inside the profit, as zero or more'] : [])];
/** The same on the losses alone, `first` the year they are brought into (the CMA's estimate year, TAX1). */
export function lossesNeedsOf(b: LossesBefore, first?: string): string[] {
  const needs: string[] = [];
  for (const x of b.business ?? []) {
    if (!isNum(x.amount) || x.amount < 0) needs.push('The business loss brought forward, as zero or more');
    else if (x.amount > 0 && !(/^\d{4}-\d{2}$/.test(x.fy ?? '') && (!first || x.fy < first))) needs.push(`The year the business loss of ${x.amount} arose, before ${first ?? 'the first year'}`);
  }
  if (b.depreciation !== undefined && !(isNum(b.depreciation) && b.depreciation >= 0)) needs.push('The unabsorbed depreciation brought forward, as zero or more');
  return needs;
}
/** The years a business loss may be carried forward (eight, as both Acts allow). */
export const BUSINESS_LOSS_YEARS = LOSSES.businessYears;

/**
 * The year the new term loans' last instalments fall in, when it is a part year (D-POL-25): the latest year a new loan
 * pays an instalment in, the last year of the tenure counted (A10), where every loan paying its last there, new or
 * running, pays fewer than a year's, and no yearly figure of other debt (existing EMIs, other loans' principal) falls;
 * undefined otherwise. Counted month by month from each loan's terms.
 */
function lastPartYear(fresh: LoanTerms[], running: LoanTerms[], proj: ProjectionYear[]): string | undefined {
  const loans = [...fresh, ...running], paid = loans.map((t) => {
    const p = PERIOD_MONTHS[t.frequency], at = (j: number) => { const m = monthAfter(t.disbursed, t.moratoriumMonths + j * p - 1); return fyOf(m.year, m.month); };
    const fy = at(t.instalments);
    let n = 0;
    for (let j = t.instalments; j >= 1 && at(j) === fy; j--) n++;
    return { fy, n, full: 12 / p };
  });
  const fy = paid.slice(0, fresh.length).map((x) => x.fy).sort().at(-1), y = proj.find((x) => x.fy === fy);
  if (!fy || !y || (y.existingEmis ?? 0) > 0 || (y.otherLoansPrincipal ?? 0) > 0) return undefined;
  return paid.every((x) => x.fy !== fy || x.n < x.full) ? fy : undefined;
}

/**
 * The year the new term loans' first instalments fall in, when it is a part year (DSCR8 A5): the earliest year any new
 * loan pays an instalment in, where every new loan paying one there pays its first and fewer than a year's, no loan
 * already running repays principal then, and no yearly figure of other debt (existing EMIs, other loans' principal)
 * falls; undefined otherwise. Counted month by month from each loan's terms, as `lastPartYear`.
 */
function firstPartYear(loans: LoanTerms[], runs: YearDebt[][], proj: ProjectionYear[]): string | undefined {
  const paid = loans.map((t) => {
    const p = PERIOD_MONTHS[t.frequency], at = (j: number) => { const m = monthAfter(t.disbursed, t.moratoriumMonths + j * p - 1); return fyOf(m.year, m.month); };
    const fy = at(1);
    let n = 0;
    for (let j = 1; j <= t.instalments && at(j) === fy; j++) n++;
    return { fy, n, full: 12 / p };
  });
  const fy = paid.map((x) => x.fy).sort()[0], y = proj.find((x) => x.fy === fy);
  if (!fy || !y || (y.existingEmis ?? 0) > 0 || (y.otherLoansPrincipal ?? 0) > 0 || runs.some((r) => r.some((d) => d.fy === fy && d.principal > 0))) return undefined;
  return paid.every((x) => x.fy !== fy || x.n < x.full) ? fy : undefined;
}

/** The years before the figures start, each year's interest on the new term loans added up. */
function beforeStartOf(early: YearDebt[]): BeforeStart[] {
  const by = new Map<string, number>();
  for (const d of early) by.set(d.fy, (by.get(d.fy) ?? 0) + d.interest);
  return [...by].map(([fy, interest]) => ({ fy, interest }));
}

/** Each line of the profit added up over the years the statement counts. */
function profitTotalOf(profit: ProfitYear[], s: Statement): ProfitTotals {
  const t: ProfitTotals = { pbdit: 0, assetIncome: 0, depreciation: 0, nonCash: 0, interestTL: 0, interestNew: 0, interestRunning: 0, interestOther: 0, pbt: 0, interestAdded: 0, released: 0, partnersAdded: 0, ...(profit.some((y) => y.duesAdded !== undefined) ? { duesAdded: 0 } : {}), ...(profit.some((y) => y.beforeUse !== undefined) ? { beforeUse: 0, beforeUseDepreciation: 0 } : {}), ...(profit.some((y) => y.taxDepreciation !== undefined) ? { taxDepreciation: 0 } : {}), taxProfit: 0, tax: 0, pat: 0 };
  profit.forEach((y, i) => {
    if (s.rows[i]?.counted) for (const k of Object.keys(t) as (keyof ProfitTotals)[]) t[k] = (t[k] ?? 0) + (y[k] ?? 0);
  });
  return t;
}

/** The split added up over the years the statement counts. */
function splitTotalOf(split: DebtSplit[], s: Statement): Omit<DebtSplit, 'fy'> {
  const t = { interestNew: 0, interestRunning: 0, principalNew: 0, principalRunning: 0 };
  split.forEach((y, i) => {
    if (s.rows[i]?.counted) for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += y[k];
  });
  return t;
}

/** Where the split's totals do not make up the statement's term-loan totals, or ''. */
function splitTotalOff(t: Omit<DebtSplit, 'fy'> | undefined, s: Statement): string {
  const f = s.total?.figures;
  if (!t || !f) return '';
  const ok = (a: number, b: number | undefined) => b === undefined || money(a, b);
  return ok(t.interestNew + t.interestRunning, f.interestTL) && ok(t.principalNew + t.principalRunning, f.principalTL) ? '' : 'the term loans\' totals';
}

/**
 * Where the profit's totals do not hold, or '': profit before tax and the tax against the check's own loop, and the
 * lines against each other (profit before tax from its lines, profit after tax from it, as in the statement).
 */
function profitTotalOff(t: ProfitTotals | undefined, s: Statement, c: CheckResult): string {
  if (!t) return '';
  const pbt = t.pbdit + t.assetIncome - t.depreciation - t.nonCash - t.interestTL - t.interestOther;
  return money(t.pbt, c.total?.pbt ?? NaN) && money(t.tax, c.total?.tax ?? NaN) && money(pbt, t.pbt) && money(t.pbt + t.interestAdded - t.released + (t.partnersAdded ?? 0) + (t.duesAdded ?? 0) + (t.beforeUse ?? 0) - (t.beforeUseDepreciation ?? 0) + t.depreciation - (t.taxDepreciation ?? t.depreciation), t.taxProfit) && money(t.pbt - t.tax, t.pat)
    && money(t.pat, s.total?.figures.pat ?? NaN) ? '' : 'the totals';
}

/** DSCR from projections and loan terms: the engine works out the loan's interest, the profit after tax and the DSCR. */
export function planStatement(proj: ProjectionYear[], loan: LoanInput, def: Definition, start?: string): Plan | Needs | Blocked {
  const needs = [...definitionNeeds(def), ...loanNeeds(loan), ...projectionNeeds(proj, def), ...startNeeds(start), ...lossesBeforeNeeds(proj)];
  return needs.length ? { needs } : plan(proj, loan as LoanTerms, def, start);
}

// ---- Past years, from the books (DSCR row B) ----

/**
 * A year already closed, as its books give it: the profit and loss account and the cash flow statement. Never worked
 * from the plan: its own interest, tax and repayments. Absent figures are needed, except the two below.
 */
export interface PastYear {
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
/** A past year's profit as the statement shows it: profit before interest, depreciation and tax put back together from
 * the books' lines, the finance cost split into term loans and the rest, and whether that split was assumed. */
export interface PastProfit { fy: string; pbdit: number; depreciation: number; nonCash: number; financeCost: number; interestTL: number; interestOther: number; pbt: number; tax: number; pat: number; splitAssumed: boolean }
/** The past years' own statement: its average and lowest year are the past's, apart from the projected years'. */
export interface Past { years: YearFigures[]; profit: PastProfit[]; statement: Statement }

/** How many past years the page asks for (Rahul: the last three, like 2023-24 to 2025-26). */
export const PAST_MOST = 3;
export const PAST_LABELS = {
  pbt: 'Profit before tax',
  tax: 'Tax, current and deferred',
  depreciation: 'Depreciation',
  financeCost: 'Finance cost (all interest)',
  interestTL: 'Interest on term loans',
  interestOther: 'Interest on working capital',
  principalTL: 'Term-loan principal repaid',
  nonCash: 'Other non-cash charges',
  leaseRentals: 'Lease rentals',
};

/** What past years need; `before`, the first projected year, which every past year must come before. */
export function pastNeeds(past: PastYear[], def: Pick<Definition, 'leases'>, before?: string): string[] {
  const needs = yearsNeeds(past.map((p) => p.fy)), L = PAST_LABELS;
  for (const p of past) {
    if (before && isFy(p.fy) && p.fy >= before) needs.push(`A past year before ${before}, the first projected year, in place of ${p.fy}`);
    const at = (name: string) => `${name} for ${p.fy}`;
    for (const k of ['pbt', 'tax'] as const) if (!isNum(p[k])) needs.push(at(L[k]));
    const keys = ['depreciation', 'principalTL', ...(def.leases === 'yes' ? ['leaseRentals'] as const : [])] as const;
    for (const k of keys) {
      const v = p[k];
      if (!isNum(v)) needs.push(at(L[k])); else if (v < 0) needs.push(`${at(L[k])}, as zero or more`);
    }
    for (const k of ['nonCash', 'interestTL', 'interestOther', 'financeCost'] as const) {
      const v = p[k];
      if (v === undefined) continue;
      if (!isNum(v) || v < 0) needs.push(`${at(L[k])}, as zero or more`);
    }
    // The interest: the finance cost whole, or its two parts (REV7: term loans and working capital, asked apart).
    if (p.financeCost === undefined) {
      if (p.interestTL === undefined) needs.push(at(L.interestTL));
      if (p.interestOther === undefined) needs.push(at(L.interestOther));
    } else if (isNum(p.financeCost)) {
      if (isNum(p.interestTL) && p.interestTL > p.financeCost) needs.push(`${at(L.interestTL)}, no more than the finance cost`);
      if (isNum(p.interestTL) && isNum(p.interestOther) && !money(p.interestTL + p.interestOther, p.financeCost)) needs.push(`${at(L.interestTL)} and ${lowerFirst(L.interestOther)}, adding up to the finance cost`);
      else if (isNum(p.interestOther) && p.interestOther > p.financeCost) needs.push(`${at(L.interestOther)}, no more than the finance cost`);
    }
  }
  return needs;
}

/**
 * The base year from its books (REV7): the latest audited year's profit before interest, depreciation and tax, its
 * depreciation and its working-capital interest, from its lines as typed. Worked twice: added up from profit before tax,
 * and built from profit after tax with each cost put back in turn; withheld when the two disagree.
 */
export function pastBase(y: PastYear): { pbdit: number; depreciation: number; interestOther: number } | Needs | Blocked {
  const needs = pastNeeds([y], { leases: 'no' });
  if (needs.length) return { needs };
  const p = y as Required<PastYear>, nonCash = y.nonCash ?? 0, { financeCost, interestTL } = pastInterest(y);
  const pbdit = p.pbt + p.depreciation + nonCash + financeCost, interestOther = financeCost - interestTL;
  // The second route: net profit, then tax, the working capital's interest, the term loans', non-cash items and depreciation.
  const wc = isNum(y.interestOther) ? y.interestOther : isNum(y.interestTL) ? (y.financeCost as number) - y.interestTL : 0;
  const tl = isNum(y.interestTL) ? y.interestTL : (y.financeCost as number) - wc;
  const again = (p.pbt - p.tax) + p.tax + wc + tl + nonCash + p.depreciation;
  return money(pbdit, again) && money(interestOther, wc) ? { pbdit, depreciation: p.depreciation, interestOther } : blocked('the profit in the latest audited year');
}

/** A past year's interest, once `pastNeeds` has none: the finance cost (given, or its two parts added), the term loans'
 * part (given, or the finance cost less the working capital's, or all of it when neither part is given: assumed). */
export function pastInterest(y: PastYear): { financeCost: number; interestTL: number; splitAssumed: boolean } {
  const tl = y.interestTL, other = y.interestOther;
  const financeCost = isNum(y.financeCost) ? y.financeCost : (tl as number) + (other as number);
  if (isNum(tl)) return { financeCost, interestTL: tl, splitAssumed: false };
  return isNum(other) ? { financeCost, interestTL: financeCost - other, splitAssumed: false } : { financeCost, interestTL: financeCost, splitAssumed: true };
}

/** The past years' statement, from the books alone (DSCR row B). The plan's statement, its solvers and the new loan never
 * read it: a past year cannot change with the loan. Shown only when the second computation (`pastCheck`) agrees. */
export function pastStatement(past: PastYear[], def: Definition, before?: string): Past | Needs | Blocked {
  const needs = [...definitionNeeds(def), ...pastNeeds(past, def, before)];
  if (needs.length) return { needs };
  const sorted = [...past].sort((a, b) => (a.fy < b.fy ? -1 : 1));
  const profit: PastProfit[] = [], years: YearFigures[] = sorted.map((y) => {
    const p = y as Required<PastYear>, nonCash = y.nonCash ?? 0, { financeCost, interestTL, splitAssumed } = pastInterest(y);
    const interestOther = financeCost - interestTL, pat = p.pbt - p.tax;
    profit.push({ fy: y.fy, pbdit: p.pbt + p.depreciation + nonCash + financeCost, depreciation: p.depreciation, nonCash, financeCost, interestTL, interestOther, pbt: p.pbt, tax: p.tax, pat, splitAssumed });
    return { fy: y.fy, pat, depreciation: p.depreciation, nonCash, interestTL, principalTL: p.principalTL, interestOther, ...(def.leases === 'yes' ? { leaseRentals: p.leaseRentals } : {}) };
  });
  const statement = computeStatement(years, def, DATA), check = pastCheck(sorted, def);
  const where = disagreement(statement, check) || totalsOff(statement, def, DATA)
    || profit.map((x) => (money(x.pbdit - x.depreciation - x.nonCash - x.financeCost, x.pbt) && money(x.interestTL + x.interestOther, x.financeCost) ? '' : `the profit in ${x.fy}`)).find(Boolean);
  return where ? blocked(where) : { years, profit, statement };
}

/** The repayment schedule, every month and by year, shown only when the closed-form check agrees with it. */
export function amortization(input: LoanInput): Amortization | Needs | Blocked {
  const loan = { ...input, alongside: undefined }, needs = loanNeeds(loan);
  if (needs.length) return { needs };
  const t = loan as LoanTerms, rows = months(t), check = monthsCheck(t);
  for (let i = 0; i < Math.max(rows.length, check.length); i++) {
    const a = rows[i], b = check[i];
    if (!a || !b || a.month !== b.month || (['opening', 'interest', 'principal', 'paid', 'closing'] as const).some((k) => !money(a[k], b[k])) || !money(a.added ?? 0, b.added))
      return blocked(`the repayment schedule${a ? ` in ${a.month}` : ''}`);
  }
  const years = schedule(t), off = scheduleDisagrees(years, scheduleCheck(t));
  if (off) return blocked(off);
  const level = levelInstalment(t);
  if (!money(level, levelCheck(t))) return blocked('the instalment');
  // The interest over the whole loan: the months added up, against the closed form's months added up.
  const totalInterest = rows.reduce((a, m) => a + m.interest, 0);
  if (!money(totalInterest, check.reduce((a, m) => a + m.interest, 0))) return blocked('the total interest');
  // The holiday's added interest: the months added up, against the closed form amount × ((1 + r)^months − 1); the rate in
  // effect a year, (1 + r)^12 − 1, against the same by logarithms.
  const added = rows.reduce((a, m) => a + (m.added ?? 0), 0);
  if (!(added > 0)) return { months: rows, years, level, totalInterest };
  const r = t.ratePct / 1200, closed = holidayCheck(t), repay = afterHoliday(t);
  const effectivePct = 100 * ((1 + r) ** 12 - 1);
  if (!money(added, closed.added) || !money(repay, closed.base) || Math.abs(effectivePct - 100 * Math.expm1(12 * Math.log1p(r))) > 1e-9)
    return blocked('the interest added during the moratorium');
  return { months: rows, years, level, totalInterest, holiday: { added, repay, effectivePct } };
}

/** The financial years a loan runs over, and the months ('YYYY-MM') of its first and last instalments. */
export interface LoanTimeline { years: string[]; firstInstalment: string; lastInstalment: string }

/** When the loan runs: needs only the month drawn, the moratorium, the number of instalments and how often. */
export function loanTimeline(loan: LoanInput): LoanTimeline | Needs {
  const needs = loanNeeds({ ...loan, alongside: undefined, amount: 1, ratePct: 0, style: 'equal-principal' });
  if (needs.length) return { needs };
  const t = loan as LoanTerms, at = (k: number) => monthAfter(t.disbursed, k), last = termMonths(t) - 1;
  const ym = (k: number) => `${at(k).year}-${String(at(k).month).padStart(2, '0')}`;
  const start = fyOf(at(0).year, at(0).month), end = fyOf(at(last).year, at(last).month);
  return {
    years: fyRange(start, Number(end.slice(0, 4)) - Number(start.slice(0, 4)) + 1),
    firstInstalment: ym(t.moratoriumMonths + PERIOD_MONTHS[t.frequency] - 1),
    lastInstalment: ym(last),
  };
}

// ---- Solvers ----

/** The average a benchmark is tested against: the lesser of the average and the one without a last part year (D-POL-25). */
export const testedAverage = (s: Pick<Statement, 'average' | 'without'>) => (s.average === undefined ? undefined : Math.min(s.average, s.without?.average ?? Infinity));

/** Why a statement misses the target, or undefined when it meets it. */
export function shortfall(s: Statement, t: Target): Limit | undefined {
  const dry = s.rows.find((r) => r.counted && r.available <= 0);
  if (dry) return { kind: 'cash', fy: dry.fy };
  if (t.minimum !== undefined && !(s.minimum && s.minimum.dscr >= t.minimum)) return { kind: 'minimum', fy: s.minimum?.fy ?? '' };
  if (t.average !== undefined && !(s.average !== undefined && s.average >= t.average)) return { kind: 'average' };
  if (t.average !== undefined && s.without && !(s.without.average >= t.average)) return { kind: 'average', part: s.without.fy };
  return undefined;
}

export const limitText = (l: Limit) =>
  l.kind === 'cash' ? `cash available is nil or negative in ${l.fy}`
    : l.kind === 'minimum' ? `the lowest year${l.fy ? `, ${l.fy},` : ''} is below the benchmark`
      : l.part ? `the average is below the benchmark without ${l.part}, a part year it must not lean on` : 'the average is below the benchmark';

class Stop { constructor(readonly result: Needs | Blocked) {} }
const must = (r: Plan | Needs | Blocked): Plan => {
  if ('needs' in r || 'blocked' in r) throw new Stop(r);
  return r;
};
function solve<T>(f: () => T): T | Needs | Blocked {
  try { return f(); } catch (e) { if (e instanceof Stop) return e.result; throw e; }
}

/** Largest loan, to the rupee, whose DSCR meets the target on the given terms. */
export function maxLoanAmount(proj: ProjectionYear[], loan: LoanInput, def: Definition, target: Target, start?: string): AmountAnswer | NoAnswer | Needs | Blocked {
  const needs = [...definitionNeeds(def), ...loanNeeds({ ...loan, amount: 1 }), ...projectionNeeds(proj, def), ...targetNeeds(target), ...startNeeds(start), ...lossesBeforeNeeds(proj)];
  if (needs.length) return { needs };
  const at = (amount: number) => must(plan(proj, { ...(loan as LoanTerms), amount }, def, start));
  return solve((): AmountAnswer | NoAnswer => {
    const first = shortfall(at(1).statement, target);
    if (first) return { none: `No loan amount meets the benchmark: even at ₹1, ${limitText(first)}.` };
    let lo = 1, hi = 1024;
    while (!shortfall(at(hi).statement, target)) {
      lo = hi;
      hi *= 2;
      if (hi > 1e13) return { none: 'No upper limit found: the figures meet the benchmark at any amount. Please check them.' };
    }
    hi = leastWhole(lo, hi, (m) => !!shortfall(at(m).statement, target)); lo = hi - 1;
    // The answer must top an unbroken range from ₹1. A year too weak to cover its other debts can make the
    // average rise with the loan; then there is no single answer.
    for (const f of [0.75, 0.5, 0.25, 0.1]) {
      if (shortfall(at(Math.max(1, Math.floor(lo * f))).statement, target))
        return { none: 'No single answer: some smaller amounts miss the benchmark, because a weak year distorts the average. Set a benchmark for the lowest year instead.' };
    }
    return { amount: lo, limitedBy: shortfall(at(lo + 1).statement, target) as Limit, plan: at(lo) };
  });
}

/** Fewest instalments whose DSCR meets the target, within the years the projections cover. */
export function shortestRepayment(proj: ProjectionYear[], loan: LoanInput, def: Definition, target: Target, start?: string): TenureAnswer | NoAnswer | Needs | Blocked {
  const needs = [...definitionNeeds(def), ...loanNeeds({ ...loan, instalments: 1 }), ...projectionNeeds(proj, def), ...targetNeeds(target), ...startNeeds(start), ...lossesBeforeNeeds(proj)];
  if (needs.length) return { needs };
  const last = proj.map((p) => p.fy).sort().at(-1) as string;
  return solve((): TenureAnswer | NoAnswer => {
    // Never shorter than a year of instalments: a DSCR sets a year's cash against a year's repayments (ratios.json term).
    let tried = 0, limit: Limit | undefined;
    const least = Math.max(1, Math.ceil(RATIOS.term.shortestMonths / PERIOD_MONTHS[(loan as LoanTerms).frequency]));
    for (let n = least; ; n++) {
      const terms = { ...(loan as LoanTerms), instalments: n };
      const end = monthAfter(terms.disbursed, termMonths(terms) - 1);
      if (fyOf(end.year, end.month) > last) break;
      const p = must(plan(proj, terms, def, start));
      limit = shortfall(p.statement, target);
      if (!limit) return { instalments: n, plan: p };
      tried = n;
    }
    if (!tried) return { none: `The projections end in ${last}, before the first instalment falls due. Add later years.` };
    return { none: `Even ${tried} instalments, the most the projections cover (to ${last}), miss the benchmark: ${limitText(limit as Limit)}. Add later years to try a longer repayment.` };
  });
}

/** The parts of profit before interest, depreciation and tax as a borrower's accounts give them (Rahul, 21-11-2026). */
export interface ProfitParts { pat: number; interest?: number; depreciation?: number; tax?: number }
/**
 * Profit before interest, depreciation and tax from its parts: net profit after tax (a loss as a minus) with the interest,
 * depreciation and tax added back. To the paisa, so typed paise do not drift (rule 12: the page adds nothing itself).
 */
export function profitFromParts(p: ProfitParts): number {
  const paise = [p.pat, p.interest ?? 0, p.depreciation ?? 0, p.tax ?? 0].reduce((t, x) => t + Math.round(x * 100), 0);
  return paise / 100;
}
