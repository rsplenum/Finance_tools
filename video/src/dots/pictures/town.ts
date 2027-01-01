import { amber, amber2, amber3, at, box, butter, butter2, C, clamp, dot, go, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, mint, mist, mist2, mix, paper, paper2, paper3, red, red2, red3, ring, rnd, spring, TAU, tint, W, white, word } from '../kit';
import { ball, bar, block, cloud, half, lamp, person, poly, rivets, smoke, stars, tree } from '../parts';

/** The street: the owner's factory, its windows one for every lakh of the project's cost, and the bank across the road. */
export const WIN = { cols: 9, rows: 6, dx: 62, dy: 58, r: 21 };
/** Where window i stands, from the factory's left foot. */
export const pane = (i: number) => ({ x: 88 + (i % WIN.cols) * WIN.dx, y: -396 + Math.floor(i / WIN.cols) * WIN.dy });

type Day = { night: number };
const pick = (d: Day, day: string, night: string) => tint(day, night, d.night);

/** The factory, its foot at x, y. `lit(i)` is the colour of window i, or nothing for a dark one. */
export function factory(c: C, x: number, y: number, t: number, lit: (i: number) => string | null, { night = 1 }: Partial<Day> = {}) {
  const d = { night }, wall = pick(d, red, '#8E1F24'), dark = pick(d, red2, '#6B161D'), roof = pick(d, indigo2, '#222E66'), glass = pick(d, mist, '#4A59A0'); c.save(); c.translate(x, y);
  ([[520, 250], [610, 196]] as const).forEach(([X, h], k) => { poly(c, [[X - 26, -440], [X - 20, -440 - h], [X + 20, -440 - h], [X + 26, -440]], dark); poly(c, [[X - 26, -440], [X - 20, -440 - h], [X + 6, -440 - h], [X + 8, -440]], wall); box(c, X - 27, -452 - h, 54, 20, 6, pick(d, butter, '#B9A873')); box(c, X - 23, -400 - h, 46, 14, 0, pick(d, butter, '#B9A873')); smoke(c, X, -462 - h, t + k * 1.7, pick(d, '#FFFFFF', '#46538F'), { n: 7, high: 190, r: 27, drift: -120, rate: 0.2 }); });
  for (let i = 0; i < 4; i++) { const X = 24 + i * 152; poly(c, [[X, -436], [X, -526], [X + 152, -436]], roof); poly(c, [[X + 14, -450], [X + 14, -502], [X + 100, -450]], glass); }
  box(c, 24, -440, 608, 440, 0, dark); box(c, 24, -440, 584, 440, 0, wall); box(c, 10, -446, 636, 18, 5, pick(d, butter, '#B9A873'));
  for (let i = 0; i < 54; i++) { const p = pane(i), l = lit(i); dot(c, p.x, p.y, WIN.r + 5, dark); dot(c, p.x, p.y, WIN.r, l ?? pick(d, '#5D1013', '#3A1030')); if (l) { dot(c, p.x - 6, p.y - 6, 5, white); } }
  box(c, 0, -52, 656, 52, 0, pick(d, '#7E1716', '#4E1019')); box(c, 250, -62, 156, 62, 8, pick(d, ink, '#0D1330')); for (let i = 0; i < 4; i++) box(c, 258, -54 + i * 13, 140, 8, 3, pick(d, ink3, '#2A3567')); lamp(c, 224, -40, 8, amber, amber2, 1); lamp(c, 432, -40, 8, amber, amber2, 1);
  box(c, 648, -250, 96, 250, 0, pick(d, indigo2, '#1A2557')); box(c, 648, -250, 78, 250, 0, pick(d, indigo, '#26346F')); half(c, 696, -250, 48, pick(d, indigo3, '#33427F')); for (let i = 0; i < 4; i++) box(c, 648, -206 + i * 54, 96, 9, 0, pick(d, indigo2, '#1A2557')); bar(c, [[626, -360], [694, -360], [694, -292]], 20, pick(d, amber, '#B0822F'), pick(d, amber2, '#8A6322'), 24);
  c.restore();
}

