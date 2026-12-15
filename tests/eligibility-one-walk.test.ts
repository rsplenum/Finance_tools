/**
 * ELIG20 (D-UX-440, D-UX-435): Simple and Professional are one walk. Rahul, 15-12-2026: "simple and professional are
 * one view with professional having more questions". So, for the default case, a pension, a business and the extreme
 * four-applicant case: both ways walk the same steps in the same order; each Simple step asks a subset of its
 * Professional twin; what Professional adds is only the boxes that hold a lender's rule or our assumption (`proAsk`),
 * each one optional; and once the borrower types into one, Simple shows it too.
 *
 * The cases are fictional: R1 is Rahul's two-applicant case of tests/eligibility.test.ts; the four applicants are
 * docs/rows/elig13/case-four-applicants.json.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { questions, type EligInput, type Question } from '../engine/eligibility';
import { applicantsOf, key, proAsk } from '../site/src/eligibility/ask';
import { stopsOf } from '../site/src/eligibility/Wizard';

const TODAY = '2026-10-02';
const R1: EligInput = {
  loan: 'home', purpose: 'ready', today: TODAY, joint: true,
  applicants: [
    { dob: '1976-10-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } },
    { dob: '1966-10-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } },
  ],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000,
} as EligInput;

const SALARIED: EligInput = {
  loan: 'home', purpose: 'resale', today: TODAY, joint: false,
  applicants: [{ dob: '1991-05-10', incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }] }],
  anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5,
} as EligInput;

function four(): EligInput {
  const I = JSON.parse(readFileSync('docs/rows/elig13/case-four-applicants.json', 'utf8')).input;
  I.today = TODAY;
  for (const a of I.applicants) for (const l of a.incomes) {
    if (l.name) l.source = l.name;
    delete l.name; delete l.since; delete l.own;
    if (l.kind === 'rent' && l.upkeep === undefined) l.upkeep = 24000;
  }
  return I as EligInput;
}

/** The two ways' stops for a case, as the page builds them (Simple shows a Professional box once it is answered). */
function ways(I: EligInput, revealed: string[] = []) {
  const steps = questions(I), many = applicantsOf(I);
  const simpleShows = (q: Question) => !proAsk(q, I) || !!q.answered || revealed.includes(key(q));
  return { pro: stopsOf(steps, I, many), simple: stopsOf(steps, I, many, simpleShows) };
}
const ids = (qs: Question[] = []) => qs.map(key);

describe('ELIG20: Simple and Professional are one walk', () => {
  const cases: Array<[string, EligInput]> = [['R1', R1], ['salaried', SALARIED], ['four applicants', four()]];
  for (const [name, I] of cases) {
    it(`${name}: the same steps, in the same order, each Simple step a part of its Professional twin`, () => {
      const { pro, simple } = ways(I);
      expect(simple.map((s) => s.id)).toEqual(pro.filter((s) => simple.some((z) => z.id === s.id)).map((s) => s.id));
      for (const s of simple) {
        const twin = pro.find((z) => z.id === s.id)!;
        expect(twin, s.id).toBeTruthy();
        expect(ids(twin.qs)).toEqual(expect.arrayContaining(ids(s.qs)));
      }
    });

    it(`${name}: Professional adds only optional boxes that hold a rule or an assumption`, () => {
      const { pro, simple } = ways(I);
      for (const s of pro) {
        const mine = new Set(ids(simple.find((z) => z.id === s.id)?.qs));
        for (const q of s.qs) if (!mine.has(key(q))) {
          expect(q.optional, key(q)).toBe(true);
          expect(proAsk(q, I), key(q)).toBe(true);
        }
      }
    });
  }

  it('a step of only assumption boxes is left out of Simple, never shown empty', () => {
    for (const I of [R1, SALARIED, four()]) for (const s of ways(I).simple) if (s.kind === 'boxes') expect(s.qs.length, s.id).toBeGreaterThan(0);
  });

  it('salaried: Professional asks the lender\'s take-home; Simple does not, until it is typed or opened', () => {
    const has = (stops: ReturnType<typeof ways>['simple']) => stops.some((s) => s.qs.some((q) => q.id === 'takeHome'));
    expect(has(ways(SALARIED).pro)).toBe(true);
    expect(has(ways(SALARIED).simple)).toBe(false);
    const typed = { ...SALARIED, takeHome: 90000 } as EligInput;
    expect(has(ways(typed).simple)).toBe(true);
    const th = ways(SALARIED).pro.flatMap((z) => z.qs).find((q) => q.id === 'takeHome')!;
    expect(has(ways(SALARIED, [key(th)]).simple)).toBe(true);
  });

  it('a pension loan\'s household expenses stay in Simple: they are the borrower\'s own fact', () => {
    const P = { ...SALARIED, loan: 'pension' } as EligInput;
    const th = ways(P).pro.flatMap((z) => z.qs).find((q) => q.id === 'takeHome');
    expect(th).toBeTruthy();
    expect(proAsk(th!, P)).toBe(false);
  });
});
