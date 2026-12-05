/**
 * The one seeded generator of chance (SIM rule 5, docs/rows/SIM.md): the proving ground and the simulator draw every
 * chance from here, so a seed gives the same business on every machine and in every run. No clock, no Math.random.
 * Pure — no DOM.
 */
export interface Chance {
  /** A number in [0, 1). */
  next: () => number;
  /** A whole number from lo to hi, both in. */
  int: (lo: number, hi: number) => number;
  /** One of the list. */
  pick: <T>(of: readonly T[]) => T;
  /** A number from lo to hi; on the log scale when `log` (both above nil). */
  between: (lo: number, hi: number, log?: boolean) => number;
}

/** mulberry32: small, fast and the same everywhere. */
export function seeded(seed: number): Chance {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  return {
    next, int,
    pick: (of) => of[int(0, of.length - 1)],
    between: (lo, hi, log) => (log && lo > 0 && hi > 0 ? Math.exp(Math.log(lo) + next() * (Math.log(hi) - Math.log(lo))) : lo + next() * (hi - lo)),
  };
}
