/**
 * The projections page's state and view (PROJ1). The state holds what was typed, as typed: whether the books are
 * audited, last year's books (and the year before's when they are not), this year's sales expected, the growth rate,
 * the More options, and the changes picked from "Make it work". The view is the engine's projection
 * (engine/projections.ts) read by the CMA's own forms (`viewOf` in cma/model.ts), its years named as this page names
 * them, the limit of the first projected year, and every ratio against its level. Every figure is the engine's (rule 12).
 */
import { partnersIn, type PartnersText } from '../partners-in';
import { duesIn, type DuesText } from '../dues-in';
import { HEADS, overLimit, subtotalsOf, type Cma, type CmaYear, type HeadId, type Subtotals } from '../../../engine/cma';
import { castCma } from '../../../engine/cast-cma';
import { AHEAD_IDS, pastAsked, project, projYearName, projYears, PROJ_DATA, type AheadId, type PastId, type ProjInput, type Projection } from '../../../engine/projections';
import { nearCheck } from '../../../engine/ratios';
import { LEVER_ORDER, projCollateralNeeded, projDiagnose, type LeverId, type ProjFixes } from '../../../engine/projections-fix';
import { inr } from '../../../engine/util';
import { borrowerOf, partnersTotal, taxByWho, withTaxedAsBooked } from '../../../engine/tax';
import { questionsLeft, ALL_ANSWERED, verdictWords } from '../verdict';
import { fitted } from './choices';
import { amountOf, emptyState as cmaEmpty, tidyAmount, viewOf, type CmaState, type CmaView, type ViewTable } from '../cma/model';
import { rupees as rs } from '../money';
import { projMendOf, type ProjCause } from '../../../engine/mend-proj';
import type { Bar } from '../../../engine/mend';
import { SHORT_OF, upRupees } from '../board-model';
import { ratio, type CauseView, type MendHeadView } from '../worked/Mend';
import { P } from './words';

export { tidyAmount, amountOf };
export type Books = Record<HeadId, string>;
export interface ProjFacts { name: string; lender: string; preparedBy: string }
export interface ProjState {
  startYear: number;
  audited: '' | 'yes' | 'no';
  books: Record<PastId, Books>;
  /** How the books are given (FLOW3, the walk's third step): typed, read from the statement, or the CMA's. Unset while not chosen. */
  way?: 'type' | 'read' | 'cma';
  estSales: string; growth: string;
  /** Who runs the business (tax.json's ids), so who pays the tax: on the default path (PROJ1b). */
  borrower: string;
  // More options: the year now running is `startYear` (today's by default); the rates and the instalment in place of the
  // books'; intangible assets in each past year's books.
  tlRate: string; tlEmi: string; wcRate: string; intangibles: Record<PastId, string>;
  existingLimit: string; quasi: boolean; collateral: string; limitCase: '' | 'fresh';
  /** T13 (LAW1b), More options, for a firm: its partners’ pay and interest a year, and the rate the deed pays (`site/src/Partners.tsx`). */
  partners?: PartnersText;
  /** T6 (LAW1c), More options: the dues unpaid at the return's date, the year they are for and the year paid (`site/src/Dues.tsx`). */
  dues?: DuesText;
  /** DSCR8f (D-POL-30), Professional: a company's regular rate's id (engine/data/tax.json `companyRegular`); absent, the
   * concessional regime of section 200, the stated assumption (defaults.json `companyTax`). */
  companyRegime?: string;
  /** The changes picked from "Make it work", as figures typed ('' while none). */
  levers: Record<LeverId, string>;
  doc: ProjFacts;
}

const blankBooks = () => Object.fromEntries(HEADS.map((h) => [h.id, ''])) as Books;
export const blankLevers = () => Object.fromEntries(LEVER_ORDER.map((id) => [id, ''])) as Record<LeverId, string>;
export const emptyState = (startYear: number): ProjState => ({
  startYear, audited: '', books: { before: blankBooks(), last: blankBooks() }, estSales: '', growth: '',
  borrower: '', tlRate: '', tlEmi: '', wcRate: '', intangibles: { before: '', last: '' }, existingLimit: '', quasi: false, collateral: '', limitCase: '', levers: blankLevers(), doc: { name: '', lender: '', preparedBy: '' },
});

