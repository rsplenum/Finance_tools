/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics ... the current form of text magma is just going to drive people away"): the rooms as a line
 * plan, each to one scale, with their doors, windows and electrical points; the height as a cut through the home; a new
 * house on its plot. Pure: each drawing is a list of marks in metres, the page's SVG and any paper alike read it.
 *
 * Every figure drawn or written is the engine's (CLAUDE.md 12): the rooms' sides, the openings, the points, the height, the
 * house, the plot, the water. What is ours is only where things sit: the rooms are grouped as their doors join them, a
 * bathroom beside its bedroom, the kitchen beside the living room, the groups packed tight, because how a real home
 * joins them is its own. The page says so under the plan.
 */
import { pointsOf, waterOf, type ArchitectEstimate, type Opening, type Room } from '../../../engine/architect';
import { cityFactor, R } from '../../../engine/architect-rules';
import { FT_PER_M, SQFT_PER_SQM } from '../../../engine/library';
import { inr } from '../../../engine/util';

/** How a mark is painted: the page maps each to its tokens (Drawn.tsx). `room-<kind>` fills a room in its colour on the bar of shares. */
export type Paint = 'wall' | 'line' | 'faint' | 'dash' | 'win' | 'dot' | 'entry' | 'slab' | 'earth' | 'pave' | 'bad' | 'water' | 'person' | 'text' | 'muted' | 'warn' | 'old' | `room-${string}`;
export type Mark =
  | { t: 'rect'; x: number; y: number; w: number; h: number; c: Paint }
  | { t: 'path'; d: string; c: Paint }
  | { t: 'circle'; x: number; y: number; r: number; c: Paint }
  | { t: 'text'; x: number; y: number; s: number; text: string; c: Paint; a?: 'start' | 'middle' | 'end'; b?: boolean };
/** A drawing: its size in metres, the CSS pixels a metre takes at the width it is laid out for (its text is set for that
 * scale), its marks, and what it shows in words for a screen reader. */
export interface Drawing { w: number; h: number; px: number; marks: Mark[]; label: string }
/** The plan in two layouts, a phone's and a wide screen's (switched by CSS, never by state: GOTCHAS, hydration), and its counts. */
export interface PlanDrawings { narrow: Drawing; wide: Drawing; rooms: number; doors: number; windows: number; points: number }
export interface DrawnView {
  plan: PlanDrawings;
  section: Drawing;
  /** A new house on its plot; none for other work. */
  plot?: Drawing;
  /** The sections the work can have, each on or off. */
  sections: { name: string; on: boolean }[];
  /** The city's factor on labour, among the cities the rates have a figure for (1 is their average); none for another city. */
  city: { name: string; factor: number; cities: { name: string; factor: number; on: boolean }[] } | null;
  /** A new house's or an extension's structure by the rules of thumb, for each sq ft built: each material and its amount. */
  thumb?: { what: string; n: number; unit: string }[];
  /** A new house's or an extension's stages for its loan, each its share of the total (0 to 1). */
  stages?: { name: string; share: number }[];
  /** The heights and the plot in the page's unit, as the drawings write them, for the lines above them. */
  words: { height: string; plot?: string };
}

/** The widths, in CSS pixels, each layout is set for: a 390 px phone's column, and the plan's column on a wide screen. */
export const NARROW = 330, WIDE = 640;
const EPS = 1e-6, MAX_PX = 64;
const n3 = (x: number) => String(+x.toFixed(3));
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

// ---- The plan ----

interface Box { r: Room | null; id: string; kind: string; x: number; y: number; w: number; h: number; on?: boolean }
interface Group { root: Room; column: Room[]; below: Room[]; above: Room[] }

/** Who each room opens into: its door's other side; a balcony hangs off the room whose door opens onto it. */
function parentsOf(rooms: Room[], openings: Opening[]): Map<string, string | null> {
  const p = new Map<string, string | null>(rooms.map((r) => [r.id, null]));
  for (const o of openings) {
    if (!o.door || o.type === 'main') continue;
    if (o.type === 'balcony') { if (o.other) p.set(o.other, o.room); } else p.set(o.room, o.other);
  }
  return p;
}

/**
 * The rooms in groups as their doors join them: the living room with the balcony above it and the kitchen (and the utility
 * off it) beside it, a pooja room under it; each bedroom with its own bathrooms beside it; the passage with what opens off
 * it under it. A room whose room is not drawn stands on its own.
 */
function groupsOf(rooms: Room[], openings: Opening[]): Group[] {
  const ids = new Set(rooms.map((r) => r.id)), byId = new Map(rooms.map((r) => [r.id, r])), parent = parentsOf(rooms, openings);
  const own = (r: Room) => ['living', 'bedroom', 'passage'].includes(r.kind) || !ids.has(parent.get(r.id) ?? '');
  const rootOf = (r: Room, depth = 0): Room => (own(r) || depth > 6 ? r : rootOf(byId.get(parent.get(r.id) as string) as Room, depth + 1));
  const groups = new Map<string, Group>();
  for (const r of rooms) if (own(r)) groups.set(r.id, { root: r, column: [], below: [], above: [] });
  for (const r of rooms) {
    if (own(r)) continue;
    const g = groups.get(rootOf(r).id) as Group, par = parent.get(r.id);
    if (r.kind === 'balcony') g.above.push(r);
    else if (g.root.kind !== 'passage' && ((par === g.root.id && (r.kind === 'kitchen' || r.kind === 'bath')) || g.column.some((x) => x.id === par))) g.column.push(r);
    else g.below.push(r);
  }
  const order = (g: Group) => (g.root.kind === 'living' ? 0 : g.root.kind === 'passage' ? 1 : g.root.kind === 'bedroom' ? 2 : 3);
  return [...groups.values()].sort((a, b) => order(a) - order(b));
}

const hits = (bs: Box[], x: number, y: number, w: number, h: number) =>
  bs.some((b) => x < b.x + b.w - EPS && x + w > b.x + EPS && y < b.y + b.h - EPS && y + h > b.y + EPS);

