/**
 * Renders “The run”, a version set aside before it was filmed: `node scripts/run-film.mjs [--passes 10] [--sound file.wav]`.
 * It is drawn in pieces of 60 frames, a few at a time (--hands 4), into out/run/. A piece already there is kept, so a stopped render goes on
 * where it was; empty out/run/ after changing a set. With every piece there it joins them, lays under them the sound the film on the site already has, copied bit for bit (or --sound), and writes
 * the two sizes and the poster into site/public/film/run/.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = `${ROOT}out/run`, SITE = `${ROOT}../site/public/film/run`, opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const passes = Number(opt('passes', 10)), given = opt('sound', null), sound = given ?? `${OUT}/sound.m4a`, STEP = 60, browser = process.env.CHROME ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : null);
mkdirSync(OUT, { recursive: true }); mkdirSync(SITE, { recursive: true });
const inputProps = { passes, shadow: 2048, sound: false }, chromiumOptions = { gl: 'swangle' }, common = { inputProps, chromiumOptions, browserExecutable: browser, chromeMode: 'chrome-for-testing', timeoutInMilliseconds: 240000 };
const serveUrl = await bundle({ entryPoint: `${ROOT}src/index.ts` }), composition = await selectComposition({ serveUrl, id: 'Run', ...common }), N = composition.durationInFrames;
const parts = Array.from({ length: Math.ceil(N / STEP) }, (_, i) => ({ f: `${OUT}/${String(i).padStart(2, '0')}.mp4`, r: [i * STEP, Math.min(N, (i + 1) * STEP) - 1] })), left = parts.filter((p) => !existsSync(p.f)), t0 = Date.now(); let done = 0; const total = left.length;
const work = async () => { for (let p; (p = left.shift());) { await renderMedia({ ...common, composition, serveUrl, codec: 'h264', colorSpace: 'bt709', crf: 8, x264Preset: 'fast', imageFormat: 'png', muted: true, concurrency: 1, frameRange: p.r, outputLocation: `${p.f}.part.mp4`, logLevel: 'error' }); renameSync(`${p.f}.part.mp4`, p.f); console.log(`${++done} of ${total}, ${((Date.now() - t0) / 60000).toFixed(1)} min`); } };
await Promise.all(Array.from({ length: Number(opt('hands', 4)) }, work));
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); writeFileSync(`${OUT}/list.txt`, parts.map((p) => `file '${p.f}'`).join('\n')); ff('-f', 'concat', '-safe', '0', '-i', `${OUT}/list.txt`, '-c', 'copy', `${OUT}/film.mp4`);
if (!given && !existsSync(sound)) ff('-i', `${ROOT}../site/public/film/v7/arthaganit.mp4`, '-vn', '-c:a', 'copy', sound); // the sound already on the site, bit for bit
const x264 = ['-c:v', 'libx264', '-preset', 'veryslow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'], tone = ['-map', '0:v', '-map', '1:a', ...(given ? ['-c:a', 'aac', '-b:a', '160k'] : ['-c:a', 'copy'])];
ff('-i', `${OUT}/film.mp4`, '-i', sound, ...tone, ...x264, '-crf', '23', '-maxrate', '1400k', '-bufsize', '4200k', `${SITE}/arthaganit.mp4`);
ff('-i', `${OUT}/film.mp4`, '-i', sound, ...tone, '-vf', 'scale=960:540:flags=lanczos', ...x264, '-crf', '25', '-maxrate', '620k', '-bufsize', '1900k', `${SITE}/arthaganit-small.mp4`);
ff('-ss', opt('poster', '1.2'), '-i', `${OUT}/film.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '84', `${SITE}/arthaganit.webp`);
