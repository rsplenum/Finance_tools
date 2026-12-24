/**
 * The SEO2c guide pages: every figure a page quotes, worked again apart from the engine (rule 15).
 * Prepayment and the three ways to repay by a loop of the lender's own (each month's interest rounded to the rupee, the
 * EMI rounded up, the last instalment what is left) and the closed forms; eligibility by the take-home rule and the
 * annuity by hand; the cost a sq ft from its own parts and the cities' bands; the CMA's limit, ratios and DSCR from the
 * case's books in lakh, by hand.
 */
import { describe, expect, it } from 'vitest';
import { moreGuides, MORE_CASES } from '../site/src/guide/more-guides';
import { sqftCost, sqftLevels, SQFT_CITIES } from '../engine/guide-more';
import type { Guide } from '../site/src/guide/report-guides';

const g = Object.fromEntries(moreGuides().map((x) => [x.slug, x])) as Record<string, Guide>;
const fact = (x: Guide, label: RegExp) => [...x.answer, ...x.facts].find((a) => label.test(a.label))?.value;
const num = (t?: string) => Number((t ?? '').replace(/[^\d.]/g, ''));
const L = 1e5;

/** A level EMI loan month by month, the lender's way; a lump with instalment `at`, then the same EMI or a new one. */
function lender(P: number, pct: number, n: number, lump?: { at: number; amount: number; then: 'sooner' | 'smaller' }) {
  const r = pct / 1200;
  let E = Math.ceil((P * r) / (1 - (1 + r) ** -n)), b = P, interest = 0, k = 0, last = 0, after = 0;
  while (b > 0 && k < 2 * n) {
    k++;
    const i = Math.round(b * r), pay = Math.min(E, b + i);
    interest += i; b = b + i - pay; last = pay;
    if (lump && k === lump.at + 1) after = pay;
    if (lump && k === lump.at) {
      b -= lump.amount;
      if (lump.then === 'smaller') E = Math.ceil((b * r) / (1 - (1 + r) ** -(n - k)));
    }
  }
  return { emi: Math.ceil((P * r) / (1 - (1 + r) ** -n)), count: k, interest, last, after };
}

describe('prepayment: ₹5 lakh with the 36th instalment of ₹40 lakh at 8.5% over 20 years', () => {
  const c = MORE_CASES.prepay, x = g['prepayment'];
  const base = lender(c.amount, c.ratePct, c.years * 12);
  const sooner = lender(c.amount, c.ratePct, c.years * 12, { at: c.at, amount: c.lump, then: 'sooner' });
  const smaller = lender(c.amount, c.ratePct, c.years * 12, { at: c.at, amount: c.lump, then: 'smaller' });

  it('the EMI and the interest with no prepayment', () => {
    expect(base.emi).toBe(34713);
    expect(base.interest).toBe(4331065);
    expect(num(fact(x, /^Interest with no prepayment/))).toBe(4331065);
  });
  it('the same EMI: 50 instalments fewer, ₹12,61,000 of interest saved', () => {
    expect(sooner.count).toBe(190);
    expect(base.interest - sooner.interest).toBe(1261000);
    expect(num(fact(x, /^Instalments saved/))).toBe(240 - sooner.count);
    expect(num(fact(x, /shorter tenure/))).toBe(1261000);
  });
  it('the months left by the annuity’s logarithm agree', () => {
    const r = c.ratePct / 1200, E = base.emi;
    const left = c.amount * (1 + r) ** c.at - (E * ((1 + r) ** c.at - 1)) / r - c.lump;
    expect(c.at + Math.ceil(-Math.log(1 - (left * r) / E) / Math.log(1 + r))).toBe(190);
  });
  it('the same end: the EMI falls to ₹30,072 and ₹4,46,945 is saved', () => {
    expect(smaller.after).toBe(30072);
    expect(smaller.count).toBe(240);
    expect(base.interest - smaller.interest).toBe(446945);
    expect(num(fact(x, /^New EMI, same tenure/))).toBe(30072);
    expect(num(fact(x, /lower EMI/))).toBe(446945);
  });
  it('the calculator opens on the case', () => {
    expect(x.calc).toMatchObject({ kind: 'prepay', amount: c.amount, ratePct: c.ratePct, years: c.years, at: c.at, lump: c.lump });
  });
});

