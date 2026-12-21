import { chromium } from 'playwright';
const D = 'docs/reviews/SEO15/', B = 'http://localhost:4399';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = async (w, dark) => b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light' });
// Close-ups at 390: the chart and benchmarks, a failing case, and a table mid-swipe on the hotel and the dairy farm.
const crop = async (path, sel, out, dark, scroll) => {
  const p = await b.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  await p.goto(B + path, { waitUntil: 'networkidle' });
  const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded();
  if (scroll) { await el.evaluate((e) => { e.scrollLeft = 140; }); await p.waitForTimeout(700); }
  await p.evaluate(() => document.querySelectorAll('body *').forEach((h) => { const p = getComputedStyle(h).position; if ((p === 'fixed' || p === 'sticky') && !h.closest('table')) h.style.opacity = '0'; }));
  await p.waitForTimeout(300); await el.screenshot({ path: D + out, type: 'jpeg', quality: 80 }); await p.close();
};
await crop('/project-report/hotel/', '[aria-live=polite]', 'hotel-390-answer-light.jpg', false);
await crop('/project-report/hotel/?occupancyPct=42', '[aria-live=polite]', 'hotel-390-answer-miss-dark.jpg', true);
await crop('/project-report/hotel/', '[data-testid=room-table]', 'hotel-390-table-swiped.jpg', false, true);
await crop('/project-report/dairy-farm/', '[data-testid]:has(> table.pin-table)', 'dairy-390-table-swiped.jpg', false, true);
await crop('/project-report/poultry-farm/', '[data-testid]:has(> table.pin-table)', 'poultry-390-table-swiped-dark.jpg', true, true);
await b.close();
