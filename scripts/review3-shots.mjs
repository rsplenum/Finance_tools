/**
 * REVIEW3's after: the data review on the projections and the repayment schedule, each with its fictional case (case P,
 * the schedule's worked example), at 1440 px light beside a step and at 390 px dark in the phone's sheet; and one figure
 * the engine cannot read, flagged on its line as typed and counted as left (D-UX-438).
 * `node scripts/review3-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt, leave, projectionsP } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/review3/after';
mkdirSync(out, { recursive: true });
const SCHEDULE = JSON.stringify(JSON.parse(readFileSync(new URL('../tests/fixtures/drafts.json', import.meta.url), 'utf8')).scheduleExample);
const TOOLS = [
  { name: 'projections', path: '/projections/', fill: (page) => projectionsP(page, leave), bad: ['#fld-proj-est', 'two crore odd'] },
  { name: 'schedule', path: '/repayment-schedule/', draft: ['draft:schedule:v1', SCHEDULE], bad: ['#fld-rate', '95'] },
];
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const t of TOOLS) for (const [w, size, scheme] of [['1440', { width: 1440, height: 900 }, 'light'], ['390', { width: 390, height: 844 }, 'dark']]) {
    const { ctx, page } = await openAt(browser, BASE + t.path, { width: size, scheme });
    try {
      if (t.draft) {
        await page.evaluate(([k, d]) => sessionStorage.setItem(k, d), t.draft);
        await page.reload({ waitUntil: 'networkidle' });
        const on = page.getByTestId('resume-go');
        if (await on.count()) { await on.first().click(); await page.waitForTimeout(600); }
      }
      if (t.fill) await t.fill(page);
      const shoot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${t.name}-${name}-${w}.png` }); };
      const sheet = async (name) => { await page.locator('[data-case-bar]').first().click(); await shoot(name); await page.keyboard.press('Escape'); };
      await page.evaluate(() => scrollTo(0, 0));
      if (w === '390') await sheet('sheet'); else await shoot('step');
      if (await page.locator(t.bad[0]).count()) {
        await leave(page, t.bad[0], t.bad[1]);
        await page.evaluate(() => scrollTo(0, 0));
        if (w === '390') await sheet('limit'); else await shoot('limit');
        console.log(t.name, w, 'flagged lines:', await page.locator('[data-case-rail] .review-line.is-off').count(),
          'left:', await page.locator('[data-case-left]').first().innerText().catch(() => '?'));
      } else console.log(t.name, w, 'no box', t.bad[0]);
    } catch (e) { console.log(t.name, w, 'failed:', e.message.split('\n')[0]); await page.screenshot({ path: `${out}/${t.name}-failed-${w}.png` }); }
    finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }
