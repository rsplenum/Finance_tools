import { describe, expect, it } from 'vitest';
import DATA from '../engine/data/dscr-officer.json';
import { debtStack, debtByYear, dscrBars, dscrDiagnosisOf, dscrFragilityOf, dscrMakeItWork, dscrMethods, dscrOfficerQueries, dscrRoomTones, dscrStress, fullYearsOf, holidayBurden, loanStep, runSeat, seatRead, withDscrSeat, type DscrQueryId, type DscrSeat } from '../engine/dscr-officer';
import { planStatement, shortfall, type Plan, type ProjectionYear } from '../engine/dscr';
import type { DscrCase } from '../engine/dscr-plan';
import { breakPoints, rateRaised } from '../engine/lender';
import { fyRange } from '../engine/dscr';
import type { LoanTerms } from '../engine/loan';
import { CASE_S } from './dscr-plan.test';

const YEAR = { assetIncome: 0, depreciation: 1_00_000, nonCash: 0, interestOther: 0, leaseRentals: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25 };
const years = (over: Partial<ProjectionYear> = {}, n = 16): ProjectionYear[] => fyRange('2026-27', n).map((fy) => ({ fy, pbdit: 8_00_000, ...YEAR, ...over }));
const DEF = CASE_S.def;
/* The case worked by hand. ₹12,00,000 at 10%, drawn April 2026, 48 equal principal months of ₹25,000. A year's interest is
 * (12 × opening − 25,000 × 66) ÷ 120: 1,06,250; 76,250; 46,250; 16,250, so debt service is 4,06,250; 3,76,250; 3,46,250;
 * 3,16,250, in all 14,45,000. Cash = 75% × (8,00,000 − 1,00,000 − interest) + 1,00,000 + interest = 6,25,000 + a quarter of
 * the interest: 6,51,562.50; 6,44,062.50; 6,36,562.50; 6,29,062.50, in all 25,61,250. */
const LOAN: LoanTerms = { amount: 12_00_000, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, instalments: 48, frequency: 'monthly', style: 'equal-principal' };
const HAND: DscrCase = { proj: years(), shown: 4, loan: LOAN, def: DEF, target: { average: 1.5, minimum: 1.25 } };
const planOf = (c: DscrCase): Plan => { const r = planStatement(c.proj, c.loan, c.def, c.start); if (!('statement' in r)) throw new Error(JSON.stringify(r)); return r; };
const ask = (c: DscrCase) => dscrOfficerQueries(c, planOf(c)), ids = (c: DscrCase) => ask(c).map((q) => q.id);
const one = (c: DscrCase, id: DscrQueryId) => { const q = ask(c).find((v) => v.id === id); if (!q) throw new Error(`${id} not asked: ${ids(c).join()}`); return q; };

describe('the hand-worked case', () => {
  it('a company: cash with nothing drawn', () => {
    const s = planOf(HAND).statement;
    expect(s.minimum).toMatchObject({ fy: '2026-27' });
    expect(s.minimum!.dscr).toBeCloseTo(651562.5 / 406250, 9);
    expect(s.average).toBeCloseTo(2561250 / 1445000, 9);
    expect(ids({ ...HAND, proj: years({ taxBy: 'company', taxPct: undefined }) })).not.toContain('no-drawings');
  });
  it('a proprietor drawing ₹20,000 per month: ₹2,40,000 off each year, and what each reading is short by', () => {
    const c = { ...HAND, proj: years({ drawings: 2_40_000 }) }, s = planOf(c).statement;
    expect(s.minimum!.dscr).toBeCloseTo(411562.5 / 406250, 9);
    // 1.25 × 4,06,250 − 4,11,562.50 = 96,250; 1.5 × 14,45,000 − 16,01,250 = 5,66,250.
    expect(one(c, 'worst-year')).toMatchObject({ tone: 'stop', fy: '2026-27' });
    expect(one(c, 'worst-year').by).toBeCloseTo(96250, 2);
    expect(one(c, 'worst-year').says).toContain('₹96,250 short');
    expect(one(c, 'average').by).toBeCloseTo(566250, 2);
  });
  it('asks nothing of a sound case', () => expect(ids(HAND)).toEqual([]));
});

