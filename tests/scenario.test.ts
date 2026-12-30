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
import { moved, whatIf, whatIfTable } from '../engine/what-if';
import { projectReport, workedLimit, type Report } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { coverageNeed, coverageYear } from '../engine/dscr';
import { months, ScheduleRefused } from '../engine/loan';
import { AMOUNT_RANGE, LEVER_FIX, LEVER_REFUSED, NAME_MOST, groupRatio, leverFix, loanText, minus, plainNumber, signedPct, dropScenario, leverOf, nameKept, newScenario, numberOfScenario, putScenario, scenarioName, type ScenarioText } from '../site/src/worked/scenarios';
import { NO_LENDER, frontDoor, lenderLine, preview, scenariosOf, targetOf, withBorrower, type State } from '../site/src/dscr/model';
import { LenderLines } from '../site/src/dscr/Calculator';
import { boxOf, leftOf } from '../site/src/report/Report';
import { inputOf, limitOf, preview as reportPreview, reportScenariosOf, stressOf, type ReportState } from '../site/src/report/model';
import { reportExample } from '../site/src/report/example';
import { SC, Scenarios, lineOf } from '../site/src/worked/Scenarios';
import { StressDrawer } from '../site/src/report/Cockpit';
import { testsOf } from '../site/src/dscr/answer';
import { statementDoc } from '../site/src/dscr/document';
import { voiceOf } from '../site/src/doc/voice';
import { h as el } from 'preact';
import { renderToString } from 'preact-render-to-string';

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
/** A card's change as it reads: a % lever has no figure before it to strike through (O21's walk of 3765fd9, W7). */
const said = (c: { label: string; was: string; now: string }) => `${c.label}: ${c.was ? `${c.was} → ` : ''}${c.now}`;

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
  // D-POL-25: the average again without a last year of fewer than twelve instalments; the test reads the lower.
  const last = years[years.length - 1], part = n - 12 * (years.length - 1) + 6 < 12, rest = years.slice(0, -1);
  const without = part ? { fy: last.fy, average: rest.reduce((t, y) => t + y.cash, 0) / rest.reduce((t, y) => t + y.service, 0) } : undefined;
  return { e, interest: n * e - p, years, lowest, average, without, judged: without && without.average < average ? without : undefined };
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
    expect([leverOf({ ...edge, ratePct: '40' }, 'ratePct'), leverOf({ ...edge, ratePct: '0.01' }, 'ratePct'), leverOf({ ...edge, tenure: ' 84 ' }, 'tenure')]).toEqual([40, 0.01, 84]);
    // The page's own ranges (O19's review): a rate from 0.01 to 40, a tenure from 3 to 360 months.
    expect(['40.01', '0.009', '0', '99.99'].map((ratePct) => leverOf({ ...edge, ratePct }, 'ratePct'))).toEqual([NaN, NaN, NaN, NaN]);
    expect(['2', '3', '360', '361', '700'].map((tenure) => leverOf({ ...edge, tenure }, 'tenure'))).toEqual([NaN, 3, 360, NaN, NaN]);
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
      // The average the verdict judges: without the last part year when that is the lower (O20's walk, 30-11-2026).
      expect(r.average, id).toBe((h.judged ?? h).average.toFixed(2));
      expect(r.without, id).toBe(h.judged?.fy);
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
      expect(r.instalment, id).toBe(`EMI ₹${inIndia(h.e)} per month`);
      expect(r.interest, id).toBe(`₹${inIndia(h.interest)}`);
    }
    expect([v.typed.instalment, v.typed.interest]).toEqual(['EMI ₹26,693 per month', '₹4,01,600']);
    // Meets only when the lowest year reaches 1.20 and the average 1.50, the last part year left out too (D-POL-25):
    // 94 months averages 1.5082 without its last four EMIs.
    expect([v.typed, ...v.rows].map((r) => r.meets)).toEqual([false, false, false, true, true]);
    expect(v.typed.misses).toBe('the lowest year, the average');
  });

  it('says what each scenario changed from the answers as typed', () => {
    expect(v.rows.map((r) => r.changes.map(said))).toEqual([
      ['Profit: +10%'], ['Rate: 12% → 11%'], ['Tenure: 60 months → 94 months'],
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
      // A true minus, as every other figure on the site (O20's walk). Without the last part year (5 EMIs' cash over 54
      // EMIs) a loss reads higher, so the whole average is judged.
      expect(r.average).toBe(byHand(p).average.toFixed(2).replace('-', '−'));
      expect(r.without).toBeUndefined();
    }
    // Worked: as typed −0.6244 and −0.3746; profit 20% higher −0.4995 and −0.2997; 20% lower −0.7493 and −0.4496.
    expect([-1_00_000, -80_000, -1_20_000].map((p) => [byHand(p).lowest.toFixed(4), byHand(p).average.toFixed(4)])).toEqual([
      ['-0.6244', '-0.3746'], ['-0.4995', '-0.2997'], ['-0.7493', '-0.4496'],
    ]);
    expect(down.lowest!.n).toBeLessThan(w.typed.lowest!.n);
    expect(up.lowest!.n).toBeGreaterThan(w.typed.lowest!.n);
  });

  it('the largest loan the page takes, ₹10,000 Cr, works and falls short; a lever that cannot be read is asked again', () => {
    const w = scenariosOf(door({ scenarios: [{ id: 'e', name: 'Huge', amount: '10,000 Cr' }, { id: 'f', name: 'Bad', tenure: '7.5', ratePct: 'x' }] }))!;
    const [huge, bad] = w.rows;
    // Worked again: the closed form, and the balance run month by month to nil (₹0.0003 left), each ₹2,22,44,44,768.49, shown to the rupee (POL3).
    expect(huge.instalment).toBe(`EMI ₹${inIndia(emiOf(1e11, 12, 60))} per month`);
    expect(huge.instalment).toBe('EMI ₹2,22,44,44,768 per month');
    expect([huge.meets, huge.needs]).toEqual([false, []]);
    expect(huge.lowest!.n).toBeLessThan(0.001);
    // Marked lever by lever in plain words, never worked around (O17's walk): nothing is read until they read. The tenure's
    // most is 354 months: drawn in October 2026, the 30 years the page projects end in March 2056 (6 + 29 × 12).
    expect(bad.bad).toEqual([{ key: 'ratePct', said: 'type the rate as a number, as 11' }, { key: 'tenure', said: 'type whole months from 3 to 354, as 84' }]);
    expect([bad.needs, bad.lowest, bad.instalment]).toEqual([[], undefined, undefined]);
    expect(huge.bad).toBeUndefined();
    const abc = scenariosOf(door({ scenarios: [{ id: 'g', name: 'Abc', ratePct: 'abc', amount: '30 L' }] }))!.rows[0];
    expect([abc.bad, abc.changes.map((c) => c.key)]).toEqual([[{ key: 'ratePct', said: 'type the rate as a number, as 11' }], ['amount']]);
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
    const run = 5_000 * 12 * price * 0.6, need = 0.75 * ((run * v * 30) / 365 + (run * 30) / 365 - (run * v * 30) / 365);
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
    const loan = (p: number, rate: number, n: number) => [`EMI ₹${inIndia(emiOf(p, rate, n))} per month`, `₹${inIndia(n * emiOf(p, rate, n) - p + (6 * p * rate) / 1200)}`];
    expect([v.typed, ...v.rows].map((r) => [r.instalment, r.interest])).toEqual([
      loan(18_00_000, 10, 60), loan(18_00_000, 10, 60), loan(18_00_000, 11, 60), loan(18_00_000, 10, 96), loan(15_00_000, 10, 60),
    ]);
    expect([v.typed, ...v.rows].map((r) => r.instalment)).toEqual([
      'EMI ₹38,245 per month', 'EMI ₹38,245 per month', 'EMI ₹39,136 per month', 'EMI ₹27,313 per month', 'EMI ₹31,871 per month', // 38,244.68, 39,136.36, 27,313.495, 31,870.57 to the rupee (POL3)
    ]);
    expect(v.typed.interest).toBe('₹5,84,681'); // 60 × 38,244.68 − 18,00,000 + 6 × 15,000
    expect(v.rows.map((r) => r.changes.map(said))).toEqual([
      ['Sales: −10%', `Working-capital limit: ₹${inIndia(limit(220, 0.68))} → ₹${inIndia(limit(198, 0.68))}`],
      ['Rate: 10% → 11%'], ['Tenure: 66 months → 102 months'],
      // Costs up raise the stock and the creditors by the same 30 days, so the limit stays and its line is left out (D-POL-86).
      ['Loan: ₹18,00,000 → ₹15,00,000', 'Costs: +10%'],
    ]);
  });

  it('a sales scenario works the limit again from them, as retyping would; What if keeps it', () => {
    // Worked: 75% of stock and debtors less creditors (D-POL-86), stock and creditors both 30 days of the variable costs:
    // 0.75 × 79,20,000 × 30/365 = 4,88,219.18 as planned, whatever the costs; at ₹198, 0.75 × 71,28,000 × 30/365 = 4,39,397.26.
    expect([limit(220, 0.68), limit(198, 0.68), limit(220, 0.748)].map((x) => x.toFixed(2))).toEqual(['488219.18', '439397.26', '488219.18']);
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

  it('a scenario that breaks the benchmark says which, and a tenure within the moratorium is asked again', () => {
    const s = reportExample();
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Sales down', salesPct: '-30' }, { id: 'b', name: 'Short', tenure: '6' }, { id: 'c', name: 'Bad', salesPct: '-100' }] })!;
    const [down, short, bad] = v.rows;
    const r = worked({ ...s, products: s.products.map((p) => ({ ...p, price: '154' })) }); // 220 less 30%, the limit worked from it
    expect(down.lowest?.n).toBeCloseTo(r.lowest?.dscr as number, 9);
    expect(down.meets).toBe(false);
    expect(down.misses).toBeTruthy();
    // Two named at most; the rest counted, so the ladder's line stays short on a phone.
    expect(down.misses).toMatch(/^[^,]+(, [^,]+)?( and \d+ more)?$/);
    expect([short.bad, short.needs, short.lowest]).toEqual([[{ key: 'tenure', said: 'type more months than the moratorium of 6' }], [], undefined]);
    expect([bad.bad, bad.needs, bad.lowest]).toEqual([[{ key: 'salesPct', said: 'type a % above −100, as 10 or −10' }], [], undefined]);
    expect(down.bad).toBeUndefined();
    const abc = reportScenariosOf({ ...s, scenarios: [{ id: 'd', name: 'Abc', ratePct: 'abc' }] })!.rows[0];
    expect([abc.bad, abc.lowest]).toEqual([[{ key: 'ratePct', said: 'type the rate as a number, as 11' }], undefined]);
    expect(v.levers.map((l) => [l.key, l.now])).toEqual([['amount', '₹18,00,000'], ['ratePct', '10%'], ['tenure', '66 months'], ['salesPct', undefined], ['costsPct', undefined]]);
  });
});

describe('O19\'s review (30-11-2026)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });

  /** The report example's first year, 2027-28, by hand apart from the engine: sales 5,000 kg a month × 12 × 60% at the
   * price; variable 68%, fixed ₹12,00,000; the holiday's six months of interest (18,00,000 × the rate ÷ 12 × 6) go into
   * the building and machinery by their cost, 6 : 20 (SIM1p, D-POL-47; no preliminary write-off now), so depreciation is
   * 15% of (₹20,00,000 + 20/26 of it) and 10% of (₹6,00,000 + 6/26 of it), a full year in the books and for the tax (sales
   * start in April); the EMI over 60 months and the year's interest month by month; the working-capital limit (D-UX-112)
   * at the loan's rate; tax 31.2%. Cash available adds back depreciation and the term loan's interest, against twelve
   * EMIs. */
  const firstYear = (price: number, rate: number) => {
    const sales = 5_000 * 12 * 0.6 * price, variable = sales * 0.68, ebitda = sales - variable - 12_00_000;
    const r = rate / 1200, emi = (18_00_000 * r) / (1 - (1 + r) ** -60);
    let left = 18_00_000, interest = 0;
    for (let m = 0; m < 12; m++) { const i = left * r; interest += i; left -= emi - i; }
    const holiday = 18_00_000 * r * 6, dep = 0.15 * (20_00_000 + (holiday * 20) / 26) + 0.1 * (6_00_000 + (holiday * 6) / 26);
    const limit = 0.75 * ((sales * 30) / 365 + (variable * 30) / 365 - (variable * 30) / 365);
    const pbt = ebitda - dep - interest - (limit * rate) / 100;
    return (pbt * (1 - 0.312) + dep + interest) / (12 * emi);
  };

  it('point 2: the report\'s rate and sales scenarios equal their first year worked by hand', () => {
    // Worked: as planned, holiday interest ₹90,000, depreciation ₹3,72,461.54, PBT ₹7,46,262.99, cash available
    // ₹10,52,744.03 over 12 × ₹38,244.68: 2.2939; rate 11%, EMI ₹39,136.36, interest ₹1,83,878, holiday interest ₹99,000,
    // depreciation ₹3,73,707.69, limit interest ₹53,704, cash available ₹10,55,085.45: 2.2466; sales 10% lower (₹198),
    // EBITDA ₹10,80,960, limit ₹4,39,397, PBT ₹4,97,705.19, cash available ₹8,81,736.26: 1.9213.
    expect([firstYear(220, 10), firstYear(220, 11), firstYear(198, 10)].map((x) => x.toFixed(4))).toEqual(['2.2939', '2.2466', '1.9213']);
    const v = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'b', name: 'Rate 11', ratePct: '11' }, { id: 'a', name: 'Sales down', salesPct: '-10' }] })!;
    const [rate, sales] = v.rows;
    expect([v.typed.lowest?.fy, rate.lowest?.fy, sales.lowest?.fy]).toEqual(['2027-28', '2027-28', '2027-28']);
    expect(v.typed.lowest?.n).toBeCloseTo(firstYear(220, 10), 6);
    expect(rate.lowest?.n).toBeCloseTo(firstYear(220, 11), 6);
    expect(sales.lowest?.n).toBeCloseTo(firstYear(198, 10), 6);
  });

  it('point 1: costs past the sales are worked as a loss on every sale and fall short, never refused (FIND3)', () => {
    // 68% up 60% is 108.8% of sales: each ₹100 sold loses ₹8.80 before any fixed cost. FIND3 (F5fa2): the engine works it
    // and gives the verdict, where it once refused the Costs box; the limit follows the costs, as any lever's.
    expect(68 * 1.6).toBeGreaterThan(100);
    const s = reportExample();
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Costs', costsPct: '60' }, { id: 'b', name: 'Both', amount: '15 L', costsPct: '+60%' }] })!;
    for (const r of v.rows) {
      expect([r.bad, r.needs, r.meets], r.id).toEqual([undefined, [], false]);
      expect(r.lowest!.n, r.id).toBeLessThan(0);
    }
    // A rate or a tenure the schedule cannot work (70% threw, and 700 months) is asked again, never worked or thrown: the
    // page's own ranges (RATE_RANGE, TENURE_RANGE).
    const high = reportScenariosOf({ ...s, scenarios: [{ id: 'd', name: 'High', ratePct: '70', amount: '15 L' }, { id: 'e', name: 'Long', tenure: '700' }] })!.rows;
    expect(high.map((r) => [r.bad, r.needs, r.lowest])).toEqual([[[{ key: 'ratePct', said: LEVER_FIX.ratePct }], [], undefined], [[{ key: 'tenure', said: LEVER_FIX.tenure }], [], undefined]]);
    // The top of each works: 40% and 360 months.
    const top = reportScenariosOf({ ...s, scenarios: [{ id: 'f', name: 'Top rate', ratePct: '40' }, { id: 'g', name: 'Top tenure', tenure: '360' }] })!.rows;
    expect(top.map((r) => [r.bad, r.needs, r.lowest === undefined])).toEqual([[undefined, [], false], [undefined, [], false]]);
    // 47% up is 99.96%: the engine still works it, and it falls short.
    const near = reportScenariosOf({ ...s, scenarios: [{ id: 'c', name: 'Near', costsPct: '47' }] })!.rows[0];
    expect(near.bad).toBeUndefined();
    expect(near.meets).toBe(false);
  });

  it('point 1 on the DSCR: a lever past the page\'s own range is asked again, the others kept, and nothing throws', () => {
    // The schedule works rates to 60% only (engine/schedule.ts) and threw at 70, live as the rate was typed. The rate is
    // read as the page's own box reads it, 0.01 to 40: past it the rate is marked, and the loan of ₹11 L is kept.
    for (const ratePct of ['99.99', '70', '40.01']) {
      const w = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', ratePct, amount: '11 L' }] }))!.rows[0];
      expect([w.bad, w.needs, w.lowest], ratePct).toEqual([[{ key: 'ratePct', said: LEVER_FIX.ratePct }], [], undefined]);
      expect(w.changes.map((c) => c.key), ratePct).toEqual(['amount']);
    }
    // Drawn in October 2026, the page projects 30 years to March 2056: the most is 354 months (O20's review of d7c1cd9).
    const long = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', tenure: '700' }] }))!.rows[0];
    expect(long.bad).toEqual([{ key: 'tenure', said: 'type whole months from 3 to 354, as 84' }]);
    // 40% and 300 months are worked.
    for (const sc of [{ id: 'a', name: 'A', ratePct: '40' }, { id: 'b', name: 'B', tenure: '300' }]) {
      const r = scenariosOf(door({ scenarios: [sc] }))!.rows[0];
      expect([r.bad, r.needs, r.lowest === undefined], sc.id).toEqual([undefined, [], false]);
    }
    // 360 months drawn in October 2026 run into 2056-57, past the 30 years the page projects: the tenure is marked with
    // what to type (O20's walk, 30-11-2026), never the engine's ask for a year the page cannot take.
    const page = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', tenure: '360' }] }))!.rows[0];
    expect([page.bad, page.needs, page.lowest]).toEqual([[{ key: 'tenure', said: 'type a shorter tenure, at most 354 months: the loan would run into 2056-57, past the 30 years the page projects' }], [], undefined]);
  });

  it('point 3: a rate typed small shows as typed, never "1e-7"; below the page\'s 0.01 it is asked again', () => {
    // At 0.0000001% the engine's own check withheld the figures (its closed form loses precision near nil), as the page's
    // box never lets it: the scenario reads the rate as the box does, from 0.01.
    const d = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', ratePct: '0.0000001' }, { id: 'b', name: 'B', ratePct: '0.01' }] }))!.rows;
    expect([d[0].bad, d[0].needs, d[0].lowest]).toEqual([[{ key: 'ratePct', said: LEVER_FIX.ratePct }], [], undefined]);
    expect(d[1].changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Rate: 12% → 0.01%']);
    // 0.01% works. Worked again: EMI ≈ (P ÷ n)(1 + r(n + 1) ÷ 2) = 20,000 × (1 + 0.01 ÷ 1200 × 30.5) = 20,005.08.
    expect([d[1].bad, d[1].needs]).toEqual([undefined, []]);
    expect(d[1].instalment).toBe(`EMI ₹${inIndia(emiOf(12_00_000, 0.01, 60))} per month`);
    expect(d[1].instalment).toBe('EMI ₹20,005 per month');
    // The report the same. Worked again: 18,00,000 ÷ 60 × (1 + 0.01 ÷ 1200 × 30.5) = 30,007.63.
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'b', name: 'B', ratePct: '0.0000001' }, { id: 'c', name: 'C', ratePct: '0.01' }] })!.rows;
    expect([r[0].bad, r[0].needs, r[0].lowest]).toEqual([[{ key: 'ratePct', said: LEVER_FIX.ratePct }], [], undefined]);
    expect(r[1].changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Rate: 10% → 0.01%']);
    expect([r[1].bad, r[1].needs]).toEqual([undefined, []]);
    expect(r[1].instalment).toBe(`EMI ₹${inIndia(emiOf(18_00_000, 0.01, 60))} per month`);
    expect(r[1].instalment).toBe('EMI ₹30,008 per month'); // 30,007.63 to the rupee (POL3)
    // Plain digits, whatever the figure: never e-notation.
    expect([plainNumber(1e-7), plainNumber(0.01), plainNumber(1e21)]).toEqual(['0.0000001', '0.01', '1000000000000000000000']);
  });

  it('point 4: a loan under ₹1 is asked again; ₹1 reads', () => {
    expect([leverOf({ id: 'a', name: 'A', amount: '0.4' }, 'amount'), leverOf({ id: 'a', name: 'A', amount: '1' }, 'amount')]).toEqual([NaN, 1]);
    const r = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', amount: '0.4' }] }))!.rows[0];
    expect([r.bad, r.lowest]).toEqual([[{ key: 'amount', said: 'type an amount of at least ₹1, as 40 L or 40,00,000' }], undefined]);
  });

  it('point 5: with more new loans than one, the card and the sheet say the levers move the first', () => {
    const s = door();
    const v = scenariosOf(door({ newLoans: [{ ...s.loan, amount: '5 L' }], scenarios: [{ id: 'a', name: 'A', amount: '10 L', ratePct: '11' }] }))!;
    expect(v.rows[0].changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['New term loan 1: amount: ₹12,00,000 → ₹10,00,000', 'New term loan 1: rate: 12% → 11%']);
    expect(v.levers.slice(0, 3).map((l) => l.label)).toEqual(['New term loan 1: amount', 'New term loan 1: rate', 'New term loan 1: tenure']);
    expect(v.levers[0].hint).toMatch(/the other new loans stay as typed$/);
    // One new loan: the plain labels.
    expect(scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', amount: '10 L' }] }))!.levers[0].label).toBe('Loan');
  });
});

