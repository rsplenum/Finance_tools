import { kiran } from '../kiran';
import { amber, at, box, butter, C, clamp, dash, dot, fig, go, green, H, indigo, ink, inn, inside, mint, mist, mix, out, paper, red, ring, rnd, rs, say, show, skin, slice, smooth, specks, spring, TAU, tint, track, W, white, wide, word } from './kit';

/**
 * The home's film, the seventh: one dot. Zero is India's own figure and was first written as a dot, so the film is made of
 * nothing else: a dot is a rupee lakh, a question, an instalment, a ratio, a formula, and at the end the dot in the address.
 * One scene opens out of a dot of the scene before it. Times are the voice's own, word by word.
 */
export const FPS = 60, FRAMES = 1948 * 2;
type Scene = { a: number; d: number; x: number; y: number; r: number; ground: string; draw: (c: C, t: number) => void };
const { stops, rules } = kiran, tiles = [green, ink, mist, paper, butter, indigo, red], share = kiran.rate.match(/[\d.]+/)![0], month = Number(share) / 1200;
/** The case at any place along the sliders' way, between two of the engine's own stops. */
const stop = (p: number) => { const i = Math.min(stops.length - 2, Math.floor(clamp(p, 0, stops.length - 1))), q = clamp(p, 0, stops.length - 1) - i, a = stops[i], b = stops[i + 1], m = (f: (s: (typeof stops)[0]) => number) => mix(f(a), f(b), q); return { m, loan: m((s) => s.lakhs) * 1e5, fixed: m((s) => s.fixed) * 1e5, tenure: m((s) => s.tenure), low: m((s) => Number(s.low)), lows: [0, 1, 2].map((k) => m((s) => Number(s.lows[k]))) }; };
const END = stops.length - 1, amount = (s: string) => Number(s.replace(/\D/g, '')), TOP = [Math.max(...stops.flatMap((s) => s.pl.pat)), Math.max(...stops.flatMap((s) => s.bs.total)), Math.max(...stops.flatMap((s) => s.cf.end))];
/** The frame's own time: a running figure is read at it, so the open shutter never lays one digit over another. */
let F = 0;

/* ——— the name, the cost, the loan ——— */
const NAME = 236;
function name(c: C, t: number) {
  const a = wide(c, 'Artha', NAME, 500, true); c.font = `500 ${NAME}px 'Anek Artha'`; c.letterSpacing = '0px'; const hs = a / c.measureText('अर्थ').width, g = wide(c, 'ganit', NAME, 500, true), x0 = 800 - (a + g + 62) / 2, y = 520, end = x0 + a + g + 40;
  const sweep = go(t, 0.5, 1.42), X = mix(x0 - 90, end, sweep), fall = inn(at(t, 1.62, 1.92));
  if (t < 1.95) inside(c, () => c.rect(0, 0, X, y + 60), () => { c.translate(0, fall * 330); c.font = `500 ${NAME * hs}px 'Anek Artha'`; c.textAlign = 'left'; c.fillStyle = ink; c.fillText('अर्थ', x0, y); word(c, 'ganit', x0 + a, y, NAME, red, { brand: true }); });
  const near = go(t, -0.12, 0.52), r = Math.exp(mix(Math.log(1500), Math.log(25), near)), px = mix(1500, X, near), py = mix(300, y - 22, near) - Math.sin(sweep * Math.PI) * 16;
  const leap = at(t, 1.6, 2.12), q = smooth(leap), lx = mix(px, 1130, q), ly = mix(py, 420, q) - Math.sin(leap * Math.PI) * 230;
  if (t < 2.16) dot(c, lx, ly, r + 14 * q, tint(red, ink, at(t, 1.9, 2.12)));
}
const G = Array.from({ length: 54 }, (_, i) => ({ x: 794 + (i % 9) * 84, y: 210 + Math.floor(i / 9) * 84, own: i >= 40 })), LOAN = { x: 1250, y: 400, r: 238 }, OWN = { x: 912, y: 582, r: 238 * Math.sqrt(amount(kiran.own) / amount(kiran.loan)) };
function cost(c: C, t: number) {
  if (t < 2.1) return; const L = 110;
  say(c, 'Financial reports', L, 330, 80, ink, 2.42, 5.55, t, { times: [2.42, 2.9] }); say(c, 'banks require', L, 426, 80, ink, 3.49, 5.58, t, { times: [3.49, 3.93] }); say(c, 'before a loan', L, 522, 80, green, 4.35, 5.61, t, { times: [4.35, 4.76, 5.0] });
  show(c, kiran.outlay, 764, 800, 78, ink, 3.1, 4.6, t); say(c, 'Project cost', 764, 856, 42, ink, 3.2, 4.6, t, { weight: 500 });
  const grown = [0, 0];
  for (let i = 0; i < 54; i++) {
    const g = G[i], far = Math.hypot(g.x - 1130, g.y - 420), s = spring(t, 2.12 + far / 1500, 1.9, 9), to = g.own ? OWN : LOAN, j = g.own ? i - 40 : i, e = 4.62 + rnd(i) * 0.3, k = smooth(at(t, e, e + 0.42)); if (k >= 1) { grown[g.own ? 1 : 0]++; continue; }
    const swirl = Math.sin(k * Math.PI) * 60 * (j % 2 ? 1 : -1), x = mix(mix(1130, g.x, s), to.x, k), y = mix(mix(420, g.y, s), to.y, k) + swirl, col = g.own ? ink : tint(ink, green, at(t, 4.3 + (i % 9) * 0.02, 4.5 + (i % 9) * 0.02));
    dot(c, x, y, mix(30, 26, k) * Math.min(1.1, spring(t, 2.1 + far / 1500, 2.4, 12)), col);
  }
  const hop = go(t, 5.5, 5.95), Lx = mix(LOAN.x, 800, hop), Ly = mix(LOAN.y, 500, hop), wob = 1 + 0.02 * Math.sin(t * 22) * clamp(1 - at(t, 5.3, 5.7)), lr = LOAN.r * Math.sqrt(grown[0] / 40) * wob, away = inn(at(t, 5.45, 5.75));
  if (t < 7.0) dot(c, Lx, Ly, lr, green);
  dot(c, OWN.x, OWN.y, OWN.r * Math.sqrt(grown[1] / 14) * (1 - away), ink);
  show(c, kiran.loan, Lx, Ly + 16, 76, white, 4.98, 5.5, t, { align: 'center' }); say(c, 'Loan', Lx, Ly + 76, 44, mint, 5.02, 5.5, t, { align: 'center', weight: 500 });
  show(c, kiran.own, OWN.x, OWN.y + 8, 43, white, 5.0, 5.42, t, { align: 'center' }); say(c, 'Own funds', OWN.x, OWN.y + 54, 40, mist, 5.02, 5.42, t, { align: 'center', weight: 500 });
}

