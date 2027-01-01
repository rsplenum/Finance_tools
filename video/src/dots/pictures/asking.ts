import { kiran } from '../../kiran';
import { amber, amber2, amber3, at, box, butter, butter2, C, clamp, dot, fig, go, green, green2, green3, indigo, indigo2, indigo3, ink, ink2, ink3, inn, inside, mint, mint2, mist, mist2, mix, out, paper, paper2, red, red2, red3, ring, rnd, rs, say, show, slice, smooth, spring, TAU, tint, white, word } from '../kit';
import { ball, bar, block, coin, collar, dial, flow, gear, half, lamp, line, mesh, needle, poly, rivets, tick, way } from '../parts';
import { frame } from '../stage';

/** Rooms one to three of the works: the questions, the EMI schedule, the bank's benchmarks. Each room is 1600 by 900. */
const { asked, stops, rules } = kiran, first = stops[0], month = Number(kiran.rate.match(/[\d.]+/)![0]) / 1200;

/* ——— room 1: a few minutes, a few questions ——— */
const K = { x: 1090, y: 452, r: 352 }, ASK: [string, string][] = [['Building and machinery', rs(asked.outlay)], ['Loan', rs(asked.loan)], ['Sales per year', rs(asked.sales)], ['Fixed costs per month', rs(asked.fixed)], ['Tenure', `${asked.tenure} months`], ['Moratorium', `${asked.moratorium} months`]];
/** What each question is about, drawn in a disc of radius 100. */
export const asks: { ground: string; draw: (c: C, t: number) => void }[] = [
  { ground: indigo, draw: (c, t) => { gear(c, 44, -44, 50, 10, t * 1.2, amber, { dark: amber2, hub: ink, holes: 5 }); for (let i = 0; i < 3; i++) poly(c, [[-82 + i * 42, -14], [-82 + i * 42, -46], [-40 + i * 42, -14]], mist); box(c, -82, -16, 130, 82, 0, mist2); box(c, -82, -16, 112, 82, 0, white); for (let i = 0; i < 6; i++) dot(c, -58 + (i % 3) * 32, 6 + Math.floor(i / 3) * 30, 9, i % 2 ? amber : indigo); box(c, -94, 62, 156, 12, 4, ink); } },
  { ground: green, draw: (c, t) => { half(c, 0, -44, 26, mint2); poly(c, [[-82, -18], [0, -66], [82, -18]], white); box(c, -76, -20, 152, 12, 2, mist2); for (let i = 0; i < 4; i++) box(c, -66 + i * 38, -8, 18, 62, 3, i % 2 ? white : white); box(c, -82, 52, 164, 14, 3, white); coin(c, 62, 62, 40, Math.cos(t * 1.6)); } },
  { ground: amber, draw: (c, t) => { box(c, -76, -16, 152, 88, 4, mist2); box(c, -76, -16, 134, 88, 4, white); for (let i = 0; i < 5; i++) { box(c, -88 + i * 35.2, -62, 35.2, 38, 0, i % 2 ? white : red); half(c, -70.4 + i * 35.2, -25, 17.6, i % 2 ? white : red, 2); } box(c, -88, -66, 176, 10, 4, red2); box(c, -56, 10, 44, 62, 3, indigo); box(c, 6, 8, 50, 40, 3, mist); [[16, 40], [32, 38], [47, 41]].forEach(([x, y], i) => dot(c, x, y, 8, [red, green3, indigo][i])); box(c, -92, 68, 184, 10, 4, ink); dot(c, -22, 42, 3.5, amber); } },
  { ground: ink2, draw: (c, t) => { const f = Math.sin(t * 5) > -0.86 ? 1 : 0; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.78 + i * 0.18); dot(c, Math.cos(a) * 84, -18 + Math.sin(a) * 84, 6 * f, amber3); } ball(c, 0, -18, 54, f ? amber : '#6B7498', f ? amber2 : '#566089'); line(c, [[-20, 28], [-12, -8], [0, 8], [12, -8], [20, 28]], 6, white); box(c, -24, 38, 48, 12, 4, mist); box(c, -24, 54, 48, 12, 4, mist2); box(c, -14, 70, 28, 12, 6, mist); } },
  { ground: butter, draw: (c, t) => { box(c, -72, -58, 148, 134, 12, '#C7B27A'); box(c, -76, -62, 144, 134, 12, white); box(c, -76, -62, 144, 38, 12, red); box(c, -76, -40, 144, 16, 0, red); [-44, 34].forEach((x) => { box(c, x - 5, -80, 10, 34, 5, ink); }); const n = Math.floor(t * 9) % 26; for (let i = 0; i < 20; i++) dot(c, -56 + (i % 5) * 26, -4 + Math.floor(i / 5) * 20, 7.5, i < n ? red : mist2); } },
  { ground: mint, draw: (c, t) => { const q = (t * 0.35) % 1, turn = q > 0.86 ? smooth((q - 0.86) / 0.14) * Math.PI : 0, p = Math.min(1, q / 0.84); c.save(); c.rotate(turn); box(c, -60, -84, 120, 18, 7, red); box(c, -60, 66, 120, 18, 7, red); poly(c, [[-46, -66], [46, -66], [46, -52], [7, 0], [46, 52], [46, 66], [-46, 66], [-46, 52], [-7, 0], [-46, -52]], white); c.save(); c.beginPath(); c.moveTo(-38, -62); c.lineTo(38, -62); c.lineTo(38, -50); c.lineTo(3, 0); c.lineTo(38, 52); c.lineTo(38, 64); c.lineTo(-38, 64); c.lineTo(-38, 52); c.lineTo(-3, 0); c.lineTo(-38, -50); c.closePath(); c.clip(); box(c, -40, -58 + 54 * p, 80, 70, 0, amber); c.beginPath(); c.rect(-40, 0, 80, 70); c.clip(); box(c, -40, 0, 80, 66, 0, white); half(c, 0, 66, 50 * Math.sqrt(p), amber); if (p < 1) box(c, -3, 0, 6, 66, 0, amber); c.restore(); c.restore(); } },
];
const spot = (i: number) => ({ x: i % 2 ? 950 : 196, y: 356 + Math.floor(i / 2) * 196 });
export function questions(c: C, t: number) {
  for (let i = 0; i < 20; i++) slice(c, K.x, K.y, 1700, (i / 20) * TAU + t * 0.03, ((i + 0.5) / 20) * TAU + t * 0.03, red2); // the sunburst behind
  const turn = t * 0.5, gone = inn(at(t, 18.22, 18.62)), z = Math.max(0.001, (1 - gone) * clamp(spring(t, 15.98, 1.6, 9), 0, 1.06)), spin = 2.1 * go(t, 16.3, 18.3);
  gear(c, 1536, 742, 214, 20, turn, '#B92723', { dark: '#8A1A18', holes: 6, hole: 0.19 }); gear(c, 1462, 86, 150, 14, mesh(1536, 742, 20, turn, 1462, 86, 14), '#B92723', { dark: '#8A1A18', holes: 5 }); gear(c, 40, 872, 170, 16, -turn * 1.2, '#B92723', { dark: '#8A1A18', holes: 5 });
  if (gone < 1) {
    c.save(); c.translate(K.x, K.y); c.scale(z, z); const g = t * 1.5;
    [[-322, 268, 92, 12], [318, 286, 74, 10], [-300, -296, 70, 10]].forEach(([x, y, r, n], i) => gear(c, x, y, r, n, (i % 2 ? -1 : 1) * g, i === 1 ? mint : amber, { dark: i === 1 ? mint2 : amber2, hub: ink, holes: 5 }));
    ball(c, 0, 0, K.r, ink, '#0A1028', 0.05); dot(c, 0, 0, K.r - 34, '#E7DEC9'); ball(c, 0, 0, K.r - 38, white, paper2, 0.03);
    dot(c, 0, 128, 84, ink); gear(c, -14, 130, 52, 10, g, amber, { dark: amber2, hub: red, holes: 5 }); gear(c, 42, 104, 28, 6, mesh(-14, 130, 10, g, 42, 104, 6), mint, { dark: mint2, hub: ink, holes: 0 });
    for (let i = 0; i < 60; i++) { const a = -TAU / 4 + (i / 60) * TAU, past = clamp((spin - i / 60) * 14), big = i % 5 === 0; dot(c, Math.cos(a) * (K.r - 72), Math.sin(a) * (K.r - 72), (big ? 13 : 6) + 3 * past, past > 0.5 ? red : big ? ink : mist2); }
    needle(c, 0, 0, 158, -TAU / 4 + spin * TAU / 12 + 0.9, 13, ink, ink); needle(c, 0, 0, 248, -TAU / 4 + spin * TAU, 10, red, red); dot(c, 0, 0, 9, white);
    block(c, -44, -K.r - 42, 88, 46, 10, amber, amber2, 8); ring(c, 0, -K.r - 62, 30, 13, amber2); c.restore();
  }
  say(c, 'In a few', 96, 424, 132, white, 17.09, 18.22, t, { times: [17.09, 17.19, 17.33] }); say(c, 'minutes', 96, 566, 132, butter, 17.55, 18.24, t);
  say(c, 'A few simple questions', 104, 176, 104, white, 19.15, 99, t, { times: [19.15, 19.35, 19.66, 20.0] });
  ASK.forEach(([q, v], i) => {
    const p = spot(i), a = 18.5 + i * 0.27, k = spring(t, a - 0.12, 1.9, 8.5); if (k <= 0) return; const x = mix(K.x, p.x, clamp(k, 0, 1.04)), y = mix(K.y, p.y, clamp(k, 0, 1.04)), r = 88 * Math.min(1.08, k); dot(c, x + 7, y + 9, r, '#8A1A18'); dot(c, x, y, r, asks[i].ground); c.save(); c.translate(x, y); c.scale(r / 100, r / 100); asks[i].draw(c, t + i); c.restore();
    say(c, q, p.x + 118, p.y - 24, 42, white, a + 0.12, 99, t, { weight: 500 }); show(c, v, p.x + 116, p.y + 58, 78, butter, a + 0.26, 99, t);
  });
}

