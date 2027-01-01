import { amber, amber2, at, butter, butter2, C, clamp, dot, go, green3, green, indigo, indigo2, indigo3, ink, ink2, mint, mist, mix, out, red, red2, rnd, ring, say, show, smooth, spring, W, white, wide } from '../kit';
import { ball, belt, block, coin, gear, mesh, person, smoke, tree } from '../parts';
import { camera, Film, frame, look, View } from '../stage';
import { asks, LOW, num, SIX } from '../pictures/asking';
import { measure, stop } from '../pictures/engine';
import { bank, factory, van } from '../pictures/town';

/**
 * The starter: eleven seconds with everything a film in the dot language does, once. Copy this file, give it a name, and change
 * the title, the picture and the last line (TEMPLATE.md says how). It has no sound, so its times are round seconds.
 *   1  the dot crosses an empty ground and writes the title           0.0 to 2.6
 *   2  the scene opens out of the dot, and a machine does the work     2.6 to 5.6
 *   3  the camera goes to the answer: a disc against the bank's ring  5.6 to 8.6
 *   4  the dot lands as the full stop of the name                     8.6 to 11
 */
const TITLE = 'Cash for the EMIs', NAME = SIX[LOW].label, HAS = num(String(stop(99).low)), ASKS = num(SIX[LOW].level); // figures: always read, never typed

/* ——— 1: the title ——— */
const DROP = { x: 1448, y: 640, r: 40 };
function title(c: C, t: number) {
  for (let i = 0; i < 5; i++) ring(c, 800, 450, (240 + i * 170) * out(at(t, 0, 1.1)), 26, i % 2 ? '#FBE7B2' : '#F8DC92'); // a quiet ground that opens with the dot
  asks.forEach((a, i) => { const k = spring(t, 0.7 + i * 0.1, 1.9, 9); if (k <= 0) return; c.save(); c.translate(410 + i * 156, 700); c.scale(0.62 * k, 0.62 * k); dot(c, 7, 9, 100, '#DDB95F'); dot(c, 0, 0, 100, a.ground); a.draw(c, t + i); c.restore(); });
  const w = wide(c, TITLE, 150), x0 = 800 - w / 2, p = go(t, 0.2, 1.3), leap = smooth(at(t, 1.9, 2.5)); say(c, TITLE, 800, 430, 150, ink, 0.45, 99, t, { align: 'center', step: 0.2 });
  const x = mix(-60, x0 + w + 44, p), y = 410 - Math.abs(Math.sin(p * Math.PI * 3)) * 190 * (1 - p); dot(c, mix(x, DROP.x, leap), mix(y, DROP.y, leap) - Math.sin(leap * Math.PI) * 90, mix(24, DROP.r, leap), red);
}

