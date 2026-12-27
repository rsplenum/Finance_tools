/** The CMA's three arrangements as the cockpit shows them (DESK-CMA): each from engine/cma-officer.ts, set on the sliders. */
import { cmaMakeItWork, type CmaFragility, type CmaSeat, type CmaStance, type MakeAsk } from '../../../engine/cma-officer';
import type { CmaInput } from '../../../engine/cma';
import type { StanceId } from '../../../engine/officer';
import DATA from '../../../engine/data/cma-officer.json';
import type { StanceWords } from '../desk/Cockpit';
import { useStanceWork } from '../desk/useStances';

export interface StanceFor { x: CmaInput; ask: MakeAsk }
/** An arrangement found: `works`, every benchmark met as planned and under each change it is tested against; `meets`, met as
 * planned; `asIs`, the figures typed already do; `below`, it ends under the limit held today, and why. */
export interface StanceSeat { id: StanceId; works: boolean; meets: boolean; asIs: boolean; room?: CmaFragility; below?: CmaStance['below']; seat: CmaSeat }

export function stancesOn({ x, ask }: StanceFor, found: (seat: StanceSeat) => void): true | undefined {
  for (const { id } of DATA.stances) {
    const st = cmaMakeItWork(x, ask, id as StanceId)[0];
    if (st) found({ id: id as StanceId, works: st.held, meets: st.works, asIs: !st.moves.length, ...(st.room ? { room: st.room } : {}), ...(st.below ? { below: st.below } : {}), seat: st.seat });
  }
  return undefined;
}
const make = () => new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' });
export const useStances = (ask: StanceFor | undefined) => useStanceWork(ask, stancesOn, make);

const points = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
/** What each is tested against, said from its own figures in the data. */
const testOf = (holds: { salesPct?: number; debtorDays?: number; marginPoints?: number }[]) => holds.map((h) => (h.salesPct !== undefined ? `sales ${h.salesPct}% lower`
  : h.debtorDays !== undefined ? `debtors paying ${h.debtorDays} days late` : `the gross margin ${points(h.marginPoints ?? 0)} lower`)).join(', ').replace(/, ([^,]*)$/, ' or $1');
export const WORDS = Object.fromEntries(DATA.stances.map((d) => { const holds = d.holds as { salesPct?: number }[], shock = holds.find((h) => h.salesPct !== undefined)?.salesPct;
  return [d.id, { says: d.says, test: testOf(holds), ...(shock ? { shock } : {}), bare: 'Largest limit that passes' }]; })) as Record<StanceId, StanceWords>;
