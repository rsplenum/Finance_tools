/**
 * The labels every tool uses for the facts they all ask (Rahul, 31-12-2026, UX-127): one wording for a field wherever it is
 * asked, read back or named as missing, so "Interest rate p.a." and "Rate of interest" never name one figure. Interest is
 * `p.a.`, amounts are `per month` (skill plain-finance-copy). The repayment schedule reads them now; the other tools take
 * them on in their own rows (docs/DESK-ROLLOUT.md). Screen only: an issued paper keeps its own words (Voice 2).
 */
export const LABELS = {
  loanAmount: 'Loan amount',
  interestRate: 'Interest rate (% p.a.)',
  tenure: 'Loan tenure',
  moratorium: 'Moratorium',
  moratoriumInterest: 'Interest during the moratorium',
  repayment: 'Repayment method',
  frequency: 'Instalment frequency',
  disbursed: 'Month of disbursement',
  marginMoney: 'Margin money',
  borrowerName: 'Borrower name',
  businessName: 'Business name',
} as const;
