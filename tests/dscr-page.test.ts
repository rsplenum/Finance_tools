/**
 * The DSCR page's words and figures, without a browser (site/src/dscr/model.ts). The figures are fictional case A
 * (docs/GOLDEN-CASES.md), worked by hand in tests/dscr.test.ts: model-worked until the owner confirms them.
 */
import { describe, it, expect } from 'vitest';
import {
  ASSUMED, BORROWER_CHOICES, START, barText, emisAsk, groupNeeds, loanRead, parseFy, preview, ratioText, rowsOf, statusText, tidyAmount, withBorrower, withPlanStart,
  withFrontNeeds, withSource, withTaxRate, yearsOf, frontDoor,
  type Preview, type State,
} from '../site/src/dscr/model';
import { N } from '../site/src/dscr/words';
import { CASE_A, TARGETS } from './fixtures/case-a';


/** A line of the DSCR statement, by its id or its label. */
const line = (p: Preview, key: string) => p.statement?.lines.find((l) => l.id === key || l.label === key)?.values;

describe('the start questions come first', () => {
  it('asks nothing else until where the figures come from and the method are answered', () => {
    const p = preview(START);
    expect([p.started, p.needs]).toEqual([false, ['Where the yearly figures come from', 'How the DSCR is calculated']]);
    expect(preview({ ...START, source: 'own', method: 'choose', choice: { interest: 'none' } }).needs).toEqual([
      'Choose: Are lease rentals added back and counted as debt service?',
      'Choose: Which years count towards the average and the lowest year?',
      'Choose: How is the average worked out?',
    ]);
  });
  it('asks only for the figures the method uses', () => {
    const keys = (s: Partial<State>) => rowsOf({ ...START, method: 'common', ...s }).map((r) => r.key);
    expect(keys({ source: 'own' })).toEqual(['pat', 'depreciation', 'nonCash', 'interestTL', 'principalTL']);
    expect(keys({ source: 'own', method: 'choose', choice: { interest: 'all-borrowings', leases: 'yes', years: 'repayment', average: 'mean' } }))
      .toEqual(['pat', 'depreciation', 'nonCash', 'interestTL', 'principalTL', 'interestOther', 'leaseRentals']);
    expect(keys({ source: 'own', method: 'choose', choice: { interest: 'none', leases: 'no', years: 'repayment', average: 'mean' } }))
      .toEqual(['pat', 'depreciation', 'nonCash', 'principalTL']);
    expect(keys({ source: 'plan' })).toEqual(['pbdit', 'assetIncome', 'depreciation', 'nonCash', 'interestOther', 'otherLoansInterest', 'otherLoansPrincipal', 'existingEmis', 'taxPct']);
  });
});

