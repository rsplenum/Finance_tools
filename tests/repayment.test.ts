/**
 * The holiday and the repayment, compared (engine/repayment.ts, OR5, D-UX-198) on fictional case G: case F's business
 * (tests/fix.test.ts) with a term loan of ₹2,50,00,000 at 9.3%, drawn in April 2027, a 6 months' holiday and 36 monthly
 * instalments, its fixed costs model-worked so that the ways part. Its last year, 2030-31, holds the last 6 of the 36
 * instalments, a part year: a benchmark for the average is met only when it is met without that year too (D-POL-25), so
 * the ways now part on the average without 2030-31 (at ₹3.30 crore of fixed costs, where they parted on the lowest year
 * before, every way misses it).
 *
 * ₹40,00,000 of the promoters' cash is kept in the business at the start (OR11d): it adds to the cash and the net worth,
 * never to the project or its DSCR (tests/work.test.ts). Without it the current ratio would decide every way (CONV2,
 * D-POL-74): a 36-month loan of ₹2.5 crore puts the next year's principal, 83 to 91 lakh, among the current liabilities.
 * By hand, equal principal's 2028-29 at ₹3.22 crore: the limit 53,00,000 × 70/60 = 61,83,333.33, creditors 30 days of
 * the variable costs, 60% × 10,000 × 1,500 × 70% × 12 × 30 ÷ 365 = 62,13,698.63, the year's principal 2,50,00,000 × 12 ÷ 36
 * = 83,33,333.33: 2,07,30,365.30 of current liabilities, which the cash kept lifts from 1.0386 to 1.2316 (benchmark 1.10).
 *
 * By hand, as the second computation (scratchpad caseg.py, Python, month by month in 40-digit decimals): EMI by the annuity
 * formula, equal principal at 2,50,00,000 ÷ 36, stepped by bisection on the last balance with the instalment rising 10% a
 * year (three years: under the twice-the-first cap, and the first instalment above the first month's interest). The holiday
 * pays 2,50,00,000 × 0.775% × 6 = 11,62,500 of interest; equal principal then pays P·i·(n + 1) ÷ 2 = 35,84,375.
 *   Interest over the loan:      equal principal 47,46,875.00; EMI 49,08,086.34; stepped 50,77,669.53.
 *   First and last instalments:  8,88,194.44 and 6,99,826.39; 7,98,488.51 each; 7,27,975.06 and 8,80,849.83.
 *   Debt service in 2028-29 (instalments 7 to 18): 99,15,625.00; 95,81,862.11; 91,72,485.80.
 * Without 2030-31 (D-POL-25), by hand: the holiday's interest after the first month (April's is in the cost of the
 * building and machinery, D-POL-47), 5 × 1,93,750 = 9,68,750, and the first 30 instalments. Equal principal:
 * 30 × 6,94,444.44 = 2,08,33,333.33 of principal; interest 0.775% × (30 × 2,50,00,000 − 6,94,444.44 × (0 + 1 + … + 29
 * = 435)) = 0.775% × 44,79,16,666.67 = 34,71,354.17; in all 2,52,73,437.50 (2027-28 62,17,187.50, 2028-29 99,15,625,
 * 2029-30 91,40,625). EMI: 30 × 7,98,488.51 + 9,68,750 = 2,49,23,405.30.
 *
 * The cash available, by hand too (`byHand` below, first principles, never the engine; SIM1p, D-POL-47). Sales start month
 * May 2027 (one month after the loan), so 2027-28 has 11 months. Each year: sales 10,000 × ₹1,500 × use (60%, 70%, 80%,
 * 80%) × its months; PBDIT 40% of them less the fixed costs × 1.05^k × months/12; working-capital interest 53,00,000 ×
 * 9.3% × months/12, the limit moving with the use as the gap it funds does (CONV3, D-POL-72: × 70/60, then × 80/60). April's interest, 1,93,750, goes into the assets by cost: building 50,00,000 + 32,291.67, machinery
 * 2,50,00,000 + 1,61,458.33. The books charge 10% and 15% of them for 11 months in 2027-28 (39,20,993.92), then on their
 * own written-down value; the tax charges the full rate in 2027-28 (1 May 2027 to 1 April 2028 is 336 days, over 180):
 * 42,77,447.92. The profit the tax sees is PBDIT − tax depreciation − term-loan interest − working-capital interest, taxed
 * at the proprietor's slabs (0, 5, 10, 15, 20, 25, 30% from 0, 4, 8, 12, 16, 20, 24 lakh; the rebate does not arise, each
 * year is above 12 lakh), the surcharge (10% above 50 lakh, 15% above 1 crore, held by marginal relief to the tax at the
 * step plus the income above it) and 4% cess. Cash available = PAT + depreciation + term-loan interest = PBDIT −
 * working-capital interest − tax. At ₹3.22 crore of fixed costs, equal principal: 2027-28 PBDIT 3,96,00,000 −
 * 2,95,16,666.67 = 1,00,83,333.33; term-loan interest 9,68,750 + 0.775% × (6 × 2,50,00,000 − 6,94,444.44 × 15) =
 * 20,50,520.83; taxable 1,00,83,333.33 − 42,77,447.92 − 20,50,520.83 − 4,51,825 = 33,03,539.58; tax by the slabs
 * 20,000 + 40,000 + 60,000 + 80,000 + 1,00,000 + 30% × 9,03,539.58 = 5,71,061.87, with cess 5,93,904.35; cash available 1,00,83,333.33 − 4,51,825 − 5,93,904.35 = 90,37,603.98. Then 1,26,52,396.19 and 1,56,65,433.55 (the limit's
 * rise, 82,150 and 1,64,300 more interest, less its tax): in all 3,73,55,433.72 over 2,52,73,437.50 = 1.4781. EMI:
 * 90,40,629.65 + 1,26,76,131.51 + 1,56,90,932.81 = 3,74,07,693.96 over 2,49,23,405.30 = 1.5009 (1.4843 and 1.5072 with the
 * limit held as asked; at ₹3.20 crore equal principal's 1.4940 now misses, so ₹3.18 crore, 1.5099, shows it meeting).
 */
