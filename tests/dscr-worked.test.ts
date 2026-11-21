/**
 * The DSCR made new (NEW1, docs/WORKED-PAGE.md §4, §7): the worked page's view, as data. The example is worked a second
 * time by hand here (rule 15): the EMI by its closed form, each financial year's interest and principal by stepping the
 * balance, the tax at 31.2% on profit before tax, cash available = profit before interest, depreciation and tax less
 * tax, and the largest loan solved directly from the binding year, since a year's interest and principal scale with the loan.
 */
import { describe, expect, it } from 'vitest';
import {
  applyOption, barsOf, cardOf, cardProblems, cardRead, exampleCase, exampleNeeds, factProblem, factsOf, factText, markOf, nextOf, optionsFor, previewOf,
  readingOf, termsOfCard, WALK, writeFact, writeLoans, type Case, type LoanCard,
} from '../site/src/dscr/worked';
import { N } from '../site/src/dscr/words';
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

describe('the example (a firm: ₹6 lakh a year, growing 5%; ₹12 lakh at 12% over 5 years)', () => {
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
  it('the largest loan it carries, solved directly: about ₹14.39 lakh', () => {
    // Per rupee of loan a year's interest i and debt service s; cash = 0.688 × profit + 0.312 × interest. The lowest
    // year's level 1.25 and the average's 1.50 each give a loan; the smaller holds.
    const per = h.years.map((x) => ({ i: x.i / 1200000, s: (x.i + x.p) / 1200000 }));
    const each = per.map((x, y) => ((1 - TAX) * profitIn(y)) / (1.25 * x.s - TAX * x.i));
    const sum = (f: (x: { i: number; s: number }, y: number) => number) => per.reduce((t, x, y) => t + f(x, y), 0);
    const avg = ((1 - TAX) * sum((_, y) => profitIn(y))) / (1.5 * sum((x) => x.s) - TAX * sum((x) => x.i));
    const most = Math.min(...each, avg);
    expect(Math.abs(p.largest!.amount! - most)).toBeLessThan(50);
    expect(readingOf(c, p)).toEqual({
      state: 'carries', text: 'The example firm can carry up to about ₹14.39 lakh, more than the ₹12 lakh asked.',
      banker: 'Banks call this the DSCR: 1.83 on average, 1.47 in 2027-28, the tightest year. Lenders often ask for 1.50 and 1.25.',
    });
  });
  it('the picture: cash against repayments, the tightest year marked', () => {
    const bars = barsOf(p);
    expect(bars.map((x) => `${x.fy} ${x.cashText} ${x.serviceText}${x.tight ? ' tight' : ''}`)).toEqual([
      '2026-27 4.31 1.33', '2027-28 4.72 3.20 tight', '2028-29 4.86 3.20', '2029-30 5.00 3.20', '2030-31 5.14 3.20', '2031-32 5.29 1.87']);
    expect(bars[0].part).toBe('5 of 12 instalments');
  });
  it('the facts as one sentence, every one the example’s; the mark; one next step', () => {
    const f = factsOf(c);
    expect(f.map((x) => `${x.before ?? ''}[${x.text}]${x.after ?? ''}`).join('')).toBe(
      '[A firm] making [₹6 lakh] a year before interest, depreciation and tax, growing [5%] a year; [no working-capital interest] and [no depreciation]; [no other loans]. It borrows [₹12 lakh] at [12%] over [5 years], [by EMI, the first instalment Nov 2026].');
    expect(f.length).toBeLessThanOrEqual(10); // the front door's ceiling (rule 17; Rahul raised it to ten, 21-11-2026)
    // Every fact is asked, none assumed: working-capital interest, the loans running and the holiday too (points 10, 11, 14).
    expect(f.filter((x) => x.kind === 'example').map((x) => x.id)).toEqual(WALK);
    expect(markOf(c)).toBe('Example: a fictional firm. Tap any figure to make it yours.');
    expect(nextOf(c, readingOf(c, p), 0)).toEqual({ kind: 'own', label: 'Use your own figures' });
    expect(exampleNeeds(c)).toHaveLength(10);
  });
});