describe('fictional case A from the loan terms', () => {
  it('reads the loan back and takes the years from it', () => {
    const y = yearsOf(CASE_A);
    expect(y.years).toEqual(['2026-27', '2027-28', '2028-29', '2029-30']);
    expect(loanRead(y)).toBe('First instalment at the end of December 2026, the last at the end of September 2029. The loan runs over 2026-27 to 2029-30.');
  });
  it('shows the statement and stays provisional until the target is in', () => {
    const p = preview(CASE_A);
    expect(p.needs).toEqual(['A benchmark DSCR for the average, the lowest year, or both']);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['1.45', '1.16', '2027-28']);
    // The statement in the CA layout: profit build-up, then cash available (A), debt service (B) and DSCR.
    expect(p.statement?.years).toEqual(['2026-27', '2027-28', '2028-29', '2029-30']);
    expect(line(p, 'pbt')).toEqual(['1,59,000', '4,68,000', '5,86,000', '6,41,000']);
    expect(line(p, 'tax')).toEqual(['39,750', '1,17,000', '1,46,500', '1,60,250']);
    expect(line(p, 'Profit after tax')).toEqual(['1,19,250', '3,51,000', '4,39,500', '4,80,750']);
    expect(line(p, 'Add: interest on the new term loan')).toEqual(['1,41,000', '1,02,000', '54,000', '9,000']);
    expect(line(p, 'Instalments on the new term loan (principal)')).toEqual(['2,00,000', '4,00,000', '4,00,000', '2,00,000']);
    expect(line(p, 'available')).toEqual(['4,10,250', '5,83,000', '6,03,500', '5,89,750']);
    expect(line(p, 'service')).toEqual(['3,41,000', '5,02,000', '4,54,000', '2,09,000']);
    expect(line(p, 'dscr')).toEqual(['1.20', '1.16', '1.33', '2.82']);
    expect(p.statement?.lines.filter((l) => l.kind === 'head').map((l) => l.label)).toEqual(['Profit', 'Cash available for debt service', 'Debt service']);
    expect([p.verdict, p.largest, p.fewest]).toEqual([undefined, undefined, undefined]);
    expect(barText(p)).toBe('Average 1.45 · lowest 1.16 in 2027-28 · 1 question left');
  });
  it('says what limits the result and offers the loan that meets the benchmark', () => {
    const p = preview({ ...CASE_A, target: TARGETS });
    expect(p.needs).toEqual([]);
    expect(p.verdict).toMatchObject({ meets: false, missed: 2, text: 'Misses 2 of 2 benchmarks: the lowest year, 2027-28, 1.16 < 1.20; the average 1.45 < 1.50, and 1.23 without 2029-30, the last part year.',
      head: 'Misses 2 of 2 benchmarks', rows: [{ id: 'minimum', fy: '2027-28', text: '1.16', target: 1.2, targetText: '1.20', ok: false },
        { id: 'average', text: '1.45', target: 1.5, targetText: '1.50', ok: false, without: { fy: '2029-30', text: '1.23' } }] });
    // 2029-30 has 2 of 4 quarterly instalments, a last part year (D-POL-25): without it, 15,96,750 ÷ 12,97,000 = 1.2311, and
    // the largest loan is the one that average sets, ₹9,76,352 (tests/dscr.test.ts, worked by hand), below the lowest
    // year's ₹11,59,646.
    const without = N.tiles.without('the average', '2029-30');
    expect(p.largest).toEqual({ text: `The maximum loan your business can repay is about ₹9.76 lakh. You applied for ₹12 lakh. Limited by: ${without}.`, amount: 976352,
      most: 976352, asked: 1200000, limit: without });
    // More instalments add interest, which pulls the average further below 1.50 within these four years.
    expect(p.fewest).toEqual({ text: 'Even 14 instalments, the most the projections cover (to 2029-30), miss the benchmark: the average is below the benchmark. Add later years to try a longer repayment.' });
    // TAX1: the one assumption is that no loss is carried in from before 2026-27 (defaults.json `lossesBefore`), as some year is taxed.
    expect(barText(p)).toBe('Average 1.45 · lowest 1.16 in 2027-28 · does not work yet: 2 ratios short · all questions answered, on 1 assumption');
  });
  it('meets the benchmark at the largest loan, with nothing more to offer', () => {
    // At k = 15,22,500 ÷ 18,71,250 of ₹12 lakh: 2027-28 (5,57,500 + 25,500 k) ÷ 5,02,000 k = 1.4157; the average
    // (21,10,000 + 76,500 k) ÷ 15,06,000 k = 1.7728; without 2029-30, 1.50 (by hand). At ₹11,59,646 the lowest year
    // meets 1.20 but the average without 2029-30 is 1.27: it misses.
    const p = preview({ ...CASE_A, loan: { ...CASE_A.loan, amount: '9,76,352' }, target: TARGETS });
    expect(p.verdict).toMatchObject({ meets: true, missed: 0, text: 'Meets both benchmarks: the lowest year 1.42 ≥ 1.20; the average 1.77 ≥ 1.50, and 1.50 without 2029-30, the last part year.',
      head: 'Meets both benchmarks', rows: [{ id: 'minimum', fy: '2027-28', text: '1.42', ok: true }, { id: 'average', text: '1.77', ok: true, without: { fy: '2029-30', text: '1.50' } }] });
    const without = N.tiles.without('the average', '2029-30');
    expect(p.largest).toEqual({ text: `The maximum loan your business can repay is about ₹9.76 lakh. You applied for about ₹9.76 lakh. Limited by: ${without}.`,
      most: 976352, asked: 976352, limit: without });
    expect(preview({ ...CASE_A, loan: { ...CASE_A.loan, amount: '11,59,646' }, target: TARGETS }).verdict?.text)
      .toBe('Misses 1 of 2 benchmarks: the average 1.50 ≥ 1.50, but 1.27 without 2029-30, the last part year.');
    // The whole tenure, the holiday inside it (DSCR row C, point 6): 6 months + 12 quarters × 3 = 42 months.
    expect(p.fewest).toEqual({ text: 'The shortest repayment that works for ₹9,76,352: a tenure of 42 months: 12 quarterly instalments after the 6-month moratorium.', fewest: 12, now: 12, per: 4, tenure: 42 });
  });
  it('offers the fewest instalments for a lowest-year target alone: 13', () => {
    const p = preview({ ...CASE_A, target: { average: '', minimum: '1.2' } });
    // 6 months + 13 quarters × 3 = 45 months.
    expect(p.fewest).toEqual({ text: 'The shortest repayment that works for ₹12,00,000: a tenure of 45 months: 13 quarterly instalments after the 6-month moratorium.', instalments: 13, fewest: 13, now: 12, per: 4, tenure: 45 });
    expect(p.verdict?.text).toBe('Misses the benchmark: the lowest year, 2027-28, 1.16 < 1.20.');
  });
  it('asks for a later year only once one is added, and the offers stay within the years given', () => {
    const more = { ...CASE_A, planYears: 5, target: TARGETS };
    expect(yearsOf(more).years).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
    expect(preview(more).needs).toEqual(['Profit before interest, depreciation and tax for 2030-31', 'Depreciation for 2030-31']);
    expect(preview(more).largest).toBeUndefined();
    expect(yearsOf({ ...CASE_A, planYears: 3 }).years).toHaveLength(4); // never fewer than the loan runs over
  });
  it('finds the largest loan before the amount is typed', () => {
    const p = preview({ ...CASE_A, loan: { ...CASE_A.loan, amount: '' }, target: TARGETS });
    expect(p.needs).toEqual(['Loan amount']);
    expect(p.largest?.amount).toBe(976352);
    expect(p.fewest).toBeUndefined();
  });
});

