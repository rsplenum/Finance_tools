/**
 * The project report's Make it work head (MEND1, D-UX-438): the shared count, chart, cause and locks
 * (site/src/worked/Mend.tsx, the DSCR's too since MEND1b) with the report's own locks and words. Every figure is the
 * engine's (engine/mend.ts through model.ts `mendOf`); nothing is worked here.
 */
import type { LockId } from '../../../engine/mend';
import { DscrBars, Locks as SharedLocks, MendHead as SharedHead, ratio } from '../worked/Mend';
import type { Arranged } from './arrange';
import type { LeverId } from '../../../engine/plan';
import type { Key, MendView } from './model';

export { DscrBars, ratio };

/** The locks in the borrower's words (engine/mend.ts LOCKS holds the moves each one stops). */
export const LOCK_WORDS: Record<LockId, string> = {
  money: 'I cannot contribute more',
  sales: 'Sales stay as entered',
  terms: 'Loan terms stay as applied for',
};
/** The sliders each lock holds at the figures as typed (engine/plan.ts's levers), and every figure a stance could have moved under it. */
export const LOCK_LEVERS: Record<LockId, LeverId[]> = { money: ['promoters', 'unsecured', 'wc'], sales: ['sales'], terms: ['moratorium', 'instalments'] };
const LOCK_KEYS: Record<LockId, (k: Key) => boolean> = {
  money: (k) => ['loan.amount', 'unsecured', 'wcLimit', 'cashAtStart'].includes(k),
  sales: (k) => ['sales', 'utilisation', 'salesGrowth', 'priceGrowth'].includes(k) || k.startsWith('product.'),
  terms: (k) => ['loan.moratoriumMonths', 'tenure'].includes(k),
};
/** An arrangement with a lock's own figures back as entered; and whether it moves any of them. */
export const keptOn = (a: Arranged, l: LockId): Arranged => ({ over: a.over.filter((w) => !LOCK_KEYS[l](w.key)), lv: { ...a.lv, ...Object.fromEntries(LOCK_LEVERS[l].map((id) => [id, 0])) } });
export const moves = (a: Arranged, l: LockId): boolean => LOCK_LEVERS[l].some((id) => a.lv[id]) || a.over.some((w) => LOCK_KEYS[l](w.key));

export const MendHead = ({ v }: { v: MendView }) => <SharedHead v={{ ...v, count: '' }} id="rep" part="A part year of sales." />;
export const Locks = ({ on, set }: { on: LockId[]; set: (l: LockId[]) => void }) => <SharedLocks id="rep" words={LOCK_WORDS} on={on} set={set} />;
