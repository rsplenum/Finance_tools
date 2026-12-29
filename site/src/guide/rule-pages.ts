/**
 * The four answer pages of Gate 2 (Rahul, 28-12-2026): the answer in 50 to 75 words, the calculator's heading and its
 * table, the levels and the case line by line, the questions, and the way into the builder. Read only when the site is
 * built: SchemePage.astro and pages/dscr/[guide].astro print it, and `ruleData` (seo.ts) marks up the same strings. Every
 * figure is the engine's (cover.ts, wc-limit.ts, lap.ts, guide-schemes.ts) on the cases of rule-cases.ts and the
 * distributor of wc-cycle.ts, worked by hand in tests/gate2-engine.test.ts and read back in tests/gate2-pages.test.ts.
 */
import { coverSteps, yearCover, CLAIMS } from '../../../engine/cover';
import { propertyLoanOn } from '../../../engine/lap';
import { wcLimit } from '../../../engine/wc-limit';
import { CC_RULES } from '../../../engine/guide-schemes';
import { SECTORS } from '../../../engine/cash-cycle';
import { emi, inr } from '../../../engine/util';
import DEFAULTS from '../../../engine/data/defaults.json';
import DSCR from '../../../engine/data/dscr.json';
import NORMS from '../../../engine/data/norms.json';
import { ratio } from '../worked/Mend';
import { cmaHref } from '../cma/carry';
import type { Faq } from '../seo';
import type { RuleBench, Row } from './report-guides';
import { sentence } from './walk';
import { CYCLE_CASE, CYCLE_NAME, dayFigure } from './wc-cycle';
import { ISCR_CASE, ISCR_PRINCIPALS, LAP_CASE, LAP_RATES, LAP_YEARS, NET_CASE } from './rule-cases';
import { NORMS_VARY } from './source-words';
import { averageOrLowest, breakEven, bySalary, prepayment } from './loan-pages';
import { schemePages } from './scheme-pages';

/** A reference table: `words` when its cells are sentences, else figures set right. */
export interface RuleTable { id: string; head: string; text?: string; caption: string; cols: string[]; rows: Row[]; words?: boolean; note?: string; see?: { text: string; href: string }; /** Pages the table leads to, in one line under it. */ links?: { text: string; href: string }[] }
export interface RulePage {
  path: string;
  /** The page's title on the page itself, where it differs from the guide's name in the lists (llms.txt keeps that one). */
  h1?: string;
  answer: string;
  /** The line under the calculator's heading. */
  live: string;
  /** The calculator's heading: the name of the page's WebApplication. */
  calc: string;
  bench: RuleBench;
  tables: RuleTable[];
  faqs: Faq[];
  next: { head: string; text: string; cta: string; href: string };
  source: string;
  /** The official pages the source names. */
  cites?: { text: string; href: string }[];
  /** The heads of the guide's own blocks this page keeps as its worked proof; all of them when absent. */
  proof?: string[];
}

const rs = (n: number) => `₹${inr(Math.round(n))}`;
const fig = (n: number) => inr(Math.round(n));
const lakh = (n: number) => `₹${inr(n / 100000, Number.isInteger(n / 100000) ? 0 : 2).replace(/(\.\d)0$/, '$1')} lakh`;
const must = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`rule page: ${what} did not work out`); return x; };
const target = (id: string) => must(DSCR.benchmarks.find((b) => b.target === id), `the ${id} DSCR level`).value;
export const LEVEL = target('minimum');
const AVERAGE = target('average'), LEVEL_SAID = LEVEL.toFixed(2);
const TAX = must(DEFAULTS.assumptions.find((a) => a.id === 'tax'), 'the assumed tax rate');
export const ASSUMED_TAX = { pct: Number(TAX.value), reason: String(TAX.reason) };
export const ISCR_NORM = { from: NORMS.iscr.from, to: NORMS.iscr.to };
const RANGE = `${NORMS.iscr.from.toFixed(1)} to ${NORMS.iscr.to.toFixed(1)}`;

