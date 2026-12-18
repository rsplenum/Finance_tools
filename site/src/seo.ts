/**
 * What machines read about the site (SEO6): the structured data in each page's head and the text of /llms.txt. Every
 * price comes from engine/data/price.json through engine/price.ts (worked twice there), never typed here (rule 12); every
 * tool's name and line from site.ts; nothing is claimed that a page does not say. No FAQPage anywhere (D-BIZ-65).
 *
 * - Home: the Organization (the name Arthaganit alone, no person or firm named: D-BIZ-55) and the WebSite.
 * - A tool page: its WebApplication with `offers`, and a BreadcrumbList (Home, then the tool).
 * - While price.json `live` is false every download is free, so a tool's one offer is free; the day Rahul sets it live,
 *   the paid tools add their document's price, by level for the project report, with no change here.
 */
import PRICE from '../../engine/data/price.json';
import { periodOf, priceLine, type PaperPrice } from '../../engine/price';
import { GST_SAID, LIVE, PAPERS, PLANS } from './prices';
import { CONTACT_EMAIL, MAKER, READY, SITE_NAME, type Tool } from './site';

/** Which paid document each tool page makes (price.json `papers`); a tool not named here has no paid document. */
export const PAPER_OF: Record<string, keyof typeof PRICE.papers> = { '/dscr/': 'dscr', '/project-report/': 'report', '/cma/': 'cma' };

const base = (site: string) => site.replace(/\/$/, '');
const orgId = (site: string) => `${base(site)}/#organization`;
const siteId = (site: string) => `${base(site)}/#website`;
/** The reviewer named in a page's data: the name and About alone; the credential is on About only (Rahul, 18-12-2026, D-BIZ-71). */
/** `line`: the credential too, where the page shows it under the name (the home loan calculator, HLP1, D-BIZ-73). One `@id`, About's
 * Person, so every page's reviewer is the same person. */
/** The reviewer's Person, defined whole on About (`about.astro`); a page names it by its @id, with the name and link. */
export const makerId = (site: string) => `${base(site)}/about/#${MAKER.id}`;
export const reviewer = (site: string) => ({ '@type': 'Person', '@id': makerId(site), name: MAKER.name, url: makerId(site) });

/** The rupees of a price the engine gave in paise, as schema.org wants it: a number, "199" or "234.82". */
const rupees = (paise: number) => (paise / 100).toFixed(paise % 100 ? 2 : 0);

/** The Organization and the WebSite, for the home page alone. */
export function homeData(site: string) {
  const url = `${base(site)}/`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': orgId(site), name: SITE_NAME, url, logo: `${base(site)}/favicon.svg`, email: CONTACT_EMAIL,
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT_EMAIL, availableLanguage: 'en', areaServed: 'IN' } },
      { '@type': 'WebSite', '@id': siteId(site), name: SITE_NAME, url, inLanguage: 'en-IN', publisher: { '@id': orgId(site) } },
    ],
  };
}

/** One schema.org Offer: free, or a document's price; the price before GST, with the GST said when it is charged. */
function offer(name: string, url: string, paise: number, charged = false) {
  const price = rupees(paise);
  return { '@type': 'Offer', name, url, price, priceCurrency: 'INR', availability: 'https://schema.org/InStock',
    ...(charged ? { priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'INR', valueAddedTaxIncluded: false } } : {}) };
}

/** A tool's offers: the free use; once paid downloads are live, each paid document's price as well. */
export function offersOf(path: string, url: string, live = LIVE, papers: PaperPrice[] = PAPERS) {
  const paper = PAPER_OF[path], priced = live && paper ? papers.filter((p) => p.tool === paper) : [];
  const free = offer(priced.length ? 'The answer and a marked preview of the document' : 'Every figure and every download', url, 0);
  return [free, ...priced.map((p) => offer(p.what, url, p.price, p.charged))];
}

/** A tool page's WebApplication (SEO2a) with its offers, and its BreadcrumbList: Home, then the tool. */
export function toolData(site: string, path: string, name: string, description: string, live = LIVE, papers: PaperPrice[] = PAPERS) {
  const url = `${base(site)}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebApplication', name, description, url, applicationCategory: 'FinanceApplication', operatingSystem: 'Any',
        browserRequirements: 'A current web browser', inLanguage: 'en-IN', isAccessibleForFree: true,
        publisher: { '@type': 'Organization', '@id': orgId(site), name: SITE_NAME, url: `${base(site)}/` },
        offers: offersOf(path, url, live, papers) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${base(site)}/` },
        { '@type': 'ListItem', position: 2, name, item: url },
      ] },
    ],
  };
}

