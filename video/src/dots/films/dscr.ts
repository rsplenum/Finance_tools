import { press } from '../../dscr-case';
import { amber, amber2, at, box, butter, C, clamp, dot, fig, go, green, green2, green3, H, indigo, indigo2, ink, ink2, ink3, inn, inside, mint, mint2, mist, mist2, mix, out, paper, red, red2, red3, ring, rnd, rs, say, show, smooth, spring, tint, veil, W, white, wide, word } from '../kit';
import { ball, block, half, leaf, line, person, plate, poly, stars, tick } from '../parts';
import { camera, Film, frame, look, travel, View } from '../stage';
import { A, ASK, B, bird, board, boat, Case, gantry, high, LAND, load, loadAt, need, officer, ONE, PAL, pier, profitOff, rateUp, GATEWAY, roadOf, shore, SP, staff, tag, tenure, truck, U, world as river, World } from '../pictures/bridge';
import { cabin, FADER, KNOB, PANE, PLAN } from '../pictures/cabin';
import { measure, size } from '../pictures/engine';

/**
 * The DSCR film: a loan is a bridge over the years that repay it. Every height, count and disc is measured from the tool's own sample case (`src/dscr-case.ts`);
 * the one red dot is the year's instalments from first to last. Every time in this file is a second of the film, set by the recorded voice
 * (`dscr-sound.json` says where each of its lines lies): a picture comes as its words are said.
 *    1  the question: the dot rolls over a road on posts, one is missing, and it falls        0.0
 *    2  the tool's questions, answered: the piers fill with cash, the road unrolls            3.5
 *    3  the measure: the instalments in red, the bank's cushion in white                     18.4
 *    4  the weak year: what is missing, counted                                              23.5
 *    5  the control room: one tap fixes the structure, and any lever can be moved            31.2
 *    6  the mended bridge, each year's DSCR on its tower                                     40.2
 *    7  three ways to repay, and what the cheapest one costs                                 43.8
 *    8  the storm: a higher rate, a lower profit                                             53.1
 *    9  the bank's gate: what the accounts do not show, both benchmarks met, the way open    61.0
 *   10  the truck crosses, and every pier it leaves behind becomes a bar of the statement    74.6
 *   11  the load is the download button: PDF, Word, Excel; then the dot of the name          78.0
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
  say(c, 'Can your business', 90, 146, 108, white, 0.25, 3.3, t, { step: 0.14 }); say(c, 'repay a loan', 90, 268, 108, white, 1.2, 3.3, t, { step: 0.13 }); say(c, 'every single year?', 90, 390, 108, amber, 1.95, 3.3, t, { step: 0.17 });
  const y = GAP.y - GAP.r + d; dot(c, x, mix(y, SANK.y, fell * fell), GAP.r, red); if (fell < 1) ball(c, x, mix(y, SANK.y, fell * fell), GAP.r, red, red2, 0.1);
  for (let i = 0; i < 3; i++) { const k = at(t, 3.12 + i * 0.12, 3.9 + i * 0.12); if (k > 0 && k < 1) { c.save(); c.translate(SANK.x, 752); c.scale(1, 0.3); ring(c, 0, 0, 50 + 190 * out(k), 16 * (1 - k), mist); c.restore(); } } for (let i = 0; i < 9; i++) { const k = at(t, 3.1, 3.75); if (k > 0) dot(c, SANK.x + (i - 4) * 30 * k * 1.6, 740 - Math.sin(k * Math.PI) * (70 + 60 * rnd(i)), 10 * (1 - k), mist); }
}

/* ——— 2 and 3: the yard, where the answers build the bridge ——— */
const NEAR: View = { x: -470, y: -330, z: 1 }, WIDE: View = { x: 745, y: -480, z: 0.6 }, CLOSE: View = { x: 306, y: -310, z: 1.3 }, PARK = -420, HALT = 128, HOP = [15.4, 16.25], HUNG = 178;
const yardView = (t: number) => camera(t, WIDE, [[4.5, 5.35, NEAR], [8.35, 9.5, WIDE], [17.6, 18.8, CLOSE]]), POUR = [7.0, 9.95, 10.3, 10.65, 11.0, 11.35], LAST = 12.75;
const fall = (i: number, t: number) => (k: number) => { const q = (t - POUR[i] - k * (i ? 0.011 : 0.026)) / 0.42; return q <= 0 ? 0 : q < 1 ? q * q : Math.min(2, 1 + (q - 1) * 1.7); };
const rolling = (t: number) => mix(PARK, -40, go(t, 17.7, 19.1)) + (HALT + 40) * go(t, 22.2, 23.6);
/** The load on its way from the board to the truck: small and sharp all the way, down behind the cab, and only then as large as the year’s instalments. */
const fly = (t: number) => { const q = at(t, HOP[0], HOP[1]); return mix(smooth(q), q * q, 0.6); }, DOT = 21;
function yard(c: C, t: number) {
  const v = yardView(t), known = go(t, 16.6, 17.4), k: Case = { ...first, rows: first.rows.map(([a, b]) => [a, b * known]) }, real = roadOf(first, A), reel = mix(-250, shore(A) + 20, go(t, 15.95, 17.65)), hop = t < 9.4 ? 0 : mix(0, 5, smooth(at(t, 9.5, 11.65))) * SP;
  const typing = frame.at, one = at(typing, 5.75, 6.55) * 10, two2 = at(typing, 9.2, 9.6) * 2, three = typing < 13.9 ? at(typing, 12.7, 13.4) * 10 : typing < 14.7 ? 10 + at(typing, 14.05, 14.3) * 3 : 13 + at(typing, 14.75, 15.2) * 7, rest = load(first.rows[WEAK][DUE]), held = typing < HOP[1] ? 0 : mix(DOT / WIDE.z, rest, spring(typing, HOP[1], 1.5, 7.5));
  world(c, { v, P: PAL.morning, k, months: A, t, fall: (i) => (t < LAST ? fall(i, t) : undefined), up: (i) => clamp(spring(t, POUR[i] - (i ? 0.9 : 0.8), 1.2, 7), 0, 1.02), roadTo: t < 17.7 ? reel : undefined, line: go(t, 20.9, 22.2), alarm: (i) => (i === WEAK ? go(t, 22.5, 23.2) : 0) * 0.9 + (t > 22.5 && i === WEAK ? t : 0),
    behind: () => { boat(c, 2250 - t * 42, 6, 1.1, t, amber, amber2, red3); boat(c, -420 + t * 26, 10, 0.8, t + 3, mint, mint2, white); const roll = 1 - out(at(t, 4.95, 6.2)) + inn(at(t, 13.1, 14.8)); if (t > 4.9 && t < 14.8) { c.save(); c.translate(2300 * roll, 0); gantry(c, 1950, hop, (t > POUR[0] && t < 8.3) || (t > 9.9 && t < 12.1) ? 1 : 0, 1); c.restore(); } },
    on: () => { if (t < 5.4) { // the loan thought of as a bridge: the dot draws its line over the empty water, and the line follows it away
        const a0 = -270, a1 = shore(A) + 30, h = mix(a0, a1, go(t, 3.65, 4.4)), g = mix(a0, a1, go(t, 4.5, 5.05)), pts: number[][] = []; for (let x = g; x < h; x += 12) pts.push([x, -real(x)]); c.save(); c.setLineDash([30, 26]); if (pts.length > 1) line(c, pts, 13, white); c.lineWidth = 9; c.strokeStyle = white; first.rows.forEach((y, i) => { const x = i * SP, H1 = (high(y[CASH]) + 10) * out(at(h, x, x + 260)); if (g > x || H1 < 20) return; c.beginPath(); c.roundRect(x - 62, -H1, 124, H1 + 40, 14); c.stroke(); }); c.restore(); if (t < 5.2) ball(c, h + 560 * inn(at(t, 4.4, 5.2)), -real(h) - 34, 32, red, red2, 0.14); }
      if (t > 12.1) { const X = rolling(t), here = mix(-900, X, out(at(t, 12.1, 13.8))); truck(c, t < 17.7 ? () => LAND : real, here, held, t, { shake: t > 14 ? 0.7 : 1.6 }); }
      if (t > 15.95 && t < 17.7) { const r = 44 - 22 * at(t, 15.95, 17.65), y = -real(Math.min(reel, shore(A) - 5)) + 8 - r; dot(c, reel, y, r + 8, ink); ring(c, reel, y, r * 0.55, 5, mist, reel / 40, reel / 40 + 5); } },
    before: () => { person(c, -364, -LAND + 6, 150, { body: green3, dark: green, cap: amber, l: [-0.1, 0.3], r: [0.2, -0.12 + 0.06 * Math.sin(t * 7)] }); if (t < 17.6) person(c, -1120, -LAND + 6, 150, { body: indigo, dark: indigo2, cap: amber, step: t * 1.2 });
      const s = at(t, 18.75, 19.6), q = at(t, 20.7, 21.4); if (t > 17.8) { const x = SP + 168, b = go(t, 17.85, 18.95), X = mix(x + 500, x, b); half(c, X + 20, -6, 96, white, 2); c.save(); c.beginPath(); c.rect(X + 62, -8, 80, 110); c.clip(); half(c, X + 20, -6, 96, mist2, 2); c.restore(); person(c, X + 66, -10, 128, { body: amber, dark: amber2, cap: white, l: [-0.16, -0.02], r: [0.1, 0.3] }); staff(c, X, first.rows[WEAK][DUE], smooth(s), smooth(q)); } } });
  for (let i = 0; i < 4; i++) bird(c, ((t * 46 + i * 64) % 2100) - 200, mix(mix(330, 282, go(t, 8.3, 9.5)), 250, go(t, 15.6, 17.6)) + (i % 2) * 22 + Math.sin(t + i) * 7, 13, t + i * 0.6, indigo);
  say(c, 'Think of a term loan as a bridge', 90, 158, 94, ink, 3.95, 5.1, t, { step: 0.05 });
  const b1 = board(c, 90, 44, 860, 'Profit before tax, last year', [rs(typed.profit)], one, t, 5.2, 8.35, 0), b2 = board(c, 370, 30, 860, 'Growth each year', [`${typed.growth}%`], two2, t, 8.7, 11.25, 1), b3 = board(c, 120, 30, 1360, 'The new loan', [rs(typed.loan), `${typed.rate}%`, years(typed.tenure)], three, t, 11.75, 15.6, 2);
  // the dot is the cursor, then the load
  const beat = 1 + 0.16 * Math.sin(t * 13), R = DOT * beat; if (t > 5.4 && t < 8.4) dot(c, b1.x + 22, b1.y, R * spring(t, 5.4, 1.5, 8), red); if (t > 8.9 && t < 11.3) dot(c, b2.x + 22, b2.y, R * spring(t, 8.9, 1.5, 8), red);
  const now = frame.at; if (now > 12.0 && now < HOP[1]) { const s = fly(now), to = screen(WIDE, { x: PARK - 62, y: -LAND - 62 - DOT / WIDE.z }), a = b3.x + 22, by = (p0: number, p1: number, p2: number, p3: number) => (1 - s) ** 3 * p0 + 3 * s * (1 - s) ** 2 * p1 + 3 * s ** 2 * (1 - s) * p2 + s ** 3 * p3; dot(c, by(a, a, to.x, to.x), by(HUNG, 430, 250, to.y), DOT * (now < HOP[0] - 0.12 ? 1 + 0.16 * Math.sin(now * 13) : 1) * spring(now, 12.0, 1.5, 8), red); }
  say(c, 'Each pier: one year’s cash', 90, 150, 92, ink, 16.1, 17.95, t, { step: 0.1 }); say(c, 'Red: that year’s instalments', 90, 150, 92, red, 18.4, 20.0, t, { step: 0.1 }); say(c, `White: the ${Math.round(ASK * 100 - 100)}% cushion banks insist on`, 90, 150, 76, ink, 20.3, 23.3, t, { step: 0.09 });
}