describe('the part years', () => {
  /* ₹24,00,000 at 12%, drawn October 2026, 24 equal months of ₹1,00,000; ₹18,00,000 a year and no tax, so cash is
   * 18,00,000 whatever the interest. Interest 1,29,000; 1,50,000; 21,000. Service 7,29,000; 13,50,000; 6,21,000: 27,00,000. */
  const c: DscrCase = { ...HAND, proj: years({ pbdit: 18_00_000, depreciation: 0, taxPct: 0 }), loan: { ...LOAN, amount: 24_00_000, ratePct: 12, disbursed: '2026-10', instalments: 24 } };
  it('the average is 2.00 with them and 1.33 without', () => {
    const s = planOf(c).statement, f = fullYearsOf(s);
    expect(s.average).toBeCloseTo(2, 9);
    expect(f.parts).toEqual(['2026-27', '2028-29']);
    expect(f.average).toBeCloseTo(18 / 13.5, 9);
    expect(one(c, 'part-year').eq).toBe('Average 2.00 over all years, 1.33 over full years');
  });
  it('an older loan running beside it does not make a part year full', () => {
    /* The same loan, and an older one of ₹3,60,000 at nil interest in 36 months of ₹10,000 from April 2026: ₹1,20,000 more
     * is due each year, 8,49,000; 14,70,000; 7,41,000. The new loan's part years stay part years: 18,00,000 ÷ 14,70,000 = 1.2245. */
    const old = { ...c, loan: { ...c.loan, alongside: { running: [{ amount: 3_60_000, ratePct: 0, start: '2026-04', tenureMonths: 36, holidayMonths: 0, frequency: 'monthly', style: 'equal-principal' }] } } } as DscrCase;
    const s = planOf(old).statement, f = fullYearsOf(s, debtStack(old, { statement: s }).part);
    expect(s.rows.slice(0, 3).map((r) => Math.round(r.service))).toEqual([849000, 1470000, 741000]);
    expect(f.parts).toEqual(['2026-27', '2028-29']);
    expect(f.average).toBeCloseTo(18 / 14.7, 9);
    expect(one(old, 'part-year').eq).toBe('Average 1.76 over all years, 1.22 over full years');
  });
  it('nothing is said when the full years pass by themselves', () => expect(ids({ ...c, proj: years({ pbdit: 24_00_000, depreciation: 0, taxPct: 0 }) })).not.toContain('part-year'));
});

