/**
 * TAX1 (D-POL-28): a loss carried forward and set off as the Income-tax Acts allow, through the one tax engine
 * (engine/tax.ts setOffLosses, worked again by engine/dscr-check.ts lossesCheck). Fictional cases, model-worked by hand
 * and again by a short loop (PAPER2's, since SIM1p, in TypeScript in its third test); none from any office or employer
 * (CLAUDE.md 15).
 *
 * PAPER2's much-worse case, the project report's sample (Meera Foods, a firm at 30% and 4% cess, 31.2%: a building of
 * 6,00,000 at 10% and plant of 20,00,000 at 15%; 18,00,000 at 10% drawn October 2026, its interest paid in a holiday to
 * the first sale, then 60 EMIs of 38,244.68) with sales 20% lower, materials 4 points more of sales (72%) and the first
 * sales 3 months late (July 2027), made on 15 October 2026. Reworked for SIM1p (D-POL-47): the interest before the first
 * sale goes into the assets' cost, and the books and the tax depreciate the first year each their own way.
 * - The interest before the first sale, 9 months × 15,000 = 1,35,000, goes into the building and plant by their cost:
 *   6,00,000 + 1,35,000 × 6/26 = 6,31,153.85 and 20,00,000 + 1,35,000 × 20/26 = 21,03,846.15 (it was written off
 *   27,000 a year with the preliminary expenses; now there are none). A year's depreciation: 63,115.38 + 3,15,576.92 =
 *   3,78,692.31.
 * - 2027-28, nine months of sales: 4,000 kg × 220 × 60% × 9 = 47,52,000; less 72% and 9/12 of 12,00,000 fixed, PBDIT
 *   4,30,560. The books' depreciation 3,78,692.31 × 9/12 = 2,84,019.23; the tax's a full year's, 3,78,692.31, the plant
 *   used 275 days to 31 March 2028, not under 180. Term-loan interest 1,27,889.29 (the nine EMIs' share), working
 *   capital 3,77,556.16 × 10% × 9/12 = 28,316.71. Profit before tax 4,30,560 − 2,84,019.23 − 1,27,889.29 − 28,316.71 =
 *   −9,665.24; the tax sees −9,665.24 + 2,84,019.23 − 3,78,692.31 = −1,04,338.31, less than its own depreciation, so all
 *   of it is unabsorbed depreciation (no time limit); nil tax.
 * - 2028-29: PBDIT 73,92,000 × 28% − 12,60,000 = 8,09,760. The books' depreciation on their written-down values
 *   (5,83,817.31 and 18,67,163.46) 58,381.73 + 2,80,074.52 = 3,38,456.25; the tax's on its own (5,68,038.46 and
 *   17,88,269.23) 56,803.85 + 2,68,240.38 = 3,25,044.23. Profit before tax 8,09,760 − 3,38,456.25 − 1,44,202.77 −
 *   44,048.22 = 2,83,052.76 (the limit at 70% use: 3,77,556.16 × 70/60 = 4,40,482.19, CONV3); the tax sees 2,83,052.76 +
 *   3,38,456.25 − 3,25,044.23 = 2,96,464.78, less the 1,04,338.31 brought forward, leaves 1,92,126.47 taxed; tax at 31.2%
 *   59,943.46. Profit after tax 2,23,109.30, + depreciation 3,38,456.25 + term-loan interest 1,44,202.77 = cash available
 *   7,05,768.32, against debt service 4,58,936.17: DSCR 1.5378 (1.4669 without the set-off, low by the tax on the loss,
 *   32,553.55).
 * - Over the loan, 2027-28 to 2032-33: 39,06,974.92 ÷ 22,94,680.83 = 1.7026 (1.6884 without the set-off). Each year's
 *   cash available is its PBDIT less the working-capital interest and the tax; the third test works all six years again
 *   from the typed facts alone, in a loop that never calls the engine.
 *
 * Case T, by constitution (the DSCR's own engine, engine/dscr.ts plan()): profit before interest, depreciation and tax
 * 50,000 in 2026-27 and 20,00,000 a year after; depreciation 3,00,000 in 2026-27 and none after; a new loan of
 * 10,00,000 at 12%, drawn 2026-04, 60 monthly equal instalments of principal (interest 1,09,000 in 2026-27, 85,000 in
 * 2027-28, 61,000 in 2028-29, as tests/dscr-running.test.ts works it).
 * - 2026-27: profit before tax 50,000 − 3,00,000 − 1,09,000 = −3,59,000: 3,00,000 of it unabsorbed depreciation, the
 *   other 59,000 a business loss.
 * - 2027-28: profit before tax 20,00,000 − 85,000 = 19,15,000; less the business loss 59,000 first, then the
 *   depreciation 3,00,000: 15,56,000 taxed.
 *   A proprietor, the new regime: 4,00,000 × 5% + 4,00,000 × 10% + 3,56,000 × 15% = 1,13,400 (above 12,00,000, no
 *   rebate), with 4% cess 1,17,936. A firm: 15,56,000 × 31.2% = 4,85,472. A company (section 200 of the 2025 Act,
 *   22%, 10% surcharge, 4% cess, 25.168%): 3,91,614.08. A rate typed, 25%: 3,89,000.
 * - 2028-29: profit before tax 20,00,000 − 61,000 = 19,39,000, nothing left to set off: all of it taxed.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BORROWERS, LOSS_LINES, borrowerOf, lossesLaw, lossesMethod, setOffLosses, taxOn, anyLoss, type LossInput } from '../engine/tax';
import { lossesCheck } from '../engine/dscr-check';
import { fyRange, lossesBeforeNeeds, maxLoanAmount, planStatement, shortestRepayment, type Definition, type LoanInput, type Plan, type ProjectionYear } from '../engine/dscr';
import { DSCR_AS_TYPED, runDscr } from '../engine/dscr-plan';
import { projectReport, type Report } from '../engine/report';
import { worse } from '../engine/what-if';
import { inputOf, viewOf } from '../site/src/report/model';
import { reportExample } from '../site/src/report/example';
import { dscrCaseOf, lossLines, lossYearsBefore, lossesBeforeIn, preview, type State } from '../site/src/dscr/model';
import { CASE_A, TARGETS } from './fixtures/case-a';

const SEVERE = { volumePct: -20, variablePts: 4, lateMonths: 3 };

/**
 * The report example's years worked from its typed facts alone, never the engine (rule 15): sales of `units` kg a month
 * at 220 from April 2027 plus `late` months, at 60%, 70%, then 80% of it; variable costs `variablePct` of sales; fixed
 * 12,00,000 a year growing 5%, for the months run; the working-capital limit as the page worked it (`limit`), at 10%,
 * moving with the use of the capacity as the gap it funds does (CONV3: × 70/60, then × 80/60);
 * 18,00,000 at 10% drawn October 2026, its interest paid in the holiday to the first sale, then 60 EMIs. The holiday's
 * interest goes into the building (6,00,000 at 10%) and plant (20,00,000 at 15%) by their cost; the books depreciate the
 * first year for its months, the tax a full year's from 180 days of use to 31 March (half under); each on its own
 * written-down value after. The tax (a firm, 31.2%) is on the profit with the tax's depreciation, a loss carried and set
 * off next (all of it unabsorbed depreciation here, as the test checks); cash available is PBDIT less the
 * working-capital interest and the tax.
 */
