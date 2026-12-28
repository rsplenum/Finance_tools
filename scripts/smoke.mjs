/**
 * `node scripts/smoke.mjs` (CHK5, D-TECH-141): the site works. After `npm run build`, every built page is opened once, at
 * a phone's width, and on a tool its worked example is loaded and its three files taken (CHECKS3: the PDF, the Excel and
 * the Word copy, each a real file of its kind, made in this browser). A page fails only on what breaks it for everyone: not
 * HTTP 200, a script error, a console error, a missing file, an interactive part that never starts, a worked example that
 * makes no paper or a download that brings no file; on privacy, a request to any other host (the promise that nothing
 * leaves the reader's browser, rule 19); and on the ad rules, the built pages read by scripts/ads-check.mjs.
 * CHECKS3 (Rahul, 13-12-2026, "bring them back"): accessibility and overflow are checked again, on each page as it opens and
 * again with its worked example in: axe-core (WCAG 2.2 A and AA) at 390 px light and 1440 px dark, and no sideways scroll
 * at 320 px (WCAG 1.4.10 reflow), 390 px and 1440 px. The look and the words stay Rahul's, by eye. The figures are the
 * engine's tests' (vitest).
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { checkBuiltAds } from './ads-check.mjs';
import { launch } from './browser.mjs';
import { readReport } from './overlap.mjs';
import { DIST, serveDist } from './serve-dist.mjs';

/** Every built page: each index.html under site/dist, as its path, and the page not found (404.html), as it is served. */
export function pagesIn(dir = DIST) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (n.startsWith('_')) continue;
      if (statSync(p).isDirectory()) walk(p);
      else if (d === dir && n === '404.html') out.push('/404.html');
      else if (n === 'index.html') out.push(`/${relative(dir, d).split(sep).join('/')}${d === dir ? '' : '/'}`.replace(/^\/\/$/, '/'));
    }
  };
  walk(dir);
  return out.sort();
}

// `npm run smoke -- /project-report/` opens the pages named alone; with none named, all of them, as CI does.
const named = process.argv.slice(2), pages = pagesIn().filter((p) => !named.length || named.includes(p));
if (!pages.length) {
  console.error('smoke: no built page in site/dist; run npm run build first');
  process.exit(1);
}
/** The first bytes of each file a tool makes: a PDF, and the Excel and Word copies (zip files). */
const KINDS = { pdf: '%PDF-', xlsx: 'PK', docx: 'PK' };
const found = [], examples = [], files = [], tablesRead = [];
const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

/**
 * Accessibility (axe-core, WCAG 2.2 A and AA) and sideways scroll on the page as it stands. axe reads from the top with the
 * fonts in, sticky bars set in the flow and animations ended, as the old design checks did (a control under a sticky bar or
 * text mid-fade is not a fault a reader meets).
 */
