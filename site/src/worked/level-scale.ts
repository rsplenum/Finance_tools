/**
 * The scale (PAPER1e, point 9: "where the DSCR varies wildly the bars should give a more nuanced display"): bars measured
 * from the line. The level sits at a fixed place, 36% across; below it the scale is straight from 0, so a shortfall reads
 * true; above it, the room over the level is stretched by a square root up to a cap of eight times the level's room, so
 * 1.47 against 1.25 stands clear of the line and 23 still fits. A bar past the cap is cut with a break mark, its figure
 * always beside it. Shared by the page (Levels.tsx) and the papers (doc/layout.ts, docx.ts, xlsx.ts): no DOM here.
 */
export function levelShare(level: number, ns: number[]) {
  const line = 0.36, hi = Math.max(level, ...ns.filter(Number.isFinite)), cap = Math.min(Math.max(hi, level * 1.6), level * 8);
  const share = (n: number) => (n <= level ? Math.max(0, n / level) * line
    : line + (1 - line) * Math.sqrt(Math.min(n - level, cap - level) / (cap - level)));
  return { share, line, broken: (n: number) => n > cap };
}