function meeraByHand(late: number, units: number, variablePct: number, limit: number) {
  const P = 1800000, RATE = 10 / 1200, N = 60, TAX = 0.312, HEADS = [[600000, 10], [2000000, 15]], BUILT = 2600000;
  const idc = P * RATE * (6 + late), first = 12 - late, start = 4 + late;
  const days = (Date.UTC(2028, 3, 1) - Date.UTC(2027, start - 1, 1)) / 86400000, taxShare = days < 180 ? 0.5 : 1;
  const books = HEADS.map(([c]) => c + (idc * c) / BUILT), taxWdv = [...books];
  const emi = (P * RATE) / (1 - (1 + RATE) ** -N), interest: number[] = [], service: number[] = [];
  let balance = P;
  for (let i = 0; i < N; i++) {
    const k = Math.floor((late + i) / 12), int = balance * RATE;
    balance -= emi - int;
    interest[k] = (interest[k] ?? 0) + int; service[k] = (service[k] ?? 0) + emi;
  }
  let carried = 0;
  const years = interest.map((int, k) => {
    const use = [60, 70, 80][Math.min(k, 2)], months = k ? 12 : first, sales = (units * 220 * months * use) / 100;
    // CONV3 (D-POL-72): the limit moves with the gap, a fixed share of a full year's sales here, against the first year's.
    const pbdit = sales * (1 - variablePct / 100) - (1200000 * 1.05 ** k * months) / 12, wc = (limit * (use / 60) * 0.1 * months) / 12;
    let dep = 0, taxDep = 0;
    HEADS.forEach(([, pct], j) => {
      const b = (books[j] * pct * (k ? 1 : first / 12)) / 100, t = (taxWdv[j] * pct * (k ? 1 : taxShare)) / 100;
      books[j] -= b; taxWdv[j] -= t; dep += b; taxDep += t;
    });
    const pbt = pbdit - dep - int - wc, taxProfit = pbdit - taxDep - int - wc, off = taxProfit > 0 ? Math.min(carried, taxProfit) : 0;
    carried += taxProfit < 0 ? -taxProfit : -off;
    const tax = Math.max(0, taxProfit - off) * TAX;
    return { dep, taxDep, pbt, taxProfit, tax, available: pbdit - wc - tax, service: service[k] };
  });
  return { years, average: years.reduce((t, y) => t + y.available, 0) / years.reduce((t, y) => t + y.service, 0) };
}

