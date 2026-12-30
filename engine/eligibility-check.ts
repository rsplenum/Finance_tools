/**
 * The eligibility worked again by other routes (money-maths-checks: every figure twice). The room is worked again from
 * the inputs by the year (each income a year, the take-home floor tested on the year's income), not from the engine's
 * counted lines; every way's schedule is run again month by month on the balance (not REPAY1's rows) and must close,
 * keep each instalment inside that month's room, and add up, as a sum of each payment's value today, to the loan; the
 * one-EMI loan and the tiers' loan must also be within ₹2,000 of what their room carries, so the rounding never hides a
 * loan larger than shown; the income a wanted loan needs is found by halving a range. Any disagreement withholds the
 * ways and the wanted loan: the page shows no figure the two routes do not both give.
 *
 * ELIG2: the asset's limit is worked again by scanning down by the thousand from its cost (RBI's band read at each
 * amount), and a way held to it must be one the room carries more than; lease rental discounting's room from the lease's
 * rent a year; a balloon's last payment and the interest-only months fit the room less what the sale or the sum at the end
 * repays; the no-cost EMI's interest from the closed form (the EMIs less the loan), its GST at the rate, and the rate a
 * year it costs by discounting what is paid.
 */
import { borrowerOf, taxSteps, STANDARD_DEDUCTION, type Borrower } from './tax';
import RATES_DATA from './data/eligibility.json';
import { REPO } from './repo-rate';
import { ROUND_TO, TAKE_HOME, TIERS, EXIT, FUTURE_RENT, COUNTED, SALARY, RUNNING, PROFIT, RBI_LTV, LRD_SHARE, NO_COST, OLD_PENSION, RETIRE_SHARE, COMMUTATION, PENSION_TAX, RENT_TAX, ITR, STREAMS, SIMPLE, BULLET_WAYS as BULLET_WAYS_AGAIN, incomeRule, loanRule, purposeRule, type EligInput, type Eligibility, type Way, type WayId, type AtRate, type Grows, eligibility } from './eligibility';

export interface EligCheck { ok: boolean; notes: string[] }

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** A month 'YYYY-MM' (or a date) split into its year and month; undefined when it does not read. */
function ym(s?: string): [number, number, number] | undefined {
  const p = (s ?? '').split('-').map(Number);
  if (p.length < 2 || p.length > 3 || p.some((x) => !Number.isInteger(x)) || p[1] < 1 || p[1] > 12) return undefined;
  return [p[0], p[1], p[2] ?? 1];
}
/** Months from one month to another by their years and months apart (the engine counts months from year 0). */
const apart = (from?: string, to?: string) => { const a = ym(from), b = ym(to); return a && b ? (b[0] - a[0]) * 12 + (b[1] - a[1]) : undefined; };

/** The monthly rate at which n EMIs of E repay P, by Newton's method on the annuity (the engine halves a range). */
function rateAgain(P: number, E: number, n: number): number | undefined {
  if (!(P > 0 && E > 0 && n >= 1) || E * n < P - 1e-6) return undefined;
  if (Math.abs(E * n - P) <= 1e-6) return 0;
  const f = (r: number) => E * (1 - Math.pow(1 + r, -n)) - P * r;
  const d = (r: number) => E * n * Math.pow(1 + r, -n - 1) - P;
  let r = (2 * (E * n - P)) / (P * (n + 1));
  for (let k = 0; k < 100; k++) { const x = r - f(r) / d(r); if (!(x > 0)) { r /= 2; continue; } if (Math.abs(x - r) < 1e-15) { r = x; break; } r = x; }
  return r;
}

/** Last year's interest on a running loan, again: the balance run back month by month from today's, B(k-1) = (B(k) + E)
 * ÷ (1 + r), and the interest as the EMIs paid in the year less the fall in the balance over it. */
/** ELIG15: the engine's months of a growing balance against a walk's own list: the same first, last and count. */
function sameGrows(g: Grows | undefined, below: number[]): boolean {
  if (!below.length) return g === undefined;
  return !!g && g.from === below[0] && g.to === below[below.length - 1] && g.months === below.length;
}

export function interestAgain(l: NonNullable<EligInput['loans']>[number], today: string | undefined, fyEnd: number): number | undefined {
  if (!ok(l.amount) || !ok(l.emi) || !ok(l.balance) || l.balance < 0 || l.balance > l.amount) return undefined;
  const n = apart(l.opened, l.ends), gone = apart(l.opened, today), o = ym(l.opened);
  if (n === undefined || gone === undefined || !o || gone < 0) return undefined;
  const r = rateAgain(l.amount, l.emi, n);
  if (r === undefined) return undefined;
  const paid = Math.min(n, gone), B: number[] = [];
  B[paid] = l.balance;
  for (let k = paid; k >= 1; k--) B[k - 1] = (B[k] + l.emi) / (1 + r);
  let count = 0, first = 0, last = 0;
  for (let k = 1; k <= paid; k++) {
    const m0 = o[1] - 1 + k, y = o[0] + Math.floor(m0 / 12), m = (m0 % 12) + 1;
    const fy = m >= 4 ? y + 1 : y;
    if (fy !== fyEnd) continue;
    if (!count) first = k;
    last = k; count++;
  }
  return count ? count * l.emi - (B[first - 1] - B[last]) : 0;
}

interface Again { hold: number; incomes: { from: number; to: number; year: number }[]; running: { emi: number; until?: number }[]; ages: (number | undefined)[]; interest: (number | undefined)[]; retire?: number;
  /** The lump sums of pensions commuted, each with its month of retirement. */
  lumps: { R: number; lump: number }[];
  /** The bullets (ELIG7), each at its month from the loan's start, Infinity for one with the last EMI. */
  bullets: { m: number; B: number }[] }

/** The pension's tax a year, again: the pension a year less the standard deduction, laid out slab by slab (taxSteps, the
 * Workings' route, not taxOn). */
/** Rent let now, its tax a year again (ELIG6b): the slab tax step by step on the applicant's whole income
 * today, read again from the inputs by the year, times the rent's part (its annual value less 30%) over that income. */
function rentTaxAgain(all: EligInput['applicants'][number]['incomes'], l: EligInput['applicants'][number]['incomes'][number]): number {
  const keep = 1 - RENT_TAX.houseDeductionPct / 100, yearOf = (x: typeof l) => (incomeRule(x.kind).period === 'month' ? (x.amount as number) * 12 : (x.amount as number));
  // ELIG14: pay is the salary, a pension, a director's salary and variable pay or a bonus typed on their own (the standard
  // deduction comes off pay alone); interest counts net of the interest paid on money borrowed (as the return shows it);
  // interest added back is in the profit already, never income again.
  const paid = ['salary', 'pension', 'director', 'variable', 'bonus'], none = ['exempt', 'farm', 'addback'];
  let salaries = 0, others = 0;
  for (const x of all) {
    if (!ok(x.amount) || x.amount <= 0) continue;
    const r = incomeRule(x.kind);
    if (paid.includes(x.kind)) salaries += yearOf(x) + (x.kind === 'salary' ? (x.hasVariable && ok(x.variable) && x.variable > 0 ? x.variable * 12 : 0) + (x.hasBonus && ok(x.bonus?.amount) && (x.bonus!.amount as number) > 0 ? (x.bonus!.amount as number) : 0) : 0);
    else if (x.kind === 'interest') others += netAgain(x) ?? 0;
    else if (PROFIT.kinds.includes(x.kind)) others += x.amount;
    // EL-28 point 4: a blank tax is nil.
    else if (r.counts === 'rent') { const tx = ok(x.taxes) && x.taxes >= 0 ? x.taxes : 0; others += yearOf(x) - tx > 0 ? (yearOf(x) - tx) * keep : 0; }
    else if (r.counts === 'full' && !none.includes(x.kind)) others += yearOf(x);
  }
  const whole = (salaries > STANDARD_DEDUCTION.amount ? salaries - STANDARD_DEDUCTION.amount : 0) + others;
  const lt = ok(l.taxes) && l.taxes >= 0 ? l.taxes : 0, part = yearOf(l) > lt ? (yearOf(l) - lt) * keep : 0;
  return whole > 0 ? (part / whole) * taxSteps(whole, borrowerOf(RENT_TAX.borrower) as Borrower).tax : 0;
}
/** An income's share of its last ITR's tax a year, again (ELIG6c, D-POL-40): the ITR's tax times the part over the larger of
 * the gross total income typed and the parts in each of the last three years, each part read again from the inputs (a
 * profit as typed, another income a year, exempt and farm none); undefined while the tax, or with a tax the total, is
 * missing. */
/** ELIG23 point 4 (Rahul, 18-12-2026): the ticks gate nothing, so none is read here. */
/** Interest earned less interest paid, a year; undefined while the interest paid is not given. */
const netAgain = (l: EligInput['applicants'][number]['incomes'][number]) => (ok(l.amount) && ok(l.paid) && l.paid >= 0 ? (l.amount > l.paid ? l.amount - l.paid : 0) : undefined);
/** EL-21: a salary a year before its deductions, again: twelve months of the gross and the variable pay, and the bonus once. */
function salaryGrossAgain(l: EligInput['applicants'][number]['incomes'][number]): number {
  let year = (l.amount as number) * 12;
  if (l.hasVariable && ok(l.variable) && l.variable >= 0) year += ((l.variable * SALARY.variablePct) / 100) * 12;
  if (l.hasBonus && l.bonus?.all3 && ok(l.bonus.amount) && l.bonus.amount >= 0) year += (l.bonus.amount * SALARY.bonusPct) / 100;
  return year;
}
/** ELIG23 point 6, again: the applicant's other deductions from salary in the latest year typed (blank: undefined). A
 * salary of a case saved before (its own deductions a month typed, the other deductions blank) is read the old way. */
