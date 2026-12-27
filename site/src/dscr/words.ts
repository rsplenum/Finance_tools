/**
 * The DSCR page's words (WORDS1, docs/PLAN.md row 3): what a borrower reads on the default path, one short line a
 * question. Figures and the sentences built around them stay in model.ts; the statement's own words in document.ts.
 */
import { misread } from '../words';
export const W = {
  finance: {
    title: 'Finance cost, in two parts', sum: 'Finance cost is working-capital interest plus term-loan interest',
    wcShort: 'Working capital', tlShort: 'Term loans', whole: 'Finance cost',
    why: 'Both are costs before tax; only the term loans’ interest and instalments are debt service. This loan’s interest comes from its terms.',
    wc: 'Working-capital interest (cash credit, overdraft)', tl: 'Existing term loans',
  },
  // TAX1 (D-POL-28): a loss carried in from before the first year, under More options; none is taken unless entered.
  /** DSCR8c (Q3, Q5): what the loan buys and how it is drawn, under the loan in More options. */
  draws: {
    title: 'Asset financed and disbursement',
    purpose: 'Asset financed',
    inUse: 'Something already in use', inUseHint: 'Or working capital: the moratorium interest is charged to profit in the years it falls in.',
    newAsset: 'An asset first used after the moratorium', newAssetHint: 'Its moratorium interest goes into the asset’s cost, claimed for tax only through depreciation.',
  },
  /** DRAW2 (D-POL-54): a proprietor's drawings, under More options, the report's words (`fld-drawings`). */
  drawings: {
    label: 'Drawings a month',
    hint: '0 if none. Drawings are paid from the business’s cash before the loan instalments.',
    need: 'Drawings a month: type it in rupees, for example 25,000, or 0 if none',
  },
  losses: {
    title: 'Losses from earlier years, still to set off',
    why: (first: string) => `From your last tax return, if it carries a loss into ${first}: it lowers the tax, so none is taken unless entered here.`,
    business: 'Business loss carried forward', fy: 'Year that loss arose', pick: 'Pick the year', depreciation: 'Depreciation not yet set off',
    // TAX1b: a line a year, as the return's own schedule of losses lists them; each lasts eight years from its own.
    businessMore: 'Business loss from another year', fyMore: 'Year it arose',
    add: 'Add a loss from another year', remove: (n: number) => `Remove loss ${n}`,
    // TAX1c: a business loss is set off only against the business's own profit, never rent or interest received.
    other: 'Of the profit, rent or interest a year', otherHint: 'A business loss is never set off against it. Left blank, all the profit is the business’s.',
    // The set-off itself, changed in place (engine/data/defaults.json `losses`).
    count: 'Set-off of a loss against later profit',
    yes: 'Yes, as the tax law allows', yesHint: 'Each return filed in time: a loss lowers the tax of later years.',
    no: 'No, tax each year on its own profit', noHint: 'Conservative: no loss is carried forward, as when a return is filed late.',
    /** The choice of No, said on the paper among the figures as entered (FLOW1): never left unsaid. */
    paper: ['A year’s loss', 'Not set off, as chosen: each year taxed on its own profit'] as const,
  },
  // The year the figures start in, as a picture of the years (Rahul, 21-11-2026, point 4: never "No instalment falls in …").
  start: {
    legend: 'Your figures start in',
    // DSCR7, point 5: a business with audited years is never asked where its figures start (Rahul, 25-11-2026).
    runLegend: 'The years of your DSCR',
    run: (first: string, drawn: string, repay: string, holiday: number) =>
      `The DSCR runs from FY ${first}, from the books. The loan is drawn in FY ${drawn}; repayment starts in FY ${repay}`
      + `${holiday > 0 ? ` after a ${holiday}-month moratorium` : ''}.`,
    books: 'From your books', drawn: 'Loan disbursed', repay: 'Repayment starts', only: (amt?: string) => (amt ? `Interest only, ${amt}` : 'Interest only'), paid: 'Instalments start',
    cost: 'Interest from the project cost',
  },
  kind: 'A statement for your lender',
  title: 'DSCR statement',
  lead: 'Does your business earn enough to repay the loan? Seven questions, then a statement to sign.',
  borrower: 'Borrower',
  profit: 'This year’s profit before interest, depreciation and tax',
  growth: 'Growth in sales a year (%)',
  growthHint: 'Like 10.',
  emis: 'Existing EMIs, a month',
  emisHint: 'Each loan’s monthly instalment. Leave empty if none.',
  depreciation: 'Depreciation a year, if any',
  empty: 'Leave empty if none.',
  amount: 'Loan amount',
  rate: 'Interest rate (% a year)',
  rateHint: 'Like 12.',
  years: 'Loan tenure (years)',
  yearsHint: 'Like 5.',
  drawn: (month: string) => `Taken as disbursed in ${month} and repaid by monthly EMI, with no moratorium.`,
  more: 'Year-by-year figures, a moratorium or a loan already disbursed',
  useMore: 'Use More options',
  moreHolds: 'the method, the loan in full, year-by-year figures',
  average: 'Average DSCR',
  lowest: 'Lowest year',
  instalment: 'Each instalment',
  interest: 'Total interest',
  yearByYear: 'Year by year',
  pastYears: 'Past years, from the books',
  // DSCR7, point 3: one year by year, each year marked where its figures come from (D-POL-23 for the pro forma).
  yearKind: { actual: 'actual', proForma: 'pro forma', projected: 'projected' },
  /** Said once above each kind of year (FLOW1), never in every row. */
  yearGroup: { past: 'Pro forma: the books with the new loan (actual DSCR in brackets)', ahead: 'Projected',
    /** On paper the actual sits under its year, as any note does (layout.ts), so the header says where. */
    pastPaper: 'Pro forma: the books with the new loan; under each year, its actual DSCR' },
  kindLead: 'Past years from your books: as they were, and with the new loan’s instalments added. Then the years ahead, projected.',
  actualCard: 'Actual, from your books',
  proForma: {
    head: 'Pro forma: this year with the new loan',
    available: 'Cash available (A), as in the books',
    service: 'Debt service in the books',
    added: 'Add: the new loan, its fullest twelve months',
    parts: (i: string, p: string) => `interest ${i}, principal ${p}`,
    with: 'Debt service with the new loan (B)',
    dscr: 'DSCR pro forma (A ÷ B)',
    actual: (a: string) => `Actual DSCR, from the books: ${a}`,
    line: (yearly: string, i: string, pr: string, avg: string, low: string, fy: string, act?: string) =>
      `Pro forma, with the new loan’s fullest twelve months (${yearly}: interest ${i}, principal ${pr}) added to each past year’s debt service: `
      + `average ${avg}${act ? ` (actual ${act})` : ''}, lowest ${low} in ${fy}. The cash available stays as booked, with no tax saved on the new interest, so the DSCR is conservative. `
      + 'Running loans count only as the books show them.',
  },
  otherChecks: 'The bank’s other checks',
  worse: 'Sensitivity',
  worseLine: 'Banks also try your figures with a lower sales price and higher costs. These checks never change your answer above.',
  worseKey: (t: string, part?: string) => `The benchmark, ${t}. The figure at each line’s end is its lowest year${part ? `; each average leaves out ${part}, a part year` : ''}. A line marked ✕ falls short.`,
  asExpected: 'Your figures, as they stand',
  /** The debt read whole (stack.ts). */
  stack: { one: 'Proposed term loan', alone: 'Proposed loan alone', terms: 'With existing term loans', all: 'With working-capital interest', shock: (pct: number) => `EBITDA ${pct}% lower`, shockHow: 'every projected year’s profit before interest, depreciation and tax lower by that share, tax worked again on it',
    table: { title: 'Existing and proposed term loans, year-wise', service: 'Debt service', proposed: 'Proposed term loan', existing: 'Existing term loans', due: 'Total debt service', balance: 'Outstanding at year end', owed: 'Total outstanding', alone: 'Proposed term loan alone', both: 'Existing and proposed term loans' } },
  /** DSCR at a glance, in the notepad and on page 2 of the paper (glance.ts). */
  glance: {
    title: 'DSCR at a glance', lowest: 'Minimum DSCR', average: 'Average DSCR', full: 'Average DSCR, full years', iscr: 'Minimum ISCR', most: 'Maximum eligible loan',
    counted: 'all years counted', allYears: (x: string) => `all years counted: ${x}`, iscrNote: (fy: string, avg: string) => `in ${fy}; average ${avg}`, sought: (x: string) => `${x} sought`,
    loan: 'Term loan sought', interest: 'Total interest', cash: 'Cash available, all years (A)', service: 'Debt service, all years (B)', summary: 'Loan and facility summary', totals: 'Cash and debt service',
    against: 'Proposed loan against all borrowings', proForma: 'Past years with the proposed term loan, pro forma', actual: (x: string) => `actual ${x}`, terms: 'Terms sought', reading: 'DSCR by years counted', stressed: 'DSCR, as projected and stressed', asEntered: 'All years counted', fullRow: 'Full operating years',
    partYears: (fys: string[]) => `Full operating years leave out ${fys.join(' and ')}, which carr${fys.length > 1 ? 'y' : 'ies'} less than a whole year’s instalments.`,
    chart: 'DSCR, cash available and debt service, year-wise', level: (x: string) => `Cash needed for ${x}`,
  },
  /** FLOW1: why a check falls below 1.00, from the engine's shares of sales (`stressRoom`). */
  worseRoom: (fy: string, margin: string, label: string, one: boolean, take: string, all: boolean) =>
    `Why so low: in ${fy} your profit before interest, depreciation and tax is ${margin} of sales, and ${one ? 'a ' : ''}${label} ${one ? 'takes' : 'take'} ${take} of sales, ${all ? 'more than all of it' : 'most of it'}.`,
  notCovered: 'the cash does not cover what is due',
  /** A line on the ladder whose lowest year meets its benchmark and whose average does not (O20's review of d7c1cd9). */
  missesAverage: 'misses: the average',
  addSales: 'Add this year’s sales to see them',
  closeSales: 'Close these questions',
  pastLead: 'Optional. Up to three years before your first projected year, from the audited or provisional accounts. They get a DSCR of their own; the answer above stays on the projected years.',
  pastCount: 'Number of past years',
  pastPick: 'The past year to fill',
  pastFrom: 'From the audited or provisional accounts',
  pastFilled: (done: number, of: number) => `${done} of ${of} lines filled`,
  pastNext: (fy: string) => `Next: ${fy} →`,
  pastLine: { interestTL: 'Of which, on term loans' } as Partial<Record<string, string>>,
  pastHint: {
    tax: 'Current and deferred; a credit with a minus sign.',
    financeCost: 'All interest and finance charges.',
    interestTL: 'The rest is working-capital interest.',
    principalTL: 'Instalments paid, principal only. 0 if none.',
    nonCash: 'Optional.',
  } as Partial<Record<string, string>>,
  // The year by year's own words (the sum, the wheel, the card) are the shared part's: worked/YearByYear.tsx, Y (TWIN3).
  nil: (xs: string[]) => `Nil in every year, so left out: ${xs.join(', ')}. The downloaded statement lists every line.`,
  nilLines: 'Lines nil in every year are left out on screen; the downloaded statement keeps them.',
  /**
   * The holiday's interest not paid as it falls, in the working (review of #327, point 2): added to the loan, or owed and
   * paid in one sum when the holiday ends ('lump'), or both when the loans differ. The engine's figure is the same book
   * cost either way; only where the money goes differs.
   */
  owed: {
    added: { add: 'Add: interest added to the loan, not paid, not yet deducted for tax', less: 'Less: added interest repaid in the year, deducted then', part: 'Interest added to the loan, not paid' },
    lump: { add: 'Add: moratorium interest owed, paid in one sum at its end, not yet deducted for tax', less: 'Less: moratorium interest paid in the year, deducted then', part: 'Moratorium interest owed, not yet paid' },
    both: { add: 'Add: moratorium interest added to the loan or owed, not paid, not yet deducted for tax', less: 'Less: that interest paid in the year, deducted then', part: 'Moratorium interest added to the loan or owed, not paid' },
  } as Record<'added' | 'lump' | 'both', { add: string; less: string; part: string }>,
  schedule: 'Repayment schedule',
  openMonths: 'Tap a year for its months.',
  life: {
    borrow: 'You borrow', interestAll: 'Total interest', count: (n: number) => `${n} instalments`,
    owed: 'Outstanding', each: 'Each month: principal and interest', paid: 'Paid', loanPart: 'principal', interestPart: 'interest', and: 'and',
    instalment: (k: number, n: number) => `instalment ${k} of ${n}`, holiday: 'moratorium', between: 'interest only this month', interestPaid: 'Interest paid', interestAdded: 'Interest added to the loan', interestOwed: 'Interest owed, paid in a lump sum at the moratorium’s end',
    label: 'The loan month by month', drag: 'Drag along the loan to read any month.', move: 'Move along the loan to read any month, or use the arrow keys.',
    marks: { first: 'First instalment', cross: 'Principal overtakes interest', half: 'Half repaid', last: 'Last instalment' } as Record<'first' | 'cross' | 'half' | 'last', string>,
    years: 'Year by year',
  },
  /** FLOW1, point 3: each word once, in the header the years line up under (Rahul: "balance, repaid, interest in every line"). */
  sched: { total: 'Over the loan', owed: 'Balance at the year’s end', repaid: 'Repaid in the year', interest: 'Interest in the year', year: 'Year', left: 'Balance at end', repaidShort: 'Repaid', interestShort: 'Interest' },
  tests: 'About the lender’s tests',
  download: 'Download the statement',
  borrowerName: 'Borrower’s name',
  borrowerLike: 'Like Asha Traders.',
  lender: 'Lender',
  preparedBy: 'Prepared by',
  docNames: 'Names on the statement', docMore: 'The business, address and purpose',
  /** DSCR8 B6 (D-12 points 33, 37): the paper's status when nothing is missing, and the line over the signature. */
  /** DSCR8 C3 (D-12 points 6 and 25): cash available is the profit's cash, not free cash; the cash check named from page 1
   * of the paper and under the answer. `open` while the check is not made, `page` the page's way to make it. */
  cashLine: {
    title: 'Cash after stock, debtors and machines',
    open: 'Cash available is counted before stock and debtors grow and machinery is replaced: no cash check is made of them.',
    /** Under the answer while no check is made: the same point in a phone's line, and the way to make it. */
    pageOpen: 'This cash comes before stock and debtors grow and machinery is replaced.',
    page: 'Run the cash check',
    see: 'See the cash check',
    paper: 'Chapter 2 sets it out year-wise.',
  },
  paper: {
    /** DSCR8 B3 (D-12 points 21, 24, 28, 36): the paper's lines on what was entered, said as what they are. */
    set: (first: string, fy: string, rate: string) => `${first} in ${fy}, then growing ${rate} a year, as projected`,
    grows: (first: string, fy: string, rate: string) => `${first} in ${fy}, then growing ${rate} a year: the sales growth given, with the margin as in ${fy}`,
    running: 'Term loans already running',
    noRunning: (wc: boolean) => `Nil. No vehicle, equipment, unsecured or related-party loan is repayable in instalments. ${wc ? 'Interest on working capital (cash credit, overdraft) is shown separately' : 'No working-capital limit (cash credit, overdraft) is furnished'}.`,
    audited: ['Audited years', 'None furnished; every year is projected.'] as const,
    sign: 'The particulars above are furnished by the borrower; the computation is based on them.',
  },
  /** DSCR8 B1, C1: how far from the benchmark, the same words on page 1 of the paper and on the page in both modes. */
  reach: {
    loanLabel: 'To repay',
    loan: (drawn: string, repay: string, added: string) => `${repay}: the ${drawn} drawn and ${added} of interest added during the moratorium`,
    title: 'How far from the benchmark, one figure moved at a time',
    headroom: (fy: string, short: boolean) => (short ? `Short in ${fy}` : `Headroom in ${fy}`),
    headroomNote: (bench: string, short: boolean) => `${short ? 'below' : 'above'} the cash ${bench} needs`,
    pbdit: (way: 'fall' | 'rise') => (way === 'fall' ? 'Profit can fall by' : 'PBDIT must rise by'),
    pbditNote: (pct: string | undefined, fy: string, way: 'fall' | 'rise') => `${pct ? `${pct}${way === 'fall' ? '' : ' more'}, ` : ''}in ${fy}`,
    rate: 'Interest rate can rise by',
    rateNote: (bench: string) => `before a year falls to ${bench}`,
    beyond: (points: string) => `more than ${points}`,
    // Short in the lowest year, the tax rate that meets the benchmark is below the one entered.
    tax: (short: boolean) => (short ? 'Tax rate must fall to' : 'Tax rate can rise to'),
    taxNote: (fy: string, bench: string) => `${fy} reaches ${bench} first`,
    // DSCR8e (D-12 point 18): less depreciation, more tax. Cut by one share in every year: the rupees when every year's
    // depreciation is the same, else the share and the year that binds first (review of #335); or none at all.
    dep: (nil: boolean) => (nil ? 'Depreciation can fall to' : 'Depreciation can fall by'),
    nil: 'nil',
    depNote: (d: { nil: string; fy: string } | { pct: string; fy: string; varies: boolean }, bench: string) =>
      ('nil' in d ? `${d.fy} still ${d.nil}` : d.varies ? `of each year’s; ${d.fy} reaches ${bench} first` : `${d.pct} of it, every year`),
    averages: 'The average, with and without the last part year',
    avg: { all: 'Every year counted', last: 'Without the last part year' } as Record<'all' | 'last', string>,
    avgNote: (id: 'all' | 'last', fy?: string) => ({
      all: 'tested against the benchmark', last: `leaves out ${fy}; tested too`,
    })[id],
  },
};

