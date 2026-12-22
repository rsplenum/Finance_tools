/**
 * The payment walk (P1d): a paid paper bought on a phone, with the tab reloaded while the UPI app holds the screen, at
 * 390 and 1440 px, light and dark. It drives the built site (PUBLIC_API_URL=https://api.test npm run build) against the
 * Worker itself, run in this process, with two stand-ins: Razorpay's API (orders and their payments, by its documented
 * shapes) and Razorpay's payment window, which is theirs and cannot run without their keys. The stand-in window says on
 * its face that it is one. No money moves and no key is read. It is a tool, not a gate (D-TECH-141): Rahul reads its
 * screenshots by eye; the same path is held by tests/plan-flow.test.ts and worker/test/pay.test.ts.
 *
 *   npm run pay-walk                    screenshots and pay-walk.json to PAY_WALK_OUT (default: pay-walk/ under the temp folder)
 *
 * It prints, a width and scheme: the funnel's events in the order the page sent them, and any line wider than the screen.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.env.PAY_WALK_OUT || join(tmpdir(), 'pay-walk'), API = 'https://api.test', SECRET = 'a-stand-in-secret';
const SEED = JSON.parse(await readFile(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8')).dscrExample;
await mkdir(OUT, { recursive: true });

// The Worker as it ships, bundled to run here.
const made = join(tmpdir(), `pay-walk-worker-${process.pid}.mjs`);
await build({ entryPoints: [fileURLToPath(new URL('../worker/src/index.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', external: ['cloudflare:*'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" }, outfile: made, logLevel: 'error' });
const worker = (await import(`${made}?${Date.now()}`)).default;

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
for (const [w, h] of [[390, 844], [1440, 900]]) for (const scheme of ['light', 'dark']) {
  const tag = `${w}-${scheme}`, sent = [], visits = [], wide = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
  const env = { DB: {}, KV: {}, RAZORPAY_KEY_ID: 'rzp_test_standin', RAZORPAY_KEY_SECRET: SECRET, READ_ORIGINS: BASE };
  await ctx.route(`${API}/**`, async (route) => {
    const q = route.request(), path = new URL(q.url()).pathname;
    if (path === '/api/e') { try { const b = JSON.parse(q.postDataBuffer()?.toString('utf8') ?? '{}'); if (b.visit && !visits.includes(b.visit)) visits.push(b.visit); for (const e of b.ev ?? []) if (e.e === 'paper') sent.push(`${e.f} (page view ${visits.indexOf(b.visit) + 1})`); } catch { /* not a batch */ } return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': BASE } }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), origin: BASE }, body: q.method() === 'POST' ? q.postData() : undefined }), env);
    await route.fulfill({ status: r.status, headers: { ...Object.fromEntries(r.headers), 'access-control-allow-origin': BASE, 'access-control-allow-headers': 'content-type' }, body: await r.text() });
  });
  await ctx.route('https://checkout.razorpay.com/v1/checkout.js', (route) => route.fulfill({ contentType: 'text/javascript', body: WINDOW }));
  const seed = structuredClone(SEED); seed.c.s.doc = { ...seed.c.s.doc, borrower: 'Sharma Traders' };
  await ctx.addInitScript(([d]) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('worked:dscr', d); localStorage.setItem('seeded', '1'); } }, [JSON.stringify(seed)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  // The bank's answer is set from here: "created" while it is slow, "captured" once it confirms.
  await page.exposeFunction('__standinPaid', (order) => { pays.set(order, [{ id: `pay_standin${++n}`, status: 'created', created_at: Math.floor(Date.now() / 1000) }]); });
  const confirm = () => { for (const p of pays.values()) p[0].status = 'captured'; };
  const shot = async (name, el) => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) wide.push(`${name}: ${over}px`);
    if (el) await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT, `${tag}-${name}.png`) });
  };
  const toEnd = async () => {
    const go = page.getByTestId('resume-go');
    await go.waitFor({ timeout: 8000 }).catch(() => {});
    if (await go.count() && await go.first().isVisible()) { await go.first().click(); await page.waitForTimeout(400); }
    await page.evaluate(() => { for (const x of ['dscr-bar-answer', 'dscr-head-answer']) { const b = document.querySelector(`[data-testid="${x}"]`); if (b) { b.click(); return; } } });
    await page.waitForTimeout(500);
  };

  await page.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  await toEnd();
  const gate = page.getByTestId('pay');
  await gate.waitFor({ timeout: 8000 });
  await shot('1-gate', gate);
  // The free preview is looked at first, as a buyer would (a new tab; closed again).
  const peek = page.waitForEvent('popup', { timeout: 4000 }).catch(() => undefined);
  await page.getByTestId('pay-preview').click();
  await (await peek)?.close().catch(() => {});
  await page.getByTestId('pay-button').click();
  await page.locator('[data-standin]').waitFor();
  await shot('2-window');
  // Paid in the UPI app. The bank is slow, and the browser reloads the tab on the way back: the page's handler never runs.
  await page.locator('[data-standin-pay]').click();
  await page.waitForTimeout(200);
  // The UPI app takes the screen first: the tab goes hidden, which is when the page sends what it has counted so far.
  const batch = page.waitForRequest((q) => new URL(q.url()).pathname === '/api/e', { timeout: 5000 });
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await batch;
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('pay-return').waitFor({ timeout: 8000 });
  await page.getByTestId('pay-return-wait').filter({ hasText: /bank/i }).waitFor({ timeout: 8000 });
  await shot('3-back-waiting', page.getByTestId('pay-return'));
  await toEnd();
  const wait = page.getByTestId('pay-wait');
  await wait.waitFor({ timeout: 8000 });
  await shot('4-gate-waiting', wait);
  const before = orders.size;
  // The bank confirms. Nothing is tapped: the page looks again by itself and opens the paper.
  confirm();
  const paid = page.getByTestId('paid');
  await paid.waitFor({ timeout: 40_000 });
  await shot('5-open', paid);
  // The three files, taken clean; then the PDF again, and the page reloaded: one sale, one download, no second order.
  const files = [];
  for (const kind of ['pdf', 'xlsx', 'docx', 'pdf']) { const dl = page.waitForEvent('download', { timeout: 8000 }); await page.getByTestId(`download-${kind}`).first().click(); const got = await dl; files.push(got.suggestedFilename()); await got.cancel().catch(() => {}); }
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.reload({ waitUntil: 'networkidle' });
  await toEnd();
  await paid.waitFor({ timeout: 8000 });
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(600);
  report.push({ tag, funnel: sent, files, orders: orders.size - before === 0 ? 'no second order' : `${orders.size - before} more order(s)`, wide, errors });
  await ctx.close();

  // The other return: the bank confirmed while the buyer was in the UPI app. The page says so where it reopens.
  const again = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
  await again.route(`${API}/**`, async (route) => {
    const q = route.request(), path = new URL(q.url()).pathname;
    if (path === '/api/e') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': BASE } });
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), origin: BASE }, body: q.method() === 'POST' ? q.postData() : undefined }), env);
    await route.fulfill({ status: r.status, headers: { ...Object.fromEntries(r.headers), 'access-control-allow-origin': BASE, 'access-control-allow-headers': 'content-type' }, body: await r.text() });
  });
  await again.route('https://checkout.razorpay.com/v1/checkout.js', (route) => route.fulfill({ contentType: 'text/javascript', body: WINDOW }));
  await again.addInitScript(([d]) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('worked:dscr', d); localStorage.setItem('seeded', '1'); } }, [JSON.stringify(seed)]);
  const p2 = await again.newPage();
  await p2.exposeFunction('__standinPaid', (order) => { pays.set(order, [{ id: `pay_standin${++n}`, status: 'captured', created_at: Math.floor(Date.now() / 1000) }]); });
  await p2.goto(`${BASE}/dscr/?pay=on`, { waitUntil: 'networkidle' });
  const go = p2.getByTestId('resume-go');
  await go.waitFor({ timeout: 8000 }).catch(() => {});
  if (await go.count() && await go.first().isVisible()) await go.first().click();
  await p2.waitForTimeout(400);
  await p2.evaluate(() => { for (const x of ['dscr-bar-answer', 'dscr-head-answer']) { const b = document.querySelector(`[data-testid="${x}"]`); if (b) { b.click(); return; } } });
  await p2.getByTestId('pay-button').click();
  await p2.locator('[data-standin-pay]').click();
  await p2.waitForTimeout(200);
  await p2.reload({ waitUntil: 'networkidle' });
  await p2.getByTestId('pay-return-done').waitFor({ timeout: 8000 });
  await p2.getByTestId('pay-return').scrollIntoViewIfNeeded();
  await p2.waitForTimeout(250);
  await p2.screenshot({ path: join(OUT, `${tag}-6-back-received.png`) });
  await again.close();
}
await browser.close(); server.close();
await writeFile(join(OUT, 'pay-walk.json'), JSON.stringify(report, null, 2));
for (const r of report) console.log(r.tag, '| funnel:', r.funnel.join(' → ') || 'none', '| files:', r.files.join(', '), '|', r.orders, '| wide:', r.wide.join(', ') || 'none', '| errors:', r.errors.length ? r.errors.join('; ').slice(0, 200) : 'none');
console.log(`screenshots: ${OUT}`);
