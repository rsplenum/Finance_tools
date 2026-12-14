/**
 * The check that makes it work (MEND1, D-UX-438; docs/design-reference/review-11/REVIEW.md, "The plan", point 2): what the
 * page needs after the last answer, from the engine alone. The verdict as a count of benchmarks met; the cause of the
 * weakest year, in rupees and in what drives it; the locks a borrower can set, each a set of the plan search's moves
 * (engine/solve.ts), so the plans are worked again without them. Pure, no DOM; every figure here is a report's own, and
 * the shortfall is worked twice.
 *
 * The cause reads the year with the lowest DSCR among the years counted, when the lowest-year or the average DSCR misses:
 * - `sale`: every sale loses money, materials and other variable costs at 100% of sales or more (FIND3, `Report.losesOnSale`);
 * - `part`: a part year of sales (fewer than 12 months) carries instalments;
 * - `ramp`: the plant runs well below the use it reaches later (by `rampPoints` or more);
 * - `heavy`: the year's debt service is well above the loan's average year (by `heavyPct` or more), as early equal-principal
 *   instalments are;
 * - `thin`: none of these; the business keeps too little of each ₹100 of sales for the instalments.
 * The first that holds is the cause; the figures under it are the report's year, never a guess.
 */
import type { Diagnosis, RatioId } from './ratios';
import type { Report, ReportYear } from './report';
import type { MoveId } from './solve';
import { amortization, type Plan, type Row, type Statement } from './dscr';
import { PERIOD_MONTHS, type LoanTerms } from './loan';
import type { DscrOption, OptionId } from './dscr-linked';
import { moreRoom, type DscrCase } from './dscr-plan';

/** A lock in the borrower's words and the moves it holds. */
export const LOCK_IDS = ['money', 'sales', 'terms'] as const;
export type LockId = (typeof LOCK_IDS)[number];
export const LOCKS: Record<LockId, MoveId[]> = {
  // "I cannot bring more money": a smaller loan, a smaller limit or more cash kept all ask more of the promoters.
  money: ['loan', 'cash', 'wc'],
  sales: ['use', 'price', 'priceGrowth', 'sales'],
  terms: ['moratorium', 'instalments'],
};
export const lockedMoves = (ls: readonly LockId[]): MoveId[] => [...new Set(ls.flatMap((l) => LOCKS[l]))];

/** How far below its later use a year must run, in points, and how far above the average year its debt service must be,
 * in per cent, to be the cause. Judgement thresholds for words only; no figure is worked from them. */
const RAMP_POINTS = 5, HEAVY_PCT = 15;

export interface Verdict { works: boolean; met: number; read: number; misses: RatioId[]; cashShort?: string }
/** The verdict in one line's figures: the benchmarks met of those read, and the first year cash runs out. */
export function verdictOf(r: Report, d: Diagnosis): Verdict {
  const read = d.checks.filter((c) => c.meets !== undefined);
  return { works: !d.misses.length && !r.cashShort, met: read.filter((c) => c.meets).length, read: read.length, misses: d.misses,
    ...(r.cashShort ? { cashShort: r.cashShort.first } : {}) };
}

export type CauseKind = 'sale' | 'part' | 'ramp' | 'heavy' | 'thin';
export interface Cause {
  kind: CauseKind; fy: string; dscr: number; level: number;
  /** The year's cash for the loan, its debt service, and the cash short of `level` times the service. */
  available: number; service: number; short: number;
  months: number; use?: number; useLater?: number;
  /** The loan's average year of debt service over the years counted, and the cash kept of each ₹100 of sales. */
  serviceAverage: number; keptPer100: number;
  /** `sale`: what each ₹100 of sales loses before any fixed cost, and the share of sales the variable costs take (%). */
  lossPer100?: number; variablePct?: number;
}

/** The cause of the weakest year, when a DSCR benchmark misses; none when both DSCRs meet or no year is counted. The
 * shortfall is worked twice (level × service − cash; (level − DSCR) × service) and withheld when they part by a rupee. */
