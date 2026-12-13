/**
 * A commercial building, drawn (EST10b): its ground floor from above on its plot, the road at the foot, and a cut across
 * it from the terrace down through the basements to the raft, each to one scale. Pure: a list of marks in metres, as
 * drawing.ts's and shed-drawing.ts's, so the page and any paper read it alike.
 *
 * Every figure drawn or written is the engine's (CLAUDE.md 12): the floor's sides and its column grid, the stairs and
 * lifts, the floors and basements with their heights, the raft or footings, the plot with its margin and the cars left in
 * the open (engine/commercial.ts `Block`, from the `commercial` rules of engine/data/architect.json). A stair's size
 * comes from the Code's width, riser and tread (`flightOf`), a lift's well from IS 14665's smallest (the house's
 * `lift`). Where the stairs and lifts stand (at the back, two stairs apart in the far corners) and where the open cars
 * park (at the road end of the plot) are the drawing's only choices; they change no figure.
 */
import { flightOf, type Block } from '../../../engine/commercial';
import { R } from '../../../engine/architect-rules';
import { FT_PER_M } from '../../../engine/library';
import { NARROW, WIDE, type Drawing, type Mark } from './drawing';

const n3 = (x: number) => String(+x.toFixed(3));
const len = (m: number, ft: boolean) => (ft ? `${+(m * FT_PER_M).toFixed(1)} ft` : `${m.toFixed(2)} m`);
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
/** The width a line of words takes, in CSS pixels, at a size: an even guess, a little wide, so a word never runs past. */
const wide = (text: string, size: number, b = false) => text.length * size * (b ? 0.6 : 0.55);

/** The building's two drawings at the phone's width and the wide screen's, and their facts in a line each. */
export interface BlockDrawn { plan: Drawing; planWide: Drawing; cut: Drawing; cutWide: Drawing; facts: { plan: string; cut: string } }

