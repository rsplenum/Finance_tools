/**
 * A picked cover's flight (PR-31, UX-96.1): the finished cover is drawn once off the screen and cut into fine grains, 2 to
 * 3 px of the screen each. They leave the small picture and settle on the page from its top down, slowing as they land, in
 * about half a second. One canvas carries them, no larger than the small picture and the page together, and a grain is drawn
 * only over those two: never over the other covers, the margins or the page around them. The canvas goes once the page
 * wears the cover. Under reduced motion the cover is simply there.
 */
import { ASCENT, coverPlan, paintArt } from '../doc/cover-art';
import { PAGE } from '../doc/cover-pen';
import { wordsOnArt, type Cover } from '../doc/doc';
import { still } from '../still';
import type { CoverPicked } from './contract';

const LASTS = 340, SPREAD = 210, GRAIN = 2.5;
/** How long the last grain is in the air, in milliseconds. */
export const FLIGHT = SPREAD + LASTS;
/** The paper's own inks as the sheet wears them, light or dark. */
const sheetInks = (sheet: Element) => {
  const css = getComputedStyle(sheet), ink = css.color, paper = css.backgroundColor, marigold = css.getPropertyValue('--marigold').trim() || '#d99e33', muted = css.getPropertyValue('--ink-muted').trim() || ink;
  return (t: string) => (t === 'paper' ? paper : t === 'marigold' ? marigold : t === 'muted' ? muted : t.startsWith('#') ? t : ink);
};
interface Flight { from: HTMLElement; sheet: HTMLElement; art: CoverPicked; cover: Cover; land: () => void }

/** The whole cover, words and all, at the page's own size in the screen's pixels. */
function finished({ sheet, art, cover }: Flight, w: number, h: number): Uint32Array {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, inks = sheetInks(sheet), k = w / PAGE.w, plan = coverPlan(art.trade, art.style, wordsOnArt(cover)), face = getComputedStyle(sheet.querySelector('.sh-in') ?? sheet).fontFamily;
  c.width = w; c.height = h;
  g.fillStyle = inks('paper'); g.fillRect(0, 0, w, h);
  paintArt(g, plan.items, k, 0, 0, inks);
  for (const t of plan.words) {
    g.font = `${t.font === 'B' ? 600 : 400} ${t.size * k}px ${face}`; g.fillStyle = inks(t.ink);
    if ('letterSpacing' in g) g.letterSpacing = `${(t.spacing ?? 0) * k}px`;
    g.fillText(t.t, t.x * k, (t.y + t.size * ASCENT) * k);
  }
  return new Uint32Array(g.getImageData(0, 0, w, h).data.buffer);
}

/** Flies the cover from its small picture to the page. Returns what calls it off, clearing the canvas. */
export function flyCover(f: Flight): () => void {
  // The page a drawing covers is A4, however long the typeset cover it takes the place of runs on a phone.
  const A = f.from.getBoundingClientRect(), at = f.sheet.getBoundingClientRect(), B = new DOMRect(at.left, at.top, at.width, at.width * 841.89 / 595.28), d = Math.min(2, devicePixelRatio || 1), pw = Math.round(B.width * d), ph = Math.round(B.height * d);
  if (still() || !A.width || !pw || !ph) { f.land(); return () => {}; }
  // One canvas over the small picture and the page, and nothing past them.
  const left = Math.min(A.left, B.left), top = Math.min(A.top, B.top), wide = Math.max(A.right, B.right) - left, high = Math.max(A.bottom, B.bottom) - top;
  const art = finished(f, pw, ph), air = document.createElement('canvas'), W = Math.ceil(wide * d), H = Math.ceil(high * d);
  air.className = 'cover-air'; air.setAttribute('aria-hidden', 'true');
  air.width = W; air.height = H; Object.assign(air.style, { left: `${left}px`, top: `${top}px`, width: `${W / d}px`, height: `${H / d}px` });
  document.body.append(air);
  const g = air.getContext('2d')!, image = g.createImageData(W, H), px = new Uint32Array(image.data.buffer), down = new Uint32Array(px.length), G = Math.max(2, Math.round(GRAIN * d));
  // In the canvas's own pixels: the page, and the small picture.
  const bx = Math.round((B.left - left) * d), by = Math.round((B.top - top) * d), ax = (A.left - left) * d, ay = (A.top - top) * d, aw = A.width * d, ah = A.height * d;
  const cols = Math.ceil(pw / G), rows = Math.ceil(ph / G), late = new Float32Array(cols * rows).map((_, i) => (0.82 * (Math.floor(i / cols) / rows) + 0.18 * Math.random()) * SPREAD), landed = new Uint8Array(cols * rows);
  const put = (to: Uint32Array, x: number, y: number, size: number, i: number) => {
    const sx = (i % cols) * G, sy = Math.floor(i / cols) * G, inPage = x >= bx && x < bx + pw && y >= by && y < by + ph;
    if (!inPage && !(x >= ax && x < ax + aw && y >= ay && y < ay + ah)) return;
    const w = Math.min(size, W - x), h = Math.min(size, (inPage ? by + ph : H) - y), step = G / size;
    for (let r = 0; r < h; r++) { const from = Math.min(ph - 1, sy + Math.floor(r * step)) * pw, row = (y + r) * W + x; for (let c = 0; c < w; c++) { const u = sx + Math.floor(c * step); if (u < pw && (!inPage || x + c < bx + pw)) to[row + c] = art[from + u]; } }
  };
  let raf = 0, over = false;
  const off = () => { over = true; cancelAnimationFrame(raf); removeEventListener('resize', end); removeEventListener('scroll', end, true); air.remove(); };
  // Landed, or the page under it moved: the page wears the cover, and the canvas goes in the same frame, never after the
  // report's own remaking, which would hold it on the screen.
  const end = () => { if (over) return; over = true; f.land(); };
  const t0 = performance.now(), frame = (now: number) => {
    if (over) return;
    const T = now - t0; let flying = 0;
    px.set(down);
    for (let i = 0; i < late.length; i++) {
      if (landed[i]) continue;
      const t = (T - late[i]) / LASTS, x = (i % cols) * G, y = Math.floor(i / cols) * G;
      if (t >= 1) { landed[i] = 1; put(down, bx + x, by + y, G, i); put(px, bx + x, by + y, G, i); continue; }
      flying++;
      if (t <= 0) continue;
      const q = 1 - (1 - t) ** 3, sx = ax + (x / pw) * aw, sy = ay + (y / ph) * ah;
      put(px, Math.round(sx + (bx + x - sx) * q), Math.round(sy + (by + y - sy) * q), Math.max(1, Math.round(G * q)), i);
    }
    g.putImageData(image, 0, 0);
    if (flying) raf = requestAnimationFrame(frame); else end();
  };
  addEventListener('resize', end); addEventListener('scroll', end, true);
  raf = requestAnimationFrame(frame);
  return off;
}
