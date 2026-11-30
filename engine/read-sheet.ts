/**
 * Reading a workbook of statements into the CMA heads, with no AI (SUBS5, D-BIZ-39 point 8 "Excel first"). The cells come
 * from the borrower's own .xlsx or .csv (site/src/doc/xlsx-read.ts); this file finds each sheet's years, units and lines,
 * matches each line's words to a head by the dated list in engine/data/read-sheet.json, and copies every figure from its
 * cell, so each one carries its sheet and cell. A line printed with its parts beneath it, or in a note, counts once: the
 * parts stand in for it only when they add up to it. The sums are checked against the totals the workbook prints, by
 * the same checks as the PDF read (engine/read.ts), and nothing counts until the borrower ticks it. A line it does not
 * know is shown, never guessed. Pure, no DOM.
 */
import DATA from './data/read-sheet.json';
import { READ, checksOf, nilFigures, numbersOf, valueOf, type Checked, type Num, type Read, type ReadFigure, type ReadRef, type ReadYear } from './read';
import { HEADS, YEARS, fyLabels, type HeadId, type YearId } from './cma';
import { round2 } from './util';

export const READ_SHEET = DATA;

/** A cell as the workbook holds it: row and column from 0, its value, whether its format is a date, and the decimals shown. */
export interface SheetCell { r: number; c: number; v: number | string; date?: boolean; frac?: number }
export interface SheetRange { r0: number; c0: number; r1: number; c1: number }
export interface Sheet { name: string; cells: SheetCell[]; merges?: SheetRange[] }
/**
 * `startYear`: the year now running, as on the CMA (its a3 ends in March of it); the latest year end found if not given.
 * `units`: the units the borrower chose for a sheet, by its name. `as`: where the borrower says a line goes, by its label's
 * cell ("Balance sheet!A14"), '' to leave it out. `nil`: heads said nil in this statement ("a3:tax").
 */
export interface SheetOptions { startYear?: number; units?: Record<string, number>; as?: Record<string, HeadId | ''>; nil?: string[] }
/** A sheet's units: its own words, the workbook's (when every sheet that states them agrees), or the borrower's choice. */
/** `waits`: the sheet has figures but says no units, so they wait for the borrower to say them. */
export interface SheetUnit { name: string; mult?: number; word?: string; from?: 'sheet' | 'workbook' | 'chosen'; used: boolean; waits?: true }
/** A line with figures that goes to no head: shown with its cells, for the borrower to say where it goes. */
export interface Unplaced { key: string; sheet: string; cell: string; label: string; say?: string; values: { year: YearId; fy: string; value: number; raw: string; cell: string }[] }
export interface SheetRead extends Read { sheets: SheetUnit[]; unplaced: Unplaced[]; ends: number[]; startYear?: number }

type Kind = 'bs' | 'pl';
type Section = Kind | 'notes';
type Entry = (typeof DATA.lines)[number] & { sign?: number; also?: string; side?: string; group?: string[]; say?: string; inside?: string };
const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<HeadId, string>;
const isHead = (h: string): h is HeadId => h in LABEL;
/** The heads of the balance sheet; the rest are the profit and loss account's. */
const BS_HEADS = new Set<string>([...READ.checks.filter((c) => c.id !== 'profit').flatMap((c) => c.plus), 'tlDue12']);
const kindOfHead = (h: string): Kind => (BS_HEADS.has(h) ? 'bs' : 'pl');

const whole = (m: string) => new RegExp(`^(?:${m})$`);
const TITLES = DATA.titles.map((t) => ({ re: whole(t.m), section: t.section as Section }));
const SHEETS = DATA.sheetNames.map((t) => ({ re: whole(t.m), section: t.section as Section }));
const SIDES = DATA.sides.map((s) => ({ re: whole(s.m), side: s.side as 'l' | 'a' }));
const HEADERISH = whole(DATA.headerish), NOTE_HEADER = whole(DATA.noteHeader);
const RELATIVE = DATA.relative.map((x) => ({ re: whole(x.m), back: x.back }));
const NIL = new Set(DATA.nil);
const TOTALS = DATA.totals.map((t) => ({ re: whole(t.m), total: t.total, kind: t.kind as Kind, loss: 'loss' in t && !!t.loss }));
const IGNORE = DATA.ignore.map(whole);
const BARE_TOTAL = /^(?:grand )?total(?: [a-z])?$/;
const LINES = (DATA.lines as Entry[]).map((e, i) => ({ ...e, i, re: whole(e.m) }));
const UNITS = READ.units.map((u) => ({ ...u, re: new RegExp(`(^|[^a-z])(${u.match})s?([^a-z]|$)`, 'i') }));

/**
 * A line's words put plainly, as the patterns are written: lower case, & as and, a/c as account, brackets and a leading
 * numbering left out, a leading to, by or add taken off and a leading less noted, anything but letters and digits a space.
 */
