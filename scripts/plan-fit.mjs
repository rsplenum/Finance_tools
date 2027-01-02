/**
 * The estimate's floor plan on the built page (UX-138, Rahul's review of 02-01-2027), at 360, 390 and 1440 px: on a 4 BHK
 * house of two floors and a flat, no electrical point touches a room's name or size, by the letters as the browser draws them;
 * every line of a list under the plan, its bullet included, starts inside the notes' own margin; and after two rooms are
 * swapped, the broken rules and the buttons under them stand whole, At a glance and full screen, with the drawing in view.
 * `npm run smoke` runs it (CI). By itself, after `npm run build`: `node scripts/plan-fit.mjs [folder for the pictures]`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SEED = JSON.parse(readFileSync(new URL('../tests/fixtures/drafts.json', import.meta.url), 'utf8')).estimateHome;
const HOMES = { flat: {}, house: { kind: 'build', home: null, floors: 2, city: 'hyderabad', area: '3,000', bhk: '4', level: 3 } };
const SWAP = { flat: ['kitchen', 'bath-1'], house: ['kitchen', 'passage'] };

/** Each point nearer than 1.5 px to the letters of a name or a size, edge to edge. */
const touching = () => {
  const svg = [...document.querySelectorAll('svg[data-plan]')].find((e) => e.getClientRects().length), k = svg.getScreenCTM().a;
  const words = [...svg.querySelectorAll('text[text-anchor="middle"]')].map((t) => { const s = +t.getAttribute('font-size'), half = t.getComputedTextLength() / 2, y = +t.getAttribute('y'); return { text: t.textContent, x: +t.getAttribute('x'), y, half, top: y - 0.73 * s }; });
  return { read: words.length, near: [...svg.querySelectorAll('circle')].flatMap((c) => words.flatMap((t) => {
    const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), px = (Math.hypot(Math.max(0, Math.abs(x - t.x) - t.half), Math.max(0, t.top - y, y - t.y)) - +c.getAttribute('r')) * k;
    return px < 1.5 ? [`${t.text} (${px.toFixed(1)} px)`] : [];
  })) };
};
/** Where the lists start against their block's own content edge, and the rules and buttons against what scrolls them. */
const stands = () => {
  const seen = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length);
  const rules = seen('[data-testid="est-drawn-plan-rules"]')[0], page = rules.closest('dialog, .pad-page'), box = page.getBoundingClientRect(), pad = parseFloat(getComputedStyle(page).paddingLeft);
  const svg = seen('svg[data-plan]')[0].getBoundingClientRect(), foot = [rules, ...seen('[data-testid="est-drawn-plan-back"], [data-testid="est-drawn-plan-turn"], [data-testid="est-drawn-plan-swap"]')].map((e) => e.getBoundingClientRect());
  const lines = [...rules.querySelectorAll('li')].map((li) => {
    const mark = li.querySelector('svg')?.getBoundingClientRect().left, native = getComputedStyle(li).listStyleType !== 'none' && getComputedStyle(li).display === 'list-item';
    return { text: li.textContent, left: native ? li.getBoundingClientRect().left - 20 : Math.min(mark ?? Infinity, li.getBoundingClientRect().left) };
  });
  return { edge: box.left + pad, lines, shown: Math.min(svg.bottom, box.bottom) - Math.max(svg.top, box.top), top: Math.min(...foot.map((r) => r.top)) - box.top, room: Math.min(box.bottom, innerHeight) - Math.max(...foot.map((r) => r.bottom)) };
};

export async function planFitFaults(browser, base, shots) {
  const all = await Promise.all([360, 390, 1440].flatMap((width) => Object.keys(HOMES).map(async (home) => {
    const faults = [], touch = width < 1024, ctx = await browser.newContext({ viewport: { width, height: touch ? 844 : 900 }, deviceScaleFactor: shots ? 2 : 1, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
    await ctx.addInitScript((d) => localStorage.setItem('draft:plan:v1', d), JSON.stringify({ ...SEED, s: { ...SEED.s, ...HOMES[home] } }));
    const page = await ctx.newPage(), fail = (s) => faults.push(`/estimate/ ${width} px, the ${home}'s plan: ${s}`), id = (k) => page.locator(`[data-testid="${k}"]:visible`).first();
    const settle = () => page.waitForTimeout(250);
    const snap = async (name) => { if (shots) await page.screenshot({ path: join(shots, `plan-${home}-${width}-${name}.png`) }); };
    const points = async (where) => { const r = await page.evaluate(touching); if (!r.read) fail(`${where}: no name was read`); for (const n of new Set(r.near)) fail(`${where}: a point touches ${n}`); };
    const list = async (where, swapped) => {
      const r = await page.evaluate(stands);
      for (const l of r.lines) if (l.left < r.edge - 0.5) fail(`${where}: "${l.text}" starts ${(r.edge - l.left).toFixed(0)} px left of the notes' margin`);
      if (!swapped) return;
      if (!r.lines.length) fail(`${where}: the swap broke no rule, so nothing was checked`);
      if (r.room < 4 || r.top < 0) fail(`${where}: the rules and buttons are cut (${r.room.toFixed(0)} px under them, ${r.top.toFixed(0)} over)`);
      if (r.shown < 150) fail(`${where}: only ${r.shown.toFixed(0)} px of the drawing shows`);
    };
    await page.goto(`${base}/estimate/`, { waitUntil: 'networkidle' });
    await id('resume-go').click();
    if (touch) await id('officer-bar').click();
    await id('pad-tab-glance').click();
    await id('est-drawn-plan-rules').waitFor(); await settle();
    const floors = page.locator('[data-testid^="est-drawn-plan-floor-"]:visible'), n = Math.max(1, await floors.count());
    for (let f = n - 1; f >= 0; f--) { if (n > 1) { await floors.nth(f).click(); await settle(); } await points(`floor ${f}`); await list(`floor ${f}`); }
    if (home === 'house' && n < 2) fail('the floors have no buttons');
    await snap('rest');
    const [a, b] = SWAP[home], room = (k) => page.locator(`svg[data-plan]:visible [data-id="${k}"]`).first();
    await room(a).focus(); await id('est-drawn-plan-swap').click(); await room(b).focus(); await page.keyboard.press('Enter'); await settle();
    await list('after a swap', true); await snap('swap');
    await id('est-drawn-plan-full').click(); await settle();
    await list('after a swap, full screen', true); await snap('full');
    await ctx.close();
    return faults;
  })));
  return all.flat();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { mkdirSync } = await import('node:fs'), { launch } = await import('./browser.mjs'), { serveDist } = await import('./serve-dist.mjs');
  const shots = process.argv[2];
  if (shots) mkdirSync(shots, { recursive: true });
  const { server, BASE } = await serveDist(), browser = await launch(), found = await planFitFaults(browser, BASE, shots);
  await browser.close(); server.close();
  console.log(`plan: ${found.length} faults`); for (const x of found) console.log(`  - ${x}`);
  process.exitCode = found.length ? 1 : 0;
}
