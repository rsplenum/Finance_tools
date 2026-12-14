import { describe, expect, it } from 'vitest';
import { cma, type Cma, type CmaInput, type Figures, type YearId } from '../engine/cma';
import { CMA_AS_TYPED, cmaCollateralNeeded, cmaInterestHeld, leverCheck, planRate, cmaDiagnose, cmaViable, makeCmaPlan, monthsRoom, withCmaLevers, type CmaPlan, type CmaViability } from '../engine/cma-plan';
import { EXAMPLE } from '../site/src/cma/example';

/*
 * Fictional case M (MV4, 11-10-2026), a small trader stretched on its bank borrowing, in lakh, oldest year first, worked
 * by hand before the engine ran it. Estimate 2026-27 and projection 2027-28:
 *   P&L 2026-27: sales 200; cost of sales 140 + 20 + 5 = 165; less salaries 12 and SGA 8: PBIT 15, PBDIT 20; interest
 *   9 + 3 = 12; PBT 3; tax 0.75; net profit 2.25. Interest cover on PBIT, after depreciation (D-POL-57, CONV2), 15 ÷ 12 = 1.25. DSCR (2.25 + 5 + 3 less the
 *   drawings 1.25, DRAW3) ÷ (3 + the year before's 4 due) = 9 ÷ 7 = 1.2857.
 *   P&L 2027-28: sales 240; cost of sales 170 + 25 + 5 = 200; less 14 and 10: PBIT 16, PBDIT 21; interest 12.5 + 2.5 = 15;
 *   PBT 1; tax 0.25; net profit 0.75. Interest cover 16 ÷ 15 = 1.0667. DSCR (0.75 + 5 + 2.5 − 0.75) ÷ (2.5 + 4) = 7.5 ÷ 6.5 = 1.1538.
 *   Average DSCR (9 + 7.5) ÷ (7 + 6.5) = 16.5 ÷ 13.5 = 1.2222; the lowest year 1.1538 in 2027-28.
 *   Balance sheet 2026-27: current liabilities 70 + 30 + 4 + 2 = 106; term liabilities 24 − 4 + 10 = 30; net worth 20 + 5
 *   = 25; outside 136; total 161 = assets 40 + 10 + (40 + 30 + 3 + 38 = 111). Current ratio 111 ÷ 106 = 1.0472; TOL/TNW
 *   136 ÷ 25 = 5.44; debt-equity 30 ÷ 25 = 1.2; fixed-asset cover 40 ÷ 24 = 1.6667; security cover (40 + 40 + 30) ÷
 *   (24 + 70) = 110 ÷ 94 = 1.1702.
 *   Balance sheet 2027-28: current liabilities 80 + 34 + 4 + 2 = 120; term liabilities 20 − 4 + 10 = 26; net worth 25;
 *   outside 146; total 171 = 35 + 10 + (48 + 36 + 2 + 40 = 126). Current ratio 1.05; TOL/TNW 5.84; debt-equity 1.04;
 *   fixed-asset cover 1.75; security cover 119 ÷ 100 = 1.19.
 * Fresh (D-UX-51): misses the current ratio (1.0472 < 1.1), TOL/TNW (5.84 > 5), the average DSCR (< 1.5), the DSCR in its
 * lowest year (< 1.25), the interest cover (1.0667 < 1.5) and the security cover (< 1.2). Renewal: misses the two DSCRs, the
 * interest cover (1.0667 < 1.25; 2026-27’s 1.25 just meets) and the security cover.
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
    expect(e.interestCover).toBeCloseTo(1.25, 9); expect(p.interestCover).toBeCloseTo(16 / 15, 9);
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
    expect(misses(M, 'renewal')).toEqual(['dscrAverage', 'dscrLowest', 'interestCover', 'securityCover']);
  });

  it('gives each shortfall in rupees as by hand', () => {
    // 1.1 × 106 − 111 = 5.6 L; 146 ÷ 5 − 25 = 4.2 L; 1.5 × 13.5 − 16.5 = 3.75 L; 1.25 × 6.5 − 7.5 = 0.625 L;
    // 1.5 × 15 − 16 = 6.5 L; 1.2 × 94 − 110 = 2.8 L.
    expect(short(M, 'fresh')).toEqual({
      currentRatio: [560000, '2026-27'], tolTnw: [420000, '2027-28'], dscrAverage: [375000, undefined], dscrLowest: [62500, '2027-28'],
      interestCover: [650000, '2027-28'], securityCover: [280000, '2026-27'],
    });
  });

  it('waits on the security cover until the collateral is typed', () => {
    const x = { ...M, collateral: undefined };
    expect(misses(x, 'renewal')).toEqual(['dscrAverage', 'dscrLowest', 'interestCover']);
  });
});

/*
 * CONV3b (D-POL-73), by hand: each plan year's interest moves with its average borrowing at the year's own rate.
 *   The bank: 2026-27 lends 65 → 70, average 67.5, interest 9, so 2/15; 2027-28 lends 70 → 80, average 75, 12.5, so 1/6.
 *   The term loans: 2027-28 owes 24 → 20, average 22, interest 2.5, so 2.5/22. Tax a quarter of the profit both years.
 * Capital c by 2026-27's end: its borrowing falls by B = c plus the profit the interest saved, B/15 × 3/4 = B/20, so
 *   B = 20c/19 and 2026-27 keeps c/19 more profit. 2027-28's falls by D: D = 20c/19 + (B + D)/12 × 3/4, so D = 68c/57; its
 *   interest falls (B + D)/12 = 128c/684 and it keeps 3/4 of that, 96c/684. Both years' cash for the loan: c/19 + 96c/684 =
 *   132c/684 = 0.19298c.
 * Sales s% higher in 2027-28: each 1% adds sales 2.4, materials 1.7, other direct 0.25, so PBDIT 0.45; stock 48 × 1.95 ÷
 *   200 = 0.468, debtors 0.36, creditors 0.34, so 0.488 to fund. Its borrowing rises by D: D = 0.488s − 3/4 × (0.45s − D/12),
 *   so D = 0.1505s ÷ (15/16) = 0.160533s; interest D/12 = 0.013378s; net profit 3/4 × (0.45 − 0.013378)s = 0.327467s.
 */
