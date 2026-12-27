/** Two contact sheets into preview/, one frame of each of the nine shots at its fullest, taken from the rendered films as they are. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { HERE, SHAPES } from './film.mjs';

const FRAMES = [84, 182, 283, 536, 735, 932, 1062, 1158, 1238];
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr.slice(-400)}`); };
mkdirSync(`${HERE}preview`, { recursive: true });
const tmp = mkdtempSync(`${tmpdir()}/sheet-`);
try {
  for (const shape of Object.keys(SHAPES)) {
    const film = `${HERE}out/${SHAPES[shape].file}.mp4`, tall = shape === 'vertical', out = `${HERE}preview/contact-sheet-${tall ? '9x16' : '16x9'}.png`;
    if (!existsSync(film)) throw new Error(`${film} is not there: run \`npm run render:both\` first`);
    run('ffmpeg', ['-v', 'error', '-y', '-i', film, '-vf', `select='${FRAMES.map((n) => `eq(n,${n})`).join('+')}',scale=${tall ? 540 : 960}:-1:flags=lanczos`, '-fps_mode', 'passthrough', `${tmp}/${shape}-%d.png`]);
    run('montage', ['-background', '#D9DCDD', ...FRAMES.map((_, i) => `${tmp}/${shape}-${i + 1}.png`), '-tile', tall ? '5x2' : '3x3', '-geometry', '+14+14', '-depth', '8', out]);
    console.log(`${out.slice(HERE.length)}: frames ${FRAMES.join(', ')}, ${(readFileSync(out).length / 1e6).toFixed(2)} MB`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
