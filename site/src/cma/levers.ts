/**
 * A lender's levels and "Make it viable" on the CMA (D-UX-52, MV4, D-UX-56), in words for the page: each ratio as a bar
 * against the level of a fresh or enhanced limit or a renewal, as the borrower says (D-UX-51); each lever alone (the
 * board); the levers together (the plan, as sliders); and "Use this plan", which writes the plan's figures into the
 * estimate's and the projection's columns, with an undo. Every figure comes from engine/cma-plan.ts; none of this goes into
 * the downloads.
 */
import { verdictWords } from '../verdict';
import { cma, type CmaInput, type Figures } from '../../../engine/cma';
import {
  CMA_AS_TYPED, CMA_LEVER_IDS, cmaCollateralNeeded, cmaInterestHeld, cmaDiagnose, cmaViable, makeCmaPlan, withCmaLevers,
  type CmaLeverId, type CmaLevers, type CmaOutcome, type CmaViability,
} from '../../../engine/cma-plan';
import { LEVELS, type Levels, type RatioCheck } from '../../../engine/ratios';
import { inr } from '../../../engine/util';
import {
  benchmarksNote, inSentence, labelOf, lakhFig, listed, levelsOf as benchLevels, ratiosWord, rowOf, upRupees, type BoardMove, type CheckRow, type ViableLine, type ViableView,
} from '../board-model';
import { HEADS, amountOf, columnsOf, inputOf, type CmaState } from './model';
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
const rowsOf = (ks: RatioCheck[], s: CmaState) => {
  const { e, p } = fyOf(s);
  return ks.map((k): CheckRow => {
    const r = rowOf(k, `over ${e} and ${p}`);
    if (k.own) return { ...r, worst: r.worst.replace('project’s', 'business’s') };
    return r.verdict === 'wait' && k.id === 'securityCover' ? { ...r, worst: 'Needs the collateral value, 0 if none: enter it in the Expert view, under the limit' } : r;
  });
};

/** The bars, or what they wait on: the CMA's figures, then whether the limit is fresh or a renewal. */
export interface LevelsView {
  ask?: string; checks?: CheckRow[]; misses?: string; missCount?: number; collateralNote?: string; foot?: string;
  /** FLOW1: the checks that apply in this case, and of them the ones not read yet. A ratio with nothing to read (no term
   * loan falls due, so no DSCR or FACR) shows its reason and is not counted, never "not read yet". */
  counted?: number; waiting?: number;
  /** Which benchmarks are the user's, and a looser one's warning (BEN1). */
  benchmarks?: string;
}
export function levelsOf(s: CmaState): LevelsView | undefined {
  const x = inputOf(s), r = cma(x), c = caseOf(s);
  if ('needs' in r || 'blocked' in r) return undefined;
  if (!c) return { ask: 'Needed to read it against the default benchmark ratios: whether the limit is fresh or enhanced, or a renewal (above).' };
  const lv = benchLevels(s.benchmarks), d = cmaDiagnose(r, x, c, lv), sc = d.checks.find((k) => k.id === 'securityCover') as RatioCheck;
  const need = sc.meets ? undefined : cmaCollateralNeeded(r, x, c, lv), own = benchmarksNote(d.checks);
  const applies = d.checks.filter((k) => !(k.na && k.meets === undefined)), waiting = applies.filter((k) => k.meets === undefined).length;
  return {
    checks: rowsOf(d.checks, s), foot: FOOT(c, lv), missCount: d.misses.length, counted: applies.length, waiting, ...(own ? { benchmarks: own } : {}),
    ...(d.misses.length ? { misses: `${verdictWords('benchmark', applies.length, d.misses.length, waiting)}: ${listed(d.misses.map(labelOf))}.` } : {}),
    ...(need === undefined || need === 0 ? {} : {
      collateralNote: `Security cover: collateral with a market value of ${rs(need)} or more brings it to ${sc.level.toFixed(2)}.`,
    }),
  };
}

// ---- Each lever alone: the board ----

