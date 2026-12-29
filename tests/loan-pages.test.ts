import { describe, expect, it } from 'vitest';
import { rulePage } from '../site/src/guide/rule-pages';
import { industryPage } from '../site/src/guide/industry-pages';
import { breakProps, earlyProps, salaryProps, yearsProps } from '../site/src/guide/loan-pages';
import { carriedOf } from '../site/src/schedule/carry';
import { earlyRepayment } from '../engine/guide-more';
import { dscrOver } from '../engine/dscr-years';
import { salaryHome } from '../engine/salary-home';
import { threeBreakEvens } from '../engine/break-even';

/**
 * The five pages of AIO3, each figure worked here a second way: a lender's ledger kept in this file for the prepayment, plain
 * totals for the DSCR, the annuity for the salary, division for the break-even. Nothing here calls the engine's own sums.
 */
const PATHS = ['/repayment-schedule/prepayment/', '/dscr/average-or-lowest/', '/eligibility/by-salary/', '/break-even/'];
const page = (p: string) => rulePage(p)!;
const table = (p: string, id: RegExp) => { const t = page(p).tables.find((x) => id.test(x.head)); if (!t) throw new Error(`no table ${id} on ${p}`); return t; };
const num = (s: string) => Number(s.replace(/[₹,%\s]/g, '').replace('−', '-'));
const nums = (cells: string[]) => cells.map(num);
const inr = (n: number) => n.toLocaleString('en-IN');
const annuity = (P: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (P * r) / (1 - (1 + r) ** -n); };

/** A lender's ledger: interest to the rupee each month, the EMI rounded up, a prepayment after instalment `at`. */
function ledger(P: number, ratePct: number, n: number, x: { at?: number; lump?: number; keep?: boolean; yearly?: number } = {}) {
  const r = ratePct / 1200; let E = Math.ceil(annuity(P, ratePct, n)), bal = P, interest = 0, k = 0; const first = E;
  while (bal > 0 && k < 600) {
    k++; const i = Math.round(bal * r), pay = !x.keep && k === n ? bal + i : Math.min(E, bal + i);
    interest += i; bal = bal + i - pay;
    if (x.lump && k === x.at) { bal = Math.max(0, bal - x.lump); if (!x.keep && bal > 0) E = Math.ceil(annuity(bal, ratePct, n - k)); }
    if (x.yearly && k % 12 === 0) bal = Math.max(0, bal - x.yearly);
  }
  return { first, last: E, interest, months: k };
}

describe('every page of the four', () => {
  it('opens with an answer of 45 to 80 words, four or five questions and a primary source', () => {
    for (const p of [...PATHS, '/project-report/dairy-farm/']) {
      const x = p.includes('dairy') ? industryPage(p) : page(p), n = x.answer.split(/\s+/).length;
      expect(n, p).toBeGreaterThanOrEqual(45); expect(n, p).toBeLessThanOrEqual(80);
      expect(x.faqs.length, p).toBeGreaterThanOrEqual(4); expect(x.faqs.length, p).toBeLessThanOrEqual(5);
      expect(x.source.length, p).toBeGreaterThan(80);
      for (const c of x.cites ?? []) expect(new URL(c.href).hostname, c.href).toMatch(/(^|\.)(gov\.in|nic\.in|rbi\.org\.in|bank\.in)$/);
    }
  });
});

