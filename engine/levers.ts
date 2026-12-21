/**
 * What fixes a case that misses lender checks (Rahul, UX-71.5, 21-12-2026): for each lever a page names (the margin on funded
 * items, the years to repay, the sale price), the smallest move in the lever's own steps, toward the end that helps, at which
 * the engine says every check is met; where no move within the lever's range does, what its far end does instead. Every
 * figure is the engine's own, from `run` (the page's case worked by the project report and the lender's checks at the
 * lever's value): nothing here works out a ratio, it only asks the engine at chosen values and keeps what it answers.
 *
 * The search halves the range (`leastWhole`, the shared search), which finds the smallest clearing value when meeting the
 * checks only gets easier as the lever moves (more margin, more years, a higher price); the value it reports is one the
 * engine was asked at and cleared, never one taken between two answers.
 */

import { leastWhole } from './util';

/** What the engine says of a case: the checks missed, of how many, the lowest DSCR, the first year whose cash before any
 * loan instalment is below nil (the business loses money before it repays anything), and the first month its cash runs
 * short. A case is sound when it misses no check and its cash never runs short. */
export interface Outcome { misses: number; of: number; lowest?: number; loss?: string; short?: string }
export const sound = (o: Outcome) => o.misses === 0 && !o.short;

/** A lever a page offers: a key of its inputs, the range and step its slider has, and the way that helps (+1 up, −1 down). */
export interface LeverSpec { key: string; min: number; max: number; step: number; dir: 1 | -1 }

/** A lever's answer: the value to move to, from the value it is at, and what the engine says there. */
export interface LeverFix { key: string; from: number; value: number; clears: boolean; at: Outcome }

/** The value `k` steps from `from` toward `dir`, on the slider's own grid (no 0.30000000000000004). */
function stepOf(s: LeverSpec, from: number, k: number) {
  const places = Math.max(0, -Math.floor(Math.log10(s.step) + 1e-9) + 2);
  return Number((from + s.dir * k * s.step).toFixed(places));
}

/**
 * Up to `most` fixes for the case `v`, those that clear every check first (the smallest share of its range moved first),
 * then the far ends that cut the misses or lift the lowest DSCR. While the business loses money before any instalment,
 * only levers that change what it earns can help: the caller then passes only those.
 */
export function leverFixes<T extends object>(v: T, run: (v: T) => Outcome | undefined, specs: LeverSpec[], most = 2): LeverFix[] {
  const now = run(v);
  if (!now || sound(now)) return [];
  const clearing: (LeverFix & { share: number })[] = [], partial: LeverFix[] = [];
  for (const s of specs) {
    const from = (v as Record<string, unknown>)[s.key] as number;
    if (typeof from !== 'number' || !Number.isFinite(from)) continue;
    const room = Math.floor(((s.dir > 0 ? s.max - from : from - s.min) + 1e-9) / s.step);
    if (room < 1) continue;
    const at = (k: number) => { const value = stepOf(s, from, k); return { value, out: run({ ...v, [s.key]: value }) }; };
    const end = at(room);
    if (!end.out) continue;
    if (sound(end.out)) {
      // The smallest k in 1..room that clears (the shared search): 0 is the case itself, which misses; room clears.
      const seen = new Map<number, ReturnType<typeof at>>([[room, end]]);
      const k = leastWhole(0, room, (n) => { const m = at(n); seen.set(n, m); return !!m.out && sound(m.out); });
      const best = seen.get(k)!;
      clearing.push({ key: s.key, from, value: best.value, clears: true, at: best.out!, share: k / Math.max(1, (s.max - s.min) / s.step) });
      continue;
    }
    // Short of sound at its far end: offered only when the business no longer loses money there and fewer checks miss, or
    // the same ones with the lowest DSCR lifted by at least a hundredth (a move the page's two places can show).
    const better = end.out.misses < now.misses || (end.out.misses === now.misses && end.out.lowest !== undefined && now.lowest !== undefined && end.out.lowest >= now.lowest + 0.01);
    if (better && !end.out.loss) partial.push({ key: s.key, from, value: end.value, clears: false, at: end.out });
  }
  clearing.sort((a, b) => a.share - b.share);
  partial.sort((a, b) => a.at.misses - b.at.misses || (b.at.lowest ?? -Infinity) - (a.at.lowest ?? -Infinity));
  return [...clearing.map(({ share: _, ...f }) => f), ...partial].slice(0, most);
}
