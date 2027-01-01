import { press, Run } from '../../dscr-case';
import { amber, amber2, at, box, brown, butter, butter2, C, clamp, dot, fig, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, inside, mint, mint2, mist, mist2, mix, paper, paper2, paper3, red, red2, red3, rnd, spring, TAU, tint, veil, white, word } from '../kit';
import { ball, block, half, leaf, line, lines, person, poly, tick, tree } from '../parts';
import { look, View } from '../stage';

/**
 * The bridge: a loan as a road over the years that repay it (the DSCR film). Everything in it is measured.
 *   A pier is one year. Each ball is a quarter of a lakh of that year's cash, four to a row, so a row is one lakh.
 *   The line is where the bank asks the road to be: the year's instalments and the cushion above them (1.25 times).
 *   The road lies on the line where the cash holds it up, and what is left over stands above it as a tower. In a year that is
 *   short the road drops to the cash, and the empty sockets between it and the line are the missing money, each of them counted.
 */
export const U = 30, SP = 330, LAND = 96, LEFT = -230, ONE = 25000, [A, B] = [press.typed.tenure, press.plan.tenure], ASK = press.target.minimum;
export type Pal = { sky: string; halo: string; far: string; near: string; water: string; wave: string; land: string; grass: string; deck: string; under: string; mark: string; frame: string; hole: string; ball: string; ball2: string; spare: string; spare2: string; base: string; ask: string };
const day = { deck: ink, under: ink3, mark: mist, frame: ink3, hole: '#0E1533', ball: amber, ball2: amber2, spare: white, spare2: mist2, water: indigo, wave: '#3A58BE', land: green, grass: green3, base: ink3, ask: red };
export const PAL = {
  morning: { ...day, spare: '#FFD584', spare2: amber, sky: mist, halo: '#C6D2F2', far: '#A9BBEA', near: mint2 } as Pal,
  warning: { ...day, sky: amber, halo: '#F9C35A', far: '#E9A32E', near: '#CC8419', water: ink, wave: ink3, land: '#7A4B10', grass: '#93601B', frame: ink2, spare: '#FFF3D2', spare2: butter, ball: butter, ball2: butter2, under: ink2, base: ink3, ask: white } as Pal,
  clear: { ...day, sky: mint, halo: '#98E1B7', far: mint2, near: green3 } as Pal,
  storm: { ...day, sky: ink, halo: '#16204A', far: ink2, near: '#26336B', water: indigo2, wave: indigo, land: '#0B1130', grass: ink3, deck: mist, under: mist2, mark: ink3, frame: '#4A5896', hole: '#0A1029', base: ink3, ask: amber } as Pal,
  page: { ...day, sky: paper, halo: '#F3EAD6', far: paper2, near: paper3, land: indigo2, grass: indigo, water: '#8FA4E4', wave: mist2, base: ink3 } as Pal,
  evening: { ...day, sky: butter, halo: '#FBD98A', far: butter2, near: amber2, water: indigo2, wave: indigo } as Pal,
};

