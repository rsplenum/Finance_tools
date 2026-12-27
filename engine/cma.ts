/**
 * CMA data for a working-capital limit (C1, D-UX-46): the borrower's own figures for three audited years, this year's
 * estimate and next year's projection, typed; from them Forms I to VI (the limits, the operating statement, the balance
 * sheet analysed, current assets and liabilities with their days, the limit by the turnover method, and the funds flow),
 * the usual ratios, and flags where the projection runs ahead of the borrower's own past. Pure, no DOM. Every figure is
 * worked out again by cma-check.ts, by other routes; nothing is returned unless both agree. A balance sheet that does
 * not balance is never made to: it is listed as still needed.
 */
import DATA from './data/cma.json';
import LEVELS from './data/ratios.json';
import { cmaCheck, subtotalsCheck } from './cma-check';
import { lossesNeedsOf, type Blocked, type Needs } from './dscr';
import { apart, inr } from './util';
import { fyOf } from './loan';
import type { Dues, LossesBefore, Partners } from './tax';
import { workYear, type Books } from './ratio-set';

export const HEADS = DATA.heads;
export const YEARS = DATA.years;
export const ASSUMPTIONS = DATA.assumptions;
/** The day the assumptions were set, as dd-mm-yyyy: said beside each, on tap (NEW4). */
export const ASSUMED_SET = DATA.date.split('-').reverse().join('-');
export const TURNOVER = DATA.turnover;
/** The second method's share of current assets the borrower funds (Tandon, CMA Form V): engine/data/cma.json `second`. */
export const SECOND = DATA.second;
export type HeadId = (typeof DATA.heads)[number]['id'];
export type YearId = (typeof DATA.years)[number]['id'];
export type YearKind = 'audited' | 'estimate' | 'projection';
export type Figures = Record<HeadId, number>;

export interface CmaInput {
  /** The year now running, the estimate's, starts in April of this year: 2026 for 2026-27. */
  startYear: number;
  /** The figures typed, in rupees, by year and head. An audited year left wholly empty is one the business did not have. */
  figures: Partial<Record<YearId, Partial<Record<HeadId, number>>>>;
  /** The working-capital limit the borrower has now, from all banks (0 if none). */
  existingLimit?: number;
  /** Promoters' loans that stay in the business till the bank is repaid count as the owners' funds. */
  quasiEquity?: boolean;
  /** The collateral offered, at market value (D-UX-52): its realisable sale value counts in the security cover. */
  collateral?: number;
  /** Intangible assets in a year's books, if any (PROJ1b): taken off the net worth for the tangible net worth. */
  intangibles?: Partial<Record<YearId, number>>;
  /** Who runs the business (an id in engine/data/tax.json `borrowers`), under More options (X3, LAW1): the years ahead are
   * then taxed by its slabs or rate (`taxOn`), as every other tool taxes. Without it, the latest audited year's share of
   * profit (the `ahead` rule `tax`, a stated assumption). */
  taxBy?: string;
  /** T13 (LAW1b), under More options: a firm's partners' pay and interest a year, in the books' costs and held in the years
   * ahead as given; their tax adds back what passes the Act's limits for the year (`partnersAddBack`, engine/tax.ts). Not
   * given: within the limits, a stated assumption (`taxedAsBooked`). */
  partners?: Partners;
  /** T6 (LAW1c), under More options: taxes, duties and the employer's PF and gratuity dues unpaid at the return's date, one
   * sum (`Dues`, engine/tax.ts): added back for the tax in the year they are for, deducted in the year paid. Not given: paid
   * on time, a stated assumption (`taxedAsBooked`). */
  dues?: Dues;
  /** TAX1, under More options: the losses the latest return carries forward into the estimate's year, each business loss
   * with the year it arose; the books' loss is not the return's, so none is taken from the audited years without it. */
  lossesBefore?: LossesBefore;
}