describe("PAPER2's much-worse case: the tax's loss of 2027-28, its full year's depreciation against the books' nine months, lowers the tax of 2028-29", () => {
  let base: Report, much: Report, limit: number;
  beforeAll(() => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    const x = inputOf(reportExample());
    limit = x.wcLimit as number;
    base = projectReport(x) as Report; much = projectReport(worse(x, SEVERE)) as Report;
  });
  afterAll(() => { vi.useRealTimers(); });

  it("sets the tax's 2027-28 loss off against 2028-29, as worked by hand", () => {
    const [y28, y29] = much.years;
    expect([y28.fy, y29.fy]).toEqual(['2027-28', '2028-29']);
    expect(much.idc.assets).toBeCloseTo(135000, 2);
    expect([y28.depreciation, y28.taxDepreciation]).toEqual([expect.closeTo(284019.23, 2), expect.closeTo(378692.31, 2)]);
    expect(y28.pbt).toBeCloseTo(-9665.24, 2);
    expect(y28.taxProfit).toBeCloseTo(-104338.31, 2);
    expect(y28.tax).toBe(0);
    expect([y29.depreciation, y29.taxDepreciation]).toEqual([expect.closeTo(338456.25, 2), expect.closeTo(325044.23, 2)]);
    expect(y29.pbt).toBeCloseTo(283052.76, 2);
    expect(y29.taxProfit).toBeCloseTo(296464.78, 2);
    expect(y29.tax).toBeCloseTo(59943.46, 2);
    const [l28, l29] = much.plan.losses!;
    expect([l28.lossDepreciation, l28.lossBusiness, l28.carried]).toEqual([expect.closeTo(104338.31, 2), 0, expect.closeTo(104338.31, 2)]);
    expect([l29.brought, l29.setOffDepreciation, l29.taxable, l29.carried]).toEqual([expect.closeTo(104338.31, 2), expect.closeTo(104338.31, 2), expect.closeTo(192126.47, 2), 0]);
    const row = much.plan.statement.rows[1];
    expect(row.available).toBeCloseTo(705768.32, 2);
    expect(row.service).toBeCloseTo(458936.17, 2);
    expect(row.dscr!).toBeCloseTo(1.537835, 6);
    expect(much.average).toBeCloseTo(1.7026224, 6);
  });

  it("works the same figures a second way: the tax's profit from the books' and the two depreciations, and the cash from its parts", () => {
    const [y28, y29] = much.years, rate = 0.312;
    // The profit the tax sees is the books' with the books' depreciation back and the tax's off (s.32; T2).
    const taxProfit = (y: Report['years'][number]) => y.pbt + y.depreciation - y.taxDepreciation;
    expect(y28.taxProfit).toBeCloseTo(taxProfit(y28), 6);
    expect(y29.taxProfit).toBeCloseTo(taxProfit(y29), 6);
    // The tax's loss is under the tax's own depreciation, so all of it carries with no time limit and the next profit takes it.
    expect(-taxProfit(y28)).toBeLessThan(y28.taxDepreciation);
    const taxable = taxProfit(y29) + taxProfit(y28), tax = taxable * rate;
    expect(y29.tax).toBeCloseTo(tax, 6);
    const row = much.plan.statement.rows[1];
    expect(row.available).toBeCloseTo(y29.pbt - tax + y29.depreciation + y29.preliminary + y29.tlInterest, 6);
    // Without the set-off the whole of the tax's profit would be taxed: lower by the tax on the loss, 1.4669 and 1.6884 over the loan.
    const before = row.available - -taxProfit(y28) * rate;
    expect(before / row.service!).toBeCloseTo(1.466903, 6);
    const t = much.plan.statement.total!;
    expect((t.available + taxProfit(y28) * rate) / t.service).toBeCloseTo(1.688436, 6);
  });

  it('works every year a third way, from the typed facts alone, in a loop that never calls the engine', () => {
    for (const [r, hand] of [[much, meeraByHand(3, 4000, 72, limit)], [base, meeraByHand(0, 5000, 68, limit)]] as const) {
      expect(r.years.length).toBe(hand.years.length);
      r.years.forEach((y, k) => {
        const h = hand.years[k], row = r.plan.statement.rows[k];
        expect([y.depreciation, y.taxDepreciation, y.pbt, y.taxProfit, y.tax]).toEqual([h.dep, h.taxDep, h.pbt, h.taxProfit, h.tax].map((v) => expect.closeTo(v, 6)));
        expect([row.available, row.service]).toEqual([expect.closeTo(h.available, 6), expect.closeTo(h.service, 6)]);
      });
      expect(r.average).toBeCloseTo(hand.average, 9);
    }
  });

  it('shows the loss lines under the profit before tax in the profit and loss, beside the sum, never in it', () => {
    const pl = viewOf(much).tables.find((t) => t.id === 'pl')!, labels = pl.rows.map((r) => r.label);
    const at = labels.indexOf('Profit before tax');
    // The bridge to the profit the tax sees first (READ, 05-12-2026): the books' nine months' depreciation back, the tax's full year off.
    expect(labels.slice(at, at + 9)).toEqual(['Profit before tax', 'Add: depreciation in the books', 'Less: depreciation the tax allows', 'Profit for tax', LOSS_LINES.brought, LOSS_LINES.setOff, LOSS_LINES.taxable, LOSS_LINES.carried, 'Less: tax']);
    const n = (label: string) => pl.rows.find((r) => r.label === label)!.n as number[];
    n('Profit for tax').forEach((v, i) => expect(v).toBeCloseTo(n('Profit before tax')[i] + n('Add: depreciation in the books')[i] - n('Less: depreciation the tax allows')[i], 6));
    const memo = pl.rows.filter((r) => r.memo);
    expect(memo.every((r) => !r.kind)).toBe(true);
    const taxed = pl.rows.find((r) => r.label === LOSS_LINES.taxable)!;
    expect(taxed.values.slice(0, 2)).toEqual(['0', '1,92,126']);
    expect(pl.rows.find((r) => r.label === LOSS_LINES.carried)!.values.slice(0, 2)).toEqual(['1,04,338', '0']);
  });

  // The run as typed, sales from April 2027, twelve months in 2027-28: the holiday's 6 × 15,000 = 90,000 goes into the
  // building and plant, 6,20,769.23 and 20,69,230.77, a year's depreciation 62,076.92 + 3,10,384.62 = 3,72,461.54 in the
  // books and the tax alike (a full first year; it was 3,60,000 with 18,000 of the 90,000 written off). PBDIT 79,20,000 ×
  // 32% − 12,00,000 = 13,34,400, less 3,72,461.54, term-loan interest 1,66,853.55 and working capital 37,755.62: profit
  // before tax 7,57,329.29, tax at 31.2% 2,36,286.74 (1,728.00 more than the 2,34,558.74 before: 5,538.46 less charged).
  // Over the loan 66,53,572.09 ÷ 22,94,680.83 = 2.8996 (it was 2.9054); with CONV3's growing limit 66,23,266.91 ÷
  // 22,94,680.83 = 2.8864 (tests/report-example.test.ts works it); the third test works it again.
  it('leaves a run with no loss as it was: no loss lines, each year taxed on its own profit, the books and the tax depreciating alike', () => {
    expect(base.plan.losses).toBeUndefined();
    expect(base.years.every((y) => Math.abs(y.depreciation - y.taxDepreciation) < 1e-6)).toBe(true);
    expect(base.years[0].depreciation).toBeCloseTo(372461.54, 2);
    expect(base.years[0].pbt).toBeCloseTo(757329.29, 2);
    expect(base.years[0].tax).toBeCloseTo(base.years[0].pbt * 0.312, 6);
    expect(base.years[0].tax).toBeCloseTo(236286.74, 2);
    expect(base.average).toBeCloseTo(2.886356, 6);
    expect(viewOf(base).tables.find((t) => t.id === 'pl')!.rows.some((r) => r.memo)).toBe(false);
  });
});

