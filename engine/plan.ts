/**
 * The combined plan (D-UX-52, MV3): the levers moved together, the borrower's compromises first and the lender's last,
 * each within its limit, the whole report (engine/report.ts) run again at every trial, so every figure keeps its second
 * computation. The order:
 * - the promoters' money, up to the most they can bring in all (one optional figure; without it none more is assumed):
 *   first a smaller working-capital limit, the least that meets the levels it can reach (the current ratio, mostly), then
 *   a smaller term loan, all the room left unless less finishes the plan;
 * - unsecured loans and fixed costs only as the borrower sets them (`held`): no limit for them is known;
 * - sales: by the drivers, the use of the capacity, no year above the most a plan takes (85%, a placeholder), all of it
 *   unless less finishes; typed, the least that meets what higher sales can reach; with no room left in the capacity,
 *   by hand only, every price raised by the same per cent (D-UX-460): a plan made here leaves such sales as entered;
 * - the lender's: a longer moratorium, then more instalments, the whole term within the longest (180 months), each the
 *   fewest that meet what it can reach without losing a level met;
 * - the collateral last, since it moves only the security cover: the market value that brings it to its level.
 * A step never trades a level already met for another. The repayment may shorten on the board down to where the
 * lowest-year DSCR stops meeting or the cash runs short. Under the report's Make it work (OR11d) the board opens as typed (`typed`): the ways are
 * engine/work.ts's, and the fix beside the miss (D-UX-182) no longer stands in for the plan. Pure, no DOM.
 */
import { between, leastWhole } from './util';
import { collateralNeeded, diagnose, LEVELS, termMonths, type Diagnosis, type Levels, type RatioId } from './ratios';
import { emisOf, withEmis, withHoliday } from './loan';
import { OPERATING } from './operating';
import { projectReport, SHORTEST_EMIS, type Report, type ReportInput } from './report';
import type { Blocked, Needs } from './dscr';

export const LEVER_IDS = ['wc', 'promoters', 'unsecured', 'fixed', 'sales', 'collateral', 'moratorium', 'instalments'] as const;
export type LeverId = (typeof LEVER_IDS)[number];
/** Each lever as a change from the typed figures, 0 being as typed: rupees less working-capital limit (`wc`) or term loan
 * (`promoters`), the promoters bringing them; rupees more unsecured loans, the term loan less by as much; fixed costs lower
 * and sales higher, in tenths of a per cent; rupees more collateral at market value; months more moratorium; more
 * instalments. */
export type Levers = Record<LeverId, number>;
export const AS_TYPED: Levers = { wc: 0, promoters: 0, unsecured: 0, fixed: 0, sales: 0, collateral: 0, moratorium: 0, instalments: 0 };
export const GRID = 1000;
const EPS = 1e-6;
const up = (v: number, places: number) => Math.ceil(v * 10 ** places - EPS) / 10 ** places;

/** The report's inputs with the levers: sales rounded up (to the rupee, or a use to 0.01%) and fixed costs down to the
 * rupee, so the figures a plan writes into the page are the figures it was worked on, and never weaker. */
