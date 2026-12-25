/**
 * The shell's covers (PAPER1): the three a paper may wear, drawn on a canvas, and the flight that carries a picked
 * thumbnail onto the page grain by grain. The drawings are the repo's own: each trade's motifs and palette come from
 * `doc/cover-motifs.ts` through the same pen the PDF's cover uses, so a cover on screen and on paper share one hand.
 * The ids are the paper's (`CoverStyle`): "Plain" on screen is `minimal`.
 */
import { COVER_STYLES, paintArt, type CoverStyle, type Trade } from '../../doc/cover-art';
import { KITS } from '../../doc/cover-motifs';
import { Kit, Pen, type Ink, type Item, type Mode } from '../../doc/cover-pen';

const FF = 'Figtree, system-ui, sans-serif', CREAM = '#f7efdc', NAVY = '#1b2140', GOLD = '#d9b56a', THREAD = '#e0a03a';
/** Where the name starts down the page in each style. */
const TOP: Record<CoverStyle, number> = { colour: 0.15, line: 0.33, minimal: 0.2 };
export const COVERS: { id: CoverStyle; label: string }[] = COVER_STYLES.map(({ id, label }) => ({ id, label }));

/** What a cover says. `title` is the paper's kind; with no `name` it stands as the name. */
export interface CoverSays { title: string; name?: string; does?: string; addr?: string; by?: string; loan?: string; bank?: string; trade?: Trade }

export const sheetOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const dpr = () => Math.min(2, window.devicePixelRatio || 1);
/** A canvas's bitmap sized to its box at `d` pixels a point; returns its width and height in pixels. */
export function sizeOf(c: HTMLCanvasElement, d: number): [number, number] {
  const w = Math.round(c.offsetWidth * d), h = Math.round(c.offsetHeight * d);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return [w, h];
}

type G = CanvasRenderingContext2D;
interface Row { t: string; size: number; y: number; h: number }

/** The name set as a block: short words ride with the next, at most four lines, each line as wide as the block. */
export function setName(g: G, name: string, W: number, maxH: number): Row[] {
  const L: string[] = []; let held = '';
  for (const w of name.trim().split(/\s+/)) { const t = held ? `${held} ${w}` : w; if (t.length < 4) held = t; else { L.push(t); held = ''; } }
  if (held) { if (L.length) L[L.length - 1] += ` ${held}`; else L.push(held); }
  while (L.length > 4) { let b = 0; for (let i = 1; i < L.length - 1; i++) if ((L[i] + L[i + 1]).length < (L[b] + L[b + 1]).length) b = i; L.splice(b, 2, `${L[b]} ${L[b + 1]}`); }
  const rows = L.map((t) => { g.font = `800 100px ${FF}`; return { t, size: Math.min(150, (W / g.measureText(t).width) * 100) }; });
  const tall = rows.reduce((a, r) => a + r.size * 0.9, 0), k = Math.min(1, maxH / tall); let y = 0;
  return rows.map((r) => { const size = r.size * k; y += size * 0.9; return { t: r.t, size, y: y - size * 0.12, h: size * 0.9 }; });
}
const textRow = (g: G, r: Row, x: number, y: number) => { g.font = `800 ${r.size}px ${FF}`; g.fillText(r.t, x, y + r.y); };

const made = new Map<string, Item[]>();
/** One of a trade's motifs, drawn once and kept. */
function motif(trade: string, i: number, mode: Mode, ink: Ink, ground: Ink): Item[] {
  const key = [trade, i, mode, ink, ground].join();
  let out = made.get(key);
  if (!out) { const kit = KITS[trade] ?? KITS.general, pen = new Pen(key); kit.motifs[i % kit.motifs.length](new Kit(pen, mode, kit.pal, ground, ink)); out = pen.out; made.set(key, out); }
  return out;
}

/** The trade's drawings on one steady grid, one in seven in the accent. */
function pattern(g: G, W: number, H: number, trade: string, ink: Ink, lit: Ink, ground: Ink, skip?: (x: number, y: number) => boolean) {
  for (let r = 0; r * 46 < H + 46; r++) for (let c = 0; c * 55 < W + 55; c++) {
    const x = c * 55 + (r % 2 ? 27 : 0), y = r * 46 + 12; if (skip?.(x, y)) continue;
    const own = (c + 3 * r) % 7 ? ink : lit;
    g.save(); g.translate(x, y); g.rotate((r + c) % 2 ? 0.24 : -0.24);
    paintArt(g, motif(trade, c + r * 2, 'mono', own, ground), 0.37, 0, 0, (t) => (t === 'paper' ? ground : own));
    g.restore();
  }
}

/** One large drawing in a single line: each stroke, or the wider gap cut around it where it passes a letter. */
function strokes(g: G, items: Item[], k: number, ink: string, halo: boolean) {
  for (const i of items) {
    if ('clip' in i || !i.stroke) continue;
    g.beginPath();
    for (const c of i.d) {
      if (c[0] === 'M') g.moveTo(c[1] * k, c[2] * k); else if (c[0] === 'L') g.lineTo(c[1] * k, c[2] * k);
      else if (c[0] === 'C') g.bezierCurveTo(c[1] * k, c[2] * k, c[3] * k, c[4] * k, c[5] * k, c[6] * k); else g.closePath();
    }
    g.strokeStyle = halo ? NAVY : ink; g.lineWidth = halo ? 11 : 3; g.stroke();
  }
}

