/**
 * The extreme-case walk (EDGE1, Rahul 13-12-2026: "error handling and tolerance for extreme cases that the user may
 * deliberately put in or just inadvertently put in"). On every tool, after `npm run build`:
 *
 * 1. its fictional worked example is loaded, then every box it shows is given, one at a time, the worst inputs a person
 *    types or pastes (nothing, zero, a negative, a huge figure, words, lakh and crore words, a decimal) and set back;
 * 2. after each, the page must show a figure or a reason: an answer (`data-answered`), the engine's stop (`data-stop`)
 *    or what is still needed (a status line, `data-result`); never a loading text once the working has loaded, an
 *    empty "Still needed", NaN, Infinity or "undefined", and never a script error;
 * 3. the estimate's case Rahul met (a new house in Mumbai, G+1, 500 sq ft, 2 BHK, Luxury) says the engine's reason
 *    where the figure goes and its button opens the area; the same at 800 sq ft gives a figure.
 *
 * A swallowed reason fails the build (CI, after the smoke check). Run: npm run edge [-- /estimate/ ...]
 */
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const TOOLS = ['/dscr/', '/project-report/', '/cma/', '/estimate/', '/eligibility/', '/projections/', '/repayment-schedule/'];
const only = process.argv.slice(2).filter((a) => a.startsWith('/'));
const tools = only.length ? only : TOOLS;
// The worst a box is given: blank, zero, negative, huge, words, lakh-crore words, a decimal, pasted commas.
const WORST = ['', '0', '-5', '999999999999999', 'abc', '1.5 crore', '2.5', '12,34,56,789'];
const found = [];

/** What the page says now, judged: a list of faults, empty when it shows a figure or a reason. */
async function judge(page) {
  return page.evaluate(() => {
    const seen = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const main = document.querySelector('main') ?? document.body, text = main.innerText;
    const out = [];
    for (const bad of ['NaN', 'Infinity', 'undefined', '[object']) if (text.includes(bad)) out.push(`shows "${bad}"`);
    if (/Working it out(?!\S)/.test(text)) out.push('a loading text once the working has loaded ("Working it out")');
    // A list of what is needed with nothing in it: the words end in a colon and no block after them says anything.
    for (const el of main.querySelectorAll('p, span, h3, div')) {
      const own = el.textContent.trim();
      if (!seen(el) || own.length > 200 || !/(Still needed|Still to give|It needs)\s*:\s*\.?$/.test(own)) continue;
      const box = el.parentElement?.textContent.trim() ?? '', after = box.slice(box.lastIndexOf(own) + own.length).trim();
      if (!(el.nextElementSibling?.textContent.trim() || after)) out.push(`an empty list of what is needed ("${own.slice(-80)}")`);
    }
    const said = [...document.querySelectorAll('[data-stop], [data-answered], [data-result]')].some(seen)
      || /Still needed: \S|Still to give: \S|It needs \S/.test(text);
    if (!said) out.push('neither a figure nor a reason');
    return out;
  });
}

/** Sets a box as typing would (Preact listens for `input`), then lets the page draw. */
async function put(page, id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
    set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, value]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function loadExample(page) {
  const example = page.getByTestId('example-load').first();
  if (!(await example.isVisible().catch(() => false))) return false;
  await example.click();
  const pick = page.locator('[data-testid^="example-pick-"]').first();
  if (await pick.isVisible().catch(() => false)) await pick.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  return true;
}

/** The estimate's case from Rahul's recording, through its steps as a person answers them. */
async function estimateCase(page, base, area) {
  await page.goto(base + '/estimate/', { waitUntil: 'networkidle' });
  const tap = async (id) => { await page.locator(`label[for="${id}"]`).first().click(); await page.waitForTimeout(100); };
  const next = async () => { await page.getByTestId('est-next').first().click(); await page.waitForTimeout(250); };
  await tap('fld-work-build'); await next();
  await tap('fld-city-mumbai'); await next();
  await tap('fld-floors-2'); await page.fill('#fld-carpet', area); await page.press('#fld-carpet', 'Tab'); await tap('fld-bhk-2'); await next();
  await tap('fld-level-5'); await next();
  for (let i = 0; i < 4 && await page.getByTestId('est-next').count(); i++) await next();
  await page.waitForFunction(() => !/Working it out/.test(document.querySelector('[data-testid="est-verdict"]')?.textContent ?? 'Working it out'), null, { timeout: 8000 }).catch(() => {});
  return (await page.getByTestId('est-verdict').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
}

const { BASE, server } = await serveDist();
const browser = await launch();
for (const path of tools) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  const v = (m) => found.push(`${path}: ${m}`);
  page.on('pageerror', (e) => v(`script error: ${e.message}`));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  // The Professional way shows every box at once where a tool has one (the Simple way asks the same, a step at a time).
  const pro = page.getByTestId('mode-pro').first();
  if (await pro.isVisible().catch(() => false)) { await pro.click(); await page.waitForTimeout(300); }
  if (!(await loadExample(page))) { v('no worked example to start from'); await ctx.close(); continue; }
  for (const f of await judge(page)) v(`example in: ${f}`);
  const boxes = await page.$$eval('main input[id]:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=file]):not([type=hidden])',
    (els) => els.map((e) => ({ id: e.id, value: e.value })));
  let tried = 0;
  for (const { id, value } of boxes) {
    for (const worst of WORST) {
      await put(page, id, worst); tried++;
      for (const f of await judge(page)) v(`${id} = "${worst}": ${f}`);
    }
    await put(page, id, value);
  }
  console.log(`${path}: ${boxes.length} boxes, ${tried} inputs tried`);
  if (path === '/estimate/') {
    const small = await estimateCase(page, BASE, '500');
    if (!/larger built-up area/.test(small)) v(`G+1 on 500 sq ft: the engine's reason is not said where the figure goes ("${small.slice(0, 120)}")`);
    const fix = page.locator('[data-testid="est-verdict"] [data-stop-fix]').first();
    if (!(await fix.count())) v('G+1 on 500 sq ft: no button to change the area');
    else { await fix.click(); await page.waitForTimeout(400); if (!(await page.locator('#fld-carpet').isVisible())) v('G+1 on 500 sq ft: the button does not open the area'); }
    const big = await estimateCase(page, BASE, '800');
    if (!/₹/.test(big)) v(`G+1 on 800 sq ft: no figure ("${big.slice(0, 120)}")`);
  }
  await ctx.close();
}
server.close();
await browser.close();
if (found.length) {
  console.error(`\nThe extreme-case walk found ${found.length}:`);
  for (const f of [...new Set(found)].slice(0, 200)) console.error(`- ${f}`);
  process.exit(1);
}
console.log('The extreme-case walk: every tool shows a figure or a reason.');
