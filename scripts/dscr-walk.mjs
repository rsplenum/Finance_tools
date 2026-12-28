/**
 * The DSCR desk walked in a browser on the built site, at 390 and 1440 px, light and dark (row DESK-DSCR, ledger UX-99), on
 * the page's own examples: Meher Print House misses both benchmarks, Sharma Brothers carries a loan already and passes.
 *   1. The officer's checks and their count follow a trial, the notes saying they show the entered figures; Back restores them.
 *   2. At a glance shows the trial's own figures while one is on: its lowest DSCR is the cockpit's.
 *   3. Every lever kept as entered: the plans say to unlock one, and never stand on "Working it out".
 *   4. Each plan marked as meeting the benchmarks meets them on the cockpit, and Use writes it into the answers in one step.
 *   5. Review opens the very check, marked; the Keep as entered pills wrap inside the screen, at larger text too.
 *   6. Nothing typed: Continue names the empty boxes; Enter moves on and puts the cursor in the next step's first box.
 *   7. The four pages of the notepad open with no error and nothing past the screen's edge.
 * Usage: `npm run build && node scripts/dscr-walk.mjs` (under a minute). `SHOTS=<folder>` keeps the pictures.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const { BASE, server } = await serveDist(), browser = await launch(), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const failed = []; let count = 0;
const WAYS = [[1440, 900, false], [1440, 900, true], [390, 844, false], [390, 844, true]];

async function walk([w, h, dark]) {
  const phone = w < 600, theme = dark ? 'dark' : 'light', at = `${w} ${theme}`;
  const ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw)})`}`); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  const page = async (query) => { const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`)); await p.goto(`${BASE}/dscr/${query}`); return p; };
  const open = async (id) => { const p = await page(`?example=${id}`); await p.getByTestId('dscr-stances').waitFor(); await p.waitForTimeout(500); return p; };
  const words = (p, sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  const pad = async (p, tab) => { if (phone && !(await p.locator('#pad-tab-notes').isVisible())) await p.getByTestId('officer-bar').first().click(); await p.locator(`#pad-tab-${tab}`).click(); await p.waitForTimeout(250); };
  const shut = async (p) => { if (phone && await p.locator('#pad-tab-notes').isVisible()) { await p.getByTestId('officer-close').first().click(); await p.waitForTimeout(250); } };
  const stance = async (p, id) => { await p.getByTestId(`dscr-stance-${id}`).click(); await p.waitForTimeout(600); };
  const shot = async (p, name, tall = h, sel) => { if (!SHOTS) return; await p.setViewportSize({ width: w, height: tall }); if (sel) await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); scrollTo(0, e.getBoundingClientRect().top + scrollY - 110); }, sel); await p.waitForTimeout(200); await p.screenshot({ path: join(SHOTS, `${name}-${w}-${theme}.png`) }); await p.setViewportSize({ width: w, height: h }); };
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const pills = async (p, state) => { const got = await p.evaluate(() => { const row = (document.querySelectorAll('.cock-locks').forEach((d) => { d.open = true; }), document.querySelector('.cock-keep')), r = row.getBoundingClientRect(), all = [...row.querySelectorAll('.cock-chip')];
    return { n: all.length, cut: all.filter((b) => { const x = b.getBoundingClientRect(); return x.right > Math.min(r.right, innerWidth) + 1 || x.left < r.left - 1 || b.scrollWidth > b.clientWidth + 1; }).map((b) => b.innerText) }; });
    ok(got.n === 7 && !got.cut.length && (await over(p)) <= 0, `${state}: a Keep as entered pill is cut`, got); };
  const asked = async (p) => { await pad(p, 'notes'); return { count: (await words(p, '[data-testid="pad-count"]'))[0], ids: await p.locator('[data-testid^="pad-ask-"]').evaluateAll((l) => l.map((e) => e.dataset.testid.slice(8))) }; };
  const low = async (p) => (await words(p, '[data-testid="dscr-check-lowest"]'))[0]?.match(/\d+\.\d+/)?.[0];
  const glanceLow = async (p) => { await pad(p, 'glance'); return (await words(p, '.pad-page'))[0]?.match(/Minimum DSCR (\d+\.\d+)/)?.[1]; };

  // The failing case, as entered.
  const p = await open('press'), before = await asked(p), was = await low(p);
  ok(before.ids.length > 0, 'the failing case raises no check', before); ok(!(await p.getByTestId('pad-preview').count()), '"Previewing changes" before any change');
  await shot(p, 'fail-notes'); ok((await glanceLow(p)) === was, 'At a glance and the cockpit differ as entered', [was]); await shot(p, 'fail-glance', phone ? 1500 : 1150); await shut(p);
  await pills(p, 'as entered'); await shot(p, 'fail-cockpit', phone ? 1700 : 1500, '[data-testid="dscr-cockpit"]');

  // Each plan, tried.
  for (const id of ['conservative', 'aggressive', 'balanced']) {
    await stance(p, id); await pills(p, id); const said = (await words(p, '[data-testid="dscr-stance-says"]'))[0], now = Number(await low(p));
    ok(now >= 1.25, `${id} does not meet the lowest year's benchmark`, [said, now]);
  }
  const tried = await asked(p); ok(JSON.stringify(tried) !== JSON.stringify(before), 'the checks do not follow the trial', [before, tried]);
  ok((await words(p, '[data-testid="pad-preview"]'))[0] === 'Showing your entered figures · checks reflect the trial', 'Case notes does not say whose figures it shows'); await shot(p, 'trial-notes');
  const g = await glanceLow(p); await shot(p, 'trial-glance', phone ? 1500 : 1150); await shut(p); ok(g === (await low(p)), 'At a glance does not show the trial', [g, await low(p)]);
  await shot(p, 'trial-cockpit', phone ? 2100 : 1700, '[data-testid="dscr-stances"]');

  // Reset, then Use: one step, with nothing left to confirm.
  await p.getByTestId('dscr-plan-back').click(); await p.waitForTimeout(400); ok(JSON.stringify(await asked(p)) === JSON.stringify(before), 'Back does not restore the case'); await shut(p);
  await stance(p, 'balanced'); const took = await low(p); await p.getByTestId('dscr-plan-use').click(); await p.waitForTimeout(700); ok((await low(p)) === took, 'Use does not write the plan', [took, await low(p)]);
  ok(!(await p.locator('[data-testid="dscr-plan-use"], [data-testid="dscr-plan-back"]').count()) && !(await p.locator('[data-testid="dscr-undo"]').count()), 'Use asks a second time');

  // Every lever kept.
  for (const b of await p.locator('.cock-chip').all()) await b.click(); await p.waitForTimeout(300);
  const locked = (await words(p, '[data-testid="dscr-stances"]')).join(' ') + (await words(p, '[data-testid="dscr-stance-says"]')).join(' ');
  ok(/Unlock a lever to search/.test(locked) && !/Working it out/.test(locked), 'every lever kept: the plans do not say to unlock one', locked); await pills(p, 'all kept'); await shot(p, 'locked', phone ? 1100 : 900, '[data-testid="dscr-stances"]');
  await p.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await pills(p, 'all kept, text at 130%'); await p.close();

  // The case with a loan already, which passes.
  const f = await open('firm'); await shot(f, 'pass-cockpit', phone ? 2300 : 1900, '[data-testid="dscr-versions"]');
  ok(/Proposed loan against all borrowings/.test((await pad(f, 'glance'), (await words(f, '.pad-page'))[0])), 'At a glance does not set the loan against all borrowings'); await shot(f, 'pass-glance', phone ? 1500 : 1150);
  for (const tab of ['assumed', 'report', 'notes']) { await pad(f, tab); ok((await words(f, '.pad-page'))[0]?.length > 40 && (await over(f)) <= 0, `${tab}: empty, or past the screen's edge`); await shot(f, `pass-${tab}`); }
  await shut(f); await f.getByTestId(phone ? 'officer-bar' : 'dscr-plan-review').first().click(); await f.waitForTimeout(500); ok(await f.locator('[data-testid^="pad-ask-"]').first().isVisible(), 'Review does not open the check'); await shot(f, 'pass-review'); await f.close();

  // Nothing typed yet.
  const e = await page(''), next = () => e.getByTestId('dscr-next').first(); await next().waitFor(); await e.waitForTimeout(400); await shot(e, 'empty');
  await next().click(); await e.waitForTimeout(300); await shot(e, 'empty-named'); ok(await e.getByText(/still empty:/).first().isVisible(), 'Continue over an empty step names nothing'); ok(await e.getByText('Carry on anyway').isVisible(), 'an empty step cannot be passed');
  // Enter answers a step and puts the cursor in the next one's first box; the key held down does not run on.
  await e.getByText('Proprietor', { exact: true }).first().click(); await e.waitForTimeout(200); await next().click(); await e.waitForTimeout(500); const here = () => e.evaluate(() => [document.querySelector('[aria-current="step"]')?.innerText.trim(), document.activeElement?.tagName, document.activeElement?.id]);
  const one = await here(); await e.keyboard.press('Enter'); await e.waitForTimeout(500); const two = await here(); ok(['INPUT', 'SELECT', 'H2'].includes(two[1]) && two[0] !== one[0], 'Enter does not move to the next step', [one, two]);
  // The step's one choice is still open: the first Enter names it, the second carries on, as Continue does.
  await e.keyboard.press('Enter'); await e.waitForTimeout(400); ok(await e.getByText('Choose the years used to work out the loan.').isVisible(), 'Enter on a step of cards alone does not name the open choice');
  await e.keyboard.press('Enter'); await e.waitForTimeout(500); const three = await here(); ok(three[0] !== two[0] && three[1] === 'INPUT', 'Enter on a step of cards alone does not move on to the next box', [two, three]); await shot(e, 'step'); await ctx.close();
}

const t0 = Date.now(); await Promise.all(WAYS.map((x) => walk(x).catch((e) => failed.push(`${x[0]} ${x[2] ? 'dark' : 'light'}: stopped: ${String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 300)}`))));
await browser.close(); server.close();
console.log(failed.length ? `dscr-walk: ${failed.length} of ${count} failed\n  ${failed.join('\n  ')}` : `dscr-walk: ${count} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