import { describe, it, expect } from 'vitest';
import { F } from './fix.test';
import { withEmis } from '../engine/loan';
import { compareRepayments, periodOf } from '../engine/repayment';
import type { ReportInput } from '../engine/report';

/** `emis` instalments after the moratorium (36 unless said), so the total tenure is the two together (PR-02). */
const G = (fixedCosts: number, loan: Partial<ReportInput['loan']> = {}, emis = 36): ReportInput =>
  withEmis({ ...F, fixedCosts, cashAtStart: 4000000, loan: { ...F.loan, disbursed: '2027-04', amount: 25000000, moratoriumMonths: 6, ...loan } }, emis);
const BY_HAND = {
  'equal-principal': { interest: 4746875.0, first: 888194.44, last: 699826.39, service: 9915625.0 },
  emi: { interest: 4908086.34, first: 798488.51, last: 798488.51, service: 9581862.11 },
  stepped: { interest: 5077669.53, first: 727975.06, last: 880849.83, service: 9172485.8 },
};
/** Debt service in the years before 2030-31, the last part year, by hand (above). */
const BEFORE_LAST = { 'equal-principal': 25273437.5, emi: 24923405.3 };
type Way = 'equal-principal' | 'emi' | 'stepped';
/** The proprietor's tax, by hand from the slabs, surcharge and cess (above); the rebate does not arise here. */
const proprietorTax = (income: number) => {
  const slabs: [number, number][] = [[0, 0], [400000, 0.05], [800000, 0.1], [1200000, 0.15], [1600000, 0.2], [2000000, 0.25], [2400000, 0.3]];
  const slab = (x: number) => slabs.reduce((t, [from, r], j) => t + Math.max(0, Math.min(x, slabs[j + 1]?.[0] ?? Infinity) - from) * r, 0);
  const steps: [number, number][] = [[20000000, 0.25], [10000000, 0.15], [5000000, 0.1]], step = steps.find(([from]) => income > from);
  if (!step) return slab(income) * 1.04;
  const below = steps.find(([from]) => from < step[0])?.[1] ?? 0;
  return Math.min(slab(income) * (1 + step[1]), slab(step[0]) * (1 + below) + (income - step[0])) * 1.04;
};
/**
 * Case G worked year by year from first principles (above), never through the engine: 2027-28 to 2030-31, each year's cash
 * available, debt service, and the net block and loan left at its end. The instalments: EMI by the annuity formula;
 * stepped, rising 10% each 12, from P = a × Σ 1.1^⌊j/12⌋ ÷ (1 + i)^(j+1) (the same first instalment as the bisection above);
 * equal principal at P ÷ 36. Instalment 1 falls in October 2027.
 */
