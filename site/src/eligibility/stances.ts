/** The eligibility's three postures as the cards show them (DESK-ELIG, ELIG-BOOST): each from engine/elig-officer.ts, worked in
 * a worker of its own and set on the deck by a tap. */
import { eligMakeItWork, type EligStance } from '../../../engine/elig-officer';
import { runElig } from '../../../engine/elig-seat';
import type { EligInput } from '../../../engine/eligibility';
import DATA from '../../../engine/data/elig-officer.json';
import { useStanceWork } from '../desk/useStances';

/** A posture found, less the run behind it: all its card says and the seat it sets. */
export type StanceSeat = Omit<EligStance, 'run' | 'room'>;

export function stancesOn(i: EligInput, found: (seat: StanceSeat) => void): true | undefined {
  const e = runElig(i);
  for (const { id } of DATA.stances) {
    const st = eligMakeItWork(i, e, [id as StanceSeat['id']])[0];
    if (st) { const { run: _, room: __, ...seat } = st; found(seat); }
  }
  return undefined;
}
const make = () => new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' });
export const useStances = (i: EligInput | undefined) => useStanceWork(i, stancesOn, make);
