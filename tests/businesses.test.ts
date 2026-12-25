/**
 * SEO3: the business pages' models (engine/businesses.ts) and their pages (site/src/guide/business-guides.ts). NABARD's
 * dairy (0909165150Dairy_farming.pdf, posted 09-09-2016, pages 4 to 7) is worked here by hand from its printed parameters,
 * apart from the engine: its capital cost and loan, its milk and feed each year, the cell its table gets wrong, the
 * report's answers, and the report's five years by a second route (each year's interest in closed form, the tax nil).
 */
import { describe, expect, it } from 'vitest';
import { withEmis } from '../engine/loan';
import { businessModels, nabardDairy } from '../engine/businesses';
import { businessGuides, businessReport } from '../site/src/guide/business-guides';
import { reportGuides, guidesUnder, pathOf } from '../site/src/guide/report-guides';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { inputOf } from '../site/src/report/model';
import { projectReport } from '../engine/report';
import { firstYearMonthly } from '../engine/report-month';

// NABARD's dairy as published, at its 2016 prices: read and checked, never shown (DAIRY2).
const dairy = nabardDairy();

describe('NABARD’s dairy, by hand from its pages', () => {
  it('costs ₹6,54,000 and borrows ₹4,90,500 after a 25% margin (pages 4, 5 and 7)', () => {
    // 5,00,000 + 10,000 + 60,000 + 24,000 + 60,000
    expect(dairy.capital.total).toBe(654000);
    expect(dairy.walk.loan).toBe(654000 * 0.75);
    expect(dairy.walk.cost).toEqual([
      { head: 'otherAssets', amount: 510000, lines: ['Cost of animals', 'Transportation cost'] },
      { head: 'building', amount: 84000, lines: ['Construction of animal shed', 'Construction of calf shed'] },
      { head: 'machinery', amount: 60000, lines: ['Cost of chaff cutter and equipment'] },
    ]);
  });

  it('sells the milk its lactation chart gives, and finds the year-4 cell NABARD misprints', () => {
    // Days in milk, batch I + batch II, × 5 buffaloes × 10 litres × ₹26.
    const days = [240 + 90, 240 + 210, 210 + 240, 210 + 270, 210 + 270];
    expect(dairy.years.map((y) => y.sales)).toEqual(days.map((d) => d * 5 * 10 * 26));
    expect(dairy.years.map((y) => y.sales)).toEqual([429000, 585000, 585000, 624000, 624000]);
    expect(dairy.slips).toEqual([expect.objectContaining({ line: 'milk', year: 4, printed: 585000, worked: 624000 })]);
    // Feed: ₹93 a day in milk, ₹54 dry, five buffaloes a batch; NABARD prints 1,53,450 + 8,100 in year 1.
    // The feed in milk follows the milk; the dry feed (30, 270, 270, 240, 240 dry days a batch's buffalo) stays in its year.
    expect(dairy.years[0].variable).toBe(330 * 5 * 93);
    expect(dairy.years[0].variable).toBe(153450);
    // Vet 1,000 × 10, labour 4,500 × 12, power 150 × 10, insurance 5% of 5,00,000, and the dry feed at ₹54 a day.
    expect(dairy.years.map((y) => y.fixed)).toEqual([30, 270, 270, 240, 240].map((d) => 10000 + 54000 + 1500 + 25000 + d * 5 * 54));
    expect(dairy.years.map((y) => y.fixed)).toEqual([98600, 163400, 163400, 155300, 155300]);
  });

  it('goes into the report as one product at its best year, a use of the capacity, a feed share and fixed costs by year', () => {
    const w = dairy.walk;
    expect([w.product.perYearFull, w.product.perMonthFull]).toEqual([480 * 50, 2000]);
    expect(w.utilisationPct).toEqual([16500 / 240, 22500 / 240, 22500 / 240, 100, 100]);
    expect(w.utilisationPct).toEqual([68.75, 93.75, 93.75, 100, 100]);
    // Feed in milk: a day's ₹93 for a day's 10 litres at ₹26, 35.769…%, typed 35.77.
    expect(w.variableExact).toBeCloseTo((93 / 260) * 100, 12);
    expect(w.variablePct).toBe(35.77);
    expect(w.fixedYears).toEqual([98600, 163400, 163400, 155300, 155300]);
  });

  it('quotes NABARD’s own cover: a surplus of ₹1,78,660 against ₹1,56,960 due in year 1', () => {
    expect(dairy.cover.years[0]).toEqual({ surplus: 178660, interest: 490500 * 0.12, principal: 98100, service: 58860 + 98100, times: 178660 / 156960 });
    expect(dairy.cover.years.map((y) => y.times.toFixed(2))).toEqual(['1.14', '1.48', '1.61', '1.72', '2.26']);
  });
});

