import { describe, expect, it } from 'vitest';
import { cma, type Cma, type CmaInput, type Figures, type YearId } from '../engine/cma';
import { CMA_AS_TYPED, cmaCollateralNeeded, cmaDiagnose, cmaViable, makeCmaPlan, monthsRoom, withCmaLevers, type CmaPlan, type CmaViability } from '../engine/cma-plan';
import { EXAMPLE } from '../site/src/cma/example';

/*
 * Fictional case M (MV4, 11-10-2026), a small trader stretched on its bank borrowing, in lakh, oldest year first, worked
 * by hand before the engine ran it. Estimate 2026-27 and projection 2027-28:
 *   P&L 2026-27: sales 200; cost of sales 140 + 20 + 5 = 165; less salaries 12 and SGA 8: PBIT 15, PBDIT 20; interest
 *   9 + 3 = 12; PBT 3; tax 0.75; net profit 2.25. Interest cover 20 ÷ 12 = 1.6667. DSCR (2.25 + 5 + 3 less the
 *   drawings 1.25, DRAW3) ÷ (3 + the year before's 4 due) = 9 ÷ 7 = 1.2857.
 *   P&L 2027-28: sales 240; cost of sales 170 + 25 + 5 = 200; less 14 and 10: PBIT 16, PBDIT 21; interest 12.5 + 2.5 = 15;
 *   PBT 1; tax 0.25; net profit 0.75. Interest cover 21 ÷ 15 = 1.4. DSCR (0.75 + 5 + 2.5 − 0.75) ÷ (2.5 + 4) = 7.5 ÷ 6.5 = 1.1538.
 *   Average DSCR (9 + 7.5) ÷ (7 + 6.5) = 16.5 ÷ 13.5 = 1.2222; the lowest year 1.1538 in 2027-28.
 *   Balance sheet 2026-27: current liabilities 70 + 30 + 4 + 2 = 106; term liabilities 24 − 4 + 10 = 30; net worth 20 + 5
 *   = 25; outside 136; total 161 = assets 40 + 10 + (40 + 30 + 3 + 38 = 111). Current ratio 111 ÷ 106 = 1.0472; TOL/TNW
 *   136 ÷ 25 = 5.44; debt-equity 30 ÷ 25 = 1.2; fixed-asset cover 40 ÷ 24 = 1.6667; security cover (40 + 40 + 30) ÷
 *   (24 + 70) = 110 ÷ 94 = 1.1702.
 *   Balance sheet 2027-28: current liabilities 80 + 34 + 4 + 2 = 120; term liabilities 20 − 4 + 10 = 26; net worth 25;
 *   outside 146; total 171 = 35 + 10 + (48 + 36 + 2 + 40 = 126). Current ratio 1.05; TOL/TNW 5.84; debt-equity 1.04;
 *   fixed-asset cover 1.75; security cover 119 ÷ 100 = 1.19.
 * Fresh (D-UX-51): misses the current ratio (1.0472 < 1.1), TOL/TNW (5.84 > 5), the average DSCR (< 1.5), the DSCR in its
 * lowest year (< 1.25), the interest cover (1.4 < 1.5) and the security cover (< 1.2). Renewal: misses only the two DSCRs
 * and the security cover.
 */
const L: Record<string, number[]> = {
  sales: [150, 165, 180, 200, 240], otherIncome: [0, 0, 0, 0, 0], materials: [103, 114, 126, 140, 170], otherDirect: [15, 17, 18, 20, 25],
  employees: [9, 10, 11, 12, 14], sga: [6, 7, 7, 8, 10], depreciation: [5, 5, 5, 5, 5], wcInterest: [7.5, 8, 8.5, 9, 12.5], tlInterest: [4.5, 4, 3.5, 3, 2.5],
  tax: [0, 0, 0.25, 0.75, 0.25], drawings: [0, 0, 0.75, 1.25, 0.75],
  capital: [20, 20, 20, 20, 20], reserves: [4, 4, 4, 5, 5], promoterLoans: [10, 10, 10, 10, 10], termLoans: [36, 32, 28, 24, 20], tlDue12: [4, 4, 4, 4, 4],
  bankWc: [55, 60, 65, 70, 80], creditors: [24, 26, 28, 30, 34], otherCl: [2, 2, 2, 2, 2],
  netBlock: [55, 50, 45, 40, 35], nonCurrent: [10, 10, 10, 10, 10], stock: [32, 35, 38, 40, 48], debtors: [24, 26, 28, 30, 36], cash: [3, 3, 3, 3, 2], otherCa: [27, 30, 33, 38, 40],
};
const IDS: YearId[] = ['a1', 'a2', 'a3', 'est', 'proj'];
const rupeesOf = (rows: Record<string, number[]>) =>
  Object.fromEntries(IDS.map((id, i) => [id, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Math.round(v[i] * 1e5)]))])) as Record<YearId, Figures>;
