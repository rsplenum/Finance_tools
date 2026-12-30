/**
 * Typing on the home loan calculator (HLE1, 29-12-2026), checked on the built page at 360, 390 and 1440 px: a figure of
 * up to nine digits shows whole in its box with room at each end; no row changes height when its box is opened; a sum
 * such as 12000+8500+10196 in rows E and A shows whole, says its total and is taken as one figure, its parts kept; no
 * label wraps or is covered; and the line to the eligibility check carries all seven figures (A to G) into it.
 * `npm run smoke` runs it (CI). By itself, after `npm run build`: `node scripts/home-entry.mjs [folder for the pictures]`.
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The box as drawn: what its words need against what it has inside its padding (worked from the type, as browsers differ on
 * whether an input's clientWidth counts the padding), and the heights of every row. */
const look = (id) => {
  const el = document.getElementById(id), cs = getComputedStyle(el), pen = document.createElement('canvas').getContext('2d');
  pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const wide = [...el.value].reduce((w, c) => w + pen.measureText(/\d/.test(c) ? '0' : c).width, 0);
  const words = document.createRange(); words.selectNodeContents(el.labels[0]);
  const unit = el.labels[0].querySelector('.hs-unit');
  if (unit && getComputedStyle(unit).opacity === '0') words.setEndBefore(unit);
  const label = words.getBoundingClientRect(), box = el.getBoundingClientRect(), tip = el.parentElement.querySelector('.hs-tip'), t = tip?.getBoundingClientRect();
  return { value: el.value, scroll: el.scrollWidth, client: el.clientWidth, spare: el.offsetWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - wide, covers: box.left < label.right,
    out: box.right > el.closest('table').getBoundingClientRect().right,
    tip: tip?.textContent, tipOut: !!t && (t.left < 0 || t.right > innerWidth || t.height > 30),
    rows: [...document.querySelectorAll('.hs-table tr')].map((r) => r.getBoundingClientRect().height.toFixed(2)).join(),
    wraps: [...document.querySelectorAll('.hs-table label')].filter((l) => l.getBoundingClientRect().height > 24).map((l) => l.textContent) };
};

