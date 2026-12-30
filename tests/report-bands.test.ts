/**
 * RANGE1 (D-UX-438): the usual bands by trade. A figure past a band asks to be confirmed and never blocks; only the side
 * that flatters the case asks; a kind with no sourced band is never asked; a figure the page assumed is never asked.
 * Bands from engine/data/report/bands.json (RBI OBICUS, listed companies' results, the inflation target); each figure
 * below worked by hand or apart from the engine.
 */
import { describe, expect, it } from 'vitest';
import { BANDS, edgeOf, reportBands } from '../engine/report-bands';
import { reportLimits } from '../engine/report-review';
import type { ReportInput } from '../engine/report';
import { bandsByBox, confirmBand } from '../site/src/report/limits';
import { EMPTY, type ReportState } from '../site/src/report/model';
import { CASE_R } from './report.test';

const ids = (x: ReportInput, k: Parameters<typeof reportBands>[1]) => reportBands(x, k).map((b) => b.id);

describe('the data file', () => {
  it('every band is dated and sourced, its source checked against the page', () => {
    expect(BANDS.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const b of BANDS.bands) {
      const s = BANDS.sources.find((x) => x.id === b.source);
      expect(s?.where).toMatch(/^https:\/\/www\.rbi\.org\.in\//);
      expect(s?.checked).toBe(true);
      expect(b.usual[0]).toBeLessThanOrEqual(b.usual[1]);
      expect(b.says).not.toMatch(/\d/); // the words carry no figure: the figures are the engine's (rule 12)
    }
  });
  // The edges by hand: use 75.5 × 1; margin 14.2 × 2 = 28.4 (making), 22.1 × 2 = 44.2 (service); price 6 × 1; fixed 2 ÷ 1.
  it('the edges', () => {
    expect(BANDS.bands.map((b) => [b.id, b.kinds.join('/'), edgeOf(b)])).toEqual([
      ['use', 'making', 75.5], ['margin', 'making', 28.4], ['margin', 'service', 44.2],
      ['price', 'making/service/trading/profession', 6], ['fixed', 'making/service/trading/profession', 2],
    ]);
  });
});

describe('what asks, and what never does', () => {
  it('nothing without the kind of business', () => {
    expect(reportBands({ ...CASE_R, priceGrowthPct: 9 }, undefined)).toEqual([]);
  });
  it('the first year’s use above the factories’ own asks; at or under it, or a later year, never', () => {
    const [f] = reportBands({ ...CASE_R, utilisationPct: [90, 90, 90] }, 'making');
    expect(f.eq).toBe('First-year utilisation 90% > usual 74.8 to 75.5%');
    expect(f.text).toBe(`First-year utilisation 90% > usual 74.8 to 75.5%. ${BANDS.bands[0].says} Is 90% right?`);
    expect(ids({ ...CASE_R, utilisationPct: [75.6] }, 'making')).toEqual(['use']);
    expect(ids({ ...CASE_R, utilisationPct: [75.5, 95] }, 'making')).toEqual([]);
    expect(ids({ ...CASE_R, utilisationPct: [90] }, 'service')).toEqual([]); // the survey is of factories only
  });
  it('the price growing above the inflation band asks; fixed costs growing below it ask; the careful side never', () => {
    expect(reportBands({ ...CASE_R, priceGrowthPct: 7 }, 'trading').map((b) => b.eq)).toEqual(['The price: growth per year 7% > usual 2 to 6%']);
    expect(reportBands({ ...CASE_R, fixedGrowthPct: 1 }, 'profession').map((b) => b.eq)).toEqual(['Fixed costs: growth per year 1% < usual 2 to 6%']);
    expect(ids({ ...CASE_R, priceGrowthPct: 6, fixedGrowthPct: 2 }, 'trading')).toEqual([]);
    expect(ids({ ...CASE_R, priceGrowthPct: 0, fixedGrowthPct: 9 }, 'trading')).toEqual([]); // flat price, fast costs: careful
  });
  // Case R as it stands: the best full year 2030-31, PBDIT 39,61,316 ÷ sales 1,75,69,200 = 22.55% (tests/report.test.ts),
  // under 28.4 and 44.2: no ask. With variable costs at 40%, worked apart in exact rationals: 45%, 45.68%, 46.33%, 46.95%,
  // 47.55% (2030-31, sales 1,75,69,200 × 0.6 − fixed 21,87,903.75 = 83,53,616.25). 47.5 > 28.4 and > 44.2: asks for both.
  it('a margin far above the listed companies’ asks, worked from the costs typed', () => {
    expect(ids(CASE_R, 'making')).toEqual([]);
    const rich = { ...CASE_R, variablePct: 40 };
    const [m] = reportBands(rich, 'making');
    expect([m.id, m.typed, m.eq, m.question]).toEqual(['margin', 47.5, 'Margin in 2030-31 47.5% > 2 × usual 13.9 to 14.2%', 'Are the costs right?']);
    expect(reportBands(rich, 'service')[0].eq).toBe('Margin in 2030-31 47.5% > 2 × usual 20 to 22.1%');
    expect(ids(rich, 'trading')).toEqual([]); // no sourced band for a trader's margin: nothing asked
  });
  it('a band is never a hard limit: the figures stay valid', () => {
    const odd = { ...CASE_R, variablePct: 40, priceGrowthPct: 9, fixedGrowthPct: 0 };
    expect(reportBands(odd, 'making').length).toBe(3);
    expect(reportLimits(odd).map((l) => l.field)).not.toEqual(expect.arrayContaining(['variablePct', 'priceGrowthPct', 'fixedGrowthPct']));
  });
});

describe('on the page: asked of what was typed, confirmed once, asked again on a change', () => {
  const at = (o: Partial<ReportState>): ReportState => ({ ...EMPTY, kind: 'making', ...o });
  it('the assumed use and price are ours, never asked', () => {
    expect([...bandsByBox(at({})).keys()]).toEqual([]);
  });
  it('a typed use asks under its box; Yes keeps it, quietly; a new figure asks again', () => {
    const s = at({ utilisation: '90, 90, 90' }), b = bandsByBox(s).get('fld-utilisation');
    expect(b && [b.box, b.confirmed]).toEqual(['fld-utilisation', false]);
    const yes = confirmBand(s, b!);
    expect(bandsByBox(yes).get('fld-utilisation')?.confirmed).toBe(true);
    expect(bandsByBox({ ...yes, utilisation: '95, 95, 95' }).get('fld-utilisation')?.confirmed).toBe(false);
    expect(confirmBand(confirmBand(yes, bandsByBox({ ...yes, utilisation: '95' }).get('fld-utilisation')!), b!).confirmed).toEqual([b!.key]);
  });
  it('a price growth typed asks for any kind', () => {
    expect([...bandsByBox(at({ kind: 'trading', priceGrowth: '8' })).keys()]).toEqual(['fld-priceGrowth']);
  });
});
