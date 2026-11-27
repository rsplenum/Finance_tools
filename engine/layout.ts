/**
 * Where the rooms sit (NEW4, Rahul's points 5 and 6): the estimate's rooms laid out as an Indian home is planned, by the
 * dated rules in `data/layout.json` (rule 13), and checked by the same rules when the user moves a room.
 *
 * The rooms keep the sides the estimate prices (either way round): the plan decides only where each sits, so a move
 * changes the drawing and never the price (CLAUDE.md 12). Rooms are placed in the order a visitor meets them (the passage
 * and foyer, the living and dining, the kitchen beside them, the bedrooms deeper in), each against the room its door opens
 * into, by a small beam search that keeps the outline compact and every room that needs light on an outside wall.
 */
import RULES from './data/layout.json';
import { R } from './architect-rules';
import type { Opening, Room } from './architect';

export interface LayoutRule { id: string; rule: string; src: string[]; why: string; [say: string]: string | string[] }
interface Fig { value: number; src: string[]; why: string }
export const LAYOUT = RULES as unknown as {
  date: string; order: { value: string[]; src: string[]; why: string }; rules: LayoutRule[];
  figures: Record<'jamb' | 'open' | 'openSide' | 'snap' | 'step' | 'bigStep' | 'margin', Fig>;
};
const fig = (k: keyof typeof LAYOUT.figures) => LAYOUT.figures[k].value;
const words = (id: string, key: string) => LAYOUT.rules.find((r) => r.id === id)?.[key] as string;

export interface Rect { x: number; y: number; w: number; h: number }
/** A room where it sits: its floor (0 the ground floor, or a flat's only one) and its rectangle in metres. */
export interface Spot extends Rect { id: string; floor: number }
export type Side = 'n' | 's' | 'e' | 'w';
/** The stair, at the same place on every floor: its well, and the side its floor landing is on. */
export interface Stair extends Rect { land: Side }
/** The plan: the rooms on their floors, the stair (a house only), and the frame the rooms may be moved in. */
export interface Layout { floors: number; added: boolean; spots: Spot[]; stair: Stair | null; frame: Rect }
/** What the plan is of: the estimate's rooms and openings, and a new house's floors (none for a flat or a renovation). */
export interface Home { rooms: Room[]; openings: Opening[]; house: { floors: number; added: boolean } | null }
/** A rule a plan breaks, in plain words, and the rooms it is about. */
export interface Breach { rule: string; rooms: string[]; text: string }
/** A side of a room: along x (`horiz`) at y = `at`, or along y at x = `at`, from `from` to `to`; `inside` points into the room. */
export interface Wall { horiz: boolean; at: number; from: number; to: number; inside: 1 | -1 }
/** An opening where it sits: its wall, where it starts along it, the room it opens onto, and whether a rule allows it there. */
export interface Placed { o: Opening; floor: number; wall: Wall; a: number; onto: string | null; ok: boolean }

const EPS = 1e-6, TOL = 1e-3;
const near = (a: number, b: number) => Math.abs(a - b) < TOL;
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w - TOL && b.x < a.x + a.w - TOL && a.y < b.y + b.h - TOL && b.y < a.y + a.h - TOL;
/** The length of wall two rooms share; 0 when they do not touch along a side. */
export function shared(a: Rect, b: Rect): number {
  const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if ((near(a.x + a.w, b.x) || near(b.x + b.w, a.x)) && iy > TOL) return iy;
  if ((near(a.y + a.h, b.y) || near(b.y + b.h, a.y)) && ix > TOL) return ix;
  return 0;
}
export const wallsOf = (r: Rect): Wall[] => [
  { horiz: true, at: r.y, from: r.x, to: r.x + r.w, inside: 1 },
  { horiz: true, at: r.y + r.h, from: r.x, to: r.x + r.w, inside: -1 },
  { horiz: false, at: r.x, from: r.y, to: r.y + r.h, inside: 1 },
  { horiz: false, at: r.x + r.w, from: r.y, to: r.y + r.h, inside: -1 },
];
type Iv = [number, number];
/** Where wall `s` is shared with room `b`. */
function along(s: Wall, b: Rect): Iv | null {
  const facing = s.horiz ? near(s.inside === 1 ? b.y + b.h : b.y, s.at) : near(s.inside === 1 ? b.x + b.w : b.x, s.at);
  if (!facing) return null;
  const lo = Math.max(s.from, s.horiz ? b.x : b.y), hi = Math.min(s.to, s.horiz ? b.x + b.w : b.y + b.h);
  return hi - lo > TOL ? [lo, hi] : null;
}
const minus = (iv: Iv[], [c0, c1]: Iv): Iv[] =>
  iv.flatMap(([a, b]): Iv[] => (c1 <= a + TOL || c0 >= b - TOL ? [[a, b]] : [...(c0 > a + TOL ? [[a, c0] as Iv] : []), ...(c1 < b - TOL ? [[c1, b] as Iv] : [])]));
/** The stretches of a wall that face no other room: outside wall. */
const freeOf = (s: Wall, others: Rect[]): Iv[] => others.reduce((v, o) => { const c = along(s, o); return c ? minus(v, c) : v; }, [[s.from, s.to]] as Iv[]);

/** The stair's well and its floor landing: the strip at the landing's end, left after the flights' going and the mid-landing. */
const ST = R.house.stair, DEPTH = Math.max(ST.flight, ST.l - ST.going - ST.landing);
export function landingOf(s: Stair): Rect {
  if (s.land === 'n') return { x: s.x, y: s.y, w: s.w, h: DEPTH };
  if (s.land === 's') return { x: s.x, y: s.y + s.h - DEPTH, w: s.w, h: DEPTH };
  if (s.land === 'w') return { x: s.x, y: s.y, w: DEPTH, h: s.h };
  return { x: s.x + s.w - DEPTH, y: s.y, w: DEPTH, h: s.h };
}

