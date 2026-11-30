/**
 * Reading an audited statement into the CMA heads (U1, D-UX-44, D-UX-48). The statement's text lines, numbered by page
 * and line, go to an AI that only points: for each head and each year column, the line or lines and which number on the
 * line. This file does the rest, so no figure is ever an AI's: it copies the digits from the line pointed to, adds a head
 * printed on several lines, applies the units the statement states, maps the year ends to the page's audited years, and
 * checks the sums against the totals the statement itself prints. A pointer that does not land on a number is dropped
 * and said. Nothing here counts on the page until the borrower ticks it (site/src/cma/Read.tsx). Pure, no DOM.
 */
import DATA from './data/read.json';
import { HEADS, YEARS, fyLabels, type HeadId, type YearId } from './cma';
import { round2 } from './util';

export const READ = DATA;
export type Column = 'current' | 'previous';
export type TotalId = keyof typeof DATA.totals;
export interface Line { page: number; line: number; text: string }
/** A number as printed: its digits without commas, how many after the point, and whether it is in brackets or signed. */
export interface Num { raw: string; digits: string; frac: number; negative: boolean }
export interface At { page: number; line: number }
/** Where a figure is printed: the line, and the n-th number on it (from 1). */
export interface Pointer extends At { n: number }
/** The AI's whole answer: pointers only, never an amount. A page of 0 means not found. */
export interface Answer {
  yearsAt: At; unitsAt: At;
  placements: { head: string; column: Column; at: Pointer[] }[];
  totals: { total: string; column: Column; at: Pointer }[];
}

/** A number as printed; a minus may be the hyphen or the true minus sign (U+2212) some sheets and PDFs print. */
const NUM = /\(?[-\u2212]?\d[\d,]*(?:\.\d+)?\)?/g;
export function numbersOf(text: string): Num[] {
  return [...text.matchAll(NUM)].map(([m]) => {
    const raw = m.replace(/,+$/, '');
    const body = raw.replace(/[(),\-\u2212]/g, ''), [whole, part = ''] = body.split('.');
    return { raw, digits: whole + part, frac: part.length, negative: (raw.startsWith('(') && raw.endsWith(')')) || /^[-\u2212]/.test(raw) };
  });
}
/** Rupees from a printed number and the statement's units (1 for rupees, 100000 for lakh), in whole-number steps. */
export const valueOf = (n: Num, mult: number) => (n.negative ? -1 : 1) * round2((Number(n.digits) * mult) / 10 ** n.frac);

/** The lines as the AI is shown them: each number on a line numbered, so a pointer names it without copying it. */
export const promptLines = (lines: Line[]) =>
  lines.map((l) => { const ns = numbersOf(l.text); return `p${l.page} l${l.line}: ${l.text}${ns.length ? ' | ' + ns.map((x, i) => `[${i + 1}] ${x.raw}`).join(' ') : ''}`; }).join('\n');

export interface UnitWord { mult: number; word: string }
/** What a lead word says before a short unit: 'in', ₹, Rs or INR, as in '(₹ in Cr.)', 'Rs. in 000s' or 'Amount in Rs. 000'. */
const LEAD = String.raw`(?:\bin|₹|\brs\.?|\binr|\brupees?)\s*(?:in\s*)?`;
const UNIT_RE = DATA.units.map((u) => ({
  u, long: new RegExp(`(?:^|[^a-z0-9])(${u.match})(?![a-z])`, 'gi'),
  // A short form counts only after a lead word and before the end or a closing mark, so 'in L&T' or 'in LIC' is no unit.
  short: 'short' in u && u.short ? new RegExp(String.raw`${LEAD}(${u.short})(?=\s*(?:[)\].,;:]|$))`, 'gi') : undefined,
}));
/**
 * The units a text names (D-UX-405): each long word anywhere, each short form after a lead word. A scale (thousand, lakh,
 * million, crore) wins over a rupee sign; two different scales are a conflict, returned with the words and no unit, so the
 * borrower is asked and nothing is chosen for them. `said` is the words as written.
 */
