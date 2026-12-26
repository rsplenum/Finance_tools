/**
 * The three stances worked off the page's thread (REPORT37-W4, PR-25): a case that misses several benchmarks takes over a
 * second in engine/officer.ts, and the sliders must answer meanwhile. The cockpit (`stances.ts`) asks with the inputs and
 * their key; each stance is sent back as it is found, and the last message says all are.
 */
import { stanceWorker } from '../desk/useStances';
import { stancesOn } from './stances';

stanceWorker(stancesOn);
