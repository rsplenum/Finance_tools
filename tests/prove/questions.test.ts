/**
 * The examiner's questions (SIM22, docs/rows/SIM.md section 12): each question's own test is a made-up paper that must
 * raise it and one that must not, the pair on either side of its threshold (`engine/data/prove/examine.json`), so the
 * threshold is set by these papers, never tuned until today's papers pass. Then the proof the row asks: the Moradabad
 * paper as the engine stood before SIM1p (kept in `tests/prove/papers/`, made by `tests/prove/site-paper.ts` at commit
 * 1c1644a) raises questions 1, 2, 4 and 5 with nobody telling it where to look; today's paper of the same case raises
 * none of them.
 *
 * Every paper here is made up (a tinsmith, two years and a part year), or the Moradabad case, which is invented
 * (D-BIZ-43). The figures below are typed by hand for the relation each question reads; none is an engine answer.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import RULES from '../../engine/data/prove/examine.json';
import { ask, costMonths, fullYearsNeed, QUESTIONS, type QuestionId } from '../../engine/prove/questions';
import { assumedOf, type CostId, type Paper, type PaperFact, type PaperMove, type PaperTest, type PaperYear } from '../../engine/prove/paper';
import { inputOf } from '../../site/src/report/model';
import { moradabadState, sitePaper, MORADABAD_FACTS } from './site-paper';

const L = 1_00_000;
const year = (fy: string, months: number, costs: Partial<Record<CostId, number>>, tests: Record<string, number> = {}, extra: Partial<PaperYear> = {}): PaperYear => ({
  fy, months, sales: (months / 12) * 120 * L, costs: { fixed: 0, variable: 0, depreciation: 0, preliminary: 0, tlInterest: 0, wcInterest: 0, ...costs }, tests, ...extra,
});
/** A tinsmith: sales from December 2030, four months in 2030-31, then full years. Each cost a year: fixed ₹12 L,
 * depreciation ₹9 L, term-loan interest ₹6 L, working-capital interest ₹3 L; in the part year, four twelfths of each. */
const FULL = { fixed: 12 * L, variable: 72 * L, depreciation: 9 * L, tlInterest: 6 * L, wcInterest: 3 * L };
const PART = { fixed: 4 * L, variable: 24 * L, depreciation: 3 * L, tlInterest: 2 * L, wcInterest: 1 * L };
const DECIDED_TESTS: PaperTest[] = [
  { id: 'dscrAverage', label: 'Average DSCR', at: 'least', level: 1.5, value: 1.6, first: 'judged', last: 'both' },
  { id: 'dscrLowest', label: 'DSCR in the lowest year', at: 'least', level: 1.25, value: 1.3, fy: '2031-32', first: 'shown', last: 'judged' },
  { id: 'interestCover', label: 'Interest cover', at: 'least', level: 1.5, value: 1.8, fy: '2031-32', first: 'shown' },
];
const HOLIDAY: PaperFact = { id: 'holiday', label: 'The holiday, in months', typed: '9', forms: ['9 months'], maker: 'typed', kept: '9' };
function made(o: Partial<Paper> = {}): Paper {
  return {
    tool: 'report', name: 'A tinsmith (made up)', start: '2030-12', drawn: '2030-03', from: 'download',
    facts: [HOLIDAY], years: [year('2030-31', 4, PART), year('2031-32', 12, FULL), year('2032-33', 12, FULL)],
    tests: DECIDED_TESTS, moves: [], dues: [], text: 'Term loan, first drawn in March 2030; 9 months\' moratorium; first sale in December 2030', ...o,
  };
}
const raised = (p: Paper, id: QuestionId) => ask(p).filter((q) => q.id === id);
const withPart = (costs: Partial<Record<CostId, number>>, months = 4, extra: Partial<PaperYear> = {}) => made({ years: [year('2030-31', months, { ...PART, ...costs }, {}, extra), year('2031-32', 12, FULL), year('2032-33', 12, FULL)] });

