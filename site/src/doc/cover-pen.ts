/**
 * The cover engine's pen (REV43b, D-UX-437): paths in PDF points on A4, y down from the page's top, built under a
 * transform, so a motif drawn once in a 100-unit box can stand at any size, place and turn. Pure geometry: the PDF
 * (layout.ts) and the page's paper (Paper.tsx, on a canvas) draw the same marks.
 */

/** An ink: a colour of the trade's own, or a token each paper maps to its own (the PDF's, the page's light or dark). */
export type Ink = `#${string}` | 'ink' | 'paper' | 'navy' | 'marigold';
export type Cmd = ['M', number, number] | ['L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];
export interface Shape { d: Cmd[]; fill?: Ink; stroke?: Ink; w?: number }
/** What is drawn inside `clip` only (a face's hatching, a region of the page). */
export interface Clip { clip: Cmd[]; items: Item[] }
export type Item = Shape | Clip;
export interface Box { x: number; y: number; w: number; h: number }

export const PAGE = { w: 595.28, h: 841.89 } as const;
const K = 0.5523;
type M6 = [number, number, number, number, number, number];

/** A repeatable random (mulberry32 on the words' hash): the same cover every time it is drawn. */
export function random(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  // Mixed once more (murmur3's finish), so words that share a long start still part at the first draw.
  a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); a = (a ^ (a >>> 16)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The bounds of a path's points (its curves' handles included: a little wide, never short). */
export function boundsOf(d: Cmd[]): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of d) for (let i = 1; i + 1 < c.length; i += 2) {
    const x = c[i] as number, y = c[i + 1] as number;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** A pen with a transform, building shapes in page points. */
export class Pen {
  out: Item[] = [];
  private m: M6 = [1, 0, 0, 1, 0, 0];
  private stack: M6[] = [];
  private d: Cmd[] = [];
  /** Draw every outline a second time a little off its line: the hand of the line cover. */
  sketch = false;
  private rnd: () => number;
  constructor(seed: string) { this.rnd = random(seed); }
  r(a = 0, b = 1) { return a + (b - a) * this.rnd(); }
  int(a: number, b: number) { return Math.floor(this.r(a, b + 1 - 1e-9)); }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.rnd() * xs.length) % xs.length]; }
  shuffle<T>(xs: readonly T[]): T[] { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  save() { this.stack.push([...this.m] as M6); return this; }
  restore() { this.m = this.stack.pop() ?? [1, 0, 0, 1, 0, 0]; return this; }
  at(x: number, y: number, rot = 0, s = 1) { this.translate(x, y); if (rot) this.rotate(rot); if (s !== 1) this.scale(s); return this; }
  translate(x: number, y: number) { const [a, b, c, d, e, f] = this.m; this.m = [a, b, c, d, a * x + c * y + e, b * x + d * y + f]; }
  rotate(t: number) { const [a, b, c, d, e, f] = this.m, cs = Math.cos(t), sn = Math.sin(t); this.m = [a * cs + c * sn, b * cs + d * sn, -a * sn + c * cs, -b * sn + d * cs, e, f]; }
  scale(s: number, t = s) { const [a, b, c, d, e, f] = this.m; this.m = [a * s, b * s, c * t, d * t, e, f]; }
  /** How many points one unit of the pen's own space is. */
  get k() { const [a, b, c, d] = this.m; return Math.sqrt(Math.abs(a * d - b * c)); }
  private p(x: number, y: number): [number, number] { const [a, b, c, d, e, f] = this.m; return [a * x + c * y + e, b * x + d * y + f]; }
  M(x: number, y: number) { this.d.push(['M', ...this.p(x, y)]); return this; }
  L(x: number, y: number) { this.d.push(['L', ...this.p(x, y)]); return this; }
  C(a: number, b: number, c: number, d: number, x: number, y: number) { this.d.push(['C', ...this.p(a, b), ...this.p(c, d), ...this.p(x, y)]); return this; }
  Z() { this.d.push(['Z']); return this; }
  ellipse(cx: number, cy: number, rx: number, ry: number) {
    return this.M(cx + rx, cy).C(cx + rx, cy + ry * K, cx + rx * K, cy + ry, cx, cy + ry).C(cx - rx * K, cy + ry, cx - rx, cy + ry * K, cx - rx, cy)
      .C(cx - rx, cy - ry * K, cx - rx * K, cy - ry, cx, cy - ry).C(cx + rx * K, cy - ry, cx + rx, cy - ry * K, cx + rx, cy).Z();
  }
  circle(cx: number, cy: number, r: number) { return this.ellipse(cx, cy, r, r); }
  rect(x: number, y: number, w: number, h: number) { return this.M(x, y).L(x + w, y).L(x + w, y + h).L(x, y + h).Z(); }
  /** A rectangle with round corners of radius `r`. */
  rrect(x: number, y: number, w: number, h: number, r: number) {
    r = Math.min(r, w / 2, h / 2);
    const k = r * (1 - K);
    return this.M(x + r, y).L(x + w - r, y).C(x + w - k, y, x + w, y + k, x + w, y + r).L(x + w, y + h - r).C(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h)
      .L(x + r, y + h).C(x + k, y + h, x, y + h - k, x, y + h - r).L(x, y + r).C(x, y + k, x + k, y, x + r, y).Z();
  }
  poly(pts: [number, number][], close = true) { pts.forEach(([x, y], i) => (i ? this.L(x, y) : this.M(x, y))); return close ? this.Z() : this; }
  /** A circular arc from angle `a0` to `a1` (radians, clockwise on the page as y runs down); `move` starts a new path there. */
  arc(cx: number, cy: number, r: number, a0: number, a1: number, move = true) {
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2))), da = (a1 - a0) / n, t = (4 / 3) * Math.tan(da / 4);
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    if (move) this.M(x0, y0); else this.L(x0, y0);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * da, b = a + da;
      this.C(cx + r * (Math.cos(a) - t * Math.sin(a)), cy + r * (Math.sin(a) + t * Math.cos(a)),
        cx + r * (Math.cos(b) + t * Math.sin(b)), cy + r * (Math.sin(b) - t * Math.cos(b)), cx + r * Math.cos(b), cy + r * Math.sin(b));
    }
    return this;
  }
  private take() { const d = this.d; this.d = []; return d; }
  fill(ink: Ink) { this.out.push({ d: this.take(), fill: ink }); return this; }
  /** A line `w` units of the pen's own space wide (never under 0.75 pt, which fades out in print). */
  stroke(ink: Ink, w: number) { return this.strokePt(ink, w * this.k); }
  /** A line `w` points wide, whatever the pen's scale. */
  strokePt(ink: Ink, w: number) {
    const d = this.take(), width = Math.max(0.75, w);
    this.out.push({ d, stroke: ink, w: width });
    if (this.sketch && d.length > 1) this.out.push({ d: this.jitter(d), stroke: ink, w: Math.max(0.75, width * 0.55) });
    return this;
  }
  /** A face: filled, edged `w` points, and with `hatch` (an angle on the page), ruled inside at `gap` points. */
  face(fill: Ink, edge: Ink, w: number, hatch?: number, gap = 3.4) {
    const d = this.take(), width = Math.max(0.75, w);
    this.out.push({ d, fill, stroke: edge, w: width });
    if (hatch !== undefined) {
      const b = boundsOf(d), cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = Math.hypot(b.w, b.h) / 2 + gap, cs = Math.cos(hatch), sn = Math.sin(hatch);
      const lines: Cmd[] = [];
      for (let t = -R + gap / 2; t <= R; t += gap) lines.push(['M', cx - cs * R - sn * t, cy - sn * R + cs * t], ['L', cx + cs * R - sn * t, cy + sn * R + cs * t]);
      this.out.push({ clip: d, items: [{ d: lines, stroke: edge, w: 0.75 }] });
    }
    if (this.sketch && d.length > 1) this.out.push({ d: this.jitter(d), stroke: edge, w: Math.max(0.75, width * 0.55) });
    return this;
  }
  /** Draw `draw`'s shapes inside the path built so far. */
  clip(draw: () => void) {
    const clip = this.take(), held = this.out;
    this.out = [];
    draw();
    held.push({ clip, items: this.out });
    this.out = held;
    return this;
  }
  private jitter(d: Cmd[]): Cmd[] {
    const j = () => this.r(-0.7, 0.7);
    return d.map((c) => (c[0] === 'Z' ? c : c[0] === 'C' ? ['C', c[1] + j(), c[2] + j(), c[3] + j(), c[4] + j(), c[5] + j(), c[6] + j()] : [c[0], c[1] + j(), c[2] + j()]) as Cmd);
  }
}

