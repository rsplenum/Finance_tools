import * as THREE from 'three';
import { Engine, type Cam, type Look, type V3 } from './engine';
import { build } from './sets';
import { clamp, go, mix, path } from './kit';
import { ball, CLOCK, near, PILLAR, R, squash } from './plan';

const FPS = 30;
/** One unbroken shot. Each key: the time, where it looks, how tall the view is there, how far round and above it stands, and how much it follows the ball. */
const shot = path([
  [0, 9.5, 5.2, 13.6, -16, 3, 0], [1.1, 10.6, 3.6, 12.4, -10, 5, 0.1], [1.9, 20.5, 3.6, 12.4, 2, 5, 0.2], [3.0, 29.5, 3.5, 12, 8, 6, 0], [4.4, 30.6, 3.4, 11.4, 9, 6, 0], [5.2, 29.6, 1.8, 11.6, 6, 8, 0],
  [5.9, 24, -5, 20, 0, 5, 0], [7.2, 20, -6.6, 25, -2, 2, 0], [8.5, 15.4, -7.2, 22.6, -5, 2, 0], [9.4, 5.5, -10.2, 11.6, -7, 6, 0], [10.2, 5.6, -10.6, 9.4, -4, 6, 0.3], [11.4, 12, -10.5, 9.2, 0, 6, 0.3], [12.6, 18.4, -10.5, 9.2, 4, 6, 0.3], [13.9, 28, -10.6, 9.4, 7, 6, 0.3], [15.2, 35.2, -10.6, 9.8, 6, 6, 0.2],
  [16.2, 32, -17, 13, 1, 5, 0], [17.2, 27.4, -19.4, 14.4, -5, 4, 0], [18.1, 25, -23, 15.4, -5, 4, 0], [18.8, 16.6, -30.6, 17.6, -6, 4, 0], [20.3, 16.4, -32.2, 17.6, -3, 4, 0], [21.3, 15.8, -37, 15.6, 2, 4, 0], [22.2, 13.4, -38, 15, 6, 4, 0],
  [23.0, 7, -47.6, 13.5, -8, 6, 0.2], [23.9, 13.8, -48.6, 16.8, -18, 6, 0], [25.0, 16.6, -49, 18, -24, 6, 0], [26.3, 16.6, -50, 17.6, -26, 8, 0], [28.4, 15.6, -51.4, 16.8, -15, 7, 0], [29.8, 11.5, -52.2, 13.4, -8, 6, 0.1], [30.8, 15.4, -52.2, 12.6, 0, 5, 0.2], [31.7, 22.6, -52, 13.6, 5, 5, 0], [33.2, 23.8, -52.2, 13.6, 6, 5, 0], [34.9, 23.4, -52.2, 13, 3, 5, 0],
  [36.2, 20.2, -55.4, 18.6, -2, 6, 0], [37.5, 19.8, -55.6, 19, -3, 6, 0], [39.3, 20, -55.6, 18.8, 2, 6, 0], [40.5, 24.6, -51.6, 17.6, 5, 5, 0], [41.4, 28, -51, 14.6, 8, 5, 0], [42.3, 32, -51, 13, 6, 6, 0.1],
  [43.3, 30.5, -62, 17, -2, 5, 0.1], [44.2, 21.2, -67.2, 21.6, -5, 3, 0], [45.8, 19.6, -67.4, 21.8, -3, 3, 0], [47, 20.6, -68.2, 21.4, 3, 3, 0], [48.0, 24.4, -78, 16.6, 8, 4, 0], [49.5, 20, -78.2, 18.2, 0, 4, 0], [50.25, 14.6, -85.6, 15, -6, 5, 0.1], [51.1, 15.8, -88.1, 13.6, 2, 4, 0], [51.55, 15.4, -88.5, 13.6, 2, 4, 0], [52.0, 12, -91, 13.4, 1, 5, 0.1],
  [52.7, 9.4, -99.4, 15.4, -8, 4, 0], [53.5, 14.5, -100, 15.6, -4, 4, 0.1], [54.6, 21, -100, 15.6, 2, 4, 0.1], [55.7, 30.4, -100.2, 15.4, 6, 4, 0], [56.7, 40, -103.4, 13, 2, 5, 0], [57.2, 41.4, -102.4, 12, -5, 4, 0],
], ), ride = (t: number) => go(t, 56.9, 57.3) * (1 - go(t, 60.0, 60.5));
const land = path([[59.6, 36, 3, 14, -6, 4, 0], [60.5, 34.5, 3.2, 13, -2, 6, 0], [61.2, 29.5, 3.6, 12.6, 6, 6, 0], [61.9, 14.2, 3.7, 15.6, 1, 5, 0], [62.5, 12.4, 3.6, 15, -7, 4, 0], [63.1, 12.8, 3.2, 15.8, -6, 4, 0], [64.2, 20.2, 0.2, 25, -2, 2.5, 0], [65.2, 21.6, -0.6, 27.6, 0, 1.5, 0]]);