/** A year read: the CMA's own (its ids and kinds), or PROJ1's projections' (engine/projections.ts), which add an unaudited year. */
export interface CmaYear<I extends string = YearId, K extends string = YearKind> {
  id: I; fy: string; kind: K; f: Figures;
  // Form II
  costOfSales: number; grossProfit: number; pbit: number; pbdit: number; interest: number; opPbt: number; pbt: number; netProfit: number; retained: number; growthPct?: number;
  // Form III
  currentLiabilities: number; termLiabilities: number; outside: number; netWorth: number; liabilities: number;
  currentAssets: number; assets: number;
  // Form IV and the ratios
  nwc: number; currentRatio?: number; tolTnw?: number; debtEquity?: number; interestCover?: number; netMarginPct?: number;
  stockDays?: number; debtorDays?: number; creditorDays?: number;
  /** The year as a lender reads it: every ratio is worked once from it, in engine/ratio-set.ts (RATIOS). */
  books: Books;
  // The lender's ratios beside them (MV4, D-UX-56), off the forms: the DSCR on the year before's term loans due within 12
  // months (none for the first year given), the fixed-asset cover, and the security cover with the collateral's RSV.
  // The debt service (B) is this year's term-loan interest and `principal`, the year before's due within 12 months (TWIN3).
  available: number; principal?: number; service?: number; dscr?: number; facr?: number; security: number; secured: number; securityCover?: number;
  /** DSCR8 A6 (D-12 point 9): the DSCR over all borrowings, the working-capital interest added back to the cash and
   * counted in the debt service, beside the term-loan one; only when it is typed. Shown only, never a benchmark. */
  dscrAll?: number;
  /** ISCR2 (D-POL-75): the interest service cover, the cash before interest (the cash available with the working-capital
   * interest added back too) over every interest charged, term loans' and working capital's; each year with interest.
   * Shown only, with no pass or fail: lenders set their own level (`dscr.json` `lender.iscr`). */
  iscr?: number;
}
/** Form V by the turnover method, for the estimate and the projection. */
export interface Turnover { fy: string; turnover: number; need: number; margin: number; nwc: number; onMargin: number; onNwc: number; limit: number; short: number }
/** Form VI, the funds flow, for each year after the first given. */
export interface FlowYear {
  fy: string;
  netProfit: number; depreciation: number; capitalIn: number; termUp: number; promoterUp: number; assetsSold: number; nonCurrentDown: number; sources: number;
  termDown: number; capex: number; nonCurrentUp: number; drawings: number; capitalOut: number; promoterDown: number; uses: number;
  longTerm: number; caUp: number; clUp: number; gapUp: number; net: number; bankUp: number;
}
export interface Flag { id: string; text: string }
export interface Cma {
  years: CmaYear[]; flow: FlowYear[]; turnover: Turnover[];
  /** The limit by the turnover method for the projected year, the answer; and the limits now and proposed (Form I). */
  limit: number; existingLimit: number; proposed: number; flags: Flag[];
  /** The bank borrowing planned above the limit, `overLimit(proposed, limit)`: nil when within it, a paisa’s crumb included. */
  over: number;
  /** The projected year's limit by the turnover method is above its ₹5 crore ceiling (`turnover.maxLimit`), so lenders work
   *  the limit out by the working-capital gap. The ceiling is on the working-capital limit, the bank's finance, never on the
   *  requirement (Rahul, 27-12-2026, D-POL-95): at the 5% margin, a ₹6.25 crore requirement, ₹25 crore of sales. */
  aboveLine: boolean;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** How far the bank borrowing planned is above the limit by the turnover method; nil within it, and within half a paisa
 * of it, so a crumb of floating point never reads as a gap (RC2b, the orchestrator’s review of #328). The flag and the
 * page’s red verdict both read this one figure. */
export const overLimit = (proposed: number, limit: number): number => (proposed > limit + 0.005 ? proposed - limit : 0);
const money = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
const same = (a: number | undefined, b: number | undefined) => (a === undefined || b === undefined ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)));
/** Each year's financial year, from the estimate's start: three audited years before it, the projection after. */
export const fyLabels = (startYear: number): Record<YearId, string> =>
  Object.fromEntries(YEARS.map((y, i) => [y.id, fyOf(startYear + i - 3, 4)])) as Record<YearId, string>;
