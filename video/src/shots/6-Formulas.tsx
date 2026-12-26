import type { CSSProperties } from 'react';
import { C, go, kiran, mix, Night, num, OUT, say, snap, Solid, Stage, swing, Tick, type, useShot } from '../kit';

type Cell = { v: string | number; f?: string };
const sheet = kiran.sheet as Record<string, Cell>, val = (r: string) => sheet[r].v as number;
/* the check cell as the workbook holds it, cut into its parts; each reference keeps one colour in the bar and on its row */
const FORMULA = sheet.B20.f!, TINT: Record<string, string> = { B13: '#8FC0FF', 'B8:B11': '#F2C46D', B12: '#F29BB8' };
const PARTS = FORMULA.split(/(B8:B11|B13|B12)/).filter(Boolean), CUT = '=ROUND(B13-'.length;
if (!FORMULA.startsWith('=ROUND(B13-(SUM(B8:B11)-B12)')) throw new Error(`the check in B20 is now ${FORMULA}: film that one`);
/* the same sum taken a line at a time: the total, less what it adds up, plus what was taken off. It must end where the cell does */
const TICKS = [56, 63, 70, 77, 84], LEFT = ['B8', 'B9', 'B10', 'B11'].reduce((a, r) => [...a, a[a.length - 1] - val(r)], [val('B13')]);
LEFT.push(LEFT[4] + val('B12'));
if (Math.round(LEFT[5]) !== val('B20') || LEFT[5] !== 0) throw new Error(`the lines leave ${LEFT[5]}, the check says ${val('B20')}`);
const rupees = (n: number) => `${n < 0 ? '−' : ''}₹${num(Math.abs(n))}`;
const ROWS: [number, string][] = [[8, 'B8:B11'], [9, 'B8:B11'], [10, 'B8:B11'], [11, 'B8:B11'], [12, 'B12'], [13, 'B13']];
const TYPE = [6, 50] as const, LOCK = 88;
const glass: CSSProperties = { background: 'linear-gradient(170deg, #14294A 0%, #0D1D36 100%)', borderRadius: 18, boxShadow: 'inset 0 0 0 1.5px rgba(169,198,232,.22), inset 0 1px 0 rgba(255,255,255,.10), 0 40px 80px -20px rgba(0,0,0,.6)' };

const Bar = ({ size, tall }: { size: number; tall: boolean }) => {
  const { f } = useShot(), shown = Math.round(go(f, TYPE[0], TYPE[1], 0, FORMULA.length, (t) => t));
  let n = 0;
  const bits = PARTS.flatMap((p) => { const from = n; n += p.length; const part = p.slice(0, Math.max(0, shown - from)); return part ? [{ part, from, tint: TINT[p] }] : []; });
  const line = (part: typeof bits) => <div style={{ ...type(size, '#fff', 600), letterSpacing: '-0.01em', whiteSpace: 'pre', display: 'flex' }}>{part.map((b) => <span key={b.from} style={{ color: b.tint ?? '#fff', textShadow: `0 0 34px ${b.tint ?? 'rgba(143,192,255,.55)'}88` }}>{say(b.part)}</span>)}{f < LOCK && f % 12 < 8 && part[part.length - 1] === bits[bits.length - 1] && <span style={{ width: 4, height: size, marginLeft: 6, background: '#fff' }} />}</div>;
  const one = bits.filter((b) => b.from < CUT), two = bits.filter((b) => b.from >= CUT);
  return <div style={{ position: 'absolute', inset: 0, ...glass, display: 'flex', alignItems: 'center' }}>
    <div style={{ width: tall ? 130 : 170, alignSelf: 'stretch', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRight: '1.5px solid rgba(169,198,232,.22)', ...type(tall ? 44 : 48, C.mist, 600) }}>B20</div>
    <div style={{ paddingLeft: tall ? 34 : 44, display: 'flex', flexDirection: 'column', gap: 14 }}>{tall ? <>{line(one)}{two.length > 0 ? line(two) : <div style={{ height: size * 1.04 }} />}</> : line(bits)}</div>
  </div>;
};

