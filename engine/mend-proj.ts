/**
 * The check that makes it work, on the projections (MEND1d; MEND1, MEND1b and MEND1c carried, docs/design-reference/
 * review-11/REVIEW.md "The plan" point 2). The projections read every ratio against its level in its worst year ahead, as
 * the CMA does (engine/projections-fix.ts `projDiagnose`), and the funds still to find beyond what the bank lends. So:
 * - the count: the benchmarks met of those read, and the years ahead with funds to find;
 * - the cause drawn: the DSCR of each year ahead against the lowest year's level; the weakest year, when it misses, with
 *   its rupees short worked twice (level × service − cash; (level − DSCR) × service) and what drives it: `heavy` the year's
 *   debt service well above the average year ahead's, `falls` its cash a tenth or more below an earlier year ahead's,
 *   `thin` neither. When the DSCR meets, the cause is the miss with the most rupees to find: a ratio's own shortfall (worked
 *   twice by `cmaDiagnose`), or the funds to find in a year (the cash below nil, and again the balance sheet's liabilities
 *   less every asset but cash);
 * - the plans, least change first: each lever alone (`projFixes`, the whole projection run again at every trial), by how
 *   far along its range it moves;
 * - the locks: "I cannot bring more money" holds the capital brought and lower drawings; "trade terms stay" the debtor,
 *   stock and creditor days. The bank borrowing used is never locked: it is the borrower's to draw.
 * The security cover is met by collateral, never by a plan: it is said apart (`projCollateralNeeded`). Pure, no DOM.
 */
import type { Bar } from './mend';
import { AHEAD_IDS, type AheadId, type ProjInput, type Projection } from './projections';
import { LEVER_ORDER, projDiagnose, projFixes, type LeverId, type MissId } from './projections-fix';
import { checkHead, type Levels, type RatioId, type Shortfall } from './ratios';

export const PROJ_LOCK_IDS = ['money', 'trade'] as const;
export type ProjLockId = (typeof PROJ_LOCK_IDS)[number];
export const PROJ_LOCKS: Record<ProjLockId, LeverId[]> = { money: ['capitalIn', 'drawingsPct'], trade: ['debtorDays', 'stockDays', 'creditorDays'] };
export const projPlansLeft = <P extends { id: LeverId }>(plans: readonly P[], locks: readonly ProjLockId[]): P[] =>
  plans.filter((p) => !locks.some((l) => PROJ_LOCKS[l].includes(p.id)));

/** Judgement thresholds for words only, as the DSCR's (engine/mend.ts): no figure is worked from them. */
const HEAVY_PCT = 15, FALL_PCT = 10;

export type ProjYearCauseKind = 'heavy' | 'falls' | 'thin';
export type ProjCause =
  | { kind: ProjYearCauseKind; fy: string; dscr: number; level: number; available: number; service: number; short: number;
    /** The average year ahead's debt service; the earlier year ahead's cash it fell from. */
    serviceAverage: number; before?: { fy: string; available: number } }
  /** Funds to find: the cash below nil in that year, beyond `bank`, the most the bank lends then. */
  | { kind: 'funds'; fy: string; short: number; bank: number }
  /** A ratio missed, the DSCR's average among them: its worst year (none for the average), the rupees of `of` it needs. */
  | { kind: 'ratio'; id: RatioId; fy?: string; worst?: number; level: number; at: 'least' | 'most'; short: number; of: Shortfall };

export interface ProjPlan {
  id: LeverId; now: number; needed: number; strain: number;
  /** The projection with this plan: the limit by the turnover method, the lowest DSCR ahead and its years' DSCRs. */
  limit: number; lowest?: number; bars: Bar[];
}
export interface ProjMend {
  /** The benchmarks met of those read (one not read in this case, or waiting on the collateral, is not counted). */
  met: number; read: number;
  /** The levels missed, the security cover with them, and `funds` when a year ahead needs more than the bank lends. */
  misses: MissId[];
  /** The years ahead with funds to find, and how much. */
  funds: { fy: string; n: number }[];
  /** The lowest year's DSCR level, and each year ahead's DSCR against it. */
  level: number; bars: Bar[];
  cause?: ProjCause;
  /** The plans that meet every level missed and find the funds, least change first; `cannot` those not enough alone. */
  plans: ProjPlan[]; cannot: LeverId[];
}

const isAhead = (k: string) => k === 'estimate' || k === 'projection';
/** The years ahead the DSCR reads: a term loan's service falls in them. */
export function projBars(p: Projection, level: number): Bar[] {
  return p.years.filter((y) => isAhead(y.kind) && y.dscr !== undefined && (y.service ?? 0) > 0)
    .map((y) => ({ fy: y.fy, dscr: y.dscr as number, short: Math.max(0, level * (y.service as number) - y.available), months: 12 }));
}