export function normLabel(text: string): { norm: string; less: boolean } {
  let s = text.toLowerCase().replace(/&/g, ' and ').replace(/\ba\s*\/\s*c\b/g, ' account ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  let less = false;
  for (let k = 0; k < 4; k++) {
    const before = s;
    s = s.replace(/^\s*(?:\(?(?:[ivx]+|[a-z]|\d+(?:\.\d+)*)[.)]|\d+(?:\.\d+)*(?=\s))\s*/, '');
    s = s.replace(/^\s*(?:to|by|add|less)\b\s*:?\s*/, (m) => { if (/less/.test(m)) less = true; return ''; });
    if (s === before) break;
  }
  return { norm: s.replace(/[^a-z0-9]+/g, ' ').trim(), less };
}

const COLS = (c: number): string => (c < 26 ? String.fromCharCode(65 + c) : COLS(Math.floor(c / 26) - 1) + COLS(c % 26));
export const cellName = (r: number, c: number) => `${COLS(c)}${r + 1}`;

/** The March year end a cell names: a date, "31 March 2026", "31-03-2026", "Mar-26", "2025-26" or a bare 2026; several clear. */
function endsOf(cell: SheetCell): number[] {
  if (typeof cell.v === 'number') {
    if (cell.date) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(cell.v) * 864e5); return d.getUTCMonth() === 2 ? [d.getUTCFullYear()] : []; }
    return Number.isInteger(cell.v) && cell.v >= 2000 && cell.v <= 2100 ? [cell.v] : [];
  }
  const t = cell.v.toLowerCase(), y = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s)), out: number[] = [];
  for (const m of t.matchAll(/\b(20\d\d)\s*[-–/]\s*(\d\d|20\d\d)\b/g)) if (y(m[2]) === Number(m[1]) + 1) out.push(y(m[2]));
  for (const m of t.matchAll(/\bmar(?:ch)?\b[\s\-.,'’]*(?:31(?:st)?\b[\s,]*)?(20\d\d|\d\d)\b/g)) out.push(y(m[1]));
  for (const m of t.matchAll(/\b31[\s\-./]0?3[\s\-./](20\d\d|\d\d)\b/g)) out.push(y(m[1]));
  for (const m of t.matchAll(/\b(20\d\d)-03-31\b/g)) out.push(Number(m[1]));
  const bare = /^\s*(?:fy\s*)?(20\d\d)\s*$/.exec(t);
  if (bare) out.push(Number(bare[1]));
  return [...new Set(out)];
}

/** A cell's figure, if it holds one: a number, a number written as text ("1,23,456.00", "(3.00)", "Rs. 500"), or nil ("-"). */
function figureOf(cell: SheetCell): { num: Num; shown: number; nil?: true } | undefined {
  if (cell.date) return undefined;
  if (typeof cell.v === 'number') {
    if (!Number.isFinite(cell.v)) return undefined;
    const own = /e/i.test(String(cell.v)) ? 6 : (String(cell.v).split('.')[1] ?? '').length;
    const num = numbersOf(cell.v.toFixed(Math.min(6, Math.max(own, cell.frac ?? 0))))[0];
    return num && { num: { ...num, raw: cell.frac !== undefined ? cell.v.toFixed(cell.frac) : num.raw }, shown: cell.frac ?? Math.min(6, own) };
  }
  const t = cell.v.trim();
  if (NIL.has(t.toLowerCase())) return { num: { raw: t, digits: '0', frac: 0, negative: false }, shown: 99, nil: true };
  const bare = t.replace(/^(?:₹|rs\.?|inr)\s*/i, '').replace(/\s*(?:dr|cr)\.?$/i, '');
  if (!/^\(?-?\d[\d,]*(?:\.\d+)?\)?$/.test(bare) || (bare.startsWith('(') !== bare.endsWith(')'))) return undefined;
  const num = numbersOf(bare)[0];
  return num && { num: { ...num, raw: t }, shown: num.frac };
}

interface ColState { end?: number; back?: number; note?: boolean }
interface Fig { col: number; cell: string; num: Num; shown: number; nil?: true; end?: number; back?: number }
interface Span { label: string; col: number; depth: number; cell: string; figs: Fig[]; noteRef?: string; twice?: boolean }
interface Row { r: number; texts: { c: number; text: string }[]; spans: Span[]; header: boolean }
interface Parsed { sheet: Sheet; rows: Row[]; unit?: (typeof UNITS)[number]; ends: number[]; sheetEnd?: number }

/** One sheet's rows: which columns hold which year (from the header rows), its units, and each line's label and figures. */
function parse(sheet: Sheet): Parsed {
  const byRow = new Map<number, SheetCell[]>();
  for (const cell of sheet.cells) { const row = byRow.get(cell.r) ?? []; row.push(cell); byRow.set(cell.r, row); }
  const ghosts = new Map<number, SheetCell[]>();
  for (const m of sheet.merges ?? []) {
    const top = sheet.cells.find((x) => x.r === m.r0 && x.c === m.c0);
    if (!top || (typeof top.v === 'number' && !top.date)) continue;
    for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) if (r !== m.r0 || c !== m.c0) {
      const g = ghosts.get(r) ?? []; g.push({ ...top, r, c }); ghosts.set(r, g);
    }
  }
  const cols = new Map<number, ColState>(), rows: Row[] = [], ends: number[] = [];
  let unit: Parsed['unit'], seenData = false;
  for (const r of [...byRow.keys()].sort((a, b) => a - b)) {
    const cells = byRow.get(r)!.sort((a, b) => a.c - b.c);
    const figs = cells.map((x) => ({ x, f: figureOf(x) }));
    const texts = figs.filter((z) => !z.f && typeof z.x.v === 'string' && z.x.v.trim()).map((z) => ({ c: z.x.c, text: String(z.x.v) }));
    const numbers = figs.filter((z) => z.f && !z.f.nil);
    // A header row: no figures, or only years (2026) beside words a header uses.
    const yearRow = numbers.length > 0 && numbers.every((z) => typeof z.x.v === 'number' && endsOf(z.x).length === 1)
      && texts.every((t) => { const n = normLabel(t.text).norm; return !n || HEADERISH.test(n) || NOTE_HEADER.test(n); });
    const header = numbers.length === 0 || yearRow;
    if (header) {
      const all = [...cells, ...(ghosts.get(r) ?? [])].sort((a, b) => a.c - b.c);
      const effect = new Map<number, ColState | 'keep' | 'clear'>();
      let sets = false;
      for (const x of all) {
        if (effect.has(x.c) && effect.get(x.c) !== 'keep' && effect.get(x.c) !== 'clear') continue;
        const found = endsOf(x), n = typeof x.v === 'string' ? normLabel(x.v).norm : '';
        const rel = n ? RELATIVE.find((q) => q.re.test(n)) : undefined;
        if (found.length === 1) { effect.set(x.c, { end: found[0] }); ends.push(found[0]); sets = true; }
        else if (found.length > 1) effect.set(x.c, 'clear');
        else if (rel) { effect.set(x.c, { back: rel.back }); sets = true; }
        else if (n && NOTE_HEADER.test(n)) { effect.set(x.c, { note: true }); sets = true; }
        else if (!n || HEADERISH.test(n)) effect.set(x.c, 'keep');
        else effect.set(x.c, 'clear');
      }
      if (sets) for (const [c, e] of effect) { if (e === 'clear') cols.delete(c); else if (e !== 'keep') cols.set(c, e); }
      if (!seenData && !unit) unit = UNITS.find((u) => texts.some((t) => u.re.test(t.text)));
    }
    if (!yearRow && numbers.length) seenData = true;
    // The lines: consecutive words make a label, and the figures to their right are its, until the next words.
    const spans: Span[] = [];
    if (!header) {
      let cur: Span | undefined, lastText = -2;
      for (const { x, f } of figs) {
        if (!f) {
          if (typeof x.v !== 'string' || !x.v.trim() || x.date) continue;
          if (cur && lastText === x.c - 1 && !cur.figs.length) cur.label += ' ' + x.v.trim();
          else {
            const lead = /^\s*/.exec(x.v)![0].length;
            cur = { label: x.v.trim(), col: x.c, depth: x.c * 1000 + lead, cell: cellName(r, x.c), figs: [] };
            spans.push(cur);
          }
          lastText = x.c;
          continue;
        }
        const st = cols.get(x.c);
        if (!cur) continue; // figures with no words to their left: a sum printed alone
        if (st?.note) { if (!f.nil && f.num.frac === 0) cur.noteRef = f.num.digits; continue; }
        cur.figs.push({ col: x.c, cell: cellName(r, x.c), num: f.num, shown: f.shown, nil: f.nil, end: st?.end, back: st?.back });
      }
      for (const s of spans) {
        const ref = /\b(?:note|sch(?:edule)?\.?)\s*(?:no\.?\s*)?([0-9]+[a-z]?|[a-z])\s*\)?\s*$/i.exec(s.label);
        if (ref && !s.noteRef) s.noteRef = ref[1].toLowerCase();
      }
    }
    rows.push({ r, texts, spans, header });
  }
  const once = [...new Set(ends)];
  return { sheet, rows, unit, ends: once, sheetEnd: once.length === 1 ? once[0] : undefined };
}

