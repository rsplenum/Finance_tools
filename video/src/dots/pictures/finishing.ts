import { kiran } from '../../kiran';
import { amber, amber2, amber3, at, box, butter, butter2, C, clamp, dot, fig, go, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, inside, mint, mint2, mist, mist2, mix, red, red2, red3, ring, rnd, rs, say, show, smooth, spring, TAU, tint, white, wide, word } from '../kit';
import { ball, bar, belt, block, cloud, coins, collar, folder, gear, half, lamp, line, mesh, person, poly, rivets, tick, tree } from '../parts';
import { frame, pics } from '../stage';
import { breath, stop } from './engine';

/** Rooms six to nine of the works: the statements, the formulas, the three files and the door. */
const { stops, marks } = kiran, END = stops.length - 1, last = stops[END];

/* ——— room 6: every statement and the three cases, off one shaft ——— */
const PAGES = [{ n: 'Profit and loss', s: 'Net profit', col: red, dark: red2, v: (x: (typeof stops)[0], y: number) => x.pl.pat[y] }, { n: 'Balance sheet', s: 'Total assets', col: indigo3, dark: indigo, v: (x: (typeof stops)[0], y: number) => x.bs.total[y] }, { n: 'Cash flow', s: 'Cash at year end', col: green3, dark: green, v: (x: (typeof stops)[0], y: number) => x.cf.end[y] }], TOP = PAGES.map((p) => Math.max(...stops.flatMap((s) => [0, 1, 2].map((y) => p.v(s, y)))));
/** The weather of a case: a clear year, rain, a storm. */
export function weather(c: C, k: number, t: number) {
  if (k === 0) { dot(c, 0, 0, 100, '#6F8BEA'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.5; dot(c, 8 + Math.cos(a) * 62, -14 + Math.sin(a) * 62, 6.5, amber3); } ball(c, 8, -14, 44, amber, amber2, 0.1); half(c, -40, 104, 74, mint2); half(c, 52, 108, 66, green3); cloud(c, -36 + 10 * Math.sin(t * 0.8), 40, 38, white); }
  if (k === 1) { dot(c, 0, 0, 100, indigo2); cloud(c, 24, -12, 62, mist2); cloud(c, -22, 8, 64, white); for (let i = 0; i < 9; i++) { const p = (t * 1.1 + rnd(i) * 3) % 1, x = -62 + i * 15; line(c, [[x - p * 8, 24 + p * 66], [x - p * 8 - 4, 36 + p * 66]], 5, '#8FA6F5'); } }
  if (k === 2) { dot(c, 0, 0, 100, '#0E1434'); cloud(c, 26, -14, 64, ink3); cloud(c, -20, 8, 66, '#59669E'); const f = (t * 0.9) % 1; if (f < 0.22 || (f > 0.34 && f < 0.5)) poly(c, [[6, 6], [-22, 48], [-2, 48], [-14, 88], [28, 34], [8, 34], [22, 6]], amber); for (let i = 0; i < 9; i++) { const p = (t * 1.9 + rnd(i) * 3) % 1, x = -58 + i * 17; line(c, [[x - p * 26, 24 + p * 64], [x - p * 26 - 9, 40 + p * 64]], 5, '#7E90D6'); } }
}
export function statements(c: C, t: number) {
  const g = t * 1.3 + breath(t) * 0.35, s = stop(breath(t)), now = stop(breath(frame.at)), hit = go(t, 47.3, 47.4) - go(t, 47.42, 47.7);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) dot(c, 60 + i * 190 + (j % 2) * 95, 40 + j * 205, 74, '#2740A0');
  // the shaft: one turn drives every page
  bar(c, [[-40, 92], [1640, 92]], 26, mist, mist2, 1); [150, 404, 752, 1100].forEach((x) => collar(c, x + 24, 92, 30, false, white, mist2));
  gear(c, 1180, 92, 84, 12, g, amber, { dark: amber2, hub: ink, holes: 5 }); gear(c, 1180 + 132, 92 + 44, 58, 8, mesh(1180, 92, 12, g, 1312, 136, 8), red, { dark: red2, hub: ink, holes: 5 }); gear(c, 50, 92, 74, 11, -g, mint, { dark: mint2, hub: ink, holes: 5 });
  PAGES.forEach((p, i) => {
    const x = 60 + i * 352, a = 42.95 + i * 0.16, drop = spring(t, a, 1.4, 6.5), sway = Math.sin(t * 2 + i) * 0.006 + 0.03 * Math.exp(-Math.max(0, t - a) * 3) * Math.sin((t - a) * 14); if (drop <= 0) return;
    c.save(); c.translate(x + 164, 92); c.rotate(sway); const Y = mix(-760, 66, drop); [-96, 96].forEach((q) => { box(c, q - 5, 0, 10, Y + 20, 2, mist2); }); ball(c, 0, 0, 46, p.col, p.dark, 0.14); for (let k = 0; k < 6; k++) { const q = g + (k / 6) * TAU; dot(c, Math.cos(q) * 30, Math.sin(q) * 30, 5, white); } dot(c, 0, 0, 11, ink);
    box(c, -156, Y + 10, 328, 566, 18, '#1B2F84'); box(c, -164, Y, 328, 566, 18, white); box(c, -164, Y, 328, 84, 18, p.col); box(c, -164, Y + 44, 328, 40, 0, p.col); [-96, 96].forEach((q) => { box(c, q - 18, Y - 16, 36, 30, 6, ink); }); word(c, p.n, 0, Y + 62, 43, white, { align: 'center' });
    say(c, p.s, -140, Y + 142, 40, ink, a + 0.25, 99, t, { weight: 500 }); const v3 = now.m((z) => p.v(z, 2)) / 1e5; if (t > a + 0.3) { const w = fig(c, `₹${v3.toFixed(1)}`, -142, Y + 210, 62, p.col); word(c, 'lakh', -142 + w + 11, Y + 212, 40, ink, { weight: 500 }); }
    for (let k = 0; k < 4; k++) box(c, -140, Y + 262 + k * 62, 280, 3, 1, '#E3E8F6');
    for (let y = 0; y < 3; y++) { const v = s.m((z) => p.v(z, y)) / TOP[i], h = 226 * v * clamp(spring(t, a + 0.3 + y * 0.09, 1.7, 8), 0, 1.1), X = -128 + y * 92; block(c, X, Y + 490 - h, 72, h, Math.min(12, h / 2), p.col, p.dark, 8); dot(c, X + 36, Y + 524, 23, ink); word(c, String(y + 1), X + 36, Y + 537, 36, white, { align: 'center' }); }
    c.restore();
  });
  // three cases, three skies
  ['Base', 'Adverse', 'Severe'].forEach((l, k) => { const y = 274 + k * 192, a = [44.42, 45.1, 45.36][k], z = spring(t, a, 1.9, 9); if (z <= 0) return; c.save(); c.translate(1212, y); c.scale(z * 0.8, z * 0.8); dot(c, 7, 9, 118, '#1B2F84'); ball(c, 0, 0, 116, white, mist2, 0.06); inside(c, () => c.arc(0, 0, 98, 0, TAU), () => weather(c, k, t)); for (let i = 0; i < 8; i++) dot(c, Math.cos((i / 8) * TAU + 0.4) * 107, Math.sin((i / 8) * TAU + 0.4) * 107, 4, ink3); c.restore(); say(c, `DSCR, ${l.toLowerCase()}`, 1326, y - 26, 40, mist, a + 0.05, 99, t, { weight: 500 }); if (t > a + 0.05) fig(c, (now.lows[k] * clamp(spring(frame.at, a, 1.3, 7))).toFixed(2), 1322, y + 60, 96, now.lows[k] >= marks.user ? mint : '#FF9A8E'); });
  // the two sliders that move here, and everything above moves with them
  const w = go(t, 43.3, 43.9), lo = stops[END], up = stops[0]; box(c, 60, 776, 1480 * w, 88, 44, indigo2); if (w > 0.9) [{ n: 'Fixed costs', x: 104, a: 352, w: 220, v: (s.m((z) => z.fixed) - lo.fixed) / (up.fixed - lo.fixed), s: `₹${now.m((z) => z.fixed).toFixed(1)} lakh`, col: red, dark: red2 }, { n: 'Tenure', x: 870, a: 1030, w: 230, v: (s.m((z) => z.tenure) - up.tenure) / (lo.tenure - up.tenure), s: `${Math.round(now.m((z) => z.tenure))} months`, col: green3, dark: green }].forEach((q) => { say(c, q.n, q.x, 835, 42, white, 43.9, 99, t); const kx = q.a + 24 + (q.w - 48) * q.v; box(c, q.a, 812, q.w, 16, 8, ink2); box(c, q.a, 812, kx - q.a, 16, 8, amber); ball(c, kx, 820, 32 * (1 + 0.2 * hit), q.col, q.dark); dot(c, kx, 820, 10, white); show(c, q.s, q.a + q.w + 28, 835, 42, amber, 43.9, 99, t, { align: 'left' }); });
}

