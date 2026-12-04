/**
 * Each tool's small line icon on its tile and its button (HOME1, Rahul's demo 7a's `icon()`): a 24-unit box, strokes in
 * the text's colour, beside the name in words, never in its place.
 */
import type { TileId } from '../tool-cards';

export const ICON_PATHS: Record<TileId | 'sun', string[]> = {
  dscr: ['M4 17a8 8 0 1 1 16 0', 'M12 17l4.5-5', 'M7 17h.01M17 17h.01'],
  report: ['M7 3h7l4 4v14H7z', 'M14 3v4h4', 'M10 18v-3M13 18v-5M16 18v-2'],
  cma: ['M4 6h16v13H4z', 'M4 10.5h16M4 14.75h16M9.5 6v13M14.5 6v13'],
  estimate: ['M4 11l8-6.5 8 6.5', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  projections: ['M4 20h16', 'M5 16l4-4 3 3 7-7', 'M15 8h4v4'],
  eligibility: ['M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z', 'M9 12l2 2 4-4'],
  schedule: ['M4 6h16v14H4z', 'M4 10h16M8 3.5v4M16 3.5v4', 'M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.5h.01M12 16.5h.01'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'],
};

/**
 * The headline's tile marks (UX-8.1, film-craft): drawn for a tile 0.8em high, where the menu's fine icons read as specks.
 * Fewer, bolder strokes, each saying what the tool gives (the cover past its mark, a page of rising bars, a home with its
 * tick), and one solid part (`fill`) that lands last, so the mark finishes on a beat rather than fading out. `rise`: the
 * solid part grows up from its foot (bars), else it swells from its middle (a hub, a day).
 */
export interface TileMark { lines: string[]; fill: string; rise?: boolean }
export const TILE_MARKS: Record<TileId, TileMark> = {
  dscr: { lines: ['M4 17a8 8 0 0 1 16 0', 'M12 17l4.4-5.2'], fill: 'M10.1 17a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z' },
  report: { lines: ['M6.5 3.5h7.5l4 4v13h-11.5z', 'M14 3.5v4h4'], fill: 'M8.9 19v-3h2v3zM11.7 19v-5.5h2V19zM14.5 19v-4h2v4z', rise: true },
  cma: { lines: ['M4 20.5h16', 'M4 4.5v16'], fill: 'M6.8 18.5v-5h3v5zM11.3 18.5v-9h3v9zM15.8 18.5v-12h3v12z', rise: true },
  estimate: { lines: ['M3.5 11.5 12 4.5l8.5 7', 'M6 9.8v10.7h12V9.8'], fill: 'M10 20.5v-5.5h4v5.5z', rise: true },
  projections: { lines: ['M4 17.5l5-5 3.5 3 7.5-7.5', 'M15 8h5v5'], fill: 'M2.4 17.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z' },
  eligibility: { lines: ['M3.5 11.5 12 4.5l8.5 7', 'M6 9.8v10.7h12V9.8'], fill: 'M9 14.6l1.3-1.3 1.6 1.6 3-3 1.3 1.3-4.3 4.3z' },
  schedule: { lines: ['M4 6.5h16v14H4z', 'M8.5 3.5v5M15.5 3.5v5'], fill: 'M7 12.5h4v4H7z' },
};

export function iconSvg(id: TileId | 'sun', cls = 'size-5'): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="${cls} shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[id].map((d) => `<path d="${d}"/>`).join('')}</svg>`;
}
