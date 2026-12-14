/**
 * The thin-page check's rules (scripts/thin.mjs, SEO2a): a whole guide passes, and each of the five tests fails alone.
 */
import { describe, expect, it } from 'vitest';
import { thinViolations, MIN_FIGS } from '../scripts/thin.mjs';

const crumb = '<nav aria-label="Breadcrumb"></nav><script type="application/ld+json">{"@type":"BreadcrumbList"}</script>';
const guide = (own: string, o: { figs?: number; calc?: string; source?: string; crumbs?: string; canon?: string } = {}) =>
  `<html><head>${o.canon ?? '<link rel="canonical" href="x">'}</head><body><article data-guide-page>${o.crumbs ?? crumb}
  ${'<dd data-fig>1.38</dd>'.repeat(o.figs ?? MIN_FIGS)}<p>${own} worked its own lowest year for the page here.</p>
  <p data-source>${o.source ?? `${own} is an example case, its loan drawn in November 2026.`}</p>
  ${o.calc ?? '<div data-calc><p>The example: Pooja, 2027-28. Change any figure.</p><input value="4,06,248"><input value="1,50,000"></div>'}</article></body></html>`;
const hub = { path: '/dscr/', html: '<a href="/dscr/a/"></a><a href="/dscr/b/"></a>' };
const run = (a: string, b = guide('Lakshmi')) => thinViolations([hub, { path: '/dscr/a/', html: a }, { path: '/dscr/b/', html: b }]);

describe('thin-page check', () => {
  it('passes two guides, each with its own case', () => expect(run(guide('Pooja'))).toEqual([]));
  it('fails too few figures of the case', () => expect(run(guide('Pooja', { figs: MIN_FIGS - 1 }))[0]).toMatch(/figures of its own case/));
  it('fails a calculator that opens empty or unmarked, or none', () => {
    expect(run(guide('Pooja', { calc: '<div data-calc><p>Change any figure.</p><input value=""></div>' }))[0]).toMatch(/does not open filled/);
    expect(run(guide('Pooja', { calc: '<div data-calc><input value="1"></div>' }))[0]).toMatch(/not marked as the example/);
    expect(run(guide('Pooja', { calc: '' }))[0]).toMatch(/no calculator/);
  });
  it('fails a paragraph shared with another guide', () => expect(run(guide('Pooja'), guide('Pooja')).join()).toMatch(/a paragraph also on \/dscr\/a\//));
  it('fails no breadcrumb, no canonical, or a guide its hub does not list', () => {
    expect(run(guide('Pooja', { crumbs: '' }))[0]).toMatch(/no breadcrumb/);
    expect(run(guide('Pooja', { canon: '' }))[0]).toMatch(/no canonical/);
    expect(thinViolations([{ path: '/dscr/', html: '' }, { path: '/dscr/a/', html: guide('Pooja') }])[0]).toMatch(/does not link it/);
  });
  it('fails a source with no date', () => expect(run(guide('Pooja', { source: 'An example case.' }))[0]).toMatch(/no source with a date/));
});
