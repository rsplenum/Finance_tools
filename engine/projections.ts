/**
 * Financial projections for a cash-credit renewal (PROJ1, Rahul 27-11-2026): last year's books (one year when audited,
 * two when not), this year's expected sales when known, and one growth rate; from them this year's estimate and three
 * years projected, applying the rate across the board (engine/data/projections.json `rules`). Every year is then read
 * by the CMA's own forms (engine/cma.ts `analyse`, every figure worked again by cma-check.ts): the profit and loss, the
 * balance sheet, the funds flow, the limit by the turnover method, and every ratio against its level (ratio-set.ts,
 * ratios.json). The years are filled in whole rupees; each year's cash is worked twice, from the balance sheet and
 * through the funds flow, and nothing is returned unless both agree. A level missed is never bent to: the changes that
 * meet it are offered beside it (engine/projections-fix.ts). Pure, no DOM.
 */
import DATA from './data/projections.json';
import LEVELS from './data/ratios.json';
import CMA from './data/cma.json';
import { analyse, aboveLineText, fyOf, HEADS, TURNOVER, yearNeeds, type CmaYear, type Figures, type Flag, type FlowYear, type HeadId, type Tandon, type Turnover } from './cma';
import type { Case } from './ratio-set';
import { borrowerOf, taxOn } from './tax';
import type { Blocked, Needs } from './dscr';
import { inr } from './util';

export const PROJ_RULES = DATA.rules;
export const PROJ_DATA = DATA;
export type PastId = 'before' | 'last';
export type AheadId = 'est' | 'p1' | 'p2' | 'p3';
export const AHEAD_IDS: AheadId[] = ['est', 'p1', 'p2', 'p3'];
export type ProjYearId = PastId | AheadId;
/** A past year is audited or not (Rahul's word, unaudited); this year is the estimate; the three after, projections. */
export type ProjKind = 'audited' | 'unaudited' | 'estimate' | 'projection';
export type ProjYear = CmaYear<ProjYearId, ProjKind>;
const KIND: Record<ProjKind, string> = { audited: 'audited', unaudited: 'unaudited', estimate: 'estimate', projection: 'projected' };
/** A year as the page and the papers name it: "2025-26 (audited)". */
export const projYearName = (fy: string, kind: ProjKind) => `${fy} (${KIND[kind]})`;

/** The changes a borrower may pick when a level is missed (projections-fix.ts); none by default. */
export interface ProjLevers {
  /** Capital the promoters bring in this year, in rupees. */
  capitalIn?: number;
  /** Drawings or dividend as a share of each year's profit after tax, per cent, in place of last year's. */
  drawingsPct?: number;
  /** The bank borrowing for working capital in every year ahead, in rupees, in place of last year's. */
  bankWc?: number;
  /** Debtors and stock in days (of sales, and of the cost of sales) in the years ahead, in place of growing with sales. */
  debtorDays?: number;
  stockDays?: number;
}

export interface ProjInput extends ProjLevers {
  /** The year now running, the estimate's, starts in April of this year: 2026 for 2026-27. */
  startYear: number;
  /** Last year's books audited (one year asked) or not (two years asked). */
  audited?: boolean;
  /** The books, by year: `last` the year ended last March, `before` the one before it (asked only when not audited). */
  past: Partial<Record<PastId, Partial<Record<HeadId, number>>>>;
  /** This year's sales expected, in rupees; optional. */
  estSales?: number;
  /** The one growth rate for the years ahead, per cent a year. */
  growthPct?: number;
  // More options
  /** Who pays the tax (tax.json): without it, last year's share of profit before tax. */
  borrower?: string;
  /** The cash-credit limit now, from all banks: shown beside the limit worked out. */
  existingLimit?: number;
  quasiEquity?: boolean;
  collateral?: number;
  /** A fresh or enhanced limit's levels instead of a renewal's. */
  fresh?: boolean;
}

