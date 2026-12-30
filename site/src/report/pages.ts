/**
 * The download's own document and its pages, for the officer's notepad (REPORT37-W4) and for what the check says of the
 * pages (UX-93, Rahul, 26-12-2026: a preview said 8 and 18 pages of a PDF that had 21). One document, made once: the pages
 * the notepad turns are the ones the tap would hand over, at the report type chosen and in the firm's look (Downloads.tsx).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Doc } from '../doc/doc';
import type { PaperPages } from '../doc/layout';
import type { Firm } from '../doc/firm';
import { useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import { reportDoc } from './document';
import { padOf, useWorn, type PadDoc } from '../desk/worn';
import type { ReportPreview, ReportState } from './model';

export type { PadDoc, PaperPages };
function paperOf(s: ReportState, p: ReportPreview, today: string, dress: { example?: boolean; firm?: Firm } = {}): Doc | undefined {
  const made = reportDoc(s, p, today, true), d = made && dress.example ? markExample(made) : made;
  return d && (dress.firm ? { ...d, firm: dress.firm } : d);
}
export const padDoc = (...a: Parameters<typeof paperOf>): PadDoc | undefined => padOf(paperOf(...a));
export const downloadPages = (s: ReportState, p: ReportPreview, today: string, dress: { example?: boolean; firm?: Firm } = {}) => padDoc(s, p, today, dress)?.pages;

/** The answers without the cover's drawing: the same ones while only the cover was picked, so the figures and the paper are never made again for it (UX-118.2). */
export function useUncovered(s: ReportState): ReportState {
  const kept = useRef<ReportState>(), was = kept.current, keys = [...new Set([...Object.keys(s), ...Object.keys(was ?? {})])].filter((k) => k !== 'cover') as (keyof ReportState)[];
  if (!was || keys.some((k) => was[k] !== s[k])) { const { cover: _, ...own } = s; kept.current = own as ReportState; }
  return kept.current!;
}

/** Made a moment after the answers rest (`wait`), so a slider or a box never waits on it. The last one stands until the new
 * one is ready, so a page being read never blinks; none stands while the figures are not ready. `s`: the answers without the cover, put on the paper after (worn.ts). */
export function usePadDoc(s: ReportState, p: ReportPreview, today: string, on: boolean, example: boolean, wait: number, cover: ReportState['cover']): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<Doc>();
  useEffect(() => {
    if (!on || !today) { setMade(undefined); return; }
    const t = setTimeout(() => setMade(paperOf(s, p, today, { example, firm })), wait);
    return () => clearTimeout(t);
  }, [s, p, today, on, example, firm, wait]);
  const worn = useWorn(made, cover, 'next');
  return on ? worn : undefined;
}