describe('the officer’s other questions', () => {
  it('a proprietor and a firm drawing nothing are asked; once drawn, not', () => {
    expect(one({ ...HAND, proj: years({ taxBy: 'proprietor', taxPct: undefined }) }, 'no-drawings').eq).toBe('Household drawings ₹0');
    expect(one({ ...HAND, proj: years({ taxBy: 'firm', taxPct: undefined }) }, 'no-drawings').eq).toBe('Partners’ drawings ₹0');
    expect(ids({ ...HAND, proj: years({ taxBy: 'proprietor', taxPct: undefined, drawings: 60_000 }) })).not.toContain('no-drawings');
    expect(ids(HAND)).not.toContain('no-drawings');
  });
  it('a year that repays out of depreciation', () => {
    /* ₹10,00,000 over 48 months: first year 2,50,000 + 88,541.67. Profit 5,00,000 − 5,00,000 of depreciation − interest is a
     * loss of 88,541.67; cash 5,00,000 ÷ 3,38,541.67 = 1.48, and nil without the depreciation. */
    const c: DscrCase = { ...HAND, proj: years({ pbdit: 5_00_000, depreciation: 5_00_000, taxPct: 0 }), loan: { ...LOAN, amount: 10_00_000 } };
    const q = one(c, 'depreciation');
    expect(q).toMatchObject({ fy: '2026-27', eq: 'DSCR 1.48 with depreciation, 0.00 without' });
    expect(q.says).toContain('a loss of ₹88,542');
    expect(ids(HAND)).not.toContain('depreciation');
  });
  it('existing loans that crowd out the new one', () => {
    /* ₹25,000 of interest and ₹1,50,000 of principal a year: cash 6,51,562.50 + a quarter of 25,000 = 6,57,812.50, over
     * 5,81,250 = 1.13, against 1.60 on the new loan alone. */
    const c = { ...HAND, proj: years({ otherLoansInterest: 25_000, otherLoansPrincipal: 1_50_000 }) }, q = one(c, 'existing-debt');
    expect(q.eq).toBe('Lowest DSCR 1.60 on the new loan alone, 1.13 with existing loans');
    expect(q.is).toBeCloseTo(657812.5 / 581250, 9);
    expect(q.by).toBeCloseTo(175000, 2);
  });
  it('existing and proposed loans side by side: each lot by hand, and the two make the year’s debt service', () => {
    // The hand-worked loan beside ₹6,00,000 at 12% drawn April 2025, 24 equal principal months of ₹25,000. In 2026-27 it opens at
    // ₹3,00,000: principal 3,00,000, interest 1% × 25,000 × (12 + 11 + … + 1) = 1% × 25,000 × 78 = 19,500; nothing after.
    const c: DscrCase = { ...HAND, loan: { ...LOAN, alongside: { running: [{ amount: 6_00_000, ratePct: 12, start: '2025-04', holidayMonths: 0, tenureMonths: 24, frequency: 'monthly', style: 'equal-principal' }] } } };
    const { rows, total } = debtByYear(c, planOf(c))!;
    expect(total!.existing).toBeCloseTo(3_19_500, 2);
    expect(total!.proposed).toBeCloseTo(14_45_000, 2);
    expect(rows.map((r) => r.fy)).toEqual(planOf(c).statement.rows.map((r) => r.fy));
    expect(rows[0].existing.interest).toBeCloseTo(19_500, 2);
    expect(rows[0].existing.principal).toBeCloseTo(3_00_000, 2);
    expect(rows[0].proposed.service).toBeCloseTo(4_06_250, 2);
    expect(rows[0].total.service).toBeCloseTo(7_25_750, 2);
    expect(rows.slice(0, 4).map((r) => Math.round(r.total.owed!))).toEqual([9_00_000, 6_00_000, 3_00_000, 0]);
    expect(rows[1].existing.service).toBe(0);
    // Alone, the year is the hand-worked one; together, the interest saves its quarter in tax: 6,25,000 + 1,25,750 ÷ 4.
    expect(rows[0].alone).toBeCloseTo(651562.5 / 406250, 9);
    expect(rows[0].dscr).toBeCloseTo((6_25_000 + 1_25_750 / 4) / 7_25_750, 9);
    expect(debtByYear(HAND, planOf(HAND))).toBeUndefined();
  });
  it('a loan given only by its instalment is counted whole, and no balance is stated for it', () => {
    const c = { ...HAND, proj: years({ existingEmis: 1_20_000 }) }, { rows } = debtByYear(c, planOf(c))!;
    expect(rows[0].existing).toEqual({ interest: 0, principal: 0, whole: 1_20_000, service: 1_20_000 });
    expect(rows[0].total).toEqual({ service: planOf(c).statement.rows[0].service });
  });
  it('working-capital interest that sinks the ratio only when it is counted as debt service', () => {
    /* ₹2,00,000 of it: cash 6,51,562.50 − 1,50,000 = 5,01,562.50, over 4,06,250 = 1.2346; use ₹1,60,000: 5,31,562.50 ÷ 4,06,250
     * = 1.31, and with it on both sides 6,91,562.50 ÷ 5,66,250 = 1.22. */
    const c = { ...HAND, target: { minimum: 1.25 }, proj: years({ interestOther: 1_60_000 }) }, q = one(c, 'all-borrowings');
    expect(q.is).toBeCloseTo(691562.5 / 566250, 9);
    expect(q.eq).toBe('Lowest DSCR 1.31 on term loans, 1.22 on all borrowings');
  });
  it('a moratorium’s capitalised interest and what it does to the instalment', () => {
    /* ₹10,00,000 at 1% a month for 12 months: 10,00,000 × (1.01^12 − 1) = 1,26,825.03; over 48 instalments, 1% ÷ (1 − 1.01^−48)
     * = 0.0263338 of it a month, 3,339.79. */
    const loan: LoanTerms = { ...LOAN, amount: 10_00_000, ratePct: 12, moratoriumMonths: 12, holidayInterest: 'added', style: 'emi' };
    const added = 1e6 * (1.01 ** 12 - 1), adds = (added * 0.01) / (1 - 1.01 ** -48), b = holidayBurden(loan)!;
    expect(b.added).toBeCloseTo(added, 2); expect(b.adds).toBeCloseTo(adds, 2);
    const q = one({ ...HAND, loan }, 'moratorium');
    expect(q.says).toBe('Interest continues during a moratorium, so banks add it to the loan if you do not pay it every month. In 12 months that adds ₹1,26,825, which raises each instalment by ₹3,340.');
    // Paid as it falls due: 12 × 10,000.
    expect(one({ ...HAND, loan: { ...loan, holidayInterest: 'paid' } }, 'moratorium').by).toBeCloseTo(120000, 2);
    expect(ids({ ...HAND, loan: { ...loan, moratoriumMonths: 3, holidayInterest: 'paid' } })).not.toContain('moratorium');
  });
  it('a passing case that a dearer rate or a small fall in profit sinks', () => {
    // The minimum put a hair under the case's own 1.6038: a point on the rate, or 5% off the profit, takes it below.
    const c = { ...HAND, target: { minimum: 1.6 } };
    expect(ids(c)).toEqual(['thin-rate', 'thin-profit']);
    // 5% off: 6,51,562.50 − 75% × 40,000 = 6,21,562.50 ÷ 4,06,250 = 1.53.
    expect(one(c, 'thin-profit').is).toBeCloseTo(621562.5 / 406250, 9);
    // 11%: interest 1,16,875; cash 6,54,218.75 ÷ 4,16,875.
    expect(one(c, 'thin-rate').is).toBeCloseTo(654218.75 / 416875, 9);
  });
});

