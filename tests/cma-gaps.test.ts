/**
 * What the books still lack before the limit is worked whole (site/src/cma/gaps.ts), from Orchestrator 22's walk of
 * cb2725c: statement K read and confirmed left the Simple path at the turnover method, as drawings and the instalments due
 * within 12 months are in no check of the statement and were never asked. No figure here: lists of heads only.
 */
import { describe, expect, it } from 'vitest';
import { readSheets } from '../engine/read-sheet';
import { HEADS, type HeadId } from '../engine/cma';
import { xlsxOf } from '../site/src/doc/xlsx';
import { bookOf } from '../site/src/doc/xlsx-read';
import { gapWords, gapsOf, typedNote, unchecked, whyOf } from '../site/src/cma/gaps';
import { columnsOf, emptyState } from '../site/src/cma/model';
import { lowerFirst } from '../site/src/clients/books';
import { STATEMENT_K } from './fixtures/statement-k';

const MADE = new Date('2026-06-30T00:00:00Z'), L = 100000;

describe('the heads no check covers, asked beside the read', () => {
  it('statement K: drawings and the instalments due within 12 months are in no check, so a read without them asks both', async () => {
    const book = await bookOf('statement-k.xlsx', xlsxOf(STATEMENT_K, MADE));
    const r = readSheets(book.sheets, { units: { 'Profit and loss': L, Notes: L } });
    for (const y of r.years) {
      const read = new Set<string>(r.figures.filter((f) => f.year === y.year).map((f) => f.head));
      // Every head read: nothing asked.
      expect(unchecked(y.checks, read)).toEqual([]);
      // The two heads left out of the file are asked; every other head is in a check, or read.
      read.delete('drawings'); read.delete('tlDue12');
      expect(unchecked(y.checks, read)).toEqual(['drawings', 'tlDue12']);
      // A head a check covers is never asked here: it is offered as nil under its check instead.
      read.delete('creditors');
      expect(unchecked(y.checks, read)).toEqual(['drawings', 'tlDue12']);
    }
  });
  it('a statement the file does not hold asks none of its heads', () => {
    const checks = [{ heads: ['sales', 'materials'] as HeadId[], none: undefined }, { heads: ['capital', 'termLoans'] as HeadId[], none: 'bs' as const }];
    const have = new Set(HEADS.map((h) => h.id as string).filter((h) => !['drawings', 'tlDue12'].includes(h)));
    expect(unchecked(checks, have)).toEqual(['drawings']);
  });
});

describe('the gaps on the report', () => {
  const s = emptyState(2026), aud = columnsOf(2026).filter((c) => c.kind === 'audited'), [a1, a2, a3] = aud;
  const fill = (id: string, but: string[] = []) => { s.figures[id as keyof typeof s.figures] = Object.fromEntries(HEADS.map((h) => [h.id, but.includes(h.id) ? '' : '1'])) as never; };
  const name = (h: HeadId) => h, count = (n: number) => `${n} more`;
  it('none while no audited year holds a figure', () => expect(gapsOf(emptyState(2026))).toBeUndefined());
  it('every audited year holding some figures but not all, the latest first: an older year\'s blanks stop the reading too', () => {
    // The walk of cb2725c, again: statement K read without drawings and the instalments, the latest year filled on the
    // report, and the reading still at the turnover method, as 2024-25 kept the same two blanks.
    fill(a3.id, ['drawings', 'tlDue12']); fill(a2.id, ['drawings', 'tlDue12']);
    expect(gapsOf(s)).toEqual([{ year: a3.id, fy: a3.fy, heads: ['drawings', 'tlDue12'], why: {} }, { year: a2.id, fy: a2.fy, heads: ['drawings', 'tlDue12'], why: {} }]);
    expect(gapWords(gapsOf(s)!, name, count)).toEqual({ years: `${a2.fy} and ${a3.fy}`, what: 'drawings and tlDue12', n: 4 });
    fill(a3.id);
    expect(gapsOf(s)).toEqual([{ year: a2.id, fy: a2.fy, heads: ['drawings', 'tlDue12'], why: {} }]);
    fill(a2.id, ['tlDue12']);
    expect(gapWords(gapsOf(s)!, name, count)).toEqual({ years: a2.fy, what: 'tlDue12', n: 1 });
    fill(a2.id);
    expect(gapsOf(s)).toEqual([]);
  });
  it('years lacking different heads, or more than three, are counted, never listed', () => {
    fill(a3.id, ['drawings']); fill(a2.id, ['tlDue12']);
    expect(gapWords(gapsOf(s)!, name, count).what).toBe('2 more');
    fill(a3.id, ['drawings', 'tlDue12', 'cash', 'stock']); fill(a2.id);
    expect(gapWords(gapsOf(s)!, name, count)).toEqual({ years: a3.fy, what: '4 more', n: 4 });
  });
});

