import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { answerOf, blank, needWords } from '../site/src/schedule/model';
import { scheduleDoc } from '../site/src/schedule/document';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';

// ₹10 L at 12% over 12 months, EMI monthly, no holiday. Hand: EMI = 10,00,000 × 0.01 / (1 − 1.01^−12) = 88,848.79, banks
// round it up to 88,849 (tests/schedule.test.ts, worked again in the scratch script cases.py).
const facts = { ...blank(), amount: '10 L', rate: '12', tenure: '12', holiday: '0', every: '1' as const, kind: 'emi' as const };

describe('the repayment schedule paper', () => {
  it('says the instalment the page says, and every month', () => {
    const a = answerOf(facts);
    if ('needs' in a) throw new Error(a.needs.join());
    const text = docText(scheduleDoc(a, '2026-11-26')!);
    expect(text).toContain('88,849 a month for 11 months');
    // The month said once, in the column's header; the twelfth month's row is its number alone (FLOW1). Hand: 87,967 + 880 = 88,847.
    expect(text).toMatch(/^Month \| Instalment/m);
    expect(text).toMatch(/^12 \| 12 \| 87,967 \| 880 \| 87,967 \| 88,847 \| 0$/m);
    expect(text).not.toMatch(/^Month \d/m);
    expect(text).toContain('Every month');
    // Page 1 (Rahul, 06-12-2026): each run of equal instalments on its own row, the last one settling the rupees.
    const first = scheduleDoc(a, '2026-11-26')!.parts[0].blocks;
    expect(first.some((b) => b.kind === 'chart')).toBe(false);
    expect(text).toMatch(/^1 to 11 \| 11 \| 88,849$/m);
    expect(text).toMatch(/^12 \| 1 \| 88,847$/m);
  });
  it('lays every fact of the loan on the paper, none run off the page (FILM6, 27-11-2026)', () => {
    const a = answerOf({ ...facts, tenure: '18', holiday: '6', holidayInterest: 'added', kind: 'equal-principal' });
    if ('needs' in a) throw new Error(a.needs.join());
    const doc = scheduleDoc(a, '2026-11-30')!;
    for (const p of doc.parts) for (const b of p.blocks) if (b.kind === 'facts') for (const l of b.lines) expect(l.length).toBeLessThanOrEqual(2);
    expect(() => pdfOf(doc, new Date('2026-11-30'))).not.toThrow();
    expect(() => docxOf(doc, new Date('2026-11-30'))).not.toThrow();
  });
  it('makes no paper before the facts are in', () => {
    expect('needs' in answerOf(blank())).toBe(true);
    expect(scheduleDoc(undefined, '2026-11-26')).toBeUndefined();
  });
  it('says every term typed beyond the default path, and the year table carries the prepaid (review, 27-11-2026)', () => {
    const a = answerOf({ ...facts, prepay: [{ at: '6', amount: '2 L', then: 'smaller' }], rates: [{ at: '9', rate: '13' }] });
    if ('needs' in a) throw new Error(a.needs.join());
    const doc = scheduleDoc(a, '2026-11-27')!, text = docText(doc);
    expect(text).toContain('₹2,00,000 with instalment 6, then the end kept, a smaller instalment');
    expect(text).toContain('13% a year from instalment 9');
    expect(text).toContain('As a lender rounds');
    const byYear = doc.parts.find((p) => p.name === 'By year')!.blocks.find((b) => b.kind === 'table') as { table: { columns: { label: string }[] } };
    expect(byYear.table.columns.map((c) => c.label)).toContain('Prepaid');
  });
});

describe('what is missing says how many it asks for', () => {
  it('the tiers and the shares name the count to meet', () => {
    const t = answerOf({ ...facts, tenure: '84', holiday: '6', holidayInterest: 'paid', kind: 'tiered', tiers: [{ count: '12', amount: '30000' }, { count: '12', amount: '' }] });
    if (!('needs' in t)) throw new Error('worked');
    expect(needWords(t.needs[0], t.plan)[0]).toBe('Tiers whose instalments add up to all 78');
    const s = answerOf({ ...facts, tenure: '84', holiday: '6', holidayInterest: 'paid', kind: 'staggered', shares: '50, 50' });
    if (!('needs' in s)) throw new Error('worked');
    expect(needWords(s.needs[0], s.plan)[0]).toBe('A share for each of the 7 years of repayment');
  });
});