/* ——— one becomes seven, and each shows itself ——— */
const cuts: [number, number[], number][] = [[7.25, [0, 0, 0, 0, 1, 1, 1], 168], [7.8, [0, 0, 1, 1, 2, 2, 3], 122], [8.42, [0, 1, 2, 3, 4, 5, 6], 84]], TURN = [9.68, 10.42, 11.02, 11.8, 13.05, 13.98, 15.02], NAMES = ['Cash flow', 'Ratios', 'Projections', 'CMA forms', 'Schedules', 'Eligibility', 'Estimates'], WORDS = [[9.82, 10.06], [10.55], [11.14], [11.92, 12.36], [13.19], [14.1], [15.27]];
const inner: ((c: C, s: number, t: number) => void)[] = [
  (c, s) => { for (let i = 0; i < 9; i++) { const up = [2, 3, 2, 4, 3, 5, 4, 5, 4][i], dn = [2, 1, 2, 1, 2, 1, 2, 1, 1][i], x = (i - 4) * 58; for (let j = 0; j < up; j++) dot(c, x, -26 - j * 46, 20 * spring(s, 0.05 + i * 0.03 + j * 0.03, 3, 13), mint); for (let j = 0; j < dn; j++) dot(c, x, 74 + j * 46, 20 * spring(s, 0.1 + i * 0.03 + j * 0.03, 3, 13), amber); } box(c, -300, 21, 600, 5, 2, white); },
  (c, s) => { const x = mix(-420, 0, spring(s, 0.02, 1.7, 9)); dot(c, x, 0, 190, amber); ring(c, 0, 0, 132, 14, white); },
  (c, s) => { [52, 78, 108].forEach((r, i) => dot(c, [-176, -40, 150][i], 120 - r, r * spring(s, 0.05 + i * 0.09, 2.4, 11), [indigo, indigo, red][i])); box(c, -300, 120, 600, 6, 3, ink); },
  (c, s) => { ring(c, 0, 0, 285, 10, ink); ['I', 'II', 'III', 'IV', 'V', 'VI'].forEach((n, i) => { const x = (i % 3 - 1) * 150, y = i < 3 ? -78 : 78, k = spring(s, 0.08 + i * 0.1, 2.4, 12); dot(c, x, y, 64 * k, i % 2 ? ink : red); if (k > 0.6) word(c, n, x, y + 17, 48, white, { align: 'center' }); }); },
  (c, s) => { for (let i = 0; i < 25; i++) { const x = (i % 5 - 2) * 98, y = (Math.floor(i / 5) - 2) * 98, k = spring(s, 0.03 + i * 0.016, 2.6, 12), a = -TAU / 4; dot(c, x, y, 41 * k, ink); slice(c, x, y, 41 * k, a, a + TAU * (0.62 * (1 - i / 26)) * out(at(s, 0.15 + i * 0.012, 0.6 + i * 0.012)), red); } },
  (c, s) => { for (let i = 0; i < 13; i++) { const a = Math.PI * (1 + i / 12), on = i < 10; dot(c, Math.cos(a) * 200, 74 + Math.sin(a) * 200, (on ? 25 : 13) * spring(s, 0.05 + i * 0.03, 2.8, 12), on ? amber : mist); } const k = Math.PI * (1 + (9 / 12) * spring(s, 0.1, 1.3, 7)); c.strokeStyle = white; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 74); c.lineTo(Math.cos(k) * 140, 74 + Math.sin(k) * 140); c.stroke(); dot(c, 0, 74, 30, white); },
  (c, s, t) => { const o = 1 - inn(at(t, 15.86, 16.06)); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (!(j < 2 && (i === 2 || i === 3))) { const k = at(s, 0.04 + j * 0.07 + i * 0.012, 0.24 + j * 0.07 + i * 0.012); dot(c, (i - 2.5) * 56, 168 - j * 56 - 420 * (1 - out(k)), k > 0 ? 25 * o : 0, white); } const r = 168 * spring(s, 0.36, 2, 10) * o; slice(c, 0, -30, r, Math.PI, TAU, butter); },
];
function seven(c: C, t: number) {
  if (t < 7.0) { say(c, 'A bank-ready loan file', 800, 190, 92, ink, 5.76, 9.45, t, { align: 'center', times: [5.76, 5.9, 6.5, 6.76] }); return; }
  say(c, 'A bank-ready loan file', 800, 190, 92, ink, 5.76, 9.45, t, { align: 'center', times: [5.76, 5.9, 6.5, 6.76] }); say(c, 'one or more of these seven parts', 800, 770, 84, ink, 7.42, 9.45, t, { align: 'center', times: [7.42, 7.64, 7.94, 8.18, 8.42, 8.76, 9.18] });
  const f = track(t, [[0, 0], ...TURN.slice(1).map((a, i) => [a, i + 1] as [number, number])], 1.35, 8.5), b = spring(t, TURN[0] - 0.12, 1.3, 8), pos = tiles.map((_, i) => {
    let x = 800, r = 238; cuts.forEach(([a, g, R]) => { const n = g[6] + 1, gap = R === 84 ? 198 : R * 2 + 26, s = spring(t, a, 1.5, 7.5); x = mix(x, 800 + (g[i] - (n - 1) / 2) * gap, s); r = mix(r, R, clamp(spring(t, a, 1.6, 9), 0, 1.06)); });
    const d = i - f, m = Math.abs(d), off = Math.sign(d) * (m < 1 ? 486 * m : 486 + (m - 1) * 196); return { x: mix(x, 800 + off, b), y: mix(500, 410, b), r: mix(r, mix(292, 84, smooth(clamp(m))), b), d };
  });
  const own = go(t, 8.62, 8.95);
  if (own < 0.02) for (let i = 0; i < 6; i++) skin(c, pos[i].x, pos[i].y, pos[i].r, pos[i + 1].x, pos[i + 1].y, pos[i + 1].r, green);
  pos.forEach((p, i) => { const k = smooth(at(t, 8.6 + i * 0.045, 8.86 + i * 0.045)); dot(c, p.x, p.y, p.r, tint(green, tiles[i], k)); if (i === 3) ring(c, p.x, p.y, p.r - 3 * k, 6 * k, ink); const s = t - TURN[i] + 0.1; if (s > 0 && t > 9.5) inside(c, () => c.arc(p.x, p.y, p.r, 0, TAU), () => { c.translate(p.x, p.y); c.scale(p.r / 292, p.r / 292); inner[i](c, s, t); }); });
  NAMES.forEach((n, i) => say(c, n, 800, 826, 100, ink, WORDS[i][0] - 0.06, i < 6 ? TURN[i + 1] - 0.12 : 16.0, t, { align: 'center', times: WORDS[i].map((x) => x - 0.06) }));
}

