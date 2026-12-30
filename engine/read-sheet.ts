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
import { READ, checksOf, nilFigures, statementOf, tiesOf, numbersOf, unitsIn, valueOf, type Checked, type CheckResult, type Num, type Read, type ReadFigure, type ReadRef, type ReadYear, type UnitWord } from './read';
import { HEADS, YEARS, fyLabels, type HeadId, type YearId } from './cma';
import { round2 } from './util';

export const READ_SHEET = DATA;

/**
 * A cell as the workbook holds it: row and column from 0, its value, whether its format is a date, the decimals shown,
 * whether its format is a percent, and `unread` for a formula the file holds with no figure saved (a file made by a
 * program that does not work its formulas out): never taken as nil.
 */
export interface SheetCell { r: number; c: number; v: number | string; date?: boolean; frac?: number; pct?: true; unread?: true; error?: string; mark?: 'dr' | 'cr'; crWord?: true }
export interface SheetRange { r0: number; c0: number; r1: number; c1: number }
export interface Sheet { name: string; cells: SheetCell[]; merges?: SheetRange[] }
/**
 * `startYear`: the year now running, as on the CMA (its a3 ends in March of it); the latest year end found if not given.
 * `units`: the units the borrower chose for a sheet, by its name. `as`: where the borrower says a line goes, by its label's
 * cell ("Balance sheet!A14"), '' to leave it out. `nil`: heads said nil in this statement ("a3:tax"). `ahead`: the
 * estimate and the projection are read too, the two years after the audited ones, as a CMA workbook prints them (CMA4a).
 */
export interface SheetOptions { startYear?: number; units?: Record<string, number>; as?: Record<string, HeadId | ''>; nil?: string[]; cr?: Record<string, CrMeans>; ahead?: boolean }
/** What "Cr" after a figure means on a sheet: credit (against Dr), or crore. */
export type CrMeans = 'credit' | 'crore';
/**
 * A sheet's units: its own words or the borrower's choice; never another sheet's (D-UX-406). `said`: the unit words its
 * header holds; `conflict`: two different scales named, so it is asked. `waits`: it has figures but no units yet.
 * `crAsks`: it writes Cr after figures with no Dr anywhere, so whether Cr is credit or crore is asked.
 */
/** `asked`: the page shows its units (`unitAsked`). `header`: the one unit its header names ("lakh"), if it names one. */
export interface SheetUnit { name: string; mult?: number; word?: string; from?: 'sheet' | 'chosen'; said?: string[]; conflict?: string[]; header?: string; used: boolean; waits?: true; cr?: CrMeans; crAsks?: true; asked?: true }
/**
 * Whether the page shows a sheet's units: when they wait, when its Cr is asked (a lakh sheet whose figures all say Cr reads
 * none until it is answered: Orchestrator 21's review of #344), or when any of its figures were read with them.
 */
export const unitAsked = (u: SheetUnit) => !!(u.waits || u.crAsks || (u.used && u.mult !== undefined));
/**
 * A line with figures that goes to no head: shown with its cells, for the borrower to say where it goes. `waits`: it holds
 * a figure and the borrower has not answered it, so its statement's checks wait (a sum never ties around a line left out).
 * `kind` and `side`: where it is printed; `heads`: the heads it may go to, that statement's alone, its side's first
 * (Orchestrator 21's walk of 0bb392d: a line among the liabilities is never offered as sales).
 */
export interface Unplaced {
  key: string; sheet: string; cell: string; label: string; say?: string; waits?: true; kind?: 'bs' | 'pl'; side?: 'l' | 'a'; heads: HeadId[];
  values: { year: YearId; fy: string; value: number; raw: string; cell: string; mult?: number; own?: true }[];
}
/**
 * A cell not read: a formula with no figure saved, an error, a figure with Cr whose meaning is asked, a figure written as
 * text that cannot be read ("12,34,567.00.00"), or a line with two figures for one year. Its head is never offered as nil.
 */
export interface Unread { sheet: string; cell: string; label: string; year?: YearId; head?: HeadId; why: 'formula' | 'error' | 'cr' | 'text' | 'twice'; error?: string }
export interface SheetRead extends Read { sheets: SheetUnit[]; unplaced: Unplaced[]; unread: Unread[]; ends: number[]; startYear?: number }

type Kind = 'bs' | 'pl';
type Section = Kind | 'notes' | 'skip';
type Entry = (typeof DATA.lines)[number] & { sign?: number; also?: string; side?: string; group?: string[]; say?: string; inside?: string; out?: string };
const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<HeadId, string>;
const isHead = (h: string): h is HeadId => h in LABEL;
/** The statement a head is looked for in: the balance sheet's, or else the profit and loss account's (drawings among them). */
const kindOfHead = (h: string): Kind => statementOf(h) ?? 'pl';

const whole = (m: string) => new RegExp(`^(?:${m})$`);
const TITLES = DATA.titles.map((t) => ({ re: whole(t.m), section: t.section as Section, form: 'form' in t && !!t.form }));
const SHEETS = DATA.sheetNames.map((t) => ({ re: whole(t.m), section: t.section as Section, form: 'form' in t && !!t.form }));
const SIDES = DATA.sides.map((s) => ({ re: whole(s.m), side: s.side as 'l' | 'a' }));
const HEADERISH = whole(DATA.headerish), NOTE_HEADER = whole(DATA.noteHeader);
const RELATIVE = DATA.relative.map((x) => ({ re: whole(x.m), back: x.back }));
const NIL = new Set(DATA.nil);
const TOTALS = DATA.totals.map((t) => ({ re: whole(t.m), total: t.total, kind: t.kind as Kind, loss: 'loss' in t && !!t.loss }));
/** The statement a printed total closes: the profit, before or after tax, the profit and loss account's; the rest the balance sheet's. */
const TOTAL_KIND = new Map(TOTALS.map((t) => [t.total, t.kind]));
const kindOfTotal = (t: string): Kind => TOTAL_KIND.get(t) ?? 'bs';
const IGNORE = DATA.ignore.map(whole);
const BARE_TOTAL = /^(?:grand )?total(?: [a-z])?$/;
const LINES = (DATA.lines as Entry[]).map((e, i) => ({ ...e, i, re: whole(e.m) }));
/** The lines of a CMA's own forms (Form II and Form III), read before the rest on those sheets: a head, a total or none. */
type FormEntry = { m: string; head?: string; kind?: string; ignore?: true; total?: string; sign?: number; also?: string; out?: string; side?: string; say?: string };
const FORMS = (DATA.forms as FormEntry[]).map((e, i) => ({ ...e, i: LINES.length + i, re: whole(e.m) }));
/** The words a header writes over a year to say which it is: audited, estimated or projected. */
const KIND_WORD = /^(?:(?:un)?audited|provisional|actuals?|estimated|estimates?|projected|projections?)$/;
const kindOfWord = (w: string): 'audited' | 'estimate' | 'projection' => (/^estimat/.test(w) ? 'estimate' : /^project/.test(w) ? 'projection' : 'audited');
/** The heads a credit balance (Cr) is normal for: the liabilities and the incomes; a debit (Dr) is normal for the rest. */
const CREDIT = new Set<string>([...READ.checks.find((c) => c.id === 'liabilities')!.plus, 'tlDue12', 'sales', 'otherIncome']);
type Mark = 'dr' | 'cr';
const normalMark = (h: HeadId | '' | undefined, side: 'l' | 'a' | undefined): Mark | undefined =>
  h ? (CREDIT.has(h) ? 'cr' : 'dr') : side === 'l' ? 'cr' : side === 'a' ? 'dr' : undefined;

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

