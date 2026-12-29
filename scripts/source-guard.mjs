/**
 * The primary-sources-only guard (Rahul, 29-12-2026; the contract is in docs/AI-OVERVIEW-TEMPLATE.md, layer 5), run after
 * `npm run build` (`npm run source-guard`, and in CI). It reads every outside address in the built site (site/dist), the
 * rules (engine/) and the site's own source (site/src, worker/src), and:
 *  - fails on a bank's, an insurer's or anyone's blog or learning pages (`BLOG_PATH`, `BLOG_HOST`);
 *  - fails on a secondary site: a loan, tax or property aggregator, a fintech, a CA or law blog, a news outlet, a forum, a
 *    wiki (`SECONDARY`, a list to extend as one turns up);
 *  - reports, and never fails, each address outside `*.gov.in`, `*.nic.in`, `*.bank.in` and `*.fin.in`, with where it
 *    stands: the list a pull request signs off, one line of proof an address. There is no allowlist: a new primary
 *    authority passes, and is seen.
 * A price list is another thing: engine/data/sources.json holds what a shop or a maker charges for its own goods, the
 * seller being the origin of its own price. Those are counted apart, still never from a secondary site, and the six price
 * pages a seller keeps under /blog/ are named one by one in `PRICE_BLOGS`: a seventh fails.
 * `sourceProblems` is pure, for tests/source-guard.test.ts. The fix is the citation, never this file.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Blog and learning pages, on any host: a bank's own included. */
