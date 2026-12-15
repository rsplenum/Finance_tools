/**
 * The engine plumbing the three concept demos share, lifted from v1's adapter (site/src/demo/dscr/case.ts): the facts
 * the borrower gives become an engine case built only from engine parts, and every figure a concept draws is read from
 * the engine's answer. Nothing here works out an amount, a ratio or a verdict. Adjusting the loan changes the engine's
 * inputs (amount, period) and runs the engine again.
 */
import { amortization, drawingsOfYear, fyRange, loanTimeline, maxLoanAmount, PRESETS, shortestRepayment, testedAverage, type Definition, type Plan, type Row, type Statement, type Target } from '../../../../../engine/dscr';
import { cashShort, runDscr, DSCR_AS_TYPED, type DscrCase } from '../../../../../engine/dscr-plan';
import { fyOf, type LoanTerms } from '../../../../../engine/loan';
import { emisByYear, series } from '../../../../../engine/project';
import { BORROWERS, taxByWho } from '../../../../../engine/tax';
import { LEVELS } from '../../../../../engine/ratios';
import DEFAULTS from '../../../../../engine/data/defaults.json';
import { plainWhy } from './format';

export type BorrowerId = 'proprietor' | 'firm' | 'company';
/** What the borrower has said. An absent key has not been answered; 0 is an answer ("none"). */
export interface Facts {
  borrower?: BorrowerId;
  profit?: number; depreciation?: number; cc?: number;
  growth?: number;
  emi?: number; drawings?: number;
  amount?: number; rate?: number; years?: number;
}
export type FactId = keyof Facts;

/** The borrower kinds, in the engine's words. */
export const BORROWER_CHOICES = (['proprietor', 'firm', 'company'] as BorrowerId[]).map((id) => ({ id, label: BORROWERS.find((b) => b.id === id)?.label ?? id }));
export const borrowerLabel = (b?: BorrowerId) => BORROWER_CHOICES.find((c) => c.id === b)?.label ?? '';

type Assumption = { id: string; what?: string; value: unknown; shown: string; why?: string; reason?: string };
const ASSUMED = (DEFAULTS as unknown as { assumptions: Assumption[] }).assumptions;
const assumed = (id: string) => ASSUMED.find((a) => a.id === id);
export const TARGET: Target = assumed('target')?.value as Target;
const DEF: Definition = (PRESETS.find((p) => p.id === (assumed('method')?.value ?? 'common')) ?? PRESETS[0]).choice as Definition;
/** The longest repayment the engine allows, in months (ratios.json term). */
export const LONGEST_MONTHS: number = LEVELS.term.longestMonths;

