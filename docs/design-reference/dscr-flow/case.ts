/**
 * The DSCR reference's glue (Rahul, 07-12-2026: collect in order of value, organise, analyse, then play): the answers as
 * typed, the questions each answer leaves to ask, and the one way they become the engine's case. Every figure the page
 * shows comes from the site's own model over the engine (`previewOf`, `preview`), never from here (CLAUDE.md 12).
 */
import {
  blankCase, booksOf, previewOf, readingOf, writeAhead, writeBooks, writeFact, writeLoans, writeRepayment, writeSizing, writeYears,
  type LoanCard, type Reading,
} from '../../../site/src/dscr/worked.ts';
import { amountOf, latestChoices, numberOf, preview, withTaxRate, type Preview, type State } from '../../../site/src/dscr/model.ts';
import { MACHINE } from '../../../site/src/dscr/examples.ts';

export type Who = 'proprietor' | 'firm' | 'company';
export type Running = 'none' | 'term' | 'cc' | 'both';
export type Way = 'emi' | 'monthly' | 'quarterly';
export type HolidayWay = 'paid' | 'added' | 'lump';

export interface Answers {
  amount: string; rate: string; years: string;
  who?: Who;
  /** The latest audited year, or 'new' for a business with no audited accounts yet. */
  books?: string;
  running?: Running;
  pbt: string; tax: string; depreciation: string; interestTL: string; principalTL: string; interestOther: string;
  /** A new business: profit before interest, depreciation and tax this year, from its plan. */
  profit: string;
  growth: string;
  loans: LoanCard[];
  /** Professional: each starts as the engine's stated assumption (engine/data/defaults.json through `blankCase`). */
  holiday: string; holidayInterest?: HolidayWay; disbursed: string; way: Way;
  targetAverage: string; targetMinimum: string; taxPct: string; drawings: string; wc: 'sales' | 'same';
}

export const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

/** The assumptions a Professional sees filled in, read from the engine's own starting case, never typed here. */
export function assumedAnswers(month: string): Pick<Answers, 'holiday' | 'disbursed' | 'way' | 'targetAverage' | 'targetMinimum' | 'taxPct' | 'drawings' | 'wc'> {
  const s = blankCase(month).s;
  return {
    holiday: s.loan.moratoriumMonths || '0', disbursed: s.loan.disbursed, way: (s.loan.repayment as Way) ?? 'emi',
    targetAverage: s.target.average, targetMinimum: s.target.minimum, taxPct: '', drawings: '', wc: 'sales',
  };
}

export const blankAnswers = (month: string): Answers => ({
  amount: '', rate: '', years: '', pbt: '', tax: '', depreciation: '', interestTL: '', principalTL: '', interestOther: '',
  profit: '', growth: '', loans: [], ...assumedAnswers(month),
});

/** Kiran Precision Works, the site's own fictional machine-loan case (site/src/dscr/examples.ts), as answers. */
export function exampleAnswers(month: string): Answers {
  const x = MACHINE;
  return {
    ...blankAnswers(month), amount: x.amount, rate: x.rate, years: x.years, who: x.who as Who, books: x.fy, running: 'both',
    pbt: x.books.pbt, tax: x.books.tax, depreciation: x.books.depreciation, interestTL: x.books.interestTL,
    principalTL: x.books.principalTL, interestOther: x.books.interestOther, growth: x.growth, loans: x.loans.map((l) => ({ ...l })),
  };
}

export const hasTerm = (a: Answers) => a.running === 'term' || a.running === 'both';
export const hasCc = (a: Answers) => a.running === 'cc' || a.running === 'both';
export const isNew = (a: Answers) => a.books === 'new';

/** The answers as the engine's case, through the site's own writers, so this page and the site can never disagree. */
export function toState(a: Answers, month: string): State {
  let s = blankCase(month).s;
  if (a.who) s = writeFact(s, 'borrower', a.who);
  if (a.books) s = writeFact(s, 'fy', a.books);
  if (a.books && !isNew(a)) {
    s = writeSizing(s, { on: false, value: '', ltvPct: '' });
    const b = booksOf(s);
    b.years[0] = {
      pbt: a.pbt, tax: a.tax, depreciation: a.depreciation,
      interestTL: hasTerm(a) ? a.interestTL : '0', principalTL: hasTerm(a) ? a.principalTL : '0', interestOther: hasCc(a) ? a.interestOther : '0',
    };
    s = writeBooks(s, b);
    s = writeAhead(s, { by: 'growth', estimate: '', growth: a.growth });
  } else if (isNew(a)) {
    if (a.profit.trim()) s = writeFact(s, 'profit', a.profit);
    s = writeFact(s, 'growth', a.growth);
    s = writeFact(s, 'interest', hasCc(a) ? a.interestOther : '');
    s = writeFact(s, 'depreciation', a.depreciation);
  }
  if (a.running) s = writeLoans(s, hasTerm(a) ? a.loans : []);
  s = writeFact(s, 'amount', a.amount);
  s = writeFact(s, 'rate', a.rate);
  const h = numberOf(a.holiday) ?? 0;
  s = writeYears(s, { years: a.years, holiday: a.holiday || '0', ...(h > 0 && a.holidayInterest ? { holidayInterest: a.holidayInterest } : {}) });
  s = writeRepayment(s, { disbursed: a.disbursed, repayment: a.way });
  s = { ...s, target: { average: a.targetAverage, minimum: a.targetMinimum } };
  if (a.taxPct.trim()) s = withTaxRate(s, a.taxPct.replace(/%\s*$/, '').trim());
  if (a.who === 'proprietor' && a.drawings.trim()) s = { ...s, drawings: a.drawings };
  if (hasCc(a) && a.wc === 'same') s = { ...s, modes: { ...s.modes, interestOther: 'same' } };
  return s;
}

