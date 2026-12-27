import { Composition, Folder, getStaticFiles } from 'remotion';
import { Film, Shot, type FilmProps } from './Film';
import { fontReady } from './kit';
import { FPS, SHOTS, TOTAL, VOICE } from './timing';

/** The voice is found by itself when its file is there. */
const calculateMetadata = async ({ props }: { props: FilmProps }) => { await fontReady(); return { props: { ...props, voice: getStaticFiles().some((x) => x.name === VOICE.file) } }; };
const sizes = { Landscape: { width: 1920, height: 1080 }, Vertical: { width: 1080, height: 1920 } };
export const Root = () => <>
  {(Object.keys(sizes) as (keyof typeof sizes)[]).map((k) => <Composition key={k} id={`Flagship${k}`} component={Film} durationInFrames={TOTAL} fps={FPS} {...sizes[k]} defaultProps={{ voice: false }} calculateMetadata={calculateMetadata} />)}
  {(Object.keys(sizes) as (keyof typeof sizes)[]).map((k) => <Folder key={k} name={`Shots-${k}`}>{SHOTS.map((s, i) => <Composition key={s.id} id={`${k}-${s.id}`} component={Shot} durationInFrames={s.to - s.from} fps={FPS} {...sizes[k]} defaultProps={{ n: i }} />)}</Folder>)}
</>;
