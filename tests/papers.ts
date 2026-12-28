/**
 * Every paper a borrower can download, built as the page builds it, for the checks that read what is printed
 * (tests/paper-words.test.ts): the six samples on home, each DSCR example as it is and in four variants (CAST2's), the
 * project report at each level, and the projections for cases P and Q (tests/proj-cases.ts).
 */
import { checkedEligibility } from '../engine/eligibility-check';
import { eligibilityDoc } from '../site/src/eligibility/document';
import { ELIG_CASES } from './elig-cases';
import type { Doc } from '../site/src/doc/doc';
import { samples } from '../site/src/home/samples';
import { statementDoc } from '../site/src/dscr/document';
import { previewOf } from '../site/src/dscr/worked';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { reportDoc } from '../site/src/report/document';
import { LEVEL_DEFS } from '../engine/report-compose';
import { reportExample } from '../site/src/report/example';
import { preview as reportPreview } from '../site/src/report/model';
import { projDoc } from '../site/src/projections/document';
import { emptyState, preview as projPreview, type ProjState } from '../site/src/projections/model';
import { HEADS, type HeadId } from '../engine/cma';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { planPreview } from '../site/src/estimate/plan-model';
import { billDoc, planDoc } from '../site/src/estimate/plan-document';
import { estimateDoc } from '../site/src/estimate/document';
import { EMPTY as ESTIMATE_EMPTY, preview as estimatePreview, type EstimateState } from '../site/src/estimate/model';
import { planSheetOf } from '../site/src/estimate/plan-paper';
import { layoutOf } from '../engine/layout';

const TODAY = '2026-12-14';
const text = (b: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, String(b[h.id])])) as Record<HeadId, string>;
const base = emptyState(2026), named = { name: 'Sample Metals', lender: '', preparedBy: '' };
const P: ProjState = { ...base, audited: 'yes', borrower: 'proprietor', books: { ...base.books, last: text(P_LAST) }, estSales: '2.16 Cr', growth: '10', doc: named };
const Q: ProjState = { ...base, audited: 'no', borrower: 'firm', books: { before: text(Q_BEFORE), last: text(Q_LAST) }, growth: '10', doc: named };

type Variant = (s: any) => boolean; // eslint-disable-line @typescript-eslint/no-explicit-any
const VARIANTS: Record<string, Variant> = {
  as: () => true,
  'a moratorium, interest added': (s) => { s.loan.moratoriumMonths = '12'; s.loan.holidayInterest = 'added'; return true; },
  'a moratorium paid in one sum': (s) => { if (!Number(s.loan.moratoriumMonths)) s.loan.moratoriumMonths = '6'; s.loan.holidayInterest = 'lump'; return true; },
  'losses carried in': (s) => { s.losses = { business: '30 L', fy: '2024-25', depreciation: '5 L' }; return true; },
  'drawings': (s) => { if (s.source !== 'plan') return false; s.borrower = 'proprietor'; s.drawings = '40,000'; return true; },
};

/** An estimate typed item by item (the /estimate/ page): a fictional house, two heads, one rate with paise. */
const TYPED: EstimateState = {
  ...ESTIMATE_EMPTY, kind: 'construction', area: '1,200', basis: 'Contractor’s quotation of 25-09-2026', gst: 'included', contingency: 'add', contingencyPct: '3',
  doc: { borrower: 'Sample Traders', property: 'Plot 12, Example Nagar, Pune', lender: 'Example Bank, Pune branch', preparedBy: '' },
  items: [
    { head: 'earthwork', description: 'Excavation for foundations', quantity: '45', unit: 'cum', rate: '350.50' },
    { head: 'rcc', description: 'RCC M20 in footings, columns, beams and slabs', quantity: '28', unit: 'cum', rate: '9,500' },
    { head: 'flooring', description: 'Vitrified tiles', quantity: '1,100', unit: 'sqft', rate: '110' },
  ],
};

export const papers = (): [string, Doc][] => {
  const out: [string, Doc | undefined][] = Object.values(samples(TODAY)).map((s) => [`sample ${s.id}`, s.doc]);
  for (const e of DSCR_EXAMPLES) for (const [v, f] of Object.entries(VARIANTS)) {
    const s = structuredClone(e.make('2026-11').s);
    if (f(s)) out.push([`dscr ${e.case.id} ${v}`, statementDoc(s, previewOf(s), TODAY)]);
  }
  // The eligibility read by the credit officer (DESK-ELIG): short of money, money to spare, a self-employed loan, personal, rent.
  for (const [k, i] of Object.entries(ELIG_CASES)) out.push([`eligibility ${k}`, eligibilityDoc(i, checkedEligibility(i), TODAY)]);
  for (const level of LEVEL_DEFS.map((l) => l.id)) { const s = { ...reportExample(), level }; out.push([`report ${level}`, reportDoc(s, reportPreview(s), TODAY)]); }
  for (const [id, s] of [['P', P], ['Q', Q]] as const) out.push([`projections ${id}`, projDoc(s, projPreview(s), TODAY)]);
  // The estimate with its plan's annex (PLAN1), on the Pune flat.
  const flat = ESTIMATE_EXAMPLES[0].make(), fp = planPreview(flat), drawn = fp.view?.drawn;
  if (drawn) out.push(['estimate pune-flat with its plan', planDoc(flat, fp, TODAY, planSheetOf(layoutOf(drawn.plan.home), drawn.plan))]);
  // The bill of quantities a contractor fills in, and the estimate typed item by item (/estimate/).
  out.push(['estimate pune-flat bill of quantities', billDoc(flat, fp, TODAY)]);
  out.push(['estimate typed', estimateDoc(TYPED, estimatePreview(TYPED), TODAY)]);
  return out.filter((x): x is [string, Doc] => !!x[1]);
};
