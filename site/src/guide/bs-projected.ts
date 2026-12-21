/**
 * /projections/balance-sheet-for-bank-loan/ (row B1-6 of docs/SEO-TODO.md, Archetype 2, D-UX-453): the projected balance
 * sheet. The page owns how each line of next year's balance sheet comes from this year's and the year's money, why cash is
 * worked out and never typed, why both sides then agree with no balancing figure, and the funding gap when growth outruns
 * the bank's limit. It leaves the cash cycle to /cma/working-capital/, how a bank sizes the limit to /cma/cc-limit/ and the
 * CMA forms to /cma/excel/, one linked line each; the projections tool takes the reader's own books.
 *
 * The case is the projections tool's own worked example (site/src/projections/model.ts `exampleState`, held equal to it in
 * tests/bs-projected.test.ts), on fixed years: books for 2025-26, 2026-27 running, 2027-28 to 2029-30 projected. Every
 * figure is engine/balance-sheet.ts's, which reads engine/projections.ts; the test works the case again by hand.
 */
import { balanceSheet, type BalanceSheet, type BsYear } from '../../../engine/balance-sheet';
import type { ProjInput, ProjLevers } from '../../../engine/projections';
import { inr } from '../../../engine/util';
import { RBI_WC } from './rbi';
import type { Guide, Row, Term } from './report-guides';

const rs = (n: number) => `₹${inr(Math.round(n))}`;
/** A figure that may be below nil, said as one. */
const signed = (n: number) => (n < 0 ? `−${rs(-n)}` : rs(n));
/** Cash at a year's end: below nil it is money the business is short of, said as such. */
export const cashWords = (y: Pick<BsYear, 'gap' | 'owns'>) => (y.gap > 0 ? `Short by ${rs(y.gap)}` : rs(y.owns.cash));
export const growthWords = (g: number) => (g < 0 ? `−${-g}%` : `${g}%`);

export const BS_NAME = 'Meera Steels';
/** The books' year ends in March of this year; the year now running starts in April of it. Fixed, so the page's years do not move. */
export const BS_START = 2026;
/** The case: the projections tool's worked example at 10% growth a year, with the bank borrowing ₹35,00,000 now. */
export const BS_CASE: ProjInput = {
  startYear: BS_START, audited: true, borrower: 'proprietor', estSales: 21600000, growthPct: 10, existingLimit: 3500000,
  past: { last: {
    sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000, depreciation: 600000,
    wcInterest: 350000, tlInterest: 240000, tax: 365000, drawings: 766500,
    capital: 1500000, reserves: 1000000, promoterLoans: 500000, termLoans: 2400000, tlDue12: 400000, bankWc: 3500000, creditors: 2200000, otherCl: 400000,
    netBlock: 3400000, nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 200000, otherCa: 800000,
  } },
};
/** The growth rates the table shows, and the one the page teaches the gap on. */
export const BS_RATES = [-10, 0, 10, 20, 30] as const;
export const BS_GAP_RATE = 30;

/** The case at a growth rate, with any of the levers the workbench offers. */
export function bsAt(growthPct: number, levers: Pick<ProjLevers, 'stockDays' | 'debtorDays' | 'capitalIn'> = {}): BalanceSheet {
  const r = balanceSheet({ ...BS_CASE, growthPct, ...levers });
  if (!('years' in r)) throw new Error(`/projections/balance-sheet-for-bank-loan/: the case at ${growthPct}% did not work out (${'blocked' in r ? r.blocked : r.needs.join(', ')})`);
  return r;
}
const last = (b: BalanceSheet) => b.years[b.years.length - 1];

export function bsRows(): Row[] {
  return BS_RATES.map((g) => {
    const y = last(bsAt(g));
    return { cells: [growthWords(g), rs(y.sales), rs(y.owes.bankWc), cashWords(y), rs(y.owns.total)], snap: { key: `g${g}`, set: { growth: g } } };
  });
}

