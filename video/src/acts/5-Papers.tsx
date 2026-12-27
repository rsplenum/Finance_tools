import { C, glass, go, IN, kiran, mix, Page, PAGE, pushFor, say, Sheen, Smear, snap, Solid, Stage, swing, travel, type, useShot, type Camera } from '../kit';
import { T } from '../timing';
import { EDGE } from './4-Cockpit';

const NAMES = [['Project report', 'pdf-cover'], ['CMA Forms I to VI', 'doc-cma'], ['DSCR', 'pdf-dscr'], ['Projections', 'pdf-projections'], ['Eligibility', 'doc-eligibility'], ['Estimates', 'doc-estimate'], ['Schedules', 'pdf-schedule']] as const;
/** The camera leaves for the next paper two frames before its name is said. */
export const hops = T.docs.map((f) => f - 3);
export const MACRO = T.matched - 5;
/** The two totals leave the page, and become one. */
export const LIFT = T.exact - 3, MEET = T.rupee, GONE = T.rupeeEnd;

/** Where the merged total stands on the screen, for the act that catches it. */
export const totalSize = (tall: boolean) => (tall ? 196 : 300);
export const Total = ({ size, color }: { size: number; color: string }) => <span style={type(size, color, 700)}>{say(kiran.outlay)}</span>;

