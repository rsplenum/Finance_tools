import { describe, expect, it } from 'vitest';
import { project, projNeeds, AHEAD_IDS, type ProjInput, type Projection, type AheadId } from '../engine/projections';
import { projDiagnose, projFixes, projCollateralNeeded } from '../engine/projections-fix';
import type { HeadId } from '../engine/cma';

/*
 * PROJ1's fictional cases, worked outside the engine by a separate Python script written apart from it (scratch, not
 * kept; its method below), the second computation (CLAUDE.md 15): each line that moves with sales is last year's times
 * the cumulative growth, rounded to the rupee; depreciation at last year's rate (600000 / (3400000 + 600000) = 15%) on
 * the opening block; term-loan interest at last year's rate (240000 / 2400000 = 10%) on the opening loan, repaid by last
 * year's 4,00,000 due within 12 months; working-capital interest at last year's rate on the opening bank borrowing, held
 * at last year's; tax at last year's share of profit before tax; drawings at last year's share of profit after tax; cash
 * is what balances, then checked through the funds flow (cash before + profit + depreciation − drawings − stock, debtors,
 * other current assets up + creditors, other current liabilities up − term loan repaid). The ratios by their textbook
 * parts: current ratio CA ÷ CL (CL with the term loan due within 12 months); TOL/TNW (CL + term loan − due + promoters'
 * loans) ÷ (capital + reserves); interest cover (sales − materials − other direct − employees − SGA) ÷ all interest;
 * DSCR (profit after tax + depreciation + term-loan interest) ÷ (term-loan interest + the year before's due); FACR net
 * block ÷ term loan. The limit by the turnover method: 25% of sales less the larger of 5% of sales and the NWC.
 *
 * Case P: a firm-like MSME with audited books for 2025-26 and sales of 2 crore; it expects 2.16 crore this year (8%) and
 * gives 10% a year after. By hand, 2026-27: sales 2,16,00,000; materials 1,40,40,000; other direct 21,60,000; employees
 * 15,12,000; SGA 10,80,000; other income 54,000; depreciation 15% of 34,00,000 = 5,10,000; interest 3,50,000 + 2,40,000:
 * PBT 17,62,000; tax 25% 4,40,500; profit 13,21,500; drawings 70% 9,25,050; reserves 10,00,000 + 3,96,450 = 13,96,450.
 * Liabilities 15,00,000 + 13,96,450 + 5,00,000 + 20,00,000 + 35,00,000 + 23,76,000 + 4,32,000 = 1,17,04,450; other
 * assets 28,90,000 + 1,00,000 + 36,72,000 + 38,88,000 + 8,64,000 = 1,14,14,000; cash 2,90,450.
 */
const P_LAST: Record<HeadId, number> = {
  sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000,
  depreciation: 600000, wcInterest: 350000, tlInterest: 240000, tax: 365000, drawings: 766500,
  capital: 1500000, reserves: 1000000, promoterLoans: 500000, termLoans: 2400000, tlDue12: 400000, bankWc: 3500000,
  creditors: 2200000, otherCl: 400000, netBlock: 3400000, nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 200000, otherCa: 800000,
};
export const CASE_P: ProjInput = { startYear: 2026, audited: true, past: { last: P_LAST }, estSales: 21600000, growthPct: 10 };