/* ——— a few minutes, a few questions ——— */
const { asked } = kiran, ASK: [string, string][] = [['Building and machinery', rs(asked.outlay)], ['Loan', rs(asked.loan)], ['Sales per year', rs(asked.sales)], ['Fixed costs per month', rs(asked.fixed)], ['Tenure', `${asked.tenure} months`], ['Moratorium', `${asked.moratorium} months`]], spot = (i: number) => ({ x: i % 2 ? 900 : 146, y: 372 + Math.floor(i / 2) * 176 });
function clock(c: C, t: number) {
  const turn = 2.1 * go(t, 16.4, 18.35), R = 318;
  for (let i = 0; i < 60; i++) { const a = -TAU / 4 + (i / 60) * TAU, s = spring(t, 16.14 + (i % 10) * 0.012, 1.7, 9), past = clamp((turn - i / 60) * 14), near = Math.max(0, 1 - Math.abs((turn % 1) - i / 60) * 14), g = Math.floor(i / 10), k = smooth(at(t, 18.3 + (i % 10) * 0.018 + g * 0.06, 18.75 + (i % 10) * 0.018 + g * 0.06)), to = spot(g); if (k >= 1) continue; const rr = R * s; dot(c, mix(800 + Math.cos(a) * rr, to.x, k), mix(450 + Math.sin(a) * rr, to.y, k) - Math.sin(k * Math.PI) * 50, mix(8, 13, past) + 9 * near, past > 0.5 ? white : '#EFA6A0'); }
  say(c, 'In a few', 800, 440, 100, white, 17.09, 18.3, t, { align: 'center', times: [17.09, 17.19, 17.33] }); say(c, 'minutes', 800, 545, 100, butter, 17.55, 18.32, t, { align: 'center' });
  say(c, 'A few simple questions', 110, 200, 100, white, 19.15, 99, t, { times: [19.15, 19.35, 19.66, 20.0] });
  ASK.forEach(([q, v], i) => { const p = spot(i), a = 18.78 + i * 0.27; dot(c, p.x, p.y, 27 * spring(t, a - 0.12, 2.6, 10), tint(white, butter, at(t, a + 0.3, a + 0.5))); say(c, q, p.x + 58, p.y + 14, 42, white, a, 99, t, { weight: 500 }); show(c, v, p.x + 58, p.y + 92, 74, butter, a + 0.16, 99, t); });
}

/* ——— an EMI, a schedule ——— */
const first = stops[0], COUNT = kiran.instalments - (stops[END].tenure - first.tenure), parts = Array.from({ length: COUNT }, (_, k) => 1 - (1 + month) ** (k - COUNT)); // interest's share of each equal instalment
function schedule(c: C, t: number) {
  const L = 110, leave = (i: number) => inn(at(t, 22.86 + (i % 14) * 0.012 + Math.floor(i / 14) * 0.02, 23.3 + (i % 14) * 0.012));
  say(c, 'EMI', L, 140, 60, ink, 21.76, 99, t); show(c, rs(first.emi), L, 292, 160, ink, 21.8, 99, t);
  say(c, 'Schedule', 1490, 140, 60, ink, 22.24, 99, t, { align: 'right' }); show(c, `${COUNT} EMIs`, 1490, 292, 160, red, 22.3, 99, t, { align: 'right' });
  parts.forEach((p, i) => { const x = 150 + (i % 14) * 100, y = 412 + Math.floor(i / 14) * 104, s = spring(t, 20.98 + Math.hypot(x - 900, y - 724) / 1700, 2.1, 10), v = out(at(t, 22.1 + i * 0.008, 22.5 + i * 0.008)), Y = y + leave(i) * 700; dot(c, x, Y, 42 * s, ink); slice(c, x, Y, 42 * s, -TAU / 4, -TAU / 4 + TAU * p * v, red); });
  dot(c, 126, 846, 16 * spring(t, 22.35, 2.4, 11), red); say(c, 'Interest', 156, 860, 42, ink, 22.35, 99, t, { weight: 500 }); dot(c, 376, 846, 16 * spring(t, 22.45, 2.4, 11), ink); say(c, 'Principal', 406, 860, 42, ink, 22.45, 99, t, { weight: 500 });
}

