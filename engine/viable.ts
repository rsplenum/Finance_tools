/**
 * Make it viable (D-UX-50, D-UX-52): first the diagnosis, each of the lender's benchmark ratios against its level in its
 * worst year (engine/ratios.ts, D-UX-51); then single changes, each worked alone with the rest as typed, against every
 * ratio. The borrower's: sales, a smaller term loan or working-capital limit with the promoters bringing the rest, more
 * of the promoters' own money kept in the business as cash (PROVE6), and collateral. The lender's, and only these: a longer moratorium or a longer repayment, the whole term at most 180 months
 * with the moratorium. Each answer runs the whole report again (engine/report.ts), so every figure comes from the same
 * engine and its second computation. A change aims at every ratio it can bring to its level; what it cannot is named.
 */
import { leastWhole } from './util';
import { collateralNeeded, diagnose, judgedYears, LEVELS, termMonths, type Diagnosis, type Levels, type RatioId } from './ratios';
import { costsOf, projectReport, type Report, type ReportInput } from './report';
import type { Blocked, Needs } from './dscr';

/** What a change does: the levels missed as typed that it meets, and those still missed with it. `setBy`: what sets the
 * answer, the levels that miss one step short of it and the year each misses in (SIM1p, point 6), so a suggestion names
 * its test and its year. */
export interface Outcome { fixes: RatioId[]; still: RatioId[]; cashNeed?: number; setBy?: { id: RatioId; fy?: string }[] }
/** Sales scaled by a factor, on the 0.1% grid: in every year, by the drivers (the price) or as typed. */
export interface SalesLever extends Outcome {
  /** The change in sales, in tenths of a per cent: +184 is 18.4% more; −120 is 12.0% less (the room to fall). */
  tenths: number; fy: string; now: number; needed: number;
  /** By the drivers: the price a unit that gives those sales at the same use, and the use in each year at the same price. */
  price?: { now: number; needed: number };
  use?: { now: number[]; needed: number[]; overFull: boolean; overMost: boolean };
}
/** A loan made smaller, the promoters bringing `more`. */
export interface Smaller extends Outcome { now: number; largest: number; more: number }
export interface Longer extends Outcome { now: number; needed: number }
/** More of the promoters' own money kept in the business as cash from the start (`cashAtStart`): the least, to the rupee. */
export interface Own extends Outcome { now: number; needed: number }
/** The room, when every level meets: the farthest a figure can move against the business with every level still met.
 * `tenths`: of a per cent for the costs, of a percentage point for the interest rate; `capped`: still meeting at the
 * farthest tried (100% more costs, 30 points more interest). */
export interface CostsRoom { tenths: number; capped: boolean; variable: { now: number; most: number }; fixed: { now: number; most: number } }
export interface RateRoom { tenths: number; capped: boolean; term: { now: number; most: number }; wc?: { now: number; most: number } }
export interface Viability {
  diagnosis: Diagnosis;
  /** True when every ratio that can be read meets its level. */
  meets: boolean;
  sales?: SalesLever; salesNone?: string;
  /** Only when every level meets (Rahul's review of NEW2): how far the costs can rise and the interest rate climb. */
  costs?: CostsRoom; costsNone?: string;
  rate?: RateRoom; rateNone?: string;
  loan?: Smaller; loanNone?: string;
  wc?: Smaller; wcNone?: string;
  own?: Own; ownNone?: string;
  /** The collateral's market value that brings the security cover to its level, and the value typed, if any. */
  collateral?: { now?: number; needed: number };
  moratorium?: Longer; moratoriumNone?: string;
  instalments?: Longer & { perYear: number }; instalmentsNone?: string;
}

const GRID = 1000, MAX_FACTOR = 100, RATE_CAP = 300;
/** The farthest step k in [0, cap] at which `okK` still holds, `okK(0)` holding: doubling, then halving; none when a step
 * below the answer fails or one above it holds (the ratios do not move one way). */
function farthest(okK: (k: number) => boolean, cap: number): { tenths: number; capped: boolean } | undefined {
  if (okK(cap)) return { tenths: cap, capped: true };
  let lo = 0, hi = 1;
  while (okK(hi)) { lo = hi; hi = Math.min(hi * 2, cap); }
  hi = leastWhole(lo, hi, (m) => !okK(m)); lo = hi - 1;
  const broken = [1, 2, 5, 10, 50].some((d) => lo - d >= 0 && !okK(lo - d)) || [1, 10, 100].some((d) => lo + d <= cap && okK(lo + d));
  return broken ? undefined : { tenths: lo, capped: false };
}
const isReport = (r: Report | Needs | Blocked): r is Report => !('needs' in r) && !('blocked' in r);
/** The report with sales scaled by `f`: the price (every product's) under the drivers (capacity × use × price), or the typed sales. */
export const scaled = (x: ReportInput, f: number): ReportInput =>
  x.salesBy === 'typed' ? { ...x, sales: (x.sales as number) * f }
    : x.products ? { ...x, products: x.products.map((p) => ({ ...p, price: (p.price as number) * f })) } : { ...x, price: (x.price as number) * f };
