/**
 * The report's one Make it work (OR11d; D-UX-249 to D-UX-252, the owner's yes to OR11b's mock-up): what holds the loan
 * back, then each way that makes it work alone, the ways that keep the loan as asked first and the ways that change the
 * loan after, then the ways that do not reach, each with the levels it leaves short. Every way is the whole report run
 * again (engine/report.ts) with one change, so each figure keeps the report's second computation; each carries the
 * figures "Use this" writes (`change`), and a way that needs an answer the borrower has not given (the plant's sales at
 * full running, the larger plant's cost) says so and stays provisional (D-UX-252 (1)).
 *
 * Keep the loan: typed sales, the least higher sales (engine/viable.ts) and the least of them with a repayment longer by
 * whole years, the lender's to give (the plant they need read against the busiest year at the most use a plan takes,
 * D-UX-252 (2)); by the drivers, the first year's use of the capacity alone (the later years as typed, none below it),
 * else more use in every year, else one line that more use cannot carry it, and then the price and a larger plant, at the
 * use as typed when more use can reach and at the most use in every year when it cannot; faster growth; the promoters'
 * money kept in the business as cash at the start; and a better margin, lower variable costs. Change the loan: the fix beside the miss (engine/fix.ts), the
 * typed repayment first, then the lender's terms and a smaller working-capital limit when one alone meets every level.
 * The rest do not reach, each with its reason (D-UX-252 (3)). The security cover is set aside: the collateral meets it.
 *
 * What a bank would believe (PR-22, D-POL-88): no way asks more than the caps in engine/data/solve.json ("operating",
 * with the mixes' own for the price, the yearly rises and the loan); one that needs more is not offered (D-UX-252 (4) is
 * set aside). And the first full year comes first (engine/operating.ts): while it loses money before the loan, the ways
 * are that year's own alone (sales, or the use and the price; the fixed costs, which sets aside D-UX-250 (4); the
 * drawings; the variable costs; a mix that asks the same share of each one's cap), no growth, tenure or smaller loan;
 * while it leaves less than the cover of the first year's instalments, they lead and the rest follow.
 * Pure, no DOM.
 */
import { leastWhole } from './util';
import { diagnose, LEVELS, termMonths, wholeYearCounts, type Diagnosis, type Levels, type RatioCheck, type RatioId } from './ratios';
import { emisOf, withEmis, withHoliday } from './loan';
import { costsOf, projectReport, type Report, type ReportInput } from './report';
import type { Blocked, Needs } from './dscr';
import { fixOf } from './fix';
import { makeViable, type Viability } from './viable';
import { AS_TYPED, GRID, salesLimit, withLevers } from './plan';
import { OPERATING, operatingOf, type Operating } from './operating';
import SOLVE from './data/solve.json';

/** What holds a loan back: the cause each benchmark ratio's miss names (D-UX-249 (a)). */
export type Cause = 'earns' | 'cushion' | 'own' | 'assets';
export const CAUSE_OF: Partial<Record<RatioId, Cause>> = {
  dscrLowest: 'earns', interestCover: 'earns', dscrAverage: 'earns', currentRatio: 'cushion', tolTnw: 'own', debtEquity: 'own', facr: 'assets',
};
const CAUSES: Cause[] = ['earns', 'cushion', 'own', 'assets'];
export interface Held { cause: Cause; checks: RatioCheck[] }

export type WayId = 'sales' | 'salesLonger' | 'use1' | 'use' | 'price' | 'capacity' | 'growth' | 'cash' | 'variable' | 'fixed' | 'drawings' | 'combo' | 'fix' | 'wc' | 'moratorium' | 'instalments' | 'loan';
/** The figures a way writes into the answers, by the report's own inputs: sales (typed, or today's in an expansion), the
 * use by year, the one price or the capacity, or each product's price and units a month, the growth a year, variable
 * costs (%), the fixed costs a year, a proprietor's drawings a month, the promoters' money kept as cash at the start, the machinery's cost (the larger plant's, when given), and
 * the loan's amount, instalments, holiday and the working-capital limit. */