describe('Each lever alone, case M (the board)', () => {
  const fresh = cmaViable(M, 'fresh') as CmaViability, renewal = cmaViable(M, 'renewal') as CmaViability;
  const meets = (l: Partial<typeof CMA_AS_TYPED>, id: string, c: 'fresh' | 'renewal' = 'fresh') => !misses(withCmaLevers(M, { ...CMA_AS_TYPED, ...l }), c).includes(id as never);

  it('the promoters’ loans counted as their funds: TOL/TNW (136 − 10) ÷ 35 = 3.6 and 136 ÷ 35 = 3.886', () => {
    expect(fresh.quasi).toMatchObject({ loans: 1000000, fixes: ['tolTnw'] });
    expect(renewal.quasi).toBeUndefined(); expect(renewal.quasiNone).toBeDefined();
  });

  it('capital: a renewal’s average DSCR at 3.75 L ÷ 0.19298 = 19,43,182, 19,43,188 with each interest rounded up; a fresh loan’s interest cover at 28,50,001', () => {
    // Capital meets every level alone. A renewal's last is the average DSCR: 19,43,188. Its interest cover needs 2027-28's
    // interest down to 16 ÷ 1.25 = 12.8 L, by 2.2 L = 128c/684, c ≥ 11,75,625, and 2026-27's 15 ÷ 12 = 1.25 meets already.
    // A fresh loan's interest cover (PBIT, so capital moves only the interest): 2026-27's interest must fall to 15 ÷ 1.5 = 10 L,
    // by 2 L = B/15, so B = 30 L = 20c/19 and c ≥ 28,50,000 (2027-28 needs 16 ÷ 1.5 = 10.6667, c ≥ 23,15,625); each interest
    // rounded up, 28,50,001.
    expect(fresh.capital).toMatchObject({ needed: 2850001, fixes: ['currentRatio', 'tolTnw', 'dscrAverage', 'dscrLowest', 'interestCover', 'securityCover'], still: [] });
    expect(renewal.capital).toMatchObject({ needed: 1943188, fixes: ['dscrAverage', 'dscrLowest', 'interestCover', 'securityCover'], still: [] });
    expect(meets({ capital: 1943187 }, 'dscrAverage', 'renewal')).toBe(false);
    // The current ratio alone: 2026-27's borrowing must fall to 111 ÷ 1.1 − 36 = 64.9091, by 5.0909 = 20c/19, so c ≥
    // 4,83,636.4: 4,83,637, and a rupee less misses (it was 5,45,455 with the interest held as typed).
    expect(meets({ capital: 483637 }, 'currentRatio')).toBe(true); expect(meets({ capital: 483636 }, 'currentRatio')).toBe(false);
  });

  it('capital 5,45,455 moves each interest as by hand (CONV3b)', () => {
    // B = 20 × 5,45,455 ÷ 19 = 5,74,163.2, so 2026-27 borrows 64,25,836.8 and pays 9 L − 5,74,163.2 ÷ 15 = 8,61,722.5; 2027-28
    // borrows 80 L − 68 × 5,45,455 ÷ 57 = 73,49,282.8. Up to the rupee: 64,25,838, 8,61,723 and 73,49,284.
    const x = withCmaLevers(M, { ...CMA_AS_TYPED, capital: 545455 }), e = x.figures.est as Figures, p = x.figures.proj as Figures;
    expect([e.bankWc, e.wcInterest, p.bankWc, e.tlInterest, p.tlInterest]).toEqual([6425838, 861723, 7349284, 300000, 250000]);
  });

  it('sales: 11.5% more (2,67,60,000) meets both DSCRs (and a renewal’s interest cover), the bank lending for them at its rate; 11.4% misses', () => {
    // The drawings typed stay as typed, so all the extra profit is cash for the loan: 0.327467 L for each 1% (above), where
    // with the interest held it was 0.3375. The average needs 1.5 × 13.5 − 16.5 = 3.75 L more: 3.75 ÷ 0.327467 = 11.45%, so
    // 11.5% (11.2% with the interest held). The lowest year alone needs 0.625 ÷ 0.327467 = 1.91%, so 2.0%. A fresh loan's
    // interest cover cannot be met by 2027-28's sales: 2026-27's 1.25 is short of 1.5. A renewal's (1.25): 16 + 0.45s ≥ 1.25 ×
    // (15 + 0.013378s), s ≥ 2.75 ÷ 0.433278 = 6.35%, so 6.4%.
    expect(fresh.sales).toMatchObject({ tenths: 115, now: 24000000, needed: 26760000, fy: '2027-28', fixes: ['dscrAverage', 'dscrLowest'] });
    expect(renewal.sales).toMatchObject({ tenths: 115, fixes: ['dscrAverage', 'dscrLowest', 'interestCover'], still: ['securityCover'] });
    expect(meets({ sales: 114 }, 'dscrAverage')).toBe(false);
    expect(meets({ sales: 20 }, 'dscrLowest')).toBe(true); expect(meets({ sales: 19 }, 'dscrLowest')).toBe(false);
    expect(meets({ sales: 64 }, 'interestCover', 'renewal')).toBe(true); expect(meets({ sales: 63 }, 'interestCover', 'renewal')).toBe(false);
    expect(meets({ sales: 400 }, 'interestCover')).toBe(false);
    // 11.2%: 2027-28 borrows 0.160533 × 11.2 = 1,79,797 more, its interest 12.5 L + 0.013378 × 11.2 L = 12,64,983 (the
    // engine rounds each step up: 81,79,798 and 12,64,984).
    const p = withCmaLevers(M, { ...CMA_AS_TYPED, sales: 112 }).figures.proj as Figures;
    expect(p.bankWc - 8179797).toBeLessThanOrEqual(1); expect(p.bankWc).toBeGreaterThanOrEqual(8179797);
    expect(p.wcInterest - 1264983).toBeLessThanOrEqual(1); expect(p.wcInterest).toBeGreaterThanOrEqual(1264983);
  });

  it('a longer repayment in whole years: 12 months more cuts 2027-28’s due to 3,42,858 and meets its lowest year; the fewest, 11, beside it', () => {
    // CONV3b: 12 months leave 4 L − 3,42,858 = 57,142 more owed at 2027-28's end, its interest 2.5/22 × 57,142 ÷ 2 = 3,246.7
    // more (2,53,247); the bank lends D less: D = 57,142 − 3/4 × (3,246.7 − D/12), so D = 54,707 ÷ (15/16) = 58,354.
    const p = withCmaLevers(M, { ...CMA_AS_TYPED, months: 12 }).figures.proj as Figures;
    expect([p.termLoans, p.tlInterest]).toEqual([2057142, 253247]); expect(Math.abs(p.bankWc - (8000000 - 58354))).toBeLessThanOrEqual(1);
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
    // Past nil the bank's borrowing becomes cash: 70 L cut to nil, the other 20 L in cash, and the interest saved: the average
    // borrowed falls 67.5 → 32.5, so 35 L × 2/15 = 4,66,666.67 less (4,33,334 paid, up to the rupee); taxed at the year's 25%
    // (1,91,667 on 7,66,666), 3,49,999 more profit kept, in cash.
    expect(e.bankWc).toBe(0); expect([e.wcInterest, e.tax]).toEqual([433334, 191667]); expect(e.cash).toBe(300000 + 2000000 + 349999);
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
  it('fresh, no promoters’ most: their loans, 11.5% more sales and the collateral; the current ratio and interest cover still miss', () => {
    const p = makeCmaPlan(M, 'fresh') as CmaPlan;
    expect(p.levers).toEqual({ quasi: 1, capital: 0, sales: 115, months: 0, collateral: 311112 });
    expect(p.works).toBe(false); expect(p.still).toEqual(['currentRatio', 'interestCover']);
  });

  it('fresh, the promoters able to bring 10 L: 4,83,637 of capital, then 8.7% more sales; the interest cover still misses', () => {
    // The interest cover needs 28,50,001 (above), past the 10 L. The least that meets what 10 L meets is the current ratio's,
    // 4,83,637 (above). Its cash for the loan 132 × 4,83,637 ÷ 684 = 93,333.6; the average then needs 3.75 L − 93,333.6 =
    // 2,81,666.4 from sales, ÷ 0.327467 L = 8.601%, past 8.6%, so 8.7%.
    const p = makeCmaPlan(M, 'fresh', { promotersMost: 1000000 }) as CmaPlan;
    expect(p.levers).toEqual({ quasi: 1, capital: 483637, sales: 87, months: 0, collateral: 0 });
    expect([p.works, p.still]).toEqual([false, ['interestCover']]);
  });

  it('renewal: 11.5% more sales and the collateral', () => {
    const p = makeCmaPlan(M, 'renewal') as CmaPlan;
    expect(p.levers).toEqual({ quasi: 0, capital: 0, sales: 115, months: 0, collateral: 311112 });
    expect(p.works).toBe(true);
  });

  it('keeps a lever the borrower holds and works the rest around it; says what still misses', () => {
    // Sales held: the longer repayment mends the lowest year (12 months, 11 the fewest) but not the average (above), nor the
    // interest cover, which a longer repayment only lowers.
    const p = makeCmaPlan(M, 'renewal', { held: { sales: 0 } }) as CmaPlan;
    expect(p.levers).toMatchObject({ sales: 0, months: 12, collateral: 311112 });
    expect([p.works, p.still, p.least]).toEqual([false, ['dscrAverage', 'interestCover'], { months: 11 }]);
  });
});

// Changed benchmarks (BEN1, D-UX-101), case M fresh, from the workings at the top: the current ratio 1.0472 meets 1.04,
// TOL/TNW 5.84 meets 6, the average DSCR 1.2222 meets 1.20, the lowest year's 1.1538 meets 1.15, the interest cover 1.0667 meets 1.05 and the security cover 1.1702
// meets 1.15, so none misses and the plan changes nothing. Stricter: debt-equity 1.2 misses 1.0 by 30 ÷ 1 − 25 = 5 lakh of
// net worth in 2026-27 (25 × (1.2 − 1) the second way); the fixed-asset cover 40 ÷ 24 misses 1.70 by 1.7 × 24 − 40 = 0.8
// lakh in 2026-27. The security cover at 1.25: 1.25 × 94 − 110 = 7.5 lakh in 2026-27 (2027-28: 125 − 119 = 6), a market
// value of 7,50,000 ÷ 0.9 = 8,33,333.33, 8,33,334 to the rupee.
describe('changed benchmarks on the CMA (BEN1)', () => {
  const loose = { currentRatio: 1.04, tolTnw: 6, dscrAverage: 1.2, dscrLowest: 1.15, interestCover: 1.05, securityCover: 1.15 };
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

describe('the plan’s interest rates and its check, case M (CONV3b, D-POL-73)', () => {
  const with_ = (k: 'wcInterest' | 'tlInterest', ids: YearId[], v: number): CmaInput =>
    ({ ...M, figures: Object.fromEntries(IDS.map((id) => [id, ids.includes(id) ? { ...M.figures[id], [k]: v } : M.figures[id]])) as Record<YearId, Figures> });

  it('each year’s own rate by hand: 9 ÷ (65 + 70)/2 = 2/15, 12.5 ÷ (70 + 80)/2 = 1/6, 2.5 ÷ (24 + 20)/2 = 5/44; none held', () => {
    expect(planRate(M, 'est', 'wc')).toBeCloseTo(2 / 15, 12);
    expect(planRate(M, 'proj', 'wc')).toBeCloseTo(1 / 6, 12);
    expect(planRate(M, 'proj', 'tl')).toBeCloseTo(5 / 44, 12);
    expect(cmaInterestHeld(M)).toEqual([]);
  });

  it('no interest typed in 2026-27: its rate is the latest audited year’s, 8.5 ÷ (60 + 65)/2 = 0.136', () => {
    expect(planRate(with_('wcInterest', ['est'], 0), 'est', 'wc')).toBeCloseTo(0.136, 12);
  });

  it('no year of the books pays bank interest: that interest is held as typed and said; the term loans’ still move', () => {
    const x = with_('wcInterest', IDS, 0);
    expect(cmaInterestHeld(x)).toEqual(['wc']);
    const y = withCmaLevers(x, { ...CMA_AS_TYPED, capital: 545455 });
    expect([y.figures.est?.wcInterest, y.figures.proj?.wcInterest, y.figures.est?.tlInterest]).toEqual([0, 0, 300000]);
    expect(leverCheck(x, y)).toBe(true);
  });

  it('the second computation turns away figures that do not follow the rule', () => {
    const y = withCmaLevers(M, { ...CMA_AS_TYPED, capital: 545455 });
    expect(leverCheck(M, y)).toBe(true);
    const bent = (k: keyof Figures, by: number): CmaInput => ({ ...y, figures: { ...y.figures, est: { ...(y.figures.est as Figures), [k]: (y.figures.est as Figures)[k] + by } } });
    expect(leverCheck(M, bent('wcInterest', 5))).toBe(false);
    expect(leverCheck(M, bent('wcInterest', -1))).toBe(false);
    expect(leverCheck(M, bent('reserves', 1))).toBe(false);
  });
});

describe('the return’s losses on a CMA typed in full (TAX1, the review’s MUST 2)', () => {
  it('a business loss with no year is asked, never dropped from the plan as nil', () => {
    const r = cma({ ...K, lossesBefore: { business: [{ fy: '', amount: 1000000 }] } });
    expect('needs' in r && r.needs).toContain('The year the business loss of 1000000 arose, before 2026-27');
  });
});
