/**
 * REV43d's step bar (UX-43.4): each stepped tool at 1440 px light and 390 px dark, on its worked example where it has one,
 * on a step in the middle of the walk. `node scripts/rev43d-bar-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/reviews/rev43d/after';
mkdirSync(out, { recursive: true });
const TOOLS = [['report', '/project-report/'], ['dscr', '/dscr/'], ['estimate', '/estimate/'], ['cma', '/cma/']];
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['1440', { width: 1440, height: 900 }, 'light'], ['390', { width: 390, height: 844 }, 'dark']]) {
    for (const [name, path] of TOOLS) {
      const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
      try {
        const ex = page.getByTestId('example-load');
        if (await ex.count()) { await ex.click(); await page.waitForTimeout(300);
          const pick = page.locator('[data-testid^="example-pick-"]').first();
          if (await pick.count()) await pick.click();
          await page.waitForTimeout(600); }
        // A step in the middle: the fourth head of the walk, the same in both, by the step bar when it is there, else the case rail's.
        const bar = page.locator('[data-step-bar] button');
        const third = (await bar.first().isVisible().catch(() => false)) ? bar.nth(3) : page.locator('[data-rail-col] button[data-testid*="-head-"]').nth(3);
        if (await third.count() && await third.isVisible()) { await third.click(); await page.waitForTimeout(500); }
        await page.mouse.move(0, 0);
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/${name}-${w}.png` });
        console.log(name, w, JSON.stringify(await page.evaluate(() => {
          const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
          return { bar: r('[data-step-bar]'), desk: r('[data-tool-desk], .builder'), rail: r('[data-rail-col]'), logo: r('header a'), sw: document.documentElement.scrollWidth };
        })));
      } finally { await ctx.close(); }
    }
  }
} finally { await browser.close(); server.close(); }