/** A strand over one line of the name and under the next. */
function weave(g: G, W: number, rows: Row[], y0: number, first: number, paint: (g: G, halo: boolean) => void, text: () => void) {
  paint(g, false); text();
  rows.forEach((r, i) => { if ((i + first) % 2 || r.size < 60) return; g.save(); g.beginPath(); g.rect(0, y0 + r.y - r.h * 0.95, W, r.h * 1.02); g.clip(); paint(g, true); paint(g, false); g.restore(); });
}

/** A cover on a canvas `pw` by `ph` pixels: laid out on a page 440 wide, whatever the canvas's size. */
export function drawCover(ctx: G, pw: number, ph: number, id: CoverStyle, d: CoverSays) {
  const W = 440, k = pw / W, H = ph / k, X = 34, g = ctx, trade = d.trade ?? 'general', pal = (KITS[trade] ?? KITS.general).pal;
  g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.lineCap = 'round'; g.lineJoin = 'round';
  const y0 = H * TOP[id], rows = setName(g, d.name || d.title, W - X * 2, H * (id === 'line' ? 0.42 : 0.52)), y1 = y0 + rows[rows.length - 1].y;
  const small: { t: string; y: number; f: number; w: number; m: number }[] = [];
  const put = (t: string | undefined, y: number, size: number, w: number) => { if (!t) return; g.font = `${w} ${size}px ${FF}`; const m = g.measureText(t).width; small.push({ t, y, f: m > W - X * 2 ? (size * (W - X * 2)) / m : size, w, m: Math.min(m, W - X * 2) }); };
  if (d.name) put(d.title, 50, 16, 600);
  put(d.does, y1 + 40, 16, 600); put(d.addr, y1 + (d.does ? 62 : 40), 14, 500); put(d.by, H - 34, 13, 500); put(d.loan, H - (d.by ? 56 : 34), 14, 500); put(d.bank, H - (d.by ? 78 : 56), 17, 700);
  const smalls = () => small.forEach((s) => { g.font = `${s.w} ${s.f}px ${FF}`; g.fillText(s.t, X, s.y); }), name = () => rows.forEach((r) => textRow(g, r, X - 2, y0));
  if (id === 'colour') {
    g.fillStyle = pal.deep; g.fillRect(0, 0, W, H);
    pattern(g, W, H, trade, pal.tone, pal.accent, pal.deep, (x, y) => small.some((s) => x - 20 < X + s.m + 8 && y + 18 > s.y - s.f && y - 18 < s.y + 6));
    // The same drawings run on through the letters, in the pale colours.
    const c = sheetOf(pw, ph), q = c.getContext('2d')!; q.setTransform(k, 0, 0, k, 0, 0);
    q.fillStyle = pal.pale; q.fillRect(0, 0, W, H); pattern(q, W, H, trade, pal.soft, pal.accent, pal.pale);
    q.globalCompositeOperation = 'destination-in';
    const m = sheetOf(pw, ph), z = m.getContext('2d')!; z.setTransform(k, 0, 0, k, 0, 0); z.textBaseline = 'alphabetic'; rows.forEach((r) => textRow(z, r, X - 2, y0));
    q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(m, 0, 0);
    g.save(); g.lineWidth = 10; g.strokeStyle = pal.deep; rows.forEach((r) => { g.font = `800 ${r.size}px ${FF}`; g.strokeText(r.t, X - 2, y0 + r.y); }); g.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore();
    g.fillStyle = pal.pale; smalls();
  } else if (id === 'line') {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    const items = motif(trade, 0, 'line', 'ink', 'paper');
    g.save(); g.translate(W * 0.62, H * 0.47); g.rotate(-0.1); strokes(g, items, 4.9, GOLD, false); g.restore();
    g.lineWidth = 13; g.strokeStyle = NAVY; rows.forEach((r) => { g.font = `800 ${r.size}px ${FF}`; g.strokeText(r.t, X - 2, y0 + r.y); });
    g.fillStyle = CREAM; name();
    small.forEach((s) => { g.font = `${s.w} ${s.f}px ${FF}`; g.lineWidth = 8; g.strokeStyle = NAVY; g.strokeText(s.t, X, s.y); g.fillText(s.t, X, s.y); });
  } else {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    const thread = (q: G, halo: boolean) => {
      q.strokeStyle = halo ? NAVY : THREAD; q.lineWidth = halo ? 16 : 8; q.beginPath(); q.moveTo(W - 64, -10); const mid = (y0 + y1) / 2;
      q.bezierCurveTo(W - 40, y0 + 20, W * 0.2, y0 + 10, W * 0.42, mid); q.bezierCurveTo(W * 0.66, y1 + 10, W * 0.9, y1 - 40, W - 50, y1 + 70); q.bezierCurveTo(W - 56, y1 + 180, W - 90, H - 60, W - 64, H + 10); q.stroke();
    };
    weave(g, W, rows, y0, 1, thread, () => { g.fillStyle = CREAM; name(); });
    g.fillStyle = CREAM; smalls();
  }
  g.restore();
}