const chips = (o: CmaOutcome) => ({ fixes: o.fixes.map(labelOf), still: o.still.map(labelOf) });
const none = { fixes: [], still: [] };
/** The months more, with the years they make when they are whole years (D-POL-24): "+36 months (3 years)". */
const monthsMore = (n: number) => `+${n} month${n === 1 ? '' : 's'}${n % 12 ? '' : ` (${n / 12} year${n === 12 ? '' : 's'})`}`;
/** The fewest months that work, beside the whole years the lever was taken to (D-POL-24). */
const fewestLine = (n: number, due: string) => `Minimum needed: ${n} months more, ${due} due within 12 months. Banks set the tenure in whole years.`;

/** What the plan does with interest (CONV3b, D-POL-73): it moves with what is borrowed, at each year’s own rate, unless
 * no year of the books gives that rate. */
function interestLine(x: CmaInput): string {
  const held = cmaInterestHeld(x), name = { wc: 'the bank borrowing’s', tl: 'the term loans’' } as const;
  if (!held.length) return 'interest varying with the borrowing, at each year’s rate in your books';
  const kept = held.map((k) => name[k]).join(' and ');
  return held.length === 2 ? 'interest as entered, since no year of your books gives its rate'
    : `interest varying with the borrowing at each year’s rate in your books, ${kept} interest as entered, since no year gives its rate`;
}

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

// ---- The levers together: the plan, as sliders ----

const HEAD: Record<CmaLeverId, string> = {
  quasi: 'The promoters’ loans kept in the business', capital: 'Capital brought in', sales: 'Higher sales in the projection',
  months: 'A longer tenure', collateral: 'More collateral',
};
export interface CmaCard { id: CmaLeverId; by: 'borrower' | 'lender'; head: string; toggle?: boolean }
export interface CmaPlanView {
  x: CmaInput; c: 'fresh' | 'renewal'; lv: Levels; levers: CmaLevers; cards: CmaCard[]; limits: string; atLimit?: string;
  most?: number; room: number; alone: Partial<Record<CmaLeverId, number>>; fy: { e: string; p: string };
  /** The plan's months taken to whole years (D-POL-24): the fewest that meet the same, and the line said of them. */
  least?: { months: number; line: string };
}

/** The engine's plan, with the levers in `held` kept as the borrower set them; none until the case is said. */
export function cmaPlanOf(s: CmaState, held: Partial<CmaLevers> = {}): CmaPlanView | undefined {
  const c = caseOf(s), x = inputOf(s), m = amountOf(s.promotersMost);
  if (!c) return undefined;
  const most = m !== undefined && Number.isFinite(m) && m >= 0 ? m : undefined;
  const lv = benchLevels(s.benchmarks), q = makeCmaPlan(x, c, { ...(most !== undefined ? { promotersMost: most } : {}), held, levels: lv });
  if ('needs' in q || 'blocked' in q) return undefined;
  const E = fig(x, 'est'), P = fig(x, 'proj'), v = cmaViable(x, c, lv), room = q.limits.monthsRoom;
  const alone = 'diagnosis' in v ? { capital: v.capital?.needed, collateral: v.collateral?.needed } : {};
  const show: Record<CmaLeverId, boolean> = {
    quasi: !x.quasiEquity && (E.promoterLoans > 0 || P.promoterLoans > 0), capital: true, sales: P.sales > 0, months: room >= 1,
    collateral: x.collateral !== undefined || q.levers.collateral > 0,
  };
  return {
    x, c, lv, levers: q.levers, room, alone, fy: fyOf(s), ...(most !== undefined ? { most } : {}),
    ...(q.least ? { least: { months: q.least.months, line: fewestLine(q.least.months, rs(fig(withCmaLevers(x, { ...q.levers, months: q.least.months }), 'est').tlDue12)) } } : {}),
    cards: CMA_LEVER_IDS.filter((id) => show[id]).map((id) => ({ id, by: id === 'months' ? 'lender' : 'borrower', head: HEAD[id], ...(id === 'quasi' ? { toggle: true } : {}) })),
    limits: `The limits kept: ${most !== undefined ? `the promoters bring at most ${rs(most)} of capital` : 'no more capital from the promoters, since their maximum is not entered'}; every term loan within ${LEVELS.term.longestMonths} months; ${interestLine(x)}; sales with no limit known, so a lender will test them against the market.`,
    ...(q.atLimit.length ? { atLimit: `At the limit: ${listed(q.atLimit.map((id) => (id === 'capital' ? 'the promoters’ capital' : 'the tenure')))}.` } : {}),
  };
}

