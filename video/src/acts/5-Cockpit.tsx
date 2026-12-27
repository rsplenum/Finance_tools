import type { ReactNode } from 'react';
import { C, glass, go, Hand, kiran, mix, num, say, snap, Solid, Stage, swing, Tick, travel, type, useShot, type Camera } from '../kit';
import { benchmark, benchmarkLine, LAST, position } from '../scrub';
import { T } from '../timing';
import { CLICK, pillAt } from './4-Engine';

type Stop = (typeof kiran.stops)[number];
const STOPS = kiran.stops as Stop[];
/** The cockpit comes up out of the press, and falls back as the last act's sheet comes. */
export const DIVE = CLICK + 1, CLEAR = T.together + 3;
const glide = (p: number, of: (s: Stop) => number) => { const i = Math.min(LAST - 1, Math.floor(p)); return mix(of(STOPS[i]), of(STOPS[i + 1]), p - i); };
type Box = { x: number; y: number; w: number; h: number };
/** On a phone the cockpit is taller than the frame: the camera goes down it as the voice turns from the controls to what they change. */
const PAN = T.every - 5, DOWN = 792;
/** Boxes by their top left corner, from the middle of the frame. */
const boxes = (tall: boolean): { sliders: Box; bench: Box; kpi: Box[]; sheets: Box[]; cases: Box } => tall
  ? { sliders: { x: -500, y: -880, w: 1000, h: 540 }, bench: { x: -500, y: -320, w: 1000, h: 200 }, kpi: [0, 1, 2, 3].map((i) => ({ x: i % 2 ? 8 : -500, y: i < 2 ? -100 : 106, w: 492, h: 190 })), cases: { x: -500, y: 312, w: 1000, h: 480 }, sheets: [{ x: -500, y: 808, w: 492, h: 430 }, { x: 8, y: 808, w: 492, h: 430 }, { x: -500, y: 1254, w: 1000, h: 290 }] }
  : { sliders: { x: -900, y: -470, w: 560, h: 600 }, bench: { x: -900, y: 150, w: 560, h: 320 }, kpi: [0, 1, 2, 3].map((i) => ({ x: -318 + i * 306, y: -470, w: 292, h: 196 })), sheets: [0, 1, 2].map((i) => ({ x: -318 + i * 408, y: -256, w: 394, h: 322 })), cases: { x: -318, y: 84, w: 1210, h: 386 } };

const Panel = ({ b, i, from, lit = 0, tone = '110,155,255', children }: { b: Box; i: number; /** a panel below the frame's foot: it comes up from there at this frame */ from?: number; lit?: number; tone?: string; children: ReactNode }) => {
  const { f, tall } = useShot(), far = from === undefined ? 0 : 1 - swing(f, from), up = from === undefined ? swing(f, DIVE + i * 1.2) : 1, quick = tall ? 0.2 : 0.6, out = go(f, CLEAR + i * quick, CLEAR + (tall ? 5 : 11) + i * quick, 0, 1, (t) => t * t), above = tall && i < 3 ? 1 - go(f, PAN + 5, PAN + 20, 0, 1) : 1;
  return <Solid w={b.w} h={b.h} x={(b.x + b.w / 2) * mix(0.55, 1, up)} y={(b.y + b.h / 2) * mix(0.55, 1, up) + far * 420} z={mix(-1100, 0, up) + lit * (i < 3 ? 34 : 22) - out * 1500} style={{ ...glass(26), opacity: Math.min(1, up * 3) * (1 - out) * above }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 26, boxShadow: `inset 0 0 0 ${2.5 * lit}px rgba(${tone},.95), 0 0 ${50 * lit}px rgba(${tone},${0.4 * lit})` }} />{children}</Solid>;
};
const SLIDERS = [
  { name: 'Term loan', of: (s: Stop) => s.lakhs, lo: 30, hi: 50, show: (s: Stop) => `₹${num(s.lakhs * 1e5)}` },
  { name: 'Fixed costs a month', of: (s: Stop) => s.fixed, lo: 1, hi: 3, show: (s: Stop) => `₹${num(Math.round(s.fixed * 1e5))}` },
  { name: 'Loan tenure', of: (s: Stop) => s.tenure, lo: 36, hi: 96, show: (s: Stop) => `${s.tenure} months` },
];
const railOf = (tall: boolean) => { const b = boxes(tall).sliders; return tall ? { x0: 40, len: b.w - 80, y: (i: number) => 124 + i * 170 } : { x0: 44, len: b.w - 88, y: (i: number) => 142 + i * 186 }; };