/** What a line is: a printed total, a line to leave out, a line of a head, or one it does not know. */
type Cls = { t: 'total'; total: string; loss: boolean } | { t: 'ignore' } | { t: 'line'; e: (typeof LINES)[number] } | { t: 'none' };
function classify(norm: string, section: Section | undefined, side: 'l' | 'a' | undefined, first: Kind[]): Cls {
  if (!norm) return { t: 'none' };
  if (section !== 'notes') {
    if (section !== 'pl' && side && BARE_TOTAL.test(norm)) return { t: 'total', total: side === 'l' ? 'liabilities' : 'assets', loss: false };
    const tot = TOTALS.find((x) => x.re.test(norm) && (!section || x.kind === section));
    if (tot) return { t: 'total', total: tot.total, loss: tot.loss };
  } else if (TOTALS.some((x) => x.re.test(norm))) return { t: 'ignore' };
  if (IGNORE.some((re) => re.test(norm))) return { t: 'ignore' };
  for (const k of first) {
    const e = LINES.find((x) => x.kind === k && x.re.test(norm) && (!x.side || x.side === side));
    if (e) return { t: 'line', e };
  }
  // A line an accounting package prints within another on the balance sheet (drawings within the capital account).
  const within = section === 'bs' ? LINES.find((x) => x.inside === 'bs' && x.re.test(norm)) : undefined;
  return within ? { t: 'line', e: within } : { t: 'none' };
}

