import { kiran } from '../../kiran';
import { amber, amber2, amber3, at, box, butter, butter2, C, clamp, dot, fig, go, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, inn, mint, mint2, mist, mist2, mix, out, paper, paper2, red, red2, red3, ring, rs, say, show, smooth, spring, TAU, tint, white, wide, word } from '../kit';
import { ball, bar, belt, block, bulb, coins, collar, dial, flow, gear, half, lamp, line, mesh, on, person, poly, rivets, smoke, tick, way } from '../parts';
import { frame } from '../stage';
import { asks, LOW, num, SIX } from './asking';

/** Rooms four and five of the works: the engine that reads the answers against the rules, and the desk where the owner sets the figures. */
const { stops, marks } = kiran, first = stops[0], END = stops.length - 1;
/** The case at any place along the sliders' way, between two of the engine's own stops. */
export const stop = (p: number) => { const i = Math.min(stops.length - 2, Math.floor(clamp(p, 0, END))), q = clamp(p, 0, END) - i, a = stops[i], b = stops[i + 1], m = (f: (s: (typeof stops)[0]) => number) => mix(f(a), f(b), q); return { m, loan: m((s) => s.lakhs) * 1e5, fixed: m((s) => s.fixed) * 1e5, tenure: m((s) => s.tenure), low: m((s) => Number(s.low)), lows: [0, 1, 2].map((k) => m((s) => Number(s.lows[k]))) }; };
export const size = (v: number, level: number) => Math.sqrt(v / level);

