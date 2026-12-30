/**
 * ELIG1: loan eligibility from income, on Rahul's norms (engine/data/eligibility.json, 27-11-2026). Rule 15: each figure
 * from outside the model and worked a second way: by hand below, and by the twin in tests/eligibility-twin.ts, which
 * imports nothing of the engine's but Rahul's norms, sums each month's value today in whole paise and exact fractions (not
 * the engine's closed forms) and tries every cut into tiers; tests/eligibility-twin.test.ts holds the engine to it. Every
 * case is fictional and model-worked until Rahul confirms. r = 8.5/1200 a month unless said; a(n) = (1 − (1+r)^−n) ÷ r.
 *
 * Public: the EMI of ₹10,00,000 at 10% a year over 20 years is ₹9,650.22 (the standard reducing-balance EMI's common
 * example, as lenders' EMI calculators show it); worked again, 1000000*(10/1200)*(1+10/1200)**240/((1+10/1200)**240-1) = 9650.2164.
 *
 * R1, Rahul's two applicants: A aged 50, business ₹12,00,000 a year; B aged 60, professional fees ₹9,00,000 a year; both
 * exit at 75; a home loan at 8.5%, no running EMIs, a 5% step-up asked, ₹2 crore wanted.
 *   A counts (75 − 50) × 12 = 300 months at ₹1,00,000; B (75 − 60) × 12 = 180 months at ₹75,000.
 *   Months 1–180: ₹1,75,000 counted, ₹21 lakh a year, over ₹15 lakh, so ₹50,000 kept: room ₹1,25,000.
 *   Months 181–300: ₹1,00,000, ₹12 lakh a year, so 40% kept, ₹40,000: room ₹60,000.
 *   One EMI: 1,25,000 × a(180) = 1,26,93,711.65 (over 300 months at the least room, 60,000 × a(300), it carries less)
 *     → ₹1,26,93,000, its EMI rounded up ₹1,24,993.
 *   Tiers: 1,26,93,711.65 + 60,000 × (a(300) − a(180)) = 1,26,93,711.65 + 13,58,332.61 = 1,40,52,044.26 → ₹1,40,52,000;
 *     they add ₹13,59,000, 10.71% of the one-EMI loan: 10% or more, so tiers are the answer.
 *   Equal principal (the twin, every tenure tried): 1,04,49,557.52 over 205 months → ₹1,04,49,000.
 *   Step-up 5% a year, the income taken to rise as much (the twin): 1,69,21,211.46 over 180 months → ₹1,69,21,000.
 *   ₹2 crore over 180 months: EMI ₹1,96,948 (the ceiling of 2e7 × r ÷ (1 − (1+r)^−180)); the income x with x − 50,000 ≥
 *     1,96,948 is ₹2,46,948, ₹71,948 more than ₹1,75,000.
 *
 * F4, four tiers: four applicants aged 30, 50, 57 and 64, each business ₹4,00,000 a year (₹33,333.33 a month); exits at
 *   months 540, 300, 216 and 132; a home loan runs 360 months at most. Rooms: 1–132 ₹83,333.33 (₹16 lakh a year, ₹50,000
 *   kept); 133–216 ₹60,000; 217–300 ₹40,000; 301–360 ₹20,000. The twin: one EMI 71,30,800.88 over 132 months → ₹71,30,000;
 *   tiers 92,90,296.76 → ₹92,90,000; equal principal 77,64,239.16 over 274 months → ₹77,64,000.
 *
 * S1, rent and future rent: aged 35, retiring at 60, salary ₹80,000 a month, rent ₹20,000 a month with municipal taxes
 *   ₹12,000 a year, letting the ₹50 lakh home they own and live in once they move to the new one, running EMIs ₹8,000.
 *   Counted 80,000 + (20,000 − 1,000) + 60% × 4% × 50,00,000 ÷ 12 = 80,000 + 19,000 + 10,000 = ₹1,09,000 (4%: Rahul,
 *   28-11-2026, D-POL-33); kept 40%, ₹43,600; room ₹57,400 for 300 months, then 29,000 − 11,600 − 8,000 = ₹9,400 to
 *   month 360. One EMI 57,400 × a(300) = 71,28,423.92 → ₹71,28,000; tiers 71,83,555.61 → ₹71,83,000: ₹55,000 more, under
 *   10%, so one EMI leads and the page offers the ₹55,000. Equal principal: 57,400 ÷ (1/300 + 0.085/12) = ₹55,10,400 → ₹55,10,000. Living away from their own home, the future rent counts nothing: ₹99,000
 *   counted, ₹51,400 of room, ₹63,83,000.
 *
 * B1, possession in 24 months: aged 40, retiring at 60 (240 months), salary ₹1,00,000, room ₹60,000 for months 25–240.
 *   Interest paid: 60,000 × a(216) = 66,26,484.73 → ₹66,26,000 (its interest, ₹46,934 a month, fits the room till then).
 *   Interest added: 66,26,484.73 ÷ (1+r)^24 = 55,93,883.19 → ₹55,93,000.
 *   No moratorium (asked, never assumed: Rahul, 08-12-2026): the EMIs start at once, 60,000 × a(240) = 69,13,850.39 →
 *   ₹69,13,000 (again month by month, Σ 60,000 ÷ (1+r)^k for k = 1 to 240); equal principal 60,000 × 240 ÷ (1 + 240r) =
 *   53,33,333.33 → ₹53,33,000. The loan a ready home gets on the same income.
 *
 * P74: aged 74, pension ₹60,000 a month, 9%: 12 months at ₹36,000: 36,000 × a(12) at 9/1200 = 4,11,656.86 → ₹4,11,000.
 * Edge: business ₹15,00,000 a year exactly: ₹1,25,000 a month, 40% kept is ₹50,000, the same as above the line.
 * ELIG2 (Rahul, EL-1 to EL-5, 28-11-2026). Today is 28-11-2026 where a date counts.
 * AB, Rahul's case: aged 45, a salary of ₹50,000 to 60 and a business of ₹15,00,000 a year to 75, running EMIs ₹25,000.
 *   Months 1–180: ₹1,75,000 counted, ₹50,000 kept, room ₹1,00,000; 181–360: ₹1,25,000 (₹15 lakh a year: 40% is ₹50,000),
 *   room ₹50,000. One EMI over 30 years holds to ₹50,000: 50,000 × a(360) = 65,02,682.17; over 15 it carries 1,00,000 ×
 *   a(180) = 1,01,54,969.32 → ₹1,01,54,000. Tiers 50,000 × (a(180) + a(360)) = 1,15,80,166.83 → ₹1,15,80,000. Equal principal
 *   (the twin) 85,79,823.70 over 219 months → ₹85,79,000.
 * ADD, interest added back: aged 40, a business of ₹12,00,000 a year; a loan of ₹10,00,000 opened April 2024, 60 EMIs of
 *   ₹21,248 to April 2029 (10% a year, rounded up), its balance today ₹5,45,324 (31 EMIs paid), in the books. The rate the
 *   terms imply, by Newton: 10.0019% a year. FY 2025-26 holds its EMIs 12 to 23; their interest, 12 EMIs less the fall in
 *   the balance run back from today's: 2,54,976 − 1,77,777.84 = ₹77,198.16 (the twin, by halves for the rate: the same). Counted
 *   1,00,000 + 77,198.16 ÷ 12 = 1,06,433.18 (₹12.77 lakh a year: 40% kept, 42,573.27); room 63,859.91 − 21,248 = 42,611.91
 *   for the 29 months the loan runs, then 63,859.91. The twin: one EMI 55,41,833.91, tiers 77,49,959.41, equal principal
 *   43,21,207.59. Half the EMI paid (₹10,624): half the interest, 38,599.08, added back; the twin 66,72,526.26, 77,76,589.00,
 *   52,02,857.32.
 * DOB: born 15-06-1966, a business of ₹12,00,000 a year: to 75, June 2041, 175 months from December 2026; room ₹60,000;
 *   60,000 × a(175) = 60,07,573.28 → ₹60,07,000; equal principal (the twin) 46,88,372.09.
 * Salary parts: ₹1,00,000 less deductions ₹10,000, variable pay ₹5,000, a bonus of ₹1,20,000 a year in each of three
 *   years (₹10,000 a month), half of each counted (ELIG-BOOST): 90,000 + 2,500 + 5,000 = ₹97,500; 40% kept, room ₹58,500 to
 *   60 (240 months); 58,500 × a(240) = 67,41,004.13; equal principal 58,500 ÷ (1/240 + 8.5/1200) = ₹52,00,000.
 * Two years of profit: ₹12 lakh, depreciation ₹1 lakh, tax ₹2 lakh (₹11 lakh) after ₹10 lakh, ₹1 lakh, ₹1.5 lakh (₹9.5
 *   lakh): it rose, so their mean, ₹10.25 lakh, ₹85,416.67 a month, room 51,250 × a(360) = 66,65,249.22; it fell (the years
 *   swapped): the latest, ₹9.5 lakh, room 47,500 × a(360) = 61,77,548.06. Equal principal (the twin) 51,97,183.10, 48,16,901.41.
 * The asset's limit at a 10% margin: ₹25 lakh, 90% (RBI to ₹30 lakh) ₹22.5 lakh; ₹35 lakh, the margin's ₹31.5 lakh above
 *   ₹30 lakh, the 80% band's ₹28 lakh below it, so ₹30 lakh; ₹1 crore, 80% capped at ₹75 lakh; ₹2 crore, 75%, ₹1.5 crore.
 *   An improvement has no band: ₹1.8 crore. A plot of ₹10 lakh and a building of ₹20 lakh: 90% of ₹30 lakh, ₹27 lakh.
 * LRD: rent ₹5,00,000 a month less taxes ₹6,00,000 a year, ₹4,50,000; 85% of it (assumed), room ₹3,82,500 for the 120
 *   months left, at 9.5%: 3,82,500 × a(120) = 2,95,60,063.36; at 70% asked, 3,15,000 × a(120) = 2,43,43,581.59. Equal
 *   principal (the twin) 2,35,38,461.54 and 1,93,84,615.38.
 * Vehicle at 9.5%, aged 30 retiring at 58, salary ₹60,000: room ₹36,000 for 84 months: one EMI 36,000 × a(84) =
 *   22,02,645.64; with 20% left to the end, 22,02,645.64 ÷ (1 − 0.2 × (1+r)^−84) = 24,55,909.82; the twin: equal principal
 *   18,16,216.22, step-up 5% 25,15,284.89, step-down 5% 19,35,083.95.
 * Mortgage at 10%, aged 50, a business of ₹12 lakh: room ₹60,000 for 180 months: 60,000 × a(180) = 55,83,446.33; interest
 *   only, ₹20 lakh to be repaid from a sum at the end: its interest ₹16,667 fits, so the ₹20 lakh sets it.
 * No-cost EMI: ₹60,000 over 6 months at 15%: EMIs ₹10,000; what they repay, 10,000 × a(6) = ₹57,460.10, so the seller's
 *   discount is the interest, each month's to the paisa as the card's statement shows it: ₹2,539.91 (exact, ₹2,539.90);
 *   on a card, GST 18% of each month's, to the paisa: ₹457.19 (exact, ₹457.18); with a ₹199 fee, ₹656.19; the rate at
 *   which ₹10,000 and each month's GST repay ₹59,801, by Newton: 3.759% a year (the twin, by halves: the same).
 * Another rate: R1's ₹1,26,93,000 over 180 months, EMI ₹1,32,544 at 9.5% (over its room) and ₹1,17,666 at 7.5%.
 * Ends: aged 30, retiring at 58, salary ₹60,000, running EMIs ₹20,000 of which ₹12,000 ends after 18 months, a vehicle
 *   loan (84 months) at 9.5%: room ₹16,000 for months 1–18, ₹28,000 after. The twin: one EMI 9,78,953.62 → ₹9,78,000;
 *   tiers 15,12,590.89 → ₹15,12,000, 54.6% more.
 * G1, Rahul's case of 01-12-2026 (ELIG5), the rupees fictional: a government employee born 15-05-1970, retiring at 60
 *   under the old pension scheme; salary ₹1,50,000 less ₹30,000 deductions; basic + DA ₹1,00,000, so a pension of ₹50,000
 *   from the month after retirement to 75; owns and lives in a home and will let the ₹2 crore home bought: future rent 60% of
 *   4% of ₹2 crore a year, ₹40,000 a month; 8.5%, today 01-12-2026. The salary counts months 1–41 (to May 2030), the pension
 *   42–221 (to May 2045, age 75). Months 1–41: ₹1,60,000 counted, over ₹15 lakh a year, ₹50,000 kept: room ₹1,10,000.
 *   Months 42–221: ₹90,000, under it, 40% kept, ₹36,000: room ₹54,000. Part repaid at retirement, half (Rahul's 50%):
 *   the pension's EMI 54,000 over 180 months carries 54,000 × a(180) = 54,000 × 101.549693 = 54,83,683.43, half the
 *   balance at retirement, so that balance is 1,09,67,366.87; today 1,10,000 × a(41) + (1+r)^−41 × 1,09,67,366.87 =
 *   1,10,000 × 35.475113 + 0.748718 × 1,09,67,366.87 = 1,21,13,726.87 → ₹1,21,13,000. On it, EMI ₹1,10,000 for 41 months
 *   leaves 1,09,66,396.04 (each month's interest unrounded; the engine's, to the rupee, ₹1,09,66,395); half, ₹54,83,198,
 *   repaid then; the rest at 53,995.22 a month, rounded up ₹53,996, inside ₹54,000. Tiers carry ₹80,07,000; the one EMI
 *   ₹60,21,000. With benefits of only ₹20 lakh the balance at retirement is held to ₹40 lakh and the way carries
 *   1,10,000 × 35.475113 + 0.748718 × 40,00,000 = 68,97,134.26, under the tiers, so tiers lead.
 * ELIG9, the pension loan (Rahul, D-POL-55; today 06-12-2026, 10%, r = 10/1200, a(120) = 75.671163, a(150) = 85.440886):
 *   PL, born 01-06-1964, a guaranteed pension of ₹60,000 a month before tax, the loan to end by 75 (June 2039, 150 months
 *   on), 10 years asked. ₹7,20,000 a year: under the rebate's ₹12 lakh after the ₹75,000 standard deduction, so no tax.
 *   Ours kept on the gross: 40% (₹7.2 lakh a year, under ₹15 lakh), ₹24,000; room ₹36,000. 36,000 × a(120) =
 *   27,24,161.88 → ₹27,24,000. 20 years asked: the exit holds it to 150 months, 36,000 × a(150) = 30,75,871.88 → ₹30,75,000.
 *   Own take-home ₹30,000: room ₹30,000, 30,000 × a(120) = 22,70,134.90 → ₹22,70,000. ₹40 lakh wanted: EMI ₹52,861 (the
 *   ceiling of 40,00,000 ÷ a(120)); the gross g with 60% of g ≥ 52,861 is ₹88,101.67 (₹10.57 lakh a year, still no tax),
 *   ₹88,102 rounded up, ₹28,102 more. A running EMI of ₹8,000 to May 2029 (29 months, January 2027 to May 2029): one EMI
 *   28,000 × a(120) = 21,18,792.57 → ₹21,18,000; stepping up when it ends 28,000 × a(120) + 8,000 × (a(120) − a(29)) =
 *   25,18,822.40 → ₹25,18,000. PLT, a pension of ₹1,60,000 taxed at 20% as typed: ₹19.2 lakh a year, over ₹15 lakh, so
 *   ₹50,000 kept; after tax ₹1,28,000, room ₹78,000, 78,000 × a(120) = 59,02,350.74 → ₹59,02,000.
 */
import { describe, expect, it } from 'vitest';
import { inScale, scaleOf } from '../site/src/money';
import { TAKE_HOME, TIERS, askedPlans, eligibility, otherPeriod, wayRows, type EligInput } from '../engine/eligibility';
import { checkEligibility, checkedEligibility } from '../engine/eligibility-check';
import { eligRead } from '../engine/elig-officer';
import { numbersIn, paperReads } from './elig-reads';
import { lakhCrore, principalFromEmi } from '../engine/util';

// ELIG2's new facts, set so the ELIG1 figures stand: a salary's deductions nil and no variable pay or bonus; a profit's
// depreciation and tax nil; a ready home worth ₹5 crore at a 20% margin, not let (its limit, RBI's 75%, ₹3.75 crore, binds none).
const SAL = { deductions: 0, hasVariable: false, hasBonus: false };
const BIZ = { depreciation: 0, all3: true };
/** No tax in the last ITR (ELIG6c), so no share of it on the incomes. */
const NIL = { tax: 0 };
const READY = { purpose: 'ready' as const, letting: false, asset: { value: 50000000, marginPct: 20 } };
const TODAY = '2026-11-28';
const R1: EligInput = { loan: 'home', ...READY, applicants: [{ age: 50, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }, { age: 60, incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, ...BIZ }], itr: NIL }],
  running: 0, ratePct: 8.5, wanted: 20000000, stepPct: 5 };
const F4: EligInput = { loan: 'home', ...READY, applicants: [30, 50, 57, 64].map((age) => ({ age, incomes: [{ kind: 'business' as const, verifiable: true, continuous: true, amount: 400000, ...BIZ }], itr: NIL })), running: 0, ratePct: 8.5 };
const S1: EligInput = { loan: 'home', ...READY, letting: true, letValue: 5000000, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 80000, ...SAL }, { kind: 'rent', verifiable: true, continuous: true, amount: 20000, taxes: 12000, upkeep: 0 }] }],
  home: 'own-live', running: 8000, ratePct: 8.5, wanted: 6000000 };
const B1 = (interest: 'paid' | 'added'): EligInput => ({ loan: 'home', ...READY, purpose: 'under-construction', applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, ...SAL }] }], running: 0, ratePct: 8.5, build: { months: 24, moratorium: true, interest } });
/** EL-13: three salaries to 60, the eldest's stopping in 9 years; F5, F4 with a running EMI of ₹20,000 to November 2031. */
const T3: EligInput = { loan: 'home', ...READY, joint: true, applicants: [35, 40, 51].map((age) => ({ profile: 'salaried' as const, age, retireAge: 60, incomes: [{ kind: 'salary' as const, verifiable: true, continuous: true, amount: 50000, ...SAL }] })), running: 0, anyRunning: false, ratePct: 8.5 };
const F5: EligInput = { ...F4, running: undefined, today: TODAY, joint: true, anyRunning: true, loans: [{ emi: 20000, ends: '2031-11', who: 1, pays: 'all', inBooks: false }] };
const ENDS: EligInput = { loan: 'vehicle', asset: { value: 2000000, marginPct: 10 }, applicants: [{ age: 30, retireAge: 58, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 60000, ...SAL }] }], running: 20000, ends: [{ emi: 12000, monthsLeft: 18 }], ratePct: 9.5 };

