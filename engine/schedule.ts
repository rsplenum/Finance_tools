/**
 * The repayment schedule, every kind of repayment (REPAY1, D-BIZ-32): one engine for the schedule page, and the base the
 * other tools' loans grow onto (engine/loan.ts gives the same rows for the kinds it knows: tests/schedule.test.ts).
 * Month by month from the month the loan is drawn: the balance at the month's start, the month's interest, what is paid,
 * the principal repaid, and the balance at its end; then totalled by year. Pure, no DOM. Conventions:
 * engine/data/schedule.json. Every schedule is worked again a second way (engine/schedule-check.ts).
 *
 * The kinds (Rahul, 26-11-2026, his list as examples, rule 16):
 * - `emi`: the same instalment, interest and principal together, every time.
 * - `equal-principal`: the same principal every time, interest on the balance on top (the instalment falls).
 * - `step`: an instalment that rises (progressive) or falls by a step at each new year of repayment.
 * - `tiered`: up to four tiers, each a number of instalments at its own instalment; the last tier's is worked out.
 * - `staggered`: each year of repayment repays its own share of the loan, in equal principal within the year.
 * - `balloon`: level instalments, with a large last payment (the balloon) on top of the last.
 * - `bullet`: interest only, the whole loan repaid in one payment at the end.
 * - `negotiated`: the principal of each instalment as agreed, in runs; the last run repays what is left.
 * And for every kind: a holiday with its interest paid or added, instalments every 1, 3, 6 or 12 months, interest paid
 * monthly while principal falls less often (principal kinds), part-prepayments and rate changes from an instalment.
 */
import DATA from './data/schedule.json';
import { fyOf, monthAfter } from './loan';

export type Kind = 'emi' | 'equal-principal' | 'step' | 'tiered' | 'staggered' | 'balloon' | 'bullet' | 'negotiated';
export const KINDS: Kind[] = ['emi', 'equal-principal', 'step', 'tiered', 'staggered', 'balloon', 'bullet', 'negotiated'];
/** Months between instalments. */
export type Every = 1 | 3 | 6 | 12;
export const EVERY: Every[] = [1, 3, 6, 12];
/** Kinds whose instalment is set and the principal is what is left after interest; the others set the principal. */
export const LEVEL_KINDS: Kind[] = ['emi', 'step', 'tiered', 'balloon'];
export const isLevel = (k: Kind) => LEVEL_KINDS.includes(k);
export const TIERS_MOST = DATA.tiersMost;

/** A tier: this many instalments of this amount; the last tier has none, it is worked out to repay the loan. */
export interface Tier { count: number; instalment?: number }
/** A run of a negotiated repayment: this many instalments, each repaying this principal; the last run has none. */
export interface Run { count: number; principal?: number }
/** A part-prepayment, paid with instalment `at`: then the instalment is kept and the loan ends sooner, or the end kept. */
export interface Prepay { at: number; amount: number; then: 'sooner' | 'smaller' }
/** A new yearly rate from instalment `at`: it applies to that instalment's period and after. */
export interface RateChange { at: number; ratePct: number }
/** A later draw of a loan drawn in stages: month `k` of the loan (from 1, the month first drawn) and its share in %. */
export interface Draw { k: number; pct: number }

export interface Plan {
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
  /** `staggered`: each repayment year's share of the loan, in %, adding to 100. */
  shares?: number[];
  /** `balloon`: the amount paid on top of the last instalment. */
  balloon?: number;
  /** A level kind's lump paid on top of the tenure's last instalment (a bullet at the loan's end, ELIG7): the level is
   * worked with it, as a balloon's is. */
  endLump?: number;
  /** The most tiers a tiered plan may have, when a caller splits a tier (a bullet inside one, ELIG7); else `tiersMost`. */
  tiersMost?: number;
  runs?: Run[];
  prepay?: Prepay[];
  rates?: RateChange[];
  /** Figures unrounded, to the paisa (the DSCR's and the project report's way); else rounded as a lender does. */
  exact?: boolean;
}

/** A fact the schedule waits for, or a fact that cannot stand as typed. */
export type Need =
  | 'amount' | 'rate' | 'tenure' | 'holiday' | 'holidayInterest' | 'every' | 'kind' | 'fit'
  | 'step' | 'tiers' | 'tierCount' | 'tierAmount' | 'shares' | 'sharesSum' | 'balloon' | 'runs' | 'runCount' | 'runPrincipal' | 'runsOver'
  | 'prepay' | 'rates' | 'draws' | 'endLump';

