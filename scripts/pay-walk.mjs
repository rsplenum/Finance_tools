/**
 * The payment walk (P1d): a paid paper bought on a phone, with the tab reloaded while the UPI app holds the screen, at
 * 390 and 1440 px, light and dark; then a payment the bank declines and one the buyer cancelled (UX-79). It drives the built site (PUBLIC_API_URL=https://api.test npm run build) against the
 * Worker itself, run in this process, with two stand-ins: Razorpay's API (orders and their payments, by its documented
 * shapes) and Razorpay's payment window, which is theirs and cannot run without their keys. The stand-in window says on
 * its face that it is one. No money moves and no key is read. Rahul reads its screenshots by eye; the same path is held
 * by tests/plan-flow.test.ts and worker/test/pay.test.ts. It is also the browser's test of UX-79, and ends with exit 1
 * when one of these fails: a buyer back from the UPI app lands at the downloads, the first step and "Where you left
 * off" never drawn (on the DSCR, the project report and the CMA); no "Pay and download" once the document is paid for;
 * a failed payment gives the pay button back at once; a payment the buyer cancelled gives it back after half a minute
 * and one question, and still opens the document if it lands late; a buyer who leaves Razorpay's window after approving
 * in the UPI app reads "Checking payment status…", then that the bank confirmed it (UX-83.0, UX-83.3); and the line that
 * names other borrowers' paid documents never stands under a paid one (UX-83.2).
 *
 * ORDERS1 (UX-84.5): the Worker writes to a real database here (worker/test/d1.ts over the real migrations), and step 5
 * is the phone that left no row on 23-12-2026: its browser sends Do Not Track and Global Privacy Control and its
 * beacon to /api/e is blocked. Its order is still in the orders table once, with "checkout started" and "paid", and
 * the same after two more reloads and five more checks. At the end of each width every order Razorpay's stand-in
 * opened is matched against the table: one row each, "paid" only where a payment was captured, and no "checkout" or
 * "paid" among the events the pages sent.
 *
 *   npm run pay-walk -- 390-dark        one width and scheme (four at once take a quarter of the time, each with its own PAY_WALK_OUT)
 *   npm run pay-walk                    screenshots and pay-walk.json to PAY_WALK_OUT (default: pay-walk/ under the temp folder)
 *
 * It prints, a width and scheme: the events the page sent in order, the orders the server counted, any line wider than
 * the screen, and each check that failed.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { RENEWAL } from '../site/src/cma/example.ts';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.env.PAY_WALK_OUT || join(tmpdir(), 'pay-walk'), API = 'https://api.test', SECRET = 'a-stand-in-secret';
const SEEDS = JSON.parse(await readFile(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8')), SEED = SEEDS.dscrExample;
// The CMA's own renewal example, which meets every benchmark: its report, and so its payment, opens only then (the desk's gate).
const typed = (n) => Math.round(n * 1e5).toLocaleString('en-IN'), cmaSeed = structuredClone(SEEDS.cmaK);
cmaSeed.s.figures = Object.fromEntries(['a1', 'a2', 'a3', 'est', 'proj'].map((y, i) => [y, { ...cmaSeed.s.figures[y], ...Object.fromEntries(Object.entries(RENEWAL.rows).map(([k, v]) => [k, typed(v[i])])) }]));
await mkdir(OUT, { recursive: true });

// The Worker as it ships, bundled to run here.
const made = join(tmpdir(), `pay-walk-worker-${process.pid}.mjs`);
await build({ entryPoints: [fileURLToPath(new URL('../worker/src/index.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', external: ['cloudflare:*'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" }, outfile: made, logLevel: 'error' });
const worker = (await import(`${made}?${Date.now()}`)).default;
// The tests' D1 over the real migrations, so the Worker's own SQL writes the orders and the events here (ORDERS1).
const madeDb = join(tmpdir(), `pay-walk-d1-${process.pid}.mjs`), MIGRATIONS = fileURLToPath(new URL('../worker/migrations', import.meta.url));
await build({ entryPoints: [fileURLToPath(new URL('../worker/test/d1.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: madeDb, logLevel: 'silent' });
const { d1 } = await import(`${madeDb}?${Date.now()}`);

// Razorpay's API, stood in for: an order, and the payments made against it.
const orders = new Map(), pays = new Map();
let n = 0;
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const u = String(input?.url ?? input);
  if (!u.startsWith('https://api.razorpay.com/')) return real(input, init);
  if (u.endsWith('/v1/orders') && init?.method === 'POST') { const b = JSON.parse(init.body), id = `order_standin${++n}`; orders.set(id, { id, ...b }); return Response.json({ id, ...b, status: 'created' }); }
  const list = /\/v1\/orders\/(\w+)\/payments$/.exec(u);
  if (list) return Response.json({ entity: 'collection', items: (pays.get(list[1]) ?? []).map((p) => ({ ...p, order_id: list[1], amount: orders.get(list[1])?.amount })) });
  const one = /\/v1\/orders\/(\w+)$/.exec(u);
  return one && orders.has(one[1]) ? Response.json({ ...orders.get(one[1]), status: pays.has(one[1]) ? 'attempted' : 'created' }) : new Response('{}', { status: 404 });
};

// Razorpay's window, stood in for and labelled so: the buyer pays in a UPI app (the bank quick or slow) or closes it.
const WINDOW = `window.Razorpay = function (o) {
  this.on = function () {};
  this.open = function () {
    var d = document.createElement('div');
    d.setAttribute('data-standin', '');
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:grid;place-items:end center;font:16px/1.4 system-ui';
    d.innerHTML = '<div role="dialog" aria-label="Stand-in payment window" style="background:#fff;color:#0f172a;width:min(100%,26rem);border-radius:16px 16px 0 0;padding:20px">'
      + '<p style="font-size:12px;margin:0 0 6px;color:#475569">Stand-in for Razorpay\\'s window · local test · no money moves</p>'
      + '<p style="font-weight:600;margin:0 0 2px">' + o.name + '</p><p style="margin:0 0 14px;color:#475569">' + o.description + ' · ₹' + (o.amount / 100).toLocaleString('en-IN') + '</p>'
      + '<button data-standin-pay style="display:block;width:100%;min-height:48px;border-radius:10px;border:0;background:#0f172a;color:#fff;font-size:16px">Pay by UPI app</button>'
      + '<button data-standin-close style="display:block;width:100%;min-height:44px;margin-top:8px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:16px">Close</button></div>';
    document.body.appendChild(d);
    d.querySelector('[data-standin-close]').onclick = function () { d.remove(); o.modal.ondismiss(); };
    d.querySelector('[data-standin-pay]').onclick = function () { window.__standinPaid(o.order_id); };
  };
};`;

const { BASE, server } = await serveDist();
const browser = await launch();
const report = [];

/**
 * Run in the page before its own scripts, on a load where a buyer comes back (the walk sets "walk:watch" first): every
 * frame, it notes a first step drawn where a reader could see it: the count of questions left or "Where you left off".
 */
