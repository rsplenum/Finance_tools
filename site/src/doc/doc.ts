import type { CoverStyle, CoverWords, Trade } from './cover-art';
import type { Firm } from './firm';
import { glanceText, type Glance } from './glance';
import type { PlanSheet } from './plan-sheet';
import { chartFigure, chartHead, chartPer, chartScale } from '../money';
/**
 * A document to download, as plain blocks: built once from the page's words and the engine's figures, then written as a
 * PDF (pdf.ts), an Excel workbook (xlsx.ts) and a Word file (docx.ts). Nothing here computes a figure: a cell carries the
 * text shown and, for the Excel copy, the number the engine gave.
 */

/**
 * A figure as the engine gave it: an amount in rupees, a ratio, a count or a quantity (as typed), and the decimals shown.
 * The Excel copy holds `value` as a number, never a formula that works one out (D-DOC-40).
 */
export interface Figure { value: number; kind: 'amount' | 'ratio' | 'count' | 'quantity'; decimals: number }
/** A cell of the same table: its row counted from the table's first row, its column from the first; `col` left out is the cell's own column. */
export interface Ref { row: number; col?: number }
/**
 * A proof in the Excel copy (D-DOC-40): how a figure follows from figures already in its table, written as a formula with
 * the engine's figure kept beside it as the cell's value. `terms`: cells added (sign 1) and taken away (-1), a total from
 * its lines; `ratio`: one cell over another (`pct`, times 100). With `of`, a check: that cell less the terms or the
 * ratio, rounded to `places`, nil where the table adds up. Never an input, never a projection; the PDF and Word copies
 * print the figure and know nothing of it. `least`: only in a check, the lowest of the lines over it (DESK-ELIG: an
 * eligible loan is the lowest of its ceilings).
 */
export interface Proof { least?: Ref[]; terms?: (Ref & { sign: 1 | -1 })[]; ratio?: { top: Ref; bottom: Ref; pct?: true }; of?: Ref; places?: number }
export interface Cell { text: string; figure?: Figure; proof?: Proof }
/** `head` names a group of rows, a dark hairline under it; `total` and `ratio` rows are in bold under a light one (INK1). */
export type RowKind = 'head' | 'total' | 'ratio';
/** `note`: a line said beside the figures, not one of them (what the promoters’ contribution holds), set muted after its total. */
/** `check`: a row of the Excel copy's checks (proofs.ts), set muted under the table. */
export interface Row { cells: Cell[]; kind?: RowKind; note?: boolean; check?: true }
/** `wrap`: a column of words, left-aligned and wrapped, taking this share of the width the other columns leave. */
export interface Column { label: string; sub?: string; wrap?: number }
/** The first column names each row, and is repeated when the other columns are split across pages. */
/** `unit`: what its figures are in ("Amount in rupees"), said above the table at the right. */
/** `freeze`: in the Excel copy, the headings and this many columns of names stay in view as the sheet scrolls. */
export interface Table { columns: Column[]; rows: Row[]; size?: 'small'; unit?: string; freeze?: number;
  /** A strip of formulas (D-DOC-41): set at the table floor of 8.5 pt, its rows close, in the PDF and the Word copy. */
  fine?: true;
  /** The first column's share of the width (0 to 1): the same in each table of a part, so their columns line up. */
  key?: number;
  /** A long, narrow table (a loan month by month) set as two sets of its columns on a page, read down the left set and
   *  then down the right, its header over each; one set where two would print under the table floor (D-DOC-41). */
  sets?: 2;
  /** A calculation written down: its lines carry their signs (+, −) and its totals "=", however few, and it stays whole on one page. */
  sum?: true;
  /** The name of a group whose last rows go over to the next page goes with them. The eligibility's papers ask for it; the DSCR's,
   * which strand "Proposed term loan" the same way, wait for Rahul's word (ELIG-PAPER6). */
  groups?: true;
  /** On a phone's sheet, too wide to stand as a table: each row is its name over its figures, every figure under its column's head. */
  stack?: true }

/** A figure in a shaded strip: its name, the figure, the level the lender looks for (in bold) and a note under it. */
export interface KeyFigure { label: string; value: string; level?: string; note?: string }
/**
 * Two amounts a year as bars from a common start, each with its figure at its end, the tightest year shaded and named
 * (`tightName`); the same chart on the page (Bars.tsx), in the PDF, the Word copy and the Excel copy. `texts` are the
 * figures as shown; `values` the engine's, for the bars' lengths and the Excel chart's cells.
 */