/** The board at the sliders (one run of the CMA): the bars, the verdict, the plan in steps. */
export interface CmaBoard {
  checks?: CheckRow[]; works: boolean; verdict: string; still: string[]; line: string; steps: string[];
  promoters?: string; over?: boolean; moves: Record<CmaLeverId, BoardMove>;
}

export function cmaBoardOf(q: CmaPlanView, l: CmaLevers, s: CmaState): CmaBoard {
  const x = q.x, y = withCmaLevers(x, l), { e, p } = q.fy, had = x.collateral ?? 0;
  const E = fig(x, 'est'), P = fig(x, 'proj'), E2 = fig(y, 'est'), P2 = fig(y, 'proj');
  // `fig`: the figure each slider sets, short, over its upright slider on the desk (UX-43c, REV43d), money in lakh.
  const moves: Record<CmaLeverId, BoardMove> = {
    quasi: { move: l.quasi ? 'Counted' : 'As entered', to: `${rs(P.promoterLoans)} in ${p}, ${l.quasi ? 'counted as the owners’ funds' : 'counted as loans'}`, max: 1,
      fig: { n: l.quasi ? 'Yes' : 'No', unit: 'own funds' } },
    capital: { move: `+${rs(l.capital)}`, to: `Capital in ${e}: ${rs(E.capital)} → ${rs(E2.capital)}`, max: q.most ?? Math.max(1000000, 2 * (q.alone.capital ?? 0)), fig: lakhFig(E2.capital) },
    sales: { move: `+${pct(l.sales)}`, to: `Sales in ${p}: ${rs(P.sales)} → ${rs(P2.sales)}`, max: 1000, fig: lakhFig(P2.sales) },
    months: { move: monthsMore(l.months), to: `Due within 12 months of ${e}’s end: ${rs(E.tlDue12)} → ${rs(E2.tlDue12)}`, max: q.room,
      fig: { n: l.months ? `+${l.months}` : '0', unit: l.months === 1 ? 'month' : 'months' } },
    collateral: { move: `+${rs(l.collateral)}`, to: `A market value of ${rs(had + l.collateral)}`, max: Math.max(1000000, 2 * (q.alone.collateral ?? 0), had), fig: lakhFig(had + l.collateral) },
  };
  for (const id of CMA_LEVER_IDS) moves[id] = { ...moves[id], max: Math.max(0, moves[id].max, l[id]), ...(l[id] ? {} : { move: 'As entered' }) };
  const step: Record<CmaLeverId, () => string> = {
    quasi: () => `The promoters’ loans (${rs(P.promoterLoans)} in ${p}) kept in the business till the bank is repaid, counted as the owners’ funds.`,
    capital: () => `Capital of ${rs(l.capital)} more brought in by the end of ${e}, and the bank’s working-capital borrowing falls by the same amount.`,
    sales: () => `Sales in ${p}, ${pct(l.sales)} higher: ${rs(P.sales)} → ${rs(P2.sales)}, with direct costs in proportion and stock, debtors and creditors at the same days.`,
    months: () => `Remaining repayments on every term loan spread over ${l.months} more months, at the bank’s discretion. Due within 12 months of ${e}’s end: ${rs(E.tlDue12)} → ${rs(E2.tlDue12)}.`,
    collateral: () => `Collateral’s market value: ${had ? rs(had) : 'none'} → ${rs(had + l.collateral)}.`,
  };
  const steps = CMA_LEVER_IDS.filter((id) => l[id]).map((id) => step[id]()), r = cma(y);
  if ('needs' in r || 'blocked' in r) {
    const why = 'blocked' in r ? r.blocked : `No figures with these changes: ${r.needs.join('; ')}.`;
    return { works: false, verdict: why, still: [], line: 'No figures', steps, moves };
  }
  const d = cmaDiagnose(r, y, q.c, q.lv), checks = rowsOf(d.checks, s), miss = checks.filter((k) => k.verdict === 'misses');
  const over = q.most !== undefined && l.capital > q.most + 1e-6;
  return {
    checks, works: !miss.length, steps, moves, over,
    still: miss.map((k) => `${k.label}: ${k.worst}, benchmark ${k.level}.${k.short ? ` ${k.short}` : ''}`),
    verdict: miss.length ? `With these changes it still misses ${miss.length === 1 ? 'one' : miss.length} of the ${ratiosWord(q.lv)}.`
      : `With these changes it meets every ${ratiosWord(q.lv).replace('ratios', 'ratio')}${checks.some((k) => k.verdict === 'wait') ? ' that can be read' : ''}.`,
    line: miss.length ? `Misses ${miss.length}: ${listed(miss.map((k) => inSentence(k.label)))}` : 'Meets every benchmark',
    ...(l.capital ? { promoters: `The promoters bring more as capital: ${rs(l.capital)}${q.most === undefined ? '' : over
      ? `, ${rs(Math.round(l.capital) - Math.round(q.most))} over their limit of ${rs(q.most)}` : `, within their limit of ${rs(q.most)}`}.` } : {}),
  };
}
export const sameCmaLevers = (a: CmaLevers, b: CmaLevers) => CMA_LEVER_IDS.every((id) => a[id] === b[id]);
export { CMA_AS_TYPED, type CmaLeverId, type CmaLevers };