const otherAgain = (a: EligInput['applicants'][number]) => (ok(a.itr?.other) && (a.itr?.other as number) >= 0 ? (a.itr?.other as number) : undefined);
const oldSalaryAgain = (a: EligInput['applicants'][number], l: EligInput['applicants'][number]['incomes'][number]) => otherAgain(a) === undefined && ok(l.deductions) && l.deductions >= 0;
/** A salary's part of the other deductions, a year: the whole over the applicant's salaries by their gross a month. */
function salaryOtherAgain(a: EligInput['applicants'][number], l: EligInput['applicants'][number]['incomes'][number], other: number): number {
  let pays = 0;
  for (const x of a.incomes) if (x.kind === 'salary' && ok(x.amount) && x.amount > 0) pays += x.amount;
  return pays > 0 && ok(l.amount) && l.amount > 0 ? other * (l.amount / pays) : 0;
}
function itrTaxAgain(a: EligInput['applicants'][number], part: number, year: 0 | 1 | 2 = 0): number | undefined {
  // D-POL-63: each year's ITR is the applicant's: the last one, the year before's, the year before that's.
  const y = year === 0 ? a.itr : year === 1 ? a.itrPrior : a.itrPrior2, tax = y?.tax, total = y?.total;
  if (!(part > 0)) return 0;
  if (!ok(tax) || tax < 0) return undefined;
  if (tax === 0) return 0;
  if (!ok(total) || total <= 0) return undefined;
  let sum = 0;
  if (year === 0) {
    for (const x of a.incomes) {
      // ELIG23 point 6: every salary is a part of the return's income (EL-21: a case saved before, only one whose deductions
      // held no income tax).
      if (x.kind === 'salary') { if ((!oldSalaryAgain(a, x) || x.taxIn === false) && ok(x.amount) && x.amount > 0) sum += salaryGrossAgain(x); continue; }
      if (!ok(x.amount) || x.amount <= 0 || !ITR.kinds.includes(x.kind) || ITR.untaxed.includes(x.kind)) continue;
      sum += x.kind === 'interest' ? netAgain(x) ?? 0 : PROFIT.kinds.includes(x.kind) ? x.amount : incomeRule(x.kind).period === 'month' ? x.amount * 12 : x.amount;
    }
  } else {
    // An earlier year's parts: each profit that counts (a profit in the latest year), its own figure for that year when
    // above nil; the year before that only with the year before.
    for (const x of a.incomes) {
      if (!PROFIT.kinds.includes(x.kind) || !ok(x.amount) || x.amount <= 0) continue;
      const p1 = x.prior?.profit, p2 = x.prior2?.profit;
      if (!ok(p1) || (year === 2 && !ok(p2))) continue;
      const p = year === 1 ? p1 : (p2 as number);
      if (p > 0) sum += p;
    }
  }
  if (sum < part) sum = part;
  return (tax * part) / (total > sum ? total : sum);
}
const slabTaxAgain = (year: number) => taxSteps(Math.max(0, year - STANDARD_DEDUCTION.amount), borrowerOf(PENSION_TAX.borrower) as Borrower).tax;
const memo = new WeakMap<EligInput, Again>();
const periodsMemo = new WeakMap<EligInput, EligInput>();
/** ELIG22: each figure typed a month or a year (`per`), read again in its income's own period: a month's figure twelve
 * times for an income a year, a year's a twelfth for an income a month. */
function periodsAgain(i: EligInput): EligInput {
  if (!i.applicants?.some((a) => a.itrPer === 'month' || a.otherPer === 'month' || a.incomes.some((l) => l.per))) return i;
  const hit = periodsMemo.get(i);
  if (hit) return hit;
  // ELIG23 point 2: an applicant's ITR rows typed a month: each figure (tax, other deductions, total) twelve times a year.
  // The other deductions row has its own switch (otherPer), blank as the tax row.
  const itrYearAgain = (y: EligInput['applicants'][number]['itr'], m: boolean, om: boolean) => {
    if (!y) return y;
    const t = (n: number | undefined, on: boolean) => (on && ok(n) ? 12 * n : n);
    return { tax: t(y.tax, m), total: t(y.total, m), other: t(y.other, om) };
  };
  const per = (a: EligInput['applicants'][number]) => { const m = a.itrPer === 'month', om = (a.otherPer ?? a.itrPer) === 'month';
    return m || om ? { itrPer: undefined, otherPer: undefined, itr: itrYearAgain(a.itr, m, om), itrPrior: itrYearAgain(a.itrPrior, m, om), itrPrior2: itrYearAgain(a.itrPrior2, m, om) } : {}; };
  const out: EligInput = { ...i, applicants: i.applicants.map((a) => ({ ...a,
    ...per(a),
    incomes: a.incomes.map((l) => {
    const own = incomeRule(l.kind).period, x = { ...l, per: undefined };
    if (!l.per || own === 'value' || own === l.per) return x;
    const by = l.per === 'month' ? 12 : 1 / 12;
    const m = (n: number | undefined) => (ok(n) ? n * by : n);
    if (ok(l.amount)) x.amount = m(l.amount);
    if (ok(l.depreciation)) x.depreciation = m(l.depreciation);
    for (const k of ['prior', 'prior2'] as const) {
      const q = l[k];
      if (q) x[k] = { profit: m(q.profit), depreciation: m(q.depreciation), amount: m(q.amount) };
    }
    return x;
  }) })) };
  periodsMemo.set(i, out);
  return out;
}
/** ELIG22 (D-UX-449): the Simple way, again. An income a year as typed for year y (0 the latest, 1 the year before). */
const simpleKindAgain = (k: EligInput['applicants'][number]['incomes'][number]['kind']) => k !== 'addback' && ['full', 'rent'].includes(incomeRule(k).counts);
function figureAgain(l: EligInput['applicants'][number]['incomes'][number], y: 0 | 1 | 2): number | undefined {
  const q = y === 1 ? l.prior : l.prior2, n = y === 0 ? l.amount : PROFIT.kinds.includes(l.kind) ? q?.profit : q?.amount;
  if (!ok(n)) return undefined;
  return incomeRule(l.kind).period === 'year' ? n : n * 12;
}
/** One line's year counted, again: each year's figure less the line's part × that year's tax ÷ the year's taxed incomes,
 * the years averaged (ELIG23 point 5: up to three), a profit's depreciation added untaxed, a salary's part of the other
 * deductions taken off (blank: nil). Undefined while a tax the line bears is not typed. */
function simpleAgain(a: EligInput['applicants'][number], l: EligInput['applicants'][number]['incomes'][number]): number | undefined {
  const free = ITR.untaxed.includes(l.kind);
  const taxed = (y: 0 | 1 | 2) => a.incomes.filter((x) => ok(x.amount) && x.amount > 0 && simpleKindAgain(x.kind) && !ITR.untaxed.includes(x.kind))
    .reduce((t, x) => { const f = figureAgain(x, y); return t + (f !== undefined && f > 0 ? f : 0); }, 0);
  const years: (0 | 1 | 2)[] = SIMPLE.latestOnly.includes(l.kind) || figureAgain(l, 1) === undefined ? [0] : figureAgain(l, 2) === undefined ? [0, 1] : [0, 1, 2];
  let sum = 0;
  for (const y of years) {
    // ELIG-BOOST: a bonus's earlier year with its tax blank at the latest year's rate.
    const taxOf = [a.itr, a.itrPrior, a.itrPrior2][y]?.tax, late = !(ok(taxOf) && taxOf >= 0) && SIMPLE.taxLatest.includes(l.kind);
    const f = figureAgain(l, y) as number, part = free || f <= 0 ? 0 : f, tax = late ? a.itr?.tax : taxOf;
    if (part > 0 && !(ok(tax) && tax >= 0)) return undefined;
    const T = taxed(late ? 0 : y);
    sum += f - (part > 0 && T > 0 ? (tax as number) * (part / T) : 0);
  }
  const dep = (q?: number) => (ok(q) && q >= 0 ? q : undefined);
  const sec44AD = !PROFIT.kinds.includes(l.kind) || l.kind === 'presumptive';
  const ds = sec44AD ? [] : years.map((y) => dep([l.depreciation, l.prior?.depreciation, l.prior2?.depreciation][y]));
  let d = ds[0] ?? 0;
  if (ds.slice(1).some((x) => x !== undefined)) d = ds.reduce((s: number, x) => s + (x ?? 0), 0) / ds.length;
  const other = l.kind === 'salary' ? salaryOtherAgain(a, l, otherAgain(a) ?? 0) : 0;
  return (sum / years.length + d - other) * (l.kind === 'bonus' ? SALARY.bonusPct / 100 : l.kind === 'variable' ? SALARY.variablePct / 100 : 1);
}

/** The inputs read again, once per case: each income a year with the months it counts, the running EMIs with their last
 * month, the ages and the interest added back, each by its own arithmetic. */
