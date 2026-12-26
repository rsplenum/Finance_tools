/** The CMA's three arrangements worked off the page's thread: the search in engine/cma-officer.ts runs the CMA hundreds of times,
 * and the sliders must answer meanwhile. */
import { stanceWorker } from '../desk/useStances';
import { stancesOn } from './stances';

stanceWorker(stancesOn);