describe('a seat', () => {
  it('reads back what was entered, and writes each lever', () => {
    expect(seatRead(HAND)).toEqual({ amount: 1200000, ratePct: 10, tenure: 48, moratorium: 0, style: 'equal-principal', profit: 800000, growth: 0, drawings: 0 });
    const y = withDscrSeat(HAND, { profit: 9_00_000, growth: 10, drawings: 5000, tenure: 60, moratorium: 6 })!;
    expect(y.proj[2].pbdit).toBeCloseTo(9_00_000 * 1.21, 4);
    expect(y.proj[0].drawings).toBe(60000);
    expect(y.loan).toMatchObject({ instalments: 54, moratoriumMonths: 6 });
  });
  it('working-capital interest grows with the profit only where it did', () => {
    const c = { ...HAND, proj: years({ interestOther: 50_000 }) };
    expect(withDscrSeat({ ...c, interestGrows: true }, { growth: 10 })!.proj[1].interestOther).toBeCloseTo(55000, 6);
    expect(withDscrSeat(c, { growth: 10 })!.proj[1].interestOther).toBe(50000);
  });
  it('no seat past the longest tenure, or with under a year of instalments', () => {
    expect(withDscrSeat(HAND, { tenure: 192 })).toBeUndefined();
    expect(withDscrSeat(HAND, { tenure: 18, moratorium: 12 })).toBeUndefined();
  });
});

describe('the margin of safety', () => {
  it('each room holds, and one step more fails; the profit’s agrees with the bank’s break point', () => {
    const f = dscrFragilityOf(HAND)!, ok = (p: object) => !shortfall(runSeat(HAND, {}, p)!.statement, { minimum: 1.25 });
    expect(ok({ profitPct: f.profit!.room })).toBe(true); expect(ok({ profitPct: f.profit!.room + 0.1 })).toBe(false);
    expect(ok({ ratePoints: f.rate!.room })).toBe(true); expect(ok({ ratePoints: f.rate!.room + 0.05 })).toBe(false);
    expect(ok({ cost: f.outgo!.room })).toBe(true); expect(ok({ cost: f.outgo!.room + 1 })).toBe(false);
    // By hand: headroom 6,51,562.50 − 1.25 × 4,06,250 = 1,43,750; ÷ 75% = 1,91,666.67 of profit: 23.96%, and 15,972 a month of cost.
    expect(f.profit!.room).toBe(23.9); expect(f.outgo).toMatchObject({ of: 'cost', room: 15972 });
    const b = breakPoints(HAND.proj, HAND.loan, DEF, 1.25);
    expect(b && 'pbdit' in b && b.pbdit!.pct).toBeCloseTo(23.958, 2);
  });
  it('says when the average fails sooner', () => {
    // 25,61,250 − 1.5 × 14,45,000 = 3,93,750 over four years; ÷ 75% ÷ 32,00,000 = 16.4%.
    expect(dscrFragilityOf(HAND)!.profit!.sooner).toEqual({ id: 'average', room: 16.4 });
  });
  it('drawings where they are entered, as a share of themselves', () => {
    const f = dscrFragilityOf({ ...HAND, proj: years({ drawings: 60_000 }) })!;
    // 1,43,750 − 60,000 = 83,750 a year: 6,979 a month on 5,000.
    expect(f.outgo).toMatchObject({ of: 'drawings', room: 6979 });
    expect(f.outgo!.pct).toBeCloseTo((6979 / 5000) * 100, 6);
  });
  it('none while a benchmark is missed; thin rooms read Low', () => {
    expect(dscrFragilityOf(CASE_S)).toBeUndefined();
    expect(dscrRoomTones(dscrFragilityOf({ ...HAND, target: { minimum: 1.6 } })!)).toMatchObject({ profit: 'thin', rate: 'thin' });
  });
  it('the stresses, and each way to repay', () => {
    const s = dscrStress(HAND);
    expect(s.map((v) => [v.id, v.by])).toEqual([['rate', 1], ['rate', 2], ['profit', 10], ['profit', 20]]);
    expect(s[2].minimum!.dscr).toBeCloseTo((651562.5 - 60000) / 406250, 9);
    const m = dscrMethods(HAND), emi = (12e5 * (0.1 / 12)) / (1 - (1 + 0.1 / 12) ** -48);
    expect(m.map((v) => v.style)).toEqual(['emi', 'equal-principal', 'stepped']);
    expect(m[0].first).toBeCloseTo(emi, 2); expect(m[0].interest).toBeCloseTo(emi * 48 - 12e5, 0);
    expect(m[1]).toMatchObject({ meets: true }); expect(m[1].interest).toBeCloseTo(245000, 2);
  });
});

