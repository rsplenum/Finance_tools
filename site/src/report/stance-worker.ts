/**
 * The three stances worked off the page's thread (REPORT37-W4, PR-25): a case that misses several benchmarks takes over a
 * second in engine/officer.ts, and the sliders must answer meanwhile. The cockpit (`stances.ts`) asks with the inputs and
 * their key; each stance is sent back as it is found, and the last message says all are.
 */
import { stancesOn, type StanceFor, type StanceSeat } from './stances';

const scope = globalThis as unknown as { onmessage: ((e: MessageEvent<{ key: string; ask: StanceFor }>) => void) | null; postMessage: (m: { key: string; seat?: StanceSeat; waits?: true; done?: true }) => void };
scope.onmessage = (e) => {
  const { key, ask } = e.data;
  const waits = stancesOn(ask, (seat) => scope.postMessage({ key, seat }));
  scope.postMessage({ key, done: true, ...(waits ? { waits } : {}) });
};
