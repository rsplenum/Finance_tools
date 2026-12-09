/**
 * Rahul's walk (EL-28, 08-12-2026: "My complaints are same everytime ... so much time wasted on checks and these bugs
 * still slip by"). Before every handover of the eligibility, this walks what Rahul walks, the way he walks it, on the
 * Simple way at 390 px dark and 1440 px light: a tenure typed in months, a box left blank, a date typed without its
 * dashes, a case with no running loan, the answer read whole. Each finding names the point it guards; screenshots go to
 * WALK_OUT (default: rahul-walk/ under the system's temp folder) for the look, which stays Rahul's to judge.
 *
 *   npm run build && npm run rahul-walk
 */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { eligR1, walkEligibility } from './design-checks.mjs';
import { FIGURE_MAX } from './wizard-checks.mjs';

const OUT = process.env.WALK_OUT || join(tmpdir(), 'rahul-walk');
await mkdir(OUT, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
const found = [];

for (const [w, h, scheme] of [[390, 844, 'dark'], [1440, 900, 'light']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme });
  const bad = (point, what) => found.push(`${w} px, point ${point}: ${what}`);
  page.on('pageerror', (e) => bad('-', `script error: ${e}`));
  await page.goto(`${BASE}/eligibility/`);
  await walkEligibility(page, eligR1());
  await page.getByTestId('mode-simple').click();
  await page.waitForTimeout(300);
  const shot = (name) => page.screenshot({ path: join(OUT, `${w}-${name}.png`), fullPage: true });
  /** Opens a step by its name: from the rail on a desktop, from the bar's list on a phone. */
  const open = async (title) => {
    if (w < 1024) await page.getByTestId('walk-bar').click();
    await page.locator('[data-testid="walk-rail-stop"]', { hasText: title }).first().click();
    await page.waitForTimeout(250);
  };

  // The answer, read whole: no running loan given, none named (point 14); the rail says the case, not "so far" (10);
  // the figure in proportion (12); every action a button, never underlined (8).
  if (!(await page.getByTestId('elig-largest').count())) bad(1, 'no answer on case R1');
  const said = (await page.locator('[data-testid="elig-largest-line"]').textContent().catch(() => '')) ?? '';
  if (/running loan/i.test(said)) bad(14, `no running loan was given, yet the answer says: "${said.trim()}"`);
  if (w >= 1024) {
    const head = await page.locator('aside h2').first().textContent();
    if (/so far/.test(head ?? '')) bad(10, `the rail still says "${head}" at the answer`);
  }
  const fig = await page.getByTestId('elig-largest').first().evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
  if (fig > FIGURE_MAX + 0.5) bad(12, `the answer's figure is ${fig} px, over the ${FIGURE_MAX} px top of the ladder`);
  const lined = await page.locator('button:visible').evaluateAll((bs) => bs.filter((b) => /^(Back|Clear all|Undo|Remove|Cancel|Change|Give|Add|Open|See|Show)\b/.test(b.textContent.trim())
    && getComputedStyle(b).textDecorationLine.includes('underline')).map((b) => b.textContent.trim()));
  if (lined.length) bad(8, `underlined, not buttons: ${lined.join(', ')}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) bad(12, `the page scrolls sideways by ${wide} px`);
  await shot('answer');

  // A tenure typed in months: the box says what to type then and there, before leaving it (point 1).
  await open('The new loan');
  const years = page.locator('[data-cell^="years|"] input');
  await years.fill('300'); await years.press('Tab');
  const tell = (await page.locator('[data-cell^="years|"] [data-testid="cell-said"]').textContent().catch(() => '')) ?? '';
  if (!/type 25/.test(tell)) bad(1, `300 typed as years: the box does not say to type 25 (it says "${tell.trim()}")`);
  await shot('years-300');
  await years.fill(''); await years.press('Tab');

  // A box left blank: Continue says which, by name, before the step is left (point 1).
  const rate = page.locator('[data-cell^="rate|"] input');
  const was = await rate.inputValue();
  await rate.fill(''); await rate.press('Tab');
  await page.locator('[data-testid="walk-next"], [data-testid="walk-done"]').first().click();
  if (!(await page.locator('[data-testid="walk-left"][role="alert"]').count())) bad(1, 'Continue with the rate blank leaves the step without a word');
  await rate.fill(was); await rate.press('Tab');

  // A date typed as digits takes its dashes by itself (point 5).
  await open('Applicant 1');
  const dob = page.locator('[data-cell^="dob|1"] input');
  await dob.fill(''); await dob.pressSequentially('01101976');
  const d = await dob.inputValue();
  if (d !== '01-10-1976') bad(5, `01101976 typed reads "${d}", not 01-10-1976`);

  // The rail's list scrolls in a gutter of its own, never over its words (point 6).
  if (w >= 1024) {
    const g = await page.locator('aside [data-rail-list]').evaluate((l) => getComputedStyle(l).scrollbarGutter);
    if (!/stable/.test(g)) bad(6, `the rail's list has no gutter for its scrollbar (${g})`);
  }
  await shot('step');
  await page.close();
}
await browser.close();
server.close();
console.log(found.length ? `Rahul's walk: ${found.length} found\n${found.map((f) => `  - ${f}`).join('\n')}` : `Rahul's walk: nothing found. Screens in ${OUT}`);
process.exit(found.length ? 1 : 0);