/* ——— the benchmarks, the engine, the query ——— */
const SIX = ['Current ratio', 'TOL/TNW', 'Debt-equity', 'Average DSCR', 'Lowest DSCR', 'Interest cover'].map((n) => rules.find((r) => r.label === n)!), LOW = 4, HUB = { x: 1105, y: 450 }, R0 = 92, num = (s: string) => Number(s.match(/[\d.]+/)![0]);
const cell = (i: number) => ({ x: 206 + (i % 3) * 490, y: i < 3 ? 410 : 700 }), orbit = (i: number) => 116 + [4, 0, 5, 1, 3, 2][i] * 51;
const turned = (t: number, i: number) => (0.35 + i * 1.9) + (t - 27) * (0.55 - i * 0.05) * (i % 2 ? -1 : 1) + (i % 2 ? -1 : 1) * TAU * (1.3 - i * 0.1) * go(t, 29.5, 31.4);
const planet = (t: number, i: number) => { const a = turned(Math.min(t, 31.62), i); return { x: HUB.x + Math.cos(a) * orbit(i), y: HUB.y + Math.sin(a) * orbit(i) }; };
/** The lowest DSCR against its benchmark: a disc against a ring, from a planet of the engine to an edge that fills the frame, and back to the whole. */
const FACE = { x: 440, y: 420, r: 212 };
function near(t: number) { const p = planet(t, LOW), z = go(t, 32.75, 33.75), b = go(t, 35.42, 36.35); const R1 = Math.exp(mix(Math.log(72), Math.log(3000), z)), e1 = mix(p.x + 72, 912, z), y1 = mix(p.y, 450, z); const R = Math.exp(mix(Math.log(R1), Math.log(FACE.r), b)), e = mix(e1, FACE.x + FACE.r, smooth(b)); return { r: R, x: e - R, y: mix(y1, FACE.y, b) }; }
const size = (v: number, level: number) => Math.sqrt(v / level);
function benches(c: C, t: number) {
  say(c, 'The hard part', 110, 190, 100, white, 23.05, 25.1, t, { times: [22.95, 23.08, 23.24] }); say(c, 'Meeting the bank’s benchmarks', 110, 190, 88, white, 25.34, 26.85, t, { times: [25.34, 25.55, 25.71, 26.06] });
  const z = at(t, 32.75, 33.1);
  if (t < 33.9) SIX.forEach((r, i) => {
    const g = cell(i), a = 23.6 + i * 0.09, s = spring(t, a, 2, 10), k = smooth(at(t, 26.92 + i * 0.05, 27.62 + i * 0.05)), level = num(r.level), v = num(r.value), meets = r.meets, x = mix(g.x, HUB.x, k), y = mix(g.y, HUB.y, k), R = mix(R0 * s, orbit(i), k), pl = planet(t, i), grow = spring(t, 24.05 + i * 0.1, 1.3, 7.5), judged = at(t, 25.42 + i * 0.09, 25.6 + i * 0.09), bad = i === 0 || i === LOW, calls = bad ? spring(t, 31.6 + (i ? 0.12 : 0), 2, 8) : 0;
    ring(c, x, y, R * (1 + z * z * 1.5), mix(7, 3, k), k > 0.5 ? '#5667A6' : white); if (t > 32.72 && i === LOW) return;
    const col = tint(tint(amber, meets ? mint : red, judged), bad ? tint(tiles[(i * 2 + 2) % 7], red, at(t, 31.55, 31.75)) : [0, butter, mint, amber, 0, mist][i] as string, k), dx = mix(g.x, pl.x, k), dy = mix(g.y, pl.y, k), dr = mix(R0 * size(v, level) * grow, 25 + calls * 47, k) * (1 - z * (i === LOW ? 0 : 1));
    dot(c, dx, dy, dr, col); if (k < 0.3) ring(c, x, y, R, 7, white); if (calls > 0.4 && z < 0.5) word(c, '?', dx, dy + 27 * calls, 80 * calls, white, { align: 'center', weight: 700 });
    const T = g.x + 122; say(c, r.label, T, g.y - 44, 40, mist, a + 0.05, 26.86, t, { weight: 500 }); if (t > 24.05 + i * 0.1 && t < 27.2) { const q = inn(at(t, 26.86, 27.1)); inside(c, () => c.rect(T - 10, g.y - 34, 400, 84), () => fig(c, (v * Math.min(1, spring(F, 24.05 + i * 0.1, 1.3, 7.5))).toFixed(2), T, g.y + 34 - 100 * q, 80, white)); } say(c, r.level, T, g.y + 86, 40, mist, a + 0.4, 26.88, t, { weight: 500 });
  });
  if (t > 27.2 && t < 33.4) {
    const h = 66 * spring(t, 27.3, 2, 9) * (1 - z), beat = [0, 1, 2, 3, 4, 5].reduce((b, i) => b + 13 * Math.max(0, 1 - Math.abs(t - 29.16 - i * 0.11) * 9), 0); 
    for (let i = 0; i < 6; i++) { const a = 28.55 + i * 0.11, p = at(t, a, a + 0.62), q = p * p * (3 - 2 * p), before = at(t - 0.05, a, a + 0.62), qb = before * before * (3 - 2 * before), y0 = 250 + i * 80, way = (u: number) => [mix(-60, HUB.x, u), mix(y0, HUB.y, u ** 2) ] as const; if (p > 0 && p < 1) dash(c, ...way(qb), ...way(q), 20, butter); }
    dot(c, HUB.x, HUB.y, h + beat, amber);
    say(c, 'Your information', 110, 366, 76, white, 28.36, 31.42, t, { times: [28.36, 28.78] }); say(c, 'against set rules', 110, 466, 76, white, 29.33, 31.44, t, { times: [29.33, 29.69, 29.9] }); say(c, 'in real time', 110, 566, 76, amber, 30.16, 31.46, t, { times: [30.16, 30.35, 30.6] });
    say(c, 'It raises', 110, 430, 100, white, 31.63, 32.7, t); say(c, 'queries', 110, 540, 100, '#FF8B7E', 31.9, 32.72, t);
  }
  if (t > 32.7) edge(c, t, { disc: amber, gap: red, line: white });
  say(c, 'Lowest DSCR', 762, 330, 52, ink, 33.62, 35.36, t, { align: 'right', weight: 500 }); show(c, first.low, 762, 540, 230, ink, 33.68, 35.36, t, { align: 'right' });
  say(c, 'Benchmark', 972, 330, 52, white, 33.9, 35.36, t, { weight: 500 }); show(c, kiran.marks.low.toFixed(2), 972, 540, 230, white, 33.96, 35.36, t); say(c, 'Too low: banks may refuse', 972, 660, 44, '#FFB1A8', 34.24, 35.36, t, { weight: 500, step: 0.05 });
}
type Look = { disc: string; gap: string; line: string };
function edge(c: C, t: number, k: Look, v = Number(first.low), bench = kiran.marks.low) {
  const n = near(t), base = kiran.marks.low, turn = at(t, 32.72, 33.1), rb = n.r * size(bench, base), rv = n.r * size(v, base), pulse = t > 34 && t < 35.4 ? 0.5 + 0.5 * Math.sin((t - 34) * 9) : 0;
  if (rv < rb) { dot(c, n.x, n.y, rb, tint(k.gap, '#FF6A5C', pulse * 0.6)); dot(c, n.x, n.y, rv, k.disc === amber ? tint(red, amber, turn) : k.disc); ring(c, n.x, n.y, rb, Math.min(9, 5 + n.r / 400), k.line); } else { dot(c, n.x, n.y, rv, k.disc); ring(c, n.x, n.y, rb, 7 * (1 - go(t, 42.62, 42.9)), white); }
}

