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
 * 4. (EDGE2, ledger UX-49.2) every box of a known kind is given, as it is typed and before it is left, the figure that
 *    alone makes the case absurd (a rate of 300%, a tenure of 0 or 99 years, sales of ₹1, half a floor, ₹10¹⁴), and a
 *    line at that box (`data-sense`) must say it; one money box a tool reads "1 crore 20 lakh", "1,50,000/-" and
 *    "25 lakhs only" with no misread line (a `data-fault`, COPY4); and G+1 on 500 sq ft says "Too small" at the area box as it is typed.
 *
 * 5. (26-12-2026) after the huge figure the page is given time to start its slow work, and every step must answer within 15 s:
 *    a search that never ended froze the report, unseen, as the walk had moved on before the work began.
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
const HUGE = '999999999999999';
const found = [];
// The figure that alone makes a box's case absurd, by the box's id (the kinds in site/src/sense.ts).
const ABSURD = [
  [/rate/i, '300'], [/^years-in$|^cell-years-/, '99'], [/tenure$/, '0'], [/holiday$|moratorium$/, '2.5'],
  [/-count$|^(fld-floors|fld-basements|fld-workers)$/, '2.5'], [/growth/i, '500'], [/^fld-variablePct$|^cell-margin-/, '120'],
  [/^fld-cost-|-sales$|^fld-proj-est$|^cell-value-|^cell-wanted-|^(fld-fd-amount|fld-tl-amount|fld-amount)$|^loan-\d+-amount$/, '1'],
  [/^fld-cma-(?!name$|lender$|preparedBy$)|^fld-proj-last-|^cell-(profit|priorProfit|depreciation|itrTax|takeHome)-/, '1,00,00,00,00,00,000'],
];
const absurdOf = (id) => ABSURD.find(([re]) => re.test(id))?.[1];
const WORDS = ['1 crore 20 lakh', '1,50,000/-', '25 lakhs only'];

/** The words said at a box now: what its aria-describedby points to, or a line marked data-sense next to it. */
async function senseNear(page, id) {
  return page.evaluate((id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const pick = (n) => (n?.matches('[data-sense]') ? n : n?.querySelector('[data-sense]'));
    for (const d of (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)) {
      const s = pick(document.getElementById(d));
      if (s?.textContent.trim()) return s.textContent.trim();
    }
    let p = el.parentElement;
    for (let i = 0; i < 4 && p; i++, p = p.parentElement) {
      const s = [...p.querySelectorAll('[data-sense]')].find((x) => x.textContent.trim());
      if (s) return s.textContent.trim();
    }
    return '';
  }, id);
}
/** Whether a box, once left, says it could not read what was typed: the shared misread line (`data-fault`, COPY4) at it or beside it. */
const faultNear = (page, id) => page.evaluate((id) => {
  let p = document.getElementById(id)?.parentElement;
  for (let i = 0; i < 2 && p?.parentElement; i++) p = p.parentElement;
  return !!p?.querySelector('[data-fault]');
}, id);
/** Types into a box as a person does, without leaving it: `input` only, so nothing is committed. */
async function typeOnly(page, id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) return;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, [id, value]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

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

