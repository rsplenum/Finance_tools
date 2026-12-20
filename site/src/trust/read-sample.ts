/**
 * The audited statement read on /for-cas/ (TRUST, SEO8): the fictional statement K the reader's tests use
 * (tests/fixtures/statement-k.ts, worked by hand there), made as a PDF when the site is built, read into lines by pdf.js
 * as the CMA page reads one, and placed by engine/read.ts with the pointers the tests' honest reader gives
 * (tests/fixtures/statement-k.answer.json). Nothing here is typed: each line, its page and line number, the figure taken
 * and the checks against the printed totals come from the same code the CMA page runs. No AI runs at build.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { place, type Answer, type CheckResult, type ReadRef } from '../../../engine/read';
import { HEADS, type HeadId } from '../../../engine/cma';
import { linesOfPdf } from '../cma/pdf-lines';
import { STATEMENT_K, statementK } from '../../../tests/fixtures/statement-k';
import ANSWER from '../../../tests/fixtures/statement-k.answer.json';

export interface SampleFigure { head: HeadId; label: string; value: number; at: ReadRef[] }
export interface ReadSample { business: string; fy: string; unit: string; figures: SampleFigure[]; checks: CheckResult[]; ties: boolean; heads: number }

/** The heads shown: one read from a single line, one summed from two, and one from the notes on page 2. */
const SHOWN: HeadId[] = ['sales', 'materials', 'depreciation', 'wcInterest', 'bankWc'];
const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<HeadId, string>;

export async function readSample(): Promise<ReadSample> {
  const pdf = await getDocument({ data: statementK().slice(), verbosity: 0 }).promise;
  const lines = await linesOfPdf(pdf);
  const r = place(lines, ANSWER as Answer, 2026);
  const year = r.years.find((y) => y.column === 'current');
  if (!year || !r.unit) throw new Error('Statement K did not read: the sample on /for-cas/ needs its current year and units.');
  const figures = SHOWN.map((head) => {
    const f = r.figures.find((x) => x.year === year.year && x.head === head);
    if (!f) throw new Error(`Statement K gave no ${head}.`);
    return { head, label: LABEL[head], value: f.value, at: f.at };
  });
  return {
    business: STATEMENT_K.title.split(':')[0],
    fy: year.fy, unit: r.unit.word, figures, checks: year.checks, ties: year.ties,
    heads: r.figures.filter((x) => x.year === year.year).length,
  };
}
