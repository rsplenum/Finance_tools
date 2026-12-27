import type { CSSProperties } from 'react';
import { C, FLAT, go, IN, kiran, lift, Lock, mix, Night, num, OUT, rand, say, SHEET, Sheen, Smear, snap, Solid, Stage, swing, travel, type, useShot, type Shape } from '../kit';
import { T } from '../timing';

/** The burst, a moment into the word "explode". */
export const BURST = T.explode + 2;
/** The bar starts to open into the cockpit; the frame it fills the screen. */
export const OPEN = T.name + 13, FULL = OPEN + 19;
const RED = T.six - 4;

interface Cell { n: number; r: number; c: number; x: number; y: number; w: number; h: number; text: string; kind: 'head' | 'label' | 'figure' | 'blank'; error: string; far: number }
const s0 = kiran.stops[0], years = s0.years.slice(1);
/** The old workbook: Kiran's own figures from the engine, one row a line. */
const ROWS: [string, string[], string][] = [
  ['Year', years.map((y) => y.fy), ''],
  ['Interest', years.map((y) => num(y.i)), '#REF!'],
  ['Principal', years.map((y) => num(y.p)), '#REF!'],
  ['Debt service', years.map((y) => num(y.i + y.p)), '#REF!'],
  ['Moratorium', ['4'], ''],
  ['Term loan', [kiran.loan.slice(1)], '#REF!'],
  ['DSCR, base case', s0.cases[0].map((v) => v.toFixed(2)), '#DIV/0!'],
  ['DSCR, adverse case', s0.cases[1].map((v) => v.toFixed(2)), '#DIV/0!'],
  ['EMI', [s0.emi], '#REF!'],
  ['Total cost of project', [kiran.outlay.slice(1)], '#REF!'],
];
const grid = ({ tall }: Shape) => {
  const label = tall ? 372 : 400, cw = tall ? 262 : 226, ch = tall ? 108 : 92, cols = tall ? 3 : 7, before = tall ? 4 : 1, rows = tall ? 18 : 12, W = label + cw * cols;
  const cells: Cell[] = []; let n = 0;
  const at = (r: number, c: number) => ({ x: c ? -W / 2 + label + (c - 0.5) * cw : -W / 2 + label / 2, y: (r - (rows - 1) / 2) * ch });
  const key = at(before + 4, 1);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
    const row = ROWS[r - before], text = !row ? '' : c ? row[1][c - 1] ?? '' : row[0], p = at(r, c);
    if (r === before + 4 && c === 1) continue;
    cells.push({ n: n++, r, c, ...p, w: c ? cw : label, h: ch, text, kind: !text ? 'blank' : r === before ? 'head' : c ? 'figure' : 'label', error: text && c && r !== before ? row[2] : '', far: Math.hypot(p.x - key.x, (p.y - key.y) * 1.4) });
  }
  const most = Math.max(...cells.filter((x) => x.error).map((x) => x.far));
  return { cells, key, cw, ch, W, H: rows * ch, most };
};
/** The frame each cell goes wrong: out from the edited one, from the word "six" to the burst. */
const wrongAt = (far: number, most: number) => RED + 3 + (far / most) ** 0.8 * (BURST - RED - 10);
/** Time in the burst: a third of a second at full speed, then slow, so the errors can be read as they hang. */
const burst = (f: number) => { const s = Math.max(0, (f - BURST) / 30); return { out: 1 - Math.exp(-s * 8), drift: Math.max(0, s - 0.1), s }; };

const face = (cell: Cell, wrong: boolean, f: number, at: number): { style: CSSProperties; text: string } => {
  const solid = rand(cell.n, 3) > 0.45, flash = Math.exp(-Math.max(0, f - at) / 4);
  if (wrong) return { text: cell.error, style: { background: solid ? C.bad : `rgb(253,${Math.round(mix(231, 150, flash))},${Math.round(mix(229, 150, flash))})`, color: solid ? '#FFFFFF' : C.badDark, fontWeight: 700 } };
  return { text: cell.text, style: { background: cell.kind === 'head' ? '#EEF1EC' : cell.kind === 'label' ? '#FBFBF6' : SHEET, color: cell.kind === 'figure' ? C.ink : C.body, fontWeight: cell.kind === 'figure' ? 500 : 600 } };
};