/* The script's figures for case P, year by year (est 2026-27, then 2027-28 to 2029-30). */
const P_FIG: Record<AheadId, Partial<Record<HeadId, number>> & { pbt: number; np: number }> = {
  est: { sales: 21600000, depreciation: 510000, tlInterest: 240000, wcInterest: 350000, tax: 440500, drawings: 925050, reserves: 1396450, termLoans: 2000000, tlDue12: 400000, netBlock: 2890000, cash: 290450, bankWc: 3500000, pbt: 1762000, np: 1321500 },
  p1: { sales: 23760000, depreciation: 433500, tlInterest: 200000, wcInterest: 350000, tax: 541175, drawings: 1136468, reserves: 1883507, termLoans: 1600000, tlDue12: 400000, netBlock: 2456500, cash: 249407, bankWc: 3500000, pbt: 2164700, np: 1623525 },
  p2: { sales: 26136000, depreciation: 368475, tlInterest: 160000, wcInterest: 350000, tax: 646136, drawings: 1356886, reserves: 2465030, termLoans: 1200000, tlDue12: 400000, netBlock: 2088025, cash: 181645, bankWc: 3500000, pbt: 2584545, np: 1938409 },
  p3: { sales: 28749600, depreciation: 313204, tlInterest: 120000, wcInterest: 350000, tax: 756530, drawings: 1588712, reserves: 3145906, termLoans: 800000, tlDue12: 400000, netBlock: 1774821, cash: 96189, bankWc: 3500000, pbt: 3026118, np: 2269588 },
};
const P_RATIO: Record<AheadId, { cr: number; tolTnw: number; de: number; ic: number; dscr: number; facr: number; limit: number; nwc: number }> = {
  est: { cr: 1.299113, tolTnw: 3.040964, de: 0.725025, ic: 4.759322, dscr: 3.236719, facr: 1.445, limit: 3393550, nwc: 2006450 },
  p1: { cr: 1.36158, tolTnw: 2.567986, de: 0.502437, ic: 5.616, dscr: 3.761708, facr: 1.535313, limit: 3412993, nwc: 2527007 },
  p2: { cr: 1.421642, tolTnw: 2.168377, de: 0.327866, ic: 6.662118, dscr: 4.40515, facr: 1.740021, limit: 3456995, nwc: 3077005 },
  p3: { cr: 1.480669, tolTnw: 1.837628, de: 0.193719, ic: 7.952017, dscr: 5.197677, facr: 2.218526, limit: 3516315, nwc: 3671085 },
};

/*
 * Case Q: books not audited, so two years (2024-25 and 2025-26), the same business on thin capital (5,00,000 and
 * reserves of 3,00,000) and a heavier bank borrowing (58,00,000), growing 10% with no sales expected. By the same
 * script, 2026-27: CA 90,26,625 against CL 90,60,000, a current ratio of 0.996316, below a renewal's 1.00; outside
 * liabilities 1,08,60,000 against 11,56,625 of net worth, TOL/TNW 9.389387, above 6; 2027-28 still 6.695119.
 * The fix by capital, worked in closed form: capital brought in this year raises cash and net worth alike and nothing
 * else (no year raises the bank borrowing), so it needs c ≥ CL − CA and c ≥ outside ÷ 6 − TNW in every year ahead:
 * the largest is 2026-27's 1,08,60,000 ÷ 6 − 11,56,625 = 6,53,375; at 6,53,374 TOL/TNW is 6.0000033, still above.
 */
const Q_BEFORE: Record<HeadId, number> = {
  sales: 18500000, otherIncome: 45000, materials: 12025000, otherDirect: 1850000, employees: 1300000, sga: 950000,
  depreciation: 700000, wcInterest: 540000, tlInterest: 280000, tax: 225000, drawings: 472500,
  capital: 500000, reserves: 23250, promoterLoans: 200000, termLoans: 2800000, tlDue12: 400000, bankWc: 5400000,
  creditors: 2000000, otherCl: 380000, netBlock: 4000000, nonCurrent: 100000, stock: 3100000, debtors: 3300000, cash: 53250, otherCa: 750000,
};
const Q_LAST: Record<HeadId, number> = {
  ...P_LAST, wcInterest: 580000, tax: 307500, drawings: 645750,
  capital: 500000, reserves: 300000, promoterLoans: 200000, bankWc: 5800000, cash: 500000,
};
export const CASE_Q: ProjInput = { startYear: 2026, audited: false, past: { before: Q_BEFORE, last: Q_LAST }, growthPct: 10 };

const ok = (x: ProjInput): Projection => {
  const p = project(x);
  if ('needs' in p || 'blocked' in p) throw new Error(JSON.stringify(p));
  return p;
};
const yearOf = (p: Projection, id: string) => p.years.find((y) => y.id === id)!;

