// The site's Content-Security-Policy (ACCT2, item 5): each inline script by its own hash, never 'unsafe-inline' for
// scripts; connections only to the site, the Worker and Razorpay; never framed; and the local server the site check
// uses applies the same _headers, so a page the policy breaks shows as a console error there.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain JS modules of the build and the scripts.
import { WORKER, apiOrigin, guideRules, policy, scriptHashes, urlPath } from '../site/csp.mjs';
// @ts-expect-error: as above.
import { headersFor } from '../scripts/serve-dist.mjs';

const dir = (p: string, d: string) => p.split('; ').find((x: string) => x.startsWith(`${d} `)) ?? '';

describe('the CSP (ACCT2)', () => {
  const page = '<script>document.documentElement.dataset.t="1"</script><script type="module" src="/_astro/a.js"></script><script> </script>';
  it('hashes each inline script once, and never a script with a src or an empty one', async () => {
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('document.documentElement.dataset.t="1"')));
    const want = `'sha256-${btoa(String.fromCharCode(...sum))}'`;
    expect(scriptHashes([page, page])).toEqual([want]);
  });
  it('allows scripts by hash only, connects to the Worker, and is never framed', () => {
    const p: string = policy(["'sha256-x'"], undefined);
    const scripts = dir(p, 'script-src');
    expect(scripts).toContain("'sha256-x'");
    expect(scripts).not.toMatch(/'unsafe-inline'|'unsafe-eval'|\*(?!\.razorpay\.com)/);
    expect(dir(p, 'connect-src')).toBe(`connect-src 'self' ${WORKER} https://*.razorpay.com data: blob:`);
    expect(p).toContain("frame-ancestors 'none'");
    expect(p).toContain("default-src 'self'");
    expect(p).toContain("base-uri 'self'");
  });
  it('adds the build’s API address only when it is another origin', () => {
    expect(apiOrigin('https://finance-tools-api.example.workers.dev/')).toBe('https://finance-tools-api.example.workers.dev');
    expect(apiOrigin(`${WORKER}/`)).toBeUndefined();
    expect(apiOrigin('')).toBeUndefined();
    expect(dir(policy([], 'https://w.example.dev'), 'connect-src')).toContain('https://w.example.dev');
  });
  it('gives a guide page that carries Google’s ads its own policy, inline scripts still by hash (ADS2)', () => {
    const p: string = policy(["'sha256-x'"], undefined, true);
    expect(dir(p, 'script-src')).toBe("script-src 'self' 'sha256-x' 'wasm-unsafe-eval' https:");
    expect(dir(p, 'script-src')).not.toMatch(/'unsafe-inline'|'unsafe-eval'|http:/);
    for (const d of ['frame-src', 'img-src', 'connect-src']) expect(dir(p, d)).toContain('https:');
    expect(p).toContain("frame-ancestors 'none'");
    expect(guideRules([], p)).toBe('');
    const text = `/*\n  Content-Security-Policy: strict\n${guideRules(['/dscr/formula/'], 'ads')}`;
    expect(headersFor(text, '/dscr/formula/index.html')['content-security-policy']).toBe('ads');
    expect(headersFor(text, '/dscr/index.html')['content-security-policy']).toBe('strict');
    expect(urlPath('/d', '/d/dscr/formula/index.html')).toBe('/dscr/formula/');
  });
  it('names the Worker the site calls', () => {
    expect(readFileSync('site/src/account/api.ts', 'utf8')).toContain(`const WORKER = '${WORKER}';`);
    expect(readFileSync('site/src/pay.ts', 'utf8')).toContain("src: 'https://checkout.razorpay.com/v1/checkout.js'");
    expect(readFileSync('site/astro.config.mjs', 'utf8')).toMatch(/integrations: \[[^\]]*csp\(\)/);
  });
  it('the local server applies _headers as Cloudflare Pages does', () => {
    const text = readFileSync('site/public/_headers', 'utf8') + '\n/*\n  Content-Security-Policy: default-src \'self\'\n';
    const h = headersFor(text, '/dscr/index.html');
    expect(h['content-security-policy']).toBe("default-src 'self'");
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-robots-tag']).toBeUndefined();
    expect(headersFor(text, '/_astro/a.js')['cache-control']).toMatch(/immutable/);
    expect(headersFor(text, '/dscr/')['cache-control']).toBeUndefined();
  });
});