export function camera(t: number): Cam {
  const K = t < 58.7 ? shot(t) : land(t), b = near(t, 0.34), r = ride(t); let [x, y, h, yaw, pit] = K; const f = K[5]; x = mix(x, b[0], f); y = mix(y, b[1], f);
  if (r > 0) { x = mix(x, 38.8, r); y = mix(y, near(t, 0.08)[1] + 2.1, r); h = mix(h, 12.4 + 3 * go(t, 57.3, 58.6) - 2 * go(t, 59.3, 60.2), r); yaw = mix(yaw, -7, r); pit = mix(pit, 3, r); }
  const fov = 27, D = h / 2 / Math.tan(fov * Math.PI / 360), a = yaw * Math.PI / 180, e = pit * Math.PI / 180, z = -2.2, drift = [0.05 * Math.sin(t * 0.9), 0.04 * Math.sin(t * 1.3 + 1)];
  const at: V3 = [x, y, z], pos: V3 = [x + Math.sin(a) * Math.cos(e) * D + drift[0], y + Math.sin(e) * D + drift[1], z + Math.cos(a) * Math.cos(e) * D]; return { pos, at, fov, focus: D, lens: 0.16 * h / 11, roll: 0 };
}
function light(t: number): Look {
  const hall = go(t, 22.5, 23.5) * (1 - go(t, 39.8, 40.9)), dim = go(t, 32.9, 34.1) * (1 - go(t, 35.35, 36.1));
  return { sun: mix(mix(2.15, 1.5, hall), 0.1, dim), fill: mix(mix(0.92, 0.8, hall), 0.16, dim), spot: 3.4 * dim, lamp: [PILLAR(2) + 0.4, -46, -0.4], reach: 6.5 };
}
/** Gets the letters and the pages, builds the house, and gives back the one function that draws the film at any time. */
export async function start(canvas: HTMLCanvasElement, w: number, h: number, url: (n: string) => string, shadow = 2048) {
  const load = async (n: string, f: string, d: FontFaceDescriptors = {}) => { (document.fonts as unknown as Set<FontFace>).add(await new FontFace(n, `url(${url(`fonts/${f}.woff2`)})`, d).load()); }, pic = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(`assets/${n}.png`); });
  await Promise.all([load('Inter', 'inter-latin', { weight: '400 700' }), load('Inter', 'inter-rupee', { weight: '400 700', unicodeRange: 'U+20B9' }), load('Anek', 'anek-latin', { weight: '500' }), load('Anek Artha', 'anek-artha', { weight: '500' })]);
  const scene = new THREE.Scene(), E = new Engine(canvas, w, h, shadow), { S, b } = build(scene, { pdf: await pic('pdf-glance'), word: await pic('word-glance') }, 3.25);
  const see = (t: number, held: number) => {
    const c = camera(t), H = c.focus * Math.tan(c.fov * Math.PI / 360) + 3.5; S.forEach((s) => { s.g.visible = s.y[0] > c.at[1] - H && s.y[1] < c.at[1] + H; if (s.g.visible) s.up(t, held); });
    const p = ball(t), q = squash(t), turn = -p[0] / R - p[1] * 0.12; b.g.position.set(p[0], p[1] - R * q * 0.9, p[2]); b.g.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); b.in.rotation.set(0.25, 0, turn); return { scene, cam: c, look: light(t) };
  };
  return (t: number, passes = 12) => E.frame(clamp(t, 0, 64.94), passes, FPS, see);
}
void CLOCK;