/** The one price a unit, when the business sells one thing; none for several products. */
const onePrice = (x: ReportInput) => (x.products ? (x.products.length === 1 ? x.products[0].price : undefined) : x.price);
/** The first year with twelve months of sales, else the first: the year the page names. */
const fullYear = (r: Report) => r.years.find((y) => y.months === 12) ?? r.years[0];

/** A run of the report: the report and the levels it misses, or nothing when it cannot be worked. */
interface Run { r: Report; misses: Set<RatioId>; known: Set<RatioId>; at: Map<RatioId, string | undefined> }
const runAt = (lv?: Levels) => (x: ReportInput): Run | undefined => {
  const r = projectReport(x);
  if (!isReport(r)) return undefined;
  const d = diagnose(r, x, 'fresh', lv);
  return { r, misses: new Set(d.misses), known: new Set(d.checks.filter((c) => c.meets !== undefined).map((c) => c.id)), at: new Map(d.checks.map((c) => [c.id, c.fy])) };
};
/** The levels a change can reach: those that meet at its farthest. */
const reach = (far: Run | undefined) => (far ? [...far.known].filter((id) => !far.misses.has(id)) : []);
const meetsAll = (t: RatioId[]) => (u: Run | undefined) => !!u && t.every((id) => !u.misses.has(id));
const outcome = (missed: RatioId[], u: Run, short?: Run, t?: RatioId[]): Outcome => {
  const setBy = short && t ? t.filter((id) => short.misses.has(id)).map((id) => ({ id, ...(short.at.get(id) ? { fy: short.at.get(id) } : {}) })) : [];
  return { fixes: missed.filter((id) => !u.misses.has(id)), still: [...u.misses], ...(u.r.cashShort ? { cashNeed: u.r.cashShort.need } : {}), ...(setBy.length ? { setBy } : {}) };
};

