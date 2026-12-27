/**
 * A lender's levels and "Make it viable" on the CMA (D-UX-52, MV4, D-UX-56), in words for the page: each ratio as a bar
 * against the level of a fresh or enhanced limit or a renewal, as the borrower says (D-UX-51); each lever alone (the
 * board); the levers together (the plan, as sliders); and "Use this plan", which writes the plan's figures into the
 * estimate's and the projection's columns, with an undo. Every figure comes from engine/cma-plan.ts; none of this goes into
 * the downloads.
 */
import { verdictWords } from '../verdict';
import { type CmaInput, type Figures } from '../../../engine/cma';
import {
  cmaCollateralNeeded, cmaDiagnose, cmaViable, withCmaLevers,
  type CmaLeverId, type CmaLevers, type CmaOutcome, type CmaViability,
} from '../../../engine/cma-plan';
import { LEVELS, type Case, type Levels, type RatioCheck, type RatioId } from '../../../engine/ratios';
import { cmaBars, cmaLevels, cmaMisses, seatRun, type CmaBar, type CmaRun } from '../../../engine/cma-officer';
import { inr } from '../../../engine/util';
import {
  RATIO_SHORT, benchmarkFields, benchmarksNote, fieldOf, inSentence, labelOf, listed, levelsOf as benchLevels, rowOf, upRupees, type BenchmarkField, type CheckRow, type ViableLine, type ViableView,
} from '../board-model';
import { HEADS, cmaBench, columnsOf, inputOf, type CmaState } from './model';
import { inLakhs } from '../desk/inputs';
import { rupees as rs } from '../money';

export const CASE_CHOICES = [
  { value: 'fresh' as const, label: 'A fresh or enhanced limit', hint: 'A new limit, or an increase in the existing one.' },
  { value: 'renewal' as const, label: 'A renewal', hint: 'The existing limit, unchanged.' },
];
export const COLLATERAL_HINT = `Property or deposits offered as security. Its realisable sale value, ${LEVELS.collateral.rsvPct}% of it, counts in the security cover.`;

const pct = (t: number) => `${(Math.abs(t) / 10).toFixed(1)}%`;
const fyOf = (s: CmaState) => { const c = columnsOf(s.startYear); return { e: c[3].fy, p: c[4].fy }; };
const fig = (x: CmaInput, id: 'est' | 'proj') => x.figures[id] as Figures;
const FOOT = (c: string, lv: Levels) => `${Object.keys(lv).length ? 'The benchmark ratios: yours where you changed them, else the defaults' : 'The default benchmark ratios'}: ${c === 'renewal' ? 'a renewal’s' : 'a fresh or enhanced limit’s'}, said to follow RBI and not yet checked against an RBI publication; each bank sets its own. They are read on the estimate and the projection, each ratio in its worse year. Each change is worked by the engine on these figures; change them only to what the business can really reach.`;
const caseOf = (s: CmaState) => (s.loanCase || undefined) as 'fresh' | 'renewal' | undefined;
/** The rows for the bars: the security cover reads once on the business's own assets when they reach the level alone
 * (D-UX-93, as the report); short of it, it waits, in Expert under the limit, for the collateral (0 if none). */
const rowsOf = (ks: RatioCheck[], s: CmaState, over: string) => {
  return ks.map((k): CheckRow => {
    const r = rowOf(k, over);
    if (k.own) return { ...r, worst: r.worst.replace('project’s', 'business’s') };
    return r.verdict === 'wait' && k.id === 'securityCover' ? { ...r, worst: 'Needs the collateral value, 0 if none: enter it in the Expert view, under the limit' } : r;
  });
};