export function causeOf(r: Report, d: Diagnosis): Cause | undefined {
  const lowest = d.checks.find((c) => c.id === 'dscrLowest'), average = d.checks.find((c) => c.id === 'dscrAverage');
  if (lowest?.meets !== false && average?.meets !== false) return undefined;
  const counted = r.years.filter((y) => y.counted && y.service > 0 && y.dscr !== undefined);
  if (!counted.length) return undefined;
  // The part first year is shown, never judged (D-POL-58): the cause is the weakest year `r.lowest` reads.
  const judged = counted.filter((x) => x.fy !== r.partFirst?.fy);
  const y = (judged.length ? judged : counted).reduce((a, b) => ((b.dscr as number) < (a.dscr as number) ? b : a));
  const level = lowest?.level ?? (average?.level as number), dscr = y.dscr as number;
  const short = level * y.service - y.available, again = (level - dscr) * y.service;
  if (Math.abs(short - again) > 1) return undefined;
  const serviceAverage = counted.reduce((t, x) => t + x.service, 0) / counted.length;
  const later = r.years.filter((x) => x.fy > y.fy && x.utilisationPct !== undefined).map((x) => x.utilisationPct as number);
  const useLater = later.length ? Math.max(...later) : undefined;
  const kind: CauseKind = r.losesOnSale ? 'sale' : y.months < 12 ? 'part'
    : y.utilisationPct !== undefined && useLater !== undefined && useLater - y.utilisationPct >= RAMP_POINTS ? 'ramp'
      : y.service >= serviceAverage * (1 + HEAVY_PCT / 100) ? 'heavy' : 'thin';
  return { kind, fy: y.fy, dscr, level, available: y.available, service: y.service, short: Math.max(0, short), months: y.months,
    ...(y.utilisationPct !== undefined ? { use: y.utilisationPct } : {}), ...(useLater !== undefined ? { useLater } : {}),
    serviceAverage, keptPer100: y.sales > 0 ? (y.available / y.sales) * 100 : 0, ...(r.losesOnSale ? r.losesOnSale : {}) };
}

/** The DSCR bars a chart draws: each counted year's ratio, and the cash short of the level where it misses; none short
 * in a part first year, shown and not judged (D-POL-58). */
export interface Bar { fy: string; dscr: number; short: number; months: number }
export function barsOf(r: Report, level: number): Bar[] {
  return r.years.filter((y: ReportYear) => y.counted && y.service > 0 && y.dscr !== undefined)
    .map((y) => ({ fy: y.fy, dscr: y.dscr as number, short: y.fy === r.partFirst?.fy ? 0 : Math.max(0, level * y.service - y.available), months: y.months }));
}

// ---- The DSCR's check (MEND1b): the same count, cause, bars and locks, read from a DSCR plan (engine/dscr.ts) and its
// ready plans (engine/dscr-linked.ts `dscrOptions`). No sales lock: no DSCR plan moves the profit. ----

/** The DSCR's locks: "I cannot bring more money" holds the plans that bring the borrower's own; "the loan's terms stay"
 * holds the plans that repay over longer. */
export const DSCR_LOCK_IDS = ['money', 'terms'] as const;
export type DscrLockId = (typeof DSCR_LOCK_IDS)[number];
export const DSCR_LOCKS: Record<DscrLockId, OptionId[]> = { money: ['own', 'mix'], terms: ['longer', 'mix'] };
/** The ready plans no lock holds. */
export const openOptions = <O extends { id: string }>(os: readonly O[], ls: readonly DscrLockId[]): O[] =>
  os.filter((o) => !ls.some((l) => (DSCR_LOCKS[l] as readonly string[]).includes(o.id)));

/** A DSCR statement's bars: each counted year with debt service, the cash short of `level` times it where it misses;
 * `parts` the years of fewer instalments than a full year (drawn with a star: `months` below 12). */
export function dscrBarsOf(st: Statement, level: number, parts: ReadonlySet<string> = new Set()): Bar[] {
  return st.rows.filter((r) => r.counted && r.service > 0 && r.dscr !== undefined)
    .map((r) => ({ fy: r.fy, dscr: r.dscr as number, short: Math.max(0, level * r.service - r.available), months: parts.has(r.fy) ? 6 : 12 }));
}

