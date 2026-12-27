/** A strip of small frames to look at while working: `node scripts/strip.mjs landscape 0 160 10` (from, to, step; or a list, `landscape 40,90,130`) into out/strip-*.png. */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { openBrowser, renderStill } from '@remotion/renderer';
import { browser, HERE, onBrowserLog, openFilm, said, SHAPES } from './film.mjs';

const [shape, from, to, step] = process.argv.slice(2), tall = shape === 'vertical', frames = from?.includes(',') ? from.split(',').map(Number) : []; if (!frames.length) for (let f = Number(from); f <= Number(to); f += Number(step)) frames.push(f);
if (!SHAPES[shape] || !frames.length) throw new Error('say the shape, the first frame, the last and the step');
mkdirSync(`${HERE}out`, { recursive: true });
const film = await openFilm(), composition = await film.pick(shape), tmp = mkdtempSync(`${tmpdir()}/strip-`), left = [...frames], out = `${HERE}out/strip-${shape}.png`;
const puppeteerInstance = await openBrowser('chrome', { ...browser, logLevel: 'error' });
const work = async () => { for (let f = left.shift(); f !== undefined; f = left.shift()) await renderStill({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, frame: f, output: `${tmp}/${String(f).padStart(5, '0')}.png`, scale: 1 / 3, puppeteerInstance, onBrowserLog, logLevel: 'error', ...browser }); };
try {
  await Promise.all([work(), work(), work(), work()]);
  const r = spawnSync('montage', ['-background', '#777', '-fill', 'white', '-pointsize', '20', ...frames.flatMap((f) => ['-label', `${f}`, `${tmp}/${String(f).padStart(5, '0')}.png`]), '-tile', tall ? '6x' : '3x', '-geometry', '+6+6', out], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr);
  console.log(`${out}: ${frames.join(' ')}${said.length ? `\n${[...new Set(said)].join('\n')}` : ''}`);
} finally { await puppeteerInstance.close({ silent: true }); rmSync(tmp, { recursive: true, force: true }); }
