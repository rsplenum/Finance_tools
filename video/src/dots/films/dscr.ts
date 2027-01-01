import { press } from '../../dscr-case';
import { amber, amber2, at, box, butter, C, clamp, dot, fig, go, green, green2, green3, H, indigo, indigo2, ink, ink2, ink3, inn, inside, mint, mint2, mist, mist2, mix, out, paper, red, red2, red3, ring, rnd, rs, say, show, smooth, spring, tint, W, white, wide, word } from '../kit';
import { ball, block, half, leaf, line, person, plate, poly, stars, tick } from '../parts';
import { camera, Film, frame, look, travel, View } from '../stage';
import { A, ASK, B, bird, board, boat, Case, gantry, high, LAND, load, loadAt, need, officer, ONE, PAL, pier, profitOff, rateUp, GATEWAY, roadOf, shore, SP, staff, tag, tenure, truck, U, world as river, World } from '../pictures/bridge';
import { cabin, FADER, KNOB, PANE, PLAN } from '../pictures/cabin';
import { measure, size } from '../pictures/engine';

/**
 * The DSCR film: a loan is a bridge over the years that repay it. Its words are on the picture, so it is followed with the sound off. Every height, count and disc
 * is measured from the tool's own sample case (`src/dscr-case.ts`); the one red dot is the year's instalments from first to last.
 *    1  the question: the dot rolls over a road on posts, one is missing, and it falls        0.0
 *    2  the tool's questions, answered: the piers fill with cash, the road unrolls            3.7
 *    3  the measure: the instalments in red, the bank's cushion in white                     18.2
 *    4  the weak year: what is missing, counted                                              25.8
 *    5  the control room: one tap finds a plan, and any slider can be moved                  31.4
 *    6  over the mended bridge, each year's DSCR on its tower                                42.0
 *    7  three ways to repay, and what the cheapest one costs                                 47.2
 *    8  the storm: a higher rate, a lower profit                                             55.4
 *    9  the bank's gate, before the bridge: its question, both benchmarks met, the way open  64.2
 *   10  the piers become the bars of the statement's own chart: PDF, Word, Excel             72.1
 *   11  the name, closed by the dot                                                          77.8
 */
const { typed } = press, [CASH, DUE] = [0, 1], WEAK = 1, screen = (v: View, p: { x: number; y: number }) => ({ x: W / 2 + (p.x - v.x) * v.z, y: H / 2 + (p.y - v.y) * v.z });
const years = (m: number) => `${Math.round(m / 12)} years`, two = (n: number) => n.toFixed(2), first = tenure(A), plan = tenure(B), dueAt = (k: Case, x: number) => { const q = clamp(x / SP, 0, k.rows.length - 1), i = Math.min(k.rows.length - 2, Math.floor(q)); return mix(k.rows[i][DUE], k.rows[i + 1][DUE], smooth(q - i)); };
const FULL = load(first.rows[WEAK][DUE]), EASY = load(plan.rows[WEAK][DUE]);

/** The far side is where the loan is repaid; the bank stands before the bridge, because it looks at the years before it lends. */
const world = (c: C, w: World) => river(c, { far: 'Loan repaid', ...w });

/* ——— 1: the question ——— */
const GAP = { x: 1120, y: 560, r: 44, t: 2.45 }, SANK = { x: GAP.x, y: 802 };
function title(c: C, t: number) {
  for (let i = 3; i >= 0; i--) dot(c, 1400, 450, 130 + i * 130, i % 2 ? ink : '#172150'); dot(c, 1400, 450, 78, mist); stars(c, t, mist2, 54, 3, 1600, 420);
  for (let i = 0; i < 12; i++) dot(c, i * 160 - 40, 760, 90 + rnd(i + 5) * 70, '#1B2656'); box(c, 0, 716, W, 200, 0, indigo2); for (let j = 0; j < 4; j++) for (let i = -1; i < 15; i++) half(c, i * 124 + (j % 2 ? 62 : 0) + Math.sin(t * 0.8 + j) * 16, 740 + j * 46 + Math.sin(t * 1.6 + i + j) * 4, 24 + 6 * rnd(i * 3 + j), indigo);
  const roll = go(t, 0.15, GAP.t), x = mix(-70, GAP.x, roll), d = 64 * inn(at(t, 2.1, 2.72)), snap = spring(t, 2.72, 1.1, 2.6), fell = at(t, 2.72, 3.3), posts = [120, 320, 520, 720, 920, 1320, 1520]; for (const q of posts) { box(c, q - 13, GAP.y + 20, 26, 210, 6, ink3); box(c, q - 46, GAP.y + 18, 92, 18, 8, ink3); box(c, q - 40, 752, 80, 40, 12, ink3); } box(c, GAP.x - 40, 752, 80, 40, 12, ink3); box(c, GAP.x - 13, 716, 26, 50, 6, ink3); // one post is a stump
  line(c, [[-30, GAP.y + 10], [920, GAP.y + 10]], 20, mist); line(c, [[1320, GAP.y + 10], [1640, GAP.y + 10]], 20, mist); for (const s of [-1, 1]) { const q = GAP.x + s * 200, a = snap * 1.15, sag = d; const e = [q - s * 190 * Math.cos(a) - (1 - snap) * 0, GAP.y + 10 + 190 * Math.sin(a) + sag * (1 - Math.min(1, snap))]; c.strokeStyle = mist; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.moveTo(q, GAP.y + 10); c.quadraticCurveTo(q - s * 100, GAP.y + 10 + (snap > 0 ? 95 * Math.sin(a) : 0), e[0], e[1]); c.stroke(); }
  say(c, 'Can your business', 90, 186, 118, white, 0.25, 99, t, { step: 0.14 }); const w = wide(c, 'repay the loan, ', 118); say(c, 'repay the loan,', 90, 330, 118, white, 0.75, 99, t, { step: 0.14 }); say(c, 'every year?', 90 + w, 330, 118, amber, 1.25, 99, t, { step: 0.16 });
  const y = GAP.y - GAP.r + d; dot(c, x, mix(y, SANK.y, fell * fell), GAP.r, red); if (fell < 1) ball(c, x, mix(y, SANK.y, fell * fell), GAP.r, red, red2, 0.1);
  for (let i = 0; i < 3; i++) { const k = at(t, 3.12 + i * 0.12, 3.9 + i * 0.12); if (k > 0 && k < 1) { c.save(); c.translate(SANK.x, 752); c.scale(1, 0.3); ring(c, 0, 0, 50 + 190 * out(k), 16 * (1 - k), mist); c.restore(); } } for (let i = 0; i < 9; i++) { const k = at(t, 3.1, 3.75); if (k > 0) dot(c, SANK.x + (i - 4) * 30 * k * 1.6, 740 - Math.sin(k * Math.PI) * (70 + 60 * rnd(i)), 10 * (1 - k), mist); }
}

