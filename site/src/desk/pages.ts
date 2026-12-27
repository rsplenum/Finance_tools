/**
 * The pages of the officer's notepad (REPORT37-W4, PR-23, PR-31): which page shows what, read from the tool's own document,
 * so a page on the screen and its page in the PDF say the same thing. Pure: no figure is worked out here.
 */
import { freeParts, once, partTitle, type Block, type Doc, type Part } from '../doc/doc';
import { CHAPTER_TITLES } from '../doc/headings';
import type { AssumedLine, PadPage, PadTab } from './contract';

const PAD_TABS: { id: PadTab; name: string }[] = [
  { id: 'notes', name: 'Case notes' }, { id: 'glance', name: 'At a glance' }, { id: 'assumed', name: 'Assumptions' }, { id: 'report', name: 'Report' },
];
/** The tabs a tool keeps, always in the notepad's own order. */
export const padTabs = (keep: readonly PadTab[]) => PAD_TABS.filter((t) => keep.includes(t.id));

/** The report's glance and its summary, the PDF's page 2, as one part: eight key figures, the cost beside the means of
 * finance, the particulars, the eight ratios, then the two charts. */
export function glancePart(doc: Doc): Part | undefined {
  const at = doc.parts.findIndex((p) => p.blocks.some((b) => b.kind === 'side') && p.blocks.some((b) => b.kind === 'figures') && !p.flow);
  if (at < 0) return undefined;
  const first = doc.parts[at].blocks, after = doc.parts[at + 1]?.joins ? doc.parts[at + 1].blocks : [];
  const all = [...first, ...after], find = (kind: Block['kind'], ok: (b: Block) => boolean = () => true) => all.find((b) => b.kind === kind && ok(b));
  const plain = <B extends Block>(b: B): B => { const own = { ...b }; delete own.again; return own; };
  // The Excel sheet holds the eight figures whole; the PDF gives the first four to its cover.
  const figures = [...first].reverse().find((b) => b.kind === 'figures'), side = find('side'), note = side && first[first.indexOf(side) + 1];
  const facts = find('facts', (b) => !b.again) ?? find('facts'), factsHead = facts && first[first.indexOf(facts) - 1];
  const tests = find('tests'), charts = find('glance') ?? first.find((b) => b.kind === 'chart');
  const blocks = [figures, side, note?.kind === 'text' ? note : undefined, factsHead?.kind === 'heading' ? factsHead : undefined, facts, tests, charts].filter((b): b is Block => !!b).map(plain);
  return { name: doc.parts[at].name, blocks };
}

/** The chapter on the basis of the projections, a line each: what is assumed, its value, what stands behind it, and the box
 * that changes it, which the tool names (`boxOf`). */
export function assumedLines(doc: Doc, boxOf: (what: string) => string | undefined): AssumedLine[] {
  const part = doc.parts.find((p) => p.blocks.some((b) => b.kind === 'title' && b.text.replace(/^\d+\.\s*/, '') === CHAPTER_TITLES.assume));
  const table = part?.blocks.find((b) => b.kind === 'table');
  if (table?.kind !== 'table') return [];
  const out: AssumedLine[] = [];
  for (const r of table.table.rows) {
    const [what = '', value = '', basis = ''] = r.cells.map((c) => c.text.trim());
    const last = out[out.length - 1];
    if (!what && last) { last.value += `\n${value}`; continue; }
    if (what) out.push({ what, value, basis, box: boxOf(what) });
  }
  return out;
}

