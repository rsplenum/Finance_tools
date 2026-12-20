/**
 * Archetype 3's contract (D-BIZ-80), for the Excel, Sample and List pages (`/cma/excel/`, `/samples/project-report/`,
 * `/dscr/excel/` …): what the file holds, shown as static tables in the page's HTML; the file itself (a real `.xlsx`, or
 * a watermarked specimen `.pdf`); and the tool that makes the reader's own, which works in their browser and can read
 * their accountant's audited PDF. FormatShowcase.astro lays it out; formatProblems says what a page's showcase lacks.
 * Figures in a preview come from the engine (the worked case), never typed in by hand (CLAUDE.md 12).
 */
/** `tab`: a short name for the sheet's tab, as "Form II"; `kinds`: each row's kind, line by line (a section's head, a total). */
export interface PreviewTable { caption: string; head: string[]; rows: string[][]; note?: string; tab?: string; kinds?: ('head' | 'total' | 'ratio' | undefined)[] }

export interface FormatShowcase {
  /** The tables a reader sees before opening the file: one per sheet or page worth showing. */
  preview: PreviewTable[];
  /** The file. A `.pdf` is a specimen and carries a watermark; an `.xlsx` is the working sheet. */
  download: { href: string; format: 'xlsx' | 'pdf'; label: string; watermark?: string; note?: string };
  /** The tool that makes the reader's own, the line on where their figures stay, and the way into the audited-PDF reader. */
  generator: { href: string; head: string; cta: string; privacy: string; reader?: { href: string; text: string } };
}

const internal = (href: string) => href.startsWith('/') && !href.startsWith('//');

/** Every fault in one list, so a page's showcase is fixed in one go. */
export function formatProblems(s: FormatShowcase): string[] {
  const out: string[] = [];
  if (!s.preview.length) out.push('no preview table: the page shows nothing of the file before it is opened');
  s.preview.forEach((t, i) => {
    const at = `preview ${i + 1} (${t.caption || 'no caption'})`;
    if (!t.caption.trim()) out.push(`${at} has no caption`);
    if (!t.rows.length) out.push(`${at} has no rows`);
    if (t.kinds && t.kinds.length !== t.rows.length) out.push(`${at}: ${t.kinds.length} row kinds for ${t.rows.length} rows`);
    t.rows.forEach((r, j) => { if (r.length !== t.head.length) out.push(`${at}, row ${j + 1}: ${r.length} cells for ${t.head.length} columns`); });
  });
  const d = s.download;
  if (!internal(d.href)) out.push(`the file ${d.href} is not on this site`);
  if (!d.href.toLowerCase().endsWith(`.${d.format}`)) out.push(`the file ${d.href} is not a .${d.format}`);
  if (d.format === 'pdf' && !d.watermark?.trim()) out.push('a specimen PDF needs its watermark');
  if (!d.label.trim()) out.push('the download has no label');
  const g = s.generator;
  if (!internal(g.href)) out.push(`the tool ${g.href} is not on this site`);
  if (!g.head.trim()) out.push('the box has no heading');
  if (!g.cta.trim()) out.push('the tool has no button');
  if (!/browser/i.test(g.privacy)) out.push('the privacy line must say the figures stay in the browser');
  if (g.reader && !internal(g.reader.href)) out.push(`the reader ${g.reader.href} is not on this site`);
  return out;
}