/**
 * The worked page's words (NEW1, docs/WORKED-PAGE.md §4): the reading in its three states, the facts as one sentence,
 * the one next step. Sixty words or fewer on the first phone screen (§2); figures come from the engine, in model.ts.
 */
export const N = {
  title: 'Debt service coverage ratio (DSCR)',
  provisional: 'Provisional',
  paperLink: 'The report',
  reading: {
    yours: 'Your business',
    carries: (who: string, asked: string) => `${who} can support the ${asked} applied for.`,
    // As inequalities (EQN1), unless the rounding blurs the sign (`signed` false): then in words, never `₹12 lakh > ₹12 lakh`.
    carriesMore: (who: string, most: string, asked: string, signed: boolean) => signed ? `${who} can support up to ${most} > ${asked} applied for.` : `${who} can support up to ${most}, more than the ${asked} applied for.`,
    short: (who: string, most: string, asked: string, signed: boolean) => signed ? `${who} can support ${most} < ${asked} applied for.` : `${who} can support ${most} of the ${asked} applied for.`,
    cannot: (who: string) => `As it stands, ${who.replace(/^The /, 'the ').replace(/^Your /, 'your ')} cannot support this loan.`,
    banker: (avg: string, low: string, fy: string, target?: [string, string]) =>
      `Banks call this the DSCR: ${avg} on average, ${low} in the lowest year${fy ? `, ${fy}, below the benchmark` : ''}.${target ? ` Lenders often ask for ${target[0]} and ${target[1]}.` : ''}`,
    wait: (needs: string) => `Still needed: ${needs}.`,
  },
  /** The answer drawn (point 2): who, then these words, then the one figure large, then the words under it. */
  hero: {
    upTo: 'can support up to', carries: 'can support the', asked: 'applied for', only: 'can support',
    more: (asked: string) => `More than the ${asked} you applied for.`, of: (asked: string) => `Of the ${asked} you applied for.`,
    askedMark: 'Applied for', room: 'Headroom', beyond: 'Beyond reach', change: 'Change',
  },
  /** The case as three cards (point 4): the business, what it already repays, the new loan, each figure a button. */
  card: {
    label: 'The case, each figure tappable', business: 'The business', running: 'Existing loans', loan: 'The new loan',
    profitLine: 'a year before interest, depreciation and tax', grows: 'Sales growth', wc: 'Working-capital interest', dep: 'Depreciation',
    none: 'None', rate: 'Interest', drawn: 'Disbursed', holiday: 'Moratorium', repaid: 'Repaid', last: 'Last', sizing: 'Sizing',
    paid: 'interest paid', added: 'interest added', lump: 'interest in a lump sum', tap: 'Tap a figure to change it.',
  },
  /** Answers kept from a last visit, on the start (point 1). */
  resume: {
    title: 'Where you left off', loan: (amount: string) => `a loan of ${amount}`, some: 'Your answers so far',
    carries: 'Supports', count: (n: number, of: number) => `${n} of ${of} questions answered`,
    go: 'Carry on', see: 'See the answer', fresh: 'Start fresh',
  },
  who: { proprietor: 'A proprietor', firm: 'A firm', company: 'A company', none: 'A business' },
  mark: {
    /** What is still to answer (rule 14, D-UX-358): the figures stand on the answers given so far. */
    part: (left: string) => `Still needed: ${left}.`,
  },
  name: {
    fy: 'the audited year', sizing: 'sizing on the audited years', profit: 'the profit', amount: 'the loan', years: 'the years', rate: 'the rate', borrower: 'the type of borrower', growth: 'the growth', emis: 'existing loans',
    depreciation: 'depreciation', interest: 'working-capital interest', repayment: 'the repayment terms',
    books: 'the audited accounts', ahead: 'the year ahead',
  },
  label: {
    fy: 'Latest audited year', sizing: 'Size on the last three audited years',
    profit: 'Profit before interest, depreciation and tax, latest audited year', amount: 'Loan amount', years: 'Loan tenure (years)', rate: 'Interest rate (% a year)',
    borrower: 'Borrower', growth: 'Growth in sales a year (%)', emis: 'Existing loans', depreciation: 'Depreciation a year',
    interest: 'Interest on working capital a year', repayment: 'Disbursement and repayment',
    books: 'Latest audited accounts', ahead: 'The year ahead',
  },
  hint: {
    fy: 'The year of your latest audited accounts. The years ahead count from it.',
    sizing: 'The maximum loan the last three audited years support, with this loan’s EMI included.',
    profit: 'From your latest audited accounts. Type 6 L or 6,00,000.',
    amount: 'The loan you are applying for. Type 12 L or 12,00,000.',
    years: 'How long to repay, in years: 5, or 7.5.',
    rate: 'The rate the bank quotes, like 12.',
    borrower: 'Sets the tax rate on the profit.',
    growth: 'How much you expect sales to grow each year. Profit grows with them.',
    emis: 'Each existing term loan, from its statement.',
    books: 'Six lines from your latest audited accounts.',
    ahead: 'This year’s estimate, or the growth you expect.',
    depreciation: 'As in your accounts. It lowers tax. Empty if none.',
    interest: 'On cash credit or overdraft, this year. Empty if none.',
    repayment: 'The month of disbursement, any moratorium and the repayment method.',
  },
  kindSpoken: { ink: 'yours', open: 'not yet given', assumed: 'assumed' },
  facts: {
    ownYears: 'its own yearly figures', before: ' a year before interest, depreciation and tax', noLoans: 'no other loans', onOther: ' on other loans',
    loans: (n: number) => (n === 1 ? 'one existing loan' : `${n} existing loans`),
    noDep: 'no depreciation', depreciation: ' depreciation', noWc: 'no working-capital interest', wc: ' working-capital interest',
    how: { emi: 'by EMI', monthly: 'equal principal monthly', quarterly: 'equal principal quarterly', stepped: 'by stepped EMI' },
    from: (how: string, holiday: number, month: string) => (holiday ? `${how} after a ${holiday}-month moratorium` : `${how} from ${month}`),
    sized: 'Sized on the last three audited years too', notSized: 'Not sized on the audited years',
  },
  sheet: {
    empty: 'Type a figure to go on.',
    /** A text the box cannot read (COPY4): the figure it names, in rupees, with an example. */
    notMoney: (what: string) => misread.amount(what),
    /** The facts that are numbers, each named with its unit (COPY4). */
    notNumber: { rate: misread.percent('the interest rate', '10.5'), years: misread.in('the tenure', 'years', '5'), growth: misread.percent('the growth', '10') } as Record<string, string>,
    /** The figure each fact names, in a sentence. */
    what: { profit: 'the profit', amount: 'the loan amount', interest: 'the interest', depreciation: 'the depreciation' } as Record<string, string>,
    parts: ['the net profit', 'the interest', 'the depreciation', 'the tax'],
    negative: 'Type a figure of 0 or more.', zeroLoan: 'Type the loan amount, more than 0.', tooLarge: 'That is more than this page accepts. Check the figure.',
    range: (lo: number, hi: number) => `Type a number from ${lo} to ${hi}.`,
  },
  next: {
    own: 'Use your own figures', continue: (what: string) => `Next: ${what}`, options: 'See ways to make it work', change: 'Change your figures', paper: 'Get the statement',
  },
  options: {
    // The plans' table head (POL3): a plan's figures under these, its cost in interest against the loan as typed.
    head: { plan: 'Plan', loan: 'The loan', own: 'Margin money', over: 'Tenure', each: 'Each instalment', extra: 'Change in interest', caption: 'Ways that work, with what each changes' },
    title: 'Ways that work', lead: 'Each one meets the benchmarks. Pick one; you can undo it.', use: 'Use this', useLeast: (term: string) => `Use ${term}`,
    under: (loan: string, most: string, step: string) => `${loan}: the maximum loan your figures support is ${most}, rounded down to a whole ${step}.`, none: 'No change to the loan alone makes it work. Change your answers, or open Expert mode.',
    used: (title: string) => `Used: ${title}.`, undo: 'Undo',
  },
  chart: { names: { cash: 'Cash', due: 'Due', mark: (t: string) => `Cash needed for ${t}`, unit: '₹ lakh, cash / due' },
    band: 'Cash available against loan payments due', title: 'Cash available against loan payments due, by year', cash: 'Cash available', service: 'Repayments due', unit: '₹ lakh', tight: 'lowest' },
  folds: { working: 'How it adds up', paper: 'The report' },
  /** The page opens here (Rahul, 12-11-2026): what DSCR is in a few words, then a choice of two ways in (NEW1c, Rahul,
   * 12-11-2026): Simple asks the questions and states what it filled in; Professional asks the same, then opens every field filled in. */
  intro: {
    lead: (target: string) => `Banks check it with the DSCR: the cash your business earns, divided by the loan repayments due each year. Most look for ${target} or more.`,
    simple: 'Simple', simpleLine: (n: number) => `${n} questions, one at a time, with where to find each answer.`,
    pro: 'Expert', proLine: () => 'Every figure year by year on one form, the method and the lender’s tests.',
  },
  /** The two ways, switched on top of the report. */
  mode: { label: 'Mode', simple: 'Simple', pro: 'Expert' },
  /** The one form (MODE4, ledger UX-24): its heads on the rail, the way along them, and a box's save line. */
  form: {
    /** MODE2c: the instalment follows the amount, the rate and the years; said under them, never asked. */
    follows: (instalment: string) => `${instalment}, calculated from these terms.`,
    rail: 'Steps of the DSCR', step: (i: number) => `Step ${i}`, done: 'done', left: (n: number) => `${n} left`,
    untitled: 'Your case', sheet: 'Your case so far', end: 'Your case', loanPart: 'The loan', interestPart: 'Total interest',
    back: 'Back', next: 'Next', see: 'See the answer', answer: 'The answer', answerShort: 'Answer', save: 'Save', saved: 'Saved', help: 'Where to find it', where: 'Where to find these', yearFirst: 'These come from the audited accounts of the year you name. Name it first.', toYear: 'Name the year', useTotal: 'Use this total',
    lender: (avg: string, min: string) => (avg.trim() && min.trim()
      ? `Filled for you: a DSCR of ${avg} or more on average, and no year below ${min}. Change it if your lender asks for another.`
      : 'Set the benchmark your lender looks for.'),
  },
  /** Your case (FLOW2, UX-33, D-UX-426): every fact the answer rests on, a ruled table a head, each row whose it is. */
  yourCase: {
    title: 'Your case', short: 'Your case',
    lead: 'Every figure the answer rests on. Tap any to change it here; an assumed one turns yours.',
    count: (all: number) => `${all} ${all === 1 ? 'fact' : 'facts'}`,
    whose: { yours: 'Yours', assumed: 'Assumed', needed: 'Needed' },
    whoseLong: { yours: 'yours', assumed: 'assumed', needed: 'still needed' },
    add: 'Add', change: 'Change', done: 'Done', print: 'Print your case', mine: 'Set by you', none: 'None',
    sheet: (what: string) => `Change: ${what}`,
    years: 'The audited years', yearHead: 'Line', loans: 'Existing loans', loanHead: (i: number) => `Loan ${i}`,
    loan: { amount: 'Original amount', rate: 'Rate', taken: 'Disbursed in', tenure: 'Tenure' },
    noLoans: 'None running.',
    set: (x: string, g: string) => `${x} in the first year, then growing ${g} a year`,
    estimate: (x: string) => `An estimate of ${x}`, growth: (x: string) => `Growing ${x} a year`,
    books: (n: number) => `${n} audited ${n === 1 ? 'year' : 'years'}`,
    next: 'See the answer', toCase: 'Your case',
    paper: { title: 'Borrower and loan particulars', lead: 'The facts this statement rests on, as given.', what: 'Fact', value: 'As taken', whose: 'Assumed, because', needed: 'Still needed' },
  },
  /** Room to move, beside the ways that work: its few words; every figure in them is the engine's. */
  pic: {
    room: 'Headroom',
    less: 'Or borrow less',
    repay: 'How soon it can be repaid',
    most: (limit?: string) => `The most your figures support${limit ? `, set by ${limit}` : ''}:`,
    fewest: (n: number, per: number, tenure?: number) => `The shortest repayment that works: ${n} ${per === 4 ? 'quarterly' : 'monthly'} instalment${n === 1 ? '' : 's'}${tenure !== undefined && (per === 4 || tenure !== n) ? `, ${tenure} months in total` : ''}.`,
    key: { fewest: 'Needed', spare: 'To spare in your tenure', yours: 'Your tenure', more: 'Needed beyond your tenure' },
    row: (i: number) => `Year ${i}`,
    useAmount: (x: string) => `Borrow ${x}`,
    useFewest: (tenure: number) => `Repay in ${tenure} months`,
    useTurns: (n: number) => `Repay in ${n} instalments`,
    line: {
      holiday: (m: number) => `Moratorium ${m} m`, needed: 'Shortest', months: (m: number) => `${m} months`, drag: 'Drag to try another number of instalments',
      at: (n: number, per: number, months: number) => `${n} ${per === 4 ? 'quarterly' : 'monthly'} · ${months} months in total`,
      lowest: (d: string) => `lowest year ${d}`,
    },
    /** One largest loan (the owner, 22-11-2026): the limits on one scale. */
    limits: {
      title: 'What sets the loan',
      by: { ahead: () => 'The years ahead', books: () => 'The last three audited years', security: (ltv: string) => `The security, at ${ltv || 'its LTV'}` } as Record<'ahead' | 'books' | 'security', (ltv: string) => string>,
      sets: 'Sets the loan', asked: (x: string) => `Loan applied for: ${x}`,
      years: (x: string) => `The audited years, with this loan’s EMI on ${x}`,
      below: (fys: string[], min: string) => `${fys.join(' and ')} ${fys.length > 1 ? 'fall' : 'falls'} below ${min}.`,
      all: (min: string) => `Each stays at ${min} or more.`,
    },
  },
  /** Simple mode states what it filled in, under the answer. */
  filled: {
    title: 'We filled in the rest',
    lead: (n: number) => `${n === 1 ? 'One thing we did not ask is' : `${n} things we did not ask are`} set to standard assumptions. Tap a line to see why, or to change it.`,
    change: 'Change them in Expert mode',
    /** Grouped as a borrower thinks of them (NEW1e, Rahul, 13-11-2026: "The assumptions list is so ugly"). */
    groups: { loan: 'Your loan', profit: 'Your profit', borrowing: 'Other borrowing', tax: 'Tax', test: 'The bank’s test' },
    of: {
      loanStart: 'loan', start: 'loan', margin: 'profit', asset: 'profit', depreciation: 'profit', nonCash: 'profit',
      otherLoans: 'borrowing', interest: 'borrowing', interestNone: 'borrowing', promoters: 'borrowing', tax: 'tax', proprietorTax: 'tax', companyTax: 'tax', method: 'test', target: 'test', loanPurpose: 'loan', oneDraw: 'loan',
      drawings: 'profit', drawingsFlat: 'profit',
    } as Record<string, 'loan' | 'profit' | 'borrowing' | 'tax' | 'test'>,
    /** Each line of the term sheet, what it is and as taken, in the page's plain words (engine/data/defaults.json keeps
     * the CA's, for the statement). The target and the tax rate keep the data file's own figures: a name only. */
    plain: {
      target: ['The benchmark tested'], tax: ['Tax rate'],
      loanStart: ['When the loan starts', 'Disbursed this month, repaid by monthly EMI, with no moratorium'],
      start: ['The first year counted', 'The year the loan is disbursed'],
      margin: ['Profit as sales grow', 'Grows with sales'],
      asset: ['Extra income from what the loan buys', 'None, beyond the growth'],
      depreciation: ['Depreciation', 'The same as this year, every year'],
      nonCash: ['Other non-cash costs and lease rent', 'None'],
      otherLoans: ['Loans you already repay', 'None'],
      interest: ['Working-capital interest', 'This year’s, growing with sales'],
      interestNone: ['Interest on a cash credit or overdraft', 'None: the profit you gave is before all interest'],
      promoters: ['Unsecured loans from promoters', 'Stay invested until this loan is repaid'],
      proprietorTax: ['Tax for a proprietor', 'The new tax regime’s slab rates, the business the only income'],
      companyTax: ['Tax for a company', 'The concessional regime of section 200'],
      loanPurpose: ['Asset financed', 'Something already in use'],
      oneDraw: ['Loan disbursement', 'In full, in the first month'],
      method: ['Method of calculation', 'The standard method for a term loan'],
      drawings: ['Drawings', 'None: all the profit is available for the loan'],
      drawingsFlat: ['Drawings', 'The same every year, as entered'],
    } as Record<string, [string, string?]>,
    change1: 'Change', tap: 'Tap a line to see why, or to change it.',
    /** Changed in place, under its line (Rahul, 21-11-2026): done, or put back as it was set. */
    done: 'Done', back: 'Use default', mine: 'Changed by you',
  },
  /** One question a screen. */
  ask: {
    /** Each question by a short name, for the line over the card ("Now: Profit, then 8 more questions") and the answers so far (UX1b). */
    named: {
      borrower: "Borrower", fy: "Audited year", sizing: "Years that size it", books: "The audited accounts", ahead: "The year ahead", profit: "Profit",
      growth: "Growth", interest: "Working-capital interest", depreciation: "Depreciation", emis: "Existing loans", amount: "Loan", rate: "Interest rate",
      years: "Repaid over", repayment: "Repayment terms",
    } as Record<string, string>,
    /** The answer panel beside the questions on a desktop (UX1b). */
    taking: "Your DSCR",
    q: {
      borrower: 'Borrower', fy: 'Latest audited year',
      profit: 'Profit before interest, depreciation and tax', growth: 'Sales growth each year',
      amount: 'Loan amount', rate: 'Interest rate', years: 'Tenure in years',
      emis: 'Existing term loans', depreciation: 'Depreciation a year',
      interest: 'Interest on working capital this year', repayment: 'Drawdown and repayment',
      sizing: 'Years used to size the loan',
      books: 'Audited profit and loss', ahead: 'Year-ahead estimate',
    },
    /** The fy question's last choice (REV7): no audited accounts yet, so the figures are this year's, from the plan. */
    fyNew: 'A new business: no audited accounts yet',
    profitNew: 'This year’s plan. Type 6 L or 6,00,000.',
    /** FLOW1: a new business has no accounts yet, so its figures come from its plan. */
    depreciationNew: 'As in your plan. It lowers the tax.',
    profitIn: (fy: string) => `In FY ${fy}, audited. Type 6 L or 6,00,000.`,
    fyChoice: (fy: string) => `FY ${fy}`, fyOpen: (fy: string, next: string) => `FY ${fy}: the audit of ${next} is still open`,
    hint: {
      borrower: 'Sets the tax rate.', fy: 'The year ahead and the years before count from it.', profit: 'From those audited accounts. Type 6 L or 6,00,000.', growth: 'Profit grows with sales. 0 if none.',
      amount: 'Type 12 L or 12,00,000.', rate: 'As the bank quotes it, like 12.', years: 'Like 5, or 7.5, counting any moratorium.',
      emis: 'One card for each loan, from its statement.', depreciation: 'As in your accounts. It lowers the tax.',
      interest: 'On cash credit or overdraft. Not on term loans.', repayment: 'From the bank’s letter.',
      sizing: 'Some lenders test the last three audited years too, often for a home loan to a company.',
      books: 'From the profit and loss account and the loan statements. 0 if none.',
      ahead: 'The years after grow from here.',
    },
    /** The interest question names the interest given in the profit's parts, of which it is a share. */
    interestOf: (all: string) => `Of the ${all} interest you gave: the cash credit or overdraft’s share. The rest is on term loans.`,
    interestMore: (all: string) => `More than the ${all} interest you gave with the profit. Check the figure.`,
    next: 'Next', done: 'Done', see: 'See your answer', fields: 'See every field', back: 'Back', none: 'None', step: (i: number, n: number) => `${i} of ${n}`,
    reads: (t: string) => `Reads as ${t}`,
    /** The profit in its four parts, as the accounts give them (Rahul, 21-11-2026). */
    parts: {
      open: 'Have it in parts? Net profit, interest, depreciation, tax', close: 'Type one figure instead',
      items: ['Net profit', 'Interest paid', 'Depreciation', 'Tax'], minus: 'After tax. A loss? Type it with a minus.',
      total: 'Before interest, depreciation and tax', needPat: 'Type the net profit. A loss with a minus, like -50,000.',
    },
  },
  /** Each loan already running, on its own card (Rahul, 21-11-2026, points 9 and 14; 22-11-2026, point 13: only the minimum). */
  loans: {
    card: (i: number) => `Loan ${i}`, month: 'Month', year: 'Year', add: 'Add a loan', addAnother: 'Add another loan', remove: 'Remove', none: 'No existing loans',
    amount: 'Original loan amount', rate: 'Interest rate (% a year)', taken: 'Disbursed in', tenure: 'Tenure', holiday: 'Moratorium', months: 'months',
    repayment: 'Repaid by', assumed: 'Repaid by EMI every month, as most are.', other: 'Repaid another way',
    ways: { emi: 'EMI', monthly: 'Equal principal, monthly', quarterly: 'Equal principal, quarterly' } as Record<'emi' | 'monthly' | 'quarterly', string>,
    holidayInterest: 'During the moratorium, its interest was', paid: 'Paid each month', added: 'Added to the loan',
    today: 'Today', tl: ['Disbursed', 'First', 'Last'] as const,
    /** The engine's read-back, to check against the statement. */
    balance: (x: string) => `Balance today ${x}`,
    emi: (x: string, quarterly: boolean) => `EMI ${x} a ${quarterly ? 'quarter' : 'month'}`,
    principal: (x: string, quarterly: boolean) => `${x} principal a ${quarterly ? 'quarter' : 'month'}, with interest on top`,
    left: (n: number, of: number) => `${n} of ${of} instalments left`,
    check: 'Calculated from these terms. If your statement differs, check the amount, rate and months.',
    need: {
      amount: 'Type the original loan amount.', amountZero: 'Type the original loan amount, more than 0.',
      rate: 'Type the rate, like 10.5.', taken: 'Pick the month it was disbursed.',
      tenure: 'Type the tenure in months, like 60.', tenureWhole: 'Type the tenure in whole months, from 1 to 360.',
      holiday: 'Type the moratorium in whole months, 0 if none.', holidayLong: 'The moratorium must be shorter than the tenure.',
      takenLater: 'Disbursed after this month? Enter it as the new loan instead.',
      repaidBy: 'Its last instalment has passed, so it is repaid: remove it.',
      quarters: 'After the moratorium, the tenure must be whole quarters.', holidayInterest: 'Pick what happened to the moratorium interest.',
    },
  },
  /** The new loan's start and repayment (point 11). */
  repay: {
    drawn: 'Disbursed in', how: 'Repaid by', holiday: 'Moratorium before the first instalment', months: 'months', less: 'One month less', more: 'One month more',
    years: 'Total tenure (years)', yearsRead: (whole: string) => `${whole} in total, including the moratorium`,
    ways: { emi: 'EMI', monthly: 'Equal principal, monthly', quarterly: 'Equal principal, quarterly', stepped: 'Stepped EMI' } as Record<string, string>,
    holidayInterest: 'During the moratorium, the interest is', paid: 'Paid each month', added: 'Added to the loan', tl: ['Disbursed', 'First EMI', 'Last EMI'] as const,
    need: {
      disbursed: 'Pick the month of disbursement.', repayment: 'Pick the repayment method.', holiday: 'Type the moratorium in whole months, 0 if none.',
      tooLong: (whole: string) => `The moratorium must be shorter than the total tenure, ${whole}.`,
      holidayInterest: 'Pick what happens to the moratorium interest.',
      quarters: 'After the moratorium, the months left must make whole quarters. Change the moratorium by a month or two.',
    },
  },
  /** Sizing on the last three audited years (Rahul, 22-11-2026, point 8). */
  size: {
    year: (fy: string, latest: boolean) => `FY ${fy}${latest ? ', latest audited' : ''}`,
    lines: { pbt: 'Profit before tax', tax: 'Tax', depreciation: 'Depreciation', interestTL: 'Interest on term loans', interestOther: 'Interest on working capital', principalTL: 'Term-loan principal repaid' },
    security: 'The security', value: 'Value of the property or asset offered', ltv: 'Loan as a % of its value (LTV)',
    ways: {
      ahead: 'On the years ahead', aheadLine: 'The usual test: the projection supports the loan.',
      books: 'Also on the last three audited years', booksLine: 'This loan’s EMI in each year, within the security. The lowest sets the loan.',
    },
    deck: 'The three audited years',
    lead: 'From each year’s audited accounts. Swipe for the next year. A loss or a tax credit? Type it with a minus.',
    leadOne: 'A loss or a tax credit? Type it with a minus.',
    /** The base year, worked by the engine from the lines above it (REV7): never asked again. */
    base: (fy: string) => `FY ${fy}, calculated from these`, pbdit: 'Before interest, depreciation and tax', wc: 'Working-capital interest',
    need: { on: 'Pick Yes or No.', line: 'Type the figure, 0 if none.', value: 'Type the value of the security.', ltv: 'Type the LTV, like 75.' },
    /** The result, in the report. */
    title: 'Maximum eligible loan on the audited years', books: 'What the books support', security$: 'What the security allows', asked: 'What you apply for',
    lowest: 'The lowest', keeps: (min: string, years: string) => `Keeps each of ${years} at a DSCR of ${min} or more, with this loan’s EMI in it.`,
    onLtv: (ltv: string) => `The security allows ${ltv} of its value.`,
    none: (fy: string, min: string) => `The books support no new loan: in ${fy} the cash does not cover the existing debt service at a DSCR of ${min}.`,
    source: 'The method, as lenders publish it: each lender sets its own minimum and number of years. Not yet checked against a named lender.',
  },
  /** The years ahead (REV7): this year's estimate, or the growth over the latest audited year. */
  ahead: {
    estimate: (fy: string) => `This year’s estimate, FY ${fy}`, estimateLine: 'Profit before interest, depreciation and tax.',
    growth: 'Growth a year', growthLine: 'Over the latest audited year.',
    box: (fy: string) => `Estimate for FY ${fy}, before interest, depreciation and tax`, rate: 'Growth a year (%)',
    implied: (pct: string, fy: string) => `${pct} over FY ${fy}. The years after grow at the same rate.`,
    base: (fy: string, x: string) => `FY ${fy}, audited: ${x}`,
    loss: 'The audited year made no profit to grow from: give the growth a year.',
    need: { by: 'Pick one.', estimate: 'Type the estimate, like 7 L.' },
  },
  /** The help under each question: where its answer is found, on the paper the borrower already has (Rahul, 21-11-2026). */
  help: {
    pl: { title: 'Profit and loss account, last year', sales: 'Sales', costs: 'Expenses', interest: 'Interest', depreciation: 'Depreciation', pbt: 'Profit before tax', tax: 'Tax', pat: 'Net profit' },
    letter: { title: 'The bank’s letter or quote', amount: 'Loan amount', rate: 'Rate of interest, a year', years: 'Repayment period', fee: 'Processing fee' },
    profit: 'Start at net profit and add back the three marked lines. Interest goes back because the DSCR sets the loan’s interest against this very profit; tax is calculated afresh for each year; depreciation is not cash.',
    rate: 'The yearly rate on the bank’s letter or quote. A floating rate? Today’s.',
    books: 'Copy the marked lines from the profit and loss account. Split the interest: term loans in one box, working capital (cash credit, overdraft) in the other. Principal repaid is in the cash flow statement.',
    depreciation: 'The same account’s line, for what the business owns now. Leave out the machine this loan buys.',
    borrower: {
      title: 'What your answer changes', tax: 'Tax:', emis: 'EMIs that count:',
      counts: { proprietor: 'every EMI, business and personal', firm: 'the firm’s own loans', company: 'the company’s own loans' },
      say: 'A proprietor and the business are one in law; a firm or a company is separate.',
    },
    growth: { title: 'Look back before you look ahead', years: ['Two years ago', 'Last year', 'This year'], say: 'Your own sales tell you: how much did they grow each year lately? A bank asks about growth above that. Unsure? 0 is the careful answer.' },
    amount: { title: 'Only the loan', yours: 'Margin money', loan: 'The loan', cost: 'Total cost', say: 'The part the bank lends, not the total cost. Banks expect margin money from you.' },
    years: { title: 'Disbursement to last EMI', first: 'Disbursed', last: 'Last EMI', say: 'The total tenure, from the month of disbursement to the last EMI, including any moratorium: 60 EMIs and no moratorium is 5 years.' },
    holiday: {
      title: 'The moratorium, within the tenure', drawn: 'Disbursed', holiday: 'Moratorium', first: 'First EMI', last: 'Last EMI',
      paid: 'Interest paid: each month of the moratorium you pay only the interest. The loan stays the same, and the EMIs repay it over the months left.',
      added: 'Interest added: you pay nothing during the moratorium. Its interest is added to the loan, so the EMIs after it are larger.',
      say: 'A moratorium is the months before the first EMI, when no principal is repaid. It is part of the tenure: 5 years with a 6-month moratorium is 54 EMIs.',
    },
    fy: {
      title: 'Which year to pick', say: 'The year your last audited accounts close. Its audit not done yet? Pick the year before: the figures you give are that year’s, and the years ahead count on from it.',
      closed: 'Audited', open: 'Audit open', ahead: 'Ahead',
    },
    sizing: {
      title: 'Three amounts, the lowest one', books: 'The books', security: 'The security', asked: 'Applied for',
      say: 'Lenders decide the loan amount from the last three audited years: in each year, the cash left after existing loan repayments must cover this loan’s EMI at a DSCR of 1.25 or more. The security also limits the loan: the lender lends only a share of its value (the LTV). The lowest of the three is the maximum eligible loan.',
    },
    interest: {
      title: 'One interest line, two kinds', fin: 'Finance costs', wc: 'On cash credit or overdraft', tl: 'On term loans',
      say: 'Your accounts may show one interest line. The working capital’s share stays a cost every year; the term loans’ interest comes from each loan’s own terms, in the next question.',
    },
    loans: {
      title: 'Read it off each loan’s sanction letter', paper: 'Sanction letter', amount: 'Loan amount', rate: 'Rate of interest',
      taken: 'Date of disbursement', tenure: 'Tenure (months)', holiday: 'Moratorium (months)',
    },
    repay: {
      title: 'The new loan, month by month', drawn: 'Disbursed', holiday: 'Moratorium', first: 'First EMI', last: 'Last EMI',
      say: 'The loan counts from the month of disbursement. EMI keeps each instalment the same; equal principal repays the same principal each time, with the interest on top.',
    },
    emis: {
      say: {
        any: 'One card for each term loan being repaid.',
        proprietor: 'One card for each loan you repay: business, home, car, personal. Every loan counts, since a proprietor and the business are one in law.',
        firm: 'One card for each of the firm’s own loans. Partners’ personal loans stay out.',
        company: 'One card for each of the company’s own loans. Directors’ personal loans stay out.',
      },
    },
  },
  /** The report: what can be undone and started over sits on top, where it is looked for. */
  report: {
    change: 'Change answers', undo: 'Undo',
    yours: 'Answer the questions',
    paper: 'Get the statement',
  },
  tiles: {
    average: 'DSCR, average', lowest: 'Lowest year', emi: 'EMI a month', interest: 'Total interest',
    against: (t: string) => `Benchmark ${t}`, inYear: (fy: string) => `in ${fy}`, years: (n: number) => `over ${n} years`,
    without: (avg: string, fy: string) => `${avg} without ${fy}, the last part year`,
  },
  years: { band: 'Year by year', title: 'DSCR by year', line: (t: string) => `Line: ${t}, the least a year should reach`, below: 'below', part: 'part year',
    partLine: 'A part year counts the whole year’s cash against only the instalments that fall in it, so its DSCR can run high.',
    belowLine: (n: number, of: number, t: string) => (n ? `${n} of ${of} years below ${t}` : undefined) },
  pro: {
    lead: 'Every field, filled in from your answers. Change any; the answer moves with it.',
    /** Before any answer nothing is filled in (FLOW2, ledger UX-9.4). */
    leadEmpty: 'Every field, a step at a time. The answer shows beside as you fill them.',
    why: 'Why', whyAll: 'What we filled in', change: 'Change',
    strip: (avg: string, low: string) => `DSCR ${avg} average, ${low} lowest`, see: 'See the answer', seeLeft: 'See what is left',
    /** The guided steps (NEW1e): their short names, and the words that move along them. */
    steps: { label: 'Steps', step: (i: number, n: number) => `Step ${i} of ${n}`, next: (name: string) => `Next: ${name}`, back: 'Back', done: 'done' },
    /** The last step (Rahul, 21-11-2026: "I just completed entering all the information, now what are they asking"):
     * said first that the DSCR is done; each check a closed card, what it tells the bank and whether it is added. */
    checks: {
      title: 'The bank’s other checks',
      done: 'Your DSCR is ready. You can stop here.',
      lead: 'Some banks look at four more things. Open one only if your bank asks for it: each adds a line beside your DSCR and none changes it.',
      added: 'Added', none: 'Not added', stays: 'Stays invested',
      sales: { title: 'Sales', what: (tests: string) => `Your DSCR again with ${tests}.` },
      promoters: { title: 'Promoters’ loans', what: 'Whether unsecured loans from promoters are repaid before this loan.',
        ask: 'Promoters’ loans repaid before this loan ends', no: 'No, they stay invested', yes: 'Yes, some', byYear: 'Type the amount repaid each year; leave a year empty for none.' },
      audited: { title: 'The last audited year', what: 'Your last audited accounts, set beside your first year.',
        /** MODE2c: on the audited walk only its sales are asked; the rest is read back from the books. */
        fromBooks: (fy: string) => `Its profit, depreciation, interest and tax come from your ${fy} accounts. Only its sales are new here.`,
        when: 'The year before your first year of figures. Its sales also start the cash check.' },
      cash: { title: 'The cash check', what: 'Whether the cash available after stock, debtors and machinery replacement still covers the EMIs.',
        /** FLOW1: a new business has no balance sheet, and nothing tied up before its first year. */
        fresh: 'A new business starts with no working capital: all of it builds up in its first year.' },
      /** FLOW1, point 2 (Rahul, 28-11-2026: "There is no button to undo"): every check a way back to its stated default. */
      clear: 'Clear this check', clearAll: 'Clear them all', change: 'Change these checks', cleared: 'Cleared: back to the default.',
    },
    stops: { how: 'Method', loan: 'Loan', years: 'Years', business: 'Business', figures: 'Figures', target: 'Benchmark', lender: 'Checks' },
    how: 'How it is calculated',
    /** The first step: the methods as fractions, and this case's DSCR under each (Rahul, 21-11-2026). */
    method: {
      legend: 'Lender’s DSCR method',
      lead: 'Most term loans use the first. Not sure? Keep it, and ask your lender. You can change it at any time; your figures stay.',
      pick: 'Most term loans', choose: 'Your lender’s own method: choose each part',
      above: 'Cash', below: 'Due',
      part: { pat: 'Net profit', depreciation: 'Depreciation', nonCash: 'Non-cash charges', interestTL: 'Term-loan interest', principalTL: 'Principal', interestOther: 'Working-capital interest', leaseRentals: 'Lease rentals', existingEmis: 'Other EMIs' },
      when: {
        common: 'Counts only the term loans’ interest. What most banks use for a term loan.',
        'rbi-2020': 'Adds working-capital interest on both sides, and counts a year of interest only, before the first EMI. For a lender that names the RBI’s 2020 framework.',
        'schedule-iii': 'Adds working-capital interest and lease rentals on both sides. As a company’s annual accounts show the ratio.',
        choose: 'For a lender that uses its own method.',
      },
      yours: (avg: string, low: string) => `This case: ${avg} average, ${low} lowest`,
      same: 'The marked parts sit on both sides. Adding the same amount above and below the line pulls the DSCR towards 1, so a DSCR above 1 falls: the method alone can turn a pass into a miss.',
    },
  },
  /** For professionals, above the form: a projection typed from the start, with the stated assumptions kept. */
  blank: { lead: 'To enter a projection from scratch:', go: 'Clear the form', undo: 'Undo' },
  // What is still needed, as a count and a chip each (Rahul, 21-11-2026, point 2: never a sentence listing them).
  todo: {
    // MODE4: beside the form's "11 questions left", this count is the figures a first answer needs, said as that.
    left: (_n: number) => 'needed for a first figure', strip: (n: number) => `${n} to fill`, label: 'Still to fill',
    later: 'The year-by-year view appears once every box is filled.',
    front: ['Borrower', 'Profit', 'Growth', 'Loan', 'Rate', 'Years'],
    past: { pbt: 'Profit before tax', tax: 'Tax', depreciation: 'Depreciation', financeCost: 'Finance cost', interestTL: 'Term-loan interest', principalTL: 'Principal repaid', nonCash: 'Non-cash charges', leaseRentals: 'Lease rentals' } as Record<string, string>,
    short: (t: string) => t.replace(/^(This year’s )?[Pp]rofit before interest, depreciation and tax/, 'Profit').replace(/ (for|in) (\d{4}-\d{2})$/, ' · $2')
      .replace(/\s*\([^)]*\)/g, '').replace(/[.:]$/, ''),
  },
  needs: (what: string) => `Your answer for ${what}`,
} as const;