const nameOf = (r: Room | undefined, id: string) => {
  if (id === 'landing') return 'the stair’s landing';
  if (id === 'stair') return 'the stair';
  const n = (r?.name ?? id).replace(/\s*\(.*\)$/, '');
  return /\d/.test(n) ? n : `the ${n.toLowerCase()}`;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t: string, room: string, other = '') => t.replace('{Room}', cap(room)).replace('{room}', room).replace('{other}', other);

// ---- Which floor each room is on ----

const PUBLIC = new Set(['passage', 'living', 'kitchen', 'utility', 'pooja', 'balcony', 'store', 'study']);
/**
 * A house's rooms on its floors: the shared rooms on the entrance floor (the ground floor, or an extension's first new
 * floor); each bedroom with its own bathrooms on the least loaded floor, the main bedroom first and upstairs; a common
 * bathroom on a floor whose bedroom has none of its own. An upper floor's rooms open off the stair's landing, which takes
 * three doors, so no upper floor gets more. A flat, or a house being redone, is one floor.
 */
export function floorsOf(home: Home): Map<string, number> {
  const at = new Map(home.rooms.map((r) => [r.id, 0]));
  const n = home.house?.floors ?? 1;
  if (n <= 1) return at;
  const load = Array.from({ length: n }, () => 0), doors = Array.from({ length: n }, () => 0);
  for (const r of home.rooms) if (PUBLIC.has(r.kind)) load[0] += r.sqm;
  const beds = home.rooms.filter((r) => r.kind === 'bedroom').sort((a, b) => Number(b.master) - Number(a.master));
  const own = (b: Room) => home.rooms.filter((r) => r.of === b.id);
  // A floor upstairs whose bedroom has no bathroom of its own keeps a landing door for a common one, while any are left.
  const common = home.rooms.filter((x) => x.kind === 'bath' && x.of === null), baths = Array.from({ length: n }, () => 0);
  let spare = common.length;
  beds.forEach((b, i) => {
    const sqm = b.sqm + own(b).reduce((t, r) => t + r.sqm, 0), lacks = !own(b).length;
    const wants = (f: number) => f > 0 && lacks && baths[f] === 0 && spare > 0;
    const room = (f: number) => f === 0 || doors[f] + 1 + (wants(f) ? 1 : 0) <= 3;
    const f = i === 0 && room(1) ? 1 : [...load.keys()].filter(room).sort((p, q) => load[p] - load[q] || q - p)[0];
    at.set(b.id, f); for (const r of own(b)) at.set(r.id, f);
    if (wants(f)) { baths[f] += 1; spare -= 1; doors[f] += 1; }
    load[f] += sqm; doors[f] += 1;
  });
  const to = baths.flatMap((k, f) => Array.from({ length: k }, () => f));
  common.forEach((r, i) => at.set(r.id, to[i] ?? 0));
  return at;
}

/** A room that may open off the living and dining where the passage has no wall left (the hall rule): a bedroom, the study, the store, a common bathroom. */
const hallable = (r: Room | undefined) => !!r && (['bedroom', 'study', 'store'].includes(r.kind) || (r.kind === 'bath' && r.of === null));

/** The shared rooms a house's stair may rise from: the passage and the living room, or a 1RK's one room, which is its living room. */
export function stairFrom(home: Home): string[] {
  const living = home.rooms.find((r) => r.kind === 'living'), beds = home.rooms.filter((r) => r.kind === 'bedroom');
  return ['passage', ...(living ? [living.id] : beds.length === 1 ? [beds[0].id] : [])];
}

// ---- What each room needs ----

const jamb = () => fig('jamb');
/** The room a room's door opens into (the living room is open to the passage, the balcony hangs off the living room), and how much wall the two must share. */
function joinsOf(r: Room, home: Home, floor: Map<string, number>): { to: string[]; c: number; hall: boolean } | null {
  const f = floor.get(r.id) ?? 0, on = (id: string) => home.rooms.some((x) => x.id === id && (floor.get(x.id) ?? 0) === f);
  if (r.kind === 'living') return on('passage') ? { to: ['passage'], c: fig('open'), hall: false } : null;
  if (r.kind === 'passage') return home.house?.added ? { to: ['landing'], c: R.openings.main.w / 1000 + 2 * jamb(), hall: false } : null;
  if (r.kind === 'balcony') {
    const o = home.openings.find((x) => x.type === 'balcony' && x.other === r.id);
    return o ? { to: [o.room], c: o.w + 2 * jamb(), hall: false } : null;
  }
  const o = home.openings.find((x) => x.room === r.id && x.door && x.type !== 'main' && x.type !== 'balcony');
  if (!o) return null;
  const c = o.w + 2 * jamb();
  if (o.other && on(o.other)) {
    const hall = o.other === 'passage' && hallable(r) && on('living');
    return { to: hall ? [o.other, 'living'] : [o.other], c, hall };
  }
  return f > 0 || home.house?.added ? { to: ['landing'], c, hall: false } : null;
}
/** The openings a room needs on an outside wall: its windows and ventilators, and the passage's front door. */
const needsOf = (r: Room, home: Home): number[] => [
  // Its windows, and the door onto its balcony: the balcony is open to the air, so that door takes the same wall.
  ...home.openings.filter((o) => o.room === r.id && (!o.door || o.type === 'balcony')).map((o) => o.w),
  ...(r.kind === 'passage' && !home.house?.added ? [R.openings.main.w / 1000] : []),
];
/** Whether the free stretches take openings of these widths, each with its jambs. */
function takes(free: Iv[], ws: number[]): boolean {
  const room = free.map(([a, b]) => b - a).sort((p, q) => q - p);
  for (const w of [...ws].sort((p, q) => q - p)) {
    const need = w + 2 * jamb(), i = room.findIndex((x) => x >= need - TOL);
    if (i < 0) return false;
    room[i] -= need; room.sort((p, q) => q - p);
  }
  return true;
}
const freeOfRoom = (r: Rect, others: Rect[]) => wallsOf(r).flatMap((s) => freeOf(s, others.filter((o) => o !== r)));
/** A balcony's open side: four-fifths of a long side on the outside. */
function openSide(r: Rect, others: Rect[]): boolean {
  const long = Math.max(r.w, r.h);
  return wallsOf(r).filter((s) => near(s.to - s.from, long)).some((s) => freeOf(s, others.filter((o) => o !== r)).reduce((t, [a, b]) => t + b - a, 0) >= fig('openSide') * long - TOL);
}

