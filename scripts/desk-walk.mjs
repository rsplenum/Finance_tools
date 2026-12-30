/**
 * The shared desk walked on the built site on the project report, the CMA data, the DSCR and loan eligibility at once, at 390 and 1440 px, light
 * and dark (Rahul's phone walk of 27-12-2026, ledger UX-99):
 *   1. A pinned version removed leaves no "Deleted … Undo" anywhere; a trial is applied in one step.
 *   2. Every plan card carries its figures; a tap shows the trial line and its two buttons in the same screen as the cards; the
 *      sliders follow, then the verdict and the ratios, then the cushions, then the repayment methods, with no table between.
 *   3. No two cells of any table in the Report touch; no chip on its bar is cut.
 *   4. The DSCR's own: why it falls short, the drawings asked on the spot, no year before the loan, no old disclosures, the
 *      eleven-year loan's average and cushions agreeing, its chart upright with its ratios on top.
 * Usage: `npm run build && node scripts/desk-walk.mjs` (about two minutes). `SHOTS=<folder>` keeps the pictures.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { readReport } from './overlap.mjs';
import { serveDist } from './serve-dist.mjs';

const { BASE, server } = await serveDist(), browser = await launch(), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const failed = []; let count = 0;
const WAYS = [[390, 844, false], [390, 844, true], [1440, 900, false], [1440, 900, true]];
const TOOLS = { rep: '/project-report/?example=cafe', cma: '/cma/?example=k', dscr: '/dscr/?example=press', elig: '/eligibility/?example=gap' };
/** `TOOL=elig` walks one tool alone. */
if (process.env.TOOL) for (const k of Object.keys(TOOLS)) if (k !== process.env.TOOL) delete TOOLS[k];
const KEPT = 'Your answers stay on this device';

