import { kiran } from '../kiran';
import { clamp, go, knock, mix, out, path, smooth } from './kit';
import type { V3 } from './engine';

/** The building's plan and the ball's one way through it: where each floor stands, when the ball is where. The times are the voice's own words. */
export const R = 0.6, G = 34, Z = -1.6, BACK = -4.4, FRONT = 0.6;
/** Ceiling and floor of each storey, from the roof down. */
export const Y = { attic: [-0.5, -7], seven: [-7.5, -13.5], clock: [-14, -24.2], ask: [-24.7, -42], hall: [-42.5, -62], book: [-62.5, -72.5], count: [-73, -83], scale: [-83.5, -92.5], files: [-93, -107] } as const;
export const DOOR = { x: 28.6, y: 2.45, r: 1.75 }, SEVEN = [0, 5, 9.2, 14.2, 21.5, 27.8, 34.4, 40], CLOCK = { x: 34.4, y: -19.4, r: 4.2 }, EDGE = -52, H0 = 8, PILLAR = (i: number) => 8.8 + i * 7.2, LIFT = { x: 43.25, a: 57, b: 60.28 };
export const chute = (x: number) => -2 - (29.5 - x) * 1.9 / 26.3;
export const ROWS = [{ y: -26.9, l: 1 }, { y: -29.7, l: 0 }, { y: -32.5, l: 1 }, { y: -35.3, l: 0 }].map((r, i) => ({ ...r, at: (x: number) => r.y - (r.l ? 30 - x : x - 20.4) * 1.2 / 8.4, t: [18.55, 19.12, 19.69, 20.24][i] }));

/* ——— the case along the sliders' way, between two of the engine's own stops ——— */
const S = kiran.stops, END = S.length - 1;
export const stop = (p: number) => { const q0 = clamp(p, 0, END), i = Math.min(END - 1, Math.floor(q0)), q = q0 - i, a = S[i], b = S[i + 1], m = (f: (s: (typeof S)[0]) => number) => mix(f(a), f(b), q); return { loan: m((s) => s.lakhs) * 1e5, fixed: m((s) => s.fixed) * 1e5, tenure: m((s) => s.tenure), low: m((s) => Number(s.low)), cr: m((s) => Number(s.cr)), avg: m((s) => Number(s.avg)), tol: m((s) => Number(s.tol)), lows: [0, 1, 2].map((k) => m((s) => Number(s.lows[k]))), pat: [0, 1, 2].map((k) => m((s) => s.pl.pat[k])), total: [0, 1, 2].map((k) => m((s) => s.bs.total[k])) }; };
export const TOP = { pat: Math.max(...S.flatMap((s) => s.pl.pat)), total: Math.max(...S.flatMap((s) => s.bs.total)), low: Math.max(...S.flatMap((s) => s.lows.map(Number))) };
/** How far along the sliders' way the knobs are; then the ball itself is the slider, in the room of statements. */
export const along = (t: number) => 10 * go(t, 37.5, 38.12) + 6 * go(t, 38.2, 38.8) + 8 * go(t, 38.85, 39.42) + 12 * go(t, 39.46, 40.3);
export const mark = (t: number) => mix(kiran.marks.low, kiran.marks.user, go(t, 41.15, 42.05));
/** The top of each pillar: level with the bank's line when its ratio meets the benchmark, short of it by as much as the ratio is. */
export const PIL = [{ n: 'TOL/TNW', k: 'tol', m: () => kiran.marks.tol, less: true }, { n: 'Average DSCR', k: 'avg', m: () => kiran.marks.avg }, { n: 'Current ratio', k: 'cr', m: () => kiran.marks.cr }, { n: 'Lowest DSCR', k: 'low', m: mark }] as const;
export const share = (i: number, t: number) => { const s = stop(along(t)), p = PIL[i], v = s[p.k]; return 'less' in p ? p.m() / v : v / p.m(t); };
export const top = (i: number, t: number) => { const grown = out(t, 27.35 + i * 0.42, 28.5 + i * 0.5), lift = i === 3 ? H0 * (mark(t) / kiran.marks.low - 1) : 0; return EDGE - H0 * (1 - Math.min(1, share(i, t)) * grown) + lift * Math.min(1, share(i, t)); };