/** A group laid out from its own top left: each room its own sides, the longer one across unless it stands in the column. */
function layGroup(g: Group, rowMax: number): Box[] {
  const box = (r: Room, x: number, y: number, w: number, h: number): Box => ({ r, id: r.id, kind: r.kind, x, y, w, h });
  const W = g.root.l, H = g.root.b, out: Box[] = [box(g.root, 0, 0, W, H)];
  let ax = 0;
  for (const r of g.above) { out.push(box(r, ax, -r.b, r.l, r.b)); ax += r.l; }
  let cy = 0, colW = 0;
  g.column.forEach((r, i) => {
    const across = i > 0 && r.l <= colW + EPS, w = across ? r.l : r.b, h = across ? r.b : r.l;
    out.push(box(r, W, cy, w, h)); cy += h; colW = Math.max(colW, w);
  });
  const maxW = Math.max(cy > H + EPS ? W : W + colW, rowMax);
  let bx = 0, by = H, lineH = 0;
  for (const r of g.below) {
    const w = r.l, h = r.b;
    if (bx > 0 && bx + w > maxW + EPS) { bx = 0; by += lineH; lineH = 0; }
    let y = by;
    while (hits(out, bx, y, w, h)) y = Math.max(...out.filter((b) => bx < b.x + b.w - EPS && bx + w > b.x + EPS && y < b.y + b.h - EPS && y + h > b.y + EPS).map((b) => b.y + b.h));
    out.push(box(r, bx, y, w, h)); bx += w; lineH = Math.max(lineH, y + h - by);
  }
  const x0 = Math.min(...out.map((b) => b.x)), y0 = Math.min(...out.map((b) => b.y));
  return out.map((b) => ({ ...b, x: b.x - x0, y: b.y - y0 }));
}
const extent = (bs: Box[]) => ({ w: Math.max(...bs.map((b) => b.x + b.w)), h: Math.max(...bs.map((b) => b.y + b.h)) });

/**
 * The groups placed in their order, each as high up the page as it fits within `W` metres and then as far left, touching
 * what is placed already, so a small group tucks into the corner a bigger one leaves and the rooms read as one home.
 */
function pack(groups: Box[][], W: number): { boxes: Box[]; w: number; h: number } {
  const out: Box[] = [];
  for (const g of groups) {
    const e = extent(g);
    let best: { x: number; y: number } | null = null;
    for (const x of [...new Set([0, ...out.map((b) => b.x + b.w)])].filter((x) => x + e.w <= W + EPS)) {
      const ys = [...new Set([0, ...out.flatMap((b) => g.map((gb) => b.y + b.h - gb.y))])].filter((y) => y > -EPS).sort((a, b) => a - b);
      const y = ys.find((y) => !g.some((gb) => hits(out, x + gb.x, y + gb.y, gb.w, gb.h)));
      if (y !== undefined && (!best || y + e.h < best.y + e.h - EPS || (near(y, best.y) && x < best.x))) best = { x, y };
    }
    const at = best ?? { x: 0, y: out.length ? extent(out).h : 0 };
    out.push(...g.map((b) => ({ ...b, x: b.x + at.x, y: b.y + at.y })));
  }
  return { boxes: out, ...extent(out) };
}

interface Side { b: Box; horiz: boolean; at: number; from: number; to: number; inside: 1 | -1 }
type Used = { horiz: boolean; at: number; lo: number; hi: number };
const sidesOf = (b: Box): Side[] => [
  { b, horiz: true, at: b.y + b.h, from: b.x, to: b.x + b.w, inside: -1 },
  { b, horiz: false, at: b.x, from: b.y, to: b.y + b.h, inside: 1 },
  { b, horiz: true, at: b.y, from: b.x, to: b.x + b.w, inside: 1 },
  { b, horiz: false, at: b.x + b.w, from: b.y, to: b.y + b.h, inside: -1 },
];
/** Where side `s` is a wall shared with box `o`. */
function sharedOn(s: Side, o: Box): [number, number] | null {
  if (o === s.b) return null;
  const facing = s.horiz ? near(s.inside === 1 ? o.y + o.h : o.y, s.at) : near(s.inside === 1 ? o.x + o.w : o.x, s.at);
  if (!facing) return null;
  const lo = Math.max(s.from, s.horiz ? o.x : o.y), hi = Math.min(s.to, s.horiz ? o.x + o.w : o.y + o.h);
  return hi - lo > 0.05 ? [lo, hi] : null;
}
const minus = (iv: [number, number][], [c0, c1]: [number, number]): [number, number][] =>
  iv.flatMap(([a, b]): [number, number][] => (c1 <= a || c0 >= b ? [[a, b]] : [...(c0 > a ? [[a, c0] as [number, number]] : []), ...(c1 < b ? [[c1, b] as [number, number]] : [])]));
const usedOn = (s: Side, used: Used[], iv: [number, number][]) =>
  used.filter((u) => u.horiz === s.horiz && near(u.at, s.at)).reduce((v, u) => minus(v, [u.lo, u.hi]), iv);
/** A side's stretches that face no other room and hold no opening yet: an outside wall, as far as the sketch knows. */
const freeOf = (s: Side, boxes: Box[], used: Used[]) => usedOn(s, used, boxes.reduce((v, o) => { const c = sharedOn(s, o); return c ? minus(v, c) : v; }, [[s.from, s.to]] as [number, number][]));

