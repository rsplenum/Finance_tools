/**
 * The eligibility paper's readings (engine/elig-paper.ts), each worked again here by a second route: the income from the
 * figures typed, the loan from the annuity's closed form, the schedule by walking its balance month by month, equal
 * principal by its arithmetic sum, and each stress by hand. Two cases by hand (a salary with a bonus, rent and running
 * loans; a business with depreciation and interest added back), and what must agree on every case.
 */
import { describe, expect, it } from 'vitest';
import type { EligInput } from '../engine/eligibility';
import { runElig } from '../engine/elig-seat';
import { ELIG_CASES, HOME_BONUS, HOME_BOOKS, LRD } from './elig-cases';
import { paperReads } from './elig-reads';
import { eligRead } from '../engine/elig-officer';
import { bandOf, eligClosures, soughtIncome } from '../engine/elig-paper';

const down = (x: number) => Math.floor(x / 1000 + 1e-6) * 1000;
/** The EMI on ₹1 at a yearly rate over n months, from the annuity's closed form. */
const factor = (pct: number, n: number) => { const r = pct / 1200; return r / (1 - (1 + r) ** -n); };
/** The largest loan in whole thousands whose EMI, rounded up to the rupee, stays within the surplus: tried from above, a thousand at a time. */
const carried = (room: number, pct: number, n: number) => { let x = down(room / factor(pct, n)) + 2000; while (Math.ceil(x * factor(pct, n) - 1e-6) > room) x -= 1000; return x; };
const reads = (i: EligInput) => paperReads(i, runElig(i))!;
/** The balance walked month by month at an EMI rounded up to the rupee, the last payment what is left. */
function walked(loan: number, pct: number, n: number) {
  const emi = Math.ceil(loan * factor(pct, n) - 1e-6); let left = loan, interest = 0, last = 0;
  for (let k = 1; k <= n && left > 0; k++) { const due = (left * pct) / 1200; interest += due; last = Math.min(emi, left + due); left += due - last; }
  return { emi, interest, last };
}

describe('a leased property, by hand', () => {
  it('weighs a lower rent on the rent less the same taxes, which do not fall with it', () => {
    // Rent 5,00,000 per month and taxes of 6,00,000 per year, 50,000 per month; the EMI is 3,82,500.
    // Rent 10% lower: 4,50,000 − 50,000 = 4,00,000, and 3,82,500 ÷ 4,00,000 = 95.6%. Rent 20% lower: 3,82,500 ÷ 3,50,000 = 109.3%.
    const lower = reads(LRD).stress!.rows.filter((x) => x.id === 'income');
    expect(lower.map((x) => [x.by, x.emi, Math.round(x.foir * 10) / 10])).toEqual([[10, 382500, 95.6], [20, 382500, 109.3]]);
  });
});

describe('the written proof, by hand', () => {
  it('a salary with a bonus and rent, a co-applicant, two loans kept and one closed', () => {
    const { proof, loan } = reads(HOME_BONUS), p = proof!;
    // Tax of 1,80,000 on 19,80,000 (15,00,000 + 3,00,000 + 1,80,000) leaves 10/11 of each income; half the average bonus.
    const net = 10 / 11, hand = [1500000 / 12 * net, (300000 + 200000) / 2 / 2 / 12 * net, 15000 * net, 600000 / 12];
    p.incomes.forEach((x, k) => expect(Math.abs(x.amount - hand[k]), `income ${k}`).toBeLessThanOrEqual(1));
    const income = hand.reduce((s, x) => s + x, 0);
    expect(Math.abs(p.income - income)).toBeLessThanOrEqual(1);
    expect(p.incomes.reduce((s, x) => s + x.amount, 0)).toBe(p.income);
    // 40% kept for living costs up to ₹15 lakh a year, at most ₹50,000 a month above it.
    expect(p.keep).toBe(50000); expect(p.most).toBe(p.income - 50000);
    expect(p.loans.map((l) => [l.name, l.amount])).toEqual([['Vehicle loan 1', 14000], ['Personal loan 1', 11000]]);
    expect(p.surplus).toBe(p.most - 25000);
    // The applicant's 22 years to 60 (264 EMIs) at 8.5%.
    expect(p.instalments).toBe(264);
    expect(p.byIncome).toBe(carried(income - 50000 - 25000, 8.5, 264));
    expect(p.perLakh).toBeCloseTo(100000 * factor(8.5, 264), 2);
    expect(down((p.surplus / p.perLakh!) * 100000)).toBe(p.byIncome);
    // 20% margin on 90,00,000; RBI's band allows 75% above ₹75 lakh and 80% to it.
    expect(p.cap!.amount).toBe(9000000 * 0.8); expect(p.needed!.loan).toBe(9000000 + 600000 - 2000000);
    expect([p.loan, p.binds, loan]).toEqual([Math.min(p.byIncome, p.cap!.amount, p.needed!.loan), 'property', 7200000]);
  });
  it('a business: depreciation and the interest already deducted added back', () => {
    const p = reads(HOME_BOOKS).proof!;
    const hand = [(1400000 + 240000 - 150000) / 12, 180000 / 12];
    p.incomes.forEach((x, k) => expect(Math.abs(x.amount - hand[k])).toBeLessThanOrEqual(1));
    expect(p.incomes.map((x) => x.amount).reduce((s, x) => s + x, 0)).toBe(p.income);
    expect([p.keep, p.surplus]).toEqual([50000, p.income - 50000 - 25000 - 12000]);
    expect(p.instalments).toBe(252);
    expect(p.byIncome).toBe(carried(hand[0] + hand[1] - 87000, 9, 252));
    expect([p.cap!.amount, p.needed!.loan, p.loan, p.binds]).toEqual([6400000, 6000000, 5897000, 'income']);
  });
});

