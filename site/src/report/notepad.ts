/**
 * The pages of the officer's notepad (REPORT37-W4, PR-23, PR-31): which page shows what, read from the report's own document
 * (document.ts), so a page on the screen and its page in the PDF say the same thing. Pure: no figure is worked out here.
 */
import { freeParts, once, partTitle, type Block, type Doc, type Part } from '../doc/doc';
import { CHAPTER_TITLES } from '../doc/headings';

export type PadTab = 'notes' | 'glance' | 'assumed' | 'report';
export const PAD_TABS: { id: PadTab; name: string }[] = [
  { id: 'notes', name: 'Case notes' }, { id: 'glance', name: 'At a glance' }, { id: 'assumed', name: 'Assumptions' }, { id: 'report', name: 'Report' },
];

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
  const tests = find('tests'), charts = find('glance');
  const blocks = [figures, side, note?.kind === 'text' ? note : undefined, factsHead?.kind === 'heading' ? factsHead : undefined, facts, tests, charts].filter((b): b is Block => !!b).map(plain);
  return { name: doc.parts[at].name, blocks };
}

export interface AssumedLine { what: string; value: string; basis: string; box?: string }
/** The box that changes each line of the basis of the projections, by the line's own name (engine/data/report/library/close.json). */
const LINE_BOX: [RegExp, string][] = [
  [/^Commencement of sales/, 'fld-sellFrom'], [/^Installed capacity/, 'fld-product-0-units'], [/^Capacity utilisation/, 'fld-utilisation'], [/^Selling prices/, 'fld-product-0-price'],
  [/^Annual sales/, 'fld-sales'], [/^Variable costs/, 'fld-variablePct'], [/^Annual fixed costs/, 'fld-fixedMonth'], [/^Holding periods/, 'fld-days-stock'], [/^Interest rate/, 'fld-tl-rate'], [/^Fixed assets/, 'fld-cost-machinery'],
];
/** The chapter on the basis of the projections, a line each: what is assumed, its value, what stands behind it. */
export function assumedLines(doc: Doc): AssumedLine[] {
  const part = doc.parts.find((p) => p.blocks.some((b) => b.kind === 'title' && b.text.replace(/^\d+\.\s*/, '') === CHAPTER_TITLES.assume));
  const table = part?.blocks.find((b) => b.kind === 'table');
  if (table?.kind !== 'table') return [];
  const out: AssumedLine[] = [];
  for (const r of table.table.rows) {
    const [what = '', value = '', basis = ''] = r.cells.map((c) => c.text.trim());
    const last = out[out.length - 1];
    if (!what && last) { last.value += `\n${value}`; continue; }
    if (what) out.push({ what, value, basis, box: LINE_BOX.find(([re]) => re.test(what))?.[1] });
  }
  return out;
}

export interface PadPage {
  id: string;
  /** Its bookmark: a word for the front pages, the chapter's number or the annexure's letter after them. */
  mark: string;
  /** Its heading whole, as the contents and the page count name it. */
  title: string;
  name: string;
  kind: 'cover' | 'contents' | 'part';
  part: Part;
  /** Shown whole; behind payment a page says what it holds, and none of it is on the page to copy. */
  open: boolean;
  holds: string[];
}
const GLANCE = 'Project at a glance';
/** The front of the report: free to read, and always in reach on the chapter bar (UX-96.8). */
export const isFront = (x: PadPage) => x.kind !== 'part' || x.mark === 'Glance';
const markOf = (title: string) => title === GLANCE ? 'Glance' : /^(\d+)\.\s/.exec(title)?.[1] ?? /^Annexure ([A-Z]+)\b/.exec(title)?.[1] ?? title;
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
    const title = partTitle(part), shown = open || i < free || title === GLANCE;
    out.push({ id: part.name, mark: markOf(title), title, name: bareName(title), kind: 'part', part: shown ? part : { name: part.name, blocks: [] }, open: shown,
      holds: shown ? [] : holdsOf(part.blocks) });
  });
  return out;
}
