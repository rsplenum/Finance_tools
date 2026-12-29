/**
 * REVIEW1 (D-UX-438): the engine's hard limits (`engine/report-review.ts`), each set on the box it is typed in, so the page
 * says the fix under that box as it is typed and the data review flags the same line. The engine finds and words them; this
 * only maps the input's field to the page's box.
 */
import { reportLimits } from '../../../engine/report-review';
import { reportBands, type BandFlag } from '../../../engine/report-bands';
import { EMPTY, inputOf, type ReportState } from './model';
import { rateWords } from '../rates';

const BOX: Record<string, string> = {
  'loan.amount': 'fld-tl-amount', 'loan.ratePct': 'fld-tl-rate', 'loan.moratoriumMonths': 'fld-tl-moratorium', 'loan.tenureMonths': 'fld-tenure',
  subsidy: 'fld-subsidy', unsecured: 'fld-unsecured', collateral: 'fld-collateral', cashAtStart: 'fld-cashAtStart', drawingsMonth: 'fld-drawings',
  wcLimit: 'fld-wcLimit', wcRatePct: 'fld-wcRate', sales: 'fld-sales', utilisationPct: 'fld-utilisation', salesGrowthPct: 'fld-salesGrowth',
  priceGrowthPct: 'fld-priceGrowth', fixedGrowthPct: 'fld-fixedGrowth', monthsToStart: 'fld-sellFrom', variablePct: 'fld-variablePct', fixedCosts: 'fld-fixedMonth', fixedShape: 'fld-fixedYears',
};

/** The box a limit's field is typed in. */
export function boxOfField(field: string): string | undefined {
  if (BOX[field]) return BOX[field];
  const cost = /^cost\.(\w+)$/.exec(field);
  if (cost) return `fld-cost-${cost[1]}`;
  const line = /^products\.(\d+)\.(unitsMonth|price)$/.exec(field);
  if (line) return `fld-product-${line[1]}-${line[2] === 'unitsMonth' ? 'units' : 'price'}`;
  const days = /^days\.(stock|debtors|creditors)$/.exec(field);
  return days ? `fld-days-${days[1]}` : undefined;
}

/** Each hard limit broken by the figures typed, by the box it is typed in (the first one a box breaks). */
export function limitsByBox(s: ReportState): Map<string, string> {
  const out = new Map<string, string>();
  for (const l of reportLimits(inputOf(s))) {
    const box = boxOfField(l.field);
    if (box && !out.has(box)) out.set(box, rateWords(l.text));
  }
  return out;
}

/**
 * RANGE1 (D-UX-438): the figures past a usual band (`engine/report-bands.ts`), by the box they are typed in. A band never
 * marks a box wrong nor blocks: it asks once, under the box and on the review line, and a "Yes" keeps the figure, said
 * quietly after. A figure the page assumed is ours with its reason, never asked of the borrower; the margin is always
 * theirs, worked from the costs they typed.
 */
const BAND_BOX: Record<string, string> = { utilisationPct: 'fld-utilisation', variablePct: 'fld-variablePct', priceGrowthPct: 'fld-priceGrowth', fixedGrowthPct: 'fld-fixedGrowth', 'loan.ratePct': 'fld-tl-rate', wcRatePct: 'fld-wcRate' };
const TYPED: Record<string, (s: ReportState) => boolean> = {
  utilisationPct: (s) => s.utilisation.trim() !== EMPTY.utilisation, priceGrowthPct: (s) => s.priceGrowth.trim() !== EMPTY.priceGrowth,
  fixedGrowthPct: (s) => s.fixedGrowth.trim() !== '', variablePct: () => true,
  'loan.ratePct': (s) => s.loan.ratePct.trim() !== '', wcRatePct: (s) => s.wcRate.trim() !== '',
};
export interface BandAsk extends BandFlag { box: string; confirmed: boolean }
export function bandsByBox(s: ReportState): Map<string, BandAsk> {
  const out = new Map<string, BandAsk>(), ok = new Set(s.confirmed ?? []);
  for (const b of reportBands(inputOf(s), s.kind)) {
    const box = BAND_BOX[b.field];
    if (box && TYPED[b.field]?.(s) && !out.has(box)) out.set(box, { ...b, eq: rateWords(b.eq), box, confirmed: ok.has(b.key) });
  }
  return out;
}
/** The state with a band's figure confirmed; its earlier keys for the same band dropped. */
export const confirmBand = (s: ReportState, b: BandFlag): ReportState =>
  ({ ...s, confirmed: [...(s.confirmed ?? []).filter((k) => !k.startsWith(`${b.id}:`)), b.key] });
