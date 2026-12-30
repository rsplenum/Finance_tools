import { describe, expect, it } from 'vitest';
import { cma, type Cma, type CmaInput, type Figures, type YearId } from '../engine/cma';
import { assessed, caseOf, cmaBars, cmaFragilityOf, cmaMakeItWork, cmaMisses, cmaOfficerQueries, cmaRoomTones, pastGrowth, secondPrinted, secondYears, tieOut, type CmaQueryId } from '../engine/cma-officer';
import { seatCheck, seatRead, seatRun, withSeat } from '../engine/cma-seat';
import DATA from '../engine/data/cma-officer.json';
import CMA_TABLE from '../engine/data/cma.json';
import { EXAMPLE } from '../site/src/cma/example';
import { EXAMPLE_LINE, markExample } from '../site/src/LoadExample';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, inputOf, preview, renewalState } from '../site/src/cma/model';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfPages } from '../scripts/read-doc.mjs';

/*
 * Fictional case K (site/src/cma/example.ts), in lakh, worked by hand for the projected year 2027-28 before the engine ran:
 *   Current assets 60 + 58 + 52.8 + 10 = 180.8; other current liabilities 42 + 12 + 8 (term loan due) = 62; bank 95.
 *   Net working capital 180.8 − 157 = 23.8. The estimate's: 140.8 − (70 + 36 + 6 + 11 = 123) = 17.8.
 *   Turnover method: 25% of 520 = 130; margin 5% = 26, more than the 23.8, so the limit is 130 − 26 = 104.
 *   Second method: gap 180.8 − 62 = 118.8; margin 25% of 180.8 = 45.2; limit 118.8 − 45.2 = 73.6, which is
 *   75% × 180.8 − 62 = 135.6 − 62 = 73.6. Shortfall of the margin 45.2 − 23.8 = 21.4 = 95 − 73.6.
 *   Current ratio 180.8 ÷ 157 = 1.1516; the estimate's 140.8 ÷ 123 = 1.1447, the lower.
 *   Form VI 2027-28: net profit 38.8... the change in net working capital 23.8 − 17.8 = 6.
 * Case D (stressed): K with a machine of ₹30 lakh more bought on the cash credit: net block 140, bank 125.
 *   Net working capital 180.8 − 187 = −6.2; change −6.2 − 17.8 = −24: ₹24 lakh of long-term use on short-term funds.
 *   The turnover limit stays 104 (the margin 26 is more than the net working capital), so the limit is over by 21.
 * Case E: the machine costs ₹60 lakh more (net block 170, bank 155): ₹54 lakh on short-term funds, over by 51, and more than
 *   the promoters' caps can bring, so no arrangement clears it.
 */
const IDS: YearId[] = ['a1', 'a2', 'a3', 'est', 'proj'];
const figures = (rows: Record<string, number[]>, unit = 1e5) => Object.fromEntries(IDS.map((id, i) => [id, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Math.round(v[i] * unit)]))])) as Record<YearId, Figures>;
const make = (over: Partial<Record<string, number>> = {}, more: Partial<CmaInput> = {}, unit = 1e5): CmaInput => {
  const f = figures(EXAMPLE.rows, unit);
  for (const [k, v] of Object.entries(over)) (f.proj as Record<string, number>)[k] = Math.round((v as number) * unit);
  return { startYear: 2026, figures: f, existingLimit: 70 * unit, ...more };
};
const K = make(), D = make({ netBlock: 140, bankWc: 125 }), E = make({ netBlock: 170, bankWc: 155 });
const run = (x: CmaInput) => { const r = cma(x); if ('needs' in r || 'blocked' in r) throw new Error(JSON.stringify(r)); return r as Cma; };
const ask = (x: CmaInput, id: CmaQueryId) => cmaOfficerQueries(x, run(x)).find((q) => q.id === id);
const L = 1e5;

