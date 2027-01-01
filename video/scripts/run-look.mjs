/**
 * Looks at the eighth film quickly, outside Remotion: `node scripts/run-look.mjs <out folder> <times, or from:to:fps> [--passes n] [--w px]`.
 * One page draws the frames asked for as jpg files named by their time; it prints how long each took.
 */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('..', import.meta.url)), req = createRequire(`${HERE}package.json`), esbuild = createRequire(req.resolve('@remotion/bundler'))('esbuild');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : Number(process.argv[i + 1]); }, [out, ask] = process.argv.slice(2), W = opt('w', 800), H = Math.round(W * 9 / 16), P = opt('passes', 12);
const times = ask.includes(':') ? (() => { const [a, b, f] = ask.split(':').map(Number); return Array.from({ length: Math.floor((b - a) * f) + 1 }, (_, i) => a + i / f); })() : ask.split(',').map(Number);
const js = (await esbuild.build({ stdin: { contents: `import {start} from './src/run/film';window.go=start;`, resolveDir: HERE, loader: 'ts' }, bundle: true, write: false, format: 'iife', loader: { '.json': 'json' } })).outputFiles[0].text;
const srv = createServer((q, r) => { if (q.url === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><canvas id=c></canvas><script src=/a.js></script>'); } else if (q.url === '/a.js') r.end(js); else try { r.end(readFileSync(`${HERE}public${q.url}`)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const { chromium } = createRequire('/')('playwright'); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('console', (m) => console.log('page:', m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('error:', String(e.stack).slice(0, 600)));
await p.goto(`http://localhost:${srv.address().port}/`); mkdirSync(out, { recursive: true });
await p.evaluate(async ([w, h, s]) => { window.film = await window.go(document.getElementById('c'), w, h, (n) => `/${n}`, s); }, [W, H, opt('shadow', 2048)]);
let all = 0; for (const t of times) { const a = Date.now(); const d = await p.evaluate(([x, n]) => { window.film(x, n); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, [t, P]); all += Date.now() - a; writeFileSync(`${out}/${t.toFixed(3).padStart(7, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
console.log(`${times.length} frames, ${(all / times.length / 1000).toFixed(2)} s each`); await b.close(); srv.close();
