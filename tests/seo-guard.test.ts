/**
 * GUARD1 (D-TECH-150, D-BIZ-82): the search, trust and privacy guard (scripts/seo-guard.mjs) on fixtures: each rule passes a
 * clean site and fails the one fault it is for, by name.
 */
import { describe, expect, it } from 'vitest';
import { blanksIn, CREDENTIAL, dataProblems, leaksIn, seoGuardViolations } from '../scripts/seo-guard.mjs';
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

describe('structured data and snippets (e)', () => {
  const graph = [{ '@type': 'WebPage', name: 'ISCR', description: 'Interest & more.' }, { '@type': 'BreadcrumbList', itemListElement: [{ name: 'Home' }] },
    { '@type': 'WebApplication', name: 'ISCR calculator' }, { '@type': 'FAQPage', mainEntity: [{ name: 'Q one?', acceptedAnswer: { text: 'Type =B9/B12 here.' } }] }];
  const built = (body: string, g: unknown[] = graph, head = '') => `<head>${head}<script type="application/ld+json">${JSON.stringify({ '@graph': g })}</script></head><body>${body}</body>`;
  const BODY = '<a>Home</a><h1>ISCR</h1><p>Interest &amp; more.</p><h2>ISCR calculator</h2><dt>Q one?</dt><dd>Type <span>=B9/B12</span> here.</dd>';
  it('passes a page that shows every word it marks up', () => expect(dataProblems(built(BODY))).toEqual([]));
  it('fails each string that is in the data alone', () => {
    for (const [gone, what] of [['Q one?', 'question'], ['=B9/B12', 'answer'], ['ISCR calculator', 'calculator'], ['Interest &amp; more.', 'description'], ['Home', 'breadcrumb']]) {
      expect(dataProblems(built(BODY.replace(gone, ''))).join(), gone).toMatch(new RegExp(`says a ${what} the page does not show`));
    }
    // A word held only in a script, or in an island's props, is not shown.
    expect(dataProblems(built(BODY.replace('<dt>Q one?</dt>', '<astro-island props="a > Q one?"></astro-island><script>Q one?</script>')))).toHaveLength(1);
  });
  it('fails data that does not parse, and an FAQPage with no question', () => {
    expect(dataProblems('<script type="application/ld+json">{oops</script>')[0]).toMatch(/does not parse/);
    expect(dataProblems(built(BODY, [{ '@type': 'FAQPage', mainEntity: [] }]))).toEqual(['an FAQPage with no question']);
  });
  it('fails a page that holds its text back from search', () => {
    expect(dataProblems('<meta name="robots" content="nosnippet">')).toHaveLength(1);
    expect(dataProblems('<p data-nosnippet>x</p>')).toHaveLength(1);
    expect(dataProblems('<meta name="robots" content="max-snippet:50">')).toHaveLength(1);
    expect(dataProblems('<meta name="robots" content="max-snippet:-1, noindex">')).toEqual([]);
    expect(run((s) => { s.pages[2].html = s.pages[2].html.replace('<h2>', '<h2 data-nosnippet>'); })[0]).toMatch(/^\/dscr\/formula\/: keeps its text/);
  });
});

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

describe('notes to ourselves never reach a page (UX-101.1)', () => {
  const said = (t: string) => leaksIn(`<main><p>${t}</p></main>`);
  it('each note Rahul found, or could, is caught in the text', () => {
    for (const t of ['Interest service cover (ISCR). Row ISCR (Rahul, 14-12-2026)', 'see docs/SEO-PLAN.md', 'kept in docs/', 'a tradeoff of the plan', 'reconciled by the site’s own tests', 'by tradeoff 4 of the plan', 'Commonly quoted. Read 2026-12-14.', 'Commonly quoted; not checked against a published source',
      'worked again by hand in the site’s tests', "worked in the site's tests", 'noted on 28-12-2026', 'the owner’s decision, D-POL-06', 'ledger UX-101', 'from guide/rule-pages.ts']) expect(said(t), t).not.toEqual([]);
  });
  it('in a description, a label and the structured data too, and by the page’s name in the guard', () => {
    expect(leaksIn('<meta name="description" content="Row ISCR says so">')).toEqual(['Row ISCR']);
    expect(leaksIn('<script type="application/ld+json">{"text":"Read 2026-12-14"}</script>')).toEqual(['Read 2026-']);
    const s = clean(); s.pages[2].html = s.pages[2].html.replace('<h1>', '<p>Read 2026-12-14</p><h1>');
    expect(seoGuardViolations(s as never).join()).toContain('/dscr/formula/: prints a note to ourselves');
  });
  it('plain banking words pass, and so does code no reader sees', () => {
    for (const t of ['Lender norms for ISCR, DSCR, LTV, and tenure vary by bank; no single RBI rule fixes them.', 'Row 16 must read 0', 'Read the RBI circular dated 04-07-2025', 'Section 37(1) of the Income-tax Act, 2025', 'the documents a bank asks for', 'https://www.example.org/docs/circular.pdf']) expect(said(t), t).toEqual([]);
    expect(leaksIn('<script>const a = "docs/SEO-PLAN.md"</script><style>/* UX-101 */</style>')).toEqual([]);
  });
});

describe('no page prints an empty answer or a stand-in place (UX-103)', () => {
  const cell = (t: string) => blanksIn(`<main><table><tbody><tr><td>${t}</td></tr></tbody></table></main>`);
  it('each form Rahul saw, or could, is caught', () => {
    for (const t of ['""', '“”', '&quot;&quot;', '″', '<span>Responsibility: </span>″', '<span>Responsibility: </span>""', 'Basis of cost: “ ”', 'The shed at Example nagar', 'EXAMPLE NAGAR, Indore', 'Example Street, Pune']) expect(cell(t), t).not.toEqual([]);
    expect(blanksIn('<div>Basis of cost: ""</div>')).toEqual(['""']);
    expect(blanksIn('<meta name="description" content="A laundry at Example nagar">')).toEqual(['Example nagar']);
    const s = clean(); s.pages[2].html = s.pages[2].html.replace('<h1>', '<p>″</p><h1>');
    expect(seoGuardViolations(s as never).join()).toContain('/dscr/formula/: prints an empty answer');
  });
  it('quoted words, an inch mark, a dash, an empty cell and plain words pass', () => {
    for (const t of ['Farida Shaikh', '', '–', 'a slab 5″', 'the line “Repayments”', '“<em>net profit</em>” and “tax”', 'In the example the street is wide', 'the published example, Nagar taluka']) expect(cell(t), t).toEqual([]);
    expect(blanksIn('<input value="" alt=""><script>const a = "";</script>')).toEqual([]);
  });
});