describe('projections: case P, audited, all levels met', () => {
  const p = ok(CASE_P);

  it('names the years: one audited, the estimate and three projected', () => {
    expect(p.years.map((y) => `${y.fy} ${y.kind}`)).toEqual(['2025-26 audited', '2026-27 estimate', '2027-28 projection', '2028-29 projection', '2029-30 projection']);
    expect(p.estGrowthPct).toBeCloseTo(8, 9);
    expect(p.growthPct).toBe(10);
    expect(p.tax).toEqual({ by: 'books', taxPct: 25 });
    expect(p.drawings).toEqual({ pct: 70 });
  });

  it('fills every year as the hand-worked script does, to the rupee', () => {
    for (const id of AHEAD_IDS) {
      const y = yearOf(p, id), { pbt, np, ...f } = P_FIG[id];
      for (const [h, v] of Object.entries(f)) expect(y.f[h as HeadId], `${id} ${h}`).toBe(v);
      expect(y.pbt, `${id} pbt`).toBe(pbt);
      expect(y.netProfit, `${id} np`).toBe(np);
      expect(p.raised[id]).toBe(0);
    }
  });

  it('balances every year, and the funds flow carries cash from year to year', () => {
    for (const y of p.years) expect(y.liabilities, y.fy).toBeCloseTo(y.assets, 6);
    const ahead = p.flow.slice(-4);
    expect(ahead).toHaveLength(4);
    for (const f of ahead) expect(f.bankUp).toBe(0);
  });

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
      expect(p.turnover.find((t) => t.fy === y.fy)!.limit, `${id} limit`).toBe(w.limit);
    }
  });

  it('answers with 2027-28’s limit, and says the borrowing in the balance sheet is above it', () => {
    expect(p.limitFy).toBe('2027-28');
    expect(p.limit).toBe(3412993);
    expect(p.flags.map((f) => f.id)).toEqual(['proposed']);
    expect(p.flags[0].text).toContain('₹87,007 more');
  });

  it('meets every level at a renewal’s, so nothing is offered to fix', () => {
    const d = projDiagnose(p, CASE_P);
    expect(d.misses.filter((m) => m !== 'securityCover')).toEqual([]);
    expect(projFixes(CASE_P)).toBeUndefined();
  });

  it('taxes as a firm when told who pays: 31.2% of 17,62,000 is 5,49,744', () => {
    const f = ok({ ...CASE_P, borrower: 'firm' });
    expect(f.tax).toEqual({ by: 'borrower', borrower: 'firm' });
    expect(yearOf(f, 'est').f.tax).toBe(549744);
    // Profit 12,12,256; drawings 70% 8,48,579 (rounded); reserves 10,00,000 + 3,63,677.
    expect(yearOf(f, 'est').f.drawings).toBe(848579);
    expect(yearOf(f, 'est').f.reserves).toBe(1363677);
  });

  /*
   * Security cover by hand: the block, stock and debtors against the term loan and the bank borrowing. 2026-27:
   * 28,90,000 + 36,72,000 + 38,88,000 = 1,04,50,000 against 20,00,000 + 35,00,000 = 55,00,000, cover 1.9, so no
   * collateral is needed. Borrowing 90,00,000 from the bank instead: 1,04,50,000 against 1,10,00,000; a cover of 1.2
   * needs 1,32,00,000, short 27,50,000 of realisable value, 90% of a market value of 30,55,555.56, so 30,55,556 to the
   * rupee (2027-28 is short less: 1.2 × 1,06,00,000 − (24,56,500 + 40,39,200 + 42,76,800) = 19,47,500).
   */
  it('works the collateral a security cover needs, checked a rupee either side', () => {
    expect(yearOf(p, 'est').securityCover).toBeCloseTo(1.9, 9);
    expect(projCollateralNeeded(CASE_P)).toBe(0);
    const heavy = { ...CASE_P, bankWc: 9000000 };
    expect(projCollateralNeeded(heavy)).toBe(3055556);
    const cover = (m: number) => Math.min(...ok({ ...heavy, collateral: m }).years.filter((y) => y.kind !== 'audited' && y.securityCover !== undefined).map((y) => y.securityCover!));
    expect(cover(3055556)).toBeGreaterThanOrEqual(1.2);
    expect(cover(3055555)).toBeLessThan(1.2);
  });
});

