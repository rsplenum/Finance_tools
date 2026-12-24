/**
 * The preview's paper is the live tool's, made the live tool's way: the same document from the same state, the draft
 * mark while a benchmark waits or the case is blocked, and the example stamp while an example is loaded
 * (`report/Report.tsx`, where the page builds its `Paper`). `tests/preview-parity.test.ts` holds the two together.
 */
import { markExample } from '../../LoadExample';
import { sectionPages } from '../../doc/layout';
import type { Doc } from '../../doc/doc';
import type { CoverStyle, Trade } from '../../doc/cover-art';
import { chaptersOf, type Chapter } from '../../worked/Stack';
import { fileName, paperDoc } from '../../report/document';
import type { ReportPreview, ReportState } from '../../report/model';

export interface Made { doc: Doc; pages: [string, number][]; chaps: Chapter[]; file: string }

export function paperOf(s: ReportState, p: ReportPreview, today: string, example: boolean): Made {
  const ok = !!p.view && !p.blocked, d = paperDoc(s, p, today), m = ok || d.mark ? d : { ...d, mark: 'Draft' };
  const doc = example ? markExample(m) : m, pages = sectionPages(doc);
  return { doc, pages, chaps: chaptersOf(doc, pages), file: fileName(s, p, 'pdf') };
}

/** What the Your Report screen adds to a case: its write-up and its cover. */
export interface Dress { story: ReportState['story']; cover: CoverStyle | null; trade: string }

/** The write-up and the cover a case already carries, as an example or a saved client brings them. */
export const dressOf = (s: ReportState): Dress => ({ story: s.story, cover: s.cover?.style ?? null, trade: s.cover?.trade ?? '' });

/** The live tool's state for a case and its write-up and cover: what every paper, file and figure is made from. */
export const caseOf = (s: ReportState, d: Dress, guess: () => Trade): ReportState =>
  ({ ...s, story: d.story, ...(d.cover ? { cover: { style: d.cover, trade: (d.trade || guess()) as Trade } } : {}) });