/**
 * How a motif is painted. Each motif names the role of each of its parts, never a colour:
 * `colour`, each role in the trade's own colour; `mono`, every part in one ink over its ground, the lines between parts
 * cut through in the ground (a printed repeat, tone on tone); `line`, paper faces edged in ink, the deep ones hatched,
 * so a black-and-white print loses nothing; `plain`, the same in the paper's navy, the accent parts in marigold.
 */
export type Mode = 'colour' | 'mono' | 'line' | 'plain';
export type Role = 'deep' | 'tone' | 'soft' | 'accent' | 'ground';
export interface Palette { deep: Ink; tone: Ink; soft: Ink; accent: Ink; pale: Ink }

export class Kit {
  constructor(readonly p: Pen, readonly mode: Mode, readonly pal: Palette, readonly ground: Ink, readonly mono: Ink = pal.tone) {}
  /** The edge of a line drawing: heavier as the motif grows, within a printable range. */
  private get edge() { return Math.min(2.2, Math.max(0.85, 0.35 + 0.85 * Math.sqrt(this.p.k))); }
  private of(role: Role): Ink {
    if (role === 'ground') return this.mode === 'line' || this.mode === 'plain' ? 'paper' : this.ground;
    if (this.mode === 'colour') return this.pal[role];
    if (this.mode === 'mono') return this.mono;
    return this.mode === 'plain' && role === 'accent' ? 'marigold' : 'paper';
  }
  /** Fill the path built so far as a part in `role`. */
  f(role: Role) {
    const { p } = this;
    if (this.mode === 'colour' || this.mode === 'mono') return p.fill(this.of(role));
    const ink: Ink = this.mode === 'plain' ? 'navy' : 'ink';
    return p.face(this.of(role), ink, this.edge, this.mode === 'line' && role === 'deep' ? -0.8 : undefined);
  }
  /** A free line of the motif (a stalk, a handle, steam), `w` units wide. */
  s(role: Role, w: number) {
    const { p } = this;
    if (this.mode === 'colour' || this.mode === 'mono') return p.stroke(this.of(role), w);
    const ink: Ink = this.mode === 'plain' ? (role === 'accent' ? 'marigold' : 'navy') : 'ink';
    return p.strokePt(ink, Math.min(this.edge * 1.6, w * p.k));
  }
  /** A line cut into a part (a seam, a crease, a ring): in the ground's ink on a one-ink repeat, so it still reads. */
  cut(role: Role, w: number) {
    const { p } = this;
    if (this.mode === 'colour') return p.stroke(this.of(role), w);
    if (this.mode === 'mono') return p.stroke(this.ground, w);
    return p.strokePt(this.mode === 'plain' ? 'navy' : 'ink', Math.min(this.edge * 0.8, Math.max(0.75, w * p.k * 0.6)));
  }
  /** A small solid mark on a part (a seed, a dot, a hole's shadow). */
  dot(role: Role) {
    const { p } = this;
    if (this.mode === 'colour') return p.fill(this.of(role));
    if (this.mode === 'mono') return p.fill(this.ground);
    return p.fill(this.mode === 'plain' ? (role === 'accent' ? 'marigold' : 'navy') : 'ink');
  }
}

/** A motif: a small drawing in a 100-unit box centred on the pen's origin, its parts named by role. */
export type Motif = (k: Kit) => void;
