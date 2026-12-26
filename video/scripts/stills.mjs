/** Stills to look at while working: `node scripts/stills.mjs landscape 20 60 1100` or `both 60`, into out/stills. */
import { mkdirSync } from 'node:fs';
import { renderStill } from '@remotion/renderer';
import { browser, HERE, onBrowserLog, openFilm, said, SHAPES } from './film.mjs';

const [which, ...frames] = process.argv.slice(2), shapes = which === 'both' ? Object.keys(SHAPES) : [which];
if (!shapes.every((s) => SHAPES[s]) || !frames.length) throw new Error('say which shape (landscape, vertical, both) and the frames');
mkdirSync(`${HERE}out/stills`, { recursive: true });
const film = await openFilm();
const jobs = shapes.flatMap((s) => frames.map((f) => [s, Number(f)])), all = {};
for (const s of shapes) all[s] = await film.pick(s);
const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await renderStill({ composition: all[j[0]], serveUrl: film.serveUrl, inputProps: film.inputProps, frame: j[1], output: `${HERE}out/stills/${j[0]}-${String(j[1]).padStart(4, '0')}.png`, overwrite: true, onBrowserLog, logLevel: 'error', ...browser }); };
await Promise.all([work(), work(), work()]);
if (said.length) throw new Error([...new Set(said)].join('\n'));
