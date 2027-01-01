/**
 * The dot language, part 1 of 3: colour, time, letters and the plain shapes (from version 7's kit, `src/dot/kit.ts`).
 * Part 2 is `parts.ts` (gears, pipes, gauges, people, buildings), part 3 is `stage.ts` (the camera, the scenes, the shutter).
 * How to use them: `video/TEMPLATE.md`.
 */
export type C = CanvasRenderingContext2D;
export const W = 1600, H = 900, TAU = Math.PI * 2;

/* ——— colour: home's seven tiles, each with a darker and a lighter partner, so a drawing has depth with no gradient ——— */
export const ink = '#121A3C', paper = '#FAF5EA', white = '#FFFFFF', red = '#D12F2B', amber = '#F7B53C', mist = '#D3DDF7', indigo = '#2B45A8', butter = '#FCE3A0', green = '#0D5E42', mint = '#A9EBC4';
export const ink2 = '#1D2858', ink3 = '#35427F', indigo2 = '#1F3486', indigo3 = '#4C68D2', green2 = '#09472F', green3 = '#1C8059', red2 = '#A52220', red3 = '#EC6455', amber2 = '#DC9322', amber3 = '#FFD07A', butter2 = '#F2CB6C', mist2 = '#AEBFEE', paper2 = '#E9DDC4', paper3 = '#CDBE9F', mint2 = '#76CC9B', brown = '#C98A5B', brown2 = '#A86C42';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/** 0 to 1 between two times. */
export const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);
export const out = (p: number) => 1 - (1 - p) ** 4;
export const inn = (p: number) => p ** 3;
export const go = (t: number, a: number, b: number) => smooth(at(t, a, b));
/** A spring let go at time a: 0 before it, 1 at rest, past 1 on the way. f is its turns a second, d how fast it calms. */
export const spring = (t: number, a: number, f = 2.2, d = 9) => { const s = t - a; if (s <= 0) return 0; const w = TAU * f; return 1 - Math.exp(-d * s) * (Math.cos(w * s) + (d / w) * Math.sin(w * s)); };
/** A value moved from one figure to the next by springs: [[time, value], …]. */
export const track = (t: number, keys: [number, number][], f = 1.5, d = 9) => keys.slice(1).reduce((v, [a, to], i) => v + (to - keys[i][1]) * spring(t, a, f, d), keys[0][1]);
/** A seeded number in 0..1. */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const tint = (a: string, b: string, p: number) => { const x = rgb(a), y = rgb(b), q = clamp(p); return `#${x.map((v, i) => Math.round(mix(v, y[i], q)).toString(16).padStart(2, '0')).join('')}`; };

export const dot = (c: C, x: number, y: number, r: number, col: string) => { if (r <= 0.05) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
export const ring = (c: C, x: number, y: number, r: number, w: number, col: string, a = 0, b = TAU) => { if (r <= 0.05 || w <= 0.05 || b <= a) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
export const slice = (c: C, x: number, y: number, r: number, a: number, b: number, col: string) => { if (r <= 0.05) return; c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, b); c.closePath(); c.fill(); };
export const box = (c: C, x: number, y: number, w: number, h: number, r: number, col: string) => { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); };
export const inside = (c: C, path: () => void, draw: () => void) => { c.save(); c.beginPath(); path(); c.clip(); draw(); c.restore(); };
/** A dot that stretches along its way: a pill from where it was a moment ago to where it is. */
export const dash = (c: C, x0: number, y0: number, x: number, y: number, r: number, col: string) => { const d = Math.hypot(x - x0, y - y0); if (d < 1) return dot(c, x, y, r, col); const k = Math.min(1, d / 700), w = r * (1 - 0.45 * k); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = w * 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke(); };
/** The skin between two dots that are coming apart, so one becomes two as a drop does. */
export function skin(c: C, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, col: string, far = 2.6) {
  const d = Math.hypot(x2 - x1, y2 - y1), max = (r1 + r2) * far / 2; if (d < 1 || d > max || d <= Math.abs(r1 - r2)) return;
  let u1 = 0, u2 = 0; if (d < r1 + r2) { u1 = Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d)); u2 = Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d)); }
  const v = 0.5, a = Math.atan2(y2 - y1, x2 - x1), s = Math.acos((r1 - r2) / d), a1 = a + u1 + (s - u1) * v, b1 = a - u1 - (s - u1) * v, a2 = a + Math.PI - u2 - (Math.PI - u2 - s) * v, b2 = a - Math.PI + u2 + (Math.PI - u2 - s) * v;
  const p = (x: number, y: number, r: number, g: number) => [x + Math.cos(g) * r, y + Math.sin(g) * r] as const, P1 = p(x1, y1, r1, a1), Q1 = p(x1, y1, r1, b1), P2 = p(x2, y2, r2, a2), Q2 = p(x2, y2, r2, b2), h = Math.min(v * 2.4, Math.hypot(P1[0] - P2[0], P1[1] - P2[1]) / (r1 + r2)) * Math.min(1, (d * 2) / (r1 + r2));
  const h1 = p(P1[0], P1[1], r1 * h, a1 - Math.PI / 2), h2 = p(P2[0], P2[1], r2 * h, a2 + Math.PI / 2), h3 = p(Q2[0], Q2[1], r2 * h, b2 - Math.PI / 2), h4 = p(Q1[0], Q1[1], r1 * h, b1 + Math.PI / 2);
  c.fillStyle = col; c.beginPath(); c.moveTo(...P1); c.bezierCurveTo(...h1, ...h2, ...P2); c.lineTo(...Q2); c.bezierCurveTo(...h3, ...h4, ...Q1); c.closePath(); c.fill();
}

