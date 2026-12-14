/**
 * Case K (site/src/cma/example.ts, worked by hand in tests/cma.test.ts) as a chartered accountant's own CMA workbook
 * (CMA4a): Forms I to VI on six sheets in the RBI layout most CMA workbooks follow, five years across (three audited,
 * one estimated, one projected), in lakh. The heads are split into the lines a CA's Form II and Form III print, each
 * split chosen here and added back below (`K_PARTS`), so the test can check every head against case K's own figures in
 * whole paise. Forms I, IV, V and VI are worked from the others and must never be read twice. Fictional; nobody's data.
 */
import type { Sheet, SheetCell } from '../../engine/read-sheet';
import { EXAMPLE } from '../../site/src/cma/example';

export type Value = string | number | null;
export interface Spec { name: string; rows: Value[][] }

const k = EXAMPLE.rows;
const at = (xs: number[], i: number) => xs[i];
/** Exact in tenths of a lakh, so 2.5 - 1 is 1.5 and never 1.4999999. */
const sub = (a: number, b: number) => Math.round(a * 10 - b * 10) / 10;
const add = (...xs: number[]) => Math.round(xs.reduce((s, x) => s + x * 10, 0)) / 10;
const Y = [0, 1, 2, 3, 4];
const each = (f: (i: number) => number | string) => Y.map(f);

/** The splits, chosen for this fixture; each head is their sum (checked in tests/cma-book.test.ts). */
export const K_PARTS = {
  export: [20, 25, 30, 35, 40],
  imported: [15, 18, 20, 24, 28],
  power: [12, 14, 16, 18, 21],
  // Stocks at the start and end of each year: in 2023-24 they grew, so the raw materials bought are 2 more than consumed.
  sipOpen: [4, 5, 5, 5, 5], sip: 5, fgOpen: [7, 8, 8, 8, 8], fg: 8, spares: 2,
  advCustomers: [2, 2, 2, 3, 3], taxProvision: [3, 3, 4, 4, 4], statutory: [1, 1, 1, 1, 1],
  exportDebtors: [3, 4, 5, 6, 7],
  advSuppliers: [2, 2, 3, 3, 4], advTax: [2, 2, 2, 3, 3],
  gross: [80, 86, 95, 105, 160],
};
const P = K_PARTS;
/** Raw materials as Form II prints them: case K's materials consumed, plus the growth in stocks the form takes back out. */
const raw = (i: number) => add(at(k.materials, i), P.sip - P.sipOpen[i], P.fg - P.fgOpen[i]);
const made = (i: number) => add(raw(i), at(k.otherDirect, i), at(k.depreciation, i));
const production = (i: number) => sub(add(made(i), P.sipOpen[i]), P.sip);

const pbt = (i: number) => sub(add(at(k.sales, i), at(k.otherIncome, i)),
  add(at(k.materials, i), at(k.otherDirect, i), at(k.employees, i), at(k.sga, i), at(k.depreciation, i), at(k.wcInterest, i), at(k.tlInterest, i)));
const np = (i: number) => sub(pbt(i), at(k.tax, i));
const otherCl = (i: number) => sub(at(k.otherCl, i), add(P.advCustomers[i], P.taxProvision[i], P.statutory[i]));
const cl = (i: number) => add(at(k.bankWc, i), at(k.creditors, i), at(k.otherCl, i), at(k.tlDue12, i));
const tl = (i: number) => add(sub(at(k.termLoans, i), at(k.tlDue12, i)), at(k.promoterLoans, i));
const nw = (i: number) => add(at(k.capital, i), at(k.reserves, i));
const ca = (i: number) => add(at(k.cash, i), at(k.debtors, i), at(k.stock, i), at(k.otherCa, i));
const head = ['Particulars', '31-03-2024', '31-03-2025', '31-03-2026', '31-03-2027', '31-03-2028'];
const kinds = ['', 'Audited', 'Audited', 'Audited', 'Estimated', 'Projected'];
const line = (no: string, label: string, f: (i: number) => number | string): Value[] => [no, label, ...each(f)];
const words = (no: string, label: string): Value[] => [no, label];
const nil = () => '-';