/* ——— room 4: the engine ——— */
export const PLATE = (i: number) => ({ x: 1318 + (i % 2) * 176, y: 236 + Math.floor(i / 2) * 176 }), RP = 66;
/** The Lowest DSCR's disc: the camera goes into its edge here, and comes out of the desk's disc. */
export const EDGE = { x: PLATE(LOW).x, y: PLATE(LOW).y, r: RP };
const FEED = way([[-60, 176], [806, 176], [880, 214], [880, 330]], 60), RUN = way([[1100, 470], [1180, 470], [1180, 800], [1406, 800], [1406, 690]], 34), BACK = way([[880, 700], [880, 812], [-40, 812]], 40);
/** A disc of what the case has against a ring of what the bank asks; `w` is the ring's width. */
export function measure(c: C, x: number, y: number, r: number, v: number, level: number, col: string, dark: string, w: number, gap: string, line = white) { const rv = r * v; if (v < 1) { dot(c, x, y, r, gap); ball(c, x, y, rv, col, dark, 0.1); ring(c, x, y, r, w, line); } else { ball(c, x, y, rv, col, dark, 0.1); ring(c, x, y, r, w, line); } }
export function engine(c: C, t: number, z = 1) {
  const near = z > 3; if (!near) {
    dot(c, 1010, 470, 470, '#17214B'); for (let i = 0; i < 34; i++) for (let j = 0; j < 19; j++) { const x = 24 + i * 48, y = 20 + j * 48; if (Math.hypot(x - 1010, y - 470) > 480) dot(c, x, y, 2.6, '#26315F'); }
    box(c, 0, 850, 1600, 50, 0, '#0B1029'); for (let i = 0; i < 20; i++) poly(c, [[i * 84, 850], [i * 84 + 42, 850], [i * 84 + 20, 872], [i * 84 - 22, 872]], amber2);
    const g = t * 1.5 + 2.2 * go(t, 28.6, 31.2);
    bar(c, BACK.p, 40, indigo3, indigo2, 1); flow(c, BACK, t * 130, 90, 11, mint); [[500, 812], [240, 812]].forEach(([x, y]) => collar(c, x, y, 40, false, mist, mist2));
    bar(c, RUN.p, 44, mint, mint2, 1); flow(c, RUN, t * 190, 52, 12, green); collar(c, 1180, 620, 44, true, white, mist2); collar(c, 1290, 800, 44, false, white, mist2);
    // the boiler: a drum with a window on its gears
    gear(c, 706, 604, 128, 14, mesh(880, 470, 18, g, 706, 604, 14), indigo3, { dark: indigo2, hub: ink, holes: 6 }); gear(c, 1062, 690, 104, 12, -g * 1.4, red, { dark: red2, hub: amber, holes: 5 });
    block(c, 742, 772, 316, 78, 12, ink3, '#26315F', 14); rivets(c, 770, 800, 1030, 800, 7, 7, mist2); [[640, 0], [1090, 0.9]].forEach(([x, q], k) => { const d = Math.sin(g * 1.5 + q * 3) * 26; if (k) return; box(c, x - 26, 664 + d, 20, 130, 4, mist2); block(c, x - 62, 736, 92, 114, 12, amber, amber2, 12); });
    ball(c, 890, 500, 262, ink3, '#222C5C', 0.05); dot(c, 890, 500, 226, mist2); dot(c, 886, 496, 222, mist); dot(c, 890, 500, 204, '#0C1231'); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; dot(c, 890 + Math.cos(a) * 244, 500 + Math.sin(a) * 244, 7, mist2); }
    c.save(); c.beginPath(); c.arc(890, 500, 204, 0, TAU); c.clip(); gear(c, 830, 470, 132, 16, g, amber, { dark: amber2, hub: ink, pin: red, holes: 6 }); gear(c, 1000, 560, 84, 10, mesh(830, 470, 16, g, 1000, 560, 10), mint, { dark: mint2, hub: ink, holes: 5 }); gear(c, 906, 654, 72, 9, mesh(1000, 560, 10, mesh(830, 470, 16, g, 1000, 560, 10), 906, 654, 9), red3, { dark: red2, hub: ink, holes: 4 }); gear(c, 1000, 380, 60, 8, mesh(830, 470, 16, g, 1000, 380, 8), white, { dark: mist2, hub: ink, holes: 4 }); gear(c, 756, 632, 62, 8, mesh(830, 470, 16, g, 756, 632, 8), indigo3, { dark: indigo2, hub: ink, holes: 4 }); c.restore();
    // the feed: each answer rides in and drops down the hopper
    belt(c, -60, 800, 200, 44, t * 150, mist, ink3, 0, 0); [[90, 0], [420, 0]].forEach(([x]) => { box(c, x - 7, -10, 14, 212, 0, ink3); });
    const head = Math.floor((t * 190) / 168); for (let q = 0; q < 8; q++) { const i = head - q, d = t * 190 - i * 168; if (d > FEED.len + 60 || d < 0) continue; const [x, y] = on(FEED, d), k = clamp((FEED.len + 10 - d) / 90), a = asks[((i % 6) + 6) % 6]; c.save(); c.translate(x, y - 46 + 30 * (1 - clamp((FEED.len - 40 - d) / 160))); c.scale(0.62 * k, 0.62 * k); dot(c, 0, 0, 100, a.ground); a.draw(c, t + i); c.restore(); }
    poly(c, [[738, 168], [1036, 168], [940, 282], [836, 282]], red2); poly(c, [[738, 168], [992, 168], [912, 282], [836, 282]], red); block(c, 722, 148, 330, 34, 14, red3, red2, 9); rivets(c, 760, 162, 1014, 162, 7, 6, red2);
    bar(c, [[1030, 320], [1030, 90], [1180, 90], [1180, -20]], 42, mist, mist2, 40); collar(c, 1030, 250, 42, true, amber, amber2); collar(c, 1108, 90, 42, false, amber, amber2);
  }
  // the rules: what the case has, a disc, in a ring of what the bank asks
  block(c, 1216, 130, 382, 540, 30, ink3, '#26315F', 16); box(c, 1232, 146, 346, 496, 20, ink); if (!near) { rivets(c, 1250, 138, 1560, 138, 8, 4, mist2); box(c, 1360, 96, 90, 36, 10, ink3); lamp(c, 1405, 88, 24, red3, red2, t > 31.55 && t < 99 ? (Math.sin(t * 11) > -0.2 ? 1 : 0) : 0, '#5A2A52'); }
  SIX.forEach((r, i) => {
    const p = PLATE(i), level = num(r.level), up = r.level.includes('more'), after = t > 43, v = after ? [Number(stops[END].cr), Number(stops[END].tol), num(r.value), Number(stops[END].avg), Number(stops[END].low), num(r.value)][i] : num(r.value), k = up ? Math.min(1.16, size(v, level)) : size(v, level), a = 28.9 + i * 0.3, read = clamp(spring(t, a, 1.5, 8)), bad = !r.meets && !after, call = bad ? spring(t, 31.6 + (i ? 0.14 : 0), 2, 7) : 0, close = go(z, 1, 6), is = i === LOW, pulse = is && near ? 0.5 + 0.5 * Math.sin((t - 34) * 9) : 0;
    const col = bad ? tint(is ? amber : red3, is ? amber : red3, call) : mint, dark = bad ? (is ? amber2 : red2) : mint2; if (near && !is) return; const grow = near ? 1 : 1 + 0.16 * Math.max(0, call - 0.0) * (1 - close) * (1 - go(t, 32.72, 33.0));
    if (!near) { dot(c, p.x, p.y, RP + 12, ink3); } measure(c, p.x, p.y, RP * grow, mix(0.25, up || r.meets ? k : k, read), level, read < 0.1 ? ink3 : bad && !near && call > 0.3 && !is ? red3 : col, read < 0.1 ? ink3 : dark, Math.max(5 / Math.max(1, z * 0.62), 9 / z), bad ? tint(red, '#FF6A5C', pulse * 0.6) : ink3);
    if (bad && call > 0.05 && z < 5) { const q = call * (1 - go(z, 1.6, 4)); word(c, '?', p.x, p.y + 32 * q, 92 * q, is ? ink : white, { align: 'center', weight: 700 }); } else if (!bad && read > 0.5) tick(c, p.x, p.y, 56, 12, green, at(t, a + 0.25, a + 0.6));
  });
  say(c, 'Your information', 96, 372, 74, white, 28.36, 31.42, t, { times: [28.36, 28.78] }); say(c, 'against set', 96, 462, 74, white, 29.33, 31.44, t, { times: [29.33, 29.69] }); say(c, 'rules', 96, 552, 74, white, 29.9, 31.44, t); say(c, 'in real time', 96, 642, 74, amber, 30.16, 31.46, t, { times: [30.16, 30.35, 30.6] });
  say(c, 'It raises', 96, 452, 112, white, 31.63, 99, t); say(c, 'queries', 96, 578, 112, '#FF8B7E', 31.9, 99, t);
}
/** What the close view says, over the whole frame: the two figures on either side of the gap, and the owner pushing to close it. */
export function gapWords(c: C, t: number) {
  say(c, 'Lowest DSCR', 762, 250, 54, ink, 33.62, 35.3, t, { align: 'right', weight: 600 }); show(c, first.low, 768, 470, 250, ink, 33.68, 35.3, t, { align: 'right' }); say(c, 'Benchmark', 972, 250, 54, white, 33.9, 35.3, t, { weight: 600 }); show(c, marks.low.toFixed(2), 964, 470, 250, white, 33.96, 35.3, t); say(c, 'Too low: banks may refuse', 972, 570, 46, '#FFB1A8', 34.24, 35.3, t, { weight: 600, step: 0.05 });
  const a = clamp(spring(t, 33.55, 1.6, 9)) * (1 - inn(at(t, 35.18, 35.42))), push = Math.sin(t * 7) * 5; if (a <= 0) return; const Y = 900 + 330 * (1 - a);
  box(c, 560, Y - 24, 330, 40, 10, ink); c.save(); c.translate(742 + push, Y - 24); c.rotate(0.14); person(c, 0, 0, 300, { body: red, dark: red2, legs: ink, l: [0.32, -0.04], r: [0.27, 0.04], step: 0.9 }); c.restore();
  box(c, 1120, Y - 24, 430, 40, 10, ink3); person(c, 1216, Y - 24, 290, { body: indigo3, dark: indigo, legs: mist2, cut: 1, face: '#DDA577', l: [0.14, 0.14], r: [0.2, 0.1] }); box(c, 1246, Y - 222, 74, 96, 6, amber2); box(c, 1252, Y - 212, 62, 80, 4, white); for (let i = 0; i < 3; i++) { dot(c, 1264, Y - 196 + i * 23, 6, i < 2 ? green3 : red); box(c, 1276, Y - 199 + i * 23, 30, 6, 3, mist2); }
}