export interface Worked { s: State; p: Preview; reading: Reading }
export function work(a: Answers, month: string): Worked {
  const s = toState(a, month), p = previewOf(s);
  return { s, p, reading: readingOf({ s, mine: [] }, p) };
}

/** The light reading a lever needs while it is dragged: the EMI, the average and the lowest year, the engine's own. */
export interface Light { emi?: string; average?: number; lowest?: number; lowestFy?: string; meets?: boolean; needs: boolean }
export function light(a: Answers, month: string, profitPct?: number): Light {
  try {
    const p = preview(toState(a, month), { light: true, ...(profitPct ? { profitPct } : {}) });
    const st = p.scenario;
    return {
      emi: p.loanLine?.instalment, average: st?.average, lowest: st?.minimum?.dscr, lowestFy: st?.minimum?.fy,
      meets: p.verdict?.meets, needs: !!(p.needs.length || p.blocked),
    };
  } catch { return { needs: true }; }
}

// ---- What to ask next: each answer decides what is left, what is assumed, what never comes up ----

export type FieldKind = 'amount' | 'pct' | 'years' | 'months' | 'month' | 'text';
export interface Field { key: keyof Answers; label: string; hint?: string; kind: FieldKind; optional?: boolean; pro?: boolean }
export interface Choice<T extends string = string> { id: T; label: string; sub?: string }
export interface Step {
  id: string; title: string; why: string;
  fields?: Field[];
  choose?: { key: 'who' | 'books' | 'running'; choices: Choice[] };
  /** Running term loans, one card each. */
  cards?: boolean;
  /** Only in Professional: shown filled with the engine's assumption. */
  extra?: Field[];
  extraChoose?: { key: 'way' | 'holidayInterest' | 'wc'; label: string; choices: Choice[]; when?: (a: Answers) => boolean }[];
}

const WHO: Choice<Who>[] = [
  { id: 'proprietor', label: 'A proprietor', sub: 'One person, in their own name' },
  { id: 'firm', label: 'A partnership firm or LLP', sub: 'Taxed at 30% on its profit' },
  { id: 'company', label: 'A company', sub: 'On the concessional rate' },
];
const RUNNING: Choice<Running>[] = [
  { id: 'none', label: 'No loans', sub: 'Nothing to repay today' },
  { id: 'term', label: 'Term loans', sub: 'A machine, a vehicle, a building' },
  { id: 'cc', label: 'Cash credit or overdraft', sub: 'A working-capital limit' },
  { id: 'both', label: 'Both', sub: 'Term loans and a limit' },
];
const WAYS: Choice<Way>[] = [
  { id: 'emi', label: 'EMI', sub: 'The same each month' },
  { id: 'monthly', label: 'Equal principal, monthly', sub: 'Interest on the balance' },
  { id: 'quarterly', label: 'Equal principal, quarterly', sub: 'Four instalments a year' },
];
const HOLIDAY_WAYS: Choice<HolidayWay>[] = [
  { id: 'paid', label: 'Paid each month' }, { id: 'added', label: 'Added to the loan' }, { id: 'lump', label: 'Paid in one sum at its end' },
];

