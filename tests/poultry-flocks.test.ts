/**
 * SEO row 13: the poultry page's five flocks (1,000 to 20,000 birds), layers and broilers, worked a second way, apart from the
 * engine: the farm month by month (which shed holds what, the eggs or kilos sold, the feed, each flock's raising less its
 * spent hens), the cost of each line, the term loan on the sheds and kit and the cash credit limit on a layer farm's first
 * flock (UX-72.1), the EMI in closed form (as Excel's PMT), the interest before the first sale, the margin for working
 * capital, each year's cash, interest on both loans, depreciation and tax by the new-regime slabs, and the lowest DSCR. Inputs are the starting figures typed from engine/data/businesses/poultry-farm.json (`start`, illustrative 2026,
 * model-worked for Rahul to confirm). Then the 24-month picture, the page's address and the page's contract.
 */
import { describe, expect, it } from 'vitest';
import { flockRows, flockTimeline, poultryView, poultryChangeOf, queryOf, switchKind, POULTRY_START, type PoultryView } from '../site/src/report/poultry-page';
import { labourOf, poultryCase, poultryStart } from '../engine/poultry';
import { industryProblems } from '../engine/industries';
import { POULTRY_FARM } from '../engine/data/industries/poultry-farm';
import { inr } from '../engine/util';

const TODAY = new Date(Date.UTC(2026, 10, 1)); // GUIDE_MONTH 2026-11: loan drawn December 2026, sales from April 2027
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const SIZES = [1000, 2000, 5000, 10000, 20000];