const largest = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return Object.fromEntries(Object.entries(e.ways).map(([k, w]) => [k, w!.largest])); };

describe('ELIG1 eligibility, on ELIG2’s facts', () => {
  it('a room of ₹9,650.22 at 10% over 20 years carries ₹10,00,000 (public example)', () => {
    expect(principalFromEmi(9650.2164507, 10, 240)).toBeCloseTo(1000000, 0);
  });

  it('R1, Rahul’s two applicants: 15 years on both incomes, then 10 on the younger’s', () => {
    const e = checkedEligibility(R1);
    expect(e.check.notes).toEqual([]);
    expect(e.provisional).toBe(false);
    expect(e.counted).toBe(175000);
    expect(e.keep).toBe(50000);
    expect(e.room).toBe(125000);
    expect(e.horizon).toMatchObject({ months: 300, sets: 'exit' });
    expect(e.ways.emi).toMatchObject({ largest: 12693000, instalments: 180, first: 124993 });
    expect(e.ways.emi!.worth).toBeCloseTo(12693711.65, 1);
    const t = e.ways.tiered!;
    expect(t.largest).toBe(14052000);
    expect(t.worth).toBeCloseTo(14052044.26, 1);
    expect(t.tiers.map((x) => [x.from, x.to, x.room, x.who])).toEqual([[1, 180, 125000, [1, 2]], [181, 300, 60000, [1]]]);
    expect(t.tiers[0].value).toBeCloseTo(12693711.65, 1);
    expect(t.tiers[1].value).toBeCloseTo(1358332.61, 1);
    expect(t.tiers[0].first).toBe(125000);
    expect(e.ways.principal).toMatchObject({ largest: 10449000, instalments: 205 });
    expect(e.ways.step).toMatchObject({ largest: 16921000, instalments: 180 });
    expect(e.more).toBe(1359000);
    expect(e.morePct).toBeCloseTo(10.707, 2);
    expect(e.main).toBe('tiered');
    expect(e.split).toEqual({ keep: 50000, running: 0, emi: 125000, left: 0, income: 175000, keepBy: 'most' });
    expect(e.foir).toBeCloseTo((125000 / 175000) * 100, 6); // the EMI against the income counted, 71.43%
    expect(e.wanted).toMatchObject({ fits: false, emi: 196948, months: 180, need: 196948, incomeNeeded: 246948, more: 71948, income: 175000 });
  });

  it('F4: four applicants make four tiers, and the tiers lead', () => {
    const e = checkedEligibility(F4);
    expect(e.check.notes).toEqual([]);
    const t = e.ways.tiered!;
    expect(t.tiers).toHaveLength(TIERS.most);
    expect(t.tiers.map((x) => [x.from, x.to])).toEqual([[1, 132], [133, 216], [217, 300], [301, 360]]);
    expect(t.tiers.map((x) => Math.round(x.room * 100) / 100)).toEqual([83333.33, 60000, 40000, 20000]);
    expect(largest(F4)).toEqual({ emi: 7130000, tiered: 9290000, principal: 7764000 });
    expect(e.main).toBe('tiered');
  });

  it('F4: the loan wanted in the tiers, the schedule\'s presets (UX-22.10)', () => {
    // Hand-worked (node, closed form at 8.5%, v = 1/(1 + r)): the later tiers at their room, 60,000 × a(84) × v^132 +
    // 40,000 × a(84) × v^216 + 20,000 × a(60) × v^300, leave 80,00,000 for tier 1's 132 instalments: 68,254.42, up to the
    // rupee 68,255; 30,00,000 leaves 9,822.46, so 9,823. The least interest holds tier 1 at its room (83,333) and shares the
    // rest 3 : 2 : 1 by the rooms: k = 0.402514, so 24,151, 16,101 and 8,051 up to the rupee.
    const e = checkedEligibility({ ...F4, wanted: 8000000 });
    expect(e.check.notes).toEqual([]);
    const a = e.wanted!.aims!;
    expect(a.firstLow!.tiers.map((t) => [t.from, t.to, t.emi, t.room])).toEqual([[1, 132, 68255, 83333], [133, 216, 60000, 60000], [217, 300, 40000, 40000], [301, 360, 20000, 20000]]);
    expect(a.leastInterest!.tiers.map((t) => t.emi)).toEqual([83333, 24151, 16101, 8051]);
    expect(a.leastInterest!.interest).toBeLessThan(a.firstLow!.interest);
    expect(a.firstLow!.vsEmi).toBe(a.firstLow!.interest - e.wanted!.interest);
    // ELIG15: a first EMI below the month's interest grows the balance, said with its months. Hand-worked (node): 30,00,000
    // at 8.5% owes 21,250 in month 1, over the 9,823 paid, and the gap widens as the balance grows; after 132 months it is
    // 54,82,478, whose month's interest, 38,834, is under tier 2's 60,000: so months 1 to 132 grow, and none after.
    const low = checkedEligibility({ ...F4, wanted: 3000000 });
    expect([low.check.notes, low.wanted!.aims!.firstLow!.first, low.wanted!.aims!.firstLow!.grows]).toEqual([[], 9823, { from: 1, to: 132, months: 132 }]);
    expect(askedPlans(low, 'first')!.pick.grows).toEqual({ from: 1, to: 132, months: 132 });
    // 80,00,000's first EMI, 68,255, is over its month's interest (56,667): it never grows.
    expect(a.firstLow!.grows).toBeUndefined();
    // Over the tiers' loan, or with a lump sum planned, no presets.
    expect(checkedEligibility({ ...F4, wanted: 9300000 }).wanted!.aims).toBeUndefined();
    // EL-21 (Rahul, 08-12-2026): the answer follows what matters most; a pick among these plans, no new figure. One EMI
    // first; the lowest first EMI (68,255) is said to cost the most interest; the pick of none is one EMI, as before.
    const p = askedPlans(e)!;
    expect(p.plans.map((x) => [x.key, x.first, x.interest])).toEqual([['emi', e.wanted!.emi, e.wanted!.interest], ['leastInterest', 83333, a.leastInterest!.interest], ['firstLow', 68255, a.firstLow!.interest]]);
    expect([p.pick.key, askedPlans(e, 'loan')!.pick.key, askedPlans(e, 'first')!.pick.key]).toEqual(['emi', 'emi', p.plans.find((x) => x.lowest)!.key]);
    const least = askedPlans(e, 'interest')!.pick;
    expect(p.plans.every((x) => x.interest >= least.interest)).toBe(true);
    expect([least.least, p.plans.filter((x) => x.most).length, p.plans.find((x) => x.most)!.interest]).toEqual([true, 1, Math.max(...p.plans.map((x) => x.interest))]);
    expect(p.plans.find((x) => x.key === 'firstLow')!.months).toBe(360);
    // No loan asked, or one the income does not carry: no plans to pick from.
    expect(askedPlans(checkedEligibility(F4))).toBeUndefined();
    expect(askedPlans(checkedEligibility({ ...F4, wanted: 990000000 }))).toBeUndefined();
    // The pick changes no figure.
    expect(checkedEligibility({ ...F4, wanted: 8000000, matters: 'first' })).toEqual(e);
  });

  it('S1: rent less its municipal taxes, future rent at 60% of 4%, living in a home they own or not (ELIG23 point 5)', () => {
    const e = checkedEligibility(S1);
    expect(e.check.notes).toEqual([]);
    expect(e.lines.map((l) => Math.round(l.counted * 100) / 100)).toEqual([80000, 19000, 10000]);
    expect(e.counted).toBe(109000);
    expect(e.keep).toBeCloseTo(43600, 6);
    expect(e.room).toBeCloseTo(57400, 6);
    expect(largest(S1)).toEqual({ emi: 7128000, tiered: 7183000, principal: 5510000 });
    expect(e.main).toBe('emi');
    expect(e.more).toBe(55000);
    expect(e.wanted).toMatchObject({ fits: true, emi: 48314 });
    expect(e.rentNeedsHome).toBeUndefined();
    // ELIG23 point 5: away from the home they own, the future rent still counts (80,000 + 19,000 + 10,000), and the
    // page is told to ask for the home's proof.
    const away = checkedEligibility({ ...S1, home: 'own-away', wanted: undefined });
    expect(away.check.notes).toEqual([]);
    expect(away.lines).toHaveLength(3);
    expect(away.counted).toBe(109000);
    expect(away.ways.emi!.largest).toBe(7128000);
    expect(away.rentNeedsHome).toBe(true);
  });

  it('B1: no instalment till possession; interest paid keeps the loan whole, added it shrinks it', () => {
    expect(largest(B1('paid'))).toEqual({ emi: 6626000, principal: 5122000 });
    expect(largest(B1('added'))).toEqual({ emi: 5593000, principal: 4324000 });
    const added = checkedEligibility(B1('added')).ways.emi!;
    expect(added.atPossession).toBeCloseTo(6626484.73, 1);
    expect(added.tiers[0]).toMatchObject({ from: 25, to: 240 });
    expect(added.schedule.rows.slice(0, 24).every((r) => r.paid === 0)).toBe(true);
  });

  it('B1: the moratorium is asked, never assumed; with none the EMIs start at once and the interest till then is not asked', async () => {
    const { questions } = await import('../engine/eligibility');
    const { working } = await import('../site/src/eligibility/words');
    const none = { ...B1('paid'), build: { months: 24, moratorium: false } };
    expect(largest(none)).toEqual({ emi: 6913000, principal: 5333000 });
    const e = checkedEligibility(none), w = e.ways.emi!;
    expect([e.hold, w.tiers[0].from, w.tiers[0].to, w.schedule.added]).toEqual([0, 1, 240, 0]);
    expect(w.schedule.rows[0].paid).toBeGreaterThan(0);
    // The loan a ready home gets on the same income; an interest answered earlier is kept and not read.
    expect(largest({ ...none, purpose: 'ready', build: undefined })).toEqual(largest(none));
    expect(largest({ ...none, build: { months: 24, moratorium: false, interest: 'added' } })).toEqual(largest(none));
    // Not said: nothing is sized, and the interest's answer never stands for it.
    for (const build of [{ months: 24 }, { months: 24, interest: 'paid' as const }, { months: 24, moratorium: true }]) {
      const open = eligibility({ ...none, build });
      expect([open.missing, open.ways]).toEqual([['build'], {}]);
    }
    const asked = (build: EligInput['build']) => questions({ ...none, build }).find((s) => s.id === 'purpose')!.questions.map((q) => q.id + (q.answered ? '' : '?')).join(' ');
    expect(asked({})).toBe('purpose ready? moratorium?');
    expect(asked({ months: 24, interest: 'paid' })).toBe('purpose ready moratorium?');
    expect(asked({ months: 24, moratorium: true })).toBe('purpose ready moratorium interest?');
    expect(asked({ months: 24, moratorium: false, interest: 'paid' })).toBe('purpose ready moratorium');
    // Possession still dates the rent of a home to be let: from month 25, wait or no wait.
    const let_ = (moratorium: boolean) => checkedEligibility({ ...none, home: 'own-live', letting: true, letValue: 6000000, build: { months: 24, moratorium, interest: 'paid' } });
    for (const m of [true, false]) { const x = let_(m); expect(x.check.notes).toEqual([]); expect(x.lines.find((l) => l.kind === 'future')!.from).toBe(25); }
    expect(working(none, e, 'home loan').join(' ')).toContain('No moratorium: the EMIs start in the month after the loan, 24 months before possession.');
  });

  it('the take-home floor: 40% up to ₹15 lakh per year, ₹50,000 per month above; the line meets itself', () => {
    const at = (amount: number) => checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 40, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5 });
    expect(at(1500000).keep).toBeCloseTo(50000, 6);
    expect(at(1500012).keep).toBe(TAKE_HOME.aboveMonth);
    expect(at(1200000).keep).toBeCloseTo(40000, 6);
    expect(at(1500000).ways.emi!.largest).toBe(9754000);
  });

  it('a running loan that ends raises the room after it: tiers at its end carry that, an option (EL-9)', () => {
    const e = checkedEligibility(ENDS);
    expect(e.check.notes).toEqual([]);
    expect(e.stretches.map((x) => [x.from, x.to, x.room])).toEqual([[1, 18, 16000], [19, 84, 28000]]);
    // One applicant, no income stops inside the loan: no tiers by exit age. Tiers at the loan's end add 54.6% to one EMI,
    // 10% or more, so they are recommended; the answer still leads with one EMI (Rahul, 01-12-2026).
    expect(largest(ENDS)).toMatchObject({ emi: 978000, ends: 1512000 });
    expect(e.main).toBe('emi');
    expect(e.ends).toMatchObject({ against: 'emi', more: 534000, recommended: true, freed: [{ emi: 12000, month: 19 }] });
  });

  it('extremes: the last year before 75, past 75, no room, cash alone, a rate of 0, ₹500 crore per year', () => {
    expect(largest({ loan: 'home', ...READY, applicants: [{ age: 74, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000, all3: true }], itr: NIL }], running: 0, ratePct: 9 })).toMatchObject({ emi: 411000 });
    expect(checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 75, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000, all3: true }], itr: NIL }], running: 0, ratePct: 9 }).noTenure).toBe(true);
    const full = checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 30, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 50000, ...SAL }] }], running: 30000, ratePct: 9 });
    expect([full.noRoom, full.ways]).toEqual([true, {}]);
    const cash = checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 40, incomes: [{ kind: 'cash', amount: 500000 }] }], running: 0, ratePct: 8.5 });
    expect([cash.nothingCounts, cash.ways]).toEqual([true, {}]);
    // At 0% a ₹30,000 room carries 30,000 × 60 = ₹18,00,000 over a personal loan's 5 years (a personal loan has no equal
    // principal way, EL-1).
    expect(largest({ loan: 'personal', applicants: [{ age: 30, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 50000, ...SAL }] }], running: 0, ratePct: 0 })).toEqual({ emi: 1800000 });
    const huge = checkedEligibility({ loan: 'home', ...READY, asset: { value: 1e12, marginPct: 20 }, applicants: [{ age: 25, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 500000000, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5 });
    expect(huge.check.notes).toEqual([]);
    expect(huge.ways.emi!.largest).toBeGreaterThan(5e9);
  });

  it('never defaults a missing fact: each is asked, and the result stays provisional', () => {
    const base = { loan: 'home' as const, ...READY, running: 0, ratePct: 8.5 };
    const sal = { kind: 'salary' as const, verifiable: true, continuous: true, amount: 80000, ...SAL };
    const noRetire = eligibility({ ...base, applicants: [{ age: 35, incomes: [sal] }] });
    expect([noRetire.missing, noRetire.provisional, noRetire.ways]).toEqual([['retire'], true, {}]);
    const noTaxes = checkedEligibility({ ...base, applicants: [{ age: 35, retireAge: 60, incomes: [sal, { kind: 'rent', verifiable: true, continuous: true, amount: 20000 }] }] });
    // EL-28 point 4 (Rahul, 08-12-2026): a rent's municipal taxes and maintenance left blank are a stated nil, said under the box.
    expect(noTaxes.missing).toEqual([]);
    expect(noTaxes.lines[1].out).toBeUndefined();
    expect(noTaxes.lines[1].counted).toBeGreaterThan(0);
    expect(noTaxes.assumed).toContain('rentNil');
    expect(noTaxes.check.notes).toEqual([]);
    const miss = (i: Partial<EligInput>, a: Partial<EligInput['applicants'][number]> = {}) => eligibility({ ...base, applicants: [{ age: 35, retireAge: 60, incomes: [sal], ...a }], ...i }).missing;
    // ELIG23 point 5: the home they live in no longer gates the future rent; it is asked, optional.
    expect(miss({ letting: true, letValue: 5000000 })).toEqual([]);
    expect(miss({ letting: true, home: 'own-live' })).toEqual(['letValue']);
    expect(miss({ letting: undefined })).toEqual(['let']);
    expect(miss({ running: undefined })).toEqual(['running']);
    // ELIG23 point 11: a blank rate is filled from eligibility.json's home rate, 8.38%, and said as assumed. By hand, month
    // by month: ₹48,000 room × Σ 1/(1 + 8.38/1200)^k over 300 months = ₹60,21,402, so ₹60,21,000.
    const filled = checkedEligibility({ ...base, ratePct: undefined, applicants: [{ age: 35, retireAge: 60, incomes: [sal] }] });
    let pv = 0;
    for (let k = 1; k <= 300; k++) pv += 48000 / Math.pow(1 + 8.38 / 1200, k);
    expect([filled.check.notes, filled.missing, filled.rate?.pct, filled.rate?.typed, filled.assumed.includes('rateFill')]).toEqual([[], [], 8.38, false, true]);
    expect([filled.ways.emi!.room, filled.ways.emi!.largest]).toEqual([48000, Math.floor(pv / 1000) * 1000]);
    expect(Math.floor(pv)).toBe(6021402);
    expect(miss({}, { age: undefined })).toEqual(['age']);
    expect(miss({ purpose: 'under-construction', build: { months: 24 } })).toEqual(['build']);
    expect(miss({ purpose: undefined })).toEqual(['purpose']);
    expect(miss({ asset: { marginPct: 20 } })).toEqual(['value']);
    expect(miss({ asset: { value: 5000000 } })).toEqual(['margin']);
    expect(miss({ purpose: 'plot-build', build: { months: 12, moratorium: true, interest: 'paid' }, asset: { value: 5000000, marginPct: 20 } })).toEqual(['plot']);
    expect(miss({}, { incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 80000 }] })).toEqual(['deductions', 'variable', 'bonus']);
    expect(miss({}, { incomes: [{ ...sal, hasVariable: true }] })).toEqual(['variable']);
    expect(miss({}, { incomes: [{ ...sal, hasBonus: true, bonus: { all3: true } }] })).toEqual(['bonus']);
    // ELIG23 point 4: the two ticks are optional and gate nothing; a stream with them blank or off asks its figures all the same.
    expect(miss({}, { incomes: [{ kind: 'business', amount: 1200000 }] })).toEqual(['depreciation', 'itr']);
    expect(miss({}, { incomes: [{ kind: 'business', verifiable: true, amount: 1200000 }] })).toEqual(['depreciation', 'itr']);
    expect(miss({}, { incomes: [{ kind: 'business', verifiable: true, continuous: false, amount: 1200000 }] })).toEqual(['depreciation', 'itr']);
    expect(miss({}, { incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, all3: true }] })).toEqual(['depreciation', 'itr']);
    expect(miss({}, { incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: { tax: 50000 } })).toEqual(['itr']);
    expect(miss({}, { incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ, prior: { profit: 1000000 } }], itr: NIL })).toEqual(['prior']);
    expect(miss({ running: undefined, anyRunning: true })).toEqual(['loans']);
    expect(miss({ running: undefined, anyRunning: true, today: TODAY, loans: [{ emi: 10000, ends: '2030-03', pays: 'part' }] })).toEqual(['part']);
    const biz = { profile: 'business' as const, incomes: [{ kind: 'business' as const, verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL };
    // ELIG23 point 7: whether its interest is in the books, blank, adds nothing back, said as assumed (`runningBooks`).
    expect(miss({ running: undefined, anyRunning: true, today: TODAY, loans: [{ emi: 10000, ends: '2030-03', pays: 'all' }] }, biz)).toEqual([]);
    expect(eligibility({ ...base, running: undefined, anyRunning: true, today: TODAY, loans: [{ emi: 10000, ends: '2030-03', pays: 'all' }], applicants: [{ age: 35, retireAge: 60, ...biz }] }).assumed).toContain('runningBooks');
    expect(miss({ running: undefined, anyRunning: true, today: TODAY, loans: [{ emi: 1000, ends: '2030-03', pays: 'all', inBooks: true, amount: 100000, balance: 50000, opened: '2025-03' }] }, biz)).toEqual(['terms']);
    expect(eligibility({ loan: 'mortgage', applicants: [], ratePct: 9 }).missing[0]).toBe('forWhom');
    expect(eligibility({ loan: 'lrd', applicants: [], ratePct: 9 }).missing.slice(0, 3)).toEqual(['leaseRent', 'leaseTaxes', 'leaseLeft']);
    expect(eligibility({ loan: 'nce', applicants: [], noCost: {} }).missing).toEqual(['price', 'months', 'card', 'fee', 'rate']);
  });

  it('the check withholds a figure that a second route does not give', () => {
    const e = eligibility(R1);
    const tamper = (f: (x: typeof e) => void) => { const x = structuredClone(e); f(x); return checkEligibility(R1, x).ok; };
    expect(checkEligibility(R1, e).ok).toBe(true);
    expect(tamper((x) => { x.ways.tiered!.largest += 5000; })).toBe(false);
    expect(tamper((x) => { x.ways.tiered!.tiers[1].value! += 10; })).toBe(false);
    expect(tamper((x) => { x.ways.emi!.worth += 10; })).toBe(false);
    expect(tamper((x) => { x.room! += 1; })).toBe(false);
    expect(tamper((x) => { x.split!.left += 1; })).toBe(false);
    expect(tamper((x) => { x.wanted!.incomeNeeded += 1; })).toBe(false);
    expect(tamper((x) => { x.main = 'emi'; })).toBe(false);
  });

  it('a random sweep: every case agrees with its own second computation', () => {
    const kinds = ['salary', 'director', 'business', 'profession', 'share', 'pension', 'rent', 'farm', 'interest', 'cash', 'other'] as const;
    const loans = ['home', 'property', 'vehicle', 'personal', 'mortgage', 'consumer', 'lrd'] as const;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 280; k++) {
      const loan = loans[k % loans.length];
      const applicants = Array.from({ length: 1 + (k % 4) }, (_, j) => {
        const kind = kinds[(k + j) % kinds.length], amount = Math.round(rnd() * 3e6) + 5000;
        // EL-21: a rent's maintenance and a salary's deductions without the tax, by the case's number (no draw). D-POL-63: an earlier
        // year is given by its profit, its ITR the applicant's.
        const raw = { kind, amount, upkeep: ((k + j) % 5) * 3000, taxIn: (k + j) % 3 !== 0, taxes: Math.round(rnd() * 20000), deductions: Math.round(rnd() * amount * 0.3), hasVariable: rnd() < 0.3, variable: Math.round(rnd() * 20000),
          hasBonus: rnd() < 0.3, bonus: { all3: rnd() < 0.5, amount: Math.round(rnd() * 3e5) }, depreciation: Math.round(rnd() * 2e5), all3: rnd() < 0.8,
          hasP: rnd() < 0.4, prior: { profit: Math.round(rnd() * 3e6), depreciation: Math.round(rnd() * 2e5) }, itrPrior: { tax: Math.round(rnd() * 3e5), total: Math.round(rnd() * 4e6) + 1 } };
        const { hasP, itrPrior, prior, ...rest } = raw, line = hasP ? { ...rest, prior } : rest;
        const itr = { tax: Math.round(rnd() * 3e5), total: Math.round(rnd() * 4e6) + 1 };
        const dob = `${1955 + Math.floor(rnd() * 48)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-15`;
        return { ...(j % 2 ? { dob } : { age: 21 + Math.floor(rnd() * 54) }), retireAge: 58 + (j % 3) * 2, profile: kind === 'business' ? 'business' as const : kind === 'profession' ? 'professional' as const : 'salaried' as const, incomes: [line], itr, ...(hasP ? { itrPrior } : {}) };
      });
      const terms = k % 4 === 0 ? { anyRunning: true, loans: [{ who: 1, emi: 15000, ends: '2031-06', pays: k % 8 ? 'all' as const : 'part' as const, part: 6000, inBooks: true, amount: 800000, balance: 500000, opened: '2023-07' }] } : { running: Math.round(rnd() * 6e4) };
      const i: EligInput = { loan, today: TODAY, applicants, ...terms, ratePct: 6 + Math.round(rnd() * 100) / 10, home: k % 3 ? 'own-live' : 'none', forWhom: 'own',
        asset: { value: Math.round(rnd() * 2e8) + 1e5, marginPct: 10 + (k % 4) * 10, plot: 3e6 },
        lease: { rent: Math.round(rnd() * 6e5) + 1e4, taxes: Math.round(rnd() * 2e5), monthsLeft: 12 + (k % 150), ...(k % 2 ? { sharePct: 75 } : {}) },
        ...(loan === 'home' ? { purpose: (['ready', 'under-construction', 'plot-build', 'improve', 'build'] as const)[k % 5], letting: k % 3 === 0, letValue: 8e6 } : {}),
        wanted: Math.round(rnd() * 3e7), ...(k % 5 === 0 ? { build: { months: 6 + (k % 30), moratorium: true, interest: k % 2 ? 'paid' as const : 'added' as const } } : { build: { ready: '2028-03', moratorium: k % 3 !== 1, interest: 'added' as const } }),
        ...(k % 3 === 0 ? { stepPct: 5 } : {}), ...(k % 3 === 1 ? { downPct: 4 } : {}), balloonPct: 25, lump: 5e6 };
      expect(checkEligibility(i).notes).toEqual([]);
    }
  });
});

