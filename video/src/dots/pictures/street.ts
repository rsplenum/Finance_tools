import { kiran } from '../../kiran';
import { amber, amber3, at, box, butter, C, clamp, dot, go, green, green3, indigo, indigo3, ink, ink2, ink3, inside, mint, mint2, mist, mist2, mix, out, paper2, red, red2, ring, rnd, rs, say, show, skin, smooth, spring, TAU, tint, track, white, wide, word } from '../kit';
import { ball, cloud, folder, person, stars, tree } from '../parts';

import { backdrop, bank, factory, pane, streetlight, van, WIN } from './town';
import { seven } from './seven';
import { house, WHOLE } from './works';

/** The film's two ends: the owner's street at night with most of the factory dark, and the same street in the morning. */
const OWN = 14;

/* ——— the name, on white; the dot leaps and becomes the night ——— */
const NAME = 250;
export const LEAP = { x: 1130, y: 420, r: 39 };
export function name(c: C, t: number) {
  const a = wide(c, 'Artha', NAME, 500, true); c.font = `500 ${NAME}px 'Anek Artha'`; c.letterSpacing = '0px'; const hs = a / c.measureText('अर्थ').width, g = wide(c, 'ganit', NAME, 500, true), x0 = 800 - (a + g + 62) / 2, y = 526, end = x0 + a + g + 40, sweep = go(t, 0.5, 1.42), X = mix(x0 - 90, end, sweep), fall = at(t, 1.62, 1.92) ** 3;
  // the pencil work of the name: guide rings that open as the dot comes in, and go as it leaves
  const k = out(at(t, 0.1, 1.2)) * (1 - at(t, 1.6, 1.9)); for (let i = 0; i < 5; i++) ring(c, 800, 450, (240 + i * 170) * k, 26, ['#F7F1E4', '#FBF7EE'][i % 2]); 
  if (t < 1.95) inside(c, () => c.rect(0, 0, X, y + 70), () => { c.translate(0, fall * 330); c.font = `500 ${NAME * hs}px 'Anek Artha'`; c.textAlign = 'left'; c.fillStyle = ink; c.fillText('अर्थ', x0, y); word(c, 'ganit', x0 + a, y, NAME, red, { brand: true }); });
  const near = go(t, -0.12, 0.52), r = Math.exp(mix(Math.log(1500), Math.log(25), near)), px = mix(1500, X, near), py = mix(300, y - 22, near) - Math.sin(sweep * Math.PI) * 16, leap = at(t, 1.6, 2.12), q = smooth(leap);
  dot(c, mix(px, LEAP.x, q), mix(py, LEAP.y, q) - Math.sin(leap * Math.PI) * 230, r + 14 * q, tint(red, ink, at(t, 1.9, 2.12)));
}

/* ——— the night: a factory with the owner's own money in its windows, and a bank that is shut ——— */
/** What the owner asks for at first, in lakh: the plan, and the loan for it. One window a lakh. */
const ASKED = [kiran.asked.outlay / 1e5, kiran.asked.loan / 1e5], FOOT = 740, MOON = { x: 1462, y: 146, r: 76 };
function town(c: C, t: number) {
  c.save(); c.translate(0, FOOT - 790); backdrop(c, t, (t - 2) * 26, { night: 1 }); c.restore();
  box(c, 0, FOOT, 1600, 400, 0, '#1A2450'); box(c, 0, FOOT, 1600, 12, 0, ink3); streetlight(c, 812, FOOT, 1, '#5D6AA6');
  const up = (a: number) => clamp(spring(t, a, 1.5, 9), 0, 1.05); c.save(); c.translate(0, FOOT); c.save(); c.scale(0.72, 0.72 * up(2.06)); factory(c, 125, 0, t, (i) => (i < ASKED[0] - ASKED[1] && t > 2.5 + i * 0.07 ? amber : null), { night: 1, puff: 0.45 }); for (let i = ASKED[0] - ASKED[1]; i < ASKED[0]; i++) { const k = spring(t, 4.4 + i * 0.011, 2.4, 11); if (k > 0) ring(c, 125 + pane(i).x, pane(i).y, WIN.r * k, 6 * Math.min(1, k), mist); } c.restore(); c.save(); c.translate(1236, 0); c.scale(0.72, 0.72 * up(2.2)); bank(c, 0, 0, 0, { night: 1 }); c.restore(); c.restore();
  const w = go(t, 3.1, 4.95); person(c, mix(660, 930, w), FOOT + 12, 158, { body: red, dark: red2, legs: mist2, step: w > 0.01 && w < 0.99 ? t * 9 : 0 });
}
const say3 = (c: C, t: number, x: number, v: string, l: string, on: number, col: string, mark?: string) => { if (mark && t > on) { const s = spring(t, on, 2.4, 11) * (1 - at(t, 5.45, 5.6)), L = mark === 'ring'; if (L) ring(c, x + 17, 872, 14 * s, 6, mist); else dot(c, x + 17, 872, 17 * s, mark); } show(c, v, x, 832, 74, col, on, 5.5, t); say(c, l, x + (mark ? 50 : 0), 886, 42, mist, on + 0.08, 5.5, t, { weight: 500 }); };