describe('EMI, equal principal or a flat rate: ₹12 lakh at 10% over 5 years', () => {
  const c = MORE_CASES.ways, x = g['emi-or-equal-principal'], n = c.years * 12, r = c.ratePct / 1200;
  it('one EMI: ₹25,497, interest ₹3,29,776', () => {
    const one = lender(c.amount, c.ratePct, n);
    expect(one.emi).toBe(25497);
    expect(one.interest).toBe(329776);
    expect(num(fact(x, /^EMI$/))).toBe(25497);
    expect(num(fact(x, /^Interest, one EMI/))).toBe(329776);
  });
  it('equal principal: ₹20,000 + ₹10,000 first, ₹20,167 last, interest P × r × (n + 1) ÷ 2 = ₹3,05,000', () => {
    const share = c.amount / n;
    expect(share + c.amount * r).toBe(30000);
    expect(Math.round(share * (1 + r))).toBe(20167);
    expect(Math.round((c.amount * r * (n + 1)) / 2)).toBe(305000);
    expect(num(fact(x, /^Equal principal, first/))).toBe(30000);
    expect(num(fact(x, /^Equal principal, last/))).toBe(20167);
    expect(num(fact(x, /^Interest, equal principal/))).toBe(305000);
  });
  it('a flat 5.5%: ₹25,500 a month, 10.01% on the balance', () => {
    const flat = (c.amount * (1 + (c.flatPct / 100) * c.years)) / n;
    expect(flat).toBe(25500);
    // The rate on the balance by halving: the monthly rate at which 60 payments of ₹25,500 are worth the loan.
    let lo = 0, hi = 0.05;
    for (let i = 0; i < 200; i++) { const q = (lo + hi) / 2; ((flat * (1 - (1 + q) ** -n)) / q > c.amount ? (lo = q) : (hi = q)); }
    expect(((lo + hi) / 2 * 1200).toFixed(2)).toBe('10.01');
    expect(fact(x, /^Flat rate’s reducing-balance equivalent/)).toBe('10.01%');
  });
});

describe('the cost a sq ft: a 1,000 sq ft house on one floor in Bengaluru, Standard', () => {
  const c = MORE_CASES.sqft, x = g['cost-per-sq-ft'], e = sqftCost(c.city, c.area, c.floors, c.level)!;
  it('the parts add to the total, and the total over the area is the cost a sq ft', () => {
    const sum = e.sections.reduce((t, s) => t + s.amount, 0);
    expect(Math.abs(sum - e.total)).toBeLessThan(1);
    expect(Math.round(e.total)).toBe(3168121);
    expect(Math.round(e.total / c.area)).toBe(3168);
    expect(num(fact(x, /^Cost per sq ft/))).toBe(3168);
    expect(num(fact(x, /^Total cost/))).toBe(3168121);
  });
  it('the house alone, without the kitchen, the decoration, the outside works and the water: ₹2,352 a sq ft', () => {
    const below = new Set(['kitchen', 'decor', 'outside', 'water']);
    const house = e.sections.filter((s) => !below.has(s.id)).reduce((t, s) => t + s.amount, 0);
    expect(Math.round(house / c.area)).toBe(2352);
    expect(num(fact(x, /^The house alone/))).toBe(2352);
    expect(num(fact(x, /^Kitchen, outside works/))).toBe(Math.round(e.total - house));
  });
  it('the city factor is Bengaluru’s band against the six cities’ average: 0.977', () => {
    const mid = (b: [number, number]) => (b[0] + b[1]) / 2;
    const avg = SQFT_CITIES.reduce((t, k) => t + mid(k.cost as [number, number]), 0) / SQFT_CITIES.length;
    const blr = SQFT_CITIES.find((k) => k.id === 'bengaluru')!;
    expect(SQFT_CITIES).toHaveLength(6);
    expect((mid(blr.cost as [number, number]) / avg).toFixed(3)).toBe('0.977');
    expect(e.cityFactor.toFixed(3)).toBe('0.977');
    expect(fact(x, /^Prevailing in Bengaluru/)).toBe('₹1,650–2,180');
  });
  it('the Standard finish is the case’s total, and each finish costs more than the one below', () => {
    const lv = sqftLevels(c.city, c.area, c.floors)!;
    expect(lv[1]).toBe(e.total);
    for (let i = 1; i < lv.length; i++) expect(lv[i]).toBeGreaterThan(lv[i - 1]);
  });
});

