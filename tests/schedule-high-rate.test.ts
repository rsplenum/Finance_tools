/**
 * A level loan at 36% over 360 months (PROVE2): the forward schedule grows each rounding by (1 + r)^n, 42,000 times
 * here, into the last instalments, so the engine's schedule and its checks parted on the last years ("The two
 * computations disagree", docs/PROVE.md). Held here against a second computation from outside the engine: the exact
 * schedule in whole numbers (BigInt), the instalment as A × q × 1.03^n ÷ (1.03^n − 1) and each month's balance to 60
 * places, so its own rounding is nil at any size. Fictional loans, model-worked (rule 15).
 */
import { describe, expect, it } from 'vitest';
import { isSchedule, repaymentSchedule, type Plan, type Schedule } from '../engine/schedule';
import { checkSchedule } from '../engine/schedule-check';
import { scheduleCheck } from '../engine/dscr-check';
import { schedule, type LoanTerms } from '../engine/loan';

const S = 10n ** 60n;
/** Each loan year's interest and principal, in rupees, from the exact schedule: rate 3% a month, n instalments, no holiday. */
function exact(amount: number, n: number): { interest: number; principal: number }[] {
  const A = BigInt(amount) * S, up = 103n ** BigInt(n), down = 100n ** BigInt(n);
  const emi = (A * 3n * up) / (100n * (up - down));
  let b = A;
  const years: { interest: bigint; principal: bigint }[] = [];
  for (let j = 1; j <= n; j++) {
    const i = (b * 3n) / 100n, p = j === n ? b : emi - i;
    b -= p;
    const y = Math.floor((j - 1) / 12);
    years[y] ??= { interest: 0n, principal: 0n };
    years[y].interest += i; years[y].principal += p;
  }
  // To rupees with eight places: plenty for a comparison to a millionth of a rupee.
  const rupees = (x: bigint) => Number(x / 10n ** 52n) / 1e8;
  return years.map((y) => ({ interest: rupees(y.interest), principal: rupees(y.principal) }));
}

const run = (p: Plan): Schedule => {
  const s = repaymentSchedule(p);
  if (!isSchedule(s)) throw new Error(`needs ${s.needs.join(', ')}`);
  return s;
};
const plan = (amount: number): Plan => ({ amount, ratePct: 36, tenureMonths: 360, holidayMonths: 0, every: 1, kind: 'emi', exact: true });
const worst = (s: Schedule, want: { interest: number; principal: number }[]) =>
  Math.max(...s.years.map((y, k) => Math.max(Math.abs(y.interest - want[k].interest), Math.abs(y.principal - want[k].principal))));

describe('36% over 360 months against the exact schedule', () => {
  it('₹35 lakh: every year to a millionth of a rupee, the last year included', () => {
    const s = run(plan(3500000)), want = exact(3500000, 360);
    expect(s.years).toHaveLength(30);
    expect(worst(s, want)).toBeLessThan(1e-6);
    expect(checkSchedule(plan(3500000), s)).toEqual([]);
  });

  it('₹3,500 crore: every year to ten paise (₹2.78 off before PROVE2)', () => {
    // The last year's principal is the loan's last digits grown 42,000 times: a double's instalment, exact to half its
    // last digit (₹0.0000001 on ₹105 crore a month), carries ₹0.04 into it. The check's figures are far closer.
    const s = run(plan(35000000000)), want = exact(35000000000, 360);
    expect(worst(s, want)).toBeLessThan(0.1);
    expect(checkSchedule(plan(35000000000), s)).toEqual([]);
  });

  it('the DSCR\'s schedule and its closed-form check agree on ₹3,500 crore to ten paise', () => {
    const t: LoanTerms = { amount: 35000000000, ratePct: 36, instalments: 360, frequency: 'monthly', style: 'emi', disbursed: '2027-04', moratoriumMonths: 0 };
    const a = schedule(t), b = scheduleCheck(t), off = (x: number, y: number) => Math.abs(x - y) / Math.max(1, Math.abs(x), Math.abs(y));
    expect(a.map((y) => y.fy)).toEqual(b.map((y) => y.fy));
    // ₹2.74 apart before PROVE2 (2.6 parts in ten billion), ₹0.04 now (7 in a million million): the check lost the late
    // balances' last digits, the schedule its own.
    expect(Math.max(...a.map((y, k) => Math.max(Math.abs(y.interest - b[k].interest), Math.abs(y.principal - b[k].principal), Math.abs(y.closing - b[k].closing))))).toBeLessThan(0.1);
    expect(Math.max(...a.map((y, k) => Math.max(off(y.interest, b[k].interest), off(y.principal, b[k].principal), off(y.closing, b[k].closing))))).toBeLessThan(1e-10);
  });
});
