/**
 * RBI's Master Circular on Management of Advances (UBD.BPD (PCB). MC. No.5/13.05.00/2003-04, 4 August 2004), read on
 * 20-12-2026 (docs/inbox/rbi-mc-management-of-advances-2004-08-04.pdf; engine/data/cma.json `turnover`, `second`): the
 * one citation every guide gives for the turnover method and the second method, so none says the rule is unchecked
 * (Rahul, 20-12-2026, review UX-65).
 */
import { TURNOVER } from '../../../engine/cma';

export const RBI_WC = {
  name: 'RBI’s Master Circular on Management of Advances, 4 August 2004',
  turnover: 'paras 2.2 and 2.5, and Annexure I (iii) and (iv)',
  second: 'para 3.1.2, a current ratio of at least 1.33, and para 3.1.3 (c)',
  href: 'https://rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=2430',
  link: 'The circular on rbi.org.in',
  /** The day it was read, dd-mm-yyyy, from the data file. */
  read: TURNOVER.read.split('-').reverse().join('-'),
} as const;
