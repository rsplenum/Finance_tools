/**
 * The download's pages, for what the check says of them (UX-93, Rahul, 26-12-2026: a preview said 8 and 18 pages of a PDF
 * that had 21). The paper on the screen is another, shorter one, so its sheets count nothing: this lays the PDF itself, at
 * the report type chosen and in the firm's look, as the tap would (Downloads.tsx).
 */
import { useEffect, useState } from 'preact/hooks';
import { paperPages, type PaperPages } from '../doc/layout';
import type { Firm } from '../doc/firm';
import { useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import { reportDoc } from './document';
import type { ReportPreview, ReportState } from './model';

export function downloadPages(s: ReportState, p: ReportPreview, today: string, dress: { example?: boolean; firm?: Firm } = {}): PaperPages | undefined {
  const made = reportDoc(s, p, today, true), d = made && dress.example ? markExample(made) : made;
  return d && paperPages(dress.firm ? { ...d, firm: dress.firm } : d);
}

/** Counted a moment after the answers rest (`wait`), so a slider or a box never waits on it. A count of another type is never shown. */
export function useDownloadPages(s: ReportState, p: ReportPreview, today: string, on: boolean, example: boolean, wait: number): PaperPages | undefined {
  const firm = useFirm(), [said, setSaid] = useState<{ level: ReportState['level']; pages?: PaperPages }>();
  useEffect(() => {
    if (!on) { setSaid(undefined); return; }
    const t = setTimeout(() => setSaid({ level: s.level, pages: downloadPages(s, p, today, { example, firm }) }), wait);
    return () => clearTimeout(t);
  }, [s, p, today, on, example, firm, wait]);
  return on && said && said.level === s.level ? said.pages : undefined;
}
