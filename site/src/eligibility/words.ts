/** The eligibility's words (ELIG1): plain, for a borrower on a phone. Figures come only from the engine. */
import { loanRule, type Eligibility, type Missing } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';

export const W = {
  kind: 'Loan eligibility',
  title: 'How much loan can your income carry?',
  lead: 'Every kind of income counted the way a lender counts it, the largest loan it carries and its EMI, as PDF, Excel or Word.',
};

export const MISSING: Record<Missing, string> = {
  income: 'An income',
  loan: 'Which loan',
  age: 'Your age',
  rate: 'The rate of interest',
  running: 'Running EMIs (0 if none)',
};

export const PER = { month: 'a month', year: 'a year' } as const;

export const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;

export function tenureWhy(e: Eligibility): string {
  const t = e.tenure!;
  if (t.sets === 'asked') return 'as asked';
  if (t.sets === 'age') return `the longest that ends by age ${t.ageAtEnd} (${t.ageWhy!.charAt(0).toLowerCase()}${t.ageWhy!.slice(1)})${t.capped ? `, under the ${t.asked} years asked` : ''}`;
  return `the longest a ${t.byLoan}-year loan runs${t.capped ? `, under the ${t.asked} years asked` : ''}${t.byAge === undefined ? '; your age may shorten it' : ''}`;
}

export const loanName = (k?: Parameters<typeof loanRule>[0]) => (k ? loanRule(k).label.toLowerCase() : 'loan');

/** No room: the running EMIs take all the income a lender lets go to EMIs (or leave less than a ₹1,000 loan's EMI). */
export const noRoomLine = (e: Eligibility) =>
  `Your running EMIs of ${rs(e.running ?? 0)} leave no room in the ${pct(e.foirPct!)} of income a lender lets go to EMIs (${rs(e.cap!)} a month): no new loan fits until one of them ends or the income rises.`;

/** No tenure: the borrower is already at the age the loan must end by. */
export const noTenureLine = (e: Eligibility, loan: string) =>
  `A ${loan} on this income must end by age ${e.tenure!.ageAtEnd} (${e.tenure!.ageWhy!.charAt(0).toLowerCase()}${e.tenure!.ageWhy!.slice(1)}), so at your age no tenure is left.`;
