import type { ReactNode } from 'react';
import { C, FLAT, glass, go, IN, kiran, Mark, mix, say, Smear, snap, Solid, Stage, travel, type, useShot, type Camera } from '../kit';
import { LAST, position, roll, TURN } from '../scrub';
import { T } from '../timing';
import { OPEN } from './2-Shatter';

/** The board turns on its edge here, and the report's cover comes round from behind it. */
export const EDGE = T.docs[0] - 9;
const stops = kiran.stops, emis = stops.map((s) => Number(s.emi.replace(/,/g, '')));
/** Between the engine's own stops, for lengths and places only: a figure always shows the nearest stop. */
const glide = (p: number, of: (i: number) => number) => { const a = Math.floor(p), b = Math.min(LAST, a + 1); return mix(of(a), of(b), p - a); };
const emiAt = (f: number) => glide(position(f), (i) => emis[i]);
const crore = (lakhs: number) => (lakhs < 100 ? `₹${lakhs} L` : `₹${(lakhs / 100).toFixed(2)} Cr`);
const Arrow = ({ size, color }: { size: number; color: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M4 12h15M13.5 6l6 6-6 6" /></svg>;

/** A benchmark rail: filled to the figure, notched at the level the lender looks for. */
const Rail = ({ at, mark, h = 12 }: { at: number; mark?: number; h?: number }) => <div style={{ position: 'relative', height: h, borderRadius: h, background: 'rgba(143,166,196,.20)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,.4)' }}>
  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(1, at) * 100}%`, borderRadius: h, background: `linear-gradient(90deg, ${C.cobalt}, ${C.cobaltLight})`, boxShadow: '0 0 18px rgba(37,99,235,.55)' }} />
  {mark !== undefined && <div style={{ position: 'absolute', left: `${mark * 100}%`, top: -h * 0.7, bottom: -h * 0.7, width: 3, marginLeft: -1.5, borderRadius: 2, background: C.ok }} />}
</div>;

interface Box { x: number; y: number; w: number; h: number }
const boxes = (tall: boolean): Record<'head' | 'ratio' | 'stress' | 'bars' | 'slider', Box> => (tall
  ? { head: { x: 0, y: -662, w: 980, h: 124 }, ratio: { x: 0, y: -408, w: 980, h: 356 }, stress: { x: 0, y: -88, w: 980, h: 256 }, bars: { x: 0, y: 154, w: 980, h: 200 }, slider: { x: 0, y: 354, w: 980, h: 172 } }
  : { head: { x: 0, y: -440, w: 1700, h: 80 }, ratio: { x: -434, y: -190, w: 832, h: 388 }, stress: { x: 434, y: -190, w: 832, h: 388 }, bars: { x: 0, y: 141, w: 1700, h: 238 }, slider: { x: 0, y: 366, w: 1700, h: 176 } });

/** `soft` is how far out of focus it is: close on one instrument, the others lose their edges as a lens would have it */
const defocus = (soft: number) => (soft > 0.01 ? { filter: `blur(${(9 * soft).toFixed(2)}px)`, opacity: 1 - 0.66 * soft } : {});
const Panel = ({ box, lit, soft = 0, children, pad = '26px 34px' }: { box: Box; lit: number; soft?: number; children: ReactNode; pad?: string }) => <Solid {...box} style={{ ...glass(26), padding: pad, ...defocus(soft) }}>
  <div style={{ position: 'absolute', inset: 0, borderRadius: 26, boxShadow: `inset 0 0 0 2px rgba(110,155,255,${0.75 * lit}), 0 0 ${60 * lit}px rgba(37,99,235,${0.45 * lit})` }} />
  <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: 'linear-gradient(118deg, rgba(214,230,250,.10) 0%, rgba(214,230,250,0) 26%)' }} />
  {children}
</Solid>;
const Head = ({ text, at, size }: { text: string; at: number; size: number }) => { const { f } = useShot(), on = snap(f, at); return <div style={{ ...type(size, `rgba(${mix(143, 255, on)},${mix(166, 255, on)},${mix(196, 255, on)},1)`, 600), transform: `scale(${1 + Math.sin(Math.min(1, on) * Math.PI) * 0.05})`, transformOrigin: '0 50%' }}>{say(text)}</div>; };

export const Cockpit = () => {
  const { f, tall } = useShot();
  if (f < OPEN + 13 || f > EDGE) return null;
  const p = position(f), s = stops[Math.round(p)], turned = roll(f), b = boxes(tall), m = kiran.marks;
  const pulse = (at: number, len = 16) => (f < at ? 0 : Math.exp(-(f - at) / len)), all = pulse(T.rebuilt, 9);
  const litA = Math.max(pulse(T.ratio) * (f < T.stress ? 1 : 0.4), all), litB = Math.max(pulse(T.stress), all), litC = Math.max(pulse(T.all, 30), all);

  /* the camera: through the glass, close on the control, over each instrument as it is named, and back */
  const whole: Camera = { x: 0, y: tall ? 0 : -10, z: tall ? 0 : 20, rx: 3 }, drift = Math.sin((f - OPEN) / 34);
  const cam = travel(f, { x: 0, y: tall ? 40 : 60, z: -2600, rx: 24, rz: -4 }, [
    [OPEN + 10, tall ? { x: 0, y: 110, z: 40, rx: 15, ry: 6 } : { x: -46, y: 30, z: -50, rx: 20, ry: 6, rz: -1 }],
    [T.scale - 6, tall ? { x: 0, y: 90, z: 40, rx: 12, ry: -7 } : { x: 0, y: 24, z: -40, rx: 16, ry: -7, rz: 1 }],
    [T.scaleEnd - 2, tall ? { x: 0, y: 70, z: 40, rx: 5, ry: 7 } : { x: -424, y: -150, z: 480, rx: 7, ry: 9 }],
    [T.stress - 6, tall ? { x: 0, y: 90, z: 40, rx: 6, ry: -7 } : { x: 424, y: -150, z: 480, rx: 7, ry: -9 }],
    [T.all - 2, tall ? { x: 0, y: 40, z: 50, rx: 14, ry: 5 } : { x: 0, y: 24, z: -30, rx: 16, ry: 4 }],
    [T.allEnd - 1, whole],
  ]);
  const close = Math.max(0, Math.min(1, ((cam.z ?? 0) - 60) / 200)), over = go(f, T.stress - 8, T.stress + 2, 0, 1);
  const enter = go(f, OPEN + 13, OPEN + 19, 0, 1, FLAT), edge = go(f, T.rebuiltEnd - 4, EDGE, 0, 1, IN), smear = go(f, OPEN + 8, OPEN + 22, 9, 0) + edge * 7;

  const months = kiran.instalments, stub = glide(p, (i) => stops[i].months), axis = Array.from({ length: 14 }, (_, i) => emiAt(f - i)).reduce((a, x) => a + x, 0) / 14, tallness = 1 + 0.17 * Math.tanh((emiAt(f) / axis - 1) * 2.4);
  const barsH = b.bars.h - (tall ? 96 : 104), slot = (b.bars.w - 68) / (months + 12), wave = go(f, T.all, T.allEnd - 14, -8, months + 14, FLAT);
  const big = tall ? 150 : 176;
  const ratios: [string, string, number, number | undefined][] = [
    ['Average DSCR', s.avg, glide(p, (i) => +stops[i].avg) / 5, m.avg / 5], ['Current ratio', s.cr, glide(p, (i) => +stops[i].cr) / 2.5, m.cr / 2.5],
    ['TOL/TNW', s.tol, glide(p, (i) => +stops[i].tol) / 6, m.tol / 6], ['Project IRR', s.irr, glide(p, (i) => parseFloat(stops[i].irr)) / 60, undefined],
  ];
  const trackW = b.slider.w - (tall ? 150 : 190), u = mix(Math.min(1.02, p / TURN), Math.max(0, (p - TURN) / (LAST - TURN)), turned), hold = f > T.shift - 4 && f < T.rebuilt + 24, grip = snap(f, T.shift - 3) - snap(f, T.rebuilt + 22);
  const speed = Math.abs(position(f) - position(f - 1)) * (p < TURN ? 5 : 1);
  return <Smear x={edge * 9} y={smear}><div style={{ position: 'absolute', inset: 0, opacity: enter }}><Stage cam={{ ...cam, ry: (cam.ry ?? 0) + drift * 1.6 - edge * 90, z: (cam.z ?? 0) - edge * 120 }}>
    {/* whose figures these are, and at which size */}
    <Solid {...b.head} style={{ display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: tall ? 'flex-start' : 'center', justifyContent: 'space-between', ...defocus(close) }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}><Mark size={tall ? 50 : 56} /><span style={type(tall ? 48 : 52, '#fff', 600)}>{say('Kiran Packaging')}</span></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 6, borderRadius: 60, background: 'rgba(9,20,34,.75)', boxShadow: 'inset 0 0 0 1.5px rgba(160,195,235,.22)', marginTop: tall ? 14 : 0 }}>
        {[['₹40 L MSME', 1 - Math.max(0, Math.min(1, (p - TURN) / 4))], ['₹2.85 Cr expansion', Math.max(0, Math.min(1, (p - TURN) / 4))]].map(([t, on], i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>{i === 1 && <Arrow size={26} color={C.mist} />}<div style={{ borderRadius: 40, padding: '9px 24px', background: `rgba(37,99,235,${on})`, ...type(29, `rgba(255,255,255,${0.62 + 0.38 * (on as number)})`, 600) }}>{say(t as string)}</div></div>)}
      </div>
    </Solid>

    <Panel box={b.ratio} lit={litA} soft={close * over}>
      <Head text="Every ratio" at={T.ratio} size={tall ? 42 : 44} />
      <div style={{ position: 'absolute', left: 34, top: tall ? 92 : 98, width: tall ? 390 : 356 }}>
        <div style={type(29, C.pale, 500)}>{say('Minimum DSCR')}</div>
        <div style={{ ...type(big, '#fff', 700), marginTop: 6, lineHeight: 1 }}>{say(s.low)}</div>
        <div style={{ marginTop: 14 }}><Rail at={glide(p, (i) => +stops[i].low) / 4} mark={m.low / 4} h={14} /></div>
      </div>
      <div style={{ position: 'absolute', right: 34, top: tall ? 40 : 46, width: tall ? 450 : 366, display: 'grid', gap: tall ? 20 : 25 }}>
        {ratios.map(([label, value, at, mark]) => <div key={label}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}><span style={type(27, C.pale, 500)}>{say(label)}</span><span style={type(34, '#fff', 600)}>{say(value)}</span></div><Rail at={at} mark={mark} h={9} /></div>)}
      </div>
    </Panel>

    <Panel box={b.stress} lit={litB} soft={close * (1 - over)}>
      <Head text="Every stress case" at={T.stress} size={tall ? 42 : 44} />
      {(() => { const left = tall ? 210 : 190, right = 118, W = b.stress.w - 68 - left - right, top = tall ? 86 : 118, gap = tall ? 52 : 80, X = (v: number) => (v / 4) * W; return <div style={{ position: 'absolute', left: 34, top, right: 34 }}>
        <div style={{ position: 'absolute', left: left + X(m.low) - 1.5, top: tall ? -4 : -14, height: gap * 3 + (tall ? -6 : 0), width: 3, background: C.ok, borderRadius: 2, boxShadow: '0 0 16px rgba(16,185,129,.6)' }} />
        <div style={{ position: 'absolute', left: left + X(m.low) + 14, top: tall ? -66 : 208, ...type(27, C.ok, 600) }}>{say('1.25×')}</div>
        {['Base', 'Adverse', 'Severe'].map((n, i) => { const v = glide(p, (k) => +stops[k].lows[i]), show = s.lows[i]; return <div key={n} style={{ position: 'absolute', left: 0, right: 0, top: i * gap, height: 40, display: 'flex', alignItems: 'center' }}>
          <span style={type(32, C.pale, 500)}>{say(n)}</span>
          <div style={{ position: 'absolute', left, width: W, height: 4, borderRadius: 4, background: 'rgba(143,166,196,.24)' }} />
          <div style={{ position: 'absolute', left: left + X(v) - 90, width: 90, height: 8, borderRadius: 8, background: `linear-gradient(90deg, rgba(110,155,255,0), rgba(110,155,255,${Math.min(0.8, speed * 0.9)}))` }} />
          <div style={{ position: 'absolute', left: left + X(v) - 16, width: 32, height: 32, borderRadius: 32, background: 'radial-gradient(circle at 34% 28%, #fff 0%, #A9C3FF 30%, #2563EB 78%)', boxShadow: '0 0 26px rgba(37,99,235,.85), 0 4px 10px rgba(0,0,0,.4)' }} />
          <span style={{ position: 'absolute', right: 0, ...type(40, '#fff', 600) }}>{say(show)}</span>
        </div>; })}
      </div>; })()}
    </Panel>

    <Panel box={b.bars} lit={litC} soft={close} pad="20px 34px">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><Head text={`All ${months} instalments`} at={T.all} size={tall ? 38 : 40} /><div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}><span style={type(29, C.pale, 500)}>EMI</span><span style={type(tall ? 44 : 48, '#fff', 700)}>{say(`₹${s.emi}`)}</span></div></div>
      <div style={{ position: 'absolute', left: 34, bottom: 20, height: barsH, right: 34 }}>
        {Array.from({ length: 12 }, (_, i) => { const on = Math.min(1, Math.max(0, stub - i)); return on > 0 && <div key={`s${i}`} style={{ position: 'absolute', left: i * slot, bottom: 0, width: slot * 0.62, height: barsH * 0.86 * tallness * kiran.share[0] * on, borderRadius: 2, background: C.cobaltLight, opacity: 0.55 }} />; })}
        {kiran.share.map((share, i) => { const h = barsH * 0.86 * tallness * (1 + 0.16 * Math.exp(-(((i - wave) / 5) ** 2))), near = Math.exp(-(((i - wave) / 6) ** 2)); return <div key={i} style={{ position: 'absolute', left: (i + stub) * slot, bottom: 0, width: slot * 0.62, height: h, borderRadius: 2, overflow: 'hidden', background: C.cobalt, filter: near > 0.05 ? `brightness(${1 + near * 0.8})` : undefined }}><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${share * 100}%`, background: '#9DBBFF' }} /></div>; })}
      </div>
    </Panel>

    {/* the one control */}
    <Panel box={b.slider} lit={Math.max(pulse(T.shift, 10), pulse(T.scale, 10)) * 0.6 + all}>
      <div style={{ position: 'relative', height: 60, overflow: 'hidden' }}>{[['Moratorium', `${Math.min(12, s.months)} months`], ['Term loan', crore(s.lakhs)]].map(([k, v], i) => <div key={k} style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', transform: `translateY(${(i - turned) * 100}%)` }}><span style={type(tall ? 42 : 44, C.pale, 600)}>{say(k)}</span><span style={type(tall ? 54 : 58, '#fff', 700)}>{say(v)}</span></div>)}</div>
      <div style={{ position: 'absolute', left: (b.slider.w - trackW) / 2, bottom: tall ? 38 : 42, width: trackW, height: 20 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 20, background: 'rgba(143,166,196,.20)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.5)' }} />
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: u * trackW, borderRadius: 20, background: `linear-gradient(90deg, ${C.cobalt}, ${C.cobaltLight})`, boxShadow: `0 0 ${24 + speed * 24}px rgba(37,99,235,.7)` }} />
        {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: 'absolute', left: `${i * 12.5}%`, top: 28, width: 2, height: 8, background: C.mist, opacity: 0.5 }} />)}
        <div style={{ position: 'absolute', left: u * trackW - 58, top: 10 - 31, width: 116, height: 62, borderRadius: 40, background: 'linear-gradient(180deg, #41597A 0%, #1B2D47 42%, #0B1727 100%)', boxShadow: `inset 0 2px 0 rgba(255,255,255,.45), inset 0 -2px 6px rgba(0,0,0,.5), 0 0 0 1.5px rgba(160,195,235,.35), 0 ${10 - 4 * grip}px ${24 - 8 * grip}px rgba(0,0,0,.55), 0 0 ${46 * grip}px rgba(80,130,255,.65)`, transform: `scale(${1 - 0.05 * grip})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          {[0, 1, 2].map((i) => <span key={i} style={{ width: 4, height: 24, borderRadius: 4, background: 'rgba(214,230,250,.75)' }} />)}
          <div style={{ position: 'absolute', left: 14, right: 14, top: 5, height: 14, borderRadius: 14, background: 'linear-gradient(180deg, rgba(255,255,255,.38), rgba(255,255,255,0))' }} />
        </div>
        {f > OPEN + 14 && (() => { const go1 = snap(f, T.shift - 14), away = go(f, T.rebuilt + 22, T.rebuilt + 34, 0, 1), dx = (1 - go1) * 420 + away * 300, dy = (1 - go1) * 190 + away * 170; return tall
          ? <div style={{ position: 'absolute', left: u * trackW - 52 + dx, top: 10 - 46 + dy, width: 104, height: 104, borderRadius: 104, background: 'radial-gradient(circle, rgba(255,255,255,.42), rgba(255,255,255,.16) 62%)', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.75)', transform: `scale(${1.25 - 0.25 * grip})`, opacity: hold ? 1 : go1 * (1 - away) }} />
          : <svg width={66} height={66} viewBox="0 0 24 24" style={{ position: 'absolute', left: u * trackW + 6 + dx, top: 16 + dy, transform: `scale(${1.12 - 0.12 * grip})`, transformOrigin: '20% 10%', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.55))' }}><path d="M4 2.2l14.5 11.6-6.4.7 3.7 6.9-2.9 1.5-3.6-7L4.6 20.300z" fill="#fff" stroke="#091422" strokeWidth={1.3} strokeLinejoin="round" /></svg>; })()}
      </div>
    </Panel>
  </Stage></div></Smear>;
};
