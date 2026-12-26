/** The three stances as any tool's cockpit shows them (REPORT37-W4, PR-25): each found in turn by the tool's engine, in a worker
 * of its own, and by the page where a browser starts none. The tool gives the search (`run`) and its worker (`make`). */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { StanceId } from '../../../engine/officer';

export interface StancesView<S> { seats: Partial<Record<StanceId, S>>; done: boolean; waits?: true }
/** Each stance found in turn; true when something else must be mended before any of them. */
export type StanceRun<A, S> = (ask: A, found: (seat: S) => void) => true | undefined;
interface Reply<S> { key: string; seat?: S; waits?: true; done?: true }

let noWorker = false;
const start = (make: () => Worker): Worker | null => {
  if (noWorker || typeof Worker === 'undefined') return null;
  try { return make(); } catch { noWorker = true; return null; }
};

/** The worker's side: it is asked with the inputs and their key, sends each stance as it is found, then says all are. */
export function stanceWorker<A, S>(run: StanceRun<A, S>) {
  const scope = globalThis as unknown as { onmessage: ((e: MessageEvent<{ key: string; ask: A }>) => void) | null; postMessage: (m: Reply<S>) => void };
  scope.onmessage = (e) => {
    const { key, ask } = e.data, waits = run(ask, (seat) => scope.postMessage({ key, seat }));
    scope.postMessage({ key, done: true, ...(waits ? { waits } : {}) });
  };
}

/** The stances on `ask`, the latest asked only; none until the first is found. Kept on the figures they were worked on. */
export function useStanceWork<A, S extends { id: StanceId }>(ask: A | undefined, run: StanceRun<A, S>, make: () => Worker): StancesView<S> {
  const key = ask ? JSON.stringify(ask) : '';
  const [at, setAt] = useState<{ key: string; v: StancesView<S> }>({ key: '', v: { seats: {}, done: false } });
  const lane = useRef<{ w: Worker | null; busy: boolean }>({ w: null, busy: false });
  // What the page asks now, as it is drawn: an answer to an older question that lands between the drawing and the effect
  // below would else write over the stances already found, and nothing would ask for them again.
  const now = useRef(key); now.current = key;
  useEffect(() => () => lane.current.w?.terminate(), []);
  useEffect(() => {
    // Kept only once all are found: a page left half-way and come back to asks again, or its stances would wait for ever.
    if (!ask || (at.key === key && at.v.done)) return;
    const add = (f: (v: StancesView<S>) => StancesView<S>) => now.current === key && setAt((a) => ({ key, v: f(a.key === key ? a.v : { seats: {}, done: false }) }));
    const seat = (x: S) => add((v) => ({ ...v, seats: { ...v.seats, [x.id]: x } })), done = (waits?: true) => add((v) => ({ ...v, done: true, ...(waits ? { waits } : {}) }));
    const t = setTimeout(() => {
      const l = lane.current;
      if (l.busy) { l.w?.terminate(); l.w = null; }
      l.w ??= start(make);
      if (!l.w) { done(run(ask, seat)); return; }
      l.busy = true;
      l.w.onmessage = (e: MessageEvent<Reply<S>>) => {
        if (e.data.key !== key) return;
        if (e.data.seat) seat(e.data.seat);
        if (e.data.done) { l.busy = false; done(e.data.waits); }
      };
      l.w.onerror = (e) => { e.preventDefault(); l.busy = false; l.w?.terminate(); l.w = null; noWorker = true; done(run(ask, seat)); };
      l.w.postMessage({ key, ask });
    }, 300);
    return () => clearTimeout(t);
  }, [key]);
  return at.key === key && ask ? at.v : { seats: {}, done: false };
}
