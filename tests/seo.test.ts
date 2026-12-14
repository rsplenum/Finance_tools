/**
 * SEO6: the structured data and /llms.txt (site/src/seo.ts). Each price is checked against price.json's own rupees, read
 * here a second way (the file's whole rupees, not the engine's paise), so a price typed or worked wrongly in seo.ts fails.
 */
import { describe, expect, it } from 'vitest';
import PRICE from '../engine/data/price.json';
import { papersAt } from '../site/src/prices';
import { PAPER_OF, homeData, llmsTxt, offersOf, toolData } from '../site/src/seo';
import { READY, CONTACT_EMAIL } from '../site/src/site';
import { sitemapPaths } from '../site/sitemap.mjs';
import { dscrGuides } from '../site/src/guide/dscr-guides';

const SITE = 'https://arthaganit.com/';
const papers = papersAt();
/** Every document's price in rupees, straight from the file: a paper with one price, or each of its levels. */
const fileRupees = (tool: string) => {
  const p = PRICE.papers[tool as keyof typeof PRICE.papers] as { rupees?: number; levels?: Record<string, { rupees: number }> };
  return p.levels ? Object.values(p.levels).map((l) => l.rupees) : [p.rupees!];
};

describe('home: Organization and WebSite', () => {
  const g = homeData(SITE)['@graph'];
  it('names the site, its address and the contact address, and no person', () => {
    expect(g.map((n) => n['@type'])).toEqual(['Organization', 'WebSite']);
    expect(g[0]).toMatchObject({ name: 'Arthaganit', url: 'https://arthaganit.com/', email: CONTACT_EMAIL });
    expect(g[1]).toMatchObject({ url: 'https://arthaganit.com/', publisher: { '@id': g[0]['@id'] } });
    expect(JSON.stringify(g)).not.toMatch(/founder|employee|Person|FAQ/);
  });
});

describe('a tool page: WebApplication with offers, and its breadcrumb', () => {
  it('every tool page has one, Home then the tool', () => {
    for (const t of READY) {
      const [app, crumbs] = toolData(SITE, t.href, t.name, t.what)['@graph'];
      expect(app).toMatchObject({ '@type': 'WebApplication', url: `https://arthaganit.com${t.href}`, isAccessibleForFree: true });
      expect(crumbs.itemListElement?.map((i: { item: string }) => i.item)).toEqual(['https://arthaganit.com/', `https://arthaganit.com${t.href}`]);
    }
  });
  it('while downloads are free (live false), one free offer and no price', () => {
    for (const t of READY) {
      const o = offersOf(t.href, t.href, false, papers);
      expect(o.map((x) => x.price)).toEqual(['0']);
    }
  });
  it('once live, each paid tool adds its document at the file’s price, by level for the report; a free tool stays free', () => {
    for (const t of READY) {
      const o = offersOf(t.href, t.href, true, papers), paper = PAPER_OF[t.href];
      expect(o[0].price).toBe('0');
      expect(o.slice(1).map((x) => Number(x.price))).toEqual(paper ? fileRupees(paper) : []);
      expect(o.every((x) => x.priceCurrency === 'INR')).toBe(true);
    }
    expect(Object.keys(PAPER_OF).sort()).toEqual(['/cma/', '/dscr/', '/project-report/']);
  });
  it('with GST charged, the price stays before GST and says so', () => {
    const o = offersOf('/dscr/', '/dscr/', true, papersAt({ charged: true, pct: 18 }));
    expect(o[1]).toMatchObject({ price: String(PRICE.papers.dscr.rupees), priceSpecification: { valueAddedTaxIncluded: false } });
  });
});

describe('/llms.txt', () => {
  const guides = [{ h: 'DSCR questions', links: dscrGuides().map((g) => ({ name: g.question, href: `/dscr/${g.slug}/` })) }];
  const samples = [{ name: 'DSCR statement', href: '/samples/dscr-statement.pdf' }];
  const free = llmsTxt({ site: SITE, guides, samples, live: false, papers });
  const live = llmsTxt({ site: SITE, guides, samples, live: true, papers });
  it('starts as llmstxt.org asks: the name, then a one-line summary', () => {
    expect(free.split('\n').slice(0, 3)).toEqual(['# Arthaganit', '', expect.stringMatching(/^> Arthaganit makes the documents a lender/)]);
  });
  it('links every tool, every guide given and each sample, on the site’s address', () => {
    for (const t of READY) expect(free).toContain(`[${t.name}](https://arthaganit.com${t.href}): ${t.what}`);
    for (const g of guides[0].links) expect(free).toContain(`[${g.name}](https://arthaganit.com${g.href})`);
    expect(free).toContain('(https://arthaganit.com/samples/dscr-statement.pdf)');
  });
  it('gives each document’s and each plan’s price as the file has it, and the contact address', () => {
    for (const tool of Object.keys(PRICE.papers)) for (const r of fileRupees(tool)) expect(free).toMatch(new RegExp(`: ₹${r.toLocaleString('en-IN')}\\b`));
    for (const p of Object.values(PRICE.plans)) expect(free).toContain(`${p.what}, for ${p.for.toLowerCase()}, ₹${p.rupees.toLocaleString('en-IN')}`);
    expect(free).toContain(`Email: ${CONTACT_EMAIL}`);
    expect(free).toContain('https://arthaganit.com/pricing/');
  });
  it('says free today while live is false, and what is paid once it is', () => {
    expect(free).toContain('Every tool and every download is free today.');
    expect(live).toContain('The final copy of the DSCR statement, project report and CMA data is paid:');
    expect(live).not.toContain('free today');
  });
  it('holds no FAQ, no "Rs." and no word "paper"', () => {
    expect(free).not.toMatch(/FAQ|Rs\.|\bpapers?\b/i);
  });
});

describe('the site map lists pages, never the files the build writes', () => {
  it('leaves out llms.txt, the sample PDFs and pictures', () => {
    expect(sitemapPaths(['', 'dscr/', 'llms.txt', 'samples/dscr-statement.pdf', 'samples/dscr.webp'])).toEqual(['/', '/dscr/']);
  });
});
