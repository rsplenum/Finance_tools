/**
 * An Excel workbook (.xlsx) for documents made in the browser (doc.ts): one sheet per part, laid out like the PDF and set
 * up to print on A4, one page wide. Text as shared strings; figures as numbers exactly as the engine gave them, shown
 * with lakh and crore grouping. Beside them, proofs (D-DOC-40, proofs.ts): check formulas over figures already on the
 * sheet, each with the engine's figure as its value. No formula takes an input or works a projection out: the reports are
 * the business, and a sheet that works its figures out is a calculator for other reports. The chart holds its figures,
 * not cell references.
 * A stored zip (zip.ts); no library. Pure: bytes in memory, no DOM.
 */
import { plainOf, sheet, type Block, type Cell, type Chart, type Column, type Doc, type Proof, type Ref, type Row } from './doc';
import { proved } from './proofs';
import { CHART_REL, CHART_TYPE, CHART_URI, chartSize, chartXml, emu, tightLine } from './chart';
import { zip } from './zip';
import { glanceShapes, planShapes, type PlanFloor, type PlanShapes } from './plan-sheet';
import { glanceName } from './glance';
import { hexOf } from './firm';

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
// XML 1.0 has no place for control characters other than tab and new line.
const xml = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- Styles ----

/** Lakh and crore grouping ([>=1,00,00,000] 1,00,00,000; [>=1,00,000] 1,00,000; else 99,999), in rupees or to the paisa. */
const INDIAN = (dec: string) => `[>=10000000]##\\,##\\,##\\,##0${dec};[>=100000]##\\,##\\,##0${dec};##,##0${dec}`;
// Then a per cent to two decimals, and the two checks: a difference in rupees and one in a ratio, each "nil" at nought.
const FORMATS = [INDIAN(''), INDIAN('.00'), '0.0000', '0.00"%"', '#,##0;-#,##0;"nil"', '0.0000;-0.0000;"nil"'];
/** Number formats: rupees, to the paisa, a ratio to 2 and to 4 decimals, a count, a quantity (Excel's General). */
const NUMBER_FORMATS = [164, 165, 2, 166, 1, 0, 167];

// Fonts: plain, bold, the title, muted, an annex's title, a key figure, a cover's kicker, a cover's title, a link.
// Fills: none, gray125 (required), shaded, amber.
// Borders: none, a rule above, a rule below, rules above and below.
// Then a cover's kicker, a cover's title, and a link to a sheet.
const FONTS = ['<sz val="11"/>', '<b/><sz val="11"/>', '<b/><sz val="16"/>', '<sz val="10"/><color rgb="FF545454"/>', '<b/><sz val="13"/>', '<b/><sz val="14"/>',
  '<b/><sz val="10"/><color rgb="FF1C335C"/>', '<b/><sz val="22"/>', '<u/><sz val="11"/><color rgb="FF1C335C"/>']
  .map((f) => `<font>${f}<name val="Calibri"/><family val="2"/></font>`);
const FILLS = ['<patternFill patternType="none"/>', '<patternFill patternType="gray125"/>',
  ].map((f) => `<fill>${f}</fill>`);
const RULE = '<color rgb="FF444444"/>';
const BORDERS = [['', ''], [`<top style="thin">${RULE}</top>`, ''], ['', `<bottom style="thin">${RULE}</bottom>`], [`<top style="thin">${RULE}</top>`, `<bottom style="thin">${RULE}</bottom>`]]
  .map(([top, bottom]) => `<border><left/><right/>${top || '<top/>'}${bottom || '<bottom/>'}<diagonal/></border>`);

