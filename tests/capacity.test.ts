/**
 * How much loan the business can carry (CAP1, docs/CAPACITY-FIRST.md §5.1). Every figure carry() gives is re-read here
 * by a fresh run of the report (engine/report.ts) or worked a second way in closed form, never taken on the engine's word.
 * The cases: "Sample Metals" (tests/fixtures/solve-part-year.json, fictional and model-worked); Rahul's example of
 * docs/CAPACITY-FIRST.md §1 as a loan-only business; a public worked example (Bodmer, below); random fictional units.
 */
import { describe, expect, it } from 'vitest';
import FX from './fixtures/solve-part-year.json';
import { emisOf, withEmis, withHoliday } from '../engine/loan';
import { amortization, type Amortization } from '../engine/dscr';
import { carry, type Carry } from '../engine/capacity';
import { diagnose, levelFor, type Levels } from '../engine/ratios';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { operatingOf } from '../engine/operating';
import { solve, type Solution, type Solved } from '../engine/solve';

const S = FX.input as ReportInput;
/** The same unit with fuller margins: it carries more than it asks. */
const H: ReportInput = { ...S, variablePct: 60, fixedCosts: 2400000, utilisationPct: [55, 65, 75] };
const got = (x: ReportInput, lv?: Levels) => carry(x, { levels: lv }) as Carry;
const at = (x: ReportInput, a: number) => projectReport({ ...x, loan: { ...x.loan, amount: a } }) as Report;
const isReport = (r: unknown): r is Report => !!r && typeof r === 'object' && !('needs' in r) && !('blocked' in r);
/** A fresh run fits: both DSCRs at their levels and no cash short, unless cash is short at the least loan too. The average
 * meets with and without a last part year (D-POL-25), read here from the plan's own rows, not the engine's `without`. */
function fits(x: ReportInput, a: number, lv?: Levels): boolean {
  const r = projectReport({ ...x, loan: { ...x.loan, amount: a } });
  if (!isReport(r) || !r.lowest || r.average === undefined) return false;
  const own = (at(x, 1) as Report).cashShort, avg = levelFor('dscrAverage', 'fresh', lv);
  return r.lowest.dscr >= levelFor('dscrLowest', 'fresh', lv) - 1e-9 && r.average >= avg - 1e-9 && withoutMeets(r, avg) && (!r.cashShort || !!own);
}
/** The average without the last year counted, by totals, when its loan's last instalments there are fewer than a year's:
 * counted again here from the loan's own schedule (the months of its last financial year), a second way to the engine's. */
function withoutMeets(r: Report, level: number): boolean {
  const used = r.years.filter((y) => y.counted), end = used.at(-1);
  if (!end || used.length < 2) return true;
  const fyOf = (ym: string) => { const [y, m] = ym.split('-').map(Number); const s = m >= 4 ? y : y - 1; return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };
  const last = r.debt.months.filter((m) => m.instalment !== undefined && fyOf(m.month) === end.fy).length;
  if (last >= (r.loanTerms.frequency === 'quarterly' ? 4 : 12)) return true;
  const rest = used.slice(0, -1);
  return rest.reduce((t, y) => t + y.available, 0) / rest.reduce((t, y) => t + y.service, 0) >= level - 1e-9;
}

/** Sample Metals as typed, year by year by hand, apart from the engine, with a holiday of m months (seven or more): 2026-27
 * holds January to March (months 7 to 9, June 2026 being month 0), then whole years. Sales 3,00,00,000 × use (50%, 65%,
 * then 80%), 32% of them left after variable costs, fixed costs 36,00,000 rising 5% a year, a quarter of each in 2026-27;
 * the limit's interest 2,30,000 a year at 50% use, growing with the sales it funds (CONV3). The loan of 75,00,000 at 11%, 72 instalments of 1,04,166.67, the first at the end
 * of month m; the seven months' interest before the first sale, 4,81,250, sits in the assets (D-POL-47), so the tax's
 * depreciation is 6,25,000 × f in 2026-27 (half the rate) and then 10%, 15% and 10% on what is left of the building,
 * plant and furniture for tax, f = 1 + 4,81,250 ÷ 95,00,000. The preliminary 2,00,000 comes off over five years, 40,000
 * a year. A loss for tax is set off against the next years' profit (TAX1); the firm pays 31.2% on the rest. Cash for the
 * loan is the year's profit before depreciation and interest less the limit's interest and the tax; a year is counted
 * when an instalment falls in it. */