/** The cover's lettering is Figtree at 800: a cover drawn before the font arrives is drawn again by `then`. */
export function whenLettered(then: () => void) {
  document.fonts?.load(`800 100px ${FF}`).then(then, () => {});
}

/** Every thumbnail in `root` (a canvas with `data-thumb`, one for each of COVERS in order), and the page's own cover. */
export function paintCovers(root: ParentNode, says: CoverSays, page?: { canvas: HTMLCanvasElement | null; id: CoverStyle | null }) {
  root.querySelectorAll<HTMLCanvasElement>('canvas[data-thumb]').forEach((c, i) => {
    const id = (c.dataset.thumb as CoverStyle) || COVERS[i % COVERS.length].id, [w, h] = sizeOf(c, Math.max(2, dpr()));
    if (w && h) drawCover(c.getContext('2d')!, w, h, id, says);
  });
  if (page?.canvas && page.id) { const [w, h] = sizeOf(page.canvas, dpr()); if (w && h) drawCover(page.canvas.getContext('2d')!, w, h, page.id, says); }
}

export interface Flight { /** What `air` lies over; the screen itself when left out (`air` is then fixed over it). */ root?: HTMLElement; from: HTMLElement; page: HTMLElement; out: HTMLCanvasElement; air: HTMLCanvasElement; id: CoverStyle; says: CoverSays; still: boolean; land: () => void }
/**
 * The picked thumbnail flies to the page in grains: each a 6 px square of the finished cover that leaves the thumbnail
 * in its own time, drifts, and is stamped onto the page's canvas where it lands. The page may stand scaled (a phone's
 * strip shows it small): the grains land on it at that size. Under reduced motion it lands at once.
 * Returns what stops the flight.
 */
export function flyCover(f: Flight): () => void {
  const d = dpr(), [pw, ph] = sizeOf(f.out, d);
  if (f.still || !pw || !ph) { if (pw && ph) drawCover(f.out.getContext('2d')!, pw, ph, f.id, f.says); f.land(); return () => {}; }
  const R = f.root?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth }, z = R.width / (f.root?.offsetWidth ?? innerWidth) || 1;
  const box = (el: HTMLElement) => { const b = el.getBoundingClientRect(); return { x: (b.left - R.left) / z, y: (b.top - R.top) / z, w: b.width / z, h: b.height / z }; };
  const A = box(f.from), B = box(f.page), W = f.root?.offsetWidth ?? innerWidth, H = f.root?.offsetHeight ?? innerHeight;
  const art = sheetOf(pw, ph); drawCover(art.getContext('2d')!, pw, ph, f.id, f.says);
  const air = f.air; air.width = W * d; air.height = H * d; air.style.width = `${W}px`; air.style.height = `${H}px`;
  const g = air.getContext('2d')!, o = f.out.getContext('2d')!, bx = B.x * d, by = B.y * d, kx = (A.w * d) / pw, ky = (A.h * d) / ph, mx = (B.w * d) / pw, my = (B.h * d) / ph;
  const G = Math.max(6, 2.4 / mx) * d; // on a small page a grain stays large enough to see
  interface Grain { x: number; y: number; w: number; h: number; dl: number; a: number; b: number }
  let left: Grain[] = [];
  for (let y = 0; y < ph; y += G) for (let x = 0; x < pw; x += G) {
    const u = x / pw, w = y / ph, n = Math.sin(u * 7 + w * 4) * 0.5 + Math.sin(w * 9 - u * 5) * 0.5; // a smooth drift, with a little grit
    left.push({ x, y, w: Math.min(G, pw - x), h: Math.min(G, ph - y), dl: 80 + (u * 0.55 + w * 0.2 + n * 0.08 + Math.random() * 0.17) * 1000, a: (n * 70 + (Math.random() - 0.5) * 46) * d, b: (-60 + n * 50 + (Math.random() - 0.5) * 46) * d });
  }
  const t0 = performance.now(), D = 1300; let raf = 0;
  const frame = (now: number) => {
    const T = now - t0, stay: Grain[] = []; g.clearRect(0, 0, air.width, air.height);
    for (const p of left) {
      const t = (T - p.dl) / D; if (t >= 1) { o.drawImage(art, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h); continue; }
      stay.push(p); if (t <= 0) continue;
      const q = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, s = Math.sin(Math.PI * q);
      const sx = A.x * d + p.x * kx, sy = A.y * d + p.y * ky;
      g.drawImage(art, p.x, p.y, p.w, p.h, sx + (bx + p.x * mx - sx) * q + s * p.a, sy + (by + p.y * my - sy) * q + s * p.b, p.w * (kx + (mx - kx) * q), p.h * (ky + (my - ky) * q));
    }
    left = stay;
    if (left.length) raf = requestAnimationFrame(frame); else { g.clearRect(0, 0, air.width, air.height); f.land(); }
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
