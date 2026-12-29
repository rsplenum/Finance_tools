/**
 * The SEO2c guides' figures (rows 5 to 10 of "The cut", docs/SEO-PLAN.md): a prepayment, the three ways to repay (one EMI,
 * equal principal, a flat rate), the largest home loan on a salary, a loan against property, and a house's cost a sq ft.
 * Each is the engines' own (the repayment schedule, the eligibility, the estimate), worked again by another route here and
 * withheld (undefined) when the two disagree; the pages and their calculators only print what comes back. Pure, no DOM.
 */
import { repaymentSchedule, isSchedule, type Plan, type Schedule, type Year } from './schedule';
import { emi, outstandingAfter } from './util';
import { solveRate } from './loan';
import { checkedEligibility } from './eligibility-check';
import type { EligInput, Way } from './eligibility';
import { architect, levelRuns, CITIES, R as ARCH } from './architect';
import { LEVEL_NAMES } from './architect-rules';
export { TAKE_HOME, ROUND_TO } from './eligibility';
export { LEVEL_NAMES };

const level = (p: Omit<Plan, 'kind' | 'holidayMonths' | 'every'> & { kind?: Plan['kind'] }): Schedule | undefined => {
  const s = repaymentSchedule({ holidayMonths: 0, every: 1, kind: 'emi', ...p });
  return isSchedule(s) ? s : undefined;
};

export interface Prepayment {
  emi: number; months: number; interest: number;
  /** The instalment the lump is paid with (its number, from 1) and the balance just before the lump. */
  at: number; lump: number; balance: number;
  /** Keep the EMI: the loan ends sooner. */
  sooner: { count: number; fewer: number; interest: number; saves: number; last: number };
  /** Keep the end: the EMI falls. */
  smaller: { emi: number; interest: number; saves: number; last: number };
}
/**
 * A lump paid with instalment `at` of a level EMI loan, both ways a lender offers: the same EMI for fewer months, or a
 * smaller EMI to the same end. The repayment schedule's figures (engine/schedule.ts), checked against the closed forms:
 * the balance by `outstandingAfter`, the months left by the logarithm of the annuity, the new EMI by `emi` on the months
 * left; within a rupee an instalment for the schedule's rounding.
 */
export function prepayment(amount: number, ratePct: number, years: number, start: string, at: number, lump: number): Prepayment | undefined {
  const n = Math.round(years * 12), r = ratePct / 1200;
  if (!(amount > 0) || !(ratePct > 0) || !(n > 0) || !(lump > 0) || !Number.isInteger(at) || at < 1 || at >= n) return undefined;
  const base = level({ amount, ratePct, tenureMonths: n, start }), e = emi(amount, ratePct, n), balance = outstandingAfter(amount, ratePct, n, at, e);
  if (!base || base.first !== e || lump >= balance) return undefined;
  const sooner = level({ amount, ratePct, tenureMonths: n, start, prepay: [{ at, amount: lump, then: 'sooner' }] });
  const smaller = level({ amount, ratePct, tenureMonths: n, start, prepay: [{ at, amount: lump, then: 'smaller' }] });
  if (!sooner || !smaller) return undefined;
  const left = balance - lump, m = Math.ceil(-Math.log(1 - (left * r) / e) / Math.log(1 + r) - 1e-9);
  const lastSooner = outstandingAfter(left, ratePct, 0, m - 1, e) * (1 + r), interestSooner = e * (at + m - 1) + lastSooner + lump - amount;
  const e2 = emi(left, ratePct, n - at), lastSmaller = outstandingAfter(left, ratePct, 0, n - at - 1, e2) * (1 + r), interestSmaller = e * at + e2 * (n - at - 1) + lastSmaller + lump - amount;
  const after2 = smaller.rows.find((x) => x.k === at + 1)?.paid ?? NaN;
  if (sooner.count !== at + m || Math.abs(sooner.interest - interestSooner) > n || Math.abs(after2 - e2) > 1 || Math.abs(smaller.interest - interestSmaller) > n || smaller.count !== n) return undefined;
  return {
    emi: e, months: n, interest: base.interest, at, lump, balance,
    sooner: { count: sooner.count, fewer: n - sooner.count, interest: sooner.interest, saves: base.interest - sooner.interest, last: sooner.last },
    smaller: { emi: after2, interest: smaller.interest, saves: base.interest - smaller.interest, last: smaller.last },
  };
}

export interface ThreeWays {
  months: number;
  emi: { emi: number; last: number; interest: number; paid: number; years: Year[] };
  /** Equal principal: the same share of the loan each month, interest on the balance; the first and last instalments. */
  principal: { share: number; first: number; last: number; interest: number; paid: number; years: Year[] };
  /** A flat rate charged on the whole loan for the whole tenure, and the rate on the balance it comes to. */
  flat: { ratePct: number; emi: number; interest: number; paid: number; onBalancePct: number };
}
/**
 * One loan three ways. One EMI and equal principal are the repayment schedule's, checked against the closed forms (the
 * EMI formula; equal principal's interest P × r × (n + 1) ÷ 2); the flat rate's EMI is P × (1 + f × years) ÷ n, and the
 * rate on the balance it comes to is `solveRate`'s (engine/loan.ts: the rate at which the flat EMIs are worth the loan), then checked
 * by the EMI formula at that rate, within a rupee.
 */
