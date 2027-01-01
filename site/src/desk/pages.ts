/**
 * The pages of the officer's notepad (REPORT37-W4, PR-23, PR-31): which page shows what, read from the tool's own document,
 * so a page on the screen and its page in the PDF say the same thing. Pure: no figure is worked out here.
 */
import { once, partTitle, type Block, type Doc, type Part } from '../doc/doc';
import type { Frag } from '../doc/frag';
import { reportOf, type Report } from '../doc/sheets';
import { CHAPTER_TITLES } from '../doc/headings';
import type { AssumedLine, PadMark, PadTab } from './contract';

const PAD_TABS: { id: PadTab; name: string }[] = [
  { id: 'notes', name: 'Case notes' }, { id: 'glance', name: 'At a glance' }, { id: 'assumed', name: 'Assumptions' }, { id: 'report', name: 'Report' },
];
/** The tabs a tool keeps, always in the notepad's own order. */
export const padTabs = (keep: readonly PadTab[]) => PAD_TABS.filter((t) => keep.includes(t.id));

/** The report's glance and its summary, the PDF's page 2, as one part: eight key figures, the cost beside the means of
 * finance, the particulars, the eight ratios, then the two charts. */
export function glancePart(doc: Doc): Part | undefined {
  const at = doc.parts.findIndex((p) => p.blocks.some((b) => b.kind === 'side') && p.blocks.some((b) => b.kind === 'figures') && !p.flow);
  // The eligibility's compares two loans in one table, with no figures and no `side`: its page is found by its name.
  if (at < 0) return doc.parts.find((p) => GLANCE.has(p.name));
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
const GLANCE = new Set(['Project at a glance', 'CMA at a glance', 'DSCR at a glance', 'Eligibility at a glance']);
/** A chapter with no number, by a word or two on the bar, so that no chip is cut on a phone (Rahul, 27-12-2026, UX-99.5b); its page keeps the whole heading. */
const CHIPS: Record<string, string> = {
  'Borrower and loan particulars': 'Particulars', 'Limits sought and assessed': 'Limits', 'Operating statement and balance sheet': 'Statements',
  'Working capital, MPBF and fund flow': 'Working capital', 'Selected financial ratios': 'Ratios', 'Annex. Basis of computation and sources': 'Basis',
  // The repayment schedule's four sections: "1 2 3 4" read as four pages of a ten-page paper (UX-128).
  '1. Terms and summary': 'Terms', '2. Year-wise schedule': 'Years', '3. Month-wise schedule': 'Months', '4. Basis of computation': 'Basis',
};
/** The estimate's pages by their opening words: its work and its annexes' numbers change with the case. */
const OPENING: [RegExp, string][] = [[/^Documents to submit\b/, 'Documents'], [/^Estimate of cost of\b/, 'Estimate'], [/^Annex \d+\. Detailed estimate/, 'Items'],
  [/^Annex \d+\. Stages of construction/, 'Stages'], [/^Annex \d+\. What the estimate assumes/, 'Basis'], [/^Annex \d+\. Plan of the rooms/, 'Plan']];
const chipOf = (title: string) => CHIPS[title] ?? OPENING.find(([at]) => at.test(title))?.[1];
const markOf = (title: string) => GLANCE.has(title) ? 'Glance' : /^(\d+)\.\s/.exec(title)?.[1] ?? /^Annexure ([A-Z]+)\b/.exec(title)?.[1] ?? title;
const bareName = (title: string) => title.replace(/^\d+\.\s+/, '').replace(/^Annexure [A-Z]+\s*·\s*/, '');
/** The download's pages, one for one, and the ways into them in order: the cover, the contents, the glance, each chapter, each annexure. */
export function reportPages(whole: Doc, open: boolean): { report: Report; marks: PadMark[] } {
  const report = reportOf(whole, open), marks: PadMark[] = [], openAt = (page: number) => !report.sheets[page - 1]?.locked;
  const holds = (f: Frag) => f.k === 'contents' || (f.k === 'cover' && !!f.c.contents), contents = report.sheets.find((s) => s.frags.some(holds))?.n;
  const listed = contents !== undefined && report.entries.length > 0 ? [{ id: 'contents', mark: 'Contents', title: 'Contents', name: 'Contents', front: true, page: contents, open: true }] : [];
  for (const part of once(whole).parts) {
    const page = report.starts.get(part.name) ?? 1;
    if (part.blocks.some((b) => b.kind === 'cover')) { marks.push({ id: part.name, mark: 'Cover', title: 'Cover', name: 'Cover', front: true, page, open: true }, ...listed); continue; }
    if (part.blocks.length > 0 && part.blocks.every((b) => b.kind === 'contents')) continue;
    const title = partTitle(part), chip = chipOf(title), mark = markOf(title);
    marks.push({ id: part.name, mark, ...(chip ? { chip } : {}), title, name: bareName(title), front: mark === 'Glance', page, open: openAt(page) });
  }
  return { report, marks };
}
/** The way in that a page belongs to: the one asked for, else the first that starts on it, else the one it carries on. */
export const markAt = (marks: PadMark[], page: number, asked?: string) => marks.find((m) => m.id === asked && m.page === page) ?? marks.find((m) => m.page === page) ?? [...marks].reverse().find((m) => m.page < page);
