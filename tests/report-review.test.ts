// REVIEW1 (D-UX-438): the review's sums and hard limits, against figures worked by hand (a fictional case, model-worked).
import { describe, expect, it } from 'vitest';
import { reportLimits, reviewSums } from '../engine/report-review';
import { reportNeeds, type ReportInput } from '../engine/report';

const base = (): ReportInput => ({ cost: {}, loan: {} });

describe('reviewSums', () => {
  it('adds the cost typed so far and the loan’s share of it', () => {
    // Machinery 12,00,000 + building 8,00,000 = 20,00,000. Loan 15,00,000 + subsidy 1,00,000 = 16,00,000.
    // Loan share: 15,00,000 ÷ 20,00,000 = 75%.
    const r = reviewSums({ ...base(), cost: { machinery: 1200000, building: 800000 }, loan: { amount: 1500000 }, subsidy: 100000 });
    expect(r.cost?.total).toBe(2000000);
    expect(r.cost?.lines.map((l) => l.amount).sort((a, b) => a - b)).toEqual([800000, 1200000]);
    expect(r.funds?.total).toBe(1600000);
    expect(r.funds?.loanSharePct).toBeCloseTo(75, 9);
  });
  it('works each line’s sales per month and a year at full capacity', () => {
    // Boxes: 2,000 a month × ₹45 = 90,000 a month, 10,80,000 a year. Trays: 500 × ₹120 = 60,000, 7,20,000 a year.
    // Together 18,00,000 a year.
    const r = reviewSums({ ...base(), salesBy: 'drivers', products: [{ name: 'Boxes', unitsMonth: 2000, price: 45 }, { name: 'Trays', unitsMonth: 500, price: 120 }, { name: 'Lids' }] });
    expect(r.sales?.lines).toEqual([{ name: 'Boxes', month: 90000, year: 1080000 }, { name: 'Trays', month: 60000, year: 720000 }]);
    expect(r.sales?.year).toBe(1800000);
  });
  it('says what is left of each ₹100 of sales and the fixed costs per month', () => {
    // Variable 62%: 38 left of each 100. Fixed 4,80,000 a year: 40,000 a month.
    const r = reviewSums({ ...base(), variablePct: 62, fixedCosts: 480000 });
    expect(r.costs).toEqual({ variablePct: 62, leftPer100: 38, fixedYear: 480000, fixedMonth: 40000 });
  });
  it('leaves out what is not typed, and a refused figure', () => {
    const r = reviewSums({ ...base(), cost: { machinery: -5 }, variablePct: 120 });
    expect(r.cost).toBeUndefined();
    expect(r.costs).toBeUndefined();
    expect(r.funds).toBeUndefined();
  });
});

describe('reportLimits', () => {
  it('names nothing for blanks or figures within the limits', () => {
    expect(reportLimits(base())).toEqual([]);
    expect(reportLimits({ ...base(), cost: { machinery: 0 }, loan: { ratePct: 0, moratoriumMonths: 0, tenureMonths: 60, frequency: 'monthly' }, variablePct: 99.9, days: { stock: 365, debtors: 0 }, salesGrowthPct: -99, utilisationPct: [0, 100] })).toEqual([]);
  });
  it('flags each hard limit on its own field', () => {
    const f = (x: Partial<ReportInput>) => reportLimits({ ...base(), ...x }).map((l) => l.field);
    expect(f({ cost: { machinery: -1 } })).toEqual(['cost.machinery']);
    expect(f({ loan: { amount: 0 } })).toEqual(['loan.amount']);
    expect(f({ loan: { ratePct: -2 } })).toEqual(['loan.ratePct']);
    expect(f({ loan: { ratePct: 61 } })).toEqual(['loan.ratePct']);
    expect(f({ loan: { moratoriumMonths: -1 } })).toEqual(['loan.moratoriumMonths']);
    // 601 months door to door, past 600; and a tenure under a year longer than its moratorium (PR-02): 17 with 6 inside, 18 is the least.
    expect(f({ loan: { tenureMonths: 601, moratoriumMonths: 6, frequency: 'monthly' } })).toEqual(['loan.tenureMonths']);
    expect(f({ loan: { tenureMonths: 600, moratoriumMonths: 6, frequency: 'monthly' } })).toEqual([]);
    expect(f({ loan: { tenureMonths: 17, moratoriumMonths: 6, frequency: 'monthly' } })).toEqual(['loan.tenureMonths']);
    expect(f({ loan: { tenureMonths: 18, moratoriumMonths: 6, frequency: 'monthly' } })).toEqual([]);
    expect(f({ variablePct: 100 })).toEqual([]);
    expect(f({ variablePct: -1 })).toEqual(['variablePct']);
    expect(f({ days: { stock: 366 } })).toEqual(['days.stock']);
    expect(f({ utilisationPct: [50, 101] })).toEqual(['utilisationPct']);
    expect(f({ fixedGrowthPct: -100 })).toEqual(['fixedGrowthPct']);
    expect(f({ monthsToStart: -2 })).toEqual(['monthsToStart']);
    expect(f({ products: [{ unitsMonth: 10, price: 0 }] })).toEqual(['products.0.price']);
  });
  it('each limit says its fix in words', () => {
    for (const l of reportLimits({ ...base(), cost: { machinery: -1 }, variablePct: 140, days: { debtors: 400 }, loan: { ratePct: 90 } })) expect(l.text).toMatch(/[Tt]ype|cannot/);
  });
});

describe('reportNeeds refuses what the limits flag', () => {
  const needs = (x: Partial<ReportInput>) => reportNeeds({ ...base(), ...x });
  it('a rate below 0, a moratorium below 0, growth of −100% or less', () => {
    expect(needs({ loan: { ratePct: -1 } })).toContain('The term loan: its interest rate, 0% or more');
    expect(needs({ loan: { moratoriumMonths: -3 } })).toContain('The term loan: the moratorium in months (0 if none)');
    expect(needs({ fixedGrowthPct: -100 })).toContain('Fixed costs growth per year (%), above −100');
    expect(needs({ salesBy: 'typed', salesGrowthPct: -150 })).toContain('Sales growth per year (%), above −100');
  });
});