/* ——— 2 and 3: the yard, where the answers build the bridge ——— */
const NEAR: View = { x: -470, y: -330, z: 1 }, WIDE: View = { x: 745, y: -480, z: 0.6 }, CLOSE: View = { x: 306, y: -310, z: 1.3 }, PARK = -420, HALT = 128, HOP = [15.5, 16.45], HUNG = 178;
const yardView = (t: number) => camera(t, WIDE, [[4.45, 5.3, NEAR], [8.5, 9.9, WIDE], [18.0, 19.3, CLOSE]]), POUR = [7.1, 10.6, 11.0, 11.4, 11.8, 12.2], LAST = 13.6;
const fall = (i: number, t: number) => (k: number) => { const q = (t - POUR[i] - k * (i ? 0.011 : 0.026)) / 0.42; return q <= 0 ? 0 : q < 1 ? q * q : Math.min(2, 1 + (q - 1) * 1.7); };
const rolling = (t: number) => mix(PARK, -40, go(t, 18.0, 19.6)) + (HALT + 40) * go(t, 24.3, 25.8);
function yard(c: C, t: number) {
  const v = yardView(t), known = go(t, 16.6, 17.4), k: Case = { ...first, rows: first.rows.map(([a, b]) => [a, b * known]) }, real = roadOf(first, A), reel = mix(-250, shore(A) + 20, go(t, 15.9, 17.9)), hop = t < 9.9 ? 0 : mix(0, 5, smooth(at(t, 10.1, 12.5))) * SP;
  const typing = frame.at, one = at(typing, 5.9, 6.8) * 10, two2 = at(typing, 9.7, 10.1) * 2, three = typing < 14.4 ? at(typing, 13.4, 14.2) * 10 : typing < 15 ? 10 + at(typing, 14.5, 14.8) * 3 : 13 + at(typing, 15.0, 15.5) * 7, hopIn = go(t, HOP[0], HOP[1]), rest = load(first.rows[WEAK][DUE]);
  world(c, { v, P: PAL.morning, k, months: A, t, fall: (i) => (t < LAST ? fall(i, t) : undefined), up: (i) => clamp(spring(t, POUR[i] - (i ? 0.9 : 0.8), 1.2, 7), 0, 1.02), roadTo: t < 17.95 ? reel : undefined, line: go(t, 23.2, 24.6), alarm: (i) => (i === WEAK ? go(t, 24.9, 25.7) : 0) * 0.9 + (t > 24.9 && i === WEAK ? t : 0),
    behind: () => { boat(c, 2250 - t * 42, 6, 1.1, t, amber, amber2, red3); boat(c, -420 + t * 26, 10, 0.8, t + 3, mint, mint2, white); const roll = 1 - out(at(t, 4.95, 6.3)) + inn(at(t, 13.9, 15.6)); if (t > 4.9 && t < 15.6) { c.save(); c.translate(2300 * roll, 0); gantry(c, 1950, hop, (t > POUR[0] && t < 8.4) || (t > 10.55 && t < 12.9) ? 1 : 0, 1); c.restore(); } },
    on: () => { if (t < 5.4) { // the loan thought of as a bridge: the dot draws its line over the empty water, and the line follows it away
        const a0 = -270, a1 = shore(A) + 30, h = mix(a0, a1, go(t, 3.75, 4.5)), g = mix(a0, a1, go(t, 4.6, 5.15)), pts: number[][] = []; for (let x = g; x < h; x += 12) pts.push([x, -real(x)]); c.save(); c.setLineDash([30, 26]); if (pts.length > 1) line(c, pts, 13, white); c.lineWidth = 9; c.strokeStyle = white; first.rows.forEach((y, i) => { const x = i * SP, H1 = (high(y[CASH]) + 10) * out(at(h, x, x + 260)); if (g > x || H1 < 20) return; c.beginPath(); c.roundRect(x - 62, -H1, 124, H1 + 40, 14); c.stroke(); }); c.restore(); if (t < 5.3) ball(c, h + 560 * inn(at(t, 4.5, 5.3)), -real(h) - 34, 32, red, red2, 0.14); }
      if (t > 13.0) { const X = rolling(t), here = mix(-900, X, out(at(t, 13.0, 14.6))); truck(c, t < 18 ? () => LAND : real, here, rest * (t < HOP[1] ? 0 : 1), t, { shake: t > 15 ? 0.7 : 1.6 }); }
      if (t > 15.9 && t < 17.95) { const r = 44 - 22 * at(t, 15.9, 17.9), y = -real(Math.min(reel, shore(A) - 5)) + 8 - r; dot(c, reel, y, r + 8, ink); ring(c, reel, y, r * 0.55, 5, mist, reel / 40, reel / 40 + 5); } },
    before: () => { person(c, -364, -LAND + 6, 150, { body: green3, dark: green, cap: amber, l: [-0.1, 0.3], r: [0.2, -0.12 + 0.06 * Math.sin(t * 7)] }); if (t < 18) person(c, -1120, -LAND + 6, 150, { body: indigo, dark: indigo2, cap: amber, step: t * 1.2 });
      const s = at(t, 20.9, 22.0), q = at(t, 23.0, 23.8); if (t > 18.4) { const x = SP + 168, b = go(t, 18.8, 20.4), X = mix(x + 500, x, b); half(c, X + 20, -6, 96, white, 2); c.save(); c.beginPath(); c.rect(X + 62, -8, 80, 110); c.clip(); half(c, X + 20, -6, 96, mist2, 2); c.restore(); person(c, X + 66, -10, 128, { body: amber, dark: amber2, cap: white, l: [-0.16, -0.02], r: [0.1, 0.3] }); staff(c, X, first.rows[WEAK][DUE], smooth(s), smooth(q)); } } });
  for (let i = 0; i < 4; i++) bird(c, ((t * 46 + i * 64) % 2100) - 200, mix(mix(330, 282, go(t, 7.4, 8.8)), 250, go(t, 16, 18)) + (i % 2) * 22 + Math.sin(t + i) * 7, 13, t + i * 0.6, indigo);
  say(c, 'Think of the loan as a bridge', 90, 158, 104, ink, 3.72, 5.1, t, { step: 0.07 });
  const b1 = board(c, 90, 44, 860, 'Profit before tax, last year', [rs(typed.profit)], one, t, 5.3, 8.5, 0), b2 = board(c, 370, 30, 860, 'Growth each year', [`${typed.growth}%`], two2, t, 9.1, 12.6, 1), b3 = board(c, 120, 30, 1360, 'The new loan', [rs(typed.loan), `${typed.rate}%`, years(typed.tenure)], three, t, 12.8, 16.0, 2);
  // the dot is the cursor, then the load
  const beat = 1 + 0.16 * Math.sin(t * 13), R = 21 * beat; if (t > 5.5 && t < 8.55) dot(c, b1.x + 22, b1.y, R * spring(t, 5.5, 1.5, 8), red); if (t > 9.3 && t < 12.65) dot(c, b2.x + 22, b2.y, R * spring(t, 9.3, 1.5, 8), red);
  if (t > 13.0 && t < HOP[1]) { const to = screen(v, { x: PARK - 62, y: -LAND - 62 - rest }), by = (a: number, p: number, q: number, b: number) => (1 - hopIn) ** 3 * a + 3 * hopIn * (1 - hopIn) ** 2 * p + 3 * hopIn ** 2 * (1 - hopIn) * q + hopIn ** 3 * b; dot(c, by(b3.x + 22, 1510, 330, to.x), by(HUNG, 540, 190, to.y), mix(R, rest * v.z, hopIn) * spring(t, 13.0, 1.5, 8), red); }
  say(c, 'Each pier: one year’s cash', 90, 150, 92, ink, 19.0, 20.8, t, { step: 0.1 }); say(c, 'Red: that year’s instalments', 90, 150, 92, red, 21.0, 22.9, t, { step: 0.1 }); say(c, `White: the ${Math.round(ASK * 100 - 100)}% cushion banks ask for`, 90, 150, 80, ink, 23.1, 25.5, t, { step: 0.08 });
}

