/**
 * SEO row 13: the poultry page's five flocks (1,000 to 20,000 birds), layers and broilers, worked a second way, apart from the
 * engine: the farm month by month (which shed holds what, the eggs or kilos sold, the feed, the next flock's raising, the
 * spent hens), the cost of each line, the loan, the EMI in closed form (as Excel's PMT), the interest before the first sale,
 * the margin for working capital, each year's cash, interest, depreciation and tax by the new-regime slabs, and the lowest
 * DSCR. Inputs are the starting figures typed from engine/data/businesses/poultry-farm.json (`start`, illustrative 2026,
 * model-worked for Rahul to confirm). Then the 24-month picture, the page's address and the page's contract.
 */
import { describe, expect, it } from 'vitest';
import { flockRows, flockTimeline, poultryView, poultryChangeOf, queryOf, switchKind, POULTRY_START, type PoultryView } from '../site/src/report/poultry-page';
import { poultryStart, workersOf } from '../engine/poultry';
import { industryProblems } from '../engine/industries';
import { POULTRY_FARM } from '../engine/data/industries/poultry-farm';
import { inr } from '../engine/util';

const TODAY = new Date(Date.UTC(2026, 10, 1)); // GUIDE_MONTH 2026-11: loan drawn December 2026, sales from April 2027
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const SIZES = [1000, 2000, 5000, 10000, 20000];

// The starting figures, typed from poultry-farm.json `start`.
const LOAN = { rate: 11, margin: 15, years: 5, labourMonth: 12000 };
const LAYER = { egg: 6, grams: 110, mort: 8, chick: 40, feed: 28, layRate: 0.8, rearFeedKg: 7.5, rearCare: 25, spent: 100,
  house: 0.6 * 400, grower: 0.75 * 300, cage: 180, equipment: 40, perWorker: 2500, power: 10 };
const BROILER = { price: 105, fcr: 1.7, mort: 5, chick: 38, feed: 40, kg: 2.2, care: 12, shed: 1 * 350, equipment: 60, perWorker: 5000, power: 8 };

const pmt = (L: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (L * r) / (1 - (1 + r) ** -n); };
/** Tax of an individual, new regime (s. 115BAC as amended by the Finance Act 2025): nil to ₹4 lakh, then 5% a ₹4 lakh step up
 * to 30% past ₹24 lakh; the rebate of s. 87A clears it to ₹12 lakh, with marginal relief just above; cess 4%. */
function slabTax(income: number) {
  if (income <= 1200000) return 0;
  const steps = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] as const;
  let tax = 0, low = 0;
  for (const [top, pct] of steps) { tax += (Math.max(0, Math.min(income, top) - low) * pct) / 100; low = top; }
  return Math.min(tax, income - 1200000) * 1.04;
}

/** A year of a layer farm, months `from` to `from + 11` from the first chick (month 1). A flock lays 12 months from month 6,
 * every 13 months, its house cleaned in the 13th; the next flock is raised in the grower shed in the 5 months before. */
function layerYear(n: number, from: number) {
  const hens = n * (1 - LAYER.mort / 200), sold = n * (1 - LAYER.mort / 100);
  let sales = 0, feed = 0, rearing = 0, spent = 0;
  for (let m = from; m < from + 12; m++) {
    const into = (m - 6) % 13;
    if (into < 12) { sales += hens * 30 * LAYER.layRate * LAYER.egg; feed += ((hens * 30 * LAYER.grams) / 1000) * LAYER.feed; }
    else spent += sold * LAYER.spent;
    const raising = (m - 1) % 13;
    if (raising < 5) rearing += (raising === 0 ? n * (LAYER.chick + LAYER.rearCare) : 0) + (n * LAYER.rearFeedKg * LAYER.feed) / 5;
  }
  const fixed = rearing - spent + Math.floor(n / LAYER.perWorker) * LOAN.labourMonth * 12 + LAYER.power * n;
  return { sales, variable: feed, fixed };
}
/** A year of a broiler farm: a batch placed in each odd month is sold in the next, so six batches a year, every year. */
function broilerYear(n: number) {
  const kg = n * (1 - BROILER.mort / 100) * BROILER.kg, batchCost = n * (BROILER.chick + BROILER.care) + kg * BROILER.fcr * BROILER.feed;
  return { sales: 6 * kg * BROILER.price, variable: 6 * batchCost, fixed: Math.floor(n / BROILER.perWorker) * LOAN.labourMonth * 12 + BROILER.power * n };
}

