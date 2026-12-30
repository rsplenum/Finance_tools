/**
 * A Word file (.docx) for documents made in the browser (doc.ts), to edit: the PDF's layout page for page, on A4 in Arial
 * (the Helvetica of Word), with real Word tables split into the same column groups as the PDF's (pdf.ts `measure`), the
 * header and footer on every page with its number, and each part from a new page. Word letters are not limited to
 * Latin. A stored zip (zip.ts); no library. Pure: bytes in memory, no DOM.
 */
import { bound, once, ownPage, plainOf, wordsOnArt, shortOnTiles, signed, tierScale, type Block, type Chart, type Cover, type Doc, type Row, type Table, type Test, type TierDrawing } from './doc';
import { SETS_GAP, SIDE_GAP, WIDTH, breaksOf, measure, numbered, rowsIn, sectionPages, setMeasure, spread, testsSaid } from './layout';
import { CHART_REL, CHART_TYPE, CHART_URI, chartSize, chartXml, emu, officeAlt, tightLine } from './chart';
import { zip } from './zip';
import { coverPlan } from './cover-art';
import { coverWord } from './cover-word';
import { atTableFloor, textWidth } from './face';
import { glanceShapes, planShapes, type PlanFloor, type PlanShapes } from './plan-sheet';
import { glanceName } from './glance';
import { hexOf, logoBox, logoBytes, nameSize, type Firm } from './firm';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const DML = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const xml = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Points to twentieths of a point (twips); the page's text is as wide as the PDF's. */
const tw = (pt: number) => Math.round(pt * 20);
const TEXT_W = tw(WIDTH), MUTED = '6F8798', NAVY = '203C50', TEAL = MUTED, SIZE = 22; // half-points: 11 pt, as the PDF (PAPER3); PDF-REDESIGN's slate navy and steel
/** INK1, as the PDF: labels at 10 pt in steel, key figures at 14, titles at 18; one terracotta for what falls short (PDF-REDESIGN). */
const LABEL = 20, KEY = 28, SHORT = 'A86B50';

// ---- Runs and paragraphs ----

interface Run { serif?: boolean; bold?: boolean; plain?: boolean; size?: number; color?: string; spacing?: number }
/** A run of text; its properties in the schema's order (face, bold, colour, letter spacing, size). */
function run(text: string, r: Run = {}): string {
  const props = `${r.serif ? '<w:rFonts w:ascii="IBM Plex Serif" w:hAnsi="IBM Plex Serif" w:cs="IBM Plex Serif"/>' : ''}${r.bold ? '<w:b/>' : r.plain ? '<w:b w:val="0"/>' : ''}${r.color ? `<w:color w:val="${r.color}"/>` : ''}${r.spacing ? `<w:spacing w:val="${r.spacing}"/>` : ''}${r.size ? `<w:sz w:val="${r.size}"/><w:szCs w:val="${r.size}"/>` : ''}`;
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${words(text)}</w:r>`;
}
/**
 * A run's words. A financial year ("2027-28") never breaks at its hyphen in a narrow cell (PAPER-YEARS): Word's own
 * non-breaking hyphen stands there, drawn with the font's hyphen, so no letter changes face. A formula's multiplier
 * ("… ÷ sales × 100") stays with the word before it, as the PDF breaks it: no "100" alone on a line (UX-81.2).
 */
export const YEAR_HYPHEN = /(?<=\b\d{4})-(?=\d{2}\b)/;
function words(text: string): string {
  return text.replace(/ × (?=\d)/g, '\u00a0×\u00a0').split(YEAR_HYPHEN).map((t) => `<w:t xml:space="preserve">${xml(t)}</w:t>`).join('<w:noBreakHyphen/>');
}
interface Para { style?: string; keepNext?: boolean; pageBreak?: boolean; before?: number; after?: number; hanging?: number; right?: boolean; gap?: number; under?: boolean; mark?: number }
/** A paragraph; its properties in the schema's order (style, keep with next, page break, border, spacing, indent, alignment, its mark's size). */
function para(runs: string, p: Para = {}): string {
  const props = (p.style ? `<w:pStyle w:val="${p.style}"/>` : '') + (p.keepNext ? '<w:keepNext/>' : '') + (p.pageBreak ? '<w:pageBreakBefore/>' : '')
    + (p.under ? '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="3" w:color="203C50"/></w:pBdr>' : '')
    + (p.before !== undefined || p.after !== undefined ? `<w:spacing${p.before !== undefined ? ` w:before="${p.before}"` : ''}${p.after !== undefined ? ` w:after="${p.after}"` : ''}/>` : '')
    + (p.hanging || p.gap ? `<w:ind${p.hanging ? ` w:left="${p.hanging}" w:hanging="${p.hanging}"` : ''}${p.gap ? ` w:right="${p.gap}"` : ''}/>` : '') + (p.right ? '<w:jc w:val="right"/>' : '')
    + (p.mark ? `<w:rPr><w:sz w:val="${p.mark}"/><w:szCs w:val="${p.mark}"/></w:rPr>` : '');
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ''}${runs}</w:p>`;
}
/** An empty paragraph only `after` twips tall (its mark in a 4-point font): space between blocks. */
const spacer = (after: number, keep = false) => `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="${after}" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="8"/><w:szCs w:val="8"/></w:rPr></w:pPr></w:p>`;
const bullet = (text: string, r: Run = {}) => para(`${run('•', r)}<w:r>${r.size ? `<w:rPr><w:sz w:val="${r.size}"/></w:rPr>` : ''}<w:tab/></w:r>${run(text, r)}`, { hanging: 220, after: 30 });

// ---- Tables ----

