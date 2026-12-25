/**
 * PMFME in the project report (row ODOP1). Case F is the owner's kind of fictional case, worked by hand from PMFME's rules
 * (engine/data/report.json `schemes.pmfme`: 35% of the eligible cost, at most ₹10 lakh; the eligible cost the plant and
 * machinery and the technical civil work, the civil work under 30% of it; the grant held 3 years, then set off):
 * a food unit with plant 10 L, a building 3 L, furniture 1 L and preliminary expenses 50,000; a term loan of 11 L at 10%
 * drawn in October 2026, 6 months' holiday, 48 monthly instalments of equal principal; a working-capital limit of 2 L;
 * sales from January 2027.
 *
 *   Civil work counted: at most 30% of the eligible cost, so at most 0.3 × 10 L ÷ 0.7 = 4,28,571.43; the building's 3 L is
 *   under it, all counted. Eligible cost 10 L + 3 L = 13 L; 35% of it = 4,55,000, under the 10 L most.
 *   The loan less the grant: 11 L − 4,55,000 = 6,45,000, repaid 6,45,000 ÷ 48 = 13,437.50 a month from April 2027:
 *   1,61,250 a year, the balance 6,45,000; 4,83,750; 3,22,500; 1,61,250; nil.
 *   Means of finance: the working capital needed is 30 days of 27 L of sales, 2,21,917.81 (stock and creditors are
 *   equal), its margin 25%, 55,479.45 (D-POL-86; the 2 L limit asked leaves less, 21,917.81); the project cost 14,50,000 +
 *   55,479.45 = 15,05,479.45, + interest before the first sale 16,125 (6,45,000 × 10% × 3/12) = 15,21,604.45 = loan 6,45,000 +
 *   grant 4,55,000 + the owner's 4,21,604.45.
 *   The owner's share of PMFME's project cost: (4,21,604.45 − 16,125) ÷ 15,05,479.45 = 26.93%, above the 10% asked.
 *   Tax (CONV1, s.39): the grant comes off the machinery and the building only, by cost: 4,55,000 × 10/13 = 3,50,000 and
 *   × 3/13 = 1,05,000. Under 180 days in 2026-27, half the year's rate: 3,50,000 × 15% × ½ + 1,05,000 × 10% × ½ = 31,500
 *   less tax depreciation; 2027-28: 3,23,750 × 15% + 99,750 × 10% = 58,537.50 less. The books keep the whole cost.
 *   CGTMSE on the same loans (13 L in all, 0.55%): the grant is held in the loan for 36 months, so the first twelve months
 *   are on 11 L: 6,050 a year, 3,025 in 2026-27; 2027-28: 3,025 + 0.55% × 11 L × ½ = 6,050; 2028-29 on the balance at
 *   31 December 2027, 6,45,000 − 9 × 13,437.50 + 4,55,000 = 9,79,062.50: 5,384.84; 2029-30 on 8,17,812.50: 4,497.97;
 *   2030-31 on 31 December 2029's 2,01,562.50, the grant set off in October 2029: 1,108.59.
 * Case F above the most: plant 24 L, a building 12 L, a loan of 30 L. Civil work counted 0.3 × 24 L ÷ 0.7 = 10,28,571.43,
 *   less than the 12 L; eligible cost 34,28,571.43; 35% = 12,00,000, held to 10 L.
 */
import { describe, it, expect } from 'vitest';
import { PMFME, projectReport, reportNeeds, type Report, type ReportInput } from '../engine/report';
import { pmfmeCheck } from '../engine/report-check';
import { fitted, ruledOut } from '../site/src/report/choices';
import { EMPTY, grantOf, inputOf, type ReportState } from '../site/src/report/model';

const CASE_F: ReportInput = { taxBy: 'firm', cost: { machinery: 1000000, building: 300000, furniture: 100000, preliminary: 50000 },
  loan: { amount: 1100000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, tenureMonths: 54, frequency: 'monthly', style: 'equal-principal' },
  capacity: 30000, price: 150, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 3, variablePct: 65, fixedCosts: 300000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 200000, wcRatePct: 11, scheme: { id: 'pmfme', district: 'Nashik', odopProduct: 'Grapes', odop: true, confirmed: true } };
const BIG: ReportInput = { ...CASE_F, cost: { ...CASE_F.cost, machinery: 2400000, building: 1200000 }, loan: { ...CASE_F.loan, amount: 3000000 } };
const report = (x: ReportInput) => { const r = projectReport(x); if ('needs' in r || 'blocked' in r) throw new Error(JSON.stringify(r)); return r as Report; };
const two = (xs: (number | undefined)[]) => xs.map((x) => x?.toFixed(2));