const KIND: Record<YearKind, string> = { audited: 'audited', estimate: 'estimate', projection: 'projection' };
export const yearName = (fy: string, kind: YearKind) => `${fy} (${KIND[kind]})`;

/** Which years are given: an audited year wholly empty is left out, the oldest first. */
export function yearsGiven(x: CmaInput): YearId[] {
  const filled = (id: YearId) => HEADS.some((h) => x.figures[id]?.[h.id] !== undefined);
  const first = YEARS.findIndex((y) => y.kind !== 'audited' || filled(y.id));
  return YEARS.slice(first).map((y) => y.id);
}

/** What is missing or cannot be right, year by year, in the order the page asks it. */
export function cmaNeeds(x: CmaInput): string[] {
  const needs: string[] = [];
  if (!(isNum(x.startYear) && x.startYear > 1990)) needs.push('The current financial year');
  const fy = fyLabels(isNum(x.startYear) ? x.startYear : 2000);
  if (!(isNum(x.existingLimit) && x.existingLimit >= 0)) needs.push('Existing working-capital limit (0 if none)');
  if (x.collateral !== undefined && !(isNum(x.collateral) && x.collateral >= 0)) needs.push('The collateral’s market value, as a figure of 0 or more');
  for (const id of yearsGiven(x)) {
    const y = YEARS.find((t) => t.id === id) as (typeof YEARS)[number];
    needs.push(...yearNeeds(yearName(fy[id], y.kind as YearKind), x.figures[id] ?? {}, !!x.quasiEquity));
    const g = x.intangibles?.[id];
    if (g !== undefined && !(isNum(g) && g >= 0)) needs.push(`${yearName(fy[id], y.kind as YearKind)}: the intangible assets, as a figure of 0 or more`);
    // Intangibles are held inside the net block and other non-current assets: more than them cannot be right (PROJ1b review).
    const f = x.figures[id];
    if (isNum(g) && g >= 0 && isNum(f?.netBlock) && isNum(f?.nonCurrent) && g > f.netBlock + f.nonCurrent + 1e-9)
      needs.push(`${yearName(fy[id], y.kind as YearKind)}: the intangible assets, as a figure no more than the net block and other non-current assets that hold them, ₹${inr(f.netBlock + f.nonCurrent, Number.isInteger(f.netBlock + f.nonCurrent) ? 0 : 2)}`);
  }
  // The return's losses carried in (TAX1): a business loss with no year, or a figure not read, is asked, never taken as nil.
  if (x.lossesBefore) needs.push(...lossesNeedsOf(x.lossesBefore, fy.est));
  return needs;
}

/**
 * A figure typed that the engine refuses: not read as a number, or below nil for a head that is never below nil. The year's
 * needs ask it again, the years ahead never carry it, and the page keeps asking it where it was typed (Orchestrator 24's
 * review of #344: "-600000" typed for drawings left the gaps and was carried into 2026-27 in pencil).
 */
export const refuses = (h: (typeof HEADS)[number], v: number | undefined) => v !== undefined && !(isNum(v) && (h.negative || v >= 0));