function byHand(kind: 'layer' | 'broiler', n: number) {
  const building = kind === 'layer' ? n * (LAYER.house + LAYER.grower) : n * BROILER.shed;
  const machinery = kind === 'layer' ? n * (LAYER.cage + LAYER.equipment) : n * BROILER.equipment;
  const other = kind === 'layer' ? n * (LAYER.chick + LAYER.rearCare + LAYER.rearFeedKg * LAYER.feed) : 0;
  const capital = building + machinery + other, loan = capital * (1 - LOAN.margin / 100), emi = pmt(loan, LOAN.rate, LOAN.years * 12);
  // Interest before the first sale: December to March, four months, paid by the owner and put into the assets' cost.
  const idc = loan * (LOAN.rate / 1200) * 4;
  // The years of sales from the first sale: a layer's sixth month, a broiler's second.
  const years = Array.from({ length: LOAN.years }, (_, k) => {
    const y = kind === 'layer' ? layerYear(n, 6 + 12 * k) : broilerYear(n);
    return { ...y, pbdit: y.sales - y.variable - y.fixed };
  });
  const margin = (years[0].sales * 30) / 365;
  let balance = loan;
  const interest = years.map(() => { let i = 0; for (let m = 0; m < 12; m++) { const x = balance * (LOAN.rate / 1200); i += x; balance -= emi - x; } return i; });
  // Depreciation on written-down value, the interest before sales shared over the assets by cost: buildings 10%, the rest 15%.
  const up = 1 + idc / capital;
  const dep = years.map((_, k) => building * up * 0.9 ** k * 0.1 + (machinery + other) * up * 0.85 ** k * 0.15);
  const dscr = years.map((y, k) => (y.pbdit - slabTax(y.pbdit - interest[k] - dep[k])) / (12 * emi));
  return { capital, loan, emi, cost: capital + idc + margin, years, dscr, lowest: Math.min(...dscr) };
}

describe('the five flocks, by hand', () => {
  for (const kind of ['layer', 'broiler'] as const) {
    const rows = flockRows(TODAY, kind);
    it(`${kind}s: the lines by the bird, 85% lent, a PMT instalment over 60 months, and the project cost`, () => {
      expect(rows.map((r) => r.birds)).toEqual(SIZES);
      rows.forEach((r) => {
        const h = byHand(kind, r.birds);
        expect(r.loan).toBe(rs(h.loan));
        expect(r.emi).toBe(rs(h.emi));
        expect(Math.abs(Number(r.cost.replace(/[₹,]/g, '')) - h.cost)).toBeLessThanOrEqual(1);
      });
    });
    it(`${kind}s: the same lowest DSCR, tax and all, for every flock`, () => {
      rows.forEach((r) => expect([r.birds, r.lowest]).toEqual([r.birds, byHand(kind, r.birds).lowest.toFixed(2)]));
    });
  }

  it('5,000 layers, worked through', () => {
    // Laying house 5,000 × 0.6 sq ft × ₹400 = 12,00,000; grower shed 5,000 × 0.75 × ₹300 = 11,25,000; cages 5,000 × ₹180 =
    // 9,00,000; feeders 5,000 × ₹40 = 2,00,000; the first flock 5,000 × (₹40 + ₹25 + 7.5 kg × ₹28) = 13,75,000: 48,00,000.
    // 85% of it is 40,80,000; PMT(11%/12, 60, 40,80,000) = 88,709.
    const h = byHand('layer', 5000);
    expect([h.capital, h.loan, Math.round(h.emi)]).toEqual([4800000, 4080000, 88709]);
    // Year 1 (months 6 to 17): 12 laying months of 4,800 hens on average: 4,800 × 30 × 80% × ₹6 × 12 = 82,94,400 of eggs;
    // feed 4,800 × 30 × 110 g × ₹28 × 12 = 53,22,240; the next flock raised in months 14 to 17 (four of its five months).
    expect([h.years[0].sales, h.years[0].variable]).toEqual([8294400, 5322240]);
  });

  it('opens on layers because broilers at the starting figures miss the average DSCR: the same cash every year', () => {
    const b = byHand('broiler', 5000);
    expect(new Set(b.dscr.map((d) => d.toFixed(4))).size).toBe(1);
    expect(POULTRY_START.kind).toBe('layer');
  });

  it('hires one worker for each full 2,500 layers or 5,000 broilers', () => {
    expect(SIZES.map((n) => workersOf('layer', n))).toEqual([0, 0, 2, 4, 8]);
    expect(SIZES.map((n) => workersOf('broiler', n))).toEqual([0, 0, 1, 2, 4]);
  });
});

