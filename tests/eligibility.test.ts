/**
 * ELIG1: loan eligibility from income. Rule 15: each figure from outside the model, worked a second way.
 *
 * Public: the EMI of ₹10,00,000 at 10% a year over 20 years is ₹9,650.22 (the standard reducing-balance EMI formula's
 * common example, as lenders' EMI calculators show it); worked again here in Python:
 *   1000000*(10/1200)*(1+10/1200)**240/((1+10/1200)**240-1) = 9650.2164...
 * So an EMI room of ₹9,650.22 at 10% over 20 years carries ₹10,00,000.
 *
 * Case E1 (model-worked, fictional, until Rahul confirms): a salaried borrower aged 35, take-home ₹80,000 a month, rent
 * ₹20,000 a month, running EMIs ₹8,000, a home loan at 8.5%, tenure left blank.
 *   Counted: 80,000 + 60% × 20,000 = 92,000. FOIR 55% (75,001 to 1,50,000) → cap 50,600. Room 50,600 − 8,000 = 42,600.
 *   Tenure: salary is most of it → age 60 at the end → 25 years (home loans to 30) = 300 months.
 *   Largest: 42,600 × (1 − 1.0070833^−300) ÷ 0.0070833 = 52,90,433.08 → ₹52,90,000; its EMI ₹42,597 (rounded up).
 *   Wanted ₹60,00,000: EMI ₹48,314; with running 8,000 needs 56,314 a month; ÷ 55% = ₹1,02,389.09 counted, ₹1,02,390 rounded up; ₹10,390 more.
 *   (Python, independently: pv = 42600*(1-(1+r)**-300)/r with r = 8.5/1200 → 5290433.08; ceil EMI of 6000000 → 48314.)
 */
import { describe, expect, it } from 'vitest';
import { eligibility, foirFor, incomeFor } from '../engine/eligibility';
import { checkEligibility, checkedEligibility } from '../engine/eligibility-check';
import { principalFromEmi } from '../engine/util';

const E1 = { loan: 'home' as const, incomes: [{ kind: 'salary' as const, amount: 80000 }, { kind: 'rent' as const, amount: 20000 }], running: 8000, age: 35, ratePct: 8.5 };

