/**
 * The SEO2b guide pages: break-even, the business loan EMI, working capital and CGTMSE, and the scheme lines on PMEGP and
 * Mudra. Every figure a page quotes is worked again here apart from the engine (rule 15): the break-even from the units at
 * the price, the EMI from the closed form and the lender's month by month, the limit from the committees' shares typed here,
 * the CGTMSE rate and fee from the slab and the loan's balance by the closed form.
 */
import { describe, expect, it } from 'vitest';
import { cgtmseFee, workingCapital } from '../engine/guide-schemes';
import { BIZ_CASE, CASES, WC_CASE, caseReport, reportGuides, pathOf, type Guide } from '../site/src/guide/report-guides';
import { termOf } from '../site/src/guide/Eq';
import DATA from '../engine/data/report.json';

const g = Object.fromEntries(reportGuides().map((x) => [x.slug, x])) as Record<string, Guide>;
/** The last figure in a printed term: "₹37,58,120 of sales" → 3758120. */
const amount = (t: string) => { const m = t.match(/(-?[\d,]+(?:\.\d+)?)(?!.*\d)/); return m ? Number(m[1].replace(/,/g, '')) : NaN; };
const fact = (x: Guide, label: RegExp) => [...x.answer, ...x.facts].find((a) => label.test(a.label))?.value;
const eq = (x: Guide, name: string) => x.blocks.flatMap((b) => [...(b.equations ?? []), ...(b.steps ?? []).flatMap((st) => (st.eq ? [st.eq] : []))]).find((q) => q.name === name)!;
/** The exact EMI on P at a year's rate over n months: P r (1 + r)^n ÷ ((1 + r)^n − 1). */
const pmt = (P: number, ratePct: number, n: number) => { const r = ratePct / 1200; return (P * r * (1 + r) ** n) / ((1 + r) ** n - 1); };


describe('the business loan EMI, Noor Fabrics', () => {
  const { amount: P, ratePct, years } = BIZ_CASE, n = years * 12, x = g['business-loan-emi'];
  /** The lender's way: the EMI rounded up, each month's interest to the rupee, the last instalment what is left. */
  const lender = (rate: number, months: number) => {
    const E = Math.ceil(pmt(P, rate, months)), rows: { interest: number; principal: number }[] = [];
    for (let k = 0, b = P; k < months; k++) {
      const i = Math.round((b * rate) / 1200), pay = k === months - 1 ? b + i : E;
      b = b + i - pay;
      rows.push({ interest: i, principal: pay - i });
    }
    return { E, interest: rows.reduce((t, m) => t + m.interest, 0), rows };
  };
  const L = lender(ratePct, n);
  it('₹10 lakh at 16% over 3 years: an EMI of ₹35,158 and ₹2,65,641 of interest', () => {
    expect(L.E).toBe(35158);
    expect(L.interest).toBe(265641);
    expect(fact(x, /^EMI$/)).toBe('₹35,158');
    expect(fact(x, /^Interest over the loan/)).toBe('₹2,65,641');
    expect(fact(x, /^Total paid/)).toBe('₹12,65,641');
    expect(fact(x, /^EMI at 14%/)).toBe(`₹${lender(14, n).E.toLocaleString('en-IN')}`);
  });
  it('every cell of both grids is the lender’s own, at its rate and tenure', () => {
    const [emis, interest] = ['The EMI at other rates and tenures', 'Interest over the loan'].map((h) => x.blocks.find((b) => b.head === h)!.table!);
    BIZ_CASE.tenures.forEach((t, i) => BIZ_CASE.rates.forEach((r, j) => {
      const l = lender(r, t * 12);
      expect(amount(emis.rows[i].cells[j + 1]), `${t}y ${r}%`).toBe(l.E);
      expect(amount(interest.rows[i].cells[j + 1]), `${t}y ${r}%`).toBe(l.interest);
    }));
  });
  it('each year counts its instalments from November 2026, and its interest is the lender’s months', () => {
    const t = x.blocks.find((b) => b.head === 'Each year of the loan')!.table!;
    expect(t.rows.map((r) => Number(r.cells[1]))).toEqual([5, 12, 12, 7]);
    let k = 0;
    for (const r of t.rows) {
      const m = L.rows.slice(k, k += Number(r.cells[1]));
      expect(amount(r.cells[2]), r.cells[0]).toBe(m.reduce((s, q) => s + q.interest, 0));
    }
  });
});

// The page moved to the cash cycle (row 6a, tests/cash-cycle.test.ts); the engine's two methods still serve the calculator.
describe('working capital by the turnover and second methods, the engine', () => {
  const { sales, stock, debtors, creditors, own } = WC_CASE;
  // The Nayak Committee: 25% of sales needed, 5% of sales from the owner; the Tandon Committee's second method: 75% of the
  // stock and debtors, less the creditors (or 75% of the gap less 25% of the creditors).
  const need = sales * 0.25, margin = Math.max(sales * 0.05, own), byTurnover = need - margin;
  const gap = stock + debtors - creditors, second = gap * 0.75 - creditors * 0.25;
  it('by hand: ₹36,00,000 on sales, ₹26,50,000 on stock and debtors, the lower ₹26,50,000', () => {
    expect([need, margin, byTurnover]).toEqual([4500000, 900000, 3600000]);
    expect([gap, second]).toEqual([4000000, 2650000]);
    const w = workingCapital(sales, stock, debtors, creditors, own)!;
    expect([w.turnover.limit, w.mpbf, w.lower, w.turnover.short]).toEqual([3600000, 2650000, 2650000, 200000]);
  });
});

