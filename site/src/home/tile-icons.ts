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
  eligibility: ['M5 4.5h14', 'M8 8.5h8', 'M8 11.75h8', 'M11.2 8.5a3.2 3.2 0 0 1 0 6.4H8.5l6.5 5.6'],
  schedule: ['M4 6h16v14H4z', 'M4 10h16M8 3.5v4M16 3.5v4', 'M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.5h.01M12 16.5h.01'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'],
};

export function iconSvg(id: TileId | 'sun', cls = 'size-5'): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="${cls} shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[id].map((d) => `<path d="${d}"/>`).join('')}</svg>`;
}