describe('the stresses, by hand', () => {
  it('a loan at the most its income allows: each rate, income and value worked again', () => {
    const { stress: s, loan } = reads(HOME_BOOKS), income = (1400000 + 240000 - 150000 + 180000) / 12, own = 37000;
    expect(s!.full).toBe('foir'); expect(loan).toBe(5897000);
    // Living costs retained: 40% of the income up to ₹15 lakh a year, else the lower of 40% and ₹50,000 (never under 40% of ₹15 lakh a year).
    const keep = (m: number) => (m * 12 <= 1500000 ? m * 0.4 : Math.min(50000, m * 0.4));
    const of = (id: string, by: number) => s!.rows.find((x) => x.id === id && x.by === by)!;
    for (const by of [1, 2]) {
      const r = of('rate', by), emi = Math.ceil(loan * factor(9 + by, 252));
      expect(r.emi).toBe(emi); expect(r.foir).toBeCloseTo(((emi + own) / income) * 100, 1);
      expect(r.eligible).toBe(carried(income - keep(income) - own, 9 + by, 252));
      expect(r.change).toBe(r.eligible - loan); expect(r.cut).toBe(loan - r.eligible);
    }
    for (const by of [10, 20]) {
      const r = of('income', by), m = income * (1 - by / 100);
      expect(r.eligible).toBe(carried(m - keep(m) - own, 9, 252));
      expect(r.foir).toBeCloseTo(((r.emi + own) / m) * 100, 1); expect(r.norm).toBeCloseTo((1 - keep(m) / m) * 100, 1);
    }
    for (const by of [10, 20]) {
      const r = of('value', by), v = 8000000 * (1 - by / 100);
      expect(r.eligible).toBe(Math.min(loan, v * 0.8)); expect(r.ltv).toBeCloseTo((loan / v) * 100, 6);
    }
  });
  it('a loan at the most its property allows: a lower value lowers it by 80% of the fall', () => {
    const { stress: s } = reads(HOME_BONUS);
    expect(s!.full).toBe('ltv');
    expect(s!.rows.filter((x) => x.id === 'value').map((x) => x.eligible)).toEqual([9000000 * 0.9 * 0.8, 9000000 * 0.8 * 0.8]);
  });
});

describe('the repayment options and the schedule, by a second route', () => {
  it.each([['bonus', HOME_BONUS, 8.5, 264], ['books', HOME_BOOKS, 9, 252]] as const)('%s: the EMI by its balance, equal principal by its sum', (_, i, pct, n) => {
    const { methods, paid, loan } = reads(i), w = walked(loan, pct, n), one = methods.find((m) => m.id === 'emi')!, eq = methods.find((m) => m.id === 'principal')!;
    expect(one.first).toBe(w.emi); expect(Math.abs(one.interest - w.interest)).toBeLessThan(n); expect(Math.abs(one.last - w.last)).toBeLessThan(n);
    const sum = (loan * pct / 1200) * (n + 1) / 2;
    expect(Math.abs(eq.interest - sum)).toBeLessThan(n); expect(Math.abs(eq.first - (loan / n + loan * pct / 1200))).toBeLessThanOrEqual(1);
    expect(eq.saved).toBeCloseTo(one.interest - eq.interest, 6);
    expect(paid!.schedule.interest).toBe(one.interest);
  });
});