interface CellOpt { width: number; span?: number; fill?: string; top?: string; bottom?: string; margin?: number; open?: boolean }
const border = (side: 'top' | 'bottom', spec?: string) => (spec ? `<w:${side} w:val="single" ${spec}/>` : '');
/** A cell: its width, span, borders and shading in the schema's order; at least one paragraph inside. */
function cell(content: string, c: CellOpt): string {
  const borders = c.top || c.bottom ? `<w:tcBorders>${border('top', c.top)}${border('bottom', c.bottom)}</w:tcBorders>` : '';
  return `<w:tc><w:tcPr><w:tcW w:w="${c.width}" w:type="dxa"/>${c.span && c.span > 1 ? `<w:gridSpan w:val="${c.span}"/>` : ''}${borders}`
    + `${c.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${c.fill}"/>` : ''}${c.open ? '<w:tcMar><w:left w:w="0" w:type="dxa"/></w:tcMar>' : ''}</w:tcPr>${content || para('')}</w:tc>`;
}
/** A table without borders of its own: fixed columns, a little padding either side. */
function table(widths: number[], rows: string[], pad = 100): string {
  return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, x) => a + x, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/>`
    + `<w:tblCellMar><w:left w:w="${pad}" w:type="dxa"/><w:right w:w="${pad}" w:type="dxa"/></w:tblCellMar></w:tblPr>`
    + `<w:tblGrid>${widths.map((x) => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
}
const row = (cells: string, opts: { header?: boolean } = {}) => `<w:tr><w:trPr><w:cantSplit/>${opts.header ? '<w:tblHeader/>' : ''}</w:trPr>${cells}</w:tr>`;

/** The space kept between a label and its value where a table has no padding: a long label wraps, never runs into the value. */
const LABEL_GAP = 160;
/** INK1: a dark hairline under each head, a light one above each total, nothing else. */
const LIGHT = 'w:sz="4" w:space="0" w:color="C5D0D8"', UNDER = 'w:sz="4" w:space="0" w:color="203C50"';

/** A column group's widths in twips: the PDF's, with room for Word's cell margins and its wider face, so a head never breaks mid-word (PAPER3). */
function widthsOf(m: ReturnType<typeof measure>, g: number[], width = WIDTH): number[] {
  const spare = width - m.keyW - g.reduce((a, j) => a + m.colW[j], 0), extra = Math.max(0, Math.min(14, spare / (g.length + 1)));
  return [tw(m.keyW + extra), ...g.map((j) => tw(m.colW[j] + extra))];
}
/**
 * One set of a schedule in two (D-DOC-41), in twips: each column its widest line, a year's bold total among them, and its
 * share of the room left in proportion. A computer without IBM Plex sets a line in a wider face; the PDF's own widths left
 * the balance no slack, and "86,58,663" broke before its last figure (PR-37).
 */
function setWidths(t: Table, size: number, width: number): number[] {
  const line = (x: string, strong: boolean) => atTableFloor(() => textWidth(x, strong ? 'B' : 'R', size));
  const need = t.columns.map((c, k) => Math.max(line(c.label, true), ...t.rows.map((r) => line(r.cells[k]?.text ?? '', !!r.kind))));
  const all = need.reduce((a, x) => a + x, 0), room = tw(width) - 2 * SET_PAD * need.length;
  return need.map((x) => 2 * SET_PAD + Math.floor((x * room) / all));
}

/** The air kept between a head's widest word, bold, and its cell's margins, in points: Word and LibreOffice set a word a
 *  shade wider than the PDF's measure, and break it inside when half a point is all it has. */
const HEAD_AIR = 1.5;
/**
 * PAPER-HEADS: no head breaks inside a word ("Instalment" / "s", "(audited" / ")"). A column is sized by the PDF's
 * measure, which reads its head in the regular weight; the head is bold, and Word takes a cell's margins out of the
 * column. Where a head's widest word does not fit, a figure's head (set to the right) first gives up its left margin
 * (`open`); what is still short comes from the table's spare width, then from the names' column, which wraps.
 */
function headRoom(t: Table, g: number[], ws: number[], pad: number, size: number, most: number): { widths: number[]; open: boolean[] } {
  // Word may break after a space or a hyphen, never at the non-breaking hyphen of a financial year (`words`).
  const word = (x: string) => atTableFloor(() => Math.max(0, ...x.split(/\s+/).flatMap((w) => w.split(YEAR_HYPHEN).join('\u2011').split(/(?<=-)/)).map((w) => textWidth(w.replace(/\u2011/g, '-'), 'B', size))));
  const cols = [t.columns[0], ...g.map((j) => t.columns[j + 1])];
  const need = cols.map((c) => tw(Math.max(word(c.label), word(c.sub ?? '')) + HEAD_AIR));
  const open = cols.map((c, k) => k > 0 && !c.wrap && ws[k] - 2 * pad < need[k]);
  const short = cols.map((_, k) => Math.max(0, need[k] - (ws[k] - (open[k] ? pad : 2 * pad))));
  if (!short.some(Boolean)) return { widths: ws, open };
  const all = ws.reduce((a, x) => a + x, 0), widths = ws.map((x, k) => x + short[k]), over = Math.max(0, widths.reduce((a, x) => a + x, 0) - Math.max(most, all));
  widths[0] -= Math.min(over, Math.max(0, widths[0] - need[0] - 2 * pad));
  return { widths, open };
}

/**
 * UX-81.1: a sentence in a table's last column (how a facility is repaid) takes all the width the figures leave, so the
 * table has no spare and the PDF's measure leaves Word's cell margins no room: a name that fitted to the point broke
 * ("Proposed term / loan") and a head broke at its space ("Rate / p.a."). The names and the heads take what they lack
 * from the sentence, which wraps anyway: the names their margins at most, the sentence never under three-quarters of
 * its width. Only where that one column of words holds half the table: a table of several columns of words is set by
 * its shares (the ways to repay), and one whose words stand in the middle (a bill of quantities) grew a page by it.
 */
function wordsYield(t: Table, g: number[], ws: number[], pad: number, size: number, open: boolean[]): number[] {
  const cols = [t.columns[0], ...g.map((j) => t.columns[j + 1])];
  const from = cols.length - 1, all = ws.reduce((x, y) => x + y, 0);
  if (from < 2 || !cols[from].wrap || cols.slice(1, from).some((c) => c.wrap) || 2 * ws[from] < all) return ws;
  const line = (x: string, bold: boolean) => atTableFloor(() => textWidth(x, bold ? 'B' : 'R', size));
  const names = Math.max(0, ...t.rows.filter((r) => r.kind !== 'head').map((r) => line(r.cells[0]?.text ?? '', !!r.kind)));
  const short = cols.map((c, k) => (k === from ? 0
    : k ? Math.max(0, tw(line(c.label, true) + HEAD_AIR) + (open[k] ? pad : 2 * pad) - ws[k])
      : Math.min(2 * pad + tw(HEAD_AIR), Math.max(0, tw(Math.max(names, line(c.label, true)) + HEAD_AIR) + 2 * pad - ws[0]))));
  const lack = short.reduce((x, y) => x + y, 0), give = Math.min(lack, Math.floor(ws[from] / 4));
  if (!give) return ws;
  return ws.map((x, k) => (k === from ? x - give : x + Math.floor((short[k] * give) / lack)));
}

/** A table's cells for one column group: the head's, a row's, and a row of blanks, at these widths. */
function cellsOf(t: Table, g: number[], widths: number[], size: number, open: boolean[] = []) {
  const all = widths.reduce((a, x) => a + x, 0);
  // An empty cell's paragraph keeps the row's size: left at the page's own, it stood the row a third taller (PR-37).
  const text = (s: string, r: Run = {}, right = false) => para(s ? run(s, { size, ...r }) : '', { right, after: 0, ...(s ? {} : { mark: size }) });
  // The heads in white on a navy band, every other row on a pale wash, as the PDF sets them (the reference sheet).
  const head = cell(text(t.columns[0].label, { color: 'FFFFFF', bold: true }), { width: widths[0], fill: '203C50' })
    + g.map((j, k) => {
      const c = t.columns[j + 1];
      return cell(text(c.label, { color: 'FFFFFF', bold: true }, !c.wrap) + (c.sub ? text(c.sub, { color: 'FFFFFF', bold: true }, !c.wrap) : ''), { width: widths[k + 1], fill: '203C50', open: open[k + 1] });
    }).join('');
  let shaded = 0;
  const body = (r: Row) => {
    if (r.kind === 'head') return cell(text(r.cells[0]?.text ?? '', { bold: true }), { width: all, span: g.length + 1, bottom: UNDER });
    const strong = !!r.kind, wash = shaded++ % 2 === 1 ? { fill: 'F4F4F0' } : {};
    const edge = (num: boolean) => ({ ...wash, ...(r.kind && num ? { top: LIGHT } : {}) });
    return cell(text(r.cells[0]?.text ?? '', { bold: strong }), { width: widths[0], ...edge(false) })
      + g.map((j, k) => cell(text(r.cells[j + 1]?.text ?? '', { bold: strong }, !t.columns[j + 1].wrap), { width: widths[k + 1], ...edge(true) })).join('');
  };
  return { head, body, blank: widths.map((x) => cell(text(''), { width: x })).join('') };
}

/** A table of figures, split into the PDF's column groups, the first column repeated; its header repeats on each page. */
/** The rows a table may hold and still stay whole in the Word copy (`figuresTable`). */
const WHOLE_ROWS = 8;
/** Keep with next on every paragraph of a row, in the schema's order (after its style): Word holds the row with the one under it. */
const held = (xml: string) => xml.replace(/<w:p>(?:<w:pPr>(<w:pStyle [^>]*\/>)?(?:<w:keepNext\/>)?)?/g,
  (m, style: string | undefined) => (m.startsWith('<w:p><w:pPr>') ? `<w:p><w:pPr>${style ?? ''}<w:keepNext/>` : '<w:p><w:pPr><w:keepNext/></w:pPr>'));
/** A longer table opens with its head and this many rows, and closes with `TAIL_ROWS` together (UX-80.4). */
const HEAD_ROWS = 5, TAIL_ROWS = 3;
/** The rows a table may hold and still go over the page whole with the few closing lines under it (`closed`). */
const CLOSE_ROWS = 16;
/**
 * The table over a part's closing lines, tied to them (UX-80.3): a short one whole, a longer one by its last rows. When the
 * close falls over the page it takes the table with it, as the PDF's short last page takes lines from the page before,
 * so no declaration and no three-line list stands on a sheet of its own.
 */
function closed(xml: string, t: Table): string {
  if (t.rows.length <= CLOSE_ROWS || t.sum) return held(xml);
  const at = xml.lastIndexOf('<w:tr>');
  return at < 0 ? xml : xml.slice(0, at) + held(xml.slice(at));
}
/**
 * A table of figures. A short one stays on one page, as the PDF keeps it (D-DOC-41): each row keeps with the one under
 * it, so Word never carries one row of four over the page under a head of its own (VOICE2-REPORT). A longer one opens
 * with its head and five rows and closes with three (UX-80.4, Rahul 24-12-2026): no annexure starts with two rows at a
 * page's foot, and none ends with one row over the page. In the two-column schedule (`set`) only the opening holds:
 * its pieces fill both columns, and a piece kept whole would leave the first column short.
 */
function figuresTable(t: Table, width = WIDTH, m = measure(t, width, false, CELL_AIR), set?: Table): string {
  const size = Math.round(m.size * 2), out: string[] = [];
  m.groups.forEach((g, gi) => {
    // As wide as the page (PR-35), as the PDF sets it.
    // A table that fills its width has no air to spare: its cells' margins come inside the PDF's gutter, so no figure wraps.
    const tight = (width - m.keyW - g.reduce((a, j) => a + m.colW[j], 0)) / (g.length + 1) < 2, pad = set ? SET_PAD : tight ? TIGHT : 100;
    const roomy = set ? { widths: setWidths(set, m.size, width), open: [] } : headRoom(t, g, widthsOf(m, g, width), pad, m.size, tw(width)), open = roomy.open;
    const widths = set ? roomy.widths : wordsYield(t, g, roomy.widths, pad, m.size, open), c = cellsOf(t, g, widths, size, open);
    if (gi) out.push(spacer(160));
    // As the PDF: a row with a figure only under other columns is not printed under these (`rowsIn`).
    const body = rowsIn(t, g, m.groups.length), n = body.length + 1, whole = !set && body.length <= WHOLE_ROWS;
    const keeps = (i: number) => i < n - 1 && (whole || i < HEAD_ROWS || (!set && i >= n - TAIL_ROWS));
    const rows = [row(c.head, { header: true }), ...body.map((r) => row(c.body(r)))];
    out.push(table(widths, rows.map((r, i) => (keeps(i) ? held(r) : r)), pad));
  });
  return out.join('');
}

/** How much wider a line may stand on a computer without IBM Plex, in the face Word sets in its place. */
const WIDER = 1.08;
/** A cell's side margins, in twips, where a table has no width to spare, and in a schedule of two sets. */
const TIGHT = 60, SET_PAD = 40;
/** What a name's cell needs over its text, in points: its two margins, and the shade wider Word sets a line than the PDF does. */
const CELL_AIR = 9;

/** How wide the first of a table's column groups prints, in twips: where its unit ends. */
const tableWidth = (t: Table, width = WIDTH) => { const m = measure(t, width, false, CELL_AIR); return widthsOf(m, m.groups[0] ?? [], width).reduce((a, x) => a + x, 0); };

/** Where a section ends in the body (docxOf writes its properties there): the text runs in one column, or in two like a newspaper's. */
const COLS = (n: 1 | 2) => `<!--cols:${n}-->`;

/**
 * Two columns side by side (D-DOC-41), as the PDF sets them. With `level`, a heading and a table each side, the two
 * tables are one Word table: a line is as tall on both sides, so the totals stand on one line whatever wraps. Else a
 * table of two cells, each side's blocks in its own.
 */
function sideBySide(b: Extract<Block, { kind: 'side' }>, entries: [string, number][], charts: Chart[], navy: string): string {
  const w = (WIDTH - SIDE_GAP) / 2, half = tw(w), gap = TEXT_W - 2 * half, sides = [b.plain.slice(0, b.split), b.plain.slice(b.split)];
  const shape = sides.map((s) => ({ head: s[0]?.kind === 'heading' ? s[0] : undefined, table: s[s.length - 1]?.kind === 'table' ? s[s.length - 1] as Extract<Block, { kind: 'table' }> : undefined, n: s.length }));
  const tables = shape.map((s) => (s.table ? signed(s.table.table) : undefined)), ms = tables.map((t) => (t ? measure(t, w, true) : undefined)); // the names take what the amounts leave
  if (b.level && shape.every((s, i) => s.table && s.n === (s.head ? 2 : 1) && ms[i]!.groups.length === 1)) {
    const cs = tables.map((t, i) => {
      const m = ms[i]!, g = m.groups[0], ws = widthsOf(m, g, w);
      // Each side as wide as its half: the amounts keep their widest line, and what they leave goes to the names.
      g.forEach((j, k) => { ws[k + 1] = Math.min(ws[k + 1], 2 * TIGHT + tw(WIDER * Math.max(textWidth(t!.columns[j + 1].label, 'B', m.size), ...t!.rows.map((r) => textWidth(r.cells[j + 1]?.text ?? '', 'B', m.size))))); });
      ws[0] += half - ws.reduce((a, x) => a + x, 0);
      const roomy = headRoom(t!, g, ws, TIGHT, m.size, half);
      roomy.widths.forEach((x, k) => { ws[k] = x; });
      const totals = t!.rows.length - [...t!.rows].reverse().findIndex((r) => r.kind !== 'total');
      return { ws, c: cellsOf(t!, g, ws, Math.round(m.size * 2), roomy.open), body: t!.rows.slice(0, totals), totals: t!.rows.slice(totals) };
    });
    const between = cell(para('', { after: 0 }), { width: gap });
    const line = (k: (s: typeof cs[number]) => Row | undefined) => row(cs.map((s) => { const r = k(s); return r ? s.c.body(r) : s.c.blank; }).join(between));
    const heads = shape.some((s) => s.head) ? [row(shape.map((s, i) => cell(para(run(s.head?.text ?? ''), { style: 'Heading2', after: 80 }), { width: half, span: cs[i].ws.length })).join(between))] : [];
    const bodyRows = Math.max(...cs.map((s) => s.body.length)), totalRows = Math.max(...cs.map((s) => s.totals.length));
    return spacer(80, true) + table([...cs[0].ws, gap, ...cs[1].ws], [...heads, row(cs.map((s) => s.c.head).join(between)),
      ...Array.from({ length: bodyRows }, (_, i) => line((s) => s.body[i])), ...Array.from({ length: totalRows }, (_, i) => line((s) => s.totals[i]))], TIGHT) + spacer(120);
  }
  const inCell = (blocks: Block[]) => blocks.map((k) => block(k, false, entries, charts, navy, w)).join('') || para('');
  return table([half, gap, half], [row(cell(inCell(sides[0]), { width: half }) + cell(para(''), { width: gap }) + cell(inCell(sides[1]), { width: half }))], 0) + spacer(80);
}

// ---- Blocks ----

/**
 * The report's key ratios as the PDF sets them (PR-33): four to a line under light rules, each its name, its figure with
 * the benchmark beside it and the year it is read in; one that falls short is ruled and set in the red, and says so.
 */
function ratioGrid(b: Extract<Block, { kind: 'tests' }>): string {
  const per = 4, w = Math.floor(TEXT_W / per), key = testsSaid(b), small = 17;
  const lines = Array.from({ length: Math.ceil(b.items.length / per) }, (_, i) => b.items.slice(i * per, i * per + per));
  const one = (t: Test, first: boolean) => {
    const says = !t.ok && shortOnTiles(b);
    return cell(para(run(t.label, { bold: true, size: LABEL }), { before: 60, after: 0, keepNext: true })
      + para(run(t.value, { bold: true, size: 26, ...(t.ok ? {} : { color: SHORT }) }) + run(`  ${bound(t.target)}`, { size: LABEL, color: t.ok ? MUTED : SHORT }), { after: 0, keepNext: true })
      + para((says ? run(t.word, { bold: true, size: small, color: SHORT }) : '') + run(`${says && t.sub ? ', ' : ''}${t.sub ?? ''}`, { size: small, color: MUTED }), { after: 80 }),
    { width: w, top: t.ok ? (first ? UNDER : LIGHT) : `w:sz="12" w:space="0" w:color="${SHORT}"`, bottom: LIGHT });
  };
  return para(run(b.title) + (key ? run(`   ${key}`, { size: LABEL, color: MUTED, plain: true }) : ''), { style: 'Heading2' })
    + table(Array.from({ length: per }, () => w), lines.map((line, r) => row(line.map((t) => one(t, !r)).join('') + Array.from({ length: per - line.length }, () => cell(para(''), { width: w })).join(''))), 0)
    + (b.said ? para(run(b.said, { size: small, color: MUTED }), { before: 80, after: 120 }) : spacer(120));
}

/** The cover. With key figures or particulars (Rahul, 22-12-2026), a page of its own set in type, as the PDF's; without them
 * (PAPER3), the kind of document, the name large, what it is for, its facts and any mark open page 1 and the paper runs on.
 * `navy` is the accent, the firm's colour when its look is on. */
function cover(c: Cover, navy = NAVY, entries: [string, number][] = []): string {
  const key = tw(110);
  // PR-31: the drawing the owner picked, the PDF's page from the same plan (cover-word.ts).
  if (c.art) return coverWord(coverPlan(c.art.trade, c.art.style, wordsOnArt(c)), navy, `The cover: ${c.kicker}, ${c.title}`, 9000);
  // PAPER3: without a drawing, the cover opens page 1 and the paper runs on under it, as the PDF prints it.
  // Rahul, 22-12-2026: with key figures or particulars, a page of its own set in type alone, as the PDF's.
  if (c.figures?.length || c.meta?.length) {
    const meta = c.meta ?? [], third = Math.floor(TEXT_W / 3), rows: [string, string][][] = [];
    for (let i = 0; i < meta.length; i += 3) rows.push(meta.slice(i, i + 3));
    // UX-80.5: three columns of a third each, unless a value needs more to stay on one line ("No. FS-2026-…, version 1"
    // left its "1" alone on a second line): then that column takes what the others can spare, the last first. An eighth
    // of air over the measure, since Word may set the line in another face than ours.
    const needs = [0, 1, 2].map((i) => Math.max(0, ...rows.map((r) => tw(textWidth(r[i]?.[1] ?? '', 'R', SIZE / 2) * 1.125) + (i < 2 ? LABEL_GAP : 0))));
    const thirds = spread(needs, [third, third, TEXT_W - 2 * third]);
    // The contents at the cover's foot (D-DOC-41), quiet, in two columns: the chapters, and the annexures beside them. Each
    // page number is a field on its part's bookmark, showing the PDF's page until Word works out its own.
    const listed = c.contents && entries.length > 0, cw = Math.floor((TEXT_W - tw(SIDE_GAP)) / 2), first = entries.findIndex(([e]) => /^Annexure /.test(e)), cut = first > 0 ? first : Math.ceil(entries.length / 2);
    const fld = (type: string) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
    const entry = ([e, page]: [string, number], j: number) => { const [no, name] = numbered(e); return `<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="440"/><w:tab w:val="right" w:pos="${cw}"/></w:tabs><w:spacing w:before="0" w:after="50"/><w:ind w:left="440" w:hanging="440"/></w:pPr>`
      + `${run(no, { size: LABEL, color: MUTED })}${tab(LABEL)}${run(name, { size: LABEL })}${tab(LABEL)}${fld('begin')}<w:r><w:instrText xml:space="preserve"> PAGEREF sec${j + 1} \\h </w:instrText></w:r>${fld('separate')}${run(String(page), { size: LABEL, color: MUTED })}${fld('end')}</w:p>`; };
    const column = (label: string, from: number, to: number) => cell(para(run(label.toUpperCase(), { size: 14, bold: true, color: MUTED }), { after: 80 }) + entries.slice(from, to).map((e, k) => entry(e, from + k)).join(''), { width: cw, top: LIGHT });
    return spacer(listed ? 700 : 1500) + para(run(c.kicker.toUpperCase(), { size: 16, bold: true, color: MUTED }), { after: 200 })
      + para(run(c.title, { serif: true, size: 64, color: navy }), { after: 80 })
      + (c.sub ? para(run(c.sub, { serif: true, size: 26, color: MUTED }), { after: 240 }) : '')
      + c.lines.map((l) => para(run(l, { serif: true, size: 24 }), { after: 60 })).join('') + spacer(240)
      + (c.figures?.length ? block({ kind: 'figures', items: c.figures.slice(0, 3) }, false, [], []) : '')
      + (c.notes ?? []).map((n) => para(run(n, { size: LABEL, color: MUTED }), { after: 40 })).join('')
      + (c.mark ? spacer(160) + block({ kind: 'box', title: c.mark.title, items: [c.mark.text] }, false, [], []) : '')
      + (c.facts.length ? table([key, TEXT_W - key], c.facts.map(([k, v]) => row(cell(para(run(k, { color: MUTED }), { after: 40, gap: LABEL_GAP }), { width: key })
        + cell(para(run(v), { after: 40 }), { width: TEXT_W - key }))), 0) : '')
      + (listed ? spacer(700) + table([cw, TEXT_W - 2 * cw, cw], [row(column(c.contents!, 0, cut) + cell(para(''), { width: TEXT_W - 2 * cw }) + column(first > 0 ? 'Annexures' : '', cut, entries.length))], 0) + spacer(360) : spacer(1200))
      + (rows.length ? table(thirds, rows.map((r) => row([0, 1, 2].map((i) => cell(
        para(run((r[i]?.[0] ?? '').toUpperCase(), { size: 14, bold: true, color: MUTED }), { after: 40 }) + para(run(r[i]?.[1] ?? ''), { after: 160, gap: i < 2 ? LABEL_GAP : 0 }),
        { width: thirds[i] })).join(''))), 0) : '')
      + '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>';
  }
  return para(run(c.kicker.toUpperCase(), { size: 16, bold: true, color: MUTED }), { after: 80 }) + para(run(c.title, { serif: true, bold: true, size: 56 }), { after: 60 })
    + (c.sub ? para(run(c.sub, { color: MUTED }), { after: 160 }) : '') + c.lines.map((l) => para(run(l), { after: 60 })).join('') + spacer(160)
    + table([key, TEXT_W - key], c.facts.map(([k, v]) => row(cell(para(run(k, { color: MUTED }), { after: 40, gap: LABEL_GAP }), { width: key })
      + cell(para(run(v), { after: 40 }), { width: TEXT_W - key }))), 0)
    + (c.mark ? spacer(160) + block({ kind: 'box', title: c.mark.title, items: [c.mark.text] }, false, [], []) : '') + spacer(240);
}

/** A section's words, its number in teal (PAPER3: teal only for section numbers), the point kept for Word's readers. */
const numberedRuns = (t: string) => { const m = /^(\d+\.|[A-Z]\.\d*|[A-Z]\.?) (.*)$/.exec(t); return m ? run(`${m[1]} `, { serif: true, bold: true, color: TEAL }) + run(m[2]) : run(t); };

/** The contents as a Word field over the Heading 1 paragraphs, showing the PDF's pages until Word updates it (F9). */
function contents(title: string, entries: [string, number][]): string {
  const f = (type: string) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const lines = entries.map(([t, page], i) => para((i ? '' : f('begin') + '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-1" \\h \\z \\u </w:instrText></w:r>' + f('separate'))
    + numberedRuns(t) + '<w:r><w:tab/></w:r>' + run(String(page), { color: MUTED }), { style: 'TOC1' }));
  return para(run(title), { style: 'TOCHeading' }) + lines.join('') + `<w:p>${f('end')}</w:p>`;
}

/** A chart, inline across the text's width and kept with the line under it that names the amber year; `k` counts the charts from 0. */
function chart(c: Chart, k: number, width = WIDTH): string {
  // A chart of many rows is drawn shorter than the PDF's, so that it stays on the page with its heading (Word scales the bars);
  // beside a table (D-DOC-41) it is as tall as the PDF draws it there, a line a year.
  const size = chartSize(c, width), w = size.w, h = width < WIDTH ? Math.min(size.h, 96 + c.rows.length * 17) : Math.min(size.h, c.kind === 'level' ? 480 : 430), alt = officeAlt(c);
  const tight = tightLine(c);
  return spacer(80, true) + `<w:p><w:pPr><w:keepNext/><w:spacing w:after="40"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">`
    + `<wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${k + 1}" name="Chart ${k + 1}" descr="${xml(alt)}"/>`
    + `<wp:cNvGraphicFramePr/><a:graphic xmlns:a="${DML}"><a:graphicData uri="${CHART_URI}"><c:chart xmlns:c="${CHART_URI}" r:id="rIdChart${k + 1}"/></a:graphicData></a:graphic>`
    + '</wp:inline></w:drawing></w:r></w:p>' + (tight ? para(run(tight, { size: LABEL, color: MUTED }), { after: 120 }) : spacer(120));
}