/** What one year's figures still need or cannot be right in, named by the year (the CMA's and PROJ1's alike). */
export function yearNeeds(name: string, f: Partial<Record<HeadId, number>>, quasi: boolean): string[] {
  const needs: string[] = [];
  // A figure typed but not read is named first, before the blanks of its year (design review 5, UX4).
  const missing = HEADS.filter((h) => f[h.id] === undefined).map((h) => h.label);
  const wrong = HEADS.filter((h) => refuses(h, f[h.id])).map((h) => h.label);
  if (wrong.length) needs.push(`${name}: ${wrong.join(', ')} as a figure of 0 or more`);
  if (missing.length) needs.push(`${name}: ${missing.length === 1 ? missing[0] : `${missing.length} figures, the first ${missing[0]}`}`);
  if (wrong.length || missing.length) return needs;
  const v = f as Figures;
  if (v.tlDue12 > v.termLoans) needs.push(`${name}: the term loans due within 12 months are more than the term loans outstanding`);
  const t = totals(v, quasi);
  if (!money(t.assets, t.liabilities)) {
    const d = t.assets - t.liabilities;
    needs.push(`${name}: the balance sheet does not balance: the assets are ₹${inr(Math.abs(d), Number.isInteger(d) ? 0 : 2)} ${d > 0 ? 'more' : 'less'} than the liabilities`);
  }
  return needs;
}

/** `differs`: the assets less the liabilities, nil within half a paisa, set once both sides are: above nil the assets are
 * the larger (rule 12: a page shows it, never works it out). */
export interface Subtotals { grossProfit?: number; netProfit?: number; assets?: number; liabilities?: number; differs?: number; blocked?: string }

/**
 * A year's subtotals while it is typed (UX9, review finding 3): gross profit once net sales and the cost of sales are in,
 * net profit once every figure of the profit and loss before drawings is, and both sides of the balance sheet once all
 * its heads are; each worked again by cma-check.ts, and none shown unless both agree. The balance sheet is compared,
 * never made to balance.
 */
export function subtotalsOf(f: Partial<Record<HeadId, number>>, quasi: boolean): Subtotals {
  const has = (form: 'II' | 'III', but: string[] = []) => HEADS.every((h) => h.form !== form || but.includes(h.id) || isNum(f[h.id]));
  const v = f as Figures, out: Subtotals = {};
  if (['sales', 'materials', 'otherDirect', 'depreciation'].every((h) => isNum(f[h as HeadId]))) out.grossProfit = v.sales - (v.materials + v.otherDirect + v.depreciation);
  if (has('II', ['drawings'])) out.netProfit = (out.grossProfit as number) - v.employees - v.sga - (v.wcInterest + v.tlInterest) + v.otherIncome - v.tax;
  if (has('III')) { const t = totals(v, quasi); out.assets = t.assets; out.liabilities = t.liabilities; }
  const c = subtotalsCheck(f);
  for (const k of ['grossProfit', 'netProfit', 'assets', 'liabilities'] as const)
    if ((out[k] === undefined) !== (c[k] === undefined) || (out[k] !== undefined && !money(out[k] as number, c[k] as number)))
      return { blocked: `The two independent calculations do not agree on ${k}, so no subtotals are shown.` };
  if (out.assets !== undefined && out.liabilities !== undefined) { const d = out.assets - out.liabilities; out.differs = Math.abs(d) < 0.005 ? 0 : d; }
  return out;
}

function totals(f: Figures, quasi: boolean) {
  const currentLiabilities = f.bankWc + f.creditors + f.tlDue12 + f.otherCl;
  const termLiabilities = f.termLoans - f.tlDue12 + (quasi ? 0 : f.promoterLoans);
  const netWorth = f.capital + f.reserves + (quasi ? f.promoterLoans : 0);
  const outside = currentLiabilities + termLiabilities, liabilities = outside + netWorth;
  const currentAssets = f.stock + f.debtors + f.cash + f.otherCa, assets = currentAssets + f.netBlock + f.nonCurrent;
  return { currentLiabilities, termLiabilities, netWorth, outside, liabilities, currentAssets, assets };
}