/** Every cell sits at the top of its row, so a figure stays level with the first line of a name that wraps. */
interface Xf { font?: number; fill?: number; border?: number; fmt?: number; align?: 'right'; wrap?: boolean }
const xfs: Xf[] = [];
const style = (x: Xf) => xfs.push(x) - 1;
const S = {
  plain: style({}), bold: style({ font: 1 }), title: style({ font: 2 }), muted: style({ font: 3 }), annex: style({ font: 4 }),
  wrap: style({ wrap: true }), mutedWrap: style({ font: 3, wrap: true }), boldWrap: style({ font: 1, wrap: true }),
  // INK1, as the PDF: heads in grey over a rule, a group's name plain over one, totals and ratios in bold under one; no shading.
  headLeft: style({ font: 3, border: 2 }), headRight: style({ font: 3, border: 2, align: 'right', wrap: true }),
  group: style({ border: 2 }), right: style({ align: 'right' }), ratioLabel: style({ font: 1, border: 1 }), ratioRight: style({ font: 1, border: 1, align: 'right' }),
  figLabel: style({ font: 3 }), figValue: style({ font: 5 }), figNote: style({ font: 3 }),
  boxTitle: style({ font: 1 }), boxItem: style({ wrap: true }),
};
/** A figure's style: its number format, plain, or in bold under a rule (a total or a ratio). */
const NUMBER = NUMBER_FORMATS.map((fmt) => [style({ fmt }), style({ fmt, font: 1, border: 1 }), style({ fmt, font: 1, border: 1 })]);
const C = { kicker: style({ font: 6 }), title: style({ font: 7 }), link: style({ font: 8 }), unit: style({ font: 3, align: 'right' }), level: style({ wrap: true }) };
/** A check (D-DOC-40): muted, nil where it agrees; in rupees, or to the decimals of a ratio. */
const K = { rupees: style({ fmt: 168, font: 3, align: 'right' }), ratio: style({ fmt: 169, font: 3, align: 'right' }), head: style({ font: 3, border: 2 }) };

const STYLES = () => `${HEAD}<styleSheet xmlns="${MAIN}">
<numFmts count="${FORMATS.length}">${FORMATS.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(f)}"/>`).join('')}</numFmts>
<fonts count="${FONTS.length}">${FONTS.join('')}</fonts>
<fills count="${FILLS.length}">${FILLS.join('')}</fills>
<borders count="${BORDERS.length}">${BORDERS.join('')}</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${xfs.length}">${xfs.map((x) => {
  const align = `<alignment${x.align ? ` horizontal="${x.align}"` : ''} vertical="top"${x.wrap ? ' wrapText="1"' : ''}/>`;
  return `<xf numFmtId="${x.fmt ?? 0}" fontId="${x.font ?? 0}" fillId="${x.fill ?? 0}" borderId="${x.border ?? 0}" xfId="0"`
    + `${x.fmt ? ' applyNumberFormat="1"' : ''}${x.font ? ' applyFont="1"' : ''}${x.fill ? ' applyFill="1"' : ''}${x.border ? ' applyBorder="1"' : ''} applyAlignment="1">${align}</xf>`;
}).join('\n')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// ---- Sheets ----

/** `formula`: a proof (D-DOC-40), the engine's figure kept as the cell's value. */
type XCell = { text: string; style: number } | { value: number; style: number; formula?: string } | { style: number };
/**
 * A row of cells. `across`: its first cell runs across every column of the sheet, wrapped (its height estimated); `span`:
 * a fact, its value across the columns after its name; `table`: a table's row, which sets the columns' widths.
 */
interface XRow { cells: XCell[]; across?: boolean; span?: number; size?: number; table?: boolean; link?: string; tall?: number; chart?: Chart; shapes?: { group: PlanShapes; name: string; label: string }; freeze?: number; newPage?: true }

/** Column letters: 0 → A, 26 → AA. */
const column = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : column(Math.floor(i / 26) - 1) + column(i % 26));

/**
 * A proof as a formula over the cells of its table: `row0`, the sheet's row of the table's first row; `col`, the cell's
 * own column. Lines that add and stand together are one SUM; a check is the figure less what it is made of, rounded.
 */
