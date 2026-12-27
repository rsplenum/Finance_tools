/**
 * The project report walked in a browser on the built site, at 1440 and 390 px, light and dark (Rahul's review of 26-12-2026,
 * ledger UX-96): Enter and Continue open a step at its top with its first box ready; a project that does not work yet shows only
 * why and its fixes; the three panes' widths; the report's own pages; the files' two charts; the cover's change of colour.
 * Usage: `npm run build && node scripts/report-walk.mjs` (about a minute). `SHOTS=<folder>` keeps a picture of each stage.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { pdfPages, zipPart } from './read-doc.mjs';
import { DIST, serveDist } from './serve-dist.mjs';

const { BASE, server } = await serveDist(), browser = await launch(), SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const failed = []; let count = 0;
const WAYS = [[1440, 900, false], [1440, 900, true], [390, 844, false], [390, 844, true]];
/** Rahul's fictional case that loses money before the loan (tests/loss-case.ts), over the page's own blank draft. */
const LOSS = {
  mode: 'simple', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { building: '10 L', machinery: '32.5 L', furniture: '2 L' }, salesBy: 'typed', sales: '150 L',
  sellFrom: '2026-04', variablePct: '60', fixedMonth: '5 L', drawings: '2 L', salesGrowth: '6', loan: { amount: '25 L', ratePct: '10', disbursed: 'Apr 2026', moratoriumMonths: '11' },
  tenure: '108', wcBy: 'typed', wcLimit: '5 L', security: 'neither', days: { stock: '30', debtors: '30', creditors: '30' },
  doc: { name: 'Sahyadri Snacks', activity: 'Roasted snacks', address: 'Example village, Satara' },
};
/** What stays shut until the project works (UX-96.1). */
const SHUT = { 'See the report': '[data-testid="rep-peek"]', 'the stress sliders': '[data-testid="rep-whatif"]', 'the cushions': '[data-testid="rep-cushion"]', 'the repayment methods': '[data-testid="rep-repayment"]',
  'the write-up': '[data-testid="rep-write"]', 'the cover fields': '#fld-rep-lender', 'the two parts': '[data-testid="rep-sub-write"]' };

