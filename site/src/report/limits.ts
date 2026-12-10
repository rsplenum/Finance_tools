/**
 * REVIEW1 (D-UX-438): the engine's hard limits (`engine/report-review.ts`), each set on the box it is typed in, so the page
 * says the fix under that box as it is typed and the data review flags the same line. The engine finds and words them; this
 * only maps the input's field to the page's box.
 */
import { reportLimits } from '../../../engine/report-review';
import { inputOf, type ReportState } from './model';

const BOX: Record<string, string> = {
  'loan.amount': 'fld-tl-amount', 'loan.ratePct': 'fld-tl-rate', 'loan.moratoriumMonths': 'fld-tl-moratorium', 'loan.instalments': 'fld-years',
  subsidy: 'fld-subsidy', unsecured: 'fld-unsecured', collateral: 'fld-collateral', cashAtStart: 'fld-cashAtStart', drawingsMonth: 'fld-drawings',
  wcLimit: 'fld-wcLimit', wcRatePct: 'fld-wcRate', sales: 'fld-sales', utilisationPct: 'fld-utilisation', salesGrowthPct: 'fld-salesGrowth',
  priceGrowthPct: 'fld-priceGrowth', fixedGrowthPct: 'fld-fixedGrowth', monthsToStart: 'fld-sellFrom', variablePct: 'fld-variablePct', fixedCosts: 'fld-fixedMonth',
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
    if (box && !out.has(box)) out.set(box, l.text);
  }
  return out;
}
