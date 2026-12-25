/**
 * The project report as printed: whole rupees whose printed parts add to their printed totals (row CAST, docs/rows/SIM.md).
 *
 * Each figure rounded alone misses its total by a rupee here and there (the Moradabad paper: 69 places), and a lender's
 * casting check fails on every one. Two rules, the ones an accountant casting a schedule by hand uses, make every tie hold:
 *
 * 1. **A flow is printed as the difference of rounded running totals.** A year's depreciation is the depreciation to date
 *    rounded, less last year's to date rounded; so the years add to the to-date figure, which is itself rounded, and a
 *    balance carried from year to year never drifts. The term loan's interest runs on one line from the first draw, cut
 *    at each year's end and at the first sale, so the interest before sales on the schedule, in the cost of the project
 *    and the year's interest in the profit and loss all tie.
 * 2. **A total is printed as the sum of its printed parts**, and a balance as last year's printed balance and this year's
 *    printed flows: the profit, the balance sheet, the cash flow, the DSCR and its total column.
 *
 * So every printed figure is within a few rupees of the engine's own (`within` below, held by `tests/cast.test.ts`), and
 * every rupee of it is the engine's: this works no new figure, only where the paise go. Ratios, the DSCR among them, stay
 * the engine's exact figures. The cast is checked as it is made: every tie a reader checks holds in whole rupees and no
 * figure strays further than `within`; if either fails, the report is printed as it was, each figure rounded alone.
 * Pure — no DOM.
 */
import type { Report, ReportYear, Flow } from './report';
import type { SetOffYear } from './tax';

/** The most a printed figure may stray from the engine's: each total adds up to about ten lines, each within a rupee. */
export const within = 6;

/** To the rupee, half away from nil, the paise settled first so 0.4999999 of float noise is not a rupee lost. */
export const rupee = (v: number) => { const p = Math.round(v * 100), r = Math.sign(p) * Math.round(Math.abs(p) / 100); return r === 0 ? 0 : r; };
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.01);
/** A column's exact sum, for a paper or screen asked to the paisa. */
export const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0);

/** Rule 1: the flows, each the running total rounded less the last running total rounded, from `open`. */
export function runCast(xs: number[], open = 0): number[] {
  let run = open, was = rupee(open);
  return xs.map((x) => { run += x; const now = rupee(run), d = now - was; was = now; return d; });
}
/** A column of flows and its ruled total, cast (POL3): each part by rule 1, the total the sum of the printed parts (rule 2),
 * which is the whole column's exact sum to the rupee. A screen's table of amounts takes its parts and total from here. */
export function castWithTotal(xs: number[]): { parts: number[]; total: number } {
  const parts = runCast(xs);
  return { parts, total: sum(parts) };
}
/** A balance from its opening and its printed flows: the opening rounded, then each year's flows added. */
const carry = (exact: number[], exactFlows: number[], flows: number[]) => {
  let b = rupee((exact[0] ?? 0) - (exactFlows[0] ?? 0));
  return flows.map((f) => (b += f));
};

/** The printed report: a copy of `r` with every rupee figure the page and the paper print cast (rules 1 and 2), or `r`
 * itself when the cast does not hold (never a wrong figure: at worst one that does not cast). */
export function castReport(r: Report): Report {
  try {
    const c = make(r);
    return c && holds(r, c) ? c : r;
  } catch {
    return r;
  }
}

type Years = ReportYear[];
const col = (ys: Years, f: (y: ReportYear) => number) => ys.map(f);