export function formulaOf(p: Proof, row0: number, col: number): string {
  const at = (r: Ref) => ({ row: row0 + r.row, col: r.col ?? col }), ref = (r: Ref) => `${column(at(r).col)}${at(r).row}`;
  let body = '';
  if (p.least) {
    // The lowest of a run of cells, one under the other; else each named.
    const run = p.least.every((r, k) => !k || (at(r).col === at(p.least![k - 1]).col && at(r).row === at(p.least![k - 1]).row + 1));
    body = `MIN(${run ? `${ref(p.least[0])}:${ref(p.least[p.least.length - 1])}` : p.least.map(ref).join(',')})`;
  } else if (p.ratio) body = `${ref(p.ratio.top)}/${ref(p.ratio.bottom)}${p.ratio.pct ? '*100' : ''}`;
  else {
    const terms = p.terms ?? [];
    for (let i = 0; i < terms.length;) {
      // A run of lines added, one under the other or side by side.
      let j = i;
      const next = (a: Ref, b: Ref, down: boolean) => (down ? at(b).col === at(a).col && at(b).row === at(a).row + 1 : at(b).row === at(a).row && at(b).col === at(a).col + 1);
      const down = j + 1 < terms.length && next(terms[j], terms[j + 1], true);
      while (terms[i].sign === 1 && j + 1 < terms.length && terms[j + 1].sign === 1 && next(terms[j], terms[j + 1], down)) j++;
      const piece = j > i ? `SUM(${ref(terms[i])}:${ref(terms[j])})` : ref(terms[i]);
      body += (terms[i].sign < 0 ? '-' : body ? '+' : '') + piece;
      i = j + 1;
    }
  }
  return p.of ? `ROUND(${ref(p.of)}-${/^(SUM\([A-Z]+\d+:[A-Z]+\d+\)|MIN\([A-Z\d:,]+\)|[A-Z]+\d+)$/.test(body) ? body : `(${body})`},${p.places ?? 0})` : body;
}

function numberCell(c: Cell, kind?: Row['kind'], row0 = 0, col = 0, check = false): XCell {
  const f = c.figure, k = kind === 'ratio' ? 2 : kind ? 1 : 0;
  if (!f || !Number.isFinite(f.value)) return { text: c.text, style: check ? S.muted : kind === 'ratio' ? S.ratioRight : S.right };
  const formula = c.proof ? { formula: formulaOf(c.proof, row0, col) } : {};
  if (check) return { value: 0, style: f.kind === 'ratio' ? K.ratio : K.rupees, ...formula };
  const fmt = f.kind === 'quantity' ? 0 : f.kind === 'count' ? 1 : f.kind === 'ratio' ? (/%$/.test(c.text) ? 167 : f.decimals > 2 ? 166 : 2) : f.decimals > 0 ? 165 : 164;
  return { value: f.value === 0 ? 0 : f.value, style: NUMBER[NUMBER_FORMATS.indexOf(fmt)][k], ...formula };
}