/* ——— the way ——— */
type Leg = { a: number; b: number; p: (t: number) => V3 };
const legs: Leg[] = [], hits: [number, number][] = [];
let T = 0, P: V3 = [3.6, 11.6, Z];
const leg = (t: number, p: (t: number) => V3) => { legs.push({ a: T, b: t, p }); T = t; P = p(t); };
/** A throw: across evenly, up and down by weight alone, and the landing is felt. */
const hop = (t: number, x: number, y: number, z = Z, hit = 0.1) => { const a = T, d = t - a, [x0, y0, z0] = P, h = G * d * d / 8; leg(t, (s) => { const q = (s - a) / d; return [mix(x0, x, q), mix(y0, y, q) + 4 * h * q * (1 - q), mix(z0, z, q)]; }); if (hit) hits.push([t, hit]); };
const fall = (t: number, x: number, y: number, z = Z, hit = 0.16) => { const a = T, d = t - a, [x0, y0, z0] = P; leg(t, (s) => { const q = (s - a) / d; return [mix(x0, x, q), mix(y0, y, q * q * 0.9 + q * 0.1), mix(z0, z, q)]; }); if (hit) hits.push([t, hit]); };
/** A roll by the clock over whatever ground is under it. */
const roll = (keys: number[][], ground: (x: number, t: number) => number, z = Z) => { const at = path([[T, P[0], P[2]], ...keys.map(([t, x, q = z]) => [t, x, q])]); leg(keys[keys.length - 1][0], (t) => { const [x, q] = at(t); return [x, ground(x, t) + R, q]; }); };
const flat = (y: number) => () => y;

