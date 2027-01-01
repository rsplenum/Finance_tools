import { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { start } from './film';

export type RunProps = { passes: number; shadow: number; sound: boolean };
/** The home's film: one red ball run through a house of rooms. Every frame is worked out from its own time, so any one can be drawn alone. */
export const Run = ({ passes, shadow, sound }: RunProps) => {
  const frame = useCurrentFrame(), { width, height, fps } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null);
  const [draw, setDraw] = useState<Awaited<ReturnType<typeof start>> | null>(null), [ready] = useState(() => delayRender('Building the sets', { timeoutInMilliseconds: 240000 }));
  useEffect(() => { void start(ref.current!, width, height, staticFile, shadow).then((d) => { setDraw(() => d); }); }, [width, height, shadow]);
  useEffect(() => { if (!draw) return; const h = delayRender(`Frame ${frame}`, { timeoutInMilliseconds: 240000 }); draw(frame / fps, passes); continueRender(ready); continueRender(h); }, [draw, frame, fps, passes, ready]);
  return <AbsoluteFill style={{ background: '#F6EFE2' }}><canvas ref={ref} width={width} height={height} style={{ width, height }} />{sound ? <Audio src={staticFile('audio/home-film.wav')} /> : null}</AbsoluteFill>;
};
