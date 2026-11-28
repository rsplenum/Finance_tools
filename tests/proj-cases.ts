/** PROJ1's fictional cases P and Q, worked by hand in tests/projections.test.ts; read by its tests and the document's. */
import type { HeadId } from '../engine/cma';
import type { ProjInput } from '../engine/projections';

export const P_LAST: Record<HeadId, number> = {
  sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000,
  depreciation: 600000, wcInterest: 350000, tlInterest: 240000, tax: 365000, drawings: 766500,
  capital: 1500000, reserves: 1000000, promoterLoans: 500000, termLoans: 2400000, tlDue12: 400000, bankWc: 3500000,
  creditors: 2200000, otherCl: 400000, netBlock: 3400000, nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 200000, otherCa: 800000,
};
export const CASE_P: ProjInput = { startYear: 2026, audited: true, past: { last: P_LAST }, estSales: 21600000, growthPct: 10, borrower: 'proprietor' };
export const Q_BEFORE: Record<HeadId, number> = {
  sales: 18500000, otherIncome: 45000, materials: 12025000, otherDirect: 1850000, employees: 1300000, sga: 950000,
  depreciation: 700000, wcInterest: 540000, tlInterest: 280000, tax: 225000, drawings: 472500,
  capital: 500000, reserves: 23250, promoterLoans: 200000, termLoans: 2800000, tlDue12: 400000, bankWc: 5400000,
  creditors: 2000000, otherCl: 380000, netBlock: 4000000, nonCurrent: 100000, stock: 3100000, debtors: 3300000, cash: 53250, otherCa: 750000,
};
export const Q_LAST: Record<HeadId, number> = {
  ...P_LAST, wcInterest: 580000, tax: 307500, drawings: 645750,
  capital: 500000, reserves: 300000, promoterLoans: 200000, bankWc: 5800000, cash: 500000,
};
export const CASE_Q: ProjInput = { startYear: 2026, audited: false, past: { before: Q_BEFORE, last: Q_LAST }, growthPct: 10, borrower: 'firm' };
