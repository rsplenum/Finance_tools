import { amber, amber2, box, brown, C, clamp, dot, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, inside, mint, mist, mist2, mix, red, spring, tint, W, white, word } from '../kit';
import { ball, block, gear, half, line, rivets } from '../parts';
import { measure, size } from './engine';

/** The bridge's control room (the DSCR film): the tool's three ready plans as buttons, its seven figures as upright sliders, and a window on the bridge they move. */
export const PANE = { x: 334, y: 34, w: 932, h: 524.25, r: 30 }, PLANS = ['Conservative', 'Balanced', 'Aggressive'], PLAN = (i: number) => ({ x: 168, y: 84 + i * 182, r: 46 }), FADERS = ['Loan', 'Rate', 'Tenure', 'Moratorium', 'Profit', 'Growth', 'Drawings'], FADER = (i: number) => ({ x: 152 + i * 216, y0: 804, y1: 650 }), KNOB = 52;
/** A figure's own small picture, on a disc. */
const icon = [
  (c: C) => { ball(c, 0, 0, 17, amber, amber2, 0.12); word(c, '₹', 0, 8, 23, amber2, { align: 'center', weight: 700 }); },
  (c: C) => { dot(c, -8, -8, 6.5, white); dot(c, 8, 8, 6.5, white); line(c, [[9, -11], [-9, 11]], 4.5, white); },
  (c: C, t: number) => { dot(c, 0, 0, 16, white); line(c, [[0, 0], [0, -11]], 3.5, ink); line(c, [[0, 0], [Math.cos(t) * 8, Math.sin(t) * 8]], 3.5, ink); },
  (c: C) => { box(c, -10, -14, 7.5, 28, 3, white); box(c, 3, -14, 7.5, 28, 3, white); },
  (c: C) => { for (let i = 0; i < 3; i++) box(c, -15 + i * 11, 13 - (i + 1) * 9, 8, (i + 1) * 9, 2, mint); },
  (c: C) => { line(c, [[-14, 10], [-4, 0], [3, 6], [14, -10]], 4.5, mint); dot(c, 14, -10, 5, mint); },
  (c: C) => { dot(c, 0, -7, 8, brown); half(c, 0, -9, 8.5, ink); half(c, 0, 15, 14, amber); },
];
/** An answer that may be left out: a quiet grey, never the amber of a warning. */
const CALM = '#A9B0CC';
export type Cabin = { press: number; picked: number; set: number[]; low: number; average: number; low0: number; average0: number; lit: number; hand?: { x: number; y: number; r: number }; reads: [string, string][]; gone?: number };
/** The room round the window. `set` is how high each slider stands, 0 to 1; `reads` what each one says, and its unit (none: it may be left out). */
export function cabin(c: C, t: number, a: number, s: Cabin, view: () => void) { const gone = s.gone ?? 0;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) dot(c, 22 + i * 142, 20 + j * 142, 5, indigo2); // the wall, riveted
  block(c, PANE.x - 22, PANE.y - 22, PANE.w + 44, PANE.h + 52, 46, ink3, ink2, 12); rivets(c, PANE.x + 20, PANE.y - 10, PANE.x + PANE.w - 20, PANE.y - 10, 15, 4.5, mist2);
  inside(c, () => c.roundRect(PANE.x, PANE.y, PANE.w, PANE.h, PANE.r), () => { c.save(); c.translate(PANE.x, PANE.y); c.scale(PANE.w / W, PANE.w / W); view(); c.restore(); });
  // the three ready plans, left of the window
  c.save(); c.translate(-340 * gone, 0); PLANS.forEach((n, i) => { const p = PLAN(i), k = spring(t, a + 0.45 + i * 0.12, 1.7, 9), on = i === s.picked ? s.lit : 0, down = i === s.picked ? s.press : 0; if (k <= 0) return; c.save(); c.translate(p.x, p.y); c.scale(k, k); dot(c, 0, 8, p.r + 14, ink2); dot(c, 0, 0, p.r + 14, ink3); dot(c, 0, 9, p.r, on > 0.5 ? green2 : amber2); dot(c, 0, down * 8 - 4, p.r, tint(amber, mint, on));
    const ic = on > 0.5 ? green : '#8A5A0C', Y = down * 8 - 4; if (i === 0) { half(c, 0, Y + 2, 26, ic); half(c, 0, Y + 2, 26, ic, 2); box(c, -26, Y - 20, 52, 24, 4, ic); } if (i === 1) { box(c, -3, Y - 24, 6, 46, 3, ic); box(c, -28, Y - 20, 56, 6, 3, ic); half(c, -24, Y + 2, 14, ic, 2); half(c, 24, Y + 2, 14, ic, 2); box(c, -14, Y + 20, 28, 6, 3, ic); } if (i === 2) { line(c, [[-24, Y + 18], [-6, Y], [4, Y + 8], [24, Y - 18]], 8, ic); line(c, [[8, Y - 20], [25, Y - 20], [25, Y - 2]], 8, ic); }
    word(c, n, 0, 100, 40, on > 0.5 ? mint : white, { align: 'center' }); c.restore(); }); c.restore();
  // what the two tests say, right of the window
  c.save(); c.translate(340 * gone, 0); ([['Lowest', s.low, s.low0], ['Average', s.average, s.average0]] as const).forEach(([n, v, ask], i) => { const x = 1440, y = 128 + i * 280, k = spring(t, a + 0.6 + i * 0.14, 1.5, 8); if (k <= 0) return; c.save(); c.translate(x, y); c.scale(k, k); dot(c, 0, 8, 108, ink2); dot(c, 0, 0, 108, ink); const ok = v >= ask; measure(c, 0, 0, 74, size(v, ask), 1, ok ? green3 : amber, ok ? green : amber2, 8, '#2B3768'); word(c, v.toFixed(2), 0, 19, 56, ok ? white : ink, { align: 'center', weight: 700 }); word(c, n, 0, 152, 40, white, { align: 'center' }); c.restore(); }); c.restore();
  // the desk, and the seven sliders
  c.save(); c.translate(0, 372 * gone); block(c, -20, 596, 1640, 330, 30, ink3, ink2, 0); box(c, -20, 596, 1640, 14, 7, '#46559A'); gear(c, -6, 604, 60, 12, t * 0.6, indigo3, { dark: indigo, hub: ink }); gear(c, 1606, 604, 60, 12, -t * 0.6, indigo3, { dark: indigo, hub: ink });
  FADERS.forEach((n, i) => { const f = FADER(i), k = spring(t, a + 0.5 + i * 0.06, 1.8, 10), v = clamp(s.set[i]), y = mix(f.y0, f.y1, v); if (k <= 0) return; box(c, f.x - 92, 622, 184, 262, 24, ink2);
    dot(c, f.x - 52, 672, 30, indigo); c.save(); c.translate(f.x - 52, 672); icon[i](c, t); c.restore(); const X = f.x + KNOB; box(c, X - 9, f.y1 - 12, 18, (f.y0 - f.y1 + 24) * k, 9, ink); box(c, X - 9, y, 18, f.y0 + 12 - y, 9, amber); for (let j = 0; j < 5; j++) box(c, X + 22, mix(f.y0, f.y1, j / 4) - 2, 10, 4, 2, ink3); block(c, X - 32, y - 17, 64, 38, 12, white, mist2, 7); box(c, X - 20, y - 3, 40, 5, 2, ink3);
    const [fig, unit] = s.reads[i]; if (unit) { word(c, fig, f.x - 40, 766, fig.length > 4 ? 42 : 52, white, { align: 'center', weight: 700 }); word(c, unit, f.x - 40, 804, 32, mist2, { align: 'center' }); } else word(c, fig, f.x - 28, 766, 27, CALM, { align: 'center' }); word(c, n, f.x, 868, n.length > 8 ? 36 : 40, mist, { align: 'center' }); }); c.restore();
  if (s.hand) { dot(c, s.hand.x, s.hand.y, s.hand.r, red); }
}
