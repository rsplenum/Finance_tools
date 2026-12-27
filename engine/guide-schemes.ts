/**
 * The scheme and loan guides' calculators (SEO2b+): the few figures a reader types on a project-report or EMI guide page,
 * worked by the same rules the project report uses (engine/data/report.json `schemes`), each twice by another route
 * (engine/report-check.ts), and withheld when the two disagree. Pure: no DOM. Worked again by hand in tests/seo2b-plus.test.ts.
 */
import DATA from './data/report.json';
import LIST from './data/pmegp-list.json';
import { guaranteeFeeCheck, pmegpCheck, pmfmeCheck } from './report-check';
import { emi, outstandingAfter } from './util';
import { repaymentSchedule, isSchedule, type Year } from './schedule';
import { aboveCeiling, secondLimit, turnoverLimit, SECOND, TURNOVER } from './cma';
import { GUARANTEES, cgtmseRate, guaranteeFee, type FeeYear } from './guarantee';
import { amortization, loanTimeline } from './dscr';
import { monthAfter, type LoanTerms } from './loan';
export { breakEven, type BreakEven } from './break-even';

const PMEGP = DATA.schemes.pmegp, PMFME = DATA.schemes.pmfme, MUDRA = DATA.schemes.mudra;
export type Category = keyof typeof PMEGP.ownPct;
export type Area = keyof typeof PMEGP.subsidyPct.general;
export type Activity = keyof typeof PMEGP.ceiling;
/** Two routes agree to the paisa. */
const same = (a: number, b: number) => Math.abs(a - b) <= 0.005 + 1e-9 * Math.abs(a);

export interface PmegpSplit {
  ratePct: number; ceiling: number; base: number; capped: boolean;
  /** The margin money (the subsidy), set off against the loan after three years. */
  margin: number;
  ownPct: number; own: number;
  /** What the bank lends: the cost less the owner's share (the margin money sits inside it as a deposit). */
  loan: number;
  /** The loan the instalments repay once the margin money is set off. */
  repaid: number;
}
/** PMEGP on a project cost: the margin money at the category and area's rate on the cost up to the ceiling, the owner's
 * least share, and the bank's loan for the rest. Undefined when the two routes to the margin money disagree. */
export function pmegpSplit(cost: number, category: Category, area: Area, activity: Activity): PmegpSplit | undefined {
  if (!(cost > 0)) return undefined;
  const ratePct = PMEGP.subsidyPct[category][area], ceiling = PMEGP.ceiling[activity];
  const base = cost > ceiling ? ceiling : cost, margin = (ratePct / 100) * base;
  if (!same(margin, pmegpCheck(cost, ratePct, ceiling))) return undefined;
  const ownPct = PMEGP.ownPct[category], own = (ownPct / 100) * cost, loan = cost - own;
  return { ratePct, ceiling, base, capped: cost > ceiling, margin, ownPct, own, loan, repaid: loan - margin };
}

export interface PmfmeSplit {
  ratePct: number; ceiling: number;
  /** The building counted: the whole of it, or the most that keeps it under 30% of the eligible cost. */
  civil: number; base: number; worked: number; grant: number; capped: boolean;
}
/** PMFME on plant and machinery and the building for it: the civil work counted up to 30% of the eligible cost (3/7 of
 * the machinery), the grant 35% of the eligible cost and at most ₹10 lakh. Undefined when the two routes disagree. */
export function pmfmeSplit(machinery: number, building: number): PmfmeSplit | undefined {
  if (!(machinery > 0) || !(building >= 0)) return undefined;
  const cap = PMFME.civilMaxPct / 100, civil = Math.min(building, (cap * machinery) / (1 - cap));
  const base = machinery + civil, worked = (PMFME.subsidyPct / 100) * base, grant = worked > PMFME.ceiling ? PMFME.ceiling : worked;
  if (!same(grant, pmfmeCheck(machinery, building, PMFME.subsidyPct, PMFME.civilMaxPct, PMFME.ceiling))) return undefined;
  return { ratePct: PMFME.subsidyPct, ceiling: PMFME.ceiling, civil, base, worked, grant, capped: worked > PMFME.ceiling };
}

