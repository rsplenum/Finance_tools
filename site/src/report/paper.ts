/**
 * The project report's paper, made from the report factory's document tree (PAPER2a, D-DOC-24): the cover,
 * At a glance (the case, then the findings), chapters 1 to 13, Annex A (the statements, the ratios worked out, the return, the repayment) and Annex B, in
 * the tree's own order and words, written as one `Doc` that the three writers print (site/src/doc/: PDF, Excel, Word).
 *
 * Nothing here writes a sentence or works out a figure (rule 12): every word and figure is the tree's (engine/
 * report-compose.ts). The pictures are drawn from the figures the tree prints, read back from its text only to set a
 * bar's length; the Excel copy's numbers in Annex A are the engine's exact ones, from the page's own tables (`exact`).
 * A picture that is drawn keeps every figure of its table on the drawing (each row's note carries what the bars do not),
 * so the working is never cut.
 */
import { lakhFigure, type Block as TreeBlock, type Composed, type Row as TreeRow, type Span } from '../../../engine/report-compose';
import { SET_IDS, ratioWords } from '../../../engine/ratio-set';
import { inShort, PROOFS_NOTE, type Block, type Cell, type Chart, type Column, type Doc, type Drawing, type Part, type Row, type RowKind, type Table } from '../doc/doc';
import { CRORE, LAKH } from '../../../engine/util';
import { monthName, monthsOf, priceOf, type Month, type Price } from './places';
import { CHAPTER_TITLES, COLUMN_HEADS, headingOf } from '../doc/headings';

/** A table the page shows, with the engine's exact figures (model.ts `ViewTable`), matched to Annex A's by its rows. */
export interface ExactTable { rows: { label: string; n?: (number | undefined)[]; fig?: 'ratio' }[]; kinds?: ('amount' | 'ratio')[] }

export interface PaperMeta {
  /** On every page, top left; the footer is the one line every issued paper carries (`preparedLine`, D-UX-455): the
   *  report's number and version stand on the cover, as its reference. */
  header: string; title: string; footer: string; creator: string; author?: string;
  /** What the report still needs, the page's and the tree's: the paper says Provisional while any is left. */
  needs: string[];
  /** Annex A's tables by number (A.1 to A.4, A.6), with the engine's exact figures for the Excel copy. */
  exact?: Record<string, ExactTable>;
  /** Parts the page adds after Annex A: the working the tree does not print yet (the month-by-month schedule, the rules). */
  more?: Part[];
  /** At a glance (REV46, the sheet's): page 1 the case organised, the key figures, the cost beside the means of finance and
   *  the answers by head. */
  glance?: Block[];
  /** At a glance, page 2: the findings, each ratio against its benchmark, the returns, the year-by-year pictures. */
  findings?: Block[];
  /** The borrower's own words, as ticked on the page, printed after chapter 2 under their own headings. */
  words?: [string, string][];
  /** The chapters of words the owners have not yet read and confirmed (WRITE1): each keeps its number and title, and
   *  says it prints once confirmed, so the chapters after it keep theirs. */
  unread?: string[];
  /** What this paper was made from (REC1): the answers' fingerprint and the edition, printed once, after "What this report
   *  is" in the declaration's chapter. Never on the footer (Rahul, 16-11-2026). */
  record?: string;
  /** The proposed facilities' terms and the security (D-DOC-41): printed in the cost chapter, the proposal's one home on paper. */
  facilities?: Block[];
  /** What is read beside the DSCR (the interest service cover, how far from the benchmark): printed in the DSCR's chapter on paper. */
  repay?: Block[];
  /** At a glance's two charts as the page draws them (UX-96.3): on paper the DSCR's in the chapter on the debt service
   *  coverage, the profit and loss's in the chapter on the operating performance. */
  charts?: { dscr?: Block; pl?: Block };
  /** The method's equations whole (engine/data/report.json), for the basis under the ratios: a ratio the data words there reads so. */
  equations?: [string, string][];
  /** Lines the basis under the ratios says beyond the table's own ratios: the ISCR, read in the DSCR's chapter, set under
   *  the interest cover it is not (UX-76.3). */
  basisMore?: [string, string][];
  /** The project return's equations (engine/data, `worth`), printed under its cash flows on paper. */
  returnBasis?: [string, string][];
}
/** In place of a chapter the owners have not yet confirmed (WRITE1). */
export const UNREAD_LINE = 'This chapter is printed on confirmation by the promoters.';

/** A run of the tree's words as plain text; a break inside a cell or a line reads as a middle dot. */
export const textOf = (spans: Span[] | undefined): string =>
  (spans ?? []).map((s) => (s.t === 'br' ? ' · ' : s.s)).join('').replace(/\s+/g, ' ').trim();

/** A cell's lines, split where the tree breaks it ("Written order", "A dated order, with a quantity"). */
const partsOf = (spans: Span[] | undefined): string[] => {
  const out = [''];
  for (const s of spans ?? []) if (s.t === 'br') out.push(''); else out[out.length - 1] += s.s;
  return out.map((x) => x.replace(/\s+/g, ' ').trim());
};

/** The number a printed figure shows ("₹18.00 lakh", "−53.86", "70.2%", "2.31"), only to size a bar: NaN when none. */
export const shown = (t: string): number => {
  const m = t.replace(/,/g, '').replace(/−/g, '-').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
};

type Pic = Extract<TreeBlock, { kind: 'table' | 'picture' }>;
const kindOf = (r: TreeRow): RowKind | undefined => (r.kind === 'head' ? 'head' : r.kind === 'total' ? 'total' : r.kind === 'mark' ? 'total' : undefined);

/** A table of the tree, its first column the names (a blank head stays blank: "Particulars" over each of five ratio tables on a page is a word said again, REP1); `exact` puts the engine's number behind each figure the page shows. */
function tableOf(b: Pic, exact?: ExactTable): Table {
  const head = b.head.map(textOf), wide = head.length > 4;
  // A column of words after the first (how a facility is repaid) is set as words: left-aligned, wrapped, with the room the
  // figures leave, so the table runs the page's width. Unset, it stood as wide as its head and broke a sentence a word a
  // line (UX-81.1). A column that holds a bare figure in any row is a figure column with a note (the cases' lowest cash).
  const long = (i: number) => b.rows.some((r) => textOf(r.cells[i]).length > 24), figured = (i: number) => b.rows.some((r) => /^[−-]?\d[\d,.]*%?$/.test(textOf(r.cells[i])));
  // The quotations' supplier and number, and the charge on each security, are words however short (REPORT37-W3).
  const worded = (i: number) => (b.name === 'quotes' && (i === 1 || i === 2)) || (b.name === 'security' && i === 1);
  const columns = head.map((label, i) => (i > 0 && worded(i) ? { label, wrap: 1 } : i === 0 ? { label: COLUMN_HEADS[label] ?? label, wrap: wide ? 1 : 1.4 }
    : head.length <= 3 ? (long(i) ? { label, wrap: 1 } : { label }) : long(i) && !figured(i) ? { label, wrap: 2 } : { label }));
  const rows: Row[] = b.rows.map((r) => {
    // The ratios' names keep how each reads; what each means is said once, under its working in the ratios annexure.
    const said = (c: Span[] | undefined, i: number) => { if (b.name !== 'ratios' || i) return textOf(c); const p = partsOf(c); return [p[0], p[1], ...p.slice(3)].filter(Boolean).join(' · '); };
    // A count of days says its unit once, in the row's name (Stock days), never in every cell (CLAUDE.md 26; Rahul, 22-12-2026).
    const bare = (t: string, i: number) => (b.name === 'ratios' && i ? t.replace(/^(\d[\d,]*) days$/, '$1') : t);
    const cells = r.cells.map(said).map(bare).map((c, i) => (r.kind === 'head' && !i ? headingOf(c) : c)), match = exact?.rows.find((x) => x.label === cells[0]);
    return {
      cells: cells.map((text, i): Cell => {
        const n = i > 0 ? match?.n?.[i - 1] : undefined;
        if (n === undefined || !Number.isFinite(n) || !/\d/.test(text) || /%$/.test(text)) return { text };
        const two = /^\d+\.\d\d$/.test(text) && Math.abs(n) < 1000;
        // A whole number that is no rupee (the months of sales) is a count: never set in lakh (PR-37).
        return { text, figure: { value: n, kind: two ? 'ratio' : match?.fig ? 'count' : 'amount', decimals: two ? 2 : 0 } };
      }),
      ...(kindOf(r) ? { kind: kindOf(r) } : {}),
    };
  });
  return { columns, rows, ...(wide ? { size: 'small' as const } : {}), freeze: 1 };
}

