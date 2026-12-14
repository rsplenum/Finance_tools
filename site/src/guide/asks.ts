/**
 * What each step of a tool asks, and why, shown under the walk on the tool's own page (Rahul, 14-12-2026: "the space
 * below the step by step journey should explain the things being asked. The links are cluttering the page"). Each entry
 * covers one or more steps by id, so a new step with no words here fails `tests/asks.test.ts`. The guide pages are
 * linked inside the sentence they belong to: every guide of the hub is linked from its explainer, which keeps the
 * thin check's test 4 (a hub links each guide) and gives search engines a link with words around it. No figure here:
 * the guides carry the engine's figures (rule 12).
 */
import { dscrGuides } from './dscr-guides';
import { guidesUnder, pathOf } from './report-guides';

/** A run of words, or a link inside the sentence. */
export type Part = string | { href: string; text: string };
export interface Ask { name: string; steps: readonly string[]; body: Part[] }
export interface Asks { title: string; lead: string; items: Ask[] }

const dscr = (slug: string, text: string) => {
  if (!dscrGuides().some((g) => g.slug === slug)) throw new Error(`asks: no DSCR guide ${slug}`);
  return { href: `/dscr/${slug}/`, text };
};
const guide = (hub: 'report' | 'schedule', slug: string, text: string) => {
  const g = guidesUnder(hub).find((x) => x.slug === slug);
  if (!g) throw new Error(`asks: no ${hub} guide ${slug}`);
  return { href: pathOf(g), text };
};

export const DSCR_ASKS: Asks = {
  title: 'What each step asks for',
  lead: 'Only what your loan’s DSCR needs, in the order a lender reads it.',
  items: [
    { name: 'Who borrows', steps: ['who'], body: ['A person, a firm or a company. Each pays tax its own way, and the tax comes out of the same cash that repays the loan.'] },
    { name: 'Your audited accounts', steps: ['fy', 'sizing', 'pl', 'lb', 'ahead'], body: [
      'A business already running starts from its latest audited year. From the profit and loss account: profit before tax, the tax and depreciation. From the loan statements: the interest and principal paid that year. These are the parts of the ratio, as ',
      dscr('formula', 'how DSCR is calculated'), ' shows on one engineering unit. Interest on term loans and on other borrowing are asked apart, because ',
      dscr('term-loan', 'not every reading of a term loan’s DSCR counts both'), '. The years ahead grow from this one, and some lenders test the last three audited years too.'] },
    { name: 'Your plan', steps: ['plan', 'growth'], body: [
      'A new business has no accounts yet, so it gives its plan: the first year’s profit before interest, depreciation and tax, and how much sales grow each year after it. ',
      dscr('project-report', 'DSCR for a new business'), ' works one firm through.'] },
    { name: 'Loans running', steps: ['running'], body: ['Each term loan you already repay, one card each, from its statement. Their instalments come out of the same cash as the new loan’s, so the DSCR counts them too.'] },
    { name: 'The new loan', steps: ['loan', 'repay'], body: [
      'The amount, the rate and the years, as the bank’s letter has them, then the month it is drawn and how it is repaid. Lenders read the answer against a target; ',
      dscr('benchmark', 'what DSCR banks look for'), ' has the usual one. Professional also takes the lender’s own target and which interest it adds back, as in ',
      dscr('gross-and-net', 'gross and net DSCR'), '.'] },
    { name: 'What you get', steps: [], body: [
      'The DSCR for each year of the loan, its average and its lowest year; lenders read ', dscr('average-or-lowest', 'the average and the lowest year together'),
      '. Beside it sits the interest cover, which asks a narrower question: ', dscr('iscr', 'how ISCR differs from DSCR'), '. The statement downloads for the lender, and ',
      dscr('excel', 'the same sums in Excel'), ' take five formulas.'] },
  ],
};

export const REPORT_ASKS: Asks = {
  title: 'What each step asks for',
  lead: 'A step only when your answers call for it, in the order a bank reads a report.',
  items: [
    { name: 'The project', steps: ['project', 'kind'], body: ['Whether it starts a new business or grows one you already run, and what the business does: making goods, a service, buying and selling, or your own skill. These decide the costs asked next.'] },
    { name: 'Who borrows', steps: ['who'], body: ['A person, a firm or a company. The tax on the profit depends on it, and so does the cash left to repay.'] },
    { name: 'A scheme', steps: ['scheme', 'pmegp', 'pmfme'], body: [
      'A government scheme changes your own share, the subsidy and what backs the loan. Under PMEGP the report asks your category and where the unit is, as ',
      guide('report', 'pmegp', 'a PMEGP plate unit'), ' shows, and ', guide('report', 'pmegp/list', 'the PMEGP project list'),
      ' says which businesses fit. Mudra sets its level by the loan, worked for ', guide('report', 'mudra', 'a tailoring shop'),
      '. PMFME, for food units, asks your district and its product under ', guide('report', 'odop', 'One District One Product'),
      '; ', guide('report', 'pmfme', 'a mango pulp unit'), ' shows its grant.'] },
    { name: 'The cost', steps: ['cost'], body: [
      'Each head of the setup cost from the quotes you have, such as the building and the machines; leave a head empty if there is none. The margin for working capital is added for you. ',
      guide('report', 'msme-loan', 'An MSME loan for a box plant'), ' shows a cost and how it is met.'] },
    { name: 'The loan and what backs it', steps: ['loan', 'security'], body: ['How much you borrow and at what rate; you bring in the rest of the cost. Then what backs the loan beyond the project’s own assets. A Mudra loan skips this.'] },
    { name: 'Working capital', steps: ['wc'], body: ['The money held in stock and in what buyers owe you while you wait to be paid. The bank funds part of it as a limit; your share is the margin.'] },
    { name: 'Sales and running costs', steps: ['sales', 'costs'], body: ['One line for each product or service: how many a month and the price of each, or sales you type with their growth. Then what it costs to run: materials as a share of sales, and the overheads each month.'] },
    { name: 'Your report', steps: ['check'], body: [
      'Cost and finance, projected profit and loss, balance sheet and cash flow, the DSCR and the break-even, set out as banks ask for them. ',
      { href: '/project-report/specimen/', text: 'A specimen project report for a bank loan' }, ' shows the format.'] },
  ],
};

export const SCHEDULE_ASKS: Asks = {
  title: 'What each step asks for',
  lead: 'The loan as the bank’s letter has it, and nothing the way you repay does not need.',
  items: [
    { name: 'How it is repaid', steps: ['kind'], body: ['EMI, equal principal, stepped, tiered, staggered, balloon, bullet or as negotiated with the bank. The way you pick decides what else is asked.'] },
    { name: 'The loan and its tenure', steps: ['loan', 'long'], body: [
      'The amount as drawn and its rate a year, then the whole tenure with any holiday inside it: the months before the first instalment. ',
      guide('schedule', 'term-loan-emi', 'A term loan for one machine'), ' is worked month by month.'] },
    { name: 'Instalments', steps: ['instalments'], body: ['How often they fall due, how the figures are rounded, and any lump sum paid or rate changed along the way.'] },
    { name: 'Its own terms', steps: ['own'], body: ['Only for a stepped, tiered, staggered, balloon or negotiated loan: the yearly step, the tiers, each year’s share, the last payment or the agreed runs.'] },
    { name: 'Your schedule', steps: ['answer'], body: ['Every instalment, month by month and year by year: the interest and principal in it and the balance left, ready to download for the bank.'] },
  ],
};