/** The rows of one sheet, from a part's blocks: text across the sheet, facts as name and value, tables across; `links`, the contents' lines and their sheets. */
function sheetRows(blocks: Block[], notes: string[] = [], links: [string, string][] = []): XRow[] {
  const rows: XRow[] = [], blank = () => rows.push({ cells: [] });
  const line = (text: string, s: number = S.wrap, size = 11) => rows.push({ cells: [{ text, style: s }], across: true, size });
  const fact = (k: string, v: string) => rows.push({ cells: [{ text: k, style: S.mutedWrap }, { text: v, style: S.wrap }], span: 1 });
  for (const b of blocks.flatMap((x) => (x.kind === 'glance' && x.drawn ? [x, ...x.plain.flatMap(plainOf)] : plainOf(x)))) {
    if (b.kind === 'cover') {
      rows.push({ cells: [{ text: b.kicker.toUpperCase(), style: C.kicker }] }, { cells: [{ text: b.title, style: C.title }], tall: 30 });
      if (b.sub) line(b.sub, S.mutedWrap, 10);
      for (const n of notes.splice(0)) line(n, S.mutedWrap, 10);
      blank();
      for (const l of b.lines) line(l);
      blank();
      for (const [k, v] of b.facts) fact(k, v);
      if (b.mark) { blank(); line(b.mark.title, S.boxTitle); line(b.mark.text, S.boxItem); }
      blank();
    } else if (b.kind === 'contents') {
      rows.push({ cells: [{ text: b.title, style: S.annex }] });
      for (const [t, sheet] of links) rows.push({ cells: [{ text: t, style: C.link }], link: sheet });
      blank();
    } else if (b.kind === 'title') {
      rows.push({ cells: [{ text: b.text, style: b.small ? S.annex : S.title }] });
      if (b.sub) line(b.sub, S.mutedWrap, 10);
      for (const n of notes.splice(0)) line(n, S.mutedWrap, 10);
      blank();
    } else if (b.kind === 'heading') { if (rows.length && rows[rows.length - 1].cells.length) blank(); rows.push({ cells: [{ text: b.text, style: S.bold }] }); }
    else if (b.kind === 'text') line(b.text, b.small ? S.mutedWrap : S.wrap, b.small ? 10 : 11);
    else if (b.kind === 'list') for (const i of b.items) line(`• ${i}`, b.small ? S.mutedWrap : S.wrap, b.small ? 10 : 11);
    else if (b.kind === 'pairs') for (const [k, v] of b.pairs) fact(k, v);
    else if (b.kind === 'facts') for (const [k, v] of b.lines.flat()) fact(k, v);
    else if (b.kind === 'figures') {
      blank();
      for (const f of b.items) rows.push({ cells: [{ text: f.label, style: S.figLabel }, { text: f.value, style: S.figValue }, ...(f.level ? [{ text: f.level, style: C.level }] : []), { text: f.note ?? '', style: S.figNote }] });
    } else if (b.kind === 'box') { line(b.title, S.boxTitle); for (const i of b.items) line(`• ${i}`, S.boxItem); }
    else if (b.kind === 'signature') { blank(); for (const l of b.lines) { if (l) rows.push({ cells: [{ text: l, style: S.plain }] }); else blank(); } }
    else if (b.kind === 'chart') {
      // The chart floats over blank rows kept for it (a row is 15 points), with the line naming its amber year under it.
      blank();
      rows.push({ cells: [], chart: b.chart });
      for (let k = Math.ceil(chartSize(b.chart, CHART_W).h / 15); k > 0; k--) blank();
      const t = tightLine(b.chart);
      if (t) line(t, S.mutedWrap, 10);
      blank();
    } else if (b.kind === 'plan') {
      // Each floor under its name, floating over blank rows kept for it (a row is 15 points), at the paper's scale.
      for (const f of b.plan.floors) {
        if (f.name) rows.push({ cells: [{ text: f.name, style: S.bold }] });
        rows.push({ cells: [], shapes: { group: planShapes(f), name: 'Plan', label: f.label } });
        for (let k = Math.ceil((f.h * f.px) / 15); k > 0; k--) blank();
      }
    } else if (b.kind === 'glance') {
      // At a glance's charts, the marks the page and the PDF draw (UX-96.3), over the rows kept for them.
      const group = glanceShapes(b.glance, CHART_W), name = glanceName(b.glance);
      blank();
      // The page opens on a blank row: a reader that measures the wrapped rows above a little taller or shorter moves the drawing with them, never over the break.
      rows.push({ cells: [], newPage: true }, { cells: [], shapes: { group, name, label: b.glance.spoken ?? name } });
      for (let k = Math.ceil(group.h / 12700 / 15) + 2; k > 0; k--) blank();
    } else if (b.kind === 'table') {
      // With its checks (D-DOC-40): rows under it, or a column beside a schedule; `row0`, the sheet's row of its first row.
      const t = proved(b.table), width = t.columns.length;
      blank();
      if (t.unit) rows.push({ cells: [...Array.from({ length: width - 1 }, () => ({ style: S.plain })), { text: t.unit, style: C.unit }] });
      rows.push({ cells: t.columns.map((c, i) => ({ text: c.sub ? `${c.label} (${c.sub})` : c.label, style: i && !c.wrap ? S.headRight : S.headLeft })), table: true, ...(t.freeze !== undefined ? { freeze: t.freeze } : {}) });
      const row0 = rows.length + 1;
      for (const r of t.rows) rows.push({ cells: tableRow(r, width, t.columns, row0), table: r.kind !== 'head' });
    }
  }
  return rows;
}

