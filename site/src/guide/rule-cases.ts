/**
 * The cases the Gate 2 calculators open on (Rahul, 28-12-2026): fictional figures, each worked by hand in
 * tests/gate2-engine.test.ts. Read when the site is built; each island takes its case as a prop.
 */
import { MORE_CASES } from './more-guides';

/** ISCR against DSCR: heavy principal, so the interest is covered three times and the instalments barely once. */
export const ISCR_CASE = { pbdit: 4800000, depreciation: 800000, interest: 1500000, principal: 2220000 };
export const ISCR_PRINCIPALS = [500000, 1100000, 1700000, 2220000, 2800000];
/** Gross to net: a partnership firm's year; the existing EMIs are a month's. */
export const NET_CASE = { pbdit: 4200000, other: 300000, service: 2500000, tax: 624000, drawings: 600000, runningMonth: 25000 };
/** Loan against property: Bhatia Hardware's shop and income, asking for ₹70 lakh; 60% each for LTV and FOIR, stated on the page. */
const P = MORE_CASES.property;
export const LAP_CASE = { value: P.value, loan: 7000000, ratePct: P.ratePct, years: P.years, income: (P.profit + P.depreciation - P.tax) / 12, running: P.running, ltvPct: 100 - P.marginPct, foirPct: 60 };
export const LAP_YEARS = [5, 7, 10, 12, 15];
export const LAP_RATES = [9, 10, 11, 12];

/** The prepayment page's other years, by the instalment the same sum is paid with (AIO3). */
export const EARLY_AT = [12, 36, 84, 144];
/** Average against lowest: one term loan and four five-year patterns of cash, all years after tax; `holiday` months of interest only (AIO3). */
export const YEARS_LOAN = { amount: 6000000, ratePct: 11, years: 5, start: '2026-11' };
export const YEARS_CASES = [
  { key: 'steady', name: 'Steady unit', holiday: 0, cash: [2500000, 2550000, 2600000, 2650000, 2700000] },
  { key: 'slow', name: 'Slow first year', holiday: 0, cash: [1700000, 2300000, 2650000, 2800000, 2900000] },
  { key: 'moratorium', name: 'Moratorium, then full EMIs', holiday: 12, cash: [2000000, 2100000, 2700000, 3000000, 3300000] },
  { key: 'late', name: 'Costs rise late', holiday: 0, cash: [3100000, 2800000, 2500000, 2200000, 1850000] },
];
/** A snack unit by the kilo, a term loan on 80% of its project cost: building ₹8 lakh, machinery ₹28 lakh, working-capital margin ₹9 lakh (AIO3). */
export const BREAK_CASE = { price: 180, variable: 126, sold: 3000, capacity: 5000, fixedMonth: 115000, building: 800000, machinery: 2800000, margin: 900000, loanPct: 80, ratePct: 11.5, years: 5, start: '2026-11' };
