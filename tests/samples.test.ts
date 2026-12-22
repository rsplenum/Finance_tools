/**
 * The sample documents (row B1-5; site/src/guide/samples.ts, pages/samples/): each page's figures worked a second way.
 * The project report, Kiran Packaging on 21-12-2026 (sales from April 2027): the cost is its lines added up, the owner's
 * part the cost less the loan, and its share of the cost; each year's DSCR is that year's cash over its debt service, the
 * average the total cash over the total debt service (never the mean of the ratios); the debt service is the loan's EMI
 * by closed form, ₹40,00,000 at 10.25% a year over 84 months, twelve a year: P × r × (1+r)^84 / ((1+r)^84 − 1).
 * The CMA data, case K with its audited 2025-26 (statement K, ₹ lakh): each figure read is its printed lines added up
 * (a figure in brackets taken away) times one lakh, and lands in its Form cell; the limit for 2027-28 by hand: 25% of
 * ₹5,20,00,000 is ₹1,30,00,000, less 5% of the sales (₹26,00,000) is ₹1,04,00,000, below the need less the net working
 * capital, so the limit, as Form I asks. Both PDFs are read back as a reader reads them (scripts/read-doc.mjs).
 */
import { describe, expect, it } from 'vitest';
import { cmaSample, reportSample } from '../site/src/guide/samples';
import { formatProblems } from '../site/src/guide/format-showcase';
import { pdfOf } from '../site/src/doc/pdf';
import { inr } from '../engine/util';
import { pdfPages } from '../scripts/read-doc.mjs';

const DAY = new Date('2026-12-21T10:00:00+05:30');
const num = (t: string) => Number(t.replace(/[₹,]/g, ''));

describe('the sample project report', () => {
  const r = reportSample(DAY), s = r.sums;

  it('meets the format page contract', () => expect(formatProblems(r.showcase)).toEqual([]));

  it('adds up: cost, the owner’s part and its share', () => {
    expect(s.costLines.reduce((a, b) => a + b, 0)).toBe(s.cost);
    expect(s.cost).toBe(55_62_759);
    expect(s.loan).toBe(40_00_000);
    expect(s.own).toBe(s.cost - s.loan);
    expect(num(r.totals.cost)).toBe(s.cost);
    expect(r.totals.ownPct).toBe(`${((s.own / s.cost) * 100).toFixed(2)}%`);
  });

  it('works each DSCR and the average from the cash and the debt service', () => {
    s.cash.forEach((c, i) => expect(s.dscr[i]).toBe((c / s.due[i]).toFixed(2)));
    const cash = s.cash.reduce((a, b) => a + b, 0), due = s.due.reduce((a, b) => a + b, 0);
    expect(s.average).toBe((cash / due).toFixed(2));
    expect(r.totals.average).toBe('3.69');
    const low = Math.min(...s.dscr.map(Number));
    expect(r.totals.lowest).toBe(low.toFixed(2));
    expect(r.totals.lowestFy).toBe(r.years[s.dscr.map(Number).indexOf(low)]);
  });

  it('services the loan by its EMI, twelve a year', () => {
    const P = 40_00_000, m = 0.1025 / 12, g = (1 + m) ** 84, emi = (P * m * g) / (g - 1);
    expect(s.due).toHaveLength(7);
    s.due.forEach((d) => expect(Math.abs(d - 12 * emi)).toBeLessThan(12));
  });

  it('counts the checks it meets', () => {
    expect(r.totals.checks).toBe(r.checks.length);
    expect(r.totals.met).toBe(r.checks.filter((t) => t.ok).length);
  });

  it('writes a PDF of the pages it shows, each marked as a worked example', async () => {
    const pages = await pdfPages(pdfOf(r.doc, DAY));
    expect(pages).toHaveLength(r.paper.pages);
    pages.forEach((p) => expect(p).toMatch(/WORKED EXAMPLE|Worked example/));
    // A chapter's title sets its number apart ("06 Projected…") and an annexure's its letter ("A Projected statement…",
    // D-DOC-41): the title's words are what the page it opens on must hold.
    for (const sh of r.paper.shown.filter((x) => x.page > 1)) expect(pages[sh.page - 1]).toContain(sh.name.replace(/^\d+ |^Annexure [A-Z] · /, ''));
    expect(r.paper.shown[0]).toMatchObject({ name: 'Cover', page: 1 });
  });
});

describe('the sample CMA data', async () => {
  const c = await cmaSample(DAY);

  it('meets the format page contract', () => expect(formatProblems(c.showcase)).toEqual([]));

  it('lands each audited figure in its Form cell', () => {
    expect(c.unit).toBe('lakh');
    expect(c.traces.length).toBeGreaterThanOrEqual(3);
    for (const t of c.traces) {
      const lakh = t.lines.reduce((a, l) => a + (l.raw.startsWith('(') || l.less ? -1 : 1) * Number(l.raw.replace(/[(),]/g, '')), 0);
      expect(Math.round(lakh * 1e5)).toBe(t.value);
      expect(t.cellN).toBe(t.value);
      expect(t.cell).toBe(inr(t.value));
    }
  });

  it('sets the limit by the turnover method', () => {
    const sales = num(c.totals.sales), need = num(c.totals.need), p = c.limitParts;
    expect(sales).toBe(5_20_00_000);
    expect(need).toBe(sales * 0.25);
    expect(p.lessMargin).toBe(need - sales * 0.05);
    expect(p.limit).toBe(Math.min(p.lessMargin, p.lessNwc));
    expect(p.formI).toBe(p.limit);
    expect(num(c.totals.limit)).toBe(1_04_00_000);
    expect(num(c.totals.short)).toBe(p.lessNwc - p.lessMargin);
  });

  it('writes a PDF of the pages it shows, each marked as a worked example', async () => {
    const pages = await pdfPages(pdfOf(c.doc, DAY));
    expect(pages).toHaveLength(c.paper.pages);
    pages.forEach((p) => expect(p).toMatch(/WORKED EXAMPLE|Worked example/));
  });
});
