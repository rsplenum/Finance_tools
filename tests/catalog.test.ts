/**
 * CAT1 (D-TECH-150): the page register (site/src/seo/catalog.ts) holds every shortlist page once, with its batch and its
 * hub, and the lists drawn from it (the hubs, /site-map/, llms.txt, sitemap.xml) agree with it. The build fails a page
 * it made that the register lacks (site/sitemap.mjs, registerGaps), checked here on fixtures.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { HUBS, catalog, catalogProblems, hubLinks, isUnlisted, livePages, llmsGroups, siteMapGroups } from '../site/src/seo/catalog';
import { registerGaps, sitemapPaths } from '../site/sitemap.mjs';

/** The shortlist's 35 page rows, read from the shortlist itself (`docs/seo/…-2026-12.md`): every path in backticks under a batch. */
const shortlist = readFileSync('docs/seo/arthaganit-seo-topic-shortlist-2026-12.md', 'utf8');

describe('the page register', () => {
  it('has no fault of its own', () => {
    expect(catalogProblems()).toEqual([]);
  });
  it('catches a page listed twice, an unlisted hub and a planned page with no plan', () => {
    const live = { name: 'x', group: 'Home' as const, index: true, onMap: true, status: 'live' as const, archetype: 'page' as const };
    expect(catalogProblems([
      { ...live, path: '/', parent: '/' },
      { ...live, path: '/a/', parent: '/' },
      { ...live, path: '/a/', parent: '/' },
      { ...live, path: '/b/', parent: '/c/', index: false },
      { ...live, path: '/c/', parent: '/b/' },
      { ...live, path: '/d/', parent: '/', status: 'planned' },
    ]).filter((p) => !p.includes('in PLAN'))).toEqual([
      '/a/: listed twice',
      '/c/: its hub /b/ is unlisted',
      '/d/: planned with no batch or search (PLAN)',
    ]);
  });
  it('holds every page the shortlist names, live or planned (a scheme named short, as `/pmegp/`, under the project report)', () => {
    const named = [...new Set([...shortlist.matchAll(/`(\/[a-z0-9/-]+\/)`/g)].map((m) => m[1]))];
    expect(named.length).toBeGreaterThanOrEqual(60);
    const has = (p: string) => catalog().some((e) => e.path === p);
    expect(named.filter((p) => !has(p) && !has(`/project-report${p}`))).toEqual([]);
  });
  it('plans the shortlist\'s 40 rows (38 new pages and 2 upgrades, the heading\'s "35" a round figure; row 43 folded into /cma/working-capital/), each with a batch and a search; the 2 landing pages, /cma/excel/, /cma/cc-limit/, /project-report/excel/, /dscr/excel/, /projections/balance-sheet-for-bank-loan/ and the two samples live (TRUST, B1-1 to B1-6)', () => {
    const planned = catalog().filter((e) => e.status === 'planned');
    expect(planned.filter((e) => !e.plan?.keyword)).toEqual([]);
    expect(planned.filter((e) => e.archetype !== 'landing').length).toBe(29);
    expect(planned.filter((e) => e.archetype === 'landing').map((e) => e.path)).toEqual([]);
    expect(catalog().filter((e) => e.status === 'live' && e.plan).map((e) => e.path).sort()).toEqual(['/cma/cc-limit/', '/cma/excel/', '/dscr/excel/', '/for-cas/', '/methodology/', '/project-report/dairy-farm/', '/project-report/excel/', '/project-report/hotel/', '/project-report/poultry-farm/', '/project-report/restaurant/', '/projections/balance-sheet-for-bank-loan/', '/samples/cma-data/', '/samples/project-report/']);
  });
  it('splits the plan into three batches, Batch 1 holding the formats, the CC limit, the balance sheet and the two landing pages', () => {
    const batch1 = catalog().filter((e) => e.plan?.batch === 1).map((e) => e.path).sort();
    expect(batch1).toEqual(['/cma/cc-limit/', '/cma/excel/', '/dscr/excel/', '/for-cas/', '/methodology/', '/project-report/excel/',
      '/projections/balance-sheet-for-bank-loan/', '/samples/cma-data/', '/samples/project-report/']);
    expect(new Set(catalog().filter((e) => e.plan).map((e) => e.plan!.batch))).toEqual(new Set([1, 2, 3]));
  });
  it('puts the CMA data in Excel first on the CMA hub', () => {
    expect(hubLinks(HUBS.cma.path)[0].path).toBe('/cma/excel/');
  });
  it('gives every industry page the industry shape, the dairy and poultry farms, the restaurant and the hotel the live ones', () => {
    const industries = catalog().filter((e) => e.archetype === 'industry');
    expect(industries.filter((e) => e.status === 'live').map((e) => e.path)).toEqual(['/project-report/dairy-farm/', '/project-report/poultry-farm/', '/project-report/restaurant/', '/project-report/hotel/']);
    expect(industries.every((e) => e.parent === HUBS.report.path && e.refTable)).toBe(true);
  });
  it('keeps the account, clients and cases pages out of search and off the site map', () => {
    expect(isUnlisted('/account/')).toBe(true);
    expect(isUnlisted('/clients/')).toBe(true);
    expect(isUnlisted('/cases/')).toBe(true);
    expect(isUnlisted('/dscr/')).toBe(false);
    const onMap = siteMapGroups().flatMap((g) => g.links.map((l) => l.href));
    expect(onMap.filter((p) => ['/account/', '/clients/', '/cases/'].includes(p))).toEqual([]);
  });
  it('lists only live pages on the site map, the hubs and llms.txt', () => {
    const planned = new Set(catalog().filter((e) => e.status === 'planned').map((e) => e.path));
    const shown = [...siteMapGroups().flatMap((g) => g.links.map((l) => l.href)), ...llmsGroups().flatMap((g) => g.links.map((l) => l.href)),
      ...Object.values(HUBS).flatMap((h) => hubLinks(h.path).map((e) => e.path))];
    expect(shown.filter((p) => planned.has(p))).toEqual([]);
  });
  it('puts the specimen first on the project report hub, then its guides', () => {
    expect(hubLinks(HUBS.report.path)[0].path).toBe('/project-report/specimen/');
    expect(hubLinks(HUBS.report.path).map((e) => e.path)).toContain('/project-report/dairy-farm/');
  });
  it('gives every live guide a hub that is a live tool page', () => {
    const tools = new Set(livePages().filter((e) => e.archetype === 'tool').map((e) => e.path));
    const guides = livePages().filter((e) => ['guide', 'rule', 'industry'].includes(e.archetype));
    expect(guides.filter((e) => !tools.has(e.parent)).map((e) => e.path)).toEqual([]);
  });
});

describe('sitemap.xml and the build', () => {
  const entries = [
    { path: '/', status: 'live' }, { path: '/a/', status: 'live' }, { path: '/b/', status: 'planned' },
  ];
  it('passes when the build made exactly the live pages', () => {
    expect(registerGaps(['', 'a/', '404/', 'llms.txt'], entries)).toEqual([]);
  });
  it('fails a page built but not registered, a planned page built, and a live page not built', () => {
    expect(registerGaps(['', 'b/', 'c/'], entries)).toEqual([
      '/b/: built, but still marked planned in site/src/seo/catalog.ts: move it to live',
      '/c/: built, but not in the page register (site/src/seo/catalog.ts)',
      '/a/: live in the page register, but the build made no page',
    ]);
  });
  it('leaves the unlisted pages out of the map', () => {
    expect(sitemapPaths(['', 'account/', 'dscr/'], ['/account/'])).toEqual(['/', '/dscr/']);
  });
});
