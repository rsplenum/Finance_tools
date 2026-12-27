import type { ReactNode } from 'react';
import { BOTH, C, glass, go, IN, kiran, mix, num, OUT, PAGE, Page, say, SHEET, Sheen, snap, Solid, Stage, swing, Tick, travel, type, useShot, type Camera } from '../kit';
import { Logo } from '../brand/Logo';
import { T } from '../timing';
import { cardSize, CLOSED, ZeroCard } from './6-Formulas';

/** The cover opens, the second leaf stands, the second leaf lands; then both fold home and the card goes into a tab. */
export const COVER = T.pdf - 4, STAND = T.excel - 5, LANDS = T.word - 13, HEAD = T.word - 3, HOME = T.wordEnd + 2, PACKED = HOME + 12;
const cell = kiran.sheet as Record<string, { v: string | number }>;

const Label = ({ text, under, at }: { text: string; under?: string; at: number }) => { const { f } = useShot(), on = snap(f, at); return <div style={{ position: 'absolute', left: 0, right: 0, top: 'calc(100% + 18px)', height: 124, display: 'flex', justifyContent: 'center', overflow: 'hidden' }}><span style={{ ...type(50, C.ink, 700), display: 'block', textAlign: 'center', transform: `translateY(${(1 - on) * 320}%)`, opacity: go(f, HOME, HOME + 5, 1, 0) }}>{say(text)}{under && <span style={{ ...type(38, C.cobalt, 600), display: 'block', marginTop: 6 }}>{say(under)}</span>}</span></div>; };
const Leaf = ({ children, label, under, at, sheen, clip = true }: { children: ReactNode; label: string; under?: string; at: number; sheen: number; clip?: boolean }) => { const { f } = useShot(); return <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden' }}>
  <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: clip ? 'hidden' : 'visible', background: SHEET, boxShadow: '0 50px 90px -34px rgba(0,0,0,.75)' }}>{children}<Sheen t={go(f, sheen, sheen + 26, 0, 1)} strength={0.5} /></div><Label text={label} under={under} at={at} /></div>; };

