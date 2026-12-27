import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { FONT, ShapeOf } from './kit';
import { ColdOpen } from './shots/1-ColdOpen';
import { Suite } from './shots/2-Suite';
import { Pain } from './shots/3-Pain';
import { Cockpit } from './shots/4-Cockpit';
import { Flyover } from './shots/5-Flyover';
import { Formulas } from './shots/6-Formulas';
import { Files } from './shots/7-Files';
import { Trust } from './shots/8-Trust';
import { End } from './shots/9-End';
import { CUES, DEBUG_SAFE_ZONE, SHOTS, VOICE } from './timing';

const PICTURES = [ColdOpen, Suite, Pain, Cockpit, Flyover, Formulas, Files, Trust, End];
/** One shot on its own, on its own frames. */
export const Shot = ({ n }: { n: number }) => {
  const { width: w, height: h } = useVideoConfig(), Picture = PICTURES[n];
  return <ShapeOf.Provider value={{ w, h, tall: h > w }}><AbsoluteFill style={{ fontFamily: FONT, fontKerning: 'normal', WebkitFontSmoothing: 'antialiased', overflow: 'hidden' }}><Picture /></AbsoluteFill></ShapeOf.Provider>;
};
export type FilmProps = { voice: boolean };
export const Film = ({ voice }: FilmProps) => {
  const { width, height } = useVideoConfig();
  return <AbsoluteFill>
    {SHOTS.map((s, i) => <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.to - s.from}><Shot n={i} /></Sequence>)}
    {CUES.map((c, i) => <Sequence key={i} name={`sound ${c.stem}`} from={c.at} layout="none"><Audio src={staticFile(`sfx/${c.stem}.wav`)} volume={c.level * (voice ? VOICE.duck : 1)} /></Sequence>)}
    {voice && <Sequence name="voice" from={VOICE.from} layout="none"><Audio src={staticFile(VOICE.file)} /></Sequence>}
    {DEBUG_SAFE_ZONE && height > width && <AbsoluteFill style={{ boxShadow: `inset 0 -${height * 0.2}px 0 rgba(194,65,12,.18)` }}><div style={{ position: 'absolute', right: 0, top: height * 0.52, bottom: 0, width: width * 0.15, background: 'rgba(194,65,12,.18)' }} /></AbsoluteFill>}
  </AbsoluteFill>;
};
