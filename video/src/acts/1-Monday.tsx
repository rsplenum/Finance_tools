import { C, go, IN, lift, mix, Page, PAGE, Rise, say, SHEET, Smear, snap, Solid, Stage, swing, travel, type, useShot } from '../kit';
import { T } from '../timing';

const F = T.seven;
/** The seven real papers behind the ledger sheet, front to back. */
export const PAPERS = ['pdf-cover', 'doc-cma', 'pdf-dscr', 'pdf-projections', 'doc-eligibility', 'doc-estimate', 'pdf-schedule'];
/** The frame each sheet snaps into the fan: seven, on the words "seven financial reports". */
export const snaps = PAPERS.map((_, i) => F + Math.round((i * (T.reports + 6 - F)) / 6));
/** The frame the camera starts its dive into the front sheet's blank paper. */
export const DIVE = T.mondayEnd + 1;

/** The blank ledger sheet: rules and two columns, and the name of the business written at its head. */
const Ledger = ({ w, f }: { w: number; f: number }) => {
  const u = w / 620, rows = 21, pen = go(f, T.business - 8, T.business + 14, 0, 1);
  return <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(160deg, #FFFFFF, ${SHEET} 60%, #F6F4EC)` }}>
    <div style={{ position: 'absolute', left: 64 * u, top: 74 * u, ...type(38 * u, C.navy, 600), clipPath: `inset(-10% ${(1 - pen) * 100}% -20% 0)` }}>{say('Kiran Packaging')}</div>
    {Array.from({ length: rows }, (_, i) => { const d = go(f, i * 1.1 - 6, i * 1.1 + 16, 0, 1); return <div key={i} style={{ position: 'absolute', left: 0, top: (150 + i * 33) * u, width: `${d * 100}%`, height: 1.4 * u, background: i ? 'rgba(37,99,235,.20)' : 'rgba(30,58,95,.55)' }} />; })}
    {[0.1, 0.62, 0.81].map((x, i) => <div key={x} style={{ position: 'absolute', left: `${x * 100}%`, top: 150 * u, bottom: 0, width: (i ? 1.4 : 2) * u, background: i ? 'rgba(37,99,235,.20)' : 'rgba(220,38,38,.34)', transform: `scaleY(${go(f, 4 + i * 4, 30 + i * 4, 0, 1)})`, transformOrigin: '0 0' }} />)}
  </div>;
};

export const Monday = () => {
  const { f, tall, w: W } = useShot();
  if (f > T.change + 2) return null;
  const w = tall ? 640 : 560, h = w * PAGE;
  const slot = (i: number) => (tall ? { x: -176 + i * 96, y: 258 - i * 40, z: 40 - i * 130, ry: -30, rz: 0 } : { x: -20 + i * 172, y: 6 - i * 9, z: 60 - i * 130, ry: -34, rz: 0 });
  const dive = go(f, DIVE, T.change - 1, 0, 1, IN), pull = snap(f, F);
  const cam = travel(f, { x: tall ? 10 : 40, y: tall ? -210 : -190, z: 620, rx: 20, ry: -20, rz: -7 }, [[2, { x: 30, y: -90, z: 330, rx: 13, ry: -13, rz: -4 }, (n, at) => go(n, at, F + 6, 0, 1, (t) => t)], [F - 2, { z: 0, rx: 3 }, snap]]);
  /* the front sheet leaves the fan for the lens: the blank band under its head fills the frame */
  const s0 = slot(0), W1 = tall ? 11000 : 6600, fw = mix(w, W1, dive ** 1.6), fh = fw * PAGE, blank = (0.5 - 0.11) * fh;
  const count = snaps.filter((at) => f >= at).length, hit = Math.exp(-Math.max(0, f - snaps[Math.max(0, count - 1)]) / 3);
  const breath = Math.sin(f / 19) * 5, stamp = snap(f, T.monday - 1);
  const typeX = tall ? 0 : -640, typeY = tall ? -640 : -30, big = tall ? 330 : 400;
  return <>
    <Stage cam={cam}>
      {PAPERS.map((name, i) => {
        const t = i ? snap(f, snaps[i] - 1) : 0, a = slot(Math.max(0, i - 1)), b = slot(i);
        if (!i || t <= 0) return null;
        const out = dive * (900 + i * 260), flick = Math.sin(Math.min(1, t) * Math.PI) * 26, blur = 0.5 * Math.max(0, i - 1) ** 1.25 * (1 - 0.15 * stamp);
        return <Solid key={name} w={w} h={h} x={mix(a.x, b.x, t) + out} y={mix(a.y, b.y, t) - dive * 200 + breath * (0.3 + i * 0.16)} z={mix(a.z + 30, b.z, t)} ry={mix(a.ry - 50, b.ry, t) + flick} rz={(1 - t) * 6} style={{ borderRadius: 5, overflow: 'hidden', boxShadow: lift(1), filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
          <Page name={name} w={w} /><div style={{ position: 'absolute', inset: 0, background: `linear-gradient(100deg, rgba(20,40,68,${0.05 + i * 0.018}), rgba(20,40,68,0) 60%)` }} />
        </Solid>;
      })}
      {/* the hero sheet: a ledger, then the first of the seven */}
      <Solid w={fw} h={fh} x={mix(mix(0, s0.x, pull), 0, dive)} y={mix(mix(0, s0.y, pull), blank, dive) + breath * 0.3 * (1 - dive)} z={mix(mix(0, s0.z, pull), 0, dive)} ry={mix(mix(0, s0.ry, pull), 0, Math.min(1, dive * 1.6))} style={{ borderRadius: 5, overflow: 'hidden', boxShadow: lift(1.1), background: SHEET }}>
        {dive < 0.55 && <>{f < F + 14 && <Ledger w={fw} f={f} />}{f >= F - 1 && <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${(1 - go(f, F - 1, F + 9, 0, 1)) * 100}% 0)` }}><Page name="pdf-cover" w={fw} /></div>}
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${112 + f * 0.25}deg, rgba(255,255,255,0) 30%, rgba(255,255,255,.55) ${44 + f * 0.12}%, rgba(20,40,68,.07) 78%)`, mixBlendMode: 'multiply', opacity: 1 - dive }} /></>}
      </Solid>
    </Stage>
    {/* the count, one for each sheet that lands; then the day */}
    {f >= F && dive < 1 && <Smear x={dive * 30}><div style={{ position: 'absolute', left: W / 2 + typeX - (tall ? 460 : 270), top: '50%', width: tall ? 920 : 620, transform: `translate(${-dive * 900}px, ${typeY}px)`, display: 'flex', flexDirection: tall ? 'row' : 'column', alignItems: tall ? 'center' : 'flex-start', gap: tall ? 44 : 0 }}>
      <div style={{ ...type(big, C.ink, 700), lineHeight: 0.8, transform: `translateY(${-50}%) scale(${1 + hit * 0.07})`, transformOrigin: tall ? '100% 50%' : '0 100%', marginBottom: tall ? 0 : -big * 0.3 }}>{count}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: tall ? 8 : 10, transform: tall ? 'translateY(-50%)' : undefined }}>
        <Rise text="financial reports" at={F + 7} gap={5} size={tall ? 80 : 66} color={C.ink} weight={600} />
        <div style={{ transform: `scale(${1 + (1 - Math.min(1, stamp)) * (tall ? -0.3 : 0.35) + Math.exp(-Math.max(0, f - T.monday) / 5) * 0.04})`, transformOrigin: '0 50%', opacity: f >= T.monday - 1 ? 1 : 0 }}><div style={type(tall ? 124 : 96, C.bad, 700)}>{say('by Monday')}</div></div>
      </div>
    </div></Smear>}
    <Light swingAt={swing(f, F)} />
  </>;
};
const Light = ({ swingAt }: { swingAt: number }) => <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(80% 70% at ${mix(20, 60, swingAt)}% 0%, rgba(255,255,255,.35), rgba(255,255,255,0) 60%)` }} />;
