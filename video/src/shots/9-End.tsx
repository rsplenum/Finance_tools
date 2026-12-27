import { Freeze } from 'remotion';
import { BOTH, C, Day, FLAT, go, lift, mix, Rise, say, snap, Solid, Stage, swing, Tick, type, useShot } from '../kit';
import { seam, Trust } from './8-Trust';

export const End = () => {
  const { f, w, h, tall } = useShot(), part = go(f, 0, 13, 0, 1, BOTH), size = tall ? 184 : 268, rule = go(f, 12, 40, 0, 1, BOTH), RW = tall ? 880 : 1300, ok = snap(f, 40), slow = 1 + go(f, 0, 90, 0, 0.035, FLAT);
  const tag = tall ? ['Bank-ready loan files.', 'Worked out in your browser.'] : ['Bank-ready loan files. Worked out in your browser.'], x0 = tall ? 90 : (w - RW) / 2, y0 = tall ? 640 : 262, line = y0 + size * 1.36;
  return <Day>
    {/* the seven papers, face down and out of the light: the ground the name stands on */}
    <Stage cam={{ rx: 58, rz: -24 + f * 0.07, z: -500 + f * 1.2, y: tall ? -300 : -100 }}>{Array.from({ length: 7 }, (_, i) => { const k = i - 3; return <Solid key={i} w={620} h={877} x={k * (tall ? 330 : 520)} y={Math.abs(k) * 40 + (1 - swing(f, i * 2)) * 900} z={i * 14} rz={k * 5} style={{ background: 'linear-gradient(150deg, #FFFFFF, #F8F7F3)', borderRadius: 8, boxShadow: lift(1), opacity: 0.9 }} />; })}</Stage>
    <div style={{ position: 'absolute', inset: 0, background: tall ? 'radial-gradient(95% 40% at 50% 43%, #FCFBF9 0%, rgba(252,251,249,.97) 62%, rgba(252,251,249,.35) 100%)' : 'radial-gradient(72% 66% at 50% 47%, #FCFBF9 0%, rgba(252,251,249,.97) 62%, rgba(252,251,249,.3) 100%)' }} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${slow})` }}>
      <div style={{ position: 'absolute', left: x0, top: y0 }}><Rise text="Arthaganit" at={5} size={size} color={C.navy} track="-0.034em" /></div>
      <div style={{ position: 'absolute', left: x0, top: line, width: RW * rule, height: 4, background: C.navy }} />
      <div style={{ position: 'absolute', left: x0 + RW * rule - 30, top: line - 28, width: 60, height: 60, borderRadius: 30, background: f >= 40 ? C.ok : C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${mix(0.42, 1, ok)})`, boxShadow: `0 0 0 ${10 + ok * 4}px #FCFBF9` }}>{ok > 0 && <Tick size={36} color="#fff" width={3.6} />}</div>
      <div style={{ position: 'absolute', left: x0, top: line + 54 }}><Rise text="arthaganit.com" at={20} size={tall ? 92 : 92} color={C.navy} weight={600} /></div>
      <div style={{ position: 'absolute', left: x0, top: line + (tall ? 200 : 196) }}>{tag.map((t, i) => <div key={t} style={{ ...type(tall ? 62 : 54, C.ink, 600), lineHeight: 1.3, height: '1.34em', overflow: 'hidden' }}><div style={{ transform: `translateY(${(1 - snap(f, 28 + i * 4)) * 130}%)` }}>{say(t)}</div></div>)}</div>
    </div>
    {part < 1 && [0, 1].map((k) => <div key={k} style={{ position: 'absolute', inset: 0, clipPath: k ? `inset(${seam(tall)}px 0 0 0)` : `inset(0 0 ${h - seam(tall)}px 0)`, transform: `translateY(${(k ? 1 : -1) * part * h * 0.62}px)` }}><Freeze frame={74}><Trust /></Freeze></div>)}
  </Day>;
};
