/**
 * REV43d's before and after: the CMA's "Make it viable" sliders on fictional case M (the site check's cma-7, worked by
 * hand in tests/cma-plan.test.ts), with 10 L as the promoters' most, at 390 px dark and 1440 px light.
 * `node scripts/rev43d-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt, leave } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/rev43d/after';
mkdirSync(out, { recursive: true });
const M = { sales: [150, 165, 180, 200, 240], otherIncome: [0, 0, 0, 0, 0], materials: [103, 114, 126, 140, 170], otherDirect: [15, 17, 18, 20, 25],
  employees: [9, 10, 11, 12, 14], sga: [6, 7, 7, 8, 10], depreciation: [5, 5, 5, 5, 5], wcInterest: [7.5, 8, 8.5, 9, 12.5], tlInterest: [4.5, 4, 3.5, 3, 2.5],
  tax: [0, 0, 0.25, 0.75, 0.25], drawings: [0, 0, 0.75, 1.25, 0.75], capital: [20, 20, 20, 20, 20], reserves: [4, 4, 4, 5, 5], promoterLoans: [10, 10, 10, 10, 10],
  termLoans: [36, 32, 28, 24, 20], tlDue12: [4, 4, 4, 4, 4], bankWc: [55, 60, 65, 70, 80], creditors: [24, 26, 28, 30, 34], otherCl: [2, 2, 2, 2, 2],
  netBlock: [55, 50, 45, 40, 35], nonCurrent: [10, 10, 10, 10, 10], stock: [32, 35, 38, 40, 48], debtors: [24, 26, 28, 30, 36], cash: [3, 3, 3, 3, 2], otherCa: [27, 30, 33, 38, 40] };
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['1440', { width: 1440, height: 900 }, 'light'], ['390', { width: 390, height: 844 }, 'dark']]) {
    const { ctx, page } = await openAt(browser, BASE + '/cma/', { width: size, scheme });
    try {
      await page.getByTestId('report').waitFor();
      if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') await page.getByTestId('mode-pro').click();
      await page.locator('[data-testid="report"][data-mode="pro"]').waitFor();
      for (const [i, y] of ['a1', 'a2', 'a3', 'est', 'proj'].entries()) for (const [h, xs] of Object.entries(M)) await leave(page, `#fld-cma-${y}-${h}`, `${xs[i]} L`);
      await leave(page, 'field=Limit you have today, from all banks', '60 L');
      await page.locator('field=A fresh or enhanced limit…').check();
      await leave(page, 'field=Collateral’s market value (0 if none)', '0');
      await page.getByTestId('cma-head-check').click();
      await page.getByTestId('cma-to-viable').click();
      const desk = page.locator('.fader-desk, [data-testid="cma-plan"] ul:has([data-testid^="cma-lever-"])').first();
      const shoot = async (name) => {
        await desk.evaluate((e) => { document.activeElement?.blur(); const r = e.getBoundingClientRect(); scrollBy(0, r.top - 140); });
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/${name}-${w}.png` });
        console.log(name, w, JSON.stringify(await desk.evaluate((e) => { const r = e.getBoundingClientRect(), cols = [...e.querySelectorAll('.fader')];
          return { levers: cols.length || e.querySelectorAll('[data-testid^="cma-lever-"]').length, top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), vh: innerHeight, width: Math.round(r.width),
            over: cols.flatMap((c) => [...c.querySelectorAll('.fader-val,.fader-name')].filter((t) => t.scrollWidth > c.clientWidth + 1).map((t) => t.textContent)) }; })));
      };
      await page.waitForTimeout(800);
      await shoot('misses');
      await leave(page, 'field=The most the promoters can bring as capital, if known', '10 L');
      await page.waitForTimeout(800);
      await shoot('sliders');
      // The whole plan as one tall picture: the steps, the verdict, the checks and the sliders together.
      await page.getByTestId('cma-plan').screenshot({ path: `${out}/plan-${w}.png` });
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }
