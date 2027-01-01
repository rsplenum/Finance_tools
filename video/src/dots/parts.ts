import { amber, amber2, amber3, at, box, butter, C, clamp, dot, green, green2, green3, ink, ink2, ink3, inn, mint, mix, out, paper, red, red2, ring, rnd, brown, brown2, TAU, white, wide, word } from './kit';

/**
 * The dot language, part 2 of 3: the things drawings are built from. Every one is flat colour: depth is a darker partner on
 * the lower right, as if one lamp stood at the upper left, never a gradient, a glow or a thin outline. Round things first.
 */

/* ——— solids ——— */
/** A ball: the dot, with its darker partner as a crescent on the lower right. */
export function ball(c: C, x: number, y: number, r: number, col: string, dark: string, d = 0.2) {
  if (r <= 0.05) return; if (r < 5) return dot(c, x, y, r, col); dot(c, x, y, r, dark);
  const o = r * d, f = Math.acos(Math.min(1, (o * Math.SQRT2) / (2 * r))), g = TAU / 8; c.fillStyle = col; c.beginPath(); c.arc(x - o, y - o, r, g - f, g + f); c.arc(x, y, r, g + Math.PI - f, g + Math.PI + f); c.closePath(); c.fill();
}
/** A block with a darker lip along its foot. */
export const block = (c: C, x: number, y: number, w: number, h: number, r: number, col: string, dark: string, lip = 10) => { box(c, x, y, w, h, r, dark); box(c, x, y, w, h - lip, r, col); };
/** A round bar, lit along its upper side: a pipe, a shaft, a rail. */
export function bar(c: C, pts: number[][], w: number, col: string, dark: string, R = w) {
  const way = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], R); c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
  c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = dark; c.lineWidth = w; way(); c.stroke(); c.save(); c.translate(-w * 0.1, -w * 0.1); c.strokeStyle = col; c.lineWidth = w * 0.74; way(); c.stroke(); c.restore();
}
/** A collar where two lengths of pipe meet. */
export const collar = (c: C, x: number, y: number, w: number, upright: boolean, col: string, dark: string) => { const L = w * 1.36, k = w * 0.36; if (upright) block(c, x - L / 2, y - k / 2, L, k, 5, col, dark, 5); else block(c, x - k / 2, y - L / 2, k, L, 5, col, dark, 8); };
export const rivets = (c: C, x0: number, y0: number, x1: number, y1: number, n: number, r: number, col: string) => { for (let i = 0; i < n; i++) { const p = n === 1 ? 0 : i / (n - 1); dot(c, mix(x0, x1, p), mix(y0, y1, p), r, col); } };
/** A line with round ends. */
export const line = (c: C, pts: number[][], w: number, col: string, join: CanvasLineJoin = 'round') => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = join; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
export const poly = (c: C, pts: number[][], col: string) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** Half a disc: a dome, a shade, an awning's scallop. `way` is where its round side looks: 0 up, 1 right, 2 down, 3 left. */
export const half = (c: C, x: number, y: number, r: number, col: string, way = 0) => { if (r <= 0.05) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, Math.PI + way * TAU / 4, TAU + way * TAU / 4); c.closePath(); c.fill(); };