/* ——— 4: the weak year ——— */
const TIGHT: View = { x: 352, y: -385, z: 1.62 }, weakView = (t: number) => travel(CLOSE, TIGHT, go(t, 26.2, 27.5)), road0 = roadOf(first, A);
function weak(c: C, t: number) {
  const v = weakView(t); world(c, { v, P: PAL.warning, k: first, months: A, t, chop: 1.5, alarm: (i) => (i === WEAK ? 1 + t : 0), on: () => truck(c, road0, HALT - 6 * Math.abs(Math.sin(t * 2.2)) * (t < 31 ? 1 : 0), FULL, t, { lamp: Math.sin(t * 9) > 0 ? 1 : 0, shake: 1.4 }) });
  say(c, `${press.tenures[0].year} falls short`, 90, 158, 118, ink, 26.3, 30.9, t, { step: 0.12 }); const k = spring(t, 27.6, 1.3, 7), a = screen(v, { x: SP + 30, y: -need(first.rows[WEAK]) - 44 });
  if (k > 0 && t < 31.1) { const p = go(t, 27.6, 28.2), X = mix(a.x, a.x + 40, p), Y = mix(a.y, 300, p); line(c, [[a.x, a.y], [X, Y]], 8, ink); show(c, `by ${rs(press.short)}`, 560, 274, 92, ink, 28.0, 30.9, t, { run: false }); }
  const g = spring(t, 28.7, 1.2, 6.5), x = 1290, y = 594; if (g > 0) { c.save(); c.translate(x, mix(1250, y, g)); dot(c, 0, 10, 284, '#8A5A0C'); dot(c, 0, 0, 284, ink); measure(c, 0, -14, 172, size(first.low, ASK), 1, amber, amber2, 11, red, white); word(c, 'DSCR', 0, -74, 46, '#7A4B10', { align: 'center' }); fig(c, two(first.low), 0, 38, 124, ink, { align: 'center', run: false }); word(c, `Banks ask for ${two(ASK)}`, 0, 224, 42, white, { align: 'center' }); c.restore(); }
}

/* ——— 5: the control room ——— */
const LOOKOUT: View = { x: 1160, y: -440, z: 0.5 }, IN: View = { x: PANE.x + PANE.w / 2, y: PANE.y + PANE.h / 2, z: W / PANE.w }, TAP = 34.0, SLIDE = [34.5, 37.4], HOT = [38.4, 39.5, 39.9, 40.9];
const monthsAt = (t: number) => mix(A, B, go(t, SLIDE[0], SLIDE[1])), dearer = (t: number) => go(t, HOT[0], HOT[1]) - go(t, HOT[2], HOT[3]), passes = (() => { let t = SLIDE[0]; while (tenure(monthsAt(t)).low < ASK) t += 0.01; return t; })();
function control(c: C, t: number) {
  const v = camera(t, { x: 800, y: 450, z: 1 }, [[41.0, 42.0, IN, (p) => smooth(p) ** 1.15]]), m = monthsAt(t), up = dearer(t), k = t < SLIDE[1] + 0.2 ? tenure(m) : rateUp(up), now = frame.at < SLIDE[1] + 0.2 ? tenure(monthsAt(frame.at)) : rateUp(dearer(frame.at)), rate = typed.rate + Math.round(dearer(frame.at) * 4) / 4, mo = Math.round(monthsAt(frame.at));
  const set = [0.56, mix(0.42, 0.62, up), mix(0.28, 0.66, (m - A) / (B - A)), 0, 0.5, 0.4, 0], spot = (i: number) => ({ x: FADER(i).x + KNOB, y: mix(FADER(i).y0, FADER(i).y1, set[i]) + 1 }), knob = { ...spot(2), r: 20 }, b = PLAN(1), from = screen(TIGHT, loadAt(road0, HALT, FULL));
  const inPane = (q: { x: number; y: number }) => ({ x: PANE.x + (q.x * PANE.w) / W, y: PANE.y + (q.y * PANE.w) / W }), home = { ...inPane(screen(LOOKOUT, loadAt(roadOf(plan, B), HALT, EASY))), r: (EASY * LOOKOUT.z * PANE.w) / W };
  const legs: [number, number, { x: number; y: number; r: number }][] = [[31.9, TAP - 0.15, { x: b.x, y: b.y, r: 22 }], [TAP + 0.1, SLIDE[0], knob], [HOT[0] - 0.6, HOT[0], { ...spot(1), r: 20 }], [HOT[3], HOT[3] + 0.5, home]]; let hand = { x: from.x, y: from.y, r: FULL * TIGHT.z }; for (const [p, q, to] of legs) if (t >= p) { const s = smooth(at(t, p, q)); hand = { x: mix(hand.x, to.x, s), y: mix(hand.y, to.y, s) - Math.sin(s * Math.PI) * 46, r: mix(hand.r, to.r, s) }; }
  const press1 = at(t, TAP - 0.15, TAP) - at(t, TAP + 0.05, TAP + 0.3), road = roadOf(k, m), load1 = t < HOT[3] + 0.5 ? 0 : EASY, turn = at(t, passes, passes + 0.7);
  const view = () => { const draw = (P: typeof PAL.morning) => { c.fillStyle = P.sky; c.fillRect(0, 0, W, H); world(c, { v: LOOKOUT, P, k, months: m, t, far: '', cable: go(t, passes + 0.2, passes + 1.5), alarm: () => 1 + t, chop: 1.2, on: () => truck(c, road, HALT, load1 || load(k.rows[WEAK][DUE]), t, { shake: 0.8 }) }); }; if (turn < 1) draw(PAL.warning); if (turn > 0) { c.save(); c.beginPath(); c.arc(1080, 235, 2000 * smooth(turn), 0, 7); c.clip(); draw(PAL.clear); c.restore(); }
    const dark = turn > 0.5 ? green2 : ink; say(c, 'One tap finds', 70, 150, 120, dark, 32.0, 37.3, t, { step: 0.12 }); say(c, 'a plan that works', 70, 282, 120, dark, 32.5, 37.3, t, { step: 0.12 }); say(c, 'Or slide any figure', 70, 150, 120, green2, 37.9, 41.0, t, { step: 0.1 }); say(c, 'and see it change', 70, 282, 120, green2, 38.4, 41.0, t, { step: 0.1 }); };
  look(c, v, () => { cabin(c, t, 31.4, { press: press1, picked: 1, lit: spring(t, TAP, 1.6, 8), set, low: now.low, average: now.average, low0: ASK, average0: press.target.average, reads: [[`${typed.loan / 1e5}`, 'lakh'], [`${rate}`, '%'], [`${+(mo / 12).toFixed(1)}`, 'years'], ['0', 'months'], [`${typed.profit / 1e5}`, 'lakh'], [`${typed.growth}`, '%'], ['Not given', '']] }, view);
    const k2 = at(t, TAP, TAP + 0.6); if (k2 > 0 && k2 < 1) ring(c, b.x, b.y, 50 + 90 * out(k2), 12 * (1 - k2), red); dot(c, hand.x, hand.y, hand.r, red); });
}