async function audit(page, where, { axe = true } = {}) {
  const out = [];
  // `main` clips what runs past the screen (overflow-x: clip), so the page never scrolls sideways: what is too wide is cut
  // off instead. So each thing a reader sees is measured against the screen's edges, unless a box it sits in scrolls or
  // clips on purpose (a table that scrolls, the steps that slide).
  const wide = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, ROOTS = new Set([document.documentElement, document.body, document.querySelector('main')]);
    const held = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (!ROOTS.has(e) && getComputedStyle(e).overflowX !== 'visible') return true; return false; };
    const out = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.right > W + 1 || r.left < -1); };
    const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('[aria-hidden="true"]');
    const hits = [...document.querySelectorAll('body *')].filter((el) => !/^(SCRIPT|STYLE|TEMPLATE|svg|path)$/.test(el.tagName) && seen(el) && out(el) && !held(el));
    return hits.filter((el) => !hits.includes(el.parentElement)).slice(0, 3).map((el) => {
      const r = el.getBoundingClientRect();
      return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.dataset.testid ? `[${el.dataset.testid}]` : ''} "${(el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.left)}..${Math.round(r.right)} px of ${W}`;
    });
  });
  for (const x of wide) out.push(`runs past the screen: ${x}`);
  if (axe) {
    await page.evaluate(AXE);
    const hits = await page.evaluate(async () => {
      await document.fonts.ready;
      const y = scrollY;
      const stuck = [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'sticky');
      const was = stuck.map((el) => ['position', 'top'].map((k) => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]));
      for (const el of stuck) { el.style.setProperty('position', 'relative', 'important'); el.style.setProperty('top', 'auto', 'important'); }
      scrollTo({ top: 0, behavior: 'instant' });
      const names = [...document.querySelectorAll('[data-logo]')];
      for (const a of names) a.dispatchEvent(new PointerEvent('pointerenter'));
      await Promise.race([new Promise((r) => setTimeout(r, 3000)),
        Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})))]);
      const r = (await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'],
      })).violations.map((x) => `${x.id} (${x.impact}, ${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      for (const a of names) a.dispatchEvent(new PointerEvent('pointerleave'));
      stuck.forEach((el, k) => was[k].forEach(([p, v, i]) => (v ? el.style.setProperty(p, v, i) : el.style.removeProperty(p))));
      scrollTo({ top: y, behavior: 'instant' });
      return r;
    });
    for (const x of hits) out.push(`axe: ${x}`);
  }
  return out.map((x) => `${where}: ${x}`);
}

/** Opens the page, waits for its parts to start and loads its worked example if it has one; true if one was loaded. */
async function openAndLoad(page, url, v) {
  const res = await page.goto(url, { waitUntil: 'networkidle' });
  if (res?.status() !== 200) v(`HTTP ${res?.status()}`);
  await page.waitForFunction(() => ![...document.querySelectorAll('astro-island[ssr]')].some((i) => !i.closest('details:not([open])')), null, { timeout: 10000 })
    .catch(() => v('an interactive part did not start'));
  return true;
}
async function loadExample(page) {
  const example = page.getByTestId('example-load').first();
  if (!(await example.isVisible().catch(() => false))) return false;
  await example.click();
  // Where the button opens a list of worked cases, the first is picked: the click alone loads nothing.
  const pick = page.locator('[data-testid^="example-pick-"]').first();
  if (await pick.isVisible().catch(() => false)) await pick.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  return true;
}
/** The project report's notepad (PR-23): on a phone its bar opens it; each of its four pages is audited, the Report page last, where the download is. */
async function openPad(page, where) {
  const bar = page.getByTestId('officer-bar'), out = [];
  // A case that misses a benchmark holds its report back (UX-101.4): a plan is used first, as its owner would, and the report must then open.
  const shut = page.locator('[data-testid="pad-tab-report"][aria-disabled="true"]');
  if (await shut.count()) {
    await page.locator('[data-testid*="-stance-"]:visible:not([disabled])').first().click(); await page.waitForTimeout(500);
    await page.locator('[data-testid$="-plan-use"]:visible').first().click(); await page.waitForTimeout(900);
    if (await shut.count()) { out.push(`${where}: the report stays shut once a plan is used`); return out; }
  }
  if (await bar.isVisible().catch(() => false)) await bar.click();
  for (const tab of ['notes', 'glance', 'assumed', 'report']) {
    const t = page.getByTestId(`pad-tab-${tab}`);
    if (!(await t.isVisible().catch(() => false))) return out;
    await t.click();
    await page.waitForTimeout(350);
    out.push(...await audit(page, `${where}, the notepad's ${tab} page`));
    // Every table of the Report, a chapter at a time: no two cells' words touch, none leaves its cell, no chip is cut (UX-99.3d).
    if (tab === 'report') {
      const read = await readReport(page); tablesRead.push(`${where} ${read.tables}`);
      out.push(...read.out.map((x) => `${where}, the Report: ${x}`));
      if (!read.tables) out.push(`${where}, the Report: no table was read`);
    }
  }
  return out;
}
// The ad rules on the built pages as they ship (D-ADS, scripts/ads-check.mjs): no browser needed.
for (const x of await checkBuiltAds()) found.push(`ads: ${x}`);
const { BASE, server } = await serveDist();
const browser = await launch();
const T0 = Date.now();
for (const path of pages) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  // The worker's API is not served here: it answers 204 empty, so a page is judged on itself.
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  const v = (m) => found.push(`${path}: ${m}`);
  page.on('request', (r) => { const o = new URL(r.url()).origin; if (o !== BASE && /^https?:/.test(o)) v(`a request to ${o}: nothing is fetched from another host`); });
  page.on('pageerror', (e) => v(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') v(`console error: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !new URL(r.url()).pathname.startsWith('/api/')) v(`missing file ${new URL(r.url()).pathname} (${r.status()})`); });
  try {
    await openAndLoad(page, BASE + path, v);
    found.push(...await audit(page, `${path} 390 px`));
    await page.setViewportSize({ width: 320, height: 700 });
    found.push(...await audit(page, `${path} 320 px`, { axe: false }));
    await page.setViewportSize({ width: 390, height: 844 });
    if (await loadExample(page)) {
      examples.push(path);
      found.push(...await audit(page, `${path} 390 px, example in`));
      await page.setViewportSize({ width: 320, height: 700 });
      found.push(...await audit(page, `${path} 320 px, example in`, { axe: false }));
      await page.setViewportSize({ width: 390, height: 844 });
      // A worked case is a whole case: its paper can be taken at once, as a PDF, an Excel and a Word copy.
      found.push(...await openPad(page, `${path} 390 px`));
      const format = page.locator('[data-testid="rep-format"], [data-testid="cma-format"], [data-testid="dscr-format"], [data-testid="elig-format"]').first();
      for (const [kind, head] of Object.entries(KINDS)) {
        if (await format.isVisible().catch(() => false)) await format.selectOption(kind);
        const button = page.locator(`[data-testid$="download-${kind}"]`).first();
        if (!(await button.isVisible().catch(() => false))) { v(`the worked example shows no ${kind.toUpperCase()} download`); continue; }
        const [file] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), button.click()]).catch((e) => [null, e]);
        const bytes = file && await file.path().then((p) => p && readFile(p), () => null);
        if (!bytes) v(`the ${kind.toUpperCase()} download brought no file`);
        else if (bytes.length < 1000 || bytes.subarray(0, head.length).toString('latin1') !== head) v(`the ${kind.toUpperCase()} download is not a ${kind.toUpperCase()} file (${bytes.length} bytes)`);
        else files.push(kind);
      }
    }
  } catch (e) {
    v(`stopped: ${String(e.message).split('\n')[0]}`);
  }
  await ctx.close();
  // The desk: 1440 px, dark, as it opens and with its worked example in (the downloads were taken above).
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await desk.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  const dp = await desk.newPage();
  try {
    await openAndLoad(dp, BASE + path, v);
    found.push(...await audit(dp, `${path} 1440 px dark`));
    if (await loadExample(dp)) found.push(...await audit(dp, `${path} 1440 px dark, example in`), ...await openPad(dp, `${path} 1440 px dark`));
  } catch (e) {
    v(`1440 px stopped: ${String(e.message).split('\n')[0]}`);
  }
  await desk.close();
}
await browser.close();
server.close();
console.log(`smoke: ${pages.length} pages opened, a worked example loaded on ${examples.join(' ') || 'none'}, ${files.length} files taken, ${tablesRead.join('; ') || 'no'} report tables read: ${found.length} faults (${Math.round((Date.now() - T0) / 1000)} s)`);
for (const x of found) console.log(`  - ${x}`);
if (process.env.GITHUB_ACTIONS) for (const x of found) console.log(`::error title=smoke::${x.replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
process.exitCode = found.length ? 1 : 0;
