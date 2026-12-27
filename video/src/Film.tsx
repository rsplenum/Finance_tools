import { AbsoluteFill, useVideoConfig } from 'remotion';
import { Monday } from './acts/1-Monday';
import { Shatter, FULL } from './acts/2-Shatter';
import { Cockpit } from './acts/4-Cockpit';
import { Papers } from './acts/5-Papers';
import { Formulas } from './acts/6-Formulas';
import { Folio } from './acts/7-Folio';
import { Dawn, Tab } from './acts/8-Tab';
import { Captions } from './Captions';
import { Day, FONT, Night, ShapeOf, useShot } from './kit';
import { Sound } from './Sound';

export type FilmProps = { voice: boolean; music: boolean };
const Picture = () => {
  const { f } = useShot();
  return <>{f <= FULL ? <Day /> : <Night x={-f * 0.35} y={f * 0.2} />}<Monday /><Shatter /><Cockpit /><Papers /><Formulas /><Dawn /><Folio /><Tab /><Captions /></>;
};
export const Film = ({ voice, music }: FilmProps) => {
  const { width: w, height: h } = useVideoConfig();
  return <ShapeOf.Provider value={{ w, h, tall: h > w }}><AbsoluteFill style={{ fontFamily: FONT, fontKerning: 'normal', WebkitFontSmoothing: 'antialiased', overflow: 'hidden' }}><Picture /><Sound voice={voice} music={music} /></AbsoluteFill></ShapeOf.Provider>;
};