/** The CMA against its benchmarks, once its figures are in. */
export interface LevelsView {
  checks: CheckRow[]; misses?: string; missCount: number; collateralNote?: string; foot: string;
  /** FLOW1: the checks that apply in this case, and of them the ones not read yet. A ratio with nothing to read (no term
   * loan falls due, so no DSCR or FACR) shows its reason and is not counted, never "not read yet". */
  counted: number; waiting: number;
  /** Every benchmark the arrangement itself must clear is met; the security cover, which only collateral moves, is said beside. */
  stands: boolean;
  /** Which benchmarks are the user's, and a looser one's warning (BEN1). */
  benchmarks?: string;
}
/** A check in rupees beside the ratios (DESK-CMA): the limit within the MPBF, the closing cash, the long-term funds. */
const rupeeRow = (b: CmaBar): CheckRow => {
  const money = (n: number) => (n < 0 ? `−${inLakhs(-n)}` : inLakhs(n));
  return { id: b.id, label: b.label, level: b.id === 'mpbf' ? `${money(b.level)} or less` : 'Nil or more', worst: `${money(b.value ?? 0)}${b.fy ? ` in ${b.fy}` : ''}`,
    verdict: b.meets === undefined ? 'wait' : b.meets ? 'meets' : 'misses', value: money(b.value ?? 0), bar: 0, at: b.at, ...(b.short ? { short: `Short by ${rs(Math.ceil(b.short))}${b.fy ? ` in ${b.fy}` : ''}.` } : {}) };
};
/** The benchmark a check stands in for: the officer's own, where the CMA has one. */
const ownDefault = (id: string, k: RatioCheck, c: Case) => (id === 'currentRatio' ? (cmaLevels(c).currentRatio as number) : k.byDefault);
/** Every check on one run of the CMA, in the officer's order: the limit, the cash and the long-term funds, then each ratio. */
export function checksOf(run: CmaRun, s: CmaState): { rows: CheckRow[]; ratios: RatioCheck[]; stands: boolean } {
  const { c, typed, levels } = cmaBench(s, run.input), bars = cmaBars(run, c, levels), { e, p } = fyOf(s);
  const ratios = cmaDiagnose(run.r, run.input, c, levels).checks.map(({ byDefault, ...k }): RatioCheck => {
    const d = typed[k.id] === undefined ? undefined : ownDefault(k.id, { ...k, ...(byDefault !== undefined ? { byDefault } : {}) }, c);
    return { ...k, ...(d !== undefined && Math.abs(d - k.level) > 1e-9 ? { byDefault: d } : {}) };
  });
  const is = bars.find((b) => b.id === 'iscr') as CmaBar, standard = cmaLevels(c).iscr as number;
  const iscr = { id: 'iscr' as RatioId, label: is.label, at: is.at, level: is.level, ...(is.value !== undefined ? { worst: is.value, meets: is.meets } : { na: is.na }), ...(is.fy ? { fy: is.fy } : {}),
    ...(is.short ? { short: { amount: is.short, of: 'cash' } } : {}), ...(typed.iscr !== undefined && typed.iscr !== standard ? { byDefault: standard } : {}) } as RatioCheck;
  const all = [...ratios]; all.splice(all.findIndex((k) => k.id === 'interestCover'), 0, iscr);
  return { rows: [...bars.filter((b) => b.unit === 'rupees').map(rupeeRow), ...rowsOf(all, s, `over ${e} and ${p}`)], ratios: all, stands: !cmaMisses(bars).length };
}
export function levelsOf(s: CmaState): LevelsView | undefined {
  const run = seatRun(inputOf(s));
  return run && readingOf(run, s);
}
/** The same reading of any arrangement of the case: the sliders, a pinned version. */
export function readingOf(run: CmaRun, s: CmaState): LevelsView {
  const { c, levels, typed } = cmaBench(s, run.input), { rows, ratios, stands } = checksOf(run, s), sc = ratios.find((k) => k.id === 'securityCover') as RatioCheck;
  const need = sc.meets ? undefined : cmaCollateralNeeded(run.r, run.input, c, levels), own = benchmarksNote(ratios);
  const applies = rows.filter((k) => !(k.verdict === 'wait' && ratios.some((q) => q.id === k.id && q.na))), waiting = applies.filter((k) => k.verdict === 'wait').length;
  const missed = applies.filter((k) => k.verdict === 'misses');
  return {
    checks: rows, foot: FOOT(c, typed), missCount: missed.length, counted: applies.length, waiting, stands, ...(own ? { benchmarks: own } : {}),
    ...(missed.length ? { misses: `${verdictWords('benchmark', applies.length, missed.length, waiting)}: ${listed(missed.map((k) => inSentence(RATIO_SHORT[k.id] ?? k.label)))}.` } : {}),
    ...(need === undefined || need === 0 ? {} : {
      collateralNote: `Security cover: collateral with a market value of ${rs(need)} or more brings it to ${sc.level.toFixed(2)}.`,
    }),
  };
}
/** The CMA's benchmarks to change: the shared ratios', the current ratio and the ISCR at the officer's own levels. */
export function benchmarksOf(s: CmaState, at?: CmaInput): BenchmarkField[] {
  const { c } = cmaBench(s, at), std = cmaLevels(c), t = s.benchmarks ?? {}, out = benchmarkFields(c, t).map((f) => (f.id === 'currentRatio' ? fieldOf('currentRatio', f.label, 'least', std.currentRatio as number, t) : f));
  out.splice(out.findIndex((f) => f.id === 'interestCover'), 0, fieldOf('iscr', 'ISCR', 'least', std.iscr as number, t));
  return out;
}