/* ——— the sliders, the lender's own benchmark ——— */
const along = (t: number) => 10 * go(t, 37.5, 38.12) + 6 * go(t, 38.2, 38.8) + 8 * go(t, 38.85, 39.42) + 12 * go(t, 39.46, 40.3), mark = (t: number) => mix(kiran.marks.low, kiran.marks.user, go(t, 41.3, 42.15));
function sliders(c: C, t: number) {
  const s = stop(along(F)), kn = stop(along(t)), n = near(t), done = Number(s.low) >= kiran.marks.low, hop = spring(t, 38.12, 2, 7) - spring(t, 38.2, 2, 7);
  edge(c, t, { disc: indigo, gap: red, line: ink }, kn.low * (1 + 0.02 * hop), mark(t));
  if (t > 36.1) { const p = go(t, 36.1, 36.5) * (1 - go(t, 42.62, 42.9)); c.globalAlpha = p; fig(c, s.low.toFixed(2), n.x, n.y + 38, 130, white, { align: 'center' }); c.globalAlpha = 1; say(c, 'Lowest DSCR', n.x, n.y + 100, 42, mist, 36.3, 42.6, t, { align: 'center', weight: 500 }); }
  const by = 846; dot(c, 208, by - 14, 17 * spring(t, 36.6, 2.4, 11), tint(red, green, done ? 1 : 0)); say(c, done && t > 37 ? 'Meets the benchmark of' : 'Below the benchmark of', 240, by, 42, ink, 36.6, 99, t, { weight: 500 }); const bw = wide(c, 'Meets the benchmark of ', 42, 500); if (t > 36.8) fig(c, mark(F).toFixed(2), 240 + Math.max(bw, wide(c, 'Below the benchmark of ', 42, 500)) + 6, by, 42, ink, { weight: 700 });
  const X = 880, E = 1490, off = 40.36; say(c, 'Make the numbers work', X, 196, 56, ink, 35.8, off, t, { times: [35.8, 35.97, 36.1, 36.43] });
  ([['Loan', rs(Math.round(s.loan / 5000) * 5000), (kn.loan / 1e5 - 34) / 14, red, 36.62], ['Fixed costs per month', rs(Math.round(s.fixed / 1000) * 1000), (kn.fixed / 1e5 - 1) / 2, amber, 36.74], ['Tenure', `${Math.round(s.tenure)} months`, (kn.tenure - 36) / 66, green, 36.86]] as const).forEach(([l, v, p, col, a], i) => {
    const y = 336 + i * 196, w = go(t, a, a + 0.5) * (1 - go(t, off + i * 0.04, off + 0.35 + i * 0.04)), kx = X + (E - X) * p, busy = [go(t, 37.4, 37.55) - go(t, 38.1, 38.25), go(t, 38.1, 38.25) - go(t, 38.78, 38.9), go(t, 38.76, 38.9) - go(t, 39.4, 39.5)][i] + 0.6 * (go(t, 39.42, 39.55) - go(t, 40.25, 40.4));
    say(c, l, X, y - 40, 42, ink, a, off, t, { weight: 500 }); show(c, v, X - 3, y + 30, 70, ink, a + 0.06, off, t); box(c, X, y + 62, (E - X) * w, 8, 4, '#D9D2C2'); box(c, X, y + 62, (kx - X) * w, 8, 4, col); dot(c, X + (kx - X) * w, y + 66, (28 + 10 * busy) * Math.min(1, w * 2), col);
  });
  if (t > 40.5) {
    say(c, 'Even the benchmark', X, 330, 64, ink, 40.52, 99, t, { times: [40.52, 40.68, 41.0] }); say(c, 'is yours to set', X, 412, 64, ink, 41.3, 99, t, { times: [41.3, 41.5, 41.65, 41.75] }); show(c, mark(F).toFixed(2), X - 8, 640, 230, red, 41.0, 99, t);
    const a = -0.42, R = n.r * size(mark(t), kiran.marks.low); dot(c, n.x + Math.cos(a) * R, n.y + Math.sin(a) * R, 34 * spring(t, 40.7, 2.2, 9) * (1 - go(t, 42.62, 42.9)) * (1 + 0.15 * Math.sin(at(t, 41.2, 42.2) * Math.PI)), red);
  }
}

