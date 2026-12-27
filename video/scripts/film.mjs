/** What the render and the stills share: the bundle, the browser, and a page log that must stay empty. */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition } from '@remotion/renderer';

export const HERE = fileURLToPath(new URL('../', import.meta.url));
export const SHAPES = { landscape: { id: 'FlagshipLandscape', file: 'flagship-16x9' }, vertical: { id: 'FlagshipVertical', file: 'flagship-9x16' } };
/** The full Chromium already on this machine, when there is one (it reads the machine's own certificates, so Google's
 *  Inter loads behind a proxy; the bare headless shell does not); else Remotion fetches its own. */
const own = [process.env.REMOTION_BROWSER, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
export const browser = own ? { browserExecutable: own, chromeMode: 'chrome-for-testing' } : {};
/** One tab a browser: only the tab in front is painted in time. With four, whole panels went missing from the picture in
 *  one frame of three. To use more of the machine, run the two films as two processes. */
export const concurrency = 1;

/** Every warning or error the page prints; the caller stops on any. */
export const said = [];

export const onBrowserLog = ({ type, text }) => { if (type === 'error' || type === 'warning') said.push(`${type}: ${text}`); };

export const openFilm = async (inputProps = {}) => {
  if (!existsSync(`${HERE}public/assets/pdf-cover.png`)) throw new Error('public/assets is empty: run `npm run prepare:assets` first');
  const serveUrl = await bundle({ entryPoint: `${HERE}src/index.ts`, publicDir: `${HERE}public` });
  return { serveUrl, inputProps, pick: (shape) => selectComposition({ serveUrl, id: SHAPES[shape].id, inputProps, onBrowserLog, logLevel: 'error', ...browser }) };
};