describe('O20\'s review (30-11-2026)', () => {
  it('A: the card shows the rate worked, never the text typed; the field keeps the text', () => {
    // "1,1" reads as 11 (the comma a lakh's), and is worked at 11%: the card said "12% → 1,1%" (O20).
    const typed = ['1,1', 'Rs 11', '11.', '011.00'];
    const d = scenariosOf(door({ scenarios: typed.map((ratePct, i) => ({ id: `s${i}`, name: `S${i}`, ratePct })) }))!.rows;
    expect(d.map((r) => r.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`))).toEqual(typed.map(() => ['Rate: 12% → 11%']));
    // Worked at 11%: EMI 12,00,000 × r ÷ (1 − (1 + r)^−60), r = 11 ÷ 1200, ₹26,090.91, as case S's rate scenario.
    for (const r of d) expect(r.instalment).toBe(`EMI ₹${inIndia(emiOf(12_00_000, 11, 60))} per month`);
    expect(d[0].instalment).toBe('EMI ₹26,091 per month');
    const r = reportScenariosOf({ ...reportExample(), scenarios: typed.map((ratePct, i) => ({ id: `s${i}`, name: `S${i}`, ratePct })) })!.rows;
    expect(r.map((x) => x.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`))).toEqual(typed.map(() => ['Rate: 10% → 11%']));
    // The report's at 11%: 18,00,000 over 60 EMIs after the holiday, ₹39,136.36.
    for (const x of r) expect(x.instalment).toBe(`EMI ₹${inIndia(emiOf(18_00_000, 11, 60))} per month`);
    expect(r[0].instalment).toBe('EMI ₹39,136 per month'); // 39,136.36 to the rupee (POL3)
  });

  it('B: a loan past the page\'s own ₹10,000 Cr is asked again, as the page\'s box asks it', () => {
    expect(AMOUNT_RANGE).toEqual([1, 1e11]);
    expect(['10,000 Cr', '10,000.01 Cr', '1,00,000 Cr'].map((amount) => leverOf({ id: 'a', name: 'A', amount }, 'amount'))).toEqual([1e11, NaN, NaN]);
    expect(LEVER_FIX.amount).toBe('type an amount up to 10,000 Cr, as 40 L or 40,00,000');
    const d = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', amount: '1,00,000 Cr' }] }))!.rows[0];
    expect([d.bad, d.lowest, d.instalment]).toEqual([[{ key: 'amount', said: LEVER_FIX.amount }], undefined, undefined]);
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'A', amount: '1,00,000 Cr' }] })!.rows[0];
    expect([r.bad, r.lowest, r.instalment]).toEqual([[{ key: 'amount', said: LEVER_FIX.amount }], undefined, undefined]);
  });

  it('C: the schedule refuses terms past its bounds by its own error, which alone the scenarios read as a refusal', () => {
    // Every other error goes through `tried` (dscr/model.ts) and `engine` (report/model.ts) as a fault, never a lever.
    const terms = { amount: 10_00_000, ratePct: 70, disbursed: '2026-10', moratoriumMonths: 0, instalments: 60, frequency: 'monthly' as const, style: 'emi' as const };
    expect(() => months(terms)).toThrow(ScheduleRefused);
    expect(() => months({ ...terms, ratePct: 12 })).not.toThrow();
  });
});

