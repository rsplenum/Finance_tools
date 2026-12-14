/**
 * Financial projections for a cash-credit renewal (PROJ1, Rahul 27-11-2026): last year's books (one year when audited,
 * two when not), this year's expected sales when known, and one growth rate; from them this year's estimate and three
 * years projected, applying the rate across the board (engine/data/projections.json `rules`). Every year is then read
 * by the CMA's own forms (engine/cma.ts `analyse`, every figure worked again by cma-check.ts): the profit and loss, the
 * balance sheet, the funds flow, the limit by the turnover method, and every ratio against its level (ratio-set.ts,
 * ratios.json). The years are filled in whole rupees; each year's cash is worked twice, from the balance sheet and
 * through the funds flow, and nothing is returned unless both agree. A level missed is never bent to: the changes that
 * meet it are offered beside it (engine/projections-fix.ts). Pure, no DOM.
 */
import DATA from './data/projections.json';
import LEVELS from './data/ratios.json';
import CMA from './data/cma.json';
import { analyse, aboveLineText, inYears, marginFlags, rsText, HEADS, TURNOVER, yearNeeds, type CmaYear, type Figures, type Flag, type FlowYear, type HeadId, type Turnover, type YearIn } from './cma';
import type { Case } from './ratio-set';
import { anyLoss, borrowerOf, duesAddBack, duesNeeds, partnersAddBack, partnersNeeds, setOffLosses, taxOn, type Borrower, type Dues, type LossInput, type Partners, type SetOffYear } from './tax';
import { duesCheck, lossesCheck, partnersCheck } from './dscr-check';
import { isSchedule, repaymentSchedule, type Plan } from './schedule';
import type { Blocked, Needs } from './dscr';
import { apart, inr } from './util';
import { fyOf } from './loan';
import { series } from './project';

export const PROJ_RULES = DATA.rules;
export const PROJ_DATA = DATA;
export type PastId = 'before' | 'last';
export type AheadId = 'est' | 'p1' | 'p2' | 'p3';
export const AHEAD_IDS: AheadId[] = ['est', 'p1', 'p2', 'p3'];
export type ProjYearId = PastId | AheadId;
/** A past year is audited or not (Rahul's word, unaudited); this year is the estimate; the three after, projections. */
export type ProjKind = 'audited' | 'unaudited' | 'estimate' | 'projection';
export type ProjYear = CmaYear<ProjYearId, ProjKind>;
const KIND: Record<ProjKind, string> = { audited: 'audited', unaudited: 'unaudited', estimate: 'estimate', projection: 'projected' };
/** A year as the page and the papers name it: "2025-26 (audited)". */
export const projYearName = (fy: string, kind: ProjKind) => `${fy} (${KIND[kind]})`;