/**
 * The worked example (EXAMPLE1): the case the link loads, and under each figure while it is loaded, where the figure comes
 * from in the borrower's papers and how to type it. Hints, never questions; shown only in the example.
 */
export const EXAMPLE = {
  name: 'Asha Traders',
  line: 'Asha Traders, a new firm borrowing ₹12 lakh',
  hints: {
    borrower: 'The borrower: an individual, a firm or a company. The tax rate depends on this.',
    fy: 'A new business has no audited accounts yet, so its figures come from its plan.',
    profit: 'From the plan’s first year: profit before interest, depreciation and tax. Type 6 L or 6,00,000.',
    growth: 'From the plan: how much sales grow each year. Type 5 for 5%.',
    interest: 'Interest on a cash credit or overdraft, from the plan or the bank’s letter. None here.',
    depreciation: 'From the plan’s fixed assets, or the accounts. None here.',
    emis: 'Existing loans, one card each, from each loan’s statement. None here.',
    amount: 'The loan amount, from the bank’s quote or sanction letter. Type 12 L or 12,00,000.',
    rate: 'The yearly rate on the bank’s quote. Type 12 for 12%.',
    years: 'The tenure on the quote, including any moratorium. Type 5.',
    repayment: 'From the bank’s letter: the month of disbursement and the repayment method. Here, EMIs from this month.',
  },
};