const byHand = (fixedCosts: number, way: Way) => {
  const P = 25000000, i = 0.093 / 12, n = 36, step = (j: number) => 1.1 ** Math.floor(j / 12);
  const a = way === 'emi' ? (P * i) / (1 - (1 + i) ** -n) : P / Array.from({ length: n }, (_, j) => step(j) / (1 + i) ** (j + 1)).reduce((t, x) => t + x, 0);
  const fyOf = (j: number) => (j < 6 ? 0 : 1 + Math.floor((j - 6) / 12));
  const interest = [5 * P * i, 0, 0, 0], principal = [0, 0, 0, 0], left = [0, 0, 0, 0];
  let owed = P;
  for (let j = 0; j < n; j++) {
    const due = owed * i, repaid = way === 'equal-principal' ? P / n : (way === 'emi' ? a : a * step(j)) - due;
    interest[fyOf(j)] += due; principal[fyOf(j)] += repaid; owed -= repaid; left[fyOf(j)] = owed;
  }
  // Each head's cost with its share of April's interest (P × i), written down apart in the books and for the tax.
  const heads = [[5000000, 0.1], [25000000, 0.15]].map(([cost, rate]) => ({ rate, books: cost + (P * i * cost) / 30000000, tax: cost + (P * i * cost) / 30000000 }));
  const months = [11, 12, 12, 12], use = [0.6, 0.7, 0.8, 0.8];
  return months.map((m, k) => {
    // CONV3 (D-POL-72): the limit moves with the use, as the gap it funds does: × 70/60, then × 80/60.
    const pbdit = 0.4 * 10000 * 1500 * use[k] * m - (fixedCosts * 1.05 ** k * m) / 12, wc = (5300000 * (use[k] / 0.6) * 0.093 * m) / 12;
    let taxDep = 0;
    for (const h of heads) {
      h.books -= h.books * h.rate * (k === 0 ? m / 12 : 1);
      taxDep += h.tax * h.rate; h.tax -= h.tax * h.rate;
    }
    const tax = proprietorTax(pbdit - taxDep - interest[k] - wc);
    return { available: pbdit - wc - tax, service: interest[k] + principal[k], netBlock: heads.reduce((t, h) => t + h.books, 0), left: left[k] };
  });
};
/** The average without 2030-31, worked wholly by hand. */
const withoutAllByHand = (fixedCosts: number, way: Way) => {
  const y = byHand(fixedCosts, way).slice(0, 3);
  return y.reduce((t, q) => t + q.available, 0) / y.reduce((t, q) => t + q.service, 0);
};
/** The average without 2030-31, a second way: the engine's cash available in the years before it over the hand-worked service. */
const withoutByHand = (k: ReturnType<typeof compareRepayments> & {}, style: 'equal-principal' | 'emi') => {
  const r = k.ways.find((w) => w.style === style)!.report, before = r.years.filter((y) => y.counted && y.fy < '2030-31');
  return before.reduce((t, y) => t + y.available, 0) / BEFORE_LAST[style];
};

