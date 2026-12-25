/**
 * The preview's paper is the live tool's, made the live tool's way: the same document from the same state, the draft
 * mark while a benchmark waits or the case is blocked, and the example stamp while an example is loaded
 * (`report/Report.tsx`, where the page builds its `Paper`). `tests/preview-parity.test.ts` holds the two together.
 */
import { markExample } from '../../LoadExample';
import { sectionPages } from '../../doc/layout';
import { freeParts, type Block, type Doc, type Part } from '../../doc/doc';
import type { CoverStyle, Trade } from '../../doc/cover-art';
import { chaptersOf, type Chapter } from '../../worked/Stack';
import { fileName, paperDoc } from '../../report/document';
import type { ReportPreview, ReportState } from '../../report/model';

export interface Made { doc: Doc; pages: [string, number][]; chaps: Chapter[]; file: string;
  /** The paper as the free preview shows it, and how many of its parts are free (UX-87.2). */
  shown: Doc; free: number }

/**
 * The free preview's parts (UX-87.2): the cover with its contents, and At a glance. An example's stamp sits on the cover's
 * part, which made the live count (`freeParts`) take the cover for the first part that says something and close At a
 * glance. So the count is read from the paper before the stamp, and the first paid part starts a sheet of its own, as
 * `fenced` has it.
 */
export function freeOf(doc: Doc, plain: Doc): { shown: Doc; free: number } {
  const free = freeParts(plain), next = doc.parts[free];
  if (!next) return { shown: doc, free };
  const own: Part = { ...next };
  delete own.flow;
  return { shown: { ...doc, parts: doc.parts.map((p, i) => (i === free ? own : p)) }, free };
}

export function paperOf(s: ReportState, p: ReportPreview, today: string, example: boolean): Made {
  const ok = !!p.view && !p.blocked, d = paperDoc(s, p, today), m = ok || d.mark ? d : { ...d, mark: 'Draft' };
  const doc = example ? markExample(m) : m, pages = sectionPages(doc);
  return { doc, pages, chaps: chaptersOf(doc, pages), file: fileName(s, p, 'pdf'), ...freeOf(doc, m) };
}

/** What a chapter holds, in the paper's own words: its headings; where it has none, the rows it opens with, its chart and
 *  its table's columns, or its first sentence. Read from the paper itself, so the page before payment promises what is there (UX-89.6). */
export function insideOf(part: Part | undefined, most = 5): string[] {
  if (!part) return [];
  const B: Block[] = part.blocks.flatMap((b): Block[] => (b.kind === 'side' || b.kind === 'glance' ? b.plain : [b])), said = (L: string[]) => [...new Set(L.map((x) => x.replace(/^\d+(\.\d+)*\s+/, '').trim()).filter(Boolean))].slice(0, most);
  const heads = said(B.flatMap((b) => (b.kind === 'heading' ? [b.text] : b.kind === 'tests' || b.kind === 'box' ? [b.title] : [])));
  if (heads.length) return heads;
  const rows = said(B.flatMap((b) => (b.kind === 'pairs' ? b.pairs.map((x) => x[0]) : b.kind === 'facts' ? b.lines.flat().map((x) => x[0]) : [])));
  if (rows.length) return rows;
  const drawn = said(B.flatMap((b) => (b.kind === 'chart' ? [b.chart.title.split(':')[0]] : b.kind === 'table' ? b.table.columns.map((c) => c.label) : [])));
  return drawn.length ? drawn : said(B.flatMap((b) => (b.kind === 'text' ? [b.text.split(/(?<=\.)\s/)[0]] : []))).slice(0, 1);
}

/** What the Your Report screen adds to a case: its write-up and its cover. */
export interface Dress { story: ReportState['story']; cover: CoverStyle | null; trade: string }

/** The write-up and the cover a case already carries, as an example or a saved client brings them. */
export const dressOf = (s: ReportState): Dress => ({ story: s.story, cover: s.cover?.style ?? null, trade: s.cover?.trade ?? '' });

/** The live tool's state for a case and its write-up and cover: what every paper, file and figure is made from. */
export const caseOf = (s: ReportState, d: Dress, guess: () => Trade): ReportState =>
  ({ ...s, story: d.story, ...(d.cover ? { cover: { style: d.cover, trade: (d.trade || guess()) as Trade } } : {}) });
