/**
 * The five loan-route calculators (AIO1, Rahul, 28-12-2026): a Mudra loan's level, EMI, guarantee fee and cash cover; the
 * CGTMSE guarantee and what its fee adds to the rate; PMEGP's split with its EMI; the loan routes open to a project; and
 * what a moratorium costs. Rules: engine/data/scheme-rules.json and report.json. Each amount is worked twice by another
 * route and withheld (undefined) when the two part. Pure, no DOM. Worked by hand in tests/scheme-bench-engine.test.ts.
 */
import RULES from './data/scheme-rules.json';
import { cgtmseFee, mudraFit, pmegpSplit, type Activity, type Area, type Category, type CgtmseFee, type MudraFit, type PmegpSplit } from './guide-schemes';
import { isSchedule, repaymentSchedule, type Plan, type Schedule } from './schedule';
import { checkSchedule } from './schedule-check';
import { emi, least, outstandingAfter } from './util';

export const SCHEME_RULES = RULES;
const same = (a: number, b: number) => Math.abs(a - b) <= 0.005 + 1e-9 * Math.abs(a);

/** A level EMI rounded up to the rupee, its closing balance run down month by month as well as by the closed form. */
function level(amount: number, ratePct: number, months: number): number | undefined {
  if (!(amount > 0) || !(ratePct > 0) || !(months >= 1) || !Number.isInteger(months)) return undefined;
  const e = emi(amount, ratePct, months);
  let left = amount;
  for (let k = 1; k < months; k++) left += (left * ratePct) / 1200 - e;
  return Math.abs(left - outstandingAfter(amount, ratePct, months, months - 1, e)) <= 1 && left * (1 + ratePct / 1200) <= e + 0.01 ? e : undefined;
}

export interface MudraIn { loan: number; tarunRepaid: boolean; ratePct: number; years: number; surplusMonth: number; drawingsMonth: number }
export interface MudraBench {
  fit: MudraFit;
  /** Above ₹10 lakh and no Tarun loan repaid: Tarun Plus is not open. */
  blocked: boolean;
  emi: number; feeYear: number; feeMonth: number;
  /** The EMI and a twelfth of the year's fee. */
  dueMonth: number;
  /** The month's cash ÷ what is due, before and after the household's drawings. */
  coverBefore: number; coverAfter: number; leftMonth: number;
}
/** A Mudra loan's level and what it costs a month in its first year, with CGFMU's fee on the amount sanctioned. */
export function mudraBench(x: MudraIn): MudraBench | undefined {
  const fit = mudraFit(x.loan, 0), e = level(x.loan, x.ratePct, Math.round(x.years * 12));
  if (!fit || fit.over || e === undefined || !(x.surplusMonth >= 0) || !(x.drawingsMonth >= 0)) return undefined;
  const feeYear = (x.loan * RULES.cgfmu.ratePct) / 100, dueMonth = e + feeYear / 12, leftMonth = x.surplusMonth - x.drawingsMonth - dueMonth;
  const coverBefore = x.surplusMonth / dueMonth, coverAfter = (x.surplusMonth - x.drawingsMonth) / dueMonth;
  // Again by the year: twelve EMIs and the fee, and the cover after drawings as 1 plus what is left on what is due.
  if (!same(dueMonth * 12, 12 * e + (x.loan / 100) * RULES.cgfmu.ratePct) || Math.abs(1 + leftMonth / dueMonth - coverAfter) > 1e-9) return undefined;
  return { fit, blocked: fit.needsTarun && !x.tarunRepaid, emi: e, feeYear, feeMonth: feeYear / 12, dueMonth, coverBefore, coverAfter, leftMonth };
}