const Cells = () => {
  const shape = useShot(), { f } = shape, { cells, most } = grid(shape), { out, drift, s } = burst(f), blast = go(f, T.hello - 2, T.hello + 13, 0, 1, OUT), free = f >= BURST;
  if (f > T.hello + 13) return null;
  const lines = go(f, T.change - 5, T.change + 9, 0, 1, FLAT);
  return <>{cells.map((c) => {
    const at = c.error ? wrongAt(c.far, most) : 1e9, wrong = f >= at, k = f - at, tip = wrong ? Math.exp(-k / 5) * Math.cos(k * 0.75) : 0;
    const a = Math.atan2(c.y * 1.25 + (rand(c.n, 1) - 0.5) * 260, c.x + (rand(c.n, 2) - 0.5) * 260), v = 130 + rand(c.n, 4) * 500, dz = (rand(c.n, 5) - 0.42) * 1300, fast = 1 + blast * 5;
    const x = c.x + Math.cos(a) * v * (out + drift * 0.16) * fast, y = c.y + Math.sin(a) * v * 0.8 * (out + drift * 0.16) * fast + s * s * 46 + blast * 160, z = tip * 70 + dz * (out * 0.8 + drift * 0.1) + blast * 500 * Math.sign(dz);
    const spin = (i: number) => (rand(c.n, i) - 0.5) * (96 * out + 46 * drift + 200 * blast), blur = free ? Math.min(9, Math.abs(z - 140) / 105) * out : 0;
    if (z > 1350) return null;
    const { style, text } = face(c, wrong, f, at);
    return <Solid key={c.n} w={c.w} h={c.h} x={x} y={y} z={z} rx={spin(6) - tip * 62} ry={spin(7)} rz={spin(8) + tip * 5} style={{ boxShadow: free ? lift(0.5) : `inset 0 0 0 ${0.75 * lines}px rgba(30,58,95,.34)`, borderRadius: free ? 5 : 0, display: 'flex', alignItems: 'center', justifyContent: c.c ? 'flex-end' : 'flex-start', padding: '0 20px', fontSize: 34, letterSpacing: '-0.015em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', backfaceVisibility: 'visible', filter: blur > 0.6 ? `blur(${blur.toFixed(1)}px)` : undefined, ...style }}>
      <span style={{ opacity: lines }}>{text && say(text)}</span>
    </Solid>;
  })}</>;
};

