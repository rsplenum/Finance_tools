/**
 * UX-59.3 (Rahul, 15-12-2026: "Why is vehicle loan asking for property details?"): the step that asks the cost is named
 * for what the loan buys. A vehicle loan's is "The vehicle", a consumer loan's "The purchase"; a home loan's stays
 * says "The property". The cases are fictional.
 */
import { describe, expect, it } from 'vitest';
import { questions, type EligInput } from '../engine/eligibility';
import { canvasStops } from '../site/src/eligibility/steps';
import { missingWord } from '../site/src/eligibility/words';

const base = (loan: string): EligInput => ({
  loan, today: '2026-10-02', joint: false, anyRunning: false,
  applicants: [{ dob: '1989-01-28', incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 130000, deductions: 50000 }] }],
} as EligInput);

describe('the cost step is named for what is bought', () => {
  for (const [loan, title, ask] of [['vehicle', 'The vehicle', 'The vehicle'], ['consumer', 'The purchase', 'The purchase']] as const) {
    it(loan, () => {
      const I = base(loan), s = canvasStops(questions(I), I, 1).find((x) => x.id === 'property');
      expect(s?.title).toBe(title);
      expect(s?.ask).toBe(ask);
    });
  }
  it('no word of a property for a vehicle', () => {
    const I = base('vehicle'), s = canvasStops(questions(I), I, 1);
    expect(s.map((x) => `${x.title} ${x.ask}`).join(' ')).not.toMatch(/propert/i);
    expect(missingWord('value', 'vehicle')).toBe('The vehicle’s price');
  });
});
