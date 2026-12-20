/**
 * The guide pages' figures (SEO2a): one year's cover from the four figures a reader types into a guide's calculator, and a
 * short statement typed year by year (the Excel guide's case). Both go through the DSCR's own engine (`dscrStatement`,
 * worked twice there) on the common definition, no other non-cash charge: profit after tax + depreciation + term-loan interest, over term-loan
 * interest + principal. The ISCR is read as the engine's `iscr` (engine/lender.ts) reads it: cash before all interest over
 * all interest charged, working-capital interest on both sides. Worked again by hand in tests/guide.test.ts.
 */
import { dscrStatement, type Definition, type YearFigures } from './dscr';

export interface YearIn { pat: number; depreciation: number; interest: number; principal: number; /** Working-capital interest, for the ISCR only. */ other?: number }
export interface YearCover { available: number; service: number; dscr?: number; net?: number; iscr?: number }

const GROSS: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const NET: Definition = { ...GROSS, interest: 'none' };
const FY = '2027-28';
const first = (r: ReturnType<typeof dscrStatement>) => ('rows' in r ? r.rows[0]?.dscr : undefined);

/** One year: cash available (A), debt service (B), the DSCR (A ÷ B), the net DSCR (principal only) and the ISCR. A ratio
 * is left out when its divisor is nil, never shown as 0. */
export function yearCover(y: YearIn): YearCover {
  const fig: YearFigures = { fy: FY, pat: y.pat, depreciation: y.depreciation, nonCash: 0, interestTL: y.interest, principalTL: y.principal };
  const available = y.pat + y.depreciation + y.interest, service = y.interest + y.principal, other = y.other ?? 0;
  const dscr = y.principal > 0 ? first(dscrStatement([fig], GROSS)) : undefined, net = y.principal > 0 ? first(dscrStatement([fig], NET)) : undefined;
  return {
    available, service,
    ...(dscr !== undefined ? { dscr } : {}), ...(net !== undefined ? { net } : {}),
    ...(y.interest + other > 0 ? { iscr: (available + other) / (y.interest + other) } : {}),
  };
}

export interface TypedYear { fy: string; pat: number; depreciation: number; interest: number; principal: number }
export interface TypedStatement { rows: { fy: string; available: number; service: number; dscr?: number }[]; average?: number; /** The mean of the yearly ratios, another method (shown to warn against it). */ mean?: number; minimum?: { dscr: number; fy: string };
  /** The interest cover on the same years (DSCR-WB's ISCR beside the DSCR): each year's, the lowest, and the average as total cash before interest over total interest. */
  iscr?: { years: { fy: string; iscr: number }[]; average: number; minimum: { iscr: number; fy: string } } }
/** A statement from years typed whole (no schedule, no tax worked): the engine's own, on the common definition. */
export function typedStatement(years: TypedYear[]): TypedStatement | undefined {
  const figs = years.map((y) => ({ fy: y.fy, pat: y.pat, depreciation: y.depreciation, nonCash: 0, interestTL: y.interest, principalTL: y.principal }));
  const r = dscrStatement(figs, GROSS), m = dscrStatement(figs, { ...GROSS, average: 'mean' });
  if (!('rows' in r)) return undefined;
  const ic = years.filter((y) => y.interest > 0).map((y) => ({ fy: y.fy, iscr: yearCover(y).iscr as number }));
  const cash = years.reduce((a, y) => a + (y.interest > 0 ? y.pat + y.depreciation + y.interest : 0), 0), interest = years.reduce((a, y) => a + Math.max(0, y.interest), 0);
  const iscr = ic.length && interest > 0 ? { years: ic, average: cash / interest, minimum: ic.reduce((m, y) => (y.iscr < m.iscr ? y : m)) } : undefined;
  return { ...(iscr ? { iscr } : {}), rows: r.rows.map((x) => ({ fy: x.fy, available: x.available, service: x.service, ...(x.dscr !== undefined ? { dscr: x.dscr } : {}) })), average: r.average, ...('rows' in m && m.average !== undefined ? { mean: m.average } : {}), minimum: r.minimum };
}