/** A point `u` along a side and `v` across it, into the room for v > 0. */
const at = (s: Side, u: number, v: number): [number, number] => (s.horiz ? [u, s.at + s.inside * v] : [s.at + s.inside * v, u]);
const pt = ([x, y]: [number, number]) => `${n3(x)} ${n3(y)}`;
/** A door leaf of width w hinged at `hinge` along the side, opening into the room; its swing, the quarter circle to the jamb. */
function leaf(s: Side, hinge: number, jamb: number): string {
  const w = Math.abs(jamb - hinge), H = at(s, hinge, 0), J = at(s, jamb, 0), T = at(s, hinge, w);
  const cross = (J[0] - H[0]) * (T[1] - H[1]) - (J[1] - H[1]) * (T[0] - H[0]);
  return `M${pt(T)}L${pt(H)}M${pt(J)}A${n3(w)} ${n3(w)} 0 0 ${cross > 0 ? 1 : 0} ${pt(T)}`;
}

const CH = 0.56; // a character's average width in ems, for fitting a label in its room
const short = (name: string) => {
  const full = name.replace(/\s*\(.*\)$/, '');
  const m = full.match(/^(Bedroom|Bathroom) (\d+)$/);
  return m ? `${m[1] === 'Bedroom' ? 'Bed' : 'Bath'} ${m[2]}` : full === 'Main bedroom' ? 'Main bed' : full.split(' ')[0];
};
/** A room's sides in the page's unit, rounded as a sketch is: whole feet, or metres to one place. Its list has them exact. */
export const sidesText = (l: number, b: number, ft: boolean) => (ft ? `${Math.round(l * FT_PER_M)} × ${Math.round(b * FT_PER_M)} ft` : `${l.toFixed(1)} × ${b.toFixed(1)} m`);

/** A room's name and sides, as large as its room allows: the full name, then a short one, the sides dropped last. */
function labelOf(b: Box, px: number, ft: boolean, name: string): Mark[] {
  const pad = 4 / px, aw = b.w - 2 * pad, ah = b.h - 2 * pad, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const names = [...new Set([name.replace(/\s*\(.*\)$/, ''), short(name)])], size = b.r ? sidesText(b.r.l, b.r.b, ft) : '';
  const fits = (t: string, s: number, bold = false) => t.length * CH * (bold ? 1.06 : 1) * s <= aw;
  for (const k of [1, 0.88]) for (const nm of names) {
    const f = (11.5 / px) * k, z = (10 / px) * k, tall = f + 0.3 * z + z;
    if (size && fits(nm, f, true) && fits(size, z) && tall <= ah) {
      const top = cy - tall / 2;
      return [{ t: 'text', x: cx, y: top + 0.78 * f, s: f, text: nm, c: 'text', a: 'middle', b: true }, { t: 'text', x: cx, y: top + f + 0.3 * z + 0.78 * z, s: z, text: size, c: 'muted', a: 'middle' }];
    }
  }
  for (const k of [1, 0.88, 0.76]) for (const nm of names) {
    const f = (11.5 / px) * k;
    if (fits(nm, f, true) && f <= ah) return [{ t: 'text', x: cx, y: cy + 0.36 * f, s: f, text: nm, c: 'text', a: 'middle', b: true }];
  }
  const nm = names[names.length - 1], f = Math.max(6 / px, Math.min(aw / (nm.length * CH * 1.06), ah));
  return [{ t: 'text', x: cx, y: cy + 0.36 * f, s: f, text: nm, c: 'text', a: 'middle', b: true }];
}

/** A room's electrical points as dots round its walls, evenly from its top left: where they go is a sketch, how many is the rule's. */
function dotsOf(b: Box, count: number, px: number): Mark[] {
  const d = 7 / px, w = b.w - 2 * d, h = b.h - 2 * d, P = 2 * (w + h);
  if (w <= 0 || h <= 0) return [];
  return Array.from({ length: count }, (_, i): Mark => {
    let t = ((i + 0.5) / count) * P, x: number, y: number;
    if (t < w) { x = t; y = 0; } else if ((t -= w) < h) { x = w; y = t; } else if ((t -= h) < w) { x = w - t; y = h; } else { t -= w; x = 0; y = h - t; }
    return { t: 'circle', x: b.x + d + x, y: b.y + d + y, r: 1.9 / px, c: 'dot' };
  });
}

/** A stair's two flights and landing, in its box: the treads across the going, the gap between the flights. */
function stairOf(b: Box): Mark[] {
  const s = R.house.stair, going = Math.min(s.going, b.w), x1 = b.x + Math.max(0, b.w - s.landing - going), x2 = x1 + going, mid = b.y + b.h / 2;
  const step = going / s.treads, treads = Array.from({ length: s.treads + 1 }, (_, i) => `M${n3(x1 + i * step)} ${n3(b.y)}L${n3(x1 + i * step)} ${n3(b.y + b.h)}`).join('');
  return [{ t: 'path', d: `${treads}M${n3(x1)} ${n3(mid)}L${n3(x2)} ${n3(mid)}`, c: 'faint' }];
}

/**
 * The plan laid out for a column `target` CSS pixels wide: the groups packed as wide as the widest group on a phone, or
 * nearest the shape `aspect` (width over height) on a wide screen; then the doors on the walls they share, else on a
 * free wall, the windows on free walls, the points, the names and sides, and a scale.
 */
