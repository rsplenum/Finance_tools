import { at, butter, C, dot, ink, mix, red, ring, smooth, white } from '../kit';
import { camera, Film, View } from '../stage';
import { FACE, gapWords } from '../pictures/engine';
import { DOOR } from '../pictures/finishing';
import { LAST, LEAP, morning, name, night } from '../pictures/street';
import { before, gap1, gap2, ROOMS, ROOM, WHOLE, works } from '../pictures/works';

/** Version 9, "The works": where a loan file is made, cut open. Its voice, music and length are version 6's, bit for bit. */
const FAR: View = { ...WHOLE, z: WHOLE.z * 0.97 }, NEAR: View = { ...WHOLE, x: WHOLE.x - 60, y: WHOLE.y - 6, z: WHOLE.z * 1.035 }, CUT = 35.36;
const eye = (t: number): View => t < CUT
  ? camera(t, { ...FAR, z: FAR.z }, [[16.0, 16.72, WHOLE, (p) => p], [16.72, 17.5, before(0)], [20.45, 21.0, before(1)], [22.6, 23.14, before(2)], [26.6, 27.2, before(3)], [32.75, 33.75, gap1]])
  : camera(t, gap2, [[35.4, 36.25, before(4)], [42.6, 43.2, before(5)], [45.62, 46.3, WHOLE], [46.3, 47.16, NEAR, (p) => p], [47.16, 47.86, before(6)], [51.82, 52.36, before(7)], [56.38, 56.96, before(8)]]);

/** The one dot goes ahead of the camera, through the walls, to the red thing waiting in the next room: [off, there, from, to] as [room, x, y, r]. */
type Spot = [number, number, number, number];
const LEGS: [number, number, Spot, Spot][] = [
  [20.2, 21.15, [0, 1010, 640, 30], [1, 110, 862, 17]], [22.35, 23.25, [1, 110, 862, 17], [2, 800, 560, 26]], [26.35, 27.3, [2, 800, 560, 26], [3, 1405, 88, 24]],
  [42.35, 43.9, [4, FACE.x, FACE.y, 26], [5, 352 + 24, 820, 32]], [51.62, 52.44, [6, 800, 372, 56], [7, 286, 172, 40]], [56.15, 57.05, [7, 286, 172, 40], [8, 645, 446, 27]]];
function courier(c: C, t: number) {
  for (const [a, b, f, g] of LEGS) { if (t < a || t > b) continue; const p = smooth(at(t, a, b)), at2 = (s: Spot) => [ROOMS[s[0]].i * ROOM.dx + s[1], ROOMS[s[0]].j * ROOM.dy + s[2]], A = at2(f), B = at2(g), n = (q: number) => [mix(A[0], B[0], q), mix(A[1], B[1], q) - Math.sin(q * Math.PI) * 190], r = mix(f[3], g[3], p) + 16 * Math.sin(p * Math.PI);
    const air = Math.min(1, Math.sin(p * Math.PI) * 2), edge = 7 * Math.sin(p * Math.PI), TAIL = 22;
    for (const rim of [edge, 0]) for (let i = TAIL; i > 0; i--) { const [x, y] = n(Math.max(0, p - i * 0.0046)); dot(c, x, y, r * (1 - (i / TAIL) * 0.86) * air + rim, rim ? white : red); } // the comet's tail is one shape: its rim first, then its red
    const [x, y] = n(p); ring(c, x, y, r + 3, 7 * Math.sin(p * Math.PI), white); dot(c, x, y, r, red); }
}
const through = (c: C, t: number) => { works(c, t, eye(t), () => courier(c, t)); if (t > 33.2 && t < CUT) gapWords(c, t); };
export const film: Film = {
  name: 'works', frames: 3896, poster: 16.66, sound: '../site/public/film/v7', pictures: ['pdf-glance', 'word-glance'],
  scenes: [
    { a: 0, ground: white, draw: name }, { a: 2.08, d: 0.5, x: LEAP.x, y: LEAP.y, r: LEAP.r, ground: ink, draw: night },
    { a: 16.02, d: 0.6, x: LAST.x, y: LAST.y, r: LAST.r * 0.96, ground: red, draw: through },
    { a: 60.4, d: 0.56, x: DOOR.x, y: DOOR.y, r: 120, ground: butter, draw: morning }],
};