describe('the two assessments', () => {
  it('works the turnover and the second method on case K as by hand', () => {
    const a = assessed(run(K));
    expect(a).toMatchObject({ by: 'turnover', limit: 104 * L, turnover: 104 * L, sought: 95 * L, over: 0 });
    expect(a.second).toBeCloseTo(73.6 * L, 0);
    expect(a.second).toBeCloseTo(0.75 * 180.8 * L - 62 * L, 0);
    expect([a.turnoverMargin, a.turnoverShort, a.secondMargin, a.secondShort].map((v) => Math.round(v))).toEqual([26 * L, 2.2 * L, 45.2 * L, 21.4 * L].map(Math.round));
    // RBI's own case, para 2.5 of the 2004 circular: a turnover of ₹60 lakh, ₹12 lakh from the bank, ₹3 lakh margin.
    expect([0.2 * 60, 0.05 * 60]).toEqual([12, 3]);
  });
  it('asks the exact excess over the governing limit, and none within it', () => {
    expect(ask(K, 'mpbf')).toBeUndefined();
    expect(ask(D, 'mpbf')).toMatchObject({ tone: 'stop', field: 'proj.bankWc', is: 125 * L, norm: 104 * L, by: 21 * L });
    expect(ask(E, 'mpbf')?.by).toBeCloseTo(51 * L, 0);
  });
  it('is governed by the second method once the turnover method’s limit is above ₹5 crore', () => {
    const big = make({}, {}, 5e5), a = assessed(run(big));
    // Five times K: a need of 6.5 crore less the 1.3 crore margin, a limit of 5.2 crore. The second limit 5 × 73.6 = 368 lakh against 475 sought.
    expect(a.by).toBe('second');
    expect(a.over).toBeCloseTo((475 - 368) * L, 0);
    expect(ask(big, 'mpbf')?.says).toContain('yours works out higher by it, so it is not used');
    // Four times K: a need of 5.2 crore but a limit of 4.16 crore, so the turnover method still governs (D-POL-95).
    expect(assessed(run(make({}, {}, 4e5)))).toMatchObject({ by: 'turnover', limit: 416 * L });
  });
  it('states the margin short in rupees, for the worse year', () => {
    // The estimate: 25% of 140.8 = 35.2, less 17.8 = 17.4.
    const q = ask(K, 'nwc');
    expect(q).toMatchObject({ field: 'est.capital', fy: '2026-27' });
    expect(q?.by).toBeCloseTo(17.4 * L, 0);
    expect(q?.eq).toBe('Current ratio 1.14 < 1.33');
  });
});

describe('Form VI against Form III', () => {
  it('ties the long-term funds to the change in net working capital every year, with no balancing figure', () => {
    for (const x of [K, D]) for (const t of tieOut(run(x))) { expect(t.ties).toBe(true); expect(t.longTerm).toBeCloseTo(t.nwcUp, 1); expect(Math.abs(t.apart)).toBeLessThan(0.01); }
    expect(tieOut(run(K)).at(-1)?.longTerm).toBeCloseTo(6 * L, 0);
  });
  it('names the rupees and the year of long-term uses paid by the bank limit', () => {
    expect(ask(K, 'fund')).toBeUndefined();
    const q = ask(D, 'fund');
    expect(q).toMatchObject({ tone: 'stop', field: 'proj.netBlock', fy: '2027-28' });
    expect(q?.by).toBeCloseTo(24 * L, 0);
    expect(q?.says).toContain('₹24 lakh');
    expect(ask(E, 'fund')?.by).toBeCloseTo(54 * L, 0);
  });
});

describe('the years ahead against the audited years', () => {
  it('compounds the audited growth: 300 to 390 in two years is 14.0% per year', () => {
    expect(pastGrowth(run(K))).toBeCloseTo(14.0175, 3);
    expect(ask(K, 'growth')).toBeUndefined();
  });
  it('asks about a jump past twice the audited growth with no new assets', () => {
    // Sales 712 on 445: 60%. Net block kept at the estimate's 64, the 46 freed held as cash; the extra profit as reserves.
    const x = make({ sales: 712, netBlock: 64, cash: 52.8 + 46 + 192, reserves: 52.8 + 192 });
    expect(ask(x, 'growth')).toMatchObject({ field: 'proj.sales', tone: 'ask' });
    expect(ask(x, 'growth')?.is).toBeCloseTo(60, 6);
    expect(ask(x, 'growth')?.says).toContain('no addition to net fixed assets');
  });
  it('asks about a margin above the best audited year by more than the set points', () => {
    // Gross margins: 23.0, 23.5 and 23.3 audited. Materials 299 for 338: (520 − 299 − 52 − 9) ÷ 520 = 30.8%.
    const x = make({ materials: 299, cash: 52.8 + 39, reserves: 52.8 + 39 });
    const q = ask(x, 'margin');
    expect(q?.is).toBeCloseTo((160 / 520) * 100, 6);
    expect(q?.norm).toBeCloseTo((81 / 345) * 100, 6);
    expect(ask(K, 'margin')).toBeUndefined();
  });
  it('asks about holding days that inflate the gap or release cash on paper', () => {
    // Debtors 43 on 390 = 40.2 days. 110 on 520 = 77.2 days: 37.0 more, worth 52.7 lakh.
    const slow = make({ debtors: 110, cash: 0.8 }), q = ask(slow, 'debtorDays');
    expect(q?.is).toBeCloseTo((110 * 365) / 520, 6);
    expect(q?.by).toBeCloseTo((110 * 365) / 520 - (43 * 365) / 390, 6);
    expect(q?.says).toContain('₹52.67 lakh more is stuck with them');
    const fast = make({ debtors: 7, cash: 103.8 });
    expect(ask(fast, 'debtorDays')?.says).toContain('less is stuck with them');
    for (const id of ['stockDays', 'debtorDays', 'creditorDays'] as const) expect(ask(K, id)).toBeUndefined();
  });
});