describe('prepayment: ₹40 lakh at 8.5% over 20 years', () => {
  const P = 4000000, R = 8.5, N = 240, L = 500000, base = ledger(P, R, N);
  it('the ledger’s own EMI and interest', () => { expect(base.first).toBe(34713); expect(base.interest).toBe(4331065); });
  it('each row of the year table, by the ledger', () => {
    const b = page(PATHS[0]).bench!.table;
    expect(b.rows.map((r) => num(r.cells[0]))).toEqual([1, 3, 7, 12]);
    for (const r of b.rows) {
      const at = num(r.cells[0]) * 12, s = ledger(P, R, N, { at, lump: L, keep: true }), e = ledger(P, R, N, { at, lump: L });
      expect(nums(r.cells.slice(1)), r.cells[0]).toEqual([N - s.months, base.interest - s.interest, e.last, base.interest - e.interest]);
    }
  });
  it('one extra EMI a year, alone and with the lump sum', () => {
    const t = table(PATHS[0], /One extra EMI/), one = ledger(P, R, N, { keep: true, yearly: base.first }), both = ledger(P, R, N, { at: 36, lump: L, keep: true, yearly: base.first });
    expect(nums(t.rows[1].cells.slice(1))).toEqual([N - one.months, base.interest - one.interest, one.interest]);
    expect(nums(t.rows[2].cells.slice(1))).toEqual([N - both.months, base.interest - both.interest, both.interest]);
  });
  it('the island opens on the page’s own case', () => {
    const f = JSON.stringify(earlyProps()); expect(f).toContain('4000000'); expect(f).toContain('500000');
  });
  it('a loan of another size, by the ledger, and nothing for a prepayment past the balance', () => {
    const s = ledger(2500000, 9.25, 180, { at: 60, lump: 300000, keep: true }), x = earlyRepayment({ amount: 2500000, ratePct: 9.25, years: 15, at: 60, lump: 300000, start: '2026-12' })!;
    expect([x.sooner.count, x.sooner.interest]).toEqual([s.months, s.interest]);
    expect(earlyRepayment({ amount: 2500000, ratePct: 9.25, years: 15, at: 60, lump: 9000000, start: '2026-12' })).toBeUndefined();
  });
  it('carries the loan and the prepayment into the schedule', () => {
    const href = page(PATHS[0]).next!.href, c = carriedOf(href.split('?')[1])!;
    expect(c).toMatchObject({ amount: '40,00,000', rate: '8.5', tenure: '240' });
    expect(c.prepay).toHaveLength(1);
    expect(c.prepay![0].at).toContain('36'); expect(num(c.prepay![0].amount)).toBe(L); expect(c.prepay![0].then).toBe('sooner');
  });
});

describe('average and lowest DSCR: ₹60 lakh at 11%', () => {
  /** A year's instalments by the annuity, the holiday's months at interest only. */
  const dues = (P: number, years: number, hol: number) => { const n = years * 12 - hol, E = Math.ceil(annuity(P, 11, n)); return Array.from({ length: years }, (_, y) => (hol === 12 && y === 0 ? P * 0.11 : 12 * E)); };
  const of = (cash: number[], due: number[]) => { const r = cash.map((c, i) => c / due[i]), low = Math.min(...r); return { avg: cash.reduce((a, b) => a + b, 0) / due.reduce((a, b) => a + b, 0), mean: r.reduce((a, b) => a + b, 0) / r.length, low, at: r.indexOf(low) + 1 }; };
  const four = yearsProps().rows, two = (x: number) => x.toFixed(2);
  it('the four patterns: totals, the mean of the ratios, the weakest year', () => {
    const rows = page(PATHS[1]).bench!.table.rows;
    expect(rows).toHaveLength(4); expect(four).toHaveLength(4);
    const want = [['1.66', '1.66', '1.60', '1'], ['1.58', '1.58', '1.09', '1'], ['1.62', '1.80', '1.13', '2'], ['1.59', '1.59', '1.18', '5']];
    expect(rows.map((r) => r.cells.slice(1))).toEqual(want);
    // The third by hand: the cash of its own table over the annuity's instalments.
    const c = table(PATHS[1], /moratorium ends/).rows.slice(0, 5).map((r) => num(r.cells[1])), h = of(c, dues(6000000, 5, 12));
    expect([two(h.avg), two(h.mean), two(h.low), String(h.at)]).toEqual(want[2]);
  });
  it('the fixes: seven years, a smaller loan, no moratorium', () => {
    const c = table(PATHS[1], /moratorium ends/).rows.slice(0, 5).map((r) => num(r.cells[1])), c7 = [...c, c[4], c[4]];
    const hand = [of(c, dues(6000000, 5, 12)), of(c7, dues(6000000, 7, 12)), of(c, dues(5400000, 5, 12)), of(c, dues(6000000, 5, 0))];
    const t = table(PATHS[1], /lowest year/);
    expect(t.rows.map((r) => [r.cells[2], num(r.cells[3]).toFixed(2), r.cells[4]])).toEqual(hand.map((h) => [two(h.avg), two(h.low), String(h.at)]));
  });
  it('a year with nothing due is not counted, and nothing is worked on no year at all', () => {
    const x = dscrOver([{ cash: 500000, due: 0 }, { cash: 300000, due: 200000 }], 1.25)!;
    expect(x.average).toBeCloseTo(1.5, 9); expect(x.lowest).toBeCloseTo(1.5, 9);
    expect(dscrOver([{ cash: 500000, due: 0 }], 1.25)).toBeUndefined();
  });
});

