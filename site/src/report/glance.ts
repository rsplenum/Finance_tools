/**
 * One At a glance (REV46, UX-46.1): the case's key figures as the desk's panel, the phone's drop-down and the paper's first
 * page all show them, from one place. Read off the engine's tables (the view) and its sums of the answers; nothing worked
 * out here but the shares the panel always said beside them.
 */
import { inr } from '../../../engine/util';
import { reviewSums } from '../../../engine/report-review';
import { answerRows } from './answers';
import { stepsOf } from './steps';
import { inputOf, rateText, wcByOf, type ReportPreview, type ReportState, type ViewTable } from './model';

export interface GlanceKpi { id: 'cost' | 'loan' | 'own' | 'wc' | 'sales'; label: string; value?: string; sub?: string }

const rs = (n: number) => `₹${inr(n)}`;
const totalOf = (view: { tables: ViewTable[] } | undefined, id: string) => view?.tables.find((t) => t.id === id)?.rows.find((r) => r.kind === 'total')?.n?.[0];

/** The five figures at the head of the sheet and of the paper's At a glance, each only once it is known. */
export function glanceKpis(s: ReportState, p: ReportPreview): GlanceKpi[] {
  const x = inputOf(s), sums = reviewSums(x);
  // The limit as the engine takes it, typed or worked out (D-UX-112), as the proposal prints it; the worked limit only before.
  // §4.1: no limit asked (none, or a typed nil) is None, never the worked limit the borrower did not ask for.
  const by = wcByOf(s), none = by === 'none' || (by === 'typed' && !(x.wcLimit !== undefined && x.wcLimit > 0.5));
  const wcNum = none ? undefined : x.wcLimit !== undefined && x.wcLimit > 0.5 ? x.wcLimit : sums.wc?.limit;
  const view = p.view && !p.blocked ? p.view : undefined;
  const fin = view?.tables.find((t) => t.id === 'finance');
  const costNum = totalOf(view, 'cost') ?? sums.cost?.total;
  const promoters = fin?.rows.find((r) => r.label.startsWith('Promoters'));
  const ownNum = promoters?.n?.[0] ?? (sums.cost && sums.funds ? Math.max(0, sums.cost.total - sums.funds.lines.reduce((a, b) => a + b.amount, 0)) : undefined);
  const loanNum = sums.funds?.lines[0]?.amount ?? fin?.rows.find((r) => r.label.startsWith('Term loan'))?.n?.[0];
  // The promoters' share of the cost is the engine's (its finance row, rule 12); none is worked out here, so the loan's share goes.
  const ownPct = promoters?.label.match(/\(([\d.]+%)\)/)?.[1];
  // A year's sales: the engine's first year once worked (its profit and loss), else each line at full running as typed.
  const pl = view?.tables.find((t) => t.id === 'pl');
  const firstSales = pl?.rows.find((r) => r.label === 'Sales')?.n?.[0];
  const salesNum = firstSales ?? sums.sales?.year;
  const salesSub = firstSales !== undefined ? (pl?.columns[0] ? `${pl.columns[0]}, the first year` : 'The first year') : sums.sales ? 'At full capacity' : undefined;
  const rate = s.loan.amount.trim() || s.loan.ratePct.trim() ? `${rateText(s)}% p.a.` : undefined;
  return [
    { id: 'cost', label: 'Project cost', value: costNum !== undefined ? rs(costNum) : undefined, sub: costNum !== undefined ? 'Total outlay' : undefined },
    { id: 'loan', label: 'Term loan', value: loanNum !== undefined ? rs(loanNum) : undefined, sub: rate },
    { id: 'own', label: 'Promoters’ contribution', value: ownNum !== undefined ? rs(ownNum) : undefined, sub: ownPct ? `${ownPct} margin` : undefined },
    { id: 'wc', label: 'Working capital limit', value: none ? 'None' : wcNum !== undefined ? rs(wcNum) : undefined, sub: !none && s.wcRate.trim() ? `${s.wcRate.trim()}% p.a.` : undefined },
    { id: 'sales', label: 'Annual sales', value: salesNum !== undefined ? rs(salesNum) : undefined, sub: salesSub },
  ];
}

/** The rows the cost and means-of-finance tables already hold: never read back again under their heads. */
const TABLED = /^fld-(cost-|tl-amount$|subsidy$|unsecured$)/;

/** The case by its heads, as the sheet reads it back: each step by name with its answers as typed, those the two tables
 *  hold left out, a head with nothing to say left out. */
/** A group's heading as the reader of the facts sees it, where the step's name speaks to the user (audit P1-17, COPY3). */
const HEAD: Record<string, string> = { who: 'The borrower', sales: 'Products and sales', check: 'Lender and report' };

export function glanceFacts(s: ReportState, tabled: boolean, stated?: RegExp): { head: string; rows: [string, string][] }[] {
  const rows = answerRows(s);
  return stepsOf(s).flatMap((st) => {
    const own = (rows[st.id] ?? []).filter(([, text, box]) => text && !(box && ((tabled && TABLED.test(box)) || stated?.test(box)))).map(([label, text]) => [label, text] as [string, string]);
    return own.length ? [{ head: HEAD[st.id] ?? st.name, rows: own }] : [];
  });
}

export interface GlanceReturn { id: 'irr' | 'own' | 'npv'; label: string; value: string; sub: string }

/** The returns and worth under the five figures (REV47): the engine's project and promoters' IRR, "—" where it withholds
 *  one, and the project's NPV at the term loan's rate. None until the report is worked. */
export function glanceReturns(p: ReportPreview): GlanceReturn[] | undefined {
  const r = p.view && !p.blocked ? p.view.returns : undefined;
  if (!r) return undefined;
  return [
    { id: 'irr', label: 'Project return (IRR)', value: r.projectIrr ?? '—', sub: 'a year, on project cost' },
    { id: 'own', label: 'Promoters’ return (IRR)', value: r.promotersIrr ?? '—', sub: 'a year, on margin money' },
    { id: 'npv', label: 'Net present value (NPV)', value: r.npv ?? '—', sub: `at ${r.ratePct}%, term loan rate` },
  ];
}

/** A lender's ratio as the sheet sets it (REV47): the figure alone, then its year or span and the benchmark, muted. The
 *  engine's row says "1.65 in 2027-28"; the figure is the part its verdict is on (`value`), the rest is said after it. */
export function ratioParts(c: { worst: string; value?: string; level: string }): { figure: string; meta: string; bench: string } {
  const bench = c.level ? `(${c.level.replace(/ or more$/, '+').replace(/ or less$/, ' max')})` : '';
  if (c.value && c.worst.startsWith(c.value)) return { figure: c.value, meta: c.worst.slice(c.value.length).replace(/^[\s;,]+/, ''), bench };
  return { figure: c.value ?? '—', meta: c.worst, bench };
}
