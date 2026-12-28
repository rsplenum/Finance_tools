/**
 * The loan eligibility desk walked in a browser on the built site, at 390 and 1440 px, light and dark (row DESK-ELIG), on the
 * page's own examples: a home short of funds, two applicants repaid in tiers, a pension, a lease rental, a no-cost EMI, and
 * two cases answered from a kept draft: three applicants repaid in tiers, and a home under construction.
 *   1. The officer's checks follow a trial, the notes saying they show the entered figures; Reset restores them.
 *   2. At a glance reads the trial while one is on: its FOIR is the cockpit's.
 *   3. Each arrangement marked as meeting the benchmarks meets them on the cockpit; Use writes it into the answers in one step.
 *   4. Every lever kept as entered: the arrangements say to unlock one; the pills wrap inside the screen, at larger text too.
 *   5. Review opens the very check. Nothing typed: Continue names the empty boxes; Enter moves on to the next box.
 *   6. A loan repaid in tiers says "First EMI", never one EMI; no page repeats the old shell (a year-by-year table, slider limits).
 *   7. The bar names the largest sum that stops the case and Review opens that very card; At a glance holds every chart of the report's page.
 *   8. While the purchase misses a benchmark: no way to the report, no repayment options, no cover details. After Aggressive is
 *      used: no query on a rate rise the income can take, one block of repayment options, and the cover turns whole (UX-101).
 *   9. The four pages of the notepad open on every example with no error and nothing past the screen's edge.
 * Usage: `npm run build && node scripts/elig-walk.mjs` (under a minute). `SHOTS=<folder>` keeps the pictures.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { coverTurn } from './cover-turn.mjs';

const { BASE, server } = await serveDist(), browser = await launch(), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const failed = []; let count = 0;
const WAYS = [[1440, 900, false], [1440, 900, true], [390, 844, false], [390, 844, true]];
/** Two made-up cases put in as the page keeps a draft: three earners whose incomes stop at different ages, and a flat being built. */
const salary = (dob, amount) => ({ dob, retireAge: 60, itr: { tax: 0, other: 0 }, incomes: [{ kind: 'salary', amount }] }), DAY = new Date().toISOString().slice(0, 10);
const flat = { loan: 'home', today: DAY, anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 };
const KEPT = {
  three: { ...flat, purpose: 'ready', joint: true, applicants: [salary('1991-05-10', 50000), salary('1986-05-10', 50000), salary('1975-05-10', 50000)] },
  stepped: { ...flat, purpose: 'resale', joint: false, anyRunning: true, applicants: [salary('1982-05-10', 90000)], loans: [{ type: 'Vehicle', emi: 18000, ends: `${new Date().getFullYear() + 4}-06`, who: 1, pays: 'all', balance: 600000 }], asset: { value: 6000000, marginPct: 20 }, own: 2800000, charges: 420000 },
  building: { ...flat, purpose: 'under-construction', joint: false, applicants: [salary('1986-05-10', 100000)], build: { months: 24, moratorium: true, interest: 'paid' } },
};

