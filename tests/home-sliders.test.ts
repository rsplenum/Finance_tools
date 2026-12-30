/**
 * The home loan sliders (SLIDE1): every figure worked again apart from the engine (CLAUDE.md 15).
 *
 * The public worked example: ₹10,00,000 at 10% a year over 20 years has an EMI of ₹9,650.22 (the textbook annuity,
 * P·r·(1+r)^n / ((1+r)^n − 1), r = 10/1200, n = 240; quoted by banks' EMI pages), so ₹9,651 to the rupee above, and
 * interest of 9,650.2163 × 240 − 10,00,000 = ₹13,16,052 (to the rupee; the month-by-month run below agrees).
 * RBI's bands (eligibility.json rbiLtv): a ₹40 lakh home lends 80%, ₹32 lakh (90% would pass the ₹30 lakh band's top).
 * The least home for ₹39,19,000: above ₹30 lakh, so 80%: 39,19,000 ÷ 0.8 = 48,98,750, to the thousand above 48,99,000,
 * whose 80% is 39,19,200, floored to 39,19,000; 48,98,000 lends only 39,18,000.
 * Tenure to 60, a salary’s exit age (Rahul, 18-12-2026): born June 1980, on 18-12-2026 there are 13 years 6 months to
 * June 2040: 13 years. Born January 2000: 33 years 1 month to January 2060, so the home loan’s longest, 30. Born January
 * 1967: one month to January 2027, less than a year, so no tenure.
 * The walk’s take-home at a FOIR of 70% on ₹50,000: 30% of ₹50,000 = ₹15,000 kept a month.
 */
import { describe, expect, it } from 'vitest';
import { ageAtEnd, ageOn, downAfterValue, factLink, fromLink, homeSliderAnswer, leastHome, linkOf, maxYearsFor, moveEffect, presetFrom, quickRow, startFrom, walkFrom, whyNoLoan } from '../engine/home-sliders';
import { compactRs } from '../engine/util';
import { salaryFacts } from '../engine/answer-home';

/** The interest month by month at a level payment, apart from the engine. */
const interestRun = (P: number, ratePct: number, n: number, pay: number) => { let b = P, s = 0; for (let k = 0; k < n; k++) { const i = (b * ratePct) / 1200; s += i; b += i - pay; } return s; };
const rich = { monthly: 200000, years: 20, ratePct: 10, foirPct: 50, otherEmi: 0 };

describe('homeSliderAnswer', () => {
  it('meets the public worked example when the down payment sets the loan', () => {
    const a = homeSliderAnswer({ ...rich, value: 1250000, down: 250000 })!;
    expect([a.loan, a.sets, a.emi, a.months, a.downNeeded]).toEqual([1000000, 'down', 9651, 240, 250000]);
    expect(a.short).toBe(0);
    expect(a.interest).toBe(1316052);
    expect(Math.abs(a.interest - interestRun(1000000, 10, 240, 9650.216))).toBeLessThan(2);
  });
  it('takes RBI’s ceiling when it is the least, and asks the rest as down payment', () => {
    const a = homeSliderAnswer({ ...rich, value: 4000000, down: 0 })!;
    expect([a.loan, a.sets, a.byRbi, a.rbiPct, a.downNeeded]).toEqual([3200000, 'rbi', 3200000, 80, 800000]);
    // The gap the page shows (HLP1): ₹40,00,000 less ₹32,00,000 less ₹0 typed, by hand.
    expect(a.short).toBe(800000);
  });
  it('takes the salary’s loan when it is the least', () => {
    const a = homeSliderAnswer({ monthly: 50000, years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0, value: 10000000, down: 1000000 })!;
    expect([a.loan, a.sets, a.downNeeded]).toEqual([3919000, 'salary', 6081000]);
    // ₹60,81,000 needed less the ₹10,00,000 typed, by hand: ₹50,81,000 more to put down.
    expect(a.short).toBe(5081000);
  });
  it('gives no loan when the down payment covers the home', () => {
    const a = homeSliderAnswer({ ...rich, value: 2000000, down: 2000000 })!;
    expect([a.loan, a.emi, a.interest, a.sets]).toEqual([0, 0, 0, 'none']);
  });
});