export type MudraLevelData = (typeof MUDRA.levels)[number];
export interface MudraFit { total: number; level?: MudraLevelData; /** Tarun Plus, open only once a Tarun loan is repaid. */ needsTarun: boolean; over: boolean }
/** Mudra's level for a term loan and a working-capital limit together; above ₹20 lakh, none. */
export function mudraFit(termLoan: number, limit: number): MudraFit | undefined {
  if (!(termLoan >= 0) || !(limit >= 0) || termLoan + limit <= 0) return undefined;
  const total = termLoan + limit, level = MUDRA.levels.find((v) => total <= v.upTo);
  return { total, level, needsTarun: !!(level && 'onlyAfterTarun' in level && level.onlyAfterTarun), over: !level };
}
export const MUDRA_LEVELS = MUDRA.levels;

export interface Emi { emi: number; months: number; paid: number; interest: number; years: Year[] }
/** A level EMI on a monthly rest, rounded up to the rupee as banks do, drawn as `start` opens, its first instalment at that month's end: the
 * schedule's own (engine/schedule.ts), its instalment checked against the closed form (engine/util.ts `emi`) and its total
 * paid against the closed form's (n − 1 level instalments and the balance left, with its month's interest), within a rupee
 * an instalment for the schedule's rounding. Undefined when a figure is missing or the two disagree. */
export function loanEmi(amount: number, ratePct: number, years: number, start: string): Emi | undefined {
  const months = Math.round(years * 12);
  if (!(amount > 0) || !(ratePct > 0) || !(months > 0)) return undefined;
  const s = repaymentSchedule({ amount, ratePct, tenureMonths: months, holidayMonths: 0, every: 1, kind: 'emi', start });
  if (!isSchedule(s)) return undefined;
  const e = emi(amount, ratePct, months), closed = e * (months - 1) + outstandingAfter(amount, ratePct, months, months - 1, e) * (1 + ratePct / 1200);
  if (s.first !== e || s.count !== months || Math.abs(s.paid - closed) > months) return undefined;
  return { emi: e, months, paid: s.paid, interest: s.interest, years: s.years };
}

export type ListKind = keyof typeof LIST.kinds;
export type ListFit = keyof typeof LIST.fits;
export interface ListRow { id: string; name: string; kind: ListKind; fit: ListFit; why: string; para: string; ceiling?: number }
/** PMEGP's fit for the businesses people search (engine/data/pmegp-list.json), each with the project cost PMEGP's margin
 * money stops at for its sector (a trading outlet's is the service sector's, para 4.1 (iv)(d)); none where the sector is
 * not set by the guidelines. */
export function pmegpList(): { rows: ListRow[]; count: Record<ListFit, number>; perWorker: typeof LIST.perWorker; source: string; date: string } {
  const rows = (LIST.activities as Omit<ListRow, 'ceiling'>[]).map((a) => ({
    ...a, ...(a.kind === 'manufacturing' ? { ceiling: PMEGP.ceiling.manufacturing } : a.kind === 'service' || a.kind === 'trading' ? { ceiling: PMEGP.ceiling.service } : {}),
  }));
  const count = Object.fromEntries((Object.keys(LIST.fits) as ListFit[]).map((f) => [f, rows.filter((r) => r.fit === f).length])) as Record<ListFit, number>;
  return { rows, count, perWorker: LIST.perWorker, source: LIST.source, date: LIST.date };
}
export const LIST_WORDS = { kinds: LIST.kinds, fits: LIST.fits };