describe('what is still needed', () => {
  it('lists the loan terms first, and no years until the loan says which', () => {
    const p = preview({ ...START, source: 'plan', method: 'common' });
    expect(p.needs).toEqual([
      'Loan amount', 'Interest rate (% per year)', 'Month of first disbursement (like 2026-04)', 'Moratorium before the first instalment, in months (0 if none)',
      'Total tenure in months, including the moratorium', 'How the loan is repaid (EMI, equal principal every month or quarter, or stepped)',
      'A benchmark DSCR for the average, the lowest year, or both',
    ]);
  });
  it('on the front door, lists every missing fact at once by the label it shows, in its order (design review 5, UX4)', () => {
    const s = frontDoor('2026-10'), p = withFrontNeeds(s, preview(s), yearsOf(s).years[0]);
    expect(p.needs.slice(0, 4)).toEqual(['This year’s profit before interest, depreciation and tax', 'Annual sales growth (%)', 'Loan amount', 'Interest rate (% per year)']);
    expect(p.needs).toContain('Total tenure in months, including the moratorium');
  });
  it('groups a figure missing in several years into one line', () => {
    const cells = { ...CASE_A.cells, depreciation: [], pbdit: ['5,00,000', '', '8,00,000', 'lots'] };
    expect(preview({ ...CASE_A, cells, target: TARGETS }).needs).toEqual([
      'Profit before interest, depreciation and tax for 2027-28 and 2029-30',
      'Depreciation for every year',
    ]);
    expect(groupNeeds(['Projections for 2029-30: the loan is still running then', 'Tax rate (%) for 2026-27, as 100 or less'], ['2026-27']))
      .toEqual(['Projections for 2029-30: the loan is still running then', 'Tax rate (%) for 2026-27, as 100 or less']);
  });
  it('takes one answer for how the loan is repaid: an EMI is monthly', () => {
    const s: State = { ...CASE_A, loan: { ...CASE_A.loan, repayment: 'emi', instalments: '36' } };
    expect(yearsOf(s).years).toEqual(['2026-27', '2027-28', '2028-29', '2029-30']);
    expect(preview(s).needs).toEqual(['A benchmark DSCR for the average, the lowest year, or both']);
  });
  it('asks for a target it cannot read, and never one below 1.00', () => {
    expect(preview({ ...CASE_A, target: { average: 'high', minimum: '0.9' } }).needs).toEqual([
      'Benchmark for the average',
      'Benchmark for the lowest year, 1.00 or more: below 1 the earnings would not cover the debt service',
    ]);
  });
});

describe('own yearly figures', () => {
  // tests/dscr.test.ts, "which years count": 2026-27 has interest but no instalment.
  const OWN: State = {
    ...START, source: 'own', method: 'common', firstYear: '2026-27', yearCount: '3',
    cells: { pat: ['60,000', '80,000', '1,00,000'], depreciation: ['40,000', '40,000', '40,000'], interestTL: ['50,000', '40,000', '20,000'], principalTL: ['0', '1,00,000', '1,00,000'] },
    modes: { nonCash: 'none' }, target: { average: '1.5', minimum: '' },
  };
  it('counts only the years with an instalment, and says so in one line', () => {
    const p = preview(OWN);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['1.23', '1.14', '2027-28']);
    expect([line(p, 'dscr'), p.statement?.counted]).toEqual([['3.00', '1.14', '1.33'], [false, true, true]]);
    expect(p.statement?.lines.some((l) => l.label === 'Profit')).toBe(false); // own figures start from profit after tax
    expect(line(p, 'available')).toEqual(['1,50,000', '1,60,000', '1,60,000']);
    expect(p.notCounted).toBe('Not counted: 2026-27 (no term-loan instalment).');
    expect(p.verdict).toMatchObject({ meets: false, missed: 1, text: 'Misses the benchmark: the average 1.23 < 1.50.', head: 'Misses the benchmark',
      rows: [{ id: 'average', text: '1.23', target: 1.5, ok: false }] });
    expect(p.largest).toBeUndefined();
  });
  it('asks for the years before the figures', () => {
    expect(preview({ ...OWN, firstYear: '2026', yearCount: '0' }).needs).toEqual(['The first year, like 2026-27', 'The number of years, 1 to 30']);
  });
});