/* ——— 6: over the mended bridge ——— */
const road1 = roadOf(plan, B), away = (s: number) => (s < 0.2 ? (s * s) / 0.36 : (s - 0.1) / 0.9), DRIVE = (t: number) => mix(HALT, 2520, away(at(t, 42.3, 46.9))), overView = (t: number) => travel(LOOKOUT, { x: DRIVE(t) + 230, y: -440, z: 0.86 }, go(t, 42.0, 43.5));
function over(c: C, t: number) {
  const v = overView(t), x = DRIVE(t); world(c, { v, P: PAL.clear, k: plan, months: B, t, cable: 1, behind: () => { boat(c, 1500 - t * 8 + 340, 8, 1.1, t, amber, amber2, red3); boat(c, 700 + (t - 42) * 30, 14, 0.9, t, white, mist2, amber); }, on: () => truck(c, road1, x, load(dueAt(plan, x)), t, { shake: 1 }),
    before: () => plan.rows.forEach((y, i) => tag(c, i * SP, -high(y[CASH]) - 78, two(y[CASH] / y[DUE]), spring(t, Math.max(43.0, 42.3 + 4.6 * inverse((i * SP + 190 - HALT) / (2520 - HALT))), 1.9, 9))) });
  for (let i = 0; i < 5; i++) bird(c, 1700 - ((t - 42) * 90 + i * 70), 330 + (i % 2) * 30, 12, t + i, green2);
  say(c, `${B / 12} years instead of ${A / 12},`, 90, 140, 104, green2, 43.0, 46.9, t, { step: 0.12 }); say(c, 'and every year passes', 90, 256, 104, green2, 43.7, 46.9, t, { step: 0.12 });
}
/** When an eased move has gone this far. */
const inverse = (p: number) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (away(m) < p) a = m; else b = m; } return a; };

/* ——— 7: three ways to repay ——— */
const SHOW: View = { x: 1160, y: -596, z: 0.5 }, TURN = [48.5, 50.3, 52.1], WAYS = ['EMI', 'Stepped', 'Equal principal'], ways = [press.methods[0], press.methods[2], press.methods[1]];
function methods(c: C, t: number) {
  const p = go(t, TURN[1], TURN[1] + 0.8), q = go(t, TURN[2], TURN[2] + 0.8), w = [1 - p, p - q, q], k: Case = { ...plan, rows: plan.rows.map((_, i) => [CASH, DUE].map((j) => w.reduce((s, x, n) => s + x * ways[n].rows[i][j], 0))) }, road = roadOf(k, B), x = mix(-700, 2980, at(t, 47.0, 55.0));
  const mid = w[2] > 0.5; world(c, { v: SHOW, P: PAL.page, k, months: B, t, cable: 1, sun: false, alarm: (i) => (i === WEAK && mid ? 1 + t : 0), on: () => truck(c, road, x, load(dueAt(k, x)), t, { shake: 0.8 }) });
  // the year that decides each way, pointed at: the smallest DSCR stands over its own pier, and the one that fails is ringed
  ways.forEach((m, n) => { const i = m.rows.reduce((a, r, j) => (r[CASH] / r[DUE] < m.rows[a][CASH] / m.rows[a][DUE] ? j : a), 0), s = spring(t, TURN[n] + 0.95, 1.9, 9) - (n < 2 ? at(t, TURN[n + 1] - 0.15, TURN[n + 1] + 0.1) : 0); if (s <= 0) return; const p = screen(SHOW, { x: i * SP, y: -high(k.rows[i][CASH]) }); if (!m.meets) { const r = (t * 1.1) % 1; ring(c, p.x, p.y + 14, 34 + 74 * out(r), 9 * (1 - r), red); ring(c, p.x, p.y + 14, 50 * Math.min(1, s), 8, red); } c.save(); c.translate(p.x, p.y - 40); c.scale(0.86, 0.86); tag(c, 0, 0, two(m.low), s, m.meets); c.restore(); });
  say(c, 'Three ways to repay, compared', 800, 118, 88, ink, 47.7, 53.4, t, { align: 'center', step: 0.1 }); say(c, 'The cheapest one falls short', 800, 118, 88, red, 53.7, 55.8, t, { align: 'center', step: 0.1 });
  ways.forEach((m, i) => { const s = spring(t, TURN[i] - 0.15, 1.5, 7.5), on = w[i] > 0.5, X = 62 + i * 502; if (s <= 0) return; c.save(); c.translate(X + 236, mix(-300, 300, s)); block(c, -236, -142, 472, 262, 28, on ? ink : white, on ? '#0A1029' : paperShade, 12); const col = on ? white : ink; word(c, WAYS[i], -200, -74, 58, col);
    word(c, 'Interest', -200, -4, 42, on ? mist2 : ink3); word(c, rs(m.interest), -200 + wide(c, 'Interest', 42) + 18, -4, 46, col, { weight: 700 });
    const good = m.meets, a = spring(t, TURN[i] + 0.5, 1.7, 8); c.save(); c.translate(-178, 66); c.scale(a, a); dot(c, 0, 0, 30, good ? green3 : red); if (good) tick(c, 0, 0, 29, 7, white, 1); else { line(c, [[-11, -11], [11, 11]], 7, white); line(c, [[11, -11], [-11, 11]], 7, white); } c.restore(); if (a > 0) word(c, `Lowest DSCR ${two(m.low)}`, -134, 81, 43, good ? (on ? mint : green) : on ? red3 : red); c.restore(); });
}
const paperShade = '#DED2BA';

