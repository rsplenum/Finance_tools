import { amber, amber3, butter, box, C, dot, green, green2, indigo, ink, ink2, ink3, mint2, mist, paper, paper2, red, red2, red3, rnd, white, wide, word } from '../kit';
import { block, cloud, gear, person, poly, smoke, tree } from '../parts';
import { van } from './town';
import { frame, look, seen, View } from '../stage';
import { benches, questions, schedule } from './asking';
import { desk, EDGE, engine, FACE } from './engine';
import { door, files, formulas, statements } from './finishing';

/**
 * The works: the house where a loan file is made, cut open. Nine rooms, three floors, one way through them: along the top
 * floor, back along the middle one, out along the ground. The camera lives in this world; a room is a full frame at z = 1.
 */
export const ROOM = { dx: 1640, dy: 940 }, wall = 40;
type Room = { i: number; j: number; ground: string; draw: (c: C, t: number, z: number) => void };
export const ROOMS: Room[] = [{ i: 0, j: 0, ground: red, draw: questions }, { i: 1, j: 0, ground: butter, draw: schedule }, { i: 2, j: 0, ground: indigo, draw: benches }, { i: 2, j: 1, ground: ink, draw: engine }, { i: 1, j: 1, ground: amber, draw: desk }, { i: 0, j: 1, ground: indigo, draw: statements }, { i: 0, j: 2, ground: green, draw: formulas }, { i: 1, j: 2, ground: mist, draw: files }, { i: 2, j: 2, ground: red, draw: door }];
/** The camera's place in front of room k, whole in the frame. */
export const before = (k: number): View => ({ x: ROOMS[k].i * ROOM.dx + 800, y: ROOMS[k].j * ROOM.dy + 450, z: 1 });
/** A view inside room k, in the room's own units. */
export const into = (k: number, x: number, y: number, z: number): View => ({ x: ROOMS[k].i * ROOM.dx + x, y: ROOMS[k].j * ROOM.dy + y, z });
export const WHOLE: View = { x: 2440, y: 1080, z: 0.2275 };
/** Far enough in, only the edge of a disc fills the frame: the query's disc, then the desk's, which is the same one. */
export const CLOSE = 41, gap1 = into(3, EDGE.x + EDGE.r * 0.9735, EDGE.y, CLOSE), gap2 = into(4, FACE.x + FACE.r * 0.9735, FACE.y, (CLOSE * EDGE.r) / FACE.r);

const LEFT = -60, RIGHT = 4940, TOP = -60, FOOT = 2840;
/** The morning behind it. */
function sky(c: C, t: number) {
  box(c, -3000, -3000, 11000, 9000, 0, red); [[4700, '#DB4438'], [4200, red3], [3720, '#F28B4E'], [3260, amber]].forEach(([r, col]) => dot(c, 2440, 3000, Number(r), String(col)));
  for (let i = 0; i < 7; i++) cloud(c, [-500, 250, 4300, 5250, -820, 5600, 4760][i] + 60 * Math.sin(t * 0.5 + i), [160, -470, -520, 300, 1000, 1180, -120][i], [250, 190, 210, 280, 230, 240, 150][i], i % 3 === 1 ? butter : white);
  for (let i = 0; i < 16; i++) { const x = -1500 + i * 520, h = 420 + 700 * rnd(i + 40); box(c, x, FOOT - h, 440, h, 16, ['#E4912C', '#DE8427'][i % 2]); for (let k = 0; k < 12; k++) if (rnd(i * 13 + k) > 0.35) dot(c, x + 90 + (k % 3) * 130, FOOT - h + 90 + Math.floor(k / 3) * 120, 26, amber3); }
}
/** The wheels at its sides, its roof, its chimneys and its name. */
function roof(c: C, t: number) {
  gear(c, LEFT + 40, 1690, 520, 22, t * 0.5, ink3, { dark: ink2, hub: amber, pin: ink, holes: 7 }); gear(c, RIGHT - 30, 640, 470, 20, -t * 0.55, mint2, { dark: green, hub: ink, pin: amber, holes: 7 }); gear(c, RIGHT + 110, 1560, 430, 18, t * 0.6, red, { dark: red2, hub: ink, pin: amber, holes: 6 });
  // the roof: saw-teeth of glass, two chimneys, and the name
  [[520, 470], [4260, 560]].forEach(([x, h], i) => { smoke(c, x + 110, TOP - h - 40, t + i, white, { n: 8, high: 620, r: 92, drift: 260, rate: 0.2 }); block(c, x, TOP - h, 220, h, 14, red, red2, 0); box(c, x + 150, TOP - h, 70, h, 0, red2); box(c, x - 26, TOP - h - 30, 272, 76, 18, ink); });
  for (let i = 0; i < 8; i++) { const x = LEFT + i * 625, w = 625; poly(c, [[x, TOP], [x, TOP - 210], [x + w, TOP]], i % 2 ? green : '#157253'); poly(c, [[x + 46, TOP - 24], [x + 46, TOP - 146], [x + 408, TOP - 24]], amber3); }
  const S = 372, a = wide(c, 'Artha', S, 500, true); c.font = `500 ${S}px 'Anek Artha'`; c.letterSpacing = '0px'; const hs = a / c.measureText('अर्थ').width, g = wide(c, 'ganit', S, 500, true), w = a + g + 320, x0 = 2440 - w / 2; for (let i = 0; i < 6; i++) { const x = x0 + 120 + (i * (w - 240)) / 5; box(c, x - 16, -240, 32, 200, 0, ink); }
  block(c, x0, -772, w, 572, 70, ink, '#0A1028', 26); block(c, x0 + 46, -726, w - 92, 462, 44, white, paper2, 0); const n = 34; for (let i = 0; i < n; i++) { const on = (i + Math.floor(t * 9)) % 3 ? amber : white; dot(c, x0 + 46 + (i * (w - 92)) / (n - 1), -749, 12, on); dot(c, x0 + 46 + (i * (w - 92)) / (n - 1), -240, 12, on); }
  c.font = `500 ${S * hs}px 'Anek Artha'`; c.letterSpacing = '0px'; c.textAlign = 'left'; c.fillStyle = ink; c.fillText('अर्थ', x0 + 160, -335); word(c, 'ganit', x0 + 160 + a, -335, S, red, { brand: true });
}
/** The street in front. */
function street(c: C, t: number) {
  // the street in front
  box(c, -3000, FOOT, 11000, 84, 0, paper2); box(c, -3000, FOOT + 84, 11000, 3000, 0, ink); for (let i = 0; i < 30; i++) box(c, -2900 + i * 300 - ((t * 0) % 300), FOOT + 176, 170, 18, 9, amber);
  [[-330, 620], [-700, 480], [5250, 560], [5600, 700]].forEach(([x, h]) => tree(c, x, FOOT + 40, h)); c.save(); c.translate(-560 + ((t * 420) % 7600) - 400, FOOT + 176); c.scale(2.6, 2.6); van(c, 0, 0, red, red2); c.restore();
  person(c, 5060, FOOT + 90, 330, { body: indigo, dark: ink2, legs: ink, step: t * 7 }); person(c, -160, FOOT + 90, 320, { body: green, dark: green2, legs: ink2, cut: 1, step: t * 7 + 1 });
}

