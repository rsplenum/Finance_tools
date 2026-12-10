/**
 * MEND1d's check on the projections, at 390 px dark and 1440 px light: case Q (Rahul's fictional firm, not audited,
 * tests/proj-cases.ts) through the page, then the check under the answer.
 * `SHOOT_OUT=<dir> node scripts/mend1d-shots.mjs` after `npm run build`; the fixed bars hidden.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { leave, openAt, projectionsP } from './design-checks.mjs';

const out = process.env.SHOOT_OUT ? pathToFileURL(resolve(process.env.SHOOT_OUT) + '/') : new URL('../docs/rows/mend1d/', import.meta.url);
mkdirSync(out, { recursive: true });
const Q = { wcInterest: 580000, tax: 307500, drawings: 645750, capital: 500000, reserves: 300000, promoterLoans: 200000, bankWc: 5800000, cash: 500000 };
const QB = { sales: 18500000, otherIncome: 45000, materials: 12025000, otherDirect: 1850000, employees: 1300000, sga: 950000,
  depreciation: 700000, wcInterest: 540000, tlInterest: 280000, tax: 225000, drawings: 472500, capital: 500000, reserves: 23250,
  promoterLoans: 200000, termLoans: 2800000, tlDue12: 400000, bankWc: 5400000, creditors: 2000000, otherCl: 380000, netBlock: 4000000,
  nonCurrent: 100000, stock: 3100000, debtors: 3300000, cash: 53250, otherCa: 750000 };
const { BASE, server } = await serveDist();
const browser = await launch();
const shoot = async (page, name, sel) => {
  await page.addStyleTag({ content: '[data-dock], .fixed { visibility: hidden !important; }' });
  const box = await page.evaluate((s) => { const a = document.querySelector(s)?.getBoundingClientRect(); return a && { y: a.top + scrollY, h: Math.min(7000, a.bottom - a.top) }; }, sel);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.screenshot({ path: new URL(name, out).pathname, type: 'jpeg', quality: 78, fullPage: true,
    ...(box ? { clip: { x: 0, y: Math.max(0, box.y - 40), width: page.viewportSize().width, height: box.h + 80 } } : {}) });
  console.log('shot', name, over > 0 ? `OVERFLOWS by ${over}px` : '');
};
try {
  for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + '/projections/', { width: size, scheme });
    try {
      await projectionsP(page, leave);
      await page.getByText('Not audited yet', { exact: true }).click();
      for (const [h, x] of Object.entries(QB)) await leave(page, `#fld-proj-before-${h}`, String(x));
      for (const [h, x] of Object.entries(Q)) await leave(page, `#fld-proj-last-${h}`, String(x));
      await leave(page, '#fld-proj-est', '');
      await page.getByText('Partnership firm or LLP', { exact: true }).click();
      await page.getByTestId('proj-fixes').waitFor({ timeout: 10000 }); await page.waitForTimeout(800);
      await shoot(page, `check-${w}.jpg`, '[data-testid="proj-fixes"]');
      await page.getByTestId('use-capitalIn').click(); await page.waitForTimeout(800);
      await shoot(page, `rail-${w}.jpg`, '[data-rail-col]');
    } catch (e) { console.log('FAILED', w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
