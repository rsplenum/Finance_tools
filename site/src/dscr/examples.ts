/**
 * The DSCR's worked examples (UX-8.5, Rahul 04-12-2026: "a machinery loan, a corporate entity buying a house, whatever
 * asset, whatever constitution. Worked out examples need better organization and more options"). Each case is fictional,
 * typed as a borrower would on its walk (the plan's for a new business, the books' for a running one), every question
 * answered, so the report and the paper show whole. Each is worked a second time by hand in tests/dscr-examples.test.ts
 * (Asha Traders in tests/dscr-worked.test.ts and tests/load-example.test.ts). No real firm, no bank's name, no PAN or GSTIN.
 */
import type { ExampleCase } from '../LoadExample';
import { EXAMPLE } from './words';
import {
  blankCase, booksOf, exampleLoaded, writeAhead, writeBooks, writeFact, writeLoans, writeRepayment, writeSizing, writeYears, AUDITED_WALK,
  type Case, type LoanCard, type SizingKey,
} from './worked';
import type { State } from './model';

/** A running business's case, typed on the books' walk: who, the latest audited year, no sizing, its books, the years ahead,
 * the loans running, then the new loan. */
export interface Running {
  who: string; fy: string; books: Record<SizingKey, string>; growth: string; loans: LoanCard[];
  amount: string; rate: string; years: string; holiday?: string; names: { borrower: string };
}
export function running(x: Running, month: string): Case {
  let s: State = blankCase(month).s;
  s = writeFact(s, 'borrower', x.who);
  s = writeFact(s, 'fy', x.fy);
  s = writeSizing(s, { on: false, value: '', ltvPct: '' });
  const b = booksOf(s);
  b.years[0] = { ...x.books };
  s = writeBooks(s, b);
  s = writeAhead(s, { by: 'growth', estimate: '', growth: x.growth });
  s = writeLoans(s, x.loans);
  s = writeFact(s, 'amount', x.amount);
  s = writeFact(s, 'rate', x.rate);
  s = writeYears(s, { years: x.years, holiday: x.holiday ?? '0', ...(x.holiday && x.holiday !== '0' ? { holidayInterest: 'paid' as const } : {}) });
  s = writeRepayment(s, { disbursed: month, repayment: 'emi' });
  return { s: { ...s, doc: { ...s.doc, borrower: x.names.borrower, lender: 'Any bank' } }, mine: [...AUDITED_WALK] };
}

/** Kiran Precision Works: a proprietor's engineering unit, running since 2019, buying a CNC machine. */
export const MACHINE: Running = {
  who: 'proprietor', fy: '2025-26',
  books: { pbt: '16,50,000', tax: '1,35,200', depreciation: '2,40,000', interestTL: '67,962', interestOther: '48,000', principalTL: '2,36,389' },
  growth: '8',
  loans: [{ amount: '10 L', rate: '10', taken: '2024-04', tenure: '48', holiday: '0', repayment: 'emi' }],
  amount: '24 L', rate: '9.5', years: '6', names: { borrower: 'Kiran Precision Works' },
};
/** Nirmala Clinics Private Limited: a company on the concessional rate, buying the floor its clinic now rents. */
export const OFFICE: Running = {
  who: 'company', fy: '2025-26',
  books: { pbt: '42,00,000', tax: '10,57,056', depreciation: '6,00,000', interestTL: '0', interestOther: '0', principalTL: '0' },
  growth: '6', loans: [],
  amount: '1.2 Cr', rate: '9', years: '10', names: { borrower: 'Nirmala Clinics Private Limited' },
};
/** Sharma Brothers: a partnership firm trading in hardware, with a cash credit and a van loan running, adding a godown. */
export const FIRM: Running = {
  who: 'firm', fy: '2025-26',
  books: { pbt: '18,00,000', tax: '5,61,600', depreciation: '1,50,000', interestTL: '60,533', interestOther: '2,20,000', principalTL: '1,38,747' },
  growth: '5',
  loans: [{ amount: '8 L', rate: '9', taken: '2024-10', tenure: '60', holiday: '0', repayment: 'emi' }],
  amount: '30 L', rate: '10.5', years: '7', names: { borrower: 'Sharma Brothers' },
};
/** Meher Print House (WS2): a partnership firm, no loans running, buying a printing press with a loan too large for its
 * profit, so the statement falls short in every full year it repays (tests/dscr-examples.test.ts works it by hand). */
export const PRESS: Running = {
  who: 'firm', fy: '2025-26',
  books: { pbt: '12,00,000', tax: '3,74,400', depreciation: '1,50,000', interestTL: '0', interestOther: '0', principalTL: '0' },
  growth: '5', loans: [],
  amount: '40 L', rate: '11', years: '5', names: { borrower: 'Meher Print House' },
};
/** Tarang Consulting LLP: a services LLP, no loans, fitting out a new office with a holiday of six months, interest paid. */
export const LLP: Running = {
  who: 'firm', fy: '2025-26',
  books: { pbt: '24,00,000', tax: '7,48,800', depreciation: '1,20,000', interestTL: '0', interestOther: '0', principalTL: '0' },
  growth: '10', loans: [],
  amount: '20 L', rate: '11', years: '5', holiday: '6', names: { borrower: 'Tarang Consulting LLP' },
};

