/** The primary-sources-only guard (scripts/source-guard.mjs; the contract in docs/AI-OVERVIEW-TEMPLATE.md): each rule with a case that fails and one that passes, then the rules and the site's source as they stand. */
import { describe, expect, it } from 'vitest';
import { PRICE_BLOGS, priceList, secondaryOf, sourceFiles, sourceProblems, urlsIn } from '../scripts/source-guard.mjs';

const ROOT = '.';
const of = (url: string, prices: string[] = []) => sourceProblems([{ name: 'a.html', text: `<a href="${url}">x</a>` }], prices);

describe('the primary-sources-only guard', () => {
  it('fails on a blog or learning page, on an official domain too', () => {
    for (const u of ['https://www.sidbi.in/blog/what-is-cgtmse', 'https://www.abc.bank.in/blogs/loans/what-is-emi', 'https://www.abc.bank.in/knowledge-center/emi', 'https://insurer.in/learning-center/x', 'https://insurer.in/learning-centre', 'https://blog.some.gov.in/x']) expect(of(u).bad, u).toHaveLength(1);
    expect(of('https://www.abc.bank.in/personal/home-loan/interest-rates').bad).toEqual([]);
    expect(of('https://ministry.gov.in/weblog-of-tenders').bad).toEqual([]);
  });
  it('fails on a secondary site and its subdomains, never on a name that only contains it', () => {
    for (const u of ['https://en.wikipedia.org/wiki/EMI', 'https://cleartax.in/s/gst-on-hotels', 'https://economictimes.indiatimes.com/a', 'https://www.bankbazaar.com/x', 'https://m.economictimes.com/x', 'https://www.quora.com/q']) expect(of(u).bad, u).toHaveLength(1);
    expect(secondaryOf('https://notcleartax.in.gov.in/a')).toBeUndefined();
    expect(secondaryOf('https://netflix.com/')).toBeUndefined(); // ends in "x.com" as a word, not as a domain
  });
  it('lists an address outside government and bank domains and lets it pass', () => {
    const r = of('https://www.nabard.org/scheme');
    expect(r.bad).toEqual([]);
    expect(r.signoff.map(([h]) => h)).toEqual(['www.nabard.org']);
    for (const u of ['https://pib.gov.in/x', 'https://hotelcloud.nic.in/', 'https://abc.bank.in/rates', 'https://abc.fin.in/rates', 'https://arthaganit.com/dscr/', 'https://schema.org/WebPage']) expect(of(u).signoff, u).toEqual([]);
  });
  it('counts a seller’s own price page apart, and no blog but the ones named', () => {
    expect(of(PRICE_BLOGS[0], [PRICE_BLOGS[0]])).toMatchObject({ bad: [], priced: 1 });
    expect(of(PRICE_BLOGS[0]).bad).toHaveLength(1);
    expect(of('https://shop.in/blog/tile-price', ['https://shop.in/blog/tile-price']).bad).toHaveLength(1);
    expect(of('https://www.magicbricks.com/x', ['https://www.magicbricks.com/x']).bad).toHaveLength(1);
  });
  it('reads an address out of HTML, JSON and a script', () => {
    expect(urlsIn('{"u":"https:\\/\\/a.gov.in\\/b"} see https://c.gov.in/d?x=1&amp;y=2. (https://e.gov.in/f)')).toEqual(['https://a.gov.in/b', 'https://c.gov.in/d?x=1&y=2', 'https://e.gov.in/f']);
  });
  it('finds no secondary source in the rules, the site or the Worker', async () => {
    const files = await sourceFiles(ROOT), prices = await priceList(ROOT);
    expect(files.length).toBeGreaterThan(300);
    expect(sourceProblems(files, prices).bad).toEqual([]);
    for (const u of PRICE_BLOGS) expect(prices, `${u} left the price list: take it out of PRICE_BLOGS`).toContain(u);
  });
});
