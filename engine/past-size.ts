/**
 * The largest loan on the last audited years (D-POL-21, PAPER1d, the owner's point 8): the lowest of three amounts.
 * - On the books: the largest loan whose instalments, added to each audited year's debt service, keep that year's DSCR at
 *   or above the minimum (engine/data/dscr.json `pastSizing`). Each year keeps its own cash available as in the books; the
 *   new loan's fullest twelve months of instalments are added in full (no tax saving on its interest: errs low).
 * - On the security: the value offered times the loan-to-value.
 * - The amount applied for.
 * The fullest twelve months of instalments, per rupee, are worked twice: from the month-by-month schedule (engine/loan.ts)
 * and from the closed-form months (engine/dscr-check.ts). The schedule is linear in the amount, so a rupee's figure times
 * the loan is the loan's. The amounts are withheld when the two disagree by more than a rupee.
 */
import DATA from './data/dscr.json';
import { loanNeeds, pastStatement, type Blocked, type Definition, type Needs, type PastYear } from './dscr';
import { monthsCheck } from './dscr-check';
import { months, type LoanTerms } from './loan';

export const PAST_SIZING = DATA.pastSizing;

/** The loan's terms but its amount: what a year's instalments per rupee need. */
export type SizingTerms = Omit<LoanTerms, 'amount' | 'alongside'>;
export interface SizingInput {
  /** The audited years, any order (the last three are used). */
  past: PastYear[];
  def: Definition;
  terms: Partial<SizingTerms>;
  /** The value of the property or asset offered as security, and the loan-to-value in per cent. */
  value?: number;
  ltvPct?: number;
  /** The amount applied for (absent: the lower of the other two). */
  asked?: number;
  /** The first projected year: an audited year must come before it. */
  before?: string;
  /** The DSCR each year must keep (absent: the data's minimum). */
  minimum?: number;
}
/** One audited year: its cash available and debt service from the books, and the largest loan it carries. */
export interface SizingYear { fy: string; available: number; service: number; most: number }
export type SizingBy = 'books' | 'security' | 'asked';
export interface Sizing {
  /** A year's instalments per rupee of loan, at their fullest twelve months. */
  perRupee: number;
  years: SizingYear[];
  /** The three amounts; `asked` absent when none was given. */
  books: number; security: number; asked?: number;
  /** The largest loan: the lowest of the three, and which one sets it (the books first on a tie). */
  amount: number; by: SizingBy;
  /** The audited year that sets the books' amount, and the DSCR of each year at the largest loan. */
  tightest: string; dscrAt: { fy: string; dscr: number }[];
  /** Each audited year's DSCR with this loan's instalments at the amount applied for (the owner, 22-11-2026), when given. */
  dscrAsked?: { fy: string; dscr: number }[];
  minimum: number;
}

/** One limit on the loan: the years ahead (the projection's largest loan), the books of the audited years, or the security. */
export type LimitBy = 'ahead' | 'books' | 'security';
export interface Limit { by: LimitBy; amount: number }
/** The one largest loan the page shows (the owner, 22-11-2026: "two loan amounts can cause confusion"): the lowest of the
 * limits that apply, and which one sets it (the first given wins a tie). The amount applied for is not a limit here; the
 * page sets it beside the answer. */
export interface Largest { amount: number; by: LimitBy; limits: Limit[] }
export function oneLargest(limits: Limit[]): Largest | undefined {
  const ok = limits.filter((l) => isNum(l.amount) && l.amount >= 0);
  if (!ok.length) return undefined;
  const low = ok.reduce((a, l) => (l.amount < a.amount ? l : a));
  return { amount: low.amount, by: low.by, limits: ok };
}

const UNIT = 100000;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const blocked = (where: string): Blocked => ({ blocked: `The two computations disagree on ${where}, so no figures are shown. Please report this.` });

/** The largest sum of any twelve months in a row (all of them when the loan is shorter). */
function fullestYear(paid: number[]): number {
  let best = 0;
  for (let i = 0; i < paid.length; i++) {
    let sum = 0;
    for (let j = i; j < Math.min(paid.length, i + 12); j++) sum += paid[j];
    best = Math.max(best, sum);
  }
  return best;
}

