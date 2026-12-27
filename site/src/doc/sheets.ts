/**
 * The on-screen report's pages (UX-100, Rahul 26-12-2026): the same document, laid out once by the PDF's own layout
 * (`layout.ts`), and handed over page by page: what stands on each, its running header, its footer, its number. One
 * model for every tool; `Sheets.tsx` draws it, and nothing on the screen decides a page break, a column or a label.
 * Pure: no DOM, no figure.
 */
import { once, type Doc } from './doc';
import type { Firm } from './firm';
import type { Art, Frag, TableSlice } from './frag';
import { contentsOf, furnitureOf } from './furniture';
import { fenceOf, lay, type PaperPages } from './layout';

/** A line of the contents: the number (or none), its words, and the page it starts on. */
export interface Entry { no: string; words: string; page: number; part?: string }
export interface Sheet {
  n: number;
  frags: Frag[];
  /** A cover: no header or footer, the mark alone. */
  bare: boolean;
  /** The running header; `kicker`: page 1 under a plain cover head says what the paper is, in small capitals. */
  head: string; kicker?: string;
  /** The parts that begin on it, by name, each at its first block. */
  parts: { name: string; at: number }[];
  /** Behind payment: no line of it is here. `half`: a page the free pages end on part-way down. */
  locked?: true; half?: true;
  /** The chapters on it, by name; and of a locked page, its headings and pictures by name: never a figure. */
  chapters: string[]; holds: string[];
}
export interface Report {
  sheets: Sheet[]; total: number; free: number;
  foot: string[]; mark?: string; firm?: Firm; watermark?: string; accent?: string;
  entries: Entry[];
  /** The contents' lines by their whole names, as `paperPages` says them. */
  sections: [string, number][];
  /** The page each part starts on. */
  starts: Map<string, number>;
  /** The cover is a drawing that fills its page. */
  drawn: boolean; compact: boolean;
}

/** What a locked page holds: its headings, tests and pictures by name. */
function holdsOf(frags: Frag[], chapters: string[]): string[] {
  const names = frags.flatMap((f): string[] => (f.k === 'heading' ? [f.text] : f.k === 'ratios' || f.k === 'tests' ? [f.b.title] : f.k === 'art' && f.block.kind === 'chart' ? [f.block.chart.title] : f.k === 'over' && f.again ? [f.again] : f.k === 'row' ? f.cols.flatMap((c) => holdsOf(c.frags, chapters)) : []));
  // A line that says two things ("The shed is late · Affects: ...") is named by its first; a name with a figure in it is not said.
  return [...new Set(names.map((x) => x.split(' · ')[0].trim()))].filter((x) => x && !/\d{2,}|₹/.test(x) && !chapters.some((c) => c.endsWith(x))).slice(0, 6);
}

const kept = new WeakMap<Doc, Map<boolean, Report>>();
/** The document's pages. `open`: every page; else a free preview's, the pages behind payment named and never written. */
export function reportOf(whole: Doc, open = !whole.preview): Report {
  const have = kept.get(whole)?.get(open);
  if (have) return have;
  const doc = once(whole), laid = lay(doc), { L, starts } = laid, F = furnitureOf(doc, L), { from, keep } = fenceOf(doc, L);
  const lines = contentsOf(laid), free = open ? L.pages.length : keep;
  const sheets = L.pages.map((_, i): Sheet => {
    const half = !open && !!from && from.op > 0 && i === from.page, locked = i >= free;
    const began = doc.parts.filter((p) => starts.get(p) === i), on = L.heads[i], chapters = [...new Set([on?.cont ? on.part?.section ?? '' : '', ...began.map((p) => p.section ?? '')].filter(Boolean))];
    return {
      n: i + 1, bare: L.bare.has(i), head: F.headOf(i), ...(!i && L.kicker ? { kicker: L.kicker } : {}), parts: began.map((p) => ({ name: p.name, at: L.begun.get(p)?.frag ?? 0 })), chapters, holds: locked ? holdsOf(L.frags[i], chapters) : [],
      frags: locked ? [] : half ? L.frags[i].slice(0, from.frag) : L.frags[i], ...(locked ? { locked } : {}), ...(half ? { half } : {}),
    };
  });
  const report: Report = {
    sheets, total: L.pages.length, free, foot: F.foot, mark: doc.mark, firm: doc.firm, watermark: doc.watermark, accent: doc.firm?.colour,
    entries: lines.map(({ part, no, words, page }) => ({ part: part.name, no, words, page })), sections: lines.map(({ said, page }) => [said, page]),
    starts: new Map(doc.parts.map((p) => [p.name, (starts.get(p) ?? 0) + 1])), drawn: L.drawn, compact: !!doc.compact,
  };
  kept.set(whole, (kept.get(whole) ?? new Map<boolean, Report>()).set(open, report));
  return report;
}

/** A paper's page counts and its contents' lines, from the pages themselves. */
export const countsOf = (whole: Doc): PaperPages => { const r = reportOf(whole, false); return { total: r.total, free: r.free, sections: r.sections }; };

/** One part alone, with no page break in it: a table the layout carried over a page is one table again. */
export function partOf(doc: Doc, name: string): { frags: Frag[]; report: Report } | undefined {
  const part = doc.parts.find((p) => p.name === name);
  if (!part) return undefined;
  const report = reportOf({ ...doc, preview: undefined, header: '', parts: [part] }, true), out: Frag[] = [];
  let held = false;
  for (const f of report.sheets.flatMap((s) => s.frags)) {
    const last = out[out.length - 1];
    if (f.k === 'over' && f.again) { held = true; if (!f.unit) continue; }
    if (f.k === 'table' && last?.k === 'table' && last.table === f.table && last.g.join() === f.g.join()) { out[out.length - 1] = { ...last, rows: [...last.rows, ...f.rows] } as TableSlice; held = false; continue; }
    if (held && f.k === 'over') continue;
    held = false;
    out.push(f);
  }
  return { frags: out, report };
}

/** A picture's words, for a reader who cannot see it: its own title and figures, in the order the paper gives them. */
export function artText(f: Art): string {
  const b = f.block;
  if (b.kind === 'chart') { const c = b.chart; return [`${c.title}, ${c.unit}`, ...c.rows.map((r) => `${r.label}: ${r.ratio ? `${r.ratio}; ` : ''}${c.names[0]} ${r.texts[0]}${r.texts[1] ? `, ${c.names[1]} ${r.texts[1]}` : ''}${r.tight ? ` (${c.tightName})` : ''}`)].join('. '); }
  if (b.kind === 'glance' && b.glance.spoken) return b.glance.spoken;
  return f.marks.map((m) => m.t).join(' ');
}
