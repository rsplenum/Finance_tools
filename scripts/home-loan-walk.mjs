/**
 * The home loan calculator's walk (HLP1, 18-12-2026): the guardrails Rahul set for /home-loan/, checked on the built site
 * at 360, 390 and 1440 px, light and dark. Fails on a word under a rail that wraps (scrollHeight over 1.4 lines), the
 * date of birth's hint spilling out of its cell, text under 10.5 px in the deck or the tables, or the page wider than
 * the screen; reports where the thumbs sit on a 390 by 844 phone's first screen; then drags, taps and types once.
 * Screenshots go to the folder given (default: the system's temp folder). Run after `npm run build`:
 * `node scripts/home-loan-walk.mjs [folder]`.
 */
import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serveDist } from './serve-dist.mjs';

const out = process.argv[2] ?? join(tmpdir(), 'home-loan-walk');
mkdirSync(out, { recursive: true });
const { BASE: url, server } = await serveDist();
const close = () => server.close();
const browser = await launch();
const fails = [];
const fail = (s) => { fails.push(s); console.log(`FAIL ${s}`); };

for (const width of [360, 390, 1440]) for (const scheme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width, height: width < 900 ? 844 : 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
  await page.goto(`${url}/home-loan/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hs-cap');
  const at = `${width} ${scheme}`;
  const r = await page.evaluate(() => {
    const lh = (el) => { const cs = getComputedStyle(el); return cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight); };
    const caps = [...document.querySelectorAll('.hs-cap')].map((el) => {
      const col = el.parentElement.getBoundingClientRect(), b = el.getBoundingClientRect();
      return { t: el.textContent, wrap: el.scrollHeight > lh(el) * 1.4, spill: b.left < col.left - 0.5 || b.right > col.right + 0.5, size: parseFloat(getComputedStyle(el).fontSize) };
    });
    const hint = document.querySelector('[data-testid="home-dob-hint"]'), th = hint.closest('th'), input = document.getElementById('hs-dob');
    const hb = hint.getBoundingClientRect();
    const dob = { wrap: hint.scrollHeight > lh(hint) * 1.4, spill: hb.right > th.getBoundingClientRect().right + 0.5 || hb.right > input.getBoundingClientRect().left, rowH: Math.round(th.closest('tr').getBoundingClientRect().height) };
    const rowH = Math.round(document.querySelector('.hs-table tr:nth-child(2)').getBoundingClientRect().height);
    const small = [...document.querySelectorAll('.hs-table th, .hs-table td, .hs-table small, .hs-cap, [data-testid^="quick-"] th, [data-testid^="quick-"] td, [data-testid^="quick-"] span')]
      .filter((el) => el.textContent.trim()).map((el) => parseFloat(getComputedStyle(el).fontSize)).reduce((m, v) => Math.min(m, v), 99);
    const thumbs = [...document.querySelectorAll('.hs-thumb')].map((el) => Math.round(el.getBoundingClientRect().bottom));
    const capsBottom = Math.round(Math.max(...[...document.querySelectorAll('.hs-cap')].map((el) => el.getBoundingClientRect().bottom)));
    const deck = document.querySelector('.hs').getBoundingClientRect();
    const out = [...document.querySelectorAll('.hs *')].filter((el) => !el.closest('.hs-pill, .hs-chips') && el.getClientRects().length && el.getBoundingClientRect().right > deck.right + 1).map((el) => el.className || el.tagName).slice(0, 3);
    const cut = [...document.querySelectorAll('.hs-top span, .hs-top b, .hs-three span, .hs-three b, .hs-limit, #hs-dob, .hs-in, [data-reviewer]')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent || el.placeholder || el.value);
    // A placeholder is not in scrollWidth: measure it against the box's inside.
    const box = document.querySelector('#hs-dob'); const bs = getComputedStyle(box); const pen = document.createElement('canvas').getContext('2d');
    pen.font = `${bs.fontWeight} ${bs.fontSize} ${bs.fontFamily}`;
    if (pen.measureText(box.placeholder).width > box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight)) cut.push(box.placeholder);
    return { caps, dob, rowH, small, thumbs, capsBottom, cut, out, wide: document.documentElement.scrollWidth - innerWidth, h: innerHeight };
  });
  for (const c of r.caps) {
    if (c.wrap) fail(`${at}: "${c.t}" wraps under its rail`);
    if (c.spill) fail(`${at}: "${c.t}" runs past its column`);
    if (c.size < 10.5) fail(`${at}: "${c.t}" is ${c.size}px`);
  }
  if (r.dob.wrap || r.dob.spill) fail(`${at}: the date of birth's hint ${r.dob.wrap ? 'wraps' : 'runs into the box'}`);
  if (r.small < 10.5) fail(`${at}: text at ${r.small}px in the deck or the tables`);
  for (const o of r.out) fail(`${at}: "${o}" runs past the deck's right edge`);
  for (const c of r.cut) fail(`${at}: "${c}" is cut off`);
  if (r.wide > 0) fail(`${at}: the page is ${r.wide}px wider than the screen`);
  console.log(`${at}: thumbs end at ${r.thumbs.join(', ')} of ${r.h}; words under the rails end at ${r.capsBottom}; date row ${r.dob.rowH}px, a row ${r.rowH}px; smallest text ${r.small}px`);
  await page.screenshot({ path: join(out, `home-loan-${width}-${scheme}.png`) });
  await page.close();
}

// Moves at 390: the example's pill clears on a slide and on a row's tap; the drag shows a pill and lights its row; a
// typed figure is taken; a short cash turns the needed down payment rose, not tenure's amber.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(`${url}/home-loan/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hs-cap');
  const lit = () => page.locator('.hs-chip.is-on').count();
  if ((await lit()) !== 1) fail('the first example is not lit on opening');
  const thumb = page.locator('[data-testid="home-slider-foirPct"] .hs-thumb');
  const b = await thumb.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y - 40, { steps: 6 });
  const pill = await page.locator('.hs-pill').textContent().catch(() => '');
  const row = await page.locator('.hs-table tr.is-on').count();
  await page.screenshot({ path: join(out, 'home-loan-390-drag.png') });
  await page.mouse.up();
  if (!/^FOIR · \d+%$/.test(pill ?? '')) fail(`the drag's pill says "${pill}"`);
  if (row !== 1) fail('the dragged slider\'s row is not lit');
  if ((await lit()) !== 0) fail('the example stays lit after a slide');
  await page.locator('.hs-chip').first().click();
  if ((await lit()) !== 1) fail('the example does not light again when chosen');
  await page.locator('[data-testid="quick-loan"] a[data-hs-fact]').first().click();
  if ((await lit()) !== 0) fail('the example stays lit after a table row is tapped');
  const box = page.locator('[data-testid="home-type-monthly"]');
  await box.click(); await box.fill('75000'); await box.press('Enter');
  if ((await box.inputValue()) !== '₹75,000') fail(`typed salary reads "${await box.inputValue()}"`);
  const years = page.locator('[data-testid="home-type-years"]');
  await years.click(); await years.fill('300'); await years.press('Enter');
  const slip = await page.locator('[data-testid="home-sliders-note"]').textContent();
  if (!/runs from 1 year to 30 years/.test(slip ?? '')) fail(`300 years says "${slip}"`);
  const cash = page.locator('[data-testid="home-type-down"]');
  await cash.click(); await cash.fill('5 lakh'); await cash.press('Enter');
  const value = page.locator('[data-testid="home-type-value"]');
  await value.click(); await value.fill('1 cr'); await value.press('Enter');
  const colours = await page.evaluate(() => {
    const b = document.querySelector('.hs-warn b'), s = getComputedStyle(document.querySelector('.ans-sl')).getPropertyValue('--s2');
    const probe = document.createElement('i'); probe.style.color = s; document.body.append(probe);
    const amber = getComputedStyle(probe).color; probe.remove();
    return b ? { warn: getComputedStyle(b).color, amber, note: document.querySelector('[data-testid="home-sliders-note"]').textContent } : undefined;
  });
  if (!colours) fail('no shortfall shown with ₹5 lakh of cash on a ₹1 crore home');
  else {
    if (colours.warn === colours.amber) fail('the shortfall is still tenure\'s amber');
    if (!/^.*Put down ₹[\d,]+ more \(₹[\d,]+ total\)/.test(colours.note)) fail(`the shortfall line says "${colours.note}"`);
    console.log(`shortfall: ${colours.note} (${colours.warn})`);
  }
  await page.screenshot({ path: join(out, 'home-loan-390-short.png') });
  await page.close();
}

await browser.close();
close();
console.log(fails.length ? `${fails.length} failed` : 'home loan walk: all held');
process.exit(fails.length ? 1 : 0);
