/**
 * Where the rooms sit (NEW4, Rahul's points 5 and 6): the estimate's rooms laid out as an Indian home is planned, by the
 * dated rules in `data/layout.json` (rule 13), and checked by the same rules when the user moves a room.
 *
 * The rooms keep the sides the estimate prices (either way round): the plan decides only where each sits, so a move
 * changes the drawing and never the price (CLAUDE.md 12). Rooms are placed in the order a visitor meets them (the passage
 * and foyer, the living and dining, the kitchen beside them, the bedrooms deeper in), each against the room its door opens
 * into, by a small beam search that keeps the outline compact and every room that needs light on an outside wall.
 *
 * A flat and a house differ (Rahul, 27-11-2026: "for high rise flats the design would be different than a multistorey
 * house"). A flat in a block opens off the building's lobby: its front door is on that side, no room reaches past it and
 * no window opens onto it, and a bathroom may vent to the building's ventilation shaft. A house stands free, open on every
 * side, its stair in the shared space and each upper floor standing over the floor below.
 */
import RULES from './data/layout.json';
import { R } from './architect-rules';
import type { Opening, Room } from './architect';

export interface LayoutRule { id: string; rule: string; src: string[]; why: string; [say: string]: string | string[] }
interface Fig { value: number; src: string[]; why: string }
export const LAYOUT = RULES as unknown as {
  date: string; order: { value: string[]; src: string[]; why: string }; rules: LayoutRule[];
  figures: Record<'jamb' | 'open' | 'openSide' | 'snap' | 'step' | 'bigStep' | 'margin' | 'overhang', Fig>;
};
const fig = (k: keyof typeof LAYOUT.figures) => LAYOUT.figures[k].value;
const words = (id: string, key: string) => LAYOUT.rules.find((r) => r.id === id)?.[key] as string;

export interface Rect { x: number; y: number; w: number; h: number }
/** A room where it sits: its floor (0 the ground floor, or a flat's only one) and its rectangle in metres. An open terrace
 * is the roof of the floor below left open, which need not be a rectangle: its `parts` are the pieces, the rectangle round them. */
export interface Spot extends Rect { id: string; floor: number; parts?: Rect[] }
/** The pieces of a room's floor: its rectangle, or an open terrace's parts. */
export const partsOf = (s: Spot | Rect): Rect[] => (s as Spot).parts ?? [s];
export type Side = 'n' | 's' | 'e' | 'w';
/** The stair, at the same place on every floor: its well, and the side its floor landing is on. */
export interface Stair extends Rect { land: Side }
/** The plan: the rooms on their floors, the stair (a house only) and the lift's well beside it (a house of five floors), the frame the rooms may be moved in, and a flat's lobby:
 * the line of its front wall (y), the building's lobby or corridor beyond it; null for a house. */
export interface Layout { floors: number; added: boolean; spots: Spot[]; stair: Stair | null; frame: Rect; lobby: number | null; lift?: Rect | null }
/** What the plan is of: the estimate's rooms and openings, a new house's floors (none for a flat or a renovation), and
 * whether it is a flat in a block, which opens off the building's lobby (absent: a house). */
export interface Home { rooms: Room[]; openings: Opening[]; house: { floors: number; added: boolean; lift?: boolean } | null; flat?: boolean }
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

/**
 * The lift's well, at the same place on every floor: beside the stair at its landing's end, the door on the landing, the
 * well's depth away from the stair (EST-G4). One hand, so a plan turned keeps it: with the landing to the north it stands east.
 */
const LIFT = R.house.lift;
export function liftOf(s: Stair): Rect {
  if (s.land === 'n') return { x: s.x + s.w, y: s.y, w: LIFT.d, h: LIFT.w };
  if (s.land === 'e') return { x: s.x + s.w - LIFT.w, y: s.y + s.h, w: LIFT.w, h: LIFT.d };
  if (s.land === 's') return { x: s.x - LIFT.d, y: s.y + s.h - LIFT.w, w: LIFT.d, h: LIFT.w };
  return { x: s.x, y: s.y - LIFT.d, w: LIFT.w, h: LIFT.d };
}
/** The stair or the lift: the house's core, fixed through the floors, never a room. */
const core = (id: string) => id === 'stair' || id === 'lift';

const nameOf = (r: Room | undefined, id: string) => {
  if (id === 'landing') return 'the stair’s landing';
  if (id === 'stair') return 'the stair';
  if (id === 'lift') return 'the lift';
  const n = (r?.name ?? id).replace(/\s*\(.*\)$/, '');
  return /\d/.test(n) ? n : `the ${n.toLowerCase()}`;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t: string, room: string, other = '') => t.replace('{Room}', cap(room)).replace('{room}', room).replace('{other}', other);

// ---- Which floor each room is on ----

/**
 * A house's rooms on its floors, as the estimate sized them (D-UX-396): each floor's rooms fill that floor, the shared rooms
 * on the entrance floor, the bedrooms above, a floor with no room an open terrace. A flat, or a house being redone, is one floor.
 */
export function floorsOf(home: Home): Map<string, number> {
  const n = home.house?.floors ?? 1;
  return new Map(home.rooms.map((r) => [r.id, n > 1 ? Math.min(n - 1, Math.max(0, r.floor ?? 0)) : 0]));
}
/** A balcony hung off a wall, which may reach past the floor below; not a floor's open terrace, which stands on it (D-UX-396). */
const hung = (r: Room | undefined) => r?.kind === 'balcony' && !r.id.startsWith('terrace-');
/**
 * Whether the front door opens straight onto the outside: a house without a sit-out, new or redone. A new house's opens
 * onto its sit-out (D-UX-396), a flat's onto the building's lobby, new floors' onto the stair.
 */
const frontOut = (home: Home) => !home.house?.added && !home.flat && !home.openings.some((o) => o.type === 'main' && o.other);

/** The living and dining, or a 1RK's one room, which is its living room. */
const livingOf = (home: Home): Room | undefined => {
  const beds = home.rooms.filter((r) => r.kind === 'bedroom');
  return home.rooms.find((r) => r.kind === 'living') ?? (beds.length === 1 ? beds[0] : undefined);
};
/**
 * A room that may open off the living and dining where the passage has no wall left (the hall rule): a bedroom, the study,
 * the store, a common bathroom; and a 1RK's kitchen, which opens off its room (a room and kitchen).
 */
