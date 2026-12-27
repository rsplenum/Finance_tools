import type { ReactNode } from 'react';
import { C, card, Crop, go, kiran, lift, mix, PAGE, say, Sheen, snap, Solid, Stage, swing, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { CLEAR } from './5-Cockpit';

/** The sheet comes up from below the frame, the glass stops on the total cost, the total means lights up beside it, and one line says they are the same sum; the line is gone before the night opens out of the glass. */
export const SHOW = CLEAR - 1, COST = SHOW + 6, THROUGH = T.live - 7;
/** The night fills the frame in 10 frames; the formulas' clock starts 6 before that, so their card rises the moment nothing of the sheet is left. */
export const FILLED = 10, INSIDE = THROUGH + FILLED - 6;
const spots = kiran.spots.totals, Y0 = 0.045, DEEP = 90, REST = 24;
const view = (tall: boolean) => { const of = tall ? 1010 : 1500; const y1 = tall ? 0.725 : 0.41; return { of, y1, w: of * 0.94, h: (y1 - Y0) * of * PAGE, y: tall ? -215 : -118, d: tall ? 460 : 330, zoom: tall ? 3.15 : 2.1 }; };
/** A spot on the page, in the frame. */
const on = (s: { x0: number; y0: number; x1: number; y1: number }, tall: boolean) => { const v = view(tall); return { x: ((s.x0 + s.x1) / 2 - 0.5) * v.of, y: v.y - v.h / 2 + ((s.y0 + s.y1) / 2 - Y0) * v.of * PAGE }; };
const lens = (f: number, tall: boolean) => { const at = on(spots.cost, tall), come = swing(f, SHOW + 2) * 0.3 + snap(f, SHOW + 1) * 0.7; return { x: at.x - (tall ? 160 : 900) * (1 - come) + Math.sin(f / 9) * 4, y: at.y + (tall ? 1380 : 700) * (1 - come) }; };
/** Where the glass is seen, the camera at rest: the circle the night opens from. */
export const lensAt = (f: number, tall: boolean) => { const p = lens(f, tall), k = 1600 / (1600 - DEEP - REST); return { x: p.x * k, y: p.y * k }; };

/** One line for both: on a phone the sum stands under its words. It drops away as the night starts to open, so the circle never cuts it. */
const Same = ({ tall }: { tall: boolean }) => {
  const { f } = useShot(), up = snap(f, COST + (tall ? 2 : 0)), off = go(f, THROUGH - 4, THROUGH + 1, 0, 1, (t) => t * t), k = tall ? { w: 960, h: 230, y: 452 } : { w: 1290, h: 100, y: 438 };
  return up <= 0 || off >= 1 ? null : <Solid w={k.w} h={k.h} y={k.y + (1 - up) * 70 + off * 60} z={40} scale={mix(0.86, 1, up)} style={{ borderRadius: 30, background: C.navy, boxShadow: `inset 0 1px 0 rgba(214,230,250,.35), 0 0 ${50 * Math.exp(-Math.max(0, f - COST) / 8)}px rgba(110,155,255,.8), ${lift(0.7)}`, display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: tall ? 16 : 22, opacity: Math.min(1, up * 3) * (1 - off) }}>
    <span style={type(tall ? 54 : 44, C.pale, 600)}>{say('Cost of project = Means of finance')}</span>{!tall && <span style={type(44, C.pale, 600)}>·</span>}<span style={type(tall ? 92 : 58, '#fff', 700)}>{say(kiran.outlay)}</span></Solid>;
};
/** The total means, lit on the page itself. */
const Lit = ({ tall }: { tall: boolean }) => { const { f } = useShot(), v = view(tall), s = spots.means, t = snap(f, COST + 3), pad = v.of * 0.012; return t <= 0 ? null : <div style={{ position: 'absolute', left: s.x0 * v.of - (v.of - v.w) / 2 - pad, top: (s.y0 - Y0) * v.of * PAGE - pad * 0.6, width: (s.x1 - s.x0) * v.of + pad * 2, height: (s.y1 - s.y0) * v.of * PAGE + pad * 1.2, borderRadius: 10, background: 'rgba(37,99,235,.16)', boxShadow: `0 0 0 3.5px ${C.cobalt}, 0 0 0 ${11 * t}px rgba(37,99,235,.16)`, opacity: t }} />; };

export const Loupe = () => {
  const { f, tall } = useShot();
  if (f <= SHOW || f > THROUGH + FILLED) return null;
  const v = view(tall), rise = snap(f, SHOW), p = lens(f, tall), at = on(spots.cost, tall), held = go(f, SHOW + 3, COST, 0, 0.94), big = v.of * v.zoom, r = v.d / 2;
  /* what the glass shows: as it arrives it takes hold of the total, so the whole number stands in its middle */
  const px = mix(p.x, at.x, held) / v.of + 0.5, py = (mix(p.y, at.y, held) - v.y + v.h / 2) / (v.of * PAGE) + Y0;
  return <Stage cam={travel(f, { rx: 10, ry: -7 }, [[SHOW + 2, { rx: 2, ry: -3 }], [COST, { rx: 0, ry: 0, z: REST }]])}>
    <Solid w={v.w} h={v.h} y={v.y + (1 - rise) * (tall ? 1760 : 900)} z={(1 - rise) * -300} rx={(1 - rise) * 30} style={{ ...card(18, 1.2), overflow: 'hidden' }}><div style={{ position: 'absolute', left: -(v.of - v.w) / 2, top: 0 }}><Crop name="pdf-glance" of={v.of} x0={0} x1={1} y0={Y0} y1={v.y1} /></div><Lit tall={tall} /><Sheen t={go(f, SHOW + 4, SHOW + 34, 0, 1)} strength={0.35} /></Solid>
    <Same tall={tall} />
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