describe('a home loan by salary: 8.5%', () => {
  const keep = (i: number) => (i * 12 <= 1500000 ? i * 0.4 : 50000);
  const loan = (room: number, years: number, rate = 8.5) => { const r = rate / 1200; return Math.floor((room * (1 - (1 + r) ** (-years * 12))) / r / 1000) * 1000; };
  it('the salary table, by the annuity', () => {
    const rows = page(PATHS[2]).bench!.table.rows;
    expect(rows.map((r) => num(r.cells[0]))).toEqual([50000, 85000, 125000, 200000]);
    for (const r of rows) { const s = num(r.cells[0]), left = s - keep(s); expect(nums(r.cells.slice(1)), r.cells[0]).toEqual([loan(left, 20), loan(left - 8000, 20), loan(left - 8000, 30)]); }
  });
  it('one change at a time, and the lender’s own FOIR', () => {
    const t = table(PATHS[2], /Raising/).rows.map((r) => nums(r.cells.slice(1))), a = loan(43000, 20);
    const want = [loan(43000, 20, 8), loan(51000, 20), loan(43000, 30), loan(125000 * 0.6 - 8000, 20)];
    expect(t).toEqual(want.map((w) => [w, w - a]));
    expect(table(PATHS[2], /different FOIRs/).rows.map((r) => nums(r.cells))).toEqual([40, 50, 55, 60, 65].map((f) => [f, 850 * f - 8000, loan(850 * f - 8000, 20)]));
  });
  it('RBI’s bands on the property, the loan never past its own band', () => {
    // The largest loan L with L <= 90% of the value and L <= 30 lakh, or L <= 80% and <= 75 lakh, or L <= 75%.
    const cap = (v: number) => Math.max(Math.min(v * 0.9, 3000000), v * 0.8 > 3000000 ? Math.min(v * 0.8, 7500000) : 0, v * 0.75 > 7500000 ? v * 0.75 : 0);
    for (const r of table(PATHS[2], /RBI’s limit/).rows) { const [v, l, share, own] = nums(r.cells); expect(l).toBe(cap(v)); expect(share).toBe(Number(((cap(v) / v) * 100).toFixed(2))); expect(own).toBe(v - l); }
  });
  it('the lower of the two sets the loan', () => {
    const s = salaryProps().start;
    expect(salaryHome({ net: 85000, co: 0, running: 8000, ratePct: 8.5, years: 20, value: 7500000 })).toMatchObject({ bySalary: loan(43000, 20), byRbi: 6000000, sets: 'salary' });
    expect(salaryHome({ net: 200000, co: 0, running: 0, ratePct: 8.5, years: 20, value: 7500000 })).toMatchObject({ loan: 6000000, sets: 'property' });
    expect(salaryHome({ net: 20000, co: 0, running: 15000, ratePct: 8.5, years: 20, value: 7500000 })?.sets ?? 'none').toBe('none');
    expect(JSON.stringify(s)).toContain('85000');
  });
});

