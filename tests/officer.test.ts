/** REPORT37-W3: the officer's queries and the three ways to make it work (engine/officer.ts), each figure worked again here. */
import { describe, expect, it } from 'vitest';
import { fragilityOf, makeItWork, officerQueries, roomTones, stanceLevers, type OfficerAsk, type OfficerQuery, type QueryId, type Stance } from '../engine/officer';
import DATA from '../engine/data/officer.json';
import { diagnose } from '../engine/ratios';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { withLevers } from '../engine/plan';
import { makeViable, type Viability } from '../engine/viable';
import { moved } from '../engine/what-if';
import { specimenInput } from '../site/src/report/specimen';

const ask: OfficerAsk = { kind: 'making', of: 'msme' };
const case_ = (id: 'snacks' | 'boxes' | 'laundry') => specimenInput(id).input;
const find = (x: ReportInput, id: QueryId, a: OfficerAsk = ask): OfficerQuery | undefined => officerQueries(x, a).find((q) => q.id === id);
const run = (x: ReportInput) => projectReport(x) as Report;
const meets = (x: ReportInput) => { const r = run(x); return !diagnose(r, x).misses.length && !r.cashShort; };

describe('the officer’s queries', () => {
  it('raises nothing before its facts are in', () => {
    expect(officerQueries({ cost: {}, loan: {} } as ReportInput, ask)).toEqual([]);
  });
  it('a first year that loses money before the loan', () => {
    // By hand: 50,00,000 − 70% − 20,00,000 = −5,00,000.
    const x: ReportInput = { cost: {}, loan: {}, salesBy: 'typed', sales: 5000000, variablePct: 70, fixedCosts: 2000000 } as ReportInput;
    const q = find(x, 'deficit') as OfficerQuery;
    expect(q).toMatchObject({ tone: 'stop', is: -500000, by: 500000, field: 'fixedCosts' });
    expect(officerQueries(x, ask)[0].id).toBe('deficit');
    expect(q.eq).toBe('Sales ₹50 lakh − materials ₹35 lakh − fixed costs ₹20 lakh = −₹5 lakh');
  });
  it('a loan past the usual share, a scheme’s share and the borrower’s own margin', () => {
    // 90 of 100 lakh against 75%: 15 lakh over, so 75 lakh answers it.
    const x = { cost: { machinery: 10000000 }, loan: { amount: 9000000 } } as ReportInput;
    expect(find(x, 'loanShare')).toMatchObject({ is: 90, norm: 75, by: 1500000, mend: 7500000, field: 'loan.amount' });
    expect(find(x, 'loanShare', { ...ask, scheme: { label: 'Stand-Up India', mostPct: 85 } })).toMatchObject({ norm: 85, by: 500000, mend: 8500000 });
    expect(find(x, 'loanShare', { ...ask, marginPct: 10 })).toBeUndefined();
  });
  it('a limit far above the first full year’s gap', () => {
    const x0 = case_('boxes'), r0 = run(x0), gap = r0.years[0].stock + r0.years[0].debtors - r0.years[0].creditors;
    const x = { ...x0, wcLimit: 3 * (x0.wcLimit as number) }, q = find(x, 'limitAboveGap') as OfficerQuery;
    expect(q.norm).toBeCloseTo(gap, 2);
    expect(q.by).toBeCloseTo((x.wcLimit as number) - gap, 2);
    expect(q.mend as number).toBeGreaterThanOrEqual(gap); expect((q.mend as number) - gap).toBeLessThan(1000);
    expect(find({ ...x, wcLimit: q.mend }, 'limitAboveGap')).toBeUndefined();
  });
  it('margins past the trade’s, before and after tax, and never both', () => {
    const x = { ...case_('snacks'), variablePct: 30 }, q = find(x, 'margin') as OfficerQuery;
    const y = run(x).years.filter((v) => v.months >= 12).map((v) => (100 * (v.sales - v.variable - v.fixed)) / v.sales);
    expect(q.is).toBeCloseTo(Math.max(...y), 1);
    expect(find(x, 'netMargin')).toBeUndefined();
    expect(find(x, 'margin', { of: 'msme' })).toBeUndefined();
    // Step the materials until the margin after tax alone is past what listed makers keep before it.
    const at = Array.from({ length: 60 }, (_, k) => ({ ...x, variablePct: 30 + k / 2 })).find((z) => find(z, 'netMargin'));
    if (at) {
      const n = find(at, 'netMargin') as OfficerQuery, best = Math.max(...run(at).years.filter((v) => v.months >= 12).map((v) => (100 * v.pat) / v.sales));
      expect(n.is).toBeCloseTo(best, 6); expect(best).toBeGreaterThan(n.norm as number); expect(find(at, 'margin')).toBeUndefined();
    }
    expect(at).toBeDefined();
  });
  it('a full year that ends in a loss after interest and depreciation', () => {
    const x = { ...case_('laundry') }, z = { ...x, loan: { ...x.loan, amount: (x.loan.amount as number) * 1.15 } }, q = find(z, 'netLoss', { kind: 'service', of: 'msme' }) as OfficerQuery;
    const y = run(z).years.find((v) => v.months >= 12 && v.pat < 0) as Report['years'][number];
    expect(q.by).toBeCloseTo(-(y.sales - y.variable - y.fixed - y.depreciation - y.preliminary - y.tlInterest - y.wcInterest - y.guaranteeFee - y.tax), 2);
  });
  it('a security cover short, answered by the property it names or by paper of the same counted worth', () => {
    const x0 = case_('boxes'), x = { ...x0, wcLimit: 3 * (x0.wcLimit as number), loan: { ...x0.loan, amount: (x0.loan.amount as number) * 1.15 } }, q = find(x, 'securityCover') as OfficerQuery;
    expect(find({ ...x, collateral: q.mend }, 'securityCover')).toBeUndefined();
    expect(find({ ...x, collateral: (q.mend as number) - 2 }, 'securityCover')).toBeDefined();
    // A deposit counts whole where property counts at its realisable 90%: nine tenths of the property's value does it.
    expect(find({ ...x, securities: { deposit: Math.ceil((q.mend as number) * 0.9) } }, 'securityCover')).toBeUndefined();
    expect(find({ ...x, guarantee: { cgtmse: true } }, 'securityCover')).toBeUndefined();
  });
  it('the tenure and the moratorium against the project’s calendar', () => {
    const at = (loan: object, monthsToStart: number) => ({ cost: {}, loan, monthsToStart }) as ReportInput;
    expect(find(at({ moratoriumMonths: 3, tenureMonths: 84, frequency: 'monthly' }, 6), 'moratoriumShort')).toMatchObject({ by: 3, mend: 6, tone: 'stop' });
    expect(find(at({ moratoriumMonths: 12, tenureMonths: 84, frequency: 'monthly' }, 6), 'moratoriumLong')).toBeUndefined();
    expect(find(at({ moratoriumMonths: 13, tenureMonths: 84, frequency: 'monthly' }, 6), 'moratoriumLong')).toMatchObject({ by: 7, mend: 6 });
    expect(find(at({ moratoriumMonths: 6, tenureMonths: 200, frequency: 'monthly' }, 6), 'tenure')).toMatchObject({ is: 200, norm: 180, by: 20 });
    expect(find(at({ moratoriumMonths: 6, tenureMonths: 180, frequency: 'monthly' }, 6), 'tenure')).toBeUndefined();
  });
});

