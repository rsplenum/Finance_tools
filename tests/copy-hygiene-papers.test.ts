/** Section 5 of docs/copy/indian-credit-language-reference.md on every issued report: units, loan names, circular
 * English and banks named, read off the finished document. Beside copy-hygiene.test.ts, in its own file so the two run
 * at the same time. */
import { expect, it } from 'vitest';
import { hygieneHits } from '../scripts/copy-hygiene.mjs';
import { docText } from '../site/src/doc/doc';
import { papers } from './papers';
import { reportCases } from './report-cases';

const clean = (all: Iterable<[string, Parameters<typeof docText>[0]]>) => {
  const read = [...all];
  expect(read.length).toBeGreaterThan(2);
  expect([...new Set(read.flatMap(([id, d]) => docText(d).split('\n').flatMap((l) => hygieneHits(l).map((h) => `${id}: ${h}, in "${l.slice(0, 160)}"`))))]).toEqual([]);
};
it('every short report', () => clean(papers()), 60000);
it('every project report', () => clean(reportCases()), 60000);
