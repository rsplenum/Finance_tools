/**
 * AIO2: the answers, tables and questions of the poultry, hotel and restaurant pages, read back (docs/AI-OVERVIEW-TEMPLATE.md).
 * Each figure is worked here a second time by plain arithmetic from the starting figures typed below, or by paying the loan
 * down month by month; the rules' figures are typed from the official releases read on 29-12-2026, never from the data file.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SCHEME_RULES as R } from '../engine/scheme-bench';
import { livePages } from '../site/src/seo/catalog';
import { GUARANTEE, industryPage, industryPages, pmegpPause } from '../site/src/guide/industry-pages';

const n = (s: string) => Number(s.replace(/[₹,]/g, ''));
const tab = (path: string, id: string) => { const t = industryPage(path).tables.find((x) => x.id === id); if (!t) throw new Error(`no table ${id}`); return t.rows.map((r) => r.cells); };
const faq = (path: string, q: RegExp) => { const f = industryPage(path).faqs.find((x) => q.test(x.q)); if (!f) throw new Error(`no question ${q}`); return f.a; };
const emi = (P: number, pct: number, months: number) => {
  const left = (e: number) => { let b = P; for (let i = 0; i < months; i++) b = b * (1 + pct / 1200) - e; return b; };
  let lo = 0, hi = P * 2; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (left(m) <= 0) hi = m; else lo = m; }
  return hi;
};
const FARM = '/project-report/poultry-farm/', HOTEL = '/project-report/hotel/', TABLE = '/project-report/restaurant/';

describe('the three industry pages', () => {
  it('answer in 40 to 60 words, with four or five questions, a source and links that exist', () => {
    const live = livePages().map((e) => e.path);
    for (const p of industryPages()) {
      const words = p.answer.split(/\s+/).length;
      expect(words, p.path).toBeGreaterThanOrEqual(40); expect(words, p.path).toBeLessThanOrEqual(60);
      expect(p.faqs.length).toBeGreaterThanOrEqual(4); expect(p.faqs.length).toBeLessThanOrEqual(5);
      expect(p.cites.length).toBeGreaterThan(2); expect(p.source).toContain('29-12-2026');
      for (const s of p.siblings) { expect(live, s.href).toContain(s.href); expect(s.href).not.toBe(p.path); }
      expect(JSON.stringify(p)).not.toMatch(/undefined|NaN|Infinity/);
    }
  });
  it('say on each page that PMEGP was not taking applications, in that page’s own words', () => {
    for (const f of ['poultry-farm', 'hotel', 'restaurant']) expect(readFileSync(`site/src/pages/project-report/${f}.astro`, 'utf8')).toContain('{pmegpPause(');
    expect(pmegpPause('a hotel', 'x.')).toMatch(/not taking new applications.*late December 2026.*pmegp\.msme\.gov\.in and kviconline\.gov\.in/);
  });
  it('give the collateral rule and the guarantee’s limits by lender', () => {
    for (const w of ['₹20 lakh', '01-04-2026', '₹10 crore at a commercial bank', '₹2 crore at a small finance bank', 'Udyam', 'medium enterprise is not covered']) expect(GUARANTEE).toContain(w);
  });
});

describe(FARM, () => {
  it('compares layers and broilers at each size, and its answer is the 5,000-bird row', () => {
    const rows = tab(FARM, 'kinds'); expect(rows.map((r) => r[0])).toEqual(['1,000', '2,000', '5,000', '10,000', '20,000']);
    for (const r of rows) expect(n(r[1])).toBeGreaterThan(n(r[3]));
    const five = rows[2], a = industryPage(FARM).answer;
    expect(a).toContain(`₹${(Math.round(n(five[1]) / 1000) / 100).toFixed(2)} lakh`); expect(a).toContain(`DSCR of ${five[2]}`);
    // 5,000 birds: the term loan of ₹27,18,750 is 75% of ₹36,25,000 of sheds and cages, at 11% over 7 years.
    expect(faq(FARM, /5,000-bird/)).toContain('₹27,18,750'); expect(2718750 / 0.75).toBe(3625000);
    expect(Math.abs(emi(2718750, 11, 84) - 46552)).toBeLessThanOrEqual(1);
    expect(Math.abs(emi(1612500, 11, 60) - 35060)).toBeLessThanOrEqual(1);
  });
  it('works the five months before the first egg from the price of a chick, the feed and the care', () => {
    // 5,000 chicks at ₹40; 7.5 kg of feed a bird at ₹28; ₹25 a bird of medicine and care.
    const a = faq(FARM, /how long/i); expect(5000 * 40).toBe(200000); expect(5000 * 7.5 * 28).toBe(1050000); expect(5000 * 25).toBe(125000);
    for (const w of ['month 6', '₹13,75,000', '₹2,00,000', '₹10,50,000', '₹1,25,000']) expect(a).toContain(w);
  });
  it('keeps the Livestock Mission’s subsidy to breeding farms, half the cost up to ₹25 lakh', () => {
    const t = JSON.stringify(industryPage(FARM));
    for (const w of ['50% of the cost, up to ₹25 lakh', 'at least 10%', 'low-input birds', '₹40 lakh the subsidy is ₹20 lakh', 'maximum of ₹25 lakh at a cost of ₹50 lakh', '15% to 35%', '₹2 lakh', 'CGTMSE does not guarantee farm loans', 'PRID 2147236']) expect(t).toContain(w);
  });
});

describe(HOTEL, () => {
  it('works the GST that stays in the cost of the rooms’ air conditioners', () => {
    // 25 rooms at ₹50,000 of air conditioner each, GST at 18%.
    const ac = 25 * 50000, gst = ac * 0.18, [low, high] = tab(HOTEL, 'gst');
    expect(low.slice(1).map(n)).toEqual([5, gst, 0, ac + gst]); expect(high.slice(1).map(n)).toEqual([18, gst, gst, ac]);
    expect(industryPage(HOTEL).tables[0].text).toContain(`₹${3500 * 0.05} of GST`);
  });
  it('breaks even where the rooms’ margin meets the fixed costs, and then the instalment', () => {
    const nights = (25 * 365) / 12, run = (533333 / (3243.75 * nights)) * 100, all = ((533333 + 384565) / (3243.75 * nights)) * 100;
    expect(industryPage(HOTEL).answer).toContain(`${all.toFixed(1)}% of its rooms`);
    for (const w of [`${run.toFixed(1)}%`, `${all.toFixed(1)}%`, '₹3,84,565']) expect(faq(HOTEL, /occupancy/)).toContain(w);
    // ₹3,80,00,000 of building, interiors and equipment, three quarters of it borrowed.
    expect((22500000 + 9375000 + 3125000 + 1250000 + 550000 + 500000 + 400000 + 300000) * 0.75).toBe(28500000); expect(industryPage(HOTEL).answer).toContain('₹2.85 crore');
  });
  it('gives the restaurant’s GST rule and the star rating’s times', () => {
    const t = JSON.stringify(industryPage(HOTEL));
    for (const w of ['₹7,500', '1 January and 31 March', '15 days', 'Valid for 5 years', 'within 3 months of opening', '22-09-2025', 'section 17(5)', 'Notification No. 15/2025-Central Tax (Rate) of 17-09-2025', '/1010453/']) expect(t).toContain(w);
  });
});

describe(TABLE, () => {
  it('works the GST on the air conditioning and the rent', () => {
    const [ac, rent] = tab(TABLE, 'gst'); expect(ac.slice(1).map(n)).toEqual([375000, 67500, 442500]); expect(rent.slice(1).map(n)).toEqual([120000, 21600, 141600]);
    expect(industryPage(TABLE).tables[0].note).toContain('₹2,59,200'); expect(21600 * 12).toBe(259200);
    // Rent and equipment stand under one heading, GST at 18%: 9% central and 9% State tax on rent (No. 11/2017, S. No. 16(iii)).
    expect(R.rentGst.pct).toBe(9 + 9); expect(R.gstRate.standardPct).toBe(R.rentGst.pct);
    expect(industryPage(TABLE).tables[0].note).toContain('Commercial rent carries 18% GST (SAC 997212)');
    expect(industryPage(TABLE).source).toContain('Notification No. 11/2017-Central Tax (Rate), S. No. 16(iii), Heading 9972 (SAC 997212)');
  });
  it('says a registration or licence from 01-04-2026 needs no renewal', () => {
    expect(R.fssai.perpetualFrom).toBe('2026-04-01');
    expect(industryPage(TABLE).tables[1].note).toContain('issued from 01-04-2026 carry perpetual validity'); expect(industryPage(TABLE).source).toContain('FSSAI FAQ of 27-03-2026');
  });
  it('sends 60 seats to a registration and 80 to a State licence', () => {
    // 90 guests at ₹350 on 360 days; 120 guests at 80 seats.
    expect(90 * 350 * 360).toBe(11340000); expect(120 * 350 * 360).toBe(15120000);
    const t = industryPage(TABLE).tables[1]; for (const w of ['₹1,13,40,000', '₹1,51,20,000', '80 seats']) expect(t.text).toContain(w);
    expect(t.rows.map((r) => r.cells)).toEqual([['Up to ₹1.5 crore', 'Registration', '100'], ['Above that, up to ₹50 crore', 'State licence', '2,000'], ['Above ₹50 crore', 'Central licence', '7,500']]);
  });
  it('breaks even at 60 guests, and at 72 with the instalments', () => {
    expect(industryPage(TABLE).answer).toContain('about 72 guests'); const a = faq(TABLE, /break even/); expect(a).toContain('60.3'); expect(a).toContain('72.1');
    // The gap between the two is the loan's: ₹71,832 a month over 30 days, at ₹203 left from each guest.
    expect(Math.abs(71832 / 30 / 203 - (72.06 - 60.26))).toBeLessThan(0.02);
  });
});