/* ——— room 5: the desk ——— */
export const FACE = { x: 424, y: 404, r: 212 };
export const along = (t: number) => 10 * go(t, 37.5, 38.12) + 6 * go(t, 38.2, 38.8) + 8 * go(t, 38.85, 39.42) + 12 * go(t, 39.46, 40.3);
/** Where the sliders stand once everything moves together: back a little, then home. */
export const breath = (t: number) => END - 22 * (go(t, 45.5, 46.2) - go(t, 46.5, 47.2));
const mark = (t: number) => mix(marks.low, marks.user, go(t, 41.3, 42.15));
export function desk(c: C, t: number, z = 1) {
  const near = z > 3, p = t < 43 ? along(t) : breath(t), s = stop(t < 43 ? along(frame.at) : breath(frame.at)), kn = stop(p), done = s.low >= marks.low - 0.004, g = t * 0.8 + p * 0.25;
  if (!near) {
    for (let i = 0; i < 9; i++) dot(c, i * 200, 0 + (i % 2) * 60, 150, '#F2AB2C'); gear(c, 818, 812, 190, 20, g, amber2, { dark: '#C07E17', holes: 6, hole: 0.19 }); gear(c, 30, 60, 170, 18, -g, amber2, { dark: '#C07E17', holes: 6 });
    bar(c, [[424, 60], [424, -30]], 54, mist, mist2, 1); collar(c, 424, 34, 54, true, white, mist2); bar(c, [[780, 560], [860, 560]], 50, mint, mint2, 1); flow(c, way([[780, 560], [860, 560]], 1), t * 120, 40, 11, green); box(c, 0, 862, 1600, 38, 0, amber2);
    [[150, 826], [640, 826]].forEach(([x, y]) => { box(c, x, y, 60, 46, 6, ink); box(c, x - 14, y + 30, 88, 14, 5, '#0A1028'); });
  }
  if (near) box(c, -400, -400, 1700, 1700, 0, ink); else { box(c, 56, 56, 736, 776, 44, '#0A1028'); box(c, 56, 56, 736, 758, 44, ink); [[92, 92], [756, 92], [92, 778], [756, 778]].forEach(([x, y]) => { dot(c, x, y, 12, ink3); line(c, [[x - 6, y - 5], [x + 6, y + 5]], 4, ink); }); dial(c, FACE.x, FACE.y, 322, clamp((s.low - 0.8) / 2.4), { n: 31, size: 11, from: Math.PI * 0.82, to: Math.PI * 2.18, cut: clamp((mark(t) - 0.8) / 2.4), good: mint, bad: '#FF7B6B', off: ink3 }); }
  const b = size(mark(t), marks.low), v = size(kn.low, marks.low), hop = spring(t, 38.12, 2, 7) - spring(t, 38.2, 2, 7), rr = FACE.r * v * (1 + 0.012 * hop), fits = rr >= FACE.r * b; dot(c, FACE.x, FACE.y, fits ? 0 : FACE.r * b, red);
  ball(c, FACE.x, FACE.y, Math.min(rr, 304), tint(amber, green3, go(t, 37.6, 38.1)), tint(amber2, green, go(t, 37.6, 38.1)), 0.1); ring(c, FACE.x, FACE.y, Math.min(FACE.r * b, 300), Math.max(7 / Math.max(1, z * 0.62), 9 / z), white);
  if (near) return; const lab = go(t, 36.0, 36.4), lit = tint(ink, white, go(t, 37.6, 38.1)); if (lab > 0) { c.globalAlpha = lab; fig(c, s.low.toFixed(2), FACE.x, FACE.y + 36, 150, lit, { align: 'center' }); word(c, 'Lowest DSCR', FACE.x, FACE.y + 98, 42, lit, { align: 'center' }); c.globalAlpha = 1; }
  if (t > 36.4) { const k = clamp(spring(t, 36.5, 2, 9)); lamp(c, 156, 756, 22 * k, done ? mint : red3, done ? green : red2, 1, done ? '#22505A' : '#4E2146'); say(c, done ? 'Meets the bank’s' : 'Below the bank’s', 200, 770, 44, white, 36.6, 99, t, { weight: 500 }); fig(c, mark(frame.at).toFixed(2), 640, 772, 62, done ? mint : '#FF9A8E', { weight: 700, align: 'center' }); }
  // the three sliders, each moving what it stands for
  const X = 890, E = 1340, off = 40.36, back = 42.9, here = 1 - go(t, off, off + 0.25) + go(t, back, back + 0.3); block(c, 842, 56, 706, 776, 44, white, paper2, 18); box(c, 842, 56, 706, 110, 44, red); box(c, 842, 120, 706, 46, 0, red); if (t < back) say(c, 'Make the numbers work', 890, 130, 56, white, 35.8, off, t, { times: [35.8, 35.97, 36.1, 36.43] });
  ([['Loan', rs(Math.round(s.loan / 5000) * 5000), (kn.loan / 1e5 - 34) / 14, red, red2, 36.62], ['Fixed costs per month', rs(Math.round(s.fixed / 1000) * 1000), (kn.fixed / 1e5 - 1) / 2, indigo, indigo2, 36.74], ['Tenure', `${Math.round(s.tenure)} months`, (kn.tenure - 36) / 66, green3, green, 36.86]] as const).forEach(([l, val, q, col, dark, a], i) => {
    const y = 250 + i * 208, w = clamp(go(t, a, a + 0.5)) * here, kx = X + (E - X) * q, busy = [go(t, 37.4, 37.55) - go(t, 38.1, 38.25), go(t, 38.1, 38.25) - go(t, 38.78, 38.9), go(t, 38.76, 38.9) - go(t, 39.4, 39.5)][i] + 0.6 * (go(t, 39.42, 39.55) - go(t, 40.25, 40.4)); if (w <= 0.01) return; c.save(); c.globalAlpha = Math.min(1, w * 1.6);
    word(c, l, X, y - 12, 42, ink, { weight: 500 }); fig(c, val, X - 3, y + 62, 72, ink); box(c, X, y + 88, E - X, 18, 9, paper2); box(c, X, y + 88, Math.max(18, kx - X), 18, 9, col); ball(c, kx, y + 97, 31 + 8 * busy, col, dark); dot(c, kx, y + 97, 9, white); c.globalAlpha = 1;
    c.save(); c.translate(1444, y + 108); c.scale(w, w); if (i === 0) { coins(c, -40, 0, Math.max(1, Math.round((kn.loan / 1e5 - 32) * 0.55)), 74, amber, amber2, 15); coins(c, 42, 0, Math.max(1, Math.round((kn.loan / 1e5 - 34) * 0.42)), 68, amber, amber2, 15); } else if (i === 1) { for (let k = 0; k < 4; k++) bulb(c, -42 + (k % 2) * 84, -118 + Math.floor(k / 2) * 88, 24, clamp((kn.fixed - 120000) / 32000 - k + 0.6) > 0.5 ? 1 : 0); } else { block(c, -74, -140, 148, 146, 12, '#F4EEDF', paper2, 8); box(c, -74, -140, 148, 34, 12, red); box(c, -74, -120, 148, 14, 0, red); for (let k = 0; k < 24; k++) dot(c, -57 + (k % 6) * 23, -90 + Math.floor(k / 6) * 24, 8, k < (kn.tenure - 36) / 2.2 ? green3 : '#D9CFB8'); } c.restore(); c.restore();
  });
  if (t > 40.45 && t < back + 0.4) {
    say(c, 'Even the benchmark', 890, 130, 58, white, 40.52, back, t, { times: [40.52, 40.68, 41.0] }); const k = clamp(spring(t, 40.62, 1.7, 8)) * (1 - go(t, back, back + 0.25)), q = (mark(t) - 1) / 1; if (k > 0) { c.save(); c.translate(1195, 446); c.scale(k * 0.9, k * 0.9); const A = Math.PI * 1.1, B = Math.PI * 1.9, n = 25; dot(c, 0, 40, 236, '#F4EEDF'); for (let i = 0; i < n; i++) { const a = mix(A, B, i / (n - 1)) ; dot(c, Math.cos(a) * 276, 40 + Math.sin(a) * 276, i % 6 === 0 ? 13 : 7, i / (n - 1) <= q + 0.01 ? red : '#DCD2BC'); } const a = mix(A, B, q); gear(c, 0, 40, 226, 22, a * 2, red, { dark: red2, holes: 0 }); ball(c, 0, 40, 176, white, paper2, 0.04); line(c, [[Math.cos(a) * 196, 40 + Math.sin(a) * 196], [Math.cos(a) * 256, 40 + Math.sin(a) * 256]], 20, ink); fig(c, mark(frame.at).toFixed(2), 0, 88, 138, red, { align: 'center', weight: 700 }); c.restore(); }
    say(c, 'is yours to set', 1195, 802, 58, ink, 41.3, back, t, { align: 'center', times: [41.3, 41.5, 41.65, 41.75] });
  }
}
