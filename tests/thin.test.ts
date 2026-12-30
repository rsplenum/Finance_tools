/**
 * The thin-page check's rules (scripts/thin.mjs, SEO2a): a whole guide passes, and each of the five tests fails alone.
 */
import { describe, expect, it } from 'vitest';
import { thinViolations, MIN_FIGS, MAX_SIMILAR, maskedWords, similarity } from '../scripts/thin.mjs';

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
    const live = (box: string) => run(guide('Pooja', { calc: `<p data-live>Change any figure. Both update live.</p><div data-calc><p>${box}</p><input value="1"></div>` })).join();
    expect(live('The example: Pooja.')).toBe('');
    expect(live('Example: a snack unit.')).toBe('');
    expect(live('Pooja.')).toMatch(/not marked as the example/);
    expect(run(guide('Pooja', { calc: '<div data-calc><p>Change any figure.</p><input value="1"><input value="" data-blank-rule></div>' }))).toEqual([]);
  });
  it('takes a format page\'s file and tool button in place of a calculator (Archetype 3), and fails either missing', () => {
    const format = (dl: string, tool: string) => guide('Kiran', { calc: `${dl}${tool}` }).replace('<article data-guide-page>', '<article data-guide-page data-format>');
    const dl = '<a data-download href="/cma/excel/k.xlsx" download>Download</a>', tool = '<a data-tool-button href="/cma/">Make yours</a>';
    expect(run(format(dl, tool))).toEqual([]);
    expect(run(format('', tool))[0]).toMatch(/no file of its case to download/);
    expect(run(format('<a data-download href="/cma/">Download</a>', tool))[0]).toMatch(/no file of its case to download/);
    expect(run(format(dl, ''))[0]).toMatch(/no button into its tool/);
  });
  it('fails a paragraph shared with another guide', () => expect(run(guide('Pooja'), guide('Pooja')).join()).toMatch(/a paragraph also on \/dscr\/a\//));
  it('fails no breadcrumb, no canonical, or a guide its hub does not list', () => {
    expect(run(guide('Pooja', { crumbs: '' }))[0]).toMatch(/no breadcrumb/);
    expect(run(guide('Pooja', { canon: '' }))[0]).toMatch(/no canonical/);
    expect(thinViolations([{ path: '/dscr/', html: '' }, { path: '/dscr/a/', html: guide('Pooja') }])[0]).toMatch(/does not link it/);
  });
  it('fails a source with no date', () => expect(run(guide('Pooja', { source: 'An example case.' }))[0]).toMatch(/no source with a date/));
  it('masks rupees, percentages, years and other numbers before comparing two guides', () => {
    expect(maskedWords('<main><p>A loan of ₹12,50,000 at 9.5% for 2026-27, 7 years.</p></main>').join(' ')).toBe('a loan of #amt at #pct for #yr #n years');
  });
  it('fails two guides of one hub that are one text with the figures swapped, and passes two told from their own cases', () => {
    const body = (n: string) => Array.from({ length: 12 }, (_, i) => `<p>Line ${i}: the unit sells ${n} per month, its margin ${i + 7}%, and pays a term loan from the year's cash.</p>`).join('');
    const twin = (n: string) => guide('Asha', { calc: `<div data-calc><p>Change any figure.</p><input value="${n}"></div>` }).replace('</article>', `${body(n)}</article>`);
    expect(similarity(maskedWords(twin('₹4,00,000')), maskedWords(twin('₹9,10,000')))).toBeGreaterThan(MAX_SIMILAR);
    expect(run(twin('₹4,00,000'), twin('₹9,10,000')).join()).toMatch(/reads like \/dscr\/a\/ with the figures swapped/);
    expect(similarity(maskedWords('<p>A dairy of ten buffaloes sells milk twice a day to the village collection centre.</p>'), maskedWords('<p>A bakery bakes bread at dawn and sells through four tea shops near the bus stand.</p>'))).toBe(0);
  });
});