function iscr(): RulePage {
  const c = ISCR_CASE, at = (principal: number) => must(yearCover({ ...c, principal, taxPct: ASSUMED_TAX.pct }), 'the ISCR case');
  const y = at(c.principal), i = must(y.iscr, 'the ISCR'), e = must(y.iscrEbit, 'the ISCR on EBIT'), d = must(y.dscr, 'the DSCR');
  if (!(i >= ISCR_NORM.from && d < LEVEL && d > 1)) throw new Error('/dscr/iscr/: the case no longer passes the ISCR and misses the DSCR');
  return {
    path: '/dscr/iscr/',
    answer: `The Interest Service Coverage Ratio (ISCR) compares a year’s operating profit with that year’s loan interest. Divide the profit before interest and tax (EBIT) by the interest: an ISCR of 2.0 means the business earned ₹2 for every ₹1 of interest. Some lenders add depreciation back first, because it takes no cash, and use this larger profit (PBDIT).\n\nInterest falls due even in a year when sales drop, so lenders want profit to spare. They commonly look for ${RANGE} times: at ${NORMS.iscr.from.toFixed(1)}, profit could fall by half and still pay the interest. The ISCR leaves out principal, so a business can pass it and still be short of cash for the full EMI. The DSCR counts both.`,
    calc: 'ISCR and DSCR calculator',
    live: 'Change any figure. Both ratios update live in your browser.',
    bench: {
      head: 'The same ISCR with more principal to repay', on: String(c.principal),
      text: 'Only the principal changes from row to row. The ISCR never moves, because principal is not in it, while the DSCR falls through each level. Tap a row to load it above.',
      table: { caption: 'ISCR and DSCR of one year at five amounts of principal', head: ['Principal in the year (₹)', 'Interest (₹)', 'ISCR', 'DSCR'], rows: ISCR_PRINCIPALS.map((p) => {
        const r = at(p);
        return { cells: [fig(p), fig(c.interest), ratio(must(r.iscr, 'a row’s ISCR')), ratio(must(r.dscr, 'a row’s DSCR'), LEVEL)], snap: { key: String(p), set: { ...c, principal: p } } };
      }) },
    },
    tables: [
      { id: 'formulas', head: 'ISCR and DSCR formulas, with the levels banks commonly ask for', caption: 'ISCR and DSCR formulas and the levels banks commonly ask for', words: true,
        cols: ['Ratio', 'Formula', 'In the example', 'Banks commonly ask for'], rows: [
          { cells: ['ISCR on PBDIT', 'PBDIT ÷ interest', `${lakh(c.pbdit)} ÷ ${lakh(c.interest)} = ${ratio(i)}`, `About ${RANGE}`] },
          { cells: ['ISCR on EBIT', '(PBDIT − depreciation) ÷ interest', `${lakh(y.ebit)} ÷ ${lakh(c.interest)} = ${ratio(e)}`, `About ${RANGE}`] },
          { cells: ['DSCR', '(Profit after tax + depreciation + interest) ÷ (interest + principal)', `${lakh(y.cash)} ÷ ${lakh(y.service)} = ${ratio(d, LEVEL)}`, `${AVERAGE.toFixed(2)} on average, ${LEVEL_SAID} in the lowest year`] },
        ], note: 'Each lender sets its own levels by borrower and sector. Ask which profit the bank uses before comparing: EBIT always gives a lower ratio than PBDIT.' },
      { id: 'worked', head: 'One year that passes ISCR and misses DSCR', caption: 'ISCR and DSCR worked side by side for one year',
        text: `The business earns ${lakh(c.pbdit)} before depreciation, interest and tax, and pays ${lakh(c.interest)} of interest. The profit covers the interest easily. Principal of ${lakh(c.principal)} also falls due that year, and after tax that leaves only ${rs(y.cash - y.service)}.`,
        cols: ['Line (₹)', 'ISCR', 'DSCR'], rows: [
          { cells: ['Operating profit (PBDIT)', fig(c.pbdit), fig(c.pbdit)] },
          { cells: [`Less income tax at ${ASSUMED_TAX.pct}%`, 'Not deducted', fig(y.tax)] },
          { cells: ['Cash counted', fig(c.pbdit), fig(y.cash)], kind: 'total' },
          { cells: ['Interest', fig(c.interest), fig(c.interest)] },
          { cells: ['Principal', 'Not counted', fig(c.principal)] },
          { cells: ['Due in the year', fig(c.interest), fig(y.service)], kind: 'total' },
          { cells: ['Ratio', ratio(i), ratio(d, LEVEL)], kind: 'total' },
          { cells: ['Banks commonly ask for', RANGE, LEVEL_SAID] },
          { cells: ['Result', 'Passes', 'Falls short'] },
        ], note: `Tax is on the profit after depreciation and interest: ${rs(y.pbt)} at ${ASSUMED_TAX.pct}%.` },
    ],
    faqs: [
      { q: 'What is the full form of ISCR in banking?', a: 'Interest Service Coverage Ratio, also called the interest coverage ratio. It appears in term loan and cash credit appraisals beside the DSCR, which is the Debt Service Coverage Ratio.' },
      { q: 'What is a good ISCR for a bank loan?', a: `About ${RANGE} is commonly quoted in Indian lending, and a business with steady sales may be accepted with less. At exactly 1, all the profit goes to interest and none is left for tax or principal.` },
      { q: 'Does ISCR use EBIT or PBDIT?', a: `Both are in use. EBIT counts depreciation as a cost. PBDIT adds it back, because no cash goes out for it. In the example the ISCR is ${ratio(e)} on EBIT and ${ratio(i)} on PBDIT.` },
      { q: 'Can a business pass ISCR and still miss DSCR?', a: `Yes, when the principal is heavy for the profit. The example covers its interest ${ratio(i)} times, yet its DSCR is ${ratio(d, LEVEL)}. A longer tenure lowers the principal due each year and lifts the DSCR.` },
    ],
    next: { head: 'Your own DSCR statement', text: 'Every year of the loan with its ISCR and DSCR, as a PDF, a Word file and an Excel workbook with check formulas.', cta: 'Open the DSCR statement', href: '/dscr/' },
    source: NORMS_VARY,
  };
}

