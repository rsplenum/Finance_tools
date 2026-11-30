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
import { LEVER_FIX, NAME_MOST, dropScenario, leverOf, nameKept, newScenario, numberOfScenario, putScenario, scenarioName, type ScenarioText } from '../site/src/worked/scenarios';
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

  it('lower is worse in every year: a loss moves by its own size, never kinder', () => {
    const loss = [{ fy: '2026-27', pbdit: -1_00_000, assetIncome: -20_000 }];
    const [down] = profitMoved(loss as never, -10), [up] = profitMoved(loss as never, 10);
    // −1,00,000 less 10% of 1,00,000 is −1,10,000 (a loss times 0.9 would be −90,000, kinder than as typed).
    expect([down.pbdit, down.assetIncome]).toEqual([-1_10_000, -22_000]);
    expect([up.pbdit, up.assetIncome]).toEqual([-90_000, -18_000]);
  });

  it('a lever reads as every tool takes it; one that cannot be read is NaN, a blank one keeps the case as typed (O17)', () => {
    const sc: ScenarioText = { id: 'a', name: 'A', amount: '40 L', ratePct: 'abc', tenure: '84.5', profitPct: '−10', salesPct: '-100', costsPct: '%' };
    expect([leverOf(sc, 'amount'), leverOf(sc, 'ratePct'), leverOf(sc, 'tenure'), leverOf(sc, 'profitPct'), leverOf(sc, 'salesPct'), leverOf(sc, 'costsPct')])
      .toEqual([40_00_000, NaN, NaN, -10, NaN, NaN]);
    const edge: ScenarioText = { id: 'b', name: 'B', amount: '0', ratePct: '100', tenure: '0', profitPct: '-99.5', salesPct: '+5%' };
    expect([leverOf(edge, 'amount'), leverOf(edge, 'ratePct'), leverOf(edge, 'tenure'), leverOf(edge, 'profitPct'), leverOf(edge, 'salesPct'), leverOf(edge, 'costsPct')])
      .toEqual([NaN, NaN, NaN, -99.5, 5, undefined]);
    expect([leverOf({ ...edge, ratePct: '99.99' }, 'ratePct'), leverOf({ ...edge, ratePct: '0' }, 'ratePct'), leverOf({ ...edge, tenure: ' 84 ' }, 'tenure')]).toEqual([99.99, 0, 84]);
  });

  it('a name keeps at most 40 letters, so 80 with no space never runs out of its card (O17)', () => {
    const long = 'A'.repeat(80), sc = { id: 'sc1', name: 'Scenario 1' };
    expect(NAME_MOST).toBe(40);
    expect(nameKept(long, sc, 0)).toBe('A'.repeat(40));
    expect(nameKept(` ${'B'.repeat(39)} C`, sc, 0)).toBe(`${'B'.repeat(39)}`);
  });

  it('a name holding an ID number shows as its place and is kept without it (IDS1, D-BIZ-39 point 7)', () => {
    const sc = { id: 'sc2', name: 'Plan PAN ABCDE1234F' };
    expect([scenarioName(sc, 1), scenarioName({ ...sc, name: '  ' }, 1), scenarioName({ ...sc, name: 'Longer' }, 1)]).toEqual(['Scenario 2', 'Scenario 2', 'Longer']);
    expect([nameKept('Plan PAN ABCDE1234F', sc, 1), nameKept('ABCDE1234F', sc, 1), nameKept(' Longer ', sc, 1)]).toEqual(['Plan', 'Scenario 2', 'Longer']);
    const v = scenariosOf(door({ scenarios: [{ id: 'a', name: 'PAN ABCDE1234F', ratePct: '11' }] }))!;
    expect(v.rows[0].name).toBe('Scenario 1');
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'ABCDE1234F', ratePct: '11' }] })!;
    expect(r.rows[0].name).toBe('Scenario 1');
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

  it('with a loss every year, profit lower reads worse and higher reads better, by hand', () => {
    // No tax on a loss and no depreciation, so a year's cash available is its PBDIT (the interest added back is the
    // interest paid); its debt service the EMIs in it. The part years (6 EMIs) are the lowest, the cash being negative.
    const e = emiOf(12_00_000, 12, 60), byHand = (p: number) => ({ lowest: p / (6 * e), average: (6 * p) / (60 * e) });
    const w = scenariosOf(door({ cells: { ...door().cells, pbdit: ['-1,00,000'] }, scenarios: [
      { id: 'up', name: 'Up', profitPct: '+20' }, { id: 'down', name: 'Down', profitPct: '-20' },
    ] }))!;
    const [up, down] = w.rows;
    for (const [r, p] of [[w.typed, -1_00_000], [up, -80_000], [down, -1_20_000]] as const) {
      expect(r.lowest?.n).toBeCloseTo(byHand(p).lowest, 9);
      expect(['2026-27', '2031-32']).toContain(r.lowest?.fy);
      expect(r.average).toBe(byHand(p).average.toFixed(2));
    }
    // Worked: as typed −0.6244 and −0.3746; profit 20% higher −0.4995 and −0.2997; 20% lower −0.7493 and −0.4496.
    expect([-1_00_000, -80_000, -1_20_000].map((p) => [byHand(p).lowest.toFixed(4), byHand(p).average.toFixed(4)])).toEqual([
      ['-0.6244', '-0.3746'], ['-0.4995', '-0.2997'], ['-0.7493', '-0.4496'],
    ]);
    expect(down.lowest!.n).toBeLessThan(w.typed.lowest!.n);
    expect(up.lowest!.n).toBeGreaterThan(w.typed.lowest!.n);
  });

  it('a lakh-crore loan works and falls short; a lever that cannot be read is asked again', () => {
    const w = scenariosOf(door({ scenarios: [{ id: 'e', name: 'Huge', amount: '1,00,000 Cr' }, { id: 'f', name: 'Bad', tenure: '7.5', ratePct: 'x' }] }))!;
    const [huge, bad] = w.rows;
    expect(huge.instalment).toBe(`EMI ₹${inIndia(emiOf(1e12, 12, 60), 2)} a month`);
    expect(huge.instalment).toBe('EMI ₹22,24,44,47,684.90 a month');
    expect([huge.meets, huge.needs]).toEqual([false, []]);
    expect(huge.lowest!.n).toBeLessThan(0.001);
    // Marked lever by lever in plain words, never worked around (O17's walk): nothing is read until they read.
    expect(bad.bad).toEqual([{ key: 'ratePct', said: 'type a rate under 100, as 11' }, { key: 'tenure', said: 'type whole months, as 84' }]);
    expect([bad.needs, bad.lowest, bad.instalment]).toEqual([[], undefined, undefined]);
    expect(huge.bad).toBeUndefined();
    const abc = scenariosOf(door({ scenarios: [{ id: 'g', name: 'Abc', ratePct: 'abc', amount: '30 L' }] }))!.rows[0];
    expect([abc.bad, abc.changes.map((c) => c.key)]).toEqual([[{ key: 'ratePct', said: LEVER_FIX.ratePct }], ['amount']]);
  });
});

