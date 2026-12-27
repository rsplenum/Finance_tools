import type { ReactNode } from 'react';
import { BOTH, C, glass, go, IN, kiran, mix, num, OUT, PAGE, Page, say, SHEET, Sheen, snap, Solid, Stage, swing, Tick, travel, type, useShot, type Camera } from '../kit';
import { Logo } from '../brand/Logo';
import { T } from '../timing';
import { cardSize, CLOSED, ZeroCard } from './6-Formulas';

/** The cover opens, the second leaf stands, the second leaf lands; then both fold home and the card goes into a tab. */
export const COVER = T.pdf - 4, STAND = T.excel - 5, LANDS = T.word - 13, HEAD = T.word - 3, HOME = T.wordEnd + 2, PACKED = HOME + 12;
const cell = kiran.sheet as Record<string, { v: string | number; f?: string }>, CHECK = cell[kiran.check].f!;

const Label = ({ text, under, at }: { text: string; under?: string; at: number }) => { const { f } = useShot(), on = snap(f, at); return <div style={{ position: 'absolute', left: 0, right: 0, top: 'calc(100% + 18px)', height: 124, display: 'flex', justifyContent: 'center', overflow: 'hidden' }}><span style={{ ...type(50, C.ink, 700), display: 'block', textAlign: 'center', transform: `translateY(${(1 - on) * 320}%)`, opacity: go(f, HOME, HOME + 5, 1, 0) }}>{say(text)}{under && <span style={{ ...type(38, C.cobalt, 600), display: 'block', marginTop: 6 }}>{say(under)}</span>}</span></div>; };
const Leaf = ({ children, label, under, at, sheen, clip = true }: { children: ReactNode; label: string; under?: string; at: number; sheen: number; clip?: boolean }) => { const { f } = useShot(); return <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden' }}>
  <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: clip ? 'hidden' : 'visible', background: SHEET, boxShadow: '0 50px 90px -34px rgba(0,0,0,.75)' }}>{children}<Sheen t={go(f, sheen, sheen + 26, 0, 1)} strength={0.5} /></div><Label text={label} under={under} at={at} /></div>; };

