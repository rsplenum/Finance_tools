import { amber, amber2, amber3, at, box, butter, butter2, C, clamp, dot, go, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, mint, mint2, mist, mist2, mix, out, paper, paper2, paper3, red, red2, red3, ring, slice, spring, TAU, white, word } from '../kit';
import { kiran } from '../../kiran';
import { ball, bar, block, cloud, coins, collar, dial, flow, gear, half, line, person, poly, rivets, tick, tree, way } from '../parts';

/**
 * The seven parts of a loan file, each a drawing in a disc of its tile's colour. Measured from the disc's middle, whose radius is 292.
 * `inside` stays in the disc; `over` comes out of its rim. `s` is the seconds since the disc came forward, `t` the film's time.
 */
export type Picture = { name: string; ground: string; dark: string; inside: (c: C, s: number, t: number) => void; over: (c: C, s: number, t: number) => void };
const up = (s: number, a: number, f = 2.2, d = 10) => spring(s, a, f, d);

/* cash flow: what comes in, what goes out, and what is left in the tank */
const IN = way([[-900, -150], [-196, -150], [-196, -210], [-64, -210], [-64, -130]], 40), OUT = way([[64, 196], [64, 232], [210, 232], [210, 150], [900, 150]], 40);
const cashflow: Picture = {
  name: 'Cash flow', ground: green, dark: green2,
  inside: (c, s, t) => {
    for (let i = 0; i < 7; i++) box(c, -300 + i * 100, -300, 6, 600, 0, green2); box(c, -300, 196, 600, 120, 0, green2);
    gear(c, -196, 70, 74, 12, t * 1.1, green3, { dark: green2, hub: mint, holes: 5 }); gear(c, -240, 176, 50, 8, -t * 1.65 + 0.3, mint2, { dark: green2, holes: 4 });
  },
  over: (c, s, t) => {
    const k = clamp(up(s, 0.02, 1.8, 11)), level = mix(40, 176, out(at(s, 0.1, 1.1)));
    c.save(); c.translate(-240 * (1 - k), 0); bar(c, IN.p, 46, mint, mint2, 1); [[-250, -150, 0], [-130, -210, 0]].forEach(([x, y, u]) => collar(c, x, y, 46, !!u, white, mist2)); flow(c, IN, t * 260, 54, 13, green); c.restore();
    c.save(); c.translate(240 * (1 - k), 0); bar(c, OUT.p, 46, amber, amber2, 1); [[138, 232], [290, 150]].forEach(([x, y]) => collar(c, x, y, 46, false, white, mist2)); flow(c, OUT, t * 190, 70, 13, red2); c.restore();
    c.save(); c.translate(0, 0); c.scale(k, k); box(c, -132, -138, 264, 336, 44, mist2); box(c, -132, -138, 246, 322, 44, white); box(c, -112, -118, 224, 296, 30, green2); c.save(); c.beginPath(); c.roundRect(-112, -118, 224, 296, 30); c.clip();
    for (let i = 0; i < 64; i++) { const col = i % 8, row = Math.floor(i / 8), y = 160 - row * 27, Y = y - Math.max(0, 1 - at(s, 0.1 + i * 0.014, 0.35 + i * 0.014)) * 400; if (160 - row * 27 > 178 - level - 10) ball(c, -98 + col * 28 + (row % 2 ? 2 : -2) + Math.sin(t * 3 + row + col) * 1.5, Y + Math.sin(t * 4 + col) * 2, 13.5, mint, mint2, 0.14); } c.restore();
    rivets(c, -100, -128, 100, -128, 6, 4, mist2); rivets(c, -100, 186, 100, 186, 6, 4, mist2); box(c, -90, 196, 30, 40, 4, mist2); box(c, -96, 228, 42, 14, 5, white); c.restore();
    gear(c, 138, 232 - 58, 38, 10, t * 2, red, { dark: red2, hub: white, holes: 5, hole: 0.15 }); gear(c, -250, -150 - 56, 38, 10, -t * 2, red, { dark: red2, hub: white, holes: 5, hole: 0.15 });
  },
};

