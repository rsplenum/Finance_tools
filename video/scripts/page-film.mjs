/** The blank page: `node scripts/page-film.mjs look 1,12.5,40` draws those seconds into out/page/; `node scripts/page-film.mjs cut` draws the whole cut (silent) in four pieces at once, then lays the site's own sound under it, copied bit for bit. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = `${ROOT}out/page`, browser = process.env.CHROME ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : null), [, , what = 'cut', arg] = process.argv;
mkdirSync(OUT, { recursive: true });
const common = { inputProps: { sound: false }, browserExecutable: browser, chromeMode: 'chrome-for-testing', timeoutInMilliseconds: 120000 }, serveUrl = await bundle({ entryPoint: `${ROOT}src/index.ts` }), composition = await selectComposition({ serveUrl, id: 'Page', ...common }), N = composition.durationInFrames;
if (what === 'look') { const list = arg.split(',').map(Number), one = async () => { for (let t; (t = list.shift()) !== undefined;) await renderStill({ ...common, composition, serveUrl, frame: Math.min(N - 1, Math.round(t * 30)), output: `${OUT}/t${t.toFixed(2).padStart(5, '0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 88 }); }; await Promise.all([one(), one(), one(), one()]); process.exit(0); }
const H = 4, part = (i) => `${OUT}/p${i}.mp4`, edge = (i) => Math.round((N * i) / H), t0 = Date.now();
await Promise.all(Array.from({ length: H }, (_, i) => renderMedia({ ...common, composition, serveUrl, codec: 'h264', colorSpace: 'bt709', crf: 14, x264Preset: 'veryfast', imageFormat: 'jpeg', jpegQuality: 95, muted: true, concurrency: 1, frameRange: [edge(i), edge(i + 1) - 1], outputLocation: part(i) })));
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); writeFileSync(`${OUT}/list.txt`, Array.from({ length: H }, (_, i) => `file '${part(i)}'`).join('\n'));
ff('-f', 'concat', '-safe', '0', '-i', `${OUT}/list.txt`, '-i', `${ROOT}../site/public/film/v7/arthaganit.mp4`, '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}/cut.mp4`);
console.log(`${OUT}/cut.mp4`, Math.round((Date.now() - t0) / 1000), 's');