const hallable = (r: Room | undefined, home: Home) => !!r && r.id !== livingOf(home)?.id
  && (['bedroom', 'study', 'store'].includes(r.kind) || (r.kind === 'bath' && r.of === null) || (r.kind === 'kitchen' && !home.rooms.some((x) => x.kind === 'living')));

/**
 * Upstairs in a house, the bedroom a shared bathroom may open off where the landing has no wall left (the hall rule): the
 * one bedroom on its floor with no bathroom of its own, whose bathroom it then is in all but name.
 */
function sharedWith(r: Room | undefined, home: Home, floor: (id: string) => number | undefined): string | null {
  if (!r || r.kind !== 'bath' || r.of !== null || !home.house || !floor(r.id)) return null;
  const beds = home.rooms.filter((b) => b.kind === 'bedroom' && floor(b.id) === floor(r.id) && !home.rooms.some((x) => x.of === b.id));
  return beds.length === 1 ? beds[0].id : null;
}

/** The shared rooms a house's stair may rise from: the passage and the living room, or a 1RK's one room, which is its living room. */
export function stairFrom(home: Home): string[] {
  const living = livingOf(home);
  return ['passage', ...(living ? [living.id] : [])];
}

// ---- What each room needs ----

const jamb = () => fig('jamb');
/** The room a room's door opens into (the living room is open to the passage, the balcony hangs off the living room, an upper floor's rooms open off its passage), and how much wall the two must share. */
function joinsOf(r: Room, home: Home, floor: Map<string, number>): { to: string[]; c: number; hall: boolean } | null {
  const f = floor.get(r.id) ?? 0, on = (id: string) => home.rooms.some((x) => x.id === id && (floor.get(x.id) ?? 0) === f);
  if (r.kind === 'living') return on('passage') ? { to: ['passage'], c: fig('open'), hall: false } : null;
  // An upper floor's passage is open to the stair's landing; new floors' first passage has the front door onto it.
  if (r.kind === 'passage') return f > 0 ? { to: ['landing'], c: ST.flight, hall: false } : home.house?.added ? { to: ['landing'], c: R.openings.main.w / 1000 + 2 * jamb(), hall: false } : null;
  // A balcony off the room its door opens from; a new house's sit-out off the passage, through the front door; an open terrace off its floor's passage.
  if (r.kind === 'balcony') {
    const o = home.openings.find((x) => (x.type === 'balcony' || x.type === 'main') && x.other === r.id);
    return o ? { to: [o.room], c: o.w + 2 * jamb(), hall: false } : null;
  }
  const o = home.openings.find((x) => x.room === r.id && x.door && x.type !== 'main' && x.type !== 'balcony');
  if (!o) return null;
  const c = o.w + 2 * jamb();
  if (o.other && on(o.other)) {
    const lv = livingOf(home), hall = o.other === 'passage' && hallable(r, home) && !!lv && on(lv.id);
    if (f > 0 && home.house && home.rooms.find((x) => x.id === o.other)?.kind === 'passage') return { to: [o.other, 'landing'], c, hall: true };
    return { to: hall ? [o.other, (lv as Room).id] : [o.other], c, hall };
  }
  const bed = sharedWith(r, home, (id) => floor.get(id));
  return f > 0 || home.house?.added ? { to: ['landing', ...(bed ? [bed] : [])], c, hall: !!bed } : null;
}
/** Whether a room's ventilator may open onto the building's ventilation shaft rather than an outside wall: a flat's bathroom. */
const shafted = (r: Room | undefined, home: Home) => !!home.flat && r?.kind === 'bath';
/** The openings a room needs on an outside wall: its windows and ventilators, and a house's front door where no sit-out takes it (a flat's is on the lobby). */
const needsOf = (r: Room, home: Home): number[] => [
  // Its windows, and the door onto its balcony: the balcony is open to the air, so that door takes the same wall.
  ...(shafted(r, home) ? [] : home.openings.filter((o) => o.room === r.id && (!o.door || o.type === 'balcony')).map((o) => o.w)),
  ...(r.id === 'passage' && frontOut(home) ? [R.openings.main.w / 1000] : []),
];
/** The building's lobby beyond a flat's front wall at y, below the plan (the entrance at the foot of the page, D-UX-396): everything on the far side, so no wall on it counts as outside. */
const lobbyAt = (y: number): Rect => ({ x: -1e4, y, w: 2e4, h: 1e4 });
/** The width of wall the front door takes, with its jambs. */
const mainNeed = () => R.openings.main.w / 1000 + 2 * fig('jamb');
/** Whether a flat's passage reaches the lobby with room for the front door: its front wall on the lobby line, wide enough. */
const onLobby = (r: Rect, y: number) => near(r.y + r.h, y) && r.w >= mainNeed() - TOL;
/** The part of a room's floor that stands over no room of the floor below, in sq m. */
/**
 * The area of a room standing more than `d` past the walls of the floor below: its part outside every room below grown by
 * `d`, measured exactly by cutting the room along each edge.
 */
function beyond(r: Rect, below: Rect[], d: number): number {
  const rs = below.map((q) => ({ x: q.x - d, y: q.y - d, w: q.w + 2 * d, h: q.h + 2 * d }));
  const cuts = (a: number, b: number, v: number[]) => [...new Set([a, b, ...v.filter((u) => u > a && u < b)])].sort((p, q) => p - q);
  const xs = cuts(r.x, r.x + r.w, rs.flatMap((q) => [q.x, q.x + q.w])), ys = cuts(r.y, r.y + r.h, rs.flatMap((q) => [q.y, q.y + q.h]));
  let out = 0;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (!rs.some((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h)) out += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
  }
  return out;
}
/** Whether a room upstairs stands further past the floor below than a cantilever carries (the stack rule). */
const hangsPast = (r: Rect, below: Rect[]) => beyond(r, below, fig('overhang')) > PAST;
function overhang(r: Rect, below: Rect[]): number {
  const over = below.reduce((t, b) => t + Math.max(0, Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x)) * Math.max(0, Math.min(r.y + r.h, b.y + b.h) - Math.max(r.y, b.y)), 0);
  return Math.max(0, r.w * r.h - over);
}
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

