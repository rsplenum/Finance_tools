/**
 * The largest loan on the last audited years (engine/past-size.ts, D-POL-21, the owner's point 8). The audited years are
 * fictional case H (tests/dscr-past.test.ts), model-worked by hand; each figure below was worked again by a separate
 * Python script (closed-form EMI, not the engine's months), not taken from any real borrower.
 *
 * Case S1: a loan at 12% a year over 60 EMIs, no holiday, drawn 2026-11. EMI per lakh 2,224.444768; a year of EMIs per
 * rupee k = 12 × 0.022244448 = 0.266933372. Minimum 1.25 in each year:
 * - 2023-24: cash 11,40,000, service 6,00,000: room 11,40,000 ÷ 1.25 − 6,00,000 = 3,12,000; ÷ k = 11,68,830.
 * - 2024-25: cash 19,50,000, service 13,00,000: room 2,60,000; ÷ k = 9,74,025 (the tightest year).
 * - 2025-26: cash 10,50,000, service 1,50,000: room 6,90,000; ÷ k = 25,84,914.
 * On the books 9,74,025. Security worth 20,00,000 at 75%: 15,00,000. Applied for 12,00,000. Largest: 9,74,025, by the
 * books; at it 2024-25 is at 1.2500002 and one rupee more would fall to 1.2499999640.
 * At the 12,00,000 applied for, each year with its fullest year of EMIs (12,00,000 × k = 3,20,320.05): 2023-24
 * 11,40,000 ÷ 9,20,320.05 = 1.2386995; 2024-25 19,50,000 ÷ 16,20,320.05 = 1.2034659; 2025-26 10,50,000 ÷ 4,70,320.05 = 2.2325223.
 * One amount on the page: the years ahead carry 30,00,000 (a figure given, not worked here), so the books' 9,74,025 sets it.
 * The same loan with security worth 10,00,000 at 60%: 6,00,000, which sets it. Applied for 5,00,000: that sets it.
 *
 * Case S2 (extreme): 10% a year, a 6-month holiday with its interest added, then 84 EMIs. The balance after the holiday
 * is 1,05,105.331332 a lakh, the EMI on it 1,744.872948 a lakh; k = 0.209384754. 2024-25 is replaced by a loss year:
 * before tax −6,00,000, no tax, depreciation 1,00,000, finance cost 3,00,000 all on term loans, nothing repaid: cash
 * −6,00,000 + 1,00,000 + 3,00,000 = −2,00,000, service 3,00,000, no room. 2023-24 alone would carry 14,90,079 and
 * 2025-26 32,95,368; with the loss year the books carry nothing.
 */
import { describe, it, expect } from 'vitest';
import { oneLargest, pastSizing, type Sizing, type SizingTerms } from '../engine/past-size';
import type { Definition, PastYear } from '../engine/dscr';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const H: PastYear[] = [
  { fy: '2023-24', pbt: 1000000, tax: 260000, depreciation: 200000, financeCost: 600000, interestTL: 200000, principalTL: 400000 },
  { fy: '2024-25', pbt: 1200000, tax: 300000, depreciation: 250000, financeCost: 800000, principalTL: 500000 },
  { fy: '2025-26', pbt: 800000, tax: 200000, depreciation: 300000, financeCost: 900000, interestTL: 150000, principalTL: 0 },
];
const S1: SizingTerms = { ratePct: 12, disbursed: '2026-11', moratoriumMonths: 0, instalments: 60, frequency: 'monthly', style: 'emi' };
const size = (over: Partial<Parameters<typeof pastSizing>[0]> = {}) =>
  pastSizing({ past: H, def: COMMON, terms: S1, value: 2000000, ltvPct: 75, asked: 1200000, before: '2026-27', ...over }) as Sizing;

