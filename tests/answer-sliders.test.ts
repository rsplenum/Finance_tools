/**
 * The answer pages' sliders and FOIR table (SEO16, review points 3 and 6): every figure worked again apart from the
 * engine (CLAUDE.md 15), by a month-by-month run of the balance in this file, never the engine's closed form.
 *
 * Hand-worked, at 8.45% over 30 years (scratch run of 18-12-2026, the loop below):
 *   ₹63,782 at FOIR 60%: room 38,269.20; ₹50,00,000 needs 38,268.x a month, ₹50,01,000 needs 38,276.x, so ₹50,00,000,
 *     EMI ₹38,269 (the ₹50 lakh page's own figures, tests/answer-loan.test.ts)
 *   ₹50,000 at FOIR 60%: room 30,000; ₹39,19,000, EMI ₹29,995 (the ₹50,000 salary page's largest at 30)
 *   salary for ₹50 lakh: 38,269 ÷ 0.50 = 76,538; ÷ 0.65 = 58,875.4 → 58,876; ÷ 0.70 = 54,670; ÷ 0.75 = 51,025.3 → 51,026
 */
import { describe, expect, it } from 'vitest';
import { FOIR_SHOWN, foirTable, salaryAt, sliderAnswer } from '../engine/answer-sliders';
import { homeOnSalary, salaryForLoan } from '../engine/answer-home';

const R = 8.45;
const clears = (loan: number, pay: number, n: number) => { let b = loan; for (let k = 0; k < n; k++) b = b * (1 + R / 1200) - pay; return b <= 1e-6; };
/** The most thousands a payment clears, counted up a thousand at a time from a lower bound. */
const most = (pay: number, n: number) => { let k = Math.floor((pay * n) / 1000 / 4); while (clears((k + 1) * 1000, pay, n)) k++; return k * 1000; };
const leastPay = (loan: number, n: number) => { let p = Math.floor(loan / n); while (!clears(loan, p, n)) p++; return p; };
const base = { retireAge: 60, years: 30, ratePct: R, otherEmi: 0 };

describe('sliderAnswer', () => {
  it('meets the ₹50 lakh page at its own salary', () => {
    const a = sliderAnswer({ ...base, monthly: 63782, foirPct: 60 })!;
    expect([a.loan, a.emi, a.months, a.startBy]).toEqual([5000000, 38269, 360, 30]);
  });
  it('meets the ₹50,000 salary page', () => {
    const a = sliderAnswer({ ...base, monthly: 50000, foirPct: 60 })!;
    expect(a.loan).toBe(3919000);
    expect(a.loan).toBe(homeOnSalary(50000, [30], '2026-12-18')!.rows[0].largest);
  });
  it('agrees with the month-by-month run across salaries, rates, tenures and FOIRs', () => {
    for (const monthly of [12000, 45000, 63782, 150000]) for (const years of [5, 20, 30]) for (const foirPct of [40, 60, 75]) {
      const a = sliderAnswer({ ...base, monthly, years, foirPct, otherEmi: 2000 })!;
      const room = (monthly * foirPct) / 100 - 2000;
      expect(a.loan).toBe(most(room, years * 12));
      expect(a.emi).toBe(leastPay(a.loan, years * 12));
    }
  });
  it('gives no loan when other EMIs take the whole share, never a negative one', () => {
    const a = sliderAnswer({ ...base, monthly: 40000, foirPct: 50, otherEmi: 20000 })!;
    expect([a.loan, a.emi]).toEqual([0, 0]);
  });
  it('withholds a nonsense case', () => {
    expect(sliderAnswer({ ...base, monthly: 0, foirPct: 60 })).toBeUndefined();
    expect(sliderAnswer({ ...base, monthly: 50000, foirPct: 0 })).toBeUndefined();
  });
});

describe('foirTable', () => {
  const t = foirTable({ ...base, monthly: 63782 }, 5000000)!;
  it('shows the levels in the data file', () => expect(t.map((r) => r.foirPct)).toEqual(FOIR_SHOWN.levels));
  it('quotes the hand-worked salaries for ₹50 lakh', () => expect(t.map((r) => r.salaryFor)).toEqual([76538, 63782, 58876, 54670, 51026]));
  it('each salary leaves the EMI at its FOIR, and a rupee less does not', () => {
    const E = leastPay(5000000, 360);
    for (const r of t) { expect((r.salaryFor! * r.foirPct) / 100).toBeGreaterThanOrEqual(E); expect(((r.salaryFor! - 1) * r.foirPct) / 100).toBeLessThan(E); }
  });
  it('each loan is the most the salary’s room clears', () => {
    for (const r of t) expect(r.loan).toBe(most((63782 * r.foirPct) / 100, 360));
  });
  it('agrees with the ₹50 lakh page at FOIR 60%', () => expect(salaryAt(5000000, 60, R, 360)).toBe(salaryForLoan(5000000, [30], '2026-12-18')!.rows[0].monthly));
});