/** The works, the bank and the way on to the bridge: where the storm ends and the bank’s check begins, in one shot. */
const MEET: View = { x: -660, y: -330, z: 0.6 };

/* ——— 8: the storm, from close by: the weakest year, and the balls it has to spare above what the bank asks for ——— */
/** These are seconds of the film from when the scene opens: the two questions wait for the voice, not for the story. */
const DIVE = [0.5, 1.6], RATE = 2.1, HOLDS = 3.65, EASE = 4.6, ASK2 = 5.2, DROP = 6.7, STILL = 8.5, RISE = [9.5, 10.85], MOON = { x: 1108, y: 168, r: 116 };
const ALL: View = { x: 1160, y: -462, z: 0.52 }, DOWN: View = { x: SP - 92, y: -361, z: 4.2 }, by2 = press.rates.at(-1)!.by, by10 = press.profits.at(-1)!.by;
/** What the weakest year has above the cash the bank asks for; and the same in balls of a quarter of a lakh. */
const spare = (k: Case) => k.rows[WEAK][CASH] - k.rows[WEAK][DUE] * ASK, [S0, S1, S2] = [plan, rateUp(by2), profitOff(by10)].map((k) => spare(k) / ONE), SEATS = Math.ceil(S0);
function storm(c: C, t: number) {
  const s = shown(t) - shown(55.4), up = (q: number) => by2 * (go(q, RATE, RATE + 1.1) - go(q, EASE, EASE + 0.6)), off = (q: number) => by10 * go(q, DROP, DROP + 1.3), of = (q: number) => (q < ASK2 + 0.5 ? rateUp(up(q)) : profitOff(off(q))), k = of(s), now = of(shown(frame.at) - shown(55.4)), road = roadOf(k, B), near = go(s, DIVE[0], DIVE[1]) - go(s, RISE[0], RISE[1]);
  const c0 = camera(s, ALL, [[DIVE[0], DIVE[1], DOWN], [RISE[0], RISE[1], MEET]]), v: View = { x: c0.x + Math.sin(s * 0.7) * 2.5 * near, y: c0.y - (road(SP) - need(plan.rows[WEAK])) * near + Math.sin(s * 1.3) * 1.5 * near, z: c0.z };
  // the weakest year's cash, as far as the road; what is above the road is counted out ball by ball
  const line1 = need(k.rows[WEAK]), seat = (n: number) => ({ x: SP - 45 + (n % 4) * 30, y: -line1 - 14.5 - Math.floor(n / 4) * 30 }), size1 = (q: number) => 13.2 * Math.sqrt(clamp(q)), falling: (() => void)[] = [];
  for (let i = 3; i > 0; i--) dot(c, MOON.x, MOON.y, MOON.r + 60 + i * 120, i % 2 ? '#16204A' : ink);
  for (let i = 0; i < 120; i++) { const q = (s * (1.5 + rnd(i)) + rnd(i + 50)) % 1, X = rnd(i + 9) * 1900 - 260 + q * 180, Y = q * 960 - 20; line(c, [[X, Y], [X + 7, Y + 28]], 3.5, '#3A4B8C'); }
  const tower = () => { box(c, SP - 62, -line1 - 62, 124, 64, 6, '#0A1029'); for (let n = 0; n < 8; n++) { const { x, y } = seat(n); dot(c, x, y, 12.6, '#1B2550'); }
    for (let n = 0; n < SEATS; n++) { const { x, y } = seat(n), whole = clamp(S0 - n), [a, b] = [clamp(S1 - n), clamp(S2 - n)], red1 = s - RATE - (SEATS - 1 - n) * 0.35, home = spring(s, EASE + (n - S1) * 0.12, 1.7, 8), gone = s - DROP - (SEATS - 1 - n) * 0.3, first = s < ASK2 + 0.5, left = first ? a : b, go1 = first ? red1 : gone;
      if (go1 <= 0 || left >= whole) { ball(c, x, y, size1(whole), white, mist2, 0.16); continue; }
      const back = first ? home : 0; ring(c, x, y, 11.6, 2, '#5B6BB0'); if (left + (whole - left) * back > 0) ball(c, x, y, size1(whole) * Math.sqrt(mix(left, whole, clamp(back)) / whole) * (back > 1 ? back : 1), white, mist2, 0.16);
      if (first) { const q = Math.max(0, go1 - 0.32), col = tint(white, red, at(go1, 0, 0.2)), Y = y + 300 * q * q - 40 * q; if (Y < -line1 + 22) ball(c, x, Y, size1(whole - left) * (1 + 0.08 * Math.sin(at(go1, 0, 0.32) * Math.PI)), col, tint(mist2, red2, at(go1, 0, 0.2)), 0.16); }
      else falling.push(() => ball(c, x + 46 * go1 + 90 * go1 * go1, y - 95 * go1 + 420 * go1 * go1, size1(whole - left), white, mist2, 0.16)); } };
  world(c, { v, P: PAL.storm, k, months: B, t: s, cable: 1 - go(s, DIVE[0] - 0.1, DIVE[0] + 0.5) + go(s, RISE[0] + 0.3, RISE[1] + 0.3), lit: 1, chop: 2.2, sun: false, gate: true, held: (i) => (i === WEAK ? { cash: Math.floor(line1 / U) * 4 * ONE, tall: ((line1 + 54) / U) * 1e5 } : undefined), within: tower, on: () => truck(c, road, GATEWAY.wait, EASY, s, { lamp: 1, shake: 1.2 }), before: () => falling.forEach((f) => f()) });
  for (let i = 0; i < 5; i++) { const X = ((i * 420 + s * 70) % 2200) - 300; cloudy(c, X, 46 + (i % 2) * 36, 150 + 40 * rnd(i), '#26336B'); }
  measure(c, MOON.x, MOON.y, MOON.r, size(now.low, ASK), 1, mist, mist2, 11, '#2B3768', green3); fig(c, two(now.low), MOON.x, MOON.y + 31, 92, ink, { align: 'center' }); word(c, 'Lowest DSCR', MOON.x + 150, MOON.y - 10, 50, white); word(c, `needs ${two(ASK)}`, MOON.x + 150, MOON.y + 54, 50, mist2);
  const ok = spring(s, HOLDS, 1.6, 8) - at(s, ASK2 - 0.3, ASK2 - 0.1) + spring(s, STILL, 1.6, 8); if (ok > 0) { dot(c, MOON.x - 104, MOON.y + 78, 42 * ok, green3); tick(c, MOON.x - 104, MOON.y + 78, 40 * ok, 9, white, 1); }
  const n = go(s, 1.3, 1.8) * (1 - go(s, RISE[0] - 0.3, RISE[0])); if (n > 0) { const X = mix(-60, 800, out(n)); fig(c, rs(Math.round(spare(now))), X, 530, 112, white, { align: 'right', weight: 700, run: false }); word(c, 'more than banks ask for', X, 604, 54, white, { align: 'right' }); word(c, `in ${press.rates.at(-1)!.year}`, X, 670, 54, mist2, { align: 'right' }); }
  say(c, 'What if the rate', 80, 138, 96, white, 0.3, ASK2 - 0.35, s, { step: 0.1 }); say(c, `rises by ${by2} points?`, 80, 246, 96, amber, 0.95, ASK2 - 0.35, s, { step: 0.1 }); say(c, 'It holds', 80, 354, 96, mint, HOLDS, ASK2 - 0.35, s, { step: 0.1 });
  say(c, 'What if profit', 80, 138, 96, white, ASK2, RISE[0] + 0.1, s, { step: 0.1 }); say(c, `falls by ${by10}%?`, 80, 246, 96, amber, ASK2 + 0.7, RISE[0] + 0.1, s, { step: 0.1 }); say(c, 'It still holds', 80, 354, 96, mint, STILL, RISE[0] + 0.1, s, { step: 0.1 });
}
const cloudy = (c: C, x: number, y: number, s: number, col: string) => { box(c, x - s, y - s * 0.3, s * 2, s * 0.42, s * 0.21, col); dot(c, x - s * 0.5, y - s * 0.3, s * 0.34, col); dot(c, x + s * 0.02, y - s * 0.46, s * 0.46, col); dot(c, x + s * 0.55, y - s * 0.26, s * 0.3, col); };

