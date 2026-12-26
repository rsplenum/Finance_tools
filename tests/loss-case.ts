import { EMPTY, type ReportState } from '../site/src/report/model';

/** Rahul’s fictional case that loses money before the loan (OPER1), as the page keeps it, typed as a borrower would. */
export const PAGE: ReportState = {
  ...EMPTY, mode: 'simple', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, building: '10 L', machinery: '32.5 L', furniture: '2 L' },
  salesBy: 'typed', sales: '150 L', sellFrom: '2026-04', variablePct: '60', fixedMonth: '5 L', drawings: '2 L', salesGrowth: '6',
  loan: { ...EMPTY.loan, amount: '25 L', ratePct: '10', disbursed: 'Apr 2026', moratoriumMonths: '11' }, tenure: '108', wcBy: 'typed', wcLimit: '5 L', security: 'neither',
  days: { stock: '30', debtors: '30', creditors: '30' },
  doc: { name: 'Sahyadri Snacks', activity: 'Roasted snacks', address: 'Example village, Satara', lender: '', preparedBy: '' },
} as ReportState;
