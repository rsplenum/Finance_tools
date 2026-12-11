/**
 * Make the projections meet every level (PROJ1 decision (a), D-POL-26): each ratio read against its level in its worst
 * year ahead, as the CMA reads it (engine/cma-plan.ts `cmaDiagnose`); where one misses, the changes that meet it, each
 * alone, for the borrower to pick: capital brought in this year, lower drawings, less of the bank borrowing used, fewer
 * debtor days, fewer stock days, and more creditor days when funds are short (the money freed first fills any funds still
 * to find, then repays the bank borrowing). Funds to find beyond the bank borrowing (PROJ1b) count as a level missed.
 * Each is the smallest change found that meets every level missed and loses none met, the whole projection
 * (engine/projections.ts, every figure worked twice) run again at every trial. The security cover is met by collateral,
 * never by these: its figure is said apart.
 * Nothing bends by itself (rule 12, D-UX-46): a change counts only once the borrower picks it. Pure, no DOM.
 */
import { leastWhole } from './util';
import DATA from './data/projections.json';
import LEVELS from './data/ratios.json';
import { cmaDiagnose, type CmaDiagnosis } from './cma-plan';
import { checkHead, type Levels, type RatioId } from './ratios';
import { project, type ProjInput, type Projection, type ProjLevers } from './projections';

export type LeverId = keyof ProjLevers;
export const LEVER_ORDER: LeverId[] = ['capitalIn', 'drawingsPct', 'bankWc', 'debtorDays', 'stockDays', 'creditorDays'];
/** A level missed, or `funds`: money still to find in a year ahead beyond what the bank lends. */
export type MissId = RatioId | 'funds';
const EPS = 1e-9;
const isProj = (p: unknown): p is Projection => !!p && typeof p === 'object' && 'years' in p;
const ahead = (p: Projection) => p.years.filter((y) => y.kind === 'estimate' || y.kind === 'projection');

/** Every ratio against its level (a renewal's unless told fresh, or the user's, BEN1) in its worst year ahead. */
export function projDiagnose(p: Projection, x: ProjInput, lv?: Levels): CmaDiagnosis {
  return cmaDiagnose(p, x, p.case, lv);
}

export interface ProjFix {
  id: LeverId;
  /** The lever's value as it stands and as the fix needs it: rupees, per cent of profit, or days. */
  now: number; needed: number;
  /** How far along its range the lever moves, 0 to 1 (the steps taken over the steps it has), as solve's strain: the
   * plans are offered least first (MEND1d). */
  strain: number;
  projection: Projection;
}
export interface ProjFixes {
  /** The levels missed as it stands, the security cover aside, and funds still to find. */
  missed: MissId[];
  /** The changes that meet them, each alone, in the order offered; `cannot` those that apply here but do not meet them
   * alone. A change with nothing to move in this case (no drawings, no bank borrowing) is in neither (FLOW1). */
  fixes: ProjFix[]; cannot: LeverId[];
}

/** The levels a projection misses, the security cover aside (collateral meets that one), and `funds` when any year
 * ahead needs more than the bank lends. */
const funds = (p: Projection) => Object.values(p.gap).some((g) => g > 0);
const missesOf = (p: Projection, x: ProjInput, lv?: Levels): MissId[] =>
  [...projDiagnose(p, x, lv).misses.filter((id) => id !== 'securityCover'), ...(funds(p) ? ['funds' as const] : [])];

