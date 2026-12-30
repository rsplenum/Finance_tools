// ELIG22 (Rahul, D-UX-449): the Simple way's income, the figure typed a month or a year, no retirement age and the EMI the
// applicants can afford, each worked here a second way: by hand for the incomes, month by month with halving for the loan,
// with its own take-home rule. The cases are the canvas's own fictional people (project/handoff/eligibility-second-check.cjs,
// Rahul's design), with D-UX-449 point 4 applied: retirement ends the salary only. All people and figures are made up.
import { describe, expect, it } from 'vitest';
import { eligibility, type EligInput, type Applicant } from '../engine/eligibility';
import { checkedEligibility } from '../engine/eligibility-check';

const TODAY = '2026-12-17';
// Asha: salary ₹18,00,000 a year (₹16,50,000 the year before), rent ₹2,40,000 a year (both years), the year's tax
// ₹2,85,000 (₹2,52,000 the year before), retiring at 60; an EMI of ₹18,500 running.
const asha = (): Applicant => ({ name: 'Asha', dob: '1988-08-14', retireAge: 60, itr: { tax: 285000 }, itrPrior: { tax: 252000 }, incomes: [
  { kind: 'salary', per: 'year', amount: 1800000, prior: { amount: 1650000 } },
  { kind: 'rent', per: 'year', amount: 240000, prior: { amount: 240000 } },
] });
// Dev: a proprietor, profit ₹12,60,000 (₹10,40,000), depreciation ₹1,80,000 (₹1,60,000), interest earned ₹60,000
// (₹52,000), the year's tax ₹1,48,000 (₹1,04,000); no retirement age.
const dev = (): Applicant => ({ name: 'Dev', dob: '1979-03-02', noRetire: true, itr: { tax: 148000 }, itrPrior: { tax: 104000 }, incomes: [
  { kind: 'business', amount: 1260000, depreciation: 180000, prior: { profit: 1040000, depreciation: 160000 } },
  { kind: 'interest', amount: 60000, prior: { amount: 52000 } },
] });
const base = (applicants: Applicant[], more: Partial<EligInput> = {}): EligInput => ({
  simple: true, loan: 'home', purpose: 'ready', asset: { value: 12500000, marginPct: 0 }, ratePct: 8.38, today: TODAY,
  joint: applicants.length > 1, anyRunning: undefined, running: applicants.some((a) => a.name === 'Asha') ? 18500 : 0, ends: [], applicants, ...more,
});
const byWho = (e: ReturnType<typeof eligibility>, who: number) => e.lines.filter((l) => l.who === who).reduce((s, l) => s + l.counted, 0);

describe('ELIG22: the Simple way counts each income as D-UX-449 says', () => {
  it("Asha: salary and rent from the latest year, the year's tax spread over them by size", () => {
    // By hand: salary's share 2,85,000 × 18,00,000 ÷ 20,40,000 = 2,51,470.59; rent's 33,529.41;
    // (18,00,000 − 2,51,470.59 + 2,40,000 − 33,529.41) ÷ 12 = 17,55,000 ÷ 12 = 1,46,250.00 a month.
    // Second way: the shares add to the whole tax, so (20,40,000 − 2,85,000) ÷ 12 = 1,46,250.
    const e = eligibility(base([asha()]));
    expect(byWho(e, 1)).toBeCloseTo(146250, 2);
    const sal = e.lines.find((l) => l.kind === 'salary')!;
    expect(sal.simple?.basis).toBe('latest');
    expect(sal.simple?.tax).toBeCloseTo(251470.588, 2);
  });
  it("Dev: profit and interest the two years' average, depreciation added untaxed, no interest paid asked", () => {
    // By hand: profit (12,60,000 + 10,40,000) ÷ 2 = 11,50,000; its shares 1,48,000 × 12,60,000 ÷ 13,20,000 = 1,41,272.73 and
    // 1,04,000 × 10,40,000 ÷ 10,92,000 = 99,047.62, average 1,20,160.17; depreciation (1,80,000 + 1,60,000) ÷ 2 = 1,70,000;
    // the profit counts 11,99,839.83. Interest (60,000 + 52,000) ÷ 2 = 56,000 less (6,727.27 + 4,952.38) ÷ 2 = 5,839.83,
    // so 50,160.17. Together 12,50,000 a year, 1,04,166.67 a month.
    // Second way: ((13,20,000 − 1,48,000) + (10,92,000 − 1,04,000)) ÷ 2 + 1,70,000 = 12,50,000.
    const e = eligibility(base([dev()]));
    expect(byWho(e, 1)).toBeCloseTo(1250000 / 12, 2);
    expect(e.missing).not.toContain('ticks');
    expect(e.missing).not.toContain('interestPaid');
    expect(e.missing).not.toContain('depreciation');
  });
  it('HUF income and exempt profit bear none of the tax', () => {
    // By hand: taxed incomes 10,00,000 (commission); HUF 2,00,000 bears none, so commission counts 10,00,000 − 1,00,000.
    const a: Applicant = { dob: '1980-01-01', itr: { tax: 100000 }, incomes: [{ kind: 'commission', amount: 1000000 }, { kind: 'huf', amount: 200000 }] };
    const e = eligibility(base([a], { running: 0 }));
    expect(byWho(e, 1)).toBeCloseTo((1000000 - 100000 + 200000) / 12, 2);
  });
  it("a year's tax not typed is asked, never taken as nil", () => {
    const a = dev(); a.itrPrior = {};
    const e = eligibility(base([a]));
    expect(e.missing).toContain('itr');
  });
  it('a figure typed a month counts as the same figure per year', () => {
    const y = eligibility(base([asha()])), m = asha();
    m.incomes = m.incomes.map((l) => ({ ...l, per: 'month' as const, amount: (l.amount as number) / 12, prior: { amount: (l.prior!.amount as number) / 12 } }));
    expect(byWho(eligibility(base([m])), 1)).toBeCloseTo(byWho(y, 1), 6);
  });
  it('no retirement age: the salary counts to 75, said among the assumptions', () => {
    const a: Applicant = { dob: '1979-03-02', noRetire: true, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 100000 }] };
    const e = eligibility(base([a], { running: 0 }));
    expect(e.missing).not.toContain('retire');
    expect(e.lines[0].exitAge).toBe(75);
    expect(e.assumed).toContain('noRetire');
  });
  it("retirement ends the salary only (point 4): Asha's rent goes on after 60", () => {
    const e = eligibility(base([asha()]));
    expect(e.lines.find((l) => l.kind === 'salary')!.exitAge).toBe(60);
    expect(e.lines.find((l) => l.kind === 'rent')!.exitAge).toBe(75);
  });
});