const M: CmaInput = { startYear: 2026, figures: rupeesOf(L), existingLimit: 6000000, collateral: 0 };
const K: CmaInput = { startYear: 2026, figures: rupeesOf(EXAMPLE.rows), existingLimit: EXAMPLE.existingLimit };
const run = (x: CmaInput) => cma(x) as Cma;
const short = (x: CmaInput, c: 'fresh' | 'renewal') =>
  Object.fromEntries(cmaDiagnose(run(x), x, c).checks.filter((k) => k.short).map((k) => [k.id, [Math.ceil(k.short!.amount - 1e-6), k.fy]]));
const misses = (x: CmaInput, c: 'fresh' | 'renewal') => cmaDiagnose(run(x), x, c).misses;

describe('CMA levels, case M worked by hand', () => {
  it('works the DSCR, interest cover and the two covers as by hand', () => {
    const [e, p] = run(M).years.slice(3);
    expect(e.dscr).toBeCloseTo(9 / 7, 9); expect(p.dscr).toBeCloseTo(7.5 / 6.5, 9);
    expect(e.interestCover).toBeCloseTo(20 / 12, 9); expect(p.interestCover).toBeCloseTo(1.4, 9);
    expect(e.facr).toBeCloseTo(40 / 24, 9); expect(p.facr).toBeCloseTo(1.75, 9);
    expect(e.securityCover).toBeCloseTo(110 / 94, 9); expect(p.securityCover).toBeCloseTo(1.19, 9);
  });

  it('case K: DSCR (45.2 − 22) ÷ 8 = 2.9 and (54 − 26) ÷ 9 = 3.1111, after the dividend, the year before’s due-in-12 in the service', () => {
    const [e, p] = run(K).years.slice(3);
    expect(e.dscr).toBeCloseTo(2.9, 9); expect(p.dscr).toBeCloseTo(28 / 9, 9);
    expect(misses(K, 'fresh')).toEqual([]);
  });

  it('case K: the security cover on its own assets, (110 + 60 + 58) ÷ (40 + 95) = 228 ÷ 135 = 1.6889 in 2027-28 (2026-27: 166 ÷ 82), meets 1.20 with no collateral typed (D-UX-93)', () => {
    const sc = cmaDiagnose(run(K), K, 'fresh').checks.find((k) => k.id === 'securityCover');
    expect(sc).toMatchObject({ meets: true, own: true, fy: '2027-28' }); expect(sc?.worst).toBeCloseTo(228 / 135, 9);
    expect(cmaCollateralNeeded(run(K), K, 'fresh')).toBe(0);
  });

  it('case M with no collateral typed: 110 ÷ 94 = 1.1702 is short of 1.20, so the cover waits for the collateral’s value', () => {
    const M0 = { ...M, collateral: undefined };
    const sc = cmaDiagnose(run(M0), M0, 'fresh').checks.find((k) => k.id === 'securityCover');
    expect(sc?.meets).toBeUndefined(); expect(sc?.own).toBeUndefined();
    expect(cmaCollateralNeeded(run(M0), M0, 'fresh')).toBe(311112);
  });

  it('reads a fresh loan’s levels and a renewal’s, each ratio in its worse year', () => {
    expect(misses(M, 'fresh')).toEqual(['currentRatio', 'tolTnw', 'dscrAverage', 'dscrLowest', 'interestCover', 'securityCover']);
    expect(misses(M, 'renewal')).toEqual(['dscrAverage', 'dscrLowest', 'securityCover']);
  });

  it('gives each shortfall in rupees as by hand', () => {
    // 1.1 × 106 − 111 = 5.6 L; 146 ÷ 5 − 25 = 4.2 L; 1.5 × 13.5 − 16.5 = 3.75 L; 1.25 × 6.5 − 7.5 = 0.625 L;
    // 1.5 × 15 − 21 = 1.5 L; 1.2 × 94 − 110 = 2.8 L.
    expect(short(M, 'fresh')).toEqual({
      currentRatio: [560000, '2026-27'], tolTnw: [420000, '2027-28'], dscrAverage: [375000, undefined], dscrLowest: [62500, '2027-28'],
      interestCover: [150000, '2027-28'], securityCover: [280000, '2026-27'],
    });
  });

  it('waits on the security cover until the collateral is typed', () => {
    const x = { ...M, collateral: undefined };
    expect(misses(x, 'renewal')).toEqual(['dscrAverage', 'dscrLowest']);
  });
});