export function threeWays(amount: number, ratePct: number, years: number, start: string, flatPct: number): ThreeWays | undefined {
  const n = Math.round(years * 12), r = ratePct / 1200;
  if (!(amount > 0) || !(ratePct > 0) || !(n > 1) || !(flatPct > 0)) return undefined;
  const one = level({ amount, ratePct, tenureMonths: n, start }), eq = level({ amount, ratePct, tenureMonths: n, start, kind: 'equal-principal' });
  const e = emi(amount, ratePct, n);
  if (!one || !eq || one.first !== e) return undefined;
  const share = amount / n, first = share + amount * r, last = share * (1 + r), interest = amount * r * (n + 1) / 2;
  // The schedule rounds each instalment up to the rupee, so the principal runs ahead by under a rupee a month and the last
  // instalment is smaller by under a rupee for each before it.
  if (Math.abs(eq.first - first) > 1 || Math.abs(eq.last - last) > n || Math.abs(eq.interest - interest) > n) return undefined;
  const flatEmi = (amount * (1 + (flatPct / 100) * years)) / n;
  const q = solveRate(amount, flatEmi, n);
  if (q === undefined || !(q > 0)) return undefined;
  const onBalancePct = q * 1200;
  if (Math.abs((amount * q) / (1 - Math.pow(1 + q, -n)) - flatEmi) > 1) return undefined;
  return {
    months: n,
    emi: { emi: e, last: one.last, interest: one.interest, paid: one.paid, years: one.years },
    principal: { share, first: eq.first, last: eq.last, interest: eq.interest, paid: eq.paid, years: eq.years },
    flat: { ratePct: flatPct, emi: flatEmi, interest: flatEmi * n - amount, paid: flatEmi * n, onBalancePct },
  };
}

export interface LoanFit {
  largest: number; emi: number; months: number;
  counted: number; keep: number; running: number; room: number; foirPct: number;
  /** What holds the loan down: the income, or the property's value less the margin. */
  limit: 'income' | 'property';
  /** The loan the income alone carries, and the property's limit. */
  carries: number; cap: number;
  way: Way;
}
const fit = (i: EligInput): LoanFit | undefined => {
  const e = checkedEligibility(i), w = e.ways.emi;
  if (!e.check.ok || e.provisional || !w || e.counted === undefined || e.keep === undefined || e.room === undefined || e.foir === undefined || !e.limit) return undefined;
  const cap = i.asset?.value !== undefined && i.asset.marginPct !== undefined ? i.asset.value * (1 - i.asset.marginPct / 100) : Infinity;
  return { largest: w.largest, emi: w.first, months: w.months, counted: e.counted, keep: e.keep, running: e.running ?? 0, room: e.room, foirPct: e.foir, limit: e.limit,
    carries: w.capped && w.carries !== undefined ? w.carries : w.largest, cap, way: w };
};

export interface SalaryCase { gross: number; deductions: number; age: number; retireAge: number; running: number; ratePct: number; value: number; marginPct: number; today: string }
/** The largest home loan on a salary (a ready home), by the eligibility's own rules and check (engine/eligibility.ts). */
export const salaryLoan = (c: SalaryCase) => (c.gross > 0 && c.deductions >= 0 && c.age > 0 && c.retireAge > c.age && c.running >= 0 && c.ratePct > 0 && c.value > 0 ? fit({
  loan: 'home', purpose: 'ready', today: c.today, asset: { value: c.value, marginPct: c.marginPct }, letting: false,
  applicants: [{ profile: 'salaried', age: c.age, retireAge: c.retireAge, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: c.gross, deductions: c.deductions, hasVariable: false, hasBonus: false, taxIn: true }] }],
  running: c.running, ratePct: c.ratePct,
} as EligInput) : undefined);

export interface PropertyCase { profit: number; depreciation: number; tax: number; age: number; running: number; ratePct: number; years: number; value: number; marginPct: number; today: string }
/** The largest loan against property for a business owner's own needs, on the last year's return. */
export const propertyLoan = (c: PropertyCase) => (c.profit > 0 && c.depreciation >= 0 && c.tax >= 0 && c.age > 0 && c.running >= 0 && c.ratePct > 0 && c.years > 0 && c.value > 0 ? fit({
  loan: 'property', forWhom: 'own', today: c.today, asset: { value: c.value, marginPct: c.marginPct },
  applicants: [{ profile: 'business', age: c.age, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: c.profit, depreciation: c.depreciation, all3: true }], itr: { tax: c.tax, total: c.profit } }],
  running: c.running, ratePct: c.ratePct, years: c.years,
} as EligInput) : undefined);

