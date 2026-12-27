import type { ReactNode } from 'react';
import { C, card, Crop, go, kiran, lift, mix, PAGE, say, Sheen, snap, Solid, Stage, swing, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { CLEAR } from './5-Cockpit';

/** The sheet comes up from below the frame, the glass stops on the total and holds it while the one that matches it lights up below, then the night opens out of the glass. */
export const SHOW = CLEAR - 1, COST = SHOW + 9, MEANS = COST + 18, THROUGH = T.live - 7;
/** The night fills the frame in 10 frames; the formulas' clock starts 6 before that, so their card rises the moment nothing of the sheet is left. */
export const FILLED = 10, INSIDE = THROUGH + FILLED - 6;
const spots = kiran.spots.totals, Y0 = 0.045, Y1 = 0.415, DEEP = 90, REST = 24;
const view = (tall: boolean) => { const of = tall ? 1010 : 1500; return { of, w: of * 0.94, h: (Y1 - Y0) * of * PAGE, y: tall ? -330 : -96, d: tall ? 430 : 384, zoom: tall ? 3.15 : 2.1 }; };
/** A spot on the page, in the frame. */
const on = (s: { x0: number; y0: number; x1: number; y1: number }, tall: boolean) => { const v = view(tall); return { x: ((s.x0 + s.x1) / 2 - 0.5) * v.of, y: v.y - v.h / 2 + ((s.y0 + s.y1) / 2 - Y0) * v.of * PAGE }; };
const lens = (f: number, tall: boolean) => { const at = on(spots.cost, tall), come = swing(f, SHOW + 2) * 0.3 + snap(f, SHOW + 1) * 0.7; return { x: at.x - (tall ? 160 : 900) * (1 - come) + Math.sin(f / 9) * 4, y: at.y + (tall ? 1380 : 700) * (1 - come) }; };
/** Where the glass is seen, the camera at rest: the circle the night opens from. */
export const lensAt = (f: number, tall: boolean) => { const p = lens(f, tall), k = 1600 / (1600 - DEEP - REST); return { x: p.x * k, y: p.y * k }; };

const Chip = ({ at, x, y, label, tall }: { at: number; x: number; y: number; label: string; tall: boolean }) => { const { f } = useShot(), up = snap(f, at); return up <= 0 ? null : <Solid w={tall ? 900 : 660} h={tall ? 122 : 96} x={x} y={y + (1 - up) * 70} z={40} scale={mix(0.86, 1, up)} style={{ borderRadius: 24, background: C.navy, boxShadow: `inset 0 1px 0 rgba(214,230,250,.35), 0 0 ${50 * Math.exp(-(f - at) / 8)}px rgba(110,155,255,.8), ${lift(0.7)}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', opacity: Math.min(1, up * 3) }}><span style={type(tall ? 42 : 34, C.pale, 600)}>{say(label)}</span><span style={type(tall ? 60 : 50, '#fff', 700)}>{say(kiran.outlay)}</span></Solid>; };

export const Loupe = () => {
  const { f, tall } = useShot();
  if (f <= SHOW || f > THROUGH + FILLED) return null;
  const v = view(tall), rise = snap(f, SHOW), p = lens(f, tall), at = on(spots.cost, tall), held = go(f, SHOW + 3, COST, 0, 0.94), big = v.of * v.zoom, r = v.d / 2;
  /* what the glass shows: as it arrives it takes hold of the total, so the whole number stands in its middle */
  const px = mix(p.x, at.x, held) / v.of + 0.5, py = (mix(p.y, at.y, held) - v.y + v.h / 2) / (v.of * PAGE) + Y0;
  return <Stage cam={travel(f, { rx: 10, ry: -7 }, [[SHOW + 2, { rx: 2, ry: -3 }], [COST, { rx: 0, ry: 0, z: REST }]])}>
    <Solid w={v.w} h={v.h} y={v.y + (1 - rise) * (tall ? 1760 : 900)} z={(1 - rise) * -300} rx={(1 - rise) * 30} style={{ ...card(18, 1.2), overflow: 'hidden' }}><div style={{ position: 'absolute', left: -(v.of - v.w) / 2, top: 0 }}><Crop name="pdf-glance" of={v.of} x0={0} x1={1} y0={Y0} y1={Y1} /></div><Sheen t={go(f, SHOW + 4, SHOW + 34, 0, 1)} strength={0.35} /></Solid>
    <Chip at={COST + 1} x={tall ? 0 : -350} y={tall ? 180 : 452} label="Cost of project" tall={tall} /><Chip at={MEANS + 1} x={tall ? 0 : 350} y={tall ? 322 : 452} label="Means of finance" tall={tall} />
    {/* the glass: the page beneath it, larger, inside a rim that bends the light */}
    <Solid w={v.d} h={v.d} x={p.x} y={p.y} z={DEEP} style={{ borderRadius: '50%' }}>
      <div style={{ position: 'absolute', inset: -26, borderRadius: '50%', background: 'linear-gradient(150deg, rgba(255,255,255,.75), rgba(190,210,235,.35) 45%, rgba(120,150,190,.5))', boxShadow: `inset 0 2px 3px #fff, inset 0 -3px 8px rgba(30,58,95,.35), 0 40px 70px -20px rgba(9,20,34,.55), 0 12px 24px -8px rgba(9,20,34,.4)`, backdropFilter: 'blur(9px)' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: '#FFFFFA' }}><div style={{ position: 'absolute', left: r - px * big, top: r - py * big * PAGE }}><Crop name="pdf-glance" of={big} x0={0} x1={1} y0={0} y1={0.5} /></div>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset 0 0 46px rgba(30,58,95,.34), inset 0 0 0 3px rgba(30,58,95,.4), inset 0 10px 24px rgba(255,255,255,.8)', background: 'radial-gradient(60% 34% at 34% 12%, rgba(255,255,255,.75), rgba(255,255,255,0))' }} /></div>
    </Solid>
  </Stage>;
};
/** The next scene, opening in a circle over the one that is still there: never two seen through each other. */
export const Reveal = ({ at, from, last = 16, first = 30, children }: { at: number; from: { x: number; y: number }; last?: number; first?: number; children: ReactNode }) => {
  const { f, w, h } = useShot(), t = go(f, at, at + last, 0, 1, (x) => x * x * (3 - 2 * x)), r = t * Math.hypot(w, h) * 0.62 + first, x = w / 2 + from.x * (1 - t), y = h / 2 + from.y * (1 - t);
  return f <= at ? null : <><div style={{ position: 'absolute', inset: 0, clipPath: t < 1 ? `circle(${r}px at ${x}px ${y}px)` : undefined }}>{children}</div></>;
};