/** The bank, its foot's middle at x, y, `open` its door. */
export function bank(c: C, x: number, y: number, open: number, { night = 1 }: Partial<Day> = {}) {
  const d = { night }, stone = pick(d, '#FFF7E6', '#B7C0E2'), shade = pick(d, '#E3D3AE', '#8591C4'), deep = pick(d, '#C9B384', '#5D6AA6'), blue = pick(d, indigo, '#3B4A90'); c.save(); c.translate(x, y);
  half(c, 0, -420, 120, pick(d, green2, '#1E4A55')); c.save(); c.beginPath(); c.rect(-120, -540, 190, 120); c.clip(); half(c, 0, -420, 120, pick(d, green3, '#2C6A70')); c.restore(); box(c, -7, -590, 14, 60, 4, deep); dot(c, 0, -594, 15, amber); box(c, -150, -430, 300, 26, 0, shade);
  poly(c, [[-300, -330], [0, -446], [300, -330]], shade); poly(c, [[-272, -338], [0, -440], [212, -338]], stone); ball(c, 0, -376, 32, amber, amber2); word(c, '₹', 0, -360, 42, ink, { align: 'center', weight: 700 }); box(c, -304, -332, 608, 34, 4, stone); box(c, -304, -306, 608, 10, 0, deep);
  box(c, -270, -298, 540, 262, 0, blue); for (let i = 0; i < 4; i++) { const X = [-196, -112, 112, 196][i]; half(c, X, -190, 24, night > 0.5 ? amber : mist); box(c, X - 24, -191, 48, 96, 0, night > 0.5 ? amber : mist); box(c, X - 2.5, -214, 5, 120, 0, blue); box(c, X - 24, -150, 48, 5, 0, blue); }
  half(c, 0, -176, 62, pick(d, amber3, amber)); box(c, -62, -177, 124, 141, 0, open > 0.02 ? amber3 : blue); if (open > 0.02) { half(c, 0, -60, 30, butter); box(c, -30, -61, 60, 25, 0, butter); }
  const w = 62 * (1 - open * 0.82); ([-1, 1] as const).forEach((s) => { c.save(); c.translate(s * 62, 0); c.scale(-s * w / 62, 1); c.beginPath(); c.moveTo(0, -36); c.lineTo(0, -176); c.arc(62, -176, 62, Math.PI, Math.PI * 1.5); c.lineTo(62, -36); c.closePath(); c.fillStyle = s < 0 ? green3 : green; c.fill(); dot(c, 22, -150, 6, amber); dot(c, 22, -110, 6, amber); dot(c, 22, -70, 6, amber); ring(c, 50, -104, 7, 4, amber); c.restore(); });
  for (let i = 0; i < 6; i++) { const X = [-252, -154, -84, 84, 154, 252][i]; box(c, X - 19, -298, 38, 262, 0, shade); box(c, X - 19, -298, 26, 262, 0, stone); box(c, X - 6, -290, 4, 250, 0, shade); box(c, X - 27, -302, 54, 16, 7, stone); box(c, X - 27, -50, 54, 16, 5, stone); }
  [[320, 14], [344, 13], [368, 12]].forEach(([w2, h], i) => { box(c, -w2, -36 + i * 12, w2 * 2, h, 2, i % 2 ? shade : stone); }); c.restore();
}

export const streetlight = (c: C, x: number, y: number, on: number, col = ink3) => { if (on > 0) poly(c, [[x + 34, y - 250], [x + 72, y - 250], [x + 150, y], [x - 40, y]], '#2B3768'); box(c, x - 5, y - 262, 10, 262, 3, col); box(c, x - 14, y - 16, 28, 16, 4, col); bar(c, [[x, y - 250], [x, y - 282], [x + 54, y - 282]], 9, col, col, 20); half(c, x + 54, y - 250, 24, col); dot(c, x + 54, y - 249, 12, on ? amber3 : paper2); };
/** A van on the road, its wheels turned by how far it has gone. */
export function van(c: C, x: number, y: number, col: string, dark: string, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); box(c, -96, -92, 128, 74, 12, dark); box(c, -96, -92, 128, 62, 12, col); c.fillStyle = col; c.beginPath(); c.moveTo(24, -78); c.lineTo(60, -78); c.quadraticCurveTo(74, -78, 82, -56); c.lineTo(96, -48); c.lineTo(96, -18); c.lineTo(24, -18); c.closePath(); c.fill(); poly(c, [[38, -68], [60, -68], [72, -48], [38, -48]], mist); box(c, -96, -30, 192, 12, 5, dark); dot(c, 92, -32, 6, amber3); ball(c, -32, -62, 17, white, mist2); [-56, 54].forEach((X) => { dot(c, X, -16, 18, ink); dot(c, X, -16, 8, mist); const a = x / 18 / s; dot(c, X + Math.cos(a) * 12, -16 + Math.sin(a) * 12, 2.5, mist); }); c.restore(); }

/** The hills and the far town behind the street, moving slower than it: `px` is how far the street has slid. */
export function backdrop(c: C, t: number, px: number, { night = 1 }: Partial<Day> = {}) {
  const d = { night }; if (night > 0.5) stars(c, t, '#8E9CD8', 70);
  for (let i = 0; i < 5; i++) ball(c, (i * 430 - 60) - px * 0.15, 960, 300 + 60 * rnd(i + 4), pick(d, '#8FD6B0', '#1B2552'), pick(d, '#7AC69C', '#182148'), 0.06);
  for (let i = 0; i < 26; i++) { const X = i * 82 - 60 - px * 0.35, h = 90 + 150 * rnd(i + 20), col = pick(d, ['#F3A98F', '#F7C97C', '#9FB4EC', '#F0D9A8'][i % 4], ['#202B5E', '#25316A', '#1E2857', '#293670'][i % 4]); box(c, X, 790 - h, 76, h, 4, col); if (i % 3 === 0) half(c, X + 38, 790 - h, 30, col); if (i % 5 === 1) poly(c, [[X, 790 - h], [X + 38, 790 - h - 40], [X + 76, 790 - h]], col); for (let k = 0; k < 6; k++) if (rnd(i * 7 + k) > 0.4) dot(c, X + 20 + (k % 2) * 36, 790 - h + 24 + Math.floor(k / 2) * 34, 6, night > 0.5 ? (rnd(i * 9 + k) > 0.55 ? amber2 : ink3) : white); }
}