export interface Chart {
  title: string; unit: string; names: [string, string]; tightName: string;
  /**
   * 'level': a ratio a row against the level looked for (DSCR-D, SPEC4's "Repayment capacity"): `values` and `texts` are the
   * ratio and its level ("Usual level 1.25"). The PDF draws one bar a row, the level as a rule across it and the figure in
   * a column of its own; the Word and Excel charts draw the ratio alone, one bar a row, the level said in the title (UX-80.2).
   * 'bars' (DESK-ELIG): one amount a row (`values[0]`) as one bar from nought, `level` a rule across every row, named with
   * its figure in `levelName` over the bars; a row's `step` makes it a waterfall: 'up' starts where the bar before ended,
   * 'down' comes off it. The Word and Excel charts draw one bar a row, the level said in the title.
   */
  kind?: 'level' | 'cover' | 'bars';
  /**
   * 'cover' (Rahul, 22-11-2026, point 5): a year's cash (`values[0]`) and what is due (`values[1]`) on one scale, the due
   * drawn inside the cash from nought, the row's ratio (`ratio`) at its end, and where the cash must reach for `level` (the
   * benchmark × the due) marked in marigold, named `levelName`. The Word and Excel charts lay the due over the cash.
   */
  level?: number; levelName?: string;
  /** In the Word and Excel charts: the values divided by `scale` (100000 for lakh) and shown to `decimals`, as `texts` are. */
  scale?: number; decimals?: number;
  /** `part`: a part year (F-1 point 7), its ratio set muted. `out`: a year the benchmark is not tested on ("not counted"):
   *  its ratio muted, no dot, and no say in the scale (UX-77.3). */
  rows: { label: string; values: [number, number]; texts: [string, string]; tight?: boolean; note?: string; ratio?: string; part?: boolean; out?: boolean; step?: 'up' | 'down';
    /** The kind of year, said once above the first row of its kind (FLOW1), never in every row. */
    group?: string }[];
}
/**
 * A chart of amounts in the Indian short form (UX-43.10): its figures in one unit chosen from its largest (money.ts
 * `chartScale`), said once in its head before `tail` ("₹ lakh, cash / due"), never on each bar; the Word and Excel charts
 * divide by the same unit and show the same places. `more`: other amounts the chart prints (a balance beside each year),
 * on the same scale; `note` writes each row's note from them. Each figure is the engine's, written shorter.
 */
export function inShort(c: Chart, tail = '', more?: { values: (number | undefined)[]; note: (text: string, i: number) => string }): Chart {
  const s = chartScale([...c.rows.flatMap((r) => r.values), ...(more?.values ?? [])]);
  return { ...c, unit: `${chartHead(s)}${tail}`, scale: chartPer(s), decimals: s.places,
    rows: c.rows.map((r, i) => {
      const extra = more?.values[i];
      return { ...r, texts: [chartFigure(r.values[0], s), chartFigure(r.values[1], s)] as [string, string], ...(more && extra !== undefined ? { note: more.note(chartFigure(extra, s), i) } : {}) };
    }) };
}

/**
 * A test against a benchmark (PAPER1f, point 2): what is tested (`label`, `sub` under it), the figure, the benchmark
 * (`target`), whether it meets it, as the engine says, and that answer in words ("Meets", "Falls short"); `n` and
 * `targetN` the engine's figures for the Excel copy. The
 * PDF draws each as a tile with a mark; the Word and Excel copies as a row of a table.
 */
/**
 * Say it once (REP1): a statement's "Less:" and "Add:" drawn as a sign before the line's name, the way the page's year card
 * reads them (YearByYear), so no table says "Less" on row after row. The data keeps the words; the PDF, the Word copy and the
 * page's paper draw the sign, past three such lines (three or fewer keep their words). The Excel copy keeps them, for the accountant's formulas and search.
 */
export const signed = (t: Table): Table => (t.sum ? { ...t, rows: t.rows.map((r) => ({ ...r, cells: [{ ...r.cells[0], text: `${r.kind === 'total' ? '= ' : ''}${r.cells[0]?.text ?? ''}`.replace(/^Less: /, '− ').replace(/^Add: /, '+ ') }, ...r.cells.slice(1)] })) } : t.rows.filter((r) => /^(Less|Add): /.test(r.cells[0]?.text ?? '')).length > 3
  ? { ...t, rows: t.rows.map((r) => (/^(Less|Add): /.test(r.cells[0]?.text ?? '') ? { ...r, cells: [{ ...r.cells[0], text: r.cells[0].text.replace(/^Less: /, '− ').replace(/^Add: /, '+ ') }, ...r.cells.slice(1)] } : r)) }
  : t);
/** A month-by-month table's bands (REP1): the holiday named once over its months, and where the instalments start. */
/** Where on the page a user changes something ("under More options", "in Expert"): never on a lender's paper (COPY3). */
const SCREEN = /More options|\b(?:in|under) Expert\b|first screen|on this page/;
/** A line for a paper, from a reason or a rule written for the page: a clause after a semicolon that tells the user where
 *  to click goes alone, a sentence that does goes whole; no closing full stop, as the builders add their own. */