/** Where the hand is: each control in turn. */
const handAt = (f: number, tall: boolean) => {
  const b = boxes(tall), r = railOf(tall), p = position(f), knob = (i: number) => ({ x: b.sliders.x + r.x0 + ((glide(p, SLIDERS[i].of) - SLIDERS[i].lo) / (SLIDERS[i].hi - SLIDERS[i].lo)) * r.len, y: b.sliders.y + r.y(i) + (tall ? 30 : 6) });
  const plus = plusAt(tall), pill = pillAt(tall), way = [{ at: 0, to: pill }, { at: T.work + 3, to: knob(0) }, { at: T.costs - 10, to: knob(1) }, { at: T.timelines - 8, to: knob(2) }, { at: T.even + 1, to: plus }, { at: T.requirementEnd + 6, to: { x: tall ? 720 : 300, y: tall ? 300 : 700 } }];
  return way.slice(1).reduce((a, k) => { const t = go(f, k.at, k.at + 11, 0, 1, (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)); return { x: mix(a.x, k.to.x, t), y: mix(a.y, k.to.y, t) }; }, way[0].to);
};
const plusAt = (tall: boolean) => { const b = boxes(tall).bench; return tall ? { x: b.x + b.w - 82, y: b.y + 76 } : { x: b.x + b.w - 92, y: b.y + 158 }; };

const Step = ({ sign, x, y, size, hit }: { sign: string; x: number; y: number; size: number; hit: number }) => <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, background: sign === '+' ? `linear-gradient(180deg, #3B78F2, ${C.cobalt})` : 'rgba(160,195,235,.14)', boxShadow: sign === '+' ? `0 0 ${20 + hit * 30}px rgba(80,130,255,${0.5 + hit * 0.4})` : 'inset 0 0 0 2px rgba(160,195,235,.3)', transform: `scale(${1 - hit * 0.08})` }}><svg width={size} height={size} viewBox="0 0 24 24" stroke="#fff" strokeWidth={2.4} strokeLinecap="round"><path d={sign === '+' ? 'M12 7v10M7 12h10' : 'M7 12h10'} /></svg></div>;