/* ——— the figures, at any place between two of the engine's own runs ——— */
export type Case = { rows: number[][]; low: number; average: number };
const between = (list: Run[], p: number): Case => { const q = clamp(p, 0, list.length - 1), i = Math.min(list.length - 2, Math.floor(q)), k = q - i, a = list[i], b = list[i + 1]; return { low: mix(a.low, b.low, k), average: mix(a.average, b.average, k), rows: b.rows.map((y, j) => [mix(a.rows[j]?.[0] ?? y[0], y[0], k), mix(a.rows[j]?.[1] ?? 0, y[1], k)]) }; };
export const tenure = (months: number) => between(press.tenures, months - A), rateUp = (by: number) => between(press.rates, by * 4), profitOff = (by: number) => between(press.profits, by);
/** How high an amount stands. */
export const high = (n: number) => (n / 1e5) * U;
export const need = (y: number[]) => high(y[1] * ASK);
/** Where the far bank begins: a year further for each year of tenure. */
export const shore = (months: number) => ((months - A) / 12 + 5) * SP + 230;
/** A path through given points, straight between them and rounded at each corner over `w` either side. */
const path = (pts: number[][], w = 50) => { const f = (x: number) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], at(x, pts[i - 1][0], pts[i][0])); return pts[pts.length - 1][1]; }; return (x: number) => { let s = 0; for (let j = -4; j <= 4; j++) s += f(x + (j * w) / 4) * (Math.abs(j) === 4 ? 0.5 : 1); return s / 8; }; };
/** The heights asked for, a road through them: level over each pier. The first and the last year pay a few months only, so the road climbs through the one and comes down through the other in an even ramp, never below what is asked there nor above its cash. */
function through(h: number[], cash: number[], end: number) {
  const on = h.map((y, i) => [i * SP, y]).filter(([x]) => x < end - 90), n = on.length - 1, O = [LEFT + 50, LAND], E = [end - 50, LAND], K = 45, last = K * at(end - n * SP, 90, 230), line = (a: number[], b: number[], x: number) => mix(a[1], b[1], at(x, a[0], b[0])), pts = [O];
  on.forEach(([x, y], i) => { if (i === 0 && n > 0) pts.push([x, Math.max(y, Math.min(cash[0], line(O, [SP - K, on[1][1]], x)))]); else if (i === n && n > 0) pts.push([x, Math.max(y, Math.min(cash[n], line([x - SP + last, on[n - 1][1]], E, x)))]); else pts.push([x - K, y], [x + (i === n - 1 ? last : K), y]); });
  return path([...pts, E]);
}
/** The road's height above the water at any place. */
export function roadOf(k: Case, months: number, sag?: { x: number; d: number; w?: number }) {
  const road = through(k.rows.map((y) => Math.max(LAND * 0.8, Math.min(need(y), high(y[0]) + (y[1] ? 0 : 1e6)))), k.rows.map((y) => high(y[0])), shore(months));
  return (x: number) => road(x) - (sag ? sag.d * Math.exp(-(((x - sag.x) / (sag.w ?? 150)) ** 2)) : 0);
}

