/**
 * The project report's own cases, beside the three levels in tests/papers.ts: the sample on /samples/ (Kiran Packaging,
 * seven years), a restaurant (five), a hotel (ten), a café that falls short of its benchmarks, the sample over ten years
 * and a salon. The voice tests, the grammar test and the counts read them (tests/paper-voice.test.ts,
 * tests/report-grammar.test.ts, tests/prove/paper-counts.run.test.ts); a hotel and a restaurant are here so that what a
 * service sells is never printed "by the piece" again.
 */
import type { Doc } from '../site/src/doc/doc';
import { reportSample } from '../site/src/guide/samples';
import { carriedCase } from '../site/src/report/carry';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { EMPTY, preview, type ReportState } from '../site/src/report/model';

const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
const made = (s: ReportState) => reportDoc(s, preview(s), TODAY)!;
const named = (s: ReportState, name: string): ReportState => ({ ...s, doc: { ...s.doc, name: s.doc.name || name, address: s.doc.address || 'Pune', lender: 'Example Bank' } });
const example = (id: string, name: string, x: Partial<ReportState> = {}) => made(named({ ...REPORT_EXAMPLES.find((e) => e.case.id === id)!.make(DAY), ...x }, name));

export const REPORT_CASES: Record<string, () => Doc> = {
  'report kiran': () => reportSample(DAY).doc,
  'report kiran ten years': () => made(named({ ...carriedCase('cgtmse', '?years=10', DAY) }, 'Kiran Packaging')),
  'report restaurant': () => example('restaurant', 'Example Restaurant'),
  'report hotel': () => example('small-hotel', 'Example Hotel'),
  'report cafe, short of its benchmarks': () => example('cafe', 'Tulsi Café'),
  'report salon': () => example('salon', 'Kavya Beauty Studio'),
};

/** The three a lender's reader meets most, built once: the sample, a restaurant and a hotel. */
export const reportCases = (ids = ['report kiran', 'report restaurant', 'report hotel']): [string, Doc][] => ids.map((id) => [id, REPORT_CASES[id]()]);

/**
 * Rahul's review of 24-12-2026, wave 2 (PR-32 to PR-37): a fictional box maker on yearly sales alone, ten financial
 * years, drawn November 2026 with sales from November 2027, so its first year holds 5 months of sales.
 * The same enterprise again with its costs too high, in each constitution, under each scheme and many times as large.
 */
const TRIPADI: ReportState = {
  ...EMPTY, mode: 'expert', level: 'professional', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, building: '20 L', machinery: '60 L', furniture: '5 L' },
  salesBy: 'typed', sales: '180 L', monthsToStart: '12', variablePct: '62', fixed: '30 L', fixedGrowth: '5', drawings: '50,000', salesGrowth: '6',
  loan: { ...EMPTY.loan, amount: '50 L', ratePct: '9.36', disbursed: 'Nov 2026', moratoriumMonths: '12', repayment: 'emi', holidayInterest: 'paid' }, tenure: '120', wcBy: 'worked', wcRate: '10', security: 'property', collateral: '80 L',
  days: { stock: '30', debtors: '30', creditors: '30' }, doc: { name: 'Tripadi Enterprises', activity: 'Corrugated boxes', address: 'Example Nagar, Nashik', lender: 'Example Bank, Nashik', preparedBy: '' },
} as ReportState;
const tripadi = (x: Partial<ReportState> = {}) => made({ ...TRIPADI, ...x });
/** Every amount `k` times as large. */
const sizes = (k: number): Partial<ReportState> => { const n = (lakh: number) => String(Math.round(lakh * 1e5 * k)); return { cost: { ...TRIPADI.cost, building: n(20), machinery: n(60), furniture: n(5) }, sales: n(180), fixed: n(30), drawings: n(0.5), loan: { ...TRIPADI.loan, amount: n(50) }, collateral: n(80) }; };
const sized = (k: number) => tripadi(sizes(k));
/** Rahul's review of 26-12-2026 (UX-93): a term loan of ₹94.03 lakh and a cash-credit limit of ₹50 lakh, the moratorium's
 * interest as `holidayInterest` says, over `moratorium` months with sales from the twelfth. */
export const carried = (holidayInterest: 'added' | 'lump' | 'paid', moratorium = 12, x: Partial<ReportState> = {}): ReportState => ({ ...TRIPADI, ...sizes(1.8806), wcBy: 'typed', wcLimit: '50 L',
  loan: { ...TRIPADI.loan, amount: '94.03 L', holidayInterest, moratoriumMonths: String(moratorium) }, ...x }) as ReportState;
export const APPLICATIONS: Record<string, () => Doc> = {
  'yearly sales, ten years': () => tripadi(),
  'sales from September': () => tripadi({ monthsToStart: '10' }),
  'costs too high': () => tripadi({ variablePct: '80' }),
  'the worked example over ten years': () => made({ ...reportExample(DAY), level: 'professional', years: '10' }),
  'the worked example with a moratorium': () => made({ ...reportExample(DAY), level: 'professional', loan: { ...reportExample(DAY).loan, moratoriumMonths: '9' } }),
  'a firm, growing': () => tripadi({ borrower: 'firm', collateral: '60 L', purpose: 'grow' }),
  'an LLP': () => tripadi({ borrower: 'firm', security: 'hybrid', collateral: '20 L', doc: { ...TRIPADI.doc, name: 'Tripadi Foods LLP' } }),
  'a company under CGTMSE': () => tripadi({ borrower: 'company', cgtmse: true, collateral: '', purpose: 'other' }),
  PMEGP: () => tripadi({ scheme: 'pmegp', category: 'special', area: 'rural', activity: 'manufacturing', pmegpConfirmed: true, security: 'cgtmse' }),
  PMFME: () => tripadi({ scheme: 'pmfme', pmegpConfirmed: true, security: 'neither', purpose: 'grow' }),
  'a loan of ₹86.59 lakh': () => sized(1.7317326),
  'a loan of ₹12 crore': () => sized(24),
  'interest added to the loan': () => made(carried('added')),
  'interest added past the first sale': () => made(carried('added', 18)),
};