/** The changes a borrower may pick when a level is missed or funds are short (projections-fix.ts); none by default. */
export interface ProjLevers {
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

export interface ProjInput extends ProjLevers {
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

export interface Projection {
  /** The past years (audited or not), then this year's estimate and the three projected. */
  years: ProjYear[]; flow: FlowYear[]; turnover: Turnover[];
  /** The figures the years ahead were filled with, in whole rupees, by year. */
  figures: Record<AheadId, Figures>;
  /** The limit by the turnover method for the first projected year, the answer; its year; the limit now when given. */
  limit: number; limitFy: string; existingLimit?: number;
  /** The growth used: this year's (from the sales expected, or the rate) and the years after. */
  estGrowthPct: number; growthPct: number;
  /** Funds still to find at each year's end beyond the bank borrowing (cash below nil), 0 when none: never borrowed in. */
  gap: Record<AheadId, number>;
  /** The most the bank lends in each year ahead: this year the limit you have now when given, else last year's borrowing;
   * the turnover method's limit after. */
  bankAt: Record<AheadId, number>;
  /** The term-loan principal repaid in each year ahead. */
  repaid: Record<AheadId, number>;
  /** Who pays the tax (tax.json). */
  borrower: string;
  /** The rates the interest was put at, per cent a year, and whose. The cash-credit rate the books cannot give (FIND3) is
   * 'unused' when no year ahead borrows from the bank, so none is needed and the figures are whole, or 'missing' when one
   * does: worked at nil and said in `provisional`, never taken as 0% (CLAUDE.md 14). */
  rates: { tl: number; tlFrom: 'books' | 'yours'; wc: number; wcFrom: 'books' | 'yours' | 'unused' | 'missing' };
  /** FIND3 (D-UX-358): what the figures leave out until it is given, shown beside them; never named `needs`. */
  provisional?: string[];
  /** Term loans repaid as the books show due, or by their schedule at the instalment given. */
  loans: { by: 'books'; due: number } | { by: 'schedule'; emi: number; months: number };
  /** Drawings as a share of profit after tax (`pct`), or held in rupees when last year had no profit. */
  drawings: { pct: number } | { held: number };
  /** TAX1 (D-POL-28): the years ahead's losses, brought (from the books' years too), set off and carried (`setOffLosses`),
   * only when a year ahead brings, makes or carries one. */
  losses?: SetOffYear[];
  /** T13 (LAW1b): a firm's partners' pay and interest beyond the Act's limits, added back before each year ahead's tax, by
   * its year (fy); only when a year adds some back. */
  partners?: Record<string, number>;
  /** T6 (LAW1c): the unpaid dues added back (negative: deducted) before each year ahead's tax, by its year; only when one moves. */
  dues?: Record<string, number>;
  flags: Flag[]; aboveLine: boolean; case: Case;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const share = (a: number, b: number) => (b > 0 ? a / b : 0);
const r = Math.round;
/** A rupee figure in a flag: whole rupees, paise only under a rupee (as the CMA's `rsText`). */
const rs = rsText;
const whole = (f: Partial<Record<HeadId, number>> | undefined): f is Figures => !!f && HEADS.every((h) => isNum(f[h.id]));
const liab = (f: Figures) => f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
const asset = (f: Figures) => f.netBlock + f.nonCurrent + f.stock + f.debtors + f.cash + f.otherCa;
const costOf = (f: Figures) => f.materials + f.otherDirect + f.depreciation;
const pbtOf = (f: Figures) => f.sales + f.otherIncome - costOf(f) - f.employees - f.sga - f.wcInterest - f.tlInterest;
const GROWN = ['sales', 'otherIncome', 'materials', 'otherDirect', 'employees', 'sga', 'stock', 'debtors', 'creditors', 'otherCa', 'otherCl'] as const;

/** Each year's financial year: the two past years, this year's, the three ahead. */
export function projYears(startYear: number): Record<PastId | AheadId, string> {
  return { before: fyOf(startYear - 2, 4), last: fyOf(startYear - 1, 4), est: fyOf(startYear, 4), p1: fyOf(startYear + 1, 4), p2: fyOf(startYear + 2, 4), p3: fyOf(startYear + 3, 4) };
}
export const pastAsked = (x: Pick<ProjInput, 'audited'>): PastId[] => (x.audited === false ? ['before', 'last'] : ['last']);
const pastKind = (x: ProjInput): ProjKind => (x.audited ? 'audited' : 'unaudited');

/** What is missing or cannot be right, in the order the page asks it (CLAUDE.md 14: never a default for a fact). */
export function projNeeds(x: ProjInput): string[] {
  const needs: string[] = [];
  if (x.audited === undefined) needs.push('Whether last year’s books are audited');
  if (!(isNum(x.startYear) && x.startYear > 1990)) needs.push('The year now running');
  const fy = projYears(isNum(x.startYear) ? x.startYear : 2000), quasi = !!x.quasiEquity;
  if (x.audited !== undefined) for (const id of pastAsked(x)) needs.push(...yearNeeds(projYearName(fy[id], pastKind(x)), x.past[id] ?? {}, quasi));
  const L = x.past.last;
  if (whole(L) && !(L.sales > 0)) needs.push('Last year’s sales, above 0');
  if (x.estSales !== undefined && !(isNum(x.estSales) && x.estSales > 0)) needs.push('This year’s sales expected, as a figure above 0, or left empty');
  if (!(isNum(x.growthPct) && x.growthPct > -100)) needs.push('Your growth rate for the years ahead');
  if (!borrowerOf(x.borrower)) needs.push('Who runs the business: a proprietor, a firm or LLP, or a company');
  needs.push(...partnersNeeds(AHEAD_IDS.map((id) => fy[id]), x.partners, x.borrower), ...duesNeeds(x.dues));
  for (const [k, what] of [['tlRatePct', 'The term loans’ rate'], ['wcRatePct', 'The cash-credit rate']] as const)
    if (x[k] !== undefined && !(isNum(x[k]) && (x[k] as number) >= 0 && (x[k] as number) <= 60)) needs.push(`${what}, as a figure from 0 to 60 per cent`);
  if (x.tlEmi !== undefined && !(isNum(x.tlEmi) && x.tlEmi > 0)) needs.push('The monthly instalment on the term loans, as a figure above 0, or left empty');
  if (whole(L) && (x.audited === true || whole(x.past.before))) {
    const rates = ratesOf(x, L);
    if (L.termLoans > 0 && !(L.tlDue12 > 0) && x.tlEmi === undefined)
      needs.push(`How the term loans are repaid: last year’s books show nothing due within 12 months against ${rs(L.termLoans)} owed; give the part due, or the monthly instalment under More options`);
    if (isNum(rates.tl) && L.termLoans > 0 && isNum(x.tlEmi) && x.tlEmi > 0 && x.tlEmi <= (L.termLoans * rates.tl) / 1200 + 1e-9)
      needs.push(`A monthly instalment above the term loans’ interest of ${rs(r((L.termLoans * rates.tl) / 1200))} a month, or the instalment left empty`);
  }
  if (x.existingLimit !== undefined && !(isNum(x.existingLimit) && x.existingLimit >= 0)) needs.push('The limit you have now, as a figure of 0 or more');
  if (x.collateral !== undefined && !(isNum(x.collateral) && x.collateral >= 0)) needs.push('The collateral’s market value, as a figure of 0 or more');
  for (const id of pastAsked({ audited: x.audited })) {
    const v = x.intangibles?.[id], f = x.past[id];
    if (v !== undefined && !(isNum(v) && v >= 0)) needs.push(`The intangible assets in ${projYearName(fy[id], pastKind(x))}, as a figure of 0 or more`);
    else if (isNum(v) && isNum(f?.netBlock) && isNum(f?.nonCurrent) && v > f.netBlock + f.nonCurrent + 1e-9)
      needs.push(`The intangible assets in ${projYearName(fy[id], pastKind(x))}, as a figure no more than the net block and other non-current assets that hold them, ${rs(f.netBlock + f.nonCurrent)}`);
  }
  for (const [k, what] of [['capitalIn', 'The capital brought in'], ['bankWc', 'The bank borrowing'], ['debtorDays', 'The debtor days'], ['stockDays', 'The stock days'], ['creditorDays', 'The creditor days']] as const)
    if (x[k] !== undefined && !(isNum(x[k]) && (x[k] as number) >= 0)) needs.push(`${what}, as a figure of 0 or more`);
  if (x.drawingsPct !== undefined && !(isNum(x.drawingsPct) && x.drawingsPct >= 0 && x.drawingsPct <= 100)) needs.push('The drawings, as a share of profit from 0 to 100');
  return needs;
}

/** The rates the interest is put at, per cent a year: yours when given; else last year's interest over what was owed,
 * its closing (one year: the year's end, though the interest is charged on the average) or the average of the two years'
 * closing. The term loans' is 0 when none are owed at last year's end, and 0 read from the books when they show nil
 * interest on what was owed, an interest-free loan, flagged (FIND3, rule 16). The cash-credit rate is undefined when the
 * books show nothing borrowed to read it from or nil interest on a balance, never 0%: `fill` asks it only when a year
 * ahead borrows (FIND3). */
function ratesOf(x: ProjInput, L: Figures): { tl: number; tlFrom: 'books' | 'yours'; wc: number | undefined; wcFrom: 'books' | 'yours' } {
  const P = x.audited === false && whole(x.past.before) ? x.past.before : undefined;
  const on = (h: 'termLoans' | 'bankWc') => (P ? (P[h] + L[h]) / 2 : L[h]);
  const read = (owed: number, interest: number) => (owed > 0 && interest > 0 ? (interest / owed) * 100 : undefined);
  // Nothing owed at last year's end leaves nothing to charge in the years ahead, so no rate is asked (Rahul: early choices prune what follows).
  const tl = isNum(x.tlRatePct) ? x.tlRatePct : L.termLoans > 0 ? read(on('termLoans'), L.tlInterest) ?? 0 : 0;
  const wc = isNum(x.wcRatePct) ? x.wcRatePct : read(on('bankWc'), L.wcInterest);
  return { tl, tlFrom: isNum(x.tlRatePct) ? 'yours' : 'books', wc, wcFrom: isNum(x.wcRatePct) ? 'yours' : 'books' };
}

/** The term loans owed at the running year's start, repaid at the monthly instalment given, from its April: the
 * schedule engine's (engine/schedule.ts, the one under engine/loan.ts), unrounded; by financial year. */
function loanSchedule(startYear: number, owed: number, ratePct: number, emi: number): { years: Map<string, { interest: number; principal: number; closing: number }>; months: number } | Blocked {
  const q = ratePct / 1200, x = q > 0 ? -Math.log(1 - (q * owed) / emi) / Math.log(1 + q) : owed / emi;
  const n = Math.ceil(x - 1e-9);
  if (!(n >= 1 && n <= 600)) return { blocked: 'The instalment given repays the term loans over more than 50 years, so no figures are shown. Please give a larger one.' };
  const plan: Plan = {
    amount: owed, ratePct, holidayMonths: 0, every: 1, start: `${startYear}-04`, exact: true, tenureMonths: n,
    ...(n === 1 ? { kind: 'emi' as const } : { kind: 'tiered' as const, tiers: [{ count: n - 1, instalment: emi }, { count: 1 }] }),
  };
  const s = repaymentSchedule(plan);
  if (!isSchedule(s)) return { blocked: 'The term loans’ schedule could not be worked, so no figures are shown. Please report this.' };
  return { years: new Map(s.years.map((y) => [y.year, y])), months: s.count };
}

/** The years ahead, filled from last year's books by the rules in projections.json, in whole rupees. */
function fill(x: ProjInput, L: Figures): Pick<Projection, 'figures' | 'gap' | 'bankAt' | 'repaid' | 'rates' | 'loans' | 'drawings' | 'losses' | 'partners' | 'provisional'> & { estG: number } | Blocked {
  const g = (x.growthPct as number) / 100, estG = isNum(x.estSales) ? x.estSales / L.sales - 1 : g;
  const B = borrowerOf(x.borrower) as Borrower, rt = ratesOf(x, L), tlRate = rt.tl / 100, wcRate = (rt.wc ?? 0) / 100;
  const dep = share(L.depreciation, L.netBlock + L.depreciation), DAYS = CMA.daysInYear, h = DATA.estAhead.value;
  const sBooks = pbtOf(L) - L.tax > 0 ? L.drawings / (pbtOf(L) - L.tax) : undefined, yours = isNum(x.drawingsPct) ? x.drawingsPct / 100 : undefined;
  const fy = projYears(x.startYear), need = TURNOVER.needPct / 100, margin = TURNOVER.marginPct / 100;
  const emi = isNum(x.tlEmi) && L.termLoans > 0 ? x.tlEmi : undefined;
  const sched = emi !== undefined ? loanSchedule(x.startYear, L.termLoans, rt.tl, emi) : undefined;
  if (sched && 'blocked' in sched) return sched;
  const figures = {} as Record<AheadId, Figures>, gap = {} as Record<AheadId, number>, bankAt = {} as Record<AheadId, number>, repaid = {} as Record<AheadId, number>;
  // TAX1 (D-POL-28): a year's loss is set off against the next years' profit before it is taxed, as the tax law allows. The
  // books' years start the ledger, so a loss in them is carried in (the `tax` rule); a business loss is set off only against
  // the business's profit, never its other income (`other`).
  const lossYear = (fyOf: string, f: Figures): LossInput => ({ fy: fyOf, pbt: pbtOf(f), depreciation: f.depreciation, other: f.otherIncome });
  // T13 (LAW1b): a year ahead's profit as the tax sees it, after a firm's partners' pay and interest beyond the Act's limits
  // (`partnersAddBack`); the books' years stay as booked, their tax already the books'.
  const aheadYear = (fyOf: string, f: Figures): LossInput => {
    const y = lossYear(fyOf, f);
    // T6 (LAW1c): the unpaid dues first, as the partners' book profit is worked after them.
    const seen = y.pbt + duesAddBack(fyOf, x.dues);
    return { ...y, pbt: seen + partnersAddBack(fyOf, seen, x.partners, B.id) };
  };
  const books = pastAsked(x).map((id) => lossYear(fy[id], x.past[id] as Figures));
  const years: LossInput[] = [...books];
  let set: SetOffYear[] = [];
  const partners: Record<string, number> = {}, dues: Record<string, number> = {};
  let b = L;
  // Each year's factor on last year's books: this year's growth, then the rate a year, by the one shared series (project.ts).
  const factors = series({ kind: 'grow', first: 1 + estG, pct: x.growthPct }, AHEAD_IDS.length, 'Your growth rate for the years ahead', fy.est);
  if (!Array.isArray(factors)) return 'blocked' in factors ? factors : { blocked: 'The growth could not be worked, so no figures are shown. Please report this.' };
  for (const [i, id] of AHEAD_IDS.entries()) {
    const factor = factors[i];
    const f = {} as Figures;
    for (const k of GROWN) f[k] = r(L[k] * factor);
    if (i === 0 && isNum(x.estSales)) f.sales = r(x.estSales);
    f.depreciation = r(b.netBlock * dep); f.netBlock = b.netBlock - f.depreciation;
    // Term loans: repaid as the books show due, or by their schedule; never more than owed.
    if (sched) {
      const y = sched.years.get(fy[id]), next = sched.years.get(id === 'p3' ? fyOf(x.startYear + 4, 4) : fy[AHEAD_IDS[i + 1]]);
      f.termLoans = !y || y.closing < 0.5 ? 0 : Math.min(b.termLoans, r(y.closing));
      f.tlInterest = y ? r(y.interest) : 0;
      // The part due within 12 months is what next year repays: this closing less next year's, both to the rupee.
      f.tlDue12 = !next || next.closing < 0.5 ? f.termLoans : Math.max(0, f.termLoans - r(next.closing));
    } else {
      f.termLoans = b.termLoans - Math.min(b.tlDue12, b.termLoans);
      f.tlInterest = r((tlRate * (b.termLoans + f.termLoans)) / 2);
      f.tlDue12 = Math.min(L.tlDue12, f.termLoans);
    }
    repaid[id] = b.termLoans - f.termLoans;
    // The days, when chosen (a change offered by the fix): the money they free fills any funds to find, then repays the bank.
    let freed = 0;
    if (isNum(x.debtorDays)) { const d = r((f.sales * x.debtorDays) / DAYS); freed += f.debtors - d; f.debtors = d; }
    if (isNum(x.stockDays)) { const d = r((costOf(f) * x.stockDays) / DAYS); freed += f.stock - d; f.stock = d; }
    if (isNum(x.creditorDays)) { const d = r((f.materials * x.creditorDays) / DAYS); freed += d - f.creditors; f.creditors = d; }
    f.capital = b.capital + (i === 0 && isNum(x.capitalIn) ? r(x.capitalIn) : 0);
    f.promoterLoans = b.promoterLoans; f.nonCurrent = b.nonCurrent;
    // The bank borrowing and its interest, worked together: interest on the year's average borrowed, which moves the
    // profit, the net working capital and so the limit; repeated until the borrowing does not move (a rupee at most).
    const at = (bank: number) => {
      f.wcInterest = r((wcRate * (b.bankWc + bank)) / 2);
      const pbt = pbtOf(f), led = setOffLosses([...years, aheadYear(fy[id], f)]);
      f.tax = r(taxOn(led[led.length - 1].taxable, B));
      const np = pbt - f.tax;
      const s = yours === undefined ? sBooks : i === 0 && sBooks !== undefined ? (1 - h) * sBooks + h * yours : yours;
      f.drawings = s !== undefined ? Math.max(0, r(np * s))
        : yours !== undefined && i === 0 ? r((1 - h) * L.drawings + h * Math.max(0, np * yours)) : b.drawings;
      f.reserves = b.reserves + np - f.drawings;
      const nwc = f.capital + f.reserves + f.promoterLoans + f.termLoans - f.tlDue12 - f.netBlock - f.nonCurrent;
      const limit = Math.max(0, need * f.sales - Math.max(margin * f.sales, nwc));
      const now = isNum(x.existingLimit) ? r(x.existingLimit) : L.bankWc;
      const most = Math.min(i === 0 ? now : Math.floor(limit + 1e-6), isNum(x.bankWc) ? r(x.bankWc) : Infinity);
      f.bankWc = most; f.cash = 0;
      const room = liab(f) - asset(f), repay = room < 0 ? 0 : Math.min(Math.max(0, freed), room, most);
      return { most, bank: most - repay, cash: room - repay };
    };
    let bank = b.bankWc, got = at(bank), tries = 0;
    while (got.bank !== bank && tries++ < 60) { bank = got.bank; got = at(bank); }
    if (got.bank !== bank) {
      const low = Math.min(bank, got.bank);
      got = at(low);
      if (Math.abs(got.bank - low) > 1) return { blocked: `The bank borrowing for ${fy[id]} does not settle with its interest, so no figures are shown. Please report this.` };
      got = { ...got, bank: Math.min(low, got.bank) }; at(got.bank);
    }
    f.bankWc = got.bank; f.cash = liab(f) - asset(f);
    // The losses a second way (dscr-check.ts, from running totals): the profit taxed and the loss carried must agree.
    years.push(aheadYear(fy[id], f));
    dues[fy[id]] = duesAddBack(fy[id], x.dues);
    partners[fy[id]] = years[years.length - 1].pbt - pbtOf(f) - dues[fy[id]];
    if (Math.abs(dues[fy[id]] - duesCheck(fy[id], x.dues)) > 0.01)
      return { blocked: 'The two computations disagree on the unpaid dues the tax adds back, so no figures are shown. Please report this.' };
    set = setOffLosses(years);
    const mine = set[set.length - 1], again = lossesCheck(years)[years.length - 1];
    if (Math.abs(partners[fy[id]] - partnersCheck(fy[id], pbtOf(f) + dues[fy[id]], x.partners, B.id)) > 0.01)
      return { blocked: 'The two computations disagree on the partners’ pay and interest the tax adds back, so no figures are shown. Please report this.' };
    if (Math.abs(mine.taxable - again.taxable) > 0.01 || Math.abs(mine.carried - again.carried) > 0.01 || f.tax !== r(taxOn(again.taxable, B)))
      return { blocked: 'The two computations disagree on the loss carried forward, so no figures are shown. Please report this.' };
    bankAt[id] = got.most; gap[id] = Math.max(0, -f.cash);
    // Second route: the cash from the year before through the funds flow, never from the balance sheet.
    const np = pbtOf(f) - f.tax;
    const flow = b.cash + np + f.depreciation - f.drawings + (f.capital - b.capital)
      - (f.stock - b.stock) - (f.debtors - b.debtors) - (f.otherCa - b.otherCa) + (f.creditors - b.creditors) + (f.otherCl - b.otherCl)
      - (b.termLoans - f.termLoans) + (f.bankWc - b.bankWc) - (f.netBlock + f.depreciation - b.netBlock);
    if (Math.abs(flow - f.cash) > 0.01 || Math.abs(liab(f) - asset(f)) > 0.01 || Math.abs(f.wcInterest - r((wcRate * (b.bankWc + f.bankWc)) / 2)) > 0.01)
      return { blocked: `The two computations disagree on ${id === 'est' ? 'this year' : 'a projected year'}’s cash, so no figures are shown. Please report this.` };
    figures[id] = f; b = f;
  }
  // FIND3: a cash-credit rate the books cannot give is needed only by a year ahead that borrows from the bank (its average
  // borrowed above nil). None borrows: the nil interest is exact at any rate. One does: its interest is left out, said.
  let wcFrom: Projection['rates']['wcFrom'] = rt.wcFrom, provisional: string[] | undefined;
  if (rt.wc === undefined) {
    const borrow = AHEAD_IDS.filter((id, i) => (i ? figures[AHEAD_IDS[i - 1]] : L).bankWc + figures[id].bankWc > 0).map((id) => fy[id]);
    wcFrom = borrow.length ? 'missing' : 'unused';
    if (borrow.length) provisional = [`The cash-credit rate under More options: ${borrow.length === AHEAD_IDS.length ? 'every year ahead borrows' : borrow.length > 1 ? `${borrow.slice(0, -1).join(', ')} and ${borrow.at(-1)} borrow` : `${borrow[0]} borrows`} from the bank, and ${
      L.bankWc > 0 || (x.audited === false && (x.past.before?.bankWc ?? 0) > 0) ? 'the books show nil interest on the bank borrowing' : 'the books show no bank borrowing'
    } to read a rate from; its interest is left out until then`];
  }
  const loans: Projection['loans'] = sched && !('blocked' in sched) ? { by: 'schedule', emi: emi as number, months: sched.months } : { by: 'books', due: L.tlDue12 };
  return {
    figures, gap, bankAt, repaid, estG, loans, rates: { ...rt, wc: rt.wc ?? 0, wcFrom }, ...(provisional ? { provisional } : {}),
    drawings: sBooks === undefined ? { held: L.drawings } : { pct: sBooks * 100 },
    ...(anyLoss(set.slice(books.length)) ? { losses: set.slice(books.length) } : {}),
    ...(Object.values(partners).some((v) => v > 0) ? { partners } : {}), ...(Object.values(dues).some((v) => v) ? { dues } : {}),
  };
}

interface FlagsIn { years: ProjYear[]; turnover: Turnover[]; gap: Record<AheadId, number>; repaid: Record<AheadId, number>; loans: Projection['loans']; losses?: SetOffYear[] }
function flagsOf(p: FlagsIn, x: ProjInput, need: number): Flag[] {
  const flags: Flag[] = [], past = p.years.filter((y) => y.kind === 'audited' || y.kind === 'unaudited');
  const was = past.map((y) => y.growthPct).filter(isNum), ahead = p.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection');
  // Say it once (REP1): past three years, one flag for the run, never "sales grow" on four lines.
  const fast = was.length ? ahead.filter((y) => isNum(y.growthPct) && y.growthPct > was[0] + 1e-9) : [], pct = (y: ProjYear) => `${(y.growthPct as number).toFixed(2)}%`;
  const over = (y: ProjYear) => apart(y.growthPct as number, was[0]);
  if (fast.length <= 3) for (const y of fast) flags.push({ id: `growth-${y.id}`, text: `${y.fy}: sales grow ${over(y)[0]}%, more than ${over(y)[1]}%, last year’s` });
  else flags.push({ id: 'growth', text: fast.every((y) => pct(y) === pct(fast[0]))
    ? `${fast[0].fy} to ${fast.at(-1)!.fy}: sales grow ${over(fast[0])[0]}% a year, more than ${over(fast[0])[1]}%, last year’s`
    : `Sales grow faster than last year’s ${was[0].toFixed(2)}%: ${inYears(fast.map((y) => [pct(y), y.fy]))}` });
  // Two unaudited years must join up: last year's capital and reserves, and its term loans, from the year before.
  const P = x.past.before, L = x.past.last;
  if (x.audited === false && whole(P) && whole(L)) {
    const fyL = past.find((y) => y.id === 'last')?.fy ?? '', np = pbtOf(L) - L.tax, worth = P.capital + P.reserves + np - L.drawings;
    if (Math.abs(L.capital + L.reserves - worth) > 0.5)
      flags.push({ id: 'join-worth', text: `${fyL}: capital and reserves ${rs(L.capital + L.reserves)} ≠ the year before’s ${rs(P.capital + P.reserves)} + profit − drawings = ${rs(worth)}: capital brought in or taken out, or a slip` });
    if (L.termLoans > P.termLoans - P.tlDue12 + 0.5 || L.termLoans < P.termLoans - P.tlDue12 - 0.5)
      flags.push({ id: 'join-loans', text: `${fyL}: term loans ${rs(L.termLoans)} ≠ the year before’s ${rs(P.termLoans)} − ${rs(P.tlDue12)} then due = ${rs(P.termLoans - P.tlDue12)}: a new loan, a prepayment, or a slip` });
  }
  if (p.loans.by === 'schedule' && whole(L) && L.tlDue12 > 0 && Math.abs(p.repaid.est - L.tlDue12) > 0.5) {
    const est = ahead[0];
    flags.push({ id: 'tl-due', text: `${est.fy}: the instalment repays ${rs(p.repaid.est)} of the term loans ≠ ${rs(L.tlDue12)} due within 12 months in last year’s books` });
  }
  // FIND3 (rule 16): nil interest on the term loans owed is read as an interest-free loan, flagged, never asked.
  if (!isNum(x.tlRatePct) && whole(L) && L.termLoans > 0 && !(L.tlInterest > 0))
    flags.push({ id: 'tl-free', text: `Your books show no interest on the term loans of ${rs(L.termLoans)}: the years ahead charge none, as on an interest-free loan; give the rate under More options if one is charged` });
  flags.push(...marginFlags(p.turnover, rs));
  const short = ahead.filter((y) => p.gap[y.id as AheadId] > 0);
  if (short.length <= 3) for (const y of short) flags.push({ id: `gap-${y.id}`, text: `${y.fy}: the business needs ${rs(p.gap[y.id as AheadId])} more than the bank lends: funds to find, shown as cash below nil` });
  else flags.push({ id: 'gap', text: `The business needs more than the bank lends, funds to find shown as cash below nil: ${inYears(short.map((y) => [rs(p.gap[y.id as AheadId]), y.fy]))}` });
  // TAX1: where a loss lowers a later year's tax, and any still to set off after the last year.
  for (const y of p.losses ?? []) if (y.setOff > 0)
    flags.push({ id: `loss-${y.fy}`, text: `${y.fy}: ${rs(y.setOff)} of loss carried forward is set off against the profit before it is taxed` });
  const end = p.losses?.at(-1);
  if (end && end.carried > 0) flags.push({ id: 'loss-left', text: `${end.fy}: ${rs(end.carried)} of loss is still to set off against later profit` });
  if (need > TURNOVER.maxLimit) flags.push({ id: 'ceiling', text: aboveLineText(rs(need)) });
  for (const y of p.years) if (y.netWorth <= 0) flags.push({ id: `worth-${y.id}`, text: `${y.fy}: the net worth is nil or less, so the ratios on it are not worked out` });
  return flags;
}

export function project(x: ProjInput): Projection | Needs | Blocked {
  const needs = projNeeds(x);
  if (needs.length) return { needs };
  const L = x.past.last as Figures, fy = projYears(x.startYear), kind = pastKind(x);
  const filled = fill(x, L);
  if ('blocked' in filled) return filled;
  const held = x.intangibles?.last;
  const rows: YearIn<ProjYearId, ProjKind>[] = [
    ...pastAsked(x).map((id) => ({ id, fy: fy[id], kind, f: x.past[id] as Figures, ...(isNum(x.intangibles?.[id]) ? { intangibles: x.intangibles?.[id] } : {}) })),
    ...AHEAD_IDS.map((id, i) => ({
      id, fy: fy[id], kind: (i === 0 ? 'estimate' : 'projection') as ProjKind, f: filled.figures[id], repaid: filled.repaid[id], ...(isNum(held) ? { intangibles: held } : {}),
    })),
  ];
  const rsv = ((x.collateral ?? 0) * LEVELS.collateral.rsvPct) / 100;
  const a = analyse(rows, !!x.quasiEquity, rsv);
  if ('blocked' in a) return a;
  const first = a.turnover.find((t) => t.fy === fy.p1) as Turnover;
  const { estG, ...rest } = filled;
  return {
    ...rest, years: a.years, turnover: a.turnover, flow: a.flow, limit: first.limit, limitFy: first.fy,
    ...(isNum(x.existingLimit) ? { existingLimit: x.existingLimit } : {}),
    estGrowthPct: estG * 100, growthPct: x.growthPct as number, borrower: (borrowerOf(x.borrower) as Borrower).id,
    flags: flagsOf({ years: a.years, turnover: a.turnover, gap: filled.gap, repaid: filled.repaid, loans: filled.loans, losses: filled.losses }, x, first.need),
    aboveLine: first.need > TURNOVER.maxLimit, case: x.fresh ? 'fresh' : 'renewal',
  };
}
