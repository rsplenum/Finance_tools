/**
 * The DSCR guides' workbench (DSCR-WB): the bench on each of the eight pages, its table of years, the ISCR beside the DSCR and
 * the figures carried into /dscr/. The bench's figures on the worked case are the page's (tests/guide.test.ts works those by
 * hand); here a second route for what the bench adds: each EMI by the closed form, the typed years' ISCR by hand, the table's
 * own row against the bench, and the address carrying the same case into the DSCR statement.
 */
import { describe, expect, it } from 'vitest';
import { typedStatement } from '../engine/guide';
import { parseAmount } from '../engine/parse';
import { dscrGuides } from '../site/src/guide/dscr-guides';
import { benchView, typedView, yearsTable, type BenchView } from '../site/src/guide/dscr-bench';
import { overOfGuide, runningOf, guideCase, dscrQuery, readDscr, dscrHref, carriedDscr, carriedDscrCase, type DscrGuideId } from '../site/src/dscr/carry';
import { previewOf } from '../site/src/dscr/worked';
import { RAVI } from '../site/src/guide/cases';

const IDS: DscrGuideId[] = ['formula', 'benchmark', 'average-or-lowest', 'gross-and-net', 'term-loan', 'iscr', 'project-report'];
const g = Object.fromEntries(dscrGuides().map((x) => [x.slug, x]));
const whole = (id: DscrGuideId, o = overOfGuide(id)) => benchView(id, o) as BenchView;
/** The EMI by the closed form, P·r ÷ (1 − (1 + r)^−n), apart from the engine's schedule. */
const pmt = (p: number, ratePct: number, months: number) => { const r = ratePct / 1200; return (p * r) / (1 - (1 + r) ** -months); };
const rupees = (t: string) => Number(t.replace(/[^\d]/g, ''));

describe('the bench on each worked case', () => {
  it('opens on the page’s own figures', () => {
    for (const id of IDS) expect(whole(id).cells, id).toEqual(g[id].answer);
  });
  it('quotes the EMI the closed form gives', () => {
    for (const id of IDS) {
      const o = overOfGuide(id), emi = whole(id).cells.find((c) => /^EMI/.test(c.label)) ?? g[id].years.rows.find((r) => r.on);
      const holiday = Number(runningOf(id)?.holiday ?? 0); // months of interest only come out of the term
      const want = Math.round(pmt(parseAmount(o.amount)!, Number(o.rate), Number(o.years) * 12 - holiday));
      const said = 'value' in (emi as object) ? rupees((emi as { value: string }).value) : rupees((emi as { cells: string[] }).cells[1]);
      expect(Math.abs(said - want), id).toBeLessThanOrEqual(1);
    }
  });
  it('says what it needs, never a figure, when the profit is cleared', () => {
    for (const id of IDS) expect('need' in benchView(id, { ...overOfGuide(id), profit: '' }), id).toBe(true);
  });
  it('re-works the whole case on a change: more years, a lower EMI and a higher average', () => {
    const o = overOfGuide('benchmark'), a = whole('benchmark'), b = whole('benchmark', { ...o, years: String(Number(o.years) + 1) });
    expect(Number(b.cells[0].value)).toBeGreaterThan(Number(a.cells[0].value));
    expect(rupees(b.cells[3].value)).toBeLessThan(rupees(a.cells[3].value));
  });
  it('gives the engine’s reason when a benchmark is missed, and the benchmarks when none is', () => {
    expect(whole('formula').why).toMatch(/^Benchmarks: 1\.50 average, 1\.25 lowest year/);
    expect(whole('benchmark').tone).toBe('bad');
    expect(whole('benchmark').why).toMatch(/1\.12 < 1\.25/);
  });
});