export interface Projection {
  /** The past years (audited or not), then this year's estimate and the three projected. */
  years: ProjYear[]; flow: FlowYear[]; turnover: Turnover[];
  /** CMA4: the limit by the working-capital gap, the Tandon first and second methods, for the same years as `turnover`. */
  tandon: Tandon[];
  /** The figures the years ahead were filled with, in whole rupees, by year. */
  figures: Record<AheadId, Figures>;
  /** The limit by the turnover method for the first projected year, the answer; its year; the limit now when given. */
  limit: number; limitFy: string; existingLimit?: number;
  /** The growth used: this year's (from the sales expected, or the rate) and the years after. */
  estGrowthPct: number; growthPct: number;
  /** Bank borrowing raised above the year's figure so that cash stays at nil or more, by year (0 when not). */
  raised: Record<AheadId, number>;
  /** How tax was put: by who pays it, or at last year's share of profit before tax (`taxPct`). */
  tax: { by: 'borrower'; borrower: string } | { by: 'books'; taxPct: number };
  /** Drawings as a share of profit after tax (`pct`), or held in rupees when last year had no profit. */
  drawings: { pct: number } | { held: number };
  flags: Flag[]; aboveLine: boolean; case: Case;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const share = (a: number, b: number) => (b > 0 ? a / b : 0);
const r = Math.round;
const rs = (n: number) => `₹${inr(n, Number.isInteger(n) ? 0 : 2)}`;
const whole = (f: Partial<Record<HeadId, number>> | undefined): f is Figures => !!f && HEADS.every((h) => isNum(f[h.id]));
const liab = (f: Figures) => f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
const asset = (f: Figures) => f.netBlock + f.nonCurrent + f.stock + f.debtors + f.cash + f.otherCa;
const costOf = (f: Figures) => f.materials + f.otherDirect + f.depreciation;
const pbtOf = (f: Figures) => f.sales + f.otherIncome - costOf(f) - f.employees - f.sga - f.wcInterest - f.tlInterest;

/** Each year's financial year: the two past years, this year's, the three ahead. */
export function projYears(startYear: number): Record<PastId | AheadId, string> {
  return { before: fyOf(startYear - 2), last: fyOf(startYear - 1), est: fyOf(startYear), p1: fyOf(startYear + 1), p2: fyOf(startYear + 2), p3: fyOf(startYear + 3) };
}
export const pastAsked = (x: Pick<ProjInput, 'audited'>): PastId[] => (x.audited === false ? ['before', 'last'] : ['last']);
const pastKind = (x: ProjInput): ProjKind => (x.audited ? 'audited' : 'unaudited');

/** What is missing or cannot be right, in the order the page asks it (CLAUDE.md 14: never a default for a fact). */
export function projNeeds(x: ProjInput): string[] {
  const needs: string[] = [];
  if (x.audited === undefined) needs.push('Whether last year’s books are audited');
  if (!(isNum(x.startYear) && x.startYear > 1990)) needs.push('The year now running');
  const fy = projYears(isNum(x.startYear) ? x.startYear : 2000), quasi = !!x.quasiEquity;
  if (x.audited !== undefined) for (const id of pastAsked(x)) needs.push(...yearNeeds(projYearName(fy[id], pastKind(x)), x.past[id] ?? {}, quasi));
  const L = x.past.last;
  if (whole(L) && !(L.sales > 0)) needs.push('Last year’s sales, above 0');
  if (x.estSales !== undefined && !(isNum(x.estSales) && x.estSales > 0)) needs.push('This year’s sales expected, as a figure above 0, or left empty');
  if (!(isNum(x.growthPct) && x.growthPct > -100)) needs.push('Your growth rate for the years ahead');
  if (x.borrower !== undefined && !borrowerOf(x.borrower)) needs.push('Who pays the tax: a proprietor, a firm or a company');
  else if (x.borrower === undefined && whole(L) && !(pbtOf(L) > 0)) needs.push('Who pays the tax: last year made no profit to read the tax from');
  if (x.existingLimit !== undefined && !(isNum(x.existingLimit) && x.existingLimit >= 0)) needs.push('The limit you have now, as a figure of 0 or more');
  if (x.collateral !== undefined && !(isNum(x.collateral) && x.collateral >= 0)) needs.push('The collateral’s market value, as a figure of 0 or more');
  for (const [k, what] of [['capitalIn', 'The capital brought in'], ['bankWc', 'The bank borrowing'], ['debtorDays', 'The debtor days'], ['stockDays', 'The stock days']] as const)
    if (x[k] !== undefined && !(isNum(x[k]) && (x[k] as number) >= 0)) needs.push(`${what}, as a figure of 0 or more`);
  if (x.drawingsPct !== undefined && !(isNum(x.drawingsPct) && x.drawingsPct >= 0 && x.drawingsPct <= 100)) needs.push('The drawings, as a share of profit from 0 to 100');
  return needs;
}

/** The years ahead, filled from last year's books by the rules in projections.json, in whole rupees. */
function fill(x: ProjInput, L: Figures): { figures: Record<AheadId, Figures>; raised: Record<AheadId, number>; estG: number; tax: Projection['tax']; drawings: Projection['drawings'] } | Blocked {
  const g = (x.growthPct as number) / 100, estG = isNum(x.estSales) ? x.estSales / L.sales - 1 : g;
  const B = x.borrower === undefined ? undefined : borrowerOf(x.borrower);
  const s = {
    dep: share(L.depreciation, L.netBlock + L.depreciation), tlRate: share(L.tlInterest, L.termLoans), wcRate: share(L.wcInterest, L.bankWc),
    tax: share(L.tax, pbtOf(L)), drawings: x.drawingsPct !== undefined ? x.drawingsPct / 100 : pbtOf(L) - L.tax > 0 ? L.drawings / (pbtOf(L) - L.tax) : undefined,
  };
  const DAYS = CMA.daysInYear;
  const figures = {} as Record<AheadId, Figures>, raised = {} as Record<AheadId, number>;
  let b = L, factor = 1;
  for (const [i, id] of AHEAD_IDS.entries()) {
    factor *= 1 + (i === 0 ? estG : g);
    const grow = (h: HeadId) => r(L[h] * factor), f = {} as Figures;
    for (const h of ['sales', 'otherIncome', 'materials', 'otherDirect', 'employees', 'sga', 'stock', 'debtors', 'creditors', 'otherCa', 'otherCl'] as const) f[h] = grow(h);
    if (i === 0 && isNum(x.estSales)) f.sales = r(x.estSales);
    f.depreciation = r(b.netBlock * s.dep); f.netBlock = b.netBlock - f.depreciation;
    f.tlInterest = r(b.termLoans * s.tlRate);
    f.wcInterest = s.wcRate > 0 ? r(b.bankWc * s.wcRate) : b.wcInterest;
    // The days, when chosen (a change offered by the fix): the money they free repays the bank borrowing first.
    let freed = 0;
    if (isNum(x.debtorDays)) { const d = r((f.sales * x.debtorDays) / DAYS); freed += f.debtors - d; f.debtors = d; }
    if (isNum(x.stockDays)) { const d = r((costOf(f) * x.stockDays) / DAYS); freed += f.stock - d; f.stock = d; }
    const pbt = pbtOf(f);
    f.tax = B ? r(taxOn(pbt, B)) : pbt > 0 ? r(pbt * s.tax) : 0;
    const np = pbt - f.tax;
    f.drawings = s.drawings === undefined ? b.drawings : Math.max(0, r(np * s.drawings));
    f.capital = b.capital + (i === 0 && isNum(x.capitalIn) ? r(x.capitalIn) : 0);
    f.reserves = b.reserves + np - f.drawings;
    f.promoterLoans = b.promoterLoans; f.nonCurrent = b.nonCurrent;
    f.termLoans = Math.max(0, b.termLoans - b.tlDue12); f.tlDue12 = Math.min(L.tlDue12, f.termLoans);
    f.bankWc = Math.max(0, (isNum(x.bankWc) ? r(x.bankWc) : L.bankWc) - Math.max(0, freed));
    f.cash = 0;
    let cash = liab(f) - asset(f);
    raised[id] = cash < 0 ? -cash : 0;
    if (cash < 0) { f.bankWc += -cash; cash = 0; }
    f.cash = cash;
    // Second route: the cash from the year before through the funds flow, never from the balance sheet.
    const flow = b.cash + np + f.depreciation - f.drawings + (f.capital - b.capital)
      - (f.stock - b.stock) - (f.debtors - b.debtors) - (f.otherCa - b.otherCa) + (f.creditors - b.creditors) + (f.otherCl - b.otherCl)
      - (b.termLoans - f.termLoans) + (f.bankWc - b.bankWc) - (f.netBlock + f.depreciation - b.netBlock);
    if (Math.abs(flow - f.cash) > 0.01 || Math.abs(liab(f) - asset(f)) > 0.01)
      return { blocked: `The two computations disagree on ${id === 'est' ? 'this year' : 'a projected year'}’s cash, so no figures are shown. Please report this.` };
    figures[id] = f; b = f;
  }
  const tax: Projection['tax'] = B ? { by: 'borrower', borrower: B.id } : { by: 'books', taxPct: s.tax * 100 };
  return { figures, raised, estG, tax, drawings: s.drawings === undefined ? { held: L.drawings } : { pct: s.drawings * 100 } };
}

function flagsOf(p: { years: ProjYear[]; turnover: Turnover[]; raised: Record<AheadId, number>; limit: number; limitFy: string }, need: number): Flag[] {
  const flags: Flag[] = [], past = p.years.filter((y) => y.kind === 'audited' || y.kind === 'unaudited');
  const was = past.map((y) => y.growthPct).filter(isNum), ahead = p.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection');
  if (was.length) for (const y of ahead) if (isNum(y.growthPct) && y.growthPct > was[0] + 1e-9)
    flags.push({ id: `growth-${y.id}`, text: `${y.fy}: sales grow ${y.growthPct.toFixed(2)}%, faster than last year’s ${was[0].toFixed(2)}%` });
  for (const t of p.turnover) if (t.short > 0)
    flags.push({ id: `margin-${t.fy}`, text: `${t.fy}: the net working capital, ${rs(t.nwc)}, is below the borrower’s 5% margin of ${rs(t.margin)}, short by ${rs(t.short)}; the limit is worked on the 5% margin` });
  for (const id of AHEAD_IDS) if (p.raised[id] > 0) {
    const y = p.years.find((k) => k.id === id) as ProjYear;
    flags.push({ id: `raised-${id}`, text: `${y.fy}: the bank borrowing rises by ${rs(p.raised[id])}, as cash would otherwise fall below nil` });
  }
  const used = ahead.find((y) => y.fy === p.limitFy);
  if (used && used.f.bankWc > p.limit + 0.005) flags.push({ id: 'proposed', text: `${p.limitFy}: the projected balance sheet borrows ${rs(used.f.bankWc)} from banks for working capital, ${rs(used.f.bankWc - p.limit)} more than the limit by the turnover method` });
  if (need > TURNOVER.maxLimit) flags.push({ id: 'ceiling', text: aboveLineText(rs(need)) });
  for (const y of p.years) if (y.netWorth <= 0) flags.push({ id: `worth-${y.id}`, text: `${y.fy}: the net worth is nil or less, so the ratios on it are not worked out` });
  return flags;
}

export function project(x: ProjInput): Projection | Needs | Blocked {
  const needs = projNeeds(x);
  if (needs.length) return { needs };
  const L = x.past.last as Figures, fy = projYears(x.startYear), kind = pastKind(x);
  const filled = fill(x, L);
  if ('blocked' in filled) return filled;
  const rows: { id: ProjYearId; fy: string; kind: ProjKind; f: Figures }[] = [
    ...pastAsked(x).map((id) => ({ id, fy: fy[id], kind, f: x.past[id] as Figures })),
    ...AHEAD_IDS.map((id, i) => ({ id, fy: fy[id], kind: (i === 0 ? 'estimate' : 'projection') as ProjKind, f: filled.figures[id] })),
  ];
  const rsv = ((x.collateral ?? 0) * LEVELS.collateral.rsvPct) / 100;
  const a = analyse(rows, !!x.quasiEquity, rsv);
  if ('blocked' in a) return a;
  const first = a.turnover.find((t) => t.fy === fy.p1) as Turnover;
  const base = { years: a.years, turnover: a.turnover, raised: filled.raised, limit: first.limit, limitFy: first.fy };
  return {
    ...base, flow: a.flow, tandon: a.tandon, figures: filled.figures, ...(isNum(x.existingLimit) ? { existingLimit: x.existingLimit } : {}),
    estGrowthPct: filled.estG * 100, growthPct: x.growthPct as number, tax: filled.tax, drawings: filled.drawings,
    flags: flagsOf(base, first.need), aboveLine: first.need > TURNOVER.maxLimit, case: x.fresh ? 'fresh' : 'renewal',
  };
}