describe('the three arrangements', () => {
  const cases: [string, DscrCase][] = [['the hand case', HAND], ['the failing case', { ...CASE_S, target: { average: 1.5, minimum: 1.25 } }],
    ['drawings and a loan running', { ...HAND, proj: years({ drawings: 1_20_000, otherLoansInterest: 15_000, otherLoansPrincipal: 75_000 }) }]];
  for (const [name, c] of cases) it(`${name}: each clears both benchmarks run again from outside, within its caps`, () => {
    const got = dscrMakeItWork(c), typed = seatRead(c);
    expect(got.map((s) => s.id)).toEqual(['conservative', 'balanced', 'aggressive']);
    for (const s of got) {
      expect(s.works, s.id).toBe(true); expect(s.held, s.id).toBe(true);
      const y = withDscrSeat(c, s.seat)!, tenure = s.seat.tenure ?? typed.tenure;
      expect(shortfall(planOf(y).statement, c.target)).toBeUndefined();
      expect(tenure).toBeLessThanOrEqual(s.id === 'conservative' ? 84 : 120);
      expect(s.seat.profit ?? typed.profit).toBeLessThanOrEqual(typed.profit * (s.id === 'aggressive' ? 1.1 : 1) + 1);
      expect(s.seat.drawings ?? typed.drawings).toBeGreaterThanOrEqual(typed.drawings * (s.id === 'aggressive' ? 0.8 : s.id === 'balanced' ? 0.85 : 1) - 100);
      // Rahul, UX-99: the drawings come down before a higher profit is assumed, never beside drawings left as entered.
      if (s.seat.profit !== undefined && typed.drawings) expect(s.seat.drawings, s.id).toBeLessThan(typed.drawings);
      expect(s.room).toBeDefined();
    }
    const safe = withDscrSeat(c, got[0].seat)!;
    const up = planStatement(safe.proj, rateRaised(safe.loan, 1), c.def), down = planStatement(safe.proj.map((p) => ({ ...p, pbdit: p.pbdit! * 0.9 })), safe.loan, c.def);
    for (const r of [up, down]) expect('statement' in r && shortfall(r.statement, c.target)).toBeUndefined();
    expect(got[0].bars.every((b) => b.value! * 0.9 >= b.at)).toBe(true);
    // The Aggressive loan is the largest: one step more fails on every tenure and every way to repay it may use.
    const big = got[2], amount = (big.seat.amount ?? typed.amount) + loanStep(typed.amount);
    if ((big.seat.amount ?? 0) >= typed.amount && amount <= typed.amount * 1.5) for (let tenure = typed.tenure; tenure <= 120; tenure += 12) for (const style of ['emi', 'equal-principal', 'stepped'] as const) {
      if (style === 'equal-principal' && typed.style !== style) continue;
      const m = withDscrSeat(c, { ...big.seat, amount, tenure, style });
      if (m) expect(shortfall(planOf(m).statement, c.target), `${tenure} ${style}`).toBeDefined();
    }
  });
  it('a lever kept as entered never moves', () => {
    const c = cases[1][1];
    for (const s of dscrMakeItWork(c, { locked: ['amount', 'profit'] })) { expect(s.seat.amount).toBeUndefined(); expect(s.seat.profit).toBeUndefined(); }
    for (const s of dscrMakeItWork(c, { locked: ['amount', 'tenure', 'moratorium', 'style', 'profit', 'drawings'] })) { expect(s.seat).toEqual({}); expect(s.works).toBe(false); }
  });
  it('a business that earns nothing gets no arrangement said to work', () => {
    for (const s of dscrMakeItWork({ ...HAND, proj: years({ pbdit: 50_000 }) })) { expect(s.works).toBe(false); expect(s.still.length).toBeGreaterThan(0); }
  });
  it('a stretched borrower: no Conservative plan within its caps, and it says so', () => {
    const [safe] = dscrMakeItWork({ ...HAND, proj: years({ drawings: 1_80_000, otherLoansInterest: 25_000, otherLoansPrincipal: 1_50_000 }) }, {}, 'conservative');
    expect(safe).toMatchObject({ works: true, held: false });
  });
  it('the bars take the cash fall off every ratio', () => expect(dscrBars(planOf(HAND).statement, HAND.target, 10)[0].value).toBeCloseTo((651562.5 / 406250) * 0.9, 9));
});

