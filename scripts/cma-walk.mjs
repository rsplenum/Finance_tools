/**
 * The CMA desk walked in a browser on the built site, at 390 and 1440 px, light and dark (Rahul's review of 27-12-2026, ledger
 * UX-98): a plan tapped or a slider moved is a trial the whole desk reads. The case is the page's own example with a machine of
 * ₹50 lakh more bought on the bank limit (over-asking), and with ₹80 lakh more (nothing within the promoters' means clears it).
 *   1. The promoters' loans are subordinated first, and the existing ₹70 lakh is kept.
 *   2. The officer's checks, their count and At a glance follow the trial, under "Previewing changes"; Back restores them.
 *   3. Changes lists the borrower's own levers, the derived lines folded; the saved line is away on Your CMA.
 *   4. Every benchmark says ≤ or ≥, the same level in At a glance and on the cockpit.
 *   5. The Keep as entered pills wrap inside the screen in every state, at larger text too.
 * Usage: `npm run build && node scripts/cma-walk.mjs` (under a minute). `SHOTS=<folder>` keeps the pictures.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { EXAMPLE } from '../site/src/cma/example.ts';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const { BASE, server } = await serveDist(), browser = await launch(), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const failed = []; let count = 0;
const WAYS = [[1440, 900, false], [1440, 900, true], [390, 844, false], [390, 844, true]];
const YEARS = ['a1', 'a2', 'a3', 'est', 'proj'], OVER = { netBlock: 140, bankWc: 125 }, PAST = { netBlock: 170, bankWc: 155 };
const typed = (n) => { const s = String(Math.round(n * 1e5)); return s.length <= 3 ? s : `${s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',')},${s.slice(-3)}`; };

/** Pictures side by side on one sheet. */
async function sheet(ctx, name, shots) {
  const p = await ctx.newPage(), gap = 12, w = shots.reduce((t, s) => t + s.w + gap, gap), h = Math.max(...shots.map((s) => s.h)) + gap * 2;
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<body style="margin:0;background:#9aa0ab;display:flex;gap:${gap}px;padding:${gap}px;align-items:flex-start">${shots.map((s) => `<img width="${s.w}" src="data:image/png;base64,${s.png.toString('base64')}">`).join('')}`);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete)); await p.screenshot({ path: join(SHOTS, `${name}.png`) }); await p.close();
}

async function walk([w, h, dark]) {
  const phone = w < 600, theme = dark ? 'dark' : 'light', at = `${w} ${theme}`;
  const ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw)})`}`); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  const open = async (over) => {
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`));
    const ready = () => p.locator('astro-island:not([ssr]) [data-testid="cma-bar-limit"]').first().waitFor();
    await p.goto(`${BASE}/cma/`); await ready();
    if (!(await p.evaluate(() => localStorage.getItem('draft:cma:v1')))) {
      await p.locator('#fld-cma-way-type').click(); await p.getByTestId('cma-next').first().click();
      await p.locator('[id^="fld-cma-a"]').first().fill('1,00,000'); await p.keyboard.press('Tab');
      await p.waitForFunction(() => localStorage.getItem('draft:cma:v1'));
    }
    const figs = Object.fromEntries(YEARS.map((y, i) => [y, Object.fromEntries(Object.entries(EXAMPLE.rows).map(([k, v]) => [k, typed(y === 'proj' && k in over ? over[k] : v[i])]))]));
    await p.evaluate((f) => { const k = 'draft:cma:v1', d = JSON.parse(localStorage.getItem(k)); d.s = { ...d.s, existingLimit: '70,00,000', doc: { ...d.s.doc, name: 'Sahyadri Furniture' }, figures: Object.fromEntries(Object.keys(f).map((y) => [y, { ...d.s.figures[y], ...f[y] }])) }; localStorage.setItem(k, JSON.stringify(d)); }, figs);
    await p.reload(); await ready(); await p.getByRole('button', { name: /Carry on/ }).first().click(); await p.getByTestId('cma-bar-check').first().click();
    await p.getByTestId('cma-stances').waitFor(); await p.waitForTimeout(400); return p;
  };
  const words = (p, sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  const pad = async (p, page) => { if (phone && !(await p.locator('#pad-tab-notes').isVisible())) await p.getByTestId('officer-bar').first().click(); await p.locator(`#pad-tab-${page}`).click(); await p.waitForTimeout(250); };
  const shut = async (p) => { if (phone && await p.locator('#pad-tab-notes').isVisible()) { await p.getByTestId('officer-close').first().click(); await p.waitForTimeout(250); } };
  const stance = async (p, id) => { await p.getByTestId(`cma-stance-${id}`).click(); await p.waitForTimeout(500); };
  const png = async (p, tall = h) => { await p.setViewportSize({ width: w, height: tall }); await p.waitForTimeout(150); const s = { w, h: tall, png: await p.screenshot() }; await p.setViewportSize({ width: w, height: h }); return s; };
  const top = (p, sel, off = 90) => p.evaluate(([q, o]) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); scrollTo(0, e.getBoundingClientRect().top + scrollY - o); }, [sel, off]);
  /** Bug 5: every pill whole, inside its row and the screen, on as many lines as it takes. */
  const pills = async (p, state) => { const got = await p.evaluate(() => { const row = (document.querySelectorAll('.cock-locks').forEach((d) => { d.open = true; }), document.querySelector('.cock-keep')), r = row.getBoundingClientRect(), all = [...row.querySelectorAll('.cock-chip')];
    const cut = all.filter((b) => { const x = b.getBoundingClientRect(); return x.right > Math.min(r.right, innerWidth) + 1 || x.left < r.left - 1 || b.scrollWidth > b.clientWidth + 1; }).map((b) => b.innerText);
    return { n: all.length, cut, over: Math.max(row.scrollWidth - row.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth) }; });
    ok(got.n === 6 && !got.cut.length && got.over <= 0, `${state}: a Keep as entered pill is cut`, got); };
  /** The officer's queries with their count, as the notepad says them. */
  const asked = async (p) => { await pad(p, 'notes'); return { count: (await words(p, '[data-testid="pad-count"]'))[0], ids: await p.locator('[data-testid^="pad-ask-"]').evaluateAll((l) => l.map((e) => e.dataset.testid.slice(8))) }; };
  const levels = async (p) => { await pad(p, 'glance'); const t = (await words(p, '.pad-page'))[0]; ok(!/\bor (less|more)\b/.test(t), 'At a glance still says "or less" or "or more"');
    const of = (name) => t.match(new RegExp(`${name} [\\d.]+ (?:\\S+ )?([≤≥] [\\d.]+)`))?.[1]; const glance = { tol: of('TOL/TNW'), cover: of('Interest coverage'), cr: of('Current ratio') };
    await shut(p); const on = (id) => p.locator(`#fld-bm-${id}`).evaluate((b) => `${b.closest('.cock-step').querySelector('label [aria-hidden]').textContent} ${b.value}`);
    return { glance, cockpit: { tol: await on('tolTnw'), cover: await on('interestCover'), cr: await on('currentRatio') } }; };
  /** The notepad turned to the limit's line, where its query stands or stood. */
  const atLimit = (p) => p.evaluate(() => { const page = document.querySelector('.pad-page'), row = [...page.querySelectorAll('.pad-what')].filter((e) => e.textContent.startsWith('Cash credit limit')).pop(); if (row) page.scrollTop += row.getBoundingClientRect().top - page.getBoundingClientRect().top - 260; });

  // The over-asking case, as entered.
  const p = await open(OVER), before = await asked(p);
  ok(['mpbf', 'fund'].every((x) => before.ids.includes(x)), 'the over-asked limit and the diversion are not asked about', before);
  ok(!(await p.getByTestId('pad-preview').count()), '"Previewing changes" before any change');
  const shots = []; if (SHOTS) { await atLimit(p); shots.push(await png(p, 900)); } await shut(p);
  ok(!(await words(p, 'body'))[0].includes('saved on this device'), 'the saved line stands on Your CMA');
  await pills(p, 'as entered');

  // Balanced, tried.
  await stance(p, 'balanced'); await pills(p, 'Balanced');
  const said = (await words(p, '[data-testid="cma-stance-says"]'))[0], moves = (await words(p, '[data-testid="cma-plan-steps"] dt')), limit = (await words(p, '[data-testid="cma-plan-steps"] dd'))[0];
  ok(/subordinates the promoters’ loans of ₹15 lakh first and keeps the existing limit of ₹70 lakh/.test(said), 'Balanced does not subordinate first and keep the limit', said);
  ok(moves[0] === 'CC limit' && moves.includes('Promoters’ loans subordinated') && !moves.some((m) => /^(Tax|Reserves|Interest)/.test(m)), 'Changes does not list the borrower’s levers alone', moves); ok(/₹70 lakh$/.test(limit), 'the limit under Changes', limit);
  ok(await p.getByTestId('cma-effects').evaluate((e) => !e.open), 'Effect on statements is not folded');
  const now = await asked(p), n = (c) => Number(c.count.match(/(\d+) officer/)?.[1] ?? c.count.match(/· (\d+)/)?.[1] ?? 0);
  ok(!now.ids.includes('mpbf') && !now.ids.includes('fund'), 'a warning the trial clears still stands', now); ok(n(now) < n(before), 'the count does not follow the trial', [before.count, now.count]);
  ok((await words(p, '[data-testid="pad-preview"]'))[0] === 'Showing your entered figures · checks reflect the trial', 'Case notes does not say whose figures it shows'); ok(/^Use these changes to preview/.test((await words(p, '[data-testid="pad-gate"]'))[0] ?? ''), 'the gate still asks for the benchmarks a passing trial meets'); if (SHOTS) { await atLimit(p); shots.push(await png(p, 900)); }
  const lv = await levels(p); ok(JSON.stringify(lv.glance) === JSON.stringify(lv.cockpit) && Object.values(lv.glance).every(Boolean), 'At a glance and the cockpit show different benchmarks', lv);
  if (SHOTS) {
    await pad(p, 'glance');
    if (phone) { const glance = await png(p, 1400); await shut(p); await top(p, '[data-testid="cma-stances"]', 120); const plan = await png(p, 1400); await top(p, '[data-testid="cma-plan-steps"]', 300); await sheet(ctx, `trial-${w}-${theme}`, [plan, await png(p, 1400), glance]); await sheet(ctx, `queries-${w}-${theme}`, shots); }
    else { await top(p, '[data-testid="cma-stances"]', 120); const full = await png(p, 1700); await sheet(ctx, `trial-${w}-${theme}`, [full]); await sheet(ctx, `queries-${w}-${theme}`, shots); }
  }

  // Back to the figures as entered: the queries return and the tag goes.
  await shut(p); await p.getByTestId('cma-plan-back').click(); await p.waitForTimeout(400); const again = await asked(p);
  ok(JSON.stringify(again) === JSON.stringify(before) && !(await p.getByTestId('pad-preview').count()), 'Back does not restore the case', again); await p.close();

  // The case nothing clears: every plan keeps ₹70 lakh, and the pills hold in every state, at larger text too.
  const e = await open(PAST); await pills(e, 'stressed'); if (SHOTS && phone) { await top(e, '[data-testid="cma-stances"]', 330); shots.push(await png(e, 1100)); }
  for (const id of ['conservative', 'balanced', 'aggressive']) { await stance(e, id); await pills(e, `stressed, ${id}`); const s = (await words(e, '[data-testid="cma-stance-says"]'))[0]; ok(/still misses a benchmark/.test(s) && /keeps the existing limit of ₹70 lakh/.test(s), `stressed, ${id}: what it says`, s); }
  if (SHOTS && phone) { await top(e, '[data-testid="cma-stances"]', 120); shots.push(await png(e, 1100)); }
  for (const b of await e.locator('.cock-chip').all()) await b.click();
  await pills(e, 'stressed, all kept'); if (SHOTS && phone) { await top(e, '[data-testid="cma-stances"]', 120); await sheet(ctx, `stressed-pills-${w}-${theme}`, [shots[2], shots[3], await png(e, 1100)]); }
  await e.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await pills(e, 'stressed, all kept, text at 130%'); await ctx.close();
}

const t0 = Date.now(); await Promise.all(WAYS.map((x) => walk(x).catch((e) => failed.push(`${x[0]} ${x[2] ? 'dark' : 'light'}: stopped: ${String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 300)}`))));
await browser.close(); server.close();
console.log(failed.length ? `cma-walk: ${failed.length} of ${count} failed\n  ${failed.join('\n  ')}` : `cma-walk: ${count} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
