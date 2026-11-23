// The estimate page's words, in one place, ready for a second language (WORDS1, D-UX-344). Sentences built around a
// figure stay with the model that builds them.
export const W = {
  kind: 'A cost estimate',
  title: 'Construction estimate',
  lead: 'What a new house, a renovation or interiors will cost. Six questions.',
  wait: 'Answer the six to see the estimate.',
  mark: 'A planning estimate.',
  exact: 'Exact:',
  example: 'See this example worked out',
  exampleTitle: (what: string) => `A ${what}, renovated: the cost at each level`,
  exampleLine: (level: string, total: string, perSqft: string, per: string) => `${level}: ${total}, ₹${perSqft} a sq ft of ${per}. ₹ lakh under each level.`,
  levels: 'Each level as a package, in ₹ lakh. Tap one to switch.',
  assumes: 'What the estimate assumes',
  owner: 'Owner’s name',
  property: 'Property’s address',
  lender: 'Lender',
  preparedBy: 'Prepared by',
  // A law line (D-UX-18, the Architects Act 1972): who may put a name to it stays said.
  preparedByHint: 'An engineer or architect who adopts it, with registration number, if any. Leave empty for a planning estimate.',
  bill: 'A bill of quantities with the rates left blank, for contractors to quote.',
};
