/**
 * The CMA's forms as printed: whole rupees whose printed parts add to their printed totals (row CAST2, docs/rows/SIM.md),
 * by the project report's second rule (`engine/cast.ts`): a total is the sum of its printed parts.
 *
 * The CMA has no Total column across its years, so a figure a year needs no running total: each typed or carried figure is
 * printed to the rupee alone, and every total, the funds flow and the DSCR's lines are worked again by the CMA's own engine
 * (`analyse`) from those printed figures, so cost of sales, the profits, the balance sheet's totals, Form IV's gap and
 * Form VI's flows each add up as printed. The turnover method's shares (25% and 5% of the sales) are the only figures
 * that are not sums: each is printed to the rupee, and the limit, the two needs less the margin and the shortfall are
 * worked from those printed figures.
 *
 * For printing only: the ratios, the flags, the headline and every check read the engine's exact figures. Checked as it
 * is made: no printed figure strays more than `within` from the engine's, else the paper prints each figure rounded
 * alone, as before. Pure — no DOM.
 */
import { analyse, type Cma, type CmaYear, type Figures, type FlowYear, type Turnover } from './cma';
import { rupee, within } from './cast';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const whole = (f: Figures): Figures => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, isNum(v) ? rupee(v) : v])) as Figures;

/** Each year's money as the forms print it (`site/src/cma/model.ts` `viewOf`); the ratios, days and percentages stay exact. */
const YEAR_MONEY = ['costOfSales', 'grossProfit', 'pbit', 'pbdit', 'interest', 'opPbt', 'pbt', 'netProfit', 'retained', 'currentLiabilities',
  'termLiabilities', 'outside', 'netWorth', 'liabilities', 'currentAssets', 'assets', 'nwc', 'available', 'principal', 'service'] as const;

/** `r` as printed; `quasi`: promoters' loans counted as the owners' funds, as `r` was worked. */
export function castCma(r: Cma, quasi: boolean): Cma {
  try {
    const a = analyse(r.years.map((y, i) => ({ id: y.id, fy: y.fy, kind: y.kind, f: whole(y.f), ...(i && isNum(y.principal) ? { repaid: rupee(y.principal) } : {}) })), quasi, 0);
    if ('blocked' in a) return r;
    const nwc = new Map(a.years.map((y) => [y.fy, y.nwc]));
    const turnover = r.turnover.map((t): Turnover => {
      const n = nwc.get(t.fy) ?? rupee(t.nwc), need = rupee(t.need), margin = rupee(t.margin), onMargin = need - margin, onNwc = need - n;
      return { fy: t.fy, turnover: rupee(t.turnover), need, margin, nwc: n, onMargin, onNwc, limit: Math.max(0, Math.min(onMargin, onNwc)), short: Math.max(0, margin - n) };
    });
    // The limit is the year the CMA assesses (the last; the projections' year asked for): the turnover row it came from.
    const from = r.turnover.findIndex((t) => t.limit === r.limit), last = from >= 0 ? turnover[from] : turnover.at(-1);
    const c: Cma = { ...r, years: a.years as CmaYear[], flow: a.flow, turnover, limit: last ? last.limit : rupee(r.limit), existingLimit: rupee(r.existingLimit),
      proposed: rupee(r.proposed) };
    return holds(r, c) ? c : r;
  } catch {
    return r;
  }
}

function holds(r: Cma, c: Cma): boolean {
  const ok = (x: unknown, y: unknown) => !isNum(x) || (isNum(y) && Number.isInteger(y) && Math.abs(x - y) <= within);
  const each = <T>(xs: T[], ys: T[], keys: (t: T) => string[]) => xs.length === ys.length
    && xs.every((x, i) => keys(x).every((k) => ok((x as Record<string, unknown>)[k], (ys[i] as Record<string, unknown>)[k])));
  return each(r.years, c.years, () => [...YEAR_MONEY]) && r.years.every((y, i) => y.fy === c.years[i].fy && each([y.f], [c.years[i].f], (f) => Object.keys(f)))
    && each<FlowYear>(r.flow, c.flow, (f) => Object.keys(f).filter((k) => k !== 'fy'))
    && each<Turnover>(r.turnover, c.turnover, (t) => Object.keys(t).filter((k) => k !== 'fy'))
    && ok(r.limit, c.limit) && ok(r.existingLimit, c.existingLimit) && ok(r.proposed, c.proposed);
}