function planAt(rooms: Room[], openings: Opening[], on: Set<string>, ft: boolean, stair: { w: number; l: number } | null, target: number, aspect: number | null): Drawing {
  const groups = groupsOf(rooms, openings).map((g) => layGroup(g, 0).map((b) => ({ ...b, on: on.has(b.id) })));
  if (stair) groups.push([{ r: null, id: 'stair', kind: 'stair', x: 0, y: 0, w: Math.max(stair.l, stair.w), h: Math.min(stair.l, stair.w), on: true }]);
  const widest = Math.max(...groups.map((g) => extent(g).w)), all = groups.reduce((t, g) => t + extent(g).w, 0);
  let best = pack(groups, widest);
  if (aspect !== null) {
    let score = Infinity;
    for (let W = widest; W <= all + EPS; W += 0.5) {
      const p = pack(groups, W), sc = Math.abs(Math.log(p.w / p.h / aspect));
      if (sc < score - 1e-9) { score = sc; best = p; }
    }
  }
  const px = Math.min((target - 32) / best.w, MAX_PX), pad = 16 / px, foot = 30 / px;
  const boxes = best.boxes.map((b) => ({ ...b, x: b.x + pad, y: b.y + pad }));
  const box = (id: string) => boxes.find((b) => b.id === id);
  const used: Used[] = [], marks: Mark[] = [], doors: string[] = [], wins: Mark[] = [];
  for (const b of boxes) marks.push({ t: 'rect', x: b.x, y: b.y, w: b.w, h: b.h, c: b.on ? `room-${b.kind}` : 'old' });
  const inset = 0.1;
  for (const o of openings.filter((x) => x.door)) {
    const A = box(o.room);
    if (!A) continue;
    const B = o.other ? box(o.other) : undefined, w = o.w;
    let side: Side | undefined, a = 0;
    // On the wall it shares with the room it opens into, near that wall's end.
    for (const s of B ? sidesOf(A) : []) {
      const c = sharedOn(s, B as Box);
      if (!c) continue;
      const iv = usedOn(s, used, [c]).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
      if (!iv) continue;
      side = s; a = iv[1] - iv[0] >= w + 2 * inset ? iv[0] + inset : (iv[0] + iv[1]) / 2 - w / 2;
      break;
    }
    // Else on a free wall: the main door on the longest, any other on the first that takes it, bottom, left, top, right.
    if (!side) {
      const cand = sidesOf(A).flatMap((s) => freeOf(s, boxes, used).map((iv) => ({ s, iv })));
      const fit = cand.filter((c) => c.iv[1] - c.iv[0] >= w + 2 * inset);
      const pick = o.type === 'main' ? fit.sort((p, q) => q.iv[1] - q.iv[0] - (p.iv[1] - p.iv[0]))[0] : fit[0];
      if (pick) { side = pick.s; a = pick.iv[0] + inset; } else { side = sidesOf(A).sort((p, q) => q.to - q.from - (p.to - p.from))[0]; a = (side.from + side.to) / 2 - w / 2; }
    }
    used.push({ horiz: side.horiz, at: side.at, lo: a, hi: a + w });
    doors.push(o.type === 'balcony' ? leaf(side, a, a + w / 2) + leaf(side, a + w, a + w / 2) : leaf(side, a, a + w));
    if (o.type === 'main') {
      const u = a + w / 2, k = 1 / px;
      marks.push({ t: 'path', d: `M${pt(at(side, u, -4 * k))}L${pt(at(side, u - 5 * k, -12 * k))}L${pt(at(side, u + 5 * k, -12 * k))}Z`, c: 'entry' });
    }
  }
  for (const o of openings.filter((x) => !x.door)) {
    const A = box(o.room);
    if (!A) continue;
    const w = o.w, cand = sidesOf(A).flatMap((s) => freeOf(s, boxes, used).map((iv) => ({ s, iv }))).sort((p, q) => q.iv[1] - q.iv[0] - (p.iv[1] - p.iv[0]));
    const pick = cand.find((c) => c.iv[1] - c.iv[0] >= w + 0.1) ?? { s: sidesOf(A).sort((p, q) => q.to - q.from - (p.to - p.from))[0], iv: [0, 0] as [number, number] };
    const c = pick.iv[1] > pick.iv[0] ? (pick.iv[0] + pick.iv[1]) / 2 : (pick.s.from + pick.s.to) / 2, s = pick.s, t = 2.6 / px;
    used.push({ horiz: s.horiz, at: s.at, lo: c - w / 2, hi: c + w / 2 });
    const [x, y] = s.horiz ? [c - w / 2, s.at - t] : [s.at - t, c - w / 2];
    wins.push({ t: 'rect', x, y, w: s.horiz ? w : 2 * t, h: s.horiz ? 2 * t : w, c: 'win' }, { t: 'path', d: `M${pt(at(s, c - w / 2, 0))}L${pt(at(s, c + w / 2, 0))}`, c: 'line' });
  }
  // The walls, each side cut where an opening stands.
  const walls = boxes.flatMap((b) => sidesOf(b).flatMap((s) => usedOn(s, used, [[s.from, s.to]]).map(([p, q]) => `M${pt(at(s, p, 0))}L${pt(at(s, q, 0))}`))).join('');
  let points = 0;
  for (const b of boxes) {
    if (b.kind === 'stair') { marks.push(...stairOf(b)); continue; }
    if (!b.on) continue;
    const n = pointsOf(b.r as Room); points += n;
    marks.push(...dotsOf(b, n, px));
  }
  marks.push({ t: 'path', d: doors.join(''), c: 'faint' }, { t: 'path', d: walls, c: 'wall' }, ...wins);
  for (const b of boxes) marks.push(...labelOf(b, px, ft, b.r ? b.r.name : 'Stair').map((m) => (b.on || m.t !== 'text' ? m : { ...m, c: 'muted' as const, b: false })));
  // A scale under the plan: 10 ft (or 2 m; 5 m on a large plan) in two halves.
  const L = ft ? 10 / FT_PER_M : best.w > 16 ? 5 : 2, sy = pad + best.h + 14 / px, sx = pad, tk = 4 / px, f = 9.5 / px;
  marks.push({ t: 'path', d: `M${n3(sx)} ${n3(sy)}L${n3(sx + L)} ${n3(sy)}` + [0, 0.5, 1].map((k) => `M${n3(sx + k * L)} ${n3(sy - tk)}L${n3(sx + k * L)} ${n3(sy + tk)}`).join(''), c: 'line' },
    ...[0, 0.5, 1].map((k): Mark => ({ t: 'text', x: sx + k * L, y: sy + tk + f, s: f, text: k === 0 ? '0' : k === 1 ? (ft ? '10 ft' : `${L} m`) : (ft ? '5' : String(L / 2)), c: 'muted', a: k === 0 ? 'start' : 'middle' })));
  const named = boxes.filter((b) => b.r).map((b) => `${(b.r as Room).name.replace(/\s*\(.*\)$/, '')} ${sidesText((b.r as Room).l, (b.r as Room).b, ft)}`);
  return { w: best.w + 2 * pad, h: best.h + 2 * pad + foot - 16 / px + 8 / px, px, marks, label: `A plan of the rooms, each drawn to one scale: ${named.join('; ')}${stair ? '; and the stair' : ''}.` };
}