/** The example that falls short (WS2): fictional case Q, a firm with two unaudited years whose projections miss their
 *  benchmarks, worked by hand in tests/projections.test.ts (which holds this state to tests/proj-cases.ts). Its own years. */
const Q_BEFORE: Record<HeadId, number> = {
  sales: 18500000, otherIncome: 45000, materials: 12025000, otherDirect: 1850000, employees: 1300000, sga: 950000,
  depreciation: 700000, wcInterest: 540000, tlInterest: 280000, tax: 225000, drawings: 472500,
  capital: 500000, reserves: 23250, promoterLoans: 200000, termLoans: 2800000, tlDue12: 400000, bankWc: 5400000,
  creditors: 2000000, otherCl: 380000, netBlock: 4000000, nonCurrent: 100000, stock: 3100000, debtors: 3300000, cash: 53250, otherCa: 750000,
};
const Q_LAST: Record<HeadId, number> = {
  sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000,
  depreciation: 600000, wcInterest: 580000, tlInterest: 240000, tax: 307500, drawings: 645750,
  capital: 500000, reserves: 300000, promoterLoans: 200000, termLoans: 2400000, tlDue12: 400000, bankWc: 5800000,
  creditors: 2200000, otherCl: 400000, netBlock: 3400000, nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 500000, otherCa: 800000,
};
const typed = (r: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, inr(r[h.id])])) as Books;
export function shortState(): ProjState {
  const b = emptyState(2026);
  return { ...b, audited: 'no', borrower: 'firm', books: { before: typed(Q_BEFORE), last: typed(Q_LAST) }, growth: '10',
    doc: { name: 'Kaveri Fabricators', lender: 'Any bank', preparedBy: '' } };
}

/** A worked example (fictional case P, ₹2 crore last year, ₹2.16 crore this year, 10% growth). */
export function exampleState(startYear: number): ProjState {
  const b = emptyState(startYear);
  const vals: Record<HeadId, string> = {
    sales: '2,00,00,000', otherIncome: '50,000', materials: '1,30,00,000', otherDirect: '20,00,000',
    employees: '14,00,000', sga: '10,00,000', depreciation: '6,00,000', wcInterest: '3,50,000',
    tlInterest: '2,40,000', tax: '3,65,000', drawings: '7,66,500',
    capital: '15,00,000', reserves: '10,00,000', promoterLoans: '5,00,000', termLoans: '24,00,000',
    tlDue12: '4,00,000', bankWc: '35,00,000', creditors: '22,00,000', otherCl: '4,00,000',
    netBlock: '34,00,000', nonCurrent: '1,00,000', stock: '34,00,000', debtors: '36,00,000',
    cash: '2,00,000', otherCa: '8,00,000',
  };
  return {
    ...b, audited: 'yes', borrower: 'proprietor',
    books: { ...b.books, last: vals },
    estSales: '2,16,00,000', growth: '10', existingLimit: '35,00,000',
    doc: { name: 'Meera Steels', lender: 'Any bank', preparedBy: '' },
  };
}

/** A figure typed but not understood is NaN, so the engine asks it again; a blank stays blank (as the CMA). */
const num = (t: string) => (t.trim() ? amountOf(t) ?? NaN : undefined);
const pct = (t: string) => { const c = t.replace(/%/g, '').trim(); if (!c) return undefined; const n = Number(c); return Number.isFinite(n) ? n : NaN; };

