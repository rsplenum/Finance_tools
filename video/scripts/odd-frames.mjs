/**
 * Finds a frame the browser drew badly: a patch of it differs from the frame before and the frame after, while those two
 * agree there. `node scripts/odd-frames.mjs out/flagship-16x9.mp4`. A fast move shows up too; look at each.
 * A frame marked BROKEN is odd over more of the picture than the scene itself moved, so the browser dropped something.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const W = 64, H = 64, SIZE = W * H;
export const oddFrames = (file) => new Promise((resolve, reject) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-']), chunks = [];
  p.stdout.on('data', (c) => chunks.push(c)); p.on('error', reject);
  p.on('close', (code) => {
    if (code) return reject(new Error(`ffmpeg stopped with ${code}`));
    const b = Buffer.concat(chunks), n = b.length / SIZE, odd = [];
    for (let f = 1; f < n - 1; f++) { let bad = 0, moved = 0; for (let i = 0; i < SIZE; i++) { const a = b[(f - 1) * SIZE + i], x = b[f * SIZE + i], c = b[(f + 1) * SIZE + i]; if (Math.min(Math.abs(x - a), Math.abs(x - c)) > 40 && Math.abs(a - c) < 14) bad++; if (Math.abs(a - c) >= 14) moved++; } if (bad >= 24) odd.push(`${f}(${bad})${moved < bad ? 'BROKEN' : ''}`); }
    resolve(odd);
  });
});
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log((await oddFrames(process.argv[2])).join(' ') || 'none');
