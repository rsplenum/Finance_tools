import { describe, expect, it } from 'vitest';
import { project, projNeeds, AHEAD_IDS, type ProjInput, type Projection, type AheadId } from '../engine/projections';
import { projDiagnose, projFixes, projCollateralNeeded } from '../engine/projections-fix';
import type { HeadId } from '../engine/cma';
import { setOffLosses } from '../engine/tax';
import { lossesCheck } from '../engine/dscr-check';
import { CASE_P, CASE_Q, P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';
import { inputOf, shortState } from '../site/src/projections/model';

/*
 * PROJ1's fictional cases, worked outside the engine by a separate Python script written apart from it (scratch, not
 * kept; its method below), the second computation (CLAUDE.md 15). Each line that moves with sales is last year's times
 * the cumulative growth, rounded to the rupee; depreciation at last year's rate (600000 / (3400000 + 600000) = 15%) on
 * the opening block. Term loans repaid at last year's 4,00,000 due within 12 months until cleared, interest at last
 * year's rate (240000 / 2400000 = 10%) on the year's average owed; or, given a monthly instalment, by a month-by-month
 * table of their own (interest on each month's opening, the last instalment clearing). Tax by the Act's own sums for who
 * runs the business: a proprietor's slabs (0 to 4 L nil, then 5% a 4 L step up to 30% above 24 L, the rebate to 12 L
 * with its marginal relief, 4% cess), a firm's 30% and 4% cess, a company's 22% with 10% surcharge and 4% cess; nil on a
 * loss. Drawings at last year's share of profit after tax. The bank borrowing this year held at last year's; in each year
 * after, the turnover method's limit, 25% of sales less the larger of 5% of sales and the NWC, with interest at last
 * year's rate on the year's average borrowed (the opening and closing), found by bisection as the largest borrowing the
 * limit it leads to still covers. Cash is what balances, then checked through the funds flow. The ratios by their
 * textbook parts: current ratio CA ÷ CL (CL with the term loans due within 12 months); TOL/TNW (CL + term loans − due +
 * promoters' loans) ÷ (capital + reserves − intangibles); interest cover (sales − materials − other direct − employees −
 * SGA − depreciation; PBIT, D-POL-57, CONV2; again as PBT + interest − other income) ÷ all interest; DSCR (profit after tax − drawings + depreciation + term-loan interest) ÷ (term-loan interest + the
 * principal repaid; DRAW3, D-POL-56); FACR net block ÷ term loans.
 *
 * Case P: a proprietor with audited books for 2025-26 and sales of 2 crore; it expects 2.16 crore this year (8%) and
 * gives 10% a year after. By hand, 2026-27: sales 2,16,00,000; materials 1,40,40,000; other direct 21,60,000; employees
 * 15,12,000; SGA 10,80,000; other income 54,000; depreciation 15% of 34,00,000 = 5,10,000; term-loan interest 10% of
 * (24,00,000 + 20,00,000) ÷ 2 = 2,20,000; cash-credit interest 10% of 35,00,000 = 3,50,000: PBT 17,82,000. A
 * proprietor's tax on it: 4 L × 5% + 4 L × 10% + 4 L × 15% + 1,82,000 × 20% = 1,56,400, no rebate above 12 L, with cess
 * 1,62,656 (last year's effective 25% would have taken 4,45,500). Profit 16,19,344; drawings 70% 11,33,541 (rounded);
 * reserves 10,00,000 + 4,85,803 = 14,85,803. Liabilities 15,00,000 + 14,85,803 + 5,00,000 + 20,00,000 + 35,00,000 +
 * 23,76,000 + 4,32,000 = 1,17,93,803; other assets 28,90,000 + 1,00,000 + 36,72,000 + 38,88,000 + 8,64,000 =
 * 1,14,14,000; cash 3,79,803.
 * 2027-28: the limit, 25% of 2,37,60,000 = 59,40,000 less the NWC, settles at 32,29,086, borrowed at the year's end;
 * interest 10% of (35,00,000 + 32,29,086) ÷ 2 = 3,36,454.3, so 3,36,454; the NWC 27,10,914 and 59,40,000 − 27,10,914 =
 * 32,29,086 again.
 */

/* The script's figures for case P, year by year (est 2026-27, then 2027-28 to 2029-30). */
const P_FIG: Record<AheadId, Partial<Record<HeadId, number>> & { pbt: number; np: number }> = {
  est: { sales: 21600000, depreciation: 510000, netBlock: 2890000, tlInterest: 220000, wcInterest: 350000, tax: 162656, drawings: 1133541, reserves: 1485803, termLoans: 2000000, tlDue12: 400000, bankWc: 3500000, cash: 379803, pbt: 1782000, np: 1619344 },
  p1: { sales: 23760000, depreciation: 433500, netBlock: 2456500, tlInterest: 180000, wcInterest: 336454, tax: 259544, drawings: 1357091, reserves: 2067414, termLoans: 1600000, tlDue12: 400000, bankWc: 3229086, cash: 162400, pbt: 2198246, np: 1938702 },
  p2: { sales: 26136000, depreciation: 368475, netBlock: 2088025, tlInterest: 140000, wcInterest: 320449, tax: 385038, drawings: 1574341, reserves: 2742131, termLoans: 1200000, tlDue12: 400000, bankWc: 3179894, cash: 138640, pbt: 2634096, np: 2249058 },
  p3: { sales: 28749600, depreciation: 313204, netBlock: 1774821, tlInterest: 100000, wcInterest: 316667, tax: 523989, drawings: 1788823, reserves: 3508770, termLoans: 800000, tlDue12: 400000, bankWc: 3153451, cash: 112504, pbt: 3079451, np: 2555462 },
};
const P_RATIO: Record<AheadId, { cr: number; tolTnw: number; de: number; ic: number; dscr: number; facr: number; limit: number; nwc: number }> = {
  est: { cr: 1.312433, tolTnw: 2.94996, de: 0.703328, ic: 4.031579, dscr: 1.960973, facr: 1.445, limit: 3304197, nwc: 2095803 },
  p1: { cr: 1.403537, tolTnw: 2.359661, de: 0.476536, ic: 5.141406, dscr: 2.060536, facr: 1.535313, limit: 3229086, nwc: 2710914 },
  p2: { cr: 1.480698, tolTnw: 1.951277, de: 0.30645, ic: 6.578807, dscr: 2.191096, facr: 1.740021, limit: 3179894, nwc: 3354106 },
  p3: { cr: 1.553286, tolTnw: 1.635311, de: 0.179685, ic: 8.218179, dscr: 2.359686, facr: 2.218526, limit: 3153451, nwc: 4033949 },
};

/*
 * Case P repaid by a monthly instalment of 40,000 (More options): 24,00,000 at 10% (0.8333% a month) takes 84 months.
 * By closed form, 2026-27's closing is 24,00,000 × 1.008333^12 − 40,000 × (1.008333^12 − 1) ÷ 0.008333 = 26,51,311.6 −
 * 5,02,622.7 = 21,48,689; repaid 2,51,311; interest 12 × 40,000 − 2,51,311 = 2,28,689. The part due within 12 months
 * at each year's end is what the next year repays.
 */
const P_EMI: Record<AheadId, Partial<Record<HeadId, number>>> = {
  est: { tlInterest: 228689, wcInterest: 350000, tax: 160849, drawings: 1128723, reserves: 1483739, termLoans: 2148689, tlDue12: 277627, bankWc: 3500000, cash: 526428 },
  p1: { tlInterest: 202373, wcInterest: 318387, tax: 258424, drawings: 1354861, reserves: 2064394, termLoans: 1871062, tlDue12: 306698, bankWc: 2867742, cash: 69098 },
  p2: { tlInterest: 173302, wcInterest: 281194, tax: 386895, drawings: 1577208, reserves: 2740340, termLoans: 1564364, tlDue12: 338814, bankWc: 2756135, cash: 77454 },
  p3: { tlInterest: 141187, wcInterest: 272980, tax: 524769, drawings: 1790027, reserves: 3507495, termLoans: 1225550, tlDue12: 374291, bankWc: 2703467, cash: 86795 },
};

/*
 * Case Q: a firm whose books are not audited, so two years (2024-25 and 2025-26), the same business on thin capital
 * (5,00,000 and reserves of 3,00,000) and a heavier bank borrowing (58,00,000), growing 10% with no sales expected. The
 * two years join: 5,23,250 + the profit 9,22,500 − drawings 6,45,750 = 8,00,000; term loans 28,00,000 − 4,00,000 due =
 * 24,00,000. Rates on the two years' average owed: term loans 2,40,000 ÷ 26,00,000, cash credit 5,80,000 ÷ 56,00,000.
 * By the same script, 2026-27: tax 30% of 16,01,209 with cess = 4,99,577; CA 89,93,490 against CL 90,60,000, a current
 * ratio of 0.993432, below a renewal's 1.00; outside liabilities 1,08,60,000 against 11,30,490 of net worth, TOL/TNW
 * 9.606454, above 6. From 2027-28 the NWC is below the 5% margin, so the bank lends 20% of sales: 48,40,000 against last
 * year's 58,00,000, leaving 6,53,683 to find in 2027-28 and 3,13,769 in 2028-29, shown as cash below nil, never borrowed.
 * The fix by capital, worked twice (bisection over the whole projection, and closed form): capital brought in this year
 * raises cash and net worth alike and leaves the bank borrowing at its limit; TOL/TNW binds in 2026-27, so 1,08,60,000
 * ÷ 6 − 11,30,490 = 6,79,510, which also fills both years' funds (6,53,683 and less); at 6,79,509 TOL/TNW is 6.0000033.
 */
const Q_FIG: Record<AheadId, Partial<Record<HeadId, number>>> = {
  est: { sales: 22000000, tlInterest: 203077, wcInterest: 600714, tax: 499577, drawings: 771142, reserves: 630490, termLoans: 2000000, tlDue12: 400000, bankWc: 5800000, cash: 420490 },
  p1: { sales: 24200000, tlInterest: 166154, wcInterest: 551000, tax: 641424, drawings: 990095, reserves: 1054817, termLoans: 1600000, tlDue12: 400000, bankWc: 4840000, cash: -653683 },
  p2: { sales: 26620000, tlInterest: 129231, wcInterest: 526350, tax: 780965, drawings: 1205490, reserves: 1571456, termLoans: 1200000, tlDue12: 400000, bankWc: 5324000, cash: -313769 },
  p3: { sales: 29282000, tlInterest: 92308, wcInterest: 578985, tax: 903355, drawings: 1394409, reserves: 2169060, termLoans: 800000, tlDue12: 400000, bankWc: 5856400, cash: 37319 },
};

const ok = (x: ProjInput): Projection => {
  const p = project(x);
  if ('needs' in p || 'blocked' in p) throw new Error(JSON.stringify(p));
  return p;
};
const yearOf = (p: Projection, id: string) => p.years.find((y) => y.id === id)!;
const ahead = (p: Projection) => p.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection');
const expectFigs = (p: Projection, want: Record<AheadId, Partial<Record<HeadId, number>>>) => {
  for (const id of AHEAD_IDS) for (const [h, v] of Object.entries(want[id])) expect(yearOf(p, id).f[h as HeadId], `${id} ${h}`).toBe(v);
};
const balances = (p: Projection) => {
  for (const y of p.years) expect(y.liabilities, y.fy).toBeCloseTo(y.assets, 6);
  // The funds flow, the CMA's second route: the long-term surplus less the rise in the gap (cash in it) is what the bank
  // borrowing fell by, each year ahead.
  const ys = ahead(p), flow = p.flow.slice(-4);
  expect(flow.map((f) => f.fy)).toEqual(ys.map((y) => y.fy));
  for (const [i, f] of flow.entries()) {
    expect(f.net + f.bankUp, f.fy).toBeCloseTo(0, 6);
    expect(f.bankUp, f.fy).toBe(ys[i].f.bankWc - (i ? ys[i - 1].f.bankWc : p.years[p.years.length - 5].f.bankWc));
  }
};

describe('projections: case P, a proprietor with audited books, all levels met', () => {
  const p = ok(CASE_P);

  it('names the years: one audited, the estimate and three projected', () => {
    expect(p.years.map((y) => `${y.fy} ${y.kind}`)).toEqual(['2025-26 audited', '2026-27 estimate', '2027-28 projection', '2028-29 projection', '2029-30 projection']);
    expect(p.estGrowthPct).toBeCloseTo(8, 9);
    expect(p.growthPct).toBe(10);
    expect(p.borrower).toBe('proprietor');
    expect(p.drawings).toEqual({ pct: 70 });
    expect(p.loans).toEqual({ by: 'books', due: 400000 });
    expect(p.rates).toEqual({ tl: 10, tlFrom: 'books', wc: 10, wcFrom: 'books' });
  });

  it('fills every year as the hand-worked script does, to the rupee', () => {
    for (const id of AHEAD_IDS) {
      const y = yearOf(p, id), { pbt, np, ...f } = P_FIG[id];
      for (const [h, v] of Object.entries(f)) expect(y.f[h as HeadId], `${id} ${h}`).toBe(v);
      expect(y.pbt, `${id} pbt`).toBe(pbt);
      expect(y.netProfit, `${id} np`).toBe(np);
      expect(p.repaid[id]).toBe(400000);
      expect(p.gap[id]).toBe(0);
    }
  });

  it('balances every year, and the funds flow carries the cash from year to year', () => balances(p));

  it('reads every ratio as the script does', () => {
    for (const id of AHEAD_IDS) {
      const y = yearOf(p, id), w = P_RATIO[id];
      expect(y.currentRatio, `${id} cr`).toBeCloseTo(w.cr, 5);
      expect(y.tolTnw, `${id} tol`).toBeCloseTo(w.tolTnw, 5);
      expect(y.debtEquity, `${id} de`).toBeCloseTo(w.de, 5);
      expect(y.interestCover, `${id} ic`).toBeCloseTo(w.ic, 5);
      expect(y.dscr, `${id} dscr`).toBeCloseTo(w.dscr, 5);
      expect(y.facr, `${id} facr`).toBeCloseTo(w.facr, 5);
      expect(y.nwc, `${id} nwc`).toBe(w.nwc);
      expect(p.turnover.find((t) => t.fy === y.fy)!.limit, `${id} limit`).toBeCloseTo(w.limit, 6);
    }
  });

  it('answers with 2027-28’s limit, the bank borrowing held at it, and no flag: audited books show no past growth', () => {
    expect(p.limitFy).toBe('2027-28');
    expect(p.limit).toBe(3229086);
    expect(p.bankAt).toEqual({ est: 3500000, p1: 3229086, p2: 3179894, p3: 3153451 });
    expect(p.flags).toEqual([]);
  });

  it('meets every level at a renewal’s, so nothing is offered to fix', () => {
    const d = projDiagnose(p, CASE_P);
    expect(d.misses.filter((m) => m !== 'securityCover')).toEqual([]);
    expect(projFixes(CASE_P)).toBeUndefined();
  });

  it('taxes by who runs the business: a firm 31.2% of 17,82,000 = 5,55,984, a company 25.168% = 4,48,494', () => {
    const f = ok({ ...CASE_P, borrower: 'firm' });
    expect(f.borrower).toBe('firm');
    expect(yearOf(f, 'est').f.tax).toBe(555984);
    // Profit 12,26,016; drawings 70% 8,58,211 (rounded); reserves 10,00,000 + 3,67,805.
    expect(yearOf(f, 'est').f.drawings).toBe(858211);
    expect(yearOf(f, 'est').f.reserves).toBe(1367805);
    expect(yearOf(ok({ ...CASE_P, borrower: 'company' }), 'est').f.tax).toBe(448494);
  });

  /*
   * Security cover by hand: the block, stock and debtors against the term loans and the bank borrowing. 2026-27:
   * 28,90,000 + 36,72,000 + 38,88,000 = 1,04,50,000 against 20,00,000 + 35,00,000 = 55,00,000, cover 1.9, so no
   * collateral is needed. With term loans of 90,00,000 in the books instead (cash 68,00,000 to balance): 1,04,50,000
   * against 86,00,000 + 35,00,000 = 1,21,00,000; a cover of 1.2 needs 1,45,20,000, short 40,70,000 of realisable value,
   * 90% of a market value of 45,22,222.22, so 45,22,223 to the rupee. From 2027-28 that cash leaves the NWC above 25% of
   * sales, so the bank lends nothing and 82,00,000 is covered by 1,07,72,500.
   */
  it('works the collateral a security cover needs, checked a rupee either side', () => {
    expect(yearOf(p, 'est').securityCover).toBeCloseTo(1.9, 9);
    expect(projCollateralNeeded(CASE_P)).toBe(0);
    const heavy = { ...CASE_P, past: { last: { ...P_LAST, termLoans: 9000000, cash: 6800000 } } };
    expect(yearOf(ok(heavy), 'p1').f.bankWc).toBe(0);
    expect(projCollateralNeeded(heavy)).toBe(4522223);
    const cover = (m: number) => Math.min(...ahead(ok({ ...heavy, collateral: m })).filter((y) => y.securityCover !== undefined).map((y) => y.securityCover!));
    expect(cover(4522223)).toBeGreaterThanOrEqual(1.2);
    expect(cover(4522222)).toBeLessThan(1.2);
  });
});

describe('projections: the inputs that failed before PROJ1b', () => {
  it('taxes by the slabs when last year’s books show no tax, never at last year’s nil rate', () => {
    const p = ok({ ...CASE_P, past: { last: { ...P_LAST, tax: 0 } } });
    // Drawings now 7,66,500 ÷ 14,60,000 = 52.5% of profit; tax by the same slabs as case P.
    expect(p.drawings).toEqual({ pct: 52.5 });
    expectFigs(p, {
      est: { tax: 162656, drawings: 850156, reserves: 1769188, bankWc: 3500000, cash: 663188 },
      p1: { wcInterest: 304765, tax: 267783, drawings: 1030130, reserves: 2701210, bankWc: 2595290, cash: 162400 },
      p2: { wcInterest: 236010, tax: 411383, drawings: 1211255, reserves: 3797107, bankWc: 2124918, cash: 138640 },
      p3: { wcInterest: 186686, tax: 564543, drawings: 1388567, reserves: 5053429, bankWc: 1608792, cash: 112504 },
    });
    balances(p);
  });

  it('asks how the term loans are repaid when the books show nothing due, and keeps the result back', () => {
    const x = { ...CASE_P, past: { last: { ...P_LAST, tlDue12: 0 } } };
    expect(projNeeds(x)).toEqual(['How the term loans are repaid: last year’s books show nothing due within 12 months against ₹24,00,000 owed; give the part due, or the monthly instalment under More options']);
    expect('needs' in project(x)).toBe(true);
    // The instalment answers it: the loans then follow their schedule.
    expect(ok({ ...x, tlEmi: 40000 }).loans).toEqual({ by: 'schedule', emi: 40000, months: 84 });
  });

  it('holds the bank borrowing at the limit when last year’s is above it, and shows what is left to find (case Q)', () => {
    const p = ok(CASE_Q);
    expect(p.bankAt).toEqual({ est: 5800000, p1: 4840000, p2: 5324000, p3: 5856400 });
    expect(p.gap).toEqual({ est: 0, p1: 653683, p2: 313769, p3: 0 });
    expect(p.flags.find((f) => f.id === 'gap-p1')!.text).toBe('2027-28: the business needs ₹6,53,683 more than the bank lends: a funding gap, shown as cash below nil');
    expect(projFixes(CASE_Q)!.missed).toContain('funds');
    // Asking for more bank borrowing than the limit lends nothing more.
    expect(yearOf(ok({ ...CASE_Q, bankWc: 9000000 }), 'p1').f.bankWc).toBe(4840000);
  });

  /*
   * Growing 40% a year: the limit rises with sales, borrowed during each year, so its interest is on the year's average:
   * 2027-28 10% of (35,00,000 + 46,83,736) ÷ 2 = 4,09,186.8, so 4,09,187. By 2028-29 stock and debtors outrun 25% of
   * sales and the margin: 23,360 to find, and 1,92,704 in 2029-30.
   */
  it('pays interest on borrowing raised during a year, and shows the funds fast growth leaves to find', () => {
    const p = ok({ ...CASE_P, growthPct: 40 });
    expectFigs(p, {
      est: { wcInterest: 350000, tax: 162656, bankWc: 3500000, cash: 379803 },
      p1: { wcInterest: 409187, tax: 494243, drawings: 1742909, reserves: 2232764, bankWc: 4683736, cash: 97600 },
      p2: { wcInterest: 567815, tax: 977568, drawings: 2488963, reserves: 3299463, bankWc: 6672562, cash: -23360 },
      p3: { wcInterest: 810756, tax: 1794719, drawings: 3384254, reserves: 4749858, bankWc: 9542563, cash: -192704 },
    });
    expect(p.gap).toEqual({ est: 0, p1: 0, p2: 23360, p3: 192704 });
    expect(p.flags.map((f) => f.id)).toEqual(['gap-p2', 'gap-p3']);
    balances(p);
    // Every change offered fills the funds; a step less does not.
    const fx = projFixes({ ...CASE_P, growthPct: 40 })!;
    expect(fx.missed).toEqual(['funds']);
    expect(fx.fixes.map((f) => f.id)).toEqual(['capitalIn', 'debtorDays', 'stockDays', 'creditorDays']);
    for (const f of fx.fixes) {
      expect(Object.values(f.projection.gap).every((g) => g === 0), f.id).toBe(true);
      const back = f.id === 'capitalIn' ? f.needed - 1 : f.id === 'creditorDays' ? f.needed - 1 : f.needed + 1;
      expect(Object.values(ok({ ...CASE_P, growthPct: 40, [f.id]: back }).gap).some((g) => g > 0), `${f.id} a step less`).toBe(true);
    }
  });
});

describe('projections: the term loans by their schedule (More options)', () => {
  const x = { ...CASE_P, tlEmi: 40000 }, p = ok(x);

  it('repays each year by the instalment, interest month by month, as the script’s own table does', () => {
    expect(p.loans).toEqual({ by: 'schedule', emi: 40000, months: 84 });
    expectFigs(p, P_EMI);
    expect(p.repaid).toEqual({ est: 251311, p1: 277627, p2: 306698, p3: 338814 });
    // What each year's end shows due is what the next year repays.
    expect(yearOf(p, 'est').f.tlDue12).toBe(p.repaid.p1);
    expect(yearOf(p, 'p1').f.tlDue12).toBe(p.repaid.p2);
    expect(yearOf(p, 'p2').f.tlDue12).toBe(p.repaid.p3);
    balances(p);
  });

  it('counts the principal repaid in the debt service, and says where it differs from the books’ due', () => {
    // 2026-27: PBT 17,82,000 + 2,20,000 − 2,28,689 = 17,73,311, tax 1,60,849, profit 16,12,462, drawings 11,28,723:
    // (16,12,462 − 11,28,723 + 5,10,000 + 2,28,689) ÷ (2,28,689 + 2,51,311) = 12,22,428 ÷ 4,80,000 = 2.546725.
    expect(yearOf(p, 'est').dscr).toBeCloseTo(2.546725, 5);
    expect(p.flags.map((f) => f.id)).toEqual(['tl-due']);
    expect(p.flags[0].text).toBe('2026-27: the instalment repays ₹2,51,311 of the term loans ≠ ₹4,00,000 due within 12 months in last year’s books');
  });

  it('asks for an instalment above the interest, and never repays past what is owed', () => {
    expect(projNeeds({ ...CASE_P, tlEmi: 20000 })).toEqual(['A monthly instalment above the term loans’ interest of ₹20,000 a month, or the instalment left empty']);
    // 24,00,000 at 10% by 8,00,000 a month: cleared in the third month, nothing owed or due after.
    const fast = ok({ ...CASE_P, tlEmi: 800000 });
    expect(fast.repaid.est).toBe(2400000);
    for (const id of AHEAD_IDS) expect(yearOf(fast, id).f.termLoans).toBe(0);
    expect(fast.repaid.p1).toBe(0);
  });
});

describe('projections: case Q, a firm with two unaudited years, levels missed', () => {
  const p = ok(CASE_Q);

  it('is the page’s example that falls short (WS2), typed as here', () => {
    const x = inputOf(shortState());
    expect(x).toEqual({ ...CASE_Q, past: { before: Q_BEFORE, last: Q_LAST } });
    expect(project(x)).toEqual(p);
  });

  it('shows both past years and works every year as the script does', () => {
    expect(p.years.map((y) => `${y.fy} ${y.kind}`)).toEqual(['2024-25 unaudited', '2025-26 unaudited', '2026-27 estimate', '2027-28 projection', '2028-29 projection', '2029-30 projection']);
    expectFigs(p, Q_FIG);
    expect(yearOf(p, 'est').currentRatio).toBeCloseTo(0.993432, 5);
    expect(yearOf(p, 'est').tolTnw).toBeCloseTo(9.606454, 5);
    expect(yearOf(p, 'p1').tolTnw).toBeCloseTo(6.293988, 5);
    balances(p);
  });

  it('works the limit on the 5% margin and flags what a lender would ask', () => {
    expect(p.turnover.map((t) => t.limit)).toEqual([4400000, 4840000, 5324000, 5856400]);
    expect(p.limit).toBe(4840000);
    // Sales grew 8.11% last year (1,85,00,000 to 2,00,00,000); 10% ahead is faster, each year. The two years join.
    // Past three years, a run is one flag (REP1, say it once): the four growths, the four margins short.
    expect(p.flags.map((f) => f.id)).toEqual(['growth', 'margin', 'gap-p1', 'gap-p2']);
    expect(p.flags[0].text).toBe('2026-27 to 2029-30: sales grow 10.00% a year, more than 8.11%, last year’s');
    expect(p.flags[1].text).toBe('The net working capital is below the borrower’s 5% margin in 4 years, so the limit is worked on the 5% margin; short by ₹11,59,510 in 2026-27, ₹8,11,683 in 2027-28, ₹4,47,569 in 2028-29 and ₹69,861 in 2029-30');
  });

  it('says where two unaudited years do not join up', () => {
    const q = ok({ ...CASE_Q, past: { before: Q_BEFORE, last: { ...Q_LAST, capital: 700000, termLoans: 2600000, cash: 900000 } } });
    expect(q.flags.find((f) => f.id === 'join-worth')!.text).toBe('2025-26: capital and reserves ₹10,00,000 ≠ the year before’s ₹5,23,250 + profit − drawings = ₹8,00,000: capital brought in or taken out, or an entry error');
    expect(q.flags.find((f) => f.id === 'join-loans')!.text).toBe('2025-26: term loans ₹26,00,000 ≠ the year before’s ₹28,00,000 − ₹4,00,000 then due = ₹24,00,000: a new loan, a prepayment, or an entry error');
  });

  it('names the levels missed and never bends to them', () => {
    const d = projDiagnose(p, CASE_Q);
    expect(d.misses).toEqual(expect.arrayContaining(['currentRatio', 'tolTnw']));
    expect(yearOf(p, 'est').f.capital).toBe(500000);
  });

  it('offers capital of 6,79,510, worked twice, and every offered change meets every level', () => {
    const fx = projFixes(CASE_Q)!;
    expect(fx.missed).toEqual(['currentRatio', 'tolTnw', 'funds']);
    expect(fx.fixes.map((f) => [f.id, f.needed])).toEqual([['capitalIn', 679510]]);
    const less = ok({ ...CASE_Q, capitalIn: 679509 });
    expect(Math.max(...ahead(less).map((y) => y.tolTnw!))).toBeCloseTo(6.0000033, 6);
    for (const f of fx.fixes) {
      const t = ok({ ...CASE_Q, [f.id]: f.needed });
      expect(projDiagnose(t, CASE_Q).misses.filter((m) => m !== 'securityCover'), f.id).toEqual([]);
      expect(Object.values(t.gap).every((g) => g === 0)).toBe(true);
    }
    // Fewer days, more creditor days, lower drawings this half-year or less bank borrowing leave 2026-27's TOL/TNW above 6.
    expect(fx.cannot).toEqual(['drawingsPct', 'bankWc', 'debtorDays', 'stockDays', 'creditorDays']);
  });
});

/*
 * TAX1 (D-POL-28) in the projections, fictional case P-down (model-worked 28-11-2026, not Rahul's): case P's audited books,
 * run as a firm (30% and 4% cess, 31.2%), this year's sales expected ₹75 L, then 50% a year. Worked again in Python apart
 * from the engine: the same filling rules, the bank borrowing at its limit by bisection, and a ledger of its own by the law's
 * order (a profit takes the business loss first, oldest first, then the depreciation not absorbed; a loss is depreciation
 * not absorbed up to the year's depreciation, a business loss beyond it).
 *   2026-27: sales 75 L, the heads at 37.5% of last year's; depreciation 34 L × 15% = 5.1 L, term-loan interest 2.2 L,
 *   cash credit 35 L at 10%, 3.5 L. Profit before tax −₹86,250: no tax, and the loss, below the year's ₹5,10,000 of
 *   depreciation, is all depreciation not absorbed, carried forward.
 *   2027-28: profit before tax ₹6,46,437 (the bank at its limit, ₹11,13,752, interest ₹2,30,688 on the average). The
 *   ₹86,250 is set off first: taxed ₹5,60,187, tax 31.2% = ₹1,74,778 (on the whole profit, before TAX1, ₹2,01,561).
 *   2028-29 and 2029-30: nothing left to set off; tax 31.2% of ₹15,60,301 = ₹4,86,814 and of ₹26,35,140 = ₹8,22,164.
 */
describe('projections: a loss carried forward and set off before tax (TAX1)', () => {
  const x: ProjInput = { ...CASE_P, estSales: 7500000, growthPct: 50, borrower: 'firm' };
  it('sets this year’s loss off against next year’s profit before it is taxed', () => {
    const p = ok(x);
    expectFigs(p, {
      est: { wcInterest: 350000, tax: 0, drawings: 0, reserves: 913750, bankWc: 3500000, cash: 3473750 },
      p1: { wcInterest: 230688, tax: 174778, drawings: 330161, reserves: 1055248, bankWc: 1113752, cash: 287500 },
      p2: { wcInterest: 167162, tax: 486814, drawings: 751441, reserves: 1377294, bankWc: 2229481, cash: 231250 },
      p3: { wcInterest: 305562, tax: 822164, drawings: 1269083, reserves: 1921187, bankWc: 3881759, cash: 146875 },
    });
    const [e, p1] = p.losses ?? [];
    expect([e.lossDepreciation, e.lossBusiness, e.carried]).toEqual([86250, 0, 86250]);
    expect([p1.brought, p1.setOffDepreciation, p1.taxable, p1.carried]).toEqual([86250, 86250, 560187, 0]);
    expect(p.flags.map((f) => f.text)).toContain('2027-28: ₹86,250 of loss carried forward is set off against the profit before it is taxed');
    balances(p);
  });
  it('carries last year’s loss in from the books: tax 0 and 43,368, where 60,840 and 88,608 took none (review of PR #295)', () => {
    // By hand (hand5.py, apart from the engine): a firm, last year's materials 1,48,00,000 give a loss of 3,40,000, all
    // inside its 6,00,000 of depreciation, so unabsorbed depreciation, set off against any income. This year (3 Cr) makes
    // 1,95,000: all set off, tax 0, 1,45,000 carried. Next year 2,84,000 − 1,45,000 = 1,39,000 × 31.2% = 43,368. Then
    // 3,41,275 × 31.2% = 1,06,478 and 5,21,521 × 31.2% = 1,62,715. Taxing each year on its own gave 60,840 and 88,608.
    const p = ok({ ...CASE_P, past: { last: { ...P_LAST, materials: 14800000 } }, estSales: 30000000, borrower: 'firm' });
    expectFigs(p, {
      est: { wcInterest: 350000, tax: 0, bankWc: 3500000, cash: -2861500 },
      p1: { wcInterest: 505000, tax: 43368, bankWc: 6600000, cash: -1033868 },
      p2: { wcInterest: 693000, tax: 106478, bankWc: 7260000, cash: -1795096 },
      p3: { wcInterest: 762300, tax: 162715, bankWc: 7986000, cash: -2507386 },
    });
    expect(ahead(p).map((y) => y.pbt)).toEqual([195000, 284000, 341275, 521521]);
    const [e, p1] = p.losses ?? [];
    expect([e.broughtDepreciation, e.setOffDepreciation, e.taxable, e.carried]).toEqual([340000, 195000, 0, 145000]);
    expect([p1.brought, p1.setOff, p1.taxable, p1.carried]).toEqual([145000, 145000, 139000, 0]);
    expect(p.flags.map((f) => f.text)).toContain('2026-27: ₹1,95,000 of loss carried forward is set off against the profit before it is taxed');
    expect(p.gap).toEqual({ est: 2861500, p1: 1033868, p2: 1795096, p3: 2507386 });
    balances(p);
  });

  it('sets a business loss off against the business’s profit only, never its other income', () => {
    // By hand (hand5.py): a firm, last year's other income 4,00,000, depreciation 1,00,000 and materials 1,54,50,000 give a
    // loss of 1,40,000: 1,00,000 unabsorbed depreciation (up to the year's depreciation), 40,000 a business loss. This year
    // makes 1,57,857 with 6,00,000 of other income in it, so the business itself lost: the 40,000 finds no business profit;
    // the 1,00,000 is set off against any income, taxable 57,857 × 31.2% = 18,051 (against all income it would be 17,857
    // and 5,571). Next year 1,28,133 with 6,60,000 of other income: none set off, 39,977; then 22,957 and 45,778. The 40,000
    // is still to set off after the last year.
    const p = ok({ ...CASE_P, past: { last: { ...P_LAST, otherIncome: 400000, materials: 15450000, depreciation: 100000 } }, estSales: 30000000, borrower: 'firm' });
    expect(ahead(p).map((y) => y.pbt)).toEqual([157857, 128133, 73579, 146723]);
    expect(ahead(p).map((y) => y.f.tax)).toEqual([18051, 39977, 22957, 45778]);
    const [e, p1] = p.losses ?? [];
    expect([e.broughtBusiness, e.broughtDepreciation, e.setOffBusiness, e.setOffDepreciation, e.taxable, e.carriedBusiness]).toEqual([40000, 100000, 0, 100000, 57857, 40000]);
    expect([p1.setOff, p1.taxable]).toEqual([0, 128133]);
    expect(p.flags.map((f) => f.text)).toContain('2029-30: ₹40,000 of loss is still to set off against later profit');
    balances(p);
  });

  it('keeps other income from a business loss in the set-off and in its second computation', () => {
    // By hand: a loss of 10,00,000 with 2,00,000 of depreciation is 2,00,000 unabsorbed depreciation and 8,00,000 of
    // business loss. Next year's 9,00,000 holds 6,00,000 of other income: the business loss takes the 3,00,000 of business
    // profit, the depreciation 2,00,000 of what is left; 4,00,000 is taxed and 5,00,000 of business loss carried.
    const years = [{ fy: '2025-26', pbt: -1000000, depreciation: 200000 }, { fy: '2026-27', pbt: 900000, depreciation: 200000, other: 600000 }];
    const y = setOffLosses(years)[1], again = lossesCheck(years)[1];
    expect([y.setOffBusiness, y.setOffDepreciation, y.taxable, y.carriedBusiness, y.carriedDepreciation]).toEqual([300000, 200000, 400000, 500000, 0]);
    expect([again.taxable, again.carried]).toEqual([400000, 500000]);
  });

  it('shows no losses when no year makes one', () => {
    expect(ok(CASE_P).losses).toBeUndefined();
    expect(ok(CASE_P).flags.some((f) => f.id.startsWith('loss'))).toBe(false);
  });
});

describe('projections: the smaller points of PROJ1b', () => {
  it('cuts the drawings only for the half-year still ahead this year, and the whole year after', () => {
    // 2026-27 at half 70% and half 50%, 60% of 16,19,344 = 9,71,606; 2027-28 at 50% of 19,59,424 = 9,79,712.
    const p = ok({ ...CASE_P, drawingsPct: 50 });
    expectFigs(p, {
      est: { drawings: 971606, reserves: 1647738, cash: 541738 },
      p1: { tax: 266824, drawings: 979712, reserves: 2627449, bankWc: 2669051, cash: 162400 },
      p2: { drawings: 1152004, reserves: 3779452, bankWc: 2142573 },
      p3: { drawings: 1322984, reserves: 5102436, bankWc: 1559785 },
    });
  });

  it('takes the intangible assets off the tangible net worth, held at last year’s', () => {
    const p = ok(CASE_P), t = ok({ ...CASE_P, intangibles: { last: 300000 } });
    // 2026-27: 15,00,000 + 14,85,803 − 3,00,000 = 26,85,803; TOL 88,08,000 ÷ 26,85,803 = 3.279466.
    expect(yearOf(t, 'est').books.tangibleWorth).toBe(2685803);
    expect(yearOf(t, 'est').tolTnw).toBeCloseTo(3.279466, 5);
    for (const id of ['last', ...AHEAD_IDS]) expect(yearOf(t, id).books.tangibleWorth, id).toBe(yearOf(p, id).books.tangibleWorth - 300000);
    // The figures themselves do not move.
    for (const id of AHEAD_IDS) expect(yearOf(t, id).f).toEqual(yearOf(p, id).f);
  });

  it('borrows this year up to the limit you have now when it is given (case P at 3 Cr, 50 L now)', () => {
    // By hand (hand5.py): without the limit, this year keeps last year's 35,00,000 and leaves 15,61,432 to find. With 50 L
    // now, this year borrows 50,00,000: interest 10% on the average (35 L + 50 L) ÷ 2 = 4,25,000, profit 28,20,000, tax by
    // the slabs 4,43,040, and 76,912 left to find; next year at its own limit, 50,90,650.
    const x: ProjInput = { ...CASE_P, estSales: 30000000 };
    expect(ok(x).gap.est).toBe(1561432);
    const p = ok({ ...x, existingLimit: 5000000 });
    expectFigs(p, {
      est: { bankWc: 5000000, wcInterest: 425000, tax: 443040, cash: -76912 },
      p1: { bankWc: 5090650, wcInterest: 504533, tax: 578594, cash: 70000 },
      p2: { bankWc: 5032826, wcInterest: 506174, tax: 747272, cash: 37000 },
      p3: { bankWc: 4992826, wcInterest: 501283, tax: 928586, cash: 700 },
    });
    expect([p.bankAt.est, p.gap.est]).toEqual([5000000, 76912]);
    balances(p);
  });

  it('reads nil interest on the term loans as an interest-free loan, flagged, never asked (FIND3, Fdb34)', () => {
    // By hand: last year's profit before tax without the 2,40,000 is 17,00,000, after its 3,65,000 tax 13,35,000, so the
    // drawings' share 7,66,500 ÷ 13,35,000. 2026-27: case P's 17,82,000 + the 2,20,000 no longer charged = 20,02,000;
    // a proprietor's tax 20,000 + 40,000 + 60,000 + 80,000 + 2,000 × 25% = 2,00,500, with cess 2,08,520; profit
    // 17,93,480; drawings 17,93,480 × 7,66,500 ÷ 13,35,000 = 10,29,739.6, so 10,29,740; reserves 17,63,740; cash
    // 1,20,71,740 − 1,14,14,000 = 6,57,740.
    const tl = { ...CASE_P, past: { last: { ...P_LAST, tlInterest: 0 } } };
    expect(projNeeds(tl)).toEqual([]);
    const p = ok(tl);
    expect(p.rates).toEqual({ tl: 0, tlFrom: 'books', wc: 10, wcFrom: 'books' });
    expect(p.provisional).toBeUndefined();
    for (const id of AHEAD_IDS) expect(yearOf(p, id).f.tlInterest, id).toBe(0);
    expectFigs(p, { est: { tax: 208520, drawings: 1029740, reserves: 1763740, cash: 657740 }, p1: {}, p2: {}, p3: {} });
    expect(p.flags.find((g) => g.id === 'tl-free')?.text).toBe('Your books show no interest on the term loans of ₹24,00,000: the years ahead charge none, as on an interest-free loan; give the rate under More options if one is charged');
    // The same figures as 0% typed, which carries no flag; a rate given is used.
    const given = ok({ ...tl, tlRatePct: 0 });
    expect(given.years.map((y) => y.f)).toEqual(p.years.map((y) => y.f));
    expect(given.flags.some((g) => g.id === 'tl-free')).toBe(false);
    expect(ok({ ...tl, tlRatePct: 10 }).rates.tl).toBe(10);
  });

  it('works the years at nil cash-credit interest, provisional, when the books show nil interest on the borrowing (FIND3, F2a97)', () => {
    // By hand: last year's drawings' share 7,66,500 ÷ (18,10,000 − 3,65,000 = 14,45,000). 2026-27: case P's 17,82,000 +
    // the 3,50,000 left out = 21,32,000; tax 2,00,500 + 1,32,000 × 25% = 2,33,000, with cess 2,42,320; profit 18,89,680;
    // drawings 10,02,380.4, so 10,02,380; reserves 18,87,300; cash 1,21,95,300 − 1,14,14,000 = 7,81,300.
    const wc = { ...CASE_P, past: { last: { ...P_LAST, wcInterest: 0 } } };
    expect(projNeeds(wc)).toEqual([]);
    const p = ok(wc);
    expect(p.rates).toEqual({ tl: 10, tlFrom: 'books', wc: 0, wcFrom: 'missing' });
    expect(p.provisional).toEqual(['The cash-credit rate under More options: every year ahead borrows from the bank, and the books show nil interest on the bank borrowing to read a rate from; its interest is left out until then']);
    for (const id of AHEAD_IDS) expect(yearOf(p, id).f.wcInterest, id).toBe(0);
    expectFigs(p, { est: { bankWc: 3500000, tax: 242320, drawings: 1002380, reserves: 1887300, cash: 781300 }, p1: {}, p2: {}, p3: {} });
    const given = ok({ ...wc, wcRatePct: 10 });
    expect([given.rates.wc, given.rates.wcFrom, given.provisional]).toEqual([10, 'yours', undefined]);
  });

  it('asks again for intangibles above the net block and other non-current assets that hold them', () => {
    expect(projNeeds({ ...CASE_P, intangibles: { last: 9000000 } })).toEqual([`The intangible assets in ${yearOf(ok(CASE_P), 'last').fy} (audited), as a figure no more than the net block and other non-current assets that hold them, ₹35,00,000`]);
    expect(projNeeds({ ...CASE_P, intangibles: { last: 3500000 } })).toEqual([]);
  });

  it('counts the years from the running year given', () => {
    const p = ok({ ...CASE_P, startYear: 2027 });
    expect(p.years.map((y) => y.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
    expect(p.limitFy).toBe('2028-29');
  });
});

describe('projections: what is asked', () => {
  it('asks whether the books are audited, then one year or two', () => {
    expect(projNeeds({ startYear: 2026, past: {}, growthPct: 10, borrower: 'firm' })).toContain('Whether last year’s books are audited');
    const one = projNeeds({ startYear: 2026, audited: true, past: {}, growthPct: 10 });
    expect(one.some((n) => n.includes('2025-26'))).toBe(true);
    expect(one.some((n) => n.includes('2024-25'))).toBe(false);
    const two = projNeeds({ startYear: 2026, audited: false, past: { last: Q_LAST }, growthPct: 10 });
    expect(two.some((n) => n.includes('2024-25'))).toBe(true);
  });

  it('never assumes a growth rate or who runs the business', () => {
    expect(projNeeds({ ...CASE_P, growthPct: undefined })).toEqual(['Your growth rate for the years ahead']);
    expect(projNeeds({ ...CASE_P, borrower: undefined })).toEqual(['Who runs the business: a proprietor, a firm or LLP, or a company']);
  });

  it('needs no cash-credit rate when no year ahead borrows from the bank (FIND3, Fa87f)', () => {
    // The 35,00,000 borrowed from the promoters instead, so the books still balance. By hand, 2026-27 borrows nothing (no
    // limit now, none last year): profit before tax 17,82,000 + 3,50,000 = 21,32,000, tax 2,42,320, profit 18,89,680,
    // drawings 70% 13,22,776, reserves 15,66,904; the NWC 15,00,000 + 15,66,904 + 40,00,000 + 20,00,000 − 4,00,000 −
    // 28,90,000 − 1,00,000 = 56,76,904, above 25% of 2,16,00,000 = 54,00,000, so no limit; each year after the same.
    const x = { ...CASE_P, past: { last: { ...P_LAST, bankWc: 0, promoterLoans: 4000000 } } };
    expect(projNeeds(x)).toEqual([]);
    const p = ok(x);
    expect(p.rates).toEqual({ tl: 10, tlFrom: 'books', wc: 0, wcFrom: 'unused' });
    expect(p.provisional).toBeUndefined();
    expect(p.turnover.find((t) => t.fy === '2026-27')).toMatchObject({ nwc: 5676904, need: 5400000, limit: 0 });
    for (const id of AHEAD_IDS) expect([yearOf(p, id).f.bankWc, yearOf(p, id).f.wcInterest], id).toEqual([0, 0]);
    expect(p.limit).toBe(0);
    // Any rate gives the same figures: nothing is borrowed to charge it on.
    expect(ok({ ...x, wcRatePct: 10 }).years.map((y) => y.f)).toEqual(p.years.map((y) => y.f));
    expect(ok({ ...x, wcRatePct: 10 }).rates).toEqual({ tl: 10, tlFrom: 'books', wc: 10, wcFrom: 'yours' });
  });

  it('works a loss year with nil tax and the drawings held', () => {
    const loss = { ...P_LAST, sales: 18000000, tax: 0, drawings: 300000, cash: 200000 };
    const p = ok({ ...CASE_P, estSales: undefined, past: { last: loss } });
    expect(p.drawings).toEqual({ held: 300000 });
    expect(yearOf(p, 'est').pbt).toBeLessThan(0);
    expect(yearOf(p, 'est').f.tax).toBe(0);
  });

  it('holds back a balance sheet that does not balance', () => {
    const r = project({ ...CASE_P, past: { last: { ...P_LAST, cash: 210000 } } });
    expect('needs' in r).toBe(true);
  });
});
