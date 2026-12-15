/**
 * The DSCR demo's adapter: the borrower's five steps of answers become an engine case (DscrCase), built only from engine
 * parts, and everything the screen and the report draw is read from the engine's answer. Nothing here works out an amount,
 * a ratio or a verdict: each figure shown names the engine function and field it comes from (FIGURES below).
 */
import { amortization, drawingsOfYear, fyRange, loanTimeline, maxLoanAmount, PRESETS, shortestRepayment, testedAverage, type Definition, type Plan, type Statement, type Target } from '../../../../engine/dscr';
import { cashShort, makeDscrPlan, runDscr, withDscrLevers, moreRoom, DSCR_AS_TYPED, type DscrCase, type DscrLevers, type DscrPlan } from '../../../../engine/dscr-plan';
import { fyOf, type LoanTerms } from '../../../../engine/loan';
import { emisByYear, series } from '../../../../engine/project';
import { BORROWERS, taxByWho } from '../../../../engine/tax';
import DEFAULTS from '../../../../engine/data/defaults.json';
import DSCR_DATA from '../../../../engine/data/dscr.json';
import { plainWhy } from '../kit/format';
import { LEVELS } from '../../../../engine/ratios';

export type BorrowerId = 'proprietor' | 'firm' | 'company';
/** What the borrower has said. A key that is absent has not been answered; 0 from a None tap is an answer. */
export interface DscrAnswers {
  borrower?: BorrowerId;
  profit?: number; depreciation?: number; cc?: number;
  growth?: number;
  emi?: number; drawings?: number;
  amount?: number; rate?: number; years?: number;
}

/** The borrower kinds, in the engine's words. */
export const BORROWER_CHOICES = (['proprietor', 'firm', 'company'] as BorrowerId[]).map((id) => ({ id, label: BORROWERS.find((b) => b.id === id)?.label ?? id }));
/** The EMI question in the engine's data, by borrower (dscr.json existingEmis.byBorrower). */
export const emiAsk = (b?: BorrowerId): string =>
  ((DSCR_DATA as unknown as { existingEmis: { byBorrower: Record<string, { ask: string }> } }).existingEmis.byBorrower[b ?? 'firm']?.ask) ?? 'EMIs a month on running loans';

type Assumption = { id: string; what?: string; value: unknown; shown: string; why?: string; reason?: string };
const ASSUMED = (DEFAULTS as unknown as { assumptions: Assumption[] }).assumptions;
export const assumed = (id: string) => ASSUMED.find((a) => a.id === id);
export const TARGET: Target = assumed('target')?.value as Target;
export const DEF: Definition = (PRESETS.find((p) => p.id === (assumed('method')?.value ?? 'common')) ?? PRESETS[0]).choice as Definition;
/** The longest repayment the engine allows, in months (ratios.json term). */
export const LONGEST_MONTHS: number = LEVELS.term.longestMonths;

/** A stated assumption shown in place of a fact not asked: the engine data's words and reason. */
export interface Stated { id: string; shown: string; why: string; what?: string; at: 'borrower' | 'pl' | 'growth' | 'monthly' | 'loan' }
/** The stand-ins this case leans on, each placed under the answer it belongs to (and all of them on the report's last page). */
export function statedFor(a: DscrAnswers): Stated[] {
  const out: Stated[] = [];
  const add = (id: string, at: Stated['at']) => { const x = assumed(id); if (x) out.push({ id, shown: x.shown, why: plainWhy(x.why ?? x.reason ?? ''), at, ...(x.what ? { what: x.what } : {}) }); };
  add(a.borrower === 'proprietor' ? 'proprietorTax' : a.borrower === 'company' ? 'companyTax' : 'tax', 'borrower');
  if (a.borrower !== 'proprietor') add('promoters', 'borrower');
  add('lossesBefore', 'pl'); add('nonCash', 'pl'); add('start', 'pl');
  add('margin', 'growth'); if ((a.cc ?? 0) > 0) add('interest', 'growth'); add('depreciation', 'growth');
  if ((a.emi ?? 0) > 0) add('runningEnd', 'monthly');
  if ((a.drawings ?? 0) > 0) add('drawingsFlat', 'monthly');
  add('loanStart', 'loan'); add('method', 'loan'); add('target', 'loan');
  return out;
}

const thisMonth = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** The facts each step still lacks, as the step's own words. */
export function missingOf(a: DscrAnswers): string[] {
  const m: string[] = [];
  if (!a.borrower) m.push('who borrows');
  for (const [k, w] of [['profit', 'profit'], ['depreciation', 'depreciation'], ['cc', 'cash credit interest'], ['growth', 'sales growth'], ['emi', 'EMIs'], ['amount', 'loan amount'], ['rate', 'interest rate'], ['years', 'repayment period']] as const)
    if (!isNum(a[k])) m.push(w);
  if (a.borrower === 'proprietor' && !isNum(a.drawings)) m.push('money taken home');
  return m;
}

