/**
 * The one browser every Playwright script in this repo launches (Rahul, 26-11-2026: "this happens a lot"). Its path:
 * CHROMIUM_PATH when set; else the cloud container's own Chromium at /opt/pw-browsers/chromium when it exists (the
 * repo's Playwright looks for another build there and fails with "Executable doesn't exist"); else Playwright's own,
 * which CI installs. No variable is ever needed.
 *
 *   import { launch } from './browser.mjs';  const browser = await launch();
 *
 * `node scripts/browser.mjs` starts the browser and closes it: verify's first check, so a missing browser fails in
 * seconds, before the build, and the site check is not run at all.
 */
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const CONTAINER = '/opt/pw-browsers/chromium';
export const CHROMIUM = process.env.CHROMIUM_PATH || (existsSync(CONTAINER) ? CONTAINER : undefined);
/** Why a check or a step stopped, in one line, for every script that reports one. A Playwright timeout names what it
 * waited for and its last steps from the call log
 * ("<div …> intercepts pointer events", "element is not visible"), so a stall seen only in CI says which click and why
 * (dscr-17, 12-12-2026: red on main with "locator.click: Timeout 30000ms exceeded" alone). SITE_CHECK_STACK gives it whole. */
export const whyStopped = (e) => {
  const lines = String(e?.message ?? e).replace(/\u001b\[[0-9;]*m/g, '').split('\n');
  if (process.env.SITE_CHECK_STACK) return lines.slice(0, 40).join(' / ').slice(0, 4000);
  const log = lines.slice(lines.findIndex((l) => /^Call log:/.test(l)) + 1).map((l) => l.trim()).filter(Boolean);
  if (!lines.some((l) => /^Call log:/.test(l)) || !log.length) return lines[0].slice(0, 200);
  const steps = [log[0], ...log.slice(1).slice(-3)].map((l) => l.replace(/^- /, '').slice(0, 160));
  return [lines[0], ...steps].join(' / ').slice(0, 700);
};
export const launch = (options = {}) => chromium.launch({ ...options, ...(CHROMIUM ? { executablePath: CHROMIUM } : {}) });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const b = await launch();
    console.log(`browser: Chromium ${b.version()} from ${CHROMIUM ?? "Playwright's own install"}`);
    await b.close();
  } catch (e) {
    console.error(`browser: Chromium does not start (${String(e.message).split('\n')[0]}). Here, set CHROMIUM_PATH to a Chromium; in CI, run \`npx playwright install chromium\`.`);
    process.exit(1);
  }
}