export interface Change {
  sales?: number; utilisationPct?: number[]; price?: number; capacity?: number; products?: { unitsMonth: number; price: number }[];
  salesGrowthPct?: number; priceGrowthPct?: number; variablePct?: number; fixedCosts?: number; drawingsMonth?: number; cashAtStart?: number; machinery?: number;
  amount?: number; instalments?: number; moratoriumMonths?: number; wcLimit?: number;
}
/** A question a way leaves open: the plant's sales a year at full running, which typed sales do not give, against the
 * least it needs (`within` once given); or the larger plant's cost of machinery and building, worked at today's cost of
 * the project until it is given. */
export type Ask = { id: 'plantSales'; need: number; given?: number; within?: boolean } | { id: 'plantCost'; given?: number };
export interface WayYear { fy: string; months: number; sales: number; use?: number }
export interface Way {
  id: WayId; by: 'borrower' | 'lender';
  change: Change;
  /** The levels missed as typed that it meets; those missed with it (the security cover aside), none when it reaches. */
  fixes: RatioId[]; still: RatioId[];
  /** Cash still running out with it: the promoters' money more it would need at the start. */
  cashNeed?: number;
  ask?: Ask;
  /** By the drivers, the price or the plant worked with every year at the most use a plan takes. */
  at85?: boolean;
  /** The promoters' money more it takes (a smaller loan, the fix, the larger plant's cost). */
  promotersMore?: number;
  /** A longer repayment over the fewest whole years that work (D-POL-24): the fewest instalments that work, when they are
   * not whole years, with the interest over the loan they save against the whole-year way. */
  least?: { change: Change; interestLess: number };
  /** A first year's fix that covers its costs and the first instalments, other levels still short (`still`): the first step. */
  first?: true;
  years: WayYear[];
}
export interface Work {
  diagnosis: Diagnosis;
  /** The levels missed as typed, the security cover aside; `meets` when none is. */
  missed: RatioId[]; meets: boolean;
  /** The misses under their causes, earnings first; the average DSCR last within them (D-UX-250 (1)). */
  held: Held[];
  /** The picture year by year: the DSCR where the year is counted, and the interest cover. */
  years: { fy: string; months: number; dscr?: number; interestCover?: number }[];
  cash?: Report['cashShort'];
  keep: Way[]; change: Way[]; not: Way[];
  /** The first full year against its own costs and the instalments, when it does not cover them (PR-22); `unmet`: a loss
   * that every cap together does not mend, with what the year would leave there. */
  operating?: { check: Operating; unmet?: { change: Change; check: Operating } };
  /** By the drivers, when more use of the capacity cannot carry the loan even at the most a plan takes in every year: the
   * levels left short there, and the use it would need at the same price (engine/viable.ts), left out when any year's
   * passes 100%: no plant runs above its capacity, so use alone cannot reach it (FIX1). */
  useCannot?: { still: RatioId[]; needed?: number[] };
}
export interface WorkInput {
  levels?: Levels;
  /** Typed sales: what the plant can sell in a year running full, if the borrower gives it. */
  plantSales?: number;
  /** The larger plant's cost of machinery and building in all, if given: the machinery takes what it adds. */
  plantCost?: number;
}

const EPS = 1e-6;
const isReport = (r: ReturnType<typeof projectReport>): r is Report => !('needs' in r) && !('blocked' in r);
const up = (v: number, places: number) => Math.ceil(v * 10 ** places - EPS) / 10 ** places;

/** The machinery's cost with a larger plant costing `plantCost` in machinery and building: the building as typed, the
 * machinery the rest, never below nil (the page's question, D-UX-251 (b)). */
export const plantMachinery = (x: ReportInput, plantCost: number) => Math.max(0, plantCost - (x.cost.building ?? 0));