function make(r: Report): Report | undefined {
  const c = structuredClone(r), ys = r.years, cs = c.years, n = ys.length;
  if (!n) return c;
  const put = (f: (y: ReportYear) => number, xs: number[], set: (y: ReportYear, v: number) => void) => { void f; cs.forEach((y, k) => set(y, xs[k])); };
  const leaf = (f: (y: ReportYear) => number) => runCast(col(ys, f));

  // The term loan's interest, one line from the first draw: each schedule year, cut at the first sale where it falls in it.
  const sched = r.plan.schedule, idcYears = r.idc.years;
  type Seg = { fy: string; part: 'whole' | 'before' | 'after'; v: number };
  const segs: Seg[] = sched.flatMap((d): Seg[] => {
    const s = idcYears.find((y) => y.fy === d.fy);
    if (!s) return [{ fy: d.fy, part: 'whole' as const, v: d.interest }];
    return s.after > 0.005 ? [{ fy: d.fy, part: 'before' as const, v: s.before }, { fy: d.fy, part: 'after' as const, v: s.after }] : [{ fy: d.fy, part: 'before' as const, v: s.before }];
  });
  const segP = runCast(segs.map((s) => s.v));
  const interestOf = (fy: string) => sum(segP.filter((_, i) => segs[i].fy === fy));
  const beforeAll = sum(segP.filter((_, i) => segs[i].part === 'before'));
  c.plan.schedule.forEach((d) => { d.interest = interestOf(d.fy); });
  c.idc.years.forEach((s) => {
    const b = sum(segP.filter((_, i) => segs[i].fy === s.fy && segs[i].part === 'before')), a = sum(segP.filter((_, i) => segs[i].fy === s.fy && segs[i].part === 'after'));
    s.shown = [b, a];
  });
  // The schedule's principal and balance: the principal cast, the balance its additions (draws, interest added) less it.
  const prinP = runCast(sched.map((d) => d.principal));
  const addsX = sched.map((d, k) => d.closing - (k ? sched[k - 1].closing : 0) + d.principal), addsP = runCast(addsX);
  let bal = 0;
  c.plan.schedule.forEach((d, k) => { d.principal = prinP[k]; bal += addsP[k] - prinP[k]; d.closing = bal; });
  const schedIdx = (fy: string) => sched.findIndex((d) => d.fy === fy);
  /** A P&L year's figure read off the schedule's printed running total: to this year's end, less to last year's end. */
  const fromSched = (xs: number[], printed: number[]) => {
    const upTo = (k: number) => { const i = schedIdx(ys[k].fy); return i < 0 ? undefined : { x: sum(xs.slice(0, i + 1)), p: sum(printed.slice(0, i + 1)) }; };
    const out: number[] = [], ex: number[] = [];
    for (let k = 0; k < n; k++) {
      const now = upTo(k), was = k ? upTo(k - 1) : { x: 0, p: 0 };
      if (!now || !was) return undefined;
      out.push(now.p - was.p); ex.push(now.x - was.x);
    }
    return { out, ex };
  };

  // The profit and loss.
  const sales = leaf((y) => y.sales);
  if (ys[0].today !== undefined) {
    const today = leaf((y) => y.today as number), line = leaf((y) => y.line as number);
    put((y) => y.sales, today, (y, v) => { y.today = v; });
    put((y) => y.sales, line, (y, v) => { y.line = v; });
    if (same(col(ys, (y) => (y.today as number) + (y.line as number)), col(ys, (y) => y.sales))) sales.splice(0, n, ...today.map((t, k) => t + line[k]));
  }
  if (ys[0].products?.length) {
    const ps = ys[0].products.map((_, i) => leaf((y) => (y.products as NonNullable<ReportYear['products']>)[i].sales));
    cs.forEach((y, k) => y.products?.forEach((p, i) => { p.sales = ps[i][k]; }));
    const tot = ys.map((_, k) => sum(ps.map((p) => p[k]))), totX = ys.map((y) => sum((y.products ?? []).map((p) => p.sales)));
    if (same(totX, col(ys, (y) => y.sales))) sales.splice(0, n, ...tot);
    else if (ys[0].line !== undefined && same(totX, col(ys, (y) => y.line as number))) cs.forEach((y, k) => { y.line = tot[k]; sales[k] = (y.today as number) + tot[k]; });
  }
  const side = (s: 'variable' | 'fixed') => {
    const whole = leaf((y) => y[s]), hs = ys[0].heads?.[s] ?? [];
    if (!hs.length) return whole;
    const parts = hs.map((_, i) => leaf((y) => y.heads?.[s][i]?.amount ?? 0));
    cs.forEach((y, k) => y.heads?.[s].forEach((h, i) => { h.amount = parts[i][k]; }));
    return same(ys.map((y) => sum((y.heads?.[s] ?? []).map((h) => h.amount))), col(ys, (y) => y[s])) ? ys.map((_, k) => sum(parts.map((p) => p[k]))) : whole;
  };
  const variable = side('variable'), fixed = side('fixed');
  const dep = leaf((y) => y.depreciation), taxDep = leaf((y) => y.taxDepreciation), prelim = leaf((y) => y.preliminary);
  const running = leaf((y) => y.tlInterestRunning), wcInt = leaf((y) => y.wcInterest), fee = leaf((y) => y.guaranteeFee);
  const added = leaf((y) => y.interestAdded), released = leaf((y) => y.released), partners = leaf((y) => y.partnersAdded), tax = leaf((y) => y.tax);
  // The new loan's interest in the profit: the schedule's line after the first sale, when the two are the same figures.
  const newX = col(ys, (y) => y.tlInterestNew);
  const afterSale = (() => {
    const out: number[] = [], ex: number[] = [];
    for (const y of ys) {
      const idx = segs.map((s, i) => (s.fy === y.fy && s.part !== 'before' ? i : -1)).filter((i) => i >= 0);
      out.push(sum(idx.map((i) => segP[i]))); ex.push(sum(idx.map((i) => segs[i].v)));
    }
    return same(ex, newX) ? out : undefined;
  })();
  const tlNew = afterSale ?? runCast(newX);
  cs.forEach((y, k) => {
    y.sales = sales[k]; y.variable = variable[k]; y.fixed = fixed[k]; y.pbdit = sales[k] - variable[k] - fixed[k];
    y.depreciation = dep[k]; y.taxDepreciation = taxDep[k]; y.preliminary = prelim[k];
    y.tlInterestNew = tlNew[k]; y.tlInterestRunning = running[k]; y.tlInterest = tlNew[k] + running[k];
    y.wcInterest = wcInt[k]; y.guaranteeFee = fee[k];
    y.pbt = y.pbdit - y.depreciation - y.preliminary - y.tlInterest - y.wcInterest - y.guaranteeFee;
    y.interestAdded = added[k]; y.released = released[k]; y.partnersAdded = partners[k];
    y.taxProfit = y.pbt + y.interestAdded - y.released + y.partnersAdded + y.depreciation - y.taxDepreciation;
    y.tax = tax[k]; y.pat = y.pbt - y.tax;
    y.contribution = y.sales - y.variable;
    y.fixedAll = y.fixed + y.depreciation + y.preliminary + y.tlInterest + y.wcInterest + y.guaranteeFee;
  });

  // The losses (TAX1): the set-off as the engine set it, snapped to the figure it equals; the rest follows.
  if (r.plan.losses && c.plan.losses) c.plan.losses = castLosses(r.plan.losses, (fy) => cs.find((v) => v.fy === fy)?.taxProfit);

  // The cash flow.
  const f = (k: keyof Flow) => col(ys, (y) => y.flow[k]);
  const fl = (k: keyof Flow) => runCast(f(k));
  const pats = col(cs, (y) => y.pat);
  const flow: Record<string, number[]> = {
    capital: fl('capital'), subsidy: fl('subsidy'), unsecured: fl('unsecured'), wcLoan: fl('wcLoan'), creditors: fl('creditors'),
    fixedAssets: fl('fixedAssets'), preliminarySpent: fl('preliminarySpent'), stock: fl('stock'), debtors: fl('debtors'), drawings: fl('drawings'),
    pat: same(f('pat'), col(ys, (y) => y.pat)) ? pats : fl('pat'),
    depreciation: same(f('depreciation'), col(ys, (y) => y.depreciation)) ? dep : fl('depreciation'),
    preliminary: same(f('preliminary'), col(ys, (y) => y.preliminary)) ? prelim : fl('preliminary'),
  };
  // The loan drawn and repaid, off the schedule's printed lines when they are the same figures, so the balance ties.
  const rep = fromSched(sched.map((d) => d.principal), prinP), drawn = fromSched(addsX, addsP);
  flow.repaid = rep && same(rep.ex, f('repaid')) ? rep.out : fl('repaid');
  flow.termLoan = drawn && same(drawn.ex, f('termLoan')) ? drawn.out : fl('termLoan');
  // The capital brought in and the assets bought, off the means of finance and the cost as printed.
  const costP = r.cost.map((l) => (l.id === 'idc' && Math.abs(l.amount - r.idc.total) < 0.01 ? beforeAll : rupee(l.amount)));
  c.cost.forEach((l, i) => { l.amount = costP[i]; });
  c.projectCost = sum(costP);
  const fin = c.finance, fx = r.finance;
  fin.termLoan = rupee(fx.termLoan); fin.wcLoan = rupee(fx.wcLoan); fin.interestAdded = rupee(fx.interestAdded); fin.earnings = rupee(fx.earnings); fin.subsidy = rupee(fx.subsidy); fin.unsecured = rupee(fx.unsecured); fin.kept = rupee(fx.kept);
  if (Math.abs(fx.total - r.projectCost) < 0.01) {
    fin.total = c.projectCost; fin.promoter = fin.total - fin.termLoan - fin.wcLoan - fin.interestAdded - fin.earnings - fin.subsidy - fin.unsecured;
  } else { fin.total = rupee(fx.total); fin.promoter = rupee(fx.promoter); }
  // PR-11: the capital brought in is its parts as printed, so page 2, the balance sheet and the cash flow say one figure.
  fin.capital = fin.promoter + fin.earnings + fin.kept;
  if (Math.abs(r.idc.promoters - r.idc.total) < 0.01) c.idc.promoters = beforeAll; else c.idc.promoters = rupee(r.idc.promoters);
  const firstOf = (key: 'capital' | 'fixedAssets', exact: number, printed: number) => {
    if (Math.abs(ys[0].flow[key] - exact) >= 0.01) return;
    const later = runCast(f(key).slice(1), exact);
    flow[key] = [printed, ...later];
  };
  firstOf('capital', fx.capital, fin.capital);
  const assetsX = ys[0].flow.fixedAssets, pick = subsetTo(r.cost.map((l) => l.amount), assetsX);
  if (pick) firstOf('fixedAssets', assetsX, sum(pick.map((i) => costP[i])));

  const uses = ['fixedAssets', 'preliminarySpent', 'stock', 'debtors', 'repaid', 'drawings'], srcs = ['capital', 'subsidy', 'unsecured', 'termLoan', 'pat', 'depreciation', 'preliminary', 'wcLoan', 'creditors'];
  let cash = rupee(ys[0].flow.opening);
  cs.forEach((y, k) => {
    for (const key of [...srcs, ...uses]) (y.flow as unknown as Record<string, number>)[key] = flow[key][k];
    y.flow.sources = sum(srcs.map((s) => flow[s][k])); y.flow.uses = sum(uses.map((u) => flow[u][k]));
    y.flow.net = y.flow.sources - y.flow.uses; y.flow.opening = cash; y.flow.closing = cash + y.flow.net; cash = y.flow.closing;
  });

  // The balance sheet: each balance last year's and this year's printed flows.
  const bs = (k: keyof ReportYear, flows: number[], exactFlows: number[]) => carry(col(ys, (y) => y[k] as number), exactFlows, flows);
  const minus = (a: number[], b: number[]) => a.map((x, i) => x - b[i]);
  const capital = bs('capital', flow.capital, f('capital')), subsidy = bs('subsidy', flow.subsidy, f('subsidy')), retained = bs('retained', pats, col(ys, (y) => y.pat));
  // DRAW: the owner's drawings to date, off the cash flow's printed drawings, so the capital account ties.
  const drawnToDate = bs('drawnToDate', flow.drawings, f('drawings'));
  const unsecured = bs('unsecured', flow.unsecured, f('unsecured')), wcLoan = bs('wcLoan', flow.wcLoan, f('wcLoan')), creditors = bs('creditors', flow.creditors, f('creditors'));
  const termLoan = bs('termLoan', minus(flow.termLoan, flow.repaid), minus(f('termLoan'), f('repaid')));
  const gross = bs('grossBlock', flow.fixedAssets, f('fixedAssets')), acc = bs('accumulated', dep, col(ys, (y) => y.depreciation));
  const prelimLeft = bs('preliminaryLeft', minus(flow.preliminarySpent, prelim), minus(f('preliminarySpent'), col(ys, (y) => y.preliminary)));
  const stock = bs('stock', flow.stock, f('stock')), debtors = bs('debtors', flow.debtors, f('debtors'));
  cs.forEach((y, k) => {
    y.capital = capital[k]; y.subsidy = subsidy[k]; y.retained = retained[k]; y.drawnToDate = drawnToDate[k]; y.netWorth = y.capital + y.subsidy + y.retained - y.drawnToDate;
    y.unsecured = unsecured[k]; y.termLoan = termLoan[k]; y.wcLoan = wcLoan[k]; y.creditors = creditors[k];
    // CONV2: the term loan due within 12 months, the next year's principal as A.8 prints it, never above the balance.
    const next = c.plan.schedule.find((d) => d.fy > y.fy); y.due12 = Math.min(y.termLoan, next ? next.principal : 0);
    y.liabilities = y.netWorth + y.unsecured + y.termLoan + y.wcLoan + y.creditors;
    y.grossBlock = gross[k]; y.accumulated = acc[k]; y.netBlock = y.grossBlock - y.accumulated; y.preliminaryLeft = prelimLeft[k];
    y.stock = stock[k]; y.debtors = debtors[k]; y.cash = y.flow.closing; y.assets = y.netBlock + y.preliminaryLeft + y.stock + y.debtors + y.cash;
    y.currentAssets = y.stock + y.debtors; y.gap = y.currentAssets - y.creditors;
    y.mpbf = rupee(ys[k].mpbf); y.turnoverNeed = rupee(ys[k].turnoverNeed); y.turnoverBank = rupee(ys[k].turnoverBank);
  });
  c.wcLimit = rupee(r.wcLimit);

  // The DSCR: cash available and debt service from the printed lines, the total column their sum over the years counted.
  const principal = same(col(ys, (y) => y.principal), f('repaid')) ? flow.repaid : leaf((y) => y.principal);
  const prinRun = leaf((y) => y.principalRunning);
  const svcP = same(col(ys, (y) => y.servicePrincipal), col(ys, (y) => y.principal + y.principalRunning)) ? principal.map((p, k) => p + prinRun[k]) : leaf((y) => y.servicePrincipal);
  const svcI = same(col(ys, (y) => y.serviceInterest), col(ys, (y) => y.tlInterest)) ? col(cs, (y) => y.tlInterest) : leaf((y) => y.serviceInterest);
  cs.forEach((y, k) => {
    y.principal = principal[k]; y.principalRunning = prinRun[k]; y.servicePrincipal = svcP[k]; y.serviceInterest = svcI[k];
    y.available = y.pat + y.depreciation + y.preliminary + y.tlInterest - y.flow.drawings; y.service = y.servicePrincipal + y.serviceInterest;
  });
  const counted = ys.map((y) => y.counted), over = (xs: number[]) => sum(xs.filter((_, k) => counted[k]));
  const t = c.plan.statement.total;
  if (t) {
    t.available = over(col(cs, (y) => y.available)); t.service = over(col(cs, (y) => y.service));
    if (t.figures.principalTL !== undefined) t.figures.principalTL = over(svcP);
    if (t.figures.interestTL !== undefined) t.figures.interestTL = over(svcI);
    if (t.figures.drawings !== undefined) t.figures.drawings = -over(flow.drawings);
  }
  const pt = c.plan.profitTotal;
  if (pt) {
    pt.pat = over(pats); pt.depreciation = over(dep); pt.nonCash = over(prelim);
    pt.interestNew = over(tlNew); pt.interestRunning = over(running); pt.interestTL = over(col(cs, (y) => y.tlInterest));
  }
  const st = c.plan.splitTotal;
  if (st) { st.principalNew = over(principal); st.principalRunning = over(prinRun); }
  // Cash running short is said in words beside the cash row: the amount is the row's lowest printed figure.
  if (c.cashShort) {
    const low = cs.find((y) => y.fy === c.cashShort?.fy) as ReportYear;
    c.cashShort = { ...c.cashShort, lowest: low.cash, need: -low.cash };
  }
  return c;
}