const WC = DATA.workingCapital;
export interface WorkingCapital {
  /** The CMA's turnover method (engine/cma.ts `turnoverLimit`): its need, margin, limit and the margin short. */
  turnover: ReturnType<typeof turnoverLimit>;
  /** The turnover method's limit is above its ₹5 crore ceiling, so lenders work the limit by the gap instead (D-POL-95). */
  aboveLine: boolean;
  /** Stock and debtors, and the gap they leave once creditors are paid. */
  currentAssets: number; gap: number;
  /** The second method: 75% of stock and debtors, less creditors (the project report's own, engine/report.ts `mpbf`). */
  mpbf: number; sharePct: number;
  /** The lower of the two, never below nil: what the project report takes. */
  lower: number;
}
/** What a bank lends for working capital (SEO2b): the CMA's turnover method on the year's sales and the borrower's own
 * money in it, and the report's second method on its stock, debtors and creditors. Each worked again another way: the
 * turnover limit as the need less the larger of margin and own money, the second method as 75% of the gap less a quarter
 * of the creditors. Undefined when a figure is missing or below nil, or the two routes part. */
export function workingCapital(sales: number, stock: number, debtors: number, creditors: number, own: number): WorkingCapital | undefined {
  if (!(sales > 0) || ![stock, debtors, creditors, own].every((v) => v >= 0)) return undefined;
  const t = turnoverLimit(sales, own), need = (sales * TURNOVER.needPct) / 100;
  if (!same(t.limit, Math.max(0, need - Math.max((sales * TURNOVER.marginPct) / 100, own)))) return undefined;
  const currentAssets = stock + debtors, gap = currentAssets - creditors, mpbf = (currentAssets * WC.mpbfSharePct) / 100 - creditors;
  if (!same(mpbf, (gap * WC.mpbfSharePct) / 100 - (creditors * (100 - WC.mpbfSharePct)) / 100)) return undefined;
  return { turnover: t, aboveLine: aboveCeiling(t.limit), currentAssets, gap, mpbf, sharePct: WC.mpbfSharePct, lower: Math.max(0, Math.min(t.limit, mpbf)) };
}
export const WC_RULES = { turnover: TURNOVER, mpbfSharePct: WC.mpbfSharePct };

export interface CcLimit {
  /** The turnover method (engine/cma.ts `turnoverLimit`) on the year's sales and the net working capital. */
  turnover: ReturnType<typeof turnoverLimit>;
  /** The second method (engine/cma.ts `secondLimit`) on the current assets, the other current liabilities and the same NWC. */
  second: ReturnType<typeof secondLimit>;
  /** The turnover method's limit is above its ₹5 crore ceiling, so the second method is the one lenders read (D-POL-95). */
  aboveLine: boolean;
}
/** A cash credit limit both ways (B1-2): the turnover method on the year's sales, and the second method on the year's
 * current assets and current liabilities other than bank borrowing, the same net working capital in both. Each worked
 * again another way: the turnover limit as the need less the larger of margin and NWC; the second method as the lower of
 * 75% of the current assets less the other liabilities and the current assets less the other liabilities and the NWC; each
 * shortfall as the margin less the NWC. Undefined when a figure is missing, the current assets do not hold the NWC, or two
 * routes part. */
export function ccLimit(sales: number, nwc: number, currentAssets: number, otherCl: number): CcLimit | undefined {
  if (!(sales > 0) || !(currentAssets > 0) || !(otherCl >= 0) || !Number.isFinite(nwc) || nwc > currentAssets) return undefined;
  const turnover = turnoverLimit(sales, nwc), second = secondLimit(currentAssets, otherCl, nwc);
  const need = (sales * TURNOVER.needPct) / 100, tMargin = (sales * TURNOVER.marginPct) / 100;
  if (!same(turnover.limit, Math.max(0, need - Math.max(tMargin, nwc))) || !same(turnover.short, tMargin > nwc ? tMargin - nwc : 0)) return undefined;
  const keep = 1 - SECOND.marginPct / 100, sMargin = currentAssets - currentAssets * keep;
  if (!same(second.limit, Math.max(0, Math.min(currentAssets * keep - otherCl, currentAssets - otherCl - nwc)))) return undefined;
  if (!same(second.short, sMargin > nwc ? sMargin - nwc : 0)) return undefined;
  return { turnover, second, aboveLine: aboveCeiling(turnover.limit) };
}
export const CC_RULES = { turnover: TURNOVER, second: SECOND };

