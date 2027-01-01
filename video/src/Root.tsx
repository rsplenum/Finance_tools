import { Composition, getStaticFiles } from 'remotion';
import { Film, type FilmProps } from './Film';
import { fontReady } from './kit';
import { FILES, FPS, TOTAL } from './timing';
import { Dot } from './dot/Dot';
import { FPS as DOT_FPS, FRAMES as DOT } from './dot/film';
import { Dots, FILMS } from './dots/Dots';
import { FPS as DOTS_FPS } from './dots/stage';
import { FRAMES } from './sun/film';
import { Sun } from './sun/Sun';
import { Run } from './run/Run';
import { Page } from './page/Page';

/** The voice and the music are found by themselves when their files are there. */
const calculateMetadata = async ({ props }: { props: FilmProps }) => { await fontReady(); const has = (n: string) => getStaticFiles().some((x) => x.name === n); return { props: { ...props, voice: has(FILES.voice), music: has(FILES.music) } }; };
const sizes = { Landscape: { width: 1920, height: 1080 }, Vertical: { width: 1080, height: 1920 } };
export const Root = () => <>{(Object.keys(sizes) as (keyof typeof sizes)[]).map((k) => <Composition key={k} id={`Flagship${k}`} component={Film} durationInFrames={TOTAL} fps={FPS} {...sizes[k]} defaultProps={{ voice: false, music: false }} calculateMetadata={calculateMetadata} />)}<Composition id="Sun" component={Sun} durationInFrames={FRAMES} fps={30} width={1600} height={900} defaultProps={{ passes: 6, shadow: 2048, sound: false }} /><Composition id="Run" component={Run} durationInFrames={FRAMES} fps={30} width={1600} height={900} defaultProps={{ passes: 6, shadow: 2048, sound: false }} /><Composition id="Page" component={Page} durationInFrames={FRAMES} fps={30} width={1600} height={900} defaultProps={{ sound: false }} /><Composition id="Dot" component={Dot} durationInFrames={DOT} fps={DOT_FPS} width={1600} height={900} defaultProps={{ passes: 8, sound: false }} />{FILMS.map((f) => <Composition key={f.name} id={`Dots-${f.name}`} component={Dots} durationInFrames={f.frames} fps={DOTS_FPS} width={1600} height={900} defaultProps={{ name: f.name, passes: 4, sound: false }} />)}</>;