/* ——— 4: the weak year ——— */
const TIGHT: View = { x: 352, y: -385, z: 1.62 }, weakView = (t: number) => travel(CLOSE, TIGHT, go(t, 23.85, 25.1)), road0 = roadOf(first, A);
function weak(c: C, t: number) {
  const v = weakView(t); world(c, { v, P: PAL.warning, k: first, months: A, t, chop: 1.5, alarm: (i) => (i === WEAK ? 1 + t : 0), on: () => truck(c, road0, HALT - 6 * Math.abs(Math.sin(t * 2.2)) * (t < 30.9 ? 1 : 0), FULL, t, { lamp: Math.sin(t * 9) > 0 ? 1 : 0, shake: 1.4 }) });
  say(c, `${press.tenures[0].year} falls short`, 90, 158, 118, ink, 23.9, 30.85, t, { step: 0.12 }); const k = spring(t, 25.1, 1.3, 7), a = screen(v, { x: SP + 30, y: -need(first.rows[WEAK]) - 44 });
  if (k > 0 && t < 31.1) { const p = go(t, 25.1, 25.65) * (1 - go(t, 30.85, 31.08)), X = mix(a.x, a.x + 40, p), Y = mix(a.y, 300, p); line(c, [[a.x, a.y], [X, Y]], 8, ink); show(c, `by ${rs(press.short)}`, 560, 274, 92, ink, 25.5, 30.85, t, { run: false }); }
  const g = spring(t, 27.15, 1.2, 6.5), x = 1290, y = 594; if (g > 0) { c.save(); c.translate(x, mix(1250, y, g)); dot(c, 0, 10, 284, '#8A5A0C'); dot(c, 0, 0, 284, ink); measure(c, 0, -14, 172, size(first.low, ASK), 1, amber, amber2, 11, red, white); word(c, 'DSCR', 0, -74, 46, '#7A4B10', { align: 'center' }); fig(c, two(first.low), 0, 38, 124, ink, { align: 'center', run: false }); word(c, `Banks ask for ${two(ASK)}`, 0, 224, 42, white, { align: 'center' }); c.restore(); }
}