function yearOf<I extends string, K extends string>(id: I, fy: string, kind: K, f: Figures, quasi: boolean, rsv: number, before?: Figures, e: YearExtra = {}): CmaYear<I, K> {
  const costOfSales = f.materials + f.otherDirect + f.depreciation, grossProfit = f.sales - costOfSales;
  const pbit = grossProfit - f.employees - f.sga, interest = f.wcInterest + f.tlInterest, opPbt = pbit - interest;
  const pbt = opPbt + f.otherIncome, netProfit = pbt - f.tax, t = totals(f, quasi);
  // The principal repaid: the year before's due within 12 months, or the figure a projection's schedule repaid (PROJ1b).
  const principal = before ? e.repaid ?? before.tlDue12 : undefined;
  // DRAW3 (D-POL-56): the drawings or dividend typed leave the business, so they cannot repay the loan: the cash available
  // is the net profit less them, with the depreciation and the term-loan interest added back; never the profit or the tax.
  const available = netProfit - f.drawings + f.depreciation + f.tlInterest, service = principal !== undefined ? f.tlInterest + principal : undefined;
  const security = f.netBlock + f.stock + f.debtors + rsv, secured = f.termLoans + f.bankWc;
  // The year as a lender reads it (RATIOS): each ratio is worked once, in engine/ratio-set.ts. Interest cover on profit
  // before interest and tax, after depreciation, as on the report (D-POL-57, CONV2), other income left out; the days on the cost of sales, sales and
  // materials; the estimate and projection read against the benchmarks, the audited years shown only.
  const books: Books = {
    fy, sales: f.sales, grossProfit, ebitda: pbit + f.depreciation, coverProfit: pbit, interest, pbt, pat: netProfit,
    currentAssets: t.currentAssets, currentLiabilities: t.currentLiabilities, outside: t.outside, termDebt: t.termLiabilities, netWorth: t.netWorth,
    // The heads hold no line for intangible assets (they sit in the fixed or the non-current assets): the figure given
    // under More options comes off the net worth; without it the tangible net worth is the net worth (cma.json `tnw`).
    tangibleWorth: t.netWorth - (e.intangibles ?? 0),
    netBlock: f.netBlock, termLoans: f.termLoans, assets: t.assets, capitalEmployed: t.netWorth + t.termLiabilities,
    stock: f.stock, stockBase: costOfSales, debtors: f.debtors, debtorBase: f.sales, creditors: f.creditors, creditorBase: f.materials,
    available, ...(service !== undefined ? { service } : {}), security, secured, read: kind === 'estimate' || kind === 'projection',
  };
  const w = workYear(books), v = (k: keyof typeof w) => w[k]?.value;
  return {
    id, fy, kind, f, costOfSales, grossProfit, pbit, pbdit: pbit + f.depreciation, interest, opPbt, pbt, netProfit, retained: netProfit - f.drawings,
    ...(before && before.sales > 0 ? { growthPct: (f.sales / before.sales - 1) * 100 } : {}),
    ...t, nwc: t.currentAssets - t.currentLiabilities,
    currentRatio: v('currentRatio'), tolTnw: v('tolTnw'), debtEquity: v('debtEquity'),
    interestCover: v('interestCover'), netMarginPct: v('netMarginPct'),
    stockDays: v('stockDays'), debtorDays: v('debtorDays'), creditorDays: v('creditorDays'),
    available, ...(principal !== undefined ? { principal } : {}), ...(service !== undefined ? { service } : {}), dscr: v('dscr'),
    ...(service !== undefined && f.wcInterest > 0 ? { dscrAll: (available + f.wcInterest) / (service + f.wcInterest) } : {}),
    ...(interest > 0 ? { iscr: (available + f.wcInterest) / interest } : {}),
    facr: v('facr'), security, secured, securityCover: v('securityCover'), books,
  };
}

/** Form V's sum, the turnover method on a year's turnover and the borrower's own money in working capital (its net working
 * capital): the need, 25% of the turnover; the borrower's margin, 5%; the bank's limit, the need less the larger of the
 * margin and the money the borrower has in it; and how far that money falls short of the margin. The CMA reads it for
 * each year, and the working-capital guide (SEO2b) for its case. */