describe('the repayment compared (OR5)', () => {
  it('works each way on the same loan: the interest, the instalments and the lowest year match the hand figures', () => {
    const w = compareRepayments(G(33000000))!;
    expect(w.ways.map((k) => k.style)).toEqual(['equal-principal', 'emi', 'stepped']);
    for (const k of w.ways) {
      const h = BY_HAND[k.style], y = k.report.years.find((q) => q.fy === '2028-29')!;
      expect(k.interest).toBeCloseTo(h.interest, 2);
      expect(k.first).toBeCloseTo(h.first, 2);
      expect(k.last).toBeCloseTo(h.last, 2);
      expect(y.service).toBeCloseTo(h.service, 2);
      // 2028-29, the first full year of instalments, is the lowest: its cash available over the hand-worked service.
      expect(k.lowest).toEqual({ dscr: expect.any(Number), fy: '2028-29' });
      expect(k.lowest!.dscr).toBeCloseTo(y.available / h.service, 8);
    }
    expect(w.ways.find((k) => k.style === 'stepped')!.step).toBe(0.1);
  });

  it('proposes the cheapest that misses nothing: equal principal misses the average without 2030-31, so EMI', () => {
    const w = compareRepayments(G(32200000))!, [ep, emi, st] = w.ways;
    // Each average with 2030-31 is well above 1.50; without it (D-POL-25) equal principal falls short and EMI meets.
    expect(ep.average!).toBeGreaterThan(1.5);
    expect(ep.report.without).toMatchObject({ fy: '2030-31' });
    expect(ep.report.without!.average).toBeCloseTo(withoutByHand(w, 'equal-principal'), 6);
    // Wholly by hand (above): 3,73,55,433.72 over 2,52,73,437.50 = 1.4781; EMI 3,74,07,693.96 over 2,49,23,405.30 = 1.5009.
    expect(ep.report.without!.average).toBeCloseTo(withoutAllByHand(32200000, 'equal-principal'), 10);
    expect(ep.report.without!.average.toFixed(4)).toBe('1.4781');
    expect(ep.misses).toEqual(['dscrAverage']);
    // The current ratio meets with the cash kept (above): 2028-29's current liabilities by hand, the cash adding 40 lakh.
    const y1 = ep.report.years.find((q) => q.fy === '2028-29')!, cl = 5300000 * (70 / 60) + (0.6 * 10000 * 1500 * 0.7 * 12 * 30) / 365 + 25000000 / 3;
    expect(cl.toFixed(2)).toBe('20730365.30');
    expect(y1.wcLoan + y1.creditors + y1.due12).toBeCloseTo(cl, 2);
    expect([((y1.currentAssets + y1.cash - 4000000) / cl).toFixed(4), ((y1.currentAssets + y1.cash) / cl).toFixed(4)]).toEqual(['1.0386', '1.2316']);
    expect(emi.report.without!.average).toBeCloseTo(withoutByHand(w, 'emi'), 6);
    expect(emi.report.without!.average).toBeCloseTo(withoutAllByHand(32200000, 'emi'), 10);
    expect(emi.report.without!.average.toFixed(4)).toBe('1.5009');
    expect(emi.misses).toEqual([]);
    // The hand function's service before 2030-31 is the hand-worked one above.
    for (const way of ['equal-principal', 'emi'] as const)
      expect(byHand(32200000, way).slice(0, 3).reduce((t, q) => t + q.service, 0)).toBeCloseTo(BEFORE_LAST[way], 1);
    // Stepped leaves the most of the loan outstanding: 2,17,31,900.47 after its first 6 instalments (by hand). It missed the
    // fixed-asset cover until the April interest went into the plant (D-POL-47) and the books charged 2027-28's 11 months
    // alone: the net block at March 2028 is 3,01,93,750 − 39,20,993.92 = 2,62,72,756.08, which covers it 1.2089 times, over
    // 1.20. So stepped misses nothing now either, and EMI, less interest than stepped, is still the one proposed.
    const cover = byHand(32200000, 'stepped')[0];
    expect(st.report.years[0].facr!).toBeCloseTo(cover.netBlock / cover.left, 8);
    expect((cover.netBlock / cover.left).toFixed(4)).toBe('1.2089');
    expect(st.misses).toEqual([]);
    expect(emi.interest).toBeLessThan(st.interest);
    expect(w.proposed?.style).toBe('emi');
    expect(w.now.style).toBe('emi');
  });

  it('proposes equal principal when it meets, stepped when only it meets, and none when every way misses', () => {
    expect(compareRepayments(G(31800000))!.proposed?.style).toBe('equal-principal');
    // The fixed-asset cover the user set at 1.00 (BEN1): only the stepped way's average without 2030-31 clears 1.50. (Its
    // cover of 1.2089 in 2027-28, above, now meets the 1.20 too: the cover set by the user no longer decides it.)
    const st = compareRepayments(G(32400000), { facr: 1 })!;
    expect(st.ways.map((k) => k.misses)).toEqual([['dscrAverage'], ['dscrAverage'], []]);
    for (const k of st.ways) expect(k.report.without!.average).toBeCloseTo(withoutAllByHand(32400000, k.style), 10);
    expect(st.ways.map((k) => k.report.without!.average.toFixed(4))).toEqual(['1.4621', '1.4848', '1.5066']);
    expect(st.proposed?.style).toBe('stepped');
    expect(compareRepayments(G(34000000))!.proposed).toBeUndefined();
    // At ₹3.30 crore every way misses the average without 2030-31; equal principal the lowest year too. The month of
    // interest before the first sales (April 2027: 2,50,00,000 × 0.775% = 1,93,750) is now in the cost of the building and
    // machinery (D-POL-47), claimed through their depreciation. 2028-29 by hand: PBDIT 40% × 12,60,00,000 − 3,30,00,000 ×
    // 1.05 = 1,57,50,000; tax depreciation 10% × 50,32,291.67 × 0.9 + 15% × 2,51,61,458.33 × 0.85 = 4,52,906.25 +
    // 32,08,085.94 = 36,60,992.19; term-loan interest 0.775% × (12 × 2,50,00,000 − 6,94,444.44 × (6 + … + 17 = 138)) =
    // 15,82,291.67; working-capital interest on the limit grown to 70/60 of 53,00,000 (CONV3), 5,75,050. The tax sees
    // 99,31,666.15, under ₹1 crore: the slabs 3,00,000 + 30% × 75,31,666.15 = 25,59,499.85, the 10% surcharge 28,15,449.83,
    // with cess 29,28,067.82. Cash available 1,57,50,000 − 5,75,050 − 29,28,067.82 = 1,22,46,882.18, over the hand-worked
    // 99,15,625 = 1.2351 (1.2396 with the limit held as asked). Stepped no longer misses the fixed-asset cover (1.2089, above).
    const all = compareRepayments(G(33000000))!, ep = all.ways[0];
    expect(12246882.18 / BY_HAND['equal-principal'].service).toBeCloseTo(ep.lowest!.dscr, 8);
    expect(byHand(33000000, 'equal-principal')[1].available).toBeCloseTo(12246882.18, 2);
    expect(ep.lowest!.dscr.toFixed(4)).toBe('1.2351');
    expect(ep.report.without!.average).toBeCloseTo(withoutByHand(all, 'equal-principal'), 6);
    expect(ep.report.without!.average).toBeCloseTo(withoutAllByHand(33000000, 'equal-principal'), 10);
    expect(all.ways.map((k) => k.misses)).toEqual([['dscrAverage', 'dscrLowest'], ['dscrAverage'], ['dscrAverage']]);
    expect(all.proposed).toBeUndefined();
  });

  it('has one way for quarterly instalments (EMI and stepped are monthly only), and no stepped one for a year of them', () => {
    const q = compareRepayments(G(32000000, { frequency: 'quarterly', style: 'equal-principal' }, 12))!;
    expect(q.noStep).toBe('quarterly');
    expect(q.ways.map((k) => k.style)).toEqual(['equal-principal']);
    expect(q.now.style).toBe('equal-principal');
    const short = compareRepayments(G(32000000, {}, 12))!;
    expect(short.noStep).toBe('short');
    expect(short.ways.map((k) => k.style)).toEqual(['equal-principal', 'emi']);
  });
});