const face = (size: number, weight: number, brand = false) => `${brand ? 500 : weight} ${size}px ${brand ? 'Anek' : 'Inter'}`;
export const wide = (c: C, s: string, size: number, weight = 600, brand = false) => { c.font = face(size, weight, brand); c.letterSpacing = brand ? '0px' : `${(-0.025 * size).toFixed(2)}px`; return c.measureText(s).width; };
export const word = (c: C, s: string, x: number, y: number, size: number, col: string, { weight = 600, align = 'left' as CanvasTextAlign, brand = false } = {}) => { c.font = face(size, weight, brand); c.letterSpacing = brand ? '0px' : `${(-0.025 * size).toFixed(2)}px`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); };
type Say = { weight?: number; align?: 'left' | 'center' | 'right'; times?: number[]; step?: number; brand?: boolean };
/** Set by a film that asks for it (`soft`): words come and go whole, by a short rise and a fade, with no edge to cut them at. */
export const manner = { soft: false };
/** The soft way in and out: nothing is masked, so no stopped frame holds half a letter. Gone 0.24 s after `off`: start the next line later than that. */
const gently = (c: C, y: number, size: number, a: number, off: number, t: number, draw: (y: number) => void) => { const p = at(t, a, a + 0.34), q = at(t, off, off + 0.24); if (p <= 0 || q >= 1) return; c.save(); c.globalAlpha *= smooth(p) * (1 - smooth(q)); draw(y + size * 0.3 * (1 - out(p)) - size * 0.14 * smooth(q)); c.restore(); };
/** Draws a group as one thing at part strength, so nothing inside it shows through anything else. The drawing is given the sheet to draw on. */
const veils: OffscreenCanvas[] = []; let deep = 0;
export const veil = (c: C, a: number, draw: (c: C) => void) => { if (a <= 0.003) return; if (a >= 0.997) return draw(c); const { width: w, height: h } = c.canvas; let s = veils[deep]; if (!s || s.width !== w || s.height !== h) s = veils[deep] = new OffscreenCanvas(w, h); const l = s.getContext('2d') as unknown as C; l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, w, h); l.setTransform(c.getTransform()); deep++; draw(l); deep--; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha *= a; c.drawImage(s, 0, 0); c.restore(); };
/** A line of words, each rising from behind its own foot at its time, and leaving over its own head at `off`. */
export function say(c: C, s: string, x: number, y: number, size: number, col: string, on: number, off: number, t: number, { weight = 600, align = 'left', times, step = 0.055, brand }: Say = {}) {
  if (t < on || t > off + 0.45) return; const ws = s.split(' '), sp = wide(c, 'a a', size, weight, brand) - wide(c, 'aa', size, weight, brand), all = ws.map((w) => wide(c, w, size, weight, brand)), total = all.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let X = align === 'left' ? x : align === 'center' ? x - total / 2 : x - total;
  ws.forEach((w, i) => { const a = times?.[i] ?? on + i * step; if (manner.soft) { const left = X; gently(c, y, size, a, off, t, (Y) => word(c, w, left, Y, size, col, { weight, brand })); X += all[i] + sp; return; } const p = out(at(t, a, a + 0.42)), q = inn(at(t, off + i * 0.018, off + 0.26 + i * 0.018)); if (p > 0 && q < 1) inside(c, () => c.rect(X - size * 0.1, y - size * 0.98, all[i] + size * 0.2, size * 1.26), () => word(c, w, X, y + size * 1.15 * (1 - p) - size * 1.25 * q, size, col, { weight, brand })); X += all[i] + sp; });
}
/** A figure whose digits each keep one width, so it does not shake as it runs. */
export function fig(c: C, s: string, x: number, y: number, size: number, col: string, { weight = 600, align = 'left' as 'left' | 'center' | 'right', run = true } = {}) {
  if (!run) { word(c, s, x, y, size, col, { weight, align }); return wide(c, s, size, weight); } // a figure that stands still is set as words are, with no gap beside its 1s
  const d = wide(c, '0', size, weight), each = [...s].map((g) => (/\d/.test(g) ? d : wide(c, g, size, weight))), total = each.reduce((a, b) => a + b, 0); let X = align === 'left' ? x : align === 'center' ? x - total / 2 : x - total;
  [...s].forEach((g, i) => { word(c, g, X + each[i] / 2, y, size, col, { weight, align: 'center' }); X += each[i]; }); return total;
}
/** A figure coming up from behind its foot and leaving over its head, as the words do. */
export const show = (c: C, s: string, x: number, y: number, size: number, col: string, on: number, off: number, t: number, o: Parameters<typeof fig>[6] = {}) => { if (t < on || t > off + 0.3) return; if (manner.soft) return gently(c, y, size, on, off, t, (Y) => { fig(c, s, x, Y, size, col, o); }); const p = out(at(t, on, on + 0.42)), q = inn(at(t, off, off + 0.26)); inside(c, () => c.rect(0 - 4000, y - size * 0.98, 9000, size * 1.26), () => fig(c, s, x, y + size * 1.15 * (1 - p) - size * 1.25 * q, size, col, o)); };
export const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
/** The sparse specks of home's own ground, drifting. */
export function specks(c: C, t: number, col: string, a = 1) { for (let i = 0; i < 90; i++) { const z = 0.4 + rnd(i) * 0.6, x = (rnd(i + 200) * 1700 + t * 7 * z) % 1700 - 50, y = (rnd(i + 400) * 1000 - t * 4 * z + 4000) % 1000 - 50; c.globalAlpha = a * (0.25 + 0.4 * rnd(i + 600)); dot(c, x, y, 1.1 + 1.5 * rnd(i + 800), col); } c.globalAlpha = 1; }