export type Built = { case: DscrCase } | { needs: string[] };
/** The engine case, from engine parts only: the years through the longest repayment, each year's figures by the engine's
 * series rules, running EMIs by emisByYear, drawings by drawingsOfYear, the tax by who borrows. */
export function buildCase(a: DscrAnswers, today = new Date()): Built {
  const miss = missingOf(a);
  if (miss.length) return { needs: miss };
  const disbursed = thisMonth(today), first = fyOf(today.getFullYear(), today.getMonth() + 1);
  const count = Math.ceil((LONGEST_MONTHS + 12) / 12) + 1, years = fyRange(first, count);
  const grow = (first: number, label: string) => series(a.growth ? { kind: 'grow', first, pct: a.growth } : { kind: 'same', first }, count, label, years[0]);
  const pbdit = grow(a.profit as number, 'Profit before interest, depreciation and tax');
  const cc = grow(a.cc as number, 'Cash credit interest');
  const dep = series({ kind: 'same', first: a.depreciation as number }, count, 'Depreciation', years[0]);
  const emis = (a.emi as number) > 0 ? emisByYear([{ emi: a.emi }], years, 'Running EMIs') : years.map(() => 0);
  const needs = [pbdit, cc, dep, emis].flatMap((r) => (Array.isArray(r) ? [] : 'needs' in r ? r.needs : [r.blocked]));
  if (needs.length) return { needs };
  const taxBy = taxByWho(a.borrower);
  const drawings = a.borrower === 'proprietor' ? drawingsOfYear(a.drawings as number) : 0;
  const proj = years.map((fy, i) => ({
    fy, pbdit: (pbdit as number[])[i], depreciation: (dep as number[])[i], interestOther: (cc as number[])[i], existingEmis: (emis as number[])[i],
    assetIncome: 0, nonCash: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, ...(taxBy ? { taxBy } : {}), ...(drawings ? { drawings } : {}),
  }));
  const loan: LoanTerms = { amount: a.amount as number, ratePct: a.rate as number, disbursed, moratoriumMonths: 0, instalments: Math.round((a.years as number) * 12), frequency: 'monthly', style: 'emi' };
  const t = loanTimeline(loan);
  if (!('years' in t)) return { needs: t.needs };
  return { case: { proj, shown: t.years.length, loan, def: DEF, target: TARGET } };
}

/** One strip: a level of the test, its cash for the loans (the wall) against its loan payments, on the shared scale. */
export interface StripModel {
  key: 'lowest' | 'all';
  title: string;           // "Lowest year, FY 2027-28" / "All years"
  available: number;       // the wall: cash for the loan payments
  service: number;         // the loan payments
  dscr: number;            // the level's DSCR
  target: number;          // its benchmark
  short?: number;          // cashShort's rupees, when short
  meets: boolean;
}
export type Verdict = 'meets' | 'lowest' | 'average' | 'both' | 'dry';
export interface DscrResult {
  plan: Plan; statement: Statement; loan: LoanTerms; strips: StripModel[]; verdict: Verdict; dryYear?: string;
  emi: number; totalInterest: number; first: string; last: string;
}

/** The engine's answer read into what the screen draws. */
export function resultOf(c: DscrCase, l: DscrLevers = DSCR_AS_TYPED): DscrResult | { needs: string[] } {
  const r = runDscr(c, l);
  if (!('statement' in r)) return { needs: 'needs' in r ? r.needs : [r.blocked] };
  const s = r.statement, { loan } = withDscrLevers(c, l), short = cashShort(s, c.target, c.def);
  const low = s.minimum && s.rows.find((x) => x.fy === s.minimum?.fy);
  const avg = testedAverage(s), useWithout = s.without !== undefined && avg === s.without.average && s.without.average < (s.average ?? Infinity);
  const strips: StripModel[] = [];
  if (low && s.minimum) strips.push({ key: 'lowest', title: `Lowest year, FY ${low.fy}`, available: low.available, service: low.service, dscr: s.minimum.dscr, target: c.target.minimum as number, short: short.lowest?.amount, meets: s.minimum.dscr >= (c.target.minimum as number) });
  if (avg !== undefined && s.total) {
    const base = useWithout && s.without ? s.without : s.total;
    strips.push({ key: 'all', title: useWithout && s.without ? `All years but FY ${s.without.fy}` : 'All years', available: base.available, service: base.service, dscr: avg, target: c.target.average as number, short: useWithout ? undefined : short.average, meets: avg >= (c.target.average as number) });
  }
  const dry = s.rows.find((x) => x.counted && x.available <= 0);
  const lowShort = strips[0] && !strips[0].meets, avgShort = strips[1] && !strips[1].meets;
  const verdict: Verdict = dry ? 'dry' : lowShort && avgShort ? 'both' : lowShort ? 'lowest' : avgShort ? 'average' : 'meets';
  const am = amortization(loan), t = loanTimeline(loan);
  return {
    plan: r, statement: s, loan, strips, verdict, dryYear: dry?.fy,
    emi: 'level' in am ? am.level : 0, totalInterest: 'totalInterest' in am ? am.totalInterest : 0,
    first: 'years' in t ? t.firstInstalment : '', last: 'years' in t ? t.lastInstalment : '',
  };
}

