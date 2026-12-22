/**
 * The project report's paper, made from the report factory's document tree (PAPER2a, D-DOC-24): the cover,
 * At a glance (the case, then the findings), chapters 1 to 12, Annex A (the statements, the ratios worked out, the return, the repayment) and Annex B, in
 * the tree's own order and words, written as one `Doc` that the three writers print (site/src/doc/: PDF, Excel, Word).
 *
 * Nothing here writes a sentence or works out a figure (rule 12): every word and figure is the tree's (engine/
 * report-compose.ts). The pictures are drawn from the figures the tree prints, read back from its text only to set a
 * bar's length; the Excel copy's numbers in Annex A are the engine's exact ones, from the page's own tables (`exact`).
 * A picture that is drawn keeps every figure of its table on the drawing (each row's note carries what the bars do not),
 * so the working is never cut.
 */
import type { Block as TreeBlock, Composed, Row as TreeRow, Span } from '../../../engine/report-compose';
import { inShort, type Block, type Cell, type Chart, type Doc, type Drawing, type Part, type Row, type RowKind, type Table } from '../doc/doc';
import { CRORE, LAKH } from '../../../engine/util';
import { monthName, monthsOf, priceOf, type Month, type Price } from './places';
import { CHAPTER_TITLES, COLUMN_HEADS, headingOf } from '../doc/headings';

/** A table the page shows, with the engine's exact figures (model.ts `ViewTable`), matched to Annex A's by its rows. */
export interface ExactTable { rows: { label: string; n?: (number | undefined)[] }[]; kinds?: ('amount' | 'ratio')[] }

export interface PaperMeta {
  /** On every page, top left; the footer carries the version line. */
  header: string; title: string; creator: string; author?: string;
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
   *  is" in the declaration's chapter. Never on the footer, which keeps the number, version and date (Rahul, 16-11-2026). */
  record?: string;
}
/** In place of a chapter the owners have not yet confirmed (WRITE1). */
export const UNREAD_LINE = 'This chapter is printed once the owners have read it and confirmed it.';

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
  const columns = head.map((label, i) => (i === 0 ? { label: COLUMN_HEADS[label] ?? label, wrap: wide ? 1 : 1.4 } : head.length <= 3 && b.rows.some((r) => textOf(r.cells[i]).length > 24) ? { label, wrap: 1 } : { label }));
  const rows: Row[] = b.rows.map((r) => {
    // The ratios' names keep how each reads; what each means is said once, under its working in the ratios annexure.
    const said = (c: Span[] | undefined, i: number) => { if (b.name !== 'ratios' || i) return textOf(c); const p = partsOf(c); return [p[0], p[1], ...p.slice(3)].filter(Boolean).join(' · '); };
    const cells = r.cells.map(said).map((c, i) => (r.kind === 'head' && !i ? headingOf(c) : c)), match = exact?.rows.find((x) => x.label === cells[0]);
    return {
      cells: cells.map((text, i): Cell => {
        const n = i > 0 ? match?.n?.[i - 1] : undefined;
        if (n === undefined || !Number.isFinite(n) || !/\d/.test(text) || /%$/.test(text)) return { text };
        return { text, figure: { value: n, kind: /^\d+\.\d\d$/.test(text) && Math.abs(n) < 1000 ? 'ratio' : 'amount', decimals: /^\d+\.\d\d$/.test(text) && Math.abs(n) < 1000 ? 2 : 0 } };
      }),
      ...(kindOf(r) ? { kind: kindOf(r) } : {}),
    };
  });
  return { columns, rows, ...(wide ? { size: 'small' as const } : {}), freeze: 1 };
}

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
  const levelChart = (rows: Chart['rows']): Block => ({ kind: 'chart', chart: { kind: 'level', title, unit: 'Times', names: ['DSCR', 'Benchmark'], tightName: 'below the benchmark', rows } });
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

