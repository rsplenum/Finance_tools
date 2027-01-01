/**
 * Every job of a film or a picture made in the dot language (TEMPLATE.md), by its file's name in src/dots/films.
 *   node scripts/dots.mjs look <film> <folder> <times, or from:to:fps> [--w 800] [--passes 4] [--sheet 4]
 *     draws the moments asked for, fast, and with --sheet lays them on one page, that many across.
 *   node scripts/dots.mjs film <film> <folder> [--sound file.mp4]   the film, 1600 x 900 at 60 a second, and its small copy and poster.
 *   node scripts/dots.mjs still <film> <file.png> <time> [--w 3200]   one sharp picture, for a page, a post or a paper.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('..', import.meta.url)), req = createRequire(`${HERE}package.json`), esbuild = createRequire(req.resolve('@remotion/bundler'))('esbuild');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : Number.isNaN(Number(process.argv[i + 1])) ? process.argv[i + 1] : Number(process.argv[i + 1]); }, [job, name, out, ask] = process.argv.slice(2);
const js = (await esbuild.build({ stdin: { contents: `import {film} from './src/dots/films/${name}';import {start} from './src/dots/stage';window.film=film;window.go=start;`, resolveDir: HERE, loader: 'ts' }, bundle: true, write: false, format: 'iife', loader: { '.json': 'json' } })).outputFiles[0].text;
const srv = createServer((q, r) => { if (q.url === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><canvas id=c></canvas><script src=/a.js></script>'); } else if (q.url === '/a.js') r.end(js); else try { r.end(readFileSync(`${HERE}public${q.url}`)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const { chromium } = createRequire('/')('playwright'), browsers = [];
/** A page that can draw any moment of the film, as a jpg or a png. */
async function hand(w, type = 'image/jpeg', q = 0.93) {
  const b = await chromium.launch(), p = await b.newPage(); browsers.push(b); p.on('console', (m) => console.log('page:', m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('error:', String(e.stack).slice(0, 700)));
  await p.goto(`http://localhost:${srv.address().port}/`); const info = await p.evaluate(async ([W, H]) => { window.draw = await window.go(window.film, document.getElementById('c'), W, H, (n) => `/${n}`); return { frames: window.film.frames, poster: window.film.poster }; }, [w, Math.round(w * 9 / 16)]);
  return { info, at: async (t, passes) => Buffer.from((await p.evaluate(([x, n, k, j]) => { window.draw(x, n); return document.getElementById('c').toDataURL(k, j); }, [t, passes, type, q])).split(',')[1], 'base64') };
}
const end = async () => { await Promise.all(browsers.map((b) => b.close())); srv.close(); };

if (job === 'look') {
  const times = ask.includes(':') ? (() => { const [a, b, f] = ask.split(':').map(Number); return Array.from({ length: Math.floor((b - a) * f + 1e-6) + 1 }, (_, i) => a + i / f); })() : ask.split(',').map(Number), n = Math.min(4, times.length), P = opt('passes', 4); mkdirSync(out, { recursive: true });
  const began = Date.now(), files = times.map((t) => `${out}/${t.toFixed(3).padStart(7, '0')}.jpg`), hands = await Promise.all(Array.from({ length: n }, () => hand(opt('w', 800)))); let i = 0;
  await Promise.all(hands.map(async (h) => { while (i < times.length) { const k = i++; writeFileSync(files[k], await h.at(times[k], P)); } })); console.log(`${times.length} frames in ${((Date.now() - began) / 1000).toFixed(1)} s`); await end();
  const across = opt('sheet', 0); if (across) execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, k) => `[${k}]scale=${opt('cell', 640)}:-2[s${k}]`).join(';')};${files.map((_, k) => `[s${k}]`).join('')}concat=n=${files.length}:v=1,tile=${across}x${Math.ceil(files.length / across)}:padding=6:color=white`, '-frames:v', '1', `${out}/sheet.jpg`]);
} else if (job === 'still') {
  const h = await hand(opt('w', 3200), 'image/png'); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, await h.at(ask === undefined ? h.info.poster : Number(ask), 1)); await end(); console.log(out);
} else if (job === 'film') {
  const P = opt('passes', 12), N = 4, W = opt('w', 1600), fps = 60, hands = await Promise.all(Array.from({ length: N }, () => hand(W, 'image/jpeg', 0.96))), { frames, poster } = hands[0].info, size = 60, tmp = `${HERE}out/${name}`; mkdirSync(tmp, { recursive: true }); mkdirSync(out, { recursive: true });
  const enc = (to, w, crf) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', `scale=${w}:-2:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', to], { stdio: ['pipe', 'inherit', 'inherit'] });
  const big = enc(`${tmp}/silent.mp4`, W, 17), ready = new Map(); let next = 0, sent = 0; const began = Date.now(); let wake = () => {};
  const work = Promise.all(hands.map(async (h) => { while (next < frames) { const k = next++; while (k > sent + size * 4) await new Promise((r) => setTimeout(r, 40)); ready.set(k, await h.at(k / fps, P)); wake(); } }));
  while (sent < frames) { const f = ready.get(sent); if (!f) { await new Promise((r) => { wake = r; setTimeout(r, 200); }); continue; } ready.delete(sent); if (!big.stdin.write(f)) await new Promise((r) => big.stdin.once('drain', r)); if (++sent % 300 === 0) console.log(`${sent} of ${frames}, ${((Date.now() - began) / sent).toFixed(0)} ms each`); }
  await work; big.stdin.end(); await new Promise((r) => big.on('close', r)); writeFileSync(`${tmp}/poster.png`, await (async () => { const h = await hand(W, 'image/png'); return h.at(poster, P); })()); await end();
  // The master stays in out/; the two copies that are shown are made from it together: 60 a second for a desktop, 30 and 960 wide for a phone.
  const sound = opt('sound', ''), copy = (to, vf, crf) => new Promise((r, no) => spawn('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/silent.mp4`, ...(sound ? ['-i', sound, '-map', '0:v', '-map', '1:a', '-c:a', 'copy'] : []), ...vf, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', to], { stdio: 'inherit' }).on('close', (k) => (k ? no(new Error(to)) : r())));
  await Promise.all([copy(`${out}/${opt('as', name)}.mp4`, [], opt('crf', 26)), copy(`${out}/${opt('as', name)}-small.mp4`, ['-vf', 'fps=30,scale=960:-2:flags=lanczos'], opt('crf', 26))]); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/poster.png`, '-c:v', 'libwebp', '-quality', '82', `${out}/${opt('as', name)}.webp`]); console.log(`${out}: ${frames} frames in ${((Date.now() - began) / 1000).toFixed(0)} s`);
} else { console.log('look, still or film'); await end(); }
