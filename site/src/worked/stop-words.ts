/** The words around an engine's own reason when it cannot work a case out (EDGE1, `Stop.tsx`). The reason is the engine's. */
export const STOP = {
  /** The large word where the figure would go. */
  head: 'Not yet.',
  needs: (need: string) => `It needs ${need}`,
  /** A step that draws from the result (the rooms, the year by year), when the engine stopped. */
  later: (why: string) => (why ? `This is drawn once the case can be worked out. It needs ${why}` : 'This is drawn once the case can be worked out.'),
  /** The button that opens the answer to change. */
  /** Every question answered and the engine gave neither a figure nor a reason: never a wait (EDGE1). */
  stuck: 'Every question is answered, yet the figures could not be worked out from them. Every answer is kept: look again at the loan and the years for a typing error.',
  change: (what: string) => `Change ${what}`,
  /** The rail's title when the case cannot be worked out yet. */
  untitled: (what: string) => `${what.charAt(0).toUpperCase()}${what.slice(1)}, not worked out yet`,
};
