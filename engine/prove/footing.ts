/**
 * Casting a printed paper (row CAST, docs/rows/SIM.md): every place where printed parts miss their printed total, read
 * from the paper's text as a lender's casting check reads it, never from the engine. A table is a header line
 * ("Particulars | 2027-28 | …", "Year | Interest | …") and the lines of cells under it; a line without cells is a head
 * within it. Each tie is one a reader checks with a pencil: a subtotal against the lines above it, one year's closing
 * figure against the next year's opening, and the same figure in two tables. Pure — no DOM.
 */

export interface Miss { table: string; row: string; col?: string; printed: number; parts: number }
interface Row { label: string; v: (number | undefined)[] }
interface Table { title: string; cols: string[]; rows: Row[] }

const NUM = /^-?\d{1,3}(,\d{2})*(,\d{3})?$|^-?\d+$/;
const num = (t: string) => (NUM.test(t.trim()) ? +t.trim().replace(/,/g, '') : undefined);
const SECTION = /^\d+(\.\d+)*\.? \S/;

/** The tables of a paper's text, each under the last numbered heading above it. */
export function tablesOf(text: string): Table[] {
  const out: Table[] = [];
  let title = '', t: Table | undefined;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const cells = line.split(' | ');
    if (cells.length > 1 && /^(Particulars|Year|Item|Source|Rupees)$/.test(cells[0])) {
      t = { title, cols: cells.slice(1), rows: [] };
      out.push(t);
      continue;
    }
    if (SECTION.test(line) && cells.length === 1) { title = line; t = undefined; continue; }
    if (!t) continue;
    if (cells.length > 1 && cells.length - 1 > t.cols.length) t = undefined; // another table's header, unnamed
    else if (cells.length > 1) t.rows.push({ label: cells[0], v: cells.slice(1).map(num) });
    else if (!line || line.length > 60) t = undefined;
    else t.rows.push({ label: line, v: [] });
  }
  return out;
}

const close = (a: number, b: number) => Math.abs(a - b) < 0.5;
const find = (t: Table, re: RegExp) => t.rows.findIndex((r) => re.test(r.label));
const sumOf = (rows: Row[], k: number, sign: (r: Row) => number = () => 1) =>
  rows.reduce((s, r) => s + sign(r) * (r.v[k] ?? 0), 0);

/**
 * Each tie a reader checks, and the misses. `cols`: the year columns (a DSCR's Total column is its own tie).
 */