/* ——— machines ——— */
type Gear = { dark?: string; hub?: string; holes?: number; hole?: number; pin?: string };
/** A gear: n teeth, turned by a. Its holes are cut right through, so what stands behind shows. */
export function gear(c: C, x: number, y: number, r: number, n: number, a: number, col: string, { dark, hub, holes = 5, hole = 0.17, pin }: Gear = {}) {
  const d = Math.min(r * 0.2, TAU * r / n * 0.5), path = (ox: number, oy: number) => {
    c.beginPath(); for (let i = 0; i < n; i++) { const p = TAU / n, b = a + i * p; ([[-0.3, r - d], [-0.17, r], [0.17, r], [0.3, r - d]] as const).forEach(([q, R], k) => { const X = x + ox + Math.cos(b + q * p) * R, Y = y + oy + Math.sin(b + q * p) * R; if (i || k) c.lineTo(X, Y); else c.moveTo(X, Y); }); } c.closePath();
    if (holes) for (let i = 0; i < holes; i++) { const b = a + (i / holes) * TAU, X = x + ox + Math.cos(b) * r * 0.5, Y = y + oy + Math.sin(b) * r * 0.5; c.moveTo(X + r * hole, Y); c.arc(X, Y, r * hole, 0, TAU, true); }
  };
  if (dark) { path(r * 0.035, r * 0.05); c.fillStyle = dark; c.fill('evenodd'); } path(0, 0); c.fillStyle = col; c.fill('evenodd');
  if (hub) dot(c, x, y, r * 0.24, hub); if (pin) dot(c, x, y, r * 0.1, pin);
}
/** The turn of a second gear so its teeth fall between the first one's. */
export const mesh = (x1: number, y1: number, n1: number, a1: number, x2: number, y2: number, n2: number) => { const b = Math.atan2(y2 - y1, x2 - x1); return b + Math.PI - (TAU / n2) * (0.5 - (b - a1) / (TAU / n1)); };
/** A moving belt between two wheels, with its legs; give `run`, how far it has gone. */
export function belt(c: C, x0: number, x1: number, y: number, h: number, run: number, col: string, dark: string, foot = 0, legs = 3) {
  for (let i = 0; i < legs; i++) { const x = mix(x0 + h, x1 - h, legs === 1 ? 0.5 : i / (legs - 1)); if (foot) { box(c, x - 9, y + h / 2, 18, foot - y - h / 2, 0, dark); box(c, x - 30, foot - 12, 60, 12, 5, dark); } }
  box(c, x0, y, x1 - x0, h, h / 2, dark); box(c, x0 + 5, y + 5, x1 - x0 - 10, h - 10, h / 2, col); const n = Math.floor((x1 - x0 - h) / (h * 0.95)), step = (x1 - x0 - h) / n; for (let i = 0; i <= n; i++) { const X = x0 + h / 2 + i * step; dot(c, X, y + h / 2, h * 0.3, dark); const a = run / (h * 0.3); dot(c, X + Math.cos(a) * h * 0.15, y + h / 2 + Math.sin(a) * h * 0.15, h * 0.07, col); }
}
/** A lamp on a panel: on, it stands in a ring of its own light. */
export const lamp = (c: C, x: number, y: number, r: number, col: string, dark: string, on = 1, halo = '') => { if (halo && on > 0) dot(c, x, y, r * (1 + 0.55 * on), halo); dot(c, x, y, r, dark); dot(c, x, y, r * 0.8, on > 0.5 ? col : dark); if (on > 0.5) dot(c, x - r * 0.28, y - r * 0.28, r * 0.2, white); };
/** A lamp on a cord, with the light it throws as one flat shape. */
export function hanging(c: C, x: number, y0: number, y: number, r: number, col: string, dark: string, light = '', reach = 0, lit = amber3) { if (light) poly(c, [[x - r * 0.9, y], [x + r * 0.9, y], [x + r * 0.9 + reach * 0.42, y + reach], [x - r * 0.9 - reach * 0.42, y + reach]], light); box(c, x - 3, y0, 6, y - r - y0 + 4, 0, dark); dot(c, x, y, r * 0.34, lit); half(c, x, y, r, dark); c.save(); c.beginPath(); c.rect(x - r, y - r, r * 1.5, r); c.clip(); half(c, x, y, r, col); c.restore(); }
/** Smoke or steam made of dots, rising for ever. */
export function smoke(c: C, x: number, y: number, t: number, col: string, { n = 7, high = 220, r = 26, drift = 90, rate = 0.22 } = {}) { for (let i = 0; i < n; i++) { const p = ((t * rate + i / n) % 1 + 1) % 1; dot(c, x + drift * p * p + Math.sin(i * 2.1 + p * 5) * 9 * p, y - high * p, r * Math.sin(Math.min(1, p * 2.4) * Math.PI / 2) * (1 - inn(at(p, 0.55, 1))), col); } }

