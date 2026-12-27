import { Audio, Sequence, staticFile } from 'remotion';
import { FLIP, lands, OPENS } from './acts/1-Dossier';
import { TURN } from './acts/2-Questions';
import { GATHER, sheetsIn } from './acts/3-Statements';
import { CLICK, QUERY } from './acts/4-Engine';
import { FOLD, LOCK, ZERO } from './acts/6-Formulas';
import { COST, MEANS, SHOW } from './acts/6-Loupe';
import { COVER, HEAD, HOME, LANDS, STAND } from './acts/7-Folio';
import { CARD, OPEN, PRESS } from './acts/8-Tab';
import { detents } from './scrub';
import { FILES, LEAD, musicAt, T } from './timing';

type Name = 'tick' | 'paper' | 'lock';
/** Three small sounds only, each on the move it belongs to: they name the same frames the picture does. */
const CUES: [Name, number, number][] = [
  ['paper', OPENS, 0.22], ...lands.map((f) => ['tick', f, 0.22] as [Name, number, number]), ['paper', FLIP, 0.22], ['paper', TURN, 0.2],
  ...sheetsIn.map((f) => ['paper', f, 0.17] as [Name, number, number]), ['paper', GATHER, 0.2], ['tick', QUERY, 0.28], ['tick', CLICK, 0.32],
  ...detents.map((f) => ['tick', f, 0.17] as [Name, number, number]), ['lock', T.together, 0.18],
  ['paper', SHOW, 0.2], ['tick', COST, 0.24], ['tick', MEANS, 0.24], ['lock', LOCK, 0.18], ['paper', FOLD, 0.2], ['lock', ZERO, 0.36],
  ['paper', COVER, 0.26], ['paper', STAND, 0.22], ['paper', LANDS, 0.24], ['tick', HEAD + 5, 0.22], ['paper', HOME, 0.24], ['paper', HOME + 6, 0.22], ['tick', OPEN + 6, 0.2],
  ['paper', CARD, 0.14], ['tick', PRESS, 0.26],
];
/** The voice at full, the music under it by src/timing.ts, and the small sounds. */
export const Sound = ({ voice, music }: { voice: boolean; music: boolean }) => <>
  {voice && <Sequence from={LEAD} name="Voice"><Audio src={staticFile(FILES.voice)} volume={1} /></Sequence>}
  {music && <Audio src={staticFile(FILES.music)} volume={musicAt} />}
  {CUES.map(([name, at, volume], i) => <Sequence key={i} from={Math.max(0, Math.round(at))} durationInFrames={45} name={`${name} ${Math.round(at)}`}><Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} /></Sequence>)}
</>;