export const paperLine = (t: string) => t.replace(/\.$/, '').split(/\.\s+(?=[A-Z])/)
  .map((s) => s.split(/;\s*/).filter((c) => !SCREEN.test(c)).join('; ')).filter(Boolean).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('. ');

export const HOLIDAY_BAND = 'The moratorium: no instalment', INSTALMENTS_BAND = 'Instalments';
/** A benchmark as a sign before its figure (REP1, say it once): "1.25 or more" reads "≥ 1.25", "5.00 or less" "≤ 5.00". */
export const bound = (t: string) => t.replace(/^(.+?) or more$/, '≥ $1').replace(/^(.+?) or less$/, '≤ $1');
/**
 * Say it once (REP1, docs/DESIGN.md): the tiles name their benchmark once, in this line above them, never on each tile;
 * a tile says its answer only when it falls short, the exception, and the rest stand quiet.
 */
export function testsKey(b: { items: Test[]; targetName: string }, table = false): string | undefined {
  const name = b.targetName.toLowerCase(), n = b.items.length;
  if (!b.items.every((t) => t.ok)) return table ? undefined : `Under each figure, its ${name}${shortOnTiles(b) ? '' : '; the marked ones fall short'}`;
  // §3A: an issued paper states the facts neutrally: each figure and its benchmark, never a cheer that all meet it.
  return table ? `Each figure against its ${name}` : `Under ${n === 1 ? 'the figure' : 'each figure'}, its ${name}`;
}
/** Say it once (CHECK2): more than three tiles short, their word is said once in the key and each keeps its mark alone. */
export const shortOnTiles = (b: { items: Test[] }) => b.items.filter((t) => !t.ok).length <= 3;
/** The key of tests set a line each: the benchmark beside each figure, not under it. */
export const rowsKey = (b: { items: Test[]; targetName: string }) => testsKey(b)?.replace(/^Under each figure/, 'Beside each figure').replace(/ under (each|it)$/, ' beside $1');
/** A ratio named with "÷" as a fraction: its top, its bottom and any qualifier after it ("(debt-equity)"), as the sheet draws it. */
export function fractionOf(label: string): { top: string; den: string; note?: string } | undefined {
  const m = /^(.+?)\s*÷\s*(.+?)(?:\s*(\([^)]*\)))?$/.exec(label);
  return m ? { top: m[1], den: m[2], ...(m[3] ? { note: m[3] } : {}) } : undefined;
}
export interface Test { label: string; sub?: string; value: string; n?: number; target: string; targetN?: number; ok: boolean; word: string }
/**
 * Amounts on one straight scale from nought (PAPER1f, "how much debt it can service"): one bar each, `sets` the one that
 * sets the answer (named `setsName`), and `marker` a line across them all (the amount applied for). `values` are the
 * engine's, `text` as the page shows them. In the Word and Excel copies the block is a table: `figureName` heads its figures
 * ("Amount" unless the paper names them), and a row's `plain` is its figure in the table's unit where `text` is short
 * ("1.04 crore" drawn, "1,04,00,000" under "Rupees"; UX-78.1).
 */
export interface Limits { title: string; unit: string; setsName: string; figureName?: string; rows: { label: string; value: number; text: string; plain?: string; sets?: boolean }[]; marker?: { value: number; text: string } }

/**
 * The limits' scale, for the PDF and the page's paper alike: straight from nought to a little past the largest; but when
 * one is over three times the next (or the amount asked), it runs to 1.6 times the next and that bar is cut near its end.
 */
/**
 * The limits drawn, in lakh or crore (UX-43.10): one unit for the drawing from its largest bar, said once in its head, and
 * each bar's figure short. The block keeps the full rupees: the Word and Excel copies show it as a table, and a screen
 * reader hears them.
 */
export function limitsShort(l: Limits) {
  const s = chartScale(l.rows.map((r) => r.value)), head = chartHead(s);
  return { unit: /₹$/.test(l.unit) ? l.unit.replace(/₹$/, head) : head, text: (v: number) => chartFigure(v, s) };
}

export function limitScale(l: Limits) {
  const all = [...l.rows.map((r) => r.value), l.marker?.value ?? 0].sort((a, b) => b - a), cut = all[0] > 3 * all[1] && all[1] > 0;
  const top = (cut ? all[1] * 1.6 : all[0] * 1.06) || 1;
  return { share: (v: number) => Math.max(0, Math.min(v, top)) / top, broken: (v: number) => cut && v > top };
}