export function inputOf(s: ProjState): ProjInput {
  const audited = s.audited === '' ? undefined : s.audited === 'yes';
  const past: ProjInput['past'] = {};
  for (const id of pastAsked({ audited })) {
    const row = s.books[id], typed = HEADS.filter((h) => row[h.id].trim());
    if (typed.length) past[id] = Object.fromEntries(typed.map((h) => [h.id, num(row[h.id]) as number]));
  }
  const x: ProjInput = { startYear: s.startYear, audited, past };
  const put = <K extends keyof ProjInput>(k: K, v: ProjInput[K] | undefined) => { if (v !== undefined) x[k] = v; };
  put('estSales', num(s.estSales)); put('growthPct', pct(s.growth));
  if (s.borrower) x.borrower = taxByWho(s.borrower, s.companyRegime) ?? s.borrower;
  // The partners count only for a firm: their boxes are not shown otherwise.
  if (s.borrower === 'firm') put('partners', partnersIn(s.partners));
  // T6 (LAW1c): the dues unpaid at the return's date, for every borrower.
  put('dues', duesIn(s.dues));
  // The term loans' rate and instalment count only while the books show a loan owed: their boxes are not shown otherwise.
  if (asksTermLoans(s)) { put('tlRatePct', pct(s.tlRate)); put('tlEmi', num(s.tlEmi)); }
  put('wcRatePct', pct(s.wcRate));
  // Intangibles only for the years asked; a blank year has none (the box says "if any").
  const intangibles = Object.fromEntries(pastAsked({ audited }).filter((id) => s.intangibles[id].trim()).map((id) => [id, num(s.intangibles[id]) as number]));
  if (Object.keys(intangibles).length) x.intangibles = intangibles;
  put('existingLimit', num(s.existingLimit)); put('collateral', num(s.collateral));
  if (s.quasi) x.quasiEquity = true;
  if (s.limitCase === 'fresh') x.fresh = true;
  for (const id of LEVER_ORDER) put(id, LEVER_WORDS[id].kind === 'rs' ? num(s.levers[id]) : pct(s.levers[id]));
  return x;
}

// ---- The view ----

export interface LimitBar { key: string; label: string; n: number; text: string; main?: boolean }
export interface FixView { id: LeverId; text: string; then: string; value: string }
/** A plan of the check (MEND1d): the lever as it stands and as it becomes, the limit then and the lowest DSCR then. */
export interface ProjPlanView { id: LeverId; title: string; now: string; becomes: string; value: string; limit: string; limitMoves: boolean; lowest?: string; bars?: Bar[] }
/** The check that makes it work: its head (the count, the DSCR drawn, the cause), the plans least change first, and what
 *  they do (meet the benchmarks missed, find the funds). */
export interface ProjMendView { head: MendHeadView; plans: ProjPlanView[]; what: string; dscrCause: boolean }
/** A benchmark in its worst year ahead. `na`: FLOW1, the ratio has nothing to read in this case (no term loan, no interest),
 * so it is not counted: its reason shown, never a figure. */
export interface CheckView { id: string; label: string; level: string; worst: string; fy: string; verdict: 'meets' | 'misses' | 'wait' | 'na'; na?: string; near?: boolean }
export interface ProjView extends Omit<CmaView, 'limits' | 'key' | 'aboveLimit'> {
  /** The first projected year's need, as rupee text, when it is above the turnover method's line; else absent. */
  aboveLimit?: string;
  limit: { n: number; text: string; fy: string };
  limits: LimitBar[];
  checks: CheckView[]; misses: number; verdict: string;
  /** The years ahead that need more than the bank lends, with the funds to find (cash below nil); the first one's year. */
  gap: { fy: string; n: number; text: string }[]; cashRunsOut?: string;
  /** The rates the interest was put at, and how the term loans are repaid, in a few words, for the boxes that change them. */
  rates: { tl: string; wc: string }; loans: string;
  /** For the paper's facts: who runs the business (it sets the tax), and how the term loans are repaid, in a few words. */
  taxBy: string; repaid: string;
  fixes: FixView[]; cannot: string[]; collateral?: string;
  /** The check, when a benchmark misses or funds are short (MEND1d). */
  mend?: ProjMendView;
  /** The changes in use, each with what it was. */
  used: { id: LeverId; text: string }[];
  growth: { est: string; ahead: string };
}
export interface ProjPreview { needs: string[]; blocked?: string; p?: Projection; view?: ProjView }

const two = (n: number) => n.toFixed(2);
/** A ratio read against its level with as many decimals as keep the figure from contradicting its verdict (0.996 against at
 *  least 1.00 shows 0.996, never 1.00; money-maths-checks). */