function again(input: EligInput): Again {
  const hit = memo.get(input);
  if (hit) return hit;
  const i = periodsAgain(input);
  const builds = (!i.loan || i.loan === 'home') && (i.purpose ? Boolean(purposeRule(i.purpose).build) : true);
  const ready = i.build?.ready !== undefined ? apart(i.today, i.build.ready) : undefined;
  // Possession dates a future rent; the instalments wait for it only when the applicants said so (a moratorium).
  const possession = !builds ? 0 : i.build?.ready !== undefined ? Math.max(0, ready ?? 0) : i.build?.months ?? 0;
  const hold = builds && i.build?.moratorium === false ? 0 : possession;
  const t = ym(i.today), many = i.applicants.length > 1;
  const pct = COUNTED.verifiablePct / 100;
  const lastOf = (a: EligInput['applicants'][number], exitAge: number | undefined) => {
    if (i.ageless || !ok(exitAge)) return Infinity;
    if (a.dob) { const b = ym(a.dob); return b && t ? Math.max(0, (b[0] + exitAge - t[0]) * 12 + (b[1] - t[1])) : Infinity; }
    return ok(a.age) ? (exitAge - a.age) * 12 : Infinity;
  };
  // ELIG-BOOST: the last month any profit struck after interest runs, so its interest added back stops there too.
  const profitEnds = (a: EligInput['applicants'][number]) => a.incomes.reduce((m, x) => (PROFIT.kinds.includes(x.kind) && x.kind !== 'presumptive' && ok(x.amount) && x.amount > 0
    ? Math.max(m, lastOf(a, ok(x.exitAge) && x.exitAge > 0 && x.exitAge < EXIT.self.age ? x.exitAge : EXIT.self.age)) : m), 0);
  const ages = i.applicants.map((a) => {
    const b = ym(a.dob);
    if (!a.dob) return ok(a.age) ? a.age : undefined;
    if (!b || !t) return undefined;
    const y = t[0] - b[0] - (t[1] < b[1] || (t[1] === b[1] && t[2] < b[2]) ? 1 : 0);
    return y < 0 ? undefined : y;
  });
  const incomes: Again['incomes'] = [], profitYear: number[] = i.applicants.map(() => 0), retires: number[] = [], lumps: Again['lumps'] = [];
  i.applicants.forEach((a, w) => {
    for (const l of a.incomes) {
      if (!ok(l.amount) || l.amount <= 0 || l.kind === 'lease' || l.kind === 'addback') continue;
      if (l.kind === 'future' && i.letting !== undefined) continue;
      const r = incomeRule(l.kind);
      if (i.ageless && l.kind === 'oldPension') continue;
      // ELIG10: a salary, its variable pay and bonus to the retirement age; any other stream to the age it lasts to, never
      // past 75, and 75 when blank.
      // ELIG22 (D-UX-449 point 4): no retirement age, so a salary to 75 too.
      const to = lastOf(a, r.exit === 'retire' ? (a.noRetire && !ok(a.retireAge) ? EXIT.self.age : a.retireAge) : ok(l.exitAge) && l.exitAge > 0 && l.exitAge < EXIT.self.age ? l.exitAge : EXIT.self.age);
      let year = 0, from = 1;
      // ELIG10 (ELIG6c before it): only a stream ticked verifiable and continuous counts; continuous stands for the three years.
      if (i.simple && simpleKindAgain(l.kind)) {
        const y = simpleAgain(a, l);
        if (y !== undefined && y > 0) incomes.push({ from, to, year: y * pct });
        continue;
      }
      if (l.kind === 'interest' && netAgain(l) === undefined) continue;
      if (l.kind === 'salary') {
        // A salary a year: the gross with the variable pay, twelve times; the bonus once; less its part of the applicant's
        // other deductions (ELIG23 point 6) and its share of the year's ITR tax. A case saved before: its deductions a month,
        // the tax in them unless said otherwise (EL-21).
        const old = oldSalaryAgain(a, l), other = otherAgain(a);
        const ded = old ? (l.deductions as number) * 12 : other !== undefined ? salaryOtherAgain(a, l, other) : undefined;
        if (ded !== undefined) {
          const v = l.hasVariable && ok(l.variable) && l.variable >= 0 ? (l.variable * SALARY.variablePct) / 100 : 0;
          const b = l.hasBonus && l.bonus?.all3 && ok(l.bonus.amount) && l.bonus.amount >= 0 ? (l.bonus.amount / 100) * SALARY.bonusPct : 0;
          const taxS = old && l.taxIn !== false ? 0 : itrTaxAgain(a, salaryGrossAgain(l));
          if (taxS !== undefined) year = Math.max(0, (l.amount + v) * 12 + b - ded - taxS) * pct;
        }
      } else if (PROFIT.kinds.includes(l.kind)) {
        const tax = itrTaxAgain(a, l.amount);
        if (tax !== undefined) {
          // Section 44AD: depreciation deemed allowed in the income, so none added.
          const sec44AD = l.kind === 'presumptive';
          const latest = l.amount + (!sec44AD && ok(l.depreciation) && l.depreciation >= 0 ? l.depreciation : 0) - tax;
          // ELIG11: each earlier year (given once its profit is typed) its profit + depreciation − its share of that year's ITR tax; the borrower's pick of the years summed and
          // divided (the latest while the pick, or a year it needs, is wanted).
          const yearAgain = (q: typeof l.prior, n: 1 | 2) => {
            if (!q || !ok(q.profit)) return undefined;
            if (!sec44AD && !(ok(q.depreciation) && q.depreciation >= 0)) return undefined;
            const t = itrTaxAgain(a, q.profit > 0 ? q.profit : 0, n);
            return t === undefined ? undefined : q.profit + (sec44AD ? 0 : (q.depreciation as number)) - t;
          };
          const b1 = yearAgain(l.prior, 1), b2 = ok(l.prior?.profit) ? yearAgain(l.prior2, 2) : undefined;
          let use = latest;
          if (l.basis === 'avg2' && b1 !== undefined) use = [latest, b1].reduce((x, y) => x + y, 0) / 2;
          if (l.basis === 'avg3' && b1 !== undefined && b2 !== undefined) use = [latest, b1, b2].reduce((x, y) => x + y, 0) / 3;
          year = Math.max(0, use) * pct;
          // Interest is added back only to a profit struck after it, never to one under section 44AD.
          if (!sec44AD) profitYear[w] += year;
        }
      } else {
        // ELIG11: an income a year counts the borrower's pick of its years, summed and divided; the latest without one.
        const ys = [l.amount, l.prior?.amount, l.prior2?.amount];
        const nYears = r.period !== 'year' || l.kind === 'cash' || !(ok(ys[1]) && ys[1] >= 0) ? 1 : l.basis === 'avg2' ? 2 : l.basis === 'avg3' && ok(ys[2]) && ys[2] >= 0 ? 3 : 1;
        const yearAmt = ys.slice(0, nYears).reduce((x: number, y) => x + (y as number), 0) / nYears;
        const L = { ...l, amount: yearAmt };
        const a12 = l.kind === 'interest' ? (netAgain(L) as number) : r.period === 'month' ? l.amount * 12 : yearAmt;
        if (l.kind === 'variable') year = ((a12 * SALARY.variablePct) / 100) * pct;
        else if (r.counts === 'full' && ITR.kinds.includes(l.kind)) {
          const tax = ITR.untaxed.includes(l.kind) ? 0 : itrTaxAgain(a, a12);
          if (tax !== undefined) year = Math.max(0, a12 - tax) * pct;
        } else if (r.counts === 'full') year = l.kind === 'bonus' ? (a12 * SALARY.bonusPct * pct) / 100 : a12 * pct;
        // EL-21: less the maintenance a year too, asked like the municipal taxes.
        // EL-28 point 4: a blank tax or maintenance is nil.
        else if (r.counts === 'rent') year = Math.max(0, a12 - (ok(l.taxes) && l.taxes >= 0 ? l.taxes : 0) - (ok(l.upkeep) && l.upkeep >= 0 ? l.upkeep : 0) - rentTaxAgain(a.incomes, l));
        else if (r.counts === 'future') { year = (((l.amount * FUTURE_RENT.yieldPct) / 100) * FUTURE_RENT.countedPct) / 100; from = possession + 1; }
        else if (r.counts === 'afterRetire' && ok(a.retireAge) && l.pensionBy && (l.commute === false || (l.commute && ok(l.commutePct) && l.commutePct > 0 && l.commutePct <= COMMUTATION.largestPct))) {
          // The old scheme's pension a year: half of today's basic + DA, from the month after the salary's last month; a
          // share commuted then (ELIG6) is paid for its years and then restored; each after its tax, a year.
          // Rahul, 03-12-2026: the pension typed, or its share of the pay; its tax at the rate typed, else the slabs.
          const whole = l.pensionBy === 'pension' ? a12 : (a12 * OLD_PENSION.sharePct) / 100, c = l.commute ? (l.commutePct as number) / 100 : 0;
          const rate = ok(l.pensionTaxPct) && l.pensionTaxPct >= 0 && l.pensionTaxPct < 100 ? l.pensionTaxPct / 100 : undefined;
          const pensionTaxAgain = (y: number) => (rate !== undefined ? y * rate : slabTaxAgain(y));
          from = lastOf(a, a.retireAge) + 1;
          if (Number.isFinite(from)) retires.push(from - 1);
          const cut = whole * (1 - c);
          year = (cut - pensionTaxAgain(cut)) * pct;
          if (c > 0) {
            const back = from + COMMUTATION.restoreYears * 12;
            if (back <= to) incomes.push({ from: back, to, year: (whole - pensionTaxAgain(whole)) * pct });
            const factor = COMMUTATION.factors[String(a.retireAge + 1)];
            if (factor !== undefined && Number.isFinite(from)) lumps.push({ R: from - 1, lump: Math.round(((whole * c) / 12) * 12 * factor) });
            if (year > 0) incomes.push({ from, to: Math.min(to, back - 1), year });
            continue;
          }
        }
      }
      if (year > 0) incomes.push({ from, to, year });
    }
  });
  // The home bought, let: 60% of a rent of 4% of its value a year, from possession, on the first applicant's card.
  // EL-28 point 2: the rent expected a month when typed, over the value's 4%.
  const rentM = ok(i.letRent) && i.letRent > 0 ? i.letRent : undefined;
  // ELIG23 point 5: whether or not an applicant owns the home they live in.
  if (i.letting && (rentM !== undefined || (ok(i.letValue) && i.letValue > 0)) && i.applicants[0])
    incomes.push({ from: possession + 1, to: lastOf(i.applicants[0], EXIT.self.age), year: ((rentM !== undefined ? rentM * 12 : ((i.letValue as number) * FUTURE_RENT.yieldPct) / 100) * FUTURE_RENT.countedPct) / 100 });
  let running: Again['running'] = [];
  const interest: Again['interest'] = [];
  // ELIG23 point 7: a loan with its EMI typed (or a case saved before's yes) reads the loans; every applicant's 0 (or the
  // saved no), none; else the one figure typed.
  const people = i.loan === 'pension' || i.joint === false ? 1 : i.joint ? Math.max(2, i.applicants.length) : Math.max(1, i.applicants.length);
  let allNone = true;
  for (let w = 0; w < people; w++) if (i.applicants[w]?.noLoans !== true) allNone = false;
  const typedLoans = (i.loans ?? []).some((l) => ok(l.emi) && l.emi > 0);
  if (!typedLoans && (allNone || i.anyRunning === false)) running = [];
  else if (typedLoans || i.anyRunning) {
    const now = t ? (t[1] >= 4 ? t[0] : t[0] - 1) : undefined, fyEnd = ok(i.profitYear) ? i.profitYear : now;
    // ELIG-BOOST: the interest typed from the profit and loss, once, up to a year of the payer's EMIs.
    const emiYear: number[] = [];
    const typedInterest = (a: EligInput['applicants'][number]) => (ok(a.plInterest) && a.plInterest > 0 && a.incomes.some((x) => PROFIT.kinds.includes(x.kind) && x.kind !== 'presumptive') ? a.plInterest : 0);
    (i.loans ?? []).forEach((l, k) => {
      if (!ok(l.emi) || l.emi <= 0) return;
      // ELIG23 point 7: a share typed as a percent comes first; blank, all of it.
      const part = ok(l.sharePct) ? (l.sharePct > 0 && l.sharePct <= 100 ? l.sharePct / 100 : 1)
        : l.pays === 'part' && ok(l.part) && l.part > 0 && l.part <= l.emi ? l.part / l.emi : 1;
      const left = l.ends ? apart(i.today, l.ends) : ok(l.left) && l.left >= 0 ? Math.floor(l.left) : undefined;
      // ELIG-BOOST: an EMI with a year or less left is out, its interest too; one closed is out, its interest still back.
      const near = !l.closed && left !== undefined && left > 0 && left <= RUNNING.soonMonths, on = left === undefined || left > RUNNING.soonMonths;
      if (on && !l.closed) running.push({ emi: l.emi * part, until: left });
      const who = ok(l.who) && l.who >= 1 ? l.who : 1, a = i.applicants[who - 1];
      if (a && (on || (l.closed && (left as number) > 0))) emiYear[who - 1] = (emiYear[who - 1] ?? 0) + l.emi * part * 12;
      const books = a && (a.profile === 'business' || a.profile === 'professional' || a.incomes.some((x) => PROFIT.kinds.includes(x.kind) && x.kind !== 'presumptive'));
      // ELIG22: the Simple way adds no interest back.
      if (!a || !books || near || i.simple || !l.inBooks || fyEnd === undefined || typedInterest(a) > 0) return;
      const x = interestAgain(l, i.today, fyEnd);
      interest[k] = x;
      // Added back, at the applicants' part, only beside a profit that counts.
      if (x !== undefined && x > 0 && profitYear[(who as number) - 1] > 0) incomes.push({ from: 1, to: profitEnds(a), year: x * part * pct });
    });
    i.applicants.forEach((a, w) => {
      const back = Math.min(typedInterest(a), emiYear[w] ?? 0);
      const profits = i.simple ? a.incomes.some((x) => PROFIT.kinds.includes(x.kind) && x.kind !== 'presumptive' && ok(x.amount) && x.amount > 0 && (simpleAgain(a, x) ?? 0) > 0) : profitYear[w] > 0;
      if (back > 0 && profits) incomes.push({ from: 1, to: profitEnds(a), year: back * pct });
    });
  } else {
    const ends = (i.ends ?? []).filter((e) => ok(e.emi));
    running = [{ emi: (i.running ?? 0) - ends.reduce((s, e) => s + (e.emi as number), 0) }, ...ends.map((e) => ({ emi: e.emi as number, until: ok(e.monthsLeft) ? e.monthsLeft : undefined }))];
  }
  // Bullets (ELIG7), read again from the inputs: at retirement, the month the earliest salary stops; in a month, by its date;
  // with the last EMI marked Infinity. One before the first EMI or at a retirement no salary has is in no way.
  const stops = i.applicants.filter((a) => !(a.noRetire && !ok(a.retireAge)) && a.incomes.some((l) => ok(l.amount) && l.amount > 0 && incomeRule(l.kind).exit === 'retire'))
    .map((a) => lastOf(a, a.retireAge)).filter((x) => Number.isFinite(x));
  const bullets: Again['bullets'] = [];
  if (i.loan !== 'lrd' && i.anyBullets) for (const b of i.bullets ?? []) {
    if (!ok(b.amount) || b.amount <= 0 || !b.at) continue;
    const m = b.at === 'end' ? Infinity : b.at === 'retire' ? (stops.length ? Math.min(...stops) : undefined) : apart(i.today, b.at);
    if (m !== undefined && m >= hold + 1) bullets.push({ m, B: b.amount });
  }
  const out = { hold, incomes, running, ages, interest, retire: retires.length ? Math.min(...retires) : undefined, lumps, bullets };
  memo.set(input, out);
  return out;
}

