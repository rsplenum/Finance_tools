/**
 * UX-115 (Rahul, 30-12-2026): the eligible loan never stands beside another loan's figures; one note asks for the whole
 * shortfall; no note runs past 60 words (45 until UX-116, when that mark was found to clip out the reasons). His case is worked here a second way, by the closed form, apart from the engine.
 * That the page says the shortfall once and offers each closure once is walked in `scripts/elig-walk.mjs`.
 */
import { describe, expect, it } from 'vitest';
import { eligDiagnosisOf, eligibleRead, eligOfficerQueries, eligRead } from '../engine/elig-officer';
import { runElig } from '../engine/elig-seat';
import type { EligInput } from '../engine/eligibility';
import { eligGlance, twoLoans } from '../site/src/eligibility/glance';
import { eligibilityDoc } from '../site/src/eligibility/document';
import { checkedEligibility } from '../engine/eligibility-check';
import { ELIG_CASES } from './elig-cases';
import { NOTE_CASES, SHORT_TWICE } from './read/notes';

const inr = (n: number) => Math.round(n).toLocaleString('en-IN');
/** The annuity's closed form: the EMI of a loan, and the loan an EMI repays. */
const each = (pct: number, n: number) => { const r = pct / 1200; return r / (1 - (1 + r) ** -n); };
const pays = (loan: number, pct: number, n: number) => loan * each(pct, n);

describe('his case: ₹90,000, four running loans, a home of ₹80 lakh', () => {
  const i = SHORT_TWICE, e = runElig(i), r = eligRead(i, e)!;
  // Born 10-05-1984, 60 in May 2044: 209 EMIs from January 2027. Running EMIs counted: the loan ending in July 2027 is left out.
  const N = 209, INCOME = 90000, RUNNING = 10956 + 15000 + 1042, PRICE = 80_00_000, OWN = 15_00_000;
  const eligible = Math.floor((INCOME * 0.6 - RUNNING) / each(8.5, N) / 1000) * 1000, needs = PRICE - OWN;
  const cells = () => { const b = twoLoans(i, e, r).find((x) => x.kind === 'table') as Extract<ReturnType<typeof twoLoans>[number], { kind: 'table' }>; return { heads: b.table.columns.map((c) => c.label), rows: b.table.rows.map((x) => x.cells.map((c) => (c as { text: string }).text)) }; };

  it('two columns, each figure worked from the loan at its own head', () => {
    const { heads, rows } = cells(), row = (starts: string) => rows.find((x) => x[0].startsWith(starts))!;
    expect(heads).toEqual(['Particulars', 'Eligible loan', 'Loan needed for the purchase']);
    expect([eligible, needs]).toEqual([29_40_000, 65_00_000]);
    [eligible, needs].forEach((loan, k) => {
      const at = k + 1, emi = Math.ceil(pays(loan, 8.5, N)), foir = (x: number) => `${Math.round((1000 * (x + RUNNING)) / INCOME) / 10}%`;
      expect(row('Loan')[at]).toBe(inr(loan));
      expect(row('EMI (monthly)')[at]).toBe(inr(emi));
      expect(row('FOIR')[at]).toBe(foir(emi));
      expect(row('LTV')[at]).toBe(`${Math.round((1000 * loan) / PRICE) / 10}% (${loan <= 30_00_000 ? 90 : 80}%)`);
      // The balance walked a month at a time on the EMI rounded up and the interest to the rupee, the last one paying what is left.
      let owed = loan, interest = 0; for (let m = 1; m <= N; m++) { const due = Math.round((owed * 8.5) / 1200); interest += due; owed = Math.max(0, owed + due - emi); }
      expect(owed).toBe(0); expect(Math.abs(Number(row('Total interest')[at].replace(/,/g, '')) - interest)).toBeLessThan(5);
      for (const pct of [9.5, 10.5]) { const up = Math.ceil(pays(loan, pct, N)); expect(row(`EMI at ${pct}%`)[at]).toBe(`${inr(up)} (${foir(up)})`); }
    });
    expect([row('EMI (monthly)')[1], row('EMI (monthly)')[2]]).toEqual(['27,002', '59,697']);
  });
  it('one note asks for the whole shortfall, and no other asks for part of it', () => {
    const q = eligOfficerQueries(i, e), short = PRICE - OWN - eligible, all = q.map((x) => `${x.says} ${x.question}`).join('\n');
    expect(q.filter((x) => ['gap', 'ltvCap', 'foirCap'].includes(x.id)).map((x) => x.id)).toEqual(['gap']);
    expect(q.find((x) => x.id === 'gap')!.by).toBe(short);
    expect(all).toContain('₹35.6 lakh'); expect(all).not.toMatch(/₹1 lakh/);
    expect(all.split('₹35.6 lakh')).toHaveLength(2);
    expect(eligDiagnosisOf(i, e)!.short).toBe(short);
  });
});

describe('two incomes that stop at different ages', () => {
  // Applicant 1 is 50 and stops at 60, 10 years on; applicant 2 is 40 and is counted to 68, 28 years on: 28 is the loan's.
  it('names both, so the 28 years are never put down to the salary that stops in 10', () => {
    const i = NOTE_CASES['salary stops, business goes on'], says = eligOfficerQueries(i, checkedEligibility(i)).find((q) => q.id === 'ageCap')!.says;
    expect(says).toContain('Applicant 1’s salary is counted up to age 60 and applicant 2’s business income up to age 68, so the loan must end in 28 years, not 30');
  });
});
describe('every case', () => {
  const cases = { ...ELIG_CASES, ...NOTE_CASES } as Record<string, EligInput>;
  it.each(Object.entries(cases))('%s: a glance shows another loan only in a column of its own', (_n, i) => {
    const e = checkedEligibility(i), r = eligRead(i, e);
    if (!r) return;
    const own = eligibleRead(i, r), text = JSON.stringify(eligGlance(i, e));
    expect(!!own).toBe(r.loan !== r.eligible && r.eligible > 0);
    if (!own) { expect(text).not.toContain('Loan needed for the purchase'); return; }
    expect([own.loan, own.eligible]).toEqual([r.eligible, r.eligible]);
    expect(text).not.toContain('Maximum eligible loan');
    // The tiles that set one loan beside another's EMI are gone, on the page and on the paper alike.
    expect(eligGlance(i, e)!.blocks.some((b) => b.kind === 'figures')).toBe(false);
    if (e.main) expect(JSON.stringify(eligibilityDoc(i, e, i.today ?? '2026-12-30'))).toContain(mostHead);
  });
  const mostHead = '"label":"Eligible loan"';
  it.each(Object.entries(cases))('%s: no note runs past 60 words', (_n, i) => {
    for (const q of eligOfficerQueries(i, checkedEligibility(i))) expect(`${q.says} ${q.question}`.trim().split(/\s+/).length, `${q.id}: ${q.says} ${q.question}`).toBeLessThanOrEqual(60);
  });
});
