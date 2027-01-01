/**
 * The DSCR guides' own cases (SEO2a), fictional, typed as a borrower would on the DSCR's walk: no real firm, no bank's
 * name, no PAN or GSTIN. Pooja Bakers misses the benchmarks (the benchmark guide); Lakshmi Cold Storage has a year of
 * interest only, so its ISCR counts a year its DSCR does not (the ISCR guide); Ravi Auto Spares has a loan running to June
 * 2027 as its new one starts, so the year both are paid is its lowest (the Excel page, /dscr/excel/). Each is worked a
 * second time by hand: Ravi in tests/dscr-excel.test.ts, the others in tests/guide.test.ts.
 */
import { running, type Running } from '../dscr/examples';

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
/** Ravi Auto Spares: a partnership firm selling two-wheeler spare parts, opening a second shop on ₹30 lakh over 5 years
 * while a ₹9 lakh loan of July 2023 runs to June 2027. Its books' interest and principal for 2025-26 are that loan's
 * instalments 22 to 33, worked month by month (tests/dscr-excel.test.ts). */
export const RAVI: Running = {
  who: 'firm', fy: '2025-26',
  books: { pbt: '16,00,000', tax: '4,99,200', depreciation: '1,40,000', interestTL: '44,667', interestOther: '0', principalTL: '2,29,249' },
  growth: '6',
  loans: [{ amount: '9 L', rate: '10', taken: '2023-07', tenure: '48', holiday: '0', repayment: 'emi' }],
  amount: '30 L', rate: '10.5', years: '5', names: { borrower: 'Ravi Auto Spares' },
};

/** The month every guide's loan is drawn and first repaid, so the pages hold still between builds. */
export const GUIDE_MONTH = '2026-11';
/** The month the project report's own pages set their cases in, their sales from the next April: the loan is drawn then
 * (`asOf`, report/model.ts), whichever month the page is built or read in. Their tests are worked by hand from it. */
export const REPORT_MONTH = '2026-12';
/** The day the sample report and the Excel sample are worked and dated, in that month: a paper issued as a sample stays as
 * issued, and the home film's Kiran Packaging figures are this one's. */
export const SAMPLE_DAY = new Date('2026-12-31T00:00:00Z');
export const poojaCase = () => running(POOJA, GUIDE_MONTH);
export const lakshmiCase = () => running(LAKSHMI, GUIDE_MONTH);