describe('O20\'s walk (30-11-2026)', () => {
  const lines = (v: { changes: { label: string; was: string; now: string }[] }) => v.changes.map(said);

  it('2: the DSCR\'s ladder says the average the test judges, and the year it leaves out', () => {
    // Case S as typed: 1.2381 with the last part year (six EMIs in 2031-32), 1.1597 without it; the test reads the lower.
    const v = scenariosOf(door())!, h = caseS(4_50_000, 12_00_000, 12, 60);
    expect([h.average.toFixed(4), h.without!.fy, h.without!.average.toFixed(4)]).toEqual(['1.2381', '2031-32', '1.1597']);
    expect([v.typed.average, v.typed.without]).toEqual(['1.16', '2031-32']);
    expect(SC.said(v.typed)).toBe('average 1.16 without 2031-32, lowest in 2030-31; misses: the lowest year, the average');
    // 94 months: 1.6111 whole, 1.5082 without 2034-35's four EMIs; ₹11 L over 81: 1.6371 whole, 1.5001 without 2033-34.
    const w = scenariosOf(door({ scenarios: [{ id: 'c', name: 'Longer', tenure: '94' }, { id: 'd', name: 'Less', amount: '11 L', tenure: '81' }] }))!.rows;
    const c = caseS(4_50_000, 12_00_000, 12, 94), d = caseS(4_50_000, 11_00_000, 12, 81);
    expect([c, d].map((x) => [x.average.toFixed(4), x.judged!.fy, x.judged!.average.toFixed(4)])).toEqual([['1.6111', '2034-35', '1.5082'], ['1.6371', '2033-34', '1.5001']]);
    expect(w.map((r) => [r.average, r.without, r.meets])).toEqual([['1.51', '2034-35', true], ['1.50', '2033-34', true]]);
  });

  it('3: the report names the ratio that fails, and keeps the DSCR\'s bar and figure out of the warning colour', () => {
    // Loan 25 L over 84 months, and the 18 L over 120: the DSCR meets both its benchmarks, net fixed assets ÷ term loan
    // falls short (O20: "Lowest 2.09 … falls short of the benchmark" with a red ✕ beside 2.09).
    const s = reportExample();
    const v = reportScenariosOf({ ...s, scenarios: [{ id: 'a', name: 'Big', amount: '25 L', tenure: '84' }, { id: 'b', name: 'Long', tenure: '120' }] })!;
    for (const r of v.rows) {
      expect([r.meets, r.dscrMeets, r.misses], r.id).toEqual([false, true, 'assets to loan']);
      expect(r.lowest!.n, r.id).toBeGreaterThanOrEqual(v.level!);
      expect(SC.reading(r), r.id).toMatch(/: the DSCR meets the benchmark; misses: assets to loan\.$/);
      const line = lineOf(r, false, () => [])!;
      expect([line.short, line.saidShort, line.meets, line.verdict], r.id).toEqual([false, true, undefined, 'misses']);
    }
    // A scenario whose DSCR misses keeps the warning colour and its ✕. With 30% less sales the cash falls too, and the current
    // ratio, the next year's principal among its liabilities (CONV2, D-POL-74), leads the misses; the lowest year is among the
    // 2 more.
    const low = reportScenariosOf({ ...s, scenarios: [{ id: 'c', name: 'Down', salesPct: '-30' }] })!.rows[0];
    expect([low.meets, low.dscrMeets]).toEqual([false, false]);
    expect(SC.reading(low)).toMatch(/: falls short of the benchmark; misses: the current ratio, the average DSCR and 2 more\.$/);
    expect(lineOf(low, false, () => [])!.meets).toBe(false);
  });

  it('4: a tenure past the page\'s years says what to type; the engine\'s words are made and read in one place', () => {
    expect(coverageYear(coverageNeed('2056-57'))).toBe('2056-57');
    expect(coverageYear('Projections for 2056-57')).toBeUndefined();
    // The last EMI of 360 from October 2026 falls in September 2056, in 2056-57: 30 years after 2026-27, the first.
    const r = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', tenure: '360' }, { id: 'b', name: 'B', tenure: '348' }] }))!.rows;
    expect(r[0].bad).toEqual([{ key: 'tenure', said: 'type a shorter tenure, at most 354 months: the loan would run into 2056-57, past the 30 years the page projects' }]);
    // 348 ends in September 2055, in 2055-56, the 30th year: worked.
    expect([r[1].bad, r[1].needs, r[1].lowest === undefined]).toEqual([undefined, [], false]);
  });

  it('5: negatives read with a true minus', () => {
    expect([minus('-14.42'), minus('14.42'), minus('−0.37')]).toEqual(['−14.42', '14.42', '−0.37']);
    // The report's DSCR in a year of loss: sales 90% down.
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'A', salesPct: '-90' }] })!.rows[0];
    expect(r.lowest!.n).toBeLessThan(0);
    expect(r.lowest!.text.startsWith('−')).toBe(true);
    expect(r.lowest!.text).not.toContain('-');
  });

  it('6: a tiny change shows as worked, never rounded to none', () => {
    expect([signedPct(0.0000001), signedPct(-0.0000001), signedPct(10), signedPct(-2.5)]).toEqual(['+0.0000001%', '−0.0000001%', '+10%', '−2.5%']);
    // 18.0000001 L is ₹18,00,000.01: one paisa more.
    expect([loanText(18_00_000), loanText(18.0000001 * 1e5), loanText(12_00_000.5)]).toEqual(['₹18,00,000', '₹18,00,000.01', '₹12,00,000.50']);
    const d = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', amount: '12.0000001 L' }, { id: 'b', name: 'B', ratePct: '12.0000001' }, { id: 'c', name: 'C', profitPct: '0.0000001' }] }))!.rows;
    expect(d.map(lines)).toEqual([['Loan: ₹12,00,000 → ₹12,00,000.01'], ['Rate: 12% → 12.0000001%'], ['Profit: +0.0000001%']]);
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'A', costsPct: '0.0000001' }, { id: 'b', name: 'B', salesPct: '−0.0000001' }, { id: 'c', name: 'C', amount: '18.0000001 L' }] })!.rows;
    // The limit moves by less than a rupee, so its line is left out.
    expect(r.map(lines)).toEqual([['Costs: +0.0000001%'], ['Sales: −0.0000001%'], ['Loan: ₹18,00,000 → ₹18,00,000.01']]);
  });

  it('7: on the report higher costs move the worked limit only by the days the stock is held beyond the creditors', () => {
    // The first year at its full rate: 12 × (3,000 + 2,000) kg × ₹220 × 60% = ₹79,20,000. Stock and creditors are 30 days
    // of the variable costs, debtors 30 days of the sales. The limit is 75% of stock and debtors less creditors (D-POL-86):
    // with the two alike, 0.75 × 79,20,000 × 30 ÷ 365 at any cost; with creditors of 15 days, 0.75 × 79,20,000 × (30 + 15 × v)
    // ÷ 365, v the variable costs' share. 68%, ×1.15 = 78.2%, ×1.47 = 99.96%.
    const run = 12 * 5_000 * 220 * 0.6, need = (v: number) => (0.75 * run * (30 + 15 * v)) / 365;
    expect([need(0.68), need(0.782), need(0.9996)].map((n) => n.toFixed(2))).toEqual(['654213.70', '679112.88', '732231.12']);
    const even = inputOf({ ...reportExample(), loan: { ...reportExample().loan, ratePct: '13' } }), x = { ...even, days: { ...even.days, creditors: 15 } } as typeof even;
    for (const c of [0, 15, 47]) expect(workedLimit(moved(even, { costsPct: c }))!.limit, String(c)).toBeCloseTo((0.75 * run * 30) / 365, 6);
    for (const [c, v] of [[0, 0.68], [15, 0.782], [47, 0.9996]]) expect(workedLimit(moved(x, { costsPct: c }))!.limit, String(c)).toBeCloseTo(need(v), 6);
    const s = reportExample(), r = reportScenariosOf({ ...s, days: { ...s.days, creditors: '15' }, scenarios: [{ id: 'a', name: 'A', ratePct: '13', costsPct: '15' }, { id: 'b', name: 'B', ratePct: '13', costsPct: '47' }] })!.rows;
    expect(r.map((x) => x.changes.find((c) => c.key === 'wcLimit')).map((c) => `${c?.was} → ${c?.now}`)).toEqual(['₹6,54,214 → ₹6,79,113', '₹6,54,214 → ₹7,32,231']);
  });
});

