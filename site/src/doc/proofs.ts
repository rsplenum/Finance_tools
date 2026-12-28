/**
 * The Excel copy's proofs (D-DOC-40): beside the engine's figures, which stay numbers, check formulas over figures
 * already on the sheet. A total against its lines, the two sides of a balance sheet, a ratio against its two sides, a
 * total column against its years, and a schedule's balance carried from month to month. Each check is the figure less
 * what it is made of, so it reads nil where the sheet adds up. Nothing here takes an input or works a figure out: a
 * check is written only where it already holds on the table's own numbers, and a cell that would not agree gets none.
 * Pure: a table in, the same table with its check rows (or its check column) out.
 */
import type { Cell, Proof, Ref, Row, Table } from './doc';

type Term = Ref & { sign: 1 | -1 };

/** The head over a table's check rows, and the names of the checks. */
export const CHECKS_HEAD = 'Checks: each is nil where the figures above agree';
export const CHECK = {
  lines: (total: string) => `${total}: against its lines`,
  least: (total: string) => `${total}: against the lowest of its lines`,
  years: (total: string) => `${total}: against the sum of its years`,
  ratio: (name: string) => `${name}: against A ÷ B`,
  roll: 'Check: balance brought forward, add interest, less paid, less balance at the end',
};

/** A total that is the lowest of its lines, not their sum, says so in its own name. */
const LEAST = /\s*\(lowest of the above\)$/;
const LESS = /^Less\b/i, TOTAL = /^Total\b/, LEFT_OUT = /\(not counted\b/;
const value = (t: Table, r: Ref, col: number) => t.rows[r.row]?.cells[r.col ?? col]?.figure?.value;
const finite = (x: number | undefined): x is number => x !== undefined && Number.isFinite(x);
const label = (r: Row) => r.cells[0]?.text ?? '';
const figured = (r: Row) => r.cells.some((c, i) => i > 0 && finite(c.figure?.value));

/** What the terms add to in a column, or nothing where a term holds no figure. */
function sum(t: Table, terms: Term[], col: number): number | undefined {
  let s = 0;
  for (const x of terms) { const v = value(t, x, col); if (!finite(v)) return undefined; s += x.sign * v; }
  return s;
}

/** A statement's ties that no run of lines shows: each named by its rows' own names, and written only where it holds. */
const TIES: { of: RegExp; plus: RegExp[]; minus?: RegExp[]; says: string; always?: true }[] = [
  { of: /^Net cash flow$/, plus: [/^Total sources$/], minus: [/^Total uses$/], says: 'Net cash flow: against total sources less total uses' },
  { of: /^Cash at the end|^Closing cash/, plus: [/^Cash at the start|^Opening cash/, /^Net cash flow$/], says: 'Closing cash and bank balance: against the opening balance and net cash flow' },
  { of: /^Total assets$/, plus: [/^Total liabilities$/], says: 'Total assets: against total liabilities', always: true },
  { of: /^Profit after tax$/, plus: [/^Profit before tax$/], minus: [/^Less: tax$/], says: 'Profit after tax: against profit before tax less tax' },
  { of: /^Increase in net working capital/, plus: [/^Total long-term sources$/], minus: [/^Total long-term uses$/], says: 'Form III increase in net working capital: against total long-term sources less total long-term uses', always: true },
  { of: /^Total means of finance$/, plus: [/^Total cost to be financed$/], says: 'Total means of finance: against the total cost to be financed', always: true },
];

/** The table as the Excel copy writes it: its check rows under it, or its check column beside it. */
export function proved(t: Table): Table {
  if (t.rows.some((r) => r.cells.some((c) => c.proof))) return t;
  const rolled = rollForward(t);
  if (rolled) return rolled;
  const width = t.columns.length, cols = Array.from({ length: width - 1 }, (_, k) => k + 1).filter((c) => !t.columns[c].wrap);
  const checks: Row[] = [], done = new Set<number>();
  const row = (says: string, cells: Map<number, Proof>, places = 0) => {
    if (!cells.size) return;
    checks.push({ check: true, cells: [{ text: says }, ...Array.from({ length: width - 1 }, (_, k): Cell => {
      const proof = cells.get(k + 1);
      return proof ? { text: 'nil', figure: { value: 0, kind: places ? 'ratio' : 'amount', decimals: places }, proof } : { text: '' };
    })] });
  };
  /** The check of row `of` against `terms`, in every column where both hold figures and agree. */
  const against = (of: number, terms: Term[], tol = 0.5) => {
    const cells = new Map<number, Proof>();
    for (const c of cols) {
      const v = value(t, { row: of }, c), s = sum(t, terms, c);
      if (finite(v) && s !== undefined && Math.abs(v - s) < tol) cells.set(c, { of: { row: of }, terms });
    }
    return cells;
  };

  // A total against the lines over it: the total before it in its group, add each line, less each "Less:" line.
  let base: number | undefined, lines: number[] = [];
  t.rows.forEach((r, i) => {
    if (r.kind === 'head') { base = undefined; lines = []; return; }
    if (!figured(r) || r.kind === 'ratio') return;
    if (r.kind !== 'total') { lines.push(i); return; }
    if (LEAST.test(label(r))) {
      const cells = new Map<number, Proof>();
      for (const c of cols) {
        const v = value(t, { row: i }, c), each = lines.map((x) => value(t, { row: x }, c));
        if (finite(v) && each.length > 1 && each.every(finite) && Math.abs(v - Math.min(...each as number[])) < 0.5) cells.set(c, { of: { row: i }, least: lines.map((x) => ({ row: x })) });
      }
      row(CHECK.least(label(r).replace(LEAST, '')), cells);
      base = undefined; lines = []; return;
    }
    const terms: Term[] = [...(base !== undefined ? [{ row: base, sign: 1 as const }] : []), ...lines.map((x) => ({ row: x, sign: LESS.test(label(t.rows[x])) ? -1 as const : 1 as const }))];
    if (lines.length && terms.length > 1) {
      const cells = against(i, terms);
      if (cells.size) { row(CHECK.lines(label(r)), cells); done.add(i); }
    }
    base = i; lines = [];
  });

  // The ties between totals, each found by its rows' names.
  const find = (re: RegExp) => t.rows.findIndex((r) => re.test(label(r)) && figured(r));
  for (const tie of TIES) {
    const of = find(tie.of), plus = tie.plus.map(find), minus = (tie.minus ?? []).map(find);
    if (of < 0 || (done.has(of) && !tie.always) || [...plus, ...minus].some((x) => x < 0)) continue;
    row(tie.says, against(of, [...plus.map((x) => ({ row: x, sign: 1 as const })), ...minus.map((x) => ({ row: x, sign: -1 as const }))]));
  }
  // Cash at the start of a year is the cash at the end of the year before.
  const start = find(/^Cash at the start|^Opening cash/), end = find(/^Cash at the end|^Closing cash/);
  if (start >= 0 && end >= 0) {
    const cells = new Map<number, Proof>();
    cols.forEach((c, k) => {
      if (!k) return;
      const before = cols[k - 1], a = value(t, { row: start }, c), b = value(t, { row: end }, before);
      if (finite(a) && finite(b) && Math.abs(a - b) < 0.5) cells.set(c, { of: { row: start }, terms: [{ row: end, col: before, sign: 1 }] });
    });
    row('Opening cash and bank balance: against the closing balance of the previous year', cells);
  }

  // A ratio named "(A ÷ B)" against the rows named (A) and (B) over it.
  t.rows.forEach((r, i) => {
    if (!/\(A ÷ B\)/.test(label(r)) || !figured(r)) return;
    const over = (re: RegExp) => { for (let k = i - 1; k >= 0; k--) if (re.test(label(t.rows[k])) && figured(t.rows[k])) return k; return -1; };
    const a = over(/\(A\)/), b = over(/\(B\)/);
    if (a < 0 || b < 0) return;
    const cells = new Map<number, Proof>();
    for (const c of cols) {
      const v = value(t, { row: i }, c), top = value(t, { row: a }, c), bottom = value(t, { row: b }, c);
      if (finite(v) && finite(top) && finite(bottom) && bottom !== 0 && Math.abs(v - top / bottom) < 0.00005) cells.set(c, { of: { row: i }, ratio: { top: { row: a }, bottom: { row: b } }, places: 4 });
    }
    row(CHECK.ratio(label(r).replace(/\s*\(A ÷ B\)/, '')), cells, 4);
  });

  // A "Total" column against the years it counts, on each total row.
  const tc = cols.find((c) => TOTAL.test(t.columns[c].label));
  if (tc !== undefined) {
    const years = cols.filter((c) => c !== tc && !LEFT_OUT.test(t.columns[c].label) && !LEFT_OUT.test(t.columns[c].sub ?? ''));
    t.rows.forEach((r, i) => {
      if (r.kind !== 'total' || !years.length) return;
      const v = value(t, { row: i }, tc), terms: Term[] = years.map((c) => ({ row: i, col: c, sign: 1 as const })), s = sum(t, terms, tc);
      if (finite(v) && s !== undefined && Math.abs(v - s) < 0.5) row(CHECK.years(label(r)), new Map([[tc, { of: { row: i }, terms }]]));
    });
  }
  return checks.length ? { ...t, rows: [...t.rows, { kind: 'head', check: true, cells: [{ text: CHECKS_HEAD }, ...Array.from({ length: width - 1 }, () => ({ text: '' }))] }, ...checks] } : t;
}

/**
 * A schedule's balance carried forward: on each month, the balance at the end of the month before (the month's own
 * balance at the start on the first), add the interest, less what was paid, less the balance at the end. One column of
 * checks beside the schedule; a table without these four columns is not a schedule.
 */
function rollForward(t: Table): Table | undefined {
  const at = (re: RegExp) => t.columns.findIndex((c) => re.test(c.label));
  // The page's heads, and the issued papers' (Voice 2: opening and closing balance, payment).
  const start = at(/^(?:Balance at (?:the )?start|Opening balance)/i), end = at(/^(?:Balance at (?:the )?end|Closing balance)/i), interest = at(/^Interest$/i), paid = at(/^(?:Paid|Payment)$/i);
  if ([start, end, interest, paid].some((c) => c < 0)) return undefined;
  let before: number | undefined, any = false;
  const rows = t.rows.map((r, i): Row => {
    const v = (c: number) => r.cells[c]?.figure?.value, blank: Row = { ...r, cells: [...r.cells, { text: '' }] };
    const [s, e, n, p] = [v(start), v(end), v(interest), v(paid)];
    if (r.kind === 'head' || !finite(s) || !finite(e) || !finite(n) || !finite(p)) return blank;
    const last = before !== undefined ? t.rows[before].cells[end]?.figure?.value : undefined, carried = finite(last) && Math.abs(last - s) < 0.005;
    const from: Term = carried ? { row: before!, col: end, sign: 1 } : { row: i, col: start, sign: 1 };
    before = i;
    if (Math.abs((carried ? last! : s) + n - p - e) >= 0.005) return blank;
    any = true;
    return { ...r, cells: [...r.cells, { text: 'nil', figure: { value: 0, kind: 'ratio', decimals: 2 }, proof: { of: { row: i, col: end }, terms: [from, { row: i, col: interest, sign: 1 }, { row: i, col: paid, sign: -1 }], places: 2 } }] };
  });
  return any ? { ...t, columns: [...t.columns, { label: CHECK.roll }], rows } : undefined;
}