describe('subordinated loans', () => {
  it('moves the promoters’ loans from outside liabilities to net worth, and leaves the net working capital', () => {
    const plain = run(K).years.at(-1)!, quasi = run({ ...K, quasiEquity: true }).years.at(-1)!;
    // Net worth 40 + 52.8 = 92.8; outside 157 + 32 + 15 = 204. Subordinated: 107.8 and 189.
    expect(plain.tolTnw).toBeCloseTo(204 / 92.8, 9);
    expect(quasi.tolTnw).toBeCloseTo(189 / 107.8, 9);
    expect(quasi.nwc).toBe(plain.nwc);
  });
  it('asks when a loan counted as quasi-equity is repaid in the years ahead', () => {
    const x = make({ promoterLoans: 5, cash: 42.8 }, { quasiEquity: true });
    expect(ask(x, 'quasi')).toMatchObject({ tone: 'stop', by: 10 * L });
    expect(ask({ ...x, quasiEquity: false }, 'quasi')).toBeUndefined();
  });
});

describe('solvency, coverage, cash and drawings', () => {
  it('asks when drawings are above the profit', () => {
    const p = run(K).years.at(-1)!.netProfit / L, x = make({ drawings: p + 10, reserves: 52.8 - (p + 10 - 26), cash: 52.8 - (p + 10 - 26) });
    expect(ask(x, 'drawings')?.by).toBeCloseTo(10 * L, 0);
    expect(ask(K, 'drawings')).toBeUndefined();
  });
  it('asks about cash typed below nil, though the CMA cannot be drawn', () => {
    const x = make({ cash: -7 });
    expect('needs' in cma(x)).toBe(true);
    expect(cmaOfficerQueries(x, undefined)).toMatchObject([{ id: 'cash', field: 'proj.cash', by: 7 * L, fy: '2027-28' }]);
  });
  it('asks about a TOL/TNW, ISCR and DSCR past the level, with the rupees', () => {
    const levels = { iscr: 5, dscrLowest: 4, tolTnw: 1 }, qs = cmaOfficerQueries(K, run(K), { levels }), y = run(K).years;
    const i = qs.find((q) => q.id === 'iscr')!, w = y.slice(3).reduce((a, b) => (b.iscr! < a.iscr! ? b : a));
    expect(i.by).toBeCloseTo(5 * w.interest - w.iscr! * w.interest, 3);
    expect(qs.find((q) => q.id === 'dscr')).toBeDefined();
    expect(qs.find((q) => q.id === 'tolTnw')?.field).toBe('quasi');
  });
});