export function withLevers(x: ReportInput, l: Levers): ReportInput {
  const y: ReportInput = { ...x, loan: { ...x.loan } };
  if (l.promoters || l.unsecured) y.loan.amount = (x.loan.amount as number) - l.promoters - l.unsecured;
  if (l.unsecured) y.unsecured = (x.unsecured ?? 0) + l.unsecured;
  // An assessed limit is held in whole rupees and a cut can carry its paise: a limit repaid in full is nil, never below it.
  if (l.wc) y.wcLimit = Math.max(0, (x.wcLimit as number) - l.wc);
  if (l.fixed) y.fixedCosts = Math.floor((x.fixedCosts as number) * (1 - l.fixed / GRID) + EPS);
  if (l.sales) {
    const f = 1 + l.sales / GRID, most = LEVELS.capacity.mostUsePct;
    if (x.salesBy === 'typed') y.sales = up((x.sales as number) * f, 0);
    // No room left in the use of the capacity: the same rise comes from the price, of every product by the same per cent.
    else if (salesByPrice(x)) { if (x.products) y.products = x.products.map((p) => ({ ...p, price: up((p.price as number) * f, 2) })); else y.price = up((x.price as number) * f, 2); }
    else y.utilisationPct = (x.utilisationPct as number[]).map((p) => (p >= most ? p : Math.min(most, up(p * f, 2))));
  }
  if (l.collateral) y.collateral = (x.collateral ?? 0) + l.collateral;
  // Either move lengthens the total tenure by its own months: a longer moratorium keeps the instalments after it.
  if (l.moratorium || l.instalments) y.loan = withEmis(withHoliday(y, (x.loan.moratoriumMonths as number) + l.moratorium), (emisOf(x.loan) as number) + l.instalments).loan;
  return y;
}

/** The limits the plan keeps to: the promoters' most in all (if given), sales in tenths of a per cent by the drivers
 * (every year at the most use; none when typed), the months the whole term may still grow, and the months an instalment
 * takes; the least term loan the report takes (above PMEGP's margin money); and `fewest`, the instalments lever at its
 * lowest (0 or less): the fewest instalments at which the lowest-year DSCR still meets and the cash lasts, at the plan's
 * other levers. */
export interface Limits { promotersMost?: number; sales?: number; termRoom: number; monthsEach: number; leastLoan: number; fewest: number }
export interface Plan {
  levers: Levers;
  limits: Limits;
  /** The levers the plan takes to their limit. */
  atLimit: LeverId[];
  /** True when every ratio that can be read meets its level with the plan; `still`, those that miss. */
  works: boolean; still: RatioId[];
  report: Report; diagnosis: Diagnosis;
  /** The promoters' money in all, as typed and with the plan, and how much more the plan needs (0 or more). */
  promoters: { now: number; plan: number; more: number };
}
export interface PlanInput {
  /** The most the promoters can bring in all, if the borrower gives it. */
  promotersMost?: number;
  /** Levers the borrower has set: kept as they are, the rest worked around them. */
  held?: Partial<Levers>;
  /** The benchmarks the user changed (BEN1), over the fresh loan's defaults. */
  levels?: Levels;
  /** The levers as typed (and held), none worked: the sliders under Make it work (OR11d), with their limits. */
  typed?: boolean;
}

const isReport = (r: Report | Needs | Blocked): r is Report => !('needs' in r) && !('blocked' in r);
interface Run { x: ReportInput; r: Report; d: Diagnosis; met: Set<RatioId> }
const run = (x: ReportInput, lv?: Levels): Run | undefined => {
  const r = projectReport(x);
  if (!isReport(r)) return undefined;
  const d = diagnose(r, x, 'fresh', lv);
  return { x, r, d, met: new Set(d.checks.filter((c) => c.meets).map((c) => c.id)) };
};
/** The levels missed apart from the security cover, which the collateral meets last; and those met. */
const open = (u: Run) => u.d.misses.filter((id) => id !== 'securityCover');
const kept = (u: Run) => [...u.met].filter((id) => id !== 'securityCover');

/** The use of the capacity in tenths of a per cent more that brings every year below the most to the most. */
export function salesLimit(x: ReportInput): number | undefined {
  if (x.salesBy === 'typed') return undefined;
  const most = LEVELS.capacity.mostUsePct, low = (x.utilisationPct ?? []).filter((p) => p > 0 && p < most);
  return low.length ? Math.ceil((most / Math.min(...low) - 1) * GRID - EPS) : 0;
}

/** Every year of the capacity's use already at the most a plan takes: sales can rise by the price alone, which only the
 * borrower raises, by hand (UX-97.3); a plan worked by itself still takes sales at that limit as they stand. */
export const salesByPrice = (x: ReportInput): boolean => salesLimit(x) === 0;