/* ——— 5: the control room ——— */
const LOOKOUT: View = { x: 1160, y: -440, z: 0.5 }, IN: View = { x: PANE.x + PANE.w / 2, y: PANE.y + PANE.h / 2, z: W / PANE.w }, TAP = 32.7, SLIDE = [33.3, 35.0], HOT = [36.0, 36.75, 37.05, 37.75], DESK = [38.55, 39.15], ZOOM = [39.15, 40.2];
const monthsAt = (t: number) => mix(A, B, go(t, SLIDE[0], SLIDE[1])), dearer = (t: number) => go(t, HOT[0], HOT[1]) - go(t, HOT[2], HOT[3]), passes = (() => { let t = SLIDE[0]; while (tenure(monthsAt(t)).low < ASK) t += 0.01; return t; })();
function control(c: C, t: number) {
  const v = camera(t, { x: 800, y: 450, z: 1 }, [[ZOOM[0], ZOOM[1], IN, (p) => smooth(p) ** 1.15]]), m = monthsAt(t), up = dearer(t), k = t < SLIDE[1] + 0.2 ? tenure(m) : rateUp(up), now = frame.at < SLIDE[1] + 0.2 ? tenure(monthsAt(frame.at)) : rateUp(dearer(frame.at)), rate = typed.rate + Math.round(dearer(frame.at) * 4) / 4, mo = Math.round(monthsAt(frame.at));
  const set = [0.56, mix(0.42, 0.62, up), mix(0.28, 0.66, (m - A) / (B - A)), 0, 0.5, 0.4, 0], spot = (i: number) => ({ x: FADER(i).x + KNOB, y: mix(FADER(i).y0, FADER(i).y1, set[i]) + 1 }), knob = { ...spot(2), r: 20 }, b = PLAN(1), from = screen(TIGHT, loadAt(road0, HALT, FULL));
  // the cursor goes out on the last slider it moved: the truck in the window carries its own load, so nothing flies across the water to it
  const legs: [number, number, { x: number; y: number; r: number }][] = [[31.6, TAP - 0.15, { x: b.x, y: b.y, r: 22 }], [TAP + 0.1, SLIDE[0], knob], [HOT[0] - 0.55, HOT[0], { ...spot(1), r: 20 }]]; let hand = { x: from.x, y: from.y, r: FULL * TIGHT.z }; for (const [p, q, to] of legs) if (t >= p) { const s = smooth(at(t, p, q)); hand = { x: mix(hand.x, to.x, s), y: mix(hand.y, to.y, s) - Math.sin(s * Math.PI) * 46, r: mix(hand.r, to.r, s) }; }
  const press1 = at(t, TAP - 0.15, TAP) - at(t, TAP + 0.05, TAP + 0.3), road = roadOf(k, m), turn = at(t, passes, passes + 0.7);
  const view = () => { const draw = (P: typeof PAL.morning) => { c.fillStyle = P.sky; c.fillRect(0, 0, W, H); world(c, { v: LOOKOUT, P, k, months: m, t, far: '', cable: go(t, passes + 0.2, passes + 1.5), alarm: () => 1 + t, chop: 1.2, on: () => truck(c, road, HALT, load(k.rows[WEAK][DUE]), t, { shake: 0.8 }) }); }; if (turn < 1) draw(PAL.warning); if (turn > 0) { c.save(); c.beginPath(); c.arc(1080, 235, 2000 * smooth(turn), 0, 7); c.clip(); draw(PAL.clear); c.restore(); }
    const dark = turn > 0.5 ? green2 : ink; say(c, 'One tap fixes', 70, 150, 120, dark, 31.5, 35.0, t, { step: 0.12 }); say(c, 'the structure', 70, 282, 120, dark, 31.95, 35.0, t, { step: 0.12 }); say(c, 'Or slide any lever', 70, 150, 120, green2, 35.35, 38.55, t, { step: 0.1 }); say(c, 'and watch it move', 70, 282, 120, green2, 35.95, 38.55, t, { step: 0.1 }); };
  look(c, v, () => { cabin(c, t, 31.15, { gone: go(t, DESK[0], DESK[1]), press: press1, picked: 1, lit: spring(t, TAP, 1.6, 8), set, low: now.low, average: now.average, low0: ASK, average0: press.target.average, reads: [[`${typed.loan / 1e5}`, 'lakh'], [`${rate}`, '%'], [`${+(mo / 12).toFixed(1)}`, 'years'], ['0', 'months'], [`${typed.profit / 1e5}`, 'lakh'], [`${typed.growth}`, '%'], ['Optional', '']] }, view);
    const k2 = at(t, TAP, TAP + 0.6); if (k2 > 0 && k2 < 1) ring(c, b.x, b.y, 50 + 90 * out(k2), 12 * (1 - k2), red); dot(c, hand.x, hand.y, hand.r * (1 - go(t, HOT[3], HOT[3] + 0.18)), red); });
}

/* ——— 6: the mended bridge, whole ——— */
const road1 = roadOf(plan, B), away = (s: number) => (s < 0.2 ? (s * s) / 0.36 : (s - 0.1) / 0.9), DRIVE = (t: number) => mix(HALT, 2750, away(at(t, 40.35, 44.35))), overView = (t: number) => travel(LOOKOUT, { x: 1160, y: -470, z: 0.58 }, go(t, 40.2, 43.4));
const MAST = 190;
function over(c: C, t: number) {
  const v = overView(t), x = DRIVE(t); world(c, { v, P: PAL.clear, k: plan, months: B, t, cable: 1, behind: () => { boat(c, 1500 - t * 8 + 340, 8, 1.1, t, amber, amber2, red3); boat(c, 700 + (t - 40) * 30, 14, 0.9, t, white, mist2, amber); }, on: () => truck(c, road1, x, load(dueAt(plan, x)), t, { shake: 1 }),
    // on masts, clear of the load as it goes by: its top is never higher than the road, the truck's bed and the load itself
    within: () => plan.rows.forEach((y, i) => { const least = i === WEAK ? spring(t, 42.4, 1.5, 7) : 0, X = i * SP, Y = -high(y[CASH]) - MAST; if (least > 0) { const r = at(t, 42.4, 43.1); if (r < 1) ring(c, X, Y - 40, 90 + 150 * out(r), 16 * (1 - r), green2); } tag(c, X, Y, two(y[CASH] / y[DUE]), spring(t, 40.9 + i * 0.12, 1.9, 9) * (1 + 0.5 * least), true, MAST - 44); }) });
  for (let i = 0; i < 5; i++) bird(c, 1700 - ((t - 40) * 90 + i * 70), 236 + (i % 2) * 30, 12, t + i, green2);
  say(c, `${B / 12} years instead of ${A / 12} · Every year holds`, 90, 146, 78, green2, 40.5, 43.5, t, { step: 0.08 });
}