/**
 * The answer as the borrower's four questions (ANSWER2a, D-UX-415): each heading is a question and its answer, said
 * once. Every figure in these sentences is handed in from the model (`answer.ts`); the page sets them down and decides
 * nothing. "The lowest year" and "benchmark" are Rahul's words; never "tightest", never "target" on screen.
 */
export const STORY = {
  can: {
    q: 'Repayment capacity',
    word: { carries: 'Yes.', short: 'Not the full amount.', cannot: 'No.', wait: 'Not yet.' },
    carries: (who: string, asked: string) => `${who} can support the ${asked} you applied for.`,
    // The reading's own parts, as one sentence: who, what it can carry, the figure, and how that sits with what was asked.
    said: (who: string, lead: string, figure: string, tail?: string) => `${who} ${lead} ${figure}${tail ? `${/^of /i.test(tail) ? '' : ','} ${tail.charAt(0).toLowerCase()}${tail.slice(1).replace(/\.$/, '')}` : ''}.`,
    /** The figure it can support weighed against the one asked, as an inequality (EQN1): `about ₹9.11 lakh < ₹12 lakh`. */
    weighed: (who: string, lead: string, figure: string, sign: '<' | '>', asked: string) => `${who} ${lead} ${figure} ${sign} ${asked} you applied for.`,
    cannot: 'As it stands, it cannot support this loan.',
    /** No benchmark is set (Expert mode): the ratios stand, the verdict waits for one. */
    open: 'There is no benchmark to test it against yet.',
  },
  why: {
    q: (ok: boolean) => (ok ? 'Reasons' : 'Where it falls short'),
    stand: 'Year by year',
    ratios: (average: string, lowest: string, fy?: string) => `On average the business has ₹${average} for every ₹1 due on the loans; ₹${lowest} in the lowest year${fy ? `, ${fy}` : ''}.`,
    ratiosCaption: 'Cash for every ₹1 due on the loans',
    // The loan's own two figures, the engine's (`loanLine`): what leaves each month, and what the loan costs in all.
    loan: { title: 'The loan', emi: 'EMI', instalment: 'Each instalment', interest: 'Total interest' },
    above: (fy: string, by: string) => `Even in the lowest year, ${fy}, the cash is ${by} above the lender’s benchmark.`,
    below: (fy: string, by: string) => `In the lowest year, ${fy}, the cash is ${by} short of the lender’s benchmark.`,
    // No break point to read (a year with nothing due, or the figures still coming): the ratio itself, the engine's text.
    aboveRatio: (fy: string, yours: string, bench: string) => `Even in the lowest year, ${fy}, the business has ₹${yours} of cash for each ₹1 due on the loans. The benchmark is ₹${bench}.`,
    belowRatio: (fy: string, yours: string, bench: string) => `In the lowest year, ${fy}, the business has ₹${yours} of cash for each ₹1 due on the loans. The benchmark is ₹${bench}.`,
    average: (yours: string, bench: string) => `Every year passes, but the average over the loan is ${yours}, and lenders look for ${bench}.`,
    limit: (by: string, most: string) => `The years ahead pass. ${by} set${/^The (years|last)/.test(by) ? '' : 's'} the loan at ${most}.`,
    under: 'Under each year: its DSCR (debt service coverage ratio), the cash it has for every ₹1 due on the loans.',
    names: { cash: 'Cash available for the loan', due: 'Loan payments due', mark: (t: string) => `The benchmark, ${t}`, above: (t: string) => `Above the benchmark of ${t}`, short: (t: string) => `Short of the benchmark of ${t}` },
    key: (fy: string) => `The lowest year, ${fy}`,
    // One year weighed (Demo B): the year tapped in the strip, and the strip itself.
    one: (fy: string, past: boolean) => (past ? `${fy}, with the new loan added` : fy),
    every: 'Every year', tap: 'Cash for every ₹1 due on the loans. Tap a year to see its numbers.',
    picture: (n: number) => `The ${n} years, each year’s cash against what is due on the loans`,
    tests: {
      caption: 'The lender’s tests', what: 'Cash for every ₹1 due on the loans', bench: 'Lenders look for', yours: 'Yours', passes: 'Passes', yes: 'Yes', no: 'No',
      minimum: (fy?: string) => (fy ? `The lowest year, ${fy}` : 'The lowest year'),
      average: 'The average over the loan',
      without: (fy: string) => `The average without ${fy}, a part year`,
    },
    // ISCR (Rahul, 14-12-2026): interest alone against the cash before it, a figure without a verdict.
    iscr: {
      caption: 'Interest cover (ISCR)', what: 'Cash for every ₹1 of interest',
      level: 'No benchmark is tested for this one, so it has no pass or fail.',
      whole: 'An EMI entered as a single amount is counted entirely as interest here, as its interest part is not known.',
    },
  },
  fix: {
    q: 'Ways to meet the benchmark',
    one: 'This.', some: (n: number) => `Any of these ${['', '', 'two', 'three', 'four', 'five'][n] ?? n}.`,
    takes: 'Changes needed',
    profit: (fy: string, by: string, pct?: string) => `More profit. In ${fy}, the lowest year, ${by} more${pct ? ` (${pct})` : ''} brings that year alone to the benchmark.`,
    none: 'No change to the loan alone makes it work. Change a figure below; the answer follows.',
    back: 'Go back to that',
    using: (title: string, amount: string, term: string) => `Now using “${title}”. You applied for ${amount} over ${term}.`,
  },
  room: {
    q: 'Margin of safety',
    // The room of the whole answer (ANSWER2b): every test it is held to, profit cut by the same share in every year, the
    // new loan dearer by points; each says which test gives way first (engine/lender.ts answerBreaks).
    holds: (pct: string | undefined, gives: string | undefined, rate?: { points: string; gives: string } | { beyond: string }) => {
      const r = rate && 'points' in rate ? rate : undefined, beyond = rate && 'beyond' in rate ? rate.beyond : undefined;
      if (!pct) return r ? `Every benchmark is met until interest rises ${r.points}; then ${r.gives} misses its benchmark.` : `Every benchmark is still met with interest ${beyond} higher.`;
      if (r && r.gives === gives) return `Every benchmark is met until profit falls ${pct} in every year, or interest rises ${r.points}; then ${gives} misses its benchmark.`;
      if (r) return `Every benchmark is met until profit falls ${pct} in every year, when ${gives} misses its benchmark; or until interest rises ${r.points}, when ${r.gives} does.`;
      return `Every benchmark is met until profit falls ${pct} in every year; then ${gives} misses its benchmark${beyond ? `. Every benchmark is still met with interest ${beyond} higher` : ''}.`;
    },
    // The room as one figure set large (Demo B): how far profit can fall in every year before the answer gives way.
    // P1-28: a ledger, never an equation in a sentence: the figure set large, what it is beside it, a row each.
    tile: (gives: string) => `Profit can fall by this much in every year before ${gives} misses its benchmark.`,
    rateTile: (gives: string) => `Percentage points the interest rate can rise by before ${gives} misses its benchmark.`,
    else: 'Other changes', any: 'Any figure here; the answer follows.',
    yours: 'Your figures so far',
    rows: 'Your figures: change any of them here',
    // A row's name reads with its figure to the right; the rest keep the question's own name.
    label: { growth: 'Sales grow each year by', amount: 'The loan', rate: 'Interest a year', years: 'Repaid over', repayment: 'Disbursed and repaid', borrower: 'The borrower is' } as Partial<Record<string, string>>,
    profit: (fy: string, by: string, pct?: string) => `The lowest year, ${fy}, needs ${by} more profit${pct ? ` (${pct})` : ''} to reach the benchmark.`,
    more: 'Other checks a bank makes, and other ways to repay',
    // Under the loan's row: what leaves each time and what the loan costs in all, the engine's two texts.
    interest: 'total interest.',
  },
  paper: {
    q: 'Documents for the lender',
    carries: 'This statement, as it stands.',
    short: 'This statement. It shows the shortfall as plainly as this page does.',
    wait: 'This statement, once the figures are in.',
    open: 'This statement. It gives the ratios; no benchmark is set to test them against.',
    notes: 'Filled in for you with standard assumptions',
    // The paper's two folds (Demo B): the working and the assumptions, each closed, each saying what it holds.
    working: 'How it is calculated', workingSub: (n: number) => `${n} years, line by line`,
    filled: 'What we filled in', filledSub: (n: number) => `${n} standard ${n === 1 ? 'assumption' : 'assumptions'}`,
    sheet: 'Statement of debt service cover (DSCR)',
    sub: (who: string, amount: string, rate: string, term: string, how: string) => `${who}. A term loan of ${amount} at ${rate} a year, repaid over ${term}, ${how.replace(/\.$/, '')}.`,
    tall: {
      unit: (u: string) => `In ${u}`, all: 'Total',
      cols: { pbdit: { head: 'Profit' }, tax: { head: 'Tax' }, available: { head: 'Cash', small: 'A' }, service: { head: 'Due on', small: 'loans, B' }, dscr: { head: 'DSCR', small: 'A ÷ B' } },
      foot: 'The whole statement, line by line and to the rupee, is in the files below.',
    },
    wide: 'In rupees', part: '* A part year.',
    // The name of the statement's table where it scrolls sideways on a phone: a keyboard can reach it, a reader hears what it is.
    table: (past: boolean) => (past ? 'The past years, side by side' : 'The years ahead, side by side'),
  },
  pin: 'The answer',
  // The case as one sentence on the desk (Demo B).
  case: {
    title: 'Your case', label: 'Your case: change any figure here',
    filled: (n: number) => `And ${n} ${n === 1 ? 'thing' : 'things'} we filled in with standard assumptions`,
    hints: 'Where each figure comes from',
  },
};

