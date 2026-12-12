/**
 * `node scripts/smoke.mjs` (CHK5, D-TECH-141): the site works. After `npm run build`, every built page is opened once, at
 * a phone's width, and on a tool its worked example is loaded. A page fails only on what breaks it for everyone: not
 * HTTP 200, a script error, a console error, a missing file, or an interactive part that never starts; and on privacy,
 * a request to any other host (the promise that nothing leaves the reader's browser, rule 19). The look, the
 * words and the layout are never checked: Rahul reviews them by eye (Rahul, 12-12-2026: "The UI/UX checks have not served
 * me well at all"). The figures are the engine's tests' (vitest).
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { launch } from './browser.mjs';
import { DIST, serveDist } from './serve-dist.mjs';

/** Every built page: each index.html under site/dist, as its path. */
export function pagesIn(dir = DIST) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (n.startsWith('_')) continue;
      if (statSync(p).isDirectory()) walk(p);
      else if (n === 'index.html') out.push(`/${relative(dir, d).split(sep).join('/')}${d === dir ? '' : '/'}`.replace(/^\/\/$/, '/'));
    }
  };
  walk(dir);
  return out.sort();
}

const pages = pagesIn();
if (!pages.length) {
  console.error('smoke: no built page in site/dist; run npm run build first');
  process.exit(1);
}
const { BASE, server } = await serveDist();
const browser = await launch();
const found = [], examples = [];
const T0 = Date.now();
for (const path of pages) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // The worker's API is not served here: it answers 204 empty, so a page is judged on itself.
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  const v = (m) => found.push(`${path}: ${m}`);
  page.on('request', (r) => { const o = new URL(r.url()).origin; if (o !== BASE && /^https?:/.test(o)) v(`a request to ${o}: nothing is fetched from another host`); });
  page.on('pageerror', (e) => v(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') v(`console error: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !new URL(r.url()).pathname.startsWith('/api/')) v(`missing file ${new URL(r.url()).pathname} (${r.status()})`); });
  try {
    const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
    if (res?.status() !== 200) v(`HTTP ${res?.status()}`);
    await page.waitForFunction(() => ![...document.querySelectorAll('astro-island[ssr]')].some((i) => !i.closest('details:not([open])')), null, { timeout: 10000 })
      .catch(() => v('an interactive part did not start'));
    const example = page.getByTestId('example-load').first();
    if (await example.isVisible().catch(() => false)) {
      await example.click();
      examples.push(path);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(500);
    }
  } catch (e) {
    v(`stopped: ${String(e.message).split('\n')[0]}`);
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log(`smoke: ${pages.length} pages opened, a worked example loaded on ${examples.join(' ') || 'none'}: ${found.length} faults (${Math.round((Date.now() - T0) / 1000)} s)`);
for (const x of found) console.log(`  - ${x}`);
if (process.env.GITHUB_ACTIONS) for (const x of found) console.log(`::error title=smoke::${x.replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
process.exitCode = found.length ? 1 : 0;