describe('the caps Rahul ruled (UX-99)', () => {
  it('tenure 84, 120, 120; moratorium 6, 12, 18; drawings 0, 15, 20; profit 0, 0, 10', () =>
    expect(DATA.stances.map((d) => [d.tenureMost, d.moratoriumMost, d.drawingsPct, d.profitPct])).toEqual([[84, 6, 0, 0], [120, 12, 15, 0], [120, 18, 20, 10]]));
  it('drawings first, then the profit: a loan asked that needs both takes the drawings down in full before the profit moves', () => {
    /* Every other lever kept. The average binds: 25,61,250 less four years' drawings must be 1.5 × 14,45,000 = 21,67,500, so
     * at most ₹98,437 a year may be drawn. Of ₹1,20,000 a fifth off leaves 96,000: the cut alone does it. Of ₹1,60,000 it
     * leaves 1,28,000: the profit must bring 29,563 a year more after 25% tax, 39,417 on 8,00,000, or 5 whole points. */
    const keep = { locked: ['amount', 'tenure', 'moratorium', 'style'] as const }, of = (d: number) => dscrMakeItWork({ ...HAND, proj: years({ drawings: d }) }, { locked: [...keep.locked] }, 'aggressive')[0];
    const both = of(1_60_000), one = of(1_20_000);
    expect(both.works).toBe(true); expect(both.seat.profit).toBe(8_40_000); expect(both.seat.drawings! * 12).toBeLessThanOrEqual(1_60_000 * 0.82);
    expect(one.works).toBe(true); expect(one.seat.profit).toBeUndefined(); expect(one.seat.drawings! * 12).toBeLessThanOrEqual(98_437);
  });
});

