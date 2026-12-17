/**
 * The ₹50 lakh home loan answer page (SEO15, the amount pages; ELIG22): every figure it quotes, worked again apart from
 * the engine (CLAUDE.md 15). The EMI by a month-by-month run of the balance at 8.45% a year: the least whole rupee that
 * clears ₹50,00,000 in the months to 60 (30 years at most). The salary by hand: with no other EMI the take-home rule
 * keeps 40% under ₹15 lakh a year, so the salary is the EMI ÷ 0.6, up to the rupee, and its year is under ₹15 lakh.
 * The home by RBI's bands: 80% lent above ₹30 lakh up to ₹75 lakh, so ₹50,00,000 ÷ 0.8.
 *
 * Hand-worked, at 8.45% (scratch run of 17-12-2026, the loop below):
 *   age 30: 360 months, EMI ₹38,269, salary ₹63,782 a month (38,269 ÷ 0.6 = 63,781.67)
 *   age 40: 240 months, EMI ₹43,234, salary ₹72,057 (72,056.67)
 *   age 50: 120 months, EMI ₹61,860, salary ₹1,03,100 (1,03,100.00; ₹12,37,200 a year, under ₹15 lakh)
 *   home ₹62,50,000, down ₹12,50,000
 */
import { describe, expect, it } from 'vitest';
import { salaryForLoan } from '../engine/answer-home';

const clears = (loan: number, pay: number, n: number) => { let b = loan; for (let k = 0; k < n; k++) b = b * (1 + 8.45 / 1200) - pay; return b <= 1e-6; };
const leastPay = (loan: number, n: number) => { let p = 1; while (!clears(loan, p, n)) p += 1; return p; };

describe('salaryForLoan: ₹50 lakh', () => {
  const a = salaryForLoan(5000000, [30, 40, 50], '2026-12-17')!;
  it('gives an answer, both routes agreeing', () => expect(a).toBeDefined());
  it('quotes the hand-worked figures', () => {
    expect(a.rows.map((r) => [r.age, r.months, r.emi, r.monthly])).toEqual([[30, 360, 38269, 63782], [40, 240, 43234, 72057], [50, 120, 61860, 103100]]);
    expect([a.ltvPct, a.price, a.down]).toEqual([80, 6250000, 1250000]);
  });
  it('each EMI clears the loan month by month, and a rupee less does not', () => {
    for (const r of a.rows) { expect(r.emi).toBe(leastPay(5000000, r.months)); expect(clears(5000000, r.emi - 1, r.months)).toBe(false); }
  });
  it('each salary leaves at least the EMI after 40% kept, and a rupee less does not', () => {
    for (const r of a.rows) { expect(r.monthly * 12).toBeLessThanOrEqual(1500000); expect(r.monthly * 0.6).toBeGreaterThanOrEqual(r.emi); expect((r.monthly - 1) * 0.6).toBeLessThan(r.emi); }
  });
  it('withholds a nonsense case', () => { expect(salaryForLoan(0, [30], '2026-12-17')).toBeUndefined(); expect(salaryForLoan(5000000, [60], '2026-12-17')).toBeUndefined(); });
});
