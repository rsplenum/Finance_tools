import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { adsViolations, namedHrefs, neverAds } from '../scripts/ads-check.mjs';
import { adsTxt } from '../site/ads.mjs';
import { adsSetting, TEST_ADS } from '../site/ads-setting.mjs';
import ADS from '../site/src/ads.json';

// ADS1 (D-BIZ-35, by REV1's tradeoffs, D-BIZ-16): Google's ad code only where an ad may go, ads.txt only with a real ID,
// and the site indexed on its own domain alone (LEGAL2 done, Rahul 29-11-2026, D-BIZ-38).
const PUB = 'pub-1234567890123456';
const SCRIPT = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${PUB}" crossorigin="anonymous"></script>`;
const META = `<meta name="google-adsense-account" content="ca-${PUB}">`;
const SLOT = `<aside data-ad aria-label="Advertisement"><p>Advertisement</p><ins class="adsbygoogle" data-ad-client="ca-${PUB}" data-ad-slot="1234567890"></ins></aside>`;
const page = (head: string, main: string, guide = false) => `<html><head>${head}</head><body${guide ? ' data-guide' : ''}><main>${main}</main><footer></footer></body></html>`;
const named = namedHrefs(readFileSync('site/src/site.ts', 'utf8'));
const on = { publisher: PUB, adsTxt: adsTxt(PUB), named };
const off = { publisher: null, adsTxt: null, named };

describe('the ads check', () => {
  it('holds the setting empty, with no ads.txt and no placeholder, until Rahul gives his publisher ID', () => {
    expect(ADS).toEqual({ publisher: null, slot: null });
    expect(existsSync('site/public/ads.txt')).toBe(false);
    expect(adsTxt(null)).toBeNull();
    expect(adsTxt(PUB)).toBe(`google.com, ${PUB}, DIRECT, f08c47fec0942fa0\n`);
  });
  it('swaps in the test ID only for a check build, never on the live site’s build of main (ADS2)', () => {
    const file = { publisher: null, slot: null };
    expect(adsSetting(file, {})).toBe(file);
    expect(adsSetting(file, { ADS_TEST: '0' })).toBe(file);
    expect(adsSetting(file, { ADS_TEST: '1', CF_PAGES_BRANCH: 'claude/ads2' })).toEqual({ publisher: 'pub-0000000000000000', slot: '0000000000' });
    expect(() => adsSetting(file, { ADS_TEST: '1', CF_PAGES_BRANCH: 'main' })).toThrow(/never the live site/);
    expect(TEST_ADS.publisher).toMatch(/^pub-0{16}$/);
  });
  it('passes a site with no ads, and fails any Google code or an ads.txt while the setting is empty', () => {
    expect(adsViolations([{ path: '/', html: page('', '<h1>Home</h1>') }], off)).toEqual([]);
    expect(adsViolations([{ path: '/dscr/x/', html: page(SCRIPT, `<p>Text</p>${SLOT}`, true) }], off)).toHaveLength(1);
    expect(adsViolations([], { ...off, adsTxt: 'google.com, pub-0, DIRECT, f08c47fec0942fa0\n' })[0]).toMatch(/never a placeholder/);
  });
  it('passes one labelled slot after a guide page’s text, with the script in the head', () => {
    expect(adsViolations([{ path: '/dscr/what-is-dscr/', html: page(META + SCRIPT, `<p>Text</p><button>Open the tool</button>${SLOT}`, true) }], on)).toEqual([]);
    expect(adsViolations([{ path: '/', html: page(META, '<h1>Home</h1>') }], on)).toEqual([]);
  });
  it('fails the code on home, a tool, a policy, About, the site map, the 404 and the specimen, even marked a guide', () => {
    for (const path of ['/', '/dscr/', '/cma/', '/project-report/', '/estimate/', '/eligibility/', '/privacy/', '/terms/', '/contact/', '/about/', '/site-map/', '/404.html', '/project-report/specimen/']) {
      expect(neverAds(path, named), path).toBe(true);
      const v = adsViolations([{ path, html: page(META + SCRIPT, `<p>Text</p>${SLOT}`, true) }], on);
      expect(v.join(' '), path).toMatch(/never carry ads/);
    }
    expect(adsViolations([{ path: '/dscr/x/', html: page(META + SCRIPT, '<p>Text</p>') }], on)[0]).toMatch(/not a guide page/);
  });
  it('fails two slots, an unlabelled slot, a slot before a button or download, a slot without the script, and a page without the ownership tag', () => {
    const g = (head: string, main: string) => adsViolations([{ path: '/dscr/x/', html: page(head, main, true) }], on).join(' | ');
    expect(g(META + SCRIPT, `<p>a</p>${SLOT}<p>b</p>${SLOT}`)).toMatch(/2 ad slots/);
    expect(g(META + SCRIPT, `<p>a</p>${SLOT.replace(/>Advertisement</, '>Support us<')}`)).toMatch(/not labelled/);
    expect(g(META + SCRIPT, `${SLOT}<button>Work it out</button>`)).toMatch(/after the ad slot/);
    expect(g(META + SCRIPT, `${SLOT}<a href="/x.pdf" download>PDF</a>`)).toMatch(/after the ad slot/);
    expect(g(META, `<p>a</p>${SLOT}`)).toMatch(/without Google’s script|without Google's script/);
    expect(g(SCRIPT, '<p>a</p>')).toMatch(/ownership tag/);
  });
});

describe('indexing (A7)', () => {
  // Cloudflare Pages matches a rule's host when the rule is an absolute URL: the site's own domain carries no noindex,
  // the pages.dev address and its branch previews keep it.
  const rules = readFileSync('site/public/_headers', 'utf8').split(/\n(?=\S)/).filter((b) => !b.startsWith('#'))
    .map((b) => ({ match: b.split('\n')[0].trim(), headers: b.split('\n').slice(1).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) }));
  const noindex = rules.filter((r) => r.headers.some((h) => /^X-Robots-Tag:\s*noindex/i.test(h))).map((r) => r.match);
  it('keeps noindex on the pages.dev address and every preview, and off the site’s own domain', () => {
    expect(noindex).toEqual(['https://:project.pages.dev/*', 'https://:version.:project.pages.dev/*']);
    expect(rules.find((r) => r.match === '/*')?.headers).toEqual(['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin']);
  });
  it('lets every crawler in, the AdSense crawler too, shutting only the Worker\'s /api/ and Cloudflare\'s /cdn-cgi/ paths', () => {
    // A plain file since Gate 1C (28-12-2026). The AdSense crawler has no group of its own, so the `*` group is its rule.
    const robots = readFileSync('site/public/robots.txt', 'utf8');
    expect(robots.startsWith('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /cdn-cgi/\n')).toBe(true);
    expect(robots).not.toMatch(/Mediapartners/);
    expect([...new Set(robots.match(/^Disallow:.*$/gm))]).toEqual(['Disallow: /api/', 'Disallow: /cdn-cgi/']);
  });
});
