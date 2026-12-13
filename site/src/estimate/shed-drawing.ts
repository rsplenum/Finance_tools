/**
 * A factory shed, drawn (EST9b): the shed from above on its plot, the road at the foot, and a cut across one span, each to
 * one scale. Pure: a list of marks in metres, as drawing.ts's, so the page and any paper read it alike.
 *
 * Every figure drawn or written is the engine's (CLAUDE.md 12): the shed's sides, its spans, frames and columns, the
 * shutters, the office strip with its toilets, the plot's margins and the gate (engine/factory.ts `Shed`, from the
 * `factory` rules of engine/data/architect.json). Where the shutters sit is the drawing's only choice: along the long
 * walls, then the back, never the office's front; it changes no figure.
 */
import type { Shed } from '../../../engine/factory';
import { R } from '../../../engine/architect-rules';
import { FT_PER_M } from '../../../engine/library';
import { NARROW, WIDE, type Drawing, type Mark } from './drawing';

const n3 = (x: number) => String(+x.toFixed(3));
const len = (m: number, ft: boolean) => (ft ? `${+(m * FT_PER_M).toFixed(1)} ft` : `${m.toFixed(2)} m`);
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** The shed's two drawings at the phone's width and the wide screen's, and their facts in a line each. */
export interface ShedDrawn { plan: Drawing; planWide: Drawing; cut: Drawing; cutWide: Drawing; facts: { plan: string; cut: string } }

