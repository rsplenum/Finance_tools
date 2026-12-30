/**
 * A borrower's own paper (SIM22): the project report's download as the site writes it, with the page's suggestions
 * under it, read into a `Paper` the examiner's questions take. Here, not in `engine/`, because the download is the
 * site's (`reportDoc`, `docText`); the engine never imports the site.
 *
 * The same file runs against the engine as it stood before SIM1p (commit 1c1644a) to make the kept paper in
 * `tests/prove/papers/`: it reads only names that stood then.
 */
import SEEDS from '../fixtures/drafts.json';
import { inputOf, preview, type ReportState } from '../../site/src/report/model';
import { reportDoc } from '../../site/src/report/document';
import { docText } from '../../site/src/doc/doc';
import { voiceOf } from '../../site/src/doc/voice';
import { projectReport, type Report } from '../../engine/report';
import { makeViable, type Viability } from '../../engine/viable';
import { instalmentForms, movesText, paperOf, type Paper, type PaperFact } from '../../engine/prove/paper';

/** The Moradabad case as Rahul left it on 03-12-2026 (docs/rows/SIM.md, SIM1a; invented, D-BIZ-43), typed into the
 * form: his slider moves typed as figures. The same state as `tests/part-first.test.ts`. */
export function moradabadState(): ReportState {
  const s = structuredClone((SEEDS as { reportExample: { s: ReportState } }).reportExample.s);
  Object.assign(s, {
    borrower: 'proprietor', drawings: '0', scheme: '', security: 'property', collateral: '2 Cr', utilisation: '85', variablePct: '60', fixedMonth: String(4524000 / 12),
    fixedGrowth: '5', wcBy: 'typed', wcLimit: '50 L', wcRate: '9', sellFrom: '2028-01', years: '9', days: { stock: '30', debtors: '30', creditors: '30' },
    products: [{ name: 'Stainless steel handicrafts', units: '100', price: '25,000', unit: '' }], doc: { name: '', activity: '', address: '', lender: '', preparedBy: '' },
  });
  Object.assign(s.cost, { building: '50 L', machinery: '2 Cr' });
  Object.assign(s.loan, { amount: '1,41,58,808', ratePct: '9', disbursed: '2026-12', moratoriumMonths: '12' });
  return s;
}

/** The Moradabad case's facts as typed, each with the ways a paper prints it. `typed` is the form's own value;
 * the engine's reading of the loan's terms (`kept`) is added by `paperOf`. */
export const MORADABAD_FACTS: PaperFact[] = [
  { id: 'amount', label: 'The term loan', typed: '1,41,58,808', forms: ['1,41,58,808'], maker: 'typed' },
  { id: 'rate', label: 'Its rate', typed: '9% per year', forms: ['9% per year'], maker: 'typed' },
  { id: 'drawn', label: 'First drawn', typed: '2026-12', forms: ['December 2026'], maker: 'typed' },
  { id: 'holiday', label: 'The holiday before the first instalment, in months', typed: '12', forms: ["12 months' moratorium", '12 months'], maker: 'typed' },
  { id: 'instalments', label: 'The instalments', typed: '108', forms: instalmentForms(108), maker: 'typed' },
  { id: 'start', label: 'When sales start', typed: '2028-01', forms: ['January 2028', 'Jan 2028'], maker: 'typed' },
  { id: 'price', label: 'The price a tonne', typed: '25,000', forms: ['25,000'], maker: 'typed' },
  { id: 'units', label: 'Tonnes per month at full running', typed: '100', forms: ['100'], maker: 'typed' },
  { id: 'use', label: 'Use of the capacity', typed: '85%', forms: ['85%'], maker: 'typed' },
  { id: 'variable', label: 'Materials and other variable costs', typed: '60% of sales', forms: ['60% of sales'], maker: 'typed' },
  { id: 'fixed', label: 'Fixed costs in a full first year', typed: '45,24,000', forms: ['45,24,000'], maker: 'typed' },
  { id: 'wcLimit', label: 'The working-capital limit', typed: '50,00,000', forms: ['50,00,000'], maker: 'typed' },
  { id: 'building', label: 'Building and civil works', typed: '50,00,000', forms: ['50,00,000'], maker: 'typed' },
  { id: 'machinery', label: 'Plant and machinery', typed: '2,00,00,000', forms: ['2,00,00,000'], maker: 'typed' },
];

/** A borrower's paper: the download the site writes on `today`, the page's suggestions under it. */
export function sitePaper(s: ReportState, name: string, facts: PaperFact[], today = '2026-12-03'): Paper | { refused: string } {
  const x = inputOf(s), r = projectReport(x);
  if (!r || typeof r !== 'object' || 'needs' in r || 'blocked' in r) return { refused: 'the tool did not answer' };
  const d = reportDoc(s, preview(s), today);
  if (!d) return { refused: 'no download' };
  const v = makeViable(x) as Viability;
  const q = paperOf(x, r as Report, { name, facts, text: docText(d) }, v);
  // The download is the issued paper, which states the limit against its gap in the paper's voice (D-UX-455): the
  // sentence the prover looks for is that one, the engine's figures as they stand. An unmapped sentence stays as it is.
  const p = { ...q, ...(q.aboveGap ? { aboveGap: voiceOf(q.aboveGap) } : {}) };
  return { ...p, text: [p.text, ...movesText(p)].join('\n') };
}
