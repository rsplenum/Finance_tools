import { press } from '../../dscr-case';
import { amber, amber2, box, butter, C, dash, dot, green, green3, H, indigo, indigo2, indigo3, ink, ink2, inside, mint, mist, mist2, paper, red, red2, ring, rs, skin, TAU, W, white, word } from '../kit';
import { ball, bar, belt, block, bulb, bust, cloud, coin, coins, collar, dial, flow, folder, gear, half, hanging, lamp, leaf, lines, mesh, needle, person, plant, plate, poly, rivets, smoke, stars, tick, tree, way } from '../parts';
import { Film } from '../stage';
import { asks } from '../pictures/asking';
import * as bridge from '../pictures/bridge';
import { cabin } from '../pictures/cabin';
import { measure } from '../pictures/engine';
import { weather } from '../pictures/finishing';
import { seven } from '../pictures/seven';
import { backdrop, bank, factory, streetlight, van } from '../pictures/town';

/**
 * The catalogue: every drawing there is to use again, each under the name that calls it, drawn by the code itself so it is never
 * out of date. Five sheets, one every ten seconds. A new drawing gets its place here.
 *   node scripts/dots.mjs look catalogue <folder> 2,12,22,32,42 --w 1600
 */
type Item = [string, (c: C, t: number) => void];
/** A sheet: n cells across, each drawn round its own middle, its name under it. */
const sheet = (title: string, across: number, down: number, items: Item[], z = 1, tag = 22) => (c: C, t: number) => {
  word(c, title, 44, 62, 40, ink, { weight: 700 }); const w = (W - 60) / across, h = (H - 104) / down;
  items.forEach(([name, draw], i) => { const x = 30 + w * (i % across), y = 86 + h * Math.floor(i / across); box(c, x + 6, y + 6, w - 12, h - 12, 18, white); c.save(); inside(c, () => c.roundRect(x + 6, y + 6, w - 12, h - 12 - tag * 1.9, 14), () => { c.translate(x + w / 2, y + (h - tag * 1.9) / 2); c.scale(z, z); draw(c, t); }); c.restore(); word(c, name, x + w / 2, y + h - 22, tag, ink, { align: 'center' }); });
};