/** A dimension line across, from x1 to x2 at y, its words under it. */
function across(x1: number, x2: number, y: number, words: string, px: number): Mark[] {
  const t = 4 / px, f = 11 / px;
  return [{ t: 'path', d: `M${n3(x1)} ${n3(y)}L${n3(x2)} ${n3(y)}M${n3(x1 - t)} ${n3(y + t)}L${n3(x1 + t)} ${n3(y - t)}M${n3(x2 - t)} ${n3(y + t)}L${n3(x2 + t)} ${n3(y - t)}`, c: 'line' },
    { t: 'text', x: (x1 + x2) / 2, y: y + 1.25 * f, s: f, text: words, c: 'text', a: 'middle', b: true }];
}
/** A dimension line from y1 to y2 at x, ticked at both ends, its words to the right. */
function upright(x: number, y1: number, y2: number, words: [string, string], px: number, strong = false): Mark[] {
  const t = 4 / px, f = 11 / px, z = 9.5 / px, mid = (y1 + y2) / 2;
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

/** Where the shutters go: round the long walls, then the back, each wall taking as many as fit with a metre between. */
export function shutterSpots(s: Shed): { wall: 'left' | 'right' | 'back'; at: number }[] {
  const walls = [{ wall: 'left' as const, run: s.l }, { wall: 'right' as const, run: s.l }, { wall: 'back' as const, run: s.w }];
  const cap = walls.map((x) => Math.max(0, Math.floor(x.run / (s.shutterW + 1)))), n = walls.map(() => 0);
  for (let k = 0, i = 0; k < s.shutters && cap.some((c, j) => n[j] < c); i = (i + 1) % 3) if (n[i] < cap[i]) { n[i]++; k++; }
  return walls.flatMap((x, j) => Array.from({ length: n[j] }, (_, i) => ({ wall: x.wall, at: (x.run * (i + 0.5)) / n[j] })));
}

/**
 * The shed from above, to scale, the road at the foot: the plot and its wall with the gate (when the site is priced), the
 * office strip across the front with the toilets (when they are), the shop floor with its frames across, a column at each
 * side of every span, the ridges dashed, the shutters in the walls, and the way in marked Entrance.
 */
export function shedPlan(s: Shed, ft: boolean, o: { site: boolean; office: boolean; at?: number; wide?: boolean }): Drawing {
  const P = R.factory.plot, gateW = R.factory.gate.w, od = o.office ? s.officeDepth : 0;
  // The plot keeps the office's strip when the office is off: paved, as the engine prices it (EST9b).
  const PW = o.site ? s.plot.b : s.w, PL = o.site ? s.plot.l : s.l + od;
  const px = o.at ?? Math.min(((o.wide ? WIDE : NARROW) - 110) / PW, (o.wide ? 560 : 440) / PL, 40);
  // The words centred on the shed never run past the drawing: a narrow shed takes margin enough for its widest (EST9b review).
  const wide = (text: string, size: number, b = false) => text.length * size * (b ? 0.6 : 0.55);
  const gateText = o.site ? `Entrance, gate ${len(gateW, ft)}` : 'Entrance';
  const half = (Math.max(wide('Shop floor', 11, true), wide(`${len(s.l, ft)} × ${len(s.w, ft)}`, 10), wide(`${len(s.w, ft)} wide`, 11, true),
    o.office ? wide('Office and toilets', 10, true) : 0, o.site ? wide(`Plot ${len(PL, ft)} × ${len(PW, ft)}`, 10) : 0) / 2 + 4) / px;
  const f = 10 / px, pad = 16 / px, top = pad + 14 / px, ox = Math.max(pad, half - PW / 2), oy = top, Rt = 80 / px, foot = 70 / px;
  const sx = ox + (o.site ? P.side : 0), sy = oy + (o.site ? P.rear : 0), front = sy + s.l + od, low = oy + PL;
  const marks: Mark[] = [];
  if (o.site) {
    const gx = ox + PW / 2 - gateW / 2;
    marks.push({ t: 'rect', x: ox, y: oy, w: PW, h: PL, c: 'pave' },
      { t: 'path', d: `M${n3(gx)} ${n3(low)}L${n3(ox)} ${n3(low)}L${n3(ox)} ${n3(oy)}L${n3(ox + PW)} ${n3(oy)}L${n3(ox + PW)} ${n3(low)}L${n3(gx + gateW)} ${n3(low)}`, c: 'wall' },
      { t: 'path', d: `M${n3(gx)} ${n3(low)}l${n3(gateW / 2)} ${n3(-gateW / 4)}M${n3(gx + gateW)} ${n3(low)}l${n3(-gateW / 2)} ${n3(-gateW / 4)}`, c: 'faint' });
  }
  // The shop floor, its frames across and its ridges along.
  marks.push({ t: 'rect', x: sx, y: sy, w: s.w, h: s.l, c: 'room-passage' });
  for (let i = 0; i < s.frames; i++) {
    const y = sy + (s.l * i) / (s.frames - 1);
    if (i > 0 && i < s.frames - 1) marks.push({ t: 'path', d: `M${n3(sx)} ${n3(y)}L${n3(sx + s.w)} ${n3(y)}`, c: 'faint' });
  }
  for (let j = 0; j < s.spans; j++) marks.push({ t: 'path', d: `M${n3(sx + (j + 0.5) * s.spanW)} ${n3(sy)}L${n3(sx + (j + 0.5) * s.spanW)} ${n3(sy + s.l)}`, c: 'below' });
  const c = Math.max(0.35, 3.5 / px);
  for (let i = 0; i < s.frames; i++) for (let j = 0; j <= s.spans; j++)
    marks.push({ t: 'rect', x: sx + j * s.spanW - c / 2, y: sy + (s.l * i) / (s.frames - 1) - c / 2, w: c, h: c, c: 'dot' });
  marks.push({ t: 'path', d: `M${n3(sx)} ${n3(sy)}h${n3(s.w)}v${n3(s.l)}h${n3(-s.w)}Z`, c: 'wall' });
  // The shutters: a gap in the wall, drawn as the opening's width.
  const th = Math.max(0.3, 4 / px);
  for (const x of shutterSpots(s)) {
    if (x.wall === 'back') marks.push({ t: 'rect', x: sx + x.at - s.shutterW / 2, y: sy - th / 2, w: s.shutterW, h: th, c: 'win' });
    else marks.push({ t: 'rect', x: (x.wall === 'left' ? sx : sx + s.w) - th / 2, y: sy + x.at - s.shutterW / 2, w: th, h: s.shutterW, c: 'win' });
  }
  const cx = sx + s.w / 2, cy = sy + s.l / 2;
  marks.push({ t: 'text', x: cx, y: cy - 0.2 * f, s: 1.1 * f, text: 'Shop floor', c: 'text', a: 'middle', b: true },
    { t: 'text', x: cx, y: cy + 1.1 * f, s: f, text: `${len(s.l, ft)} × ${len(s.w, ft)}`, c: 'muted', a: 'middle' });
  if (o.office) {
    marks.push({ t: 'rect', x: sx, y: sy + s.l, w: s.w, h: od, c: 'room-living' },
      { t: 'path', d: `M${n3(sx)} ${n3(sy + s.l)}v${n3(od)}h${n3(s.w)}v${n3(-od)}`, c: 'wall' });
    // The words inside the strip when it has room for a line of text, else just under it.
    const room = od * px >= 15;
    marks.push({ t: 'text', x: cx, y: room ? sy + s.l + od / 2 + 0.36 * f : front + 1.3 * f, s: f, text: 'Office and toilets', c: 'text', a: 'middle', b: true });
  }
  // The way in: through the gate from the road, or to the front of the shed.
  const k = 1 / px, ya = (o.site ? low : front) + 6 * k, yb = ya + 18 * k, ex = o.site ? ox + PW / 2 : cx;
  marks.push({ t: 'path', d: `M${n3(ex - k)} ${n3(yb)}L${n3(ex - k)} ${n3(ya + 9 * k)}L${n3(ex - 5 * k)} ${n3(ya + 9 * k)}L${n3(ex)} ${n3(ya)}L${n3(ex + 5 * k)} ${n3(ya + 9 * k)}L${n3(ex + k)} ${n3(ya + 9 * k)}L${n3(ex + k)} ${n3(yb)}Z`, c: 'entry' },
    { t: 'text', x: ex + 8 * k, y: (ya + yb) / 2 + 0.36 * f, s: f, text: gateText, c: 'text', b: true });
  marks.push(...across(sx, sx + s.w, yb + 14 * k, `${len(s.w, ft)} wide`, px));
  marks.push(...upright(Math.max(ox + PW, sx + s.w) + 12 / px, sy + s.l, sy, [len(s.l, ft), 'long'], px, true));
  if (o.site) marks.push({ t: 'text', x: ox + PW / 2, y: oy - 0.5 * f, s: f, text: `Plot ${len(PL, ft)} × ${len(PW, ft)}`, c: 'muted', a: 'middle' });
  const w = Math.max(Math.max(ox + PW, sx + s.w) + Rt, ox + PW / 2 + half, ex + (12 + wide(gateText, 10, true)) / px);
  return { w, h: low + foot, px, marks,
    label: `The shed from above, the road at the foot: a shop floor ${len(s.l, ft)} long and ${len(s.w, ft)} wide in ${many(s.spans, 'span')} of ${len(s.spanW, ft)}, `
      + `${s.frames} frames across it with a column at each side of every span, ${many(s.shutters, 'rolling shutter')} in the walls`
      + `${o.office ? `, the office and toilets across the front, ${len(od, ft)} deep` : ''}${o.site ? `; the plot ${len(PL, ft)} by ${len(PW, ft)}, walled, with a ${len(gateW, ft)} gate` : ''}.` };
}

/**
 * A cut across one span through a frame, to scale: the floor slab, a column at each side, the rafters rising to the ridge,
 * the brick wall to its height and the sheets above, a person for scale, the heights to the eaves and the ridge. A shed of
 * more spans shows its first, broken off at the valley column, the rest named: every span is the same.
 */
export function shedCut(s: Shed, ft: boolean, o: { at?: number; wide?: boolean } = {}): Drawing {
  const F = R.factory, W = s.spanW, rise = (W / 2) * F.slope.value, top = s.eave + rise, more = s.spans - 1, tail = more > 0 ? Math.min(2, W * 0.15) : 0;
  const px = o.at ?? Math.min(((o.wide ? WIDE : NARROW) - 195) / (W + tail), (o.wide ? 300 : 220) / (top + 1), 60);
  const f = 10 / px, L = 20 / px, Rt = 155 / px, ox = L, oy = 14 / px + top, Y = (v: number) => oy - v;
  const col = Math.max(0.3, 3 / px), slab = Math.max(F.slab.m, 2 / px), brick = Math.max(F.dado.thick, 2.5 / px), dado = Math.min(F.dado.m, s.eave);
  const marks: Mark[] = [
    { t: 'path', d: `M${n3(ox - 1.5 * brick)} ${n3(Y(0) + slab)}L${n3(ox + W + tail + 0.5)} ${n3(Y(0) + slab)}`, c: 'earth' },
    { t: 'rect', x: ox, y: Y(0), w: W + tail, h: slab, c: 'slab' },
    { t: 'rect', x: ox, y: Y(s.eave), w: col, h: s.eave, c: 'slab' },
    { t: 'rect', x: ox + W - col, y: Y(s.eave), w: col, h: s.eave, c: 'slab' },
    // The brick wall outside the first column; the sheets above it to the eaves.
    { t: 'rect', x: ox - brick, y: Y(dado), w: brick, h: dado, c: 'slab' },
    { t: 'path', d: `M${n3(ox - brick / 2)} ${n3(Y(dado))}L${n3(ox - brick / 2)} ${n3(Y(s.eave))}`, c: 'line' },
    { t: 'path', d: `M${n3(ox)} ${n3(Y(s.eave))}L${n3(ox + W / 2)} ${n3(Y(top))}L${n3(ox + W)} ${n3(Y(s.eave))}`, c: 'wall' },
    person(ox + Math.min(2.5, W * 0.25), Y(0)),
    { t: 'text', x: ox + col + 4 / px, y: Y(dado / 2), s: f, text: `Brick to ${len(dado, ft)}`, c: 'muted' },
    { t: 'text', x: ox + col + 4 / px, y: Y((dado + s.eave) / 2) + 0.36 * f, s: f, text: 'Sheets above', c: 'muted' },
  ];
  if (more > 0) {
    const zx = ox + W + tail;
    marks.push({ t: 'path', d: `M${n3(ox + W)} ${n3(Y(s.eave))}L${n3(zx)} ${n3(Y(s.eave + tail * F.slope.value))}`, c: 'wall' },
      { t: 'path', d: `M${n3(zx)} ${n3(Y(top + 0.3))}l${n3(-3 / px)} ${n3((top + 0.3) * 0.25)}l${n3(6 / px)} ${n3((top + 0.3) * 0.25)}l${n3(-6 / px)} ${n3((top + 0.3) * 0.25)}l${n3(3 / px)} ${n3((top + 0.3) * 0.25)}`, c: 'faint' },
      { t: 'text', x: ox + W / 2, y: Y(top) - 0.6 * f, s: f, text: `1 of ${s.spans} spans`, c: 'muted', a: 'middle' });
  } else marks.push({ t: 'rect', x: ox + W, y: Y(dado), w: brick, h: dado, c: 'slab' },
    { t: 'path', d: `M${n3(ox + W + brick / 2)} ${n3(Y(dado))}L${n3(ox + W + brick / 2)} ${n3(Y(s.eave))}`, c: 'line' });
  const dx = ox + W + tail + (more > 0 ? 6 : 12) / px;
  marks.push(...upright(dx, Y(0), Y(s.eave), [len(s.eave, ft), 'to the eaves'], px, true),
    ...upright(dx + 74 / px, Y(0), Y(top), [len(top, ft), 'to the ridge'], px),
    ...across(ox, ox + W, Y(0) + slab + 8 / px, `${len(W, ft)} span`, px));
  return { w: dx + Rt, h: oy + slab + 34 / px, px, marks,
    label: `A cut across ${more > 0 ? `one of the shed’s ${s.spans} spans, each` : 'the shed’s span,'} ${len(W, ft)}: columns ${len(s.eave, ft)} high to the eaves, the roof rising to ${len(top, ft)} at the ridge, brick to ${len(dado, ft)} and sheets above, a person for scale.` };
}

/** The shed's drawings, the phone's and the wide screen's, and a line of facts over each. */
export function shedDrawnOf(s: Shed, ft: boolean, o: { site: boolean; office: boolean }): ShedDrawn {
  const rise = (s.spanW / 2) * R.factory.slope.value;
  return {
    plan: shedPlan(s, ft, o), planWide: shedPlan(s, ft, { ...o, wide: true }), cut: shedCut(s, ft), cutWide: shedCut(s, ft, { wide: true }),
    facts: {
      plan: [`${many(s.spans, 'span')} of ${len(s.spanW, ft)}`, `${s.frames} frames, ${s.columns} columns`, `${many(s.shutters, 'shutter')} ${len(s.shutterW, ft)} × ${len(s.shutterH, ft)}`,
        ...(o.office ? [`${many(s.latrines, 'latrine')}, ${many(s.urinals, 'urinal')}`] : [])].join(' · '),
      cut: `${len(s.eave, ft)} to the eaves · ${len(s.eave + rise, ft)} to the ridge`,
    },
  };
}