/** The weakest year ahead's cause, when its DSCR misses `level`; the short worked twice, withheld when they part by a rupee. */
function yearCause(p: Projection, level: number): ProjCause | undefined {
  const ys = p.years.filter((y) => isAhead(y.kind) && y.dscr !== undefined && (y.service ?? 0) > 0);
  if (!ys.length) return undefined;
  const y = ys.reduce((a, b) => ((b.dscr as number) < (a.dscr as number) ? b : a)), dscr = y.dscr as number, service = y.service as number;
  if (dscr >= level) return undefined;
  const short = level * service - y.available, again = (level - dscr) * service;
  if (Math.abs(short - again) > 1) return undefined;
  const serviceAverage = ys.reduce((t, x) => t + (x.service as number), 0) / ys.length;
  const earlier = ys.filter((x) => x.fy < y.fy).reduce<(typeof ys)[number] | undefined>((a, b) => (!a || b.available > a.available ? b : a), undefined);
  const kind: ProjYearCauseKind = ys.length > 1 && service >= serviceAverage * (1 + HEAVY_PCT / 100) ? 'heavy'
    : earlier && y.available <= earlier.available * (1 - FALL_PCT / 100) ? 'falls' : 'thin';
  return { kind, fy: y.fy, dscr, level, available: y.available, service, short: Math.max(0, short), serviceAverage,
    ...(kind === 'falls' && earlier ? { before: { fy: earlier.fy, available: earlier.available } } : {}) };
}

/** A year's funds to find, worked twice: the cash below nil, and the liabilities less every asset but cash. */
function fundsShort(p: Projection, id: AheadId): number | undefined {
  const y = p.years.find((t) => t.id === id), g = p.gap[id];
  if (!y || !(g > 0)) return undefined;
  const f = y.f, liab = f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
  const again = Math.max(0, f.netBlock + f.nonCurrent + f.stock + f.debtors + f.otherCa - liab);
  return Math.abs(g - again) <= 1 ? g : undefined;
}

/** The check for a projection `p` worked from `x`, when a level misses or funds are short; none when everything meets. */
export function projMendOf(x: ProjInput, p: Projection, lv?: Levels): ProjMend | undefined {
  const d = projDiagnose(p, x, lv), read = d.checks.filter((k) => k.meets !== undefined);
  const funds = AHEAD_IDS.filter((id) => p.gap[id] > 0).map((id) => ({ fy: (p.years.find((y) => y.id === id) as Projection['years'][number]).fy, n: p.gap[id] }));
  const misses: MissId[] = [...d.misses, ...(funds.length ? ['funds' as const] : [])];
  if (!misses.length) return undefined;
  const lowest = d.checks.find((k) => k.id === 'dscrLowest'), level = lowest?.level ?? checkHead('dscrLowest', p.case, lv).level;
  const bars = projBars(p, level);
  // The cause: the weakest year when the lowest DSCR misses; else the miss with the most rupees to find (the security
  // cover aside, which collateral meets), each figure worked twice.
  let cause: ProjCause | undefined = lowest?.meets === false ? yearCause(p, level) : undefined;
  if (!cause && lowest?.meets !== false) {
    const ratios: ProjCause[] = d.checks.filter((k) => k.meets === false && k.id !== 'securityCover' && k.short && k.short.amount > 0)
      .map((k) => ({ kind: 'ratio', id: k.id, ...(k.fy ? { fy: k.fy } : {}), ...(k.worst !== undefined ? { worst: k.worst } : {}), level: k.level, at: k.at,
        short: (k.short as { amount: number }).amount, of: (k.short as { of: Shortfall }).of }));
    const gaps: ProjCause[] = AHEAD_IDS.flatMap((id) => {
      const n = fundsShort(p, id), y = p.years.find((t) => t.id === id);
      return n !== undefined && y ? [{ kind: 'funds' as const, fy: y.fy, short: n, bank: p.bankAt[id] }] : [];
    });
    cause = [...ratios, ...gaps].reduce<ProjCause | undefined>((a, b) => (!a || b.short > a.short ? b : a), undefined);
  }
  const f = misses.some((m) => m !== 'securityCover') ? projFixes(x, lv) : undefined;
  const plans: ProjPlan[] = (f?.fixes ?? []).map((k) => {
    const b = projBars(k.projection, level);
    return { id: k.id, now: k.now, needed: k.needed, strain: k.strain, limit: k.projection.limit, bars: b,
      ...(b.length ? { lowest: Math.min(...b.map((x) => x.dscr)) } : {}) };
  }).map((o, i) => ({ o, i })).sort((a, b) => a.o.strain - b.o.strain || LEVER_ORDER.indexOf(a.o.id) - LEVER_ORDER.indexOf(b.o.id) || a.i - b.i).map((z) => z.o);
  return { met: read.filter((k) => k.meets).length, read: read.length, misses, funds, level, bars, ...(cause ? { cause } : {}), plans, cannot: f?.cannot ?? [] };
}