/* ——— everything moves together ——— */
const breath = (t: number) => END - 22 * (go(t, 45.95, 46.62) - go(t, 46.78, 47.42)), KNOB = (t: number) => 110 + 1380 * mix(0.12, 0.88, breath(t) / END);
function together(c: C, t: number) {
  const s = stop(breath(t)), read = stop(breath(F)), hit = Math.max(0, 1 - Math.abs(t - 47.4) * 5) * 0.08, max = (k: number) => TOP[k];
  ([['Profit and loss', 'pat', butter], ['Balance sheet', 'total', mist], ['Cash flow', 'end', mint]] as const).forEach(([l, , col], k) => {
    const y = 180 + k * 205, a = 43.5 + k * 0.17; say(c, l, 110, y + 16, 54, white, a, 99, t);
    [0, 1, 2].forEach((yr) => { const v = s.m((x) => (k === 0 ? x.pl.pat[yr] : k === 1 ? x.bs.total[yr] : x.cf.end[yr])); dot(c, 585 + yr * 165, y, 78 * Math.sqrt(v / max(k)) * spring(t, a + 0.08 + yr * 0.07, 2, 9) * (1 + hit), col); });
  });
  ['Base', 'Adverse', 'Severe'].forEach((l, k) => { const y = 180 + k * 205, a = [44.42, 45.24, 45.36][k], g = spring(t, a, 1.9, 9), from = k ? 180 : y, Y = mix(from, y, clamp(g)); dot(c, 1130, Y, 62 * size(s.lows[k], kiran.marks.low) * g * (1 + hit), s.lows[k] >= kiran.marks.low ? amber : '#F0655A'); ring(c, 1130, Y, 62 * g, 6, ink); say(c, `DSCR, ${l.toLowerCase()}`, 1246, y - 30, 40, mist, a + 0.05, 99, t, { weight: 500 }); if (t > a + 0.05) show(c, read.lows[k].toFixed(2), 1246, y + 52, 88, white, a + 0.1, 99, t); });
  const w = go(t, 45.4, 45.9); box(c, 110, 800, 1380 * w, 10, 5, '#5F76CF'); dot(c, KNOB(t), 805, 38 * spring(t, 45.6, 2.2, 9) * (1 + 0.2 * (go(t, 45.9, 46.0) - go(t, 47.4, 47.55))), tint(red, green, go(t, 47.4, 47.6)));
}

/* ——— 387 formulas, variance zero ——— */
const N = kiran.formulas, SUNF = Array.from({ length: N }, (_, i) => { const a = i * 2.399963, r = 19 * Math.sqrt(i + 0.5); return { a, r, gx: 838 + (i % 18) * 38, gy: 92 + Math.floor(i / 18) * 34 }; }), ZERO = { x: 800, y: 400, r: 236 };
function formulas(c: C, t: number) {
  const A = { x: 500, y: 400 }, B = { x: 1100, y: 400 }, meet = smooth(at(t, 50.98, 51.36)), got = [0, 0];
  if (t < 51.1) SUNF.forEach((d, i) => {
    const s = spring(t, 47.95 + i * 0.0032, 1.8, 9), spin = d.a + (t - 48) * 0.25, k = smooth(at(t, 49.42 + (i % 18) * 0.012, 49.86 + (i % 18) * 0.012)), e = 50.2 + rnd(i) * 0.3, z = smooth(at(t, e, e + 0.36)), left = i % 2 === 0, to = left ? A : B; if (z >= 1) { got[left ? 0 : 1]++; return; }
    const x = mix(mix(1130 + Math.cos(spin) * d.r * s, d.gx, k), to.x, z), y = mix(mix(450 + Math.sin(spin) * d.r * s, d.gy, k), to.y, z), r = 10.5 * Math.min(1, s), col = i % 9 === 0 ? amber : i % 2 ? white : mint, w = mix(r, 16, k), h = mix(r, 13.5, k); if (s > 0) box(c, x - w, y - h, w * 2, h * 2, mix(r, 5, Math.max(0, k - z)), col);
  }); else { got[0] = got[1] = N; }
  const n = Math.min(N, Math.round(N * out(at(F, 47.95, 49.2)))); if (t > 47.92) show(c, String(n), 96, 420, 330, white, 47.9, 50.1, t); say(c, 'live formulas', 110, 540, 80, white, 48.58, 50.12, t, { times: [48.58, 48.96] }); say(c, 'in Excel', 110, 636, 80, mint, 49.3, 50.14, t, { times: [49.3, 49.66] });
  if (t < 50.4) return; const ax = mix(A.x, 800, meet), bx = mix(B.x, 800, meet), ra = ZERO.r * Math.sqrt(clamp(got[0] / (t < 51.1 ? N / 2 : N))), rb = ZERO.r * Math.sqrt(clamp(got[1] / (t < 51.1 ? N / 2 : N))), one = go(t, 51.34, 51.5), hole = 152 * spring(t, 51.36, 1.7, 8);
  dot(c, ax, A.y, ra, tint(mint, white, one)); dot(c, bx, B.y, rb, white); if (meet > 0 && one < 1) inside(c, () => c.arc(ax, A.y, ra, 0, TAU), () => dot(c, bx, B.y, rb, tint(amber, white, one)));
  dot(c, 800, ZERO.y, hole, green);
  say(c, 'Assets', A.x, 742, 60, white, 50.56, 51.0, t, { align: 'center' }); say(c, 'Liabilities', B.x, 742, 60, white, 50.62, 51.0, t, { align: 'center' });
  say(c, 'Variance: zero', 800, 800, 110, white, 51.0, 99, t, { align: 'center', times: [51.04, 51.32] });
}