describe('Orchestrator 24\'s review of 48932ab', () => {
  const s = emptyState(2026), [a1, a2, a3] = columnsOf(2026).filter((c) => c.kind === 'audited');
  const fill = (id: string, set: Record<string, string> = {}) => { s.figures[id as keyof typeof s.figures] = Object.fromEntries(HEADS.map((h) => [h.id, set[h.id] ?? '1'])) as never; };
  it('a figure typed that the engine refuses stays a gap, with why: a minus or brackets on a head never below nil', () => {
    // "-600000" for drawings left the gaps, named only in the list at the end, and was carried ahead in pencil.
    fill(a3.id, { drawings: '-6,00,000', tlDue12: '(5.00)' }); fill(a2.id);
    expect(gapsOf(s)).toEqual([{ year: a3.id, fy: a3.fy, heads: ['drawings', 'tlDue12'], why: { drawings: 'below', tlDue12: 'unread' } }]);
    // Reserves may be below nil (a loss carried): taken, so no gap.
    fill(a3.id, { reserves: '-5 L' });
    expect(gapsOf(s)).toEqual([]);
  });
  it('a wholly empty audited year between two filled is listed, every head, as the engine waits on it', () => {
    fill(a1.id); fill(a3.id); s.figures[a2.id] = emptyState(2026).figures[a2.id];
    const g = gapsOf(s)!;
    expect(g.map((x) => x.year)).toEqual([a2.id]);
    expect(g[0].heads).toEqual(HEADS.map((h) => h.id));
    expect(g[0].why).toEqual({});
  });
  it('why a head is refused, by the engine\'s own rule', () => {
    expect([whyOf('drawings', '-600000'), whyOf('drawings', '(5.00)'), whyOf('drawings', 'about 5'), whyOf('drawings', ''), whyOf('drawings', '6 L'), whyOf('drawings', '0')])
      .toEqual(['below', 'unread', 'unread', undefined, undefined, undefined]);
    expect([whyOf('reserves', '-5 L'), whyOf('otherIncome', '-1,000')]).toEqual([undefined, undefined]);
  });
  it('a bare figure beside a statement in lakh is said back in rupees, with how to type it in lakh', () => {
    // 18 typed beside a statement read in lakh stored ₹18 (the MUST); 18 L is 18,00,000 (engine/parse.ts).
    expect(typedNote('18', 1e5)).toBe('₹18 as entered. The statement is in lakh: for 18 lakh, type 18 L.');
    expect(typedNote('2.5', 1e7)).toBe('₹2.50 as entered. The statement is in crore: for 2.5 crore, type 2.5 Cr.');
    expect(typedNote('500', 1e6)).toBe('₹500 as entered. The statement is in million: for 500 million, type it in rupees.');
    // Nothing to say: a figure with its unit, nil, a figure of a lakh or more, below nil, not read, or a statement in rupees.
    expect(['18 L', '0', '1,00,000', '18,00,000', '-5', 'about 5'].map((t) => typedNote(t, 1e5))).toEqual(Array(6).fill(undefined));
    expect([typedNote('18', 1), typedNote('18', undefined)]).toEqual([undefined, undefined]);
  });
});

describe('a label inside a sentence keeps its short forms', () => {
  it('"Net sales (without GST)" reads "net sales (without GST)"; "GST paid" stays', () => {
    expect(lowerFirst('Net sales (without GST)')).toBe('net sales (without GST)');
    expect(lowerFirst('GST paid')).toBe('GST paid');
  });
});