/**
 * The search's weights. The first set lays out most homes; where it leaves a rule broken, the others are tried and the plan
 * breaking fewest kept. The widest beam is tried only up to two floors: on more it took seconds and never kept fewer rules.
 */
interface Tune { beam: number; hog: number; short: number; living: number }
const TUNES: Tune[] = [
  { beam: 16, hog: 2.5, short: 8, living: 1.2 },
  { beam: 32, hog: 2.5, short: 8, living: 1.2 },
  { beam: 24, hog: 4, short: 14, living: 2 },
  { beam: 64, hog: 2.5, short: 14, living: 1.2 },
];
const K_AREA = 0.3, HALL = 8, GAP = 40, HANG = 12, GROUNDS = 6, COVER = 12;
/** The area past a cantilever's reach that is only a drawing's rounding, in sq m. */
const PAST = 0.05;

/** What a floor's search needs to know beyond its rooms: the estimate's rooms, the home, the rooms whose doors open onto the passage or landing. */
interface Ctx { rooms: Map<string, Room>; home: Home; children: Set<string>; hub: string | null; t: Tune; below: Rect[] | null; cover: Rect[] | null }
const landingIn = (s: { ids: string[]; rs: Rect[]; land: Side | null }) => { const i = s.ids.indexOf('stair'); return i >= 0 && s.land ? landingOf({ ...s.rs[i], land: s.land }) : null; };
/** The length of the stretches a door fits in: a bathroom's, the narrowest, with its jambs. */
const usable = (iv: Iv[]) => iv.reduce((t, [p, q]) => (q - p >= R.openings.bath.w / 1000 + 2 * jamb() - TOL ? t + q - p : t), 0);
/** The hub's wall left for doors: the passage's free wall, or the landing's three open sides (its fourth faces the flights). */
function hubFree(s: { ids: string[]; rs: Rect[]; land: Side | null }, hub: string | null, lobby: Rect | null = null): number {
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
  // A flat's passage keeps its front wall for the front door: no room's door opens onto the lobby.
  return i < 0 ? Infinity : wallsOf(s.rs[i]).reduce((t, w) => t + usable(freeOf(w, lobby ? [...others, lobby] : others)), 0);
}