/**
 * A tiered repayment drawn (UX-19.7): a block a tier side by side, its width the tier's instalments and its height its EMI,
 * on one scale from nought; a set tier filled, a worked one outlined; its surplus, where given, a line across its block.
 * The EMI is written on each block and its instalments in it. `emi` and `surplus` are the engine's, the texts as the page
 * shows them. The PDF and the Word copy draw it; the Excel copy has the tiers' rows beside it on page 1.
 */
export interface TierDrawing {
  title: string;
  /** The key under it: what filled, outlined and the line mean. */
  keys: { set: string; worked: string; surplus: string };
  rows: { label: string; count: number; countText: string; emi: number; emiText: string; set: boolean; surplus?: number; surplusText?: string }[];
}
/** The drawing's scale, for the PDF, the Word copy and the page alike: each block's start and width as shares of the
 * whole, and a height as a share of the tallest EMI or surplus. */
export function tierScale(d: TierDrawing) {
  const all = d.rows.reduce((a, r) => a + r.count, 0) || 1, top = Math.max(1, ...d.rows.flatMap((r) => [r.emi, r.surplus ?? 0]));
  let c = 0;
  return { top, height: (v: number) => Math.max(0, v) / top, blocks: d.rows.map((r) => { const from = c / all; c += r.count; return { from, width: r.count / all }; }) };
}

/**
 * A picture of words laid out (PAPER2b, after SPEC4's chapters 3 to 5 and Annex B), drawn in the PDF only. Its words are
 * the table's that `plain` holds, every one: the PDF falls back to `plain` where the picture would not fit a page.
 */
export type Drawing =
  /** The steps left to right, an arrow between each; a `mark`ed step (the slowest) on a tint, with `flag`, its own note. */
  | { kind: 'flow'; title: string; steps: { name: string; does: string; flag?: string; mark?: boolean }[] }
  /** A column for each level from firmer to looser (`axis`), its name and what it means over its buyers' cards. */
  | { kind: 'firmness'; title: string; axis?: [string, string]; levels: { name: string; means: string; cards: { who: string; said: string; date: string }[] }[] }
  /**
   * Months across (`months`, each its name and, at the first and every January, its year); a row's bar from its first
   * month to its last (`at`, counted from the first column), a dot for an `event`, and no bar where its `when` was not read.
   */
  | { kind: 'timeline'; title: string; months: [string, string][]; rows: { label: string; when: string; at?: [number, number]; event?: boolean; mark?: boolean }[] }
  /** Price bands on one scale from nought (`lo` to `hi`, or on past `lo` when `open`), each with its price as written; `marks` lines across them. */
  | { kind: 'bands'; title: string; rows: { label: string; how: string; text: string; lo: number; hi: number; open?: boolean }[]; marks: { label: string; text: string; value: number }[] }
  /** Frames for photographs, three to a row, each with its caption and the line under it. */
  | { kind: 'frames'; title: string; items: { caption: string; note: string }[] };

/** The words a drawing prints, in reading order: what `docText` reads for it. */
export function drawingText(d: Drawing): string[] {
  switch (d.kind) {
    case 'flow': return [d.title, ...d.steps.map((s) => [s.name, s.does, s.flag].filter(Boolean).join(' | '))];
    case 'firmness': return [d.title, ...(d.axis ? [d.axis.join(' | ')] : []), ...d.levels.flatMap((l) => [`${l.name}${l.means ? ` | ${l.means}` : ''}`, ...l.cards.map((c) => [c.who, c.said, c.date].filter(Boolean).join(' | '))])];
    case 'timeline': return [d.title, d.months.map(([m, y]) => (y ? `${m} ${y}` : m)).join(' | '), ...d.rows.map((r) => `${r.label} | ${r.when}`)];
    case 'bands': return [d.title, ...d.marks.map((m) => `${m.label} ${m.text}`), ...d.rows.map((r) => [r.label, r.how, r.text].filter(Boolean).join(' | '))];
    case 'frames': return [d.title, ...d.items.map((i) => [i.caption, i.note].filter(Boolean).join(' | '))];
  }
}

/** A cover page: no running header or footer on it, and the next block starts a new page. */
/**
 * A paper's cover. With `figures` or `meta` it is a page of its own, set in type alone (Rahul, 22-12-2026): the kicker
 * in capitals, the title, a rule, the key figures in a band and the paper's particulars at the foot. Without them it heads
 * page 1 and the paper runs on under it. With `art` (PR-31), the drawing the owner picked is that page, whole.
 */
