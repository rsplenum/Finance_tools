/**
 * The projections' desk (REV43e, Rahul's UX-43d.2: "the sliders and ratios" as on the project report): the six changes
 * the check offers (engine/projections-fix.ts), each an upright slider from the figures as they stand, and the score
 * under them, every ratio in its worst year ahead. Each slider's range and its steps are the engine's (`leverRange`); one
 * run of the whole projection at the sliders gives the score (rule 12). Nothing changes until "Use these changes".
 */
import { project, type ProjInput, type Projection } from '../../../engine/projections';
import { LEVER_ORDER, leverRange, projDiagnose, type LeverId } from '../../../engine/projections-fix';
import { inSentence, lakhFig, listed, rowOf, type BoardMove, type CheckRow } from '../board-model';
import { rupees as rs } from '../money';
import { LEVER_WORDS, inputOf, leverText, valueText, type ProjState } from './model';

export type ProjLevers = Partial<Record<LeverId, number>>;
type Range = NonNullable<ReturnType<typeof leverRange>>;
export interface ProjDesk { x: ProjInput; p: Projection; ranges: Partial<Record<LeverId, Range>>; ids: LeverId[] }
export interface ProjBoard {
  checks?: CheckRow[]; works: boolean; line: string; steps: string[]; limit?: string; moves: Partial<Record<LeverId, BoardMove>>;
}

const isProj = (p: unknown): p is Projection => !!p && typeof p === 'object' && 'years' in p;

/** The levers that apply to this case, each with its range; undefined until the projection can be worked out. */
export function projDeskOf(s: ProjState): ProjDesk | undefined {
  const x = inputOf(s), p = project(x);
  if (!isProj(p)) return undefined;
  const ranges: ProjDesk['ranges'] = {};
  for (const id of LEVER_ORDER) { const g = leverRange(id, x, p); if (g) ranges[id] = g; }
  return { x, p, ranges, ids: LEVER_ORDER.filter((id) => ranges[id]) };
}

/** A lever's figure at step k, as the projection takes it. */
const valueAt = (d: ProjDesk, id: LeverId, k: number) => (d.ranges[id] as Range).at(k);
const figOf = (id: LeverId, n: number): BoardMove['fig'] => (LEVER_WORDS[id].kind === 'rs' ? lakhFig(n)
  : LEVER_WORDS[id].kind === 'pct' ? { n: `${Number(n.toFixed(1))}%`, unit: 'of profit' } : { n: `${Number(n.toFixed(1))}`, unit: 'days' });

export function projBoardOf(d: ProjDesk, l: ProjLevers): ProjBoard {
  const moved = d.ids.filter((id) => (l[id] ?? 0) > 0), y: ProjInput = { ...d.x };
  for (const id of moved) y[id] = valueAt(d, id, l[id] as number);
  const first = d.p.years.find((t) => t.id === 'p1') ?? d.p.years[d.p.years.length - 1];
  const moves: ProjBoard['moves'] = {};
  for (const id of d.ids) {
    const g = d.ranges[id] as Range, k = l[id] ?? 0, n = g.at(k);
    // Capital may go to ten times the assets (projections.json); the slider stops at the assets of the year, or more if moved there.
    const max = id === 'capitalIn' ? Math.max(k, Math.min(g.steps, Math.max(1000000, Math.ceil(first.assets)))) : g.steps;
    moves[id] = { move: k ? leverText(id, n) : 'As entered', to: LEVER_WORDS[id].used(n), max, fig: figOf(id, n) };
  }
  const steps = moved.map((id) => `${LEVER_WORDS[id].fix(y[id] as number, (d.ranges[id] as Range).now)}.`);
  const r = project(y);
  if (!isProj(r)) return { works: false, line: 'needs' in r ? 'No figures' : r.blocked, steps, moves };
  const checks = projDiagnose(r, y).checks.filter((k) => !(k.na && k.meets === undefined)).map((k) => rowOf(k, 'over the years ahead'));
  const miss = checks.filter((k) => k.verdict === 'misses'), short = Object.values(r.gap).filter((g) => g > 0).length;
  const said = [...(miss.length ? [`misses ${miss.length}: ${listed(miss.map((k) => inSentence(k.label)))}`] : []),
    ...(short ? [`needs more money than the bank will lend in ${short === 1 ? 'one year' : `${short} years`}`] : [])];
  const line = said.length ? said.join('; ').replace(/^./, (c) => c.toUpperCase()) : 'Meets every benchmark';
  return { checks, works: !said.length, line, steps, moves, limit: rs(r.limit) };
}

/** The levers as the projection's boxes take them, and what each was, for "Use these changes" (and its undo). */
export const projUseOf = (d: ProjDesk, l: ProjLevers) => d.ids.filter((id) => (l[id] ?? 0) > 0)
  .map((id) => ({ id, value: valueText(id, valueAt(d, id, l[id] as number)), was: leverText(id, (d.ranges[id] as Range).now) }));