/** The cases' "4.65 · 4.34 without 2036-37" as two columns, the year said once in the second's head. */
const apart = (t: Table): Table => {
  const PART = /^(−?[\d.]+) · (−?[\d.]+) without (\d{4}-\d{2})$/, at = t.columns.findIndex((_, i) => t.rows.some((r) => PART.test(r.cells[i]?.text ?? '')));
  if (at < 0) return t;
  const years = new Set(t.rows.flatMap((r) => r.cells[at]?.text.match(PART)?.[3] ?? []));
  if (years.size > 1) return t;
  // Both hold figures now, set to the right; the cell of words had asked for a column of its own share.
  const { wrap: _, ...whole } = t.columns[at], head: Column = { label: `${whole.label} without ${[...years][0]}` };
  return { ...t, columns: [...t.columns.slice(0, at), whole, head, ...t.columns.slice(at + 1)], rows: t.rows.map((r) => {
    const m = r.cells[at]?.text.match(PART);
    return { ...r, cells: [...r.cells.slice(0, at), m ? { ...r.cells[at], text: m[1] } : r.cells[at] ?? { text: '' }, { text: m ? m[2] : r.cells[at]?.text ?? '' }, ...r.cells.slice(at + 1)] };
  }) };
};
/** The cases' table on paper: its heads in the glance's own terms, short enough to stand on a line or two. */
const CASE_HEADS: Record<string, string> = { 'Lowest year’s DSCR': 'Lowest DSCR', 'DSCR over the loan': 'Average DSCR', 'Cash at the lowest year end': 'Lowest year-end cash' };

/** The level a picture's ratios are read against, as the summary's dial prints it ("Benchmark"). */
const levelsIn = (c: Composed) => {
  const dial = c.summary.find((b) => b.kind === 'picture' && b.name === 'cover-dial') as Pic | undefined;
  return (dial?.rows ?? []).map((r) => ({ label: textOf(r.cells[0]), value: textOf(r.cells[1]), level: textOf(r.cells[2]) }));
};

/** A picture drawn as a chart (the money chapters') or a drawing of words (PAPER2b); undefined for one kept as its table. */
function drawn(b: Pic, c: Composed): Block[] | undefined {
  const title = textOf(b.title), note = textOf(b.note), head = b.head.map(textOf), cells = (r: TreeRow) => r.cells.map((x) => textOf(x));
  // The lowest year is read against the one-year level, the whole loan against the average's (the dial's own two rows).
  const levels = levelsIn(c), level = levels[0]?.level ?? '', whole = levels[1]?.level || level;
  const levelRow = (label: string, value: string, lvl: string, rowNote?: string): Chart['rows'][number] =>
    ({ label, values: [shown(value), shown(lvl)], texts: [value, `Benchmark ${lvl}`], ...(shown(value) < shown(lvl) ? { tight: true } : {}), ...(rowNote ? { note: rowNote } : {}) });
  const levelChart = (rows: Chart['rows']): Block => ({ kind: 'chart', chart: { kind: 'level', title, unit: 'Times', decimals: 2, names: ['DSCR', 'Benchmark'], tightName: 'below the benchmark', rows } });
  const under = note ? [{ kind: 'text', text: note, small: true } as Block] : [];
  // UX-43.10: a picture whose head says lakh (the composer's `lk`) stays in the composer's own lakh figures, unless its
  // largest reaches a crore: then in crore, the unit said once in its head, its figures read back to rupees only to be
  // written shorter, never worked anew. Never finer than the lakh figures it reads (no thousand from a lakh to two places).
  const inLakh = /lakh/i.test(head[0] ?? ''), money = (c: Chart, tail = ''): Chart => {
    if (!inLakh) return c;
    const s = inShort({ ...c, rows: c.rows.map((r) => ({ ...r, values: [r.values[0] * LAKH, r.values[1] * LAKH] as [number, number] })) }, tail);
    return s.scale === CRORE ? s : c;
  };
  switch (b.name) {
    case 'cover-dial':
      return [levelChart(b.rows.map((r) => { const [l, v, lv] = cells(r); return levelRow(l, v, lv); })), ...under];
    case 'cover-by-year': {
      if (!level) return undefined;
      // The last column is the whole loan (and the part-year row only fills it): read against the average's level.
      const last = head.length - 2;
      const rows = b.rows.flatMap((r) => { const v = cells(r); return head.slice(1).flatMap((col, i) => (v[i + 1] ? [levelRow(i === last && r !== b.rows[0] ? v[0] : col, v[i + 1], i === last ? whole : level)] : [])); });
      return [levelChart(rows), ...under];
    }
    case 'three-cases': {
      if (!level) return undefined;
      // Each case named once above its years (REP1), never "Worse, 2027-28" on every row.
      const rows = b.rows.flatMap((r) => { const v = cells(r); return head.slice(1).flatMap((fy, i) => (v[i + 1] ? [{ ...levelRow(fy, v[i + 1], level), group: v[0] }] : [])); });
      return [levelChart(rows), ...under];
    }
    case 'sales-breakeven': {
      const [sales, need, share] = b.rows.map(cells);
      if (!sales || !need) return undefined;
      const rows = head.slice(1).flatMap((fy, i): Chart['rows'] => (sales[i + 1] && need[i + 1]
        ? [{ label: fy, values: [shown(sales[i + 1]), shown(need[i + 1])], texts: [sales[i + 1], need[i + 1]], ...(share?.[i + 1] ? { note: share[i + 1] } : {}) }] : []));
      const tail = share ? `; beside each year, ${share[0].toLowerCase()}` : '';
      return [{ kind: 'chart', chart: money({ title, unit: `${head[0]}${tail}`, names: [sales[0], need[0]], tightName: '', rows }, tail) }, ...under];
    }
    case 'months-cover': {
      // TIERS, the Professional report: each month's cash against what falls due, on one scale (the years' cover chart's
      // drawing, without a level: a month has no benchmark). A month whose cash is below its due is marked.
      const [cash, due] = b.rows.map(cells);
      if (!cash || !due) return undefined;
      const rows = head.slice(1).flatMap((m, i): Chart['rows'] => (cash[i + 1] && due[i + 1]
        ? [{ label: m, values: [shown(cash[i + 1]), shown(due[i + 1])], texts: [cash[i + 1], due[i + 1]], ...(shown(cash[i + 1]) < shown(due[i + 1]) ? { tight: true } : {}) }] : []));
      return [{ kind: 'chart', chart: money({ kind: 'cover', title, unit: head[0], names: [cash[0], due[0]], tightName: 'short of what is due', rows }) }, ...under];
    }
    default: {
      const d = drawingOf(b);
      return d && [{ kind: 'drawing', drawing: d, plain: [...(title ? [{ kind: 'heading', text: title } as Block] : []), { kind: 'table', table: tableOf(b) }] }, ...under];
    }
  }
}

