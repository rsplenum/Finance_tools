/**
 * The download's own document and its pages, for the officer's notepad (REPORT37-W4) and for what the check says of the
 * pages (UX-93, Rahul, 26-12-2026: a preview said 8 and 18 pages of a PDF that had 21). One document, made once: the pages
 * the notepad turns are the ones the tap would hand over, at the report type chosen and in the firm's look (Downloads.tsx).
 */
import { useEffect, useState } from 'preact/hooks';
import type { Doc } from '../doc/doc';
import { paperPages, type PaperPages } from '../doc/layout';
import type { Firm } from '../doc/firm';
import { useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import { reportDoc } from './document';
import type { ReportPreview, ReportState } from './model';

export type { PaperPages };
export interface PadDoc { doc: Doc; pages: PaperPages }
export function padDoc(s: ReportState, p: ReportPreview, today: string, dress: { example?: boolean; firm?: Firm } = {}): PadDoc | undefined {
  const made = reportDoc(s, p, today, true), d = made && dress.example ? markExample(made) : made;
  if (!d) return undefined;
  const doc = dress.firm ? { ...d, firm: dress.firm } : d;
  return { doc, pages: paperPages(doc) };
}
export const downloadPages = (s: ReportState, p: ReportPreview, today: string, dress: { example?: boolean; firm?: Firm } = {}) => padDoc(s, p, today, dress)?.pages;

/** Made a moment after the answers rest (`wait`), so a slider or a box never waits on it. The last one stands until the new
 * one is ready, so a page being read never blinks; none stands while the figures are not ready. */
export function usePadDoc(s: ReportState, p: ReportPreview, today: string, on: boolean, example: boolean, wait: number): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<PadDoc>();
  useEffect(() => {
    if (!on || !today) { setMade(undefined); return; }
    const t = setTimeout(() => setMade(padDoc(s, p, today, { example, firm })), wait);
    return () => clearTimeout(t);
  }, [s, p, today, on, example, firm, wait]);
  return on ? made : undefined;
}
