/**
 * The DSCR guides' own cases (SEO2a), fictional, typed as a borrower would on the DSCR's walk: no real firm, no bank's
 * name, no PAN or GSTIN. Pooja Bakers misses the benchmarks (the benchmark guide); Lakshmi Cold Storage has a year of
 * interest only, so its ISCR counts a year its DSCR does not (the ISCR guide); Ravi Auto Spares types its three years
 * whole, as a spreadsheet holds them (the Excel guide). Each is worked a second time by hand in tests/guide.test.ts.
 */
import { running, type Running } from '../dscr/examples';
import type { TypedYear } from '../../../engine/guide';

/** Pooja Bakers: a partnership firm's bakery with a cash credit, asking ₹35 lakh for an oven line over 6 years. */
export const POOJA: Running = {
  who: 'firm', fy: '2025-26',
  books: { pbt: '8,00,000', tax: '2,49,600', depreciation: '1,50,000', interestTL: '0', interestOther: '1,00,000', principalTL: '0' },
  growth: '6', loans: [], amount: '35 L', rate: '10.5', years: '6', names: { borrower: 'Pooja Bakers' },
};
/** Lakshmi Cold Storage Private Limited: a company adding a chamber, ₹80 lakh over 8 years, the first 12 months interest only. */
export const LAKSHMI: Running = {
  who: 'company', fy: '2025-26',
  books: { pbt: '30,00,000', tax: '7,55,040', depreciation: '8,00,000', interestTL: '0', interestOther: '3,00,000', principalTL: '0' },
  growth: '7', loans: [], amount: '80 L', rate: '10', years: '8', holiday: '12', names: { borrower: 'Lakshmi Cold Storage Private Limited' },
};
/** Ravi Auto Spares: the last three years of a running term loan, the third a part year, typed whole from its projections. */
export const RAVI: TypedYear[] = [
  { fy: '2027-28', pat: 920000, depreciation: 120000, interest: 145000, principal: 260000 },
  { fy: '2028-29', pat: 1010000, depreciation: 110000, interest: 118000, principal: 287000 },
  { fy: '2029-30', pat: 1105000, depreciation: 100000, interest: 40000, principal: 190000 },
];

/** The month every guide's loan is drawn and first repaid, so the pages hold still between builds. */
export const GUIDE_MONTH = '2026-11';
export const poojaCase = () => running(POOJA, GUIDE_MONTH);
export const lakshmiCase = () => running(LAKSHMI, GUIDE_MONTH);
