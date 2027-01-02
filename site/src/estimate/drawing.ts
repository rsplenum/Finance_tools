/**
 * What the estimate assumes, drawn (NEW4, Rahul 27-11-2026: "you have dimensions, you can communicate through sketches of
 * room by use of graphics ... the current form of text magma is just going to drive people away"): the rooms as a line
 * plan, each to one scale, with their doors, windows and electrical points; the height as a cut through the home; a new
 * house on its plot. Pure: each drawing is a list of marks in metres, the page's SVG and any paper alike read it.
 *
 * Every figure drawn or written is the engine's (CLAUDE.md 12): the rooms' sides, the openings, the points, the height, the
 * house, the plot, the water. Where the rooms sit is engine/layout.ts's, laid out by the usual rules of Indian homes
 * (Rahul's point 5) and moved by the user (point 6): a move changes the drawing, never a room's size or the price.
 */
import { pointsOf, waterOf, type ArchitectEstimate, type Room } from '../../../engine/architect';
import { landingOf, openingsAt, partsOf, stairFrom, wallsOf, type Breach, type Home, type Layout, type Rect, type Side, type Wall } from '../../../engine/layout';
import { cityFactor, R, steelFor } from '../../../engine/architect-rules';
import { FT_PER_M, SQFT_PER_SQM } from '../../../engine/library';
import { inr } from '../../../engine/util';

/** How a mark is painted: the page maps each to its tokens (Drawn.tsx). `room-<kind>` fills a room in its colour on the bar of shares. */
export type Paint = 'wall' | 'line' | 'faint' | 'dash' | 'below' | 'win' | 'shaft' | 'dot' | 'entry' | 'slab' | 'earth' | 'pave' | 'bad' | 'water' | 'person' | 'text' | 'muted' | 'warn' | 'old' | `room-${string}`;
export type Mark =
  | { t: 'rect'; x: number; y: number; w: number; h: number; c: Paint; id?: string }
  | { t: 'path'; d: string; c: Paint }
  | { t: 'circle'; x: number; y: number; r: number; c: Paint }
  | { t: 'text'; x: number; y: number; s: number; text: string; c: Paint; a?: 'start' | 'middle' | 'end'; b?: boolean };
/** A drawing: its size in metres, the CSS pixels a metre takes at the width it is laid out for (its text is set for that
 * scale), its marks, and what it shows in words for a screen reader. */
export interface Drawing { w: number; h: number; px: number; marks: Mark[]; label: string;
  /** Where the picture starts, when a screen leaves out the blank over it. */
  top?: number }
/**
 * The plan as the page needs it: the home it is laid out from (engine/layout.ts, on the page, after it shows: a large home
 * takes a second), the ids of the rooms the estimate prices (a part's own; all of them for the whole home), the unit, and
 * the counts the estimate prices, which no move changes.
 */