/** What drives the DSCR's weakest year, the first that holds:
 * - `running`: loans already running take service that year, and without them the year would meet;
 * - `heavy`: the year's service is well above the loan's average full year (`HEAVY_PCT`), part years left out of the average;
 * - `falls`: the cash for the loan is a tenth or more below an earlier counted year's;
 * - `thin`: none of these; the cash is too little for the instalments. */
export type DscrCauseKind = 'running' | 'heavy' | 'falls' | 'thin';
export interface DscrCause {
  kind: DscrCauseKind; fy: string; dscr: number; level: number; available: number; service: number; short: number;
  /** The running loans' service that year; the average full year's service; the earlier year's cash it fell from. */
  running: number; serviceAverage: number; before?: { fy: string; available: number };
}
const FALL_PCT = 10;
/** The cause of the lowest counted year, when it misses `level`; none when it meets. The shortfall worked twice. */
export function dscrCauseOf(p: Plan, level: number, parts: ReadonlySet<string> = new Set()): DscrCause | undefined {
  const counted = p.statement.rows.filter((r) => r.counted && r.service > 0 && r.dscr !== undefined);
  if (!counted.length) return undefined;
  const y = counted.reduce((a, b) => ((b.dscr as number) < (a.dscr as number) ? b : a)), dscr = y.dscr as number;
  if (dscr >= level) return undefined;
  const short = level * y.service - y.available, again = (level - dscr) * y.service;
  if (Math.abs(short - again) > 1) return undefined;
  const sp = p.split.find((s) => s.fy === y.fy), running = sp ? sp.interestRunning + sp.principalRunning : 0;
  const full = counted.filter((r) => !parts.has(r.fy)), base = full.length ? full : counted;
  const serviceAverage = base.reduce((t, r) => t + r.service, 0) / base.length;
  const earlier = counted.filter((r) => r.fy < y.fy).reduce<Row | undefined>((a, b) => (!a || b.available > a.available ? b : a), undefined);
  const kind: DscrCauseKind = running > 0 && y.available >= level * (y.service - running) ? 'running'
    : y.service >= serviceAverage * (1 + HEAVY_PCT / 100) ? 'heavy'
      : earlier && y.available <= earlier.available * (1 - FALL_PCT / 100) ? 'falls' : 'thin';
  return { kind, fy: y.fy, dscr, level, available: y.available, service: y.service, short: Math.max(0, short), running, serviceAverage,
    ...(kind === 'falls' && earlier ? { before: { fy: earlier.fy, available: earlier.available } } : {}) };
}

/** A ready plan's strain, as solve's: each move's share of its range, added up. The money brought as a share of the loan
 * typed; the instalments added as a share of the room a longer repayment has (`moreRoom`). Least first. */
export function dscrStrain(c: DscrCase, o: Pick<DscrOption, 'own' | 'terms'>): number {
  const room = moreRoom(c.loan), more = o.terms.instalments - c.loan.instalments;
  return (c.loan.amount > 0 ? o.own / c.loan.amount : 0) + (room > 0 ? Math.max(0, more) / room : 0);
}
export const byStrain = <O extends Pick<DscrOption, 'own' | 'terms'>>(c: DscrCase, os: readonly O[]): O[] =>
  os.map((o, i) => ({ o, i, s: dscrStrain(c, o) })).sort((a, b) => a.s - b.s || a.i - b.i).map((x) => x.o);

/** The years a loan pays fewer instalments in than a full year's (the first and the last, as a rule): the bars' stars. */
export function dscrPartYears(loan: LoanTerms): Set<string> {
  const am = amortization(loan);
  if (!('months' in am)) return new Set();
  const per = 12 / PERIOD_MONTHS[loan.frequency], count = new Map<string, number>();
  for (const m of am.months) if (m.instalment) count.set(m.fy, (count.get(m.fy) ?? 0) + 1);
  return new Set([...count].filter(([, n]) => n < per).map(([fy]) => fy));
}