/** What each of the CMA's older levers is called: the home's story reads them (home/story.ts). */
const HEAD: Record<CmaLeverId, string> = {
  quasi: 'The promoters’ loans kept in the business', capital: 'Capital brought in', sales: 'Higher sales in the projection',
  months: 'A longer tenure', collateral: 'More collateral',
};

// ---- Each lever alone: the board ----

const chips = (o: CmaOutcome) => ({ fixes: o.fixes.map(labelOf), still: o.still.map(labelOf) });
const none = { fixes: [], still: [] };
/** The months more, with the years they make when they are whole years (D-POL-24): "+36 months (3 years)". */
const monthsMore = (n: number) => `+${n} month${n === 1 ? '' : 's'}${n % 12 ? '' : ` (${n / 12} year${n === 12 ? '' : 's'})`}`;
/** The fewest months that work, beside the whole years the lever was taken to (D-POL-24). */
const fewestLine = (n: number, due: string) => `Minimum needed: ${n} months more, ${due} due within 12 months. Banks set the tenure in whole years.`;


export function cmaViableOf(s: CmaState): ViableView | undefined {
  const c = caseOf(s), x = inputOf(s);
  if (!c) return undefined;
  const lv = benchLevels(s.benchmarks), v = cmaViable(x, c, lv);
  if ('needs' in v || 'blocked' in v) return undefined;
  const lines: ViableLine[] = [], { e } = fyOf(s), sl = v.sales;
  if (v.meets) {
    if (sl) lines.push({ by: 'borrower', id: 'sales', head: 'Sales can fall', ...none, ...(sl.tenths < 0 ? {
      move: pct(sl.tenths), bars: { now: sl.now, to: sl.needed, nowText: rs(sl.now), toText: `₹${upRupees(sl.needed)}` },
      text: `Sales in ${sl.fy} can fall ${pct(sl.tenths)}: ${rs(sl.now)} → ₹${upRupees(sl.needed)}, and every ratio still meets its benchmark.`,
    } : { text: 'Any fall in sales makes a ratio miss its benchmark.' }) });
  } else {
    lines.push(...boardLines(v, e));
  }
  return {
    meets: v.meets, title: v.meets ? 'Headroom: every ratio meets the benchmarks' : 'The levers: any one of these alone', lines, foot: FOOT(c, lv),
  };
}

function boardLines(v: CmaViability, e: string): ViableLine[] {
  const out: ViableLine[] = [], push = (l: Omit<ViableLine, 'by'>, by: ViableLine['by'] = 'borrower') => out.push({ ...l, by });
  if (v.quasi) push({ id: 'quasi', head: HEAD.quasi, move: 'Count them', ...chips(v.quasi),
    text: `The promoters’ loans of ${rs(v.quasi.loans)} kept in the business till the bank is repaid, counted as the owners’ funds.` });
  else if (v.quasiNone) push({ id: 'quasi', head: HEAD.quasi, text: v.quasiNone, ...none });
  if (v.capital) push({ id: 'capital', head: HEAD.capital, move: `+${rs(v.capital.needed)}`, ...chips(v.capital),
    text: `The promoters bring ${rs(v.capital.needed)} more as capital by the end of ${e}, and the bank’s working-capital borrowing falls by the same amount.` });
  else if (v.capitalNone) push({ id: 'capital', head: HEAD.capital, text: v.capitalNone, ...none });
  const sl = v.sales;
  if (sl) push({ id: 'sales', head: HEAD.sales, move: `+${pct(sl.tenths)}`, ...chips(sl),
    bars: { now: sl.now, to: sl.needed, nowText: rs(sl.now), toText: rs(sl.needed) },
    text: `Sales ${pct(sl.tenths)} higher in ${sl.fy}: ${rs(sl.now)} → ${rs(sl.needed)}, with direct costs in proportion and stock, debtors and creditors at the same days.` });
  else if (v.salesNone) push({ id: 'sales', head: HEAD.sales, text: v.salesNone, ...none });
  const cl = v.collateral;
  if (cl && cl.now !== undefined && cl.needed > cl.now) push({ id: 'collateral', head: HEAD.collateral, move: `+${rs(cl.needed - cl.now)}`,
    bars: { now: cl.now, to: cl.needed, nowText: rs(cl.now), toText: rs(cl.needed) },
    text: `Collateral’s market value: ${rs(cl.now)} → ${rs(cl.needed)}, for the security cover.`,
    fixes: [labelOf('securityCover')], still: v.diagnosis.misses.filter((id) => id !== 'securityCover').map(labelOf) });
  const m = v.months;
  if (m) push({ id: 'months', head: HEAD.months, move: monthsMore(m.needed), ...chips(m), ...(m.least ? { note: fewestLine(m.least.needed, rs(m.least.due)) } : {}),
    bars: { now: m.dueNow, to: m.due, nowText: rs(m.dueNow), toText: rs(m.due) },
    text: `Remaining repayments on every term loan spread over ${m.needed} more months. Due within 12 months of ${e}’s end: ${rs(m.dueNow)} → ${rs(m.due)}. Remaining tenure stays within ${LEVELS.term.longestMonths} months.` }, 'lender');
  else if (v.monthsNone) push({ id: 'months', head: HEAD.months, text: v.monthsNone, ...none }, 'lender');
  return out;
}