describe('why the DSCR falls short, worked by hand', () => {
  it('a sound case has no reason', () => expect(dscrDiagnosisOf(HAND)).toBeUndefined());
  it('the drawings: 2,40,000 of 6,51,562.50 is 36.8%, and without them both benchmarks are met', () => {
    const d = dscrDiagnosisOf({ ...HAND, proj: years({ drawings: 2_40_000 }) })!;
    expect(d.drivers[0]).toBe('drawings'); expect(d).toMatchObject({ fy: '2026-27', drawings: 240000, existing: 0 });
    expect(d.before).toBeCloseTo(651562.5, 2); expect(d.cash).toBeCloseTo(411562.5, 2); expect(d.proposed).toBeCloseTo(406250, 2);
    expect(d.drawingsPct).toBeCloseTo((240000 / 651562.5) * 100, 6); expect(d.loadPct).toBeCloseTo((406250 / 411562.5) * 100, 6);
  });
  /* With ₹6,00,000 of profit before interest, depreciation and tax: cash = 75% × (6,00,000 − 1,00,000 − 1,06,250) + 1,00,000 + 1,06,250
   * = 5,01,562.50 against 4,06,250 due, a DSCR of 1.23. ₹20,000 a month is 2,40,000 a year: 2,61,562.50 is left, 1.55 times short. */
  it('nothing drawn: the cash read is the whole of it, and no word of drawings (UX-100)', () => {
    const d = dscrDiagnosisOf({ ...HAND, proj: years({ pbdit: 6_00_000 }) })!;
    expect(d.drawings).toBe(0); expect(d.cash).toBeCloseTo(501562.5, 2); expect(d.before).toBeCloseTo(501562.5, 2); expect(d.loadPct).toBeCloseTo((406250 / 501562.5) * 100, 6);
    expect(d.drivers).not.toContain('drawings'); expect(d.drawn).toBeUndefined();
  });
  it('₹20,000 per month drawn: the cash read is what is left, and the drawings are named, as they alone put it below the instalments (UX-100)', () => {
    const d = dscrDiagnosisOf({ ...HAND, proj: years({ pbdit: 6_00_000, drawings: 20_000 * 12 }) })!;
    expect(d.drawings).toBe(240000); expect(d.before).toBeCloseTo(501562.5, 2); expect(d.cash).toBeCloseTo(261562.5, 2); expect(d.service).toBeCloseTo(406250, 2);
    expect(d.loadPct).toBeCloseTo((406250 / 261562.5) * 100, 6); expect(d.drawn).toBe(true); expect(d.drivers).toContain('drawings');
  });
  it('the loans already running: 2,50,000 per year beside it, and alone the new loan passes', () => {
    /* Interest of 25,000 of the older loan costs the profit 75% of it after tax and is added back: cash 6,57,812.50;
     * debt service 4,06,250 + 2,50,000 = 6,56,250. */
    const d = dscrDiagnosisOf({ ...HAND, proj: years({ otherLoansInterest: 25_000, otherLoansPrincipal: 2_25_000 }) })!;
    expect(d.drivers[0]).toBe('existing'); expect(d.existing).toBeCloseTo(250000, 2); expect(d.cash).toBeCloseTo(657812.5, 2); expect(d.loadPct).toBeCloseTo((656250 / 657812.5) * 100, 6);
  });
  it('the tenure: 48 months too short, a longer one alone meets both, and the shortest whole years that do', () => {
    const c = { ...HAND, proj: years({ pbdit: 6_00_000 }) }, d = dscrDiagnosisOf(c)!;
    expect(d.drivers).toEqual(['tenure']); expect(d.enough! % 12).toBe(0);
    const met = (tenure: number) => !shortfall(runSeat(c, { tenure })!.statement, c.target);
    expect(met(d.enough!)).toBe(true); expect(met(d.enough! - 12)).toBe(false);
  });
  it('the loan: too large over any tenure tried, and nothing left when the business makes a loss', () => {
    const d = dscrDiagnosisOf({ ...HAND, proj: years({ pbdit: 2_00_000 }) })!; expect(d.drivers[0]).toBe('loan'); expect(d.enough).toBeUndefined(); expect(d.longest).toBe(120);
    expect(dscrDiagnosisOf({ ...HAND, proj: years({ pbdit: -2_00_000 }) })!.drivers[0]).toBe('no-cash');
  });
});

describe('it always ends', () => {
  const E15 = 1e15, big = (over: Partial<ProjectionYear>, amount: number, more: Partial<LoanTerms> = {}): DscrCase => ({ ...HAND, proj: years(over), loan: { ...LOAN, amount, ...more } });
  const odd: [string, DscrCase][] = [
    ['all at 10¹⁵', big({ pbdit: E15, depreciation: E15, drawings: E15 }, E15)], ['a loan of 10¹⁵ on ₹8 lakh', big({}, E15)], ['₹8 lakh on a profit of 10¹⁵', big({ pbdit: E15 }, 8_00_000)],
    ['a loss of 10¹⁵', big({ pbdit: -E15 }, 12_00_000)], ['a loan of ₹1', big({}, 1)], ['60% over 180 months', big({ pbdit: E15 }, E15, { ratePct: 60, instalments: 180 })]];
  for (const [name, c] of odd) it(name, () => {
    const t0 = Date.now(), run = runSeat(c);
    if (run) dscrOfficerQueries(c, run.plan);
    const seats: DscrSeat[] = dscrMakeItWork(c).map((s) => s.seat);
    dscrFragilityOf(c); dscrStress(c); dscrMethods(c);
    expect(seats.length).toBeLessThanOrEqual(3); expect(Date.now() - t0).toBeLessThan(15_000);
  });
});