export const SIZING_LABELS = { value: 'Value of the property or asset offered as security', ltvPct: 'Loan as a % of that value (LTV)' };
export const SIZING_AUDITED = 'The audited years\' figures';

export function pastSizing(input: SizingInput): Sizing | Needs | Blocked {
  const needs = loanNeeds({ ...input.terms, amount: 1 } as LoanTerms).map((n) => `The loan: ${n.charAt(0).toLowerCase()}${n.slice(1)}`);
  if (!isNum(input.value)) needs.push(SIZING_LABELS.value); else if (input.value <= 0) needs.push(`${SIZING_LABELS.value}, above zero`);
  if (!isNum(input.ltvPct)) needs.push(SIZING_LABELS.ltvPct); else if (input.ltvPct <= 0 || input.ltvPct > 100) needs.push(`${SIZING_LABELS.ltvPct}, above 0 and at most 100`);
  if (input.asked !== undefined && (!isNum(input.asked) || input.asked <= 0)) needs.push('The amount applied for, above zero');
  if (!input.past.length) needs.push(SIZING_AUDITED);
  const latest = [...input.past].sort((a, b) => (a.fy < b.fy ? -1 : 1)).slice(-PAST_SIZING.years);
  const st = latest.length ? pastStatement(latest, input.def, input.before) : undefined;
  if (st && 'needs' in st) needs.push(...st.needs);
  if (needs.length) return { needs };
  if (st && 'blocked' in st) return st;
  const rows = (st as Exclude<typeof st, Needs | Blocked | undefined>).statement.rows;

  const t: LoanTerms = { ...(input.terms as SizingTerms), amount: UNIT };
  const k = fullestYear(months(t).map((m) => m.paid)) / UNIT, k2 = fullestYear(monthsCheck(t).map((m) => m.paid)) / UNIT;
  const b = input.minimum ?? PAST_SIZING.minimum;
  // A year carries a loan L while available ÷ (service + L × k) ≥ b: L ≤ (available ÷ b − service) ÷ k. None when the
  // books leave no room (a loss, or debt service already at the limit).
  const mostOf = (available: number, service: number, perRupee: number) => {
    const room = available / b - service;
    return room > 0 && perRupee > 0 ? Math.floor(room / perRupee) : 0;
  };
  const years = rows.map((r) => ({ fy: r.fy, available: r.available, service: r.service, most: mostOf(r.available, r.service, k) }));
  // The check: the closed-form months' rupee, and the year's limit worked the other way round (cash less the minimum's
  // share of the service, over the minimum's share of a rupee's instalments).
  for (const y of years) {
    const room = y.available - b * y.service, again = room > 0 && k2 > 0 ? Math.floor(room / (b * k2)) : 0;
    if (Math.abs(again - y.most) > 1) return blocked(`the largest loan the books carry in ${y.fy}`);
  }
  const tight = years.reduce((a, y) => (y.most < a.most ? y : a), years[0]);
  const books = tight.most, security = Math.floor((input.value as number) * (input.ltvPct as number) / 100);
  const options: [SizingBy, number][] = [['books', books], ['security', security], ...(input.asked !== undefined ? [['asked', input.asked] as [SizingBy, number]] : [])];
  const [by, amount] = options.reduce((a, o) => (o[1] < a[1] ? o : a));
  const dscrAt = years.map((y) => ({ fy: y.fy, dscr: y.available / (y.service + amount * k) }));
  // At the largest loan every year keeps the minimum (to the rounding of a rupee).
  if (amount > 0 && dscrAt.some((d) => d.dscr < b - 1e-6)) return blocked('the DSCR at the largest loan');
  const asked = input.asked;
  return {
    perRupee: k, years, books, security, ...(asked !== undefined ? { asked } : {}), amount, by, tightest: tight.fy, dscrAt,
    ...(asked !== undefined ? { dscrAsked: years.map((y) => ({ fy: y.fy, dscr: y.available / (y.service + asked * k) })) } : {}), minimum: b,
  };
}