const NET_STEP = { gross: 'Gross DSCR', other: 'Without other income', tax: 'After income tax', drawings: 'After drawings', running: 'With existing EMIs' } as const;
function grossAndNet(): RulePage {
  const c = NET_CASE, running = c.runningMonth * 12;
  const steps = must(coverSteps({ ...c, running }), 'the gross to net case'), gross = steps[0], net = steps[steps.length - 1];
  if (!(gross.dscr >= AVERAGE && net.dscr < LEVEL && steps.find((s) => s.dscr < LEVEL)?.id === 'drawings')) throw new Error('/dscr/gross-and-net/: the case no longer drops through the level');
  return {
    path: '/dscr/gross-and-net/',
    answer: `Gross DSCR divides all the cash a business earns in a year by the principal and interest due that year. Net DSCR counts only the cash that is free to pay the new loan. It first takes out income from outside the business, which may not continue; income tax, which has to be paid every year; the owners’ drawings, which run the household; and the EMIs on existing loans.\n\nEach deduction lowers the ratio. So a loan can pass on gross DSCR and still fall below the usual ${LEVEL_SAID} on net, which means ₹${LEVEL_SAID} of cash for every ₹1 due. Lenders differ in what they deduct, so ask which one yours uses. Plan the loan on the net figure, because it shows the cash actually left for the new EMI.`,
    calc: 'Gross and net DSCR calculator',
    live: 'Change any figure or switch off a deduction. Both ratios update live in your browser.',
    bench: {
      head: 'Gross to net DSCR, item by item', on: 'running',
      text: `Each row deducts one more item, and the last row is the net DSCR. The DSCR starts at ${ratio(gross.dscr, LEVEL)} and falls below ${LEVEL_SAID} once partners’ drawings are deducted. The instalments due are ₹${fig(gross.service)}; with existing EMIs, they are ₹${fig(net.service)}. Tap a row to load that step above.`,
      table: { caption: 'The DSCR of one year after each deduction', head: ['Step', 'DSCR', 'Change (₹)', 'Cash (₹)'], rows: steps.map((s, i) => ({
        cells: [NET_STEP[s.id], ratio(s.dscr, LEVEL), i ? fig(s.moves) : 'Nil', fig(s.cash)], snap: { key: s.id, set: { ...c, on: CLAIMS.slice(0, i).join('-') || 'none' } },
      })) },
    },
    tables: [
      { id: 'taken', head: 'Deductions from gross to net DSCR', caption: 'The items between gross and net DSCR', words: true,
        cols: ['Item', 'Where the bank checks it', 'Reason for deduction'], rows: [
          { cells: ['Non-operating income', 'Other income in the profit and loss account', 'Deposit interest, rent or the sale of a machine may not come again next year'] },
          { cells: ['Income tax', 'The income tax return and the challans', 'Tax is paid first, so that money cannot repay a loan'] },
          { cells: ['Partners’ or owner’s drawings', 'The capital account in the balance sheet', 'The owner or partners take it home, so it cannot repay the loan'] },
          { cells: ['EMIs on existing loans', 'Bank statements and the credit report', 'Those lenders are paid from the same cash; the EMIs join the instalments due'] },
        ] },
      { id: 'levels', head: 'Levels banks commonly ask for', caption: 'DSCR levels banks commonly ask for in India, against the example', cols: ['DSCR', 'Commonly asked', 'Gross', 'Net'], rows: [
        { cells: ['Average over the loan', AVERAGE.toFixed(2), ratio(gross.dscr, AVERAGE), ratio(net.dscr, AVERAGE)] },
        { cells: ['Lowest single year', LEVEL_SAID, ratio(gross.dscr, LEVEL), ratio(net.dscr, LEVEL)] },
      ], note: 'Gross and net are the example’s, for its one year. Each lender sets its own levels.' },
    ],
    faqs: [
      { q: 'What is the difference between gross and net DSCR?', a: `The cash available. Gross DSCR counts all the cash earned. Net DSCR counts what is left after deducting outside income, tax, drawings and existing EMIs. In the example ${ratio(gross.dscr, LEVEL)} becomes ${ratio(net.dscr, LEVEL)}.` },
      { q: 'Which DSCR does a bank use to sanction a loan?', a: 'Most appraisals rest on cash after tax, with existing instalments counted in. Practice differs on drawings and on other income, so show both figures and name each one.' },
      { q: 'Are partners’ drawings deducted in DSCR?', a: `Often, for a firm or a proprietor, since that money leaves the business. In the example, drawings of ${lakh(c.drawings)} alone lower the DSCR by ${(steps[2].dscr - steps[3].dscr).toFixed(2)}.` },
      { q: 'Can net DSCR be raised without more sales?', a: 'Yes. A longer tenure lowers each year’s instalments, closing a small loan removes its EMI, and lower drawings leave more cash in the business.' },
    ],
    next: { head: 'Full DSCR statement', text: 'The statement calculates tax for your type of business and deducts drawings and existing loans for every year of the loan. Download it in PDF, Excel or Word.', cta: 'Open the DSCR statement', href: '/dscr/' },
    source: `${NORMS_VARY} Lenders commonly ask for ${AVERAGE.toFixed(2)} and ${LEVEL_SAID}, and each lender decides what to deduct.`,
  };
}