// ---- The search ----

interface Item { id: string; w: number; h: number; to: string[]; c: number; hall: boolean; stair?: boolean }
/** A plan in the making: the rooms placed, the stair's landing side, the rooms short of outside wall, and its score (lower is better). */
interface State { ids: string[]; rs: Rect[]; land: Side | null; fail: string[]; loose: number; bad: number; score: number; perim: number; pen: number; free: number; box: [number, number, number, number] }

/** Where a room of w × h can sit against room P, sharing at least `c` of wall: flush with P's ends, its middle, or another room's edge. */
function around(P: Rect, w: number, h: number, c: number, xs: number[], ys: number[]): Rect[] {
  const out: Rect[] = [];
  const opts = (p0: number, plen: number, len: number, edges: number[]) => [...new Map([p0, p0 + plen - len, p0 - len + c, p0 + plen - c, p0 + (plen - len) / 2, ...edges, ...edges.map((e) => e - len)].map((v) => [v.toFixed(3), v])).values()]
    .filter((v) => Math.min(v + len, p0 + plen) - Math.max(v, p0) >= c - TOL);
  for (const x of opts(P.x, P.w, w, xs)) out.push({ x, y: P.y - h, w, h }, { x, y: P.y + P.h, w, h });
  for (const y of opts(P.y, P.h, h, ys)) out.push({ x: P.x - w, y, w, h }, { x: P.x + P.w, y, w, h });
  return out;
}
/** Closed gaps inside the outline: the cells between the rooms' edges that no room covers and no path from outside reaches. */
export function gapsOf(rs: Rect[]): Rect[] {
  if (rs.length < 3) return [];
  const uniq = (vs: number[]) => vs.sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > TOL);
  const xs = uniq(rs.flatMap((r) => [r.x, r.x + r.w])), ys = uniq(rs.flatMap((r) => [r.y, r.y + r.h]));
  const W = xs.length - 1, H = ys.length - 1, cell = (i: number, j: number) => ({ x: xs[i], y: ys[j], w: xs[i + 1] - xs[i], h: ys[j + 1] - ys[j] });
  const full = new Uint8Array(W * H);
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    const c = cell(i, j), mx = c.x + c.w / 2, my = c.y + c.h / 2;
    full[j * W + i] = rs.some((r) => mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) ? 1 : 0;
  }
  const seen = new Uint8Array(W * H), stack: number[] = [];
  for (let i = 0; i < W; i++) for (const j of [0, H - 1]) stack.push(j * W + i);
  for (let j = 0; j < H; j++) for (const i of [0, W - 1]) stack.push(j * W + i);
  while (stack.length) {
    const k = stack.pop() as number;
    if (seen[k] || full[k]) continue;
    seen[k] = 1;
    const i = k % W, j = (k - i) / W;
    if (i > 0) stack.push(k - 1); if (i < W - 1) stack.push(k + 1); if (j > 0) stack.push(k - W); if (j < H - 1) stack.push(k + W);
  }
  const out: Rect[] = [];
  for (let k = 0; k < W * H; k++) if (!full[k] && !seen[k]) { const c = cell(k % W, Math.floor(k / W)); if (c.w * c.h > 0.02) out.push(c); }
  return out;
}

/** The search's weights. The first set lays out most homes; where it leaves a rule broken, the others are tried and the plan breaking fewest kept. */
interface Tune { beam: number; hog: number; short: number; living: number }
const TUNES: Tune[] = [
  { beam: 16, hog: 2.5, short: 8, living: 1.2 },
  { beam: 32, hog: 2.5, short: 8, living: 1.2 },
  { beam: 24, hog: 4, short: 14, living: 2 },
];
const K_AREA = 0.3, HALL = 8, GAP = 40;

