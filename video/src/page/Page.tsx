import { useEffect, useState, type CSSProperties } from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { END, SHOTS, type Shot, type Word } from './shots';

const url = (n: string) => staticFile(`page/${n}`), FULL: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };
/** A number that is always the same for the same place: the hand's small errors, never Math.random. */
const hand = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
/** Stop motion is photographed 12 times a second: everything we set moves on the same beat. */
const twos = (t: number) => Math.floor(t * 12);

/** A word cut out of card, letter by letter: each falls in on its own frame, lands a little crooked, and throws the set's own hard shadow. */
const Cut = ({ w, t, seed }: { w: Word; t: number; seed: number }) => {
  const k = twos(t - w.t); if (k < 0 || (w.to && t >= w.to)) return null;
  return <div style={{ position: 'absolute', left: w.x, top: w.y, translate: w.centre ? '-50% 0' : undefined, whiteSpace: 'pre', fontFamily: 'Page', fontWeight: 800, fontSize: w.size, lineHeight: 1, letterSpacing: '-0.01em', color: w.tone ?? '#FFFDF6' }}>
    {[...w.s].map((c, i) => { const age = k - Math.floor(i / 3), on = age >= 0, drop = age === 0 ? 1 : 0, j = hand(seed + i * 7 + Math.floor(Math.max(0, age) / 4) * 31);
      return <span key={i} style={{ display: 'inline-block', opacity: on ? 1 : 0, translate: `0 ${drop ? -w.size * 0.16 : hand(seed + i) * w.size * 0.012}px`, rotate: `${hand(seed + i * 3) * 2.2 + j * 0.5 + drop * 6}deg`, scale: drop ? '1.12' : '1', textShadow: `${w.size * (drop ? 0.12 : 0.035)}px ${w.size * (drop ? 0.14 : 0.045)}px 0 rgba(20,10,30,${drop ? 0.25 : 0.42})` }}>{c === ' ' ? '\u00a0' : c}</span>; })}
  </div>;
};

/** 387, in marigold tiles pinned over the wall's own grid: 27 to 30 across, 54 by 57.3 px. */
const NUM = ['11100011001111', '00010100100001', '01100011000010', '00010100100010', '00010100100100', '11100011000100'];
const Tiles = ({ t }: { t: number }) => <>{NUM.flatMap((row, y) => [...row].map((c, x) => { const age = twos(t) - Math.floor(x / 1.7) - 1; if (age < 0) return null; const n = y * 20 + x, lit = c === '1';
  return <i key={n} style={{ position: 'absolute', left: 434 + x * 54 + hand(n), top: 44 + y * 57.3 + hand(n + 5), width: 42, height: 42, background: lit ? '#FFC21A' : '#4DB36B', rotate: `${hand(n + 9) * 2 + (age === 0 ? 24 : 0)}deg`, scale: age === 0 ? '1.35' : '1', boxShadow: `${age === 0 ? 14 : 4}px ${age === 0 ? 16 : 5}px 0 rgba(0,50,30,.5)` }} />; }))}</>;

/** The real report, printed on its body: multiplied, so the paper's own light and its two eyes stay. */
const Print = ({ kind }: { kind: 'pdf' | 'excel' | 'word' }) => kind === 'excel'
  ? <div style={{ position: 'absolute', left: 703, top: 415, width: 206, height: 186, mixBlendMode: 'multiply', background: 'repeating-linear-gradient(#0B8F4D 0 1px,transparent 1px 15.5px),repeating-linear-gradient(90deg,#0B8F4D 0 1px,transparent 1px 41px)' }} />
  : <div style={{ position: 'absolute', overflow: 'hidden', mixBlendMode: 'multiply', ...(kind === 'pdf' ? { left: 262, top: 270, width: 205, height: 330, rotate: '-0.8deg' } : { left: 1172, top: 318, width: 212, height: 280, rotate: '0.2deg' }) }}><Img src={url(kind === 'pdf' ? 'pdf-glance.jpg' : 'word-glance.jpg')} style={{ width: '100%', opacity: 0.9 }} /></div>;

const Scene = ({ s, n, len }: { s: Shot; n: number; len: number }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps, k = twos(t), moving = s.src.endsWith('.mp4'), [a, b] = s.zoom ?? [1, 1], p = Math.min(1, k / 12 / len), z = a * (b / a) ** p * (k === 0 && !moving ? 1.03 : 1), [x, y] = s.focus ?? [50, 50];
  const g = s.grade ?? 1.08, filter = moving ? `saturate(${g}) contrast(1.07)` : undefined, shake = moving ? '0 0' : `${hand(k + n * 99) * 1.1}px ${hand(k * 3 + n) * 0.9}px`;
  const pic = (extra: CSSProperties) => moving ? <OffthreadVideo muted src={url(s.src)} trimBefore={Math.round((s.from ?? 0) * fps)} playbackRate={s.rate ?? 1} style={{ ...FULL, filter, ...extra }} /> : <Img src={url(s.src)} style={{ ...FULL, ...extra }} />;
  return <AbsoluteFill style={{ overflow: 'hidden' }}>
    <AbsoluteFill style={{ transformOrigin: `${x}% ${y}%`, scale: String(z), translate: shake }}>
      {s.right ? pic({ left: s.right - 1600 + 1, scale: '-1 1' }) : null}{pic({ left: s.right ?? 0 })}{s.paper ? (['pdf', 'excel', 'word'] as const).map((kd, i) => (t + s.at >= s.paper![i] ? <Print key={kd} kind={kd} /> : null)) : null}{s.tiles ? <Tiles t={t} /> : null}
    </AbsoluteFill>
    {s.words?.map((w, i) => <Cut key={i} w={w} t={t + s.at} seed={n * 50 + i * 13} />)}
  </AbsoluteFill>;
};

export type PageProps = { sound: boolean };
/** The home's film, version 8: a blank page that wants to be read by the bank. */
export const Page = ({ sound }: PageProps) => {
  const { fps } = useVideoConfig(), [h] = useState(() => delayRender('Getting the letters'));
  useEffect(() => { void new FontFace('Page', `url(${staticFile('fonts/anek-latin-800.woff2')})`, { weight: '800' }).load().then((f) => { (document.fonts as unknown as Set<FontFace>).add(f); continueRender(h); }); }, [h]);
  return <AbsoluteFill style={{ background: '#F4A90B' }}>
    {SHOTS.map((s, n) => { const a = Math.round(s.at * fps), b = Math.round((SHOTS[n + 1]?.at ?? END + 0.1) * fps); return <Sequence key={n} from={a} durationInFrames={b - a} name={s.src}><Scene s={s} n={n} len={(b - a) / fps} /></Sequence>; })}
    {sound ? <Audio src={staticFile('audio/home-film.wav')} /> : null}
  </AbsoluteFill>;
};
