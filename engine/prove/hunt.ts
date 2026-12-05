/**
 * The hunt (SIM21, way 3, docs/rows/SIM.md section 11): a seeded climb towards trouble. From a business by chance, one
 * fact is moved at a time, and the move is kept when the business comes no farther from trouble: more findings, or a
 * DSCR nearer its level, where a rupee can flip a verdict. Every business it stands on is handed on to be studied.
 * Chance only from the seed. Pure — no DOM.
 */
import { seeded } from '../sim/seed';
import { round2 } from '../util';
import { examine } from './examine';
import { FACTS, TARGET, worldOf, type World } from './world';

/** How near trouble a business stands: each finding that is not a plain refusal counts ten; then the nearness of the
 * report's and the DSCR page's average to the level tried. */
function trouble(w: World): number {
  const s = examine(w, { pairs: true });
  const near = s.marks.filter((m) => /average DSCR/.test(m.id)).reduce((b, m) => Math.max(b, 1 / (0.02 + Math.abs(m.value - (TARGET.average as number)))), 0);
  return s.hits.filter((h) => h.kind !== 'refuses').length * 10 + Math.min(9, near / 6);
}

/** One climb of `steps` moves from the seed's business; yields each business it comes to stand on. */
export function* hunt(seed: number, steps = 30): Generator<World> {
  const c = seeded((seed + 7) * 40503);
  let at = { ...worldOf(seed), seed: 1e9 + seed * 1000 }, score = trouble(at);
  yield at;
  for (let i = 1; i <= steps; i++) {
    const f = c.pick(FACTS), how = c.next(), lo = Math.min(f.least, f.most), hi = Math.max(f.least, f.most), v = at.facts[f.id];
    let to = how < 0.15 ? c.pick([f.least, f.most, f.beyond]) : how < 0.6 ? Math.min(hi, Math.max(lo, v * (0.9 + c.next() * 0.2))) : c.between(lo, hi, f.log);
    to = f.whole ? Math.round(to) : round2(to);
    if (to === v) continue;
    const next: World = { ...at, seed: 1e9 + seed * 1000 + i, facts: { ...at.facts, [f.id]: to } }, s = trouble(next);
    if (s >= score) { at = next; score = s; yield at; }
  }
}