/**
 * The plan for a phone and for a wide screen, from the engine's rooms and openings, and the counts the estimate prices: a
 * part's own rooms (`only`, its kinds) in colour with their points, the rest of the home faint round them.
 */
export function planDrawings(rooms: Room[], openings: Opening[], ft: boolean, stair: { w: number; l: number } | null, only: string[] | null = null): PlanDrawings {
  const mine = rooms.filter((r) => !only || only.includes(r.kind)), on = new Set(mine.map((r) => r.id)), priced = openings.filter((o) => on.has(o.room));
  return {
    narrow: planAt(rooms, openings, on, ft, stair, NARROW, null), wide: planAt(rooms, openings, on, ft, stair, WIDE, 1.9),
    rooms: mine.length, doors: priced.filter((o) => o.door).length, windows: priced.filter((o) => !o.door).length, points: mine.reduce((t, r) => t + pointsOf(r), 0),
  };
}

// ---- The height: a cut through the home ----

const len = (m: number, ft: boolean) => (ft ? `${+(m * FT_PER_M).toFixed(1)} ft` : `${m.toFixed(2)} m`);
const mm = (x: number) => x / 1000;

/** A person's outline standing at (x, floor), `h` metres tall: for scale only, no figure of its own. */
function person(x: number, floor: number, h: number): Mark {
  const k = h / 1.7, r = 0.11 * k, y = (v: number) => n3(floor - v * k), X = (v: number) => n3(x + v * k);
  return { t: 'path', c: 'person', d: `M${X(-r / k)} ${y(1.58)}a${n3(r)} ${n3(r)} 0 1 0 ${n3(2 * r)} 0a${n3(r)} ${n3(r)} 0 1 0 ${n3(-2 * r)} 0Z`
    + `M${X(-0.2)} ${y(1.42)}L${X(0.2)} ${y(1.42)}L${X(0.24)} ${y(0.82)}L${X(0.14)} ${y(0.82)}L${X(0.12)} ${y(0)}L${X(0.02)} ${y(0)}L${X(0)} ${y(0.72)}L${X(-0.02)} ${y(0)}L${X(-0.12)} ${y(0)}L${X(-0.14)} ${y(0.82)}L${X(-0.24)} ${y(0.82)}Z` };
}
/** A dimension line from y1 up to y2 at x, ticked at both ends, its words beside it. */
function dim(x: number, y1: number, y2: number, words: string[], side: 1 | -1, px: number, strong = false): Mark[] {
  const t = 4 / px, f = 11 / px, z = 9.5 / px, tx = x + side * 6 / px, mid = (y1 + y2) / 2;
  return [
    { t: 'path', d: `M${n3(x)} ${n3(y1)}L${n3(x)} ${n3(y2)}M${n3(x - t)} ${n3(y1 + t)}L${n3(x + t)} ${n3(y1 - t)}M${n3(x - t)} ${n3(y2 + t)}L${n3(x + t)} ${n3(y2 - t)}`, c: 'line' },
    { t: 'text', x: tx, y: mid + (words.length > 1 ? -0.1 * f : 0.36 * f), s: f, text: words[0], c: 'text', a: side > 0 ? 'start' : 'end', b: strong },
    ...(words[1] ? [{ t: 'text' as const, x: tx, y: mid + 0.36 * f + z, s: z, text: words[1], c: 'muted' as const, a: side > 0 ? 'start' as const : 'end' as const }] : []),
  ];
}

/**
 * A cut through a flat's room (its longest), to scale: the floor and the ceiling, the door and the window in the far wall,
 * a person for scale, the ceiling's height and the Code's least beside it.
 */
function flatSection(e: ArchitectEstimate, room: Room, ft: boolean): Drawing {
  const H = e.heightM, min = R.height.min, wall = mm(R.openings.walls.external), slab = R.house.slab.m, W = room.l;
  const door = R.openings.bedroom, win = R.openings.window, top = Math.max(H, min) + slab;
  const px = Math.min((NARROW - 150) / (W + 2 * wall), (230) / (top + slab), 70), L = 58 / px + wall, Rt = 92 / px;
  const ox = L, oy = top + 14 / px, Y = (v: number) => oy - v, f = 10 / px;
  const dw = mm(door.w), dh = mm(door.h), ww = mm(win.w), ws = mm(win.sill ?? 0), wh = mm(win.h), dx = ox + Math.min(0.5, W * 0.1), wx = ox + W - Math.min(0.6, W * 0.12) - ww;
  const marks: Mark[] = [
    { t: 'rect', x: ox - wall, y: Y(0), w: W + 2 * wall, h: slab, c: 'slab' },
    { t: 'rect', x: ox - wall, y: Y(H + slab), w: W + 2 * wall, h: slab, c: 'slab' },
    { t: 'rect', x: ox - wall, y: Y(H), w: wall, h: H, c: 'slab' }, { t: 'rect', x: ox + W, y: Y(H), w: wall, h: H, c: 'slab' },
    { t: 'rect', x: dx, y: Y(dh), w: dw, h: dh, c: 'win' },
    { t: 'rect', x: wx, y: Y(ws + wh), w: ww, h: wh, c: 'win' }, { t: 'path', d: `M${n3(wx + ww / 2)} ${n3(Y(ws + wh))}L${n3(wx + ww / 2)} ${n3(Y(ws))}`, c: 'line' },
    // A person between the door and the window, where the room leaves them room.
    ...(wx - dx - dw >= 0.6 ? [person(dx + dw + (wx - dx - dw) / 2, Y(0), 1.7)] : []),
    { t: 'path', d: `M${n3(ox)} ${n3(Y(min))}L${n3(ox + W)} ${n3(Y(min))}`, c: 'dash' },
    { t: 'text', x: ox + W - 3 / px, y: H >= min ? Y(min) + 1.15 * f : Y(min) - 0.4 * f, s: f, text: `${len(min, ft)}, the Code’s least`, c: 'muted', a: 'end' },
    ...dim(ox + W + wall + 10 / px, Y(0), Y(H), [len(H, ft), 'ceiling'], 1, px, true),
    ...dim(ox - wall - 10 / px, Y(0), Y(dh), [len(dh, ft), 'door'], -1, px),
    { t: 'text', x: wx + ww / 2, y: Y(ws) + 1.2 * f, s: f, text: `sill ${len(ws, ft)}`, c: 'muted', a: 'middle' },
  ];
  return { w: L + W + wall + Rt, h: oy + slab + 10 / px, px, marks, label: `A cut through the ${room.name.toLowerCase()}: the ceiling ${len(H, ft)} high, the Code’s least ${len(min, ft)}; doors ${len(dh, ft)} high; windows from ${len(ws, ft)} up.` };
}

