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
