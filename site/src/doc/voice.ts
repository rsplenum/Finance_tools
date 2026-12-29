/**
 * Voice 2, the issued paper (Rahul, 23-12-2026, D-UX-455; skill lender-documents "Two voices"). The website speaks to
 * "you" in plain business English; a PDF, Word or Excel copy handed to a bank is in the third person and in the terms a
 * banker and a chartered accountant already use: Term loan sought, Maximum eligible loan, Total interest, Opening
 * balance. A builder writes its own lines in that voice; a line it shares with the screen (a row's name, a reason, a
 * data file's sentence) keeps the screen's words in its source and is put into the paper's here, at print time, so the
 * page never changes. No figure is read, worked or moved: only words between the figures.
 *
 * Applied by each paper's builder (`issued`), never inside `briefed`: the project report's too (row VOICE2-REPORT).
 * `tests/paper-voice.test.ts` reads every built paper for the folk phrases (`PAPER_VOICE`, scripts/slop.mjs).
 */
import type { Doc } from './doc';
import { dmy } from '../dates';
import { SITE_NAME } from '../site';

/** The one line every issued paper carries at its foot, beside the page number: who prepared it and when, and no more. */
export const preparedLine = (today: string) => `Prepared using ${SITE_NAME} · ${dmy(today)}`;

/** A figure under nil carries the true minus, as the statements print it: "−0.25", never "-0.25" (PR-37). A date, a year
 *  ("2027-28") and a reference ("FS-2026") keep their hyphen. One that rounds to nil carries none. */
const SIGNS: [RegExp, string][] = [
  [/(?<![\w.)-])[-−](?=0(?:\.0+)?(?![\d.]))/g, ''],
  [/(?<![\w.)-])-(?=₹?\d)/g, '−'],
];

/**
 * The screens write a rate as "% p.a." and an amount as "per month" or "per year" (skill plain-finance-copy, Rule C);
 * the issued papers keep the words they were approved with, so none of the 71 moves.
 */
