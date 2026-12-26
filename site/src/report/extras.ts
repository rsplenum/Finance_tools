/**
 * What Professional adds to the report's form (MODE3; Rahul, ledger UX-24: "one mode the professional mode with all the
 * fields ... we identify the absolute minimum data fields that we can not assume and that user has to answer, and we ask
 * user only those when the user toggles to simple mode. The rest are reasonable assumptions prefilled that the user can
 * change"). One list for the page: every box that shows only in Expert, the head it sits under, and how it stands:
 *
 * - `assumed`: filled with what the engine uses (engine/data/report.json's stated assumptions) until the reader types
 *   over it; then `mine`, kept and used in both ways.
 * - `optional`: nothing stands in for it; the report is whole without it.
 *
 * Simple shows none of these boxes, and one line a head counts them (worked/Assumed.tsx). No figure is worked out here.
 */
import type { More } from '../worked/Assumed';
import { ruledOut } from './choices';
import { ASSUMED_IN, EMPTY, HEADS, guaranteeOf, simpleCostOf, wcByOf, type ReportState } from './model';

export type ExtraHead = 'who' | 'cost' | 'loan' | 'security' | 'sales' | 'costs' | 'words';
export interface Extra { id: string; head: ExtraHead; kind: 'assumed' | 'optional'; mine: boolean }

const has = (t?: string) => !!t?.trim();

export function extrasOf(s: ReportState): Extra[] {
  const out = ruledOut(s), g = guaranteeOf(s), by = wcByOf(s), list: Extra[] = [];
  const add = (head: ExtraHead, id: string, mine: boolean, kind: Extra['kind'] = 'assumed') => list.push({ id, head, kind, mine });
  // The cover, asked with the write-up (POL7): who it goes to and who made it, named only when given. The business: a firm's partners, when it has a deed.
  add('words', 'fld-rep-lender', has(s.doc.lender), 'optional');
  add('words', 'fld-rep-preparedBy', has(s.doc.preparedBy), 'optional');
  if (s.borrower === 'firm') add('who', 'fld-partners', Object.values(s.partners ?? {}).some((v) => (typeof v === 'string' ? has(v) : !!v)), 'optional');
  if (s.borrower === 'company') add('who', 'fld-company-regime', !!s.companyRegime && s.companyRegime !== 'concessional', 'optional');
  if (!out.has('dues')) add('who', 'fld-dues', has(s.dues?.amount), 'optional');
  // The cost: the heads this kind of business is not asked, none until typed.
  const asked = simpleCostOf(s);
  for (const h of HEADS) if (!asked.includes(h.id)) add('cost', `fld-cost-${h.id}`, has(s.cost[h.id]));
  // PR-13, PR-14: the part of the machinery that is a vehicle, and the suppliers' quotations; both only for a business that buys machinery.
  if (!out.has('machinery')) {
    add('cost', 'fld-vehicles', has(s.vehicles), 'optional');
    add('cost', 'fld-quotes', !!s.quotations?.length, 'optional');
  }
  // The loan and the other money.
  if (!out.has('subsidy')) add('loan', 'fld-subsidy', has(s.subsidy));
  add('loan', 'fld-unsecured', has(s.unsecured));
  add('loan', 'fld-cashAtStart', has(s.cashAtStart), 'optional');
  add('loan', 'fld-bankMargin', has(s.bankMargin));
  if (s.salesBy === 'expansion') add('loan', 'rep-running', s.running !== undefined, 'optional');
  add('loan', 'fld-tl-disbursed', has(s.loan.disbursed));
  add('loan', 'fld-tl-moratorium', has(s.loan.moratoriumMonths));
  add('loan', 'fld-tl-repayment', !!s.loan.repayment && s.loan.repayment !== ASSUMED_IN.repayment);
  if (!out.has('holidayInterest')) add('loan', 'fld-tl-holiday-interest', !!s.loan.holidayInterest && s.loan.holidayInterest !== ASSUMED_IN.holidayInterest);
  if (!out.has('holidayInterest')) add('loan', 'fld-draws', !!s.loan.draws?.length, 'optional');
  if (g === 'cgtmse') add('security', 'fld-concessions', (s.concessions ?? []).some(Boolean));
  if (g) add(s.scheme === 'mudra' ? 'loan' : 'security', 'fld-feeRate', has(s.feeRate));
  if (by !== 'none' && by !== undefined && !out.has('wcRate')) add('cost', 'fld-wcRate', has(s.wcRate));
  for (const k of ['stock', 'debtors', 'creditors'] as const) add('cost', `fld-days-${k}`, s.days[k] !== EMPTY.days[k]);
  // Sales and costs.
  add('sales', 'fld-salesBy', s.salesBy !== ASSUMED_IN.salesBy(s));
  if (s.salesBy !== 'typed') {
    add('sales', 'fld-utilisation', s.utilisation !== EMPTY.utilisation);
    add('sales', 'fld-priceGrowth', s.priceGrowth !== EMPTY.priceGrowth);
  }
  add('costs', 'fld-fixedGrowth', has(s.fixedGrowth));
  add('costs', 'fld-fixedYears', has(s.fixedYears), 'optional');
  // The costs by head are one offer, however many heads are typed.
  add('costs', 'rep-heads', [...Object.values(s.heads?.variable ?? {}), ...Object.values(s.heads?.fixed ?? {})].some(has), 'optional');
  add('costs', 'fld-employees', has(s.employees), 'optional');
  return list;
}

/** A head's count for its one line: still as assumed, the reader's own, and optional ones left empty. */
export function moreOf(list: Extra[], head: ExtraHead): More {
  const mine = list.filter((e) => e.head === head);
  return {
    assumed: mine.filter((e) => e.kind === 'assumed' && !e.mine).length,
    yours: mine.filter((e) => e.mine).length,
    optional: mine.filter((e) => e.kind === 'optional' && !e.mine).length,
  };
}
/** Whether a box shows only in Expert, so a link to it turns Professional on first. */
export const proOnly = (s: ReportState, id: string) => extrasOf(s).some((e) => e.id === id || id.startsWith(`${e.id}-`)) || /^fld-(concession|partners|running|head|draw|quote|dues)-/.test(id);