/** The one-page summary, by the name each tool's paper gives it: the report's project, the CMA's limit. */
const GLANCE = new Set(['Project at a glance', 'CMA at a glance', 'DSCR at a glance']);
/** The front of the report: free to read, and always in reach on the chapter bar (UX-96.8). */
export const isFront = (x: PadPage) => x.kind !== 'part' || x.mark === 'Glance';
/** A chapter with no number, by a word or two on the bar, so that no chip is cut on a phone (Rahul, 27-12-2026, UX-99.5b); its page keeps the whole heading. */
const CHIPS: Record<string, string> = {
  'Borrower and loan particulars': 'Particulars', 'Limits sought and assessed': 'Limits', 'Operating statement and balance sheet': 'Statements',
  'Working capital, MPBF and fund flow': 'Working capital', 'Selected financial ratios': 'Ratios', 'Annex. Basis of computation and sources': 'Basis',
};
const chipOf = (title: string) => CHIPS[title] ?? (/^Documents to submit\b/.test(title) ? 'Documents' : undefined);
const markOf = (title: string) => GLANCE.has(title) ? 'Glance' : /^(\d+)\.\s/.exec(title)?.[1] ?? /^Annexure ([A-Z]+)\b/.exec(title)?.[1] ?? title;
const bareName = (title: string) => title.replace(/^\d+\.\s+/, '').replace(/^Annexure [A-Z]+\s*·\s*/, '');
/** What a chapter holds, for its page behind payment: its own headings and drawings by name, else the names of its tables' lines. Never a figure. */
function holdsOf(blocks: Block[]): string[] {
  const all = blocks.flatMap((b) => ('plain' in b && Array.isArray(b.plain) ? [b, ...b.plain] : [b])), names = (list: (string | undefined)[]) => [...new Set(list.map((x) => (x ?? '').trim()).filter((x) => x && !/\d{2,}|₹/.test(x)))];
  // A line that says two things ("The shed is late · Affects: ...") is named by its first.
  const titled = names(all.map((b) => (b.kind === 'heading' ? b.text : 'title' in b && b.kind !== 'contents' && typeof b.title === 'string' ? b.title : undefined)));
  if (titled.length > 1) return titled.slice(0, 6);
  const lines = names(all.flatMap((b) => (b.kind === 'table' ? [...b.table.rows.map((r) => (/^\d+\.?$/.test(r.cells[0]?.text ?? '') ? r.cells[1]?.text : r.cells[0]?.text)?.split(/\n| · /)[0])] : b.kind === 'pairs' ? b.pairs.map((x) => x[0]) : [])));
  const heads = names(all.flatMap((b) => (b.kind === 'table' ? b.table.columns.map((c) => c.label) : [])));
  return [...titled, ...[...lines, ...(lines.length ? [] : heads)].filter((x) => x.length < 60 && !titled.includes(x))].slice(0, 6);
}
/** Every page of the report as the download holds it, in order: the cover, the contents, the glance, each chapter, each annexure. */
export function reportPages(whole: Doc, open: boolean): PadPage[] {
  const doc = once(whole), free = freeParts(doc), out: PadPage[] = [];
  doc.parts.forEach((part, i) => {
    const cover = part.blocks.find((b) => b.kind === 'cover');
    if (cover) {
      const rest = part.blocks.filter((b) => b.kind !== 'cover' && b.kind !== 'contents');
      out.push({ id: 'cover', mark: 'Cover', title: 'Cover', name: 'Cover', kind: 'cover', part: { ...part, blocks: [cover, ...rest] }, open: true, holds: [] });
      out.push({ id: 'contents', mark: 'Contents', title: 'Contents', name: 'Contents', kind: 'contents', part: { name: 'Contents', blocks: [{ kind: 'contents', title: 'Contents' }] }, open: true, holds: [] });
      return;
    }
    // The glance is the page beside it on the screen, free whole there, so never a stub here (UX-96.2).
    const title = partTitle(part), chip = chipOf(title), shown = open || i < free || GLANCE.has(title);
    out.push({ id: part.name, mark: markOf(title), ...(chip ? { chip } : {}), title, name: bareName(title), kind: 'part', part: shown ? part : { name: part.name, blocks: [] }, open: shown,
      holds: shown ? [] : holdsOf(part.blocks) });
  });
  return out;
}