/** One floor laid out: its rooms in the lived-in order, each against the room its door opens into; the stair, where fixed, first. */
function layFloor(items: Item[], ctx: Ctx, start: { ids: string[]; rs: Rect[]; land: Side | null }): State;
function layFloor(items: Item[], ctx: Ctx, start: { ids: string[]; rs: Rect[]; land: Side | null }, k: number): State[];
function layFloor(items: Item[], ctx: Ctx, start: { ids: string[]; rs: Rect[]; land: Side | null }, k = 0): State | State[] {
  const base: State = {
    ...start, fail: [], loose: 0, bad: 0, score: 0, pen: 0, perim: start.rs.reduce((t, r) => t + 2 * (r.w + r.h), 0), free: hubFree(start, ctx.hub, lobbyOf(ctx)),
    box: [Math.min(Infinity, ...start.rs.map((r) => r.x)), Math.min(Infinity, ...start.rs.map((r) => r.y)), Math.max(-Infinity, ...start.rs.map((r) => r.x + r.w)), Math.max(-Infinity, ...start.rs.map((r) => r.y + r.h))],
  };
  let beam: State[] = [base];
  items.forEach((it, k) => {
    // The doors still to open onto the hub, and the front door on its outside wall: wall the hub must keep.
    const owed = items.slice(k + 1).filter((x) => x.to[0] === ctx.hub).reduce((t, x) => t + x.c, 0)
      + (ctx.hub === 'passage' && frontOut(ctx.home) ? mainNeed() : 0);
    // On a house's upper floor a room stands over the floor below: a spot past it is tried only when no spot over it is left.
    const hangs = (r: Rect) => !!ctx.below && !it.stair && !hung(ctx.rooms.get(it.id)) && hangsPast(r, ctx.below);
    const expand = (loose: boolean, past = false): State[] => {
      const next: State[] = [];
      for (const s of beam) {
        // Lined up with the rooms placed, and with the walls of the floor below or above.
        const at = [...s.rs, ...(ctx.below ?? []), ...(ctx.cover ?? [])];
        const xs = [...new Set(at.flatMap((r) => [r.x, r.x + r.w]))], ys = [...new Set(at.flatMap((r) => [r.y, r.y + r.h]))];
        const shapes: { w: number; h: number; land: Side | null }[] = it.stair
          ? [{ w: ST.w, h: ST.l, land: 'n' }, { w: ST.w, h: ST.l, land: 's' }, { w: ST.l, h: ST.w, land: 'w' }, { w: ST.l, h: ST.w, land: 'e' }]
          : near(it.w, it.h) ? [{ w: it.w, h: it.h, land: null }] : [{ w: it.w, h: it.h, land: null }, { w: it.h, h: it.w, land: null }];
        // A room with no door rule (a flat's living room with no passage), or one whose door finds no wall, sits against any room placed.
        const any = loose || it.to.length === 0;
        const parents: (Rect | null)[] = s.ids.length === 0 ? [null]
          : any ? s.rs.filter((_, i) => !core(s.ids[i]))
          : it.to.map((t) => (t === 'landing' ? landingIn(s) : s.rs[s.ids.indexOf(t)] ?? null));
        const need = any ? Math.min(it.c || fig('open'), fig('open')) : it.c;
        const tried = new Set<string>();
        parents.forEach((P, pi) => {
          if (s.ids.length && !P) return;
          for (const sh of shapes) {
            const cands = P ? around(P, sh.w, sh.h, it.stair ? ST.flight : need, xs, ys) : [{ x: 0, y: ctx.home.flat ? -sh.h : 0, w: sh.w, h: sh.h }];
            for (const r of cands) {
              // The same spot reached from another room is the same plan; the first room tried is the one its rule prefers.
              const key = `${r.x.toFixed(3)},${r.y.toFixed(3)},${r.w.toFixed(3)},${sh.land}`;
              if (tried.has(key)) continue;
              tried.add(key);
              if (s.rs.some((o) => overlaps(o, r))) continue;
              // A flat's rooms stay on its side of the front wall: the first room placed (the passage) is on it, at y = 0, the lobby below.
              if (ctx.home.flat && r.y + r.h > TOL) continue;
              if (!past && hangs(r)) continue;
              if (it.stair && P && shared(landingOf({ ...r, land: sh.land as Side }), P) < ST.flight - TOL) continue;
              if (P && !it.stair && shared(r, P) < need - TOL) continue;
              // A house with a lift takes the lift's well with the stair's, beside the landing.
              const well = it.stair && ctx.home.house?.lift ? liftOf({ ...r, land: sh.land as Side }) : null;
              if (well && s.rs.some((o) => overlaps(o, well))) continue;
              const g = grow(s, it, r, sh.land, (!any && pi > 0 && it.hall ? HALL : 0), loose ? 1 : 0, owed, ctx);
              next.push(well ? grow(g, { ...it, id: 'lift' }, well, sh.land, 0, 0, owed, ctx) : g);
            }
          }
        });
      }
      return next;
    };
    let next = expand(false);
    if (!next.length) next = expand(true);
    if (!next.length && ctx.below) next = expand(false, true);
    if (!next.length && ctx.below) next = expand(true, true);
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
  beam.sort((a, b) => a.bad - b.bad || a.score - b.score);
  return k ? beam.slice(0, k) : beam[0];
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
    if (c <= 0 || s.ids[i] !== ctx.hub || it.stair) continue;
    // Wall of the passage taken by a room that does not open onto it, or by one past its door and the passage's width: the
    // doors still to come need it, and the living room opens off the foyer's end rather than along the whole passage.
    const P = s.rs[i];
    hog += ctx.children.has(it.id) ? Math.max(0, c - Math.max(it.c, Math.min(P.w, P.h))) * (ctx.rooms.get(it.id)?.kind === 'living' ? ctx.t.living : 0.4) : c;
  }
  const box: State['box'] = [Math.min(s.box[0], r.x), Math.min(s.box[1], r.y), Math.max(s.box[2], r.x + r.w), Math.max(s.box[3], r.y + r.h)];
  const W = box[2] - box[0], H = box[3] - box[1], long = Math.max(W, H) / Math.max(Math.min(W, H), EPS);
  // Only the new room and the rooms it touches can lose outside wall.
  const fail = new Set(s.fail), lob = lobbyOf(ctx);
  for (let i = 0; i < rs.length; i++) {
    if (i < s.rs.length && shared(r, s.rs[i]) <= 0) continue;
    const room = ctx.rooms.get(ids[i]);
    if (!room) continue;
    // A window may look onto the balcony, which is open to the air; none onto a flat's lobby.
    const ok = room.kind === 'balcony' ? openSide(rs[i], lob ? [...rs, lob] : rs)
      : takes(freeOfRoom(rs[i], [...rs.filter((_, k) => ctx.rooms.get(ids[k])?.kind !== 'balcony'), ...(lob ? [lob] : [])]), needsOf(room, ctx.home))
        && (!lob || room.kind !== 'passage' || onLobby(rs[i], 0));
    if (ok) fail.delete(ids[i]); else fail.add(ids[i]);
  }
  // The hub's free wall changes only when the room touches it (or is it, or moves the landing).
  const hubAt = ctx.hub === 'landing' ? landingIn(s) : ctx.hub ? s.rs[s.ids.indexOf(ctx.hub)] : undefined;
  const free = !ctx.hub || (hubAt && !it.stair && it.id !== ctx.hub && shared(r, hubAt) <= 0) ? s.free : hubFree({ ids, rs, land: it.stair ? land : s.land }, ctx.hub, lob);
  const short = Math.max(0, owed - free);
  // A house's ground floor laid under its first upper floor: that floor's rooms each stand over rooms of this one.
  const uncover = ctx.cover ? ctx.cover.reduce((t, c) => t + overhang(c, rs), 0) : 0;
  // An upper floor's room standing past the floor below: walls and columns no longer run straight down.
  const pen = s.pen + ctx.t.hog * hog + extra + (ctx.below && !it.stair && !hung(ctx.rooms.get(it.id)) ? HANG * overhang(r, ctx.below) : 0);
  const lose = s.loose + loose;
  return {
    ids, rs, land: it.stair ? land : s.land, fail: [...fail], loose: lose, bad: fail.size + lose, perim, pen, free, box,
    score: perim + K_AREA * W * H + (long > 2.2 ? (long - 2.2) * 6 : 0) + pen + ctx.t.short * short + COVER * uncover,
  };
}

/** A flat's lobby in the search: below y = 0, the front wall of the passage placed first. */
const lobbyOf = (ctx: Ctx): Rect | null => (ctx.home.flat ? lobbyAt(0) : null);
const fixedAt = (st: Stair, lift: Rect | null = null) => ({ ids: lift ? ['stair', 'lift'] : ['stair'], rs: [{ x: st.x, y: st.y, w: st.w, h: st.h }, ...(lift ? [lift] : [])], land: st.land });
/** Every floor laid out with one set of weights, the stair fixed through them, all moved so the rooms start at the frame's margin. */
function lay(items: Item[][], home: Home, rooms: Map<string, Room>, children: Set<string>, stair: boolean, n: number, t: Tune, down: boolean): Layout {
  const ctx = (f: number, below: Rect[] | null, cover: Rect[] | null = null): Ctx => ({ rooms, home, children, t, below, cover, hub: items[f].find((x) => rooms.get(x.id)?.kind === 'passage')?.id ?? (stair ? 'landing' : null) });
  const wellAt = (s: Stair | null) => (s && home.house?.lift ? liftOf(s) : null);
  const start = home.house?.added ? fixedAt({ x: 0, y: 0, w: ST.w, h: ST.l, land: 's' }) : { ids: [], rs: [], land: null };
  // Each upper floor over the floor below it (an extension's first new floor stands on the house, not drawn). The stair
  // fixes where the upper floors can go, so the best few ground floors are each tried, and the one whose upper floors
  // keep their rules and stand best over it is kept.
  const upper = (first: State) => {
    const si = first.ids.indexOf('stair'), st: Stair | null = si >= 0 ? { ...first.rs[si], land: first.land as Side } : null;
    const floors = [first];
    for (let f = 1; f < items.length; f++) floors.push(layFloor(items[f], ctx(f, floors[f - 1].rs), fixedAt(st as Stair, wellAt(st))));
    const cost = floors.reduce((t, s, f) => t + 1e3 * s.bad + (f ? s.ids.reduce((u, id, i) => u + (core(id) || hung(rooms.get(id)) ? 0 : overhang(s.rs[i], floors[f - 1].rs)), 0) : 0), 0);
    return { floors, st, cost };
  };
  let floors: State[], st: Stair | null;
  if (down) {
    // A new house of more than one floor is laid from its first upper floor down. That floor's rooms all open off the
    // stair's landing, so the stair stands in their midst; the floors above stand over it; and the ground floor, the
    // largest, is laid last under it, its foyer at the stair's foot.
    const s0: Stair = { x: 0, y: 0, w: ST.w, h: ST.l, land: 's' };
    const ups = [layFloor(items[1], ctx(1, null), fixedAt(s0, wellAt(s0)))];
    for (let f = 2; f < items.length; f++) ups.push(layFloor(items[f], ctx(f, ups[f - 2].rs), fixedAt(s0, wellAt(s0))));
    const cover = ups[0].rs.filter((_, i) => !core(ups[0].ids[i]) && !hung(rooms.get(ups[0].ids[i])));
    const ground = items[0].filter((x) => !x.stair).map((x, i) => (i === 0 ? { ...x, to: ['landing'], c: ST.flight } : x));
    floors = [layFloor(ground, ctx(0, null, cover), fixedAt(s0, wellAt(s0))), ...ups];
    st = s0;
  } else {
    const tries = items.length > 1 ? layFloor(items[0], ctx(0, null), start, GROUNDS).map(upper) : [upper(layFloor(items[0], ctx(0, null), start))];
    ({ floors, st } = tries.reduce((a, b) => (b.cost < a.cost - TOL ? b : a)));
  }
  const spots: Spot[] = floors.flatMap((s, f) => s.ids.map((id, i) => ({ id, floor: f, ...s.rs[i] })).filter((p) => !core(p.id)));
  const lift = wellAt(st), all: Rect[] = [...spots, ...(st ? [st] : []), ...(lift ? [lift] : [])];
  const m = fig('margin'), x0 = Math.min(...all.map((r) => r.x)) - m, y0 = Math.min(...all.map((r) => r.y)) - m;
  const sh = <T extends Rect>(r: T): T => ({ ...r, x: r.x - x0, y: r.y - y0 });
  const W = Math.max(...all.map((r) => r.x + r.w)) - x0 + m, H = Math.max(...all.map((r) => r.y + r.h)) - y0 + m;
  return { floors: n, added: !!home.house?.added, spots: spots.map(sh), stair: st ? sh(st) : null, frame: { x: 0, y: 0, w: W, h: H }, lobby: home.flat ? -y0 : null, ...(lift ? { lift: sh(lift) } : {}) };
}

/** Rectangles covering what of the rectangles `B` none of `T` covers: cells of the grid of their edges, merged into strips along x, then down. */
function leftover(B: Rect[], T: Rect[]): Rect[] {
  const grid = (v: number[]) => v.sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > TOL);
  const xs = grid([...B, ...T].flatMap((r) => [r.x, r.x + r.w])), ys = grid([...B, ...T].flatMap((r) => [r.y, r.y + r.h]));
  const inside = (r: Rect, x: number, y: number) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
  const out: Rect[] = [];
  let prev: Rect[] = [];
  for (let j = 0; j + 1 < ys.length; j++) {
    const cy = (ys[j] + ys[j + 1]) / 2, row: Rect[] = [];
    for (let i = 0; i + 1 < xs.length; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      if (!B.some((r) => inside(r, cx, cy)) || T.some((r) => inside(r, cx, cy))) continue;
      const last = row[row.length - 1];
      if (last && near(last.x + last.w, xs[i])) last.w = xs[i + 1] - last.x;
      else row.push({ x: xs[i], y: ys[j], w: xs[i + 1] - xs[i], h: ys[j + 1] - ys[j] });
    }
    prev = row.map((r) => { const p = prev.find((q) => near(q.x, r.x) && near(q.w, r.w) && near(q.y + q.h, r.y)); if (p) { p.h += r.h; return p; } out.push(r); return r; });
  }
  // A sliver from the rounding of the rooms below is no floor.
  return out.filter((r) => Math.min(r.w, r.h) > fig('step') - TOL);
}
/**
 * Each open terrace as what it is: the roof of the floor below, its rooms, passage and stair, less what stands on it (its
 * passage and the stair). Its area is then its floor's share, as priced (D-UX-396). Worked again after any room is moved.
 */