export function turnoverLimit(turnover: number, nwc: number): Omit<Turnover, 'fy'> {
  const T = TURNOVER, need = (turnover * T.needPct) / 100, margin = (turnover * T.marginPct) / 100;
  const onMargin = need - margin, onNwc = need - nwc;
  return { turnover, need, margin, nwc, onMargin, onNwc, limit: Math.max(0, Math.min(onMargin, onNwc)), short: Math.max(0, margin - nwc) };
}
/** The second method on a year's balance sheet (Tandon, CMA Form V; engine/data/cma.json `second`): the gap, the current
 * assets less the current liabilities other than bank borrowing; the borrower's margin, 25% of the current assets; the most
 * the bank lends, the gap less the larger of that margin and the net working capital; and how far the net working capital
 * falls short of the margin. The cash credit guide (B1-2) reads it beside `turnoverLimit`. */
export function secondLimit(currentAssets: number, otherCl: number, nwc: number) {
  const gap = currentAssets - otherCl, margin = (currentAssets * SECOND.marginPct) / 100;
  const onMargin = gap - margin, onNwc = gap - nwc;
  return { currentAssets, otherCl, gap, margin, nwc, onMargin, onNwc, limit: Math.max(0, Math.min(onMargin, onNwc)), short: Math.max(0, margin - nwc) };
}
export type Second = ReturnType<typeof secondLimit>;
function turnoverOf(y: CmaYear<string, string>): Turnover {
  return { fy: y.fy, ...turnoverLimit(y.f.sales, y.nwc) };
}

function flowOf(y: CmaYear<string, string>, b: CmaYear<string, string>): FlowYear {
  const d = (h: HeadId) => y.f[h] - b.f[h], pos = (v: number) => Math.max(0, v), neg = (v: number) => Math.max(0, -v);
  const capital = d('capital') + d('reserves') - y.retained, term = d('termLoans') - d('tlDue12'), promoter = d('promoterLoans');
  const capex = d('netBlock') + y.f.depreciation, nonCurrent = d('nonCurrent');
  const sources = y.netProfit + y.f.depreciation + pos(capital) + pos(term) + pos(promoter) + neg(capex) + neg(nonCurrent);
  const uses = neg(term) + pos(capex) + pos(nonCurrent) + y.f.drawings + neg(capital) + neg(promoter);
  const caUp = d('stock') + d('debtors') + d('cash') + d('otherCa'), clUp = d('creditors') + d('otherCl') + d('tlDue12');
  const longTerm = sources - uses, gapUp = caUp - clUp;
  return {
    fy: y.fy, netProfit: y.netProfit, depreciation: y.f.depreciation, capitalIn: pos(capital), termUp: pos(term), promoterUp: pos(promoter), assetsSold: neg(capex), nonCurrentDown: neg(nonCurrent), sources,
    termDown: neg(term), capex: pos(capex), nonCurrentUp: pos(nonCurrent), drawings: y.f.drawings, capitalOut: neg(capital), promoterDown: neg(promoter), uses,
    longTerm, caUp, clUp, gapUp, net: longTerm - gapUp, bankUp: d('bankWc'),
  };
}

/** The turnover method is for working-capital limits up to ₹5 crore, tested on the limit itself, never the requirement
 *  (D-POL-95; engine/data/cma.json, turnover.source). One test for every tool. */
export const aboveCeiling = (limit: number) => limit > TURNOVER.maxLimit;
/** One text for the CMA's flag, the projections' and the first figure; `limit` the turnover method's own. */
export const aboveLineText = (limit: string) => `The turnover method gives a working-capital limit of ${limit}, above its ₹5 crore ceiling, so lenders work the limit out by the working-capital gap (the second method)`;

/** A rupee figure in a flag: whole rupees, as the limits beside it (Orchestrator 24: "₹45,76,304.75 more than the limit"); paise only under a rupee, so none reads ₹0. */
/** A rupee figure in a flag: whole rupees, paise only under a rupee; below nil a true minus before the sign, never "₹-"
 * (SIM21: the proving ground's first finding), and never a minus on nil. */
export const rsText = (n: number) => { const s = inr(Math.abs(n), Math.abs(n) < 1 && !Number.isInteger(n) ? 2 : 0); return `${n < 0 && /[1-9]/.test(s) ? '−' : ''}₹${s}`; };