describe('PMFME: the grant, worked by its rules', () => {
  it('case F: the civil work counted in full, the grant 35% of 13 L = 4,55,000', () => {
    const r = report(CASE_F), sc = r.scheme;
    expect(two([sc?.base, sc?.subsidy, sc?.civil?.allowed, sc?.civil?.building])).toEqual(['1300000.00', '455000.00', '300000.00', '300000.00']);
    expect(sc?.capped).toBe(false);
    expect(sc?.lockInYears).toBe(3);
    expect(pmfmeCheck(1000000, 300000, 35, 30, 1000000)).toBeCloseTo(455000, 6);
  });
  it('above the most: the civil work held to 10,28,571.43, the grant to 10 L', () => {
    const sc = report(BIG).scheme;
    expect(two([sc?.civil?.allowed, sc?.base, sc?.subsidy])).toEqual(['1028571.43', '3428571.43', '1000000.00']);
    expect(sc?.capped).toBe(true);
    expect(sc?.flags).toContain('35% of the eligible cost about ₹34.29 lakh is more than ₹10 lakh, PMFME\'s most a unit: the grant is ₹10 lakh.');
    expect(sc?.flags.some((f) => f.startsWith('The building ₹12 lakh is more than the civil work PMFME counts'))).toBe(true);
  });
  it('the means of finance: the loan less the grant, the owner the rest; 26.93% of PMFME\'s cost', () => {
    const r = report(CASE_F), f = r.finance;
    expect(two([f.termLoan, f.subsidy, f.promoter, r.projectCost, r.scheme?.cost, r.scheme?.ownPct])).toEqual(['645000.00', '455000.00', '421604.45', '1521604.45', '1505479.45', '26.93']);
    expect(f.termLoan + f.subsidy + f.promoter).toBeCloseTo(r.projectCost, 6);
    expect(r.scheme?.sanctioned).toBe(1100000);
    expect(r.years.map((y) => y.termLoan.toFixed(2))).toEqual(['645000.00', '483750.00', '322500.00', '161250.00', '0.00']);
    expect(r.scheme?.flags).toEqual([PMFME.notice]);
  });
  it('the tax: the grant off the machinery and building only, 31,500 and 58,537.50 less; the books keep the cost', () => {
    const r = report(CASE_F), n = report({ ...CASE_F, scheme: undefined, loan: { ...CASE_F.loan, amount: 645000 } });
    expect(r.subsidyTax).toEqual({ off: 455000, over: 1300000, by: 'heads' });
    expect(two([n.years[0].taxDepreciation - r.years[0].taxDepreciation, n.years[1].taxDepreciation - r.years[1].taxDepreciation])).toEqual(['31500.00', '58537.50']);
    r.years.forEach((y, k) => expect(y.depreciation).toBeCloseTo(n.years[k].depreciation, 6));
  });
  it('CGTMSE holds the grant in the loan for 3 years: 3,025; 6,050; 5,384.84; 4,497.97; 1,108.59', () => {
    const g = report({ ...CASE_F, guarantee: { cgtmse: true } }).guarantee;
    expect(g?.ratePct).toBe(0.55);
    expect(two(g?.years.map((y) => y.termLoan) ?? [])).toEqual(['3025.00', '6050.00', '5384.84', '4497.97', '1108.59']);
  });
  it('flags what is not yet said or confirmed, and an owner under 10%; never a decision', () => {
    const r = report({ ...CASE_F, scheme: { id: 'pmfme' } }), fl = r.scheme?.flags ?? [];
    expect(fl[0]).toBe(PMFME.notice);
    expect(fl.some((f) => /conditions are not yet confirmed/.test(f))).toBe(true);
    expect(fl.some((f) => f.startsWith('The district and its One District One Product are not yet said'))).toBe(true);
    expect(fl.some((f) => f.includes(PMFME.odop.newUnits))).toBe(true);
    const thin = report({ ...CASE_F, loan: { ...CASE_F.loan, amount: 1400000 } });
    expect(thin.scheme?.flags.some((f) => /least the scheme asks/.test(f))).toBe(true);
  });
  it('asks the machinery, refuses a second subsidy, and a loan no more than the grant', () => {
    expect(reportNeeds({ ...CASE_F, cost: { building: 300000, furniture: 100000 } })).toContain('PMFME: cost of plant and machinery, on which the grant is calculated');
    expect(projectReport({ ...CASE_F, subsidy: 100000 })).toHaveProperty('needs');
    expect(projectReport({ ...CASE_F, loan: { ...CASE_F.loan, amount: 455000 } })).toHaveProperty('needs');
  });
});

describe('PMFME on the page', () => {
  const base: ReportState = { ...EMPTY, scheme: 'pmfme', kind: 'making', subsidy: '1,00,000', district: 'Nashik', odopProduct: 'Grapes', odop: true, pmfmeConfirmed: true };
  it('offered for a unit that makes goods only; a trader\'s choice sets it aside', () => {
    expect(ruledOut(base).has('scheme:pmfme')).toBe(false);
    expect(fitted({ ...base, kind: 'trading' }).scheme).toBe('');
    expect(fitted({ ...base, kind: 'service' }).scheme).toBe('');
  });
  it('the grant takes the subsidy box\'s place, and the scheme carries the district and its product', () => {
    expect(ruledOut(base).has('subsidy')).toBe(true);
    const x = inputOf(base);
    expect(x.subsidy).toBeUndefined();
    expect(x.scheme).toEqual({ id: 'pmfme', district: 'Nashik', odopProduct: 'Grapes', odop: true, confirmed: true });
  });
  it('names the grant in its own words', () => {
    expect(grantOf({ id: 'pmfme', lockInYears: 3 }).name).toBe('PMFME grant');
    expect(grantOf({ id: 'pmegp', lockInYears: 3 }).name).toBe('PMEGP margin money');
  });
});

describe('ODOP1b: a district picked from the list needs no product typed', () => {
  it('the list gives the product, so the district is said', () => {
    const fl = report({ ...CASE_F, scheme: { id: 'pmfme', state: 'Maharashtra', district: 'Nashik', odop: true, confirmed: true } }).scheme?.flags ?? [];
    expect(fl).toEqual([PMFME.notice]);
    const off = report({ ...CASE_F, scheme: { id: 'pmfme', state: 'Maharashtra', district: 'Nowhere', odop: true, confirmed: true } }).scheme?.flags ?? [];
    expect(off.some((f) => f.startsWith('The district and its One District One Product are not yet said'))).toBe(true);
  });
});