export function roofed(l: Layout): Layout {
  if (!l.spots.some((s) => s.id.startsWith('terrace-'))) return l;
  let spots = l.spots;
  for (let f = 1; f < l.floors; f++) {
    const t = spots.find((s) => s.floor === f && s.id.startsWith('terrace-'));
    if (!t) continue;
    const st = [...(l.stair ? [l.stair as Rect] : []), ...(l.lift ? [l.lift] : [])];
    const parts = leftover([...spots.filter((s) => s.floor === f - 1 && s.id !== 'balcony').flatMap(partsOf), ...st], [...spots.filter((s) => s.floor === f && s !== t).flatMap(partsOf), ...st]);
    if (!parts.length) continue;
    const x = Math.min(...parts.map((r) => r.x)), y = Math.min(...parts.map((r) => r.y));
    const box = { x, y, w: Math.max(...parts.map((r) => r.x + r.w)) - x, h: Math.max(...parts.map((r) => r.y + r.h)) - y };
    spots = spots.map((s) => (s === t ? { ...s, ...box, parts } : s));
  }
  return { ...l, spots };
}
/** The plan turned a quarter clockwise (q = 1), half round (2) or a quarter anticlockwise (3) in its frame: each room keeps its sides. */
function rotated(l: Layout, q: number): Layout {
  const { w: W, h: H } = l.frame;
  const at = <T extends Rect>(r: T): T => q === 1 ? { ...r, x: H - r.y - r.h, y: r.x, w: r.h, h: r.w } : q === 2 ? { ...r, x: W - r.x - r.w, y: H - r.y - r.h } : { ...r, x: r.y, y: W - r.x - r.w, w: r.h, h: r.w };
  let land = l.stair?.land as Side;
  for (let i = 0; i < q; i++) land = TURN[land];
  return { ...l, spots: l.spots.map((s) => (s.parts ? { ...at(s), parts: s.parts.map(at) } : at(s))), stair: l.stair ? { ...at(l.stair), land } : null, frame: q === 2 ? l.frame : { x: 0, y: 0, w: H, h: W }, ...(l.lift ? { lift: at(l.lift) } : {}) };
}
/**
 * A house turned so its entrance faces the foot of the page, the road side, where it is drawn (NEW4 review, D-UX-396:
 * "the entrance to the flat or house is not shown"): a new house's sit-out, open to the road, or the front door. A flat's lobby is already there; new floors are entered
 * from the stair, so they stay as laid.
 */