export const BLOG_PATH = /\/(?:blogs?|knowledge-cent(?:er|re)|learning-cent(?:er|re))(?=[/?#]|$)/i;
export const BLOG_HOST = /^(?:www\.)?blogs?\.|\.(?:blogspot|wordpress|substack|hashnode|ghost)\.[a-z]+$|(?:^|\.)medium\.com$/i;

/** Sites that retell another's rule, rate or news. A host matches with every subdomain; add one as it turns up. */
export const SECONDARY = {
  'loan aggregator or fintech': ['bankbazaar.com', 'paisabazaar.com', 'policybazaar.com', 'moneycontrol.com', 'creditmantri.com', 'deal4loans.com', 'loanbaba.com', 'mymoneymantra.com', 'andromedaloans.com', 'urbanmoney.com', 'wishfin.com', 'dialabank.com', 'rupeek.com', 'lendingkart.com', 'indifi.com', 'flexiloans.com', 'neogrowth.in', 'ziploan.in', 'cred.club', 'groww.in', 'zerodha.com', 'etmoney.com', 'scripbox.com', 'fincash.com', 'magnifymoney.com', 'nerdwallet.com', 'bankrate.com', 'investopedia.com', 'calculator.net', 'emicalculator.net', 'sarkariyojana.com', 'startuptalky.com', 'jagoinvestor.com', 'navi.com', 'kreditbee.in', 'moneyview.in', 'moneytap.com', 'finology.in', 'corporatefinanceinstitute.com', 'wallstreetmojo.com', 'financestrategists.com'],
  'tax, CA or law blog': ['cleartax.in', 'taxguru.in', 'caclubindia.com', 'tax2win.in', 'taxmann.com', 'taxscan.in', 'a2ztaxcorp.com', 'a2ztaxcorp.net', 'gsthero.com', 'indiafilings.com', 'vakilsearch.com', 'zolvit.com', 'legalraasta.com', 'ebizfiling.com', 'corpbiz.io', 'enterslice.com', 'swaritadvisors.com', 'quicko.com', 'taxbuddy.com', 'mondaq.com', 'lexology.com', 'livelaw.in', 'barandbench.com', 'legalserviceindia.com', 'indiankanoon.org', 'ibclaw.in', 'taxtmi.com', 'irisgst.com', 'mastersindia.co', 'saginfotech.com', 'foodsafetystandard.in', 'setindiabiz.com', 'professionalutilities.com'],
  'project-report seller or consultant': ['sharda-associates.in', 'shardaassociates.in', 'finline.in', 'niir.org', 'entrepreneurindia.co', 'projectreportbank.com', 'indiastudychannel.com', 'asiafarming.com', 'agrifarming.in', 'pashudhanpraharee.com', 'hotelierindia.com', 'restaurantindia.in', 'petpooja.com', 'posist.com'],
  'property or home portal': ['magicbricks.com', '99acres.com', 'housing.com', 'nobroker.in', 'makaan.com', 'squareyards.com', 'commonfloor.com', 'brickandbolt.com', 'happho.com', 'civiconcepts.com'],
  'news': ['economictimes.com', 'indiatimes.com', 'livemint.com', 'business-standard.com', 'thehindu.com', 'thehindubusinessline.com', 'financialexpress.com', 'ndtv.com', 'ndtvprofit.com', 'hindustantimes.com', 'indianexpress.com', 'news18.com', 'india.com', 'indiatoday.in', 'businesstoday.in', 'cnbctv18.com', 'zeebiz.com', 'zeenews.com', 'aajtak.in', 'jagran.com', 'bhaskar.com', 'amarujala.com', 'theprint.in', 'thewire.in', 'scroll.in', 'firstpost.com', 'outlookindia.com', 'outlookmoney.com', 'deccanherald.com', 'tribuneindia.com', 'telegraphindia.com', 'inc42.com', 'yourstory.com', 'entrackr.com', 'medianama.com', 'reuters.com', 'bloomberg.com', 'forbes.com', 'forbesindia.com', 'fortuneindia.com', 'aninews.in', 'businessworld.in', 'knnindia.co.in', 'krishijagran.com', 'drishtiias.com'],
  'forum, wiki or shared upload': ['wikipedia.org', 'wikimedia.org', 'wikihow.com', 'fandom.com', 'quora.com', 'reddit.com', 'stackexchange.com', 'stackoverflow.com', 'scribd.com', 'slideshare.net', 'issuu.com', 'academia.edu', 'coursehero.com', 'youtube.com', 'youtu.be', 'facebook.com', 'instagram.com', 'linkedin.com', 'twitter.com', 'x.com', 't.me', 'telegram.org', 'pinterest.com', 'testbook.com', 'byjus.com', 'govtschemes.in', 'pdffiller.com', 'studocu.com'],
};

/** Ours, and the names a file format or a style sheet must carry: never a citation. */
const VOCAB = /(?:^|\.)(?:arthaganit\.com|schema\.org|w3\.org|purl\.org|openxmlformats\.org|schemas\.microsoft\.com|sitemaps\.org|ns\.adobe\.com|tailwindcss\.com|foo\.bar|localhost|example\.(?:com|org|in)|[a-z.-]*\.test)$/i;
/** What the site runs on, not what it cites. */
const SERVICE = /(?:^|\.)(?:googleapis\.com|googlesyndication\.com|razorpay\.com|doubleclick\.net|adssettings\.google\.com|aboutads\.info)$/i;
export const SOVEREIGN = /(?:^|\.)(?:gov|nic|bank|fin)\.in$/i;

/** A seller's price page that it keeps under /blog/ (engine/data/sources.json, October 2026): its own price for its own goods. */
export const PRICE_BLOGS = ['https://terazzo.in/blog/terrazzo-flooring-cost-per-sqft-2025/', 'https://www.aiswindows.com/blog/sliding-window-price-in-india', 'https://princerailing.com/blog/stainless-steel-railing-price-per-foot-india', 'https://safaiwale.in/blog/house-cleaning-services-cost-delhi-india-2026-price-guide/', 'https://www.nibavlifts.com/blog/4-person-home-lift-price-in-india/', 'https://solarsquare.in/blog/3-kw-solar-plant-price/'];

/** Every outside address in a text, once each. */
export const urlsIn = (text) => [...new Set([...text.replace(/\\\//g, '/').replace(/&amp;/g, '&').matchAll(/https?:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'<>`\\{}|)\]]*/gi)].map((m) => m[0].replace(/[.,;:]+$/, '')))];
const parts = (url) => { const m = url.match(/^https?:\/\/([^/?#:]+)[^/?#]*([^?#]*)/i); return { host: (m?.[1] ?? '').toLowerCase(), path: m?.[2] ?? '' }; };

/** What kind of secondary site an address is, or undefined. An entry with a path ("host/path") bans that path alone. */
export function secondaryOf(url) {
  const { host, path } = parts(url);
  for (const [kind, list] of Object.entries(SECONDARY)) for (const x of list) {
    const [h, ...p] = x.split('/');
    if ((host === h || host.endsWith(`.${h}`)) && (!p.length || path.toLowerCase().startsWith(`/${p.join('/')}`))) return kind;
  }
  return undefined;
}

/** files: { name, text }[]; prices: the addresses of the price list. Gives the failures, and the addresses to sign off. */
export function sourceProblems(files, prices = []) {
  const price = new Set(prices), bad = [], signoff = new Map(), services = new Set();
  let sovereign = 0, priced = 0;
  const seen = new Map();
  for (const { name, text } of files) for (const url of urlsIn(text)) { if (!seen.has(url)) seen.set(url, new Set()); seen.get(url).add(name); }
  for (const [url, names] of seen) {
    const { host, path } = parts(url), at = [...names].slice(0, 3).join(', ') + (names.size > 3 ? ` and ${names.size - 3} more` : '');
    if (VOCAB.test(host)) continue;
    const kind = secondaryOf(url);
    if (kind) { bad.push(`${url} (${at}): a ${kind}; cite the authority that made the rule or sets the rate`); continue; }
    if ((BLOG_PATH.test(path) || BLOG_HOST.test(host)) && !(price.has(url) && PRICE_BLOGS.includes(url))) { bad.push(`${url} (${at}): a blog or learning page, even on an official domain; cite the circular, the scheme document or the product page`); continue; }
    if (SERVICE.test(host)) { services.add(host); continue; }
    if (price.has(url)) { priced++; continue; }
    if (SOVEREIGN.test(host)) { sovereign++; continue; }
    if (!signoff.has(host)) signoff.set(host, []);
    signoff.get(host).push({ url, at });
  }
  return { bad, signoff: [...signoff].sort(([a], [b]) => a.localeCompare(b)), sovereign, priced, services: [...services].sort() };
}

export async function filesUnder(dir, re, name = '') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name), n = name ? `${name}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await filesUnder(p, re, n)));
    else if (re.test(e.name)) out.push({ name: n.split(sep).join('/'), text: await readFile(p, 'utf8') });
  }
  return out;
}
/** The rules, the site's source and the Worker's: what a test can read before any build. */
export const sourceFiles = async (root) => (await Promise.all([['engine', /\.(ts|json)$/], ['site/src', /\.(ts|tsx|astro|json|css|mjs)$/], ['worker/src', /\.ts$/]].map(([d, re]) => filesUnder(join(root, d), re, d)))).flat();
export const priceList = async (root) => urlsIn(await readFile(join(root, 'engine', 'data', 'sources.json'), 'utf8'));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const built = await filesUnder(join(root, 'site', 'dist'), /\.(html|txt|xml|js|json|css|svg)$/, 'dist')
    .then((fs) => fs.filter((f) => !f.name.startsWith('dist/fonts/')))
    .catch(() => { console.error('source-guard: no site/dist; run `npm run build` first.'); process.exit(1); });
  const { bad, signoff, sovereign, priced, services } = sourceProblems([...built, ...(await sourceFiles(root))], await priceList(root));
  if (signoff.length) console.log(`For sign-off in the pull request, each outside .gov.in, .nic.in, .bank.in and .fin.in:\n${signoff.map(([h, us]) => `- ${h}\n${us.map((u) => `    ${u.url} (${u.at})`).join('\n')}`).join('\n')}`);
  if (bad.length) { console.error(`source-guard: ${bad.length} secondary source${bad.length === 1 ? '' : 's'}:\n- ${bad.join('\n- ')}`); process.exit(1); }
  console.log(`source-guard: ${built.filter((f) => f.name.endsWith('.html')).length} built pages and the rules behind them: no secondary site and no blog page; ${sovereign} government or bank addresses, ${signoff.length} other hosts listed above, ${priced} sellers' own price pages in the construction price list, ${services.length} services the site runs on.`);
}