const WATCH = () => {
  if (!localStorage.getItem('walk:watch')) return;
  window.__flash = [];
  const shown = (el) => !!el && el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().height > 0;
  const see = () => {
    if (document.body) {
      if (shown(document.querySelector('[data-testid="resume"]'))) window.__flash.push('Where you left off');
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (/questions? left/i.test(t.nodeValue) && shown(t.parentElement)) { window.__flash.push(t.nodeValue.trim()); break; }
    }
    requestAnimationFrame(see);
  };
  see();
};

const ONLY = process.argv.slice(2);
for (const [w, h] of [[390, 844], [1440, 900]]) for (const scheme of ['light', 'dark']) {
  if (ONLY.length && !ONLY.includes(`${w}-${scheme}`)) continue;
  const tag = `${w}-${scheme}`, sent = [], visits = [], wide = [], errors = [], fails = [];
  const env = { DB: d1(MIGRATIONS), KV: {}, EVENTS_LIMIT: { limit: async () => ({ success: true }) }, RAZORPAY_KEY_ID: 'rzp_test_standin', RAZORPAY_KEY_SECRET: SECRET, READ_ORIGINS: BASE };
  const atStart = new Set(orders.keys()), sql = (q, ...a) => env.DB.raw.prepare(q).all(...a);
  /** What a browser that asks not to be counted adds to every request. */
  const SHY = { dnt: '1', 'sec-gpc': '1' };
  let beacons = 0; // tries at /api/e from a browser that must send none
  const seed = structuredClone(SEED); seed.c.s.doc = { ...seed.c.s.doc, borrower: 'Sharma Traders' };
  const must = (ok, what) => { if (!ok) fails.push(what); };
  let lag = 0; // how long our server takes over /pay/status, so a state that lasts a moment can be seen
  /** A browser of its own: the built site, the Worker, the stand-in window. `bank()` is what the bank says of a payment made in it. */
  const open = async (bank, count = false, shy = false) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.route(`${API}/**`, async (route) => {
      const q = route.request(), path = new URL(q.url()).pathname;
      if (path === '/api/e') {
        if (count) try { const b = JSON.parse(q.postDataBuffer()?.toString('utf8') ?? '{}'); if (b.visit && !visits.includes(b.visit)) visits.push(b.visit); for (const e of b.ev ?? []) if (e.e === 'paper') sent.push(`${e.f} (page view ${visits.indexOf(b.visit) + 1})`); } catch { /* not a batch */ }
        // A content blocker's answer to the beacon; the page's own gate should not have tried at all.
        if (shy) { beacons++; return route.abort('blockedbyclient'); }
      }
      if (lag && path.endsWith('/pay/status')) await new Promise((ok) => setTimeout(ok, lag));
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), origin: BASE, ...(shy ? SHY : {}) }, body: q.method() === 'POST' ? q.postData() : undefined }), env);
      await route.fulfill({ status: r.status, headers: { ...Object.fromEntries(r.headers), 'access-control-allow-origin': BASE, 'access-control-allow-headers': 'content-type' }, body: await r.text() });
    });
    await ctx.route('https://checkout.razorpay.com/v1/checkout.js', (route) => route.fulfill({ contentType: 'text/javascript', body: WINDOW }));
    await ctx.addInitScript(([d, rep, cma]) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('worked:dscr', d); localStorage.setItem('draft:report:v1', rep); localStorage.setItem('draft:cma:v1', cma); localStorage.setItem('seeded', '1'); } }, [JSON.stringify(seed), JSON.stringify(SEEDS.reportExample), JSON.stringify(cmaSeed)]);
    await ctx.addInitScript(WATCH);
    if (shy) await ctx.addInitScript(() => { for (const [k, v] of [['doNotTrack', '1'], ['globalPrivacyControl', true]]) Object.defineProperty(Navigator.prototype, k, { get: () => v, configurable: true }); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.exposeFunction('__standinPaid', (order) => { pays.set(order, [...(pays.get(order) ?? []), { id: `pay_standin${++n}`, status: bank(), created_at: Math.floor(Date.now() / 1000) }]); });
    const shot = async (name, el) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) wide.push(`${name}: ${over}px`);
      // The notepad hides its own overflow, so the page's width never shows a line run off it: its foot is measured by itself.
      const past = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.pad-foot')].filter((f) => f.getClientRects().length).map((f) => f.scrollWidth - f.clientWidth)));
      if (past > 0) wide.push(`${name}, the files: ${past}px`);
      if (el) await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(OUT, `${tag}-${name}.png`) });
    };
    /** A first visit: "Carry on" with the kept answers, then the last step and its statement. */
    const toEnd = async () => {
      const go = page.getByTestId('resume-go');
      await go.waitFor({ timeout: 8000 }).catch(() => {});
      if (await go.count() && await go.first().isVisible()) { await go.first().click(); await page.waitForTimeout(400); }
      await page.evaluate(() => { for (const x of ['dscr-bar-answer', 'dscr-head-answer']) { const b = document.querySelector(`[data-testid="${x}"]`); if (b) { b.click(); return; } } });
      await page.waitForTimeout(500);
      // The downloads stand in the officer's notepad, on its Report page: over the screen on a phone.
      // A buyer back from a payment stands there already, with nothing to tap.
      if (!await page.locator('[data-pay-at]').first().isVisible().catch(() => false)) await page.getByTestId('dscr-peek').click({ timeout: 8000 });
      await page.waitForTimeout(400);
    };
    /** The phone's reload, the UPI app having held the screen. */
    const reload = async () => { await page.evaluate(() => localStorage.setItem('walk:watch', '1')); await page.reload({ waitUntil: 'networkidle' }); };
    /**
     * UX-79.1a, after a load: the cover is off, the downloads stand in the screen with nothing tapped, and neither the
     * count of questions left nor "Where you left off" was drawn in any frame on the way.
     */
    const landed = async (where) => {
      await page.waitForFunction(() => !document.documentElement.hasAttribute('data-pay-back'), undefined, { timeout: 8000 }).catch(() => must(false, `${where}: the cover stayed on`));
      await page.waitForTimeout(700);
      const at = await page.evaluate(() => {
        const el = [...document.querySelectorAll('[data-pay-at]')].find((x) => x.offsetParent !== null), r = el?.getBoundingClientRect();
        const card = document.querySelector('[data-testid="resume"]');
        return { there: !!el, inView: !!r && r.bottom > 0 && r.top < innerHeight, top: r ? Math.round(r.top) : null, card: !!card && card.checkVisibility({ visibilityProperty: true }), flash: [...new Set(window.__flash ?? ['not watched'])] };
      });
      must(at.there && at.inView, `${where}: the downloads are not in the screen (top ${at.top})`);
      must(!at.card, `${where}: "Where you left off" shows`);
      must(!at.flash.length, `${where}: the first step was drawn on the way: ${at.flash.join(' | ')}`);
      await page.evaluate(() => localStorage.removeItem('walk:watch'));
    };
    const says = () => page.evaluate(() => document.body.innerText);
    return { ctx, page, shot, toEnd, reload, landed, says };
  };

  // 1. Paid in the UPI app, the bank slow, the tab reloaded on the way back.
  let slow = 'created';
  const a = await open(() => slow, true), { page } = a;
  await page.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await a.toEnd();
  const gate = page.getByTestId('pay');
  await gate.waitFor({ timeout: 8000 });
  must(/Pay/.test(await gate.innerText()) && !(await page.getByTestId('paid').count()), 'the gate shut: it does not ask for the payment, or the downloads are open beside it');
  await a.shot('1-gate', gate);
  // The free preview is the notepad's own pages, already in view over the gate: a buyer looks at it there.
  await page.getByTestId('pay-button').click();
  await page.locator('[data-standin]').waitFor();
  await a.shot('2-window');
  await page.locator('[data-standin-pay]').click();
  await page.waitForTimeout(200);
  // The UPI app takes the screen first: the tab goes hidden, which is when the page sends what it has counted so far.
  const batch = page.waitForRequest((q) => new URL(q.url()).pathname === '/api/e', { timeout: 5000 });
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await batch;
  // Back, the tab reloaded: the buyer stands at the downloads, where the payment waits. Nothing is tapped.
  await a.reload();
  await a.landed('back, the bank slow');
  const wait = page.getByTestId('pay-wait');
  await wait.waitFor({ timeout: 8000 });
  await page.getByTestId('pay-wait').filter({ hasText: /bank/i }).waitFor({ timeout: 8000 });
  must(!await page.getByTestId('pay-button').isVisible().catch(() => false), 'waiting: the pay button shows');
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(OUT, `${tag}-3-back-waiting.png`) });
  const before = orders.size;
  // The bank confirms. Nothing is tapped: the page looks again by itself and opens the document.
  slow = 'captured'; for (const p of pays.values()) for (const x of p) x.status = 'captured';
  const paid = page.getByTestId('paid');
  await paid.waitFor({ timeout: 40_000 });
  must(!/Pay and download/.test(await a.says()), 'paid: the page still says "Pay and download"');
  { const t = await page.getByTestId('dscr-format').innerText(); must(/PDF/.test(t) && /Excel/.test(t) && /Word/.test(t), 'paid: the three downloads are not offered'); }
  await a.shot('4-open', paid);
  // The three files, taken clean; then the PDF again, and the page reloaded: one sale, one download, no second order.
  const files = [];
  for (const kind of ['pdf', 'xlsx', 'docx', 'pdf']) { await page.getByTestId('dscr-format').selectOption(kind); const dl = page.waitForEvent('download', { timeout: 8000 }); await page.getByTestId(`download-${kind}`).first().click(); const got = await dl; files.push(got.suggestedFilename()); await got.cancel().catch(() => {}); }
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.reload();
  await a.landed('reloaded just after paying');
  await paid.waitFor({ timeout: 8000 });
  must(!/Pay and download/.test(await a.says()), 'paid and reloaded: the page says "Pay and download"');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(600);
  const more = orders.size - before;
  must(more === 0, `${more} more order(s) after the first`);
  // The same return on the other two paid tools, a payment begun a moment ago in this browser: their downloads, not their first step.
  for (const [path, tool] of [['/project-report/', 'report'], ['/cma/', 'cma']]) {
    await page.evaluate(([k]) => localStorage.setItem(k, JSON.stringify([{ order: 'order_none', paper: 'another business', name: 'Another business', at: Date.now() }])), [`pay:${tool}:open`]);
    await page.evaluate(() => localStorage.setItem('walk:watch', '1'));
    await page.goto(`${BASE}${path}?pay=on`, { waitUntil: 'networkidle' });
    await a.landed(`back on ${path}`);
  }
  // The tab goes away: the page sends the rest of what it counted, and the walk waits for it rather than race the close.
  const last = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/e', { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await last;
  await a.ctx.close();

  // 2. The bank confirmed while the buyer was in the UPI app: they land on the files. On another step, the payment's
  //    note has one button back to them.
  const b = await open(() => 'captured'), p2 = b.page;
  await p2.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await b.toEnd();
  await p2.getByTestId('pay-button').click();
  await p2.locator('[data-standin-pay]').click();
  await p2.waitForTimeout(200);
  await b.reload();
  await b.landed('back, the bank quick');
  await p2.getByTestId('paid').waitFor({ timeout: 8000 });
  must(!/Pay and download/.test(await b.says()), 'back and paid: the page says "Pay and download"');
  await p2.waitForTimeout(250);
  await p2.screenshot({ path: join(OUT, `${tag}-5-back-received.png`) });
  await p2.evaluate(() => { for (const x of ['dscr-bar-who', 'dscr-head-who']) { const el = document.querySelector(`[data-testid="${x}"]`); if (el) { el.click(); return; } } });
  // Over the screen on a phone, the notepad is closed first; beside the step on a desktop, the files are still in view and no note is needed.
  const shut = p2.getByTestId('officer-close').first(); if (await shut.isVisible().catch(() => false)) await shut.click();
  await p2.waitForTimeout(400);
  const openIt = p2.getByTestId('pay-return-open'), beside = await p2.getByTestId('paid').isVisible().catch(() => false);
  if (!beside) await openIt.waitFor({ timeout: 8000 }).catch(() => must(false, 'on another step: no "Open downloads" in the payment\'s note'));
  if (await openIt.count()) {
    await b.shot('6-other-step', p2.getByTestId('pay-return'));
    await openIt.click();
    await p2.waitForTimeout(900);
    must(await p2.getByTestId('paid').isVisible() && await p2.getByTestId('paid').evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }), '"Open downloads" did not bring the files into the screen');
  }
  await b.ctx.close();

  // 3. The bank declines; then a payment the buyer cancelled in the UPI app, which Razorpay still lists as begun.
  let bank = 'failed';
  const c = await open(() => bank), p3 = c.page;
  await p3.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await c.toEnd();
  await p3.getByTestId('pay-button').click();
  await p3.locator('[data-standin-pay]').click();
  await p3.waitForTimeout(200);
  const t0 = Date.now();
  await c.reload();
  await c.landed('back, the payment failed');
  await p3.getByTestId('pay-failed').waitFor({ timeout: 8000 }).catch(() => must(false, 'failed: no note at the gate'));
  must(await p3.getByTestId('pay-button').isVisible().catch(() => false), 'failed: the pay button is not back');
  must(!await p3.getByTestId('pay-wait').isVisible().catch(() => false), 'failed: the gate still waits');
  must(Date.now() - t0 < 15_000, 'failed: the pay button took over 15 seconds');
  await p3.waitForTimeout(250);
  await p3.screenshot({ path: join(OUT, `${tag}-7-failed.png`) });
  // Pay again, at once. This time the buyer backs out in the UPI app, and the tab reloads.
  bank = 'created';
  const had = orders.size;
  await p3.getByTestId('pay-button').click();
  await p3.locator('[data-standin-pay]').click();
  await p3.waitForTimeout(200);
  must(orders.size === had + 1, 'failed: Pay opened no new order');
  await c.reload();
  await c.landed('back, the payment cancelled');
  await p3.getByTestId('pay-wait').waitFor({ timeout: 8000 });
  must(!await p3.getByTestId('pay-button').isVisible().catch(() => false), 'cancelled: the pay button shows while the payment waits');
  must(!await p3.getByTestId('pay-cancelled').isVisible().catch(() => false), 'cancelled: the way out shows at once');
  // Half a minute on, the quiet way out; one question; then the pay button.
  const out = p3.getByTestId('pay-cancelled');
  await out.waitFor({ timeout: 40_000 }).catch(() => must(false, 'cancelled: no way out after half a minute'));
  if (await out.count()) {
    await c.shot('8-cancelled', p3.getByTestId('pay-wait'));
    await out.click();
    await p3.getByTestId('pay-sure').waitFor({ timeout: 4000 });
    await c.shot('9-cancelled-sure', p3.getByTestId('pay-wait'));
    await p3.getByTestId('pay-yes').click();
    await p3.getByTestId('pay-button').waitFor({ timeout: 4000 }).catch(() => must(false, 'cancelled: the pay button is not back'));
    must(!await p3.getByTestId('pay-wait').isVisible().catch(() => false), 'cancelled: the gate still waits');
    // They had approved it after all, and the bank confirms: the next tap opens the document, with no new order.
    const now = orders.size;
    for (const p of pays.values()) for (const x of p) if (x.status === 'created') x.status = 'captured';
    await p3.getByTestId('pay-button').click();
    await p3.getByTestId('paid').waitFor({ timeout: 8000 }).catch(() => must(false, 'cancelled, then confirmed late: the document did not open'));
    must(orders.size === now, 'cancelled, then confirmed late: a new order was opened');
  }
  await c.ctx.close();

  // 4. Rahul's payment of 23-12-2026 (UX-83.0, UX-83.3): approved in the UPI app while Razorpay's window gave up, and
  //    the buyer left the window. The gate says it is checking, never "Opening the payment…"; the bank holds a captured
  //    payment, so the document opens, with a line that says the bank confirmed it.
  const d = await open(() => 'captured'), p4 = d.page;
  await p4.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await d.toEnd();
  await p4.getByTestId('pay-button').click();
  await p4.locator('[data-standin-pay]').click();
  await p4.waitForTimeout(200);
  lag = 2500;
  await p4.locator('[data-standin-close]').click();
  await p4.locator('[data-testid="pay-button"][data-checking]').waitFor({ timeout: 1500 }).catch(() => must(false, 'left the window: the button does not say it is checking'));
  const reads = await p4.getByTestId('pay-button').innerText().catch(() => '');
  must(/Checking payment status/.test(reads), `left the window: the button reads "${reads}"`);
  must(!/Opening the payment/.test(await d.says()), 'left the window: the page still says "Opening the payment"');
  must(!await p4.getByTestId('pay-wait').isVisible().catch(() => false), 'left the window: the wait panel shows over the check');
  await d.shot('10-exit-checking', p4.getByTestId('pay'));
  await p4.getByTestId('confirmed').waitFor({ timeout: 8000 }).catch(() => must(false, 'left the window, the bank had the payment: no line says it was confirmed'));
  lag = 0;
  must(await p4.getByTestId('paid').isVisible().catch(() => false), 'left the window, the bank had the payment: the document did not open');
  await d.shot('11-exit-confirmed', p4.getByTestId('confirmed'));
  // A second borrower's document paid for in this browser: under "Paid for Sharma Traders" no line names the other.
  await p4.evaluate(() => { const l = JSON.parse(localStorage.getItem('pay:dscr') ?? '[]'); localStorage.setItem('pay:dscr', JSON.stringify([...l, { ...l[0], paper: 'verma stores', name: 'Verma Stores' }])); });
  await p4.reload({ waitUntil: 'networkidle' });
  await d.toEnd();
  await p4.getByTestId('paid').waitFor({ timeout: 8000 }).catch(() => must(false, 'two borrowers: the paid document did not open after a reload'));
  must(!await p4.getByTestId('paid-others').isVisible().catch(() => false), 'two borrowers: the other borrower is named under a paid document');
  must(!await p4.getByTestId('confirmed').isVisible().catch(() => false), 'two borrowers: "confirmed by your bank" shows again after a reload');
  await d.shot('12-two-paid', p4.getByTestId('paid'));
  // A third borrower, unpaid: the gate names both paid documents.
  await p4.evaluate(() => { const k = 'worked:dscr', s = JSON.parse(localStorage.getItem(k)); s.c.s.doc = { ...s.c.s.doc, borrower: 'Gupta Agencies' }; localStorage.setItem(k, JSON.stringify(s)); });
  await p4.reload({ waitUntil: 'networkidle' });
  await d.toEnd();
  await p4.getByTestId('pay-button').waitFor({ timeout: 8000 }).catch(() => must(false, 'a third borrower: no pay button'));
  const named = await p4.getByTestId('paid-others').innerText().catch(() => '');
  must(/Sharma Traders/.test(named) && /Verma Stores/.test(named), `a third borrower: the gate names "${named}"`);
  await d.shot('13-third-unpaid', p4.getByTestId('pay'));
  await d.ctx.close();

  // 5. ORDERS1 (UX-84.5): the phone that left no row on 23-12-2026. Its browser sends Do Not Track and Global Privacy
  //    Control, and its beacon is blocked. The order and its payment are counted all the same, once, and stay one row
  //    through two more reloads and five more checks of the same order.
  const e = await open(() => 'captured', false, true), p5 = e.page, had5 = new Set(orders.keys());
  await p5.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await e.toEnd();
  must(await p5.evaluate(() => navigator.doNotTrack === '1' && navigator.globalPrivacyControl === true), 'private browser: the page does not see Do Not Track and Global Privacy Control');
  await p5.getByTestId('pay-button').click();
  await p5.locator('[data-standin-pay]').click();
  await p5.waitForTimeout(200);
  await e.reload();
  await e.landed('private browser, back from the UPI app');
  await p5.getByTestId('paid').waitFor({ timeout: 8000 }).catch(() => must(false, 'private browser: the document did not open'));
  const mine = [...orders.keys()].filter((k) => !had5.has(k)), row = () => JSON.stringify(sql('SELECT * FROM orders WHERE order_id = ?', mine[0] ?? ''));
  const first = row(), one = JSON.parse(first)[0];
  must(mine.length === 1, `private browser: ${mine.length} orders opened, not one`);
  must(JSON.parse(first).length === 1 && one?.tool === 'dscr' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(one?.started ?? '') && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(one?.paid ?? ''), `private browser: the server's row for the order is ${first}`);
  for (const again of [1, 2]) {
    await e.reload();
    await p5.getByTestId('paid').waitFor({ timeout: 8000 }).catch(() => must(false, `private browser, reload ${again}: the paid document did not open`));
  }
  for (let i = 0; i < 5; i++) await worker.fetch(new Request(`${API}/api/pay/status`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, ...SHY }, body: JSON.stringify({ tool: 'dscr', order: mine[0] }) }), env);
  must(row() === first, `private browser: the order's row changed after reloads and checks: ${row()}`);
  must(beacons === 0, `private browser: the page tried its beacon ${beacons} time(s) under Do Not Track`);
  await e.ctx.close();

  // Every order of this width, against what the server wrote: one row each, paid only where a payment was captured.
  const opened = [...orders.keys()].filter((k) => !atStart.has(k)), table = sql('SELECT order_id, started, paid FROM orders');
  const captured = opened.filter((o) => (pays.get(o) ?? []).some((p) => p.status === 'captured'));
  must(table.length === opened.length && opened.every((o) => table.filter((r) => r.order_id === o && r.started).length === 1), `orders: ${opened.length} opened, ${table.length} row(s) on the server`);
  must(table.filter((r) => r.paid).map((r) => r.order_id).sort().join() === captured.sort().join(), `orders: ${captured.length} captured, ${table.filter((r) => r.paid).length} marked paid on the server`);
  const stray = sql(`SELECT name FROM events WHERE kind = 'paper' AND (name LIKE 'checkout-%' OR name LIKE 'paid-%')`);
  must(stray.length === 0, `events: a page's own ${stray.map((r) => r.name).join(', ')} was stored`);
  const counted = { opened: table.length, paid: table.filter((r) => r.paid).length, fromPrivateBrowser: JSON.parse(first), events: sql(`SELECT name, COUNT(DISTINCT visit) n FROM events WHERE kind = 'paper' GROUP BY name`) };
  report.push({ tag, funnel: sent, server: counted, files, orders: more === 0 ? 'no second order' : `${more} more order(s)`, wide, errors, fails });
}
await browser.close(); server.close();
await writeFile(join(OUT, 'pay-walk.json'), JSON.stringify(report, null, 2));
for (const r of report) console.log(r.tag, '| funnel:', r.funnel.join(' → ') || 'none', '| server: orders', r.server.opened, 'paid', r.server.paid, '| files:', r.files.join(', '), '|', r.orders, '| wide:', r.wide.join(', ') || 'none', '| errors:', r.errors.length ? r.errors.join('; ').slice(0, 200) : 'none', '| failed:', r.fails.join('; ') || 'none');
console.log(`screenshots: ${OUT}`);
if (report.some((r) => r.fails.length || r.errors.length || r.wide.length)) process.exit(1);