export function unitsIn(text: string | string[]): { unit?: UnitWord; said: string[]; conflict?: string[] } {
  const hits: { u: (typeof DATA.units)[number]; w: string }[] = [];
  for (const t of typeof text === 'string' ? [text] : text)
    for (const { u, long, short } of UNIT_RE) for (const re of short ? [long, short] : [long]) for (const m of t.matchAll(re)) hits.push({ u, w: m[1] });
  const said = [...new Set(hits.map((h) => h.w))];
  const scales = [...new Set(hits.filter((h) => h.u.mult !== 1).map((h) => h.u))];
  if (scales.length > 1) return { said, conflict: scales.map((u) => u.word) };
  const u = scales[0] ?? hits[0]?.u;
  return { unit: u && { mult: u.mult, word: u.word }, said };
}
/** The units the statement states, from the words on the line pointed to; undefined when none is named or two conflict. */
export const unitOf = (text: string) => unitsIn(text).unit;
/** The year ends a header line names, the statement's own year first: "31 March 2026 … 2025" or "2025-26 … 2024-25". */
export function yearEndsOf(text: string): number[] {
  const spans = [...text.matchAll(/\b(20\d\d)\s*[-–]\s*(\d\d)\b/g)].map((m) => Number(m[1]) + 1);
  const ends = spans.length ? spans : [...text.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
  return ends.filter((y, i) => ends.indexOf(y) === i);
}

/**
 * Where a figure was read: a PDF's page, line and n-th number, the line's text and the number as printed. A figure read
 * from a workbook (engine/read-sheet.ts) adds its sheet, its cell ("D14"), the units of its sheet and the line's label.
 */
/**
 * A workbook cell: `sheet`, `cell`, its units (`mult`), its line (`label`), `less` when it is taken away in its head,
 * and `own` when the cell's own words give its units ("20.00 Cr" read as crore), so the page adds none.
 */
export interface ReadRef extends Pointer { raw: string; text: string; sheet?: string; cell?: string; mult?: number; label?: string; less?: true; own?: true }
/** `nil`: none was printed and the borrower said the head is nil in this statement; counted as 0, with no line. */
export interface ReadFigure { year: YearId; head: HeadId; value: number; at: ReadRef[]; nil?: true }
export interface CheckResult {
  id: string; what: string; state: 'ties' | 'differs' | 'missing' | 'waits';
  sum?: number; printed?: number; diff?: number; missing: string[]; heads: HeadId[];
  /** `waits`: the lines not yet placed, or cells not read, that hold this check until the borrower answers them. */
  waits?: string[];
  /**
   * `none`: no line of this check's statement was read for the year (the file holds a balance sheet alone, or a profit
   * and loss account alone), so the check is not run, and none of the statement's heads is offered or taken as nil.
   */
  none?: Statement;
}
/** `ties`: every check run ties; a check of a statement the file does not hold (`none`) is not run, so it does not count. */
/** `column`: the PDF's column the year was read from; a workbook's years have none. */
export interface ReadYear { year: YearId; fy: string; column?: Column; checks: CheckResult[]; ties: boolean }
export interface Read {
  years: ReadYear[]; figures: ReadFigure[];
  /** The units used: from the statement's words, or the borrower's choice; undefined until one of them gives it. */
  unit?: { mult: number; word: string; from: 'statement' | 'chosen' };
  /** What could not be used, in words: a pointer off the page, a year not among the page's, a head given twice. */
  notes: string[];
}

const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<HeadId, string>;
const isHead = (h: string): h is HeadId => h in LABEL;
/** The two statements: the balance sheet and the profit and loss account. */
export type Statement = 'bs' | 'pl';
const BS_HEADS = new Set<string>([...DATA.checks.filter((c) => c.id !== 'profit').flatMap((c) => c.plus), 'tlDue12']);
const PL_HEADS = new Set<string>(DATA.checks.filter((c) => c.id === 'profit').flatMap((c) => [...c.plus, ...((c as { minus?: string[] }).minus ?? [])]));
/**
 * The statement a head is printed in: the balance sheet's two sides (with the term loan due within a year), or the heads of
 * the profit worked out. A head in neither (drawings) belongs to no statement here.
 */
export const statementOf = (h: string): Statement | undefined => (BS_HEADS.has(h) ? 'bs' : PL_HEADS.has(h) ? 'pl' : undefined);
/** A statement is in the file for a year when at least one of its heads was read from a line there (a nil is no line). */
const holds = (year: YearId, k: Statement, read: ReadFigure[]) => read.some((f) => f.year === year && !f.nil && statementOf(f.head) === k);

/**
 * The figures the answer points to, for the page's audited years from `startYear` (the year now running). `chosen` is
 * the units the borrower picked, which wins over the statement's words.
 */
export function place(lines: Line[], answer: Answer, startYear: number, chosen?: number, nil: string[] = []): Read {
  const notes: string[] = [];
  const byAt = new Map(lines.map((l) => [`${l.page}:${l.line}`, l]));
  const lineAt = (a: At) => (a.page > 0 ? byAt.get(`${a.page}:${a.line}`) : undefined);
  const where = (a: At) => `page ${a.page}, line ${a.line}`;

  // The years: the header line's year ends, mapped to the audited years a1 (oldest) to a3 (the one before this year).
  const fy = fyLabels(startYear), audited = YEARS.filter((y) => y.kind === 'audited').map((y) => y.id as YearId);
  const head = lineAt(answer.yearsAt), ends = head ? yearEndsOf(head.text) : [];
  const yearOf: Partial<Record<Column, YearId>> = {};
  if (!ends.length) notes.push('The years the statement is for were not found: type the figures, or try the statement again.');
  (['current', 'previous'] as Column[]).forEach((c, k) => {
    const end = ends[k];
    if (end === undefined) return;
    if (k === 1 && end !== ends[0] - 1) { notes.push(`The second column is for the year ended March ${end}, not the year before; it is left out.`); return; }
    const id = audited[end - (startYear - audited.length + 1)];
    if (id) yearOf[c] = id;
    else notes.push(`The ${c === 'current' ? 'statement’s year' : 'year before'}, ended March ${end}, is not one of the audited years here (${audited.map((a) => fy[a]).join(', ')}).`);
  });

  // The units: the borrower's choice, else the words on the line pointed to.
  const said = lineAt(answer.unitsAt), fromWords = said ? unitOf(said.text) : undefined;
  const choice = chosen !== undefined ? DATA.unitChoices.find((u) => u.mult === chosen) : undefined;
  const unit = choice ? { ...choice, from: 'chosen' as const } : fromWords ? { mult: fromWords.mult, word: fromWords.word, from: 'statement' as const } : undefined;
  if (!unit) notes.push('The units were not found: say whether the figures are in rupees, thousand, lakh, million or crore.');

  // A pointer counts only when it lands on a number; its digits are copied from the line, never taken from the AI.
  const refOf = (p: Pointer, what: string): ReadRef | undefined => {
    const l = lineAt(p), n = l ? numbersOf(l.text)[p.n - 1] : undefined;
    if (!l || !n) { notes.push(`${what}: ${where(p)}${l ? `, number ${p.n},` : ''} holds no such figure, so it is left out.`); return undefined; }
    return { ...p, raw: n.raw, text: l.text };
  };
  const num = (r: ReadRef) => numbersOf(r.text)[r.n - 1];

  const figures: ReadFigure[] = [], seen = new Set<string>();
  for (const pl of answer.placements) {
    const year = yearOf[pl.column];
    if (!isHead(pl.head) || !year || !unit) { if (!isHead(pl.head)) notes.push(`“${pl.head}” is not a head here; left out.`); continue; }
    const key = `${year}:${pl.head}`;
    if (seen.has(key)) { notes.push(`${LABEL[pl.head]}, ${fy[year]}: pointed to twice; the first kept.`); continue; }
    const at = pl.at.filter((p, i) => pl.at.findIndex((q) => q.page === p.page && q.line === p.line && q.n === p.n) === i)
      .map((p) => refOf(p, `${LABEL[pl.head]}, ${fy[year]}`));
    if (!at.length || at.some((r) => !r)) continue; // a head with any line off its number is not read at all
    seen.add(key);
    const refs = at as ReadRef[];
    figures.push({ year, head: pl.head, value: round2(refs.reduce((s, r) => s + valueOf(num(r), unit.mult), 0)), at: refs });
  }

  // A head the borrower says is nil in this statement counts as 0 where nothing was read for it.
  for (const column of ['current', 'previous'] as Column[]) {
    const year = yearOf[column];
    if (year && unit) figures.push(...nilFigures(year, nil, figures));
  }

  // The checks, year by year, against the totals the statement prints.
  const years: ReadYear[] = [];
  const tol = (refs: ReadRef[]) => refs.reduce((s, r) => s + slack(num(r), unit?.mult ?? 1), 0);
  for (const column of ['current', 'previous'] as Column[]) {
    const year = yearOf[column];
    if (!year || !unit) continue;
    const got = new Map(figures.filter((f) => f.year === year).map((f) => [f.head, { value: f.value, slack: tol(f.at) }]));
    const printed = new Map<string, Checked>();
    for (const t of answer.totals) if (t.column === column && t.total in DATA.totals && !printed.has(t.total)) {
      const r = refOf(t.at, `${DATA.totals[t.total as TotalId]}, ${fy[year]}`);
      if (r) printed.set(t.total, { value: valueOf(num(r), unit.mult), slack: tol([r]) });
    }
    const checks = checksOf(got, printed);
    years.push({ year, fy: fy[year], column, checks, ties: tiesOf(checks) });
  }
  return { years, figures, unit, notes };
}

/** A figure in a check: its value and what rounding its printed parts to the units printed can leave, both in rupees. */
export interface Checked { value: number; slack: number }
/** Half a printed unit for a number as printed: what rounding it to the units printed can leave. */
export const slack = (n: Num, mult: number) => (0.5 * mult) / 10 ** n.frac;

/**
 * The statement's own checks for one year (U1, SUBS5): each side of the balance sheet against the total it prints, the
 * profit worked from the heads against the profit it prints, and the two printed totals against each other. A sum ties
 * when it is within the rounding its parts can leave. Shared by the PDF read and the workbook read, so both check alike.
 */
export function checksOf(got: Map<HeadId, Checked>, printed: Map<string, Checked>): CheckResult[] {
  // A statement none of whose heads was read is not in the file: its checks are not run (a nil is never taken for it).
  const none = (k: Statement) => ([...got.keys()].some((h) => statementOf(h) === k) ? {} : { none: k });
  const checks: CheckResult[] = DATA.checks.map((c) => {
    // A statement that prints its profit before tax and none after it is checked before tax, the tax left out (Orchestrator
    // 21's walk of 0bb392d): sales 100 less costs 60 ties to a printed profit before tax of 40.
    const pbt = 'before' in c ? c.before : undefined, before = pbt && !printed.has(c.total) && printed.has(pbt.total) ? pbt : undefined;
    const plus = c.plus as HeadId[], minus = (('minus' in c ? c.minus : []) as HeadId[]).filter((h) => !before?.leaves.includes(h)), heads = [...plus, ...minus];
    const total = printed.get(before?.total ?? c.total), what = before?.what ?? c.what;
    const missing = [...heads.filter((h) => !got.has(h)).map((h) => LABEL[h]), ...(total ? [] : [`the printed ${DATA.totals[c.total as TotalId].toLowerCase()}`])];
    if (missing.length || !total) return { id: c.id, what, state: 'missing', missing, heads, ...none(statementOf(plus[0])!) };
    const sum = round2(plus.reduce((s, h) => s + got.get(h)!.value, 0) - minus.reduce((s, h) => s + got.get(h)!.value, 0));
    const diff = round2(sum - total.value), room = heads.reduce((s, h) => s + got.get(h)!.slack, total.slack);
    return { id: c.id, what, state: Math.abs(diff) <= room ? 'ties' : 'differs', sum, printed: total.value, diff, missing: [], heads };
  });
  const l = printed.get('liabilities'), a = printed.get('assets'), what = 'The balance sheet’s two printed totals are equal';
  if (!l || !a) return [...checks, { id: 'balance', what, state: 'missing', missing: [...(l ? [] : ['the printed total of liabilities']), ...(a ? [] : ['the printed total of assets'])], heads: [], ...none('bs') }];
  const diff = round2(l.value - a.value);
  return [...checks, { id: 'balance', what, state: Math.abs(diff) <= (l.slack + a.slack) / 2 ? 'ties' : 'differs', sum: l.value, printed: a.value, diff, missing: [], heads: [] }];
}

/** Whether a year's checks all tie, leaving out those of a statement the file does not hold. */
export const tiesOf = (checks: CheckResult[]) => checks.every((c) => c.state === 'ties' || !!c.none);

/**
 * The heads said nil for a year, as figures of 0 with no line, where nothing was read for them. Keys are "a3:tax". A head
 * is taken as nil only where its statement is in the file for that year: a balance sheet alone never makes the sales nil
 * (Orchestrator 20's walk of #344, D-UX-405).
 */
export function nilFigures(year: YearId, nil: string[], read: ReadFigure[]): ReadFigure[] {
  return nil.flatMap((k) => {
    const [y, h] = k.split(':'), st = statementOf(h);
    return y === year && isHead(h) && !read.some((f) => f.year === year && f.head === h) && (!st || holds(year, st, read))
      ? [{ year, head: h, value: 0, at: [], nil: true as const }] : [];
  });
}

/** A PDF page's text pieces (pdf.js: the string, where it starts, its width) into lines, top to bottom, numbered from 1. */
export function linesOfPage(page: number, items: { str: string; x: number; y: number; w: number }[]): Line[] {
  const rows: (typeof items)[] = [];
  for (const it of [...items].filter((i) => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - it.y) <= 2) row.push(it); else rows.push([it]);
  }
  return rows.map((r, k) => {
    const text = r.sort((a, b) => a.x - b.x).reduce((t, it, i) => t + (i && it.x - (r[i - 1].x + r[i - 1].w) > 1 ? ' ' : '') + it.str, '');
    return { page, line: k + 1, text: text.replace(/\s+/g, ' ').trim() };
  });
}

/** Has the statement any text to read? A scanned PDF has (almost) none: it is asked to be typed instead. */
export const looksScanned = (lines: Line[]) => lines.reduce((s, l) => s + l.text.replace(/\s/g, '').length, 0) < DATA.scannedBelow;
