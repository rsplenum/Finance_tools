import { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { start } from './film';

export type DotProps = { passes: number; sound: boolean };
/** The home's film: one dot. Every frame is worked out from its own time, so any one can be drawn alone. */
export const Dot = ({ passes, sound }: DotProps) => {
  const frame = useCurrentFrame(), { width, height, fps } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null);
  const [draw, setDraw] = useState<Awaited<ReturnType<typeof start>> | null>(null), [ready] = useState(() => delayRender('Getting the letters'));
  useEffect(() => { void start(ref.current!, width, height, staticFile).then((d) => { setDraw(() => d); }); }, [width, height]);
  useEffect(() => { if (!draw) return; const h = delayRender(`Frame ${frame}`); draw(frame / fps, passes); continueRender(ready); continueRender(h); }, [draw, frame, fps, passes, ready]);
  return <AbsoluteFill style={{ background: '#FFFFFF' }}><canvas ref={ref} width={width} height={height} style={{ width, height }} />{sound ? <Audio src={staticFile('audio/home-film.wav')} /> : null}</AbsoluteFill>;
};