const AVERAGE = kiran.rules.find((r) => r.label === 'Average DSCR')!.value;
/* ratios: a caliper closes on the disc and reads it against the ring */
const ratios: Picture = {
  name: 'Ratios', ground: ink, dark: '#0B1029',
  inside: (c) => { for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) dot(c, (i - 6) * 48, (j - 6) * 48, 3, ink3); },
  over: (c, s, t) => {
    const k = up(s, 0.02, 1.7, 9), shut = mix(150, 0, clamp(up(s, 0.16, 1.5, 9), 0, 1.03)), r = 118 * clamp(up(s, 0.06, 2, 9), 0, 1.1);
    ball(c, -40, 56, r, amber, amber2, 0.14); ring(c, -40, 56, 88 * k, 12, white); dot(c, -40, 56, 10, ink);
    c.save(); c.translate(0, -34 * (1 - k)); box(c, -262, -178, 660 * clamp(k), 76, 10, mist2); box(c, -262, -178, 652 * clamp(k), 62, 10, mist); for (let i = 0; i < 24; i++) if (-236 + i * 26 < -262 + 640 * k) dot(c, -236 + i * 26, -138, i % 5 === 0 ? 8 : 4.5, i % 5 === 0 ? red : ink3);
    poly(c, [[-262, -170], [-158, -170], [-158, 76], [-176, 110], [-262, -60]], mist2); poly(c, [[-262, -170], [-176, -170], [-176, 104], [-262, -60]], mist); rivets(c, -226, -84, -226, -50, 2, 8, ink3);
    const X = 78 + shut; poly(c, [[X, 76], [X + 18, 110], [X + 104, -60], [X + 104, -196], [X, -196]], mist2); poly(c, [[X + 18, 104], [X + 104, -60], [X + 104, -196], [X + 18, -196]], mist); block(c, X - 20, -208, 168, 128, 16, red, red2, 12); box(c, X, -190, 128, 78, 10, ink); word(c, AVERAGE, X + 64, -130, 52, amber3, { align: 'center', weight: 700 }); dot(c, X + 126, -214, 22, red2); dot(c, X + 122, -218, 18, red3); c.restore();
  },
};

/* projections: three years, each grown from the one before */
const projections: Picture = {
  name: 'Projections', ground: mist, dark: mist2,
  inside: (c, s, t) => { ball(c, -150, -150, 52 * up(s, 0.05), amber, amber2, 0.12); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.25; dot(c, -150 + Math.cos(a) * 80, -150 + Math.sin(a) * 80, 7 * up(s, 0.1), amber); } cloud(c, 40 + t * 6 % 60, -196, 62, white); dot(c, -170, 420, 300, '#8FD6B0'); dot(c, 190, 440, 330, '#7AC69C'); box(c, -300, 168, 600, 140, 0, green3); },
  over: (c, s, t) => {
    ([[-176, 150, 0.06], [-18, 236, 0.2], [168, 400, 0.34]] as const).forEach(([x, h, a], i) => {
      const k = Math.max(0.02, up(s, a, 1.6, 8)), sway = Math.sin(t * 1.6 + i) * 0.018; c.save(); c.translate(x, 150); c.rotate(sway); c.scale(k, k); tree(c, 0, 0, h, green3, green, ink); const R = h * 0.13; for (let j = 0; j < 4 + i * 3; j++) { const q = j * 2.4, rr = h * 0.22 * Math.sqrt((j + 0.5) / (4 + i * 3)); ball(c, Math.cos(q) * rr * 1.25, -h * 0.64 + Math.sin(q) * rr * 1.1, R * 0.34, red, red2); } c.restore();
      half(c, x, 148, 50 + i * 5, red2, 2); c.save(); c.beginPath(); c.rect(x - 60, 148, 84, 80); c.clip(); half(c, x, 148, 50 + i * 5, red, 2); c.restore(); block(c, x - 56 - i * 5, 132, 112 + i * 10, 26, 8, red, red2, 7); word(c, String(i + 1), x, 192, 42, white, { align: 'center', weight: 700 });
    });
  },
};