/* ——— room 2: an EMI, a schedule, on an abacus ——— */
const END = stops.length - 1, COUNT = kiran.instalments - (stops[END].tenure - first.tenure), MOR = asked.moratorium, parts = Array.from({ length: COUNT }, (_, k) => 1 - (1 + month) ** (k - COUNT)); // interest's share of each equal instalment
export function schedule(c: C, t: number) {
  const g = t * 0.25; gear(c, 1400, 150, 330, 26, g, '#F7D88E', { holes: 7, hole: 0.15 }); gear(c, 96, 640, 300, 24, mesh(1400, 150, 26, g, 96, 640, 24), '#F7D88E', { holes: 6, hole: 0.17 }); gear(c, 790, 60, 150, 12, -g * 2, '#F7D88E', { holes: 5 });
  say(c, 'EMI', 96, 118, 60, ink, 21.76, 99, t); show(c, rs(first.emi), 92, 262, 156, ink, 21.8, 99, t);
  say(c, 'Schedule', 1504, 118, 60, ink, 22.24, 99, t, { align: 'right' }); show(c, `${COUNT} EMIs`, 1506, 262, 156, red, 22.3, 99, t, { align: 'right' });
  box(c, 74, 322, 1452, 502, 26, red2); box(c, 74, 322, 1446, 488, 26, red); box(c, 112, 360, 1376, 414, 12, '#F0C765'); box(c, 112, 360, 1376, 14, 0, '#D9AC48'); rivets(c, 94, 345, 1500, 345, 12, 7, red2); rivets(c, 94, 790, 1500, 790, 12, 7, red2);
  for (let r = 0; r < 5; r++) {
    const y = 412 + r * 78.5; box(c, 112, y - 6, 1376, 12, 0, ink3); box(c, 112, y - 6, 1376, 5, 0, '#5C6AA8');
    for (let m = 0; m < 12; m++) {
      const i = r * 12 + m, a = 20.72 + r * 0.11 + m * 0.045, k = spring(t, a, 1.9, 10), x = mix(1660 + m * 84, 168 + m * 84, k), e = i - MOR; if (k <= 0) continue;
      if (e < 0) { dot(c, x, y, 36, mist2); dot(c, x - 3, y - 3, 32, white); dot(c, x, y, 13, '#F0C765'); continue; } ball(c, x, y, 36, ink2, ink, 0.1); const v = out(at(t, 22.05 + e * 0.009, 22.45 + e * 0.009)); slice(c, x, y, 36, -TAU / 4, -TAU / 4 + TAU * parts[e] * v, red); dot(c, x, y, 9, '#F0C765');
    }
    const k = spring(t, 22.0 + r * 0.07, 2, 10); if (k > 0) { c.save(); c.translate(1372, y); c.scale(k, k); block(c, -98, -32, 196, 64, 14, white, mist2, 7); word(c, `Year ${r + 1}`, 0, 10, 42, ink, { align: 'center' }); c.restore(); }
  }
  [['Interest', red, 110], ['Principal', ink, 372], ['Moratorium', white, 664]].forEach(([s, col, x], i) => { dot(c, Number(x), 862, 18 * spring(t, 22.35 + i * 0.08, 2.4, 11), String(col)); say(c, String(s), Number(x) + 32, 876, 42, ink, 22.35 + i * 0.08, 99, t, { weight: 500 }); });
}