/** A dimension line across, from x1 to x2 at y, its words under it. */
function across(x1: number, x2: number, y: number, words: string, px: number): Mark[] {
  const t = 4 / px, f = 11 / px;
  return [{ t: 'path', d: `M${n3(x1)} ${n3(y)}L${n3(x2)} ${n3(y)}M${n3(x1 - t)} ${n3(y + t)}L${n3(x1 + t)} ${n3(y - t)}M${n3(x2 - t)} ${n3(y + t)}L${n3(x2 + t)} ${n3(y - t)}`, c: 'line' },
    { t: 'text', x: (x1 + x2) / 2, y: y + 1.25 * f, s: f, text: words, c: 'text', a: 'middle', b: true }];
}
/** A dimension line from y1 to y2 at x, ticked at both ends, its words to the right. */
function upright(x: number, y1: number, y2: number, words: [string, string], px: number, strong = false, at?: number): Mark[] {
  const t = 4 / px, f = 11 / px, z = 9.5 / px, mid = at ?? (y1 + y2) / 2;
  return [
    { t: 'path', d: `M${n3(x)} ${n3(y1)}L${n3(x)} ${n3(y2)}M${n3(x - t)} ${n3(y1 + t)}L${n3(x + t)} ${n3(y1 - t)}M${n3(x - t)} ${n3(y2 + t)}L${n3(x + t)} ${n3(y2 - t)}`, c: 'line' },
    { t: 'text', x: x + 6 / px, y: mid - 0.1 * f, s: f, text: words[0], c: 'text', b: strong },
    { t: 'text', x: x + 6 / px, y: mid + 0.36 * f + z, s: z, text: words[1], c: 'muted' },
  ];
}
/** A person's outline standing at (x, floor), 1.7 m tall: for scale only. */
function person(x: number, floor: number): Mark {
  const y = (v: number) => n3(floor - v), X = (v: number) => n3(x + v), r = 0.11;
  return { t: 'path', c: 'person', d: `M${X(-r)} ${y(1.58)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
    + `M${X(-0.2)} ${y(1.42)}L${X(0.2)} ${y(1.42)}L${X(0.24)} ${y(0.82)}L${X(0.14)} ${y(0.82)}L${X(0.12)} ${y(0)}L${X(0.02)} ${y(0)}L${X(0)} ${y(0.72)}L${X(-0.02)} ${y(0)}L${X(-0.12)} ${y(0)}L${X(-0.14)} ${y(0.82)}L${X(-0.24)} ${y(0.82)}Z` };
}

/** A stair's well from above: two flights side by side, as wide as the Code asks, as long as a storey's treads and the mid-landing. */
export function stairWell(storey: number): { w: number; l: number } {
  const S = R.commercial.stairs, f = flightOf(storey);
  return { w: 2 * S.width, l: (f.treads / 2) * S.tread + S.width };
}
/**
 * Where the stairs and lifts stand on a floor `w` wide (x from its left wall, y from its back wall): one stair at the back
 * in the middle, the lifts beside it; two or more stairs as far apart as the floor allows, the first two in the back
 * corners and the rest down the side walls; the lifts in a row at the back between them.
 */
export function coreSpots(b: Pick<Block, 'w' | 'l' | 'stairs' | 'lifts' | 'storey'>): { stairs: { x: number; y: number }[]; lifts: { x: number; y: number }[]; well: { w: number; l: number }; lift: { w: number; d: number } } {
  const well = stairWell(b.storey), L = R.house.lift, lift = { w: L.w, d: L.d };
  if (b.stairs <= 1) {
    const run = well.w + b.lifts * lift.w, x0 = (b.w - run) / 2;
    return { stairs: [{ x: x0, y: 0 }], lifts: Array.from({ length: b.lifts }, (_, i) => ({ x: x0 + well.w + i * lift.w, y: 0 })), well, lift };
  }
  const stairs = Array.from({ length: b.stairs }, (_, i) => ({ x: i % 2 ? b.w - well.w : 0, y: Math.floor(i / 2) * (well.l + 1) }));
  const x0 = (b.w - b.lifts * lift.w) / 2;
  return { stairs, lifts: Array.from({ length: b.lifts }, (_, i) => ({ x: x0 + i * lift.w, y: 0 })), well, lift };
}

/** What the ground floor holds, in a word or two. */
const groundOf = (b: Block) => (b.holds === 'offices' ? 'Offices' : 'Shops');

/**
 * The ground floor from above, to scale, the road at the foot: the plot and its wall with the gate (when the site is
 * priced), the cars left in the open at the road end, the floor with a column at every point of its grid, the stairs and
 * lifts at the back, and the way in marked Entrance.
 */
export function blockPlan(b: Block, ft: boolean, o: { site: boolean; at?: number; wide?: boolean }): Drawing {
  const C = R.commercial, gateW = C.gate.w;
  const PW = o.site ? b.plot.b : b.w, PL = o.site ? b.plot.l : b.l;
  // The building in the middle across, its back the margin from the plot's back (less on a tight plot); the open cars at the road.
  const side = o.site ? (PW - b.w) / 2 : 0, rear = o.site ? Math.max(0, Math.min(b.plot.margin, (PL - b.l) / 2)) : 0;
  const park = o.site && b.carsOpen > 0 ? Math.max(0, Math.min((b.carsOpen * C.parking.open) / PW, PL - b.l - rear)) : 0;
  // A strip of open cars deeper than the floor is long is drawn cut short across a break, so the building is not lost in it.
  const shown = Math.min(park, Math.max(b.l * 0.6, 12)), short = park - shown;
  const px = o.at ?? Math.min(((o.wide ? WIDE : NARROW) - 110) / PW, (o.wide ? 560 : 440) / (PL - short), 40);
  const ground = groundOf(b), size = `${len(b.l, ft)} × ${len(b.w, ft)}`, gateText = o.site ? `Entrance, gate ${len(gateW, ft)}` : 'Entrance';
  const carsText = many(b.carsOpen, 'car'), plotText = `Plot ${len(PL, ft)} × ${len(PW, ft)}`;
  // The words centred on the drawing never run past it: a narrow floor takes margin enough for its widest (EST9b's lesson).
  const half = (Math.max(wide(ground, 11, true), wide(size, 10), wide(`${len(b.w, ft)} wide`, 11, true), park ? wide(`${carsText} in the open`, 10) : 0, o.site ? wide(plotText, 10) : 0) / 2 + 4) / px;
  const f = 10 / px, pad = 16 / px, top = pad + 14 / px, ox = Math.max(pad, half - PW / 2), oy = top, Rt = 80 / px, foot = 70 / px;
  const sx = ox + side, sy = oy + rear, front = sy + b.l, low = oy + PL - short;
  const marks: Mark[] = [];
  if (o.site) {
    const gx = ox + PW / 2 - gateW / 2;
    marks.push({ t: 'rect', x: ox, y: oy, w: PW, h: PL - short, c: 'pave' },
      { t: 'path', d: `M${n3(gx)} ${n3(low)}L${n3(ox)} ${n3(low)}L${n3(ox)} ${n3(oy)}L${n3(ox + PW)} ${n3(oy)}L${n3(ox + PW)} ${n3(low)}L${n3(gx + gateW)} ${n3(low)}`, c: 'wall' },
      { t: 'path', d: `M${n3(gx)} ${n3(low)}l${n3(gateW / 2)} ${n3(-gateW / 4)}M${n3(gx + gateW)} ${n3(low)}l${n3(-gateW / 2)} ${n3(-gateW / 4)}`, c: 'faint' });
  }
  if (park > 0) {
    // The open cars: the ground they take, the engine's count of them at its area a car, along the road end of the plot.
    const py = low - shown, ty = short ? py + shown * 0.35 : py + shown / 2;
    marks.push({ t: 'rect', x: ox, y: py, w: PW, h: shown, c: 'shaft' },
      { t: 'path', d: `M${n3(ox)} ${n3(py)}h${n3(PW)}`, c: 'below' });
    if (short) {
      // The break: a zigzag across the strip and past its walls, the plot's true length still written over it.
      const by = py + shown * 0.72, z = 6 / px, e = 5 / px, mid = ox + PW / 2;
      marks.push({ t: 'path', c: 'line', d: `M${n3(ox - e)} ${n3(by)}L${n3(mid - z)} ${n3(by)}L${n3(mid - z / 2)} ${n3(by - z)}L${n3(mid + z / 2)} ${n3(by + z)}L${n3(mid + z)} ${n3(by)}L${n3(ox + PW + e)} ${n3(by)}` });
    }
    if (shown * px >= 26) marks.push({ t: 'text', x: ox + PW / 2, y: ty - 0.15 * f, s: f, text: 'Parking', c: 'text', a: 'middle', b: true },
      { t: 'text', x: ox + PW / 2, y: ty + 1.05 * f, s: f, text: `${carsText} in the open`, c: 'muted', a: 'middle' });
  }
  // The floor, its grid of bays faint and a column at every point of it.
  marks.push({ t: 'rect', x: sx, y: sy, w: b.w, h: b.l, c: 'room-passage' });
  for (let i = 1; i < b.bx; i++) marks.push({ t: 'path', d: `M${n3(sx)} ${n3(sy + (b.l * i) / b.bx)}h${n3(b.w)}`, c: 'faint' });
  for (let j = 1; j < b.by; j++) marks.push({ t: 'path', d: `M${n3(sx + (b.w * j) / b.by)} ${n3(sy)}v${n3(b.l)}`, c: 'faint' });
  // The stairs and lifts at the back, each well to scale.
  const core = coreSpots(b), k = 1 / px;
  for (const s of core.stairs) {
    const x = sx + s.x, y = sy + s.y, { w, l } = core.well, going = l - R.commercial.stairs.width, treads = Math.max(1, Math.round(flightOf(b.storey).treads / 2));
    const steps = Array.from({ length: treads + 1 }, (_, i) => `M${n3(x)} ${n3(y + l - (going * i) / treads)}h${n3(w)}`).join('');
    marks.push({ t: 'rect', x, y, w, h: l, c: 'room-stair' }, { t: 'path', d: `${steps}M${n3(x + w / 2)} ${n3(y + l)}v${n3(-going)}`, c: 'faint' },
      { t: 'path', d: `M${n3(x)} ${n3(y)}h${n3(w)}v${n3(l)}h${n3(-w)}Z`, c: 'line' });
  }
  for (const s of core.lifts) {
    const x = sx + s.x, y = sy + s.y, { w, d } = core.lift;
    marks.push({ t: 'rect', x, y, w, h: d, c: 'shaft' }, { t: 'path', d: `M${n3(x)} ${n3(y)}l${n3(w)} ${n3(d)}M${n3(x + w)} ${n3(y)}l${n3(-w)} ${n3(d)}`, c: 'faint' });
  }
  const c = Math.max(0.35, 3.5 / px);
  for (let i = 0; i <= b.bx; i++) for (let j = 0; j <= b.by; j++)
    marks.push({ t: 'rect', x: sx + (b.w * j) / b.by - c / 2, y: sy + (b.l * i) / b.bx - c / 2, w: c, h: c, c: 'dot' });
  marks.push({ t: 'path', d: `M${n3(sx)} ${n3(sy)}h${n3(b.w)}v${n3(b.l)}h${n3(-b.w)}Z`, c: 'wall' });
  // What the floor holds, in the open floor in front of the core.
  const back = Math.max(core.well.l, core.lifts.length ? core.lift.d : 0), cx = sx + b.w / 2, bay = b.l / b.bx;
  const cy = b.l - bay >= back ? sy + b.l - bay / 2 : sy + back + (b.l - back) / 2;
  marks.push({ t: 'text', x: cx, y: cy - 0.2 * f, s: 1.1 * f, text: ground, c: 'text', a: 'middle', b: true },
    { t: 'text', x: cx, y: cy + 1.1 * f, s: f, text: size, c: 'muted', a: 'middle' });
  // The way in: through the gate from the road, or to the building's front.
  const ya = (o.site ? low : front) + 6 * k, yb = ya + 18 * k, ex = o.site ? ox + PW / 2 : cx;
  marks.push({ t: 'path', d: `M${n3(ex - k)} ${n3(yb)}L${n3(ex - k)} ${n3(ya + 9 * k)}L${n3(ex - 5 * k)} ${n3(ya + 9 * k)}L${n3(ex)} ${n3(ya)}L${n3(ex + 5 * k)} ${n3(ya + 9 * k)}L${n3(ex + k)} ${n3(ya + 9 * k)}L${n3(ex + k)} ${n3(yb)}Z`, c: 'entry' },
    { t: 'text', x: ex + 8 * k, y: (ya + yb) / 2 + 0.36 * f, s: f, text: gateText, c: 'text', b: true });
  marks.push(...across(sx, sx + b.w, yb + 14 * k, `${len(b.w, ft)} wide`, px));
  marks.push(...upright(Math.max(ox + PW, sx + b.w) + 12 / px, sy + b.l, sy, [len(b.l, ft), 'long'], px, true));
  if (o.site) marks.push({ t: 'text', x: ox + PW / 2, y: oy - 0.5 * f, s: f, text: plotText, c: 'muted', a: 'middle' });
  const w = Math.max(Math.max(ox + PW, sx + b.w) + Rt, ox + PW / 2 + half, ex + (12 + wide(gateText, 10, true)) / px);
  return { w, h: low + foot, px, marks,
    label: `The ground floor from above, the road at the foot: ${ground.toLowerCase()} on a floor ${len(b.l, ft)} long and ${len(b.w, ft)} wide, a column every ${len(b.bay, ft)} or less, `
      + `${b.columns} in all; ${many(b.stairs, 'stair')}${b.lifts ? ` and ${many(b.lifts, 'lift')}` : ''} at the back`
      + `${o.site ? `; the plot ${len(PL, ft)} by ${len(PW, ft)}, walled, with a ${len(gateW, ft)} gate${b.carsOpen ? `, ${carsText} parked in the open at the road end${short ? ', the strip drawn cut short' : ''}` : ''}` : ''}.` };
}

/**
 * A cut across the building, to scale: the floors stacked on their slabs to the terrace, a column on every grid line, the
 * basements below the ground in their walls, the raft under them or the footings under the columns, and a person for
 * scale; the height to the terrace and the depth below the ground.
 */
export function blockCut(b: Block, ft: boolean, o: { at?: number; wide?: boolean } = {}): Drawing {
  const C = R.commercial, W = b.w, H = b.height, dig = b.basements * b.deep, plinth = b.basements ? 0 : C.plinth.d, D = dig + plinth + b.footingT;
  const px = o.at ?? Math.min(((o.wide ? WIDE : NARROW) - 195) / W, (o.wide ? 420 : 300) / (H + D + 1), 60);
  const f = 10 / px, L = 20 / px, Rt = 155 / px, ox = L, oy = 24 / px + H, Y = (v: number) => oy - v;
  const slab = Math.max(C.slab.m, 2 / px), col = Math.max(0.3, 3 / px), wall = Math.max(0.3, 3 / px), low = Y(-D);
  const marks: Mark[] = [
    // The ground each side of the building.
    { t: 'path', d: `M${n3(ox - L * 0.8)} ${n3(Y(0))}L${n3(ox)} ${n3(Y(0))}M${n3(ox + W)} ${n3(Y(0))}L${n3(ox + W + 2.4 / px * 4)} ${n3(Y(0))}`, c: 'earth' },
  ];
  if (b.basements) {
    marks.push({ t: 'rect', x: ox, y: Y(0), w: W, h: dig, c: 'old' },
      { t: 'rect', x: ox - wall, y: Y(0), w: wall, h: dig + b.footingT, c: 'slab' }, { t: 'rect', x: ox + W, y: Y(0), w: wall, h: dig + b.footingT, c: 'slab' });
    for (let k = 1; k < b.basements; k++) marks.push({ t: 'rect', x: ox, y: Y(-k * b.deep), w: W, h: slab, c: 'slab' });
    marks.push({ t: 'rect', x: ox - wall, y: Y(-dig), w: W + 2 * wall, h: b.footingT, c: 'slab' });
  } else if (b.raft) marks.push({ t: 'rect', x: ox, y: Y(-plinth), w: W, h: b.footingT, c: 'slab' });
  else {
    // Under each column its footing, as wide as the engine's footings share out among the columns.
    const pad = Math.min(W / (b.by + 1), Math.sqrt(b.footArea / b.columns));
    for (let j = 0; j <= b.by; j++) marks.push({ t: 'rect', x: Math.min(Math.max(ox, ox + (W * j) / b.by - pad / 2), ox + W - pad), y: Y(-plinth), w: pad, h: b.footingT, c: 'slab' });
  }
  // The floors: a slab at the ground and at every storey to the terrace.
  for (let i = 0; i <= b.floors; i++) marks.push({ t: 'rect', x: ox, y: Y(i * b.storey), w: W, h: slab, c: 'slab' });
  for (let j = 0; j <= b.by; j++) {
    const x = Math.min(Math.max(ox, ox + (W * j) / b.by - col / 2), ox + W - col);
    marks.push({ t: 'rect', x, y: Y(H), w: col, h: H + dig + plinth, c: 'slab' });
  }
  marks.push(person(ox + Math.min(2.5, W * 0.25), Y(0)));
  // The floors and basements by name where a storey has room for a line of words; the top floor and the ground always.
  const fits = b.storey * px >= 12, fs = Math.min(f, (b.storey * px * 0.72) / px), name = (i: number) => (i === 0 ? 'Ground floor' : `Floor ${i}`), tx = ox + W / 2;
  if (fits) for (let i = 0; i < b.floors; i++) {
    if (b.floors > 6 && i > 1 && i < b.floors - 1) continue;
    marks.push({ t: 'text', x: tx, y: Y(i * b.storey + b.storey / 2) + 0.36 * fs, s: fs, text: name(i), c: 'text', a: 'middle', b: i === 0 });
  }
  if (fits && b.floors > 6) marks.push({ t: 'text', x: tx, y: Y((b.floors / 2) * b.storey) + 0.36 * fs, s: fs, text: '…', c: 'muted', a: 'middle' });
  const fb = Math.min(f, (b.deep * px * 0.72) / px);
  if (b.basements && b.deep * px >= 12) for (let k = 1; k <= b.basements; k++)
    marks.push({ t: 'text', x: tx, y: Y(-(k - 0.5) * b.deep) + 0.36 * fb, s: fb, text: `Basement ${k}`, c: 'text', a: 'middle' });
  const dx = ox + W + wall + 10 / px;
  marks.push(...upright(dx, Y(0), Y(H), [len(H, ft), 'to the terrace'], px, true));
  const under = Math.max((Y(0) + low) / 2, (Y(0) + Y(H)) / 2 + 34 / px);
  if (D > 0) marks.push(...upright(dx, Y(0), low, [len(D, ft), b.basements ? `to the raft’s foot` : 'to the footings’ foot'], px, false, under));
  marks.push(...across(ox, ox + W, low + 10 / px, `${len(W, ft)} across`, px));
  const what = b.basements ? `${many(b.basements, 'basement')} of ${len(b.deep, ft)} below the ground on a raft ${len(b.footingT, ft)} thick`
    : b.raft ? `a raft ${len(b.footingT, ft)} thick under the ground floor` : `footings ${len(b.footingT, ft)} thick under the columns`;
  return { w: dx + Rt, h: Math.max(low + 34 / px, D > 0 ? under + 24 / px : 0), px, marks,
    label: `A cut across the building, ${len(W, ft)} wide: ${many(b.floors, 'floor')} of ${len(b.storey, ft)}, ${len(H, ft)} to the terrace, a column on each of its ${b.by + 1} grid lines; ${what}; a person for scale.` };
}

/** The building's drawings, the phone's and the wide screen's, and a line of facts over each. */
export function blockDrawnOf(b: Block, ft: boolean, o: { site: boolean }): BlockDrawn {
  return {
    plan: blockPlan(b, ft, o), planWide: blockPlan(b, ft, { ...o, wide: true }), cut: blockCut(b, ft), cutWide: blockCut(b, ft, { wide: true }),
    facts: {
      plan: [`Columns ${len(b.bay, ft)} apart, ${b.columns} in all`, many(b.stairs, 'stair'), ...(b.lifts ? [many(b.lifts, 'lift')] : []),
        ...(o.site ? [b.carsOpen ? `${many(b.carsOpen, 'car')} in the open` : 'No car in the open'] : [])].join(' · '),
      cut: [`${many(b.floors, 'floor')} of ${len(b.storey, ft)}`, `${len(b.height, ft)} to the terrace`,
        ...(b.basements ? [`${many(b.basements, 'basement')}, ${many(b.carsBelow, 'car')} below`] : []), b.raft ? `a raft ${len(b.footingT, ft)}` : `footings ${len(b.footingT, ft)}`].join(' · '),
    },
  };
}
