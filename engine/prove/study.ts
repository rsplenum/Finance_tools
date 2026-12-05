/**
 * The proving ground's study (SIM21, D-TECH-132): many generated businesses through the checks, and what came of them:
 * each finding once, with how often it was met and its least case (the business with the fewest facts away from the
 * usual that still shows it); every refusal by its reason; what the answers reached; and the answers farthest from the
 * rest. Pure — no DOM.
 */
import { examine, type Depth, type FindingKind, type Hit, type Tool } from './examine';
import { apart, beyondOf, usualWorld, FACTS, type World } from './world';

/** `count`: the businesses that showed it; `sensible`: those of them with no fact past an end; `fair`: the least of those. */
/** `what`: a question's words on its least case (SIM22). */
export interface Finding { kind: FindingKind; tool: Tool; check: string; seed: number; least: World; count: number; sensible: number; fair?: World; deep: boolean; what?: string }
export interface Extreme { id: string; low: { value: number; seed: number }; high: { value: number; seed: number }; n: number }
export interface Study { worlds: number; deep: number; findings: Finding[]; reach: Record<string, number>; extremes: Extreme[] }
export interface StudyOptions { deepEvery?: number; now?: () => number; slowMs?: number; shrink?: boolean; say?: Depth['say'] }

const keyOf = (h: Hit) => `${h.kind}|${h.tool}|${h.check}`;
const shows = (w: World, h: Hit, d: Depth) => examine(w, { ...d, only: h.tool, now: undefined }).hits.some((q) => keyOf(q) === keyOf(h));

/** The least case: each fact set back to its usual figure, one at a time, while the business still shows the finding. */
export function shrink(w: World, h: Hit, d: Depth): World {
  let best = w;
  const base = usualWorld(w.seed);
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const f of FACTS) {
      if (best.facts[f.id] === f.usual) continue;
      const t = { ...best, facts: { ...best.facts, [f.id]: f.usual } };
      if (shows(t, h, d)) { best = t; moved = true; }
    }
    for (const k of ['who', 'style', 'holidayInterest', 'year', 'eligLoan'] as const) {
      if (best[k] === base[k]) continue;
      const t = { ...best, [k]: base[k] } as World;
      if (shows(t, h, d)) { best = t; moved = true; }
    }
    if (!moved) break;
  }
  const { kind: _kind, ...rest } = best;
  return apart(best) < apart(w) ? rest : best;
}

/** Runs the businesses through the checks. Every `deepEvery`-th also gets the costly readings. */
export function study(worlds: Iterable<World>, o: StudyOptions = {}): Study {
  const found = new Map<string, Finding>(), reach: Record<string, number> = {}, ext = new Map<string, Extreme>();
  let n = 0, deepN = 0;
  for (const w of worlds) {
    const deep = !!o.deepEvery && n % o.deepEvery === 0, d: Depth = { deep, pairs: true, now: o.now, slowMs: o.slowMs, say: o.say };
    n++; if (deep) deepN++;
    const seen = examine(w, d), sensible = beyondOf(w).length === 0;
    for (const h of seen.hits) {
      const k = keyOf(h), f = found.get(k);
      if (f) { f.count++; if (sensible) { f.sensible++; if (!f.fair || apart(w) < apart(f.fair)) f.fair = w; } if (apart(w) < apart(f.least) && !f.deep === !deep) { f.least = w; f.seed = w.seed; if (h.what) f.what = h.what; } }
      else found.set(k, { ...h, seed: w.seed, least: w, count: 1, sensible: sensible ? 1 : 0, fair: sensible ? w : undefined, deep });
    }
    for (const r of new Set(seen.reach)) reach[r] = (reach[r] ?? 0) + 1;
    for (const mk of seen.marks) {
      if (!Number.isFinite(mk.value)) continue;
      const e = ext.get(mk.id);
      if (!e) ext.set(mk.id, { id: mk.id, low: { value: mk.value, seed: w.seed }, high: { value: mk.value, seed: w.seed }, n: 1 });
      else { e.n++; if (mk.value < e.low.value) e.low = { value: mk.value, seed: w.seed }; if (mk.value > e.high.value) e.high = { value: mk.value, seed: w.seed }; }
    }
  }
  const findings = [...found.values()];
  // A sensible case shrinks towards the usual, which is inside every end, so it stays sensible.
  if (o.shrink !== false) for (const f of findings) {
    if (f.kind !== 'refuses' || /withholds/.test(f.check)) f.least = shrink(f.least, f, { deep: f.deep, pairs: true, say: o.say });
    if (f.kind === 'refuses' && f.fair) f.fair = shrink(f.fair, f, { deep: f.deep, pairs: true, say: o.say });
    // A question's words, asked again of its least case.
    if (f.kind === 'asks') f.what = examine(f.least, { deep: f.deep, pairs: true, only: f.tool, say: o.say }).hits.find((h) => keyOf(h) === keyOf(f))?.what ?? f.what;
  }
  return { worlds: n, deep: deepN, findings, reach, extremes: [...ext.values()] };
}

/** Several studies as one: the counts added, the least case the one with the fewest facts away from the usual. */
export function merge(parts: Study[]): Study {
  const found = new Map<string, Finding>(), reach: Record<string, number> = {}, ext = new Map<string, Extreme>();
  for (const p of parts) {
    for (const f of p.findings) {
      const k = keyOf(f), g = found.get(k);
      if (!g) found.set(k, { ...f });
      else { g.count += f.count; g.sensible += f.sensible; if (f.fair && (!g.fair || apart(f.fair) < apart(g.fair))) g.fair = f.fair; if (apart(f.least) < apart(g.least)) { g.least = f.least; g.seed = f.seed; g.deep = f.deep; g.what = f.what; } }
    }
    for (const [r, c] of Object.entries(p.reach)) reach[r] = (reach[r] ?? 0) + c;
    for (const e of p.extremes) {
      const g = ext.get(e.id);
      if (!g) ext.set(e.id, { ...e });
      else { g.n += e.n; if (e.low.value < g.low.value) g.low = e.low; if (e.high.value > g.high.value) g.high = e.high; }
    }
  }
  const order = ['breaks', 'disagrees', 'silent', 'jumps', 'asks', 'odd', 'refuses'];
  return { worlds: parts.reduce((s, p) => s + p.worlds, 0), deep: parts.reduce((s, p) => s + p.deep, 0),
    findings: [...found.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.tool.localeCompare(b.tool) || b.count - a.count), reach, extremes: [...ext.values()] };
}