/** The loan an EMI repays, by the annuity, rounded down to the ₹1,000. */
const repays = (emi: number, pct: number, n: number) => { const r = pct / 1200; return Math.floor((emi * (1 - (1 + r) ** -n)) / r / 1000) * 1000; };
const emiUp = (P: number, pct: number, n: number) => { const r = pct / 1200; return Math.ceil((P * r) / (1 - (1 + r) ** -n)); };
/** Up to ₹15 lakh a year the household keeps 40% of the income; above, ₹50,000 a month. */
const keep = (income: number) => (income <= 1500000 / 12 ? income * 0.4 : 50000);

describe('eligibility by salary: ₹85,000 gross, ₹12,000 deducted, ₹8,000 EMI running, 32 retiring at 60', () => {
  const c = MORE_CASES.salary, x = g['by-salary'];
  const income = c.gross - c.deductions, room = income - keep(income) - c.running, n = (c.retireAge - c.age) * 12;
  it('income ₹73,000, kept ₹29,200, room ₹35,800, 336 instalments', () => {
    expect([income, keep(income), room, n]).toEqual([73000, 29200, 35800, 336]);
    expect(num(fact(x, /^In-hand income/))).toBe(73000);
    expect(fact(x, /^Tenure/)).toBe('28 years');
  });
  it('the room repays ₹45,82,000, below the flat’s limit of 80% of ₹75 lakh; its EMI ₹35,797', () => {
    const loan = repays(room, c.ratePct, n), cap = c.value * (1 - c.marginPct / 100);
    expect(cap).toBe(6000000);
    expect(Math.min(loan, cap)).toBe(4582000);
    expect(emiUp(4582000, c.ratePct, n)).toBe(35797);
    expect(num(fact(x, /^Maximum loan/))).toBe(4582000);
    expect(num(fact(x, /^EMI$/))).toBe(35797);
    expect(num(fact(x, /limit/))).toBe(6000000);
  });
  it('the share of income on EMIs is (₹35,797 + ₹8,000) ÷ ₹73,000, 60% to a tenth', () => {
    expect(((35797 + c.running) / income * 100).toFixed(1)).toBe('60.0');
    expect(fact(x, /^Share of income/)).toBe('60%');
  });
  it('the salary table: each take-home’s room and the loan it repays', () => {
    const t = x.blocks.find((b) => b.table && /take-home/i.test(b.head))!.table!;
    expect(t.rows).toHaveLength(MORE_CASES.salaries.length);
    MORE_CASES.salaries.forEach((s, i) => {
      const rm = s - keep(s), cells = t.rows[i].cells.map(num);
      expect(cells).toEqual([s, rm, repays(rm, c.ratePct, n)]);
    });
  });
});