/** What a floor's search needs to know beyond its rooms: the estimate's rooms, the home, the rooms whose doors open onto the passage or landing. */
interface Ctx { rooms: Map<string, Room>; home: Home; children: Set<string>; hub: string | null; t: Tune }
const landingIn = (s: { ids: string[]; rs: Rect[]; land: Side | null }) => { const i = s.ids.indexOf('stair'); return i >= 0 && s.land ? landingOf({ ...s.rs[i], land: s.land }) : null; };
/** The length of the stretches a door fits in: a bathroom's, the narrowest, with its jambs. */
const usable = (iv: Iv[]) => iv.reduce((t, [p, q]) => (q - p >= R.openings.bath.w / 1000 + 2 * jamb() - TOL ? t + q - p : t), 0);
/** The hub's wall left for doors: the passage's free wall, or the landing's three open sides (its fourth faces the flights). */
function hubFree(s: { ids: string[]; rs: Rect[]; land: Side | null }, hub: string | null): number {
  if (!hub) return Infinity;
  const others = s.rs.filter((_, i) => s.ids[i] !== hub && s.ids[i] !== 'stair');
  if (hub === 'landing') {
    const L = landingIn(s);
    if (!L) return Infinity;
    const st = s.rs[s.ids.indexOf('stair')];
    return wallsOf(L).filter((w) => !(w.horiz ? w.at > st.y + TOL && w.at < st.y + st.h - TOL : w.at > st.x + TOL && w.at < st.x + st.w - TOL))
      .reduce((t, w) => t + usable(freeOf(w, others)), 0);
  }
  const i = s.ids.indexOf(hub);
  return i < 0 ? Infinity : wallsOf(s.rs[i]).reduce((t, w) => t + usable(freeOf(w, others)), 0);
}

/** One floor laid out: its rooms in the lived-in order, each against the room its door opens into; the stair, where fixed, first. */
function layFloor(items: Item[], ctx: Ctx, start: { ids: string[]; rs: Rect[]; land: Side | null }): State {
  const base: State = {
    ...start, fail: [], loose: 0, bad: 0, score: 0, pen: 0, perim: start.rs.reduce((t, r) => t + 2 * (r.w + r.h), 0), free: hubFree(start, ctx.hub),
    box: [Math.min(Infinity, ...start.rs.map((r) => r.x)), Math.min(Infinity, ...start.rs.map((r) => r.y)), Math.max(-Infinity, ...start.rs.map((r) => r.x + r.w)), Math.max(-Infinity, ...start.rs.map((r) => r.y + r.h))],
  };
  let beam: State[] = [base];
  items.forEach((it, k) => {
    // The doors still to open onto the hub, and the front door on its outside wall: wall the hub must keep.
    const owed = items.slice(k + 1).filter((x) => x.to[0] === ctx.hub).reduce((t, x) => t + x.c, 0)
      + (ctx.hub === 'passage' && !ctx.home.house?.added ? R.openings.main.w / 1000 + 2 * jamb() : 0);
    const expand = (loose: boolean): State[] => {
      const next: State[] = [];
      for (const s of beam) {
        const xs = [...new Set(s.rs.flatMap((r) => [r.x, r.x + r.w]))], ys = [...new Set(s.rs.flatMap((r) => [r.y, r.y + r.h]))];
        const shapes: { w: number; h: number; land: Side | null }[] = it.stair
          ? [{ w: ST.w, h: ST.l, land: 'n' }, { w: ST.w, h: ST.l, land: 's' }, { w: ST.l, h: ST.w, land: 'w' }, { w: ST.l, h: ST.w, land: 'e' }]
          : near(it.w, it.h) ? [{ w: it.w, h: it.h, land: null }] : [{ w: it.w, h: it.h, land: null }, { w: it.h, h: it.w, land: null }];
        // A room with no door rule (a flat's living room with no passage), or one whose door finds no wall, sits against any room placed.
        const any = loose || it.to.length === 0;
        const parents: (Rect | null)[] = s.ids.length === 0 ? [null]
          : any ? s.rs.filter((_, i) => s.ids[i] !== 'stair')
          : it.to.map((t) => (t === 'landing' ? landingIn(s) : s.rs[s.ids.indexOf(t)] ?? null));
        const need = any ? Math.min(it.c || fig('open'), fig('open')) : it.c;
        const tried = new Set<string>();
        parents.forEach((P, pi) => {
          if (s.ids.length && !P) return;
          for (const sh of shapes) {
            const cands = P ? around(P, sh.w, sh.h, it.stair ? ST.flight : need, xs, ys) : [{ x: 0, y: 0, w: sh.w, h: sh.h }];
            for (const r of cands) {
              // The same spot reached from another room is the same plan; the first room tried is the one its rule prefers.
              const key = `${r.x.toFixed(3)},${r.y.toFixed(3)},${r.w.toFixed(3)},${sh.land}`;
              if (tried.has(key)) continue;
              tried.add(key);
              if (s.rs.some((o) => overlaps(o, r))) continue;
              if (it.stair && P && shared(landingOf({ ...r, land: sh.land as Side }), P) < ST.flight - TOL) continue;
              if (P && !it.stair && shared(r, P) < need - TOL) continue;
              next.push(grow(s, it, r, sh.land, (!any && pi > 0 && it.hall ? HALL : 0), loose ? 1 : 0, owed, ctx));
            }
          }
        });
      }
      return next;
    };
    let next = expand(false);
    if (!next.length) next = expand(true);
    if (!next.length) return;
    next.sort((a, b) => a.bad - b.bad || a.score - b.score);
    const seen = new Set<string>(), kept: State[] = [];
    for (const s of next) {
      const key = s.rs.map((r) => `${r.x.toFixed(2)},${r.y.toFixed(2)},${r.w.toFixed(2)}`).join(';');
      if (seen.has(key)) continue;
      seen.add(key);
      if (gapsOf(s.rs).length) s.score += GAP;
      kept.push(s);
      if (kept.length >= ctx.t.beam * 3) break;
    }
    beam = kept.sort((a, b) => a.bad - b.bad || a.score - b.score).slice(0, ctx.t.beam);
  });
  for (const s of beam) if (gapsOf(s.rs).length) s.bad += 1;
  return beam.sort((a, b) => a.bad - b.bad || a.score - b.score)[0];
}

