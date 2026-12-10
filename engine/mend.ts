/**
 * The check that makes it work (MEND1, D-UX-438; docs/design-reference/review-11/REVIEW.md, "The plan", point 2): what the
 * page needs after the last answer, from the engine alone. The verdict as a count of benchmarks met; the cause of the
 * weakest year, in rupees and in what drives it; the locks a borrower can set, each a set of the plan search's moves
 * (engine/solve.ts), so the plans are worked again without them. Pure, no DOM; every figure here is a report's own, and
 * the shortfall is worked twice.
 *
 * The cause reads the year with the lowest DSCR among the years counted, when the lowest-year or the average DSCR misses:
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

export type CauseKind = 'part' | 'ramp' | 'heavy' | 'thin';
export interface Cause {
  kind: CauseKind; fy: string; dscr: number; level: number;
  /** The year's cash for the loan, its debt service, and the cash short of `level` times the service. */
  available: number; service: number; short: number;
  months: number; use?: number; useLater?: number;
  /** The loan's average year of debt service over the years counted, and the cash kept of each ₹100 of sales. */
  serviceAverage: number; keptPer100: number;
}

/** The cause of the weakest year, when a DSCR benchmark misses; none when both DSCRs meet or no year is counted. The
 * shortfall is worked twice (level × service − cash; (level − DSCR) × service) and withheld when they part by a rupee. */
export function causeOf(r: Report, d: Diagnosis): Cause | undefined {
  const lowest = d.checks.find((c) => c.id === 'dscrLowest'), average = d.checks.find((c) => c.id === 'dscrAverage');
  if (lowest?.meets !== false && average?.meets !== false) return undefined;
  const counted = r.years.filter((y) => y.counted && y.service > 0 && y.dscr !== undefined);
  if (!counted.length) return undefined;
  const y = counted.reduce((a, b) => ((b.dscr as number) < (a.dscr as number) ? b : a));
  const level = lowest?.level ?? (average?.level as number), dscr = y.dscr as number;
  const short = level * y.service - y.available, again = (level - dscr) * y.service;
  if (Math.abs(short - again) > 1) return undefined;
  const serviceAverage = counted.reduce((t, x) => t + x.service, 0) / counted.length;
  const later = r.years.filter((x) => x.fy > y.fy && x.utilisationPct !== undefined).map((x) => x.utilisationPct as number);
  const useLater = later.length ? Math.max(...later) : undefined;
  const kind: CauseKind = y.months < 12 ? 'part'
    : y.utilisationPct !== undefined && useLater !== undefined && useLater - y.utilisationPct >= RAMP_POINTS ? 'ramp'
      : y.service >= serviceAverage * (1 + HEAVY_PCT / 100) ? 'heavy' : 'thin';
  return { kind, fy: y.fy, dscr, level, available: y.available, service: y.service, short: Math.max(0, short), months: y.months,
    ...(y.utilisationPct !== undefined ? { use: y.utilisationPct } : {}), ...(useLater !== undefined ? { useLater } : {}),
    serviceAverage, keptPer100: y.sales > 0 ? (y.available / y.sales) * 100 : 0 };
}

/** The DSCR bars a chart draws: each counted year's ratio, and the cash short of the level where it misses. */
export interface Bar { fy: string; dscr: number; short: number; months: number }
export function barsOf(r: Report, level: number): Bar[] {
  return r.years.filter((y: ReportYear) => y.counted && y.service > 0 && y.dscr !== undefined)
    .map((y) => ({ fy: y.fy, dscr: y.dscr as number, short: Math.max(0, level * y.service - y.available), months: y.months }));
}