/** A group's name over a rule across the table; totals and ratios in bold under one (INK1). */
const tableRow = (r: Row, width: number, columns: Column[], row0 = 0): XCell[] => r.kind === 'head'
  ? [{ text: r.cells[0]?.text ?? '', style: r.check ? K.head : S.group }, ...Array.from({ length: width - 1 }, () => ({ style: r.check ? K.head : S.group }))]
  : r.cells.map((c, i) => (i && !columns[i]?.wrap ? numberCell(c, r.kind, row0, i, r.check || /^Check: /.test(columns[i]?.label ?? ''))
    : { text: c.text, style: r.check ? S.mutedWrap : r.kind === 'ratio' ? S.ratioLabel : r.kind ? S.boldWrap : S.wrap }));

/** A cell's length in characters; an amount is about twelve. */
const len = (c?: XCell) => (c && 'text' in c ? c.text.length : c && 'value' in c ? 12 : 0);

/**
 * Widths in characters: the first column as wide as the names in it (within limits; a longer one wraps), the others as
 * their tables' figures and headings; a sheet without a table has one wide column for the values.
 */
function widths(rows: XRow[]): number[] {
  const table = rows.filter((r) => r.table);
  const first = Math.min(46, Math.max(18, ...rows.filter((r) => r.table || r.span !== undefined).map((r) => len(r.cells[0]) + 2)));
  if (!table.length) return [first, 70];
  const cols = Math.max(...table.map((r) => r.cells.length));
  // A column of words (its header on the left) is wider, and wraps.
  const words = (j: number) => table.some((r) => r.cells[j]?.style === S.headLeft);
  // A key figure in words ("about ₹6.66 lakh") stands in the second column in large type, a note beside it: the column holds it whole.
  const figure = Math.min(26, Math.max(0, ...rows.filter((r) => r.cells[1]?.style === S.figValue).map((r) => len(r.cells[1]) * 1.35 + 1)));
  return [first, ...Array.from({ length: cols - 1 }, (_, j) => Math.max(j ? 0 : figure, Math.min(words(j + 1) ? 40 : 21, Math.max(11, ...table.map((r) => len(r.cells[j + 1]) + 3)))))];
}

/** Room for a fact's words beside a table of one narrow column of figures: a column more, which only the merged words use,
 *  so "Basis of computation" never stands a word a line, cut off at the row's foot. */
const FACT = 56;
function roomy(w: number[], rows: XRow[]): number[] {
  const after = w.slice(1).reduce((a, x) => a + x, 0);
  const said = Math.max(0, ...rows.map((r) => (r.span !== undefined ? len(r.cells[1]) : 0)));
  return after < FACT && said > 1.5 * after ? [...w, FACT - after] : w;
}

/** A chart's width on a sheet, in points: about the width of A4's text. */
const CHART_W = 500;

/**
 * One sheet: no gridlines, A4 one page wide (landscape when its table is wide), the document's header and footer; the
 * headings (and a table's first columns) frozen where a table asks; `drawing`, the relationship of its charts, if any.
 */