/** The losses as printed (TAX1, D-POL-28), on each year's printed profit for tax: the set-off as the engine set it, snapped
 * to the figure it equals (all the profit, or all the loss brought); brought forward last year's printed carried, and
 * carried what is left, so each year's line adds up as printed. A year with no printed profit takes the engine's, rounded. */
export function castLosses(exact: SetOffYear[], printedProfit: (fy: string) => number | undefined): SetOffYear[] {
  let carried = 0;
  const lapsed = runCast(exact.map((l) => l.lapsed));
  return exact.map((x, i) => {
    const l = { ...x }, p = printedProfit(x.fy) ?? rupee(x.brought + x.loss - x.setOff - x.lapsed - x.carried);
    const brought = i ? carried : rupee(x.brought), gain = Math.max(p, 0);
    const setOff = Math.abs(x.setOff - Math.max(x.taxable + x.setOff, 0)) < 0.01 && Math.abs(x.setOff - (x.taxable + x.setOff)) < 0.01 && x.taxable < 0.01 ? Math.min(gain, brought)
      : Math.abs(x.setOff - x.brought) < 0.01 ? brought : rupee(x.setOff);
    l.brought = brought; l.setOff = setOff; l.lapsed = lapsed[i]; l.loss = Math.max(-p, 0);
    l.taxable = gain - setOff; l.carried = brought + l.loss - setOff - l.lapsed; carried = l.carried;
    return l;
  });
}