/* ——— room 3: six dials, each with the bank's mark on it ——— */
export const SIX = ['Current ratio', 'TOL/TNW', 'Debt-equity', 'Average DSCR', 'Lowest DSCR', 'Interest cover'].map((n) => rules.find((r) => r.label === n)!), LOW = 4, num = (s: string) => Number(s.match(/[\d.]+/)![0]);
const PIPES = [way([[-40, 548], [1640, 548]], 1), way([[158, 548], [158, 940]], 1), way([[658, 548], [658, 940]], 1), way([[1158, 548], [1158, 940]], 1)];
export function benches(c: C, t: number) {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = 110 + i * 200, y = 100 + j * 200; box(c, x - 94, y - 94, 188, 188, 26, '#26409E'); }
  PIPES.forEach((p, i) => { bar(c, p.p, i ? 22 : 34, i ? indigo3 : mint, i ? indigo2 : mint2, 1); if (!i) flow(c, p, t * 150, 58, 9, green); }); [[408, 548], [908, 548], [1408, 548]].forEach(([x, y]) => collar(c, x, y, 34, false, white, mist2));
  say(c, 'The hard part', 104, 178, 116, white, 23.05, 25.1, t, { times: [22.95, 23.08, 23.24] }); say(c, 'Meeting the bank’s benchmarks', 104, 172, 94, white, 25.34, 99, t, { times: [25.34, 25.55, 25.71, 26.06] });
  SIX.forEach((r, i) => {
    const x = 158 + (i % 3) * 500, y = i < 3 ? 392 : 700, more = r.level.includes('more'), level = num(r.level), v = num(r.value), top = level * 2, s = spring(t, 22.95 + i * 0.07, 2, 10), run = clamp(spring(t, 24.0 + i * 0.1, 1.2, 7)), judged = at(t, 25.42 + i * 0.09, 25.55 + i * 0.09), A = -1.22 * Math.PI, B = 0.22 * Math.PI, p = (v / top) * run, a = mix(A, B, clamp(p)), cut = mix(A, B, 0.5), col = r.meets ? mint : '#FF7B6B'; if (s <= 0) return;
    c.save(); c.translate(x, y); c.scale(s * 0.86, s * 0.86); box(c, -13, -156, 26, 40, 4, mist2); lamp(c, 0, -160, 24, r.meets ? mint : red3, r.meets ? green : red2, judged, r.meets ? '#3F8F8F' : '#8E3A78'); dot(c, 6, 8, 134, indigo2); ball(c, 0, 0, 132, mist, mist2, 0.05); dot(c, 0, 0, 114, ink);
    dial(c, 0, 0, 88, clamp(p), { n: 17, size: 11, from: A, to: B, cut: 0.5, up: more, good: judged > 0.5 ? mint : amber, bad: judged > 0.5 ? '#FF7B6B' : amber, off: ink3 }); line(c, [[Math.cos(cut) * 62, Math.sin(cut) * 62], [Math.cos(cut) * 112, Math.sin(cut) * 112]], 9, white); needle(c, 0, 0, 62, a, 8, white, red); rivets(c, -34, 74, 34, 74, 3, 7, ink3); c.restore();
    const T = x + 130; say(c, r.label, T, y - 52, 40, mist, 23.65 + i * 0.09, 99, t, { weight: 500 }); if (t > 24 + i * 0.1) fig(c, (v * clamp(spring(frame.at, 24.0 + i * 0.1, 1.2, 7))).toFixed(2), T - 3, y + 30, 88, judged > 0.5 ? col : white); say(c, r.level, T, y + 84, 40, mist, 24.0 + i * 0.09, 99, t, { weight: 500 });
  });
}