export const CMA_K_BOOK: Spec[] = [
  { name: 'Form I', rows: [
    ['FORM I: PARTICULARS OF THE EXISTING AND PROPOSED LIMITS FROM THE BANKING SYSTEM'], ['(Rs. in lakh)'],
    ['S. No.', 'Name of bank', 'Facility', 'Existing limit', 'Extent to which used', 'Limit proposed'],
    [1, 'Our bank', 'Cash credit', 70, 60, 95],
  ] },
  { name: 'Form II', rows: [
    ['FORM II: OPERATING STATEMENT'], ['(Rs. in lakh)'],
    [null, ...head], [null, ...kinds],
    words('1', 'Gross sales'),
    line('(i)', 'Domestic sales', (i) => sub(at(k.sales, i), P.export[i])),
    line('(ii)', 'Export sales', (i) => P.export[i]),
    line('', 'Sub-total (1)', (i) => at(k.sales, i)),
    line('2', 'Less: Excise duty', nil),
    line('3', 'Net sales (1 - 2)', (i) => at(k.sales, i)),
    line('4', '% age rise (+) or fall (-) in net sales as compared to previous year', (i) => (i ? Math.round((at(k.sales, i) / at(k.sales, i - 1) - 1) * 10000) / 100 : '-')),
    words('5', 'Cost of sales'),
    words('(i)', 'Raw materials (including stores and other items used in the process of manufacture)'),
    line('(a)', 'Imported', (i) => P.imported[i]),
    line('(b)', 'Indigenous', (i) => sub(raw(i), P.imported[i])),
    words('(ii)', 'Other spares'),
    line('(a)', 'Imported', nil),
    line('(b)', 'Indigenous', nil),
    line('(iii)', 'Power and fuel', (i) => P.power[i]),
    line('(iv)', 'Direct labour (factory wages and salaries)', (i) => sub(at(k.otherDirect, i), P.power[i])),
    line('(v)', 'Other manufacturing expenses', nil),
    line('(vi)', 'Depreciation', (i) => at(k.depreciation, i)),
    line('(vii)', 'Sub-total (i to vi)', made),
    line('(viii)', 'Add: Opening stocks-in-process', (i) => P.sipOpen[i]),
    line('', 'Sub-total', (i) => add(made(i), P.sipOpen[i])),
    line('(ix)', 'Deduct: Closing stocks-in-process', () => P.sip),
    line('(x)', 'Cost of production', production),
    line('(xi)', 'Add: Opening stock of finished goods', (i) => P.fgOpen[i]),
    line('', 'Sub-total', (i) => add(production(i), P.fgOpen[i])),
    line('(xii)', 'Deduct: Closing stock of finished goods', () => P.fg),
    line('(xiii)', 'Sub-total (Total cost of sales)', (i) => add(at(k.materials, i), at(k.otherDirect, i), at(k.depreciation, i))),
    line('6', 'Selling, general and administrative expenses', (i) => add(at(k.employees, i), at(k.sga, i))),
    line('(a)', 'of which salaries and staff costs', (i) => at(k.employees, i)),
    line('7', 'Sub-total (5 + 6)', (i) => add(at(k.materials, i), at(k.otherDirect, i), at(k.depreciation, i), at(k.employees, i), at(k.sga, i))),
    line('8', 'Operating profit before interest (3 - 7)', (i) => add(pbt(i), at(k.wcInterest, i), at(k.tlInterest, i), -at(k.otherIncome, i))),
    words('9', 'Interest'),
    line('(a)', 'On working capital', (i) => at(k.wcInterest, i)),
    line('(b)', 'On term loans', (i) => at(k.tlInterest, i)),
    line('10', 'Operating profit after interest (8 - 9)', (i) => sub(pbt(i), at(k.otherIncome, i))),
    words('11', '(i) Add: Other non-operating income'),
    line('(a)', 'Interest received', (i) => at(k.otherIncome, i)),
    line('', 'Sub-total (income)', (i) => at(k.otherIncome, i)),
    line('(ii)', 'Deduct: Other non-operating expenses', nil),
    line('(iii)', 'Net of other non-operating income / expenses', (i) => at(k.otherIncome, i)),
    line('12', 'Profit before tax / loss', pbt),
    line('13', 'Provision for taxes', (i) => at(k.tax, i)),
    line('14', 'Net profit / loss (12 - 13)', np),
    line('15 (a)', 'Equity dividend paid / drawings - amount', (i) => at(k.drawings, i)),
    line('15 (b)', 'Dividend rate (% age)', nil),
    line('16', 'Retained profit (14 - 15)', (i) => sub(np(i), at(k.drawings, i))),
    line('17', 'Retained profit / net profit (% age)', (i) => Math.round(sub(np(i), at(k.drawings, i)) / np(i) * 10000) / 100),
  ] },
  { name: 'Form III', rows: [
    ['FORM III: ANALYSIS OF BALANCE SHEET'], ['(Rs. in lakh)'],
    [null, ...head], [null, ...kinds],
    words('', 'LIABILITIES'),
    words('', 'Current liabilities'),
    words('1', 'Short-term borrowings from banks (including bills purchased, discounted and excess borrowings placed on repayment basis)'),
    line('(i)', 'From applicant bank', (i) => at(k.bankWc, i)),
    line('(ii)', 'From other banks', nil),
    line('(iii)', '(of which BP and BD)', nil),
    line('', 'Sub-total (A)', (i) => at(k.bankWc, i)),
    line('2', 'Short-term borrowings from others', nil),
    line('3', 'Sundry creditors (trade)', (i) => at(k.creditors, i)),
    line('4', 'Advance payments from customers / deposits from dealers', (i) => P.advCustomers[i]),
    line('5', 'Provision for taxation', (i) => P.taxProvision[i]),
    line('6', 'Dividend payable', nil),
    line('7', 'Other statutory liabilities (due within one year)', (i) => P.statutory[i]),
    line('8', 'Deposits / instalments of term loans / DPGs / debentures, etc. (due within one year)', (i) => at(k.tlDue12, i)),
    line('9', 'Other current liabilities and provisions (due within one year)', otherCl),
    line('', 'Sub-total (B)', (i) => sub(cl(i), at(k.bankWc, i))),
    line('10', 'Total current liabilities (total of 1 to 9)', cl),
    words('', 'Term liabilities'),
    line('11', 'Debentures (not maturing within one year)', nil),
    line('12', 'Preference shares (redeemable after one year)', nil),
    line('13', 'Term loans (excluding instalments payable within one year)', (i) => sub(at(k.termLoans, i), at(k.tlDue12, i))),
    line('14', 'Deferred payment credits (excluding instalments due within one year)', nil),
    line('15', 'Term deposits (repayable after one year)', nil),
    line('16', 'Unsecured loans from promoters', (i) => at(k.promoterLoans, i)),
    line('17', 'Total term liabilities (total of 11 to 16)', tl),
    line('18', 'Total outside liabilities (10 + 17)', (i) => add(cl(i), tl(i))),
    words('', 'Net worth'),
    line('19', 'Ordinary share capital', (i) => at(k.capital, i)),
    line('20', 'General reserve', nil),
    line('21', 'Revaluation reserve', nil),
    line('22', 'Other reserves (excluding provisions)', nil),
    line('23', 'Surplus (+) or deficit (-) in profit and loss account', (i) => at(k.reserves, i)),
    line('24', 'Net worth', nw),
    line('25', 'Total liabilities (18 + 24)', (i) => add(cl(i), tl(i), nw(i))),
    words('', 'ASSETS'),
    words('', 'Current assets'),
    line('26', 'Cash and bank balances', (i) => at(k.cash, i)),
    words('27', 'Investments (other than long-term investments)'),
    line('(i)', 'Government and other trustee securities', nil),
    line('(ii)', 'Fixed deposits with banks', nil),
    line('28 (i)', 'Receivables other than deferred and exports (including bills purchased and discounted by bankers)', (i) => sub(at(k.debtors, i), P.exportDebtors[i])),
    line('28 (ii)', 'Export receivables (including bill purchased and discounted)', (i) => P.exportDebtors[i]),
    line('29', 'Instalments of deferred receivables (due within one year)', nil),
    words('30', 'Inventory'),
    line('(i)', 'Raw materials (including stores and other items used in the process of manufacture)', (i) => sub(at(k.stock, i), P.sip + P.fg + P.spares)),
    line('(ii)', 'Stocks-in-process', () => P.sip),
    line('(iii)', 'Finished goods', () => P.fg),
    line('(iv)', 'Other consumable spares', () => P.spares),
    line('31', 'Advances to suppliers of raw materials and stores / spares', (i) => P.advSuppliers[i]),
    line('32', 'Advance payment of taxes', (i) => P.advTax[i]),
    line('33', 'Other current assets', (i) => sub(at(k.otherCa, i), add(P.advSuppliers[i], P.advTax[i]))),
    line('34', 'Total current assets (total of 26 to 33)', ca),
    words('', 'Fixed assets'),
    line('35', 'Gross block (land and building, machinery, work-in-progress)', (i) => P.gross[i]),
    line('36', 'Depreciation to date', (i) => sub(P.gross[i], at(k.netBlock, i))),
    line('37', 'Net block (35 - 36)', (i) => at(k.netBlock, i)),
    words('', 'Other non-current assets'),
    words('38', 'Investments / book debts / advances / deposits which are not current assets'),
    line('(i) (a)', 'Investments in subsidiary companies / affiliates', (i) => at(k.nonCurrent, i)),
    line('(b)', 'Others', nil),
    line('(ii)', 'Advances to suppliers of capital goods and contractors', nil),
    line('(iii)', 'Deferred receivables (maturity exceeding one year)', nil),
    line('39', 'Non-consumable stores and spares', nil),
    line('40', 'Other non-current assets including dues from directors', nil),
    line('41', 'Total other non-current assets', (i) => at(k.nonCurrent, i)),
    line('42', 'Intangible assets (patents, goodwill, preliminary expenses, bad / doubtful debts not provided for, etc.)', nil),
    line('43', 'Total assets', (i) => add(ca(i), at(k.netBlock, i), at(k.nonCurrent, i))),
    line('44', 'Tangible net worth (24 - 42)', nw),
    line('45', 'Net working capital (17 + 24) - (37 + 41 + 42)', (i) => sub(ca(i), cl(i))),
    line('46', 'Current ratio (34 / 10)', (i) => Math.round(ca(i) / cl(i) * 100) / 100),
    line('47', 'Total outside liabilities / tangible net worth (18 / 44)', (i) => Math.round(add(cl(i), tl(i)) / nw(i) * 100) / 100),
  ] },
  { name: 'Form IV', rows: [
    ['FORM IV: COMPARATIVE STATEMENT OF CURRENT ASSETS AND CURRENT LIABILITIES'], ['(Rs. in lakh)'],
    [null, ...head], [null, ...kinds],
    words('A', 'Current assets'),
    line('1', 'Raw materials', (i) => sub(at(k.stock, i), P.sip + P.fg + P.spares)),
    line('2', 'Receivables', (i) => at(k.debtors, i)),
    line('3', 'Other current assets', (i) => at(k.otherCa, i)),
    line('', 'Total current assets', ca),
    line('B', 'Sundry creditors (trade)', (i) => at(k.creditors, i)),
  ] },
  { name: 'Form V', rows: [
    ['FORM V: COMPUTATION OF MAXIMUM PERMISSIBLE BANK FINANCE FOR WORKING CAPITAL'], ['(Rs. in lakh)'],
    [null, ...head], [null, ...kinds],
    line('1', 'Total current assets', ca),
    line('2', 'Other current liabilities (other than bank borrowings)', (i) => sub(cl(i), at(k.bankWc, i))),
    line('3', 'Working capital gap (1 - 2)', (i) => add(ca(i), -cl(i), at(k.bankWc, i))),
  ] },
  { name: 'Form VI', rows: [
    ['FORM VI: FUNDS FLOW STATEMENT'], ['(Rs. in lakh)'],
    [null, ...head], [null, ...kinds],
    line('1', 'Net profit', (i) => np(i)),
    line('2', 'Depreciation', (i) => at(k.depreciation, i)),
    line('3', 'Increase in capital', (i) => (i ? sub(at(k.capital, i), at(k.capital, i - 1)) : '-')),
  ] },
];

/** The rows as the reader takes a sheet: row and column from 0; a figure a number, as the workbook would hold it. */
export function sheetsOf(specs: Spec[]): Sheet[] {
  return specs.map((s) => ({ name: s.name, cells: s.rows.flatMap((row, r) => row.flatMap((v, c): SheetCell[] => (v === null || v === '' ? [] : [{ r, c, v }]))) }));
}
