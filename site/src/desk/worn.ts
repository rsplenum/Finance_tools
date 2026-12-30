/** The notepad's paper in its picked cover: at once where only the cover's page changes, else once the cover has landed, so the pages laid out again never hold the flight (UX-118.2). */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Doc } from '../doc/doc';
import type { PaperPages } from '../doc/layout';
import { countsOf, quick } from '../doc/sheets';
import { wearing, type Art, type ContentsAt } from '../doc/worn';
import { still } from '../still';
import { TURN, whenIdle } from './cover-turn';

export interface PadDoc { doc: Doc; pages: PaperPages }
/** A paper and its page counts, laid out once: the notepad draws the same pages. */
export const padOf = (doc: Doc | undefined): PadDoc | undefined => doc && { doc, pages: countsOf(doc) };

export function useWorn(made: Doc | undefined, art: Art | undefined, at: ContentsAt): PadDoc | undefined {
  const [on, setOn] = useState(art), same = on?.style === art?.style && on?.trade === art?.trade;
  useEffect(() => { if (!same) return whenIdle(() => setOn(art), still() ? 0 : TURN); }, [art?.style, art?.trade, same]);
  const now = made && (same || quick(wearing(made, art, at)) ? art : on);
  return useMemo(() => padOf(made && wearing(made, now, at)), [made, now?.style, now?.trade, at]);
}
