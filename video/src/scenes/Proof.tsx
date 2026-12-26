import { Easing, Img, staticFile } from 'remotion';
import type { ReactNode } from 'react';
import { arrive, BOTH, C, go, IN, kiran, PAGE, path, say, Sheet, SHADOW, useFilm } from '../kit';
import { CUES } from '../timing';
import { bookSize, Workbook } from '../Workbook';

/**
 * Beat 4: the real report, a page at a time. Each page is filmed close, on the part it is shown for, and turns on its
 * left edge to uncover the next; the last uncovers the workbook, which then steps back into its place beside the PDF
 * and the Word copy.
 */
/** A page is lifted, then let go: it never stops at the edge. */
const TURN = Easing.bezier(0.42, 0, 0.72, 0.62);
const T = CUES, F = kiran;
const PAGES = [
  { name: 'pdf-glance', from: T.glance[0], turn: T.turn1, wide: [0.015, 0.03], tall: [[0.05, 0.17], [0.5, 0.17]] },
  { name: 'pdf-sensitivity', from: T.turn1[0], turn: T.turn2, wide: [0.03, 0.045], tall: [[0.05, 0.095], [0.36, 0.095]] },
  { name: 'pdf-schedule', from: T.turn2[0], turn: T.turn3, wide: [0.36, 0.385], tall: [[0.05, 0.36], [0.4, 0.39]] },
] as const;

/** What to look at on each page: at most three figures, each printed on the page beside it. */
const NOTES: { from: number; to: number; head: string; rows: [string, string][] }[] = [
  { from: T.glance[0] + 16, to: T.turn1[0] + 18, head: 'Project at a glance', rows: [['Cost of project', F.outlay], ['Means of finance', F.outlay]] },
  { from: T.turn1[0] + 20, to: T.turn2[0] + 18, head: 'Sensitivity analysis', rows: [['Minimum DSCR, base case', F.moves[0].low], ['Minimum DSCR, adverse case', F.adverse]] },
  { from: T.turn2[0] + 20, to: T.turn3[0] + 14, head: 'Repayment schedule', rows: [['Monthly instalment', F.emi], ['Number of instalments', `${F.instalments}`]] },
  { from: T.turn3[0] + 16, to: T.strip[0] + 10, head: 'Excel workbook', rows: [['Formulas in the workbook', `${F.formulas}`], ['Difference in each check', '0']] },
];