const against = (n: number, level: number, at: 'least' | 'most') => {
  const meets = at === 'least' ? n >= level : n <= level;
  let d = 2;
  while (d < 6 && (at === 'least' ? Number(n.toFixed(d)) >= level : Number(n.toFixed(d)) <= level) !== meets) d++;
  return n.toFixed(d);
};
/** A share as typed, without trailing zeros: 70, 62.5. */
const share = (n: number) => String(Number(n.toFixed(2)));
/** Days as they stand, to a tenth: 80.4. */
const days = (n: number) => String(Number(n.toFixed(1)));
const daysOf = (n: number) => `${days(n)} day${days(n) === '1' ? '' : 's'}`;
export const LEVER_WORDS: Record<LeverId, { fix: (n: number, now: number) => string; used: (n: number) => string; kind: 'rs' | 'pct' | 'days' }> = {
  capitalIn: { fix: (n) => `Bring in ${rs(n)} of capital this year`, used: (n) => `Capital brought in this year: ${rs(n)}`, kind: 'rs' },
  drawingsPct: { fix: (n, now) => `Draw ${share(n)}% of each year’s profit, not ${share(now)}%`, used: (n) => `Drawings: ${share(n)}% of each year’s profit`, kind: 'pct' },
  bankWc: { fix: (n, now) => `Borrow no more than ${rs(n)} from the bank in any year, instead of ${rs(now)}`, used: (n) => `Bank borrowing used: ${rs(n)}`, kind: 'rs' },
  debtorDays: { fix: (n, now) => `Collect from debtors in ${daysOf(n)}, not ${days(now)}`, used: (n) => `Debtors: ${daysOf(n)} of sales`, kind: 'days' },
  stockDays: { fix: (n, now) => `Hold ${daysOf(n)} of stock, not ${days(now)}`, used: (n) => `Stock: ${daysOf(n)} of the cost of sales`, kind: 'days' },
  creditorDays: { fix: (n, now) => `Pay creditors in ${daysOf(n)}, not ${days(now)}`, used: (n) => `Creditors: ${daysOf(n)} of materials`, kind: 'days' },
};
export const LEVER_NAMES: Record<LeverId, string> = {
  capitalIn: 'More capital', drawingsPct: 'Lower drawings', bankWc: 'Less bank borrowing', debtorDays: 'Fewer debtor days', stockDays: 'Fewer stock days', creditorDays: 'More creditor days',
};
/** A lever's figure as it reads in a plan and on the case rail: none, rupees, a share or days. */
export const leverText = (id: LeverId, n: number) => (LEVER_WORDS[id].kind === 'rs' ? (n ? rs(n) : 'None') : LEVER_WORDS[id].kind === 'pct' ? `${share(n)}%` : daysOf(n));
/** A lever as typed, read back on the case rail. */
export const leverTyped = (id: LeverId, t: string) => (LEVER_WORDS[id].kind === 'rs' ? `₹${t}` : LEVER_WORDS[id].kind === 'pct' ? `${t}%` : `${t} ${t === '1' ? 'day' : 'days'}`);
const up = (n: number) => `₹${upRupees(n)}`;
/** A figure below zero with a true minus, as a sentence writes it. */
const signed = (t: string) => t.replace(/^-/, '−');
/** The cause as a ledger (UX-41.1), every figure the engine's (engine/mend-proj.ts, worked twice there). */
export function causeWords(c: ProjCause, labels: Map<string, string>): CauseView {
  const M = P.mend;
  if (c.kind === 'funds') return { head: M.head(c.fy), rows: [{ label: M.bank, value: rs(c.bank) }],
    short: { label: M.funds, value: up(c.short) }, why: M.fundsWhy };
  if (c.kind === 'ratio') {
    const [noun, what] = SHORT_OF[c.of].split(' ('), name = labels.get(c.id) ?? c.id;
    return { head: M.head(c.fy), rows: [
      ...(c.worst !== undefined ? [{ label: name, value: against(c.worst, c.level, c.at), bad: true }] : []),
      { label: c.worst !== undefined ? M.level : name, value: `${M.at[c.at]} ${two(c.level)}` }],
      short: { label: M.more(noun), value: up(c.short) }, ...(what ? { note: `${noun.charAt(0).toUpperCase() + noun.slice(1)}: ${what.replace(/\)$/, '')}.` } : {}) };
  }
  return { head: M.head(c.fy), rows: [
    { label: M.cash, value: signed(rs(c.available)) }, { label: M.service, value: rs(c.service) },
    ...(c.kind === 'heavy' ? [{ label: M.average, value: rs(c.serviceAverage) }] : []),
    ...(c.kind === 'falls' && c.before ? [{ label: M.before(c.before.fy), value: signed(rs(c.before.available)) }] : []),
    { label: M.times, value: signed(ratio(c.dscr, c.level)), bad: true }, { label: M.level, value: `${two(c.level)} or more` }],
    short: { label: M.short, value: up(c.short) }, ...(c.kind === 'heavy' ? { why: M.heavy } : c.kind === 'falls' && c.before ? { why: M.falls } : {}) };
}
export const valueText = (id: LeverId, n: number) => (LEVER_WORDS[id].kind === 'rs' ? inr(n) : String(n));

