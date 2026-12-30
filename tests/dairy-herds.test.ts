/**
 * DAIRY2: the dairy page's five herds (2, 5, 10, 20, 50 buffaloes) worked a second way, apart from the engine: the herd's
 * calendar month by month, the cost of each line, the loan, the EMI in closed form (as Excel's PMT), the interest before
 * the first sale, the margin for working capital, each year's cash, interest, depreciation and tax by the Income-tax Act's
 * new-regime slabs, and the lowest DSCR. Inputs are the starting figures in engine/data/businesses/dairy-farm.json
 * (`start`, illustrative 2026 prices, Rahul 19-12-2026) and the cycle NABARD's dairy model sets (270 days in milk, 150 dry,
 * the second batch six months after the first). Then the 24-month picture, the scheme labels, and the page's words.
 */
import { describe, expect, it } from 'vitest';
import { schemeFit, herdMonths, DAIRY_START } from '../engine/businesses';
import { herdRows, herdTimeline, dairyView, dairyChangeOf, queryOf, type DairyView } from '../site/src/report/dairy-page';
import { inr } from '../engine/util';

const TODAY = new Date(Date.UTC(2026, 10, 1)); // GUIDE_MONTH 2026-11: loan drawn December 2026, sales from April 2027
const rs = (n: number) => `₹${inr(Math.round(n))}`;

// The starting figures, typed from dairy-farm.json `start`.
const P = { animal: 110000, milk: 65, litres: 10, feedMilk: 150, feedDry: 90, rate: 11, margin: 15, years: 5, transport: 3000, shed: 50 * 400, calfShed: 20 * 400,
  cutter: 60000, perCutter: 25, equipment: 2500, vet: 2000, labourMonth: 12000, perWorker: 10, power: 600, insurancePct: 5 };

/** In milk in month m? A batch bought in month `from` calves then: 9 months in milk, 5 dry, and again. */
const milking = (from: number, m: number) => m >= from && (m - from) % 14 < 9;
const dryIn = (from: number, m: number) => m >= from && !milking(from, m);
const batchesOf = (n: number) => (n < 5 ? [{ n, from: 1 }] : [{ n: Math.ceil(n / 2), from: 1 }, { n: n - Math.ceil(n / 2), from: 7 }]);

/** Excel's PMT: the instalment that repays L in n months at a yearly rate. */
const pmt = (L: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (L * r) / (1 - (1 + r) ** -n); };

/** Tax of an individual, new regime (s. 115BAC, Finance Act 2025): nil to ₹4 lakh, then 5% a ₹4 lakh step up to 30% past ₹24
 * lakh; the rebate of s. 87A clears it to ₹12 lakh, with marginal relief just above; cess 4%. */
function slabTax(income: number) {
  if (income <= 1200000) return 0;
  const steps = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] as const;
  let tax = 0, low = 0;
  for (const [top, pct] of steps) { tax += (Math.max(0, Math.min(income, top) - low) * pct) / 100; low = top; }
  return Math.min(tax, income - 1200000) * 1.04;
}

function byHand(n: number) {
  const bs = batchesOf(n);
  const building = (P.shed + P.calfShed) * n, machinery = P.cutter * Math.ceil(n / P.perCutter) + P.equipment * n, other = (P.animal + P.transport) * n;
  const capital = building + machinery + other, loan = capital * (1 - P.margin / 100), emi = pmt(loan, P.rate, P.years * 12);
  // Interest before the first sale: December to March, four months, paid by the owner and put into the assets' cost.
  const idc = loan * (P.rate / 1200) * 4;
  // The years of sales, April 2027 on: month 1 is April 2027.
  const years = Array.from({ length: P.years }, (_, k) => {
    const months = Array.from({ length: 12 }, (_, i) => 12 * k + i + 1);
    const milkDays = bs.reduce((a, b) => a + b.n * 30 * months.filter((m) => milking(b.from, m)).length, 0);
    const dryDays = bs.reduce((a, b) => a + b.n * 30 * months.filter((m) => dryIn(b.from, m)).length, 0);
    const sales = milkDays * P.litres * P.milk, feed = milkDays * P.feedMilk;
    const fixed = dryDays * P.feedDry + P.vet * n + (n / P.perWorker) * P.labourMonth * 12 + P.power * n + (P.insurancePct / 100) * P.animal * n;
    return { sales, feed, fixed, pbdit: sales - feed - fixed };
  });
  // Working capital: 30 days of the first year's sales owed by buyers; 30 days of feed in stock and 30 on credit cancel.
  const margin = (years[0].sales * 30) / 365;
  // The loan's interest each year of instalments, April 2027 to March 2032, on the balance month by month.
  let balance = loan;
  const interest = years.map(() => { let i = 0; for (let m = 0; m < 12; m++) { const x = balance * (P.rate / 1200); i += x; balance -= emi - x; } return i; });
  // Depreciation on written-down value from 2027-28, the interest before sales shared over the assets by cost: buildings 10%, the rest 15%.
  const up = 1 + idc / capital;
  const dep = years.map((_, k) => building * up * 0.9 ** k * 0.1 + (machinery + other) * up * 0.85 ** k * 0.15);
  const dscr = years.map((y, k) => (y.pbdit - slabTax(y.pbdit - interest[k] - dep[k])) / (12 * emi));
  return { capital, loan, emi, cost: capital + idc + margin, years, dscr, lowest: Math.min(...dscr) };
}