const RUN_HINTS = {
  borrower: 'The borrower: an individual, a firm or a company. The tax rate depends on this.',
  fy: 'The latest year whose accounts are audited: the year on the audit report.',
  sizing: 'Lenders size some loans on the last three audited years. Not here: No.',
  books: 'Each line from the audited profit and loss account and its notes: the finance cost split into the term loans’ and the cash credit’s.',
  ahead: 'How much profit grows a year from here, from the business’s own plan. Type 8 for 8%.',
  emis: 'Each existing loan, one card each, from its sanction letter: the amount, the rate, the month of disbursement and the tenure in months.',
  amount: 'The loan amount, from the bank’s quote. Type 24 L or 24,00,000.',
  rate: 'The yearly rate on the bank’s quote. Type 9.5 for 9.5%.',
  years: 'The tenure on the quote, including any moratorium.',
  repayment: 'From the bank’s letter: the month of disbursement and the repayment method. Here, EMIs from this month.',
};

export interface DscrExample { case: ExampleCase; make: (month: string) => Case }

export const DSCR_EXAMPLES: DscrExample[] = [
  { case: { ...EXAMPLE, id: 'asha', group: 'A new business' }, make: exampleLoaded },
  {
    case: {
      id: 'machine', group: 'Buying an asset', name: 'Kiran Precision Works',
      line: 'A proprietor’s engineering unit, running, borrowing ₹24 lakh for a CNC machine',
      hints: {
        ...RUN_HINTS,
        borrower: 'A proprietor: one person runs the business in their own name, so the tax is that person’s, at the slab rates.',
        books: 'From the audited accounts of 2025-26: profit before tax, the tax, depreciation, the 2024 machine loan’s interest and principal, and the cash credit’s interest.',
        emis: 'The machine loan of 2024: ₹10 lakh at 10% over 48 months, from its sanction letter.',
      },
    },
    make: (m) => running(MACHINE, m),
  },
  {
    case: {
      id: 'office', group: 'Buying an asset', name: 'Nirmala Clinics',
      line: 'A private company buying the floor its clinic rents, ₹1.2 crore over 10 years',
      hints: {
        ...RUN_HINTS,
        borrower: 'A company: it pays the company rate, here the concessional one most small companies choose.',
        books: 'From the audited accounts of 2025-26: no loans yet, so no finance cost.',
        ahead: 'Six more patients a day, from the clinic’s own plan: 6% a year. Type 6.',
        emis: 'No existing loans: None.',
        amount: 'The loan against the floor, from the bank’s quote. Type 1.2 Cr.',
        rate: 'The yearly rate on the bank’s quote. Type 9 for 9%.',
      },
    },
    make: (m) => running(OFFICE, m),
  },
  {
    case: {
      id: 'firm', group: 'By type of borrower', name: 'Sharma Brothers',
      line: 'A partnership firm trading in hardware, with a cash credit and an existing loan, borrowing ₹30 lakh for a godown',
      hints: {
        ...RUN_HINTS,
        borrower: 'A partnership firm: it pays 30% and the cess on its profit.',
        books: 'From the audited accounts of 2025-26: the cash credit’s interest and the van loan’s, apart.',
        ahead: 'From the firm’s plan: 5% a year. Type 5.',
        emis: 'The van loan of October 2024: ₹8 lakh at 9% over 60 months, from its sanction letter.',
        amount: 'The loan for the godown, from the bank’s quote. Type 30 L.',
        rate: 'The yearly rate on the bank’s quote. Type 10.5 for 10.5%.',
      },
    },
    make: (m) => running(FIRM, m),
  },
  {
    case: {
      id: 'llp', group: 'By type of borrower', name: 'Tarang Consulting LLP',
      line: 'A services LLP borrowing ₹20 lakh to fit out an office, six months before the first EMI',
      hints: {
        ...RUN_HINTS,
        borrower: 'A limited liability partnership is taxed as a firm: pick “Partnership firm or LLP”.',
        books: 'From the audited accounts of 2025-26: no loans yet, so no finance cost.',
        ahead: 'From the LLP’s plan: 10% a year. Type 10.',
        emis: 'No existing loans: None.',
        amount: 'The loan for the fit-out, from the bank’s quote. Type 20 L.',
        rate: 'The yearly rate on the bank’s quote. Type 11 for 11%.',
        years: 'Five years on the quote, the six months’ moratorium inside them; its interest is paid each month.',
      },
    },
    make: (m) => running(LLP, m),
  },
  {
    case: {
      id: 'press', group: 'One that falls short', name: 'Meher Print House',
      line: 'A partnership firm borrowing ₹40 lakh over 5 years for a printing press: the loan is too large for its profit',
      hints: {
        ...RUN_HINTS,
        borrower: 'A partnership firm: it pays 30% and the cess on its profit.',
        books: 'From the audited accounts of 2025-26: no loans yet, so no finance cost.',
        ahead: 'From the firm’s plan: 5% a year. Type 5.',
        emis: 'No existing loans: None.',
        amount: 'The loan for the press, from the bank’s quote. Type 40 L.',
        rate: 'The yearly rate on the bank’s quote. Type 11 for 11%.',
        years: 'Five years on the quote, no moratorium.',
      },
    },
    make: (m) => running(PRESS, m),
  },
];
