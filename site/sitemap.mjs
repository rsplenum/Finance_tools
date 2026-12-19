/**
 * The site map for search engines (MAP1): at the end of each build, `sitemap.xml` lists every page the build wrote, so a
 * new page joins it by itself, and `robots.txt` points to it. Both name the address in `site` (astro.config.mjs), the
 * pages.dev address until LAUNCH moves the site to its own domain. Crawling stays allowed: the `noindex` header
 * (site/public/_headers) keeps the pages out of search results until LAUNCH, and a crawler blocked by robots.txt would
 * never read that header; robots.txt stays open to every crawler, AI crawlers included, and /llms.txt (SEO6, site/src/pages/llms.txt.ts)
 * says the site plainly for them. The 404 page is left out; the site check fails a built page missing from the map.
 */
import { writeFile } from 'node:fs/promises';

/** Pages for the team alone, on no menu and in no map (each marked `unlisted` on its Base): the cases page (API1), and the account page (sign-in, nothing for a searcher; SEO5, 19-12-2026: `noindex`, out of sitemap.xml, still on the menu and /site-map/ for people). */
export const UNLISTED = ['/cases/', '/account/'];

/** Files the build writes that are not pages (llms.txt, the sample PDFs and pictures): left out of the map, which lists pages. */
const isFile = (p) => /\.[a-z0-9]+\/?$/i.test(p);

export const sitemapPaths = (pathnames) => [...new Set(pathnames.filter((p) => !isFile(p)).map((p) => `/${p}`.replace(/\/?$/, '/').replace(/^\/+/, '/')))]
  .filter((p) => p !== '/404/' && !UNLISTED.includes(p))
  .sort();

export default function sitemap() {
  let site;
  return {
    name: 'finsight-sitemap',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site?.replace(/\/$/, ''); },
      'astro:build:done': async ({ pages, dir }) => {
        if (!site) throw new Error('sitemap: set `site` in astro.config.mjs');
        const urls = sitemapPaths(pages.map((p) => p.pathname)).map((p) => `  <url><loc>${site}${p}</loc></url>`);
        await writeFile(new URL('sitemap.xml', dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
        await writeFile(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
      },
    },
  };
}
