import type { CSSProperties, ReactNode } from 'react';
import { C, Day, go, IN, kiran, lift, mix, Night, OUT, Rise, say, Sheen, Smear, Solid, Stage, swing, Tick, type, useShot } from '../kit';
import { LAST, position, roll, TURN } from '../scrub';

const stops = kiran.stops, sum = (lakhs: number) => (lakhs < 100 ? `₹${lakhs} L` : `₹${(lakhs / 100).toFixed(2)} Cr`);
/** The stop the figures stand on, the two it lies between, and how far along. */
const reading = (f: number) => { const p = position(f), i = Math.min(LAST - 1, Math.floor(p)); return { p, now: stops[Math.round(p)], a: stops[i], b: stops[i + 1], t: p - i }; };
const panel: CSSProperties = { background: 'linear-gradient(160deg, #FFFFFF 0%, #FFFFFF 62%, #F6F8FA 100%)', borderRadius: 18, boxShadow: `inset 0 0 0 1px rgba(30,58,95,.10), inset 0 1px 0 #fff, ${lift(0.75)}` };

/* one scale of the control: its reading on the left (or above), its track, its knob */
const Face = ({ w, h, label, note, value, unit, at, ticks, tall }: { w: number; h: number; label: string; note: string; value: string; unit?: string; at: number; ticks: { at: number; text?: string }[]; tall: boolean }) => {
  const x0 = tall ? 76 : 560, x1 = w - 76, y = tall ? h - 96 : h / 2 - 6, x = mix(x0, x1, at);
  return <div style={{ position: 'absolute', inset: 0, ...panel }}>
    <div style={{ position: 'absolute', left: tall ? 44 : 52, right: 44, top: tall ? 26 : 34, display: tall ? 'flex' : 'block', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <div style={type(tall ? 40 : 36, C.muted, 600)}>{say(label)}{tall && note && <span style={{ ...type(27, C.muted, 500), display: 'block', marginTop: 8 }}>{say(note)}</span>}</div>
      <div style={{ ...type(tall ? 92 : 96, C.navy), marginTop: tall ? -8 : 4 }}>{say(value)}{unit && <span style={{ ...type(42, C.navy, 600), marginLeft: 14 }}>{say(unit)}</span>}</div>
      {!tall && note && <div style={{ ...type(25, C.muted, 500), marginTop: 0 }}>{say(note)}</div>}
    </div>
    <div style={{ position: 'absolute', left: x0 - 14, width: x1 - x0 + 28, top: y - 9, height: 18, borderRadius: 9, background: '#DCE3EA', boxShadow: 'inset 0 2px 4px rgba(20,40,68,.22)' }} />
    <div style={{ position: 'absolute', left: x0 - 14, width: x - x0 + 14, top: y - 9, height: 18, borderRadius: 9, background: `linear-gradient(90deg, ${C.steel}, ${C.navy})` }} />
    {ticks.map((k, i) => { const tx = mix(x0, x1, k.at), near = Math.max(0, 1 - Math.abs(tx - x) / 60); return <div key={i}>
      <div style={{ position: 'absolute', left: tx - 1.5, top: y + 26, width: 3, height: (k.text ? 22 : 13) + near * 8, background: near > 0.05 || k.text ? C.navy : '#AAB7C4', opacity: k.text ? 1 : 0.55 + near * 0.45 }} />
      {k.text && <div style={{ position: 'absolute', left: tx - 100, width: 200, top: y + 54, textAlign: 'center', ...type(29, C.ink, 600) }}>{say(k.text)}</div>}</div>; })}
    <div style={{ position: 'absolute', left: x - 35, top: y - 46, width: 70, height: 92, borderRadius: 16, background: 'linear-gradient(180deg, #2B5080 0%, #1E3A5F 48%, #17304F 100%)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.35), 0 3px 4px rgba(20,40,68,.35), 0 18px 26px -8px rgba(20,40,68,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 4, height: 38, borderRadius: 2, background: 'rgba(255,255,255,.62)' }} />)}</div>
  </div>;
};
const MONTHS = Array.from({ length: 9 }, (_, i) => ({ at: i / 8, text: [4, 8, 12].includes(i + 4) ? `${i + 4}` : undefined }));
const LOANS = Array.from({ length: 50 }, (_, i) => ({ at: i / 49, text: ({ 0: '₹40 L', 12: '₹1 Cr', 32: '₹2 Cr', 49: '₹2.85 Cr' } as Record<number, string>)[i] })).filter((k, i) => k.text || i % 2 === 0);

const Gauge = ({ label, value, at, mark, says, ok, tall }: { tall: boolean; label: string; value: string; at: number; mark: number; says: string; ok: boolean }) => <>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={type(31, C.muted, 600)}>{say(label)}</div>{ok && <Tick size={34} />}</div>
  <div style={{ ...type(tall ? 74 : 86, C.navy), marginTop: tall ? 0 : 6 }}>{say(value)}</div>
  <div style={{ position: 'absolute', left: 30, right: 30, bottom: 48, height: 12, borderRadius: 6, background: '#DCE3EA' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${at * 100}%`, borderRadius: 6, background: `linear-gradient(90deg, ${C.steel}, ${C.navy})` }} />
    <div style={{ position: 'absolute', left: `${mark * 100}%`, top: -8, width: 4, height: 28, background: C.ok, boxShadow: '0 0 0 3px #fff' }} />
    <div style={{ position: 'absolute', left: `${mark * 100}%`, top: 22, transform: `translateX(${mark > 0.7 ? '-88%' : mark < 0.3 ? '-12%' : '-50%'})`, ...type(25, C.ok, 600) }}>{say(says)}</div>
  </div>
</>;

export const Cockpit = () => {
  const { f, w, h, tall } = useShot(), { now, a, b, t } = reading(f), turn = roll(f), p = position(f);
  const settle = swing(f, 2), out = go(f, 239, 255, 0, 1, IN), wipe = go(f, 0, 12, 0, 1, OUT);
  const val = (k: 'low' | 'cr' | 'tol' | 'irr') => mix(parseFloat(a[k]), parseFloat(b[k]), t), m = kiran.marks;
  const gauges = [
    { label: 'Minimum DSCR', value: now.low, at: val('low') / 5, mark: m.low / 5, says: `at least ${m.low.toFixed(2)}`, ok: +now.low >= m.low },
    { label: 'Current Ratio', value: now.cr, at: val('cr') / 2.5, mark: m.cr / 2.5, says: `at least ${m.cr.toFixed(2)}`, ok: +now.cr >= m.cr },
    { label: 'TOL/TNW', value: now.tol, at: val('tol') / 6, mark: m.tol / 6, says: `at most ${m.tol.toFixed(2)}`, ok: +now.tol <= m.tol },
    { label: 'Project IRR', value: now.irr, at: val('irr') / 60, mark: parseFloat(kiran.rate) / 60, says: `loan at ${parseFloat(kiran.rate)}%`, ok: parseFloat(now.irr) > parseFloat(kiran.rate) },
  ];
  /* what stands where, in the world's own pixels from the middle of the frame */
  const SW = tall ? 960 : 1660, SH = tall ? 262 : 226, sy = tall ? -574 : -196, KW = tall ? 468 : 397, KH = tall ? 210 : 232, BW = tall ? 960 : 818, DH = tall ? 306 : 322, BH = tall ? 280 : 322;
  const rise = (i: number) => (1 - swing(f, 3 + i * 3)) * 420;

  /* the three cases: each full year of sales a small dot, the lowest a large one with its figure */
  const AX = 5.5, x0 = tall ? 190 : 176, x1 = BW - (tall ? 188 : 160), X = (v: number) => mix(x0, x1, Math.min(v, AX) / AX), rows = ['Base', 'Adverse', 'Severe'], rowY = (i: number) => (tall ? 104 : 112) + i * (tall ? 68 : 66);
  /* the loan year by year: heights share one scale, which grows more slowly than the loan so both ends stay in the frame */
  const years = Array.from({ length: 9 }, (_, i) => { const A = a.years[i], B = b.years[i]; return { i: mix(A?.i ?? 0, B?.i ?? 0, t), p: mix(A?.p ?? 0, B?.p ?? 0, t) }; }), lakhs = mix(a.lakhs, b.lakhs, t), full = Math.max(...years.map((y) => y.i + y.p)), top = (tall ? 142 : 172) * mix(0.62, 1, Math.min(1, (lakhs - 40) / 245));
  const parts: ReactNode = <>
    <div style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `translate3d(0, ${sy + rise(0)}px, ${30 - SH / 2}px) rotateX(${-turn * 90}deg)` }}>
      {turn < 1 && <Solid w={SW} h={SH} z={SH / 2}><Face w={SW} h={SH} tall={tall} label="Moratorium" note="" value={`${now.months}`} unit="months" at={Math.min(p, TURN) / TURN} ticks={MONTHS} /></Solid>}
      {turn > 0 && <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `rotateX(90deg) translateZ(${SH / 2}px)` }}><Solid w={SW} h={SH}><Face w={SW} h={SH} tall={tall} label="Loan" note="Project cost and sales rise too" value={sum(now.lakhs)} at={Math.max(0, p - TURN) / (LAST - TURN)} ticks={LOANS} /></Solid></div>}
    </div>
    {gauges.map((g, i) => <Solid key={g.label} w={KW} h={KH} x={tall ? (i % 2 ? 1 : -1) * (KW / 2 + 12) : (i - 1.5) * (KW + 24)} y={(tall ? -308 + Math.floor(i / 2) * (KH + 22) : 56) + rise(1 + i * 0.6)} z={8 + (tall ? 0 : i * 6)} style={{ ...panel, padding: '22px 30px', boxSizing: 'border-box' }}><Gauge {...g} tall={tall} /></Solid>)}
    <Solid w={BW} h={DH} x={tall ? 0 : -(BW + 24) / 2} y={(tall ? 186 : 356) + rise(4)} z={0} style={panel}>
      <div style={{ position: 'absolute', left: 30, top: 22, ...type(32, C.navy, 600) }}>{say('DSCR in three cases')}</div><div style={{ position: 'absolute', right: 30, top: 26, ...type(26, C.muted, 500) }}>{say('lowest full year')}</div>
      <div style={{ position: 'absolute', left: X(m.low) - 2, top: 74, width: 4, height: DH - 118, background: C.ok }} /><div style={{ position: 'absolute', left: X(m.low) - 60, width: 120, textAlign: 'center', top: DH - 40, ...type(26, C.ok, 700) }}>{say('1.25×')}</div>
      {rows.map((name, r) => { const lo = mix(+a.lows[r], +b.lows[r], t), from = r === 2 ? 1 : 0; return <div key={name}>
        <div style={{ position: 'absolute', left: 30, top: rowY(r) - 19, ...type(33, C.ink, 600) }}>{say(name)}</div>
        <div style={{ position: 'absolute', left: x0, width: x1 - x0, top: rowY(r) - 1, height: 2, background: C.line }} />
        {Array.from({ length: 8 }, (_, i) => { const A = a.cases[r][i], B = b.cases[r][i]; if (i < from || (A === undefined && B === undefined)) return null; const v = mix(A ?? B, B ?? A, t), on = mix(A === undefined ? 0 : 1, B === undefined ? 0 : 1, t); return <div key={i} style={{ position: 'absolute', left: X(v) - 9, top: rowY(r) - 9, width: 18, height: 18, borderRadius: 9, background: C.steel, opacity: 0.6 * on }} />; })}
        <div style={{ position: 'absolute', left: X(lo) - 17, top: rowY(r) - 17, width: 34, height: 34, borderRadius: 17, background: C.navy, boxShadow: '0 0 0 4px #fff, 0 8px 14px rgba(20,40,68,.4)' }} />
        <div style={{ position: 'absolute', right: tall ? 60 : 30, top: rowY(r) - 27, ...type(48, C.navy) }}>{say(now.lows[r])}</div>
      </div>; })}
    </Solid>
    <Solid w={BW} h={BH} x={tall ? 0 : (BW + 24) / 2} y={(tall ? 502 : 356) + rise(5)} z={14} style={panel}>
      <div style={{ position: 'absolute', left: 30, top: 22, ...type(32, C.navy, 600) }}>{say('Repayment by year')}</div>
      <div style={{ position: 'absolute', right: tall ? 60 : 30, top: 25, display: 'flex', gap: 24, ...type(27, C.ink, 600) }}>{([['Interest', '#9DBBDD'], ['Principal', C.navy]] as const).map(([n, c]) => <span key={n} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><i style={{ width: 20, height: 20, borderRadius: 4, background: c }} />{say(n)}</span>)}</div>
      {years.map((y, i) => { const bw = (BW - (tall ? 120 : 60)) / 9, H = (v: number) => (v / full) * top; return <div key={i} style={{ position: 'absolute', left: 30 + i * bw, bottom: 0, width: bw - 14 }}>
        <div style={{ position: 'absolute', bottom: 48, left: 0, right: 0, height: Math.max(0, H(y.p)), background: `linear-gradient(90deg, #26476F, ${C.navy})`, borderRadius: y.i > 0 ? 0 : '6px 6px 0 0' }} /><div style={{ position: 'absolute', bottom: 48 + H(y.p) + (y.p > 0 ? 2 : 0), left: 0, right: 0, height: Math.max(0, H(y.i)), background: '#9DBBDD', borderRadius: '6px 6px 0 0' }} />
        <div style={{ position: 'absolute', bottom: 12, left: -10, right: -10, textAlign: 'center', ...type(25, C.muted, 600), opacity: y.i + y.p > 0 ? 1 : 0 }}>{say(`${26 + i}-${27 + i}`)}</div></div>; })}
      <div style={{ position: 'absolute', left: 30, right: tall ? 74 : 30, bottom: 45, height: 3, background: C.navy }} />
    </Solid>
  </>;
  return <Day>
    <Smear y={out * 60}><div style={{ position: 'absolute', inset: 0, transform: `translateY(${-out * h * 1.05}px)` }}>
      <Stage cam={tall ? { rx: mix(30, 6.5, settle) - f * 0.008, ry: mix(-24, -7, settle) + f * 0.05, rz: mix(6, 0.6, settle), y: 44, z: mix(-700, -80, settle) + f * 0.1 } : { rx: mix(44, 13, settle) - f * 0.016, ry: mix(-26, -9, settle) + f * 0.066, rz: mix(8, 1.2, settle) - f * 0.008, y: 34, z: mix(-900, -120, settle) + f * 0.2 }}>{parts}</Stage>
      {[['Change the moratorium.', 6, 88], ['Raise the loan.', 92, 174], ['Every ratio follows.', 178, 1e9]].map(([text, at, off]) => <div key={text} style={{ position: 'absolute', left: tall ? 70 : 132, top: tall ? 131 : 58 }}><Rise text={text as string} at={at as number} out={off as number} size={tall ? 86 : 104} color={C.navy} /></div>)}
    </div></Smear>
    {wipe < 1 && <div style={{ position: 'absolute', inset: 0, clipPath: (() => { const e = mix(w * 1.65, -w * 0.05, wipe), lean = tall ? 900 : 620; return `polygon(-200% 0, ${e}px 0, ${e - lean}px 100%, -200% 100%)`; })() }}><Night x={-52 - f} y={-31} glow="40% 45%" /></div>}
    <Sheen t={go(f, 178, 214, 0, 1)} strength={0.16} />
  </Day>;
};