describe('the age at the last EMI, 60 and the home', () => {
  it('counts the years to the month of the 60th birthday, within 30', () => {
    expect(maxYearsFor('1980-06-15', '2026-12-18')).toBe(13);
    expect(maxYearsFor('2000-01-01', '2026-12-18')).toBe(30);
    expect(maxYearsFor('1967-01-01', '2026-12-18')).toBeUndefined();
    expect(ageOn('1980-06-15', '2026-12-18')).toBe(46);
  });
  // By hand: born 15-06-1980, on 18-12-2026 the age is 46 years 6 months. The last EMI of 13 years falls in December
  // 2039, at 59 years 6 months: 59. Of 30 years, December 2056, at 76 years 6 months: 76. Born 20-12-1980, 46 years 11
  // months today; 13 years on, 18-12-2039 is two days before the 59th birthday: 58.
  it('gives the age at the last EMI, past 60 too', () => {
    expect(ageAtEnd('1980-06-15', '2026-12-18', 13)).toBe(59);
    expect(ageAtEnd('1980-06-15', '2026-12-18', 30)).toBe(76);
    expect(ageAtEnd('1980-12-20', '2026-12-18', 13)).toBe(58);
    expect(ageAtEnd('1980-01-31', '2026-12-31', 0.25)).toBe(47);
    expect(ageAtEnd('2030-01-01', '2026-12-18', 10)).toBeUndefined();
  });
  it('finds the least home that lends the whole loan', () => expect(leastHome(3919000)).toBe(4899000));
});

describe('presetFrom', () => {
  const b = { years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0 };
  it('starts a ₹50,000 salary at its loan on the least home', () => expect(presetFrom({ salary: 50000 }, b)).toEqual({ ...b, monthly: 50000, value: 4899000, down: 980000 }));
  // ₹50 lakh: 80% band, 50,00,000 ÷ 0.8 = 62,50,000; the salary the ₹50 lakh page quotes at FOIR 60% (tests/answer-sliders.test.ts).
  it('starts a ₹50 lakh loan at the salary it needs', () => expect(presetFrom({ loan: 5000000 }, b)).toEqual({ ...b, monthly: 63782, value: 6250000, down: 1250000 }));
  it('starts a ₹1 crore home at RBI’s 75%', () => expect(presetFrom({ home: 10000000 }, b)?.down).toBe(2500000));
});

describe('downAfterValue', () => {
  // ₹9,80,000 down on ₹48,99,000 is 20.004%; on ₹5,00,000 that is 1,00,020.4, to the thousand below ₹1,00,000.
  it('keeps the share when the value drops under the down payment', () => expect(downAfterValue(980000, 4899000, 500000)).toBe(100000));
  it('leaves the down payment alone while it stays below the value', () => expect(downAfterValue(980000, 4899000, 2000000)).toBe(980000));
  it('keeps a whole-price down payment whole', () => expect(downAfterValue(4899000, 4899000, 500000)).toBe(500000));
});

describe('the sliders carried into the eligibility walk', () => {
  // The ₹50,000 salary page’s start (presetFrom above): the ₹39,19,000 loan on a ₹48,99,000 home.
  const x = { years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0, monthly: 50000, value: 4899000, down: 980000 };
  const T = '2026-12-18';
  it('round-trips through the link', () => {
    expect(fromLink(linkOf(x, '1980-06-15'))).toEqual({ x, dob: '1980-06-15' });
    expect(fromLink(linkOf(x))).toEqual({ x, dob: undefined });
  });
  it('refuses a link with a figure missing or wrong', () => {
    expect(fromLink(linkOf(x).replace('salary=50000', 'salary=abc'))).toBeUndefined();
    expect(fromLink(linkOf(x).replace(/&?rate=[^&]*/, ''))).toBeUndefined();
    expect(fromLink(linkOf(x) + '&dob=15-06-1980')).toBeUndefined();
    expect(fromLink('')).toBeUndefined();
  });
  it('fills the facts the sliders hold, and leaves the walk’s own rules blank', () => {
    expect(walkFrom(x, undefined, T)).toEqual({ ...salaryFacts(50000), applicants: [{ ...salaryFacts(50000).applicants[0], noLoans: true }], asset: { value: 4899000 }, own: 980000, wanted: 3919000 });
  });
  it('carries the cash in hand (G), and none where it is nil', () => {
    expect(walkFrom({ ...x, value: 20000000, down: 10000000 }, undefined, T)!.own).toBe(10000000);
    expect(walkFrom({ ...x, down: 0 }, undefined, T, { ...salaryFacts(50000), own: 980000 })).not.toHaveProperty('own');
  });
  it('fills the date of birth, a shorter tenure, the take-home a FOIR leaves and the EMIs paid now', () => {
    const I = walkFrom({ ...x, years: 10, foirPct: 70, otherEmi: 8000 }, '1980-06-15', T)!;
    expect(I.applicants[0].dob).toBe('1980-06-15');
    expect(I.applicants[0].noLoans).toBeUndefined();
    expect(I.loans).toEqual([{ who: 1, emi: 8000 }]);
    expect([I.years, I.takeHome, I.ratePct]).toEqual([10, 15000, 8.45]);
    // At 46 the case allows 13 years: 13 is the longest, left blank for the walk to take.
    expect(walkFrom({ ...x, years: 13 }, '1980-06-15', T)!.years).toBeUndefined();
    // Past 60 is the reader's choice (D-POL-79): 25 years goes into the walk, which says what its retirement age allows.
    expect(walkFrom({ ...x, years: 25 }, '1980-06-15', T)!.years).toBe(25);
  });
  it('keeps what the reader typed in the walk where the sliders agree', () => {
    const held = { ...salaryFacts(40000), loans: [{ who: 1, emi: 5000, type: 'Car loan' }, { who: 1, emi: 3000 }], letting: true };
    const I = walkFrom({ ...x, otherEmi: 8000 }, undefined, T, held)!;
    expect(I.loans).toEqual(held.loans);
    expect(I.letting).toBe(true);
    expect(I.applicants[0].incomes[0].amount).toBe(50000);
  });
});