describe('the repayment schedule (fictional case A)', () => {
  it('reads the instalment back, and shows every month by year', () => {
    const sch = preview(CASE_A).schedule!;
    expect(sch.level).toBe('Principal ₹1,00,000 per quarter, and interest on the balance every month.');
    expect(sch.years.map((y) => [y.fy, y.interest, y.principal, y.closing])).toEqual([
      ['2026-27', '1,41,000', '2,00,000', '10,00,000'], ['2027-28', '1,02,000', '4,00,000', '6,00,000'],
      ['2028-29', '54,000', '4,00,000', '2,00,000'], ['2029-30', '9,000', '2,00,000', '0'],
    ]);
    expect(sch.years[0].months.find((m) => m.ym === '2026-12')).toEqual({
      ym: '2026-12', month: 'Dec 2026', opening: '12,00,000', interest: '12,000', principal: '1,00,000', paid: '1,12,000', closing: '11,00,000', instalment: 1,
      // The exact figures beside the words, for the Excel copy (1% of 12,00,000 is 12,000).
      n: { opening: 1200000, interest: 12000, principal: 100000, paid: 112000, closing: 1100000 },
    });
  });
  it('gives the loan, its whole interest and the months its life turns on (Rahul\'s eighth review, point 3)', () => {
    const sch = preview(CASE_A).schedule!;
    // By hand: 12,00,000 lent; interest 1,41,000 + 1,02,000 + 54,000 + 9,000 = 3,06,000 (the years above); 12 quarterly
    // instalments of 1,00,000 from December 2026, so the last in September 2029, and the balance first 6,00,000 after the
    // sixth, March 2028. The first already repays more than its interest (1,00,000 against 12,000), so no such month is marked.
    expect([sch.loan, sch.interest, sch.count]).toEqual(['12,00,000', '3,06,000', 12]);
    expect(sch.marks.map((m) => [m.kind, m.month])).toEqual([['first', 'Dec 2026'], ['half', 'Mar 2028'], ['last', 'Sep 2029']]);
  });
  it('is shown as soon as the loan terms are in, before any projections', () => {
    const p = preview({ ...CASE_A, cells: {}, modes: {} });
    expect([p.schedule?.years.length, p.statement]).toEqual([4, undefined]);
  });
  it('an EMI is read back to the rupee, never paise on screen (POL3)', () => {
    const emi: State = { ...CASE_A, loan: { ...CASE_A.loan, amount: '10 L', moratoriumMonths: '0', instalments: '12', repayment: 'emi' } };
    expect(preview(emi).schedule?.level).toBe('EMI ₹88,849 per month, interest included, to the nearest rupee.');
  });
});

describe('one answer for several questions', () => {
  it('each preset answers the four choices, and they change the rows asked', () => {
    const keys = (method: string) => rowsOf({ ...START, source: 'own', method }).map((r) => r.key);
    expect(keys('rbi-2020')).toEqual(['pat', 'depreciation', 'nonCash', 'interestTL', 'principalTL', 'interestOther']);
    expect(keys('schedule-iii')).toEqual(['pat', 'depreciation', 'nonCash', 'interestTL', 'principalTL', 'interestOther', 'leaseRentals']);
  });
  it('who the borrower is sets the tax for every year: a company pays 25.168%', () => {
    // Case A's profit before tax 1,59,000, 4,68,000, 5,86,000 and 6,41,000 at 25.168%: 40,017.12, 1,17,786.24, 1,47,484.48 and
    // 1,61,326.88, printed as the running total rounded less the last (CAST2): 40,017; 1,57,803 − 40,017 = 1,17,786;
    // 3,05,288 − 1,57,803 = 1,47,485; 4,66,615 − 3,05,288 = 1,61,327.
    const s = withBorrower({ ...CASE_A, modes: { ...CASE_A.modes, taxPct: 'years' }, cells: { ...CASE_A.cells, taxPct: ['', '30'] } }, 'company');
    expect([s.borrower, s.modes.taxPct]).toEqual(['company', 'borrower']);
    const p = preview(s);
    expect(p.needs).toEqual(['A benchmark DSCR for the average, the lowest year, or both']);
    expect(line(p, 'tax')).toEqual(['40,017', '1,17,786', '1,47,485', '1,61,327']);
  });
  it('asks who the borrower is when the tax is to be worked out by it', () => {
    expect(preview({ ...CASE_A, modes: { ...CASE_A.modes, taxPct: 'borrower' } }).needs).toEqual(['Type of borrower: sets the tax rate', 'A benchmark DSCR for the average, the lowest year, or both']);
  });
});