describe('case T, by constitution: the same set-off whoever the borrower is, at their own tax', () => {
  const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
  const NEW: LoanInput = { amount: 1000000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 0, instalments: 60, frequency: 'monthly', style: 'equal-principal' };
  const proj = (over: Partial<ProjectionYear>): ProjectionYear[] => fyRange('2026-27', 5).map((fy, i) => ({
    fy, pbdit: i ? 2000000 : 50000, assetIncome: 0, depreciation: i ? 0 : 300000, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 0, ...over,
  }));
  const run = (over: Partial<ProjectionYear>) => planStatement(proj(over), NEW, COMMON) as Plan;
  const HAND: [string, Partial<ProjectionYear>, number][] = [
    ['proprietor', { taxBy: 'proprietor' }, 117936], ['firm', { taxBy: 'firm' }, 485472], ['company', { taxBy: 'company' }, 391614.08], ['a rate typed, 25%', { taxPct: 25 }, 389000],
  ];

  it.each(HAND)('%s: 15,56,000 taxed in 2027-28, as worked by hand', (_, over, tax) => {
    const p = run(over);
    expect('statement' in p).toBe(true);
    expect([p.profit[0].pbt, p.profit[1].pbt]).toEqual([expect.closeTo(-359000, 2), expect.closeTo(1915000, 2)]);
    expect([p.losses![0].lossDepreciation, p.losses![0].lossBusiness]).toEqual([expect.closeTo(300000, 2), expect.closeTo(59000, 2)]);
    expect([p.losses![1].setOffBusiness, p.losses![1].setOffDepreciation, p.losses![1].taxable]).toEqual([expect.closeTo(59000, 2), expect.closeTo(300000, 2), expect.closeTo(1556000, 2)]);
    expect(p.profit[0].tax).toBe(0);
    expect(p.profit[1].tax).toBeCloseTo(tax, 2);
    // Nothing left after 2027-28: 2028-29 is taxed on all of its 19,39,000.
    expect(p.losses![2].taxable).toBeCloseTo(1939000, 2);
    const b = borrowerOf(over.taxBy);
    expect(p.profit[2].tax).toBeCloseTo(b ? taxOn(1939000, b) : 1939000 * 0.25, 2);
  });

  it('every constitution in the tax data is covered', () => {
    expect(BORROWERS.map((b) => b.id).sort()).toEqual(['company', 'firm', 'proprietor']);
  });
});

