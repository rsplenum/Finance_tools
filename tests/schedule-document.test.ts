import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { answerOf, blank } from '../site/src/schedule/model';
import { scheduleDoc } from '../site/src/schedule/document';

// ₹10 L at 12% over 12 months, EMI monthly, no holiday. Hand: EMI = 10,00,000 × 0.01 / (1 − 1.01^−12) = 88,848.79, banks
// round it up to 88,849 (tests/schedule.test.ts, worked again in the scratch script cases.py).
const facts = { ...blank(), amount: '10 L', rate: '12', tenure: '12', holiday: '0', every: '1' as const, kind: 'emi' as const };

describe('the repayment schedule paper', () => {
  it('says the instalment the page says, and every month', () => {
    const a = answerOf(facts);
    if ('needs' in a) throw new Error(a.needs.join());
    const text = docText(scheduleDoc(a, '2026-11-26')!);
    expect(text).toContain('88,849 a month for 11 months');
    expect(text).toContain('Month 12');
    expect(text).toContain('Every month');
  });
  it('makes no paper before the facts are in', () => {
    expect('needs' in answerOf(blank())).toBe(true);
    expect(scheduleDoc(undefined, '2026-11-26')).toBeUndefined();
  });
});