export interface SqftCost { total: number; perSqft: number; cityName: string; cityFactor: number; reported?: [number, number]; sections: { id: string; name: string; amount: number }[] }
/** A new house's estimate and its cost a sq ft of built-up area (engine/architect.ts, worked twice there); its sections
 * add up to its total, checked here too. */
export function sqftCost(city: string, area: number, floors: number, lvl: 1 | 2 | 3 | 4 | 5): SqftCost | undefined {
  if (!(area > 0) || !(floors >= 1)) return undefined;
  const a = architect({ kind: 'build', property: 'house', floors, city, area, bhk: '2', level: lvl } as Parameters<typeof architect>[0]);
  if (!('total' in a)) return undefined;
  const on = a.sections.filter((s) => s.on && s.amount > 0), sum = on.reduce((t, s) => t + s.amount, 0);
  if (Math.abs(sum - a.total) > 1 || Math.abs(a.perSqft - a.total / area) > 1) return undefined;
  const c = CITIES.find((x) => x.id === city);
  return { total: a.total, perSqft: a.perSqft, cityName: a.cityName, cityFactor: a.cityFactor, ...(c ? { reported: c.cost } : {}), sections: on.map((s) => ({ id: s.id, name: s.name, amount: s.amount })) };
}
/** The same house at each of the five finishes. */
export function sqftLevels(city: string, area: number, floors: number): number[] | undefined {
  const l = levelRuns({ kind: 'build', property: 'house', floors, city, area, bhk: '2', level: 2 } as Parameters<typeof levelRuns>[0]);
  return 'totals' in l ? l.totals : undefined;
}
export const SQFT_CITIES = CITIES;
export const SQFT_RANGE = ARCH.cities.range;

/** What a reader repays early (AIO3): one lump with instalment `at`, and the same extra sum with every twelfth instalment. */
export interface EarlyIn { amount: number; ratePct: number; years: number; at: number; lump: number; yearly?: number; start: string }
/** One way of using it: how many instalments are paid, the EMI after the lump, the interest, and what that saves. */
export interface EarlyWay { count: number; fewer: number; emi: number; interest: number; saves: number }
export interface Early { emi: number; months: number; interest: number; balance: number; sooner: EarlyWay; smaller: EarlyWay }

/**
 * A prepayment both ways, with an optional extra payment every year: the repayment schedule's figures (engine/schedule.ts),
 * and again by a plain run of the balance month by month at the exact interest, the instalment worked again from the
 * annuity formula where it is lowered. Withheld when the two part by more than a rupee an instalment, the schedule's
 * rounding. A yearly payment stops once it would clear the loan; the last instalment then clears it.
 */
export function earlyRepayment(x: EarlyIn): Early | undefined {
  const { amount, ratePct, at, lump, start } = x, n = Math.round(x.years * 12), extra = x.yearly ?? 0, r = ratePct / 1200;
  if (!(amount > 0) || !(ratePct > 0) || !(n > 1) || !(lump >= 0) || !(extra >= 0) || !(lump + extra > 0) || !Number.isInteger(at) || at < 1 || at >= n) return undefined;
  const e = emi(amount, ratePct, n), balance = outstandingAfter(amount, ratePct, n, at, e), base = level({ amount, ratePct, tenureMonths: n, start });
  if (!base || base.first !== e || (lump > 0 && lump >= balance)) return undefined;
  const paidAt = (k: number) => (k === at ? lump : 0) + (k % 12 === 0 && k < n ? extra : 0);
  const way = (then: 'sooner' | 'smaller'): EarlyWay | undefined => {
    // The plain run, which also says at which instalments an extra sum is still due.
    const prepay: { at: number; amount: number; then: 'sooner' | 'smaller' }[] = [];
    let b = amount, pay = e, sum = 0, k = 0, before = e;
    while (b > 0.005 && k < n) {
      k++;
      const i = b * r, last = k === n || b + i <= pay;
      sum += i;
      b = last ? 0 : b + i - pay;
      const p = last ? 0 : paidAt(k);
      if (p > 0 && p < b) {
        b -= p; prepay.push({ at: k, amount: p, then });
        if (then === 'smaller') pay = emi(b, ratePct, n - k);
      }
      if (k === at) before = pay;
    }
    const s = level({ amount, ratePct, tenureMonths: n, start, prepay });
    if (!s || Math.abs(s.interest - sum) > n || Math.abs(s.count - k) > (then === 'sooner' ? 0 : 1)) return undefined;
    return { count: s.count, fewer: n - s.count, emi: before, interest: s.interest, saves: base.interest - s.interest };
  };
  const sooner = way('sooner'), smaller = way('smaller');
  return sooner && smaller ? { emi: e, months: n, interest: base.interest, balance, sooner, smaller } : undefined;
}
