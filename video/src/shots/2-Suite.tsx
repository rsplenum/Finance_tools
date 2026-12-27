import { C, Day, go, IN, lift, mix, OUT, Page, PAGE, say, Sheen, Smear, snap, Solid, Stage, swing, type, useShot } from '../kit';

const DECK = [['pdf-cover', 'Project Report'], ['deck-cma', 'CMA Forms I–VI'], ['deck-dscr', 'DSCR Statement'], ['deck-projections', 'Projections'], ['deck-eligibility', 'Loan Eligibility'], ['deck-estimate', 'Construction Estimate'], ['deck-schedule', 'Repayment Schedule']];
export const Chip = ({ text, size, on }: { text: string; size: number; on: number }) =>
  <div style={{ ...type(size, '#fff', 600), display: 'inline-block', padding: `${size * 0.42}px ${size * 0.72}px ${size * 0.46}px`, background: C.navy, borderRadius: size * 0.36, boxShadow: '0 10px 24px -8px rgba(20,40,68,.5)', transform: `scale(${mix(0.6, 1, on)})`, opacity: on > 0 ? 1 : 0 }}>{say(text)}</div>;

export const Suite = () => {
  const { f, w, tall } = useShot(), out = go(f, 121, 135, 0, 1, IN), open = swing(f, 5), into = go(f, 0, 9, 1, 0, OUT);
  if (tall) {
    /* a card wallet: each page shows its own heading, the next one over its body */
    const pw = 860, step = 222;
    return <Day><Smear y={into * 20} x={out * 60}><div style={{ position: 'absolute', inset: 0, transform: `translateX(${-out * w * 1.15}px)` }}>
      <Stage cam={{ rx: mix(46, 17, open) - f * 0.02, ry: mix(-20, -9, open) + f * 0.035, rz: mix(8, 2.2, open) - f * 0.008, y: mix(-420, 110, open) + go(f, 40, 125, -30, 45, (t) => t), z: mix(-900, -210, open) + f * 0.5 }}>
        {DECK.map(([name, text], i) => {
          const come = swing(f, 5 + i * 3), y = -780 + i * step, ph = pw * PAGE;
          return <Solid key={name} w={pw} h={ph} x={12} y={mix(-560, y, come) + ph / 2} z={i * 46} rx={-7} style={{ transformOrigin: '50% 0' }}>
            <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 10, boxShadow: `0 -14px 34px -14px rgba(20,40,68,.38), ${lift(0.7)}`, outline: `1px solid ${C.line}`, background: C.card }}><Page name={name} w={pw} style={{ marginTop: name === 'pdf-cover' ? -190 : 0 }} /><Sheen t={go(f, 34 + i * 6, 70 + i * 6, 0, 1, (t) => t)} strength={0.4} /></div>
            <div style={{ position: 'absolute', right: 54, top: -30 }}><Chip text={text} size={42} on={snap(f, 20 + i * 5)} /></div>
          </Solid>;
        })}
      </Stage></div></Smear></Day>;
  }
  const pw = 440, ph = pw * PAGE, gap = 262;
  return <Day><Smear y={into * 20} x={out * 70}><div style={{ position: 'absolute', inset: 0, transform: `translateX(${-out * w * 1.1}px)` }}>
    <Stage cam={{ rx: mix(20, 7, open), ry: mix(-14, -5, open) + f * 0.02, x: mix(-120, 0, open) + go(f, 20, 125, -34, 34, (t) => t), y: 0, z: mix(-1000, -300, open) + f * 0.5 }}>
      {DECK.map(([name, text], i) => {
        const k = i - 3, come = swing(f, 5 + i * 1.6), above = i % 2 === 0, pull = go(f, 24 + i * 5, 36 + i * 5, 0, 1);
        return <Solid key={name} w={pw} h={ph} x={k * gap * come} y={mix(40, 0, come)} z={mix(k * 6, k * 14, come)} ry={mix(0, 33, come)} rz={mix(k * 2.4, 0, come)}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 6, overflow: 'hidden', boxShadow: lift(1), outline: `1px solid ${C.line}` }}><Page name={name} w={pw} /><Sheen t={go(f, 32 + i * 7, 66 + i * 7, 0, 1, (t) => t)} strength={0.45} /></div>
          <div style={{ position: 'absolute', left: 60, [above ? 'bottom' : 'top']: ph, width: 2, height: 46 * pull, background: C.navy }} />
        </Solid>;
      })}
      {DECK.map(([, text], i) => {
        const k = i - 3, come = swing(f, 5 + i * 1.6), above = i % 2 === 0;
        return <Solid key={text} w={600} h={80} x={k * gap * come + (i === 6 ? 70 : 130)} y={(above ? -1 : 1) * (ph / 2 + 74)} z={90} style={{ display: 'flex', alignItems: 'center' }}><Chip text={text} size={35} on={snap(f, 28 + i * 5)} /></Solid>;
      })}
    </Stage></div></Smear></Day>;
};