/* ——— room 7: 387 live formulas, and a balance that stands level ——— */
const N = kiran.formulas, COLS = 43, CW = 33.4, CH = 37;
export function formulas(c: C, t: number) {
  const up = smooth(at(t, 50.08, 50.7)), g = -up * 14;
  // behind the shutter: the balance
  for (let r = 7; r > 0; r--) ring(c, 800, 470, r * 130, 34, r % 2 ? '#0F6648' : green);
  if (t > 50) {
    const tilt = 0.16 * Math.exp(-Math.max(0, t - 50.45) * 4.2) * Math.cos((t - 50.45) * 11) * at(t, 50.3, 50.5), L = 430, B = [800, 372], ends = [-1, 1].map((s) => [B[0] + Math.cos(tilt) * L * s, B[1] + Math.sin(tilt) * L * s]);
    block(c, 560, 826, 480, 74, 18, amber, amber2, 12); block(c, 640, 780, 320, 54, 14, amber3, amber, 9); bar(c, [[800, 790], [800, 372]], 40, amber, amber2, 1); [470, 620].forEach((y) => collar(c, 800, y, 40, true, amber3, amber2)); gear(c, 800, 700, 78, 12, t * 0.9, red, { dark: red2, hub: amber, holes: 5 });
    c.save(); c.translate(B[0], B[1]); c.rotate(tilt); bar(c, [[-L, 0], [L, 0]], 26, amber3, amber2, 1); for (let i = -5; i <= 5; i++) if (i) dot(c, i * 72, 0, 7, red); c.restore(); ball(c, B[0], B[1], 56, red, red2); dot(c, B[0], B[1], 34, white); line(c, [[B[0], B[1] + 18], [B[0] + Math.sin(tilt * 3) * 24, B[1] - 24]], 8, ink);
    ends.forEach(([x, y], i) => { const Y = y + 232, v = last.bs.total[0]; ball(c, x, y, 20, amber3, amber2); line(c, [[x - 150, Y], [x, y + 12], [x + 150, Y]], 5, amber3); coins(c, x - 78, Y + 2, 5, 84, amber, amber2, 17); coins(c, x + 78, Y + 2, 4, 84, amber, amber2, 17); coins(c, x, Y + 6, 7, 90, amber, amber2, 17); c.fillStyle = amber2; c.beginPath(); c.ellipse(x, Y, 176, 64, 0, 0, Math.PI); c.fill(); c.fillStyle = amber3; c.beginPath(); c.ellipse(x, Y - 6, 176, 62, 0, 0, Math.PI); c.fill(); word(c, rs(v), x, Y + 128, 62, white, { align: 'center' }); word(c, i ? 'Liabilities' : 'Assets', x, Y + 182, 46, mint, { align: 'center', weight: 500 }); });
    say(c, 'Variance: zero', 800, 262, 124, white, 51.0, 99, t, { align: 'center', times: [51.04, 51.32] });
  }
  // the shutter: a wall of 387 cells that light as the count runs, and rolls up
  const S = 74, D = 812 * (1 - up) + S, COUNT = [46.2, 48.95], run = smooth(at(t, COUNT[0], COUNT[1])), lit = run * N; if (up < 1) inside(c, () => c.rect(0, 0, 1600, D), () => {
    const oy = D - 812 - S; box(c, 0, oy - 900, 1600, 900 + S + 812, 0, green2); for (let i = 0; i < 12; i++) box(c, 0, oy + S + i * 74, 1600, 4, 0, '#0B5239'); box(c, 0, D - 26, 1600, 26, 0, amber2); box(c, 0, D - 26, 1600, 15, 0, amber);
    box(c, 64, oy + 102, 1472, CH * 9 + 24, 16, '#063523'); for (let i = 0; i < N; i++) { const col = i % COLS, row = Math.floor(i / COLS), turn = (i * 97) % N, on = turn < lit, wave = clamp((lit - turn) / 26), x = 82 + col * CW, y = oy + 114 + row * CH; box(c, x + 2, y + 2, CW - 5, CH - 6, 5, on ? (i % 9 === 0 ? amber : i % 4 === 1 ? white : mint) : (i * 53 + Math.floor(t * 7 + rnd(i) * 9)) % 11 < 2 ? (i % 3 ? mint : amber) : '#17704F'); if (on && wave < 1.0 && wave > 0) { const k = 1.5 - 0.5 * wave; box(c, x + CW / 2 - (CW / 2 - 2) * k, y + CH / 2 - (CH / 2 - 3) * k, (CW - 4) * k, (CH - 6) * k, 7, white); } }
    const n = Math.round(N * smooth(at(frame.at, COUNT[0], COUNT[1]))); fig(c, String(n), 80, oy + 786, 330, white); say(c, 'live formulas', 720, oy + 660, 104, white, 48.58, 99, t, { times: [48.58, 48.96] }); say(c, 'in Excel', 720, oy + 776, 104, mint, 49.3, 99, t, { times: [49.3, 49.66] });
  });
  const R = 46 + 20 * up; box(c, -20, 20, 1640, 34 + R * 0.9, 20, amber2); box(c, -20, 16, 1640, 26 + R * 0.72, 20, amber); for (let i = 0; i < 24; i++) dot(c, 34 + i * 68, 42 + (((g * 6) % 1 + 1) % 1) * 4, 6, amber2);
}

