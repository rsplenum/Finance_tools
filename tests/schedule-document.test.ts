import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { inr } from '../engine/util';
import { answerOf, blank, needWords } from '../site/src/schedule/model';
import { scheduleDoc } from '../site/src/schedule/document';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxLines, pdfPages, workbook } from '../scripts/read-doc.mjs';

// ₹10 L at 12% over 12 months, EMI monthly, no holiday. Hand: EMI = 10,00,000 × 0.01 / (1 − 1.01^−12) = 88,848.79, banks
// round it up to 88,849 (tests/schedule.test.ts, worked again in the scratch script cases.py).
const facts = { ...blank(), amount: '10 L', rate: '12', tenure: '12', holiday: '0', every: '1' as const, kind: 'emi' as const };

describe('the repayment schedule paper', () => {
  it('says the instalment the page says, and every month', () => {
    const a = answerOf(facts);
    if ('needs' in a) throw new Error(a.needs.join());
    const text = docText(scheduleDoc(a, '2026-11-26')!);
    expect(text).toContain('88,849 per month for 11 months');
    // The month said once, in the column's header; the twelfth month's row is its number alone (FLOW1). Hand: 87,967 + 880 = 88,847.
    expect(text).toMatch(/^Month \| Instalment/m);
    expect(text).toMatch(/^12 \| 12 \| 87,967 \| 880 \| 87,967 \| 88,847 \| 0$/m);
    expect(text).not.toMatch(/^Month \d/m);
    expect(text).toContain('one instalment every month');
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
    expect(text).toContain('13% per year from instalment 9');
    expect(text).toContain('Rounding: Interest to the nearest rupee');
    const byYear = doc.parts.find((p) => p.name === 'By year')!.blocks.find((b) => b.kind === 'table') as { table: { columns: { label: string }[] } };
    expect(byYear.table.columns.map((c) => c.label)).toContain('Prepaid');
  });
});

describe('what is missing says how many it asks for', () => {
  it('the tiers and the shares name the count to meet', () => {
    const t = answerOf({ ...facts, tenure: '84', holiday: '6', holidayInterest: 'paid', kind: 'tiered', tierSet: 'every', tiers: [{ count: '12', amount: '30000', surplus: '' }, { count: '12', amount: '', surplus: '' }] });
    if (!('needs' in t)) throw new Error('worked');
    expect(needWords(t.needs[0], t.plan)[0]).toBe('Tiers whose instalments add up to all 78');
    const s = answerOf({ ...facts, tenure: '84', holiday: '6', holidayInterest: 'paid', kind: 'staggered', shares: '50, 50' });
    if (!('needs' in s)) throw new Error('worked');
    expect(needWords(s.needs[0], s.plan)[0]).toBe('A share for each of the 7 years of repayment');
  });
});

/*
 * Tiers set by the surplus on paper (UX-19.2, UX-19.7): the case worked in tests/schedule.test.ts, ₹20 L at 9% over 120
 * months, tiers of 36, 36 and 48 with surpluses of 18,000, 25,000 and 32,000, the first tier's EMI set at 15,000. Worked
 * a second way by the scratch script tiers.ts (each tier's annuity factor, then month by month): the other tiers 28,268
 * and 36,184, above their surplus by 3,268 and 4,184; at the whole surplus 4,33,083 is still owed, and the surplus repays
 * 18,23,328 at most.
 */
const tiered = { ...blank(), amount: '20 L', rate: '9', tenure: '120', holiday: '0', every: '1' as const, kind: 'tiered' as const, tierSet: 'first' as const,
  tiers: [{ count: '36', amount: '15000', surplus: '18000' }, { count: '36', amount: '', surplus: '25000' }, { count: '48', amount: '', surplus: '32000' }] };
const MADE = new Date('2026-12-06');

describe('the tiered schedule on paper (UX-19.2, UX-19.7)', () => {
  const a = answerOf(tiered);
  if ('needs' in a) throw new Error(a.needs.join());
  const doc = scheduleDoc(a, '2026-12-06')!, first = doc.parts[0].blocks, text = docText(doc);
  it('draws the tiers on page 1, and every tier’s EMI as a row: no bars', () => {
    const drawn = first.find((b) => b.kind === 'tiers');
    if (drawn?.kind !== 'tiers') throw new Error('no drawing');
    expect(drawn.tiers.rows.map((r) => [r.emi, r.set, r.surplus])).toEqual([[15000, true, 18000], [28268, false, 25000], [36184, false, 32000]]);
    expect(first.some((b) => b.kind === 'chart')).toBe(false);
    expect(text).toMatch(/^Tier 1 \| 1 to 36 \| 36 \| 15,000 \| Set \| 18,000 \| $/m);
    expect(text).toMatch(/^Tier 2 \| 37 to 72 \| 36 \| 28,268 \| Worked out \| 25,000 \| 3,268$/m);
    expect(text).toMatch(/^Tier 3 \| 73 to 120 \| 48 \| 36,184 \| Worked out \| 32,000 \| 4,184$/m);
    expect(text).toContain('Above the surplus: tier 2 by ₹3,268, tier 3 by ₹4,184. The surplus cannot repay this loan.');
    expect(text).toContain('₹4,33,083 is still owed after the last instalment; that surplus repays a loan of ₹18,23,328 at most.');
    expect(text).toContain('EMI set for the first tier only: 36 at ₹15,000, surplus ₹18,000; then 36 worked out, surplus ₹25,000; then 48 worked out, surplus ₹32,000');
  });
  it('the PDF and the Word copy carry the drawing and every tier’s EMI on page 1; the workbook its rows', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE));
    for (const t of ['Each tier’s EMI', '₹15,000', '₹28,268', '₹36,184', 'Surplus, the most the tier can give']) expect(pages[0]).toContain(t);
    const docx = docxOf(doc, MADE), word = (await docxLines(docx)).lines.join('\n');
    for (const t of ['₹15,000', '₹28,268', '₹36,184', 'Tier 3', '48 months']) expect(word).toContain(t);
    const cells = JSON.stringify(await workbook(xlsxOf(doc, MADE)));
    for (const n of [28268, 36184, 3268, 4184]) expect(cells).toContain(String(n));
  });
  it('holds no figure the page did not show or the borrower did not type', async () => {
    const { lines } = await docxLines(docxOf(doc, MADE));
    const nums = (t: string) => t.match(/\d(?:[\d,]*\d)?(\.\d+)?/g) ?? [];
    // Paid in all is the loan and its interest, both on the page, added by the engine (s.paid).
    const shown = { paid: inr(a.s.paid), hero: a.hero, tiers: a.tiers, view: a.view, vsEmi: a.vsEmi, notes: a.notes, instalments: a.instalments };
    const sources = new Set([...nums(JSON.stringify(shown)), ...nums(JSON.stringify(tiered)), ...nums(JSON.stringify(doc.parts.at(-1)))]);
    const figures = nums(lines.join('\n')).filter((f) => !/^(06-12-2026|2026|06|12)$/.test(f));
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.has(f))).toEqual([]);
  });
});