/* ——— the sky: the moon is the loan file, and it divides into seven ——— */
const CUTS: [number, number[], number][] = [[7.25, [0, 0, 0, 0, 1, 1, 1], 168], [7.8, [0, 0, 1, 1, 2, 2, 3], 122], [8.42, [0, 1, 2, 3, 4, 5, 6], 90]], TURN = [9.68, 10.42, 11.02, 11.8, 13.05, 13.98, 15.02], WORDS = [[9.82, 10.06], [10.55], [11.14], [11.92, 12.36], [13.19], [14.1], [15.27]];
/** Where the last of the seven stands when the works opens out of it. */
export const LAST = { x: 800, y: 414, r: 316 };
/** Where the words stand: a planet goes out as it nears them. */
const WORDY = [[300, 80, 1300, 230], [150, 680, 1450, 870]];
function file(c: C, t: number) {
  const f = track(t, [[0, 0], ...TURN.slice(1).map((a, i) => [a, i + 1] as [number, number])], 1.35, 8.5), b = spring(t, TURN[0] - 0.12, 1.3, 8), m0 = go(t, 5.5, 6.2), X0 = mix(MOON.x, 800, m0), Y0 = mix(MOON.y, 500, m0), R0 = mix(MOON.r, 238, spring(t, 5.55, 1.3, 7)), turning = (t - 6) * 0.05;
  // the sky turns slowly round it
  if (t > 5.6) { const k = go(t, 5.7, 7); for (let i = 0; i < 6; i++) { const R = (400 + i * 118) * (0.7 + 0.3 * k); ring(c, 800, 450, R, 3, ink2); for (let j = 0; j < 2 + (i % 3); j++) { const a = turning * (i % 2 ? 1 : -1.4) + j * 2.3 + i, x = 800 + Math.cos(a) * R, y = 450 + Math.sin(a) * R; dot(c, x, y, (7 + 7 * rnd(i * 5 + j)) * Math.min(...WORDY.map(([p, q, u, v]) => clamp(Math.max(p - x, x - u, q - y, y - v) / 40))), [amber, red, mint, indigo3, butter][(i + j) % 5]); } } }
  const pos = seven.map((_, i) => { let x = X0, r = R0; CUTS.forEach(([a, g, R]) => { const n = g[6] + 1, gap = R === 90 ? 208 : R * 2 + 26, s = spring(t, a, 1.5, 7.5); x = mix(x, 800 + (g[i] - (n - 1) / 2) * gap, s); r = mix(r, R, clamp(spring(t, a, 1.6, 9), 0, 1.06)); }); const d = i - f, m = Math.abs(d), side = Math.sign(d) * (m < 1 ? 508 * m : 508 + (m - 1) * 214); return { x: mix(x, 800 + side, b), y: mix(Y0, LAST.y, b), r: mix(r, mix(LAST.r, 92, smooth(clamp(m))), b), m }; });
  const own = go(t, 8.62, 8.95); if (t > 7.2 && own < 0.02) for (let i = 0; i < 6; i++) skin(c, pos[i].x, pos[i].y, pos[i].r, pos[i + 1].x, pos[i + 1].y, pos[i + 1].r, white);
  if (t < 7.25) { ball(c, X0, Y0, R0, white, '#DCE3F8', 0.1); const q = R0 / 238; [[-96, -70, 34], [84, -118, 22], [122, 60, 40], [-60, 110, 26], [-150, 50, 16]].forEach(([x, y, r]) => dot(c, X0 + x * q, Y0 + y * q, r * q, '#E6EBFA')); return; }
  const order = pos.map((_, i) => i).sort((i, j) => pos[j].m - pos[i].m);
  order.forEach((i) => {
    const p = pos[i], pic = seven[i], k = smooth(at(t, 8.6 + i * 0.045, 8.86 + i * 0.045)), on = t > TURN[i] - 0.06 && t > 9.5, s = on ? t - TURN[i] + 0.1 : t - 8.62 - i * 0.05, z = p.r / 292, gone = i === 6 ? 1 - at(t, 15.94, 16.1) : 1; dot(c, p.x, p.y, p.r, tint(white, pic.ground, k)); if (k <= 0 || s <= 0) return;
    inside(c, () => c.arc(p.x, p.y, p.r, 0, TAU), () => { c.translate(p.x, p.y); c.scale(z, z); pic.inside(c, s, t); }); if (i === 1) ring(c, p.x, p.y, p.r - 2, 5 * k, ink3);
    c.save(); c.beginPath(); c.arc(p.x, p.y, p.r * mix(1.12, 6, clamp((p.r - 120) / 120)), 0, TAU); c.clip(); c.translate(p.x, p.y); c.scale(z * gone, z * gone); pic.over(c, s, t); c.restore();
  });
}
/** From the street up to the sky, in one tilt of the camera. */
export function night(c: C, t: number) {
  const tilt = go(t, 5.45, 6.2) * 940; stars(c, t, '#8E9CD8', 80, 300, 1600, 900); if (tilt < 939) { c.save(); c.translate(0, tilt); town(c, t); c.restore(); }
  file(c, t);
  say(c, 'Financial reports banks require', 100, 118, 84, white, 2.42, 5.45, t, { times: [2.42, 2.9, 3.49, 3.93] }); say(c, 'before a loan', 622, 220, 84, amber3, 4.35, 5.45, t, { times: [4.35, 4.76, 5.0] });
  say3(c, t, 100, rs(kiran.asked.outlay), 'Building and machinery', 2.9, white); say3(c, t, 905, rs(kiran.asked.loan), 'Loan needed', 4.4, amber3, 'ring');
  say(c, 'A bank-ready loan file', 800, 190, 96, white, 5.76, 9.45, t, { align: 'center', times: [5.76, 5.9, 6.5, 6.76] }); say(c, 'one or more of these seven parts', 800, 778, 88, white, 7.42, 9.45, t, { align: 'center', times: [7.42, 7.64, 7.94, 8.18, 8.42, 8.76, 9.18] });
  seven.forEach((p, i) => say(c, p.name, 800, 838, 104, white, WORDS[i][0] - 0.06, i < 6 ? TURN[i + 1] - 0.12 : 15.98, t, { align: 'center', times: WORDS[i].map((x) => x - 0.06) }));
}