describe('the ledger: eight years for a business loss, no limit for depreciation, the order of set-off', () => {
  // 2026-27: a loss of 10,00,000 after depreciation of 2,00,000 (2,00,000 unabsorbed depreciation, 8,00,000 business
  // loss). Eight years of 50,000 take 4,00,000 of the business loss; the other 4,00,000 lapses at the end of 2034-35, the
  // eighth year after. The depreciation waits behind the business loss, outlives it, and is set off in 2035-36 (1,50,000)
  // and 2036-37 (the last 50,000; 50,000 of that year's 1,00,000 taxed).
  const years: LossInput[] = fyRange('2026-27', 11).map((fy, i) => ({ fy, pbt: i === 0 ? -1000000 : i <= 8 ? 50000 : i === 9 ? 150000 : 100000, depreciation: i === 0 ? 200000 : 0 }));
  const s = setOffLosses(years);

  it('lets the business loss lapse after its eighth year and carries the depreciation on', () => {
    expect([s[0].lossBusiness, s[0].lossDepreciation]).toEqual([800000, 200000]);
    expect(s.slice(1, 9).every((y) => y.setOffBusiness === 50000 && y.setOffDepreciation === 0 && y.taxable === 0)).toBe(true);
    expect(s[8].fy).toBe('2034-35');
    expect([s[8].lapsed, s[8].carriedBusiness, s[8].carriedDepreciation]).toEqual([400000, 0, 200000]);
    expect([s[9].setOffDepreciation, s[9].taxable, s[9].carried]).toEqual([150000, 0, 50000]);
    expect([s[10].setOffDepreciation, s[10].taxable, s[10].carried]).toEqual([50000, 50000, 0]);
    // Each year balances: brought + this year's loss − set off − lapsed = carried.
    for (const y of s) expect(y.brought + y.loss - y.setOff - y.lapsed).toBeCloseTo(y.carried, 6);
  });

  it('is worked again by running totals, and both agree', () => {
    const c = lossesCheck(years);
    s.forEach((y, i) => expect([c[i].taxable, c[i].carried, c[i].lapsed]).toEqual([y.taxable, y.carried, y.lapsed]));
  });

  it('brings in a loss from before the first year only while its eight years last', () => {
    const two = fyRange('2026-27', 2).map((fy) => ({ fy, pbt: 300000, depreciation: 0 }));
    // From 2017-18: its eighth year was 2025-26, so it lapsed before 2026-27 and is not brought in.
    expect(setOffLosses(two, { business: [{ fy: '2017-18', amount: 500000 }] })[0].brought).toBe(0);
    // From 2018-19: 2026-27 is its eighth year; it sets off 3,00,000 and the other 2,00,000 lapses at that year's end.
    const late = setOffLosses(two, { business: [{ fy: '2018-19', amount: 500000 }] });
    expect([late[0].setOff, late[0].taxable, late[0].lapsed, late[1].brought, late[1].taxable]).toEqual([300000, 0, 200000, 0, 300000]);
    // Unabsorbed depreciation from before has no limit; it comes after a business loss.
    const both = setOffLosses(two, { business: [{ fy: '2024-25', amount: 100000 }], depreciation: 400000 });
    expect([both[0].setOffBusiness, both[0].setOffDepreciation, both[1].setOffDepreciation, both[1].taxable]).toEqual([100000, 200000, 200000, 100000]);
    for (const b of [{ business: [{ fy: '2018-19', amount: 500000 }] }, { business: [{ fy: '2024-25', amount: 100000 }], depreciation: 400000 }]) {
      const c = lossesCheck(two, b);
      setOffLosses(two, b).forEach((y, i) => expect([c[i].taxable, c[i].carried, c[i].lapsed]).toEqual([y.taxable, y.carried, y.lapsed]));
    }
  });

  /*
   * TAX1b, the review of PR #293 (fictional, model-worked by hand 28-11-2026, not Rahul's): a business loss of 5,00,000
   * brought in from 2025-26; 2026-27's profit before tax is 6,00,000, of which 2,00,000 is other income (interest, rent).
   * The business loss takes only the business's profit, 6,00,000 − 2,00,000 = 4,00,000 (s. 72(1) of the 1961 Act, s. 112(1)
   * of the 2025 Act): taxed 6,00,000 − 4,00,000 = 2,00,000, and 5,00,000 − 4,00,000 = 1,00,000 carried. Before, the whole
   * 5,00,000 was set off and 1,00,000 taxed. With 1,50,000 of unabsorbed depreciation brought in too, it takes any income,
   * so 1,50,000 of the 2,00,000 left: taxed 50,000, the 1,00,000 of business loss still carried. A year whose business makes
   * a loss inside a profit (business −50,000, other income 1,00,000) sets none of the business loss off, only depreciation.
   */
  it('sets a business loss brought forward against the business’s profit only, never its other income', () => {
    const one: LossInput[] = [{ fy: '2026-27', pbt: 600000, depreciation: 100000, other: 200000 }];
    const b = { business: [{ fy: '2025-26', amount: 500000 }] }, both = { ...b, depreciation: 150000 };
    const [x] = setOffLosses(one, b), [y] = setOffLosses(one, both);
    expect([x.setOffBusiness, x.setOffDepreciation, x.taxable, x.carriedBusiness, x.carried]).toEqual([400000, 0, 200000, 100000, 100000]);
    expect([y.setOffBusiness, y.setOffDepreciation, y.taxable, y.carriedBusiness, y.carriedDepreciation]).toEqual([400000, 150000, 50000, 100000, 0]);
    const [z] = setOffLosses([{ fy: '2026-27', pbt: 50000, depreciation: 0, other: 100000 }], both);
    expect([z.setOffBusiness, z.setOffDepreciation, z.taxable, z.carried]).toEqual([0, 50000, 0, 600000]);
    // No other income given: the whole profit is the business's, as before.
    expect(setOffLosses([{ fy: '2026-27', pbt: 600000, depreciation: 0 }], b)[0].taxable).toBe(100000);
    for (const [ys, before] of [[one, b], [one, both], [[{ fy: '2026-27', pbt: 50000, depreciation: 0, other: 100000 }], both]] as const) {
      const c = lossesCheck(ys as LossInput[], before), s = setOffLosses(ys as LossInput[], before);
      s.forEach((v, i) => expect([c[i].taxable, c[i].carried, c[i].lapsed]).toEqual([v.taxable, v.carried, v.lapsed]));
    }
  });

  it('sets nothing off when the user chooses not to count losses: each year taxed on its own profit (is conservative)', () => {
    const n = setOffLosses(years, { notCounted: true });
    expect(n.map((y) => y.taxable)).toEqual(years.map((y) => Math.max(0, y.pbt)));
    expect(anyLoss(n)).toBe(false);
    expect(lossesCheck(years, { notCounted: true }).map((y) => y.taxable)).toEqual(n.map((y) => y.taxable));
  });
});