async function walk([w, h, dark], pre) {
  const phone = w < 600, theme = dark ? 'dark' : 'light', at = `${pre} ${w} ${theme}`;
  const ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw).slice(0, 400)})`}`); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`));
  const id = (x) => p.locator(`[data-testid="${pre}-${x}"]:visible`).first(), rest = (ms = 300) => p.waitForTimeout(ms);
  const settle = async () => { await rest(250); await p.waitForFunction(() => ![...document.querySelectorAll('.cock-stances, .ed-postures')].some((e) => /Working it out/.test(e.innerText) || e.getAttribute('aria-busy')), null, { timeout: 45000 }).catch(() => {}); await rest(200); };
  const box = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
  const shot = async (name, sel, tall = h, off = 70) => { if (!SHOTS) return; await p.setViewportSize({ width: w, height: tall }); if (sel) await p.locator(`${sel}:visible`).first().evaluate((e, o) => scrollTo(0, e.getBoundingClientRect().top + scrollY - o), off); await rest(250); await p.screenshot({ path: join(SHOTS, `${pre}-${name}-${w}-${theme}.png`) }); await p.setViewportSize({ width: w, height: h }); };
  const pad = async (tab) => { if (phone && !(await p.locator('#pad-tab-notes').isVisible())) await p.getByTestId('officer-bar').first().click(); await p.locator(`#pad-tab-${tab}`).click(); await rest(350); };
  const shut = async () => { if (phone && await p.locator('#pad-tab-notes').isVisible()) { await p.getByTestId('officer-close').first().click(); await rest(250); } };
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await p.goto(BASE + TOOLS[pre]); await p.locator('astro-island:not([ssr])').first().waitFor();
  for (let k = 0; k < 25 && !(await id('stances').isVisible()); k++) { await id('next').click({ timeout: 800 }).catch(() => {}); await rest(200); }
  await id('stances').waitFor(); await settle();

  // As entered.
  ok(!(await p.locator('body').innerText()).includes(KEPT), 'the privacy line stands on the last step');
  await shot('entered', '.cock-desk', phone ? 2600 : 1900);
  const cards = await p.locator(`[data-testid^="${pre}-stance-"]:visible button, button[data-testid^="${pre}-stance-"]:visible`).evaluateAll((l) => l.map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  // The eligibility shows a card only where its loan differs, and a line says why one is left out (UX-113).
  ok((cards.length === 3 || (pre === 'elig' && cards.length > 0 && await id('stances-note').isVisible())) && cards.every((c) => /\d|Same as|As entered|as entered/.test(c)), 'a plan card carries no figure', cards);
  if (SHOTS && w === 390 && !dark) console.log(`${pre} cards: ${cards.join(' | ')}`);

  // A plan tapped: its line and its buttons where the eye already is.
  for (const s of pre === 'elig' ? ['conservative', 'aggressive'] : ['balanced', 'aggressive']) {
    await id('stances').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 130)); await rest(100);
    await id(`stance-${s}`).click(); await settle();
    // A plan that is the figures as entered has nothing to preview: a line says so.
    // The eligibility's board (UX-113): the strip with the new loan, the sliders, the checklist, then the change with its two buttons.
    if (pre === 'elig') {
      const strip = await box(id('deck-result')), say = (await id('trial').innerText()).replace(/\s+/g, ' '), rows = await p.evaluate(() => ['stances', 'deck-result', 'closures', 'checks'].map((q) => { const e = [...document.querySelectorAll(`[data-testid="elig-${q}"]`)].find((y) => y.getClientRects().length); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : undefined; }));
      ok(/New eligible loan ₹[\d.]+ (L|Cr) [+−]₹/.test(say), `${s}: the change is not said beside its buttons`, say); ok(strip.top >= 0, `${s}: the strip is above the screen`, strip);
      const use = await box(id('plan-use')), back = await box(id('plan-back')); ok(use.bottom <= h && back.bottom <= h, `${s}: Reset and Use are off the screen`, { use, back });
      const seen = rows.filter((x) => x !== undefined); ok(!phone || seen.every((x, k) => !k || x > seen[k - 1]), `${s}: the order is not cards, strip, loans, buttons, checks`, rows);
      ok((await p.locator(`[data-testid="${pre}-plan-use"]:visible`).count()) === 1, `${s}: more than one way to use the changes`); if (SHOTS && w === 390 && !dark) console.log(`${pre} ${s}: ${say}`); continue;
    }
    if (!(await id('trial-says').isVisible())) { ok(await id('stance-says').isVisible(), `${s}: no line under the cards after a tap`, cards); continue; }
    const t = await box(id('trial')), use = await box(id('plan-use')), back = await box(id('plan-back')), says = await id('trial-says').innerText();
    ok(/Previewing/.test(says) && /→/.test(says), `${s}: the trial line does not say what moved`, says);
    ok(t.top >= 0 && use.bottom <= h && back.bottom <= h, `${s}: the trial line or its buttons are off the first screen`, { t, use });
    ok((await p.locator(`[data-testid="${pre}-plan-use"]:visible`).count()) === 1, `${s}: more than one way to use the changes`);
    ok((await p.locator('[data-testid="rep-answer-bar"]:visible').count()) === 0, `${s}: the foot judges the entered figures while a change is tried`);
    const order = await p.evaluate((x) => { const top = (q) => { const e = [...document.querySelectorAll(q)].find((y) => y.getClientRects().length); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : undefined; };
      return { stances: top(`[data-testid="${x}-stances"]`), trial: top(`[data-testid="${x}-trial"]`), sliders: top('.cock-desk [role="slider"], .cock-desk input[type="range"]'), checks: top(`[data-testid="${x}-checks"]`), cushion: top(`[data-testid="${x}-cushion"]`), ways: top(`[data-testid="${x}-repayment"]`), table: top('.cock-desk table') }; }, pre);
    const line = [order.stances, order.trial, order.sliders, order.checks, order.cushion, order.ways].filter((x) => x !== undefined);
    ok(phone ? line.every((x, i) => !i || x > line[i - 1]) : order.trial > order.stances && order.sliders > order.trial, `${s}: the order is not cards, line, sliders, verdict, cushions, methods`, order);
    ok(order.table === undefined || order.table > (order.checks ?? 0), `${s}: a table stands before the verdict`, order);
    if (SHOTS && w === 390 && !dark) console.log(`${pre} ${s}: ${says.replace(/\s+/g, ' ')}`);
  }
  await shot('trial', `[data-testid="${pre}-stances"]`, phone ? 3000 : 1900, 90); ok((await wide()) <= 0, 'the page runs past the screen');

  // The eligibility's maximum closes loans; the own money the purchase still needs is the reader's to add (UX-113).
  if (pre === 'elig') { await id('slider-own').focus(); await p.keyboard.press('End'); await rest(300); }

  // One tap takes the plan.
  if (await id('plan-use').count()) { await id('plan-use').click(); await settle(); ok(!(await p.locator(`[data-testid="${pre}-plan-use"], [data-testid="${pre}-plan-back"]`).count()) && !(await p.locator('.cock-desk, .ed').first().innerText()).match(/Keep these/), 'using the changes asks a second time'); }

  // Pinned, then removed: nothing is left behind (eligibility keeps no versions).
  if (pre !== 'elig') {
  await id('pin-add').click(); await rest(400);
  const gone = p.locator(`[data-testid="${pre}-versions"]:visible button[aria-label^="Delete"], [data-testid="${pre}-versions"]:visible button[aria-label^="Remove"]`);
  const pins = await gone.count(); ok(pins > 0, 'a pinned version has no way to be removed');
  if (pins) { await gone.last().click(); await rest(500); ok((await gone.count()) === pins - 1, 'the version is still there'); }
  const left = await p.evaluate(() => document.documentElement.textContent.match(/Deleted [^.]{1,40}\.\s*Undo|Deleted (Version|Aggressive|Balanced|Conservative)[^.]{0,20}/)?.[0]); ok(!left, 'a deleted version leaves its line', left);
  }

  await shut();

  // The DSCR's own, on the eleven-year loan now in the answers.
  if (pre === 'dscr') {
    const avg = await id('check-average').innerText(); ok(/1\.5\d/.test(avg), 'the average is not the tested one', avg);
    await shot('eleven', `[data-testid="${pre}-checks"]`, phone ? 1500 : 1200, 90);
    const cushion = (await id('cushion').innerText()).replace(/\s+/g, ' '); if (SHOTS && w === 390 && !dark) console.log(`dscr eleven: ${avg.replace(/\s+/g, ' ')} | ${cushion}`);
    await pad('glance'); await shot('eleven-glance', undefined, phone ? 1500 : 1150);
    const glance = await p.locator('#pad-page').innerText(), g = await p.locator('#pad-page svg').evaluateAll((l) => l.map((s) => [...s.querySelectorAll('text')].map((t) => t.textContent)).flat());
    ok(g.filter((x) => /^\d\d-\d\d$/.test(x)).length >= 11 && !g.some((x) => /^20\d\d-\d\d$/.test(x)), 'the chart does not name its eleven years short', g.slice(0, 40));
    ok(g.filter((x) => /^\d+\.\d\d$/.test(x)).length >= 11, 'the chart leaves out a year’s DSCR', g.slice(0, 40)); void glance;
  }
  await pad('report'); const near = await p.locator('#pad-page .sh-cover > *').evaluateAll((l) => { const on = l.filter((e) => e.offsetHeight).map((e) => [e.className, e.getBoundingClientRect()]).slice(2); return on.flatMap(([n, r], i) => i && r.top - on[i - 1][1].bottom < 3 ? [`${on[i - 1][0]} on ${n}`] : []); });
  ok(!near.length, 'two blocks of the cover touch', near);
  await shot('report', undefined, phone ? 1000 : 1000); const r = await readReport(p);
  ok(r.tables > 3 && !r.out.length, `${r.out.length} faults over ${r.tables} tables on ${r.pages} pages`, r.out);
  if (SHOTS && phone && !dark) console.log(`${pre} report: ${r.tables} tables on ${r.pages} pages`);
  if (SHOTS) for (const [k, chip] of [['particulars', 'Particulars'], ['years', { dscr: '2', cma: 'Statements', rep: 'A' }[pre]]]) {
    const b = p.locator('.pad-front button, .pad-marks button').filter({ hasText: new RegExp(`^${chip}$`) }).first(); if (!(await b.count())) continue;
    await b.evaluate((e) => e.click()); await rest(200); await shot(`report-${k}`, undefined, phone ? 1500 : 1150);
  }
  await shut();

  if (pre === 'dscr') {
    // The failing case again, whole.
    const q = await ctx.newPage(); await q.addInitScript(() => localStorage.clear()); await q.goto(BASE + TOOLS.dscr); await q.getByTestId('dscr-stances').first().waitFor(); await rest(700);
    const why = q.locator('[data-testid="dscr-diagnosis"]:visible').first(); ok(await why.isVisible() && /EMI|repay|drawing|cash/i.test(await why.innerText()), 'the failing state does not say why');
    if (SHOTS && w === 390 && !dark) console.log(`dscr why: ${await why.innerText()}`);
    const desk = await q.locator('.cock-desk').first().innerText(); ok(!/Year by year|Other checks a bank makes|The working, line by line/.test(desk) && !(await q.locator('#why, #working').count()), 'an old disclosure still stands');
    const call = q.locator('[data-testid="dscr-no-drawings"]:visible').first(); ok(await call.isVisible(), 'no word on drawings of nil');
    if (await call.isVisible()) { const c = await box(call), s = await box(q.locator('[data-testid="dscr-stances"]:visible').first()); ok(c.bottom <= s.top + 1, 'the drawings are asked below the plans', [c, s]);
      await call.locator('input').first().fill('25,000'); await call.getByRole('button', { name: 'Deduct drawings' }).click(); await q.waitForTimeout(700); ok(!(await call.isVisible()), 'the drawings typed do not answer the callout'); }
    if (phone) await q.getByTestId('officer-bar').first().click(); await q.locator('#pad-tab-glance').click(); await q.waitForTimeout(350);
    const years = await q.locator('#pad-page svg text').evaluateAll((l) => l.map((t) => t.textContent)); ok(!years.some((x) => /25-26/.test(x)), 'a year before the loan stands in the chart'); await q.close();
  }
  await ctx.close();
}

const t0 = Date.now();
for (const ways of [WAYS.slice(0, 2), WAYS.slice(2)]) await Promise.all(ways.flatMap((x) => Object.keys(TOOLS).map((pre) => walk(x, pre).catch((e) => failed.push(`${pre} ${x[0]} ${x[2] ? 'dark' : 'light'}: stopped: ${String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 300)}`)))));
await browser.close(); server.close();
console.log(failed.length ? `desk-walk: ${failed.length} of ${count} failed\n  ${failed.join('\n  ')}` : `desk-walk: ${count} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