/* ——— the morning: every window lit, the bank's door open, and the address ——— */
const M = 806;
export function morning(c: C, t: number) {
  const sun = spring(t, 60.45, 0.9, 5); [[1080, '#F9D786'], [820, '#F8CD6C'], [580, '#F7C255']].forEach(([r, col]) => dot(c, 800, 860, Number(r) * clamp(sun, 0, 1.05), String(col))); ball(c, 800, M + 40 - 120 * sun, 330, amber, '#EDA52E', 0.05); [[70, 92, 50], [296, 58, 30], [1292, 58, 36], [1490, 128, 46], [486, 520, 30], [1290, 512, 34]].forEach(([x, y, r]) => cloud(c, x + (t - 62.6) * 9, y, r, white));
  for (let i = 0; i < 5; i++) ball(c, i * 430 - 70, M + 220, 300 + 50 * rnd(i + 4), ['#8FD6B0', mint2][i % 2], green3, 0.05);
  for (let i = 0; i < 26; i++) { const X = i * 66 - 50, h = 50 + 96 * rnd(i + 20); if (X > 540 && X < 1030) continue; box(c, X, M - h, 62, h, 5, ['#F0A35E', '#F2B877', '#9FB4EC', '#EE8F6E'][i % 4]); }
  box(c, 0, M, 1600, 100, 0, ink); box(c, 0, M, 1600, 16, 0, paper2); for (let i = 0; i < 14; i++) box(c, i * 130 - 40, M + 62, 70, 9, 4, amber);
  const up = (a: number) => clamp(spring(t, a, 1.5, 9), 0, 1.05), z = 0.084;
  c.save(); c.translate(64, M + 6); c.scale(0.5, 0.5 * up(60.62)); factory(c, 0, 0, t, (i) => (i < OWN ? amber : t > 60.95 + (i - OWN) * 0.03 ? mint : null), { night: 0, puff: 0.3 }); c.restore();
  c.save(); c.translate(1348, M + 6); c.scale(0.52, 0.52 * up(60.78)); bank(c, 0, 0, smooth(at(t, 61.3, 62.1)), { night: 0 }); c.restore();
  // the works stands between the two, in the lot that was empty at night
  c.save(); c.translate(800, M + 6); c.scale(z, z * up(60.7)); c.translate(-2440, -2840); house(c, t, { ...WHOLE, z: 0.2 }, true); c.restore();
  [[520, 104], [1062, 120], [548, 76]].forEach(([x, h]) => tree(c, x, M + 10, h));
  const w = at(t, 61.1, 63.1), px = mix(1020, 1128, smooth(w)); person(c, px, M + 20, 112, { body: red, dark: red2, legs: ink, r: [0.24, 0.02], step: w > 0 && w < 1 ? t * 9 : 0 }); folder(c, px + 20, M - 62, 46, 34, green, '#0E5B41'); person(c, 1214, M + 20, 112, { body: indigo3, dark: indigo, legs: ink3, cut: 1, face: '#DDA577', l: [mix(-0.1, -0.26, go(t, 62.6, 63.0)), mix(0.34, 0.02, go(t, 62.6, 63.0))] });
  const vx = -160 + (t - 60.9) * 480; van(c, vx, M + 76, red, red2, 0.8);
  // the words
  say(c, 'Try a free preview', 800, 150, 104, ink, 60.63, 99, t, { align: 'center', times: [60.63, 60.8, 61.0, 61.36] });
  const S = 212, y = 372, a = wide(c, 'artha', S, 500, true), g = wide(c, 'ganit', S, 500, true), m = wide(c, 'com', S, 500, true), gap = 68, x0 = 800 - (a + g + gap + m) / 2, D = { x: x0 + a + g + gap / 2 - 2, y: y - 24, r: 24 };
  const rise = (s: string, x: number, col: string, on: number) => { let X = x; [...s].forEach((l, i) => { const q = wide(c, l, S, 500, true), k = spring(t, on + i * 0.022, 2.1, 10); if (k > 0) inside(c, () => c.rect(X - 30, y - 260, q + 60, 322), () => { word(c, l, X, y + 330 * (1 - k), S, col, { brand: true }); }); X += q; }); };
  rise('artha', x0, ink, 61.8); rise('ganit', x0 + a, red, 62.05); rise('com', D.x + gap / 2 + 2, ink, 62.44);
  const hops: [number, number, number, number][] = [[61.42, -80, 300, 0], [61.83, x0 + a * 0.5, y - 60, 210], [62.07, x0 + a + g * 0.5, y - 60, 170], [62.32, D.x, D.y, 190]]; let i = 0; while (i < 2 && t > hops[i + 1][0]) i++;
  const A = hops[i], B = hops[i + 1], p = at(t, A[0], B[0]), x = mix(A[1], B[1], p), yy = mix(A[2], B[2], p) - 4 * p * (1 - p) * B[3], sq = t > 62.32 ? 0.35 * Math.exp(-(t - 62.32) * 9) * Math.cos((t - 62.32) * 26) : 0; if (t < 61.42) return;
  const q = at(t, 62.32, 63.0); if (q > 0 && q < 1) ring(c, D.x, D.y, 24 + 130 * out(q), 10 * (1 - q), red); c.save(); c.translate(x, yy + D.r * sq); c.scale(1 + sq, 1 - sq); dot(c, 0, 0, D.r, red); c.restore();
}