export interface RoomsPlan { home: Home; on: string[]; ft: boolean; rooms: number; doors: number; windows: number; points: number; finish: Record<string, Finish> }
import { finishOf, type Finish } from './finish';
export { finishOf, type Finish };
export interface DrawnView {
  plan: RoomsPlan;
  section: Drawing;
  /** A new house on its plot; none for other work. */
  plot?: Drawing;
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

/** What the estimate's home is for the plan: its rooms and openings, a new house's floors, and its lift where it is counted with one (engine/layout.ts). */
export const homeOf = (e: ArchitectEstimate): Home => ({ rooms: e.rooms, openings: e.openings, house: e.house ? { floors: e.house.floors, added: e.house.added, ...(e.house.lift > 0 ? { lift: true } : {}) } : null, flat: e.property === 'flat' });

/** Each floor's name, as the plan's floor buttons say it; none for a home of one floor. An extension's floors stand on the house's ground floor. */
export const floorNames = (l: Layout): string[] => (l.floors < 2 ? [] : Array.from({ length: l.floors }, (_, f) => FLOOR_NAME[Math.min(f + (l.added ? 1 : 0), FLOOR_NAME.length - 1)]));

/** One floor of the plan: where the frame's corner is drawn, so a point (x, y) of the layout is at (ox + x, oy + y). */
export interface PlanDrawing extends Drawing { floor: number; ox: number; oy: number; shafts: number; below: boolean;
  /** Where a screen's picture starts: the frame keeps a margin over the rooms to move one into, which shows as a blank band. 0 on a paper. */
  top: number }

/** A room's rectangle on the page; an open terrace's parts each a box, only its largest (`tag`) named. */
interface Box { id: string; r: Room | null; kind: string; x: number; y: number; w: number; h: number; on: boolean; tag: boolean }
type Cut = { horiz: boolean; at: number; lo: number; hi: number };
/** A point `u` along a wall and `v` across it, into the room for v > 0. */
const at = (s: Wall, u: number, v: number): [number, number] => (s.horiz ? [u, s.at + s.inside * v] : [s.at + s.inside * v, u]);
const pt = ([x, y]: [number, number]) => `${n3(x)} ${n3(y)}`;
/** A door leaf of width w hinged at `hinge` along the wall, opening into the room; its swing, the quarter circle to the jamb. */
function leaf(s: Wall, hinge: number, jamb: number): string {
  const w = Math.abs(jamb - hinge), H = at(s, hinge, 0), J = at(s, jamb, 0), T = at(s, hinge, w);
  const cross = (J[0] - H[0]) * (T[1] - H[1]) - (J[1] - H[1]) * (T[0] - H[0]);
  return `M${pt(T)}L${pt(H)}M${pt(J)}A${n3(w)} ${n3(w)} 0 0 ${cross > 0 ? 1 : 0} ${pt(T)}`;
}
const minus = (iv: [number, number][], [c0, c1]: [number, number]): [number, number][] =>
  iv.flatMap(([a, b]): [number, number][] => (c1 <= a + EPS || c0 >= b - EPS ? [[a, b]] : [...(c0 > a + EPS ? [[a, c0] as [number, number]] : []), ...(c1 < b - EPS ? [[c1, b] as [number, number]] : [])]));
/** The outer edge of a floor's rooms as one path, moved by (ox, oy): each room's sides less where another room stands against them. */
export function outline(rs: Rect[], ox: number, oy: number): string {
  const d = 1e-3, out: string[] = [];
  for (const r of rs) {
    const sides: [boolean, number, number, number, number][] = [[true, r.y, r.y - d, r.x, r.x + r.w], [true, r.y + r.h, r.y + r.h + d, r.x, r.x + r.w],
      [false, r.x, r.x - d, r.y, r.y + r.h], [false, r.x + r.w, r.x + r.w + d, r.y, r.y + r.h]];
    for (const [horiz, at, probe, lo, hi] of sides) {
      const iv = rs.filter((o) => (horiz ? o.y < probe && probe < o.y + o.h : o.x < probe && probe < o.x + o.w))
        .reduce((v, o) => minus(v, horiz ? [o.x, o.x + o.w] : [o.y, o.y + o.h]), [[lo, hi]] as [number, number][]);
      for (const [a, b] of iv) out.push(horiz ? `M${n3(a + ox)} ${n3(at + oy)}H${n3(b + ox)}` : `M${n3(at + ox)} ${n3(a + oy)}V${n3(b + oy)}`);
    }
  }
  return out.join('');
}
/** Where two rectangles share a wall: its line and stretch; none when they only meet at a corner. */
function edge(a: Rect, b: Rect): Cut | null {
  const ix = [Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)], iy = [Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)];
  if ((near(a.x + a.w, b.x) || near(b.x + b.w, a.x)) && iy[1] - iy[0] > 1e-3) return { horiz: false, at: near(a.x + a.w, b.x) ? b.x : a.x, lo: iy[0], hi: iy[1] };
  if ((near(a.y + a.h, b.y) || near(b.y + b.h, a.y)) && ix[1] - ix[0] > 1e-3) return { horiz: true, at: near(a.y + a.h, b.y) ? b.y : a.y, lo: ix[0], hi: ix[1] };
  return null;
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
function labelOf(b: Box, px: number, ft: boolean, name: string, brief = false): Mark[] {
  const pad = 4 / px, aw = b.w - 2 * pad, ah = b.h - 2 * pad, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const names = brief ? [short(name)] : [...new Set([name.replace(/\s*\(.*\)$/, ''), short(name)])], size = b.r ? sidesText(b.r.l, b.r.b, ft) : '';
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

/** A door's swing: its hinge, the leaf's far end when open, and the jamb it closes on. */
type Swing = [number, number][];
/** On the line of a door's swing, within `r`: where a point would blot the arc. */
const onSwing = ([H, T, J]: Swing, x: number, y: number, r: number) => {
  const w = Math.hypot(T[0] - H[0], T[1] - H[1]), u = ((x - H[0]) * (T[0] - H[0]) + (y - H[1]) * (T[1] - H[1])) / w, v = ((x - H[0]) * (J[0] - H[0]) + (y - H[1]) * (J[1] - H[1])) / w;
  return u > -r && v > -r && u < w + r && v < w + r && (Math.abs(Math.hypot(u, v) - w) < r || v < r);
};

/** Inter's own letter widths in hundredths of an em at the names' weight, as the browser draws them (figures all one width). */
const LETTER: Record<string, number> = { A: 69, B: 64, C: 72, D: 70, E: 60, F: 57, G: 73, H: 71, I: 25, J: 55, K: 67, L: 55, M: 88, N: 72, O: 75, P: 63, Q: 75, R: 64, S: 64, T: 63, U: 70, V: 69, W: 98, X: 68, Y: 67, Z: 63,
  a: 54, b: 59, c: 54, d: 59, e: 55, f: 35, g: 59, h: 57, i: 23, j: 23, k: 54, l: 23, m: 87, n: 57, o: 57, p: 59, q: 59, r: 36, s: 50, t: 35, u: 57, v: 54, w: 80, x: 53, y: 54, z: 51, ' ': 28, '.': 27, ',': 27 };
/** A label's drawn width in ems; a figure, a sign or a letter not listed is 0.64. */
const wideOf = (s: string) => [...s].reduce((n, c) => n + (LETTER[c] ?? 64), 0) / 100;

/**
 * A room's points moved the least that stands each clear of its name, a door's swing and one another: along their own wall,
 * or to another where the name fills theirs; a room too small for that takes the clearest place there is. The distance is
 * to the letters themselves, corner to corner, so a point never crowds a line's end either. The count stays the rule's.
 */
function dotsClear(dots: Mark[], ls: Mark[], swings: Swing[], b: Box, px: number): Mark[] {
  type At = { x: number; y: number };
  const d = 7 / px, x0 = b.x + d, x1 = b.x + b.w - d, y0 = b.y + d, y1 = b.y + b.h - d, put: At[] = [];
  const words = ls.flatMap((m) => (m.t === 'text' ? [{ x: m.x, half: (wideOf(m.text) * m.s) / 2, top: m.y - 0.75 * m.s, foot: m.y + 0.2 * m.s }] : []));
  /** How far a point's middle stands from the nearest letters, in CSS pixels. */
  const off = (p: At) => Math.min(...words.map((t) => Math.hypot(Math.max(0, Math.abs(p.x - t.x) - t.half), Math.max(0, t.top - p.y, p.y - t.foot)))) * px;
  const free = (p: At) => !swings.some((s) => onSwing(s, p.x, p.y, 3 / px)) && put.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 8 / px);
  // Every place round the walls, a pixel apart.
  const n = Math.max(1, Math.ceil(Math.max(x1 - x0, y1 - y0) * px)), ks = Array.from({ length: n + 1 }, (_, i) => i / n);
  const round = ks.flatMap((k): At[] => [{ x: x0 + k * (x1 - x0), y: y0 }, { x: x0 + k * (x1 - x0), y: y1 }, { x: x0, y: y0 + k * (y1 - y0) }, { x: x1, y: y0 + k * (y1 - y0) }]);
  return dots.map((m) => {
    if (m.t !== 'circle') return m;
    const far = (q: At) => Math.hypot(q.x - m.x, q.y - m.y), same = (p: number, q: number) => Math.abs(p - q) < EPS;
    const near = [{ x: m.x, y: m.y }, ...round].sort((p, q) => far(p) - far(q)).filter(free), own = near.filter((p) => same(p.x, m.x) || same(p.y, m.y));
    const at = own.find((p) => off(p) >= 7) ?? near.find((p) => off(p) >= 7) ?? near.reduce<At>((a, p) => (off(p) > off(a) + 0.25 ? p : a), near[0] ?? { x: m.x, y: m.y });
    put.push(at);
    return { ...m, ...at };
  });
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

/**
 * The stair's two flights, side by side in its well: the floor landing at its `land` end, the treads across the going
 * next to it, the mid-landing at the far end, the line between the flights.
 */
function stairOf(b: Rect, land: Side): Mark[] {
  const S = R.house.stair, vert = land === 'n' || land === 's', L = vert ? b.h : b.w, W = vert ? b.w : b.h;
  const lr = landingOf({ ...b, land }), depth = vert ? lr.h : lr.w, going = Math.max(0, Math.min(S.going, L - depth));
  const xy = (u: number, v: number): [number, number] => land === 's' ? [b.x + v, b.y + b.h - u] : land === 'n' ? [b.x + v, b.y + u] : land === 'e' ? [b.x + b.w - u, b.y + v] : [b.x + u, b.y + v];
  const step = going / S.treads, treads = Array.from({ length: S.treads + 1 }, (_, i) => `M${pt(xy(depth + i * step, 0))}L${pt(xy(depth + i * step, W))}`).join('');
  return [{ t: 'path', d: `${treads}M${pt(xy(depth, W / 2))}L${pt(xy(depth + going, W / 2))}`, c: 'faint' }];
}

/** The CSS pixels round the frame, and the most a metre takes: a small home is not blown up. */
const PAD = 12;

/**
 * One floor of the plan, laid out by the rules (engine/layout.ts) and drawn for a column `target` CSS pixels wide and at
 * most `tallest` high: each room at the sides the estimate prices, a part's own rooms (`on`) in tone and the rest faint; the
 * doors on the walls they share, the front door's arrow, the windows on outside walls, the points, the names and sides, the
 * stair, and a scale. A room a rule is broken for (`breaches`) is tinted, and an opening no rule allows there is dashed.
 */
export function planDrawing(l: Layout, home: Home, on: Set<string>, ft: boolean, target: number, floor: number, breaches: Breach[], tallest = Infinity,
  /** On a screen: no blank band over the rooms, and no point under a room's name. A paper keeps its drawing. */
  screen = false): PlanDrawing {
  const F = l.frame, foot = 30;
  // The way in, at the foot of the page (D-UX-396): a house's road or a flat's building lobby, and an arrow to the door.
  const ps = openingsAt(l, home).filter((x) => x.floor === floor), marks: Mark[] = [];
  const main = floor === 0 && !l.added ? ps.find((p) => p.o.type === 'main' && p.ok) : undefined;
  const S = main?.o.other ? l.spots.find((x) => x.id === main.o.other) : undefined;
  const lane = main && (S || (main.wall.horiz && main.wall.inside < 0)) ? 30 : 0;
  const px = Math.min((target - 2 * PAD) / F.w, (tallest - 2 * PAD - foot - lane) / F.h, MAX_PX), pad = PAD / px, ox = pad - F.x, oy = pad - F.y;
  const rooms = new Map(home.rooms.map((r) => [r.id, r])), bad = new Set(breaches.flatMap((b) => b.rooms));
  const boxes: Box[] = [
    ...l.spots.filter((s) => s.floor === floor).flatMap((s): Box[] => {
      const r = rooms.get(s.id), ps = partsOf(s), big = ps.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
      return r ? ps.map((q) => ({ id: s.id, r, kind: r.kind, x: q.x + ox, y: q.y + oy, w: q.w, h: q.h, on: on.has(s.id), tag: q === big })) : [];
    }),
    ...(l.stair ? [{ id: 'stair', r: null, kind: 'stair', x: l.stair.x + ox, y: l.stair.y + oy, w: l.stair.w, h: l.stair.h, on: true, tag: true }] : []),
    ...(l.lift ? [{ id: 'lift', r: null, kind: 'lift', x: l.lift.x + ox, y: l.lift.y + oy, w: l.lift.w, h: l.lift.h, on: true, tag: true }] : []),
  ];
  if (lane && main) {
    // The door's middle, or a new house's sit-out's middle where most open to the road; the lobby or the road below it.
    let u = S ? S.x + S.w / 2 : main.a + main.o.w / 2;
    if (S) {
      const G = l.spots.filter((x) => x.floor === 0 && x.id !== S.id).flatMap(partsOf).concat(l.stair ? [l.stair] : [], l.lift ? [l.lift] : []).filter((r) => r.y >= S.y + S.h - 1e-3);
      const iv = G.reduce((v, r) => minus(v, [r.x, r.x + r.w]), [[S.x, S.x + S.w]] as [number, number][]);
      const best = iv.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a), [S.x, S.x] as [number, number]);
      if (best[1] > best[0]) u = (best[0] + best[1]) / 2;
    }
    const top = S ? S.y + S.h : main.wall.at, f = 10 / px, y1 = F.y + F.h, band = 20 / px, mid = F.x + F.w / 2, left = u > mid;
    const word = l.lobby !== null ? 'Lobby' : 'Road', by = l.lobby !== null ? l.lobby : y1 + 6 / px, bh = l.lobby !== null ? y1 + 6 / px + band - l.lobby : band;
    marks.push({ t: 'rect', x: ox + F.x, y: oy + by, w: F.w, h: bh, c: 'pave' },
      { t: 'text', x: left ? ox + F.x + 8 / px : ox + F.x + F.w - 8 / px, y: oy + y1 + 6 / px + band / 2 + 0.36 * f, s: f, text: word, c: 'muted', a: left ? 'start' : 'end' });
    // The arrow: from the middle of the band up to the door's wall, its head at the wall.
    const x = ox + u, ya = oy + top + 2 / px, yb = oy + y1 + 6 / px + band / 2, k = 1 / px;
    marks.push({ t: 'path', d: `M${n3(x - k)} ${n3(yb)}L${n3(x - k)} ${n3(ya + 9 * k)}L${n3(x - 5 * k)} ${n3(ya + 9 * k)}L${n3(x)} ${n3(ya)}L${n3(x + 5 * k)} ${n3(ya + 9 * k)}L${n3(x + k)} ${n3(ya + 9 * k)}L${n3(x + k)} ${n3(yb)}Z`, c: 'entry' },
      { t: 'text', x: left ? x - 8 * k : x + 8 * k, y: (ya + yb) / 2 + 0.36 * f, s: f, text: 'Entrance', c: 'text', a: left ? 'end' : 'start', b: true });
  }
  // A house's upper floor stands over the one below (the stack rule): the floor below's outer edge, dashed under the rooms.
  const under = floor > 0 ? l.spots.filter((s) => s.floor === floor - 1).flatMap(partsOf) : [], below = under.length > 0;
  if (below) marks.push({ t: 'path', d: outline([...under, ...(l.stair ? [l.stair] : []), ...(l.lift ? [l.lift] : [])], ox, oy), c: 'below' });
  marks.push(...boxes.map((b): Mark => ({ t: 'rect', x: b.x, y: b.y, w: b.w, h: b.h, c: bad.has(b.id) ? 'room-bad' : b.on ? `room-${b.kind}` : 'old', ...(b.kind === 'lift' ? {} : { id: b.id }) })));
  const cuts: Cut[] = [], doors: string[] = [], front: string[] = [], wrong: string[] = [], wins: Mark[] = [], swings: Swing[] = [];
  // An open terrace is one floor: no line between its parts.
  for (const a of boxes) for (const b of boxes) if (a !== b && a.id === b.id && a.x <= b.x) { const e = edge(a, b); if (e) cuts.push(e); }
  let shafts = 0;
  for (const p of ps) {
    const s: Wall = p.wall.horiz ? { ...p.wall, at: p.wall.at + oy, from: p.wall.from + ox, to: p.wall.to + ox } : { ...p.wall, at: p.wall.at + ox, from: p.wall.from + oy, to: p.wall.to + oy };
    const a = p.a + (s.horiz ? ox : oy), w = p.o.w;
    cuts.push({ horiz: s.horiz, at: s.at, lo: a, hi: a + w });
    if (p.o.door) {
      const swing = (h: number, j: number): Swing => [at(s, h, 0), at(s, h, Math.abs(j - h)), at(s, j, 0)];
      swings.push(...(p.o.type === 'balcony' ? [swing(a, a + w / 2), swing(a + w, a + w / 2)] : [swing(a, a + w)]));
      // The front door's leaf and swing drawn firm: the way in reads first (D-UX-396).
      (!p.ok ? wrong : p.o.type === 'main' ? front : doors).push(p.o.type === 'balcony' ? leaf(s, a, a + w / 2) + leaf(s, a + w, a + w / 2) : leaf(s, a, a + w));
      if (p.o.type === 'main' && !lane) {
        const u = a + w / 2, k = 1 / px;
        marks.push({ t: 'path', d: `M${pt(at(s, u, -4 * k))}L${pt(at(s, u - 5 * k, -12 * k))}L${pt(at(s, u + 5 * k, -12 * k))}Z`, c: 'entry' });
      }
      continue;
    }
    // A bathroom's ventilator to the building's shaft: the duct drawn in its corner, a square crossed.
    if (p.onto === 'shaft') {
      const q = 11 / px, u = a + w / 2, P = at(s, u - q / 2, 0), Q = at(s, u + q / 2, q);
      wins.push({ t: 'rect', x: Math.min(P[0], Q[0]), y: Math.min(P[1], Q[1]), w: q, h: q, c: 'shaft' },
        { t: 'path', d: `M${pt(P)}L${pt(Q)}M${pt(at(s, u - q / 2, q))}L${pt(at(s, u + q / 2, 0))}`, c: 'line' });
      shafts++;
      continue;
    }
    const t = 2.6 / px, [x, y] = s.horiz ? [a, s.at - t] : [s.at - t, a];
    wins.push({ t: 'rect', x, y, w: s.horiz ? w : 2 * t, h: s.horiz ? 2 * t : w, c: 'win' }, { t: 'path', d: `M${pt(at(s, a, 0))}L${pt(at(s, a + w, 0))}`, c: 'line' });
    if (!p.ok) wrong.push(`M${pt(at(s, a - t, 2 * t))}L${pt(at(s, a + w + t, 2 * t))}`);
  }
  // The stair rises from the passage or the living room: its landing open to it, a flight wide.
  const stair = boxes.find((b) => b.id === 'stair');
  if (stair && l.stair && floor === 0 && !l.added) {
    const land = landingOf({ ...l.stair, x: stair.x, y: stair.y }), from = stairFrom(home);
    for (const b of boxes.filter((x) => from.includes(x.id)).sort((p, q) => from.indexOf(p.id) - from.indexOf(q.id))) {
      const e = edge(land, b);
      if (!e || e.hi - e.lo < R.house.stair.flight - 1e-3) continue;
      const mid = (e.lo + e.hi) / 2, half = Math.min(e.hi - e.lo, R.house.stair.flight) / 2;
      cuts.push({ ...e, lo: mid - half, hi: mid + half });
      break;
    }
  }
  // The lift's door opens onto the stair's landing, on every floor.
  const lift = boxes.find((b) => b.id === 'lift');
  if (lift && stair && l.stair) {
    const e = edge(landingOf({ ...l.stair, x: stair.x, y: stair.y }), lift);
    if (e) { const mid = (e.lo + e.hi) / 2, half = Math.min(e.hi - e.lo, R.house.lift.door) / 2; cuts.push({ ...e, lo: mid - half, hi: mid + half }); }
  }
  // The walls, each side cut where an opening stands.
  const walls = boxes.flatMap((b) => wallsOf(b).flatMap((s) => cuts.filter((c) => c.horiz === s.horiz && near(c.at, s.at)).reduce((v, c) => minus(v, [c.lo, c.hi]), [[s.from, s.to]] as [number, number][])
    .map(([p, q]) => `M${pt(at(s, p, 0))}L${pt(at(s, q, 0))}`))).join('');
  // One name for each kind of room: where one bedroom's full name does not fit, every bedroom takes the short one.
  const tagged = boxes.filter((b) => b.tag), core = (b: Box) => (b.kind === 'lift' ? 'Lift' : 'Stair'), full = (b: Box) => (b.r ? b.r.name : core(b)).replace(/\s*\(.*\)$/, '');
  const brief = new Set(tagged.filter((b) => (labelOf(b, px, ft, full(b))[0] as { text?: string } | undefined)?.text !== full(b)).map((b) => b.kind));
  // A name over its size stands by its letters' own height, which is a hair under the box its lines take.
  const names = new Map(tagged.map((b) => { const ls = labelOf(b, px, ft, b.r ? b.r.name : core(b), brief.has(b.kind)); return [b, screen && ls.length > 1 ? ls.map((m) => (m.t === 'text' ? { ...m, y: m.y + 1.2 / px } : m)) : ls] as const; }));
  for (const b of boxes) {
    if (b.kind === 'stair' && l.stair) { marks.push(...stairOf(b, l.stair.land)); continue; }
    // The lift's well: a box crossed corner to corner, as plans draw one.
    if (b.kind === 'lift') { marks.push({ t: 'path', d: `M${pt([b.x, b.y])}L${pt([b.x + b.w, b.y + b.h])}M${pt([b.x + b.w, b.y])}L${pt([b.x, b.y + b.h])}`, c: 'faint' }); continue; }
    if (b.on && b.r && b.tag) { const dots = dotsOf(b, pointsOf(b.r), px); marks.push(...(screen ? dotsClear(dots, names.get(b) ?? [], swings, b, px) : dots)); }
  }
  marks.push({ t: 'path', d: doors.join(''), c: 'faint' }, { t: 'path', d: front.join(''), c: 'line' }, { t: 'path', d: walls, c: 'wall' }, ...wins);
  if (wrong.length) marks.push({ t: 'path', d: wrong.join(''), c: 'bad' });
  for (const b of tagged) marks.push(...(names.get(b) ?? []).map((m) => (b.on || m.t !== 'text' ? m : { ...m, c: 'muted' as const, b: false })));
  // A scale under the plan: 10 ft (or 2 m; 5 m on a large plan) in two halves.
  const Lm = ft ? 10 / FT_PER_M : F.w > 16 ? 5 : 2, sy = pad + F.h + (lane + 14) / px, sx = pad, tk = 4 / px, f = 9.5 / px;
  marks.push({ t: 'path', d: `M${n3(sx)} ${n3(sy)}L${n3(sx + Lm)} ${n3(sy)}` + [0, 0.5, 1].map((k) => `M${n3(sx + k * Lm)} ${n3(sy - tk)}L${n3(sx + k * Lm)} ${n3(sy + tk)}`).join(''), c: 'line' },
    ...[0, 0.5, 1].map((k): Mark => ({ t: 'text', x: sx + k * Lm, y: sy + tk + f, s: f, text: k === 0 ? '0' : k === 1 ? (ft ? '10 ft' : `${Lm} m`) : (ft ? '5' : String(Lm / 2)), c: 'muted', a: k === 0 ? 'start' : 'middle' })));
  const named = boxes.filter((b) => b.r && b.tag).map((b) => `${(b.r as Room).name.replace(/\s*\(.*\)$/, '')} ${sidesText((b.r as Room).l, (b.r as Room).b, ft)}`);
  const where = floorNames(l)[floor];
  return { w: F.w + 2 * pad, h: F.h + 2 * pad + (foot + lane - PAD) / px, px, marks, floor, ox, oy, shafts, below, top: screen ? Math.max(0, Math.min(...boxes.map((b) => b.y)) - PAD / px) : 0,
    label: `A plan of the rooms${where ? ` on the ${where.toLowerCase()}` : ''}, each drawn to one scale: ${named.join('; ')}${stair ? (lift ? '; the stair and the lift' : '; and the stair') : ''}${lane ? `; the way in marked Entrance, from the ${l.lobby !== null ? 'building’s lobby' : 'road'} at the foot` : ''}${below ? '; the edge of the floor below dashed' : ''}${shafts ? `; ${shafts === 1 ? 'a bathroom vents' : `${shafts} bathrooms vent`} to the building’s shaft` : ''}.` };
}