describe('the law and the entry for a loss carried in', () => {
  it('cites each Act the years fall under', () => {
    expect(lossesLaw(['2026-27', '2027-28'])).toBe('Income-tax Act, 2025: section 112(1) and (2), section 33(11)');
    expect(lossesLaw(['2024-25', '2025-26'])).toBe('Income-tax Act, 1961: section 72(1) and (3), section 32(2)');
    expect(lossesLaw(['2025-26', '2026-27'])).toBe('Income-tax Act, 1961: section 72(1) and (3), section 32(2), to 2025-26; Income-tax Act, 2025: section 112(1) and (2), section 33(11), from 2026-27');
    expect(lossesMethod(['2026-27'])).toMatch(/\(Income-tax Act, 2025: section 112\(1\) and \(2\), section 33\(11\)\)\.$/);
  });

  it('asks for the year a business loss carried in arose, before the first year', () => {
    const proj = (lossesBefore: ProjectionYear['lossesBefore']) => [{ fy: '2026-27', lossesBefore } as ProjectionYear];
    expect(lossesBeforeNeeds(proj({ business: [{ fy: '', amount: 100000 }] }))).toEqual(['The year the business loss of 100000 arose, before 2026-27']);
    expect(lossesBeforeNeeds(proj({ business: [{ fy: '2026-27', amount: 100000 }] }))).toHaveLength(1);
    expect(lossesBeforeNeeds(proj({ business: [{ fy: '2024-25', amount: 100000 }], depreciation: 0 }))).toEqual([]);
    expect(lossesBeforeNeeds(proj({ depreciation: -1 }))).toEqual(['The unabsorbed depreciation brought forward, as zero or more']);
  });

  it('reads the DSCR page’s entry: the amounts typed, or no set-off at all', () => {
    const at = (losses: State['losses']) => lossesBeforeIn({ losses } as State);
    expect(at(undefined)).toBeUndefined();
    expect(at({ business: '1.5 L', fy: '2024-25' })).toEqual({ business: [{ fy: '2024-25', amount: 150000 }] });
    expect(at({ depreciation: '50,000' })).toEqual({ depreciation: 50000 });
    expect(at({ business: '1 L', count: 'no' })).toEqual({ notCounted: true });
    // TAX1b: a loss a year, each on its own line; a blank line is passed over, an amount without its year is asked for.
    expect(at({ business: '1.5 L', fy: '2024-25', more: [{ business: '40,000', fy: '2019-20' }, {}] }))
      .toEqual({ business: [{ fy: '2024-25', amount: 150000 }, { fy: '2019-20', amount: 40000 }] });
    expect(at({ more: [{ business: '40,000' }] })).toEqual({ business: [{ fy: '', amount: 40000 }] });
    // The years offered: the eight before the first, latest first.
    expect(lossYearsBefore('2026-27')).toEqual(['2025-26', '2024-25', '2023-24', '2022-23', '2021-22', '2020-21', '2019-20', '2018-19']);
  });

  it('gives the DSCR its loss lines beside the sum, and none without a loss', () => {
    const s = setOffLosses([{ fy: '2026-27', pbt: -100000, depreciation: 0 }, { fy: '2027-28', pbt: 300000, depreciation: 0 }]);
    const lines = lossLines(s);
    expect(lines.map((l) => [l.label, l.kind])).toEqual([[LOSS_LINES.brought, 'memo'], [LOSS_LINES.setOff, 'memo'], [LOSS_LINES.taxable, 'memo'], [LOSS_LINES.carried, 'memo']]);
    expect(lines[2].n).toEqual([0, 200000]);
    expect(lossLines(undefined)).toEqual([]);
  });
});