describe('the dairy through the project report, a second route', () => {
  const { s, exact, first } = businessReport(dairy);

  it('is typed as a borrower types it, repaid in 60 instalments of equal principal from April 2027', () => {
    expect(inputOf(s).loan).toMatchObject({ amount: 490500, ratePct: 12, moratoriumMonths: 4, tenureMonths: 64, style: 'equal-principal' });
    expect([s.variablePct, s.fixedYears, s.utilisation, s.priceGrowth, s.drawings, s.products[0].units]).toEqual(['35.77', '98,600; 1,63,400; 1,63,400; 1,55,300; 1,55,300', '68.75, 93.75, 93.75, 100, 100', '0', '0', '2,000']);
    expect(inputOf(s)).toMatchObject({ fixedCosts: 98600, fixedShape: [1, 163400 / 98600, 163400 / 98600, 155300 / 98600, 155300 / 98600] });
    expect(exact.years[first].fy).toBe('2027-28');
  });

  it('works each year’s cash and debt service again: profit before interest less no tax, interest on the falling balance', () => {
    const sales = [429000, 585000, 585000, 624000, 624000], principal = 490500 / 60;
    const fixed = [98600, 163400, 163400, 155300, 155300], pbdit = sales.map((x, k) => x * (1 - 0.3577) - fixed[k]);
    // Interest a month at 1% on the balance before each instalment, 12 a year: 1% × (12 × the year's opening balance − 8,175 × 66).
    const interest = sales.map((_, k) => 0.01 * (12 * (490500 - 98100 * k) - principal * 66));
    expect(interest.map((x) => Math.round(x * 10) / 10)).toEqual([53464.5, 41692.5, 29920.5, 18148.5, 6376.5]);
    sales.forEach((_, k) => {
      const y = exact.years[first + k];
      expect(y.tax).toBe(0);
      expect(y.available).toBeCloseTo(pbdit[k], 6);
      expect(y.service).toBeCloseTo(98100 + interest[k], 6);
      expect(y.dscr!).toBeCloseTo(pbdit[k] / (98100 + interest[k]), 9);
    });
    // Year 1: 1,76,946.7 ÷ 1,51,564.5 = 1.17; its profit before tax, 1,76,946.7 − 53,464.5 − depreciation 93,900 (15% of
    // 5,10,000, 10% of 84,000, 15% of 60,000) = 29,582.2, is under the rebate's ₹12 lakh, so no tax (nor in later years).
    expect(exact.years[first].dscr!.toFixed(2)).toBe('1.17');
    expect(exact.years.slice(first).map((y) => y.dscr!.toFixed(2))).toEqual(['1.17', '1.52', '1.66', '2.11', '2.35']);
    const avg = pbdit.reduce((a, b) => a + b, 0) / interest.reduce((a, b) => a + b + 98100, 0);
    expect(exact.average).toBeCloseTo(avg, 9);
    expect(avg.toFixed(2)).toBe('1.71');
    expect(exact.lowest).toMatchObject({ fy: '2027-28' });
  });
});

describe('fixed costs by year (fixedShape), for a business whose costs follow a herd', () => {
  const { s, exact, first } = businessReport(dairy), x = inputOf(s);
  it('takes each year as the first full year’s figure × its share, the last share carried on, and asks no growth', () => {
    expect(x.fixedGrowthPct).toBeUndefined();
    expect(exact.years.slice(first).map((y) => Math.round(y.fixed * 100) / 100)).toEqual([98600, 163400, 163400, 155300, 155300]);
    const longer = projectReport(withEmis(x, 84));
    expect('years' in longer && longer.years.slice(first + 4).every((y) => y.months < 12 || Math.abs(y.fixed - 155300) < 0.005)).toBe(true);
  });
  it('needs each year’s figure to be 0 or more', () => {
    const r = projectReport({ ...x, fixedShape: [1, -0.5] });
    expect('needs' in r && r.needs).toContain('Fixed costs by year, each a figure of 0 or more');
  });
  it('agrees with the month view’s second route, which reads the shares from the inputs alone', () => {
    expect('blocked' in firstYearMonthly(x, exact)).toBe(false);
  });
});

describe('the business pages', () => {
  it('has a page for each checked model under /project-report/, listed with the guides', () => {
    expect(businessModels().map((m) => m.id)).toEqual(['dairy-farm', 'poultry-farm', 'restaurant', 'small-hotel']);
    const pages = businessGuides();
    expect(pages.map(pathOf)).toEqual(['/project-report/dairy-farm/', '/project-report/poultry-farm/', '/project-report/restaurant/', '/project-report/hotel/']);
    expect(guidesUnder('report').map(pathOf)).toContain('/project-report/dairy-farm/');
    expect(guidesUnder('report').map(pathOf)).toContain('/project-report/poultry-farm/');
    expect(reportGuides().filter((g) => g.slug === 'dairy-farm')).toHaveLength(1);
  });

  it('shows no 2016 price, reviews nothing of the source, and opens the case in the report', () => {
    const g = businessGuides()[0];
    // The 10-buffalo row, worked by hand in tests/dairy-herds.test.ts: the loan ₹12,70,750, the EMI ₹27,629, the lowest DSCR 2.08.
    expect(g.lead).toContain('a ₹12,70,750 loan');
    expect(g.description).toContain('illustrative 2026 prices');
    expect(g.description).toContain('an EMI of ₹27,629');
    expect(g.description).toContain('lowest DSCR of 2.08');
    expect(JSON.stringify(g)).not.toMatch(/2016|₹26 |₹50,000|₹93|₹54/);
    expect(g.notes).toEqual([]); // D-BIZ-76: a business page never reviews its source's working
    expect(g.own.href).toBe('/project-report/?example=dairy-farm');
    expect(REPORT_EXAMPLES.some((e) => e.case.id === 'dairy-farm' && e.case.group === 'Farms')).toBe(true);
    expect(JSON.stringify(g)).not.toMatch(/Rs\.|\bPAN\b|GSTIN|architect|NIBM|credit management/i);
  });
});