/** A step of the walk, given 15 s: a page whose work never ends answers nothing, and the walk would wait on it for ever. */
const FROZE = Symbol('froze');
async function within(step) {
  let t;
  try { return await Promise.race([step, new Promise((r) => { t = setTimeout(() => r(FROZE), 15000); })]); } finally { clearTimeout(t); }
}
/** Puts one figure in and judges the page; after the huge one its slow work is let start first (the longest wait before any is 250 ms). */
async function tryOne(page, id, value) {
  await put(page, id, value);
  if (value === HUGE) await page.waitForTimeout(300);
  return judge(page);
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
  await tap('fld-floors-2'); await page.fill('#fld-carpet', area);
  // The note waits until the typing rests (useRested, site/src/fields.tsx): given its moment, it must be said with the box still in hand.
  await page.waitForFunction(() => document.activeElement?.id === 'fld-carpet' && document.activeElement.getAttribute('aria-invalid') === 'true', null, { timeout: area === '500' ? 3000 : 1 }).catch(() => {});
  const sense = await senseNear(page, 'fld-carpet');
  if (area === '500' && !/Too small for 2 floors/.test(sense ?? '')) found.push(`/estimate/: G+1 on 500 sq ft is not said at the area box once it is typed ("${sense}")`);
  await page.press('#fld-carpet', 'Tab'); await tap('fld-bhk-2'); await next();
  // A box that says its figure is wrong holds the step once ("Carry on anyway"); a second tap carries on.
  if (!(await page.locator('label[for="fld-level-5"]').first().isVisible())) await next();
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
  // The Professional way asks the most boxes (the Simple way asks a part of them). The example lands on the answer, and the
  // desk keeps every step's boxes on the page, so each is tried from there and the answer must say a figure or a reason.
  const pro = page.getByTestId('mode-pro').first();
  if (await pro.isVisible().catch(() => false)) { await pro.click(); await page.waitForTimeout(300); }
  if (!(await loadExample(page))) { v('no worked example to start from'); await ctx.close(); continue; }
  for (const f of await judge(page)) v(`example in: ${f}`);
  let froze = false, tried = 0, said = 0, words = false, seen = 0;
  const boxes = await page.$$eval('main input[id]:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=file]):not([type=hidden])',
    (els) => els.map((e) => ({ id: e.id, value: e.value })));
  seen += boxes.length;
  for (const { id, value } of boxes) {
    for (const worst of WORST) {
      const faults = await within(tryOne(page, id, worst).catch((e) => { if (froze) return []; throw e; })); tried++;
      if (faults === FROZE) { v(`${id} = "${worst}": the page freezes on it or on the figure before`); froze = true; break; }
      for (const f of faults) v(`${id} = "${worst}": ${f}`);
    }
    if (froze) break;
    await put(page, id, value);
  }
  // EDGE2: the absurd figure is said at its box as it is typed.
  if (!froze) for (const { id, value } of boxes) {
    const absurd = absurdOf(id);
    if (absurd !== undefined) {
      await typeOnly(page, id, absurd);
      const t = await senseNear(page, id);
      if (t) said++; else v(`${id} typed "${absurd}": nothing said at the box`);
      await put(page, id, value);
    }
    if (!words && /^(fld-cost-|fld-cma-[a-z0-9]+-sales$|fld-proj-last-sales$|fld-tl-amount$|fld-amount$|loan-0-amount$|fld-fd-amount$|cell-value-)/.test(id)) {
      words = true;
      for (const w of WORDS) {
        await put(page, id, w);
        await page.evaluate((id) => document.getElementById(id)?.blur(), id);
        await page.waitForTimeout(80);
        if (await faultNear(page, id)) v(`${id} = "${w}": not read`);
      }
      await put(page, id, value);
    }
  }
  console.log(`${path}: ${seen} boxes, ${tried} inputs tried, ${said} absurd figures said at their box${words ? ', lakh and crore words read' : ''}`);
  if (path === '/estimate/') {
    const small = await estimateCase(page, BASE, '500');
    if (!/larger built-up area/.test(small)) v(`G+1 on 500 sq ft: the engine's reason is not said where the figure goes ("${small.slice(0, 120)}")`);
    const fix = page.locator('[data-testid="est-verdict"] [data-stop-fix]').first();
    if (!(await fix.count())) v('G+1 on 500 sq ft: no button to change the area');
    else { await fix.click(); await page.waitForTimeout(400); if (!(await page.locator('#fld-carpet').isVisible())) v('G+1 on 500 sq ft: the button does not open the area'); }
    const big = await estimateCase(page, BASE, '800');
    if (!/₹/.test(big)) v(`G+1 on 800 sq ft: no figure ("${big.slice(0, 120)}")`);
  }
  if (froze) { page.close({ runBeforeUnload: false }).catch(() => {}); continue; }
  await ctx.close();
}
server.close();
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
if (found.length) {
  console.error(`\nThe extreme-case walk found ${found.length}:`);
  for (const f of [...new Set(found)].slice(0, 200)) console.error(`- ${f}`);
  process.exit(1);
}
console.log('The extreme-case walk: every tool shows a figure or a reason.');