/* ——— a way for things to travel on ——— */
export type Way = { s: number[]; p: [number, number][]; len: number };
/** A way through corners rounded by R, measured along its length. */
export function way(pts: number[][], R = 40): Way {
  const p: [number, number][] = [[pts[0][0], pts[0][1]]]; for (let i = 1; i < pts.length - 1; i++) { const [a, b, d] = [pts[i - 1], pts[i], pts[i + 1]], u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(d[0] - b[0], d[1] - b[1]), r = Math.min(R, u / 2, v / 2), A = [b[0] + (a[0] - b[0]) * r / u, b[1] + (a[1] - b[1]) * r / u], B = [b[0] + (d[0] - b[0]) * r / v, b[1] + (d[1] - b[1]) * r / v]; for (let k = 0; k <= 10; k++) { const q = k / 10; p.push([(1 - q) ** 2 * A[0] + 2 * q * (1 - q) * b[0] + q * q * B[0], (1 - q) ** 2 * A[1] + 2 * q * (1 - q) * b[1] + q * q * B[1]]); } }
  p.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]); const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { s, p, len: s[s.length - 1] };
}
export function on(w: Way, d: number): [number, number, number] { const q = clamp(d, 0, w.len); let i = 1; while (i < w.s.length - 1 && w.s[i] < q) i++; const a = w.p[i - 1], b = w.p[i], k = (q - w.s[i - 1]) / Math.max(1e-6, w.s[i] - w.s[i - 1]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; }
/** Dots going along a way, one every `gap`, for ever: rupees in a pipe, answers on their way. */
export const flow = (c: C, w: Way, run: number, gap: number, r: number, col: string | ((i: number) => string), dark = '') => { const n = Math.ceil(w.len / gap); for (let i = 0; i < n; i++) { const d = (((run + i * gap) % (n * gap)) + n * gap) % (n * gap); if (d > w.len) continue; const [x, y] = on(w, d), k = Math.min(1, d / (r * 2), (w.len - d) / (r * 2)), h = typeof col === 'string' ? col : col(i); if (dark) ball(c, x, y, r * k, h, dark); else dot(c, x, y, r * k, h); } };

/* ——— people: a head is a dot, so everyone in the film belongs to it ——— */
type Person = { body?: string; dark?: string; legs?: string; hair?: string; face?: string; cut?: 0 | 1 | 2 | 3; l?: [number, number]; r?: [number, number]; step?: number; cap?: string };
/** Someone standing, h tall, their feet at y. `l` and `r` are where each hand is, from the shoulder, in body heights. cut: 0 short hair, 1 a bun, 2 long hair, 3 a turban. */
export function person(c: C, x: number, y: number, h: number, { body = red, dark = red2, legs = ink, hair = ink, face = brown, cut = 0, l = [-0.1, 0.34], r = [0.1, 0.34], step = 0, cap }: Person = {}) {
  const R = h * 0.115, top = y - h + R, sh = top + R * 1.5, w = h * 0.27, hip = y - h * 0.42, sw = Math.sin(step) * h * 0.1;
  line(c, [[x - w * 0.22, hip], [x - w * 0.22 - sw, y - h * 0.03]], h * 0.085, legs); line(c, [[x + w * 0.22, hip], [x + w * 0.22 + sw, y - h * 0.03]], h * 0.085, legs);
  if (cut === 2) { box(c, x - R * 1.08, top - R * 0.9, R * 2.16, R * 3, R, hair); } if (cut === 1) dot(c, x - R * 0.72, top - R * 0.95, R * 0.52, hair);
  const arm = (sx: number, e: [number, number], col: string) => { const X = sx + e[0] * h, Y = sh + R * 0.55 + e[1] * h; line(c, [[sx, sh + R * 0.55], [X, Y]], h * 0.07, col); dot(c, X, Y, h * 0.041, face); };
  arm(x + w * 0.34, r, dark); c.fillStyle = dark; c.beginPath(); c.roundRect(x - w / 2, sh - R * 0.15, w, hip - sh + R * 0.6, [w * 0.46, w * 0.46, w * 0.12, w * 0.12]); c.fill(); c.fillStyle = body; c.beginPath(); c.roundRect(x - w / 2, sh - R * 0.15, w * 0.8, hip - sh + R * 0.6, [w * 0.46, w * 0.3, 0, w * 0.12]); c.fill();
  box(c, x - R * 0.34, top + R * 0.5, R * 0.68, R, R * 0.3, brown2); dot(c, x, top, R, face);
  if (cut === 3) { half(c, x, top - R * 0.1, R * 1.16, hair); dot(c, x, top - R * 0.95, R * 0.34, hair); } else { c.fillStyle = hair; c.beginPath(); c.arc(x, top, R * 1.04, Math.PI * 1.02, TAU * 1.0); c.quadraticCurveTo(x + R * 0.5, top - R * 0.5, x - R * 0.2, top - R * 0.42); c.quadraticCurveTo(x - R * 0.9, top - R * 0.3, x - R * 1.03, top + R * 0.1); c.closePath(); c.fill(); }
  if (cap) { half(c, x, top - R * 0.16, R * 1.16, cap); box(c, x - R * 1.4, top - R * 0.3, R * 2.8, R * 0.28, R * 0.14, cap); }
  arm(x - w * 0.34, l, body);
}
/** Head and shoulders, for a disc or a desk. */
export function bust(c: C, x: number, y: number, R: number, { body = red, dark = red2, hair = ink, face = brown, cut = 0 }: Person = {}) {
  if (cut === 2) box(c, x - R * 1.1, y - R, R * 2.2, R * 2.9, R, hair); if (cut === 1) dot(c, x - R * 0.72, y - R * 0.98, R * 0.52, hair);
  half(c, x, y + R * 3.05, R * 1.95, dark); c.save(); c.beginPath(); c.rect(x - R * 2, y, R * 3.1, R * 4); c.clip(); half(c, x, y + R * 3.05, R * 1.95, body); c.restore(); box(c, x - R * 0.36, y + R * 0.5, R * 0.72, R * 1.1, R * 0.34, brown2); dot(c, x, y, R, face);
  if (cut === 3) { half(c, x, y - R * 0.1, R * 1.16, hair); dot(c, x, y - R * 0.95, R * 0.34, hair); return; } c.fillStyle = hair; c.beginPath(); c.arc(x, y, R * 1.04, Math.PI * 1.02, TAU); c.quadraticCurveTo(x + R * 0.5, y - R * 0.5, x - R * 0.2, y - R * 0.42); c.quadraticCurveTo(x - R * 0.9, y - R * 0.3, x - R * 1.03, y + R * 0.1); c.closePath(); c.fill();
}

/* ——— the street and the garden ——— */
export const tree = (c: C, x: number, y: number, h: number, col = green3, dark = green, trunk = ink) => { box(c, x - h * 0.035, y - h * 0.5, h * 0.07, h * 0.5, 2, trunk); ball(c, x - h * 0.15, y - h * 0.5, h * 0.17, col, dark); ball(c, x + h * 0.16, y - h * 0.53, h * 0.18, col, dark); ball(c, x, y - h * 0.74, h * 0.24, col, dark); };
/** A plant in a pot, its leaves half discs. */
export const plant = (c: C, x: number, y: number, h: number, pot = red, leaf = green3, dark = green) => { box(c, x - h * 0.02, y - h * 0.82, h * 0.04, h * 0.6, 2, dark); for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, Y = y - h * (0.36 + i * 0.13), r = h * (0.16 - i * 0.012); c.save(); c.translate(x, Y); c.rotate(s * -0.5); c.fillStyle = i % 2 ? dark : leaf; c.beginPath(); c.arc(s * r, 0, r, s > 0 ? Math.PI : 0, s > 0 ? TAU : Math.PI, s < 0); c.closePath(); c.fill(); c.restore(); } half(c, x, y - h * 0.22, h * 0.17, pot, 2); box(c, x - h * 0.2, y - h * 0.26, h * 0.4, h * 0.06, 3, pot); };
export const cloud = (c: C, x: number, y: number, s: number, col: string) => { box(c, x - s, y - s * 0.42, s * 2, s * 0.42, s * 0.21, col); dot(c, x - s * 0.5, y - s * 0.4, s * 0.34, col); dot(c, x + s * 0.02, y - s * 0.58, s * 0.48, col); dot(c, x + s * 0.55, y - s * 0.36, s * 0.3, col); };
export const stars = (c: C, t: number, col: string, n = 60, seed = 0, w = 1600, h = 620) => { for (let i = 0; i < n; i++) dot(c, rnd(i + seed) * w, rnd(i + seed + 300) * h, (1.4 + 2.6 * rnd(i + seed + 600) ** 2) * (0.75 + 0.25 * Math.sin(t * 2.2 + i * 1.7)), col); };

