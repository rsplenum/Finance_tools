/**
 * Scenarios side by side (SUBS4, docs/rows/SUBS1.md feature 5): levers over the answers as typed, each worked again in full
 * by the tool's own engine. Every figure here is worked a second way (CLAUDE.md 15):
 * - the DSCR on fictional case S (tests/dscr-plan.test.ts, tests/dscr-levers.test.ts): a firm taxed at 31.2%, ₹4,50,000
 *   of profit before interest, depreciation and tax every year, ₹12,00,000 at 12% in 60 monthly EMIs drawn in October 2026,
 *   targets 1.50 and 1.20. With no depreciation a year's cash available is 0.688 P + 0.312 I (the tax on P − I), its debt
 *   service the EMIs falling in it; the EMI, the balances and each year's interest by their closed forms below;
 * - the project report on its worked example (site/src/report/example.ts), each scenario typed again by hand as a borrower
 *   would (the price, the costs, the rate, the amount, the years) and run through the page's own model, as
 *   tests/what-if.test.ts does; the instalments and the interest by the closed forms.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { profitMoved } from '../engine/scenario';
import { whatIf } from '../engine/what-if';
import { projectReport } from '../engine/report';
import { dropScenario, newScenario, numberOfScenario, putScenario, type ScenarioText } from '../site/src/worked/scenarios';
import { frontDoor, scenariosOf, withBorrower, type State } from '../site/src/dscr/model';
import { inputOf, limitOf, reportScenariosOf, type ReportState } from '../site/src/report/model';
import { reportExample } from '../site/src/report/example';

// The loan by its closed forms, apart from engine/loan.ts.
const emiOf = (p: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (p * r) / (1 - (1 + r) ** -n); };
const balance = (p: number, ratePct: number, n: number, k: number) => {
  const r = ratePct / 1200, e = emiOf(p, ratePct, n);
  return p * (1 + r) ** k - (e * ((1 + r) ** k - 1)) / r;
};
/** Interest in EMIs a to b (1-based): what was paid less what the balance fell. */
const interestIn = (p: number, ratePct: number, n: number, a: number, b: number) =>
  (b - a + 1) * emiOf(p, ratePct, n) - (balance(p, ratePct, n, a - 1) - balance(p, ratePct, n, b));
const inIndia = (v: number, dp = 0) => v.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp });

/** Case S by hand: each financial year from 2026-27, EMI 1 in October 2026, so year k holds EMIs 12k − 5 to 12k + 6. */
function caseS(profit: number, p: number, ratePct: number, n: number) {
  const e = emiOf(p, ratePct, n), years: { fy: string; dscr: number; cash: number; service: number }[] = [];
  for (let k = 0; ; k++) {
    const a = Math.max(1, 12 * k - 5), b = Math.min(n, 12 * k + 6);
    if (a > n) break;
    const i = interestIn(p, ratePct, n, a, b), cash = 0.688 * profit + 0.312 * i, service = (b - a + 1) * e;
    years.push({ fy: `${2026 + k}-${String((27 + k) % 100).padStart(2, '0')}`, dscr: cash / service, cash, service });
  }
  const lowest = years.reduce((m, y) => (y.dscr < m.dscr ? y : m));
  const average = years.reduce((t, y) => t + y.cash, 0) / years.reduce((t, y) => t + y.service, 0);
  return { e, interest: n * e - p, lowest, average };
}

const door = (x: Partial<State> = {}): State => {
  const s = withBorrower(frontDoor('2026-10'), 'firm');
  return { ...s, cells: { ...s.cells, pbdit: ['4,50,000'] }, modes: { ...s.modes, pbdit: 'grow' }, rates: { ...s.rates, pbdit: '0' },
    loan: { ...s.loan, amount: '12,00,000', ratePct: '12', instalments: '60' }, target: { average: '1.5', minimum: '1.2' }, ...x };
};

