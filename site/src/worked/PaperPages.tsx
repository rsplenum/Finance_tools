/**
 * The rail's last block on every shell tool (WS1 on the report, WS2 on the other six; Rahul's workspace spec 2.1): the
 * paper's chapters, each with the PDF page it starts on, and one button that opens the paper itself. The pages are the
 * download's own (laid out as the PDF is), so the numbers agree with the file the borrower hands over.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import { once, type Doc, type Part } from '../doc/doc';
import { lay } from '../doc/layout';
import { Paper } from '../Paper';
import { Peek } from './Sheet';

export interface SheetPaper {
  /** The paper as it downloads. */
  doc: Doc;
  /** The button's words, a noun after "See": "the statement", "the CMA" (the count of pages follows). */
  what: string;
  /** The pop-up's title; the button's noun when absent. */
  title?: string;
  /** The first so many sheets shown in full, the rest saying they open with the download (Paper's `only`). */
  only?: number;
  /** Opens the tool's own view of the paper instead of this part's pop-up (the report's). */
  onOpen?: () => void;
  tid: string;
}

/** Each chapter of the paper with the page it starts on, and the count of pages: the contents' sections, or the parts by name where a paper has none. */
export function pagesOf(whole: Doc): { list: [string, number][]; total: number } {
  const doc = once(whole), { L, sections, starts } = lay(doc); // as the PDF prints it, each statement once
  const named: Part[] = sections.length ? sections : doc.parts.filter((p) => !p.ghost);
  const list: [string, number][] = [];
  for (const x of named) {
    const name = x.section ?? x.name, page = (starts.get(x) ?? 0) + 1;
    if (!list.some(([n]) => n === name)) list.push([name, page]);
  }
  return { list, total: L.pages.length };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The chapters and their pages, then See it (inside the sheet, so it renders wherever the sheet does). */
export function PaperPages({ paper, onOpen }: { paper: SheetPaper; onOpen: () => void }) {
  const { list, total } = useMemo(() => pagesOf(paper.doc), [paper.doc]);
  if (!list.length) return null;
  return <>
    <ol class="ls-page-list">{list.map(([name, n]) => <li key={name}><span>{name}</span><span class="num">{n}</span></li>)}</ol>
    <button type="button" class="ls-pages-open" data-testid={`${paper.tid}-open`} onClick={paper.onOpen ?? onOpen}>
      See {paper.what}{total ? `: ${total} ${total === 1 ? 'page' : 'pages'}` : ''}
    </button>
  </>;
}

/** The pop-up the button opens, outside the rail's own box. */
export function usePaperPeek(paper: SheetPaper | undefined) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);
  const open = () => { setShown(true); requestAnimationFrame(() => { if (!ref.current?.open) ref.current?.showModal(); }); };
  // Mounted only while open: the phone's sheet holds a second copy of the rail, and two dialogs would share their ids.
  const dialog = paper && !paper.onOpen && shown ? <Peek dialogRef={ref} tid={`${paper.tid}-peek`} title={paper.title ?? cap(paper.what)} onClose={() => setShown(false)}
    paper={<Paper doc={paper.doc} label={paper.title ?? cap(paper.what)} only={paper.only ?? 3} bare />} /> : null;
  return { open, dialog };
}
