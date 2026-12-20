/**
 * GUARD1 (D-TECH-150, D-BIZ-82): the search, trust and privacy guard (scripts/seo-guard.mjs) on fixtures: each rule passes a
 * clean site and fails the one fault it is for, by name.
 */
import { describe, expect, it } from 'vitest';
import { CREDENTIAL, seoGuardViolations } from '../scripts/seo-guard.mjs';
import { MAKER, POSTAL_ADDRESS } from '../site/src/site';

const SITE = 'https://arthaganit.com';
const page = (path: string, body = '<h1>Title</h1><h2>Part</h2>') => ({ path, html: `<html><head><link rel="canonical" href="${SITE}${path}"></head><body><main>${body}</main></body></html>` });
const entry = (path: string, parent: string, o: Record<string, unknown> = {}) => ({ path, parent, name: path, group: 'Home', index: true, status: 'live', archetype: 'guide', refTable: false, ...o });
const clean = () => ({
  pages: [
    page('/', '<h1>Home</h1><a href="/dscr/">DSCR</a><a href="/about/">About</a><a href="/contact/">Contact</a>'),
    page('/dscr/', '<h1>DSCR</h1><a href="/dscr/formula/">Formula</a>'),
    page('/dscr/formula/', '<h1>Formula</h1><h2>Asha Traders</h2><table><tbody><tr><td>1.38</td></tr></tbody></table>'),
    page('/about/', `<h1>About</h1><p>${MAKER.credential}, ${MAKER.years}</p>`),
    page('/contact/', `<h1>Contact</h1><p>${POSTAL_ADDRESS}</p>`),
    { path: '/llms.txt', html: '# Arthaganit\n- [DSCR](https://arthaganit.com/dscr/)' },
  ],
  entries: [entry('/', '/', { archetype: 'page' }), entry('/dscr/', '/', { archetype: 'tool' }), entry('/dscr/formula/', '/dscr/', { refTable: true }),
    entry('/about/', '/', { archetype: 'policy' }), entry('/contact/', '/', { archetype: 'policy' }), entry('/samples/project-report/', '/samples/', { status: 'planned' })],
  site: SITE,
  address: POSTAL_ADDRESS,
  sitemap: ['/', '/dscr/', '/dscr/formula/', '/about/', '/contact/'],
});
const run = (change: (s: ReturnType<typeof clean>) => void) => { const s = clean(); change(s); return seoGuardViolations(s); };
const swap = (s: ReturnType<typeof clean>, path: string, body: string) => { s.pages = s.pages.map((p) => (p.path === path ? page(path, body) : p)); };

describe('the search, trust and privacy guard', () => {
  it('passes a clean site, the credential on /about/ and the address on /contact/', () => {
    expect(seoGuardViolations(clean())).toEqual([]);
  });
  it('knows the credential in every spelling the maker uses', () => {
    for (const s of [MAKER.credential, MAKER.years, MAKER.body, 'NIBM', 'six years in credit']) expect(s).toMatch(CREDENTIAL);
  });
  it('(a) fails the credential on any page but /about/, llms.txt included', () => {
    expect(run((s) => swap(s, '/dscr/formula/', '<h1>F</h1><h2>x</h2><p>By an NIBM certified reviewer</p><tbody><tr></tr></tbody>'))).toEqual([
      '/dscr/formula/: says the maker\'s credential ("NIBM"), which lives on /about/ alone (D-BIZ-82)']);
    expect(run((s) => { s.pages[5] = { path: '/llms.txt', html: `Reviewed by ${MAKER.name}, ${MAKER.credential}` }; })[0]).toMatch(/^\/llms\.txt: says the maker's credential/);
  });
  it('(b) fails a real firm, the postal address off /contact/, and a bank named on a page', () => {
    expect(run((s) => swap(s, '/dscr/formula/', '<h1>F</h1><h2>Tripadi Enterprises</h2><tbody><tr></tr></tbody>'))[0]).toMatch(/names a real firm \("Tripadi Enterprises"\)/);
    expect(run((s) => swap(s, '/about/', `<h1>About</h1><p>${POSTAL_ADDRESS}</p>`))).toEqual(['/about/: prints the postal address, which belongs on /contact/ alone']);
    const bank = ['State', 'Bank'].join(' ');
    expect(run((s) => swap(s, '/dscr/formula/', `<h1>F</h1><h2>x</h2><p>A loan from ${bank}</p><tbody><tr></tr></tbody>`))).toEqual([`/dscr/formula/: names a bank ("${bank}"): write "a bank" or "the lender"`]);
    expect(run((s) => swap(s, '/dscr/formula/', '<h1>F</h1><h2>x</h2><p>As the Reserve Bank of India directs</p><tbody><tr></tr></tbody>'))).toEqual([]);
  });
  it('(c) fails a page with no self-canonical, no static h1, a guide with no h2, and a reference table drawn only by script', () => {
    expect(run((s) => { s.pages[2] = { path: '/dscr/formula/', html: s.pages[2].html.replace('/dscr/formula/"', '/dscr/"') }; })).toEqual([
      `/dscr/formula/: no canonical to its own address (${SITE}/dscr/formula/)`]);
    expect(run((s) => swap(s, '/dscr/', '<script>document.body.innerHTML="<h1>DSCR</h1>"</script><a href="/dscr/formula/">F</a>'))).toEqual([
      '/dscr/: no h1 in the HTML before scripts run']);
    expect(run((s) => swap(s, '/dscr/formula/', '<h1>F</h1><p>Text</p><tbody><tr></tr></tbody>'))).toEqual(['/dscr/formula/: a guide with no h2 in the HTML before scripts run']);
    expect(run((s) => swap(s, '/dscr/formula/', '<h1>F</h1><h2>x</h2><table><tbody></tbody></table><script>t.innerHTML="<tbody><tr>"</script>'))).toEqual([
      '/dscr/formula/: declares a reference table but its HTML has no table rows (<tbody><tr>) before scripts run']);
  });
  it('(d) fails a page its hub does not link, a page whose hub is unlisted, and a sitemap that differs from the register', () => {
    expect(run((s) => swap(s, '/dscr/', '<h1>DSCR</h1>'))).toEqual(['/dscr/formula/: its hub /dscr/ does not link it (href="/dscr/formula/"): an orphan to search']);
    expect(run((s) => { s.entries[1] = { ...s.entries[1], index: false }; s.sitemap = s.sitemap.filter((p) => p !== '/dscr/'); })).toEqual([
      '/dscr/formula/: its hub /dscr/ is not an indexed live page']);
    expect(run((s) => { s.sitemap = [...s.sitemap.filter((p) => p !== '/about/'), '/samples/project-report/']; })).toEqual([
      'sitemap.xml: lacks /about/, an indexed live page',
      'sitemap.xml: lists /samples/project-report/, which is not an indexed live page of the register']);
  });
  it('leaves an unlisted page out of the page rules', () => {
    expect(run((s) => { s.entries.push(entry('/account/', '/', { index: false })); s.pages.push({ path: '/account/', html: '<p>no canonical, no h1</p>' }); })).toEqual([]);
  });
});