const FLOOR_NAME = ['Ground floor', 'First floor', 'Second floor', 'Third floor'];
/**
 * A cut through a new house or the floors added, to scale: each floor, its ceiling and slab, the parapet and the stair cabin
 * on the terrace with the overhead tank; for a new house, the ground, the sump and the septic tank (or the city's sewer) as
 * symbols with their litres; for an extension, the house under the new floors, its floors unknown.
 */
function houseSection(e: ArchitectEstimate, ft: boolean, sewer: boolean): Drawing {
  const h = e.house as NonNullable<ArchitectEstimate['house']>, hs = R.house, H = e.heightM, F = h.floorToFloor, slab = hs.slab.m, wall = mm(R.openings.walls.external);
  const W = h.l, n = h.floors, T = (h.added ? 1 : 0) * F + n * F, top = T + hs.cabin.h + slab + 0.9, cabinW = Math.min(Math.max(hs.stair.l, hs.stair.w), W * 0.5);
  const under = h.added ? F * 0.6 : 1.5, aside = h.added ? 0 : 1.6;
  const px = Math.min((NARROW - 150) / (W + 2 * wall), 330 / (top + under), 40), L = 58 / px, Rt = 92 / px;
  const ox = L, oy = top + 16 / px, Y = (v: number) => oy - v, f = 10 / px, w = water(e.bhk);
  const marks: Mark[] = [];
  const base = h.added ? F : 0;
  if (h.added) {
    // The house the floors go on: one floor drawn faint, broken off below, since its own floors are not known.
    marks.push({ t: 'rect', x: ox - wall, y: Y(F), w: W + 2 * wall, h: F - 0.0, c: 'old' },
      { t: 'path', d: `M${n3(ox - wall - 0.2)} ${n3(Y(0.15))}l${n3(W / 6)} ${n3(-0.25)}l${n3(W / 6)} ${n3(0.4)}l${n3(W / 6)} ${n3(-0.4)}l${n3(W / 6)} ${n3(0.4)}l${n3(W / 6)} ${n3(-0.4)}l${n3(W / 6 + 2 * wall + 0.4)} ${n3(0.25)}`, c: 'faint' },
      { t: 'text', x: ox + W / 2, y: Y(F / 2) + 0.36 * f, s: f, text: 'Your house', c: 'muted', a: 'middle' });
  } else {
    marks.push({ t: 'path', d: `M${n3(ox - aside - 0.6)} ${n3(Y(0))}L${n3(ox + W + aside + 0.6)} ${n3(Y(0))}`, c: 'line' },
      { t: 'path', d: Array.from({ length: Math.ceil((W + 2 * aside + 1.2) / 0.5) }, (_, i) => `M${n3(ox - aside - 0.6 + i * 0.5)} ${n3(Y(0))}l-0.4 0.4`).join(''), c: 'earth' },
      { t: 'rect', x: ox - wall - 0.25, y: Y(0), w: wall + 0.5, h: 1.1, c: 'slab' }, { t: 'rect', x: ox + W - 0.25, y: Y(0), w: wall + 0.5, h: 1.1, c: 'slab' });
  }
  for (let i = 0; i < n; i++) {
    const y0 = base + i * F;
    marks.push({ t: 'rect', x: ox - wall, y: Y(y0 + H), w: wall, h: H, c: 'slab' }, { t: 'rect', x: ox + W, y: Y(y0 + H), w: wall, h: H, c: 'slab' },
      { t: 'rect', x: ox - wall, y: Y(y0 + F), w: W + 2 * wall, h: slab, c: 'slab' },
      { t: 'text', x: ox + 6 / px, y: Y(y0 + H) + 1.5 * f, s: f, text: h.added ? `New floor${n > 1 ? ` ${i + 1}` : ''}` : FLOOR_NAME[i] ?? `Floor ${i + 1}`, c: 'text', a: 'start', b: true });
  }
  if (!h.added) marks.push({ t: 'rect', x: ox - wall, y: Y(0), w: W + 2 * wall, h: slab, c: 'slab' });
  marks.push(person(ox + W * 0.3, Y(base), 1.7));
  // The terrace: the parapet at both ends, the stair cabin over the stair, the overhead tank on it.
  const p = hs.parapet.m, cx = ox + W - cabinW, tank = { w: 1.1, h: 0.9 };
  marks.push({ t: 'rect', x: ox - wall, y: Y(T + p), w: wall, h: p, c: 'slab' }, { t: 'rect', x: ox + W, y: Y(T + p), w: wall, h: p, c: 'slab' },
    { t: 'rect', x: cx, y: Y(T + hs.cabin.h), w: wall, h: hs.cabin.h, c: 'slab' },
    { t: 'rect', x: cx, y: Y(T + hs.cabin.h + slab), w: cabinW + wall, h: slab, c: 'slab' },
    { t: 'rect', x: cx + cabinW / 2 - tank.w / 2, y: Y(T + hs.cabin.h + slab + tank.h), w: tank.w, h: tank.h, c: 'water' },
    { t: 'text', x: cx + cabinW / 2 - tank.w / 2 - 5 / px, y: Y(T + hs.cabin.h + slab + tank.h / 2) + 0.36 * f, s: f, text: `Tank ${inr(w.tank)} l`, c: 'text', a: 'end' });
  // The heights: a floor's floor to floor and the stair cabin on the right, the parapet (and a ceiling) on the left.
  const R0 = ox + W + wall + 10 / px, L0 = ox - wall - 10 / px;
  marks.push(...dim(R0, Y(base), Y(base + F), [len(F, ft), 'floor to floor'], 1, px, true),
    ...dim(R0, Y(T), Y(T + hs.cabin.h), [len(hs.cabin.h, ft), 'stair cabin'], 1, px),
    ...dim(L0, Y(T), Y(T + p), [len(p, ft), 'parapet'], -1, px));
  if (!h.added) {
    marks.push(...dim(L0, Y(0), Y(H), [len(H, ft), 'ceiling'], -1, px));
    // Below the ground: the sump on one side and the septic tank (or the sewer) on the other, as symbols.
    const sy = Y(-0.35), bw = 1.3, bh = 0.8;
    marks.push({ t: 'rect', x: ox - aside - 0.1, y: sy, w: bw, h: bh, c: 'water' },
      { t: 'text', x: ox - aside + bw / 2 - 0.1, y: sy + bh + 1.3 * f, s: f, text: `Sump ${inr(w.sump)} l`, c: 'text', a: 'middle' });
    if (sewer) marks.push({ t: 'path', d: `M${n3(ox + W + wall)} ${n3(Y(-0.6))}L${n3(ox + W + aside + 0.5)} ${n3(Y(-0.6))}`, c: 'wall' },
      { t: 'text', x: ox + W + aside + 0.5, y: Y(-0.6) + 1.5 * f, s: f, text: 'To the sewer', c: 'text', a: 'end' });
    else marks.push({ t: 'rect', x: ox + W + aside - bw + 0.1, y: sy, w: bw, h: bh, c: 'water' },
      { t: 'text', x: ox + W + aside - bw / 2 + 0.1, y: sy + bh + 1.3 * f, s: f, text: `Septic ${inr(w.septic)} l`, c: 'text', a: 'middle' });
  }
  const words = h.added ? `${n} new floor${n > 1 ? 's' : ''} on your house` : `${n} floor${n > 1 ? 's' : ''}`;
  return { w: L + W + wall + Rt, h: oy + under + 2 * f, px, marks,
    label: `A cut through the house: ${words}, ${len(F, ft)} floor to floor with ${len(H, ft)} ceilings; a ${len(p, ft)} parapet and a ${len(hs.cabin.h, ft)} stair cabin on the terrace with a ${inr(w.tank)} litre tank${h.added ? '' : `; a ${inr(w.sump)} litre sump${sewer ? ' and the city’s sewer' : ` and a ${inr(w.septic)} litre septic tank`}`}.` };
}
const water = (bhk: ArchitectEstimate['bhk']) => waterOf(bhk);