describe('projections: case Q, two unaudited years, levels missed', () => {
  const p = ok(CASE_Q);

  it('shows both past years and works this year at the growth rate', () => {
    expect(p.years.map((y) => `${y.fy} ${y.kind}`)).toEqual(['2024-25 unaudited', '2025-26 unaudited', '2026-27 estimate', '2027-28 projection', '2028-29 projection', '2029-30 projection']);
    expect(yearOf(p, 'est').f.sales).toBe(22000000);
    expect(yearOf(p, 'est').currentRatio).toBeCloseTo(0.996316, 5);
    expect(yearOf(p, 'est').tolTnw).toBeCloseTo(9.389387, 5);
    expect(yearOf(p, 'p1').tolTnw).toBeCloseTo(6.695119, 5);
    expect(yearOf(p, 'p3').f.cash).toBe(106110);
  });

  it('works the limit on the 5% margin and flags what a lender would ask', () => {
    expect(p.turnover.map((t) => t.limit)).toEqual([4400000, 4840000, 5324000, 5801070]);
    expect(p.limit).toBe(4840000);
    const ids = p.flags.map((f) => f.id);
    // Sales grew 8.11% last year (1,85,00,000 to 2,00,00,000); 10% ahead is faster, each year.
    expect(ids).toEqual(expect.arrayContaining(['growth-est', 'growth-p1', 'growth-p2', 'growth-p3', 'margin-2026-27', 'margin-2027-28', 'margin-2028-29', 'proposed']));
    expect(ids).not.toContain('margin-2029-30');
    expect(p.flags.find((f) => f.id === 'proposed')!.text).toContain('₹9,60,000 more');
  });

  it('names the levels missed and never bends to them', () => {
    const d = projDiagnose(p, CASE_Q);
    expect(d.misses).toEqual(expect.arrayContaining(['currentRatio', 'tolTnw']));
    expect(yearOf(p, 'est').f.capital).toBe(500000);
  });

  it('offers capital of 6,53,375, the closed form, and every offered change meets every level', () => {
    const fx = projFixes(CASE_Q)!;
    expect(fx.missed).toEqual(expect.arrayContaining(['currentRatio', 'tolTnw']));
    const cap = fx.fixes.find((f) => f.id === 'capitalIn')!;
    expect(cap.needed).toBe(653375);
    const less = ok({ ...CASE_Q, capitalIn: 653374 });
    expect(Math.max(...less.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection').map((y) => y.tolTnw!))).toBeCloseTo(6.0000033, 6);
    for (const f of fx.fixes) {
      const t = ok({ ...CASE_Q, [f.id]: f.needed });
      expect(projDiagnose(t, CASE_Q).misses.filter((m) => m !== 'securityCover'), f.id).toEqual([]);
    }
    // Fewer days or less bank borrowing repay the bank, which lowers a current ratio already below 1: they cannot.
    expect(fx.cannot).toEqual(expect.arrayContaining(['bankWc', 'debtorDays', 'stockDays']));
  });
});

describe('projections: what is asked', () => {
  it('asks whether the books are audited, then one year or two', () => {
    expect(projNeeds({ startYear: 2026, past: {}, growthPct: 10 })).toContain('Whether last year’s books are audited');
    const one = projNeeds({ startYear: 2026, audited: true, past: {}, growthPct: 10 });
    expect(one.some((n) => n.includes('2025-26'))).toBe(true);
    expect(one.some((n) => n.includes('2024-25'))).toBe(false);
    const two = projNeeds({ startYear: 2026, audited: false, past: { last: Q_LAST }, growthPct: 10 });
    expect(two.some((n) => n.includes('2024-25'))).toBe(true);
  });

  it('never assumes a growth rate', () => {
    expect(projNeeds({ ...CASE_P, growthPct: undefined })).toEqual(['Your growth rate for the years ahead']);
  });

  it('asks who pays the tax when last year made no profit', () => {
    const loss = { ...P_LAST, sales: 18000000, tax: 0, drawings: 300000, cash: 200000 };
    expect(projNeeds({ ...CASE_P, past: { last: loss } })).toContain('Who pays the tax: last year made no profit to read the tax from');
  });

  it('holds back a balance sheet that does not balance', () => {
    const r = project({ ...CASE_P, past: { last: { ...P_LAST, cash: 210000 } } });
    expect('needs' in r).toBe(true);
  });
});