export interface Cover {
  kicker: string; title: string; sub?: string; lines: string[]; facts: [string, string][]; mark?: { title: string; text: string };
  /** The key figures in a band of up to three, each with its line under it. */
  figures?: KeyFigure[];
  /** The particulars across the cover's foot: projection period, reference, date, lender, preparer. */
  meta?: [string, string][];
  /** Short lines under the key figures, small and quiet (who prepared it, a sample's notice). */
  notes?: string[];
  /** The contents at the cover's foot, in two columns over the particulars: its title (D-DOC-41). */
  contents?: string;
  /** The drawing from what the business makes, in one of three styles, set only by the owner's tap (D-UX-437): never a figure on it. */
  art?: { style: CoverStyle; trade: Trade };
  /** What a loan's drawn cover says of the loan, and that no name is given, so the title is the paper's own (cover-loan.ts). */
  loan?: string; unnamed?: true;
}
/** A cover that takes a page of its own. */
export const ownPage = (c: Cover) => !!(c.art || c.figures?.length || c.meta?.length);
/** What a drawn cover says: the paper's kind, the name, its lines, its facts and the particulars; never a figure (D-UX-437). */
export const wordsOnArt = (c: Cover): CoverWords => ({ kicker: c.kicker, title: c.title, ...(c.sub ? { sub: c.sub } : {}), lines: c.lines, facts: [...c.facts, ...(c.meta ?? [])], ...(c.mark ? { mark: c.mark } : {}), ...(c.loan ? { loan: c.loan } : {}), ...(c.unnamed ? { unnamed: true } : {}) });

/** `paper`: a block only the PDF and Word copies print, laid out as an issued report sets it (the glance's cost and means of finance); the Excel copy keeps its own (`sheet`).
 *  `again`: a block that says what a chapter says in full; the Excel copy keeps it, the PDF and Word copies print the statement once (PDF-REDESIGN §3, `once`). */
export type Block = BlockOf & { again?: true; paper?: true };
type BlockOf =
  | ({ kind: 'cover' } & Cover)
  /** The parts with a `section`, in order, each with its page in the PDF; a contents field in the Word copy; links in the Excel copy. */
  | { kind: 'contents'; title: string; compact?: boolean }
  /** `small` for the title of an annex. */
  | { kind: 'title'; text: string; sub?: string; small?: boolean }
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string; small?: boolean }
  | { kind: 'list'; items: string[]; small?: boolean }
  | { kind: 'pairs'; pairs: [string, string][] }
  /** Facts two to a line where they are short; a line with one fact runs across the page. */
  | { kind: 'facts'; lines: [string, string][][] }
  | { kind: 'figures'; items: KeyFigure[] }
  | { kind: 'box'; title: string; items: string[] }
  | { kind: 'table'; table: Table }
  /** Two columns of blocks side by side in the PDF and the Word copy: the first `split` of `plain` on the left, the rest
   *  on the right. `level`: the last row of each side's table stands on one line (cost of project beside means of finance,
   *  the two totals level). The Excel copy and any reader of `plain` take the blocks one under the other. */
  | { kind: 'side'; plain: Block[]; split: number; level?: true }
  | { kind: 'chart'; chart: Chart }
  /** Tests against benchmarks, side by side, and `said`, the answer in one line under them. */
  /** `rows`: a line a test, the figure then its year and benchmark, as the live sheet sets its Key ratios (UX-47.5); else tiles. */
  | { kind: 'tests'; title: string; figureName: string; targetName: string; items: Test[]; said?: string; rows?: boolean;
      /** The tests that fall short, named: said once after the count beside the title, never as a line of their own (UX-76.1). */
      short?: string }
  /** `drawn`: a picture of a table that follows it, drawn in the PDF only; the Word and Excel copies keep the table alone. */
  | { kind: 'limits'; limits: Limits; drawn?: boolean }
  /** A picture of words drawn in the PDF; the Word and Excel copies and the page's paper print `plain` (its title and table). */
  | { kind: 'drawing'; drawing: Drawing; plain: Block[] }
  | { kind: 'tiers'; tiers: TierDrawing }
  /** At a glance's charts (GLANCE1, glance.ts), drawn on the page's paper. `drawn` (UX-96.3): the PDF, the Word copy and the
   *  Excel copy draw the same marks too, the Excel copy with `plain` under them; else those three print `plain` alone. */
  | { kind: 'glance'; glance: Glance; plain: Block[]; drawn?: true }
  /** A home's rooms drawn floor by floor to one scale (PLAN1): the PDF, the Word copy and the Excel copy draw them alike. */
  | { kind: 'plan'; plan: PlanSheet }
  | { kind: 'signature'; lines: string[] };