describe('loan against property: ₹24 lakh profit, ₹1.5 lakh depreciation, ₹4.2 lakh tax, ₹20,000 EMI running, a ₹1.2 crore shop', () => {
  const c = MORE_CASES.property, x = g['loan-against-property'];
  const income = (c.profit + c.depreciation - c.tax) / 12, room = income - keep(income) - c.running, n = c.years * 12;
  it('income ₹1,77,500 a month, ₹50,000 kept, room ₹1,07,500', () => {
    expect([income, keep(income), room]).toEqual([177500, 50000, 107500]);
    expect(num(fact(x, /^In-hand income/))).toBe(177500);
  });
  it('the income repays ₹1,00,03,000 over 15 years; the property, 60% of ₹1.2 crore, holds it to ₹72 lakh at ₹77,372', () => {
    const loan = repays(room, c.ratePct, n), cap = c.value * (1 - c.marginPct / 100);
    expect(loan).toBe(10003000);
    expect(cap).toBe(7200000);
    expect(emiUp(cap, c.ratePct, n)).toBe(77372);
    expect(num(fact(x, /^Loan the income can repay/))).toBe(10003000);
    expect(num(fact(x, /^Maximum loan/))).toBe(7200000);
    expect(num(fact(x, /^EMI$/))).toBe(77372);
  });
  it('the share on EMIs: (₹77,372 + ₹20,000) ÷ ₹1,77,500 = 54.9%', () => {
    expect(((77372 + c.running) / income * 100).toFixed(1)).toBe('54.9');
    expect(fact(x, /^Share of income/)).toBe('54.9%');
  });
  it('by tenure: the income sets the 5-year loan, the property the 10 and 15-year ones', () => {
    const t = x.blocks.find((b) => b.table && /years/.test(b.head))!.table!;
    MORE_CASES.tenures.forEach((y, i) => {
      const loan = Math.min(repays(room, c.ratePct, y * 12), 7200000);
      expect(t.rows[i].cells.slice(1).map(num)).toEqual([loan, emiUp(loan, c.ratePct, y * 12)]);
    });
    expect(repays(room, c.ratePct, 60)).toBeLessThan(7200000);
    expect(repays(room, c.ratePct, 120)).toBeGreaterThanOrEqual(7200000);
  });
});

describe('CMA data: Om Plastics’ books, the year ahead ₹3.8 crore of sales', () => {
  const b = MORE_CASES.cma.lakh, x = g['what-it-holds'], y = 4;
  const at = (k: string) => b[k][y];
  it('the year’s net profit and the reserves roll forward', () => {
    const np = at('sales') + at('otherIncome') - ['materials', 'otherDirect', 'employees', 'sga', 'depreciation', 'wcInterest', 'tlInterest', 'tax'].reduce((t, k) => t + at(k), 0);
    expect(np.toFixed(1)).toBe('46.1');
    expect((b.reserves[y - 1] + np - at('drawings')).toFixed(1)).toBe(at('reserves').toFixed(1));
  });
  it('the turnover method: 25% of ₹3.8 crore is ₹95 lakh; less the own ₹45.1 lakh, ₹49.9 lakh; ₹5.1 lakh under the ₹55 lakh asked', () => {
    const ca = at('stock') + at('debtors') + at('cash') + at('otherCa'), cl = at('creditors') + at('otherCl') + at('tlDue12') + at('bankWc');
    const own = ca - cl, gap = 0.25 * at('sales'), limit = Math.min(gap - own, gap - 0.05 * at('sales'));
    expect(own.toFixed(1)).toBe('45.1');
    expect(gap).toBe(95);
    expect(limit.toFixed(1)).toBe('49.9');
    expect(num(fact(x, /^Limit by turnover/))).toBe(Math.round(limit * L));
    expect(num(fact(x, /^Short of the requested limit/))).toBe(Math.round((at('bankWc') - limit) * L));
    expect(fact(x, /^Current ratio/)).toBe((ca / cl).toFixed(2));
  });
  it('outside debt to net worth 1.45, and the DSCR 3.81', () => {
    const nw = at('capital') + at('reserves'), outside = at('termLoans') + at('promoterLoans') + at('bankWc') + at('creditors') + at('otherCl');
    expect((outside / nw).toFixed(2)).toBe('1.45');
    expect(fact(x, /^Debt to net worth/)).toBe('1.45');
    const cash = (at('sales') + at('otherIncome') - ['materials', 'otherDirect', 'employees', 'sga', 'depreciation', 'wcInterest', 'tlInterest', 'tax'].reduce((t, k) => t + at(k), 0)) - at('drawings') + at('depreciation') + at('tlInterest');
    const service = at('tlInterest') + b.tlDue12[y - 1];
    expect((cash / service).toFixed(2)).toBe('3.81');
    expect(fact(x, /^DSCR/)).toBe('3.81');
  });
  it('the calculator opens on the year ahead’s figures', () => {
    expect(x.calc).toMatchObject({ kind: 'wc', sales: at('sales') * L, stock: at('stock') * L, debtors: at('debtors') * L, creditors: at('creditors') * L, own: Math.round(45.1 * L) });
  });
});