async function walk([w, h, dark]) {
  const wide = w > 600, at = `${w} ${dark ? 'dark' : 'light'}`, ok = (is, says, saw) => { count++; if (!is) failed.push(`${at}: ${says}${saw === undefined ? '' : ` (${JSON.stringify(saw)})`}`); };
  const fresh = async () => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light', deviceScaleFactor: SHOTS ? 2 : 1, acceptDownloads: true, ...(wide ? {} : { isMobile: true, hasTouch: true }) });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => failed.push(`${at}: the page threw ${e.message.slice(0, 160)}`));
    await p.goto(`${BASE}/project-report/`); await p.locator('astro-island:not([ssr]) [data-builder]').first().waitFor(); return p; };
  const shot = async (p, name) => SHOTS && await p.waitForFunction(() => !document.body.innerText.includes('Working it out'), null, { timeout: 8000 }).catch(() => {}) !== null && p.screenshot({ path: join(SHOTS, `${name}-${w}-${dark ? 'dark' : 'light'}.png`) });
  const id = (p, t) => p.getByTestId(t).first(), shown = (p, sel) => p.locator(`:is(${sel}):visible`).count();
  /** Nothing runs past the screen, and no button's words take a second line. */
  const tidy = async (p, where) => { const got = await p.evaluate(() => {
    const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const two = [...document.querySelectorAll('.wu-ask button, .pad-front button, .pad-chapters button, .cover-pick button, [data-testid="rep-format"] button, [data-testid^="mode-"], [data-testid="example-load"], [data-testid="rep-clear"], [data-testid^="rep-sub-"]')].filter((b) => b.offsetParent)
      .filter((b) => { const r = document.createRange(); r.selectNodeContents(b.matches('.cover-pick button') ? b.lastChild : b); return new Set([...r.getClientRects()].filter((x) => x.width > 4 && x.height > 8).map((x) => Math.round(x.bottom / 12))).size > 1; }).map((b) => b.textContent.trim().slice(0, 30));
    return { over, two }; }); ok(got.over <= 0, `${where}: runs past the screen`, got.over); ok(!got.two.length, `${where}: a button on two lines`, got.two); };

  // 1 and 8. The steps, typed with Enter alone.
  const p = await fresh();
  const landed = async (step, box) => { await p.waitForTimeout(450); const s = await p.evaluate(() => { const el = document.querySelector('[data-step]:not([hidden])'), h = el.querySelector('h2, h3').getBoundingClientRect(), a = document.activeElement, b = a.getBoundingClientRect();
    const pinned = [...document.querySelectorAll('[data-header], .officer-bar')].filter((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed').map((x) => x.getBoundingClientRect().bottom).filter((y) => y < 200);
    return { step: el.dataset.step, focus: a.id, head: Math.round(h.top), under: Math.round(Math.max(0, ...pinned)), box: Math.round(b.top), low: Math.round(b.bottom), high: innerHeight, y: Math.round(scrollY) }; });
    ok(s.step === step && (!box || s.focus === box), `${step}: its first box is not ready`, s); ok(s.head >= s.under - 1 && s.head <= s.under + 150, `${step}: not at the top`, s); ok(s.box >= s.under && s.low <= s.high, `${step}: the box in hand is off the screen`, s); };
  await p.locator('#fld-purpose-new').click(); await p.locator('#fld-rep-name').fill('Sahyadri Snacks'); await id(p, 'rep-next').click(); await landed('kind');
  await p.locator('#fld-kind-making').click(); await id(p, 'rep-next').click(); await landed('who');
  await id(p, 'rep-bar-cost').isVisible() ? await id(p, 'rep-bar-cost').click() : await p.locator('#fld-borrower-proprietor').click();
  for (let i = 0; i < 6 && !(await p.locator('#fld-cost-building').isVisible()); i++) { await id(p, 'rep-next').click(); await p.waitForTimeout(350); }
  ok(await p.locator('#fld-wcBy-worked').isChecked(), 'working capital does not start on Calculate it for me');
  await p.locator('#fld-cost-building').fill('10 L'); await p.locator('#fld-cost-machinery').fill('32.5 L'); await p.locator('#fld-cost-machinery').focus();
  for (let i = 0; i < 12 && await p.evaluate(() => document.querySelector('[data-step]:not([hidden])').dataset.step === 'cost'); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
  await landed('loan', 'fld-tl-amount'); await shot(p, '1-enter');
  await p.keyboard.type('2500000'); ok(/25,?00,?000/.test(await p.locator('#fld-tl-amount').inputValue()), 'the keys do not go into Term loan amount'); await tidy(p, 'Means of finance');

  // 2. The case that loses money: only why and its fixes.
  await p.evaluate((loss) => { const d = JSON.parse(localStorage.getItem('draft:report:v1')), over = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, b[k] && typeof b[k] === 'object' ? over(a[k] ?? {}, b[k]) : k in b ? b[k] : a[k]]));
    localStorage.setItem('draft:report:v1', JSON.stringify({ ...d, s: over(d.s, loss) })); localStorage.setItem('report-step', 'check'); }, LOSS);
  await p.reload(); await p.locator('astro-island:not([ssr]) [data-builder]').first().waitFor(); const on = id(p, 'resume-go'); await on.waitFor({ timeout: 4000 }).catch(() => {}); if (await on.isVisible()) await on.click();
  await id(p, 'rep-cockpit').waitFor(); await p.waitForTimeout(500);
  const pad = async (open) => { if (wide) return; const el = id(p, open ? 'officer-bar' : 'officer-close'); if (await el.isVisible()) { await el.click(); await p.waitForTimeout(350); } };
  const gated = async (is) => { for (const [name, sel] of Object.entries(SHUT)) { const n = await shown(p, sel); if (is || name !== 'the write-up' && name !== 'the cover fields') ok(is ? n === 0 : n > 0, `${name} ${is ? 'shows before the project works' : 'does not come back once it works'}`); }
    await pad(true); const tab = id(p, 'pad-tab-report'); ok((await tab.getAttribute('aria-disabled') === 'true') === is, `the Report tab is ${is ? 'open' : 'still shut'}`);
    if (is) { ok(/^Make the project viable first to preview and download the report\.?$/.test((await id(p, 'pad-gate').innerText()).trim()), 'the Report tab does not say why it is shut'); await tab.click({ force: true }); ok(await tab.getAttribute('aria-selected') !== 'true', 'the shut Report tab opens'); } await pad(false); };
  await gated(true); ok(await shown(p, '[data-testid^="fld-bm"], [id^="fld-bm"], .cock-ratios') > 0, 'the benchmarks are not in view'); await tidy(p, 'the case that loses money'); await shot(p, '2-gate');
  // Fixed where it stands, the rest comes back.
  await id(p, 'rep-work-use-combo-0').click(); await p.waitForTimeout(900);
  for (let i = 0; i < 3 && !(await shown(p, SHUT['the two parts'])); i++) { const use = p.locator('[data-testid="rep-stance-balanced"]:visible, [data-testid="rep-plan-use"]:visible, [data-testid^="rep-work-use-"]:visible').first(); if (await use.count()) { await use.click(); await p.waitForTimeout(700); const go = id(p, 'rep-plan-use'); if (await go.isVisible()) { await go.click(); await p.waitForTimeout(700); } } }
  await gated(false); await shot(p, '3-works'); await tidy(p, 'Fine-tune');

  // 3. An example that works, in Professional: the panes, the two parts.
  const q = await fresh(); await id(q, 'example-load').click(); await id(q, 'example-pick-meera').click(); await q.waitForTimeout(500); await q.getByTestId('rep-sub-tune').first().waitFor();
  if (wide) { const g = await q.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(), pad = r('.pad'), mid = r('[data-testid="rep-cockpit"]'), rail = r('.step-bar'); return { right: Math.round(pad.width), middle: Math.round(mid.width), rail: Math.round(rail.width), left: Math.round(rail.left), out: Math.round(innerWidth - pad.right) }; });
    ok(g.right >= 560 && g.right > g.middle, 'the right pane is not the wider', g); ok(g.rail >= 140 && g.rail <= 156, 'the bookmarks are not 145 to 155 px', g); ok(g.out >= 12 && g.out <= 32, 'the outer margin is not 16 to 24 px', g); console.log(`panes at ${at}: ${JSON.stringify(g)}`); }
  await shot(q, '4-tune'); await tidy(q, 'Your report');
  await id(q, 'rep-sub-write').click(); await q.waitForTimeout(400); const cover = await q.locator('#fld-rep-lender').evaluate((el) => { const a = el.getBoundingClientRect(), w = document.querySelector('[data-testid="rep-write"]').getBoundingClientRect(); return { box: Math.round(a.top), write: Math.round(w.top) }; });
  ok(cover.box < h, 'Lender is below the first screen', cover); ok(await shown(q, '[data-testid="rep-whatif"], [data-testid="rep-repayment"]') === 0, 'the two parts show together'); await shot(q, '5-write'); await tidy(q, 'Write-up & Cover');
  await id(q, 'rep-sub-tune').click();

  // 4. The report's own pages.
  if (!wide) { await id(q, 'officer-bar').click(); await q.waitForTimeout(400); }
  await id(q, 'pad-tab-glance').click(); await q.waitForTimeout(350);
  const crowd = await q.locator('#pad-page').evaluate((el) => [...el.querySelectorAll('tr')].flatMap((tr) => { const c = [...tr.children].map((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); }).filter((r) => r.width); return c.slice(1).filter((r, i) => r.left - c[i].right < 6).map(() => tr.textContent.slice(0, 40)); }));
  ok(!crowd.length, 'At a glance: figures crowd', crowd.slice(0, 3)); // The tables and the charts. The report's page is the paper's page 2 (tests/report-sheets.test.ts): the first four tiles are on its cover, and a long report's charts on a later page.
  const drawn = () => q.locator('#pad-page').evaluate((e) => [...e.querySelectorAll('td, svg text')].map((x) => x.textContent.trim()).join('|')), alone = await drawn();
  await id(q, 'pad-tab-report').click(); await q.waitForTimeout(700);
  const front = q.locator('.pad-front button'), tap = async (i) => { await front.nth(i).click(); await q.waitForTimeout(450); };
  await tap(2); const inside = (await q.locator('#pad-page').evaluate((e) => e.textContent)).replace(/\s+/g, ' ');
  ok(alone.length > 200 && (await drawn()).split('|').every((x) => alone.split('|').includes(x)), 'Glance in the report says a figure At a glance does not'); ok(!/Shown in full in the download/.test(inside) && !(await shown(q, '[data-testid="pad-locked"]')), 'Glance in the report is a stub');
  for (const t of [/Cost of project/i, /Means of finance/i, /Page 2 of \d+/]) ok(t.test(inside), `Glance leaves out ${t.source}`); await shot(q, '6-glance');
  await tap(1); const rows = q.locator('#pad-page .sh-contents button'), n = await rows.count(); ok(n >= 12, 'Contents is short', n);
  for (const i of [0, 4, n - 1]) { const name = (await rows.nth(i).locator('span').nth(1).innerText()).trim(); await rows.nth(i).click(); await q.waitForTimeout(450);
    const here = await q.evaluate(() => { const v = document.querySelector('.pad-marks').getBoundingClientRect(), f = [...document.querySelectorAll('.pad-front button')].map((b) => b.getBoundingClientRect()), now = document.querySelector('.pad-marks [aria-current="page"]'), r = now?.getBoundingClientRect(); return { name: now?.title, front: f.every((x) => x.left >= v.left - 1 && x.right <= v.right + 1 && x.width > 0), seen: r && r.left >= v.left - 1 && r.right <= v.right + 1 }; });
    ok(here.name === name && here.front && here.seen, `the Contents row ${name} does not open its page`, here); await tap(1); }
  await tidy(q, 'the Report tab');

  // 6 and 7. The cover: A4 when drawn, and A4 or longer when typeset, where a narrow pane's words need the room (UX-100); its grains stay between the small picture and the page, then go
  // (0.6 to 0.9 s by itself; the four screens here run at once, so the limit is twice that).
  await tap(0); const sheet = () => q.locator('.pad-cover-sheet').evaluate((el) => { const r = el.getBoundingClientRect(), f = el.querySelector('.sh-leaf, .sh-cover')?.getBoundingClientRect() ?? r; return { ratio: +(r.width / r.height).toFixed(4), fill: +(f.width / r.width).toFixed(3) }; });
  const a4 = async (when) => { const s = await sheet(); ok(/after/.test(when) ? Math.abs(s.ratio - 0.7071) < 0.004 : s.ratio < 0.7111, `the cover is not A4 ${when}`, s); }; await a4('on opening'); await shot(q, '7-cover');
  for (const style of ['line', 'minimal', 'colour']) { const pick = id(q, `cover-style-${style}`); await pick.scrollIntoViewIfNeeded(); await pick.click();
    const air = await q.evaluate(async (style) => { const u = (a, b) => ({ l: Math.min(a.left, b.left), t: Math.min(a.top, b.top), r: Math.max(a.right, b.right), b: Math.max(a.bottom, b.bottom) }); let seen, out = 0; const t = performance.now();
      while (performance.now() - t < 2400) { const c = document.querySelector('.cover-air'); if (c) { const r = c.getBoundingClientRect(), k = u(document.querySelector(`[data-testid="cover-style-${style}"]`).getBoundingClientRect(), document.querySelector('.pad-cover-sheet').getBoundingClientRect()); seen ??= performance.now() - t; out = Math.max(out, k.l - r.left, k.t - r.top, r.right - k.r, r.bottom - k.b); } else if (seen !== undefined) return { ended: Math.round(performance.now() - t), out: Math.round(out) }; await new Promise(requestAnimationFrame); }
      return { ended: seen === undefined ? undefined : 9999, out: Math.round(out) }; }, style);
    ok(air.ended !== undefined && air.ended < 1800, `${style}: the cover’s grains do not clear`, air); ok(air.out <= 4, `${style}: the grains leave their path`, air); await a4(`after ${style}`); ok(await pick.getAttribute('aria-pressed') === 'true' || await pick.getAttribute('aria-checked') === 'true', `${style} is not the one chosen`); }

  // 5. The files, once: both charts in each, and page 2 whole.
  if (wide && !dark) for (const kind of ['pdf', 'xlsx', 'docx']) {
    await id(q, 'rep-format').selectOption({ label: { pdf: 'PDF', xlsx: 'Excel', docx: 'Word' }[kind] }); await q.waitForTimeout(400);
    const [file] = await Promise.all([q.waitForEvent('download', { timeout: 20000 }), id(q, `rep-download-${kind}`).click()]).catch(() => []); if (!file) { ok(false, `no ${kind} came down`); continue; }
    const bytes = readFileSync(await file.path()); if (SHOTS) writeFileSync(join(SHOTS, `report.${kind}`), bytes);
    if (kind === 'pdf') { const pages = await pdfPages(bytes), text = pages.map((x) => (Array.isArray(x) ? x.map((l) => l.text ?? l).join('\n') : x.text ?? String(x)));
      for (const t of ['DSCR, year-wise', 'Profit and loss, year-wise']) ok(text.filter((x) => x.includes(t)).length === 1, `the PDF does not print ${t} once`);
      const g = text.findIndex((x) => /^Project at a glance$/m.test(x)); ok(g > 0 && text.filter((x) => x.split('\n')[0].includes('Project at a glance')).length === 1 && /Promoter and enterprise/.test(text[g + 1].split('\n').slice(0, 3).join(' ')), 'the PDF’s glance runs on past its one page', g + 1); console.log(`the PDF: ${text.length} pages, the glance on page ${g + 1} alone`); }
    else { const xml = await zipPart(bytes, kind === 'xlsx' ? 'xl/drawings/drawing1.xml' : 'word/document.xml'); for (const t of ['DSCR, year-wise', 'Profit and loss, year-wise']) ok(String(xml).includes(t), `the ${kind} leaves out ${t}`); }
  }

  // UX-97. A full pass with an officer's query open: Review lands on its card, both pages say it, and no lock stands over nothing.
  const r = await fresh(); await r.goto(`${BASE}/project-report/?example=dairy-farm`); await r.locator('astro-island:not([ssr]) [data-builder]').first().waitFor();
  for (let k = 0; k < 20 && !(await id(r, 'rep-cockpit').isVisible()); k++) { await id(r, 'rep-next').click().catch(() => {}); await r.waitForTimeout(250); }
  await r.waitForFunction(() => !document.body.innerText.includes('Working it out'), null, { timeout: 8000 }).catch(() => {});
  ok(/^All 8 ratios pass · \d officer checks? open/.test(await id(r, 'rep-plan-asks').innerText()), 'the pass does not say the officer’s checks are open');
  const levers = await r.locator('[data-testid^="rep-lever-"]').evaluateAll((l) => l.map((x) => x.dataset.testid.slice(10))), locks = { money: ['promoters', 'unsecured', 'wc'], sales: ['sales'], terms: ['moratorium', 'instalments'] };
  ok(levers.includes('sales') && !levers.includes('wc') && !levers.includes('collateral'), 'the wrong sliders for a dairy at full use with no limit', levers);
  await id(r, 'rep-locks').locator('summary').click();
  for (const [k, of] of Object.entries(locks)) ok(await id(r, `rep-lock-${k}`).isVisible() === of.some((x) => levers.includes(x)), `the lock ${k} and its sliders do not agree`, levers);
  await id(r, 'rep-lock-sales').click(); ok(await id(r, 'rep-lever-sales').getByRole('slider').getAttribute('aria-disabled') === 'true', 'a kept slider still moves'); await id(r, 'rep-lock-sales').click();
  const ways = await r.locator('.cock-way').evaluateAll((l) => l.map((x) => ({ pad: getComputedStyle(x).padding, top: x.getBoundingClientRect().top, low: x.getBoundingClientRect().bottom })));
  ok(ways.length > 1 && ways.every((x, k) => x.pad === '12px 14px' && (!k || (x.top - ways[k - 1].low >= 6 && x.top - ways[k - 1].low <= 8.5))), 'the repayment methods are tight', ways);
  await id(r, wide ? 'rep-plan-review' : 'officer-bar').click(); await r.waitForTimeout(600);
  const lit = await r.evaluate(() => { const c = document.querySelector('[data-ask][data-lit]'), q = c?.getBoundingClientRect(); return { ask: c?.dataset.ask, focus: !!c && document.activeElement === c, inView: !!q && q.top >= 0 && q.bottom <= innerHeight }; });
  ok(lit.ask === 'loanShare' && lit.focus && lit.inView, 'Review does not land on the query’s card', lit); await shot(r, '97-review');
  await id(r, 'pad-tab-glance').click(); ok(/^Term loan is ₹[\d,]+ above the typical 75% limit$/.test(await id(r, 'pad-under').innerText()), 'At a glance does not say the loan is above the limit'); await tidy(r, 'At a glance with a limit passed'); await r.context().close();
}