/*
 * The page's other readings take the same loss (the TAX1 review): case A (tests/fixtures/case-a.ts) with a business loss of
 * 6,00,000 from 2024-25. 2026-27's 1,59,000 before tax is all set off (tax 39,750 saved); 2027-28's 4,68,000 takes the
 * 4,41,000 left: taxed 27,000, tax 6,750 (1,17,000 before). 2026-27: 4,50,000 / 3,41,000 = 1.3196, now the lowest year;
 * the total 21,86,500 + 1,50,000 = 23,36,500 / 15,06,000 = 1.5515 (1.4519 without the loss).
 */
describe('the levers, the largest loan and the fewest instalments read the loss the page reads', () => {
  const A = { ...CASE_A, target: TARGETS, losses: { business: '6,00,000', fy: '2024-25' } } as State;
  it('the case they work on carries the loss, and its figures are the page’s', () => {
    const c = dscrCaseOf(A)!;
    expect(c.proj[0].lossesBefore).toEqual({ business: [{ fy: '2024-25', amount: 600000 }] });
    const r = runDscr(c, DSCR_AS_TYPED) as Plan;
    expect([r.statement.average?.toFixed(4), r.statement.minimum?.fy, r.statement.minimum?.dscr.toFixed(4)]).toEqual(['1.5515', '2026-27', '1.3196']);
    expect(preview(A).average).toBe(r.statement.average?.toFixed(2));
  });
  /*
   * TAX1b, a loss a year (fictional, model-worked by hand 28-11-2026): the same 6,00,000 typed as 4,00,000 from 2018-19 and
   * 2,00,000 from 2024-25. 2018-19's last year is 2026-27 (eight after it): that year's 1,59,000 comes off it, oldest first,
   * and its 2,41,000 left lapses at the year's end. 2027-28 sets off 2,00,000: taxed 4,68,000 − 2,00,000 = 2,68,000, tax
   * 67,000 (1,17,000 with no loss), so 50,000 saved besides 2026-27's 39,750: 21,86,500 + 89,750 = 22,76,250 / 15,06,000
   * = 1.5115 (1.5515 when the whole 6,00,000 was taken from 2024-25: one line for several years errs high, this way).
   * 2027-28 is now the lowest year: its cash 5,83,000 with no loss (1.1614 on its debt service of 5,02,000) + 50,000 =
   * 6,33,000 / 5,02,000 = 1.2610.
   */
  it('takes a loss a year, the oldest first and lapsing in its own year', () => {
    const B = { ...A, losses: { business: '4,00,000', fy: '2018-19', more: [{ business: '2,00,000', fy: '2024-25' }] } } as State;
    const r = runDscr(dscrCaseOf(B)!, DSCR_AS_TYPED) as Plan;
    expect([r.statement.average?.toFixed(4), r.statement.minimum?.dscr.toFixed(4)]).toEqual(['1.5115', '1.2610']);
    expect(r.statement.minimum?.fy).toBe('2027-28');
    expect(r.losses?.slice(0, 2).map((y) => [y.setOffBusiness, y.lapsed, y.taxable, y.carried])).toEqual([[159000, 241000, 0, 200000], [200000, 0, 268000, 0]]);
    expect(r.profit[1].tax).toBe(67000);
    expect(preview(B).statement?.lines.some((l) => l.id === 'lossLapsed')).toBe(true);
  });
  /*
   * TAX1c, case A-rent (fictional, model-worked by hand 13-12-2026, not Rahul's): case A with its 6,00,000 from 2024-25,
   * and 1,00,000 a year of its profit rent (house property, never business income). The profit is the same; only the
   * set-off moves. 2026-27: 1,59,000 before tax, the business's own 59,000: 59,000 set off, 1,00,000 taxed, tax 25,000
   * (nil with all of it the business's); cash 4,50,000 − 25,000 = 4,25,000 / 3,41,000 = 1.2463, the lowest year. 2027-28:
   * 4,68,000, the business's 3,68,000 set off, 1,00,000 taxed, tax 25,000 (6,750). 2028-29 takes the 1,73,000 left. The
   * whole 6,00,000 is still set off within the loan, so the tax saved over it is the same 25% of 6,00,000 = 1,50,000 and
   * the average holds at 1.5515; only when it is saved moves.
   */
  it('never sets a business loss against the rent inside the profit (case A-rent)', () => {
    const R = { ...A, losses: { ...A.losses, other: '1,00,000' } } as State, c = dscrCaseOf(R)!;
    expect(c.proj.every((y) => y.nonBusiness === 100000)).toBe(true);
    const r = runDscr(c, DSCR_AS_TYPED) as Plan;
    expect(r.losses?.slice(0, 3).map((y) => [y.setOffBusiness, y.taxable, y.carried])).toEqual([[59000, 100000, 541000], [368000, 100000, 173000], [173000, r.losses![2].taxable, 0]]);
    expect([r.profit[0].tax, r.profit[1].tax]).toEqual([25000, 25000]);
    expect([r.statement.average?.toFixed(4), r.statement.minimum?.fy, r.statement.minimum?.dscr.toFixed(4)]).toEqual(['1.5515', '2026-27', '1.2463']);
    // A rent typed but not understood is asked again.
    expect(preview({ ...A, losses: { ...A.losses, other: 'lots' } } as State).needs).toContain('The rent or interest inside the profit, as zero or more');
    // With no business loss typed it is not asked, so it is not taken.
    expect(dscrCaseOf({ ...A, losses: { depreciation: '1,00,000', other: '1,00,000' } } as State)!.proj[0].nonBusiness).toBeUndefined();
  });
  it('while a loss still needs its year, none of them is worked', () => {
    const s = { ...A, losses: { business: '6,00,000' } } as State, p = preview(s), need = 'The year the business loss of 600000 arose, before 2026-27';
    expect([dscrCaseOf(s), p.needs.includes(need), p.largest, p.fewest]).toEqual([undefined, true, undefined, undefined]);
    const proj: ProjectionYear[] = [{ ...dscrCaseOf(A)!.proj[0], lossesBefore: { business: [{ fy: '', amount: 600000 }] } }, ...dscrCaseOf(A)!.proj.slice(1)];
    const { loan, def } = dscrCaseOf(A)!, target = { average: 1.5, minimum: 1.2 };
    expect(maxLoanAmount(proj, loan, def, target)).toMatchObject({ needs: expect.arrayContaining([need]) });
    expect(shortestRepayment(proj, loan, def, target)).toMatchObject({ needs: expect.arrayContaining([need]) });
  });
});