/* CMA forms: a cabinet of six drawers, I to VI */
const cma: Picture = {
  name: 'CMA forms', ground: paper, dark: paper2,
  inside: (c) => { for (let i = 0; i < 9; i++) box(c, -300 + i * 72, -300, 36, 600, 0, '#F3EBD8'); box(c, -300, 214, 600, 100, 0, paper2); },
  over: (c, s, t) => {
    const k = clamp(up(s, 0, 2, 11), 0, 1.05); c.save(); c.translate(0, 226); c.scale(1, k); c.translate(0, -226); box(c, -218, -196, 436, 422, 14, indigo2); box(c, -218, -196, 412, 422, 14, indigo); box(c, -232, -214, 464, 30, 10, ink); box(c, -200, 222, 44, 20, 4, ink); box(c, 156, 222, 44, 20, 4, ink);
    ['I', 'II', 'III', 'IV', 'V', 'VI'].forEach((n, i) => { const x = -200 + (i % 2) * 194, y = -170 + Math.floor(i / 2) * 130, o = clamp(up(s, 0.12 + i * 0.09, 2.2, 8) - (i === 4 ? 0 : go(s, 0.45 + i * 0.07, 0.62 + i * 0.07)), 0, 1.1), d = 40 * o; box(c, x, y, 184, 118, 8, ink);
      if (o > 0.03) for (let j = 0; j < 4; j++) { const h = 46 * o + j * 6; box(c, x + 18 + j * 10, y + 24 - h + j * 9, 120, h + 30, 5, [white, mist, butter, white][j]); box(c, x + 18 + j * 10, y + 24 - h + j * 9, 34, 10, 3, [red, amber, green3, indigo3][j]); }
      block(c, x - d * 0.14, y + d * 0.46, 184 + d * 0.28, 118, 8, i % 2 ? red : amber, i % 2 ? red2 : amber2, 10); box(c, x + 44, y + d * 0.46 + 16, 96, 54, 7, white); word(c, n, x + 92, y + d * 0.46 + 58, 46, ink, { align: 'center', weight: 700 }); box(c, x + 66, y + d * 0.46 + 82, 52, 12, 6, ink); });
    c.restore(); person(c, 262, 246, 250, { body: green3, dark: green, cut: 1, l: [-0.2, -0.02], r: [0.06, 0.34] });
  },
};

/* schedules: the balance steps down, and each step is part interest, part principal */
const schedules: Picture = {
  name: 'Schedules', ground: butter, dark: butter2,
  inside: (c, s, t) => { for (let i = 0; i < 6; i++) ring(c, 300, -300, 120 + i * 90, 34, '#F8D98C'); box(c, -300, 210, 600, 100, 0, butter2); },
  over: (c, s, t) => {
    const n = 8, w = 58, X = (i: number) => -244 + i * 64, h = (i: number) => 346 - i * 41; for (let i = 0; i < n; i++) { const k = clamp(up(s, 0.02 + i * 0.05, 2, 10), 0, 1.08), H = h(i) * k, q = H * (0.34 - i * 0.034); box(c, X(i), 214 - H, w, H, 8, ink); box(c, X(i), 214 - H, w * 0.76, H, 8, ink2); box(c, X(i), 214 - H, w, q, 8, red2); box(c, X(i), 214 - H, w * 0.76, q, 8, red); }
    const p = clamp((s - 0.35) / 0.19, 0, n - 1 + 0.0001), i = Math.min(n - 2, Math.floor(p)), q = p - i, x = mix(X(i), X(i + 1), q) + w / 2, y = 214 - mix(h(i), h(i + 1), q) - 26 - Math.sin(q * Math.PI) * 56, sq = p >= n - 1 ? 0 : Math.max(0, 1 - Math.min(q, 1 - q) * 6) * 0.22; c.save(); c.translate(x, y + 26 * sq); c.scale(1 + sq, 1 - sq); ball(c, 0, 0, 27 * up(s, 0.08), green3, green); c.restore();
    const f = up(s, 0.5, 1.8, 8); box(c, 284, 214 - 200 * f, 9, 200 * f, 3, ink); if (f > 0.3) { const a = Math.sin(t * 5) * 8; c.fillStyle = green3; c.beginPath(); c.moveTo(293, 214 - 196 * f); c.quadraticCurveTo(328, 214 - 210 * f + a, 362, 214 - 190 * f); c.lineTo(362, 214 - 124 * f); c.quadraticCurveTo(328, 214 - 140 * f + a, 293, 214 - 126 * f); c.closePath(); c.fill(); tick(c, 328, 214 - 160 * f + a * 0.4, 34, 9, white, at(s, 0.7, 1.0)); } half(c, 288, 216, 24, ink);
  },
};