const t0 = Date.now(); await Promise.all(WAYS.map((x) => walk(x).catch((e) => failed.push(`${x[0]} ${x[2] ? 'dark' : 'light'}: stopped: ${String(e.message).split('\n').slice(0, 3).join(' / ').slice(0, 300)} ${String(e.stack).match(/report-walk\.mjs:(\d+)/)?.[1] ?? ''}`))));
await browser.close(); server.close();
// 6. The old words are nowhere, in the built site or in any file the repo keeps.
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : [join(d, f.name)])).filter((f) => /\.(html|js|json|css)$/.test(f));
const OLD = new RegExp(['if the lender', 'agrees'].join(' '), 'i'); count++; const kept = files(DIST).filter((f) => OLD.test(readFileSync(f, 'utf8'))).concat(execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter((f) => /\.(ts|tsx|mjs|md|json|css|astro)$/.test(f) && (() => { try { return OLD.test(readFileSync(f, 'utf8')); } catch { return false; } })()));
if (kept.length) failed.push(`the old words stay in ${kept.slice(0, 5).join(', ')}`);
console.log(failed.length ? `report walk: ${failed.length} of ${count} fail in ${Math.round((Date.now() - t0) / 1000)} s\n- ${failed.join('\n- ')}` : `report walk: ${count} checks pass in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
