/** The eligibility's words (ELIG1): plain, for a borrower on a phone. Figures come only from the engine. */
import { loanRule, type Eligibility, type Missing } from '../../../engine/eligibility';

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
