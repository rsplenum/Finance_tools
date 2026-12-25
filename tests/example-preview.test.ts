/**
 * An example's free preview shows what a borrower's own does (Rahul, 25-12-2026, UX-90: "Show the glance in an example's
 * free preview"): the cover, the contents and At a glance, then nothing of the first part behind payment. The line that
 * says a paper is an example stood on the project report's cover, so the count took the cover for the first part that says
 * something: on the page the glance was locked, while the preview PDF, whose cover says the line in its notes, showed it.
 */
import { describe, expect, it } from 'vitest';
import { fenced, freeParts, once, type Doc } from '../site/src/doc/doc';
import { sectionPages } from '../site/src/doc/layout';
import { EXAMPLE_LINE, markExample } from '../site/src/LoadExample';
import { freeSheets, sheetCount, sheetOfPart } from '../site/src/Paper';
import { paperDoc, reportDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { preview } from '../site/src/report/model';
import { chaptersOf } from '../site/src/worked/Stack';
import { LEVEL_DEFS } from '../engine/report-compose';
import { papers } from './papers';

const TODAY = '2026-12-25';
const shown = (d: Doc) => d.parts.slice(0, freeParts(d)).map((p) => p.name);
const tabs = (d: Doc) => chaptersOf(d, sectionPages(d)).map((c) => `${c.short} ${c.sheet} ${c.page}`);

describe('an example’s free preview', () => {
  for (const e of REPORT_EXAMPLES) it(`${e.case.id}: the cover, the contents and At a glance, as a borrower’s own, at every level`, () => {
    for (const { id: level } of LEVEL_DEFS) {
      const s = { ...e.make(new Date(`${TODAY}T10:00:00`)), level }, p = preview(s), own = paperDoc(s, p, TODAY), ex = markExample(own);
      expect(shown(own), level).toEqual([own.parts[0].name, '1 At a glance']);
      expect(shown(ex), level).toEqual(shown(own));
      // Three sheets open, and the first part behind payment starts a sheet of its own after them.
      expect([freeSheets(ex), freeSheets(own)], level).toEqual([3, 3]);
      expect(sheetOfPart(fenced(ex).doc).get(ex.parts[2].name), level).toBe(3);
      expect(sheetCount(fenced(ex).doc), level).toBeGreaterThan(4);
      // The tabs name the same pages, the second sheet the contents.
      expect(tabs(ex), level).toEqual(tabs(own));
      expect(tabs(ex)[1], level).toMatch(/^Contents 1 /);
      // The page still says it is an example, and the preview PDF counts the same parts.
      expect(ex.parts[0].blocks.some((b) => b.kind === 'text' && b.text === EXAMPLE_LINE), level).toBe(true);
      expect(freeParts(once(markExample(reportDoc(s, p, TODAY, false)!))), level).toBe(2);
    }
  });

  it('every other paper opens as many parts marked as an example as it does unmarked', () => {
    const own = papers().filter(([, d]) => !d.parts.some((p) => p.blocks.some((b) => b.kind === 'text' && b.text === EXAMPLE_LINE)));
    expect(own.length).toBeGreaterThan(20);
    expect(own.filter(([, d]) => freeParts(once(markExample(d))) !== freeParts(once(d))).map(([id]) => id)).toEqual([]);
  });
});