/** A year's kind for the CMA's forms: a past year is drawn as the CMA draws an audited one; its name is put back after. */
function asCma(p: Projection, x: ProjInput): Cma {
  const years = p.years.map((y) => ({ ...y, kind: y.kind === 'unaudited' ? 'audited' : y.kind })) as unknown as CmaYear[];
  const p1 = p.years.find((y) => y.id === 'p1') as Projection['years'][number];
  return { years, flow: p.flow, turnover: p.turnover, limit: p.limit, existingLimit: x.existingLimit ?? 0, proposed: p1.f.bankWc, over: overLimit(p1.f.bankWc, p.limit), flags: p.flags, aboveLine: p.aboveLine };
}

function viewOfProj(p: Projection, x: ProjInput): ProjView {
  const c = asCma(p, x), { key: _key, aboveLimit: _above, ...v } = viewOf(c, !!x.quasiEquity, { loanCase: p.case }, castCma(c, !!x.quasiEquity));
  const t1 = p.turnover.find((t) => t.fy === p.limitFy);
  const byFy = new Map(p.years.map((y) => [y.fy, projYearName(y.fy, y.kind)]));
  const rename = (c: string) => byFy.get(c.slice(0, 7)) ?? c;
  const fy = projYears(x.startYear), p1 = p.years.find((y) => y.id === 'p1') as Projection['years'][number];
  // Form I as the limit of the first projected year, the answer; the CMA's reads its last year.
  const formI: ViewTable = {
    id: 'form1', title: 'Form I. The working-capital limit', first: 'Limit', columns: ['Rupees'],
    rows: [
      ...(x.existingLimit !== undefined ? [{ label: 'Existing working-capital limit, all banks', values: [inr(x.existingLimit)], n: [x.existingLimit] }] : []),
      { label: `Bank borrowing in the ${fy.p1} balance sheet`, values: [inr(p1.f.bankWc)], n: [p1.f.bankWc] },
      { label: `Assessed by the turnover method for ${fy.p1}`, values: [inr(p.limit)], n: [p.limit], kind: 'total' as const },
    ],
  };
  const tables = v.tables.map((t) => (t.id === 'form1' ? formI : { ...t, columns: t.columns.map(rename) }));
  // Every level, read in its worst year ahead, as the CMA reads it (cma-plan.ts).
  const d = projDiagnose(p, x), checks: CheckView[] = d.checks.map((k) => ({
    id: k.id, label: k.label, level: `${k.at === 'least' ? '≥' : '≤'} ${two(k.level)}`,
    ...(k.na && k.meets === undefined ? { worst: '', fy: '', verdict: 'na' as const, na: k.na }
      : { worst: k.worst === undefined ? '—' : against(k.worst, k.level, k.at), fy: k.fy ?? '', verdict: k.meets === undefined ? 'wait' as const : k.meets ? 'meets' as const : 'misses' as const, ...(nearCheck(k) ? { near: true } : {}) }),
  }));
  // A benchmark with nothing to read in this case is not counted (FLOW1): the verdict is over the ones that apply.
  const counted = checks.filter((c) => c.verdict !== 'na');
  const misses = counted.filter((c) => c.verdict === 'misses').length, wait = counted.filter((c) => c.verdict === 'wait').length;
  const missed = counted.filter((c) => c.verdict === 'misses').map((c) => c.label);
  // Funds to find beyond what the bank lends (D-UX-46): never borrowed in, said with the benchmarks, and a reason to fix.
  const gap = AHEAD_IDS.filter((id) => p.gap[id] > 0).map((id) => { const y = p.years.find((t) => t.id === id) as Projection['years'][number]; return { fy: y.fy, n: p.gap[id], text: rs(p.gap[id]) }; });
  const verdict = `${verdictWords('benchmark', counted.length, misses, wait)}${missed.length ? `: ${missed.join(', ')}` : ''}.${gap.length
    ? ` In ${gap.length === 1 ? 'one' : gap.length} of the coming years, the business needs more money than the bank will lend.` : ''}`;
  // The check (MEND1d): one run of every plan, read for the plans, the levers not enough alone and the fixes the paper lists.
  const m = projMendOf(x, p), labels = new Map(checks.map((k) => [k.id, k.label]));
  const f: Pick<ProjFixes, 'fixes' | 'cannot'> | undefined = m && (m.plans.length || m.cannot.length)
    ? { fixes: m.plans.map((o) => ({ id: o.id, now: o.now, needed: o.needed, strain: o.strain, projection: { limit: o.limit } as Projection })), cannot: m.cannot } : undefined;
  const dscrCause = !!m?.cause && m.cause.kind !== 'funds' && m.cause.kind !== 'ratio';
  const benchmarks = !!m?.misses.some((id) => id !== 'funds' && id !== 'securityCover');
  const mend: ProjMendView | undefined = m && {
    head: { count: P.mend.count(m.misses.filter((id) => id !== 'funds').length, m.read, m.funds.length),
      bars: m.misses.some((id) => id === 'dscrLowest' || id === 'dscrAverage') ? m.bars : [], level: m.level, ...(m.cause ? { cause: causeWords(m.cause, labels) } : {}) },
    plans: m.plans.map((o) => ({ id: o.id, title: LEVER_NAMES[o.id], now: leverText(o.id, o.now), becomes: leverText(o.id, o.needed), value: valueText(o.id, o.needed),
      limit: o.limit >= 1 ? rs(o.limit) : 'No limit', limitMoves: Math.abs(o.limit - p.limit) >= 1, ...(o.lowest !== undefined ? { lowest: ratio(o.lowest, m.level) } : {}), ...(dscrCause && o.bars.length ? { bars: o.bars } : {}) })),
    what: P.fixWhat(benchmarks, gap.length > 0), dscrCause,
  };
  const sc = d.checks.find((k) => k.id === 'securityCover'), need = sc && sc.meets === false ? projCollateralNeeded(x) : undefined;
  const fixes: FixView[] = (f?.fixes ?? []).map((k) => ({ id: k.id, text: LEVER_WORDS[k.id].fix(k.needed, k.now), then: k.id === 'bankWc' && k.projection.limit >= 1 && k.projection.limit < k.needed ? `In ${p.limitFy} the bank’s limit is lower still, so you can borrow only ${rs(k.projection.limit)} that year.` : k.projection.limit >= 1 ? `The bank can then allow a limit of ${rs(k.projection.limit)} for ${p.limitFy}.` : `The business then needs no limit from the bank for ${p.limitFy}.`, value: valueText(k.id, k.needed) }));
  const used = LEVER_ORDER.filter((id) => x[id] !== undefined).map((id) => ({ id, text: LEVER_WORDS[id].used(x[id] as number) }));
  return {
    ...v, tables, years: v.years.map(rename), funding: v.funding.map((y) => ({ ...y, year: rename(y.year) })),
    ...(v.dscr ? { dscr: { ...v.dscr, columns: v.dscr.columns.map(rename) } } : {}),
    ...(p.aboveLine && t1 ? { aboveLimit: rs(t1.limit) } : {}),
    limit: { n: p.limit, text: rs(p.limit), fy: fy.p1 },
    // The bank borrowing projected is the limit (projections.json `bank`), so only a lower one picked is drawn beside it;
    // the bars show only with something to set against the limit (the page draws none for the limit alone).
    limits: [
      { key: 'limit', label: `The limit by the turnover method, ${fy.p1}`, n: p.limit, text: rs(p.limit), main: true },
      ...(p1.f.bankWc < p.limit - 1 ? [{ key: 'proposed', label: `Bank borrowing in the projected balance sheet, ${fy.p1}`, n: p1.f.bankWc, text: rs(p1.f.bankWc) }] : []),
      ...(x.existingLimit !== undefined ? [{ key: 'today', label: 'Existing working-capital limit', n: x.existingLimit, text: rs(x.existingLimit) }] : []),
    ],
    checks, misses, verdict, gap, ...(gap.length ? { cashRunsOut: gap[0].fy } : {}), fixes, cannot: (f?.cannot ?? []).map((id) => LEVER_NAMES[id]),
    ...(need ? { collateral: `Security cover: collateral with a market value of ${rs(need)} or more brings it to ${two(sc?.level ?? 0)}.` } : {}),
    used, ...(mend ? { mend } : {}),
    rates: { tl: `${p.rates.tlFrom === 'books' ? 'From the books' : 'As entered'}: ${share(p.rates.tl)}%`, wc: p.rates.wcFrom === 'unused' ? 'Not needed: no year ahead borrows from the bank' : p.rates.wcFrom === 'missing' ? 'Still needed: your books do not show one' : `${p.rates.wcFrom === 'books' ? 'From the books' : 'As entered'}: ${share(p.rates.wc)}%` },
    loans: p.loans.by === 'books' ? (p.loans.due > 0 ? `Blank: they repay ${rs(p.loans.due)} per year, as due in your books, until fully repaid.` : 'Your books show no term loan outstanding.')
      : `They are repaid in ${p.loans.months} months at ${rs(p.loans.emi)} per month.`,
    taxBy: borrowerOf(p.borrower)?.label ?? '',
    repaid: p.loans.by === 'books' ? (p.loans.due > 0 ? `${rs(p.loans.due)} per year, as the books show due` : 'None outstanding') : `${rs(p.loans.emi)} per month for ${p.loans.months} months`,
    growth: { est: `${two(p.estGrowthPct)}%`, ahead: `${two(p.growthPct)}%` },
  };
}

