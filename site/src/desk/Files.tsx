/** The files of a tool's document, one row under the notepad's pages: the format, the pages, one button. The tool gives its
 * own `<Downloads one={format} …>`, since its key (`pre`) is what the pay gate and the record read. */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { FileKind } from '../download';
import { InAppNote } from '../fields';

export type Format = FileKind | 'print';
const FORMATS: { id: Format; label: string }[] = [{ id: 'pdf', label: 'PDF' }, { id: 'xlsx', label: 'Excel' }, { id: 'docx', label: 'Word' }, { id: 'print', label: 'Print' }];
export function FilesRow({ pre, total, children }: { pre: string; total?: number; children: (format: Format) => ComponentChildren }) {
  const [format, setFormat] = useState<Format>('pdf');
  return <div class="pad-files" data-testid={`${pre}-files`}>
    <div class="pad-picks">
      <label><span class="sr-only">Format</span><select data-testid={`${pre}-format`} value={format} onChange={(e) => setFormat((e.currentTarget as HTMLSelectElement).value as Format)}>
        {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      {total !== undefined && <span class="pad-quiet num" data-testid={`${pre}-pages`}>{total} page{total === 1 ? '' : 's'}</span>}
      {children(format)}
    </div>
    <InAppNote id={`${pre}-in-app`} />
  </div>;
}