/** A part is a sheet in the Excel copy, and starts a new page in the PDF and the Word copy: the three files read alike. */
export interface Part {
  name: string; blocks: Block[];
  /** Its line in the contents (like "1. The project at a glance"). */
  section?: string;
  /** Runs on under the part before it, in the PDF and the Word copy, rather than from a new page. */
  flow?: boolean;
  /** On paper this part is one with the part before (D-DOC-41): its blocks run on there, under no title of its own and
   *  with no line in the contents; the Excel copy keeps it a sheet. */
  joins?: true;
  /** Ends with the place to sign (a report's declaration, D-DOC-41): what follows starts a fresh page, never close under
   *  it, and where its last page would stand under half full the page before shares its lines with it. */
  ends?: true;
  /** Keeps to the page it starts (a report's glance, UX-76.1): where it would run over by a few lines, the gaps over its
   *  headings, between its tiles and between its list's items close up a little, in two steps, until it fits. */
  onePage?: true;
  /** Starts a page where its first table prints as two (nine or ten years' columns, split in two tables): the first of
   *  the two is then never broken across pages (a report's ratios, UX-76.4d). Where the table prints as one it runs on. */
  splitStarts?: true;
  /** A sheet of the Excel copy alone (a report's ratio workings, D-DOC-40): the PDF and the Word copy leave the part out. */
  sheetOnly?: true;
  /** On the page's live paper only (Sheets.tsx): the part is not worked out yet and stands as this many faint lines. */
  ghost?: number;
}

export interface Doc {
  title: string;
  /** On every page: at the top left, and in bold at the top right (like "Provisional"). */
  header: string;
  mark?: string;
  /** Across every page of the PDF, faint, over what is drawn (a free preview, PAY1: "PREVIEW"). The Excel and Word copies
   * never carry one: only the clean paper is made in those. */
  watermark?: string;
  /** A free preview (PAY1, UX-83.1): the PDF holds only the pages of the parts `freeParts` counts, as the paid paper
   *  prints them, then one page that says which pages open after payment. */
  preview?: true;
  /** At the foot of every page, beside the page number. */
  footer: string;
  /** The firm's look (SUBS6, firm.ts): its name, address line, colour and logo at the top of every page, in all three copies. */
  firm?: Firm;
  /** Said once near the top of the Excel copy only, about its cells. */
  workbookNote?: string;
  author?: string;
  creator: string;
  /** The compact grammar (D-DOC-41, Rahul 22-12-2026): a table keeps to one page only up to a third of a page, a longer one
   *  splits after a subtotal; only the parts not marked `flow` start a page. */
  compact?: true;
  parts: Part[];
}

/**
 * How many of a paper's first parts a free preview shows (UX-83.1): the cover with its contents, and the first part that
 * says something (At a glance, a summary). Every part after them opens with payment: the statements, the ratios, the
 * schedules. One rule for the PDF (pdf.ts) and for the pile on the page (Sheets.tsx, Stack.tsx).
 */
export function freeParts(doc: Doc): number {
  const bare = (p?: Part) => !!p && p.blocks.every((b) => b.kind === 'cover' || b.kind === 'contents');
  return Math.min(doc.parts.length, bare(doc.parts[0]) ? 2 : 1);
}
/** The paper as the page's preview pile shows it: the first part behind payment starts a sheet of its own, so no line of
 *  it shares a sheet with the preview. `free` counts the parts shown. (The PDF keeps the paid paper's own pages and
 *  stops where that part begins: pdf.ts.) */
export function fenced(doc: Doc): { doc: Doc; free: number } {
  const free = freeParts(doc), next = doc.parts[free];
  if (!next) return { doc, free };
  const own: Part = { ...next };
  delete own.flow;
  return { doc: { ...doc, parts: doc.parts.map((p, i) => (i === free ? own : p)) }, free };
}
/** What a part is called where a preview lists it: its line in the contents, else its own title, else its name. */
export function partTitle(p: Part): string {
  const t = p.blocks.find((b) => b.kind === 'title');
  return p.section ?? (t?.kind === 'title' ? t.text : p.name);
}
/** What a payment opens: one sentence, said by the site's pages (prices.ts) and on a preview's last page. */
/** The files a payment opens, as every page, the pay box and the preview's closing page say them (Rahul, 24-12-2026, UX-83.6): the print is the PDF's. */
export const PAID_FILES = 'PDF, Excel and Word';
export const PREVIEW_OPENS = `Payment opens the full document as ${PAID_FILES} without the Preview mark.`;
/** A free preview's last page (UX-83.1): how much of the paper it showed, and where the rest is. */
export const PREVIEW_END = {
  title: 'End of the free preview',
  /** `part`: the last page shown stops where the first part behind payment begins on it. */
  shown: (shown: number, of: number, part = false) => part ? (shown === 1 ? `This preview shows the first part of page 1 of ${of}.` : `This preview shows ${shown === 2 ? 'page 1' : `pages 1 to ${shown - 1}`} and the first part of page ${shown} of ${of}.`) : (shown === 1 ? `This preview shows page 1 of ${of}.` : `This preview shows pages 1 to ${shown} of ${of}.`),
  rest: (from: number, of: number) => `The full statements, ratios and schedules are on ${from === of ? `page ${of}, which opens` : `pages ${from} to ${of}, which open`} after payment.`,
  opens: PREVIEW_OPENS,
};