export interface Row {
  /** Month of the loan, from 1 (the month drawn). */
  k: number;
  /** 'YYYY-MM' when the start is given. */
  month?: string;
  /** The financial year ('2026-27') or the loan's year ('Year 1'). */
  year: string;
  opening: number; interest: number; principal: number;
  /** All paid this month: interest paid and principal, without a prepayment. */
  paid: number;
  closing: number;
  ratePct: number;
  instalment?: number;
  /** Interest added to the loan in place of being paid (a holiday month, when added). */
  added?: number;
  /** A later draw of a loan drawn in stages, joining the balance as this month starts (in `opening`). */
  drawn?: number;
  prepaid?: number;
}
export interface Year { year: string; interest: number; principal: number; paid: number; closing: number; instalments: number; added?: number; prepaid?: number }
/** One run of equal instalments in the schedule, for the read-back ("36 of ₹33,214, then 1 of ₹33,190"). */
export interface Stretch { from: number; to: number; amount: number }

export interface Schedule {
  rows: Row[]; years: Year[];
  /** Instalments paid (fewer than planned when a prepayment ends the loan sooner). */
  count: number; planned: number;
  /** The balance when the holiday ends: what the instalments repay. */
  base: number;
  interest: number; added: number; paid: number; prepaid: number;
  first: number; last: number; largest: number;
  /** The instalments in runs of the same amount. */
  stretches: Stretch[];
  /** Months whose instalment pays less than the month's interest, so the balance grows (a low first tier or step). */
  grows: number[];
  byFy: boolean;
}
export type Result = { needs: Need[] } | Schedule;
export const isSchedule = (r: Result): r is Schedule => !('needs' in r);

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
const whole = (n: number | undefined): n is number => ok(n) && Number.isInteger(n);

/** The furthest the schedule works: a rate a year, and a term in months with the holiday. Each tool's own list of what
 * it needs asks within these first, so terms past them are asked again, never worked into an error (SIM0's walk). */
export const MOST = { ratePct: 60, tenureMonths: 600 } as const;

/** The facts missing or wrong, in the order the page asks them; none when the schedule can be worked. */
export function needsOf(p: Plan): Need[] {
  const out: Need[] = [];
  if (!ok(p.amount) || p.amount <= 0) out.push('amount');
  if (!ok(p.ratePct) || p.ratePct < 0 || p.ratePct > MOST.ratePct) out.push('rate');
  if (!whole(p.tenureMonths) || p.tenureMonths < 1 || p.tenureMonths > MOST.tenureMonths) out.push('tenure');
  if (!whole(p.holidayMonths) || p.holidayMonths < 0) out.push('holiday');
  if ((p.holidayMonths ?? 0) > 0 && !p.holidayInterest) out.push('holidayInterest');
  if (!p.every || !EVERY.includes(p.every)) out.push('every');
  if (!p.kind || !KINDS.includes(p.kind)) out.push('kind');
  if (out.length) return out;
  const d = p.draws ?? [], H0 = p.holidayMonths as number;
  if (d.length && (d.some((x) => !whole(x.k) || x.k < 2 || x.k > H0 || !ok(x.pct) || x.pct <= 0) || d.reduce((a, x) => a + x.pct, 0) >= 100)) out.push('draws');
  if (out.length) return out;
  const n = count(p);
  if (!(n >= 1) || !Number.isInteger(n)) return ['fit'];
  const base = p.amount as number;
  if (p.kind === 'step' && (!ok(p.stepPct) || p.stepPct <= -100 || p.stepPct > 100)) out.push('step');
  if (p.kind === 'tiered') {
    const t = p.tiers ?? [];
    if (t.length < 2 || t.length > Math.max(TIERS_MOST, p.tiersMost ?? 0)) out.push('tiers');
    else if (t.some((x) => !whole(x.count) || x.count < 1) || t.reduce((a, x) => a + x.count, 0) !== n) out.push('tierCount');
    else if (t.slice(0, -1).some((x) => !ok(x.instalment) || (x.instalment as number) <= 0)) out.push('tierAmount');
  }
  if (p.kind === 'staggered') {
    const s = p.shares ?? [];
    if (s.length !== repaymentYears(p) || s.some((x) => !ok(x) || x < 0)) out.push('shares');
    else if (Math.abs(s.reduce((a, x) => a + x, 0) - 100) > 0.001) out.push('sharesSum');
  }
  if (p.kind === 'balloon' && (!ok(p.balloon) || p.balloon <= 0 || p.balloon >= base)) out.push('balloon');
  if (p.endLump !== undefined && (!ok(p.endLump) || p.endLump < 0 || p.endLump >= base || !isLevel(p.kind as Kind))) out.push('endLump');
  if (p.kind === 'negotiated') {
    const r = p.runs ?? [];
    if (r.length < 1) out.push('runs');
    else if (r.some((x) => !whole(x.count) || x.count < 1) || r.reduce((a, x) => a + x.count, 0) !== n) out.push('runCount');
    else if (r.slice(0, -1).some((x) => !ok(x.principal) || (x.principal as number) < 0)) out.push('runPrincipal');
  }
  if ((p.prepay ?? []).some((x) => !whole(x.at) || x.at < 1 || x.at >= n || !ok(x.amount) || x.amount <= 0)) out.push('prepay');
  if ((p.rates ?? []).some((x) => !whole(x.at) || x.at < 1 || x.at > n || !ok(x.ratePct) || x.ratePct < 0 || x.ratePct > 60)) out.push('rates');
  return out;
}