function flagsOf(years: CmaYear[], turnover: Turnover[], limit: number, proposed: number): Flag[] {
  const flags: Flag[] = [], audited = years.filter((y) => y.kind === 'audited'), ahead = years.filter((y) => y.kind !== 'audited');
  const band = (ASSUMPTIONS.find((a) => a.id === 'band') as { value: number }).value;
  if (audited.length < 3) flags.push({ id: 'audited', text: `${audited.length} audited year${audited.length === 1 ? '' : 's'} given of the three asked, so the projection is tested against less of the past` });
  const past = audited.map((y) => y.growthPct).filter(isNum);
  if (past.length) {
    const best = Math.max(...past);
    for (const y of ahead) if (isNum(y.growthPct) && y.growthPct > best + 1e-9)
      flags.push({ id: `growth-${y.id}`, text: `${yearName(y.fy, y.kind)}: sales grow ${apart(y.growthPct, best).join('%, more than ')}%, the most in any audited year` });
  } else flags.push({ id: 'growth', text: 'Sales growth is not tested: it needs two audited years' });
  if (audited.length) for (const [k, what] of [['stockDays', 'stock'], ['debtorDays', 'debtor'], ['creditorDays', 'creditor']] as const) {
    const was = audited.map((y) => y[k]).filter(isNum);
    if (!was.length) continue;
    const avg = was.reduce((a, v) => a + v, 0) / was.length;
    for (const y of ahead) {
      const v = y[k];
      if (isNum(v) && Math.abs(v - avg) > band)
        flags.push({ id: `${k}-${y.id}`, text: `${yearName(y.fy, y.kind)}: ${what} days ${v.toFixed(0)} ≠ ${avg.toFixed(0)}, the audited years’ average` });
    }
  }
  flags.push(...marginFlags(turnover, rsText));
  const over = overLimit(proposed, limit);
  if (over) flags.push({ id: 'proposed', text: `The projected balance sheet borrows ${rsText(proposed)} from banks for working capital, ${rsText(over)} more than the limit by the turnover method` });
  if (aboveCeiling(limit)) flags.push({ id: 'ceiling', text: aboveLineText(rsText(limit)) });
  for (const y of years) if (y.netWorth <= 0) flags.push({ id: `worth-${y.id}`, text: `${yearName(y.fy, y.kind)}: the net worth is nil or less, so the ratios on it are not worked out` });
  return flags;
}

export function cma(x: CmaInput): Cma | Needs | Blocked {
  const needs = cmaNeeds(x);
  if (needs.length) return { needs };
  const quasi = !!x.quasiEquity, fy = fyLabels(x.startYear), rsv = ((x.collateral ?? 0) * LEVELS.collateral.rsvPct) / 100;
  const rows = yearsGiven(x).map((id) => ({ id, fy: fy[id], kind: (YEARS.find((t) => t.id === id) as { kind: string }).kind as YearKind, f: x.figures[id] as Figures,
    ...(isNum(x.intangibles?.[id]) ? { intangibles: x.intangibles?.[id] } : {}) }));
  const a = analyse(rows, quasi, rsv);
  if ('blocked' in a) return a;
  const { years, flow, turnover } = a;
  const limit = (turnover.at(-1) as Turnover).limit, proposed = (years.at(-1) as CmaYear).f.bankWc;
  return { years, flow, turnover, limit, existingLimit: x.existingLimit as number, proposed, over: overLimit(proposed, limit), flags: flagsOf(years, turnover, limit, proposed), aboveLine: aboveCeiling(limit) };
}

/** A year to read: its id, financial year, kind and figures, the oldest first. */
/** What a year may carry beside its heads: intangible assets in the books (off the tangible net worth), and the
 * principal a projection repaid when it is not the year before's due within 12 months (PROJ1b). */
