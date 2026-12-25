/**
 * The fix beside the miss (engine/fix.ts, OR2, D-UX-177) on fictional case F, the owner's OR1 figures (building
 * ₹50,00,000, plant ₹2,50,00,000, a term loan of ₹2,50,00,000 over 15 years after a month's holiday), the rate
 * (9.3%) and the sales model-worked so that only the fixed-asset cover misses, as on the owner's recording.
 *
 * By hand, as the second computation: the loan of P is drawn in October 2026 and sales begin in November, so October's
 * interest, P × 9.3% ÷ 12, goes to the cost of the building and the plant, shared by their cost (D-POL-47): the factor
 * 1 + P × 9.3% ÷ 12 ÷ 3,00,00,000. The first year's books depreciation is its five months, November to March, of the
 * year's (D-POL-47), and the net block at the end of the k-th year is (50,00,000 × (1 − 10% × 5/12) × 0.9^(k − 1) +
 * 2,50,00,000 × (1 − 15% × 5/12) × 0.85^(k − 1)) × that factor; the loan left after j instalments is P(1 + i)^j −
 * EMI((1 + i)^j − 1) ÷ i, i = 9.3% ÷ 12, EMI as Excel's PMT. A month's holiday: by 31 March of the k-th year (2026-27
 * being the first) 6 + 12(k − 1) months have passed and 5 + 12(k − 1) instalments are paid. The cover starts at 1.15
 * (2,84,11,480.03 against 2,46,73,490.33) and falls: 0.5453 in 2035-36.
 */
import { describe, it, expect } from 'vitest';
import { withEmis } from '../engine/loan';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { fixOf } from '../engine/fix';
import { AS_TYPED, makePlan, withLevers, type Plan } from '../engine/plan';

export const F: ReportInput = {
  taxBy: 'proprietor', drawingsMonth: 0, cost: { building: 5000000, machinery: 25000000 },
  loan: { amount: 25000000, ratePct: 9.3, disbursed: '2026-10', moratoriumMonths: 1, tenureMonths: 181, frequency: 'monthly', style: 'emi' },
  salesBy: 'drivers', monthsToStart: 1, products: [{ name: 'Widgets', unitsMonth: 10000, price: 1500 }], priceGrowthPct: 0, utilisationPct: [60, 70, 80],
  variablePct: 60, fixedCosts: 12000000, fixedGrowthPct: 5, days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 5300000, wcRatePct: 9.3,
};
const i = 9.3 / 1200;
const left = (p: number, n: number, j: number) => (j >= n ? 0 : p * (1 + i) ** j - ((p * i) / (1 - (1 + i) ** -n)) * (((1 + i) ** j - 1) / i));
/** October's interest on loan `p` in the assets' cost: the share it adds to each. */
const inAssets = (p: number) => 1 + (p * i) / 30000000;
const block = (k: number, p: number) => (5000000 * (1 - (0.1 * 5) / 12) * 0.9 ** (k - 1) + 25000000 * (1 - (0.15 * 5) / 12) * 0.85 ** (k - 1)) * inAssets(p);
/** The lowest fixed-asset cover by hand over the years the loan runs, with loan `p` over `n` instalments. */
const lowest = (p: number, n: number) => Math.min(...Array.from({ length: 16 }, (_, k) => k + 1).filter((k) => 5 + 12 * (k - 1) < n).map((k) => block(k, p) / left(p, n, 5 + 12 * (k - 1))));
const facr = (r: Report) => Math.min(...r.years.filter((y) => y.facr !== undefined).map((y) => y.facr as number));

/** A proprietor's tax by hand (engine/data/tax.json, the new regime of section 202): nil to 4 lakh, then 5% to 30% by
 * 4 lakh steps, the rebate to 12 lakh, a surcharge of 10% above 50 lakh and 15% above 1 crore, each with its marginal
 * relief (the tax above a threshold is never more than the tax at it plus the income above it), and 4% cess. */
