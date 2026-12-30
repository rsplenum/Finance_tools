/**
 * The DSCR made new (NEW1, docs/WORKED-PAGE.md §4, §7): the worked page's view, as data. The example is worked a second
 * time by hand here (rule 15): the EMI by its closed form, each financial year's interest and principal by stepping the
 * balance, the tax at 31.2% on profit before tax, cash available = profit before interest, depreciation and tax less
 * tax, and the largest loan solved directly from the binding year, since a year's interest and principal scale with the loan.
 */
import { describe, expect, it } from 'vitest';
import {
  applyOption, barsOf, cardOf, cardProblems, cardRead, exampleCase, unansweredNeeds, factProblem, factsOf, factText, markOf, nextOf, optionsFor, previewOf,
  readingOf, termsOfCard, AUDITED_WALK, PLAN_WALK, walkOf, writeFact, writeLoans, type Case, type LoanCard,
} from '../site/src/dscr/worked';
import { N } from '../site/src/dscr/words';
import { amountOf } from '../site/src/dscr/model';
import { door } from '../site/src/dscr/home-case';

const c = exampleCase('2026-11'), p = previewOf(c.s);

/** By hand: ₹12,00,000 at 1% a month over 60, drawn and first paid in November 2026; years April to March. */
function byHand(amount: number) {
  const r = 0.01, n = 60, emi = (amount * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const years: { fy: string; i: number; p: number }[] = [];
  let bal = amount;
  for (let k = 0; k < n; k++) {
    const m = 10 + k, y = 2026 + Math.floor(m / 12), month = m % 12; // month 0 = January; November 2026 is m = 10
    const fyStart = month >= 3 ? y : y - 1, fy = `${fyStart}-${String((fyStart + 1) % 100).padStart(2, '0')}`;
    const i = bal * r, pr = emi - i;
    bal -= pr;
    const at = years.find((x) => x.fy === fy) ?? (years.push({ fy, i: 0, p: 0 }), years[years.length - 1]);
    at.i += i; at.p += pr;
  }
  return { emi, years };
}
const TAX = 0.312, profitIn = (y: number) => 600000 * 1.05 ** y;

describe('the example (a firm: ₹6 lakh per year, growing 5%; ₹12 lakh at 12% over 5 years)', () => {
  const h = byHand(1200000);
  it('the EMI and each year, worked twice', () => {
    expect(h.emi).toBeCloseTo(26693.34, 2);
    const st = p.statement!, a = st.lines.find((l) => l.id === 'available')!, b = st.lines.find((l) => l.id === 'service')!;
    expect(st.years).toEqual(h.years.map((x) => x.fy));
    h.years.forEach((x, y) => {
      const pbdit = profitIn(y), cash = pbdit - TAX * (pbdit - x.i), service = x.i + x.p;
      expect(Math.abs(a.n![y]! - cash)).toBeLessThan(2);
      expect(Math.abs(b.n![y]! - service)).toBeLessThan(2);
    });
    // 2027-28 by hand: 6,30,000 less tax at 31.2% on 6,30,000 − 1,24,466 = 4,72,273; ÷ 3,20,320 = 1.47.
    expect(p.lowest).toBe('1.47');
    expect(p.lowestYear).toBe('2027-28');
    const sumA = h.years.reduce((t, x, y) => t + profitIn(y) - TAX * (profitIn(y) - x.i), 0), sumB = h.years.reduce((t, x) => t + x.i + x.p, 0);
    expect((sumA / sumB).toFixed(2)).toBe(p.average);
    expect(p.average).toBe('1.83');
  });
  it('the largest loan it carries, solved directly: about ₹13.69 lakh', () => {
    // Per rupee of loan a year's interest i and debt service s; cash = 0.688 × profit + 0.312 × interest. The lowest
    // year's level 1.25 and the average's 1.50 each give a loan, the average twice: over every year (₹14.80 lakh) and
    // without 2031-32, the last part year of 7 EMIs (D-POL-25), which binds; the smallest holds.
    const per = h.years.map((x) => ({ i: x.i / 1200000, s: (x.i + x.p) / 1200000 }));
    const each = per.map((x, y) => ((1 - TAX) * profitIn(y)) / (1.25 * x.s - TAX * x.i));
    const sum = (f: (x: { i: number; s: number }, y: number) => number) => per.reduce((t, x, y) => t + f(x, y), 0);
    const avg = ((1 - TAX) * sum((_, y) => profitIn(y))) / (1.5 * sum((x) => x.s) - TAX * sum((x) => x.i));
    const butLast = (f: (x: { i: number; s: number }, y: number) => number) => sum((x, y) => (y < per.length - 1 ? f(x, y) : 0));
    const without = ((1 - TAX) * butLast((_, y) => profitIn(y))) / (1.5 * butLast((x) => x.s) - TAX * butLast((x) => x.i));
    const most = Math.min(...each, avg, without);
    expect(most).toBe(without);
    expect(Math.abs(p.largest!.amount! - most)).toBeLessThan(50);
    const r = readingOf(c, p);
    // The answer drawn (Rahul's fifth review, point 2): the one figure large, the amount asked beside it.
    expect(r.hero).toMatchObject({ figure: '₹13.69 lakh' });
    expect({ ...r, hero: undefined }).toEqual({
      hero: undefined, state: 'carries', text: 'Your business can support up to about ₹13.69 lakh > ₹12 lakh applied for.',
      banker: 'Banks call this the DSCR: 1.83 on average, 1.47 in the lowest year. Banks often ask for 1.50 and 1.25.',
    });
  });
  it('the picture: cash against repayments, the tightest year marked', () => {
    const bars = barsOf(p);
    expect(bars.map((x) => `${x.fy} ${x.cashText} ${x.serviceText}${x.tight ? ' tight' : ''}`)).toEqual([
      '2026-27 4.3 1.3', '2027-28 4.7 3.2 tight', '2028-29 4.9 3.2', '2029-30 5.0 3.2', '2030-31 5.1 3.2', '2031-32 5.3 1.9']); // in lakh to one place (UX-43.10): 4.31, 1.33, 4.72, 3.20, 4.86, 5.00, 5.14, 5.29, 1.87 rounded
    expect(bars[0].part).toBe('part year, 5 of 12 instalments');
  });
  it('the facts as one sentence, every one the example’s; the mark; one next step', () => {
    const f = factsOf(c);
    expect(f.map((x) => `${x.before ?? ''}[${x.text}]${x.after ?? ''}`).join('')).toBe(
      '[A firm] making [₹6,00,000] per year before interest, depreciation and tax, growing [5%] per year; [no working-capital interest] and [no depreciation]; [no other loans]. It borrows [₹12,00,000] at [12%] over [5 years], [by EMI from Nov 2026].');
    expect(AUDITED_WALK.length).toBeLessThanOrEqual(12); // the front door's ceiling (rule 17; Rahul raised it to twelve, 22-11-2026, points 7 and 8)
    expect(PLAN_WALK.length).toBeLessThanOrEqual(12);
    expect(walkOf(c.s)).toEqual(PLAN_WALK); // the example has no audited year, so it walks the plan
    // Every fact is asked, none assumed: working-capital interest, the loans running and the holiday too (points 10, 11, 14).
    // The example has no audited year and is not sized, so its sentence leaves both out (they show once given).
    expect(f.filter((x) => x.kind === 'open').map((x) => x.id)).toEqual(PLAN_WALK.filter((id) => id !== 'fy'));
    expect(markOf(c)).toBe('Still needed: the type of borrower, the audited year, the profit, the growth, working-capital interest, depreciation, existing loans, the loan, the rate, the years and the repayment terms.');
    expect(nextOf(c, readingOf(c, p), 0)).toEqual({ kind: 'own', label: 'Use your own figures' });
    expect(unansweredNeeds(c)).toHaveLength(11); // the twelve but the sizing, which the reading does not rest on
  });
});

describe('a figure from the first fact (rule 14, D-UX-358)', () => {
  it('the profit typed: the reading is "your business", marked with what it leaves out', () => {
    const one: Case = { s: writeFact(c.s, 'profit', '5 L'), mine: ['profit'] };
    expect(factText(one.s, 'profit')).toBe('5,00,000');
    const r = readingOf(one, previewOf(one.s));
    expect(r.text.startsWith('Your business can support')).toBe(true);
    expect(markOf(one)).toBe('Still needed: the type of borrower, the audited year, the growth, working-capital interest, depreciation, existing loans, the loan, the rate, the years and the repayment terms.');
    expect(nextOf(one, r, 0)).toEqual({ kind: 'continue', label: 'Next: the type of borrower' });
    expect(factsOf(one).find((x) => x.id === 'profit')!.spoken).toBe('Profit before interest, depreciation and tax, latest audited year: ₹5,00,000, yours');
  });
  it('every fact the borrower’s: no mark, the paper next, nothing listed for the paper', () => {
    const all: Case = { s: c.s, mine: [...PLAN_WALK] };
    expect(markOf(all)).toBeUndefined();
    expect(nextOf(all, readingOf(all, p), 0)).toEqual({ kind: 'paper', label: 'Get the statement' });
    expect(unansweredNeeds(all)).toEqual([]);
  });
});

describe('when it falls short: the home page’s case S (₹4,50,000 per year, no growth; ₹12 lakh at 12% over 5 years)', () => {
  const s: Case = { s: door('60'), mine: [] }, ps = previewOf(s.s);
  it('the reading gives the loan it carries beside the one asked', () => {
    const r = readingOf(s, ps);
    expect(r.state).toBe('short');
    // The average without 2031-32, the last part year, binds: ₹9,11,229 (tests/dscr-plan.test.ts, worked by hand).
    expect(r.text).toBe('Your business can support about ₹9.11 lakh < ₹12 lakh applied for.');
  });
  it('whole options that work, as was → becomes; one applied meets, and its facts become the borrower’s', () => {
    const o = optionsFor(s.s, ps);
    // Least change first (MEND1b, `byStrain`): own money here strains less than the longer term.
    expect(o.map((x) => x.id)).toEqual(['own', 'longer', 'mix']);
    // Whole years, as banks write a tenure (F-1 point 6): 8 years, EMI 19,503.41 by closed form (₹19,503 on screen, POL3); the shortest that works,
    // 94 EMIs (93 miss the average without 2034-35, D-POL-25), beside it: EMI 19,751.65 (₹19,752 on screen), its interest 6,56,655.35 against
    // 6,72,327.33, ₹15,672 less (closed form).
    expect(o[1].rows.find((x) => x.label === 'Tenure')).toEqual({ label: 'Tenure', was: '5 years', now: '8 years' });
    expect(o[1].least?.line).toBe('Shortest that works: 7 years 10 months at ₹19,752 per month, ₹15,672 less interest. Banks set the tenure in whole years.');
    expect(o[1].least?.terms.instalments).toBe(94);
    expect(nextOf(s, readingOf(s, ps), o.length)).toEqual({ kind: 'options', label: 'See ways to make it work' });
    for (const x of o) {
      const after = applyOption(s, x), pa = previewOf(after.s);
      expect(pa.verdict!.meets).toBe(true);
      expect(after.mine.length).toBeGreaterThan(0);
    }
  });
});

describe('odd input is said back and never taken', () => {
  it.each([
    ['amount', '-5', 'Type a figure of 0 or more.'], ['amount', '0', 'Type the loan amount, more than 0.'],
    ['amount', '9'.repeat(20), 'That is more than this page accepts. Check the figure.'], ['profit', 'lots', 'Type the profit in rupees, for example 6 L, 1.2 Cr or 6,00,000.'],
    ['rate', '0', 'Type a number from 0.01 to 40.'], ['years', '', 'Type a figure to go on.'], ['emis', '', undefined], ['growth', '-3', undefined],
  ] as const)('%s "%s"', (id, t, want) => expect(factProblem(id, t)).toBe(want));
  it('a loss: as it stands it cannot support the loan', () => {
    const loss: Case = { s: writeFact(c.s, 'profit', '-1 L'), mine: ['profit'] };
    expect(readingOf(loss, previewOf(loss.s)).state).toBe('cannot');
  });
});

describe('the profit in its parts (Rahul, 21-11-2026)', () => {
  // A fictional year, worked a second way by hand: profit before tax = net profit + tax = 3,12,400 + 1,07,000 = 4,19,400;
  // then interest and depreciation back: 4,19,400 + 1,08,000 + 72,600 = 6,00,000.
  it('adds net profit, interest, depreciation and tax as the accounts give them', async () => {
    const { profitFromParts } = await import('../engine/dscr');
    const pbt = 312400 + 107000;
    expect(profitFromParts({ pat: 312400, interest: 108000, depreciation: 72600, tax: 107000 })).toBe(pbt + 108000 + 72600);
    expect(profitFromParts({ pat: 312400, interest: 108000, depreciation: 72600, tax: 107000 })).toBe(600000);
    expect(profitFromParts({ pat: 0.1, tax: 0.2 })).toBe(0.3);
    // A loss: -50,000 + 2,00,000 + 1,00,000 = 2,50,000.
    expect(profitFromParts({ pat: -50000, interest: 200000, depreciation: 100000 })).toBe(250000);
  });
  it('reads the parts as typed, and says which is wrong', async () => {
    const { profitParts } = await import('../site/src/dscr/worked');
    expect(profitParts(['3,12,400', '1.08 L', '72,600', '1,07,000'])).toEqual({ text: '6,00,000', total: '₹6,00,000' });
    expect(profitParts(['-50,000', '2 L', '1 L', ''])).toEqual({ text: '2,50,000', total: '₹2,50,000' });
    expect(profitParts(['', '1 L']).at).toBe(0);
    expect(profitParts(['3 L', '-5,000']).at).toBe(1);
    expect(profitParts(['3 L', '', 'abc']).at).toBe(2);
  });
  it('writes the depreciation part as the last question\'s answer', () => {
    const s = writeFact(writeFact(c.s, 'profit', '6,00,000'), 'depreciation', '72,600');
    expect(factText(s, 'profit')).toBe('6,00,000');
    expect(factText(s, 'depreciation')).toBe('72,600');
  });
});

describe('an existing loan, at its minimum (Rahul, 22-11-2026, point 13)', () => {
  // Fictional: ₹20,00,000 taken in April 2024 at 12% over 60 months, no holiday, repaid by EMI (the stated assumption).
  // The engine lays the first EMI in the month taken (April 2024) and the last in March 2029; in November 2026, 31 are
  // paid and 29 left. Worked by hand in closed form (not the engine's months): EMI = PMT(1%, 60, 20,00,000) = 44,488.90;
  // the balance today rolled forward 31 months, 20,00,000 × 1.01^31 − EMI × (1.01^31 − 1) ÷ 0.01 = 11,15,149.10, and
  // again as the present value of the 29 EMIs left at 1% = 11,15,149.10.
  const now = '2026-11', card: LoanCard = { amount: '20,00,000', rate: '12', taken: '2024-04', tenure: '60', holiday: '0' };
  const pmt = (pv: number, r: number, n: number) => (pv * r) / (1 - (1 + r) ** -n);
  it('the card read back: its EMI, 29 of 60 left, and the balance today', () => {
    expect(cardProblems(card, now)).toEqual([]);
    const read = cardRead(card, now)!;
    expect([read.total, read.left, read.first, read.last]).toEqual([60, 29, '2024-04', '2029-03']);
    expect(Math.abs(read.instalment - 44488.895369803526)).toBeLessThan(0.01);
    expect(Math.abs(read.balance - 1115149.0997293913)).toBeLessThan(0.01);
    const t = termsOfCard(card);
    expect(t).toMatchObject({ by: 'amount', start: '2024-04', repayment: 'emi', repaymentAssumed: true });
    expect(cardOf(t)).toEqual(card);
  });
  it('a loan kept by its balance comes back as the amount taken', () => {
    const kept = cardOf({ by: 'balance', figure: '11,15,149', asOf: now, ratePct: '12', start: '2024-04', tenure: '60', holiday: '0', repayment: 'emi' });
    expect(Math.abs(amountOf(kept.amount)! - 20_00_000)).toBeLessThanOrEqual(2);
  });
  it('its EMIs join the year’s repayments, and it ends with its last', () => {
    const s = writeLoans(c.s, [card]), bars = barsOf(previewOf(s));
    const fy = (y: string) => bars.find((b) => b.fy === y)!;
    const yearOf = (n: number) => (12 * pmt(12_00_000, 0.01, 60) + n * pmt(20_00_000, 0.01, 60)) / 1e5;
    expect(fy('2027-28').serviceText).toBe(yearOf(12).toFixed(2)); // ₹3.20 lakh on the new loan, ₹5.34 lakh on this one
    expect(fy('2029-30').serviceText).toBe(yearOf(0).toFixed(2)); // repaid in March 2029: the new loan's alone
  });
  it('an extreme: a 6-month moratorium with its interest added (₹5,00,000 at 10% over 36 months, taken May 2025)', () => {
    // By hand: 5,00,000 × (1 + 10/1200)^6 = 5,25,526.66 after the holiday; EMI = PMT(10/1200, 30, 5,25,526.66) = 19,870.90;
    // first EMI November 2025, last April 2028; 18 left in November 2026, worth 3,30,866.97 at the rate.
    const h: LoanCard = { amount: '5 L', rate: '10', taken: '2025-05', tenure: '36', holiday: '6', holidayInterest: 'added' };
    const read = cardRead(h, now)!;
    expect([read.total, read.left, read.first, read.last]).toEqual([30, 18, '2025-11', '2028-04']);
    expect(Math.abs(read.instalment - 19870.903970004827)).toBeLessThan(0.01);
    expect(Math.abs(read.balance - 330866.96799745125)).toBeLessThan(0.01);
  });
  it('a card missing a fact says so, and never defaults it', () => {
    expect(cardProblems({ ...card, tenure: '' }, now).map((p) => p.at)).toEqual(['tenure']);
    expect(cardProblems({ ...card, amount: '0' }, now)[0].text).toBe(N.loans.need.amountZero);
    expect(cardProblems({ ...card, taken: '2020-01' }, now)[0].text).toBe(N.loans.need.repaidBy);
    expect(cardProblems({ ...card, holiday: '60' }, now)[0].text).toBe(N.loans.need.holidayLong);
    expect(cardProblems({ ...card, holiday: '3' }, now)[0].text).toBe(N.loans.need.holidayInterest);
    expect(cardProblems({ ...card, taken: '2027-01' }, now)[0].text).toBe(N.loans.need.takenLater);
  });
});
