/**
 * MEND1c: the check that makes it work, on the eligibility (`engine/mend-elig.ts`). A fictional case, worked by hand:
 *   M, 40, retiring at 60, a salary of ₹1,00,000 a month (no deductions, no variable pay), a running EMI of ₹20,000
 *   through the loan, a ready home worth ₹5 crore at a 20% margin, 8.5% a year (r = 8.5/1200 = 0.00708333), 15 years asked,
 *   ₹50 lakh wanted. Kept to live on: 40% of ₹12 lakh a year (under ₹15 lakh), ₹40,000; room 1,00,000 − 40,000 − 20,000
 *   = ₹40,000. a(180) = (1 − 1.00708333^−180) ÷ r = (1 − 0.280689) ÷ 0.00708333 = 101.5498; EMI 50,00,000 ÷ 101.5498
 *   = 49,236.9, the engine's to the rupee. Short 49,237 − 40,000 ≈ ₹9,237 a month in every month (one stretch).
 *   Without the running EMI the room is ₹60,000, which carries it: the cause is the running loan.
 *   FOIR needed (20,000 + 49,237) ÷ 1,00,000 = 69.24%; allowed (1,00,000 − 40,000) ÷ 1,00,000 = 60%; 9.24% of 1,00,000 = 9,237.
 *   The smaller loan: 40,000 × a(180) = 40,61,992 → the engine's largest, the rest own money.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { D } from '../site/src/eligibility/ask';
import { missingShown } from '../site/src/eligibility/words';
import { SEAT_WORDS, headOf } from '../site/src/eligibility/seat';
import { describe, expect, it } from 'vitest';
import { eligibility, type EligInput, type Stretch } from '../engine/eligibility';
import { ELIG_LOCKS, eligCauseOf, eligMendOf, eligPlansLeft } from '../engine/mend-elig';

const SAL = { deductions: 0, hasVariable: false, hasBonus: false };
const M: EligInput = { loan: 'home', purpose: 'ready', letting: false, asset: { value: 50000000, marginPct: 20 },
  applicants: [{ age: 40, retireAge: 60, incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 100000, ...SAL }] }],
  home: 'own-live', running: 20000, ratePct: 8.5, years: 15, wanted: 5000000 };

const r = 8.5 / 1200, a = (n: number) => (1 - Math.pow(1 + r, -n)) / r;

describe('MEND1c: the eligibility check', () => {
  const e = eligibility(M), m = eligMendOf(M, e)!;
  it('reads the loan wanted month by month, one stretch at ₹40,000 of room', () => {
    expect(e.wanted?.fits).toBe(false);
    expect(e.wanted!.stretches.map((s) => [s.from, s.to, s.room])).toEqual([[1, 180, 40000]]);
    expect(Math.abs(e.wanted!.emi - 5000000 / a(180))).toBeLessThan(1);
  });
  it('counts the limits missed: the income, of two read', () => {
    expect(m.misses).toEqual(['income']);
    expect(m.read).toBe(2);
  });
  it('finds the cause, the running EMI, and its short worked twice', () => {
    const c = m.cause!;
    expect(c.kind).toBe('running');
    const byHand = 5000000 / a(180) - (100000 - 0.4 * 100000 - 20000);
    expect(Math.abs(c.short - byHand)).toBeLessThan(1);
    expect(Math.abs(((c.foirNeeded! - c.foirAllowed!) / 100) * 100000 - c.short)).toBeLessThan(1);
    expect(c.foirAllowed).toBeCloseTo(60, 6);
  });
  it('offers a smaller loan, the engine largest, the rest own money; the lock sets it aside', () => {
    const s = m.plans.find((p) => p.id === 'smaller')!;
    expect(Math.abs(s.amount - Math.floor((40000 * a(180)) / 1000) * 1000)).toBeLessThanOrEqual(1000);
    expect(s.own).toBe(5000000 - s.amount);
    expect(s.first).toBeLessThanOrEqual(40000);
    expect(eligPlansLeft(m.plans, ['money']).some((p) => p.id === 'smaller')).toBe(false);
    expect(ELIG_LOCKS.terms).toEqual(['way', 'longer']);
  });
  it('offers the shortest longer whole-year tenure that fits, when one does', () => {
    // ₹45 lakh needs 45,00,000 ÷ a(n): 44,313 over 15 years, 42,952 over 16, 41,773 over 17, 40,746 over 18 (each above the
    // ₹40,000 of room), 39,845 over 19 (a(228) = 112.9375): 19 years is the shortest that fits.
    const I = { ...M, wanted: 4500000 }, mm = eligMendOf(I, eligibility(I))!;
    const l = mm.plans.find((p) => p.id === 'longer');
    expect(l?.years).toBe(19);
    expect(Math.abs(l!.first - 4500000 / a(228))).toBeLessThan(1);
    expect(mm.plans.map((p) => p.id).indexOf('longer')).toBeLessThan(mm.plans.map((p) => p.id).indexOf('smaller'));
  });
  it('says nothing when the loan fits', () => {
    const I = { ...M, wanted: 3000000 };
    expect(eligMendOf(I, eligibility(I))).toBeUndefined();
  });
  it('reads an income that stops as the cause', () => {
    const s = (from: number, to: number, income: number): Stretch => ({ from, to, income, keep: income * 0.4, running: 0, room: income * 0.6, who: [0] });
    const c = eligCauseOf([s(1, 100, 100000), s(101, 240, 50000)], 40000)!;
    expect(c.kind).toBe('exit');
    expect(c.before).toEqual({ from: 1, to: 100, income: 100000 });
    expect(c.short).toBe(10000);
    expect(eligCauseOf([s(1, 240, 100000)], 40000)).toBeUndefined();
  });
});

describe('a retail loan’s own money is a down payment (UX-82.2)', () => {
  it('the missing fact and the question say down payment on a purchase, margin on a loan against a property owned', () => {
    expect(['home', 'vehicle', 'consumer', undefined].map((l) => missingShown('margin', l))).toEqual(Array(4).fill('Your down payment'));
    expect(['mortgage', 'property', 'lrd'].map((l) => missingShown('margin', l))).toEqual(Array(3).fill('Your margin'));
    expect(missingShown('value', 'vehicle')).toBe('The vehicle’s price');
    const q = (loan: string) => { const d = D({ id: 'margin' } as never, { loan, today: '2026-12-24', applicants: [] } as never, '2026-12-24'); return [d.label, d.short]; };
    expect(q('home')).toEqual(['Your down payment', 'Down payment']);
    expect(q('lrd')).toEqual(['Your margin', 'Margin']);
  });
  // Rahul, 24-12-2026: "On retail personal and home loan screens, replace Margin money with Down payment (keeping Margin
  // money strictly for business project and working-capital tools)." The papers keep their own words (`document.ts`).
  // The plans table is gone with Make it work (DESK-ELIG): the cockpit's levers and cards say it instead.
  it('no lever or card of the cockpit says margin', () => {
    const words = [...Object.values(SEAT_WORDS).flatMap((w) => [w.head, w.short]), ...(['home', 'vehicle', 'consumer'] as const).map((loan) => headOf('price', { loan, applicants: [] }))];
    expect(words).toContain('Your savings');
    expect(words.filter((w) => /margin/i.test(w))).toEqual([]);
  });
  it('no eligibility, home-loan or repayment-schedule screen says margin money', () => {
    const root = 'site/src/';
    const files = [...['eligibility', 'schedule', 'answer'].flatMap((d) => readdirSync(`${root}${d}`).filter((f) => /\.(tsx?|astro)$/.test(f) && f !== 'document.ts').map((f) => `${d}/${f}`)),
      'pages/home-loan/index.astro', 'pages/eligibility.astro', 'pages/repayment-schedule.astro'];
    expect(files.length).toBeGreaterThan(15);
    expect(files.filter((f) => /margin money/i.test(readFileSync(`${root}${f}`, 'utf8')))).toEqual([]);
  });
});