/** The paper: the tree's cover, At a glance on two pages (the case, then the findings, closed by its summary), each chapter and annex from a new page. */
export function paperFromTree(c: Composed, meta: PaperMeta): Doc {
  const [front, ...coverRest] = c.cover;
  const facts = front?.kind === 'facts' ? front.rows.map(([k, v]) => [textOf(k), textOf(v)] as [string, string]) : [];
  const name = front?.kind === 'facts' ? textOf(front.title) : '';
  const version =facts.find(([k]) => /^report$/i.test(k))?.[1] ?? '';
  const date = facts.find(([k]) => /^date$/i.test(k))?.[1] ?? '';
  const n = meta.needs.length, provisional = n ? { title: `Provisional: ${n} still needed`, text: 'What is still needed is listed at the head of At a glance. The report is to be submitted once it is complete.' } : undefined;
  const coverParas = coverRest.filter((b) => b.kind === 'para').map((b) => ({ kind: 'text', text: textOf((b as Extract<TreeBlock, { kind: 'para' }>).spans), small: true }) as Block);
  const contents = coverRest.find((b) => b.kind === 'list');
  const words: Block[] = (meta.words ?? []).flatMap(([label, text]): Block[] => [{ kind: 'heading', text: label }, { kind: 'text', text }]);
  // UX-46.4: a chapter with nothing to say from the answers is not printed: no page with only its title.
  // The cost of the project runs on under the implementation programme, the two one break (§2); with no programme it opens its own page.
  const flows = (id: string) => FLOWS.has(id) || (id === 'cost' && c.chapters.some((x) => x.id === 'timeline' && x.blocks.length > 0));
  const chapterParts: Part[] = c.chapters.filter((ch) => meta.unread?.includes(ch.id) || ch.blocks.length > 0 || (ch.id === 'what' && words.length > 0)).map((ch) => {
    const title = CHAPTER_TITLES[ch.id] ?? textOf(ch.title), annex = /^[A-Z]$/.test(ch.no), section = annex ? `Annex ${ch.no}. ${title}` : `${ch.no}. ${title}`;
    const unread = meta.unread?.includes(ch.id), own = ch.blocks.flatMap((b) => blocksOf(b, c, meta.exact));
    const blocks: Block[] = [{ kind: 'title', text: section, small: true }, ...(unread ? [{ kind: 'text', text: UNREAD_LINE } as Block] : own)];
    // The words the owners ticked as true are confirmed by that tick: they print even while the chapter's own words wait.
    if (ch.id === 'what' && words.length) blocks.push({ kind: 'heading', text: headingOf('In the owners’ own words') } as Block, ...words);
    // The record says how this paper was made, not what the owners say: it prints whether or not its chapter is confirmed,
    // under its unread line while the chapter waits.
    const isRecord = (b: Block) => b.kind === 'heading' && b.text === 'What this report is', is = blocks.findIndex(isRecord);
    if (meta.record && (is >= 0 || own.some(isRecord))) blocks.splice(is >= 0 ? is + 2 : 2, 0, { kind: 'text', text: meta.record, small: true });
    // §2: the short narrative chapters run on under the one before; the substantive ones and every annexure start a page.
    return { name: annex ? `Annex ${ch.no}` : `${ch.no} ${title}`.slice(0, 31), section, blocks, ...(flows(ch.id) ? { flow: true } : {}) };
  });
  // REV46: one At a glance on pages 1 and 2, the case then the findings; the tree's summary closes the findings with only
  // what it alone says, in its favour and to watch. Its request, first year, money and dial repeat the head's figures and
  // the bars above, and its list of what is still to be done is Chapter 12's: each said once (UX-46.5).
  // §3A: the two lists stand as one, under a neutral heading, the facts as they are.
  const said = c.summary.filter((b) => /^summary\.(favour|watch)@/.test(b.piece)).flatMap((b) => blocksOf(b, c, meta.exact));
  const observed = said.flatMap((b) => (b.kind === 'list' ? b.items : []));
  const ownWords: Block[] = observed.length ? [{ kind: 'heading', text: 'Key observations' }, { kind: 'list', items: observed }] : [];
  // The verdict in words straight under the benchmarks it reads, before the bars.
  const found = meta.findings ?? [], at = found.findIndex((b) => b.kind === 'tests') + 1;
  const glance: Part[] = [
    { name: 'Project at a glance', section: 'Project at a glance', blocks: [{ kind: 'title', text: 'Project at a glance', small: true },
      ...(n ? [{ kind: 'box', title: `Provisional: ${n} still needed`, items: meta.needs } as Block] : []), ...(meta.glance ?? [])] },
    { name: 'Financial summary', section: 'Financial summary', blocks: [{ kind: 'title', text: 'Financial summary', small: true },
      ...found.slice(0, at), ...ownWords, ...found.slice(at)] },
  ];
  return {
    title: meta.title, header: meta.header, footer: [version && `Report ${version.replace(/^No\. /, 'no. ')}`, date].filter(Boolean).join(' · '),
    ...(n ? { mark: 'Provisional' } : {}), ...(meta.author ? { author: meta.author } : {}), creator: meta.creator,
    workbookNote: 'Each cell holds the report’s figure as printed; the statements in Annexures A to C hold the exact figures in whole rupees. There are no formulas.',
    parts: [
      { name: 'Cover', blocks: [
        // The cover's key figures and particulars are set by the report (document.ts): Rahul, 22-12-2026, over D-UX-437.
        { kind: 'cover', kicker: 'Detailed project report', title: name || 'Project report', lines: [], facts: facts.filter(([k, v]) => v && !/request/i.test(k)), ...(provisional ? { mark: provisional } : {}) },
        ...coverParas,
        { kind: 'contents', title: contents?.kind === 'list' ? textOf(contents.title) || 'Contents' : 'Contents' },
      ] },
      ...glance, ...annexures(chapterParts, meta.more ?? []),
    ],
  };
}