/**
 * The calculator's address and its quick answers (Rahul, 18-12-2026: one calculator page for every search). Worked apart
 * from the engine: the least home RBI lends a loan on, to the thousand above, and the down payment it leaves.
 *   ₹25 lakh (the 90% band): 25,00,000 ÷ 0.9 = 27,77,777.8, so 27,78,000; its 90% is 25,00,200, floored to 25,00,000;
 *   down payment 2,78,000.
 *   ₹1 crore (above ₹75 lakh, 75%): 1,00,00,000 ÷ 0.75 = 1,33,33,333.3, so 1,33,34,000; its 75% is 1,00,00,500, floored;
 *   down payment 33,34,000.
 * The EMI: the textbook annuity at 8.45% over 360 months, rounded up to the rupee.
 */
describe('the calculator address and its quick answers', () => {
  const b = { years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0 };
  const annuity = (P: number) => { const r = 8.45 / 1200, f = (1 + r) ** 360; return Math.ceil((P * r * f) / (f - 1) - 1e-9); };
  it('opens a shared link at its seven figures, and a one-fact link at that fact', () => {
    const x = { monthly: 75000, years: 25, ratePct: 9, foirPct: 50, otherEmi: 5000, value: 6000000, down: 1500000 };
    expect(startFrom(`?${linkOf(x, '1990-01-15')}`, b)).toEqual({ x, dob: '1990-01-15' });
    expect(startFrom('?loan=2500000', b)).toEqual({ x: presetFrom({ loan: 2500000 }, b), fact: { loan: 2500000 } });
    expect(startFrom('?salary=50000', b)?.fact).toEqual({ salary: 50000 });
    expect(startFrom('?home=10000000', b)?.x.value).toBe(10000000);
    for (const bad of ['', '?loan=', '?loan=-5', '?loan=abc', '?rate=9']) expect(startFrom(bad, b)).toBeUndefined();
  });
  it('gives each loan row its own loan, the least home RBI lends it on and the EMI', () => {
    const r25 = quickRow({ loan: 2500000 }, b)!, r1cr = quickRow({ loan: 10000000 }, b)!;
    expect([r25.a.loan, r25.x.value, r25.a.downNeeded, r25.a.rbiPct, r25.a.emi]).toEqual([2500000, 2778000, 278000, 90, annuity(2500000)]);
    expect([r1cr.a.loan, r1cr.x.value, r1cr.a.downNeeded, r1cr.a.rbiPct, r1cr.a.emi]).toEqual([10000000, 13334000, 3334000, 75, annuity(10000000)]);
    // The salary a row asks carries the EMI at 60%, and a rupee less does not.
    expect(r25.x.monthly * 0.6).toBeGreaterThanOrEqual(r25.a.emi - 1);
    expect((r25.x.monthly - 1) * 0.6).toBeLessThan(r25.a.emi);
  });
  it('writes a row as its one fact, which reads back to the same start', () => {
    expect(factLink({ salary: 75000 })).toBe('?salary=75000');
    expect(startFrom(factLink({ loan: 4000000 }), b)?.x).toEqual(quickRow({ loan: 4000000 }, b)?.x);
  });
});