/* ——— what the bridge is made of ——— */
/** What is behind everything, in the frame's own measure: it moves less than the bridge does when the camera moves. */
export function backdrop(c: C, v: View, P: Pal, sun = true) {
  const z = v.z ** 0.45, y = 450 - v.y * v.z, px = v.x * v.z; if (sun) for (let i = 3; i >= 0; i--) dot(c, 1130 - px * 0.05, y - 430 * z, (190 + i * 150) * z, i % 2 ? P.sky : P.halo); if (sun) dot(c, 1130 - px * 0.05, y - 430 * z, 130 * z, P.sky === ink ? mist : white);
  for (let i = -4; i < 16; i++) { const r = (170 + rnd(i + 20) * 150) * z; dot(c, i * 250 * z - px * 0.16 + 200, y + r * 0.36, r, P.far); } for (let i = -5; i < 22; i++) { const r = (90 + rnd(i + 60) * 110) * z; dot(c, i * 190 * z - px * 0.34 + 300, y + r * 0.42, r, P.near); }
}
/** The water: rows of half discs, each row going its own way. */
export function water(c: C, v: View, P: Pal, t: number, chop = 1) {
  const l = v.x - 810 / v.z, r = v.x + 810 / v.z, b = v.y + 460 / v.z; c.fillStyle = P.water; c.fillRect(l, 0, r - l, b + 10);
  for (let j = 0; j * 52 < b + 30; j++) { const g = 132, run = (j % 2 ? 1 : -1) * t * (16 + j * 5) * chop, y0 = 16 + j * 52; for (let i = Math.floor((l - run) / g) - 1; i * g + run < r + g; i++) half(c, i * g + run + (j % 2) * 66, y0 + Math.sin(t * 1.6 * chop + i * 0.9 + j) * 5 * chop, 27 * (0.82 + 0.3 * rnd(i * 7 + j)) * (0.85 + 0.15 * chop), P.wave, 0); }
}
/** One year: a frame of two posts, its cash as balls, and the sockets that are still empty. `fall` says how far ball k has come down; `tall`, the cash its frame is as high as, where a scene counts out the balls above the road itself. */
export function pier(c: C, i: number, y: number[], P: Pal, { fall, up = 1, alarm = 0, drop = 620, tall }: { fall?: (k: number) => number; up?: number; alarm?: number; drop?: number; tall?: number } = {}) {
  if (up <= 0) return; const x = i * SP, n = y[0] / ONE, ask = (y[1] * ASK) / ONE, top = Math.max(high(tall ?? y[0]), fall ? 0 : need(y)) * up + 12, lot = Math.ceil(Math.max(n, ask) / 4) * 30 * up + 8, h = Math.max(top, lot);
  box(c, x - 104, -14, 208, 90, 16, tint(P.base, ink, 0.45)); box(c, x - 104, -14, 208, 74, 16, P.base); box(c, x - 76, -h, 152, h, 12, P.frame); box(c, x - 62, -h + 8, 124, h - 8, 6, P.hole);
  const spot = (k: number) => [x - 45 + (k % 4) * 30, -(Math.floor(k / 4) * 30 + 15)], lid = need(y) + 4;
  for (let k = 0; k < Math.ceil(ask) && up > 0.98; k++) if (k >= n - 1) { const [X, Y] = spot(k); dot(c, X, Y, 12.6, alarm > 0 ? tint(P.hole, red3, Math.min(1, alarm) * (0.66 + 0.34 * Math.sin(alarm * 7 - (k % 4) * 0.7))) : tint(P.hole, P.frame, 0.5)); }
  for (let k = 0; k < Math.ceil(n); k++) { const [X, Y] = spot(k), p = fall ? fall(k) : 1, r = 13.2 * Math.sqrt(clamp(n - k)); if (p <= 0 || -Y > h) continue; const on = -Y > lid; ball(c, X, mix(-drop, Y, Math.min(1, p)) - (p > 1 ? Math.sin((p - 1) * Math.PI) * 7 : 0), r, on ? P.spare : P.ball, on ? P.spare2 : P.ball2, 0.16); }
  for (let m = 5; m * 30 < h; m += 5) { box(c, x - 84, -m * 30 - 4, 24, 8, 4, P.under); box(c, x + 60, -m * 30 - 4, 24, 8, 4, P.under); }
}
/** The road on its girder, from x0 to x1. */
export function deck(c: C, road: (x: number) => number, x0: number, x1: number, P: Pal) {
  if (x1 <= x0) return; const pts: number[][] = []; for (let x = x0; x < x1; x += 15) pts.push([x, -road(x)]); pts.push([x1, -road(x1)]);
  line(c, pts.map(([x, y]) => [x, y + 27]), 22, P.under); for (let x = Math.ceil(x0 / 44) * 44; x < x1; x += 44) dot(c, x, -road(x) + 28, 5.5, P.deck); line(c, pts.map(([x, y]) => [x, y + 10]), 22, P.deck); for (let x = Math.ceil(x0 / 66) * 66; x + 30 < x1; x += 66) line(c, [[x, -road(x) + 10], [x + 28, -road(x + 28) + 10]], 5, P.mark);
}
/** The line the bank asks for, in dashes, over the years whose cash does not reach it. */
export function asked(c: C, k: Case, p: number, P: Pal, w = 7) {
  const at0 = through(k.rows.map(need), k.rows.map((y) => high(y[0])), 1e6), short = k.rows.map((y) => need(y) - high(y[0]) > 1); if (p <= 0) return;
  for (let i = 1; i < k.rows.length - 1; i++) if (short[i]) for (let j = 0; j < 7; j++) { const x = (i - 0.5) * SP + j * (SP / 7), e = x + 28; if (e > (i - 0.5 + p) * SP || Math.abs(need(k.rows[i + 1]) - need(k.rows[i])) > 20 && x > i * SP + 84) continue; if (i === 1 && x < SP - 110) continue; line(c, [[x, -at0(x)], [e, -at0(e)]], w, P.ask); }
}
/** The cables from tower to tower, where the towers stand above the road: the cash a year has to spare. */
export function cables(c: C, k: Case, road: (x: number) => number, p: number, P: Pal, t: number, lit = 0) {
  if (p <= 0) return; const tops = k.rows.map((y, i) => [i * SP, high(y[0]) + 18]), ends = [[LEFT - 60, LAND - 4], ...tops, [shore(B) + 60, LAND - 4]];
  for (let i = 1; i < ends.length; i++) { const q = clamp(p * (ends.length - 1) - (i - 1)); if (q <= 0) continue; const [a, b] = [ends[i - 1], ends[i]], edge = i === 1 || i === ends.length - 1, low = edge ? mix(a[1], b[1], 0.5) - 26 : Math.max(road((a[0] + b[0]) / 2) + 22, Math.min(a[1], b[1]) - 74), m = 2 * low - (a[1] + b[1]) / 2, Y = (u: number) => (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m + u * u * b[1], pts: number[][] = [];
    for (let j = 1; j < 8; j++) { const u = j / 8; if (u < q && i > 1 && i < ends.length - 1) { const x = mix(a[0], b[0], u); line(c, [[x, -Y(u)], [x, -road(x)]], 4, P.frame); } }
    for (let u = 0; u <= q + 1e-6; u += 0.05) pts.push([mix(a[0], b[0], u), -Y(u)]); if (pts.length > 1) line(c, pts, 9, P.deck); if (lit) for (let j = 1; j < 8; j++) dot(c, mix(a[0], b[0], j / 8), -Y(j / 8), 8 * lit * (0.85 + 0.15 * Math.sin(t * 3 + i + j)), amber); }
  tops.forEach(([x, y], i) => { const s = spring(p * ends.length, i + 1, 0.9, 5); if (s > 0) { box(c, x - 84 * s, -y - 4, 168 * s, 16, 8, P.deck); ball(c, x, -y - 16, 17 * s, amber, amber2); } });
}
/** The lorry and its load: the red ball is the year's instalments, in the same measure as the cash (its area is the money). */
export const load = (rupees: number) => 13.2 * Math.sqrt(rupees / ONE);
export const TRUCK = { ball: -62 };
export function truck(c: C, road: (x: number) => number, x: number, R: number, t: number, { lamp = 0, shake = 0 } = {}) {
  const a = Math.atan2(road(x + 96) - road(x - 118), 214), y = -(road(x + 96) + road(x - 118)) / 2; c.save(); c.translate(x, y + Math.sin(t * 31) * shake); c.rotate(-a);
  box(c, -158, -66, 316, 22, 8, ink3); poly(c, [[-62 - R * 0.95, -64], [-62 - R * 0.5, -64], [-62 - R * 0.78, -64 - R * 0.42], [-62 - R * 1.04, -64 - R * 0.42]], indigo); poly(c, [[-62 + R * 0.95, -64], [-62 + R * 0.5, -64], [-62 + R * 0.78, -64 - R * 0.42], [-62 + R * 1.04, -64 - R * 0.42]], indigo); ball(c, -62, -62 - R, R, red, red2, 0.09);
  box(c, 62, -180, 96, 122, 24, mist2); box(c, 62, -180, 82, 122, 24, white); box(c, 104, -160, 48, 52, 12, indigo); dot(c, 122, -128, 13, brown); half(c, 122, -131, 14, ink); box(c, 140, -84, 22, 16, 6, lamp > 0 ? amber : mist2); box(c, 70, -76, 84, 18, 6, indigo);
  for (const w of [-122, -64, 102]) { dot(c, w, -25, 26, '#0A0F26'); dot(c, w, -25, 12, mist); for (let i = 0; i < 4; i++) { const g = x / 25 + (i / 4) * TAU; dot(c, w + Math.cos(g) * 18, -25 + Math.sin(g) * 18, 3.2, ink3); } } c.restore();
}
/** Where the load is, in the world: the next scene opens out of it. */
export const loadAt = (road: (x: number) => number, x: number, R: number) => { const a = Math.atan2(road(x + 96) - road(x - 118), 214), y = -(road(x + 96) + road(x - 118)) / 2, [dx, dy] = [-62, -62 - R]; return { x: x + dx * Math.cos(a) + dy * Math.sin(a), y: y - dx * Math.sin(a) + dy * Math.cos(a) }; };

/* ——— the two banks of the river ——— */
/** The near bank and the printing works that wants the loan: rollers turn, paper runs through, sheets pile up. */
export function works(c: C, P: Pal, t: number, sheets = 6, dx = 0) { bank(c, P); plant(c, t, sheets, dx); trees(c, P, dx); }
/** The near bank: the land and its grass. */
function bank(c: C, P: Pal) { box(c, -3000, -LAND, 3000 + LEFT, 700, 40, P.land); box(c, -3000, -LAND, 3000 + LEFT, 34, 17, P.grass); }
const trees = (c: C, P: Pal, dx: number) => { const y = -LAND + 6; tree(c, -350 + dx, y, 210, P.near === mint2 ? green3 : P.grass, green2); tree(c, -1050 + dx, y, 260, P.grass, green2); };
function plant(c: C, t: number, sheets: number, dx: number) {
  const x = -960 + dx, y = -LAND + 6;
  for (let i = 0; i < 4; i++) poly(c, [[x + i * 130, y - 300], [x + i * 130 + 130, y - 300], [x + i * 130 + 130, y - 384]], i % 2 ? indigo3 : indigo2); block(c, x, y - 306, 520, 306, 10, indigo, indigo2, 14); box(c, x + 62, y - 262, 396, 204, 102, ink);
  inside(c, () => c.roundRect(x + 62, y - 262, 396, 204, 102), () => { box(c, x + 62, y - 92, 396, 40, 0, ink3); const a = t * 3, roll = (X: number, Y: number, r: number, k: number, col: string, dk: string) => { ball(c, X, Y, r, col, dk, 0.14); for (let i = 0; i < 5; i++) dot(c, X + Math.cos(a * k + (i / 5) * TAU) * r * 0.62, Y + Math.sin(a * k + (i / 5) * TAU) * r * 0.62, r * 0.11, dk); dot(c, X, Y, r * 0.2, ink); };
    line(c, [[x + 130, y - 218], [x + 232, y - 166], [x + 340, y - 166], [x + 420, y - 112]], 8, white); roll(x + 128, y - 168, 50, 1, mist, mist2); roll(x + 236, y - 206, 36, -1.4, amber, amber2); roll(x + 236, y - 130, 36, 1.4, mint, mint2); roll(x + 322, y - 200, 28, -1.8, '#EC6455', red2); roll(x + 322, y - 138, 28, 1.8, mist, mist2); for (let i = 0; i < sheets; i++) box(c, x + 378, y - 96 - i * 8, 62, 5, 2, i % 2 ? white : mist); });
  box(c, x + 470, y - 120, 2, 120, 0, indigo2);
}
/** The far bank, with the bank itself: a round hall of pillars, and the barrier that lifts when the figures pass. */
export function farSide(c: C, x: number, P: Pal, lift = 0, door = 0) {
  box(c, x, -LAND, 3000, 700, 40, P.land); box(c, x, -LAND, 3000, 34, 17, P.grass); const X = x + 1130, y = -LAND + 6; tree(c, x + 790, y, 190, P.grass, green2); tree(c, X + 380, y, 240, P.grass, green2);
  hall(c, X, y, door); barrier(c, x + 600, y, lift);
}
/** The bank: a round hall of pillars. With its name over the door when the story needs it told. */
export function hall(c: C, X: number, y: number, door = 0, name = '') {
  box(c, X - 290, y - 34, 580, 34, 8, mist2); box(c, X - 262, y - 62, 524, 32, 8, white); box(c, X - 226, y - 250, 452, 192, 0, indigo2); inside(c, () => c.rect(X - 60, y - 214, 120, 156), () => { dot(c, X, y - 60, 150, amber); box(c, X - 60 - 62 * door, y - 214, 60, 160, 0, ink); box(c, X + 62 * door, y - 214, 60, 160, 0, ink2); });
  for (const i of [-3, -2, 2, 3]) { const u = X + i * 66 + (i < 0 ? -8 : 8); box(c, u - 19, y - 236, 38, 178, 8, mist2); box(c, u - 19, y - 236, 27, 178, 8, white); } block(c, X - 262, y - 282, 524, 46, 10, white, mist2, 10); half(c, X, y - 280, 216, mist2); half(c, X - 10, y - 284, 200, white); if (name) { block(c, X - 262, y - 306, 524, 78, 10, white, mist2, 10); word(c, name, X, y - 245, 66, ink2, { align: 'center', weight: 700 }); } const Y = y - (name ? 384 : 348); dot(c, X, Y, 40, amber); dot(c, X, Y, 24, amber2);
}
/** The far bank when it is only where the loan ends: trees, and a board that says so. */
export function landing(c: C, x: number, P: Pal, says: string) {
  box(c, x, -LAND, 3000, 700, 40, P.land); box(c, x, -LAND, 3000, 34, 17, P.grass); const y = -LAND + 6, X = x + 470; tree(c, x + 760, y, 230, P.grass, green2); tree(c, x + 1000, y, 190, P.grass, green2);
  if (says) for (const q of [-120, 120]) box(c, X + q - 8, y - 150, 16, 150, 6, ink3); if (says) block(c, X - 196, y - 232, 392, 112, 20, white, mist2, 10); word(c, says, X, y - 156, 62, green, { align: 'center', weight: 700 });
}
/** The bank before the bridge: the works that wants the loan, then the bank, then the barrier across the way on to the road. */
export const GATEWAY = { hall: -1165, officer: -872, wait: -660, bar: -296 };
export function nearGate(c: C, P: Pal, t: number, lift: number, door: number) {
  bank(c, P); trees(c, P, -1010); const y = -LAND + 6; hall(c, GATEWAY.hall, y, door, 'Bank'); c.save(); c.translate(GATEWAY.bar, y); c.scale(0.72, 0.72); barrier(c, -74, 0, lift); c.restore();
}
/** The barrier at the bank's end: a striped arm on a post. */
export function barrier(c: C, x: number, y: number, lift: number) {
  c.save(); c.translate(x + 74, y - 128); c.rotate(lift * 1.32); box(c, -322, -15, 356, 30, 15, white); for (let i = 0; i < 5; i++) poly(c, [[-300 + i * 64, 15], [-272 + i * 64, 15], [-254 + i * 64, -15], [-282 + i * 64, -15]], ink); dot(c, 34, 0, 26, ink3); c.restore(); block(c, x + 46, y - 150, 56, 150, 10, ink3, ink2, 10); dot(c, x + 74, y - 128, 15, amber);
}

/* ——— the yard: how the piers are filled ——— */
/** The gantry over the river, and the hopper that runs along it and pours a year's cash into its pier. */
export function gantry(c: C, x1: number, hopper: number, pour: number, p = 1) {
  const y = -650, x0 = -300, e = mix(x0, x1, p); for (const x of [x0, x1]) { if (x > e) continue; box(c, x - 16, y, 32, 560, 6, indigo2); for (let i = 0; i < 5; i++) line(c, [[x - 40, y + 60 + i * 100], [x + 40, y + 130 + i * 100]], 9, indigo3); box(c, x - 52, -LAND - 14, 104, 20, 6, ink3); box(c, x - 50, y + 40, 16, 520, 6, indigo); box(c, x + 34, y + 40, 16, 520, 6, indigo); }
  box(c, x0 - 70, y - 30, e - x0 + 140, 16, 6, indigo); box(c, x0 - 70, y + 26, e - x0 + 140, 20, 6, indigo2); for (let x = x0 - 50; x < e + 30; x += 56) line(c, [[x, y + 24], [x + 28, y - 18], [x + 56, y + 24]], 7, indigo3);
  const q = pour * 0.5; block(c, hopper - 74, y + 40, 148, 24, 10, ink, '#0A0F26', 7); for (const s of [-50, 50]) dot(c, hopper + s, y + 38, 13, amber); line(c, [[hopper - 46, y + 60], [hopper - 46, y + 92]], 6, ink); line(c, [[hopper + 46, y + 60], [hopper + 46, y + 92]], 6, ink);
  poly(c, [[hopper - 84, y + 90], [hopper + 84, y + 90], [hopper + 34, y + 168], [hopper - 34, y + 168]], amber2); poly(c, [[hopper - 84, y + 90], [hopper + 62, y + 90], [hopper + 20, y + 168], [hopper - 34, y + 168]], amber); c.save(); c.translate(hopper - 34, y + 168); c.rotate(q); box(c, 0, 0, 34, 9, 3, ink); c.restore(); c.save(); c.translate(hopper + 34, y + 168); c.rotate(-q); box(c, -34, 0, 34, 9, 3, ink); c.restore();
}
/** A boat on the water. */
export const boat = (c: C, x: number, y: number, s: number, t: number, col: string, dark: string, sail: string) => { c.save(); c.translate(x, y + Math.sin(t * 1.4 + x) * 5); c.rotate(Math.sin(t * 1.1 + x) * 0.03); c.scale(s, s); half(c, 0, -18, 62, dark, 2); c.save(); c.beginPath(); c.rect(-62, -20, 92, 70); c.clip(); half(c, 0, -18, 62, col, 2); c.restore(); box(c, -4, -150, 8, 134, 3, ink); poly(c, [[10, -146], [10, -34], [84, -34]], sail); poly(c, [[-10, -126], [-10, -34], [-58, -34]], white); c.restore(); };
/** The measuring staff beside a pier: the instalments in red, the bank's cushion in white, a mark for each lakh. */
export function staff(c: C, x: number, due: number, p: number, cushion: number) {
  const a = high(due), b = high(due * ASK); if (p <= 0) return; box(c, x - 25, -b - 26, 50, b + 26, 10, ink); box(c, x - 17, -a * p, 34, a * p, 4, red); if (cushion > 0) box(c, x - 17, -mix(a, b, cushion), 34, mix(a, b, cushion) - a, 4, white); for (let i = 1; i * U < b; i++) box(c, x - 17, -i * U - 2, i % 5 ? 14 : 34, 4, 0, ink);
}
/** A tick on a disc, for a year that holds. */
export const pass = (c: C, x: number, y: number, r: number, s: number) => { if (s <= 0) return; dot(c, x, y, r * s, green); dot(c, x, y, r * 0.84 * s, green3); tick(c, x, y, r * 0.95 * s, r * 0.2, white, at(s, 0.5, 1)); };

/* ——— the whole of it ——— */
export type World = { sun?: boolean; line?: number; v: View; P: Pal; k: Case; months: number; t: number; fall?: (i: number) => ((k: number) => number) | undefined; up?: (i: number) => number; roadTo?: number; cable?: number; lit?: number; sag?: { x: number; d: number; w?: number }; alarm?: (i: number) => number; held?: (i: number) => { cash: number; tall: number } | undefined; lift?: number; door?: number; chop?: number; /** What the far bank’s board says (empty: no board): the bank itself is then not there. */ far?: string; /** The bank and its barrier stand before the bridge. */ gate?: boolean; behind?: () => void; within?: () => void; on?: (road: (x: number) => number) => void; before?: () => void };
export function world(c: C, { sun = true, line: asks = 1, v, P, k, months, t, fall, up, roadTo, cable = 0, lit = 0, sag, alarm, held, lift = 0, door = 0, chop = 1, far, gate, behind, within, on, before }: World) {
  const end = shore(months), road = roadOf(k, months, sag); backdrop(c, v, P, sun);
  look(c, v, () => {
    behind?.(); water(c, v, P, t, chop); k.rows.forEach((y, i) => { const h = held?.(i); if (i * SP < end - 90) pier(c, i, h ? [h.cash, y[1]] : y, P, { fall: fall?.(i), up: up?.(i) ?? 1, alarm: alarm?.(i) ?? 0, tall: h?.tall }); });
    if (gate) nearGate(c, P, t, lift, door); else works(c, P, t); if (far !== undefined) landing(c, end, P, far); else farSide(c, end, P, lift, door); within?.(); if (cable) cables(c, k, road, cable, P, t, lit);
    deck(c, road, LEFT - 20, Math.min(end + 20, roadTo ?? 1e9), P); asked(c, k, asks, P); on?.(road); before?.();
  });
}
/** A year's DSCR on a plate, on a mast above its tower; `mast` is how far down the mast goes, whatever the plate's size. It comes at a size that can be read, never from a speck. */
export function tag(c: C, x: number, y: number, s: string, k: number, ok = true, mast = 34) { if (k <= 0) return; c.save(); c.translate(x, y); line(c, [[0, mast * (1 - Math.min(1, k))], [0, mast]], 5, ink); const z = k < 1 ? mix(0.7, 1, k) : k; c.scale(z, z); veil(c, clamp(k * 3), (c) => { block(c, -72, -72, 144, 82, 22, ok ? green3 : red, ok ? green : red2, 9); fig(c, s, 0, -18, 56, white, { align: 'center', weight: 700, run: false }); }); c.restore(); }
/** One of the tool's questions on a board let down from the top of the frame: what it asks, and the answer as it is typed. */
export function board(c: C, x: number, y: number, w: number, ask: string, said: string[], typed: number, t: number, on: number, off: number, step: number) {
  if (t < on || t > off + 1.5) return { x: 0, y: 0 }; const d = spring(t, on, 0.95, 5), up = at(t, off, off + 0.45), Y = mix(-340, y, d) - 520 * up ** 2, a = Math.sin((t - on) * 4.2) * 0.02 * Math.exp(-(t - on) * 1.5), h = 236; c.save(); c.translate(x + w / 2, -60); c.rotate(a); c.translate(-x - w / 2, 60);
  for (const q of [x + 90, x + w - 90]) { box(c, q - 4, -700, 8, 700 + Y + 16, 0, ink); dot(c, q, Y + 20, 13, ink); } block(c, x, Y, w, h, 30, white, mist2, 12); box(c, x, Y, w, 82, 30, indigo); box(c, x, Y + 40, w, 42, 0, indigo); word(c, ask, x + 40, Y + 57, 48, white); for (let i = 0; i < 3; i++) { const q = x + w - 52 - (2 - i) * 40; dot(c, q, Y + 41, 14, i < step ? mint : indigo2); if (i < step) tick(c, q, Y + 41, 13, 4, green, 1); else if (i === step) dot(c, q, Y + 41, 7, white); }
  let X = x + 40, left = typed, cur = X; const S = 104; for (const q of said) { const n = Math.min(q.length, Math.max(0, Math.floor(left))); left -= q.length; if (n > 0) { cur = X + fig(c, q.slice(0, n), X, Y + 184, S, ink, { run: false }) + 14; } X += fig(c, q, X, -9000, S, ink, { run: false }) + 84; } c.restore(); return { x: cur, y: Y + 148 };
}
/** The bank's officer at the gate with a clipboard, and the two lamps the gate waits for. */
export function officer(c: C, x: number, y: number, h: number, t: number) { person(c, x, y, h, { body: indigo, dark: indigo2, hair: ink, l: [-0.2, -0.02 + 0.02 * Math.sin(t * 3)], r: [0.06, 0.05] }); c.save(); c.translate(x - h * 0.2, y - h * 0.62); c.rotate(-0.12); box(c, -h * 0.13, -h * 0.17, h * 0.26, h * 0.34, 5, amber2); leaf(c, -h * 0.11, -h * 0.13, h * 0.22, h * 0.28, white); lines(c, -h * 0.085, -h * 0.07, h * 0.16, 4, h * 0.05, h * 0.018, mist2); box(c, -h * 0.05, -h * 0.19, h * 0.1, h * 0.05, 3, ink); c.restore(); }
/** Two birds' worth of half discs, flapping. */
export const bird = (c: C, x: number, y: number, r: number, t: number, col: string) => { const a = Math.sin(t * 9) * 0.5; for (const s of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(s * a); half(c, s * r * 0.9, 0, r, col); c.restore(); } };