describe('the scenario helpers', () => {
  it('reads a lever as typed: signs, a %, lakh and crore; blank is unset, nonsense is asked again', () => {
    expect([numberOfScenario('+10%'), numberOfScenario('−5'), numberOfScenario('–5%'), numberOfScenario('-2.5'), numberOfScenario(' 11 ')]).toEqual([10, -5, -5, -2.5, 11]);
    expect(numberOfScenario('')).toBeUndefined();
    expect(numberOfScenario(undefined)).toBeUndefined();
    expect(numberOfScenario('x')).toBeNaN();
    expect([numberOfScenario('40 L', true), numberOfScenario('1.2 Cr', true), numberOfScenario('40,00,000', true)]).toEqual([40_00_000, 1_20_00_000, 40_00_000]);
  });

  it('adds up to four, each with a new id and name; changes one in place; removes one', () => {
    let l: ScenarioText[] = [];
    for (let i = 0; i < 5; i++) l = putScenario(l, newScenario(l));
    expect(l.map((x) => [x.id, x.name])).toEqual([['sc1', 'Scenario 1'], ['sc2', 'Scenario 2'], ['sc3', 'Scenario 3'], ['sc4', 'Scenario 4']]);
    l = putScenario(l, { ...l[1], ratePct: '11' });
    expect([l.length, l[1].ratePct]).toEqual([4, '11']);
    l = dropScenario(l, 'sc2');
    expect(l.map((x) => x.id)).toEqual(['sc1', 'sc3', 'sc4']);
    // A new one never takes an id still in use.
    expect(newScenario(l)).toEqual({ id: 'sc5', name: 'Scenario 4' });
  });

  it('moves the profit and the income from assets by the same share, nothing else', () => {
    const proj = [{ fy: '2026-27', pbdit: 4_50_000, assetIncome: 20_000, depreciation: 10_000 }];
    const [m] = profitMoved(proj as never, 10);
    expect([m.fy, m.depreciation]).toEqual(['2026-27', 10_000]);
    expect(m.pbdit).toBeCloseTo(4_95_000, 6);
    expect(m.assetIncome).toBeCloseTo(22_000, 6);
    expect(profitMoved(proj as never, 0)).toEqual(proj);
  });
});