/** The report's inputs with a way's change. */
export function withChange(x: ReportInput, c: Change): ReportInput {
  const y: ReportInput = { ...x, loan: { ...x.loan }, cost: { ...x.cost } };
  for (const k of ['sales', 'utilisationPct', 'price', 'capacity', 'salesGrowthPct', 'priceGrowthPct', 'variablePct', 'fixedCosts', 'drawingsMonth', 'cashAtStart', 'wcLimit'] as const)
    if (c[k] !== undefined) (y as unknown as Record<string, unknown>)[k] = c[k];
  if (c.products) y.products = (x.products ?? []).map((p, i) => ({ ...p, ...c.products?.[i] }));
  if (c.machinery !== undefined) y.cost.machinery = c.machinery;
  if (c.amount !== undefined) y.loan.amount = c.amount;
  // The total tenure moves with either: a longer moratorium keeps the instalments after it.
  if (c.moratoriumMonths !== undefined) y.loan = withHoliday(y, c.moratoriumMonths).loan;
  if (c.instalments !== undefined) y.loan = withEmis(y, c.instalments).loan;
  return y;
}

/** The least whole k in [a, b] at which `ok` holds, `ok` rising with k; undefined when it fails at b. */
function least(a: number, b: number, ok: (k: number) => boolean): number | undefined {
  if (b < a || !ok(b)) return undefined;
  if (ok(a)) return a;
  return leastWhole(a, b, ok);
}

interface Run { r: Report; misses: RatioId[] }

const RUPEES = SOLVE.rounding.rupees, MONTH = OPERATING.monthRupees;
/** One of the first year's own fixes: `k` steps from nothing (0) to its cap (`steps`). */
interface Dial { id: WayId; steps: number; at: (k: number) => Change }
/** A month's figure cut by up to `mostPct`, in whole hundreds of rupees. */
const cutMonth = (month: number, mostPct: number) => {
  const top = Math.ceil(month / MONTH - EPS), low = Math.ceil((month * (1 - mostPct / 100)) / MONTH - EPS);
  return { steps: Math.max(0, top - low), at: (k: number) => (k === 0 ? month : (top - k) * MONTH) };
};
/** The first full year's own dials (PR-22, D-POL-88), each to its cap. */
function yearDials(x: ReportInput) {
  const most = LEVELS.capacity.mostUsePct, { variablePct: v, fixedCosts: f } = costsOf(x) as { variablePct: number; fixedCosts: number };
  const month = cutMonth(f / 12, OPERATING.fixedCutMostPct), own = cutMonth(x.taxBy === 'proprietor' ? x.drawingsMonth ?? 0 : 0, OPERATING.drawingsCutMostPct);
  const fixed: Dial = { id: 'fixed', steps: month.steps, at: (k) => ({ fixedCosts: 12 * month.at(k) }) };
  const drawings: Dial = { id: 'drawings', steps: own.steps, at: (k) => ({ drawingsMonth: own.at(k) }) };
  const variable: Dial = { id: 'variable', steps: Math.floor(Math.min(OPERATING.variableCutMostPoints, v) * 10 + EPS), at: (k) => ({ variablePct: Math.round((v - k / 10) * 1e4) / 1e4 }) };
  // Where each sale loses money, more of it only loses more: neither the sales nor the use of the capacity is turned.
  const gains = v < 100;
  if (x.salesBy === 'typed') {
    const s = x.sales as number, sales: Dial = { id: 'sales', steps: !gains ? 0 : Math.floor((s * OPERATING.salesUpMostPct) / 100 / RUPEES + EPS), at: (k) => ({ sales: s + k * RUPEES }) };
    return { sales: [sales], fixed, drawings, variable };
  }
  // By the drivers: the use of the capacity, every year towards the most a plan takes, then the price.
  const u0 = x.utilisationPct as number[], use: Dial = { id: 'use', steps: !gains ? 0 : Math.max(0, ...u0.map((p) => Math.ceil((most - p) * 10 - EPS))), at: (k) => ({ utilisationPct: u0.map((p) => Math.max(p, Math.min(most, Math.round((p + k / 10) * 10) / 10))) }) };
  const rise = (p: number, k: number) => up(p * (1 + k / GRID), 2);
  const price: Dial = { id: 'price', steps: Math.floor((SOLVE.priceMostPct * GRID) / 100 + EPS), at: (k) => (x.products
    ? { products: x.products.map((p) => ({ unitsMonth: p.unitsMonth as number, price: rise(p.price as number, k) })) } : { price: rise(x.price as number, k) }) };
  return { sales: [use, price], fixed, drawings, variable };
}
/** Several dials at once, each turned the same share of its way to its cap: no one of them carries the strain. */
const mixed = (dials: Dial[], share: number): Change => Object.assign({}, ...dials.map((d) => d.at(Math.ceil((d.steps * share) / 100 - EPS))));