/**
 * The side of a new house's sit-out that meets the road: of the sides with the road in sight over most of their length (no
 * room of the floor anywhere beyond, on a 5 cm grid), the longest; with none, the one with the most in sight.
 */
function roadSide(l: Layout, S: Spot): { w: Wall; ok: boolean } {
  const others = rectsOn(l, S.floor).filter((x) => x.id !== S.id).map((x) => x.r);
  const seen = (w: Wall) => {
    let n = 0;
    for (let u = w.from + 0.025; u < w.to; u += 0.05)
      if (!others.some((r) => (w.horiz ? r.x < u && r.x + r.w > u && (w.inside < 0 ? r.y >= w.at - TOL : r.y + r.h <= w.at + TOL) : r.y < u && r.y + r.h > u && (w.inside < 0 ? r.x >= w.at - TOL : r.x + r.w <= w.at + TOL)))) n++;
    return n * 0.05;
  };
  const ws = wallsOf(S).map((w) => ({ w, s: seen(w), ok: seen(w) >= fig('openSide') * (w.to - w.from) - 0.05 }));
  const good = ws.filter((x) => x.ok);
  const pick = (good.length ? good : ws).reduce((a, b) => ((good.length ? b.w.to - b.w.from > a.w.to - a.w.from + TOL : b.s > a.s + TOL) ? b : a));
  return { w: pick.w, ok: pick.ok };
}

function facing(l: Layout, home: Home): Layout {
  if (home.flat || home.house?.added) return l;
  // A new house's sit-out meets the road along its most open side: that side goes to the foot of the page.
  const S = l.spots.find((s) => home.openings.some((o) => o.type === 'main' && o.other === s.id));
  if (S) {
    const w = roadSide(l, S).w, out = -w.inside;
    const q = w.horiz ? (out > 0 ? 0 : 2) : out > 0 ? 1 : 3;
    return q ? rotated(l, q) : l;
  }
  for (let k = 0; k < 3; k++) {
    const m = openingsAt(l, home).find((p) => p.o.type === 'main');
    if (!m) return l;
    // The door's outward side: away from its room, across the wall.
    const out = -m.wall.inside, q = m.wall.horiz ? (out > 0 ? 0 : 2) : out > 0 ? 1 : 3;
    if (!q) return l;
    l = rotated(l, q);
  }
  return l;
}

/** The plan with each open terrace on its floor, to be roofed over the floor below. */
const withTerraces = (l: Layout, home: Home, floor: Map<string, number>): Layout => {
  const ts = home.rooms.filter((r) => r.id.startsWith('terrace-'));
  return ts.length ? { ...l, spots: [...l.spots, ...ts.map((r) => ({ id: r.id, floor: floor.get(r.id) ?? 0, x: 0, y: 0, w: r.l, h: r.b }))] } : l;
};

const cache = new Map<string, Layout>();
/**
 * The plan the estimate's rooms are drawn in: each floor laid out by the rules, the stair (a new house or new floors) at the
 * same place on every floor, all moved so the rooms start at the frame's margin.
 */
