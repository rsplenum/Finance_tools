/**
 * The report's Simple walk (UX1c-report, ledger UX-3.1 and UX-2.3): the questions Simple asks, one a screen on the shared
 * `worked/Ask.tsx`, as the DSCR, the estimate and the CMA ask theirs. The same answers the builder's boxes hold, in the
 * order of `answers.ts` (the business, the cost, the loan, sales and costs); the case's early choices decide what is
 * asked (FLOW1, `choices.ts`): a scheme's own questions only under it, the collateral only with property, the limit only
 * when typed. Nothing is worked out here: each answer is written as typed, tidied, for the engine to read.
 */
import {
  HEADS, PMEGP_SHED, ACTIVITY_CHOICES, AREA_CHOICES, BORROWER_CHOICES, CATEGORY_CHOICES, COLLATERAL_HINT, SCHEME_CHOICES, SECURITY_CHOICES, WC_CHOICES, KIND_CHOICES, PURPOSE_CHOICES, simpleCostOf, costLabel, withPurpose,
  amountOf, headsSum, holidayAssumed, plainOf, tidyAmount, wcByOf, withProperty, type ReportState,
} from './model';
import { parseMonth } from '../../../engine/parse';
import { fitted, ruledOut } from './choices';
import { SHARED } from '../words';
import { W } from './words';

/** The builder's steps the walk asks (the write-up and the check follow it on the builder). */
export type WalkStep = 'business' | 'cost' | 'loan' | 'sales';
type Facts = ReportState['doc'];

export interface WalkQ {
  /** The question's own id; `field` is the builder box (or the first of a group) it fills, as `answers.ts` names it. */
  id: string; field: string; step: WalkStep;
  /** Its short name, for "Now: X, then 8 more questions". */
  name: string;
  question: string; hint: string;
  kind: 'text' | 'amount' | 'number' | 'month' | 'choice' | 'card';
  unit?: string;
  choices?: { value: string; label: string; hint?: string }[];
  /** The answer as it stands, in the box's words. */
  value: string;
  /** Writes an answer, building on the latest state. */
  set?: (x: ReportState, t: string) => ReportState;
}

const fact = (id: keyof Facts, name: string, question: string, hint = ''): WalkQ => ({
  id: `rep-${id}`, field: `fld-rep-${id}`, step: 'business', name, question, hint, kind: 'text', value: '',
  set: (x, t) => ({ ...x, doc: { ...x.doc, [id]: t.trim() } }),
});

