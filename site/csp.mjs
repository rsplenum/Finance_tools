/**
 * The site's Content-Security-Policy (ACCT2, item 5): written into dist/_headers at the end of each build, so a script
 * someone slips into a page cannot run, and the account's passkeys and keys stay with the site's own code. Each inline
 * script Astro writes (the theme, reduced motion, the island loaders) is allowed by its own sha256, never by
 * 'unsafe-inline'; styles stay inline (235 style attributes), which cannot run code.
 *
 * Hosts, each for its reason:
 * - the Worker at api.arthaganit.com (accounts, papers, counts), and the build's PUBLIC_API_URL when it names another;
 * - Razorpay's checkout (site/src/pay.ts loads checkout.razorpay.com/v1/checkout.js, which opens its own frame and calls
 *   its own hosts). Razorpay publishes no list of hosts for a CSP (read 01-12-2026), so its whole domain is allowed for
 *   script, frame, connect and image, and nothing wider.
 * - blob: and data: for the papers this site writes in the browser (the PDF opened to print, pdf.js reading one), and
 *   the layout worker. 'wasm-unsafe-eval' lets pdf.js's image decoders run; plain eval stays refused.
 *
 * Guide pages, once site/src/ads.json names a publisher (ADS2), get a policy of their own. Google supports AdSense only
 * under a strict policy with a fresh nonce on each load, because the hosts its code uses change over time (AdSense help
 * 16283098, read 14-12-2026), and a static page cannot carry a nonce. So each guide page's rule detaches the site's
 * policy and sets one that allows scripts from any https host (inline scripts still only by hash) and frames, images
 * and connections from any https host; every other page keeps the strict one. The nonce, from a Pages Function on the
 * guide pages alone, is row ADS3, before the ad unit's ID goes in.
 */
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adsSetting } from './ads-setting.mjs';

const RAZORPAY = 'https://*.razorpay.com';
export const WORKER = 'https://api.arthaganit.com';

/** The sha256 source expression of each distinct inline script in these pages, sorted. */
export function scriptHashes(pages) {
  const set = new Set();
  for (const html of pages)
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g))
      if (m[1].trim()) set.add(`'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  return [...set].sort();
}

/** The origin a build's PUBLIC_API_URL names, or none when it is unset, relative or the Worker's own. */
export function apiOrigin(url) {
  try { const o = new URL(url).origin; return o === WORKER ? undefined : o; } catch { return undefined; }
}

/** The policy, one line, for these inline-script hashes and the build's API address; `ads` for a guide page that loads
 * Google's ad code (ADS2): any https host for scripts, frames, images and connections, inline scripts still by hash. */
export function policy(hashes, api, ads = false) {
  const extra = apiOrigin(api ?? '');
  const far = ads ? 'https:' : RAZORPAY;
  return [
    "default-src 'self'",
    `script-src 'self' ${[...hashes, "'wasm-unsafe-eval'", far].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${far}`,
    "font-src 'self' data:",
    `connect-src 'self' ${[WORKER, extra, far].filter(Boolean).join(' ')} data: blob:`,
    "worker-src 'self' blob:",
    `frame-src ${far}`,
    // blob: alone: the browser's own PDF viewer shows the paper opened to print in a blob: tab, which keeps this policy.
    'object-src blob:',
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/** A built file's address: `dscr/formula/index.html` → `/dscr/formula/`. */
export const urlPath = (root, file) => '/' + file.slice(root.length).split(sep).filter(Boolean).join('/').replace(/(^|\/)index\.html$/, '$1');

/** Each guide page's own rule, after the site's (Cloudflare applies rules in file order, and `! ` detaches a header an
 * earlier rule set, so the two policies are never joined). */
export const guideRules = (paths, line) =>
  paths.length ? `\n# Guide pages carry Google's ads: their own policy (ADS2).\n${paths.map((p) => `${p}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${line}\n`).join('')}` : '';

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export default function csp() {
  return {
    name: 'arthaganit-csp',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const { publisher } = adsSetting(JSON.parse(await readFile(new URL('./src/ads.json', import.meta.url), 'utf8')));
        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        const pages = await Promise.all(files.map((f) => readFile(f, 'utf8')));
        const hashes = scriptHashes(pages);
        const line = policy(hashes, process.env.PUBLIC_API_URL);
        const guides = publisher ? files.filter((_, i) => /<body[^>]*\bdata-guide\b/.test(pages[i])).map((f) => urlPath(root, f)) : [];
        const headers = new URL('_headers', dir);
        const was = await readFile(headers, 'utf8');
        await writeFile(headers, `${was.trimEnd()}\n\n# The site's Content-Security-Policy, written by site/csp.mjs at build.\n/*\n  Content-Security-Policy: ${line}\n${guideRules(guides, policy(hashes, process.env.PUBLIC_API_URL, true))}`);
      },
    },
  };
}
