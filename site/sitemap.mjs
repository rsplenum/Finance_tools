/**
 * The site map for search engines (MAP1): at the end of each build, `sitemap.xml` lists every indexed page of the page
 * register (site/src/seo/catalog.ts, CAT1) that the build wrote. It fails a build whose `robots.txt` does not point to it,
 * a page the build wrote that the register does not hold, and a live page of the register the build did not write, so no
 * page is orphaned or forgotten. The register comes from `/seo-catalog.json` (site/src/pages/seo-catalog.json.ts), moved
 * here out of the build into `site/.catalog-built.json` (gitignored) for scripts/seo-guard.mjs, so it is never deployed.
 * The map names the address in `site` (astro.config.mjs). robots.txt is a plain file, site/public/robots.txt (Rahul,
 * 28-12-2026): every crawler may read the site, and the search and AI crawlers are each named with an Allow of their own. A
 * named group replaces the `*` group for its crawler, so each repeats the two paths left out: /api/ (the Worker's calls) and
 * Cloudflare's own /cdn-cgi/ (its email-protection link 404s for a crawler, SEO5). Only the standard's lines go in it: no
 * `Content-signal`, which Search Console flags. The 404 page is left out of the map.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';

/** The register's file in the build, and where it is kept after it. */
export const CATALOG_IN_BUILD = 'seo-catalog.json';
export const CATALOG_KEPT = new URL('./.catalog-built.json', import.meta.url);

/** Pages for the team alone or for people signed in (each `index: false` in the register, so `noindex` on its Base): the cases page (API1), the account page (SEO5, 19-12-2026) and the clients page (SEO5, 21-12-2026). Kept here for the tests that read the rule without a build. */
export const UNLISTED = ['/cases/', '/account/', '/clients/'];

/** Files the build writes that are not pages (llms.txt, the sample PDFs and pictures): left out of the map, which lists pages. */
const isFile = (p) => /\.[a-z0-9]+\/?$/i.test(p);

/** The built pages, as clean paths, less the 404 page and the pages kept out of search. */
export const sitemapPaths = (pathnames, unlisted = UNLISTED) => [...new Set(pathnames.filter((p) => !isFile(p)).map((p) => `/${p}`.replace(/\/?$/, '/').replace(/^\/+/, '/')))]
  .filter((p) => p !== '/404/' && !unlisted.includes(p))
  .sort();

/** Pages built but not registered, and live pages registered but not built (pure, for the tests). */
export function registerGaps(built, entries) {
  const live = entries.filter((e) => e.status === 'live').map((e) => e.path);
  const planned = new Set(entries.filter((e) => e.status === 'planned').map((e) => e.path));
  const all = sitemapPaths(built, []);
  return [
    ...all.filter((p) => !live.includes(p)).map((p) => planned.has(p) ? `${p}: built, but still marked planned in site/src/seo/catalog.ts: move it to live` : `${p}: built, but not in the page register (site/src/seo/catalog.ts)`),
    ...live.filter((p) => !all.includes(p)).map((p) => `${p}: live in the page register, but the build made no page`),
  ];
}

export default function sitemap() {
  let site;
  return {
    name: 'finsight-sitemap',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site?.replace(/\/$/, ''); },
      'astro:build:done': async ({ pages, dir }) => {
        if (!site) throw new Error('sitemap: set `site` in astro.config.mjs');
        const at = new URL(CATALOG_IN_BUILD, dir);
        const entries = JSON.parse(await readFile(at, 'utf8'));
        await writeFile(CATALOG_KEPT, JSON.stringify(entries, null, 1));
        await rm(at);
        const gaps = registerGaps(pages.map((p) => p.pathname), entries);
        if (gaps.length) throw new Error(`sitemap: the build and the page register disagree:\n${gaps.join('\n')}`);
        const unlisted = entries.filter((e) => !e.index).map((e) => e.path);
        const urls = sitemapPaths(pages.map((p) => p.pathname), unlisted).map((p) => `  <url><loc>${site}${p}</loc></url>`);
        await writeFile(new URL('sitemap.xml', dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
        const robots = await readFile(new URL('robots.txt', dir), 'utf8').catch(() => '');
        if (!robots.split('\n').includes(`Sitemap: ${site}/sitemap.xml`)) throw new Error(`sitemap: site/public/robots.txt must hold the line "Sitemap: ${site}/sitemap.xml"`);
      },
    },
  };
}
