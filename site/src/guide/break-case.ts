/** The break-even page's worked case (AIO3), read by its guide (report-guides.ts) and its tables (loan-pages.ts). */
import { threeBreakEvens, type ThreeIn } from '../../../engine/break-even';
import { isSchedule, repaymentSchedule } from '../../../engine/schedule';
import { emi } from '../../../engine/util';
import REPORT from '../../../engine/data/report.json';
import { BREAK_CASE as B } from './rule-cases';

const must = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`break-even case: ${what} did not work out`); return x; };
const dep = (id: string) => must(REPORT.heads.find((h) => h.id === id), `the ${id} depreciation`).depreciationPct;
export const DEP = { building: dep('building'), machinery: dep('machinery') };
/** The snack unit: the loan's EMI over a year, and depreciation on its building and machinery at the report's rates. */
export function snack() {
  const cost = B.building + B.machinery + B.margin, loan = (cost * B.loanPct) / 100, e = emi(loan, B.ratePct, B.years * 12);
  const depreciation = (B.building * DEP.building + B.machinery * DEP.machinery) / 100;
  const x: ThreeIn = { price: B.price, variable: B.variable, sold: B.sold, capacity: B.capacity, fixedMonth: B.fixedMonth, depreciation, instalments: e * 12 };
  const s = repaymentSchedule({ amount: loan, ratePct: B.ratePct, tenureMonths: B.years * 12, holidayMonths: 0, every: 1, kind: 'emi', start: B.start });
  if (!isSchedule(s)) throw new Error('loan page: the snack unit’s loan did not work out');
  return { cost, loan, emi: e, x, t: must(threeBreakEvens(x), 'a break-even'), interest: s.rows.slice(0, 12).reduce((t, r) => t + r.interest, 0) };
}