describe('O20\'s review of d7c1cd9 (30-11-2026)', () => {
  it('5: a scenario missing only the average keeps its lowest year, which meets its own line, in ink with no mark', () => {
    // ₹8 L at 12% over 48 months on case S: by the closed forms the lowest year is 1.2610 against 1.2, the average the
    // test judges 1.4726 against 1.5 (O20: "Loan 14 L … 1.28, passing its 1.25 line, red with ✕").
    const h = caseS(4_50_000, 8_00_000, 12, 48);
    expect([h.lowest.dscr.toFixed(4), (h.judged ?? h).average.toFixed(4)]).toEqual(['1.2610', '1.4726']);
    const r = scenariosOf(door({ scenarios: [{ id: 'a', name: 'Less', amount: '8 L', tenure: '48' }] }))!.rows[0];
    expect(r.lowest!.n).toBeCloseTo(h.lowest.dscr, 6);
    expect([r.meets, r.lowMeets, r.misses]).toEqual([false, true, 'the average']);
    const line = lineOf(r, false, () => [])!;
    expect([line.short, line.saidShort, line.meets, line.verdict]).toEqual([false, true, undefined, 'misses']);
    expect(SC.said(r)).toMatch(/misses: the average$/);
    // The case as typed misses the lowest year too: red with ✕.
    const typed = scenariosOf(door())!.typed, t = lineOf(typed, true, () => [])!;
    expect([typed.lowMeets, t.short, t.meets]).toEqual([false, true, false]);
    // The DSCR's bank tests ladder reads the same test (LenderLines): the case's line meets its lowest-year line alone.
    const st = door({ loan: { ...door().loan, amount: '8,00,000', instalments: '48' } }), q = preview(st, { light: true });
    const l = lenderLine('Promoters', q.scenario!, targetOf(st))!;
    expect([l.meets, l.lowMeets, l.below]).toEqual([false, true, false]);
  });

  it('1: the report\'s What if rows that miss another ratio keep a lowest year that meets its own line', () => {
    // The rows of the engine's own ladder (what-if.ts): a row whose misses leave out the lowest year has a lowest DSCR at or
    // above its benchmark, so its figure and bar stay in ink (O20: "Costs 10% higher — Misses interest cover", 1.32 red).
    // The example draws its loan in today's month (simple mode), so the day is now set: 15-10-2026, as the report's own
    // tests, where O20's row is. (Run on the real day it moved: since the holiday's interest went into the assets,
    // D-POL-47, a loan drawn in December 2026 or later has a holiday too short for costs 10% higher to miss interest
    // cover, and no row missed a ratio but the lowest year; the test had nothing left to test.)
    // By hand, 2027-28 at costs 10% higher (variable 74.8%, fixed 13,20,000; the limit held at 4,88,219.18): PBDIT
    // 79,20,000 × 25.2% − 13,20,000 = 6,75,840; depreciation 3,72,461.54 (the 90,000 of the six months' holiday in the
    // building and machinery, 6 : 20, at 10% and 15%); term-loan interest 1,66,853.55, working capital 48,821.92. Interest
    // cover (6,75,840 − 3,72,461.54) ÷ (1,66,853.55 + 48,821.92) = 3,03,378.46 ÷ 2,15,675.47 = 1.4066, under 1.50. PBT
    // 87,702.99, tax 31.2% 27,363.33; cash available 60,339.66 + 3,72,461.54 + 1,66,853.55 = 5,99,654.75 ÷ 4,58,936.17 =
    // 1.3066, over 1.25. The current ratio misses too (CONV2, D-POL-74): the limit 4,88,219.18, creditors 30 days of 74.8% of
    // 79,20,000 = 4,86,917.26 and the next year's principal, instalments 13 to 24 of 18 L at 10% over 60, 3,22,667.48:
    // 12,97,803.92; debtors 6,50,958.90 and stock 4,86,917.26 (stock and creditors rise together, so the gap, the limit and
    // the margin stay); the cash, as planned's 5,93,807.86 less the profit lost, 6,58,560 × 68.8% = 4,53,089.28, is
    // 1,40,718.58: (11,37,876.16 + 1,40,718.58) ÷ 12,97,803.92 = 0.98520, under 1.10.
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    try {
      const rows = whatIf(inputOf(reportExample()))!;
      const other = rows.filter((r) => r.misses.length && !r.misses.includes('dscrLowest'));
      expect(other.length).toBeGreaterThan(0);
      for (const r of other) expect(r.lowest!, r.id).toBeGreaterThanOrEqual(1.25);
      for (const r of rows.filter((x) => x.misses.includes('dscrLowest'))) expect(r.lowest!, r.id).toBeLessThan(1.25);
      const costs = rows.find((r) => r.id === 'costs')!;
      expect(costs.misses).toEqual(['currentRatio', 'interestCover']);
      const P = 1800000, i = 10 / 1200, emi = (P * i) / (1 - (1 + i) ** -60), left = (j: number) => P * (1 + i) ** j - (emi * ((1 + i) ** j - 1)) / i;
      const st = (7920000 * 0.748 * 30) / 365, cl = 488219.18 + st + left(12) - left(24), ca = (7920000 * 30) / 365 + st;
      expect((left(12) - left(24)).toFixed(2)).toBe('322667.48');
      expect(((ca + 593807.86 - 658560 * 0.688) / cl).toFixed(5)).toBe('0.98520');
      const up = moved(inputOf(reportExample()), { costsPct: 10 });
      expect(diagnose(projectReport(up) as Report, up).checks.find((c) => c.id === 'currentRatio')!.worst).toBeCloseTo((ca + 593807.86 - 658560 * 0.688) / cl, 6);
      expect(costs.lowest!).toBeCloseTo(599654.75 / 458936.17, 6);
      expect(((675840 - 372461.54) / (166853.55 + 48821.92)).toFixed(4)).toBe('1.4066');
    } finally { vi.useRealTimers(); }
  });

  it('4: the report\'s card names the ratio that falls short', () => {
    expect([SC.missesWhat('assets to loan'), SC.missesWhat()]).toEqual(['Falls short: assets to loan', 'Falls short']);
  });

  it('7: each refusal says its own reason', () => {
    // Below ₹1 is told the least, on both pages.
    const tiny = { id: 'a', name: 'A', amount: '0.0000001 L' };
    expect(leverFix(tiny, 'amount')).toBe('type an amount of at least ₹1, as 40 L or 40,00,000');
    expect(scenariosOf(door({ scenarios: [tiny] }))!.rows[0].bad).toEqual([{ key: 'amount', said: leverFix(tiny, 'amount') }]);
    expect(reportScenariosOf({ ...reportExample(), scenarios: [tiny] })!.rows[0].bad).toEqual([{ key: 'amount', said: leverFix(tiny, 'amount') }]);
    // Past the top, the most; not a number, that it needs one (O21's walk of 3765fd9, W6).
    expect([leverFix({ id: 'a', name: 'A', amount: '1,00,000 Cr' }, 'amount'), leverFix({ id: 'a', name: 'A', amount: 'x' }, 'amount')]).toEqual([LEVER_FIX.amount, 'type the amount as a number, as 40 L or 40,00,000']);
    // The report: ₹1,000 Cr is within the page's range, but the loan, subsidy and unsecured loans pass the project's cost.
    const big = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'A', amount: '1000 Cr' }] })!.rows[0];
    expect(big.bad).toEqual([{ key: 'amount', said: 'The term loan, subsidy and unsecured loans come to more than the cost of the project' }]);
    // The DSCR's tenure: drawn in October 2026, 354 months end in March 2056, the last of the 30 years (2055-56); 355 run
    // into 2056-57. A loan drawn in April takes the whole 360.
    const d = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', tenure: '354' }, { id: 'b', name: 'B', tenure: '355' }] }))!.rows;
    expect([d[0].bad, d[0].lowest === undefined]).toEqual([undefined, false]);
    expect(d[1].bad).toEqual([{ key: 'tenure', said: 'type a shorter tenure, at most 354 months: the loan would run into 2056-57, past the 30 years the page projects' }]);
    const a = scenariosOf(door({ loan: { ...door().loan, disbursed: '2026-04' }, scenarios: [{ id: 'a', name: 'A', tenure: '700' }, { id: 'b', name: 'B', tenure: '360' }] }))!.rows;
    expect([a[0].bad, a[1].bad, a[1].lowest === undefined]).toEqual([[{ key: 'tenure', said: LEVER_FIX.tenure }], undefined, false]);
  });
});