describe('the table of years', () => {
  it('marks the case’s own row, and that row says what the bench says', () => {
    for (const id of IDS) {
      const t = yearsTable(id, 'X'), on = t.rows.filter((r) => r.on);
      expect(on.length, id).toBe(1);
      expect(on[0].key, id).toBe(overOfGuide(id).years);
      expect(on[0].cells[2], id).toBe(previewOf(guideCase(id, overOfGuide(id)).s).average);
      const low = g[id].answer.find((a) => /^Lowest (DSCR|year)/.test(a.label));
      if (low) expect(on[0].cells[3], id).toBe(low.value);
    }
  });
  it('each row is the engine’s case on those years, as the DSCR statement opens it', () => {
    for (const id of IDS) for (const r of yearsTable(id, 'X').rows) {
      const p = previewOf(carriedDscrCase(id, `?example=guide-${id}&years=${r.key}`).s);
      expect(r.cells[2], `${id} ${r.key}`).toBe(p.average);
    }
  });
  it('Pooja Bakers over 7 years: the average reads 1.55 but is 1.45 without the last part year, so it misses', () => {
    const r = yearsTable('benchmark', 'X').rows.find((x) => x.key === '7')!;
    expect(r.cells.slice(2)).toEqual(['1.55', '1.25', 'Average (1.45 without 2033-34)']);
  });
});

describe('ISCR beside DSCR', () => {
  it('Lakshmi Cold Storage: the table’s figures are the bench’s', () => {
    const rows = g.iscr.compare.rows, avg = rows.find((r) => r.cells[0] === 'Average')!, low = rows.find((r) => r.cells[0] === 'Lowest year')!;
    expect(avg.cells.slice(1)).toEqual(['3.09', '5.52']);
    expect(low.cells.slice(1)).toEqual(['2.43 in 2028-29', '3.52 in 2027-28']);
  });
  // By hand, Ravi's three years: cash before interest 11,85,000, 12,38,000, 12,45,000 over interest 1,45,000, 1,18,000, 40,000:
  // 8.172, 10.492, 31.125; the average 36,68,000 ÷ 3,03,000 = 12.106; the lowest 8.17 in 2027-28.
  it('Ravi Auto Spares’ typed years: the engine’s ISCR is the arithmetic', () => {
    const ic = typedStatement(RAVI)!.iscr!;
    expect(ic.years.map((y) => y.iscr.toFixed(3))).toEqual([(1185000 / 145000).toFixed(3), (1238000 / 118000).toFixed(3), (1245000 / 40000).toFixed(3)]);
    expect(ic.average).toBeCloseTo(3668000 / 303000, 10);
    expect([ic.minimum.fy, ic.minimum.iscr.toFixed(2)]).toEqual(['2027-28', '8.17']);
    expect(g.excel.compare.rows.find((r) => r.cells[0] === 'Average')!.cells.slice(1)).toEqual(['3.53', '12.11']);
  });
  it('the typed bench works the year picked and the three years’ average', () => {
    const v = typedView(RAVI, '2029-30') as BenchView;
    expect(v.cells.map((c) => c.value)).toEqual(['5.41', '3.53', '2.93', '3.80']);
    expect(v.eq.topSum).toBe('12,45,000');
  });
});

describe('the figures carried into /dscr/', () => {
  it('an unchanged bench carries nothing but the case', () => {
    for (const id of IDS) {
      expect(dscrQuery(overOfGuide(id), overOfGuide(id)), id).toBe('');
      expect(dscrHref(id, ''), id).toBe(`/dscr/?example=guide-${id}`);
    }
  });
  it('a changed figure goes there and comes back the same', () => {
    const base = overOfGuide('term-loan'), now = { ...base, amount: '25 L', years: '6' };
    const q = dscrQuery(base, now);
    const back = readDscr(`?${q}`, base);
    expect([parseAmount(back.amount), back.years, back.rate, back.profit]).toEqual([2500000, '6', base.rate, base.profit]);
    expect(carriedDscr('guide-term-loan')).toBe('term-loan');
    expect(previewOf(carriedDscrCase('term-loan', `?example=guide-term-loan&${q}`).s).average).toBe(previewOf(guideCase('term-loan', now).s).average);
  });
  it('a stray or foreign id carries nothing', () => {
    expect(carriedDscr('guide-excel')).toBeUndefined();
    expect(carriedDscr('machine')).toBeUndefined();
  });
});