/** The check's head (MEND1b, the project report's MEND1 words where they say the same): the count of the lender's tests
 * missed, the cause of the weakest year, what reaches the benchmark, and the locks. */
export const MEND = {
  count: (missed: number, read: number) => (missed ? `${missed} of ${read} benchmarks missed.` : 'Every benchmark is met.'),
  part: 'A part year of instalments.',
  /** The loan's own two figures over the plans, which say theirs against them. */
  asked: 'The loan as applied for',
  /** The cause as a ledger (UX-41.1: never an equation in a sentence): its head, a figure a row, the short under a rule,
   * the reason in words. */
  cause: {
    head: (fy: string) => `${fy}, the lowest year`,
    cash: 'Cash available for the loan', service: 'Loan payments due', running: 'Of which, existing loans', average: 'A full year’s payments',
    before: (fy: string) => `Cash available in ${fy}`, times: 'Times the payments due', level: 'The benchmark',
    why: {
      running: 'The existing loans use up the headroom: without them the year would meet the benchmark.',
      heavy: 'It is the year of the highest loan repayments.', falls: 'The cash available for the loan falls that year.',
      thin: (below: boolean) => `The business has ${below ? 'less' : 'only a little more'} cash than the payments due on its loans.`,
    },
  },
  profit: 'More profit needed that year', cash: 'More cash needed that year',
  profitPct: (pct: string) => `That is ${pct} more profit.`,
  plans: { one: 'This plan works.', some: (n: number) => `Any of these ${['', '', 'two', 'three', 'four', 'five'][n] ?? n} works, smallest change first.` },
  locks: { money: 'I cannot contribute more margin money', terms: 'The loan’s terms stay as applied for' },
  locked: 'Every plan changes something you have kept fixed. Untick one to see the plans.',
} as const;
