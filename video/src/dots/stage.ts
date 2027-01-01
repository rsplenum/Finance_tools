import { at, C, H, manner, mix, smooth, TAU, W, ink } from './kit';

/**
 * The dot language, part 3 of 3: the stage. A film is a list of scenes; each opens out of a dot of the scene before it. A
 * scene may look through a camera. Every frame is worked out from its own time, so any one can be drawn alone.
 */
export const FPS = 60;
/** The frame's own time: a running figure is read at it, so the open shutter never lays one digit over another. */
export const frame = { at: 0 };
/** Pictures a film asks for, by name, from `public/assets`. */
export const pics: Record<string, HTMLImageElement> = {};

/** One scene: it opens at `a` over `d` seconds from a dot at x, y of radius r, or on the cut when it has no `r`. */
export type Scene = { a: number; d?: number; x?: number | (() => number); y?: number | (() => number); r?: number; ground: string; draw: (c: C, t: number) => void };
export type Film = { name: string; frames: number; poster: number; pictures?: string[]; scenes: Scene[]; sound?: string; soft?: boolean };

/** What the camera looks at: the world's point in the middle of the frame, and how close. */
export type View = { x: number; y: number; z: number };
export const look = (c: C, v: View, draw: () => void) => { c.save(); c.translate(W / 2, H / 2); c.scale(v.z, v.z); c.translate(-v.x, -v.y); draw(); c.restore(); };
/** From one view to another: closeness runs in log space and the frame slides towards one fixed point, as a dolly does. */
export const travel = (a: View, b: View, p: number): View => { const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), p)), k = Math.abs(a.z - b.z) < 1e-4 ? p : (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z); return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z }; };
/** The camera's whole way: [when it sets off, when it is there, the view]. */
export const camera = (t: number, first: View, keys: [number, number, View, ((p: number) => number)?][]): View => { let v = first; for (const [a, b, to, ease = smooth] of keys) { if (t <= a) break; v = travel(v, to, ease(at(t, a, b))); } return v; };
/** Whether a part of the world is in the frame, so what is not seen is not drawn. */
export const seen = (v: View, x: number, y: number, w: number, h: number) => Math.abs(x + w / 2 - v.x) < w / 2 + W / 2 / v.z && Math.abs(y + h / 2 - v.y) < h / 2 + H / 2 / v.z;

const num = (v: number | (() => number) | undefined, d: number) => (typeof v === 'function' ? v() : v ?? d);
/** Draws a film's frame at any time. */
export function paint(c: C, f: Film, t: number) {
  manner.soft = !!f.soft;
  let k = 0; f.scenes.forEach((s, i) => { if (t >= s.a) k = i; }); const now = f.scenes[k], from = Math.max(0, now.r && t < now.a + (now.d ?? 0.56) ? k - 1 : k);
  for (let i = from; i <= k; i++) {
    const s = f.scenes[i], x = num(s.x, W / 2), y = num(s.y, H / 2), p = s.r ? at(t, s.a, s.a + (s.d ?? 0.56)) : 1, all = () => { c.fillStyle = s.ground; c.fillRect(0, 0, W, H); s.draw(c, t); }; c.save();
    if (p < 1) { const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([X, Y]) => Math.hypot(X - x, Y - y))) + 6; c.beginPath(); c.arc(x, y, Math.exp(mix(Math.log(s.r!), Math.log(far), p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)), 0, TAU); c.clip(); } all(); c.restore();
  }
}

/** Gets the letters and the pictures, and gives back the one function that draws the film at any time: `passes` moments of the open shutter, averaged. */
export async function start(film: Film, canvas: HTMLCanvasElement, w: number, h: number, url: (n: string) => string) {
  const load = async (n: string, f: string, d: FontFaceDescriptors = {}) => { (document.fonts as unknown as Set<FontFace>).add(await new FontFace(n, `url(${url(`fonts/${f}.woff2`)})`, d).load()); }, pic = (n: string) => new Promise<void>((ok, no) => { const i = new Image(); i.onload = () => { pics[n] = i; ok(); }; i.onerror = no; i.src = url(`assets/${n}.png`); });
  await Promise.all([load('Inter', 'inter-latin', { weight: '400 700' }), load('Inter', 'inter-rupee', { weight: '400 700', unicodeRange: 'U+20B9' }), load('Anek', 'anek-latin', { weight: '500' }), load('Anek Artha', 'anek-artha', { weight: '500' }), ...(film.pictures ?? []).map(pic)]);
  canvas.width = w; canvas.height = h; const c = canvas.getContext('2d')!, one = new OffscreenCanvas(w, h), o = one.getContext('2d') as unknown as C; o.imageSmoothingQuality = 'high'; c.fillStyle = ink;
  return (t: number, passes = 16) => { frame.at = t; for (let i = 0; i < passes; i++) { o.setTransform(w / W, 0, 0, h / H, 0, 0); paint(o, film, t + (i / passes) * (0.6 / FPS)); c.globalAlpha = 1 / (i + 1); c.drawImage(one, 0, 0); } c.globalAlpha = 1; };
}