describe('the loan period read back (D-UX-174)', () => {
  it('adds the moratorium to the repayment and checks the whole against 180 months', () => {
    expect(periodOf(G(0))).toEqual({ holiday: 6, repayment: 36, months: 42, inAll: { years: 3, months: 6 },
      limits: [{ on: 'whole', most: 180, months: 42, within: true, by: 'msme' }] });
    const long = periodOf(G(0, { moratoriumMonths: 12 }, 172))!;
    expect([long.months, long.inAll, long.limits[0].within]).toEqual([184, { years: 15, months: 4 }, false]);
    expect(periodOf(G(0, { moratoriumMonths: undefined }))).toBeUndefined();
  });

  it('under PMEGP, checks the repayment after the moratorium against 3 to 7 years (guideline 8-4)', () => {
    const pm = (emis: number, loan: Partial<ReportInput['loan']> = {}) => periodOf({ ...G(0, loan, emis), scheme: { id: 'pmegp', category: 'general', area: 'urban', activity: 'manufacturing' } })!.limits[0];
    expect(pm(84)).toEqual({ on: 'repayment', least: 36, most: 84, months: 84, within: true, by: 'pmegp' });
    expect(pm(24).within).toBe(false);
    expect(pm(85).within).toBe(false);
    expect(pm(28, { frequency: 'quarterly' })).toMatchObject({ months: 84, within: true });
  });
});