export function preview(s: ProjState): ProjPreview {
  const x = inputOf(s), r = project(x);
  if ('needs' in r) return { needs: r.needs };
  if ('blocked' in r) return { needs: [], blocked: r.blocked };
  // FIND3 (D-UX-358): the figures show with what they leave out, still needed.
  return { needs: r.provisional ?? [], p: r, view: viewOfProj(r, x) };
}

export const statusText = (p: ProjPreview, more = 0) => (p.blocked ? p.blocked : p.needs.length + more ? questionsLeft(p.needs.length + more) : ALL_ANSWERED);

/** The years the page asks, with their names: the past ones typed, the four ahead worked out. */
export const pastColumns = (s: ProjState) => {
  const fy = projYears(s.startYear), audited = s.audited === 'yes';
  return pastAsked({ audited: s.audited === '' ? true : audited }).map((id) => ({ id, fy: fy[id], name: projYearName(fy[id], audited ? 'audited' : 'unaudited') }));
};
export const aheadNames = (s: ProjState) => { const fy = projYears(s.startYear); return AHEAD_IDS.map((id, i) => projYearName(fy[id], i ? 'projection' : 'estimate')); };

/** A past year's subtotals as it is typed, the engine's own (as the CMA's grid shows them): the two sides compared, never forced. */
export const booksTotals = (s: ProjState, id: PastId): Subtotals => {
  const row = s.books[id], f: Partial<Record<HeadId, number>> = {};
  for (const h of HEADS) { const n = row[h.id].trim() ? amountOf(row[h.id]) : undefined; if (n !== undefined) f[h.id] = n; }
  return subtotalsOf(f, s.quasi);
};
export const RULES = PROJ_DATA.rules;