const WPG = 'http://schemas.microsoft.com/office/word/2010/wordprocessingGroup', WPS = 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape';
/** A floor of the plan (PLAN1) inline as one group of shapes, drawn as the PDF draws it: each mark a shape in the paper's
 * greys, each label a text box without edge; at the PDF's scale, so the scale bar under it holds. */
const planFloor = (f: PlanFloor, id: number) => shapeGroup(planShapes(f), id, `Plan ${id - 999}`, f.label);
/** Shapes and labels as one drawing in the line of the text, named and read aloud as `label`: a floor, or At a glance's charts. */
function shapeGroup(g: PlanShapes, id: number, name: string, label: string): string {
  const xfrm = (x: number, y: number, w: number, h: number) => `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm>`;
  let k = 1;
  const shapes = g.shapes.map((s) => `<wps:wsp><wps:cNvPr id="${++k}" name="${s.name}"/><wps:cNvSpPr/><wps:spPr>${s.spPr}</wps:spPr><wps:bodyPr/></wps:wsp>`).join('');
  const texts = g.texts.map((x) => `<wps:wsp><wps:cNvPr id="${++k}" name="${x.name}"/><wps:cNvSpPr txBox="1"/><wps:spPr>${xfrm(x.x, x.y, x.w, x.h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr>`
    + `<wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.round(x.size * 24)}" w:lineRule="exact"/><w:jc w:val="${x.align === 'ctr' ? 'center' : x.align === 'r' ? 'right' : 'left'}"/></w:pPr>`
    + `<w:r><w:rPr>${x.bold ? '<w:b/>' : ''}<w:color w:val="${x.color}"/><w:sz w:val="${Math.round(x.size * 2)}"/><w:szCs w:val="${Math.round(x.size * 2)}"/></w:rPr>${words(x.text)}</w:r></w:p></w:txbxContent></wps:txbx>`
    + '<wps:bodyPr rot="0" vert="horz" wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" anchorCtr="0"><a:noAutofit/></wps:bodyPr></wps:wsp>').join('');
  return `<w:p><w:pPr><w:keepNext/><w:spacing w:before="60" w:after="120"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">`
    + `<wp:extent cx="${g.w}" cy="${g.h}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="${name}" descr="${xml(label)}"/><wp:cNvGraphicFramePr/>`
    + `<a:graphic xmlns:a="${DML}"><a:graphicData uri="${WPG}"><wpg:wgp xmlns:wpg="${WPG}" xmlns:wps="${WPS}"><wpg:cNvGrpSpPr/><wpg:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${g.w}" cy="${g.h}"/><a:chOff x="0" y="0"/><a:chExt cx="${g.w}" cy="${g.h}"/></a:xfrm></wpg:grpSpPr>`
    + shapes + texts + '</wpg:wgp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}

/**
 * The tiers drawn to scale in Word (UX-19.7), as the PDF draws them: a table whose columns are as wide as each tier's
 * instalments (a thin empty column between) and whose rows are the bands between the EMIs and surpluses, each exactly as
 * tall as its share of the tallest; a set tier's cells filled navy, a worked one's outlined, the surplus a dashed amber
 * edge. The EMIs head the columns, the tiers and their instalments sit under the base line, and the key follows.
 */
function tierTable(d: TierDrawing): string {
  const H = 2000, GAP = 50, MIN = tw(46), n = d.rows.length, sc = tierScale(d), at = (v: number) => Math.round(sc.height(v) * H);
  const room = TEXT_W - GAP * (n - 1), raw = d.rows.map((r, i) => sc.blocks[i].width * room), small = raw.map((w) => w < MIN);
  const left = room - MIN * small.filter(Boolean).length, rest = raw.reduce((a, w, i) => a + (small[i] ? 0 : w), 0) || 1;
  const widths = raw.map((w, i) => Math.round(small[i] ? MIN : (w * left) / rest));
  const cols = widths.flatMap((w, i) => (i ? [GAP, w] : [w]));
  const emi = d.rows.map((r) => at(r.emi)), sur = d.rows.map((r) => (r.surplus === undefined ? undefined : at(r.surplus)));
  const levels = [...new Set([H, ...emi, ...sur.filter((x): x is number => x !== undefined), 0])].sort((a, b) => b - a);
  const tiny = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>';
  const centred = (runs: string) => `<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>${runs}</w:p>`;
  const side = (s: string, spec: string) => `<w:${s} ${spec}/>`;
  const tc = (width: number, content: string, edges: { top?: string; left?: string; bottom?: string; right?: string }, fill?: string) => {
    const b = (['top', 'left', 'bottom', 'right'] as const).filter((k) => edges[k]).map((k) => side(k, edges[k] as string)).join('');
    return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${b ? `<w:tcBorders>${b}</w:tcBorders>` : ''}${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}<w:vAlign w:val="bottom"/></w:tcPr>${content}</w:tc>`;
  };
  const tr = (cells: string, h?: number) => `<w:tr><w:trPr><w:cantSplit/>${h ? `<w:trHeight w:val="${h}" w:hRule="exact"/>` : ''}</w:trPr>${cells}</w:tr>`;
  const line = `w:val="single" w:sz="12" w:space="0" w:color="${NAVY}"`, base = `w:val="single" w:sz="8" w:space="0" w:color="${NAVY}"`;
  const dash = 'w:val="dashed" w:sz="12" w:space="0" w:color="6F8798"';
  const row = (each: (i: number) => string, gap: () => string, h?: number) => tr(d.rows.map((_, i) => (i ? gap() : '') + each(i)).join(''), h);
  const out: string[] = [row((i) => tc(widths[i], centred(run(d.rows[i].emiText, { bold: true, size: LABEL })), {}), () => tc(GAP, tiny, {}))];
  levels.slice(0, -1).forEach((hi, k) => {
    const lo = levels[k + 1], last = lo === 0;
    out.push(row((i) => {
      const r = d.rows[i], inside = hi <= emi[i], edges: { top?: string; left?: string; bottom?: string; right?: string } = {};
      if (sur[i] === hi) edges.top = dash;
      else if (emi[i] === hi) edges.top = line;
      if (inside && !r.set) { edges.left = line; edges.right = line; }
      if (last) edges.bottom = base;
      return tc(widths[i], tiny, edges, inside ? (r.set ? NAVY : 'EEF2F5') : undefined);
    }, () => tc(GAP, tiny, last ? { bottom: base } : {}), hi - lo));
  });
  out.push(row((i) => tc(widths[i], centred(run(d.rows[i].label, { bold: true, size: LABEL })) + centred(run(d.rows[i].countText, { size: LABEL, color: MUTED })), {}), () => tc(GAP, tiny, {})));
  const tbl = `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, x) => a + x, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/>`
    + '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr>'
    + `<w:tblGrid>${cols.map((x) => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${out.join('')}</w:tbl>`;
  const key = run('■ ', { color: NAVY }) + run(`${d.keys.set}     `, { size: LABEL, color: MUTED }) + run('□ ', { color: NAVY }) + run(`${d.keys.worked}`, { size: LABEL, color: MUTED })
    + (sur.some((x) => x !== undefined) ? run('     - - - ', { bold: true, color: MUTED }) + run(d.keys.surplus, { size: LABEL, color: MUTED }) : '');
  return para(run(d.title, { bold: true, size: KEY }), { keepNext: true, before: 200, after: 80 }) + tbl + para(key, { before: 80, after: 160 });
}

/** One block; `newPage` for the first block of every part after the first; `entries`, the contents' lines; `charts`, the charts so far. */
function block(b: Block, newPage: boolean, entries: [string, number][], charts: Chart[], navy = NAVY, width = WIDTH): string {
  switch (b.kind) {
    case 'cover':
      return cover(b, navy, entries);
    case 'side':
      return sideBySide(b, entries, charts, navy);
    case 'tests':
      return ratioGrid(b);
    case 'contents':
      return contents(b.title, entries);
    case 'title':
      return para(b.small ? numberedRuns(b.text) : run(b.text), { style: b.small ? 'Heading1' : 'Title', pageBreak: newPage })
        + (b.sub ? para(run(b.sub, { size: 21, color: MUTED }), { after: 160 }) : '');
    case 'heading':
      return para(run(b.text), { style: 'Heading2' });
    case 'text':
      return para(run(b.text, b.small ? { size: LABEL, color: MUTED } : {}), { after: 60, pageBreak: newPage });
    case 'list':
      return b.items.map((i) => bullet(i, b.small ? { size: LABEL, color: MUTED } : {})).join('') + spacer(60);
    case 'pairs': {
      const key = tw(132);
      return table([key, TEXT_W - key], b.pairs.map(([k, v]) => row(cell(para(run(k, { color: MUTED }), { after: 40, gap: LABEL_GAP }), { width: key })
        + cell(para(run(v), { after: 40 }), { width: TEXT_W - key }))), 0) + spacer(120);
    }
    case 'facts': {
      // Four columns: a name and its value, twice; a fact alone runs across the three after its name.
      // The names as wide as the longest (a name of three words on one line), from 78 pt to 112.
      const named = Math.max(0, ...b.lines.flat().map(([k]) => textWidth(k, 'R', SIZE / 2)));
      const key = Math.max(tw(78), tw(Math.min(124, named * WIDER)) + LABEL_GAP), value = Math.round(TEXT_W / 2) - key, widths = [key, value, key, TEXT_W - 2 * key - value];
      const pair = (k: string, v: string, span: number, width: number) => cell(para(run(k, { color: MUTED }), { after: 40, gap: LABEL_GAP }), { width: key })
        + cell(para(run(v), { after: 40 }), { width, span });
      if (b.lines.some((l) => l.length > 2)) throw new Error('A line of facts holds more than two: the Word copy shows two at most.');
      return table(widths, b.lines.map((line) => row(line.length > 1
        ? pair(line[0][0], line[0][1], 1, widths[1]) + pair(line[1][0], line[1][1], 1, widths[3])
        : pair(line[0][0], line[0][1], 3, TEXT_W - key))), 0) + spacer(120);
    }
    case 'figures': {
      // Four to a line at most, as the PDF sets them.
      const per = Math.min(4, Math.max(1, b.items.length)), w = Math.floor(TEXT_W / per);
      const lines = Array.from({ length: Math.ceil(b.items.length / per) }, (_, i) => b.items.slice(i * per, i * per + per));
      return spacer(120) + table(Array.from({ length: per }, () => w), lines.map((line) => row([...line, ...Array.from({ length: per - line.length }, () => undefined)].map((f) => f === undefined ? cell(para(''), { width: w }) : cell(
        para(run(f.label, { size: LABEL, color: MUTED }), { before: 100, after: 0 }) + para(run(f.value, { bold: true, size: KEY }), { after: 0 })
          + (f.level ? para(run(f.level, { size: LABEL }), { after: 0 }) : '')
          + para(run(f.note ?? '', { size: LABEL, color: MUTED }), { after: 100 }),
        { width: w })).join(''))), 0) + spacer(160);
    }
    case 'box':
      // INK1: no fill and no box; the title in the one red, a dark hairline under it, as the PDF.
      return table([TEXT_W], [row(cell(para(run(b.title, { color: SHORT }), { before: 80, after: 80, under: true }) + b.items.map((i) => bullet(i)).join('') + para('', { after: 40 }),
        { width: TEXT_W }))], 0) + spacer(160);
    case 'table': {
      // A long narrow table in two sets (D-DOC-41): a section of two columns, read down the left and then down the right
      // as a newspaper's, the header again atop each; Word levels the two on the last page.
      const sets = width === WIDTH ? setMeasure(b.table) : undefined;
      if (sets) return (b.table.unit ? para(run(b.table.unit, { size: LABEL, color: MUTED }), { keepNext: true, right: true, after: 40 }) : spacer(80, true))
        + setPieces(b.table.rows).map((rows) => COLS(1) + figuresTable({ ...b.table, rows }, (WIDTH - SETS_GAP) / 2, sets, b.table) + COLS(2)).join('');
      // The unit stands over the table's own right edge, as tables are as wide as their columns (PAPER3).
      return spacer(80, true) + (b.table.unit ? para(run(b.table.unit, { size: LABEL, color: MUTED }), { keepNext: true, right: true, after: 40, gap: Math.max(0, tw(width) - tableWidth(b.table, width)) }) : '')
        + figuresTable(signed(b.table), width) + spacer(80);
    }
    case 'chart':
      return chart(b.chart, charts.push(b.chart) - 1, width);
    case 'tiers':
      return tierTable(b.tiers);
    case 'plan':
      return b.plan.floors.map((f, i) => (f.name ? para(run(f.name), { style: 'Heading2', keepNext: true }) : '') + planFloor(f, 1000 + i)).join('');
    case 'glance':
      return shapeGroup(glanceShapes(b.glance, width), 2000 + (b.glance.dscr ? 1 : 0) + (b.glance.pl ? 2 : 0), glanceName(b.glance), b.glance.spoken ?? glanceName(b.glance));
    case 'signature':
      // Kept together on one page, with room to sign above "Authorised signatory".
      return b.lines.map((l, i) => para(run(l), { keepNext: i < b.lines.length - 1, before: i === 0 ? 480 : i === 2 ? 480 : 120, after: 0 })).join('');
    default:
      return plainOf(b).map((x) => block(x, newPage, entries, charts)).join('');
  }
}

// ---- The package ----

/** The styles; a document of numbered sections has its Heading 1 in navy over a rule, and the contents' styles. */
const STYLES = (sectioned: boolean) => `${HEAD}<w:styles xmlns:w="${W}">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="IBM Plex Sans" w:hAnsi="IBM Plex Sans" w:eastAsia="IBM Plex Sans" w:cs="IBM Plex Sans"/><w:color w:val="${NAVY}"/><w:sz w:val="${SIZE}"/><w:szCs w:val="${SIZE}"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:after="40"/></w:pPr><w:rPr><w:rFonts w:ascii="IBM Plex Serif" w:hAnsi="IBM Plex Serif" w:cs="IBM Plex Serif"/><w:b/><w:sz w:val="56"/><w:szCs w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="160"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:rFonts w:ascii="IBM Plex Serif" w:hAnsi="IBM Plex Serif" w:cs="IBM Plex Serif"/><w:b/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style>
${sectioned ? `<w:style w:type="paragraph" w:styleId="TOCHeading"><w:name w:val="TOC Heading"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="360"/></w:pPr><w:rPr><w:rFonts w:ascii="IBM Plex Serif" w:hAnsi="IBM Plex Serif" w:cs="IBM Plex Serif"/><w:b/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TOC1"><w:name w:val="toc 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:tabs><w:tab w:val="right" w:leader="none" w:pos="${tw(132 * 72 / 25.4)}"/></w:tabs><w:spacing w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="2" w:space="4" w:color="E3E8EC"/></w:pBdr></w:pPr><w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>` : ''}
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:rFonts w:ascii="IBM Plex Serif" w:hAnsi="IBM Plex Serif" w:cs="IBM Plex Serif"/><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

/** The faces, each with its family, so Word without IBM Plex sets the headings in a serif and the rest in a sans (altName, then family and pitch, in the schema's order). */
const FONTS = `${HEAD}<w:fonts xmlns:w="${W}">`
  + '<w:font w:name="IBM Plex Sans"><w:altName w:val="Arial"/><w:family w:val="swiss"/><w:pitch w:val="variable"/></w:font>'
  + '<w:font w:name="IBM Plex Serif"><w:altName w:val="Georgia"/><w:family w:val="roman"/><w:pitch w:val="variable"/></w:font></w:fonts>';

/** The header or footer of every page: a line of muted text, a right tab, and the mark or the page number. */
function band(kind: 'hdr' | 'ftr', text: string, right: string): string {
  const edge = kind === 'hdr' ? `<w:bottom w:val="single" w:sz="4" w:space="4" w:color="C5D0D8"/>` : `<w:top w:val="single" w:sz="4" w:space="4" w:color="C5D0D8"/>`;
  return `${HEAD}<w:${kind} xmlns:w="${W}" xmlns:r="${R}"><w:p><w:pPr><w:pBdr>${edge}</w:pBdr><w:tabs><w:tab w:val="right" w:pos="${TEXT_W}"/></w:tabs></w:pPr>`
    + `${run(text, { size: LABEL, color: MUTED })}${right}</w:p></w:${kind}>`;
}
const field = (code: string) => `<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r>`
  + `<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
/**
 * The firm's band (SUBS6, firm.ts) as the header: the logo and the name in its colour, the mark at the right; the address
 * line under it, the paper's own header at the right (none on a cover); a rule in its colour under both.
 */
function firmBand(f: Firm, header: string, mark: string | undefined, cover: boolean): string {
  const id = cover ? 9002 : 9001; // each header its own picture id: Word asks to repair a file where two share one
  const colour = hexOf(f.colour), tabs = `<w:tabs><w:tab w:val="right" w:pos="${TEXT_W}"/></w:tabs>`;
  const box = f.logo && logoBox(f.logo), pic = f.logo && box ? `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="114300"><wp:extent cx="${emu(box.w)}" cy="${emu(box.h)}"/>`
    + `<wp:docPr id="${id}" name="Logo" descr="The firm’s logo"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">`
    + `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="logo.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>`
    + `<pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(box.w)}" cy="${emu(box.h)}"/></a:xfrm>`
    + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>' : '';
  const top = `<w:p><w:pPr>${tabs}<w:spacing w:after="0"/></w:pPr>${pic}${run(f.name.trim(), { bold: true, size: Math.floor(nameSize(f, mark, 0.92) * 2), color: colour })}${mark ? `${tab(LABEL)}${run(mark, { bold: true, size: LABEL })}` : ''}</w:p>`;
  const under = `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="${colour}"/></w:pBdr>${tabs}</w:pPr>`
    + `${run(f.address.trim(), { size: LABEL, color: MUTED })}${cover ? '' : `${tab(LABEL)}${run(header, { size: LABEL, color: MUTED })}`}</w:p>`;
  return `${HEAD}<w:hdr xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="${WP}">${top}${under}</w:hdr>`;
}
/**
 * A two-set schedule's rows in pieces of at most a hundred, each ending on a year's total, a section of two columns to a
 * piece. A hundred rows fill no more than one page's two columns, so no section runs past a second page: LibreOffice
 * sets one that runs over three pages with a single row on the middle page.
 */
function setPieces(rows: Row[]): Row[][] {
  const MAX = 100, n = Math.ceil(rows.length / MAX), out: Row[][] = [];
  let from = 0;
  for (let k = 1; k < n; k++) {
    const want = Math.round((rows.length * k) / n);
    const ends = rows.flatMap((r, i) => (r.kind === 'total' && i + 1 > from && i + 1 - from <= MAX && i + 1 < rows.length ? [i + 1] : []));
    const at = ends.length ? ends.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)) : Math.min(want, from + MAX);
    out.push(rows.slice(from, at));
    from = at;
  }
  return [...out, rows.slice(from)];
}

const tab = (size: number) => `<w:r><w:rPr><w:sz w:val="${size}"/></w:rPr><w:tab/></w:r>`;

/** The document as a Word file. */
export function docxOf(whole: Doc, made: Date): Uint8Array<ArrayBuffer> {
  const doc = once(whole);
  // A part that flows runs on under the one before it; a cover's page has no header or footer (`titlePg`) but its mark.
  const entries = doc.parts.some((p) => p.section) ? sectionPages(doc) : [], covered = doc.parts.some((p) => p.blocks.some((b) => b.kind === 'cover' && ownPage(b)));
  const charts: Chart[] = [];
  // The cover's accent as the PDF's (layout.ts `lay`): the firm's colour when its look is on the paper, else navy.
  const accent = (doc.firm && /^#?([0-9a-f]{6})$/i.exec(doc.firm.colour.trim())?.[1]?.toUpperCase()) || NAVY;
  // PAPER3: every part runs on, as in the PDF; a drawn cover keeps its page of its own (it ends with a page break), and so does a plan to scale.
  // PDF-REDESIGN §3, VOICE2-REPORT: the Word copy starts a page where the paper’s own order does (`breaksOf`); every other part runs on.
  const breaks = breaksOf(doc);
  const body = doc.parts.map((part, i) => {
    // A side-by-side block stays one (D-DOC-41); what it stands in (the glance) gives its plain blocks.
    const flat = (b: Block): Block[] => (b.kind === 'side' || (b.kind === 'tests' && b.rows) ? [b] : b.kind === 'glance' && b.drawn ? [b] : b.kind === 'glance' || b.kind === 'drawing' ? b.plain.flatMap(flat) : plainOf(b));
    // Word cannot hold a part to its page as the PDF does (`onePage`): on a compact paper that opens on its first part,
    // no cover over it, the second part runs on, so a first page that runs over in Word leaves no few lines on a page of their own.
    const blocks = part.blocks.flatMap(flat), brk = (breaks.has(i) && !(doc.compact && !covered && i === 1)) || (!!i && part.blocks.some((x) => x.kind === 'plan'));
    // The part under a cover's own page opens at the page's top, as every part on a new page does: no air over it.
    const closes = blocks.reduce((at, b, k) => (['table', 'chart', 'side', 'limits', 'plan', 'glance'].includes(b.kind) ? k + 1 : at), 0);
    const over = doc.parts[i - 1]?.blocks.at(-1), topped = over?.kind === 'cover' && ownPage(over);
    const out = (i && !brk && !topped ? spacer(360) : '')
      + (brk && !['title', 'text'].includes(blocks[0]?.kind) ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '')
      + blocks.map((b, k) => {
        const x0 = block(b, !k && brk, entries, charts, accent);
        // UX-80.3: the paper's closing chapter is one block from the last table it holds: its title, its lines, the
        // declaration and the place to sign go over the page together, so no four-line declaration stands alone on a sheet.
        // The same for the paper's last part; and the table over either close goes with it (`closed`).
        const closing0 = part.ends || (i === doc.parts.length - 1 && closes > 0 && blocks.length - closes <= 3);
        const x = !closing0 ? x0 : k >= closes && k < blocks.length - 1 ? held(x0) : k === closes - 1 && closes < blocks.length && b.kind === 'table' && !b.table.sets ? closed(x0, b.table) : x0;
        // A line of words between a heading, or the chapter's own title, and its table belongs to both: it keeps with the
        // table, so Word never leaves the heading and that line at a page's foot with the table over the page (D-DOC-41).
        const lead = b.kind === 'text' && ['heading', 'title'].includes(blocks[k - 1]?.kind ?? '') && ['table', 'chart', 'side', 'limits'].includes(blocks[k + 1]?.kind ?? '');
        // The words over a place to sign keep with it (a part's closing line, one row): Word never carries "Place and
        // date" over alone to a page of its own before the annexures.
        const closing = blocks[k + 1], signs = b.kind === 'text' && k === blocks.length - 2 && closing?.kind === 'pairs' && closing.pairs.length === 1;
        const at = signs ? x.lastIndexOf('<w:p><w:pPr>') : -1;
        if (at >= 0) return `${x.slice(0, at)}<w:p><w:pPr><w:keepNext/><w:keepLines/>${x.slice(at + '<w:p><w:pPr>'.length)}`;
        return lead ? x.replace('<w:p><w:pPr>', '<w:p><w:pPr><w:keepNext/>') : x;
      }).join('');
    // The part's bookmark, in its title: where the cover's contents read its page from.
    const j = part.section ? entries.findIndex(([e]) => e === part.section) : -1;
    return j < 0 ? out : out.replace(/<w:p><w:pPr><w:pStyle w:val="Heading1"\/>.*?<\/w:pPr>/, (m) => `${m}<w:bookmarkStart w:id="${j + 1}" w:name="sec${j + 1}"/><w:bookmarkEnd w:id="${j + 1}"/>`);
  }).join('');
  // A section's properties: the first with the cover's bare first page; a later one runs on down the same page.
  const page = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="964" w:right="1020" w:bottom="850" w:left="1020" w:header="480" w:footer="420" w:gutter="0"/>';
  const first = `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/>${covered ? '<w:headerReference w:type="first" r:id="rId4"/>' : ''}`
    + `<w:footerReference w:type="default" r:id="rId3"/>${covered ? '<w:footerReference w:type="first" r:id="rId5"/>' : ''}`
    + `${page}${covered ? '<w:titlePg/>' : ''}</w:sectPr>`;
  const later = (cols: 1 | 2) => `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/><w:type w:val="continuous"/>${page}`
    + `${cols === 2 ? `<w:cols w:num="2" w:space="${tw(SETS_GAP)}"/>` : ''}</w:sectPr>`;
  let sections = 0;
  const ends = (props: string) => `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>${props}</w:pPr></w:p>`;
  // The two columns' section always ends, so that Word levels its last page's columns; where it ends the paper, the last
  // section holds a line a point tall of its own, or Word adds a whole line there, and that can open a bare page.
  const flowed = body.replace(/<!--cols:([12])-->/g, (_, n: string) => ends(n === '1' && !sections++ ? first : (sections++, later(n === '2' ? 2 : 1))));
  const laid = flowed + (body.endsWith(COLS(2)) ? ends('') : '');
  const sect = sections ? later(1) : first;
  const blank = (kind: 'hdr' | 'ftr') => `${HEAD}<w:${kind} xmlns:w="${W}" xmlns:r="${R}"><w:p/></w:${kind}>`;
  const enc = (t: string) => new TextEncoder().encode(t);
  const f = doc.firm, logo = f?.logo && logoBytes(f.logo);
  return zip([
    { name: '[Content_Types].xml', data: enc(`${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + (logo ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '')
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
      + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
      + '<Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>'
      + '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'
      + '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>'
      + (covered ? '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'
        + '<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '')
      + charts.map((_, k) => `<Override PartName="/word/charts/chart${k + 1}.xml" ContentType="${CHART_TYPE}"/>`).join('')
      + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>') },
    { name: '_rels/.rels', data: enc(`${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/>`
      + `<Relationship Id="rId2" Type="${PKG}/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
    { name: 'docProps/core.xml', data: enc(`${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" `
      + 'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
      + `<dc:title>${xml(doc.title)}</dc:title><dc:creator>${xml(doc.author ?? doc.creator)}</dc:creator>`
      + `<dcterms:created xsi:type="dcterms:W3CDTF">${made.toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`) },
    { name: 'word/_rels/document.xml.rels', data: enc(`${HEAD}<Relationships xmlns="${PKG}">`
      + `<Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rIdFonts" Type="${R}/fontTable" Target="fontTable.xml"/><Relationship Id="rId2" Type="${R}/header" Target="header1.xml"/>`
      + `<Relationship Id="rId3" Type="${R}/footer" Target="footer1.xml"/>`
      + (covered ? `<Relationship Id="rId4" Type="${R}/header" Target="header2.xml"/><Relationship Id="rId5" Type="${R}/footer" Target="footer2.xml"/>` : '')
      + charts.map((_, k) => `<Relationship Id="rIdChart${k + 1}" Type="${CHART_REL}" Target="charts/chart${k + 1}.xml"/>`).join('')
      + '</Relationships>') },
    { name: 'word/document.xml', data: enc(`${HEAD}<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="${WP}"><w:body>${laid}${sect}</w:body></w:document>`) },
    { name: 'word/styles.xml', data: enc(STYLES(entries.length > 0)) },
    { name: 'word/fontTable.xml', data: enc(FONTS) },
    { name: 'word/header1.xml', data: enc(f ? firmBand(f, doc.header, doc.mark, false) : band('hdr', doc.header, doc.mark ? `${tab(LABEL)}${run(doc.mark, { bold: true, size: LABEL })}` : '')) },
    { name: 'word/footer1.xml', data: enc(band('ftr', doc.footer, `${tab(LABEL)}${run('Page ', { size: LABEL, color: MUTED })}${field('PAGE')}${run(' of ', { size: LABEL, color: MUTED })}${field('NUMPAGES')}`)) },
    ...(covered ? [{ name: 'word/header2.xml', data: enc(f ? firmBand(f, doc.header, doc.mark, true) : doc.mark ? `${HEAD}<w:hdr xmlns:w="${W}" xmlns:r="${R}"><w:p><w:pPr><w:jc w:val="right"/></w:pPr>${run(doc.mark, { bold: true, size: LABEL })}</w:p></w:hdr>` : blank('hdr')) }, { name: 'word/footer2.xml', data: enc(blank('ftr')) }] : []),
    ...charts.map((c, k) => ({ name: `word/charts/chart${k + 1}.xml`, data: enc(chartXml(c)) })),
    ...(logo ? [{ name: 'word/media/logo.jpeg', data: logo }, ...['header1', ...(covered ? ['header2'] : [])].map((h) => ({ name: `word/_rels/${h}.xml.rels`,
      data: enc(`${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rIdLogo" Type="${R}/image" Target="media/logo.jpeg"/></Relationships>`) }))] : []),
  ], made);
}