const parts: Item[] = [
  ['ball', (c) => { ball(c, -34, 6, 46, red, red2); ball(c, 52, 24, 28, amber, amber2); }],
  ['block', (c) => block(c, -66, -42, 132, 84, 14, indigo, indigo2)],
  ['bar, collar', (c) => { bar(c, [[-84, 30], [0, 30], [0, -34], [84, -34]], 26, mist, mist2); collar(c, -44, 30, 26, false, amber, amber2); }],
  ['gear, mesh', (c, t) => { const a = t * 0.8; gear(c, -30, -6, 50, 12, a, amber, { dark: amber2, hub: red }); gear(c, 42, 30, 29, 7, mesh(-30, -6, 12, a, 42, 30, 7), mint, { dark: green3, hub: ink }); }],
  ['belt', (c, t) => { belt(c, -84, 84, 0, 30, t * 60, indigo3, ink2, 56, 2); }],
  ['way, flow', (c, t) => { const w = way([[-90, 36], [10, 36], [10, -40], [90, -40]], 26); bar(c, [[-90, 36], [10, 36], [10, -40], [90, -40]], 30, green3, green); flow(c, w, t * 60, 26, 7, mint); }],
  ['lamp', (c) => { lamp(c, -38, 0, 26, mint, green, 1, '#DDF3E6'); lamp(c, 38, 0, 26, red, red2, 0); }],
  ['hanging', (c) => hanging(c, 0, -120, -38, 30, red, red2, '#FDEBB9', 100)],
  ['smoke', (c, t) => smoke(c, -24, 62, t, mist2, { high: 120, r: 17, drift: 50 })],
  ['rivets, poly, half', (c) => { half(c, -40, 20, 40, green3); poly(c, [[20, 20], [56, -40], [88, 20]], indigo); rivets(c, -76, 42, 76, 42, 9, 5, amber2); }],
  ['skin', (c) => { dot(c, -34, 0, 38, red); dot(c, 44, 0, 24, red); skin(c, -34, 0, 38, 44, 0, 24, red); }],
  ['dash', (c) => { dash(c, -70, 26, 52, -18, 20, red); }],
  ['person, cut 0', (c) => person(c, 0, 72, 140, { l: [-0.1, 0.34], r: [0.24, -0.06] })],
  ['person, cut 1', (c) => person(c, 0, 72, 140, { cut: 1, body: indigo3, dark: indigo, face: '#DDA577' })],
  ['person, cut 2', (c) => person(c, 0, 72, 140, { cut: 2, body: green3, dark: green })],
  ['person, cut 3', (c) => person(c, 0, 72, 140, { cut: 3, body: amber, dark: amber2, hair: red })],
  ['bust', (c) => { dot(c, 0, 0, 66, butter); inside(c, () => c.arc(0, 0, 66, 0, TAU), () => bust(c, 0, 14, 30)); }],
  ['tree, plant', (c) => { tree(c, -34, 66, 130); plant(c, 52, 66, 84); }],
  ['cloud, stars', (c, t) => { box(c, -110, -90, 220, 180, 0, ink); stars(c, t, mist2, 26, 4, 200, 160); cloud(c, 0, 34, 58, white); }],
  ['coins, coin', (c, t) => { coins(c, -40, 62, 6, 72); coins(c, 30, 62, 3, 72); coin(c, 46, -30, 26, Math.cos(t * 1.4)); }],
  ['leaf, lines', (c) => { leaf(c, -44, -62, 88, 118, white, mist); ring(c, 0, 0, 0, 0, ink); lines(c, -32, -28, 62, 5, 16, 6, mist2); c.strokeStyle = mist; c.lineWidth = 3; c.strokeRect(-44, -62, 88, 118); }],
  ['folder, tick', (c) => { folder(c, -58, -44, 116, 88, green3, green); tick(c, 0, 10, 40, 10, white); }],
  ['bulb', (c) => { bulb(c, -36, 0, 26, 1); bulb(c, 46, 0, 26, 0); }],
  ['plate, needle', (c, t) => { plate(c, 'PDF', 0, -30, 34, white, red, red2); dot(c, 0, 42, 32, ink); needle(c, 0, 42, 26, -1.2 + Math.sin(t) * 0.6, 4, amber, white); }],
  ['dial, under the limit', (c) => { dot(c, 0, 26, 76, ink); dial(c, 0, 30, 58, 0.42, { cut: 0.5, n: 15 }); }],
  ['dial, over it', (c) => { dot(c, 0, 26, 76, ink); dial(c, 0, 30, 58, 0.86, { cut: 0.5, n: 15 }); }],
  ['measure, short', (c) => { measure(c, 0, 0, 62, 0.8, 1, amber, amber2, 6, red, ink); }],
  ['measure, enough', (c) => { measure(c, 0, 0, 42, 1.5, 1, green3, green, 5, red); }],
];
const services: Item[] = seven.map((p, i): Item => [`seven[${i}], ${p.name}`, (c, t) => { const s = t % 10; c.save(); c.scale(0.44, 0.44); dot(c, 0, 0, 292, p.ground); inside(c, () => c.arc(0, 0, 292, 0, TAU), () => p.inside(c, s, t)); p.over(c, s, t); c.restore(); }]);
const small: Item[] = [...asks.map((a, i): Item => [`asks[${i}], ${['project cost', 'loan', 'sales', 'fixed costs', 'tenure', 'moratorium'][i]}`, (c, t) => { c.save(); c.scale(1.2, 1.2); dot(c, 0, 0, 100, a.ground); a.draw(c, t); c.restore(); }]), ...[0, 1, 2].map((k): Item => [`weather ${k}`, (c, t) => { inside(c, () => c.arc(0, 0, 110, 0, TAU), () => { c.scale(1.12, 1.12); weather(c, k, t); }); }])];
const street: Item[] = [
  ['factory', (c, t) => { c.translate(-150, 158); c.scale(0.42, 0.42); factory(c, 0, 0, t, (i) => (i < 31 ? (i < 14 ? amber : mint) : null), { night: 0, puff: 0.3 }); }],
  ['bank', (c) => { c.scale(0.56, 0.56); bank(c, 0, 284, 0.7, { night: 0 }); }],
  ['factory, night: 1', (c, t) => { box(c, -400, -300, 800, 600, 0, ink); c.translate(-150, 158); c.scale(0.42, 0.42); factory(c, 0, 0, t, (i) => (i < 5 ? amber : null)); }],
  ['streetlight, van', (c) => { box(c, -400, -300, 800, 470, 0, ink); box(c, -400, 130, 800, 200, 0, ink2); streetlight(c, 60, 130, 1); van(c, -90, 150, red, red2, 1.2); }],
];
const second = sheet('The seven services: pictures/seven.ts', 4, 2, [...services, ['backdrop', (x, u) => { x.scale(0.4, 0.4); x.translate(-800, -470); box(x, 0, 0, 1600, 900, 0, ink); backdrop(x, u, 0); }]]);