// ---- "Use this plan": the plan's figures written into the columns, and an undo ----

/** A field the plan writes: a cell of the estimate's or the projection's column, the promoters' loans, or the collateral. */
export interface CmaChange { key: string; field: string; label: string; was: string; now: string }
const get = (s: CmaState, k: string) => {
  if (k === 'quasi') return s.quasi ? 'Counted as the owners’ funds' : 'As loans';
  if (k === 'collateral') return s.collateral;
  const [id, h] = k.split('.') as ['est' | 'proj', keyof Figures];
  return s.figures[id][h];
};
const put = (s: CmaState, k: string, t: string): CmaState => {
  if (k === 'quasi') return { ...s, quasi: t === 'Counted as the owners’ funds' };
  if (k === 'collateral') return { ...s, collateral: t };
  const [id, h] = k.split('.') as ['est' | 'proj', keyof Figures];
  return { ...s, figures: { ...s.figures, [id]: { ...s.figures[id], [h]: t } } };
};

export function applyCmaPlan(s: CmaState, l: CmaLevers): { s: CmaState; changes: CmaChange[] } {
  const x = inputOf(s), y = withCmaLevers(x, l), { e, p } = fyOf(s), text = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);
  const changes: CmaChange[] = [];
  for (const [id, fy] of [['est', e], ['proj', p]] as const) {
    for (const h of HEADS) {
      const a = fig(x, id)[h.id], b = fig(y, id)[h.id];
      if (Math.abs(a - b) > 1e-9) changes.push({ key: `${id}.${h.id}`, field: `fld-cma-${id}-${h.id}`, label: `${h.label}, ${fy}`, was: s.figures[id][h.id], now: text(b) });
    }
  }
  if (l.quasi && !s.quasi) changes.push({ key: 'quasi', field: 'fld-cma-quasi', label: 'Promoters’ loans', was: get(s, 'quasi'), now: 'Counted as the owners’ funds' });
  if (l.collateral) changes.push({ key: 'collateral', field: 'fld-cma-collateral', label: 'Collateral', was: s.collateral, now: text(y.collateral ?? 0) });
  return { s: changes.reduce((t, c) => put(t, c.key, c.now), s), changes };
}
/** Undo: each field the plan wrote back as it was, unless it has been changed since. */
export const undoCmaPlan = (s: CmaState, changes: CmaChange[]) => changes.reduce((t, c) => (get(t, c.key) === c.now ? put(t, c.key, c.was) : t), s);
