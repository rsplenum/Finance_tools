/** DESK-ELIG: a co-applicant's income clubbed with the borrower's, worked here by hand: 60% of the clubbed income up to
 * ₹15 lakh a year goes to EMIs, above it all but ₹50,000 a month; the EMI's worth is a plain month by month sum. */
import { describe, expect, it } from 'vitest';
import type { EligInput } from '../engine/eligibility';
import { runElig, seatOf } from '../engine/elig-seat';
import { eligRead, runEligSeat } from '../engine/elig-officer';

const L = 100000, MONTHS = 186; // born May 1982, retiring at 60 in May 2042: 186 months from November 2026
const person = (net: number) => ({ dob: '1982-05-10', retireAge: 60, noLoans: true, incomes: [{ kind: 'salary', amount: net }], itr: { tax: 0, other: 0 } });
const home = (...nets: number[]) => ({ loan: 'home', purpose: 'resale', today: '2026-11-28', simple: true, joint: nets.length > 1, applicants: nets.map(person),
  letting: false, asset: { value: 400 * L, marginPct: 20 }, ratePct: 8.5 }) as unknown as EligInput;
const worth = (emi: number) => { let v = 0; for (let k = 1; k <= MONTHS; k++) v += emi / (1 + 8.5 / 1200) ** k; return v; };
const loanOf = (i: EligInput) => eligRead(i, runElig(i))!.eligible;
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1000);

describe('a co-applicant’s income clubbed', () => {
  it('₹60,000 and ₹40,000 per month: an EMI of ₹60,000 between them, against ₹36,000 alone', () => {
    near(loanOf(home(60000)), worth(36000));
    near(loanOf(home(60000, 40000)), worth(60000));
  });
  it('past ₹15 lakh per year between them the family keeps ₹50,000, so the two carry more together than apart', () => {
    near(loanOf(home(90000, 60000)), worth(100000));
    expect(loanOf(home(90000, 60000))).toBeGreaterThan(loanOf(home(90000)) + loanOf(home(60000)));
  });
  it('the slider that adds a co-applicant reads as the same person typed in', () => {
    const i = home(60000), e = runElig(i), seat = { ...seatOf(i, e, 50 * L), partner: 40000 };
    const x = runEligSeat(i, e, seat);
    near(x.read!.eligible, worth(60000));
  });
});

describe('closing a loan of one of two applicants', () => {
  const two = (who: number) => ({ ...home(60000, 40000), anyRunning: true, applicants: [1, 2].map((w) => ({ ...person(w === 1 ? 60000 : 40000), noLoans: w === who ? undefined : true })),
    loans: [{ type: 'car', emi: 10000, ends: '2045-06', who, pays: 'all', balance: 5 * L }] }) as unknown as EligInput;
  it.each([1, 2])('whoever owes it (applicant %i), the whole ₹60,000 is free again', (who) => {
    const i = two(who), e = runElig(i);
    near(loanOf(i), worth(50000));
    const x = runEligSeat(i, e, { ...seatOf(i, e, 50 * L), close: 1 });
    expect(x.e.provisional).toBeFalsy();
    near(x.read!.eligible, worth(60000));
  });
});