async function walk([w, h, dark]) {
  const phone = w < 600, theme = dark ? 'dark' : 'light', at = `${w} ${theme}`;
  const ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw)})`}`); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  const page = async (query, made = ctx) => { const p = await made.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`)); await p.goto(`${BASE}/eligibility/${query}`); await p.waitForTimeout(600); return p; };
  const settled = async (p) => { await p.getByTestId('elig-stances').waitFor(); await p.waitForFunction(() => !/Working it out/.test(document.querySelector('[data-testid="elig-stances"]')?.textContent ?? '')); await p.waitForTimeout(300); };
  const open = async (id) => { const p = await page(`?example=${id}`); await settled(p); return p; };
  const words = (p, sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  const pad = async (p, tab) => { if (phone && !(await p.locator('#pad-tab-notes').isVisible())) await p.getByTestId('officer-bar').first().click(); await p.locator(`#pad-tab-${tab}`).click(); await p.waitForTimeout(250); };
  const shut = async (p) => { if (phone && await p.locator('#pad-tab-notes').isVisible()) { await p.getByTestId('officer-close').first().click(); await p.waitForTimeout(250); } };
  const stance = async (p, id) => { await p.getByTestId(`elig-stance-${id}`).click(); await p.waitForTimeout(500); };
  const shot = async (p, name, tall = h, sel) => { if (!SHOTS) return; await p.setViewportSize({ width: w, height: tall }); if (sel) await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - 110); }, sel); await p.waitForTimeout(200); await p.screenshot({ path: join(SHOTS, `${name}-${w}-${theme}.png`) }); await p.setViewportSize({ width: w, height: h }); };
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const pills = async (p, state, n) => { const got = await p.evaluate(() => { document.querySelectorAll('.cock-locks').forEach((d) => { d.open = true; }); const row = document.querySelector('.cock-keep'), r = row.getBoundingClientRect(), all = [...row.querySelectorAll('.cock-chip')];
    return { n: all.length, cut: all.filter((b) => { const x = b.getBoundingClientRect(); return x.right > Math.min(r.right, innerWidth) + 1 || x.left < r.left - 1 || b.scrollWidth > b.clientWidth + 1; }).map((b) => b.innerText) }; });
    ok(got.n === n && !got.cut.length && (await over(p)) <= 0, `${state}: a Keep as entered pill is cut`, got); };
  const asked = async (p) => { await pad(p, 'notes'); return { count: (await words(p, '[data-testid="pad-count"]'))[0], ids: await p.locator('[data-testid^="pad-ask-"]').evaluateAll((l) => l.map((e) => e.dataset.testid.slice(8))) }; };
  const foir = async (p) => (await words(p, '[data-testid="elig-check-foir"]'))[0]?.match(/\d+(\.\d+)?%/)?.[0];
  const glanceFoir = async (p) => { await pad(p, 'glance'); return (await words(p, '.pad-page'))[0]?.match(/FOIR (\d+(\.\d+)?%)/)?.[1]; };
  const tabs = async (p, name, all = ['glance', 'assumed', 'report', 'notes']) => { for (const tab of all) {
    // A purchase that misses a benchmark keeps the report shut, and the pad says why.
    if (tab === 'report' && (await p.locator('#pad-tab-report').getAttribute('aria-disabled')) === 'true') { ok(await p.locator('#pad-gate').filter({ visible: true }).count() > 0, `${name}: the report is shut and nothing says why`); continue; }
    await pad(p, tab); const said = (await words(p, tab === 'report' ? '[data-testid="pad"]' : '.pad-page'))[0] ?? ''; ok(said.length > 40 && !/NaN|undefined|Infinity/.test(said) && (await over(p)) <= 0, `${name}, ${tab}: empty, broken, or past the screen's edge`, said.slice(0, 80)); await shot(p, `${name}-${tab}`, tab === 'glance' && phone ? 1500 : h); } await shut(p); };
  const clean = async (p, name) => { const all = await p.evaluate(() => document.body.innerText); ok(!/Shortfall, year by year|Limits on the sliders|NaN|undefined/.test(all), `${name}: the old shell's words, or a broken figure`); };

  // Short of funds, as entered.
  const p = await open('gap'), before = await asked(p), was = await foir(p);
  ok(before.ids.length > 0, 'the short case raises no check', before); ok(!(await p.getByTestId('pad-preview').count()), 'the notes speak of a trial before any change');
  await shot(p, 'gap-notes'); ok(!!was && (await glanceFoir(p)) === was, 'At a glance and the cockpit differ as entered', [was]); await shot(p, 'gap-glance', phone ? 1500 : 1150); await shut(p);
  ok(/short/.test((await words(p, '[data-testid="elig-diagnosis"]'))[0] ?? ''), 'no sentence says what holds the loan down'); await clean(p, 'gap');
  await pills(p, 'as entered', 6); await shot(p, 'gap-cockpit', phone ? 1700 : 1500, '[data-testid="elig-cockpit"]');

  // Short of funds, nothing to repay or hand over yet; every lever an arrangement moves is on its line (UX-101.4).
  const HELD = ['[data-testid="elig-peek"]', '[data-testid="elig-ways"]', '.cock-repay', '[data-testid="elig-needed"]'], shows = async (q) => { const out = []; for (const x of HELD) if (await q.locator(x).filter({ visible: true }).count()) out.push(x); if (await q.getByText('Details for the report’s cover').filter({ visible: true }).count()) out.push('cover details'); return out; };
  ok(!(await shows(p)).length, 'short of funds, the page still offers', await shows(p));
  if (phone) { const s = await p.evaluate(() => { const b = document.querySelector('[data-testid="elig-bar-answer"]'), r = b.getBoundingClientRect(), l = b.closest('ol, ul, nav').getBoundingClientRect(); return { right: r.right, edge: Math.min(l.right, innerWidth) }; }); ok(s.right <= s.edge - 8, 'the Answer step is cut at the edge', s); }

  // The largest sum short leads: the purchase, over what the property alone takes off.
  if (phone) { ok(/unfunded/.test((await words(p, '[data-testid="officer-bar"]'))[0] ?? ''), 'the bar does not name the funding gap', await words(p, '[data-testid="officer-bar"]')); await p.getByTestId('officer-bar').first().click(); await p.waitForTimeout(400); }
  else await pad(p, 'notes');
  ok(await p.getByTestId('pad-ask-gap').first().isVisible(), 'the funding gap has no card', before.ids);
  const charts = (await (async () => { await pad(p, 'glance'); return words(p, '.pad-page'); })())[0] ?? ''; for (const c of ['Loan ceilings compared', 'Surplus available for the EMI', 'Funding of the purchase']) ok(charts.includes(c), `At a glance leaves out: ${c}`); await shut(p);

  // Each arrangement, tried: one that works meets every benchmark on the page.
  let good;
  for (const id of ['conservative', 'aggressive', 'balanced']) {
    const card = (await words(p, `[data-testid="elig-stance-${id}"]`))[0]; if (/Same as/.test(card)) continue;
    await stance(p, id); await pills(p, id, 6); const said = (await words(p, '[data-testid="elig-cockpit"]'))[0];
    if (/Out of reach/.test(card)) continue; good = id;
    ok(!/Misses \d/.test(said), `${id} misses a benchmark`, card);
  }
  ok(good !== undefined, 'no arrangement is within reach');
  await stance(p, good); const tried = await asked(p); ok(JSON.stringify(tried) !== JSON.stringify(before), 'the checks do not follow the trial', [before, tried]);
  ok((await words(p, '[data-testid="pad-preview"]'))[0] === 'Showing your entered figures · checks reflect the trial', 'Case notes does not say whose figures it shows'); await shot(p, 'trial-notes');
  const g = await glanceFoir(p); await shot(p, 'trial-glance', phone ? 1500 : 1150); await shut(p); ok(g === (await foir(p)), 'At a glance does not show the trial', [g, await foir(p)]);
  await shot(p, 'trial-cockpit', phone ? 2100 : 1700, '[data-testid="elig-stances"]');

  // Reset, then Use: one step, with nothing left to confirm.
  await p.getByTestId('elig-plan-back').click(); await p.waitForTimeout(400); ok(JSON.stringify(await asked(p)) === JSON.stringify(before), 'Reset does not restore the case'); await shut(p);
  await stance(p, good); const took = await foir(p); await p.getByTestId('elig-plan-use').click(); await settled(p); ok((await foir(p)) === took, 'Use does not write the arrangement', [took, await foir(p)]);
  ok(!(await p.locator('[data-testid="elig-plan-use"], [data-testid="elig-plan-back"], [data-testid="elig-undo"]').count()), 'Use asks a second time'); await shot(p, 'used', phone ? 2100 : 1700, '[data-testid="elig-cockpit"]');

  // Aggressive, used: 48 lakh stands a 1% rise inside 60%, so the bar raises no query on it; the paper's parts are now on the page.
  const v = await open('gap'); await stance(v, 'aggressive'); const line = (await words(v, '.cock-trial')).join(' '); ok(/Own money ₹12 L → ₹16.2 L/.test(line) && !/\d more/.test(line), 'the trial hides a lever', line);
  await v.getByTestId('elig-plan-use').click(); await settled(v); const now = await asked(v); ok(!now.ids.includes('rateRise'), 'a rate rise the income can take is still a query', now); await shot(v, 'aggressive-notes'); await shut(v);
  if (phone) ok(!/rate rise/i.test((await words(v, '[data-testid="officer-bar"]'))[0] ?? ''), 'the bar still warns of the rate rise');
  await pad(v, 'glance'); ok(/the EMI rises by ₹[\d,]+ to ₹[\d,]+ \(FOIR [\d.]+%, within 60%\)/.test((await words(v, '.pad-page'))[0] ?? ''), 'At a glance does not say what a rate rise does'); await shut(v);
  ok((await v.locator('.cock-repay').count()) === 1 && (await v.getByRole('heading', { name: /^Repayment/ }).filter({ visible: true }).count()) === 1, 'repayment is not one block'); ok((await shows(v)).includes('cover details'), 'the cover’s details do not come back'); await shot(v, 'aggressive-repay', phone ? 1500 : 1300, '.cock-repay'); await v.close();

  // The cover, with motion allowed.
  const alive = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1 }), m = await page('?example=gap', alive); await settled(m); await stance(m, 'aggressive'); await m.getByTestId('elig-plan-use').click(); await settled(m); await pad(m, 'report'); await m.waitForTimeout(500);
  await coverTurn(m, ok, (name) => shot(m, name)); await alive.close();

  // Every lever kept.
  const chips = await p.locator('.cock-chip').count(); await p.evaluate(() => document.querySelectorAll('.cock-locks').forEach((d) => { d.open = true; }));
  for (const b of await p.locator('.cock-chip').all()) await b.click(); await p.waitForTimeout(300);
  const locked = (await words(p, '[data-testid="elig-stances"]')).join(' ') + (await words(p, '[data-testid="elig-stance-says"]')).join(' ');
  ok(/Unlock a lever to search/.test(locked) && !/Working it out/.test(locked), 'every lever kept: the arrangements do not say to unlock one', locked); await shot(p, 'locked', phone ? 1100 : 900, '[data-testid="elig-stances"]');
  await p.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await pills(p, 'all kept, text at 130%', chips); await p.close();

  // The other examples: every page of the notepad, and Review.
  for (const id of ['tiers', 'salaried', 'pension', 'books', 'lease']) {
    const f = await open(id); await clean(f, id); await shot(f, `${id}-answer`, phone ? 2600 : 2200); await tabs(f, id);
    if (id === 'tiers') ok(/First EMI/.test((await words(f, '[data-testid="elig-stances"]'))[0]), 'a loan in tiers is not told by its first EMI');
    if (id === 'books') { const go = f.getByTestId(phone ? 'officer-bar' : 'elig-plan-review').first(); await go.click(); await f.waitForTimeout(500); ok(await f.locator('[data-testid^="pad-ask-"]').first().isVisible(), 'Review does not open the check'); await shot(f, 'review'); }
    await f.close();
  }
  const n = await page('?example=nce'); await n.getByTestId('elig-answer').waitFor(); ok(!(await n.getByTestId('elig-cockpit').count()), 'a no-cost EMI has levers it cannot use'); await shot(n, 'nce-answer', phone ? 1500 : 1100); await clean(n, 'nce'); await tabs(n, 'nce', ['assumed', 'notes']);
  ok(!(await n.locator('#pad-tab-glance, #pad-tab-report').count()) && !(await n.getByText('Details for the report’s cover').count()), 'a no-cost EMI offers a report it does not have'); await n.close();

  // Three earners in tiers, and a home under construction, from the draft the page keeps.
  for (const [id, I] of Object.entries(KEPT)) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
    const k = await page('', c); await k.getByText('Home loan', { exact: true }).first().click(); await k.waitForTimeout(500); await k.evaluate((d) => { const at = Object.keys(localStorage).find((x) => /^draft:eligibility:/.test(x)), kept = JSON.parse(localStorage.getItem(at)); localStorage.setItem(at, JSON.stringify({ ...kept, s: { ...kept.s, draft: JSON.stringify({ I: d, skipped: [] }) } })); }, I);
    await k.reload(); await k.waitForTimeout(600); const on = k.getByRole('button', { name: 'Carry on' }).first(); if (await on.isVisible().catch(() => false)) await on.click();
    await k.waitForTimeout(500); await k.getByTestId('elig-bar-answer').first().click({ force: true }); await settled(k); await clean(k, id); await shot(k, `${id}-answer`, phone ? 2600 : 2200);
    if (id === 'three') { await pad(k, 'glance'); ok(/First EMI/.test((await words(k, '.pad-page'))[0]), 'three earners in tiers: At a glance does not say First EMI'); }
    if (id === 'stepped') { const rows = await words(k, '.cock-way'); ok(rows.length === 3 && /Recommended/.test(rows[1]) && /from m\d+/.test(rows[1]) && rows.filter((x) => /Recommended/.test(x)).length === 1, 'the three ways to repay, one recommended', rows); await shot(k, 'stepped-repay', phone ? 1500 : 1300, '.cock-repay');
      await k.locator('.cock-way').nth(1).click(); await settled(k); ok((await k.getByTestId('elig-tiers').count()) === 1, 'the picked way does not say its phases'); await shot(k, 'stepped-picked', phone ? 1500 : 1300, '.cock-repay'); }
    await tabs(k, id); await c.close();
  }

  // Nothing typed yet, in a browser of its own.
  const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  const e = await page('', c), next = () => e.getByTestId('elig-next').first(); await next().waitFor(); await shot(e, 'empty');
  await next().click(); await e.waitForTimeout(300); await shot(e, 'empty-named'); ok(await e.getByTestId('elig-empty').first().isVisible(), 'Continue over an empty step names nothing');
  const here = () => e.evaluate(() => [document.querySelector('[aria-current="step"]')?.innerText.trim(), document.activeElement?.tagName]);
  await e.getByText('Personal loan', { exact: true }).first().click(); await e.waitForTimeout(300); await next().click(); await e.waitForTimeout(500);
  // The step has three boxes, all free to stay blank: Enter goes box by box, then on to the next step.
  const one = await here(); let two = one; for (let j = 0; j < 5 && two[0] === one[0]; j++) { await e.keyboard.press('Enter'); await e.waitForTimeout(400); two = await here(); }
  ok(two[0] !== one[0] && ['INPUT', 'SELECT', 'H2', 'BUTTON'].includes(two[1]), 'Enter does not move to the next step', [one, two]); await shot(e, 'half'); await pad(e, 'notes'); ok(await e.getByTestId('pad-count').first().isVisible(), 'the notes do not count what is left'); await shot(e, 'half-notes'); await c.close(); await ctx.close();
}

// Two at a time: four browsers of pictures at once outgrow a small machine.
const t0 = Date.now(); for (const pair of [WAYS.slice(0, 2), WAYS.slice(2)]) await Promise.all(pair.map((x) => walk(x).catch((e) => failed.push(`${x[0]} ${x[2] ? 'dark' : 'light'}: stopped: ${String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 300)}`))));
await browser.close(); server.close();
console.log(failed.length ? `elig-walk: ${failed.length} of ${count} failed\n  ${failed.join('\n  ')}` : `elig-walk: ${count} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