export function layoutOf(home: Home): Layout {
  const key = JSON.stringify([home.rooms.map((r) => [r.id, r.kind, r.of, +r.l.toFixed(3), +r.b.toFixed(3)]), home.house, !!home.flat]);
  const hit = cache.get(key);
  if (hit) return hit;
  const floor = floorsOf(home), rooms = new Map(home.rooms.map((r) => [r.id, r])), n = home.house?.floors ?? 1, stair = !!home.house;
  const order = LAYOUT.order.value, done = new Set<string>();
  const items: Item[][] = Array.from({ length: n }, () => []);
  const push = (r: Room) => {
    if (done.has(r.id)) return;
    done.add(r.id);
    // An open terrace is not placed: it is the roof left over (roofed).
    if (r.id.startsWith('terrace-')) return;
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
  const children = new Set(home.rooms.filter((r) => rooms.get(joinsOf(r, home, floor)?.to[0] ?? '')?.kind === 'passage' || r.kind === 'living').map((r) => r.id));
  // A new house of more than one floor is laid from its first floor down, and where that leaves a rule broken, also
  // from the ground floor up; the plan that keeps the most rules is kept.
  let best: Layout | null = null, fewest = Infinity;
  const ways = n > 1 && !home.house?.added ? [true, false] : [false];
  search: for (const t of TUNES.filter((x) => x.beam < 64 || n <= 2)) for (const down of ways) {
    const l = roofed(withTerraces(lay(items, home, rooms, children, stair, n, t, down), home, floor));
    const k = check(l, home).length;
    if (k < fewest) { best = l; fewest = k; }
    if (!k) break search;
  }
  const out = facing(best as Layout, home);
  if (cache.size > 40) cache.clear();
  cache.set(key, out);
  return out;
}

// ---- Openings, and the rules checked ----

const rectsOn = (l: Layout, f: number): { id: string; r: Rect }[] => [...l.spots.filter((s) => s.floor === f).flatMap((s) => partsOf(s).map((r) => ({ id: s.id, r }))), ...(l.stair ? [{ id: 'stair', r: l.stair as Rect }] : []), ...(l.lift ? [{ id: 'lift', r: l.lift }] : [])];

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
  const living = livingOf(home);
  for (const o of doors) {
    const A = spot(o.room);
    if (!A) continue;
    const f = A.floor, others = rectsOn(l, f).filter((x) => x.id !== o.room), need = o.w + 2 * jamb();
    let targets: { id: string; r: Rect }[] = [];
    if (o.type === 'main') {
      if (l.added && l.stair) targets = [{ id: 'landing', r: landingOf(l.stair) }];
      // A new house's front door opens from the passage onto its sit-out (D-UX-396).
      else if (o.other && spot(o.other)) targets = [{ id: o.other, r: spot(o.other) as Rect }];
      else {
        // On an outside wall of the passage, the stretch nearest the living room: the foyer end.
        const L = living ? spot(living.id) : undefined, mid = L && L.floor === f ? [L.x + L.w / 2, L.y + L.h / 2] : [A.x, A.y];
        // A flat's front door opens off the building's lobby: only the passage's wall on the lobby line will do.
        const free = wallsOf(A).filter((s) => l.lobby === null || (s.horiz && near(s.at, l.lobby))).flatMap((s) => cut(f, s, freeOf(s, others.map((x) => x.r))).map((iv) => ({ s, iv }))).filter((c) => c.iv[1] - c.iv[0] >= need - TOL);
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
      // Upstairs, the passage and the stair's landing are one space: a room may open off either.
      const want = o.type === 'balcony' ? [o.other as string] : o.other && f2(o.other) === f ? [o.other, ...(o.other === 'passage' && hallable(home.rooms.find((r) => r.id === o.room), home) && living && f2(living.id) === f ? [living.id] : []), ...(f > 0 && l.stair && kinds.get(o.other) === 'passage' ? ['landing'] : [])] : l.stair ? ['landing', ...[sharedWith(home.rooms.find((r) => r.id === o.room), home, f2)].filter((x): x is string => !!x)] : [];
      targets = want.flatMap((id) => (id === 'landing' ? [{ id, r: landingOf(l.stair as Stair) }] : spot(id) && f2(id) === f ? partsOf(spot(id) as Spot).map((r) => ({ id, r })) : []));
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
  // Each room's windows and ventilators together, on its free outside wall (never on a flat's lobby): the widest first, each
  // on the stretch with most room left, then spread evenly along it. A flat's bathroom with no outside wall vents to the
  // building's shaft, drawn at its far corner.
  const lob = l.lobby === null ? [] : [lobbyAt(l.lobby)];
  for (const A of l.spots) {
    const os = home.openings.filter((x) => !x.door && x.room === A.id).sort((p, q) => q.w - p.w);
    if (!os.length) continue;
    const f = A.floor, others = [...rectsOn(l, f).filter((x) => x.id !== A.id && kinds.get(x.id) !== 'balcony').map((x) => x.r), ...lob];
    const runs = wallsOf(A).flatMap((s) => cut(f, s, freeOf(s, others)).map((iv) => ({ s, iv, left: iv[1] - iv[0], got: [] as Opening[] })));
    for (const o of os) {
      const run = runs.filter((c) => c.left >= o.w + 2 * jamb() - TOL).sort((p, q) => q.left - p.left)[0];
      if (run) { run.got.push(o); run.left -= o.w + 2 * jamb(); continue; }
      const s = longest(A);
      if (shafted(home.rooms.find((r) => r.id === A.id), home)) { out.push({ o, floor: f, wall: s, a: s.to - jamb() - o.w, onto: 'shaft', ok: true }); continue; }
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
 * that does not open where its rule says, the living room cut off from the foyer, a room without the outside wall its
 * windows need, a balcony closed in, the stair rising from a bedroom; in a flat, a room past the front wall into the
 * lobby; in a house, a room standing past the floor below.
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
  if (l.lobby !== null) for (const s of l.spots) if (s.y + s.h > l.lobby + TOL) add('lobby', [s.id], fill(words('lobby', 'past'), name(s.id)));
  for (const s of l.spots) {
    // A balcony may project: it is cantilevered. An open terrace stands on the floor below.
    if (s.floor < 1 || hung(rooms.get(s.id)) || s.parts) continue;
    const below = rectsOn(l, s.floor - 1).map((x) => x.r);
    if (hangsPast(s, below)) add('stack', [s.id], fill(words('stack', 'past'), name(s.id)));
  }
  const spot = (id: string) => l.spots.find((s) => s.id === id);
  const P = spot('passage'), Lv = spot('living');
  if (P && Lv && P.floor === Lv.floor && shared(P, Lv) < fig('open') - TOL) add('entry', ['living', 'passage'], fill(words('entry', 'open'), name('living')));
  for (const p of openingsAt(l, home)) {
    if (p.ok) continue;
    const r = rooms.get(p.o.room), id = p.o.room;
    if (p.o.type === 'main') { add('entry', ['passage', ...(p.o.other ? [p.o.other] : [])], words('entry', l.added ? 'stairDoor' : l.lobby !== null ? 'lobby' : p.o.other ? 'sitout' : 'door')); continue; }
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
  // Every balcony, the sit-out and each open terrace open to the air along most of a long side.
  for (const B of l.spots.filter((x) => rooms.get(x.id)?.kind === 'balcony' && !x.parts))
    if (!openSide(B, [...rectsOn(l, B.floor).map((x) => x.r).filter((r) => r !== (B as Rect)), ...(l.lobby === null ? [] : [lobbyAt(l.lobby)])])) add('balcony', [B.id], fill(words('balcony', 'wall'), name(B.id)));
  // A new house's sit-out meets the road over most of one side.
  const S = l.lobby === null && !l.added ? l.spots.find((s) => home.openings.some((o) => o.type === 'main' && o.other === s.id)) : undefined;
  if (S && !roadSide(l, S).ok) add('entry', [S.id], words('entry', 'road'));
  if (l.stair && !l.added) {
    const from = stairFrom(home), land = landingOf(l.stair), ok = rectsOn(l, 0).some((x) => from.includes(x.id) && shared(land, x.r) >= ST.flight - TOL);
    if (!ok) add('stair', ['stair'], words('stair', 'door'));
  }
  return out;
}

// ---- Moving a room ----

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const meOf = (l: Layout, id: string): Rect | undefined => (id === 'stair' ? l.stair ?? undefined : l.spots.find((s) => s.id === id && !s.parts));
/** The rooms a moved room meets: those on its floor, the stair and the lift; for the stair, every floor's. */
function othersOf(l: Layout, id: string, me: Rect): Rect[] {
  const f = id === 'stair' ? -1 : (me as Spot).floor;
  return [...l.spots.filter((s) => s.id !== id && (f < 0 || s.floor === f)).flatMap(partsOf), ...(id !== 'stair' && l.stair ? [l.stair, ...(l.lift ? [l.lift] : [])] : [])];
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
  // The lift goes with the stair: it stands at the landing's end.
  const lift = id === 'stair' && l.lift ? { lift: { ...l.lift, x: +(l.lift.x + at.x - me.x).toFixed(4), y: +(l.lift.y + at.y - me.y).toFixed(4) } } : {};
  return roofed(id === 'stair' ? { ...l, stair: { ...(l.stair as Stair), ...at }, ...lift } : { ...l, spots: l.spots.map((s) => (s.id === id ? { ...s, ...at } : s)) });
}
const TURN: Record<Side, Side> = { n: 'e', e: 's', s: 'w', w: 'n' };
/** A room turned a quarter about its middle, its sides kept (so its price too), then snapped. */
export function turned(l: Layout, id: string): Layout {
  const me = meOf(l, id);
  if (!me) return l;
  const cx = me.x + me.w / 2, cy = me.y + me.h / 2, w = me.h, h = me.w;
  const round: Stair | null = id === 'stair' ? { ...(l.stair as Stair), w, h, land: TURN[(l.stair as Stair).land] } : null;
  const next: Layout = round ? { ...l, stair: round, ...(l.lift ? { lift: liftOf(round) } : {}) } : { ...l, spots: l.spots.map((s) => (s.id === id ? { ...s, w, h } : s)) };
  return moved(next, id, cx - w / 2, cy - h / 2);
}

/** The floor area two rooms share, in sq m: none when they only touch. */
const overArea = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/**
 * Two rooms of one floor trading places (NEW4 review, point 9: a room dropped on another): each goes where the other
 * stood, its sides kept, so its price too; turned a quarter where that sits better. Each may take any corner or middle of
 * the other's place, and the two are chosen together: over no room if the sizes allow (the smaller one pressed to the
 * far side, so the larger has room), then against the most wall, so the home stays closed. The rules then say what the
 * trade broke. The stair never trades.
 */
export function swapped(l: Layout, a: string, b: string, home?: Home): Layout {
  const A = l.spots.find((s) => s.id === a), Bs = l.spots.find((s) => s.id === b);
  if (!A || !Bs || a === b || A.floor !== Bs.floor || A.parts || Bs.parts) return l;
  // A bedroom's own bathroom goes with it, the two moved as one block without turning (Rahul's review, 27-11-2026).
  const team = (id: string) => [id, ...(home?.rooms.filter((r) => r.of === id).map((r) => r.id) ?? [])]
    .map((x) => l.spots.find((s) => s.id === x && s.floor === A.floor && !s.parts)).filter((s): s is Spot => !!s);
  const ta = team(a), tb = team(b), ids = new Set([...ta, ...tb].map((s) => s.id));
  const box = (ss: Rect[]): Rect => {
    if (ss.length === 1) return ss[0];
    const x = Math.min(...ss.map((r) => r.x)), y = Math.min(...ss.map((r) => r.y));
    return { x, y, w: Math.max(...ss.map((r) => r.x + r.w)) - x, h: Math.max(...ss.map((r) => r.y + r.h)) - y };
  };
  const rest: Rect[] = [...l.spots.filter((s) => s.floor === A.floor && !ids.has(s.id)).flatMap(partsOf), ...(l.stair ? [l.stair] : []), ...(l.lift ? [l.lift] : [])];
  const F = l.frame;
  // Where a block may go in the other's place: its corners or middle on the slot's, a lone room also turned.
  const spots = (team: Rect[], slot: Rect) => {
    const me = box(team), out: { r: Rect; turn: boolean; ms: Rect[] }[] = [];
    for (const [w, h] of team.length > 1 || near(me.w, me.h) ? [[me.w, me.h]] : [[me.w, me.h], [me.h, me.w]])
      for (const x0 of [slot.x, slot.x + slot.w - w, slot.x + (slot.w - w) / 2]) for (const y0 of [slot.y, slot.y + slot.h - h, slot.y + (slot.h - h) / 2]) {
        const r = { x: clamp(x0, F.x, F.x + F.w - w), y: clamp(y0, F.y, F.y + F.h - h), w, h };
        out.push({ r, turn: w !== me.w, ms: team.length > 1 ? team.map((m) => ({ ...m, x: m.x + r.x - me.x, y: m.y + r.y - me.y })) : [r] });
      }
    return out;
  };
  const sum = (ms: Rect[], f: (r: Rect, o: Rect) => number, os: Rect[]) => ms.reduce((t, m) => t + os.reduce((u, o) => u + f(m, o), 0), 0);
  const score = (x: { ms: Rect[] }) => ({ o: sum(x.ms, overArea, rest), w: sum(x.ms, shared, rest) });
  const as = spots(ta, box(tb)).map((x) => ({ ...x, ...score(x) })), bs = spots(tb, box(ta)).map((x) => ({ ...x, ...score(x) }));
  let best = { a: as[0], b: bs[0] }, cost = Infinity;
  for (const p of as) for (const q of bs) {
    // Over another room costs most; then the wall each stands against; a turn only when it sits better.
    const c = 100 * (p.o + q.o + sum(p.ms, overArea, q.ms)) - (p.w + q.w + sum(p.ms, shared, q.ms)) + 0.05 * (+p.turn + +q.turn);
    if (c < cost - TOL) { cost = c; best = { a: p, b: q }; }
  }
  const at = (r: Rect) => ({ x: +r.x.toFixed(4), y: +r.y.toFixed(4), w: r.w, h: r.h });
  const to = new Map<string, Rect>([...ta.map((m, k) => [m.id, best.a.ms[k]] as const), ...tb.map((m, k) => [m.id, best.b.ms[k]] as const)]);
  return roofed({ ...l, spots: l.spots.map((s) => (to.has(s.id) ? { ...s, ...at(to.get(s.id) as Rect) } : s)) });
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