/** The lump paid on top of instalment `j`: a balloon's or a bullet's at the tenure's last (`n`), else none. */
export const lumpAt = (p: Plan, j: number, n: number) =>
  j === n ? (p.kind === 'balloon' ? (p.balloon as number) : 0) + (p.endLump ?? 0) : 0;

/** Instalments in the tenure: the months after the holiday, in periods of `every` months (not whole: the tenure does not fit). */
export const count = (p: Pick<Plan, 'tenureMonths' | 'holidayMonths' | 'every'>) =>
  ((p.tenureMonths as number) - (p.holidayMonths as number)) / (p.every as number);

/** Years of repayment, the last perhaps part of one: a staggered loan's shares, one a year. */
export const repaymentYears = (p: Pick<Plan, 'tenureMonths' | 'holidayMonths' | 'every'>) => Math.ceil((count(p) * (p.every as number)) / 12);

/** Instalments in a year of repayment. */
const perYear = (every: Every) => 12 / every;

/** The rate in force for instalment `j`'s period (and for the holiday, the rate typed). */
export function rateAt(p: Plan, j: number): number {
  let r = p.ratePct as number;
  for (const c of [...(p.rates ?? [])].sort((a, b) => a.at - b.at)) if (c.at <= j) r = c.ratePct;
  return r;
}

/** A level kind's instalment `j` as a multiple of the level (step: the step reached by its repayment year), or a fixed
 * amount (a tier's typed instalment). */
export function shapeOf(p: Plan, j: number): { fixed?: number; weight: number } {
  if (p.kind === 'step') return { weight: Math.pow(1 + (p.stepPct as number) / 100, Math.floor((j - 1) / perYear(p.every as Every))) };
  if (p.kind === 'tiered') {
    let upTo = 0;
    const tiers = p.tiers as Tier[];
    for (let t = 0; t < tiers.length; t++) {
      upTo += tiers[t].count;
      if (j <= upTo) return t < tiers.length - 1 ? { fixed: tiers[t].instalment as number, weight: 0 } : { weight: 1 };
    }
  }
  return { weight: 1 };
}

/**
 * A level kind's level from instalment `j0` on: the amount that, with the fixed instalments and the balloon, repays
 * `balance` by instalment `n` at `q` a period. Present values summed instalment by instalment (the check has closed forms).
 */
export function levelFrom(p: Plan, balance: number, j0: number, n: number, q: number): number {
  let fixed = 0, weights = 0, v = 1;
  for (let j = j0; j <= n; j++) {
    v /= 1 + q;
    const s = shapeOf(p, j);
    if (s.fixed !== undefined) fixed += s.fixed * v; else weights += s.weight * v;
  }
  // The balloon falls with the tenure's last instalment only: a level worked to a nearer end (a prepayment kept the
  // instalment) has none in it.
  const balloon = lumpAt(p, n, count(p)) * v;
  return weights > 0 ? (balance - fixed - balloon) / weights : 0;
}

/** A principal kind's principal at instalment `j`, on the base `base` (the balance when the holiday ends). */
export function principalOf(p: Plan, base: number, j: number, n: number): number {
  if (p.kind === 'equal-principal') return base / n;
  if (p.kind === 'bullet') return j === n ? base : 0;
  if (p.kind === 'staggered') {
    const y = Math.floor((j - 1) / perYear(p.every as Every)), inYear = Math.min(perYear(p.every as Every), n - y * perYear(p.every as Every));
    return (base * (p.shares as number[])[y]) / 100 / inYear;
  }
  // negotiated: each run's principal, the last run what is left, in equal parts.
  const runs = p.runs as Run[];
  let upTo = 0, before = 0;
  for (let t = 0; t < runs.length; t++) {
    upTo += runs[t].count;
    if (t === runs.length - 1) return (base - before) / runs[t].count;
    if (j <= upTo) return runs[t].principal as number;
    before += runs[t].count * (runs[t].principal as number);
  }
  return 0;
}

