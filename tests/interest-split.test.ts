/**
 * SIM22c (ChatGPT's 1 and 5 on the Moradabad pack, docs/READER.md): the paper says where each year's term-loan
 * interest went when the year bears interest before the first sale, and that the promoters' contribution carries that
 * interest; D-POL-51 (Rahul, 05-12-2026): the DSCR over all borrowings, when its lowest year is below the level the
 * term-loan DSCR is held to, says so beside it, and the verdict stays the term-loan DSCR's.
 *
 * The case is the Moradabad handicraft maker (invented, D-BIZ-43; tests/prove/site-paper.ts). Worked by hand from its
 * typed facts, apart from the engine: ₹1,41,58,808 drawn in December 2026 at 9%, twelve months of holiday with the
 * interest paid, the first sale in January 2028. A holiday month's interest = 1,41,58,808 × 9% ÷ 12 = ₹1,06,191.06.
 *   2026-27, December to March, all before the first sale: 4 × 1,06,191.06 = ₹4,24,764.24.
 *   2027-28, April to December before it: 9 × 1,06,191.06 = ₹9,55,719.54; the year's interest on the schedule
 *   ₹12,70,423.22, so after it ₹3,14,703.68 (the profit and loss's interest on the term loan that year).
 *   In all before the first sale: 4,24,764.24 + 9,55,719.54 = ₹13,80,483.78, the promoters' to pay (interest paid).
 *   The engine's own split, to the rupee: 9,55,719.54 and 3,14,703.68 floor to 9,55,719 and 3,14,703, a rupee short
 *   of 12,70,423; the larger remainder (.68) takes it: 9,55,719 + 3,14,704 = 12,70,423.
 *   As printed (row CAST, engine/cast.ts), each part the running total of the interest rounded, less the last: to the
 *   first sale 13,80,483.78 rounds to 13,80,484, less 2026-27's 4,24,764 is 9,55,720; to the end of 2027-28
 *   13,80,483.78 + 3,14,703.68 = 16,95,187.46 rounds to 16,95,187, less 13,80,484 is 3,14,703; 9,55,720 + 3,14,703 =
 *   12,70,423, and the cost's interest before sales, 4,24,764 + 9,55,720 = 13,80,484, is the means of finance's.
 */
import { describe, expect, it } from 'vitest';
import { projectReport, type Report } from '../engine/report';
import { castToTotal } from '../engine/util';
import { inputOf, preview } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { docText } from '../site/src/doc/doc';
import { moradabadState } from './prove/site-paper';

const MONTH = (14158808 * 0.09) / 12;

describe('castToTotal', () => {
  it('prints parts that add to their printed total', () => {
    expect(castToTotal([955719.54, 314703.68], 1270423.22)).toEqual([955719, 314704]);
    expect(castToTotal([1.5, 1.5, 1.5])).toEqual([2, 2, 1]); // 4.5 rounds to 5: the first two by order
    expect(castToTotal([100, 200])).toEqual([100, 200]);
    const parts = [12.4, 33.3, 0.3], s = castToTotal(parts);
    expect(s.reduce((t, x) => t + x, 0)).toBe(Math.round(12.4 + 33.3 + 0.3));
  });
});

describe('the interest of a year with the first sale, split (SIM22c)', () => {
  const r = projectReport(inputOf(moradabadState()) as never) as Report;

  it('splits each year before and after the first sale, as worked by hand', () => {
    expect(MONTH).toBeCloseTo(106191.06, 2);
    const [a, b] = r.idc.years;
    expect(r.idc.years).toHaveLength(2);
    expect(a.fy).toBe('2026-27');
    expect(a.before).toBeCloseTo(4 * MONTH, 2);
    expect(a.after).toBeCloseTo(0, 2);
    expect(b.fy).toBe('2027-28');
    expect(b.before).toBeCloseTo(9 * MONTH, 2);
    expect(b.before + b.after).toBeCloseTo(1270423.22, 1);
    expect(b.shown).toEqual([955719, 314704]);
    expect(a.before + b.before).toBeCloseTo(r.idc.total, 2);
    expect(r.idc.total).toBeCloseTo(13 * MONTH, 2);
  });

  it('the after part is the profit’s own interest on the term loan that year', () => {
    expect(r.idc.years[1].after).toBeCloseTo(r.plan.profit.find((p) => p.fy === '2027-28')!.interestNew, 2);
  });

  const s = moradabadState(), p = preview(s), t = docText(reportDoc(s, p, '2026-12-05') as NonNullable<ReturnType<typeof reportDoc>>);

  it('prints the split under the year on the schedule, adding to the year’s figure', () => {
    expect(t).toContain('2027-28 | 12,70,423 | 3,46,111 | 1,38,12,697\nOf which before sales, to the assets’ cost | 9,55,720 |  | \nOf which after, in the profit and loss | 3,14,703 |  | ');
    expect(t).toContain('2026-27 | 4,24,764 | 0 | 1,41,58,808\nAll before sales, to the assets’ cost | 4,24,764 |  | ');
  });

  it('says under the means of finance that the promoters carry the interest before the first sale', () => {
    expect(t).toContain('Within the promoters’ contribution: the interest on the term loan before the first sale | 13,80,484');
    const fin = p.view!.tables.find((x) => x.id === 'finance')!, total = fin.rows.findIndex((x) => x.kind === 'total');
    expect(fin.rows.findIndex((x) => x.label.startsWith('Within'))).toBeGreaterThan(total);
  });

  it('a loan drawn when sales start bears no interest before them: no split, no line', () => {
    const q = moradabadState();
    Object.assign(q.loan, { disbursed: '2028-01', moratoriumMonths: '0' });
    const pq = preview(q);
    expect(pq.view).toBeDefined();
    if (!pq.view) return;
    expect(pq.view.tables.find((x) => x.id === 'schedule')!.rows.some((x) => x.label.startsWith('Of which') || x.label.startsWith('All before'))).toBe(false);
    expect(pq.view.tables.find((x) => x.id === 'finance')!.rows.some((x) => x.label.startsWith('Within'))).toBe(false);
  });
});

describe('the DSCR over all borrowings below the level (D-POL-51)', () => {
  it('says its lowest year is below 1.25, beside the reading, once', () => {
    const s = moradabadState(), p = preview(s), t = docText(reportDoc(s, p, '2026-12-05') as NonNullable<ReturnType<typeof reportDoc>>);
    expect(p.readings?.allBelow).toBe('1.25');
    const line = 'In 2035-36 it is below 1.25, the level the DSCR above is held to; the verdict rests on the DSCR above';
    expect(t.split(line).length - 1).toBe(1);
  });

  it('is quiet when every year over all borrowings meets the level', () => {
    const s = { ...moradabadState(), wcLimit: '10,00,000' }, p = preview(s);
    expect(p.readings?.all).toBeDefined();
    expect(p.readings?.all?.low).toBeGreaterThanOrEqual(1.25);
    expect(p.readings?.allBelow).toBeUndefined();
    expect(docText(reportDoc(s, p, '2026-12-05') as NonNullable<ReturnType<typeof reportDoc>>)).not.toContain('the level the DSCR above is held to');
  });
});