/** What the early choices settle (Rahul, 28-11-2026: "Initial choices should eliminate irrelevant choices for the
 * selected scenario"): the kind of books, who runs the business, whether last year's books show a term loan owed (none
 * owed leaves nothing to repay or charge ahead), whether any year typed shows bank borrowing (none leaves no rate to
 * read, so it is asked) and whether any shows other income (none leaves none to keep apart from a loss). A
 * blank box settles nothing (''), so nothing is ruled out before it is known. */
export interface Choices { audited: string; borrower: string; termLoans: '' | 'none' | 'some'; bank: '' | 'none' | 'some'; other: '' | 'none' | 'some' }
export function choicesOf(s: ProjState): Choices {
  const owed = (h: HeadId, years: PastId[]): Choices['bank'] => {
    const ns = years.map((y) => { const t = s.books[y][h].trim(), n = t ? amountOf(t) : undefined; return n !== undefined && Number.isFinite(n) ? n : undefined; });
    return ns.some((n) => n !== undefined && n > 0) ? 'some' : ns.some((n) => n === undefined) ? '' : 'none';
  };
  const typed: PastId[] = s.audited === 'no' ? ['last', 'before'] : ['last'];
  return { audited: s.audited, borrower: s.borrower, termLoans: owed('termLoans', ['last']), bank: owed('bankWc', typed), other: owed('otherIncome', typed) };
}
interface RuleCase { when: Partial<Choices>; brief?: string; shown?: string; drop?: boolean }
export interface RuleShown { id: string; what: string; brief: string; shown: string; reason: string }
/** The rules the years ahead were built on, each said for the choices made (projections.json `cases`, `rulesCases`):
 * the first case whose choices all match, a dropped rule left out; the page's How and the paper's list both read these. */
