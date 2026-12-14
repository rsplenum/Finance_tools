/**
 * The ads check (ADS1, D-BIZ-35, by REV1's tradeoffs, D-BIZ-16; AdSense answers 48182 and 1346295): Google's ad code goes
 * only where an ad may go. Read from the built pages and the setting in site/src/ads.json:
 * - with no publisher ID, no page carries anything of Google's (script, slot or ownership tag) and no ads.txt is built;
 * - with one, every page carries the ownership tag and ads.txt its one line;
 * - Google's script and the slot only on a guide page (`data-guide` on its body, from `<Base guide>`), never on home, a
 *   tool, a paper, a policy, About, the site map or the 404, even if one of those is marked a guide;
 * - one slot a page at most, labelled "Advertisement", after every button, form field and download link of the page's
 *   text (A8: never beside a tool's buttons or its download row), and never a slot without the script;
 * - given the built _headers, a guide page's policy lets Google's scripts load (https:) and no other page's does (ADS2).
 * `adsViolations` is pure, for tests/ads.test.ts; run on its own (`node scripts/ads-check.mjs`, after a build) it reads
 * site/dist, or the folder named (`node scripts/ads-check.mjs site/dist-ads` with ADS_TEST=1, ADS2), and the site check
 * runs it among its own.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adsTxt } from '../site/ads.mjs';
import { adsSetting } from '../site/ads-setting.mjs';
import { headersFor } from './serve-dist.mjs';

const GOOGLE = /googlesyndication\.com|adsbygoogle|google-adsense-account/;
const SCRIPT = /<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d{16}"/;
const SLOT = /<aside[^>]*\bdata-ad\b[\s\S]*?<\/aside>/g;

/** The paths that never carry an ad: home, the 404, the site map, every tool's own page, the policies and About, and any
 * page under the specimen or the sample papers. `named` is the hrefs site.ts gives (the tools, the policies, About). */
export const neverAds = (path, named) =>
  path === '/' || path === '/404.html' || path === '/site-map/' || path === '/about/' || named.includes(path) || /^\/(project-report\/specimen|samples)\//.test(path);

/** @param {{ path: string, html: string }[]} pages @param {{ publisher: string | null, adsTxt: string | null, named: string[], headers?: string }} s */
export function adsViolations(pages, s) {
  const v = [];
  const want = adsTxt(s.publisher);
  if (want !== s.adsTxt) v.push(want ? `ads.txt should read "${want.trim()}" (ADS1, A6)` : 'ads.txt is built with no publisher ID in site/src/ads.json: never a placeholder (ADS1, A6)');
  for (const { path, html } of pages) {
    if (!s.publisher) { if (GOOGLE.test(html)) v.push(`${path}: carries Google's ad code with no publisher ID in site/src/ads.json (ADS1)`); continue; }
    if (!html.includes(`<meta name="google-adsense-account" content="ca-${s.publisher}"`)) v.push(`${path}: lacks the AdSense ownership tag (ADS1, A1)`);
    const guide = /<body[^>]*\bdata-guide\b/.test(html);
    const script = SCRIPT.test(html), slots = html.match(SLOT) ?? [];
    if (guide && neverAds(path, s.named)) v.push(`${path}: marked a guide page, but home, a tool, a paper, a policy, About, the site map and the 404 never carry ads (ADS1, D-BIZ-11)`);
    if ((script || slots.length) && !guide) v.push(`${path}: carries Google's ad code but is not a guide page (ADS1, A2)`);
    if (script && !(html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? '').match(SCRIPT)) v.push(`${path}: Google's script is not in the head (ADS1, A1)`);
    if (s.headers !== undefined) {
      const csp = headersFor(s.headers, path.endsWith('/') ? `${path}index.html` : path)['content-security-policy'] ?? '';
      const open = /(^|; )script-src [^;]*\shttps:(\s|;|$)/.test(csp);
      if (guide && !open) v.push(`${path}: a guide page whose security policy blocks Google's ad code (ADS2, site/csp.mjs)`);
      if (!guide && open) v.push(`${path}: lets scripts load from any https host, but only guide pages carry ads (ADS2, site/csp.mjs)`);
    }
    if (slots.length > 1) v.push(`${path}: ${slots.length} ad slots, one at most (ADS1, tradeoff 2)`);
    if (slots.length && !script) v.push(`${path}: an ad slot without Google's script in the head (ADS1)`);
    for (const slot of slots) {
      if (!/>Advertisement</.test(slot)) v.push(`${path}: an ad slot not labelled "Advertisement" (ADS1, A8)`);
      const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
      const after = main.slice(main.indexOf(slot) + slot.length);
      if (main.includes(slot) && /<(button|input|select|textarea|form)\b|<a\b[^>]*\bdownload\b/.test(after)) v.push(`${path}: a button, field or download link after the ad slot: the slot goes after the page's text (ADS1, A8)`);
    }
  }
  return v;
}

/** The hrefs site.ts names: each tool's page, the policies and About. */
export const namedHrefs = (siteTs) => [...siteTs.matchAll(/href: '(\/[^']*)'/g)].map((m) => m[1]);

/** Reads the built site and the setting, and returns what breaks the rules above. */
export async function checkBuiltAds(dist = fileURLToPath(new URL('../site/dist/', import.meta.url))) {
  const { publisher } = adsSetting(JSON.parse(await readFile(fileURLToPath(new URL('../site/src/ads.json', import.meta.url)), 'utf8')));
  const named = namedHrefs(await readFile(fileURLToPath(new URL('../site/src/site.ts', import.meta.url)), 'utf8'));
  const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html'));
  const pages = await Promise.all(files.map(async (f) => ({ path: '/' + f.split(sep).join('/').replace(/(^|\/)index\.html$/, '$1'), html: await readFile(join(dist, f), 'utf8') })));
  const headers = await readFile(join(dist, '_headers'), 'utf8').catch(() => undefined);
  return adsViolations(pages, { publisher, adsTxt: await readFile(join(dist, 'ads.txt'), 'utf8').catch(() => null), named, headers });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const v = await checkBuiltAds(process.argv[2]);
  for (const x of v) console.log(x);
  console.log(v.length ? `ads check: ${v.length} violations` : 'ads check: 0 violations');
  process.exit(v.length ? 1 : 0);
}
