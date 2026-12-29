/**
 * The search, trust and privacy guard (GUARD1, D-TECH-150, D-BIZ-82), run after `npm run build` (`npm run seo-guard`, and
 * in CI). It reads every built page with the page register as the build wrote it (site/.catalog-built.json, from
 * site/src/seo/catalog.ts) and fails:
 *  a. the maker's credential (the institute, the years, the title) anywhere but /about/, llms.txt included: it lives on
 *     About alone, and every other page points to the Person there by @id (D-BIZ-82);
 *  b. a real firm's name from the old worked cases, the postal address anywhere but /contact/, or a bank's name, on any
 *     built page or text file: a page names a business by its type ("a cloth shop") and no lender is named;
 *  c. an indexed live page with no canonical to its own address or no static h1; a guide with no static h2; a page that
 *     declares a reference table (`refTable` in the register) with no table rows in the HTML before any script runs;
 *  d. an indexed live page its hub (the register's `parent`) does not link with a plain href, or whose hub is unlisted;
 *     and a sitemap.xml that is not exactly the register's indexed live pages.
 *  e. structured data that does not parse, or a page with questions marked up (FAQPage) whose name, answer, calculator or
 *     any question or answer is not in its text before any script runs, word for word (Rahul, 28-12-2026); and a page that
 *     holds back its text from search: `nosnippet`, `data-nosnippet` or a `max-snippet` other than -1.
 *  f. an answer that reads as empty (`""`, or a cell holding only a ditto mark), and a stand-in place ("Example nagar",
 *     "Example Street"), on any built page (`blanksIn`, UX-103).
 * `seoGuardViolations` is pure, for tests/seo-guard.test.ts. The fix is on the page or in the register, never here.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANK } from './bank-names.mjs';

/** The maker's credential, in any of its spellings: only /about/ may say it. */
export const CREDENTIAL = /NIBM|National Institute of Bank Management|six years|6\+ years|Credit Management/i;
/** Real firms' names once used in worked cases, never to reach a page (D-BIZ-82). */
export const REAL_FIRMS = /Tripadi Enterprises/i;
/** Page shapes that are guides: each needs a static h2 under its h1. */
const GUIDES = new Set(['guide', 'rule', 'industry', 'format']);

const stripB64 = (s) => s.replace(/[A-Za-z0-9+/=]{40,}/g, ' ');
const visible = (h) => stripB64(h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')).replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
/** The HTML a crawler reads before any script: scripts and their data removed. */
const staticHtml = (h) => h.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (m, x, d, n) => (x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(Number(d)) : ENTITY[n.toLowerCase()] ?? m));
const flat = (s) => s.replace(/\s+/g, ' ').trim();
/** A page's own words before any script, a tag leaving no space (a formula is set in spans); a quoted attribute may hold a ">". */
const said = (h) => flat(decode(h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, '').replace(/<(?:"[^"]*"|'[^']*'|[^'">])*>/g, '')));

/** What a page's structured data and its robots marks get wrong (rule e). */
export function dataProblems(html) {
  const out = [];
  const data = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((m) => {
    try { const d = JSON.parse(m[1]); return (Array.isArray(d) ? d : [d]).flatMap((x) => x['@graph'] ?? [x]); } catch (e) { out.push(`structured data that does not parse (${e.message})`); return []; }
  });
  const faq = data.find((d) => d['@type'] === 'FAQPage');
  if (faq) {
    const text = said(html), needs = (what, s) => { if (!s || !text.includes(flat(s))) out.push(`its structured data says a ${what} the page does not show: "${String(s).slice(0, 80)}"`); };
    for (const d of data) {
      if (d['@type'] === 'WebPage') { needs('name', d.name); needs('description', d.description); }
      if (d['@type'] === 'WebApplication') needs('calculator', d.name);
      if (d['@type'] === 'BreadcrumbList') for (const i of d.itemListElement) needs('breadcrumb', i.name);
    }
    if (!faq.mainEntity?.length) out.push('an FAQPage with no question');
    for (const q of faq.mainEntity ?? []) { needs('question', q.name); needs('answer', q.acceptedAnswer?.text); }
  }
  const tags = [...html.matchAll(/<meta\b[^>]*name="(?:robots|googlebot|bingbot)"[^>]*>/gi)].map((m) => m[0]).join(' ');
  if (/nosnippet/i.test(tags) || /<[a-z][^>]*\sdata-nosnippet/i.test(html)) out.push('keeps its text out of search results (nosnippet)');
  if (/max-snippet\s*:\s*(?!-1\b)/i.test(tags)) out.push('limits the text search may quote (max-snippet)');
  return out;
}

