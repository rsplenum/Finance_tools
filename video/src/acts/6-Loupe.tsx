import type { ReactNode } from 'react';
import { C, card, Crop, go, IN, kiran, lift, mix, PAGE, say, Sheen, snap, Solid, Stage, swing, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { CLEAR } from './5-Cockpit';

/** The sheet comes up, the glass stops on each total, then the camera goes through the glass. */
export const SHOW = CLEAR - 1, COST = SHOW + 9, MEANS = COST + 15, THROUGH = T.live + 1;
const spots = kiran.spots.totals, Y0 = 0.045, Y1 = 0.415;
const view = (tall: boolean) => { const of = tall ? 1010 : 1500; return { of, w: of * 0.94, h: (Y1 - Y0) * of * PAGE, y: tall ? -330 : -96, d: tall ? 400 : 344, zoom: tall ? 3.7 : 2.4 }; };
/** A spot on the page, in the frame. */
const on = (s: { x0: number; y0: number; x1: number; y1: number }, tall: boolean) => { const v = view(tall); return { x: ((s.x0 + s.x1) / 2 - 0.5) * v.of, y: v.y - v.h / 2 + ((s.y0 + s.y1) / 2 - Y0) * v.of * PAGE }; };
const reach = (x: number, tall: boolean) => (tall ? Math.max(-270, Math.min(270, x)) : x);
export const lensAt = (f: number, tall: boolean) => { const a0 = on(spots.cost, tall), b0 = on(spots.means, tall), a = { ...a0, x: reach(a0.x, tall) }, b = { ...b0, x: reach(b0.x, tall) }, t = snap(f, MEANS - 4), come = swing(f, SHOW + 2) * 0.4 + snap(f, SHOW + 2) * 0.6; return { x: mix(mix(a.x - 900, a.x, come), b.x, t) + Math.sin(f / 9) * 4, y: mix(mix(a.y + 700, a.y, come), b.y, t) - Math.sin(t * Math.PI) * 60 }; };

const Chip = ({ at, x, y, label, tall }: { at: number; x: number; y: number; label: string; tall: boolean }) => { const { f } = useShot(), up = snap(f, at); return up <= 0 ? null : <Solid w={tall ? 900 : 660} h={tall ? 122 : 96} x={x} y={y + (1 - up) * 70} z={40} scale={mix(0.86, 1, up)} style={{ borderRadius: 24, background: C.navy, boxShadow: `inset 0 1px 0 rgba(214,230,250,.35), 0 0 ${50 * Math.exp(-(f - at) / 8)}px rgba(110,155,255,.8), ${lift(0.7)}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', opacity: Math.min(1, up * 3) }}><span style={type(tall ? 42 : 34, C.pale, 600)}>{say(label)}</span><span style={type(tall ? 60 : 50, '#fff', 700)}>{say(kiran.outlay)}</span></Solid>; };

export const Loupe = () => {
  const { f, tall } = useShot();
  if (f <= SHOW || f > THROUGH + 14) return null;
  const v = view(tall), rise = snap(f, SHOW), into = go(f, THROUGH - 4, THROUGH + 12, 0, 1, IN), lens = lensAt(f, tall), off = go(f, MEANS - 4, MEANS + 6, 0, 1) * (on(spots.means, tall).x - reach(on(spots.means, tall).x, tall)), px = (lens.x + off) / v.of + 0.5, py = (lens.y - v.y + v.h / 2) / (v.of * PAGE) + Y0, big = v.of * v.zoom, r = v.d / 2;
  return <Stage cam={travel(f, { rx: 10, ry: -7 }, [[SHOW + 2, { rx: 2, ry: -3 }], [MEANS - 6, { rx: 1, ry: 3, z: 20 }], [THROUGH - 5, { x: lens.x, y: lens.y, z: 620, rx: 0, ry: 0 }]])}>
    <Solid w={v.w} h={v.h} y={v.y + (1 - rise) * 900} z={(1 - rise) * -300} rx={(1 - rise) * 30} style={{ ...card(18, 1.2), overflow: 'hidden' }}><div style={{ position: 'absolute', left: -(v.of - v.w) / 2, top: 0 }}><Crop name="pdf-glance" of={v.of} x0={0} x1={1} y0={Y0} y1={Y1} /></div><Sheen t={go(f, SHOW + 4, SHOW + 34, 0, 1)} strength={0.35} /></Solid>
    <Chip at={COST + 1} x={tall ? 0 : -350} y={tall ? 180 : 452} label="Cost of project" tall={tall} /><Chip at={MEANS + 1} x={tall ? 0 : 350} y={tall ? 322 : 452} label="Means of finance" tall={tall} />
    {/* the glass: the page beneath it, larger, inside a rim that bends the light */}
    <Solid w={v.d} h={v.d} x={lens.x} y={lens.y} z={90} style={{ borderRadius: '50%', opacity: 1 - into * 0.2 }}>
      <div style={{ position: 'absolute', inset: -26, borderRadius: '50%', background: 'linear-gradient(150deg, rgba(255,255,255,.75), rgba(190,210,235,.35) 45%, rgba(120,150,190,.5))', boxShadow: `inset 0 2px 3px #fff, inset 0 -3px 8px rgba(30,58,95,.35), 0 40px 70px -20px rgba(9,20,34,.55), 0 12px 24px -8px rgba(9,20,34,.4)`, backdropFilter: 'blur(9px)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#FFFFFA' }}><div style={{ position: 'absolute', left: r - px * big, top: r - py * big * PAGE }}><Crop name="pdf-glance" of={big} x0={0} x1={1} y0={0} y1={0.5} /></div>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset 0 0 46px rgba(30,58,95,.34), inset 0 0 0 3px rgba(30,58,95,.4), inset 0 10px 24px rgba(255,255,255,.8)', background: 'radial-gradient(60% 34% at 34% 12%, rgba(255,255,255,.75), rgba(255,255,255,0))' }} /></div>
    </Solid>
  </Stage>;
};
/** The next scene, opening in a circle over the one that is still there: never two seen through each other. */
export const Reveal = ({ at, from, last = 16, rim, children }: { at: number; from: { x: number; y: number }; last?: number; rim?: boolean; children: ReactNode }) => {
  const { f, w, h } = useShot(), t = go(f, at, at + last, 0, 1, (x) => x * x * (3 - 2 * x)), r = t * Math.hypot(w, h) * 0.62 + 30, x = w / 2 + from.x * (1 - t), y = h / 2 + from.y * (1 - t);
  return f <= at ? null : <><div style={{ position: 'absolute', inset: 0, clipPath: t < 1 ? `circle(${r}px at ${x}px ${y}px)` : undefined }}>{children}</div>{rim && t < 1 && <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', boxShadow: '0 0 0 16px rgba(214,228,245,.55), inset 0 0 0 3px rgba(255,255,255,.7)' }} />}</>;
};
