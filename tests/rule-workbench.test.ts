/**
 * The Compact Rule Workbench (RuleWorkbench.astro, workbench.tsx; /break-even/ and /project-report/cgtmse/) and the PMEGP
 * list's filter: the fee over a loan worked again by hand on closed-form balances, Kiran Packaging's fee reproduced from
 * the project report, the break-even table's rows by fixed ÷ (1 − variable share), and the list's chips against its rows.
 */
import { describe, expect, it } from 'vitest';
import { cgtmseLoan, CGTMSE_RULES, pmegpList } from '../engine/guide-schemes';
import { CASES, caseReport, reportGuides, type Guide } from '../site/src/guide/report-guides';

const guide = (slug: string) => reportGuides().find((g) => g.slug === slug) as Guide;
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.006);

describe('CGTMSE’s fee over a loan', () => {
  it('works ₹1 crore at 10% over 5 years, drawn December 2026, as the closed form does', () => {
    // By hand: the EMI on ₹1 crore at 10% over 60 months, the balance after k EMIs P(1+r)^k − E((1+r)^k − 1)/r, the first
    // EMI in the month drawn. Fee 0.60% a year (the ₹50 lakh to ₹1 crore slab), so ₹5,000 a month for the first twelve
    // months on the whole cover; then a twelfth of 0.60% a month on the balance at the 31 December before each year.
    const P = 1e7, r = 10 / 1200, E = (P * r * (1 + r) ** 60) / ((1 + r) ** 60 - 1), B = (k: number) => P * (1 + r) ** k - (E * ((1 + r) ** k - 1)) / r, m = 0.006 / 12;
    const hand = [4 * m * P, 8 * m * P + 4 * m * B(1), 12 * m * B(13), 12 * m * B(25), 12 * m * B(37), 8 * m * B(49)];
    // Typed from the hand working above, run apart from the engine (19-12-2026).
    expect(hand.map((x) => x.toFixed(2))).toEqual(['20000.00', '59741.73', '49407.96', '38562.74', '26581.90', '8897.66']);
    const x = cgtmseLoan({ cover: P, limit: 0, ratePct: 10, years: 5, holidayMonths: 0, disbursed: '2026-12', concessions: 0 })!;
    expect(x.fee.ratePct).toBe(0.6);
    expect(x.firstYear).toBe(60000);
    expect(x.years.map((y) => y.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    x.years.forEach((y, k) => near(y.total, hand[k]));
    near(x.total, 203191.98);
    expect(x.lastInstalment).toBe('2031-11');
  });

  it('gives Kiran Packaging’s fee each year as the project report works it', () => {
    const { exact } = caseReport(CASES.cgtmse), L = exact.loanTerms, g = exact.guarantee!;
    const x = cgtmseLoan({ cover: g.cover, limit: exact.wcLimit, ratePct: Number(L.ratePct), years: Number(L.instalments) / 12, holidayMonths: Number(L.moratoriumMonths), disbursed: String(L.disbursed), concessions: 1 })!;
    expect(x.years.map((y) => y.fy)).toEqual(g.years.map((y) => y.fy));
    x.years.forEach((y, k) => near(y.total, g.years[k].total));
    // The report's own figures (seo2b): 2026-27 ₹6,666.67, 2027-28 ₹23,080.96, over the loan ₹1,20,534.56.
    near(x.years[0].total, 6666.67); near(x.years[1].total, 23080.96); near(x.total, 120534.56);
  });

  it('says nothing when the limit is not below the cover or a figure is missing', () => {
    const base = { cover: 1e6, limit: 0, ratePct: 10, years: 5, holidayMonths: 0, disbursed: '2026-12', concessions: 0 };
    expect(cgtmseLoan({ ...base, limit: 1e6 })).toBeUndefined();
    expect(cgtmseLoan({ ...base, ratePct: 0 })).toBeUndefined();
    expect(cgtmseLoan({ ...base, cover: 2e8 })).toBeUndefined();
  });

  it('opens its table on Kiran’s slab, a row a slab, each setting the cover to its top', () => {
    const g = guide('cgtmse'), rows = g.bench!.table.rows;
    expect(rows.map((r) => r.snap!.set.cover)).toEqual(CGTMSE_RULES.slabs.map((s) => s.upTo));
    expect(g.bench!.on).toBe('5000000');
    expect(g.calc.kind === 'cgtmse' && g.calc.years).toBe(7);
  });
});

describe('the break-even table', () => {
  it('works each row as fixed costs ÷ (1 − the variable share)', () => {
    const g = guide('break-even'), c = g.calc;
    if (c.kind !== 'breakeven') throw new Error('not a break-even page');
    expect(c.fixed).toBe(1127436);
    // By hand: 11,27,436 ÷ 0.34, 0.32, 0.30, 0.28, 0.26.
    const hand = ['₹33,15,988', '₹35,23,238', '₹37,58,120', '₹40,26,557', '₹43,36,292'];
    expect(g.bench!.table.rows.map((r) => r.cells[2])).toEqual(hand);
    expect(g.bench!.table.rows.map((r) => r.cells[0])).toEqual(['66% of sales', '68% of sales', '70% of sales', '72% of sales', '74% of sales']);
    for (const r of g.bench!.table.rows) expect(Number(r.snap!.set.cash) + Number(r.snap!.set.nonCash)).toBe(c.fixed);
    expect(g.bench!.on).toBe('70');
    expect(g.answer.length).toBeGreaterThan(0);
  });
});

describe('the PMEGP list’s filter', () => {
  it('counts each chip from the rows it filters', () => {
    const g = guide('pmegp/list'), b = g.blocks.find((x) => x.filter)!, l = pmegpList();
    for (const c of b.filter!.chips) expect(c.count).toBe(b.table!.rows.filter((r) => r.tag === c.tag).length);
    expect(b.filter!.chips.map((c) => c.count)).toEqual([l.count.yes, l.count.condition, l.count.ask, l.count.no]);
    expect(b.filter!.chips.reduce((t, c) => t + c.count, 0)).toBe(b.table!.rows.length);
    expect(b.filter!.also).toBe('Fixed capital ₹3,00,000 a worker, plains');
    expect(b.table!.rows.find((r) => r.cells[0] === 'Dairy farm')?.href).toBe('/project-report/dairy-farm/');
  });
});