/** The walk for this case, in order. */
export function walkOf(s: ReportState): WalkQ[] {
  const fs = fitted(s), out = ruledOut(s), q: WalkQ[] = [];
  const add = (x: WalkQ) => q.push(x);
  // The business: who it is, for the cover; who borrows, for the tax.
  add({ ...fact('name', 'Name', 'What is the business called?'), value: s.doc.name });
  add({ ...fact('activity', 'What it does', 'What does the business do?', 'Like “Manufacture of corrugated boxes”.'), value: s.doc.activity });
  add({ ...fact('address', 'Address', 'Where is the business?', 'Its address, as it will print on the cover.'), value: s.doc.address });
  add({ ...fact('lender', 'Lender', 'Which lender is the report for?', SHARED.lender), value: s.doc.lender });
  add({ ...fact('preparedBy', 'Prepared by', 'Who is preparing the report?', SHARED.preparedBy), value: s.doc.preparedBy });
  add({ id: 'borrower', field: 'fld-borrower', step: 'business', name: 'Borrower', question: 'Who is the borrower?', hint: 'It sets the tax.', kind: 'choice',
    choices: BORROWER_CHOICES, value: s.borrower ?? '', set: (x, borrower) => ({ ...x, borrower }) });
  // DRAW (D-POL-52): a proprietor lives on what they take from the business; it comes out of the cash before the loan.
  if (s.borrower === 'proprietor') add({ id: 'drawings', field: 'fld-drawings', step: 'business', name: 'Drawings', question: 'What do you take from the business a month to live on?',
    hint: '0 if none. It comes out of the business’s cash before the loan is paid.', kind: 'amount', unit: '₹', value: s.drawings ?? '', set: (x, drawings) => ({ ...x, drawings }) });
  // Why the report, and what kind of business (UX-8.3): they decide the questions after them. Growing a running business
  // asks today's sales beside the new line; the kind sets which costs are asked and PMEGP's kind of unit.
  add({ id: 'purpose', field: 'fld-purpose', step: 'business', name: 'The report is to', question: 'What is the report for?', hint: 'It decides what we ask next.', kind: 'choice',
    choices: PURPOSE_CHOICES, value: s.purpose ?? '',
    set: (x, t) => withPurpose(x, t as NonNullable<ReportState['purpose']>) });
  add({ id: 'kind', field: 'fld-kind', step: 'business', name: 'Kind of business', question: 'What kind of business is it?', hint: 'A shop is not asked about machines, nor a workshop about counters.', kind: 'choice',
    choices: KIND_CHOICES, value: s.kind ?? '', set: (x, kind) => ({ ...x, kind: kind as ReportState['kind'] }) });
  // The cost: Simple's heads for this kind of business, each its own question.
  HEADS.filter((h) => simpleCostOf(s).includes(h.id)).forEach((h, k) => add({ id: `cost-${h.id}`, field: `fld-cost-${h.id}`, step: 'cost', name: h.label,
    question: `${costLabel(s, h)}: what will it cost?`, hint: h.id === 'building' && fs.scheme === 'pmegp' ? PMEGP_SHED : k === 0 ? W.cost : '', kind: 'amount', unit: '₹', value: s.cost[h.id],
    set: (x, t) => ({ ...x, cost: { ...x.cost, [h.id]: t } }) }));
  // The loan: a scheme first, its own questions under it.
  add({ id: 'scheme', field: 'fld-scheme', step: 'loan', name: 'Scheme', question: 'Is the loan under a government scheme?', hint: out.has('scheme:pmegp') ? W.noPmegp : '',
    kind: 'choice', choices: out.has('scheme:pmegp') ? SCHEME_CHOICES.filter((o) => o.value !== 'pmegp') : SCHEME_CHOICES, value: fs.scheme ?? '', set: (x, scheme) => ({ ...x, scheme: scheme as ReportState['scheme'] }) });
  const kindSaysUnit = s.kind === 'making' || s.kind === 'service';
  if (fs.scheme === 'pmegp') {
    add({ id: 'category', field: 'fld-category', step: 'loan', name: 'Category', question: 'The borrower’s category', hint: 'It sets the margin money PMEGP gives.', kind: 'choice',
      choices: CATEGORY_CHOICES, value: s.category ?? '', set: (x, category) => ({ ...x, category: category as ReportState['category'] }) });
    add({ id: 'area', field: 'fld-area', step: 'loan', name: 'Where', question: 'Where is the unit?', hint: '', kind: 'choice',
      choices: AREA_CHOICES, value: s.area ?? '', set: (x, area) => ({ ...x, area: area as ReportState['area'] }) });
    if (!kindSaysUnit) add({ id: 'activity', field: 'fld-activity', step: 'loan', name: 'Kind of unit', question: 'What does the unit do?', hint: '', kind: 'choice',
      choices: ACTIVITY_CHOICES, value: s.activity ?? '', set: (x, activity) => ({ ...x, activity: activity as ReportState['activity'] }) });
    add({ id: 'pmegp', field: 'fld-pmegp-confirmed', step: 'loan', name: 'PMEGP’s conditions', question: 'Does each of PMEGP’s conditions hold?', hint: 'PMEGP finances the project only if each holds.', kind: 'card', value: '' });
  }
  add({ id: 'amount', field: 'fld-tl-amount', step: 'loan', name: 'Term loan', question: 'How much term loan will you ask for?', hint: 'The promoters bring in the rest of the cost.', kind: 'amount', unit: '₹',
    value: s.loan.amount, set: (x, amount) => ({ ...x, loan: { ...x.loan, amount } }) });
  add({ id: 'rate', field: 'fld-tl-rate', step: 'loan', name: 'Interest rate', question: 'At what interest rate?', hint: 'A year, as the lender quotes it.', kind: 'number', unit: '%',
    value: s.loan.ratePct, set: (x, ratePct) => ({ ...x, loan: { ...x.loan, ratePct } }) });
  const held = holidayAssumed(s);
  add({ id: 'holiday', field: 'fld-tl-moratorium', step: 'loan', name: 'Holiday', question: 'How long a holiday before the first instalment?',
    hint: `Interest only; no instalments.${held ? ` Left empty, ${held} months: until the first sales.` : ' Left empty, until the first sales.'}`, kind: 'number', unit: 'months',
    value: s.loan.moratoriumMonths, set: (x, moratoriumMonths) => ({ ...x, loan: { ...x.loan, moratoriumMonths } }) });
  add({ id: 'years', field: 'fld-years', step: 'loan', name: 'Years to repay', question: 'Over how many years is it repaid after the holiday?', hint: '', kind: 'number', unit: 'years',
    value: s.years ?? '', set: (x, years) => ({ ...x, years }) });
  if (s.scheme !== 'mudra') add({ id: 'security', field: 'fld-security', step: 'loan', name: 'What backs it', question: 'What backs the loan besides the project’s own assets?', hint: '', kind: 'choice',
    choices: SECURITY_CHOICES, value: s.security ?? '', set: (x, security) => ({ ...x, security: security as ReportState['security'] }) });
  if (s.scheme !== 'mudra' && withProperty(s)) add({ id: 'collateral', field: 'fld-collateral', step: 'loan', name: 'Collateral', question: 'What is the property’s market value?', hint: COLLATERAL_HINT,
    kind: 'amount', unit: '₹', value: s.collateral, set: (x, collateral) => ({ ...x, collateral }) });
  add({ id: 'wcBy', field: 'fld-wcBy', step: 'loan', name: 'Working capital', question: 'A working-capital limit (cash credit)?', hint: 'Worked out, it is the lower of what the stock and the sales on credit carry.', kind: 'choice',
    choices: WC_CHOICES, value: wcByOf(s) ?? '', set: (x, wcBy) => ({ ...x, wcBy: wcBy as ReportState['wcBy'] }) });
  if (wcByOf(s) === 'typed') add({ id: 'wcLimit', field: 'fld-wcLimit', step: 'loan', name: 'Limit asked', question: 'What limit will you ask for?', hint: '', kind: 'amount', unit: '₹',
    value: s.wcLimit, set: (x, wcLimit) => ({ ...x, wcLimit }) });
  // Sales and costs: a running business's sales today first, then each product on its own card, then when the sales start
  // and what they cost.
  if (s.salesBy === 'expansion') {
    add({ id: 'sales', field: 'fld-sales', step: 'sales', name: 'Today’s sales', question: 'What does the business sell in a year now?', hint: 'Without the new line: last year’s sales from the books.', kind: 'amount', unit: '₹',
      value: s.sales, set: (x, sales) => ({ ...x, sales }) });
    add({ id: 'salesGrowth', field: 'fld-salesGrowth', step: 'sales', name: 'Their growth', question: 'By how much do they grow a year?', hint: 'Today’s sales alone, as the last few years show.', kind: 'number', unit: '%',
      value: s.salesGrowth, set: (x, salesGrowth) => ({ ...x, salesGrowth }) });
  }
  if (s.salesBy !== 'typed') s.products.forEach((p, k) => add({ id: `product-${k}`, field: `fld-product-${k}`, step: 'sales', name: p.name.trim() || (s.products.length > 1 ? `Product ${k + 1}` : 'What it sells'),
    question: s.products.length > 1 ? `${s.salesBy === 'expansion' ? 'The new line: product' : 'Product'} or service ${k + 1}` : s.salesBy === 'expansion' ? 'What will the new line sell?' : 'What does it sell?', hint: 'How many a month at full running, and the price: they add up to the sales.', kind: 'card', value: '' }));
  add({ id: 'sellFrom', field: 'fld-sellFrom', step: 'sales', name: 'First sales', question: 'When will you start selling?', hint: W.holiday, kind: 'month',
    value: s.sellFrom ?? '', set: (x, sellFrom) => ({ ...x, sellFrom }) });
  if (!headsSum(s, 'variable')) add({ id: 'variable', field: 'fld-variablePct', step: 'sales', name: 'Variable costs', question: 'Materials and other variable costs: what share of sales?', hint: '', kind: 'number', unit: '%',
    value: s.variablePct, set: (x, variablePct) => ({ ...x, variablePct }) });
  if (!headsSum(s, 'fixed')) add({ id: 'fixed', field: 'fld-fixedMonth', step: 'sales', name: 'Fixed costs', question: 'Fixed costs a month?', hint: 'Salaries, rent and other overheads.', kind: 'amount', unit: '₹',
    value: s.fixedMonth ?? '', set: (x, fixedMonth) => ({ ...x, fixedMonth }) });
  return q;
}

/** What is wrong with a typed answer, in the box's words; empty passes (it stays to give, listed as needed). */
export function problemOf(w: WalkQ, t: string): string | undefined {
  if (!t.trim()) return undefined;
  if (w.kind === 'amount') return amountOf(t) === undefined ? 'Not understood. Type 10,00,000 or 10 L.' : undefined;
  if (w.kind === 'number') return plainOf(t) === undefined ? 'Not understood. Type a number, like 10.' : undefined;
  if (w.kind === 'month') return parseMonth(t) ? undefined : 'Not understood. Type the month and year, like 03-2027.';
  return undefined;
}

/** The answer as the state keeps it: an amount tidied as the boxes tidy it; else as typed, trimmed. */
export const keptOf = (w: WalkQ, t: string) => (w.kind === 'amount' && t.trim() ? tidyAmount(t.trim()) : t.trim());

/** The walk's question that holds a row of the answers (`answers.ts` names each by its box), if the walk asks it. */
export const walkAt = (walk: WalkQ[], id: string) => walk.findIndex((w) => id === w.field || id.startsWith(`${w.field}-`));