describe('ELIG1 eligibility', () => {
  it('a room of ₹9,650.22 at 10% over 20 years carries ₹10,00,000 (public example)', () => {
    expect(principalFromEmi(9650.2164507, 10, 240)).toBeCloseTo(1000000, 0);
  });

  it('case E1: the largest loan', () => {
    const e = checkedEligibility(E1);
    expect(e.check.ok).toBe(true);
    expect(e.counted).toBe(92000);
    expect(e.foirPct).toBe(55);
    expect(e.cap).toBeCloseTo(50600, 6);
    expect(e.room).toBeCloseTo(42600, 6);
    expect(e.tenure).toMatchObject({ years: 25, byLoan: 30, byAge: 25, ageAtEnd: 60, sets: 'age' });
    expect(e.largest).toBe(5290000);
    expect(e.largestEmi).toBe(42597);
    expect(e.rest).toBe(41403); // 92,000 − 8,000 − 42,597
    expect(e.provisional).toBe(false);
  });

  it('case E1: what ₹60 L needs', () => {
    const e = checkedEligibility({ ...E1, wanted: 6000000 });
    expect(e.wanted).toMatchObject({ emi: 48314, need: 56314, fits: false });
    expect(e.wanted!.incomeNeeded).toBe(102390);
    expect(e.wanted!.more).toBe(10390);
  });

  it('a tenure asked over the longest is held to it, and one under it is taken', () => {
    expect(eligibility({ ...E1, years: 30 }).tenure).toMatchObject({ years: 25, capped: true });
    expect(eligibility({ ...E1, years: 20 }).tenure).toMatchObject({ years: 20, sets: 'asked', capped: false });
  });

  it('never takes a missing fact as 0: running EMIs blank leaves the figures provisional', () => {
    const e = eligibility({ ...E1, running: undefined });
    expect(e.missing).toEqual(['running']);
    expect(e.provisional).toBe(true);
    expect(e.room).toBeCloseTo(50600, 6);
    const none = eligibility({ incomes: [] });
    expect(none.missing).toEqual(['income', 'loan', 'age', 'rate', 'running']);
    expect(none.counted).toBeUndefined();
  });

  it('a pension is taken to 70, a business to 65', () => {
    expect(eligibility({ ...E1, incomes: [{ kind: 'pension', amount: 50000 }], age: 55 }).tenure).toMatchObject({ years: 15, ageAtEnd: 70 });
    expect(eligibility({ ...E1, incomes: [{ kind: 'business', amount: 1200000 }], age: 40 }).tenure).toMatchObject({ years: 25, ageAtEnd: 65 });
  });

  it('a yearly income counts a twelfth a month, at its share', () => {
    const e = eligibility({ ...E1, incomes: [{ kind: 'farm', amount: 240000 }] });
    expect(e.counted).toBe(10000);
    expect(e.foirPct).toBe(40);
  });

  it('no room when running EMIs take the cap', () => {
    const e = checkedEligibility({ ...E1, running: 60000 });
    expect(e.noRoom).toBe(true);
    expect(e.largest).toBeUndefined();
    // The bar stays the income counted: 60,000 of running EMIs and the 32,000 left (92,000 − 60,000), no new EMI.
    expect(e.split).toEqual({ running: 60000, emi: 0, rest: 32000 });
    expect(e.check.ok).toBe(true);
  });

  it('no tenure when the age is already the age the loan must end by', () => {
    const e = checkedEligibility({ ...E1, age: 60 });
    expect(e.noTenure).toBe(true);
    expect(e.tenure).toMatchObject({ years: 0, byAge: 0, ageAtEnd: 60 });
    expect(e.largest).toBeUndefined();
    expect(e.provisional).toBe(false);
  });

  it('the income needed is the least whose cap carries the need, across a band', () => {
    // 12,000 a month of EMIs: 30,000 at 40% exactly. 13,000: over 30,000 the FOIR is 50%, so 30,000.01 carries 15,000.
    expect(incomeFor(12000)).toBeCloseTo(30000, 6);
    expect(incomeFor(13000)).toBeCloseTo(30000.01, 6);
    expect(foirFor(30000.01) * 30000.01 / 100).toBeGreaterThanOrEqual(13000);
  });

  it('a sweep: every case agrees with its second computation', () => {
    const kinds = ['salary', 'business', 'rent', 'pension', 'farm', 'interest', 'coborrower', 'other', 'variable'] as const;
    const loans = ['home', 'property', 'vehicle', 'personal'] as const;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 400; k++) {
      const i = { loan: loans[k % 4], incomes: [{ kind: kinds[k % 9], amount: Math.round(rnd() * 3e5) + 1000 }, { kind: kinds[(k * 7) % 9], amount: Math.round(rnd() * 1e5) }],
        running: Math.round(rnd() * 1e5), age: 21 + Math.floor(rnd() * 52), ratePct: 6 + Math.round(rnd() * 120) / 10, wanted: Math.round(rnd() * 1e7) };
      const c = checkEligibility(i);
      expect(c.notes).toEqual([]);
    }
  });
});

describe('ELIG1 paper', async () => {
  const { eligibilityDoc } = await import('../site/src/eligibility/document');
  const { docText } = await import('../site/src/doc/doc');
  it('holds the engine figures for case E1, and no figure the engine did not give', () => {
    const i = { ...E1, wanted: 6000000 }, e = checkedEligibility(i);
    const t = docText(eligibilityDoc(i, e, '2026-11-26')!);
    for (const f of ['₹52,90,000', '₹42,597', '₹92,000', '₹42,600', '₹48,314', '₹1,02,390', '₹10,390', '55%', '25 years']) expect(t).toContain(f);
    const amounts = new Set([e.largest, e.largestEmi, e.counted, e.room, e.cap, e.running, i.wanted, e.wanted!.emi, e.wanted!.incomeNeeded, e.wanted!.more,
      ...e.lines.flatMap((l) => [l.amount, l.monthly, l.counted])].map((n) => Math.round(n!).toLocaleString('en-IN')));
    for (const m of t.matchAll(/₹(\d+(?:,\d+)*)(?![.\d])/g)) expect(amounts.has(m[1])).toBe(true);
    expect(t).not.toContain('Provisional');
  });
  it('is marked provisional while running EMIs are not given', () => {
    const i = { ...E1, running: undefined };
    expect(eligibilityDoc(i, checkedEligibility(i), '2026-11-26')!.mark).toBe('Provisional');
  });
});