/**
 * pages: { path, html }[] of every built page and text file (paths as `/dscr/` or `/llms.txt`); entries: the register;
 * site: the address with no trailing slash; address: the postal address; sitemap: the paths sitemap.xml lists.
 */
/**
 * Notes to ourselves that must never reach a reader (Rahul, 28-12-2026, UX-101.1): a file of this repo, a row or a tradeoff
 * of the plan, the day a source was read, a figure's unchecked state, the site's own tests. They stay in the data files and
 * the comments; a page says where a figure comes from in plain banking words (site/src/guide/source-words.ts).
 */
export const LEAKS = [
  /(?<![\w./-])docs\/[\w.-]*/i, /\b[\w/-]+\.(?:md|tsx?|mjs|astro)\b/, /\btradeoffs?\b/i, /\bRow [A-Z]{2,}\w*\b/, /\bRead 20\d\d-/, /\bD-[A-Z]+-\d+\b/, /\bUX-\d+\b/,
  /not (?:yet )?checked against (?:a|any) (?:published|primary) source/i, /\bsite[’'`]s (?:own )?tests\b/i, /\bnoted on \d\d-\d\d-20\d\d/i, /\bRahul[’']s brief\b/i,
];
/** What a page says to a reader or a search engine: its text, the words in its attributes and its structured data. */
const told = (h) => [visible(h), ...[...h.matchAll(/\s(?:content|title|alt|aria-label|placeholder)="([^"]*)"/g)].map((m) => m[1]), ...[...h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1])].join(' \n ').replace(/&#39;/g, "'");
export const leaksIn = (html) => { const t = told(html); return LEAKS.flatMap((re) => { const m = t.match(re); return m ? [m[0]] : []; }); };
/** Stand-in places that must never reach a page (Rahul, 28-12-2026, UX-103): a specimen names a town a reader knows. */
const STAND_INS = /\bExample[\s-]+(?:nagar|street)\b/i;
/** An answer that reads as empty: a pair of quotes with nothing in it, or a cell, alone or after its label, that holds only a
 *  quote or a ditto mark, which on a screen looks the same. An inch mark after a figure and quoted words pass. */
const EMPTY_QUOTES = /""|“\s*”|"\s+"(?=\s*$)/, ONLY_MARK = /(?:^|:\s*)["“”″]{1,2}$/;
export function blanksIn(html) {
  const out = [], place = told(html).match(STAND_INS);
  if (place) out.push(place[0]);
  const cells = [...html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<(td|th|dd|dt|li|p|h[1-6]|figcaption|caption)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => said(m[2]));
  const cell = cells.find((c) => ONLY_MARK.test(c) || EMPTY_QUOTES.test(c)), text = said(html).match(EMPTY_QUOTES);
  if (cell) out.push(cell.slice(-60));
  else if (text) out.push(text[0]);
  return out;
}
/** The team's own page (noindex): it names our files on purpose. */
const TEAM = new Set(['/cases/']);

export function seoGuardViolations({ pages, entries, site, address, sitemap }) {
  const out = [];
  const byPath = new Map(pages.map((p) => [p.path, p.html]));
  const street = address ? address.split(',').slice(0, 3).join(',').trim() : '';
  for (const { path, html } of pages) {
    const words = path.endsWith('.html') || path.endsWith('/') ? visible(html) : stripB64(html);
    const raw = stripB64(html);
    if (path !== '/about/' && (CREDENTIAL.test(raw))) out.push(`${path}: says the maker's credential ("${raw.match(CREDENTIAL)[0]}"), which lives on /about/ alone (D-BIZ-82)`);
    if (!TEAM.has(path) && (path.endsWith('.html') || path.endsWith('/'))) for (const x of leaksIn(html)) out.push(`${path}: prints a note to ourselves ("${x}"): say it in plain words (site/src/guide/source-words.ts)`);
    if (path.endsWith('.html') || path.endsWith('/')) for (const x of blanksIn(html)) out.push(`${path}: prints an empty answer or a stand-in place (${x}): write the answer in full, or leave its label out`);
    if (REAL_FIRMS.test(raw)) out.push(`${path}: names a real firm ("${raw.match(REAL_FIRMS)[0]}"): name its type instead, as "a cloth shop" (skill plain-finance-copy)`);
    if (street && path !== '/contact/' && raw.includes(street)) out.push(`${path}: prints the postal address, which belongs on /contact/ alone`);
    const bank = words.match(BANK);
    if (path.endsWith('.html') || path.endsWith('/')) for (const p of dataProblems(html)) out.push(`${path}: ${p}`);
    if (bank) out.push(`${path}: names a bank ("${bank[0]}"): write "a bank" or "the lender"`);
  }
  const live = entries.filter((e) => e.status === 'live');
  const indexed = live.filter((e) => e.index);
  const isIndexed = new Set(indexed.map((e) => e.path));
  for (const e of indexed) {
    const html = byPath.get(e.path);
    if (html === undefined) { out.push(`${e.path}: live and indexed in the register, but not built`); continue; }
    const st = staticHtml(html);
    if (!html.includes(`<link rel="canonical" href="${site}${e.path}"`)) out.push(`${e.path}: no canonical to its own address (${site}${e.path})`);
    if (!/<h1\b/i.test(st)) out.push(`${e.path}: no h1 in the HTML before scripts run`);
    if (GUIDES.has(e.archetype) && !/<h2\b/i.test(st)) out.push(`${e.path}: a guide with no h2 in the HTML before scripts run`);
    if (e.refTable && !/<tbody\b[^>]*>\s*<tr\b/i.test(st)) out.push(`${e.path}: declares a reference table but its HTML has no table rows (<tbody><tr>) before scripts run`);
    if (e.path === '/') continue;
    if (!isIndexed.has(e.parent)) out.push(`${e.path}: its hub ${e.parent} is not an indexed live page`);
    else if (!(byPath.get(e.parent) ?? '').includes(`href="${e.path}"`)) out.push(`${e.path}: its hub ${e.parent} does not link it (href="${e.path}"): an orphan to search`);
  }
  if (sitemap) {
    const want = [...isIndexed].sort();
    const have = [...new Set(sitemap)].sort();
    for (const p of want) if (!have.includes(p)) out.push(`sitemap.xml: lacks ${p}, an indexed live page`);
    for (const p of have) if (!isIndexed.has(p)) out.push(`sitemap.xml: lists ${p}, which is not an indexed live page of the register`);
  }
  return out;
}

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else if (/\.(html|txt|xml)$/.test(e.name)) out.push(p);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const dist = join(root, 'site', 'dist');
  const entries = JSON.parse(await readFile(join(root, 'site', '.catalog-built.json'), 'utf8').catch(() => { console.error('seo-guard: no site/.catalog-built.json; run `npm run build` first.'); process.exit(1); }));
  const paths = await files(dist);
  const pages = await Promise.all(paths.map(async (f) => ({ path: f.slice(dist.length).split(sep).join('/').replace(/index\.html$/, ''), html: await readFile(f, 'utf8') })));
  const robots = pages.find((p) => p.path === '/robots.txt')?.html ?? '';
  const site = robots.match(/Sitemap: (\S+)\/sitemap\.xml/)?.[1];
  const xml = pages.find((p) => p.path === '/sitemap.xml')?.html ?? '';
  const sitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(site.length));
  const address = (await readFile(join(root, 'site', 'src', 'site.ts'), 'utf8')).match(/export const POSTAL_ADDRESS = '([^']+)'/)?.[1];
  if (!site || !address) { console.error('seo-guard: could not read the site address (robots.txt) or the postal address (site.ts)'); process.exit(1); }
  const v = seoGuardViolations({ pages: pages.filter((p) => p.path !== '/sitemap.xml' && p.path !== '/robots.txt'), entries, site, address, sitemap });
  const live = entries.filter((e) => e.status === 'live' && e.index).length;
  if (v.length) { console.error(`seo-guard: ${v.length} finding${v.length === 1 ? '' : 's'}:\n- ${v.join('\n- ')}`); process.exit(1); }
  console.log(`seo-guard: ${pages.length} built files, ${live} indexed pages: credential on /about/ alone, no real firm, bank or address leak, each page canonical with a static h1, each linked from its hub, sitemap.xml equal to the register.`);
}