describe('scenarios on the project report, its worked example', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });

  const worked = (s: ReportState) => { const r = projectReport(inputOf(s)); if ('needs' in r || 'blocked' in r) throw new Error('not worked'); return r; };
  const lower = (r: ReturnType<typeof worked>) => (r.without ? Math.min(r.without.average, r.average as number) : (r.average as number));
  /** The limit by hand (D-UX-112): the first year's sales, 5,000 kg a month at 60% of capacity, at the price; stock at
   * the variable cost, debtors and creditors 30 days each; 75% of stock and debtors less the creditors, below the
   * turnover method's 20% of sales. */
  const limit = (price: number, v: number) => {
    const run = 5_000 * 12 * price * 0.6, need = 0.75 * ((run * v * 30) / 365 + (run * 30) / 365) - (run * v * 30) / 365;
    return Math.min(need, 0.2 * run);
  };

  it('equals the example retyped by hand with each scenario\'s figures', () => {
    const s = reportExample();
    // The example: ₹18 L at 10%, 5 years after a 6-month holiday; two products at ₹220; variable 68%; fixed ₹1 L a month.
    expect([s.loan.amount, s.loan.ratePct, s.years, s.variablePct, s.fixedMonth]).toEqual(['18 L', '10', '5', '68', '1 L']);
    const v = reportScenariosOf({ ...s, scenarios: [
      { id: 'a', name: 'Sales down', salesPct: '-10' }, { id: 'b', name: 'Rate 11', ratePct: '11' },
      { id: 'c', name: 'Longer', tenure: '102' }, { id: 'd', name: 'Smaller', amount: '15 L', costsPct: '+10%' },
    ] })!;
    // Each retyped as a borrower would, the limit worked out from the sales and costs retyped (the example works it out).
    const hand: [string, ReportState][] = [
      ['typed', s],
      ['a', { ...s, products: s.products.map((p) => ({ ...p, price: '198' })) }], // 220 less 10%
      ['b', { ...s, loan: { ...s.loan, ratePct: '11' } }],
      ['c', { ...s, years: '8' }], // 102 months: the 6-month holiday and 96 EMIs
      ['d', { ...s, loan: { ...s.loan, amount: '15 L' }, variablePct: '74.8', fixedMonth: '1,10,000' }], // 68 and 1 L up 10%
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
      ['Sales: as planned → −10%', `Working-capital limit: ₹${inIndia(limit(220, 0.68))} → ₹${inIndia(limit(198, 0.68))}`],
      ['Rate: 10% → 11%'], ['Tenure: 66 months → 102 months'],
      ['Loan: ₹18,00,000 → ₹15,00,000', 'Costs: as planned → +10%', `Working-capital limit: ₹${inIndia(limit(220, 0.68))} → ₹${inIndia(limit(220, 0.748))}`],
    ]);
  });

  it('a sales or costs scenario works the limit again from them, as retyping would; What if keeps it', () => {
    // Worked: 79,20,000 × 30/365 × (0.75 × 1.68 − 0.68) = 3,77,556.16 as planned; at ₹198, 71,28,000 × 30/365 × 0.58 =
    // 3,39,800.55; costs up 10%, 79,20,000 × 30/365 × (0.75 × 1.748 − 0.748) = 3,66,489.86.
    expect([limit(220, 0.68), limit(198, 0.68), limit(220, 0.748)].map((x) => x.toFixed(2))).toEqual(['377556.16', '339800.55', '366489.86']);
    const s = reportExample();
    expect(limitOf(s)).toBeCloseTo(limit(220, 0.68), 6);
    expect(limitOf({ ...s, products: s.products.map((p) => ({ ...p, price: '198' })) })).toBeCloseTo(limit(198, 0.68), 6);
    // A typed limit stays as typed: the scenario then reads as What if's row, the facilities as asked.
    const h: ReportState = { ...s, wcBy: 'typed', wcLimit: String(limitOf(s)) };
    const t = reportScenariosOf({ ...h, scenarios: [{ id: 'a', name: 'Sales', salesPct: '-10' }] })!, what = whatIf(inputOf(h))!.find((x) => x.id === 'sales')!;
    expect(t.rows[0].lowest?.n).toBeCloseTo(what.lowest as number, 12);
    expect(t.rows[0].changes.map((c) => c.key)).toEqual(['salesPct']);
    // Worked out, the smaller limit costs less interest, so the scenario reads above What if's stress on the same sales.
    const w = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Sales', salesPct: '-10' }] })!, stress = whatIf(inputOf(s))!.find((x) => x.id === 'sales')!;
    expect(w.rows[0].lowest!.n).toBeGreaterThan(stress.lowest as number);
  });

  it('the rate a point higher reads as What if does', () => {
    const s = reportExample(), rows = whatIf(inputOf(s))!;
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'b', name: 'Rate', ratePct: '11' }] })!;
    for (const [id, w] of [['b', 'rate']]) {
      const row = v.rows.find((x) => x.id === id)!, what = rows.find((x) => x.id === w)!;
      expect(row.lowest?.n, id).toBeCloseTo(what.lowest as number, 12);
      expect(row.lowest?.fy, id).toBe(what.lowestFy);
    }
  });

  it('a scenario that breaks the benchmark says which, and a tenure inside the holiday is asked again', () => {
    const s = reportExample();
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Sales down', salesPct: '-30' }, { id: 'b', name: 'Short', tenure: '6' }, { id: 'c', name: 'Bad', salesPct: '-100' }] })!;
    const [down, short, bad] = v.rows;
    const r = worked({ ...s, products: s.products.map((p) => ({ ...p, price: '154' })) }); // 220 less 30%, the limit worked from it
    expect(down.lowest?.n).toBeCloseTo(r.lowest?.dscr as number, 9);
    expect(down.meets).toBe(false);
    expect(down.misses).toBeTruthy();
    // Two named at most; the rest counted, so the ladder's line stays short on a phone.
    expect(down.misses).toMatch(/^[^,]+(, [^,]+)?( and \d+ more)?$/);
    expect([short.bad, short.needs, short.lowest]).toEqual([[{ key: 'tenure', said: 'type more months than the holiday of 6' }], [], undefined]);
    expect([bad.bad, bad.needs, bad.lowest]).toEqual([[{ key: 'salesPct', said: 'type a % above −100, as 10 or −10' }], [], undefined]);
    expect(down.bad).toBeUndefined();
    const abc = reportScenariosOf({ ...s, scenarios: [{ id: 'd', name: 'Abc', ratePct: 'abc' }] })!.rows[0];
    expect([abc.bad, abc.lowest]).toEqual([[{ key: 'ratePct', said: 'type a rate under 100, as 11' }], undefined]);
    expect(v.levers.map((l) => [l.key, l.now])).toEqual([['amount', '₹18,00,000'], ['ratePct', '10%'], ['tenure', '66 months'], ['salesPct', undefined], ['costsPct', undefined]]);
  });
});