/** The plan's counts, the ones the estimate prices (a part's own rooms only), and what it is laid out from. */
export function planView(e: ArchitectEstimate, ft: boolean, only: string[] | null): RoomsPlan {
  const mine = e.rooms.filter((r) => !only || only.includes(r.kind)), on = new Set(mine.map((r) => r.id)), priced = e.openings.filter((o) => on.has(o.room));
  const finish = Object.fromEntries(e.lines.filter((x) => x.room && /^floor/.test(x.family)).map((x) => [x.room as string, finishOf(x.entryName)]));
  return { home: homeOf(e), on: [...on], ft, rooms: mine.length, doors: priced.filter((o) => o.door).length, windows: priced.filter((o) => !o.door).length, points: mine.reduce((t, r) => t + pointsOf(r), 0), finish };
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
function flatSection(e: ArchitectEstimate, room: Room, ft: boolean, at?: number): Drawing {
  const H = e.heightM, min = R.height.min, wall = mm(R.openings.walls.external), slab = R.house.slab.m, W = room.l;
  const door = R.openings.bedroom, win = R.openings.window, top = Math.max(H, min) + slab;
  const px = at ?? Math.min((NARROW - 150) / (W + 2 * wall), (230) / (top + slab), 70), L = 58 / px + wall, Rt = 92 / px;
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
    { t: 'text', x: ox + W - 3 / px, y: H >= min ? Y(min) + 1.15 * f : Y(min) - 0.4 * f, s: f, text: `${len(min, ft)}, the Code minimum`, c: 'muted', a: 'end' },
    ...dim(ox + W + wall + 10 / px, Y(0), Y(H), [len(H, ft), 'ceiling'], 1, px, true),
    ...dim(ox - wall - 10 / px, Y(0), Y(dh), [len(dh, ft), 'door'], -1, px),
    { t: 'text', x: wx + ww / 2, y: Y(ws) + 1.2 * f, s: f, text: `sill ${len(ws, ft)}`, c: 'muted', a: 'middle' },
  ];
  return { w: L + W + wall + Rt, h: oy + slab + 10 / px, px, marks, label: `A cut through the ${room.name.toLowerCase()}: the ceiling ${len(H, ft)} high, the Code minimum ${len(min, ft)}; doors ${len(dh, ft)} high; windows from ${len(ws, ft)} up.` };
}