/* ——— money, paper and things on a desk ——— */
/** Coins in a pile, n of them, from its foot up. Part of a coin is a coin on its way down. */
export function coins(c: C, x: number, y: number, n: number, w: number, col = amber, dark = amber2, h = w * 0.2) { for (let i = 0; i < Math.ceil(n); i++) { const p = clamp(n - i), Y = y - (i + 1) * h - (1 - p) * 70, k = ((i * 37) % 7 - 3) * w * 0.012; if (p < 0.02) continue; box(c, x - w / 2 + k, Y, w, h, h / 2, dark); box(c, x - w / 2 + k + w * 0.05, Y + h * 0.14, w * 0.66, h * 0.46, h * 0.23, col); } }
export const coin = (c: C, x: number, y: number, r: number, turn = 1, col = amber, dark = amber2) => { c.save(); c.translate(x, y); c.scale(Math.max(0.08, Math.abs(turn)), 1); ball(c, 0, 0, r, col, dark, 0.12); if (Math.abs(turn) > 0.3) word(c, '₹', 0, r * 0.38, r * 1.08, dark, { align: 'center', weight: 700 }); c.restore(); };
/** A sheet of paper with its corner folded. */
export const leaf = (c: C, x: number, y: number, w: number, h: number, col = white, fold = '#D5DBEE', r = 6) => { const f = Math.min(w, h) * 0.16; c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - f, y); c.lineTo(x + w, y + f); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r); c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath(); c.fill(); poly(c, [[x + w - f, y], [x + w - f, y + f], [x + w, y + f]], fold); };
export const lines = (c: C, x: number, y: number, w: number, n: number, gap: number, h: number, col: string, seed = 0) => { for (let i = 0; i < n; i++) box(c, x, y + i * gap, w * (0.62 + 0.38 * rnd(i + seed)), h, h / 2, col); };
/** A folder with its tab. */
export const folder = (c: C, x: number, y: number, w: number, h: number, col: string, dark: string) => { box(c, x, y, w * 0.42, h * 0.3, 10, dark); box(c, x, y + h * 0.1, w, h * 0.9, 12, dark); box(c, x, y + h * 0.2, w, h * 0.8, 12, col); };
export const bulb = (c: C, x: number, y: number, r: number, on: number, col = amber, dark = amber2, off = '#8E97B5') => { if (on > 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16; if (Math.sin(a) < 0.75) dot(c, x + Math.cos(a) * r * 1.62, y + Math.sin(a) * r * 1.62, r * 0.13 * on, col); } ball(c, x, y, r, on > 0.5 ? col : off, on > 0.5 ? dark : '#6B7498'); box(c, x - r * 0.42, y + r * 0.84, r * 0.84, r * 0.2, 3, ink3); box(c, x - r * 0.36, y + r * 1.08, r * 0.72, r * 0.2, 3, ink3); };
/** A tick made of two round strokes, p of it drawn. */
export const tick = (c: C, x: number, y: number, s: number, w: number, col: string, p = 1) => { if (p <= 0) return; const P = [[x - s * 0.5, y + s * 0.02], [x - s * 0.12, y + s * 0.38], [x + s * 0.54, y - s * 0.4]], u = Math.min(1, p * 2.8), v = clamp((p * 2.8 - 1) / 1.8); line(c, [P[0], [mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)], ...(v > 0 ? [[mix(P[1][0], P[2][0], v), mix(P[1][1], P[2][1], v)]] : [])], w, col); };
/** A plate with words on it, as wide as they are. */
export const plate = (c: C, s: string, x: number, y: number, size: number, col: string, ground: string, dark: string, { align = 'center' as 'left' | 'center' | 'right', pad = 0.6 } = {}) => { const w = wide(c, s, size) + size * pad * 2, X = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w; block(c, X, y - size * 1.15, w, size * 1.7, size * 0.34, ground, dark, 6); word(c, s, X + w / 2, y, size, col, { align: 'center' }); return w; };