export async function homeEntryFaults(browser, base, shots) {
  const all = await Promise.all([360, 390, 1440].map(async (width) => {
    const faults = [], ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: shots ? 2 : 1, reducedMotion: 'reduce' }), page = await ctx.newPage();
    const fail = (s) => faults.push(`/home-loan/ ${width} px: ${s}`);
    const snap = (name) => (shots ? page.screenshot({ path: join(shots, `home-loan-${width}-${name}.png`) }) : undefined);
    const box = (k) => page.locator(`#hs-v-${k}`), read = (k) => page.evaluate(look, `hs-v-${k}`);
    await page.goto(`${base}/home-loan/`, { waitUntil: 'load' });
    await page.waitForSelector('.hs-cap');
    await page.evaluate(() => document.fonts.ready);
    const rest = (await read('value')).rows;
    /** Types `keys` over what row `k` holds and reads the box before it is left. */
    const type = async (k, keys, name) => {
      await box(k).click();
      await page.waitForFunction((id) => { const e = document.getElementById(id); return document.activeElement === e && e.selectionEnd - e.selectionStart === e.value.length; }, `hs-v-${k}`);
      const opened = await read(k);
      await page.keyboard.type(keys);
      // Under reduced motion the site's rule leaves a change of width a hundredth of a millisecond: drawn a frame later.
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
      const r = await read(k);
      if (name) await snap(name);
      if (r.value !== keys) fail(`"${keys}" in ${k} reads "${r.value}"`);
      if (r.scroll > r.client) fail(`"${keys}" in ${k} is cut: ${r.scroll} px in ${r.client}`);
      if (r.spare < 4) fail(`"${keys}" in ${k} has ${r.spare.toFixed(1)} px to spare`);
      if (r.covers) fail(`the open box of ${k} covers its label`);
      if (r.out) fail(`the open box of ${k} runs past the table`);
      if (opened.rows !== rest || r.rows !== rest) fail(`a row changes height when ${k} is opened: ${rest} to ${r.rows}`);
      if (r.wraps.length) fail(`wrapped: ${r.wraps.join(', ')}`);
      if (r.tipOut) fail(`the line "${r.tip}" wraps or runs off the screen`);
      return { opened, r };
    };
    const enter = async (k, want) => {
      await page.keyboard.press('Enter');
      await page.waitForFunction(([id, v]) => document.getElementById(id)?.value === v, [`hs-v-${k}`, want], { timeout: 3000 }).catch(async () => fail(`${k} is left at "${(await read(k)).value}", not ${want}`));
      const r = await read(k);
      if (r.scroll > r.client) fail(`${want} at rest in ${k} is cut: ${r.scroll} px in ${r.client}`);
      if (r.spare < 4) fail(`${want} at rest in ${k} has ${r.spare.toFixed(1)} px to spare`);
      if (r.covers) fail(`the box of ${k} at rest covers its label`);
    };
    await type('value', '100000000'); await enter('value', '₹5,00,00,000');
    await type('value', '20000000', 'value'); await enter('value', '₹2,00,00,000');
    await type('down', '10000000', 'cash'); await enter('down', '₹1,00,00,000');
    const emi = await type('otherEmi', '12000+8500+10196', 'emis-total');
    if (emi.opened.tip !== 'Type 12000+8500 to add multiple EMIs') fail(`row E's line reads "${emi.opened.tip}"`);
    if (emi.r.tip !== 'Total ₹30,696 per month') fail(`the EMIs' total reads "${emi.r.tip}"`);
    await enter('otherEmi', '₹30,696');
    const pay = await type('monthly', '130000+75000');
    if (!pay.opened.tip || pay.opened.tipOut) fail(`row A's line reads "${pay.opened.tip}", or is cut`);
    await enter('monthly', '₹2,05,000');
    // A tap on the total brings its parts back; Escape leaves it; a part that is no figure changes nothing and is named.
    await box('otherEmi').click();
    if ((await read('otherEmi')).value !== '12000+8500+10196') fail(`the EMIs come back as "${(await read('otherEmi')).value}"`);
    await page.keyboard.press('Escape');
    await type('otherEmi', '12000+abc'); await enter('otherEmi', '₹30,696');
    if (!/type a figure/.test(await page.locator('[data-testid="home-sliders-note"]').textContent())) fail('a sum that is no figure is not named');
    if (shots) { await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.hs-cap'); await snap('page'); await box('otherEmi').click(); await page.waitForSelector('.hs-tip'); await snap('emis-hint'); await page.keyboard.press('Escape'); await box('monthly').click(); await page.waitForSelector('.hs-tip'); await snap('salary-hint'); await page.keyboard.press('Escape'); }
    // The line to the eligibility check: the seven figures in its address, and in the boxes that open.
    const go = page.locator('[data-testid="home-sliders-full"]'), q = new URL(await go.getAttribute('href'), base).searchParams;
    const want = { salary: '205000', years: '30', rate: '8.45', foir: '60', emis: '30696', home: '20000000', down: '10000000' };
    for (const [k, v] of Object.entries(want)) if (q.get(k) !== v) fail(`the eligibility link carries ${k}=${q.get(k)}, not ${v}`);
    if (shots) { await go.scrollIntoViewIfNeeded(); await page.locator('[data-testid="home-sliders-next"]').screenshot({ path: join(shots, `home-loan-${width}-bridge.png`) }); }
    await go.click();
    await page.waitForURL('**/eligibility/**');
    const seen = () => page.evaluate(() => `${document.body.innerText} ${[...document.querySelectorAll('input')].map((i) => i.value).join(' ')}`);
    await page.waitForFunction(() => `${document.body.innerText} ${[...document.querySelectorAll('input')].map((i) => i.value).join(' ')}`.includes('2,05,000'), undefined, { timeout: 5000 }).catch(() => {});
    const text = await seen();
    for (const v of ['2,05,000', '30,696', '2,00,00,000', '1,00,00,000', '8.45']) if (!text.includes(v)) fail(`${v} is not on the eligibility page`);
    if (shots) await page.screenshot({ path: join(shots, `eligibility-${width}.png`), fullPage: true });
    await ctx.close();
    return faults;
  }));
  return all.flat();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { mkdirSync } = await import('node:fs'), { launch } = await import('./browser.mjs'), { serveDist } = await import('./serve-dist.mjs');
  const shots = process.argv[2];
  if (shots) mkdirSync(shots, { recursive: true });
  const { server, BASE } = await serveDist(), browser = await launch(), found = await homeEntryFaults(browser, BASE, shots);
  await browser.close(); server.close();
  console.log(`home-entry: ${found.length} faults`);
  for (const x of found) console.log(`  - ${x}`);
  process.exitCode = found.length ? 1 : 0;
}