const FLOOR_NAME = ['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor'];
/**
 * A cut through a new house or the floors added, to scale: each floor, its ceiling and slab, the parapet and the stair cabin
 * on the terrace with the overhead tank; a house counted with a lift, the lift's well from its pit to its overhead; for a new house, the ground, the sump and the septic tank (or the city's sewer) as
 * symbols with their litres; for an extension, the house under the new floors, its floors unknown.
 */
function houseSection(e: ArchitectEstimate, ft: boolean, sewer: boolean, o: { at?: number; tall?: boolean } = {}): Drawing {
  const h = e.house as NonNullable<ArchitectEstimate['house']>, hs = R.house, H = e.heightM, F = h.floorToFloor, slab = hs.slab.m, wall = mm(R.openings.walls.external);
  const W = h.l, n = h.floors, T = (h.added ? 1 : 0) * F + n * F, top = T + hs.cabin.h + slab + 0.9, cabinW = Math.min(Math.max(hs.stair.l, hs.stair.w), W * 0.5);
  const under = h.added ? F * 0.6 : 1.5, aside = h.added ? 0 : 1.6;
  const px = o.at ?? Math.min((NARROW - 150) / (W + 2 * wall), 330 / (top + under), 40), L = 58 / px, Rt = 92 / px;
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
  // The lift's well, by the standard's sizes: from its pit under the ground floor to the overhead above the top floor it stops at.
  if (h.lift > 0) {
    const lw = hs.lift.w, lx = ox + W - cabinW + (cabinW - lw) / 2, y1 = (n - 1) * F + hs.lift.overhead;
    marks.push({ t: 'rect', x: lx, y: Y(y1), w: lw, h: y1 + hs.lift.pit, c: 'shaft' },
      { t: 'text', x: lx + lw / 2, y: Y(H / 2) + 0.36 * f, s: f, text: 'Lift', c: 'text', a: 'middle' });
  }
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
    ...dim(R0, Y(T), Y(T + hs.cabin.h), [len(hs.cabin.h, ft), h.lift > 0 ? 'cabin' : 'stair cabin'], 1, px),
    ...dim(L0, Y(T), Y(T + p), [len(p, ft), 'parapet'], -1, px));
  if (o.tall) {
    // The house's whole height from the ground to its terrace, and the bye-laws' height from which a lift is asked for.
    const at = R.house.lift.atM;
    marks.push(...dim(L0, Y(0), Y(T), [len(T, ft), 'tall'], -1, px, true),
      { t: 'path', d: `M${n3(ox - wall - 4 / px)} ${n3(Y(at))}L${n3(R0 - 3 / px)} ${n3(Y(at))}`, c: 'dash' },
      { t: 'text', x: R0, y: Y(at) - 0.3 * f, s: f, text: `${ft ? len(at, ft) : `${+at.toFixed(2)} m`}: a lift`, c: 'warn', a: 'start', b: true },
      { t: 'text', x: R0, y: Y(at) + 1.1 * f, s: f, text: 'by the bye-laws', c: 'muted', a: 'start' });
  }
  if (!h.added) {
    if (!o.tall) marks.push(...dim(L0, Y(0), Y(H), [len(H, ft), 'ceiling'], -1, px));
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
    label: `A cut through the house: ${words}, ${len(F, ft)} floor to floor with ${len(H, ft)} ceilings; a ${len(p, ft)} parapet and ${/^(8|11|18)/.test(len(hs.cabin.h, ft)) ? 'an' : 'a'} ${len(hs.cabin.h, ft)} stair ${h.lift > 0 ? 'and lift ' : ''}cabin on the terrace${h.lift > 0 ? `, the lift’s well from a ${len(hs.lift.pit, ft)} pit to ${len(hs.lift.overhead, ft)} over the top floor,` : ''} with a ${inr(w.tank)} litre tank${h.added ? '' : `; a ${inr(w.sump)} litre sump${sewer ? ' and the city’s sewer' : ` and a ${inr(w.septic)} litre septic tank`}`}.` };
}
const water = (bhk: ArchitectEstimate['bhk']) => waterOf(bhk);

