import { C, card, go, Hand, IN, kiran, lift, mix, num, OUT, say, Sheen, snap, Solid, Stage, swing, Tick, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { GATHER, heapAt } from './3-Statements';

const S = kiran.asked;
const INPUTS: [string, string][] = [['Term loan', `₹${num(S.loan)}`], ['Fixed costs a month', `₹${num(S.fixed)}`], ['Loan tenure', `${S.tenure} months`], ['Moratorium', `${S.moratorium} months`], ['Sales in year 1', `₹${num(S.sales)}`]];
const CHECKS = ['currentRatio', 'tolTnw', 'debtEquity', 'dscrAverage', 'interestCover', 'dscrLowest'].map((id) => kiran.rules.find((r) => r.id === id)!), DSCR = CHECKS[5];
/** Each rule's check, the query it raises, and the press that opens the cockpit. */
export const checked = CHECKS.map((_, i) => T.analyses + 6 + i * 14), QUERY = T.raises - 2, CLICK = T.numbers + 2;
export const pillAt = (tall: boolean) => (tall ? { x: -222, y: 484 } : { x: 172, y: 246 });
const Alert = ({ size, color = C.amber }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', display: 'block' }}><path d="M12 3.500L21.500 20H2.500L12 3.500zM12 10v4.600M12 17.300v.1" /></svg>;

export const Engine = () => {
  const { f, tall } = useShot();
  if (f <= GATHER + 8 || f > CLICK + 20) return null;
  const heap = heapAt(tall), A = tall ? { w: 980, h: 540 } : { w: 720, h: 690 }, B = tall ? { w: 980, h: 960, x: 0, y: 200 } : { w: 920, h: 690, x: 380, y: 0 }, open = snap(f, GATHER + 8), come = snap(f, GATHER + 14);
  const back = swing(f, QUERY), q = snap(f, QUERY), leave = go(f, CLICK + 2, CLICK + 13, 0, 1, IN), Q = tall ? { w: 980, h: 810, x: 0, y: 185 } : { w: 930, h: 650, x: 396, y: 0 };
  const rh = (A.h - (tall ? 24 : 40)) / 5, top = tall ? 150 : 158, ch = (B.h - top - 14) / 6, scan = go(f, checked[0] - 6, checked[5] + 4, 0, 6, (t) => t), pill = pillAt(tall), press = f >= CLICK - 2 && f < CLICK + 6 ? 1 : 0, hand = swing(f, T.need - 16), rowY = B.y - B.h / 2 + top + 5.5 * ch, beat = f > T.unviable ? Math.exp(-(f - T.unviable) / 7) : 0;
  return <Stage cam={travel(f, {}, [[GATHER + 10, { ry: tall ? 0 : 4, rx: 1 }], [T.set, { ry: tall ? 0 : -3, rx: 1, z: 20 }], [QUERY, { ry: 0, rx: 0, z: tall ? 0 : 30 }], [CLICK + 1, { x: pill.x * 0.8, y: pill.y * 0.8, z: 700 }]])}>
    <div style={{ position: 'absolute', transformStyle: 'preserve-3d', opacity: 1 - leave }}>
    <Solid w={mix(424, A.w, open)} h={mix(470, A.h, open)} x={heap.x} y={heap.y} rz={(1 - open) * -3} style={{ ...card(30, 1), overflow: 'hidden', padding: tall ? '12px 36px' : '20px 40px', boxSizing: 'border-box' }}>
      {INPUTS.map(([label, value], i) => { const on = snap(f, GATHER + 7 + i * 2), used = Math.exp(-Math.max(0, f - (T.information - 4 + i * 3)) / 7) * (f >= T.information - 4 + i * 3 ? 1 : 0), warn = i < 3 ? snap(f, T.anything + i * 3) : 0; return <div key={label} style={{ height: rh, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: i < 4 ? `2px solid ${C.line}` : undefined, transform: `translateY(${(1 - on) * 60}px)`, opacity: on, margin: '0 -20px', padding: '0 20px', background: warn ? `rgba(217,119,6,${0.1 * warn})` : `rgba(37,99,235,${0.16 * used})` }}><span style={type(tall ? 40 : 32, C.body, 500)}>{say(label)}</span><span style={type(tall ? 52 : 44, warn > 0.5 ? C.amberDark : C.ink, 700)}>{say(value)}</span></div>; })}
    </Solid>
    {/* the engine's own checks, one rule after another */}
    <Solid w={B.w} h={B.h} x={mix(B.x + (tall ? 0 : 1300), B.x, come)} y={mix(tall ? B.y + 1200 : 0, B.y, come)} z={-back * 420} style={{ ...card(30, 1), overflow: 'hidden', opacity: 1 - back * 0.72, filter: back > 0.02 ? `blur(${back * 5}px)` : undefined }}>
      <div style={{ height: 92, padding: '0 40px', display: 'flex', alignItems: 'center', background: C.navy, ...type(tall ? 46 : 42, '#fff', 700) }}>{say('Engine check')}</div>
      <div style={{ height: top - 92, padding: '0 40px', display: 'flex', alignItems: 'center', ...type(tall ? 28 : 27, C.muted, 600) }}><span style={{ flex: 1 }}>Particulars</span><span style={{ width: 130, textAlign: 'right' }}>Result</span><span style={{ width: tall ? 250 : 240, textAlign: 'right', color: f > T.set - 4 ? C.cobalt : C.muted }}>Benchmark</span><span style={{ width: 76 }} /></div>
      {CHECKS.map((c, i) => { const on = snap(f, checked[i]), glow = f >= checked[i] ? Math.exp(-(f - checked[i]) / 6) : 0, tone = c.meets ? '16,185,129' : '217,119,6'; return <div key={c.id} style={{ height: ch, display: 'flex', alignItems: 'center', padding: '0 40px', borderTop: `2px solid ${C.line}`, background: `rgba(${tone},${c.meets ? 0.24 * glow : 0.1 * on + 0.2 * glow})` }}>
        <span style={{ ...type(tall ? 42 : 35, C.ink, 600), flex: 1 }}>{say(c.label)}</span><span style={{ width: 130, textAlign: 'right', ...type(tall ? 48 : 40, c.meets ? C.ink : C.amber, 700), opacity: on }}>{say(c.value)}</span><span style={{ width: tall ? 250 : 240, textAlign: 'right', ...type(tall ? 35 : 30, C.body, 500) }}>{say(c.level)}</span><span style={{ width: 76, display: 'flex', justifyContent: 'flex-end', transform: `scale(${on})` }}>{c.meets ? <Tick size={42} color={C.ok} width={3.2} /> : <Alert size={42} />}</span></div>; })}
      {scan > 0 && scan < 6 && <div style={{ position: 'absolute', left: 0, right: 0, top: top + scan * ch - 70, height: 70, background: 'linear-gradient(180deg, rgba(37,99,235,0), rgba(37,99,235,.16))', borderBottom: `3px solid ${C.cobalt}` }} />}
    </Solid></div>
    {/* the query, lifted out of its row */}
    {q > 0 && <Solid w={mix(B.w, Q.w, q)} h={mix(ch, Q.h, q)} x={mix(B.x, Q.x, q)} y={mix(rowY, Q.y, q)} z={60 * q + beat * 20} style={{ borderRadius: 32, background: '#fff', boxShadow: `inset 0 0 0 3px ${C.amber}, 0 0 0 ${10 + beat * 10}px rgba(217,119,6,${0.13 + beat * 0.15}), ${lift(1.3)}`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: Q.w, height: Q.h }}>
        <div style={{ height: 96, display: 'flex', alignItems: 'center', gap: 18, padding: '0 44px', background: C.amberGround, borderBottom: '2px solid rgba(217,119,6,.3)' }}><Alert size={46} /><span style={type(tall ? 46 : 42, C.amberDark, 700)}>{say('Rule check')}</span></div>
        <div style={{ padding: tall ? '56px 44px 0' : '30px 44px 0' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><span style={type(tall ? 74 : 62, C.ink, 700)}>{say('Year-1 DSCR')}</span><span style={type(tall ? 168 : 116, C.amber, 700)}>{say(DSCR.value)}</span></div>
          <div style={{ position: 'relative', height: tall ? 24 : 18, margin: tall ? '40px 0 40px' : '24px 0 22px', borderRadius: 18, background: '#ECE8DF' }}><div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 18, width: `${go(f, QUERY + 6, QUERY + 26, 0, Number(DSCR.value) / 2, OUT) * 100}%`, background: `linear-gradient(90deg, ${C.amberLight}, ${C.amber})` }} /><div style={{ position: 'absolute', left: `${(kiran.marks.low / 2) * 100}%`, top: -12, bottom: -12, width: 5, borderRadius: 4, background: C.navy }} /></div>
          <div style={type(tall ? 54 : 42, C.body, 600)}>{say(`Below ${kiran.marks.low} benchmark`)}</div>
          <div style={{ ...type(tall ? 60 : 46, C.amberDark, 700), marginTop: tall ? 26 : 18, overflow: 'hidden', height: tall ? 80 : 62 }}><div style={{ transform: `translateY(${(1 - snap(f, T.anything + 6)) * 130}%)` }}>{say('Project may be unviable')}</div></div>
        </div></div>
      <Sheen t={go(f, QUERY + 8, QUERY + 34, 0, 1)} strength={0.4} />
    </Solid>}
    {(() => { const on = snap(f, T.unviable + 6); return on > 0 && <Solid w={tall ? 420 : 400} h={tall ? 108 : 96} x={pill.x} y={pill.y} z={64} scale={on * (1 - press * 0.06)} style={{ borderRadius: 60, background: press ? '#1D4FC4' : C.cobalt, boxShadow: `0 18px 34px -12px rgba(37,99,235,.7), 0 0 0 ${press * 14}px rgba(37,99,235,.2)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={type(tall ? 48 : 44, '#fff', 700)}>{say('Make it work')}</span></Solid>; })()}
    {hand > 0 && <Solid w={1} h={1} x={mix(pill.x + 700, pill.x + 84, hand)} y={mix(pill.y + 420, pill.y + 16, hand)} z={90}><Hand tall={tall} press={press} /></Solid>}
  </Stage>;
};