describe('Each lever alone, case M (the board)', () => {
  const fresh = cmaViable(M, 'fresh') as CmaViability, renewal = cmaViable(M, 'renewal') as CmaViability;
  const meets = (l: Partial<typeof CMA_AS_TYPED>, id: string, c: 'fresh' | 'renewal' = 'fresh') => !misses(withCmaLevers(M, { ...CMA_AS_TYPED, ...l }), c).includes(id as never);

  it('the promoters’ loans counted as their funds: TOL/TNW (136 − 10) ÷ 35 = 3.6 and 136 ÷ 35 = 3.886', () => {
    expect(fresh.quasi).toMatchObject({ loans: 1000000, fixes: ['tolTnw'] });
    expect(renewal.quasi).toBeUndefined(); expect(renewal.quasiNone).toBeDefined();
  });

  it('capital: 120 − 126 ÷ 1.1 = 5,45,454.55, so 5,45,455, and a rupee less misses the current ratio', () => {
    expect(fresh.capital).toMatchObject({ needed: 545455, fixes: ['currentRatio', 'tolTnw', 'securityCover'] });
    expect(meets({ capital: 545455 }, 'currentRatio')).toBe(true); expect(meets({ capital: 545454 }, 'currentRatio')).toBe(false);
    // Renewal: 94 − 110 ÷ 1.2 = 2,33,333.33, so 2,33,334.
    expect(renewal.capital).toMatchObject({ needed: 233334, fixes: ['securityCover'] });
    expect(meets({ capital: 233334 }, 'securityCover', 'renewal')).toBe(true); expect(meets({ capital: 233333 }, 'securityCover', 'renewal')).toBe(false);
  });

  it('sales: 11.2% more (2,66,88,000) meets both DSCRs and the interest cover; 11.1% misses the average DSCR', () => {
    // The drawings typed stay as typed, so all the extra profit is cash for the loan. Each 1% more: sales 2.4 L, materials
    // 1.7, other direct 0.25, PBT 0.45 L, net profit 0.3375 L after a quarter's tax. The average needs 1.5 × 13.5 − 16.5 =
    // 3.75 L more. 11.2%: PBT 1 + 26.88 − 19.04 − 2.8 = 6.04 L; tax 1.51; net profit 4.53, 3.78 more; 20.28 ≥ 20.25.
    // 11.1%: 0.3375 × 11.1 = 3.74625 more; 20.24625 < 20.25. The lowest year alone needs 0.625 ÷ 0.3375 = 1.85%, so 1.9%.
    // Interest cover alone needs 3.4% (PBDIT up 1.53 L ≥ 1.5).
    expect(fresh.sales).toMatchObject({ tenths: 112, now: 24000000, needed: 26688000, fy: '2027-28', fixes: ['dscrAverage', 'dscrLowest', 'interestCover'] });
    expect(meets({ sales: 111 }, 'dscrAverage')).toBe(false);
    expect(meets({ sales: 19 }, 'dscrLowest')).toBe(true); expect(meets({ sales: 18 }, 'dscrLowest')).toBe(false);
    expect(meets({ sales: 34 }, 'interestCover')).toBe(true); expect(meets({ sales: 33 }, 'interestCover')).toBe(false);
  });

  it('a longer repayment in whole years: 12 months more cuts 2027-28’s due to 3,42,858 and meets its lowest year; the fewest, 11, beside it', () => {
    // 72 months left. The lowest year, 2027-28, needs 7.5 ≥ 1.25 × (2.5 + due): due ≤ 3.5 L, so 12 × 24 L ÷ (72 + m) ≤ 3.5 L,
    // m ≥ 10.29. 11: 12 × 24 L ÷ 83 = 3,46,987.95, up to 3,46,988; 10: ÷ 82 = 3,51,219.51 > 3.5 L. Whole years (D-POL-24,
    // TWIN2): 12, 12 × 24 L ÷ 84 = 3,42,857.14, up to 3,42,858. The average cannot be met this way: 16.5 ≥ 1.5 × (7 + 2.5 +
    // due) needs due ≤ 1.5 L, so m ≥ 120, past the room of 180 − 72 = 108 months.
    expect(monthsRoom(M)).toBe(108);
    expect(fresh.months).toMatchObject({ needed: 12, dueNow: 400000, due: 342858, room: 108, fixes: ['dscrLowest'], least: { needed: 11, due: 346988 } });
    expect(meets({ months: 11 }, 'dscrLowest')).toBe(true);
    expect(meets({ months: 10 }, 'dscrLowest')).toBe(false);
    expect(meets({ months: 108 }, 'dscrAverage')).toBe(false);
  });

  it('the collateral: 2.8 L ÷ 90% = 3,11,111.11, so 3,11,112 at market value, and a rupee less misses', () => {
    expect(fresh.collateral).toEqual({ now: 0, needed: 311112 });
    expect(meets({ collateral: 311112 }, 'securityCover')).toBe(true); expect(meets({ collateral: 311111 }, 'securityCover')).toBe(false);
  });

  it('keeps every balance sheet balanced with the levers written in', () => {
    const x = withCmaLevers(M, { quasi: 1, capital: 545455, sales: 52, months: 30, collateral: 311112 });
    for (const y of run(x).years) expect(Math.abs(y.assets - y.liabilities)).toBeLessThan(0.01);
    const big = withCmaLevers(M, { ...CMA_AS_TYPED, capital: 9000000 }), e = big.figures.est as Figures;
    // Past nil the bank's borrowing becomes cash: 70 L cut to nil, the other 20 L in cash.
    expect(e.bankWc).toBe(0); expect(e.cash).toBe(300000 + 2000000);
  });

  it('case K meets every level: sales can fall by the margin the engine finds, and a tenth more misses one', () => {
    const v = cmaViable(K, 'fresh') as CmaViability;
    expect(v.meets).toBe(true);
    const k = (v.sales as { tenths: number }).tenths;
    expect(k).toBeLessThan(0);
    expect(misses(withCmaLevers(K, { ...CMA_AS_TYPED, sales: k }), 'fresh')).toEqual([]);
    expect(misses(withCmaLevers(K, { ...CMA_AS_TYPED, sales: k - 1 }), 'fresh').length).toBeGreaterThan(0);
  });
});