describe('O21\'s review of 3765fd9 (30-11-2026)', () => {
  it('A: a What if case the engine cannot work reads as not worked out, with the engine\'s reason, never as meeting', () => {
    // The rate at 59.5%: 1 and 2 points higher pass the 60% the schedule works (engine/schedule.ts), which the engine
    // refuses (rule 14). O21: "Costs 10% higher" and "All three at once" read "Meets every benchmark" ✓ beside "—" when
    // costs passed the sales; FIND3 works those as a loss on every sale, so the rate is the case the engine cannot work.
    expect(59.5 + 1).toBeGreaterThan(60);
    const x = inputOf({ ...reportExample(), loan: { ...reportExample().loan, ratePct: '59.5' } })!;
    const t = whatIfTable(x)!;
    const need = 'The term loan: its interest rate, 60% per year at most';
    for (const id of ['rate', 'rate2', 'all']) {
      const r = t.rows.find((y) => y.id === id)!;
      expect([r.lowest, r.misses, r.unworked], id).toEqual([undefined, [], need]);
    }
    // The worked rows carry no reason.
    expect(t.rows.filter((r) => r.lowest !== undefined).map((r) => [r.id, r.unworked])).toEqual([['sales', undefined], ['costs', undefined]]);
    // Costs 10% higher at 92% of sales, 101.2%, is worked: it falls short with a verdict, no reason (FIND3, F5fa2).
    const c = whatIfTable({ ...inputOf(reportExample())!, variablePct: 92 })!.rows.find((y) => y.id === 'costs')!;
    expect([c.unworked, c.lowest! < 0, c.misses.includes('dscrLowest')]).toEqual([undefined, true, true]);
    // The page (UX-63.4, the slider desk): at the start, 1 point up passes 60%, so the line under the sliders says the
    // engine's reason, with no verdict and no "Meets".
    const html = renderToString(el(StressDrawer, { on: '', start: true, s: { ...reportExample(), loan: { ...reportExample().loan, ratePct: '59.5' } } }));
    const at = html.indexOf('data-testid="rep-st-plan-count"'), line = html.slice(at, html.indexOf('</p>', at));
    expect(line).toContain(`Not calculated: ${need}`);
    expect(line).not.toContain('Meets');
    expect(html).not.toContain('data-testid="rep-st-plan-chip-');
  });

  it('B: a refused amount says the engine\'s reason alone, unchanged', () => {
    // ₹5 L under a hybrid cover with ₹12 L of collateral: the loans are the ₹5,00,000 typed and the working-capital limit
    // of 30 days' stock and debtors on the first full year's ₹79,20,000 (test 7 of O20's walk), 75% of both less the creditors.
    const limit = 0.75 * ((12 * 5_000 * 220 * 0.6 * 30) / 365);
    expect(inIndia(5_00_000 + limit)).toBe('9,88,219');
    const r = reportScenariosOf({ ...reportExample(), security: 'hybrid', collateral: '12 L', scenarios: [{ id: 'a', name: 'A', amount: '5 L' }] })!.rows[0];
    // In a sentence, lakh (UXR2b): ₹9,88,219 reads about ₹9.88 lakh.
    expect(r.bad).toEqual([{ key: 'amount', said: `CGTMSE: the collateral's market value ₹12 lakh ≥ the loans' about ₹9.88 lakh, leaving nothing for CGTMSE to guarantee: leave CGTMSE out, or lower the collateral to the part it backs` }]);
  });

  it('C: the bank tests\' cash check reads below nil with a true minus', () => {
    // Case S at ₹9.5 L, sales from ₹40 L audited to ₹50 L, 20% of the rise in working capital, ₹5,00,000 of assets a year:
    // the first year's cash left is its cash available less ₹2,00,000, ₹5,00,000 and six EMIs.
    const y = caseS(4_50_000, 9_50_000, 12, 60).years[0], left = y.cash - 2_00_000 - 5_00_000 - y.service, cover = (y.cash - 7_00_000) / y.service;
    expect([inIndia(left), cover.toFixed(2)]).toEqual(['-4,99,961', '-2.94']);
    const c = preview(door({ loan: { ...door().loan, amount: '9,50,000' }, lender: { ...NO_LENDER, sales: ['50 L'], wcPct: '20', capex: '5,00,000', audited: { ...NO_LENDER.audited, sales: '40 L' } } })).lender!.cash!;
    expect('rows' in c).toBe(true);
    const rows = (c as { rows: { left: string; cover: string }[] }).rows;
    expect([rows[0].left, rows[0].cover]).toEqual([`−₹${inIndia(-left)}`, `−${(-cover).toFixed(2)}`]);
    expect(JSON.stringify(rows.map(({ n: _, ...t }: Record<string, unknown>) => t))).not.toMatch(/₹-|"-/);
  });

  it('D: the owners\' loans line is judged on the same part-year-free average as the verdict (D-POL-25)', () => {
    // Case S at ₹9.5 L, ₹10,000 of owners' loans paid back in 2026-27 alone. By hand: the years' cash over their EMIs, the
    // ₹10,000 added to the first year's service; the last year, 2031-32, holds six EMIs and is left out of the second average.
    const hs = caseS(4_50_000, 9_50_000, 12, 60), ys = hs.years.map((x, i) => ({ ...x, service: x.service + (i ? 0 : 10_000) }));
    const avg = (l: typeof ys) => l.reduce((t, x) => t + x.cash, 0) / l.reduce((t, x) => t + x.service, 0);
    expect([hs.without!.fy, hs.without!.average.toFixed(4), avg(ys).toFixed(4), avg(ys.slice(0, -1)).toFixed(4)]).toEqual(['2031-32', '1.4423', '1.5312', '1.4298']);
    const st = door({ loan: { ...door().loan, amount: '9,50,000' }, lender: { ...NO_LENDER, promoters: ['10,000', '0', '0', '0', '0', '0'], sales: ['50 L'] } });
    const pr = preview(st).lender!.promoters!, l = ('line' in pr ? pr.line : undefined)!;
    expect(l.n.average).toBeCloseTo(avg(ys), 6);
    // Before: ✓ on 1.53 though the verdict misses on 1.44. Now it misses on 1.43, the lowest year meeting its own line.
    expect([l.meets, l.lowMeets, l.without]).toEqual([false, true, { fy: '2031-32', average: avg(ys.slice(0, -1)).toFixed(2) }]);
  });
});

describe('O21\'s walk of 3765fd9 (30-11-2026)', () => {
  // O21's case: a new firm, ₹5,80,000 of profit before interest, depreciation and tax a year, no growth, ₹12,00,000 at 12% in
  // 60 EMIs drawn in November 2026, sales ₹60 L, targets 1.50 and 1.20. By hand, as caseS but the first EMI in November:
  // year k holds EMIs 12k − 6 to 12k + 5, so 2026-27 has five and the last, 2031-32, seven.
  const s0 = withBorrower(frontDoor('2026-11'), 'firm');
  const nov: State = { ...s0, newBusiness: true, cells: { ...s0.cells, pbdit: ['5,80,000'] }, modes: { ...s0.modes, pbdit: 'grow' }, rates: { ...s0.rates, pbdit: '0' },
    loan: { ...s0.loan, amount: '12,00,000', ratePct: '12', instalments: '60' }, target: { average: '1.5', minimum: '1.2' }, lender: { ...NO_LENDER, sales: ['60 L'] } };
  const byHand = () => {
    const e = emiOf(12_00_000, 12, 60), ys: { fy: string; cash: number; service: number }[] = [];
    for (let k = 0; 12 * k - 6 <= 60; k++) {
      const a = Math.max(1, 12 * k - 6), b = Math.min(60, 12 * k + 5);
      ys.push({ fy: `${2026 + k}-${String(27 + k).padStart(2, '0')}`, cash: 0.688 * 5_80_000 + 0.312 * interestIn(12_00_000, 12, 60, a, b), service: (b - a + 1) * e });
    }
    const avg = (l: typeof ys) => l.reduce((t, y) => t + y.cash, 0) / l.reduce((t, y) => t + y.service, 0);
    const low = ys.reduce((m, y) => (y.cash / y.service < m.cash / m.service ? y : m));
    return { average: avg(ys), without: avg(ys.slice(0, -1)), last: ys[ys.length - 1].fy, low: { fy: low.fy, n: low.cash / low.service } };
  };
  const liOf = (html: string, id: string) => { const at = html.indexOf(`data-testid="${id}"`); return html.slice(html.lastIndexOf('<li', at), html.indexOf('</li>', at)); };
  const ladder = (s: State) => renderToString(el(LenderLines, { v: preview(s).lender!, level: { n: 1.2, text: '1.20' } }));

  it('W1: the figures as they stand head the bank tests judged on the average without the last part year, and say they miss', () => {
    const h = byHand();
    // Worked again month by month in the scratchpad (w1hand.ts): 1.5731 whole, 1.4973 without 2031-32, lowest 1.2848 in 2030-31.
    expect([h.average.toFixed(4), h.without.toFixed(4), h.last, h.low.fy, h.low.n.toFixed(4)]).toEqual(['1.5731', '1.4973', '2031-32', '2030-31', '1.2848']);
    const own = preview(nov).lender!.own!;
    expect(own.n.average).toBeCloseTo(h.average, 9);
    expect(own.n.lowest).toBeCloseTo(h.low.n, 9);
    // 1.4973 shown to four places: to two it would read 1.50 and meet.
    expect([own.meets, own.lowMeets, own.without]).toEqual([false, true, { fy: h.last, average: h.without.toFixed(4) }]);
    // The headline says it misses the average; so does the ladder's first line, in red, and in the words a screen reader hears.
    expect(preview(nov).verdict?.meets).toBe(false);
    const li = liOf(ladder(nov), 'lender-own');
    expect(li).toContain(`average ${h.without.toFixed(4)}, lowest in ${h.low.fy}; misses: the average`);
    // Every line leaves out the same part year, so the key says it once.
    expect(ladder(nov)).toContain(`each average leaves out ${h.last}, a part year`);
    expect(li).toContain('text-bad');
    expect(li).not.toContain('sr-only">Meets');
  });

  it('W3: a bank test whose lowest year falls below 1.00 carries the ✕ and says it misses', () => {
    const html = ladder(nov);
    for (const id of ['lender-price', 'lender-costs']) {
      const li = liOf(html, id);
      expect(li, id).toContain('Misses the benchmark');
      expect(li, id).toContain('the cash does not cover what is due');
    }
    const l = preview(nov).lender!.stress;
    expect(l.map((x) => [x.lowest, x.below])).toEqual([['0.64', true], ['0.12', true]]);
  });

  it('W4: a term loan the project cannot hold is said at the loan\'s box and counted on the loan\'s step', () => {
    const s = { ...reportExample(), loan: { ...reportExample().loan, amount: '1000 Cr' } };
    const p = reportPreview(s), need = 'The term loan, subsidy and unsecured loans come to more than the cost of the project';
    expect(p.needs).toContain(need);
    expect(boxOf(need)?.[1]).toBe('fld-tl-amount');
    const left = leftOf(s, p);
    expect([left.loan, left.sales]).toEqual([1, 0]);
  });

  it('W5: a ratio past a thousand is grouped as rupees are', () => {
    expect([groupRatio('1494904.92'), groupRatio('-1234.5'), groupRatio('999.99'), groupRatio('1.4973')]).toEqual(['14,94,904.92', '-1,234.5', '999.99', '1.4973']);
    // A loan of ₹1 on case S: the lowest year by hand, grouped.
    const h = caseS(4_50_000, 1, 12, 60), r = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', amount: '1' }] }))!.rows[0];
    expect(r.lowest!.text).toBe(Number(h.lowest.dscr.toFixed(2)).toLocaleString('en-IN', { minimumFractionDigits: 2 }));
    expect(r.lowest!.text).toMatch(/^\d{1,2}(,\d\d)*,\d{3}\.\d\d$/);
  });

  it('W6: a lever that is not a number is told it needs one', () => {
    expect((['amount', 'ratePct', 'tenure', 'profitPct'] as const).map((k) => leverFix({ id: 'a', name: 'A', [k]: 'abc' }, k))).toEqual([
      'type the amount as a number, as 40 L or 40,00,000', 'type the rate as a number, as 11', 'type the months as a number, as 84', 'type the % as a number, as 10 or −10',
    ]);
  });

  it('W7: a % lever reads its new value alone, nothing struck through', () => {
    const v = scenariosOf(door({ scenarios: [{ id: 'a', name: 'A', profitPct: '-10' }] }))!;
    expect(v.rows[0].changes).toEqual([{ key: 'profitPct', label: 'Profit', was: '', now: '−10%' }]);
    const html = renderToString(el(Scenarios, { list: [{ id: 'a', name: 'A', profitPct: '-10' }], view: (l) => scenariosOf(door({ scenarios: l })), onChange: () => {} }));
    const at = html.indexOf('data-testid="scenario-a-profitPct"'), row = html.slice(at, html.indexOf('</div>', at));
    expect(row).toContain('−10%');
    expect(row).not.toContain('line-through');
    const r = reportScenariosOf({ ...reportExample(), scenarios: [{ id: 'a', name: 'A', salesPct: '-10', costsPct: '10' }] })!.rows[0];
    expect(r.changes.filter((c) => c.key !== 'wcLimit').map((c) => [c.key, c.was])).toEqual([['salesPct', ''], ['costsPct', '']]);
  });

  it('W2: What if and a scenario on the same levers are one engine path; the limit worked again is the one difference, and both count the same', () => {
    const s = reportExample(), all = whatIf(inputOf(s))!.find((x) => x.id === 'all')!;
    // What if's all three at once: four benchmarks missed (three before CONV2: the current ratio misses at costs 10% higher
    // alone, 0.98520 by hand in '1:' above). The cash lasts since the promoters' margin is 25% of the requirement (D-POL-86):
    // 5,85,863.01 at ₹198, margin 1,46,465.75 against the 97,643.84 the limit of 4,88,219.18 leaves, 48,821.92 kept as cash,
    // which covers the 42,202 by which 2027-28's cash available falls short of its debt service.
    expect([all.misses, !!all.cashShort]).toEqual([['currentRatio', 'dscrAverage', 'dscrLowest', 'interestCover'], false]);
    const sc = { id: 'a', name: 'All three', salesPct: '-10', costsPct: '10', ratePct: '11' };
    // The limit held as typed: the scenario is What if's row to twelve places, and says the same misses (it said
    // "and 2 more", the cash counted in, beside What if's "Misses 3 benchmarks; cash runs short").
    const held = reportScenariosOf({ ...s, wcBy: 'typed', wcLimit: String(limitOf(s)), scenarios: [sc] })!.rows[0];
    expect(held.lowest!.n).toBeCloseTo(all.lowest as number, 12);
    expect(held.misses).toBe('the current ratio, the average DSCR and 2 more');
    // Worked again from the moved sales and costs, as retyping would: by hand, the first full year's 71,28,000 of sales at ₹198,
    // 0.75 × 71,28,000 × 30/365 = 4,39,397.26, below the 4,88,219.18 planned: less interest on it, so a higher
    // lowest year. The margin, 25% of 5,85,863.01, is then just what that limit leaves, so nothing is kept over for the
    // short year and its cash runs short, which it says.
    const byHand = 0.75 * ((12 * 5_000 * 198 * 0.6 * 30) / 365);
    expect(byHand.toFixed(2)).toBe('439397.26');
    const w = reportScenariosOf({ ...s, scenarios: [sc] })!.rows[0];
    expect(w.changes.find((c) => c.key === 'wcLimit')?.now).toBe(`₹${inIndia(byHand)}`);
    expect(w.lowest!.n).toBeGreaterThan(all.lowest as number);
    expect(w.misses).toBe(`${held.misses}; cash runs short in 2027-28`);
  });
});

describe('O22\'s review of 7ad23e5 (30-11-2026)', () => {
  // O22's case: case S with ₹9,50,000 at 12% over 60 EMIs from October 2026 and sales ₹50 L. Worked month by month in the
  // scratchpad (o22hand.ts) and again here by caseS: EMI ₹21,132.23; the average 1.5433 over all years, 1.4423 without
  // 2031-32 (six EMIs). With ₹1,00,000 of owners' loans repaid in each of 2027-28 and 2028-29, added to those years' service:
  // 1.3330 over all years, 1.2272 without 2031-32, the lowest 0.9437 in 2028-29.
  const s = door({ loan: { ...door().loan, amount: '9,50,000' }, lender: { ...NO_LENDER, sales: ['50 L'] } });
  const owners: State = { ...s, lender: { ...NO_LENDER, sales: ['50 L'], promoters: ['', '1,00,000', '1,00,000', ''] } };
  const h = caseS(4_50_000, 9_50_000, 12, 60);
  const lis = (html: string) => [...html.matchAll(/<li\b[\s\S]*?<\/li>/g)].map((m) => m[0]);
  const ladder = (x: State) => renderToString(el(LenderLines, { v: preview(x).lender!, level: { n: 1.2, text: '1.20' } }));

  it('W1: the figures as they stand say the average without 2031-32, 1.44, and miss, as the verdict does', () => {
    expect([h.e.toFixed(2), h.average.toFixed(4), h.without?.average.toFixed(4), h.without?.fy]).toEqual(['21132.23', '1.5433', '1.4423', '2031-32']);
    const own = preview(s).lender!.own!;
    expect(own.n.average).toBeCloseTo(h.average, 9);
    expect([own.meets, own.without, preview(s).verdict?.meets]).toEqual([false, { fy: '2031-32', average: '1.44' }, false]);
    const li = lis(ladder(s)).find((x) => x.includes('data-testid="lender-own"'))!;
    expect(li).toContain('average 1.44 without 2031-32');
    expect(li).toContain('Misses the benchmark');
  });

  it('the bank’s tests say the average without 2031-32 as its own row, under the whole one (ANSWER2a: rows, not tiles)', () => {
    const rows = testsOf(preview(s));
    expect(rows.map((r) => r.id)).toEqual(['minimum', 'average', 'average-without']);
    expect(rows[2]).toMatchObject({ label: 'The average without 2031-32, a part year', yours: '1.44' });
  });

  it('W3: every line that misses carries the ✕, a line missing only the average or interest cover too', () => {
    const dscr = ladder(owners);
    // The report's example draws its loan in today's month (simple mode), so its day is set: 15-10-2026, as the report's
    // own tests. From December 2026 on, with the holiday's interest in the assets (D-POL-47), costs 10% higher no longer
    // misses interest cover, and the page had no such line to test. By hand on that day (the test '1:' above): What if's
    // costs 10% higher, the limit held, 3,03,378.46 ÷ 2,15,675.47 = 1.4066, and the scenario's the same, the limit worked again
    // at 74.8% variable costs coming to the same 4,88,219.18 (stock and creditors rise together, D-POL-86): under 1.50.
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    try {
      const r = reportExample(), view = (l: ScenarioText[]) => reportScenariosOf({ ...r, scenarios: l });
      const pages = {
        dscr,
        scenarios: renderToString(el(Scenarios, { list: [{ id: 'a', name: 'Costs', costsPct: '10' }], view, onChange: () => {} })),
      };
      for (const [page, html] of Object.entries(pages)) {
        const failing = lis(html).filter((x) => /\bmisses\b|falls short/i.test(x.replace(/<span class="sr-only">[^<]*<\/span>/g, '')));
        expect(failing.length, page).toBeGreaterThan(0);
        for (const x of failing) expect(x, page).toContain('Misses the benchmark');
      }
      // The ones O22 named: the report's costs 10% higher misses interest cover, on the desk and on a scenario; since CONV2 the
      // current ratio too (0.98520 by hand in '1:' above), so the desk, costs alone at 10%, misses 2.
      expect(stressOf(r, { sales: 0, costs: 10, rate: 0 })!.count).toMatch(/^Misses 2 of /);
      expect(view([{ id: 'a', name: 'Costs', costsPct: '10' }])!.rows[0].misses).toMatch(/interest cover/);
      expect(((675840 - 372461.54) / (166853.55 + 48821.92)).toFixed(4)).toBe('1.4066');
    } finally { vi.useRealTimers(); }
  });

  it('the owners\' loans line is worked twice with its average without 2031-32, and the paper says that one', () => {
    const v = preview(owners).lender!, line = 'line' in v.promoters ? v.promoters.line : undefined;
    expect(line?.n.average).toBeCloseTo(1.3330, 4);
    expect([line?.without, line?.lowest, line?.lowestYear]).toEqual([{ fy: '2031-32', average: '1.23' }, '0.94', '2028-29']);
    const doc = statementDoc(owners, preview(owners), '2026-11-30')!;
    const rows = doc.parts.find((x) => x.name === 'Sensitivity')!.blocks.flatMap((b) => (b.kind === 'table' ? b.table.rows : []));
    const all = [...v.stress, ...v.rate, ...(v.all ? [v.all] : []), line!];
    // The paper prints each line's name in its issued voice (D-UX-455): the row is found by that.
    expect(all.filter((x) => x.without).length).toBeGreaterThan(0);
    for (const l of all.filter((x) => x.without)) {
      expect(rows.find((x) => x.cells[0].text === voiceOf(l.label))?.cells[1].text, l.label).toBe(`${l.without!.average} without ${l.without!.fy}`);
    }
  });

  it('C: an audited loss reads with a true minus, never "₹-"', () => {
    // By hand: 1,00,000 − 1,50,000 − 50,000 = −1,00,000 before tax; nil tax; −1,00,000 after; accrual −1,00,000 + 1,50,000 = 50,000.
    const loss: State = { ...s, lender: { ...NO_LENDER, sales: ['50 L'], audited: { sales: '22,00,000', pbdit: '1,00,000', depreciation: '1,50,000', interest: '50,000', tax: '0' } } };
    const a = preview(loss).lender!.audited!;
    expect('rows' in a).toBe(true);
    const rows = 'rows' in a ? a.rows : [];
    expect(Object.fromEntries(rows.filter((x) => ['pbt', 'pat', 'accrual'].includes(x.id)).map((x) => [x.id, x.audited]))).toEqual({ pbt: '−₹1,00,000', pat: '−₹1,00,000', accrual: '₹50,000' });
    expect(JSON.stringify(rows)).not.toContain('₹-');
  });
});
