/**
 * EL-28 (Rahul's review of the eligibility, 08-12-2026): the money points, each worked a second way by hand here and by the
 * exact twin (tests/eligibility-twin.ts, which now types the rent expected, a blank tax as nil and the lender's own take-home).
 * Every case is fictional and model-worked until Rahul confirms. r = 8.5/1200; a(n) = (1 − (1+r)^−n) ÷ r.
 *
 * S1 (tests/eligibility.test.ts): salary ₹80,000, rent ₹20,000 less ₹12,000 taxes a year (₹19,000), the ₹50 lakh home let
 *   later at 4% (₹10,000 counted, 60% of ₹16,666.67), running ₹8,000: ₹1,09,000 counted, 40% kept, room ₹57,400, ₹71,28,000;
 *   57,400 × a(300) = 71,28,423.92, so a(300) = 124.18857.
 *
 * Point 2, the rent expected typed, ₹25,000 a month: 60% counted, ₹15,000 (the 40% haircut). ₹1,14,000 counted, ₹13,68,000 a
 *   year, under ₹15 lakh, so 40% kept, ₹45,600; room 1,14,000 − 45,600 − 8,000 = ₹60,400 to month 300.
 *   60,400 × 124.18857 = 75,00,989.63 → ₹75,00,000; its EMI 75,00,000 ÷ 124.18857 = 60,392.03, rounded up ₹60,393.
 * Point 3, the lender's own take-home, ₹30,000: room 1,09,000 − 30,000 − 8,000 = ₹71,000; 71,000 × 124.18857 = 88,17,388
 *   → ₹88,17,000. FOIR: the EMIs over the income counted, (8,000 + 60,393) ÷ 1,14,000 = 59.99%.
 * Point 1, Rahul's own case: a tenure of 300 typed as years. The box stops it with what to type, and the engine's answer
 *   is the same at 300, 1000, 31 or blank (the longest the rules allow).
 */
import { describe, expect, it } from 'vitest';
import { checkedEligibility } from '../engine/eligibility-check';
import { questions, type EligInput } from '../engine/eligibility';
import { D, readAnswer } from '../site/src/eligibility/ask';

const r = 8.5 / 1200, a = (n: number) => (1 - (1 + r) ** -n) / r;
const SAL = { deductions: 0, hasVariable: false, hasBonus: false };
const T = { verifiable: true, continuous: true };
const S1: EligInput = { loan: 'home', joint: false, purpose: 'ready', asset: { value: 50000000, marginPct: 20 }, letting: true, letValue: 5000000, home: 'own-live', running: 8000, ratePct: 8.5, wanted: 6000000,
  applicants: [{ age: 35, retireAge: 60, incomes: [{ kind: 'salary', ...T, amount: 80000, ...SAL }, { kind: 'rent', ...T, amount: 20000, taxes: 12000, upkeep: 0 }] }] };

describe('EL-28 point 2: the rent expected, 60% of it counted', () => {
  it('₹25,000 a month expected: ₹15,000 counted, ₹75,00,000', () => {
    const e = checkedEligibility({ ...S1, letRent: 25000 });
    expect(e.check.notes).toEqual([]);
    expect(e.lines.find((l) => l.kind === 'future')?.counted).toBe(15000);
    expect(Math.abs(60400 * a(300) - 7500989.63) < 0.01).toBe(true);
    expect([e.ways.emi?.largest, e.split?.keep, e.split?.emi]).toEqual([Math.floor((60400 * a(300)) / 1000) * 1000, 45600, Math.ceil(7500000 / a(300))]);
  });
  it('asks the rent first; the value only when the rent is left blank', () => {
    const ids = (i: Partial<EligInput>) => questions({ ...S1, ...i }).find((s) => s.id === 'letting')!.questions.map((q) => q.id);
    expect(ids({ letRent: undefined })).toEqual(['letting', 'home', 'letRent', 'letValue']);
    expect(ids({ letRent: 25000, letValue: undefined })).toEqual(['letting', 'home', 'letRent']);
  });
});

describe('EL-28 point 3: the take-home the lender leaves, and FOIR', () => {
  it('the lender’s own ₹30,000: room ₹71,000, ₹88,17,000', () => {
    const e = checkedEligibility({ ...S1, takeHome: 30000 });
    expect(e.check.notes).toEqual([]);
    expect([e.ways.emi?.largest, e.split?.keep]).toEqual([Math.floor((71000 * a(300)) / 1000) * 1000, 30000]);
  });
  it('FOIR is the EMIs, running and new, over the income counted', () => {
    const e = checkedEligibility({ ...S1, letRent: 25000 });
    expect(e.foir).toBeCloseTo(((8000 + Math.ceil(7500000 / a(300))) / 114000) * 100, 6);
  });
  it('asked on every loan but LRD, and optional', () => {
    const q = questions(S1).flatMap((s) => s.questions).find((x) => x.id === 'takeHome');
    expect(q?.optional).toBe(true);
  });
});

describe('EL-28 point 1: 300 years typed for 300 months', () => {
  const inc = [{ kind: 'salary', ...T, amount: 60000, ...SAL }, { kind: 'business', ...T, amount: 600000, depreciation: 0, all3: true }, { kind: 'rent', ...T, amount: 20000, taxes: 0, upkeep: 0 }] as EligInput['applicants'][number]['incomes'];
  const base: EligInput = { loan: 'home', joint: false, purpose: 'under-construction', build: { months: 66, moratorium: false }, letting: true, home: 'own-live', letValue: 18150000, asset: { value: 18150000, marginPct: 25 },
    today: '2026-12-08', anyRunning: false, applicants: [{ dob: '1977-11-19', retireAge: 60, incomes: inc, itr: { tax: 21000, total: 1200000 } }], ratePct: 8.35, wanted: 9300000 };
  it('the box stops it then and there, saying what to type', () => {
    const q = questions(base).flatMap((s) => s.questions).find((x) => x.id === 'years')!;
    const d = D(q, structuredClone(base), '2026-12-08');
    const said = readAnswer(d, '300', '2026-12-08');
    expect(said.v).toBeUndefined();
    expect(said.problem).toMatch(/If you meant 300 months, type 25/);
    expect(said.now).toBe(true);
    // EDGE2: 99 months is 8.25 years (99 / 12), and the box takes whole years, so it names 8 and 9.
    expect(readAnswer(d, '99', '2026-12-08').problem).toMatch(/If you meant 99 months, that is 8\.25 years: type 8 or 9/);
  });
  it('the engine agrees with itself whatever is typed, and no running loan means no tiers at its end (point 14)', () => {
    const got = [300, undefined, 1000, 31].map((years) => checkedEligibility({ ...base, years }));
    for (const e of got) { expect(e.check.notes).toEqual([]); expect(e.ways.ends).toBeUndefined(); }
    expect(new Set(got.map((e) => e.ways.emi?.largest)).size).toBe(1);
  });
});