/* ——— 7: three ways to repay ——— */
/** The ring on the year that fails, under its plate: how far below the pier's top, and how wide. */
const RINGED = { y: 26, r: 38 };
const SHOW: View = { x: 1160, y: -596, z: 0.5 }, TURN = [44.6, 45.35, 46.3], FAILS = 50.5, WAYS = ['EMI', 'Stepped', 'Equal principal'], ways = [press.methods[0], press.methods[2], press.methods[1]];
function methods(c: C, t: number) {
  const p = go(t, TURN[1], TURN[1] + 0.55), q = go(t, TURN[2], TURN[2] + 0.55), w = [1 - p, p - q, q], k: Case = { ...plan, rows: plan.rows.map((_, i) => [CASH, DUE].map((j) => w.reduce((s, x, n) => s + x * ways[n].rows[i][j], 0))) }, road = roadOf(k, B), x = mix(-500, 2980, at(t, 43.6, 53.2));
  const mid = w[2] > 0.5; world(c, { v: SHOW, P: PAL.page, k, months: B, t, cable: 1, sun: false, alarm: (i) => (i === WEAK && mid ? 1 + t : 0), on: () => truck(c, road, x, load(dueAt(k, x)), t, { shake: 0.8 }) });
  // the year that decides each way, pointed at: the smallest DSCR stands over its own pier, and the one that fails is ringed
  ways.forEach((m, n) => { const i = m.rows.reduce((a, r, j) => (r[CASH] / r[DUE] < m.rows[a][CASH] / m.rows[a][DUE] ? j : a), 0), s = spring(t, TURN[n] + 0.4, 1.9, 9) - (n < 2 ? at(t, TURN[n + 1] - 0.15, TURN[n + 1] + 0.05) : 0); if (s <= 0) return; const p = screen(SHOW, { x: i * SP, y: -high(k.rows[i][CASH]) }); if (!m.meets && t > FAILS) { const r = (t * 1.1) % 1; ring(c, p.x, p.y + RINGED.y, RINGED.r + 9 * out(r), 7 * (1 - r), red); ring(c, p.x, p.y + RINGED.y, RINGED.r * Math.min(1, spring(t, FAILS, 1.6, 8)), 8, red); } c.save(); c.translate(p.x, p.y - 54); c.scale(0.86, 0.86); tag(c, 0, 0, two(m.low), s, m.meets, 50); c.restore(); });
  say(c, 'Three ways to repay, compared', 800, 118, 88, ink, 43.95, 50.15, t, { align: 'center', step: 0.1 }); say(c, 'The cheapest one falls short', 800, 118, 88, red, 50.5, 52.85, t, { align: 'center', step: 0.1 });
  ways.forEach((m, i) => { const s = spring(t, TURN[i] - 0.15, 1.5, 7.5), on = w[i] > 0.5, X = 62 + i * 502; if (s <= 0) return; veil(c, at(t, TURN[i] - 0.15, TURN[i] + 0.06) * (1 - at(t, 52.85, 53.08)), (c) => { c.save(); c.translate(X + 236, mix(284, 312, s)); c.scale(mix(0.88, 1, s), mix(0.88, 1, s)); block(c, -236, -142, 472, 262, 28, on ? ink : white, on ? '#0A1029' : paperShade, 12); const col = on ? white : ink; word(c, WAYS[i], -200, -74, 58, col);
    const won = i === 2 ? go(t, 47.55, 47.85) : 0, W1 = wide(c, 'Interest', 42), X0 = -200 + W1 + 14, w0 = (wide(c, rs(m.interest), 46, 700) + 24) * won, sum = (col: string) => word(c, rs(m.interest), X0 + 12, -4, 46, col, { weight: 700 });
    // the highlight runs over the figure: what it has covered is ink, what it has not is still the card's own colour, so no letter is ever pale on marigold
    word(c, 'Interest', -200, -4, 42, on ? mist2 : ink3); sum(col); if (won > 0) inside(c, () => c.roundRect(X0, -46, w0, 58, Math.min(14, w0 / 2)), () => { box(c, X0, -46, w0, 58, 0, amber); sum(ink); });
    const good = m.meets, a = spring(t, TURN[i] + 0.35, 1.7, 8) * (1 + (good ? 0 : 0.34 * Math.sin(Math.PI * at(t, FAILS, FAILS + 0.5)))); c.save(); c.translate(-178, 66); c.scale(a, a); dot(c, 0, 0, 30, good ? green3 : red); if (good) tick(c, 0, 0, 29, 7, white, 1); else { line(c, [[-11, -11], [11, 11]], 7, white); line(c, [[11, -11], [-11, 11]], 7, white); } c.restore(); if (a > 0) word(c, `Lowest DSCR ${two(m.low)}`, -134, 81, 43, good ? (on ? mint : green) : on ? red3 : red); c.restore(); }); });
}
const paperShade = '#DED2BA';

/** The works, the bank and the way on to the bridge: where the storm ends and the bank’s check begins, in one shot. */
const MEET: View = { x: -660, y: -330, z: 0.6 };

