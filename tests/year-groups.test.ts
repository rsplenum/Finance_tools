/**
 * UX-83.4 (Rahul, 24-12-2026: an eight-year DSCR statement began its second table of years, 2031-32 to Total, at the
 * foot of page 3 with four rows of Profit and ran it on to page 4). A statement of many years prints its years as two
 * or three tables (`measure` in layout.ts). The first opens under its heading; a later one is never broken across two
 * pages: it goes whole to the next page, under "<heading>, continued". Read here from the built PDF of every paper the
 * tools make. On main ten of them broke a later table, the published sample DSCR among them.
 */
import { describe, expect, it } from 'vitest';
import type { Doc } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfLines } from '../scripts/read-doc.mjs';
import { papers } from './papers';
import { reportCases } from './report-cases';

const DAY = new Date('2026-12-14T10:00:00');
const YEAR = /\b(20\d\d)-(\d\d)\b/g;
/** A table's head of years ("Rupees 2031-32 2032-33 2033-34 Total"): its years, or nothing for any other line. */
export function yearsHead(line: string): number[] | undefined {
  const years = [...line.matchAll(YEAR)].map((m) => +m[1]);
  const rest = line.replace(YEAR, '').replace(/(₹ lakh|\bRupees|\bTotal|\byears counted|\bnot counted|\bParticulars|\((audited|projection|estimate)\))/g, '').replace(/[^A-Za-z0-9]/g, '');
  return years.length >= 2 && !rest ? years : undefined;
}
/**
 * The later tables of years a paper breaks across two pages: a page that opens with the same head of years the page
 * before ended under, where another head on the paper ends at the year before (so this one is a second or third table).
 */
export function brokenYearGroups(pages: string[][]): string[] {
  const heads = pages.map((p) => p.flatMap((l) => { const y = yearsHead(l); return y ? [{ l, y }] : []; })), all = heads.flat(), out: string[] = [];
  heads.forEach((hs, i) => {
    const before = heads[i - 1];
    if (!i || !hs.length || !before.length) return;
    const { l, y } = hs[0], later = all.some((o) => o.l !== l && o.y[o.y.length - 1] === y[0] - 1);
    if (later && before[before.length - 1].l === l) out.push(`pages ${i} and ${i + 1}: ${l}`);
  });
  return out;
}

const ALL: [string, Doc][] = [...papers(), ...reportCases()];
const built = Promise.all(ALL.map(async ([id, doc]) => ({ id, pages: ((await pdfLines(pdfOf(doc, DAY))) as { text: string }[][]).map((p) => p.map((l) => l.text)) })));

describe('a later table of years is never broken across two pages', () => {
  it('reads a head of years, and nothing else, as one', () => {
    expect(yearsHead('Rupees 2031-32 2032-33 2033-34 Total')).toEqual([2031, 2032, 2033]);
    expect(yearsHead('₹ lakh 2031-32 2032-33 2033-34 2034-35 Total')).toEqual([2031, 2032, 2033, 2034]);
    expect(yearsHead('Rupees 2034-35 2035-36 2036-37 years counted')).toEqual([2034, 2035, 2036]);
    expect(yearsHead('Profit before tax 24,23,611 26,11,915')).toBeUndefined();
    expect(yearsHead('Projections for 2027-28 to 2031-32')).toBeUndefined();
  });

  it('names a second table that runs on, and passes one that goes over whole', () => {
    const first = 'Rupees 2026-27 2027-28 2028-29 2029-30 2030-31', second = 'Rupees 2031-32 2032-33 2033-34 Total';
    expect(brokenYearGroups([[first, 'Profit 1 2 3 4 5', second, 'Profit 6 7 8 9'], ['Projected years, continued', second, 'Tax 1 2 3 4']])).toEqual([`pages 1 and 2: ${second}`]);
    expect(brokenYearGroups([[first, 'Profit 1 2 3 4 5'], ['Projected years, continued', second, 'Profit 6 7 8 9']])).toEqual([]);
    // The first table of years may run on under its head: it opens the part, and a long one splits after a subtotal.
    expect(brokenYearGroups([[first, 'Profit 1 2 3 4 5'], ['Projected years, continued', first, 'Tax 1 2 3 4 5', second, 'Profit 6 7 8 9']])).toEqual([]);
  });

  it('holds on every paper, the eight-year and ten-year statements among them', async () => {
    const all = await built, split = all.filter((x) => x.pages.flat().filter((l) => yearsHead(l)).length > 1 && new Set(x.pages.flat().filter((l) => yearsHead(l))).size > 1);
    expect(all.length).toBeGreaterThan(40);
    // The cases that broke one on main are here, each with its years in more than one table.
    for (const id of ['sample dscr', 'dscr firm as', 'dscr machine as', 'dscr office a moratorium, interest added', 'dscr office losses carried in']) expect(split.map((x) => x.id)).toContain(id);
    expect(all.flatMap((x) => brokenYearGroups(x.pages).map((s) => `${x.id}, ${s}`))).toEqual([]);
  });
});