// ---- A new house on its plot ----

/**
 * The plot from above, to scale, its front at the bottom: the house's outline in it (its sides; the rule's margins when the
 * plot is planned), the compound wall round it with the gate, the open ground paved. A plot smaller than the house shows
 * the house's outline running over it.
 */
function plotDrawing(e: ArchitectEstimate, ft: boolean): Drawing {
  const h = e.house as NonNullable<ArchitectEstimate['house']>, m = R.house.plot, o = R.house.outside, PW = h.plot.b, PL = h.plot.l;
  const EW = Math.max(PW, h.b), EL = Math.max(PL, h.l), px = Math.min((NARROW - 110) / EW, 300 / EL, 40), pad = 16 / px, Rt = 70 / px, foot = 40 / px, f = 10 / px;
  const ox = pad + (EW - PW) / 2, oy = pad + 14 / px + (EL - PL) / 2, fits = h.plot.fits;
  const hx = ox + (PW - h.b) / 2, hy = fits ? oy + PL - Math.min(m.front, PL - h.l) - h.l : oy + (PL - h.l) / 2, right = pad + EW, low = pad + 14 / px + EL;
  const gate = Math.min(o.gate.w, PW), gx = ox + PW / 2 - gate / 2, wall = `M${n3(gx)} ${n3(oy + PL)}L${n3(ox)} ${n3(oy + PL)}L${n3(ox)} ${n3(oy)}L${n3(ox + PW)} ${n3(oy)}L${n3(ox + PW)} ${n3(oy + PL)}L${n3(gx + gate)} ${n3(oy + PL)}`;
  const side = (x: number) => (ft ? `${Math.round(x * FT_PER_M)} ft` : `${x.toFixed(1)} m`);
  const marks: Mark[] = [
    { t: 'rect', x: ox, y: oy, w: PW, h: PL, c: 'pave' },
    { t: 'rect', x: hx, y: hy, w: h.b, h: h.l, c: fits ? 'room-living' : 'room-bad' },
    { t: 'path', d: `M${n3(hx)} ${n3(hy)}h${n3(h.b)}v${n3(h.l)}h${n3(-h.b)}Z`, c: fits ? 'line' : 'bad' },
    { t: 'path', d: wall, c: 'wall' },
    { t: 'path', d: `M${n3(gx)} ${n3(oy + PL)}l${n3(gate / 2)} ${n3(-gate / 4)}M${n3(gx + gate)} ${n3(oy + PL)}l${n3(-gate / 2)} ${n3(-gate / 4)}`, c: 'faint' },
    { t: 'text', x: hx + h.b / 2, y: hy + h.l / 2 - 0.2 * f, s: 1.1 * f, text: 'House', c: 'text', a: 'middle', b: true },
    { t: 'text', x: hx + h.b / 2, y: hy + h.l / 2 + 1.1 * f, s: f, text: `${side(h.l)} × ${side(h.b)}`, c: 'muted', a: 'middle' },
    { t: 'text', x: ox + PW / 2, y: oy + PL + 1.35 * f, s: f, text: `Gate ${side(gate)}`, c: 'muted', a: 'middle' },
    { t: 'text', x: ox + PW / 2, y: oy - 0.5 * f, s: f, text: `Wall ${len(o.wall, ft)} high`, c: 'muted', a: 'middle' },
    ...dimAcross(ox, ox + PW, low + foot * 0.62, side(PW), px),
    ...dim(right + 12 / px, oy + PL, oy, [side(PL), 'plot'], 1, px, true),
    ...(fits ? [] : [{ t: 'text' as const, x: hx + h.b / 2, y: hy + h.l / 2 + 2.4 * f, s: f, text: 'Larger than the plot', c: 'warn' as const, a: 'middle' as const, b: true }]),
  ];
  if (!h.plot.own) marks.push(
    { t: 'text', x: hx + h.b / 2, y: hy + h.l + (m.front / 2) + 0.36 * f, s: f, text: side(m.front), c: 'muted', a: 'middle' },
    { t: 'text', x: hx + h.b / 2, y: oy + m.rear / 2 + 0.36 * f, s: f, text: side(m.rear), c: 'muted', a: 'middle' });
  return { w: right + Rt, h: low + foot + 4 / px, px, marks,
    label: `The plot from above, ${side(PL)} by ${side(PW)}${h.plot.own ? ', your size' : ''}: the house ${side(h.l)} by ${side(h.b)} in it${fits ? '' : ', larger than the plot'}; a wall ${len(o.wall, ft)} high round it with a ${side(gate)} gate; the open ground paved.` };
}
/** A dimension line across, from x1 to x2 at y, its words under it. */
function dimAcross(x1: number, x2: number, y: number, words: string, px: number): Mark[] {
  const t = 4 / px, f = 11 / px;
  return [{ t: 'path', d: `M${n3(x1)} ${n3(y)}L${n3(x2)} ${n3(y)}M${n3(x1 - t)} ${n3(y + t)}L${n3(x1 + t)} ${n3(y - t)}M${n3(x2 - t)} ${n3(y + t)}L${n3(x2 + t)} ${n3(y - t)}`, c: 'line' },
    { t: 'text', x: (x1 + x2) / 2, y: y + 1.25 * f, s: f, text: words, c: 'text', a: 'middle', b: true }];
}