/* ——— 8: the storm, from close by: the weakest year, and the balls it has to spare above what the bank asks for ——— */
/** Seconds from when the storm opens. */
const STORM = 53.1, DIVE = [0.3, 1.4], RATE = 1.6, HOLDS = 2.75, EASE = 3.2, ASK2 = 3.5, SWAP = 3.95, DROP = 4.2, STILL = 5.25, RISE = [6.8, 7.95], MOON = { x: 1108, y: 168, r: 116 };
const ALL: View = { x: 1160, y: -462, z: 0.52 }, DOWN: View = { x: SP - 92, y: -361, z: 4.2 }, by2 = press.rates.at(-1)!.by, by10 = press.profits.at(-1)!.by;
/** What the weakest year has above the cash the bank asks for; and the same in balls of a quarter of a lakh. */
const spare = (k: Case) => k.rows[WEAK][CASH] - k.rows[WEAK][DUE] * ASK, [S0, S1, S2] = [plan, rateUp(by2), profitOff(by10)].map((k) => spare(k) / ONE), SEATS = Math.ceil(S0);
function storm(c: C, t: number) {
  const s = t - STORM, up = (q: number) => by2 * (go(q, RATE, RATE + 0.9) - go(q, EASE, EASE + 0.35)), off = (q: number) => by10 * go(q, DROP, DROP + 1.0), of = (q: number) => (q < SWAP ? rateUp(up(q)) : profitOff(off(q))), k = of(s), now = of(frame.at - STORM), road = roadOf(k, B), near = go(s, DIVE[0], DIVE[1]) - go(s, RISE[0], RISE[1]);
  const c0 = camera(s, ALL, [[DIVE[0], DIVE[1], DOWN], [RISE[0], RISE[1], MEET]]), v: View = { x: c0.x + Math.sin(s * 0.7) * 2.5 * near, y: c0.y - (road(SP) - need(plan.rows[WEAK])) * near + Math.sin(s * 1.3) * 1.5 * near, z: c0.z };
  // the weakest year's cash, as far as the road; what is above the road is counted out ball by ball
  const line1 = need(k.rows[WEAK]), seat = (n: number) => ({ x: SP - 45 + (n % 4) * 30, y: -line1 - 14.5 - Math.floor(n / 4) * 30 }), size1 = (q: number) => 13.2 * Math.sqrt(clamp(q)), falling: (() => void)[] = [];
  for (let i = 3; i > 0; i--) dot(c, MOON.x, MOON.y, MOON.r + 60 + i * 120, i % 2 ? '#16204A' : ink);
  for (let i = 0; i < 120; i++) { const q = (s * (1.5 + rnd(i)) + rnd(i + 50)) % 1, X = rnd(i + 9) * 1900 - 260 + q * 180, Y = q * 960 - 20; line(c, [[X, Y], [X + 7, Y + 28]], 3.5, '#3A4B8C'); }
  const tower = () => { box(c, SP - 62, -line1 - 62, 124, 64, 6, '#0A1029'); for (let n = 0; n < 8; n++) { const { x, y } = seat(n); dot(c, x, y, 12.6, '#1B2550'); }
    for (let n = 0; n < SEATS; n++) { const { x, y } = seat(n), whole = clamp(S0 - n), [a, b] = [clamp(S1 - n), clamp(S2 - n)], red1 = s - RATE - (SEATS - 1 - n) * 0.2, home = spring(s, EASE + (n - S1) * 0.08, 1.7, 8), gone = s - DROP - (SEATS - 1 - n) * 0.17, first = s < SWAP, left = first ? a : b, go1 = first ? red1 : gone;
      if (go1 <= 0 || left >= whole) { ball(c, x, y, size1(whole), white, mist2, 0.16); continue; }
      const back = first ? home : 0; ring(c, x, y, 11.6, 2, '#5B6BB0'); if (left + (whole - left) * back > 0) ball(c, x, y, size1(whole) * Math.sqrt(mix(left, whole, clamp(back)) / whole) * (back > 1 ? back : 1), white, mist2, 0.16);
      if (first) { const q = Math.max(0, go1 - 0.32), col = tint(white, red, at(go1, 0, 0.2)), Y = y + 300 * q * q - 40 * q; if (Y < -line1 + 22) ball(c, x, Y, size1(whole - left) * (1 + 0.08 * Math.sin(at(go1, 0, 0.32) * Math.PI)), col, tint(mist2, red2, at(go1, 0, 0.2)), 0.16); }
      else falling.push(() => ball(c, x + 46 * go1 + 90 * go1 * go1, y - 95 * go1 + 420 * go1 * go1, size1(whole - left), white, mist2, 0.16)); } };
  world(c, { v, P: PAL.storm, k, months: B, t: s, cable: 1 - go(s, DIVE[0] - 0.1, DIVE[0] + 0.5) + go(s, RISE[0] + 0.3, RISE[1] + 0.3), lit: 1, chop: 2.2, sun: false, gate: true, held: (i) => (i === WEAK ? { cash: Math.floor(line1 / U) * 4 * ONE, tall: ((line1 + 54) / U) * 1e5 } : undefined), within: tower, on: () => truck(c, road, GATEWAY.wait, EASY, s, { lamp: 1, shake: 1.2 }), before: () => falling.forEach((f) => f()) });
  for (let i = 0; i < 5; i++) { const X = ((i * 420 + s * 70) % 2200) - 300; cloudy(c, X, 46 + (i % 2) * 36, 150 + 40 * rnd(i), '#26336B'); }
  veil(c, at(s, 0.38, 0.62), (c) => { measure(c, MOON.x, MOON.y, MOON.r, size(now.low, ASK), 1, mist, mist2, 11, '#2B3768', green3); fig(c, two(now.low), MOON.x, MOON.y + 31, 92, ink, { align: 'center' }); word(c, 'Lowest DSCR', MOON.x + 150, MOON.y - 10, 50, white); word(c, `needs ${two(ASK)}`, MOON.x + 150, MOON.y + 54, 50, mist2); });
  const ok = s < STILL ? spring(s, HOLDS, 1.6, 8) * (1 - at(s, ASK2 + 0.1, ASK2 + 0.25)) : spring(s, STILL, 1.6, 8); if (ok > 0) { dot(c, MOON.x - 104, MOON.y + 78, 42 * ok, green3); tick(c, MOON.x - 104, MOON.y + 78, 40 * ok, 9 * ok, white, 1); }
  const X = 800; veil(c, go(s, DIVE[1], DIVE[1] + 0.3) * (1 - go(s, RISE[0] - 0.3, RISE[0])), (c) => { fig(c, rs(Math.round(spare(now))), X, 530, 112, white, { align: 'right', weight: 700, run: false }); word(c, 'more than banks ask for', X, 604, 54, white, { align: 'right' }); word(c, `in ${press.rates.at(-1)!.year}`, X, 670, 54, mist2, { align: 'right' }); });
  say(c, 'What if the rate', 80, 138, 96, white, 0.5, ASK2 - 0.25, s, { step: 0.1 }); say(c, `rises by ${by2} points?`, 80, 246, 96, amber, 1.5, ASK2 - 0.25, s, { step: 0.1 }); say(c, 'It holds', 80, 354, 96, mint, HOLDS, ASK2 - 0.25, s, { step: 0.06 });
  say(c, 'What if profit', 80, 138, 96, white, ASK2, RISE[0] - 0.05, s, { step: 0.03 }); say(c, `falls by ${by10}%?`, 80, 246, 96, amber, ASK2 + 0.06, RISE[0] - 0.05, s, { step: 0.03 }); say(c, 'It still holds', 80, 354, 96, mint, STILL, RISE[0] - 0.05, s, { step: 0.1 });
}
const cloudy = (c: C, x: number, y: number, s: number, col: string) => { box(c, x - s, y - s * 0.3, s * 2, s * 0.42, s * 0.21, col); dot(c, x - s * 0.5, y - s * 0.3, s * 0.34, col); dot(c, x + s * 0.02, y - s * 0.46, s * 0.46, col); dot(c, x + s * 0.55, y - s * 0.26, s * 0.3, col); };