describe('The levers together, case M (the plan)', () => {
  it('fresh, no promoters’ most: their loans, 11.2% more sales and the collateral; the current ratio still misses', () => {
    const p = makeCmaPlan(M, 'fresh') as CmaPlan;
    expect(p.levers).toEqual({ quasi: 1, capital: 0, sales: 112, months: 0, collateral: 311112 });
    expect(p.works).toBe(false); expect(p.still).toEqual(['currentRatio']);
  });

  it('fresh, the promoters able to bring 10 L: 5,45,455 of capital and nothing else is needed past sales', () => {
    const p = makeCmaPlan(M, 'fresh', { promotersMost: 1000000 }) as CmaPlan;
    expect(p.levers).toEqual({ quasi: 1, capital: 545455, sales: 112, months: 0, collateral: 0 });
    expect(p.works).toBe(true);
  });

  it('renewal: 11.2% more sales and the collateral', () => {
    const p = makeCmaPlan(M, 'renewal') as CmaPlan;
    expect(p.levers).toEqual({ quasi: 0, capital: 0, sales: 112, months: 0, collateral: 311112 });
    expect(p.works).toBe(true);
  });

  it('keeps a lever the borrower holds and works the rest around it; says what still misses', () => {
    // Sales held: the longer repayment mends the lowest year (12 months, 11 the fewest) but not the average (above).
    const p = makeCmaPlan(M, 'renewal', { held: { sales: 0 } }) as CmaPlan;
    expect(p.levers).toMatchObject({ sales: 0, months: 12, collateral: 311112 });
    expect([p.works, p.still, p.least]).toEqual([false, ['dscrAverage'], { months: 11 }]);
  });
});

