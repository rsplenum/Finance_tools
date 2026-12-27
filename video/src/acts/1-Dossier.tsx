import { At, C, go, IN, lift, mix, Page, PAGE, Rise, say, Sheen, snap, Solid, Stage, swing, travel, type, useShot, type Camera } from '../kit';
import { Logo } from '../brand/Logo';
import { T } from '../timing';

/** The seven parts, each a page the repo's own tools make. */
export const PARTS: [string, string][] = [['Cash flow', 'pdf-cashflow'], ['Ratios', 'pdf-dscr'], ['Projections', 'pdf-projections'], ['CMA forms', 'doc-cma'], ['Schedules', 'pdf-schedule'], ['Eligibility', 'doc-eligibility'], ['Estimates', 'doc-estimate']];
/** The dossier opens, the pages leave it, the tray comes, each page lands on its own name, the tray turns over. */
export const OPENS = 12, FANS = T.reports - 6, LEAVE = T.file - 10, TRAY = T.seven - 12, FLIP = T.make - 3;
export const lands = T.parts.map((f) => f + 3);
/** The tray, and where its slots are from its middle. */
export const trayBox = (tall: boolean) => (tall ? { w: 1000, h: 1420, y: -30 } : { w: 1744, h: 456, y: 0 });
const slot = (i: number, tall: boolean) => (tall ? { x: [-160, 160, -316, 0, 316, -160, 160][i], y: (i < 2 ? -455 : i < 5 ? 0 : 455) - 30, w: 250, h: 353 } : { x: (i - 3) * 240, y: -30, w: 214, h: 303 });

/** A page, whole across, its foot out of sight when its frame is short. */
const Part = ({ name, w, h, lit }: { name: string; w: number; h: number; lit: number }) => <div style={{ position: 'absolute', inset: 0, borderRadius: 7, overflow: 'hidden', background: '#FFFFFA' }}><Page name={name} w={w} style={{ height: w * PAGE, minHeight: h }} /><Sheen t={lit} strength={0.4} /></div>;

export const Tray = ({ tall, y, turn, held }: { tall: boolean; y: number; turn: number; held: number[] }) => {
  const b = trayBox(tall);
  return <Solid w={b.w} h={b.h} y={y} rx={turn} style={{ borderRadius: 44, background: 'linear-gradient(160deg, rgba(255,255,255,.92) 0%, rgba(233,240,249,.78) 48%, rgba(214,226,241,.86) 100%)', boxShadow: `inset 0 2px 0 #fff, inset 0 0 0 1.5px rgba(255,255,255,.9), inset 0 -3px 8px rgba(30,58,95,.12), 0 0 0 1px rgba(30,58,95,.10), ${lift(1.1)}` }}>
    {PARTS.map(([label], i) => { const s = slot(i, tall), on = held[i]; return <div key={label}>
      <div style={{ position: 'absolute', left: b.w / 2 + s.x - s.w / 2 - 8, top: b.h / 2 + s.y - s.h / 2 - 8, width: s.w + 16, height: s.h + 16, borderRadius: 14, background: 'rgba(30,58,95,.07)', boxShadow: 'inset 0 3px 9px rgba(30,58,95,.20), inset 0 -1px 0 rgba(255,255,255,.9)' }} />
      <div style={{ position: 'absolute', left: b.w / 2 + s.x, top: b.h / 2 + s.y + s.h / 2 + 18, transform: `translateX(-50%) scale(${1 + 0.1 * Math.sin(Math.min(1, on) * Math.PI)})`, ...type(tall ? 42 : 35, on > 0.02 ? C.ink : 'rgba(30,58,95,0)', 700) }}>{say(label)}</div></div>; })}
  </Solid>;
};

export const Dossier = () => {
  const { f, tall } = useShot();
  if (f > FLIP + 9) return null;
  const fan = swing(f, FANS), up = swing(f, OPENS), come = swing(f, TRAY), rise = swing(f, lands[5]), turn = go(f, FLIP, FLIP + 9, 0, 90, IN), b = trayBox(tall);
  const at = tall ? { x: 0, y: 118, k: 1.19 } : { x: 458, y: 60, k: 1 }, sink = go(f, LEAVE, LEAVE + 18, 0, 1, IN);
  const trayY = tall ? mix(mix(1800, b.y, come), 10, rise) : mix(mix(900, 262, come), b.y, rise);
  const cams: [number, Camera][] = [[1, { x: 0, z: 0, rx: 3, ry: tall ? -4 : -7 }], [T.we + 14, { x: 0, z: 30, ry: tall ? -2 : -4 }], [T.banks, { z: 50, rx: 2, ry: tall ? 3 : 3 }], [LEAVE, { z: 0, rx: 0 }]];
  const pose = (i: number) => {
    const a = i - 3, s = slot(i, tall), k = at.k;
    /* in the pocket, then fanned out of it, then spread as a deck, then home in its slot */
    const deg = a * 7 * fan, r = 520 * k, inX = at.x + Math.sin((deg * Math.PI) / 180) * r, inY = at.y + 250 * k - Math.cos((deg * Math.PI) / 180) * r - 60 * k * up + 210 * k;
    const deckX = a * (tall ? mix(80, 92, come) : mix(218, 172, come)), deckY = tall ? mix(-60, 690, come) + a * a * 9 : mix(70, -116, come) + a * a * 7, bob = Math.sin((f + i * 17) / 21) * 5;
    const go1 = snap(f, LEAVE + Math.abs(a) * 1.4), fly = go(f, lands[i] - 12, lands[i], 0, 1, (t) => 1 - (1 - t) ** 2.4), arc = Math.sin(fly * Math.PI);
    const w0 = 330 * k, dw = tall ? mix(400, 270, come) : mix(392, 268, come), w = mix(mix(w0, dw, go1), s.w, fly), h = mix(mix(w0, dw, go1) * PAGE, s.h, fly);
    return { x: mix(mix(inX, deckX, go1), s.x, fly), y: mix(mix(inY, deckY + bob, go1), trayY + s.y, fly) - arc * (tall ? 60 : 30), z: 20 + mix(i * 4, 0, fly) + arc * 230, rz: mix(mix(deg, a * 4.6, go1), 0, fly), w, h, fly };
  };
  return <>
    <Stage cam={travel(f, { rx: 24, ry: tall ? 5 : 11, z: -150 }, cams)}>
      {/* the pocket the pages stand in */}
      {sink < 1 && <Solid w={620 * at.k} h={560 * at.k} x={at.x} y={at.y + 30 * at.k + sink * 1300} z={-12} style={{ borderRadius: 26, background: 'linear-gradient(170deg, #2B5080 0%, #17355A 46%, #10263F 100%)', boxShadow: `inset 0 1.5px 0 rgba(255,255,255,.30), inset 0 0 0 1px rgba(255,255,255,.05), 0 2px 4px rgba(9,20,34,.22), 0 18px 34px -12px rgba(9,20,34,.26), 0 60px 90px -26px rgba(9,20,34,.34), 0 120px 160px -50px rgba(9,20,34,.30)` }} />}
      {f < FLIP + 9 && come > 0 && turn < 90 && <Tray tall={tall} y={trayY} turn={turn} held={lands.map((l) => snap(f, l - 5))} />}
      {PARTS.map(([label, name], i) => { const p = pose(i), landed = p.fly >= 1, a = p.fly >= 1 ? Math.exp(-(f - lands[i]) / 4) : 0; return <Solid key={label} w={p.w} h={p.h} x={p.x} y={landed ? trayY : p.y} z={landed ? 3 : p.z} rz={p.rz} rx={landed ? turn : 0} style={{ borderRadius: 8, transformOrigin: '50% 50%', boxShadow: landed ? '0 1px 2px rgba(20,40,68,.3), 0 4px 8px -3px rgba(20,40,68,.3)' : lift(0.35 + 0.5 * Math.sin(p.fly * Math.PI)), ...(landed && { transform: `translate3d(0, ${trayY}px, 0) rotateX(${turn}deg) translate3d(${p.x}px, ${slot(i, tall).y}px, 3px) scale(${1 - a * 0.045})` }) }}><Part name={name} w={p.w} h={p.h} lit={landed ? go(f, lands[i], lands[i] + 16, 0, 1) : 0} /></Solid>; })}
      {/* the report's cover in front of them, and the pocket's own front */}
      {sink < 1 && <><Solid w={352 * at.k} h={352 * at.k * PAGE} x={at.x} y={at.y + mix(6, -96, up) * at.k + sink * 1300} z={52} style={{ borderRadius: 8, overflow: 'hidden', boxShadow: '0 0 0 1px rgba(9,20,34,.10), 0 1px 0 1px rgba(255,255,255,.9), 0 10px 26px -6px rgba(9,20,34,.42), 0 -6px 18px -8px rgba(9,20,34,.28)' }}><Page name="pdf-cover" w={352 * at.k} /><Sheen t={go(f, OPENS + 4, OPENS + 40, 0, 1)} strength={0.35} /></Solid>
        <Solid w={620 * at.k} h={mix(420, 236, up) * at.k} x={at.x} y={at.y + (310 - mix(420, 236, up) / 2) * at.k + sink * 1300} z={70} style={{ borderRadius: 26, background: 'linear-gradient(170deg, #31598F 0%, #1E3A5F 42%, #142C4B 100%)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.46), inset 0 5px 10px -4px rgba(190,215,250,.22), inset 1px 0 0 rgba(255,255,255,.08), inset -1px 0 0 rgba(255,255,255,.08), inset 0 -1.5px 0 rgba(3,10,20,.5), 0 -2px 3px rgba(9,20,34,.28), 0 -16px 30px -10px rgba(9,20,34,.42)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Logo theme="deboss" size={132 * at.k} /><Sheen t={go(f, 2, 44, 0, 1)} strength={0.16} /></Solid></>}
    </Stage>
    {/* the name, there from the first frame */}
    {f < LEAVE + 16 && <div style={{ position: 'absolute', left: tall ? 0 : 118, right: tall ? 0 : undefined, top: tall ? 196 : 392, display: 'flex', flexDirection: 'column', alignItems: tall ? 'center' : 'flex-start', gap: 26, transform: `translateY(${-go(f, LEAVE, LEAVE + 14, 0, 900, IN)}px)` }}>
      <span style={{ ...type(tall ? 178 : 168, C.ink, 700), letterSpacing: `${mix(-0.03, -0.05, swing(f, 0))}em` }}>{say('Arthaganit')}</span>
      <Rise text="Financial reports banks require" at={T.financial - 6} size={tall ? 60 : 54} color={C.cobalt} weight={600} gap={3} /></div>}
    {f > LEAVE + 4 && f < T.parts[0] + 12 && <At y={tall ? -822 : -432}><Rise text="A bank-ready loan file" at={T.file + 2} out={T.one - 7} size={tall ? 88 : 76} color={C.ink} /></At>}
    {f > T.one - 4 && f < T.parts[0] + 14 && <At y={tall ? -822 : -432}><Rise text="One or more of these seven parts" at={T.one - 2} out={T.parts[0] - 2} size={tall ? 60 : 64} color={C.ink} gap={2} /></At>}
  </>;
};