function sheetXml(doc: Doc, rows: XRow[], shared: (t: string) => number, drawing?: string): string {
  const w = roomy(widths(rows), rows), last = w.length - 1, merges: string[] = [], links: string[] = [];
  const total = w.reduce((a, x) => a + x, 0), breaks = rows.flatMap((r, i) => (r.newPage && i ? [i] : []));
  const data = rows.map((r, i) => {
    const n = i + 1;
    let ht = '';
    // Text across the sheet, and a fact's value across the columns after its name, merged and wrapped; a table's names
    // wrap in the first column. A merged cell does not grow with its text, so each row is made as tall as its lines.
    const from = r.across ? 0 : r.span !== undefined ? 1 : -1;
    if (from >= 0 && last > from) merges.push(`${column(from)}${n}:${column(last)}${n}`);
    const chars = (c: XCell | undefined, cols: number[], small: boolean) =>
      Math.ceil((c && 'text' in c ? c.text.length : 0) / (cols.reduce((a, x) => a + x, 0) * (small ? 1.4 : 1.2)));
    const lines = Math.max(1,
      from >= 0 ? chars(r.cells[from], w.slice(from), r.size === 10) : 1,
      r.span !== undefined ? chars(r.cells[0], [w[0]], true) : 1,
      r.table ? chars(r.cells[0], [w[0]], false) : 1);
    if (r.link) links.push(`<hyperlink ref="A${n}" location="${xml(`'${r.link.replace(/'/g, "''")}'!A1`)}" display="${xml(r.link)}"/>`);
    if (r.tall) ht = ` ht="${r.tall}" customHeight="1"`;
    else if (lines > 1) ht = ` ht="${(lines * (r.size === 10 && from >= 0 ? 13.2 : 14.6) + 1.2).toFixed(1)}" customHeight="1"`;
    const cells = r.cells.map((c, j) => {
      const ref = `${column(j)}${n}`;
      if ('value' in c) return `<c r="${ref}" s="${c.style}">${c.formula ? `<f>${xml(c.formula)}</f>` : ''}<v>${c.value}</v></c>`;
      if (!('text' in c) || !c.text) return `<c r="${ref}" s="${c.style}"/>`;
      return `<c r="${ref}" s="${c.style}" t="s"><v>${shared(c.text)}</v></c>`;
    }).join('');
    // A row's own height is written as Excel writes it (a hint, not a fixed height), so a drawing under many rows stands on
    // its own row in every reader, never over the rows above it (UX-96.3).
    if (!ht) ht = ` ht="${r.cells.some((c) => c.style === S.figValue) ? 18.75 : 15}"`;
    return cells || r.shapes || r.chart ? `<row r="${n}"${ht}>${cells}</row>` : '';
  }).join('');
  // Header and footer codes: &L left, &R right, &P the page, &N the pages; a literal & is &&.
  const hf = (t: string) => xml(t.replace(/&/g, '&&'));
  // Frozen: the rows down to the first frozen table's headings, and that table's first columns.
  const at = rows.findIndex((r) => r.freeze !== undefined), x = at >= 0 ? rows[at].freeze ?? 0 : 0, y = at + 1;
  const active = x ? 'bottomRight' : 'bottomLeft';
  const pane = at < 0 ? '' : `<pane${x ? ` xSplit="${x}"` : ''} ySplit="${y}" topLeftCell="${column(x)}${y + 1}" activePane="${active}" state="frozen"/>`
    + `<selection pane="${active}" activeCell="${column(x)}${y + 1}" sqref="${column(x)}${y + 1}"/>`;
  return `${HEAD}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>`
    + `<sheetViews><sheetView showGridLines="0" workbookViewId="0"${pane ? `>${pane}</sheetView>` : '/>'}</sheetViews>`
    + `<cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${data}</sheetData>`
    + (merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '')
    + (links.length ? `<hyperlinks>${links.join('')}</hyperlinks>` : '')
    + '<pageMargins left="0.5" right="0.5" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'
    + `<pageSetup paperSize="9" orientation="${total > 120 ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>`
    // With the firm's look (SUBS6, firm.ts): its name in its colour and its address line at the left of the printed header,
    // the mark and the paper's header at the right. Excel prints no logo in a header without a drawing of its own; the PDF
    // and the Word copy carry it.
    + `<headerFooter><oddHeader>${xml(headerOf(doc)).replace(/\n/g, '&#10;')}</oddHeader>`
    + `<oddFooter>&amp;L&amp;8${hf(doc.footer)}&amp;R&amp;8Page &amp;P of &amp;N</oddFooter></headerFooter>`
    // A drawing of At a glance opens a printed page, so no chart is cut across two.
    + (breaks.length ? `<rowBreaks count="${breaks.length}" manualBreakCount="${breaks.length}">${breaks.map((n) => `<brk id="${n}" max="16383" man="1"/>`).join('')}</rowBreaks>` : '')
    + `${drawing ? `<drawing r:id="${drawing}"/>` : ''}</worksheet>`;
}

/**
 * The printed header's codes, before XML: with the firm's look, its name and address at the left, the mark and the paper's
 * header at the right. Excel takes at most 255 characters here and calls a longer one unreadable, so the paper's own header
 * gives way first, cut with an ellipsis; the name, the address and the mark stay whole (the form keeps them short).
 */