describe('the readings agree on every case', () => {
  for (const [name, i] of Object.entries(ELIG_CASES)) it(name, () => {
    const x = paperReads(i, runElig(i));
    expect(x, 'a complete case').toBeDefined();
    const { proof: p, loan, methods, paid, stress, best } = x!;
    expect(p!.loans.reduce((s, l) => s - l.amount, p!.most)).toBe(p!.surplus);
    expect(p!.income - p!.keep).toBe(p!.most);
    expect(p!.loan).toBe(Math.min(...p!.steps.map((s) => s.amount)));
    expect((p!.one ?? p!.byIncome) + (p!.more ?? 0)).toBe(p!.byIncome);
    // One total interest: the headline's, the option's and the schedule's.
    const own = methods.filter((m) => m.chosen);
    expect(own).toHaveLength(1); expect(Math.round(own[0].interest)).toBe(Math.round(paid!.schedule.interest));
    if (best?.loan === loan) expect(Math.round(best.interest)).toBe(Math.round(paid!.schedule.interest));
    // The schedule repays the loan: year by year the balance carries, the principal adds to the loan, nothing is left.
    const ys = paid!.schedule.years; let left = loan;
    for (const y of ys) { expect(y.closing).toBeCloseTo(left + (y.added ?? 0) - y.principal, 0); left = y.closing; }
    expect(Math.abs(left)).toBeLessThan(1);
    expect(stress!.loan).toBe(loan);
    for (const r of stress!.rows) { expect(r.eligible).toBeLessThanOrEqual(stress!.rows[0].eligible); expect(r.cut).toBe(Math.max(0, loan - r.eligible)); }
  });
});

describe('closing a loan, on what the purchase needs', () => {
  const at = (i: EligInput) => { const e = runElig(i); return { e, r: eligRead(i, e)! }; };
  it('the increase stops at the loan needed; the loan of least balance is named where it alone does it', () => {
    const { r } = at(HOME_BOOKS), c = eligClosures(HOME_BOOKS, r), was = reads(HOME_BOOKS).proof!, need = was.needed!.loan;
    // Each EMI no longer deducted, the loan worked again on the wider surplus, held at the property's and the purchase's limits.
    const freed = (emi: number) => Math.min(carried(was.surplus + emi, was.ratePct, was.instalments), was.cap!.amount, need);
    expect(c.from).toBe(was.loan); expect(c.needed).toBe(need);
    for (const x of [...c.rows, c.all!]) {
      expect(Math.abs(x.eligible - freed(x.emi))).toBeLessThanOrEqual(1000);
      expect(x.unlocks).toBe(x.eligible - was.loan); expect(x.net).toBe(x.eligible - was.loan - x.balance!);
    }
    expect([c.all!.eligible, c.all!.unlocks, c.all!.net]).toEqual([6000000, 103000, 103000 - 1200000]);
    expect(c.rows.find((x) => x.k === c.alone[0])!.balance).toBe(300000);
  });
  it('every case: never past the loan needed, never below the loan before', () => {
    for (const [name, i] of Object.entries(ELIG_CASES)) {
      const { r } = at(i), p = reads(i)?.proof;
      if (!r || !r.closures.length) continue;
      const c = eligClosures(i, r);
      if (p) expect(c.from, name).toBe(p.loan);
      for (const x of [...c.rows, ...(c.all ? [c.all] : [])]) { expect(x.unlocks, name).toBeGreaterThanOrEqual(0); if (c.needed) expect(x.eligible, name).toBeLessThanOrEqual(Math.max(c.needed, c.from)); }
    }
  });
  it('the income a loan sought calls for, in its parts', () => {
    const i = { ...HOME_BOOKS, wanted: 6000000 }, e = runElig(i), s = soughtIncome(i, e)!;
    expect(s.emi).toBe(Math.ceil(6000000 * factor(9, 252) - 1e-6)); expect(s.running).toBe(37000);
    expect(s.emi + s.running + s.keep).toBe(s.income);
    // ₹50,000 is retained on an income above ₹1,25,000 per month.
    expect(s.keep).toBe(50000);
  });
  it('RBI’s bands: 90% up to ₹30 lakh, 80% up to ₹75 lakh, 75% above', () => {
    expect([3000000, 3001000, 7500000, 7501000].map((x) => bandOf(x))).toEqual([{ pct: 90, over: 0, upTo: 3000000 }, { pct: 80, over: 3000000, upTo: 7500000 }, { pct: 80, over: 3000000, upTo: 7500000 }, { pct: 75, over: 7500000 }]);
  });
});