const SHEETS = ['Cost', 'P&L', 'Balance sheet', 'Cash flow', 'DSCR', 'Schedule'];
/** The frame each of the six sheets breaks. */
export const breaks = SHEETS.map((_, i) => T.six + Math.round((i * (T.explode - T.six - 2)) / 5));
const Tabs = () => {
  const { f, tall } = useShot(), up = snap(f, T.date - 4), gone = go(f, BURST, BURST + 11, 0, 1, IN);
  if (up <= 0 || gone >= 1) return null;
  return <div style={{ position: 'absolute', left: 0, right: 0, ...(tall ? { top: 210 } : { bottom: 0 }), transform: `translateY(${(1 - up + gone) * (tall ? -460 : 130)}px)`, display: 'grid', gridTemplateColumns: `repeat(${tall ? 3 : 6}, 1fr)`, gap: tall ? 12 : 4, padding: tall ? '0 44px' : '10px 60px 0', background: tall ? undefined : '#E4E8E6', boxShadow: tall ? undefined : '0 -14px 40px -12px rgba(20,40,68,.3)' }}>
    {SHEETS.map((t, i) => { const bad = f >= breaks[i], k = Math.exp(-Math.max(0, f - breaks[i]) / 4); return <div key={t} style={{ height: tall ? 92 : 84, borderRadius: tall ? 14 : '0 0 14px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bad ? C.bad : '#FFFFFF', color: bad ? '#fff' : C.navy, fontSize: 32, fontWeight: 600, letterSpacing: '-0.02em', boxShadow: tall ? lift(0.45) : undefined, transform: bad ? `translateY(${(tall ? 1 : -1) * k * 16}px) rotate(${(i % 2 ? 1 : -1) * k * 3}deg)` : undefined }}>{say(t)}</div>; })}
  </div>;
};

/**
 * The one object through both acts: the edited cell. It takes its 6, comes to the lens as #REF!, turns over to #DIV/0!,
 * turns again into the address bar, and the bar opens until it is the room the engine stands in.
 */
const Hero = () => {
  const shape = useShot(), { f, tall, w: W, h: H } = shape, { key, cw, ch } = grid(shape);
  const come = swing(f, BURST - 1), turnA = snap(f, T.ref - 5), turnB = snap(f, T.div - 5), turnC = snap(f, T.hello - 5), bar = snap(f, T.hello - 1), open = go(f, OPEN, FULL, 0, 1, (t) => t * t * (2.2 - 1.2 * t));
  const turned = turnA + turnB + turnC, side = Math.floor(turned + 0.5), kick = Math.exp(-Math.max(0, f - T.ref) / 4) * (f >= T.ref ? 1 : 0) + Math.exp(-Math.max(0, f - T.div) / 4) * (f >= T.div ? 1 : 0);
  const big = tall ? { w: 860, h: 270 } : { w: 940, h: 290 }, wide = tall ? { w: 940, h: 136 } : { w: 1280, h: 142 };
  const w0 = mix(mix(cw, big.w, come), wide.w, bar) * (1 + kick * 0.09), h0 = mix(mix(ch, big.h, come), wide.h, bar) * (1 + kick * 0.09), w = mix(w0, W * 1.04, open), h = mix(h0, H * 1.04, open);
  const isBar = side >= 3, six = f >= T.date + 1, shake = kick * 7 * Math.sin(f * 2.6);
  const typed = Math.floor(go(f, T.hello + 4, T.name + 5, 0, 14.99, FLAT)), url = 'arthaganit.com'.slice(0, typed);
  const text = side <= 0 ? (six ? '6' : '4') : side === 1 ? '#REF!' : '#DIV/0!';
  const size = side <= 0 ? mix(34, 190, come) : tall ? 172 : 196, press = f >= T.date - 1 && f < T.date + 7 ? 1 - go(f, T.date - 1, T.date + 7, 0, 1) : 0;
  return <Solid w={w} h={h} x={mix(key.x, 0, come) + shake} y={mix(key.y, 0, come)} z={mix(4, tall ? 60 : 160, come) * (1 - open)} rx={(turned - side) * 180} rz={(1 - Math.abs(2 * Math.min(1, come) - 1)) * -5 + (side === 1 ? -2.4 : side === 2 ? 2 : 0) * (1 - bar)} style={{
    borderRadius: isBar ? mix(h0 / 2, 0, open ** 3) : mix(2, 22, come), overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: isBar ? C.night : side > 0 ? `linear-gradient(170deg, #E93A3A, ${C.bad} 45%, ${C.badDark})` : SHEET,
    boxShadow: isBar ? `0 40px 90px -20px rgba(9,20,34,.55), inset 0 0 0 1.5px rgba(160,195,235,${0.3 * (1 - open)})` : side > 0 ? 'inset 0 2px 0 rgba(255,255,255,.35), 0 50px 100px -24px rgba(120,16,16,.6)' : `inset 0 0 0 ${mix(5, 9, come) - press * 2}px ${C.cobalt}, ${lift(0.4 + come)}`,
  }}>
    {isBar ? <>
      <div style={{ position: 'absolute', left: w / 2 - W / 2, top: h / 2 - H / 2, width: W, height: H }}><Night x={-f * 0.35} y={f * 0.2} /></div>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: 'linear-gradient(180deg, rgba(214,230,250,.22), rgba(214,230,250,0) 46%)', opacity: 1 - open }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, transform: `translateY(-50%) scale(${1 + open * 2.6})`, opacity: 1 - go(f, OPEN + 5, OPEN + 13, 0, 1, FLAT), filter: open > 0.02 ? `blur(${open * 16}px)` : undefined }}>
        <Lock size={tall ? 48 : 54} color={C.ok} /><span style={{ ...type(tall ? 74 : 82, '#FFFFFF', 600), minWidth: '1ch' }}>{url && say(url)}<span style={{ display: 'inline-block', width: 5, height: '0.86em', marginLeft: 8, verticalAlign: '-0.1em', background: C.cobaltLight, opacity: f % 16 < 10 || typed < 14 ? 1 : 0 }} /></span>
      </div>
      <Sheen t={go(f, T.name - 2, T.name + 17, 0, 1, FLAT)} strength={0.3} />
    </> : <><span style={{ ...type(size, side > 0 ? '#FFFFFF' : C.ink, side > 0 ? 700 : 600), ...(side <= 0 && come < 0.05 && { fontSize: 34 + press * 8 }), display: 'flex', alignItems: 'center' }}>{say(text)}{side <= 0 && come < 0.02 && f > T.moratorium - 8 && <span style={{ width: 3, height: 38, marginLeft: 5, background: C.cobalt, opacity: f % 14 < 9 ? 1 : 0 }} />}</span><Sheen t={go(f, (side === 1 ? T.ref : T.div) - 1, (side === 1 ? T.ref : T.div) + 14, 0, 1, FLAT)} strength={0.28} /></>}
  </Solid>;
};

/** The ring of air the bar pushes out as it lands. */
const Shock = () => {
  const { f } = useShot(), t = go(f, T.hello, T.hello + 20, 0, 1);
  return t <= 0 || t >= 1 ? null : <Solid w={600 + t * 2600} h={240 + t * 1500} style={{ borderRadius: 900, border: `${22 * (1 - t)}px solid rgba(37,99,235,${0.28 * (1 - t)})` }} />;
};

export const Shatter = () => {
  const shape = useShot(), { f, tall } = shape;
  if (f < T.change - 6 || f > FULL + 1) return null;
  const { key, W: gw } = grid(shape), kick = f >= BURST ? Math.exp(-(f - BURST) / 6) * Math.cos((f - BURST) * 1.4) : 0;
  const cam = travel(f, { x: key.x - (tall ? 150 : 100), y: key.y, z: tall ? 480 : 860, rz: 0 }, [
    [T.change - 6, { x: key.x - (tall ? 190 : 170), y: key.y, z: tall ? 330 : 700, rx: 16, ry: -10, rz: 3 }, (n, at) => go(n, at, T.six - 6, 0, 1, FLAT)],
    [T.six - 8, { x: tall ? -110 : -gw * 0.03, y: tall ? -40 : 20, z: tall ? -150 : -130, rx: 26, ry: 6, rz: -3 }],
    [BURST - 2, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, swing],
  ]);
  const whip = go(f, T.six - 6, T.six + 8, 1, 0) * (f >= T.six - 6 ? 1 : 0) + kick * 0.6;
  return <>
    <Smear x={0} y={Math.abs(whip) * 5}><Stage cam={{ ...cam, z: (cam.z ?? 0) + kick * 60 }}><Cells /><Shock /></Stage></Smear>
    <Tabs />
    <Stage cam={{ ...cam, z: (cam.z ?? 0) + kick * 60 }}><Hero /></Stage>
  </>;
};