export function makePlan(x: ReportInput, o: PlanInput = {}): Plan | Needs | Blocked {
  const base = projectReport(x);
  if (!isReport(base)) return base;
  const held = o.held ?? {}, most = o.promotersMost, free = (id: LeverId) => held[id] === undefined;
  const tl = x.loan.amount as number, wc0 = (x.wcLimit as number) ?? 0;
  const leastLoan = base.scheme ? Math.floor(base.scheme.subsidy) + 1 : 1;
  const longest = LEVELS.term.longestMonths, monthsEach = x.loan.frequency === 'quarterly' ? 3 : 1;
  const termRoom = (l: Levers) => Math.max(0, longest - termMonths(withLevers(x, l)));
  // PR-22 (D-POL-88): the plan never raises the first year's sales more than a lender would believe; a lever held by hand may.
  const sales = salesLimit(x), salesMost = Math.min(sales ?? Infinity, OPERATING.salesUpMostPct * 10), start: Levers = { ...AS_TYPED, ...held };
  const memo = new Map<string, Run | undefined>();
  const at = (l: Levers) => {
    const k = LEVER_IDS.map((id) => l[id]).join(',');
    if (!memo.has(k)) memo.set(k, run(withLevers(x, l), o.levels));
    return memo.get(k);
  };

  /** The largest change of `id`, at most `cap`, with the promoters' money in all within their most (none without it). */
  const room = (l: Levers, id: LeverId, cap: number) => {
    if (most === undefined || cap < 1) return 0;
    const within = (v: number) => { const u = at({ ...l, [id]: v }); return !!u && u.r.finance.promoter <= most + EPS; };
    if (!within(0)) return 0;
    if (within(cap)) return cap;
    let a = 0, b = cap;
    for (let m = between(a, b); m !== undefined; m = between(a, b)) if (within(m)) a = m; else b = m;
    return a;
  };

  /** One step: lever `id` from 0 to `limit`, the rest of `l` as it is. "fill" takes all of it unless less finishes;
   * "least" takes the least that meets what the limit reaches, found by halving. `scan` tries each value in turn (the
   * lender's months, where the ratios need not move one way) for the fewest that meet the most levels missed. */
  const step = (l: Levers, id: LeverId, limit: number, mode: 'fill' | 'least', scan = false): Levers => {
    if (limit < 1) return l;
    const now = at(l), set = (v: number) => at({ ...l, [id]: v });
    if (!now || !open(now).length) return l;
    const far = set(limit);
    if (!far) return l;
    const keep = kept(now);
    if (scan) {
      // The fewest that meet the most levels missed, losing none met: a longer term can cost the fixed-asset cover.
      let best = 0, top = 0;
      for (let v = 1; v <= limit; v++) {
        const u = set(v);
        if (!u || keep.some((k) => !u.met.has(k))) continue;
        const n = open(now).filter((m) => u.met.has(m)).length;
        if (n > top) { best = v; top = n; }
      }
      return best ? { ...l, [id]: best } : l;
    }
    if (keep.some((k) => !far.met.has(k))) return l;
    if (mode === 'fill' && open(far).length) return { ...l, [id]: limit };
    const gain = open(now).filter((m) => far.met.has(m));
    if (!gain.length) return l;
    const target = [...keep, ...gain], ok = (v: number) => { const u = set(v); return !!u && target.every((t) => u.met.has(t)); };
    return { ...l, [id]: leastWhole(0, limit, ok) };
  };

  /** The collateral last: the market value that brings the security cover to its level. */
  const withCollateral = (l: Levers): Levers => {
    const u = at(l), need = u ? collateralNeeded(u.r, u.x, 'fresh', o.levels) : undefined, had = (x.collateral ?? 0) + l.collateral;
    return need !== undefined && need > had + EPS && (x.collateral !== undefined || need > 0) ? { ...l, collateral: need - (x.collateral ?? 0) } : l;
  };

  /** The plan in its order; `cap` bounds the term loan's cut when the promoters' most is passed with higher sales. */
  const solve = (cap: number): Levers => {
    let l = { ...start };
    if (free('wc')) l = step(l, 'wc', room(l, 'wc', wc0), 'least');
    if (free('promoters')) l = step(l, 'promoters', Math.min(cap, room(l, 'promoters', tl - leastLoan - l.unsecured)), 'fill');
    if (free('sales')) l = step(l, 'sales', salesMost, sales === undefined ? 'least' : 'fill');
    if (free('moratorium')) l = step(l, 'moratorium', termRoom(l), 'least', true);
    if (free('instalments')) l = step(l, 'instalments', Math.floor(termRoom(l) / monthsEach), 'least', true);
    return free('collateral') ? withCollateral(l) : l;
  };

  // Higher sales need more margin, which the promoters bring: past their most, the term loan's cut gives way by the
  // excess and the steps after it are worked again, until the promoters' money in all is within their most.
  let l = o.typed ? { ...start } : solve(Infinity);
  for (let i = 0; i < 12 && !o.typed && most !== undefined && free('promoters'); i++) {
    const u = at(l), over = u ? u.r.finance.promoter - most : 0;
    if (over <= EPS || l.promoters < 1) break;
    l = solve(Math.max(0, l.promoters - Math.ceil(over - EPS)));
  }
  // A change the plan's levels do not need goes back to as typed, the last first (OR2: sales raised 41.7% met nothing).
  if (!o.typed) for (const id of [...LEVER_IDS].reverse()) {
    const u = at(l), v = l[id] && free(id) ? at({ ...l, [id]: 0 }) : undefined;
    if (u && v && [...u.met].every((m) => v.met.has(m))) l = { ...l, [id]: 0 };
  }
  const u = at(l);
  // Levers set by hand can leave no report to read (no term loan left): the engine's own reason, never a plan.
  if (!u) return projectReport(withLevers(x, l)) as Needs | Blocked;
  // The fewest instalments the board may take: the lowest-year DSCR meets there (it falls as the instalments rise), and
  // the cash lasts in every year, the part first year included, unless it is short at the plan's own repayment too: a
  // part first year's DSCR is shown and sets no limit (D-POL-58), its cash still does.
  const n0 = emisOf(x.loan) as number, shortNow = !!u.r.cashShort;
  const dscr = (v: number) => { const w = at({ ...l, instalments: v }); return !!w?.met.has('dscrLowest') && (shortNow || !w.r.cashShort); };
  let fewest = Math.min(0, l.instalments);
  if (free('instalments') && dscr(l.instalments)) {
    // PR-02: never under a year of instalments, the shortest repayment the report takes.
    let a = Math.min(l.instalments, Math.ceil(SHORTEST_EMIS / monthsEach) - n0), b = l.instalments;
    if (dscr(a)) b = a;
    else for (let m = between(a, b); m !== undefined; m = between(a, b)) if (dscr(m)) b = m; else a = m;
    fewest = Math.min(fewest, b);
  }
  const atLimit = LEVER_IDS.filter((id) => l[id] > 0 && (
    id === 'promoters' || id === 'wc' ? most !== undefined && u.r.finance.promoter >= most - 1 :
    id === 'sales' ? sales !== undefined && sales > 0 && l.sales >= sales :
    id === 'moratorium' || id === 'instalments' ? termRoom(l) < monthsEach : false));
  return {
    levers: l, limits: { ...(most !== undefined ? { promotersMost: most } : {}), ...(sales !== undefined ? { sales } : {}), termRoom: termRoom(AS_TYPED), monthsEach, leastLoan, fewest },
    atLimit, works: !u.d.misses.length, still: u.d.misses, report: u.r, diagnosis: u.d,
    promoters: { now: base.finance.promoter, plan: u.r.finance.promoter, more: Math.max(0, u.r.finance.promoter - base.finance.promoter) },
  };
}