function workingCapital(): RulePage {
  const T = CC_RULES.turnover, M = CC_RULES.second, c = CYCLE_CASE, w = must(wcLimit(c), 'the working capital case');
  const y = w.cycle, CR = 100 / (100 - M.marginPct), crore = T.maxLimit / 10000000, lendPct = T.needPct - T.marginPct;
  const t = must(w.ratio.turnover, 'the current ratio'), s = must(w.ratio.second, 'the current ratio by the second method');
  if (w.aboveLine || !(w.turnover.limit > w.second.limit) || !(w.overGap > 0)) throw new Error('/cma/working-capital/: the case no longer fits its text');
  return {
    path: '/cma/working-capital/',
    answer: `A working capital limit (cash credit) pays for stock and daily costs until your customers pay you. Banks size it by one of two methods:\n\n- Turnover method, for limits up to ₹${crore} crore: RBI assumes about three months between buying stock and being paid, which is a quarter of the year, so the need is set at ${T.needPct}% of projected annual sales. The bank lends ${lendPct}% of sales and the owner brings ${T.marginPct}%.\n- Second method (MPBF): the owner’s long-term funds must cover ${M.marginPct}% of current assets, such as stock and the money customers owe. Suppliers’ credit covers another part, and the bank lends what is left.\n\nUnder the second method, an owner with less long-term money in the business gets a smaller limit, even when sales are the same.`,
    calc: 'Working capital limit calculator',
    live: 'Change any figure. Both limits update live in your browser.',
    bench: {
      head: 'The limit by kind of business', on: 'distributor',
      text: 'Five kinds of business on one 2026 baseline; a business’s own books replace it. The turnover method looks only at sales. The second method looks at stock, debtors and creditors, so a shop that sells for cash gets little or no limit under it. Tap a row to try it above.',
      table: { caption: 'The working capital limit by both methods, by kind of business', head: ['Business', 'Turnover method (₹)', 'Second method (₹)', 'Margin money, second method (₹)', 'Projected sales (₹)', 'Cash cycle (days)'], rows: SECTORS.map((x) => {
        const l = must(wcLimit(x), `the ${x.id} row`);
        return { cells: [x.name, l.aboveLine ? `Above ₹${crore} crore` : fig(l.turnover.limit), fig(l.second.limit), fig(l.second.margin), fig(x.sales), dayFigure(l.cycle.days).replace(/^-/, '−')],
          snap: { key: x.id, set: { sales: x.sales, costPct: x.costPct, stockDays: x.stockDays, debtorDays: x.debtorDays, creditorDays: x.creditorDays, limit: x.limit, oldDebtors: x.oldDebtors } } };
      }) },
    },
    tables: [
      { id: 'methods', head: 'The two methods compared', caption: 'The turnover method and the second method compared', words: true, cols: ['Basis', 'Turnover method', 'Second method (MPBF)'], rows: [
        { cells: ['Named after', 'The Nayak Committee', 'The Tandon Committee'] },
        { cells: ['Commonly used for', `Small businesses with limits up to ₹${crore} crore`, 'Larger limits, and cases where the lender examines the balance sheet in detail'] },
        { cells: ['Working capital requirement', `${T.needPct}% of projected annual sales`, 'Current assets less creditors and other dues'] },
        { cells: ['Margin money', `${T.marginPct}% of projected annual sales`, `${M.marginPct}% of current assets, from long-term funds`] },
        { cells: ['Bank finance', `${lendPct}% of projected annual sales`, 'The requirement less margin money'] },
        { cells: ['Resulting current ratio', 'Not fixed by the method', `At least ${CR.toFixed(2)}`] },
      ] },
      { id: 'worked', head: 'Both methods on one distributor', caption: `${sentence(CYCLE_NAME)}: the limit by both methods`,
        text: `The distributor projects sales of ${rs(c.sales)}. Its stock and debtors come to ${rs(w.currentAssets)}, and suppliers’ credit pays for ${rs(y.creditors)} of that.`,
        cols: ['Line (₹)', 'Turnover method', 'Second method'], rows: [
          { cells: ['Working capital requirement', fig(w.turnover.need), fig(w.second.gap)] },
          { cells: ['Less margin money', fig(w.turnover.margin), fig(w.second.margin)] },
          { cells: ['Limit', fig(w.turnover.limit), fig(w.second.limit)], kind: 'total' },
          { cells: ['Current ratio, limit fully drawn', ratio(t, CR), ratio(s)] },
        ], note: `The turnover limit is ${rs(w.overGap)} more than the working capital gap of ${rs(w.second.gap)}. Fully drawn, it would take the current ratio below 1, so the bank also checks the second method and the monthly stock statement.`, see: { text: 'Cash credit limit, with your own net working capital', href: '/cma/cc-limit/' } },
    ],
    faqs: [
      { q: 'How is a working capital limit calculated for an MSME?', a: `On projected sales. The working capital requirement is taken as ${T.needPct}% of sales: the owner brings ${T.marginPct}% and the bank lends ${lendPct}%. Sales of ${rs(c.sales)} give a limit of ${rs(w.turnover.limit)}.` },
      { q: 'What is MPBF under the second method?', a: 'Maximum Permissible Bank Finance: the most a bank lends against current assets after creditors and the margin money are deducted.' },
      { q: 'How much margin money does cash credit need?', a: `${rs(w.turnover.margin)} by the turnover method in the distributor’s case, and ${rs(w.second.margin)} by the second. It comes from capital or long-term loans, never from another short-term loan.` },
      { q: 'What current ratio do banks ask for working capital?', a: `The second method leaves a current ratio of at least ${CR.toFixed(2)}. Many lenders accept a lower one for a small limit under the turnover method, and each sets its own floor.` },
    ],
    next: { head: 'The CMA data for a bank', text: 'Forms I to VI from your books: past and projected years, the working capital assessed by both methods, and the ratios.', cta: 'Open the CMA data', href: cmaHref(c.sales) },
    source: '',
  };
}