/** The room in month t, worked from the inputs by the year: income a year, the floor on it, the running EMIs then. */
/** A pension loan's pensions, again (ELIG21): the first applicant's lines of that kind above nil (ELIG23 point 4: ticked
 * or not). */
const pensionsAgain = (i: EligInput) => (i.applicants[0]?.incomes ?? []).filter((x) => x.kind === 'pension' && ok(x.amount) && x.amount > 0);
const pensionRate = (l: EligInput['applicants'][number]['incomes'][number]) => (ok(l.pensionTaxPct) && l.pensionTaxPct >= 0 && l.pensionTaxPct < 100 ? l.pensionTaxPct / 100 : undefined);
/** Their sum a month, again. */
function pensionAgain(i: EligInput): number {
  let g = 0;
  for (const l of pensionsAgain(i)) g += l.amount as number;
  return g;
}
/** The tax a year on `year` of pension, again. On the pensions as typed: each with a rate at it, the rest together at the
 * slabs step by step. On another sum (the pension a loan wanted needs): at the rates' blend when every pension has one, else
 * the slabs. */
function pensionTaxYearAgain(i: EligInput, year: number): number {
  const ls = pensionsAgain(i);
  let typed = 0, rest = 0, rated = 0;
  for (const l of ls) { const r = pensionRate(l), y = (l.amount as number) * 12; if (r === undefined) rest += y; else { typed += y * r; rated += y; } }
  if (Math.abs(year - (rest + rated)) < 1e-6) return typed + (rest > 0 ? slabTaxAgain(rest) : 0);
  return ls.length && rest === 0 && rated > 0 ? year * (typed / rated) : slabTaxAgain(year);
}
/** The take-home a month on a gross pension, again (D-POL-55): the borrower's own when typed, else the share up to the
 * yearly limit and the flat sum above it. */
function keepOnGrossAgain(i: EligInput, g: number): number {
  if (ok(i.takeHome) && i.takeHome >= 0) return i.takeHome;
  return g * 12 <= TAKE_HOME.upToYear ? (g * TAKE_HOME.pct) / 100 : TAKE_HOME.aboveMonth;
}

export function roomByYear(input: EligInput, t: number, grown = 1): { income: number; keep: number; running: number; room: number } {
  const grow = ok(input.incomePct) ? (grown * input.incomePct) / 100 : grown, r = shifted(input, roomFree(periodsAgain(input), t, grow));
  // ELIG22: never above the EMI the applicants can afford.
  return ok(input.afford) && input.afford > 0 && r.room > input.afford ? { ...r, room: input.afford } : r;
}
/** The FOIR moved by points (`foirShift`), again: the room before it as a share of income, plus the points, held to 0 to 100. */
function shifted(i: EligInput, r: { income: number; keep: number; running: number; room: number }) {
  if (!ok(i.foirShift) || !(r.income > 0)) return r;
  const share = Math.min(100, Math.max(0, ((r.income - r.keep) / r.income) * 100 + i.foirShift)), keep = r.income * (1 - share / 100);
  return { ...r, keep, room: r.income - keep - r.running };
}
function roomFree(i: EligInput, t: number, grow: number): { income: number; keep: number; running: number; room: number } {
  // Lease rental discounting: the rent a year less the taxes, to the lease's end; the EMI takes its share, nothing else.
  if (i.loan === 'lrd') {
    const l = i.lease ?? {}, on = ok(l.rent) && ok(l.taxes) && l.taxes >= 0 && (!ok(l.monthsLeft) || t <= l.monthsLeft);
    const year = on ? Math.max(0, (l.rent as number) * 12 - (l.taxes as number)) * grow : 0;
    const share = ok(l.sharePct) && l.sharePct > 0 && l.sharePct <= 100 ? l.sharePct : LRD_SHARE.value;
    const keep = (year / 12) * (100 - share) / 100;
    return { income: year / 12, keep, running: 0, room: year / 12 - keep };
  }
  // A pension loan (D-POL-55), again: the first applicant's pension only, its tax a year (the rate typed, else the slabs
  // step by step), the take-home on the gross pension (the borrower's own, else the share or the flat sum), the running EMIs.
  if (i.loan === 'pension') {
    // To the exit age asked: by the month of birth, else the age in whole years; past it, nothing counts.
    const p = i.applicants[0], b = p?.dob ? ym(p.dob) : undefined, now = i.today ? ym(i.today) : undefined;
    const last = !p || !ok(p.exitAge) ? Infinity : b && now ? Math.max(0, (b[0] + p.exitAge - now[0]) * 12 + (b[1] - now[1])) : ok(p.age) ? Math.max(0, (p.exitAge - p.age) * 12) : Infinity;
    const g = t <= last ? pensionAgain(i) : 0, net = ((g * 12 - pensionTaxYearAgain(i, g * 12)) / 12) * grow;
    const keep = g > 0 ? keepOnGrossAgain(i, g) : 0;
    const running = again(i).running.reduce((s, x) => s + (x.until === undefined || t <= x.until ? x.emi : 0), 0);
    return { income: net, keep, running, room: net - keep - running };
  }
  const A = again(i);
  const year = A.incomes.reduce((s, x) => s + (t >= x.from && t <= x.to ? x.year : 0), 0) * grow;
  // EL-28 point 3: the lender's own take-home when typed, else the rule.
  const keep = ok(i.takeHome) && i.takeHome >= 0 ? (year > 0 ? i.takeHome : 0) : year <= TAKE_HOME.upToYear ? (year * TAKE_HOME.pct) / 100 / 12 : TAKE_HOME.aboveMonth;
  const running = A.running.reduce((s, x) => s + (x.until === undefined || t <= x.until ? x.emi : 0), 0);
  return { income: year / 12, keep, running, room: year / 12 - keep - running };
}