/** The amortization by financial year, for the report's schedule page. */
export const scheduleOf = (loan: LoanTerms) => { const am = amortization(loan); return 'years' in am ? am.years : []; };

/** The notch labels on the levers, from the engine's own solvers on the case as it stands now. */
export function notches(c: DscrCase, l: DscrLevers): { amount?: number; instalments?: number; profit?: number } {
  const y = withDscrLevers(c, l), out: { amount?: number; instalments?: number; profit?: number } = {};
  const { amount: _a, ...rest } = y.loan;
  const m = maxLoanAmount(y.proj, rest, c.def, c.target, c.start);
  if ('amount' in m) out.amount = m.amount;
  const { instalments: _i, ...rest2 } = y.loan;
  // shortestRepayment needs the years the longest repayment reaches
  const s = shortestRepayment(c.proj, rest2, c.def, c.target, c.start);
  if ('instalments' in s) out.instalments = s.instalments;
  return out;
}

/** The profit this year that meets both benchmarks with nothing else changed: the engine plan with the loan held. */
export function profitNeeded(c: DscrCase, l: DscrLevers): number | undefined {
  const p = makeDscrPlan(c, { held: { cut: l.cut, more: l.more } });
  if (!('levers' in p) || !p.works) return undefined;
  return withDscrLevers(c, { ...l, profit: p.levers.profit }).proj[0].pbdit;
}

/** Make it work: the engine's plan, within the borrower's own money and with the period held when locked. */
export function makeItWork(c: DscrCase, most: number, keepPeriod: boolean, l: DscrLevers): DscrPlan | undefined {
  const p = makeDscrPlan(c, { most, held: keepPeriod ? { more: l.more } : {} });
  return 'levers' in p ? p : undefined;
}
export { moreRoom, withDscrLevers, DSCR_AS_TYPED, type DscrLevers, type DscrCase };

/**
 * The figure map: every figure the DSCR demo shows, and the engine function and field it comes from.
 */
export const FIGURES: Record<string, string> = {
  'Strip "Lowest year": cash for the loans': 'planStatement → statement.rows[fy = statement.minimum.fy].available',
  'Strip "Lowest year": loan payments': 'planStatement → statement.rows[fy = statement.minimum.fy].service',
  'Strip "Lowest year": DSCR': 'planStatement → statement.minimum.dscr',
  'Strip "Lowest year": short ₹': 'cashShort(statement, target, def).lowest.amount',
  'Strip "All years": cash for the loans': 'statement.total.available (statement.without.available when testedAverage chose it)',
  'Strip "All years": loan payments': 'statement.total.service (statement.without.service when testedAverage chose it)',
  'Strip "All years": DSCR': 'testedAverage(statement)',
  'Strip "All years": short ₹': 'cashShort(statement, target, def).average',
  'Benchmarks 1.25 and 1.50': 'engine/data/defaults.json target.value',
  'Verdict word (Meets / Short)': 'statement.minimum.dscr and testedAverage against target (shortfall order)',
  'Year by year: cash, payments, DSCR': 'statement.rows[].available, .service, .dscr',
  'Year by year: profit after tax': 'plan.profit[].pat',
  'EMI a month': 'amortization(loan).level',
  'Interest over the loan': 'amortization(loan).totalInterest',
  'First and last instalment': 'loanTimeline(loan).firstInstalment, .lastInstalment',
  'Repayment schedule': 'amortization(loan).years[].interest, .principal, .closing',
  'Lever: loan amount now': 'withDscrLevers(case, levers).loan.amount',
  'Lever: repayment period now': 'withDscrLevers(case, levers).loan.instalments',
  'Notch: works at ₹X or less': 'maxLoanAmount(proj, loan without amount, def, target).amount',
  'Notch: shortest period that works': 'shortestRepayment(proj, loan without instalments, def, target).instalments',
  'Profit that meets both benchmarks': 'withDscrLevers(case, {...levers, profit: makeDscrPlan(case, held).levers.profit}).proj[0].pbdit',
  'Make it work': 'makeDscrPlan(case, {most: own money, held: {more} when the period is kept}).levers',
  'Stated assumptions and reasons': 'engine/data/defaults.json assumptions[id].shown, .why',
};