/** `lv`: the benchmarks the user changed (BEN1), over the fresh loan's defaults. */
export function makeViable(x: ReportInput, lv?: Levels): Viability | Needs | Blocked {
  const base = projectReport(x);
  if (!isReport(base)) return base;
  const run = runAt(lv), diagnosis = diagnose(base, x, 'fresh', lv), missed = diagnosis.misses;
  const out: Viability = { diagnosis, meets: !missed.length };
  const cn = collateralNeeded(base, x, 'fresh', lv);
  if (cn !== undefined && (diagnosis.checks.find((c) => c.id === 'securityCover')?.meets !== true)) out.collateral = { ...(x.collateral !== undefined ? { now: x.collateral } : {}), needed: cn };
  const none = (what: string) => `${what} alone does not meet any missed benchmark.`;

  // Sales: on the 0.1% grid, the least that meets every level higher sales can reach (k tenths of a per cent, the factor
  // 1 + k/1000); as typed and meeting, the most they can fall with every level still met. The ratios rise with sales while
  // variable costs stay under 100% of them, so the meeting factors are one unbroken range; it is checked below and above.
  const at = (k: number) => run(scaled(x, 1 + k / GRID));
  const target = missed.length ? reach(at((MAX_FACTOR - 1) * GRID)) : [...(run(x) as Run).known];
  const ok = meetsAll(target), okAt = (k: number) => ok(at(k));
  // FIND3: a business that loses on every sale (or keeps nothing of it) is never offered higher sales: the balance-sheet
  // ratios can still rise with them, carried by the margin money, while every sale adds to the loss.
  if (base.losesOnSale) out.salesNone = base.losesOnSale.lossPer100 > 0.005 ? 'Higher sales only lose more: every sale loses money.' : 'Higher sales leave nothing more: every sale only pays its own costs.';
  else if (missed.length && !missed.some((id) => target.includes(id))) out.salesNone = none('Higher sales');
  else {
    let lo: number, hi: number;
    if (missed.length) {
      lo = 0; hi = 1;
      while (!okAt(hi)) { lo = hi; hi = Math.min(hi * 2, (MAX_FACTOR - 1) * GRID); }
    } else {
      hi = 0; lo = -1;
      while (okAt(lo)) {
        hi = lo; lo *= 2;
        if (lo <= -GRID) { lo = -GRID; break; }
      }
    }
    hi = leastWhole(lo, hi, okAt);
    const broken = [1, 2, 5, 10, 50].some((d) => hi - d > -GRID && okAt(hi - d)) || [1, 10, 100].some((d) => !okAt(hi + d));
    const u = at(hi);
    if (broken || !u) out.salesNone = 'No single answer: the ratios do not rise steadily with sales here. Try the other changes below.';
    else {
      const y = fullYear(u.r), y0 = base.years.find((b) => b.fy === y.fy) as Report['years'][number], f = 1 + hi / GRID;
      const most = LEVELS.capacity.mostUsePct, use = base.years.map((b) => (b.utilisationPct as number) * f);
      out.sales = {
        tenths: hi, fy: y.fy, now: y0.sales, needed: y.sales, ...outcome(missed, u, at(hi - 1), target),
        ...(x.salesBy !== 'typed' ? {
          ...(onePrice(x) !== undefined ? { price: { now: onePrice(x) as number, needed: (onePrice(x) as number) * f } } : {}),
          use: { now: base.years.map((b) => b.utilisationPct as number), needed: use, overFull: use.some((p) => p > 100 + 1e-9), overMost: use.some((p) => p > most + 1e-9) },
        } : {}),
      };
    }
  }
  if (!missed.length) {
    // The room beside the fall in sales (Rahul's review of NEW2, point 4): how far the costs can rise (the variable share
    // and the fixed costs by the same share) and how far the interest rate can climb (the term loan's and the
    // working-capital limit's by the same points), every level still met. Both only lower the ratios, so the moves that
    // meet are one range from nothing; checked below and above the answer, as for sales.
    const okIn = (y: ReportInput) => ok(run(y)), cs = costsOf(x), v0 = cs.variablePct as number, f0 = cs.fixedCosts as number;
    const costsAt = (k: number): ReportInput => ({ ...x, variablePct: v0 * (1 + k / GRID), fixedCosts: f0 * (1 + k / GRID) });
    const c = farthest((k) => okIn(costsAt(k)), GRID);
    if (!c) out.costsNone = 'No single answer: the ratios do not fall steadily as the costs rise here.';
    else out.costs = { ...c, variable: { now: v0, most: v0 * (1 + c.tenths / GRID) }, fixed: { now: f0, most: f0 * (1 + c.tenths / GRID) } };
    const r0 = x.loan.ratePct as number, w0 = (x.wcLimit ?? 0) > 0 ? x.wcRatePct : undefined;
    const rateAt = (k: number): ReportInput => ({ ...x, loan: { ...x.loan, ratePct: r0 + k / 10 }, ...(w0 !== undefined ? { wcRatePct: w0 + k / 10 } : {}) });
    const r = farthest((k) => okIn(rateAt(k)), RATE_CAP);
    if (!r) out.rateNone = 'No single answer: the ratios do not fall steadily as the interest rate rises here.';
    else out.rate = { ...r, term: { now: r0, most: r0 + r.tenths / 10 }, ...(w0 !== undefined ? { wc: { now: w0, most: w0 + r.tenths / 10 } } : {}) };
    return out;
  }

  // A smaller loan, the promoters bringing the rest: the largest, to the rupee, that meets every level it can reach. Less
  // loan means less to repay and less interest, so the ratios rise as the loan falls; checked at points below.
  const smaller = (now: number, floor: number, set: (a: number) => ReportInput, what: string): Smaller | string => {
    const t = reach(run(set(floor)));
    if (!missed.some((id) => t.includes(id))) return none(what);
    const okA = (a: number) => meetsAll(t)(run(set(a)));
    let a = floor, b = now;
    while (b - a > 1) {
      const m = Math.floor((a + b) / 2);
      if (okA(m)) a = m; else b = m;
    }
    if ([0.75, 0.5, 0.25].some((p) => !okA(Math.max(floor, Math.floor(a * p))))) return 'No single answer: some smaller amounts miss the benchmarks again, because a weak year distorts the ratios.';
    const u = run(set(a)) as Run;
    return { now, largest: a, more: u.r.finance.promoter - base.finance.promoter, ...outcome(missed, u, run(set(a + 1)), t) };
  };
  const tl = x.loan.amount as number, floor = base.scheme ? Math.floor(base.scheme.subsidy) + 1 : 1;
  const loan = smaller(tl, floor, (a) => ({ ...x, loan: { ...x.loan, amount: a } }), 'A smaller term loan');
  if (typeof loan === 'string') out.loanNone = loan; else out.loan = loan;
  const wc = x.wcLimit as number;
  if (wc > 0) {
    const w = smaller(wc, 0, (a) => ({ ...x, wcLimit: a }), 'A smaller working-capital limit');
    if (typeof w === 'string') out.wcNone = w; else out.wc = w;
  }

  // More of the promoters' own money, kept in the business as cash from the start (OR11d's `cashAtStart`, D-UX-52's
  // promoters' money): it lifts the current assets and the tangible net worth by the same rupees in every year and moves
  // nothing in the profit, so it mends the current ratio, TOL/TNW and debt-equity where a smaller loan cannot (PROVE6: a
  // business on 348 days of suppliers' credit missed both and was offered nothing). The least, to the rupee, is found by
  // the report run again; the second route is the closed form, the largest of those levels' shortfalls over the years
  // judged (not the worst ratio's year: creditors growing with sales can need more later). More than a rupee apart, no
  // figure is shown.
  const k0 = x.cashAtStart ?? 0, byCash: RatioId[] = ['currentRatio', 'tolTnw', 'debtEquity'];
  const levelOf = (id: RatioId) => diagnosis.checks.find((k) => k.id === id)?.level as number;
  const closed = Math.max(0, ...judgedYears(base).flatMap((y) => missed.filter((id) => byCash.includes(id)).map((id) => {
    const tnw = y.netWorth - y.preliminaryLeft, l = levelOf(id);
    if (id === 'currentRatio') return l * (y.wcLoan + y.creditors + y.due12) - (y.currentAssets + y.cash);
    if (id === 'tolTnw') return (y.unsecured + y.termLoan + y.wcLoan + y.creditors) / l - tnw;
    return (y.termLoan - y.due12 + y.unsecured) / l - tnw;
  })));
  const ownAt = (a: number): ReportInput => ({ ...x, cashAtStart: a }), far = k0 + 2 * Math.ceil(closed) + 1;
  const tOwn = closed > 0 ? reach(run(ownAt(far))) : [];
  if (!missed.some((id) => tOwn.includes(id))) out.ownNone = none('More margin money');
  else {
    const okO = (a: number) => meetsAll(tOwn)(run(ownAt(a)));
    let a = k0, b = far;
    while (b - a > 1) {
      const m = Math.floor((a + b) / 2);
      if (okO(m)) b = m; else a = m;
    }
    if ([1.25, 1.5, 2].some((p) => !okO(k0 + Math.ceil((b - k0) * p)))) out.ownNone = 'No single answer: some larger amounts miss the benchmarks again, because a weak year distorts the ratios.';
    else if (Math.abs(b - (k0 + closed)) > 1) out.ownNone = 'Not calculated: the two independent calculations of the money needed do not agree, so no figure is shown.';
    else out.own = { now: k0, needed: b, ...outcome(missed, run(ownAt(b)) as Run, run(ownAt(b - 1)), tOwn) };
  }

  // The lender's: a longer moratorium, or more instalments, the whole term at most the longest (the moratorium in it).
  // The fewest that meet every level the longest can reach, tried one by one.
  const longest = LEVELS.term.longestMonths, n0 = x.loan.instalments as number, m0 = x.loan.moratoriumMonths as number;
  const perYear = x.loan.frequency === 'quarterly' ? 4 : 12, step = 12 / perYear, room = longest - termMonths(x);
  const longer = (now: number, most: number, set: (v: number) => ReportInput, what: string): Longer | string => {
    if (room <= 0 || most <= now) return `The loan already runs ${termMonths(x)} months: none longer within ${longest}.`;
    const t = reach(run(set(most)));
    if (!missed.some((id) => t.includes(id))) return `${what} within ${longest} months does not meet any missed benchmark.`;
    for (let v = now + 1; v <= most; v++) {
      const u = run(set(v));
      if (meetsAll(t)(u)) return { now, needed: v, ...outcome(missed, u as Run, run(set(v - 1)), t) };
    }
    return `${what} within ${longest} months does not meet any missed benchmark.`;
  };
  const mor = longer(m0, m0 + room, (v) => ({ ...x, loan: { ...x.loan, moratoriumMonths: v } }), 'A longer moratorium');
  if (typeof mor === 'string') out.moratoriumNone = mor; else out.moratorium = mor;
  const ins = longer(n0, n0 + Math.floor(room / step), (v) => ({ ...x, loan: { ...x.loan, instalments: v } }), 'A longer repayment');
  if (typeof ins === 'string') out.instalmentsNone = ins; else out.instalments = { ...ins, perYear };
  return out;
}
