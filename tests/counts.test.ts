/** ANALYTICS1: the private counts page's view of GET /stats, and the page kept out of search. Shares worked by hand. */
import { describe, it, expect } from 'vitest';
import { filledDays, funnelRows, funnelTop, share } from '../site/src/counts/view';
import { shape } from '../worker/src/stats-shape';
import { isUnlisted, siteMapGroups } from '../site/src/seo/catalog';

const stats = shape(7, '2026-12-14T00:00', [{ day: '2026-12-16', visits: 12, search: 5 }, { day: '2026-12-20', visits: 8, search: 3 }], [],
  [{ name: 'preview-dscr', n: 40 }, { name: 'checkout-dscr', n: 12 }, { name: 'paid-dscr', n: 9 }, { name: 'download-dscr', n: 11 }, { name: 'preview-cma', n: 3 }]);

describe('the counts page', () => {
  it('totals the days and fills every tool and step', () => {
    expect(stats.visits).toBe(20);
    expect(stats.search).toBe(8);
    expect(stats.paper.report).toEqual({ preview: 0, checkout: 0, paid: 0, download: 0 });
    expect(stats.paper.cma.preview).toBe(3);
  });

  it('gives checkout as a share of previews and paid of checkouts, never downloads', () => {
    // 12 of 40 = 30%; 9 of 12 = 75%.
    expect(funnelRows(stats.paper.dscr).map((r) => [r.step, r.n, r.rate])).toEqual([
      ['preview', 40, undefined], ['checkout', 12, '30% of previews'], ['paid', 9, '75% of checkouts'], ['download', 11, undefined],
    ]);
    // Nothing to share out of: no share said.
    expect(funnelRows(stats.paper.report).every((r) => r.rate === undefined)).toBe(true);
    expect(share(1, 3)).toBe(33);
    expect(share(2, 3)).toBe(67);
    expect(share(5, 0)).toBeUndefined();
    expect(funnelTop(stats)).toBe(40);
  });

  it('shows every day of the period, a day with no views as 0', () => {
    const days = filledDays(stats, new Date('2026-12-20T15:00:00Z'));
    expect(days.map((d) => d.day)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    expect(days.map((d) => d.visits)).toEqual([0, 0, 12, 0, 0, 0, 8]);
  });

  it('is kept out of search and off the site map', () => {
    expect(isUnlisted('/counts/')).toBe(true);
    expect(siteMapGroups().flatMap((g) => g.links.map((l) => l.href))).not.toContain('/counts/');
  });
});