const slabTax = (x: number) => {
  if (x <= 0) return 0;
  const bands = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
  const slabs = (y: number) => bands.reduce((t, [to, r], k) => t + (Math.max(0, Math.min(y, to) - (k ? bands[k - 1][0] : 0)) * r) / 100, 0);
  const rebated = (y: number) => (y <= 1200000 ? Math.max(0, slabs(y) - 60000) : Math.min(slabs(y), y - 1200000));
  const t = x > 10000000 ? Math.min(rebated(x) * 1.15, rebated(10000000) * 1.1 + x - 10000000) : x > 5000000 ? Math.min(rebated(x) * 1.1, rebated(5000000) + x - 5000000) : rebated(x);
  return t * 1.04;
};
/** The DSCR of the k-th year by hand, at ₹`price` a widget and loan `p` over `n` instalments: (profit after tax +
 * depreciation + the loan's interest) ÷ (the loan's interest + principal). 2026-27 (k = 1) holds five months at 60% use:
 * sales of 10,000 × 5 × 60% × ₹price, 40% of them left after variable costs, 50,00,000 of fixed costs, the books'
 * depreciation for five months and the tax's at half the rate (under 180 days in use), the limit's interest for five
 * months; the loan's interest on the loan less 0 to 4 instalments. A later year: use 70% then 80%, fixed costs up 5% a
 * year, depreciation on what is left in the books (10%, 15%) and for tax (half the rate in the first year), the limit's
 * interest for the year, the limit moving with the use as the gap it funds does (CONV3, D-POL-72: × 70/60, then × 80/60),
 * the loan's interest after 5 + 12(k − 2) to 16 + 12(k − 2) instalments. Tax on the profit for tax
 * (the books' depreciation added back, the tax's taken off); used only where no loss of an earlier year is left to set off. */
function dscrIn(k: number, price: number, p: number, n: number) {
  const first = k === 1, f = inAssets(p), months = first ? 5 : 12, use = first ? 0.6 : Math.min(80, 50 + 10 * k) / 100;
  const j0 = first ? 0 : 5 + 12 * (k - 2), js = Array.from({ length: months }, (_, m) => j0 + m);
  const dep = first ? (500000 + 3750000) * (5 / 12) * f : (5000000 * (1 - (0.1 * 5) / 12) * 0.9 ** (k - 2) * 0.1 + 25000000 * (1 - (0.15 * 5) / 12) * 0.85 ** (k - 2) * 0.15) * f;
  const taxDep = first ? (250000 + 1875000) * f : (5000000 * 0.95 * 0.9 ** (k - 2) * 0.1 + 25000000 * 0.925 * 0.85 ** (k - 2) * 0.15) * f;
  const interest = js.reduce((t, j) => t + left(p, n, j) * i, 0);
  const pbt = 10000 * months * use * price * 0.4 - (12000000 * 1.05 ** (k - 1) * months) / 12 - dep - interest - (5300000 * (use / 0.6) * 0.093 * months) / 12;
  return (pbt - slabTax(pbt + dep - taxDep) + dep + interest) / (interest + left(p, n, j0) - left(p, n, j0 + months));
}

