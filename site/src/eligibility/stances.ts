/** The eligibility's three arrangements as the cockpit shows them (DESK-ELIG): each from engine/elig-officer.ts, set on the sliders. */
import { eligMakeItWork, type EligFragility, type EligMakeAsk } from '../../../engine/elig-officer';
import { runElig, type EligSeat } from '../../../engine/elig-seat';
import type { EligInput } from '../../../engine/eligibility';
import type { StanceId } from '../../../engine/officer';
import DATA from '../../../engine/data/elig-officer.json';
import type { StanceWords } from '../desk/Cockpit';
import { useStanceWork } from '../desk/useStances';

export interface StanceFor { i: EligInput; ask: EligMakeAsk }
/** An arrangement found: `works`, the loan fits and the purchase is funded, also at the higher rate it is tested against;
 * `meets`, at today's rate; `asIs`, the figures typed already do. */
export interface StanceSeat { id: StanceId; works: boolean; meets: boolean; asIs: boolean; room?: EligFragility; seat: EligSeat;
  /** The largest loan and the EMI there. */
  emi?: number; stepped?: boolean; foir?: number; clear?: number; clears: number; ownNeeded?: number }

export function stancesOn({ i, ask }: StanceFor, found: (seat: StanceSeat) => void): true | undefined {
  const e = runElig(i);
  for (const { id } of DATA.stances) {
    const st = eligMakeItWork(i, e, ask, [id as StanceId])[0];
    if (st) found({ id: id as StanceId, works: st.held, meets: st.works, asIs: !st.moves.length, room: st.room, seat: st.seat, clears: st.clears,
      ...(st.run.read ? { emi: st.run.read.emi, ...(st.run.read.stepped ? { stepped: true } : {}), foir: st.run.read.foir } : {}), ...(st.clear !== undefined ? { clear: st.clear } : {}), ...(st.ownNeeded !== undefined ? { ownNeeded: st.ownNeeded } : {}) });
  }
  return undefined;
}
const make = () => new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' });
export const useStances = (ask: StanceFor | undefined) => useStanceWork(ask, stancesOn, make);

/** What each is tested against, from its own figure in the data. */
export const WORDS = Object.fromEntries(DATA.stances.map((d) => [d.id, { says: d.says,
  test: d.ratePoints ? `the interest rate ${d.ratePoints} point${d.ratePoints === 1 ? '' : 's'} higher` : 'today’s interest rate' }])) as Record<StanceId, StanceWords>;