/* ——— 9: the bank's gate, before the bridge: what the accounts do not show is asked first, then both of the bank's checks are met ——— */
const GATE: View = { x: -540, y: -385, z: 0.86 }, WHOLE: View = { x: 909.5, y: -370, z: 0.43 }, GATEAT = 61.0, FLAG = 67.75, CLEAR = 69.5, BADGES = 69.95, LIT = [71.1, 72.0], BOTH = 72.7, GONE = 73.25, OPEN = 73.2, PAPER = green;
/** The camera never stands still while the officer asks: it leans in slowly, about the bank's corner on the ground (100, 700 on the frame). */
const LEAN: View = { x: GATE.x + 700 * (1 / 0.9 - 1 / GATE.z), y: GATE.y - 250 * (1 / 0.9 - 1 / GATE.z), z: 0.9 };
/** The truck's one drive, left to right: it sets off, holds one speed over the eight piers, and brakes past the last. */
const AWAY = 73.8, FAST = 950, RAMP = 0.9, STOP = 0.4, LASTPIER = 2330, tBrake = AWAY + RAMP / 2 + (LASTPIER - GATEWAY.wait) / FAST, TAIL = 130;
const gateX = (t: number) => { const s = t - AWAY, b = Math.min(STOP, t - tBrake); return s <= 0 ? GATEWAY.wait : s < RAMP ? GATEWAY.wait + (FAST * s * s) / (2 * RAMP) : b < 0 ? GATEWAY.wait + FAST * (s - RAMP / 2) : LASTPIER + FAST * (b - (b * b) / (2 * STOP)); };
/** When the truck's tail leaves a place on the bridge. */
const left = (x: number) => AWAY + RAMP / 2 + (x + TAIL - GATEWAY.wait) / FAST;
function gate(c: C, t: number) {
  const x = gateX(t), ask = press.asks[0].question, cut = ask.indexOf(' take'), v = camera(t, MEET, [[61.05, 61.9, GATE], [61.5, 74.2, LEAN, (p) => p], [73.5, 74.6, WHOLE]]), edge = paperEdge(t);
  if (t > LEAVE[0]) return outro(c, t);
  if (edge < W + 40) world(c, { v, P: PAL.evening, gate: true, k: plan, months: B, t, cable: 1, sun: false, lift: clamp(spring(t, OPEN, 0.8, 4)), door: go(t, 73.4, 74.3), on: () => truck(c, road1, x, EASY, t, { shake: t > AWAY ? 1 : 0.5 }), before: () => officer(c, GATEWAY.officer, -LAND + 6, 228, t) });
  if (edge > -40) statement(c, t, edge);
  say(c, 'Answer the credit officer’s checks upfront', 80, 124, 74, ink, 61.9, CLEAR, t, { step: 0.09 });
  const off = 1 - smooth(at(t, CLEAR, CLEAR + 0.3)), b = spring(t, 65.5, 1.4, 7.5); if (b > 0 && off > 0) veil(c, off, (c) => { c.save(); c.translate(566, 490); c.scale(b, b); c.translate(-566, -490); poly(c, [[600, 366], [694, 366], [566, 478]], white); block(c, 566, 176, 700, 202, 40, white, white, 0); word(c, ask.slice(0, cut), 612, 256, 62, ink); word(c, ask.slice(cut + 1), 612, 338, 62, ink); const u = smooth(at(t, FLAG, FLAG + 0.6)); if (u > 0) box(c, 614, 354, (wide(c, ask.slice(cut + 1), 62) - 4) * u, 9, 4.5, red); c.restore(); });
  // the profit and loss account, all in order; and what it leaves out, beside it
  const a = spring(t, 63.9, 1.2, 7); if (a > 0 && off > 0) veil(c, off * at(t, 63.9, 64.05), (c) => { const X = 1312, Y = mix(250, 176, a); leaf(c, X, Y, 236, 282); word(c, 'P&L', X + 24, Y + 58, 50, ink, { weight: 700 }); box(c, X + 24, Y + 76, 188, 4, 2, ink2); ['Sales', 'Costs', 'Profit'].forEach((n, i) => { const y = Y + 128 + i * 60, k = spring(t, 64.15 + i * 0.16, 1.7, 9); word(c, n, X + 24, y, 42, ink3); if (k > 0) { dot(c, X + 190, y - 14, 21 * k, green3); tick(c, X + 190, y - 14, 20 * k, 5, white, 1); } });
    const d = spring(t, 65.1, 1.4, 8); if (d > 0) { c.save(); const e = d * (1 + 0.1 * Math.sin(Math.PI * at(t, FLAG, FLAG + 0.45))); c.translate(X + 118, 524); c.scale(e, e); plate(c, 'Drawings?', 0, 16, 46, white, red, red2, { align: 'center' }); c.restore(); } });
  // the two lamps the gate waits for
  ([['Lowest DSCR', plan.low, ASK], ['Average DSCR', plan.average, press.target.average]] as const).forEach(([n, a, need1], i) => { const d = spring(t, BADGES + i * 0.12, 1.1, 6), s = LIT[i], X = 850 + i * 490, Y = mix(-420, 0, d) - 460 * inn(at(t, GONE + i * 0.06, GONE + 0.36 + i * 0.06)), on = spring(t, s, 1.5, 8); if (d <= 0 || t > GONE + 0.5) return; for (const q of [-150, 150]) box(c, X + q - 4, -60, 8, 100 + Y, 0, ink); block(c, X - 230, Y + 36, 460, 290, 34, ink, '#0A1029', 12); dot(c, X - 116, Y + 180, 92, ink2); measure(c, X - 116, Y + 180, 62 * (1 + 0.1 * (1 - clamp(on)) * (on > 0 ? 1 : 0)), size(a, need1), 1, on > 0.5 ? green3 : ink3, on > 0.5 ? green : ink2, 7, ink2, on > 0.5 ? mint : mist2); if (on > 0.5) tick(c, X - 116, Y + 180, 54, 13, white, at(t, s + 0.1, s + 0.45)); word(c, n.split(' ')[0], X + 4, Y + 110, 46, mist); fig(c, two(a), X + 2, Y + 206, 104, white, { run: false }); word(c, `needs ${two(need1)}`, X + 4, Y + 274, 42, mist2); });
  const w = spring(t, BOTH, 1.3, 7) * (1 - inn(at(t, GONE, GONE + 0.25))); if (w > 0) { c.save(); c.translate(478, 150); c.scale(w, w); dot(c, 0, 8, 100, green); dot(c, 0, 0, 100, green3); word(c, 'Meets', 0, -6, 54, white, { align: 'center' }); word(c, 'both', 0, 48, 54, white, { align: 'center' }); c.restore(); }
}

