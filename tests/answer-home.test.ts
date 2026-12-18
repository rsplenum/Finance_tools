/**
 * The home loan answer page on a ₹50,000 salary (SEO15, D-BIZ-69): every figure it quotes, worked again apart from the
 * engine (CLAUDE.md 15). The loan by a month-by-month run of the balance at 8.45% a year: the largest thousand a payment
 * of ₹30,000 clears in the months to 60 (30 years at most); the EMI the least whole rupee that clears it. The room by
 * hand: ₹50,000 counted, 40% kept (₹20,000) as it is under ₹15 lakh a year. The home by RBI's bands: 80% lent above
 * ₹30 lakh up to ₹75 lakh, 90% up to ₹30 lakh. The tax by hand: ₹6,00,000 less ₹75,000 is ₹5,25,000, under the rebate's
 * ₹12,00,000, so nil.
 *
 * Hand-worked, at 8.45% (scratch run of 17-12-2026, the loop below):
 *   age 30: 360 months, ₹39,19,000, EMI ₹29,995; home ₹48,98,750 (39,19,000 ÷ 0.8), down ₹9,79,750
 *   age 40: 240 months, ₹34,69,000, EMI ₹29,996; home ₹43,36,250, down ₹8,67,250
 *   age 50: 120 months, ₹24,24,000, EMI ₹29,990; home ₹26,93,334 (24,24,000 ÷ 0.9, up to the rupee), down ₹2,69,334
 */
import { describe, expect, it } from 'vitest';
import { homeOnSalary, salaryFacts, ANSWER_RATE, ANSWER_RETIRE } from '../engine/answer-home';
import { questions } from '../engine/eligibility';

const clears = (loan: number, pay: number, n: number) => { let b = loan; for (let k = 0; k < n; k++) b = b * (1 + 8.45 / 1200) - pay; return b <= 1e-6; };
const largest = (pay: number, n: number) => { let l = 0; while (clears(l + 1000, pay, n)) l += 1000; return l; };
const least = (loan: number, n: number) => { let e = Math.floor(loan / n); while (!clears(loan, e, n)) e++; return e; };

describe('home loan on a ₹50,000 salary', () => {
  const a = homeOnSalary(50000, [30, 40, 50], '2026-12-17')!;
  it('takes the stated rate and retirement age', () => {
    expect(ANSWER_RATE.value).toBe(8.45);
    expect(ANSWER_RETIRE.value).toBe(60);
  });
  it('works the room and the tax by hand', () => {
    expect(a).toBeDefined();
    expect([a.counted, a.keep, a.room]).toEqual([50000, 20000, 30000]);
    expect([a.yearly, a.taxable, a.tax]).toEqual([600000, 525000, 0]);
  });
  it('quotes the hand-worked figures', () => {
    expect(a.rows).toEqual([
      { age: 30, months: 360, largest: 3919000, emi: 29995, ltvPct: 80, price: 4898750, down: 979750 },
      { age: 40, months: 240, largest: 3469000, emi: 29996, ltvPct: 80, price: 4336250, down: 867250 },
      { age: 50, months: 120, largest: 2424000, emi: 29990, ltvPct: 90, price: 2693334, down: 269334 },
    ]);
  });
  it('agrees with the month-by-month run', () => {
    for (const r of a.rows) {
      expect(r.largest).toBe(largest(30000, r.months));
      expect(r.emi).toBe(least(r.largest, r.months));
      expect(r.price - r.down).toBe(r.largest);
    }
  });
  it('taxes a salary above the rebate', () => {
    // ₹1,25,000 a month: ₹15,00,000 less ₹75,000 is ₹14,25,000; 5% of 4 lakh + 10% of 4 lakh + 15% of 2,25,000 =
    // 20,000 + 40,000 + 33,750 = 93,750, with 4% cess 97,500.
    expect(homeOnSalary(125000, [30], '2026-12-17')!.tax).toBeCloseTo(97500, 6);
  });
  it('leaves the walk at age, with the salary, the home and one applicant given', () => {
    const open = questions({ ...salaryFacts(50000), today: '2026-12-17' }).flatMap((s) => s.questions.filter((q) => !q.answered && !q.optional).map((q) => q.id));
    expect(open[0]).toBe('dob');
    // ELIG23: a salary's other deductions sit beside its income tax (point 6); each applicant's EMIs are asked (point 7).
    expect(open).toEqual(expect.arrayContaining(['itrOther', 'emis', 'value', 'margin']));
    expect(open).not.toContain('purpose');
    expect(open).not.toContain('joint');
    expect(open).not.toContain('streams');
  });
});
