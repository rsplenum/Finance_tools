/** Words, figures, bars and seams turned into stitches. */
import type { Stitch } from './gl';
export const INK = { cream: '#f2e6cf', red: '#c2232b', navy: '#1d2c55', gold: '#e0a024', leaf: '#3f8f5a', blue: '#2f62b8', white: '#fbf6ea', sky: '#9cc3e6' };
export const FACE = 'Anek';
let pad: CanvasRenderingContext2D | null = null;
const ctx = () => pad ??= Object.assign(document.createElement('canvas'), { width: 400, height: 400 }).getContext('2d', { willReadFrequently: true })!;
const glyphs = new Map<string, { x0: number; y0: number; spans: [number, number, number, number][] }>();
/** One letter at a size, as satin stitches: each row across the letter is a thread, and a long row is broken like brickwork. */
function glyph(ch: string, size: number, weight: number, pitch: number, face: string): [number, number, number, number][] {
  const key = `${ch}|${size}|${weight}|${pitch}|${face}`, had = glyphs.get(key); if (had) return had.spans;
  const c = ctx(), px = 4 / pitch, S = Math.ceil(size * px * 1.9), ang = -0.16; if (c.canvas.width < S) c.canvas.width = c.canvas.height = S;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.translate(S * 0.3, S * 0.68); c.rotate(ang); c.font = `${weight} ${size * px}px ${face}`; c.fillStyle = '#000'; c.fillText(ch, 0, 0);
  const d = c.getImageData(0, 0, S, S).data, spans: [number, number, number, number][] = [], ca = Math.cos(-ang), sa = Math.sin(-ang), most = Math.max(0.34, size * 0.45);
  const back = (x: number, y: number): [number, number] => { const a = (x - S * 0.3) / px, b = (y - S * 0.68) / px; return [a * ca - b * sa, -(a * sa + b * ca)]; };
  for (let y = 2, row = 0; y < S; y += 4, row++) { let from = -1; for (let x = 0; x <= S; x++) { const on = x < S && d[(y * S + x) * 4 + 3]! > 127; if (on && from < 0) from = x; if (!on && from >= 0) { const len = (x - from) / px; if (len > pitch * 0.9) { const n = Math.max(1, Math.round(len / most)), off = n > 1 ? ((row % 3) - 1) * 0.25 : 0, cut = [0]; for (let i = 1; i < n; i++) cut.push((i + off) / n); cut.push(1); for (let i = 0; i < n; i++) { const a = back(from + (x - from) * cut[i]!, y), b = back(from + (x - from) * cut[i + 1]!, y); spans.push(row % 2 ? [b[0], b[1], a[0], a[1]] : [a[0], a[1], b[0], b[1]]); } } from = -1; } } }
  glyphs.set(key, { x0: 0, y0: 0, spans }); return spans;
}
export function width(text: string, size: number, weight = 600, face = FACE): number { const c = ctx(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `${weight} 100px ${face}`; return c.measureText(text).width * size / 100; }
export interface WordsOpt { size: number; c: string; at: number; dur?: number; out?: number; weight?: number; align?: 'left' | 'right' | 'center'; pitch?: number; face?: string; up?: number; bar?: [number, number, number] }
/** A line of sewn words; x, y is the start of its base line. */
export function words(text: string, x: number, y: number, o: WordsOpt): Stitch[] {
  const wt = o.weight ?? 600, face = o.face ?? FACE, pitch = o.pitch ?? Math.max(0.021, o.size * 0.031), W = width(text, o.size, wt, face), x0 = o.align === 'right' ? x - W : o.align === 'center' ? x - W / 2 : x, out: Stitch[] = [];
  let all = 0; const parts = [...text].map((ch, i) => { const s = ch === ' ' ? [] : glyph(ch, o.size, wt, pitch, face); all += s.length; return { s, dx: width([...text].slice(0, i).join(''), o.size, wt, face) }; });
  let k = 0; const dur = o.dur ?? 1; for (const p of parts) for (const s of p.s) out.push({ ax: x0 + p.dx + s[0], ay: y + s[1], bx: x0 + p.dx + s[2], by: y + s[3], w: pitch * 1.34, c: o.c, at: o.at + dur * (k++ / Math.max(1, all)), up: o.up ?? 0.55, ...(o.out === undefined ? {} : { out: o.out }) });
  if (out[0]) out[0] = { ...out[0], txt: { text, x0, x1: x0 + W, y0: y - o.size * 0.08, y1: y + o.size * 0.72, at: o.at, end: o.at + dur, ...(o.bar ? { bar: o.bar } : {}), ...(o.out === undefined ? {} : { out: o.out }) } };
  return out;
}
/** A running stitch along a line of points: on top, under, on top. */
export function running(pts: [number, number][], o: { c: string; w: number; on: number; off: number; at: (u: number) => number; out?: number; dz?: number }): Stitch[] {
  const seg: number[] = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])); const L = seg[seg.length - 1]!, out: Stitch[] = [];
  const P = (s: number): [number, number] => { let i = 1; while (i < pts.length - 1 && seg[i]! < s) i++; const k = (s - seg[i - 1]!) / Math.max(1e-6, seg[i]! - seg[i - 1]!); return [pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * k, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * k]; };
  for (let s = 0; s < L - o.on * 0.5; s += o.on + o.off) { const a = P(s), b = P(Math.min(L, s + o.on)); out.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], w: o.w, c: o.c, at: o.at(s / L), up: 0.9, ...(o.out === undefined ? {} : { out: o.out }), ...(o.dz ? { dz: o.dz } : {}) }); }
  return out;
}
/** A solid block of satin: a bar of a chart. Threads run across it. */
export function block(x: number, y: number, w: number, h: number, o: { c: string; at: number; dur: number; out?: number; pitch?: number; up?: boolean; tilt?: number }): Stitch[] {
  const p = o.pitch ?? 0.055, out: Stitch[] = [], n = Math.max(1, Math.round(h / p)), cols = Math.max(1, Math.round(w / 0.62));
  for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) { const yy = y + (i + 0.5) * h / n, off = cols > 1 ? ((i % 3) - 1) * 0.2 * w / cols : 0, a = x + j * w / cols + (j ? off : 0), b = x + (j + 1) * w / cols + (j < cols - 1 ? off : 0), t = o.tilt ?? 0.03; out.push({ ax: a, ay: yy, bx: b, by: yy + t, w: p * 1.25, c: o.c, at: o.at + o.dur * i / n, up: 0.5, ...(o.out === undefined ? {} : { out: o.out }) }); }
  return out;
}
/** A zigzag that joins two edges. */
export function zigzag(ax: number, ay: number, bx: number, by: number, o: { c: string; w?: number; reach?: number; step?: number; at: (u: number) => number; out?: number }): Stitch[] {
  const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, r = o.reach ?? 0.2, st = o.step ?? 0.21, out: Stitch[] = []; let side = 1;
  for (let s = 0; s < L; s += st) { const e = Math.min(L, s + st), p = (q: number, k: number): [number, number] => [ax + dx * q - dy * r * k, ay + dy * q + dx * r * k], a = p(s, side), b = p(e, -side); out.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], w: o.w ?? 0.085, c: o.c, at: o.at(s / L), up: 0.9, dz: 0.02, ...(o.out === undefined ? {} : { out: o.out }) }); side = -side; }
  return out;
}
