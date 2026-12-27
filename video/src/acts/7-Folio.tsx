import type { ReactNode } from 'react';
import { C, glass, go, IN, kiran, Mark, mix, num, PAGE, Page, say, SHEET, Sheen, snap, Solid, Stage, swing, Tick, travel, type, useShot, type Camera } from '../kit';
import { T } from '../timing';
import { cardSize, CLOSED, ZeroCard } from './6-Formulas';

/** The cover opens, the second leaf stands, the second leaf lands; then both fold home and the card goes into a tab. */
export const COVER = T.pdf - 4, STAND = T.excel - 5, LANDS = T.word - 13, HEAD = T.word, HOME = T.wordEnd + 1, PACKED = HOME + 14;
const cell = kiran.sheet as Record<string, { v: string | number }>;

const Label = ({ text, under, at }: { text: string; under?: string; at: number }) => { const { f, tall } = useShot(), on = snap(f, at); return <div style={{ position: 'absolute', left: 0, right: 0, ...(tall ? { bottom: 0, height: 104, background: 'linear-gradient(0deg, rgba(9,20,34,.97), rgba(15,32,54,.95))' } : { top: 'calc(100% + 18px)', height: 124 }), display: 'flex', alignItems: tall ? 'center' : 'flex-start', justifyContent: 'center', overflow: 'hidden' }}><span style={{ ...type(tall ? 56 : 50, tall ? '#fff' : C.ink, 700), display: 'block', textAlign: 'center', transform: `translateY(${(1 - on) * 320}%)`, opacity: tall ? 1 : go(f, HOME, HOME + 5, 1, 0) }}>{say(tall && under ? `${text} ${under}` : text)}{!tall && under && <span style={{ ...type(38, C.cobalt, 600), display: 'block', marginTop: 6 }}>{say(under)}</span>}</span></div>; };
const Leaf = ({ children, label, under, at, sheen, clip = true }: { children: ReactNode; label: string; under?: string; at: number; sheen: number; clip?: boolean }) => { const { f } = useShot(); return <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden' }}>
  <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: clip ? 'hidden' : 'visible', background: SHEET, boxShadow: '0 50px 90px -34px rgba(0,0,0,.75)' }}>{children}<Sheen t={go(f, sheen, sheen + 26, 0, 1)} strength={0.5} /></div><Label text={label} under={under} at={at} /></div>; };

