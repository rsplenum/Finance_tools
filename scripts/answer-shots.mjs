/**
 * The eligibility answer as Rahul sees it (EL-29): case R1 on the Simple way, the answer step, at 390, 1024, 1440 and
 * 1920 px, light and dark, whole page. For a before and after; the look stays Rahul's to judge. With "vercel" as the
 * third word it also shoots the comparison Rahul asked for: the same page in Vercel's greys and blue, in our own fonts
 * (light only: Vercel's design file gives no dark colours). The site itself keeps our colours.
 *
 *   npm run build && node scripts/answer-shots.mjs <out dir> [tag] [vercel]
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { eligR1, walkEligibility } from './design-checks.mjs';

const OUT = process.argv[2] || 'answer-shots', TAG = process.argv[3] || 'now', VERCEL = process.argv[4] === 'vercel';
/** Vercel's colours (its DESIGN.md: ink, body, mute, hairline, canvas, link, warning) on our tokens; the fonts stay ours. */
const VERCEL_CSS = `body[data-look='new'] { --canvas:#fafafa; --surface:#f2f2f2; --field:#ffffff; --ink:#171717; --ink-muted:#4d4d4d;
  --line:#ebebeb; --edge:#a1a1a1; --link:#0070f3; --accent:#0070f3; --focus:#0070f3; --marigold:#f5a623; --bad:#ee0000; }`;
await mkdir(OUT, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
const sizes = VERCEL ? [[390, 844, 'light'], [1440, 900, 'light']]
  : [[390, 844, 'dark'], [390, 844, 'light'], [1024, 768, 'light'], [1440, 900, 'light'], [1440, 900, 'dark'], [1920, 1080, 'light']];
for (const [w, h, scheme] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log(`${w} ${scheme}: ${e}`));
  await page.goto(`${BASE}/eligibility/`);
  await walkEligibility(page, eligR1());
  await page.getByTestId('mode-simple').click();
  if (VERCEL) await page.addStyleTag({ content: VERCEL_CSS });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, `${TAG}${VERCEL ? '-vercel' : ''}-${w}-${scheme}.png`), fullPage: true });
  await page.close();
}
await browser.close();
server.close();
console.log(`shots in ${OUT}`);