/**
 * A state with one more room. Its score: the outline's length and the box round it (compact), a long thin box, the hub's
 * wall taken by rooms that do not open onto it, wall the hub can no longer spare for the doors still to come, a room
 * opening off the living room. Its `bad`: rooms left without the outside wall their windows need, and rooms placed loose.
 */
function grow(s: State, it: Item, r: Rect, land: Side | null, extra: number, loose: number, owed: number, ctx: Ctx): State {
  const rs = [...s.rs, r], ids = [...s.ids, it.id];
  let perim = s.perim + 2 * (r.w + r.h), hog = 0;
  for (let i = 0; i < s.rs.length; i++) {
    const c = shared(r, s.rs[i]);
    perim -= 2 * c;
    if (c <= 0 || s.ids[i] !== 'passage' || it.stair) continue;
    // Wall of the passage taken by a room that does not open onto it, or by one past its door and the passage's width: the
    // doors still to come need it, and the living room opens off the foyer's end rather than along the whole passage.
    const P = s.rs[i];
    hog += ctx.children.has(it.id) ? Math.max(0, c - Math.max(it.c, Math.min(P.w, P.h))) * (ctx.rooms.get(it.id)?.kind === 'living' ? ctx.t.living : 0.4) : c;
  }
  const box: State['box'] = [Math.min(s.box[0], r.x), Math.min(s.box[1], r.y), Math.max(s.box[2], r.x + r.w), Math.max(s.box[3], r.y + r.h)];
  const W = box[2] - box[0], H = box[3] - box[1], long = Math.max(W, H) / Math.max(Math.min(W, H), EPS);
  // Only the new room and the rooms it touches can lose outside wall.
  const fail = new Set(s.fail);
  for (let i = 0; i < rs.length; i++) {
    if (i < s.rs.length && shared(r, s.rs[i]) <= 0) continue;
    const room = ctx.rooms.get(ids[i]);
    if (!room) continue;
    // A window may look onto the balcony, which is open to the air.
    const ok = room.kind === 'balcony' ? openSide(rs[i], rs) : takes(freeOfRoom(rs[i], rs.filter((_, k) => ctx.rooms.get(ids[k])?.kind !== 'balcony')), needsOf(room, ctx.home));
    if (ok) fail.delete(ids[i]); else fail.add(ids[i]);
  }
  // The hub's free wall changes only when the room touches it (or is it, or moves the landing).
  const hubAt = ctx.hub === 'landing' ? landingIn(s) : ctx.hub ? s.rs[s.ids.indexOf(ctx.hub)] : undefined;
  const free = !ctx.hub || (hubAt && !it.stair && it.id !== ctx.hub && shared(r, hubAt) <= 0) ? s.free : hubFree({ ids, rs, land: it.stair ? land : s.land }, ctx.hub);
  const short = Math.max(0, owed - free);
  const pen = s.pen + ctx.t.hog * hog + extra;
  const lose = s.loose + loose;
  return {
    ids, rs, land: it.stair ? land : s.land, fail: [...fail], loose: lose, bad: fail.size + lose, perim, pen, free, box,
    score: perim + K_AREA * W * H + (long > 2.2 ? (long - 2.2) * 6 : 0) + pen + ctx.t.short * short,
  };
}

const fixedAt = (st: Stair) => ({ ids: ['stair'], rs: [{ x: st.x, y: st.y, w: st.w, h: st.h }], land: st.land });
/** Every floor laid out with one set of weights, the stair fixed through them, all moved so the rooms start at the frame's margin. */
function lay(items: Item[][], home: Home, rooms: Map<string, Room>, children: Set<string>, stair: boolean, n: number, t: Tune): Layout {
  const ctx = (f: number): Ctx => ({ rooms, home, children, t, hub: items[f].some((x) => x.id === 'passage') ? 'passage' : stair ? 'landing' : null });
  const first = layFloor(items[0], ctx(0), home.house?.added ? fixedAt({ x: 0, y: 0, w: ST.w, h: ST.l, land: 's' }) : { ids: [], rs: [], land: null });
  const si = first.ids.indexOf('stair');
  const st: Stair | null = si >= 0 ? { ...first.rs[si], land: first.land as Side } : null;
  const floors = [first, ...items.slice(1).map((it, i) => layFloor(it, ctx(i + 1), fixedAt(st as Stair)))];
  const spots: Spot[] = floors.flatMap((s, f) => s.ids.map((id, i) => ({ id, floor: f, ...s.rs[i] })).filter((p) => p.id !== 'stair'));
  const all: Rect[] = [...spots, ...(st ? [st] : [])];
  const m = fig('margin'), x0 = Math.min(...all.map((r) => r.x)) - m, y0 = Math.min(...all.map((r) => r.y)) - m;
  const sh = <T extends Rect>(r: T): T => ({ ...r, x: r.x - x0, y: r.y - y0 });
  const W = Math.max(...all.map((r) => r.x + r.w)) - x0 + m, H = Math.max(...all.map((r) => r.y + r.h)) - y0 + m;
  return { floors: n, added: !!home.house?.added, spots: spots.map(sh), stair: st ? sh(st) : null, frame: { x: 0, y: 0, w: W, h: H } };
}

const cache = new Map<string, Layout>();
/**
 * The plan the estimate's rooms are drawn in: each floor laid out by the rules, the stair (a new house or new floors) at the
 * same place on every floor, all moved so the rooms start at the frame's margin.
 */
export function layoutOf(home: Home): Layout {
  const key = JSON.stringify([home.rooms.map((r) => [r.id, r.kind, r.of, +r.l.toFixed(3), +r.b.toFixed(3)]), home.house]);
  const hit = cache.get(key);
  if (hit) return hit;
  const floor = floorsOf(home), rooms = new Map(home.rooms.map((r) => [r.id, r])), n = home.house?.floors ?? 1, stair = !!home.house;
  const order = LAYOUT.order.value, done = new Set<string>();
  const items: Item[][] = Array.from({ length: n }, () => []);
  const push = (r: Room) => {
    if (done.has(r.id)) return;
    done.add(r.id);
    const j = joinsOf(r, home, floor);
    items[floor.get(r.id) ?? 0].push({ id: r.id, w: r.l, h: r.b, to: j?.to ?? [], c: j?.c ?? 0, hall: !!j?.hall });
  };
  for (const kind of order) {
    if (kind === 'stair') { if (stair && !home.house?.added) items[0].push({ id: 'stair', w: ST.w, h: ST.l, to: stairFrom(home), c: ST.flight, hall: false, stair: true }); continue; }
    for (const r of home.rooms.filter((x) => x.kind === kind && !(kind === 'bath' && x.of !== null))) {
      push(r);
      if (kind === 'bedroom') for (const b of home.rooms.filter((x) => x.of === r.id)) push(b);
    }
  }
  for (const r of home.rooms) push(r);
  // The stair is placed once the rooms it may rise from are (a 1RK's room comes after it in the order).
  const si0 = items[0].findIndex((x) => x.stair);
  if (si0 >= 0) {
    const [it] = items[0].splice(si0, 1), last = Math.max(...it.to.map((id) => items[0].findIndex((x) => x.id === id)));
    items[0].splice(Math.max(last + 1, si0), 0, it);
  }
  // An extension's stair comes up from the house below, so its first new floor starts from it; a new house's stair is placed with its ground floor.
  const children = new Set(home.rooms.filter((r) => joinsOf(r, home, floor)?.to[0] === 'passage' || r.kind === 'living').map((r) => r.id));
  let best: Layout | null = null, fewest = Infinity;
  for (const t of TUNES) {
    const l = lay(items, home, rooms, children, stair, n, t);
    const k = check(l, home).length;
    if (k < fewest) { best = l; fewest = k; }
    if (!k) break;
  }
  const out = best as Layout;
  if (cache.size > 40) cache.clear();
  cache.set(key, out);
  return out;
}

// ---- Openings, and the rules checked ----

const rectsOn = (l: Layout, f: number): { id: string; r: Rect }[] => [...l.spots.filter((s) => s.floor === f).map((s) => ({ id: s.id, r: s as Rect })), ...(l.stair ? [{ id: 'stair', r: l.stair as Rect }] : [])];

/**
 * Each of the estimate's openings where it sits: a door on the wall its room shares with the room it opens into (an upper
 * floor's rooms onto the stair's landing), the front door on the passage's outside wall nearest the living room (an
 * extension's onto the stair), each window and ventilator on its room's outside wall. One a rule does not allow is still
 * placed, on the room's longest wall, and marked.
 */