/* ——— 9: the bank's gate, before the bridge: the loan sets out only when both of the bank's checks are met ——— */
const GATE: View = { x: -540, y: -385, z: 0.86 }, OPEN = 69.5;
const WHOLE: View = { x: 789.5, y: -370, z: 0.43 }, gateX = (t: number) => mix(GATEWAY.wait, 760, at(t, 69.75, 72.4) ** 1.7);
function gate(c: C, t: number) {
  const x = gateX(t), ask = press.asks[0].question, cut = ask.indexOf(' take'); world(c, { v: camera(t, MEET, [[64.2, 64.85, GATE], [70.5, 72.0, WHOLE]]), P: PAL.evening, gate: true, k: plan, months: B, t, cable: 1, sun: false, lift: clamp(spring(t, OPEN, 0.8, 4)), door: go(t, 69.9, 70.9), on: () => truck(c, road1, x, EASY, t, { shake: t > 69.7 ? 1 : 0.5 }), before: () => officer(c, GATEWAY.officer, -LAND + 6, 228, t) });
  say(c, 'The tool lists what the bank may ask', 80, 124, 86, ink, 64.7, 67.9, t, { step: 0.09 }); const b = spring(t, 65.5, 1.4, 7.5) * (1 - inn(at(t, 67.9, 68.2))); if (b > 0) { c.save(); c.translate(566, 490); c.scale(b, b); c.translate(-566, -490); poly(c, [[600, 366], [694, 366], [566, 478]], white); block(c, 566, 176, 720, 202, 40, white, white, 0); word(c, ask.slice(0, cut), 616, 256, 64, ink); word(c, ask.slice(cut + 1), 616, 338, 64, ink); c.restore(); }
  // the two lamps the gate waits for
  ([['Lowest DSCR', plan.low, ASK, 68.3], ['Average DSCR', plan.average, press.target.average, 68.7]] as const).forEach(([n, a, need1, s], i) => { const d = spring(t, 68.0 + i * 0.12, 1.1, 6), X = 850 + i * 490, Y = mix(-420, 0, d) - 460 * inn(at(t, 70.55 + i * 0.06, 70.95 + i * 0.06)), on = spring(t, s + 0.3, 1.5, 8); if (d <= 0) return; for (const q of [-150, 150]) box(c, X + q - 4, -60, 8, 100 + Y, 0, ink); block(c, X - 230, Y + 36, 460, 290, 34, ink, '#0A1029', 12); dot(c, X - 116, Y + 180, 92, ink2); measure(c, X - 116, Y + 180, 62 * (1 + 0.1 * (1 - clamp(on)) * (on > 0 ? 1 : 0)), size(a, need1), 1, on > 0.5 ? green3 : ink3, on > 0.5 ? green : ink2, 7, ink2, on > 0.5 ? mint : mist2); if (on > 0.5) tick(c, X - 116, Y + 180, 54, 13, white, at(t, s + 0.4, s + 0.8)); word(c, n.split(' ')[0], X + 4, Y + 110, 46, mist); fig(c, two(a), X + 2, Y + 206, 104, white, { run: false }); word(c, `needs ${two(need1)}`, X + 4, Y + 274, 42, mist2); });
  const w = spring(t, 69.3, 1.3, 7) * (1 - inn(at(t, 70.5, 70.75))); if (w > 0) { c.save(); c.translate(478, 150); c.scale(w, w); dot(c, 0, 8, 100, green); dot(c, 0, 0, 100, green3); word(c, 'Meets', 0, -6, 54, white, { align: 'center' }); word(c, 'both', 0, 48, 54, white, { align: 'center' }); c.restore(); }
}