describe('the examiner\'s questions, each on a made-up paper that must raise it and one that must not', () => {
  it('a plain paper raises nothing; eight questions as section 12 numbers them, four from the readers (SIM22b, READ), then casting (CAST) and a proprietor\'s drawings (DRAW)', () => {
    expect(ask(made())).toEqual([]);
    expect(QUESTIONS.map((q) => q.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  });

  it('1. what binds: a suggestion set in a part year, or asking many times what every full year needs', () => {
    const move = (m: Partial<PaperMove>): PaperMove => ({ id: 'price', label: 'the price a unit', unit: '₹', now: 100, asks: 150, ...m });
    const ic = (fy: string | undefined, value = 1.5) => ({ test: 'interestCover', label: 'Interest cover', ...(fy ? { fy } : {}), level: 1.5, at: 'least' as const, value });
    // Raised: the test that binds once put back is read in the four-month year.
    expect(raised(made({ moves: [move({ binds: ic('2030-31') })] }), 'binds')[0]?.year).toBe('2030-31');
    // Raised: the engine itself names a part year as what set it.
    expect(raised(made({ moves: [move({ named: [{ test: 'interestCover', fy: '2030-31' }], binds: ic('2031-32') })] }), 'binds')).toHaveLength(1);
    // The full years' need, by the straight line between now and put back: 2031-32 needs 0.30 of a gain of 0.40 (0.75 of
    // the move), 2032-33 0.10 of 0.40 (0.25): the hungriest needs three quarters of it. Quiet: 1 / 0.75 = 1.33 < 3.
    const years = (a: [number, number], b: [number, number]) => [{ fy: '2030-31', months: 4, now: 0.2, then: 1.5 }, { fy: '2031-32', months: 12, now: a[0], then: a[1] }, { fy: '2032-33', months: 12, now: b[0], then: b[1] }];
    const quiet = made({ moves: [move({ binds: ic('2031-32'), years: years([1.2, 1.6], [1.4, 1.8]) })] });
    expect(fullYearsNeed(quiet.moves[0])).toBeCloseTo(0.75, 10);
    expect(raised(quiet, 'binds')).toEqual([]);
    // Either side of "many times" (3): a half of the move (twice) is quiet; 0.30 of it (3.33 times) is raised.
    const half = made({ moves: [move({ binds: ic(undefined), years: years([1.3, 1.7], [1.6, 2.0]) })] });
    expect(fullYearsNeed(half.moves[0])).toBeCloseTo(0.5, 10);
    expect(raised(half, 'binds')).toEqual([]);
    const third = made({ moves: [move({ binds: ic(undefined), years: years([1.38, 1.78], [1.6, 2.0]) })] });
    expect(fullYearsNeed(third.moves[0])).toBeCloseTo(0.3, 10);
    expect(1 / 0.3).toBeGreaterThanOrEqual(RULES.binds.manyTimes);
    expect(raised(third, 'binds')).toHaveLength(1);
    // Raised: every full year meets as it stands, yet a move is asked.
    expect(raised(made({ moves: [move({ binds: ic(undefined), years: years([1.6, 2.0], [1.7, 2.1]) })] }), 'binds')[0]?.what).toMatch(/every full year meets/);
  });

  it('2. a part year carries its own months of each cost', () => {
    // Four months of sales. Depreciation of ₹6.5 L against ₹9 L a full year: 12 × 6.5 / 9 = 8.67 months, past both
    // four plus one and four and a half again (6): raised. ₹4 L: 5.33 months, past five but not six: quiet.
    expect(costMonths(withPart({ depreciation: 6.5 * L }), withPart({ depreciation: 6.5 * L }).years[0], 'depreciation')).toBeCloseTo(8.6667, 4);
    expect(raised(withPart({ depreciation: 6.5 * L }), 'months')[0]?.what).toMatch(/8\.7 months/);
    expect(raised(withPart({ depreciation: 4 * L }), 'months')).toEqual([]);
    // One month of sales: fixed costs of ₹1.5 L (1.5 months, the days a month runs over) are quiet; ₹2.5 L (2.5) raised.
    expect(raised(withPart({ fixed: 1.5 * L, depreciation: 0.75 * L, tlInterest: 0.5 * L, wcInterest: 0.25 * L }, 1), 'months')).toEqual([]);
    expect(raised(withPart({ fixed: 2.5 * L, depreciation: 0.75 * L, tlInterest: 0.5 * L, wcInterest: 0.25 * L }, 1), 'months').map((q) => q.what)).toEqual([expect.stringMatching(/fixed costs/)]);
    // Decided, so quiet: a whole fifth of the preliminary expenses in the part year (D-POL-47, s.35D).
    const pre = made({ years: [year('2030-31', 4, { ...PART, preliminary: L }), year('2031-32', 12, { ...FULL, preliminary: L }), year('2032-33', 12, FULL)] });
    expect(raised(pre, 'months')).toEqual([]);
    // Interest follows the balance, not the calendar: a loan repaid fast pays ₹10,000 a month in April falling to ₹5,000 in
    // March (₹8,000, ₹7,000, ₹6,000, ₹5,000 from December, ₹26,000), and ₹30,000 in the whole next year. Against the next
    // year, ₹26,000 would be 12 × 26 / 30 = 10.4 months; on the schedule it is the last four: quiet. The whole year's
    // ₹1,06,000 is twelve: raised.
    const sched = [10, 10, 10, 10, 10, 10, 10, 10, 8, 7, 6, 5].map((v) => v * 1000);
    const fast = (tl: number) => made({ years: [year('2030-31', 4, { ...PART, tlInterest: tl }, {}, { tlNew: tl, tlByMonth: sched }), year('2031-32', 12, { ...FULL, tlInterest: 30000 }), year('2032-33', 12, FULL)] });
    expect(costMonths(fast(26000), fast(26000).years[0], 'tlInterest')).toBeCloseTo(4, 10);
    expect(raised(fast(26000), 'months')).toEqual([]);
    expect(costMonths(fast(106000), fast(106000).years[0], 'tlInterest')).toBeCloseTo(12, 10);
    expect(raised(fast(106000), 'months').map((q) => q.what)).toEqual([expect.stringMatching(/term-loan interest/)]);
    // Variable costs move with sales and are never asked.
    expect(raised(withPart({ variable: 60 * L }), 'months')).toEqual([]);
  });

  it('3. one kind of year, one treatment, unless a decision names each', () => {
    expect(raised(made(), 'kinds')).toEqual([]);
    // The lowest year's part first year shown since D-POL-58; judged again, no decision names it.
    const lowestJudged = DECIDED_TESTS.map((t) => (t.id === 'dscrLowest' ? { ...t, first: 'judged' as const } : t));
    expect(raised(made({ tests: lowestJudged }), 'kinds')[0]?.what).toMatch(/no decision names DSCR in the lowest year/);
    // Alike with no decision is not this question: both read the last part year both ways.
    const bothBoth = DECIDED_TESTS.map((t) => (t.id === 'dscrLowest' ? { ...t, last: 'both' as const } : t));
    expect(raised(made({ tests: bothBoth }), 'kinds')).toEqual([]);
  });

  it('4. as typed, as printed', () => {
    // Raised: typed 12, the tool's own schedule holds 13 (the class of 12 typed and 13 printed).
    expect(raised(made({ facts: [{ ...HOLIDAY, typed: '12', forms: ['12 months'], kept: '13' }], text: '12 months' }), 'typed')).toHaveLength(1);
    // Raised: a borrower's download that never prints the month typed.
    expect(raised(made({ facts: [{ id: 'start', label: 'When sales start', typed: '2030-12', forms: ['December 2030'], maker: 'typed' }], text: 'Months from the loan to the first sales: 9' }), 'typed')).toHaveLength(1);
    // Quiet: printed as typed; and a paper of ours, with no download to print it, is read only against the schedule.
    expect(raised(made({ facts: [{ id: 'start', label: 'When sales start', typed: '2030-12', forms: ['December 2030'], maker: 'typed' }] }), 'typed')).toEqual([]);
    expect(raised(made({ from: 'ours', text: '' }), 'typed')).toEqual([]);
  });

  it('5. the order of things: money due before it is earned, with no line saying so', () => {
    const due = { month: '2030-11', fy: '2030-31', what: 'instalment' as const, amount: L, funded: false };
    expect(raised(made({ dues: [due] }), 'order')[0]?.what).toMatch(/November 2030, before the first sale in December 2030/);
    expect(raised(made({ dues: [due], text: 'Your first instalment falls in November 2030, before your first sale.' }), 'order')).toEqual([]);
    expect(raised(made({ dues: [{ ...due, what: 'interest', funded: true }] }), 'order')).toEqual([]);
  });

  it('6. books and tax apart: the tax\'s half a year, in the books\' profit', () => {
    // Three months of sales (under 180 days), depreciation ₹4.5 L against ₹9 L: six months, the tax's half: raised.
    const half = made({ years: [year('2030-31', 3, { ...PART, depreciation: 4.5 * L }), year('2031-32', 12, FULL), year('2032-33', 12, FULL)] });
    expect(raised(half, 'books')).toHaveLength(1);
    // Just under nine tenths of six months (5.3) is quiet, and so are the months run (3.25).
    expect(raised(made({ years: [year('2030-31', 3, { ...PART, depreciation: (5.3 / 12) * 9 * L }), year('2031-32', 12, FULL)] }), 'books')).toEqual([]);
    expect(raised(made({ years: [year('2030-31', 3, { ...PART, depreciation: (3.25 / 12) * 9 * L }), year('2031-32', 12, FULL)] }), 'books')).toEqual([]);
    // Six months of sales or more is 180 days or more: the tax's full year, never this question.
    expect(raised(made({ years: [year('2030-31', 6, { ...PART, depreciation: 4.5 * L }), year('2031-32', 12, FULL)] }), 'books')).toEqual([]);
  });

  it('7. a suggestion reads what is on the paper', () => {
    const m = (shown: number): PaperMove => ({ id: 'price', label: 'the price a unit', unit: '₹', now: 25000, shown, asks: 30000 });
    expect(raised(made({ moves: [m(27500)] }), 'screen')).toHaveLength(1);
    // Half a per cent (₹125 on ₹25,000) is the line: ₹100 off is quiet, ₹200 off raised.
    expect(raised(made({ moves: [m(25100)] }), 'screen')).toEqual([]);
    expect(raised(made({ moves: [m(25200)] }), 'screen')).toHaveLength(1);
  });

  it('8. every figure names its maker', () => {
    const slid: PaperFact = { id: 'use', label: 'Use of the capacity', typed: '85', forms: ['85%'], maker: 'slider' };
    expect(raised(made({ facts: [HOLIDAY, slid] }), 'maker')[0]?.what).toMatch(/a slider on the page/);
    expect(raised(made({ facts: [HOLIDAY, { ...slid, said: true }] }), 'maker')).toEqual([]);
    // An assumption is said when the paper prints its own words (SIM22b (c)): a proprietor's profit taxed as the only
    // income, which the report's paper never printed before SIM22b.
    const only: PaperFact = { id: 'otherIncome', label: 'A proprietor\'s tax', typed: 'The new regime\'s slabs', forms: ['on the business\'s profit as the only income'], maker: 'assumption' };
    expect(raised(made({ facts: [HOLIDAY, only] }), 'maker')[0]?.what).toMatch(/a stated assumption; the paper does not say so/);
    expect(raised(made({ facts: [HOLIDAY, only], text: 'A proprietor\'s tax: the new regime\'s slab rates, on the business\'s profit as the only income.' }), 'maker')).toEqual([]);
  });

  // The Moradabad case's first year as its paper printed it before SIM22b (invented, D-BIZ-43; typed from that paper, the
  // figures of tests/worth.test.ts): no margin in the cost, cash available ₹13,06,500, the project's flow ₹42,10,610, the
  // gap ₹20,95,890 against a limit of ₹50,00,000.
  const ys = (gap: number, limit: number, available = 1306500): PaperYear[] => [year('2027-28', 3, PART, {}, { available, wc: { gap, limit } }), year('2028-29', 12, FULL, {}, { available, wc: { gap, limit } })];
  it('9. the project\'s return counts only the project\'s money', () => {
    // By hand: its own working capital 0 + 13,06,500 − 42,10,610 = −29,04,110, below nil while the gap is positive: the
    // ₹29,04,110 borrowed beyond the gap was the project's inflow. Raised.
    const before = made({ years: ys(2095890, 5000000), worth: { margin: 0, flows: [{ fy: '2027-28', amount: 4210610 }, { fy: '2028-29', amount: 1306500 }], end: 3793685, netBlock: 6697795 } });
    expect(raised(before, 'worth')[0]?.what).toMatch(/₹29,04,110 of the bank's limit beyond the gap/);
    // Mended: the flow is the cash available, the end the net fixed assets: quiet.
    expect(raised(made({ years: ys(2095890, 5000000), worth: { margin: 0, flows: [{ fy: '2027-28', amount: 1306500 }, { fy: '2028-29', amount: 1306500 }], end: 6697795, netBlock: 6697795 } }), 'worth')).toEqual([]);
    // Creditors ₹5,00,000 above stock and debtors, no limit: the suppliers' money is the business's to hold. The flow
    // ₹18,06,500 = 13,06,500 + 5,00,000, its own working capital −5,00,000, the gap itself: quiet.
    expect(raised(made({ years: ys(-500000, 0), worth: { margin: 0, flows: [{ fy: '2027-28', amount: 1806500 }, { fy: '2028-29', amount: 1306500 }], end: 6197795, netBlock: 6697795 } }), 'worth')).toEqual([]);
    // The flows right but the end short of the net fixed assets by the same ₹29,04,110: raised at the end.
    expect(raised(made({ years: ys(2095890, 5000000), worth: { margin: 0, flows: [{ fy: '2027-28', amount: 1306500 }, { fy: '2028-29', amount: 1306500 }], end: 3793685, netBlock: 6697795 } }), 'worth')[0]?.what).toMatch(/₹29,04,110 below its net fixed assets/);
  });

  it('10. a working-capital limit far above the gap it funds', () => {
    // ₹50,00,000 ÷ ₹20,95,890 = 2.39 times (20,95,890 × 2.38 = 49,88,218 and × 2.40 = 50,30,136 lie either side): raised.
    expect(raised(made({ years: ys(2095890, 5000000) }), 'limit')[0]?.what).toMatch(/2\.39 times the largest gap of any full year/);
    // 1.2 times (₹25,15,068 against the same gap) is quiet; so is a part year alone, never read.
    expect(raised(made({ years: ys(2095890, 2515068) }), 'limit')).toEqual([]);
    expect(raised(made({ years: [ys(2095890, 5000000)[0]] }), 'limit')).toEqual([]);
    // A limit with no gap at all: raised.
    expect(raised(made({ years: ys(-100000, 1000000) }), 'limit')[0]?.what).toMatch(/no gap to fund/);
    // D-POL-50: once the paper prints the engine's sentence, the decision answers it; named but not printed, still raised.
    const said = 'The limit asked, ₹50,00,000, is 2.39 times the largest gap of any full year (made up).';
    expect(raised(made({ years: ys(2095890, 5000000), aboveGap: said, text: `Working capital\n${said}` }), 'limit')).toEqual([]);
    expect(raised(made({ years: ys(2095890, 5000000), aboveGap: said }), 'limit')).toHaveLength(1);
    // The level is the report's own, not the examiner's.
    expect(RULES).not.toHaveProperty('limit');
    expect(RULES.decided).toContainEqual(expect.objectContaining({ q: 'limit', rule: 'said', id: 'D-POL-50' }));
  });

  it('11. one base for growth: the price and the costs', () => {
    expect(raised(made({ growth: { price: 0, fixed: 5 } }), 'growth')).toHaveLength(1);
    expect(raised(made({ growth: { price: 2.5, fixed: 5 } }), 'growth')).toHaveLength(1);
    expect(raised(made({ growth: { price: 3, fixed: 5 } }), 'growth')).toEqual([]);
    expect(raised(made({ growth: { price: 5, fixed: 5 } }), 'growth')).toEqual([]);
  });

  it('12. the profit the tax sees: the tax\'s depreciation apart from the books\', printed or asked', () => {
    // The part year: books ₹3,00,000 (four months of ₹9 L); the tax ₹6,00,000 (half a year at its rate), by hand.
    const apart = (taxDepreciation: number, text?: string) => made({ years: [year('2030-31', 4, PART, {}, { taxDepreciation }), year('2031-32', 12, FULL, {}, { taxDepreciation: 9 * L }), year('2032-33', 12, FULL)], ...(text ? { text } : {}) });
    // Raised: the tax's ₹6,00,000 is nowhere on the paper.
    expect(raised(apart(6 * L), 'bridge').map((q) => q.what)).toEqual(['In 2030-31 the tax\'s depreciation is ₹6,00,000 against the books\' ₹3,00,000; the paper never prints the tax\'s, so the profit it taxes has no working.']);
    // Quiet: printed as the page prints it; or within a rupee of the books' (rounding); or a paper the engine wrote itself.
    expect(raised(apart(6 * L, 'Add: depreciation in the books | 3,00,000\nLess: depreciation the tax allows | 6,00,000'), 'bridge')).toEqual([]);
    expect(raised(apart(3 * L + 1), 'bridge')).toEqual([]);
    expect(raised({ ...apart(6 * L), from: 'ours' }, 'bridge')).toEqual([]);
  });
  it('13. a printed table whose parts miss their total, as a lender casts it', () => {
    // The tinsmith's profit, by hand: sales ₹1,20,00,000 less variable ₹72,00,000 less fixed ₹12,00,000 is ₹36,00,000;
    // printed ₹36,00,001, a rupee from its parts.
    const pl = (pbdit: string, pbdit2 = '36,00,000') => made({ text: ['4. Profit and loss', 'Particulars | 2031-32 | 2032-33', 'Sales | 1,20,00,000 | 1,20,00,000',
      'Less: variable costs | 72,00,000 | 72,00,000', 'Less: fixed costs | 12,00,000 | 12,00,000', `Profit before interest, depreciation and tax | ${pbdit} | ${pbdit2}`].join('\n') });
    expect(raised(pl('36,00,001'), 'casting').map((q) => [q.what, q.year])).toEqual([['4. Profit and loss: Profit before interest, depreciation and tax in 2031-32 prints 36,00,001; its printed parts make 36,00,000.', '2031-32']]);
    // Two misses in one table: asked once, the rest counted.
    expect(raised(pl('36,00,001', '35,99,999'), 'casting').map((q) => q.what)).toEqual([expect.stringMatching(/\(and 1 more in this table\)\.$/)]);
    // Quiet: the parts add up; or a paper the engine wrote itself.
    expect(raised(pl('36,00,000'), 'casting')).toEqual([]);
    expect(raised({ ...pl('36,00,001'), from: 'ours' }, 'casting')).toEqual([]);
  });

  it('14. a proprietor\'s drawings, neither typed nor said (DRAW, D-POL-52)', () => {
    // The tinsmith run by its owner, with no word of what the owner takes: asked.
    expect(raised(made({ proprietor: {} }), 'drawings').map((q) => q.n)).toEqual([14]);
    // Quiet: the drawings typed (none is an answer), or the paper names them; a firm or a company is never asked.
    expect(raised(made({ proprietor: { drawingsMonth: 0 } }), 'drawings')).toEqual([]);
    expect(raised(made({ proprietor: {}, text: 'The owner’s drawings: None: the profits stay in the business' }), 'drawings')).toEqual([]);
    expect(raised(made(), 'drawings')).toEqual([]);
    // Typed, the figure is a typed fact (question 4 asks that it is printed as typed) and kept flat a stated assumption
    // (question 8 asks that the paper says so).
    const typed = assumedOf({ ...inputOf(moradabadState()), drawingsMonth: 25000 });
    expect(typed.filter((f) => f.id.startsWith('drawings')).map((f) => [f.id, f.maker, f.forms[0].slice(0, 32)])).toEqual([['drawings', 'typed', '₹25,000 a month, as typed'], ['drawingsFlat', 'assumption', 'The month’s figure you typed, th']]);
    expect(raised(made({ facts: [HOLIDAY, ...typed.filter((f) => f.id.startsWith('drawings'))] }), 'typed').map((q) => q.what)).toEqual([expect.stringMatching(/^The owner’s drawings: typed ₹25,000 a month, as typed; the paper never prints it/)]);
    expect(raised(made({ facts: [HOLIDAY, ...typed.filter((f) => f.id.startsWith('drawings'))] }), 'maker').map((q) => q.what)).toEqual([expect.stringMatching(/^The owner’s drawings: The month’s figure you typed, the same in every year.*made by a stated assumption; the paper does not say so/)]);
  });
});

describe('the proof: the Moradabad paper before SIM1p, and today', () => {
  const kept = JSON.parse(readFileSync(join(process.cwd(), 'tests/prove/papers/moradabad-before-sim1p.json'), 'utf8')) as Paper;

  it('the kept paper raises questions 1, 2, 4 and 5 with nobody telling it where to look', () => {
    const asked = ask(kept), ns = new Set(asked.map((q) => q.n));
    for (const n of [1, 2, 4, 5]) expect(ns.has(n), `question ${n}`).toBe(true);
    // By hand, from the paper's own lines: depreciation ₹17,50,000 in 2027-28 (3 months of sales) against ₹32,50,000 in
    // 2028-29: 12 × 17.5 / 32.5 = 6.46 months; the first instalment ₹1,91,751 in December 2027, the first sale January 2028.
    expect(costMonths(kept, kept.years[0], 'depreciation')).toBeCloseTo((12 * 17.5) / 32.5, 6);
    expect(asked.find((q) => q.n === 1)?.what).toMatch(/Interest cover in 2027-28, a year of 3 months/);
    expect(asked.find((q) => q.n === 5)?.what).toMatch(/₹1,91,751 falls due in December 2027/);
  });

  it('the kept paper never printed the proprietor\'s only income: question 8 finds it, given the engine\'s own choices', () => {
    const facts = [...kept.facts, ...assumedOf(inputOf(moradabadState()))];
    expect(ask({ ...kept, facts }).filter((q) => q.n === 8).map((q) => q.what)).toEqual([expect.stringMatching(/^A proprietor's tax: .*a stated assumption/)]);
  });

  it('the kept paper holds no hint of the fault: no suggestion says what set it, and no line names the part year\'s rule', () => {
    expect(kept.from).toBe('download');
    expect(kept.moves.every((m) => !m.named)).toBe(true);
    expect(kept.text).not.toMatch(/set by|shown, not judged|before your first sale|SIM1p|D-POL-47/);
  });

  it('today\'s paper of the same case raises none of them, and the engine\'s schedule holds the loan as typed', () => {
    const p = sitePaper(moradabadState(), 'Moradabad', MORADABAD_FACTS);
    if ('refused' in p) throw new Error(p.refused);
    expect(ask(p).map((q) => q.n).filter((n) => [1, 2, 4, 5].includes(n))).toEqual([]);
    // SIM22b: the IRR's borrowing (9) mended and the only income (8) printed; SIM22d: the limit far above the gap printed
    // once, by Rahul's rule (D-POL-50), so 10 is quiet; fixed costs growing faster than the price (11) is still asked.
    expect(p.aboveGap).toMatch(/^Limit asked ₹50,00,000 ÷ ₹20,95,890, the gap it funds in a full year at 2027-28's rate \(stock and debtors less creditors\) = 2\.39 times/);
    expect(ask(p).map((q) => q.n)).toEqual([11]);
    // READ (05-12-2026): the bridge from the books' profit to the tax's is printed; struck out, question 12 finds it.
    const bare = p.text.split('\n').filter((l) => !/^(Add: depreciation in the books|Less: depreciation the tax allows)\b/.test(l.trim())).join('\n');
    expect(ask({ ...p, text: bare }).filter((q) => q.n === 12).map((q) => q.year)).toEqual(['2027-28']);
    expect(Object.fromEntries(p.facts.filter((f) => f.kept).map((f) => [f.id, f.kept]))).toEqual({ drawn: '2026-12', holiday: '12', instalments: '108', start: '2028-01' });
  });
});
