import { Composition, getStaticFiles } from 'remotion';
import { Film, type FilmProps } from './Film';
import { fontReady } from './kit';
import { FPS, SILENT_STARTS, TOTAL, VOICE_STARTS } from './timing';

const props: FilmProps = { voice: null, starts: SILENT_STARTS };
/** The voice is found by itself when its file is there; the render script passes the seconds it measured. */
const calculateMetadata = async ({ props: p }: { props: FilmProps }) => {
  await fontReady();
  const voice = p.voice ?? getStaticFiles().map((x) => x.name).find((n) => /^voiceover\.(mp3|wav)$/.test(n)) ?? null;
  return { props: { ...p, voice, starts: voice ? VOICE_STARTS ?? p.starts : SILENT_STARTS } };
};
const same = { component: Film, durationInFrames: TOTAL, fps: FPS, defaultProps: props, calculateMetadata };
export const Root = () => <>
  <Composition id="FlagshipLandscape" width={1920} height={1080} {...same} />
  <Composition id="FlagshipVertical" width={1080} height={1920} {...same} />
</>;