describe('the five herds, by hand', () => {
  const rows = herdRows(TODAY);

  it('costs each line by the buffalo, lends 85% of it and repays by a PMT instalment over 60 months', () => {
    // 10 buffaloes: 11,00,000 + 30,000 + 2,00,000 + 80,000 + 60,000 + 25,000 = 14,95,000; 85% of it is 12,70,750;
    // PMT(11%/12, 60, 12,70,750) = 27,629.18.
    expect(byHand(10).capital).toBe(1495000);
    expect(byHand(10).loan).toBe(1270750);
    expect(byHand(10).emi).toBeCloseTo(27629.18, 2);
    rows.forEach((r) => {
      const h = byHand(r.herd);
      expect(r.loan).toBe(rs(h.loan));
      expect(r.emi).toBe(rs(h.emi));
    });
  });

  it('adds the interest before the first sale and the margin for working capital to the project cost', () => {
    // 10 buffaloes: 14,95,000 + 12,70,750 × 11% ÷ 12 × 4 (46,594.17) + 14,62,500 × 30 ÷ 365 (1,20,205.48) = 16,61,799.65,
    // printed in whole rupees with its parts adding up.
    expect(byHand(10).cost).toBeCloseTo(1661799.65, 2);
    rows.forEach((r) => {
      const printed = Number(r.cost.replace(/[₹,]/g, ''));
      expect(Math.abs(printed - byHand(r.herd).cost)).toBeLessThanOrEqual(1);
    });
  });

  it('counts the milk, the feed and the costs of each year from the calendar', () => {
    // 10 buffaloes, 2027-28: batch 1 in milk 9 months, batch 2 (bought in month 7) 6 months: 15 × 5 × 30 = 2,250 buffalo-days,
    // 22,500 litres at ₹65 = 14,62,500; feed 2,250 × 150 = 3,37,500. Dry: batch 1, 3 months: 450 days × 90 = 40,500, with
    // vet 20,000, one worker 1,44,000, power 6,000 and insurance 55,000: 2,65,500.
    const y = byHand(10).years[0];
    expect([y.sales, y.feed, y.fixed]).toEqual([1462500, 337500, 265500]);
  });

  it('finds the same lowest DSCR, tax and all, for every herd', () => {
    // 10 buffaloes, 2030-31 (months 37 to 48): 13,65,000 − 3,15,000 − 3,60,000 = 6,90,000 ÷ (12 × 27,629.18) = 2.08, no tax.
    // 50 buffaloes pay tax: in 2030-31 a taxable 25,34,172 costs 3,40,251.6 + cess = 3,53,861.7.
    expect(byHand(10).lowest.toFixed(2)).toBe('2.08');
    rows.forEach((r) => expect(r.lowest).toBe(byHand(r.herd).lowest.toFixed(2)));
    expect(rows.map((r) => r.lowest)).toEqual(['1.79', '2.00', '2.08', '2.12', '1.91']);
    // A larger herd never covers its loan worse than 2 buffaloes, now that a small herd pays its helper (UX-69.3).
    expect(rows.slice(1).every((r) => Number(r.lowest) >= Number(rows[0].lowest))).toBe(true);
  });

  it('labels each herd with the schemes its cost, loan and jobs fit', () => {
    // PMEGP para 9: the sheds and machinery over the full-time jobs may not pass ₹3,00,000 a worker. 2 buffaloes: sheds
    // 2 × 28,000 = 56,000 and machinery 60,000 + 5,000 = 65,000, so 1,21,000, need one job; the herd hires none full-time.
    // 20 buffaloes: 5,60,000 + 60,000 + 50,000 = 6,70,000 need 3 jobs; it hires 2.
    expect(rows.map((r) => r.fit)).toEqual([
      'Mudra Kishor; PMEGP needs at least 1 full-time job', 'Mudra Tarun; PMEGP needs at least 1 full-time job', 'Mudra Tarun Plus (after a repaid Tarun loan); PMEGP needs at least 2 full-time jobs',
      'A bank’s agri term loan; PMEGP needs at least 3 full-time jobs', 'A bank’s agri term loan',
    ]);
    // The edges: a loan of exactly ₹20 lakh is still Mudra's; ₹6,00,000 of fixed capital needs exactly 2 jobs, ₹6,00,001
    // needs 3; a cost past ₹50 lakh leaves PMEGP whatever the jobs.
    expect(schemeFit({ projectCost: 2500000, loan: 2000000, fixedCapital: 600000, jobs: 2 }).text).toBe('PMEGP, or Mudra Tarun Plus (after a repaid Tarun loan)');
    expect(schemeFit({ projectCost: 2500000, loan: 900000, fixedCapital: 600001, jobs: 2 })).toMatchObject({ pmegp: false, jobsNeeded: 3, text: 'Mudra Tarun; PMEGP needs at least 3 full-time jobs' });
    expect(schemeFit({ projectCost: 5000001, loan: 2000001, fixedCapital: 0, jobs: 9 })).toMatchObject({ pmegp: false, bank: true, text: 'A bank’s agri term loan' });
  });
});