/** The longest a timeline is drawn across, in months: a longer one prints as its table. */
const MONTHS_ACROSS = 24;

/**
 * The words-only pictures as drawings (SPEC4's chapters 3 to 5): the steps as a flow, the buyers by how firm they are,
 * the months to the first sale, and the price bands on one scale. Every word is the tree's; the months and prices are
 * read back only to place a bar, and a picture whose words cannot be read is kept as its table.
 */
function drawingOf(b: Pic): Drawing | undefined {
  const title = textOf(b.title), parts = (r: TreeRow, i: number) => partsOf(r.cells[i]);
  switch (b.name) {
    case 'process':
      return { kind: 'flow', title, steps: b.rows.map((r) => {
        const [does, ...flag] = r.cells.slice(1).flatMap((c) => partsOf(c));
        return { name: textOf(r.cells[0]), does: does ?? '', ...(flag.length ? { flag: flag.join(' · ') } : {}), ...(r.kind === 'mark' ? { mark: true } : {}) };
      }) };
    case 'buyers-by-firmness': {
      const levels: Extract<Drawing, { kind: 'firmness' }>['levels'] = [];
      for (const r of b.rows) {
        const [name, ...means] = parts(r, 0), card = { who: textOf(r.cells[1]), said: textOf(r.cells[2]), date: textOf(r.cells[3]) };
        const at = levels.find((l) => l.name === name);
        if (at) at.cards.push(card); else levels.push({ name, means: means.join(' · '), cards: [card] });
      }
      if (levels.length > 5) return undefined;
      return { kind: 'firmness', title, ...(b.axis ? { axis: [textOf(b.axis[0]), textOf(b.axis[1])] as [string, string] } : {}), levels };
    }
    case 'timeline': {
      // The first row (the loan first drawn) and the mark (the first sale) are days, as dots; the owners' steps, bars.
      let prev: Month | undefined;
      const read = b.rows.map((r, i) => {
        const when = textOf(r.cells[0]), ms = monthsOf(when, prev);
        if (ms.length) prev = ms[ms.length - 1];
        const at = ms.length && ms[ms.length - 1] >= ms[0] ? [ms[0], ms[ms.length - 1]] as [Month, Month] : undefined;
        return { label: textOf(r.cells[1]), when, at, event: i === 0 || r.kind === 'mark', mark: r.kind === 'mark' };
      });
      const first = read[0]?.at, last = read[read.length - 1]?.at;
      if (!first || !last) return undefined;
      const from = Math.min(...read.flatMap((r) => (r.at ? [r.at[0]] : []))), to = Math.max(...read.flatMap((r) => (r.at ? [r.at[1]] : [])));
      if (to - from + 1 > MONTHS_ACROSS) return undefined;
      const months = Array.from({ length: to - from + 1 }, (_, i): [string, string] => { const [m, y] = monthName(from + i); return [m, i === 0 || m === 'Jan' ? y : '']; });
      return { kind: 'timeline', title, months, rows: read.map(({ at, event, mark, ...r }) => ({ ...r, ...(at ? { at: [at[0] - from, at[1] - from] as [number, number] } : {}), ...(event ? { event } : {}), ...(mark ? { mark } : {}) })) };
    }
    case 'price-ladder': {
      // Every band and mark must read, in one unit, or the ladder is its table: a bar in the wrong place says a wrong price.
      const bands = b.rows.filter((r) => r.kind !== 'mark'), marks = b.rows.filter((r) => r.kind === 'mark');
      const read = (r: TreeRow) => priceOf(textOf(r.cells[1]));
      const prices = [...bands, ...marks].map(read);
      if (!bands.length || prices.some((x) => !x) || new Set(prices.map((x) => (x as Price).unit)).size > 1) return undefined;
      const markPrices = marks.map(read) as Price[];
      if (markPrices.some((x) => x.open || x.lo !== x.hi)) return undefined;
      return {
        kind: 'bands', title,
        rows: bands.map((r, i) => { const x = prices[i] as Price; return { label: textOf(r.cells[0]), how: textOf(r.cells[2]), text: textOf(r.cells[1]), lo: x.lo, hi: x.hi, ...(x.open ? { open: true } : {}) }; }),
        marks: marks.map((r, i) => ({ label: textOf(r.cells[0]), text: textOf(r.cells[1]), value: markPrices[i].lo })),
      };
    }
    default:
      return undefined;
  }
}

/** One block of the tree as the paper's blocks, its words and figures whole. */
function blocksOf(b: TreeBlock, c: Composed, exact?: Record<string, ExactTable>): Block[] {
  const heading = (t: Span[] | undefined, no?: string): Block[] => { const s = headingOf(textOf(t)); return s ? [{ kind: 'heading', text: no ? `${no} ${s}` : s }] : []; };
  // The break-even picture opens its own block of the chapter, as an issued report heads it.
  if (b.kind === 'picture' && b.name === 'sales-breakeven') return [{ kind: 'heading', text: 'Break-even and project returns' }, ...(drawn(b, c) ?? blocksOf({ ...b, kind: 'table' } as TreeBlock, c, exact))];
  switch (b.kind) {
    case 'para': {
      const kick = textOf(b.kick), body = textOf(b.spans);
      return [...heading(b.title), ...heading(b.head), ...(body ? [{ kind: 'text', text: kick ? `${kick} ${body}` : body } as Block] : [])];
    }
    case 'list': {
      // A list with nothing in it prints nothing, its heading too: an empty "Still to be done" reads as a gap in the paper.
      const items = b.items.map((i) => textOf(i.spans)).filter(Boolean);
      if (!items.length) return [];
      const plain: Block[] = [...heading(b.title), { kind: 'list', items }];
      // The photographs: a frame for each, its caption and the line under it, as SPEC4's Annex B.
      if (/^photos@/.test(b.piece)) return [{ kind: 'drawing', drawing: { kind: 'frames', title: textOf(b.title), items: b.items.map((i) => { const [caption, ...note] = partsOf(i.spans); return note.length ? { caption, note: note.join(' · ') } : { caption: '', note: caption }; }).filter((i) => i.caption || i.note) }, plain }];
      return plain;
    }
    case 'facts': {
      const pairs = b.rows.map(([k, v]) => [textOf(k), textOf(v)] as [string, string]).filter(([k]) => k);
      return pairs.length ? [...heading(b.title), { kind: 'pairs', pairs }] : [];
    }
    case 'picture': {
      const drawing = drawn(b, c);
      if (drawing) return drawing;
    }
    // falls through: a picture not drawn yet prints as its table, every row of it
    case 'table': {
      // A table with no rows prints nothing (its heading, header and note too), as a list with no items.
      if (!b.rows.some((r) => r.cells.some((x) => textOf(x)))) return [];
      const no = b.no && !b.name ? b.no : undefined, note = textOf(b.note);
      return [...heading(b.title, no), { kind: 'table', table: tableOf(b, no ? exact?.[no] : undefined) }, ...(note ? [{ kind: 'text', text: note, small: true } as Block] : [])];
    }
  }
}