function metalsYears(m: number) {
  const L = 7500000, n = 72, i = 0.11 / 12, f = 1 + (7 * L * i) / 9500000, paid = (t: number) => Math.min(n, Math.max(0, t - m));
  const ys: { available: number; service: number; principal: number }[] = [];
  let brought = 0;
  for (let k = 0; k < 8; k++) {
    const from = k ? 10 + 12 * (k - 1) : 7, to = k ? 21 + 12 * (k - 1) : 9, part = k ? 1 : 0.25;
    const interest = Array.from({ length: to - from + 1 }, (_, j) => L * i * (1 - paid(from + j) / n)).reduce((s, v) => s + v, 0);
    const principal = (L / n) * (paid(to + 1) - paid(from)), use = [50, 65, 80][Math.min(k, 2)] / 100;
    const pbdit = (30000000 * use * 0.32 - 3600000 * 1.05 ** k) * part, wc = ((230000 * use) / 0.5) * part;
    const taxDep = k ? (3000000 * 0.95 * 0.9 ** (k - 1) * 0.1 + 6000000 * 0.925 * 0.85 ** (k - 1) * 0.15 + 500000 * 0.95 * 0.9 ** (k - 1) * 0.1) * f : 625000 * f;
    const profit = pbdit - wc - interest - (k < 5 ? 40000 : 0) - taxDep, off = profit > 0 ? Math.min(brought, profit) : 0;
    brought += profit > 0 ? -off : -profit;
    ys.push({ available: pbdit - wc - Math.max(0, profit - off) * 0.312, service: interest + principal, principal });
  }
  const counted = ys.filter((y) => y.principal > 0), ratio = (zs: typeof ys) => zs.reduce((s, y) => s + y.available, 0) / zs.reduce((s, y) => s + y.service, 0);
  return { average: ratio(counted), without: ratio(counted.slice(0, -1)), withoutSums: [counted.slice(0, -1).reduce((s, y) => s + y.available, 0), counted.slice(0, -1).reduce((s, y) => s + y.service, 0)] };
}

/** A business with nothing but its cash for the loan: typed sales, no costs but the variable share, no stock or debtors,
 * a proprietor under the rebate (tax nil), the loan drawn in April and repaid from that month, so every year of the loan
 * is a whole financial year with `forLoan` of cash. */
const loanOnly = (forLoan: number, o: { ratePct: number; instalments: number; amount: number; style: 'emi' | 'equal-principal'; moratorium?: number; disbursed?: string }): ReportInput => ({
  taxBy: 'proprietor', drawingsMonth: 0, cost: { machinery: 2 * o.amount },
  loan: { amount: o.amount, ratePct: o.ratePct, disbursed: o.disbursed ?? '2027-04', moratoriumMonths: o.moratorium ?? 0, tenureMonths: (o.moratorium ?? 0) + o.instalments, frequency: 'monthly', style: o.style },
  salesBy: 'typed', sales: 10 * forLoan, salesGrowthPct: 0, monthsToStart: 0, variablePct: 90, fixedCosts: 0, fixedGrowthPct: 0,
  days: { stock: 0, debtors: 0, creditors: 0 }, wcLimit: 0, wcRatePct: 0,
});