/* ——— 10: the statement, where the piers become the bars of its own year-wise chart ——— */
const SHEET = { x: 790, y: 56, w: 740 }, PAD = 36, COL = 65, BAR0 = SHEET.x + PAD + 178.5, BASE = 638, TALL = 17, Z = (SP * WHOLE.z) / COL, FAR = WHOLE.z / Z, FILL: View = { x: 1160, y: 565, z: Z }, KEY = { x: 200, y: 600, r: 92 };
const PAGE = 72.1, DRAW = [73.55, 74.45], PULL = [75.0, 75.9], PUSH = 76.25, DONE = 78.5, CASHBAR = '#BFC8DA';
function statement(c: C, t: number) {
  const L = SHEET.x + PAD, R = SHEET.x + SHEET.w - PAD, v = camera(t, FILL, [[PULL[0], PULL[1], { x: 800, y: 450, z: 1 }]]), fan = spring(t, PUSH + 0.1, 1.1, 6), dry = go(t, PULL[0], PULL[1]), X = (i: number) => BAR0 + i * COL, rows = plan.rows;
  const way = (x: number) => { const q = clamp((x - BAR0) / COL, 0, rows.length - 1), i = Math.min(rows.length - 2, Math.floor(q)); return BASE - (mix(rows[i][DUE], rows[i + 1][DUE], q - i) * ASK * TALL) / 1e5; }, at1 = mix(1550, BAR0 - 24, go(t, DRAW[0], DRAW[1]));
  look(c, v, () => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) dot(c, i * 200 + (j % 2 ? 100 : 0), j * 180, 50, i % 2 ? '#0F6647' : '#0B563B');
    [5, 2.5].forEach((a, i) => { if (fan <= 0) return; c.save(); c.translate(SHEET.x + 370, 980); c.rotate((a * fan * Math.PI) / 180); c.translate(-SHEET.x - 370, -980); leaf(c, SHEET.x, SHEET.y, SHEET.w, 1000, i ? '#EFF3FF' : mist, mist2); c.restore(); });
    leaf(c, SHEET.x + 10, SHEET.y + 12, SHEET.w, 1000, green2, green2); leaf(c, SHEET.x, SHEET.y, SHEET.w, 1000);
    word(c, 'DSCR statement', L, 118, 50, ink); word(c, `${rs(typed.loan)} loan, ${B / 12} years, ${typed.rate}% p.a.`, L, 156, 26, ink3); box(c, L, 176, R - L, 3, 0, ink2);
    ([['Minimum DSCR', plan.low, ASK], ['Average DSCR', plan.average, press.target.average]] as const).forEach(([n, a, b], i) => { const x = L + i * 340; word(c, n, x, 212, 25, ink3); word(c, two(a), x, 268, 56, ink, { weight: 700 }); dot(c, x + 142, 249, 20, green3); tick(c, x + 142, 249, 19, 5, white, 1); word(c, `Benchmark ${two(b)}`, x, 300, 25, ink, { weight: 700 }); });
    word(c, 'Cash available and debt service, year-wise', L, 350, 27, ink, { weight: 700 }); word(c, '₹ lakh', R, 350, 22, ink3, { align: 'right' });
    // each pier fills up solid, then stands as tall as the chart draws it; the year's instalments come up inside it
    rows.forEach((y, i) => { const s = PAGE + 0.5 + (rows.length - 1 - i) * 0.05, full = smooth(at(t, s, s + 0.45)), grown = spring(t, s + 0.4, 1.3, 7), lot = (high(y[CASH]) + 34) * FAR, h = (y[CASH] / 1e5) * mix(U * FAR, TALL, grown), w = mix(30, 42, clamp(grown)), paid = out(at(t, s + 0.75, s + 1.25)) * (y[DUE] / 1e5) * TALL;
      if (full < 1) inside(c, () => c.rect(X(i) - 40, BASE - 320, 80, 320 - lot * full), () => { c.save(); c.translate(BAR0, BASE); c.scale(FAR, FAR); pier(c, i, y, PAL.evening); ball(c, i * SP, -high(y[CASH]) - 34, 17, amber, amber2); c.restore(); });
      if (full > 0) box(c, X(i) - w / 2, BASE - Math.min(h, full < 1 ? lot * full : h), w, Math.min(h, full < 1 ? lot * full : h), 3, tint(amber, CASHBAR, dry)); if (paid > 0) box(c, X(i) - 12, BASE - paid, 24, paid, 2, tint(red, ink2, dry));
      const on = s + 0.8; show(c, (y[CASH] / 1e5).toFixed(2), X(i), BASE + 78, 21, ink, on, 99, t, { align: 'center', run: false }); show(c, (y[DUE] / 1e5).toFixed(2), X(i), BASE + 118, 21, ink, on + 0.35, 99, t, { align: 'center', run: false }); });
    const head = go(t, PAGE + 0.25, PAGE + 0.95); box(c, L, BASE - 1, R - L, 3, 0, ink2); box(c, L - 8, BASE + 10, (R - L + 16) * head, 38, 0, ink2); inside(c, () => c.rect(L - 8, BASE + 10, (R - L + 16) * head, 38), () => { word(c, 'Year', L, BASE + 37, 22, white); rows.forEach((_, i) => word(c, press.years[i].slice(2), X(i), BASE + 37, 21, white, { align: 'center' })); });
    show(c, 'Cash available', L, BASE + 78, 21, ink, PAGE + 1.0, 99, t, { run: false }); show(c, 'Debt service', L, BASE + 118, 21, ink, PAGE + 1.35, 99, t, { run: false }); for (const y of [88, 128]) box(c, L, BASE + y, (R - L) * head, 2, 0, mist); word(c, 'Prepared using Arthaganit', L, 838, 20, ink3);
    // the dot draws what the bank asks for, and each year's DSCR stands on its bar as it goes by
    if (t > DRAW[0]) { const end = BAR0 + 7 * COL + 32, pts: number[][] = []; for (let x = Math.max(at1, BAR0 - 24); x < end; x += 6) pts.push([x, way(x)]); if (at1 < end) pts.push([end, way(end)]); if (pts.length > 1) line(c, pts, 4, red);
      rows.forEach((y, i) => { const k = spring(clamp((X(i) + 6 - at1) / 90), 0, 1.6, 7) * (at1 < X(i) + 6 ? 1 : 0); if (k <= 0) return; c.save(); c.translate(X(i), BASE - (y[CASH] / 1e5) * TALL - 12); c.scale(k, k); word(c, two(y[CASH] / y[DUE]), 0, 0, 26, i === WEAK ? green3 : ink, { align: 'center', weight: 700 }); c.restore(); });
      if (t > DRAW[1] - 0.2) { show(c, 'Cash needed for', L, way(BAR0) - 40, 20, red, DRAW[1] - 0.2, 99, t, { run: false }); show(c, `DSCR ${two(ASK)}`, L, way(BAR0) - 14, 20, red, DRAW[1] - 0.1, 99, t, { run: false }); } }
  });
  // and goes on to be the button
  const s = smooth(at(t, PULL[0] - 0.1, PULL[1])), down = at(t, PUSH - 0.12, PUSH) - at(t, PUSH + 0.06, PUSH + 0.3), e = screen(v, { x: at1, y: way(at1) }), x = mix(e.x, KEY.x, s), y = mix(e.y, KEY.y, s) - Math.sin(s * Math.PI) * 30, r0 = mix(9 * Z, KEY.r, s * s), k = spring(t, PULL[1] - 0.1, 1.5, 8); if (s > 0.9) dot(c, x, y + 14 * at(s, 0.9, 1), r0, green2); if (t > DRAW[0]) dot(c, x, y + down * 12, r0, red);
  if (k > 0) { const Y = KEY.y + down * 12; c.save(); c.translate(KEY.x, Y); c.scale(k, k); line(c, [[0, -42], [0, 22]], 13, white); line(c, [[-26, -4], [0, 22], [26, -4]], 13, white); line(c, [[-34, 46], [34, 46]], 13, white); c.restore(); } const r = at(t, PUSH, PUSH + 0.7); if (r > 0 && r < 1) ring(c, KEY.x, KEY.y, KEY.r + 120 * out(r), 14 * (1 - r), white);
  say(c, 'A statement ready', 90, 190, 80, white, 75.35, 99, t, { step: 0.1 }); say(c, 'for your bank', 90, 288, 80, white, 75.6, 99, t, { step: 0.1 });
  ([['PDF', red], ['Word', indigo], ['Excel', green3]] as const).forEach(([n, b], i) => { const q = spring(t, PUSH + 0.15 + i * 0.6, 1.6, 8); if (q <= 0) return; c.save(); c.translate(540, 450 + i * 150); c.scale(q, q); plate(c, n, 0, 30, 66, white, b, tint(b, ink, 0.4)); c.restore(); });
}