/* ——— room 8: three machines, three files ——— */
const BAYS = [{ x: 286, col: red, dark: red2, n: 'PDF', s: 'Print-ready', a: 52.1, b: 52.62 }, { x: 800, col: green3, dark: green, n: 'Excel', s: 'Formula-checked', a: 53.32, b: 54.1 }, { x: 1314, col: indigo, dark: indigo2, n: 'Word', s: 'For your letterhead', a: 54.98, b: 55.14 }];
function cells(c: C, x: number, y: number, w: number, t: number) {
  const S = kiran.sheet as Record<string, { v: string | number; f?: string }>, rows = [16, 17, 18, 19, 20, 21, 22, 26, 32], h = 44.5; box(c, x, y, w, 520, 8, white); box(c, x, y, w, 50, 8, '#DDF3E6'); word(c, S.B32.f!, x + 14, y + 34, 23, green, { weight: 600 });
  rows.forEach((r, i) => { const Y = y + 50 + i * h, a = S[`A${r}`]?.v, b = S[`B${r}`]?.v, bold = b === undefined || r === 22 || r === 26, ok = go(t, 53.5 + i * 0.07, 53.66 + i * 0.07); if (r === 32) box(c, x, Y, w, h, 0, mint); else if (ok > 0 && ok < 1) box(c, x, Y, w, h, 0, '#DDF3E6'); box(c, x, Y + h - 1, w, 1.5, 0, '#D5DDD9'); inside(c, () => c.rect(x, Y, w - 124, h), () => { const n = String(a).replace(/ \(.*/, ''), f = Math.min(21, (21 * (w - 150)) / wide(c, n, 21, bold ? 600 : 500)); word(c, n, x + 14, Y + 32, f, ink, { weight: bold ? 600 : 500 }); }); if (b !== undefined) word(c, r === 32 ? '0' : typeof b === 'number' ? Math.round(b).toLocaleString('en-IN') : String(b), x + w - 14, Y + 32, 21, r === 32 ? green : ink, { align: 'right', weight: bold ? 700 : 500 }); });
}
/** The parts of each real page that are shown, cut between its lines: [from, to, where on the paper], on a page 900 wide. */
const BANDS = [[[54, 484, 0]], [[76, 112, 112], [144, 220, 150], [272, 464, 226]]];
export function files(c: C, t: number) {
  const pdf = pics['pdf-glance'], doc = pics['word-glance'];
  for (let i = 0; i < 6; i++) box(c, i * 280 - 30, 0, 140, 900, 0, '#C6D2F4');
  bar(c, [[-40, 46], [1640, 46]], 30, ink3, ink2, 1); belt(c, -40, 1640, 806, 52, t * 150, ink3, ink, 0, 0); box(c, 0, 858, 1600, 42, 0, mist2);
  for (let i = 0; i < 9; i++) { const x = (i * 220 + t * 150) % 1980 - 190, col = [green, amber, indigo3, butter2, red, white, mint2, amber, green3][i]; folder(c, x, 752, 100, 54, col, tint(col, ink, 0.22)); }
  BAYS.forEach((d, i) => {
    const s = spring(t, d.a - 0.12, 2.2, 9), feed = spring(t, d.a + 0.1, 1.15, 6.5), g = t * 1.6 + feed * 2, w = 372, x = d.x - w / 2, y = 250, h = 412, shake = Math.sin(t * 60) * 2.4 * (go(t, d.a - 0.05, d.a) - go(t, d.a + 0.5, d.a + 0.7)), done = go(t, d.a + 0.6, d.a + 0.7), im = i ? doc : pdf;
    gear(c, d.x - 168, 84, 54, 9, g, amber, { dark: amber2, hub: ink, holes: 4 }); gear(c, d.x - 78, 62, 42, 7, mesh(d.x - 168, 84, 9, g, d.x - 78, 62, 7), white, { dark: mist2, hub: ink, holes: 4 });
    // the file comes down out of the machine
    inside(c, () => c.rect(x - 40, y - 20, w + 80, h + 62), () => {
      const Y = y - 20 - (h + 30) * (1 - Math.min(1.02, feed)); if (feed <= 0) return; box(c, x + 9, Y + 11, w, h, 10, '#9DB0E6'); if (i === 1) inside(c, () => c.roundRect(x, Y, w, h, 10), () => cells(c, x, Y, w, t)); else { box(c, x, Y, w, h, 10, white); const q = im.width / 900, press = go(t, 55.56, 55.66), head = i > 0; inside(c, () => c.roundRect(x, Y, w, h, 10), () => { BANDS[i ? 1 : 0].forEach(([a, b, d]) => c.drawImage(im, 62 * q, a * q, 388 * q, (b - a) * q, x, Y + d, w, ((b - a) * w) / 388)); if (head) { if (press > 0.5) { ball(c, x + 62, Y + 54, 34, red, red2); dot(c, x + 62, Y + 54, 13, white); box(c, x + 112, Y + 34, 214, 18, 9, ink); box(c, x + 112, Y + 64, 150, 12, 6, mist2); box(c, x + 20, Y + 102, w - 40, 5, 2, red); } } }); }
    });
    if (i === 1) [[-1, 0], [1, 1.4]].forEach(([q, o]) => { const Y = y + 40 + 360 * (0.5 + 0.5 * Math.sin(t * 3 + o)); if (feed > 0.9) ball(c, d.x + q * (w / 2 + 2), Y, 15, mint, mint2); });
    if (i === 2 && t > 55.3 && t < 56.1) { const p = spring(t, 55.5, 2.4, 9) * (1 - go(t, 55.78, 56.0)), A = 246 + 30 * p; box(c, d.x - 14, 190, 28, A - 180, 4, mist2); block(c, d.x - 150, A, 300, 44, 10, amber, amber2, 10); }
    c.save(); c.translate(d.x + shake, 0); c.scale(1, 1 - 0.05 * Math.max(0, s - 1)); block(c, -218, 104, 436, 142, 26, d.col, d.dark, 18); box(c, -196, 222, 392, 14, 7, ink); rivets(c, -196, 124, 196, 124, 9, 5, d.dark); word(c, d.n, -184, 205, 88, white); lamp(c, 160, 172, 24, mint, d.dark, done, d.dark); c.restore(); if (done > 0) tick(c, d.x + 160, 172, 28, 7, green, done);
    say(c, d.s, d.x, 728, 46, ink, d.b, 99, t, { align: 'center', weight: 600 });
  });
}

/* ——— room 9: the door stands open ——— */
export const DOOR = { x: 352, y: 300, r: 210 };
export function door(c: C, t: number) {
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) box(c, i * 176 - (j % 2) * 88 + 4, j * 100 + 4, 168, 92, 8, '#C52A27'); box(c, 0, 590, 1600, 310, 0, ink); for (let i = 0; i < 9; i++) poly(c, [[i * 210 - 60, 590], [i * 210 + 60, 590], [i * 210 + 20, 636], [i * 210 - 120, 636]], ink2);
  // the morning outside, through the arch
  const arch = (k: number) => { c.moveTo(DOOR.x - DOOR.r - k, 592); c.lineTo(DOOR.x - DOOR.r - k, DOOR.y); c.arc(DOOR.x, DOOR.y, DOOR.r + k, Math.PI, TAU); c.lineTo(DOOR.x + DOOR.r + k, 592); c.closePath(); };
  c.fillStyle = white; c.beginPath(); arch(30); c.fill(); for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; dot(c, DOOR.x + Math.cos(a) * (DOOR.r + 15), DOOR.y + Math.sin(a) * (DOOR.r + 15), 6, amber2); }
  inside(c, () => arch(0), () => { box(c, 100, 60, 520, 560, 0, butter); ball(c, 430, 330, 96, amber, amber2, 0.06); for (let i = 0; i < 3; i++) cloud(c, 190 + i * 150 + Math.sin(t * 0.4 + i) * 16, 190 + (i % 2) * 74, 46, white); half(c, 210, 560, 190, mint2); half(c, 500, 575, 170, green3); box(c, 100, 548, 520, 60, 0, '#F4D489'); poly(c, [[300, 592], [404, 592], [372, 548], [344, 548]], white); tree(c, 196, 560, 130); tree(c, 530, 562, 110); });
  poly(c, [[142, 592], [562, 592], [700, 700], [60, 700]], '#3A4685'); // its light on the floor
  // the barrier lifts: nobody is stopped
  const lift = 1.2 * spring(t, 56.9, 1.1, 5.2); block(c, 612, 400, 66, 200, 12, amber, amber2, 12); lamp(c, 645, 384, 20, mint, green, go(t, 56.95, 57.05), '#8C3A36'); c.save(); c.translate(645, 446); c.rotate(lift); for (let i = 0; i < 7; i++) box(c, -66 - i * 62, -15, 62, 30, i === 6 ? 12 : 0, i % 2 ? red : white); ball(c, 0, 0, 27, ink3, ink2); c.restore();
  // somebody walks in with a file under the arm
  const go1 = go(t, 57.3, 59.1), walk = at(t, 57.3, 59.1), px = mix(352, 826, go1), py = mix(600, 682, clamp(go1 * 2)), ph = mix(210, 300, clamp(go1 * 2)); if (t > 57.15) { person(c, px, py, ph, { body: indigo3, dark: indigo, legs: mist, cut: 2, l: [-0.13, 0.33], r: [0.22, mix(0.16, 0.02, go(t, 58.9, 59.3))], step: walk > 0 && walk < 1 ? t * 9 : 0 }); if (t < 59.35) folder(c, px + ph * 0.13, py - ph * (0.62 + 0.14 * go(t, 58.9, 59.3)), 92, 70, amber, amber2); }
  // the lockers: one opens for the file
  block(c, 908, 64, 640, 536, 22, ink, '#0A1028', 14); const open = spring(t, 58.5, 1.7, 9) * (1 - go(t, 59.44, 59.66)); for (let i = 0; i < 12; i++) { const x = 932 + (i % 4) * 150, y = 88 + Math.floor(i / 4) * 162, is = i === 8, full = [1, 2, 6, 7, 10].includes(i), col = [indigo, green3, amber, red3, mint2, indigo3, butter2, green, mist2, amber, red, indigo][i]; if (is) { box(c, x, y, 140, 150, 12, '#070B1E'); const q = go(t, 59.28, 59.48); if (q > 0) folder(c, mix(x - 70, x + 22, q), y + 62, 96, 72, amber, amber2); c.save(); c.translate(x + 140, y); c.scale(Math.max(0.06, 1 - open * 0.94), 1); box(c, -140, 0, 140, 150, 12, tint(mint2, green3, go(t, 59.6, 59.8))); dot(c, -118, 75, 9, ink); c.restore(); if (t > 59.6) tick(c, x + 76, y + 74, 74, 15, white, at(t, 59.62, 59.9)); } else { block(c, x, y, 140, 150, 12, col, tint(col, ink, 0.28), 8); for (let k = 0; k < 3; k++) box(c, x + 42, y + 24 + k * 15, 56, 6, 3, tint(col, ink, 0.28)); dot(c, x + 22, y + 82, 9, full ? white : ink); } }
  say(c, 'No sign-up required', 800, 826, 122, white, 56.95, 58.0, t, { align: 'center', times: [56.95, 57.11, 57.45] }); say(c, 'Sign in only to save your work', 800, 822, 96, white, 58.09, 99, t, { align: 'center', times: [58.09, 58.31, 58.58, 59.28, 59.44, 59.62, 59.83] });
}