export interface Link { name: string; href: string }

/**
 * An answer page (SEO15, SEO15c): a WebPage under its tool, the date its figures were last worked, and its
 * BreadcrumbList (Home, the tool, the page), and its reviewer by name (Rahul, 18-12-2026, D-BIZ-71): the engine works the
 * figures; the reviewer's credential is said on the About page alone.
 */
export function answerData(site: string, path: string, name: string, description: string, tool: Link, checked: string) {
  const url = `${base(site)}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name, description, url, inLanguage: 'en-IN', dateModified: checked, reviewedBy: reviewer(site), isPartOf: { '@id': siteId(site) }, publisher: { '@type': 'Organization', '@id': orgId(site), name: SITE_NAME, url: `${base(site)}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${base(site)}/` },
        { '@type': 'ListItem', position: 2, name: tool.name, item: `${base(site)}${tool.href}` },
        { '@type': 'ListItem', position: 3, name, item: url },
      ] },
    ],
  };
}
export interface LlmsInput { site: string; tools?: Tool[]; guides: { h: string; links: Link[] }[]; samples: Link[]; live?: boolean; papers?: PaperPrice[] }

/**
 * /llms.txt (llmstxt.org): what each tool makes and for whom, the questions answered with a worked case, the sample
 * documents, the prices as price.json has them now, and how to reach us. Built at each build from the same sources as
 * the pages, so it never says what the site does not.
 */
export function llmsTxt({ site, tools = READY, guides, samples, live = LIVE, papers = PAPERS }: LlmsInput): string {
  const abs = (href: string) => `${base(site)}${href}`;
  const link = (l: Link, line?: string) => `- [${l.name}](${abs(l.href)})${line ? `: ${line}` : ''}`;
  const paid = tools.filter((t) => t.href && PAPER_OF[t.href]), free = tools.filter((t) => t.href && !PAPER_OF[t.href]);
  const names = (ts: Tool[]) => { const n = ts.map((t) => (/^[A-Z]{2}/.test(t.name) ? t.name : t.name.charAt(0).toLowerCase() + t.name.slice(1))); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] ?? ''; };
  const out = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_NAME} makes the documents a lender in India reads before a loan, from the figures you type: ${names(tools)}. Every step of the working is shown, and no sign-up is needed.`,
    '',
    'It is used by borrowers, and by the accountants and consultants who prepare documents for them. Every figure is worked out by a fixed calculation, never by AI, and each rule, benchmark and rate it uses carries its source and date.',
    '',
    '## Tools',
    '',
    ...tools.filter((t) => t.href).map((t) => link({ name: t.name, href: t.href! }, [t.what, t.gives].filter(Boolean).join(' '))),
    '',
    ...guides.flatMap((g) => (g.links.length ? [`## ${g.h}`, '', ...g.links.map((l) => link(l)), ''] : [])),
    '## Sample documents',
    '',
    ...samples.map((s) => link({ name: `${s.name} (PDF)`, href: s.href })),
    '',
    '## Prices',
    '',
    live
      ? `The answer and a marked preview of every document are free, with no sign-up. The final copy of the ${names(paid)} is paid:`
      : `Every tool and every download is free today. Once paid downloads start, the final copy of the ${names(paid)} will cost:`,
    '',
    ...papers.map((p) => `- ${p.what}: ${priceLine(p)}`),
    '',
    `Or a plan, which opens every document of every tool: ${PLANS.map((p) => `${p.what}, for ${p.for.toLowerCase()}, ${priceLine(p)} ${periodOf(p)}`).join('; ')}.`,
    '',
    `${GST_SAID} The ${names(free)} have no paid document. Every price: ${abs('/pricing/')}`,
    '',
    '## Contact',
    '',
    `- Email: ${CONTACT_EMAIL}`,
    link({ name: 'Contact', href: '/contact/' }),
    link({ name: 'About', href: '/about/' }),
    link({ name: 'Site map', href: '/site-map/' }),
    '',
  ];
  return out.join('\n');
}