export function checkEligibility(input: EligInput, e: Eligibility = eligibility(input)): EligCheck {
  const notes: string[] = [];
  const near = (a: number, b: number, what: string, tol = 1) => { if (Math.abs(a - b) > tol) notes.push(`${what}: ${a} against ${b}`); };
  // ELIG23 point 11, again: a rate left blank is the dated one, read from the data file (a home loan's, else banks' fresh loans').
  const typedRate = ok(input.ratePct) && input.ratePct >= 0;
  const i: EligInput = typedRate || input.loan === 'nce' ? input : { ...input, ratePct: input.loan === 'home' ? Math.round((REPO.pct + RATES_DATA.rates.home.gap) * 100) / 100 : RATES_DATA.rates.other.pct };
  if (input.loan !== 'nce' && !e.dscr && e.rate && (e.rate.pct !== i.ratePct || e.rate.typed !== typedRate)) notes.push(`the rate: ${e.rate.pct} against ${i.ratePct}`);
  if (input.loan !== 'nce' && !e.dscr && !typedRate && !e.assumed.includes('rateFill')) notes.push('the rate filled in, not said');
  const M = e.hold;
  if (i.loan !== 'nce' && i.loan !== 'lrd' && !e.dscr) {
    const A = again(i);
    if (e.counted !== undefined && e.hold !== A.hold) notes.push(`the months before the first instalment: ${e.hold} against ${A.hold}`);
    (e.ages ?? []).forEach((x, w) => { if (x !== A.ages[w]) notes.push(`applicant ${w + 1}'s age: ${x} against ${A.ages[w]}`); });
    (e.loans ?? []).forEach((v) => {
      const x = A.interest[v.k];
      if (v.interest) near(v.interest.interest, x ?? NaN, `running loan ${v.k + 1}: last year's interest`, 1);
      else if (x !== undefined && !v.fault && !missingTerms(e)) notes.push(`running loan ${v.k + 1}: interest worked again but not by the engine`);
    });
  }
  if (e.counted !== undefined) {
    const at = roomByYear(i, M + 1);
    near(e.counted, at.income, 'income counted', 0.01);
    near(e.keep!, at.keep, 'kept', 0.01);
    near(e.room!, at.room, 'room', 0.01);
    // ELIG22: the room before the EMI the applicants can afford holds it.
    if (e.free !== undefined) near(e.free, at.income - at.keep - at.running, 'room before the EMI afforded', 0.01);
  }
  if (i.ratePct !== undefined) {
    const r = i.ratePct / 1200, step = i.stepPct, Bs = again(i).bullets;
    if (Bs.length && Object.keys(e.ways).some((id) => !BULLET_WAYS_AGAIN.includes(id as WayId))) notes.push('bullets: a way shown that does not take them');
    // Each way walked again; `asked`: the loan wanted repaid that way (ELIG15b), held to its own sum, so what the room
    // carries is not its measure (the way's own largest loan is checked so already).
    const walkWay = (id: WayId, w: Way, asked = false) => {
      // This way's bullets: in a month up to its last EMI (in that month, with the last EMI), and those with the last EMI.
      const inWay = Bs.map((b) => ({ m: Math.min(b.m, w.months), B: b.B })).filter((b, j) => Bs[j].m <= w.months || Bs[j].m === Infinity);
      const endLump = inWay.filter((b) => b.m === w.months).reduce((x, b) => x + b.B, 0);
      if (e.cap && w.largest > e.cap.amount) notes.push(`${id}: ${w.largest} over the asset's limit ${e.cap.amount}`);
      if (!asked) {
        if (w.capped && !(w.carries !== undefined && w.carries > w.largest)) notes.push(`${id}: held to the limit, yet the income supports no more`);
        if (w.capped && (!e.cap || w.worth !== e.cap.amount)) notes.push(`${id}: held to a limit not the asset's`);
        if (!w.capped && w.worth !== w.roomWorth) notes.push(`${id}: worth and the room's worth differ though not held`);
      }
      const grow = (k: number) => (id === 'step' && k > M ? Math.pow(1 + (step as number) / 100, Math.floor((k - M - 1) / 12)) : 1);
      // The balance month by month: interest on the opening balance, paid or added in the holiday, then the instalment.
      // A small EMI rounded up to the rupee may close the loan a month early: never later than its tenure.
      let bal = w.largest, pv = 0, interestAll = 0, paidAll = 0, rises: number | undefined, lastOpen = NaN;
      // ELIG15: the months whose EMI is below the month's interest, walked again (with no bullets; with them, `rises`).
      const below: number[] = [];
      const ints: number[] = [], R = again(i).retire;
      const rows = w.schedule.rows;
      if (rows.length > w.months || rows.length < w.months - 1) notes.push(`${id}: ${rows.length} months in the schedule, ${w.months} planned`);
      for (let k = 1; k <= Math.min(rows.length, w.months); k++) {
        const row = rows[k - 1];
        if (row.k !== k) { notes.push(`${id}: month ${k} missing from the schedule`); break; }
        // Each month's interest to the nearest rupee, as a lender works it (schedule.json's rounding), on the balance × the
        // rate ÷ 1200 in that order, so that an exact half rupee (₹10,59,000 at 10.2%: ₹9,001.50) rounds up, not down.
        const interest = Math.round((bal * (i.ratePct as number)) / 1200);
        const paid = row.paid, pre = row.prepaid ?? 0, open = bal;
        ints[k] = interest;
        if (rises === undefined && Bs.length && k > M && paid < interest) rises = k;
        if (!Bs.length && k > M && paid < interest) below.push(k);
        bal = bal + interest - paid - pre;
        interestAll += interest; paidAll += paid + pre;
        pv += (paid + pre) / Math.pow(1 + r, k);
        const room = roomByYear(i, k, grow(k)).room;
        // The last payment: the bullets then from the borrower's sums, a balloon from the sale; interest only, the balance
        // left from the sum at the end with those bullets (ELIG12).
        const last = k === Math.min(rows.length, w.months);
        if (last) lastOpen = open;
        const fromIncome = id === 'bullet' && last ? paid - open : last ? paid - endLump - (id === 'balloon' ? w.balloon ?? NaN : 0) : paid;
        // Every way prepays its bullets (ELIG12); at retirement the share is added, worked again in `retireAgain`.
        if (id !== 'retire' || k !== R) {
          const due = inWay.filter((b) => b.m === k && k < w.months).reduce((x, b) => x + b.B, 0);
          if (Math.abs(pre - due) > 0) { notes.push(`${id}: month ${k} prepays ${pre}, the bullets then ${due}`); break; }
        }
        if (fromIncome > room + 1e-6) { notes.push(`${id}: month ${k} asks ${fromIncome}, over its surplus ${room.toFixed(2)}`); break; }
        if (id === 'bullet' && !last && Math.abs(paid - interest) > 0) { notes.push(`bullet: month ${k} repays principal`); break; }
      }
      if (w.rises !== rises) notes.push(`${id}: the balance rises from month ${w.rises}, walked again ${rises}`);
      if (!Bs.length && !sameGrows(w.grows, below)) notes.push(`${id}: the balance grows in months ${w.grows ? `${w.grows.from} to ${w.grows.to}` : 'none'}, walked again ${below.length ? `${below[0]} to ${below[below.length - 1]}` : 'none'}`);
      if (id === 'retire') retireAgain(i, e, w, near, notes, inWay, asked);
      if (id === 'balloon') near(w.balloon ?? NaN, Math.round((w.largest * (i.balloonPct as number)) / 100), 'the balloon', 0);
      if (id === 'bullet') {
        if (!(lastOpen <= (i.lump as number) + endLump + 1e-9)) notes.push('bullet: the loan over the sum at the end');
        near(w.lump ?? NaN, lastOpen - endLump, 'bullet: the sum repaid at the end, apart from the bullets then', 0);
      }
      // Each bullet as shown (ELIG7, ELIG12): its month, its sum, its worth at the start, what the income pays that month
      // (in the last, less the sums paid with it; interest only, the interest walked) and the EMI after it.
      {
        const paidHold = M > 0 && i.build?.interest === 'paid', v = (k: number) => Math.pow(1 + r, -(paidHold ? k - M : k));
        const shown = [...(w.bullets ?? [])].sort((a, c) => a.month - c.month);
        if (shown.length !== inWay.length) notes.push(`${id}: ${shown.length} bullets shown, ${inWay.length} in the way`);
        [...inWay].sort((a, b) => a.m - b.m).forEach((b, j) => {
          const x = shown[j];
          if (!x) return;
          near(x.month, b.m, `${id}: bullet ${j + 1}'s month`, 0); near(x.amount, b.B, `${id}: bullet ${j + 1}'s sum`, 0);
          near(x.value, b.B * v(b.m), `${id}: bullet ${j + 1}'s worth at the start`, 0.01);
          const row = rows[b.m - 1], next = rows[b.m], atEnd = b.m === w.months;
          const own = !atEnd ? row?.paid ?? NaN : id === 'bullet' ? ints[b.m] : (row?.paid ?? NaN) - endLump - (id === 'balloon' ? w.balloon ?? NaN : 0);
          near(x.before, own, `${id}: the EMI with bullet ${j + 1}`, 0);
          if (!atEnd) near(x.after ?? NaN, next?.paid ?? NaN, `${id}: the EMI after bullet ${j + 1}`, 0);
        });
      }
      if (Math.abs(bal) > 1) notes.push(`${id}: the loan does not close, ${bal.toFixed(2)} left`);
      // The interest over the loan (ELIG6, beside each way's loan), twice: month by month as walked, and as all that is
      // paid less the loan (a closed form: every rupee paid beyond the loan is interest).
      near(w.interest, interestAll, `${id}: the interest over the loan`, 1);
      near(w.interest, paidAll - w.largest, `${id}: the interest, all paid less the loan`, 2);
      near(pv, w.largest, `${id}: the payments' value today`, w.months);
      if (!asked && w.lowered !== w.largest < Math.floor(w.worth / ROUND_TO + 1e-9) * ROUND_TO) notes.push(`${id}: lowered or not`);
      if (asked) shapeAgain(i, id, w, M, notes);
      // Not short: what the room carries over the same months, at the way's own instalments' rooms.
      else if (id === 'emi' || id === 'tiered' || id === 'ends') {
        // Held to the asset's limit, the way's figures are the room's scaled to the limit.
        // Interest paid in the holiday keeps the balance whole till possession; added, it grows: discount from the start.
        const paidHold = M > 0 && i.build?.interest === 'paid', v = (k: number) => Math.pow(1 + r, -(paidHold ? k - M : k));
        const rooms = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, j) => roomByYear(i, from + j).room);
        let carries = 0;
        const all = Math.min(...rooms(M + 1, w.months));
        if (id === 'emi') near(w.room ?? NaN, all, 'emi: the lowest surplus', 0.01);
        const spans = id === 'emi' ? [{ from: M + 1, to: w.months, value: undefined }] : w.tiers;
        const parts = spans.map((t) => {
          const low = id === 'emi' ? all : Math.min(...rooms(t.from, t.to));
          let part = 0;
          for (let k = t.from; k <= t.to; k++) part += low * v(k);
          return part;
        });
        const whole = parts.reduce((s, x) => s + x, 0), paidTop = paidHold && r > 0 ? Math.min(...rooms(1, M)) / r : Infinity;
        // The bullets' worth at the loan's start, each B × v(its month): held whole, only the EMIs scale (ELIG7).
        const bv = inWay.reduce((x, b) => x + b.B * v(b.m), 0);
        // Held to a limit, the tiers scale as the loan; else held to the interest paid till possession, as the loan to the room.
        const scale = bv > 0 ? Math.max(0, w.capped ? (w.worth - bv) / whole : whole + bv > paidTop ? (paidTop - bv) / whole : 1)
          : w.capped ? w.worth / w.roomWorth : whole > paidTop ? paidTop / whole : 1;
        carries += bv;
        spans.forEach((t, j) => {
          if (id !== 'emi') near(t.value ?? NaN, parts[j] * scale, `${id}: the value of the tier from month ${t.from}`, 0.5);
          carries += parts[j];
        });
        if (M > 0 && !paidHold) near(w.atPossession ?? NaN, (w.capped ? w.worth : carries) * Math.pow(1 + r, M), `${id}: worth at possession`, 1);
        if (paidHold && r > 0) carries = Math.min(carries, Math.min(...rooms(1, M)) / r);
        near(w.roomWorth, carries, `${id}: what the room carries`, 0.5);
        if (w.capped) { if (carries < w.worth) notes.push(`${id}: held to a limit the room does not reach`); carries = w.worth; }
        if (carries - w.largest >= 2 * ROUND_TO) notes.push(`${id}: ${w.largest} shown, the room carries ${carries.toFixed(2)}`);
        if (w.largest > carries + 1) notes.push(`${id}: ${w.largest} shown, over the ${carries.toFixed(2)} the room carries`);
      } else if (inWay.length && id !== 'retire') {
        // The other ways with bullets (ELIG12): what the room carries by a second route over the way's own months.
        let carries = carriesAgain(i, id, w.months, M, inWay, endLump);
        near(w.roomWorth, carries, `${id}: what the room carries, with the bullets`, 1);
        if (w.capped) { if (carries < w.worth) notes.push(`${id}: held to a limit the room does not reach`); carries = w.worth; }
        if (carries - w.largest >= 2 * ROUND_TO) notes.push(`${id}: ${w.largest} shown, the room carries ${carries.toFixed(2)}`);
        if (w.largest > carries + 1) notes.push(`${id}: ${w.largest} shown, over the ${carries.toFixed(2)} the room carries`);
      }
    };
    for (const [id, w] of Object.entries(e.ways) as [WayId, Way][]) walkWay(id, w);
    // The loan wanted each other way (ELIG15b): only a way shown that carries it, at that very sum, with no lump sum planned.
    for (const [id, w] of Object.entries(e.wanted?.ways ?? {}) as [WayId, Way][]) {
      const n = notes.length, own = e.ways[id], wn = e.wanted!;
      // The EMI after retirement may close the smaller loan at retirement, the lump sum and the benefits clearing it then.
      const last = w.schedule.rows[w.schedule.rows.length - 1];
      const closed = id === 'retire' && w.retire !== undefined && w.months === w.retire.month && last?.k === w.retire.month && Math.abs(last.closing) < 1;
      if (!own || id === 'emi' || (id === 'tiered' && wn.aims) || Bs.length || wn.amount > own.largest || w.largest !== wn.amount || (w.months !== own.months && !closed)) notes.push(`${id}: offered where it cannot be`);
      else walkWay(id, w, true);
      notes.splice(n, notes.length - n, ...notes.slice(n).map((x) => `the loan wanted, ${x}`));
    }
  }
  if (e.split) {
    const at = roomByYear(i, M + 1), sp = e.split, row = e.ways[e.main!]?.schedule.rows[M];
    near(sp.keep + sp.running + sp.emi + sp.left, at.income, 'the bar adds to the income counted', 0.01);
    near(sp.keep, at.keep, "the bar's kept part", 0.01);
    near(sp.running, at.running, "the bar's running EMIs", 0.01);
    near(sp.emi, row?.paid ?? NaN, "the bar's instalment", 0);
    // FOIR (EL-28 point 3): the EMIs, running and new, over the income counted, read again.
    if (at.income > 0) near(e.foir ?? NaN, ((at.running + (row?.paid ?? NaN)) / at.income) * 100, 'FOIR', 0.0001);
  }
  const t = e.ways.tiered, one = e.ways.emi, rw = e.ways.retire;
  // Tiers by exit age (EL-9): a tier starts only in the month after an applicant's income stops, read again from the
  // incomes; at most four. Tiers at a running loan's end: an option, weighed against them and recommended only at 10% more.
  if (t && i.loan !== 'lrd') {
    const exits = new Set(again(i).incomes.filter((x) => x.year > 0 && Number.isFinite(x.to)).map((x) => x.to + 1));
    // A bullet before the last EMI may start a tier too: the EMI is worked again on the balance after it (ELIG7).
    const mids = again(i).bullets.filter((b) => b.m < t.months).map((b) => b.m + 1);
    mids.forEach((m) => exits.add(m));
    t.tiers.slice(1).forEach((x) => { if (!exits.has(x.from)) notes.push(`tiered: a tier starts in month ${x.from}, where no income stops`); });
    if (t.tiers.length > TIERS.most + (mids.length ? 1 : 0)) notes.push(`tiered: ${t.tiers.length} tiers, over ${TIERS.most}`);
  }
  const en = e.ways.ends, weigh = t ?? one;
  if (en) {
    if (!weigh || en.largest <= weigh.largest || !e.ends) notes.push('ends: shown, yet adds no loan');
    else {
      near(e.ends.more, en.largest - weigh.largest, 'ends: what they add', 0);
      near(e.ends.moreInterest, en.interest - weigh.interest, 'ends: the interest they add', 0.01);
      if (e.ends.recommended !== ((en.largest - weigh.largest) / weigh.largest * 100 >= TIERS.endsFromPct)) notes.push('ends: recommended or not');
    }
  }
  // Part repaid at retirement leads whenever it is shown: it is shown only when it carries more than the way that would lead.
  if (rw && ((e.main !== 'retire' && !e.chosen) || rw.largest <= Math.max(t?.largest ?? 0, one?.largest ?? 0))) notes.push('retire: shown, yet it does not lead or adds no loan');
  if (t && one) {
    near(e.more ?? 0, t.largest - one.largest, 'what the tiers add', 0);
    if (t.largest > one.largest) near(e.moreInterest ?? NaN, t.interest - one.interest, 'what the tiers add to the interest', 0.01);
    const lead = (t.largest - one.largest) / one.largest * 100 >= TIERS.mainFromPct;
    if (!rw && !e.chosen && (e.main === 'tiered') !== lead) notes.push('the way the answer leads with');
  }
  // The borrower's pick (EL-13, ELIG8: any way) leads whenever its way is shown, over every rule.
  const picked = typeof i.repay === 'string' ? i.repay : i.repay === 1 ? 'emi' : typeof i.repay === 'number' && i.repay >= 2 ? 'tiered' : undefined;
  if (Boolean(e.chosen) !== Boolean(picked && e.main === picked && e.ways[picked])) notes.push('the pick: led with or not');
  if (picked && e.ways[picked] && !rw && e.main !== picked) notes.push('the pick: not led with');
  // The counts of tiers: one EMI first, then rising counts each carrying more; the shown tiers are one of them, with as many
  // tiers as their count. The other counts are each worked whole again in `checkedEligibility`.
  if (e.counts) {
    const c = e.counts;
    if (one && (c[0]?.count !== 1 || c[0].largest !== one.largest || c[0].interest !== one.interest)) notes.push('counts: one EMI');
    c.forEach((x) => { if (x.count > 1 && one && x.more !== x.largest - one.largest) notes.push(`counts: what ${x.count} tiers add`); });
    c.forEach((x, k) => { if (k && (x.count <= c[k - 1].count || x.largest <= c[k - 1].largest || x.count > TIERS.most)) notes.push(`counts: ${x.count} tiers do not rise`); });
    if (t) {
      const own = c.find((x) => x.count === t.tiers.length);
      if (!own || own.largest !== t.largest || own.interest !== t.interest || own.first !== t.first || own.last !== t.last) notes.push('counts: the tiers shown');
      if (typeof i.repay === 'number' && i.repay >= 2 && c.some((x) => x.count === i.repay) && t.tiers.length !== i.repay) notes.push('counts: not the count picked');
      if (!(typeof i.repay === 'number' && i.repay >= 2) && t.tiers.length !== Math.max(...c.map((x) => x.count))) notes.push('counts: the most tiers');
    }
  } else if (t && one && t.largest > one.largest) notes.push('counts: none, beside tiers');
  if (e.wanted) {
    const w = e.wanted, need = w.emi + w.running;
    near(w.need, need, 'the EMIs with the loan wanted', 0);
    // With bullets, the EMI repays what their worth leaves: (the loan, grown through an added holiday, less their worth from
    // possession) over the instalments, summed month by month.
    const Bs = again(i).bullets;
    if (Bs.length && i.ratePct !== undefined) {
      const r = i.ratePct / 1200, T = w.months, grow = i.build?.interest === 'added' ? Math.pow(1 + r, M) : 1;
      let worth = 0, a = 0;
      for (const b of Bs) if (b.m <= T || b.m === Infinity) worth += b.B / Math.pow(1 + r, Math.min(b.m, T) - M);
      for (let k = 1; k <= T - M; k++) a += 1 / Math.pow(1 + r, k);
      near(w.emi, Math.ceil(Math.max(0, w.amount * grow - worth) / a - 1e-9), 'the EMI on the loan wanted, with the bullets', 1);
    }
    let lo = 0, hi = Math.max(1, need) * 10;
    const share = e.lease?.sharePct;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      const keep = i.loan === 'lrd' ? (mid * (100 - (share as number))) / 100 : keepOnGrossAgain(i, mid);
      // A pension loan's gross pension needed: after its tax too (D-POL-55).
      const net = i.loan === 'pension' ? mid - pensionTaxYearAgain(i, mid * 12) / 12 : mid;
      if (net - (ok(i.foirShift) && net > 0 ? net * (1 - Math.min(100, Math.max(0, ((net - keep) / net) * 100 + i.foirShift)) / 100) : keep) >= need) hi = mid; else lo = mid;
    }
    // Both round up past a hair (1e-6): the closed form and the halving may fall either side of a whole rupee by less.
    near(w.incomeNeeded, Math.ceil(hi - 1e-6), 'income needed', 0);
    const main = e.main ? e.ways[e.main] : undefined;
    if (w.fits !== Boolean(main && w.amount <= main.largest)) notes.push("the wanted loan's verdict");
    if (Boolean(w.overCap) !== Boolean(e.cap && w.amount > e.cap.amount)) notes.push('the wanted loan over the limit');
    // One EMI's interest and each preset's tiers (UX-22.10), walked a rupee at a time: the holiday's interest added or
    // paid, each instalment as the tiers say, the last taking what is left; interest is all paid less the loan.
    if (i.ratePct !== undefined) {
      const r = i.ratePct / 1200, added = i.build?.interest === 'added';
      // Each month's interest to the rupee, as a bank charges it, a half rupee up, worked in whole numbers: in floating point
      // ₹93 lakh × 8.35% ÷ 12 (₹64,712.50 exactly) fell to ₹64,712, and the ₹1 grew to ₹7 over 311 months, so a sound loan
      // was withheld (EL-28 point 1). A balance off the rupee (none in this walk) falls back to floating point.
      const bp = Math.round(i.ratePct * 1e4);
      const due = (b: number) => Number.isSafeInteger(b) && Math.abs(bp / 1e4 - i.ratePct!) < 1e-12 ? Number((BigInt(b) * BigInt(bp) * 2n + 12000000n) / 24000000n) : Math.round(b * r);
      const walk = (T: number, pay: (k: number) => number) => {
        let bal = w.amount, paid = 0, last = 0;
        const below: number[] = [];
        for (let k = 1; k <= M; k++) { const d = due(bal); if (added) bal += d; else paid += d; }
        for (let k = M + 1; k <= T; k++) { const d = due(bal); bal += d; const x = k === T ? bal : Math.min(pay(k), bal); if (x < d) below.push(k); bal -= x; paid += x; last = x; }
        return { interest: paid - w.amount, last, below };
      };
      if (!Bs.length) near(w.interest, walk(w.months, () => w.emi).interest, 'one EMI on the loan wanted: its interest', 2);
      for (const [aim, x] of Object.entries(w.aims ?? {})) {
        if (!x || !t) continue;
        const T = x.tiers[x.tiers.length - 1].to;
        if (Bs.length || w.amount > t.largest || T !== t.months) notes.push(`the loan wanted in tiers (${aim}): offered where it cannot be`);
        x.tiers.forEach((y, k) => {
          const z = t.tiers[k];
          if (!z || y.from !== z.from || y.to !== z.to || y.room !== Math.floor(z.room) || y.emi > y.room) notes.push(`the loan wanted in tiers (${aim}): tier ${k + 1}`);
        });
        const run = walk(T, (k) => x.tiers.find((y) => k >= y.from && k <= y.to)?.emi ?? 0), lastEmi = x.tiers[x.tiers.length - 1].emi;
        near(x.interest, run.interest, `the loan wanted in tiers (${aim}): its interest`, 2);
        // The last instalment takes what is left: at most its tier's EMI and the rounding of that EMI to the rupee, a rupee a
        // month grown at the rate over the tier (₹50 on 8.7 crore over 156 months), and never over its room.
        const lastTier = x.tiers[x.tiers.length - 1], nT = lastTier.to - lastTier.from + 1, drift = nT * Math.pow(1 + r, nT);
        if (run.last > lastEmi + Math.max(1, drift) || run.last > x.tiers[x.tiers.length - 1].room || run.last < 0) notes.push(`the loan wanted in tiers (${aim}): the last instalment, ${Math.round(run.last)}`);
        near(x.vsEmi, x.interest - w.interest, `the loan wanted in tiers (${aim}): against one EMI`, 0);
        near(x.first, x.tiers[0].emi, `the loan wanted in tiers (${aim}): the first EMI`, 0);
        if (!sameGrows(x.grows, run.below)) notes.push(`the loan wanted in tiers (${aim}): the months the balance grows`);
      }
      const fl = w.aims?.firstLow, li = w.aims?.leastInterest;
      if (fl && li && (fl.first > li.first + 1 || li.interest > fl.interest + 1)) notes.push('the loan wanted in tiers: the aims cross');
    }
  }
  // The asset's limit: the cost less the margin, and for a bank's home loan the largest thousand RBI's band allows at
  // that amount, scanned down from the cost.
  const price = assetCostAgain(i);
  // RBI counts the charges typed in a home of ₹10 lakh or less (2025 Directions, para 113): read again from the inputs.
  const small = price !== undefined && price <= 1000000 && i.loan === 'home' && i.purpose !== 'improve' && i.purpose !== 'takeover';
  const cost = price === undefined ? undefined : price + (small ? Math.max(0, ok(i.charges) ? i.charges : 0) : 0);
  if (cost !== undefined && ok(i.asset?.marginPct)) {
    const m = i.asset!.marginPct as number;
    const byMargin = Math.floor((cost * (100 - m)) / (100 * ROUND_TO) + 1e-9) * ROUND_TO;
    let amount = byMargin;
    if (i.loan === 'home' && i.purpose && purposeRule(i.purpose).ltv !== false) {
      const pctAt = (x: number) => (RBI_LTV.bands.find((b) => b.upTo === undefined || x <= b.upTo) as { pct: number }).pct;
      let x = Math.floor(cost / ROUND_TO) * ROUND_TO;
      if (cost / ROUND_TO < 2e6) while (x > 0 && x > (cost * pctAt(x)) / 100 + 1e-9) x -= ROUND_TO;
      else x = e.cap?.rbi?.amount ?? NaN;
      near(e.cap?.rbi?.amount ?? NaN, x, "RBI's ceiling", 0);
      amount = Math.min(amount, x);
    }
    near(e.cap?.byMargin ?? NaN, byMargin, 'the cost less the margin', 0);
    near(e.cap?.amount ?? NaN, amount, "the asset's limit", 0);
  } else if (e.cap) notes.push('a limit without its facts');
  if (e.main) {
    const m = e.ways[e.main]!;
    if ((e.limit === 'property') !== Boolean(m.capped) || (e.cap !== undefined) !== (e.limit !== undefined)) notes.push('what holds the loan');
  }
  if (e.noCost) checkNoCost(i, e.noCost, notes);
  return { ok: notes.length === 0, notes };
}