/* ——— three files ——— */
let pics: Record<'pdf' | 'word', HTMLImageElement>;
const DOCS = [{ x: 310, col: red, n: 'PDF', s: 'Print-ready', a: 52.1, b: 52.62 }, { x: 800, col: green, n: 'Excel', s: 'Formula-checked', a: 53.32, b: 54.1 }, { x: 1290, col: indigo, n: 'Word', s: 'For your letterhead', a: 54.98, b: 55.14 }];
function sheet(c: C, x: number, y: number, w: number) {
  const S = kiran.sheet as Record<string, { v: string | number; f?: string }>, rows = [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 32], h = 43; box(c, x, y, w, 700, 8, white); box(c, x, y, w, 46, 8, '#E4EFE9'); word(c, S.B32.f!, x + 14, y + 31, 20, green, { weight: 600 });
  rows.forEach((r, i) => { const Y = y + 46 + i * h, a = S[`A${r}`]?.v, b = S[`B${r}`]?.v, bold = b === undefined || r === 22 || r === 26; if (r === 32) box(c, x, Y, w, h, 0, mint); box(c, x, Y + h - 1, w, 1.5, 0, '#D5DDD9'); inside(c, () => c.rect(x, Y, w - 104, h), () => word(c, String(a).replace(/ \(.*/, ''), x + 14, Y + 29, 18, ink, { weight: bold ? 600 : 500 })); if (b !== undefined) word(c, r === 32 ? '0' : Math.round(Number(b)).toLocaleString('en-IN'), x + w - 14, Y + 29, 18, ink, { weight: bold ? 600 : 500, align: 'right' }); });
}
function files(c: C, t: number) {
  DOCS.forEach((d, i) => {
    const s = spring(t, d.a - 0.1, 2, 9), k = spring(t, d.a + 0.18, 1.7, 9), y0 = mix(-220, 360, clamp(s, 0, 1.04)), w = mix(280, 420, k), h = mix(280, 560, k), r = mix(140, 34, clamp(k)); if (s <= 0) return; box(c, d.x - w / 2, y0 - h / 2 + 10, w, h, r, d.col);
    const up = spring(t, d.a + 0.36, 1.5, 8.5), px = d.x - 178, py = y0 - h / 2 + 46 + (1 - up) * 600; inside(c, () => c.roundRect(d.x - w / 2, y0 - h / 2 + 10, w, h, r), () => { if (i === 1) sheet(c, px, py, 356); else { const im = i ? pics.word : pics.pdf, sw = im.width * 0.437, sh = sw * (560 / 356), head = i ? 118 * spring(t, 55.5, 1.7, 9) : 0; inside(c, () => c.roundRect(px, py, 356, 560, 8), () => { box(c, px, py, 356, 560, 0, white); c.drawImage(im, im.width * (i ? 0.076 : 0.066), im.height * (i ? 0.05 : 0.182), sw, sh, px, py + head, 356, 560); if (i && head > 1) { box(c, px, py, 356, Math.max(0, head - 10), 0, mist); dot(c, px + 56, py + head - 66, 30, red); box(c, px + 104, py + head - 86, 190, 16, 8, indigo); box(c, px + 104, py + head - 58, 130, 12, 6, '#93A6E0'); } }); } });
    say(c, d.n, d.x, 752, 84, ink, d.b - 0.05, 99, t, { align: 'center' }); say(c, d.s, d.x, 820, 42, ink, d.a, 99, t, { align: 'center', weight: 500 });
  });
}

/* ——— no sign-up ——— */
const slide = (t: number) => spring(t, 58.5, 1.7, 9), KN = (t: number) => mix(662, 938, slide(t));
function open(c: C, t: number) {
  const on = go(t, 58.5, 58.8), a = spring(t, 56.98, 1.8, 9), w = mix(260, 536, a); box(c, 662 - 130, 350 - 130, w, 260, 130, tint(ink, green, on)); dot(c, KN(t), 350, 100 * Math.min(1, spring(t, 56.92, 2.4, 12)), white);
  const k = out(at(t, 59.36, 59.66)), x = KN(t), P = [[x - 40, 352], [x - 10, 382], [x + 44, 318]]; if (k > 0) { c.strokeStyle = green; c.lineWidth = 17; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(P[0][0], P[0][1]); const u = Math.min(1, k * 2.8), v = clamp((k * 2.8 - 1) / 1.8); c.lineTo(mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)); if (v > 0) c.lineTo(mix(P[1][0], P[2][0], v), mix(P[1][1], P[2][1], v)); c.stroke(); }
  say(c, 'No sign-up required', 800, 690, 110, ink, 56.95, 58.0, t, { align: 'center', times: [56.95, 57.11, 57.45] }); say(c, 'Sign in only to save your work', 800, 690, 92, ink, 58.09, 99, t, { align: 'center', times: [58.09, 58.31, 58.58, 59.28, 59.44, 59.62, 59.83] });
}