/** What a chart says beside a row's name: the tight year's name, then its own note ("2 of 4 instalments"). */
export const noteOf = (c: Chart, r: Chart['rows'][number]) => [r.tight && !tightInKey(c) ? c.tightName : '', r.note ?? ''].filter(Boolean).join(', ');
/** Say it once (REP1): past three amber rows, the amber's name stands once in the key, never beside each row. */
export const tightInKey = (c: Pick<Chart, 'rows'>) => c.rows.filter((r) => r.tight).length > 3;

/**
 * The Word and Excel copies show tests and limits as a table (the PDF draws them, layout.ts): every other block as it is.
 * Each figure keeps the engine's number for the Excel copy.
 */
export function plainOf(b: Block): Block[] {
  const ratio = (value: number | undefined, text: string): Cell => (value !== undefined && Number.isFinite(value) ? { text, figure: { value, kind: 'ratio', decimals: 2 } } : { text });
  if (b.kind === 'tests') { const key = testsKey(b, true); return [{ kind: 'heading', text: b.title }, ...(key ? [{ kind: 'text', text: key, small: true } as Block] : []), { kind: 'table', table: {
    columns: [{ label: 'Tested', wrap: 1 }, { label: b.figureName }, { label: b.targetName }, { label: 'Answer' }],
    rows: b.items.map((t) => ({ cells: [{ text: t.sub ? `${t.label}, ${t.sub}` : t.label }, ratio(t.n, t.value), ratio(t.targetN, t.target), { text: t.word }] })),
  } }, ...(b.said ? [{ kind: 'text', text: b.said } as Block] : [])]; }
  if (b.kind === 'drawing' || b.kind === 'glance') return b.plain;
  if (b.kind === 'side') return b.plain.flatMap(plainOf);
  if (b.kind === 'limits') {
    if (b.drawn) return [];
    const l = b.limits, several = l.rows.length > 1;
    return [{ kind: 'heading', text: l.title }, { kind: 'table', table: {
      unit: l.unit, columns: [{ label: 'Limit', wrap: 1 }, { label: l.figureName ?? 'Amount' }, ...(several ? [{ label: '', wrap: 0.4 }] : [])],
      rows: l.rows.map((r) => ({ cells: [{ text: r.label }, { text: r.plain ?? r.text, figure: { value: r.value, kind: 'amount', decimals: 0 } }, ...(several ? [{ text: r.sets ? l.setsName : '' }] : [])] })),
    } }, ...(l.marker ? [{ kind: 'text', text: l.marker.text } as Block] : [])];
  }
  return [b];
}