const Excel = ({ w, tall }: { w: number; tall: boolean }) => {
  const { f } = useShot(), rows = tall ? [17, 18, 22] : [15, 17, 18, 19, 20, 21, 22, 24, 25, 26, 31], rh = tall ? 74 : 58, top = tall ? 76 : 100;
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
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: hh, background: '#fff' }}><div style={{ position: 'absolute', left: tall ? 32 : 26, right: tall ? 32 : 26, bottom: 6, height: 1.5, background: C.line }} /><div style={{ position: 'absolute', inset: tall ? '16px 32px 14px' : '18px 26px 16px', borderRadius: 10, background: C.navy, transform: `translateX(${(1 - on) * 115}%)`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 26px', boxShadow: '0 14px 26px -12px rgba(9,20,34,.6)' }}><span style={{ width: tall ? 48 : 46, height: tall ? 48 : 46, borderRadius: 60, border: '3px solid #fff', boxSizing: 'border-box', background: C.cobalt, flex: 'none' }} /><span style={type(tall ? 48 : 42, '#fff', 700)}>{say('Your Letterhead')}</span></div></div>
  </div>;
};
const Back = () => <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', ...glass(14), background: 'linear-gradient(158deg, #1D3A5E 0%, #14283F 42%, #0C1A2D 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Logo theme="dark" size={150} /></div>;

/** What each file is, as its own small sheet. */
const FileMark = ({ color }: { color: string }) => <svg width={46} height={56} viewBox="0 0 46 56" style={{ flex: 'none', display: 'block' }}><path d="M7 0H29L46 17V49a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Z" fill={color} /><path d="M29 0L46 17H34a5 5 0 0 1-5-5Z" fill="rgba(255,255,255,.45)" /><path d="M11 29H35M11 40H27" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" /></svg>;
/** The phone's three files: whole cards, each dealt off the foot of the one before and laid a step in front of it. */
const FILE = { h: 512, head: 104, step: 414, y: -94 };
const Cascade = () => {
  const { f } = useShot(), { w, h } = cardSize(true), home = go(f, HOME, HOME + 8, 0, 1, OUT), over = go(f, HOME + 2, PACKED, 0, 180, BOTH), turn = go(f, COVER, COVER + 13, 180, 0, OUT) + over;
  const two = swing2(f, STAND), three = swing2(f, LANDS), files = [
    { t: 'Print-Ready PDF', color: C.navy, at: COVER, on: 1, body: <div style={{ position: 'absolute', left: 0, top: -w * PAGE * 0.142 }}><Page name="pdf-cover" w={w} /></div> },
    { t: 'Formula-Checked Excel', color: '#0E7A4F', at: STAND, on: two, body: <Excel w={w} tall /> },
    { t: 'Word File (Your Letterhead)', color: C.cobalt, at: LANDS, on: three, body: <Word w={w} tall /> }];
  const spread = two + three, sheet = (i: number) => { const back = spread - i; return { y: mix(FILE.y + (i - spread / 2) * FILE.step, 0, home), x: mix(back * 13 - spread * 6.5 - 22, 0, home), k: mix(0.96 - 0.02 * Math.max(0, back), 1, home) }; };
  return <Stage cam={travel(f, {}, [[COVER, { rx: -2, ry: 4 }], [STAND, { rx: 2, ry: -3 }], [LANDS, { rx: 1, ry: 2.5 }], [HEAD, { ry: -1.5 }], [HOME, {}, snap]])} float={go(f, HOME, PACKED - 2, 1, 0)}>
    {/* solid while it turns over; flat while the files are dealt, so each is always wholly in front of the one before */}
    <div style={{ position: 'absolute', transformStyle: turn === 0 ? 'flat' : 'preserve-3d', transform: `rotateX(${turn}deg)` }}>
      {files.map((c, i) => { if (c.on <= 0) return null; const s = sheet(i), ch = mix(FILE.h, h, home), deal = i ? 1 - Math.min(1, c.on) : 0; return <Solid key={c.t} w={w} h={ch} x={s.x} y={s.y} z={turn === 0 ? 0 : i * 2 - 4} scale={s.k} style={{ ...(deal > 0 && { transform: `perspective(1600px) translate3d(${s.x}px, ${s.y - deal * 30}px, 0) rotateX(${deal * -88}deg) scale(${s.k})` }), transformOrigin: i ? '50% 0%' : '50% 50%', backfaceVisibility: 'hidden', borderRadius: 30, overflow: 'hidden', background: '#fff', boxShadow: `0 0 0 1.5px rgba(9,20,34,.09), 0 -14px 34px -14px rgba(9,20,34,${i ? 0.34 : 0}), 0 6px 12px -4px rgba(9,20,34,.16), 0 44px 70px -28px rgba(9,20,34,.42)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: FILE.head, bottom: 0, overflow: 'hidden', background: SHEET }}>{c.body}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: FILE.head, display: 'flex', alignItems: 'center', gap: 24, padding: '0 36px', background: '#fff', borderBottom: `1.5px solid ${C.line}`, boxSizing: 'border-box' }}><FileMark color={c.color} /><span style={type(53, C.ink, 700)}>{say(c.t)}</span></div>
        <Sheen t={go(f, c.at + 6, c.at + 32, 0, 1)} strength={0.4} /></Solid>; })}
      <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, backfaceVisibility: 'hidden', transform: 'translateZ(-14px) rotateX(180deg)', visibility: turn > 89 ? 'visible' : 'hidden' }}><ZeroCard /></div>
    </div>
  </Stage>;
};

export const Folio = () => { const { f, tall } = useShot(); return f <= CLOSED || f > PACKED ? null : tall ? <Cascade /> : <Triptych />; };
const Triptych = () => {
  const { f } = useShot(), { w, h } = cardSize(false), rest = 22;
  /* a flap's turn: 180 shut over the middle leaf, `rest` open and still angled to the light */
  const homeA = go(f, HOME, HOME + 9, 0, 1, IN), homeB = go(f, HOME + 5, HOME + 15, 0, 1, IN);
  const left = mix(mix(180, rest, swing2(f, COVER)), 180, homeB), stand = snap(f, STAND), land = swing2(f, LANDS), right = mix(mix(mix(178.5, 58 - Math.max(0, f - STAND) * 0.2, stand), rest, land), 178.5, homeA);
  /* the three stand high enough for their names to have the frame's foot to themselves, and are still by the last words */
  const cams: [number, Camera, ((f: number, at: number) => number)?][] = [[COVER, { x: -w * 0.5, y: 74, z: -60, ry: 8, rx: 2 }], [STAND - 2, { x: 0, y: 76, z: -170, ry: -5, rx: 2 }], [LANDS - 2, { x: w * 0.08, y: 78, z: -150, ry: -5, rx: 2 }], [HEAD - 4, { x: 0, y: 78, z: -160, ry: 0, rx: 2 }], [HOME, { z: 0 }, snap]];
  const flap = (which: 'a' | 'b', turn: number, back: ReactNode, inside: ReactNode) => {
    const first = which === 'a', sign = first ? 1 : -1;
    /* the inside faces the lens when the flap lies open; shut, the back does */
    return <div style={{ position: 'absolute', left: first ? -w * 1.5 : w / 2, top: -h / 2, width: w, height: h, transformStyle: 'preserve-3d', transformOrigin: first ? '100% 50%' : '0% 50%', transform: `translateZ(${first ? 3 : 1.5}px) rotateY(${sign * turn}deg)` }}>
      {inside}<div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', transformStyle: 'flat' }}>{back}</div></div>;
  };
  /* a leaf comes half a page nearer as it swings past the lens: the folio leans back by as much, so it stays in the frame */
  const past = (turn: number) => 270 * Math.max(0, (Math.sin((turn * Math.PI) / 180) - 0.375) / 0.625), cam = travel(f, {}, cams);
  return <Stage cam={{ ...cam, z: (cam.z ?? 0) - Math.max(past(left), past(right)) }} float={go(f, HOME, PACKED - 2, 1, 0)}>
    <Solid w={w} h={h} style={{ transformStyle: 'preserve-3d', visibility: left > 179 ? 'hidden' : 'visible' }}><Leaf label="Formula-Checked Excel" at={T.excel} sheen={T.excel}><Excel w={w} tall={false} /></Leaf></Solid>
    {flap('b', right, left > 179 ? null : <Back />, <Leaf label="Word File" under="(Your Letterhead)" at={T.word} sheen={T.word + 4}><Word w={w} tall={false} /></Leaf>)}
    {flap('a', left, <ZeroCard />, <Leaf label="Print-Ready PDF" at={T.pdf + 3} sheen={T.pdf + 8}><div style={{ position: 'absolute', left: 0, top: 0 }}><Page name="pdf-cover" w={w} /></div></Leaf>)}
  </Stage>;
};
const swing2 = (f: number, at: number) => Math.min(1.04, swing(f, at) * 0.35 + snap(f, at) * 0.65);