describe('a figure from the first fact (rule 14, D-UX-358)', () => {
  it('the profit typed: the reading is "your business", marked with what it leaves out', () => {
    const one: Case = { s: writeFact(c.s, 'profit', '5 L'), mine: ['profit'] };
    expect(factText(one.s, 'profit')).toBe('5,00,000');
    const r = readingOf(one, previewOf(one.s));
    expect(r.text.startsWith('Your business can carry')).toBe(true);
    expect(markOf(one)).toBe('Yours: the profit. Still the example’s: who borrows, the growth, working-capital interest, depreciation, loans running, the loan, the rate, the years and how it is repaid.');
    expect(nextOf(one, r, 0)).toEqual({ kind: 'continue', label: 'Next: who borrows' });
    expect(factsOf(one).find((x) => x.id === 'profit')!.spoken).toBe('This year’s profit before interest, depreciation and tax: ₹5 lakh, yours');
  });
  it('every fact the borrower’s: no mark, the paper next, nothing listed for the paper', () => {
    const all: Case = { s: c.s, mine: [...WALK] };
    expect(markOf(all)).toBeUndefined();
    expect(nextOf(all, readingOf(all, p), 0)).toEqual({ kind: 'paper', label: 'Get the report' });
    expect(exampleNeeds(all)).toEqual([]);
  });
});

describe('when it falls short: the home page’s case S (₹4,50,000 a year, no growth; ₹12 lakh at 12% over 5 years)', () => {
  const s: Case = { s: door('60'), mine: [] }, ps = previewOf(s.s);
  it('the reading gives the loan it carries beside the one asked', () => {
    const r = readingOf(s, ps);
    expect(r.state).toBe('short');
    expect(r.text).toBe('The example firm can carry about ₹9.56 lakh of the ₹12 lakh asked.');
  });
  it('whole options that work, as was → becomes; one applied meets, and its facts become the borrower’s', () => {
    const o = optionsFor(s.s, ps);
    expect(o.map((x) => x.id)).toEqual(['longer', 'own', 'mix']);
    expect(o[0].rows.find((x) => x.label === 'Repay over')).toEqual({ label: 'Repay over', was: '5 years', now: '7 years 7 months' });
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
    ['amount', '-5', 'Type a figure of 0 or more.'], ['amount', '0', 'Type the loan you want, more than 0.'],
    ['amount', '9'.repeat(20), 'That is more than this page takes. Check the figure.'], ['profit', 'lots', 'Not understood. Type 6 L, 1.2 Cr or 6,00,000.'],
    ['rate', '0', 'Type a number from 0.01 to 40.'], ['years', '', 'Type a figure to go on.'], ['emis', '', undefined], ['growth', '-3', undefined],
  ] as const)('%s "%s"', (id, t, want) => expect(factProblem(id, t)).toBe(want));
  it('a loss: as it stands it cannot carry the loan', () => {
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

describe('a loan already running, read off its statement (Rahul, 21-11-2026, points 9 and 14)', () => {
  // Fictional: ₹10,00,000 left today (November 2026) at 12%, by EMI, taken March 2024, first EMI April 2024, last March 2029:
  // 60 EMIs, 29 still to pay (November 2026 to March 2029). Second route: the EMI that clears ₹10 lakh over 29 months at 1%.
  const now = '2026-11', card: LoanCard = { balance: '10,00,000', rate: '12', repayment: 'emi', taken: '2024-03', first: '2024-04', last: '2029-03' };
  const pmt = (pv: number, r: number, n: number) => (pv * r) / (1 - (1 + r) ** -n);
  it('the card read back: its EMI, 29 of 60 left', () => {
    expect(cardProblems(card, now)).toEqual([]);
    const read = cardRead(card, now)!;
    expect(read.total).toBe(60);
    expect(read.left).toBe(29);
    expect(Math.abs(read.instalment - pmt(10_00_000, 0.01, 29))).toBeLessThan(0.01); // ≈ ₹39,895 a month
    expect(cardOf(termsOfCard(card, now), now)).toEqual({ ...card, asOf: now });
  });
  it('its EMIs join the year’s repayments, and it ends with its last', () => {
    const s = writeLoans(c.s, [card], now), bars = barsOf(previewOf(s));
    const fy = (y: string) => bars.find((b) => b.fy === y)!;
    const yearOf = (n: number) => (12 * pmt(12_00_000, 0.01, 60) + n * pmt(10_00_000, 0.01, 29)) / 1e5;
    expect(fy('2027-28').serviceText).toBe(yearOf(12).toFixed(2)); // 7.99: ₹3.20 lakh on the new loan, ₹4.79 lakh on this one
    expect(fy('2029-30').serviceText).toBe(yearOf(0).toFixed(2)); // repaid in March 2029: the new loan's alone
  });
  it('a card with a month missing or out of order says so, and a past last instalment is a loan repaid', () => {
    expect(cardProblems({ ...card, first: '' }, now).map((p) => p.at)).toEqual(['first']);
    expect(cardProblems({ ...card, last: '2026-10' }, now)[0].text).toBe(N.loans.need.repaidBy);
    expect(cardProblems({ ...card, first: '2024-02' }, now)[0].text).toBe(N.loans.need.firstBefore);
  });
});