// ---- The whole ----

const PLAN = ['Rooms', 'Bathrooms', 'Doors and windows', 'Electrical points'];
const HEIGHT = ['Ceiling height', 'Floor to floor', 'The house', 'The new floors', 'Water'];
const PLOT = ['The plot', 'Outside works'];
/** Where each assumption is drawn, by what it is: the plan's panel, the height's, the plot's (a new house only), and a
 * tile each for the rest; every one lands in exactly one, so none is lost. */
export function placed(whats: string[], plot: boolean): { plan: string[]; height: string[]; plot: string[]; tiles: string[] } {
  const own = (xs: string[]) => whats.filter((w) => xs.includes(w));
  return { plan: own(PLAN), height: own(HEIGHT), plot: plot ? own(PLOT) : [], tiles: whats.filter((w) => !PLAN.includes(w) && !HEIGHT.includes(w) && !(plot && PLOT.includes(w))) };
}

const THUMB = [['cement', 'cement', 'bag'], ['steel', 'steel', 'kg'], ['sand', 'sand', 'cft'], ['aggregate', 'aggregate', 'cft'], ['bricks', 'bricks', '']] as const;

/** The drawings and the small pictures of what the estimate assumes, from the engine's estimate; `only` the kinds of a part's rooms. */
export function drawnOf(e: ArchitectEstimate, ft: boolean, only: string[] | null, sewer: boolean): DrawnView {
  const stair = e.house ? { w: R.house.stair.w, l: R.house.stair.l } : null;
  // The cut goes through a room the Code's least height is for: the part's largest lived-in room, else the home's (a
  // bathroom or a kitchen alone is cut through the home's, whose ceiling it shares).
  const lived = (rs: Room[]) => rs.filter((r) => r.kind === 'living' || r.kind === 'bedroom' || r.kind === 'study').sort((a, b) => b.l - a.l)[0];
  const biggest = lived(e.rooms.filter((r) => !only || only.includes(r.kind))) ?? lived(e.rooms) ?? e.rooms[0];
  const added = !!e.house?.added;
  return {
    plan: planDrawings(e.rooms, e.openings, ft, stair, only),
    section: e.house ? houseSection(e, ft, sewer) : flatSection(e, biggest, ft),
    ...(e.house && !added ? { plot: plotDrawing(e, ft) } : {}),
    sections: e.sections.map((s) => ({ name: s.name, on: s.on })),
    city: cityFactor(e.city) === null ? null : { name: e.cityName, factor: e.cityFactor,
      cities: R.cities.list.map((c) => ({ name: c.name, factor: cityFactor(c.id) as number, on: c.id === e.city })) },
    ...(e.house && !added ? { thumb: THUMB.map(([k, what, unit]) => ({ what, n: R.house.thumb[k], unit })) } : {}),
    ...(e.stages ? { stages: e.stages.map((x) => ({ name: x.name, share: x.share })) } : {}),
    words: {
      height: e.house ? `${len(e.house.floorToFloor, ft)} floor to floor` : `Ceiling ${len(e.heightM, ft)}`,
      ...(e.house && !added ? { plot: `${sidesText(e.house.plot.l, e.house.plot.b, ft)}, ${ft ? `${inr(Math.round(e.house.plot.sqm * SQFT_PER_SQM))} sq ft` : `${inr(e.house.plot.sqm, 1)} sq m`}` } : {}),
    },
  };
}