describe('scenarios on the DSCR, case S', () => {
  const S = door({ scenarios: [
    { id: 'a', name: 'Profit up', profitPct: '+10%' }, { id: 'b', name: 'Rate 11', ratePct: '11' },
    { id: 'c', name: 'Longer', tenure: '94' }, { id: 'd', name: 'Less and longer', amount: '11 L', tenure: '81' },
  ] });
  const v = scenariosOf(S)!;
  const cases: [string, ReturnType<typeof caseS>][] = [
    ['typed', caseS(4_50_000, 12_00_000, 12, 60)], ['a', caseS(4_95_000, 12_00_000, 12, 60)], ['b', caseS(4_50_000, 12_00_000, 11, 60)],
    ['c', caseS(4_50_000, 12_00_000, 12, 94)], ['d', caseS(4_50_000, 11_00_000, 12, 81)],
  ];

  it('each scenario\'s lowest year and average equal the closed forms', () => {
    for (const [id, h] of cases) {
      const r = id === 'typed' ? v.typed : v.rows.find((x) => x.id === id)!;
      expect(r.lowest?.n, id).toBeCloseTo(h.lowest.dscr, 9);
      expect(r.lowest?.fy, id).toBe(h.lowest.fy);
      expect(r.lowest?.text, id).toBe(h.lowest.dscr.toFixed(2));
      expect(r.average, id).toBe(h.average.toFixed(2));
    }
    // Worked: as typed 1.0029 in 2030-31 and 1.2381; profit up 10% 1.0995 and 1.3541; 11% 1.0223 and 1.2595; 94 months
    // 1.3370 in 2033-34 and 1.6111; ₹11 L over 81 months 1.3258 in 2032-33 and 1.6371.
    expect(cases.map(([, h]) => [h.lowest.dscr.toFixed(4), h.lowest.fy, h.average.toFixed(4)])).toEqual([
      ['1.0029', '2030-31', '1.2381'], ['1.0995', '2030-31', '1.3541'], ['1.0223', '2030-31', '1.2595'],
      ['1.3370', '2033-34', '1.6111'], ['1.3258', '2032-33', '1.6371'],
    ]);
  });

  it('the profit up 10% average, once more in one line', () => {
    const h = caseS(4_95_000, 12_00_000, 12, 60);
    expect(h.average).toBeCloseTo((6 * 0.688 * 4_95_000 + 0.312 * h.interest) / (12_00_000 + h.interest), 12);
  });

  it('each instalment and its interest over the loan, and the verdict', () => {
    for (const [id, h] of cases) {
      const r = id === 'typed' ? v.typed : v.rows.find((x) => x.id === id)!;
      expect(r.instalment, id).toBe(`EMI ₹${inIndia(h.e, 2)} a month`);
      expect(r.interest, id).toBe(`₹${inIndia(h.interest)}`);
    }
    expect([v.typed.instalment, v.typed.interest]).toEqual(['EMI ₹26,693.34 a month', '₹4,01,600']);
    // Meets only when the lowest year reaches 1.20 and the average 1.50, the last part year left out too (D-POL-25):
    // 94 months averages 1.5082 without its last four EMIs.
    expect([v.typed, ...v.rows].map((r) => r.meets)).toEqual([false, false, false, true, true]);
    expect(v.typed.misses).toBe('lowest year, average');
  });

  it('says what each scenario changed from the answers as typed', () => {
    expect(v.rows.map((r) => r.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`))).toEqual([
      ['Profit: as typed → +10%'], ['Rate: 12% → 11%'], ['Tenure: 60 months → 94 months'],
      ['Loan: ₹12,00,000 → ₹11,00,000', 'Tenure: 60 months → 81 months'],
    ]);
    expect(v.levers.map((l) => [l.key, l.now])).toEqual([['amount', '₹12,00,000'], ['ratePct', '12%'], ['tenure', '60 months'], ['profitPct', undefined]]);
    expect(v.level).toBe(1.2);
  });

  it('the answers as typed never move', () => {
    expect(S.loan).toEqual(door().loan);
    expect(scenariosOf(door())!.typed).toEqual(v.typed);
  });

  it('a lakh-crore loan works and falls short; a lever that cannot be read is asked again', () => {
    const w = scenariosOf(door({ scenarios: [{ id: 'e', name: 'Huge', amount: '1,00,000 Cr' }, { id: 'f', name: 'Bad', tenure: '7.5', ratePct: 'x' }] }))!;
    const [huge, bad] = w.rows;
    expect(huge.instalment).toBe(`EMI ₹${inIndia(emiOf(1e12, 12, 60), 2)} a month`);
    expect(huge.instalment).toBe('EMI ₹22,24,44,47,684.90 a month');
    expect([huge.meets, huge.needs]).toEqual([false, []]);
    expect(huge.lowest!.n).toBeLessThan(0.001);
    expect(bad.needs).toEqual(['Rate: % a year', 'Tenure: whole tenure in months, the holiday inside it']);
    expect(bad.lowest).toBeUndefined();
  });
});

describe('scenarios on the project report, its worked example', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });

  const worked = (s: ReportState) => { const r = projectReport(inputOf(s)); if ('needs' in r || 'blocked' in r) throw new Error('not worked'); return r; };
  const lower = (r: ReturnType<typeof worked>) => (r.without ? Math.min(r.without.average, r.average as number) : (r.average as number));

  it('equals the example retyped by hand with each scenario\'s figures', () => {
    const s = reportExample();
    // The example: ₹18 L at 10%, 5 years after a 6-month holiday; two products at ₹220; variable 68%; fixed ₹1 L a month.
    expect([s.loan.amount, s.loan.ratePct, s.years, s.variablePct, s.fixedMonth]).toEqual(['18 L', '10', '5', '68', '1 L']);
    const v = reportScenariosOf({ ...s, scenarios: [
      { id: 'a', name: 'Sales down', salesPct: '-10' }, { id: 'b', name: 'Rate 11', ratePct: '11' },
      { id: 'c', name: 'Longer', tenure: '102' }, { id: 'd', name: 'Smaller', amount: '15 L', costsPct: '+10%' },
    ] })!;
    // The limit asked stays as worked for the plan (the facilities stand; the business does better or worse), so the hand
    // retype types it.
    const h: ReportState = { ...s, wcBy: 'typed', wcLimit: String(limitOf(s)) };
    const hand: [string, ReportState][] = [
      ['typed', s],
      ['a', { ...h, products: s.products.map((p) => ({ ...p, price: '198' })) }], // 220 less 10%
      ['b', { ...h, loan: { ...s.loan, ratePct: '11' } }],
      ['c', { ...h, years: '8' }], // 102 months: the 6-month holiday and 96 EMIs
      ['d', { ...h, loan: { ...s.loan, amount: '15 L' }, variablePct: '74.8', fixedMonth: '1,10,000' }], // 68 and 1 L up 10%
    ];
    for (const [id, t] of hand) {
      const r = worked(t), row = id === 'typed' ? v.typed : v.rows.find((x) => x.id === id)!;
      expect(row.lowest?.n, id).toBeCloseTo(r.lowest?.dscr as number, 9);
      expect(row.lowest?.fy, id).toBe(r.lowest?.fy);
      expect(row.average, id).toBe(lower(r).toFixed(2));
    }
    // The instalments and the interest by the closed forms: the holiday's interest is paid, 6 months on the whole loan.
    const loan = (p: number, rate: number, n: number) => [`EMI ₹${inIndia(emiOf(p, rate, n), 2)} a month`, `₹${inIndia(n * emiOf(p, rate, n) - p + (6 * p * rate) / 1200)}`];
    expect([v.typed, ...v.rows].map((r) => [r.instalment, r.interest])).toEqual([
      loan(18_00_000, 10, 60), loan(18_00_000, 10, 60), loan(18_00_000, 11, 60), loan(18_00_000, 10, 96), loan(15_00_000, 10, 60),
    ]);
    expect([v.typed, ...v.rows].map((r) => r.instalment)).toEqual([
      'EMI ₹38,244.68 a month', 'EMI ₹38,244.68 a month', 'EMI ₹39,136.36 a month', 'EMI ₹27,313.50 a month', 'EMI ₹31,870.57 a month',
    ]);
    expect(v.typed.interest).toBe('₹5,84,681'); // 60 × 38,244.68 − 18,00,000 + 6 × 15,000
    expect(v.rows.map((r) => r.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`))).toEqual([
      ['Sales: as planned → −10%'], ['Rate: 10% → 11%'], ['Tenure: 66 months → 102 months'], ['Loan: ₹18,00,000 → ₹15,00,000', 'Costs: as planned → +10%'],
    ]);
  });

  it('sales 10% lower and the rate a point higher read as What if does', () => {
    const s = reportExample(), rows = whatIf(inputOf(s))!;
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Sales', salesPct: '-10' }, { id: 'b', name: 'Rate', ratePct: '11' }] })!;
    for (const [id, w] of [['a', 'sales'], ['b', 'rate']]) {
      const row = v.rows.find((x) => x.id === id)!, what = rows.find((x) => x.id === w)!;
      expect(row.lowest?.n, id).toBeCloseTo(what.lowest as number, 12);
      expect(row.lowest?.fy, id).toBe(what.lowestFy);
    }
  });

  it('a scenario that breaks the benchmark says which, and a tenure inside the holiday is asked again', () => {
    const s = reportExample();
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Sales down', salesPct: '-30' }, { id: 'b', name: 'Short', tenure: '6' }, { id: 'c', name: 'Bad', salesPct: '-100' }] })!;
    const [down, short, bad] = v.rows;
    const r = worked({ ...s, wcBy: 'typed', wcLimit: String(limitOf(s)), products: s.products.map((p) => ({ ...p, price: '154' })) }); // 220 less 30%
    expect(down.lowest?.n).toBeCloseTo(r.lowest?.dscr as number, 9);
    expect(down.meets).toBe(false);
    expect(down.misses).toBeTruthy();
    // Two named at most; the rest counted, so the ladder's line stays short on a phone.
    expect(down.misses).toMatch(/^[^,]+(, [^,]+)?( and \d+ more)?$/);
    expect(short.needs).toEqual(['Tenure: longer than the holiday of 6 months']);
    expect(bad.needs).toEqual(['Sales: every year: % higher, or a minus for lower']);
    expect(v.levers.map((l) => [l.key, l.now])).toEqual([['amount', '₹18,00,000'], ['ratePct', '10%'], ['tenure', '66 months'], ['salesPct', undefined], ['costsPct', undefined]]);
  });
});
