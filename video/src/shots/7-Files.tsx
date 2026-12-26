import type { ReactNode } from 'react';
import { Freeze } from 'remotion';
import { BOTH, C, Crop, cropOf, Day, go, kiran, mix, num, say, Sheen, snap, Solid, Stage, swing, type, useShot } from '../kit';
import { Formulas } from './6-Formulas';

const sheet = kiran.sheet as Record<string, { v: string | number; f?: string }>, show = (r: string) => { const v = sheet[r].v; return typeof v === 'string' ? v : r[1] === '1' && r.endsWith('18') ? v.toFixed(2) : num(v); };
/* the workbook's own cells, set as a spreadsheet shows them */
const Excel = ({ w, h, rows }: { w: number; h: number; rows: number[] }) => {
  const k = w / 560, cell = { borderRight: '1.5px solid #D5DCE3', borderBottom: '1.5px solid #D5DCE3', boxSizing: 'border-box' as const, display: 'flex', alignItems: 'center', height: (h - 62 * k) / rows.length, padding: `0 ${10 * k}px` }, a = w * 0.71, b = w - a - 40 * k;
  return <div style={{ width: w, background: '#fff', fontSize: 21 * k, color: '#22303F', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
    <div style={{ height: 62 * k, background: '#F1F5F3', borderBottom: '1.5px solid #C9D2DB', display: 'flex', alignItems: 'center', gap: 14 * k, padding: `0 ${14 * k}px`, fontSize: 24 * k, fontWeight: 600 }}><span style={{ color: C.muted }}>B20</span><span style={{ color: C.ok }}>{say(sheet.B20.f!)}</span></div>
    {rows.map((r) => { const head = r === 6, bold = [6, 13, 17, 18].includes(r), check = r === 20; return <div key={r} style={{ display: 'flex', fontWeight: bold ? 700 : 500, background: head ? '#1E3A5F' : check ? '#E3F3EC' : r === 13 || r === 17 ? '#EEF2F6' : '#fff', color: head ? '#fff' : check ? C.ok : undefined }}>
      <div style={{ ...cell, width: 40 * k, padding: 0, justifyContent: 'center', background: '#EEF1F4', color: C.muted, fontWeight: 500, fontSize: 17 * k }}>{r}</div><div style={{ ...cell, width: a, overflow: 'hidden' }}>{say(check ? 'Check: cash available (A)' : String(sheet[`A${r}`].v))}</div><div style={{ ...cell, width: b, justifyContent: 'flex-end', fontWeight: bold || check ? 700 : 500 }}>{say(show(`B${r}`))}</div></div>; })}
  </div>;
};
/* narrow at its sides: a shadow that reached the next slab would be cut where the two planes cross */
const SHADOW = '0 26px 34px -26px rgba(20,40,68,.5), 0 60px 64px -48px rgba(20,40,68,.42)';
/* a sheet with a body: its edge is a few layers behind its face */
const Slab = ({ w, h, x, y, at, ry, children, i }: { w: number; h: number; x: number; y: number; at: number; ry: number; children: ReactNode; i: number }) => {
  const { f } = useShot(), up = swing(f, at), bob = Math.sin((f + i * 22) / 26) * 5;
  return <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `translate3d(${x}px, ${y + (1 - up) * 900 + bob}px, ${mix(-500, 0, up)}px) rotateX(${mix(46, 0, up)}deg) rotateY(${mix(ry * 4, ry, up)}deg)` }}>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <Solid key={k} w={w} h={h} z={-22 + k * 3} style={{ borderRadius: 10, background: k % 2 ? '#C9D3DE' : '#B6C3D1', boxShadow: k === 0 ? SHADOW : undefined }} />)}
    <Solid w={w} h={h} style={{ borderRadius: 10, overflow: 'hidden', background: '#fff', boxShadow: 'inset 0 0 0 1px rgba(30,58,95,.14)' }}>{children}<Sheen t={go(f, 34 + i * 9, 66 + i * 9, 0, 1, (t) => t)} strength={0.5} /></Solid>
  </div>;
};
/* the phone's cut of the cover starts below its blank head */
const TOP = 0.115;
const NAMES = [['Print-Ready', 'PDF'], ['Formula-Checked', 'Excel'], ['Editable Word', '(Your Letterhead)']];

export const Files = () => {
  const { f, w, h, tall } = useShot(), open = go(f, 0, 17, 0, 1, BOTH), R = open * Math.hypot(w, h) * 0.56, W = tall ? 900 : 540, hs = tall ? [374, 341, 244] : [664, 664, 664];
  const px = (i: number) => (tall ? 0 : (i - 1) * 600), py = (i: number) => (tall ? [-617, -108, 338][i] : -118);
  const faces = [
    <Crop key="p" name="pdf-cover" of={W} x0={0} y0={tall ? TOP : 0} x1={1} y1={hs[0] / cropOf(W, 0, 0, 1, 1).h + (tall ? TOP : 0)} />,
    <Excel key="x" w={W} h={hs[1]} rows={tall ? [6, 13, 20] : [6, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 20]} />,
    <Crop key="w" name="word-glance" of={W} x0={0} y0={0} x1={1} y1={hs[2] / cropOf(W, 0, 0, 1, 1).h} />,
  ];
  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
    {open < 1 && <Freeze frame={164}><Formulas /></Freeze>}
    <div style={{ position: 'absolute', inset: 0, clipPath: open < 1 ? `circle(${R}px at 50% 50%)` : undefined }}><Day>
      <Stage cam={tall ? { rx: 9 - f * 0.03, ry: -9 + f * 0.13, z: -60 + f * 0.5, y: 30 } : { rx: 7 - f * 0.02, ry: -7 + f * 0.13, z: -90 + f * 0.7, y: 24 }}>
        {faces.map((face, i) => <Slab key={i} i={i} w={W} h={hs[i]} x={px(i)} y={py(i)} at={2 + i * 7} ry={tall ? (i - 1) * 3 : (1 - i) * 9}>{face}</Slab>)}
        {NAMES.map((n, i) => { const on = snap(f, (tall ? 22 : 14) + i * 7); return <Solid key={n[0]} w={W} h={tall ? 70 : 130} x={px(i)} y={py(i) + hs[i] / 2 + (tall ? 74 : 104) + (1 - on) * 60} z={24} style={{ opacity: Math.min(1, on * 1.6), textAlign: tall ? 'left' : 'center', ...type(tall ? 56 : 54, C.navy) }}>{tall ? say(n.join(' ')) : n.map((t) => <div key={t}>{say(t)}</div>)}</Solid>; })}
      </Stage>
    </Day></div>
    {open < 1 && <div style={{ position: 'absolute', left: w / 2 - R, top: h / 2 - R, width: R * 2, height: R * 2, borderRadius: '50%', border: `${mix(22, 3, open)}px solid ${C.okBright}`, boxSizing: 'border-box' }} />}
  </div>;
};