export interface YearExtra { intangibles?: number; repaid?: number }
export interface YearIn<I extends string = YearId, K extends string = YearKind> extends YearExtra { id: I; fy: string; kind: K; f: Figures }

/**
 * The years read as the CMA reads them: Forms II to IV and the ratios a year, the funds flow from the second, and the
 * limit by the turnover method for each year ahead (an estimate or a projection); every figure worked again by
 * cma-check.ts, and nothing returned unless both agree. Shared with PROJ1's projections (engine/projections.ts).
 */
/** Say it once (REP1): a list of years read "₹A in 2026-27, ₹B in 2027-28 and ₹C in 2028-29". */
export const inYears = (xs: [string, string][]) => { const s = xs.map(([v, fy]) => `${v} in ${fy}`); return s.length < 2 ? s.join('') : `${s.slice(0, -1).join(', ')} and ${s.at(-1)}`; };
/**
 * The net working capital below the borrower's 5% margin: a flag a year, or past three years one flag naming each year's
 * shortfall (REP1, say it once: never "short by" on four lines). The CMA and the projections alike.
 */
export function marginFlags(turnover: Turnover[], rs: (n: number) => string): Flag[] {
  const short = turnover.filter((t) => t.short > 0);
  if (short.length <= 3) return short.map((t) => ({ id: `margin-${t.fy}`, text: `${t.fy}: the borrower’s 5% margin ${rs(t.margin)} − net working capital ${rs(t.nwc)} = ${rs(t.short)} short; the limit is worked on the 5% margin` }));
  return [{ id: 'margin', text: `The net working capital is below the borrower’s 5% margin in ${short.length} years, so the limit is worked on the 5% margin; short by ${inYears(short.map((t) => [rs(t.short), t.fy]))}` }];
}

export function analyse<I extends string, K extends string>(rows: YearIn<I, K>[], quasi: boolean, rsv: number): { years: CmaYear<I, K>[]; flow: FlowYear[]; turnover: Turnover[] } | Blocked {
  const years: CmaYear<I, K>[] = [];
  for (const r of rows) years.push(yearOf(r.id, r.fy, r.kind, r.f, quasi, rsv, years.at(-1)?.f, r));
  const flow = years.slice(1).map((y, i) => flowOf(y, years[i]));
  const turnover = years.filter((y) => y.kind === 'estimate' || y.kind === 'projection').map(turnoverOf);
  const check = cmaCheck(rows.map((r) => r.f), quasi, DATA.daysInYear, TURNOVER.needPct, TURNOVER.marginPct, rsv, rows.map((r) => ({ intangibles: r.intangibles, repaid: r.repaid })));
  for (const [i, y] of years.entries()) {
    const c = check[i];
    for (const k of ['pbt', 'netProfit', 'pbdit', 'currentLiabilities', 'termLiabilities', 'netWorth', 'outside', 'currentAssets', 'assets', 'nwc', 'available', 'security', 'secured'] as const)
      if (!money(y[k], c[k])) return blocked(`${y.fy}: ${k}`);
    for (const k of ['currentRatio', 'tolTnw', 'debtEquity', 'interestCover', 'netMarginPct', 'stockDays', 'debtorDays', 'creditorDays', 'growthPct', 'principal', 'service', 'dscr', 'dscrAll', 'iscr', 'facr', 'securityCover'] as const)
      if (!same(y[k], c[k])) return blocked(`${y.fy}: ${k}`);
    // Form VI must close: what the flows leave over is what the bank borrowing fell by, from the balance sheets alone.
    if (i > 0 && !money(flow[i - 1].net, -c.bankChange)) return blocked(`${y.fy}: the funds flow`);
  }
  for (const t of turnover) {
    const c = check[years.findIndex((y) => y.fy === t.fy)];
    if (!money(t.limit, c.limit as number)) return blocked(`${t.fy}: the limit by the turnover method`);
  }
  return { years, flow, turnover };
}

const blocked = (where: string): Blocked => ({ blocked: `The two independent calculations do not agree on ${where}, so no figures are shown.` });
