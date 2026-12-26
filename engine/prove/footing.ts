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

/** A figure as a paper prints it: an issued paper's minus is the true sign "−", the screen's a hyphen. */
const NUM = /^[-−]?\d{1,3}(,\d{2})*(,\d{3})?$|^[-−]?\d+$/;
const num = (t: string) => (NUM.test(t.trim()) ? +t.trim().replace(/,/g, '').replace('−', '-') : undefined);
const SECTION = /^\d+(\.\d+)*\.? \S|^Form [IVX]+(\.| —) \S|^Annex(ure [A-G])?[.· ] ?\S/;
/** A table's Total column, "Total" or "Total (years counted)"; a year column "2026-27 (not counted)" stays out of it. */
const TOTAL = /^Total\b/, LEFT_OUT = /\(not counted\b/;

/** The tables of a paper's text, each under the last numbered heading above it. */
export function tablesOf(text: string): Table[] {
  const out: Table[] = [];
  let title = '', t: Table | undefined;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    // A blank last cell ("Profit after tax | 15,14,800 | ") keeps its place, never runs into the figure before it.
    const cells = (line.endsWith(' |') ? `${line} ` : line).split(' | ');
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
export const footings = (text: string): Miss[] => casting(text).misses;

/**
 * The misses, and how many ties were read (`ties`): a tie is found by its table's title and its row's label, so a paper
 * relabelled without this file loses ties with every test still green. Count them before and after a relabel.
 */
export function casting(text: string): { misses: Miss[]; ties: number } {
  const misses: Miss[] = [];
  let ties = 0;
  const ts = tablesOf(text);
  const miss = (t: Table, row: string, col: string | undefined, printed: number | undefined, parts: number) => {
    if (printed !== undefined) ties++;
    if (printed !== undefined && !close(printed, parts)) misses.push({ table: t.title, row, ...(col ? { col } : {}), printed, parts });
  };
  /** A total against the lines between `from` (exclusive) and it: "Less:" lines subtract, the rest add. */
  const runTo = (t: Table, from: number, to: number, start: (k: number) => number, skip: (r: Row) => boolean = () => false) => {
    if (from < -1 || to < 0 || to <= from) return;
    t.cols.forEach((c, k) => {
      if (TOTAL.test(c)) return;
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

  // The CMA's forms have ties of their own (cmaForms); a "balance sheet" in a form's title is not the report's.
  const own = ts.filter((t) => !/^Form [IVX]+(\.| —) /.test(t.title));
  const pl = own.find((t) => /profit and loss/i.test(t.title)), bs = own.find((t) => /balance sheet/i.test(t.title));
  const cf = own.find((t) => /cash flow/i.test(t.title)), dscrs = own.filter((t) => /\(DSCR\)|Repayment capacity$|Debt service coverage computation$/.test(t.title)), dscr = dscrs[0];
  const cost = own.find((t) => /Cost of the project|Cost of project$/i.test(t.title)), means = own.find((t) => /Means of finance/i.test(t.title));
  const sched = own.find((t) => t.cols[0] === 'Interest' && t.cols[1] === 'Principal'), added = own.find((t) => /^(Added to the loan|Owed in the year|Capitalised in the year|Accrued in the year)/.test(t.cols[0] ?? '')), wc = own.find((t) => /Working capital$/i.test(t.title));
  const sales = own.find((t) => /Sales by product/i.test(t.title));

  if (pl) {
    const sal = find(pl, /^Sales$/), pbdit = find(pl, /^Profit before interest/), pbt = find(pl, /^Profit before tax$/);
    const pft = find(pl, /^Profit for tax$/), pat = find(pl, /^Profit after tax$/), tax = find(pl, /^Less: tax$/);
    const parts = pl.rows.slice(0, sal).filter((r) => /^(Today's|The new line's) sales$|^Existing sales$|^Sales of the new line$/.test(r.label) && r.v.length);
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
    const op = find(cf, /^Cash at the start|^Opening cash/), cl = find(cf, /^Cash at the end|^Closing cash/);
    runTo(cf, find(cf, /^Sources$/), ts1, () => 0);
    runTo(cf, find(cf, /^Uses$/), tu, () => 0);
    cf.cols.forEach((c, k) => {
      miss(cf, 'Net cash flow', c, cf.rows[net]?.v[k], (cf.rows[ts1]?.v[k] ?? 0) - (cf.rows[tu]?.v[k] ?? 0));
      miss(cf, 'Cash at the end of the year', c, cf.rows[cl]?.v[k], (cf.rows[op]?.v[k] ?? 0) + (cf.rows[net]?.v[k] ?? 0));
      if (k > 0) miss(cf, 'Cash at the start of the year', c, cf.rows[op]?.v[k], cf.rows[cl]?.v[k - 1] ?? 0);
    });
  }
  // The DSCR paper has a table for the past years from the books and one for the years ahead: each foots on its own.
  for (const dscr of dscrs) {
    const a = find(dscr, /^Cash available \(A\)/), b = find(dscr, /^Debt service \(B\)/), head = find(dscr, /^Cash available for debt service$/);
    // With the profit worked above it, the cash available starts from the profit after tax just over its head.
    const pat = head > 0 && /^Profit after tax$/.test(dscr.rows[head - 1].label) && dscr.rows[head - 1].v.length ? head - 1 : -1;
    runTo(dscr, head, a, (k) => (pat >= 0 ? dscr.rows[pat].v[k] ?? 0 : 0));
    runTo(dscr, find(dscr, /^Debt service$/), b, () => 0);
    // The profit, as in a profit and loss: profit before tax from its head, the profit for tax from it, after tax less the tax.
    const pbt = find(dscr, /^Profit before tax$/), pft = find(dscr, /^Profit for tax$/), tax = find(dscr, /^Less: tax$/);
    if (pbt > 0) runTo(dscr, find(dscr, /^Profit$/), pbt, () => 0);
    if (pft > pbt && pbt > 0) runTo(dscr, pbt, pft, (k) => dscr.rows[pbt].v[k] ?? 0);
    if (pat >= 0 && pbt > 0 && tax > 0) dscr.cols.forEach((c, k) => { if (!TOTAL.test(c)) miss(dscr, 'Profit after tax', c, dscr.rows[pat].v[k], (dscr.rows[pbt].v[k] ?? 0) - (dscr.rows[tax].v[k] ?? 0)); });
    // The Total column adds the years counted only.
    const t = dscr.cols.findIndex((c) => TOTAL.test(c)), counted = dscr.cols.map((c, k) => k !== t && !LEFT_OUT.test(c));
    if (t >= 0) for (const r of dscr.rows) if (r.v.length && r.v[t] !== undefined && !/^DSCR|^Average/.test(r.label))
      miss(dscr, r.label, dscr.cols[t], r.v[t], r.v.reduce((s: number, x, k) => s + (counted[k] ? x ?? 0 : 0), 0));
  }
  if (cost) runTo(cost, -1, find(cost, /^Total cost/), () => 0);
  if (means) {
    const tot = find(means, /^Total means/);
    runTo(means, -1, tot, () => 0);
    if (cost && tot >= 0) miss(means, 'Total means of finance against the cost', undefined, means.rows[tot].v[0], rowOf(cost, /^Total cost/)?.v[0] ?? 0);
  }
  const addedIn = (fy: string) => added?.rows.find((x) => x.label === fy)?.v[0] ?? 0;
  if (sched) {
    let bal: number | undefined, before = 0;
    for (let i = 0; i < sched.rows.length; i++) {
      const r = sched.rows[i];
      if (/^\d{4}-\d{2}$/.test(r.label)) {
        // A holiday's interest added to the loan, or owed until one sum pays it (CAST3), raises the balance by what its own
        // table says was added or owed that year.
        if (bal !== undefined) miss(sched, `Balance at the end of ${r.label}`, undefined, r.v[2], bal - (r.v[1] ?? 0) + addedIn(r.label));
        bal = r.v[2];
        const of = [];
        // A line with no figure under the last year (a heading, the instalment said once) is no part of its interest.
        for (let j = i + 1; j < sched.rows.length && !/^\d{4}-\d{2}$/.test(sched.rows[j].label); j++) if (sched.rows[j].v.length) of.push(sched.rows[j]);
        if (of.length > 1) miss(sched, `Interest of ${r.label}, its parts`, undefined, r.v[0], sumOf(of, 0));
        before += of.filter((o) => /before sales|during construction/.test(o.label)).reduce((s, o) => s + (o.v[0] ?? 0), 0);
      }
    }
    const idc = rowOf(cost, /^Interest on the term loan before|^Interest during construction$/);
    if (idc && before) miss(sched, 'Interest before sales, against the cost of the project', undefined, idc.v[0], before);
  }
  if (added) {
    let owed: number | undefined;
    for (const r of added.rows) if (/^\d{4}-\d{2}$/.test(r.label)) {
      if (owed !== undefined) miss(added, `Still owed at the end of ${r.label}`, undefined, r.v[2], owed + (r.v[0] ?? 0) - (r.v[1] ?? 0));
      else miss(added, `Still owed at the end of ${r.label}`, undefined, r.v[2], (r.v[0] ?? 0) - (r.v[1] ?? 0));
      owed = r.v[2];
    }
  }
  if (wc) {
    const ca = find(wc, /^Current assets$/), gap = find(wc, /^Working-capital (?:gap|requirement)$/);
    runTo(wc, -1, ca, () => 0);
    if (gap > ca && ca >= 0) runTo(wc, ca, gap, (k) => wc.rows[ca].v[k] ?? 0);
  }
  cmaForms(ts, miss);
  // The same figure in two tables.
  const same = (a: Map<string, number>, b: Map<string, number>, what: string, t: Table) =>
    a.forEach((v, fy) => { if (b.has(fy)) miss(t, what, fy, b.get(fy), v); });
  if (pl && cf) same(byYear(pl, /^Profit after tax$/), byYear(cf, /^Profit after tax$/), 'Profit after tax, against the profit and loss', cf);
  if (pl && dscr) same(byYear(pl, /^Profit after tax$/), byYear(dscr, /^Profit after tax$/), 'Profit after tax, against the profit and loss', dscr);
  if (bs && cf) same(byYear(bs, /^Cash and bank$/), byYear(cf, /^Cash at the end|^Closing cash/), 'Cash at the end, against the balance sheet', cf);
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
  return { misses, ties };
}

/**
 * The CMA's forms (CAST2), each tie a lender's pencil makes on Forms II to VI: a total against its lines, a step of the
 * operating statement from the one above it, the balance sheet's two sides, the gap and the turnover method's limit, the
 * funds flow's surplus. Rows of ratios (growth, days, a %) are read past, never added in. The same figure in two forms is
 * matched by its year (a column's first seven letters, "2026-27").
 */
function cmaForms(ts: Table[], miss: (t: Table, row: string, col: string | undefined, printed: number | undefined, parts: number) => void) {
  const form = (n: string) => ts.find((t) => t.title.startsWith(`Form ${n}. `) || t.title.startsWith(`Form ${n} — `));
  const RATIO = /^(Growth|Days)\b/;
  /** A row with figures (a head of the same name, "Net worth", has none). */
  const at = (t: Table, re: RegExp, from = 0) => t.rows.findIndex((r, i) => i >= from && r.v.length > 0 && re.test(r.label));
  const head = (t: Table, re: RegExp) => t.rows.findIndex((r) => !r.v.length && re.test(r.label));
  const v = (t: Table, i: number, k: number) => (i >= 0 ? t.rows[i].v[k] ?? 0 : 0);
  const lines = (t: Table, from: number, to: number) => t.rows.slice(from + 1, to).filter((r) => r.v.length && !RATIO.test(r.label));
  /** Row `to` as row `from` plus (or less) every line between them. */
  const step = (t: Table, from: number, to: number, sign: 1 | -1, start = true) => {
    if (from < -1 || to < 0 || to <= from) return;
    const between = lines(t, from, to);
    t.cols.forEach((c, k) => miss(t, t.rows[to].label, c, t.rows[to].v[k], (start && from >= 0 ? v(t, from, k) : 0) + sign * between.reduce((s, r) => s + (r.v[k] ?? 0), 0)));
  };
  const each = (t: Table, row: number, what: (k: number) => number) => { if (row >= 0) t.cols.forEach((c, k) => miss(t, t.rows[row].label, c, t.rows[row].v[k], what(k))); };
  const yearOf = (c: string) => c.slice(0, 7);
  /** The same row in two forms, year by year. */
  const same = (a: Table | undefined, ra: RegExp, b: Table | undefined, rb: RegExp, what: string) => {
    if (!a || !b) return;
    const i = at(a, ra), j = at(b, rb);
    if (i < 0 || j < 0) return;
    b.cols.forEach((c, k) => {
      const ka = a.cols.findIndex((x) => yearOf(x) === yearOf(c));
      if (ka >= 0) miss(b, what, c, b.rows[j].v[k], a.rows[i].v[ka] ?? 0);
    });
  };

  const f2 = form('II');
  if (f2) {
    const sal = at(f2, /^Net sales/), cos = at(f2, /^Cost of sales$/), gp = at(f2, /^Gross profit$/), opbi = at(f2, /^Operating profit before interest$/);
    const opbt = at(f2, /^Operating profit before tax$/), pbt = at(f2, /^Profit before tax$/), np = at(f2, /^Net profit$/), kept = at(f2, /^Profit kept/);
    step(f2, sal, cos, 1, false);
    each(f2, gp, (k) => v(f2, sal, k) - v(f2, cos, k));
    step(f2, gp, opbi, -1);
    step(f2, opbi, opbt, -1);
    step(f2, opbt, pbt, 1);
    step(f2, pbt, np, -1);
    step(f2, np, kept, -1);
  }
  const f3 = form('III');
  if (f3) {
    const cl = at(f3, /^Total current liabilities$/), tl = at(f3, /^Total term liabilities$/), tol = at(f3, /^Total outside liabilities$/);
    const nw = at(f3, /^Net worth$/), tlia = at(f3, /^Total liabilities$/), ca = at(f3, /^Total current assets$/), ta = at(f3, /^Total assets$/);
    step(f3, head(f3, /^Current liabilities$/), cl, 1, false);
    step(f3, head(f3, /^Term liabilities$/), tl, 1, false);
    each(f3, tol, (k) => v(f3, cl, k) + v(f3, tl, k));
    step(f3, head(f3, /^Net worth$/), nw, 1, false);
    each(f3, tlia, (k) => v(f3, tol, k) + v(f3, nw, k));
    step(f3, head(f3, /^Assets$/), ca, 1, false);
    step(f3, ca, ta, 1);
    if (ta >= 0 && tlia >= 0) f3.cols.forEach((c, k) => miss(f3, 'Total assets against total liabilities', c, f3.rows[ta].v[k], v(f3, tlia, k)));
  }
  const f4 = form('IV');
  if (f4) {
    const ca = at(f4, /^Total current assets$/), cred = at(f4, /^Creditors/), other = at(f4, /^Current liabilities other than bank/);
    const gap = at(f4, /^Working-capital gap$/), nwc = at(f4, /^Net working capital$/), bank = at(f4, /^Bank borrowing/);
    step(f4, -1, ca, 1, false);
    step(f4, cred - 1, other, 1, false);
    each(f4, gap, (k) => v(f4, ca, k) - v(f4, other, k));
    each(f4, bank, (k) => v(f4, gap, k) - v(f4, nwc, k));
    same(f3, /^Total current assets$/, f4, /^Total current assets$/, 'Total current assets, against Form III');
    same(f3, /^Bank borrowing/, f4, /^Bank borrowing/, 'Bank borrowing, against Form III');
  }
  const f5 = form('V');
  if (f5) {
    // The page's rows, and the issued paper's (Voice 2: projected turnover, requirement, minimum margin, MPBF).
    const TU = /^(?:Turnover|Projected turnover)/;
    const tu = at(f5, TU), need = at(f5, /^(?:Working capital needed|Working-capital requirement)/), mg = at(f5, /^(?:The borrower’s margin|Minimum margin)/), nwc = at(f5, /^Net working capital$/);
    const onM = at(f5, /^(?:The need|Requirement) less the \d/), onN = at(f5, /^(?:Requirement less net working capital|Requirement less net working capital)$/), lim = at(f5, /^(?:The limit|MPBF)/), short = at(f5, /^(?:The margin is short|Shortfall in margin)/);
    // A share of the turnover, printed to the rupee: within half a rupee of the share worked on the printed turnover.
    const share = (row: number) => {
      const pct = row >= 0 ? +(/(\d+(\.\d+)?)%/.exec(f5.rows[row].label)?.[1] ?? NaN) : NaN;
      if (Number.isFinite(pct)) f5.cols.forEach((c, k) => {
        const exact = (v(f5, tu, k) * pct) / 100, printed = f5.rows[row].v[k];
        if (printed !== undefined && Math.abs(printed - exact) > 0.5 + 1e-9) miss(f5, f5.rows[row].label, c, printed, exact);
      });
    };
    share(need); share(mg);
    each(f5, onM, (k) => v(f5, need, k) - v(f5, mg, k));
    each(f5, onN, (k) => v(f5, need, k) - v(f5, nwc, k));
    each(f5, lim, (k) => Math.max(0, Math.min(v(f5, onM, k), v(f5, onN, k))));
    each(f5, short, (k) => Math.max(0, v(f5, mg, k) - v(f5, nwc, k)));
    same(f2, /^Net sales/, f5, TU, 'Turnover, against Form II');
    same(f4, /^Net working capital$/, f5, /^Net working capital$/, 'Net working capital, against Form IV');
  }
  const f6 = form('VI');
  if (f6) {
    const src = at(f6, /^Total long-term sources$/), use = at(f6, /^Total long-term uses$/), lt = at(f6, /^Long-term surplus/);
    const caUp = at(f6, /^Increase in current assets$/), clUp = at(f6, /^Increase in current liabilities/), gapUp = at(f6, /^Increase in the working-capital gap$/);
    const net = at(f6, /^Net surplus/), bankUp = at(f6, /^Increase in bank borrowing$/);
    step(f6, head(f6, /^Long-term sources$/), src, 1, false);
    step(f6, head(f6, /^Long-term uses$/), use, 1, false);
    each(f6, lt, (k) => v(f6, src, k) - v(f6, use, k));
    each(f6, gapUp, (k) => v(f6, caUp, k) - v(f6, clUp, k));
    each(f6, net, (k) => v(f6, lt, k) - v(f6, gapUp, k));
    // In a balance sheet that balances, the net deficit is what the bank's borrowing rose by.
    each(f6, bankUp, (k) => -v(f6, net, k));
    same(f2, /^Net profit$/, f6, /^Net profit$/, 'Net profit, against Form II');
  }
}