/** For the PDF and the Word copy alone, and for the Excel copy alone (doc.ts `paper`, `again`): a block already kept to
 *  the other copy is left out, so a twin never falls out of both. */
const paperOnly = (bs: Block[]): Block[] => bs.filter((b) => !b.again).map((b) => ({ ...b, paper: true as const }));
const inExcel = (bs: Block[]): Block[] => bs.filter((b) => !b.paper).map((b) => ({ ...b, again: true as const }));

/** The Excel copy's sheet of ratio workings (D-DOC-40), and the line in the ratios' annexure that points to it. */
export const WORKINGS = { name: 'Ratio Workings', title: 'Ratio workings',
  note: 'Totals and ratios on this sheet are formulas.',
  see: 'The line-by-line computation of each ratio is on the sheet Ratio Workings.' };
/**
 * A ratio's working as the sheet holds it: the engine's printed figures as numbers, each side's total a sum of its lines
 * and the ratio its top over its bottom, written as proofs (doc.ts, `Proof`) only where the printed figures bear them out.
 */
function workedOut(t: Table): Table {
  const num = (text: string) => { const s = text.replace(/\u2212/g, '-').replace(/,/g, ''); return /^-?\d+(\.\d\d)?%?$/.test(s) ? Number(s.replace('%', '')) : undefined; };
  const rows: Row[] = t.rows.map((r) => ({ ...r, cells: r.cells.map((c, i): Cell => {
    const n = i ? num(c.text) : undefined, ratio = /\.\d\d%?$/.test(c.text);
    return n === undefined ? c : { text: c.text, figure: { value: n, kind: ratio ? 'ratio' : 'amount', decimals: ratio ? 2 : 0 } };
  }) }));
  const cut = rows.findIndex((r) => r.kind === 'head'), last = rows.length - 1;
  if (cut < 1 || last < cut + 1) return { ...t, rows };
  const v = (row: number, col: number) => rows[row].cells[col]?.figure?.value;
  // A side of more than one line ends in its total: the sum of the lines over it.
  const total = (from: number, to: number) => {
    if (to - from < 1 || rows[to].kind !== 'total') return;
    rows[to] = { ...rows[to], cells: rows[to].cells.map((c, col): Cell => {
      const lines = Array.from({ length: to - from }, (_, k) => v(from + k, col));
      return col && c.figure && lines.every((x) => x !== undefined) && lines.reduce((s: number, x) => s + x!, 0) === c.figure.value
        ? { ...c, proof: { terms: lines.map((_, k) => ({ row: from + k, sign: 1 as const })) } } : c;
    }) };
  };
  total(0, cut - 1); total(cut + 1, last - 1);
  rows[last] = { ...rows[last], cells: rows[last].cells.map((c, col): Cell => {
    const top = v(cut - 1, col), bottom = v(last - 1, col), pct = /%$/.test(c.text);
    if (!col || !c.figure || top === undefined || !bottom) return c;
    return ((top / bottom) * (pct ? 100 : 1)).toFixed(2) === c.figure.value.toFixed(2) ? { ...c, proof: { ratio: { top: { row: cut - 1 }, bottom: { row: last - 1 }, ...(pct ? { pct: true as const } : {}) } } } : c;
  }) };
  return { ...t, rows };
}

/** The annexures' unit on paper, and the one line that says so (Rahul, 22-12-2026, D-DOC-41). */
const LAKH_HEAD = '₹ lakh';
export const ROUNDING_NOTE = 'Annual statements are in ₹ lakh, rounded to two decimals; exact rupee totals are in the Excel workbook.';
const RUPEES = /^[−-]?[\d,]+$/;
/**
 * A statement in ₹ lakh to two places, for the paper: each amount is the engine's exact figure behind its cell, or the
 * rupees printed where the cell holds none, written shorter by the composer's own form (`lakhFigure`) and never worked
 * anew; a ratio or a per cent stays as printed. The Excel copy keeps the statement in rupees.
 */
function inLakhs(t: Table): Table {
  const cell = (c: Cell, i: number): Cell => {
    if (!i) return c;
    if (c.figure?.kind === 'amount') return { text: lakhFigure(c.figure.value) };
    if (!c.figure && RUPEES.test(c.text)) return { text: lakhFigure(Number(c.text.replace(/,/g, '').replace('−', '-'))) };
    return { text: c.text };
  };
  return { ...t, columns: t.columns.map((col, i) => (i ? col : { ...col, label: LAKH_HEAD })), rows: t.rows.map((r) => ({ ...r, cells: r.cells.map(cell) })) };
}
/** A statement in rupees as its two copies: the rupees for the Excel copy, the lakh for the paper. */
const lakhTwin = (b: Block): Block[] => (b.kind === 'table' && b.table.columns[0]?.label === 'Rupees' && !b.again && !b.paper
  ? [{ ...b, again: true as const }, { ...b, paper: true as const, table: inLakhs(b.table) }] : [b]);

