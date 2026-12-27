import { Audio, Sequence, staticFile } from 'remotion';
import { DIVE, snaps } from './acts/1-Monday';
import { breaks, BURST, OPEN } from './acts/2-Shatter';
import { EDGE } from './acts/4-Cockpit';
import { hops, LIFT, MACRO, MEET } from './acts/5-Papers';
import { FOLD, LOCK, ticks, ZERO } from './acts/6-Formulas';
import { COVER, HEAD, HOME, LANDS, PACKED, STAND } from './acts/7-Folio';
import { CARD, SETTLE, swallows } from './acts/8-Tab';
import { detents } from './scrub';
import { FILES, LEAD, MUSIC, musicAt, T } from './timing';

type Name = 'tick' | 'paper' | 'thump' | 'hit' | 'whoosh' | 'lock';
/** Every small sound and the move it belongs to: they name the same frames the picture does. */
const CUES: [Name, number, number][] = [
  ...snaps.map((f, i) => ['paper', f, 0.2 + i * 0.015] as [Name, number, number]), ['whoosh', DIVE - 2, 0.2],
  ...breaks.map((f) => ['tick', f, 0.22] as [Name, number, number]), ['hit', BURST - 1, 0.42], ['thump', BURST, 0.5], ['tick', T.ref, 0.26], ['tick', T.div, 0.26], ['whoosh', OPEN - 6, 0.26], ['thump', OPEN + 2, 0.34],
  ...detents.map((f) => ['tick', f, 0.17] as [Name, number, number]), ['whoosh', EDGE - 10, 0.18],
  ...hops.slice(1).map((f) => ['paper', f, 0.19] as [Name, number, number]), ['whoosh', MACRO - 2, 0.2], ['tick', T.exact - 12, 0.24], ['whoosh', LIFT - 2, 0.12], ['thump', MEET + 4, 0.4],
  ...ticks.map((f) => ['tick', f, 0.24] as [Name, number, number]), ['lock', LOCK, 0.16], ['paper', FOLD, 0.2], ['thump', ZERO, 0.46], ['lock', ZERO, 0.36],
  ['paper', COVER, 0.26], ['paper', STAND, 0.22], ['paper', LANDS, 0.24], ['tick', HEAD, 0.2], ['paper', HOME, 0.24], ['paper', HOME + 6, 0.24], ['thump', PACKED + 3, 0.4],
  ...swallows.map((f) => ['tick', f, 0.24] as [Name, number, number]), ['tick', T.signup, 0.2], ['tick', T.otp, 0.2], ['paper', SETTLE, 0.13], ['lock', CARD + 4, 0.2],
];
/** The voice at full, the music under it by src/timing.ts, and the small sounds. */
export const Sound = ({ voice, music }: { voice: boolean; music: boolean }) => <>
  {voice && <Sequence from={LEAD} name="Voice"><Audio src={staticFile(FILES.voice)} volume={1} /></Sequence>}
  {music && <Audio src={staticFile(FILES.music)} trimBefore={MUSIC.from} volume={musicAt} />}
  {CUES.map(([name, at, volume], i) => <Sequence key={i} from={Math.max(0, Math.round(at))} durationInFrames={45} name={`${name} ${Math.round(at)}`}><Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} /></Sequence>)}
</>;
