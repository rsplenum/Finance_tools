/** The DSCR's three arrangements worked off the page's thread: the search in engine/dscr-officer.ts runs the loan hundreds of
 * times, and the sliders must answer meanwhile. */
import { stanceWorker } from '../desk/useStances';
import { stancesOn } from './stances';

stanceWorker(stancesOn);