describe('the flock’s 24 months', () => {
  it('layers: five months of raising before the first egg, a month to clean every thirteen, the next flock raised beside', () => {
    const t = flockTimeline(poultryStart('layer'));
    expect(t.firstSale).toBe(6);
    expect(t.rows.map((r) => [r.name, r.runs.map((x) => [x.state, x.from, x.to])])).toEqual([
      ['Grower shed', [['rear', 1, 5], ['none', 6, 13], ['rear', 14, 18], ['none', 19, 24]]],
      ['Laying house', [['none', 1, 5], ['lay', 6, 17], ['clean', 18, 18], ['lay', 19, 24]]],
    ]);
    // The money out before the first egg is the first flock's raising: 5,000 × ₹275 = 13,75,000.
    expect(Math.round(t.outBefore)).toBe(1375000);
    expect(t.net.slice(0, 5).every((x) => x < 0)).toBe(true);
  });

  it('broilers: a batch out in one month, its sale in the next, six batches a year', () => {
    const t = flockTimeline(poultryStart('broiler'));
    expect(t.firstSale).toBe(2);
    expect(t.net.filter((_, i) => i % 2 === 0).every((x) => x < 0)).toBe(true);
    expect(t.net.filter((_, i) => i % 2 === 1).every((x) => x > 0)).toBe(true);
  });
});

describe('the page’s address', () => {
  it('writes only the changed figures and reads back only names, kinds, flocks and figures in range', () => {
    expect(queryOf(POULTRY_START)).toBe('');
    expect(queryOf({ ...POULTRY_START, birds: 10000, eggPrice: 6.5 })).toBe('birds=10000&eggPrice=6.5');
    const broiler = switchKind(POULTRY_START, 'broiler');
    expect(queryOf(broiler)).toBe('kind=broiler');
    expect(queryOf({ ...broiler, fcr: 1.8 })).toBe('kind=broiler&fcr=1.8');
    expect(poultryChangeOf('?kind=broiler&fcr=1.8&birds=7&eggPrice=x')).toEqual({ kind: 'broiler', fcr: 1.8 });
    expect(poultryChangeOf('?kind=duck')).toEqual({});
  });

  it('keeps the flock and the loan when the kind changes, and takes the kind’s own prices', () => {
    const v = switchKind({ ...POULTRY_START, birds: 2000, ratePct: 12 }, 'broiler');
    expect([v.kind, v.birds, v.ratePct, v.mortalityPct, v.feedPrice]).toEqual(['broiler', 2000, 12, 5, 40]);
  });

  it('says the EMI beside the loan, from the same engine as the table', () => {
    const v = poultryView({ ...POULTRY_START }, TODAY) as PoultryView;
    expect(v.emi).toBe(flockRows(TODAY).find((r) => r.birds === 5000)!.emi);
  });
});

describe('the page’s contract', () => {
  it('passes the industry checks: each kind’s drivers, presets from the sizes, PMEGP read from its list', () => {
    expect(industryProblems(POULTRY_FARM)).toEqual([]);
    expect(POULTRY_FARM.kinds!.map((k) => k.key)).toEqual(['layer', 'broiler']);
    expect(POULTRY_FARM.reportPrefill.carries).toContain('kind');
  });
});