interface Part { year: YearId; value: number; tol: number; ref: ReadRef }
interface L {
  sheet: string; key: string; label: string; less: boolean; depth: number; lane: string; kind?: Kind; section?: Section;
  head?: HeadId | ''; sign: number; e?: (typeof LINES)[number]; also?: HeadId; say?: string; user?: boolean;
  parts: Map<YearId, Part>; noteRef?: string; norm: string; home?: string;
  kids: L[]; parent?: L; block?: Block;
  fate?: 'count' | 'replaced' | 'inner';
}
interface Block { sheet: string; num?: string; stem?: string; lines: L[]; kind?: Kind }
interface Total { total: string; year: YearId; value: number; tol: number; sheet: string }

/** The workbook's figures for the CMA heads, each from its cell, with the statement's own checks, year by year. */
export function readSheets(sheets: Sheet[], opts: SheetOptions = {}): SheetRead {
  const notes: string[] = [];
  const empty = (extra: Partial<SheetRead> = {}): SheetRead => ({ years: [], figures: [], notes, sheets: [], unplaced: [], ends: [], ...extra });
  const cellCount = sheets.reduce((s, x) => s + x.cells.length, 0);
  if (cellCount > DATA.maxCells) { notes.push(`The workbook holds ${cellCount.toLocaleString('en-IN')} cells, more than the ${DATA.maxCells.toLocaleString('en-IN')} read here: keep only the statements' sheets and try again.`); return empty(); }
  const parsed = sheets.map(parse);

  // The years: each year end found, and the year a column called "previous year" means, from its sheet or the workbook.
  const ends = [...new Set(parsed.flatMap((p) => p.ends))].sort((a, b) => b - a);
  const latest = ends[0];
  const startYear = opts.startYear ?? latest;
  if (startYear === undefined) { notes.push('The years the statements are for were not found: name them in a header row, such as "31 March 2026", and try again.'); return empty({ sheets: parsed.map((p) => ({ name: p.sheet.name, used: false })) }); }
  const fy = fyLabels(startYear), audited = YEARS.filter((y) => y.kind === 'audited').map((y) => y.id as YearId);
  const yearOfEnd = (end: number) => audited[end - (startYear - audited.length + 1)];
  const left = ends.filter((e) => !yearOfEnd(e));
  if (left.length) notes.push(`The year${left.length > 1 ? 's' : ''} ended March ${left.join(', March ')} ${left.length > 1 ? 'are' : 'is'} not among the audited years here (${audited.map((a) => fy[a]).join(', ')}), so left out.`);

  // The units, sheet by sheet: the borrower's choice, else the sheet's words, else the workbook's when all agree.
  const stated = [...new Set(parsed.filter((p) => p.unit).map((p) => p.unit!.mult))];
  const units: SheetUnit[] = parsed.map((p) => {
    const chosen = opts.units?.[p.sheet.name], pick = chosen !== undefined ? READ.unitChoices.find((u) => u.mult === chosen) : undefined;
    if (pick) return { name: p.sheet.name, mult: pick.mult, word: pick.word, from: 'chosen', used: false };
    if (p.unit) return { name: p.sheet.name, mult: p.unit.mult, word: p.unit.word, from: 'sheet', used: false };
    if (stated.length === 1) { const u = UNITS.find((x) => x.mult === stated[0])!; return { name: p.sheet.name, mult: u.mult, word: u.word, from: 'workbook', used: false }; }
    return { name: p.sheet.name, used: false };
  });

  // The lines, sheet by sheet, with their section, side, lane and note.
  const all: L[] = [], blocks: Block[] = [], totals: Total[] = [], skipped = new Map<string, number[]>();
  const faces: { sheet: string; lane: string; items: (L | { brk: number })[] }[] = [];
  parsed.forEach((p, si) => {
    const unit = units[si];
    const name = p.sheet.name, sheetNorm = normLabel(name).norm;
    let section = SHEETS.find((x) => x.re.test(sheetNorm))?.section;
    // A sheet with no title: its kind by the lines it holds.
    if (!section && !p.rows.some((row) => row.texts.some((t) => TITLES.some((x) => x.re.test(normLabel(t.text).norm))))) {
      let bs = 0, pl = 0;
      for (const row of p.rows) for (const s of row.spans) { const n = normLabel(s.label).norm; if (LINES.some((e) => e.kind === 'bs' && e.re.test(n))) bs++; if (LINES.some((e) => e.kind === 'pl' && e.re.test(n))) pl++; }
      if (bs || pl) section = pl > bs ? 'pl' : 'bs';
    }
    // Lanes: a statement laid side by side (liabilities left, assets right) reads as two, split where words follow figures.
    const figCols = new Set(p.rows.flatMap((row) => row.spans.flatMap((s) => s.figs.filter((f) => f.end !== undefined || f.back !== undefined || p.sheetEnd).map((f) => f.col))));
    const starts = [...new Set(p.rows.flatMap((row) => row.spans.slice(1).filter((s, k) => row.spans[k].figs.length).map((s) => s.col)))].sort((a, b) => a - b)
      .filter((c, k, arr) => k === 0 || [...figCols].some((f) => f >= arr[k - 1] && f < c));
    const laneOf = (c: number) => `${name}#${starts.filter((s) => s <= c).length}`;
    // A part printed in a column to the left of its whole's (as Tally prints a group's ledgers) sits beneath it.
    const yearCols = new Map<string, Set<number>>();
    const yearKey = (span: Span, f: Fig) => `${laneOf(span.col)}|${f.end ?? (f.back !== undefined ? 'b' + f.back : '')}`;
    for (const row of p.rows) for (const sp of row.spans) for (const f of sp.figs) { const k = yearKey(sp, f); yearCols.set(k, (yearCols.get(k) ?? new Set()).add(f.col)); }
    const depthOf = (sp: Span) => sp.depth + 100 * Math.max(0, ...sp.figs.map((f) => [...yearCols.get(yearKey(sp, f))!].filter((c) => c > f.col).length));
    const sides = new Map<string, 'l' | 'a'>();
    const faceOf = (lane: string) => { let f = faces.find((x) => x.lane === lane); if (!f) { f = { sheet: name, lane, items: [] }; faces.push(f); } return f; };
    const brk = (lane: string | undefined, depth: number) => { for (const f of faces) if (f.sheet === name && (!lane || f.lane === lane)) f.items.push({ brk: depth }); };
    let block: Block | undefined;
    for (const row of p.rows) {
      if (!row.spans.length) {
        for (const t of row.texts) {
          const { norm } = normLabel(t.text);
          const title = TITLES.find((x) => x.re.test(norm));
          if (title && t === row.texts[0]) { section = title.section; sides.clear(); block = undefined; brk(undefined, -1); break; }
          const side = SIDES.find((x) => x.re.test(norm));
          if (side) { sides.set(laneOf(t.c), side.side); if (!section) section = 'bs'; brk(laneOf(t.c), -1); continue; }
          const head = section === 'notes' || !section ? noteHead(t.text) : undefined;
          if (head && t === row.texts[0]) { block = { sheet: name, ...head, lines: [] }; blocks.push(block); continue; }
          if (!row.header) brk(laneOf(t.c), t.c * 1000 + (/^\s*/.exec(t.text)![0].length));
        }
        continue;
      }
      for (const s of row.spans) {
        const lane = laneOf(s.col), side = sides.get(lane);
        if (!s.figs.length) { if (section !== 'notes') brk(lane, s.depth); continue; }
        if (section === 'notes' && s === row.spans[0]) {
          const head = noteHead(s.label);
          if (head) { block = { sheet: name, ...head, lines: [] }; blocks.push(block); continue; }
        }
        const { norm, less } = normLabel(s.label);
        const key = `${name}!${s.cell}`;
        // The figures, a year each: a column's year, else the sheet's one year; two in one year and the line is left out.
        const parts = new Map<YearId, Part>();
        let twice = false;
        for (const f of s.figs) {
          const end = f.end ?? (f.back !== undefined ? (p.ends[0] ?? latest) - f.back : p.sheetEnd);
          const year = end !== undefined ? yearOfEnd(end) : undefined;
          if (!year || unit.mult === undefined) continue;
          if (parts.has(year)) { twice = true; continue; }
          const value = valueOf(f.num, unit.mult);
          parts.set(year, { year, value, tol: f.nil ? 0 : (0.5 * unit.mult) / 10 ** Math.min(f.shown, 6), ref: { page: 0, line: row.r + 1, n: f.col + 1, raw: f.num.raw, text: s.label, sheet: name, cell: f.cell, mult: unit.mult, label: s.label } });
        }
        if (twice) { skipped.set(name, [...(skipped.get(name) ?? []), row.r + 1]); continue; }
        if (!parts.size) continue;
        unit.used = true;
        const user = opts.as?.[key];
        const kinds: Kind[] = section === 'pl' ? ['pl'] : section === 'bs' ? ['bs'] : ['bs', 'pl'];
        const cls: Cls = user !== undefined ? { t: 'none' } : classify(norm, section, side, kinds);
        if (cls.t === 'total') {
          if (section === 'notes') continue;
          for (const pt of parts.values()) totals.push({ total: cls.total, year: pt.year, value: cls.loss ? -Math.abs(pt.value) : pt.value, tol: pt.tol, sheet: name });
          brk(lane, -1);
          continue;
        }
        if (cls.t === 'ignore') { if (section !== 'notes') brk(lane, s.depth); continue; }
        const e = cls.t === 'line' ? cls.e : undefined;
        const line: L = {
          sheet: name, key, label: s.label, less, depth: depthOf(s), lane, section, norm, parts, noteRef: s.noteRef, kids: [],
          head: user !== undefined ? user : e?.head as HeadId | '' | undefined, sign: user !== undefined ? 1 : e?.sign ?? 1,
          e, also: e?.also as HeadId | undefined, say: e?.say, user: user !== undefined,
          kind: section === 'bs' || section === 'pl' ? section : undefined,
        };
        if (line.head && line.kind === undefined) line.kind = kindOfHead(line.head);
        all.push(line);
        if (section === 'notes') { line.block = block; if (block) block.lines.push(line); else { const loose: Block = { sheet: name, lines: [line] }; blocks.push(loose); line.block = loose; } }
        else faceOf(lane).items.push(line);
      }
    }
  });
  for (const [sheet, rs] of skipped) notes.push(`Sheet '${sheet}', row${rs.length > 1 ? 's' : ''} ${rs.join(', ')}: two figures for the same year on one line, so ${rs.length > 1 ? 'they are' : 'it is'} left out.`);
  for (const u of units) if (u.used === false && u.mult === undefined && parsed.find((p) => p.sheet.name === u.name)!.rows.some((r) => r.spans.some((s) => s.figs.length))) {
    u.waits = true;
    notes.push(`Sheet '${u.name}' does not say its units: say whether its figures are in rupees, thousand, lakh or crore.`);
  }

  // The parts of a line: those indented beneath it, or, for a group such as current liabilities, the lines after it
  // that add up to it. Parts that add up stand in for it when they go to other heads; else it counts as printed.
  const sum = (ls: L[], year: YearId) => ls.reduce((s, l) => s + (l.parts.get(year)?.value ?? 0) * (l.less ? -1 : l.sign), 0);
  const room = (ls: L[], year: YearId) => ls.reduce((s, l) => s + (l.parts.get(year)?.tol ?? 0), 0);
  const ties = (whole: L, ls: L[]) => ls.length > 0 && [...whole.parts.values()].every((pt) => Math.abs(round2(pt.value * whole.sign - sum(ls, pt.year))) <= Math.max(0.005, pt.tol + room(ls, pt.year)));
  for (const f of faces) {
    const stack: L[] = [];
    for (const it of f.items) {
      if ('brk' in it) { while (stack.length && stack[stack.length - 1].depth >= it.brk) stack.pop(); continue; }
      while (stack.length && stack[stack.length - 1].depth >= it.depth) stack.pop();
      if (stack.length) { it.parent = stack[stack.length - 1]; it.parent.kids.push(it); }
      stack.push(it);
    }
    // A group's parts at its own indent: the shortest run of lines after it, of its heads or none, that adds up to it.
    const lines = f.items.filter((x): x is L => !('brk' in x));
    for (const g of lines) {
      if (!g.e?.group || g.kids.length) continue;
      const k0 = f.items.indexOf(g), run: L[] = [];
      for (let k = k0 + 1; k < f.items.length; k++) {
        const x = f.items[k];
        if ('brk' in x || x.depth !== g.depth || x.parent !== g.parent || (x.head && !g.e.group.includes(x.head))) break;
        run.push(x);
        if (ties(g, run)) { for (const y of run) { y.parent = g; if (g.parent) g.parent.kids.splice(g.parent.kids.indexOf(y), 1); } g.kids.push(...run); break; }
      }
    }
  }
  // Whether a line's parts stand in for it, from the deepest up: they add up, go to other heads of its own statement.
  const headOf = (l: L, inherit?: HeadId | ''): HeadId | '' | undefined => l.head ?? inherit;
  const resolve = (l: L) => {
    for (const k of l.kids) resolve(k);
    if (!l.kids.length) return;
    const kind = l.kind ?? (l.head ? kindOfHead(l.head) : undefined);
    const own = (k: L) => !k.head || kindOfHead(k.head) === kind;
    const differs = l.kids.some((k) => (k.fate === 'replaced' ? k.kids : [k]).some((x) => headOf(x, l.head) !== l.head));
    if (!l.user && ties(l, l.kids) && l.kids.every(own) && differs) { l.fate = 'replaced'; for (const k of l.kids) if (k.head === undefined) k.head = l.head; }
    else for (const k of l.kids) mark(k, ties(l, l.kids) ? 'inner' : undefined);
  };
  const mark = (l: L, fate: 'inner' | undefined) => { if (l.fate !== 'replaced') l.fate = 'inner'; if (!fate) l.say = undefined; for (const k of l.kids) mark(k, fate); };
  const tops = all.filter((l) => l.section !== 'notes' && !l.parent);
  for (const l of tops) resolve(l);

  // The notes: a note stands in for its line on the face when its lines add up to it and go to other heads.
  const faceLines = all.filter((l) => l.section !== 'notes');
  for (const b of blocks) {
    const face = b.num !== undefined ? faceLines.filter((l) => l.noteRef === b.num) : [];
    const byStem = b.stem && !face.length ? faceLines.filter((l) => l.norm === b.stem) : [];
    const tied = face.length === 1 ? face[0] : byStem.length === 1 ? byStem[0] : undefined;
    b.kind = tied?.kind;
    const order: Kind[] = b.kind === 'pl' ? ['pl', 'bs'] : ['bs', 'pl'];
    for (const l of b.lines) if (!l.user) {
      const c = classify(l.norm, 'notes', tied ? (tied.e?.side as 'l' | 'a' | undefined) ?? sideOfHead(tied.head) : undefined, order);
      l.e = c.t === 'line' ? c.e : undefined; l.head = l.e?.head as HeadId | '' | undefined; l.sign = l.e?.sign ?? 1; l.also = l.e?.also as HeadId | undefined; l.say = l.e?.say;
      l.kind = l.head ? kindOfHead(l.head) : b.kind;
    }
    // Lines indented beneath others in the note count once, as on the face.
    const stack: L[] = [];
    for (const l of b.lines) {
      while (stack.length && stack[stack.length - 1].depth >= l.depth) stack.pop();
      if (stack.length) { l.parent = stack[stack.length - 1]; l.parent.kids.push(l); }
      stack.push(l);
    }
    const top = b.lines.filter((l) => !l.parent);
    for (const l of top) resolve(l);
    if (!tied || tied.fate) { for (const l of top) mark(l, 'inner'); continue; }
    const flat = (ls: L[]): L[] => ls.flatMap((l) => (l.fate === 'replaced' ? flat(l.kids) : [l]));
    const kind = tied.kind;
    const differs = flat(top).some((l) => (l.head ?? tied.head) !== tied.head);
    if (!tied.user && ties(tied, top) && top.every((l) => !l.head || kindOfHead(l.head) === kind) && differs) {
      tied.fate = 'replaced';
      for (const l of flat(top)) { if (l.head === undefined) l.head = tied.head; l.fate = 'count'; l.home = tied.sheet; l.kind ??= kind; }
    } else for (const l of top) mark(l, 'inner');
  }

  // The counted lines: each line whose figures stand, the first sheet of each statement and year winning.
  const counted = all.filter((l) => l.fate === undefined || l.fate === 'count');
  const kindOf = (l: L) => l.kind ?? (l.head ? kindOfHead(l.head) : 'bs');
  const owner = new Map<string, string>();
  for (const l of counted) for (const y of l.parts.keys()) { const k = `${kindOf(l)}:${y}`; if (!owner.has(k)) owner.set(k, l.home ?? l.sheet); }
  const owns = (l: L, y: YearId) => owner.get(`${kindOf(l)}:${y}`) === (l.home ?? l.sheet);
  /** A line's figure as it counts in its head: by its entry's sign, or, taking its head from above, less taken off. */
  const signed = (l: L, value: number) => (l.e || l.user ? value * l.sign : l.less ? -value : value);
  const add = new Map<string, { value: number; tol: number; at: ReadRef[] }>();
  const put = (y: YearId, h: HeadId, value: number, pt: Part) => {
    const k = `${y}:${h}`, a = add.get(k) ?? { value: 0, tol: 0, at: [] };
    a.value += value; a.tol += pt.tol; a.at.push(value !== 0 && Math.sign(value) !== Math.sign(pt.value) ? { ...pt.ref, less: true } : pt.ref); add.set(k, a);
  };
  const said = new Set<string>(), unplaced: Unplaced[] = [], dropped = new Set<string>();
  for (const l of counted) {
    const values: Unplaced['values'] = [];
    for (const [y, pt] of l.parts) {
      if (!owns(l, y)) { dropped.add(l.sheet); continue; }
      if (!l.head) { values.push({ year: y, fy: fy[y], value: pt.value, raw: pt.ref.raw, cell: pt.ref.cell! }); continue; }
      put(y, l.head, signed(l, pt.value), pt);
      if (l.also && pt.value > 0) put(y, l.also, pt.value, pt);
    }
    if (values.length) unplaced.push({ key: l.key, sheet: l.sheet, cell: l.key.split('!')[1], label: l.label, say: l.head === '' ? l.say : undefined, values });
    else if (l.say && l.head && !said.has(l.key)) { said.add(l.key); notes.push(`${l.label} (sheet '${l.sheet}', ${l.key.split('!')[1]}) ${l.say}`); }
  }
  // Lines inside a line or a note give only heads the statement has nowhere else, one place each.
  const faceHeads = new Set(add.keys()), extra = new Map<string, L>();
  for (const l of all) {
    if (l.fate !== 'inner' || !l.head) continue;
    const src = l.block ?? l.parent;
    for (const [y, pt] of l.parts) {
      for (const [h, v] of [[l.head, signed(l, pt.value)], ...(l.also && pt.value > 0 ? [[l.also, pt.value]] : [])] as [HeadId, number][]) {
        const k = `${y}:${h}`;
        if (faceHeads.has(k) || (extra.has(k) && (extra.get(k)!.block ?? extra.get(k)!.parent) !== src)) continue;
        extra.set(k, l); put(y, h, v, pt);
      }
    }
  }
  for (const s of dropped) notes.push(`Sheet '${s}' repeats a statement and year already read from an earlier sheet, so its figures for them are left out.`);

  const figures: ReadFigure[] = [...add].map(([k, a]) => { const [year, head] = k.split(':') as [YearId, HeadId]; return { year, head, value: round2(a.value), at: a.at }; })
    .sort((a, b) => audited.indexOf(b.year) - audited.indexOf(a.year) || HEADS.findIndex((h) => h.id === a.head) - HEADS.findIndex((h) => h.id === b.head));
  const tolOf = new Map([...add].map(([k, a]) => [k, a.tol]));
  const years: ReadYear[] = [];
  for (const year of [...audited].reverse()) {
    const printed = new Map<string, Checked>();
    for (const t of totals) if (t.year === year && !printed.has(t.total) && owner.get(`${t.total === 'profit' ? 'pl' : 'bs'}:${year}`) === t.sheet) printed.set(t.total, { value: t.value, slack: t.tol });
    if (!figures.some((f) => f.year === year) && !printed.size) continue;
    figures.push(...nilFigures(year, opts.nil ?? [], figures));
    const got = new Map(figures.filter((f) => f.year === year).map((f) => [f.head, { value: f.value, slack: tolOf.get(`${year}:${f.head}`) ?? 0 }]));
    const checks = checksOf(got, printed);
    years.push({ year, fy: fy[year], checks, ties: checks.every((c) => c.state === 'ties') });
  }
  if (!figures.length && !unplaced.length) notes.push('No line of a balance sheet or a profit and loss account was found: check that the sheets hold the statements, with their years in a header row.');
  const used = units.filter((u) => u.used && u.mult !== undefined), mults = [...new Set(used.map((u) => u.mult))];
  const unit = mults.length === 1 ? { mult: used[0].mult!, word: used[0].word!, from: used.every((u) => u.from === 'chosen') ? 'chosen' as const : 'statement' as const } : undefined;
  return { years, figures, unit, notes, sheets: units, unplaced, ends, startYear };
}

/** A note's heading: "Note 3", "Schedule A: Sundry creditors" or "3 Long-term borrowings", its number and its words. */
function noteHead(text: string): { num: string; stem?: string } | undefined {
  const m = /^\s*(?:note|schedule|sch\.?|annexure)\s*(?:no\.?\s*)?[:.\-–—]?\s*([0-9]+[a-z]?|[a-z]{1,3})\b[\s:.)\-–—]*(.*)$/i.exec(text)
    ?? /^\s*(\d+(?:\.\d+)?)[\s.:)\-–—]+([a-z].*)$/i.exec(text);
  if (!m) return undefined;
  const stem = normLabel(m[2] ?? '').norm;
  return { num: m[1].toLowerCase(), ...(stem ? { stem } : {}) };
}
const sideOfHead = (h: HeadId | '' | undefined): 'l' | 'a' | undefined =>
  !h ? undefined : READ.checks.find((c) => c.id === 'liabilities')!.plus.includes(h) || h === 'tlDue12' ? 'l' : BS_HEADS.has(h) ? 'a' : undefined;