export type CoverGroup = keyof typeof RULES.cgtmseCover.groups;
export const COVER_GROUPS = Object.keys(RULES.cgtmseCover.groups) as CoverGroup[];
export interface CgtmseCover { pct: number; covered: number; uncovered: number; firstClaim: number; fee: CgtmseFee; emi: number; dueMonth: number; /** The rate a year with the fee in it. */ allInPct: number }
/** The share of a loan CGTMSE guarantees for a borrower and a loan size (CGS-I para 9). */
export function coverPct(loan: number, group: CoverGroup): { pct: number; concessions: number } | undefined {
  const c = RULES.cgtmseCover, k = c.upTo.findIndex((top) => loan <= top);
  return loan > 0 && k >= 0 ? { pct: c.groups[group].pct[k], concessions: c.groups[group].concessions[k] } : undefined;
}
export type Lender = 'bank' | 'nbfc' | 'small' | 'mfi';
/** The kinds of lender whose own ceiling under CGTMSE holds this loan, the widest first (CGS-I para 4). */
export const cgtmseLenders = (loan: number): Lender[] => RULES.cgtmseLenders.rows.filter((x) => loan > 0 && loan <= x.cap).map((x) => x.id as Lender);
/** A term loan under CGTMSE: the guarantee, the first year's fee, the EMI, and the rate the borrower pays once the fee is
 * counted: the monthly rate at which the loan equals every EMI and every fee, a fee being due when the loan is drawn and
 * at each anniversary on what is then outstanding. */
export function cgtmseCover(loan: number, group: CoverGroup, ratePct: number, years: number): CgtmseCover | undefined {
  const share = coverPct(loan, group), n = Math.round(years * 12), e = level(loan, ratePct, n);
  if (!share || e === undefined) return undefined;
  const fee = cgtmseFee(loan, share.concessions);
  if (!fee) return undefined;
  const covered = (loan * share.pct) / 100, uncovered = loan - covered, r = ratePct / 1200;
  if (!same(uncovered, (loan * (100 - share.pct)) / 100)) return undefined;
  const pays: number[] = [];
  let left = loan;
  for (let k = 0; k <= n; k++) {
    if (k > 0) left = Math.max(0, left * (1 + r) - Math.min(e, left * (1 + r)));
    const due = k === 0 ? 0 : k < n ? e : outstandingAfter(loan, ratePct, n, n - 1, e) * (1 + r);
    pays.push(due + (k % 12 === 0 && k < n ? (left * fee.ratePct) / 100 : 0));
  }
  const worth = (i: number) => pays.reduce((t, p, k) => t + p / (1 + i) ** k, 0) - loan;
  if (!(worth(0) > 0)) return undefined;
  const i = least(0, 0.2, (x) => worth(x) <= 0);
  if (i === undefined) return undefined;
  // Again as a running loan at that rate: every payment made, nothing is left.
  const end = pays.slice(1).reduce((b, p) => b * (1 + i) - p, loan - pays[0]);
  if (Math.abs(end) > 0.01 * (1 + loan / 1e6)) return undefined;
  return { pct: share.pct, covered, uncovered, firstClaim: (covered * RULES.cgtmseCover.firstClaimPct) / 100, fee, emi: e, dueMonth: e + fee.fee / 12, allInPct: i * 1200 };
}

export interface PmegpBench { split: PmegpSplit; emi: number; emiWithout: number }
/** PMEGP's split of a project cost, and the EMI on the loan once the subsidy is set off, beside the EMI on the whole loan. */
export function pmegpBench(cost: number, category: Category, area: Area, activity: Activity, ratePct: number, years: number): PmegpBench | undefined {
  const split = pmegpSplit(cost, category, area, activity), n = Math.round(years * 12);
  if (!split || !same(split.own + split.margin + split.repaid, cost)) return undefined;
  const e = level(split.repaid, ratePct, n), whole = level(split.loan, ratePct, n);
  return e === undefined || whole === undefined ? undefined : { split, emi: e, emiWithout: whole };
}