describe('CGTMSE, Kiran Packaging', () => {
  const { exact } = caseReport(CASES.cgtmse), gt = exact.guarantee!, x = g.cgtmse;
  it('the cover is the term loan and the limit; its slab is up to ₹50 lakh, at 0.55% less 10%, rounded to 0.50%', () => {
    expect(Math.abs(gt.cover - (4000000 + exact.wcLimit))).toBeLessThan(1e-6);
    expect(gt.cover).toBeLessThanOrEqual(5000000);
    expect(gt.cover).toBeGreaterThan(1000000);
    expect(Math.round(0.55 * 0.9 * 100) / 100).toBe(0.5);
    expect(gt.ratePct).toBe(0.5);
    expect(cgtmseFee(gt.cover, 1)!.ratePct).toBe(0.5);
    expect(cgtmseFee(gt.cover, 0)!.ratePct).toBe(0.55);
    expect(cgtmseFee(gt.cover, 3)!.ratePct).toBe(0.39); // 0.55 × 70% = 0.385, rounded half up
  });
  it('the fee each year: the limit’s is 0.5% of it, the term loan’s on its 31 December balance after the first twelve months', () => {
    const lim = exact.wcLimit * 0.005;
    for (const y of gt.years.slice(1)) expect(Math.abs(y.workingCapital - lim), y.fy).toBeLessThan(1e-6);
    // Drawn December 2026: December to March on the whole ₹40 L, then April to November the rest of the first twelve
    // months, then December 2027 to March 2028 on what was owed on 31 December 2026, still ₹40 L in the moratorium.
    expect(Math.abs(gt.years[0].termLoan - (4000000 * 0.005 * 4) / 12)).toBeLessThan(1e-6);
    expect(Math.abs(gt.years[1].termLoan - 4000000 * 0.005)).toBeLessThan(1e-6);
    // 2028-29: on what was owed on 31 December 2027, nine EMIs into 84 at 10.25%.
    const P = 4000000, r = 10.25 / 1200, E = pmt(P, 10.25, 84), left9 = P * (1 + r) ** 9 - (E * ((1 + r) ** 9 - 1)) / r;
    expect(Math.abs(gt.years[2].termLoan - left9 * 0.005)).toBeLessThan(0.05);
  });
  it('the page’s fee table adds across and down to what it prints', () => {
    const t = x.blocks.find((b) => b.head === 'The fee each year')!.table!, rows = t.rows.filter((r) => r.kind !== 'total');
    for (const r of rows) expect(amount(r.cells[1]) + amount(r.cells[2]), r.cells[0]).toBe(amount(r.cells[3]));
    const total = rows.reduce((s, r) => s + amount(r.cells[3]), 0);
    expect(total).toBe(amount(t.rows.at(-1)!.cells[3]));
    expect(Math.abs(total - gt.total)).toBeLessThanOrEqual(1);
    expect(fact(x, /^Fee in 2027-28/)).toBe('₹23,884');
    expect(fact(x, /^Fee a year/)).toBe('0.50%');
  });
});

describe('the scheme lines answer the scheme search', () => {
  const S = DATA.schemes;
  it('PMEGP: margin money 15% to 35%, a cost of ₹50 lakh or ₹20 lakh at most, the owner’s 5% or 10%', () => {
    const line = g.pmegp.scheme!;
    expect(line).toContain(`${S.pmegp.subsidyPct.general.urban}% to ${S.pmegp.subsidyPct.special.rural}%`);
    expect([S.pmegp.subsidyPct.general.urban, S.pmegp.subsidyPct.special.rural]).toEqual([15, 35]);
    expect(line).toContain('₹50,00,000 in manufacturing');
    expect(line).toContain('₹20,00,000 in a service');
    expect(line).toContain('at least 5% in a special category or 10% otherwise');
    expect(g.pmegp.title.startsWith('PMEGP scheme')).toBe(true);
  });
  it('Mudra: up to ₹20 lakh, each level with its ceiling', () => {
    const line = g.mudra.scheme!;
    expect(line).toContain('up to ₹20,00,000');
    for (const v of S.mudra.levels) expect(line).toContain(`₹${v.upTo.toLocaleString('en-IN')} (${v.label})`);
    expect(g.mudra.title.startsWith('Pradhan Mantri Mudra Yojana')).toBe(true);
  });
});

describe('where the new pages live', () => {
  it('each at the path the cut names, under its hub', () => {
    expect(pathOf(g['break-even'])).toBe('/break-even/');
    expect(pathOf(g['business-loan-emi'])).toBe('/repayment-schedule/business-loan-emi/');
    expect(pathOf(g['working-capital'])).toBe('/cma/working-capital/');
    expect(pathOf(g.cgtmse)).toBe('/project-report/cgtmse/');
  });
});