describe('the fix beside the miss (OR2)', () => {
  it('case F misses only the fixed-asset cover: the plant loses value faster than the loan is repaid', () => {
    const r = projectReport(F) as Report, d = diagnose(r, F);
    expect(d.misses).toEqual(['facr']);
    expect(facr(r)).toBeCloseTo(lowest(25000000, 180), 9);
    expect(lowest(25000000, 180).toFixed(4)).toBe('0.5453');
    expect([block(1, 25000000).toFixed(2), left(25000000, 180, 5).toFixed(2), r.years[0].facr?.toFixed(4)]).toEqual(['28411480.03', '24673490.33', '1.1515']);
    // A shorter repayment alone meets the cover only at 5 years or less (1.2178 at 60 instalments, 1.19998 at 72): it
    // gives away 120 of the 180 months, more than either fix below, so it is not among the two shown.
    expect([lowest(25000000, 60).toFixed(4), lowest(25000000, 72).toFixed(5)]).toEqual(['1.2178', '1.19998']);
    expect(120 / 180).toBeGreaterThan(13690000 / 25000000);
  });

  it('proposes the least strained fix first: 11 years and ₹1,75,20,000; then the 15 years kept and ₹1,13,10,000', () => {
    const f = fixOf(F)!;
    expect(f.missed).toEqual(['facr']);
    expect(f.fixes.map((k) => [k.instalments.needed, k.loan.needed, k.loan.more])).toEqual([[132, 17520000, 7422030], [180, 11310000, 13583902.5]]);
    // By hand: each meets, and ₹10,000 more (the step at four figures) misses. The promoters bring the loan's cut less
    // the interest before the first sales that a smaller loan saves (a month at 9.3%: 74,80,000 × 9.3% ÷ 12 = 57,970).
    expect([7480000 - (7480000 * 9.3) / 1200, 13690000 - (13690000 * 9.3) / 1200]).toEqual([7422030, 13583902.5]);
    expect(lowest(17520000, 132)).toBeGreaterThanOrEqual(1.2);
    expect(lowest(17530000, 132)).toBeLessThan(1.2);
    expect(lowest(11310000, 180)).toBeGreaterThanOrEqual(1.2);
    expect(lowest(11320000, 180)).toBeLessThan(1.2);
    expect([lowest(17520000, 132), lowest(17530000, 132), lowest(11310000, 180), lowest(11320000, 180)].map((v) => v.toFixed(5))).toEqual(['1.20028', '1.19959', '1.20105', '1.19999']);
    expect(facr(f.fixes[0].report)).toBeCloseTo(lowest(17520000, 132), 9);
    expect(facr(f.fixes[1].report)).toBeCloseTo(lowest(11310000, 180), 9);
    // The strain: 48 of 180 months and 74.8 of 250 lakh, the larger 0.2992; keeping 15 years gives 1,36,90,000 of 2.5 crore.
    expect(f.fixes[0].strain).toBeCloseTo(7480000 / 25000000, 12);
    expect(f.fixes[1].strain).toBeCloseTo(13690000 / 25000000, 12);
    // Least strained: 10 years gives away a third of the term, and at 12 years a loan cut by 0.2992 still misses.
    expect(60 / 180).toBeGreaterThan(7480000 / 25000000);
    expect(lowest(17520000, 144)).toBeLessThan(1.2);
    expect(f.fixes[0].levers).toMatchObject({ promoters: 7480000, instalments: -48 });
  });

  it('meets every level the miss needs and loses none: the DSCR stays met', () => {
    for (const k of fixOf(F)!.fixes) {
      const x = withEmis({ ...F, loan: { ...F.loan, amount: k.loan.needed } }, k.instalments.needed);
      expect(diagnose(projectReport(x) as Report, x).misses).toEqual([]);
    }
  });

  it('at ₹600 a widget, five levels miss and one fix now meets them all: 10 years and ₹1,80,30,000; the part year shown', () => {
    // Under D-UX-350 no fix was offered here: interest cover was judged in the five months of 2026-27, about 0.03, and
    // neither the loan nor the repayment could lift it. Judged from 2027-28 (D-POL-47), the part year is shown, never
    // judged: 1,80,00,000 of sales × 40% = 72,00,000 less 50,00,000 fixed and 17,82,270.03 of depreciation = 4,17,730.03,
    // over the loan's interest for November to March and the limit's 2,05,375, 11,69,103.17: 0.3573.
    const x: ReportInput = { ...F, products: [{ name: 'Widgets', unitsMonth: 10000, price: 600 }] }, f = fixOf(x)!;
    const pbit = 18000000 * 0.4 - 5000000 - (500000 + 3750000) * (5 / 12) * inAssets(25000000);
    const pf = pbit / ([0, 1, 2, 3, 4].reduce((t, j) => t + left(25000000, 180, j) * i, 0) + 205375);
    expect(pf.toFixed(4)).toBe('0.3573');
    // Debt-equity meets since the promoters bring a quarter of the working capital (D-POL-86): 3.7976 against its 4.
    expect(f.missed).toEqual(['tolTnw', 'dscrAverage', 'dscrLowest', 'interestCover', 'facr']);
    const ic = f.diagnosis.checks.find((c) => c.id === 'interestCover');
    expect([ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual(['2026-27', 5]);
    expect(ic?.partFirst?.value).toBeCloseTo(pf, 9);
    // D-POL-49: the current ratio missed only in the five months of 2026-27; judged from 2027-28 it meets, and the part
    // year is still shown beside it. Read again off that year's balance sheet: current assets and cash over the limit, the
    // creditors and the next year's principal (CONV2, D-POL-74), instalments 6 to 17 by hand: 8,37,017.37.
    const cr = f.diagnosis.checks.find((c) => c.id === 'currentRatio'), r0 = projectReport(x) as Report, y0 = r0.years[0];
    expect([cr?.meets, cr?.fy, cr?.partFirst?.fy, cr?.partFirst?.months]).toEqual([true, '2027-28', '2026-27', 5]);
    const due12 = left(25000000, 180, 5) - left(25000000, 180, 17);
    expect(due12.toFixed(2)).toBe('837017.37');
    expect(cr?.partFirst?.value).toBeCloseTo((y0.currentAssets + y0.cash) / (y0.wcLoan + y0.creditors + due12), 9);
    expect(cr?.partFirst?.value).toBeLessThan(cr?.level as number);
    expect(f.fixes.map((k) => [k.instalments.needed, k.loan.needed, k.loan.more])).toEqual([[120, 18030000, 6915982.5]]);
    expect(6970000 - (6970000 * 9.3) / 1200).toBe(6915982.5);
    // The DSCR of 2035-36 binds the loan, by hand: 1.25035 at ₹1,80,30,000, 1.24967 at ₹10,000 more, under 1.25 (₹1,86,50,000
    // with the limit held as asked; CONV3 grows it with the use, 53,00,000 × 80/60 by then, and its interest with it). Its
    // year's fixed costs, 1,20,00,000 × 1.05⁹, against flat prices make it the lowest year.
    expect([dscrIn(10, 600, 18030000, 120).toFixed(5), dscrIn(10, 600, 18040000, 120).toFixed(5)]).toEqual(['1.25035', '1.24967']);
    const y = withEmis({ ...x, loan: { ...x.loan, amount: 18030000 } }, 120), d = diagnose(projectReport(y) as Report, y);
    expect(d.misses).toEqual([]);
    const low = d.checks.find((c) => c.id === 'dscrLowest');
    expect(low?.fy).toBe('2035-36');
    expect(low?.worst).toBeCloseTo(dscrIn(10, 600, 18030000, 120), 9);
  });

  it('offers none when the repayment and the loan cannot meet a level missed: interest cover at ₹350, the first full year selling below its costs', () => {
    // By hand: 2027-28 sells 10,000 × 12 × 70% × ₹350 = 2,94,00,000, 40% of it 1,17,60,000 against fixed costs of
    // 1,26,00,000: 8,40,000 short before depreciation and interest, and the limit's interest alone is 4,92,900, so
    // interest cover there is below nil at any loan and any repayment.
    const x: ReportInput = { ...F, products: [{ name: 'Widgets', unitsMonth: 10000, price: 350 }] }, f = fixOf(x)!;
    expect(10000 * 12 * 0.7 * 350 * 0.4 - 12000000 * 1.05).toBe(-840000);
    expect(f.missed).toContain('interestCover');
    expect(f.fixes).toEqual([]);
    const ic = f.diagnosis.checks.find((c) => c.id === 'interestCover');
    expect(ic?.partFirst?.fy).toBe('2026-27');
    expect(fixOf({ ...F, loan: { ...F.loan, amount: 10000000 } })).toBeUndefined();
  });
});

// The sliders on case F (OR11d): the board opens as typed, the fix no longer standing in for the plan (D-UX-182 retired);
// held at the fix's levers, it agrees with "Use this". The fewest instalments the board takes is where the lowest-year DSCR
// still meets and the cash lasts (the instalments free, the loan held at the fix's); 2026-27, five instalments by 31 March,
// is a part first year whose DSCR is shown and no longer sets it (D-POL-58), while its cash does. Its DSCR by hand
// (`dscrIn`): at ₹1,75,20,000, 4,50,00,000 of sales leave 1,30,00,000 before depreciation and interest; less 17,78,848.13
// of depreciation, 5,69,648.94 of the loan's interest over 12 instalments and 2,05,375 of the limit's, 1,04,46,127.94 of
// profit; for tax the depreciation is 21,34,617.75 (half the rate), so 1,00,90,358.31 is taxed: 3,00,000 on the slabs
// to 24 lakh and 30% above, 26,07,107.49, the 15% surcharge capped by its relief at 28,38,000 + 90,358.31, and 4% cess,
// 30,45,492.65. Cash for the loan, 97,49,132.35, over 76,72,941.54 of interest and principal: 1.2706. Under 12 the total
// loan tenure holds less than a year of instalments, which the report no longer takes (D-POL-87). The term loan as typed, 2.5 crore: 1.2586 at 17, and 1.1888 at 16.
describe('The sliders on case F (OR11d)', () => {
  it('open as typed, and held at the fix work: the promoters bring ₹74,22,030 more', () => {
    const f = fixOf(F)!.fixes[0];
    expect((makePlan(F, { typed: true }) as Plan).levers).toEqual(AS_TYPED);
    const q = makePlan(F, { typed: true, held: f.levers }) as Plan;
    expect([q.works, q.levers]).toEqual([true, f.levers]);
    expect(q.promoters.more).toBe(7422030);
    expect(q.promoters.plan).toBeCloseTo(f.report.finance.promoter, 6);
  });

  it('let the repayment shorten down to a year, or to where the cash runs short', () => {
    const f = fixOf(F)!.fixes[0], q = makePlan(F, { typed: true, held: { promoters: f.levers.promoters } }) as Plan;
    const read = (n: number, levers = f.levers) => {
      const y = withLevers(F, { ...levers, instalments: n - 180 }), r = projectReport(y) as Report, k = diagnose(r, y).checks.find((c) => c.id === 'dscrLowest')!;
      return { k, r, y0: r.years[0] };
    };
    const dscr = (n: number, levers = f.levers) => { const { k } = read(n, levers); return [k.meets, k.fy, (k.partFirst?.value as number).toFixed(4)]; };
    // 2026-27's five months are shown on their own and judged no more (D-POL-58): 1.2706 at 12, by hand, shown while
    // 2027-28 is judged. 11 is under a year of instalments and is refused (D-POL-87).
    expect(slabTax(10090358.313848814).toFixed(2)).toBe('3045492.65');
    expect(dscrIn(1, 1500, 17520000, 12).toFixed(4)).toBe('1.2706');
    expect(dscr(12)).toEqual([true, '2027-28', '1.2706']);
    expect(projectReport(withLevers(F, { ...f.levers, instalments: 11 - 180 }))).toHaveProperty('needs');
    expect([dscrIn(1, 1500, 25000000, 17), dscrIn(1, 1500, 25000000, 16)].map((v) => v.toFixed(4))).toEqual(['1.2586', '1.1888']);
    expect([dscr(17, AS_TYPED), dscr(16, AS_TYPED)]).toEqual([[true, '2027-28', '1.2586'], [true, '2027-28', '1.1888']]);
    // As typed the cash sets the floor: 2026-27 pays five instalments, so fewer of them take more out of its cash. Its service
    // is the closed form's, five instalments' principal and interest; between two repayments its cash and service
    // together move only by its cash for the loan, worked by hand (`dscrIn` × the service). At 2.5 crore it lasts
    // at 14 and is 2,43,791.42 short at 13. At the fix's 1,75,20,000 it lasts at 12, so the year of instalments is the floor.
    const svc = (p: number, n: number) => p - left(p, n, 5) + [0, 1, 2, 3, 4].reduce((t, j) => t + left(p, n, j) * i, 0);
    const avail = (p: number, n: number) => dscrIn(1, 1500, p, n) * svc(p, n);
    for (const [p, lv, ok, short, need] of [[25000000, AS_TYPED, 14, 13, '243791.42']] as const) {
      const a = read(ok, lv), b = read(short, lv);
      expect(a.y0.service).toBeCloseTo(svc(p, ok), 4);
      expect(b.y0.service).toBeCloseTo(svc(p, short), 4);
      expect(a.y0.cash + a.y0.service - (b.y0.cash + b.y0.service)).toBeCloseTo(avail(p, ok) - avail(p, short), 4);
      expect([a.r.cashShort, a.k.meets, b.r.cashShort?.first, b.r.cashShort?.need.toFixed(2)]).toEqual([undefined, true, '2026-27', need]);
    }
    expect(read(12).r.cashShort).toBeUndefined();
    expect(q.limits.fewest).toBe(12 - 180);
    expect((makePlan(F, { typed: true }) as Plan).limits.fewest).toBe(14 - 180);
  });
});