// ---- A new house on its plot ----

/**
 * The plot from above, to scale, its front at the bottom: the house's outline in it (its sides; the rule's margins when the
 * plot is planned), the compound wall round it with the gate, the open ground paved. A plot smaller than the house shows
 * the house's outline running over it.
 */
function plotDrawing(e: ArchitectEstimate, ft: boolean, at?: number): Drawing {
  const h = e.house as NonNullable<ArchitectEstimate['house']>, m = R.house.plot, o = R.house.outside, PW = h.plot.b, PL = h.plot.l;
  const EW = Math.max(PW, h.b), EL = Math.max(PL, h.l), px = at ?? Math.min((NARROW - 110) / EW, 300 / EL, 40), pad = 16 / px, Rt = 70 / px, foot = 40 / px, f = 10 / px;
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

// ---- A figure outside the usual rules, drawn (MODE1c, ledger UX-39.7) ----

/**
 * One flight of the stair, to scale, from the side: its risers at this floor to floor (half a floor a flight, 9 risers of
 * the rule's 8 treads), the Code's steepest (190 mm risers) dashed over it, a person at its foot. Lines and a light wash.
 */
function stairFlight(F: number, ft: boolean, at?: number): Drawing {
  const st = R.house.stair, k = st.treads + 1, t = st.going / st.treads, r = F / (2 * k), rMax = st.riserMax, rise = F / 2;
  const top = Math.max(rise, k * rMax, 1.7) + 0.1, W = 0.7 + st.going + st.landing;
  const px = at ?? Math.min((NARROW - 8 - 76) / W, 200 / top, 80), L = 8 / px, Rt = 76 / px, f = 10 / px;
  const oy = top + 30 / px, Y = (v: number) => oy - v, x0 = L + 0.7, end = x0 + st.going + st.landing;
  const steps = (h: number, n: number, last: number) => {
    let d = `M${n3(x0)} ${n3(Y(0))}`;
    for (let i = 0; i < n; i++) d += `V${n3(Y((i + 1) * h))}H${n3(i < n - 1 ? x0 + (i + 1) * t : last)}`;
    return d;
  };
  const riser = Math.round(r * 1000), over = r > rMax + 1e-9, max = Math.round(rMax * 1000);
  const marks: Mark[] = [
    { t: 'path', d: `${steps(r, k, end)}V${n3(Y(0))}Z`, c: 'old' },
    { t: 'path', d: `M${n3(L)} ${n3(Y(0))}L${n3(end + 4 / px)} ${n3(Y(0))}`, c: 'line' },
    { t: 'path', d: steps(r, k, end), c: 'wall' },
    { t: 'path', d: steps(rMax, k, x0 + st.going), c: 'dash' },
    person(L + 0.3, Y(0), 1.7),
    { t: 'text', x: x0 + st.going + 4 / px, y: Y(k * rMax) - 0.5 * f, s: f, text: `${max} mm at most`, c: 'muted', a: over ? 'end' : 'start' },
    { t: 'text', x: L, y: Y(top) - 0.2 * f, s: 1.2 * f, text: `${riser} mm a step`, c: over ? 'warn' : 'text', a: 'start', b: true },
    ...dim(end + 10 / px, Y(0), Y(rise), [len(rise, ft), 'a flight'], 1, px),
  ];
  return { w: end + Rt, h: oy + 6 / px, px, marks,
    label: `One flight of the stair: ${k} steps of ${riser} mm rise half a floor, ${len(rise, ft)}, over ${st.treads} treads of ${Math.round(t * 1000)} mm; the Code's steepest for a house, ${max} mm a step, dashed over it${over ? '; the steps stand above it' : ''}.` };
}

/** The steel a sq ft as typed and as usual, against the bands that fit a house of so many floors; this house's band stronger. */
function steelDrawing(typed: number, usual: number, floors: number): Drawing {
  const bands = R.house.tall.bands, maxK = Math.ceil(Math.max(typed, usual, ...bands.map((b) => b.high)) + 0.5);
  const pad = 20, px = (NARROW - 2 * pad) / maxK, f = 10 / px, row = 18 / px, gap = 30 / px, L = pad / px;
  const X = (k: number) => L + k, top = 52 / px;
  const mine = bands.findIndex((b) => b.upTo === undefined || floors <= b.upTo);
  const marks: Mark[] = [];
  bands.forEach((b, i) => {
    const y = top + i * (row + gap), from = i === 0 ? 1 : (bands[i - 1].upTo ?? 0) + 1;
    marks.push({ t: 'rect', x: X(b.low), y, w: b.high - b.low, h: row, c: i === mine ? 'room-living' : 'old' },
      { t: 'path', d: `M${n3(X(b.low))} ${n3(y)}h${n3(b.high - b.low)}v${n3(row)}h${n3(b.low - b.high)}Z`, c: i === mine ? 'line' : 'faint' },
      { t: 'text', x: X(0), y: y - 6 / px, s: f, text: `${b.upTo !== undefined ? `Up to ${b.upTo} floors` : `${from} floors and up`}: ${b.low}–${b.high} kg${i === mine ? ', this house' : ''}`, c: i === mine ? 'text' : 'muted', a: 'start', b: i === mine });
  });
  const bottom = top + bands.length * (row + gap) - gap, axis = bottom + 8 / px;
  marks.push({ t: 'path', d: `M${n3(X(0))} ${n3(axis)}H${n3(X(maxK))}` + Array.from({ length: maxK + 1 }, (_, k) => `M${n3(X(k))} ${n3(axis)}v${n3(4 / px)}`).join(''), c: 'line' });
  for (let k = 0; k <= maxK; k++) marks.push({ t: 'text', x: X(k), y: axis + 4 / px + 1.1 * f, s: f, text: String(k), c: 'muted', a: 'middle' });
  marks.push({ t: 'text', x: X(maxK), y: axis + 4 / px + 2.4 * f, s: f, text: 'kg per sq ft', c: 'muted', a: 'end' });
  marks.push({ t: 'path', d: `M${n3(X(typed))} ${n3(top - 24 / px)}V${n3(axis)}`, c: 'bad' },
    { t: 'text', x: X(typed), y: top - 28 / px, s: 1.1 * f, text: `${typed} kg entered`, c: 'warn', a: typed > maxK * 0.7 ? 'end' : typed < maxK * 0.3 ? 'start' : 'middle', b: true },
    { t: 'path', d: `M${n3(X(usual))} ${n3(top)}V${n3(bottom)}`, c: 'wall' });
  const h = axis + 4 / px + 3.8 * f + 6 / px;
  marks.push({ t: 'text', x: X(usual), y: h - 4 / px, s: f, text: `${usual} kg, the usual`, c: 'text', a: usual > maxK * 0.7 ? 'end' : 'middle', b: true });
  return { w: maxK + 2 * L, h, px, marks,
    label: `Steel per sq ft: ${typed} kg entered, ${usual} kg the usual; ${bands.map((b) => `${b.low}–${b.high} kg ${b.upTo !== undefined ? `up to ${b.upTo} floors` : 'for more floors'}`).join(', ')}; this house has ${floors}.` };
}

/** A note's drawing: as typed and, beside it at the same scale, with the usual figure; the steel is one chart. */
export interface MisfitDrawn { typed: Drawing; usual?: Drawing; words: { typed: string; usual?: string } }
/**
 * The drawing for a figure outside the usual rules (Rahul, 09-12-2026, ledger UX-39.7: "draw the structure as per their
 * dimensions so that they can see how it looks if it looks absurd"), from two estimates: `e` as typed and `u` with the
 * note's usual figure taken. Every figure is the engine's.
 */
export function misfitDrawn(field: 'height' | 'lift' | 'steel' | 'plot', e: ArchitectEstimate, u: ArchitectEstimate, ft: boolean, typedSteel?: number): MisfitDrawn | undefined {
  const h = e.house, hu = u.house;
  if (!h || !hu) return undefined;
  if (field === 'plot') {
    const at = Math.min(plotDrawing(e, ft).px, plotDrawing(u, ft).px);
    return { typed: plotDrawing(e, ft, at), usual: plotDrawing(u, ft, at), words: { typed: 'As entered', usual: hu.floors !== h.floors ? `On ${hu.floors} floors` : 'The usual plot' } };
  }
  if (field === 'lift' || field === 'height') ft = false;
  if (field === 'lift') {
    const at = Math.min(houseSection(e, ft, false, { tall: true }).px, houseSection(u, ft, false, { tall: true }).px);
    return { typed: houseSection(e, ft, false, { at, tall: true }), usual: houseSection(u, ft, false, { at, tall: true }), words: { typed: 'No lift, as entered', usual: 'With the lift' } };
  }
  if (field === 'height') {
    if (e.heightM >= R.height.min) {
      const at = Math.min(stairFlight(h.floorToFloor, ft).px, stairFlight(hu.floorToFloor, ft).px);
      return { typed: stairFlight(h.floorToFloor, ft, at), usual: stairFlight(hu.floorToFloor, ft, at), words: { typed: `At ${len(e.heightM, ft)}, as entered`, usual: `At ${len(u.heightM, ft)}` } };
    }
    const room = (x: ArchitectEstimate) => x.rooms.filter((r) => r.kind === 'living' || r.kind === 'bedroom').sort((a, b) => b.l - a.l)[0] ?? x.rooms[0];
    const at = Math.min(flatSection(e, room(e), ft).px, flatSection(u, room(u), ft).px);
    return { typed: flatSection(e, room(e), ft, at), usual: flatSection(u, room(u), ft, at), words: { typed: `At ${len(e.heightM, ft)}, as entered`, usual: `At ${len(u.heightM, ft)}` } };
  }
  return { typed: steelDrawing(typedSteel ?? h.steel, hu.steel, h.floors), words: { typed: 'Steel per sq ft' } };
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
  // The cut goes through a room the Code's least height is for: the part's largest lived-in room, else the home's (a
  // bathroom or a kitchen alone is cut through the home's, whose ceiling it shares).
  const lived = (rs: Room[]) => rs.filter((r) => r.kind === 'living' || r.kind === 'bedroom' || r.kind === 'study').sort((a, b) => b.l - a.l)[0];
  const biggest = lived(e.rooms.filter((r) => !only || only.includes(r.kind))) ?? lived(e.rooms) ?? e.rooms[0];
  const added = !!e.house?.added, steel = e.house ? e.house.steel : R.house.thumb.steel;
  return {
    plan: planView(e, ft, only),
    section: e.house ? houseSection(e, ft, sewer) : flatSection(e, biggest, ft),
    ...(e.house && !added ? { plot: plotDrawing(e, ft) } : {}),
    city: cityFactor(e.city) === null ? null : { name: e.cityName, factor: e.cityFactor,
      cities: R.cities.list.map((c) => ({ name: c.name, factor: cityFactor(c.id) as number, on: c.id === e.city })) },
    ...(e.house && !added ? { thumb: THUMB.map(([k, what, unit]) => ({ what, n: k === 'steel' ? steel : R.house.thumb[k], unit })) } : {}),
    ...(e.stages ? { stages: e.stages.map((x) => ({ name: x.name, share: x.share })) } : {}),
    words: {
      height: e.house ? `${len(e.house.floorToFloor, ft)} floor to floor` : `Ceiling ${len(e.heightM, ft)}`,
      ...(e.house && !added ? { plot: `${sidesText(e.house.plot.l, e.house.plot.b, ft)}, ${ft ? `${inr(Math.round(e.house.plot.sqm * SQFT_PER_SQM))} sq ft` : `${inr(e.house.plot.sqm, 1)} sq m`}` } : {}),
    },
  };
}
