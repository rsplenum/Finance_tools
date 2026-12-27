import type { ReactNode } from 'react';
import { C, glass, go, IN, kiran, mix, num, rand, say, Smear, snap, Solid, Stage, swing, Tick, type, useShot } from '../kit';
import { T } from '../timing';
import { GONE, Ring, totalSize } from './5-Papers';

const cell = kiran.sheet as Record<string, { v: string | number; f?: string }>;
const LINES = [17, 18, 19, 20, 21, 22].map((r) => ({ r, name: r === 22 ? 'Total' : String(cell[`A${r}`].v), v: num(Number(cell[`B${r}`].v)) }));
const CHECK = cell[kiran.check].f!;
/** Each cost line's tick, the counter's stop, the fold into the bar, and the zero. */
export const ticks = LINES.slice(0, 5).map((_, i) => T.formulas - 4 + i * 6);
export const LOCK = T.live, FOLD = T.variance - 10, ZERO = T.zero, CLOSED = T.pdf - 4;
/** The card the zero stands on: the next act's cover. */
export const cardSize = (tall: boolean) => (tall ? { w: 860, h: 440 } : { w: 560, h: 740 });
const spots = (tall: boolean) => (tall ? { zero: -22, variance: 128, bar: -158, size: 230 } : { zero: -14, variance: 196, bar: -292, size: 310 });
export const At = ({ x = 0, y = 0, scale = 1, children }: { x?: number; y?: number; scale?: number; children: ReactNode }) => <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`, whiteSpace: 'nowrap' }}>{children}</div>;
const zeroFace = { ...glass(34), boxShadow: `inset 0 1px 0 rgba(214,230,250,.35), inset 0 0 0 2px rgba(16,185,129,.55), 0 50px 100px -30px rgba(0,0,0,.7), 0 0 110px rgba(16,185,129,.28)` };
/** The zero's card at rest. */
export const ZeroCard = () => { const { tall } = useShot(), s = spots(tall); return <div style={{ position: 'absolute', inset: 0, ...zeroFace }}>
  <At y={s.bar}><span style={type(tall ? 34 : 29, C.mist, 500)}>{say(CHECK)}</span></At><At y={s.zero}><span style={type(s.size, '#fff', 700)}>{say('₹0')}</span></At><At y={s.variance}><Verdict on={1} /></At></div>; };
const Verdict = ({ on, size = 56 }: { on: number; size?: number }) => <span style={{ display: 'flex', alignItems: 'center', gap: size * 0.28 * on }}><span style={{ ...type(size, C.pale, 600), letterSpacing: '-0.028em' }}>{say('Variance')}</span><span style={{ width: size * 0.93 * on, height: size * 0.93, overflow: 'hidden', display: 'inline-block' }}><Tick size={size * 0.93} width={3.2} /></span></span>;

export const Formulas = () => {
  const { f, tall, w: W, h: H } = useShot();
  if (f <= GONE || f > CLOSED) return null;
  const P = tall ? { w: 940, h: 760, x: 0, y: 130, row: 100, bar: 120 } : { w: 1010, h: 680, x: 285, y: 0, row: 88, bar: 112 };
  const card = cardSize(tall), s = spots(tall), fall = snap(f, GONE), open = snap(f, GONE + 3), fold = snap(f, FOLD), hit = snap(f, ZERO - 1);
  const slim = { w: tall ? 940 : 1180, h: 132, y: tall ? -190 : -150 };
  const pw = mix(mix(mix(P.w * 0.9, P.w, open), slim.w, fold), card.w, hit), ph = mix(mix(mix(P.row * 1.2, P.h, open), slim.h, fold), card.h, hit), px = mix(P.x, 0, Math.max(fold, 0)), py = mix(mix(P.y, slim.y, fold), 0, hit);
  const count = Math.round(kiran.formulas * go(f, T.formulas - 6, LOCK, 0, 1)), stop = f >= LOCK ? Math.exp(-(f - LOCK) / 4) : 0, off = go(f, FOLD - 3, FOLD + 8, 0, 1, IN);
  const jolt = f >= ZERO ? Math.exp(-(f - ZERO) / 4.5) * Math.cos((f - ZERO) * 1.1) : 0, tilt = (1 - swing(f, FOLD - 2)) * (tall ? 0 : 1);
  const drift = (f - GONE) * 0.12 * (1 - fold), rowTop = P.bar + (P.h - P.bar - 6 * P.row) / 2, total = totalSize(tall);
  /* the merged total falls out of the last act and becomes the sheet's own total */
  const land = { x: P.x + P.w / 2 - 110, y: P.y - P.h / 2 + rowTop + 5.5 * P.row }, tSize = 46, k = Math.min(1, fall);
  return <>
    {/* the workbook's own formulas, drifting behind in depth */}
    <Stage cam={{ z: (f - GONE) * 1.6, ry: -6 + (f - GONE) * 0.05 }}>
      {(kiran.book as string[]).slice(1, 34).map((t, i) => { const z = -900 + rand(i, 2) * 700, side = i % 2 ? 1 : -1, x = side * (tall ? 150 + rand(i, 1) * 700 : 350 + rand(i, 1) * 1100), near = tall ? { y: -560, h: 330 } : { y: 0, h: side < 0 ? 330 : 0 }, y0 = (rand(i, 3) - 0.5) * (tall ? 2600 : 1500), y = (Math.abs(y0 - near.y) < near.h ? near.y + near.h * (y0 < near.y ? -1.25 : 1.25) : y0) - (f - GONE) * 0.6; return <Solid key={i} w={10} h={40} x={x} y={y} z={z} style={{ display: 'flex', justifyContent: 'center', overflow: 'visible', opacity: go(f, GONE + i * 0.4, GONE + 14 + i * 0.4, 0, 0.34) * (1 - fold), filter: `blur(${1.5 + (z < -500 ? 2 : 0)}px)` }}><span style={type(34, '#7FA6DA', 500)}>{say(t)}</span></Solid>; })}
    </Stage>
    <div style={{ position: 'absolute', left: W / 2, top: H / 2, width: 1500, height: 1500, transform: 'translate(-50%, -50%)', background: 'radial-gradient(closest-side, rgba(16,185,129,.30), rgba(16,185,129,0))', opacity: hit }} />
    <Ring at={ZERO} color="16,185,129" size={tall ? 1700 : 2000} /><Ring at={ZERO + 5} color="16,185,129" size={tall ? 1200 : 1400} />
    {/* the counter */}
    {off < 1 && <Smear y={off * 14}><div style={{ position: 'absolute', left: tall ? W / 2 : 120, top: tall ? 250 : H / 2, transform: tall ? `translate(-50%, ${-off * 900}px)` : `translate(0, -56%) translate(${-off * 900}px, 0)`, textAlign: tall ? 'center' : 'left', opacity: f > GONE + 5 && count > 0 ? 1 : 0 }}>
      <div style={{ ...type(tall ? 250 : 250, '#fff', 700), transform: `scale(${1 + stop * 0.07})`, transformOrigin: tall ? '50% 100%' : '0 60%', textShadow: `0 0 ${70 * stop}px rgba(80,130,255,.9)` }}>{count}</div>
      <div style={{ ...type(tall ? 74 : 66, C.pale, 600), overflow: 'hidden', paddingBottom: 14 }}><div style={{ transform: `translateY(${(1 - snap(f, LOCK - 3)) * 120}%)` }}>{say('live formulas')}</div></div>
    </div></Smear>}
    {/* the sheet, that folds into its own formula, that opens into the zero's card */}
    <Stage cam={{ ry: tilt * (-9 + drift * 0.6), rx: tilt * 3, z: tilt * 40 + jolt * 60, x: 0 }}>
      <Solid w={pw} h={ph} x={px} y={py} style={{ ...(hit > 0.5 ? zeroFace : glass(mix(26, 34, fold))), overflow: 'hidden', opacity: open > 0.02 ? 1 : 0 }}>
        {hit < 0.6 && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: mix(P.bar, slim.h, fold), display: 'flex', alignItems: 'center', padding: '0 34px', gap: 24, borderBottom: fold > 0.9 ? 'none' : '1px solid rgba(160,195,235,.18)', visibility: hit > 0.02 ? 'hidden' : 'visible' }}>
          <span style={{ ...type(tall ? 36 : 34, C.ok, 600), fontStyle: 'italic' }}>fx</span><span style={{ width: 2, height: 44, background: 'rgba(160,195,235,.25)' }} /><span style={type(mix(46, tall ? 50 : 66, fold), '#fff', 600)}>{say(CHECK.slice(0, Math.round(go(f, GONE + 4, GONE + 26, 0, CHECK.length, (t) => t))))}</span>
        </div>}
        {fold < 0.98 && LINES.map((l, i) => { const at = i < 5 ? ticks[i] : GONE + 2, on = i < 5 ? snap(f, at - 3) : 1, up = go(f, FOLD - 1 + (5 - i) * 0.6, FOLD + 7 + (5 - i) * 0.6, 0, 1, IN), done = i < 5 ? snap(f, at) : snap(f, ticks[4] + 7), y = rowTop + i * P.row; return <div key={l.r} style={{ position: 'absolute', left: 0, width: P.w, top: y, height: P.row, display: 'flex', alignItems: 'center', padding: '0 110px 0 34px', boxSizing: 'border-box', background: i === 5 ? 'rgba(37,99,235,.24)' : done > 0 ? `rgba(16,185,129,${0.2 * Math.exp(-(f - at) / 6)})` : undefined, borderTop: i ? '1px solid rgba(160,195,235,.13)' : undefined, transform: `translate(${(1 - on) * 260}px, ${up * (P.bar / 2 - y - P.row / 2)}px) scaleY(${1 - up})`, opacity: on > 0.02 && up < 1 ? 1 : 0 }}>
          <span style={{ ...type(tall ? 38 : 35, i === 5 ? '#fff' : C.pale, i === 5 ? 700 : 500), flex: 1 }}>{say(l.name)}</span><span style={{ ...type(tSize - 4, '#fff', i === 5 ? 700 : 600), visibility: i === 5 && k < 0.985 ? 'hidden' : 'visible' }}>{i === 5 ? say(kiran.outlay) : l.v}</span>
          <span style={{ position: 'absolute', right: 34, transform: `scale(${done})` }}><Tick size={48} width={3.2} /></span></div>; })}
        {hit > 0.02 && <><At y={s.bar} scale={Math.min(1, mix(1.6, 1, hit))}><span style={type(tall ? 34 : 29, C.mist, 500)}>{say(CHECK)}</span></At><At y={s.zero} scale={mix(2.2, 1, hit) + jolt * 0.05}><span style={{ ...type(s.size, '#fff', 700), textShadow: `0 0 ${mix(130, 0, go(f, ZERO, CLOSED, 0, 1))}px rgba(16,185,129,.95)` }}>{say('₹0')}</span></At></>}
      </Solid>
      {/* the word stands large, then takes its place under the zero */}
      {f > T.variance - 4 && <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: `translateZ(${hit > 0.02 ? 2 : -4}px)` }}><At y={mix(mix(slim.y, tall ? 30 : 70, snap(f, T.variance - 4)), s.variance, hit)}><Verdict size={mix(190, 56, hit)} on={hit > 0.02 ? Math.min(1, hit) : 0} /></At></div>}
    </Stage>
    {k < 0.985 && <div style={{ position: 'absolute', left: W / 2, top: H / 2, transform: `translate(-50%, -50%) translate(${mix(0, land.x - 95, k)}px, ${mix(0, land.y, k)}px)`, ...type(mix(total, tSize, k), '#fff', 700), textShadow: `0 0 ${60 * (1 - k)}px rgba(80,130,255,.7)` }}>{say(kiran.outlay)}</div>}
  </>;
};