/* ——— 10: the crossing. The truck unrolls the statement behind it: each pier it has passed stands up as that year's bar, and the road it has left is the red line of what the bank asks for ——— */
const SHEET = { x: 64, y: 56, w: 800 }, PAD = 36, COL = 72, BAR0 = SHEET.x + PAD + 192, BASE = 646, TALL = 16.5, FAR = COL / SP, Z = WHOLE.z / FAR, FILL: View = { x: BAR0 + WHOLE.x * FAR, y: BASE + WHOLE.y * FAR, z: Z }, FLAT: View = { x: W / 2, y: H / 2, z: 1 };
const SWEEP = [74.6, 75.0], PULL = [77.7, 78.75], SIDE = 1233, KEY = { x: SIDE, y: 512, r: 112 }, PUSH = 79.2, FILES = [79.4, 79.85, 80.3], LEAVE = [82.13, 82.38];
/** The paper's edge on the frame: it comes in from the left, follows the truck's tail over the bridge, and runs on off the frame when the truck stops. */
const paperEdge = (t: number) => { const tail = t < tBrake ? gateX(t) - TAIL : LASTPIER - TAIL + FAST * 1.25 * (t - tBrake), x = screen(WHOLE, { x: tail, y: 0 }).x; return t < SWEEP[0] ? -60 : mix(-40, x, smooth(at(t, SWEEP[0], SWEEP[1]))); };
/** How far a place on the bridge has stood up, from the bridge's scale to the chart's: bars and line rise together, so each bar always clears the line by its own DSCR. */
const stands = (x: number, t: number) => smooth(at(t - left(x), 0.24, 0.84)), tallAt = (x: number, t: number) => mix(U * FAR, TALL, stands(x, t));
/** The rolled edge of the green sheet, as it comes over the bridge and as it goes. */
const paperRoll = (c: C, edge: number) => { box(c, edge - 14, -20, 28, H + 40, 14, paperShade); box(c, edge - 12, -20, 16, H + 40, 8, white); };
function statement(c: C, t: number, edge: number) {
  const v = camera(t, FILL, [[PULL[0], PULL[1], FLAT]]); c.save(); if (edge < W + 20) { c.beginPath(); c.rect(0, 0, edge, H); c.clip(); } c.fillStyle = PAPER; c.fillRect(0, 0, W, H); look(c, v, () => page(c, t)); c.restore();
  if (edge < W + 20) paperRoll(c, edge);
  // the truck on top of its own paper; past the last pier it lets its load go and fades
  const pull = go(t, PULL[0], PULL[1]), slide = -130 * pull, kept = t < PULL[0] + 0.12, x = gateX(t), p = screen(WHOLE, loadAt(road1, x, EASY)); veil(c, 1 - smooth(at(t, PULL[0] + 0.15, PULL[0] + 0.7)), (c) => { c.save(); c.translate(slide, 0); look(c, WHOLE, () => truck(c, road1, x, kept ? EASY : 0, t, { shake: t < tBrake + STOP ? 1 : 0.3 })); c.restore(); });
  if (!kept && t <= LEAVE[0]) { const s = smooth(at(t, PULL[0] + 0.12, PULL[1] + 0.1)), X = mix(p.x + slide, KEY.x, s), Y = mix(p.y, KEY.y, s) - Math.sin(s * Math.PI) * 120, R = mix(EASY * WHOLE.z, KEY.r, s * s); button(c, t, X, Y, R); }
  say(c, 'Ready for', SIDE, 196, 104, white, 78.6, 99, t, { align: 'center', step: 0.12 }); say(c, 'your bank', SIDE, 312, 104, white, 78.85, 99, t, { align: 'center', step: 0.12 });
  ([['PDF', red, -226], ['Word', indigo, -18], ['Excel', green3, 208]] as const).forEach(([n, b, x], i) => { const q = spring(t, FILES[i], 1.6, 8); if (q <= 0) return; veil(c, clamp(q * 3), (c) => { c.save(); c.translate(SIDE + x, 760); const z = q < 1 ? mix(0.7, 1, q) : q; c.scale(z, z); plate(c, n, 0, 20, 56, white, b, tint(b, ink, 0.4), { align: 'center' }); c.restore(); }); });
}
/** The load, grown into the button that downloads the statement. */
function button(c: C, t: number, x: number, y: number, r: number) {
  const down = (at(t, PUSH - 0.12, PUSH) - at(t, PUSH + 0.06, PUSH + 0.3)) * 14, k = spring(t, PULL[1] + 0.05, 1.5, 8), seat = at(t, PULL[1], PULL[1] + 0.2) * (1 - at(t, LEAVE[0] - 0.14, LEAVE[0])), p = at(t, PUSH, PUSH + 0.7); if (p > 0 && p < 1) ring(c, KEY.x, KEY.y, KEY.r + 52 * out(p), 14 * (1 - p), white);
  if (seat > 0) dot(c, x, y + 16 * seat, r, green2); dot(c, x, y + down, r, red); if (k > 0) veil(c, 1 - at(t, LEAVE[0] - 0.14, LEAVE[0] + 0.04), (c) => { c.save(); c.translate(x, y + down); c.scale((k * r) / 92, (k * r) / 92); line(c, [[0, -42], [0, 22]], 13, white); line(c, [[-26, -4], [0, 22], [26, -4]], 13, white); line(c, [[-34, 46], [34, 46]], 13, white); c.restore(); });
}
/** Words printed on the paper: each comes only once the paper's edge is clear of its last letter, so the edge never cuts one. */
function printed(c: C, t: number, s: string, x: number, y: number, size: number, col: string, { weight = 600, align = 'left' as CanvasTextAlign } = {}) {
  const all = wide(c, s, size, weight), gap = wide(c, 'a a', size, weight) - 2 * wide(c, 'a', size, weight); let at0 = align === 'right' ? x - all : align === 'center' ? x - all / 2 : x;
  for (const w of s.split(' ')) { const end = at0 + wide(c, w, size, weight), a = smooth(at(paperEdge(t) - screen(FILL, { x: end, y: 0 }).x, 24, 110)); if (a > 0) { c.save(); c.globalAlpha *= a; word(c, w, at0, y, size, col, { weight }); c.restore(); } at0 = end + gap; }
}
function page(c: C, t: number) {
  const L = SHEET.x + PAD, R = SHEET.x + SHEET.w - PAD, fan = spring(t, PUSH + 0.1, 1.1, 6), X = (i: number) => BAR0 + i * COL, rows = plan.rows, END = 7 * SP + 135;
  for (let i = -1; i < 9; i++) for (let j = 0; j < 6; j++) dot(c, i * 200 + (j % 2 ? 100 : 0), j * 180, 50, i % 2 ? '#0F6647' : '#0B563B');
  [3.2, 1.6].forEach((a, i) => { if (fan <= 0) return; c.save(); c.translate(SHEET.x + 400, 980); c.rotate((a * fan * Math.PI) / 180); c.translate(-SHEET.x - 400, -980); leaf(c, SHEET.x, SHEET.y, SHEET.w, 1000, i ? '#EFF3FF' : mist, mist2); c.restore(); });
  leaf(c, SHEET.x + 10, SHEET.y + 12, SHEET.w, 1000, green2, green2); leaf(c, SHEET.x, SHEET.y, SHEET.w, 1000);
  word(c, 'DSCR statement', L, 122, 54, ink); word(c, `${rs(typed.loan)} loan, ${B / 12} years, ${typed.rate}% p.a.`, L, 160, 28, ink3); box(c, L, 180, R - L, 3, 0, ink2);
  ([['Minimum DSCR', plan.low, ASK], ['Average DSCR', plan.average, press.target.average]] as const).forEach(([n, a, b], i) => { const x = L + i * 366; word(c, n, x, 218, 28, ink3); word(c, two(a), x, 278, 62, ink, { weight: 700 }); dot(c, x + 156, 257, 22, green3); tick(c, x + 156, 257, 21, 5.5, white, 1); word(c, `Benchmark ${two(b)}`, x, 312, 27, ink, { weight: 700 }); });
  printed(c, t, 'Cash available and debt service, year-wise', L, 362, 27, ink, { weight: 700 }); printed(c, t, '₹ lakh', R, 362, 24, ink3, { align: 'right' });
  rows.forEach((y, i) => { const s = t - left(i * SP), full = smooth(at(s, 0, 0.3)), lot = (high(y[CASH]) + 34) * FAR, h = (y[CASH] / 1e5) * tallAt(i * SP, t), w = mix(28, 46, stands(i * SP, t)), paid = out(at(s, 0.5, 0.95)) * (y[DUE] / 1e5) * tallAt(i * SP, t);
    if (full < 1) inside(c, () => c.rect(X(i) - 40, BASE - 320, 80, 320 - lot * full), () => { c.save(); c.translate(BAR0, BASE); c.scale(FAR, FAR); pier(c, i, y, PAL.evening); ball(c, i * SP, -high(y[CASH]) - 34, 17, amber, amber2); c.restore(); });
    if (full > 0) { const tall = Math.min(h, full < 1 ? lot * full : h); box(c, X(i) - w / 2, BASE - tall, w, tall, 3, amber); } if (paid > 0) box(c, X(i) - 13, BASE - paid, 26, paid, 2, red); });
  // the heads and the lines of the table run out with the paper; the figures of a year come as its bar stands
  box(c, L, BASE - 1, R - L, 3, 0, ink2); box(c, L - 8, BASE + 12, R - L + 16, 42, 0, ink2); printed(c, t, 'Year', L, BASE + 42, 24, white); rows.forEach((_, i) => printed(c, t, press.years[i].slice(2), X(i), BASE + 42, 23, white, { align: 'center' }));
  printed(c, t, 'Cash available', L, BASE + 92, 23, ink); printed(c, t, 'Debt service', L, BASE + 138, 23, ink); for (const y of [108, 154]) box(c, L, BASE + y, R - L, 2, 0, mist); word(c, 'Prepared using Arthaganit', L, 850, 22, ink3);
  rows.forEach((y, i) => { const on = left(i * SP) + 0.45; show(c, (y[CASH] / 1e5).toFixed(2), X(i), BASE + 92, 23, ink, on, 99, t, { align: 'center', run: false }); show(c, (y[DUE] / 1e5).toFixed(2), X(i), BASE + 138, 23, ink, on + 0.15, 99, t, { align: 'center', run: false }); });
  // the red line: what each year needs, level over its own bar. The whole of it is worked out once at the chart's own height; the truck's tail only uncovers it, left to right, so no part of it ever moves
  const tail = Math.min(gateX(t) - TAIL + (t > tBrake ? FAST * (t - tBrake) : 0), END), asked = rows.map((y) => BASE - (need(y) / U) * TALL), from = X(0) - COL / 2; if (tail > -130) inside(c, () => c.rect(from - 4, 0, BAR0 + tail * FAR - from + 4, H), () => line(c, asked.flatMap((y, i) => [[X(i) - COL / 2, y], [X(i) + COL / 2, y]]), 4.5, red));
  // each year's DSCR comes whole and full size on top of its bar: grown from nothing it was a speck for a few frames
  rows.forEach((y, i) => show(c, two(y[CASH] / y[DUE]), X(i), BASE - (y[CASH] / 1e5) * tallAt(i * SP, t) - 11, 28, i === WEAK ? green3 : ink, left(i * SP) + 0.55, 99, t, { align: 'center', weight: 700, run: false }));
  const on = left(0) + 0.8; show(c, 'Cash needed', L, asked[0] - 40, 23, red, on, 99, t, { run: false }); show(c, `for DSCR ${two(ASK)}`, L, asked[0] - 13, 23, red, on + 0.1, 99, t, { run: false });
}