describe('break-even: a snack unit at ₹180 and ₹126 a kg, 5,000 kg a month', () => {
  const E = Math.ceil(annuity(3600000, 11.5, 60)), cash = 115000 * 12, dep = 500000, kg = 54, full = 60000;
  const share = (load: number, k = kg) => ((load / k / full) * 100).toFixed(2);
  it('the three levels by division', () => {
    expect(E).toBe(79174);
    const t = table(PATHS[3], /Cash, accounting/).rows;
    const loads = [cash, cash + dep, cash + 12 * E];
    expect(t.map((r) => num(r.cells[1]))).toEqual(loads);
    expect(t.map((r) => r.cells[4])).toEqual(loads.map((l) => share(l)));
    expect(t.map((r) => num(r.cells[3]))).toEqual(loads.map((l) => Math.round((l / kg) * 180)));
  });
  it('each level of capacity: profit, cash after the EMIs and the margin of safety', () => {
    for (const r of table(PATHS[3], /Profit without/).rows) {
      const [p, sold, c, profit, left, safe] = nums(r.cells);
      expect(sold).toBe(p * 50); expect(c).toBe(p * 600 * kg);
      expect(profit).toBe(c - cash - dep); expect(left).toBe(c - cash - 12 * E);
      expect(safe).toBeCloseTo((1 - (cash + 12 * E) / kg / (p * 600)) * 100, 2);
    }
  });
  it('one change at a time', () => {
    const E7 = Math.ceil(annuity(3600000, 11.5, 84));
    const w = [[kg, cash, E], [59, cash, E], [58, cash, E], [kg, cash - 120000, E], [kg, cash, E7]].map(([k, c, e]) => [k, Number(share(c + dep, k)), Number(share(c + 12 * e, k))]);
    expect(table(PATHS[3], /Lowering/).rows.map((r) => nums(r.cells.slice(1)))).toEqual(w);
  });
  it('the other businesses: the shares hold on the figures each row loads', () => {
    const rows = page(PATHS[3]).bench!.table.rows;
    expect(rows).toHaveLength(4);
    for (const r of rows) {
      const s = Object.fromEntries(Object.entries(r.snap!.set).map(([q, v]) => [q, String(v)])), k = num(s.price) - (s.by === 'margin' ? (num(s.price) * (100 - num(s.margin))) / 100 : num(s.variable)), f = num(s.capacity) * 12, fixed = num(s.fixed) * 12;
      const [sold, c, a, l] = nums(r.cells.slice(1));
      for (const [got, load] of [[c, fixed], [a, fixed + num(s.depreciation)], [l, fixed + num(s.instalments)]]) expect(Math.abs(got - (load / k / f) * 100), r.cells[0]).toBeLessThan(0.06);
      expect(Math.abs(sold - (num(s.sold) / num(s.capacity)) * 100), r.cells[0]).toBeLessThan(0.06);
    }
  });
  it('a price at or below its variable cost never breaks even', () => {
    expect(threeBreakEvens({ price: 100, variable: 100, sold: 10, capacity: 20, fixedMonth: 1000, depreciation: 0, instalments: 0 })).toBeUndefined();
    expect(breakProps().units).toBeTruthy();
  });
});

describe('the dairy’s answers', () => {
  const X = industryPage('/project-report/dairy-farm/');
  it('a lower milk price or yield never raises the DSCR', () => {
    const r = X.tables[0].rows.map((x) => nums(x.cells));
    r.forEach((x, i) => { expect(x[2]).toBeLessThan(x[1]); if (i) expect(x[1]).toBeLessThan(r[i - 1][1]); });
  });
  it('keeps the three rules apart: ₹2 lakh for farm loans, no CGTMSE, 3% under AHIDF for infrastructure', () => {
    const t = JSON.stringify(X.tables);
    expect(t).toContain('₹2 lakh'); expect(t).toContain('CGTMSE leaves out farm loans'); expect(t).toContain('does not pay for buying milch animals');
    expect(t).not.toContain(inr(1000000));
  });
});