// ---- "Use this plan": the plan's figures written into the columns, and an undo ----

/** A field the plan writes: a cell of the estimate's or the projection's column, the promoters' loans, or the collateral. */
export interface CmaChange { key: string; field: string; label: string; was: string; now: string }
const QUASI = 'Counted as quasi-equity';
const get = (s: CmaState, k: string) => {
  if (k === 'quasi') return s.quasi ? QUASI : 'As loans';
  if (k === 'collateral') return s.collateral;
  if (k === 'case') return s.loanCase;
  const [id, h] = k.split('.') as ['est' | 'proj', keyof Figures];
  return s.figures[id][h];
};
const put = (s: CmaState, k: string, t: string): CmaState => {
  if (k === 'quasi') return { ...s, quasi: t === QUASI };
  if (k === 'collateral') return { ...s, collateral: t };
  if (k === 'case') return { ...s, loanCase: t as CmaState['loanCase'] };
  const [id, h] = k.split('.') as ['est' | 'proj', keyof Figures];
  return { ...s, figures: { ...s.figures, [id]: { ...s.figures[id], [h]: t } } };
};

/** The figures of `y` written over the case's own: each cell that moved, the promoters' loans and the collateral. */
export function writeCma(s: CmaState, y: CmaInput, also: { quasi?: boolean; collateral?: boolean } = {}): { s: CmaState; changes: CmaChange[] } {
  const x = inputOf(s), { e, p } = fyOf(s), text = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2), changes: CmaChange[] = [];
  for (const [id, fy] of [['est', e], ['proj', p]] as const) {
    for (const h of HEADS) {
      const a = fig(x, id)[h.id], b = fig(y, id)[h.id];
      if (Math.abs(a - b) > 1e-9) changes.push({ key: `${id}.${h.id}`, field: `fld-cma-${id}-${h.id}`, label: `${h.label}, ${fy}`, was: s.figures[id][h.id], now: text(b) });
    }
  }
  if (also.quasi !== undefined && also.quasi !== s.quasi) changes.push({ key: 'quasi', field: 'fld-cma-quasi', label: 'Promoters’ loans', was: get(s, 'quasi'), now: also.quasi ? QUASI : 'As loans' });
  if (also.collateral) changes.push({ key: 'collateral', field: 'fld-cma-collateral', label: 'Collateral', was: s.collateral, now: text(y.collateral ?? 0) });
  // An increase cut back to the limit held stays read as the increase it was asked as: its benchmarks never ease (UX-98.4).
  if (!s.loanCase && cmaBench(s).c === 'fresh' && y.existingLimit && (fig(y, 'proj').bankWc ?? 0) <= y.existingLimit + 1) changes.push({ key: 'case', field: 'fld-cma-case', label: 'Limit applied for', was: '', now: 'fresh' });
  return { s: changes.reduce((t, c) => put(t, c.key, c.now), s), changes };
}
export type { CmaLevers };
export const applyCmaPlan = (s: CmaState, l: CmaLevers) => writeCma(s, withCmaLevers(inputOf(s), l), { ...(l.quasi ? { quasi: true } : {}), ...(l.collateral ? { collateral: true } : {}) });
/** Undo: each field the plan wrote back as it was, unless it has been changed since. */
export const undoCmaPlan = (s: CmaState, changes: CmaChange[]) => changes.reduce((t, c) => (get(t, c.key) === c.now ? put(t, c.key, c.was) : t), s);