export const Cockpit = () => {
  const { f, tall } = useShot();
  if (f < DIVE - 2 || f > CLEAR + 24) return null;
  const B = boxes(tall), r = railOf(tall), p = position(f), s = STOPS[Math.round(p)], level = benchmark(f), line = benchmarkLine(f), moving = Math.min(1, Math.abs(position(f + 1) - position(f - 1)) * 2);
  const active = f >= T.every ? [0, 1, 1] : f >= T.even ? [0, 0, 0] : f >= T.timelines - 5 ? [0, 0, 1] : f >= T.costs - 6 ? [0, 1, 0] : f >= T.work ? [1, 0, 0] : [0, 0, 0], benchOn = f >= T.even && f < T.every ? snap(f, T.even) : 0;
  const lastFlip = (test: (g: number) => boolean) => { for (let g = Math.floor(f); g > Math.max(DIVE, f - 24); g--) if (test(g) !== test(g - 1)) return Math.exp(-(f - g) / 6); return 0; };
  const at = (g: number) => STOPS[Math.round(position(g))];
  const kpis = [
    { name: 'Lowest DSCR', v: s.low, bar: `${level.toFixed(2)} or more`, ok: (g: number) => Number(at(g).low) >= benchmark(g) },
    { name: 'Average DSCR', v: s.avg, bar: `${kiran.marks.avg.toFixed(2)} or more`, ok: (g: number) => at(g).ok[1] },
    { name: 'Current ratio', v: s.cr, bar: `${kiran.marks.cr.toFixed(2)} or more`, ok: (g: number) => at(g).ok[2] },
    { name: 'TOL/TNW', v: s.tol, bar: `${kiran.marks.tol.toFixed(2)} or less`, ok: (g: number) => at(g).ok[3] },
  ];
  const lakh = (n: number) => (n / 1e5).toFixed(2), sheets = [
    { name: 'Profit & Loss', rows: [['Sales', s.pl.sales[0]], ['Fixed costs', s.pl.fixed[0]], ['Interest', s.pl.interest[0]], ['Profit after tax', s.pl.pat[0]]] as [string, number][] },
    { name: 'Cash Flow', rows: [['Profit after tax', s.cf.pat[0]], ['Depreciation', s.cf.dep[0]], ['Loan repaid', s.cf.repaid[0]], ['Closing cash', s.cf.end[0]]] as [string, number][] },
    { name: 'Balance Sheet', rows: [['Net worth', s.bs.worth[0]], ['Term loan', s.bs.loan[0]], ['Cash and bank', s.bs.cash[0]], ['Total assets', s.bs.total[0]]] as [string, number][] },
  ];
  const plot = tall ? { x0: 190, len: 680, top: 112, row: 112, to: 3.2 } : { x0: 190, len: 890, top: 144, row: 82, to: 3.2 }, xOf = (v: number) => plot.x0 + (v / plot.to) * plot.len;
  const press = (f >= CLICK - 2 && f < CLICK + 6) || (moving > 0.05 && f < T.even) || (f > T.level + 4 && f < T.requirement + 4) ? 1 : 0, hand = handAt(f, tall), hit = f > T.level + 4 && f < T.requirement + 4 ? 0.5 + 0.5 * Math.sin(f * 1.05) : 0;
  /** the dial's marks, a step of 0.05 each */
  const notches = (x: number, step: number, top: number) => Array.from({ length: 11 }, (_, i) => { const v = 1.1 + i * 0.05, near = Math.abs(v - line) < 0.026; return <span key={i} style={{ position: 'absolute', left: x + i * step, top: near ? top : top + 10, width: 4, height: near ? 38 : 22, borderRadius: 4, background: near ? C.cobaltLight : 'rgba(160,195,235,.35)' }} />; });
  const cams: [number, Camera, ((f: number, at: number) => number)?][] = tall
    ? [[DIVE, { z: 0, ry: 0 }], [T.even, { y: 14, z: 24, rx: 1 }], [PAN, { y: DOWN, z: 0, rx: 0 }], [T.three - 6, { y: DOWN + 8, z: 16, rx: -1 }], [T.together - 2, { y: DOWN, z: 0, rx: 0 }]]
    : [[DIVE, { z: -20, ry: 4 }], [T.tune - 6, { x: -16, y: -6, z: -28, ry: 5, rx: 1 }], [T.level - 10, { x: -18, y: 8, z: -24, ry: 4, rx: -1.5 }], [T.every - 6, { x: 12, y: -4, z: -28, ry: -4, rx: 1.5 }], [T.three - 8, { x: 12, y: 10, z: -16, ry: -3, rx: -2 }], [T.together - 8, { x: 0, y: 0, z: 0, ry: 0 }]];
  return <><Stage cam={travel(f, { rx: 4 }, cams)}>
    <Panel b={B.sliders} i={0}>{SLIDERS.map((d, i) => { const t = (glide(p, d.of) - d.lo) / (d.hi - d.lo), y = r.y(i), on = active[i] ? 1 : 0, live = on * (0.5 + 0.5 * moving); return <div key={d.name}>
      <div style={{ position: 'absolute', left: r.x0, right: r.x0, top: y - (tall ? 88 : 84), display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={type(tall ? 40 : 28, on ? '#fff' : C.mist, 600)}>{say(d.name)}</span><span style={type(tall ? 58 : 40, '#fff', 700)}>{say(d.show(s))}</span></div>
      <div style={{ position: 'absolute', left: r.x0, width: r.len, top: y, height: 12, borderRadius: 12, background: 'rgba(5,12,22,.85)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.7), 0 1px 0 rgba(180,210,245,.18)' }}><div style={{ width: `${t * 100}%`, height: '100%', borderRadius: 12, background: `linear-gradient(90deg, #1D4FC4, ${C.cobaltLight})`, boxShadow: `0 0 ${26 * live}px rgba(80,130,255,.9)` }} /></div>
      <div style={{ position: 'absolute', left: r.x0 + t * r.len - 38, top: y + 6 - 23, width: 76, height: 46, borderRadius: 24, background: 'linear-gradient(180deg, #FFFFFF 0%, #DCE6F2 55%, #B9C8DB 100%)', boxShadow: `0 8px 16px -4px rgba(0,0,0,.7), inset 0 1px 0 #fff, 0 0 0 ${8 * on}px rgba(37,99,235,.28)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>{[0, 1, 2].map((k) => <span key={k} style={{ width: 3, height: 18, borderRadius: 3, background: on ? C.cobalt : '#8FA3BC' }} />)}</div></div>; })}</Panel>
    <Panel b={B.bench} i={2} lit={benchOn}>{tall
      ? <><span style={{ position: 'absolute', left: 40, top: 52, ...type(44, '#fff', 600) }}>{say('DSCR benchmark')}</span><span style={{ position: 'absolute', right: 136, width: 240, textAlign: 'center', top: 36, ...type(78, '#fff', 700), textShadow: `0 0 ${40 * benchOn}px rgba(110,155,255,.8)` }}>{say(`${level.toFixed(2)}×`)}</span><Step sign="-" x={B.bench.w - 432} y={76} size={88} hit={0} /><Step sign="+" x={B.bench.w - 82} y={76} size={88} hit={hit} />{notches(42, 91, 142)}</>
      : <><span style={{ position: 'absolute', left: 44, top: 38, ...type(34, '#fff', 600) }}>{say('DSCR benchmark')}</span><span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', top: 114, ...type(88, '#fff', 700), textShadow: `0 0 ${40 * benchOn}px rgba(110,155,255,.8)` }}>{say(`${level.toFixed(2)}×`)}</span><Step sign="-" x={92} y={158} size={84} hit={0} /><Step sign="+" x={B.bench.w - 92} y={158} size={84} hit={hit} />
        {notches(60, 44, 240)}</>}</Panel>
    {kpis.map((k, i) => { const ok = k.ok(f), flash = lastFlip(k.ok), tone = ok ? '16,185,129' : '217,119,6', b = B.kpi[i]; return <Panel key={k.name} b={b} i={3 + i} lit={0.35 + 0.65 * flash} tone={tone}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: `rgba(${tone},${0.1 + 0.35 * flash})` }} />
      {tall ? <><span style={{ position: 'absolute', left: 28, top: 34, ...type(35, C.pale, 600) }}>{say(k.name)}</span><span style={{ position: 'absolute', right: 26, top: 22, ...type(84, '#fff', 700) }}>{say(k.v)}</span></> : <><span style={{ position: 'absolute', left: 24, top: 20, ...type(27, C.pale, 600) }}>{say(k.name)}</span><span style={{ position: 'absolute', left: 24, top: 56, ...type(80, '#fff', 700) }}>{say(k.v)}</span></>}
      <span style={{ position: 'absolute', left: tall ? 28 : 24, bottom: tall ? 26 : 18, display: 'flex', alignItems: 'center', gap: 9, ...type(tall ? 32 : 25, ok ? '#5CE0B0' : C.amberLight, 700), whiteSpace: 'nowrap' }}>{ok && <Tick size={tall ? 32 : 27} color="#5CE0B0" width={3.6} />}{say(ok ? 'Meets benchmark' : 'Below benchmark')}</span></Panel>; })}
    {sheets.map((t, i) => { const b = B.sheets[i], live = f > T.every - 4 ? snap(f, T.statement - 6 + i * 4) * (1 - swing(f, T.three)) : 0, head = tall ? 92 : 84, across = tall && i === 2 ? 2 : 1, inner = b.w - 2 * (tall ? 28 : 24), gap = 56, colW = (inner - (across - 1) * gap) / across, rh = (b.h - head - 16) / (t.rows.length / across); return <Panel key={t.name} b={b} i={7 + i} from={tall ? PAN + 1 + i * 3 : undefined} lit={live}>
      <div style={{ position: 'absolute', left: tall ? 28 : 24, right: tall ? 28 : 24, top: 0, height: head, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><span style={type(tall ? 40 : 32, '#fff', 700)}>{say(t.name)}</span><span style={type(tall ? 28 : 22, C.mist, 500)}>{say('₹ lakh')}</span></div>
      {t.rows.map(([label, v], j) => <div key={label} style={{ position: 'absolute', left: (tall ? 28 : 24) + (j % across) * (colW + gap), width: colW, top: head + Math.floor(j / across) * rh, height: rh, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1.5px solid rgba(160,195,235,.16)' }}><span style={type(tall ? 33 : 26, C.pale, 500)}>{say(label)}</span><span style={type(tall ? 43 : 33, moving > 0.2 && label !== 'Sales' && label !== 'Depreciation' ? C.cobaltLight : '#fff', 700)}>{say(lakh(v))}</span></div>)}</Panel>; })}
    <Panel b={B.cases} i={10} lit={f > T.three - 8 ? snap(f, T.three - 8) * 0.6 : 0}>
      <span style={{ position: 'absolute', left: 34, top: 30, ...type(tall ? 42 : 34, '#fff', 700) }}>{say('Sensitivity: lowest DSCR')}</span>
      {['Base', 'Adverse', 'Severe'].map((name, i) => { const v = glide(p, (t) => Number(t.lows[i])), v0 = position(f - 3), was = glide(v0, (t) => Number(t.lows[i])), shown = Number(s.lows[i]), ok = shown >= level, flash = lastFlip((g) => Number(at(g).lows[i]) >= benchmark(g)), y = plot.top + (i + 0.5) * plot.row, col = ok ? C.ok : C.amberLight, d = tall ? 46 : 40; return <div key={name}>
        <span style={{ position: 'absolute', left: 34, top: y - (tall ? 20 : 17), ...type(tall ? 38 : 32, C.pale, 600) }}>{say(name)}</span>
        <div style={{ position: 'absolute', left: plot.x0, width: plot.len, top: y - 2, height: 4, borderRadius: 4, background: 'rgba(160,195,235,.18)' }} />
        <div style={{ position: 'absolute', left: Math.min(xOf(was), xOf(v)) - d / 2, width: Math.abs(xOf(v) - xOf(was)) + d, top: y - d / 2, height: d, borderRadius: d, background: col, opacity: 0.35 }} />
        <div style={{ position: 'absolute', left: xOf(v) - d / 2, top: y - d / 2, width: d, height: d, borderRadius: d, background: `radial-gradient(circle at 34% 28%, #fff 0%, ${col} 42%)`, boxShadow: `0 0 ${18 + 50 * flash}px ${col}, 0 0 0 ${14 * flash}px rgba(16,185,129,.25)` }} />
        <span style={{ position: 'absolute', left: xOf(v) + d / 2 + 14, top: y - (tall ? 25 : 20), ...type(tall ? 48 : 38, ok ? '#5CE0B0' : C.amberLight, 700), background: '#12253E', borderRadius: 8, padding: '3px 8px', margin: '-3px -8px', zIndex: 2 }}>{say(s.lows[i])}</span></div>; })}
      <div style={{ position: 'absolute', left: xOf(line) - 2, top: plot.top - 6, height: plot.row * 3 - 12, width: 4, borderRadius: 4, background: '#fff', boxShadow: `0 0 ${12 + 26 * benchOn}px rgba(160,195,255,.9)` }} />
      <span style={{ position: 'absolute', left: tall ? undefined : xOf(line), right: tall ? 34 : undefined, top: tall ? 34 : 98, transform: tall ? undefined : 'translateX(-50%)', ...type(tall ? 34 : 27, '#fff', 600), whiteSpace: 'nowrap' }}>{say(`Benchmark ${level.toFixed(2)}`)}</span>
    </Panel>
    {f > CLICK + 9 && f < T.every + 14 && <Solid w={1} h={1} x={hand.x + (tall ? 0 : 6)} y={hand.y + (tall ? 0 : 8)} z={60}><Hand tall={tall} press={press} /></Solid>}
  </Stage></>;
};
