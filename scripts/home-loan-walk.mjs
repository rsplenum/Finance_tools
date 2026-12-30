/**
 * The home loan calculator's walk (HLP1, 18-12-2026): the guardrails Rahul set for /home-loan/, checked on the built site
 * at 360, 390 and 1440 px, light and dark. Fails on a word under a rail that wraps (scrollHeight over 1.4 lines), the
 * date of birth's hint spilling out of its cell, text under 10.5 px in the deck or the tables, or the page wider than
 * the screen; reports where the thumbs sit on a 390 by 844 phone's first screen; then drags, taps and types once.
 * HLP2 adds: the group heads over the rails and the three bars under the loan on one line at 11 px or more, one bar
 * lit; the deck's top on a 390 phone; while a thumb is held at the top of its rail, the other rails at 0.28, the held
 * one not moved, the readout said and the pill clear of it; the readout gone 1.5 s after release; each "No loan" says
 * why; the tables' pinned column unclipped when scrolled; and the reviewer's Person only on About.
 * HLP3 (the spacing pass) adds: the date of birth and "for exit age" on one line, its row as tall as row A; and on a
 * 390 phone the cockpit, from "Loan amount" to the bottom of the line under the rails, in a 3-line shortfall case
 * (₹9,30,000 more on 23 years), at 715 px or less.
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
    const dobl = hint.closest('label');
    const dob = { wrap: hint.scrollHeight > lh(hint) * 1.4 || dobl.getBoundingClientRect().height > lh(dobl) * 1.4, spill: hb.right > th.getBoundingClientRect().right + 0.5 || hb.right > input.getBoundingClientRect().left, rowH: Math.round(th.closest('tr').getBoundingClientRect().height) };
    const rowH = Math.round(document.querySelector('.hs-table tr:nth-child(2)').getBoundingClientRect().height);
    dob.rowGap = Math.abs(dob.rowH - rowH);
    const small = [...document.querySelectorAll('.hs-table th, .hs-table td, .hs-table small, .hs-cap, [data-testid^="quick-"] th, [data-testid^="quick-"] td, [data-testid^="quick-"] span')]
      .filter((el) => el.textContent.trim()).map((el) => parseFloat(getComputedStyle(el).fontSize)).reduce((m, v) => Math.min(m, v), 99);
    const thumbs = [...document.querySelectorAll('.hs-thumb')].map((el) => Math.round(el.getBoundingClientRect().bottom));
    const capsBottom = Math.round(Math.max(...[...document.querySelectorAll('.hs-cap')].map((el) => el.getBoundingClientRect().bottom)));
    const deck = document.querySelector('.hs').getBoundingClientRect();
    const out = [...document.querySelectorAll('.hs *')].filter((el) => !el.closest('.hs-pill, .hs-chips') && el.getClientRects().length && el.getBoundingClientRect().right > deck.right + 1).map((el) => el.className || el.tagName).slice(0, 3);
    const cut = [...document.querySelectorAll('.hs-top span, .hs-top b, .hs-three span, .hs-three b, .hs-hd, .hs-wall > *, #hs-dob, .hs-in, [data-reviewer]')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent || el.placeholder || el.value);
    // A placeholder is not in scrollWidth: measure it against the box's inside.
    const box = document.querySelector('#hs-dob'); const bs = getComputedStyle(box); const pen = document.createElement('canvas').getContext('2d');
    pen.font = `${bs.fontWeight} ${bs.fontSize} ${bs.fontFamily}`;
    if (pen.measureText(box.placeholder).width > box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight)) cut.push(box.placeholder);
    const one = (el) => ({ t: el.textContent, wrap: el.scrollHeight > lh(el) * 1.4, size: parseFloat(getComputedStyle(el).fontSize) });
    const heads = ['bank', 'deal'].map((k) => one(document.querySelector(`[data-testid="home-head-${k}"]`)));
    const walls = [...document.querySelectorAll('.hs-wall')].map((w) => ({ t: w.textContent, bind: w.classList.contains('is-bind'), sizes: [...w.children].map((c) => parseFloat(getComputedStyle(c).fontSize)), wrap: [...w.children].some((c) => c.scrollHeight > lh(c) * 1.4 || c.getBoundingClientRect().height > 20) }));
    // The second head starts on the hairline before rail F.
    const deal = document.querySelector('[data-testid="home-head-deal"]').getBoundingClientRect().left, f = document.querySelectorAll('.hs-sliders > .ans-col')[5].getBoundingClientRect();
    const seam = Math.abs(deal - f.left);
    const top = Math.round(document.querySelector('.hs-sliders').getBoundingClientRect().top);
    return { caps, dob, rowH, small, thumbs, capsBottom, cut, out, heads, walls, seam, top, line: !!document.querySelector('[data-reviewer-line]'), wide: document.documentElement.scrollWidth - innerWidth, h: innerHeight };
  });
  for (const c of r.caps) {
    if (c.wrap) fail(`${at}: "${c.t}" wraps under its rail`);
    if (c.spill) fail(`${at}: "${c.t}" runs past its column`);
    if (c.size < 10.95) fail(`${at}: "${c.t}" is ${c.size}px`);
  }
  for (const h of r.heads) { if (h.wrap) fail(`${at}: "${h.t}" wraps`); if (h.size < 10.95) fail(`${at}: "${h.t}" is ${h.size}px`); }
  if (r.walls.length !== 3) fail(`${at}: ${r.walls.length} bars under the loan, not 3`);
  if (r.walls.filter((w) => w.bind).length > 1) fail(`${at}: more than one bar lit`);
  for (const w of r.walls) { if (w.wrap) fail(`${at}: the bar "${w.t}" wraps`); if (Math.min(...w.sizes) < 10.95) fail(`${at}: the bar "${w.t}" under 11px`); }
  if (r.seam > 2) fail(`${at}: "F–G · Deal" starts ${r.seam.toFixed(1)}px off rail F`);
  if (r.line) fail(`${at}: the credential line is still under the reviewer`);
  if (r.dob.wrap || r.dob.spill) fail(`${at}: the date of birth's hint ${r.dob.wrap ? 'wraps' : 'runs into the box'}`);
  if (r.dob.rowGap > 2) fail(`${at}: the date row is ${r.dob.rowH}px against ${r.rowH}px for row A`);
  if (r.small < 10.5) fail(`${at}: text at ${r.small}px in the deck or the tables`);
  for (const o of r.out) fail(`${at}: "${o}" runs past the deck's right edge`);
  for (const c of r.cut) fail(`${at}: "${c}" is cut off`);
  if (r.wide > 0) fail(`${at}: the page is ${r.wide}px wider than the screen`);
  console.log(`${at}: rails' top ${r.top}; bars ${r.walls.map((w) => (w.bind ? '*' : '') + w.t).join(' | ')}; thumbs end at ${r.thumbs.join(', ')} of ${r.h}; words under the rails end at ${r.capsBottom}; date row ${r.dob.rowH}px, a row ${r.rowH}px; smallest text ${r.small}px`);
  await page.screenshot({ path: join(out, `home-loan-${width}-${scheme}.png`) });
  await page.close();
}

// HLP3: the cockpit's height on a 390 phone, and the whole deck on one frame, in a shortfall whose line runs to 3 lines.
for (const width of [360, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(`${url}/home-loan/?salary=50000&years=23&rate=8.45&foir=60&emis=0&home=5556000&down=980000`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hs-cap');
  const c = await page.evaluate(() => {
    const top = document.querySelector('.hs-top span').getBoundingClientRect().top, note = document.querySelector('[data-testid="home-sliders-note"]');
    return { h: Math.round(note.getBoundingClientRect().bottom - top), note: note.textContent };
  });
  if (!/₹9,30,000 more/.test(c.note)) fail(`${width} cockpit: the shortfall case says "${c.note}"`);
  if (width === 390 && c.h > 715) fail(`390 cockpit: ${c.h}px from "Loan amount" to the line under the rails, over 715`);
  console.log(`${width} cockpit: ${c.h}px from "Loan amount" to the line under the rails`);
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
    if (!/^.*Pay ₹[\d,]+ more as down payment \(₹[\d,]+ total\)/.test(colours.note)) fail(`the shortfall line says "${colours.note}"`);
    console.log(`shortfall: ${colours.note} (${colours.warn})`);
  }
  await page.screenshot({ path: join(out, 'home-loan-390-short.png') });
  await page.close();
}

// HLP2 at 360 and 390: Pay held at the top of its rail dims the rest, stays put, says what holds the loan, and its
// pill keeps off the readout; release brings the rails back and the readout goes 1.5 s later; tenure slid down says
// what it took off the loan and the interest.
for (const width of [360, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
  await page.goto(`${url}/home-loan/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hs-cap');
  const col = page.locator('[data-testid="home-slider-monthly"]');
  const rail = await col.locator('.hs-thumb').evaluate((t) => t.parentElement.getBoundingClientRect().toJSON());
  const before = await col.boundingBox();
  const b = await col.locator('.hs-thumb').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, rail.top - 30, { steps: 8 });
  await page.waitForTimeout(250);
  const held = await page.evaluate(() => {
    const cols = [...document.querySelectorAll('.hs-sliders > .ans-col')];
    const op = cols.map((c) => parseFloat(getComputedStyle(c).opacity));
    const pill = document.querySelector('.hs-pill')?.getBoundingClientRect(), heads = document.querySelector('.hs-heads').getBoundingClientRect();
    const say = document.querySelector('[data-testid="home-say"]');
    const hit = pill && !(pill.bottom <= heads.top || pill.top >= heads.bottom || pill.right <= heads.left || pill.left >= heads.right);
    return { op, say: say.textContent, sayOn: parseFloat(getComputedStyle(say).opacity), sayWrap: say.scrollHeight > parseFloat(getComputedStyle(say).lineHeight) * 1.4, hit };
  });
  const during = await col.boundingBox();
  await page.screenshot({ path: join(out, `home-loan-${width}-held-top.png`) });
  await page.mouse.up();
  const at = `${width} held`;
  if (held.op.filter((o) => Math.abs(o - 0.28) < 0.02).length !== 6 || held.op[0] !== 1) fail(`${at}: opacities ${held.op.join(', ')}`);
  if (!/^Pay won’t raise loan · .+ limits it$/.test(held.say) || held.sayOn < 0.9) fail(`${at}: the readout says "${held.say}" at ${held.sayOn}`);
  if (held.sayWrap) fail(`${at}: the readout wraps`);
  if (held.hit) fail(`${at}: the pill covers the readout`);
  if (Math.abs(during.x - before.x) > 0.5 || Math.abs(during.width - before.width) > 0.5) fail(`${at}: the held rail moved sideways`);
  await page.waitForTimeout(400);
  const back = await page.evaluate(() => [...document.querySelectorAll('.hs-sliders > .ans-col')].every((c) => getComputedStyle(c).opacity === '1'));
  const stays = await page.locator('.hs-heads.is-say').count();
  if (!back) fail(`${at}: the rails stay dim after release`);
  if (stays !== 1) fail(`${at}: the readout went before 1.5 s`);
  await page.waitForTimeout(1600);
  if (await page.locator('.hs-heads.is-say').count()) fail(`${at}: the readout is still up 2 s after release`);
  console.log(`${at}: "${held.say}"`);
  {
    const t = page.locator('[data-testid="home-slider-years"] .hs-thumb'), tb = await t.boundingBox();
    await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down();
    await page.mouse.move(tb.x + tb.width / 2, tb.y + 60, { steps: 6 });
    const said = await page.locator('[data-testid="home-say"]').textContent();
    await page.screenshot({ path: join(out, `home-loan-${width}-held-tenure.png`) });
    await page.mouse.up();
    // Pay was left at its top, so the cap holds the loan: a shorter tenure lifts the EMI and cuts the interest.
    if (!/^Tenure \d+ yrs · (−₹[\d.]+ ?(L|Cr|k)? loan|\+₹[\d.]+ ?(L|Cr|k)? EMI), −₹[\d.]+ ?(L|Cr|k)? interest$/.test(said ?? '')) fail(`${width}: tenure slid down says "${said}"`);
    console.log(`${width} tenure: "${said}"`);
    await page.waitForTimeout(1800);
  }

  // Each "No loan" says why.
  const type = async (k, v) => { const box = page.locator(`[data-testid="home-type-${k}"]`); await box.click(); await box.fill(v); await box.press('Enter'); };
  const note = () => page.locator('[data-testid="home-sliders-note"]').textContent();
  await type('monthly', '50000'); await type('down', '0'); await type('otherEmi', '1 lakh');
  const emis = await note();
  if (!/Existing EMIs use up your FOIR limit/.test(emis ?? '') || /Cash/.test(emis ?? '')) fail(`${width}: EMIs over the FOIR say "${emis}"`);
  await page.screenshot({ path: join(out, `home-loan-${width}-no-loan-emis.png`) });
  await type('otherEmi', '0'); await type('value', '40 lakh'); await type('down', '40 lakh');
  const cash = await note();
  if (!/Your cash covers the property value/.test(cash ?? '')) fail(`${width}: cash over the value says "${cash}"`);
  console.log(`${width} no loan: "${emis}" / "${cash}"`);

  // The tables scrolled sideways: the pinned column's words start inside the screen, nothing under them.
  await page.reload({ waitUntil: 'networkidle' });
  for (const id of ['quick-loan', 'quick-salary']) {
    const t = page.locator(`[data-testid="${id}"]`);
    await t.scrollIntoViewIfNeeded();
    await t.evaluate((el) => { el.parentElement.scrollLeft = 120; });
    const clip = await t.evaluate((el) => [...el.querySelectorAll('tr > :first-child')].map((c) => {
      const r = document.createRange(); r.selectNodeContents(c); const b = r.getBoundingClientRect();
      return { t: c.textContent.trim(), left: b.left, bg: getComputedStyle(c).backgroundColor, z: getComputedStyle(c).zIndex };
    }));
    for (const c of clip) {
      if (c.left < 8) fail(`${width} ${id}: "${c.t}" starts at ${c.left.toFixed(1)}px`);
      if (/rgba\(0, 0, 0, 0\)|transparent/.test(c.bg)) fail(`${width} ${id}: "${c.t}" has no background`);
    }
    await t.evaluate((el) => el.parentElement.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: join(out, `home-loan-${width}-${id}-scrolled.png`) });
  }
  await page.close();
}

// The reviewer's Person: whole on About, by @id alone on the calculator.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const ld = async () => page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)));
  await page.goto(`${url}/home-loan/`, { waitUntil: 'networkidle' });
  const hl = JSON.stringify(await ld());
  const app = (await ld()).flatMap((d) => d['@graph'] ?? [d]).find((n) => n['@type'] === 'WebApplication');
  const id = 'https://arthaganit.com/about/#rahul-sharma';
  if (app?.author?.['@id'] !== id || app?.reviewedBy?.['@id'] !== id || Object.keys(app.author).length !== 1) fail(`the calculator's WebApplication names ${JSON.stringify(app?.author)}`);
  if (/NIBM|hasCredential|"Person"/.test(hl)) fail('the calculator carries the Person or the credential');
  await page.goto(`${url}/about/`, { waitUntil: 'networkidle' });
  const about = (await ld()).find((d) => d['@type'] === 'ProfilePage');
  const who = about?.mainEntity;
  if (who?.['@id'] !== id || who?.name !== 'Rahul Sharma' || who?.hasCredential?.name !== 'NIBM certified Credit Management Professional' || who?.hasCredential?.recognizedBy?.url !== 'https://www.nibmindia.org/') fail(`About's Person: ${JSON.stringify(who)}`);
  const bio = await page.locator('[data-testid="about-maker"]').textContent();
  for (const w of ['NIBM certified Credit Management Professional', '6+ years of practical experience evaluating retail and business loan proposals against public Indian lending norms', 'Independent tool; not affiliated with any bank or financial institution.']) if (!bio?.includes(w)) fail(`About lacks "${w}"`);
  await page.locator('[data-testid="about-maker"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(out, 'about-390-maker.png') });
  await page.close();
}

await browser.close();
close();
console.log(fails.length ? `${fails.length} failed` : 'home loan walk: all held');
process.exit(fails.length ? 1 : 0);