// The starting figures, typed from poultry-farm.json `start`.
// The margin 25% (UX-71.1): the 5,000-layer and the 5,000-broiler farm both open meeting all eight checks.
const LOAN = { rate: 11, margin: 25, labourMonth: 12000 };
// Years to repay by kind (UX-69.3): layers 7, as an agricultural term loan runs; broilers 5.
const YEARS = { layer: 7, broiler: 5 };
// The farm's own feed store and generator (`farmKit`): building, then machinery.
const KIT = { layer: [100000, 100000], broiler: [50000, 50000] };
const LAYER = { egg: 5.5, grams: 110, mort: 8, chick: 40, feed: 28, layRate: 0.85, rearFeedKg: 7.5, rearCare: 25, spent: 100,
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
 * every 13 months, its house cleaned in the 13th. Every flock, the first too, is charged a twelfth of its raising less its
 * spent hens in each month it lays (UX-71.2, UX-72.1), whenever its cash was paid or its hens sold. */
function layerYear(n: number, from: number) {
  const hens = n * (1 - LAYER.mort / 200), sold = n * (1 - LAYER.mort / 100);
  const raise = n * (LAYER.chick + LAYER.rearCare + LAYER.rearFeedKg * LAYER.feed);
  let sales = 0, feed = 0, rearing = 0;
  for (let m = from; m < from + 12; m++) {
    if ((m - 6) % 13 < 12) { sales += hens * 30 * LAYER.layRate * LAYER.egg; feed += ((hens * 30 * LAYER.grams) / 1000) * LAYER.feed; rearing += (raise - sold * LAYER.spent) / 12; }
  }
  // Labour by the share of a worker each farm needs (UX-69.3): a helper for the part of a month, never unpaid work.
  const fixed = rearing + (n / LAYER.perWorker) * LOAN.labourMonth * 12 + LAYER.power * n;
  return { sales, variable: feed, fixed };
}
/** A year of a broiler farm: a batch placed in each odd month is sold in the next, so six batches a year, every year. */
function broilerYear(n: number) {
  const kg = n * (1 - BROILER.mort / 100) * BROILER.kg, batchCost = n * (BROILER.chick + BROILER.care) + kg * BROILER.fcr * BROILER.feed;
  return { sales: 6 * kg * BROILER.price, variable: 6 * batchCost, fixed: (n / BROILER.perWorker) * LOAN.labourMonth * 12 + BROILER.power * n };
}

function byHand(kind: 'layer' | 'broiler', n: number) {
  const building = (kind === 'layer' ? n * (LAYER.house + LAYER.grower) : n * BROILER.shed) + KIT[kind][0];
  const machinery = (kind === 'layer' ? n * (LAYER.cage + LAYER.equipment) : n * BROILER.equipment) + KIT[kind][1];
  // A layer farm's first flock is a stock it keeps (UX-72.1): a cash credit limit funds it, at the same margin and the term
  // loan's rate; the term loan funds the sheds and kit alone.
  const flock = kind === 'layer' ? n * (LAYER.chick + LAYER.rearCare + LAYER.rearFeedKg * LAYER.feed) : 0, limit = flock * (1 - LOAN.margin / 100);
  const capital = building + machinery, loan = capital * (1 - LOAN.margin / 100), emi = pmt(loan, LOAN.rate, YEARS[kind] * 12);
  const ccInterest = (limit * LOAN.rate) / 100;
  // Interest before the first sale: December to March, four months, paid by the owner and put into the assets' cost.
  const idc = loan * (LOAN.rate / 1200) * 4;
  // The years of sales from the first sale: a layer's sixth month, a broiler's second.
  const years = Array.from({ length: YEARS[kind] }, (_, k) => {
    const y = kind === 'layer' ? layerYear(n, 6 + 12 * k) : broilerYear(n);
    return { ...y, pbdit: y.sales - y.variable - y.fixed };
  });
  // The margin for working capital: a month of sales (feed in store less feed owed, plus eggs owed), and the flock beyond the limit.
  const margin = (years[0].sales * 30) / 365 + flock - limit;
  let balance = loan;
  const interest = years.map(() => { let i = 0; for (let m = 0; m < 12; m++) { const x = balance * (LOAN.rate / 1200); i += x; balance -= emi - x; } return i; });
  // Depreciation on written-down value, the interest before sales shared over the assets by cost: buildings 10%, the rest 15%.
  const up = 1 + idc / capital;
  const dep = years.map((_, k) => building * up * 0.9 ** k * 0.1 + machinery * up * 0.85 ** k * 0.15);
  // The cash credit's interest is a cost of the year, paid before the term loan is served; never part of the instalments.
  const dscr = years.map((y, k) => (y.pbdit - ccInterest - slabTax(y.pbdit - ccInterest - interest[k] - dep[k])) / (12 * emi));
  // The project cost: the sheds and kit, the interest before sales and the margin; the limit funds the rest of the flock.
  const cost = capital + idc + margin;
  return { capital, flock, limit, loan, emi, cost, own: cost - loan, years, dscr, lowest: Math.min(...dscr) };
}

describe('the five flocks, by hand', () => {
  for (const kind of ['layer', 'broiler'] as const) {
    const rows = flockRows(TODAY, kind);
    it(`${kind}s: the lines by the bird, 75% lent, a PMT instalment over ${YEARS[kind] * 12} months, and the project cost`, () => {
      expect(rows.map((r) => r.birds)).toEqual(SIZES);
      rows.forEach((r) => {
        const h = byHand(kind, r.birds);
        expect(r.loan).toBe(rs(h.loan));
        expect(r.cashCredit).toBe(kind === 'layer' ? rs(h.limit) : 'None');
        expect(Math.abs(Number(r.own.replace(/[₹,]/g, '')) - h.own)).toBeLessThanOrEqual(1);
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
    // 9,00,000; feeders 5,000 × ₹40 = 2,00,000; feed store and egg room 1,00,000; generator 1,00,000: 36,25,000. 75% of it
    // is the term loan, 27,18,750; PMT(11%/12, 84, 27,18,750) = 46,551.6. The first flock 5,000 × (₹40 + ₹25 + 7.5 kg × ₹28)
    // = 13,75,000; 75% of it is the cash credit limit, 10,31,250, its interest 11% a year 1,13,437.50 (UX-72.1).
    const h = byHand('layer', 5000);
    expect([h.capital, h.loan, Math.round(h.emi), h.flock, h.limit]).toEqual([3625000, 2718750, 46552, 1375000, 1031250]);
    // Year 1 (months 6 to 17): 12 laying months of 4,800 hens on average: 4,800 × 30 × 85% × ₹5.50 × 12 = 80,78,400 of eggs;
    // feed 4,800 × 30 × 110 g × ₹28 × 12 = 53,22,240. The first flock lays all 12 months, so its whole raising less its
    // spent hens 4,600 × ₹100 is charged: 13,75,000 − 4,60,000 = 9,15,000, plus labour 2 × ₹12,000 × 12 = 2,88,000 and
    // power 5,000 × ₹10 = 50,000: 12,53,000. Year 1's cash before tax 80,78,400 − 53,22,240 − 12,53,000 = 15,03,160.
    expect([h.years[0].sales, h.years[0].variable, h.years[0].fixed, h.years[0].pbdit]).toEqual([8078400, 5322240, 1253000, 1503160]);
    // Every later year holds 11 laying months and the month the house is cleaned: 11 × 9,15,000 ÷ 12 = 8,38,750, so
    // 11,76,750 in all; and 11 months of eggs and feed, 74,05,200 and 48,78,720.
    h.years.slice(1).forEach((y) => expect([y.sales, y.variable, y.fixed]).toEqual([7405200, 4878720, expect.closeTo(1176750, 6)]));
    // So Year 1 stands above the rest only by its twelfth laying month: the DSCRs, after the cash credit's interest and no
    // tax under the rebate, are (15,03,160 − 1,13,437.50) ÷ (12 × 46,551.6) = 2.49 and (13,49,730 − 1,13,437.50) ÷ 5,58,619 = 2.21.
    expect(h.dscr.map((d) => d.toFixed(2))).toEqual(['2.49', '2.21', '2.21', '2.21', '2.21', '2.21', '2.21']);
  });

  it('broilers earn the same cash every year, so their lowest DSCR is their average; the page opens on layers', () => {
    const b = byHand('broiler', 5000);
    expect(new Set(b.dscr.map((d) => d.toFixed(4))).size).toBe(1);
    expect(POULTRY_START.kind).toBe('layer');
  });

  it('pays one worker for each 2,500 layers or 5,000 broilers, and a helper for the rest of a month', () => {
    expect(SIZES.map((n) => [labourOf('layer', n).full, labourOf('layer', n).partPct])).toEqual([[0, 40], [0, 80], [2, 0], [4, 0], [8, 0]]);
    expect(SIZES.map((n) => [labourOf('broiler', n).full, labourOf('broiler', n).partPct])).toEqual([[0, 20], [0, 40], [1, 0], [2, 0], [4, 0]]);
    // 1,000 layers: 0.4 of a worker × ₹12,000 × 12 = 57,600 a year.
    expect(labourOf('layer', 1000).yearly).toBeCloseTo(57600, 6);
  });

  it('no larger flock covers its loan worse than the 1,000-bird farm', () => {
    for (const kind of ['layer', 'broiler'] as const) {
      const low = SIZES.map((n) => byHand(kind, n).lowest);
      expect(low.slice(1).every((d) => d >= low[0])).toBe(true);
    }
  });

  it('5,000 layers and 5,000 broilers open meeting all eight checks at a 25% margin (UX-71.1)', () => {
    for (const kind of ['layer', 'broiler'] as const) {
      const v = poultryView(poultryStart(kind), TODAY) as PoultryView;
      expect([kind, v.ok, v.verdict]).toEqual([kind, true, 'Meets all 8 bank benchmarks']);
    }
  });

  it('the engine’s years carry no windfall: every flock, the first too, is charged over the months it lays (UX-71.2, UX-72.1)', () => {
    const ys = poultryCase({}).years, raised = ys.map((y) => y.lines.fixed[0].amount);
    expect(raised[0]).toBeCloseTo(1375000 - 460000, 2);
    expect(new Set(raised.slice(1)).size).toBe(1);
    expect(raised[1]).toBeCloseTo((11 * (1375000 - 460000)) / 12, 2);
  });

  it('5,000 layers still cover the loan at a ₹5.25 and a ₹5.50 egg, the year’s farm-gate average', () => {
    for (const eggPrice of [5.25, 5.5]) {
      const v = poultryView({ ...poultryStart('layer'), eggPrice }, TODAY) as PoultryView;
      expect(Number(v.lowest!.dscr)).toBeGreaterThanOrEqual(1);
    }
  });

  it('says the owner’s whole share under the margin: the margin, the interest before sales and the working capital', () => {
    const v = poultryView({ ...POULTRY_START }, TODAY) as PoultryView, h = byHand('layer', 5000);
    // UX-73.1: the cost as the sum of its two parts, the limit apart. By hand: the loan plus own money is the cost.
    expect(Math.abs(h.loan + h.own - h.cost)).toBeLessThan(1e-6);
    expect(v.under.marginPct).toBe(`Project cost ${rs(h.cost)} = Term loan ${rs(h.loan)} + Margin money ${rs(h.own)} (${((h.own / h.cost) * 100).toFixed(1)}%). Cash credit limit ${rs(h.limit)} for working capital, outside the project cost`);
  });

  it('PMEGP’s ₹50 lakh ceiling counts the cash credit limit with the cost, so 5,000 layers go to a bank’s agri term loan (UX-73.1)', () => {
    const rows = flockRows(TODAY, 'layer'), h = byHand('layer', 5000);
    // By hand: the cost and the limit together pass ₹50,00,000 (about ₹57.64 lakh), though the cost alone does not.
    expect([h.cost < 5000000, h.cost + h.limit > 5000000]).toEqual([true, true]);
    expect(rows.find((r) => r.birds === 5000)!.fit).toBe('A bank’s agri term loan');
    // Broilers carry no limit: the ceiling reads the cost alone, as before.
    expect(flockRows(TODAY, 'broiler').every((r) => !/PMEGP needs/.test(r.fit) || Number(r.cost.replace(/[₹,]/g, '')) <= 5000000)).toBe(true);
  });

  it('the lowest DSCR falls past 5,000 layers only through the tax slabs: before tax it rises with the flock (UX-73.3)', () => {
    const before = (n: number) => { const h = byHand('layer', n); return Math.min(...h.years.map((y) => (y.pbdit - (h.limit * LOAN.rate) / 100) / (12 * h.emi))); };
    const after = [5000, 10000, 20000].map((n) => byHand('layer', n).lowest), pre = [5000, 10000, 20000].map(before);
    expect(after[0] > after[1] && after[1] > after[2]).toBe(true);
    expect(pre[0] < pre[1] && pre[1] < pre[2]).toBe(true);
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

  it('broilers: a batch out in one month, its sale in the next, six batches per year', () => {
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

  it('keeps the flock, the margin and the rate when the kind changes, and takes the kind’s own prices and years', () => {
    const v = switchKind({ ...POULTRY_START, birds: 2000, ratePct: 12 }, 'broiler');
    expect([v.kind, v.birds, v.ratePct, v.mortalityPct, v.feedPrice, v.years]).toEqual(['broiler', 2000, 12, 5, 40, 5]);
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
