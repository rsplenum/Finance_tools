/**
 * A picked cover's flight (PR-31; the mechanic from the parked paper shell's grains): the finished cover is drawn once off
 * the screen, cut into small grains, and each grain leaves the small picture in its own time, drifts, and is stamped onto
 * the page where it lands. Two canvases carry it: `air` over the whole screen, never in the way of a tap, and `down` over
 * the page. Both are gone when the last grain lands. Under reduced motion the cover is simply there.
 */
import { ASCENT, coverPlan, paintArt } from '../doc/cover-art';
import { PAGE } from '../doc/cover-pen';
import { wordsOnArt, type Cover } from '../doc/doc';
import { sheetInks } from '../Paper';
import { still } from '../still';
import type { CoverPicked } from './Cover';

const LASTS = 1100, SPREAD = 780;
/** How long the last grain is in the air, in milliseconds. */
export const FLIGHT = 40 + SPREAD + LASTS;
interface Flight { from: HTMLElement; sheet: HTMLElement; art: CoverPicked; cover: Cover; land: () => void }
interface Grain { x: number; y: number; w: number; h: number; late: number; a: number; b: number }

/** The whole cover, words and all, at the page's own size in the screen's pixels. */
function finished({ sheet, art, cover }: Flight, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, inks = sheetInks(sheet), k = w / PAGE.w, plan = coverPlan(art.trade, art.style, wordsOnArt(cover)), face = getComputedStyle(sheet).fontFamily;
  c.width = w; c.height = h;
  g.fillStyle = inks('paper'); g.fillRect(0, 0, w, h);
  paintArt(g, plan.items, k, 0, 0, inks);
  for (const t of plan.words) {
    g.font = `${t.font === 'B' ? 600 : 400} ${t.size * k}px ${face}`; g.fillStyle = inks(t.ink);
    if ('letterSpacing' in g) g.letterSpacing = `${(t.spacing ?? 0) * k}px`;
    g.fillText(t.t, t.x * k, (t.y + t.size * ASCENT) * k);
  }
  return c;
}

/** Flies the cover from its small picture to the page. Returns what calls it off, clearing both canvases. */
export function flyCover(f: Flight): () => void {
  const A = f.from.getBoundingClientRect(), B = f.sheet.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), pw = Math.round(B.width * d), ph = Math.round(B.height * d);
  if (still() || !A.width || !pw || !ph) { f.land(); return () => {}; }
  const art = finished(f, pw, ph), air = document.createElement('canvas'), down = document.createElement('canvas');
  air.className = 'cover-air'; down.className = 'cover-down';
  for (const c of [air, down]) c.setAttribute('aria-hidden', 'true');
  air.width = innerWidth * d; air.height = innerHeight * d; down.width = pw; down.height = ph;
  document.body.append(air); f.sheet.append(down);
  const g = air.getContext('2d')!, o = down.getContext('2d')!, kx = (A.width * d) / pw, ky = (A.height * d) / ph, G = 5 * d;
  let left: Grain[] = [], raf = 0;
  for (let y = 0; y < ph; y += G) for (let x = 0; x < pw; x += G) {
    // A smooth drift across the page, with a little grit.
    const u = x / pw, w = y / ph, n = Math.sin(u * 7 + w * 4) * 0.5 + Math.sin(w * 9 - u * 5) * 0.5;
    left.push({ x, y, w: Math.min(G, pw - x), h: Math.min(G, ph - y), late: 40 + (u * 0.55 + w * 0.2 + n * 0.08 + Math.random() * 0.17) * SPREAD, a: (n * 46 + (Math.random() - 0.5) * 34) * d, b: (-38 + n * 34 + (Math.random() - 0.5) * 34) * d });
  }
  const off = () => { cancelAnimationFrame(raf); removeEventListener('resize', end); removeEventListener('scroll', end, true); air.remove(); down.remove(); };
  // The page under it moved: the cover is simply there.
  const end = () => { off(); f.land(); };
  const t0 = performance.now(), frame = (now: number) => {
    const T = now - t0, stay: Grain[] = [];
    g.clearRect(0, 0, air.width, air.height);
    for (const p of left) {
      const t = (T - p.late) / LASTS;
      if (t >= 1) { o.drawImage(art, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h); continue; }
      stay.push(p);
      if (t <= 0) continue;
      const q = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, s = Math.sin(Math.PI * q), sx = A.left * d + p.x * kx, sy = A.top * d + p.y * ky;
      g.drawImage(art, p.x, p.y, p.w, p.h, sx + (B.left * d + p.x - sx) * q + s * p.a, sy + (B.top * d + p.y - sy) * q + s * p.b, p.w * (kx + (1 - kx) * q), p.h * (ky + (1 - ky) * q));
    }
    left = stay;
    if (left.length) raf = requestAnimationFrame(frame); else end();
  };
  addEventListener('resize', end); addEventListener('scroll', end, true);
  raf = requestAnimationFrame(frame);
  return off;
}
