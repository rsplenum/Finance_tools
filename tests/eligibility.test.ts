/**
 * ELIG1: loan eligibility from income, on Rahul's norms (engine/data/eligibility.json, 27-11-2026). Rule 15: each figure
 * from outside the model and worked a second way: by hand below, and in Python by scripts/eligibility-model.py, which sums
 * each month's value today in 40-digit decimals (not the engine's closed forms) and tries every cut into tiers. Every
 * case is fictional and model-worked until Rahul confirms. r = 8.5/1200 a month unless said; a(n) = (1 − (1+r)^−n) ÷ r.
 *
 * Public: the EMI of ₹10,00,000 at 10% a year over 20 years is ₹9,650.22 (the standard reducing-balance EMI's common
 * example, as lenders' EMI calculators show it); in Python 1000000*(10/1200)*(1+10/1200)**240/((1+10/1200)**240-1) = 9650.2164.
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
 *   Equal principal (Python, every tenure tried): 1,04,49,557.52 over 205 months → ₹1,04,49,000.
 *   Step-up 5% a year, the income taken to rise as much (Python): 1,69,21,211.46 over 180 months → ₹1,69,21,000.
 *   ₹2 crore over 180 months: EMI ₹1,96,948 (Python ceil of 2e7 × r ÷ (1 − (1+r)^−180)); the income x with x − 50,000 ≥
 *     1,96,948 is ₹2,46,948, ₹71,948 more than ₹1,75,000.
 *
 * F4, four tiers: four applicants aged 30, 50, 57 and 64, each business ₹4,00,000 a year (₹33,333.33 a month); exits at
 *   months 540, 300, 216 and 132; a home loan runs 360 months at most. Rooms: 1–132 ₹83,333.33 (₹16 lakh a year, ₹50,000
 *   kept); 133–216 ₹60,000; 217–300 ₹40,000; 301–360 ₹20,000. Python: one EMI 71,30,800.88 over 132 months → ₹71,30,000;
 *   tiers 92,90,296.76 → ₹92,90,000; equal principal 77,64,239.16 over 274 months → ₹77,64,000.
 *
 * S1, rent and future rent: aged 35, retiring at 60, salary ₹80,000 a month, rent ₹20,000 a month with municipal taxes
 *   ₹12,000 a year, future rent on a ₹50 lakh flat, living in a home they own, running EMIs ₹8,000.
 *   Counted 80,000 + (20,000 − 1,000) + 60% × 3.5% × 50,00,000 ÷ 12 = 80,000 + 19,000 + 8,750 = ₹1,07,750 (3.5%: Rahul,
 *   28-11-2026, D-POL-30); kept 40%, ₹43,100; room ₹56,650 for 300 months, then 27,750 − 11,100 − 8,000 = ₹8,650 to
 *   month 360. One EMI 56,650 × a(300) = 70,35,282.49 → ₹70,35,000; tiers 70,86,015.37 → ₹70,86,000: ₹51,000 more, under
 *   10%, so one EMI leads and the page offers the ₹51,000. Equal principal: 56,650 ÷ (1/300 + 0.085/12) = ₹54,38,400 → ₹54,38,000. Living away from their own home, the future rent counts nothing: ₹99,000
 *   counted, ₹51,400 of room, ₹63,83,000.
 *
 * B1, possession in 24 months: aged 40, retiring at 60 (240 months), salary ₹1,00,000, room ₹60,000 for months 25–240.
 *   Interest paid: 60,000 × a(216) = 66,26,484.73 → ₹66,26,000 (its interest, ₹46,934 a month, fits the room till then).
 *   Interest added: 66,26,484.73 ÷ (1+r)^24 = 55,93,883.19 → ₹55,93,000.
 *
 * P74: aged 74, pension ₹60,000 a month, 9%: 12 months at ₹36,000: 36,000 × a(12) at 9/1200 = 4,11,656.86 → ₹4,11,000.
 * Edge: business ₹15,00,000 a year exactly: ₹1,25,000 a month, 40% kept is ₹50,000, the same as above the line.
 * Ends: aged 30, retiring at 58, salary ₹60,000, running EMIs ₹20,000 of which ₹12,000 ends after 18 months, a vehicle
 *   loan (84 months) at 9.5%: room ₹16,000 for months 1–18, ₹28,000 after. Python: one EMI 9,78,953.62 → ₹9,78,000;
 *   tiers 15,12,590.89 → ₹15,12,000, 54.6% more.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TAKE_HOME, TIERS, eligibility, type EligInput, type WayId } from '../engine/eligibility';
import { checkEligibility, checkedEligibility } from '../engine/eligibility-check';
import { lakhCrore, principalFromEmi } from '../engine/util';

const R1: EligInput = { loan: 'home', applicants: [{ age: 50, incomes: [{ kind: 'business', amount: 1200000 }] }, { age: 60, incomes: [{ kind: 'profession', amount: 900000 }] }],
  running: 0, ratePct: 8.5, wanted: 20000000, stepPct: 5 };
const F4: EligInput = { loan: 'home', applicants: [30, 50, 57, 64].map((age) => ({ age, incomes: [{ kind: 'business' as const, amount: 400000 }] })), running: 0, ratePct: 8.5 };
const S1: EligInput = { loan: 'home', applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', amount: 80000 }, { kind: 'rent', amount: 20000, taxes: 12000 }, { kind: 'future', amount: 5000000 }] }],
  home: 'own-live', running: 8000, ratePct: 8.5, wanted: 6000000 };
const B1 = (interest: 'paid' | 'added'): EligInput => ({ loan: 'home', applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', amount: 100000 }] }], running: 0, ratePct: 8.5, build: { months: 24, interest } });
const ENDS: EligInput = { loan: 'vehicle', applicants: [{ age: 30, retireAge: 58, incomes: [{ kind: 'salary', amount: 60000 }] }], running: 20000, ends: [{ emi: 12000, monthsLeft: 18 }], ratePct: 9.5 };

const largest = (i: EligInput) => { const e = checkedEligibility(i); expect(e.check.notes).toEqual([]); return Object.fromEntries(Object.entries(e.ways).map(([k, w]) => [k, w!.largest])); };

describe('ELIG1 eligibility', () => {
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
    expect(e.split).toEqual({ keep: 50000, running: 0, emi: 125000, left: 0 });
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

  it('S1: rent less its municipal taxes, future rent at 60% of 3.5% only while living in a home they own', () => {
    const e = checkedEligibility(S1);
    expect(e.check.notes).toEqual([]);
    expect(e.lines.map((l) => Math.round(l.counted * 100) / 100)).toEqual([80000, 19000, 8750]);
    expect(e.counted).toBe(107750);
    expect(e.keep).toBeCloseTo(43100, 6);
    expect(e.room).toBeCloseTo(56650, 6);
    expect(largest(S1)).toEqual({ emi: 7035000, tiered: 7086000, principal: 5438000 });
    expect(e.main).toBe('emi');
    expect(e.more).toBe(51000);
    expect(e.wanted).toMatchObject({ fits: true, emi: 48314 });
    const away = checkedEligibility({ ...S1, home: 'own-away', wanted: undefined });
    expect(away.lines[2]).toMatchObject({ counted: 0, out: 'notHome' });
    expect(away.counted).toBe(99000);
    expect(away.ways.emi!.largest).toBe(6383000);
  });

  it('B1: no instalment till possession; interest paid keeps the loan whole, added it shrinks it', () => {
    expect(largest(B1('paid'))).toEqual({ emi: 6626000, principal: 5122000 });
    expect(largest(B1('added'))).toEqual({ emi: 5593000, principal: 4324000 });
    const added = checkedEligibility(B1('added')).ways.emi!;
    expect(added.atPossession).toBeCloseTo(6626484.73, 1);
    expect(added.tiers[0]).toMatchObject({ from: 25, to: 240 });
    expect(added.schedule.rows.slice(0, 24).every((r) => r.paid === 0)).toBe(true);
  });

  it('the take-home floor: 40% up to ₹15 lakh a year, ₹50,000 a month above; the line meets itself', () => {
    const at = (amount: number) => checkedEligibility({ loan: 'home', applicants: [{ age: 40, incomes: [{ kind: 'business', amount }] }], running: 0, ratePct: 8.5 });
    expect(at(1500000).keep).toBeCloseTo(50000, 6);
    expect(at(1500012).keep).toBe(TAKE_HOME.aboveMonth);
    expect(at(1200000).keep).toBeCloseTo(40000, 6);
    expect(at(1500000).ways.emi!.largest).toBe(9754000);
  });

  it('a running loan that ends raises the room after it, and tiers carry that too', () => {
    const e = checkedEligibility(ENDS);
    expect(e.check.notes).toEqual([]);
    expect(e.stretches.map((x) => [x.from, x.to, x.room])).toEqual([[1, 18, 16000], [19, 84, 28000]]);
    expect(largest(ENDS)).toMatchObject({ emi: 978000, tiered: 1512000 });
  });

  it('extremes: the last year before 75, past 75, no room, cash alone, a rate of 0, ₹500 crore a year', () => {
    expect(largest({ loan: 'home', applicants: [{ age: 74, incomes: [{ kind: 'pension', amount: 60000 }] }], running: 0, ratePct: 9 })).toMatchObject({ emi: 411000 });
    expect(checkedEligibility({ loan: 'home', applicants: [{ age: 75, incomes: [{ kind: 'pension', amount: 60000 }] }], running: 0, ratePct: 9 }).noTenure).toBe(true);
    const full = checkedEligibility({ loan: 'home', applicants: [{ age: 30, retireAge: 60, incomes: [{ kind: 'salary', amount: 50000 }] }], running: 30000, ratePct: 9 });
    expect([full.noRoom, full.ways]).toEqual([true, {}]);
    const cash = checkedEligibility({ loan: 'home', applicants: [{ age: 40, incomes: [{ kind: 'cash', amount: 500000 }] }], running: 0, ratePct: 8.5 });
    expect([cash.nothingCounts, cash.ways]).toEqual([true, {}]);
    // At 0% a ₹30,000 room carries 30,000 × 60 = ₹18,00,000 over a personal loan's 5 years, either way.
    expect(largest({ loan: 'personal', applicants: [{ age: 30, retireAge: 60, incomes: [{ kind: 'salary', amount: 50000 }] }], running: 0, ratePct: 0 })).toEqual({ emi: 1800000, principal: 1800000 });
    const huge = checkedEligibility({ loan: 'home', applicants: [{ age: 25, incomes: [{ kind: 'business', amount: 500000000 }] }], running: 0, ratePct: 8.5 });
    expect(huge.check.notes).toEqual([]);
    expect(huge.ways.emi!.largest).toBeGreaterThan(5e9);
  });

  it('never defaults a missing fact: each is asked, and the result stays provisional', () => {
    const base = { loan: 'home' as const, running: 0, ratePct: 8.5 };
    const noRetire = eligibility({ ...base, applicants: [{ age: 35, incomes: [{ kind: 'salary', amount: 80000 }] }] });
    expect([noRetire.missing, noRetire.provisional, noRetire.ways]).toEqual([['retire'], true, {}]);
    const noTaxes = checkedEligibility({ ...base, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', amount: 80000 }, { kind: 'rent', amount: 20000 }] }] });
    expect(noTaxes.missing).toEqual(['taxes']);
    expect(noTaxes.lines[1]).toMatchObject({ counted: 0, out: 'taxes' });
    expect(noTaxes.check.notes).toEqual([]);
    const noHome = eligibility({ ...base, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'future', amount: 5000000 }, { kind: 'salary', amount: 80000 }] }] });
    expect(noHome.missing).toEqual(['home']);
    expect(eligibility({ ...base, running: undefined, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', amount: 80000 }] }] }).missing).toEqual(['running']);
    expect(eligibility({ ...base, ratePct: undefined, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', amount: 80000 }] }] }).ways).toEqual({});
    expect(eligibility({ ...base, applicants: [{ incomes: [{ kind: 'business', amount: 1200000 }] }] }).missing).toEqual(['age']);
    expect(eligibility({ ...base, build: { months: 24 }, applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', amount: 80000 }] }] }).missing).toEqual(['build']);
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

  it('a sweep of 80 fixed cases agrees with the Python model to the thousand (tests/fixtures/eligibility-python.json)', () => {
    const cases: { case: EligInput; python: Partial<Record<WayId, [string, number]>> }[] = JSON.parse(readFileSync('tests/fixtures/eligibility-python.json', 'utf8'));
    let ways = 0;
    for (const { case: c, python } of cases) {
      const e = checkedEligibility(c);
      expect(e.check.notes).toEqual([]);
      for (const id of new Set([...Object.keys(python), ...Object.keys(e.ways)]) as Set<WayId>) {
        const p = python[id] ? Number(python[id]![0]) : 0, w = e.ways[id];
        // The engine rounds down to the thousand and lowers a step if the rounded-up EMI would not fit: never above the
        // Python figure, never ₹2,000 below it; a way below ₹2,000 may be dropped.
        if (!w) { expect(p).toBeLessThan(2000); continue; }
        expect(p - w.largest).toBeGreaterThanOrEqual(0);
        expect(p - w.largest).toBeLessThan(2000);
        ways++;
      }
      if (e.ways.tiered && e.ways.emi) expect(e.main === 'tiered').toBe(e.morePct! >= TIERS.mainFromPct);
      if (e.ways.tiered) expect(e.ways.tiered.tiers.length).toBeLessThanOrEqual(TIERS.most);
    }
    expect(ways).toBeGreaterThan(200);
  });

  it('a random sweep: every case agrees with its own second computation', () => {
    const kinds = ['salary', 'director', 'business', 'profession', 'share', 'pension', 'rent', 'future', 'farm', 'interest', 'cash', 'other'] as const;
    const loans = ['home', 'property', 'vehicle', 'personal'] as const;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 200; k++) {
      const applicants = Array.from({ length: 1 + (k % 4) }, (_, j) => ({ age: 21 + Math.floor(rnd() * 54), retireAge: 58 + (j % 3) * 2,
        incomes: [{ kind: kinds[(k + j) % kinds.length], amount: Math.round(rnd() * 3e6) + 5000, taxes: Math.round(rnd() * 20000) }] }));
      const i: EligInput = { loan: loans[k % 4], applicants, running: Math.round(rnd() * 6e4), ratePct: 6 + Math.round(rnd() * 100) / 10, home: k % 3 ? 'own-live' : 'none',
        wanted: Math.round(rnd() * 3e7), ...(k % 5 === 0 ? { build: { months: 6 + (k % 30), interest: k % 2 ? 'paid' as const : 'added' as const } } : {}), ...(k % 3 === 0 ? { stepPct: 5 } : {}) };
      expect(checkEligibility(i).notes).toEqual([]);
    }
  });
});

describe('ELIG1 paper', async () => {
  const { eligibilityDoc } = await import('../site/src/eligibility/document');
  const { docText } = await import('../site/src/doc/doc');
  const engineAmounts = (i: EligInput, e: ReturnType<typeof checkedEligibility>) => {
    const n: (number | undefined)[] = [e.counted, e.keep, e.room, e.running, e.more, TAKE_HOME.aboveMonth, i.wanted, i.running,
      ...i.applicants.flatMap((a) => a.incomes.flatMap((l) => [l.amount, l.taxes])),
      ...e.lines.flatMap((l) => [l.amount, l.monthly, l.counted]), ...e.stretches.flatMap((x) => [x.income, x.keep, x.running, x.room]),
      ...(e.split ? Object.values(e.split) : []), ...(e.wanted ? [e.wanted.amount, e.wanted.emi, e.wanted.need, e.wanted.incomeNeeded, e.wanted.more, e.wanted.income, e.wanted.running] : []),
      ...Object.values(e.ways).flatMap((w) => [w!.largest, w!.worth, w!.first, w!.last, w!.room, w!.atPossession, w!.paidCap, ...w!.tiers.flatMap((t) => [t.room, t.value, t.first, t.last])])];
    return n.filter((x): x is number => typeof x === 'number');
  };
  const onlyEngine = (i: EligInput) => {
    const e = checkedEligibility(i), t = docText(eligibilityDoc(i, e, '2026-11-27')!), all = engineAmounts(i, e);
    const rupees = new Set(all.map((x) => Math.round(x).toLocaleString('en-IN')));
    const words = new Set([...all.map((x) => lakhCrore(x)), lakhCrore(TAKE_HOME.upToYear, { about: false })]);
    for (const m of t.matchAll(/₹(\d+(?:,\d+)*)(?!\d|,\d|\.\d| lakh| crore)/g)) expect(rupees.has(m[1]), `₹${m[1]}`).toBe(true);
    for (const m of t.matchAll(/(?:about )?₹[\d.]+ (?:lakh|crore)/g)) expect([...words].some((w) => w.includes(m[0].replace(/^about /, ''))), m[0]).toBe(true);
    return t;
  };

  it('R1: the tiers with their months, EMI and whose income, every way, and no figure the engine did not give', () => {
    const t = onlyEngine(R1);
    for (const f of ['₹1,40,52,000', '₹1,25,000', '₹59,999', '₹59,809', '1 to 180', '181 to 300', 'Applicants 1 and 2', 'Applicant 1', '₹13,59,000 more',
      '₹1,26,93,000', '₹1,04,49,000', '₹1,69,21,000', '₹1,96,948', '₹2,46,948', '₹71,948', '₹1,26,93,000']) expect(t).toContain(f);
    expect(t).not.toContain('Provisional');
  });

  it('S1: the one EMI leads, and tiers are offered with what they add', () => {
    const t = onlyEngine(S1);
    expect(t).toContain('With tiered repayment you could borrow ₹51,000 more');
    expect(t).toContain('₹70,35,000');
    expect(t).toContain('₹19,000');
  });

  it('B1, F4 and a case with a loan that ends hold only engine figures too', () => {
    for (const i of [B1('paid'), B1('added'), F4, ENDS]) onlyEngine(i);
    expect(onlyEngine(B1('added'))).toContain('To possession');
  });

  it('is marked provisional while a fact is missing', () => {
    const i = { ...R1, running: undefined };
    expect(eligibilityDoc(i, checkedEligibility(i), '2026-11-27')!.mark).toBe('Provisional');
  });
});
