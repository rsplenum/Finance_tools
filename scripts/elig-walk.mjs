/**
 * The loan eligibility desk walked in a browser on the built site, at 390 and 1440 px, light and dark (row DESK-ELIG), on the
 * page's own examples: a home short of funds, two applicants repaid in tiers, a pension, a lease rental, a no-cost EMI, and
 * two cases answered from a kept draft: three applicants repaid in tiers, and a home under construction.
 *   1. The officer's checks follow a trial, the notes saying they show the entered figures; Reset restores them.
 *   2. At a glance reads the trial while one is on: its FOIR is the cockpit's.
 *   3. No two cards carry the same loan and none carries an EMI of nil; a card tapped puts its loan on the strip above the
 *      sliders; Use writes it into the answers in one step.
 *   4. The deck (UX-113): a rail moved shows its figure over the knob and the new loan, EMI and change on the strip, in view with
 *      the knob; a running loan ticked closed adds what its row says; nothing is cut at larger text.
 *   5. Review opens the very check. Nothing typed: Continue names the empty boxes; Enter moves on to the next box.
 *   6. A loan repaid in tiers says "First EMI", never one EMI; no page repeats the old shell (a year-by-year table, slider limits).
 *   7. The bar names the largest sum that stops the case and Review opens that very card; At a glance holds every chart of the report's page.
 *   8. While the purchase misses a benchmark: no way to the report, no repayment options, no cover details. After the maximum
 *      and the own money it needs are used: no query on a rate rise the income can take, one block of repayment options, and the cover turns whole (UX-104).
 *   9. The yearly step in the EMI draws a bar a year and says the first and the final year's EMI; nothing is picked until asked.
 *  10. The four pages of the notepad open on every example with no error and nothing past the screen's edge.
 *  11. The report's page holds the six chapters in a bank's order, each loan by its name, and no table past its sheet: a salaried
 *      case with a bonus and existing loans, and a business case with depreciation and interest added back (ELIG-PAPER6).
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
/** `ONLY=390` or `ONLY=1440-dark` walks a part, so that parts can run at the same time. */
const WAYS = [[1440, 900, false], [1440, 900, true], [390, 844, false], [390, 844, true]].filter(([w, , d]) => `${w}-${d ? 'dark' : 'light'}`.startsWith(process.env.ONLY ?? ''));
/** Two made-up cases put in as the page keeps a draft: three earners whose incomes stop at different ages, and a flat being built. */
const salary = (dob, amount) => ({ dob, retireAge: 60, itr: { tax: 0, other: 0 }, incomes: [{ kind: 'salary', amount }] }), DAY = new Date().toISOString().slice(0, 10);
const flat = { loan: 'home', today: DAY, anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 };
const KEPT = {
  three: { ...flat, purpose: 'ready', joint: true, applicants: [salary('1991-05-10', 50000), salary('1986-05-10', 50000), salary('1975-05-10', 50000)] },
  stepped: { ...flat, purpose: 'resale', joint: false, anyRunning: true, applicants: [salary('1982-05-10', 90000)], loans: [{ type: 'Vehicle', emi: 18000, ends: `${new Date().getFullYear() + 4}-06`, who: 1, pays: 'all', balance: 600000 }], asset: { value: 6000000, marginPct: 20 }, own: 2800000, charges: 420000 },
  owing: { ...flat, purpose: 'resale', joint: false, anyRunning: true, applicants: [salary('1984-05-10', 210000)], loans: [{ type: 'Vehicle', emi: 14000, ends: `${new Date().getFullYear() + 4}-06`, who: 1 }, { type: 'Personal', emi: 9500, ends: `${new Date().getFullYear() + 3}-02`, who: 1 }], asset: { value: 30000000, marginPct: 20 }, own: 15000000 },
  bonus: { ...flat, purpose: 'ready', joint: true, anyRunning: true, asset: { value: 9000000, marginPct: 20 }, own: 2400000, charges: 600000, applicants: [{ dob: '1988-05-10', retireAge: 60, profile: 'salaried', itr: { tax: 180000 }, incomes: [{ kind: 'salary', per: 'year', amount: 1500000 }, { kind: 'bonus', amount: 300000, prior: { amount: 200000 } }] }, salary('1991-05-10', 50000)],
    loans: [{ type: 'Vehicle', emi: 14000, balance: 420000, who: 1 }, { type: 'Personal', emi: 11000, balance: 250000, who: 1 }, { type: 'Consumer', emi: 4000, balance: 60000, who: 1, closed: true }] },
  books: { ...flat, purpose: 'ready', joint: false, anyRunning: true, asset: { value: 8000000, marginPct: 20 }, own: 3000000, charges: 500000, ratePct: 9, applicants: [{ dob: '1982-05-10', profile: 'business', plInterest: 180000, itr: { tax: 150000 }, incomes: [{ kind: 'business', amount: 1400000, depreciation: 240000, exitAge: 65 }] }],
    loans: [{ type: 'Business', emi: 25000, balance: 900000, who: 1 }, { type: 'Vehicle', emi: 12000, balance: 300000, who: 1 }] },
  building: { ...flat, purpose: 'under-construction', joint: false, applicants: [salary('1986-05-10', 100000)], build: { months: 24, moratorium: true, interest: 'paid' } },
};