/**
 * TAX1c point 1 (rule 15): an outside worked example. ICAI, Board of Studies, Intermediate Paper 3, Taxation, chapter 5
 * "Aggregation of Income, Set-off and Carry Forward of Losses" (Income-tax Act 1961 edition, for May 2026), Test Your
 * Knowledge question 1, Mr. F, A.Y. 2026-27: question on page 5.29, answer on page 5.31
 * (https://resource.cdn.icai.org/87172bos-aps1794-ch5.pdf, listed at https://boslive.icai.org/sm_unit_details.php?c_id=1052).
 * The figures, as printed: house property 1,25,000; business before depreciation 1,35,000; current depreciation 26,000;
 * tea business 1,20,000, 40% of it business income (48,000); short-term capital gain 56,000; dividends 80,000; a business
 * loss brought forward from six years before, 45,000. ICAI's answer: business 1,35,000 − 26,000 − 45,000 = 64,000, + 48,000
 * = 1,12,000; gross total income 1,25,000 + 1,12,000 + 56,000 + 80,000 = 3,73,000. The brought-forward long-term capital
 * loss of 90,000 sets off only against long-term gains and is outside these tools.
 *
 * In the engine's terms (FY 2025-26, the loss from 2019-20): profit 1,35,000 − 26,000 + 48,000 + 1,25,000 + 56,000 + 80,000
 * = 4,18,000, of which 1,25,000 + 56,000 + 80,000 = 2,61,000 is not the business's. The business's own 1,57,000 covers the
 * 45,000, so taxed 4,18,000 − 45,000 = 3,73,000, ICAI's figure.
 * The variant is model-worked, not ICAI's: the same year with a 2,00,000 loss. Only the business's 1,57,000 takes it; taxed
 * 4,18,000 − 1,57,000 = 2,61,000 (the other income whole), carried 2,00,000 − 1,57,000 = 43,000. Set against the whole
 * profit it would have been taxed 2,18,000, the error TAX1c named.
 */
describe('an outside worked example: ICAI’s Mr. F (TAX1c point 1)', () => {
  const F: LossInput[] = [{ fy: '2025-26', pbt: 418000, depreciation: 26000, other: 261000 }];
  it('sets the 45,000 off against the business alone: gross total income 3,73,000, as ICAI’s answer', () => {
    const before = { business: [{ fy: '2019-20', amount: 45000 }] };
    const [y] = setOffLosses(F, before), [c] = lossesCheck(F, before);
    expect([y.setOffBusiness, y.taxable, y.carried, y.lapsed]).toEqual([45000, 373000, 0, 0]);
    expect([c.taxable, c.carried]).toEqual([373000, 0]);
  });
  it('a loss larger than the business’s income leaves the house property, gains and dividends whole (model-worked variant)', () => {
    const before = { business: [{ fy: '2019-20', amount: 200000 }] };
    const [y] = setOffLosses(F, before), [c] = lossesCheck(F, before);
    expect([y.setOffBusiness, y.taxable, y.carried]).toEqual([157000, 261000, 43000]);
    expect([c.taxable, c.carried]).toEqual([261000, 43000]);
  });
});