export const Formulas = () => {
  const { f, tall } = useShot(), typed = go(f, TYPE[0], TYPE[1], 0, FORMULA.length, (t) => t), step = TICKS.filter((t) => f >= t).length, come = swing(f, 0), RH = tall ? 78 : 88, RW = tall ? 950 : 940;
  const count = Math.round(go(f, 14, LOCK, 0, kiran.formulas, (t) => 1 - (1 - t) ** 2.2)), locked = f >= LOCK, land = snap(f, LOCK - 1);
  const seen = (ref: string) => snap(f, 6 + (FORMULA.indexOf(ref) + ref.length) * ((TYPE[1] - TYPE[0]) / FORMULA.length));
  const left = f < TICKS[0] ? LEFT[0] : LEFT[step], began = typed >= CUT - 1, bump = Math.max(0, ...TICKS.map((t) => (f >= t && f < t + 6 ? 1 - (f - t) / 6 : 0)));
  const text = rupees(left), room = tall ? 900 : 720, big = Math.min(214, room / (text.length * 0.56));
  const counter = (on: boolean): CSSProperties => ({ ...type(tall ? 200 : 214, on ? C.okBright : '#fff'), textShadow: on ? '0 0 60px rgba(61,220,159,.45)' : undefined, transformOrigin: '0 60%' });
  const label = type(tall ? 60 : 62, C.sky, 600);
  return <Night x={-f * 0.5} y={-f * 0.3} glow={tall ? '55% 70%' : '74% 58%'}>
    <Stage cam={tall ? { rx: mix(34, 5, come), ry: mix(-20, -6, come) + f * 0.05, rz: mix(4, 0.4, come), z: mix(-700, -70, come) + f * 0.35, y: 24 } : { rx: mix(38, 9, come), ry: mix(-24, -8, come) + f * 0.05, rz: mix(6, 0.8, come), z: mix(-800, -110, come) + f * 0.5, y: 6 }}>
      <Solid w={tall ? 950 : 1720} h={tall ? 250 : 150} y={tall ? -640 : -350} z={60}><Bar size={tall ? 72 : 77} tall={tall} /></Solid>
      <Solid w={RW} h={RH * 7 + 14} x={tall ? 0 : -390} y={(tall ? -190 : 96) + (1 - swing(f, 4)) * (tall ? 60 : 300)} style={{ ...glass, padding: '7px 0', boxSizing: 'border-box' }}>
        <div style={{ height: RH, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 36px 0 96px', ...type(32, C.mist, 600) }}><span>{say('Cash available for debt service')}</span><span>{say(`${sheet.B6.v} (₹)`)}</span></div>
        {ROWS.map(([r, ref], i) => { const on = seen(ref), done = f >= (i < 5 ? TICKS[i] : LOCK), total = r === 13; return <div key={r} style={{ position: 'relative', height: RH, display: 'flex', alignItems: 'center', padding: '0 36px 0 24px', borderTop: `1.5px solid rgba(169,198,232,${total ? 0.5 : 0.13})`, boxSizing: 'border-box' }}>
          <div style={{ position: 'absolute', inset: '4px 10px', borderRadius: 8, background: TINT[ref], opacity: 0.13 * on }} /><div style={{ position: 'absolute', left: 10, top: 4, bottom: 4, width: 7 * on, borderRadius: 4, background: TINT[ref] }} />
          <div style={{ width: 72, ...type(28, C.mist, 500), textAlign: 'center' }}>{r}</div>
          <div style={{ flex: 1, ...type(tall ? 36 : 38, '#E6EEF8', total ? 700 : 500) }}>{say(String(sheet[`A${r}`].v).replace('preliminary expenses', 'expenses'))}</div>
          <div style={{ ...type(tall ? 42 : 46, on > 0.5 ? TINT[ref] : '#fff', 700) }}>{num(val(`B${r}`))}</div>
          <div style={{ width: 54, display: 'flex', justifyContent: 'flex-end', transform: `scale(${done ? mix(2, 1, snap(f, (i < 5 ? TICKS[i] : LOCK) - 1)) : 0})` }}><Tick size={36} color={C.okBright} width={3.4} /></div>
        </div>; })}
      </Solid>
      <Solid w={760} h={300} x={tall ? -48 : 520} y={tall ? 300 : -78} z={90} style={{ opacity: tall ? go(f, 11, 17, 0, 1) : 1 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${locked ? mix(1.12, 1, land) : 1})`, transformOrigin: '0 50%', display: tall ? 'flex' : 'block', alignItems: 'baseline', gap: 26 }}><div style={counter(locked)}>{count}</div><div style={{ ...label, color: locked ? '#fff' : C.sky }}>live formulas</div></div>
      </Solid>
      {!tall && <Solid w={760} h={3} x={520} y={108} z={90} style={{ background: 'rgba(169,198,232,.3)' }} />}
      <Solid w={760} h={300} x={tall ? -48 : 520} y={tall ? 530 : 302} z={90}>
        {locked && <div style={{ position: 'absolute', left: tall ? 380 : 130, top: tall ? 100 : 176, width: 0, height: 0 }}>{[0, 9].map((d) => { const p = go(f, LOCK + d, LOCK + 40 + d, 0, 1, OUT), R = 90 + p * (tall ? 560 : 640); return <div key={d} style={{ position: 'absolute', left: -R, top: -R, width: R * 2, height: R * 2, borderRadius: '50%', border: `${mix(10, 1, p)}px solid ${C.okBright}`, opacity: (1 - p) * 0.8 }} />; })}</div>}
        <div style={{ position: 'absolute', left: 0, top: 0, opacity: began ? 1 : 0, transform: `scale(${locked ? mix(1.12, 1, land) : 1 + bump * 0.04})`, transformOrigin: '0 50%', display: tall ? 'flex' : 'block', alignItems: 'baseline', gap: 26 }}>
          <div style={{ ...label, color: locked ? '#fff' : C.sky }}>Variance:</div>
          <div style={{ ...counter(locked), height: tall ? 200 : 222, display: 'flex', alignItems: 'center', gap: 34, fontSize: tall ? Math.min(200, 620 / (text.length * 0.56)) : big }}>{say(text)}{locked && <span style={{ transform: `scale(${land})`, display: 'flex' }}><Tick size={tall ? 140 : 150} color={C.okBright} width={3} /></span>}</div>
        </div>
      </Solid>
    </Stage>
  </Night>;
};
