import { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { film as catalogue } from './films/catalogue';
import { film as dscr } from './films/dscr';
import { film as starter } from './films/starter';
import { film as works } from './films/works';
import { Film, start } from './stage';

/** Every film made in the dot language, so each can be watched and scrubbed in the editor (`npm run studio`). A new film is added here. */
export const FILMS: Film[] = [works, dscr, starter, catalogue];
export type DotsProps = { name: string; passes: number; sound: boolean };
export const Dots = ({ name, passes, sound }: DotsProps) => {
  const frame = useCurrentFrame(), { width, height, fps } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), film = FILMS.find((f) => f.name === name)!;
  const [draw, setDraw] = useState<Awaited<ReturnType<typeof start>> | null>(null), [ready] = useState(() => delayRender('Getting the letters'));
  useEffect(() => { void start(film, ref.current!, width, height, staticFile).then((d) => { setDraw(() => d); }); }, [film, width, height]);
  useEffect(() => { if (!draw) return; const h = delayRender(`Frame ${frame}`); draw(frame / fps, passes); continueRender(ready); continueRender(h); }, [draw, frame, fps, passes, ready]);
  return <AbsoluteFill style={{ background: '#FFFFFF' }}><canvas ref={ref} width={width} height={height} style={{ width, height }} />{sound && film.sound ? <Audio src={staticFile(film.sound)} /> : null}</AbsoluteFill>;
};