describe('the levers', () => {
  it('leaves the figures as typed when none is moved', () => expect(withSeat(K, {}).input.figures).toEqual(K.figures));
  it('takes a lower limit out of the cash, and shows what it lacks below nil', () => {
    // K at 73.6 lakh: 21.4 less from the bank, so the cash falls by about as much, less the interest saved after tax.
    const y = seatRun(K, { limit: 73.6 * L })!, p = y.input.figures.proj as Figures;
    expect(p.bankWc).toBe(73.6 * L);
    expect(p.cash).toBeGreaterThan(31.4 * L); expect(p.cash).toBeLessThan(33 * L);
    const low = seatRun(K, { limit: 30 * L })!;
    expect(low.short).toBeGreaterThan(9 * L); expect((low.input.figures.proj as Figures).cash).toBe(0);
  });
  it('checks each seat a second way, and refuses a figure moved by hand', () => {
    const s = { limit: 60 * L, capital: 10 * L, stockDays: 50, debtorDays: 38, creditorDays: 50, growth: 150, margin: 230, drawings: 20 * L }, y = withSeat(K, s);
    expect(seatCheck(K, s, {}, y)).toBe(true);
    for (const k of ['cash', 'wcInterest', 'reserves', 'stock', 'debtors', 'creditors', 'sales'] as const) {
      const bad = { ...y, input: { ...y.input, figures: { ...y.input.figures, proj: { ...(y.input.figures.proj as Figures), [k]: (y.input.figures.proj as Figures)[k] + 1000 } } } };
      expect(seatCheck(K, s, {}, bad), k).toBe(false);
    }
  });
  it('reads the levers off the figures', () => {
    const r = seatRead(K);
    expect(r.debtorDays).toBeCloseTo((58 * 365) / 520, 6);
    expect(r.growth).toBeCloseTo((75 / 445) * 1000, 6);
    expect(r.margin).toBeCloseTo((121 / 520) * 1000, 6);
  });
});

describe('the three arrangements', () => {
  const of = (x: CmaInput) => Object.fromEntries(cmaMakeItWork(x).map((s) => [s.id, s]));
  for (const [name, x] of [['K', K], ['D', D]] as const) it(`clears every benchmark on case ${name}, each with the cushion it says`, () => {
    const s = of(x);
    for (const v of Object.values(s)) {
      expect([v.works, v.held], v.id).toEqual([true, true]);
      const again = seatRun(x, v.seat)!, y = again.r.years.slice(3);
      // Read again from the years themselves, apart from the bars.
      for (const q of y) { expect(q.currentAssets / q.currentLiabilities).toBeGreaterThanOrEqual(1.33 - 1e-9); expect(q.iscr!).toBeGreaterThanOrEqual(1.5 - 1e-9); expect(q.f.cash).toBeGreaterThanOrEqual(0); }
      for (const t of tieOut(again.r).slice(-2)) expect(t.longTerm).toBeGreaterThanOrEqual(-1);
      expect(again.r.years[4].f.bankWc).toBeLessThanOrEqual(assessed(again.r).limit + 1);
      for (const p of v.holds) expect(cmaMisses(cmaBars(seatRun(x, v.seat, p)!, caseOf(x)))).toEqual([]);
    }
    const limit = (id: string) => (s[id].run.input.figures.proj as Figures).bankWc;
    expect(limit('aggressive')).toBeGreaterThanOrEqual(limit('balanced'));
    expect(s.conservative.room!.sales!.room).toBeGreaterThanOrEqual(10);
    expect(s.conservative.room!.debtors!.room).toBeGreaterThanOrEqual(15);
    expect(s.balanced.room!.sales!.room).toBeGreaterThanOrEqual(5);
    // The largest limit: one step more fails.
    const more = seatRun(x, { ...s.aggressive.seat, limit: limit('aggressive') + 10000 })!;
    expect(cmaMisses(cmaBars(more, caseOf(x))).length).toBeGreaterThan(0);
  });
  // A second computation of the Aggressive limit: every mix of early and late capital on a ₹2 lakh grid, no search at all.
  for (const [name, x] of [['K', K], ['D', D]] as const) it(`finds the largest limit short of the one sought that any capital within the cap can carry on case ${name}`, () => {
    const a = of(x).aggressive, c = caseOf(x), limit = (a.run.input.figures.proj as Figures).bankWc, sought = (x.figures.proj as Figures).bankWc;
    const { capital: _c, capitalNext: _n, limit: _l, ...rest } = a.seat, worth = run(x).years[2].netWorth, G = 200000;
    let best = 0;
    for (let k = 0; k <= worth; k += G) for (let n = 0; k + n <= worth; n += G) for (let L = Math.max(best, Math.floor(limit / G) * G - G) + G; L <= sought; L += G) {
      const y = seatRun(x, { ...rest, capital: k, capitalNext: n, limit: L });
      if (y && !cmaMisses(cmaBars(y, c)).length) best = L;
    }
    expect(limit).toBeGreaterThanOrEqual(best - G);
    expect(limit).toBeGreaterThanOrEqual((of(x).conservative.run.input.figures.proj as Figures).bankWc);
  });
  it('says what still falls short when nothing within the caps clears it', () => {
    const all = cmaMakeItWork(E);
    expect(all.map((s) => s.works)).toEqual([false, true, false]);
    for (const s of all) { expect(s.held).toBe(false); if (s.works) expect(s.still).toEqual([]); else { expect(s.still[0]).toBe('fund'); expect((s.run.input.figures.proj as Figures).bankWc).toBe(E.existingLimit); } expect(!!s.room).toBe(s.works); expect(s.own).toBeLessThanOrEqual(run(E).years[2].netWorth + 1); }
  });
  it('never goes past what a bank would believe', () => {
    const hype = make({ sales: 712, netBlock: 64, cash: 290.8, reserves: 244.8 });
    for (const x of [K, D, E, hype]) for (const s of cmaMakeItWork(x)) {
      const d = DATA.stances.find((v) => v.id === s.id)!, typed = seatRead(x).growth!;
      if (s.seat.growth !== undefined) { expect(s.seat.growth).toBeLessThan(typed); expect(s.seat.growth / 10).toBeLessThanOrEqual(Math.max(14.0175 * d.growthTimes, 14.0175 + 10 * (d.growthTimes - 1)) + 0.01); }
      if (s.seat.debtorDays !== undefined) expect(s.seat.debtorDays).toBeGreaterThanOrEqual(DATA.caps.debtorLeast);
      expect(s.own).toBeLessThanOrEqual(run(x).years[2].netWorth + 1);
    }
  });
  it('keeps a lever as entered when it is locked', () => {
    for (const s of cmaMakeItWork(K, { locked: ['limit', 'growth', 'capital'] })) { expect(s.seat.limit).toBeUndefined(); expect(s.seat.growth).toBeUndefined(); expect(s.own).toBe(0); expect(s.works).toBe(false); expect(s.still).toContain('currentRatio'); }
  });
});