/* ——— 11: the name ——— */
function end(c: C, t: number) {
  const v: View = { x: 1160 + (t - 77) * 12, y: -740, z: 0.5 }, x = 200 + (t - 77) * 330; world(c, { v, P: PAL.morning, k: plan, months: B, t, cable: 1, lit: 1, sun: false, behind: () => { boat(c, 900 + t * 20 - 1540, 8, 1.1, t, amber, amber2, red3); boat(c, 3900 - t * 26, 14, 1, t + 2, mint, mint2, white); }, on: () => truck(c, road1, x, EASY, t, { shake: 0.8 }) });
  for (let i = 0; i < 6; i++) bird(c, -140 + (t - 77) * 120 + i * 58, 548 - Math.abs(i - 2.5) * 16, 11, t + i * 0.5, indigo);
  const S = 220, w = (s: string) => wide(c, s, S, 500, true), a = w('artha'), g = w('ganit'), m = w('com'), gap = 84, X = 800 - (a + g + gap + m) / 2, y = 290, land = spring(t, 78.0, 1.7, 7), d = X + a + g + gap / 2;
  say(c, 'artha', X, y, S, ink, 77.4, 99, t, { brand: true, weight: 500 }); say(c, 'ganit', X + a, y, S, red, 77.55, 99, t, { brand: true, weight: 500 }); say(c, 'com', X + a + g + gap, y, S, ink, 78.2, 99, t, { brand: true, weight: 500 }); if (t > 77.8) dot(c, d, mix(-60, y - 24, Math.min(1.04, land)), 26, red); const k = at(t, 78.25, 78.95); if (k > 0 && k < 1) ring(c, d, y - 24, 26 + 160 * out(k), 10 * (1 - k), red); say(c, 'Test your loan before the bank does', 800, 428, 76, ink, 78.7, 99, t, { align: 'center', step: 0.09 });
}

/** Where the load is on the frame, so the next scene opens out of it. */
const out1 = (v: View, road: (x: number) => number, x: number, R: number) => { const p = screen(v, loadAt(road, x, R)); return { x: p.x, y: p.y, r: R * v.z }; };
const LIFT = 47.2, o4 = out1(CLOSE, road0, HALT, FULL), o5 = out1(TIGHT, road0, HALT, FULL), o7 = out1(overView(LIFT), road1, DRIVE(LIFT), load(dueAt(plan, DRIVE(LIFT))));
const poor: Case = { ...plan, rows: ways[2].rows as Case['rows'] }, o8 = { ...screen(SHOW, { x: WEAK * SP, y: -high(poor.rows[WEAK][CASH]) + 14 }), r: 50 }, o9 = out1(MEET, roadOf(profitOff(by10), B), GATEWAY.wait, EASY);
/**
 * When each moment of the story is seen: [the story's second, the film's]. Scenes are written in the story's own seconds; between two
 * marks the story runs at one speed. The recorded voice sets these marks: each picture comes as its words are said. Scenes open on a beat of
 * the music where the voice allows it (0.339 s, then every 0.6667 s), and the name's dot lands on its last-but-one hit, at 82.01 s.
 */
const MARKS: [number, number][] = [[0, 0], [3.6, 3.67], [5.2, 6.35], [5.3, 6.43], [6.8, 7.75], [7.1, 8.15], [8.5, 9.45], [9.1, 9.85], [10.6, 11.2], [12.2, 12.5], [12.8, 12.9], [13.4, 13.8], [15.5, 16.4], [15.9, 16.8], [19, 19], [20.8, 20.7], [21, 20.9], [23.1, 22.9], [25.4, 26.6], [25.8, 27.07], [26.3, 27.5], [28, 29.2], [28.7, 30.9], [31.4, 35.07], [32, 35.6], [34, 36.9], [34.5, 37.5], [37.4, 39.6], [37.9, 40], [41, 42.7], [42, 43.74], [43, 44.5], [47.2, 48.4], [48.5, 49.5], [50.3, 51], [52.1, 52.4], [53.7, 54.8], [55.4, 57.07], [64.2, 68.42], [64.7, 69.3], [65.5, 70.05], [67.9, 72.95], [69.3, 75.35], [69.5, 75.55], [70.9, 76.95], [72.1, 78.05], [75, 80.55], [78.5, 84.05], [200, 205.55]];
const along = (from: 0 | 1, q: number) => { let i = 0; while (i < MARKS.length - 2 && q > MARKS[i + 1][from]) i++; return mix(MARKS[i][1 - from], MARKS[i + 1][1 - from], (q - MARKS[i][from]) / (MARKS[i + 1][from] - MARKS[i][from])); };
const shown = (s: number) => along(0, s), story = (t: number) => along(1, t);
const scene = (a: number, ground: string, draw: (c: C, t: number) => void, from?: { x: number; y: number; r: number }) => ({ a: shown(a), ...from, ground, draw: (c: C, t: number) => { const was = frame.at; frame.at = story(was); draw(c, story(t)); frame.at = was; } });
export const film: Film = {
  name: 'dscr', soft: true, frames: Math.round(shown(DONE + 5.78) * 60), poster: shown(46.4),
  scenes: [
    scene(0, ink, title), scene(3.6, PAL.morning.sky, yard, { ...SANK, r: GAP.r }), scene(25.8, PAL.warning.sky, weak, o4), scene(31.4, indigo, control, o5), scene(42.0, PAL.clear.sky, over), scene(LIFT, paper, methods, o7), scene(55.4, ink, storm, o8),
    scene(64.2, butter, gate, o9), scene(PAGE, green, statement, { ...screen(WHOLE, { x: 7 * SP, y: -high(plan.rows[7][CASH]) - 34 }), r: 17 * WHOLE.z }), scene(DONE, mist, (c, t) => end(c, t - DONE + 77), KEY)],
};