describe('three ways to make it work', () => {
  const byId = (x: ReportInput) => { const s = makeItWork(x); if (!('stances' in s)) throw new Error('no stances'); return Object.fromEntries(s.stances.map((p) => [p.id, p])) as Record<Stance['id'], Stance>; };
  it.each(['snacks', 'boxes', 'laundry'] as const)('%s: each meets every benchmark, and under its own cushion', (id) => {
    const s = byId(case_(id));
    for (const d of DATA.stances) {
      const p = s[d.id as Stance['id']];
      expect(p.works, d.id).toBe(true);
      expect(meets(p.input), d.id).toBe(true);
      for (const h of d.holds) expect(meets(moved(p.input, h)), `${d.id} ${JSON.stringify(h)}`).toBe(true);
      expect(p.promoters.more).toBeCloseTo(p.promoters.plan - p.promoters.now, 6);
    }
    // The room: the last tenth that holds and the first that does not, by the what-if's own route.
    const p = s.aggressive, room = p.room as NonNullable<Stance['room']>;
    expect(meets(moved(p.input, { salesPct: -(room.salesPct as number) }))).toBe(true);
    expect(meets(moved(p.input, { salesPct: -((room.salesPct as number) + 0.1) }))).toBe(false);
    expect(meets(moved(p.input, { costsPct: (room.costsPct as number) + 0.1 }))).toBe(false);
    expect(meets(moved(p.input, { ratePoints: (room.ratePoints as number) + 0.1 }))).toBe(false);
    // More cushion is never less room.
    expect(s.conservative.room?.salesPct as number).toBeGreaterThanOrEqual(10);
    expect(s.conservative.room?.costsPct as number).toBeGreaterThanOrEqual(10);
    expect(s.balanced.room?.salesPct as number).toBeGreaterThanOrEqual(5);
  }, 20000);
  it('a plan that already works moves nothing for the smallest change', () => {
    const s = byId(case_('snacks')).aggressive;
    expect(s.moves).toEqual([]); expect(s.plan).toBeUndefined();
  });
  it('a year that loses money before the loan waits for its own fixes, and a locked figure never moves', () => {
    expect(makeItWork({ ...case_('snacks'), variablePct: 99 })).toEqual({ stances: [], waits: true });
    const s = makeItWork(case_('laundry'), { locked: ['use'], only: ['aggressive'] });
    if (!('stances' in s)) throw new Error('no stances');
    expect(s.stances[0].moves.some((m) => m.id === 'use')).toBe(false);
  });
  it('sets each stance on the sliders, and there it still meets all it holds', () => {
    for (const id of ['laundry', 'snacks', 'boxes'] as const) {
      const x = case_(id), q = makeItWork(x);
      if (!('stances' in q)) throw new Error('no stances');
      for (const st of q.stances) {
        const on = stanceLevers(x, st), z = withLevers(on.base, on.levers), says = `${id} ${st.id}`;
        expect(meets(z), says).toBe(st.works);
        if (st.works) for (const h of st.holds) expect(meets(moved(z, h)), `${says} ${JSON.stringify(h)}`).toBe(true);
        // The loan, the limit and the terms are the stance's own to the rupee and the month.
        expect(z.loan.amount as number, says).toBeCloseTo(st.input.loan.amount as number, 6);
        expect(z.wcLimit ?? 0, says).toBeCloseTo(st.input.wcLimit ?? 0, 6);
        expect([z.loan.tenureMonths, z.loan.moratoriumMonths], says).toEqual([st.input.loan.tenureMonths, st.input.loan.moratoriumMonths]);
        expect(z.cashAtStart ?? 0, says).toBeCloseTo(st.input.cashAtStart ?? 0, 6);
        // Nothing the stance did not move is written, and what no slider holds is named.
        expect(on.beyond.every((m) => st.moves.includes(m)), says).toBe(true);
        if (!st.moves.length) expect(z).toEqual(x);
      }
    }
  }, 60000);
  it('colours the room left by officer.json’s levels, at the edges', () => {
    expect(roomTones({ salesPct: 0.9, costsPct: 1, ratePoints: 0.2 })).toEqual({ sales: 'thin', costs: 'low', rate: 'thin' });
    expect(roomTones({ salesPct: 5, costsPct: 4.9, ratePoints: 1 })).toEqual({ sales: 'low', costs: 'low', rate: 'low' });
    expect(roomTones({ salesPct: 5.004, costsPct: 5.01, ratePoints: 1.01 })).toEqual({ sales: 'low', costs: 'fine', rate: 'fine' });
    expect(roomTones({ costsPct: 7 })).toEqual({ costs: 'fine' });
  });
  it('says no room while a benchmark is missed', () => { expect(fragilityOf(case_('laundry'))).toBeUndefined(); });
  it('ends on a figure with too many noughts (26-12-2026: the search never ended and the page froze)', () => {
    const x: ReportInput = { ...case_('snacks'), fixedCosts: 999999999999999 * 12 };
    expect(fragilityOf(x)).toBeUndefined();
    // The search for what would mend it, asked for by itself, ends too, and never offers a figure it cannot hold.
    const v = makeViable(x) as Viability;
    expect(v.meets).toBe(false); expect(v.own).toBeUndefined(); expect(v.ownNone).toBeTruthy();
  }, 20000);
});