export function openingsAt(l: Layout, home: Home): Placed[] {
  const floor = new Map(l.spots.map((s) => [s.id, s.floor])), out: Placed[] = [], kinds = new Map(home.rooms.map((r) => [r.id, r.kind]));
  const used = new Map<number, { horiz: boolean; at: number; lo: number; hi: number }[]>();
  const on = (f: number) => (used.get(f) ?? used.set(f, []).get(f)) as { horiz: boolean; at: number; lo: number; hi: number }[];
  const cut = (f: number, s: Wall, iv: Iv[]) => on(f).filter((u) => u.horiz === s.horiz && near(u.at, s.at)).reduce((v, u) => minus(v, [u.lo, u.hi]), iv);
  const spot = (id: string) => l.spots.find((s) => s.id === id);
  const longest = (r: Rect) => wallsOf(r).sort((p, q) => q.to - q.from - (p.to - p.from))[0];
  const put = (o: Opening, f: number, wall: Wall, a: number, onto: string | null, ok: boolean) => { on(f).push({ horiz: wall.horiz, at: wall.at, lo: a, hi: a + o.w }); out.push({ o, floor: f, wall, a, onto, ok }); };
  const doors = [...home.openings.filter((o) => o.door && o.type === 'main'), ...home.openings.filter((o) => o.door && o.type !== 'main')];
  const living = home.rooms.find((r) => r.kind === 'living');
  for (const o of doors) {
    const A = spot(o.room);
    if (!A) continue;
    const f = A.floor, others = rectsOn(l, f).filter((x) => x.id !== o.room), need = o.w + 2 * jamb();
    let targets: { id: string; r: Rect }[] = [];
    if (o.type === 'main') {
      if (l.added && l.stair) targets = [{ id: 'landing', r: landingOf(l.stair) }];
      else {
        // On an outside wall of the passage, the stretch nearest the living room: the foyer end.
        const L = living ? spot(living.id) : undefined, mid = L && L.floor === f ? [L.x + L.w / 2, L.y + L.h / 2] : [A.x, A.y];
        const free = wallsOf(A).flatMap((s) => cut(f, s, freeOf(s, others.map((x) => x.r))).map((iv) => ({ s, iv }))).filter((c) => c.iv[1] - c.iv[0] >= need - TOL);
        const d = (c: { s: Wall; iv: Iv }) => { const u = (c.iv[0] + c.iv[1]) / 2, [x, y] = c.s.horiz ? [u, c.s.at] : [c.s.at, u]; return Math.hypot(x - mid[0], y - mid[1]); };
        const pick = free.sort((p, q) => d(p) - d(q))[0];
        if (pick) {
          const toLiving = d({ s: pick.s, iv: [pick.iv[0], pick.iv[0]] }) < d({ s: pick.s, iv: [pick.iv[1], pick.iv[1]] });
          put(o, f, pick.s, toLiving ? pick.iv[0] + jamb() : pick.iv[1] - jamb() - o.w, null, true);
        } else { const s = longest(A); out.push({ o, floor: f, wall: s, a: (s.from + s.to) / 2 - o.w / 2, onto: null, ok: false }); }
        continue;
      }
    } else {
      const f2 = (id: string) => floor.get(id);
      const want = o.type === 'balcony' ? [o.other as string] : o.other && f2(o.other) === f ? [o.other, ...(o.other === 'passage' && hallable(home.rooms.find((r) => r.id === o.room)) && living && f2(living.id) === f ? [living.id] : [])] : l.stair ? ['landing'] : [];
      targets = want.map((id) => ({ id, r: id === 'landing' ? landingOf(l.stair as Stair) : (spot(id) as Rect) })).filter((t) => t.r && (t.id === 'landing' || f2(t.id) === f));
    }
    let done = false;
    for (const t of targets) {
      for (const s of wallsOf(A)) {
        const c = along(s, t.r);
        if (!c) continue;
        const iv = cut(f, s, [c]).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
        if (!iv || iv[1] - iv[0] < need - TOL) continue;
        put(o, f, s, iv[0] + jamb(), t.id, true); done = true; break;
      }
      if (done) break;
    }
    if (!done) {
      const t = targets[0], s = (t && wallsOf(A).find((w) => along(w, t.r))) || longest(A);
      out.push({ o, floor: f, wall: s, a: (s.from + s.to) / 2 - o.w / 2, onto: null, ok: false });
    }
  }
  // Each room's windows and ventilators together, on its free outside wall: the widest first, each on the stretch with most
  // room left, then spread evenly along it.
  for (const A of l.spots) {
    const os = home.openings.filter((x) => !x.door && x.room === A.id).sort((p, q) => q.w - p.w);
    if (!os.length) continue;
    const f = A.floor, others = rectsOn(l, f).filter((x) => x.id !== A.id && kinds.get(x.id) !== 'balcony').map((x) => x.r);
    const runs = wallsOf(A).flatMap((s) => cut(f, s, freeOf(s, others)).map((iv) => ({ s, iv, left: iv[1] - iv[0], got: [] as Opening[] })));
    for (const o of os) {
      const run = runs.filter((c) => c.left >= o.w + 2 * jamb() - TOL).sort((p, q) => q.left - p.left)[0];
      if (run) { run.got.push(o); run.left -= o.w + 2 * jamb(); continue; }
      const s = longest(A);
      out.push({ o, floor: f, wall: s, a: (s.from + s.to) / 2 - o.w / 2, onto: null, ok: false });
    }
    for (const c of runs.filter((x) => x.got.length)) {
      const gap = (c.iv[1] - c.iv[0] - c.got.reduce((t, o) => t + o.w, 0)) / (c.got.length + 1);
      let a = c.iv[0] + gap;
      for (const o of c.got) { put(o, f, c.s, a, null, true); a += o.w + gap; }
    }
  }
  return out;
}

/**
 * The rules the plan breaks, in plain words, each once: a room over another or apart from the rest, a closed gap, a door
 * that no longer opens where its rule says, the living room cut off from the foyer, a room without the outside wall its
 * windows need, a balcony closed in, the stair rising from a bedroom.
 */
export function check(l: Layout, home: Home): Breach[] {
  const out: Breach[] = [], rooms = new Map(home.rooms.map((r) => [r.id, r])), name = (id: string) => nameOf(rooms.get(id), id);
  const add = (rule: string, ids: string[], text: string) => { if (!out.some((b) => b.text === text)) out.push({ rule, rooms: ids, text }); };
  for (let f = 0; f < l.floors; f++) {
    const rs = rectsOn(l, f);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++)
      // The stair, or else the smaller room, is the one said to sit over the other: it reads as the one moved.
      if (overlaps(rs[i].r, rs[j].r)) { const [a, b] = rs[j].id === 'stair' || (rs[i].id !== 'stair' && rs[j].r.w * rs[j].r.h < rs[i].r.w * rs[i].r.h) ? [rs[j], rs[i]] : [rs[i], rs[j]]; add('outline', [a.id, b.id], fill(words('outline', 'over'), name(a.id), name(b.id))); }
    // One block: every room reached from the passage (or the stair) through shared walls.
    const root = rs.findIndex((x) => x.id === 'passage') >= 0 ? rs.findIndex((x) => x.id === 'passage') : rs.findIndex((x) => x.id === 'stair');
    if (root >= 0) {
      const seen = new Set([root]), stack = [root];
      while (stack.length) { const k = stack.pop() as number; rs.forEach((x, i) => { if (!seen.has(i) && (shared(rs[k].r, x.r) > TOL || overlaps(rs[k].r, x.r))) { seen.add(i); stack.push(i); } }); }
      rs.forEach((x, i) => { if (!seen.has(i)) add('outline', [x.id], fill(words('outline', 'apart'), name(x.id))); });
    }
    for (const g of gapsOf(rs.map((x) => x.r))) {
      const by = rs.find((x) => shared(x.r, g) > TOL);
      add('outline', by ? [by.id] : [], fill(words('outline', 'gap'), by ? name(by.id) : 'the rooms'));
    }
  }
  const spot = (id: string) => l.spots.find((s) => s.id === id);
  const P = spot('passage'), Lv = spot('living');
  if (P && Lv && P.floor === Lv.floor && shared(P, Lv) < fig('open') - TOL) add('entry', ['living', 'passage'], fill(words('entry', 'open'), name('living')));
  for (const p of openingsAt(l, home)) {
    if (p.ok) continue;
    const r = rooms.get(p.o.room), id = p.o.room;
    if (p.o.type === 'main') { add('entry', ['passage'], words('entry', l.added ? 'stairDoor' : 'door')); continue; }
    if (p.o.door) {
      const to = p.o.type === 'balcony' ? (p.o.other as string) : p.o.other && spot(p.o.other)?.floor === spot(id)?.floor ? p.o.other : 'landing';
      const rule = r?.kind === 'kitchen' || r?.kind === 'utility' ? 'kitchen' : r?.kind === 'bath' ? 'bath' : p.o.type === 'balcony' ? 'balcony' : 'zones';
      const who = p.o.type === 'balcony' ? to : id, other = p.o.type === 'balcony' ? id : to;
      add(rule, [who, other], fill(words(rule, 'door'), name(who), name(other)));
      continue;
    }
    const rule = r?.kind === 'kitchen' ? 'kitchen' : r?.kind === 'bath' || r?.kind === 'utility' ? 'bath' : 'light';
    add(rule, [id], fill(words(rule, 'wall'), name(id)));
  }
  const B = spot('balcony');
  if (B && !openSide(B, rectsOn(l, B.floor).map((x) => x.r).filter((r) => r !== (B as Rect)))) add('balcony', ['balcony'], fill(words('balcony', 'wall'), name('balcony')));
  if (l.stair && !l.added) {
    const from = stairFrom(home), land = landingOf(l.stair), ok = rectsOn(l, 0).some((x) => from.includes(x.id) && shared(land, x.r) >= ST.flight - TOL);
    if (!ok) add('stair', ['stair'], words('stair', 'door'));
  }
  return out;
}

