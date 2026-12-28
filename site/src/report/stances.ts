/** The three stances as the cockpit shows them (REPORT37-W4, PR-25): each from engine/officer.ts, set on the sliders, worked
 * in a worker of its own (`stance-worker.ts`) and by the page where a browser starts none. No figure is worked here. */
import { makeItWork, stanceLevers, type Fragility, type OnLevers, type StanceId } from '../../../engine/officer';
import type { Move } from '../../../engine/solve';
import type { Levels } from '../../../engine/ratios';
import type { ReportInput } from '../../../engine/report';
import { STANCES } from '../desk/stances';
import { useStanceWork } from '../desk/useStances';

export interface StanceFor { x: ReportInput; levels?: Levels; promotersMost?: number; locked: Move['id'][] }
/** A stance found: `works`, every benchmark met as planned and under its shock; `meets`, met as planned at least. */
export interface StanceSeat { id: StanceId; works: boolean; meets: boolean; asIs: boolean; room?: Fragility; on: OnLevers;
  /** Its own figures, for its card: the term loan, the promoters' contribution where it moves, the whole tenure, the lowest year's DSCR. */ at: { loan?: number; promoters?: number; months?: number; lowest?: number } }

/** Each stance found in turn; true when the first full year must be mended before any plan of the loan's. */
export function stancesOn(ask: StanceFor, found: (seat: StanceSeat) => void): true | undefined {
  const { x, levels, promotersMost, locked } = ask;
  for (const { id } of STANCES) {
    const q = makeItWork(x, { levels, promotersMost, locked, only: [id] });
    if (!('stances' in q)) return undefined;
    if (q.waits) return true;
    const st = q.stances[0];
    if (st) found({ id, works: st.works, meets: !st.still.length, asIs: !st.moves.length, ...(st.room ? { room: st.room } : {}), on: stanceLevers(x, st, levels),
      at: { loan: st.input.loan.amount, ...(st.promoters.more ? { promoters: st.promoters.plan } : {}), months: st.input.loan.tenureMonths, lowest: st.report.lowest?.dscr } });
  }
  return undefined;
}

const make = () => new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' });
export const useStances = (ask: StanceFor | undefined) => useStanceWork(ask, stancesOn, make);
