/**
 * TAX1 (D-POL-28): a loss carried forward and set off as the Income-tax Acts allow, through the one tax engine
 * (engine/tax.ts setOffLosses, worked again by engine/dscr-check.ts lossesCheck). Fictional cases, model-worked by hand
 * and again by a short Python loop; none from any office or employer (CLAUDE.md 15).
 *
 * PAPER2's much-worse case, the project report's sample (Meera Foods, a firm at 30% and 4% cess, 31.2%) with sales 20%
 * lower, materials 4 points more of sales and the first sales 3 months late, made on 15 October 2026:
 * - 2027-28: profit before tax −1,12,646.01, after depreciation of 3,60,000. The loss is less than the year's
 *   depreciation, so all of it is unabsorbed depreciation (no time limit); nil tax.
 * - 2028-29: profit before tax 2,91,801.61, less the 1,12,646.01 brought forward, leaves 1,79,155.61 taxed; tax at 31.2%
 *   55,896.55 (it was 91,042.10 on the whole profit). Profit after tax 2,35,905.06, + depreciation 3,09,000 + preliminary
 *   expenses written off 27,000 + term-loan interest 1,44,202.77 = cash available 7,16,107.83, against debt service
 *   4,58,936.17: DSCR 1.5604 (it was 6,80,962.28 ÷ 4,58,936.17 = 1.4838, low by the tax on the loss, 35,145.55).
 * - Over the loan: 39,63,323.97 ÷ 22,94,680.83 = 1.7272 (it was 1.7119).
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

describe("PAPER2's much-worse case: the loss of 2027-28 lowers the tax of 2028-29", () => {
  let base: Report, much: Report;
  beforeAll(() => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    const x = inputOf(reportExample());
    base = projectReport(x) as Report; much = projectReport(worse(x, SEVERE)) as Report;
  });
  afterAll(() => { vi.useRealTimers(); });

  it('sets the 2027-28 loss off against 2028-29, as worked by hand', () => {
    const [y28, y29] = much.years;
    expect([y28.fy, y29.fy]).toEqual(['2027-28', '2028-29']);
    expect(y28.pbt).toBeCloseTo(-112646.01, 2);
    expect(y28.tax).toBe(0);
    expect(y29.pbt).toBeCloseTo(291801.61, 2);
    expect(y29.tax).toBeCloseTo(55896.55, 2);
    const [l28, l29] = much.plan.losses!;
    expect([l28.lossDepreciation, l28.lossBusiness, l28.carried]).toEqual([expect.closeTo(112646.01, 2), 0, expect.closeTo(112646.01, 2)]);
    expect([l29.brought, l29.setOffDepreciation, l29.taxable, l29.carried]).toEqual([expect.closeTo(112646.01, 2), expect.closeTo(112646.01, 2), expect.closeTo(179155.61, 2), 0]);
    const row = much.plan.statement.rows[1];
    expect(row.available).toBeCloseTo(716107.83, 2);
    expect(row.service).toBeCloseTo(458936.17, 2);
    expect(row.dscr!).toBeCloseTo(1.560365, 6);
    expect(much.average).toBeCloseTo(1.727179, 6);
  });

  it('works the same figures a second way: from the profits alone, and the cash from its parts', () => {
    const [y28, y29] = much.years, rate = 0.312;
    // The loss is under the year's depreciation, so all of it carries with no time limit and the next profit takes it.
    expect(-y28.pbt).toBeLessThan(y28.depreciation);
    const taxable = y29.pbt + y28.pbt, tax = taxable * rate;
    expect(y29.tax).toBeCloseTo(tax, 6);
    const row = much.plan.statement.rows[1];
    expect(row.available).toBeCloseTo(y29.pbt - tax + y29.depreciation + y29.preliminary + y29.tlInterest, 6);
    // Before TAX1 the whole profit was taxed: lower by the tax on the loss, 1.4838 and 1.7119 over the loan.
    const before = row.available - -y28.pbt * rate;
    expect(before / row.service!).toBeCloseTo(1.483784, 6);
    const t = much.plan.statement.total!;
    expect((t.available + y28.pbt * rate) / t.service).toBeCloseTo(1.711863, 6);
  });

  it('shows the loss lines under the profit before tax in the profit and loss, beside the sum, never in it', () => {
    const pl = viewOf(much).tables.find((t) => t.id === 'pl')!, labels = pl.rows.map((r) => r.label);
    const at = labels.indexOf('Profit before tax');
    expect(labels.slice(at, at + 6)).toEqual(['Profit before tax', LOSS_LINES.brought, LOSS_LINES.setOff, LOSS_LINES.taxable, LOSS_LINES.carried, 'Less: tax']);
    const memo = pl.rows.filter((r) => r.memo);
    expect(memo.every((r) => !r.kind)).toBe(true);
    const taxed = pl.rows.find((r) => r.label === LOSS_LINES.taxable)!;
    expect(taxed.values.slice(0, 2)).toEqual(['0', '1,79,156']);
    expect(pl.rows.find((r) => r.label === LOSS_LINES.carried)!.values.slice(0, 2)).toEqual(['1,12,646', '0']);
  });

  it('leaves a run with no loss as it was: no loss lines, each year taxed on its own profit', () => {
    expect(base.plan.losses).toBeUndefined();
    expect(base.years[0].tax).toBeCloseTo(base.years[0].pbt * 0.312, 6);
    expect(base.years[0].tax).toBeCloseTo(234558.74, 2);
    expect(base.average).toBeCloseTo(2.905407, 6);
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

  it('sets nothing off when the user chooses not to count losses: each year taxed on its own profit (errs low)', () => {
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
  it('while a loss still needs its year, none of them is worked', () => {
    const s = { ...A, losses: { business: '6,00,000' } } as State, p = preview(s), need = 'The year the business loss of 600000 arose, before 2026-27';
    expect([dscrCaseOf(s), p.needs.includes(need), p.largest, p.fewest]).toEqual([undefined, true, undefined, undefined]);
    const proj: ProjectionYear[] = [{ ...dscrCaseOf(A)!.proj[0], lossesBefore: { business: [{ fy: '', amount: 600000 }] } }, ...dscrCaseOf(A)!.proj.slice(1)];
    const { loan, def } = dscrCaseOf(A)!, target = { average: 1.5, minimum: 1.2 };
    expect(maxLoanAmount(proj, loan, def, target)).toMatchObject({ needs: expect.arrayContaining([need]) });
    expect(shortestRepayment(proj, loan, def, target)).toMatchObject({ needs: expect.arrayContaining([need]) });
  });
});