// ---- Moving a room ----

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const meOf = (l: Layout, id: string): Rect | undefined => (id === 'stair' ? l.stair ?? undefined : l.spots.find((s) => s.id === id));
/** The rooms a moved room meets: those on its floor and the stair; for the stair, every floor's. */
function othersOf(l: Layout, id: string, me: Rect): Rect[] {
  const f = id === 'stair' ? -1 : (me as Spot).floor;
  return [...l.spots.filter((s) => s.id !== id && (f < 0 || s.floor === f)), ...(id !== 'stair' && l.stair ? [l.stair] : [])];
}
/** A room (or the stair, on every floor) put at x, y in the frame; with `snap`, its walls jump to the next room's within the rule's reach. */
export function moved(l: Layout, id: string, x: number, y: number, snap = true): Layout {
  const me = meOf(l, id);
  if (!me) return l;
  const others = othersOf(l, id, me);
  let nx = clamp(x, l.frame.x, l.frame.x + l.frame.w - me.w), ny = clamp(y, l.frame.y, l.frame.y + l.frame.h - me.h);
  if (snap) {
    const reach = fig('snap');
    const best = (v: number, len: number, edges: number[]) => {
      let b = v, d = reach + TOL;
      for (const e of edges) for (const c of [e, e - len]) if (Math.abs(c - v) < d) { d = Math.abs(c - v); b = c; }
      return b;
    };
    nx = best(nx, me.w, others.flatMap((o) => [o.x, o.x + o.w]));
    ny = best(ny, me.h, others.flatMap((o) => [o.y, o.y + o.h]));
  }
  // A snap never takes the room out of the frame.
  const at = { x: +clamp(nx, l.frame.x, l.frame.x + l.frame.w - me.w).toFixed(4), y: +clamp(ny, l.frame.y, l.frame.y + l.frame.h - me.h).toFixed(4) };
  return id === 'stair' ? { ...l, stair: { ...(l.stair as Stair), ...at } } : { ...l, spots: l.spots.map((s) => (s.id === id ? { ...s, ...at } : s)) };
}
const TURN: Record<Side, Side> = { n: 'e', e: 's', s: 'w', w: 'n' };
/** A room turned a quarter about its middle, its sides kept (so its price too), then snapped. */
export function turned(l: Layout, id: string): Layout {
  const me = meOf(l, id);
  if (!me) return l;
  const cx = me.x + me.w / 2, cy = me.y + me.h / 2, w = me.h, h = me.w;
  const next: Layout = id === 'stair' ? { ...l, stair: { ...(l.stair as Stair), w, h, land: TURN[(l.stair as Stair).land] } } : { ...l, spots: l.spots.map((s) => (s.id === id ? { ...s, w, h } : s)) };
  return moved(next, id, cx - w / 2, cy - h / 2);
}

/**
 * A room moved by an arrow key, `dx` and `dy` metres (the rule's step), stopping at the first wall of another room on its
 * way, so a keyboard brings walls together exactly as a drag's snap does.
 */
export function stepped(l: Layout, id: string, dx: number, dy: number): Layout {
  const me = meOf(l, id);
  if (!me) return l;
  const others = othersOf(l, id, me);
  const stop = (v: number, d: number, len: number, edges: number[]) => {
    if (!d) return v;
    const on = edges.flatMap((e) => [e, e - len]).filter((c) => (d > 0 ? c > v + TOL && c < v + d - TOL : c < v - TOL && c > v + d + TOL));
    return on.length ? (d > 0 ? Math.min(...on) : Math.max(...on)) : v + d;
  };
  return moved(l, id, stop(me.x, dx, me.w, others.flatMap((o) => [o.x, o.x + o.w])), stop(me.y, dy, me.h, others.flatMap((o) => [o.y, o.y + o.h])), false);
}