/** The narrative chapters that run on under the one before (§2); the rest start a page of their own. */
const FLOWS = new Set(['people', 'what', 'buyers', 'unit', 'monthly', 'risks', 'assume', 'close']);

/** The annexures in the order an issued report sets them, each its title and two lines on what it holds (§3B). */
const ANNEXURES = [
  { key: 'pl', title: 'Projected statement of profit and loss', note: 'Income, costs and profit for each projected year, in rupees.' },
  { key: 'bs', title: 'Projected balance sheet', note: 'Assets, liabilities and the owners’ funds at the end of each financial year, in rupees.' },
  { key: 'cf', title: 'Projected cash flow statement', note: 'Cash inflows and outflows for each year, with the closing cash balance.' },
  { key: 'ds', title: 'Debt service coverage computation', note: 'The cash available for debt service against the interest and instalments due each year, then the interest service cover.' },
  { key: 'tl', title: 'Term loan repayment schedule', note: 'The term loan’s repayment year by year, then month by month from the first drawal to the last instalment.' },
  { key: 'wc', title: 'Working-capital assessment', note: 'Working-capital requirement for each year, the promoters’ margin and the bank limit applied for.' },
  { key: 'ra', title: 'Projected financial ratios and basis of computation', note: 'Computation of each ratio, the project return (IRR and NPV) and the basis of computation.' },
  { key: 'se', title: 'Security and net worth', note: 'Collateral offered in addition to the project assets, and the promoters’ net worth.' },
] as const;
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
function annexures(chapters: Part[], more: Part[]): Part[] {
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
  const letters = new Map<AnnexKey, string>();
  const made: Part[] = ANNEXURES.filter((a) => groups.get(a.key)?.length).map((a) => {
    const letter = String.fromCharCode(65 + letters.size), section = `Annexure ${letter} · ${a.title}`;
    letters.set(a.key, letter);
    return { name: `Annexure ${letter}`, section, blocks: [{ kind: 'title', text: section, small: true } as Block, { kind: 'text', text: a.note, small: true } as Block, ...groups.get(a.key)!] };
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
  return [...chaptersOnly, ...made, ...later].map((p) => ({ ...p, blocks: p.blocks.map(words) }));
}