/** Each ratio's working as the engine's data words it for the report (engine/data/ratio-set.json, ratios.json), by its name. */
const HOWS = new Map(SET_IDS.map((id) => { const w = ratioWords(id, 'report'); return [w.label, w.how.replace(/, at each year's end$/, '')] as [string, string]; }));

/** What the chapters hand to the annexures (D-DOC-41): the ratios' one table on paper, each ratio's working under it, and the return's equations. */
interface Moved { ratios: Block[]; hows: [string, string][]; returns?: [string, string][]; more?: [string, string][] }

/**
 * A strip of figures set as a table on paper (D-DOC-41): each figure's name, the figure and what it is read against on
 * one line, where tiles one under another took a third of a page.
 */
const figuresTable = (blocks: Block[], title: string): Block[] => {
  const items = blocks.flatMap((b) => (b.kind === 'figures' ? b.items : []));
  if (!items.length) return blocks;
  return [{ kind: 'heading', text: title }, { kind: 'table', table: { columns: [{ label: 'Particulars', wrap: 1 }, { label: 'Value', wrap: 1 }, { label: 'Remarks', wrap: 1.4 }],
    rows: items.map((f) => ({ cells: [{ text: f.label }, { text: f.value }, { text: [f.level, f.note].filter(Boolean).join('; ') }] })) } },
    ...blocks.filter((b) => b.kind !== 'figures' && b.kind !== 'heading')];
};

/** The heading over the measures beside the DSCR (the ISCR, the headroom, how far cash can fall), on paper. */
const READINGS = 'Other coverage measures';
/**
 * The cover's readings beside the chart they read (D-DOC-41): the chart of the DSCR by year and its line on the left, the
 * readings on the right as names and what each reads, where the two one under the other took most of a page. The Excel
 * copy keeps the chart and its line as they were.
 */
const besideChart = (blocks: Block[]): Block[] => {
  const ci = blocks.findIndex((b) => b.kind === 'chart' && !b.again && b.chart.kind === 'level' && !b.chart.rows.some((r) => r.group));
  const hi = blocks.findIndex((b) => b.paper && b.kind === 'heading' && b.text === READINGS), table = blocks[hi + 1];
  if (ci < 0 || hi < ci || table?.kind !== 'table') return blocks;
  const line = blocks[ci + 1]?.kind === 'text' && (blocks[ci + 1] as Extract<Block, { kind: 'text' }>).small ? [blocks[ci + 1]] : [];
  const drawn = [blocks[ci], ...line];
  const read: Block = { kind: 'table', table: { columns: [{ label: 'Measure', wrap: 1 }, { label: 'Value', wrap: 1.4 }],
    rows: table.table.rows.map((r) => ({ cells: [r.cells[0], { text: [r.cells[1]?.text, r.cells[2]?.text].filter(Boolean).join(', ') }] })) } };
  // The chart's line of small words says what the chapter's opening lines said (the 1.25 and the 1.50): on paper once, there.
  const side: Block = { kind: 'side', paper: true, split: 1, plain: [blocks[ci], { kind: 'heading', text: READINGS }, read] };
  return blocks.flatMap((b, i): Block[] => (i === ci ? [side, ...inExcel(drawn)] : drawn.includes(b) || i === hi || i === hi + 1 ? [] : [b]));
};

/** Under the paper's table of ratios: where its figures come from and what its marks mean. */
export const RATIOS_NOTE = 'Each ratio is computed from the projected statements in the annexures. A benchmark commonly applied to a new loan is stated beside the ratio; a year short of it is marked ↓ (↑ where the benchmark is a maximum).';
/**
 * The paper's table of ratios: each ratio's name alone, on one line, and its benchmark in a column of its own (≥ 1.10).
 * How each reads (Meets, Steady) stays on the page and in the Excel copy; a note a name carried goes into `notes`.
 */
const benchmarked = (t: Table, notes: string[]): Table => ({ ...t,
  columns: [t.columns[0], { label: 'Benchmark' }, ...t.columns.slice(1)],
  rows: t.rows.map((r) => {
    if (r.cells.length <= 1) return r;
    const [name, reading = '', ...rest] = (r.cells[0]?.text ?? '').split(' · ');
    const m = /benchmark (at least|at most|≥|≤) (\S+)/.exec(reading);
    for (const n of rest) if (!notes.includes(`${name}: ${n}`)) notes.push(`${name}: ${n}`);
    return { ...r, cells: [{ ...r.cells[0], text: name }, { text: m ? `${m[1] === 'at least' || m[1] === '≥' ? '≥' : '≤'} ${m[2]}` : '' }, ...r.cells.slice(1)] };
  }) });

/** A strip of formulas: each name and its working on a line, in fine type. */
const formulas = (label: string, pairs: [string, string][]): Block => ({ kind: 'table', table: { fine: true,
  columns: [{ label, wrap: 1 }, { label: 'Basis of computation', wrap: 2.6 }], rows: pairs.map(([k, v]) => ({ cells: [{ text: k }, { text: v }] })) } });

/** The guarantee fee's source is said where the guarantee is, with the proposed facilities (UX-76.4c, document.ts
 *  `feeSource`): on paper the basis keeps neither its heading nor its list. */
const leanFee = (bs: Block[]): Block[] => bs.filter((b, i) => {
  const fee = (x?: Block) => x?.kind === 'heading' && /^Guarantee fee: /.test(x.text);
  return !fee(b) && !(b.kind === 'list' && fee(bs[i - 1]));
});
/** The project return's cash flows say their unit over the table, as every statement does (UX-76.4c). */
const inRupees = (b: Block): Block => (b.kind === 'table' && !b.table.unit && b.table.columns.some((c) => c.label === '₹')
  ? { ...b, table: { ...b.table, unit: 'Amounts in rupees', columns: b.table.columns.map((c) => (c.label === '₹' ? { ...c, label: 'Amount' } : c)) } } : b);

/** The paper: the tree's cover with the contents at its foot, Project at a glance, the chapters run on from one fresh
 *  page and the annexures from another (D-DOC-41: three breaks, each exhibit in one home). */
export function paperFromTree(c: Composed, meta: PaperMeta): Doc {
  const [front, ...coverRest] = c.cover;
  const facts = front?.kind === 'facts' ? front.rows.map(([k, v]) => [textOf(k), textOf(v)] as [string, string]) : [];
  const name = front?.kind === 'facts' ? textOf(front.title) : '';
  const n = meta.needs.length, provisional = n ? { title: `Provisional: ${n} still needed`, text: 'The particulars awaited are listed at the head of Project at a glance. The report is to be submitted once it is complete.' } : undefined;
  const coverParas = coverRest.filter((b) => b.kind === 'para').map((b) => ({ kind: 'text', text: textOf((b as Extract<TreeBlock, { kind: 'para' }>).spans), small: true }) as Block);
  const contents = coverRest.find((b) => b.kind === 'list');
  const words: Block[] = (meta.words ?? []).flatMap(([label, text]): Block[] => [{ kind: 'heading', text: label }, { kind: 'text', text }]);
  // D-DOC-41 (Rahul, 22-12-2026), each exhibit in one home on paper: the cost and the means of finance stand side by side
  // in Project at a glance and the statements in the annexures, so a chapter prints only what those do not say. The
  // Excel copy keeps every table where it was (`inExcel`), its sheets read alone.
  const terms = meta.facilities ?? [], eq = new Map(meta.equations ?? []);
  const moved: Moved = { ratios: [], hows: [], returns: meta.returnBasis, more: meta.basisMore };
  const left = { terms: terms.length > 0, repay: (meta.repay ?? []).length > 0 };
  const tableIn = (bs: Block[]) => bs.find((x): x is Extract<Block, { kind: 'table' }> => x.kind === 'table');
  const placed = (ch: Composed['chapters'][number], b: TreeBlock): Block[] => {
    const made = blocksOf(b, c, meta.exact), t = tableIn(made);
    switch (('piece' in b && b.piece ? b.piece.split('@')[0] : '').replace(/^(table|picture)\./, '')) {
      case 'money-in-out': {
        // What the glance's two tables leave unsaid: what each cost rests on. The loan's terms follow it, unless the
        // tree prints its own table of them further down (the Professional report's).
        const upto = t ? t.table.rows.findIndex((r) => r.kind === 'head') : -1;
        const rows = (t ? (upto < 0 ? t.table.rows : t.table.rows.slice(0, upto)) : []).filter((r) => !r.kind && r.cells[2]?.text);
        const basis: Block[] = rows.length ? [{ kind: 'heading', text: 'Basis of cost estimates' },
          { kind: 'table', table: { columns: [{ label: 'Particulars', wrap: 1 }, { label: 'Basis of estimate', wrap: 1.6 }], rows: rows.map((r) => ({ cells: [r.cells[0], r.cells[2]] })) } }] : [];
        const own = ch.blocks.some((x) => x.kind === 'table' && x.name === 'facilities');
        if (!own) left.terms = false;
        return [...inExcel(made), ...paperOnly(basis), ...(own ? [] : paperOnly(terms))];
      }
      // The loan in a sentence is the facilities' block said again: the Excel copy's alone once that block prints, unless the owners reworded it.
      case 'cost.loan': return terms.length && !('mine' in b && b.mine) ? inExcel(made) : made;
      case 'facilities': {
        left.terms = false;
        const rest = terms.flatMap((x): Block[] => {
          if (x.kind === 'heading') return [];
          if (x.kind !== 'pairs') return [x];
          const pairs = x.pairs.filter(([k]) => !/^(Term loan|Working-capital limit)/.test(k));
          return pairs.length ? [{ ...x, pairs }] : [];
        });
        return [...made, ...paperOnly(rest)];
      }
      case 'sales-profit': {
        // The year's costs and profit are the statement of profit and loss, Annexure A: here, the capacity used and the sales.
        const end = t ? t.table.rows.findIndex((r) => r.kind === 'total') : -1;
        if (!t || end < 0) return made;
        const rows = t.table.rows.slice(0, end + 1), capacity = rows.some((r) => /capacity/i.test(r.cells[0]?.text ?? ''));
        return [...inExcel(made), ...paperOnly([{ kind: 'heading', text: capacity ? 'Capacity utilisation and sales' : 'Projected sales' }, { ...t, table: { ...t.table, rows } }, ...(meta.charts?.pl ? [meta.charts.pl] : [])])];
      }
      case 'cases': {
        // What the owner would do in a worse case prints only where the story says it, and then shares the width with the
        // cases' names, so neither column stands a word wide; a lone "As planned" under no head is no column (D-DOC-41).
        if (!t) return made;
        const last = t.table.columns.length - 1, said = t.table.rows.filter((r) => r.cells[last]?.text).length > 1;
        const columns = t.table.columns.map((col, i) => ({ ...col, label: CASE_HEADS[col.label] ?? col.label, ...(i === last && said ? { wrap: 1 } : {}) }));
        const cut = said ? { ...t.table, columns } : { ...t.table, columns: columns.slice(0, last), rows: t.table.rows.map((r) => ({ ...r, cells: r.cells.slice(0, last) })) };
        // The average without the last part year is a column of its own, never a second figure crowded into the average's
        // cell, where it broke over three lines (PR-37).
        const table = apart(cut);
        return made.map((x) => (x === t ? { ...t, table } : x));
      }
      case 'reading.dscr': left.repay = false; return [...made, ...paperOnly(figuresTable(meta.repay ?? [], READINGS))];
      // The basis of the projections: what, its value and its evidence share the width evenly, so no cell stands a word wide.
      case 'assumptions': return made.map((x) => (x.kind === 'table' && x.table.columns.length === 3 ? { ...x, table: { ...x.table, columns: x.table.columns.map((col, i) => ({ ...col, wrap: i ? 1.25 : 1 })) } } : x));
      // The page's own DSCR chart takes this chart's place on paper (UX-96.3); the Excel copy keeps both.
      case 'cover-by-year': return meta.charts?.dscr ? [meta.charts.dscr, ...inExcel(made)] : made;
      // The working of the cover is Annexure D, whole; the chapter keeps the chart and its reading.
      case 'cash-for-loan': return inExcel(made);
      case 'ratios': {
        // One table of ratios on paper, in its annexure, each ratio's working under it as the engine's data words it.
        if (b.kind === 'table') for (const r of b.rows) {
          const label = partsOf(r.cells[0])[0], how = eq.get(label) ?? eq.get(label.split(',')[0]) ?? HOWS.get(label);
          if (r.kind !== 'head' && how) moved.hows.push([label, how]);
        }
        const notes: string[] = [];
        moved.ratios.push(...paperOnly(made.filter((x) => x.kind !== 'heading').map((x): Block => (x.kind === 'table' ? { ...x, table: benchmarked(x.table, notes) }
          : x.kind === 'text' && /Under its name/.test(x.text) ? { ...x, text: [RATIOS_NOTE, ...notes.map((n) => `${n}.`)].join(' ') } : x))));
        return inExcel(made);
      }
      default: return made;
    }
  };
  // UX-46.4: a chapter with nothing to say from the answers is not printed: no page with only its title.
  const chapterParts: Part[] = c.chapters.filter((ch) => meta.unread?.includes(ch.id) || ch.blocks.length > 0 || (ch.id === 'what' && words.length > 0)).map((ch) => {
    const title = CHAPTER_TITLES[ch.id] ?? textOf(ch.title), annex = /^[A-Z]$/.test(ch.no), section = annex ? `Annex ${ch.no}. ${title}` : `${ch.no}. ${title}`;
    const unread = meta.unread?.includes(ch.id), own = besideChart(ch.blocks.flatMap((b) => placed(ch, b)));
    const blocks: Block[] = [{ kind: 'title', text: section, small: true }, ...(unread ? [{ kind: 'text', text: UNREAD_LINE } as Block] : own)];
    // The words the owners ticked as true are confirmed by that tick: they print even while the chapter's own words wait.
    if (ch.id === 'what' && words.length) blocks.push({ kind: 'heading', text: headingOf('In the owners’ own words') } as Block, ...words);
    // The record says how this paper was made, not what the owners say: it prints whether or not its chapter is confirmed,
    // under its unread line while the chapter waits.
    const isRecord = (b: Block) => b.kind === 'heading' && b.text === 'Basis of preparation', is = blocks.findIndex(isRecord);
    if (meta.record && (is >= 0 || own.some(isRecord))) blocks.splice(is >= 0 ? is + 2 : 2, 0, { kind: 'text', text: meta.record, small: true });
    return { name: annex ? `Annex ${ch.no}` : `${ch.no} ${title}`.slice(0, 31), section, blocks };
  });
  // REV46: one At a glance on pages 1 and 2, the case then the findings; the tree's summary closes the findings with only
  // what it alone says, in its favour and to watch. Its request, first year, money and dial repeat the head's figures and
  // the bars above, and its list of what is still to be done is Chapter 13's: each said once (UX-46.5).
  // §3A: the two lists stand as one, under a neutral heading, the facts as they are.
  const said = c.summary.filter((b) => /^summary\.(favour|watch)@/.test(b.piece)).flatMap((b) => blocksOf(b, c, meta.exact));
  const observed = said.flatMap((b) => (b.kind === 'list' ? b.items : []));
  const ownWords: Block[] = observed.length ? [{ kind: 'heading', text: 'Key observations' }, { kind: 'list', items: observed }] : [];
  // The verdict in words straight under the benchmarks it reads, before the bars.
  const found = meta.findings ?? [], at = found.findIndex((b) => b.kind === 'tests') + 1;
  // A report with no chapter to carry them (none composed yet) keeps the terms and the readings in the glance.
  const stray = paperOnly([...(left.terms ? terms : []), ...(left.repay ? meta.repay ?? [] : [])]);
  // The findings join the glance on paper, one page under one title (`joins`); the Excel copy keeps them a sheet.
  const glance: Part[] = [
    { name: 'Project at a glance', section: 'Project at a glance', onePage: true, blocks: [{ kind: 'title', text: 'Project at a glance', small: true },
      ...(n ? [{ kind: 'box', title: `Provisional: ${n} still needed`, items: meta.needs } as Block] : []), ...(meta.glance ?? [])] },
    { name: 'Financial summary', section: 'Financial summary', joins: true, blocks: [{ kind: 'title', text: 'Financial summary', small: true },
      ...found.slice(0, at), ...ownWords, ...found.slice(at), ...stray] },
  ];
  const heading = contents?.kind === 'list' ? textOf(contents.title) || 'Contents' : 'Contents';
  // Three breaks only (D-DOC-41): after the cover, after Project at a glance and before the annexures. Every other part
  // runs on under the one before.
  let chapter = false, annexure = false;
  // The last chapter ends with the declaration and its place to sign: the annexures never start close under it.
  const every = annexures(chapterParts, meta.more ?? [], moved), ordered = every.filter((p) => !p.sheetOnly), close = ordered.map((p) => /^Annexure /.test(p.name)).lastIndexOf(false);
  const body = ordered.map((p, at): Part => {
    const isAnnexure = /^Annexure /.test(p.name), first = isAnnexure ? !annexure : !chapter;
    if (isAnnexure) annexure = true; else chapter = true;
    const { flow: _flow, ...rest } = p;
    return { ...rest, ...(first ? {} : { flow: true }), ...(at === close && !n ? { ends: true as const } : {}) };
  });
  return {
    title: meta.title, header: meta.header, footer: meta.footer,
    ...(n ? { mark: 'Provisional' } : {}), ...(meta.author ? { author: meta.author } : {}), creator: meta.creator, compact: true,
    workbookNote: 'Each cell holds the report’s figure as printed; the statements in Annexures A to C hold the exact figures in whole rupees. ' + PROOFS_NOTE,
    parts: [
      { name: 'Cover', blocks: [
        // The cover's key figures and particulars are set by the report (document.ts): Rahul, 22-12-2026, over D-UX-437.
        // Its notes and the contents stand on the cover itself on paper; the Excel copy keeps them as its own rows.
        { kind: 'cover', kicker: 'Detailed project report', title: name || 'Project report', lines: [], facts: facts.filter(([k, v]) => v && !/request|proposal/i.test(k)), ...(provisional ? { mark: provisional } : {}),
          notes: coverParas.flatMap((b) => (b.kind === 'text' ? [b.text] : [])), contents: heading },
        ...inExcel(coverParas),
        { kind: 'contents', title: heading, again: true },
      ] },
      ...glance, ...body, ...every.filter((p) => p.sheetOnly),
    ],
  };
}

/** The annexures in the order an issued report sets them, each its title and two lines on what it holds (§3B): the
 *  statements, the ratios read from them, then the working capital, the security and, last, the loan month by month. */
const ANNEXURES = [
  { key: 'pl', title: 'Projected statement of profit and loss', note: 'Income, costs and profit for each projected year.' },
  { key: 'bs', title: 'Projected balance sheet', note: 'Assets, liabilities and net worth at the end of each financial year.' },
  { key: 'cf', title: 'Projected cash flow statement', note: 'Cash inflows and outflows for each year, with the closing cash balance.' },
  { key: 'ds', title: 'Debt service coverage computation', note: 'Cash available for debt service and debt service, year-wise, followed by the interest service coverage ratio.' },
  { key: 'ra', title: 'Projected financial ratios and basis of computation', note: 'Each ratio for every projected year, the basis of its computation and the project return (IRR and NPV).' },
  { key: 'wc', title: 'Working-capital assessment', note: 'Working-capital requirement for each year, the promoters’ margin and the limit sought.' },
  { key: 'se', title: 'Security and net worth', note: 'Collateral offered in addition to the project assets, and the promoters’ net worth.' },
  { key: 'tl', title: 'Term loan repayment schedule', note: 'Repayment of the term loan year-wise, then month-wise from first disbursement to the last instalment.' },
] as const;
/** The annexures whose statements print in ₹ lakh on paper. */
const IN_LAKH: readonly string[] = ['pl', 'bs', 'cf', 'ds', 'wc'];
const RA_HEADS = ['Computation of each ratio', 'Project return (IRR and NPV)', 'Basis of computation'];
type AnnexKey = (typeof ANNEXURES)[number]['key'];

/** The heading that opens a group, the group it opens and what it prints as (undefined: the annexure's title says it). */
const STARTS: [RegExp, AnnexKey, string | undefined][] = [
  [/^A\.1\b/, 'pl', undefined], [/^A\.2\b/, 'bs', undefined], [/^A\.3\b/, 'cf', undefined], [/^A\.4\b/, 'ds', undefined],
  [/^Interest service cover/, 'ds', 'Interest service coverage'], [/^A\.6\b/, 'wc', undefined],
  [/^A\.8\b/, 'tl', 'Annual repayment summary'], [/^A\.11\b/, 'tl', 'Monthly loan amortisation'],
  [/^(Key ratios, worked out|Computation of each ratio)$/, 'ra', 'Computation of each ratio'], [/^A\.7\b/, 'ra', 'Project return (IRR and NPV)'],
  [/^(How the figures are worked out|Basis of computation)$/, 'ra', 'Basis of computation'],
  [/^A\.9\b/, 'se', ''], [/^A\.10\b/, 'se', ''],
];

/**
 * Annex A and the page's more as Annexures A to G (§3B): each statement its own annexure from a fresh page, lettered in
 * turn with none skipped (no working capital, no F: the next moves up), the old Annex B after them. Every block moves
 * whole: nothing is dropped but a heading that only repeats its annexure's title. Mentions of the old numbers in the
 * words (A.1, Annex A) are rewritten to the new letters.
 */
function annexures(chapters: Part[], more: Part[], moved: Moved): Part[] {
  const isA = (p: Part) => !!p.section?.startsWith('Annex A.'), at = chapters.findIndex(isA);
  const annexA = at >= 0 ? chapters[at] : undefined, rest = chapters.filter((p) => !isA(p));
  const groups = new Map<AnnexKey, Block[]>(), refs = new Map<string, AnnexKey>();
  let current: AnnexKey | undefined;
  for (const b of [...(annexA?.blocks ?? []), ...more.flatMap((p) => p.blocks)]) {
    if (b.kind === 'title') continue;
    const start = b.kind === 'heading' ? STARTS.find(([re]) => re.test(b.text)) : undefined;
    if (start) {
      current = start[1];
      const no = b.kind === 'heading' ? /^(A\.\d+)\b/.exec(b.text)?.[1] : undefined;
      if (no) refs.set(no, current);
      const shown = start[2] === '' && b.kind === 'heading' ? b.text.replace(/^A\.\d+\s+/, '') : start[2];
      if (!groups.has(current)) groups.set(current, []);
      if (shown) groups.get(current)!.push({ kind: 'heading', text: shown });
      continue;
    }
    // Words before the first statement (the old annex's opening line, a sample mark) belong to no annexure.
    if (!current) continue;
    groups.get(current)!.push(b);
  }
  // The loan's year-by-year chart reads the annual summary: it sits under it, not under the monthly heading.
  const tl = groups.get('tl'), mi = tl?.findIndex((b) => b.kind === 'heading' && b.text === 'Monthly loan amortisation') ?? -1;
  if (tl && mi >= 0 && tl[mi + 1]?.kind === 'chart') [tl[mi], tl[mi + 1]] = [tl[mi + 1], tl[mi]];
  // D-DOC-41, D-DOC-27: where the loan prints month by month with each financial year's totals in it, those rows are the
  // years' one home on paper; the chart of the years, the table of years and the heading over the months are the Excel copy's.
  if (tl?.some((b) => b.paper && b.kind === 'table' && b.table.sets)) {
    const ci = tl.findIndex((b) => b.kind === 'chart');
    groups.set('tl', tl.map((b, i) => (!b.paper && (i <= ci || (b.kind === 'heading' && b.text === 'Monthly loan amortisation')) ? { ...b, again: true as const } : b)));
  }
  // A ratio's working is the Excel copy's (Rahul, 22-12-2026): the interest cover for each year stands in the table of
  // ratios, its equation in the strip under it.
  const ds = groups.get('ds'), ic = ds?.findIndex((b) => b.kind === 'heading' && b.text === 'Interest service coverage') ?? -1;
  if (ds && ic >= 0) {
    let end = ic + 1;
    while (end < ds.length && ds[end].kind !== 'heading') end++;
    groups.set('ds', [...ds.slice(0, ic), ...inExcel(ds.slice(ic, end).filter((b) => !b.paper)), ...ds.slice(end)]);
  }
  // The annual statements in ₹ lakh on paper, in rupees in the Excel copy.
  for (const k of IN_LAKH) { const g = groups.get(k as AnnexKey); if (g) groups.set(k as AnnexKey, g.flatMap(lakhTwin)); }
  // The ratios' annexure on paper: the one table of ratios, each one's working under it, then the project return with
  // its own equations; the ratio-by-ratio workings are the Excel copy's (Rahul, 22-12-2026). The Excel copy's order stays.
  const ra = groups.get('ra') ?? [];
  let work: Block[] = [];
  if (ra.length || moved.ratios.length) {
    const cut = (name: string): Block[] => {
      const i = ra.findIndex((b) => b.kind === 'heading' && b.text === name);
      if (i < 0) return [];
      let j = i + 1;
      while (j < ra.length && !(ra[j].kind === 'heading' && RA_HEADS.includes((ra[j] as Extract<Block, { kind: 'heading' }>).text))) j++;
      return ra.slice(i, j);
    };
    const comp = cut(RA_HEADS[0]), ret = cut(RA_HEADS[1]), basis = cut(RA_HEADS[2]);
    const k = basis.findIndex((b, i) => i > 0 && b.kind === 'heading'), head = k < 0 ? basis : basis.slice(0, k), tail = k < 0 ? [] : basis.slice(k);
    const own = head.flatMap((b) => (b.kind === 'pairs' ? b.pairs : []));
    const skip = new Set([...moved.hows, ...(ret.length ? moved.returns ?? [] : [])].map(([l]) => l));
    const ic = moved.hows.findIndex(([l]) => l === 'Interest cover') + 1, more = moved.more ?? [];
    const strip = [...moved.hows.slice(0, ic || moved.hows.length), ...more, ...moved.hows.slice(ic || moved.hows.length), ...own.filter(([l]) => !skip.has(l))];
    const said: Block[] = strip.length ? [formulas('Ratio', strip), ...head.filter((b) => b.kind !== 'heading' && b.kind !== 'pairs')] : [];
    const returns: Block[] = ret.length && moved.returns?.length ? [formulas('Project return', moved.returns)] : [];
    // Each ratio's working has a sheet of its own in the Excel copy (D-DOC-40), with a line here that points to it.
    work = comp.slice(1).filter((b) => !b.paper).map((b) => (b.kind === 'table' ? { ...b, table: workedOut(b.table) } : b));
    const see: Block[] = work.length ? [{ kind: 'text', text: WORKINGS.see, small: true, again: true }] : [];
    groups.set('ra', [...moved.ratios, ...paperOnly(said), ...see, ...ret.map(inRupees), ...paperOnly(returns), ...paperOnly(leanFee(tail)), ...inExcel(basis)]);
  }
  const letters = new Map<AnnexKey, string>();
  let rounded = false;
  const made: Part[] = ANNEXURES.filter((a) => groups.get(a.key)?.length).map((a) => {
    const letter = String.fromCharCode(65 + letters.size), section = `Annexure ${letter} · ${a.title}`, blocks = groups.get(a.key)!;
    letters.set(a.key, letter);
    // The unit's one line, under the first statement it applies to.
    const note: Block[] = !rounded && blocks.some((b) => b.paper && b.kind === 'table' && b.table.columns[0]?.label === LAKH_HEAD) ? [{ kind: 'text', text: ROUNDING_NOTE, small: true, paper: true }] : [];
    if (note.length) rounded = true;
    return { name: `Annexure ${letter}`, section, ...(a.key === 'ra' ? { splitStarts: true as const } : {}), blocks: [{ kind: 'title', text: section, small: true } as Block, { kind: 'text', text: a.note, small: true, again: true } as Block, ...note, ...blocks] };
  });
  // The old annexes after A (the machines, the photographs) take the next letters.
  const olds = new Map<string, string>();
  const later = rest.filter((p) => /^Annex [B-Z]\./.test(p.section ?? '')).map((p) => {
    const letter = String.fromCharCode(65 + made.length + olds.size), old = /^Annex ([B-Z])\. (.*)$/.exec(p.section!)!, section = `Annexure ${letter} · ${old[2]}`;
    olds.set(old[1], letter);
    return { ...p, name: `Annexure ${letter}`, section, blocks: p.blocks.map((b) => (b.kind === 'title' ? { ...b, text: section } : b)) };
  });
  const last = letters.size ? String.fromCharCode(64 + letters.size) : 'A';
  const say = (t: string) => t
    .replace(/\bAnnex ([B-Z])\b/g, (m, x: string) => (olds.has(x) ? `Annexure ${olds.get(x)}` : m))
    .replace(/\bAnnex A\b/g, letters.size > 1 ? `Annexures A to ${last}` : 'Annexure A')
    .replace(/\bA\.(\d+)\b/g, (m, n: string) => { const k = refs.get(`A.${n}`); return k && letters.has(k) ? `Annexure ${letters.get(k)}` : m; });
  const words = (b: Block): Block => {
    switch (b.kind) {
      case 'text': return { ...b, text: say(b.text) };
      case 'list': return { ...b, items: b.items.map(say) };
      case 'pairs': return { ...b, pairs: b.pairs.map(([k, v]) => [k, say(v)] as [string, string]) };
      case 'box': return { ...b, items: b.items.map(say) };
      default: return b;
    }
  };
  const chaptersOnly = rest.filter((p) => !/^Annex [B-Z]\./.test(p.section ?? ''));
  const sheets: Part[] = work.length ? [{ name: WORKINGS.name, section: WORKINGS.title, sheetOnly: true, blocks: [{ kind: 'title', text: WORKINGS.title, small: true }, { kind: 'text', text: WORKINGS.note, small: true }, ...work] }] : [];
  return [...chaptersOnly, ...made, ...later, ...sheets].map((p) => ({ ...p, blocks: p.blocks.map(words) }));
}
