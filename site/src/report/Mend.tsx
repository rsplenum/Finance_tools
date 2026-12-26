/**
 * The project report's Make it work head (MEND1, D-UX-438): the shared count, chart, cause and locks
 * (site/src/worked/Mend.tsx, the DSCR's too since MEND1b) with the report's own locks and words. Every figure is the
 * engine's (engine/mend.ts through model.ts `mendOf`); nothing is worked here.
 */
import type { LockId } from '../../../engine/mend';
import { DscrBars, Locks as SharedLocks, MendHead as SharedHead, ratio } from '../worked/Mend';
import type { MendView } from './model';

export { DscrBars, ratio };

/** The locks in the borrower's words (engine/mend.ts LOCKS holds the moves each one stops). */
export const LOCK_WORDS: Record<LockId, string> = {
  money: 'I cannot contribute more',
  sales: 'Sales stay as entered',
  terms: 'Loan terms stay as applied for',
};
/** The sliders each lock hides (engine/plan.ts's levers): held at the figures as typed. */
export const LOCK_LEVERS: Record<LockId, string[]> = { money: ['promoters', 'unsecured', 'wc'], sales: ['sales'], terms: ['moratorium', 'instalments'] };

export const MendHead = ({ v }: { v: MendView }) => <SharedHead v={{ ...v, count: '' }} id="rep" part="A part year of sales." />;
export const Locks = ({ on, set }: { on: LockId[]; set: (l: LockId[]) => void }) => <SharedLocks id="rep" words={LOCK_WORDS} on={on} set={set} />;