describe('the margin of safety', () => {
  const x = K, s = cmaMakeItWork(K)[1];
  it('is the last step that holds, the next one failing', () => {
    const f = cmaFragilityOf(x, s.seat)!;
    const misses = (p: object) => cmaMisses(cmaBars(seatRun(x, s.seat, p)!, 'renewal')).map((b) => b.id);
    expect(misses({ salesPct: f.sales!.room })).toEqual([]); expect(misses({ salesPct: f.sales!.room + 0.1 })).toContain(f.sales!.breaks);
    expect(misses({ debtorDays: f.debtors!.room })).toEqual([]); expect(misses({ debtorDays: f.debtors!.room + 1 })).toContain(f.debtors!.breaks);
    expect(misses({ marginPoints: f.margin!.room })).toEqual([]); expect(misses({ marginPoints: f.margin!.room + 0.1 })).toContain(f.margin!.breaks);
    expect(misses({ ratePoints: f.rate!.room })).toEqual([]); expect(misses({ ratePoints: f.rate!.room + 0.05 })).toContain(f.rate!.breaks);
  });
  it('reads a fall of 1.5 points in the margin or 5% in sales as low, on the figure as printed (Rahul, 27-12-2026)', () => {
    expect(cmaRoomTones({ sales: { room: 5.004 }, margin: { room: 1.5 }, debtors: { room: 7.01 }, rate: { room: 0.2 } })).toEqual({ sales: 'low', margin: 'low', debtors: 'fine', rate: 'thin' });
    expect(cmaRoomTones({ margin: { room: 1.51 }, sales: { room: 5.01 } })).toEqual({ margin: 'fine', sales: 'fine' });
  });
  it('is not given for a case that misses a benchmark as it stands', () => expect(cmaFragilityOf(K)).toBeUndefined());
});

describe('figures of any size', () => {
  for (const unit of [1, 1e13, 1e15]) it(`ends on figures ${unit} times the unit`, () => {
    const t = Date.now(), x = make({}, {}, unit), big = make({ netBlock: 170, bankWc: 155 }, {}, unit);
    for (const v of [x, big]) { const r = cma(v); if (!('needs' in r || 'blocked' in r)) cmaOfficerQueries(v, r); for (const s of cmaMakeItWork(v)) cmaFragilityOf(v, s.seat); }
    expect(Date.now() - t).toBeLessThan(15000);
  }, 20000);
});