describe('a first year with interest only (the owner\'s report: "1 year is not available")', () => {
  // Drawn in October 2026 with 6 months' moratorium: 2026-27 has only interest, 50,00,000 × 10% ÷ 12 × 6 = 2,50,000.
  // The projections, typed year by year, start in 2027-28, so the first column is left empty.
  const LATE: State = {
    ...START, source: 'plan', method: 'common',
    loan: { amount: '50 L', ratePct: '10', disbursed: '2026-10', moratoriumMonths: '6', instalments: '60', repayment: 'emi' },
    cells: { pbdit: ['', '18 L', '20 L', '22 L', '24 L', '26 L'], depreciation: ['', '4 L', '3.5 L', '3 L', '2.6 L', '2.2 L'], interestOther: ['1 L'], taxPct: ['25.168'] },
    modes: { pbdit: 'years', depreciation: 'years', nonCash: 'none', otherLoans: 'none', interestOther: 'same', taxPct: 'same' },
    target: { average: '1.50', minimum: '1.20' },
  };
  it('asks which year the figures start in, and shows no statement until answered', () => {
    const p = preview(LATE);
    expect(p.needs).toEqual([
      'The first year of your figures: 2026-27 or 2027-28',
      'Profit before interest, depreciation and tax for 2026-27', 'Depreciation for 2026-27',
    ]);
    expect([p.leadingInterest, p.statement]).toEqual([[{ fy: '2026-27', amount: '₹2,50,000' }], undefined]);
  });
  it('starting in 2027-28 keeps each figure under its year, completes the preview and says what was left out', () => {
    const s = withPlanStart(LATE, '2027-28');
    expect(yearsOf(s).years).toEqual(['2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect([s.cells.pbdit[0], s.cells.depreciation[4], s.cells.taxPct[0], s.cells.interestOther[0]]).toEqual(['18 L', '2.2 L', '25.168', '1 L']);
    const p = preview(s);
    expect([p.needs, p.statement?.years[0]]).toEqual([[], '2027-28']);
    expect(p.beforeStart).toBe('Left out: 2026-27, before your figures start. Its interest (₹2,50,000) is taken as paid from the project cost (capitalised), not from profits.');
    expect(loanRead(yearsOf(s))).toMatch(/The loan runs over 2026-27 to 2031-32\.$/);
  });
  it('starting in 2026-27 asks for its figures; going back restores the columns', () => {
    expect(preview(withPlanStart(LATE, '2026-27')).needs).toEqual(['Profit before interest, depreciation and tax for 2026-27', 'Depreciation for 2026-27']);
    const back = withPlanStart(withPlanStart(LATE, '2027-28'), '2026-27');
    expect([back.cells.pbdit, yearsOf(back).years[0]]).toEqual([LATE.cells.pbdit, '2026-27']);
  });
});

describe('a few answers instead of every year (the owner: "that is the job it is supposed to do")', () => {
  // 50 L at 10%, EMI over 60 months from April 2027 (drawn April 2027, no moratorium): 5 years, 2027-28 to 2031-32.
  const SHORT: State = {
    ...START, source: 'plan', method: 'common',
    loan: { amount: '50 L', ratePct: '10', disbursed: '2027-04', moratoriumMonths: '0', instalments: '60', repayment: 'emi' },
    cells: { pbdit: ['18 L'], depreciation: ['4 L'], interestOther: ['1 L'] }, rates: { pbdit: '10' },
    modes: { nonCash: 'none', otherLoans: 'none', interestOther: 'same' }, target: { average: '1.50', minimum: '1.20' },
  };
  it('profit grows from one figure and one rate; depreciation and interest are one figure each', () => {
    const s = withTaxRate(SHORT, '25.168'), p = preview(s);
    expect(p.needs).toEqual([]);
    // 18,00,000 growing 10% a year: 19,80,000, 21,78,000, 23,95,800, 26,35,380.
    expect(line(p, 'pbdit')).toEqual(['18,00,000', '19,80,000', '21,78,000', '23,95,800', '26,35,380']);
    expect(line(p, 'Less: depreciation')).toEqual(['4,00,000', '4,00,000', '4,00,000', '4,00,000', '4,00,000']);
  });
  it('names each missing answer once, never a line per year', () => {
    const p = preview({ ...SHORT, rates: {}, modes: { otherLoans: 'none', interestOther: 'same' } });
    expect(p.needs).toEqual([
      'Profit before interest, depreciation and tax: growth per year (%)',
      'Other non-cash charges: none, or the amount',
      'Type of borrower: sets the tax rate',
      'A benchmark DSCR for the average, the lowest year, or both',
    ].filter((n) => !n.startsWith('A benchmark')));
  });
  it('depreciation on the written-down value falls by its rate: 9,00,000 at 15% gives 7,65,000 then 6,50,250', () => {
    const s = withTaxRate({ ...SHORT, cells: { ...SHORT.cells, depreciation: ['9 L'] }, rates: { pbdit: '10', depreciation: '15' }, modes: { ...SHORT.modes, depreciation: 'fall' } }, '25.168');
    expect(line(preview(s), 'Less: depreciation')?.slice(0, 3)).toEqual(['9,00,000', '7,65,000', '6,50,250']);
  });
});

describe('reading and showing', () => {
  it('financial years', () => {
    expect(['2026-27', '2026-2027', 'FY 2026-27', '2026-28', '2026', '2026-2028'].map(parseFy))
      .toEqual(['2026-27', '2026-27', '2026-27', undefined, undefined, undefined]);
  });
  it('amounts read back once the field is left', () => {
    expect(['150000', '1.5 L', '-50000', '1234.5', 'lots'].map(tidyAmount)).toEqual(['1,50,000', '1,50,000', '-50,000', '1,234.50', 'lots']);
  });
  it('a DSCR just below its target never shows as the target', () => {
    expect([ratioText(1.4996, 1.5), ratioText(1.5, 1.5), ratioText(1.4951), ratioText(1.2031, 1.2)]).toEqual(['1.4996', '1.50', '1.50', '1.20']);
  });
});

describe('this year\'s figures and sales growth; the rest assumed (the owner: "assume the rest")', () => {
  // Fictional case A′: case A's loan, and only this year's figures (engine/data/defaults.json assumes the rest).
  // Profit before interest, depreciation and tax 5,00,000 growing 10% with sales: 5,50,000, 6,05,000, 6,65,500.
  // Depreciation 1,50,000 every year; tax 31.2% (assumed). Working-capital interest 50,000 grows with sales (assumed,
  // DSCR row C, point 5): 55,000, 60,500, 66,550. The loan's interest: 1,41,000, 1,02,000, 54,000, 9,000.
  // 2026-27: before tax 5,00,000 − 1,50,000 − 1,41,000 − 50,000 = 1,59,000; tax 49,608; cash 5,00,000 − 50,000 − 49,608 = 4,00,392
  //   against 3,41,000 = 1.17. 2027-28: before tax 5,50,000 − 1,50,000 − 1,02,000 − 55,000 = 2,43,000, tax 75,816,
  //   cash 5,50,000 − 55,000 − 75,816 = 4,19,184 / 5,02,000 = 0.835. 2028-29: 3,40,500, 1,06,236, 4,38,264 / 4,54,000 = 0.965.
  //   2029-30: 4,39,950, 1,37,264.40, 4,61,685.60 / 2,09,000 = 2.209. Average 17,19,525.60 / 15,06,000 = 1.142; lowest 0.84 in 2027-28.
  // A second way, cash = (profit − working-capital interest) × 0.688 + 0.312 × (depreciation + the loan's interest):
  //   4,50,000 × 0.688 + 0.312 × 2,91,000 = 4,00,392; 4,95,000 × 0.688 + 78,624 = 4,19,184; 5,44,500 × 0.688 + 63,648 = 4,38,264;
  //   5,98,950 × 0.688 + 49,608 = 4,61,685.60. Checked by a short script, both ways.
  // Held at 50,000 every year (Same every year, as before row C): before tax 2,48,000, 3,51,000, 4,56,500 in the later years;
  //   tax 77,376, 1,09,512, 1,42,428; cash 4,22,624, 4,45,488, 4,73,072; DSCR 1.17, 0.84, 0.98, 2.26; average 17,41,576 / 15,06,000 = 1.16.
  const A2: State = {
    ...ASSUMED,
    loan: { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' },
    cells: { ...ASSUMED.cells, pbdit: ['5,00,000'], depreciation: ['1,50,000'], interestOther: ['50,000'] },
    rates: { pbdit: '10' },
  };
  it('opens with the method and the target answered, asking only the loan', () => {
    const p = preview(ASSUMED);
    expect(p.started).toBe(true);
    expect(p.needs.some((n) => /target|DSCR is worked out|Where the yearly figures/.test(n))).toBe(false);
    expect(p.needs[0]).toBe('Loan amount');
  });
  it('works everything out from this year\'s figures and lists what it assumed', () => {
    const p = preview(A2);
    expect(p.needs).toEqual([]);
    expect(line(p, 'pbdit')).toEqual(['5,00,000', '5,50,000', '6,05,000', '6,65,500']);
    expect(line(p, 'Less: interest on working capital')).toEqual(['50,000', '55,000', '60,500', '66,550']);
    expect(line(p, 'tax')).toEqual(['49,608', '75,816', '1,06,236', '1,37,264']);
    expect(line(p, 'dscr')).toEqual(['1.17', '0.84', '0.97', '2.21']);
    expect([p.average, p.lowest, p.lowestYear, p.verdict?.meets]).toEqual(['1.14', '0.84', '2027-28', false]);
    expect(p.assumed.map((a) => a.id)).toEqual(['method', 'target', 'tax', 'margin', 'asset', 'depreciation', 'interest', 'otherLoans', 'nonCash', 'promoters', 'loanPurpose', 'oneDraw', 'lossesBefore']);
    expect(p.assumed.find((a) => a.id === 'interest')?.shown).toMatch(/growing with sales/);
    expect(statusText(p)).toBe('All questions answered, on 13 assumptions');
  });
  it('working-capital interest held the same every year, when told: the figures worked before row C', () => {
    const p = preview({ ...A2, modes: { ...A2.modes, interestOther: 'same' } });
    expect(line(p, 'Less: interest on working capital')).toEqual(['50,000', '50,000', '50,000', '50,000']);
    expect(line(p, 'tax')).toEqual(['49,608', '77,376', '1,09,512', '1,42,428']);
    expect(line(p, 'dscr')).toEqual(['1.17', '0.84', '0.98', '2.26']);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['1.16', '0.84', '2027-28']);
    expect(p.assumed.map((a) => a.id)).not.toContain('interest');
  });
  it('working-capital interest grows with sales only while sales grow: flat sales keep it flat', () => {
    const flat = preview({ ...A2, modes: { ...A2.modes, pbdit: 'same' } });
    expect(line(flat, 'Less: interest on working capital')).toEqual(['50,000', '50,000', '50,000', '50,000']);
    // A CA's figure for every year gives no growth to follow: the choice is not offered, and the line asks how it is given.
    const rows = rowsOf({ ...A2, modes: { ...A2.modes, pbdit: 'years' } });
    expect(rows.find((r) => r.key === 'interestOther')?.modes).not.toContain('sales');
  });
  it('an assumption that is changed leaves the list', () => {
    const s = withTaxRate({ ...A2, target: { average: '1.25', minimum: '1.20' } }, '25.168');
    expect(preview(s).assumed.map((a) => a.id)).toEqual(['method', 'margin', 'asset', 'depreciation', 'interest', 'otherLoans', 'nonCash', 'promoters', 'loanPurpose', 'oneDraw', 'lossesBefore']);
  });
  it('own yearly figures take none of the assumptions about the figures; coming back restores them', () => {
    const own = withSource(A2, 'own');
    expect(own.modes).toEqual({});
    expect(preview(own).assumed.map((a) => a.id)).toEqual(['method', 'target']);
    expect(withSource(own, 'plan').modes).toEqual(A2.modes);
    expect(withSource(START, 'plan').modes).toEqual({});
  });
  it('a loan drawn in October: the figures start in its first year until that is changed', () => {
    const oct: State = { ...A2, loan: { ...A2.loan, disbursed: '2026-10' } };
    const p = preview(oct);
    expect([yearsOf(oct).chosenStart, yearsOf(oct).startNeeded]).toEqual(['2026-27', false]);
    expect(p.needs).toEqual([]);
    expect(p.assumed.map((a) => a.id)).toContain('start');
    expect(preview(withPlanStart(oct, '2027-28')).assumed.map((a) => a.id)).not.toContain('start');
  });
});

describe('who the borrower is, loans already running and the new asset (P1e)', () => {
  // Fictional case A′ (above): case A's loan; profit before interest, depreciation and tax 5,00,000 growing 10%;
  // depreciation 1,50,000 and working-capital interest 50,000 every year (chosen: Same every year, as case P's engine test).
  const A2: State = {
    ...ASSUMED,
    loan: { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' },
    cells: { ...ASSUMED.cells, pbdit: ['5,00,000'], depreciation: ['1,50,000'], interestOther: ['50,000'] },
    modes: { ...ASSUMED.modes, interestOther: 'same' },
    rates: { pbdit: '10' },
  };
  it('a proprietor pays no tax on these profits (under ₹12,00,000): the DSCR rises from 1.16 to 1.41', () => {
    // Profit before tax 1,59,000 to 4,56,500, all under 12,00,000: no tax. Cash 4,50,000, 5,00,000, 5,55,000, 6,15,500
    // against 3,41,000, 5,02,000, 4,54,000, 2,09,000: 1.32, 1.00 (0.9960), 1.22, 2.94 (2.94498: rounded from 2.9450 it would wrongly read 2.95);
    // average 21,20,500 / 15,06,000 = 1.41.
    const p = preview(withBorrower(A2, 'proprietor'));
    expect(line(p, 'tax')).toEqual(['0', '0', '0', '0']);
    expect(line(p, 'dscr')).toEqual(['1.32', '1.00', '1.22', '2.94']);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['1.41', '1.00', '2027-28']);
    // The assumed rate gives way to the proprietor's own assumption: the new regime, the business's profit the only income.
    expect(p.assumed.map((a) => a.id)).toEqual(['method', 'target', 'proprietorTax', 'margin', 'asset', 'depreciation', 'otherLoans', 'nonCash', 'promoters', 'loanPurpose', 'oneDraw', 'drawings']);
  });
  it('DRAW2: a proprietor\'s drawings come off the cash for the loan, never the tax: the DSCR falls from 1.41 to 0.93', () => {
    // Case A′ for a proprietor taking 15,000 a month: 1,80,000 a year, every year (the whole year counts, D-POL-05). Tax
    // stays nil (drawings never touch the profit). Cash 4,50,000, 5,00,000, 5,55,000, 6,15,500 less 1,80,000 = 2,70,000,
    // 3,20,000, 3,75,000, 4,35,500 against 3,41,000, 5,02,000, 4,54,000, 2,09,000: 0.79 (0.79179), 0.64 (0.63745),
    // 0.83 (0.82599), 2.08 (2.08373); average 14,00,500 / 15,06,000 = 0.93 (0.92995). Worked again by hand, outside the engine.
    const s = { ...withBorrower(A2, 'proprietor'), drawings: '15,000' };
    const p = preview(s);
    expect(line(p, 'tax')).toEqual(['0', '0', '0', '0']);
    expect(line(p, 'drawings')).toEqual(['1,80,000', '1,80,000', '1,80,000', '1,80,000']);
    expect(p.statement?.lines.find((l) => l.id === 'drawings')?.label).toBe('Less: drawings');
    expect(line(p, 'available')).toEqual(['2,70,000', '3,20,000', '3,75,000', '4,35,500']);
    expect(line(p, 'dscr')).toEqual(['0.79', '0.64', '0.83', '2.08']);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['0.93', '0.64', '2027-28']);
    // Typed, they are held flat, said as such; none typed, none is taken out, said as such; a nought typed is the owner's own.
    expect(p.assumed.map((a) => a.id)).toContain('drawingsFlat');
    expect(p.assumed.map((a) => a.id)).not.toContain('drawings');
    const nought = preview({ ...s, drawings: '0' });
    expect([nought.average, line(nought, 'drawings'), nought.assumed.some((a) => a.id.startsWith('drawings'))]).toEqual(['1.41', undefined, false]);
    // Misread: asked again, never taken as none (rule 14).
    expect(preview({ ...s, drawings: 'lots' }).needs.some((n) => n.startsWith('Monthly drawings'))).toBe(true);
    // A firm's partners draw too (DESK-DSCR, over DRAW2's proprietor alone): the same 1,80,000 off the cash each year, the tax
    // as it was without them. A company pays no drawings: what was typed is not counted.
    const firm = preview({ ...withBorrower(A2, 'firm'), drawings: '15,000' }), none = preview(withBorrower(A2, 'firm'));
    const cash = (p: Preview) => line(p, 'available')!.map((t) => Number(t!.replace(/,/g, '')));
    expect(line(firm, 'drawings')).toEqual(['1,80,000', '1,80,000', '1,80,000', '1,80,000']);
    expect(line(firm, 'tax')).toEqual(line(none, 'tax'));
    expect(cash(firm)).toEqual(cash(none).map((n) => n - 180000));
    const company = preview({ ...withBorrower(A2, 'company'), drawings: '15,000' });
    expect([line(company, 'drawings'), company.assumed.some((a) => a.id.startsWith('drawings'))]).toEqual([undefined, false]);
  });
  it('the borrower says which EMIs to give', () => {
    expect([emisAsk(A2), ...BORROWER_CHOICES.map((b) => emisAsk(withBorrower(A2, b.id)))]).toEqual([
      'EMIs per month on loans already running: all of a proprietor\'s, business and personal; a firm\'s, LLP\'s or company\'s own loans only',
      'All EMIs per month, business and personal (home, car, personal loans)',
      'EMIs per month on the firm\'s own loans',
      'EMIs per month on the company\'s own loans',
    ]);
    expect(BORROWER_CHOICES.map((b) => [b.id, b.tax])).toEqual([
      ['proprietor', 'slab rates of 5% to 30% with 4% cess, nothing up to ₹12,00,000 of profit'], ['firm', '31.2%; 34.944% above ₹1,00,00,000'], ['company', '25.168%'],
    ]);
  });
  it('EMIs per month are debt service every month, until the last EMI when it is given', () => {
    // 20,000 a month running on and 15,000 a month to June 2027: 4,20,000, then 2,40,000 + 45,000 = 2,85,000, then 2,40,000.
    // 2026-27: cash 4,00,392 (the 31.2% assumed) against 3,41,000 + 4,20,000 = 7,61,000: 0.53.
    const s: State = { ...A2, modes: { ...A2.modes, otherLoans: 'emi' }, running: [{ emi: '20,000', last: '' }, { emi: 'about 15', last: '2027-06' }] };
    expect(preview(s).needs).toEqual(['Existing loans: the EMI per month of loan 2']);
    const p = preview({ ...s, running: [{ emi: '20,000', last: '' }, { emi: '15,000', last: 'Jun 2027' }] });
    expect(line(p, 'emis')).toEqual(['4,20,000', '2,85,000', '2,40,000', '2,40,000']);
    expect(line(p, 'service')).toEqual(['7,61,000', '7,87,000', '6,94,000', '4,49,000']);
    expect(line(p, 'dscr')).toEqual(['0.53', '0.54', '0.64', '1.05']);
    expect(p.assumed.map((a) => a.id)).not.toContain('otherLoans');
  });
  it('the new asset\'s income counts from the month it starts running', () => {
    // 3,60,000 a year from October 2026: 1,80,000 in 2026-27 (6 months), then 3,60,000. 2026-27: before tax 3,39,000,
    // tax 1,05,768, cash 5,24,232 against 3,41,000: 1.54.
    const s: State = { ...A2, modes: { ...A2.modes, assetIncome: 'from' }, asset: { yearly: '3.6 L', from: '' } };
    expect(preview(s).needs).toEqual(['Extra income from the new asset: the month it starts running, like 2026-10']);
    const p = preview({ ...s, asset: { yearly: '3.6 L', from: '2026-10' } });
    expect(line(p, 'asset')).toEqual(['1,80,000', '3,60,000', '3,60,000', '3,60,000']);
    expect(line(p, 'pbt')).toEqual(['3,39,000', '6,08,000', '7,11,000', '8,16,500']);
    expect(line(p, 'dscr')).toEqual(['1.54', '1.34', '1.53', '3.45']);
    expect(p.assumed.map((a) => a.id)).not.toContain('asset');
  });
  it('fictional case P through the page gives the engine\'s figures (tests/dscr.test.ts)', () => {
    const P: State = withBorrower({
      ...A2,
      cells: { ...A2.cells, pbdit: ['15 L'], depreciation: ['2 L'], interestOther: ['1 L'] },
      modes: { ...A2.modes, otherLoans: 'emi', assetIncome: 'from' },
      running: [{ emi: '25,000', last: '' }, { emi: '15,000', last: '2027-12' }], asset: { yearly: '3,60,000', from: '2026-10' },
    }, 'proprietor');
    const p = preview(P);
    expect(p.needs).toEqual([]);
    expect(line(p, 'tax')).toEqual(['40,560', '1,26,464', '1,70,768', '2,20,350']);
    expect(line(p, 'available')).toEqual(['15,39,440', '17,83,536', '19,04,232', '20,36,150']);
    expect(line(p, 'dscr')).toEqual(['1.88', '1.90', '2.53', '4.00']);
    expect([p.average, p.lowest, p.lowestYear]).toEqual(['2.40', '1.88', '2026-27']);
  });
});