/** The lever as it stands in `x` and `p`, and how far it may go: one step a rupee, a tenth of a per cent, or a day. */
export function leverRange(id: LeverId, x: ProjInput, p: Projection): { now: number; at: (k: number) => number; steps: number } | undefined {
  const first = ahead(p)[0];
  switch (id) {
    case 'capitalIn': {
      const now = x.capitalIn ?? 0, most = Math.ceil(DATA.levers.capitalMax * first.assets);
      return { now, at: (k) => now + k, steps: most };
    }
    case 'drawingsPct': {
      const now = x.drawingsPct ?? ('pct' in p.drawings ? p.drawings.pct : undefined);
      if (now === undefined || now <= 0) return undefined;
      const tenths = Math.ceil(now * 10 - EPS);
      return { now, at: (k) => Math.max(0, tenths - k) / 10, steps: tenths };
    }
    case 'bankWc': {
      // Down from the most borrowed in any year ahead, never below what would leave a year's cash under nil.
      const years = ahead(p).map((y) => y.f), now = x.bankWc ?? Math.max(...years.map((f) => f.bankWc));
      const lowest = Math.max(0, ...years.map((f) => f.bankWc - Math.max(0, f.cash))), steps = Math.floor(now - lowest);
      return now > 0 && steps >= 1 ? { now, at: (k) => now - k, steps } : undefined;
    }
    // Days in whole days from the days as they stand (this year's, unrounded): the first step is the first whole day
    // below them (above, for creditors), so a step never stands for the days as they already are.
    case 'debtorDays': case 'stockDays': {
      const now = x[id] ?? (id === 'debtorDays' ? first.debtorDays : first.stockDays) ?? 0, top = Math.ceil(now - EPS) - 1;
      return now > EPS ? { now, at: (k) => top + 1 - k, steps: top + 1 } : undefined;
    }
    case 'creditorDays': {
      const now = x.creditorDays ?? first.creditorDays ?? 0, low = Math.floor(now + EPS) + 1, most = DATA.levers.creditorDaysMost;
      return low <= most ? { now, at: (k) => low - 1 + k, steps: most - low + 1 } : undefined;
    }
  }
}

/**
 * The smallest step k (1..steps) at which `ok` holds, by halving, read as the levels move one way with the lever; the
 * step found always meets (it is checked), and the one before it does not.
 */
function least(ok: (k: number) => boolean, steps: number): number | undefined {
  if (!(steps >= 1) || !ok(steps)) return undefined;
  return leastWhole(0, steps, ok);
}

/** The changes that make the projection meet every level it misses, each alone; undefined when nothing misses. */
export function projFixes(x: ProjInput, lv?: Levels): ProjFixes | undefined {
  const p = project(x);
  if (!isProj(p)) return undefined;
  const missed = missesOf(p, x, lv);
  if (!missed.length) return undefined;
  const fixes: ProjFix[] = [], cannot: LeverId[] = [];
  // More creditor days only free money: tried when funds are short, as they meet no ratio by themselves.
  for (const id of LEVER_ORDER.filter((id) => id !== 'creditorDays' || missed.includes('funds'))) {
    const g = leverRange(id, x, p);
    // FLOW1: a lever with nothing to move in this case (no drawings, no bank borrowing, no days) is not offered at all;
    // "not enough alone" is only for a lever that applies and falls short.
    if (!g) continue;
    const run = (k: number) => project({ ...x, [id]: g.at(k) });
    const k = least((k) => { const t = run(k); return isProj(t) && missesOf(t, x, lv).length === 0; }, g.steps);
    if (k === undefined) { cannot.push(id); continue; }
    fixes.push({ id, now: g.now, needed: g.at(k), strain: k / g.steps, projection: run(k) as Projection });
  }
  return { missed, fixes, cannot };
}

/**
 * The collateral's market value, to the rupee, whose realisable sale value brings the security cover to its level in
 * every year ahead (0 if none is needed): in closed form, then checked by the projection itself with it, a rupee less
 * missing (as engine/cma-plan.ts `cmaCollateralNeeded`).
 */
export function projCollateralNeeded(x: ProjInput, lv?: Levels): number | undefined {
  const p = project(x);
  if (!isProj(p)) return undefined;
  const level = checkHead('securityCover', p.case, lv).level, pct = LEVELS.collateral.rsvPct, rsvNow = ((x.collateral ?? 0) * pct) / 100;
  const need = Math.max(0, ...ahead(p).filter((y) => y.secured > EPS).map((y) => level * y.secured - (y.security - rsvNow)));
  if (need <= EPS) return 0;
  const mv = Math.ceil((need * 100) / pct - 1e-6);
  const cover = (m: number) => {
    const t = project({ ...x, collateral: m });
    return isProj(t) ? Math.min(...ahead(t).filter((y) => y.securityCover !== undefined).map((y) => y.securityCover as number)) : NaN;
  };
  for (const m of [mv, mv + 1]) if (cover(m) >= level - EPS && !(cover(m - 1) >= level - EPS)) return m;
  return undefined;
}
