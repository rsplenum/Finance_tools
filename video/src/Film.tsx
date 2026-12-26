import { useLayoutEffect, useRef } from 'react';
import { Audio, AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Captions } from './Captions';
import { C, FONT, ShapeOf } from './kit';
import { EndCard } from './scenes/EndCard';
import { Friction } from './scenes/Friction';
import { Hook } from './scenes/Hook';
import { Instrument } from './scenes/Instrument';
import { Proof } from './scenes/Proof';
import { CUES, filmFrame } from './timing';

export type FilmProps = { voice: string | null; starts: number[]; measure?: boolean };

/** For the contact sheets: prints where every part marked `data-safe` stands, its words or else its box. */
const tellSafe = (film: HTMLElement) => {
  const o = film.getBoundingClientRect(), tell = (what: string, r: DOMRect) => console.log(`SAFE ${JSON.stringify({ what, left: Math.round(r.left - o.left), right: Math.round(r.right - o.left), top: Math.round(r.top - o.top), bottom: Math.round(r.bottom - o.top) })}`);
  for (const el of Array.from(film.querySelectorAll('[data-safe]'))) {
    if (!el.textContent) { tell(el.getAttribute('data-safe')!, el.getBoundingClientRect()); continue; }
    const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) { const range = document.createRange(); range.selectNodeContents(words.currentNode); tell(words.currentNode.textContent!, range.getBoundingClientRect()); }
  }
};

export const Film = ({ voice, starts, measure }: FilmProps) => {
  const frame = useCurrentFrame(), { width: w, height: h } = useVideoConfig(), f = filmFrame(frame, starts), tall = h > w, film = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (measure && film.current) tellSafe(film.current); }, [measure, f]);
  return <ShapeOf.Provider value={{ w, h, tall, f }}>
    <AbsoluteFill ref={film} style={{ background: C.paper, fontFamily: FONT, color: C.ink, fontVariantNumeric: 'tabular-nums', overflow: 'hidden', WebkitFontSmoothing: 'antialiased' }}>
      {f >= CUES.stripOut[0] && <EndCard />}
      {f >= CUES.glance[0] - 4 && f < CUES.stripOut[1] && <Proof />}
      {f < CUES.leaveFan[1] && <Hook />}
      {f >= CUES.sheetIn[0] && f < 520 && <Friction />}
      {f >= CUES.part[0] && f < CUES.ratiosOut[1] && <Instrument />}
      {/* the ground under the words: whatever passes there fades into the paper first */}
      <div style={{ position: 'absolute', left: 0, right: 0, ...(tall ? { top: 0, height: 416, background: `linear-gradient(${C.paper} 84%, rgba(250,249,246,0))` } : { bottom: 0, height: 236, background: `linear-gradient(rgba(250,249,246,0), ${C.paper} 24%)` }) }} />
      <Captions />
    </AbsoluteFill>
    {voice && <Audio src={staticFile(voice)} />}
  </ShapeOf.Provider>;
};
