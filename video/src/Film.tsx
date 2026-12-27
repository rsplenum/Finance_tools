import { AbsoluteFill, useVideoConfig } from 'remotion';
import { Dossier } from './acts/1-Dossier';
import { Questions } from './acts/2-Questions';
import { BACK, GATHER, heapAt, Statements } from './acts/3-Statements';
import { CLICK, Engine, pillAt } from './acts/4-Engine';
import { Cockpit } from './acts/5-Cockpit';
import { Formulas } from './acts/6-Formulas';
import { FILLED, lensAt, Loupe, Reveal, THROUGH } from './acts/6-Loupe';
import { COVER, Folio, HOME } from './acts/7-Folio';
import { Tab } from './acts/8-Tab';
import { Captions } from './Captions';
import { Day, FONT, Night, ShapeOf, useShot } from './kit';
import { Sound } from './Sound';

export type FilmProps = { voice: boolean; music: boolean };
const Dark = () => { const { f } = useShot(); return <Night x={-f * 0.35} y={f * 0.2} />; };
/** Warm paper and deep night in turn, each opening out of the thing that changes the scene. */
const Picture = () => {
  const { f, tall } = useShot(), here = { x: 0, y: 0 };
  return <>
    {f < CLICK + 20 && <>
      <Day />
      {f < GATHER + 20 && <Reveal at={BACK} from={here}><Dark /></Reveal>}
      <Reveal at={GATHER + 2} from={heapAt(tall)}><Day /></Reveal>
      <Dossier /><Questions /><Statements /><Engine />
    </>}
    <Reveal at={CLICK + 2} from={pillAt(tall)} last={13}><Dark /><Cockpit /><Loupe /></Reveal>
    <Reveal at={THROUGH} from={lensAt(THROUGH, tall)} last={FILLED} first={4}><Dark /><Formulas /><Reveal at={COVER} from={here}><Day /></Reveal><Reveal at={HOME + 3} from={here}><Dark /></Reveal><Folio /><Tab /></Reveal>
    <Captions />
  </>;
};
export const Film = ({ voice, music }: FilmProps) => {
  const { width: w, height: h } = useVideoConfig();
  return <ShapeOf.Provider value={{ w, h, tall: h > w }}><AbsoluteFill style={{ fontFamily: FONT, fontKerning: 'normal', WebkitFontSmoothing: 'antialiased', overflow: 'hidden' }}><Picture /></AbsoluteFill><Sound voice={voice} music={music} /></ShapeOf.Provider>;
};
