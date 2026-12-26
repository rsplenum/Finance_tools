/** The three stances as the cockpit shows them (REPORT37-W4, PR-25): each from engine/officer.ts, set on the sliders, worked
 * in a worker of its own (`stance-worker.ts`) and by the page where a browser starts none. No figure is worked here. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { makeItWork, stanceLevers, type Fragility, type OnLevers, type StanceId } from '../../../engine/officer';
import type { Move } from '../../../engine/solve';
import type { Levels } from '../../../engine/ratios';
import type { ReportInput } from '../../../engine/report';
import DATA from '../../../engine/data/officer.json';

export interface StanceFor { x: ReportInput; levels?: Levels; promotersMost?: number; locked: Move['id'][] }
/** A stance found: `works`, every benchmark met as planned and under its shock; `meets`, met as planned at least. */
export interface StanceSeat { id: StanceId; works: boolean; meets: boolean; asIs: boolean; room?: Fragility; on: OnLevers }
export interface StancesView { seats: Partial<Record<StanceId, StanceSeat>>; done: boolean; waits?: true }

/** What a stance is tested against, from its own figures in the data: "sales 10% lower, costs 10% higher or the rate 2 points higher". */
const testOf = (holds: { salesPct?: number; costsPct?: number; ratePoints?: number }[]) => holds.map((h) => (h.salesPct !== undefined ? `sales ${Math.abs(h.salesPct)}% lower` : h.costsPct !== undefined ? `costs ${h.costsPct}% higher`
  : `the rate ${h.ratePoints} point${h.ratePoints === 1 ? '' : 's'} higher`)).join(', ').replace(/, ([^,]*)$/, ' or $1');
export const STANCES = DATA.stances.map((d) => ({ id: d.id as StanceId, label: d.label, says: d.says, test: testOf(d.holds), shock: d.holds.find((h) => 'salesPct' in h)?.salesPct }));

/** Each stance found in turn; true when the first full year must be mended before any plan of the loan's. */
export function stancesOn(ask: StanceFor, found: (seat: StanceSeat) => void): true | undefined {
  const { x, levels, promotersMost, locked } = ask;
  for (const { id } of STANCES) {
    const q = makeItWork(x, { levels, promotersMost, locked, only: [id] });
    if (!('stances' in q)) return undefined;
    if (q.waits) return true;
    const st = q.stances[0];
    if (st) found({ id, works: st.works, meets: !st.still.length, asIs: !st.moves.length, ...(st.room ? { room: st.room } : {}), on: stanceLevers(x, st, levels) });
  }
  return undefined;
}

let noWorker = false;
const start = (): Worker | null => {
  if (noWorker || typeof Worker === 'undefined') return null;
  try { return new Worker(new URL('./stance-worker.ts', import.meta.url), { type: 'module' }); } catch { noWorker = true; return null; }
};

/** The stances on `ask`, the latest asked only; none until the first is found. Kept on the figures they were worked on. */
export function useStances(ask: StanceFor | undefined): StancesView {
  const key = ask ? JSON.stringify(ask) : '';
  const [at, setAt] = useState<{ key: string; v: StancesView }>({ key: '', v: { seats: {}, done: false } });
  const lane = useRef<{ w: Worker | null; busy: boolean }>({ w: null, busy: false });
  // What the page asks now, as it is drawn: an answer to an older question that lands between the drawing and the effect
  // below would else write over the stances already found, and nothing would ask for them again.
  const now = useRef(key); now.current = key;
  useEffect(() => () => lane.current.w?.terminate(), []);
  useEffect(() => {
    // Kept only once all are found: a page left half-way and come back to asks again, or its stances would wait for ever.
    if (!ask || (at.key === key && at.v.done)) return;
    const add = (f: (v: StancesView) => StancesView) => now.current === key && setAt((a) => ({ key, v: f(a.key === key ? a.v : { seats: {}, done: false }) }));
    const seat = (x: StanceSeat) => add((v) => ({ ...v, seats: { ...v.seats, [x.id]: x } })), done = (waits?: true) => add((v) => ({ ...v, done: true, ...(waits ? { waits } : {}) }));
    const t = setTimeout(() => {
      const l = lane.current;
      if (l.busy) { l.w?.terminate(); l.w = null; }
      l.w ??= start();
      if (!l.w) { done(stancesOn(ask, seat)); return; }
      l.busy = true;
      l.w.onmessage = (e: MessageEvent<{ key: string; seat?: StanceSeat; waits?: true; done?: true }>) => {
        if (e.data.key !== key) return;
        if (e.data.seat) seat(e.data.seat);
        if (e.data.done) { l.busy = false; done(e.data.waits); }
      };
      l.w.onerror = (e) => { e.preventDefault(); l.busy = false; l.w?.terminate(); l.w = null; noWorker = true; done(stancesOn(ask, seat)); };
      l.w.postMessage({ key, ask });
    }, 300);
    return () => clearTimeout(t);
  }, [key]);
  return at.key === key && ask ? at.v : { seats: {}, done: false };
}