const yearName = (p: Plan, k: number) => {
  if (!p.start) return `Year ${Math.ceil(k / 12)}`;
  const { year, month } = monthAfter(p.start, k - 1);
  return fyOf(year, month);
};
const monthName = (p: Plan, k: number) => {
  if (!p.start) return undefined;
  const { year, month } = monthAfter(p.start, k - 1);
  return `${year}-${String(month).padStart(2, '0')}`;
};

/** The schedule, or the facts it waits for. */
export function repaymentSchedule(p: Plan): Result {
  const needs = needsOf(p);
  if (needs.length) return { needs };
  // Rounding as the lender does (engine/data/schedule.json), or none.
  const roundI = p.exact ? (x: number) => x : (x: number) => Math.round(x);
  const roundUp = p.exact ? (x: number) => x : (x: number) => Math.ceil(x - 1e-9);
  const H = p.holidayMonths as number, every = p.every as Every, n = count(p);
  const level = isLevel(p.kind as Kind), monthly = !level && Boolean(p.interestMonthly) && every > 1;
  const rows: Row[] = [], grows: number[] = [];
  // Drawn in stages (A8): the first draw is the loan less the later ones; each later one joins the balance as its month starts.
  const draws = p.draws ?? [], drawnIn = (k: number) => draws.filter((x) => x.k === k).reduce((a, x) => a + ((p.amount as number) * x.pct) / 100, 0);
  let balance = (p.amount as number) - draws.reduce((a, x) => a + ((p.amount as number) * x.pct) / 100, 0);

  // The holiday: interest paid as it falls, added to the loan at each month's end, or charged on the amount drawn and owed
  // until the holiday's last month pays it all (`lump`): owed, never added to the balance that bears interest.
  let owed = 0;
  for (let k = 1; k <= H; k++) {
    const dk = drawnIn(k), drew = dk ? { drawn: dk } : {};
    balance += dk;
    const r = p.ratePct as number, i = roundI((balance * r) / 1200), opening = balance + owed;
    if (p.holidayInterest === 'added') {
      balance += i;
      rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: 0, closing: balance, ratePct: r, added: i, ...drew });
    } else if (p.holidayInterest === 'lump') {
      // Owed through the holiday; its last month pays the whole sum, as principal repaying the interest added (so tax
      // deducts it then, D-POL-29), and the balance is the amount drawn again.
      owed += i;
      const pays = k === H ? owed : 0;
      rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: pays, paid: pays, closing: balance + owed - pays, ratePct: r, added: i, ...drew });
      if (k === H) owed = 0;
    } else rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: i, closing: balance, ratePct: r, ...drew });
  }
  const base = balance;

  // The instalments, worked again from the balance whenever a rate change or a prepayment asks (to the same end).
  if (p.kind === 'negotiated' && (p.runs as Run[]).slice(0, -1).reduce((a, x) => a + x.count * (x.principal as number), 0) > base) return { needs: ['runsOver'] };
  // `end`: the instalment the loan is planned to end on, the tenure's last until a prepayment that keeps the instalment
  // brings it nearer; a later rate change works the instalment again to that end, never back to the tenure's (REPAY1 review).
  let lvl = 0, scale = 1, end = n;
  const solve = (j: number) => {
    if (level) lvl = roundUp(levelFrom(p, balance, j, end, (rateAt(p, j) * every) / 1200));
  };
  solve(1);
  /** The instalment by which the kept level repays `balance`, from instalment `j` at today's rate, worked exact. */
  const endFrom = (j: number) => {
    const q = (rateAt(p, j) * every) / 1200;
    let b = balance;
    for (let t = j; t <= n; t++) {
      const s = shapeOf(p, t);
      b = b * (1 + q) - (s.fixed ?? lvl * s.weight) - lumpAt(p, t, n);
      if (b <= 1e-6) return t;
    }
    return n;
  };
  // A principal kind's principal: equal principal up to the rupee (the stated convention); the others to the nearest rupee
  // of the balance planned, so a year's or a run's rounding is settled inside it, never carried to the loan's last instalment.
  let planned = base;
  const plannedPrincipal = (j: number) => {
    const x = principalOf(p, base, j, n) * scale;
    if (p.kind === 'equal-principal') return roundUp(x);
    planned -= x;
    return roundI(balance - planned);
  };
  let paidCount = 0;
  for (let j = 1; j <= n && balance > (p.exact ? 1e-7 : 0); j++) {
    const rate = rateAt(p, j);
    if (j > 1 && rate !== rateAt(p, j - 1) && level) solve(j);
    let accrued = 0;
    for (let m = 1; m <= every; m++) {
      const k = H + (j - 1) * every + m, opening = balance, i = roundI((balance * rate) / 1200);
      const row: Row = { k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: 0, closing: balance, ratePct: rate };
      if (monthly) row.paid = i; else accrued += i;
      if (m === every) {
        // The instalment: a level kind's amount pays the period's interest first; a principal kind's adds it.
        const last = j === end;
        let principal: number;
        if (level) {
          const s = shapeOf(p, j);
          const due = s.fixed ?? roundUp(lvl * s.weight);
          principal = due - accrued + lumpAt(p, j, n);
        } else principal = plannedPrincipal(j);
        if (last || principal >= balance) principal = balance;
        if (principal < 0) grows.push(k);
        balance -= principal;
        row.principal = principal;
        row.paid += principal + accrued;
        row.instalment = j;
        paidCount = j;
        const pre = (p.prepay ?? []).filter((x) => x.at === j);
        for (const x of pre) {
          const amt = Math.min(x.amount, balance);
          balance -= amt;
          planned -= amt;
          row.prepaid = (row.prepaid ?? 0) + amt;
          if (x.then === 'sooner' && balance > 0 && level && j < n) end = endFrom(j + 1);
          if (x.then === 'smaller' && balance > 0) {
            if (level) solve(j + 1);
            else {
              // The principal still due, scaled down to the balance left.
              let due = 0;
              for (let t = j + 1; t <= n; t++) due += principalOf(p, base, t, n) * scale;
              if (due > 0) scale *= balance / due;
              planned = balance;
            }
          }
        }
      }
      row.closing = balance;
      rows.push(row);
    }
  }

  // By year: the financial year when the start is given, else the loan's own years.
  const years: Year[] = [];
  for (const r of rows) {
    let y = years[years.length - 1];
    if (!y || y.year !== r.year) years.push(y = { year: r.year, interest: 0, principal: 0, paid: 0, closing: 0, instalments: 0 });
    y.interest += r.interest; y.principal += r.principal; y.paid += r.paid; y.closing = r.closing;
    if (r.instalment) y.instalments++;
    if (r.added) y.added = (y.added ?? 0) + r.added;
    if (r.prepaid) y.prepaid = (y.prepaid ?? 0) + r.prepaid;
  }
  const inst = rows.filter((r) => r.instalment), amounts = inst.map((r) => r.paid);
  const stretches: Stretch[] = [];
  for (const r of inst) {
    const s = stretches[stretches.length - 1];
    if (s && Math.abs(s.amount - r.paid) < (p.exact ? 0.005 : 0.5)) s.to = r.instalment as number;
    else stretches.push({ from: r.instalment as number, to: r.instalment as number, amount: r.paid });
  }
  const sum = (f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0);
  return {
    rows, years, count: paidCount, planned: n, base,
    interest: sum((r) => r.interest), added: sum((r) => r.added ?? 0), paid: sum((r) => r.paid), prepaid: sum((r) => r.prepaid ?? 0),
    first: amounts[0] ?? 0, last: amounts[amounts.length - 1] ?? 0, largest: Math.max(0, ...amounts),
    stretches, grows, byFy: Boolean(p.start),
  };
}

/** The same loan repaid by an EMI (no prepayment or rate change), to set the kind chosen against: its total interest. */
export function againstEmi(p: Plan): Schedule | undefined {
  const r = repaymentSchedule({ ...p, kind: 'emi', interestMonthly: false, prepay: [], rates: [] });
  return isSchedule(r) ? r : undefined;
}

/** The schedule set against two others on the same loan (REPAY1 review): the kind against an EMI with the same holiday,
 * prepayments and rate changes (none when the kind is an EMI); and the interest the prepayments save, against the same
 * schedule without them. Differences worked here, never on the page (rule 12). */
export interface Compared { emi?: { interest: number; more: number }; prepaySaves?: number }
export function compared(p: Plan, s: Schedule): Compared {
  const out: Compared = {};
  if (p.kind !== 'emi') {
    const e = repaymentSchedule({ ...p, kind: 'emi', interestMonthly: false });
    if (isSchedule(e)) out.emi = { interest: e.interest, more: s.interest - e.interest };
  }
  if ((p.prepay ?? []).length) {
    const w = repaymentSchedule({ ...p, prepay: [] });
    if (isSchedule(w)) out.prepaySaves = w.interest - s.interest;
  }
  return out;
}