function property(): RulePage {
  const c = LAP_CASE, N = NORMS.lap, on = (over: Partial<typeof c>) => must(propertyLoanOn({ ...c, ...over }), 'the property case');
  const l = on({}), short = on({ years: LAP_YEARS[0] });
  if (!(l.fits && l.binds === 'property' && short.binds === 'income' && !short.fits)) throw new Error('/eligibility/loan-against-property/: the case no longer fits its text');
  const quick = on({ years: 10 });
  return {
    path: '/eligibility/loan-against-property/',
    answer: `A loan against property has two ceilings, one set by the property and one by your income, and the lender gives the lower amount. On the property, lenders commonly finance ${N.ltvFrom}% to ${N.ltvTo}% of its market price. They keep this gap so that the property still covers the loan if prices fall or it has to be sold quickly.\n\nOn income, the new EMI and your existing EMIs must together stay within a set share of net monthly income (FOIR), because EMIs are paid from income, not from the property. This is why a valuable property cannot make up for a low income. A longer tenure lowers the EMI and so raises the income limit, but you pay interest for more years.`,
    calc: 'Loan against property EMI calculator',
    live: 'Change any figure. The EMI, the interest and both limits update live in your browser.',
    bench: {
      head: 'EMI and interest by tenure', on: String(c.years),
      text: `The same ${lakh(c.loan)} at ${c.ratePct}% over five tenures. A longer tenure lowers the EMI and raises the interest. Tap a row to load it above.`,
      table: { caption: `A loan of ${lakh(c.loan)} against property at ${c.ratePct}%, by tenure`, head: ['Tenure (years)', 'EMI (₹)', 'Total interest (₹)', 'Maximum loan (₹)', 'Income limit (₹)'], rows: LAP_YEARS.map((years) => {
        const r = on({ years });
        return { cells: [String(years), fig(r.emi), fig(r.interest), fig(r.largest), fig(r.carries)], snap: { key: String(years), set: { ...c, years } } };
      }) },
    },
    tables: [
      { id: 'rates', head: 'EMI by interest rate and tenure', caption: `EMI on ${lakh(c.loan)} by interest rate and tenure`, text: 'For another amount, change the loan in the calculator.',
        cols: ['Interest rate (%)', '5 years (₹)', '10 years (₹)', '15 years (₹)'], rows: LAP_RATES.map((r) => ({ cells: [String(r), ...[5, 10, 15].map((y) => fig(emi(c.loan, r, y * 12)))] })) },
      { id: 'levels', head: 'The limits lenders commonly set', caption: 'Limits commonly set on a loan against property', words: true, cols: ['Limit', 'Commonly set', 'Purpose', 'In the example'], rows: [
        { cells: ['Loan to value (LTV)', `${N.ltvFrom}% to ${N.ltvTo}% of market value`, 'Protects the lender if the property sells for less', `${c.ltvPct}% of ${rs(c.value)} = ${rs(l.cap)}`] },
        { cells: ['Income for EMIs (FOIR)', 'Each lender’s own share of net income', 'Keeps enough of the month’s income for the household', `${c.foirPct}% of ${rs(c.income)} less ${rs(c.running)} = ${rs(l.room)} per month`] },
        { cells: ['Tenure', `Up to ${N.years} years`, 'A longer one lowers the EMI, so the income supports a larger loan', `${c.years} years`] },
      ], note: 'A lender’s valuer sets the market value, and it can come in below the price an owner expects.' },
    ],
    faqs: [
      { q: 'How is the EMI on a loan against property calculated?', a: `By the reducing balance: EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1), where P is the loan, r the monthly rate and n the months. ${lakh(c.loan)} at ${c.ratePct}% over ${c.years} years is ${rs(l.emi)} per month, rounded up to the next rupee.` },
      { q: 'How much loan can I get against my property?', a: `The lower of two figures: the lender’s share of the property’s value, and the loan your income can repay after existing EMIs. In the example the property allows ${rs(l.cap)} and the income ${rs(l.carries)}, so the property limit applies.` },
      { q: 'Is a shorter tenure better for a loan against property?', a: `It costs less. Over 10 years in place of ${c.years}, the example pays ${rs(l.interest - quick.interest)} less interest, and its EMI rises by ${rs(quick.emi - l.emi)} per month.` },
      { q: 'Which income counts for a business owner?', a: 'Commonly the profit in the income tax return, after tax, with depreciation added back. Some lenders average the last two or three years.' },
    ],
    next: { head: 'Full eligibility report', text: 'Add a co-applicant, more than one income and each existing loan, and download the eligibility report in PDF.', cta: 'Open the eligibility calculator', href: '/eligibility/' },
    source: `${NORMS_VARY} The ${c.foirPct}% FOIR is this page’s own assumption, and you can change it in the calculator.`,
  };
}

let made: RulePage[] | undefined;
/** The four pages, built once a build. */
export const rulePages = (): RulePage[] => (made ??= [iscr(), workingCapital(), property(), grossAndNet(), ...schemePages(), prepayment(), averageOrLowest(), bySalary(), breakEven()]);
export const rulePage = (path: string): RulePage | undefined => rulePages().find((p) => p.path === path);