/* ——— 2 and 3: one world, 3,200 wide, and a camera that goes along it ——— */
const WORK: View = { x: 800, y: 450, z: 1 }, ANSWER: View = { x: 2400, y: 450, z: 1 }, MIN = { x: 2090, y: 420, r: 212 };
function world(c: C, t: number) {
  const v = camera(t, WORK, [[5.3, 6.1, ANSWER]]), turn = t * 0.9, late = spring(t, 6.0, 1.3, 6);
  look(c, v, () => {
    for (let i = 0; i < 26; i++) dot(c, 120 + rnd(i) * 3000, 80 + rnd(i + 50) * 560, 60 + rnd(i + 90) * 110, i % 2 ? '#2F4AB2' : '#284099'); c.fillStyle = indigo2; c.fillRect(0, 760, 3200, 140); // the ground, its depth flat discs
    for (let i = 0; i < 48; i++) dot(c, 36 + i * 67, 778, 5, indigo3);
    // the machine: money in on a belt, two gears, and the cash out to the next room
    belt(c, -60, 640, 560, 56, t * 190, indigo3, ink2, 760); for (let i = 0; i < 9; i++) { const x = ((t * 190 + i * 150) % 900) - 120; if (x < 610) coin(c, x, 560 - 62, 50, 1); }
    block(c, 560, 250, 620, 510, 34, ink, '#0B1130', 16); smoke(c, 690, 220, t, mist, { r: 22, high: 190 }); block(c, 650, 190, 80, 70, 10, red, red2, 8); dot(c, 870, 500, 214, '#232E62');
    gear(c, 800, 455, 128, 14, turn, amber, { dark: amber2, hub: red }); gear(c, 972, 590, 82, 9, mesh(800, 455, 14, turn, 972, 590, 9), mint, { dark: green3, hub: ink }); ring(c, 870, 500, 214, 20, mist);
    belt(c, 1160, 3260, 640, 44, t * 190, green3, green, 760, 9); for (let i = 0; i < 20; i++) { const x = 1160 + ((t * 190 + i * 118) % 2360); dot(c, x, 640 - 46, 26, mint); }
    person(c, 1390, 764, 360, { body: red, dark: red2, l: [-0.16, 0.2], r: [0.2, -0.02 + 0.04 * Math.sin(t * 5)] }); tree(c, 1640, 764, 360);
    // the answer: what the case has, a disc; what the bank asks, a ring round it
    dot(c, MIN.x, MIN.y, 372, ink); measure(c, MIN.x, MIN.y, MIN.r, Math.sqrt(HAS / ASKS) * late, 1, green3, green, 10, red);
    const run = Math.min(HAS, HAS * out(at(frame.at, 6.0, 6.9))); show(c, run.toFixed(2), MIN.x, MIN.y + 54, 168, white, 6.05, 99, t, { align: 'center' });
    say(c, NAME, 2540, 250, 84, white, 6.3, 99, t); say(c, 'Benchmark', 2540, 366, 60, mist, 6.6, 99, t); show(c, ASKS.toFixed(2), 2534, 494, 140, amber, 6.7, 99, t);
  });
  if (t < 5.5) say(c, 'Money in, costs out', 800, 858, 84, white, 3.1, 5.1, t, { align: 'center', step: 0.16 });
}

/* ——— 4: the name, closed by the dot ——— */
function end(c: C, t: number) {
  for (let i = 4; i > 0; i--) dot(c, 800, 1010, 250 + i * 190, ['', '#F9C55E', '#FACC70', '#FBD383', butter2][i]); ball(c, 800, 1010, 300, amber, amber2, 0.06); // a sun of flat rings
  c.save(); c.translate(0, 340 * (1 - clamp(spring(t, 8.6, 1.4, 7), 0, 1.03))); c.save(); c.translate(150, 836); c.scale(0.62, 0.62); factory(c, 0, 0, t, (i) => (i < (t - 8.7) * 60 ? (i % 3 ? mint : amber) : null), { night: 0, puff: 0.3 }); c.restore(); c.save(); c.translate(1230, 836); c.scale(0.62, 0.62); bank(c, 0, 0, go(t, 9.4, 10.1), { night: 0 }); c.restore();
  tree(c, 640, 836, 190); tree(c, 1060, 836, 220); person(c, 900, 836, 210, { body: indigo, dark: indigo2, cut: 2, r: [0.24, -0.1] }); c.fillStyle = ink; c.fillRect(0, 834, W, 420); for (let i = 0; i < 14; i++) c.fillRect(-60 + i * 130, 866, 66, 7); van(c, -140 + (t - 8.6) * 560, 876, red, red2, 0.9); c.restore();
  const S = 200, w = (s: string) => wide(c, s, S, 500, true), a = w('artha'), g = w('ganit'), m = w('com'), gap = 78, x = 800 - (a + g + gap + m) / 2, y = 300, fall = spring(t, 9.2, 1.7, 7), d = x + a + g + gap / 2;
  say(c, 'artha', x, y, S, ink, 8.85, 99, t, { brand: true, weight: 500 }); say(c, 'ganit', x + a, y, S, red, 8.95, 99, t, { brand: true, weight: 500 }); say(c, 'com', x + a + g + gap, y, S, ink, 9.45, 99, t, { brand: true, weight: 500 });
  if (t > 9) dot(c, d, mix(-60, y - 22, Math.min(1.04, fall)), 24, red); const k = at(t, 9.42, 10.1); if (k > 0 && k < 1) ring(c, d, y - 22, 24 + 150 * out(k), 9 * (1 - k), red);
}

export const film: Film = {
  name: 'starter', frames: 660, poster: 7.6,
  scenes: [
    { a: 0, ground: butter, draw: title },
    { a: 2.45, x: DROP.x, y: DROP.y, r: DROP.r, ground: indigo, draw: world },
    { a: 8.55, x: 490, y: 420, r: 326, ground: '#FBDA93', draw: end }],
};