const Excel = ({ w, tall }: { w: number; tall: boolean }) => {
  const { f } = useShot(), rows = [15, 17, 18, 19, 20, 21, 22, 24, 25, 26, 31], top = tall ? 116 : 100, rh = tall ? (w * PAGE - top) / rows.length : 58;
  return <div style={{ position: 'absolute', inset: 0, background: '#fff', color: C.ink }}>
    <div style={{ height: top, background: '#0E7A4F', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 14 }}><span style={{ ...type(tall ? 44 : 27, 'rgba(255,255,255,.75)', 600), fontStyle: 'italic' }}>fx</span><span style={type(tall ? 45 : 26, '#fff', 600)}>{say(CHECK)}</span></div>
    {rows.map((r, i) => { const total = r === 22 || r === 26, head = r === 15, check = r === 31, v = cell[`B${r}`].v; return <div key={r} style={{ height: rh, display: 'flex', alignItems: 'stretch', borderBottom: '1.5px solid #D5DEE8', background: head ? '#E4ECF5' : check ? 'rgba(16,185,129,.16)' : total ? '#F1F5FA' : undefined }}>
      <span style={{ width: tall ? 82 : 48, background: '#EEF2F7', borderRight: '1.5px solid #D5DEE8', display: 'flex', alignItems: 'center', justifyContent: 'center', ...type(tall ? 32 : 20, '#6A7C92', 500) }}>{r}</span>
      <span style={{ flex: 1, display: 'flex', alignItems: 'center', padding: tall ? '0 22px' : '0 14px', overflow: 'hidden', ...type(tall ? 40 : 22, C.ink, total || head || check ? 700 : 500) }}>{say(check ? 'Check' : String(cell[`A${r}`].v).replace(/ \(.*/, ''))}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, padding: tall ? '0 26px' : '0 16px', ...type(tall ? 43 : 24, C.ink, total || head || check ? 700 : 500) }}>{typeof v === 'number' ? num(v) : say(v)}{check && <span style={{ transform: `scale(${snap(f, T.excel - 1)})` }}><Tick size={tall ? 46 : 28} width={3.4} /></span>}</span></div>; })}
    <div style={{ position: 'absolute', width: w, height: 0 }} /></div>;
};
/** The Word copy, with the place its owner's letterhead takes. */
const Word = ({ w, tall }: { w: number; tall: boolean }) => {
  const { f } = useShot(), on = snap(f, HEAD), hh = tall ? 158 : 122, of = tall ? w * 1.07 : w; // on a phone its margins go, so its table reads
  return <div style={{ position: 'absolute', inset: 0, background: '#fff' }}>
    <div style={{ position: 'absolute', left: (w - of) / 2, top: hh - of * PAGE * 0.052 }}><Page name="word-glance" w={of} style={{ background: '#fff' }} /></div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: hh, background: '#fff' }}><div style={{ position: 'absolute', left: tall ? 32 : 26, right: tall ? 32 : 26, bottom: 6, height: 1.5, background: C.line }} /><div style={{ position: 'absolute', inset: tall ? '22px 32px 18px' : '18px 26px 16px', borderRadius: 10, background: C.navy, transform: `translateX(${(1 - on) * 115}%)`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 26px', boxShadow: '0 14px 26px -12px rgba(9,20,34,.6)' }}><span style={{ width: tall ? 60 : 46, height: tall ? 60 : 46, borderRadius: 60, border: '3px solid #fff', boxSizing: 'border-box', background: C.cobalt, flex: 'none' }} /><span style={type(tall ? 58 : 42, '#fff', 700)}>{say('Your Letterhead')}</span></div></div>
  </div>;
};
const Back = () => <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', ...glass(14), background: 'linear-gradient(158deg, #1D3A5E 0%, #14283F 42%, #0C1A2D 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Logo theme="dark" size={150} /></div>;

/** What each file is, as its own small sheet. */
const FileMark = ({ color }: { color: string }) => <svg width={46} height={56} viewBox="0 0 46 56" style={{ flex: 'none', display: 'block' }}><path d="M7 0H29L46 17V49a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Z" fill={color} /><path d="M29 0L46 17H34a5 5 0 0 1-5-5Z" fill="rgba(255,255,255,.45)" /><path d="M11 29H35M11 40H27" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" /></svg>;
/** The phone's three files: whole pages, each with its name over it, in a deck. The new one comes up in front; the ones before step back and up, their names still read. */
const DECK = { head: 96, step: 118, y: -36 };
const Deck = () => {
  const { f } = useShot(), { w, h } = cardSize(true), home = go(f, HOME, HOME + 8, 0, 1, OUT), over = go(f, HOME + 2, PACKED, 0, 180, BOTH), turn = go(f, COVER, COVER + 13, 180, 0, OUT) + over, placed = snap(f, COVER) * (1 - home);
  const two = swing2(f, STAND), three = swing2(f, LANDS), spread = two + three, first = DECK.y - (h + spread * DECK.step) / 2;
  const files = [
    { t: 'Print-Ready PDF', color: C.navy, at: COVER, on: 1, body: <Page name="pdf-cover" w={w} /> },
    { t: 'Formula-Checked Excel', color: '#0E7A4F', at: STAND, on: two, body: <Excel w={w} tall /> },
    { t: 'Word File · Your Letterhead', color: C.cobalt, at: LANDS, on: three, body: <Word w={w} tall /> }];
  /* the page is taller than the lens is far from it: as it turns over, the deck leans back to keep its edge in the frame */
  const lean = 760 * Math.sin((turn * Math.PI) / 180);
  const cam = travel(f, {}, [[COVER, { rx: 1, ry: 5 }], [STAND, { rx: 3, ry: -4 }], [LANDS, { rx: 3, ry: 4 }], [HEAD + 6, { rx: 2, ry: -2 }], [HOME, {}, snap]]);
  return <Stage cam={{ ...cam, z: (cam.z ?? 0) - Math.max(0, lean) }} float={go(f, HOME, PACKED - 2, 1, 0)}>
    <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `rotateX(${turn}deg)` }}>
      {files.map((c, i) => { if (c.on <= 0) return null; const back = Math.max(0, spread - i), come = i ? 1 - Math.min(1, c.on) : 0, z = -back * 46 * (1 - home) - home * (2 - i) * 2, k = mix(1 - 0.035 * back, 1, home), y = first + (spread - Math.max(0, spread - i)) * DECK.step + h / 2; return <Solid key={c.t} w={w} h={h} y={y * placed - (h / 2) * (1 - k) + come * 1500} z={z + come * 260} rx={come * -28} scale={k} style={{ backfaceVisibility: 'hidden', borderRadius: 30, overflow: 'hidden', background: '#fff', boxShadow: `0 0 0 1.5px rgba(9,20,34,.09), 0 -18px 40px -14px rgba(9,20,34,${i ? 0.4 * (1 - come) : 0}), 0 6px 12px -4px rgba(9,20,34,.16), 0 50px 80px -28px rgba(9,20,34,.45)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: DECK.head, bottom: 0, overflow: 'hidden', background: SHEET }}>{c.body}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: DECK.head, display: 'flex', alignItems: 'center', gap: 24, padding: '0 36px', background: '#fff', borderBottom: `1.5px solid ${C.line}`, boxSizing: 'border-box' }}><FileMark color={c.color} /><span style={type(54, C.ink, 700)}>{say(c.t)}</span></div>
        <div style={{ position: 'absolute', inset: 0, background: `rgba(20,40,68,${0.1 * Math.min(1, back) * (1 - home)})` }} />
        <Sheen t={go(f, c.at + 6, c.at + 32, 0, 1)} strength={0.4} /></Solid>; })}
      <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, backfaceVisibility: 'hidden', transform: 'translateZ(-14px) rotateX(180deg)', visibility: turn > 89 ? 'visible' : 'hidden' }}><ZeroCard /></div>
    </div>
  </Stage>;
};

export const Folio = () => { const { f, tall } = useShot(); return f <= CLOSED || f > PACKED ? null : tall ? <Deck /> : <Triptych />; };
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