/* ——— the dot in the address ——— */
function address(c: C, t: number) {
  specks(c, t, ink, go(t, 60.9, 61.6)); say(c, 'Try a free preview', 800, 262, 100, ink, 60.63, 99, t, { align: 'center', times: [60.63, 60.8, 61.0, 61.36] });
  const S = 206, y = 526, a = wide(c, 'artha', S, 500, true), g = wide(c, 'ganit', S, 500, true), m = wide(c, 'com', S, 500, true), gap = 66, x0 = 800 - (a + g + gap + m) / 2, D = { x: x0 + a + g + gap / 2 - 2, y: y - 23, r: 23 };
  const rise = (s: string, x: number, col: string, on: number) => { let X = x; [...s].forEach((l, i) => { const w = wide(c, l, S, 500, true), k = spring(t, on + i * 0.022, 2.1, 10); if (k > 0) inside(c, () => c.rect(X - 30, y - 260, w + 60, 340), () => { word(c, l, X, y + 330 * (1 - k), S, col, { brand: true }); }); X += w; }); };
  rise('artha', x0, ink, 61.8); rise('ganit', x0 + a, red, 62.05); rise('com', D.x + gap / 2 + 2, ink, 62.44);
  const hops: [number, number, number, number][] = [[61.42, -80, 300, 0], [61.83, x0 + a * 0.5, y - 60, 210], [62.07, x0 + a + g * 0.5, y - 60, 170], [62.32, D.x, D.y, 190]]; let i = 0; while (i < 2 && t > hops[i + 1][0]) i++;
  const A = hops[i], B = hops[i + 1], p = at(t, A[0], B[0]), x = mix(A[1], B[1], p), yy = mix(A[2], B[2], p) - 4 * p * (1 - p) * B[3], sq = t > 62.32 ? 0.35 * Math.exp(-(t - 62.32) * 9) * Math.cos((t - 62.32) * 26) : 0; if (t < 61.42) return;
  const w = at(t, 62.32, 63.0); if (w > 0 && w < 1) ring(c, D.x, D.y, 23 + 130 * out(w), 10 * (1 - w), red);
  c.save(); c.translate(x, yy + D.r * sq); c.scale(1 + sq, 1 - sq); dot(c, 0, 0, D.r, red); c.restore();
  tiles.forEach((col, k) => { const s = spring(t, 62.95 + Math.abs(k - 4.2) * 0.05, 1.5, 8), X = mix(D.x, 800 + (k - 3) * 118, s), Y = mix(D.y, 742, s) - 90 * Math.sin(clamp(s) * Math.PI) + 5 * Math.sin(t * 2.4 + k * 0.7) * clamp(s), r = 38 * clamp(s * 1.6); if (s <= 0) return; dot(c, X, Y, r, col); if (k === 3) ring(c, X, Y, r - 2, 4, ink); });
  if (t > 62.95) { dot(c, D.x, D.y, D.r, red); }
}

const scenes: Scene[] = [
  { a: -1, d: 0.1, x: 800, y: 450, r: 1, ground: white, draw: (c, t) => { specks(c, t, ink, 1 - go(t, 15.7, 16)); if (t < 2.2) name(c, t); if (t < 7) cost(c, t); if (t > 5.7) seven(c, t); } },
  { a: 16.08, d: 0.54, x: 800, y: 410, r: 292, ground: red, draw: clock },
  { a: 20.72, d: 0.56, x: 900, y: 724, r: 27, ground: butter, draw: schedule },
  { a: 22.86, d: 0.66, x: 800, y: 1500, r: 560, ground: ink, draw: benches },
  { a: 35.44, d: 0.7, x: 1500, y: 780, r: 2, ground: paper, draw: sliders },
  { a: 42.95, d: 0.58, x: 440, y: 420, r: 212 * Math.sqrt(2.97 / 1.25), ground: indigo, draw: together },
  { a: 47.62, d: 0.5, x: 0, y: 805, r: 38, ground: green, draw: formulas },
  { a: 51.98, d: 0.56, x: 800, y: 400, r: 5, ground: paper, draw: files },
  { a: 56.72, d: 0.56, x: 1290, y: 178, r: 45, ground: mist, draw: open },
  { a: 60.42, d: 0.56, x: 938, y: 350, r: 100, ground: white, draw: address },
];
scenes[6].x = KNOB(47.62);
function paint(c: C, t: number) {
  let k = 0; scenes.forEach((s, i) => { if (t >= s.a) k = i; }); const from = Math.max(0, t < scenes[k].a + scenes[k].d ? k - 1 : k);
  for (let i = from; i <= k; i++) { const s = scenes[i], far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - s.x, y - s.y))) + 6, p = at(t, s.a, s.a + s.d), r = p >= 1 ? 0 : Math.exp(mix(Math.log(s.r), Math.log(far), p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)); const all = () => { c.fillStyle = s.ground; c.fillRect(0, 0, W, H); s.draw(c, t); }; if (p >= 1) { c.save(); all(); c.restore(); } else inside(c, () => c.arc(s.x, s.y, r, 0, TAU), all); }
}

/** Gets the letters and the pages, and gives back the one function that draws the film at any time: `passes` moments of the open shutter, averaged. */
export async function start(canvas: HTMLCanvasElement, w: number, h: number, url: (n: string) => string) {
  const load = async (n: string, f: string, d: FontFaceDescriptors = {}) => { (document.fonts as unknown as Set<FontFace>).add(await new FontFace(n, `url(${url(`fonts/${f}.woff2`)})`, d).load()); }, pic = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(`assets/${n}.png`); });
  await Promise.all([load('Inter', 'inter-latin', { weight: '400 700' }), load('Inter', 'inter-rupee', { weight: '400 700', unicodeRange: 'U+20B9' }), load('Anek', 'anek-latin', { weight: '500' }), load('Anek Artha', 'anek-artha', { weight: '500' })]); pics = { pdf: await pic('pdf-glance'), word: await pic('word-glance') };
  canvas.width = w; canvas.height = h; const c = canvas.getContext('2d')!, one = new OffscreenCanvas(w, h), o = one.getContext('2d') as unknown as C; o.imageSmoothingQuality = 'high';
  return (t: number, passes = 16) => { F = t; for (let i = 0; i < passes; i++) { o.setTransform(w / W, 0, 0, h / H, 0, 0); paint(o, t + (i / passes) * (0.6 / FPS)); c.globalAlpha = 1 / (i + 1); c.drawImage(one, 0, 0); } c.globalAlpha = 1; };
}