/** Part repaid at retirement, worked again: the month of retirement from the inputs, the share repaid then from the
 * balance walked by the rupee, within the benefits; and what the room carries by the closed form
 * Σ EMI₁ vᵏ (to retirement) + vᴿ × B, B = min(EMI₂ × Σ vʲ ÷ (1 − p), benefits ÷ p), EMI₁ and EMI₂ the least rooms either side. */
function retireAgain(i: EligInput, e: Eligibility, w: NonNullable<Eligibility['ways']['retire']>, near: (a: number, b: number, what: string, tol?: number) => void, notes: string[], inWay: { m: number; B: number }[], asked = false) {
  const A = again(i), R = A.retire, M = e.hold, x = w.retire;
  if (R === undefined || !x) { notes.push('retire: a way with no retirement'); return; }
  near(x.month, R, 'retire: the month of retirement', 0);
  const p = (ok(i.retirePct) && i.retirePct > 0 && i.retirePct < 100 ? i.retirePct : RETIRE_SHARE.value) / 100;
  near(x.sharePct, p * 100, 'retire: the share repaid', 0);
  const r = (i.ratePct as number) / 1200;
  let bal = w.largest;
  for (const row of w.schedule.rows) {
    if (row.k > R) break;
    // The bullets before retirement are prepaid (each checked against its sum in the walk), ELIG12.
    bal = bal + Math.round((bal * (i.ratePct as number)) / 1200) - row.paid - (row.k < R ? row.prepaid ?? 0 : 0);
  }
  // Those at retirement come off first; the share is of the balance left after them.
  const atR = inWay.filter((b) => b.m === R).reduce((s, b) => s + b.B, 0);
  bal -= atR;
  near(w.schedule.rows.find((row) => row.k === R)?.prepaid ?? NaN, atR + x.prepaid, 'retire: the bullets and the share at retirement', 0);
  const C = A.lumps.filter((z) => z.R === R).reduce((s, z) => s + z.lump, 0);
  near(x.lump, C, 'retire: the lump sum of the pension commuted', 0);
  near(x.prepaid, Math.min(bal, Math.round(bal * p) + C), 'retire: the sum repaid at retirement', 1);
  near(x.fromBenefits + x.lump, x.prepaid, 'retire: the part from the benefits and the lump sum add to the sum repaid', 0);
  near(x.balance, bal, 'retire: the balance at retirement', 1);
  // A bullet at retirement is held within the benefits with the share (ELIG12, errs low).
  if (ok(i.benefits) && x.fromBenefits + atR > i.benefits + 1e-9) notes.push('retire: more repaid from the benefits than they are');
  const paidHold = M > 0 && i.build?.interest === 'paid', v = (k: number) => Math.pow(1 + r, -(paidHold ? k - M : k));
  const roomsOf = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, j) => roomByYear(i, from + j).room);
  const e1 = Math.min(...roomsOf(M + 1, R)), e2 = Math.min(...roomsOf(R + 1, w.months));
  near(w.room ?? NaN, e1, 'retire: the lowest surplus to retirement', 0.01);
  if (asked) return;
  let before = 0, after = 0;
  for (let k = M + 1; k <= R; k++) before += e1 * v(k);
  for (let j = 1; j <= w.months - R; j++) after += e2 / Math.pow(1 + r, j);
  // Bullets (ELIG12): those to retirement count at the start, those after it in the balance then.
  for (const b of inWay) if (b.m <= R) before += b.B * v(b.m); else after += b.B / Math.pow(1 + r, b.m - R);
  let B = (after + C) / (1 - p);
  if (ok(i.benefits) && i.benefits >= 0) B = Math.min(B, Math.max(0, i.benefits - atR) / p);
  let carries = before + B * v(R);
  if (paidHold && r > 0) carries = Math.min(carries, Math.min(...roomsOf(1, M)) / r);
  near(w.roomWorth, carries, 'retire: what the room carries', 0.5);
  if (w.capped) carries = w.worth;
  if (carries - w.largest >= 2 * ROUND_TO) notes.push(`retire: ${w.largest} shown, the room carries ${carries.toFixed(2)}`);
  if (w.largest > carries + 1) notes.push(`retire: ${w.largest} shown, over the ${carries.toFixed(2)} the room carries`);
}