describe('the figure', () => {
  it('a public worked example: Bodmer, 600 a period at a 1.5 DSCR over two periods carries 800', () => {
    // Source: Edward Bodmer, "Sculpting and Debt Fees (Including Fees for DSRA L/C)", edbodmer.com (read 11-11-2026):
    // "If there were no fees in the example, the debt would be 800 rather than 700 for the DSCR target of 1.5 on 600 per
    // year of debt. Here 600/1.5 is 400 and the total debt service over 2 periods is 800." (The interest rate is zero.)
    // Here in thousands of rupees: ₹6,00,000 a year for the loan, 24 monthly instalments in two whole financial years
    // (drawn in March 2027, a month's holiday, repaid April 2027 to March 2029), the lender's level 1.5 for both DSCRs.
    const x: ReportInput = { ...loanOnly(600000, { ratePct: 0, instalments: 24, amount: 1000000, style: 'equal-principal', moratorium: 1, disbursed: '2027-03' }) };
    const lv = { dscrLowest: 1.5, dscrAverage: 1.5 }, c = got(x, lv);
    const r = at(x, 800000), full = r.years.filter((y) => y.counted);
    expect(full.map((y) => [y.fy, Math.round(y.available), Math.round(y.service)])).toEqual([['2027-28', 600000, 400000], ['2028-29', 600000, 400000]]);
    expect(c.carries).toBe(800000);                    // Bodmer's 800, in thousands
    expect(2 * (600000 / 1.5)).toBe(800000);           // the second way: two periods of 600 ÷ 1.5
    expect(c.gap).toBe(200000);
    expect(c.how).toMatchObject({ level: 1.5 });
    expect(Math.round(c.how.available)).toBe(600000);
    expect(Math.round(c.how.forInstalments)).toBe(400000);
  });

  it("Rahul's example of §1: ₹8,00,000 per year of instalments at 10%, worked by the schedule and the annuity's closed form", () => {
    // ₹10,00,000 a year for the loan at the lowest year's 1.25 leaves ₹8,00,000 for the instalments, ₹66,666.67 a
    // month. The closed form: the loan an annuity of A a month repays over n months at r a month is A × (1 − (1 + r)^−n) ÷ r.
    const A = 800000 / 12, r = 0.1 / 12, pv = (n: number) => (A * (1 - (1 + r) ** -n)) / r;
    const table: [number, number][] = [[60, 3137691], [84, 4015778], [120, 5044744], [180, 6203829]];
    for (const [n, figure] of table) {
      expect(Math.round(pv(n))).toBe(figure);
      const s = amortization({ amount: pv(n), ratePct: 10, disbursed: '2027-04', moratoriumMonths: 0, instalments: n, frequency: 'monthly', style: 'emi' }) as Amortization;
      expect(s.level).toBeCloseTo(A, 6);
      const lv = { dscrAverage: 1.25 }, c = got(loanOnly(1000000, { ratePct: 10, instalments: n, amount: 10000000, style: 'emi' }), lv);
      expect(c.carries).toBe(Math.floor(figure / 1000) * 1000);
      expect(c.limitedBy.check).toBe('dscrLowest');
    }
    // However long: the interest alone on ₹80,00,000 takes the whole ₹8,00,000.
    expect(A / r).toBeCloseTo(8000000, 6);
    expect(got(loanOnly(1000000, { ratePct: 10, instalments: 180, amount: 10000000, style: 'emi' }), { dscrAverage: 1.25 }).carries).toBeLessThan(8000000);
  }, 30000); // two full searches: ~2 s alone, past the 5 s default when CI runs every file at once (it timed out on main too, run 48628875694)

  it('at the figure a fresh run fits, and one rounding step more misses', () => {
    for (const x of [S, H, { ...S, wcLimit: 0 }]) {
      const c = got(x);
      expect(c.carries).toBeGreaterThan(0);
      expect(fits(x, c.carries)).toBe(true);
      expect(fits(x, c.carries + 1000)).toBe(false);
      expect(c.carries % 1000 === 0 || c.carries === c.asked).toBe(true);
    }
  });

  it("Sample Metals: the first full year's DSCR limits it, the part year's cash carried by the margin money, worked by hand", () => {
    // The margin for working capital, a quarter of the first full year's need, stands in the project's cost and the
    // promoters bring it (PR-01, D-POL-86). At 50% use: debtors 1,50,00,000 × 45 ÷ 365 = 18,49,315.07, the stock and the
    // creditors both 30 days of variable costs, so the need is 18,49,315.07 and the margin 4,62,328.77. The part year's cash
    // before the loan was 3,93,184.93 and is 8,55,513.70 with it, over a service of 0.0822917 of the loan: 1,03,96,000,
    // above the loan asked, so it limits nothing (it held the loan to 47,77,000 before).
    // 2027-28 now sets the figure: 3,00,00,000 × 65% × 32% = 62,40,000, less fixed costs 37,80,000 and the limit's interest
    // 2,99,000, leaves 21,61,000 and no tax; ÷ 1.25 = 17,28,800 for the instalments. The year holds months 10 to 21: twelve
    // instalments of a 72nd, and interest on 12 − (4 + 5 + … + 15) ÷ 72 = 10.41667 months of the loan at 11% ÷ 12, so its
    // service is 0.2621528 of the loan: 17,28,800 ÷ 0.2621528 = 65,94,627, so 65,94,000.
    const c = got(S), r0 = at(S, S.loan.amount as number), y0 = r0.years[0], r1 = at(S, c.carries), r2 = at(S, c.carries + 1000);
    expect(c.limitedBy).toEqual({ check: 'dscrLowest', fy: '2027-28' });
    const need = 15000000 * 45 / 365;
    expect(r0.workingCapital?.margin).toBeCloseTo(need / 4, 6);
    const before = y0.cash + y0.service, part = y0.service / (S.loan.amount as number);
    expect([y0.tax, before.toFixed(2)]).toEqual([0, '855513.70']);
    expect(before - need / 4).toBeCloseTo(393184.93, 2);
    expect(before / part).toBeGreaterThan(S.loan.amount as number);
    const available = 30000000 * 0.65 * 0.32 - 3600000 * 1.05 - 230000 * 1.3, share = 12 / 72 + (12 - 114 / 72) * 0.11 / 12;
    expect([available, r1.years[1].tax]).toEqual([2161000, 0]);
    expect(r1.years[1].service / c.carries).toBeCloseTo(share, 9);
    expect(c.carries).toBe(Math.floor(available / 1.25 / share / 1000) * 1000);
    expect(c.carries).toBe(6594000);
    // The bracket by fresh runs: 1.25012 at the figure, 1.24993 a thousand more; the cash lasts at both.
    expect([r1.lowest?.fy, r1.lowest?.dscr.toFixed(5), r2.lowest?.dscr.toFixed(5), r1.cashShort, r2.cashShort]).toEqual(['2027-28', '1.25012', '1.24993', undefined, undefined]);
    // The part year's DSCR is far under 1.25 and shown, never judged (D-POL-58).
    expect(r1.years[0].available / r1.years[0].service).toBeLessThan(1.25);
    expect(c.how).toMatchObject({ fy: '2027-28', level: 1.25, available: 2161000 });
    expect(c.how.forInstalments).toBeCloseTo(c.how.available / 1.25, 6);
  });
});