const Excel = ({ w, tall }: { w: number; tall: boolean }) => {
  const { f } = useShot(), rows = tall ? [17, 18, 21, 22] : [15, 17, 18, 19, 20, 21, 22, 24, 25, 26, 31], rh = tall ? 66 : 58, top = tall ? 72 : 100;
  return <div style={{ position: 'absolute', inset: 0, background: '#fff', color: C.ink }}>
    <div style={{ height: top, background: '#0E7A4F', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 14 }}><span style={{ ...type(tall ? 32 : 27, 'rgba(255,255,255,.75)', 600), fontStyle: 'italic' }}>fx</span><span style={type(tall ? 32 : 26, '#fff', 600)}>{say('=ROUND(B22-SUM(B17:B21),0)')}</span></div>
    {rows.map((r, i) => { const total = r === 22 || r === 26, head = r === 15, check = r === 31, v = cell[`B${r}`].v; return <div key={r} style={{ height: rh, display: 'flex', alignItems: 'stretch', borderBottom: '1.5px solid #D5DEE8', background: head ? '#E4ECF5' : check ? 'rgba(16,185,129,.16)' : total ? '#F1F5FA' : undefined }}>
      <span style={{ width: tall ? 66 : 48, background: '#EEF2F7', borderRight: '1.5px solid #D5DEE8', display: 'flex', alignItems: 'center', justifyContent: 'center', ...type(20, '#6A7C92', 500) }}>{r}</span>
      <span style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '0 14px', overflow: 'hidden', ...type(tall ? 30 : 22, C.ink, total || head || check ? 700 : 500) }}>{say(check ? 'Check' : String(cell[`A${r}`].v).replace(/ \(.*/, ''))}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', ...type(tall ? 32 : 24, C.ink, total || head || check ? 700 : 500) }}>{typeof v === 'number' ? num(v) : say(v)}{check && <span style={{ transform: `scale(${snap(f, T.excel + 14)})` }}><Tick size={28} width={3.4} /></span>}</span></div>; })}
    <div style={{ position: 'absolute', width: w, height: 0 }} /></div>;
};
/** The Word copy, with the place its owner's letterhead takes. */
const Word = ({ w, tall }: { w: number; tall: boolean }) => {
  const { f } = useShot(), on = snap(f, HEAD), hh = tall ? 116 : 122;
  return <div style={{ position: 'absolute', inset: 0, background: '#fff' }}>
    <div style={{ position: 'absolute', left: 0, top: hh - w * PAGE * 0.052 }}><Page name="word-glance" w={w} style={{ background: '#fff' }} /></div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: hh, background: '#fff' }}><div style={{ position: 'absolute', left: tall ? 32 : 26, right: tall ? 32 : 26, bottom: 6, height: 1.5, background: C.line }} /><div style={{ position: 'absolute', inset: tall ? '16px 32px 14px' : '18px 26px 16px', borderRadius: 10, background: C.navy, transform: `translateX(${(1 - on) * 115}%)`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 26px', boxShadow: '0 14px 26px -12px rgba(9,20,34,.6)' }}><span style={{ width: tall ? 48 : 46, height: tall ? 48 : 46, borderRadius: 60, border: '3px solid #fff', boxSizing: 'border-box', background: C.cobalt, flex: 'none' }} /><span style={type(tall ? 48 : 42, '#fff', 700)}>{say('Your letterhead')}</span></div></div>
  </div>;
};
const Back = () => <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', ...glass(14), background: 'linear-gradient(158deg, #1D3A5E 0%, #14283F 42%, #0C1A2D 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Mark size={120} /></div>;

export const Folio = () => {
  const { f, tall } = useShot();
  if (f <= CLOSED || f > PACKED) return null;
  const { w, h } = cardSize(tall), rest = tall ? 16 : 22;
  /* a flap's turn: 180 shut over the middle leaf, `rest` open and still angled to the light */
  const homeA = go(f, HOME, HOME + 9, 0, 1, IN), homeB = go(f, HOME + 5, HOME + 15, 0, 1, IN);
  const left = mix(mix(180, rest, swing2(f, COVER)), 180, homeB), stand = snap(f, STAND), land = swing2(f, LANDS), right = mix(mix(mix(178.5, (tall ? 52 : 58) - Math.max(0, f - STAND) * 0.2, stand), rest, land), 178.5, homeA);
  const cams: [number, Camera, ((f: number, at: number) => number)?][] = tall
    ? [[COVER, { y: -h * 0.42, z: 40, rx: -3, ry: 4 }], [STAND - 2, { y: h * 0.06, z: -60, rx: 4, ry: -4 }], [LANDS - 2, { y: h * 0.12 + 100, z: -20, rx: 6, ry: 3 }], [HEAD, { y: 120, z: -10, rx: 0, ry: -3 }], [HOME, { z: 0 }, snap]]
    : [[COVER, { x: -w * 0.5, y: 46, z: -50, ry: 8, rx: 2 }], [STAND - 2, { x: 0, y: 48, z: -210, ry: -5, rx: 2 }], [LANDS - 2, { x: w * 0.08, y: 50, z: -110, ry: -7, rx: 2 }], [HEAD, { x: 0, y: 50, z: -80, ry: 0, rx: 3 }], [HOME, { z: 0 }, snap]];
  const flap = (which: 'a' | 'b', turn: number, back: ReactNode, inside: ReactNode) => {
    const first = which === 'a', axis = tall ? 'X' : 'Y', sign = tall ? (first ? -1 : 1) : first ? 1 : -1;
    /* the inside faces the lens when the flap lies open; shut, the back does */
    return <div style={{ position: 'absolute', left: tall ? -w / 2 : first ? -w * 1.5 : w / 2, top: tall ? (first ? -h * 1.5 : h / 2) : -h / 2, width: w, height: h, transformStyle: 'preserve-3d', transformOrigin: tall ? (first ? '50% 100%' : '50% 0%') : first ? '100% 50%' : '0% 50%', transform: `translateZ(${first ? 3 : 1.5}px) rotate${axis}(${sign * turn}deg)` }}>
      {inside}<div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: `rotate${axis}(180deg)`, transformStyle: 'flat' }}>{back}</div></div>;
  };
  const pageW = w;
  return <Stage cam={travel(f, {}, cams)} float={go(f, HOME, PACKED - 2, 1, 0)}>
    <Solid w={w} h={h} style={{ transformStyle: 'preserve-3d', visibility: left > 179 ? 'hidden' : 'visible' }}><Leaf label="Formula-Checked Excel" at={T.excel} sheen={T.excel}><Excel w={w} tall={tall} /></Leaf></Solid>
    {flap('b', right, left > 179 ? null : <Back />, <Leaf label="Word File" under="(Your Letterhead)" at={T.word} sheen={T.word + 4}><Word w={pageW} tall={tall} /></Leaf>)}
    {flap('a', left, <ZeroCard />, <Leaf label="Print-Ready PDF" at={T.pdf + 3} sheen={T.pdf + 8}><div style={{ position: 'absolute', left: 0, top: tall ? -w * PAGE * 0.132 : 0 }}><Page name="pdf-cover" w={w} /></div></Leaf>)}
  </Stage>;
};
const swing2 = (f: number, at: number) => Math.min(1.04, swing(f, at) * 0.35 + snap(f, at) * 0.65);
