/**
 * PR-05, PR-19: a line or two in plain words under a question, on in Simple and off in Expert until switched on. One place,
 * by step and by box, so a question is explained once and in the same words wherever it is asked.
 */
import { hintsOn } from '../desk/inputs';
import type { ReportState } from './model';
import type { StepId } from './steps';

/** Under the step's question, in place of its short line. */
const STEP_SAYS: Partial<Record<StepId, string>> = {
  project: 'A new business is judged on its projections. A running one is judged on today’s sales as well.',
  kind: 'Making goods, trading and services have different costs. You are asked only about the costs your business has.',
  who: 'A proprietor is taxed at the slab rates of a person. A firm, an LLP or a company pays one fixed rate.',
  scheme: 'Some schemes pay part of the cost as a subsidy. Others only guarantee the loan. Choose None if you are not applying under one.',
  cost: 'What you pay before the first sale, taken from your quotations. Leave a head blank if you have none. Working capital is part of the cost.',
  loan: 'A term loan pays for the building, the machinery and other things that last for years. The balance of the cost is your contribution.',
  security: 'What the bank can recover its money from if the loan is not repaid, besides the assets the loan buys.',
  sales: 'What you could sell in a month with everything running, and the price. The report assumes lower sales in the first years.',
  costs: 'Some costs rise and fall with sales. Others stay the same every month.',
};
/** Under the box, where nothing else is said there. */
const BOX_SAYS: Record<string, string> = {
  'fld-cost-building': 'The shed, shop or unit, and civil work on it.',
  'fld-cost-machinery': 'The price quoted, with GST, transport and installation.',
  'fld-cost-furniture': 'Counters, racks, wiring and office furniture.',
  'fld-wcLimit': 'The most you can draw at any time to buy stock and wait for customers to pay.',
  'fld-tl-amount': 'The loan for the project, without the working-capital limit.',
  'fld-sales': 'All the sales expected in twelve months, once the business is running.',
  'fld-salesGrowth': 'How much sales rise each year after that.',
  'fld-variablePct': 'Raw materials, packing, power for the machines and commission. If ₹100 of sales uses up ₹60 of these, type 60.',
  'fld-fixedMonth': 'Salaries, rent, insurance and other overheads you pay even in a month of low sales.',
};
export const explainOn = (s: ReportState, pro: boolean) => hintsOn(pro, s.explain);
export const stepSays = (id: StepId, s: ReportState, on: boolean): string | undefined => (on && !(id === 'sales' && s.salesBy !== 'drivers') ? STEP_SAYS[id] : undefined);
export const boxSays = (id: string, on: boolean): string | undefined => (on ? BOX_SAYS[id] : undefined);
