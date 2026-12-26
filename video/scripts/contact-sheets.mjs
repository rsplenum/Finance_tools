/**
 * Two contact sheets of six frames, taken from the rendered films, into preview/. On the vertical one the phone's
 * covered parts (the bottom 20% and the right 15%) are shaded, and the script measures that every caption and key
 * figure stands clear of them, on these six frames and on the settled frame of every caption, page and figure.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { renderStill } from '@remotion/renderer';
import { browser, HERE, onBrowserLog, openFilm, places, said, SHAPES } from './film.mjs';

const TIMES = [2, 10, 24, 38, 48, 56], SETTLED = [40, 120, 230, 320, 500, 530, 560, 600, 640, 720, 800, 850, 930, 1010, 1045, 1120, 1210, 1275, 1310, 1380, 1440, 1530, 1650, 1795];
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr.slice(-400)}`); };
const font = ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'].find(existsSync);
mkdirSync(`${HERE}preview`, { recursive: true });
const tmp = mkdtempSync(`${tmpdir()}/sheet-`);
try {
  const film = await openFilm({ voice: null, starts: [0, 5, 15, 32, 52], measure: true }), composition = await film.pick('vertical'), right = composition.width * 0.85, bottom = composition.height * 0.8, bad = [];
  let read = 0;
  for (const frame of [...new Set([...TIMES.map((t) => t * 30), ...SETTLED])]) {
    places.length = 0;
    await renderStill({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, frame, scale: 0.25, output: `${tmp}/m.png`, overwrite: true, onBrowserLog, logLevel: 'error', ...browser });
    if (!places.length) throw new Error(`frame ${frame}: nothing measured`);
    read += places.length;
    for (const p of places) if (p.left < 0 || p.right > right || p.top < 0 || p.bottom > bottom) bad.push(`frame ${frame}: "${p.what}" ends at ${p.right}, ${p.bottom}`);
  }
  if (said.length || bad.length) throw new Error([...said, ...new Set(bad)].join('\n'));
  console.log(`vertical safe zone: ${read} captions and figures measured, all left of ${right} and above ${bottom}`);
  for (const shape of ['landscape', 'vertical']) {
    const film = `${HERE}out/${SHAPES[shape].file}.mp4`, tall = shape === 'vertical';
    if (!existsSync(film)) throw new Error(`${film} is not there: run \`npm run render:both\` first`);
    const cells = TIMES.map((t) => {
      const cell = `${tmp}/${shape}-${t}.png`;
      run('ffmpeg', ['-v', 'error', '-y', '-ss', `${t}`, '-i', film, '-frames:v', '1', '-vf', tall ? "drawbox=x=iw*0.85:y=0:w=iw*0.15:h=ih:color=0xC2410C@0.13:t=fill,drawbox=x=0:y=ih*0.8:w=iw*0.85:h=ih*0.2:color=0xC2410C@0.13:t=fill,scale=540:-1:flags=lanczos" : 'scale=960:-1:flags=lanczos', cell]);
      return ['-label', `0:${String(t).padStart(2, '0')}`, cell];
    });
    const out = `${HERE}preview/contact-sheet-${tall ? '9x16' : '16x9'}.png`;
    run('montage', [...(font ? ['-font', font] : []), '-pointsize', '22', '-background', '#D9DCDD', '-fill', '#1E3A5F', ...cells.flat(), '-tile', tall ? '6x1' : '2x3', '-geometry', '+14+14', '-colors', '256', `PNG8:${out}`]);
    console.log(`${out.slice(HERE.length)}: ${(readFileSync(out).length / 1e6).toFixed(2)} MB`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