export function stepsOf(a: Answers, pro: boolean, month: string): Step[] {
  const fy = !isNew(a) && a.books ? a.books : undefined;
  const years = latestChoices(month);
  const steps: Step[] = [
    {
      id: 'loan', title: 'The loan you want', why: 'It sets how many years the business must carry, so it comes first.',
      fields: [
        { key: 'amount', label: 'Amount', hint: 'Type 24 L, 1.2 Cr or 24,00,000', kind: 'amount' },
        { key: 'rate', label: 'Interest rate', hint: 'A year, from the quote', kind: 'pct' },
        { key: 'years', label: 'Term', hint: 'Years, counting any holiday', kind: 'years' },
      ],
      extra: [
        { key: 'holiday', label: 'Repayment holiday', hint: 'Months before the first instalment', kind: 'months', pro: true },
        { key: 'disbursed', label: 'First drawn', hint: 'The month the loan is paid out', kind: 'month', pro: true },
      ],
      extraChoose: [
        { key: 'holidayInterest', label: 'Interest in the holiday', choices: HOLIDAY_WAYS, when: (x) => (numberOf(x.holiday) ?? 0) > 0 },
        { key: 'way', label: 'How it is repaid', choices: WAYS },
      ],
    },
    {
      id: 'who', title: 'Who will borrow?', why: 'It sets the tax, and the tax sets the cash left to repay.',
      choose: { key: 'who', choices: WHO },
      extra: [
        { key: 'taxPct', label: 'Tax rate', hint: 'Leave empty to work it out by who borrows', kind: 'pct', optional: true, pro: true },
        ...(a.who === 'proprietor' ? [{ key: 'drawings' as const, label: 'Taken home a month', hint: 'Money the owner lives on', kind: 'amount' as const, optional: true, pro: true }] : []),
      ],
    },
    {
      id: 'books', title: 'Are the accounts audited?', why: 'Audited books are read as they stand; a new business is read from its plan.',
      choose: { key: 'books', choices: [...years.map((y) => ({ id: y, label: `Yes, up to FY ${y}`, sub: 'Read from the audited profit and loss' })), { id: 'new', label: 'No, it is a new business', sub: 'Read from this year’s plan' }] },
    },
    {
      id: 'running', title: 'Is it repaying any loans today?', why: 'Only the lines that apply are asked next; the rest are nil.',
      choose: { key: 'running', choices: RUNNING },
    },
  ];
  if (a.books && a.running) {
    const fields: Field[] = isNew(a)
      ? [
          { key: 'profit', label: 'Profit before interest, depreciation and tax', hint: 'This year, from the plan', kind: 'amount' },
          { key: 'depreciation', label: 'Depreciation', hint: 'Leave empty for none', kind: 'amount', optional: true },
          ...(hasCc(a) ? [{ key: 'interestOther' as const, label: 'Interest on the limit', hint: 'A year', kind: 'amount' as const }] : []),
        ]
      : [
          { key: 'pbt', label: 'Profit before tax', kind: 'amount' },
          { key: 'tax', label: 'Tax', kind: 'amount' },
          { key: 'depreciation', label: 'Depreciation', kind: 'amount' },
          ...(hasTerm(a) ? [
            { key: 'interestTL' as const, label: 'Interest on term loans', kind: 'amount' as const },
            { key: 'principalTL' as const, label: 'Term-loan principal repaid', kind: 'amount' as const },
          ] : []),
          ...(hasCc(a) ? [{ key: 'interestOther' as const, label: 'Interest on the limit', kind: 'amount' as const }] : []),
        ];
    steps.push({
      id: 'books-lines', title: isNew(a) ? 'This year, from the plan' : `From the profit and loss, FY ${fy}`,
      why: isNew(a) ? 'The years ahead grow from these.' : 'Each line as the audited statement shows it.',
      fields,
      ...(hasCc(a) ? { extraChoose: [{ key: 'wc' as const, label: 'Interest on the limit, years ahead', choices: [{ id: 'sales', label: 'Grows with sales' }, { id: 'same', label: 'Stays the same' }] }] } : {}),
    });
  }
  if (hasTerm(a)) steps.push({ id: 'cards', title: 'The term loans running', why: 'Each from its sanction letter, so its EMIs fall in the right years.', cards: true });
  steps.push({
    id: 'growth', title: 'How fast will profit grow?', why: 'Each year ahead grows from the last at this rate.',
    fields: [{ key: 'growth', label: 'Growth a year', hint: 'Type 8 for 8%; 0 for flat', kind: 'pct' }],
  });
  if (pro) steps.push({
    id: 'lender', title: 'The lender’s benchmarks', why: 'Each lender sets its own; these are the ones most often quoted.',
    extra: [
      { key: 'targetAverage', label: 'Average DSCR', kind: 'text', pro: true },
      { key: 'targetMinimum', label: 'Lowest year', kind: 'text', pro: true },
    ],
  });
  return steps;
}

/** Whether a box holds what it asks: the engine's own parser reads the amount and the numbers. */
export function fieldOk(f: Field, t: string): boolean {
  if (!t.trim()) return !!f.optional;
  if (f.kind === 'amount') { const n = amountOf(t); return n !== undefined && n >= 0; }
  if (f.kind === 'month') return /^\d{4}-\d{2}$/.test(t.trim());
  const n = numberOf(t);
  if (n === undefined) return false;
  if (f.kind === 'years') return n > 0 && n <= 30;
  if (f.kind === 'months') return Number.isInteger(n) && n >= 0 && n < 120;
  if (f.key === 'growth') return n > -100;
  return n >= 0;
}

export const cardOk = (c: LoanCard) => !!amountOf(c.amount) && (numberOf(c.rate) ?? -1) > 0 && /^\d{4}-\d{2}$/.test(c.taken) && (numberOf(c.tenure) ?? 0) > 0;

export function stepDone(st: Step, a: Answers, pro: boolean): boolean {
  if (st.choose && !a[st.choose.key]) return false;
  if (st.fields && !st.fields.every((f) => fieldOk(f, String(a[f.key] ?? '')))) return false;
  if (st.cards && (!a.loans.length || !a.loans.every(cardOk))) return false;
  if (pro) {
    if (st.extra && !st.extra.every((f) => fieldOk({ ...f, optional: f.optional }, String(a[f.key] ?? '')))) return false;
    if (st.extraChoose?.some((c) => (!c.when || c.when(a)) && !a[c.key])) return false;
  }
  return true;
}