describe('the closers and the verdict', () => {
  it('a case that carries has no closers', () => {
    const c = got(H);
    expect(c.carries).toBeGreaterThanOrEqual(c.asked);
    expect(c.gap).toBe(0);
    expect(c.verdict).toBe('carries');
    expect(c.closers).toEqual([]);
  });

  it('each closer that closes fits at the loan asked, and a step less does not', () => {
    const c = got(S);
    expect(c.verdict).toBe('closable');
    const closing = c.closers.filter((k) => k.closes);
    expect(closing.map((k) => k.id).sort()).toEqual(['holiday', 'own', 'price', 'term', 'use']);
    // Your own money fits at the figure, not the loan asked: it is read on its own below.
    for (const k of closing.filter((q) => q.id !== 'own')) {
      const y = k.input as ReportInput;
      expect(fits(y, c.asked)).toBe(true);
      expect(k.reaches).toBeGreaterThanOrEqual(c.asked);
      // A step less on its own box, written here: a month of holiday, a rupee of price, an instalment, 0.1 of a point of use
      // in every year under the most.
      const less: ReportInput = k.id === 'holiday'
        ? withHoliday(y, (y.loan.moratoriumMonths as number) - 1)
        : k.id === 'price' ? { ...y, price: (y.price as number) - 1 }
        : k.id === 'term' ? withEmis(y, (emisOf(y.loan) as number) - 1)
        : { ...y, utilisationPct: (y.utilisationPct as number[]).map((p, i) => (p >= 85 && (S.utilisationPct as number[])[i] + ((k.to as number) - (k.from as number)) > 85 ? p : Math.round((p - 0.1) * 10) / 10)) };
      expect(fits(less, c.asked)).toBe(false);
    }
    // 20 months, with and without its last part year (D-POL-25), by hand (`metalsYears`): the limit grows with the sales
    // it funds (CONV3, D-POL-72), 2,30,000 of interest × 65 ÷ 50 in 2027-28 and × 80 ÷ 50 after, and the average without
    // the last year is 1,44,32,240.24 ÷ 96,02,690.97 = 1.50294; at 19 months 1,44,13,769.41 ÷ 96,47,656.25 = 1.49402, under
    // 1.5. The second way: at 14 months the cash without the last year was 1,48,39,138.49 with the limit flat and is
    // 1,43,16,946.49 now, 5,22,192 less = (69,000 + 5 × 1,38,000) of interest × (1 − 31.2%), its five whole years; 14
    // months now read 1.45229. It took 14 before CONV3, 13 before D-POL-47 and 16 before TAX1.
    expect(c.closers.find((k) => k.id === 'holiday')).toMatchObject({ from: 6, to: 20 });
    expect([metalsYears(20).without.toFixed(5), metalsYears(19).without.toFixed(5)]).toEqual(['1.50294', '1.49402']);
    expect(metalsYears(20).withoutSums.map((v) => v.toFixed(2))).toEqual(['14432240.24', '9602690.97']);
    expect(metalsYears(19).withoutSums.map((v) => v.toFixed(2))).toEqual(['14413769.41', '9647656.25']);
    expect(14839138.49 - metalsYears(14).withoutSums[0]).toBeCloseTo((69000 + 5 * 138000) * (1 - 0.312), 2);
    const h = c.closers.find((k) => k.id === 'holiday')?.input as ReportInput;
    expect(at(h, c.asked).average).toBeCloseTo(metalsYears(20).average, 9);
    expect(at(withHoliday(h, 19), c.asked).average).toBeCloseTo(metalsYears(19).average, 9);
    // Your own money: the promoters' share was → becomes, at the figure: a cut of 75,00,000 − 65,94,000 = 9,06,000, within
    // half the loan (37,50,000), less the ₹58,135 of interest before the first sale that the smaller loan no longer costs.
    const own = c.closers.find((k) => k.id === 'own');
    expect(own).toMatchObject({ closes: true, reaches: c.carries });
    expect(c.asked - c.carries).toBe(906000);
    expect((own?.to as number) - (own?.from as number)).toBeCloseTo(906000 * (1 - 7 * 0.11 / 12), 6);
    expect(fits(own?.input as ReportInput, c.carries)).toBe(true);
    expect(own?.to).toBeCloseTo(at(S, c.carries).finance.promoter, 6);
  });

  it('a closer that cannot close says how far it reaches, worked again by a fresh run', () => {
    // Variable costs at 75% and fixed costs of 42,00,000: ten per cent on the price, the most a price may rise, is not enough.
    const thin: ReportInput = { ...S, variablePct: 75, fixedCosts: 4200000 };
    const c = got(thin), price = c.closers.find((k) => k.id === 'price');
    expect(price).toMatchObject({ closes: false, from: 250, to: 275 });
    const y: ReportInput = { ...thin, price: 275 };
    expect(price?.reaches).toBeLessThan(c.asked);
    expect(fits(y, price?.reaches as number)).toBe(true);
    expect(fits(y, (price?.reaches as number) + 1000)).toBe(false);
  });

  it('costs above the sales before any instalment: not as it stands, and no plan until the first year\'s figures are put right (PR-22)', () => {
    // 1,50,00,000 of sales at 50% use leave 37,50,000 at 75% variable, under 42,00,000 of fixed costs: ₹4,50,000 short a
    // year before the loan. No tenure or growth mends that, so the solver waits for the year's own figures (D-POL-88).
    const thin: ReportInput = { ...S, variablePct: 75, fixedCosts: 4200000 };
    const c = got(thin), s = solve(thin) as Solved;
    expect(operatingOf(thin)).toMatchObject({ state: 'deficit', short: 450000 });
    expect([c.verdict, c.nearest, s.plans, s.waits]).toEqual(['notAsItStands', 'use', [], true]);
  }, 30000);

  it('no change alone closes thinner margins, but a whole plan does: closable, the part year shown and not judged', () => {
    // 72% variable and 42,00,000 of fixed costs: the year covers its costs, never the loan. By hand, 2027-28 has
    // 1,95,00,000 × 28% − 44,10,000 − 2,99,000 = 7,51,000, ÷ 1.25 ÷ 0.2621528 (above) = 22,91,793, so 22,91,000.
    const weak: ReportInput = { ...S, variablePct: 72, fixedCosts: 4200000 };
    const c = got(weak), s = solve(weak) as Solved, p = s.plans.find((q) => q.works) as Solution;
    expect([c.carries, c.verdict, c.nearest]).toEqual([2291000, 'closable', undefined]);
    expect(Math.floor(751000 / 1.25 / (12 / 72 + (12 - 114 / 72) * 0.11 / 12) / 1000) * 1000).toBe(2291000);
    expect(c.closers.some((k) => k.closes)).toBe(false);
    // Read afresh, the plan meets every level and the cash lasts.
    const r = projectReport(p.input) as Report, d = diagnose(r, p.input, 'fresh');
    expect([d.misses, r.cashShort]).toEqual([[], undefined]);
    // Its part year by hand, shown: three months of sales at its use and price, 28% of them left, less 10,50,000 fixed,
    // 3,12,500 × f of depreciation and 40,000 written off, over the loan's interest for January to March and 57,500.
    const L = p.input.loan.amount as number, m = p.input.loan.moratoriumMonths as number, n = (p.input.loan.tenureMonths as number) - m, i = 0.11 / 12;
    const u1 = (p.input.utilisationPct as number[])[0], price = p.input.price as number;
    const pbit = (120000 * (u1 / 100) * price * 0.28) / 4 - 1050000 - 312500 * (1 + (7 * L * i) / 9500000) - 40000;
    const ic1 = pbit / ([7, 8, 9].reduce((t, k) => t + L * i * (1 - Math.min(n, Math.max(0, k - m)) / n), 0) + 57500);
    expect(m).toBeGreaterThanOrEqual(6);
    const ic = d.checks.find((k) => k.id === 'interestCover');
    expect([ic?.meets, ic?.fy, ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual([true, '2027-28', '2026-27', 3]);
    expect(ic?.partFirst?.value).toBeCloseTo(ic1, 9);
    expect(ic1).toBeLessThan(1.5);
  }, 30000);

  it('nothing closes: not as it stands, the nearest named, and the cash the business needs whatever the loan', () => {
    // Thinner still, so that nothing can close it: 86% variable. By hand, at the most
    // use (85%) and the most price (₹275, 10% up), 14% of 1,20,000 × 85% × ₹275 = 39,27,000 is left against 42,00,000 of
    // fixed costs; prices may grow 5% a year at most, as fast as the costs, so every year earns less than its costs before
    // depreciation and interest, and every DSCR is below nil, whatever the loan, the repayment or the plan.
    expect(0.14 * 120000 * 0.85 * 275).toBeLessThan(4200000);
    const weak: ReportInput = { ...S, variablePct: 86, fixedCosts: 4200000 };
    const c = got(weak);
    expect(c.carries).toBe(0);
    expect(c.verdict).toBe('notAsItStands');
    expect(c.closers.some((k) => k.closes)).toBe(false);
    const best = Math.max(...c.closers.map((k) => k.reaches));
    expect(c.closers.find((k) => k.id === c.nearest)?.reaches).toBe(best);
    // Cash runs short even at the least loan: it is the business's, so it never limits the figure, and keepReady is the
    // report's own shortfall at the loan asked.
    expect(at(weak, 1).cashShort).toBeDefined();
    expect(c.keepReady).toBe(at(weak, weak.loan.amount as number).cashShort?.need);
  }, 30000); // a full search for each closer: ~3 s alone, past the 5 s default when CI runs every file at once (as dscr.sim)

  it('the bank\'s other checks come at the loan asked, without the two DSCRs', () => {
    const ids = got(S).also.map((k) => k.id);
    expect(ids).not.toContain('dscrLowest');
    expect(ids).not.toContain('dscrAverage');
    expect(ids).toContain('currentRatio');
  });

  it('the same input gives the same answer', () => {
    expect(JSON.stringify(got(S))).toBe(JSON.stringify(got(S)));
  });
});

describe('invariants over random fictional units', () => {
  // A seeded generator: the same cases on every run.
  let seed = 20261111;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const unit = (): ReportInput => {
    const later = pick([0, 3, 6, 12]), emis = pick([36, 48, 60, 84, 96]);
    const cost = Math.round(2000000 + rnd() * 18000000), sales = Math.round(cost * (0.8 + rnd() * 1.7));
    return {
      taxBy: pick(['proprietor', 'firm', 'company']), drawingsMonth: 0, cost: { machinery: Math.round(cost * 0.7), building: Math.round(cost * 0.3) },
      loan: { amount: Math.round(cost * (0.4 + rnd() * 0.5)), ratePct: Math.round((8 + rnd() * 6) * 10) / 10, disbursed: '2026-07', moratoriumMonths: later, tenureMonths: later + emis, frequency: 'monthly', style: pick(['emi', 'equal-principal']) },
      salesBy: 'typed', sales, salesGrowthPct: pick([5, 8, 10]), monthsToStart: pick([0, 2, 4, 6]),
      variablePct: Math.round(50 + rnd() * 25), fixedCosts: Math.round(sales * (0.04 + rnd() * 0.1)), fixedGrowthPct: pick([0, 3, 5]),
      days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 0, wcRatePct: 0,
    };
  };
  const cases = Array.from({ length: 24 }, unit);
  /** The figure where the cash sets it; none where the cost of the project does (the whole cost borrowed: a higher rate
   * adds interest before the first sale to the cost, so that ceiling rises with the rate). */
  const fig = (x: ReportInput) => { const c = carry(x); return 'carries' in c && c.limitedBy.check !== 'cost' ? c.carries : undefined; };

  it('a higher rate never carries more, on equal instalments of principal where the cash sets the figure', () => {
    // With an EMI a higher rate repays less principal in the first months, so a short first year whose interest before
    // the first sale sits in the project's cost can carry a little more (0.15% in a case met here); equal instalments of
    // principal repay the same principal at any rate, so there the rate only adds to the service.
    let n = 0;
    for (const c0 of cases) {
      const x: ReportInput = { ...c0, loan: { ...c0.loan, style: 'equal-principal' } };
      const a = fig(x), b = fig({ ...x, loan: { ...x.loan, ratePct: (x.loan.ratePct as number) + 1 } });
      if (a === undefined || b === undefined) continue;
      n++;
      expect(b).toBeLessThanOrEqual(a);
    }
    expect(n).toBeGreaterThanOrEqual(12); // 13 before D-POL-58: one case is now set by its cost
  }, 30000); // a search per rate: ~3 s alone, past the 5 s default when CI runs every file at once (as the two above)

  it('a longer term never carries less, where no later year has less cash for the loan', () => {
    // A longer loan reaches later years; where those are weaker (costs rising faster than sales) it can carry less, so
    // the invariant holds only where each year's cash for the loan is at least the year before's, read from the report.
    let n = 0;
    for (const x of cases) {
      const r = projectReport(x);
      if (!isReport(r)) continue;
      const full = r.years.filter((y) => y.months === 12), rising = full.every((y, i) => i === 0 || y.available >= full[i - 1].available - 1);
      if (!rising) continue;
      const a = fig(x), b = fig({ ...x, loan: { ...x.loan, tenureMonths: (x.loan.tenureMonths as number) + 12 } });
      if (a === undefined || b === undefined) continue;
      n++;
      expect(b).toBeGreaterThanOrEqual(a);
    }
    expect(n).toBeGreaterThanOrEqual(6);
  });

  it('every figure fits by a fresh run, and a step more misses', () => {
    for (const x of cases.slice(0, 10)) {
      const c = carry(x);
      if (!('carries' in c) || c.carries === 0) continue;
      expect(fits(x, c.carries)).toBe(true);
      expect(fits(x, Math.max(c.carries, Math.ceil(c.carries / 1000) * 1000) + (c.carries % 1000 ? 0 : 1000))).toBe(false);
    }
  });
});