export function rulesFor(s: ProjState, r?: Projection): RuleShown[] {
  const c = choicesOf(s);
  return withTaxedAsBooked((RULES as unknown as (RuleShown & { cases?: RuleCase[] })[]).flatMap(({ cases, ...r }) => {
    const k = cases?.find((x) => Object.entries(x.when).every(([key, v]) => c[key as keyof Choices] === v));
    return k?.drop ? [] : [{ ...r, brief: k?.brief ?? r.brief, shown: k?.shown ?? r.shown }];
  }), 'tax', partnersTotal(r?.partners), taxByWho(s.borrower, s.companyRegime), r?.dues ? duesIn(s.dues) : undefined);
}
/** The term loans' boxes under More options (their rate, the monthly instalment) show only once the books show one owed. */
export function asksTermLoans(s: ProjState) { return choicesOf(s).termLoans === 'some'; }

// ---- One business typed once (decision (c)): the CMA filled from these, and these from the CMA ----

/** The CMA's state with these books as its latest audited years and the years ahead as its estimate and projection. */
export function cmaFrom(s: ProjState, p?: Projection): CmaState {
  // FLOW1: the year before goes over only while it is asked (last year's books not audited yet), never a hidden one.
  const c = cmaEmpty(s.startYear), text = (n: number) => inr(n), before = fitted(s).books.before;
  const ahead = (id: AheadId) => (p ? Object.fromEntries(HEADS.map((h) => [h.id, text(p.figures[id][h.id])])) as Books : c.figures.est);
  return {
    // LAW1, X3: the CMA taxes its years ahead as these do, by who runs the business.
    ...c, ...(s.borrower ? { taxBy: taxByWho(s.borrower, s.companyRegime) ?? s.borrower } : {}), ...(s.partners ? { partners: { ...s.partners } } : {}), ...(s.dues ? { dues: { ...s.dues } } : {}), existingLimit: s.existingLimit, quasi: s.quasi, collateral: s.collateral, loanCase: s.limitCase === 'fresh' ? 'fresh' : 'renewal',
    // The intangibles typed for the books, and last year's held through the years ahead, as the projections hold them.
    intangibles: { ...c.intangibles, a2: s.intangibles.before, a3: s.intangibles.last, ...(p && s.intangibles.last.trim() ? { est: s.intangibles.last, proj: s.intangibles.last } : {}) },
    doc: { ...c.doc, name: s.doc.name, preparedBy: s.doc.preparedBy, lender: s.doc.lender },
    figures: { ...c.figures, a2: { ...before }, a3: { ...s.books.last }, est: ahead('est'), proj: ahead('p1') },
  };
}
/** These books from the CMA's: its latest audited year, and the one before when it was typed. */
export function booksFromCma(c: CmaState): Record<PastId, Books> | undefined {
  const typed = (b: Books) => HEADS.some((h) => b[h.id]?.trim());
  if (c.startYear === undefined || !typed(c.figures.a3)) return undefined;
  return { last: { ...c.figures.a3 }, before: typed(c.figures.a2) ? { ...c.figures.a2 } : blankBooks() };
}
