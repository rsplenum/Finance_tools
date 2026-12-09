/**
 * Simple and Professional differ in how they ask (smooth-flow 5; ledger UX-38.1, again from the DSCR's review point 12):
 * Simple asks one question a page; Professional joins steps that follow one another into one fuller page, so the two
 * ways look different from the first screen, though they ask the same boxes and work out the same figures. The steps
 * keep their ids, their headings, their rail and their checks; only which of them show together changes. Each tool
 * names its pages (the estimate's in `estimate/Worked.tsx`, the report's in `report/Report.tsx`).
 */
export interface Pages<T extends string> {
  /** The steps shown with this one, in order: itself alone in Simple. */
  page: (at: T) => T[];
  /** Whether a step shows while the reader is at `at`. */
  shows: (id: T, at: T) => boolean;
  /** The first step of the page after this one, and of the page before. */
  next: (at: T) => T | undefined;
  back: (at: T) => T | undefined;
  /** A step that opens a page after another of it: it takes a gap above its heading. */
  joined: (id: T, at: T) => boolean;
}

export function pagesOf<T extends string>(ids: readonly T[], groups: readonly (readonly T[])[], pro: boolean): Pages<T> {
  const page = (at: T): T[] => {
    const g = pro ? groups.find((x) => x.includes(at))?.filter((x) => ids.includes(x)) : undefined;
    return g && g.length ? g : [at];
  };
  return {
    page,
    shows: (id, at) => page(at).includes(id),
    next: (at) => { const p = page(at); return ids[ids.indexOf(p[p.length - 1]) + 1]; },
    back: (at) => ids[ids.indexOf(page(at)[0]) - 1],
    joined: (id, at) => { const p = page(at); return p.length > 1 && p.indexOf(id) > 0; },
  };
}
