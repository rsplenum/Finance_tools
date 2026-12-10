/**
 * MEND1c's before and after, at 390 and 1440 px: the whole DSCR answer on a failing case (case S: 4.5 L profit, 12 L at
 * 12% over 5 years), and the eligibility's check on Rahul's case R1 (2 Cr wanted, 1.4 Cr supported).
 * `SHOOT_OUT=<dir> node scripts/mend1c-shots.mjs <tag> [dscr|elig]` after `npm run build`; the fixed bars hidden.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, eligR1, openAt, walkEligibility } from './design-checks.mjs';

const tag = process.argv[2] ?? 'after', only = process.argv[3];
const out = new URL(process.env.SHOOT_OUT ?? `../docs/rows/mend1c/${tag}/`, import.meta.url);
mkdirSync(out, { recursive: true });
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
    if (only !== 'elig') {
      const { ctx, page } = await openAt(browser, BASE + '/dscr/', { width: size, scheme });
      try { await STATES['/dscr/'].plan(page); await page.waitForTimeout(2000); await shoot(page, `answer-${w}.jpg`, 'section[data-step]:has([data-testid="dscr-mend-chart"])'); }
      catch (e) { console.log('FAILED dscr', w, String(e).split('\n')[0]); }
      await ctx.close();
    }
    if (only !== 'dscr') {
      const { ctx, page } = await openAt(browser, BASE + '/eligibility/', { width: size, scheme });
      try { await walkEligibility(page, eligR1()); await page.getByTestId('elig-fix').waitFor({ timeout: 10000 }); await page.waitForTimeout(1000);
        await shoot(page, `elig-${w}.jpg`, '[data-testid="elig-fix"]'); }
      catch (e) { console.log('FAILED elig', w, String(e).split('\n')[0]); }
      await ctx.close();
    }
  }
} finally { await browser.close(); server.close(); }