export const Papers = () => {
  const { f, tall, w: W, h: H } = useShot();
  if (f <= EDGE || f > GONE) return null;
  const w = tall ? 860 : 960, h = w * PAGE, gapX = tall ? 1500 : 1900;
  const at = (i: number) => ({ x: i * gapX, y: (i % 2 ? 1 : -1) * (tall ? 90 : 130), z: (i % 3) * -160, ry: (i % 2 ? 1 : -1) * (tall ? 11 : 17), rz: (i % 2 ? -1 : 1) * 2.4 });
  /* the part of each page the lens rests on: its strongest figures, never its margin */
  const rest = [-0.12, -0.17, -0.12, -0.17, -0.12, -0.16, tall ? -0.17 : 0.13];
  const view = (i: number): Camera => { const p = at(i); return { x: p.x - (tall ? 0 : 340), y: p.y + rest[i] * h - (tall ? 110 : 0) + (tall ? 40 : 60), z: -p.z + (tall ? 60 : 180), rx: 7, ry: -p.ry * 0.45, rz: -p.rz * 0.5 }; };
  const G = tall ? { w: 1130, x: 7 * gapX, y: 0 } : { w: 1900, x: 7 * gapX, y: 0 }, gh = G.w * PAGE, cost = kiran.spots.totals.cost, means = kiran.spots.totals.means;
  const gy = (0.302 - 0.5) * gh;
  const PUSH = 1.13, cam = travel(f, view(0), [...hops.slice(1).map((n, i) => [n, view(i + 1), snapCam] as [number, Camera, typeof snapCam]),
    [MACRO, { x: G.x, y: gy + (tall ? -30 : 0), z: pushFor(tall ? 0.94 : 1), rx: 9, ry: -5 }, snapCam], [MACRO + 9, { x: G.x, y: gy + (tall ? 20 : 10), z: pushFor(tall ? 1 : PUSH), rx: 0, ry: 0 }, swing]]);
  const now = [...hops, MACRO].filter((n) => f >= n).length - 1, since = f - [...hops, MACRO][Math.max(0, now)], go0 = now > 0 ? Math.exp(-Math.max(0, since - 1) / 3.2) * Math.min(1, since / 1.5) : 0;
  const arrive = go(f, EDGE, EDGE + 13, 90, 0), dim = go(f, LIFT, LIFT + 10, 0, 1), drift = (f - (hops[Math.min(6, now)] ?? 0)) * 0.16;
  const fly = snap(f, LIFT), meet = snap(f, MEET + 2), size = totalSize(tall);
  const spot = (s: typeof cost) => ({ x: ((s.x0 + s.x1) / 2 - 0.5) * G.w * (tall ? 1 : PUSH), y: (((s.y0 + s.y1) / 2 - 0.5) * gh - gy - (tall ? 20 : 10)) * (tall ? 1 : PUSH) });
  const box = snap(f, T.exact - 14);
  return <>
    <Smear x={go0 * 26}><Stage cam={{ ...cam, x: (cam.x ?? 0) + drift, ry: (cam.ry ?? 0) + arrive }}>
      {NAMES.map(([, name], i) => { const p = at(i), far = Math.abs(i - now), blur = far && since > 0 ? Math.min(9, 5 * far) : 0; return Math.abs(i - now) > 1 ? null : <Solid key={name} w={w} h={h} {...p} style={{ borderRadius: 6, overflow: 'hidden', boxShadow: `0 60px 120px -30px rgba(0,0,0,.75), 0 0 90px rgba(80,130,220,.16)`, filter: blur ? `blur(${blur}px) brightness(.75)` : undefined }}><Page name={name} w={w} />
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${i % 2 ? 250 : 110}deg, rgba(9,20,34,0) 55%, rgba(9,20,34,.16) 100%)` }} />{i === now && <Sheen t={go(f, hops[i], hops[i] + 24, 0, 1)} strength={0.4} />}</Solid>; })}
      {now >= 6 && <Solid w={G.w} h={gh} x={G.x} y={G.y} style={{ borderRadius: 8, overflow: 'hidden', opacity: go(f, MEET - 1, GONE - 2, 1, 0), boxShadow: '0 60px 120px -30px rgba(0,0,0,.75)' }}><Page name="pdf-glance" w={G.w} />
        <div style={{ position: 'absolute', inset: 0, background: C.night, opacity: dim * 0.9 }} />
        {f < LIFT + 1 && [cost, means].map((s, i) => <div key={i} style={{ position: 'absolute', left: `calc(${s.x0 * 100}% - 12px)`, top: `calc(${s.y0 * 100}% - 7px)`, width: `calc(${(s.x1 - s.x0) * 100}% + 24px)`, height: `calc(${(s.y1 - s.y0) * 100}% + 14px)`, borderRadius: 10, boxShadow: `0 0 0 ${tall ? 4 : 5}px ${C.cobalt}, 0 0 40px rgba(37,99,235,.5)`, opacity: Math.min(1, box * 2), transform: `scale(${mix(1.5, 1, box)})` }} />)}
      </Solid>}
    </Stage></Smear>
    {/* the paper's name, one for each beat */}
    {now < 7 && now >= 0 && <div style={{ position: 'absolute', left: tall ? 0 : 110, right: 0, top: tall ? 262 : H / 2 - 90, height: tall ? 130 : 180, overflow: 'hidden' }}>
      {[now - 1, now].map((i) => { if (i < 0) return null; const on = i === now ? snap(f, hops[i] + 1) : 1 + snap(f, hops[now] - 1); return <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: tall ? 'center' : 'flex-start', transform: `translateY(${(1 - on) * 105}%)` }}><span style={{ ...type(tall ? (NAMES[i][0].length > 14 ? 102 : 116) : NAMES[i][0].length > 14 ? 80 : 100, '#fff', 700), textShadow: '0 4px 40px rgba(9,20,34,.6)' }}>{say(NAMES[i][0])}</span></div>; })}
    </div>}
    {tall && now === 7 && f < LIFT + 6 && <div style={{ position: 'absolute', left: 0, right: 0, top: tall ? 262 : 92, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - snap(f, MACRO + 4)) * -120 - go(f, LIFT - 2, LIFT + 6, 0, 200, IN)}px)`, opacity: snap(f, MACRO + 4) }}><div style={{ ...glass(60), padding: '16px 38px', ...type(tall ? 50 : 46, '#fff', 600) }}>{say('Cost of project = Means of finance')}</div></div>}
    {/* the two totals, off the page and into one */}
    {f >= LIFT && [cost, means].map((s, i) => { const p = spot(s), from = (s.y1 - s.y0) * gh * 0.82 * (tall ? 1 : PUSH), k = Math.min(1.2, fly), mid = { x: 0, y: (i ? 1 : -1) * size * 0.6, s: size }, x = mix(mix(p.x, mid.x, k), 0, meet), y = mix(mix(p.y, mid.y, k), 0, meet), sz = mix(mix(from, mid.s, k), size, meet);
      const half = sz * 0.54, cut = meet > 0 ? Math.max(0, half - Math.abs(y)) : 0; /* each keeps to its own side of the line they meet on, so two become one and never print over each other */
      return i && meet > 0.99 ? null : <div key={i} style={{ position: 'absolute', left: W / 2, top: H / 2, transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, padding: `${sz * 0.02}px 60px`, clipPath: meet > 0 && meet <= 0.99 ? `inset(${i ? cut : -80}px -80px ${i ? -80 : cut}px)` : undefined, textShadow: `0 0 ${60 * meet}px rgba(80,130,255,.7)` }}><Total size={sz} color="#fff" /></div>; })}
    {f >= MEET && <Ring at={MEET} color="110,155,255" />}
  </>;
};
const snapCam = (f: number, at: number) => snap(f, at);
/** One ring of light, out from the middle of the frame. */
export const Ring = ({ at, color, size = 1500 }: { at: number; color: string; size?: number }) => { const { f, w, h } = useShot(), t = go(f, at, at + 26, 0, 1); return t <= 0 || t >= 1 ? null : <div style={{ position: 'absolute', left: w / 2, top: h / 2, width: size * t, height: size * t, transform: 'translate(-50%, -50%)', borderRadius: '50%', boxShadow: `inset 0 0 ${120 * (1 - t)}px rgba(${color},${0.55 * (1 - t)}), 0 0 0 ${10 * (1 - t)}px rgba(${color},${0.8 * (1 - t)}), 0 0 ${90 * (1 - t)}px rgba(${color},${0.6 * (1 - t)})` }} />; };