/** When a room is seen from outside before or after its own minute, it is at work on this moment of it. */
const AT = [19.9, 22.2, 26.2, 30.6, 41.2, 44.95, 49.3, 55.7, 57.3];
const when = (k: number, t: number, away: boolean) => (t < 17.7 && k ? AT[k] + (t - 16.08) * 0.8 : t > 44 && t < 48.6 && k > 6 ? AT[k] + (t - 45.7) * 0.25 : away ? AT[k] + (t - 60.3) * 0.4 : t);
/** The house itself, seen through a view: only the rooms in the frame are drawn. */
export function house(c: C, t: number, v: View, away = false) {
  const far = v.z < 0.97; if (far) { roof(c, t); box(c, LEFT + 26, TOP + 30, RIGHT - LEFT, FOOT - TOP - 30, 24, ink); }
  box(c, LEFT, TOP, RIGHT - LEFT, FOOT - TOP, far ? 24 : 0, paper); const now = frame.at;
  ROOMS.forEach((r, k) => { const x = r.i * ROOM.dx, y = r.j * ROOM.dy; if (!seen(v, x, y, 1600, 900)) return; frame.at = when(k, now, away); c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, 1600, 900); c.clip(); c.fillStyle = r.ground; c.fillRect(-20, -20, 1640, 940); r.draw(c, when(k, t, away), v.z); c.restore(); }); frame.at = now;
  if (v.z < 3) { // the floors: a band of lamps runs along each, the way the work goes
    for (let j = 0; j < 2; j++) for (let i = 0; i < 82; i++) { const x = i * 60 + 10, y = (j + 1) * ROOM.dy - 20; if (Math.abs(x - v.x) < 840 / v.z && Math.abs(y - v.y) < 470 / v.z) dot(c, x, y, 8, (i * (j ? -1 : 1) + Math.floor(t * 14)) % 4 ? paper2 : red); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) for (let k = 0; k < 15; k++) { const x = (i + 1) * ROOM.dx - 20, y = j * ROOM.dy + 30 + k * 60; if (Math.abs(x - v.x) < 840 / v.z && Math.abs(y - v.y) < 470 / v.z) dot(c, x, y, 8, (k + Math.floor(t * 14)) % 4 ? paper2 : red); }
  }
}
/** The whole of it, its street and its sky, through the camera. */
export function works(c: C, t: number, v: View, over?: () => void) { look(c, v, () => { if (v.z < 0.97) sky(c, t); house(c, t, v); if (v.z < 0.97) street(c, t); over?.(); }); }