export const NAME = { h: 2.3, a: 2.62 }; // how high the letters stand where the ball lands on them
fall(0.71, 3.6, NAME.a + R, -2.1, 0.2); hop(1.16, 12.3, NAME.h * 0.74 + R, -2.1, 0.16); hop(1.66, 19.4, R, Z, 0.14); hop(1.96, 22.6, R, Z, 0.05);
roll([[2.5, 25.9], [3.05, 27.5], [3.5, 27.75], [3.82, 27.3], [4.0, 27.45]], flat(0)); hop(4.35, 28.5, 2.1, -2.95, 0.18); hop(4.78, 28.75, R, -1.5, 0.1); hop(5.0, DOOR.x, R, Z, 0.04); roll([[5.24, DOOR.x]], flat(0));
fall(5.64, DOOR.x, chute(DOOR.x) + R, Z, 0.1); roll([[6.2, 27.2], [7, 21.4], [7.9, 12.4], [8.72, 3.0]], chute); fall(9.56, 1.9, Y.seven[1] + R, Z, 0.18); hop(9.84, 2.9, Y.seven[1] + R, Z, 0.06);
const F7 = Y.seven[1]; export const STEP = (i: number) => 0.55 + 2.0 * S[0].pl.pat[i] / S[0].pl.pat[2];
roll([[10.2, 4.7], [10.62, 7.3], [10.9, 9.5]], flat(F7)); hop(11.16, 10.8, F7 + STEP(0) + R); hop(11.43, 12.0, F7 + STEP(1) + R); hop(11.7, 13.2, F7 + STEP(2) + R); hop(12.06, 15.5, F7 + R);
roll([[12.5, 18.1], [13.0, 21.6], [13.5, 25], [13.95, 28.1], [14.5, 31.2], [15.0, 34.3], [15.4, 36.8], [15.76, 38.2], [15.92, 38.6]], flat(F7)); fall(16.5, CLOCK.x + CLOCK.r, CLOCK.y, -1.1, 0);
{ const a0 = T; leg(17.95, (t) => { const q = (t - a0) / (17.95 - a0), th = (q * 0.93 + 0.011 * Math.sin(q * 15.7) + 0.07 * q * q) * Math.PI * 2.5; return [CLOCK.x + CLOCK.r * Math.cos(th), CLOCK.y - CLOCK.r * Math.sin(th), mix(-1.1, -2.3, smooth(clamp(q * 4)))]; }); }
roll([[18.1, 31], [18.24, 27.6]], flat(Y.clock[1])); fall(18.55, 26.9, ROWS[0].at(26.9) + R);
ROWS.forEach((r, i) => { const end = r.l ? 21.5 : 29; roll([[[18.93, 19.5, 20.06, 20.56][i], end]], (x) => r.at(x)); const n = ROWS[i + 1]; if (n) hop(n.t, n.l ? 29.1 : 21.3, n.at(n.l ? 29.1 : 21.3) + R, Z, 0.08); });
fall(21.08, 30.6, Y.ask[1] + R, Z, 0.16); roll([[21.3, 29.6], [21.6, 22], [22.1, 9], [22.42, 1.9, Z]], flat(Y.ask[1]), -0.75); fall(23.26, 1.9, EDGE + R, Z, 0.2); hop(23.56, 2.5, EDGE + R, Z, 0.07);
roll([[23.95, 4.1], [24.25, 4.72], [24.5, 4.5], [24.8, 4.78], [25.15, 4.6], [25.8, 3.4], [26.6, 2.9], [28.9, 2.9], [29.5, 2.5], [29.86, 2.7]], flat(EDGE)); roll([[30.3, 6.4], [30.85, 13.4], [31.3, 20.1]], flat(EDGE));
fall(31.66, 23.4, top(2, 31.66) + R, Z, 0.18); hop(31.9, 26.1, top(2, 31.9) + R, Z, 0.1); roll([[32.2, 24.6], [32.55, 23.4], [32.8, 23.3]], (_, t) => top(2, t)); hop(33.3, 24.3, top(2, 33) + R, Z, 0.12); roll([[33.45, 24.2]], (_, t) => top(2, t)); hop(33.72, 23.6, top(2, 33) + R, Z, 0.07);
roll([[34.2, 23.1], [34.8, 22.9], [39.1, 23.0], [39.5, 22.9], [39.85, 24.6], [40.35, 29.2], [40.7, 30.4], [42.1, 30.5], [42.3, 30.9]], (x, t) => (x > 26.8 ? top(3, t) : top(2, t))); hop(42.72, 36.2, EDGE + R, Z, 0.1); roll([[42.86, 37.5]], flat(EDGE)); fall(43.92, 37.7, Y.book[1] + R, -0.7, 0.2);
roll([[44.25, 36.6], [44.8, 29], [45.3, 17], [45.7, 11.5], [46.0, 12.4], [46.5, 25], [46.9, 35.4], [47.12, 37.7]], flat(Y.book[1]), -0.7);
/** In the room of statements the ball is the slider: far left the case at first, far right the case made to work. */
export const ride = (t: number) => END * clamp((ball(t)[0] - 10) / 27.6);
fall(47.98, 37.2, Y.count[1] + R, Z, 0.2); hop(48.3, 35.4, Y.count[1] + R, Z, 0.08); roll([[48.7, 30], [49.3, 17], [49.85, 7.2]], flat(Y.count[1])); fall(50.42, 7.2, -88.6 + R, Z, 0.16);
export const BEAM = { x: 16, y: -88.6, l: 10 }, tilt = (t: number) => { const d = (x: number) => clamp((BEAM.x - x) / BEAM.l, -1, 1); return t < 50.42 ? -0.02 : 0.13 * d(ball(t)[0]) * out(t, 50.42, 50.6) + 0.05 * knock(t, 50.42, 4, 6); };
const beam = (x: number, t: number) => BEAM.y - (BEAM.x - x) * Math.tan(0.13 * clamp((BEAM.x - x) / BEAM.l, -1, 1) * out(t, 50.42, 50.6));
roll([[50.7, 9.3], [51.05, 14.6], [51.3, 16.05], [51.5, 15.7], [51.72, 12.8], [51.95, 7.4]], beam); hop(52.15, 4.3, Y.scale[1] + 2.4, Z, 0); fall(52.86, 4.3, Y.files[1] + R, Z, 0.18); hop(53.1, 5.3, Y.files[1] + R, Z, 0.06);
roll([[53.4, 9.4], [53.9, 15.6], [54.4, 18.4], [54.8, 21.5], [55.3, 29], [55.8, 32], [56.2, 35.2], [56.62, 42], [56.86, LIFT.x]], flat(Y.files[1]));
/** The lift: still, then all the way up in one breath. */
export const car = (t: number) => mix(Y.files[1], 0, go(t, LIFT.a, LIFT.b)); leg(60.34, (t) => [LIFT.x, car(t) + R, Z]);
roll([[60.62, 38.5], [60.98, 30.4], [61.2, 28.7], [61.55, 28.5]], flat(0)); export const DOT: V3 = [16.72, 0.62, -2.1]; hop(62.3, DOT[0], DOT[1], DOT[2], 0.14); hop(62.52, DOT[0], DOT[1], DOT[2], 0.05); leg(70, () => DOT);

export const ball = (t: number): V3 => { if (t <= 0) return legs[0].p(0); let a = 0, b = legs.length - 1; while (a < b) { const m = (a + b) >> 1; if (t < legs[m].b) b = m; else a = m + 1; } return legs[a].p(Math.min(t, legs[a].b)); };
/** Where the ball is, smoothed by `w` seconds to each side: what the camera follows. */
export const near = (t: number, w = 0.3): V3 => { const s: V3 = [0, 0, 0]; let n = 0; for (let i = -4; i <= 4; i++) { const k = 1 - Math.abs(i) / 5, p = ball(t + i / 4 * w); s[0] += p[0] * k; s[1] += p[1] * k; s[2] += p[2] * k; n += k; } return [s[0] / n, s[1] / n, s[2] / n]; };
/** How much the last landing still flattens it. */
export const squash = (t: number) => hits.reduce((a, [h, s]) => a + (t >= h && t < h + 0.6 ? s * Math.exp(-13 * (t - h)) * Math.cos(34 * (t - h)) : 0), 0);