export function headerOf(doc: Doc): string {
  const amp = (t: string) => t.replace(/&/g, '&&'), f = doc.firm;
  const left = f ? `&L&"-,Bold"&10&K${hexOf(f.colour)}${amp(f.name.trim())}${f.address.trim() ? `\n&"-,Regular"&8&K545454${amp(f.address.trim())}` : ''}` : '';
  const before = f ? `${left}&R&8${doc.mark ? `&B${amp(doc.mark)}&B\n` : ''}` : '&L&8';
  const after = f || !doc.mark ? '' : `&R&8&B${amp(doc.mark)}`;
  const room = 255 - before.length - after.length;
  let h = doc.header;
  if (amp(h).length > room) { while (h && amp(h).length > room - 1) h = h.slice(0, -1); h = h ? `${h.trimEnd()}…` : ''; }
  return before + amp(h) + after;
}

/** A floor of the plan (PLAN1) as one group of shapes over the rows kept for it, drawn as the PDF draws it: each mark a
 * shape in the paper's greys, each label a box of text without edge. `id`, the first of the shapes' numbers. */
function shapeGroup({ group: g, name, label }: NonNullable<XRow['shapes']>, row: number, id: number): string {
  const xfrm = (x: number, y: number, w: number, h: number) => `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm>`;
  let k = id;
  const shapes = g.shapes.map((s) => `<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="${++k}" name="${s.name}"/><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr>${s.spPr}</xdr:spPr></xdr:sp>`).join('');
  const texts = g.texts.map((x) => `<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="${++k}" name="${x.name}"/><xdr:cNvSpPr txBox="1"/></xdr:nvSpPr>`
    + `<xdr:spPr>${xfrm(x.x, x.y, x.w, x.h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></xdr:spPr>`
    + `<xdr:txBody><a:bodyPr vertOverflow="overflow" horzOverflow="overflow" wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"/><a:lstStyle/><a:p><a:pPr algn="${x.align}"/>`
    + `<a:r><a:rPr lang="en-IN" sz="${Math.round(x.size * 100)}" b="${x.bold ? 1 : 0}"><a:solidFill><a:srgbClr val="${x.color}"/></a:solidFill><a:latin typeface="Calibri"/><a:cs typeface="Calibri"/></a:rPr><a:t>${xml(x.text)}</a:t></a:r></a:p></xdr:txBody></xdr:sp>`).join('');
  return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${g.w}" cy="${g.h}"/>`
    + `<xdr:grpSp><xdr:nvGrpSpPr><xdr:cNvPr id="${id}" name="${xml(name)}" descr="${xml(label)}"/><xdr:cNvGrpSpPr/></xdr:nvGrpSpPr>`
    + `<xdr:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${g.w}" cy="${g.h}"/><a:chOff x="0" y="0"/><a:chExt cx="${g.w}" cy="${g.h}"/></a:xfrm></xdr:grpSpPr>${shapes}${texts}</xdr:grpSp><xdr:clientData/></xdr:oneCellAnchor>`;
}