export function footings(text: string): Miss[] {
  const misses: Miss[] = [];
  const ts = tablesOf(text);
  const miss = (t: Table, row: string, col: string | undefined, printed: number | undefined, parts: number) => {
    if (printed !== undefined && !close(printed, parts)) misses.push({ table: t.title, row, ...(col ? { col } : {}), printed, parts });
  };
  /** A total against the lines between `from` (exclusive) and it: "Less:" lines subtract, the rest add. */
  const runTo = (t: Table, from: number, to: number, start: (k: number) => number, skip: (r: Row) => boolean = () => false) => {
    if (from < -1 || to < 0 || to <= from) return;
    t.cols.forEach((c, k) => {
      if (c === 'Total') return;
      const rows = t.rows.slice(from + 1, to).filter((r) => r.v.length && !skip(r));
      miss(t, t.rows[to].label, c, t.rows[to].v[k], start(k) + sumOf(rows, k, (r) => (/^Less:/.test(r.label) ? -1 : 1)));
    });
  };
  const rowOf = (t: Table | undefined, re: RegExp) => (t ? t.rows.find((r) => re.test(r.label)) : undefined);
  const byYear = (t: Table | undefined, re: RegExp) => {
    const r = rowOf(t, re), m = new Map<string, number>();
    t?.cols.forEach((c, k) => { if (r?.v[k] !== undefined) m.set(c, r.v[k] as number); });
    return m;
  };

  const pl = ts.find((t) => /profit and loss/i.test(t.title)), bs = ts.find((t) => /balance sheet/i.test(t.title));
  const cf = ts.find((t) => /cash flow/i.test(t.title)), dscr = ts.find((t) => /\(DSCR\)|repay the loan\?$/.test(t.title));
  const cost = ts.find((t) => /Cost of the project/i.test(t.title)), means = ts.find((t) => /Means of finance/i.test(t.title));
  const sched = ts.find((t) => t.cols[0] === 'Interest' && t.cols[1] === 'Principal'), wc = ts.find((t) => /Working capital$/i.test(t.title));
  const sales = ts.find((t) => /Sales by product/i.test(t.title));

  if (pl) {
    const sal = find(pl, /^Sales$/), pbdit = find(pl, /^Profit before interest/), pbt = find(pl, /^Profit before tax$/);
    const pft = find(pl, /^Profit for tax$/), pat = find(pl, /^Profit after tax$/), tax = find(pl, /^Less: tax$/);
    const parts = pl.rows.slice(0, sal).filter((r) => /^(Today's|The new line's) sales$/.test(r.label) && r.v.length);
    if (parts.length) pl.cols.forEach((c, k) => miss(pl, 'Sales', c, pl.rows[sal].v[k], sumOf(parts, k)));
    runTo(pl, sal, pbdit, (k) => pl.rows[sal].v[k] ?? 0);
    runTo(pl, pbdit, pbt, (k) => pl.rows[pbdit].v[k] ?? 0);
    if (pft > 0) runTo(pl, pbt, pft, (k) => pl.rows[pbt].v[k] ?? 0);
    if (pat > 0 && tax > 0) pl.cols.forEach((c, k) => miss(pl, 'Profit after tax', c, pl.rows[pat].v[k], (pl.rows[pbt].v[k] ?? 0) - (pl.rows[tax].v[k] ?? 0)));
    // The losses: brought forward is last year's carried; carried is brought, this year's loss, less set off and lapsed;
    // the profit taxed is the profit for tax less the set-off.
    const b = rowOf(pl, /^Loss brought forward/), s = rowOf(pl, /^Set off/), tx = rowOf(pl, /^Profit taxed/);
    const lp = rowOf(pl, /lapsed/i), cr = rowOf(pl, /^Loss carried forward/), base = pl.rows[pft > 0 ? pft : pbt];
    if (b && s && tx && cr) pl.cols.forEach((c, k) => {
      const p = base.v[k] ?? 0;
      if (k > 0) miss(pl, 'Loss brought forward', c, b.v[k], cr.v[k - 1] ?? 0);
      miss(pl, 'Profit taxed', c, tx.v[k], Math.max(p, 0) - (s.v[k] ?? 0));
      miss(pl, 'Loss carried forward', c, cr.v[k], (b.v[k] ?? 0) + Math.max(-p, 0) - (s.v[k] ?? 0) - (lp?.v[k] ?? 0));
    });
  }
  if (sales) {
    const tot = find(sales, /^Total sales$/), parts = sales.rows.slice(0, tot).filter((r) => /sales$/i.test(r.label) && r.v.length);
    if (tot >= 0) sales.cols.forEach((c, k) => miss(sales, 'Total sales', c, sales.rows[tot].v[k], sumOf(parts, k)));
  }
  if (bs) {
    const nw = find(bs, /^Net worth$/), tl = find(bs, /^Total liabilities$/), nfa = find(bs, /^Net fixed assets$/), ta = find(bs, /^Total assets$/);
    runTo(bs, find(bs, /^Liabilities$/), nw, () => 0);
    runTo(bs, nw, tl, (k) => bs.rows[nw].v[k] ?? 0);
    runTo(bs, find(bs, /^Assets$/), nfa, () => 0);
    runTo(bs, nfa, ta, (k) => bs.rows[nfa].v[k] ?? 0);
    bs.cols.forEach((c, k) => miss(bs, 'Total assets against total liabilities', c, bs.rows[ta]?.v[k], bs.rows[tl]?.v[k] ?? 0));
  }
  if (cf) {
    const ts1 = find(cf, /^Total sources$/), tu = find(cf, /^Total uses$/), net = find(cf, /^Net cash flow$/);
    const op = find(cf, /^Cash at the start/), cl = find(cf, /^Cash at the end/);
    runTo(cf, find(cf, /^Sources$/), ts1, () => 0);
    runTo(cf, find(cf, /^Uses$/), tu, () => 0);
    cf.cols.forEach((c, k) => {
      miss(cf, 'Net cash flow', c, cf.rows[net]?.v[k], (cf.rows[ts1]?.v[k] ?? 0) - (cf.rows[tu]?.v[k] ?? 0));
      miss(cf, 'Cash at the end of the year', c, cf.rows[cl]?.v[k], (cf.rows[op]?.v[k] ?? 0) + (cf.rows[net]?.v[k] ?? 0));
      if (k > 0) miss(cf, 'Cash at the start of the year', c, cf.rows[op]?.v[k], cf.rows[cl]?.v[k - 1] ?? 0);
    });
  }
  if (dscr) {
    const a = find(dscr, /^Cash available \(A\)/), b = find(dscr, /^Debt service \(B\)/);
    runTo(dscr, find(dscr, /^Cash available for debt service$/), a, () => 0);
    runTo(dscr, find(dscr, /^Debt service$/), b, () => 0);
    const t = dscr.cols.indexOf('Total');
    if (t >= 0) for (const r of dscr.rows) if (r.v.length && r.v[t] !== undefined && !/^DSCR|^Average/.test(r.label))
      miss(dscr, r.label, 'Total', r.v[t], r.v.slice(0, t).reduce((s: number, x) => s + (x ?? 0), 0));
  }
  if (cost) runTo(cost, -1, find(cost, /^Total cost/), () => 0);
  if (means) {
    const tot = find(means, /^Total means/);
    runTo(means, -1, tot, () => 0);
    if (cost && tot >= 0) miss(means, 'Total means of finance against the cost', undefined, means.rows[tot].v[0], rowOf(cost, /^Total cost/)?.v[0] ?? 0);
  }
  if (sched) {
    let bal: number | undefined, before = 0;
    for (let i = 0; i < sched.rows.length; i++) {
      const r = sched.rows[i];
      if (/^\d{4}-\d{2}$/.test(r.label)) {
        if (bal !== undefined) miss(sched, `Balance at the end of ${r.label}`, undefined, r.v[2], bal - (r.v[1] ?? 0));
        bal = r.v[2];
        const of = [];
        for (let j = i + 1; j < sched.rows.length && !/^\d{4}-\d{2}$/.test(sched.rows[j].label); j++) of.push(sched.rows[j]);
        if (of.length > 1) miss(sched, `Interest of ${r.label}, its parts`, undefined, r.v[0], sumOf(of, 0));
        before += of.filter((o) => /before sales/.test(o.label)).reduce((s, o) => s + (o.v[0] ?? 0), 0);
      }
    }
    const idc = rowOf(cost, /^Interest on the term loan before/);
    if (idc && before) miss(sched, 'Interest before sales, against the cost of the project', undefined, idc.v[0], before);
  }
  if (wc) {
    const ca = find(wc, /^Current assets$/), gap = find(wc, /^Working-capital gap$/);
    runTo(wc, -1, ca, () => 0);
    if (gap > ca && ca >= 0) runTo(wc, ca, gap, (k) => wc.rows[ca].v[k] ?? 0);
  }
  // The same figure in two tables.
  const same = (a: Map<string, number>, b: Map<string, number>, what: string, t: Table) =>
    a.forEach((v, fy) => { if (b.has(fy)) miss(t, what, fy, b.get(fy), v); });
  if (pl && cf) same(byYear(pl, /^Profit after tax$/), byYear(cf, /^Profit after tax$/), 'Profit after tax, against the profit and loss', cf);
  if (pl && dscr) same(byYear(pl, /^Profit after tax$/), byYear(dscr, /^Profit after tax$/), 'Profit after tax, against the profit and loss', dscr);
  if (bs && cf) same(byYear(bs, /^Cash and bank$/), byYear(cf, /^Cash at the end/), 'Cash at the end, against the balance sheet', cf);
  if (bs && pl) {
    const pat = byYear(pl, /^Profit after tax$/), ret = byYear(bs, /^Profit retained$/), dep = byYear(pl, /^Less: depreciation$/), acc = byYear(bs, /^Less: depreciation to date$/);
    const ys = bs.cols;
    ys.forEach((fy, k) => {
      if (k === 0) return;
      if (ret.has(fy) && pat.has(fy)) miss(bs, 'Profit retained, last year’s and this year’s profit', fy, ret.get(fy), (ret.get(ys[k - 1]) ?? 0) + (pat.get(fy) as number));
      if (acc.has(fy) && dep.has(fy)) miss(bs, 'Depreciation to date, last year’s and this year’s', fy, acc.get(fy), (acc.get(ys[k - 1]) ?? 0) + (dep.get(fy) as number));
    });
  }
  if (bs && sched) {
    const tl = byYear(bs, /^Term loan$/);
    for (const r of sched.rows) if (tl.has(r.label)) miss(bs, 'Term loan, against the schedule’s balance', r.label, tl.get(r.label), r.v[2] ?? 0);
  }
  return misses;
}