/** A stated assumption the engine uses where no fact was asked: its words and its reason (engine/data/defaults.json). */
export interface Stated { id: string; what?: string; shown: string; why: string }
export function statedFor(f: Facts): Stated[] {
  const out: Stated[] = [];
  const add = (id: string) => { const x = assumed(id); if (x) out.push({ id, shown: x.shown, why: plainWhy(x.why ?? x.reason ?? ''), ...(x.what ? { what: x.what } : {}) }); };
  add(f.borrower === 'proprietor' ? 'proprietorTax' : f.borrower === 'company' ? 'companyTax' : 'tax');
  if (f.borrower && f.borrower !== 'proprietor') add('promoters');
  add('lossesBefore'); add('nonCash'); add('start');
  add('margin'); if ((f.cc ?? 0) > 0) add('interest'); add('depreciation');
  if ((f.emi ?? 0) > 0) add('runningEnd');
  if ((f.drawings ?? 0) > 0) add('drawingsFlat');
  add('loanStart'); add('method'); add('target');
  return out;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** The facts the engine needs from this borrower, in the order a person tells them. */
export function factsNeeded(f: Facts): FactId[] {
  const ids: FactId[] = ['borrower', 'profit', 'depreciation', 'cc', 'growth', 'emi'];
  if (f.borrower === 'proprietor') ids.push('drawings');
  ids.push('amount', 'rate', 'years');
  return ids;
}
export const isGiven = (f: Facts, id: FactId) => (id === 'borrower' ? !!f.borrower : isNum(f[id]));
export const missingOf = (f: Facts): FactId[] => factsNeeded(f).filter((id) => !isGiven(f, id));

const thisMonth = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** The engine case, from engine parts only (as v1): the years through the longest repayment, each year by the engine's
 * series rules, running EMIs by emisByYear, drawings by drawingsOfYear, the tax by who borrows. */
export function buildCase(f: Facts, today = new Date()): { case: DscrCase } | { needs: string[] } {
  const miss = missingOf(f);
  if (miss.length) return { needs: miss };
  const disbursed = thisMonth(today), first = fyOf(today.getFullYear(), today.getMonth() + 1);
  const count = Math.ceil((LONGEST_MONTHS + 12) / 12) + 1, years = fyRange(first, count);
  const grow = (v: number, label: string) => series(f.growth ? { kind: 'grow', first: v, pct: f.growth } : { kind: 'same', first: v }, count, label, years[0]);
  const pbdit = grow(f.profit as number, 'Profit before interest, depreciation and tax');
  const cc = grow(f.cc as number, 'Cash credit interest');
  const dep = series({ kind: 'same', first: f.depreciation as number }, count, 'Depreciation', years[0]);
  const emis = (f.emi as number) > 0 ? emisByYear([{ emi: f.emi }], years, 'Running EMIs') : years.map(() => 0);
  const needs = [pbdit, cc, dep, emis].flatMap((r) => (Array.isArray(r) ? [] : 'needs' in r ? r.needs : [r.blocked]));
  if (needs.length) return { needs };
  const taxBy = taxByWho(f.borrower);
  const drawings = f.borrower === 'proprietor' ? drawingsOfYear(f.drawings as number) : 0;
  const proj = years.map((fy, i) => ({
    fy, pbdit: (pbdit as number[])[i], depreciation: (dep as number[])[i], interestOther: (cc as number[])[i], existingEmis: (emis as number[])[i],
    assetIncome: 0, nonCash: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, ...(taxBy ? { taxBy } : {}), ...(drawings ? { drawings } : {}),
  }));
  const loan: LoanTerms = { amount: f.amount as number, ratePct: f.rate as number, disbursed, moratoriumMonths: 0, instalments: Math.round((f.years as number) * 12), frequency: 'monthly', style: 'emi' };
  const t = loanTimeline(loan);
  if (!('years' in t)) return { needs: t.needs };
  return { case: { proj, shown: t.years.length, loan, def: DEF, target: TARGET } };
}

/** One year of the loan's life, as the engine gives it, with what a picture of it needs. */
export interface Year {
  fy: string;
  available: number;          // statement.rows[].available: cash for the loan payments
  service: number;            // statement.rows[].service: the loan payments
  dscr?: number;              // statement.rows[].dscr
  short: boolean;             // dscr below the lowest-year benchmark
  lowest: boolean;            // the engine's weakest year (statement.minimum.fy)
  pbdit?: number; tax?: number; cc?: number; drawings?: number; pat?: number; emisNow?: number; newInterest?: number; newPrincipal?: number;
}
export interface Result {
  plan: Plan; statement: Statement; loan: LoanTerms; years: Year[];
  /** The weakest year and its DSCR (statement.minimum), the average the engine tests (testedAverage). */
  lowest?: { fy: string; dscr: number; available: number; service: number };
  average?: number;
  /** cashShort: the rupees short in the weakest year and on the average. */
  shortLowest?: number; shortAverage?: number;
  meetsLowest: boolean; meetsAverage: boolean;
  dryYear?: string;
  emi: number; totalInterest: number; first: string; last: string;
  /** The engine's solvers on this case: the most it can borrow on these terms, the shortest period that works. */
  fitAmount?: number; fitMonths?: number;
  schedule: { fy: string; interest: number; principal: number; closing: number }[];
}

const rowShort = (r: Row, t: Target) => r.dscr !== undefined && t.minimum !== undefined && r.dscr < t.minimum;

/** The engine's answer for the facts as given, or what it still needs. */
export function run(f: Facts): Result | { needs: string[] } {
  const b = buildCase(f);
  if ('needs' in b) return b;
  const c = b.case, r = runDscr(c, DSCR_AS_TYPED);
  if (!('statement' in r)) return { needs: 'needs' in r ? r.needs : [r.blocked] };
  const s = r.statement, loan = c.loan, short = cashShort(s, c.target, c.def);
  const low = s.minimum && s.rows.find((x) => x.fy === s.minimum?.fy);
  const avg = testedAverage(s);
  const profit = new Map(r.profit.map((p) => [p.fy, p]));
  const parts = new Map(r.years.map((y) => [y.fy, y]));
  const years: Year[] = s.rows.filter((x) => x.counted).map((x) => {
    const p = profit.get(x.fy), q = parts.get(x.fy);
    return {
      fy: x.fy, available: x.available, service: x.service, dscr: x.dscr, short: rowShort(x, c.target), lowest: x.fy === s.minimum?.fy,
      pbdit: p?.pbdit, tax: p?.tax, cc: p?.interestOther, pat: p?.pat, drawings: q?.drawings ?? 0, emisNow: q?.existingEmis ?? 0, newInterest: q?.interestTL, newPrincipal: q?.principalTL,
    };
  });
  const am = amortization(loan), t = loanTimeline(loan);
  const { amount: _a, ...noAmount } = loan, { instalments: _i, ...noTerm } = loan;
  const m = maxLoanAmount(c.proj, noAmount, c.def, c.target, c.start), sh = shortestRepayment(c.proj, noTerm, c.def, c.target, c.start);
  const dry = s.rows.find((x) => x.counted && x.available <= 0);
  return {
    plan: r, statement: s, loan, years,
    ...(low && s.minimum ? { lowest: { fy: low.fy, dscr: s.minimum.dscr, available: low.available, service: low.service } } : {}),
    ...(avg !== undefined ? { average: avg } : {}),
    ...(short.lowest ? { shortLowest: short.lowest.amount } : {}), ...(short.average !== undefined ? { shortAverage: short.average } : {}),
    meetsLowest: !!s.minimum && c.target.minimum !== undefined && s.minimum.dscr >= c.target.minimum,
    meetsAverage: avg !== undefined && c.target.average !== undefined && avg >= c.target.average,
    ...(dry ? { dryYear: dry.fy } : {}),
    emi: 'level' in am ? am.level : 0, totalInterest: 'totalInterest' in am ? am.totalInterest : 0,
    first: 'years' in t ? t.firstInstalment : '', last: 'years' in t ? t.lastInstalment : '',
    ...('amount' in m ? { fitAmount: m.amount } : {}), ...('instalments' in sh ? { fitMonths: sh.instalments } : {}),
    schedule: 'years' in am ? am.years.map((d) => ({ fy: d.fy, interest: d.interest, principal: d.principal, closing: d.closing })) : [],
  };
}
export const works = (r: Result) => r.meetsLowest && r.meetsAverage && !r.dryYear;

/** A fictional case for the demos: Sharma Traders, a proprietor. No real borrower. */
export const SAMPLE: { name: string; facts: Facts } = {
  name: 'Sharma Traders',
  facts: { borrower: 'proprietor', profit: 1200000, depreciation: 100000, cc: 0, growth: 10, emi: 25000, drawings: 40000, amount: 2500000, rate: 11, years: 5 },
};

/**
 * The figure map: every figure the concepts show, and the engine function and field it comes from.
 */
export const FIGURES: Record<string, string> = {
  'Cash for the loan payments, a year': 'planStatement → statement.rows[].available',
  'Loan payments, a year': 'statement.rows[].service',
  'DSCR, a year': 'statement.rows[].dscr',
  'Weakest year and its DSCR': 'statement.minimum',
  'Average DSCR': 'testedAverage(statement)',
  'Short in rupees': 'cashShort(statement, target, def).lowest.amount, .average',
  'Benchmarks': 'engine/data/defaults.json target.value',
  'Tax, cash credit interest, profit after tax': 'plan.profit[].tax, .interestOther, .pat',
  'Take-home a year': 'plan.years[].drawings',
  'EMIs now, a year': 'plan.years[].existingEmis',
  'New loan interest and repayment, a year': 'plan.years[].interestTL, .principalTL',
  'EMI, interest over the loan': 'amortization(loan).level, .totalInterest',
  'Most it can borrow': 'maxLoanAmount(proj, loan without amount, def, target).amount',
  'Shortest period that works': 'shortestRepayment(proj, loan without instalments, def, target).instalments',
};
