import { SHARED } from '../words';
import { TURNOVER } from '../../../engine/cma';
import { lakhCrore } from '../../../engine/util';

/** The turnover method's ceiling, from the CMA's dated rules (engine/data/cma.json), never typed here. */
const LINE = lakhCrore(TURNOVER.maxLimit);

/** The projections page's words (PROJ1), in the borrower's world; a CA's terms stay on the papers. */
export const P = {
  title: 'Projections for your cash-credit renewal',
  lead: 'Last year’s books and one growth rate: this year’s estimate and three years ahead, every ratio against its benchmark, and the limit.',
  books: 'Your books',
  /** FLOW3 (D-UX-433; the step demo's projections): each step asks one thing as a person would, its line of why under it,
   * its short name on the rail. The eight book steps are the CMA's own (`cma/heads.ts` BOOK_STEPS), their words the CMA's. */
  walk: {
    heads: { books: 'Audit status', who: 'Constitution of the business', way: 'Source of figures',
      growth: 'Projection assumptions', 'proj-loans': 'Loan rates and instalments', 'proj-business': 'Other details of the business' } as Record<string, string>,
    shorts: { books: 'Books', who: 'Borrower', way: 'Your figures', growth: 'Years ahead', 'proj-loans': 'The loans', 'proj-business': 'The business' } as Record<string, string>,
    why: { books: 'Not audited yet adds the year before, as a second column.', way: 'Type them a part at a time, or read them from the statement.',
      growth: 'This year and three ahead grow from last year’s sales.', 'proj-loans': 'Blank, each is read from your books.', 'proj-business': 'Each one is optional.' } as Record<string, string>,
    bookWhy: (audited: boolean, part: 'pl' | 'bs', read: boolean) => (read ? 'Read from your statement: check each figure against it.'
      : `From ${audited ? 'the audited' : 'last year’s'} ${part === 'pl' ? 'profit and loss account. In rupees, or like 80 L.' : 'balance sheet. 0 if none.'}`),
    ways: [
      { value: 'type' as const, label: 'Type them', hint: 'A step for each part of the books.' },
      { value: 'read' as const, label: 'Read them from your statement', hint: 'Your CA’s PDF, or the statements in Excel. You check each figure after.' },
      { value: 'cma' as const, label: 'Use the books from your CMA', hint: 'The years you entered there, with nothing to enter again.' },
    ],
    see: 'See your projections',
  },
  // The case so far on the rail (RAIL1): each answer's short name, read back beside what was typed.
  rail: 'Parts of the projections', untitled: 'Your case', sheet: 'Your projections so far', end: 'Your projections',
  growthThis: 'Growth this year, from your estimate', differsShort: (t: string) => `The two sides of the balance sheet differ by ${t}`,
  booksShort: 'Books', borrowerShort: 'Borrower', salesShort: 'Sales', typedN: (n: number) => `${n} figure${n === 1 ? '' : 's'} given`,
  estShort: 'Sales this year', tlEmiShort: 'Term-loan instalment', intangiblesShort: (fy: string) => `Intangibles, ${fy}`, existingShort: 'Existing limit',
  quasiShort: 'Promoters’ loans as own funds', collateralShort: 'Collateral', freshShort: 'Fresh or enhanced limit', yes: 'Yes',
  // The verdict's question, above its word in the DSCR's headline type (UX-19.4).
  asked: 'Benchmark check',
  auditedQ: 'Audit status of last year’s books',
  audited: [
    { value: 'yes' as const, label: 'Audited', hint: 'Type last year’s audited books.' },
    { value: 'no' as const, label: 'Not audited yet', hint: 'Enter the books of the last two years.' },
  ],
  fromCma: 'Use the books from your CMA',
  fromCmaDone: 'The books from your CMA are in. Check them.',
  readTitle: 'Or read them from your statement',
  typeThem: 'Back to the figures entered',
  pl: 'Profit and loss',
  bs: 'Balance sheet',
  liabilities: 'Total liabilities and capital',
  assets: 'Total assets',
  grossProfit: 'Gross profit',
  /** The engine's subtotal (engine/cma.ts `subtotalsOf`): after tax, as the CMA's own grid calls it. */
  netProfit: 'Net profit, after tax',
  sidesWait: (n: number) => `${n} figure${n === 1 ? '' : 's'} to go before the two sides can be compared.`,
  balances: (t: string) => `The two sides balance at ${t}.`,
  differs: (t: string, more: boolean) => `The two sides differ by ${t}: the assets are ${more ? 'more' : 'less'} than the liabilities and capital. Check the figures before going on.`,
  growth: 'Growth',
  estSales: (fy: string) => `Sales expected this year, ${fy} (if known)`,
  estHint: 'Your own figure is used if you give one. Left blank, this year grows at your rate.',
  growthQ: 'Growth each year',
  growthHint: 'One rate for sales and every line that moves with them, each year ahead.',
  borrower: SHARED.borrower,
  borrowerHint: SHARED.borrowerHint,
  moreYear: 'The year',
  year: 'Current financial year',
  yearToday: 'Today’s, from the date',
  yearOther: (books: string) => `Books to ${books}`,
  moreLoans: 'The loans',
  tlRate: 'Term loan rate',
  rateHint: 'Blank: the rate your books show.',
  tlEmi: 'Monthly instalment on all the term loans',
  tlEmiHint: 'With it, the loans follow their own schedule month by month, with interest on the outstanding balance.',
  wcRate: 'Cash-credit rate',
  moreBusiness: 'The business',
  intangibles: (year: string) => `Intangible assets in the ${year} books (if any)`,
  intangiblesHint: 'Goodwill, patents and the like: deducted to give tangible net worth.',
  existing: 'Existing limit, all banks',
  quasi: 'Count unsecured loans from promoters as the owners’ funds',
  quasiHint: 'Only when they stay in the business till the bank’s loan is repaid.',
  collateral: 'Market value of collateral (0 if none)',
  fresh: 'A fresh or enhanced limit, not a renewal',
  freshHint: 'A fresh or enhanced limit is held to higher benchmarks.',
  result: 'The projections',
  limitLabel: (fy: string) => `The limit by the turnover method, ${fy}`,
  wait: 'The limit and every ratio show once the books and the growth rate are entered.',
  /** The benchmarks' header, said once above the rows (FLOW1); each row's own words for a screen reader. */
  checksHead: ['Ratio, against its benchmark', 'Worst year ahead'] as const,
  checksSay: { level: 'benchmark', fy: 'worst in' },
  notCounted: 'Not counted',
  above: (limit: string) => `The turnover method’s limit, ${limit}, is over ${LINE}, above which banks set the limit by the working-capital gap method.`,
  gapTitle: 'Funding gap, beyond the bank’s limit',
  gapLede: 'The business needs more money in these years than the bank’s limit allows, so its cash turns negative.',
  /** The check that makes it work (MEND1d; the DSCR's, the report's and the eligibility's carried). */
  mend: {
    title: 'Ways to meet the benchmark',
    /** How many missed, never their names: the answer above marks each once (UX-41.2). */
    count: (missed: number, read: number, funds: number) => {
      const years = funds === 1 ? 'one of the coming years' : `${funds} of the coming years`;
      return missed ? `The business misses ${missed} of ${read} benchmarks${funds ? `, and in ${years} it needs more than the bank will lend` : ''}.` : `The business meets every benchmark, but in ${years} it needs more than the bank will lend.`;
    },
    /** The cause as a ledger (UX-41.1): its head in words, each figure on its own row, the short under a rule. */
    head: (fy: string | undefined) => (fy ? `${fy}, the weakest year` : 'over the years ahead'),
    cash: 'Cash available for repayment', service: 'Loan repayments due', times: 'DSCR', level: 'Benchmark', short: 'More cash needed',
    average: 'Repayments in an average year', before: (fy: string) => `Cash available in ${fy}`,
    heavy: 'The repayments due that year are well above an average year’s, so the DSCR is lower that year.', falls: 'Less cash is available for repayment than in the year before, so the DSCR is lower that year.',
    bank: 'The bank’s limit then', funds: 'Funding gap',
    fundsWhy: 'The bank cannot lend more than its limit, so bring in the difference yourself, hold less stock or collect from customers sooner.',
    worst: (fy: string | undefined) => (fy ? 'That year' : 'Over the years ahead'), more: (noun: string) => `More ${noun} needed`,
    at: { least: 'at least', most: 'at most' },
    plans: (n: number, what: string) => (n === 1 ? `This one ${what}.` : `Each of these, alone, ${what}: the least change first.`),
    locks: { money: 'I cannot bring in more capital', trade: 'Debtors, stock and creditors stay as they are' },
    none: 'With those kept unchanged, no plan here works.',
    table: { plan: 'Plan', loan: 'Now', own: 'Becomes', over: 'Limit then', each: 'Lowest DSCR then', extra: '', caption: 'Plans that make it work' },
    /** On the case rail, each change in use, as it stands and what it was (marked "Changed at the check"). */
    rail: { capitalIn: 'Capital brought in', drawingsPct: 'Drawings, of profit', bankWc: 'Bank borrowing used', debtorDays: 'Debtor days', stockDays: 'Stock days', creditorDays: 'Creditor days' },
  },
  fixTitle: 'Make it work',
  fixLede: (what: string) => `Each change below, alone, ${what}. Pick one; nothing changes until you do.`,
  fixWhat: (benchmarks: boolean, funds: boolean) => [benchmarks && 'is enough to meet the benchmarks you miss now', funds && `${benchmarks ? '' : 'is enough '}to cover the money the bank will not lend`].filter(Boolean).join(' and '),
  use: 'Use this',
  cannot: (what: string) => `Not enough alone: ${what}.`,
  usedTitle: 'Changes in use',
  undo: 'Undo',
  ratiosTitle: 'Every ratio, year by year',
  ratiosLede: 'The balance sheet, profit and turnover ratios each year, past and projected.',
  pro: 'See every statement',
  proSub: 'The profit and loss, balance sheet, funds flow and the limit, year by year, in the order a bank expects them.',
  toCma: 'Make the CMA from these',
  toCmaLine: 'Your books and the years ahead, carried into the CMA’s forms to finish there.',
  download: 'Download the projections',
  name: 'Name of the business',
  lender: 'Bank (if known)',
  preparedBy: 'Prepared by (optional)',
  docWait: 'The files are ready once the projections show.',
  /** WS2: the example library, one that works and one that falls short (cases P and Q). */
  examples: {
    works: { group: 'Projections that work', name: 'a steel trader', line: 'A steel trader: ₹2 crore of sales last year, growing 10% per year' },
    short: { group: 'One that falls short', name: 'a fabrication firm', line: 'A fabrication firm with two years of unaudited books, growing 10% per year: its ratios fall short' },
  },
} as const;
