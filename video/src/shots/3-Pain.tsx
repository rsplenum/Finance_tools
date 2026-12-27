import { BOTH, C, go, IN, kiran, lift, mix, Night, num, OUT, Rise, say, Smear, snap, Solid, Stage, swing, useShot } from '../kit';

/* An old linked workbook: the same worked case, laid out by hand, one input feeding every row below it. */
const YEARS = ['B', 'C', 'D', 'E'] as const, cell = (ref: string) => { const v = (kiran.sheet as Record<string, { v: string | number }>)[ref].v; return typeof v === 'number' ? (v < 100 ? v.toFixed(2) : num(v)) : v; };
const ROWS: [string, number][] = [['Principal', 15], ['Interest on term loan', 16], ['Debt service', 17], ['Profit after tax', 8], ['Cash available', 13], ['DSCR', 18]];
const TABS = ['Cost', 'Term loan', 'P&L', 'Balance sheet', 'Cash flow', 'DSCR'];
const RH = 92, HEAD = 56;
const EDIT = 14, HIT = 20;

export const Pain = () => {
  const { f, w, h, tall } = useShot(), LW = tall ? 416 : 430, CW = tall ? 236 : 262, W = 74 + LW + CW * 4, into = go(f, 0, 9, 1, 0, OUT), typed = f >= EDIT, push = swing(f, HIT);
  const shake = f >= HIT && f < 48 ? Math.sin(f * 2.3) * 5 * (1 - (f - HIT) / 28) : 0;
  const hit = (r: number, c: number) => HIT + 1 + r * 3 + c * 1.5;
  const grid = { whiteSpace: 'nowrap' as const, borderRight: '1.5px solid #C9D2DB', borderBottom: '1.5px solid #C9D2DB', display: 'flex', alignItems: 'center', boxSizing: 'border-box' as const };
  /* the slash: a dark plane crossing from the lower right, its edge ahead of it */
  const cut = go(f, 43, 54, 0, 1, BOTH), edge = mix(w * 1.45, -w * 0.62, cut), lean = tall ? 900 : 620;
  return <div style={{ position: 'absolute', inset: 0, background: '#E6E9EC', overflow: 'hidden' }}>
    <Smear x={into * 60}><div style={{ position: 'absolute', inset: 0, transform: `translateX(${into * w}px)` }}>
      <Stage cam={tall ? { rx: mix(26, 20, push), ry: mix(-14, -5, push), rz: mix(7, 2.4, push), x: mix(-250, -262, push) + f * 0.3, y: mix(-110, 70, push) + shake, z: mix(300, 70, push) } : { rx: mix(36, 33, push), ry: mix(-14, -8, push), rz: mix(11, 7, push), x: mix(-330, -20, push) + f * 1.2, y: mix(-170, 26, push) + shake, z: mix(700, 330, push) }}>
        <Solid w={W} h={HEAD + RH * 8 + 76} style={{ background: '#fff', boxShadow: lift(1.2), color: '#26313D', fontSize: 38, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
          <div style={{ display: 'flex', height: HEAD, background: '#E9EDF0', color: '#6A7682', fontSize: 28 }}>{['', 'A', 'B', 'C', 'D', 'E'].map((t, i) => <div key={i} style={{ ...grid, width: i === 0 ? 74 : i === 1 ? LW : CW, justifyContent: 'center' }}>{t}</div>)}</div>
          {Array.from({ length: 8 }, (_, r) => <div key={r} style={{ display: 'flex', height: RH }}>
            <div style={{ ...grid, width: 74, justifyContent: 'center', background: '#E9EDF0', color: '#6A7682', fontSize: 28 }}>{r + 4}</div>
            {r === 0 ? <><div style={{ ...grid, width: LW, padding: '0 20px', fontWeight: 600 }}>Moratorium</div>
              <div style={{ ...grid, width: CW, position: 'relative', padding: '0 20px', justifyContent: 'flex-end', gap: 12, fontWeight: 700, background: typed ? '#FFF6D8' : '#fff' }}>
                <span style={{ fontSize: 52, color: '#1B2733' }}>{typed ? '6' : '4'}</span>{!typed && f % 10 < 6 && <span style={{ width: 3, height: 50, background: '#1B2733' }} />}<span style={{ fontSize: 30, fontWeight: 500, color: '#6A7682' }}>months</span>
                <div style={{ position: 'absolute', inset: -4, border: `6px solid ${C.navy}` }} /><div style={{ position: 'absolute', right: -11, bottom: -11, width: 16, height: 16, background: C.navy, border: '3px solid #fff' }} /></div>
              {[1, 2, 3].map((c) => <div key={c} style={{ ...grid, width: CW }} />)}</>
            : r === 1 ? <><div style={{ ...grid, width: LW, padding: '0 20px', background: '#DDE4EA', fontWeight: 600 }}>Rupees</div>{YEARS.map((c) => <div key={c} style={{ ...grid, width: CW, padding: '0 20px', justifyContent: 'flex-end', background: '#DDE4EA', fontWeight: 600 }}>{cell(`${c}6`)}</div>)}</>
            : <><div style={{ ...grid, width: LW, padding: '0 20px' }}>{say(ROWS[r - 2][0])}</div>{YEARS.map((c, i) => {
                const at = hit(r - 2, i), bad = f >= at, pop = snap(f, at - 1);
                return <div key={c} style={{ ...grid, width: CW, padding: '0 20px', justifyContent: 'flex-end', background: bad ? (f < at + 3 ? C.bad : C.badGround) : '#fff', color: bad ? (f < at + 3 ? '#fff' : C.bad) : undefined, fontWeight: bad ? 700 : 500 }}><span style={bad ? { transform: `scale(${mix(1.5, 1, pop)})`, transformOrigin: '100% 50%' } : undefined}>{bad ? '#REF!' : cell(`${c}${ROWS[r - 2][1]}`)}</span></div>;
              })}</>}
          </div>)}
          <div style={{ display: 'flex', height: 76, background: '#DDE4EA', fontSize: tall ? 29 : 32, fontWeight: 600 }}>{TABS.map((t, i) => { const bad = f >= HIT + 4 + i * 3; return <div key={t} style={{ ...grid, padding: tall ? '0 15px' : '0 24px', gap: tall ? 8 : 12, background: bad ? C.bad : i === 1 ? '#fff' : undefined, color: bad ? '#fff' : '#43505D' }}>{t}{bad && <span style={{ fontWeight: 700 }}>!</span>}</div>; })}</div>
        </Solid>
      </Stage></div></Smear>
    {f >= 44 && <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${edge}px 0, 300% 0, 300% 100%, ${edge - lean}px 100%)` }}>
      <Night x={-f * 0.5} y={-f * 0.3} glow="40% 45%">
        <div style={{ position: 'absolute', left: tall ? 72 : 150, top: tall ? 420 : 392, transform: `translateX(${go(f, 50, 105, 26, -14, (t) => t)}px)` }}>
          {(tall ? ['One bank', 'query', 'shouldn’t', 'break six', 'sheets.'] : ['One bank query', 'shouldn’t break six sheets.']).map((t, i) => <Rise key={t} text={t} at={50 + i * 4} size={tall ? 178 : 138} color="#fff" gap={2} />)}
        </div>
      </Night></div>}
    {f >= 44 && f < 56 && <svg width={w} height={h} style={{ position: 'absolute', inset: 0 }}><path d={`M${edge} 0 L${edge - lean} ${h}`} stroke={C.sky} strokeWidth={5} opacity={go(f, 50, 56, 1, 0, IN)} /></svg>}
  </div>;
};
