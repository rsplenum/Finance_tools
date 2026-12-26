/**
 * The files, under the notepad's report pages (REPORT37-W4, PR-23): the report type and the format, quiet and beside each
 * other, then one button. A report that misses a benchmark says so over the button (D-UX-247), and what the lender's file
 * still lacks is named; nothing blocks the file, the lender decides (D-DOC-03).
 */
import type { ComponentChildren } from 'preact';
import { DEFAULT_LEVEL, LEVEL_DEFS, type LevelId } from '../../../engine/report-compose';
import { Downloads } from '../Downloads';
import type { FileKind } from '../download';
import { InAppNote } from '../fields';
import { priceLine, priceOf } from '../../../engine/price';
import { gateOn } from '../pay';
import { reportDoc, docNeeds, fileName } from './document';
import { factsOf, type ReportPreview, type ReportState } from './model';

export type Format = FileKind | 'print';
const FORMATS: { id: Format; label: string }[] = [{ id: 'pdf', label: 'PDF' }, { id: 'xlsx', label: 'Excel' }, { id: 'docx', label: 'Word' }, { id: 'print', label: 'Print' }];

export function Files({ s, p, format, onFormat, onLevel, total, missed, needs }: { s: ReportState; p: ReportPreview; format: Format; onFormat: (f: Format) => void; onLevel: (l: LevelId) => void;
  /** The pages of the file at this type. */
  total?: number;
  /** The verdict, where a benchmark is missed: said before the file is taken, with the way to mend it. */
  missed?: ComponentChildren;
  /** What the lender's file still lacks, a line each. */
  needs?: ComponentChildren }) {
  const level = s.level ?? DEFAULT_LEVEL, own = docNeeds(factsOf(s), s.words);
  return <div class="pad-files" data-testid="rep-files">
    {missed}
    <div class="pad-picks">
      <label><span class="sr-only">Report type</span><select data-testid="rep-level" value={level} onChange={(e) => onLevel((e.currentTarget as HTMLSelectElement).value as LevelId)}>
        {LEVEL_DEFS.map((l) => { const price = gateOn() ? priceOf('report', l.id) : undefined; return <option key={l.id} value={l.id}>{l.label}{price ? `, ${priceLine(price)}` : ''}</option>; })}</select></label>
      <label><span class="sr-only">Format</span><select data-testid="rep-format" value={format} onChange={(e) => onFormat((e.currentTarget as HTMLSelectElement).value as Format)}>
        {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      {total !== undefined && <span class="pad-quiet num" data-testid="rep-pages">{total} pages</span>}
      <Downloads pre="rep" level={level} one={format} quiet={!!missed} doc={(today, preview) => reportDoc(s, p, today, preview)} name={(kind) => fileName(s, p, kind)} />
    </div>
    {own.length > 0 && needs}
    <InAppNote id="rep-in-app" />
  </div>;
}