// The second computation of the loan: every month's room from the incomes by hand, its own take-home rule, one EMI over each
// tenure the room allows, the loan found by halving on the balance left (no closed form).
const keep = (m: number) => (m * 12 <= 1500000 ? m * 0.4 : 50000);
const lastMonth = (dob: string, age: number) => { const [y, m] = dob.split('-').map(Number); return (y + age - 2026) * 12 + (m - 12); };
interface Flow { month: number; to: number }
function second(flows: Flow[], running: number, rate: number, n: number, afford = Infinity) {
  const r = rate / 1200, room: number[] = [];
  for (let k = 1; k <= n; k++) {
    const inc = flows.reduce((s, f) => s + (k <= f.to ? f.month : 0), 0);
    room.push(Math.min(afford, inc - keep(inc) - running));
  }
  const left = (L: number, pay: number, N: number) => { let b = L; for (let k = 0; k < N; k++) b = b * (1 + r) - pay; return b; };
  const solve = (pay: number, N: number) => { let lo = 0, hi = 1e9; for (let j = 0; j < 90; j++) { const m = (lo + hi) / 2; if (left(m, pay, N) > 0) hi = m; else lo = m; } return lo; };
  let best = 0;
  for (let N = 1; N <= n; N++) { const f = Math.min(...room.slice(0, N)); if (f > 0) best = Math.max(best, solve(f, N)); }
  return best;
}
const ashaFlows = (): Flow[] => [
  { month: (1800000 - (285000 * 1800000) / 2040000) / 12, to: lastMonth('1988-08-14', 60) },
  { month: (240000 - (285000 * 240000) / 2040000) / 12, to: lastMonth('1988-08-14', 75) },
];
const devFlows = (): Flow[] => [{ month: 1250000 / 12, to: lastMonth('1979-03-02', 75) }];

describe('ELIG22: the loan from the Simple income, worked again', () => {
  const cases: [string, EligInput, Flow[], number, number?][] = [
    ['Asha and Dev, a home of ₹1.25 crore', base([asha(), dev()]), [...ashaFlows(), ...devFlows()], 18500],
    ['Asha alone', base([asha()]), ashaFlows(), 18500],
    ['Asha and Dev, ₹40,000 per month at most', base([asha(), dev()], { afford: 40000 }), [...ashaFlows(), ...devFlows()], 18500, 40000],
  ];
  for (const [name, input, flows, running, afford] of cases) {
    it(name, () => {
      const e = checkedEligibility(input);
      expect(e.check.notes).toEqual([]);
      expect(e.check.ok).toBe(true);
      const n = e.horizon!.months;
      expect(n).toBe(Math.min(360, Math.max(...flows.map((f) => f.to))));
      const L = Math.min(second(flows, running, 8.38, n, afford), 12500000 * 0.75);
      const got = e.ways.emi!.largest;
      // The engine rounds down to the thousand (ROUND_TO) and keeps each rupee-rounded EMI within the room.
      expect(got).toBeLessThanOrEqual(L + 1);
      expect(L - got).toBeLessThan(2000);
      if (afford) expect(e.ways.emi!.first).toBeLessThanOrEqual(afford);
    });
  }
  it('the EMI afforded holds the room; the room before it is said', () => {
    const e = eligibility(base([asha(), dev()], { afford: 40000 }));
    expect(e.room).toBe(40000);
    expect(e.free!).toBeGreaterThan(40000);
  });
});