describe('ELIG2: the facts by date and terms, the asset’s limit and every loan', () => {
  const near = (w: number | undefined, worth: number) => { expect(worth - (w ?? -1e9)).toBeGreaterThanOrEqual(0); expect(worth - (w ?? -1e9)).toBeLessThan(2000); };
  const LOAN = { emi: 21248, ends: '2029-04', pays: 'all' as const, inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' };
  const ADD: EligInput = { loan: 'home', ...READY, today: TODAY, applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], anyRunning: true, loans: [LOAN], ratePct: 8.5 };

  it('AB, Rahul’s case: ₹1,00,000 of room to 60, ₹50,000 to 75; one EMI over 30 years holds to ₹50,000, so it takes 15', () => {
    const e = checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 45, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 50000, ...SAL }, { kind: 'business', verifiable: true, continuous: true, amount: 1500000, ...BIZ }], itr: NIL }], running: 25000, ratePct: 8.5 });
    expect(e.check.notes).toEqual([]);
    expect(e.stretches.map((x) => [x.from, x.to, x.room])).toEqual([[1, 180, 100000], [181, 360, 50000]]);
    expect(e.ways.emi).toMatchObject({ largest: 10154000, months: 180 });
    expect(e.ways.tiered).toMatchObject({ largest: 11580000, months: 360 });
    expect(e.ways.principal).toMatchObject({ largest: 8579000, months: 219 });
  });

  it('a running loan in the books: last year’s interest from its terms, added back to the profit, its EMI off the room', () => {
    const e = checkedEligibility(ADD);
    expect(e.check.notes).toEqual([]);
    const li = e.loans![0].interest!;
    expect(li).toMatchObject({ n: 60, paid: 31, fyEnd: 2026, months: 12, k0: 12, k1: 23, differs: false });
    expect(li.ratePct).toBeCloseTo(10.0019, 3);
    expect(li.interest).toBeCloseTo(77198.16, 1);
    expect(e.lines.map((l) => [l.kind, Math.round(l.counted * 100) / 100])).toEqual([['business', 100000], ['addback', 6433.18]]);
    expect(e.stretches.map((x) => [x.from, x.to, Math.round(x.room * 100) / 100])).toEqual([[1, 29, 42611.91], [30, 360, 63859.91]]);
    expect(largest(ADD)).toEqual({ emi: 5541000, ends: 7749000, principal: 4321000 });
    // A part paid: half the EMI off the room, half the interest added back.
    const part = checkedEligibility({ ...ADD, loans: [{ ...LOAN, pays: 'part', part: 10624 }] });
    expect(part.loans![0]).toMatchObject({ share: 0.5, counted: 10624 });
    expect(part.loans![0].interest!.added).toBeCloseTo(38599.08, 1);
    expect(largest({ ...ADD, loans: [{ ...LOAN, pays: 'part', part: 10624 }] })).toEqual({ emi: 6672000, ends: 7776000, principal: 5202000 });
    // A loss after tax: the interest added back counts nothing, as the profit counts nothing.
    const loss = eligibility({ ...ADD, applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 100000, depreciation: 0, all3: true }], itr: { tax: 200000, total: 100000 } }] });
    expect(loss.lines.find((l) => l.kind === 'addback')).toMatchObject({ counted: 0, out: 'profit' });
  });

  it('dates: a date of birth sets the months to 75, a possession month the hold', () => {
    const dob = checkedEligibility({ loan: 'home', ...READY, today: TODAY, applicants: [{ dob: '1966-06-15', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5 });
    expect([dob.check.notes, dob.horizon?.months, dob.lines[0].to]).toEqual([[], 175, 175]);
    expect(dob.ways.emi!.largest).toBe(6007000);
    expect(dob.ways.principal!.largest).toBe(4688000);
    const ready = { ...B1('paid'), today: TODAY, build: { ready: '2028-11', moratorium: true, interest: 'paid' as const } };
    expect(checkedEligibility(ready).hold).toBe(24);
    expect(largest(ready)).toEqual(largest(B1('paid')));
  });

  it('a salary’s parts and a profit’s two years', () => {
    const sal = checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, deductions: 10000, hasVariable: true, variable: 5000, hasBonus: true, bonus: { all3: true, amount: 120000 } }] }], running: 0, ratePct: 8.5 });
    expect([sal.check.notes, sal.counted, sal.keep, sal.room]).toEqual([[], 97500, 39000, 58500]);
    expect(sal.ways.emi!.largest).toBe(6741000);
    near(sal.ways.principal?.largest, 5200000);
    // ELIG11: the borrower's pick replaced Rahul's earlier rule; picked as that rule would (rose: the average; fell: the latest),
    // the figures stand.
    const biz = (latest: [number, number, number], prior: [number, number, number], basis: 'latest' | 'avg2') => checkedEligibility({ loan: 'home', ...READY, applicants: [{ age: 40, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: latest[0], depreciation: latest[1], all3: true,
      prior: { profit: prior[0], depreciation: prior[1] }, basis }], itr: { tax: latest[2], total: latest[0] }, itrPrior: { tax: prior[2], total: prior[0] } }], running: 0, ratePct: 8.5 });
    const rose = biz([1200000, 100000, 200000], [1000000, 100000, 150000], 'avg2'), fell = biz([1000000, 100000, 150000], [1200000, 100000, 200000], 'latest');
    expect(rose.lines[0].counted).toBeCloseTo(1025000 / 12, 6);
    expect(fell.lines[0].counted).toBeCloseTo(950000 / 12, 6);
    expect([rose.ways.emi!.largest, fell.ways.emi!.largest]).toEqual([6665000, 6177000]);
    near(rose.ways.principal?.largest, 5197183.1);
    near(fell.ways.principal?.largest, 4816901.41);
  });

  it('the asset’s limit: the margin, and RBI’s bands for a home loan', () => {
    const cap = (value: number, purpose: 'ready' | 'improve' | 'plot-build' = 'ready', plot?: number) => eligibility({ loan: 'home', purpose, letting: false, ...(purpose === 'plot-build' ? { build: { months: 12, moratorium: true, interest: 'paid' as const } } : {}),
      asset: { value, marginPct: 10, plot }, applicants: [{ age: 30, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], running: 0, ratePct: 8.5 }).cap!;
    expect([2500000, 3500000, 10000000, 20000000].map((v) => cap(v).amount)).toEqual([2250000, 3000000, 7500000, 15000000]);
    expect([cap(3500000).sets, cap(20000000).rbi?.pct]).toEqual(['rbi', 75]);
    expect(cap(20000000, 'improve')).toMatchObject({ amount: 18000000, sets: 'margin' });
    expect(cap(2000000, 'plot-build', 1000000).amount).toBe(2700000);
    // R1's income carries ₹1.69 crore; a ₹1 crore home holds every way to ₹75 lakh, and tiers that add nothing go.
    const held = checkedEligibility({ ...R1, asset: { value: 10000000, marginPct: 20 } });
    expect([held.check.notes, held.limit]).toEqual([[], 'property']);
    expect(largest({ ...R1, asset: { value: 10000000, marginPct: 20 } })).toEqual({ emi: 7500000, principal: 7500000, step: 7500000 });
  });

  it('every loan: a lease’s rent, a balloon, interest only, the no-cost EMI', () => {
    const lrd: EligInput = { loan: 'lrd', lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, applicants: [], ratePct: 9.5 };
    const l85 = checkedEligibility(lrd), l70 = checkedEligibility({ ...lrd, lease: { ...lrd.lease, sharePct: 70 } });
    expect([l85.check.notes, l85.counted, Math.round(l85.keep! * 100) / 100, Math.round(l85.room! * 100) / 100, l85.horizon?.months]).toEqual([[], 450000, 67500, 382500, 120]);
    expect(largest(lrd)).toEqual({ emi: 29560000, principal: 23538000 });
    expect([l70.keep!, l70.room!].map((x) => Math.round(x * 100) / 100)).toEqual([135000, 315000]);
    expect([l70.ways.emi!.largest, l70.ways.principal!.largest]).toEqual([24343000, 19384000]);
    const veh = checkedEligibility({ loan: 'vehicle', asset: { value: 50000000, marginPct: 10 }, applicants: [{ age: 30, retireAge: 58, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 60000, ...SAL }] }], running: 0, ratePct: 9.5, balloonPct: 20, stepPct: 5, downPct: 5 });
    expect(veh.check.notes).toEqual([]);
    expect(Object.fromEntries(Object.entries(veh.ways).map(([k, w]) => [k, w!.largest]))).toEqual({ emi: 2202000, principal: 1816000, step: 2515000, down: 1935000, balloon: 2455000 });
    expect(veh.ways.balloon!.balloon).toBe(491000);
    const mort = checkedEligibility({ loan: 'mortgage', forWhom: 'own', asset: { value: 500000000, marginPct: 40 }, applicants: [{ age: 50, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, ...BIZ }], itr: NIL }], running: 0, ratePct: 10, lump: 2000000 });
    expect(mort.check.notes).toEqual([]);
    expect([mort.ways.emi!.largest, mort.ways.principal!.largest, mort.ways.bullet!.largest, mort.ways.bullet!.lump]).toEqual([5583000, 4320000, 2000000, 2000000]);
    const nce = checkedEligibility({ loan: 'nce', applicants: [], ratePct: 15, noCost: { price: 60000, months: 6, card: true, fee: 199 } });
    expect(nce.check.notes).toEqual([]);
    const n = nce.noCost!;
    expect([n.emi, n.loan, n.interest, n.gst, n.cost]).toEqual([10000, 57460.1, 2539.91, 457.19, 656.19]);
    expect(n.ratePct).toBeCloseTo(3.759, 3);
  });

  it('the rate’s effect: the largest loan solved again at the moved rate, the loan first (Rahul, EL-7 point 1)', async () => {
    const { atRate } = await import('../engine/eligibility');
    const { checkAtRate } = await import('../engine/eligibility-check');
    const e = checkedEligibility(R1);
    // One EMI, worked by hand: the least room ₹1,25,000 a month for 180 months; at 9.30% its value today is
    // 1,25,000 × (1 − 1.00775^−180) ÷ 0.00775 = ₹1,21,10,170, rounded down to ₹1,21,10,000; at 7.50%, ₹1,34,84,000.
    const up = atRate(R1, e, 9.3, 'emi')!, down = atRate(R1, e, 7.5, 'emi')!;
    expect([up.largest, up.change, up.first]).toEqual([12110000, -583000, 124999]);
    expect([down.largest, down.change]).toEqual([13484000, 791000]);
    // The way the page leads with (tiers): the loan falls with a higher rate, rises with a lower one.
    const tUp = atRate(R1, e, 9.3)!, tDown = atRate(R1, e, 7.5)!;
    expect([tUp.way, tUp.largest, tUp.change, tDown.largest]).toEqual(['tiered', 13275000, -777000, 15130000]);
    for (const a of [up, down, tUp, tDown]) expect(checkAtRate(R1, e, a).notes).toEqual([]);
    expect(checkAtRate(R1, e, { ...up, largest: up.largest + 1000 }).ok).toBe(false);
    expect(checkAtRate(R1, e, { ...up, change: -up.change }).ok).toBe(false);
  });

  it('the tiers: by exit age, at most four (Rahul, EL-7 point 4, EL-9); at a running loan’s end, an option', () => {
    // F4 plus a running EMI of ₹20,000 on the first applicant, ending Nov 2031: five stretches of room. By exit age a tier
    // starts only where an applicant turns 75 (months 133, 217 and 301; the youngest's, 541, is past the 30 years): four
    // tiers for four applicants. At a running loan's end a tier may also start at month 61: five stretches, held to four.
    const F5: EligInput = { ...F4, running: undefined, today: TODAY, joint: true, anyRunning: true, loans: [{ emi: 20000, ends: '2031-11', who: 1, pays: 'all', inBooks: false }] };
    const e = checkedEligibility(F5);
    expect(e.check.notes).toEqual([]);
    expect(e.stretches).toHaveLength(5);
    expect(TIERS.most).toBe(4);
    expect(e.ways.tiered!.tiers.map((x) => [x.from, x.to])).toEqual([[1, 132], [133, 216], [217, 300], [301, 360]]);
    expect(e.ways.ends!.tiers.map((x) => [x.from, x.to])).toEqual([[1, 60], [61, 132], [133, 216], [217, 300]]);
  });

  it('the questions: each answer opens only what it decides', async () => {
    const { questions } = await import('../engine/eligibility');
    const ids = (i: Partial<EligInput>) => questions({ applicants: [], ...i } as EligInput).map((s) => `${s.id}${s.who ?? ''}: ${s.questions.map((q) => q.id + (q.answered ? '' : '?')).join(' ')}`);
    expect(ids({})).toEqual(['loan: loan?']);
    expect(ids({ loan: 'mortgage' })).toEqual(['loan: loan forWhom?']);
    expect(ids({ loan: 'mortgage', forWhom: 'business' })).toEqual(['loan: loan forWhom']);
    expect(ids({ loan: 'nce', noCost: { price: 60000 } })).toEqual(['loan: loan', 'price: price months? rate? card? fee?']);
    expect(ids({ loan: 'home' })).toEqual(['loan: loan', 'purpose: purpose?']);
    expect(ids({ loan: 'home', purpose: 'under-construction' })).toEqual(['loan: loan', 'purpose: purpose ready? moratorium?', 'who: joint?']);
    expect(ids({ loan: 'lrd' })).toEqual(['loan: loan', 'lease: leaseRent? leaseTaxes? leaseLeft? leaseShare?', 'property: value? margin?', 'newLoan: rate? years? wanted?', 'ways: stepPct?']);
    expect(ids({ loan: 'personal', joint: true })).toEqual(['loan: loan', 'who: joint', 'applicant1: dob? name? does? streams?', 'applicant2: dob? name? does? streams?', 'running: emis? emis?', 'newLoan: rate? years? takeHome? wanted?', 'ways: anyBullets? stepPct? downPct?']);
    const one = (a: object, more: Partial<EligInput> = {}) => questions({ loan: 'personal', joint: false, applicants: [{ incomes: [], ...a }], ...more } as EligInput).find((s) => s.id === 'applicant')!;
    const q = (a: object, more?: Partial<EligInput>) => one(a, more).questions.map((x) => x.id + (x.answered ? '' : '?')).join(' ');
    // ELIG10 (UX-20.16 to 18): the date of birth, the name and what they do (both optional), then the streams, each with its
    // ticks; then each stream ticked both, its figures in turn. A stream not ticked both asks nothing more.
    const T = { verifiable: true, continuous: true };
    expect(q({ age: 40 })).toBe('dob name? does? streams?');
    expect(q({ age: 40, name: 'A. Rao', does: 'Runs a shop' })).toBe('dob name does streams?');
    expect(q({ age: 40, incomes: [{ kind: 'salary' }] })).toBe('dob name? does? streams?');
    expect(q({ age: 40, incomes: [{ kind: 'salary', ...T }] })).toBe('dob name? does? streams?');
    // ELIG23 point 6: a salary's other deductions are asked once, beside the income tax (`itrOther`); a case saved with
    // them on the salary (`deductions`) keeps them and asks no more. Point 5: the years before, optional, for every income.
    expect(q({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', ...T, hasVariable: false, hasBonus: false }] })).toBe('dob name? does? streams gross?');
    expect(q({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', ...T, amount: 1, deductions: 0, hasVariable: false, hasBonus: false }, { kind: 'variable', ...T }, { kind: 'bonus', ...T }] }))
      .toBe('dob name? does? streams gross priorAmount? amount? amount?');
    expect(q({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', ...T, amount: 1, hasVariable: false, hasBonus: false }], itr: { tax: 5 } }))
      .toBe('dob name? does? streams gross priorAmount? itrTax itrTotal? itrOther?');
    // Point 4: the ticks gate nothing; a salary not ticked continuous asks its figures all the same.
    expect(q({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: false }] })).toBe('dob name? does? streams gross? hasVariable? hasBonus?');
    // D-POL-63: an earlier year is given by typing its profit (no yes or no); the years' ITR tax comes once, after the incomes.
    expect(q({ age: 40, incomes: [{ kind: 'business', ...T, amount: 1 }] })).toBe('dob name? does? streams profit depreciation? priorProfit? itrTax?');
    // Section 44AD: no depreciation asked, the year's nor the year before's.
    expect(q({ age: 40, incomes: [{ kind: 'presumptive', ...T, amount: 1 }] })).toBe('dob name? does? streams profit priorProfit? itrTax?');
    // The year before in: its depreciation, the year before that (optional), the pick; then each year's ITR tax, the total
    // income only once that year's tax is above nil.
    expect(q({ age: 40, incomes: [{ kind: 'business', ...T, amount: 1, depreciation: 0, prior: { profit: 1, depreciation: 0 } }], itr: { tax: 5 }, itrPrior: { tax: 0 } }))
      .toBe('dob name? does? streams profit depreciation priorProfit priorDepreciation prior2Profit? basis? itrTax itrTotal? itrTaxPrior');
    // ELIG11 (UX-22.7): the year before that too, then the pick, the three years' only once that year is in.
    expect(q({ age: 40, incomes: [{ kind: 'presumptive', ...T, amount: 1, prior: { profit: 1 }, prior2: { profit: 1 }, basis: 'avg3' }], itr: { tax: 0 }, itrPrior: { tax: 0 } }))
      .toBe('dob name? does? streams profit priorProfit prior2Profit basis itrTax itrTaxPrior itrTaxPrior2?');
    expect(q({ age: 40, incomes: [{ kind: 'presumptive', ...T, amount: 1, prior: { profit: 1 }, basis: 'avg3' }], itr: { tax: 0 }, itrPrior: { tax: 0 } }))
      .toBe('dob name? does? streams profit priorProfit prior2Profit? basis? itrTax itrTaxPrior');
    // Any other income a year: its two years before, each optional; the pick once one is in. A month's income asks none.
    expect(q({ age: 40, incomes: [{ kind: 'remuneration', ...T, amount: 1 }] })).toBe('dob name? does? streams amount priorAmount? itrTax?');
    expect(q({ age: 40, incomes: [{ kind: 'remuneration', ...T, amount: 1, prior: { amount: 1 } }], itr: { tax: 0 } })).toBe('dob name? does? streams amount priorAmount prior2Amount? basis? itrTax');
    expect(q({ age: 40, incomes: [{ kind: 'remuneration', ...T, amount: 1, prior: { amount: 1 }, basis: 'avg3' }], itr: { tax: 0 } })).toBe('dob name? does? streams amount priorAmount prior2Amount? basis? itrTax');
    expect(q({ age: 40, incomes: [{ kind: 'rent', ...T, amount: 1, taxes: 0, upkeep: 0 }] })).toBe('dob name? does? streams amount priorAmount? taxes upkeep');
    // Interest earned less interest paid; cash asked only to be said.
    expect(q({ age: 40, incomes: [{ kind: 'interest', ...T, amount: 1 }, { kind: 'cash' }] })).toBe('dob name? does? streams amount interestPaid? priorAmount? amount?');
    expect(q({ age: 40, incomes: [{ kind: 'interest', ...T, amount: 1, paid: 0 }] })).toBe('dob name? does? streams amount interestPaid priorAmount? itrTax?');
    // D-POL-63 (Rahul, 08-12-2026, EL-23): the tax is asked once a year for the applicant, after every income, never on one;
    // a salary says whether its deductions hold the tax; a rent asks its maintenance beside its municipal taxes, and no tax.
    expect(q({ age: 40, incomes: [{ kind: 'business', ...T, amount: 1, depreciation: 0 }, { kind: 'interest', ...T, amount: 1, paid: 0 }, { kind: 'farm', ...T, amount: 1 }] }))
      .toBe('dob name? does? streams profit depreciation priorProfit? amount interestPaid priorAmount? amount priorAmount? itrTax?');
    expect(q({ age: 40, retireAge: 60, incomes: [{ kind: 'salary', ...T, amount: 1, deductions: 0, taxIn: false, hasVariable: false, hasBonus: false }] }))
      .toBe('dob name? does? streams gross priorAmount? itrTax?');
    expect(q({ age: 40, incomes: [{ kind: 'rent', ...T, amount: 1, taxes: 0 }] })).toBe('dob name? does? streams amount priorAmount? taxes upkeep?');
    // EL-28 point 4: both are optional, a blank a stated nil.
    expect(one({ age: 40, incomes: [{ kind: 'rent', ...T, amount: 1 }] }).questions.filter((x) => x.id === 'taxes' || x.id === 'upkeep').map((x) => !!x.optional)).toEqual([true, true]);
    // A year before that made a loss bears no tax: its ITR is not asked.
    expect(q({ age: 40, incomes: [{ kind: 'business', ...T, amount: 1, depreciation: 0, prior: { profit: -5, depreciation: 0 } }], itr: { tax: 0 } }))
      .toBe('dob name? does? streams profit depreciation priorProfit priorDepreciation prior2Profit? basis? itrTax');
    expect(one({ age: 75, incomes: [{ kind: 'business', ...T }] }).past).toBe(true);
    expect(q({ age: 75, incomes: [{ kind: 'business', ...T }] })).toBe('dob name? does? streams');
    // A stream that lasts to an age given: past it, it has ended.
    expect(one({ age: 62, incomes: [{ kind: 'rent', ...T, exitAge: 60 }] }).past).toBe(true);
    expect(one({ age: 58, incomes: [{ kind: 'rent', ...T, exitAge: 60 }] }).past).toBeFalsy();
    expect(q({ dob: '1980-05-02', incomes: [{ kind: 'business', ...T }] }, { today: TODAY })).toMatch(/^dob name\? does\? streams profit\?/);
    const running = (more: Partial<EligInput>, a: object = { age: 40, profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1 }] }) => questions({ loan: 'personal', joint: false, applicants: [{ incomes: [], ...a }], ...more } as EligInput)
      .find((s) => s.id === 'running')!.questions.map((x) => x.id + (x.answered ? '' : '?')).join(' ');
    // ELIG23 point 7: each applicant's EMIs (`emis`); a loan by its type, EMI, end, balance, opening month and share, all but the EMI optional; a case
    // saved with "pays" keeps it, asked back.
    expect(running({ anyRunning: false })).toBe('emis');
    expect(running({}, { age: 40, profile: 'business', noLoans: true, incomes: [] })).toBe('emis');
    expect(running({})).toBe('emis?');
    expect(running({ anyRunning: true })).toBe('emis loanType? loanEmi? loanEnds? loanBalance? loanOpened? loanShare? loanInBooks?');
    expect(running({ anyRunning: true }, { age: 40, profile: 'salaried', incomes: [] })).toBe('emis loanType? loanEmi? loanEnds? loanBalance? loanOpened? loanShare?');
    expect(running({ loans: [{ emi: 1, sharePct: 50 }] })).toBe('emis loanType? loanEmi loanEnds? loanBalance? loanOpened? loanShare loanInBooks? plInterest?');
    expect(running({ anyRunning: true, loans: [{ pays: 'part', inBooks: true }] })).toBe('emis loanType? loanEmi? loanEnds? loanBalance? loanOpened? loanPays loanPart? loanInBooks loanAmount? profitYear?');
    const home = (more: Partial<EligInput>) => questions({ loan: 'home', purpose: 'plot-build', joint: false, applicants: [{ incomes: [] }], ...more } as EligInput).filter((s) => ['letting', 'property'].includes(s.id))
      .map((s) => `${s.id}: ${s.questions.map((x) => x.id + (x.answered ? '' : '?')).join(' ')}`);
    expect(home({})).toEqual(['letting: letting?', 'property: value? plot? margin? charges? own?']);
    expect(home({ letting: true })).toEqual(['letting: letting home? letRent? letValue?', 'property: value? plot? margin? charges? own?']);
    expect(home({ letting: true, home: 'own-live', asset: { value: 1, plot: 1, marginPct: 20 } })).toEqual(['letting: letting home letRent? letValue?', 'property: value plot margin charges? own?']);
    expect(questions({ ...R1, joint: true, anyRunning: false, applicants: R1.applicants.map((a, k) => ({ ...a, profile: k ? 'professional' as const : 'business' as const })) }).every((s) => s.answered || s.questions.every((q) => q.answered || ['charges', 'own'].includes(q.id)))).toBe(true);
  });
});

describe('ELIG1 paper', async () => {
  const { eligibilityDoc } = await import('../site/src/eligibility/document');
  const { docText } = await import('../site/src/doc/doc');
  const engineAmounts = (i: EligInput, e: ReturnType<typeof checkedEligibility>) => {
    const n: (number | undefined)[] = [e.counted, e.keep, e.room, e.running, e.more, e.moreInterest, e.moreInterest === undefined ? undefined : -e.moreInterest, e.ends?.more, e.ends?.moreInterest, e.ends ? -e.ends.moreInterest : undefined, ...(e.ends?.freed.map((f) => f.emi) ?? []), TAKE_HOME.aboveMonth, i.wanted, i.running,
      ...i.applicants.flatMap((a) => [a.itr?.tax, a.itr?.total, ...a.incomes.flatMap((l) => [l.amount, l.taxes, l.depreciation, l.deductions])]), i.asset?.value, e.carries,
      ...(e.cap ? [e.cap.cost, e.cap.amount, e.cap.byMargin, e.cap.rbi?.amount] : []),
      ...e.lines.flatMap((l) => [l.amount, l.monthly, l.counted, ...(l.salary ? [l.salary.gross, l.salary.deductions, l.salary.variable, l.salary.bonus, l.salary.tax, l.salary.net] : []), l.itr?.share, l.profit?.tax, l.profit?.prior?.tax, ...(l.pension ? [l.pension.pay, l.pension.gross, l.pension.commuted, l.pension.lump, l.pension.paid, l.pension.tax, l.pension.net, l.pension.restored?.net] : []), ...(l.rent ? [l.rent.year, l.rent.taxes, l.rent.value, l.rent.taxable, l.rent.tax, l.rent.total, l.rent.totalTax] : [])]), ...e.stretches.flatMap((x) => [x.income, x.keep, x.running, x.room]),
      ...(e.counts ?? []).flatMap((c) => [c.largest, c.interest, c.first, c.last, c.more]),
      ...wayRows(e).flatMap((r) => [r.repaid, ...(r.vs ? [Math.abs(r.vs.loan), Math.abs(r.vs.interest)] : [])]),
      ...(e.split ? [e.split.keep, e.split.running, e.split.emi, e.split.left, e.split.income, e.foir] : []), ...(e.wanted ? [e.wanted.amount, e.wanted.emi, e.wanted.need, e.wanted.incomeNeeded, e.wanted.more, e.wanted.income, e.wanted.running, e.wanted.interest] : []),
      // UX-22.10: the loan wanted in the tiers, each aim's EMIs, rooms, interest and its difference from one EMI's.
      ...Object.values(e.wanted?.aims ?? {}).flatMap((x) => [x!.first, x!.interest, Math.abs(x!.vsEmi), ...x!.tiers.flatMap((t) => [t.emi, t.room])]),
      ...(askedPlans(e)?.plans ?? []).flatMap((x) => [x.first, x.interest, Math.abs(x.vsEmi)]),
      ...[...Object.values(e.ways), ...Object.values(e.byCount ?? {})].flatMap((w) => [w!.largest, w!.worth, w!.first, w!.last, w!.room, w!.interest, w!.atPossession, w!.paidCap, ...(w!.retire ? [w!.retire.balance, w!.retire.prepaid, w!.retire.before, w!.retire.after, w!.retire.fromBenefits, w!.retire.lump] : []), ...w!.tiers.flatMap((t) => [t.room, t.value, t.first, t.last]),
        // EL-15: the plan reads each month's payment off the way's own schedule, and each lump sum with the EMI around it.
        ...w!.schedule.rows.map((r) => r.paid), ...(w!.bullets ?? []).flatMap((b) => [b.amount, b.before, b.after])])];
    // DESK-ELIG: the credit officer's readings of the same case, every one the engine's.
    const r = eligRead(i, e);
    if (r) n.push(...r.ceilings.map((c) => c.amount), r.eligible, r.loan, r.emi, r.interest, ...r.stress.flatMap((s) => [s.emi, s.largest]), ...r.closures.flatMap((c) => [c.emi, c.balance, c.eligible, c.unlocks]), r.closeAll?.emi, r.closeAll?.eligible, r.closeAll?.unlocks, r.funding?.price, r.funding?.cost, r.funding?.gap, r.funding?.spare);
    n.push(...numbersIn(paperReads(i, e)));
    return n.filter((x): x is number => typeof x === 'number');
  };
  const onlyEngine = (i: EligInput) => {
    const e = checkedEligibility(i), t = docText(eligibilityDoc(i, e, '2026-11-27')!), all = engineAmounts(i, e);
    const rupees = new Set([...all.map((x) => Math.round(x).toLocaleString('en-IN')), '1,00,000']); // the proof's EMI is worked on a loan of one lakh
    // In lakh or crore as `lakhCrore` writes it, or to two places with the zeros kept, as the cards write it (POL3).
    const words = new Set([...all.map((x) => lakhCrore(x)), ...all.map((x) => inScale(Math.abs(x), scaleOf(Math.abs(x)))), ...all.map((x) => `₹${(x / 1e5).toFixed(1)} lakh`), lakhCrore(TAKE_HOME.upToYear, { about: false })]);
    for (const m of t.matchAll(/₹(\d+(?:,\d+)*)(?!\d|,\d|\.\d| lakh| crore)/g)) expect(rupees.has(m[1]), `₹${m[1]}`).toBe(true);
    for (const m of t.matchAll(/(?:about )?₹[\d.]+ (?:lakh|crore)/g)) expect([...words].some((w) => w.includes(m[0].replace(/^about /, ''))), m[0]).toBe(true);
    return t;
  };

  it('R1: the tiers with their months, EMI and whose income, every way, and no figure the engine did not give', () => {
    const t = onlyEngine(R1);
    for (const f of ['₹1,40,52,000', '₹1,25,000', '₹59,999', '₹59,809', '1 to 180', '181 to 300', 'from the applicant’s business profit and the co-applicant’s professional income', 'from the applicant’s business profit.', 'supports ₹13,59,000 (',
      '| 1,26,93,000 |', '| 1,04,49,000 |', '| 1,69,21,000 |', '₹1,96,948', '₹2,46,948', '₹71,948', '₹1,26,93,000']) expect(t).toContain(f);
    expect(t).not.toContain('Provisional');
  });

  it('ELIG15: the loan asked with the plan picked, its line on the most interest, a balance that grows; each income as the sheet takes it', () => {
    // The plan picked under "what matters most", from the engine's plans (askedPlans); 30,00,000's lowest first EMI is
    // 9,823, below its month's interest (hand-worked in the F4 test above): the balance grows for months 1 to 132.
    const i: EligInput = { ...F4, wanted: 3000000, matters: 'first' }, t = onlyEngine(i);
    for (const f of ['Loan sought of ₹30,00,000: lowest first EMI', 'Tiers, lowest first EMI', 'Selected', '₹9,823', 'The balance increases for the first 11 years',
      'The first EMI is less than the monthly interest, so the balance increases for 11 years and then reduces.', '1 to 132']) expect(t).toContain(f);
    expect(t).not.toContain('sought, in tiers');
    // No pick: one EMI is shown, the plans beside it; the most interest named.
    const none = onlyEngine({ ...F4, wanted: 8000000 });
    expect(none).toContain('Loan sought of ₹80,00,000: repayment options');
    expect(none).toContain('Most interest');
    expect(none).not.toContain('balance grows');
    // A salary less its deductions and its share of the ITR's tax (they hold none), with its source named (EL-19).
    const sal: EligInput = { ...S1, applicants: [{ ...S1.applicants[0], itr: { tax: 60000, total: 1200000 }, incomes: [{ ...S1.applicants[0].incomes[0], deductions: 9000, taxIn: false, source: 'Acme Tools Ltd' }, S1.applicants[0].incomes[1]] }] };
    const st = onlyEngine(sal), line = checkedEligibility(sal).lines[0].salary!;
    expect(st).toContain('Salary: Acme Tools Ltd');
    expect(st).toContain(`₹80,000 per month before deductions, less ₹9,000 deductions, less its share of the last ITR’s income tax, ₹${Math.round(line.tax!).toLocaleString('en-IN')} per year (none of it among the deductions): ₹${Math.round(line.net!).toLocaleString('en-IN')} per month.`);
    // Second computation: the salary's share of the ITR's tax by its part of the return's income, 9,60,000 of 12,00,000.
    expect([line.tax, line.net]).toEqual([48000, 80000 - 9000 - 4000]);
  });

  it('G1: part repaid at retirement, and no figure the engine did not give', () => { expect(onlyEngine(G1)).toContain('₹54,83,198'); });

  it('S1: the one EMI leads, and tiers are offered with what they add', () => {
    const t = onlyEngine(S1);
    expect(t).toContain('Tiered repayment: additional eligibility of ₹55,000');
    expect(t).toContain('₹71,28,000');
    expect(t).toContain('₹19,000');
  });

  it('the paper reads the moratorium back: when the EMIs start, and the interest till then only with a wait (EL-27)', () => {
    const none = { ...B1('paid'), build: { months: 24, moratorium: false } }, wait = B1('added');
    const paper = docText(eligibilityDoc(none, checkedEligibility(none), '2026-12-08')!), waits = docText(eligibilityDoc(wait, checkedEligibility(wait), '2026-12-08')!);
    // The answers are read back; the sentence of how it was worked out stays on the page (D-DOC-36).
    expect(paper).toContain('EMIs start | Right away');
    expect(paper).not.toContain('No moratorium: the EMIs start');
    expect(paper).not.toContain('Interest till then');
    for (const t of ['EMIs start | After possession', 'Interest till then | Added to the loan']) expect(waits).toContain(t);
  });

  it('B1, F4 and a case with a loan that ends hold only engine figures too', () => {
    for (const i of [B1('paid'), B1('added'), F4, ENDS]) onlyEngine(i);
    expect(onlyEngine(B1('added'))).toContain('To possession');
  });

  it('R1 (ELIG3, EL-15): the limits with the one that holds it, what is paid and when, and what we asked', () => {
    const t = onlyEngine(R1);
    for (const f of ['Step-by-step eligibility proof', 'At RBI’s loan-to-value ceiling | 75% of ₹5,00,00,000, for a loan above ₹75,00,000 | 3,75,00,000', 'Step 3: loan supported by income | Decides the loan | 1,40,52,000', 'Maximum eligible loan (lowest of the above) |  | 1,40,52,000', 'The loan sought, ₹2,00,00,000, requires an EMI of ₹1,96,948',
      'Repayment plan', 'Tier 2 | 181 to 300 | ₹59,999 | 10 years, from the applicant’s business profit.', '1. Applicant & Case Particulars', 'Purpose | A ready flat from a builder']) expect(t).toContain(f);
  });

  it('EL-13: one EMI or a count of tiers, each option\u2019s loan and interest; the tiers at a loan\u2019s end only when picked', () => {
    // Figures from tests/eligibility-twin.test.ts (T3, F5), worked again there in exact fractions over every cut.
    const t = onlyEngine(T3);
    for (const f of ['Maximum eligible loan by repayment option', 'Standard EMI | 75,30,000', 'Two tiers by exit age | 99,26,000', '| +23,96,000 |', 'Three tiers by exit age (selected) | 1,01,94,000', '| +26,64,000 |', '1,03,20,837']) expect(t).toContain(f);
    // Against one EMI in two columns, in whole rupees as every figure of the paper is (the credit officer's reading, 30-12-2026);
    // each signed bare figure the engine's, the loan's then the interest's.
    for (const h of ['Change in loan', 'Change in interest']) expect(t).toContain(h);
    const sign = (n: number) => `${n > 0 ? '+' : '−'}${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
    for (const r of wayRows(checkedEligibility(T3))) if (r.vs) expect(t).toContain(`| ${sign(r.vs.loan)} | ${sign(r.vs.interest)}`);
    expect(onlyEngine({ ...T3, repay: 2 })).toContain('Two tiers by exit age (selected by the applicant)');
    expect(onlyEngine({ ...T3, repay: 1 })).toContain('Standard EMI (selected by the applicant)');
    const ends = 'If the EMI increases when a running loan ends, the maximum eligible loan is';
    expect(onlyEngine(F5)).not.toContain(ends);
    const picked = onlyEngine({ ...F5, repay: 'ends' });
    for (const f of [ends + ' ₹81,98,000, which is ₹6,20,000 (', 'Step-up EMI as existing loans end (selected by the applicant)']) expect(picked).toContain(f);
  });

  it('is marked provisional while a fact is missing', () => {
    const i = { ...R1, running: undefined };
    expect(eligibilityDoc(i, checkedEligibility(i), '2026-11-27')!.mark).toBe('Provisional');
  });
});

const G1: EligInput = { loan: 'home', purpose: 'ready', today: '2026-12-01', home: 'own-live', letting: true, letValue: 20000000,
    asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5, running: 0, anyRunning: false, joint: false,
    applicants: [{ profile: 'salaried', dob: '1970-05-15', retireAge: 60, hasOther: true, incomes: [
      { kind: 'salary', verifiable: true, continuous: true, amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false },
      { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 100000, commute: false }, { kind: 'future', amount: 20000000 }] }] } as EligInput;

describe('ELIG5: part repaid at retirement, for an old-scheme pension (Rahul, 01-12-2026)', () => {
  it('G1: EMI to retirement, half the balance repaid then, a smaller EMI from the pension: the hand figures', () => {
    const e = checkedEligibility(G1);
    expect(e.check.notes).toEqual([]);
    expect(e.lines.map((l) => [l.kind, Math.round(l.counted), l.from, l.to])).toEqual([['salary', 120000, 1, 41], ['oldPension', 50000, 42, 221], ['future', 40000, 1, 221]]);
    expect(e.stretches.map((x) => [x.from, x.to, x.room])).toEqual([[1, 41, 110000], [42, 221, 54000]]);
    const w = e.ways.retire!;
    expect(e.main).toBe('retire');
    expect([w.largest, Math.round(w.worth * 100) / 100, w.first, w.tiers[1].first]).toEqual([12113000, 12113726.87, 110000, 53996]);
    expect(w.retire).toEqual({ month: 41, balance: 10966395, sharePct: 50, prepaid: 5483198, before: 110000, after: 53996, byBenefits: false, fromBenefits: 5483198, lump: 0 });
    expect([e.ways.tiered?.largest, e.ways.emi?.largest]).toEqual([8007000, 6021000]);
    expect(e.assumed).toEqual(['retireShare', 'lastPay', 'pensionTax']);
  });

  it('the share asked changes the sum repaid; benefits too small hold the balance, and the way gives way to tiers when it carries less', () => {
    const e40 = checkedEligibility({ ...G1, retirePct: 40 });
    expect(e40.check.notes).toEqual([]);
    expect(e40.ways.retire!.retire!.sharePct).toBe(40);
    expect(e40.assumed).toEqual(['lastPay', 'pensionTax']);
    // 54,000 × a(180) ÷ 0.6 = 91,39,472.39 at retirement: 1,10,000 × 35.475113 + 0.748718 × 91,39,472.39 = 1,07,45,149.47.
    expect(e40.ways.retire!.largest).toBe(10745000);
    // Benefits of ₹20 lakh: the balance at retirement at most ₹40 lakh: 39,02,262.47 + 0.748718 × 40,00,000 = 68,97,134.26,
    // under the tiers' ₹80,07,000, so tiers lead and the way is not offered.
    const short = checkedEligibility({ ...G1, benefits: 2000000 });
    expect(short.check.notes).toEqual([]);
    expect([short.main, short.ways.retire]).toEqual(['tiered', undefined]);
    const enough = checkedEligibility({ ...G1, benefits: 6000000 });
    expect([enough.main, enough.ways.retire?.largest, enough.ways.retire?.retire?.byBenefits]).toEqual(['retire', 12113000, false]);
  });

  it('asks the share and the benefits only when an old-scheme pension is given, both optional', async () => {
    const { questions } = await import('../engine/eligibility');
    const ways = (i: EligInput) => questions(i).find((s) => s.id === 'ways')?.questions.filter((q) => q.id === 'retirePct' || q.id === 'benefits') ?? [];
    expect(ways(G1).map((q) => [q.id, q.optional, q.answered])).toEqual([['retirePct', true, false], ['benefits', true, false]]);
    expect(ways({ ...G1, applicants: [{ ...G1.applicants[0], incomes: G1.applicants[0].incomes.filter((l) => l.kind !== 'oldPension') }] })).toEqual([]);
  });

  it('the rate moved: the sum repaid at retirement counts among what is paid, so the check holds at every rate', async () => {
    const { atRate } = await import('../engine/eligibility');
    const { checkAtRate } = await import('../engine/eligibility-check');
    const e = eligibility(G1);
    for (const r of [5.5, 7.5, 9.5, 11.5]) { const at = atRate(G1, e, r)!; expect(at.way).toBe('retire'); expect(checkAtRate(G1, e, at).notes).toEqual([]); }
  });

  it('without the retirement age the pension waits, named, and counts nothing', () => {
    const e = eligibility({ ...G1, applicants: [{ ...G1.applicants[0], retireAge: undefined }] });
    const p = e.lines.find((l) => l.kind === 'oldPension')!;
    expect([p.counted, p.out]).toEqual([0, 'retire']);
    expect(e.missing).toContain('retire');
  });

  it('G1’s paper: the EMI to retirement, the sum repaid then and the EMI from the pension, each the engine’s', async () => {
    const { eligibilityDoc } = await import('../site/src/eligibility/document');
    const { docText } = await import('../site/src/doc/doc');
    const t = docText(eligibilityDoc(G1, checkedEligibility(G1), '2026-12-01')!);
    for (const f of ['₹1,21,13,000', 'EMI to retirement | 1 to 41 | ₹1,10,000 |', 'Lump sum | 41 | ₹54,83,198 at once |', 'EMI from the pension | 42 to 221 | ₹53,996 |',
      'At retirement, month 41, the balance is ₹1,09,66,395. Repayable then: ₹54,83,198', 'provided the gratuity, provident fund and leave encashment expected are sufficient to cover it', 'Part repaid at retirement (selected)']) expect(t).toContain(f);
  });
});

// Rahul's Applicant X (docs/rows/ELIG2.md, "Rahul's answers"; his fictional case): born 17-05-1970, retires at 60 on the old
// scheme; gross salary 2,55,460 less 64,890; basic 1,30,400 + DA 78,240 = 2,08,640; owns the home he lives in and buys a
// ₹2.4 crore property to let, possession in 24 months, interest paid till then; 7.35%; ₹1.8 crore wanted.
const X = (pension: { commute?: boolean; commutePct?: number }): EligInput => ({ loan: 'home', purpose: 'under-construction', today: '2026-12-01',
  joint: false, build: { months: 24, moratorium: true, interest: 'paid' }, home: 'own-live', letting: true, letValue: 24000000, asset: { value: 24000000, marginPct: 20 },
  ratePct: 7.35, wanted: 18000000, anyRunning: false, running: 0, applicants: [{ dob: '1970-05-17', profile: 'salaried', retireAge: 60, hasOther: true, incomes: [
    { kind: 'salary', verifiable: true, continuous: true, amount: 255460, deductions: 64890, hasVariable: false, hasBonus: false },
    { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 208640, ...pension }, { kind: 'future', amount: 24000000 }] }] }) as EligInput;

describe('ELIG6: the pension commuted, taxed, and the interest the tiers cost (Rahul, D-POL-37)', () => {
  it('X, nothing commuted: the pension taxed nil, so the figures stand as before', () => {
    const e = checkedEligibility(X({ commute: false }));
    expect(e.check.notes).toEqual([]);
    // By hand: 2,08,640 × 50% = 1,04,320 a month, 12,51,840 a year; less 75,000 = 11,76,840, under ₹12 lakh: the rebate makes it nil.
    expect(e.lines.find((l) => l.kind === 'oldPension')!.pension).toMatchObject({ gross: 104320, commuted: 0, paid: 104320, tax: 0, net: 104320 });
    const w = e.ways.retire!;
    expect([e.main, w.largest, w.first, w.retire!.prepaid, w.retire!.balance, w.retire!.after]).toEqual(['retire', 18000000, 147896, 8663838, 17327676, 79579]);
    expect([e.ways.tiered?.largest, e.ways.emi?.largest]).toEqual([13077000, 11688000]);
  });

  it('X, 40% commuted: 62,592 per month till restored after 15 years; the lump sum joins the sum repaid at retirement (ELIG6b)', () => {
    const e = checkedEligibility(X({ commute: true, commutePct: 40 }));
    expect(e.check.notes).toEqual([]);
    const p = e.lines.find((l) => l.kind === 'oldPension')!;
    // By hand: 1,04,320 × 40% = 41,728 commuted; 62,592 paid, 7,51,104 a year, under the rebate's limit: nil tax.
    // Retires month 41 (May 2030); commuted from month 42; restored 15 × 12 months on, month 222.
    // The lump sum (ELIG6b, the 6th CPC's Table II): at 61 next birthday the factor is 8.194; 41,728 × 12 × 8.194 = 41,03,030.78, ₹41,03,031.
    expect(p.pension).toMatchObject({ commuted: 41728, paid: 62592, tax: 0, net: 62592, ageNext: 61, factor: 8.194, lump: 4103031, restored: { from: 222, tax: 0, net: 104320 } });
    expect([p.counted, p.from, p.restored]).toEqual([62592, 42, { from: 222, counted: 104320 }]);
    // The twin (tests/eligibility-twin.test.ts, X) works these again in exact fractions: room from month 42, (62,592 + 48,000) × 60% = 66,355.20.
    // Part repaid at retirement, by closed form apart from the engine: ₹1,80,00,000 at 7.35% (i = 7.35/1200), interest paid
    // till possession, EMI₁ 1,47,896 for months 25–41 (as with nothing commuted: the property's limit holds the loan); the
    // balance then 1,80,00,000 × (1+i)^17 − 1,47,896 × ((1+i)^17 − 1)/i = 1,73,27,677.59 (the engine, a paisa a month:
    // 1,73,27,676). Repaid then: half, 86,63,838, and the lump sum 41,03,031: 1,27,66,869. The rest, 45,60,807, over months
    // 42–221 (180): 45,60,807 × i ÷ (1 − (1+i)^−180) = 41,891.43, ₹41,892, well inside the room of 66,355.20. So the lump
    // sum lifts the loan from 1,60,59,000 (left out) back to the property's limit.
    const w = e.ways.retire!;
    expect([e.main, w.largest, w.first, w.retire!.balance, w.retire!.fromBenefits, w.retire!.lump, w.retire!.prepaid, w.retire!.after]).toEqual(['retire', 18000000, 147896, 17327676, 8663838, 4103031, 12766869, 41892]);
    expect([e.ways.tiered?.largest, e.ways.emi?.largest]).toEqual([9547000, 7580000]);
  });

  it('the slab tax on a larger pension, worked by hand', async () => {
    const { pensionParts, pensionTax } = await import('../engine/eligibility');
    // Pay 5,00,000: 2,50,000 a month, 30,00,000 a year, less 75,000 = 29,25,000. Slabs: 20,000 + 40,000 + 60,000 + 80,000 +
    // 1,00,000 + 30% × 5,25,000 = 1,57,500, so 4,57,500; cess 4% = 18,300; 4,75,800 a year, 39,650 a month.
    const p = pensionParts(500000, 40, 60, 41);
    // Commuted 40%: 1,50,000 paid, 18,00,000 − 75,000 = 17,25,000: 1,20,000 + 20% × 1,25,000 = 1,45,000; cess 5,800; 1,50,800 a year.
    expect([p.gross, p.paid, p.tax, p.net]).toEqual([250000, 150000, 150800, 150000 - 150800 / 12]);
    expect([p.restored!.tax, p.restored!.net]).toEqual([475800, 210350]);
    // Just above the rebate: 12,10,000 taxed: 61,500 by the slabs, held to the 10,000 above ₹12 lakh; cess 400.
    expect(pensionTax(1285000 / 12)).toBeCloseTo(10400, 6);
  });

  it('asks whether part is commuted and the share, only for an old-scheme pension; unanswered, the pension waits, named', async () => {
    const { questions } = await import('../engine/eligibility');
    const asks = (i: EligInput) => questions(i).flatMap((s) => s.questions).filter((q) => q.id === 'commute' || q.id === 'commutePct').map((q) => [q.id, q.answered]);
    expect(asks(X({}))).toEqual([['commute', false]]);
    expect(asks(X({ commute: true }))).toEqual([['commute', true], ['commutePct', false]]);
    expect(asks(X({ commute: true, commutePct: 40 }))).toEqual([['commute', true], ['commutePct', true]]);
    expect(asks({ ...X({}), applicants: [{ ...X({}).applicants[0], incomes: X({}).applicants[0].incomes.filter((l) => l.kind !== 'oldPension') }] })).toEqual([]);
    for (const c of [{}, { commute: true }, { commute: true, commutePct: 45 }]) {
      const e = eligibility(X(c)), p = e.lines.find((l) => l.kind === 'oldPension')!;
      expect([p.counted, p.out, e.missing.includes('commute')]).toEqual([0, 'commute', true]);
    }
  });

  it('the factors read from the 6th CPC table (Table II, ages next birthday 20 to 81)', async () => {
    const { commuteFactor, pensionParts } = await import('../engine/eligibility');
    expect([20, 41, 60, 61, 62, 81].map(commuteFactor)).toEqual([9.188, 9.075, 8.287, 8.194, 8.093, 4.611]);
    expect([19, 82].map(commuteFactor)).toEqual([undefined, undefined]);
    // Retiring at 58 (59 next birthday, 8.371): 1,00,000 × 50% × 40% = 20,000; 20,000 × 12 × 8.371 = 20,09,040.
    expect(pensionParts(100000, 40, 58, 30).lump).toBe(2009040);
  });

  it('under the pension’s bar: the share commuted, when it comes back, and the lump sum, said (D-UX-358)', async () => {
    const { commuteNote } = await import('../site/src/eligibility/words');
    const p = (i: EligInput) => checkedEligibility(i).lines.find((l) => l.kind === 'oldPension')!;
    expect(commuteNote(p(X({ commute: true, commutePct: 40 })))).toBe('. 40% commuted, back from month 222; ₹41,03,031 lump sum repaid at retirement');
    expect(commuteNote(p(X({ commute: false })))).toBe('');
  });

  it('beside each loan, what the tiers add to the interest over one EMI', () => {
    for (const e of [checkedEligibility(X({ commute: false })), checkedEligibility(X({ commute: true, commutePct: 40 })), checkedEligibility(G1)]) {
      const t = e.ways.tiered!, one = e.ways.emi!;
      expect(e.moreInterest).toBe(t.interest - one.interest);
    }
    // X: 1,04,68,540 on the tiers against 1,01,86,043 on one EMI (both worked again by the twin): 2,82,497 more.
    expect(checkedEligibility(X({ commute: false })).moreInterest).toBe(282497);
  });
});

// ELIG6b, Rahul (01-12-2026): "Existing rent income, we can ask for income tax paid or we can take the tax on pro rata basis
// as per tax on total income." Applicant X (above, nothing commuted) also lets a flat now: ₹40,000 a month, municipal taxes
// ₹24,000 a year (fictional).
describe('ELIG6b: rent let now, counted after its income tax', () => {
  const XR = (rent: { upkeep?: number }): EligInput => {
    const x = X({ commute: false });
    return { ...x, applicants: [{ ...x.applicants[0], incomes: [...x.applicants[0].incomes, { kind: 'rent', verifiable: true, continuous: true, amount: 40000, taxes: 24000, upkeep: 0, ...rent }] }] };
  };
  it('the rent’s share of the tax on the whole income, by hand (D-POL-63: no tax is typed on an income)', () => {
    const e = checkedEligibility(XR({}));
    expect(e.check.notes).toEqual([]);
    const l = e.lines.find((x) => x.kind === 'rent')!;
    // By hand (the slabs of tax.json's individual, new regime): salary 2,55,460 × 12 = 30,65,520, less 75,000 = 29,90,520;
    // the rent 4,80,000 less 24,000 = 4,56,000, less 30% = 3,19,200; whole income 33,09,720. Slabs: 20,000 + 40,000 +
    // 60,000 + 80,000 + 1,00,000 + 30% × 9,09,720 (2,72,916) = 5,72,916; no surcharge under ₹50 lakh; cess 4%: 5,95,832.64.
    // The rent's share: 5,95,832.64 × 3,19,200 ÷ 33,09,720 = 57,464.0086 a year; counted 40,000 − 2,000 − 4,788.6674 =
    // 33,211.3326 a month.
    expect(l.rent).toMatchObject({ year: 480000, taxes: 24000, value: 456000, taxable: 319200, total: 3309720 });
    expect(l.rent!.totalTax).toBeCloseTo(595832.64, 6);
    expect(l.rent!.tax).toBeCloseTo(57464.0086, 3);
    expect(l.counted).toBeCloseTo(33211.3326, 3);
  });
  it('under the rebate’s limit: no tax on the rent', () => {
    const i: EligInput = { loan: 'personal', today: '2026-12-01', ratePct: 11, applicants: [{ dob: '1990-01-01', profile: 'salaried', retireAge: 60, hasOther: true, incomes: [
      { kind: 'salary', verifiable: true, continuous: true, amount: 50000, deductions: 0, hasVariable: false, hasBonus: false }, { kind: 'rent', verifiable: true, continuous: true, amount: 20000, taxes: 0, upkeep: 0 }] }] } as EligInput;
    // 6,00,000 − 75,000 + 2,40,000 × 70% = 6,93,000, under ₹12 lakh: nil.
    const l = checkedEligibility(i).lines.find((x) => x.kind === 'rent')!;
    expect([l.rent!.total, l.rent!.tax, l.counted]).toEqual([693000, 0, 20000]);
  });
  it('no tax is asked on the rent, only its municipal taxes and maintenance (D-POL-63)', async () => {
    const { questions } = await import('../engine/eligibility');
    const q = questions(XR({})).flatMap((s) => s.questions).filter((x) => x.id === 'taxes' || x.id === 'upkeep' || /tax$/i.test(x.id)).map((x) => [x.id, !!x.optional, x.answered]);
    // EL-28 point 4: optional since Rahul's 08-12-2026 review, a blank taken as nil and said under the box.
    expect(q).toEqual([['taxes', true, true], ['upkeep', true, true]]);
  });
  it('every optional question typed in has its Skip on the page (the preview walk found the rent’s tax without one)', async () => {
    const { questions } = await import('../engine/eligibility');
    const { D } = await import('../site/src/eligibility/ask');
    const i = XR({});
    const bare = questions(i).flatMap((s) => s.questions).filter((q) => q.optional)
      .map((q) => [q.id, D(q, structuredClone(i), '2026-12-01')] as const).filter(([, d]) => d.type !== 'choice' && !d.skip).map(([id]) => id);
    expect(bare).toEqual([]);
  });
  it('said under the rent: its tax, and how it was found', async () => {
    const { lineWhy, rentNote } = await import('../site/src/eligibility/words');
    const l = checkedEligibility(XR({})).lines.find((x) => x.kind === 'rent')!;
    expect(rentNote(l)).toBe('. Less ₹57,464 income tax per year, its share of the income tax');
    expect(lineWhy(l)).toContain('Its share = ₹5,95,833 tax on the whole income × ₹3,19,200 rent (its value less 30%) ÷ ₹33,09,720 whole income = ₹57,464 per year');
  });
});

describe('ELIG6c: incomes from the last ITR, each in all three years, after its share of that ITR’s tax (Rahul, D-POL-40)', () => {
  // Rahul's scenario, model-worked: a business ₹12,00,000, commission ₹2,00,000 in one year only, FD interest ₹1,00,000, an
  // exempt profit ₹3,00,000, and capital gains of ₹5,00,000 in the ITR but never counted. The ITR: gross total income
  // ₹20,00,000 (12 + 2 + 1 + 5; the exempt profit is not in it), tax ₹2,50,000.
  // By hand: the business bears 2,50,000 × 12/20 = 1,50,000, the interest 2,50,000 × 1/20 = 12,500, the exempt profit
  // none, the commission 2,50,000 × 2/20 = 25,000: ELIG23 point 4, its tick "continuous" left off no longer keeps it out.
  // The gains count nothing, so their 62,500 of the tax is not taken off.
  // A month: (12,00,000 − 1,50,000) ÷ 12 = 87,500; (2,00,000 − 25,000) ÷ 12 = 14,583.33; (1,00,000 − 12,500) ÷ 12 = 7,291.67;
  // 3,00,000 ÷ 12 = 25,000: 1,34,375.
  // Again, another way: (12 + 2 + 1 + 3 lakh − 2,50,000 × 15/20) ÷ 12 = 16,12,500 ÷ 12 = 1,34,375.
  const SCENE: EligInput = { loan: 'home', ...READY, applicants: [{ age: 45, profile: 'business', incomes: [
    { kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, all3: true },
    { kind: 'commission', verifiable: true, continuous: false, amount: 200000, all3: false }, { kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }, { kind: 'exempt', verifiable: true, continuous: true, amount: 300000, all3: true }],
  itr: { tax: 250000, total: 2000000 } }], running: 0, ratePct: 8.5 };
  it('Rahul’s scenario, by hand and again', async () => {
    const { itrNote, lineWhy } = await import('../site/src/eligibility/words');
    const e = checkedEligibility(SCENE);
    expect(e.check.notes).toEqual([]);
    expect(e.counted).toBeCloseTo(1612500 / 12, 6);
    expect(e.counted).toBeCloseTo(134375, 6);
    const by = (k: string) => e.lines.find((l) => l.kind === k)!;
    expect(by('business').profit!.tax).toBe(150000);
    expect(by('interest').itr).toEqual({ part: 100000, tax: 250000, total: 2000000, share: 12500 });
    expect(by('interest').counted).toBeCloseTo(7291.6667, 3);
    expect([by('exempt').counted, by('exempt').itr?.share]).toEqual([25000, 0]);
    expect(by('commission').counted).toBeCloseTo(175000 / 12, 6);
    expect([by('commission').out, by('commission').itr?.share]).toEqual([undefined, 25000]);
    expect(by('commission').vouched).toEqual(['verifiable']);
    expect(itrNote(by('interest'))).toBe('. Less ₹12,500 income tax per year, its share of the last ITR’s');
    expect(lineWhy(by('interest'))).toContain('less its share of the tax in the last ITR = ₹2,50,000 tax × ₹1,00,000 ÷ ₹20,00,000 income in it = ₹12,500 per year');
  });
  // EL-12 (Rahul, 01-12-2026, his own fictional case): the profit rose, the engine averaged, the words never said so.
  // By hand: FY 2025-26, 10,24,408 + 25,792 − 0 = 10,50,200; FY 2024-25, 4,48,063 + 28,697 − 0 = 4,76,760;
  // average (10,50,200 + 4,76,760) ÷ 2 = 7,63,480 a year, 63,623.33 a month. Again: (14,72,471 + 54,489) ÷ 24 = 63,623.33.
  it('ELIG11 (UX-22.7): a profit over three years, the borrower picking the latest, two years’ or three years’ average, the words saying each year', async () => {
    const { lineWhy, profitNote } = await import('../site/src/eligibility/words');
    const biz = (basis?: 'latest' | 'avg2' | 'avg3') => ({ loan: 'home', ...READY, running: 0, ratePct: 7.35, profitYear: 2026, applicants: [{ age: 41, profile: 'business',
      incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1024408, depreciation: 25792, all3: true, prior: { profit: 448063, depreciation: 28697 },
        prior2: { profit: 600000, depreciation: 30000 }, ...(basis ? { basis } : {}) }],
      itr: { tax: 0 }, itrPrior: { tax: 0 }, itrPrior2: { tax: 0 } }] }) as EligInput;
    // Model-worked by hand, no tax in any ITR: FY 2025-26 10,24,408 + 25,792 = 10,50,200; FY 2024-25 4,48,063 + 28,697 =
    // 4,76,760; FY 2023-24 6,00,000 + 30,000 = 6,30,000. Two years: 15,26,960 ÷ 2 = 7,63,480; three: 21,56,960 ÷ 3 =
    // 7,18,986.67 a year.
    const at = (b?: 'latest' | 'avg2' | 'avg3') => { const e = checkedEligibility(biz(b)); return { e, l: e.lines.find((l) => l.kind === 'business')! }; };
    expect(at('latest').l.counted).toBeCloseTo(1050200 / 12, 6);
    expect(at('avg2').l.counted).toBeCloseTo(1526960 / 24, 6);
    const three = at('avg3');
    expect([three.e.check.notes, three.e.missing]).toEqual([[], []]);
    expect(three.l.counted).toBeCloseTo(2156960 / 36, 6);
    expect(three.l.profit?.options).toEqual({ latest: 1050200, avg2: 763480, avg3: 2156960 / 3 });
    expect(lineWhy(three.l, 2026)).toContain('FY 2025-26, ₹10,24,408 profit + ₹25,792 depreciation, no tax in the ITR = ₹10,50,200; FY 2024-25, ₹4,48,063 profit + ₹28,697 depreciation, no tax in the ITR = ₹4,76,760; FY 2023-24, ₹6,00,000 profit + ₹30,000 depreciation, no tax in the ITR = ₹6,30,000. Counted: the three years’ average, ₹7,18,987 per year.');
    expect(profitNote(three.l)).toBe('. The three years’ average');
    // The pick is asked, never assumed: until it is made the latest year shows, marked as wanting the pick.
    const none = at();
    expect(none.e.missing).toEqual(['basis']);
    expect(none.l.counted).toBeCloseTo(1050200 / 12, 6);
    expect(profitNote(none.l)).toBe('. The latest year until one is picked');
  });
  it('ELIG11 (UX-22.7): a partner’s remuneration over three years, the average bearing the latest ITR’s tax by its part', () => {
    const rem = (basis?: 'latest' | 'avg2' | 'avg3', y2?: number) => checkedEligibility({ loan: 'home', ...READY, running: 0, ratePct: 8.5, applicants: [{ age: 45,
      incomes: [{ kind: 'remuneration', verifiable: true, continuous: true, amount: 900000, prior: { amount: 720000 }, ...(y2 !== undefined ? { prior2: { amount: y2 } } : {}), ...(basis ? { basis } : {}) }],
      itr: { tax: 90000, total: 900000 } }] });
    // Model-worked by hand: the ITR's tax is 10% of its income. Latest 9,00,000 − 90,000 = 8,10,000 a year; two years
    // (9,00,000 + 7,20,000) ÷ 2 = 8,10,000 − 81,000 = 7,29,000; three with 6,00,000: 22,20,000 ÷ 3 = 7,40,000 − 74,000 =
    // 6,66,000 a year, 55,500 a month.
    expect(rem('latest', 600000).counted).toBeCloseTo(810000 / 12, 6);
    expect(rem('avg2', 600000).counted).toBeCloseTo(729000 / 12, 6);
    const three = rem('avg3', 600000);
    expect([three.check.notes, three.missing, three.counted]).toEqual([[], [], 55500]);
    expect(three.lines[0].years).toEqual({ options: { latest: 900000, avg2: 810000, avg3: 740000 }, year: 740000, basis: 'avg3' });
    expect(three.lines[0].itr?.share).toBeCloseTo(74000, 6);
    // Three years picked without the third year: the latest stands, the year wanted.
    expect(rem('avg3').missing).toEqual(['prior']);
    expect(rem().missing).toEqual(['basis']);
  });
  it('the tick is asked, never assumed; nil tax asks no total; a total typed below the incomes counted is raised to them', async () => {
    const { questions } = await import('../engine/eligibility');
    const one = (l: EligInput['applicants'][number]['incomes'][number], itr?: { tax?: number; total?: number }) => eligibility({ ...SCENE, applicants: [{ age: 45, incomes: [l], itr }] });
    // ELIG23 point 4: the ticks are optional and gate nothing; the interest paid is still asked.
    expect(one({ kind: 'interest', amount: 100000 }).missing).toEqual(['interestPaid']);
    // ELIG10: interest earned less interest paid; the interest paid is asked, never taken as nil.
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000 }).missing).toEqual(['interestPaid']);
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 40000 }, { tax: 0 }).counted).toBeCloseTo(60000 / 12, 6);
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 140000 }, { tax: 0 }).counted).toBe(0);
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }).missing).toEqual(['itr']);
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }, { tax: 0 }).counted).toBeCloseTo(100000 / 12, 6);
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }, { tax: 10000 }).missing).toEqual(['itr']);
    // A total of ₹50,000 under the ₹1,00,000 counted: the whole tax, never twice it.
    expect(one({ kind: 'interest', verifiable: true, continuous: true, amount: 100000, paid: 0, all3: true }, { tax: 10000, total: 50000 }).lines[0].itr!.share).toBe(10000);
    // The salary, rent let now and the old scheme's pension are never asked the tick.
    const ids = questions({ ...SCENE, applicants: [{ age: 45, profile: 'salaried', retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 80000, deductions: 8000, hasVariable: false, hasBonus: false }, { kind: 'rent', verifiable: true, continuous: true, amount: 20000, taxes: 5000, upkeep: 0 }] }] })
      .flatMap((s) => s.questions.map((x) => x.id));
    expect(ids).not.toContain('all3');
  });
});

describe('ELIG6c: an income added by mistake can be removed (Rahul, 01-12-2026)', () => {
  // "I accidently added pension income as second income then I had no option to delete it. Fix this."
  it('removes the line, its skips go with it, the later lines’ move up, and with none left the streams are asked again', async () => {
    const { questions } = await import('../engine/eligibility');
    const { removable, removeLine } = await import('../site/src/eligibility/ask');
    const I: EligInput = { loan: 'home', ...READY, joint: false, applicants: [{ age: 45, retireAge: 60, incomes: [
      { kind: 'salary', verifiable: true, continuous: true, amount: 80000, deductions: 8000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', verifiable: true, continuous: true }, { kind: 'rent', verifiable: true, continuous: true, amount: 20000, taxes: 5000, upkeep: 0 }] }] };
    const all = () => questions(I).flatMap((s) => s.questions);
    const at = (id: 'gross' | 'amount', line: number) => ({ id, step: 'applicant', who: 1, line, answered: true }) as const;
    // ELIG10: every stream picked can be removed, the first as well; never the engine's own lines.
    expect([removable(I, at('gross', 0)), removable(I, at('amount', 1)), removable(I, at('amount', 2))]).toEqual([true, true, true]);
    expect(removable({ ...I, applicants: [{ incomes: [{ kind: 'future', amount: 1 }] }] }, at('amount', 0))).toBe(false);
    let skipped = removeLine(I, ['upkeep|1|2|', 'amount|1|1|', 'deductions|1|0|'], 1, 1);
    expect(I.applicants[0].incomes.map((l) => l.kind)).toEqual(['salary', 'rent']);
    expect(skipped).toEqual(['upkeep|1|1|', 'deductions|1|0|']);
    skipped = removeLine(I, skipped, 1, 1);
    expect(I.applicants[0].incomes.map((l) => l.kind)).toEqual(['salary']);
    expect(skipped).toEqual(['deductions|1|0|']);
    expect(all().find((q) => q.id === 'streams')).toMatchObject({ answered: true });
    skipped = removeLine(I, skipped, 1, 0);
    expect(skipped).toEqual([]);
    expect(all().find((q) => q.id === 'streams')).toMatchObject({ answered: false });
  });
  it('a running loan added by mistake goes the same way; with none left, "Loans running now" is asked again', async () => {
    const { removeLoan } = await import('../site/src/eligibility/ask');
    const I = { anyRunning: true, loans: [{ emi: 10000 }, { emi: 5000 }, {}] } as EligInput;
    let skipped = removeLoan(I, ['loanPart|0||2', 'loanPart|0||1', 'loanPart|0||0'], 1);
    expect([I.loans!.map((l) => l.emi), skipped]).toEqual([[10000, undefined], ['loanPart|0||1', 'loanPart|0||0']]);
    skipped = removeLoan(I, ['anyRunning|0||', ...skipped], 0);
    skipped = removeLoan(I, skipped, 0);
    expect([I.loans, I.anyRunning, skipped]).toEqual([[], undefined, []]);
  });
});

describe('EL-13: the borrower picks one EMI or a count of tiers, and can add an applicant or an income after the end (Rahul, 01-12-2026)', () => {
  // "User should also be able to choose tiers like whether he wants two or three or four. Calculate and present options with
  // loan amount in all three tiers and interest cost." "if I want to add another applicant with 9 years tenure then the
  // system should show me three." Figures from tests/eligibility-twin.test.ts (T3), worked again there.
  it('asks "One EMI, or tiers?" only where there is a choice, and never as a must', async () => {
    const { questions, offersRepay } = await import('../engine/eligibility');
    const repay = (i: EligInput) => questions(i).flatMap((s) => s.questions).find((q) => q.id === 'repay');
    expect(repay(T3)).toMatchObject({ optional: true, answered: false });
    expect(repay({ ...T3, repay: 2 })).toMatchObject({ answered: true });
    const alone: EligInput = { ...T3, joint: false, applicants: [T3.applicants[0]] };
    expect([offersRepay(alone), repay(alone)]).toEqual([false, undefined]);
    expect(offersRepay(F5)).toBe(true);
  });
  it('each option: its loan, what it adds to one EMI and its interest, as the engine gives them', async () => {
    const { repayOptions } = await import('../site/src/eligibility/ask');
    expect(repayOptions(T3).map((o) => [o.v, o.label, o.hint])).toEqual([
      [1, 'One EMI', '₹75,30,000 · interest ₹32,69,271'],
      [2, 'Two tiers', '₹99,26,000, ₹23,96,000 more · interest ₹87,93,833'],
      [3, 'Three tiers', '₹1,01,94,000, ₹26,64,000 more · interest ₹1,03,20,837'],
      ['principal', 'Equal principal', '₹74,41,000 · interest ₹63,51,034']]);
  });
  it('the pick leads; unpicked, the fewest tiers that carry the most', () => {
    const lead = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return [e.main, e.chosen, e.ways.tiered?.tiers.length]; };
    expect(lead(T3)).toEqual(['tiered', undefined, 3]);
    expect(lead({ ...T3, repay: 1 })).toEqual(['emi', true, 3]);
    expect(lead({ ...T3, repay: 2 })).toEqual(['tiered', true, 2]);
    expect(lead({ ...F5, repay: 'ends' })).toEqual(['ends', true, 4]);
    // Held at the asset's limit, a count that adds nothing is not offered: a ₹1.25 crore home, at RBI's 75% for a loan over ₹75 lakh, holds every count
    // of T3 from two tiers on to ₹93,75,000.
    const held = checkedEligibility({ ...T3, asset: { value: 12500000, marginPct: 20 } });
    expect([held.check.notes, held.counts?.map((c) => c.count), held.ways.tiered?.tiers.length]).toEqual([[], [1, 2], 2]);
  });
});

// ELIG8 (EL-14, Rahul 01-12-2026: "A with B's cost line, and the still screen too and C, D as well"): every way one row,
// what it repays in all, and what it gives and costs against one EMI; the pick, any way, leads the answer.
describe('ELIG8: each way to repay one row, against one EMI', () => {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  it('repays the loan and its interest, the same as its schedule month by month (a second computation)', () => {
    for (const i of [R1, T3, F5, S1, B1('paid'), G1]) {
      const e = checkedEligibility(i);
      for (const r of wayRows(e)) {
        const s = r.way.schedule, byMonth = sum(s.rows.map((x) => x.paid + (x.prepaid ?? 0)));
        expect(Math.abs(r.repaid - (r.way.largest + r.way.interest)), r.key).toBeLessThan(1);
        expect(Math.abs(byMonth - (r.way.largest + s.interest)), `${r.key} month by month`).toBeLessThan(1);
      }
    }
  });
  it('T3: tiers by count, then the other ways, each against one EMI', () => {
    const e = checkedEligibility(T3), rows = wayRows(e), emi = e.ways.emi!;
    expect(rows.map((r) => r.key).slice(0, 4)).toEqual(['emi', 'tiered-2', 'tiered-3', 'principal']);
    expect(rows.find((r) => r.main)?.key).toBe('tiered-3');
    const two = rows.find((r) => r.key === 'tiered-2')!;
    // Two tiers: ₹99,26,000 against one EMI's ₹75,30,000 (the twin's figures, tests/eligibility-twin.test.ts).
    expect(two.vs?.loan).toBe(9926000 - 7530000);
    expect(two.vs?.interest).toBeCloseTo(two.way.interest - emi.interest, 6);
    expect(rows.find((r) => r.key === 'emi')?.vs).toBeUndefined();
  });
  it('a way is beaten only by one with as large a loan and no more interest', () => {
    for (const i of [R1, T3, F5, S1]) {
      const rows = wayRows(checkedEligibility(i));
      for (const r of rows) for (const k of r.beaten) {
        const o = rows.find((x) => x.key === k)!;
        expect(o.way.largest >= r.way.largest && o.way.interest <= r.way.interest && (o.way.largest > r.way.largest || o.way.interest < r.way.interest), `${k} over ${r.key}`).toBe(true);
      }
    }
  });
  it('a way picked by name leads the answer, and the paper marks it', async () => {
    const { eligibilityDoc } = await import('../site/src/eligibility/document');
    const { docText } = await import('../site/src/doc/doc');
    const e = checkedEligibility({ ...T3, repay: 'principal' });
    expect([e.check.notes, e.main, e.chosen]).toEqual([[], 'principal', true]);
    expect(docText(eligibilityDoc({ ...T3, repay: 'principal' }, e, '2026-11-27')!)).toContain('Equal principal (selected by the applicant)');
  });
});

describe('ELIG9: the pension loan, on the guaranteed pension only (Rahul, D-POL-55)', () => {
  const PL: EligInput = { loan: 'pension', today: '2026-12-06', anyRunning: false, ratePct: 10, years: 10,
    applicants: [{ dob: '1964-06-01', exitAge: 75, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000 }] }] };
  const largest = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return e.ways[e.main!]!.largest; };
  it('PL: 40% of the gross pension kept, the rest over the tenure asked', () => {
    const e = checkedEligibility(PL);
    expect([e.missing, e.check.notes, e.main, e.ways.emi!.largest, e.horizon?.months, e.horizon?.byExit]).toEqual([[], [], 'emi', 2724000, 120, 150]);
    expect(e.pension).toEqual({ gross: 60000, tax: 0, ratePct: 0, keep: 24000, own: false, exitAge: 75 });
    expect(e.assumed).toEqual(['pensionTax', 'pensionKeep']);
  });
  it('the exit age caps the tenure; the borrower’s own take-home stands in for ours', () => {
    expect(largest({ ...PL, years: 20 })).toBe(3075000);
    const own = checkedEligibility({ ...PL, takeHome: 30000 });
    expect([own.ways.emi!.largest, own.pension?.own, own.assumed.includes('pensionKeep')]).toEqual([2270000, true, false]);
  });
  it('a loan wanted: the least gross pension that carries it', () => {
    const w = checkedEligibility({ ...PL, wanted: 4000000 }).wanted!;
    expect([w.emi, w.incomeNeeded, w.more, w.income]).toEqual([52861, 88102, 28102, 60000]);
  });
  it('a running loan: one EMI against the room left, or stepping up when it ends', () => {
    const e = checkedEligibility({ ...PL, anyRunning: true, loans: [{ emi: 8000, ends: '2029-05', pays: 'all' }] });
    expect([e.check.notes, e.ways.emi!.largest, e.ways.ends!.largest]).toEqual([[], 2118000, 2518000]);
  });
  it('PLT: a tax rate typed, over ₹15 lakh per year, ₹50,000 kept', () => {
    expect(largest({ ...PL, applicants: [{ dob: '1964-06-01', exitAge: 75, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 160000, pensionTaxPct: 20 }] }] })).toBe(5902000);
  });
  it('asks the pension, the date of birth, the exit age, the rate and the tenure; nothing defaulted', async () => {
    const { questions } = await import('../engine/eligibility');
    const map = (i: EligInput) => questions(i).map((s) => `${s.id}: ${s.questions.map((q) => q.id + (q.answered ? '' : '?')).join(' ')}`);
    expect(map(PL)).toEqual(['loan: loan', 'applicant: dob pension pensionTaxPct? exitAge', 'running: emis', 'newLoan: rate years takeHome? wanted?']);
    const blank: EligInput = { loan: 'pension', applicants: [{ incomes: [] }] };
    // ELIG23 point 11: the rate is filled from eligibility.json's, said as assumed, never missing.
    expect(eligibility(blank).missing).toEqual(['income', 'age', 'exitAge', 'running']);
    const past = checkedEligibility({ ...PL, applicants: [{ dob: '1950-01-01', exitAge: 75, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000 }] }] });
    expect(Object.keys(past.ways)).toEqual([]);
  });
  it('a blank tenure takes the longest, to the exit age (Rahul, 06-12-2026)', () => {
    // By hand: born June 1964, the loan ends by 75, so by May 2039; from December 2026, 12 years 6 months: 150 months.
    const e = checkedEligibility({ ...PL, years: undefined });
    expect([e.longest, e.horizon?.months, e.horizon?.sets, e.missing]).toEqual([150, 150, 'exit', []]);
    // Longer than the 12 years asked, so it carries more.
    expect(e.ways[e.main!]!.largest).toBeGreaterThan(largest({ ...PL, years: 12 }));
  });
  it('the paper says what is kept, not the rule behind it (D-DOC-36)', async () => {
    const { eligibilityDoc } = await import('../site/src/eligibility/document');
    const { docText } = await import('../site/src/doc/doc');
    const t = docText(eligibilityDoc(PL, checkedEligibility(PL), '2026-12-06')!);
    // What is kept prints as the engine's figure; the rule behind it is a stated assumption and stays on the page (D-DOC-36).
    expect(t).toContain('24,000');
    expect(t).not.toContain('40% of the pension before tax');
  });
});

describe('ELIG21: ChatGPT’s eligibility cases, batches 1 and 2 (13-12-2026)', () => {
  // By hand: ₹1 a month for 120 months at 10% a year is worth 75.67116 today, summed month by month (1/1.008333^k), not by
  // the closed form; a loan is rounded down to the ₹1,000.
  const PL: EligInput = { loan: 'pension', today: '2026-12-06', anyRunning: false, ratePct: 10, years: 10,
    applicants: [{ dob: '1964-06-01', exitAge: 75, incomes: [{ kind: 'pension', verifiable: true, continuous: true, amount: 60000 }] }] };
  const withPensions = (incomes: EligInput['applicants'][number]['incomes']): EligInput => ({ ...PL, applicants: [{ dob: '1964-06-01', exitAge: 75, incomes }] });
  const P = (amount: number, x: object = {}) => ({ kind: 'pension' as const, verifiable: true, continuous: true, amount, ...x });
  it('a tenure typed 0 or less is asked again, never taken as blank (elig-26)', () => {
    for (const years of [0, -3]) expect(checkedEligibility({ ...PL, years }).missing).toContain('years');
    expect(checkedEligibility({ ...PL, years: undefined }).missing).toEqual([]);
  });
  it('two pensions count together: ₹40,000 + ₹20,000 as ₹60,000; room ₹36,000 × 75.67116 = ₹27,24,162, so ₹27,24,000', () => {
    const e = checkedEligibility(withPensions([P(40000), P(20000)]));
    expect([e.check.notes, e.pension?.gross, e.ways.emi!.largest]).toEqual([[], 60000, 2724000]);
  });
  it('a pension not ticked verifiable still counts (ELIG23 point 4): ₹36,000 × 75.67116 = ₹27,24,162, so ₹27,24,000', () => {
    const e = checkedEligibility(withPensions([P(40000), P(20000, { verifiable: false })]));
    expect([e.check.notes, e.pension?.gross, e.ways.emi!.largest]).toEqual([[], 60000, 2724000]);
    const none = checkedEligibility(withPensions([P(60000, { continuous: false })]));
    expect([none.check.notes, none.nothingCounts, none.ways.emi!.largest]).toEqual([[], undefined, 2724000]);
  });
  it('untyped pensions are taxed together at the slabs: ₹80,000 + ₹80,000 as ₹1,60,000, tax ₹14,646.67 per month', () => {
    // By hand: ₹19,20,000 a year less ₹75,000 = ₹18,45,000; 5% of ₹4 to 8 lakh ₹20,000, 10% to 12 ₹40,000, 15% to 16
    // ₹60,000, 20% of ₹2,45,000 ₹49,000: ₹1,69,000, cess 4%: ₹1,75,760 a year. Room ₹1,60,000 − ₹14,646.67 − ₹50,000
    // kept = ₹95,353.33; × 75.67116 = ₹72,15,498, so ₹72,15,000.
    const e = checkedEligibility(withPensions([P(80000), P(80000)]));
    expect([e.check.notes, Math.round(e.pension!.tax * 100) / 100, e.ways.emi!.largest]).toEqual([[], 14646.67, 7215000]);
  });
  it('a rate typed taxes its own pension; one without is at the slabs (₹1,20,000 per year, nil)', () => {
    // By hand: ₹1,60,000 at 20% is ₹32,000 a month; ₹10,000 a month is ₹1,20,000 a year, under the rebate: nil. Gross
    // ₹1,70,000 is above ₹15 lakh a year, so ₹50,000 kept. Room ₹88,000 × 75.67116 = ₹66,59,062, so ₹66,59,000.
    const e = checkedEligibility(withPensions([P(160000, { pensionTaxPct: 20 }), P(10000)]));
    expect([e.check.notes, e.pension?.tax, e.pension?.keep, e.ways.emi!.largest, e.assumed.includes('pensionTax')]).toEqual([[], 32000, 50000, 6659000, true]);
  });
  it('any loan: income a bank never counts is said as such, never left without a word; the ticks keep nothing out (ELIG23 point 4)', () => {
    const e = eligibility({ loan: 'personal', today: '2026-12-06', joint: false, running: 0, anyRunning: false, ratePct: 11, years: 5,
      applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'interest', verifiable: true, continuous: false, amount: 600000, paid: 0 }] }] });
    expect([e.nothingCounts, e.missing, e.lines[0].vouched]).toEqual([undefined, ['itr'], ['verifiable']]);
    const cash = eligibility({ loan: 'personal', today: '2026-12-06', joint: false, running: 0, anyRunning: false, ratePct: 11, years: 5,
      applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'cash', amount: 600000 }] }] });
    expect([cash.nothingCounts, Object.keys(cash.ways)]).toEqual([true, []]);
  });
  it('a tenure asked past the exit age is cut to it and said (elig-12, elig-19): 20 years asked, 12 years 6 months run', async () => {
    const { working } = await import('../site/src/eligibility/words');
    const i = { ...PL, years: 20 }, e = checkedEligibility(i);
    expect([e.horizon?.asked, e.horizon?.months, e.horizon?.sets]).toEqual([240, 150, 'exit']);
    expect(working(i, e, 'pension loan')).toContain('The tenure asked for is 20 years, but the maximum tenure is 12 years 6 months: the age the loan must end by, 75.');
  });
});

describe('PROVE3: an income typed nil or a loss gives "no income to count", never a wait', () => {
  const LOSS: EligInput = { loan: 'personal', today: '2026-12-06', joint: false, running: 0, ratePct: 11,
    applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: -200000 }] }] };
  it('no income to count, nothing missing, and the loss answers the profit', async () => {
    const e = eligibility(LOSS);
    expect([e.noIncome, e.missing, Object.keys(e.ways)]).toEqual([true, [], []]);
    const { questions } = await import('../engine/eligibility');
    expect(questions(LOSS).find((s) => s.id === 'applicant')!.questions.map((q) => q.id + (q.answered ? '' : '?')).join(' ')).toBe('dob name? does? streams profit');
    expect(eligibility({ ...LOSS, applicants: [{ age: 40, profile: 'business', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 0 }] }] }).noIncome).toBe(true);
    expect(eligibility({ ...LOSS, applicants: [{ age: 40, profile: 'business', incomes: [] }] }).noIncome).toBeUndefined();
  });
  it('the line says it, with what would change it; no paper of no answer', async () => {
    const { eligibilityDoc } = await import('../site/src/eligibility/document');
    const { NO_INCOME_LINE } = await import('../site/src/eligibility/words');
    expect(NO_INCOME_LINE).toMatch(/^None of the income given can be counted: .* would change this\.$/);
    expect(eligibilityDoc(LOSS, eligibility(LOSS), '2026-12-06')).toBeUndefined();
  });
});

// EL-21 (Rahul, 08-12-2026): "Every income stream earned incurs some expenses, like rent incurs municipal taxes,
// maintainence expenses and salary incurs salary slip deductions ( ask if they include taxes as well) business net profit
// incurs tax etc. User Either provides each income streamwise tax or one consolidated tax figure and in case only part
// income is considered then we can ask for total itr income and itr tax and calculate pro rata tax on part income."
// Fictional applicants, worked by hand below (model-worked until Rahul confirms them).
// D-POL-63 (Rahul, 08-12-2026, EL-23): "For each year Ask tax deduction once at the end and tax deduction is not per
// inform stream." So each year's return, its tax and its total income, is the applicant's, and every income that counts
// bears its share by its part of that year's income.
describe('EL-21, D-POL-63: each income less its expenses, and its share of the year’s tax', () => {
  const T = { verifiable: true, continuous: true };
  const base = { loan: 'personal' as const, today: '2026-12-01', ratePct: 11 };
  const lines = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return e; };
  it('one tax per year for the applicant: a profit and interest each bear their share, farm income none', () => {
    const e = lines({ ...base, applicants: [{ dob: '1986-12-01', itr: { tax: 132000, total: 1320000 }, incomes: [
      { kind: 'business', ...T, amount: 1200000, depreciation: 100000 },
      { kind: 'interest', ...T, amount: 120000, paid: 0 }, { kind: 'farm', ...T, amount: 60000 }] }] });
    // The return: ₹1,32,000 of tax on ₹13,20,000, a tenth. The profit's share 1,20,000: 12,00,000 + 1,00,000 − 1,20,000 =
    // 11,80,000 a year, 98,333.33 a month. The interest's share 12,000: 1,20,000 − 12,000 = 1,08,000 a year, 9,000 a month.
    // Farm income bears no tax: 60,000 ÷ 12 = 5,000 a month. Again: (13,20,000 + 1,00,000 − 1,32,000 + 60,000) ÷ 12 = 1,12,333.33.
    expect(e.lines.map((l) => Math.round(l.counted * 100) / 100)).toEqual([98333.33, 9000, 5000]);
    expect(Math.round((e.counted as number) * 100) / 100).toBe(112333.33);
    expect(e.missing).not.toContain('itr');
  });
  it('the year before: its profit bears its share of that year’s return, the applicant’s', () => {
    const one = (itrPrior: { tax: number; total?: number }) => lines({ ...base, applicants: [{ dob: '1986-12-01', itr: { tax: 150000, total: 1200000 }, itrPrior, incomes: [
      { kind: 'business', ...T, amount: 1200000, depreciation: 100000, prior: { profit: 1000000, depreciation: 80000 }, basis: 'avg2' }] }] });
    // This year 12,00,000 + 1,00,000 − 1,50,000 = 11,50,000; the year before 10,00,000 + 80,000 − 1,20,000 = 9,60,000; the
    // two years' average 10,55,000, a month 87,916.67.
    expect(one({ tax: 120000, total: 1000000 }).lines[0].counted).toBeCloseTo(87916.6667, 3);
    // That year's return held ₹2,00,000 of other income: the profit's share 1,20,000 × 10 ÷ 12 = 1,00,000; 9,80,000; the
    // average (11,50,000 + 9,80,000) ÷ 2 = 10,65,000, a month 88,750.
    expect(one({ tax: 120000, total: 1200000 }).lines[0].counted).toBe(88750);
    // Its tax above nil and its total income not typed: the year waits, said.
    const e = checkedEligibility({ ...base, applicants: [{ dob: '1986-12-01', itr: { tax: 150000, total: 1200000 }, itrPrior: { tax: 120000 }, incomes: [
      { kind: 'business', ...T, amount: 1200000, depreciation: 100000, prior: { profit: 1000000, depreciation: 80000 }, basis: 'avg2' }] }] });
    expect([e.missing.includes('prior'), e.provisional]).toEqual([true, true]);
  });
  it('two businesses: each earlier year’s tax is shared between them by that year’s profits', () => {
    const e = lines({ ...base, applicants: [{ dob: '1986-12-01', itr: { tax: 100000, total: 1000000 }, itrPrior: { tax: 50000, total: 1000000 }, incomes: [
      { kind: 'business', ...T, amount: 600000, depreciation: 0, prior: { profit: 400000, depreciation: 0 }, basis: 'avg2' },
      { kind: 'profession', ...T, amount: 400000, depreciation: 0, prior: { profit: 600000, depreciation: 0 }, basis: 'avg2' }] }] });
    // The first: 6,00,000 − 60,000 = 5,40,000 and 4,00,000 − 20,000 = 3,80,000; the average 4,60,000, a month 38,333.33.
    // The second: 4,00,000 − 40,000 = 3,60,000 and 6,00,000 − 30,000 = 5,70,000; the average 4,65,000, a month 38,750.
    // Again, together: (20,00,000 − 1,50,000) ÷ 2 ÷ 12 = 77,083.33.
    expect(e.lines.map((l) => Math.round(l.counted * 100) / 100)).toEqual([38333.33, 38750]);
    expect(Math.round((e.counted as number) * 100) / 100).toBe(77083.33);
  });
  it('the year’s tax not typed: the income counts nothing yet, and it is asked', () => {
    const e = checkedEligibility({ ...base, applicants: [{ dob: '1986-12-01', incomes: [{ kind: 'commission', ...T, amount: 600000 }] }] });
    expect([e.lines[0].out, e.lines[0].counted, e.missing.includes('itr'), e.provisional]).toEqual(['itr', 0, true, true]);
  });
  it('a salary whose deductions hold no income tax: its share of the return’s tax, by its part of the return’s income', () => {
    const i: EligInput = { ...base, applicants: [{ dob: '1986-12-01', retireAge: 60, itr: { tax: 180000, total: 1500000 }, incomes: [
      { kind: 'salary', ...T, amount: 100000, deductions: 12000, taxIn: false, hasVariable: false, hasBonus: false }, { kind: 'interest', ...T, amount: 300000, paid: 0 }] }] };
    const e = lines(i);
    // The salary a year 12,00,000 of the 15,00,000: 1,80,000 × 12 ÷ 15 = 1,44,000, 12,000 a month: 1,00,000 − 12,000 −
    // 12,000 = 76,000. The interest 3,00,000 of the 15,00,000: 36,000; (3,00,000 − 36,000) ÷ 12 = 22,000.
    expect(e.lines.map((l) => l.counted)).toEqual([76000, 22000]);
    // The deductions said to hold the tax (or left blank): the salary bears no more, the interest its own part as before.
    const held = lines({ ...i, applicants: [{ ...i.applicants[0], incomes: [{ ...i.applicants[0].incomes[0], taxIn: true }, i.applicants[0].incomes[1]] }] });
    expect(held.lines.map((l) => l.counted)).toEqual([88000, 22000]);
  });
  it('rent: less the municipal taxes, the maintenance and its tax; a blank maintenance a stated nil (EL-28 point 4)', () => {
    const rent = { kind: 'rent' as const, ...T, amount: 40000, taxes: 24000 };
    const e = lines({ ...base, applicants: [{ dob: '1986-12-01', incomes: [{ ...rent, upkeep: 36000 }] }] });
    // The rent alone: 4,80,000 − 24,000 = 4,56,000, less 30% = 3,19,200 of income, under the rebate's limit: no tax.
    // 40,000 − 24,000 ÷ 12 (2,000) − 36,000 ÷ 12 (3,000) = 35,000 a month.
    expect(e.lines[0].counted).toBe(35000);
    // Blank maintenance is nil (Rahul, 08-12-2026): 40,000 − 2,000 = 38,000 a month, and said as assumed.
    const blank = checkedEligibility({ ...base, applicants: [{ dob: '1986-12-01', incomes: [rent] }] });
    expect([blank.lines[0].out, blank.lines[0].counted, blank.missing.includes('upkeep'), blank.assumed.includes('rentNil'), blank.check.notes]).toEqual([undefined, 38000, false, true, []]);
  });
});

describe('ELIG13: the sheet reads these from the engine', () => {
  it('a month as a year and a year as a month', () => {
    // 40,000 a month × 12 = 4,80,000 a year; 12,00,000 a year ÷ 12 = 1,00,000 a month.
    expect([otherPeriod(40000, 'month'), otherPeriod(1200000, 'year')]).toEqual([480000, 100000]);
  });
  it('a counted line names its row among the applicant’s incomes', () => {
    const T = { verifiable: true, continuous: true };
    const e = eligibility({ loan: 'personal', today: '2026-12-01', ratePct: 11, applicants: [{ dob: '1986-12-01', retireAge: 60, incomes: [
      { kind: 'cash', amount: 5000 }, { kind: 'salary', ...T, amount: 100000, deductions: 12000, hasVariable: false, hasBonus: false }, { kind: 'rent', ...T, amount: 40000, taxes: 0, upkeep: 0 }] }] });
    expect(e.lines.filter((l) => l.kind !== 'cash').map((l) => [l.kind, l.line])).toEqual([['salary', 1], ['rent', 2]]);
  });
});

describe('ELIG14: a rent taxed beside interest earned less interest paid, worked by hand', () => {
  // One salary of ₹80,000 a month (no deductions), a rent of ₹20,000 a month (taxes and maintenance blank: nil), interest
  // earned ₹3,00,000 a year less ₹1,00,000 paid on money borrowed (s.57(iii) of the Income-tax Act 1961: the interest
  // net, as the return shows it); the last ITR's tax ₹60,000 on ₹15,00,000.
  // Taxed today: salary 9,60,000 − 75,000 standard deduction = 8,85,000; rent 2,40,000 × 70% = 1,68,000; interest
  // 2,00,000: 12,53,000. New-regime slabs: 20,000 + 40,000 + 15% of 53,000 = 67,950, cut by marginal relief (s.87A) to the
  // 53,000 above 12,00,000; with 4% cess 55,120. The rent's share: 55,120 × 1,68,000 ÷ 12,53,000 = 7,390.39 a year.
  // The interest's share of the ITR's tax: 60,000 × 2,00,000 ÷ 15,00,000 = 8,000. Counted a month: 80,000 +
  // (20,000 − 7,390.39 ÷ 12 = 19,384.13) + (2,00,000 − 8,000) ÷ 12 = 16,000: ₹1,15,384.13. Taxing the interest before what
  // was paid (12,53,000 → 13,53,000) would give the rent 10,711.6 of tax and ₹1,15,107.35: the check did, and withheld it.
  it('counts ₹1,15,384.13 per month and the check agrees', () => {
    const T = { verifiable: true, continuous: true };
    const e = checkedEligibility({ loan: 'home', ...READY, joint: false, applicants: [{ age: 35, retireAge: 60, itr: { tax: 60000, total: 1500000 }, incomes: [
      { kind: 'salary', ...T, amount: 80000, ...SAL }, { kind: 'rent', ...T, amount: 20000 }, { kind: 'interest', ...T, amount: 300000, paid: 100000 }] }], running: 0, ratePct: 8.5 });
    expect(e.check.notes).toEqual([]);
    expect(Math.round((e.counted ?? NaN) * 100) / 100).toBe(115384.13);
  });
});

describe('ELIG15b: the loan asked repaid each way, judged on its first EMI and its interest in all (EL-19 point 6)', () => {
  // A made-up salaried case: 1,20,000 a month less 20,000 of deductions, born 10-04-1985, retiring at 60, 9%, 20 years asked
  // (so 220 months to the month of retirement), a 5% step-up asked; 30,00,000 wanted.
  const P1: EligInput = { loan: 'home', purpose: 'ready', today: '2026-12-01', home: 'own-live', letting: false,
    asset: { value: 9000000, marginPct: 20 }, ratePct: 9, running: 0, anyRunning: false, joint: false, years: 20, wanted: 3000000, stepPct: 5,
    applicants: [{ profile: 'salaried', dob: '1985-04-10', retireAge: 60, hasOther: false, incomes: [
      { kind: 'salary', verifiable: true, continuous: true, amount: 120000, deductions: 20000, hasVariable: false, hasBonus: false }] }] } as EligInput;

  it('equal principal and step-up, worked by hand', () => {
    const e = checkedEligibility(P1), w = e.wanted!, r = 9 / 1200, P = 3000000, n = 220;
    expect(e.check.notes).toEqual([]);
    expect(Object.keys(w.ways ?? {})).toEqual(['principal', 'step']);
    // Equal principal: 30,00,000 ÷ 220 = 13,636.36, the schedule's 13,637 a month (up to the rupee), 13,497 in the last;
    // the first instalment 13,637 + 30,00,000 × 0.75% = 36,137. Interest: 0.75% of every month's opening balance,
    // Σ (30,00,000 − 13,637 × (k − 1)) for k = 1 to 220 = 33,14,84,670, × 0.75% = 24,86,135.03; each month rounded to the
    // rupee, within half a rupee a month.
    const pr = w.ways!.principal!;
    expect([pr.first, pr.last, pr.months]).toEqual([13637 + 22500, 13497 + Math.round(13497 * r), 220]);
    expect(Math.abs(pr.interest - (n * P - 13637 * (219 * 220) / 2) * r)).toBeLessThan(n / 2);
    // Step-up 5% a year: the first EMI is 30,00,000 ÷ Σ 1.05^⌊(k − 1) ÷ 12⌋ × 1.0075^−k over 220 months, up to the rupee.
    let S = 0;
    for (let k = 1; k <= n; k++) S += Math.pow(1.05, Math.floor((k - 1) / 12)) / Math.pow(1 + r, k);
    const st = w.ways!.step!;
    expect(Math.abs(st.first - P / S)).toBeLessThan(1);
    // 19,922 is under the month's interest, 22,500: the balance grows at first, and the plan says so.
    expect(st.first).toBeLessThan(22500);
    expect(st.grows?.from).toBe(1);
    // The picks among every plan: the least interest is equal principal; the lowest first EMI is the step-up, said to cost the most.
    const least = askedPlans(e, 'interest')!, first = askedPlans(e, 'first')!;
    expect(least.plans.map((x) => x.key)).toEqual(['emi', 'principal', 'step']);
    expect([least.pick.key, least.pick.first, least.pick.last, least.pick.interest]).toEqual(['principal', pr.first, pr.last, pr.interest]);
    expect([first.pick.key, first.pick.most, first.pick.lowest, first.pick.vsEmi]).toEqual(['step', true, true, st.interest - w.interest]);
    expect(askedPlans(e)!.pick.key).toBe('emi');
  });

  it('part repaid at retirement for the loan asked (G1, 60,00,000 wanted), worked by hand', () => {
    const e = checkedEligibility({ ...G1, wanted: 6000000 }), r = 8.5 / 1200;
    expect(e.check.notes).toEqual([]);
    const x = e.wanted!.ways!.retire!;
    // The way's EMI to retirement scaled to the loan asked: 1,10,000 × 60,00,000 ÷ 1,21,13,726.87 = 54,483.6, down to the rupee.
    expect(x.first).toBe(Math.floor((110000 * 6000000) / 12113726.87));
    // The balance after 41 such EMIs: 60,00,000 × 1.00708^41 − 54,483 × (1.00708^41 − 1) ÷ r, within the months' rounding.
    const g = Math.pow(1 + r, 41), B = 6000000 * g - (54483 * (g - 1)) / r;
    expect(Math.abs(x.retire!.balance - B)).toBeLessThan(21);
    // Half of it repaid from the benefits, and the rest over 180 months: (B − B ÷ 2) × r ÷ (1 − 1.00708^−180).
    expect(x.retire!.prepaid).toBe(Math.round(x.retire!.balance / 2));
    expect(Math.abs(x.retire!.after - ((x.retire!.balance - x.retire!.prepaid) * r) / (1 - Math.pow(1 + r, -180)))).toBeLessThan(1);
    // The interest in all: every rupee paid beyond the loan.
    expect(x.interest).toBe(41 * 54483 + x.retire!.prepaid + 179 * x.retire!.after + x.last - 6000000);
    const p = askedPlans(e, 'interest')!, plan = p.plans.find((y) => y.key === 'retire')!;
    expect([plan.atRetire, plan.tiers]).toEqual([x.retire!.prepaid, [{ from: 1, to: 41, emi: 54483, room: 110000 }, { from: 42, to: 221, emi: x.retire!.after, room: 54000 }]]);
    // The tiers held for the least interest still cost less than part repaid at retirement here.
    expect(p.pick.key).toBe('leastInterest');
    expect(p.pick.interest).toBeLessThan(plan.interest);
  });

  it('the check withholds a way for the loan asked that breaks its rule', () => {
    const e = eligibility(P1), w = structuredClone(e);
    const rows = w.wanted!.ways!.principal!.schedule.rows;
    rows[5] = { ...rows[5], paid: rows[5].paid + 100, principal: rows[5].principal + 100 };
    rows[6] = { ...rows[6], paid: rows[6].paid - 100, principal: rows[6].principal - 100 };
    expect(checkEligibility(P1, w).notes.some((n) => n.startsWith('the loan wanted, principal: month 6 repays'))).toBe(true);
    const far = structuredClone(e);
    far.wanted!.ways!.step!.largest = 3100000;
    expect(checkEligibility(P1, far).notes).toContain('the loan wanted, step: offered where it cannot be');
  });
});

describe('COPY2 (P0-05): the limit named is the one that holds the loan', async () => {
  const { eligibilityDoc } = await import('../site/src/eligibility/document');
  const { docText } = await import('../site/src/doc/doc');
  const { working } = await import('../site/src/eligibility/words');
  it('a loan held by the property says the property allows it; one held by the income says the income supports it', () => {
    // R1's income carries ₹1.69 crore (above); a ₹1 crore home at a 20% margin holds it to ₹75 lakh, and ₹50 lakh wanted fits.
    const held: EligInput = { ...R1, asset: { value: 10000000, marginPct: 20 }, wanted: 5000000 }, free: EligInput = { ...R1, wanted: 5000000 };
    const e = checkedEligibility(held), f = checkedEligibility(free);
    expect([e.limit, e.wanted?.fits, f.limit, f.wanted?.fits]).toEqual(['property', true, 'income', true]);
    const said = (i: EligInput, x: typeof e) => `${docText(eligibilityDoc(i, x, '2026-12-14')!)} ${working(i, x, 'home loan').join(' ')}`;
    const capped = said(held, e), open = said(free, f);
    expect(capped).toMatch(/is within the ₹75,00,000 permitted on the property/);
    expect(capped).toMatch(/₹75,00,000, the most the property allows/);
    expect(capped).not.toMatch(/₹75,00,000 the income supports|₹75,00,000, the most the income supports/);
    expect(open).toMatch(/is within the ₹[\d,]+ supported by the income/);
    expect(open).toMatch(/₹[\d,]+, the most the income supports/);
    expect(open).not.toMatch(/the ₹[\d,]+ the property allows|the most the property allows/);
  });
});
