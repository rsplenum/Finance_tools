/**
 * The cover's drawing (COVER1, D-UX-437, REVIEW.md "The plan" 4): what the business makes, drawn in code, in three ways:
 * `colour`, the trade's own motifs at full strength across the top of the page; `line`, the same things drawn in ink and
 * hatching, so a black-and-white print loses nothing; `minimal`, one small emblem and a lot of white. No figure is ever
 * drawn: the cover never repeats At a glance.
 *
 * Pure geometry, as glance.ts: the marks in PDF points on A4, y down from the page's top, the same for the PDF
 * (layout.ts) and the page's paper (Paper.tsx, on a canvas), so the page shows the paper itself. The trade comes from the
 * borrower's own words for what they make (`tradeOf`), and is drawn only once they tap a cover that shows it.
 */

/** The three covers, in the order offered. */
export type CoverStyle = 'colour' | 'line' | 'minimal';
export const COVER_STYLES: { id: CoverStyle; label: string; hint: string }[] = [
  { id: 'colour', label: 'Colour', hint: 'What you make, in full colour' },
  { id: 'line', label: 'Line', hint: 'Drawn in ink: prints as well in black and white' },
  { id: 'minimal', label: 'Plain', hint: 'One small mark and the name' },
];

/** The trades drawn so far (three or four first, then more): each a set of motifs. */
export type Trade = 'food' | 'packaging' | 'textiles' | 'metal';
export const TRADES: { id: Trade; label: string; words: RegExp }[] = [
  { id: 'food', label: 'Food and grain', words: /\b(food|snack|namkeen|farsan|chips|wafer|bakery|bakeries|biscuit|bread|cake|rusk|toast|flour|atta|besan|maida|chakki|(?:flour|rice|dal|atta|oil|spice|besan) ?mill|grain|wheat|rice|paddy|pulses\b|dal\b|dhal|lentil|gram|millet|spice|masala|chilli|chili|turmeric|haldi|papad|pickle|achar|sweet|mithai|namkin|poha|murmura|roast|cereal|food ?processing|ready ?to ?eat|noodle|pasta|jaggery|gur\b|sugar|confection|dry ?fruit|nuts?\b|cashew|peanut|groundnut|soya|edible)\w*/i },
  { id: 'packaging', label: 'Boxes and packaging', words: /\b(corrugat|carton|box(?:es)?\b|packag|packing|paper ?bag|kraft|duplex board|paperboard|board ?box|mono ?carton|label|pouch|sack|bag making)\w*/i },
  { id: 'textiles', label: 'Cloth and garments', words: /\b(textile|garment|apparel|cloth|fabric(?!at)|weav|loom|handloom|powerloom|spinning|yarn|thread|knit|hosiery|tailor|stitch|sewing|embroider|saree|sari|kurti|kurta|dress(?:es)?\b|dress ?material|shirt|uniform|denim|cotton|silk|wool|linen|dyeing|printing on fabric|readymade|boutique|bedsheet|towel|laundry|dry ?clean)\w*/i },
  { id: 'metal', label: 'Metal and engineering', words: /\b(metal|steel|iron|alumin|brass|copper|fabricat|weld|machin|cnc|lathe|turning|forging|forge|casting|foundry|engineering|fastener|bolt|nut ?bolt|screw|gear|sheet ?metal|grill|gate|utensil|tool ?room|dies?\b|mould|mold|spare|auto ?part|component|pipe|tube|wires?\b|wire ?drawing|rolling ?mill|re-?rolling)\w*/i },
];
export const tradeLabel = (t: Trade) => TRADES.find((x) => x.id === t)?.label ?? t;

/** The trade the borrower's own words name, the first words that name one deciding (what the business does, then its
 * products); none when no trade drawn so far fits. Never a guess past the words: the borrower confirms it with a tap. */
export function tradeOf(words: string[]): Trade | undefined {
  for (const w of words) {
    const hits = TRADES.filter((t) => t.words.test(w));
    // "Corrugated boxes for food" names packaging, not food: a word of making beats a word of what it is made for.
    if (hits.length) return (hits.find((t) => t.id !== 'food') ?? hits[0]).id;
  }
  return undefined;
}