const Notes = () => {
  const { f, tall } = useFilm(), n = NOTES.find((x) => f >= x.from && f < x.to);
  if (!n) return null;
  const o = Math.min(go(f, [n.from, n.from + 9], 0, 1), go(f, [n.to - 7, n.to], 1, 0)), lift = (1 - go(f, [n.from, n.from + 24], 0, 1)) * 22;
  const row = ([k, v]: [string, string]) => <div key={k} style={tall ? { width: 415 } : { marginTop: 34 }}>
    <div style={{ borderTop: `2px solid ${C.navy}`, paddingTop: 14, fontSize: tall ? 28 : 28, lineHeight: 1.3, color: C.ink, whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>{say(k)}</div>
    <div style={{ fontSize: tall ? 66 : 68, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.25, color: C.navy }}>{say(v)}</div>
  </div>;
  return <div data-safe="notes" style={{ position: 'absolute', left: tall ? 64 : 120, top: (tall ? 1262 : 230) + lift, width: tall ? 854 : 420, opacity: o }}>
    <div style={{ fontSize: tall ? 40 : 44, fontWeight: 600, letterSpacing: '-0.02em', color: C.navy, whiteSpace: 'nowrap' }}>{say(n.head)}</div>
    <div style={tall ? { display: 'flex', justifyContent: 'space-between', marginTop: 22 } : { marginTop: 40 }}>{n.rows.map(row)}</div>
  </div>;
};

export const Proof = () => {
  const { f, tall, w } = useFilm(), out = go(f, T.stripOut, 0, tall ? 1500 : 1000, IN);
  /** The window the pages are filmed through, and the page's width inside it. */
  const win = tall ? { x: 0, y: 420, w: 1080, h: 800 } : { x: 620, y: 0, w: w - 620, h: 872 }, W = tall ? 1660 : 1230, inX = 1 - arrive(f, T.glance[0], 52);
  const cols = tall ? 2 : 4, book = bookSize(cols), small = go(f, T.strip, 0, 1, BOTH);
  /* the strip */
  const slot = tall ? { w: 262, h: 372, y: 470, x: [64, 360, 656] } : { w: 480, h: 470, y: 72, x: [120, 720, 1320] };
  const big = tall ? { x: 64, y: 416, s: 0.92 } : { x: 650, y: 34, s: 0.93 }, end = { x: slot.x[1], y: slot.y, s: slot.h / book.h };
  const s = big.s + (end.s - big.s) * small, bx = big.x + (end.x - big.x) * small, by = big.y + (end.y - big.y) * small;
  const doc = (i: number, name: string, what: string, inside: ReactNode) => {
    const a = arrive(f, T.strip[0] + 12 + i * 6, 50), side = i ? 1 : -1, t = go(f, [T.strip[0] + 34 + i * 5, T.strip[0] + 54 + i * 5], 0, 1);
    return <div key={name} style={{ position: 'absolute', left: slot.x[i], top: slot.y, width: slot.w }}>
      {inside && <div style={{ transform: `translateX(${(1 - a) * side * (tall ? 800 : 1300)}px)`, height: slot.h, overflow: 'hidden', background: C.card, outline: `1px solid ${C.line}`, boxShadow: SHADOW }}>{inside}</div>}
      <div data-safe="file" style={{ position: 'absolute', top: slot.h + 26, opacity: t, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: tall ? 50 : 50, fontWeight: 600, letterSpacing: '-0.03em', color: C.navy, lineHeight: 1.1 }}>{say(name)}</div>
        <div style={{ fontSize: 28, color: C.ink, marginTop: 8, letterSpacing: '-0.01em' }}>{say(what)}</div>
      </div>
    </div>;
  };
  const promise = ['No sign-up', 'No OTP', 'Stays in your browser'];
  return <div style={{ position: 'absolute', inset: 0, transform: `translateY(${out}px)` }}>
    {f >= T.turn3[0] - 1 && f < T.strip[1] + 400 && <>
      {f >= T.strip[0] && <>{doc(0, 'PDF', 'Print-ready', <Sheet name="pdf-cover" w={slot.w} />)}{doc(2, 'Word', 'For your letterhead', <Img src={staticFile('assets/word-glance.png')} style={{ width: slot.w, display: 'block' }} />)}{doc(1, 'Excel', 'Formula-checked', null)}</>}
      <div style={{ position: 'absolute', left: bx, top: by, width: book.w * s + (slot.w - book.w * end.s) * small, height: book.h * s, overflow: small > 0.02 ? 'hidden' : 'visible', boxShadow: SHADOW, background: '#fff' }}><div style={{ transformOrigin: '0 0', transform: `scale(${s})` }}><Workbook cols={cols} /></div></div>
    </>}
    {f < T.turn3[1] && <div style={{ position: 'absolute', left: win.x, top: win.y, width: win.w, height: win.h, overflow: 'visible', perspective: 3000, perspectiveOrigin: '30% 40%', clipPath: `inset(${tall ? 0 : -40}px -40px 0 ${tall ? 0 : -700}px)` }}>
      {[...PAGES].reverse().map((p) => {
        if (f < p.from - 1 || f >= p.turn[1]) return null;
        const turn = go(f, p.turn, 0, -90, TURN), drift = go(f, [p.from, p.turn[1]], 0, 1, (t) => t);
        const at = tall ? [path(f, [p.from, p.from + 46, p.turn[0] + 6], [p.tall[0][0], p.tall[0][0], p.tall[1][0]]), p.tall[0][1] + (p.tall[1][1] - p.tall[0][1]) * drift] : [0, p.wide[0] + (p.wide[1] - p.wide[0]) * drift];
        const first = p === PAGES[0], under = first ? 0 : go(f, [p.from, p.from + 40], 0.2, 0);
        return <div key={p.name} style={{ position: 'absolute', left: (tall ? 40 - at[0] * W : 20) + (first ? inX * 1700 : 0), top: (tall ? 0 : 36) - at[1] * W * PAGE, transformOrigin: `${tall ? at[0] * 100 : 0}% ${at[1] * 100 + 10}%`, transform: `rotateY(${turn}deg)` }}>
          <Sheet name={p.name} w={W} />
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(20,40,66,${under * 1.4}), rgba(20,40,66,${under * 0.3}))` }} />
          <div style={{ position: 'absolute', inset: 0, background: `rgba(20,40,66,${Math.abs(turn) / 700})` }} />
        </div>;
      })}
    </div>}
    {/* the page's foot falls away into the ground, so the words below stand clear */}
    {small < 1 && <div style={{ position: 'absolute', left: 0, right: 0, top: tall ? 1130 + go(f, T.turn3, 0, 80) : 800, height: tall ? 790 : 280, opacity: 1 - small, background: `linear-gradient(rgba(250,249,246,0), ${C.paper} ${tall ? 11 : 28}%)` }} />}
    <Notes />
    {f >= T.privacy[0] && <div data-safe="privacy" style={{ position: 'absolute', left: tall ? 64 : 120, top: tall ? 1098 : 736, width: tall ? 854 : 1680, display: 'flex', flexDirection: tall ? 'column' : 'row', color: C.navy, fontSize: tall ? 40 : 34, fontWeight: 500, letterSpacing: '-0.012em' }}>
      {promise.map((t, i) => { const a = go(f, [T.privacy[0] + i * 7, T.privacy[1] + i * 7], 0, 1); return <div key={t} style={{ width: tall ? 854 : i === 2 ? 480 : 600, position: 'relative', padding: tall ? '20px 0' : '18px 0 0', display: 'flex', alignItems: 'center', gap: 16 }}><div style={{ position: 'absolute', left: 0, top: 0, height: 2, width: `${a * (tall ? 100 : i === 2 ? 100 : 80)}%`, background: '#C3CAD1' }} /><span style={{ opacity: a, display: 'flex', gap: 16, alignItems: 'center' }}><Lock i={i} />{say(t)}</span></div>; })}
    </div>}
  </div>;
};

/** Three plain marks: no form, no message, a screen that keeps what is in it. */
const Lock = ({ i }: { i: number }) => <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={C.navy} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
  {i === 0 ? <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.8 3.3-6 7-6s6.400 2.200 7 6M4 4l16 16" /></> : i === 1 ? <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2M4 4l16 16" /></> : <><rect x="3" y="4.500" width="18" height="12.500" rx="1.800" /><path d="M8.500 20.500h7M9 10.800l2.200 2.200 4-4.200" /></>}
</svg>;