/** The report's chapters, in a bank's order of appraisal (Rahul, 30-12-2026). */
const SIX = ['1 Applicant & Case Particulars', '2 Loan Eligibility & Calculation Proof', '3 Repayment Options', '4 Sensitivity & Stress Analysis', '5 Loan Repayment Schedule', '6 Documents to Submit for Loan Appraisal'];

async function walk([w, h, dark]) {
  const phone = w < 600, theme = dark ? 'dark' : 'light', at = `${w} ${theme}`;
  const ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw)})`}`); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
  const page = async (query, made = ctx) => { const p = await made.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`)); await p.goto(`${BASE}/eligibility/${query}`); await p.waitForTimeout(600); return p; };
  const settled = async (p) => { await p.getByTestId('elig-stances').waitFor(); await p.waitForFunction(() => !document.querySelector('[data-testid="elig-stances"]')?.getAttribute('aria-busy')); await p.waitForTimeout(300); };
  const open = async (id) => { const p = await page(`?example=${id}`); await settled(p); return p; };
  const words = (p, sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  const pad = async (p, tab) => { if (phone && !(await p.locator('#pad-tab-notes').isVisible())) await p.getByTestId('officer-bar').first().click(); await p.locator(`#pad-tab-${tab}`).click(); await p.waitForTimeout(250); };
  const shut = async (p) => { if (phone && await p.locator('#pad-tab-notes').isVisible()) { await p.getByTestId('officer-close').first().click(); await p.waitForTimeout(250); } };
  const stance = async (p, id) => { await p.getByTestId(`elig-stance-${id}`).click(); await p.waitForTimeout(500); };
  const shot = async (p, name, tall = h, sel) => { if (!SHOTS) return; await p.setViewportSize({ width: w, height: tall }); if (sel) await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - 110); }, sel); await p.waitForTimeout(200); await p.screenshot({ path: join(SHOTS, `${name}-${w}-${theme}.png`) }); await p.setViewportSize({ width: w, height: h }); };
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  /** The cards: no two of one loan, none at nil; the strip's loan, EMI and change; a rail moved by its keys. */
  const cards = (p) => p.locator('[data-testid^="elig-stance-"]:visible').evaluateAll((l) => l.map((e) => ({ id: e.dataset.testid.slice(12), loan: e.querySelector('.ed-sum b').innerText, says: e.innerText.replace(/\s+/g, ' ') })));
  const apart = async (p, name) => { const c = await cards(p); ok(c.length > 0 && new Set(c.map((x) => x.loan)).size === c.length && !c.some((x) => /₹0\b|FOIR 0%/.test(x.says)), `${name}: two cards of one loan, or an EMI of nil`, c); ok(c.length === 3 || (await p.getByTestId('elig-stances-note').count()) === 1, `${name}: a card is left out with no word why`, c); return c; };
  const strip = (p) => p.evaluate(() => Object.fromEntries(['loan', 'emi', 'by'].map((k) => [k, document.querySelector(`[data-testid="elig-deck-${k}"]`)?.innerText])));
  const slide = async (p, id, ...keys) => { const r = p.getByTestId(`elig-slider-${id}`); await r.scrollIntoViewIfNeeded(); await r.focus(); for (const k of keys) await p.keyboard.press(k); await p.waitForTimeout(250); };
  const asked = async (p) => { await pad(p, 'notes'); return { count: (await words(p, '[data-testid="pad-count"]'))[0], ids: await p.locator('[data-testid^="pad-ask-"]').evaluateAll((l) => l.map((e) => e.dataset.testid.slice(8))) }; };
  const foir = async (p) => (await words(p, '[data-testid="elig-check-foir"]'))[0]?.match(/\d+(\.\d+)?%/)?.[0];
  const glanceFoir = async (p) => { await pad(p, 'glance'); return (await words(p, '.pad-page'))[0]?.match(/FOIR (?:\(norm [\d.]+%\) [\d.]+% )?(\d+(\.\d+)?%)/)?.[1]; }; // two loans: the second column is the cockpit's own
  const tabs = async (p, name, all = ['glance', 'assumed', 'report', 'notes']) => { for (const tab of all) {
    // A purchase that misses a benchmark keeps the report shut, and the pad says why.
    if (tab === 'report' && (await p.locator('#pad-tab-report').getAttribute('aria-disabled')) === 'true') { ok(await p.locator('#pad-gate').filter({ visible: true }).count() > 0, `${name}: the report is shut and nothing says why`); continue; }
    await pad(p, tab); const said = (await words(p, tab === 'report' ? '[data-testid="pad"]' : '.pad-page'))[0] ?? ''; ok(said.length > 40 && !/NaN|undefined|Infinity/.test(said) && (await over(p)) <= 0, `${name}, ${tab}: empty, broken, or past the screen's edge`, said.slice(0, 80)); await shot(p, `${name}-${tab}`, tab === 'glance' && phone ? 1500 : h); } await shut(p); };
  const clean = async (p, name) => { const all = await p.evaluate(() => document.body.innerText); ok(!/Shortfall, year by year|Limits on the sliders|NaN|undefined/.test(all), `${name}: the old shell's words, or a broken figure`); };

  /** A made-up case put in as the page keeps a draft. */
  const kept = async (c, I) => {
    const k = await page('', c); await k.getByText('Home loan', { exact: true }).first().click(); await k.waitForTimeout(500); await k.evaluate((d) => { const at = Object.keys(localStorage).find((x) => /^draft:eligibility:/.test(x)), kept = JSON.parse(localStorage.getItem(at)); localStorage.setItem(at, JSON.stringify({ ...kept, s: { ...kept.s, draft: JSON.stringify({ I: d, skipped: [] }) } })); }, I);
    await k.reload(); await k.waitForTimeout(600); const on = k.getByRole('button', { name: 'Carry on' }).first(); if (await on.isVisible().catch(() => false)) await on.click();
    return k;
  };

  // Short of funds, as entered.
  const p = await open('gap'), before = await asked(p), was = await foir(p);
  ok(before.ids.length > 0, 'the short case raises no check', before); ok(!(await p.getByTestId('pad-preview').count()), 'the notes speak of a trial before any change');
  await shot(p, 'gap-notes'); ok(!!was && (await glanceFoir(p)) === was, 'At a glance and the cockpit differ as entered', [was]); await shot(p, 'gap-glance', phone ? 1500 : 1150); await shut(p);
  ok(/short/.test((await words(p, '[data-testid="elig-diagnosis"]'))[0] ?? ''), 'no sentence says what holds the loan down'); await clean(p, 'gap'); await apart(p, 'gap');
  await shot(p, 'gap-cockpit', phone ? 1700 : 1500, '[data-testid="elig-cockpit"]');

  // Short of funds, nothing to repay or hand over yet; every lever an arrangement moves is on its line (UX-104.4).
  const HELD = ['[data-testid="elig-peek"]', '[data-testid="elig-ways"]', '.cock-repay', '[data-testid="elig-needed"]'], shows = async (q) => { const out = []; for (const x of HELD) if (await q.locator(x).filter({ visible: true }).count()) out.push(x); if (await q.getByText('What goes on the cover').filter({ visible: true }).count()) out.push('cover details'); return out; };
  ok(!(await shows(p)).length, 'short of funds, the page still offers', await shows(p));
  if (phone) { const s = await p.evaluate(() => { const b = document.querySelector('[data-testid="elig-bar-answer"]'), r = b.getBoundingClientRect(), l = b.closest('ol, ul, nav').getBoundingClientRect(); return { right: r.right, edge: Math.min(l.right, innerWidth) }; }); ok(s.right <= s.edge - 8, 'the Answer step is cut at the edge', s); }

  // The largest sum short leads: the purchase, over what the property alone takes off.
  if (phone) { ok(/The price is not fully covered yet/.test((await words(p, '[data-testid="officer-bar"]'))[0] ?? ''), 'the bar does not name the funding gap', await words(p, '[data-testid="officer-bar"]')); await p.getByTestId('officer-bar').first().click(); await p.waitForTimeout(400); }
  else await pad(p, 'notes');
  ok(await p.getByTestId('pad-ask-gap').first().isVisible(), 'the funding gap has no card', before.ids);
  const charts = (await (async () => { await pad(p, 'glance'); return words(p, '.pad-page'); })())[0] ?? ''; for (const c of ['Loan ceilings compared', 'Surplus available for the EMI', 'Funding of the purchase']) ok(charts.includes(c), `At a glance leaves out: ${c}`); await shut(p);

  // UX-115: the answer says the shortfall once, and each running loan is offered for closing once, in the checklist.
  { const said = await p.evaluate(() => { const all = [...document.querySelectorAll('main *')].filter((e) => !e.children.length && e.getClientRects().length && !e.closest('[data-testid="pad"], [data-testid="officer-bar"]')).map((e) => e.textContent), many = (x) => all.filter((t) => x.test(t)).length; return { short: many(/is ₹[\d.]+ (lakh|crore) short/), close: document.querySelectorAll('[data-testid^="elig-close-"]').length, loans: document.querySelectorAll('.ed-loan:not(.ed-loan-head)').length, again: many(/^Close [A-Z]\w+ loan \d/), text: all.filter((t) => /short/.test(t)).map((t) => t.slice(0, 160)) }; });
    ok(said.short === 1 && said.close > 0 && said.close === said.loans && !said.again, 'the shortfall is not said once, or a closure is offered twice', said); }

  // Each card, tried: the strip above the sliders carries its loan.
  for (const c of await cards(p)) { await stance(p, c.id); const s = await strip(p); if (c.id !== 'balanced') ok(s.loan === c.loan && s.by !== 'Nil', `${c.id}: the strip does not carry the card's loan`, [c, s]); }
  await stance(p, 'balanced');

  // The deck: the knob moved, its figure over it, the loan it gives in view with it; a loan ticked adds what its row says.
  const stood = await strip(p); await slide(p, 'months', 'ArrowDown', 'ArrowDown', 'ArrowDown'); const less = await strip(p);
  ok(less.loan !== stood.loan && /−/.test(less.by), 'a shorter tenure does not lower the loan on the strip', [stood, less]);
  const near = await p.evaluate(() => { const b = (q) => document.querySelector(q)?.getBoundingClientRect(), s = b('[data-testid="elig-deck-result"]'), t = b('[data-testid="elig-slider-months"] .ans-thumb') ?? b('[data-testid="elig-slider-months"]'); return { strip: s.top, thumb: t.bottom, high: innerHeight }; });
  ok(near.strip >= 0 && near.thumb <= near.high, 'the knob and the loan it gives are not in one view', near); await shot(p, 'deck', phone ? 1300 : 1100, '[data-testid="elig-dock"]');
  await p.getByTestId('elig-plan-back').click(); await p.waitForTimeout(300); ok(JSON.stringify(await strip(p)) === JSON.stringify(stood), 'Reset leaves the strip moved', await strip(p));
  const row = p.locator('.ed-loan:not(.ed-loan-head)').first(), adds = (await row.innerText()).match(/\+(₹[\d.]+\s(?:L|Cr))/)?.[1]; await row.locator('input[type="checkbox"]').click(); await p.waitForTimeout(300);
  ok(!!adds && (await words(p, '[data-testid="elig-trial"]'))[0].includes(`+${adds}`) && !/Loan \d/.test(await row.innerText()), 'a loan ticked closed does not add what its row says', [adds, await words(p, '[data-testid="elig-trial"]')]); await shot(p, 'closures', phone ? 1300 : 1100, '[data-testid="elig-closures"]');
  await p.getByTestId('elig-plan-back').click(); await p.waitForTimeout(300);
  const good = 'aggressive', tryAll = async (q) => { await stance(q, good); await slide(q, 'own', 'End'); };
  await tryAll(p); ok(!/Misses/.test((await words(p, '[data-testid="elig-checks"]'))[0]), 'the maximum with the own money it needs still misses a benchmark', await words(p, '[data-testid="elig-checks"]')); const tried = await asked(p); ok(JSON.stringify(tried) !== JSON.stringify(before), 'the checks do not follow the trial', [before, tried]);
  ok((await words(p, '[data-testid="pad-preview"]'))[0] === 'Showing your entered figures · checks reflect the trial', 'Case notes does not say whose figures it shows'); await shot(p, 'trial-notes');
  const g = await glanceFoir(p); await shot(p, 'trial-glance', phone ? 1500 : 1150); await shut(p); ok(g === (await foir(p)), 'At a glance does not show the trial', [g, await foir(p)]);
  await shot(p, 'trial-cockpit', phone ? 2100 : 1700, '[data-testid="elig-stances"]');

  // Reset, then Use: one step, with nothing left to confirm.
  await p.getByTestId('elig-plan-back').click(); await p.waitForTimeout(400); ok(JSON.stringify(await asked(p)) === JSON.stringify(before), 'Reset does not restore the case'); await shut(p);
  await tryAll(p); const took = await foir(p); await p.getByTestId('elig-plan-use').click(); await settled(p); ok((await foir(p)) === took, 'Use does not write the arrangement', [took, await foir(p)]);
  ok(!(await p.locator('[data-testid="elig-plan-use"], [data-testid="elig-plan-back"], [data-testid="elig-undo"]').count()), 'Use asks a second time'); await shot(p, 'used', phone ? 2100 : 1700, '[data-testid="elig-cockpit"]');

  // Aggressive, used: 48 lakh stands a 1% rise inside 60%, so the bar raises no query on it; the paper's parts are now on the page.
  const v = await open('gap'); await tryAll(v); const line = (await words(v, '[data-testid="elig-trial"], [data-testid="elig-clear"]')).join(' '); ok(/New eligible loan ₹48 L/.test(line) && /you need ₹6,00,000 in cash to close Vehicle loan 1/.test(line), 'the trial hides what it takes', line);
  await v.getByTestId('elig-plan-use').click(); await settled(v); const now = await asked(v); ok(!now.ids.includes('rateRise'), 'a rate rise the income can take is still a query', now); await shot(v, 'aggressive-notes'); await shut(v);
  if (phone) ok(!/rate rise/i.test((await words(v, '[data-testid="officer-bar"]'))[0] ?? ''), 'the bar still warns of the rate rise');
  await pad(v, 'glance'); ok(/the EMI rises by ₹[\d,]+ to ₹[\d,]+ \(FOIR [\d.]+%, within 60%\)/.test((await words(v, '.pad-page'))[0] ?? ''), 'At a glance does not say what a rate rise does'); await shut(v);
  ok((await v.locator('.cock-repay').count()) === 1 && (await v.getByRole('heading', { name: /^Repayment/ }).filter({ visible: true }).count()) === 1, 'repayment is not one block'); await pad(v, 'report'); ok(await v.getByTestId('elig-cover-details').first().isVisible(), 'the cover’s details are not on the report’s page 1'); await shut(v); await shot(v, 'aggressive-repay', phone ? 1500 : 1300, '.cock-repay'); await v.close();

  // The cover, with motion allowed.
  const alive = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1 }), m = await page('?example=gap', alive); await settled(m); await tryAll(m); await m.getByTestId('elig-plan-use').click(); await settled(m); await pad(m, 'report'); await m.waitForTimeout(500);
  await coverTurn(m, ok, async (name) => { ok(!(await m.locator('.pad-marks button', { hasText: /^Contents$/ }).count()), `${name}: the bar offers the contents the drawing stands on`); await shot(m, name); }); await alive.close();

  // At larger text: nothing past the edge, no word in the deck cut.
  await p.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await p.waitForTimeout(200); const big = await p.locator('.ed-loan label *, .ed-use button, .ed-figs b').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.innerText));
  ok((await over(p)) <= 0 && !big.length, 'text at 130%: the deck is cut', big); await p.close();

  // The other examples: every page of the notepad, and Review.
  for (const id of ['tiers', 'salaried', 'pension', 'books', 'lease']) {
    const f = await open(id); await clean(f, id); await apart(f, id); await shot(f, `${id}-answer`, phone ? 2600 : 2200); await tabs(f, id);
    if (id === 'tiers') ok(/First EMI/.test((await words(f, '[data-testid="elig-stances"]'))[0]), 'a loan in tiers is not told by its first EMI');
    if (id === 'salaried') {
      const own = f.getByTestId('elig-step-own'); if (await own.count() && !(await f.getByTestId('elig-step').isVisible())) await own.click();
      await f.getByTestId('elig-step').scrollIntoViewIfNeeded(); const drawn = [];
      for (const [way, pct] of [['step', 5], ['down', 3]]) { await f.getByTestId(`elig-step-${way}`).click(); await f.getByTestId(`elig-step-pct-${pct}`).click(); await f.waitForTimeout(500); drawn.push((await words(f, '[data-testid="elig-step-say"]'))[0]); ok((await f.locator('[data-testid="elig-step-picture"] rect, [data-testid="elig-step-picture"] i').count()) > 5, `the ${way} EMI has no bar a year`); await shot(f, `step-${way}`, phone ? 1100 : 1000, '[data-testid="elig-step"]'); }
      ok(drawn[0] !== drawn[1] && drawn.every((x) => /₹[\d,]+/.test(x ?? '')), 'the step-up and the step-down say the same', drawn);
    }
    if (id === 'books') { const go = f.getByTestId(phone ? 'officer-bar' : 'elig-plan-review').first(); await go.click(); await f.waitForTimeout(500); ok(await f.locator('[data-testid^="pad-ask-"]').first().isVisible(), 'Review does not open the check'); await shot(f, 'review'); }
    await f.close();
  }
  const n = await page('?example=nce'); await n.getByTestId('elig-answer').waitFor(); ok(!(await n.getByTestId('elig-cockpit').count()), 'a no-cost EMI has levers it cannot use'); await shot(n, 'nce-answer', phone ? 1500 : 1100); await clean(n, 'nce'); await tabs(n, 'nce', ['assumed', 'notes']);
  ok(!(await n.locator('#pad-tab-glance, #pad-tab-report').count()) && !(await n.getByText('What goes on the cover').count()), 'a no-cost EMI offers a report it does not have'); await n.close();

  // Three earners in tiers, and a home under construction, from the draft the page keeps.
  for (const [id, I] of Object.entries(KEPT)) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' });
    const k = await kept(c, I);
    await k.waitForTimeout(500); await k.getByTestId('elig-bar-answer').first().click({ force: true }); await settled(k); await clean(k, id); await shot(k, `${id}-answer`, phone ? 2600 : 2200);
    if (id === 'three') { await pad(k, 'glance'); ok(/First EMI/.test((await words(k, '.pad-page'))[0]), 'three earners in tiers: At a glance does not say First EMI'); }
    if (id === 'stepped') { const rows = await words(k, '.cock-way'); ok(rows.length === 3 && /Recommended/.test(rows[1]) && /, then ₹[\d,]+\/mo from month \d+/.test(rows[1]) && rows.filter((x) => /Recommended/.test(x)).length === 1, 'the three ways to repay, one recommended', rows); await shot(k, 'stepped-repay', phone ? 1500 : 1300, '.cock-repay');
      await k.locator('.cock-way').nth(1).click(); await settled(k); ok((await k.getByTestId('elig-tiers').count()) === 1, 'the picked way does not say its phases'); await shot(k, 'stepped-picked', phone ? 1500 : 1300, '.cock-repay'); }
    await tabs(k, id); await c.close();
  }

  // UX-114: running loans typed in six cells each, all in view; the balance typed on the answer's own row; and on a phone a
  // finger that scrolls over the sliders changes nothing, a tap sets one and a held knob drags.
  {
    const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce', hasTouch: phone, isMobile: phone });
    const k = await kept(c, KEPT.owing), cdp = await c.newCDPSession(k);
    for (let n = 0; n < 14 && !(await k.getByTestId('walk-emi-row').first().isVisible().catch(() => false)); n++) { await k.getByRole('button', { name: 'Back', exact: true }).last().click(); await k.waitForTimeout(350); }
    const loan = k.getByTestId('walk-emi-row').first(), cells = await loan.locator('.ec').evaluateAll((l) => l.map((e) => `${e.querySelector('.ec-l')?.textContent}: ${e.getBoundingClientRect().height > 20}`));
    ok(cells.join() === ['Loan type', 'EMI per month', 'Last EMI in', 'Outstanding balance', 'Opened in', 'Share of this EMI'].map((x) => `${x}: true`).join(), 'a running loan does not show its six cells', cells);
    ok((await loan.locator('details, button[aria-expanded]').count()) === 0, 'a running loan hides a panel'); ok(/I pay/.test(await loan.innerText()) && (await loan.getByTestId('walk-emi-share').inputValue()) === '100', 'the share does not start at I pay 100%');
    await loan.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 220 })); await k.waitForTimeout(300); await shot(k, 'owing-cells');
    await k.getByTestId('elig-bar-answer').first().click({ force: true }); await settled(k);
    const box = k.getByTestId('elig-balance-0'); await box.scrollIntoViewIfNeeded(); await shot(k, 'owing-balance'); await box.fill('3 L'); await box.press('Enter'); await k.waitForTimeout(700);
    ok(/Net [+−]₹[\d.]+\s(L|Cr)/.test((await words(k, '[data-testid="elig-closures"]'))[0] ?? ''), 'a balance typed on the answer is not used there', await words(k, '[data-testid="elig-closures"]')); await shot(k, 'owing-balance-typed');
    if (phone) {
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const all = () => k.locator('[data-testid^="elig-slider-"]').evaluateAll((l) => l.map((e) => e.getAttribute('aria-valuenow')).join());
    const rails = k.locator('[data-testid^="elig-slider-"]:visible'), many = await rails.count();
    ok(many > 1, 'no sliders to touch', many);
    for (let n = 0; n < Math.min(4, many); n++) {
      const r = rails.nth(n), id = await r.getAttribute('data-testid'); await r.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 260 })); await k.waitForTimeout(450);
      const b = await r.boundingBox(), x = b.x + b.width / 2, was = await all(), top = await k.evaluate(() => scrollY);
      await touch('touchStart', x, b.y + b.height * 0.5); for (let d = 1; d <= 10; d++) { await touch('touchMove', x, b.y + b.height * 0.5 - d * 14); await k.waitForTimeout(16); } await touch('touchEnd'); await k.waitForTimeout(700);
      ok((await all()) === was, `${id}: a scroll over the slider changed it`, [was, await all()]); ok((await k.evaluate(() => scrollY)) > top + 40, `${id}: a scroll that starts on the slider does not scroll the page`);
    }
    const r = k.getByTestId('elig-slider-rate'); await r.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 260 })); await k.waitForTimeout(600);
    const b = await r.boundingBox(), x = b.x + b.width / 2, val = async () => Number(await r.getAttribute('aria-valuenow')), v0 = await val();
    await touch('touchStart', x, b.y + b.height * 0.2); await k.waitForTimeout(50); await touch('touchEnd'); await k.waitForTimeout(500); const v1 = await val(); ok(v1 > v0, 'a tap does not set the slider', [v0, v1]);
    const y = b.y + b.height * 0.2; await touch('touchStart', x, y); await k.waitForTimeout(320); for (let d = 1; d <= 6; d++) { await touch('touchMove', x, y + d * 8); await k.waitForTimeout(16); } await touch('touchEnd'); await k.waitForTimeout(500); ok((await val()) < v1, 'a held knob does not drag', [v1, await val()]);
    await shot(k, 'owing-deck'); }
    await c.close();
  }

  // The report as it stands on the screen: the six chapters in their order, the loans by name, nothing past a sheet's edge.
  for (const [name, named] of [['bonus', ['Vehicle loan 1', 'Personal loan 1', 'Consumer loan 1']], ['books', ['Business loan 1', 'Vehicle loan 1']]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' }), k = await kept(c, KEPT[name]); await settled(k);
    await pad(k, 'report'); await k.locator('.sheet:visible').first().waitFor(); await k.waitForTimeout(600);
    // One sheet shows at a time: turned to the last, each read as it stands.
    const heads = [], past = [], next = k.getByRole('button', { name: 'Next page' }).filter({ visible: true }); let said = '', n = 0;
    for (;; n++) {
      heads.push(...(await words(k, '.sh-chapter h3')).map((x) => x.replace(/^0?(\d) ?/, '$1 '))); said += ` ${(await words(k, '.sheet')).join(' ')}`;
      past.push(...await k.locator('.sheet:visible').evaluateAll((l) => l.flatMap((s) => { const b = s.getBoundingClientRect(); return [...s.querySelectorAll('table, th, td')].filter((t) => { const r = t.getBoundingClientRect(); return r.width && (r.right > b.right + 1 || r.left < b.left - 1 || t.scrollWidth > t.clientWidth + 2); }).map((t) => t.innerText.slice(0, 30)); })));
      if ((await over(k)) > 0) past.push(`the page itself, sheet ${n + 1}`);
      await shot(k, `paper-${name}-${n + 1}`); if (n > 14 || !(await next.count()) || (await next.first().isDisabled())) break;
      await next.first().click(); await k.waitForTimeout(350);
    }
    ok(n >= 6 && JSON.stringify(heads) === JSON.stringify(SIX), `${name}, report: the six chapters are not there in their order`, [n + 1, heads]);
    ok(named.every((x) => said.includes(x)) && !/\bLoan \d\b/.test(said) && !/\ba month\b|NaN|undefined/.test(said), `${name}, report: a loan without its name, or a broken word`, named.filter((x) => !said.includes(x)));
    ok(!past.length, `${name}, report: a table runs past its sheet`, past.slice(0, 40).map((x) => x.replace(/\s+/g, ' '))); await c.close();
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