/* eligibility: how large a loan an income supports */
const eligibility: Picture = {
  name: 'Eligibility', ground: indigo, dark: indigo2,
  inside: (c, s, t) => { for (let i = 0; i < 24; i += 2) slice(c, 0, 130, 420, Math.PI + (i / 24) * Math.PI, Math.PI + ((i + 1) / 24) * Math.PI, indigo2); dot(c, 0, 130, 176, indigo2); box(c, -300, 196, 600, 110, 0, indigo2); },
  over: (c, s, t) => {
    const v = clamp(up(s, 0.14, 1.2, 6) * 0.74, 0, 1), k = up(s, 0.02, 2, 10); dial(c, 0, 130, 286 * k, v, { n: 19, size: 21, cut: 0, good: amber, off: indigo3 }); { const a = Math.PI * (1 + v); line(c, [[Math.cos(a) * 128, 130 + Math.sin(a) * 128], [Math.cos(a) * 205, 130 + Math.sin(a) * 205]], 14, white); poly(c, [[Math.cos(a) * 250, 130 + Math.sin(a) * 250], [Math.cos(a + 0.09) * 196, 130 + Math.sin(a + 0.09) * 196], [Math.cos(a - 0.09) * 196, 130 + Math.sin(a - 0.09) * 196]], white); }
    block(c, -84, 176, 168, 40, 10, red, red2, 12); person(c, 0, 178, 262 * clamp(up(s, 0.05, 2, 10), 0, 1.06), { body: amber, dark: amber2, legs: ink, cut: 0, l: [-0.19, -0.16], r: [0.19, -0.16] });
    coins(c, -172, 216, Math.round(5 * out(at(s, 0.15, 0.8))), 92);
    const h = up(s, 0.3, 1.8, 8); c.save(); c.translate(196, 216); c.scale(h, h); box(c, -66, -104, 132, 104, 4, paper2); box(c, -66, -104, 108, 104, 4, white); poly(c, [[-92, -98], [0, -182], [92, -98]], red2); poly(c, [[-92, -98], [0, -182], [52, -98]], red); box(c, -20, -62, 40, 62, 4, green3); dot(c, 10, -30, 4, amber); dot(c, 0, -124, 14, amber3); box(c, 38, -176, 20, 46, 2, red2); c.restore();
  },
};

/* estimates: what it costs to build */
const estimates: Picture = {
  name: 'Estimates', ground: red, dark: red2,
  inside: (c, s, t) => { dot(c, -110, -60, 150, red3); cloud(c, 150 - (t * 9) % 50, -150, 60, '#F2948A'); box(c, -300, 196, 600, 120, 0, red2); for (let i = 0; i < 8; i++) dot(c, -280 + i * 80, 236 + (i % 2) * 26, 9, '#8A1A18'); },
  over: (c, s, t) => {
    const n = 40, k = (i: number) => out(at(s, 0.02 + i * 0.018, 0.2 + i * 0.018)); box(c, -214, 186, 330, 18, 4, paper3);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / 8), col = i % 8; if (row > 0 && row < 3 && (col === 1 || col === 2)) continue; if (row < 3 && (col === 5 || col === 6)) continue; const q = k(i); if (q > 0) ball(c, -192 + col * 41, 166 - row * 41 - (1 - q) * 300, 20, butter, butter2, 0.14); }
    if (s > 0.3) { const d = out(at(s, 0.35, 0.6)); box(c, -176 + 0, 64, 86 * d, 84, 4, mist); box(c, -136, 64, 5, 84 * d, 0, ink3); box(c, -176, 103, 86 * d, 5, 0, ink3); half(c, 33, 106, 40 * d, indigo3); box(c, -7, 105, 80 * d, 81, 0, indigo3); dot(c, 58, 150, 5, amber); }
    const a = -0.05 + 0.03 * Math.sin(t * 1.3), lift = clamp(up(s, 0.45, 1.3, 7), 0, 1.06), hook = mix(-250, -78, lift); // the crane
    for (let i = 0; i < 9; i++) { const y = 200 - i * 56; line(c, [[190, y], [226, y - 56], [226, y], [190, y - 56]], 6, amber2, 'miter'); } box(c, 184, -318, 9, 520, 0, amber); box(c, 223, -318, 9, 520, 0, amber); block(c, 158, 184, 100, 30, 5, ink2, ink, 8);
    c.save(); c.translate(208, -318); c.rotate(a); for (let i = 0; i < 9; i++) line(c, [[-40 - i * 44, 0], [-62 - i * 44, -30], [-84 - i * 44, 0]], 5, amber2); box(c, -440, -5, 580, 10, 2, amber); box(c, -430, -34, 480, 8, 2, amber); block(c, 92, 2, 52, 50, 5, ink2, ink, 8); c.restore(); block(c, 180, -310, 58, 56, 8, white, mist2, 8); box(c, 188, -300, 30, 26, 4, indigo);
    const X = -50 + Math.sin(t * 1.3) * 5; box(c, X - 2, -322, 4, hook + 322, 0, ink); poly(c, [[X, hook], [X - 176, hook + 58], [X + 176, hook + 58]], indigo2); poly(c, [[X, hook], [X - 176, hook + 58], [X + 96, hook + 58]], indigo); dot(c, X, hook, 9, ink);
    person(c, -262, 200, 150, { body: amber, dark: amber2, cap: white, l: [0.2, -0.14], r: [0.16, -0.06] });
  },
};
export const seven = [cashflow, ratios, projections, cma, schedules, eligibility, estimates];