/*
 * HLP2: why no loan, what a move did, and the strip's short figures.
 * No loan from other EMIs: ₹50,000 at a FOIR of 60% leaves ₹30,000 for every EMI; ₹35,000 of other EMIs takes more
 * than all of it, so the salary allows nil, whatever the cash (here none). No loan from cash: ₹50 lakh of cash on a
 * ₹50 lakh home leaves nothing to borrow. A ₹40 lakh home lends 80% (₹32 lakh, over the ₹30 lakh band), less than
 * ₹40 lakh less nil cash and less than a ₹2 lakh salary's limit, so RBI's cap holds the loan and more pay moves nothing.
 */
describe('whyNoLoan (HLP2)', () => {
  const base = { monthly: 50000, years: 30, ratePct: 8.45, foirPct: 60 };
  it('names other EMIs when they take the whole FOIR share, with no cash', () => {
    const x = { ...base, otherEmi: 35000, value: 5000000, down: 0 };
    expect(homeSliderAnswer(x)!.loan).toBe(0);
    expect(whyNoLoan(x)).toBe('emis');
  });
  it('names the cash when it covers the value', () => {
    const x = { ...base, otherEmi: 0, value: 5000000, down: 5000000 };
    expect(homeSliderAnswer(x)!.loan).toBe(0);
    expect(whyNoLoan(x)).toBe('cash');
  });
  it('names the cash first when both would give nil', () => {
    expect(whyNoLoan({ ...base, otherEmi: 35000, value: 5000000, down: 5000000 })).toBe('cash');
  });
  it('asks for the value when there is none, and says nothing while a loan shows', () => {
    expect(whyNoLoan({ ...base, otherEmi: 0, value: 0, down: 0 })).toBe('home');
    expect(whyNoLoan({ ...base, otherEmi: 0, value: 5000000, down: 1000000 })).toBeUndefined();
  });
});

describe('moveEffect (HLP2)', () => {
  const capped = { monthly: 200000, years: 20, ratePct: 10, foirPct: 50, otherEmi: 0, value: 4000000, down: 0 };
  it('says RBI’s cap holds the loan when pay rises under it', () => {
    expect(homeSliderAnswer(capped)!.loan).toBe(3200000);
    expect(moveEffect(capped, { ...capped, monthly: 250000 }, 'monthly')).toEqual({ loan: 0, emi: 0, interest: 0, held: 'rbi', own: 1, rbiPct: 80 });
  });
  it('gives the change in loan and interest when the salary sets the loan', () => {
    const from = { ...capped, monthly: 50000, value: 10000000 }, to = { ...from, years: 30 };
    const a = homeSliderAnswer(from)!, b = homeSliderAnswer(to)!;
    expect(a.sets).toBe('salary');
    const m = moveEffect(from, to, 'years')!;
    expect(m.loan).toBe(b.loan - a.loan);
    expect(m.loan).toBeGreaterThan(0);
    expect(m.interest).toBe(b.interest - a.interest);
    expect(m.held).toBeUndefined();
  });
  it('says the salary holds the loan when cash is lowered under it', () => {
    const from = { ...capped, monthly: 50000, value: 10000000, down: 5000000 };
    expect(homeSliderAnswer(from)!.sets).toBe('salary');
    expect(moveEffect(from, { ...from, down: 4000000 }, 'down')).toMatchObject({ loan: 0, held: 'salary', own: 1 });
  });
});

describe('compactRs (HLP2)', () => {
  it('writes lakh, crore and thousands short, the unit after rounding', () => {
    expect([3703000, 13200000, 14600000, 37000, 2140, 500, 0].map((n) => compactRs(n))).toEqual(['₹37.03 L', '₹1.32 Cr', '₹1.46 Cr', '₹37k', '₹2.1k', '₹500', '₹0']);
    expect([99999, 9999999].map((n) => compactRs(n))).toEqual(['₹1 L', '₹1 Cr']);
    expect([640000, -420000, 0].map((n) => compactRs(n, true))).toEqual(['+₹6.4 L', '−₹4.2 L', '₹0']);
  });
});