/** The document as an Excel workbook. */
export function xlsxOf(whole: Doc, made: Date): Uint8Array<ArrayBuffer> {
  const doc = sheet(whole);
  const strings: string[] = [], index = new Map<string, number>();
  let used = 0;
  const shared = (t: string) => {
    used++;
    if (!index.has(t)) { index.set(t, strings.length); strings.push(t); }
    return index.get(t)!;
  };
  // The footer the PDF prints on every page is also said once, under the first title, with the note about the cells.
  const names = doc.parts.map((p) => p.name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31));
  const links = doc.parts.flatMap((p, i) => (p.section ? [[p.section, names[i]] as [string, string]] : []));
  const all = doc.parts.map((part, i) => sheetRows(part.blocks, i ? [] : [doc.footer, doc.workbookNote ?? ''].filter(Boolean), links));
  // Charts float on their sheets, each over the rows kept for it, holding their own figures.
  const charts: { sheet: number; row: number; chart: Chart }[] = [];
  all.forEach((rows, i) => rows.forEach((r, j) => { if (r.chart) charts.push({ sheet: i, row: j, chart: r.chart }); }));
  const plans: { sheet: number; row: number; shapes: NonNullable<XRow['shapes']> }[] = [];
  all.forEach((rows, i) => rows.forEach((r, j) => { if (r.shapes) plans.push({ sheet: i, row: j, shapes: r.shapes }); }));
  const drawn = [...new Set([...charts.map((c) => c.sheet), ...plans.map((p) => p.sheet)])].sort((a, b) => a - b);
  const sheets = all.map((rows, i) => sheetXml(doc, rows, shared, drawn.includes(i) ? 'rId1' : undefined));
  const DRAW = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing', DML = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const drawings = drawn.map((sheet) => `${HEAD}<xdr:wsDr xmlns:xdr="${DRAW}" xmlns:a="${DML}">${charts.map((c, k) => ({ ...c, k })).filter((c) => c.sheet === sheet).map(({ row, chart, k }) => {
    const { w, h } = chartSize(chart, CHART_W);
    return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>`
      + `<xdr:ext cx="${emu(w)}" cy="${emu(h)}"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k + 2}" name="Chart ${k + 1}" descr="${xml(chart.title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>`
      + `<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${CHART_URI}"><c:chart xmlns:c="${CHART_URI}" xmlns:r="${REL}" r:id="rId${k + 1}"/></a:graphicData></a:graphic>`
      + '</xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>';
  }).join('')}${plans.filter((p) => p.sheet === sheet).map((p, k) => shapeGroup(p.shapes, p.row, 1000 * (k + 1))).join('')}</xdr:wsDr>`);
  const chartFiles = charts.map(({ chart }) => chartXml(chart));
  const enc = (t: string) => new TextEncoder().encode(t);
  return zip([
    { name: '[Content_Types].xml', data: enc(`${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
      + drawings.map((_, d) => `<Override PartName="/xl/drawings/drawing${d + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('')
      + chartFiles.map((_, k) => `<Override PartName="/xl/charts/chart${k + 1}.xml" ContentType="${CHART_TYPE}"/>`).join('')
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
      + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>') },
    { name: '_rels/.rels', data: enc(`${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>`
      + `<Relationship Id="rId2" Type="${PKG}/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
    { name: 'docProps/core.xml', data: enc(`${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" `
      + 'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
      + `<dc:title>${xml(doc.title)}</dc:title><dc:creator>${xml(doc.author ?? doc.creator)}</dc:creator>`
      + `<dcterms:created xsi:type="dcterms:W3CDTF">${made.toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`) },
    { name: 'xl/workbook.xml', data: enc(`${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>`
      + names.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>') },
    { name: 'xl/_rels/workbook.xml.rels', data: enc(`${HEAD}<Relationships xmlns="${PKG}">`
      + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
      + `<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/>`
      + `<Relationship Id="rId${sheets.length + 2}" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`) },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc(s) })),
    ...drawn.map((sheet, d) => ({ name: `xl/worksheets/_rels/sheet${sheet + 1}.xml.rels`, data: enc(`${HEAD}<Relationships xmlns="${PKG}">`
      + `<Relationship Id="rId1" Type="${REL}/drawing" Target="../drawings/drawing${d + 1}.xml"/></Relationships>`) })),
    ...drawings.map((x, d) => ({ name: `xl/drawings/drawing${d + 1}.xml`, data: enc(x) })),
    ...drawn.map((sheet, d) => ({ name: `xl/drawings/_rels/drawing${d + 1}.xml.rels`, data: enc(`${HEAD}<Relationships xmlns="${PKG}">`
      + charts.map((c, k) => (c.sheet === sheet ? `<Relationship Id="rId${k + 1}" Type="${CHART_REL}" Target="../charts/chart${k + 1}.xml"/>` : '')).join('') + '</Relationships>') })),
    ...chartFiles.map((x, k) => ({ name: `xl/charts/chart${k + 1}.xml`, data: enc(x) })),
    { name: 'xl/styles.xml', data: enc(STYLES()) },
    { name: 'xl/sharedStrings.xml', data: enc(`${HEAD}<sst xmlns="${MAIN}" count="${used}" uniqueCount="${strings.length}">`
      + strings.map((t) => `<si><t xml:space="preserve">${xml(t)}</t></si>`).join('') + '</sst>') },
  ], made);
}
