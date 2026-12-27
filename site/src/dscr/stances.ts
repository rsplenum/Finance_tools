/** The DSCR's three arrangements as the cockpit shows them (DESK-DSCR): each from engine/dscr-officer.ts, set on the sliders. */
import { dscrMakeItWork, type DscrFragility, type DscrMakeAsk } from '../../../engine/dscr-officer';
import type { DscrPress, DscrSeat } from '../../../engine/dscr-seat';
import type { DscrCase } from '../../../engine/dscr-plan';
import type { StanceId } from '../../../engine/officer';
import DATA from '../../../engine/data/dscr-officer.json';
import type { StanceWords } from '../desk/Cockpit';
import { useStanceWork } from '../desk/useStances';

export interface StanceFor { c: DscrCase; ask: DscrMakeAsk }
/** An arrangement found: `works`, both benchmarks met as planned and under each change it is tested against; `meets`, met as
 * planned; `asIs`, the figures typed already do. */
export interface StanceSeat { id: StanceId; works: boolean; meets: boolean; asIs: boolean; room?: DscrFragility; seat: DscrSeat }

export function stancesOn({ c, ask }: StanceFor, found: (seat: StanceSeat) => void): true | undefined {
  for (const { id } of DATA.stances) {
    const st = dscrMakeItWork(c, ask, id as StanceId)[0];
    if (st) found({ id: id as StanceId, works: st.held, meets: st.works, asIs: !st.moves.length, ...(st.room ? { room: st.room } : {}), seat: st.seat });
  }
  return undefined;
}
const make = () => new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' });
export const useStances = (ask: StanceFor | undefined) => useStanceWork(ask, stancesOn, make);

const points = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
/** What each is tested against, said from its own figures in the data. */
const testOf = (holds: DscrPress[]) => holds.map((h) => (h.ratePoints !== undefined ? `the interest rate ${points(h.ratePoints)} higher`
  : h.profitPct !== undefined ? `the profit ${h.profitPct}% lower` : `the cash for debt service ${h.cashPct ?? 0}% lower`)).join(', ').replace(/, ([^,]*)$/, ' or $1');
export const WORDS = Object.fromEntries(DATA.stances.map((d) => { const holds = d.holds as DscrPress[], rate = holds.find((h) => h.ratePoints !== undefined)?.ratePoints;
  return [d.id, { says: d.says, test: testOf(holds), bare: rate ? `Meets with the rate ${points(rate)} higher` : 'Largest loan that passes' }]; })) as Record<StanceId, StanceWords>;