describe('Form V by the second method, a year at a time', () => {
  const lakh = (v: number) => Math.round(v / 1e4) / 10;
  it('works case K’s projected year as by hand: gap 118.8, margin 25% of 180.8 = 45.2, limit 73.6, short 21.4 lakh', () => {
    const [est, proj] = secondYears(run(K));
    expect([proj.currentAssets, proj.otherCl, proj.gap, proj.margin, proj.nwc, proj.onMargin, proj.onNwc, proj.limit, proj.short].map(lakh)).toEqual([180.8, 62, 118.8, 45.2, 23.8, 73.6, 95, 73.6, 21.4]);
    // The estimate: 140.8 − 53 = 87.8; less 35.2 = 52.6; the margin short by 35.2 − 17.8 = 17.4.
    expect([est.gap, est.margin, est.limit, est.short].map(lakh)).toEqual([87.8, 35.2, 52.6, 17.4]);
  });
  it('prints lines that add to the rupee', () => {
    for (const x of [K, D, E]) for (const y of secondPrinted(run(x))) {
      expect(Number.isInteger(y.margin)).toBe(true);
      expect(y.gap).toBe(y.currentAssets - y.otherCl);
      expect(y.onMargin).toBe(y.gap - y.margin);
      expect(y.limit).toBe(Math.max(0, Math.min(y.onMargin, y.onNwc)));
    }
  });
});

it('the stated rule on when a projection is queried quotes the officer’s own levels', () => {
  const band = CMA_TABLE.assumptions.find((a) => a.id === 'band')!, H = DATA.history;
  for (const n of [`${H.growthTimes} times`, `${H.marginPoints} points`, `${H.daysPct}%`]) expect(band.shown).toContain(n);
});

/*
 * Case R (RENEWAL): K with capital 58 and 78 and the bank at 42 and 57 in the two years ahead, by hand in lakh.
 *   2027-28: other current liabilities 62, bank 57: net working capital 180.8 − 119 = 61.8, more than the 26 margin,
 *   so the turnover method gives 130 − 61.8 = 68.2; current ratio 180.8 ÷ 119 = 1.5193.
 *   2026-27: 140.8 − (42 + 36 + 6 + 11 = 95) = 45.8; current ratio 1.4821. The change is 16.
 *   Net profit 2027-28: 523 − (338 + 52 + 31 + 28.5 + 9 + 5.5 + 3) − 14 = 42, as K's.
 */
it('the worked case the page opens first is a renewal that meets every benchmark', () => {
  const s = renewalState(emptyState(2026)), x = inputOf(s), r = run(x), [e, p] = r.years.slice(3);
  expect(assessed(r)).toMatchObject({ by: 'turnover', sought: 57 * L, over: 0 });
  expect(assessed(r).limit).toBeCloseTo(68.2 * L, 0);
  expect(p.currentAssets / p.currentLiabilities).toBeCloseTo(180.8 / 119, 6);
  expect(e.currentAssets / e.currentLiabilities).toBeCloseTo(140.8 / 95, 6);
  expect(tieOut(r).at(-1)!.longTerm).toBeCloseTo(16 * L, 0);
  expect(p.netProfit).toBeCloseTo(42 * L, 0);
  expect(cmaMisses(cmaBars(seatRun(x)!, caseOf(x, 'renewal')))).toEqual([]);
  expect(cmaOfficerQueries(x, r).map((q) => q.id)).toEqual([]);
  expect(s.doc.name).not.toBe('');
});

it('the worked case’s paper holds the whole glance on page 2, the example’s line on the cover', async () => {
  const s = renewalState(emptyState(2026)), doc = markExample(cmaDoc(s, preview(s), '2026-12-26')!);
  const pages = await pdfPages(pdfOf(doc, new Date('2026-12-26T00:00:00Z')));
  expect(pages[0]).toContain(EXAMPLE_LINE);
  for (const t of ['CMA at a glance', 'Working-capital gap and MPBF', 'Sales, EBITDA and profit']) expect(pages[1]).toContain(t);
  expect(pages[1]).not.toContain(EXAMPLE_LINE);
});