/** The indices of `xs` whose sum is `target` (to the paisa), the most of them; none when no subset makes it. */
function subsetTo(xs: number[], target: number): number[] | undefined {
  if (xs.length > 12) return undefined;
  let best: number[] | undefined;
  for (let m = 1; m < 1 << xs.length; m++) {
    const idx = xs.map((_, i) => i).filter((i) => m & (1 << i));
    if (Math.abs(sum(idx.map((i) => xs[i])) - target) < 0.01 && (!best || idx.length > best.length)) best = idx;
  }
  return best;
}

/**
 * The cast holds: no printed figure strays more than `within` from the engine's, and every tie a reader checks holds in
 * whole rupees (the profit, the balance sheet balanced, the cash flow, the DSCR, the schedule).
 */
function holds(r: Report, c: Report): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= within;
  const MONEY: (keyof ReportYear)[] = ['sales', 'variable', 'fixed', 'pbdit', 'depreciation', 'taxDepreciation', 'preliminary', 'tlInterest', 'tlInterestNew', 'tlInterestRunning', 'wcInterest', 'guaranteeFee',
    'pbt', 'interestAdded', 'released', 'partnersAdded', 'taxProfit', 'tax', 'pat', 'capital', 'subsidy', 'retained', 'drawnToDate', 'netWorth', 'unsecured', 'termLoan', 'due12', 'wcLoan', 'creditors', 'liabilities',
    'grossBlock', 'accumulated', 'netBlock', 'preliminaryLeft', 'stock', 'debtors', 'cash', 'assets', 'available', 'service', 'principal', 'principalRunning', 'servicePrincipal', 'serviceInterest',
    'contribution', 'fixedAll', 'currentAssets', 'gap'];
  for (let k = 0; k < r.years.length; k++) {
    const x = r.years[k], y = c.years[k];
    for (const m of MONEY) if (!Number.isInteger(y[m] as number) || !near(x[m] as number, y[m] as number)) return false;
    for (const m of Object.keys(x.flow) as (keyof Flow)[]) if (!Number.isInteger(y.flow[m]) || !near(x.flow[m], y.flow[m])) return false;
    if (y.assets !== y.liabilities) return false;
    if (k && y.flow.opening !== c.years[k - 1].flow.closing) return false;
  }
  for (let i = 0; i < r.plan.schedule.length; i++) {
    const a = r.plan.schedule[i], b = c.plan.schedule[i];
    if (!near(a.interest, b.interest) || !near(a.principal, b.principal) || !near(a.closing, b.closing)) return false;
    const bs = c.years.find((y) => y.fy === b.fy);
    if (bs && Math.abs(a.closing - (r.years.find((y) => y.fy === a.fy) as ReportYear).termLoan) < 0.01 && bs.termLoan !== b.closing) return false;
  }
  for (const s of c.idc.years) { const d = c.plan.schedule.find((x) => x.fy === s.fy); if (d && s.shown[0] + s.shown[1] !== d.interest) return false; }
  if (!near(r.projectCost, c.projectCost) || !near(r.finance.promoter, c.finance.promoter)) return false;
  for (const l of c.plan.losses ?? []) if (l.carried < 0 || l.taxable < 0) return false;
  return true;
}
