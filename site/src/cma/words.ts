// The CMA page's words, in one place, ready for a second language (WORDS1, D-UX-344). Sentences built around a
// figure stay with the model that builds them.
export const W = {
  kind: 'Forms for a working-capital limit',
  title: 'CMA data',
  // The verdict's question, above its word in the DSCR's headline type (UX-19.4).
  asked: 'Benchmark check',
  lead: 'The CMA forms from five years’ accounts.',
  existing: 'Limit you have today, from all banks',
  existingHint: '0 if none.',
  typing: 'In rupees, or like 12 L or 1.2 Cr. Leave a year empty if the business is younger.',
  bars: 'Each ratio in its worse year, estimate or projection. The line is the benchmark, the level lenders commonly look for.',
  // More options (PROJ1b): the year now running, and the intangibles off the net worth.
  more: 'the year, who runs the business, intangible assets, promoters’ loans, collateral',
  taxByHint: 'We need this to work out the tax in the years ahead, as the law sets it. If not entered, they take the same share of profit as your latest audited year.',
  taxByRow: 'Who runs the business',
  lossesTitle: 'Losses your latest return carries forward',
  lossesHint: 'From the return, not the books: they lower the tax in the years ahead.',
  taxByNone: 'Not entered: the same share as your latest audited year',
  moreYear: 'The year',
  year: 'The year now running',
  yearToday: 'Today’s, from the date',
  yearOther: (audited: string) => `Audited to ${audited}`,
  moreBusiness: 'The business',
  intangibles: 'Intangible assets in the books (if any)',
  intangiblesHint: 'Goodwill, software, patents: intangible assets, taken off the net worth for TOL/TNW.',
  lender: 'Lender',
  preparedBy: 'Prepared by',
  name: 'Business’s name',
  // The DSCR year by year (TWIN3): the shared strip's own words are worked/YearByYear.tsx's.
  dscr: {
    title: 'Debt service coverage ratio (DSCR), year by year',
    sub: 'The first year given is left out: no balance sheet before it shows what fell due in it.',
    profit: 'Net profit', drawings: 'Less: drawings or dividend', depreciation: 'Add: depreciation', interestBack: 'Add: interest on term loans',
    available: 'Cash available (A)',
    principal: 'Principal: the instalments due within 12 months a year before',
    interest: 'Interest on term loans', service: 'Debt service (B)', ratio: 'DSCR (A ÷ B)',
  },
};