describe('the herd’s 24 months', () => {
  it('stagger: no month without milk once both batches are bought, 50 or 100 litres a day', () => {
    const t = herdTimeline(10, 10, 'staggered');
    expect(t.batches.map((b) => b.runs.map((r) => [r.state, r.from, r.to]))).toEqual([
      [['milk', 1, 9], ['dry', 10, 14], ['milk', 15, 23], ['dry', 24, 24]],
      [['none', 1, 6], ['milk', 7, 15], ['dry', 16, 20], ['milk', 21, 24]],
    ]);
    expect(t.litres).toEqual([50, 50, 50, 50, 50, 50, 100, 100, 100, 50, 50, 50, 50, 50, 100, 50, 50, 50, 50, 50, 100, 100, 100, 50]);
    expect([t.low, t.high, t.dryAfterBought, t.staggered]).toEqual([50, 100, 0, true]);
  });

  it('together: both batches dry in months 10 to 14 and 24, no milk while the EMI is due', () => {
    const t = herdTimeline(10, 10, 'together');
    expect(t.dryMonths).toEqual([10, 11, 12, 13, 14, 24]);
    expect(t.litres.slice(0, 9).every((l) => l === 100)).toBe(true);
  });

  it('a herd of 2 is one batch, bought together; 5 is 3 then 2', () => {
    expect(herdMonths(2, 10, 24).batches).toEqual([{ animals: 2, from: 1 }]);
    expect(herdMonths(5, 10, 24).batches).toEqual([{ animals: 3, from: 1 }, { animals: 2, from: 7 }]);
    expect(herdTimeline(2, 10, 'staggered').dryMonths).toEqual([10, 11, 12, 13, 14, 24]);
  });
});

describe('the page’s address', () => {
  it('writes only the changed figures and reads back only names, herds and figures in range', () => {
    expect(queryOf(DAIRY_START)).toBe('');
    expect(queryOf({ ...DAIRY_START, herd: 20, milkPrice: 70 })).toBe('herd=20&milkPrice=70');
    expect(dairyChangeOf('?herd=20&milkPrice=70&litresDay=99&herd2=5&ratePct=x')).toEqual({ herd: 20, milkPrice: 70 });
    expect(dairyChangeOf('?herd=7')).toEqual({});
  });

  it('says the batches under the herd and the EMI beside the loan', () => {
    const v = dairyView({ ...DAIRY_START }, TODAY) as DairyView;
    expect(v.under.herd).toBe('1 worker; the buffaloes are bought in two batches: 5 first, then 5 in month 7');
    expect(v.emi).toBe('₹27,629');
  });
});
