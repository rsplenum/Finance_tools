/**
 * GRID1's before and after (docs/rows/GRID1.md): the home, the DSCR with a result and the CMA with case K, at 390 and
 * 1440 px, light and dark, from a built site folder. Each shot is the first screen and one more (two screens tall, not
 * the whole page, so the files stay small), saved as JPEG.
 *
 *   node scripts/shots-grid1.mjs <dist folder> <out folder> <tag>
 */
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { launch } from './browser.mjs';
import { STATES } from './design-checks.mjs';

const [dist, out, tag] = process.argv.slice(2).map((a, i) => (i < 2 ? resolve(a) + '/' : a));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(dist, p));
  try { if (!file.startsWith(dist)) throw 0; res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file)); }
  catch { res.writeHead(404).end('not found'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}`;
await mkdir(out, { recursive: true });
const browser = await launch();
const PAGES = [['home', '/', null, 0], ['home-tools', '/', null, 2.2], ['home-closing', '/', null, -1], ['dscr', '/dscr/', 'result', 0], ['dscr-desk', '/dscr/', 'result', 'band'], ['cma', '/cma/', 'result', 0]];
for (const [name, path, state, at] of PAGES) for (const [w, h] of [[390, 844], [1440, 900]]) for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  if (state) await STATES[path][state](page).catch((e) => console.log(name, 'state failed', e.message.split('\n')[0]));
  // Where the shot starts: a share of the page's screens, the foot (-1), or a mark's top.
  const y = await page.evaluate(([at]) => {
    if (typeof at === 'string') { const el = document.querySelector(at === 'band' ? '.band-desk' : `#${at}`); return el ? scrollY + el.getBoundingClientRect().top - 120 : 0; }
    if (at < 0) { const el = document.querySelector('[data-ag="closing"]'); return el ? scrollY + el.getBoundingClientRect().top - 80 : 0; }
    return at * innerHeight;
  }, [at]);
  await page.evaluate((y) => scrollTo(0, y), y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}${name}-${w}-${scheme}-${tag}.jpg`, type: 'jpeg', quality: 72, clip: { x: 0, y: Math.max(0, y), width: w, height: Math.min(h * 1.6, 1400) }, fullPage: true });
  await ctx.close();
}
await browser.close(); server.close();
console.log('shots in', out);