/* ——— 11: the name. It already stands in the morning sky behind the green: the green and its statement slide off whole, the button flies to the dot's place, and the camera comes down from the sky to the bridge ——— */
const LANDS = 82.56, HITS = [86.82, 86.96];
function outro(c: C, t: number) {
  const e = t - LEAVE[0], edge = (W + 50) * (1 - smooth(at(t, LEAVE[0], LEAVE[1]))) - 30, v: View = { x: 1160 + e * 12, y: mix(-1760, -740, out(at(t, LEAVE[0], 83.9))), z: 0.5 }; c.fillStyle = mist; c.fillRect(0, 0, W, H);
  world(c, { v, P: PAL.morning, k: plan, months: B, t, cable: 1, lit: 1, sun: false, behind: () => { boat(c, 1100 + e * 20, 8, 1.1, t, amber, amber2, red3); boat(c, 2000 - e * 26, 14, 1, t + 2, mint, mint2, white); }, on: () => truck(c, road1, 260 + e * 330, EASY, t, { shake: 0.8 }) }); for (let i = 0; i < 6; i++) bird(c, -240 + e * 130 + i * 58, 548 - Math.abs(i - 2.5) * 16, 11, t + i * 0.5, indigo);
  const S = 220, w = (s: string) => wide(c, s, S, 500, true), a = w('artha'), g = w('ganit'), m = w('com'), gap = 84, X = 800 - (a + g + gap + m) / 2, y = 290, d = X + a + g + gap / 2, fly = (far: number) => go(t, LEAVE[0], mix(LEAVE[0], LANDS, far)), hit = HITS.reduce((n, h) => n + Math.sin(Math.PI * at(t, h, h + 0.3)), 0);
  const o = { brand: true, weight: 500 }; word(c, 'artha', X, y, S, ink, o); word(c, 'ganit', X + a, y, S, red, o); word(c, 'com', X + a + g + gap, y, S, ink, o);
  // both grounds stay at full strength: the green goes as one sheet, with the paper's own edge, and nothing is ever seen through it
  if (edge > -20) { c.save(); c.beginPath(); c.rect(0, 0, edge, H); c.clip(); c.translate(edge - W - 20, 0); statement(c, t, W + 99); c.restore(); paperRoll(c, edge); }
  for (const h of [LANDS, ...HITS]) { const k = at(t, h, h + 0.8); if (k > 0 && k < 1) ring(c, d, y - 24, 26 + 76 * out(k), 10 * (1 - k), red); } button(c, t, mix(KEY.x, d, fly(0.72)), mix(KEY.y, y - 24, fly(1)), mix(KEY.r, 26, fly(0.86)) * (1 + 0.22 * hit)); // across first, then up into the gap, so it never covers a letter
  say(c, 'Know your loan before the bank does', 800, 428, 76, ink, 83.55, 99, t, { align: 'center', step: 0.22 });
}

/** Where the load is on the frame, so the next scene opens out of it. */
const out1 = (v: View, road: (x: number) => number, x: number, R: number) => { const p = screen(v, loadAt(road, x, R)); return { x: p.x, y: p.y, r: R * v.z }; };
const YARD = 3.5, SHORT = 23.5, ROOM = 31.15, MENDED = 40.2, LIFT = 43.75, END = 88, o4 = out1(CLOSE, road0, HALT, FULL), o5 = out1(TIGHT, road0, HALT, FULL), o7 = out1(overView(LIFT), road1, DRIVE(LIFT), load(dueAt(plan, DRIVE(LIFT))));
const poor: Case = { ...plan, rows: ways[2].rows as Case['rows'] }, o8 = { ...screen(SHOW, { x: WEAK * SP, y: -high(poor.rows[WEAK][CASH]) + RINGED.y / SHOW.z }), r: RINGED.r }, o9 = out1(MEET, roadOf(profitOff(by10), B), GATEWAY.wait, EASY);
const scene = (a: number, ground: string, draw: (c: C, t: number) => void, from?: { x: number; y: number; r: number }) => ({ a, ...from, ground, draw });
export const film: Film = {
  name: 'dscr', soft: true, frames: Math.round(END * 60), poster: 43.2,
  scenes: [
    scene(0, ink, title), scene(YARD, PAL.morning.sky, yard, { ...SANK, r: GAP.r }), scene(SHORT, PAL.warning.sky, weak, o4), scene(ROOM, indigo, control, o5), scene(MENDED, PAL.clear.sky, over), scene(LIFT, paper, methods, o7), scene(STORM, ink, storm, o8),
    scene(GATEAT, butter, gate, o9)],
};