describe('The largest loan on the last audited years (case S1)', () => {
  it('takes the lowest of the books, the security and the amount applied for', () => {
    const s = size();
    expect(s.perRupee).toBeCloseTo(0.26693337221882113, 10);
    expect(s.years.map((y) => [y.fy, y.available, y.service, y.most])).toEqual([
      ['2023-24', 1140000, 600000, 1168830], ['2024-25', 1950000, 1300000, 974025], ['2025-26', 1050000, 150000, 2584914]]);
    expect(s).toMatchObject({ books: 974025, security: 1500000, asked: 1200000, amount: 974025, by: 'books', tightest: '2024-25' });
    expect(s.dscrAt[1].dscr).toBeCloseTo(1.2500001779844507, 9);
    // One rupee more and the tightest year falls below the minimum.
    expect(1950000 / (1300000 + 974026 * s.perRupee)).toBeLessThan(1.25);
  });

  it('lets the security or the amount applied for set it when lower', () => {
    expect(size({ value: 1000000, ltvPct: 60 })).toMatchObject({ security: 600000, amount: 600000, by: 'security' });
    expect(size({ asked: 500000 })).toMatchObject({ amount: 500000, by: 'asked' });
    const none = size({ asked: undefined });
    expect(none.asked).toBeUndefined();
    expect(none).toMatchObject({ amount: 974025, by: 'books' });
  });

  it('uses only the last three audited years', () => {
    const older = { fy: '2022-23', pbt: -5000000, tax: 0, depreciation: 0, financeCost: 0, principalTL: 0 };
    expect(size({ past: [older, ...H] }).years.map((y) => y.fy)).toEqual(['2023-24', '2024-25', '2025-26']);
  });
});

describe('Extremes (case S2): a moratorium whose interest is added, and a loss year', () => {
  const S2: SizingTerms = { ratePct: 10, disbursed: '2026-11', moratoriumMonths: 6, instalments: 84, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
  const loss: PastYear = { fy: '2024-25', pbt: -600000, tax: 0, depreciation: 100000, financeCost: 300000, interestTL: 300000, principalTL: 0 };

  it('works a year of EMIs on the balance grown over the moratorium', () => {
    const s = size({ terms: S2 });
    expect(s.perRupee).toBeCloseTo(0.2093847537179553, 10);
    expect(s.years[0].most).toBe(1490079);
  });

  it('carries nothing on the books when a year has a loss', () => {
    const s = size({ terms: S2, past: [H[0], loss, H[2]] });
    expect(s.years.map((y) => [y.fy, y.available, y.service, y.most])).toEqual([
      ['2023-24', 1140000, 600000, 1490079], ['2024-25', -200000, 300000, 0], ['2025-26', 1050000, 150000, 3295368]]);
    expect(s).toMatchObject({ books: 0, amount: 0, by: 'books', tightest: '2024-25' });
  });

  it('never defaults a missing fact', () => {
    const r = pastSizing({ past: H, def: COMMON, terms: { ...S1, ratePct: undefined }, before: '2026-27' });
    expect('needs' in r && r.needs.join(' | ')).toMatch(/interest rate.*Value of the property.*LTV/i);
    const half = pastSizing({ past: [{ fy: '2025-26', pbt: 800000 }], def: COMMON, terms: S1, value: 1, ltvPct: 50, before: '2026-27' });
    expect('needs' in half).toBe(true);
    expect('needs' in pastSizing({ past: H, def: COMMON, terms: S1, value: 100, ltvPct: 120 })).toBe(true);
  });
});

describe('One largest loan, and the audited years at the amount applied for (case S1)', () => {
  it('gives each audited year its DSCR with this loan at the amount applied for', () => {
    const d = size().dscrAsked!.map((x) => x.dscr);
    expect(d[0]).toBeCloseTo(1.2386995199, 6);
    expect(d[1]).toBeCloseTo(1.2034659474, 6);
    expect(d[2]).toBeCloseTo(2.2325223163, 6);
    expect(size({ asked: undefined }).dscrAsked).toBeUndefined();
  });

  it('shows one amount: the lowest limit, and which one sets it', () => {
    const s = size();
    expect(oneLargest([{ by: 'ahead', amount: 3000000 }, { by: 'books', amount: s.books }, { by: 'security', amount: s.security }]))
      .toMatchObject({ amount: 974025, by: 'books' });
    expect(oneLargest([{ by: 'ahead', amount: 800000 }, { by: 'books', amount: s.books }])).toMatchObject({ amount: 800000, by: 'ahead' });
    // A tie goes to the first given; a loss year's nothing is a limit too.
    expect(oneLargest([{ by: 'ahead', amount: 5 }, { by: 'security', amount: 5 }])?.by).toBe('ahead');
    expect(oneLargest([{ by: 'ahead', amount: 3000000 }, { by: 'books', amount: 0 }])).toMatchObject({ amount: 0, by: 'books' });
    expect(oneLargest([])).toBeUndefined();
  });
});