/** The March year end a cell names: a date, "31 March 2026", "31-03-2026", "Mar-26", "2025-26", "FY26" or a bare 2026; several clear. */
function endsOf(cell: SheetCell): number[] {
  if (cell.unread) return [];
  if (typeof cell.v === 'number') {
    if (cell.date) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(cell.v) * 864e5); return d.getUTCMonth() === 2 ? [d.getUTCFullYear()] : []; }
    return Number.isInteger(cell.v) && cell.v >= 2000 && cell.v <= 2100 && !cell.frac && !cell.pct ? [cell.v] : [];
  }
  const t = cell.v.toLowerCase(), y = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s)), out: number[] = [];
  for (const m of t.matchAll(/\b(20\d\d)\s*[-–/]\s*(\d\d|20\d\d)\b/g)) if (y(m[2]) === Number(m[1]) + 1) out.push(y(m[2]));
  for (const m of t.matchAll(/\bmar(?:ch)?\b[\s\-.,'’]*(?:31(?:st)?\b[\s,]*)?(20\d\d|\d\d)\b/g)) out.push(y(m[1]));
  for (const m of t.matchAll(/\b31[\s\-./]0?3[\s\-./](20\d\d|\d\d)\b/g)) out.push(y(m[1]));
  for (const m of t.matchAll(/\b(20\d\d)-03-31\b/g)) out.push(Number(m[1]));
  // "FY26" or "FY 25-26": the year that ends in March 2026, as Indian statements write it.
  for (const m of t.matchAll(/\bfy\s*'?(\d\d)(?:\s*[-–/]\s*(\d\d))?\b/g)) out.push(m[2] && y(m[2]) === y(m[1]) + 1 ? y(m[2]) : y(m[1]));
  const bare = /^\s*(?:fy\s*)?(20\d\d)\s*$/.exec(t);
  if (bare) out.push(Number(bare[1]));
  return [...new Set(out)];
}

/**
 * A number as the workbook holds it, written out in full: to the 15 digits Excel keeps (so 10.499999999999998 is 10.5),
 * never in an exponent, and with no decimals cut (0.123456789 crore stays Rs. 12,34,567.89). Undefined past 15 digits.
 */
function plain(v: number): string | undefined {
  if (!Number.isFinite(v) || Math.abs(v) >= 1e15) return undefined;
  const p = Number(v.toPrecision(15)), s = String(p);
  return /e/i.test(s) ? p.toFixed(20).replace(/\.?0+$/, '') : s;
}

/**
 * A cell's figure, if it holds one: a number, a number written as text ("1,23,456.00", "(3.00)", "−3.00", "Rs. 500"), or
 * nil ("-"). Text may end in Dr or Cr (its \`mark\`; Cr may instead mean crore, so it is \`crWord\` until the sheet says)
 * or in a scale word ("12.50 lakh", its own \`mult\`). 'skip' for a percent, which is no amount. \`unread\`: a formula with no
 * figure saved.
 */
interface Got { num: Num; shown: number; nil?: true; mark?: Mark; crWord?: true; mult?: number; unread?: true; error?: string; looks?: true }
const ZERO: Num = { raw: '', digits: '0', frac: 0, negative: false };
function figureOf(cell: SheetCell): Got | 'skip' | undefined {
  if (cell.unread) return { num: ZERO, shown: 0, unread: true, ...(cell.error ? { error: cell.error } : {}) };
  if (cell.date) return undefined;
  if (typeof cell.v === 'number') {
    if (cell.pct) return 'skip';
    const s = plain(cell.v), num = s === undefined ? undefined : numbersOf(s)[0];
    return num && { num: { ...num, raw: cell.frac !== undefined ? cell.v.toFixed(cell.frac) : s! }, shown: cell.frac ?? num.frac, ...(cell.mark ? { mark: cell.mark } : {}), ...(cell.crWord ? { crWord: true as const } : {}) };
  }
  const t = cell.v.trim();
  if (NIL.has(t.toLowerCase())) return { num: { raw: t, digits: '0', frac: 0, negative: false }, shown: 99, nil: true };
  if (/\d\s*%$/.test(t)) return 'skip';
  // A sign or a bracket before the rupee ("−₹3.00", "-Rs. 5", "(₹ 3.00)"), a minus set apart ("- 5.00"), and "/-" after
  // the figure, as Indian accounts write them.
  let bare = t.replace(/\s*\/-(?=\s*(?:[a-z]+\.?)?$)/i, '').replace(/^(\(?)\s*([-–−]?)\s*(?:₹|rs\.?|inr)\s*/i, '$1$2').replace(/^(\(?)[–−]/, '$1-').replace(/^(\(?)-\s+(?=\d)/, '$1-').replace(/^\(\s+/, '(').replace(/\s+\)$/, ')');
  const out: Omit<Got, 'num' | 'shown'> = {};
  // Dr or Cr before the figure ("Dr 100", "(Dr) 5"); Cr may be crore, as after it.
  const lead = /^\(?(dr|cr)\.?\)?\s*(?=[-(\d])/i.exec(bare);
  if (lead) { if (lead[1].toLowerCase() === 'dr') out.mark = 'dr'; else out.crWord = true; bare = bare.slice(lead[0].length); }
  const tail = lead ? null : /^(.*?\d\)?)\s*([a-z'’]+\.?)$/i.exec(bare);
  if (tail) {
    const w = tail[2].toLowerCase().replace(/\.$/, ''), u = unitsIn(tail[2]).unit;
    if (w === 'dr') out.mark = 'dr';
    else if (w === 'cr') out.crWord = true;
    else if (u && u.mult !== 1) out.mult = u.mult;
    else return looks(cell, t);
    bare = tail[1];
  }
  if (!/^\(?-?\d[\d,]*(?:\.\d+)?\)?$/.test(bare) || (bare.startsWith('(') !== bare.endsWith(')'))) return looks(cell, t);
  const num = numbersOf(bare)[0];
  return num ? { num: { ...num, raw: t }, shown: num.frac, ...out } : looks(cell, t);
}
/**
 * Text that is a figure but cannot be read ("12,34,567.00.00", "5,000 -"): digits, and no letters but a rupee, Dr, Cr,
 * "only" or a scale word; never a year or a date. Unread, so its head is never offered as nil (Orchestrator 21's review of
 * #344); words to its left make it a line's, else it is words (a numbering such as "1.").
 */
function looks(cell: SheetCell, t: string): Got | undefined {
  if (!/\d/.test(t) || endsOf(cell).length || /^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}$/.test(t)) return undefined;
  const rest = t.toLowerCase().replace(/\b(?:rs|inr|dr|cr|crs|only|lakhs?|lacs?|crores?|mn|millions?|thousands?|k|l)\b\.?/g, '');
  return /[a-z]/.test(rest) ? undefined : { num: { ...ZERO, raw: t }, shown: 0, unread: true, looks: true };
}

interface ColState { end?: number; back?: number; note?: boolean }
interface Fig { col: number; cell: string; num: Num; shown: number; nil?: true; mark?: Mark; crWord?: true; mult?: number; unread?: true; error?: string; looks?: true; end?: number; back?: number }
/** `no`: the line's number printed in a cell of its own to the left of its words, as a CMA's forms print it ("3", "15"). */
interface Span { label: string; col: number; depth: number; cell: string; figs: Fig[]; noteRef?: string; twice?: boolean; no?: string }
interface Row { r: number; texts: { c: number; text: string }[]; spans: Span[]; header: boolean }
interface Parsed { sheet: Sheet; rows: Row[]; cut?: true; unit?: UnitWord; said: string[]; conflict?: string[]; ends: number[]; sheetEnd?: number; relative: boolean; kinds: { end: number; word: string }[] }

/** One sheet's rows: which columns hold which year (from the header rows), its units, and each line's label and figures. */
function parse(sheet: Sheet): Parsed {
  const byRow = new Map<number, SheetCell[]>(), at = new Map<string, SheetCell>();
  let maxC = 0;
  for (const cell of sheet.cells) {
    const row = byRow.get(cell.r) ?? []; row.push(cell); byRow.set(cell.r, row);
    at.set(`${cell.r}:${cell.c}`, cell); if (cell.c > maxC) maxC = cell.c;
  }
  const rowKeys = [...byRow.keys()].sort((a, b) => a - b);
  // A merged header (a year over two columns) repeats its words in each cell it covers; only within the rows and columns
  // that hold cells, each merge once, and no more cells walked than the cells read, so a merge over the whole sheet, or
  // thousands of copies of one, cost nothing (Orchestrator 21's review of #344: 5,000 copies of A1:CV100 took 4 s).
  const ghosts = new Map<number, SheetCell[]>(), ghosted = new Set<string>(), once = new Set<string>();
  let walked = 0, cut = false;
  merges: for (const m of sheet.merges ?? []) {
    const id = `${m.r0}:${m.c0}:${m.r1}:${m.c1}`;
    if (once.has(id)) continue;
    once.add(id);
    const top = at.get(`${m.r0}:${m.c0}`);
    if (!top || (typeof top.v === 'number' && !top.date)) continue;
    const c1 = Math.min(m.c1, maxC);
    // The first row at or below the merge's top, by halving: walking from the top for each of many merges would be slow.
    let lo = 0, hi = rowKeys.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (rowKeys[mid] < m.r0) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < rowKeys.length; i++) {
      const r = rowKeys[i];
      if (r > m.r1) break;
      if (++walked > DATA.maxCells) { cut = true; break merges; }
      // Only where the sheet holds no cell of its own and no other merge reached: merges never overlap in Excel.
      for (let c = m.c0; c <= c1; c++) {
        if (++walked > DATA.maxCells) { cut = true; break merges; }
        if ((r !== m.r0 || c !== m.c0) && !at.has(`${r}:${c}`) && !ghosted.has(`${r}:${c}`)) { const g = ghosts.get(r) ?? []; g.push({ ...top, r, c }); ghosts.set(r, g); ghosted.add(`${r}:${c}`); }
      }
    }
  }
  const cols = new Map<number, ColState>(), rows: Row[] = [], ends: number[] = [], heads: string[] = [], kinds: Parsed['kinds'] = [], above = new Map<number, string>();
  let seenData = false, relative = false;
  for (const r of rowKeys) {
    const cells = byRow.get(r)!.sort((a, b) => a.c - b.c);
    const figs = cells.map((x) => ({ x, f: figureOf(x) }));
    const texts = figs.filter((z) => !z.f && typeof z.x.v === 'string' && z.x.v.trim()).map((z) => ({ c: z.x.c, text: String(z.x.v) }));
    // Text that only looks like a figure never makes a row a line: a numbering ("1.") beside a side's heading.
    const numbers = figs.filter((z) => z.f && z.f !== 'skip' && !z.f.looks && (z.f.unread || !z.f.nil));
    // A header row: no figures, or only years (2026, or "2026" in a CSV) beside words a header uses; once figures have
    // begun, only with such a word, so a line of sums that happen to be 2026 and 2025 stays a line.
    const headerish = (t: { text: string }) => { const n = normLabel(t.text).norm; return HEADERISH.test(n) || NOTE_HEADER.test(n); };
    const yearRow = numbers.length > 0 && numbers.every((z) => endsOf(z.x).length === 1)
      && texts.every((t) => !normLabel(t.text).norm || headerish(t)) && (!seenData || texts.some(headerish));
    const header = numbers.length === 0 || yearRow;
    if (header) {
      const all = [...cells, ...(ghosts.get(r) ?? [])].sort((a, b) => a.c - b.c);
      const effect = new Map<number, ColState | 'keep' | 'clear'>();
      let sets = false;
      for (const x of all) {
        if (effect.has(x.c) && effect.get(x.c) !== 'keep' && effect.get(x.c) !== 'clear') continue;
        const found = endsOf(x), n = typeof x.v === 'string' ? normLabel(x.v).norm : '';
        const rel = n ? RELATIVE.find((q) => q.re.test(n)) : undefined;
        // "Audited", "Estimated" or "Projected" under a year: what the workbook calls that year, checked against the CMA's.
        // Written above the year, it waits for it.
        const was = cols.get(x.c)?.end;
        if (n && KIND_WORD.test(n) && !found.length) { if (was === undefined) above.set(x.c, n); else if (!kinds.some((k) => k.end === was)) kinds.push({ end: was, word: n }); }
        if (found.length === 1 && above.has(x.c) && !kinds.some((k) => k.end === found[0])) kinds.push({ end: found[0], word: above.get(x.c)! });
        if (found.length === 1) { effect.set(x.c, { end: found[0] }); ends.push(found[0]); sets = true; }
        else if (found.length > 1) effect.set(x.c, 'clear');
        else if (rel) { effect.set(x.c, { back: rel.back }); sets = true; relative = true; }
        else if (n && NOTE_HEADER.test(n)) { effect.set(x.c, { note: true }); sets = true; }
        else if (!n || HEADERISH.test(n)) effect.set(x.c, 'keep');
        else effect.set(x.c, 'clear');
      }
      if (sets) for (const [c, e] of effect) { if (e === 'clear') cols.delete(c); else if (e !== 'keep') cols.set(c, e); }
      // The units are read from the header cells above the first figures, each cell on its own.
      if (!seenData) heads.push(...texts.map((t) => t.text));
    }
    if (!yearRow && numbers.length) seenData = true;
    // The lines: consecutive words make a label, and the figures to their right are its, until the next words.
    const spans: Span[] = [];
    if (!header) {
      let cur: Span | undefined, lastText = -2, no: string | undefined;
      for (const z of figs) {
        const x = z.x, f = z.f && z.f !== 'skip' && z.f.looks && !cur ? undefined : z.f;
        if (f === 'skip') continue;
        if (!f) {
          if (typeof x.v !== 'string' || !x.v.trim() || x.date) continue;
          // Dr or Cr in its own cell after a figure ("P&L account | 5.00 | Dr") is that figure's, as if written after it.
          const own = /^\(?(dr|cr)\.?\)?$/i.exec(x.v.trim()), last = cur?.figs[cur.figs.length - 1];
          if (own && last && !last.mark && !last.crWord && !last.nil && !last.unread) { if (own[1].toLowerCase() === 'dr') last.mark = 'dr'; else last.crWord = true; continue; }
          if (cur && lastText === x.c - 1 && !cur.figs.length) cur.label += ' ' + x.v.trim();
          else {
            const lead = /^\s*/.exec(x.v)![0].length;
            cur = { label: x.v.trim(), col: x.c, depth: x.c * 1000 + lead, cell: cellName(r, x.c), figs: [], ...(no && !spans.length ? { no } : {}) };
            spans.push(cur);
          }
          lastText = x.c;
          continue;
        }
        const st = cols.get(x.c);
        // Figures with no words to their left: a sum printed alone, or a line's number in a cell of its own.
        if (!cur) { if (!f.nil && !f.unread && !f.mult && f.num.frac === 0 && !f.num.negative && f.num.digits.length <= 3) no = f.num.digits; continue; }
        if (st?.note) { if (!f.nil && !f.unread && f.num.frac === 0) cur.noteRef = f.num.digits; continue; }
        cur.figs.push({ col: x.c, cell: cellName(r, x.c), num: f.num, shown: f.shown, nil: f.nil, mark: f.mark, crWord: f.crWord, mult: f.mult, unread: f.unread, error: f.error, looks: f.looks, end: st?.end, back: st?.back });
      }
      for (const s of spans) {
        const ref = /\b(?:note|sch(?:edule)?\.?)\s*(?:no\.?\s*)?([0-9]+[a-z]?|[a-z])\s*\)?\s*$/i.exec(s.label);
        if (ref && !s.noteRef) s.noteRef = ref[1].toLowerCase();
      }
    }
    rows.push({ r, texts, spans, header });
  }
  const each = [...new Set(ends)], u = unitsIn(heads);
  return { sheet, rows, ...(cut ? { cut: true as const } : {}), unit: u.unit, said: u.said, conflict: u.conflict, ends: each, sheetEnd: each.length === 1 ? each[0] : undefined, relative, kinds };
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

/**
 * A line of a CMA's own form (Form II, Form III): the form's words for it first, then the same with the heading over it
 * ("9 Interest" over "(a) On working capital"), then the statements' words, alone and then with the heading. The heading
 * only ever finds a head: it never leaves a line out, nor makes it a total.
 */
function classifyForm(norm: string, over: string | undefined, section: Kind, side: 'l' | 'a' | undefined): Cls {
  const fit = (n: string, heads: boolean) => FORMS.find((x) => x.re.test(n) && (!x.kind || x.kind === section) && (!x.side || x.side === side) && (!heads || x.head !== undefined));
  const as = (e: (typeof FORMS)[number]): Cls => (e.ignore ? { t: 'ignore' } : e.total ? { t: 'total', total: e.total, loss: false } : { t: 'line', e: e as unknown as (typeof LINES)[number] });
  const both = over ? `${over} ${norm}`.trim() : undefined;
  const own = norm ? fit(norm, false) : undefined, up = both ? fit(both, true) : undefined;
  if (own) return as(own);
  if (up) return as(up);
  const plain = classify(norm, section, side, [section]);
  if (plain.t !== 'none' || !both) return plain;
  const c = classify(both, section, side, [section]);
  return c.t === 'line' ? c : { t: 'none' };
}

/** A line's numbering, from its own cell and its words ("15", "(a)", "28 (i)"): 1 for a number, 2 for a roman numeral, 3 for a letter. */
const NUMBERING = /^\s*((?:(?:\(\s*(?:\d+|[ivx]+|[a-z])\s*\)|(?:\d+|[ivx]+|[a-z])[.)]|\d+(?=\s))\s*)+)/i;
function numbering(no: string | undefined, label: string): { level: number; rest: string } {
  const m = NUMBERING.exec(label), tokens = [...(no ? [no] : []), ...(m ? m[1].match(/\d+|[ivx]+|[a-z]/gi) ?? [] : [])];
  const last = tokens[tokens.length - 1], rest = m ? label.slice(m[0].length) : label;
  return { level: !last ? 0 : /^\d+$/.test(last) ? 1 : /^[ivx]+$/.test(last) ? 2 : /^[a-z]$/.test(last) ? 3 : 0, rest };
}
/** A heading's words with what it holds in brackets kept: "Investments (other than long-term investments)". */
const keepNorm = (rest: string) => normLabel(rest.replace(/[()[\]]/g, ' ')).norm;

interface Part { year: YearId; value: number; tol: number; mark?: Mark; ref: ReadRef }
interface L {
  sheet: string; key: string; label: string; less: boolean; depth: number; lane: string; kind?: Kind; section?: Section; side?: 'l' | 'a';
  head?: HeadId | ''; sign: number; e?: (typeof LINES)[number]; also?: HeadId; say?: string; user?: boolean;
  parts: Map<YearId, Part>; noteRef?: string; norm: string; home?: string;
  kids: L[]; parent?: L; block?: Block;
  fate?: 'count' | 'replaced' | 'inner';
}
interface Block { sheet: string; num?: string; stem?: string; lines: L[]; kind?: Kind; face?: L }
interface Total { total: string; year: YearId; value: number; tol: number; sheet: string }
/** What holds a year's checks until the borrower answers it: a line not placed, a cell not read, a sheet with no units. */
/** What a year's checks wait for; on one side of the balance sheet when `side` is known, else on both. */
// `line`: a line not yet placed, which gives a head but never a printed total.
interface Held { year: YearId; kind?: Kind; side?: 'l' | 'a'; what: string; line?: true }
const CRORE = READ.unitChoices.find((u) => u.word === 'crore')!.mult;
/** The heads a check adds up; a line within another, whose parts do not add up to it, never gives one of them. */
const SUMMED = new Set<string>(READ.checks.flatMap((c) => [...c.plus, ...((c as { minus?: string[] }).minus ?? [])]));

/** The workbook's figures for the CMA heads, each from its cell, with the statement's own checks, year by year. */
export function readSheets(sheets: Sheet[], opts: SheetOptions = {}): SheetRead {
  const notes: string[] = [];
  const empty = (extra: Partial<SheetRead> = {}): SheetRead => ({ years: [], figures: [], notes, sheets: [], unplaced: [], unread: [], ends: [], ...extra });
  const cellCount = sheets.reduce((s, x) => s + x.cells.length, 0);
  if (cellCount > DATA.maxCells) { notes.push(`The workbook holds ${cellCount.toLocaleString('en-IN')} cells, more than the ${DATA.maxCells.toLocaleString('en-IN')} read here: keep only the statements' sheets and try again.`); return empty(); }
  const parsed = sheets.map(parse);
  // Merges past the cells read here are not spread: say so, never pass over it (Orchestrator 22's review of cb2725c, N5).
  for (const p of parsed) if (p.cut) notes.push(`Sheet ‘${p.sheet.name}’ has more merged cells than are read here, so a heading over merged cells may be read in its first cell only. Unmerge them in Excel, save the file, and choose it again.`);

  // The years: each year end found. None anywhere and the reading stops: a year is never assumed.
  const ends = [...new Set(parsed.flatMap((p) => p.ends))].sort((a, b) => b - a);
  const latest = ends[0];
  if (latest === undefined) {
    notes.push(parsed.some((p) => p.relative)
      ? 'The sheets say “current year” and “previous year” but not which years they are: add the year end, such as “31 March 2026”, to the header row and choose the file again.'
      : 'The years the statements are for were not found: name them in a header row, such as “31 March 2026”, and try again.');
    return empty({ sheets: parsed.map((p) => ({ name: p.sheet.name, used: false })) });
  }
  // With the years ahead (a CMA workbook), the estimate and the projection follow the audited years; with no year given,
  // the latest year the workbook calls audited is the last audited one.
  const audited = YEARS.filter((y) => y.kind === 'audited').map((y) => y.id as YearId);
  const span = opts.ahead ? YEARS.map((y) => y.id as YearId) : audited;
  const marked = parsed.flatMap((p) => p.kinds).filter((k) => kindOfWord(k.word) === 'audited').map((k) => k.end);
  const startYear = opts.startYear ?? (opts.ahead && marked.length ? Math.max(...marked) : latest);
  const fy = fyLabels(startYear);
  const yearOfEnd = (end: number) => span[end - (startYear - audited.length + 1)];
  const left = ends.filter((e) => !yearOfEnd(e)).sort((a, b) => a - b);
  if (left.length) notes.push(`The year${left.length > 1 ? 's' : ''} ended March ${left.join(', March ')} ${left.length > 1 ? 'are' : 'is'} not among the ${opts.ahead ? 'years of this CMA' : 'audited years here'} (${span.map((a) => fy[a]).join(', ')}), so left out.`);
  // A year the workbook calls audited, estimated or projected that this CMA takes as another: said, never changed.
  const KIND_SAID = { audited: 'an audited year', estimate: 'the estimate', projection: 'the projection' } as const;
  const misnamed = new Map<number, string>();
  for (const k of parsed.flatMap((p) => p.kinds)) {
    const y = yearOfEnd(k.end), kind = YEARS.find((x) => x.id === y)?.kind as keyof typeof KIND_SAID | undefined;
    if (y && kind && kind !== kindOfWord(k.word) && !misnamed.has(k.end)) misnamed.set(k.end, `The workbook calls the year ended March ${k.end} ${k.word}, but this CMA takes it as ${KIND_SAID[kind]} (${fy[y]}): check the year the CMA is for.`);
  }
  notes.push(...misnamed.values());

  // The units, sheet by sheet: the borrower's choice, else the sheet's own words; never another sheet's (D-UX-406).
  const units: SheetUnit[] = parsed.map((p) => {
    const base: SheetUnit = { name: p.sheet.name, used: false, ...(p.said.length ? { said: p.said } : {}), ...(p.conflict ? { conflict: p.conflict } : {}), ...(p.unit ? { header: p.unit.word } : {}) };
    const chosen = opts.units?.[p.sheet.name], pick = chosen !== undefined ? READ.unitChoices.find((u) => u.mult === chosen) : undefined;
    if (pick) return { ...base, mult: pick.mult, word: pick.word, from: 'chosen' };
    if (p.unit) return { ...base, mult: p.unit.mult, word: p.unit.word, from: 'sheet' };
    return base;
  });

  // The lines, sheet by sheet, with their section, side, lane and note.
  const all: L[] = [], blocks: Block[] = [], totals: Total[] = [], skipped = new Map<string, number[]>();
  const faces: { sheet: string; lane: string; items: (L | { brk: number })[] }[] = [];
  const unread: Unread[] = [], held: Held[] = [], derived = new Set<string>(), read = new Set<string>();
  // A sheet read in part: the title a skipped part began under ("Form IV" under Forms II and III on one sheet).
  const skipFrom = new Map<string, string>();
  parsed.forEach((p, si) => {
    const unit = units[si];
    const name = p.sheet.name, sheetNorm = normLabel(name).norm;
    const byName = SHEETS.find((x) => x.re.test(sheetNorm));
    let section = byName?.section, form = !!byName?.form;
    // On a CMA's form, the headings over the line being read, each with its numbering's level.
    const over: { level: number; key: string }[] = [];
    // On a form, the numbered lines with figures over the line being read, each with its level and head: "of which
    // salaries" is taken out of the line it sits under only when that line is the head it comes out of (review of #585).
    const figAt: { level: number; head?: string }[] = [];
    const heading = (level: number, key: string) => { if (!level) over.length = 0; else while (over.length && over[over.length - 1].level >= level) over.pop(); over.push({ level, key }); };
    // A sheet with no title: its kind by the lines it holds.
    if (!section && !p.rows.some((row) => row.texts.some((t) => TITLES.some((x) => x.re.test(normLabel(t.text).norm))))) {
      let bs = 0, pl = 0;
      for (const row of p.rows) for (const s of row.spans) { const n = normLabel(s.label).norm; if (LINES.some((e) => e.kind === 'bs' && e.re.test(n))) bs++; if (LINES.some((e) => e.kind === 'pl' && e.re.test(n))) pl++; }
      if (bs || pl) section = pl > bs ? 'pl' : 'bs';
    }
    if (p.relative && !p.ends.length) notes.push(`Sheet ‘${name}’ says “current year” and “previous year” without naming them: read as the years ended March ${latest} and March ${latest - 1}, the latest the workbook names. If not, add its year end to its header.`);
    // "Cr" after a figure: credit where the sheet also writes Dr; crore where the sheet is in crore and every figure says
    // Cr; else the borrower says which (D-UX-406).
    const figsAll = p.rows.flatMap((row) => row.spans.flatMap((s) => s.figs)).filter((f) => !f.nil && !f.unread);
    if (figsAll.some((f) => f.crWord)) {
      const auto: CrMeans | undefined = figsAll.some((f) => f.mark === 'dr') ? 'credit' : unit.mult === CRORE && figsAll.every((f) => f.crWord) ? 'crore' : undefined;
      const cr = opts.cr?.[name] ?? auto;
      if (!auto) unit.crAsks = true;
      if (cr) unit.cr = cr;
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
    // "Less:" on a row of its own takes away the line under it, in its lane (Orchestrator 21's review of #344).
    const lessNext = new Set<string>();
    for (const row of p.rows) {
      if (!row.spans.length) {
        let words = true;
        for (const t of row.texts) {
          const { norm, less: alone } = normLabel(t.text);
          if (!norm && alone) { lessNext.add(laneOf(t.c)); continue; }
          const title = TITLES.find((x) => x.re.test(norm));
          // A title of a part never read (ratios, flows, Forms I, IV to VI) only at a sheet's top or on a CMA's form: the
          // "Ratios" note of a Schedule III notes sheet is a note like the rest (review of #585).
          if (title && t === row.texts[0] && !(title.section === 'skip' && section && !form)) {
            if (title.section === 'skip' && !skipFrom.has(name)) skipFrom.set(name, t.text.trim());
            section = title.section; form = title.form; over.length = 0; figAt.length = 0; words = false; sides.clear(); lessNext.clear(); block = undefined; brk(undefined, -1); break; }
          const side = SIDES.find((x) => x.re.test(norm));
          if (side) { sides.set(laneOf(t.c), side.side); if (!section) section = 'bs'; over.length = 0; words = false; brk(laneOf(t.c), -1); continue; }
          const head = section === 'notes' || !section ? noteHead(t.text) : undefined;
          if (head && t === row.texts[0]) { block = { sheet: name, ...head, lines: [] }; blocks.push(block); continue; }
          if (!row.header) brk(laneOf(t.c), t.c * 1000 + (/^\s*/.exec(t.text)![0].length));
        }
        // A heading on a form ("(i) Raw materials", "Current liabilities"), never the header over the years.
        if (form && words && row.texts.some((t) => { const n = normLabel(t.text).norm; return n && !HEADERISH.test(n) && !endsOf({ r: 0, c: 0, v: t.text }).length; })) {
          const { level, rest } = numbering(undefined, row.texts.map((t) => t.text.trim()).join(' '));
          heading(level, keepNorm(rest));
        }
        continue;
      }
      for (const s of row.spans) {
        const lane = laneOf(s.col), side = sides.get(lane);
        // A sheet worked from the others (Form IV, V or VI, or ratios) is never read: its figures are already counted.
        if (section === 'skip') { if (s.figs.length) derived.add(name); continue; }
        const onForm = form && (section === 'bs' || section === 'pl'), num = onForm ? numbering(s.no, s.label) : undefined;
        if (num && !s.figs.length) { heading(num.level, keepNorm(num.rest)); continue; }
        if (num?.level) while (over.length && over[over.length - 1].level >= num.level) over.pop();
        if (!s.figs.length) { if (section !== 'notes') brk(lane, s.depth); continue; }
        read.add(name);
        if (section === 'notes' && s === row.spans[0]) {
          const head = noteHead(s.label);
          if (head) { block = { sheet: name, ...head, lines: [] }; blocks.push(block); continue; }
        }
        const { norm, less: lessWord } = normLabel(s.label);
        const less = lessNext.delete(lane) || lessWord;
        const key = `${name}!${s.cell}`;
        // A line printed in one statement goes only to a head of that statement: a line among the liabilities placed as sales
        // is refused and still waits (Orchestrator 21's walk of 0bb392d). Drawings belong to neither and go anywhere.
        const asked = opts.as?.[key], st = asked && isHead(asked) ? statementOf(asked) : undefined;
        const user = (section === 'bs' || section === 'pl') && st && st !== section ? undefined : asked;
        const kinds: Kind[] = section === 'pl' ? ['pl'] : section === 'bs' ? ['bs'] : ['bs', 'pl'];
        let cls: Cls = user !== undefined ? { t: 'none' } : num ? classifyForm(norm || keepNorm(num.rest), over[over.length - 1]?.key, section as Kind, side) : classify(norm, section, side, kinds);
        if (num) {
          const parent = num.level ? [...figAt].reverse().find((x) => x.level < num.level) : undefined;
          if (cls.t === 'line' && cls.e.out && parent?.head !== cls.e.out) cls = { t: 'none' };
          while (figAt.length && figAt[figAt.length - 1].level >= num.level) figAt.pop();
          figAt.push({ level: num.level, head: user || (cls.t === 'line' ? cls.e.head : undefined) });
        }
        const named = user || (cls.t === 'line' ? cls.e.head : '');
        const kindHere: Kind | undefined = section === 'bs' || section === 'pl' ? section : named && isHead(named) ? kindOfHead(named) : cls.t === 'total' ? kindOfTotal(cls.total) : undefined;
        // The figures, a year each: a column's year, else the sheet's one year (not beside a figure under its own year:
        // a note's number in a column with no heading). Two in one year and the line is not read, and holds its checks.
        const parts = new Map<YearId, Part>(), seen = new Map<YearId, Fig>(), twice = new Set<YearId>();
        const dated = s.figs.some((f) => f.end !== undefined || f.back !== undefined);
        for (const f of s.figs) {
          const end = f.end ?? (f.back !== undefined ? (p.ends[0] ?? latest) - f.back : dated ? undefined : p.sheetEnd);
          const year = end !== undefined ? yearOfEnd(end) : undefined;
          if (!year) continue;
          if (seen.has(year)) { twice.add(year); continue; }
          seen.set(year, f);
          if (f.unread || (f.crWord && !unit.cr)) {
            unread.push({ sheet: name, cell: f.cell, label: s.label, year, ...(named && isHead(named) ? { head: named } : {}), why: f.unread ? (f.error ? 'error' : f.looks ? 'text' : 'formula') : 'cr', ...(f.error ? { error: f.error } : {}) });
            if (section) held.push({ year, kind: kindHere, ...(side ? { side } : {}), what: `${s.label.trim()} (${name}!${f.cell})` });
            continue;
          }
          const mult = f.mult ?? (f.crWord && unit.cr === 'crore' ? CRORE : unit.mult);
          if (mult === undefined) { if (!f.nil && section) held.push({ year, kind: kindHere, what: `the units of sheet ‘${name}’` }); continue; }
          const mark: Mark | undefined = f.mark ?? (f.crWord && unit.cr === 'credit' ? 'cr' : undefined);
          parts.set(year, { year, value: valueOf(f.num, mult), tol: f.nil ? 0 : (0.5 * mult) / 10 ** f.shown, ...(mark ? { mark } : {}), ref: { page: 0, line: row.r + 1, n: f.col + 1, raw: f.num.raw, text: s.label, sheet: name, cell: f.cell, mult, label: s.label, ...(f.mult !== undefined || (f.crWord && unit.cr === 'crore' && /cr/i.test(f.num.raw)) ? { own: true as const } : {}) } });
        }
        if (twice.size) {
          skipped.set(name, [...(skipped.get(name) ?? []), row.r + 1]);
          // Its head is never offered as nil, and its statement's checks wait (Orchestrator 21's review of #344).
          for (const [year, f] of seen) if (!unread.some((x) => x.sheet === name && x.cell === f.cell)) {
            unread.push({ sheet: name, cell: f.cell, label: s.label, year, ...(named && isHead(named) ? { head: named } : {}), why: 'twice' });
            if (section) held.push({ year, kind: kindHere, ...(side ? { side } : {}), what: `${s.label.trim()} (${name}!${f.cell})` });
          }
          continue;
        }
        if (!parts.size) continue;
        unit.used = true;
        if (cls.t === 'total') {
          if (section === 'notes') continue;
          // A printed total is as printed; a loss, or a profit (before tax or after) marked Dr, is taken off.
          for (const pt of parts.values()) totals.push({ total: cls.total, year: pt.year, value: cls.loss || (kindOfTotal(cls.total) === 'pl' && pt.mark === 'dr') ? -Math.abs(pt.value) : pt.value, tol: pt.tol, sheet: name });
          brk(lane, -1);
          continue;
        }
        if (cls.t === 'ignore') { if (section !== 'notes') brk(lane, s.depth); continue; }
        const e = cls.t === 'line' ? cls.e : undefined;
        const line: L = {
          sheet: name, key, label: s.label, less, depth: depthOf(s), lane, section, side, norm, parts, noteRef: s.noteRef, kids: [],
          head: user !== undefined ? user : e?.head as HeadId | '' | undefined, sign: user !== undefined ? 1 : e?.sign ?? 1,
          e, also: e?.also as HeadId | undefined, say: e?.say, user: user !== undefined,
          kind: section === 'bs' || section === 'pl' ? section : undefined,
        };
        if (line.head && line.kind === undefined) line.kind = kindOfHead(line.head);
        all.push(line);
        if (section === 'notes') { line.block = block; if (block) block.lines.push(line); else { const loose: Block = { sheet: name, lines: [line] }; blocks.push(loose); line.block = loose; } }
        // On a form each line stands alone: its numbering, not its indent, says what it is part of.
        else if (!num) faceOf(lane).items.push(line);
      }
    }
  });
  for (const sheet of derived) notes.push(read.has(sheet)
    ? `Sheet ‘${sheet}’, from ‘${skipFrom.get(sheet) ?? 'its title'}’ on, is not read: the CMA works it out from the operating statement and the balance sheet.`
    : `Sheet ‘${sheet}’ is not read: the CMA works it out from the operating statement and the balance sheet.`);
  for (const [sheet, rs] of skipped) notes.push(`Sheet ‘${sheet}’, row${rs.length > 1 ? 's' : ''} ${rs.join(', ')}: two figures for the same year on one line, so not read (never taken as nil). Keep one figure per year on ${rs.length > 1 ? 'each' : 'it'}, save the file, and choose it again.`);
  // A sheet waits for its units only when a figure needs them: not one with its own scale word, unread, or Cr read as crore.
  for (const u of units) if (u.mult === undefined && !(derived.has(u.name) && !read.has(u.name)) && parsed.find((p) => p.sheet.name === u.name)!.rows.some((r) => r.spans.some((s) => s.figs.some((f) => !f.nil && !f.unread && !f.mult && !(f.crWord && u.cr === 'crore'))))) {
    u.waits = true;
    notes.push(u.conflict
      ? `Sheet ‘${u.name}’ names two units (${u.conflict.join(' and ')}): say which its figures are in.`
      : `Sheet ‘${u.name}’ does not say its units: say whether its figures are in rupees, thousand, lakh, million or crore.`);
  }
  for (const u of units) if (u.crAsks && !u.cr) notes.push(`Sheet ‘${u.name}’ writes Cr after figures and Dr nowhere: say whether Cr there means credit or crore.`);
  const formulas = new Map<string, string[]>();
  for (const x of unread) if (x.why === 'formula') formulas.set(x.sheet, [...(formulas.get(x.sheet) ?? []), x.cell]);
  for (const [sheet, cells] of formulas) notes.push(`Sheet ‘${sheet}’, cell${cells.length > 1 ? 's' : ''} ${cells.join(', ')}: a formula with no figure saved in the file, so not read (never taken as nil). Open the file in Excel, save it, and choose it again.`);
  const errors = new Map<string, string[]>();
  for (const x of unread) if (x.why === 'error') errors.set(x.sheet, [...(errors.get(x.sheet) ?? []), `${x.cell} (${x.error})`]);
  const texts = new Map<string, string[]>();
  for (const x of unread) if (x.why === 'text') texts.set(x.sheet, [...(texts.get(x.sheet) ?? []), x.cell]);
  for (const [sheet, cells] of texts) notes.push(`Sheet ‘${sheet}’, cell${cells.length > 1 ? 's' : ''} ${cells.join(', ')}: a figure written as text that could not be read, so not read (never taken as nil). Type it as a number in Excel, save the file, and choose it again.`);
  for (const [sheet, cells] of errors) notes.push(`Sheet ‘${sheet}’, cell${cells.length > 1 ? 's' : ''} ${cells.join(', ')}: an error in place of a figure, so not read (never taken as nil). Correct it in Excel, save the file, and choose it again.`);

  // How a figure counts. Dr or Cr printed beside it says its sign against what is normal for its head (a credit for the
  // liabilities and incomes, a debit for the rest) or, with no head, its side; else a Less line is taken off, a line whose
  // own entry is a deduction (closing stock) is taken off, and one within another (drawings) counts as it is. A deduction
  // printed in brackets as well ("Less: Provision (0.50)", "Closing stock (20.00)") is still taken off, never added
  // (Orchestrator 21's review of #344). With Dr or Cr, the mark alone gives the sign: a minus or brackets printed with it
  // ("(5.00) Dr", "-5.00 Dr") say the same debit, never turn it back (Orchestrator 22's review of cb2725c, N1).
  const off = (v: number) => -Math.abs(v);
  const byMark = (pt: Part, ref?: Mark) => (!ref ? pt.value : pt.mark !== ref ? -Math.abs(pt.value) : Math.abs(pt.value));
  const normal = (l: L, h: HeadId | '' | undefined = l.head) => normalMark(h || undefined, l.side);
  const wholeVal = (w: L, pt: Part) => (pt.mark ? byMark(pt, normal(w)) : w.sign < 0 ? off(pt.value) : pt.value);
  const partOf = (k: L, pt: Part, w: L) => (pt.mark ? byMark(pt, normal(w) ?? normal(k)) : k.less || k.sign < 0 ? off(pt.value) : pt.value);
  const counts = (l: L, pt: Part, h: HeadId | '' | undefined = l.head) => pt.mark ? byMark(pt, normal(l, h))
    : l.e && !l.user && l.e.inside ? Math.abs(pt.value) * l.sign
    : l.less || (l.e && !l.user && l.e.sign === -1) ? off(pt.value) : pt.value;

  /**
   * A "Less:" line takes the head of the line it is taken from (the nearest above it, at its depth or shallower) and
   * counts against it: "Sundry debtors 10.50, Less: Provision 0.50" is 10.00 of debtors, "Provision for tax 10, Less:
   * Advance tax 8" is 2 of other current liabilities. Not a line the borrower placed, nor one within another (drawings).
   * One whose entry already takes it off (accumulated depreciation, a provision for doubtful debts) keeps its head, but
   * stands beside the line it is taken from, never as a part of it, however far it is indented (Orchestrator 22, N3).
   */
  const lessRule = (items: (L | { brk: number })[]) => items.forEach((it, k) => {
    if ('brk' in it || !it.less || it.user || it.e?.inside) return;
    for (let j = k - 1; j >= 0; j--) {
      const x = items[j];
      if ('brk' in x) { if (x.brk <= it.depth) return; continue; }
      if (x.less || x.depth > it.depth) continue;
      if (it.e?.sign === -1) it.depth = Math.min(it.depth, x.depth);
      else Object.assign(it, { head: x.head, kind: x.kind, side: x.side, e: undefined, also: undefined, say: undefined, sign: 1, depth: Math.min(it.depth, x.depth) });
      return;
    }
  });

  // The parts of a line: those indented beneath it, or, for a group such as current liabilities, the lines after it
  // that add up to it. Parts that add up stand in for it when they go to other heads; else it counts as printed. They
  // add up only within half a unit of the line as it is printed (the workbook holds each figure whole).
  const ties = (whole: L, ls: L[]) => ls.length > 0 && [...whole.parts.values()].every((pt) => {
    const sum = ls.reduce((s, k) => { const q = k.parts.get(pt.year); return s + (q ? partOf(k, q, whole) : 0); }, 0);
    return Math.abs(round2(wholeVal(whole, pt) - sum)) <= Math.max(0.005, pt.tol);
  });
  for (const f of faces) {
    lessRule(f.items);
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
  // Whether a line's parts stand in for it, from the deepest up: they add up, go to other heads of its own statement, and
  // each counts in its head with the sign it adds to the line (a debit within a credit stays in the line).
  const headOf = (l: L, inherit?: HeadId | ''): HeadId | '' | undefined => l.head ?? inherit;
  const agrees = (ks: L[], w: L, inherit: HeadId | '' | undefined): boolean => ks.every((k) => k.fate === 'replaced'
    ? [...k.parts.values()].every((pt) => Math.sign(partOf(k, pt, w)) === Math.sign(wholeVal(k, pt))) && agrees(k.kids, k, headOf(k, inherit))
    : [...k.parts.values()].every((pt) => Math.sign(partOf(k, pt, w)) === Math.sign(counts(k, pt, headOf(k, inherit)))));
  const resolve = (l: L) => {
    for (const k of l.kids) resolve(k);
    if (!l.kids.length) return;
    const kind = l.kind ?? (l.head ? kindOfHead(l.head) : undefined);
    const own = (k: L) => !k.head || kindOfHead(k.head) === kind;
    const differs = l.kids.some((k) => (k.fate === 'replaced' ? k.kids : [k]).some((x) => headOf(x, l.head) !== l.head));
    const tie = ties(l, l.kids);
    if (!l.user && tie && l.kids.every(own) && differs && agrees(l.kids, l, l.head)) { l.fate = 'replaced'; for (const k of l.kids) if (k.head === undefined) k.head = l.head; }
    else for (const k of l.kids) mark(k, tie ? 'inner' : undefined);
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
    b.kind = tied?.kind; b.face = tied;
    const order: Kind[] = b.kind === 'pl' ? ['pl', 'bs'] : ['bs', 'pl'];
    const side = tied ? (tied.e?.side as 'l' | 'a' | undefined) ?? tied.side ?? sideOfHead(tied.head) : undefined;
    for (const l of b.lines) if (!l.user) {
      const c = classify(l.norm, 'notes', side, order);
      l.e = c.t === 'line' ? c.e : undefined; l.head = l.e?.head as HeadId | '' | undefined; l.sign = l.e?.sign ?? 1; l.also = l.e?.also as HeadId | undefined; l.say = l.e?.say;
      l.kind = l.head ? kindOfHead(l.head) : b.kind; l.side = side;
    }
    lessRule(b.lines);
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
    if (!tied.user && ties(tied, top) && top.every((l) => !l.head || kindOfHead(l.head) === kind) && differs && agrees(top, tied, tied.head)) {
      tied.fate = 'replaced';
      for (const l of flat(top)) { if (l.head === undefined) l.head = tied.head; l.fate = 'count'; l.home = tied.sheet; l.kind ??= kind; }
    } else for (const l of top) mark(l, 'inner');
  }

  // The counted lines: each line whose figures stand. A statement split over sheets (a trading account and a profit and
  // loss account, the liabilities and the assets) is read whole: a later sheet joins the statement's year when it gives
  // other heads and other printed totals. One that prints a total already read, or gives mostly heads already read, repeats
  // it and is left out; a head only it gives is never offered as nil, and the checks wait (Orchestrator 21's review of #344).
  const counted = all.filter((l) => l.fate === undefined || l.fate === 'count');
  const kindOf = (l: L) => l.kind ?? (l.head ? kindOfHead(l.head) : 'bs');
  const homeOf = (l: L) => l.home ?? l.sheet;
  const order = new Map(sheets.map((x, i) => [x.name, i]));
  const given = new Map<string, Map<string, { heads: Set<string>; totals: Set<string> }>>();
  for (const l of counted) for (const y of l.parts.keys()) {
    const k = `${kindOf(l)}:${y}`, m = given.get(k) ?? new Map(), g = m.get(homeOf(l)) ?? { heads: new Set(), totals: new Set() };
    if (l.head) g.heads.add(l.head);
    if (l.also) g.heads.add(l.also);
    m.set(homeOf(l), g); given.set(k, m);
  }
  for (const t of totals) given.get(`${kindOfTotal(t.total)}:${t.year}`)?.get(t.sheet)?.totals.add(t.total);
  const group = new Map<string, Set<string>>(), repeats = new Map<string, { of: string; years: Set<YearId> }>(), blocked = new Set<string>();
  for (const [k, m] of given) {
    const [kind, year] = k.split(':') as [Kind, YearId];
    const keep = new Set<string>(), heads = new Set<string>(), tots = new Set<string>();
    for (const sh of [...m.keys()].sort((a, b) => order.get(a)! - order.get(b)!)) {
      const g = m.get(sh)!, same = [...g.heads].filter((h) => heads.has(h)).length;
      if (keep.size && ([...g.totals].some((t) => tots.has(t)) || same > 0 && same * 2 >= g.heads.size)) {
        const of = [...keep].find((x) => [...m.get(x)!.heads].some((h) => g.heads.has(h)) || [...m.get(x)!.totals].some((t) => g.totals.has(t))) ?? [...keep][0];
        const r = repeats.get(sh) ?? { of, years: new Set() }; r.years.add(year); repeats.set(sh, r);
        const lacks = [...g.heads].filter((h) => !heads.has(h));
        // Each head only the copy gives is never nil; the checks wait only when one of them counts in a check.
        if (lacks.some((h) => SUMMED.has(h))) held.push({ year, kind, what: `sheet ‘${sh}’ (it repeats ‘${of}’: keep one of them in the file)` });
        for (const h of lacks) blocked.add(`${year}:${h}`);
        continue;
      }
      keep.add(sh); for (const h of g.heads) heads.add(h); for (const t of g.totals) tots.add(t);
    }
    group.set(k, keep);
  }
  const owns = (l: L, y: YearId) => !!group.get(`${kindOf(l)}:${y}`)?.has(homeOf(l));
  // Each head's room: half a printed unit for each figure in it, as the PDF read allows (engine/read.ts).
  const add = new Map<string, { value: number; at: ReadRef[]; slack: number }>();
  const put = (y: YearId, h: HeadId, value: number, pt: Part) => {
    const k = `${y}:${h}`, a = add.get(k) ?? { value: 0, at: [], slack: 0 };
    a.value += value; a.slack += pt.tol; a.at.push(value !== 0 && Math.sign(value) !== Math.sign(pt.value) ? { ...pt.ref, less: true } : pt.ref); add.set(k, a);
  };
  const said = new Set<string>(), unplaced: Unplaced[] = [];
  for (const l of counted) {
    const values: Unplaced['values'] = [];
    for (const [y, pt] of l.parts) {
      if (!owns(l, y)) continue;
      if (!l.head) { values.push({ year: y, fy: fy[y], value: (l.less && !pt.mark ? off(pt.value) : pt.value) || 0, raw: pt.ref.raw, cell: pt.ref.cell!, ...(pt.ref.mult ? { mult: pt.ref.mult } : {}), ...(pt.ref.own ? { own: true as const } : {}) }); continue; }
      put(y, l.head, counts(l, pt), pt);
      if (l.also) { const v = counts(l, pt, l.also); if (v > 0) put(y, l.also, v, pt); }
      // A part printed inside another head's line ("of which salaries" within the selling expenses) is taken out of it.
      if (l.e?.out && !l.user && isHead(l.e.out)) put(y, l.e.out, -counts(l, pt), pt);
    }
    const cell = l.key.split('!')[1];
    if (values.length) {
      // A statement's line with a figure that the borrower has not answered holds its checks: a sum never ties around it.
      // A sheet that is no statement (a day book beside them) holds none.
      // An answer refused (a head of the other statement) is no answer: the line still waits.
      const waits = !!l.section && !l.user && values.some((v) => v.value !== 0);
      unplaced.push({ key: l.key, sheet: l.sheet, cell, label: l.label, say: l.head === '' ? l.say : undefined, ...(waits ? { waits: true as const } : {}),
        ...(l.kind ? { kind: l.kind } : {}), ...(l.side ? { side: l.side } : {}), heads: placesOf(l.kind, l.side), values });
      if (waits) for (const v of values) if (v.value !== 0) held.push({ year: v.year, kind: l.kind, ...(l.side ? { side: l.side } : {}), what: `${l.label.trim()} (${l.key})`, line: true });
    } else if (l.say && l.head && !said.has(l.key)) { said.add(l.key); notes.push(`${l.label} (sheet ‘${l.sheet}’, ${cell}) ${l.say}`); }
  }
  // Lines inside a line or a note give only heads no check adds up (drawings, the instalments due within a year) and the
  // statement has nowhere else, one place each: a part of a line that counts as printed would count twice (Orchestrator
  // 21's review of #344: "Current liabilities 13" over creditors 8 and duties 4 is 13 of other current liabilities, not 21).
  // Never from a sheet that repeats a statement.
  const faceHeads = new Set(add.keys()), extra = new Map<string, L>();
  const anchor = (l: L): L | undefined => { let a = l; while (a.parent) a = a.parent; return a.block ? a.block.face : a; };
  for (const l of all) {
    if (l.fate !== 'inner' || !l.head) continue;
    const src = l.block ?? l.parent, a = anchor(l);
    for (const [y, pt] of l.parts) {
      const g = a && group.get(`${kindOf(a)}:${y}`);
      if (a && g && !g.has(homeOf(a))) continue;
      const hs: [HeadId, number][] = [[l.head, counts(l, pt)]];
      if (l.also) { const v = counts(l, pt, l.also); if (v > 0) hs.push([l.also, v]); }
      for (const [h, v] of hs) {
        const k = `${y}:${h}`;
        if (SUMMED.has(h) || faceHeads.has(k) || (extra.has(k) && (extra.get(k)!.block ?? extra.get(k)!.parent) !== src)) continue;
        extra.set(k, l); put(y, h, v, pt);
      }
    }
  }
  for (const [sh, r] of repeats) notes.push(`Sheet ‘${sh}’ repeats sheet ‘${r.of}’ for the same statement and year, so its figures for ${r.years.size > 1 ? 'them' : 'it'} are left out.`);

  const figures: ReadFigure[] = [...add].map(([k, a]) => { const [year, head] = k.split(':') as [YearId, HeadId]; return { year, head, value: round2(a.value), at: a.at }; })
    .sort((a, b) => span.indexOf(b.year) - span.indexOf(a.year) || HEADS.findIndex((h) => h.id === a.head) - HEADS.findIndex((h) => h.id === b.head));
  // A head whose cell was not read, or that only a repeating sheet gives, is never said nil.
  const notNil = new Set([...unread.filter((x) => x.head && x.year).map((x) => `${x.year}:${x.head}`), ...blocked]);
  const nil = (opts.nil ?? []).filter((k) => !notNil.has(k));
  const years: ReadYear[] = [];
  for (const year of [...span].reverse()) {
    const printed = new Map<string, Checked>();
    for (const t of totals) if (t.year === year && !printed.has(t.total) && group.get(`${kindOfTotal(t.total)}:${year}`)?.has(t.sheet)) printed.set(t.total, { value: t.value, slack: t.tol });
    const hold = held.filter((h) => h.year === year);
    if (!figures.some((f) => f.year === year) && !printed.size && !hold.length) continue;
    // A statement is in the file for the year by its own lines or its printed totals, never by a line the borrower placed
    // from a sheet of neither (Orchestrator 21's walk of 0bb392d: a stock list placed as sales makes no profit and loss account).
    const fromFile = (l: L): Kind | undefined => l.section === 'bs' || l.section === 'pl' ? l.section : !l.user && l.head ? statementOf(l.head) : undefined;
    const inFile = new Set<Kind>([...counted.flatMap((l) => (l.parts.has(year) && owns(l, year) && fromFile(l) ? [fromFile(l)!] : [])), ...[...printed.keys()].map(kindOfTotal)]);
    figures.push(...nilFigures(year, nil.filter((k) => { const st = statementOf(k.split(':')[1]); return !st || inFile.has(st); }), figures));
    // Each sum ties within half a printed unit of each figure in it and of its total: a line not placed holds the checks,
    // so the room never hides one (Orchestrator 21's review of #344: 10.00 + 20.00 + 30.00 lakh against 60.01 ties).
    const got = new Map(figures.filter((f) => f.year === year).map((f) => [f.head, { value: f.value, slack: add.get(`${year}:${f.head}`)?.slack ?? 0 }]));
    const checks = checksOf(got, printed).map((run): CheckResult => {
      const kind: Kind = run.id === 'profit' ? 'pl' : 'bs';
      const c = run.state === 'missing' && !run.none && !inFile.has(kind) ? { ...run, none: kind } : run;
      // While anything of its statement waits, the statement is not called absent.
      if (c.id === 'balance') {
        // Its printed totals wait with the units or an unread cell, never with a line not yet placed (Orchestrator 20’s walk of #344).
        const waits = c.state === 'missing' ? [...new Set(hold.filter((h) => (!h.kind || h.kind === 'bs') && !h.line).map((h) => h.what))] : [];
        const { none: _, ...rest } = c;
        if (waits.length) return { ...rest, state: 'waits', waits };
        return c.none && hold.some((h) => !h.kind || h.kind === 'bs') ? rest : c;
      }
      const other = c.id === 'liabilities' ? 'a' : c.id === 'assets' ? 'l' : undefined;
      const waits = [...new Set(hold.filter((h) => (!h.kind || h.kind === kind) && (!other || h.side !== other)).map((h) => h.what))];
      // Anything held waits first: a head is never offered as nil while a line, a cell or the units could still give it.
      return waits.length ? { id: c.id, what: c.what, state: 'waits', missing: c.missing, heads: c.heads, waits } : c;
    });
    years.push({ year, fy: fy[year], checks, ties: tiesOf(checks) });
  }
  if (!figures.length && !unplaced.length && !unread.length && !units.some((u) => u.waits || u.crAsks)) notes.push('No line of a balance sheet or a profit and loss account was found: check that the sheets hold the statements, with their years in a header row.');
  const used = units.filter((u) => u.used && u.mult !== undefined), mults = [...new Set(used.map((u) => u.mult))];
  const unit = mults.length === 1 ? { mult: used[0].mult!, word: used[0].word!, from: used.every((u) => u.from === 'chosen') ? 'chosen' as const : 'statement' as const } : undefined;
  return { years, figures, unit, notes, sheets: units.map((u) => (unitAsked(u) ? { ...u, asked: true as const } : u)), unplaced, unread, ends, startYear };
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
  !h ? undefined : READ.checks.find((c) => c.id === 'liabilities')!.plus.includes(h) || h === 'tlDue12' ? 'l' : statementOf(h) === 'bs' ? 'a' : undefined;
/**
 * The heads a line not matched may go to: those of the statement it is printed in, its own side's first, then drawings,
 * which belong to neither statement; every head for a line on a sheet of neither.
 */
const placesOf = (kind?: Kind, side?: 'l' | 'a'): HeadId[] => {
  const rank = (h: HeadId) => (!statementOf(h) ? 2 : side && sideOfHead(h) !== side ? 1 : 0);
  return HEADS.map((h) => h.id as HeadId).filter((h) => !kind || (statementOf(h) ?? kind) === kind).sort((a, b) => rank(a) - rank(b));
};