/** Every word and figure of the document as plain lines, in reading order: what the tests read. */
export function docText(d: Doc): string {
  const out: string[] = [d.firm?.name ?? '', d.firm?.address ?? '', d.header, d.mark ?? '', d.footer, d.workbookNote ?? ''];
  const cells = (r: Row) => r.cells.map((c) => c.text).join(' | ');
  const flat = (blocks: Block[]): Block[] => blocks.flatMap((b) => (b.kind === 'side' ? flat(b.plain) : [b]));
  for (const part of d.parts) for (const b of flat(part.blocks)) {
    if (b.kind === 'cover') out.push(b.kicker, b.title, b.sub ?? '', ...b.lines, ...b.facts.map(([k, v]) => `${k}: ${v}`), ...(b.figures ?? []).flatMap((x) => [x.label, x.value, x.note ?? '']), ...(b.notes ?? []), ...(b.contents ? [b.contents, ...d.parts.filter((x) => x.section && !x.joins && !x.sheetOnly).map((x) => x.section as string)] : []), ...(b.meta ?? []).map(([k, v]) => `${k}: ${v}`), ...(b.mark ? [b.mark.title, b.mark.text] : []));
    else if (b.kind === 'contents') out.push(b.title, ...d.parts.filter((x) => x.section).map((x) => x.section as string));
    else if (b.kind === 'title') out.push(b.text, b.sub ?? '');
    else if (b.kind === 'heading' || b.kind === 'text') out.push(b.text);
    else if (b.kind === 'list') out.push(...b.items);
    else if (b.kind === 'pairs') out.push(...b.pairs.map(([k, v]) => `${k}: ${v}`));
    else if (b.kind === 'facts') out.push(...b.lines.flat().map(([k, v]) => `${k}: ${v}`));
    else if (b.kind === 'figures') out.push(...b.items.map((f) => `${f.label}: ${f.value}${f.level ? ` ${f.level}` : ''}${f.note ? ` ${f.note}` : ''}`));
    else if (b.kind === 'chart') out.push(b.chart.title, b.chart.unit, b.chart.names.filter(Boolean).join(' | '), ...(b.chart.kind === 'bars' && b.chart.levelName ? [b.chart.levelName] : []), ...b.chart.rows.flatMap((r, i) => [...(r.group && r.group !== b.chart.rows[i - 1]?.group ? [r.group] : []), `${r.label}${noteOf(b.chart, r) ? ` (${noteOf(b.chart, r)})` : ''}: ${r.texts.filter((t, k) => t || !k).join(' | ')}${r.ratio ? ` | DSCR ${r.ratio}` : ''}`]));
    else if (b.kind === 'tests') out.push(b.title, (b.rows ? rowsKey(b) : testsKey(b)) ?? '', ...b.items.map((t) => `${t.label}${t.sub ? ` (${t.sub})` : ''}: ${t.value} ${t.target}${t.ok ? '' : ` ${t.word}`}`), b.said ?? '');
    else if (b.kind === 'limits') out.push(b.limits.title, b.limits.unit, ...b.limits.rows.map((r) => `${r.label}: ${r.text}${r.sets && b.limits.rows.length > 1 ? ` (${b.limits.setsName})` : ''}`), b.limits.marker?.text ?? '');
    else if (b.kind === 'box') out.push(b.title, ...b.items);
    else if (b.kind === 'drawing') out.push(...drawingText(b.drawing));
    else if (b.kind === 'glance') out.push(...glanceText(b.glance));
    else if (b.kind === 'plan') out.push(...b.plan.floors.flatMap((f) => [f.name, ...f.marks.flatMap((m) => (m.t === 'text' ? [m.text] : []))]));
    else if (b.kind === 'tiers') out.push(b.tiers.title, ...b.tiers.rows.map((r) => `${r.label}: ${r.emiText}, ${r.countText}${r.surplusText ? `, surplus ${r.surplusText}` : ''}`), `${b.tiers.keys.set} | ${b.tiers.keys.worked} | ${b.tiers.keys.surplus}`);
    else if (b.kind === 'side') continue;
    else if (b.kind === 'table') out.push(b.table.unit ?? '', b.table.columns.map((c) => c.label + (c.sub ? ` (${c.sub})` : '')).join(' | '), ...b.table.rows.map(cells));
    else out.push(...b.lines);
  }
  return out.filter(Boolean).join('\n');
}

/** Beside the download buttons when the figures are complete and only the document's own facts are missing: not
 * "Provisional", which says the figures may change (CMA review finding 14, UX5); called what it is, never a
 * question the count over the steps also counts (UX-32 §4, POL4): "2 details for the cover page". */
export const forDocument = (n: number) => `${n} detail${n === 1 ? '' : 's'} for the cover page`;

/** Under the first title of an Excel copy, after what its cells hold (D-DOC-40): what its formulas are, and are not. */
export const PROOFS_NOTE = 'Every formula works on figures already in this workbook: a total from its lines, a ratio from its two sides, a balance carried forward.';

/** The document as the Excel copy writes it: every block but those set for the paper alone. */
export function sheet(doc: Doc): Doc {
  if (!doc.parts.some((p) => p.blocks.some((b) => b.paper))) return doc;
  return { ...doc, parts: doc.parts.map((p) => ({ ...p, blocks: p.blocks.filter((b) => !b.paper) })) };
}
/** The document as the PDF and Word copies print it: every statement once, leaving out the blocks marked `again` (the
 *  Excel copy keeps them, its sheets read alone). Idempotent: a document already once is returned as is. */
export function once(doc: Doc): Doc {
  const keep = (blocks: Block[]): Block[] => blocks.filter((b) => !b.again).map((b) => ('plain' in b && Array.isArray(b.plain) ? { ...b, plain: keep(b.plain) } as Block : b));
  if (!doc.parts.some((p) => p.joins || p.sheetOnly || JSON.stringify(p.blocks).includes('"again":true'))) return doc;
  // A part that joins (D-DOC-41) gives its blocks to the part before, under no title of its own.
  const parts: Part[] = [];
  for (const p of doc.parts) {
    if (p.sheetOnly) continue;
    const blocks = keep(p.blocks), last = parts[parts.length - 1];
    if (p.joins && last) parts[parts.length - 1] = { ...last, blocks: [...last.blocks, ...blocks.filter((b) => b.kind !== 'title')] };
    else parts.push({ ...p, blocks });
  }
  return { ...doc, parts };
}