/* ——— gauges: how near a figure is to what a bank asks ——— */
type Arch = { n?: number; size?: number; from?: number; to?: number; cut?: number; good?: string; bad?: string; off?: string; up?: boolean };
/** A dial of dots: `v` of the way is lit, and the bank's minimum (or maximum) is a bar across it at `cut`. `up` means more is better. */
export function dial(c: C, x: number, y: number, r: number, v: number, { n = 21, size = r * 0.075, from = Math.PI, to = TAU, cut = 0.5, good = mint, bad = '#F0746A', off = ink3, up = true }: Arch = {}) {
  for (let i = 0; i < n; i++) { const p = i / (n - 1), a = mix(from, to, p), safe = up ? p >= cut : p <= cut, lit = clamp((v - p) * (n - 1) + 1); dot(c, x + Math.cos(a) * r, y + Math.sin(a) * r, size * (0.62 + 0.38 * lit), lit > 0.5 ? (safe ? good : bad) : off); }
}
export const needle = (c: C, x: number, y: number, r: number, a: number, w: number, col: string, hub: string) => { const d = [Math.cos(a), Math.sin(a)], q = [-d[1], d[0]]; poly(c, [[x + q[0] * w, y + q[1] * w], [x + d[0] * r, y + d[1] * r], [x - q[0] * w, y - q[1] * w], [x - d[0] * r * 0.18, y - d[1] * r * 0.18]], col); dot(c, x, y, w * 1.5, hub); };
export { amber, butter, green2, ink2, out, paper, ring };