const { PAL: { clear: P }, B, SP, LAND } = bridge, seven7 = bridge.tenure(B), road = bridge.roadOf(seven7, B), still = (c: C, dx: number, dy: number, z: number, draw: () => void) => { c.scale(z, z); c.translate(dx, dy); draw(); };
/** The bridge and its control room, from the DSCR film. Numbers on them are the sample case's own. */
const crossing: Item[] = [
  ['world: the whole of it', (c, t) => { c.translate(-400, -270); c.scale(0.5, 0.5); c.fillStyle = P.sky; c.fillRect(-400, -200, 2400, 1400); bridge.world(c, { sun: false, v: { x: 1160, y: -280, z: 0.46 }, P, k: seven7, months: B, t, cable: 1, on: () => bridge.truck(c, road, 900, 60, t) }); }],
  ['cabin: the control room', (c, t) => { box(c, -200, -200, 400, 400, 0, indigo); c.scale(0.185, 0.185); c.translate(-800, -450); cabin(c, t, 0, { press: 0, picked: 1, lit: 1, set: [0.56, 0.42, 0.66, 0, 0.5, 0.4, 0], low: seven7.low, average: seven7.average, low0: bridge.ASK, average0: press.target.average, reads: [[`${press.typed.loan / 1e5}`, 'lakh'], [`${press.typed.rate}`, '%'], [`${B / 12}`, 'years'], ['0', 'months'], [`${press.typed.profit / 1e5}`, 'lakh'], [`${press.typed.growth}`, '%'], ['Optional', '']] }, () => box(c, 0, 0, W, H, 0, mint)); }],
  ['pier: a year, its cash', (c) => still(c, -SP, 190, 0.52, () => bridge.pier(c, 1, seven7.rows[1], P))],
  ['staff: what it must reach', (c) => still(c, 0, 190, 0.52, () => bridge.staff(c, 0, seven7.rows[1][1], 1, 1))],
  ['truck', (c, t) => { box(c, -300, 72, 600, 200, 0, ink); still(c, 20, 100, 0.72, () => bridge.truck(c, () => 0, 0, 84, t)); }],
  ['gantry', (c, t) => still(c, -420, 400, 0.165, () => bridge.gantry(c, 1140, 420 + Math.sin(t) * 260, 1))],
  ['board: a question', (c, t) => still(c, -500, -150, 0.3, () => bridge.board(c, 70, 40, 860, 'The new loan', [rs(press.typed.loan)], 99, t + 20, 0, 9e3, 1))],
  ['tag, boat, bird', (c, t) => { box(c, -300, 60, 600, 200, 0, indigo); bridge.tag(c, -56, -30, seven7.low.toFixed(2), 1); bridge.boat(c, 62, 62, 0.9, t, amber, amber2, red); for (let i = 0; i < 3; i++) bridge.bird(c, 20 + i * 40, -96 + (i % 2) * 16, 11, t + i, indigo); }],
];
/** The land at each end of it: the DSCR film’s business and bank before the first year, and what stands after the last. */
const banks: Item[] = [
  ['works: the mill', (c, t) => still(c, 700, 210, 0.5, () => bridge.works(c, P, t))],
  ['nearGate: the bank', (c, t) => still(c, 1180, 330, 0.38, () => { c.fillStyle = P.sky; c.fillRect(-2200, -1400, 3000, 1400); bridge.nearGate(c, P, t, 0.5 + 0.5 * Math.sin(t), 1); bridge.officer(c, bridge.GATEWAY.officer, -LAND + 6, 228, t); })],
  ['farSide, officer', (c, t) => still(c, -985, 300, 0.33, () => { bridge.farSide(c, 0, P, 0.5 + 0.5 * Math.sin(t), 1); bridge.officer(c, 752, -LAND + 6, 228, t); })],
  ['landing: repaid', (c) => still(c, -420, 300, 0.42, () => bridge.landing(c, 0, P, 'Loan repaid'))],
];

export const film: Film = {
  name: 'catalogue', frames: 3600, poster: 6,
  scenes: [
    { a: 0, ground: paper, draw: sheet('The parts: kit.ts and parts.ts', 7, 4, parts, 1, 21) },
    { a: 10, ground: paper, draw: second },
    { a: 20, ground: paper, draw: sheet('The questions and the weather: asking.ts, finishing.ts', 5, 2, small) },
    { a: 30, ground: paper, draw: sheet('The street: pictures/town.ts', 2, 2, street) },
    { a: 40, ground: paper, draw: sheet('The bridge: pictures/bridge.ts, cabin.ts', 4, 2, crossing) },
    { a: 50, ground: paper, draw: sheet('The bridge’s two ends: pictures/bridge.ts', 2, 2, banks) }],
};
