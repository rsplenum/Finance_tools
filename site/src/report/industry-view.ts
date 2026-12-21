/**
 * An industry page's answer (D-BIZ-80): a business model at the reader's figures, written into the project report's answers
 * (`businessState`) and worked by the whole report and the lender's checks (engine/report.ts, engine/ratios.ts `diagnose`),
 * the same engine the report itself runs. Shared by the dairy (dairy-page.ts) and the poultry farm (poultry-page.ts);
 * nothing is worked out here, it only reads the engine's figures into words and rows.
 */
import type { BusinessModel } from '../../../engine/businesses';
import { dairySchemeFit } from '../../../engine/businesses';
import { projectReport } from '../../../engine/report';
import { castReport } from '../../../engine/cast';
import { diagnose, type RatioCheck } from '../../../engine/ratios';
import { inr } from '../../../engine/util';
import type { YearRow } from '../worked/YearChart';
import { businessState } from './business';
import { inputOf } from './model';

export const rs = (n: number) => `₹${inr(Math.round(n))}`;
const two = (n: number) => n.toFixed(2);

export interface CheckRow { id: string; label: string; value: string; bench: string; fy?: string; meets?: boolean }
export interface CaseView {
  cost: string; loan: string; emi: string;
  /** The term loan in rupees, for a line under the reader's own money. */
  loanAmount: number;
  lowest?: { dscr: string; fy: string; meets: boolean }; average?: { dscr: string; meets: boolean };
  /** The checks in a few words, and each check: the DSCRs first, then the rest in the report's order. */
  verdict: string; ok: boolean; checks: CheckRow[];
  years: YearRow[]; level?: number; levelText?: string; below: number;
  /** Cash below nil in some year: the first such year. */
  short?: string;
  fit: string;
}

const ORDER = ['dscrLowest', 'dscrAverage'];
const benchOf = (k: RatioCheck) => `${k.at === 'least' ? 'at least' : 'at most'} ${two(k.level)}`;

/** The model run through the project report; a reason only when the engine cannot work it. */
export function caseView(m: BusinessModel, today: Date): CaseView | { reason: string } {
  const x = inputOf(businessState(m, today)), r = projectReport(x);
  if ('needs' in r) return { reason: r.needs.join('; ') };
  if ('blocked' in r) return { reason: r.blocked };
  const p = castReport(r), d = diagnose(r, x, 'fresh');
  const ordered = [...ORDER.map((id) => d.checks.find((k) => k.id === id)).filter(Boolean) as RatioCheck[], ...d.checks.filter((k) => !ORDER.includes(k.id))];
  const rows: CheckRow[] = ordered.map((k) => ({ id: k.id, label: k.label, value: k.worst === undefined || !Number.isFinite(k.worst) ? 'None' : two(k.worst), bench: benchOf(k), ...(k.fy ? { fy: k.fy } : {}), ...(k.meets !== undefined ? { meets: k.meets } : {}) }));
  const low = d.checks.find((k) => k.id === 'dscrLowest'), avg = d.checks.find((k) => k.id === 'dscrAverage');
  const miss = rows.filter((k) => k.meets === false).length;
  const level = low?.level;
  const years: YearRow[] = p.years.map((y, i) => {
    const dscr = r.years[i].dscr, below = level !== undefined && dscr !== undefined && dscr < level;
    return { key: y.fy, label: y.fy, cash: Math.max(0, y.available), due: y.service, cashText: rs(y.available), dueText: rs(y.service),
      ...(dscr !== undefined ? { ratio: two(dscr) } : {}), ...(below ? { below: true } : {}),
      spoken: `${y.fy}: cash for the loan ${rs(y.available)}, loan due ${rs(y.service)}${dscr !== undefined ? `, DSCR ${two(dscr)}` : ''}${below ? ', below the benchmark' : ''}.` };
  });
  return {
    cost: rs(p.projectCost), loan: rs(p.finance.termLoan), emi: rs(r.firstInstalment), loanAmount: p.finance.termLoan,
    ...(r.lowest && low ? { lowest: { dscr: two(r.lowest.dscr), fy: r.lowest.fy, meets: low.meets !== false } } : {}),
    ...(r.average !== undefined && avg ? { average: { dscr: two(r.average), meets: avg.meets !== false } } : {}),
    verdict: `${miss ? `Misses ${miss} of ${rows.length} lender checks` : `Meets all ${rows.length} lender checks`}${r.cashShort ? `${miss ? ', and' : ', but'} cash runs short in ${r.cashShort.first}` : ''}`,
    ok: !miss && !r.cashShort, checks: rows, years, ...(level !== undefined ? { level, levelText: two(level) } : {}),
    below: years.filter((y) => y.below).length, ...(r.cashShort ? { short: r.cashShort.first } : {}),
    fit: dairySchemeFit(r.projectCost, x.loan.amount as number).text,
  };
}
