import { C, go, IN, mix, Night, Rise, snap, Solid, Stage, swing, useShot } from '../kit';

const W = 330, H = 466;
/** A document as a line drawing: its edge, its heading, its rows, each drawn in; `ok` lights its total. */
const Drawing = ({ i, on, ok }: { i: number; on: number; ok: number }) => {
  const line = (n: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - Math.min(1, Math.max(0, on * 1.9 - n * 0.09)) }), rows = 7;
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" stroke={C.steel} strokeWidth={1.6} style={{ overflow: 'visible' }}>
    <rect x={0} y={0} width={W} height={H} fill="rgba(16,36,62,.72)" strokeWidth={2} stroke={C.sky} strokeOpacity={0.85} {...line(0)} />
    <path d={`M34 58 H${150 + (i * 37) % 90}`} stroke={C.sky} strokeWidth={7} {...line(1)} />
    <path d={`M34 92 H${W - 34}`} {...line(2)} />
    {Array.from({ length: rows }, (_, r) => <path key={r} d={`M34 ${132 + r * 38} H${110 + ((i * 53 + r * 41) % 80)} M${W - 98} ${132 + r * 38} H${W - 34}`} strokeOpacity={0.75} strokeWidth={3} {...line(3 + r)} />)}
    <path d={`M34 ${H - 62} H${W - 34}`} stroke={C.sky} {...line(10)} />
    <g opacity={ok}><path d={`M34 ${H - 36} H140`} stroke={C.okBright} strokeWidth={6} /><path d={`M${W - 66} ${H - 38} l9 9 l19 -19`} stroke={C.okBright} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></g>
  </svg>;
};

export const ColdOpen = () => {
  const { f, tall, h } = useShot(), order = swing(f, 46), leave = go(f, 90, 105, 0, 1, IN), size = tall ? 192 : 152;
  const lines: [string, number, number][] = [['Seven bank documents.', 3, 44], ['Zero broken formulas.', 49, 1e9]];
  return <Night x={-f * 0.5} y={-f * 0.35}>
    <Stage cam={{ rx: mix(16, 5, order) - f * 0.02, ry: mix(-26, 0, order) + f * 0.05, rz: mix(-5, 0, order), z: mix(-520, tall ? -560 : -330, order) + f * 0.9 + leave * 900 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const k = i - 3, loose = { x: k * (tall ? 210 : 330) + Math.sin(i * 2.4) * 60, y: Math.sin(i * 1.9) * (tall ? 520 : 210), z: -Math.abs(k) * 120 + Math.cos(i * 3.1) * 260, rz: Math.sin(i * 2.2) * 9 };
        const set = tall ? { x: [-345, 0, 345, -517, -172, 172, 517][i], y: i < 3 ? -780 : 800, z: 0 } : { x: k * 372, y: (i % 2 ? 1 : -1) * 395, z: 0 };
        const born = snap(f, i * 3);
        return <Solid key={i} w={W} h={H} x={mix(loose.x, set.x, order)} y={mix(loose.y, set.y, order) + (1 - born) * 160} z={mix(loose.z, set.z, order)} rz={mix(loose.rz, 0, order)} style={{ opacity: Math.min(1, born * 1.4) }}>
          <Drawing i={i} on={go(f, i * 3, i * 3 + 34, 0, 1)} ok={snap(f, 58 + i * 3)} />
        </Solid>;
      })}
    </Stage>
    <div style={{ position: 'absolute', inset: 0, background: tall ? 'radial-gradient(75% 26% at 50% 50%, rgba(9,20,34,.96) 0%, rgba(9,20,34,.9) 55%, rgba(9,20,34,0) 100%)' : 'radial-gradient(64% 27% at 50% 50%, rgba(9,20,34,.96) 0%, rgba(9,20,34,.9) 60%, rgba(9,20,34,0) 100%)', opacity: (1 - leave) * mix(0.72, 1, order) }} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + f * 0.0005 + leave * 0.9})`, filter: leave > 0.02 ? `blur(${leave * 14}px)` : undefined }}>
      {lines.map(([text, at, out]) => tall
        ? <div key={text} style={{ position: 'absolute', left: 78, top: h / 2 - size * 1.62 }}>{text.split(' ').map((t, i) => <Rise key={t} text={t} at={at + i * 4} out={out + i} size={i === 1 && text.startsWith('Seven') ? size : text.startsWith('Seven') ? size * 0.92 : size} color="#fff" />)}</div>
        : <div key={text} style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - size * 0.56, display: 'flex', justifyContent: 'center' }}><Rise text={text} at={at} out={out} size={size} color="#fff" /></div>)}
    </div>
  </Night>;
};