/** The loan wanted repaid another way (ELIG15b): its schedule holds the way's own rule, read again from the rows. Equal
 * principal repays the loan ÷ the instalments each month; step-up and step-down move the EMI by their share once a year,
 * within a rupee of the rounding; a balloon is its share of the loan; interest only pays the interest till the end and the
 * loan then; tiers and part repaid at retirement keep one EMI a tier (the last instalment takes what is left), each within
 * its tier's least room. The walk has already closed the loan, fitted each month's room and valued the payments at the loan. */
function shapeAgain(i: EligInput, id: WayId, w: Way, M: number, notes: string[]) {
  const rows = w.schedule.rows.filter((row) => row.k > M), n = rows.length, last = rows[n - 1];
  if (!n) { notes.push(`${id}: no instalments`); return; }
  if (w.first !== rows[0].paid) notes.push(`${id}: the first EMI ${w.first}, the schedule's ${rows[0].paid}`);
  if (id === 'principal') {
    // The balance when the instalments start (the loan, and any interest added till then) shared alike.
    const each = rows.reduce((x, row) => x + row.principal, 0) / n;
    rows.slice(0, -1).forEach((row) => { if (Math.abs(row.principal - each) > 1) notes.push(`${id}: month ${row.k} repays ${row.principal}, not ${each.toFixed(2)}`); });
  }
  if (id === 'step' || id === 'down') {
    const g = id === 'step' ? 1 + (i.stepPct as number) / 100 : 1 - (i.downPct as number) / 100;
    rows.slice(0, -1).forEach((row, j) => {
      if (!j) return;
      const before = rows[j - 1].paid, want = j % 12 === 0 ? before * g : before;
      if (Math.abs(row.paid - want) > 1 + (j % 12 === 0 ? g : 0)) notes.push(`${id}: month ${row.k} asks ${row.paid}, its rule ${want.toFixed(2)}`);
    });
  }
  if (id === 'balloon' && w.balloon !== Math.round((w.largest * (i.balloonPct as number)) / 100)) notes.push(`${id}: the balloon ${w.balloon}`);
  if (id === 'bullet' && Math.abs((w.lump ?? NaN) - w.largest) > 0) notes.push(`${id}: ${w.lump} repaid at the end, the loan ${w.largest}`);
  if (id === 'tiered' || id === 'ends' || id === 'retire') {
    w.tiers.forEach((t) => {
      const own = rows.filter((row) => row.k >= t.from && row.k <= t.to && row !== last);
      if (own.some((row) => row.paid !== own[0].paid)) notes.push(`${id}: the EMI moves within the tier from month ${t.from}`);
      if (own.length && own[0].paid > Math.floor(t.room)) notes.push(`${id}: the tier from month ${t.from} asks ${own[0].paid}, over its surplus ${Math.floor(t.room)}`);
      if (own.length && t.first !== own[0].paid) notes.push(`${id}: the tier from month ${t.from} shown at ${t.first}`);
    });
  }
}