// Changed benchmarks (BEN1, D-UX-101), case M fresh, from the workings at the top: the current ratio 1.0472 meets 1.04,
// TOL/TNW 5.84 meets 6, the average DSCR 1.2222 meets 1.20, the lowest year's 1.1538 meets 1.15, the interest cover 1.4 meets 1.35 and the security cover 1.1702
// meets 1.15, so none misses and the plan changes nothing. Stricter: debt-equity 1.2 misses 1.0 by 30 ÷ 1 − 25 = 5 lakh of
// net worth in 2026-27 (25 × (1.2 − 1) the second way); the fixed-asset cover 40 ÷ 24 misses 1.70 by 1.7 × 24 − 40 = 0.8
// lakh in 2026-27. The security cover at 1.25: 1.25 × 94 − 110 = 7.5 lakh in 2026-27 (2027-28: 125 − 119 = 6), a market
// value of 7,50,000 ÷ 0.9 = 8,33,333.33, 8,33,334 to the rupee.
describe('changed benchmarks on the CMA (BEN1)', () => {
  const loose = { currentRatio: 1.04, tolTnw: 6, dscrAverage: 1.2, dscrLowest: 1.15, interestCover: 1.35, securityCover: 1.15 };
  it('the six misses of a fresh limit each flip to meets, and the plan changes nothing', () => {
    expect(cmaDiagnose(run(M), M, 'fresh').misses).toHaveLength(6);
    expect(cmaDiagnose(run(M), M, 'fresh', loose).misses).toEqual([]);
    const q = makeCmaPlan(M, 'fresh', { levels: loose }) as CmaPlan;
    expect([q.works, q.levers]).toEqual([true, CMA_AS_TYPED]);
  });
  it('stricter ones miss, short by their own figures; the default is kept beside each', () => {
    const d = cmaDiagnose(run(M), M, 'fresh', { debtEquity: 1, facr: 1.7 }), k = (id: string) => d.checks.find((c) => c.id === id);
    expect([k('debtEquity')?.short?.amount.toFixed(2), k('debtEquity')?.fy, k('debtEquity')?.byDefault]).toEqual(['500000.00', '2026-27', 4]);
    expect([k('facr')?.short?.amount.toFixed(2), k('facr')?.fy, k('facr')?.byDefault]).toEqual(['80000.00', '2026-27', 1.2]);
  });
  it('a renewal keeps the user\'s figure with its own default beside it', () => {
    const k = cmaDiagnose(run(M), M, 'renewal', { currentRatio: 1.04 }).checks.find((c) => c.id === 'currentRatio');
    expect([k?.level, k?.byDefault, k?.meets]).toEqual([1.04, 1, true]);
  });
  it('the collateral for a security cover of 1.25: ₹8,33,334', () => {
    expect(cmaCollateralNeeded(run(M), M, 'fresh', { securityCover: 1.25 })).toBe(833334);
    expect((cmaViable(M, 'fresh', { securityCover: 1.25 }) as CmaViability).collateral?.needed).toBe(833334);
  });
});