const CG = GUARANTEES.cgtmse;
export interface CgtmseFee { slab: (typeof CG.slabs)[number]; standard: number; ratePct: number; concessions: number; fee: number }
/** CGTMSE's rate on a cover (the loans in all) with `concessions` of its groups ticked, and the fee for a full first year
 * on the amount guaranteed (the cover, without collateral beside it). The rate is engine/guarantee.ts `cgtmseRate`; worked
 * again here from the slab's rate less 10% a group, rounded as Annexure II rounds. Undefined above the largest cover. */
export function cgtmseFee(cover: number, concessions: number): CgtmseFee | undefined {
  if (!(cover > 0) || !(concessions >= 0 && concessions <= CG.groups.length)) return undefined;
  const slab = CG.slabs.find((s) => cover <= s.upTo), ratePct = cgtmseRate(cover, concessions);
  if (!slab || ratePct === undefined) return undefined;
  const again = Math.round((slab.ratePct - (slab.ratePct * CG.concessionPct * concessions) / 100) * 100 + 1e-9) / 100;
  if (Math.abs(again - ratePct) > 1e-9) return undefined;
  return { slab, standard: slab.ratePct, ratePct, concessions, fee: (cover * ratePct) / 100 };
}
export const CGTMSE_RULES = CG;

export interface CgtmseLoanIn {
  /** The loans CGTMSE covers, the term loan and the working-capital limit together: it sets the slab. */
  cover: number;
  /** The working-capital limit inside the cover; the rest is the term loan. */
  limit: number;
  /** The term loan's interest rate a year (%), its years of monthly EMIs, the months before the first, and the month drawn. */
  ratePct: number; years: number; holidayMonths: number; disbursed: string;
  /** How many of CGTMSE's concession groups the unit is in (0 to 3). */
  concessions: number;
}
export interface CgtmseLoan {
  fee: CgtmseFee; termLoan: number; limit: number;
  /** The fee for the first twelve months, on the whole cover. */
  firstYear: number;
  /** The fee each financial year the loan runs, and over them all. */
  years: FeeYear[]; total: number;
  /** The month of the last EMI ('YYYY-MM'). */
  lastInstalment: string;
}
/** CGTMSE's fee over a loan's life (the CGTMSE workbench, RuleWorkbench): the rate by cgtmseFee; then guarantee.ts
 * `guaranteeFee`, a month at a time on the term loan's schedule, the limit fully used from the first EMI's month; worked
 * again bill by bill on the closed-form balances (report-check.ts `guaranteeFeeCheck`), as the project report works the
 * same fee. Undefined when a figure is missing, the limit is not below the cover or the two routes part. */
export function cgtmseLoan(x: CgtmseLoanIn): CgtmseLoan | undefined {
  const months = Math.round(x.years * 12), termLoan = x.cover - x.limit;
  if (!(x.limit >= 0) || !(termLoan > 0) || !(x.ratePct > 0) || !(months > 0) || !(x.holidayMonths >= 0) || !Number.isInteger(x.holidayMonths)) return undefined;
  const fee = cgtmseFee(x.cover, x.concessions);
  if (!fee) return undefined;
  const loan: LoanTerms = { amount: termLoan, ratePct: x.ratePct, disbursed: x.disbursed, moratoriumMonths: x.holidayMonths, instalments: months, frequency: 'monthly', style: 'emi' };
  const debt = amortization(loan), when = loanTimeline(loan);
  if (!('months' in debt) || !('years' in when)) return undefined;
  const at = monthAfter(x.disbursed, x.holidayMonths), start = `${at.year}-${String(at.month).padStart(2, '0')}`;
  const base = { id: 'cgtmse' as const, ratePct: fee.ratePct, guaranteed: termLoan, netted: 0, held: 0, heldMonths: 0, limit: x.limit, start, fys: when.years };
  const years = guaranteeFee({ ...base, months: debt.months }), again = guaranteeFeeCheck({ ...base, loan });
  if (years.some((y, k) => !same(y.termLoan, again[k].termLoan) || !same(y.workingCapital, again[k].workingCapital))) return undefined;
  return { fee, termLoan, limit: x.limit, firstYear: fee.fee, years, total: years.reduce((t, y) => t + y.total, 0), lastInstalment: when.lastInstalment };
}