export function bsProjectedGuide(): Guide {
  const b = bsAt(BS_CASE.growthPct!), o = b.opening, y = b.years[0], z = last(b), br = y.bridge, g = BS_CASE.growthPct!;
  const gapB = bsAt(BS_GAP_RATE), gapY = gapB.years.find((x) => x.gap > 0);
  if (!gapY) throw new Error(`/projections/balance-sheet-for-bank-loan/: no funding gap at ${BS_GAP_RATE}% growth`);
  const est = b.projection.years.find((x) => x.id === 'est')!;
  const owner = (w: typeof o.owes) => w.capital + w.reserves + w.promoterLoans;
  // The increase in working capital, part by part: only the parts that moved.
  const moved: [string, number, boolean][] = [
    ['Increase in stock', y.owns.stock - o.owns.stock, false], ['Increase in debtors', y.owns.debtors - o.owns.debtors, false], ['Increase in other current assets', y.owns.otherCa - o.owns.otherCa, false],
    ['Increase in creditors', y.owes.creditors - o.owes.creditors, true], ['Increase in other current liabilities', y.owes.otherCl - o.owes.otherCl, true],
  ];
  const tradeTerms: Term[] = moved.filter(([, n]) => Math.round(n) !== 0).map(([label, n, less], k) => ({ label, value: rs(n), ...(k && less ? { op: '−' as const } : {}) }));
  const bankDown = br.bank < 0;
  return {
    slug: 'balance-sheet-for-bank-loan', hub: 'projections',
    question: 'Projected balance sheet for a bank loan: three years that balance',
    title: 'Projected balance sheet for bank loan: format and how it balances',
    description: 'How each line of a projected balance sheet follows from the year before, why cash is worked out from the year’s money, and how both sides agree with no balancing figure.',
    lead: 'A projected balance sheet is the books for the years ahead. Each line follows from last year’s: retained profit adds to the owner’s capital, repayments lower the loans, depreciation lowers the fixed assets, and higher sales need more stock and debtors. Cash is what is left once every other line is worked out, so the two sides agree with no balancing figure.',
    notes: [],
    who: { name: BS_NAME, line: `A steel trader run by its proprietor, with audited books for 2025-26 and sales of ${rs(BS_CASE.past.last!.sales!)}.` },
    facts: [
      { label: 'Books', value: 'Audited, 2025-26' },
      { label: 'Sales in 2025-26', value: rs(BS_CASE.past.last!.sales!) },
      { label: `Sales expected in ${est.fy}`, value: rs(BS_CASE.estSales!) },
      { label: `Sales growth after ${est.fy}`, value: `${g}% a year` },
      { label: 'Bank borrowing now', value: rs(BS_CASE.existingLimit!) },
      { label: 'Term loan', value: `${rs(BS_CASE.past.last!.termLoans!)}, ${rs(BS_CASE.past.last!.tlDue12!)} repaid a year` },
    ],
    answer: [
      { label: `Balance sheet total, ${z.fy}`, value: rs(z.owns.total) },
      { label: `Cash, ${z.fy}`, value: cashWords(z) },
      { label: `Bank borrowing, ${z.fy}`, value: rs(z.owes.bankWc) },
      { label: 'Difference, assets less liabilities', value: rs(z.difference) },
    ],
    blocks: [
      { head: `From ${o.fy} to ${y.fy}, line by line`, steps: [
        { say: `A projected balance sheet starts from the one before it. ${o.fy}, the year now running, closes with ${rs(o.owes.total)} in liabilities and ${rs(o.owns.total)} in assets. Liabilities are what the business owes its owner, its lenders and its suppliers. Assets are what it holds.`,
          eq: { name: `Liabilities at the end of ${o.fy}`, op: '+', terms: [{ label: 'Owner’s capital and reserves', value: rs(owner(o.owes)) }, { label: 'Term loan', value: rs(o.owes.termLoans) },
            { label: 'Bank borrowing', value: rs(o.owes.bankWc) }, { label: 'Creditors and other liabilities', value: rs(o.owes.creditors + o.owes.otherCl) }], result: rs(o.owes.total) } },
        { say: `In ${y.fy} the business makes ${rs(br.profit)} after tax, and the owner takes ${rs(br.drawings)} out. What stays adds to the owner’s capital in the business. In the books this line is reserves and surplus.`,
          eq: { name: `Reserves and surplus, ${y.fy}`, op: '+', terms: [{ label: `At the end of ${o.fy}`, value: rs(o.owes.reserves) }, { label: 'Profit after tax', value: rs(br.profit) },
            { label: 'Drawings', value: rs(br.drawings), op: '−' }], result: rs(y.owes.reserves) } },
        { say: `No new machines or premises are bought, and those the business has lose value with use and age. That loss is a cost in the profit, but no cash leaves for it. This is depreciation, and the fixed assets fall by it.`,
          eq: { name: `Fixed assets, ${y.fy}`, op: '−', terms: [{ label: `At the end of ${o.fy}`, value: rs(o.owns.netBlock) }, { label: 'Depreciation', value: rs(br.depreciation) }], result: rs(y.owns.netBlock) } },
        { say: `The business repays ${rs(br.repaid)} of its term loan, so the loan falls by that much, and the cash falls with it.`,
          eq: { name: `Term loan, ${y.fy}`, op: '−', terms: [{ label: `At the end of ${o.fy}`, value: rs(o.owes.termLoans) }, { label: 'Repaid', value: rs(br.repaid) }], result: rs(y.owes.termLoans) } },
        { say: `Sales grow ${g}%, to ${rs(y.sales)}. Selling more, the business holds more stock and is owed more by its customers; its suppliers give credit on part of that stock. The rest is cash tied up in the trade: the increase in working capital.`,
          eq: { name: 'Increase in working capital', op: '+', terms: tradeTerms, result: rs(br.trade) },
          see: { text: 'The cash cycle: how long a business’s money stays in its trade', href: '/cma/working-capital/' } },
        { say: `The bank lends for stock and debtors through cash credit. It takes a quarter of the year’s sales as the money the trade needs. The owner must bring in 5% of the sales, or the net working capital (current assets less current liabilities) when that is larger. The bank’s limit is the quarter of the sales less that sum. This is the turnover method. Here the business borrows the full limit: ${rs(y.owes.bankWc)} for ${y.fy}, against ${rs(o.owes.bankWc)} at the end of ${o.fy}, so ${bankDown ? `it repays ${rs(-br.bank)} of its cash credit` : `it borrows ${rs(br.bank)} more`}.`,
          see: { text: 'The cash credit limit: the turnover method and the second method', href: '/cma/cc-limit/' } },
        { say: 'Cash is never typed in. It is what the year’s money leaves: the cash at the start, with every rupee in and out of the year added and taken away. This is the funds flow.',
          eq: { name: `Cash at the end of ${y.fy}`, op: '+', terms: [
            { label: `Cash at the end of ${o.fy}`, value: rs(br.opening) }, { label: 'Profit after tax', value: rs(br.profit) }, { label: 'Depreciation, no cash spent', value: rs(br.depreciation) },
            { label: 'Drawings', value: rs(br.drawings), op: '−' }, { label: br.trade < 0 ? 'Decrease in working capital' : 'Increase in working capital', value: rs(Math.abs(br.trade)), op: br.trade < 0 ? '+' : '−' },
            { label: 'Term loan repaid', value: rs(br.repaid), op: '−' }, { label: bankDown ? 'Cash credit repaid' : 'Increase in cash credit', value: rs(Math.abs(br.bank)), op: bankDown ? '−' : '+' },
          ], result: signed(br.closing) } },
        { say: `Add each side. Both come to ${rs(y.owns.total)}, with no balancing figure. A balancing figure means a line was not worked out.`,
          eq: { name: 'Difference, assets less liabilities', op: '−', terms: [{ label: 'Total assets', value: rs(y.owns.total) }, { label: 'Total liabilities', value: rs(y.owes.total) }], result: rs(y.difference) },
          see: { text: 'The same years in the bank’s CMA forms, as an Excel file', href: '/cma/excel/' } },
        { say: `The next two years follow the same steps from each year’s end. The bank’s limit rises with sales, but it covers only part of the extra stock and debtors; the owner’s part must come from retained profit. When sales grow fast, the owner’s part grows faster than that profit, and the cash runs out: at ${BS_GAP_RATE}% growth, cash at the end of ${gapY.fy} comes to ${rs(gapY.gap)} below nil. The owner must bring in that sum as capital, or close it by drawing less or collecting sooner. This is the funding gap: the balance sheet shows it as cash below nil, never as an invented loan to make the sides match.` },
      ] },
    ],
    calc: { kind: 'projbs', growthPct: g },
    bench: { head: 'Sales growth and the balance sheet', on: `g${g}`, text: `Five growth rates on the same books. Each row balances; at ${BS_GAP_RATE}% the cash falls below nil, and that shortfall is the funding gap. Tap a row to try it above.`, table: {
      caption: `Sales, bank borrowing, cash and the balance sheet total in ${z.fy}, by sales growth`,
      head: ['Sales growth each year', `Sales ${z.fy}`, `Bank borrowing ${z.fy}`, `Cash ${z.fy}`, `Balance sheet total ${z.fy}`], rows: bsRows(),
    } },
    source: `Each year follows the projections’ rules: no new fixed assets, depreciation at the books’ own rate, the term loan repaid at the books’ yearly instalment, drawings at the books’ share of profit. Tax at a proprietor’s slabs: section 202 of the Income-tax Act, 2025, as amended by the Finance Act, 2026. Bank borrowing at the turnover method’s limit: ${RBI_WC.name}, ${RBI_WC.turnover}; read ${RBI_WC.read}. Each figure is the engine’s, worked again by hand in the site’s tests.`,
    cite: { text: RBI_WC.link, href: RBI_WC.href },
    own: { text: 'To go on with a business’s own books, open the projections. They take last year’s balance sheet and profit, build three years ahead, and check each ratio against its benchmark.',
      href: '/projections/?example=meera-steels', cta: 'Open the projections on this case' },
  };
}