/** `o.levels`: the benchmarks the user changed (BEN1). */
export function makeWork(x: ReportInput, o: WorkInput = {}): Work | Needs | Blocked {
  const base = projectReport(x);
  if (!isReport(base)) return base;
  const lv = o.levels, diagnosis = diagnose(base, x, 'fresh', lv);
  const set = (ids: RatioId[]) => ids.filter((id) => id !== 'securityCover');
  const missed = set(diagnosis.misses);
  const memo = new Map<string, Run | undefined>();
  const run = (y: ReportInput): Run | undefined => {
    const key = JSON.stringify(y);
    if (memo.has(key)) return memo.get(key);
    const r = projectReport(y), u = isReport(r) ? { r, misses: set(diagnose(r, y, 'fresh', lv).misses) } : undefined;
    memo.set(key, u);
    return u;
  };
  const meetsAll = (u?: Run) => !!u && !u.misses.length;
  const yearsOf = (r: Report): WayYear[] => r.years.map((k) => ({ fy: k.fy, months: k.months, sales: k.sales, ...(k.utilisationPct !== undefined ? { use: k.utilisationPct } : {}) }));
  const wayOf = (id: WayId, change: Change, u: Run, extra: Partial<Way> = {}): Way => ({
    id, by: id === 'fix' || id === 'wc' || id === 'loan' ? 'borrower' : id === 'moratorium' || id === 'instalments' || id === 'salesLonger' ? 'lender' : 'borrower',
    change, fixes: missed.filter((m) => !u.misses.includes(m)), still: u.misses, ...(u.r.cashShort ? { cashNeed: u.r.cashShort.need } : {}), ...extra, years: yearsOf(u.r),
  });
  /** One lever from a to b (b its farthest): the least k that meets every level missed, else the least that meets every
   * level it can reach there; none when it reaches none. `cash`: cash running out is a level of its own (the cash way). */
  const lever = (a: number, b: number, at: (k: number) => ReportInput, cash = false) => {
    const okCash = (u?: Run) => !cash || !u?.r.cashShort;
    const far = run(at(b));
    if (!far) return undefined;
    const all = least(a, b, (k) => { const u = run(at(k)); return meetsAll(u) && okCash(u); });
    if (all !== undefined) return { k: all, u: run(at(all)) as Run, reaches: true };
    const target = missed.filter((m) => !far.misses.includes(m));
    if (!target.length && !(cash && base.cashShort && !far.r.cashShort)) return { k: b, u: far, reaches: false, none: true };
    const k = least(a, b, (k) => { const u = run(at(k)); return !!u && target.every((m) => !u.misses.includes(m)) && okCash(u); }) ?? b;
    return { k, u: run(at(k)) as Run, reaches: false };
  };
  const keep: Way[] = [], change: Way[] = [], not: Way[] = [], op = operatingOf(x);
  const out: Work = {
    diagnosis, missed, meets: !missed.length,
    held: CAUSES.map((cause) => ({ cause, checks: diagnosis.checks.filter((c) => c.meets === false && CAUSE_OF[c.id] === cause).sort((p, q) => (p.fy ? 0 : 1) - (q.fy ? 0 : 1)) }))
      .filter((h) => h.checks.length),
    years: base.years.map((k) => ({ fy: k.fy, months: k.months, ...(k.counted && k.dscr !== undefined ? { dscr: k.dscr } : {}), ...(k.interestCover !== undefined ? { interestCover: k.interestCover } : {}) })),
    ...(base.cashShort ? { cash: base.cashShort } : {}), keep, change, not,
    ...(op && op.state !== 'ok' ? { operating: { check: op } } : {}),
  };
  const most = LEVELS.capacity.mostUsePct, typed = x.salesBy === 'typed', perYear = x.loan.frequency === 'quarterly' ? 4 : 12;
  const room = LEVELS.term.longestMonths - termMonths(x);
  // The cash way also mends cash running out when every ratio meets (D-UX-247).
  if (!missed.length && !base.cashShort) return out;
  const place = (w: Way, reaches: boolean, to: Way[]) => (reaches ? to : not).push(w);

  // ---- The first full year's own fixes (PR-22) ----
  const need = (r: Report) => Math.ceil(Math.max(...r.years.map((k) => k.sales)) / (most / 100) - EPS);
  const plant = (r: Report): Ask => {
    const n = need(r), g = o.plantSales;
    return { id: 'plantSales', need: n, ...(g !== undefined ? { given: g, within: g >= n } : {}) };
  };
  const ownWay = (id: WayId, c: Change, extra: Partial<Way> = {}): Way | undefined => {
    const u = run(withChange(x, c));
    return u && wayOf(id, c, u, { ...(c.sales !== undefined ? { ask: plant(u.r) } : {}), ...extra });
  };
  const level = (c: Change) => meetsAll(run(withChange(x, c))), covers = (c: Change) => operatingOf(withChange(x, c))?.state === 'ok';
  /** Each dial alone, then the mix of the fewest dials that works, by `ok`; the mix leads when no dial works alone. */
  const ownFixes = (singles: Dial[], sets: Dial[][], ok: (c: Change) => boolean, extra: Partial<Way> = {}): Way[] => {
    const alone = singles.flatMap((d) => { const k = d.steps ? least(1, d.steps, (n) => ok(d.at(n))) : undefined; return k === undefined ? [] : [ownWay(d.id, d.at(k), extra)]; });
    const set = sets.find((s) => ok(mixed(s, 100))), share = set && least(1, 100, (n) => ok(mixed(set, n)));
    return [...alone, set && share !== undefined ? ownWay('combo', mixed(set, share), extra) : undefined].filter((w): w is Way => !!w);
  };
  /** No way reaches every level: the first year's own fix that covers its costs and the instalments, as the first step; and
   * when not even every cap together does, what the year would leave there. */
  const firstStep = (check: Operating, all: Dial[], sets: Dial[][]) => {
    const ways = ownFixes(all, sets, covers, { first: true });
    keep.push(...ways);
    if (ways.length || !all.length) return;
    const c = mixed(all, 100), then = operatingOf(withChange(x, c));
    if (then) out.operating = { check, unmet: { change: c, check: then } };
  };
  const dials = missed.length && op && op.state !== 'ok' ? yearDials(x) : undefined;
  const turning = (ds: Dial[]) => ds.filter((d) => d.steps > 0);
  if (dials && op?.state === 'deficit') {
    const [first, ...rest] = turning(dials.sales), cuts = turning([dials.fixed, dials.drawings]), all = turning([...dials.sales, dials.fixed, dials.drawings, dials.variable]);
    const sets = [turning([...(first ? [first] : []), ...cuts]), turning([...(first ? [first] : []), ...rest, ...cuts]), all].filter((s) => s.length > 1);
    const ways = ownFixes(all, sets, level);
    keep.push(...ways);
    if (!ways.length) firstStep(op, all, sets);
    return out;
  }

  const v = missed.length ? makeViable(x, lv) as Viability : undefined;
  if (v) {
    // ---- Keep the loan ----
    if (typed) {
      const salesMost = Math.floor((OPERATING.salesUpMostPct * GRID) / 100);
      const at = (k: number) => withLevers(x, { ...AS_TYPED, sales: k });
      const s = v.sales, within = !!s && s.tenths <= salesMost, sU = s ? run(at(Math.min(s.tenths, salesMost))) : undefined;
      if (s && sU) place(wayOf('sales', { sales: at(Math.min(s.tenths, salesMost)).sales }, sU, { ask: plant(sU.r) }), meetsAll(sU), keep);
      // Some more sales with a repayment longer by whole years (D-UX-249 (b)): the least sales for each, the least of
      // them kept, on a tie the shorter repayment; shown only when it asks less than higher sales alone. A repayment that
      // works with no more sales ends the search: it is "A longer repayment" on its own, and a pair would repeat it with
      // the sales "now" as they are (TWIN2's walk, case R at 77 L).
      const n0 = emisOf(x.loan) as number, cap = s && within && meetsAll(sU) ? s.tenths : salesMost;
      let best: { k: number; n: number } | undefined;
      for (let y = 1; y <= 5 && y * 12 <= room; y++) {
        const n = y * perYear, atN = (k: number) => withLevers(x, { ...AS_TYPED, sales: k, instalments: n });
        const hi = best ? best.k - 1 : cap;
        if (hi < 0 || !meetsAll(run(atN(hi)))) continue;
        const k = least(0, hi, (k) => meetsAll(run(atN(k)))) as number;
        if (k === 0) break;
        best = { k, n };
      }
      if (best && (!meetsAll(sU) || best.k < (within ? (s?.tenths ?? Infinity) : Infinity))) {
        const y = withLevers(x, { ...AS_TYPED, sales: best.k, instalments: best.n }), u = run(y) as Run;
        keep.push(wayOf('salesLonger', { sales: y.sales, instalments: n0 + best.n }, u, { ask: plant(u.r) }));
      }
      const g0 = x.salesGrowthPct as number, g = lever(Math.round(g0 * 10), Math.round(Math.max(g0, OPERATING.salesGrowthMostPct) * 10), (k) => ({ ...x, salesGrowthPct: k / 10 }));
      if (g) place(wayOf('growth', { salesGrowthPct: g.k / 10 }, g.u), g.reaches, keep);
    } else {
      const u0 = x.utilisationPct as number[];
      const firstUse = (k: number) => u0.map((p, i) => (i === 0 ? k / 10 : Math.min(most, Math.max(p, k / 10))));
      let reached = false;
      if (u0[0] < most) {
        const f = lever(Math.round(u0[0] * 10), most * 10, (k) => ({ ...x, utilisationPct: firstUse(k) }));
        if (f?.reaches) { keep.push(wayOf('use1', { utilisationPct: firstUse(f.k) }, f.u)); reached = true; }
      }
      const lim = salesLimit(x) ?? 0;
      if (!reached && lim > 0) {
        const at = (k: number) => withLevers(x, { ...AS_TYPED, sales: k }), f = lever(0, lim, at);
        if (f?.reaches) { keep.push(wayOf('use', { utilisationPct: at(f.k).utilisationPct }, f.u)); reached = true; }
      }
      const x85: ReportInput = reached ? x : { ...x, utilisationPct: u0.map(() => most) };
      if (!reached) {
        const u = run(x85);
        out.useCannot = { still: u?.misses ?? missed, ...(v.sales?.use && v.sales.use.needed.every((n) => n <= 100 + 1e-9) ? { needed: v.sales.use.needed } : {}) };
      }
      const use85 = reached ? {} : { utilisationPct: x85.utilisationPct as number[] }, at85 = !reached;
      // The price: the one price to the paise, or every product's price by the same share (tenths of a per cent).
      const prods = x.products;
      if (prods && prods.length > 1) {
        const at = (k: number): ReportInput => ({ ...x85, products: prods.map((p) => ({ ...p, price: up((p.price as number) * (1 + k / GRID), 2) })) });
        const f = lever(0, Math.floor((SOLVE.priceMostPct * GRID) / 100), at);
        if (f) place(wayOf('price', { ...use85, products: (at(f.k).products ?? []).map((p) => ({ unitsMonth: p.unitsMonth as number, price: p.price as number })) }, f.u, { at85 }), f.reaches, keep);
      } else {
        const p0 = (prods ? prods[0].price : x.price) as number, at = (k: number): ReportInput => (prods ? { ...x85, products: [{ ...prods[0], price: k / 100 }] } : { ...x85, price: k / 100 });
        const f = lever(Math.round(p0 * 100), Math.floor(p0 * (100 + SOLVE.priceMostPct) + EPS), at);
        if (f) place(wayOf('price', { ...use85, ...(prods ? { products: [{ unitsMonth: prods[0].unitsMonth as number, price: f.k / 100 }] } : { price: f.k / 100 }) }, f.u, { at85 }), f.reaches, keep);
      }
      // A larger plant: its capacity, worked at today's cost of the project until its cost is given (D-UX-245 (4)).
      const given = o.plantCost, mach = given !== undefined ? plantMachinery(x, given) : undefined;
      const xc: ReportInput = mach !== undefined ? { ...x85, cost: { ...x.cost, machinery: mach } } : x85;
      const ask: Ask = { id: 'plantCost', ...(given !== undefined ? { given } : {}) }, costed = mach !== undefined ? { machinery: mach } : {};
      const more = (u: Run) => u.r.finance.promoter + u.r.finance.kept - base.finance.promoter - base.finance.kept;
      if (prods && prods.length > 1) {
        const at = (k: number): ReportInput => ({ ...xc, products: prods.map((p) => ({ ...p, unitsMonth: up((p.unitsMonth as number) * (1 + k / GRID), 0) })) });
        const f = lever(0, Math.floor((OPERATING.capacityUpMostPct * GRID) / 100), at);
        if (f) place(wayOf('capacity', { ...use85, ...costed, products: (at(f.k).products ?? []).map((p) => ({ unitsMonth: p.unitsMonth as number, price: p.price as number })) }, f.u, { at85, ask, promotersMore: more(f.u) }), f.reaches, keep);
      } else {
        const c0 = (prods ? prods[0].unitsMonth : x.capacity) as number, at = (k: number): ReportInput => (prods ? { ...xc, products: [{ ...prods[0], unitsMonth: k }] } : { ...xc, capacity: k });
        const f = lever(Math.ceil(c0), Math.max(Math.ceil(c0), Math.floor(c0 * (1 + OPERATING.capacityUpMostPct / 100) + EPS)), at);
        if (f) place(wayOf('capacity', { ...use85, ...costed, ...(prods ? { products: [{ unitsMonth: f.k, price: prods[0].price as number }] } : { capacity: f.k }) }, f.u, { at85, ask, promotersMore: more(f.u) }), f.reaches, keep);
      }
      if (x.salesBy !== 'expansion') {
        const g0 = x.priceGrowthPct as number, g = lever(Math.round(g0 * 10), Math.round(Math.max(g0, SOLVE.priceGrowthMostPct) * 10), (k) => ({ ...x, priceGrowthPct: k / 10 }));
        if (g) place(wayOf('growth', { priceGrowthPct: g.k / 10 }, g.u), g.reaches, keep);
      }
    }
  }
  // The promoters' money kept in the business as cash at the start, in whole ₹1,000: it mends the cushion, the own
  // money and the cash, never the earnings (D-UX-249 (d)). At most the term loan's own amount more, as the mixes hold it.
  const k0 = (x.cashAtStart ?? 0) / 1000, cashMost = Math.ceil((x.loan.amount as number) / 1000);
  const c = lever(Math.floor(k0), Math.floor(k0) + cashMost, (k) => ({ ...x, cashAtStart: k * 1000 }), true);
  if (c && !c.none) place(wayOf('cash', { cashAtStart: c.k * 1000 }, c.u, { promotersMore: c.k * 1000 - (x.cashAtStart ?? 0) }), c.reaches, keep);
  else if (c) not.push(wayOf('cash', { cashAtStart: (x.cashAtStart ?? 0) + base.projectCost }, c.u));
  if (!v) return out;
  // A better margin: variable costs lower by tenths of a point, the same sales (D-UX-250 (3)), to the cap.
  const v0 = costsOf(x).variablePct as number, vp = (k: number) => Math.round((v0 - k / 10) * 1e4) / 1e4;
  const vm = lever(0, Math.floor(Math.min(OPERATING.variableCutMostPoints, v0) * 10 + EPS), (k) => ({ ...x, variablePct: vp(k) }));
  if (vm && !vm.none) place(wayOf('variable', { variablePct: vp(vm.k) }, vm.u), vm.reaches, keep);
  // The first year leaves something, less than the cover of its instalments: the year's own fixes lead, the mix only when
  // none of them works alone.
  if (dials) {
    const OWN: WayId[] = ['sales', 'use1', 'use', 'price', 'fixed', 'drawings', 'variable', 'combo'], own = (w: Way) => OWN.includes(w.id);
    keep.push(...ownFixes(turning([dials.fixed, dials.drawings]), [], level));
    if (!keep.some(own)) keep.push(...ownFixes([], [turning([...dials.sales.slice(0, 1), dials.fixed, dials.drawings]), turning([...dials.sales, dials.fixed, dials.drawings, dials.variable])].filter((s) => s.length > 1), level));
    const rank = (w: Way) => (own(w) ? OWN.indexOf(w.id) : OWN.length);
    keep.sort((a, b) => rank(a) - rank(b));
  }

  // ---- Change the loan ----
  // A loan cut past the mixes' own bound is another project, not this one mended.
  const keeps = (amount: number) => amount >= (x.loan.amount as number) * (1 - SOLVE.loanCutMostPct / 100) - EPS;
  const f = fixOf(x, lv);
  const fixes = (f?.fixes ?? []).slice().sort((p, q) => q.instalments.needed - p.instalments.needed);
  for (const k of fixes) {
    const y = withLevers(x, k.levers), u = run(y) as Run;
    place(wayOf('fix', { amount: y.loan.amount, ...(k.instalments.needed !== k.instalments.now ? { instalments: k.instalments.needed } : {}) }, u, { promotersMore: k.loan.more }), keeps(y.loan.amount as number), change);
  }
  if (!v) return out;
  const alone = (id: WayId, c: Change, more?: number) => {
    const u = run(withChange(x, c));
    if (u) place(wayOf(id, c, u, more !== undefined ? { promotersMore: more } : {}), meetsAll(u), change);
  };
  if (v.moratorium) alone('moratorium', { moratoriumMonths: v.moratorium.needed });
  // A longer repayment over the fewest whole years that meet what the fewest instalments meet, the holiday inside
  // (D-POL-24), the fewest beside it with the interest it saves; when no whole year within the longest does, the fewest.
  if (v.instalments) {
    const k = v.instalments.needed, lu = run(withChange(x, { instalments: k }));
    const each = 12 / perYear, last = (emisOf(x.loan) as number) + Math.floor(room / each);
    const w = lu && wholeYearCounts(x.loan.moratoriumMonths as number, each, k, last).find((n) => {
      const u = run(withChange(x, { instalments: n }));
      return !!u && u.misses.every((id) => lu.misses.includes(id)) && (!u.r.cashShort || !!lu.r.cashShort);
    });
    const wu = lu && w !== undefined && w !== k ? run(withChange(x, { instalments: w })) : undefined;
    if (lu && wu) place(wayOf('instalments', { instalments: w as number }, wu, { least: { change: { instalments: k }, interestLess: wu.r.loanInterest - lu.r.loanInterest } }), meetsAll(wu), change);
    else alone('instalments', { instalments: k });
  }
  if (v.wc) alone('wc', { wcLimit: v.wc.largest }, v.wc.more);
  if (!fixes.length && v.loan && keeps(v.loan.largest)) alone('loan', { amount: v.loan.largest }, v.loan.more);
  // The lender's terms and a smaller limit that reach none of the levels missed: their farthest, for the line that says so.
  const far = (id: WayId, c: Change) => { const u = run(withChange(x, c)); if (u) not.push(wayOf(id, c, u)); };
  const n0 = emisOf(x.loan) as number, m0 = x.loan.moratoriumMonths as number, step = 12 / perYear;
  if (!v.moratorium && room > 0) far('moratorium', { moratoriumMonths: m0 + room });
  if (!v.instalments && room >= step) far('instalments', { instalments: n0 + Math.floor(room / step) });
  if (!v.wc && (x.wcLimit as number) > 0) far('wc', { wcLimit: 0 });
  // Nothing reaches every level: the year's own first step, as in a deficit.
  if (dials && op && !keep.length && !change.length) {
    const cuts = turning([dials.fixed, dials.drawings]), all = turning([...dials.sales, ...cuts, dials.variable]);
    firstStep(op, all, [turning([...dials.sales.slice(0, 1), ...cuts]), all].filter((s) => s.length > 1));
  }
  return out;
}