/** An ink: a colour of the trade's own, or a token each paper maps to its own (the PDF's, the page's light or dark). */
export type Ink = `#${string}` | 'ink' | 'paper' | 'navy' | 'marigold';
export type Cmd = ['M', number, number] | ['L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];
export interface Shape { d: Cmd[]; fill?: Ink; stroke?: Ink; w?: number }
/** What is drawn inside `clip` only (a face's hatching, the colour panel's edge). */
export interface Clip { clip: Cmd[]; items: Item[] }
export type Item = Shape | Clip;
export interface Box { x: number; y: number; w: number; h: number }

/** Where each cover's drawing sits on the page, and where its words start (the kicker's baseline, from the top). */
export const FRAMES: Record<CoverStyle, { box: Box; top: number; band: boolean }> = {
  colour: { box: { x: 0, y: 0, w: 595.28, h: 360 }, top: 412, band: false },
  line: { box: { x: 42, y: 56, w: 511.28, h: 290 }, top: 400, band: true },
  minimal: { box: { x: 42, y: 84, w: 104, h: 104 }, top: 248, band: true },
};

const K = 0.5523;
type M6 = [number, number, number, number, number, number];

/** A pen with a transform, building shapes in page points. */
class Pen {
  out: Item[] = [];
  private m: M6 = [1, 0, 0, 1, 0, 0];
  private stack: M6[] = [];
  private d: Cmd[] = [];
  /** Draw every outline a second time a little off its line: the hand of the line cover. */
  sketch = false;
  private rnd: () => number;
  constructor(seed: string) { this.rnd = random(seed); }
  r(a = 0, b = 1) { return a + (b - a) * this.rnd(); }
  save() { this.stack.push([...this.m] as M6); return this; }
  restore() { this.m = this.stack.pop() ?? [1, 0, 0, 1, 0, 0]; return this; }
  at(x: number, y: number, rot = 0, s = 1) { this.translate(x, y); if (rot) this.rotate(rot); if (s !== 1) this.scale(s); return this; }
  translate(x: number, y: number) { const [a, b, c, d, e, f] = this.m; this.m = [a, b, c, d, a * x + c * y + e, b * x + d * y + f]; }
  rotate(t: number) { const [a, b, c, d, e, f] = this.m, cs = Math.cos(t), sn = Math.sin(t); this.m = [a * cs + c * sn, b * cs + d * sn, -a * sn + c * cs, -b * sn + d * cs, e, f]; }
  scale(s: number, t = s) { const [a, b, c, d, e, f] = this.m; this.m = [a * s, b * s, c * t, d * t, e, f]; }
  private get k() { const [a, b, c, d] = this.m; return Math.sqrt(Math.abs(a * d - b * c)); }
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
  poly(pts: [number, number][], close = true) { pts.forEach(([x, y], i) => (i ? this.L(x, y) : this.M(x, y))); return close ? this.Z() : this; }
  private take() { const d = this.d; this.d = []; return d; }
  fill(ink: Ink) { this.out.push({ d: this.take(), fill: ink }); return this; }
  stroke(ink: Ink, w: number) {
    const d = this.take(), width = Math.max(0.75, w * this.k);
    this.out.push({ d, stroke: ink, w: width });
    if (this.sketch && d.length > 1) this.out.push({ d: this.jitter(d), stroke: ink, w: Math.max(0.75, width * 0.55) });
    return this;
  }
  both(fill: Ink, ink: Ink, w: number) {
    const d = this.take(), width = Math.max(0.75, w * this.k);
    this.out.push({ d, fill, stroke: ink, w: width });
    if (this.sketch && d.length > 1) this.out.push({ d: this.jitter(d), stroke: ink, w: Math.max(0.75, width * 0.55) });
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
  /** Lines `gap` apart at `angle` across a box (in the pen's own space), for hatching inside a clip. */
  hatch(x: number, y: number, w: number, h: number, gap: number, angle: number, ink: Ink = 'ink', width = 0.75) {
    const cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2 + gap, cs = Math.cos(angle), sn = Math.sin(angle);
    for (let t = -R; t <= R; t += gap) this.M(cx - cs * R - sn * t, cy - sn * R + cs * t).L(cx + cs * R - sn * t, cy + sn * R + cs * t);
    return this.stroke(ink, width);
  }
  private jitter(d: Cmd[]): Cmd[] {
    const j = () => this.r(-0.8, 0.8);
    return d.map((c) => (c[0] === 'Z' ? c : c[0] === 'C' ? ['C', c[1] + j(), c[2] + j(), c[3] + j(), c[4] + j(), c[5] + j(), c[6] + j()] : [c[0], c[1] + j(), c[2] + j()]) as Cmd);
  }
}

/** A repeatable random (mulberry32 on the words' hash): the same cover every time it is drawn. */
function random(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How a motif is painted: in colour, in ink over paper, or in the plain cover's navy and marigold. */
interface Look { line: boolean; fill: (c: Ink) => Ink; edge: Ink; w: number }
const COLOUR: Look = { line: false, fill: (c) => c, edge: 'ink', w: 0 };
/** A colour of the trade mixed with white by `t`: a sheen, solid, so the PDF needs no transparency. */
const lighten = (c: Ink, t: number): Ink => (c.startsWith('#') ? `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) + (255 - parseInt(c.slice(i, i + 2), 16)) * t).toString(16).padStart(2, '0')).join('')}` as Ink : c);
const LINE: Look = { line: true, fill: () => 'paper', edge: 'ink', w: 1.3 };
const PLAIN: Look = { line: true, fill: () => 'paper', edge: 'navy', w: 1.4 };
const paint = (p: Pen, look: Look, colour: Ink, w = look.w) => (look.line ? p.both(look.fill(colour), look.edge, w) : p.fill(colour));

// ---- Food and grain ----

function grain(p: Pen, look: Look, x: number, y: number, len: number, rot: number, body: Ink, crease?: Ink) {
  p.save().at(x, y, rot);
  p.ellipse(0, 0, len / 2, len * 0.21);
  paint(p, look, body, look.w * 0.75);
  if (crease) p.M(-len * 0.3, 0).C(-len * 0.1, len * 0.06, len * 0.1, len * 0.06, len * 0.3, 0).stroke(look.line ? look.edge : crease, Math.max(0.75, len * 0.05));
  p.restore();
}

/** An ear of wheat standing on its stalk's foot at (x, y), leaning `rot` from upright. */
function wheat(p: Pen, look: Look, x: number, y: number, len: number, rot: number, body: Ink, stalk: Ink, awns = true) {
  p.save().at(x, y, rot);
  p.M(0, 0).C(len * 0.04, -len * 0.35, -len * 0.03, -len * 0.7, 0, -len * 0.86).stroke(look.line ? look.edge : stalk, look.line ? look.w : Math.max(1, len * 0.012));
  const n = 7, g = len * 0.12;
  for (let i = 0; i < n; i++) {
    const t = 0.44 + i * 0.068, gl = g * (1 - i * 0.055), yy = -len * t;
    for (const side of [-1, 1]) {
      const a = -Math.PI / 2 + side * 0.5, gx = side * gl * 0.26;
      if (awns) {
        const ax = gx + Math.cos(a) * gl * 0.55, ay = yy + Math.sin(a) * gl * 0.55;
        p.M(ax, ay).L(ax + Math.cos(a - side * 0.18) * len * 0.17, ay + Math.sin(a - side * 0.18) * len * 0.17).stroke(look.line ? look.edge : stalk, look.line ? 0.75 : Math.max(0.75, len * 0.005));
      }
      grain(p, look, gx, yy, gl, a, body, look.line ? undefined : stalk);
    }
  }
  grain(p, look, 0, -len * 0.95, g * 0.8, -Math.PI / 2, body, look.line ? undefined : stalk);
  if (awns) p.M(0, -len * 0.99).L(0, -len * 1.14).stroke(look.line ? look.edge : stalk, look.line ? 0.75 : Math.max(0.75, len * 0.005));
  p.restore();
}

/** A chilli lying from its cap at (x, y) towards `rot`. */
function chilli(p: Pen, look: Look, x: number, y: number, len: number, rot: number, body: Ink, cap: Ink) {
  const w = len * 0.13;
  p.save().at(x, y, rot);
  p.M(0, -w).C(len * 0.4, -w * 1.35, len * 0.82, -w * 0.2, len, len * 0.26).C(len * 0.8, len * 0.1, len * 0.42, w * 1.45, 0, w).Z();
  paint(p, look, body);
  if (look.line) p.M(len * 0.12, -w * 0.45).C(len * 0.4, -w * 0.75, len * 0.65, -w * 0.25, len * 0.84, len * 0.1).stroke(look.edge, 0.75);
  else p.M(len * 0.14, -w * 0.5).C(len * 0.4, -w * 0.8, len * 0.62, -w * 0.4, len * 0.78, 0).stroke(lighten(body, 0.3), Math.max(1, w * 0.22));
  p.M(w * 0.5, -w * 1.15).C(w * 0.1, -w * 0.5, w * 0.1, w * 0.5, w * 0.5, w * 1.15).L(-w * 0.35, w * 0.9).C(-w * 0.6, w * 0.3, -w * 0.6, -w * 0.3, -w * 0.35, -w * 0.9).Z();
  paint(p, look, cap);
  p.M(-w * 0.4, 0).C(-w * 1.2, -w * 0.1, -w * 1.6, -w * 1.1, -w * 1.2, -w * 2.1).stroke(look.line ? look.edge : cap, look.line ? look.w * 1.4 : w * 0.38);
  p.restore();
}

/** A bowl heaped with grain, its rim's middle at (cx, cy). */
function bowl(p: Pen, look: Look, cx: number, cy: number, w: number, body: Ink, rim: Ink, heap: Ink, crease: Ink) {
  // The heap first, behind the rim: rows of grain, the back rows drawn first.
  const gl = w * 0.115;
  for (let r = 3; r >= 0; r--) {
    const span = w * (0.9 - r * 0.22), n = Math.max(2, Math.floor(span / (gl * 0.78))), yy = cy - 2 - r * gl * 0.62;
    for (let i = 0; i < n; i++) grain(p, look, cx - span / 2 + (i + 0.5) * (span / n) + p.r(-1.5, 1.5), yy + p.r(-1.5, 1.5), gl, p.r(-0.9, 0.9) + (i % 2 ? 0.4 : -0.4), heap, look.line ? undefined : crease);
  }
  p.M(cx - w / 2, cy).C(cx - w / 2, cy + w * 0.44, cx + w / 2, cy + w * 0.44, cx + w / 2, cy).Z();
  paint(p, look, body, look.w * 1.2);
  if (look.line) p.save().M(cx - w / 2, cy).C(cx - w / 2, cy + w * 0.44, cx + w / 2, cy + w * 0.44, cx + w / 2, cy).Z().clip(() => p.hatch(cx - w / 2, cy, w, w * 0.4, 4.5, -0.7)).restore();
  else p.M(cx - w * 0.36, cy + w * 0.08).C(cx - w * 0.3, cy + w * 0.22, cx - w * 0.12, cy + w * 0.29, cx + w * 0.04, cy + w * 0.3).stroke(lighten(body, 0.22), w * 0.03);
  p.ellipse(cx, cy, w / 2, w * 0.06);
  paint(p, look, rim, look.w);
}

function food(p: Pen, style: CoverStyle) {
  if (style === 'colour') {
    p.rect(0, 0, 595.28, 360).fill('#F5E4BE');
    for (let i = 0; i < 70; i++) grain(p, COLOUR, p.r(0, 595), p.r(0, 360), p.r(9, 14), p.r(0, Math.PI), '#EAD29C');
    p.circle(420, 150, 138).fill('#EDB040');
    p.circle(420, 150, 104).fill('#F2C25A');
    const ears = 7;
    for (let i = 0; i < ears; i++) {
      const a = -0.72 + (1.44 * i) / (ears - 1);
      wheat(p, COLOUR, 300, 390, 290 + p.r(-12, 12), a, i % 2 ? '#B9832B' : '#D69A35', '#7A4A1C');
    }
    bowl(p, COLOUR, 300, 268, 252, '#8E2420', '#B8352B', '#F6DC8E', '#A87628');
    chilli(p, COLOUR, 70, 318, 128, -0.28, '#C9262C', '#3E7A35');
    chilli(p, COLOUR, 118, 348, 104, 0.12, '#DD3B2A', '#3E7A35');
    chilli(p, COLOUR, 548, 300, 118, Math.PI + 0.32, '#C9262C', '#3E7A35');
    for (const [x, y] of [[440, 345], [452, 352], [462, 342], [176, 300], [168, 310]]) p.circle(x, y, 4.2).fill('#3A271B');
  } else if (style === 'line') {
    p.sketch = true;
    p.M(18, 270).L(493, 270).stroke('ink', 1);
    for (const [a, l] of [[-0.42, 236], [-0.14, 262], [0.16, 250], [0.44, 226]] as const) wheat(p, LINE, 255, 250, l, a, 'paper', 'ink');
    bowl(p, LINE, 255, 214, 214, 'paper', 'paper', 'paper', 'ink');
    chilli(p, LINE, 54, 250, 118, -0.12, 'paper', 'paper');
    chilli(p, LINE, 462, 236, 104, Math.PI + 0.36, 'paper', 'paper');
  } else {
    for (const a of [-0.36, 0.36]) wheat(p, PLAIN, 36, 70, 52, a, 'paper', 'navy', false);
    wheat(p, { ...PLAIN, fill: (c) => c }, 36, 70, 60, 0, 'marigold', 'navy', false);
  }
}

// ---- Boxes and packaging ----

/** A box in isometric, its front bottom corner at (x, y), each side `s`. */
function box(p: Pen, look: Look, x: number, y: number, s: number, tone: [Ink, Ink, Ink], tape: Ink, hatch = false) {
  const c = 0.866 * s, h = 0.5 * s;
  const F: [number, number] = [x, y], R: [number, number] = [x + c, y - h], Lb: [number, number] = [x - c, y - h];
  const Ft: [number, number] = [x, y - s], Rt: [number, number] = [x + c, y - h - s], Lt: [number, number] = [x - c, y - h - s], Bt: [number, number] = [x, y - 2 * s];
  p.poly([F, Lb, Lt, Ft]); paint(p, look, tone[1]);
  p.poly([F, R, Rt, Ft]); paint(p, look, tone[2]);
  if (hatch) p.poly([F, R, Rt, Ft]).clip(() => p.hatch(x, y - h - s, c, s + h, 3.6, Math.PI / 2 + 0.52));
  p.poly([Ft, Rt, Bt, Lt]); paint(p, look, tone[0]);
  // The seam and its tape across the top, down the front.
  const a: [number, number] = [(Ft[0] + Rt[0]) / 2, (Ft[1] + Rt[1]) / 2], b: [number, number] = [(Lt[0] + Bt[0]) / 2, (Lt[1] + Bt[1]) / 2], t = 0.07 * s;
  if (look.line) {
    p.M(...a).L(...b).stroke(tape, look === PLAIN ? 1.6 : 1.1);
    p.M(a[0], a[1]).L(a[0], a[1] + s * 0.28).stroke(tape, look === PLAIN ? 1.6 : 1.1);
  } else {
    p.poly([[a[0] - t * 0.87, a[1] - t * 0.5], [b[0] - t * 0.87, b[1] - t * 0.5], [b[0] + t * 0.87, b[1] + t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5]]).fill(tape);
    p.poly([[a[0] - t * 0.87, a[1] - t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5 + s * 0.3], [a[0] - t * 0.87, a[1] - t * 0.5 + s * 0.3]]).fill(tape);
  }
}

/** A corrugated board's cross-section: two liners and the flute between, `n` waves along `w`. */
function flute(p: Pen, look: Look, x: number, y: number, w: number, h: number, n: number, board: Ink, ink: Ink) {
  p.rect(x, y, w, h);
  if (!look.line) p.fill(board);
  else p.both('paper', ink, 0.75);
  const hp = w / (2 * n);
  p.M(x, y + h);
  for (let j = 0; j < 2 * n; j++) {
    const x0 = x + j * hp, [y0, y1] = j % 2 ? [y, y + h] : [y + h, y];
    p.C(x0 + hp * 0.38, y0, x0 + hp * 0.62, y1, x0 + hp, y1);
  }
  p.stroke(ink, look.line ? 1 : Math.max(1, h * 0.06));
  p.M(x, y).L(x + w, y).stroke(ink, look.line ? 1.3 : Math.max(1.5, h * 0.1));
  p.M(x, y + h).L(x + w, y + h).stroke(ink, look.line ? 1.3 : Math.max(1.5, h * 0.1));
}

function arrows(p: Pen, x: number, y: number, s: number, ink: Ink) {
  for (const dx of [0, s * 0.62]) {
    p.rect(x + dx + s * 0.18, y + s * 0.32, s * 0.12, s * 0.62).fill(ink);
    p.poly([[x + dx, y + s * 0.36], [x + dx + s * 0.24, y], [x + dx + s * 0.48, y + s * 0.36]]).fill(ink);
  }
  p.rect(x - s * 0.04, y + s * 1.04, s * 1.18, s * 0.1).fill(ink);
}

function packaging(p: Pen, style: CoverStyle) {
  if (style === 'colour') {
    p.rect(0, 0, 595.28, 360).fill('#EBD8B8');
    for (const [y, a, h] of [[118, -0.36, 54], [338, -0.36, 40]] as const) { p.save().at(0, y, a); flute(p, COLOUR, -120, 0, 900, h, 13, '#DDBF92', '#9A6835'); p.restore(); }
    const s = 64, x0 = 196, y0 = 352, c = 0.866 * s, h = 0.5 * s;
    const kraft: [Ink, Ink, Ink][] = [['#E6C08C', '#C98F55', '#A86F3C'], ['#EDCB98', '#D29A5E', '#B27841']];
    for (let r = 0; r < 3; r++) for (let k = 2 - r; k >= 0; k--) box(p, COLOUR, x0 + c * (k + r / 2), y0 - h * (k + r / 2) - s * r, s, kraft[(k + r) % 2], (k + r) % 2 ? '#2D4F86' : '#1F3A68');
    arrows(p, 476, 52, 62, '#1F3A68');
    p.rect(446, 240, 112, 10).fill('#C8432E');
    p.rect(446, 258, 76, 10).fill('#C8432E');
  } else if (style === 'line') {
    p.sketch = true;
    p.M(18, 270).L(493, 270).stroke('ink', 1);
    const s = 56, x0 = 150, y0 = 262, c = 0.866 * s, h = 0.5 * s;
    for (let r = 0; r < 3; r++) for (let k = 2 - r; k >= 0; k--) box(p, LINE, x0 + c * (k + r / 2), y0 - h * (k + r / 2) - s * r, s, ['paper', 'paper', 'paper'], 'ink', true);
    flute(p, LINE, 336, 222, 150, 40, 6, 'paper', 'ink');
    arrows(p, 410, 60, 46, 'ink');
  } else box(p, PLAIN, 36, 70, 30, ['paper', 'paper', 'paper'], 'marigold');
}

// ---- Cloth and garments ----

/** A woven cloth: warp running down, weft across, each crossing over or under in turn. */
function weave(p: Pen, look: Look, x: number, y: number, cols: number, rows: number, band: number, gap: number, warp: Ink[], weft: Ink[]) {
  const step = band + gap;
  if (!look.line) for (let i = 0; i < cols; i++) p.rect(x + i * step, y - gap, band, rows * step + gap).fill(warp[i % warp.length]);
  for (let j = 0; j < rows; j++) { p.rect(x - gap, y + j * step, cols * step + gap, band); paint(p, look, weft[j % weft.length], 1); }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if ((i + j) % 2) continue;
    p.rect(x + i * step, y + j * step - gap, band, band + 2 * gap);
    paint(p, look, warp[i % warp.length], 1);
    if (look.line) p.rect(x + i * step, y + j * step - gap, band, band + 2 * gap).clip(() => p.hatch(x + i * step, y + j * step - gap, band, band + 2 * gap, 3.4, Math.PI / 2));
  }
}

/** A reel of thread, its middle at (cx, cy). */
function spool(p: Pen, look: Look, cx: number, cy: number, w: number, h: number, thread: Ink, wound: Ink, wood: Ink) {
  const fw = w / 2, fe = w * 0.15, bw = w * 0.37;
  p.ellipse(cx, cy + h / 2, fw, fe); paint(p, look, wood);
  p.rect(cx - bw, cy - h / 2, 2 * bw, h); paint(p, look, thread);
  for (let yy = cy - h / 2 + 4; yy < cy + h / 2 - 2; yy += look.line ? 4.2 : 3.6) p.M(cx - bw, yy).C(cx - bw * 0.3, yy + 1.6, cx + bw * 0.3, yy + 1.6, cx + bw, yy).stroke(look.line ? look.edge : wound, 0.75);
  p.ellipse(cx, cy - h / 2, fw, fe); paint(p, look, wood);
  p.ellipse(cx, cy - h / 2, fw * 0.2, fe * 0.25); paint(p, look, look.line ? 'paper' : '#3A2A1E');
}

function needle(p: Pen, look: Look, x: number, y: number, len: number, rot: number, steel: Ink) {
  p.save().at(x, y, rot);
  p.M(0, -2.6).C(len * 0.3, -2.4, len * 0.8, -1.2, len, 0).C(len * 0.8, 1.2, len * 0.3, 2.4, 0, 2.6).C(-2, 2.6, -2, -2.6, 0, -2.6).Z();
  paint(p, look, steel, 1);
  p.ellipse(len * 0.06, 0, len * 0.04, 0.9); paint(p, look, look.line ? 'paper' : '#F2E9DF', 0.75);
  p.restore();
}

function textiles(p: Pen, style: CoverStyle) {
  if (style === 'colour') {
    p.rect(0, 0, 595.28, 360).fill('#F3EADF');
    p.rect(236, 0, 360, 360).clip(() => { p.save().at(420, 180, -0.22); weave(p, COLOUR, -260, -260, 18, 18, 22, 7, ['#2B3A86', '#1E7470'], ['#B3344A', '#E39E32', '#F3EADF']); p.restore(); });
    p.M(268, 262).C(340, 150, 480, 300, 520, 96).stroke('#E39E32', 3);
    needle(p, COLOUR, 512, 108, 96, -1.05, '#5E6B78');
    spool(p, COLOUR, 92, 232, 98, 150, '#2B3A86', '#1D2963', '#C99B62');
    spool(p, COLOUR, 186, 262, 84, 124, '#B3344A', '#86213A', '#D3A974');
    spool(p, COLOUR, 268, 290, 70, 100, '#E39E32', '#B27318', '#C99B62');
  } else if (style === 'line') {
    p.sketch = true;
    p.M(18, 270).L(493, 270).stroke('ink', 1);
    weave(p, LINE, 290, 28, 7, 8, 18, 6, ['paper'], ['paper']);
    p.M(214, 214).C(260, 120, 330, 250, 382, 64).stroke('ink', 1.1);
    needle(p, LINE, 372, 78, 92, -1.2, 'paper');
    spool(p, LINE, 92, 196, 104, 140, 'paper', 'ink', 'paper');
    spool(p, LINE, 196, 220, 80, 96, 'paper', 'ink', 'paper');
  } else {
    p.M(52, 60).C(62, 50, 64, 30, 70, 18).stroke('marigold', 1.6);
    spool(p, PLAIN, 30, 40, 40, 50, 'paper', 'navy', 'paper');
  }
}

// ---- Metal and engineering ----

/** A gear with `n` teeth around (cx, cy), turned by `rot`; its hub `hole` the ground's colour. */
function gear(p: Pen, look: Look, cx: number, cy: number, r: number, n: number, rot: number, body: Ink, hole: Ink, hatch = false) {
  const rr = r * 0.84, pitch = (2 * Math.PI) / n, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + i * pitch;
    for (const [rad, da] of [[rr, -0.3], [r, -0.15], [r, 0.15], [rr, 0.3]] as const) pts.push([cx + Math.cos(a + da * pitch) * rad, cy + Math.sin(a + da * pitch) * rad]);
  }
  p.poly(pts); paint(p, look, body, look.w * 1.1);
  if (hatch) p.poly(pts).clip(() => p.hatch(cx - r, cy - r, 2 * r, 2 * r, 4.2, -0.75));
  p.circle(cx, cy, r * 0.62);
  if (look.line) p.both(hatch ? 'paper' : look.fill(body), look.edge, look.w * 0.7);
  else p.stroke(lighten(body, 0.2), Math.max(1, r * 0.03));
  for (let i = 0; i < 5 && r > 40; i++) { const a = rot + (i * 2 * Math.PI) / 5; p.circle(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.09); paint(p, look, hole, look.w * 0.7); }
  p.circle(cx, cy, r * 0.2); paint(p, look, hole, look.w);
}

function nut(p: Pen, look: Look, cx: number, cy: number, r: number, rot: number, body: Ink, hole: Ink) {
  p.poly(Array.from({ length: 6 }, (_, i) => [cx + Math.cos(rot + (i * Math.PI) / 3) * r, cy + Math.sin(rot + (i * Math.PI) / 3) * r] as [number, number]));
  paint(p, look, body);
  p.circle(cx, cy, r * 0.82).stroke(look.line ? look.edge : lighten(body, 0.18), look.line ? 0.75 : Math.max(1, r * 0.06));
  p.circle(cx, cy, r * 0.45); paint(p, look, hole);
}

function metal(p: Pen, style: CoverStyle) {
  if (style === 'colour') {
    p.rect(0, 0, 595.28, 360).fill('#E1E6EA');
    for (let r = 30; r < 260; r += 16) p.circle(470, 120, r).stroke('#CBD3DA', 5);
    gear(p, COLOUR, 168, 214, 132, 14, 0.1, '#2C3843', '#E1E6EA');
    const a1 = -0.55, d1 = 0.9 * (132 + 80), x2 = 168 + Math.cos(a1) * d1, y2 = 214 + Math.sin(a1) * d1;
    gear(p, COLOUR, x2, y2, 80, 9, 0.32, '#3C6A98', '#E1E6EA');
    const a2 = 0.95, d2 = 0.9 * (80 + 50), x3 = x2 + Math.cos(a2) * d2, y3 = y2 + Math.sin(a2) * d2;
    gear(p, COLOUR, x3, y3, 50, 7, 0.1, '#E07A2C', '#E1E6EA');
    nut(p, COLOUR, 520, 296, 30, 0.2, '#2C3843', '#E1E6EA');
    nut(p, COLOUR, 566, 250, 18, 0.5, '#3C6A98', '#E1E6EA');
    for (let i = 0; i < 18; i++) { const a = p.r(-2.6, -0.5), l = p.r(18, 56), x = 470, y = 330; p.M(x + Math.cos(a) * 8, y + Math.sin(a) * 8).L(x + Math.cos(a) * l, y + Math.sin(a) * l).stroke(i % 3 ? '#F0A23A' : '#E05A2A', p.r(1.2, 2.4)); }
  } else if (style === 'line') {
    p.sketch = true;
    p.M(18, 270).L(493, 270).stroke('ink', 1);
    for (let r = 20; r < 130; r += 12) p.circle(400, 120, r).stroke('ink', 0.75);
    gear(p, LINE, 150, 150, 108, 13, 0.1, 'paper', 'paper', true);
    const a1 = -0.3, d1 = 0.9 * (108 + 64), x2 = 150 + Math.cos(a1) * d1, y2 = 150 + Math.sin(a1) * d1;
    gear(p, LINE, x2, y2, 64, 9, 0.2, 'paper', 'paper');
    nut(p, LINE, 400, 232, 30, 0.2, 'paper', 'paper');
    nut(p, LINE, 456, 244, 20, 0.6, 'paper', 'paper');
  } else {
    gear(p, PLAIN, 36, 36, 32, 10, 0.1, 'paper', 'paper');
    p.circle(36, 36, 32 * 0.2).fill('marigold');
  }
}

const DRAW: Record<Trade, (p: Pen, style: CoverStyle) => void> = { food, packaging, textiles, metal };

/** The cover's drawing on the page, in its frame (`FRAMES`): the colour cover clipped to its panel. */
export function coverArt(trade: Trade, style: CoverStyle): Item[] {
  const { box } = FRAMES[style], p = new Pen(`${trade}:${style}`);
  p.translate(box.x, box.y);
  // The plain mark is drawn on a 72-point square and set at its frame's size, inside the frame's own clip.
  p.rect(0, 0, box.w, box.h).clip(() => { p.save(); if (style === 'minimal') p.scale(box.w / 72); DRAW[trade](p, style); p.restore(); });
  return p.out;
}

/** Every ink a drawing uses: for the tests (the line cover is ink and paper alone). */
export const inksOf = (items: Item[]): Set<Ink> => new Set(items.flatMap((i) => ('clip' in i ? [...inksOf(i.items)] : [i.fill, i.stroke].filter((x): x is Ink => !!x))));
/** Every shape, clips opened. */
export const shapesOf = (items: Item[]): Shape[] => items.flatMap((i) => ('clip' in i ? shapesOf(i.items) : [i]));

/** An ink as red, green, blue and alpha from 0 to 1, a token by the paper's own `token`. */
export function rgba(ink: Ink, token: (t: Exclude<Ink, `#${string}`>) => [number, number, number, number]): [number, number, number, number] {
  if (!ink.startsWith('#')) return token(ink as Exclude<Ink, `#${string}`>);
  const h = ink.slice(1), v = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
  return [v(0), v(2), v(4), h.length >= 8 ? v(6) : 1];
}

/** The drawing on a canvas whose top left is the page's (`ox`, `oy`) at `scale` pixels a point. */
export function paintArt(ctx: CanvasRenderingContext2D, items: Item[], scale: number, ox: number, oy: number, token: (t: Exclude<Ink, `#${string}`>) => string) {
  const css = (i: Ink) => (i.startsWith('#') ? i : token(i as Exclude<Ink, `#${string}`>));
  const path = (d: Cmd[]) => {
    ctx.beginPath();
    for (const c of d) {
      if (c[0] === 'M') ctx.moveTo((c[1] - ox) * scale, (c[2] - oy) * scale);
      else if (c[0] === 'L') ctx.lineTo((c[1] - ox) * scale, (c[2] - oy) * scale);
      else if (c[0] === 'C') ctx.bezierCurveTo((c[1] - ox) * scale, (c[2] - oy) * scale, (c[3] - ox) * scale, (c[4] - oy) * scale, (c[5] - ox) * scale, (c[6] - oy) * scale);
      else ctx.closePath();
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const i of items) {
    if ('clip' in i) { ctx.save(); path(i.clip); ctx.clip(); paintArt(ctx, i.items, scale, ox, oy, token); ctx.restore(); continue; }
    path(i.d);
    if (i.fill) { ctx.fillStyle = css(i.fill); ctx.fill(); }
    if (i.stroke && i.w) { ctx.strokeStyle = css(i.stroke); ctx.lineWidth = i.w * scale; ctx.stroke(); }
  }
}