export type Sector = 'manufacturing' | 'service' | 'trading';
export type RouteId = 'mudra' | 'bankfree' | 'cgtmse' | 'secured' | 'pmegp';
export type Fit = 'yes' | 'if' | 'no';
export interface Routes {
  loan: number; ownPct: number; emi: number;
  /** The route to open first, then each route and how it stands. */
  first: RouteId; routes: { id: RouteId; fit: Fit }[];
  /** A cash credit limit is likely beside the term loan (a trader's stock), so the bank reads CMA data. */
  cma: boolean;
}
/** The loan a project needs once the owner's margin is in, and which routes are open to a micro or small enterprise. Up to
 * the RBI's collateral-free ceiling a bank may not take collateral, offered or not; above it, collateral decides between a
 * secured loan and CGTMSE's guarantee, which stops at ₹10 crore. */
export function loanRoutes(outlay: number, own: number, sector: Sector, collateral: boolean, ratePct: number, years: number): Routes | undefined {
  if (!(outlay > 0) || !(own >= 0) || !(own < outlay)) return undefined;
  const loan = outlay - own, e = level(loan, ratePct, Math.round(years * 12)), ownPct = (own / outlay) * 100;
  if (e === undefined || !same((loan / outlay) * 100, 100 - ownPct)) return undefined;
  const fit = mudraFit(loan, 0) as MudraFit, free = loan <= RULES.collateralFree.ceiling;
  const most = RULES.cgtmseCover.upTo[RULES.cgtmseCover.upTo.length - 1], split = pmegpSplit(outlay, 'special', 'rural', sector === 'manufacturing' ? sector : 'service') as PmegpSplit;
  const routes: Routes['routes'] = [
    { id: 'mudra', fit: fit.over ? 'no' : fit.needsTarun ? 'if' : 'yes' },
    { id: 'bankfree', fit: free ? 'yes' : 'no' },
    { id: 'cgtmse', fit: loan > most ? 'no' : free || collateral ? 'if' : 'yes' },
    { id: 'secured', fit: free ? 'no' : collateral ? 'yes' : loan > most ? 'if' : 'no' },
    { id: 'pmegp', fit: split.capped || own < split.own ? 'no' : 'if' },
  ];
  const first = routes.find((r) => r.fit === 'yes' && (r.id !== 'cgtmse' || !collateral))?.id ?? 'secured';
  return { loan, ownPct, emi: e, first, routes, cma: sector === 'trading' };
}

export type Treat = 'paid' | 'added';
export interface MoratoriumIn { amount: number; ratePct: number; /** The whole tenure, the moratorium inside it. */ months: number; holiday: number; treat: Treat }
export interface Moratorium {
  emi: number; instalments: number; interest: number; added: number; base: number;
  years: Schedule['years'];
  /** The same loan and tenure with no moratorium. */
  plain: { emi: number; interest: number; firstYear: number };
  extraInterest: number; extraEmi: number;
  /** Interest and principal paid in the first twelve months, and in the next twelve. */
  firstYear: number; secondYear: number;
}
/** What a moratorium costs: the loan's schedule beside the same loan's with none, over the same whole tenure. */
export function moratoriumCost(x: MoratoriumIn): Moratorium | undefined {
  const run = (holidayMonths: number): Schedule | undefined => {
    const plan: Plan = { amount: x.amount, ratePct: x.ratePct, tenureMonths: x.months, holidayMonths, ...(holidayMonths ? { holidayInterest: x.treat } : {}), every: 1, kind: 'emi' };
    const s = repaymentSchedule(plan);
    return isSchedule(s) && !checkSchedule(plan, s).length ? s : undefined;
  };
  const s = run(x.holiday), p = run(0);
  if (!s || !p) return undefined;
  const paidIn = (z: Schedule, from: number, to: number) => z.rows.filter((r) => r.k > from && r.k <= to).reduce((t, r) => t + r.paid, 0);
  return {
    emi: s.first, instalments: s.count, interest: s.interest, added: s.added, base: s.base, years: s.years,
    plain: { emi: p.first, interest: p.interest, firstYear: paidIn(p, 0, 12) },
    extraInterest: s.interest - p.interest, extraEmi: s.first - p.first, firstYear: paidIn(s, 0, 12), secondYear: paidIn(s, 12, 24),
  };
}