const RATES: [RegExp, string][] = [
  [/(₹[\d,.]+(?: (?:lakh|crore))?) per (month|year)\b/g, '$1 a $2'],
  [/ per month(?= at ₹|; \d)/g, ' a month'],
  [/\b([Gg]rowing [\d.]+%) per year\b/g, '$1 a year'],
  [/^(Net present value at [\d.]+%) p\.a\./, '$1 a year'],
  [/^per year(?=, on (?:project cost|margin money|their own money)|; worth )/, 'a year'],
  [/^Internal rate of return, per year$/, 'Internal rate of return, a year'],
  [/^Monthly drawings$/, 'Drawings a month'],
  [/^Monthly fixed costs$/, 'Fixed costs a month'],
  [/^Annual sales growth$/, 'Sales growth a year'],
  [/^Today(['’])s annual sales growth$/, 'Today$1s sales growth a year'],
  [/^Annual price growth$/, 'Price growth a year'],
  [/^Annual fixed-cost growth$/, 'Fixed costs growth a year'],
  [/^Interest rate \(% p\.a\.\)$/, 'Interest rate (% a year)'],
];

/**
 * The screen's words and the paper's, in the order they are tried. A pattern is as narrow as the phrase it replaces: a
 * label is matched whole (`^…$`), a sentence by its own words, so a borrower's name or address passes untouched.
 */
export const VOICE: [RegExp, string][] = [
  ...RATES,
  // The loan and its repayment.
  [/^Loan (?:asked|applied for|wanted)$/, 'Term loan sought'],
  [/^The loan wanted$/, 'Loan sought'],
  [/\bThe loan (?:wanted|asked for), (?=₹)/g, 'The loan sought, '],
  [/\bthe loan (?:wanted|asked for)\b/g, 'the loan sought'],
  [/^First drawn$/, 'First disbursement'],
  [/^Whole tenure$/, 'Total tenure'],
  [/^When they fall$/, 'Repayment period'],
  [/^Each instalment$/, 'Instalment'],
  [/^Repaid$/, 'Principal'],
  [/^The loan year by year: what is repaid and the interest$/, 'Principal repaid and interest, year-wise'],
  [/, repaid \/ interest; beside each year, the balance at its end$/, ', principal / interest; closing balance beside each year'],
  [/^The EMI$/, 'EMI'],
  [/^The first tier’s EMI$/, 'EMI of the first tier'],
  [/^The instalment$/, 'Instalment'],
  [/^The first instalment$/, 'First instalment'],
  [/^Paid$/, 'Payment'],
  [/\bon the balance at the month['’]s start, at the yearly rate ÷ 12\b/, 'on the opening balance of the month, at the annual rate ÷ 12'],
  [/: an instalment every quarter pays the quarter['’]s three months of interest\./, ': a quarterly instalment pays the interest of the three months of the quarter.'],
  [/\broom = /, 'surplus = '],
  [/(₹[\d,]+) kept\b/g, '$1 retained'],
  [/(₹[\d,]+) running\b/g, '$1 existing'],
  [/\bThe least income that leaves that after what is kept: /, 'Minimum income required, after the amount retained: '],
  [/\bcounts in full when\b/g, 'is counted in full when'],
  [/\b(?:nothing|no tax) up to (₹[\d,]+) of profit\b/, 'nil up to $1 of profit'],
  [/^What it is for$/, 'Purpose of the loan'],
  [/^For$/, 'Purpose'],
  // The CMA's forms and the projections': Form V's lines and the notes under Form I.
  [/^Turnover: net sales$/, 'Projected turnover (net sales)'],
  [/^Working capital (?:needed|requirement): ([\d.]+)% of (?:it|turnover)$/, 'Working-capital requirement: $1% of turnover'],
  [/^The borrower’s margin: at least ([\d.]+)%$/, 'Minimum margin: $1% of turnover'],
  [/^The need less the ([\d.]+)% margin$/, 'Requirement less the $1% margin'],
  [/^The need less the net working capital$/, 'Requirement less net working capital'],
  [/^The limit: the lower of the two$/, 'MPBF: the lower of the two'],
  [/^The margin is short by$/, 'Shortfall in margin'],
  [/^Fixed assets bought$/, 'Purchase of fixed assets'],
  [/^Capital brought in$/, 'Capital introduced'],
  [/^Interest cover: /, 'Interest coverage: '],
  [/^Proposed: bank borrowing in the (\S+) balance sheet$/, 'Proposed: bank borrowings as per the $1 balance sheet'],
  [/^The limit by the turnover method\b/, 'Limit by the turnover method'],
  [/^(?:Bank borrowing planned|Proposed bank borrowing), /, 'Projected bank borrowings, '],
  [/ = (₹[\d,]+) short; the limit is worked on the /, ' = shortfall of $1; the limit is assessed on the '],
  [/^The projected balance sheet borrows (₹[\d,]+) from banks for working capital, (₹[\d,]+) more than the limit by the turnover method/, 'Projected bank borrowings for working capital, $1, exceed the limit by the turnover method by $2'],
  [/, as the books show due$/, ', as due per the books'],
  [/: sales grow ([\d.]+%) a year, more than ([\d.]+%), last year’s$/, ': sales are projected to grow $1 a year, against $2 in the last year'],
  [/, so the limit is worked on the /, ', so the limit is assessed on the '],
  [/; short by (₹)/, '; shortfall of $1'],
  [/: the business needs (₹[\d,]+) more than the bank lends: a funding gap, shown as cash below nil/, ': the requirement exceeds the bank finance by $1: a funding gap, shown as a negative cash balance'],
  [/^Lowest DSCR$/, 'Minimum DSCR'],
  [/^Term loans repaid$/, 'Repayment of term loans'],
  [/^Bank borrowing in the (\S+) balance sheet$/, 'Bank borrowings as per the $1 balance sheet'],
  [/^Interest cover$/, 'Interest coverage'],
  [/^Capital brought in this year: /, 'Capital introduced in the current year: '],
  [/^Bank borrowing used: /, 'Bank borrowings availed: '],
  [/\bWith the owners' loans paid back as given, counted with the instalments as a lender would/g, 'With promoters’ loans repaid as stated, counted with the instalments'],
  [/\bthe DSCR worked again\. Loans already running keep their rate/, 'the DSCR recomputed. Existing loans retain their rate'],
  [/\bcounted in the debt service, as a lender reading the cover of every borrowing does; the DSCR in chapter 1 counts the term loans alone/, 'included in the debt service, to read the cover on all borrowings; the DSCR in chapter 1 counts the term loans alone'],
  [/\bmoratorium interest owed, paid in one sum at its end, not yet deducted for tax\b/, 'moratorium interest accrued, paid in a lump sum at its end, not yet allowed as a deduction'],
  [/\bmoratorium interest owed, not yet paid\b/, 'moratorium interest accrued, not yet paid'],
  [/\bmoratorium interest paid in the year, deducted then\b/, 'moratorium interest paid in the year, allowed as a deduction then'],
  [/^Provisional: 1 still needed$/, 'Provisional: 1 particular awaited'],
  [/^Provisional: (\d+) still needed$/, 'Provisional: $1 particulars awaited'],
  [/^How repaid$/, 'Mode of repayment'],
  [/^EMI every month$/, 'Equated monthly instalments (EMI)'],
  [/^Interest in all$/, 'Total interest'],
  [/^(?:Paid|Repaid) in all$/, 'Total repayment'],
  [/\binterest in all\b/g, 'total interest'],
  [/\b(?:re)?paid in all\b/g, 'total repayment'],
  [/^Owed at the start$/, 'Opening balance'],
  [/^Owed at the end$/, 'Closing balance'],
  [/^Balance at (?:the )?start$/, 'Opening balance'],
  [/^Balance at (?:the |year )?end$/, 'Closing balance'],
  // The DSCR and its tests.
  [/^The (?:largest|maximum) loan the business can repay$/, 'Maximum eligible loan'],
  [/^(?:The )?(?:[Ll]argest|[Mm]aximum) loan\b/, 'Maximum eligible loan'],
  [/\b[Tt]he (?:largest|maximum) loan\b/g, 'the maximum eligible loan'],
  [/\b(?:largest|maximum) loan\b/g, 'maximum eligible loan'],
  [/^The years ahead$/, 'On projected cash flows'],
  [/^Loan applied for: /, 'Term loan sought: '],
  [/^The moratorium: no instalment$/, 'Moratorium: no instalment'],
  [/\bInterest service cover \(ISCR\)/, 'Interest service coverage ratio (ISCR)'],
  [/^([A-Z][^.]*), year by year$/, '$1, year-wise'],
  // At a glance's drawing read aloud (UX-96.3): each chart's title before its years.
  [/, year by year\. (?=\d{4}-\d{2})/g, ', year-wise. '],
  [/^The borrower$/, 'Constitution of the borrower'],
  [/^The DSCR runs from (FY \S+), from the books\./, 'The DSCR is computed from $1, as per books.'],
  [/\bThe loan is drawn in\b/, 'The loan is disbursed in'],
  [/\brepayment starts in\b/, 'repayment commences in'],
  [/^From the books, (\S+): no year counts \(/, 'As per books, $1: no year is counted ('],
  [/^Past years, from the books$/, 'Past years, as per books'],
  // UX-80.6: a paper says "minimum" for a ratio's least year, as its tables do ("Minimum DSCR"); the screen keeps "lowest".
  [/\b([Aa]verage [−-]?[\d.]+(?: \(actual [−-]?[\d.]+\))?[,;]) lowest (?=[−-]?\d)/g, '$1 minimum '],
  [/^Actual DSCR, from the books: /, 'Actual DSCR, as per books: '],
  [/^Term loans already running$/, 'Existing term loans'],
  [/^Running loans, counted once: /, 'Existing loans, counted once: '],
  [/^EMIs on loans already running \(interest and principal\)$/, 'EMIs on existing loans (interest and principal)'],
  [/ The pro forma adds only the new loan\.$/, ' The pro forma adds only the proposed loan.'],
  // A statement's loan rows, the same on every paper: the proposed term loan (or loans) and the existing ones.
  [/^((?:Less|Add): interest|Interest) on the new term loan(s?)$/, '$1 on proposed term loan$2'],
  [/^((?:Less|Add): interest|Interest) on (?:loans already running|existing loans)$/, '$1 on existing term loans'],
  [/^(?:Principal|Instalments) on the new term loan(s?)(?: \(principal\))?$/, 'Principal, proposed term loan$1'],
  [/^(?:Principal|Instalments) on (?:loans already running|existing loans)(?: \(principal\))?$/, 'Principal, existing term loans'],
  [/^To repay$/, 'Amount repayable'],
  [/\bthe (₹[\d,]+) drawn and (₹[\d,]+) of interest added during the moratorium/, '$1 disbursed and $2 of interest capitalised during the moratorium'],
  [/^Short in (\S+)$/, 'Shortfall in $1'],
  [/\bbelow the cash ([\d.]+) needs\b/, 'below the cash required for a DSCR of $1'],
  [/^PBDIT must rise by$/, 'Required rise in PBDIT'],
  [/^Pro forma: the books with the new loan; under each year, its actual DSCR$/, 'Pro forma: books with the proposed loan; actual DSCR under each year'],
  [/^Pro forma, with the new loan’s fullest twelve months \(/, 'Pro forma, with the proposed loan’s highest twelve-month debt service ('],
  [/\) added to each past year’s debt service: /, ') added to that of each past year: '],
  [/ The cash available stays as booked, with no tax saved on the new interest, so the DSCR is conservative\. Running loans count only as the books show them\./, ' Cash available is as per books, with no tax saving counted on the new interest; existing loans are included as per books.'],
  [/\+ moratorium interest owed, not yet paid\./, '+ moratorium interest accrued, not yet paid.'],
  [/\+ interest added to the loan, not paid\./, '+ interest capitalised, not paid.'],
  [/^Lowest year$/, 'Minimum DSCR'],
  [/^Any one year$/, 'Minimum DSCR'],
  [/^On average$/, 'Average DSCR'],
  [/^lowest year, /, 'year of lowest DSCR, '],
  [/\babove the cash ([\d.]+) needs\b/, 'above the cash required for a DSCR of $1'],
  [/\bpast (years?) from the books$/, 'past $1 as per books'],
  [/^Cash available is counted before stock and debtors grow and machinery is replaced: no cash check is made of them\.?/, 'Cash available is stated before the increase in working capital and replacement capital expenditure.'],
  [/\s*It is shown as a figure, with no pass or fail\.?/, ''],
  [/\bNone entered: every year is projected, so a lender will ask for the books behind this year’s figures\.?/, 'None furnished; every year is projected'],
  [/^The five schedules of a full appraisal, and where each is$/, 'Schedules of a full appraisal'],
  [/^Where it is$/, 'Reference'],
  [/\bcash for the loan\b/g, 'cash available for debt service'],
  [/\bwhat is due\b/g, 'debt service'],
  [/^Due$/, 'Debt service'],
  // The limit and the working capital.
  [/^The benchmarks, in the worst year ahead$/, 'Projected ratios against benchmarks'],
  [/^Worst year ahead$/, 'Least favourable year'],
  [/^The business’s own$/, 'Net working capital'],
  [/^The bank’s$/, 'Bank borrowing'],
  [/^How the working-capital gap is met$/, 'Financing of the working-capital gap'],
  [/, the net working capital from the business and the bank’s borrowing$/, ', net working capital and bank borrowing'],
  [/\bWe are not linked to, paid by or endorsed by any of them\./, `${SITE_NAME} is not affiliated with, sponsored by, or endorsed by any of them.`],
  // The project report (row VOICE2-REPORT). Its glance: the tiles and the particulars read back.
  [/^Project cost$/, 'Cost of project'],
  [/^Promoters’ share$/, 'Promoters’ contribution'],
  [/^A year’s sales$/, 'Annual sales'],
  [/\bProject return \(IRR\)/g, 'Project IRR'],
  [/\bPromoters’ return \(IRR\)/g, 'Promoters’ IRR'],
  [/\ba year, on own money\b/g, 'a year, on margin money'],
  [/\bat ([\d.]+)%, term loan rate\b/g, 'discounted at $1%'],
  [/\ba year, on project cost\b/g, 'a year, on cost of project'],
  [/^(?:The report is to|Purpose of the report)$/, 'Purpose of report'],
  [/^Start a new business$/, 'New enterprise'],
  [/^(?:Grow a business I already run|Expand an existing business)$/, 'Expansion of an existing enterprise'],
  [/^Something else$/, 'Other'],
  [/^(?:Kind|Type) of business$/, 'Nature of activity'],
  [/^Making goods$/, 'Manufacturing'],
  [/^A service$/, 'Services'],
  [/^Buying and selling$/, 'Trading'],
  [/^My own skill$/, 'Profession'],
  [/^(?:Business’s name|Business name|Name of the business)$/, 'Name of enterprise'],
  // A fact's name on page 2 keeps to one line: "Commencement of sales" is a hair wider than the names' column, and its
  // second line sent three observations of the worked example over to page 3.
  [/^(?:Selling from|Sales start)$/, 'Sales commencement'],
  [/^Sales in a full first year$/, 'Annual sales at commencement'],
  [/^Fixed costs in a full first year$/, 'Annual fixed costs at commencement'],
  [/^Existing sales in a full first year$/, 'Existing annual sales at commencement'],
  [/^Sales:? growth a year$/, 'Growth in sales, a year'],
  [/^Its ODOP product$/, 'ODOP product'],
  [/^Where$/, 'Location'],
  // The report's net present value and returns, the table the page calls the project's worth.
  [/^The project’s worth, discounted$/, 'Net present value and internal rate of return'],
  [/^Put in at the first draw$/, 'Outflow at first disbursement'],
  [/^Left at the end of (\d{4}-\d\d), at book value$/, 'Residual value at the end of $1, at book value'],
  [/^(?:What it does|Business activity)$/, 'Activity'],
  [/^A town or city$/, 'Urban area'],
  [/^A village$/, 'Rural area'],
  [/^(?:How it is repaid|Repayment method|Repayment terms)$/, 'Mode of repayment'],
  [/^Repayment after it$/, 'Repayment period after moratorium'],
  [/^Collateral’s value$/, 'Value of collateral'],
  [/^A CGTMSE guarantee$/, 'CGTMSE guarantee'],
  [/^(?:Neither|No collateral)$/, 'None'],
  [/^Limit (?:asked|applied for)$/, 'Limit sought'],
  [/^Working capital limit$/, 'Working-capital limit'],
  [/^(?:Work it out for me|Calculate it for me)$/, 'As assessed'],
  [/^I will (?:type|enter) my own$/, 'As stated'],
  [/^None needed$/, 'Not required'],
  // Its draft, before the figures.
  [/^Draft: it fills in as you answer$/, 'Draft'],
  [/^Each answer goes into this report as you give it\. The figures are worked out once the questions are answered\.$/, 'The figures are computed once the particulars are complete.'],
  [/^Worked out once the questions are answered\.$/, 'To be computed once the particulars are complete.'],
  [/^No figures yet$/, 'Figures awaited'],
  [/^Still needed: (\d+)$/, 'Particulars awaited: $1'],
  [/^Still needed$/, 'Awaited'],
  [/^Type the collateral’s value$/, 'Value of collateral awaited'],
  // Its statements' rows and the notes under them.
  [/^((?:\d+(?:\.\d+)*\.? )?)Cost of the project$/, '$1Cost of project'],
  [/^Total cost of the project\b/, 'Total cost of project'],
  [/^Interest on the term loan before sales start$/, 'Interest during construction'],
  [/^Guarantee fee before sales start$/, 'Pre-operative guarantee fee'],
  [/, (₹[\d,]+) of it before sales start\b/, ', $1 of it up to commencement of sales'],
  [/^Interest before the first sale, added to the term loan$/, 'Interest during construction, capitalised to the term loan'],
  [/^Interest before the first sale, paid from the business’s own earnings$/, 'Interest during construction, paid from internal accruals'],
  [/^Within the promoters’ contribution: the interest on the term loan before the first sale$/, 'Within promoters’ contribution: interest during construction'],
  // PR-01, PR-11: the revolving facility beside the means of finance, and the cash kept beyond the project margin.
  [/^Also: working-capital limit \(cash credit\), a revolving facility$/, 'In addition, working-capital limit (cash credit), a revolving facility'],
  [/^Also kept in business: additional cash buffer, over and above the project margin$/, 'In addition, cash buffer held in the business, over and above the project margin'],
  [/^Total capital brought in, as in the balance sheet$/, 'Total capital introduced, as per the balance sheet'],
  [/^Additional cash buffer kept in business$/, 'Additional cash buffer held in the business'],
  [/^Of which before sales, to the assets’ cost$/, 'Of which during construction, capitalised to fixed assets'],
  [/^Of which before sales, with the preliminary expenses$/, 'Of which during construction, to preliminary expenses'],
  [/^Of which after, in the profit and loss$/, 'Of which thereafter, charged to profit and loss'],
  [/^All before sales, to the assets’ cost$/, 'Entirely during construction, capitalised to fixed assets'],
  [/^All before sales, with the preliminary expenses$/, 'Entirely during construction, to preliminary expenses'],
  [/^Use of the capacity$/, 'Capacity utilisation'],
  [/^The new line['’]s use$/, 'Capacity utilisation, new line'],
  [/^Today['’]s sales$/, 'Existing sales'],
  [/^The new line['’]s sales$/, 'Sales of the new line'],
  [/^The owner['’]s drawings$/, 'Drawings'],
  [/^(Less: |− )the owner['’]s drawings\b/, '$1drawings'],
  [/^Term loan drawn$/, 'Term loan disbursed'],
  [/^Cash at the start of the year$/, 'Opening cash and bank balance'],
  [/^Cash at the end of the year$/, 'Closing cash and bank balance'],
  [/^From your stock, debtor and creditor days, the limit works out to (₹[\d,]+), the lower of ([\d.]+)% of the working-capital requirement, (₹[\d,]+), and ([\d.]+)% of a full first year['’]s sales, (₹[\d,]+)\./,
    'Computed from the holding periods, the limit works out to $1, the lower of $2% of the working-capital requirement, $3, and $4% of the sales of the first full year, $5.'],
  // D-POL-50: a limit far above the gap it funds, as the paper states it (the page's sentence is the engine's).
  [/^Limit asked (₹[\d,]+) ÷ (₹[\d,]+), the gap it funds in a full year at (\d{4}-\d\d)['’]s rate \(stock and debtors less creditors\) = ([\d.]+) times\. The limit moves with that gap each year, so drawn in full, as this report takes it, the part beyond what the business holds is at least (₹[\d,]+) − (₹[\d,]+) = (₹[\d,]+) in every year; it sits as cash and costs at least (₹[\d,]+) × ([\d.]+%) = (₹[\d,]+) a year in interest\. The limit asked stands, and no figure here changes\.$/,
    'Limit sought $1 ÷ working-capital gap $2 (stock and debtors less creditors, annualised at the $3 level) = $4 times. The limit is taken to move with the gap each year and to be drawn in full: the excess over the gap is at least $5 − $6 = $7 in every year, is held as cash and bears interest of at least $8 × $9 = $10 a year. The projections take the limit as sought.'],
  [/^No year holds a gap to fund \(stock and debtors no more than creditors\), yet the limit asked is (.+?)\. Drawn in full, as this report takes it, all of it sits as cash and costs (.+?) a year in interest at ([\d.]+%)\. The limit asked stands, and no figure here changes\.$/,
    'No year shows a working-capital gap (stock and debtors do not exceed creditors); the limit sought is $1. The limit is taken to be drawn in full: the whole of it is held as cash and bears interest of $2 a year at $3. The projections take the limit as sought.'],
  [/ The limit typed is the same\.$/, ' The limit sought is the same.'],
  [/ The limit applied for is the one typed, (₹[\d,]+)\.$/, ' The limit sought is as stated, $1.'],
  [/^From your stock, debtor and creditor days, the limit is the lower of the two\.$/, 'Computed from the holding periods, the limit is the lower of the two.'],
  // Its ratios and their basis.
  [/\bInterest service cover \(ISCR: /, 'Interest service coverage ratio (ISCR: '],
  [/^Over all borrowings, working capital too\b/, 'DSCR on all borrowings, including working capital'],
  [/ ÷ a full year['’]s (variable costs|sales) at the year['’]s rate\b/g, ' ÷ annualised $1'],
  [/ at the year['’]s end\b/g, ' at year end'],
  [/ on the project’s own assets\b/, ' on project assets'],
  [/^Security cover: the project’s own assets reach ([\d.]+) without collateral\.$/, 'Security cover: project assets alone give a cover of $1, without collateral.'],
  [/^Security cover: collateral with a market value of (₹[\d,]+) or more brings it to ([\d.]+)\.$/, 'Security cover: collateral of a market value of $1 or more raises the cover to $2.'],
  [/^((?:\d+(?:\.\d+)*\.? )?)How far from the benchmark$/, '$1Against the benchmark'],
  [/^Answer$/, 'Result'],
  // Its record, a specimen's mark, and a source's file on our own shelf.
  [/^This version was made from the answers (\S+) with the rules and wording (\S+?)\. The same answers and rules make the same report again; a changed answer makes a new version\.$/,
    'Version reference: particulars $1; rules and wording $2. The same particulars and rules reproduce this report; a change in any particular produces a new version.'],
  [/ \((?:docs\/inbox\/[^\s,)]+(?:, )?)+\)/g, ''],
  // A reader spoken to, or a figure vouched for: neither is a paper's to say.
  [/^Every figure is (?:worked out|calculated) twice(?:, by two separate methods, and shown only when the two agree)?\.?\s*/, ''],
  [/\s*Every figure is (?:worked out|calculated) twice(?:, by two separate methods, and shown only when the two agree)?\.?/, ''],
  [/; every figure (?:worked out|calculated) twice\b/, ''],
  ...SIGNS,
  // A scheme's points tell the borrower on the screen whom to ask; the paper states what is still to be confirmed (PR-37).
  [/, so ask the bank or the district's resource person whether it takes this application before counting the grant\./, '; its availability to this application is to be confirmed with the bank or the District Resource Person.'],
  [/ Ask the district's resource person which holds for this application\./, ' The District Resource Person is to confirm which of the two applies to this application.'],
  [/^The district and its One District One Product are not yet said: /, 'The district and its One District One Product are not yet stated: '],
  [/'s conditions are not yet confirmed: the grant comes only if each holds\.$/, '’s conditions are not yet confirmed: the grant is admissible only if each is met.'],
  [/'s conditions are not yet confirmed: the scheme finances the project only if each holds\.$/, '’s conditions are not yet confirmed: the project is eligible only if each is met.'],
];

/** A line of the screen in the paper's voice. */
export const voiceOf = (s: string): string => VOICE.reduce((t, [re, to]) => t.replace(re, to), s);

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const deep = (v: unknown, say: (s: string) => string): unknown => (typeof v === 'string' ? say(v) : Array.isArray(v) ? v.map((x) => deep(x, say)) : plain(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, say)])) : v);

/** Only the rates and units as the issued papers write them: for a sample built from the screen's own document (guide/report-excel.ts). */
export const ratesOf = (d: Doc): Doc => deep(d, (s) => RATES.reduce((t, [re, to]) => t.replace(re, to), s)) as Doc;

/** The paper on the screen: the website's own words, its figures signed as the PDF's are. */
export const signsOf = (d: Doc): Doc => deep(d, (s) => SIGNS.reduce((t, [re, to]) => t.replace(re, to), s)) as Doc;

/** A whole paper in the paper's voice: every line of it, its figures, drawings and layout as they were. A line of text
 *  the voice leaves nothing of (a reassurance and no more) is not printed. */
export const voiced = (d: Doc): Doc => {
  const v = deep(d, voiceOf) as Doc;
  return { ...v, parts: v.parts.map((p, i) => ({ ...p, blocks: p.blocks.filter((b, k) => !(b.kind === 'text' && !b.text.trim() && (d.parts[i].blocks[k] as { text?: string }).text?.trim())) })) };
};

/** A builder whose paper is issued in Voice 2: what it builds, put through `voiced`. */
export const issued = <A extends unknown[]>(f: (...a: A) => Doc | undefined) => (...a: A): Doc | undefined => { const d = f(...a); return d && voiced(d); };