/** What the room carries in a way with bullets (ELIG12), worked a second way over the way's own months: step-up and
 * step-down as e₀ × Σ gʸ vᵏ + Σ B vᵐ, e₀ the least room over gʸ; a balloon as (e₀ × Σ vᵏ + Σ B vᵐ) ÷ (1 − b vᵀ); equal
 * principal and interest only by halving the loan to the largest whose every month, walked unrounded, fits its room (each
 * principal the balance less the sum at the end, over the instalments left; interest only, the balance at the end within
 * the sum then and the bullets with it). The holiday's interest paid holds each to the least room in it over the rate. */
function carriesAgain(i: EligInput, id: WayId, T: number, M: number, inWay: { m: number; B: number }[], E: number): number {
  const r = (i.ratePct as number) / 1200, paidHold = M > 0 && i.build?.interest === 'paid';
  const v = (k: number) => Math.pow(1 + r, -(paidHold ? k - M : k));
  const room = (k: number, g = 1) => roomByYear(i, k, g).room;
  const holdTop = paidHold && r > 0 ? Math.min(...Array.from({ length: M }, (_, j) => room(j + 1))) / r : Infinity;
  const bv = inWay.reduce((x, b) => x + b.B * v(b.m), 0);
  if (id === 'step' || id === 'down' || id === 'balloon') {
    const g = id === 'step' ? 1 + (i.stepPct as number) / 100 : id === 'down' ? 1 - (i.downPct as number) / 100 : 1;
    let e0 = Infinity, sum = 0;
    for (let k = M + 1; k <= T; k++) {
      const up = Math.pow(g, Math.floor((k - M - 1) / 12));
      e0 = Math.min(e0, room(k, id === 'step' ? up : 1) / up);
      sum += up * v(k);
    }
    const free = id === 'balloon' ? (e0 * sum + bv) / (1 - ((i.balloonPct as number) / 100) * v(T)) : e0 * sum + bv;
    return Math.min(free, holdTop);
  }
  const mids = inWay.filter((b) => b.m < T), n = T - M;
  const fits = (L: number) => {
    let bal = L;
    for (let k = 1; k <= M; k++) if (paidHold) { if (bal * r > room(k) + 1e-9) return false; } else bal *= 1 + r;
    for (let j = 1; j <= n; j++) {
      const k = M + j, prin = id === 'principal' ? (bal - E) / (n - j + 1) : 0;
      if (prin + bal * r > room(k) + 1e-9) return false;
      bal -= prin;
      for (const b of mids) if (b.m === k) bal -= b.B;
    }
    return id === 'principal' || bal <= (i.lump as number) + E + 1e-9;
  };
  let lo = 0, hi = 1e12;
  for (let k = 0; k < 120; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  return lo;
}

const missingTerms = (e: Eligibility) => e.missing.includes('terms') || e.missing.includes('loans');

/** The asset's cost from the inputs: a plot and its building together, else the value typed. */
function assetCostAgain(i: EligInput): number | undefined {
  if (!i.loan || !loanRule(i.loan).cost) return undefined;
  const a = i.asset ?? {};
  if (!ok(a.value) || a.value <= 0) return undefined;
  if (i.loan === 'home') {
    if (!i.purpose) return undefined;
    if (i.purpose === 'plot-build') return ok(a.plot) && a.plot > 0 ? a.value + a.plot : undefined;
  }
  return a.value;
}

/** The no-cost EMI again: the EMI, the loan by summing each EMI's value today, the interest as the EMIs less the loan, the
 * GST at its rate on a card, the cost, and the rate a year by discounting what is paid at it. */
function checkNoCost(i: EligInput, c: NonNullable<Eligibility['noCost']>, notes: string[]) {
  const near = (a: number | undefined, b: number, what: string, tol: number) => { if (!ok(a) || Math.abs(a - b) > tol) notes.push(`no-cost EMI, ${what}: ${a} against ${b}`); };
  const n = c.months;
  near(c.emi, (i.noCost?.price as number) / n, 'the EMI', 0.005);
  if (c.loan === undefined) return;
  const r = (i.ratePct as number) / 1200;
  let a = 0;
  for (let k = 1; k <= n; k++) a += Math.pow(1 + r, -k);
  near(c.loan, c.emi * a, 'the loan', 0.005);
  near(c.discount, c.price - c.loan, "the seller's discount", 0.005);
  const rows = c.rows ?? [];
  const paid = rows.reduce((s, x) => s + x.paid, 0);
  near(paid, c.loan + (c.interest as number), 'what is paid', 0.01);
  near(c.interest, c.emi * n - c.loan, 'the interest', 0.01 * n);
  if (c.gst === undefined) return;
  near(c.gst, i.noCost?.card ? ((c.interest as number) * NO_COST.gstPct) / 100 : 0, 'the GST', 0.005 * n + 0.01);
  if (c.cost === undefined) return;
  const fee = i.noCost?.fee as number;
  near(c.cost, c.gst + fee, 'the cost', 0.005);
  const x = (c.ratePct as number) / 1200;
  const pv = rows.reduce((s, row) => s + (row.paid + row.gst) / Math.pow(1 + x, row.k), 0);
  near(pv, c.price - fee, 'what is paid, at its rate per year, today', 1);
}

/** The rate dragged, again (EL-1, EL-7 point 1): the case at the moved rate worked again by the second route, the loan
 * and its change read from it, and the direction held: a higher rate never raises the loan, a lower one never lowers it. */
export function checkAtRate(i: EligInput, e: Eligibility, a: AtRate): EligCheck {
  const notes: string[] = [], w = e.ways[a.way], v = a.at.ways[a.way];
  if (!w || !v) return { ok: false, notes: ['no loan to move'] };
  const again = checkEligibility({ ...i, ratePct: a.ratePct }, a.at);
  notes.push(...again.notes.map((n) => `at ${a.ratePct}%: ${n}`));
  if (a.largest !== v.largest || a.first !== v.first || a.interest !== v.interest) notes.push(`the loan at ${a.ratePct}%`);
  if (a.change !== a.largest - w.largest) notes.push('the change in the loan');
  if (Math.abs(a.interestChange - (a.interest - w.interest)) > 0.01) notes.push('the change in interest');
  const was = i.ratePct as number;
  if ((a.ratePct > was && a.change > 0) || (a.ratePct < was && a.change < 0)) notes.push(`the loan moved the wrong way at ${a.ratePct}%`);
  const paid = a.schedule.rows.reduce((s, row) => s + row.paid + (row.prepaid ?? 0), 0);
  if (Math.abs(paid - a.largest - a.interest) > 1) notes.push(`the interest at ${a.ratePct}%: ${a.interest} against ${(paid - a.largest).toFixed(2)}`);
  return { ok: notes.length === 0, notes };
}

/** The eligibility with its check: the ways and the wanted loan withheld when the two routes disagree. */
export function checkedEligibility(i: EligInput): Eligibility & { check: EligCheck } {
  const e = eligibility(i), check = checkEligibility(i, e);
  // Each count of tiers not shown is worked whole as if picked, checked, and must carry what the count says (EL-13).
  const shown = e.ways.tiered?.tiers.length;
  for (const c of e.counts ?? []) {
    if (c.count < 2 || c.count === shown) continue;
    const o = eligibility({ ...i, repay: c.count }), oc = checkEligibility({ ...i, repay: c.count }, o), w = o.ways.tiered;
    if (!oc.ok) check.notes.push(...oc.notes.map((n) => `${c.count} tiers: ${n}`));
    if (!w || w.tiers.length !== c.count || w.largest !== c.largest || Math.abs(w.interest - c.interest) > 0.01) check.notes.push(`counts: ${c.count} tiers, worked again`);
  }
  check.ok = check.notes.length === 0;
  if (!check.ok) return { ...e, ways: {}, main: undefined, more: undefined, morePct: undefined, moreInterest: undefined, wanted: undefined, limit: undefined, carries: undefined, noCost: undefined, check };
  return { ...e, check };
}
