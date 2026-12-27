/**
 * Finds and mends a frame where the browser left out a panel. A picture drawn once cannot show it: a white card gone from
 * an off-white ground is a faint change, and a moving scene hides it. So the film is drawn a second time and the two are
 * compared; where they differ, the frame drawn alone says which is right, and the stretch between two key frames is drawn
 * again and put in the film's place. Nothing else is encoded twice.
 */
import { mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const N = 160, SIZE = N * N, FPS = 30;
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr.slice(-400)}`); return r.stdout; };
/** The brightness of every frame on a grid of 160 by 160; a still is first turned into the film's own colours. */
const grid = (file, still) => new Promise((resolve, reject) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vf', `${still ? 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,' : ''}extractplanes=y,scale=${N}:${N}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']), out = [];
  p.stdout.on('data', (c) => out.push(c)); p.on('error', reject); p.on('close', (code) => (code ? reject(new Error(`ffmpeg stopped with ${code} on ${file}`)) : resolve(Buffer.concat(out))));
});
const unlike = (a, i, b, j) => { let n = 0; for (let k = 0; k < SIZE; k++) if (Math.abs(a[i * SIZE + k] - b[j * SIZE + k]) > 8) n++; return n >= 12; };
const keysOf = (file) => run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', file]).trim().split('\n').filter((l) => l.includes(',K')).map((l) => Math.round(parseFloat(l) * FPS)).sort((a, b) => a - b);
const headOf = (file) => run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_data', '-show_entries', 'stream=extradata', '-of', 'csv=p=0', file]);

/** The ticks a second that a file's times are counted in: a join of two that differ plays at the wrong speed. */
const ticksOf = (file) => run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base', '-of', 'csv=p=0', file]).trim().replace(/^1\/|,$/g, '');

/** `draw({ outputLocation, frameRange })` renders a silent stretch; `still(frame, file)` one frame. Returns the frames mended. */
export const mend = async ({ file, second, total, draw, still }) => {
  const dir = mkdtempSync(`${tmpdir()}/mend-`), alone = new Map(), mended = new Set(), b = await grid(second);
  if (b.length !== total * SIZE) throw new Error(`${second} holds ${b.length / SIZE} frames, not ${total}`);
  try {
    for (let go = 0; ; go++) {
      const a = await grid(file), bad = [];
      if (a.length !== total * SIZE) throw new Error(`${file} holds ${a.length / SIZE} frames, not ${total}`);
      const differ = Array.from({ length: total }, (_, f) => f).filter((f) => unlike(a, f, b, f));
      if (differ.length > 60) throw new Error(`the two drawings differ in ${differ.length} frames: is ${second} from an older cut?`);
      for (const f of differ) { if (!alone.has(f)) { const p = `${dir}/${f}.png`; await still(f, p); alone.set(f, await grid(p, true)); } if (unlike(a, f, alone.get(f), 0)) bad.push(f); }
      if (!go) console.log(`drawn twice: ${differ.length ? `differ at ${differ.join(', ')}; the film is wrong at ${bad.join(', ') || 'none'}` : 'the same in every frame'}`);
      if (!bad.length) return [...mended];
      if (go === 12) throw new Error(`the browser still leaves out part of frames ${bad.join(', ')}`);
      const keys = keysOf(file), from = Math.max(...keys.filter((k) => k <= bad[0])), to = Math.min(total, ...keys.filter((k) => k > bad[0]));
      const at = [from, to].filter((n) => n > 0 && n < total), parts = [0, ...at], i = parts.indexOf(from);
      run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map', '0:v', '-c', 'copy', ...(at.length ? ['-f', 'segment', '-segment_frames', at.join(','), '-reset_timestamps', '1', '-segment_format', 'mp4', `${dir}/%d.mp4`] : [`${dir}/0.mp4`])]);
      const was = headOf(`${dir}/${i}.mp4`), ticks = ticksOf(`${dir}/${i}.mp4`);
      await draw({ outputLocation: `${dir}/new.mp4`, frameRange: [from, to - 1] });
      run('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/new.mp4`, '-map', '0:v', '-c', 'copy', '-video_track_timescale', ticks, `${dir}/${i}.mp4`]);
      if (headOf(`${dir}/${i}.mp4`) !== was) throw new Error('the new stretch is encoded differently from the film');
      writeFileSync(`${dir}/list.txt`, parts.map((p, n) => `file '${dir}/${n}.mp4'\nduration ${(((parts[n + 1] ?? total) - p) / FPS).toFixed(6)}\n`).join(''));
      run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-i', file, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', `${file}.new.mp4`]);
      const times = run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', `${file}.new.mp4`]).trim().split('\n').map(parseFloat);
      if (times.length !== total || times.some((t, f) => Math.abs(t - f / FPS) > 0.002)) throw new Error(`the join is off: ${times.length} frames, first late at ${times.findIndex((t, f) => Math.abs(t - f / FPS) > 0.002)}`);
      renameSync(`${file}.new.mp4`, file);
      bad.filter((f) => f < to).forEach((f) => mended.add(f)); console.log(`drew ${from} to ${to - 1} again`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
};
